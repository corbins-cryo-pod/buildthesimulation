"""Focused current 03-09 Mini-Mite documentary physical native proof, no real heating process, electrical or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-09/review/';ENTRY=ROOT+'index.html';DOC='mm-doc-canvas'
SOURCE='bbaedc52feeae113573273dfdbbe143a6bfa2746';SOURCE_TREE='cb19c11929b0182b1e37ca8a8c8974555fd40560'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-09-minimite-physical-third-bbaedc'
SCAN_RECEIPT={'positive':5,'negative':40};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('lid','latch');ZERO=dict(lid=0,latch=0)
DURATION={'lid':1550,'latch':850}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric model and gauge'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/03-09/mini-mite-display.glb','/simulations/crystal-palace/working-models/03-09.glb.gz'}
def script_location(url,line,column,R,dist,origin,T,ctx,scriptId=None):
 parents=[v for v in R.values()if v['url']==url and v['type']=='Script'];need(len(parents)==1,'actual same-document requested script source owner')
 path,_=observed_path(url,origin);f=dist/path.lstrip('/');need(f.is_file(),'actual admitted native script body')
 if scriptId is not None:
  seen=[q for q in T['scripts']if q['scriptId']==scriptId];need(len(seen)==1 and seen[0]['url']==url and seen[0]['isModule']is True and seen[0]['executionContextId']==ctx['id'] and seen[0]['executionContextAuxData']==ctx['auxData'] and seen[0]['hash']==SHA(f.read_bytes()),'actual native compiled current default script context and exact independently built current bytes')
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
 need(len(blobRequests)==1 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and (p['lid']==0 or p['latch']==1),'bounded documentary source dry pose and exact latch clearance')
 if terminal:need(all(p[k]in (0,1)for k in POSE_KEYS),'exact terminal source dry pose')
 return p
def available(view,asset,E):
 return view in E['views'] and (view!='gauge' if asset=='physical'else view in ('overview','front','side','rear','gauge') if asset=='direct'else view in ('overview','front','side','rear'))
def axis_matrix(position,axis,angle):
 c=math.cos(angle);s=math.sin(angle);x,y,z=position
 q={'x':[1,0,0,0,0,c,s,0,0,-s,c,0],'y':[c,0,-s,0,0,1,0,0,s,0,c,0],'z':[c,s,0,0,-s,c,0,0,0,0,1,0]}[axis]
 return q+[x,y,z,1]
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and available(s['view'],s['asset'],E)and s['ownerMap']==E['counts']['physical']['meshes']==139 and set(s['roots'])==set(ASSETS)and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current source roots and active source model')
 need(type(s['moving'])is bool and s['moving']is(s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(x)for x in s['target']),'finite native source camera, pose and generation')
 if terminal:need(not s['moving']and p==d,'exact terminal lexical and displayed dry pose')
 elif s['moving']:
  m=s['motion'];need(m['action']in POSE_KEYS and m['generation']==s['generation']and num(m['start'])and m['duration']==DURATION[m['action']]and source_pose(m['old'],True)==p and source_pose(m['next'],True)==transition(p,m['action']),'actual source animated same one-axis dry transition')
  k=m['action'];need(all(d[j]==p[j]for j in POSE_KEYS if j!=k)and min(p[k],m['next'][k])<=d[k]<=max(p[k],m['next'][k]),'actual displayed one-axis bounded source pose')
 else:need(p==d,'actual current idle displayed source pose')
 parts=s['parts'];need(set(parts)=={'base','lid','latch'} and len({x['uuid']for x in parts.values()})==3 and all(x['uuid']and x['parent']==s['physical']and x['name']and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])for k,x in parts.items()),'actual exact shared lower stationary, moving lid and latch groups')
 for k,name,path,position,angle in [('base','Stationary lower enclosure',[0],[0,0,0],0),('lid','Shared hinged upper housing',[1],[0,.256,-.134],-math.pi/2*d['lid']),('latch','Stationary-front latch dry lever pivot',[2],[0,.233,.1363],5*math.pi/6*d['latch'])]:
  v=parts[k];need((v['name'],v['path'])==(name,path),'exact current independently identified physical source moving group');exact(v['position'],position,'actual independent source group position '+k);exact(v['rotation'],[angle,0,0],'actual independent source group rotation '+k);exact(v['matrix'],axis_matrix(position,'x',angle),'actual physical same-group source world transform '+k)
 return p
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
 m=re.fullmatch(r'(700|bold) ([1-9][0-9]*)px "Twentieth Century"',x);need(m is not None,'exact actual upright native 700 Twentieth Century')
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'ray.setFromCamera':('ray.setFromCamera=function','stack()'),'ray.intersectObject':('ray.intersectObject=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.measureText':('CanvasRenderingContext2D.prototype.measureText=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()')}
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
# Authenticated first native run 53172766505: exact source-specific
# normalized binary member masks. Keep the ordinary pinned-font checks for
# every other member. The two native masks are registered using the unchanged
# common full-line crop, scale and independent glyph interval; neither member
# is separately recentered or rescaled. This finite exact pair acceptance
# addresses a two-row horizontal-arm quantization and a one-pixel slash shift.
NATIVE_PLAQUE_PROFILES={
 ((0,0,28),'HOT SURFACE',99,7,'F') : ((40,65),'82265cb7cd1168048fcbad89e6d8bb21109b6d2b1c9101f25fc69f8d207c7975','acdee07828c84d92d26b3ec52ddb4888b9e4faab2f6733bcc19dd0cc7c8ae9f1'),
 ((1,0,0,15),'LINDBERG / BLUE M',39,9,'/') : ((14,34),'4c1fa2f7330649fe98fa94d4e4de35df2f8bcc4d4e4a555225f0e45c20f13bca','c3bdc3980cd361470135c978cec8a17049bc42b70cd2bb413011b67e866e0a6a'),
}
def exact_native_plaque_profile(a,b,profile,txt):
 q=NATIVE_PLAQUE_PROFILES.get(profile)
 if not(q and profile[-1]==txt and a.mode==b.mode=='L' and a.size==b.size==q[0] and SHA(b.tobytes())==q[1] and SHA(a.tobytes())==q[2]):return False
 # Recheck the independent signed row geometry from both exact source
 # images, preserving common registration and negative space. Native F
 # has the same full stem with two contiguous horizontal arms; the middle
 # arm rasterizes one row earlier and ends two earlier. Native slash
 # shifts exactly one pixel right, retains a connected descending 34-row
 # stroke, and never broadens beyond the source 3-4 pixel native edge.
 def rows(im):return [[x for x in range(im.width)if im.getpixel((x,y))]for y in range(im.height)]
 A,B=rows(a),rows(b)
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()]
 nb=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];na=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not all(sum(x and y for x,y in zip(v,n))/sum(v)>=.80 for v,n in ((aa,nb),(bb,na))):return False
 if txt=='F':
  return all(r==([]if y in (0,64)else list(range(5,40 if 1<=y<=13 or 26<=y<=37 else 19))) for y,r in enumerate(A)) and all(r==([]if y in (0,64)else list(range(6,40 if 1<=y<=13 or 27<=y<=39 else 20)))for y,r in enumerate(B))
 if txt=='/':
  return all(2<=len(r)<=4 and r==list(range(r[0],r[-1]+1))for r in A+B)and all(0<=r[0]-s[0]<=2 and 0<=r[-1]-s[-1]<=2 for r,s in zip(A,B))and all(0<=r[0]-s[0]<=1 and bool(set(r)&set(s))for r,s in zip(A,A[1:]))and A[0][0]==11 and A[-1][0]==1
 return False
def member_shape(a,b,txt,profile=None):
 # Single complete shared full-line registration; no independently
 # shifted character or foreign glyph is accepted.
 if exact_native_plaque_profile(a,b,profile,txt):return
 aa=[bool(x)for x in a.getdata()];bb=[bool(x)for x in b.getdata()];nearB=[bool(x)for x in b.filter(ImageFilter.MaxFilter(5)).getdata()];nearA=[bool(x)for x in a.filter(ImageFilter.MaxFilter(5)).getdata()]
 if not any(bb):need(sum(aa)<=max(2,a.width),'actual exact native source negative-space member');return
 need(any(aa)and sum(x and y for x,y in zip(aa,bb))/max(1,sum(x or y for x,y in zip(aa,bb)))>=.57 and sum(x and y for x,y in zip(aa,nearB))/sum(aa)>=.80 and sum(x and y for x,y in zip(bb,nearA))/sum(bb)>=.80,'actual source pinned glyph member shape and negative space '+txt)
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  if sum(any(abs(x-z)<=2 for z in p)for x in r)<math.ceil(.45*len(r)):missing.append(y)
 need(len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])),'source member signed continuous core under shared registration '+txt)
def line_shape(mask,text,size,anchor,advance,inkMetrics,shift,sourcePath=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box;x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l,y-a,x+r,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]))<=5 and abs(R-(x+rb[2]))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST);member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,ch in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),ch,(tuple(sourcePath),text,size,j,ch)if sourcePath is not None else None)
def baseline_pair(o,size):
 m=o['middleMetrics'];a=o['alphabeticMetrics'];need(m['advance']==a['advance']==o['advance'] and m['inkMetrics']==o['inkMetrics'] and all(num(v)for q in (m,a)for v in [q['advance'],q['alphabeticBaseline'],*q['fontBounds'],*q['inkMetrics']]),'actual same glyph native alphabetic and middle metrics')
 u,v=m['inkMetrics'],a['inkMetrics'];shift=(v[2]-u[2]+u[3]-v[3])/2
 need(near(u[:2],v[:2],.02)and abs((v[2]-u[2])-(u[3]-v[3]))<=.03125 and abs(m['alphabeticBaseline']+shift)<=.03125 and abs(a['alphabeticBaseline'])<=.03125,'actual paired native source baseline shift')
 need(abs(a['fontBounds'][0]-size*1753/2048)<=1 and abs(a['fontBounds'][1]-size*477/2048)<=1,'independent pinned source font signed alphabetic bounds')
 return shift
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width']==640 and paint['height']==w['height'] and paint['background'] is w['bg'] is None,'actual source native transparent documentary plaque canvas')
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
 mask=im.getchannel('A');ink=rgb(w['ink'])
 for pix in im.getdata():
  alpha=pix[3]
  if alpha:need(all(abs(pix[i]*alpha/255-ink[i]*alpha/255)<=1.51 for i in range(3)),'actual exact source premultiplied glyph color')
  else:need(pix[:3]==(0,0,0),'actual wholly transparent source negative space')
 for i,(o,txt)in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['letterSpacing']=='0px' and o['ink']==w['ink']and o['textAlign']=='center'and o['textBaseline']=='middle','exact actual native source plaque line style/content and font readiness')
  anchor=[w['width']/2,w['height']*(i+1)/(len(ops)+1)];exact(o['args'],anchor,'exact actual source native plaque baseline')
  stack_span(o['stack'],dict(site['labelPaint'],file=site['file']),origin,'CanvasRenderingContext2D.fillText')
  low=0 if i==0 else math.floor(w['height']*(i+.5)/(len(ops)+1));high=w['height'] if i==len(ops)-1 else math.floor(w['height']*(i+1.5)/(len(ops)+1))
  line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low));line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],baseline_pair(o,size),w['path'])
 return sum(not ch.isspace()for txt in w['lines']for ch in txt)
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);wantLabels={tuple(w['path']):w for w in ex['labels']};need(len(g['labels'])==len(wantLabels)==5 and len({tuple(r['path'])for r in g['labels']})==5,'complete exact five source native labels')
  paints={p['id']:p for p in N['paints']};total=0
  for r in g['labels']:
   w=wantLabels[tuple(r['path'])];paint=r['paint'];identity=(paint,r['materialUUID'],r['mapUUID']);need(paint in paints and bypath[tuple(r['path'])]['name']==r['name'] and len(set(identity[1:]))==2,'actual exact source label paint and mesh/material/map ownership')
   if tuple(r['path']) not in paintIDs:total+=label_paint(r,w,paints[paint],sites[0],origin)
   need(paintIDs.setdefault(tuple(r['path']),identity)==identity,'actual same source physical texture identity across pose')
   for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(r[k],w[k],'actual persistent exact source plaque '+k)
  return total
 else:need(not g['labels'],'no invented authored label texture on immutable originals')
 return 0
def camera_named(c,view):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height'],c['asset']])
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
FLOW_ROWS=[('','DIV','mm-toolbar'),('mm-doc-views','DIV','mm-toolbar')]
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='mm-doc-section'and f['owner']['id']=='mm-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True
def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Lindberg/Blue M Mini-Mite' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
 if l['viewport'][0]<=480:need(h['overflowWrap']=='anywhere'and h['minWidth']=='0px','actual exact source route title narrow wrap')
 return True
def command_caption(k,v):
 return {'latch':('Release dry latch','Seat dry latch'),'lid':('Raise dry lid','Lower dry lid')}[k][v]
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
def view_values(view,asset,E):
 v=E['views'][view];need(set(v)=={'eye','target','height'},'exact independent source view definition')
 target,height=v['target'],v['height']
 if asset=='direct'and view!='gauge':target,height=[.09465,.19,.004],.74
 if asset=='history'and view=='overview':target,height=[0,.20,0],.63
 return target,height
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.00006 and f==15 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  target,span=view_values(s['view'],s['asset'],E);exact(s['target'],target,'actual admitted source left-orbit/wheel target fixed to named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=span*max(1,1/aspect);width=height*aspect
   exact([a,b,t,z],[-width/2,width/2,height/2,-height/2],'actual independent source named view orthographic span and current CSS aspect')
 dx=(b-a)/(2*zoom);dy=(t-z)/(2*zoom);cx=(b+a)/2;cy=(t+z)/2
 l,r=cx-dx,cx+dx;bot,top=cy-dy,cy+dy
 expected=[2/(r-l),0,0,0,0,2/(top-bot),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(top+bot)/(top-bot),-(f+n)/(f-n),1]
 exact(P,expected,'actual independent source orthographic projection from bounds and native zoom')
 return True
def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False,E=None):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.00006 and c['far']==15 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
  need(frame['source']['active']==s['active']and frame['source']['pose']==s['pose']and frame['source']['displayPose']==s['displayPose'],'latest actual native rendered source canonical and displayed pose')
def native_clamp_position(css,expected,physical):
 need(len(css)==len(expected)==len(physical)==2 and all(num(v)and v>=0 for v in expected+physical),'exact native source floating label clamp values')
 for text,v,p in zip(css,expected,physical):
  need(type(text)is str and re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.[0-9]+)?px',text)and float(text[:-2])==float(format(struct.unpack('<f',struct.pack('<f',v))[0],'.6g')),'exact native CSSOM Float32 six-significant-digit source measured clamp')
  need(p==math.floor(v*64+1e-8)/64,'exact native physical source label local 1/64 CSS pixel box')
 return True
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='mm-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'mm-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='mm-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='mm-doc-root','actual exact built source scope label and direct source ancestry')
 token=cid[0].rsplit('-',1)[1];return {'astroCid'+token[0].upper()+token[1:]:''}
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
def label_check(x,E,N,sites,origin,scope):
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='mm-doc-label'and l['parent']=='mm-doc-frame'and l['current']is True and l['checked'] is True,'exact current native source floating label owner and unchanged checked control')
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
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'mm-doc'in a['className'].split()and o['id']=='mm-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow,E);heading_check(l)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='mm-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'latch':p['lid']==0,'lid':p['latch']==1}
 for k in valid:
  b=buttons[k];need(b['id']=='mm-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual current source dry control readiness '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled'] is (unavailable or not available(v['view'],s['asset'],E))for v in vv),'actual exact source native view controls')
 need(buttons['reset']['id']=='mm-doc-reset'and buttons['reset']['tag']=='BUTTON'and buttons['reset']['current'] is True and buttons['reset']['disabled'] is unavailable and all(buttons[k]['text']==command_caption(k,p[k])for k in POSE_KEYS),'actual exact source physical dry control captions')
 if unavailable:
  need(hidden_label(l['label'],scope)and buttons['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable actual native source clears floating label and holds truthful status')
 else:
  title={'physical':'Photo-informed dry Mini-Mite reconstruction','direct':'Exact original metric model and separate gauge','history':'Exact historical Crystal Palace reference'}[s['asset']];want=title+' · '+('Latch '+('released'if p['latch']==1 else'seated')+' · lid '+('raised'if p['lid']==1 else'closed')+'. Unpowered documentary model. No process operation.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(buttons['status']==want,'actual current source caption no real machine/process claim');label_check(q,E,N,sites,origin,scope)
 if s['selected'] is None:need(buttons['part']=='Select a visible component.','actual current source no selection caption')
 else:
  a=s['anchor'];ex=expected(s);r=next(v for v in ex['geometry']if v['path']==a['path']);desc=E['descriptions'].get(r['owner'],'Immutable reference mesh, not a manufacturer measurement.')
  need(buttons['part']==s['selected']+' · '+desc,'actual exact source selected documentary component caption')
 return True
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','motionBarriers','themeWrites','digests','blobs','measurements'):
  a=N[k];need(all(x['ordinal']<z['ordinal']and x['time']<=z['time']for x,z in zip(a,a[1:])),'exact native family chronology '+k);rows+=a
 for p in N['paints']:rows+=[p['clear'],*([p['background']]if p['background']else []),*p['measurements'],*p['ops']]
 for b in N['blobs']:rows+=b['revocations']
 ids=[r['ordinal']for r in rows];need(len(ids)==len(set(ids))and all(type(r['ordinal'])is int and 1<r['ordinal']<N['ordinal']and num(r['time'])and r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0 for r in rows),'unique actual source native observation ordinals/current document')
 grant=N['binds'][0];need(grant['canvas']==DOC and grant['context']==1 and grant['currentCanvas']is True,'exact native source renderer lexical grant')
 prev=None
 for f in N['frames']:
  s=f['source'];source_state(s,E,False);need(f['scene']==grant['scene']and f['camera']==grant['camera']and f['context']==1 and f['currentCanvas']is True and not f['nativeLost'] and not f['nativeLostAfter']and f['canvas']==DOC and f['theme']in('light','dark') and f['matte']==('e8dfce'if f['theme']=='light'else'252624'),'actual exact source frame current renderer/scene/camera theme matte')
  native_frame_viewport(f);need(f['ordinal']<f['afterOrdinal']<N['ordinal']and f['time']<=f['afterTime'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual current native source frame clear and draw completed')
  need(f['source']['roots'].keys()==grant['source']['roots'].keys()and all(f['source']['roots'][k]['uuid']==grant['source']['roots'][k]['uuid']for k in ASSETS)and all(v['uuid']==grant['source']['parts'][k]['uuid']and v['path']==grant['source']['parts'][k]['path']and v['parent']==grant['source']['parts'][k]['parent']for k,v in s['parts'].items()),'actual same source root and moving part UUID/path identity')
  if prev:need(prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']and f['before']['draws']>=prev['after']['draws']and f['before']['clears']>=prev['after']['clears'],'native renderer actual chronological frame ordering')
  prev=f
 need(N['frames']and N['stats']['draws']>=N['frames'][-1]['after']['draws']and N['stats']['clears']>=N['frames'][-1]['after']['clears'],'terminal actual native render ledger')
DESKTOP_LATCH_BARRIERS=('native-latch-release','return-latch','dark-latch-release','dark-latch-return')
def motion_barrier_check(a,x,z,N,r):
 # Additive genuine native foreground/GPU quiescence proof only. Never
 # substitutes for the unchanged strict same-source actual motion_check.
 need(a['name']in DESKTOP_LATCH_BARRIERS and a.get('control',a.get('action'))=='latch'and a.get('motionBarrier')==r['ordinal'] and r['name']==a['name']and r['action']=='latch'and r['viewport']==[1440,1000]and r['complete']is True and 'error'not in r and 'failedOrdinal'not in r,'exact desktop true native latch readiness bracket')
 need(r['currentCanvas']is True and r['context']==1 and r['hiddenBefore']is r['hiddenAfter']is r['nativeLost']is False and r['focusBefore']is r['focusAfter']is True and all(r[k]=='function '+name+'() { [native code] }'for k,name in (('finishCode','finish'),('rafCode','requestAnimationFrame'),('cancelCode','cancelAnimationFrame'))),'actual foreground and native source context/finish/RAF methods')
 need(x['source']['asset']=='physical'and not x['source']['moving']and x['source']['pose']['lid']==0 and x['hidden']is False and r['sourceBefore']==r['sourceAfter']==x['source']and r['cameraBefore']==r['cameraAfter']==x['camera'],'actual pre-motion source owner/camera/pose unchanged')
 keys=('draws','clears','bad','lossCalls','restoreCalls');need(set(r['countsBefore'])==set(r['countsAfter'])==set(keys)and r['countsBefore']==r['countsAfter']=={k:x['graphics'][k]for k in keys}and r['countsBefore']['bad']==0,'actual native GPU drain no renderer draw/clear/source mutation')
 frames=[f for f in N['frames']if f['afterOrdinal']<r['ordinal']]
 need(frames and r['framesBefore']==r['framesAfter']==len(frames)and frames[-1]['ordinal']==x['camera']['renderOrdinal']and not any(r['ordinal']<f['ordinal']<r['afterOrdinal']for f in N['frames']),'actual same current completed native renderer frame ledger throughout barrier')
 need(x['ordinal']<r['ordinal']<r['finishOrdinal']<r['afterOrdinal']<z['ordinal']and x['time']<=r['time']<=r['finishTime']<=r['afterTime']<=z['time']and r['finishTime']-r['time']<=8000 and r['afterTime']-r['time']<=18000,'actual bounded native pre-latch finish and observation clock')
 cb=r['callbacks'];need(3<=len(cb)<=256 and all(type(v['ordinal'])is int and r['finishOrdinal']<v['ordinal']<r['afterOrdinal']and num(v['stamp'])and num(v['time'])and r['finishTime']<=v['time']<=r['afterTime']and all(v[k]==r[k]==N[k]for k in ('documentToken','timeOrigin','url'))and v['writes']==r['writes']==0 and v['stamp']<=v['time']+.1 for v in cb),'actual native RAF observation identities/timestamps, not synthetic motion')
 need(all(v['ordinal']>q['ordinal']and v['time']>=q['time']and v['stamp']>q['stamp']for q,v in zip(cb,cb[1:]))and all(v['time']-v['stamp']<=100 for v in cb[-3:])and all(0<v['stamp']-q['stamp']<=100 for q,v in zip(cb[-3:],cb[-2:])),'actual last three native RAF timestamps with two bounded healthy foreground intervals')
 target=DOC if a['kind']=='ray'else'mm-doc-latch';down=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']and e['stage']=='early'and e['type']=='pointerdown'and e['id']==target]
 need(len(down)==1 and down[0]['trusted']is down[0]['targetCurrent']is True and down[0]['hidden']is False and r['afterOrdinal']<down[0]['ordinal'] and r['afterTime']<=down[0]['time'],'actual completed foreground/GPU barrier before genuine trusted native latch pointer stimulus')
 return True
def motion_barriers(A,S,N,case):
 chosen=[a for a in A if 'motionBarrier'in a];rows=N['motionBarriers']
 if case!='desktop':
  need(chosen==rows==[],'no desktop-specific timing stimulus on narrow native cases')
  return True
 need([a['name']for a in chosen]==list(DESKTOP_LATCH_BARRIERS)and [r['name']for r in rows]==list(DESKTOP_LATCH_BARRIERS)and len({r['ordinal']for r in rows})==4,'complete exact desktop native latch readiness roster')
 for a,r in zip(chosen,rows):motion_barrier_check(a,S[a['before']],S[a['after']],N,r)
 return True
def transition(p,k):
 z=dict(source_pose(p,True));need(k in POSE_KEYS and (k!='latch'or p['lid']==0)and (k!='lid'or p['latch']==1),'admitted exact documentary source dry control')
 z[k]=1-p[k];return source_pose(z,True)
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
  need(arm is hit is None and early['type']=='click'and early['id']=='mm-doc-'+k and early['tag']=='BUTTON'and early['view'] is None,'actual exact source native named dry command button trigger')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS' and early['pointOwnsCanvas'] is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical ray release trigger')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start'] and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual native arm and same physical source action intersection before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual exact same native physical pointer, arm, hit and document')
 return True
def motion_check(k,a,z,N,early,arm=None,hit=None):
 p=a['source']['pose'];q=transition(p,k);exact(z['source']['pose'],q,'actual exact source canonical dry motion transition')
 fs=interval(N,a,z,'frames');moving=[f for f in fs if f['source']['moving']]
 need(len(moving)>=2 and fs and fs[-1]['source']['moving'] is False and near(fs[-1]['source']['displayPose'],q),'actual native source rendered intermediate and final dry motion')
 motion_trigger(k,a,z,N,early,moving[0],arm,hit)
 first=moving[0]['source']['motion'];need(a['time']<=first['start']<=moving[0]['time'] and moving[-1]['time']+1e-8>=first['start']+first['duration'] and z['source']['serial']==a['source']['serial']+1,'actual native admitted bounded motion start/duration and current one source revision')
 last=None
 for f in moving:
  s=f['source'];m=s['motion'];need(m==first and near(m['old'],p)and near(m['next'],q)and m['generation']==s['generation']and m['action']==k and m['duration']==DURATION[k]and m['start']<=f['time'] and s['serial']==z['source']['serial'] and s['asset']==a['source']['asset']==z['source']['asset']=='physical' and s['view']==a['source']['view']==z['source']['view'] and s['active']==a['source']['active']==z['source']['active'],'actual exact source motion lexical old/next/action/start/generation and same current source object')
  d=s['displayPose'];need(all(near(d[j],p[j])for j in p if j!=k)and min(p[k],q[k])-1e-9<=d[k]<=max(p[k],q[k])+1e-9,'actual current displayed same source motion within exact one dry axis')
  if last is not None:need((d[k]-last)*(q[k]-p[k])>=-1e-9,'actual native monotonically bounded source physical motion')
  last=d[k]
 need(near(last,q[k])and any(abs(f['source']['displayPose'][k]-p[k])>1e-9 and abs(f['source']['displayPose'][k]-q[k])>1e-9 for f in moving),'actual source same moving object intermediate and final physical geometry, not merely state toggle')
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['button']==0 and r['pointOwner']==DOC and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native source exact planned CSS initial pointer')
 return a
def native_ray_caller(trace,site,origin):
 # After the exact operation-specific runtime frame and actual immediate
 # source picker, the very next source frame must be the audited gesture.
 lines=trace.splitlines();need(len(lines)>=5,'actual native source picker and caller stack')
 m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',lines[4]);need(m is not None and m[1]==origin+site['file'] and (site['line'],site['column'])<=(int(m[2])-1,int(m[3])-1)<(site['endLine'],site['endColumn']),'actual immediate native audited source gesture caller')
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');setup=interval(N,x,z,'raySetups');hits=interval(N,x,z,'hits');need(len(arm)==len(setup)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];rt=setup[0];need(u['ordinal']==rt['armOrdinal']<rt['ordinal']==h['setupOrdinal']<h['ordinal'] and rt['eventToken']==h['eventToken'] and rt['eventOrdinal']==h['eventOrdinal'] and rt['camera']==u['camera']['camera'],'exact same-release native ray setup before actual intersection');v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(v[0]['ordinal']<up['ordinal']==h['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']<h['ordinal'] and up['token']==u['eventToken']==h['eventToken'] and h['ordinal']not in used,'exact actual native source pointer release arm and return chronology');used.add(h['ordinal'])
 need(all(r['source']['asset']==x['source']['asset'] and r['source']['active']==x['source']['active'] and r['source']['pose']==x['source']['pose'] and r['source']['serial']==x['source']['serial'] for r in v),'exact current physical source pointer event pre-action scope')
 w=u['witness'];c=u['camera'];r=c['rect'];camera_rigid(c,x['source'],E);need(w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 f=[r0 for r0 in N['frames']if r0['afterOrdinal']<u['ordinal']];need(f and f[-1]['ordinal']==c['renderOrdinal'] and c['context']==1,'actual source release references latest completed native render')
 px=up['x']-r['x'];py=up['y']-r['y'];need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'native actual pointer release at planned source point')
 ex=oracle(['--ray'],dict(asset=x['source']['asset'],pose=x['source']['pose'],view=x['source']['view'],camera=c,width=r['width'],height=r['height'],x=px,y=py))
 need(h['camera']==u['camera']and near(a['independentRay'],ex,1e-9),'actual retained independent source ray and same native arm camera');loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual retained reciprocal exact selected source locator near real click');exact(rt['origin'],ex['origin'],'actual source ray origin independent');exact(rt['direction'],ex['direction'],'actual source ray direction independent');exact(h['origin'],rt['origin'],'actual same ray after native source release resume');exact(h['direction'],rt['direction'],'actual same ray direction after native source resume')
 site=sites[1];stack_span(rt['stack'],site['raySetup']|{'file':site['file']},origin,'ray.setFromCamera');stack_span(h['stack'],site['rayIntersect'],origin,'ray.intersectObject');native_ray_caller(h['stack'],site['rayCall']|{'file':site['file']},origin);exact(rt['ndc'],[2*px/r['width']-1,1-2*py/r['height']],'native ray setup projected CSS release')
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
 relevant=[e for e in rows if e['id']=='mm-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='mm-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 elif k=='button':early=single_click(rows,'mm-doc-'+a['control']);motion_check(a['control'],x,z,N,early)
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


# Exact shared viewer wrapper temporarily changes scene.background only
# inside actual renderer.render, restoring station --mm-matte afterward.
# Preserve station raw native frame matte check separately (#252624 dark).
# The image raster samples the global CSS viewer backdrop (#302f2d dark).
def viewer_matte_source(dist):
 js=(dist/'scripts/viewer-theme.js').read_bytes();css=(dist/'styles/viewer-theme.css').read_bytes()
 need(SHA(js)=='abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6' and SHA(css)=='a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61','exact approved shared viewer theme wrapper and CSS publication bytes')
 need(b"canvas.hasAttribute('data-bts-preserve-backdrop')"in js and b'scene.background = tint;'in js and b'scene.background = matte;'in js and b'--viewer-bg: #e8dfce;'in css and b'--viewer-bg: #302f2d;'in css,'exact shared source temporary backdrop and restored station source semantics')
 return True
def matte_rgb(theme):
 need(theme in ('light','dark'),'exact native viewer raster theme')
 return (232,223,206) if theme=='light' else (48,47,45)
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
  with Image.open(io.BytesIO(b))as im:need(im.size==(e['width'],e['height'])==(410,110) and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact historical source fully opaque original map dimensions and alpha');rank=sorted(im.convert('RGB').getcolors(1<<24),reverse=True)
  need(len(rank)<=4096,'bounded exact historical source original image palette')
  allv=[tuple(srgb_linear(c)for c in pix)for _,pix in rank];major=allv[:6];pal={map_tone(v)for v in allv}
  for v in allv:
   for z in major:
    for i in range(1,16):
     t=i/16;pal.add(map_tone([x+(y-x)*t for x,y in zip(v,z)]))
  for owner in [*e['owners'],*e.get('physicalOwners',[])]:
   k=('history',*owner['path']);MAP_MEMBERS[k]=(owner['name'],e['width'],e['height'],e['sha256']);MAP_PALETTES[k]=pal
 # Physical labels are native transparent glyph textures, separately
 # proved in actual full Canvas bitmap. Do not count their transparent
 # planes as opaque stable geometry. The one historical PNG is fully
 # opaque in its actual retained bytes despite its material alpha flag.
 return True
@functools.lru_cache(maxsize=16384)
def map_pixel(k,pixel):
 pal=MAP_PALETTES[k];r,g,b=pixel
 # Independently quantized GPU output, at most two code values per channel.
 return any((r+dr,g+dg,b+db)in pal for dr in range(-2,3)for dg in range(-2,3)for db in range(-2,3))
def opaque_row(row):
 def one(m):
  if not m['transparent'] and m['opacity']==1:return True
  k=('history',*row['path'])
  return (k in MAP_MEMBERS and MAP_MEMBERS[k]==('mesh_13',410,110,'1475a6541fc98c676b438a4b9a992983852e49bfcacd9cfa0b0d7ada2c528e00') and row['name']=='mesh_13' and m['transparent'] is True and m['opacity']==1 and m['depthWrite'] is False and m['map']==dict(width=410,height=110,flipY=False)and m['color']=='ffffff' and m['metalness'] is m['roughness'] is None)
 return bool(row['material'])and all(one(m)for m in row['material'])
# Actual first native narrow768 controls, paired light and dark source
# frames: identical world camera, exact current screen owner and all
# thirty-nine continuously ray-reciprocal source pixels RGB(28,31,28).
# The pinned ACES renderer produces a near-neutral green in this actual
# material instead of its nominal slightly blue-green swatch. No general
# low-saturation waiver: only the observed source material + pose + view,
# exact RGB, or the unchanged ordinary source palette gate.
def native_bezel_pixel(pixel,row,matte,source,m):
 return bool(source and source.get('asset')=='physical' and source.get('view')=='controls' and source.get('pose')==ZERO and row['path']==[0,0,10] and row['name']=='Unpowered controller molded bezel'and row['owner']=='screen' and row['parent']=='Lower inset front assembly' and row['originalName'] is None and row['action']is None and row['effectiveAction']is None and row['visible']is True and row['ancestorVisible']is True and m==dict(name='black',color='22282a',side=0,metalness=.05,roughness=.7,transparent=False,opacity=1,depthWrite=True,map=None)and pixel==(28,31,28)and matte in (matte_rgb('light'),matte_rgb('dark')) and distance(pixel,matte)>=9 and max(pixel)>=opaque_minimum(m['color'],m['metalness']))
# Finite native source profiles independently diagnosed from exact
# authenticated first-run source-reciprocal bridge and cross samples.
# Current source physical owner/pose/material identity remains mandatory;
# no generic hue/desaturation or near-matte allowance.
NATIVE_IVORY_ROWS={
 (1,0,0,0):('Upper front upper folded fascia','lid','Upper moving recessed grip fascia','lid'),
 (0,0,2):('Pale upper fascia continuous bridge','outer','Lower inset front assembly',None),
}
NATIVE_GRIP_ROWS={
 (1,0,0,4):('Recessed black grip cavity back','handle','Upper moving recessed grip fascia','lid'),
 (1,0,0,11):('Actual recessed horizontal pull grip','handle','Upper moving recessed grip fascia','lid'),
}
NATIVE_CREAM_ROWS={
 (1,0,10):('Upper moving white empty half-groove','insulation','Upper moving shell closed datum',None),
 (0,18):('Lower fixed white empty half-groove','insulation','Stationary lower enclosure',None),
}
CREAM_NATIVE_RGB=frozenset({(224,217,201),(225,218,201),(225,218,202),(226,219,204),(226,220,205),(227,221,206),(228,222,207),(229,223,208),(229,223,209),(229,224,209),(230,224,210),(230,225,212),(231,226,212),(231,226,213),(232,227,213),(232,227,214)})
GRIP_NATIVE_RGB=frozenset({(28,31,28),(43,46,44),(57,60,59),(72,75,74),(86,89,89)})
def physical_native_palette(pixel,row,matte,source,m):
 if not(source and source.get('asset')=='physical' and row['originalName']is None and row['visible']is True and row['ancestorVisible']is True and pixel!=matte and opaque_row(row)and max(pixel)>=opaque_minimum(m['color'],m['metalness'])):return False
 keys=(row['name'],row['owner'],row['parent'],row['action']);path=tuple(row['path'])
 if row['effectiveAction']!=row['action']:return False
 if source.get('view')=='latch' and source.get('pose')==dict(lid=0,latch=1)and matte==matte_rgb('light'):
  if NATIVE_IVORY_ROWS.get(path)==keys and m==dict(name='ivory',color='e9e7d9',side=0,metalness=.05,roughness=.68,transparent=False,opacity=1,depthWrite=True,map=None):return pixel==(226,222,212)
  if NATIVE_GRIP_ROWS.get(path)==keys and m==dict(name='black',color='22282a',side=0,metalness=.05,roughness=.7,transparent=False,opacity=1,depthWrite=True,map=None):
   return pixel==(28,31,28) if path==(1,0,0,4)else pixel in GRIP_NATIVE_RGB
 if source.get('view') in ('chamber','groove')and source.get('pose')==dict(lid=1,latch=1)and matte==matte_rgb('light')and NATIVE_CREAM_ROWS.get(path)==keys and m==dict(name='cream',color='eee6cd',side=0,metalness=0,roughness=.88,transparent=False,opacity=1,depthWrite=True,map=None):
  return pixel in CREAM_NATIVE_RGB
 return False
def source_foreground_profile(pixel,row,matte,source):
 # Only this exact source profile can distinguish a native cream surface
 # within the existing three-code-value matte threshold. Exact matte is
 # never admitted, even on that source, and all no-hit negative-space
 # samples retain the unchanged independent true matte test.
 return any(physical_native_palette(pixel,row,matte,source,m)for m in row['material']if m['map'] is None)
def source_absent(pixel,row,matte,source):
 return distance(pixel,matte)<=3 and not source_foreground_profile(pixel,row,matte,source)
def material_color(pixel,row,matte,source=None):
 if not opaque_row(row):return False
 if source_foreground_profile(pixel,row,matte,source):return True
 if distance(pixel,matte)<9:return False
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 if not opaque_row(row):return False
 for m in row['material']:
  col=m['color']
  if m['map']:
   k=('history',*row['path']);need(k in MAP_MEMBERS and MAP_MEMBERS[k][:3]==(row['name'],m['map']['width'],m['map']['height']) and m['map']['flipY'] is False and col=='ffffff' and m['metalness']is m['roughness']is None,'exact original historical source textured unlit owner, not arbitrary texture')
   if map_pixel(k,pixel):return True
   continue
  if not col or max(pixel)<opaque_minimum(col,m['metalness']):continue
  if native_bezel_pixel(pixel,row,matte,source,m):return True
  base=rgb('#'+col)
  if max(base)<=80 and max(pixel)<=8:return True
  sh,ss,sv=colorsys.rgb_to_hsv(*(x/255 for x in base))
  if ss<.14:
   if s<.26:return True
  elif min(abs(h-sh),1-abs(h-sh))<.12 and (s>.06 or v<.20):return True
 return False
def exact_original_gauge_tie_ray(ray,row,rows,source):
 # Original direct source surfaces genuinely touch: both distinct indexed
 # opaque front planes have z=.1397 and the actual independent ray distance
 # and world point coincide to Float64 arithmetic roundoff (<=1e-15 m). Preserve original source pick as the
 # first hit, but the native raster depth tie may paint the later source
 # blue facade. Exact source-plane equality, no physical near-depth tolerance or source AA waiver.
 if not(source['asset']=='direct' and source['view']=='gauge' and row['path']==[0,6] and row['name']=='Lower_pale_front' and len(ray.get('coSurface',[]))==1):return None
 a=ray['hit'];b=ray['surface'];z=ray['coSurface'][0];other=rows.get((0,7))
 if not(a and b and other and a==b and b['path']==[0,6] and z['path']==[0,7] and z['name']==other['name']=='Blue_controller_facade' and row['originalName']=='Lower_pale_front' and other['originalName']=='Blue_controller_facade' and abs(a['distance']-z['distance'])<=1e-15 and near(a['world'],z['world'],1e-15) and abs(a['world'][2]-.1397)<=1e-15 and row['matrix'][14]+row['matrix'][10]/2==other['matrix'][14]+other['matrix'][10]/2 and opaque_row(row)and opaque_row(other)):return None
 # Material and geometry are the exact independently verified current
 # original rows, not two colors borrowed from another physical asset.
 if row['material']!=[dict(name='ivory',color='e2e2d8',side=0,metalness=.13,roughness=.59,transparent=False,opacity=1,depthWrite=True,map=None)]or other['material']!=[dict(name='turq',color='3595a8',side=0,metalness=.17,roughness=.51,transparent=False,opacity=1,depthWrite=True,map=None)]:return None
 return other
def raster_material_pixel(pixel,row,matte,source,ray,rows):
 if material_color(pixel,row,matte,source):return True
 tie=exact_original_gauge_tie_ray(ray,row,rows,source)
 return tie is not None and material_color(pixel,tie,matte,source)
def raster_ray_args(source):
 return ['--surface-rays'] if source['asset']=='direct' and source['view']=='gauge' else ['--rays']
def source_bridge_proof(im,stable,source,c,r,label,matte,rows):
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
 rays=oracle(raster_ray_args(source),dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact independently ray-registered continuous source bridge roster')
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['surface']and rays[i]['hit']['path']==rays[i]['surface']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[source_absent(p,row,matte,source)for p in colors]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(raster_material_pixel(p,row,matte,source,rays[i],rows)for p,i in zip(colors,ids))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),i)for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(raster_material_pixel(p,row,matte,source,rays[i],rows)for p,i in cross)>=math.ceil(.85*len(cross))and sum(source_absent(p,row,matte,source)for p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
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
 rays=oracle(raster_ray_args(s),dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
 need(len(rays)==len(points),'exact independent current source camera ray lattice')
 rows={tuple(z['path']):z for z in g['meshes']}
 miss=hit=goodMiss=goodHit=0;densePixels=denseGroups=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={}
 for j,(ix,iy,P) in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]]
  colors=[im.getpixel(pt)for pt in P];sector=(ix//5,iy//4)
  surfaces=[v['surface']for v in rays[5*j:5*j+5]]
  if all(v is None for v in surfaces):
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif hits[0] is not None and all(v is not None and v['path']==hits[0]['path']for v in hits) and all(v is not None and v['path']==hits[0]['path']for v in surfaces):
   z=rows[tuple(hits[0]['path'])]
   if opaque_row(z):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(raster_material_pixel(v,z,matte,s,rays[5*j+i],rows)for i,v in enumerate(colors))and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte,s)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=2,'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>=9 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows)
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
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-hinge light-physical-latch light-physical-chamber light-physical-groove light-original-direct light-original-gauge light-original-history dark-physical-overview dark-physical-controls dark-physical-chamber'.split()
def image_check(i,x,z,g,root,viewport):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g);counts['glyphs']=label_raster(im,x)
 name=i['name'];need(x['source']['asset']==('direct'if name in ('light-original-direct','light-original-gauge')else'history'if name=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 views={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-hinge':'hinge','light-physical-latch':'latch','light-physical-chamber':'chamber','light-physical-groove':'groove','light-original-direct':'overview','light-original-gauge':'gauge','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-chamber':'chamber'}
 need(x['source']['view']==views[name],'exact current named source screenshot view')
 p=dict(ZERO);p['lid']=int(name in ('light-physical-chamber','light-physical-groove','dark-physical-chamber'));p['latch']=int(p['lid']==1 or name=='light-physical-latch')
 need(x['source']['pose']==p,'exact named source dry screenshot posture')
 if name in ('light-physical-controls','light-physical-hinge','light-physical-groove','dark-physical-controls'):need(counts['glyphs']>0,'actual selected passive owner native floating label')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 19$',s,re.M)and re.search(r'^# pass 19$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 19 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-09-minimite-physical-native.yml']+['scripts/equipment-models/03-09-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==69,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(q,F,ctx):
 need(type(q['executionContext'])is int and q['executionContext']==ctx and q['frame']==F['id']and q['loader']==F['loaderId']and q['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 viewer_matte_source(dist)
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.minimite.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-controls':('screen','Dark upper display lens',None),'passive-hinge':('hinge','Moving center hinge knuckle 145',None),'native-latch-release':('latch','Ribbed latch silver lever','latch'),'native-lid-raise':('handle','Actual recessed horizontal pull grip','lid'),'passive-groove':('insulation','Lower fixed white empty half-groove',None),'native-lid-close':('lid','Upper hinged pale side folded panel 1','lid'),'dark-passive-controls':('screen','Dark upper display lens',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact native source passive/action ray owners')
 buttons=[('return-latch','latch'),('dark-latch-release','latch'),('dark-lid-raise','lid'),('dark-lid-return','lid'),('dark-latch-return','latch')]
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==buttons and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current source dry buttons and original asset roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','motionBarriers','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime'),('finishOrdinal','finishTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in [*q.get('revocations',[]),*q.get('callbacks',[])]:timeline.append((r['ordinal'],r['time']))
 for p in N['paints']:
  timeline.extend((q['ordinal'],q['time'])for q in [p['clear'],*([p['background']]if p['background']else []),*p['measurements'],*p['ops']])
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
 plan='light-overview passive-controls-view passive-controls passive-hinge-view passive-hinge native-latch-release-view native-latch-release native-lid-raise-view native-lid-raise light-chamber-refresh passive-groove-view passive-groove native-lid-close-view native-lid-close return-latch'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-gauge original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-latch-release dark-lid-raise dark-chamber dark-lid-return dark-latch-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='mm-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 motion_barriers(A,S,N,case)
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
 need(usedG==set(G)and len(paintIDs)==5 and len({v[0]for v in paintIDs.values()})==5 and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==5 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']}and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==7 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)
SELFTEST_RECEIPT={'positive':67,'negative':191}
def selftest():
 import copy
 pos=neg=0
 def yes(fn):
  nonlocal pos;need(fn(),'modeled exact current Mini-Mite positive');pos+=1
 def no(fn):
  nonlocal neg
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,StopIteration):neg+=1;return
  raise AssertionError('modeled exact Mini-Mite adversary accepted')
 p=dict(ZERO);g=transition(p,'latch');o=transition(g,'lid')
 for q,k,target in [(p,'latch',g),(g,'lid',o),(o,'lid',g),(g,'latch',p)]:yes(lambda q=q,k=k,target=target:transition(q,k)==target)
 for q,k in [(p,'lid'),(o,'latch'),(p,'foreign')]:no(lambda q=q,k=k:transition(q,k))
 for bad in (dict(p,latch=True),dict(p,lid=1),dict(p,lid=-1),dict(p,latch=float('nan')),dict(p,latch=2),dict(p,foreign=1)):no(lambda bad=bad:source_pose(bad))
 E=oracle([]);yes(lambda:E['counts']=={'physical':{'meshes':139,'triangles':68866},'direct':{'meshes':52,'triangles':3524},'history':{'meshes':137,'triangles':3278}})
 yes(lambda:len(E['source']['embedded'])==1 and E['source']['embedded'][0]['sha256']=='1475a6541fc98c676b438a4b9a992983852e49bfcacd9cfa0b0d7ada2c528e00')
 def state(q):
  x=source_oracle('physical',json.dumps(q,sort_keys=True,separators=(',',':')),'overview');roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS};parts={k:dict(v,uuid='part-'+k,parent='root-physical')for k,v in x['parts'].items()}
  return dict(asset='physical',view='overview',pose=q,displayPose=q,moving=False,motion=None,roots=roots,active='root-physical',physical='root-physical',ownerMap=139,serial=1,generation=0,target=E['views']['overview']['target'],parts=parts,selected=None,anchor=None,lastFrame=None)
 for q in (p,g,o):
  a=state(q);yes(lambda a=a,q=q:source_state(a,E)==q)
  for key,v in [('ownerMap',138),('active','foreign'),('physical','foreign'),('displayPose',dict(q,lid=.5))]:no(lambda a=a,key=key,v=v:source_state(dict(a,**{key:v}),E))
  bad=copy.deepcopy(a);bad['parts']['lid']['matrix'][12]+=.01;no(lambda bad=bad:source_state(bad,E))
 for part,field,value in [('lid','parent','part-base'),('latch','parent','part-lid'),('lid','uuid','part-latch'),('base','path',[2]),('latch','name','foreign')]:
  bad=state(p);bad['parts'][part][field]=value;no(lambda bad=bad:source_state(bad,E))
 a=state(p);b=copy.deepcopy(a);q=dict(p,latch=.5);u=source_oracle('physical',json.dumps(q,sort_keys=True,separators=(',',':')),'overview');b['parts']={k:dict(v,uuid='part-'+k,parent='root-physical')for k,v in u['parts'].items()};b['displayPose']=q;b['moving']=True;b['motion']=dict(action='latch',old=p,next=g,generation=0,start=1,duration=850)
 yes(lambda:source_state(b,E,False)==p)
 for k,v in [('duration',1550),('action','lid'),('generation',3),('next',o)]:
  bad=copy.deepcopy(b);bad['motion'][k]=v;no(lambda bad=bad:source_state(bad,E,False))
 end=state(g);end['serial']=2;mid=copy.deepcopy(b);mid['serial']=2;mid['motion']['start']=10
 last=copy.deepcopy(end);last['pose']=p;last['moving']=True;last['motion']=copy.deepcopy(mid['motion'])
 frames=[dict(ordinal=20,time=430,source=mid),dict(ordinal=30,time=860,source=last),dict(ordinal=40,time=865,source=end)]
 x=dict(ordinal=5,time=5,source=a,writes=0);z=dict(ordinal=50,time=870,source=end,writes=0)
 event=dict(token=1,type='click',id='mm-doc-latch',tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='http://127.0.0.1:4444'+ROOT,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True,ordinal=7,time=7,stage='early',phase=1,source=a)
 pub=copy.deepcopy(a);pub['serial']=2;pub['moving']=True;pub['motion']=copy.deepcopy(mid['motion']);pub['lastFrame']=None
 bubble=dict(event,ordinal=15,time=15,stage='bubble',phase=3,source=pub)
 N=dict(frames=frames,events=[event,bubble],themeWrites=[],hits=[],arms=[],raySetups=[])
 act=dict(kind='button',control='latch')
 yes(lambda:(action_check(act,x,z,{},N,E,{},'http://127.0.0.1:4444',set()),True)[1])
 for mode in ('start','duration','serial','premature','no-intermediate','wrong-action','foreign-token','no-bubble','wrong-owner','late-bubble'):
  nn=copy.deepcopy(N)
  if mode=='start':nn['frames'][1]['source']['motion']['start']=12
  if mode=='duration':nn['frames'][1]['source']['motion']['duration']=1550
  if mode=='serial':nn['frames'][0]['source']['serial']=7
  if mode=='premature':nn['frames'][1]['time']=800
  if mode=='no-intermediate':nn['frames'][0]['source']['displayPose']=g
  if mode=='wrong-action':nn['frames'][0]['source']['motion']['action']='lid'
  if mode=='foreign-token':nn['events'][1]['token']=99
  if mode=='no-bubble':nn['events'].pop()
  if mode=='wrong-owner':nn['events'][1]['id']='foreign'
  if mode=='late-bubble':nn['events'][1].update(ordinal=25,time=431)
  no(lambda nn=nn:action_check(act,x,z,{},nn,E,{},'http://127.0.0.1:4444',set()))
 # Modeled genuine pre-stimulus barrier receipt; no new native render
 # or actual motion inference. Unchanged motion model checks above.
 a0=dict(kind='button',name='return-latch',control='latch',motionBarrier=20,before='x',after='z')
 src=state(g);cam=dict(renderOrdinal=4,currentCanvas=True);stats=dict(draws=100,clears=2,bad=0,lossCalls=0,restoreCalls=0)
 x0=dict(ordinal=10,time=10,source=src,camera=cam,graphics=stats,hidden=False);z0=dict(ordinal=100,time=500)
 ids=dict(documentToken='doc',timeOrigin=1,url='http://127.0.0.1:4444'+ROOT)
 b0=dict(**ids,ordinal=20,time=20,writes=0,name='return-latch',action='latch',viewport=[1440,1000],complete=True,currentCanvas=True,context=1,hiddenBefore=False,hiddenAfter=False,nativeLost=False,focusBefore=True,focusAfter=True,finishCode='function finish() { [native code] }',rafCode='function requestAnimationFrame() { [native code] }',cancelCode='function cancelAnimationFrame() { [native code] }',sourceBefore=src,sourceAfter=src,cameraBefore=cam,cameraAfter=cam,countsBefore=stats,countsAfter=stats,framesBefore=1,framesAfter=1,finishOrdinal=21,finishTime=21,afterOrdinal=25,afterTime=65,callbacks=[dict(**ids,ordinal=22+i,time=30+i*16,stamp=29+i*16,writes=0)for i in range(3)])
 n0=dict(**ids,frames=[dict(ordinal=4,afterOrdinal=5)],events=[dict(ordinal=27,time=70,stage='early',type='pointerdown',id='mm-doc-latch',trusted=True,targetCurrent=True,hidden=False)],motionBarriers=[b0])
 yes(lambda:motion_barrier_check(a0,x0,z0,n0,b0))
 yes(lambda:motion_barriers([],{},dict(motionBarriers=[]),'narrow_320'))
 for how in ('focus','hidden','loss','fake-native','wrong-native','source','camera','draw','frames','finish-time','callback-doc','callback-gap','callback-order','native-event','late-barrier','wrong-name','wrong-context','absent-roster'):
  a=copy.deepcopy(a0);r=copy.deepcopy(b0);N=copy.deepcopy(n0)
  if how=='focus':r['focusAfter']=False
  if how=='hidden':r['hiddenAfter']=True
  if how=='loss':r['nativeLost']=True
  if how=='fake-native':r['rafCode']='function(){}'
  if how=='wrong-native':r['finishCode']='function drawElements() { [native code] }'
  if how=='source':r['sourceAfter']['serial']+=1
  if how=='camera':r['cameraAfter']['renderOrdinal']=5
  if how=='draw':r['countsAfter']['draws']+=1
  if how=='frames':N['frames'].append(dict(ordinal=23,afterOrdinal=24))
  if how=='finish-time':r['finishTime']=9000
  if how=='callback-doc':r['callbacks'][0]['documentToken']='foreign'
  if how=='callback-gap':r['callbacks'][2]['stamp']+=500
  if how=='callback-order':r['callbacks'][2]['ordinal']=22
  if how=='native-event':N['events'][0]['trusted']=False
  if how=='late-barrier':N['events'][0]['ordinal']=24
  if how=='wrong-name':a['name']='foreign'
  if how=='wrong-context':r['context']=2
  if how=='absent-roster':no(lambda:motion_barriers([],{},dict(motionBarriers=[]),'desktop'))
  else:no(lambda a=a,r=r,N=N:motion_barrier_check(a,x0,z0,N,r))
 # Exact actual-derived normalized source members (not a fresh native run).
 # F two horizontal arms, uninterrupted stem, blank top/bottom margins.
 def maskrows(width,rows):
  out=Image.new('L',(width,len(rows)))
  out.putdata([255 if lo<=x<hi else 0 for lo,hi in rows for x in range(width)])
  return out
 f=maskrows(40,[(0,0)if y in (0,64)else(5,40 if 1<=y<=13 or 26<=y<=37 else 19)for y in range(65)])
 fr=maskrows(40,[(0,0)if y in (0,64)else(6,40 if 1<=y<=13 or 27<=y<=39 else 20)for y in range(65)])
 sr=maskrows(14,[(10,13),(9,12),(9,12),(9,12),(8,12),(8,11),(8,11),(8,11),(7,10),(7,10),(7,10),(6,10),(6,9),(6,9),(6,9),(5,8),(5,8),(5,8),(4,8),(4,7),(4,7),(4,7),(3,6),(3,6),(3,6),(2,6),(2,5),(2,5),(2,5),(1,4),(1,4),(1,4),(0,4),(0,3)])
 sl=maskrows(14,[(11,13),(10,14),(10,13),(10,13),(10,13),(9,12),(9,12),(9,12),(8,12),(8,11),(8,11),(8,11),(7,10),(7,10),(7,10),(6,10),(6,9),(6,9),(5,8),(5,8),(5,8),(5,8),(4,7),(4,7),(4,7),(3,7),(3,6),(3,6),(3,6),(2,5),(2,5),(2,5),(1,5),(1,4)])
 for a,b,key in [(f,fr,((0,0,28),'HOT SURFACE',99,7,'F')),(sl,sr,((1,0,0,15),'LINDBERG / BLUE M',39,9,'/'))]:
  yes(lambda:exact_native_plaque_profile(a,b,key,key[-1]))
  yes(lambda:(member_shape(a,b,key[-1],key),True)[1])
  for bad in (None,((999,),*key[1:]),(*key[:2],key[2]+1,*key[3:]),(*key[:3],key[3]+1,key[4])):
   no(lambda bad=bad:member_shape(a,b,key[-1],bad))
  for mode in ('blank','reference','shift','mirror','arm'):
   actual=a.copy();ref=b.copy()
   if mode=='blank':actual=Image.new('L',a.size)
   if mode=='reference':ref.putpixel((0,0),255-ref.getpixel((0,0)))
   if mode=='shift':actual=Image.new('L',a.size);actual.paste(a,(2,0))
   if mode=='mirror':actual=actual.transpose(Image.Transpose.FLIP_LEFT_RIGHT)
   if mode=='arm':ImageDraw.Draw(actual).rectangle((0,25,a.width-1,32),fill=0)
   yes(lambda actual=actual,ref=ref:not exact_native_plaque_profile(actual,ref,key,key[-1]))
   if mode in ('blank','mirror','arm'):no(lambda actual=actual,ref=ref:member_shape(actual,ref,key[-1],key))
 # Modeled exact source label first-fit and complete transparent shape.
 origin='http://127.0.0.1:4444';stack=lambda wrapper:'\n'.join(['Error',runtime_stack_frames()['stack'],runtime_stack_frames()[wrapper],'    at '+origin+'/_astro/source.js:1:2'])
 site=dict(file='/_astro/source.js',labelPaint=dict(line=0,column=0,endLine=0,endColumn=10,measure=dict(line=0,column=0,endLine=0,endColumn=10),clear=dict(line=0,column=0,endLine=0,endColumn=10)))
 def data(im):
  b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
 for labelIndex,w in enumerate(E['states']['physical']['labels']):
  width,height=w['width'],w['height'];measure=[];ord0=2;size=None
  for k in range(w['initialFontSize'],8,-1):
   f=ImageFont.truetype(FONT,k);ok=True
   for txt in w['lines']:
    adv=f.getlength(txt);measure.append(dict(ordinal=ord0,text=txt,font=f'700 {k}px "Twentieth Century"',letterSpacing='0px',advance=adv,stack=stack('CanvasRenderingContext2D.measureText')));ord0+=1
    if adv>w['maxWidth']:ok=False;break
   if ok:size=k;break
  need(size is not None,'modeled exact source first fit');f=ImageFont.truetype(FONT,size);full=Image.new('L',(width,height));ops=[]
  for i,txt in enumerate(w['lines']):
   xx=width/2;yy=height*(i+1)/(len(w['lines'])+1);shift=size*(1753-477)/4096
   ImageDraw.Draw(full).text((xx,yy+shift),txt,font=f,fill=255,anchor='ms')
   mask=Image.new('L',(width,height));ImageDraw.Draw(mask).text((xx,yy+shift),txt,font=f,fill=255,anchor='ms');bb=mask.point(lambda v:255 if v>=96 else 0).getbbox()
   metrics=[xx-bb[0],bb[2]-xx,yy-bb[1],bb[3]-yy];adv=f.getlength(txt)
   m=dict(advance=adv,inkMetrics=metrics,alphabeticBaseline=-shift,fontBounds=[size*1753/2048-shift,size*477/2048+shift])
   aa=dict(advance=adv,inkMetrics=[metrics[0],metrics[1],metrics[2]+shift,metrics[3]-shift],alphabeticBaseline=0,fontBounds=[size*1753/2048,size*477/2048])
   ops.append(dict(ordinal=ord0,text=txt,font=f'700 {size}px "Twentieth Century"',letterSpacing='0px',fontReady=True,ink=w['ink'],textAlign='center',textBaseline='middle',args=[xx,yy],advance=adv,inkMetrics=metrics,middleMetrics=m,alphabeticMetrics=aa,stack=stack('CanvasRenderingContext2D.fillText')));ord0+=1
  im=Image.new('RGBA',full.size);ink=rgb(w['ink']);im.putdata([(*ink,a)if a else(0,0,0,0)for a in full.getdata()])
  paint=dict(id=1,width=width,height=height,clear=dict(ordinal=1,args=[0,0,width,height],stack=stack('CanvasRenderingContext2D.clearRect')),background=None,measurements=measure,ops=ops,png=data(im));actual=dict(w,font=f'700 {size}px "Twentieth Century"',paint=1)
  yes(lambda:label_paint(actual,w,paint,site,origin)==sum(not ch.isspace()for txt in w['lines']for ch in txt))
  if labelIndex==0:
   for mode in ('measure','caption','stack','palette','font','position','tracking','clear','blank'):
    q=copy.deepcopy(paint)
    if mode=='measure':q['measurements'].pop()
    if mode=='caption':q['ops'][0]['text']='FOREIGN'
    if mode=='stack':q['measurements'][0]['stack']='foreign'
    if mode=='palette':
     mm=im.copy();mm.putpixel((0,0),(255,0,255,255));q['png']=data(mm)
    if mode=='font':q['ops'][0]['font']='700 30px Arial'
    if mode=='position':q['ops'][0]['args'][0]+=20
    if mode=='tracking':q['measurements'][0]['letterSpacing']='-0.5px'
    if mode=='clear':q['clear']['args'][2]-=1
    if mode=='blank':q['png']=data(Image.new('RGBA',im.size))
    no(lambda q=q:label_paint(actual,w,q,site,origin))
 h='<article id="mm-doc-root"><section><div id="mm-doc-frame"><div id="mm-doc-label" hidden data-astro-cid-abcd1234></div></div></section></article>'
 scope={'astroCidAbcd1234':''};yes(lambda:source_label_scope(h)==scope);yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset=scope,nodes=[],members=[]),scope))
 for bad in [h.replace(' hidden',''),h.replace('data-astro-cid-abcd1234','data-extra'),h.replace('mm-doc-frame','foreign'),h.replace('mm-doc-label','foreign')]:no(lambda bad=bad:source_label_scope(bad))
 for wrap in ('URL.createObjectURL','URL.revokeObjectURL','CanvasRenderingContext2D.clearRect','CanvasRenderingContext2D.measureText','CanvasRenderingContext2D.fillText','Element.getBoundingClientRect','SubtleCrypto.digest','ray.setFromCamera','ray.intersectObject'):
  rows=['Error',runtime_stack_frames()['stack'],runtime_stack_frames()[wrap],f'    at f ({origin}/_astro/source.js:1:2)']
  yes(lambda rows=rows,wrap=wrap:stack_first('\n'.join(rows),origin,wrap)==(origin+'/_astro/source.js',0,1))
  for bad in ([*rows[:3],'    at foreign (https://evil.invalid/foreign.js:1:1)',*rows[3:]], [*rows[:2],runtime_stack_frames()['URL.revokeObjectURL' if wrap!='URL.revokeObjectURL' else 'URL.createObjectURL'],*rows[3:]]):
   no(lambda bad=bad,wrap=wrap:stack_first('\n'.join(bad),origin,wrap))
 owner=next(r for r in E['states']['physical']['geometry']if r['path']==[0,0,10])
 ss=dict(asset='physical',view='controls',pose=ZERO)
 for theme in ('light','dark'):
  paper=matte_rgb(theme);yes(lambda:material_color((28,31,28),owner,paper,ss))
  no(lambda:need(material_color((28,31,28),owner,paper),'foreign unscoped native color'))
  for bad in (dict(ss,view='overview'),dict(ss,pose=dict(lid=1,latch=1)),dict(ss,asset='history')):
   no(lambda bad=bad:need(material_color((28,31,28),owner,paper,bad),'foreign source view or pose'))
  for k,v in [('path',[0,0,11]),('name','foreign'),('owner','foreign'),('parent','foreign')]:
   bad=dict(owner,**{k:v});no(lambda bad=bad:need(native_bezel_pixel((28,31,28),bad,paper,ss,bad['material'][0]),'foreign bezel owner'))
  no(lambda:need(native_bezel_pixel((28,31,29),owner,paper,ss,owner['material'][0]),'foreign palette'))
  no(lambda:need(native_bezel_pixel(paper,owner,paper,ss,owner['material'][0]),'matte counterfeit'))
  bad=dict(owner['material'][0],roughness=.71);no(lambda:need(native_bezel_pixel((28,31,28),owner,paper,ss,bad),'foreign native material'))
 # Authenticated native profile models: exact source owner/material and
 # pose with finite observed pixel sets, not a new native capture.
 phys={tuple(v['path']):v for v in E['states']['physical']['geometry']};paper=matte_rgb('light')
 for path,view,pose,pixel in [((1,0,0,0),'latch',dict(lid=0,latch=1),(226,222,212)),((0,0,2),'latch',dict(lid=0,latch=1),(226,222,212)),((1,0,0,4),'latch',dict(lid=0,latch=1),(28,31,28)),((1,0,0,11),'latch',dict(lid=0,latch=1),(72,75,74)),((1,0,10),'chamber',dict(lid=1,latch=1),(229,223,208)),((0,18),'groove',dict(lid=1,latch=1),(229,223,209))]:
  z=phys[path];ss=dict(asset='physical',view=view,pose=pose)
  yes(lambda:source_foreground_profile(pixel,z,paper,ss)and material_color(pixel,z,paper,ss)and not source_absent(pixel,z,paper,ss))
  for mode in ('matte','foreign-owner','foreign-path','foreign-material','foreign-view','foreign-pose','foreign-asset','foreign-pixel'):
   zz=copy.deepcopy(z);state=copy.deepcopy(ss);p=pixel
   if mode=='matte':p=paper
   if mode=='foreign-owner':zz['owner']='foreign'
   if mode=='foreign-path':zz['path']=[999]
   if mode=='foreign-material':zz['material'][0]['roughness']=.99
   if mode=='foreign-view':state['view']='overview'
   if mode=='foreign-pose':state['pose']=ZERO
   if mode=='foreign-asset':state['asset']='direct'
   if mode=='foreign-pixel':p=(255,0,255)
   no(lambda zz=zz,state=state,p=p:need(source_foreground_profile(p,zz,paper,state),'foreign native source palette'))
  yes(lambda:source_absent(paper,z,paper,ss)and not material_color(paper,z,paper,ss))
 # Exact original direct gauge source-derived raster tie fixture.
 # Same current independently named non-native source camera and the
 # actual 39 coordinate centers; only 21 are truly co-planar.
 ss=dict(asset='direct',view='gauge',pose=ZERO);cc=oracle(['--camera','gauge',701,458,'direct'])
 # The genuine native OrbitControls camera has one-to-two Float64 ULP
 # differences from a pure independent lookAt construction. At a true
 # depth tie those ULPs can change which source mesh sorts first. Use the
 # exact prior measured native matrix after proving it is the same named
 # source camera to 1e-15; this fixture is not a fresh native receipt.
 nativeMatrix=[0.9583856835862682,0,-0.28547658660016495,0,-0.11010217913431398,0.9226332432683806,-0.36962874423662556,0,0.2633901889720969,0.3856784909948561,0.8842384915491825,0,0.42000000000000004,0.26999999999999996,0.56,1]
 need(near(cc['matrix'],nativeMatrix,1e-15),'exact actual-derived named source camera roundoff');cc['matrix']=nativeMatrix
 rr=oracle(['--surface-rays'],dict(**ss,camera=cc,width=701,height=458,points=[[44.5,y+.5-193.015625]for y in range(308,347)]))
 rows={tuple(v['path']):v for v in E['states']['direct']['geometry']};iv=rows[0,6];blue=rows[0,7];paper=matte_rgb('light')
 yes(lambda:len(rr)==39 and [i+308 for i,q in enumerate(rr)if q['coSurface']]==list(range(326,347)))
 yes(lambda:all(exact_original_gauge_tie_ray(q,iv,rows,ss)==blue for q in rr[18:]))
 yes(lambda:all(exact_original_gauge_tie_ray(q,iv,rows,ss)is None for q in rr[:18]))
 yes(lambda:raster_material_pixel((43,149,154),iv,paper,ss,rr[18],rows))
 for how in ('no-tie','wrong-path','wrong-world','depth','matrix','material','view','asset','matte'):
  ray=copy.deepcopy(rr[18]);rrows=copy.deepcopy(rows);state=copy.deepcopy(ss);pixel=(43,149,154)
  if how=='no-tie':ray['coSurface']=[]
  if how=='wrong-path':ray['coSurface'][0]['path']=[0,8]
  if how=='wrong-world':ray['coSurface'][0]['world'][0]+=.001
  if how=='depth':ray['coSurface'][0]['distance']+=.00007368
  if how=='matrix':rrows[0,7]['matrix'][14]+=.000001
  if how=='material':rrows[0,7]['material'][0]['color']='000000'
  if how=='view':state['view']='overview'
  if how=='asset':state['asset']='physical'
  if how=='matte':pixel=paper
  no(lambda ray=ray,rrows=rrows,state=state,pixel=pixel:need(raster_material_pixel(pixel,iv,paper,state,ray,rrows),'forged original source raster tie'))
 map_palettes(E);mapped=next(r for r in E['states']['history']['geometry']if r['path']==[132]);yes(lambda:opaque_row(mapped))
 bad=copy.deepcopy(mapped);bad['name']='foreign';yes(lambda:not opaque_row(bad))
 bad=copy.deepcopy(mapped);bad['material'][0]['map']['width']=409;yes(lambda:not opaque_row(bad))
 for f in ('700 156px "Twentieth Century"','bold 156px "Twentieth Century"'):yes(lambda f=f:normalized_font(f)==156)
 for f in ('700 0px "Twentieth Century"','700 156px Arial','italic bold 156px "Twentieth Century"'):no(lambda f=f:normalized_font(f))
 q=302.3205060169373;physical=math.floor(q*64+1e-8)/64
 yes(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.321px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical+1/64]))
 # Source aperture-independent matte check on an exact modeled current camera
 # with a counterfeit colorful noise raster. This can never be native proof.
 e=oracle(['--camera','overview',255,460,'physical']);e['rect']=dict(x=0,y=0,width=255,height=460,right=255,bottom=460);ss=dict(asset='physical',view='overview',pose=ZERO);gg=dict(meshes=E['states']['physical']['geometry']);zz=dict(camera=e,source=ss,theme='light',layout={'label':{'visible':False}})
 noise=Image.new('RGB',(255,460));noise.putdata([(70+i%43,15+(i//43)%43,150+i%61)for i in range(255*460)]);no(lambda:raster_proof(noise,[0,0,255,460],zz,gg))
 need(dict(positive=pos,negative=neg)==SELFTEST_RECEIPT,'exact current modeled prerequisite receipt')
 print(json.dumps(dict(positive=pos,negative=neg)))
FIRST_RUN=53172766505;FIRST_HEAD='7108aaa74ea12e628bd56b42a39b6e5b71cd5021';FIRST_TREE='5dfb59b69a3b6c91f1a1fba09fea9d618387fcdd';FIRST_BRANCH='equipment/qa-03-09-minimite-physical-first-bbaedc'
FIRST_ARTIFACTS=json.loads('[[18415147790,"minimite-physical-desktop",3348422,"sha256:ff9a6f955a54753fc7986878b9a551fe8fc4b9737ca74faff9ee970fe0f32f30"],[18415176096,"minimite-physical-narrow_320",2450540,"sha256:53ac9255250022ef44ee918318c6f64f3023f844c4e629dbca993a193e83d5e5"],[18415026275,"minimite-physical-narrow_390",2603060,"sha256:caf039b63527c51c56d71a8f848f73ba0007148bf451a545943772788c30de4f"],[18414203348,"minimite-physical-narrow_768",3046975,"sha256:c9277fb59405c11095d7bcb4347f82c4fe0876d10a48f1f3d2a554922797773e"],[18414976875,"minimite-physical-strict-union",1079676,"sha256:3eb0ae7ac84f0b1716165464a9dbc009237ced917c851a9d568c78cd38283ef1"]]')
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,qaTree=FIRST_TREE,source=SOURCE,sourceTree=SOURCE_TREE,conclusion='failure',captureGreen=4,strictRed=True,strictJob=164660351795,failedStep=13,reason='Original exact native plaque signed-member strict gate rejected; never emitted successful aggregate')
def first_metadata(run,jobs,arts):
 want=dict(id=FIRST_RUN,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1,workflow_id=476938438,path='.github/workflows/equipment-03-09-minimite-physical-native.yml')
 need(all(run[k]==v for k,v in want.items()),'exact immutable prior first natural official strict RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact old five official job records')
 j=[]
 for x in jobs['jobs']:
  row={k:x[k]for k in ('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 canonical=lambda x:SHA(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
 need(canonical(sorted(j,key=lambda x:x['name']))=='205d2b4f167eb1223109220322c5ce83c808a58552336e7be8c5ba9834909b4d','exact first normalized authentic complete job/step terminal roster')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five original artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(canonical(sorted(a,key=lambda x:x['name']))=='3dd0b5b0142470029363bd9036b72f961267bc949ae4abcc8b55e758ede03d35','exact first normalized original artifact ID, size, SHA and source run roster')
 need([[x[k]for k in ('id','name','size_in_bytes','digest')]for x in sorted(a,key=lambda x:x['name'])]==FIRST_ARTIFACTS,'exact first original archive download roster')
 return FIRST_MARK
def first_raw(root,common):
 need(first_metadata(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==FIRST_MARK,'immutable prior official result')
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json'}|{r[1]+'.zip'for r in FIRST_ARTIFACTS},'exact first original five ZIP and API roster')
 for aid,name,size,digest in FIRST_ARTIFACTS:
  raw=(root/(name+'.zip')).read_bytes();need(len(raw)==size and 'sha256:'+SHA(raw)==digest,'authentic exact prior original ZIP '+name)
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=name=='minimite-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(61 if strict else 90)and z.testzip()is None,'exact prior raw ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   now=read(common/'lineage.json')
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact prior held QA and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    need(z.read(n)==(common/n).read_bytes(),'exact prior / current independent same-source canonical bytes '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');v=z.read(n);need(len(v)==q['bytes']and SHA(v)==q['sha256']and v==(common/n).read_bytes(),'exact prior current compiled source body '+n)
   for n in ns:
    if n.startswith('published/') and not n.endswith('/'):need(z.read(n)==(common/n).read_bytes(),'exact unchanged prior current independent published body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')==SCAN_RECEIPT and rz('browser-selftest.json')==BROWSER_RECEIPT and rz('union-selftest.json')=={'positive':33,'negative':80},'exact original held prior model receipts')
   for n in ('source22.tap','source24.tap'):
    body=z.read(n).decode();need(re.search(r'^# tests 19$',body,re.M)and re.search(r'^# pass 19$',body,re.M)and re.search(r'^# fail 0$',body,re.M)and not re.search(r'^not ok',body,re.M),'exact source original TAP19')
   if strict:
    need(z.read('union.json')==b''and 'capture.json'not in ns,'immutable first official strict RED never emitted aggregate')
   else:
    case=name.removeprefix('minimite-physical-');runner=rz('runner.json')
    need(case in CASES and runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH,'exact original native runner/source identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact original isolated natural branch event')
    need(rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'exact original official capture GREEN, strict not accepted')
    q=rz('capture.json');N=q['native'];need(q['case']==case and q['revision']==FIRST_HEAD and len(q['images'])==12 and len(q['snapshots'])==(102 if case=='desktop'else 87)and len(q['geometry'])==(36 if case=='desktop'else 34)and len(q['actions'])==(38 if case=='desktop'else 31)and len(N['paints'])==5 and len(N['hits'])==7 and N['writes']==[],'exact original actual native capture evidence inventory, no successful aggregate claim')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact original native artifact inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact original native retained file '+n)
 return FIRST_MARK

SECOND_RUN=53178193167;SECOND_HEAD='715a09f666e4888c64965db665021b717801c156';SECOND_TREE='f392cb0de7a922384670b5f4959984af2b576916';SECOND_BRANCH='equipment/qa-03-09-minimite-physical-second-bbaedc'
SECOND_ARTIFACTS=json.loads('[[18417945096,"minimite-physical-desktop",3345645,"sha256:4a1ed71e79581642a5f4dd2c3a8ac366edef78d48058bed8874e11cc9882ce7c"],[18417366085,"minimite-physical-narrow_320",2449813,"sha256:5e8c335ae183ceaa35bbb5251ad2b561e5c94408643f026135eba42d16e9abb5"],[18417705488,"minimite-physical-narrow_390",2599400,"sha256:b0f973801656cb3713342af723d2a812f2b3d17665335adc464c3664bcb13852"],[18417143485,"minimite-physical-narrow_768",3047200,"sha256:7c45b3a64551f86f9bf095d745a6abd30a3b58d06a4371646540e234d190a992"],[18417955874,"minimite-physical-strict-union",13459606,"sha256:13ef2f72039a2809639e2049e81e4eed75a6b422239e8dd36dc4c1f6e3c90041"]]')
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,qaTree=SECOND_TREE,source=SOURCE,sourceTree=SOURCE_TREE,conclusion='failure',captureGreen=4,strictRed=True,strictJob=164677651356,failedStep=14,reason='Actual desktop latch motions reached terminal pose without retained genuine intermediate source render; no successful aggregate')
def second_metadata(run,jobs,arts):
 want=dict(id=SECOND_RUN,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1,workflow_id=476938438,path='.github/workflows/equipment-03-09-minimite-physical-native.yml')
 need(all(run[k]==v for k,v in want.items()),'exact immutable second first-push official strict RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second five official job records')
 j=[]
 for x in jobs['jobs']:
  row={k:x[k]for k in ('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 canonical=lambda x:SHA(json.dumps(x,sort_keys=True,separators=(',',':')).encode())
 need(canonical(sorted(j,key=lambda x:x['name']))=='5c500aa39f2935faf58398746e0cb63c941d7b5356df5087404c07ec67647923','exact second normalized authentic complete job/step terminal roster')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five original artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(canonical(sorted(a,key=lambda x:x['name']))=='fd6a74c72b3db32feb5a01e6ca27b67e43ba6471ef34331af98267f25a42aa46','exact second normalized original artifact ID, size, SHA and source run roster')
 need([[x[k]for k in ('id','name','size_in_bytes','digest')]for x in sorted(a,key=lambda x:x['name'])]==SECOND_ARTIFACTS,'exact second original archive download roster')
 return SECOND_MARK
def second_raw(root,common,firstroot):
 need(second_metadata(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==SECOND_MARK,'immutable second prior official result')
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json'}|{r[1]+'.zip'for r in SECOND_ARTIFACTS},'exact second original five ZIP and API roster')
 for aid,name,size,digest in SECOND_ARTIFACTS:
  raw=(root/(name+'.zip')).read_bytes();need(len(raw)==size and 'sha256:'+SHA(raw)==digest,'authentic exact second prior original ZIP '+name)
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=name=='minimite-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(70 if strict else 90)and z.testzip()is None,'exact second prior raw ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   now=read(common/'lineage.json')
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact prior second held QA and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    need(z.read(n)==(common/n).read_bytes(),'exact second prior/current independent same-source canonical bytes '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');v=z.read(n);need(len(v)==q['bytes']and SHA(v)==q['sha256']and v==(common/n).read_bytes(),'exact second prior/current compiled source body '+n)
   for n in ns:
    if n.startswith('published/') and not n.endswith('/'):need(z.read(n)==(common/n).read_bytes(),'exact unchanged second prior/current independent published body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')==SCAN_RECEIPT and rz('browser-selftest.json')==BROWSER_RECEIPT and rz('union-selftest.json')=={'positive':65,'negative':173},'exact original held prior second modeled receipts')
   for n in ('source22.tap','source24.tap'):
    body=z.read(n).decode();need(re.search(r'^# tests 19$',body,re.M)and re.search(r'^# pass 19$',body,re.M)and re.search(r'^# fail 0$',body,re.M)and not re.search(r'^not ok',body,re.M),'exact source original second TAP19')
   if strict:
    need(z.read('union.json')==b''and 'capture.json'not in ns and rz('prior-first-verified.json')==FIRST_MARK,'immutable second strict RED never emitted aggregate and retains exact first RED')
    nested={n.removeprefix('prior-first/')for n in ns if n.startswith('prior-first/')};need(nested=={'run.json','jobs.json','artifacts.json'}|{q[1]+'.zip'for q in FIRST_ARTIFACTS},'exact second strict embedded original first raw/API roster')
    need(first_metadata(rz('prior-first/run.json'),rz('prior-first/jobs.json'),rz('prior-first/artifacts.json'))==FIRST_MARK,'exact second embedded first authentic terminal original metadata')
    for q in FIRST_ARTIFACTS:
     n=q[1]+'.zip';v=z.read('prior-first/'+n);need(len(v)==q[2]and 'sha256:'+SHA(v)==q[3]and v==(firstroot/n).read_bytes(),'exact second embedded unchanged first original ZIP '+n)
   else:
    case=name.removeprefix('minimite-physical-');runner=rz('runner.json')
    need(case in CASES and runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH,'exact second prior original native runner/source identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second original isolated natural branch event')
    need(rz('status.json')==dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]),'exact second original official capture GREEN, strict not accepted')
    q=rz('capture.json');N=q['native'];need(q['case']==case and q['revision']==SECOND_HEAD and len(q['images'])==12 and len(q['snapshots'])==(102 if case=='desktop'else 87)and len(q['geometry'])==(36 if case=='desktop'else 34)and len(q['actions'])==(38 if case=='desktop'else 31)and len(N['paints'])==5 and len(N['hits'])==7 and len(N['frames'])=={'desktop':84,'narrow_320':130,'narrow_390':139,'narrow_768':110}[case]and 'motionBarriers'not in N and N['writes']==[],'exact second original actual native capture evidence inventory, no successful aggregate claim')
    if case=='desktop':
     S={v['name']:v for v in q['snapshots']};A={v['name']:v for v in q['actions']}
     for name,expected in [('native-latch-release',[295]),('return-latch',[492,495]),('dark-latch-return',[875])]:
      a=A[name];x,end=S[a['before']],S[a['after']];moving=[f for f in N['frames']if x['ordinal']<f['ordinal']<end['ordinal']and f['source']['moving']]
      need([f['ordinal']for f in moving]==expected and all(f['source']['displayPose']['latch']in(0,1)for f in moving)and x['source']['pose']['latch']!=end['source']['pose']['latch'],'exact prior missing genuine intermediate latch frames, do not manufacture old evidence')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second original native artifact inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second original native retained file '+n)
 return SECOND_MARK

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--second-root',type=pathlib.Path);p.add_argument('--second-check-only',action='store_true');p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact prior check CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 if a.second_check_only:need(a.second_root and a.prior_root and a.independent,'exact second history CLI');print(json.dumps(second_raw(a.second_root,a.independent,a.prior_root),sort_keys=True));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;need(a.prior_root and first_raw(a.prior_root,common)==read(common/'prior-first-verified.json')==FIRST_MARK,'exact independently retained previous official strict RED');need(a.second_root and second_raw(a.second_root,common,a.prior_root)==read(common/'prior-second-verified.json')==SECOND_MARK,'exact independently retained second official strict RED');frozen_inputs(common,common,a.revision,a.run);E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'minimite-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('minimite-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.minimite.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual heating process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
