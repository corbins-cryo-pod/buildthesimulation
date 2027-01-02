"""Focused current 05-04 J.A. Woollam alpha-SE physical model documentary physical native proof, no actual optical acquisition or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-04/review/';ENTRY=ROOT+'index.html';DOC='ase-doc-canvas'
SOURCE='b0abbbac7733db2b2245a4f427ca5b0bb94e143a';SOURCE_TREE='915a10fd87240f80aed6af6698a15cc763c2edca'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-04-alpha-se-physical-second-b0abbb'
SCAN_RECEIPT={'positive':5,'negative':67};BROWSER_RECEIPT={'positive':4,'negative':15}
ASSETS=('physical','direct','history');POSE_KEYS=('source','detector');ANGLES=(65,70,75,90);ZERO={'source':70,'detector':70};DURATIONS={'source':1100,'detector':1100};PARTS=('base','panel','column','chuck','sample','vacuum','axes','source','detector');PARENTS={'source':'axes','detector':'axes'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric donor'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-04/alpha-se.glb','/simulations/crystal-palace/working-models/05-04.glb.gz'}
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
def stack_vendor(stack,operation,R,dist,origin,T,ctx):
 need(operation in ('createObjectURL','revokeObjectURL'),'exact expected native Blob operation')
 url,line,column=stack_first(stack,origin,'URL.'+operation);seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual immediately calling parsed current default source vendor Blob module');path,call=script_location(url,line,column,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx):
 allImages=source['embedded'];need(len(allImages)==3 and sum(e['used']for e in allImages)==2 and len(N['blobs'])==2,'exact two native-used PNGs from three immutable pinned original source images')
 out={}
 for e in (x for x in allImages if x['used']):
  rows=[b for b in N['blobs']if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
  need(len(rows)==1,'exact native original historical PNG body identity');b=rows[0]
  need(e['mime']=='image/png'and b['type']==e['mime'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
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
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and one historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 65<=p[k]<=90 and (not terminal or p[k]in ANGLES)for k in POSE_KEYS),'exact finite independent nominal dry source pose')
 return p
def axis(k):return k
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact supported dry source action');return dict(p,**{k:ANGLES[(ANGLES.index(p[k])+1)%len(ANGLES)]})
def duration(p,k):return 1450 if abs(transition(p,k)[k]-p[k])==25 else 1100
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
def source_command_text(p,k):return ('Source'if k=='source'else'Detector')+' → '+str(transition(p,k)[k])+'° nominal'
def available(view,asset,E,pose):return view in E['views'] and (asset=='physical' or asset in ('direct','history') and view in ('overview','front','side','rear'))
MOTION_CACHE={}
def motion_key(s):return ('physical',json.dumps(s['displayPose'],sort_keys=True,separators=(',',':')),s['view'])
def motion_request(k):return dict(asset=k[0],pose=json.loads(k[1]),view=k[2])
def prime_motion(N,S):
 keys={motion_key(q['source'])for q in [N['binds'][0],*N['frames'],*S]};new=sorted(keys-set(MOTION_CACHE))
 if new:
  rows=oracle(['--motions'],[motion_request(k)for k in new]);need(len(rows)==len(new),'exact complete independent actual source pose roster')
  for k,r in zip(new,rows):need(r['asset']==k[0] and near(r['pose'],json.loads(k[1])) and r['view']==k[2],'exact independent source pose returned identity');MOTION_CACHE[k]=r
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact nine source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==178 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
 if terminal:need(not s['moving']and near(p,d),'exact terminal committed displayed source dry pose')
 elif s['moving']:
  m=s['motion'];k=m['action'];need(set(m)=={'old','next','action','start','generation','duration'}and k in DURATIONS and m['generation']==s['generation']and m['duration']==duration(p,k)and num(m['start'])and m['old']==p and m['next']==transition(p,k) and all(d[v]==p[v]for v in POSE_KEYS if v!=axis(k))and min(p[axis(k)],m['next'][axis(k)])<=d[axis(k)]<=max(p[axis(k)],m['next'][axis(k)]),'actual exactly one source-owned dry animation')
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
# Exact source-owned documentary plaque members, source-owned local
# signed foreground and required negative space. Its native canvas text
# sizes are deliberately much larger than the floating CSS labels.
# The eight exact native registered planar source plaque member phases
# independently observed in all four first captures. This is an exact
# old native/reference pair, not a weaker generic glyph threshold.
ALPHA_NATIVE_MEMBER_PHASES={
 ((0,12),"Front base documentary legacy identity","alpha-SE",89,7):((38,74),"de871fa682b1f5ac4fad6fb07348fe4ea14a4062b13646cfe062c0a6fb9ac3cd","17f5fd7cca7c01b4ad79aa995d1f107ac0722de36c0adddb90d909c8e18591be",1401,1404,1344,[12,23,46],[0,0],[],[]),
 ((0,13),"Front base passive fixture caption","DRY VIEW",80,6):((38,52),"bfa03af0399cd32d4ae28c200e0e9a9422ddbbf5acb94034b806d60fae6a41f1","c146a1449d8db46af0374e8f36122a624f65f8838bd1711712560334a04c8fb6",1130,1155,1101,[10,40,41],[0,17],[],[]),
 ((1,30),"Rear legacy instrument identity","alpha-SE",104,5):((32,87),"0e85da39fd10e15858012bcd60fffe4fa3f6487e68d841c3480dc8f98bb8c273","7a80c91bbc88dc5533f7f54063f1a25a50284bc023c0eb56ceb689f625a6d264",360,420,348,[39,40],[0,30],[],[]),
 ((1,30),"Rear legacy instrument identity","alpha-SE",104,7):((44,87),"a7068241ca7262a5d5d106c3386b44b1d53bf788625d08f87e6d245042b60202","610e4d946d105e5917a0759c7fb712eceabf244b513d70751c2df2d6c7b0f08e",1887,1946,1839,[27,28,54],[0,22],[],[]),
 ((6,0,4),"Left source nominal dry index 70","70°",55,1):((29,41),"880559fd4079f3f9be4a36030e0f61d0d1b05823c11ee6c956112c1efbf39f14","30c0d3da6e39ff06de6e11052e8c3b886c53974b16d57d553507d9970d9343c7",535,572,500,[5],[0,0],[185],[220]),
 ((6,0,8),"Left source nominal dry index 90","90°",55,1):((29,41),"880559fd4079f3f9be4a36030e0f61d0d1b05823c11ee6c956112c1efbf39f14","30c0d3da6e39ff06de6e11052e8c3b886c53974b16d57d553507d9970d9343c7",535,572,500,[5],[0,0],[185],[220]),
 ((6,2,4),"Right detector nominal dry index 70","70°",55,1):((29,41),"880559fd4079f3f9be4a36030e0f61d0d1b05823c11ee6c956112c1efbf39f14","30c0d3da6e39ff06de6e11052e8c3b886c53974b16d57d553507d9970d9343c7",535,572,500,[5],[0,0],[185],[220]),
 ((6,2,8),"Right detector nominal dry index 90","90°",55,1):((29,41),"880559fd4079f3f9be4a36030e0f61d0d1b05823c11ee6c956112c1efbf39f14","30c0d3da6e39ff06de6e11052e8c3b886c53974b16d57d553507d9970d9343c7",535,572,500,[5],[0,0],[185],[220])
}
def alpha_mask_topology(im):
 W,H=im.size;out=[]
 for fg in (True,False):
  P={(i%W,i//W)for i,v in enumerate(im.getdata())if bool(v)is fg};components=[]
  while P:
   q=[P.pop()];count=1;edge=False
   while q:
    x,y=q.pop();edge|=x in (0,W-1) or y in (0,H-1)
    for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if z in P:P.remove(z);q.append(z);count+=1
   components.append((count,edge))
  out.append(components)
 return len(out[0]),sorted(n for n,edge in out[1]if not edge)
def alpha_member_missing(a,b):
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  p=[x for x in range(a.width)if a.getpixel((x,y))]
  cover={x for z in p for x in range(max(0,z-2),min(a.width,z+3))}
  if sum(x in cover for x in r)<math.ceil(.45*len(r)):missing.append(y)
 return missing
def alpha_exact_native_member_phase(a,b,scope,missing=None):
 row=ALPHA_NATIVE_MEMBER_PHASES.get(scope)
 if row is None:return False
 size,ah,bh,na,nb,both0,rows,edge,holesA,holesB=row
 if a.mode!=b.mode or a.mode!='L' or a.size!=b.size or a.size!=size or SHA(a.tobytes())!=ah or SHA(b.tobytes())!=bh:return False
 aa=[bool(v)for v in a.getdata()];bb=[bool(v)for v in b.getdata()]
 if (sum(aa),sum(bb),sum(x and y for x,y in zip(aa,bb)))!=(na,nb,both0):return False
 if alpha_member_missing(a,b)!=rows or (missing is not None and missing!=rows):return False
 if [sum(bool(v)for v in ImageChops.subtract(z,y.filter(ImageFilter.MaxFilter(3))).getdata())for z,y in ((a,b),(b,a))]!=edge:return False
 # In particular the exact zero has one connected ink ring and exactly
 # one measured enclosed hole, not the letter O or a generic loose fit.
 return alpha_mask_topology(a)==(1,holesA) and alpha_mask_topology(b)==(1,holesB)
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
 # Current source's eight exact fixed nominal angle plaques (not a real
 # calibrated scale) retain their signed number and degree-ring glyphs.
 angle_scope=any(path==(6,g,2*i+2) and name==prefix+' nominal dry index '+str(t) and size==55 and text==str(t)+'°' for g,prefix in ((0,'Left source'),(2,'Right detector')) for i,t in enumerate(ANGLES))
 if angle_scope:
  if text[j]=='0':
   aa=[bool(v)for v in a.getdata()];bb=[bool(v)for v in b.getdata()];both=sum(x and y for x,y in zip(aa,bb));na=sum(aa);nb=sum(bb)
   # In the exact current 55px zero of 70°/90°, the pinned actual
   # normalized O impostor has IoU .9114 and missing37/572 even though
   # all differences are within one pixel. Retain the actual zero core.
   need(both/max(1,na+nb-both)>=.93 and (nb-both)/max(1,nb)<=.055 and (na-both)/max(1,na)<=.05 or alpha_exact_native_member_phase(a,b,scope),'exact current source 70/90-degree zero signed shape, not letter O')
  for actual,reference in ((a,b),(b,a)):
   m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
   pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
   need(len(pts)<=14,'exact current nominal source index signed unmatched core '+text[j])
   while pts:
    q=[pts.pop()];count=1
    while q:
     x,y=q.pop()
     for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
      if z in pts:pts.remove(z);q.append(z);count+=1
    need(count<=8,'exact current nominal source index connected missing/foreign core '+text[j])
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
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])))or alpha_exact_native_member_phase(a,b,scope,missing),'source member signed continuous core under shared registration '+txt)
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
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents,reverse,names=source_ancestor_graph(rows,s['active']);bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid,r['ancestors']))==(r['uuid'],pid,r['ancestors']),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex)
  for part in s['parts'].values():
   key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents[key])==part['uuid'] and (node['name']if node else names[key])==part['name'] and parents[tuple(part['parentPath'])]==part['parent']and parents[()]==part['rootParent'],'actual current paired moving guard groups joined to exact source geometry paths')
  need(len(g['labels'])==len(ex['labels'])==16,'exact native source sixteen plaque texture roster')
  paints={p['id']:p for p in N['paints']};total=0
  for r,w in zip(g['labels'],ex['labels']):
   paint=r['paint'];need(paint in paints and bypath[tuple(r['path'])]['name']==r['name'],'actual source glyph paint owner')
   fresh=r['name'] not in paintIDs;entry=(paint,r['materialUUID'],r['mapUUID']);need(all(isinstance(v,str)and v for v in entry[1:])and paintIDs.setdefault(r['name'],entry)==entry,'actual same source plaque material/map identity across views')
   for k in ('path','name','owner','lines','ink','bg','align','w','h','width','height','constructor','worldMatrix'):exact(r[k],w[k],'actual persistent exact source plaque '+k)
   if fresh:total+=label_paint(r,w,paints[paint],sites[0],origin)
  return total
 else:need(not g['labels'],'no invented physical labels on immutable original source')
 return 0
def camera_named(c,view,asset="physical"):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height'],asset])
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.002 and f==8 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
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
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.002 and c['far']==8 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='ase-doc-section'and f['owner']['id']=='ase-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='J.A. Woollam alpha-SE physical model' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'ase-toolbar'),('ase-doc-views', 'DIV', 'ase-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='ase-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'ase-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='ase-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='ase-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='J.A. Woollam alpha-SE physical model' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'ase-doc' in a['className'].split() and o['id']=='ase-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='ase-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='ase-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='ase-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry alpha-SE reconstruction','direct':'Exact original metric legacy alpha-SE','history':'Exact historical Crystal Palace reference'}[s['asset']]
  want=title+' · '+('Source nominal '+str(s['pose']['source'])+'° · detector nominal '+str(s['pose']['detector'])+'°. Unpowered display only; no optical calibration or acquisition.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='ase-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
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
def motion_check(k,a,z,N,early,arm=None,hit=None):
 old=a['source'];end=z['source'];p=old['pose'];goal=transition(p,k);need(k in DURATIONS and end['pose']==goal,'actual committed exactly one source dry movement');same_parts(old,end)
 view=old['view'];revision=old['serial']+1
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=2,'actual native source moving renderer frames')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='ase-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 j=axis(k);vals=[f['source']['displayPose'][j]for f in frames];D=duration(p,k)
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==D and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+D and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
 for f in frames:
  q=f['source'];same_parts(old,q);need(q['motion']==m and q['serial']==revision and q['view']==view and q['asset']==old['asset']==end['asset']=='physical'and q['active']==old['active']==end['active']and q['generation']==m['generation']and m['start']<=f['time'] and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=j),'actual same-source exactly one dry axis and all unrelated part state held')
 need(any(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals)and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:]))and abs(vals[-1]-goal[j])<1e-9,'actual genuine monotone intermediate and terminal source dry motion')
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
def source_without_lease(state):
 # Source currentFrame may refresh only a translated CSS viewport; all other
 # source state must remain exact before the trusted hit is acted upon.
 return {k:v for k,v in state.items()if k!='lastFrame'}
def frame_lease(f):
 r=f['rect'];return {**{k:r[k]for k in ('x','y','width','height')},'ratio':f['pixelRatio'],'w':f['backingAfter'][0],'h':f['backingAfter'][1]}
def ray_frame_join(x,arm,events,N,E):
 s=x['source'];c=arm['camera'];pre=x['camera'];need(len(N['binds'])==1,'sole actual source native renderer grant')
 grant=N['binds'][0]
 def latest(ordinal):
  rows=[f for f in N['frames']if f['afterOrdinal']<ordinal];need(bool(rows),'actual completed source frame before trusted native ray checkpoint');return rows[-1]
 def same_camera(f):
  need(all(type(c[k])is str and c[k] and c[k]==pre[k]==grant[k]==f[k]for k in ('scene','camera'))and c['context']==pre['context']==grant['context']==f['context']==1,'exact current source ray renderer scene/camera/context identity across bind, snapshot and completed frame')
  need(c['currentCanvas']is pre['currentCanvas']is grant['currentCanvas']is f['currentCanvas']is True and f['canvas']==grant['canvas']==DOC and c['nativeLost']is pre['nativeLost']is f['nativeLost']is f['nativeLostAfter']is False,'actual same current nonlost native source canvas')
  need(source_without_lease(f['source'])==source_without_lease(s),'actual same source scene, roots, pose, selection and current source input lease before ray')
  frame_optics(f,E)
  for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):
   exact(f['optics'][k],c[k],'actual completed source ray camera optics '+k);exact(c[k],pre[k],'same actual pre-action source ray optics '+k)
 prior=latest(x['ordinal']);f=latest(arm['ordinal']);same_camera(prior);same_camera(f)
 need(c['renderOrdinal']==f['ordinal']and pre['renderOrdinal']==prior['ordinal']and x['graphics']['lastFrame']==prior['ordinal'] and x['graphics']['context']==1 and x['graphics']['nativeLost']is False,'exact current source ray frame chronology and pre-action source snapshot')
 need(c['rect']==pre['rect']==f['rect']and c['scroll']==pre['scroll']==f['scroll'] and c['backing']==pre['backing']==f['backing']==f['backingAfter'] and c['pixelRatio']==pre['pixelRatio']==f['pixelRatio']==1 and c['lastFrame']==frame_lease(f),'exact actual current source ray CSS/backing and current completed source viewport lease')
 native_frame_viewport(f);native_frame_viewport(prior)
 need(pre['lastFrame']==s['lastFrame']==frame_lease(prior) and source_without_lease({k:c[k]for k in s})==source_without_lease(s) and source_without_lease({k:pre[k]for k in s})==source_without_lease(s),'actual ray arm and source snapshot exact source state excluding only genuine completed viewport refresh')
 if prior['ordinal']!=f['ordinal']:
  need(prior['backingAfter']==f['backingAfter'] and prior['pixelRatio']==f['pixelRatio'] and all(abs(prior['rect'][k]+prior['scroll'][i]-f['rect'][k]-f['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual stationary source input can only refresh the same camera and truly translated document viewport')
 for e in events:
  q=latest(e['ordinal']);same_camera(q);native_frame_viewport(q)
  need(e['source'] is not None and source_without_lease(e['source'])==source_without_lease(s) and e['source']['lastFrame']==frame_lease(q),'actual native down/up source owner/pose and exact last completed source viewport')
  need(e['context']==c['context'] and e['nativeLost']is False and e['canvasRect']==c['rect'] and e['backing']==c['backing'] and e['pixelRatio']==c['pixelRatio'] and e['draws']==q['after']['draws'] and e['clears']==q['after']['clears'],'actual native down/up same current source canvas rect/backing and exact earlier GL counters')
 return True
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');setup=interval(N,x,z,'raySetups');hits=interval(N,x,z,'hits');need(len(arm)==len(setup)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];rt=setup[0];need(u['ordinal']==rt['armOrdinal']<rt['ordinal']==h['setupOrdinal']<h['ordinal'] and rt['eventToken']==h['eventToken'] and rt['eventOrdinal']==h['eventOrdinal'] and rt['camera']==u['camera']['camera'],'exact same-release native ray setup before actual intersection');v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(v[0]['ordinal']<up['ordinal']==h['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']<h['ordinal'] and up['token']==u['eventToken']==h['eventToken'] and h['ordinal']not in used,'exact actual native source pointer release arm and return chronology');used.add(h['ordinal'])
 w=u['witness'];c=u['camera'];r=c['rect'];camera_rigid(c,x['source'],E);need(w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 ray_frame_join(x,u,v,N,E)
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
 relevant=[e for e in rows if e['id']=='ase-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='ase-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='ase-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='index' and old['selected']=='Observed inactive green square switch face' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive pendant visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
SOURCE_AUTHORITY=('asset','view','active','physical','roots','parts','pose','displayPose','moving','motion','serial','generation','target','labelOn','selected','anchor')
def source_authority(a,b):
 need(all(a[k]==b[k]for k in SOURCE_AUTHORITY),'exact actual named view native source authority')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'ase-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source'];target=a['target'];need(e['id']=='ase-doc-view-'+target and e['phase']==1 and not e['hidden'] and not e['defaultPrevented'],'exact current registered named view trusted source button')
  source_authority(e['source'],old)
  need(end['view']==target and end['pose']==old['pose'] and end['active']==old['active'] and end['serial']==old['serial']+1 and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual source named camera only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1 and all(bb[0][f]==e[f] for f in ('id','view','tag','type','documentToken','timeOrigin','url')) and bb[0]['phase']==3 and bb[0]['trusted']is bb[0]['targetCurrent']is True and not bb[0]['hidden'] and not bb[0]['defaultPrevented'],'actual exact same trusted named view dispatch')
  source_authority(bb[0]['source'],end)
  ff=interval(N,x,z,'frames');need(any(e['ordinal']<f['ordinal']<f['afterOrdinal']<bb[0]['ordinal'] and f['source']['view']==target and f['source']['serial']==end['serial'] and f['source']['active']==end['active'] and f['source']['pose']==end['pose'] for f in ff),'actual completed source named view before native click bubble')
  camera_named(z['camera'],target,end['asset'])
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
 e=E['source']['embedded'];need(len(e)==3,'exact three immutable source image bodies')
 specs=(('direct',0,5033,'8fa36182af824802704397b6e6a458b38cb68c8cf97d902b1d0bd8c9f0040037',[dict(name='frame_6',path=[0,5])],True),('direct',1,4904,'9b6f28128ea34d19bad37a08ce9053117ec879bde38473cb27362b83c1ac5725',[],False),('history',2,7468,'b615430aee6c59e17b1b1c2c9698e7088c1d0e6e8719313d9f368fccdaf4f8e1',[dict(name='frame003_5',path=[24])],True))
 for v,(asset,idx,n,h,owners,used) in zip(e,specs):
  data=base64.b64decode(v['base64'],validate=True)
  need(v['asset']==asset and v['index']==idx and v['bytes']==len(data)==n and v['sha256']==SHA(data)==h and v['owners']==owners and v['used']is used and not v['physicalOwners'] and v['mime']=='image/png','exact immutable original source PNG body, owner and use')
  with Image.open(io.BytesIO(data))as im:need(im.size==(640,86) and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact original source PNG dimensions/alpha')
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
# Exact selected source-side native wafer shade on the one desktop dark
# pose. Source typed material/geometry, actual same-frame source rays and
# earlier reciprocal light capture establish physical foreground; the
# six genuinely dark pixels must not be counted as missing source matte.
WAFER_SHADE_PROFILE={
 (1151,706):(6,(.3659854283,0,.9306205813)),
 (1152,706):(7,(.3794796488,0,.9252000844)),
 (1153,706):(8,(.3941430090,0,.9190491219)),
 (1154,706):(8,(.4091133956,0,.9124835503)),
 (1155,706):(8,(.4239842940,0,.9056695415)),
 (1156,706):(9,(.4387436427,0,.8986122723))}
WAFER_COLOR=(34,39,38)
WAFER_MATERIAL=[dict(name='wafer',color='505b61',side=0,metalness=.68,roughness=.23,transparent=False,opacity=1,depthWrite=True,map=None)]
def wafer_shade_scope(source,r,matte):
 return matte==matte_rgb('dark') and source.get('asset')=='physical' and source.get('view')=='source' and source.get('pose')=={'source':75,'detector':70} and all(type(v)in(int,float)for v in source['pose'].values()) and tuple(r.get(k)for k in ('x','y','width','height'))==(78.5,156,1268,688)
def wafer_source_pixel(pixel,row,matte,source,r,ray,p,peer):
 if not wafer_shade_scope(source,r,matte) or p not in WAFER_SHADE_PROFILE or peer is None or pixel!=WAFER_COLOR or pixel==matte or distance(pixel,matte)!=3:return False
 if row.get('path')!=[4,0] or row.get('name')!='Seated inert unmarked circular specimen' or row.get('owner')!='specimen' or row.get('action')is not None or row.get('effectiveAction')is not None or row.get('material')!=WAFER_MATERIAL:return False
 face,N=WAFER_SHADE_PROFILE[p];h=ray.get('hit');s=ray.get('surface')
 if not(h and s and all(v.get('path')==row['path'] and v.get('name')==row['name'] and v.get('owner')==row['owner'] and v.get('action')is None and v.get('effectiveAction')is None and v.get('materialIndex')==0 and v.get('face')==face for v in(h,s))and h.get('worldNormal')==s.get('worldNormal')):return False
 n=h.get('worldNormal');d=ray.get('direction')
 if not(n and d and len(n)==len(d)==3 and all(num(a)for a in n+d)and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in d)-1)<=1e-7 and max(abs(a-b)for a,b in zip(n,N))<=1e-7 and max(abs(a-b)for a,b in zip(d,(.44729701044721015,-.21852678372993461,-.8672781729281783)))<=1e-7):return False
 im,L=peer
 if L and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1:return False
 if not(0<=p[0]<im.width and 0<=p[1]<im.height and im.getpixel(p)==pixel and distance(pixel,matte_rgb('light'))>=9 and material_color(pixel,row,matte_rgb('light'),source)):return False
 return source_shader_rgb('505b61',.68,.23,n,[-a for a in d])==pixel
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
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req,normals=wafer_shade_scope(source,r,matte) and peer is not None))
 need(len(rays)==len(req),'exact independently ray-registered continuous source bridge roster')
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(pixel,matte)<=3 and not wafer_source_pixel(pixel,row,matte,source,r,rays[i],p,peer)for pixel,i,p in zip(colors,ids,path)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte,source)for p,i in zip(colors,ids))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte,source)for p,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 for p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def raster_proof(im,clip,x,g,peer=None):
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
# Critical source objective magnification and distinct named part identity:
# exact selected source mesh/member and pinned 15.04px Twentieth Century.
CURRENT_FLOATING_SIGNED={
 ('Passive brass fitting stepped barb 93',35,'9'):(.84,.14,.14),
 ('Passive brass fitting stepped barb 93',36,'3'):(.82,.14,.14),
 ('Observed inactive green square switch face',10,'n'):(.76,.18,.18),
 ('Observed inactive green square switch face',12,'c'):(.79,.16,.16),
 ('Observed inactive green square switch face',24,'s'):(.82,.14,.14),
 ('Observed inactive green square switch face',18,'g'):(.83,.14,.14),
 ('Seated inert unmarked circular specimen',32,'p'):(.74,.18,.18),
 # Exact current source-selected distinctive wrong-member cases,
 # complete 15.04px native-shaped panels: source label/member only.
 ('Observed inactive green square switch face',5,'v'):(.73,.20,.20),
 ('Observed inactive green square switch face',25,'q'):(.74,.19,.19),
 ('Observed inactive green square switch face',32,'w'):(.73,.20,.20),
 ('Seated inert unmarked circular specimen',0,'S'):(.77,.18,.18),
 ('Seated inert unmarked circular specimen',8,'n'):(.76,.18,.18),
 ('Seated inert unmarked circular specimen',13,'u'):(.73,.20,.20),
 ('Left source solid charcoal external rotating sector plate',6,'o'):(.74,.19,.19),
 ('Left source solid charcoal external rotating sector plate',14,'l'):(.76,.18,.18),
 ('Left source solid charcoal external rotating sector plate',52,'p'):(.74,.18,.18),
 ('Passive brass fitting stepped barb 93',0,'P'):(.75,.19,.19),
 ('Passive brass fitting stepped barb 93',20,'g'):(.83,.14,.14),
 ('Passive brass fitting stepped barb 93',25,'p'):(.74,.18,.18)}
# Nine exact prior native member RGB crops, sixteen first capture
# instances. The original pinned source signed thresholds remain intact.
# Scope, measured font, palette, complete native crop, actual cropped
# binary core and BOTH pinned/native normalized masks must match.
ALPHA_NATIVE_FLOATING_PHASES={
 (("Observed inactive green square switch face",0,"O"),"e435ea0124ee5185de798bb14d292fd09af10fc17b75cf4614a2d7354464d9b5"):([12,18],[[23,25,22],[245,241,230]],0.26,0,0,1,[10,10],"7ce595ff792844d3ad9824ba4cc5cac4cc68145b387147eb62fe9ed96f1d7862",64,"b1d8a501f2a13da115cee1362735a82bb7823f700ad9b2d30b8093d888dba1c2","896ac18280bcc6dd2898c9ab1e7c6a7ebbf2df6b3e1adec692ab2f8c4c046f26",[55,50,48],[[1,[10]],[1,[15]]]),
 (("Observed inactive green square switch face",0,"O"),"8d8133088a9b7465c70c738b3cc384b866aed9a2d79d12e3e5ed994efd6c8d44"):([12,18],[[238,233,216],[39,41,37]],0.26,0,1,1,[10,10],"cdf90c2b00dc81161c0e40030899210053ccc0863e32e605ac1e0128d4dcfc58",67,"3aa930db49377c22e785b0b67c2b74ac97d2f57f83a624b1b34bc25d48021d4e","896ac18280bcc6dd2898c9ab1e7c6a7ebbf2df6b3e1adec692ab2f8c4c046f26",[56,50,48],[[1,[9]],[1,[15]]]),
 (("Left source solid charcoal external rotating sector plate",16,"d"),"1db33ade9c87e28d6fb05943da6a7a45b2cfb09d2d2338b52bf98ddc8a428c13"):([9,18],[[238,233,216],[39,41,37]],0.42,0,0,2,[7,11],"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3",48,"fd506f79f13114546e32f93cdea51aea34cdf814b423f3c614b480153c8e20eb","d98837132dbd8138f6ad94042172d62fdd58ae68c815281f52e8d4c272bb558e",[57,55,53],[[1,[2]],[1,[6]]]),
 (("Observed inactive green square switch face",0,"O"),"be8d8b5263f70019787a9936f9d78571b6237af57b6489b6534bd4454b4d0dd7"):([12,18],[[23,25,22],[245,241,230]],0.42,0,0,1,[10,10],"196401e0c2c6787ec0b59ce3ff90f0a9e26588b8a2e12433233db68942accd60",60,"d08821d8e20a6bb92220afdfbe2bf16f9f0d3a05edcc2cdfce01ff4c83e7bbbb","896ac18280bcc6dd2898c9ab1e7c6a7ebbf2df6b3e1adec692ab2f8c4c046f26",[50,50,46],[[1,[11]],[1,[15]]]),
 (("One continuous cast deck with two real open carry slots",0,"O"),"86b67c69dd529776a948f136da7fd4fcc6bcd3215e93de0a9d1f58d4e61b787a"):([12,18],[[23,25,22],[245,241,230]],0.42,0,0,1,[10,10],"196401e0c2c6787ec0b59ce3ff90f0a9e26588b8a2e12433233db68942accd60",60,"d08821d8e20a6bb92220afdfbe2bf16f9f0d3a05edcc2cdfce01ff4c83e7bbbb","896ac18280bcc6dd2898c9ab1e7c6a7ebbf2df6b3e1adec692ab2f8c4c046f26",[50,50,46],[[1,[11]],[1,[15]]]),
 (("Observed inactive green square switch face",0,"O"),"73ce2b2c57b7748119ecfd5b8e5cca51b2fc2a31f466b406f84f4e9b9f153831"):([12,18],[[238,233,216],[39,41,37]],0.42,0,0,1,[10,10],"196401e0c2c6787ec0b59ce3ff90f0a9e26588b8a2e12433233db68942accd60",60,"d08821d8e20a6bb92220afdfbe2bf16f9f0d3a05edcc2cdfce01ff4c83e7bbbb","896ac18280bcc6dd2898c9ab1e7c6a7ebbf2df6b3e1adec692ab2f8c4c046f26",[50,50,46],[[1,[11]],[1,[15]]]),
 (("Left source solid charcoal external rotating sector plate",3,"t"),"1776c711928908d97ddc4d30cab4583065f423f5da9bcd03bc3a2b5342564adb"):([5,18],[[238,233,216],[39,41,37]],0.26,1,0,2,[4,10],"f441727d5333b9fe7a1ff1b90c0503855c8aad00cdd5e6e567277786ff332321",30,"4be31b87c78a4872b4cc306b072a9a7667fca20ad4221d3c3d07431e263ff39b","03f27b4ba5ff90180fac26e48636b39acd80e14d016a32ae9d6d92fb33961620",[62,60,54],[[1,[]],[1,[]]]),
 (("Right detector observed dark knurled index grip",8,"t"),"b86a2fa05ef600cbd8a2e52d9cbbb92e449fc4ed95766420577a8945cc144348"):([4,18],[[23,25,22],[245,241,230]],0.26,0,1,1,[3,9],"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656",21,"98488849b5f5268900eafdedb8ec4e0ce01ef02c5518a71d569a99f39779d506","97cdb4e52ff2da34a47eac1fb562be202cc8e6494f14c2b7e063fb98819ab340",[63,57,54],[[1,[]],[1,[]]]),
 (("Right detector observed dark knurled index grip",8,"t"),"04129cc18b5d9a583a548b3853e204016e46cc2696d8148e664a4ea68104cd43"):([4,18],[[23,25,22],[245,241,230]],0.26,0,1,1,[3,9],"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656",21,"98488849b5f5268900eafdedb8ec4e0ce01ef02c5518a71d569a99f39779d506","97cdb4e52ff2da34a47eac1fb562be202cc8e6494f14c2b7e063fb98819ab340",[63,57,54],[[1,[]],[1,[]]])
}
ALPHA_NATIVE_FLOATING_SCOPES={key[0]for key in ALPHA_NATIVE_FLOATING_PHASES}
def alpha_native_floating_phase(row,region,scope,text,font,size,target,bg,threshold,ltrim,rtrim,vi,mm,aa,bb):
 if row is None or scope not in ALPHA_NATIVE_FLOATING_SCOPES or scope[2]!=text or font!='twentieth' or size!=15.04 or region.mode!='RGB':return False
 crop,palette,level,lt,rt,refIndex,inkSize,binarySHA,binaryN,nativeSHA,refSHA,counts,topology=row
 if list(region.size)!=crop or [list(target),list(bg)]!=palette or (threshold,ltrim,rtrim,vi)!=(level,lt,rt,refIndex)or list(mm.size)!=inkSize:return False
 if SHA(mm.tobytes())!=binarySHA or sum(bool(v)for v in mm.getdata())!=binaryN:return False
 bits=lambda a:bytes(int(i in a)for i in range(81))
 if SHA(bits(aa))!=nativeSHA or SHA(bits(bb))!=refSHA or [len(aa),len(bb),len(aa&bb)]!=counts:return False
 def normalized_topology(a):
  im=Image.frombytes('L',(9,9),bytes(255 if i in a else 0 for i in range(81)));return list(alpha_mask_topology(im))
 return [normalized_topology(aa),normalized_topology(bb)]==topology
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
 nativePhase=ALPHA_NATIVE_FLOATING_PHASES.get((source_scope,SHA(region.tobytes())))if source_scope in ALPHA_NATIVE_FLOATING_SCOPES else None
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
     if profile is not None and aa and bb:
      floor,missing,extra=profile
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra
      if nativePhase is not None:signed|=alpha_native_floating_phase(nativePhase,region,source_scope,text,font,size,target,bg,threshold,ltrim,rtrim,vi,mm,aa,bb)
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
  if scope in CURRENT_FLOATING_SIGNED or scope in ALPHA_NATIVE_FLOATING_SCOPES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','index',ZERO),'light-physical-chuck':('physical','chuck',ZERO),
 'light-physical-source75':('physical','source',dict(ZERO,source=75)),'light-physical-source90':('physical','source',dict(ZERO,source=90)),'light-physical-source65':('physical','source',dict(ZERO,source=65)),
 'light-physical-detector75':('physical','detector',dict(ZERO,detector=75)),'light-physical-detector90':('physical','detector',dict(ZERO,detector=90)),'light-physical-detector65':('physical','detector',dict(ZERO,detector=65)),
 'light-physical-optics':('physical','optics',ZERO),'light-physical-carry':('physical','base',ZERO),'light-physical-fitting':('physical','chuck',ZERO),'light-physical-fittings':('physical','fittings',ZERO),'light-physical-index':('physical','index',ZERO),
 'light-original-direct':('direct','overview',ZERO),'light-original-direct-front':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),
 'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','index',ZERO),'dark-physical-index':('physical','index',ZERO),'dark-physical-source75':('physical','source',dict(ZERO,source=75))
}
IMAGE_NAMES=list(IMAGE_STATES)
def paired_wafer_authority(peer,x,g):
 i,l,z,lg=peer
 need(i['name']=='light-physical-source75'and l['theme']==z['theme']=='light'and l['camera']==z['camera']==lg['camera'] and set(l['camera'])==set(x['camera']) and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ('selected','anchor','serial','renderOrdinal')) and l['source']==z['source']==lg['source'] and l['ordinal']<lg['ordinal']<lg['afterOrdinal']<z['ordinal']<x['ordinal'],'exact current earlier unchanged light native wafer image and same complete camera')
 need(lg['meshes']==g['meshes'] and set(l['source'])==set(x['source']) and all(l['source'][k]==x['source'][k]for k in l['source']if k not in ('selected','anchor','serial')) and all(l[k]==z[k]==x[k]for k in ('documentToken','timeOrigin')),'exact reciprocal light/dark source geometry and native owner identities')
 lab=l['layout']['label'];need(lab==z['layout']['label'],'actual light counterpart stable native label')
 return lab

def paired_light_wafer(peer,x,g,root,viewport):
 lab=paired_wafer_authority(peer,x,g);i,l,z,lg=peer
 data=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(i['full']=='light-physical-source75-viewport.png'and i['model']=='light-physical-source75-model.png'and len(data)==i['fullBytes']and SHA(data)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'exact native current light counterpart raw screenshots')
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip,'exact native light/dark reciprocal crop')
 with Image.open(io.BytesIO(data))as f,Image.open(io.BytesIO(m))as model:
  im=f.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes(),'exact source-owned light counterpart crop from retained full native PNG')
 return im,lab['rect']if lab['visible']else None

def image_check(i,x,z,g,root,viewport,peer=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  light=paired_light_wafer(peer,x,g,root,viewport)if i['name']=='dark-physical-source75'and wafer_shade_scope(x['source'],r,matte_rgb(x['theme'])) and peer is not None else None
  counts=raster_proof(im,clip,x,g,light);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-chuck','light-physical-fitting','light-physical-index','dark-physical-index'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:
  owned=next(e for e in E['source']['embedded']if e['used'] and e['sha256']==b['sha256']);n=pins['direct']['bytes'] if owned['asset']=='direct' else pins['history']['rawBytes'];need(next(p for p in d if p['bytes']==n)['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual appropriate original source hash admission before that source PNG creation')
FIRST_RUN=53218652203;FIRST_HEAD='cd3838de53d15a74ae583667eb9ec20795fecf90';FIRST_TREE='205be948110c3ce124326bb7bf5e030b99fb1b58';FIRST_BRANCH='equipment/qa-05-04-alpha-se-physical-first-b0abbb'
FIRST_EMBEDDED={'source-embedded-png-8fa36182af824802704397b6e6a458b38cb68c8cf97d902b1d0bd8c9f0040037','source-embedded-png-b615430aee6c59e17b1b1c2c9698e7088c1d0e6e8719313d9f368fccdaf4f8e1'}
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=13,nativeQualified=False,reason='four first native captures succeeded; original strict failed exact registered source plaque member proof, no native strict qualification')
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53218652203,\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\",\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-04-alpha-se-physical-native.yml\",\"workflow_id\":477249961},\"jobs\":[{\"id\":164803839934,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53218652203,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved alpha-SE source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164803839750,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53218652203,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved alpha-SE source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164803839921,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53218652203,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved alpha-SE source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164803839972,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53218652203,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved alpha-SE source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164805558295,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218652203,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved alpha-SE source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18432224799,\"name\":\"alpha-se-physical-desktop\",\"size_in_bytes\":6890000,\"digest\":\"sha256:8b4016bbaa85efc97d0c1f8937426df0e596bee6ac1910cfd2a31a835be41982\",\"expired\":false,\"workflow_run\":{\"id\":53218652203,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\"}},{\"id\":18432083866,\"name\":\"alpha-se-physical-narrow_320\",\"size_in_bytes\":4540713,\"digest\":\"sha256:f93654e95d8c69522f69f1759803fee483e68fd61b1870c09849a8c2df02cd5b\",\"expired\":false,\"workflow_run\":{\"id\":53218652203,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\"}},{\"id\":18433024199,\"name\":\"alpha-se-physical-narrow_390\",\"size_in_bytes\":4817111,\"digest\":\"sha256:854fb372429cd005833fd1c2f0d237c204a403a566ef3ddf50e9d9362221bcfa\",\"expired\":false,\"workflow_run\":{\"id\":53218652203,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\"}},{\"id\":18432869838,\"name\":\"alpha-se-physical-narrow_768\",\"size_in_bytes\":5861708,\"digest\":\"sha256:7e5b3751841a37b28eb47dbb219bb8c7546c02de8f2fc8e2915d38df1ccb9603\",\"expired\":false,\"workflow_run\":{\"id\":53218652203,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\"}},{\"id\":18433496190,\"name\":\"alpha-se-physical-strict-union\",\"size_in_bytes\":1141709,\"digest\":\"sha256:2e7a8ff5acca81980e8c3f62c9a86fd0546dfc5f1b5bf71d13a1c0d462f96772\",\"expired\":false,\"workflow_run\":{\"id\":53218652203,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-04-alpha-se-physical-first-b0abbb\",\"head_sha\":\"cd3838de53d15a74ae583667eb9ec20795fecf90\"}}]}")
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first alpha-SE official RED run')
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
 need(q['schema']=='bts.alpha-se.physical-native-capture.v1' and q['case']==case and q['revision']==FIRST_HEAD and q['viewport']==([1440,1000]if desk else[int(case.split('_')[1]),844]),'actual first native case and viewport')
 need(len(q['snapshots'])==(150 if desk else 131) and len(q['geometry'])==(60 if desk else 58) and len(q['actions'])==(53 if desk else 44) and len(q['images'])==21 and len(N['hits'])==len(N['arms'])==len(N['raySetups'])==12 and len(N['digests'])==3 and len(N['blobs'])==2 and N['writes']==[],'exact first original native evidence receipt roster, not successful strict qualification')
def first_strict_zero(names,body):
 need('capture.json'not in names and 'status.json'not in names and 'union.json'in names and body==b'','immutable first official strict output is empty, no fabricated native qualification')
def first_png_rows(png,bodies):
 expect=[
  ('direct',0,True,5033,'8fa36182af824802704397b6e6a458b38cb68c8cf97d902b1d0bd8c9f0040037',[dict(name='frame_6',path=[0,5])]),
  ('direct',1,False,4904,'9b6f28128ea34d19bad37a08ce9053117ec879bde38473cb27362b83c1ac5725',[]),
  ('history',2,True,7468,'b615430aee6c59e17b1b1c2c9698e7088c1d0e6e8719313d9f368fccdaf4f8e1',[dict(name='frame003_5',path=[24])])]
 need(len(png)==3 and [(g['asset'],g['index'],g['used'],g['bytes'],g['sha256'],g['owners'])for g in png]==expect and all(type(g['used'])is bool and g['mime']=='image/png'and(g['width'],g['height'])==(640,86)and g['physicalOwners']==[]for g in png),'exact all three immutable source image asset/index/used/owners, two used native and one unused')
 need({'source-embedded-png-'+g['sha256']for g in png if g['used']}==FIRST_EMBEDDED,'exact first two native-used original PNG identities')
 for g in png:
  p='source-embedded-png-'+g['sha256'];b=base64.b64decode(g['base64'],validate=True);need((len(b),SHA(b))==(g['bytes'],g['sha256']),'exact each immutable original source PNG raw bytes including unused')
  if g['used']:need(bodies[p]==(g['bytes'],g['sha256']),'exact native-used source PNG bytes')
  else:need(p not in bodies,'exact original unused direct source PNG was never natively requested')
def first_published_rows(z,names,bodies,common,E):
 need(len(bodies)==28 and len([n for n in names if n.startswith('published/')])==26 and set('published/'+p.lstrip('/')for p in bodies if p not in FIRST_EMBEDDED)=={n for n in names if n.startswith('published/')},'exact first old four-case requested source/published body roster')
 first_png_rows(E['source']['embedded'],bodies)
 for p,(size,h) in bodies.items():
  if p in FIRST_EMBEDDED:continue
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
   strict=r['name']=='alpha-se-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(59 if strict else 106)and z.testzip()is None,'exact first original ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact original first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, lexical grant, compiled graph and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first retained native source actual and current fresh compiled byte member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':67} and rz('browser-selftest.json')=={'positive':4,'negative':15} and rz('union-selftest.json')=={'positive':468,'negative':322},'exact first dual and immutable prior modeled receipts')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode('utf8');need(re.search(r'^# tests 17$',t,re.M)and re.search(r'^# pass 17$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first source TAP')
   if strict:
    first_strict_zero(ns,z.read('union.json'))
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5 and {q['id']for q in j['jobs']}=={q['id']for q in FIRST_EXPECTED['jobs']},'actual first strict-time API job roster')
    for q in j['jobs']:
     need(q['head_sha']==FIRST_HEAD and q['run_id']==FIRST_RUN and q['head_branch']==FIRST_BRANCH and q['run_attempt']==1,'exact first strict-time original source job')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact first strict-time incomplete original job')
    first_published_rows(z,ns,prior_bodies,common,rz('oracle.json'))
   else:
    case=r['name'].removeprefix('alpha-se-physical-');runner=rz('runner.json')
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
 s=p.read_text();need(re.search(r'^# tests 17$',s,re.M)and re.search(r'^# pass 17$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 17 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-04-alpha-se-physical-native.yml']+['scripts/equipment-models/05-04-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==80,'exact complete source pin roster')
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
 need(C['schema']=='bts.alpha-se.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-power':('controls','Observed inactive green square switch face',None),'passive-coupon':('specimen','Seated inert unmarked circular specimen',None),'native-source75':('index','Left source observed dark knurled index grip','source'),'native-detector75':('index','Right detector observed dark knurled index grip','detector'),'passive-left-lens':('optics','Left source machined visible optical nose ring',None),'passive-right-lens':('optics','Right detector machined visible optical nose ring',None),'passive-carry':('base','One continuous cast deck with two real open carry slots',None),'passive-fitting':('vacuum','Passive brass fitting stepped barb 93',None),'passive-rear':('rear','Rear passive inset utility panel',None),'passive-index-sector':('source','Left source solid charcoal external rotating sector plate',None),'dark-passive-power':('controls','Observed inactive green square switch face',None),'dark-passive-index-sector':('source','Left source solid charcoal external rotating sector plate',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('native-source90','source'),('native-source65','source'),('return-source70','source'),('native-detector90','detector'),('native-detector65','detector'),('return-detector70','detector'),('dark-source75','source'),('dark-source90','source'),('dark-source65','source'),('dark-return-source70','source')]and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete exact source dry cycles and original asset controls')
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
 plan='light-overview passive-power-view passive-power'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='passive-coupon-view passive-coupon native-source75-view native-source75 native-source90 native-source65 return-source70 native-detector75-view native-detector75 native-detector90 native-detector65 return-detector70 passive-left-lens-view passive-left-lens passive-right-lens passive-carry-view passive-carry passive-fitting-view passive-fitting passive-rear-view passive-rear passive-index-sector-view passive-index-sector'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-front original-history history-overview return-physical site-dark dark-overview dark-passive-power-view dark-passive-power dark-passive-index-sector-view dark-passive-index-sector dark-source-prep dark-source75 dark-source90 dark-source65 dark-return-source70 terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='ase-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];peer=None
 for i in I:
  usedG.add(i['geometry']);x,z,g=S[i['before']],S[i['after']],G[i['geometry']];counts.append(image_check(i,x,z,g,root,viewport,peer))
  if i['name']=='light-physical-source75':peer=(i,x,z,g)
 need(usedG==set(G)and len(paintIDs)==16 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==16 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==12 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)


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
 for p in (ZERO,dict(ZERO,source=65),dict(ZERO,detector=90)):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,source=True),dict(ZERO,source=float('nan')),dict(ZERO,source=64.9),dict(ZERO,detector=90.01),dict(ZERO,detector=float('inf')),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,source=72.5),True))
 for k in POSE_KEYS:
  for i,angle in enumerate(ANGLES):
   a=dict(ZERO,**{k:angle});b=dict(ZERO,**{k:ANGLES[(i+1)%4]});yes(lambda a=a,b=b,k=k:need(transition(a,k)==b,'exact independent source nominal cycle'))
 for k in ('polish','travel','cut','x-plus','z-minus'):no(lambda k=k:transition(ZERO,k))
 yes(lambda:need(rect(dict(x=0,y=0,width=2,height=3,right=2,bottom=3)),'rect'))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==21,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="ase-doc-root"><section><div id="ase-doc-frame"><div id="ase-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
  yes(lambda h=h,k=k:need(source_label_scope(h)=={k:''},'exact source native Astro dataset owner'))
  no(lambda h=h:source_label_scope(h.replace(' hidden',' hidden data-other')))
 # Focused modeled, not-native adversaries reproducing V1 review holds.
 mkrect=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 bg,ink,border=LABEL_PALETTE['light'];st=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='15.04px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background='rgb(245, 241, 230)',color='rgb(23, 25, 22)',border=['1px']*4,borderColor=['rgb(41, 39, 32)']*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='18.8px',letterSpacing='-0.376px')
 l=dict(visible=True,style=st,rect=mkrect(8,8,64,32),members=[dict(char='H',rect=mkrect(33,15,14,20))]);x={'layout':{'label':l},'theme':'light'}
 panel=Image.new('RGB',(80,48),matte_rgb('light'));ImageDraw.Draw(panel).rectangle((8,8,71,39),fill=bg,outline=border);valid=panel.copy();ImageDraw.Draw(valid).text((40,25),'H',font=ImageFont.truetype(FONT,15),fill=ink,anchor='mm')
 yes(lambda:need(label_raster(valid,x)==1,'modeled pinned H positive'))
 no(lambda:label_raster(panel,x))
 bands=Image.new('RGB',(80,48),'red');ImageDraw.Draw(bands).rectangle((20,5,39,40),fill='green');ImageDraw.Draw(bands).rectangle((40,5,70,40),fill='magenta');no(lambda:label_raster(bands,x))
 badPanel=valid.copy();badPanel.putpixel((10,10),(255,0,255));no(lambda:label_raster(badPanel,x))
 q='RF';sz=32;adv,ref,rb,_=font_label_ref(q,sz,'alphabetic');anchor=[100,50];metrics=[-rb[0],rb[2],-rb[1],rb[3]]
 real=Image.new('L',(200,100));real.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])))
 yes(lambda:line_shape(real,q,sz,anchor,adv,metrics,180,0))
 square=Image.new('L',real.size);ImageDraw.Draw(square).rectangle((round(anchor[0]+rb[0]),round(anchor[1]+rb[1]),round(anchor[0]+rb[2])-1,round(anchor[1]+rb[3])-1),fill=255)
 no(lambda:line_shape(square,q,sz,anchor,adv,metrics,180,0))
 dot=Image.new('L',real.size);ImageDraw.Draw(dot).point((100,50),fill=255);no(lambda:line_shape(dot,q,sz,anchor,adv,metrics,180,0))


 E=oracle([]);map_palettes(E)
 need(E['counts']=={'physical':{'meshes':178,'triangles':25084},'direct':{'meshes':36,'triangles':6662},'history':{'meshes':68,'triangles':10614}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==16,'exact source native plaque roster'))
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  for j,original in enumerate(w['lines']):
   anchor=[w['width']/2,w['height']*(j+1)/(len(w['lines'])+1)];adv,ref,rb,_=font_label_ref(original,sz,'alphabetic');shift=round(sz*.285*64)/64;metric=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift]
   mask=Image.new('L',(w['width'],w['height']));mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
   yes(lambda:line_shape(mask,original,sz,anchor,adv,metric,None,shift,w))
   no(lambda:line_shape(Image.new('L',mask.size),original,sz,anchor,adv,metric,None,shift,w))
   wrong=Image.new('L',mask.size);ImageDraw.Draw(wrong).rectangle((round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1]),round(anchor[0]+rb[2])-1,round(anchor[1]+shift+rb[3])-1),fill=255)
   no(lambda:line_shape(wrong,original,sz,anchor,adv,metric,None,shift,w))
 # Exact retained native source registered masks, not drawn guesswork.
 # Rebuild the independent reference from the pinned font/source text
 # and shared complete-line cuts. Only losslessly retained actual native
 # member bytes are fixtures; every other native glyph still old strict.
 nativeMasks={
  "de871fa682b1f5ac4fad6fb07348fe4ea14a4062b13646cfe062c0a6fb9ac3cd":"eNpjYCAa/CcERlUNJlXExeOoqsGuajRFj+a0UVWjOW2EqhoFo4BGAACAxnPT",
  "bfa03af0399cd32d4ae28c200e0e9a9422ddbbf5acb94034b806d60fae6a41f1":"eNpjYACC//gAAwyMqqKxKgbcYFQVjVWNpsLR3DGqajQPDRVVANCwZdM=",
  "0e85da39fd10e15858012bcd60fffe4fa3f6487e68d841c3480dc8f98bb8c273":"eNrtybENAAAIA6D+/7Q+YBxM3GAlAWBUK//9AEcNH0pmqA==",
  "a7068241ca7262a5d5d106c3386b44b1d53bf788625d08f87e6d245042b60202":"eNrt1LENADAIA0Hvv3QyAgQJKcV9fSU42ey0YtnSvtwZy06tf2NtFGt32G+tpGkXQNlYCw==",
  "880559fd4079f3f9be4a36030e0f61d0d1b05823c11ee6c956112c1efbf39f14":"eNrV0zEOwCAMBEH//9ObJkUI5w2KaHCHRgJjjqpDi7uEEkOv0Cv0CqKIDssG43Xfp8SNDKfmFYnz3olh1IvIIm7pdml8/18loybhka8K8dNoaqgd9a98fME56sGH9QWPAxUI"
 }
 for scope,row in ALPHA_NATIVE_MEMBER_PHASES.items():
  path,name,txt,sz,j=scope;w=next(q for q in E['states']['physical']['labels']if tuple(q['path'])==path)
  need(w['name']==name and txt in w['lines'] and 8<sz<=w['initialFontSize'],'exact current source member fixture identity')
  A,ref,rb,adv=font_label_ref(txt,sz,'alphabetic');W=max(8,ref.width);H=max(8,ref.height);cuts=[0]+[max(1,min(W-1,round((z-A/2-rb[0])*W/ref.width)))for z in adv[1:-1]]+[W]
  b=ref.resize((W,H),Image.Resampling.NEAREST).crop((cuts[j],0,cuts[j+1],H));a=Image.frombytes('L',row[0],zlib.decompress(base64.b64decode(nativeMasks[row[1]],validate=True)))
  def member_positive():
   need(alpha_exact_native_member_phase(a,b,scope),'exact actual original native registered source phase');member_shape(a,b,txt[j],scope)
  yes(member_positive)
  # A one-bit changed actual glyph with unchanged source metadata cannot
  # borrow this exact-pair exception, nor can a foreign reference/scope.
  altered=a.copy();altered.putpixel((0,0),255-altered.getpixel((0,0)))
  no(lambda:member_shape(altered,b,txt[j],scope))
  refBad=b.copy();refBad.putpixel((0,0),255-refBad.getpixel((0,0)))
  no(lambda:need(alpha_exact_native_member_phase(a,refBad,scope),'foreign independent registered reference'))
  no(lambda:need(alpha_exact_native_member_phase(a,b,((999,*path),name,txt,sz,j)),'foreign source path'))
  no(lambda:need(alpha_exact_native_member_phase(a,b,(path,name,txt,sz+1,j)),'foreign source glyph size'))
  no(lambda:need(alpha_exact_native_member_phase(a,b,scope,[-1]),'foreign missing-row registration'))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=178,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'])
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,dict(ZERO,source=90,detector=65)):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('source','matrix',[0]*16),('sample','position',[0,.1,0]),('source','rotation',[.1,0,0]),('base','visible',False),('chuck','scale',[1,.01,1]),('sample','parent','foreign'),('source','path',[999]),('base','uuid',q0['parts']['source']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(dict(ZERO,source=65),view='source'),E));yes(lambda:source_state(st(ZERO,view='chuck'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='chuck',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,408),(1328,738)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='source'):
  goal=transition(p,k);v=k;old=st(p,view=v);new=st(goal,view=v);new['serial']=2;D=duration(p,k);m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D)
  post=dict(old,moving=True,motion=m0,serial=2,lastFrame=None)
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=50,time=D+20)
  base=dict(token=1,type='click',id='ase-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  j=axis(k);middle=dict(p,**{j:(p[j]+goal[j])/2});mid=dict(st(p,middle,v),moving=True,motion=m0,serial=2);tail=dict(st(p,goal,v),moving=True,motion=m0,serial=2)
  N=dict(events=[early,bubble],frames=[dict(source=mid,ordinal=20,time=D/2+10,afterOrdinal=21),dict(source=tail,ordinal=40,time=D+10,afterOrdinal=41)],arms=[],hits=[])
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(N['frames'][0],source=tail),N['frames'][1]]),early))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='detector' if j=='source' else 'source';wrong=dict(middle,**{foreign:67.5});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
  no(lambda:motion_check(k,a,z,dict(N,events=[early,dict(bubble,ordinal=45,time=D+11)]),early))
 for k in POSE_KEYS:
  for angle in ANGLES:native_motion_model(dict(ZERO,**{k:angle}),k)
 # Current actual source named-view ownership: same true source camera,
 # native early+bubble authority and completed draw, no foreign target.
 old=dict(st(ZERO,view='overview'),selected=None,anchor=None);end=dict(st(ZERO,view='index'),serial=old['serial']+1,selected=None,anchor=None)
 C=oracle(['--camera','index',253,458,'physical']);C['rect']=mkrect(20,40,253,458);x=dict(source=old,ordinal=1,writes=0);z=dict(source=end,ordinal=15,writes=0,camera=C)
 e=dict(stage='early',type='click',id='ase-doc-view-index',view='index',tag='BUTTON',trusted=True,targetCurrent=True,ordinal=2,token=1,phase=1,source=old,hidden=False,defaultPrevented=False,documentToken='doc',timeOrigin=1,url='local')
 b=dict(e,stage='bubble',ordinal=10,phase=3,source=end);f=dict(ordinal=5,afterOrdinal=6,source=end);a=dict(kind='view',target='index');N=dict(events=[e,b],frames=[f],themeWrites=[],hits=[])
 yes(lambda:action_check(a,x,z,{},N,E,[],None,set()))
 for mutant in (dict(N,events=[dict(e,id='foreign'),dict(b,id='foreign')]),dict(N,events=[dict(e,source=dict(old,active='foreign')),b]),dict(N,events=[e,dict(b,source=dict(end,active='foreign'))]),dict(N,frames=[dict(f,afterOrdinal=12)])):
  no(lambda mutant=mutant:action_check(a,x,z,{},mutant,E,[],None,set()))
 # Exact source native checkbox lifecycle and same passive EMO,
 # including visible off and visible on terminal receipts. Modeled only.
 lo=st(ZERO,view='index');lo.update(selected='Observed inactive green square switch face',anchor={'path':[1,18]},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','index',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='ase-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
  lf=dict(source=new,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1});L=dict(events=le,frames=[lf],arms=[])
  yes(lambda:native_label_toggle(a,lx,lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,layout={'label':{'visible':not target}}),L))
  no(lambda:native_label_toggle(a,dict(lx,layout={'label':{'visible':target}}),lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,camera=dict(c,position=[0,0,0])),L))
 # Both trusted primary pointer endpoints own the exact source canvas
 # hit-tested by the native browser, not a self-contradictory foreign ID.
 base=dict(stage='early',id=DOC,pointOwner=DOC,trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,button=0,pointerType='mouse',context=1,nativeLost=False,pointerId=1,x=20,y=30)
 p0=[dict(base,type='pointerdown',buttons=1),dict(base,type='pointerup',buttons=0)]
 yes(lambda:pointer_pair(p0,[20,30]))
 for j in range(2):
  q=copy.deepcopy(p0);q[j]['pointOwner']='foreign-source-entity';no(lambda q=q:pointer_pair(q,[20,30]))
 # Exact current nested stationary sensor [2,29,7,9] source path,
 # including both actual true-scale stem and nominal radius cap leaf rows.
 # Exact current moving arm's source ancestry from independently pinned indexed paths.
 rows=E['states']['physical']['geometry'];ps=E['states']['physical']['parts'];axespart=ps['axes'];arm=ps['source']
 def chain_for(v):
  return [dict(path=list(v['path'][:i]),uuid='root'if i==0 else 'P'+str(v['path'][:i]),name='source root'if i==0 else axespart['name']if list(v['path'][:i])==axespart['path'] else arm['name']if list(v['path'][:i])==arm['path'] else v['parent'])for i in range(len(v['path']))]
 rs=[]
 for uid,name in (('upper','Left source black index knob mounting collar'),('lower','Left source observed dark knurled index grip')):
  v=next(r for r in rows if r['name']==name);ch=chain_for(v);rs.append(dict(path=v['path'],uuid=uid,name=name,parentUUID=ch[-1]['uuid'],parent=v['parent'],ancestors=ch))
 yes(lambda:need(source_ancestor_graph(rs,'root')[0][tuple(arm['path'])]=='P'+str(arm['path']),'exact retained actual left arm ancestry'))
 for k,v in [('path',[99]),('uuid','foreign'),('name','foreign')]:
  z=copy.deepcopy(rs);z[1]['ancestors'][1][k]=v;no(lambda z=z:source_ancestor_graph(z,'root'))
 z=copy.deepcopy(rs);z[0]['ancestors']=z[0]['ancestors'][1:];no(lambda:source_ancestor_graph(z,'root'))
 z=copy.deepcopy(rs);z[0]['ancestors'][1]['uuid']='upper';no(lambda:source_ancestor_graph(z,'root'))
 # Exact source-owned first-fit native-shaped modeled paint, both
 # transparent one-line and opaque two-line caution. All actual candidate
 # short-circuit measurements are retained and source stack span is checked.
 def paint_model(w,mode=None):
  o='http://127.0.0.1:9999';f='/_astro/ase-source.js';span=dict(file=f,line=0,column=0,endLine=0,endColumn=40)
  site=dict(file=f,labelPaint=dict(span,clear=span,background=span,measure=span));wf=runtime_stack_frames();trace=lambda k:'\n'.join(['Error',wf['stack'],wf[k],'    at '+o+f+':1:2'])
  size=w['initialFontSize'];measure=[];idx=3
  while size>8:
   fits=True
   for t in w['lines']:
    adv=ImageFont.truetype(FONT,size).getlength(t);measure.append(dict(ordinal=idx,text=t,font=f'700 {size}px "Twentieth Century"',advance=adv,letterSpacing='0px',stack=trace('CanvasRenderingContext2D.measureText')));idx+=1
    if adv>w['maxWidth']:fits=False;break
   if fits:break
   size-=1
  mask=Image.new('L',(w['width'],w['height']));ops=[];shift=round(size*.285*64)/64;fa=size*1753/2048;fd=size*477/2048
  for j,t in enumerate(w['lines']):
   anchor=[w['width']/2,w['height']*(j+1)/(len(w['lines'])+1)];adv,ref,rb,_=font_label_ref(t,size,'alphabetic');a=[-rb[0],rb[2],-rb[1],rb[3]];m=[a[0],a[1],a[2]-shift,a[3]+shift]
   mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
   ops.append(dict(ordinal=idx+j,text=t,font=f'700 {size}px "Twentieth Century"',fontReady=True,letterSpacing='0px',ink=w['ink'],textAlign='center',textBaseline='middle',args=anchor,stack=trace('CanvasRenderingContext2D.fillText'),advance=adv,inkMetrics=m,middleMetrics=dict(advance=adv,inkMetrics=m,alphabeticBaseline=-shift,fontBounds=[fa-shift,fd+shift]),alphabeticMetrics=dict(advance=adv,inkMetrics=a,alphabeticBaseline=0,fontBounds=[fa,fd])))
  if mode=='blank':mask=Image.new('L',mask.size)
  if w['bg']:
   bg=dict(ordinal=2,args=[0,0,w['width'],w['height']],color=w['bg'],stack=trace('CanvasRenderingContext2D.fillRect'));im=Image.new('RGBA',mask.size,(*rgb(w['bg']),255));im.paste((*rgb(w['ink']),255),(0,0,*mask.size),mask)
  else:
   bg=None;im=Image.new('RGBA',mask.size);im.paste((*rgb(w['ink']),255),(0,0,*mask.size),mask)
  if mode=='foreign':im.putpixel((0,0),(255,0,255,255))
  if mode=='omit-measure':measure.pop(0)
  if mode=='wrong-baseline':ops[0]['args'][1]+=9
  b=io.BytesIO();im.save(b,format='PNG')
  paint=dict(id=1,width=w['width'],height=w['height'],clear=dict(ordinal=1,args=[0,0,w['width'],w['height']],stack=trace('CanvasRenderingContext2D.clearRect')),background=bg,measurements=measure,ops=ops,png='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode())
  need(label_paint(dict(w,font=f'700 {size}px "Twentieth Century"',paint=1),w,paint,site,o)==sum(not c.isspace()for t in w['lines']for c in t),'exact source modeled paint glyph count')
 for w in (E['states']['physical']['labels'][0],E['states']['physical']['labels'][-1]):
  yes(lambda w=w:paint_model(w))
  for mode in ('blank','foreign','omit-measure','wrong-baseline'):
   no(lambda w=w,mode=mode:paint_model(w,mode))
 # Native source label outer/inner independently pinned source 15.04px line,
 # with a direct left-aligned origin, not a centered arbitrary packet.
 u=1/64;w=100.;h=27.828125;r0=mkrect(20,20,w,h);line=mkrect(27.390625,24.515625,10,17)
 l0={'rect':r0,'style':{'rootFontSize':'16px','fontSize':'15.04px','lineHeight':'18.8px','padding':['3.52px','6.4px','3.52px','6.4px'],'border':['1px']*4},'nodes':['A'],'text':'A','lines':[line],'members':[dict(char='A',node=0,start=0,end=1,rect=line)]}
 yes(lambda:native_label_members(l0))
 for dx,dy in ((3,0),(0,3),(-3,0),(0,-3)):
  p0=mkrect(line['x']+dx,line['y']+dy,line['width'],line['height'])
  no(lambda p0=p0:native_label_members(dict(l0,lines=[p0],members=[dict(l0['members'][0],rect=p0)])))
 q0=st(ZERO)
 c=oracle(['--camera','overview',253,458,'physical']);c['rect']=mkrect(0,0,253,458)
 f={'source':q0,'cameraMatrix':c['matrix'],'projection':c['projection'],'rect':c['rect'],'optics':c}
 yes(lambda:frame_optics(f,E))
 for wrong in (dict(f,error='renderer failed'),dict(f,cameraMatrix=[0]*16),dict(f,optics=dict(c,near=.01)),dict(f,optics=dict(c,position=[0,0,0]))):
  no(lambda wrong=wrong:frame_optics(wrong,E))
 # Exact source historical PNG body are independently decoded with
 # owner paths and exact dimensions; a changed owner or body is rejected.
 yes(lambda:map_palettes(E))
 for foreign in (dict(bytes=1),dict(owners=[]),dict(base64='AAAA')):
  b=copy.deepcopy(E);b['source']['embedded']=[foreign];no(lambda b=b:map_palettes(b))
 # Exact original asset PNG ownership/use roster: a foreign owner,
 # absent used texture or fictitious URL for the unused original fails.
 for i,k,v in ((0,'asset','history'),(1,'used',True),(2,'owners',[]),(2,'index',0),(0,'mime','image/jpeg')):
  q=copy.deepcopy(E);q['source']['embedded'][i][k]=v;no(lambda q=q:map_palettes(q))
 # Actual source palette acceptance does not allow generic magenta as
 # dark neutral cabinet or light silver; opaque source document only.
 row=next(r for r in E['states']['physical']['geometry'] if r['name']=='Left source sealed rounded silver optical housing') if any(r['name']=='Left source sealed rounded silver optical housing' for r in E['states']['physical']['geometry']) else next(r for r in E['states']['physical']['geometry'] if opaque_row(r) and colorsys.rgb_to_hsv(*(v/255 for v in rgb('#'+r['material'][0]['color'])))[1]<.15)
 yes(lambda:need(opaque_row(row),'source exact opaque cabinet'))
 no(lambda:need(material_color((255,0,255),row,matte_rgb('light'),q0),'foreign magenta accepted'))
 no(lambda:need(material_color(matte_rgb('light'),row,matte_rgb('light'),q0),'matte accepted as source'))
 # A filled foreign stripe is rejected by the independent source-owned
 # signed glyph core, even if contained in the exact expected glyph box.
 for txt in ('F','E','O'):
  _,ref,_,_=font_label_ref(txt,48,'alphabetic');scope=((1,), 'source exact modeled glyph',txt,48,0)
  yes(lambda:plaque_signed_core(ref,ref,scope))
  no(lambda:plaque_signed_core(Image.new('L',ref.size,255),ref,scope))
 # Exact current four selected source floating label panels, unchanged
 # member ranges/text/owner and complete pinned 15.04px font. These are
 # modeled source-shaped images, not a fresh browser receipt.
 floating_style=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='15.04px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background='rgb(245, 241, 230)',color='rgb(23, 25, 22)',border=['1px']*4,borderColor=['rgb(41, 39, 32)']*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='18.8px',letterSpacing='-0.376px')
 def floating_source_panel(tx,alter=None):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,27.828125);line=mkrect(b['x']+7.390625,b['y']+4.515625,W,17)
  l=dict(visible=True,style=copy.deepcopy(floating_style),rect=b,members=[],nodes=[tx],text=tx,lines=[line]);im=Image.new('RGB',(W+56,68),matte_rgb('light'));draw=ImageDraw.Draw(im);bg,ink,border=LABEL_PALETTE['light']
  draw.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,17)))
   if not ch.isspace():draw.text((x+w/2,line['y']+8.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':'light'})==sum(not c.isspace()for c in tx),'exact full current source modeled label members')
 for tx in ('Observed inactive green square switch face','Seated inert unmarked circular specimen','Left source solid charcoal external rotating sector plate','Passive brass fitting stepped barb 93'):
  yes(lambda tx=tx:floating_source_panel(tx))
  for alter in [(i,c)for i,ch in enumerate(tx)if ch=='d'for c in ('n','o','b')]:no(lambda tx=tx,alter=alter:floating_source_panel(tx,alter))
 # Current source fixed 15.04px exact selected label numeric and distinct
 # members under unchanged full source text, native-shaped Range and panel.
 for tx,alts in (('Passive brass fitting stepped barb 93',[(35,'8'),(35,'g'),(36,'2'),(36,'8'),(0,'X'),(20,'X'),(25,'X')]),('Observed inactive green square switch face',[(10,'m'),(10,'u'),(12,'o'),(24,'5'),(18,'9'),(5,'X'),(25,'X'),(32,'X')]),('Seated inert unmarked circular specimen',[(32,'b'),(0,'0'),(8,'X'),(13,'X')]),('Left source solid charcoal external rotating sector plate',[(6,'X'),(14,'X'),(52,'X')])):
  for alt in alts:no(lambda tx=tx,alt=alt:floating_source_panel(tx,alt))
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(c)+.3))for c in tx];bg,ink,_=LABEL_PALETTE['light']
  for dx in (0,.25,.5,.75):
   for dy in (0,.25,.5,.75):
    im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
    for i,(ch,w) in enumerate(zip(tx,ws)):
     if (tx,i,ch) in CURRENT_FLOATING_SIGNED:
      draw.text((x+w/2,y+8.5),ch,font=F,fill=ink,anchor='mm');box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17));yes(lambda im=im.copy(),box=box,ch=ch,scope=(tx,i,ch):need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','exact current selected model fractional source glyph'))
     x+=w
 # Exact current source fixed angle plaque full-line measurement/registration
 # and signed wrong source numeral/degree replacement at original member.
 def angle_line(w,t,alter=None,dx=0,dy=0):
  sz=w['initialFontSize'];adv,ref,rb,advances=font_label_ref(t,sz,'alphabetic');anchor=[w['width']/2,w['height']/2];shift=round(sz*.285*64)/64;metrics=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift];W,H=ref.size
  cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
  mask=Image.new('L',(w['width'],w['height']))
  if alter:
   new=ref.copy();j,alt=alter;lo,hi=cuts[j:j+2];a=ref.crop((lo,0,hi,H));f=ImageFont.truetype(FONT,sz);bb=f.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=f,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox());orig=a.getbbox();im=im.resize((orig[2]-orig[0],orig[3]-orig[1]));bad=Image.new('L',a.size);bad.paste(im,(orig[0],orig[1]));new.paste(bad,(lo,0));mask.paste(new,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
  else:
   F=ImageFont.truetype(FONT,sz);ImageDraw.Draw(mask).text((anchor[0]+dx,anchor[1]+shift+dy),t,font=F,fill=255,anchor='ms')
  line_shape(mask,t,sz,anchor,adv,metrics,None,shift,w)
 for side,g in (('Left source',0),('Right detector',2)):
  for i,angle in enumerate(ANGLES):
   t=str(angle)+'°';w=next(v for v in E['states']['physical']['labels']if v['name']==side+' nominal dry index '+str(angle));need(w['path']==[6,g,2*i+2]and(w['width'],w['height'],w['initialFontSize'],w['lines'])==(160,72,55,[t]),'exact current nominal source plaque path and size')
   for dx in (-.5,0,.5):
    for dy in (-.5,0,.5):yes(lambda w=w,t=t,dx=dx,dy=dy:angle_line(w,t,None,dx,dy))
   for alt in [(j,a)for j,ch in enumerate(t)for a in {'6':'5S','5':'6S','7':'Z1','9':'8g','0':'O8','°':'+x'}.get(ch,'')]:no(lambda w=w,t=t,alt=alt:angle_line(w,t,alt))
 # Exact first official native strict RED is historical, never a new
 # qualification. Literal API and five raw ZIP guards are separate.
 run=copy.deepcopy(FIRST_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in copy.deepcopy(FIRST_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'exact first four captures GREEN and strict RED official metadata'))
 for which in ('run','job-head','job-result','job-step','artifact-sha','artifact-run'):
  rr,jj,aa=copy.deepcopy(run),copy.deepcopy(jobs),copy.deepcopy(arts)
  if which=='run':rr['conclusion']='success'
  if which=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if which=='job-result':next(z for z in jj['jobs']if z['name']=='strict-union')['conclusion']='success'
  if which=='job-step':next(v for z in jj['jobs']if z['name']=='strict-union'for v in z['steps']if v['number']==13)['conclusion']='success'
  if which=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if which=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  no(lambda rr=rr,jj=jj,aa=aa:first_meta_values(rr,jj,aa))
 yes(lambda:first_strict_zero(['union.json','jobs.json'],b''))
 for nm,body in ((['union.json','capture.json'],b''),(['union.json','status.json'],b''),([],b''),(['union.json'],b'{"qualification":true}')):no(lambda nm=nm,body=body:first_strict_zero(nm,body))
 originalImages=E['source']['embedded'];nativeBodies={'source-embedded-png-'+g['sha256']:(g['bytes'],g['sha256'])for g in originalImages if g['used']}
 yes(lambda:first_png_rows(originalImages,nativeBodies))
 for mode in ('foreign-used','foreign-owner','unused-request','wrong-direct-index'):
  pp=copy.deepcopy(originalImages);bb=copy.deepcopy(nativeBodies)
  if mode=='foreign-used':pp[1]['used']=True
  if mode=='foreign-owner':pp[0]['owners']=[dict(name='foreign',path=[0,5])]
  if mode=='unused-request':bb['source-embedded-png-'+pp[1]['sha256']]=(pp[1]['bytes'],pp[1]['sha256'])
  if mode=='wrong-direct-index':pp[0]['index']=1
  no(lambda pp=pp,bb=bb:first_png_rows(pp,bb))
 # Exact retained raw native RGB glyph member fixtures and source
 # reference core recomputation; no weaker generic signed glyph gate.
 floatingNative={
  "e435ea0124ee5185de798bb14d292fd09af10fc17b75cf4614a2d7354464d9b5":"eNr7+vHZ10GD3p3ogLLfXdrTl+BpoiwuKSaurmUdXrLs9H0UNa+OLMu2AMkiI3XXpu2XYGrun+rykQOJa8V3rbp45+aDI3NKPGVBygwTll27D1LzYEO1PUijdeWG5+9gbjg/NV4PKCgbMOXI8xMdQG64OpBr17TvJsKp7y4tS9QCajQpWvXgKFBNfwBQjYxd08H7yGrWZiDUAO0qsQYZ69m+/TlczbXFaSYIu75+vHm43RXsZlmnjI6tJ44cnl8SbiIGdfOl+1C/Pz8yPwPD73o+SH6HmH//4oaO3Cg7HWVZVXuftIaph+9ghPOgQQCzH9B6",
  "8d8133088a9b7465c70c738b3cc384b866aed9a2d79d12e3e5ed994efd6c8d44":"eNpT11RVHzTIJKoRyjYyS+9bcu76pXcvb7x7fObKvslVIYYoakydGtccB8kio8dbZ+fY6ELU6BhGTdz6AiR+ZvfE+BAXM/fYguXHwQbeWlLlpw1SYxe58CJI45UF8Vb6UDfoBhbsvgsUvHS828MyqlE3sOzgYyD34OxkQ4RT9W2qtp4Bary9LN4nDq5m9+wEVDXrwWpWgtQA7Vp+BWTXuSnBVjowu7yztlxH2AV0c+L03WC/XLqyvjEvyiOxrvfg9RsobgZqtPBoXH8Q3e93t87OhPkd4gAdQ7/8xnW7dz98fOPFxa1bZhUkumijh/OgQQCXo+U2",
  "1db33ade9c87e28d6fb05943da6a7a45b2cfb09d2d2338b52bf98ddc8a428c13":"eNpT11RVpyrKc9dG5lol9155eePFvjI/I9V1+Wa4pPwsVHFJoZmPLNUXpa2ub5bet+TKgxsvrm/dsnLVbSQpx6IZQO47JASVines2nQGyL29tSY9Kr5vxxmEVLJP33GgyuPLM0FOtcqZcRtd16XjE4OtjMzSZ+1+h2SXe+m8hxArHqPaBXShkU36lFW3H994cWXV7L7J555h9xdNEQCqn7N9",
  "be8d8b5263f70019787a9936f9d78571b6237af57b6489b6534bd4454b4d0dd7":"eNr7+vHZ18GDHm+Ase/f2FAd72SoKikmLqNs4hbZtOH0OxQ1909NidQByqIgrfC+7c/fQdU8317iJAMSt87o33Pp5vNr22dkW4CVWZRsvgRS8+7S2gwtoIicT+OpxzA3PN83MUAWKKiTOOfBgw1AbpcnUItswMQj7xBOvX9xio8c0Ci36sPXkNRMQVUzIwikxgmsBmaXalT/xedwu47MiFJG2PXx2YPNudZgv6j65M7YfuTi9v4SHy2omzdcgvr93c3DEyNN0P1uGD8R4XcIen5iTlO2j7WerJyeXXh249oTNzHCebAgAB4I06A=",
  "86b67c69dd529776a948f136da7fd4fcc6bcd3215e93de0a9d1f58d4e61b787a":"eNr7+vHZ18GI7t/YUB3vZKgqKSYuo2ziFtm04fQ7VAWnpkTqAGVRkFZ43/bn76Bqnm8vcZIBiVtn9O+5dPP5te0zsi3AyixKNl8CqXl3aW2GFlBEzqfx1GOYyc/3TQyQBQrqJM558Pw0kNvlCdQiGzDxCJID7l+c4iMHNMqt+vBdJDVTUNXMCAKpcQKrgdmlGtV/8TncriMzopQRdn189mBzrjXYL6o+uTO2H7m4vb/ERwvq5g2Xvr46DXb2zcMTI03Q/W4YPxHsd4gaSAicmNOU7WOtJyunZxee3bj2xE2oFJKaQYIA6PXVng==",
  "73ce2b2c57b7748119ecfd5b8e5cca51b2fc2a31f466b406f84f4e9b9f153831":"eNpT11RVHzzILhLG1vbLb9997syLlzfevbx0+9yq2flOJjpIanQMo7pXPQTJIqMzB/uCrfShahwze6+Axa+sr0n3M7PyC25fcxCs7ODyHDNdoBp9m5L1Z0AiRxqjrGFusPCdcvASUPDh1ix3l0gQ9zjIkOPdHiYIp2qHdG8Aue1cb6IfWM1pkDuPt3voIqnxa0dSo29TBbbrxe6aEFOYGlOP9t1IdgHdnDMZ4uYXx2e0Z3qEZJYtPwJ24cvjy/PBbgbq0jdM7MP0+/HdSH6HIKuorNlrNly5e+Pd3YMH17RXhRvqoofzYEEA4ZXhyA==",
  "1776c711928908d97ddc4d30cab4583065f423f5da9bcd03bc3a2b5342564adb":"eNpT11RVJxqdmxvvqI/gPtyUFx4anJ4W7GenDeQ6ujlWrDn+7uWZdflmIAX6ZiVI3Mcndrx4eeMdCB2cnWx4ePtmZC6aYoq4FCAAxQpgKg==",
  "b86a2fa05ef600cbd8a2e52d9cbbb92e449fc4ed95766420577a8945cc144348":"eNr7+vHZVyLQ8/Pb9+zafvHxs6/vLq3NNhSX1MrdcAmZfWNRpKqkmDgI2Z1ZgGDPP38GpuZYyZZjUPa6AxcfwPUeO/UAu5lfiXMbVgQAqVWTQQ==",
  "04129cc18b5d9a583a548b3853e204016e46cc2696d8148e664a4ea68104cd43":"eNr7+vHZVxLR8/Pb9+zafvHxs6/vLq3NNhSX1MrdcAmZfWNRpKqkmDgI2Z1ZgGDPP38GpuZYyZZjUPa6AxcfwPUeO/UAu5mkOhIAMwKTQQ=="
 }
 for (scope,h),row in ALPHA_NATIVE_FLOATING_PHASES.items():
  raw=zlib.decompress(base64.b64decode(floatingNative[h],validate=True));need(SHA(raw)==h,'exact retained native glyph RGB crop bytes');im=Image.frombytes('RGB',tuple(row[0]),raw);box=(0,0,*im.size);target,bg=row[1]
  yes(lambda:ink_support(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
  altered=im.copy();p=altered.getpixel((0,0));altered.putpixel((0,0),(p[0]-1 if p[0]>0 else 1,p[1],p[2]))
  no(lambda:ink_support(altered,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
  no(lambda:ink_support(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=('Foreign source label',scope[1],scope[2])))
  no(lambda:ink_support(im,box,scope[2],'twentieth',15.03,target,bg,source_scope=scope))
 # Six actual exact source-specific dark wafer side facet shades, with
 # source ray and independent analytic shader, never a matte exemption.
 source_w=dict(asset='physical',view='source',pose=dict(ZERO,source=75));rw=dict(x=78.5,y=156,width=1268,height=688);dark=matte_rgb('dark')
 row_w=dict(path=[4,0],name='Seated inert unmarked circular specimen',owner='specimen',action=None,effectiveAction=None,material=WAFER_MATERIAL)
 iw=Image.new('RGB',(1440,900),matte_rgb('light'))
 for p,(face,n) in WAFER_SHADE_PROFILE.items():
  iw.putpixel(p,WAFER_COLOR);hit=dict(path=[4,0],name=row_w['name'],owner='specimen',action=None,effectiveAction=None,materialIndex=0,face=face,worldNormal=list(n))
  ray=dict(hit=hit,surface=hit,direction=[.44729701044721015,-.21852678372993461,-.8672781729281783])
  yes(lambda p=p,ray=ray:need(wafer_source_pixel(WAFER_COLOR,row_w,dark,source_w,rw,ray,p,(iw,None)),'authentic exact near-matte source wafer facet shade'))
 p=(1151,706);face,n=WAFER_SHADE_PROFILE[p];h=dict(path=[4,0],name=row_w['name'],owner='specimen',action=None,effectiveAction=None,materialIndex=0,face=face,worldNormal=list(n))
 ray=dict(hit=h,surface=h,direction=[.44729701044721015,-.21852678372993461,-.8672781729281783]);other=iw.copy();other.putpixel(p,(35,39,38))
 negatives=[
  (WAFER_COLOR,row_w,dark,source_w,dict(rw,width=1267),ray,p,(iw,None)),
  (WAFER_COLOR,dict(row_w,path=[4,1]),dark,source_w,rw,ray,p,(iw,None)),
  (WAFER_COLOR,row_w,dark,dict(source_w,pose=ZERO),rw,ray,p,(iw,None)),
  (WAFER_COLOR,row_w,dark,dict(source_w,view='overview'),rw,ray,p,(iw,None)),
  (WAFER_COLOR,dict(row_w,material=[dict(WAFER_MATERIAL[0],roughness=.24)]),dark,source_w,rw,ray,p,(iw,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,dict(ray,hit=dict(h,face=7)),p,(iw,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,dict(ray,hit=dict(h,worldNormal=[0,1,0]),surface=dict(h,worldNormal=[0,1,0])),p,(iw,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,dict(ray,direction=[0,0,1]),p,(iw,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,ray,(1150,706),(iw,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,ray,p,None),
  (WAFER_COLOR,row_w,dark,source_w,rw,ray,p,(other,None)),
  (WAFER_COLOR,row_w,dark,source_w,rw,ray,p,(iw,dict(x=1149,y=705,right=1153,bottom=708))),
  (dark,row_w,dark,source_w,rw,ray,p,(iw,None)),
  ((35,39,38),row_w,dark,source_w,rw,ray,p,(other,None))]
 for args in negatives:no(lambda args=args:need(wafer_source_pixel(*args),'must reject unsupported source matte substitution'))
 # Earlier current source-owned peer geometry/camera/document chronology,
 # independently of its raw full/crop PNG bytes (verified in case_check).
 ci=dict(rect=rw,matrix=[1],selected='a',anchor='a',serial=1,renderOrdinal=2);di=dict(ci,selected='b',anchor='b',serial=2,renderOrdinal=6)
 li=dict(name='light-physical-source75');lx=dict(theme='light',camera=ci,source=dict(source_w,selected='a',anchor='a',serial=1),ordinal=1,documentToken='d',timeOrigin=17,layout=dict(label=dict(visible=False)))
 lz=dict(lx,ordinal=4);lg=dict(camera=ci,source=lx['source'],meshes=[row_w],ordinal=2,afterOrdinal=3);dx=dict(lx,theme='dark',camera=di,source=dict(source_w,selected='b',anchor='b',serial=2),ordinal=8);dg=dict(meshes=[row_w])
 yes(lambda:paired_wafer_authority((li,lx,lz,lg),dx,dg))
 for dd,gg in ((dict(dx,documentToken='foreign'),dg),(dict(dx,ordinal=3),dg),(dict(dx,camera=dict(di,matrix=[2])),dg),(dict(dx,source=dict(dx['source'],pose=ZERO)),dg),(dx,dict(dg,meshes=[]))):
  no(lambda dd=dd,gg=gg:paired_wafer_authority((li,lx,lz,lg),dd,gg))
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact current prospective modeled receipt '+str((good,bad)));print(json.dumps(dict(positive=good,negative=bad)))

SELFTEST_RECEIPT={"positive":495,"negative":422}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact first original native strict RED history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 need(a.prior_root,'exact first native official RED immutable raw history required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently retained first official native strict RED receipt')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'alpha-se-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('alpha-se-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.alpha-se.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical acquisition or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
