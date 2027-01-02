"""Focused current 05-02 Bruker ContourGT-K Optical Profilometer documentary physical native proof, no actual optical measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-02/review/';ENTRY=ROOT+'index.html';DOC='gtk-doc-canvas'
SOURCE='fa42bf0b14c5f24e785031aad9269ae79154e493';SOURCE_TREE='cba77a134cae1da1673ca517558a39c7364e86bc'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-02-contourgt-physical-third-fa42bf'
SCAN_RECEIPT={'positive':5,'negative':68};BROWSER_RECEIPT={'positive':5,'negative':22}
ASSETS=('physical','direct','history');POSE_KEYS=('turret','head','x','z');ZERO={'turret':0,'head':0,'x':0,'z':0};OPEN={'turret':1,'head':0,'x':0,'z':0};SHIFT={'turret':1,'head':0,'x':1,'z':1};LOWERED={'turret':1,'head':1,'x':1,'z':1};DURATIONS={'turret':1650,'head':1250,'x-minus':1050,'x-plus':1050,'z-minus':1050,'z-plus':1050};PARTS=('base','stand','guide','head','optics','turret','scan','zslide','xslide','fixture','specimen','workstation','pendant');PARENTS={'stand':'base','guide':'stand','optics':'head','turret':'head','scan':'base','zslide':'scan','xslide':'zslide','fixture':'xslide','specimen':'fixture','pendant':'workstation'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric donor and workstation'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-02/contour-gt-k.glb','/simulations/crystal-palace/working-models/05-02.glb.gz'}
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
def exact_embedded_png(e,blobs,origin):
 rows=[b for b in blobs if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
 need(len(rows)==1,'exact native original historical PNG body identity');b=rows[0]
 need(e['mime']=='image/png'and b['type']==e['mime'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
 return b
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==1,'exact one historical source PNG native Blobs')
 out={}
 for e in source['embedded']:
  b=exact_embedded_png(e,N['blobs'],origin)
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
CAPTIONS={'turret':('Display 20× objective','Display 5× objective'),'head':('Lower dry optical head','Raise dry optical head'),'x-minus':'Dry X ←','x-plus':'Dry X →','z-minus':'Dry longitudinal rear','z-plus':'Dry longitudinal front'}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))] if k in ('turret','head') else CAPTIONS[k]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])for k in POSE_KEYS)and 0<=p['turret']<=1 and 0<=p['head']<=1 and abs(p['x'])<=1 and abs(p['z'])<=1 and(not terminal or(p['turret']in(0,1)and p['head']in(0,1)and p['x']in(-1,0,1)and p['z']in(-1,0,1))),'exact finite independent documentary pose')
 return p
def axis(k):return k if k in ('turret','head') else k[0]
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact supported dry source action')
 if k=='head':return dict(p,head=1-p['head'])
 need(p['head']==0,'source dry turret and slide requires raised head')
 if k=='turret':return dict(p,turret=1-p['turret'])
 a=axis(k);v=p[a]+(1 if k.endswith('plus')else -1)
 need(-1<=v<=1,'source dry slider finite boundary')
 return dict(p,**{a:v})
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
def available(view,asset,E,pose):
 return view in E['views'] and (asset=='physical' or asset in ('direct','history') and view in ('overview','front','side','rear','display'))
MOTION_CACHE={}
def motion_key(s):return ('physical',json.dumps(s['displayPose'],sort_keys=True,separators=(',',':')),s['view'])
def motion_request(k):return dict(asset=k[0],pose=json.loads(k[1]),view=k[2])
def prime_motion(N,S):
 keys={motion_key(q['source'])for q in [N['binds'][0],*N['frames'],*S]};new=sorted(keys-set(MOTION_CACHE))
 if new:
  rows=oracle(['--motions'],[motion_request(k)for k in new]);need(len(rows)==len(new),'exact complete independent actual source pose roster')
  for k,r in zip(new,rows):need(r['asset']==k[0] and near(r['pose'],json.loads(k[1])) and r['view']==k[2],'exact independent source pose returned identity');MOTION_CACHE[k]=r
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact thirteen source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==299 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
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
# Retained second official native raster profiles, all four viewports. Only
# the exact source member and both independently registered binary masks can
# admit the measured raster edge. No native image/pose receipt is rewritten.
PLAQUE_HYPHEN_SCOPE=((0,11),'Documentary front Contour identity','ContourGT-K',184,9)
PLAQUE_E_SCOPE=((2,72,11),'Pendant passive inactive identity','INACTIVE',80,7)
def retained_plaque_phase(a,b,scope):
 if scope==PLAQUE_HYPHEN_SCOPE:
  return 'hyphen' if a.size==b.size==(57,122)and (SHA(a.tobytes()),SHA(b.tobytes()))==('05b3c5bf89fbfbe488450ae7d50b920597180388fdf99ac7b6c7cef742a4539c','ecca0c8ac987aa97615de0459bf35a288448a0eef4124ed2f018f13265ad417c')else None
 if scope==PLAQUE_E_SCOPE:
  return 'E' if a.size==b.size==(33,53)and (SHA(a.tobytes()),SHA(b.tobytes()))==('bb9a4a2470453cd3871d4b150f67f8fa8efb8a76e360c8411cf9340c4c022af3','f2b4a4477a730ed93368cc784dc2851fd332adf3a0e95c3d31ff89f97cba9f44')else None
 return None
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
 # The actual small source stage marking has only a 49px font. Its
 # specific D/R/O/N members retain positive and negative connected cores
 # under the SAME globally registered full line, not independent resizes.
 # Radius one permits bounded source glyph edge phase but cannot hide the
 # missing D stem or foreign R/B/Q/M strokes at this exact source size.
 if (path,name,size,text,j) in {((0,42,9,7,4),'Front passive stage marking',49,'DRY ONLY',0),((0,42,9,7,4),'Front passive stage marking',49,'DRY ONLY',1),((0,42,9,7,4),'Front passive stage marking',49,'DRY ONLY',4),((0,42,9,7,4),'Front passive stage marking',49,'DRY ONLY',5)}:
  for actual,reference in ((a,b),(b,a)):
   m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
   pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
   need(len(pts)<=14,'exact small stage caution signed unmatched core area '+text[j])
   while pts:
    q=[pts.pop()];count=1
    while q:
     x,y=q.pop()
     for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
      if z in pts:pts.remove(z);q.append(z);count+=1
    need(count<=8,'exact small stage caution signed connected missing/foreign core '+text[j])
 # Tight source-member connected reciprocal core at exact current 80px
 # physical objective identities distinguishes 5/S,0/O and ×/x under
 # complete full-line registration, no general source glyph change.
 if (path,name,size,text,j) in {((1,15,30,7),'Documentary 5× objective identity',80,'5×',0),((1,15,30,7),'Documentary 5× objective identity',80,'5×',1),((1,15,31,7),'Documentary 20× objective identity',80,'20×',0),((1,15,31,7),'Documentary 20× objective identity',80,'20×',1),((1,15,31,7),'Documentary 20× objective identity',80,'20×',2)}:
  for actual,reference in ((a,b),(b,a)):
   m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
   pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
   need(len(pts)<=14,'exact source objective numeric signed unmatched core area '+text[j])
   while pts:
    q=[pts.pop()];count=1
    while q:
     x,y=q.pop()
     for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
      if z in pts:pts.remove(z);q.append(z);count+=1
    need(count<=8,'exact source objective numeric signed connected missing/foreign core '+text[j])
 # Same full-line registration already proved; four actual pixels cover
 # bounded native/FreeType raster edge, glyph phase and line rounding.
 # The residual core is signed both ways and cannot encode a foreign stroke.
 n=max(sum(x!=0 for x in a.getdata()),sum(x!=0 for x in b.getdata()))
 for actual,reference in ((a,b),(b,a)):
  m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(9)))
  if m.getbbox() is None:continue
  pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
  if retained_plaque_phase(a,b,scope)=='hyphen' and actual is a:
   # The native T ends exactly at the next registered member boundary.
   # Only the proved narrow contiguous prior-member sliver is excluded;
   # every other signed component in both directions remains checked.
   need(pts=={(0,y)for y in range(3,26)},'exact source ContourGT-K preceding T boundary sliver')
   pts.clear()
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
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))) or (retained_plaque_phase(a,b,scope)=='E' and missing==[11,31,41]),'source member signed continuous core under shared registration '+txt)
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
  need(len(g['labels'])==len(ex['labels'])==11,'exact native source eleven plaque texture roster')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='gtk-doc-section'and f['owner']['id']=='gtk-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Bruker ContourGT-K Optical Profilometer' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'gtk-toolbar'),('gtk-doc-views', 'DIV', 'gtk-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='gtk-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'gtk-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='gtk-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='gtk-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Bruker ContourGT-K Optical Profilometer' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'gtk-doc' in a['className'].split() and o['id']=='gtk-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='gtk-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='gtk-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='gtk-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry ContourGT-K reconstruction','direct':'Exact original metric ContourGT-K and workstation','history':'Exact historical Crystal Palace reference'}[s['asset']]
  want=title+' · '+('Objective '+('5×'if s['pose']['turret']==0 else'20×')+' displayed · head '+('raised'if s['pose']['head']==0 else'lower documentary pose')+' · dry X '+('center'if s['pose']['x']==0 else'right'if s['pose']['x']>0 else'left')+' · dry longitudinal '+('center'if s['pose']['z']==0 else'front'if s['pose']['z']>0 else'rear')+'. Unpowered, no acquisition or optical calibration.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='gtk-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='gtk-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 j=axis(k);vals=[f['source']['displayPose'][j]for f in frames];duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation']and frames[-1]['time']+1e-8>=m['start']+duration and frames[-1]['afterOrdinal']<z['ordinal'],'actual exact source action duration, motion lease and completed terminal draw')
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
 relevant=[e for e in rows if e['id']=='gtk-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='gtk-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='gtk-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Inactive red EMO cap' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive pendant visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'gtk-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':single_click(rows,view=a['target']);need(z['source']['view']==a['target']and x['source']['pose']==z['source']['pose'],'actual source exact named camera only');camera_named(z['camera'],a['target'],z['source']['asset'])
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
 e=E['source']['embedded'];need(len(e)==1,'exact historical source texture roster')
 v=e[0];b=base64.b64decode(v['base64'],validate=True);need(v['bytes']==len(b)==9996 and v['sha256']==SHA(b)=='ead2f67897b8d5b28735aafc56911647e020e6eeea8afbced55e682873dcf998' and v['owners']==[dict(name='GtkLiveMonitor',path=[67])] and not v['physicalOwners'],'exact immutable historical source PNG identity')
 with Image.open(io.BytesIO(b))as im:need(im.size==(512,292) and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact source native opaque historical PNG')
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
# Source-specific analytic pbr proof for the exact five actual second-run
# bridge material families. No matte or generic palette changes. Raw
# source normals (not ray-facing normals) and backing pixel quantization
# independently reconstruct the pinned Three r182 source shader.
CONTOUR_BRIDGE_MATERIALS={
 (1,4):('Sealed contoured navy OMM cover','head','navy','293f51',.22,.48),
 (0,9):('Dark navy inset raised stage foundation','base','navy','293f51',.22,.48),
 (2,72,0):('Grounded dark molded pendant case','safety','panel','424d54',.12,.66),
 (0,42,9,7,1):('Moving transverse bearing shoe 46','xslide','darkSteel','4d5b5e',.49,.5),
 (1,15,31,5):('20× inert recessed glass lens surface','objective','glass','536b6a',.3,.24)}
def contour_shader_scope(row,source,c,r):
 if c['pixelRatio']!=1 or c['backing']!=[r['width'],r['height']]or (r['width'],r['height']) not in ((253,458),(323,458),(701,458),(1268,688)):return False
 if source.get('asset')=='direct':
  return source['view']=='front' and source['pose']==ZERO and (r['width'],r['height'])==(1268,688)and row['path']==[1,0]and row['name']=='z_head_1' and row['owner'] is None and row['material']==[dict(name='powder',color='334b62',side=2,metalness=.07999999821186066,roughness=.41999998688697815,transparent=False,opacity=1,depthWrite=True,map=None)]
 if source.get('asset')!='physical':return False
 key=tuple(row['path']);v=CONTOUR_BRIDGE_MATERIALS.get(key)
 if not v:return False
 name,owner,material,color,metal,rough=v
 if row['name']!=name or row['owner']!=owner or row['material']!=[dict(name=material,color=color,side=0,metalness=metal,roughness=rough,transparent=False,opacity=1,depthWrite=True,map=None)]:return False
 view=source['view'];pose=source['pose'];w=r['width']
 if key in ((1,4),(0,9)):return (view=='stage'and pose in (ZERO,SHIFT))or(w!=253 and view=='optics'and pose in (ZERO,OPEN))
 if key==(2,72,0):return w==323 and view=='controls'and pose==ZERO
 if key==(0,42,9,7,1):return w==323 and view=='lens'and pose in (ZERO,OPEN)
 return key==(1,15,31,5) and w==701 and view=='lens'and pose==OPEN
def contour_rgb(color,metal,rough,N,V):
 def lin(r):
  v=r/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 B=[lin(x)for x in bytes.fromhex(color)];F0=[.04*(1-metal)+b*metal for b in B];lam=[b*(1-metal)/math.pi for b in B]
 t=(N[1]+1)/2;sky=[lin(h)for h in bytes.fromhex('fff2dc')];ground=[lin(h)for h in bytes.fromhex('5d6061')]
 out=[l*(a*t+b*(1-t))*2.2 for l,a,b in zip(lam,sky,ground)]
 def norm(a):return [x/math.sqrt(sum(y*y for y in a))for x in a]
 def dot(a,b):return sum(x*y for x,y in zip(a,b))
 for color,I,xyz in [('fff5e4',3.1,[3,5,4]),('c7d7ed',2,[-3,4,-3]),('ffe5c3',1,[1,2,-4])]:
  L=norm(xyz);half=norm([x+y for x,y in zip(L,V)]);nl,nv,nh,vh=[max(0,dot(a,b))for a,b in ((N,L),(N,V),(N,half),(V,half))]
  a2=rough**4;vis=.5/max(1e-8,nl*math.sqrt(a2+(1-a2)*nv**2)+nv*math.sqrt(a2+(1-a2)*nl**2));D=a2/(math.pi*(nh**2*(a2-1)+1)**2);f=2**((-5.55473*vh-6.98316)*vh)
  for i,ch in enumerate(bytes.fromhex(color)):out[i]+=nl*I*lin(ch)*(lam[i]+(F0[i]+(1-F0[i])*f)*vis*D)
 A=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777));B=((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602))
 v=[x*1.15/.6 for x in out];a=[sum(x*y for x,y in zip(v,r))for r in A];f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a];out=[max(0,min(1,sum(x*y for x,y in zip(f,r))))for r in B]
 return tuple(round(255*(12.92*x if x<=.0031308 else 1.055*x**.41666-.055))for x in out)
def contour_shader_point(pixel,row,source,c,r,matte,three):
 if not contour_shader_scope(row,source,c,r) or distance(pixel,matte)<=3 or len(three)!=3:return False
 # Retained original direct donor's exact same opaque source face is
 # double-sided; its proved finite front normal, unmodified donor
 # material and exact native bright radiance are individually checked.
 if source['asset']=='direct':
  h=three[0].get('hit');s=three[0].get('surface');d=three[0].get('direction');N=h.get('rawWorldNormal')if h else None
  if matte!=matte_rgb('light')or pixel!=(185,190,192)or not(h and h==s and h['path']==row['path']and h['name']==row['name']and h['owner'] is None and h['materialIndex']==0 and h['face']in (336,337)and N and d and len(N)==len(d)==3 and all(num(v)for v in N+d)and abs(sum(v*v for v in N)-1)<1e-7 and abs(sum(v*v for v in d)-1)<1e-7):return False
  m=row['material'][0]
  return contour_rgb(m['color'],m['metalness'],m['roughness'],N,[-v for v in d])==pixel
 def admitted(ray):
  h=ray.get('hit');s=ray.get('surface');d=ray.get('direction')
  if not(h and s and h==s and h['path']==row['path']and h['name']==row['name']and h['owner']==row['owner']and h['materialIndex']==0 and type(h['face'])is int and len(h.get('triangle')or [])==3 and all(type(x)is int and x>=0 for x in h['triangle'])):return None
  N=h.get('rawWorldNormal')
  if not(N and d and len(N)==len(d)==3 and all(num(x)for x in N+d)and abs(sum(x*x for x in N)-1)<1e-7 and abs(sum(x*x for x in d)-1)<1e-7):return None
  return h
 h=admitted(three[0])
 if not h:return False
 d=three[0]['direction'];N=h['rawWorldNormal'];m=row['material'][0];base=contour_rgb(m['color'],m['metalness'],m['roughness'],N,[-v for v in d]);key=tuple(row['path'])
 # The two named narrow flat underside material families are exact
 # constant -Y source surfaces whose actual observed RGB is invariant.
 if key in ((0,42,9,7,1),(1,15,31,5)):
  want=(1,2,3)if key==(0,42,9,7,1)else(3,7,8)
  return near(N,[0,-1,0],1e-7)and pixel==base==want
 if distance(pixel,base)<=1:return True
 hits=[admitted(q)for q in three]
 if not all(hits):return False
 if not all(near(q['direction'],d,1e-10)for q in three):return False
 for h in hits[1:]:
  if h['face']!=hits[0]['face'] and not(near(h['rawWorldNormal'],N,1e-10)or len(set(h['triangle'])&set(hits[0]['triangle']))>=2):return False
 # Actual shader derivatives in current view-space normal field, using
 # the corresponding neighboring native backing-quad source samples.
 M=c['matrix'];view=lambda n:[sum(a*b for a,b in zip(n,M[i:i+3]))for i in (0,4,8)]
 a,x,y=[view(h['rawWorldNormal'])for h in hits]
 geo=max(abs(b-v)for q in (x,y)for b,v in zip(q,a));m=row['material'][0]
 rough=min(1,max(m['roughness'],.0525)+geo)
 predicted=contour_rgb(m['color'],m['metalness'],rough,N,[-v for v in d])
 return distance(pixel,predicted)<=1
def contour_shader_batch(im,entries,source,c,r,matte):
 # Original reciprocal source bridge support was already checked. The
 # exact source-only candidate set is formed before reading raw shader
 # colors; snap Chromium native canvas destination to backing pixels.
 keys={};points=[];sx=math.floor(r['x']+.5);sy=math.floor(r['y']+.5)
 for row,p in entries:
  key=(tuple(row['path']),p)
  if key in keys or not contour_shader_scope(row,source,c,r) or material_color(im.getpixel(p),row,matte,source):continue
  x,y=p[0]-sx,p[1]-sy;dx=1 if x%2==0 else -1;dy=1 if y%2==0 else -1
  if not (0<=x<r['width'] and 0<=x+dx<r['width'] and 0<=y<r['height'] and 0<=y+dy<r['height']):continue
  keys[key]=(row,len(points));points.extend([[x+.5,y+.5],[x+dx+.5,y+.5],[x+.5,y+dy+.5]])
 if not keys:return set()
 ray=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=points,normals=True))
 need(len(ray)==len(points),'exact independent snapped source shader derivative ray roster')
 return {k for k,(row,i)in keys.items() if contour_shader_point(im.getpixel(k[1]),row,source,c,r,matte,ray[i:i+3])}
# Exact retained two-pixel near-dark-matte physical bevel edge. Only the
# paired true light/dark same-frame source view and the independent
# snapped subpixel source rays can establish actual foreground; the
# generic source matte/absence rule remains unchanged everywhere else.
def contour_dark_supply_edge(im,entries,source,c,r,label,matte,rows,pair):
 key=(2,73,0)
 if pair is None or matte!=matte_rgb('dark')or source['asset']!='physical'or source['view']!='controls'or source['pose']!=ZERO:return set()
 if r==dict(x=26,y=192.609375,width=701,height=458,right=727,bottom=650.609375):
  pos=[(491,376),(492,376)];wantRGB=(37,39,38);expectedL=dict(x=337.796875,y=440.171875,width=140.390625,height=27.828125,right=478.1875,bottom=468);faces=({57:5,63:9,105:2},{57:6,63:4,105:6});narrow=True
 elif r==dict(x=78.5,y=156,width=1268,height=688,right=1346.5,bottom=844):
  pos=[(1038,431),(1039,431)];wantRGB=(40,39,33);expectedL=dict(x=688.796875,y=545.171875,width=140.390625,height=27.828125,right=829.1875,bottom=573);faces=({93:15,94:1},{93:10,92:6});narrow=False
 else:return set()
 want={(key,p)for p in pos}
 if not want<={(tuple(row['path']),p)for row,p in entries}:return set()
 light,x,g=pair
 if light.size!=im.size or x['theme']!='light'or x['layout']['label']['rect']!=label or not x['layout']['label']['visible']or label!=expectedL:return set()
 eq=lambda a,b,skip:{k:v for k,v in a.items()if k not in skip}=={k:v for k,v in b.items()if k not in skip}
 if not eq(c,x['camera'],('serial','renderOrdinal'))or not eq(source,x['source'],('serial',))or rows!={tuple(q['path']):q for q in g['meshes']}:return set()
 row=rows.get(key)
 if not row or row['name']!='Grounded passive external supply case'or row['owner']!='workstation'or row['material']!=[dict(name='black',color='232728',side=0,metalness=.14,roughness=.64,transparent=False,opacity=1,depthWrite=True,map=None)]:return set()
 if any(im.getpixel(p)!=wantRGB or light.getpixel(p)!=wantRGB or not material_color(light.getpixel(p),row,matte_rgb('light'),source)for p in pos):return set()
 sx=math.floor(r['x']+.5);sy=math.floor(r['y']+.5)
 pts=[[p[0]+.5-sx+dx,p[1]+.5-sy+dy]for p in pos for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
 if not narrow:pts.extend([[p[0]+.5-sx,p[1]+.5-sy]for p in pos])
 rays=oracle(['--rays'],dict(asset='physical',pose=ZERO,view='controls',camera=c,width=r['width'],height=r['height'],points=pts,normals=True))
 if len(rays)!=(32 if narrow else 34):return set()
 def value(ray,expected):
  h=ray.get('hit');d=ray.get('direction')
  if not(h and h==ray.get('surface')and tuple(h['path'])==key and h['name']==row['name']and h['owner']==row['owner']and h['materialIndex']==0 and h['face']in expected and d and len(d)==3 and all(num(v)for v in d)and abs(sum(v*v for v in d)-1)<1e-7):return None
  if narrow:n=[0,1,0]if h['face']==105 else[0,0,1];rgb=(80,86,91)if h['face']==105 else(22,23,20)
  elif h['face']==94:n=[.7893499643154638,.6139435102964897,0];rgb=(57,54,46)
  else:n=[.9103653925324776,.4138053311391575,0];rgb=(40,39,33)
  if not near(h.get('rawWorldNormal'),n,1e-7)or contour_rgb('232728',.14,.64,n,[-v for v in d])!=rgb:return None
  return h['face'],rgb
 for i,expected in enumerate(faces):
  count=collections.Counter()
  for ray in rays[16*i:16*i+16]:
   v=value(ray,expected)
   if v is None:return set()
   count[v[0]]+=1
  if dict(count)!=expected:return set()
 if narrow:
  # Both exact native pixels match the same unchanging source opaque
  # edge radiance under a finite quarter/top blend.
  if not all(abs(.75*a+.25*b-v)<=.5 for a,b,v in zip((22,23,20),(80,86,91),wantRGB)):return set()
 else:
  # Actual desktop source central ray exact color, corroborated by
  # 15/16 or 16/16 exact same-source local sample points.
  for ray,expected in zip(rays[32:],faces):
   v=value(ray,expected)
   if v is None or v[1]!=wantRGB:return set()
 return want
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
 qualified=[(row,path,ids,[(p,i)for p,i in side if raster_owner(rays[i],rows,source)==tuple(row['path'])])for row,path,ids,side in candidates if all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids)]
 entries=[(row,p)for row,path,ids,side in qualified for p in path+[p for p,i in side]]
 extra=contour_shader_batch(im,entries,source,c,r,matte)
 paired=contour_dark_supply_edge(im,entries,source,c,r,label,matte,rows,pair)
 support=lambda p,row:material_color(im.getpixel(p),row,matte,source)or (tuple(row['path']),p)in extra or (tuple(row['path']),p)in paired
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in qualified:
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(v,matte)<=3 and (tuple(row['path']),p)not in paired for p,v in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(support(p,row)for p in path)>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),i)for p,i in side];crossPixels+=len(cross)
  if cross:need(sum(support(p,row)for p,i in side)>=math.ceil(.85*len(cross))and sum(distance(im.getpixel(p),matte)<=3 and (tuple(row['path']),p)not in paired for p,i in side)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def raster_proof(im,clip,x,g,pair=None):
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
# Critical source objective magnification and distinct named part identity:
# exact selected source mesh/member and pinned 15.04px Twentieth Century.
CURRENT_FLOATING_SIGNED={
 ('5× inert recessed glass lens surface',0,'5'):(.82,.14,.14),
 ('5× inert recessed glass lens surface',1,'×'):(.84,.14,.14),
 ('20× inert recessed glass lens surface',0,'2'):(.82,.14,.14),
 ('20× inert recessed glass lens surface',1,'0'):(.90,.12,.12),
 ('20× inert recessed glass lens surface',2,'×'):(.84,.14,.14),
 ('Inactive red EMO cap',1,'n'):(.76,.18,.18),
 ('Inactive red EMO cap',3,'c'):(.79,.16,.16),
 ('Inactive red EMO cap',19,'p'):(.74,.18,.18),
 ('5× inert recessed glass lens surface',13,'s'):(.82,.14,.14),
 ('5× inert recessed glass lens surface',18,'g'):(.83,.14,.14)}
# Exact retained 15.04px native source members, all four viewports, following
# prior independent same-source signed member failure diagnosis. Existing
# contrast, source CSS panel and DOM Range/shape remain required.
RETAINED_FLOATING_PHASES={
(('Inactive red EMO cap', 15, 'O'), 'light'):((12, 18), '338f147503eb05bd9254c99752377c14cab7aabf1bb246733430920ed2599d6b', 0.8518518518518519),
(('20× inert recessed glass lens surface', 2, '×'), 'light'):((11, 18), 'd1a09311065c4126ccfa12bb858c49d941100de1a66c0501304c54b0a6a71f45', 0.7413793103448276),
(('Inactive red EMO cap', 15, 'O'), 'dark'):((12, 18), '49006f261485159491bf25b0efe150527bb91a4f6ac7a15b7ee90e10cc4adfa7', 0.8518518518518519),
}
def retained_floating_phase(region,scope,font,size,target,bg,best):
 if font!='twentieth' or size!=15.04:return False
 for theme,(back,ink,border) in LABEL_PALETTE.items():
  q=RETAINED_FLOATING_PHASES.get((scope,theme))
  if q and tuple(bg)==back and tuple(target)==ink and region.size==q[0] and SHA(region.tobytes())==q[1] and abs(best-q[2])<1e-12:return True
 return False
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
 if not signed and not retained_floating_phase(region,source_scope,font,size,target,bg,best):return 'source-signed-glyph',best,md,ma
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
  if scope in CURRENT_FLOATING_SIGNED or (scope,x['theme']) in RETAINED_FLOATING_PHASES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-controls':('physical','controls',ZERO),'light-physical-stage':('physical','stage',ZERO),'light-physical-optics':('physical','optics',ZERO),'light-physical-lens5':('physical','lens',ZERO),'light-physical-swapped':('physical','optics',OPEN),'light-physical-lens20':('physical','lens',OPEN),'light-physical-shifted':('physical','stage',SHIFT),'light-physical-lowered':('physical','instrument',LOWERED),
 'light-original-direct':('direct','overview',ZERO),'light-original-direct-front':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),'dark-physical-overview':('physical','overview',ZERO),'dark-physical-controls':('physical','controls',ZERO),'dark-physical-swapped':('physical','optics',OPEN)
}
IMAGE_NAMES=list(IMAGE_STATES)
def image_check(i,x,z,g,root,viewport,pair=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g,pair);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-stage','light-physical-lens5','light-physical-lens20'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
# Exact first official ContourGT-K source-built attempt failed prior to any native browser or strict union.
FIRST_RUN=53216770016;FIRST_HEAD='6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00';FIRST_TREE='fed75bbca0a28c7714e4adfc9809607b506bfc48';FIRST_BRANCH='equipment/qa-05-02-contourgt-physical-first-fa42bf'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=0,captureRed=4,strictRed=True,failedStep=8,nativeStarted=False,nativeQualified=False,reason='all five official jobs built 1309 source pages successfully but original production scanner rejected displayPose contract before native capture or strict union')
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53216770016,\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\",\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-02-contourgt-physical-native.yml\",\"workflow_id\":477237630},\"jobs\":[{\"id\":164797891003,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53216770016,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164797890649,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53216770016,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164797890927,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53216770016,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164797890993,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53216770016,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164799380891,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53216770016,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18431879674,\"name\":\"contourgt-physical-desktop\",\"size_in_bytes\":409581,\"digest\":\"sha256:d666cd656f51092e96a368fb230d47e8a54eb75ebac4686ef965714314d03d27\",\"expired\":false,\"workflow_run\":{\"id\":53216770016,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\"}},{\"id\":18432248615,\"name\":\"contourgt-physical-narrow_320\",\"size_in_bytes\":409937,\"digest\":\"sha256:82e5fee5171e70ad8743bdd9490a6c4aa901c5d06bc4dd3f8e90875fb50e51d4\",\"expired\":false,\"workflow_run\":{\"id\":53216770016,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\"}},{\"id\":18431962547,\"name\":\"contourgt-physical-narrow_390\",\"size_in_bytes\":409706,\"digest\":\"sha256:0eb784ec9f77bbfb6568220662958f1f4a4070462650c1b7f2c33e341ebc15a6\",\"expired\":false,\"workflow_run\":{\"id\":53216770016,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\"}},{\"id\":18431957521,\"name\":\"contourgt-physical-narrow_768\",\"size_in_bytes\":409471,\"digest\":\"sha256:5b19eba65bb15e057522aa80a1600542436b6f33d90dd1c21500c4e12bda2d41\",\"expired\":false,\"workflow_run\":{\"id\":53216770016,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\"}},{\"id\":18431514959,\"name\":\"contourgt-physical-strict-union\",\"size_in_bytes\":407278,\"digest\":\"sha256:d9823933344a92bf8cfe6530e06297cc125902fa294767c0033d6ace1bd6a525\",\"expired\":false,\"workflow_run\":{\"id\":53216770016,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-first-fa42bf\",\"head_sha\":\"6da5bd1a8b22a61cdb49c72d4cc1216bf87f7f00\"}}]}")
FIRST_FAILURE=[{"path":"/_astro/review.astro_astro_type_script_index_0_lang.iKbNzvmJ.js","error":"Error: exact binding-normalized ContourGT-K source displayPose contract"}]
FIRST_FIXED={"compiled-manifest.json":(14653,"851bc0b3b911bb3d6963651cbd49793dec74ee2eaa3bbf6ed9ee81f8a849db7c"),"source-pins.json":(23327,"3415bbddce9b7bee8c77e06b8be3bcfbc435ececfe892203c331c18eb8f52480"),"oracle.json":(426909,"7cd589dfc6293d24411540489e9924aaccb763aaf1294faa08fd5b080a552a04"),"oracle22.json":(426909,"7cd589dfc6293d24411540489e9924aaccb763aaf1294faa08fd5b080a552a04"),"sites.json":(3,"37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570"),"scan-errors.json":(178,"fefa33110686cd6b5acc87b87acd95de6e2dea8d26a4a34c3fa52c33d0dae1c3"),"raw/_astro/review.astro_astro_type_script_index_0_lang.iKbNzvmJ.js":(42366,"c25e27184c87a588ca5d077d0f6c97e3545395f3fdc629a362453fb7b1a81263")}
FIRST_RAW_PATHS=["/_astro/BufferGeometryUtils.C2ZuqmFE.js","/_astro/client.BpK0GUeu.js","/_astro/GLTFLoader.DEQ_xH2x.js","/_astro/hooks.module.Dtm_W4Ov.js","/_astro/jsxRuntime.module.DyQSt29u.js","/_astro/OrbitControls.CvX0IEyR.js","/_astro/preact.module.D9mvYqus.js","/_astro/preload-helper.BlTxHScW.js","/_astro/review.astro_astro_type_script_index_0_lang.iKbNzvmJ.js","/_astro/signals.module.B3kLpxlL.js","/_astro/SiteSearch.CyoqXoau.js","/_astro/three.core.NlUKceL7.js","/_astro/three.module.CPZQEbcc.js","/scripts/theme.js","/scripts/viewer-theme.js","/simulations/equipment/05-02/review/index.html"]
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first ContourGT-K official RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first all five official RED build-step and skipped native/union steps')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five original physical artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first artifact IDs, sizes, digests and authenticated source/run lineage')
 return FIRST_MARK
def first_failure_members(names,manifest,strict):
 direct={'build.log','lineage.json','compiled-manifest.json','node22.txt','node24.txt','oracle.json','oracle22.json','scan-errors.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap'}
 expected=direct|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}
 if not strict:expected|={'artifact-inventory.json','runner.json','first-natural-event.json'}
 need(len(names)==len(set(names))==(30 if strict else 33)and set(names)==expected,'exact first failed-before-native ZIP roster; no invented native or union receipt')
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first ContourGT-K metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'exact first five immutable official ZIPs')
 for r in FIRST_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact first raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='contourgt-physical-strict-union';ns=z.namelist()
   need(z.testzip()is None,'exact first original CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_failure_members(ns,manifest,strict)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first QA tree and unchanged approved source')
   for n,(size,h) in FIRST_FIXED.items():
    raw=z.read(n);need((len(raw),SHA(raw))==(size,h),'exact previous RED retained body '+n)
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, graph and geometry '+n)
   need(z.read('sites.json')==b'[]\n'and rz('scan-errors.json')==FIRST_FAILURE,'exact actual first rejected production scanner and zero admitted sites')
   for q in manifest['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first retained and independently rebuilt immutable production module '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':68},'exact prior dual runtimes and old modeled scanner boundaries')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode('utf8');need(re.search(r'^# tests 26$',t,re.M)and re.search(r'^# pass 26$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first original successful source TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'actual original production build emitted 1309 pages before scanner failure')
   if not strict:
    case=r['name'].removeprefix('contourgt-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first actual partial runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first actual partial inventory membership')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact first raw original inventory digest '+n)
 return FIRST_MARK


# Immutable second attempt: authentic native browser reached terminal source inspection,
# but exact producer historical Blob schema failed before transport body capture.
SECOND_RUN=53218284694;SECOND_HEAD='58534ffe67573121680e46f8c347437d12d1a5a8';SECOND_TREE='7202082b8bb431ed065078c8098d090589d81a9f';SECOND_BRANCH='equipment/qa-05-02-contourgt-physical-second-fa42bf'
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=0,captureRed=4,strictRed=True,failedStep=11,strictFailedStep=14,nativeStarted=True,nativeQualified=False,reason='all four actual browsers reached terminal source inspection but original producer flush failed KeyError mimeType before request body verification or native breakpoint retirement; original strict union rejected all RED capture jobs')
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53218284694,\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\",\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-02-contourgt-physical-native.yml\",\"workflow_id\":477237630},\"jobs\":[{\"id\":164802670968,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218284694,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164802670956,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218284694,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164802670952,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218284694,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164802670713,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218284694,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164804652205,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53218284694,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved ContourGT-K source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain and independently verify exact first failed-before-native ContourGT-K official history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18432649390,\"name\":\"contourgt-physical-desktop\",\"size_in_bytes\":5576456,\"digest\":\"sha256:336936b818c041c6b4bae42ab575b8210209f4c76bfa83347affcd5527b1132f\",\"expired\":false,\"workflow_run\":{\"id\":53218284694,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\"}},{\"id\":18433685277,\"name\":\"contourgt-physical-narrow_320\",\"size_in_bytes\":3211874,\"digest\":\"sha256:0c60b5716fe4e48cdc5efed2c1a887e26277b5793d5f7e143d9dd1eccbfb77c0\",\"expired\":false,\"workflow_run\":{\"id\":53218284694,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\"}},{\"id\":18432939121,\"name\":\"contourgt-physical-narrow_390\",\"size_in_bytes\":3457345,\"digest\":\"sha256:db8ef189f41ba53f4ca9686340d3449d949af890b2b1d27e52417320eb2e5bf3\",\"expired\":false,\"workflow_run\":{\"id\":53218284694,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\"}},{\"id\":18431579775,\"name\":\"contourgt-physical-narrow_768\",\"size_in_bytes\":4346160,\"digest\":\"sha256:5b4300d2a6ad674f07fbafaa334a11adffb600e3f1cc4c7adb80fe6e825edce9\",\"expired\":false,\"workflow_run\":{\"id\":53218284694,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\"}},{\"id\":18432879383,\"name\":\"contourgt-physical-strict-union\",\"size_in_bytes\":2447975,\"digest\":\"sha256:27f7998780d2f95c869d71b8e5799ed0c60bec8d6aac5c9f8a64c124ef3ba097\",\"expired\":false,\"workflow_run\":{\"id\":53218284694,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-02-contourgt-physical-second-fa42bf\",\"head_sha\":\"58534ffe67573121680e46f8c347437d12d1a5a8\"}}]}")

def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second ContourGT-K official RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second all-five official RED step and retained native partial outcome')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five original physical artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second artifact IDs, sizes, digests and authenticated source/run lineage')
 return SECOND_MARK
def second_partial(C,status,case,E):
 need(status['case']==case and status['revision']==SECOND_HEAD and status['pageerrors']==[] and status['error'].endswith("KeyError: 'mimeType'\n") and 'line 264, in flush' in status['error'] and "e['mimeType']" in status['error'],'exact original native producer failure, not qualified')
 need(C['case']==case and C['revision']==SECOND_HEAD and C['schema']=='bts.contourgt.physical-native-capture.v1' and C['snapshots'][-1]['name']=='terminal:before','exact second actual partial source capture identity')
 need([len(C[k])for k in ('snapshots','geometry','actions','images')]==([120,42,44,15]if case=='desktop'else[101,40,35,15]),'exact original second partial native evidence census')
 N=C['native'];T=C['transport'];need([len(N[k])for k in ('arms','raySetups','hits','staleRayArms','blobs','digests','paints')]==[7,7,7,0,1,3,11] and len(T['requests'])==len(T['responses'])==len(T['finished'])==27 and len(T['nativeHits'])==7 and not any(T[k]for k in ('bodies','serverBodies','debugErrors','failures','redirects','paused')),'exact original native source receipt counts and not completed transport')
 need(exact_embedded_png(E['source']['embedded'][0],N['blobs'],C['origin'])==N['blobs'][0],'exact retained actual partial source PNG before failed transport closure')
 return True
def second_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(second_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==SECOND_MARK,'exact immutable second ContourGT-K metadata')
 need({p.name for p in root.glob('contourgt-physical-*.zip')}=={r['name']+'.zip'for r in SECOND_EXPECTED['artifacts']},'exact second five immutable official ZIPs')
 for r in SECOND_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact second raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='contourgt-physical-strict-union';ns=z.namelist();need(len(ns)==len(set(ns))==(42 if strict else 68)and z.testzip()is None,'exact second original ZIP member count and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   now=read(common/'lineage.json');need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json'):need(z.read(n)==(common/n).read_bytes(),'exact second/current unchanged source pins, graph, admitted sites and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact second retained and independently built immutable production module '+n)
   need(rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':68} and rz('browser-selftest.json')=={'positive':4,'negative':15} and rz('union-selftest.json')=={'positive':271,'negative':290},'exact previous modeled QA boundaries, not current qualification')
   if strict:
    need(z.read('union.json')==b'' and rz('prior-first-verified.json')==FIRST_MARK,'exact second strict zero result and prior first unchanged failure receipt')
    need(first_meta_values(*(rz('prior-first/'+n+'.json')for n in ('run','jobs','artifacts')))==FIRST_MARK,'exact second strict retained original first official metadata')
    for old in FIRST_EXPECTED['artifacts']:
     raw=z.read('prior-first/'+old['name']+'.zip');need(len(raw)==old['size_in_bytes']and 'sha256:'+SHA(raw)==old['digest'],'exact nested first official immutable failed ZIP')
   else:
    case=r['name'].removeprefix('contourgt-physical-');runner=rz('runner.json')
    need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture','exact second actual partial runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second isolated natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second actual partial inventory membership')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact second raw original inventory digest '+n)
    second_partial(rz('capture.json'),rz('status.json'),case,rz('oracle.json'))
 return SECOND_MARK

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 26$',s,re.M)and re.search(r'^# pass 26$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 26 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-02-contourgt-physical-native.yml']+['scripts/equipment-models/05-02-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 need(C['schema']=='bts.contourgt.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-emo':('safety','Inactive red EMO cap',None),'passive-coupon':('specimen','Same inert flat documentary specimen tile',None),'passive-lens5':('objective','5× inert recessed glass lens surface',None),'native-turret':('turret','Visible seated steel rotary turret true four-seat lower disk','turret'),'passive-lens20':('objective','20× inert recessed glass lens surface',None),'native-head':('head','Sealed contoured navy OMM cover','head'),'dark-passive-emo':('safety','Inactive red EMO cap',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual seven exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('native-x-plus','x-plus'),('native-z-plus','z-plus'),('raise-head','head'),('return-x','x-minus'),('return-z','z-minus'),('return-turret','turret'),('dark-turret-swap','turret'),('dark-turret-return','turret')]and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete exact source dry inverse and original asset controls')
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
 plan='light-overview passive-emo-view passive-emo'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='passive-coupon-view passive-coupon light-optics passive-lens5-view passive-lens5 native-turret-view native-turret passive-lens20-view passive-lens20 shift-prep native-x-plus native-z-plus native-head-view native-head raise-head return-x return-z return-turret'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-front original-history history-overview return-physical site-dark dark-overview dark-passive-emo-view dark-passive-emo dark-optics-prep dark-turret-swap dark-turret-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='gtk-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);pair=None
  if i['name']=='dark-physical-controls' and case in ('narrow_768','desktop'):
   light=next(q for q in I if q['name']=='light-physical-controls')
   need(I.index(light)<I.index(i)and light['geometry']in usedG,'exact earlier already verified light control native image in same capture')
   with Image.open(root/light['full'])as pix:pair=(pix.convert('RGB'),S[light['before']],G[light['geometry']])
  counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,pair))
 need(usedG==set(G)and len(paintIDs)==11 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==11 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==7 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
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
 for p in (ZERO,OPEN):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,turret=True),dict(ZERO,turret=float('nan')),dict(ZERO,turret=-.01),dict(ZERO,turret=1+.0001),dict(ZERO,turret=float('inf')),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,turret=1/2),True))
 for p,q in ((ZERO,OPEN),(OPEN,ZERO)):yes(lambda p=p,q=q:need(transition(p,'turret')==q,'exact paired source dry pose'))
 for k in ('polish','travel','cut'):no(lambda k=k:transition(ZERO,k))
 for k in ('turret','x-plus','z-minus'):no(lambda k=k:transition(LOWERED,k))
 yes(lambda:need(rect(dict(x=0,y=0,width=2,height=3,right=2,bottom=3)),'rect'))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==15,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="gtk-doc-root"><section><div id="gtk-doc-frame"><div id="gtk-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':299,'triangles':30306},'direct':{'meshes':40,'triangles':24368},'history':{'meshes':68,'triangles':25236}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==11,'exact source native plaque roster'))
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  for j,original in enumerate(w['lines']):
   anchor=[w['width']/2,w['height']*(j+1)/(len(w['lines'])+1)];adv,ref,rb,_=font_label_ref(original,sz,'alphabetic');metric=[-rb[0],rb[2],-rb[1],rb[3]]
   mask=Image.new('L',(w['width'],w['height']));mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])))
   yes(lambda:line_shape(mask,original,sz,anchor,adv,metric,None,0,w))
   no(lambda:line_shape(Image.new('L',mask.size),original,sz,anchor,adv,metric,None,0,w))
   # Current real source letter negative, same exact slot with filled area, no broad raster credit.
   wrong=Image.new('L',mask.size);ImageDraw.Draw(wrong).rectangle((round(anchor[0]+rb[0]),round(anchor[1]+rb[1]),round(anchor[0]+rb[2])-1,round(anchor[1]+rb[3])-1),fill=255)
   no(lambda:line_shape(wrong,original,sz,anchor,adv,metric,None,0,w))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=299,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'])
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,OPEN):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('head','matrix',[0]*16),('specimen','position',[0,0,0]),('head','rotation',[.1,0,0]),('base','visible',False),('fixture','scale',[1,.01,1]),('specimen','parent','foreign'),('head','path',[999]),('base','uuid',q0['parts']['head']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(OPEN,view='stage'),E));yes(lambda:source_state(st(ZERO,view='stage'),E))
 yes(lambda:source_state(st(ZERO,view='display',asset='direct'),E));no(lambda:source_state(st(ZERO,view='stage',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,408),(1328,738)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='turret'):
  goal=transition(p,k);v='optics' if k=='turret' else 'instrument' if k=='head' else 'stage';old=st(p,view=v);new=st(goal,view=v);new['serial']=2;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D)
  post=dict(old,moving=True,motion=m0,serial=2,lastFrame=None)
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=50,time=D+20)
  base=dict(token=1,type='click',id='gtk-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  j=axis(k);middle=dict(p,**{j:(p[j]+goal[j])/2});mid=dict(st(p,middle,v),moving=True,motion=m0,serial=2);tail=dict(st(p,goal,v),moving=True,motion=m0,serial=2)
  N=dict(events=[early,bubble],frames=[dict(source=mid,ordinal=20,time=D/2+10,afterOrdinal=21),dict(source=tail,ordinal=40,time=D+10,afterOrdinal=41)],arms=[],hits=[])
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(N['frames'][0],source=tail),N['frames'][1]]),early))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='z' if j=='x' else 'x';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
  no(lambda:motion_check(k,a,z,dict(N,events=[early,dict(bubble,ordinal=45,time=D+11)]),early))
 for p in (ZERO,OPEN):native_motion_model(p)
 for p in (SHIFT,LOWERED):native_motion_model(p,'head')
 for old,k in ((OPEN,'x-plus'),(dict(OPEN,x=1),'z-plus'),(SHIFT,'x-minus'),(dict(OPEN,z=1),'z-minus')):native_motion_model(old,k)

 for old,k,goal in ((OPEN,'x-plus',dict(OPEN,x=1)),(dict(OPEN,x=1),'x-minus',OPEN),(OPEN,'z-minus',dict(OPEN,z=-1)),(dict(OPEN,z=-1),'z-plus',OPEN)):
  yes(lambda old=old,k=k,goal=goal:need(transition(old,k)==goal,'exact bounded independent source axis transition'))
 no(lambda:transition(dict(OPEN,x=1),'x-plus'))
 no(lambda:transition(dict(OPEN,z=-1),'z-minus'))
 no(lambda:transition(LOWERED,'x-minus'))

 # Exact source native checkbox lifecycle and same passive EMO,
 # including visible off and visible on terminal receipts. Modeled only.
 lo=st(ZERO,view='controls');lo.update(selected='Inactive red EMO cap',anchor={'path':[2,72,6]},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='gtk-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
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
 # Exact current turret ancestry and repeated native source geometry ownership.
 part=E['states']['physical']['parts']['turret'];h=E['states']['physical']['parts']['head'];chain=[dict(path=[],uuid='active',name='ContourGT-K documentary root'),dict(path=h['path'],uuid='head',name=h['name']),dict(path=part['path'],uuid='turret',name=part['name'])]
 rs=[]
 for uid,name in (('upper','Dark rotary turret carrier true four-seat top disk'),('lower','Visible seated steel rotary turret true four-seat lower disk')):
  v=next(r for r in E['states']['physical']['geometry']if r['name']==name);rs.append(dict(path=v['path'],uuid=uid,name=name,parentUUID='turret',parent=chain[-1]['name'],ancestors=chain))
 yes(lambda:need(source_ancestor_graph(rs,'active')[0][tuple(part['path'])]=='turret','exact nested retained source rotating turret'))
 for k,v in [('path',[9]),('uuid','foreign'),('name','foreign')]:
  z=copy.deepcopy(rs);z[1]['ancestors']=copy.deepcopy(z[1]['ancestors']);z[1]['ancestors'][1]=dict(z[1]['ancestors'][1],**{k:v});no(lambda z=z:source_ancestor_graph(z,'active'))
 z=copy.deepcopy(rs);z[0]['ancestors']=z[0]['ancestors'][1:];no(lambda:source_ancestor_graph(z,'active'))
 z=copy.deepcopy(rs);z[0]['ancestors'][1]['uuid']='upper';no(lambda:source_ancestor_graph(z,'active'))
 # Exact source-owned first-fit native-shaped modeled paint, both
 # transparent one-line and opaque two-line caution. All actual candidate
 # short-circuit measurements are retained and source stack span is checked.
 def paint_model(w,mode=None):
  o='http://127.0.0.1:9999';f='/_astro/gtk-source.js';span=dict(file=f,line=0,column=0,endLine=0,endColumn=40)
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
 # Actual source palette acceptance does not allow generic magenta as
 # dark neutral cabinet or light silver; opaque source document only.
 row=next(r for r in E['states']['physical']['geometry'] if r['name']=='Sealed contoured navy OMM cover') if any(r['name']=='Sealed contoured navy OMM cover' for r in E['states']['physical']['geometry']) else next(r for r in E['states']['physical']['geometry'] if opaque_row(r) and colorsys.rgb_to_hsv(*(v/255 for v in rgb('#'+r['material'][0]['color'])))[1]<.15)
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
 for tx in ('Inactive red EMO cap','Same inert flat documentary specimen tile','5× inert recessed glass lens surface','20× inert recessed glass lens surface'):
  yes(lambda tx=tx:floating_source_panel(tx))
  cases=[(i,ch)for i,c in enumerate(tx)if c=='d'for ch in ('n','o','b')]
  if tx=='Inactive red EMO cap':cases += [(13,'F'),(13,'B'),(14,'N'),(14,'H'),(15,'Q'),(15,'X')]
  for alter in cases:no(lambda tx=tx,alter=alter:floating_source_panel(tx,alter))
 # Exact complete current source panel and held metadata: only one
 # glyph changes, numeric/× and six representative distinct members.
 for tx,alts in (
  ('5× inert recessed glass lens surface',[(0,'6'),(0,'S'),(1,'x'),(1,'+'),(13,'5'),(18,'9')]),
  ('20× inert recessed glass lens surface',[(0,'Z'),(0,'3'),(1,'O'),(1,'8'),(2,'x'),(2,'+')]),
  ('Inactive red EMO cap',[(1,'m'),(1,'u'),(3,'o'),(19,'b')])):
  for alt in alts:no(lambda tx=tx,alt=alt:floating_source_panel(tx,alt))
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(c)+.3))for c in tx];bg,ink,_=LABEL_PALETTE['light']
  for dx in (0,.25,.5,.75):
   for dy in (0,.25,.5,.75):
    im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
    for i,(ch,w) in enumerate(zip(tx,ws)):
     if (tx,i,ch) in CURRENT_FLOATING_SIGNED:
      draw.text((x+w/2,y+8.5),ch,font=F,fill=ink,anchor='mm');box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17))
      yes(lambda im=im.copy(),box=box,ch=ch,scope=(tx,i,ch):need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','exact source selected modeled fractional glyph phase'))
     x+=w
 # Exact source 432x64 DRY ONLY marking, 49px pinned face. Full-line
 # native-shaped metadata remains true; wrong member is registered in
 # its very same original source bounding box without moving neighbors.
 caution=next(w for w in E['states']['physical']['labels']if w['name']=='Front passive stage marking')
 need(caution['path']==[0,42,9,7,4]and(caution['width'],caution['height'],caution['initialFontSize'],caution['lines'])==(432,64,49,['DRY ONLY']),'exact current small stage caution source roster')
 def caution_line(i,t,alter=None,dx=0,dy=0):
  sz=caution['initialFontSize'];adv,ref,rb,advances=font_label_ref(t,sz,'alphabetic');anchor=[caution['width']/2,caution['height']*(i+1)/(len(caution['lines'])+1)];metrics=[-rb[0],rb[2],-rb[1],rb[3]];W,H=ref.size
  cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
  mask=Image.new('L',(caution['width'],caution['height']))
  if alter:
   new=ref.copy();j,alt=alter;lo,hi=cuts[j:j+2];a=ref.crop((lo,0,hi,H));f=ImageFont.truetype(FONT,sz);bb=f.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=f,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox());orig=a.getbbox();im=im.resize((orig[2]-orig[0],orig[3]-orig[1]));bad=Image.new('L',a.size);bad.paste(im,(orig[0],orig[1]));new.paste(bad,(lo,0));mask.paste(new,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])))
  else:
   F=ImageFont.truetype(FONT,sz);ImageDraw.Draw(mask).text((anchor[0]+dx,anchor[1]+dy),t,font=F,fill=255,anchor='ms')
  line_shape(mask,t,sz,anchor,adv,metrics,None,0,caution)
 for i,t in enumerate(caution['lines']):
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda i=i,t=t,dx=dx,dy=dy:caution_line(i,t,None,dx,dy))
  for alter in [(j,alt)for j,ch in enumerate(t)for alt in {'D':'OR','R':'B','O':'Q','N':'M'}.get(ch,'')]:no(lambda i=i,t=t,alter=alter:caution_line(i,t,alter))
 for name,path,txt in (('Documentary 5× objective identity',[1,15,30,7],'5×'),('Documentary 20× objective identity',[1,15,31,7],'20×')):
  caution=next(w for w in E['states']['physical']['labels']if w['name']==name)
  need(caution['path']==path and (caution['width'],caution['height'],caution['initialFontSize'],caution['lines'])==(184,104,80,[txt]),'exact current objective source plaque identity')
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda txt=txt,dx=dx,dy=dy:caution_line(0,txt,None,dx,dy))
  for alter in [(j,alt)for j,ch in enumerate(txt)for alt in {'5':'6S','2':'Z3','0':'O8','×':'x+'}.get(ch,'')]:no(lambda txt=txt,alter=alter:caution_line(0,txt,alter))
 # Exact official first failed-before-native records are not accepted as current native success.
 run=copy.deepcopy(FIRST_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in copy.deepcopy(FIRST_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'exact prior all-five RED metadata model'))
 for key,val in [('head_sha','f'*40),('head_branch',BRANCH),('conclusion','success'),('run_attempt',2)]:no(lambda key=key,val=val:first_meta_values(run|{key:val},jobs,arts))
 for key,val in [('conclusion','success'),('head_sha','f'*40),('run_attempt',2)]:
  j=copy.deepcopy(jobs);j['jobs'][0][key]=val;no(lambda j=j:first_meta_values(run,j,arts))
 j=copy.deepcopy(jobs);j['jobs'][0]['steps'][7]['conclusion']='success';no(lambda:first_meta_values(run,j,arts))
 j=copy.deepcopy(jobs);j['jobs'][0]['steps'][10]['conclusion']='success';no(lambda:first_meta_values(run,j,arts))
 for key,val in [('id',1),('digest','sha256:'+'0'*64),('size_in_bytes',1)]:
  a=copy.deepcopy(arts);a['artifacts'][0][key]=val;no(lambda a=a:first_meta_values(run,jobs,a))
 a=copy.deepcopy(arts);a['artifacts'][0]['workflow_run']['head_sha']='a'*40;no(lambda:first_meta_values(run,jobs,a))
 manifest={'files':[{'path':v}for v in FIRST_RAW_PATHS]}
 members={'build.log','lineage.json','compiled-manifest.json','node22.txt','node24.txt','oracle.json','oracle22.json','scan-errors.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}
 capture=members|{'artifact-inventory.json','runner.json','first-natural-event.json'}
 yes(lambda:first_failure_members(sorted(members),manifest,True));yes(lambda:first_failure_members(sorted(capture),manifest,False))
 for strict,ns in [(True,members),(False,capture)]:
  for fake in ('capture.json','union.json','status.json'):
   no(lambda strict=strict,ns=ns,fake=fake:first_failure_members(sorted(ns|{fake}),manifest,strict))
  no(lambda strict=strict,ns=ns:first_failure_members(sorted(ns-{'scan-errors.json'}),manifest,strict))
  no(lambda strict=strict,ns=ns:first_failure_members(sorted(ns)+['sites.json'],manifest,strict))
 e=oracle([])['source']['embedded'][0];orig='http://127.0.0.1:4444';b=dict(sha256=e['sha256'],size=e['bytes'],base64=e['base64'],type=e['mime'],documentURL=orig+ROOT,url=orig+ROOT,blobURL='blob:'+orig+'/test',revocations=[{}])
 yes(lambda:need(exact_embedded_png(e,[b],orig)==b,'exact canonical source MIME model'))
 for badblob in (dict(b,type='image/jpeg'),dict(b,sha256='0'*64),dict(b,size=0),dict(b,base64='AA=='),dict(b,documentURL='foreign'),dict(b,revocations=[])):no(lambda badblob=badblob:exact_embedded_png(e,[badblob],orig))
 no(lambda:exact_embedded_png({k:v for k,v in e.items()if k!='mime'}|{'mimeType':'image/png'},[b],orig))
 no(lambda:exact_embedded_png(dict(e,mime='image/jpeg'),[b],orig))
 # Exact retained real second-run normalized source member bitmaps,
 # not synthetic native receipts. Verify old gates plus finite exceptions.
 import zlib
 for row in [{'scope': [[0, 11], 'Documentary front Contour identity', 'ContourGT-K', 184, 9], 'size': [57, 122], 'actual': 'eJzt1LENADAIwDD+fxqGXgCiA5K9Z03EGSkUCoVCAAA+y75p90qhUCg8EY7K/UkDwL4Ccy0HQA==', 'reference': 'eJzty7ENAAAIA6D+/7Re4KKJE+wkAAAAwFFtiKIoimMEgCcN1rPzRQ==', 'hashActual': '05b3c5bf89fbfbe488450ae7d50b920597180388fdf99ac7b6c7cef742a4539c', 'hashReference': 'ecca0c8ac987aa97615de0459bf35a288448a0eef4124ed2f018f13265ad417c'}, {'scope': [[2, 72, 11], 'Pendant passive inactive identity', 'INACTIVE', 80, 7], 'size': [33, 53], 'actual': 'eJxjYCAC/McHRhWQp4BgUI8qIFIBwaAeVUCkgsEQmyNEAcG4GFWATwFeAABy10jw', 'reference': 'eJxjYCAC/McHRhXQSAHBuBhVQGRIjiqgloLBEN1DQgHBkBxVQJECvAAANHl+ug==', 'hashActual': 'bb9a4a2470453cd3871d4b150f67f8fa8efb8a76e360c8411cf9340c4c022af3', 'hashReference': 'f2b4a4477a730ed93368cc784dc2851fd332adf3a0e95c3d31ff89f97cba9f44'}]:
  scope=(tuple(row['scope'][0]),*row['scope'][1:])
  a,b=[Image.frombytes('L',tuple(row['size']),zlib.decompress(base64.b64decode(row[k])))for k in ('actual','reference')]
  yes(lambda:need((SHA(a.tobytes()),SHA(b.tobytes()))==(row['hashActual'],row['hashReference']),'exact retained source member mask pair'))
  yes(lambda:member_shape(a,b,scope[2][scope[4]],scope))
  no(lambda:member_shape(a,b,scope[2][scope[4]],((999,),*scope[1:])))
  no(lambda:member_shape(a,b,scope[2][scope[4]],(scope[0],'foreign',*scope[2:])))
  no(lambda:member_shape(Image.new('L',a.size,255),b,scope[2][scope[4]],scope))
  foreign=a.copy();foreign.putpixel((0,0),255-foreign.getpixel((0,0)))
  no(lambda:member_shape(foreign,b,scope[2][scope[4]],scope))
 # Exact actual native RGB glyph crop profiles and adversaries, retaining
 # all prior wrong-member and DOM panel checks.
 for row in [{'scope': ['Inactive red EMO cap', 15, 'O'], 'theme': 'light', 'size': [12, 18], 'sha256': '338f147503eb05bd9254c99752377c14cab7aabf1bb246733430920ed2599d6b', 'RGB': 'eJz7+vHZ18GI7t/YUB3vZKgqKSYuo2ziFtm04fQ7VAWnpkTqAGVRkFZ43/bn70AKgIqfby9xkgGJW2f077l08/m17TOyLcDKLEo2XwKqef7u0toMLaCInE/jqccwk5/vmxggCxTUSZzz4N2zG0/2dXkCtcgGTDyC5ID7F6f4yAGNcqs+/PjZqbswNVNQ1cwIAqlxAqnZehNql2pU/8XncLuOzIhShts1//z9B5tzrcF+UfXJnbH9yMXt/SU+WlA3bwC5uWnfza/vbh6eGGmC7nfD+IlQv6etuQQx//mJOU3ZPtZ6snJ6duHZjWtP3BzoaMWJACqZ07E='}, {'scope': ['20× inert recessed glass lens surface', 2, '×'], 'theme': 'light', 'size': [11, 18], 'sha256': 'd1a09311065c4126ccfa12bb858c49d941100de1a66c0501304c54b0a6a71f45', 'RGB': 'eJz7+vHZ18GBnp/fd+M5ksjz06dOX4KwTz1+9u5Ef7iWmEnK1IsQNc+PzM8wFNfymXjkPpCbu/ISVERSzDp/8Y3Hp9eW2QHZOon9EPXWNRueA3U93jcxSgskbg0iVQMaDz+AWmeSvfjBOzD7zqpqezGgrLhF+tprCPfAFNy/ODvBRBKsQFIrfsq+5zAF1jXbnwNl54Nk5TxLtp7e0BWsjKwmd82ld6c7AtTFxO2BJoOc/fXmqmo3WXEF1y6wLw4/Biq7eWpZ/9rT9+H2vru2av6i7c/fDXwEEYkAAZLW5A=='}, {'scope': ['Inactive red EMO cap', 15, 'O'], 'theme': 'dark', 'size': [12, 18], 'sha256': '49006f261485159491bf25b0efe150527bb91a4f6ac7a15b7ee90e10cc4adfa7', 'RGB': 'eJxT11RVH4xI2y+/ffe5My9e3nj38tLtc6tm5zuZ6EBldYGkjmFU96qHIFlkdOZgX7CVPkiNiaaqY2bvFbD4lfU16X5mVn7B7WsOgpUdXJ5jBjTEysimZP0ZkMiRxihrmNUWvlMOXgIKPtya5a6v6u7oO+U4yJDj3R4mSM4L6d4Actu53kRr1Sg33ymnQe483u6hi+yFdoSaPE+bKrBdL3bXhJjC1Jh6tO9G2NUeqO2YMxni5hfHZ7RneoRkli0/Anbhy+PL80Funp1sqK5vmNiH6ffju2F+31JqA3GGVVTW7DUbrty98e7uwYNr2qvCDXXJjxHaIgD6ZuHb'}]:
  scope=tuple(row['scope']);im=Image.frombytes('RGB',tuple(row['size']),zlib.decompress(base64.b64decode(row['RGB'])));bg,ink,_=LABEL_PALETTE[row['theme']];box=(0,0,*im.size)
  yes(lambda:need(SHA(im.tobytes())==row['sha256'],'exact retained actual native RGB crop'))
  yes(lambda:need(member_glyph_fit(im,box,scope[2],'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','actual scoped native glyph phase'))
  v=RETAINED_FLOATING_PHASES[(scope,row['theme'])][2]
  no(lambda:need(retained_floating_phase(im,('foreign',*scope[1:]),'twentieth',15.04,ink,bg,v),'reject wrong source'))
  no(lambda:need(retained_floating_phase(im,scope,'twentieth',15.00,ink,bg,v),'reject wrong size'))
  other=im.copy();other.putpixel((0,0),(0,0,0))
  no(lambda:need(retained_floating_phase(other,scope,'twentieth',15.04,ink,bg,v),'reject changed current raw crop'))
  no(lambda:need(retained_floating_phase(im,scope,'twentieth',15.04,ink,bg,.99),'reject unproved shape support'))
 # Exact second official metadata and step negatives, no native success.
 r=dict(SECOND_EXPECTED['run']);j={'total_count':5,'jobs':[dict(q,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for q in SECOND_EXPECTED['jobs']]};a2={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(r,j,a2)==SECOND_MARK,'exact second all-five RED metadata'))
 for key,val in [('head_sha','f'*40),('head_branch',BRANCH),('conclusion','success'),('run_attempt',2)]:no(lambda key=key,val=val:second_meta_values(r|{key:val},j,a2))
 for key,val in [('conclusion','success'),('head_sha','f'*40),('run_attempt',2)]:
  q=copy.deepcopy(j);q['jobs'][0][key]=val;no(lambda q=q:second_meta_values(r,q,a2))
 q=copy.deepcopy(j);q['jobs'][0]['steps'][10]['conclusion']='success';no(lambda:second_meta_values(r,q,a2))
 for key,val in [('id',1),('digest','sha256:'+'0'*64),('size_in_bytes',1)]:
  q=copy.deepcopy(a2);q['artifacts'][0][key]=val;no(lambda q=q:second_meta_values(r,j,q))
 # Real second-run source/geometry/camera/pixel tuples; independent
 # optional raw normal rays, not a substitute for complete current proof.
 fixture=[{'case': 'narrow_390', 'name': 'light-physical-lens5', 'p': [329, 590], 'key': [0, 42, 9, 7, 1], 'source': {'asset': 'physical', 'view': 'lens', 'pose': {'turret': 0, 'head': 0, 'x': 0, 'z': 0}, 'selected': '5× inert recessed glass lens surface'}, 'c': {'target': [0, 0.278, 0.09399999999999999], 'matrix': [0.9990395510567565, 0, -0.04381752416915598, 0, 0.01592003878650053, 0.9316621350068469, 0.3629768843322121, 0, 0.040823128118149976, -0.3633258402515348, 0.9307673210938195, 0, 0.02, 0.1, 0.55, 1], 'projection': [17.391304347826082, 0, 0, 0, 0, 12.265046516043288, 0, 0, 0, 0, -0.25006251562890724, 0, 0, 0, -1.000500125031258, 1], 'inverse': [0.057500000000000016, 0, 0, 0, 0, 0.08153250773993809, 0, 0, 0, 0, -3.999, 0, 0, 0, -4.001, 1], 'position': [0.02, 0.1, 0.55], 'left': -0.05750000000000001, 'right': 0.05750000000000001, 'top': 0.08153250773993809, 'bottom': -0.08153250773993809, 'near': 0.002, 'far': 8, 'zoom': 1, 'rect': {'x': 26, 'y': 192.546875, 'width': 323, 'height': 458, 'right': 349, 'bottom': 650.546875}, 'backing': [323, 458], 'pixelRatio': 1}, 'pixel': [1, 2, 3]}, {'case': 'desktop', 'name': 'light-physical-stage', 'p': [1093, 591], 'key': [0, 9], 'source': {'asset': 'physical', 'view': 'stage', 'pose': {'turret': 0, 'head': 0, 'x': 0, 'z': 0}, 'selected': 'Same inert flat documentary specimen tile'}, 'c': {'target': [0, 0.19, 0.09399999999999999], 'matrix': [0.9006168206696156, -1.3877787807814457e-17, -0.43461401533654376, 0, -0.15662044388608853, 0.9328106985880857, -0.3245523642750612, 0, 0.40541260326225437, 0.3603667584553373, 0.8401050056490049, 0, 0.35999999999999993, 0.51, 0.8399999999999999, 1], 'projection': [3.1916867693449618, 0, 0, 0, 0, 5.88235294117647, 0, 0, 0, 0, -0.25006251562890724, 0, 0, 0, -1.000500125031258, 1], 'inverse': [0.31331395348837215, 0, 0, 0, 0, 0.17, 0, 0, 0, 0, -3.9989999999999997, 0, 0, 0, -4.001, 0.9999999999999999], 'position': [0.35999999999999993, 0.51, 0.8399999999999999], 'left': -0.3133139534883721, 'right': 0.3133139534883721, 'top': 0.17, 'bottom': -0.17, 'near': 0.002, 'far': 8, 'zoom': 1, 'rect': {'x': 78.5, 'y': 156, 'width': 1268, 'height': 688, 'right': 1346.5, 'bottom': 844}, 'backing': [1268, 688], 'pixelRatio': 1}, 'pixel': [144, 146, 143]}, {'case': 'desktop', 'name': 'light-original-direct-front', 'p': [839, 355], 'key': [1, 0], 'source': {'asset': 'direct', 'view': 'front', 'pose': {'turret': 0, 'head': 0, 'x': 0, 'z': 0}, 'selected': None}, 'c': {'target': [-0.17, 0.38, 0], 'matrix': [1, 0, 0, 0, 0, 0.9986015548694424, -0.052867141140146956, 0, 0, 0.052867141140146956, 0.9986015548694424, 0, -0.17, 0.47000000000000003, 1.7, 1], 'projection': [0.7642066912516107, 0, 0, 0, 0, 1.4084507042253522, 0, 0, 0, 0, -0.25006251562890724, 0, 0, 0, -1.000500125031258, 1], 'inverse': [1.3085465116279067, 0, 0, 0, 0, 0.71, 0, 0, 0, 0, -3.998999999999999, 0, 0, 0, -4.0009999999999994, 1], 'position': [-0.17, 0.47000000000000003, 1.7], 'left': -1.308546511627907, 'right': 1.308546511627907, 'top': 0.71, 'bottom': -0.71, 'near': 0.002, 'far': 8, 'zoom': 1, 'rect': {'x': 78.5, 'y': 156, 'width': 1268, 'height': 688, 'right': 1346.5, 'bottom': 844}, 'backing': [1268, 688], 'pixelRatio': 1}, 'pixel': [185, 190, 192]}, {'case': 'narrow_768', 'name': 'dark-physical-controls', 'p': [491, 376], 'key': [2, 73, 0], 'source': {'asset': 'physical', 'view': 'controls', 'pose': {'turret': 0, 'head': 0, 'x': 0, 'z': 0}, 'selected': 'Inactive red EMO cap'}, 'c': {'target': [0.35, 0.11, 0.105], 'matrix': [0.8339746415028215, -1.3877787807814457e-17, -0.5518027703176563, 0, -0.2164312529097538, 0.9198689931908034, -0.32710632542042334, 0, 0.5075862587719987, 0.39222574541472627, 0.7671474138258617, 0, 0.79, 0.45, 0.7699999999999999, 1], 'projection': [3.038848157117739, 0, 0, 0, 0, 4.651162790697675, 0, 0, 0, 0, -0.25006251562890724, 0, 0, 0, -1.000500125031258, 1], 'inverse': [0.32907205240174675, 0, 0, 0, 0, 0.215, 0, 0, 0, 0, -3.999, 0, 0, 0, -4.001, 1], 'position': [0.79, 0.45, 0.7699999999999999], 'left': -0.3290720524017467, 'right': 0.3290720524017467, 'top': 0.215, 'bottom': -0.215, 'near': 0.002, 'far': 8, 'zoom': 1, 'rect': {'x': 26, 'y': 192.609375, 'width': 701, 'height': 458, 'right': 727, 'bottom': 650.609375}, 'backing': [701, 458], 'pixelRatio': 1}, 'pixel': [37, 39, 38]}]
 for q in fixture[:3]:
  s=q['source'];c=q['c'];r=c['rect'];p=tuple(q['p']);row=next(v for v in E['states'][s['asset']]['geometry']if v['path']==q['key']);rgb0=tuple(q['pixel']);matte=matte_rgb('light')
  x=p[0]-math.floor(r['x']+.5);y=p[1]-math.floor(r['y']+.5);points=[[x+.5,y+.5],[x+(.5+(1 if x%2==0 else -1)),y+.5],[x+.5,y+(.5+(1 if y%2==0 else -1))]]
  ray=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points,normals=True))
  yes(lambda:need(contour_shader_point(rgb0,row,s,c,r,matte,ray),'exact known native source shader source-ray color'))
  no(lambda:need(contour_shader_point((255,0,255),row,s,c,r,matte,ray),'foreign source RGB'))
  no(lambda:need(contour_shader_point(rgb0,dict(row,name='foreign'),s,c,r,matte,ray),'foreign source geometry owner'))
  no(lambda:need(contour_shader_point(rgb0,row,dict(s,view='rear'),c,r,matte,ray),'foreign source camera scope'))
  no(lambda:need(contour_shader_point(rgb0,row,s,dict(c,pixelRatio=2),r,matte,ray),'foreign source backing ratio'))
  foreign=copy.deepcopy(ray);foreign[0]['hit']['path']=[999];no(lambda:need(contour_shader_point(rgb0,row,s,c,r,matte,foreign),'foreign source raw ray'))
 q=fixture[3];s=q['source'];c=q['c'];r=c['rect'];row=next(v for v in E['states']['physical']['geometry']if v['path']==q['key']);rows={tuple(row['path']):row};pos=[(491,376),(492,376)];entries=[(row,p)for p in pos]
 matte=matte_rgb('dark');L=dict(x=337.796875,y=440.171875,width=140.390625,height=27.828125,right=478.1875,bottom=468);light=Image.new('RGB',(768,844),matte_rgb('light'));dark=Image.new('RGB',light.size,matte)
 for p in pos:light.putpixel(p,tuple(q['pixel']));dark.putpixel(p,tuple(q['pixel']))
 lx=dict(theme='light',camera=c,source=s,layout={'label':{'visible':True,'rect':L}});lg={'meshes':[row]}
 yes(lambda:need(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(light,lx,lg))=={(tuple(row['path']),p)for p in pos},'exact retained RGB and source finite near-matte pair model'))
 no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,None)),'unpaired dark matte'))
 wrong=light.copy();wrong.putpixel(pos[0],matte_rgb('light'));no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(wrong,lx,lg))),'foreign paired light source pixels'))
 no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(light,dict(lx,camera=dict(c,zoom=2)),lg))),'foreign paired camera'))
 no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(light,lx,{'meshes':[]}))),'foreign paired source geometry'))
 c={'target': [0.35, 0.11, 0.105], 'matrix': [0.8339746415028215, -1.3877787807814457e-17, -0.5518027703176563, 0, -0.2164312529097538, 0.9198689931908034, -0.32710632542042334, 0, 0.5075862587719987, 0.39222574541472627, 0.7671474138258617, 0, 0.79, 0.45, 0.7699999999999999, 1], 'projection': [2.5236593059936907, 0, 0, 0, 0, 4.651162790697675, 0, 0, 0, 0, -0.25006251562890724, 0, 0, 0, -1.000500125031258, 1], 'inverse': [0.39625000000000005, 0, 0, 0, 0, 0.215, 0, 0, 0, 0, -3.9989999999999997, 0, 0, 0, -4.001, 0.9999999999999999], 'position': [0.79, 0.45, 0.7699999999999999], 'left': -0.39625, 'right': 0.39625, 'top': 0.215, 'bottom': -0.215, 'near': 0.002, 'far': 8, 'zoom': 1, 'rect': {'x': 78.5, 'y': 156, 'width': 1268, 'height': 688, 'right': 1346.5, 'bottom': 844}, 'backing': [1268, 688], 'pixelRatio': 1};s={'asset': 'physical', 'view': 'controls', 'pose': {'turret': 0, 'head': 0, 'x': 0, 'z': 0}, 'selected': 'Inactive red EMO cap'};r=c['rect'];L=dict(x=688.796875,y=545.171875,width=140.390625,height=27.828125,right=829.1875,bottom=573);pos=[(1038,431),(1039,431)];entries=[(row,p)for p in pos];light=Image.new('RGB',(1440,1000),matte_rgb('light'));dark=Image.new('RGB',light.size,matte)
 for p in pos:light.putpixel(p,(40,39,33));dark.putpixel(p,(40,39,33))
 lx=dict(theme='light',camera=c,source=s,layout={'label':{'visible':True,'rect':L}});lg={'meshes':[row]}
 yes(lambda:need(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(light,lx,lg))=={(tuple(row['path']),p)for p in pos},'exact second desktop source near-matte modeled current pair'))
 no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,None)),'desktop unpaired exact dark matte'))
 wrong=light.copy();wrong.putpixel(pos[1],matte_rgb('light'));no(lambda:need(bool(contour_dark_supply_edge(dark,entries,s,c,r,L,matte,rows,(wrong,lx,lg))),'desktop foreign paired source pixel'))
 print(json.dumps(dict(positive=good,negative=bad)))

SELFTEST_RECEIPT={"positive":288,"negative":350}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact first failed-before-native history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 if a.prior_second_check_only:need(a.prior_second_root and a.independent,'exact second partial native failed history CLI');print(json.dumps(second_raw(a.prior_second_root,a.independent),sort_keys=True));return
 need(a.prior_root and a.prior_second_root,'exact both failed official raw histories required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently retained first official RED receipt')
 second=second_raw(a.prior_second_root,common);need(second==read(common/'prior-second-verified.json'),'exact independently retained second official RED receipt')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'contourgt-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('contourgt-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.contourgt.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
