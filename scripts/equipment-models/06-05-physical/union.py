"""Focused current 06-05 Inovenso NE200 documentary physical review documentary physical native proof, no actual optical acquisition or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/06-05/review/';ENTRY=ROOT+'index.html';DOC='ne200-physical-doc-canvas'
SOURCE='101219fb29e51fea5d14ba8bbc5a7cb42ac8635a';SOURCE_TREE='c850d6a18cd1fad3fda5b3df5b6747bffaa30d72'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-06-05-ne200-physical-third-101219'
SCAN_RECEIPT={'positive':5,'negative':89};BROWSER_RECEIPT={'positive':8,'negative':34}
ASSETS=('physical','direct','history');POSE_KEYS=('door','drum');ZERO={'door':0,'drum':0};OPEN=dict(ZERO,door=1);ALTERNATE=dict(OPEN,drum=1)
DURATIONS={'door':1800,'drum':1250}
PARTS=('base','shell','hinge','door','controls','collectorSupport','drum','support','ports','beacon')
PARENTS={'controls':'base'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric NE200 and detached rectangle stand'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/06-05/ne200.glb','/simulations/crystal-palace/working-models/06-05.glb.gz'}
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
 need(len(rows)==1,'exact native original original PNG body identity');b=rows[0]
 need(e['mimeType']=='image/png'and b['type']==e['mimeType'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
 return b
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==2,'exact two original source PNG native Blobs')
 out={}
 for e in source['embedded']:
  b=exact_embedded_png(e,N['blobs'],origin)
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx)
  out[b['blobURL']]=(e,data)
 need(len(out)==2 and len({b['blobURL']for b in N['blobs']})==2,'exact two unique original source Blob URLs');return out
def bitmap_decode_check(N,E,origin):
 embedded=E['source']['embedded'];rows=N['bitmaps'];need(type(rows)is list and len(rows)==len(embedded)==2 and [v['id']for v in rows]==list(range(1,3)) and len({v['rawSHA256']for v in rows})==2,'exact unique two current native original ImageBitmap input and returned identities')
 out={}
 for e in embedded:
  matches=[v for v in rows if v['rawSHA256']==e['sha256']];need(len(matches)==1,'actual unique native decoded bitmap exact original raw source PNG')
  v=matches[0];b=exact_embedded_png(e,N['blobs'],origin);rev=b['revocations'][0]
  need(set(v)=={'ordinal','time','url','documentToken','timeOrigin','writes','id','type','bytes','options','argCount','stack','width','height','resolvedOrdinal','resolvedTime','rawSHA256','bodyOrdinal','bodyTime'} and all(type(v[k])is int for k in ('id','bytes','argCount','width','height','ordinal','resolvedOrdinal','bodyOrdinal')) and v['type']==e['mimeType']=='image/png' and v['bytes']==e['bytes'] and [v['width'],v['height']]==[e['width'],e['height']] and v['argCount']==2 and v['options']=={'premultiplyAlpha':'none','colorSpaceConversion':'none'},'exact actual native ImageBitmapLoader PNG decode options and same input dimensions')
  need(v['url']==N['url']==origin+ROOT and v['documentToken']==N['documentToken'] and v['timeOrigin']==N['timeOrigin'] and v['writes']==0,'actual current document native original ImageBitmap receipt')
  need(b['ordinal']<v['ordinal']<v['resolvedOrdinal']<rev['ordinal']<N['binds'][0]['ordinal'] and v['ordinal']<v['bodyOrdinal']<N['ordinal'] and all(num(v[k])for k in ('time','resolvedTime','bodyTime')) and v['time']<=min(v['resolvedTime'],v['bodyTime']) and max(v['resolvedTime'],v['bodyTime'])<=N['time'],'actual source Blob→native Bitmap→revoke and actual observer raw SHA chronology')
  out[v['id']]=e
 return out
def bitmap_vendor_check(N,source,R,dist,origin,T,ctx):
 bitmap_decode_check(N,{'source':source},origin)
 for v in N['bitmaps']:
  url,line,col=stack_first(v['stack'],origin,'observeOriginalImageBitmap');seen=[q for q in T['scripts']if q['url']==url and q['isModule'] is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual current parsed native Three ImageBitmapLoader module')
  path,call=script_location(url,line,col,R,dist,origin,T,ctx,seen[0]['scriptId'])
  need(path.startswith('/_astro/three.core.') and call.startswith('createImageBitmap('),'actual immediate exact pinned vendor native ImageBitmap decode source site')
 return True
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);bitmap_vendor_check(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[]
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
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and two original PNGs transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'door':('Inspect open door','Return dry door'),'drum':('Alternate inert orientation','Return inert orientation')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and(not terminal or all(p[k]in(0,1)for k in POSE_KEYS))and (not p['drum'] or p['door']==1),'exact finite independent documentary pose')
 return p
def axis(k):return k
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact supported dry source action')
 return source_pose(dict(p,**{k:1-p[k]}),True)
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
def available(view,asset,E,pose):
 if view not in E['views']:return False
 if asset!='physical':return asset in ('direct','history') and view in ('overview','front','side','rear')
 return view not in ('chamber','drum','support') or pose['door']==1
MOTION_CACHE={}
def motion_key(s):return ('physical',json.dumps(s['displayPose'],sort_keys=True,separators=(',',':')),s['view'])
def motion_request(k):return dict(asset=k[0],pose=json.loads(k[1]),view=k[2])
def prime_motion(N,S):
 keys={motion_key(q['source'])for q in [N['binds'][0],*N['frames'],*S]};new=sorted(keys-set(MOTION_CACHE))
 if new:
  rows=oracle(['--motions'],[motion_request(k)for k in new]);need(len(rows)==len(new),'exact complete independent actual source pose roster')
  for k,r in zip(new,rows):need(r['asset']==k[0] and near(r['pose'],json.loads(k[1])) and r['view']==k[2],'exact independent source pose returned identity');MOTION_CACHE[k]=r
def parts_exact(s,ex):
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact ten source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==159 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and min(s['serial'],s['generation'])>=0 and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
 if terminal:need(not s['moving']and near(p,d),'exact terminal committed displayed source dry pose')
 elif s['moving']:
  m=s['motion'];k=m['action'];need(set(m)=={'old','next','action','start','generation','duration','presented','elapsed','motionToken'}and (m['presented'] is None or num(m['presented'])and m['presented']>=0) and num(m['elapsed'])and 0<=m['elapsed']<=m['duration'] and (m['presented']is not None or m['elapsed']==0) and type(m['motionToken'])is int and m['motionToken']>0 and k in DURATIONS and m['generation']==s['generation']and m['duration']==DURATIONS[k]and num(m['start'])and m['old']==p and m['next']==transition(p,k) and all(d[v]==p[v]for v in POSE_KEYS if v!=axis(k))and min(p[axis(k)],m['next'][axis(k)])<=d[axis(k)]<=max(p[axis(k)],m['next'][axis(k)]),'actual exactly one source-owned dry animation')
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.clearRect':('CanvasRenderingContext2D.prototype.clearRect=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'CanvasRenderingContext2D.measureText':('CanvasRenderingContext2D.prototype.measureText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()'),'observeOriginalImageBitmap':('function observeOriginalImageBitmap(','stack()'),'ray.setFromCamera':('ray.setFromCamera=function','stack()'),'ray.intersectObject':('ray.intersectObject=function','stack()'),'observeSourceRAF':('function observeSourceRAF(','stack()')}
 out={}
 for wrapper,(marker,call) in markers.items():
  found=[(i,l)for i,l in enumerate(lines,1)if marker in l];need(len(found)==1,'exact one current QA runtime stack wrapper '+wrapper)
  i,l=found[0]
  if wrapper=='observeSourceRAF':i+=1;l=lines[i-1];j=l.index(call)
  else:j=l.index(call,l.index(marker))
  column=len(l[:j].encode('utf-16-le'))//2+1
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
 # Exact current fascia NE200 numeral zeros have broad inner-side
 # stroke cores in the pinned source, not compressed uppercase O bowls.
 if path==(0,12,23)and name=='Fascia front authorship documentary context'and text=='INOVENSO  /  NE200'and size==92 and j in (16,17):
  x0,y0,x1,y1=b.getbbox();w=x1-x0;h=y1-y0;bands=[]
  for lo,hi in ((.18,.38),(.60,.82)):
   pts=[(x,y)for y in range(y0+math.ceil(.36*h),y0+math.floor(.64*h))for x in range(x0+math.ceil(lo*w),x0+math.floor(hi*w))if b.getpixel((x,y))]
   bands.append(pts)
  need(list(map(len,bands))==[51,58]and all(sum(a.getpixel(pt)>0 for pt in pts)>=math.ceil(.75*len(pts))for pts in bands),'exact source NE200 numeral zero inner-side signed stroke cores, not compressed uppercase O')
 # Current NE200 small source control legends, full literal text and
 # exact registered source member scope. No previous-station plaque alias.
 if name.startswith('Passive control documentation ') and text=='OFF' or name=='Fascia documentary large cap context' and text=='INACTIVE':
  A={i for i,v in enumerate(a.getdata())if v};B={i for i,v in enumerate(b.getdata())if v}
  need(A and B and len(A&B)/len(A|B)>=.78,'exact NE200 small passive source legend registered member '+text[j])
  for actual,reference in ((a,b),(b,a)):
   residual=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
   need(sum(v!=0 for v in residual.getdata())<=max(14,math.ceil(.028*max(len(A),len(B)))),'exact NE200 small passive legend reciprocal signed member '+text[j])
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
# Exact retained second official current native source registration phases.
# Each independently source-owned whole-line/member input must match both
# full registered binary masks and exact signed missing-row witness.
NE200_PLAQUE_PHASES={
 ((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,-1):("INOVENSO  /  NE200",(809,80),"47ded605a8669d885c818d53a5ce92f254d50a196d94c1d64d1ea8b8affbf154","53948ceab74c85665679f5a6cadd6df5a72f66bbcbb252ce9a712fa976d3db6e",(3,4)),
 ((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,16):("0",(49,80),"7077e1a642c458afe5345f0ad5499beb6d4dd286e76514d251612ca5ed302c51","7ae259ba77202885acf11568ab445882fa3c468c63c21e1a499f36a8eec26802",(4,5)),
 ((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,17):("0",(47,80),"d35b7cc6257691d583c20c38064afeb12b1d8e53c185144788e7bc9bc799fa58","de0714210cf9d8c6fb2d808ad3b58f9979a892a80279d081e4c4b76fb48a4e21",(4,5)),
 ((0,12,24),"Fascia touchscreen inactive notice","DISPLAY OFF",98,9):("F",(47,65),"d922a1e54a4569f6d2e5cefc6cdddf81ba1d0ec1129590ded6fde940f5a58725","3bd870f9ffd77488192b54b4ee225c824bc47389e2fcff9b2dba95d896e54430",(13,38,39)),
 ((0,12,24),"Fascia touchscreen inactive notice","DISPLAY OFF",98,10):("F",(43,65),"2246f9cb226a0c546bd3fc8ad021f61c0600dba85636ab6a13d5b1af7917d25b","db0e4e05f32b421464bd7bfd01caf03400552f77b1289ca8c9a416456f28c3c7",(13,38,39)),
 ((3,14),"Moving front passive context upper","DOCUMENTARY",88,5):("E",(42,58),"1d7212a993cc1a40e9a4cb67b43f925a4de11c976b9e03da4af486982d5a5caf","8f065cfde5f8a3f05431d91fd5f2d1dfc3b9cc041fa8c420d97851650e38d93c",(12,23,34,45)),
 ((3,15),"Moving front passive context lower","POWER",141,3):("E",(67,94),"079da310b97d3cfac27b6da1313c6f21b3ec83ee60d3d798e000d25369359078","6e4a0dacd5861d53fff198dce640735a71fda45fa324aaad18839b8c077555e4",(19,20,73,74)),
}
def exact_plaque_phase(a,b,txt,scope,missing):
 q=NE200_PLAQUE_PHASES.get(scope)
 return q is not None and (txt,a.size,SHA(a.tobytes()),SHA(b.tobytes()),tuple(missing))==q and a.size==b.size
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
 regular=len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))
 need(regular or exact_plaque_phase(a,b,txt,scope,missing),'source member signed continuous core under shared registration '+txt)
 if scope is not None and scope[4]>=0 and not txt.isspace():plaque_signed_core(a,b,scope)

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=1 if maxWidth is None else min(1,maxWidth/advance);refscale=1 if maxWidth is None else min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 whole=(tuple(source['path']),source['name'],text,size,-1)if source is not None else None;member_shape(aa,rr,text,whole)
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
@functools.lru_cache(maxsize=5)
@functools.lru_cache(maxsize=2)
def png_rgba_source(b64):
 data=base64.b64decode(b64,validate=True);sha=SHA(data)
 with Image.open(io.BytesIO(data))as im:
  rgba=im.convert('RGBA');wanted={'a23081b9fc1ba1f7570e69e4cb4fc68975f8d9cf63b3586af57d2c89b8c5ea2f':((555,90),(0,255)),'64a38559ce32e1162db8b2dd07e5619eac932a1637c630316c72b66a24e60314':((588,110),(255,255))}
  need(sha in wanted and rgba.size==wanted[sha][0]and rgba.getchannel('A').getextrema()==wanted[sha][1] and not im.info.get('icc_profile'),'exact two independent NE200 original PNG alpha and size profiles')
  return rgba.tobytes()
def premul_code(c,a):return (c*a+127)//255
def source_bitmap_rgba(e,q):
 raw=png_rgba_source(e['base64']);b=base64.b64decode(q['rgbaBase64'],validate=True);need(len(b)==len(raw)==q['bytes']and SHA(b)==q['rgbaSHA256'],'exact actual detached native original bitmap RGBA bytes and digest')
 for i in range(0,len(raw),4):
  a=raw[i+3];need(b[i+3]==a,'exact native original source alpha at every pixel')
  if a in (0,255):need(b[i:i+3]==raw[i:i+3],'exact native original transparent/opaque RGB at every source pixel');continue
  for c,v in zip(raw[i:i+3],b[i:i+3]):
   p=premul_code(c,a);lo=p*255//a;hi=(p*255+a-1)//a
   need(v in (c,lo,hi)and premul_code(v,a)==p,'exact independently bounded native partial-alpha premultiply roundtrip, not foreign pixels')
 return True
def mapped_owner_check(g,E,N,mapHistory):
 s=g['source'];asset=s['asset'];want=[e for e in E['source']['embedded']if e['asset']==asset];rows=g['mappedImages'];need(type(rows)is list and len(rows)==len(want),'exact current original source mapped owner roster, no physical original texture')
 if asset=='physical':return True
 bitmap=bitmap_decode_check(N,E,N['url'].removesuffix(ROOT))
 bypath={tuple(r['path']):r for r in g['meshes']};unique=set()
 for e in want:
  need(len(e['owners'])==1,'exact independent original single map owner');owner=e['owners'][0];path=tuple(owner['path']);m=bypath[path];matches=[q for q in rows if q['path']==list(path)]
  need(len(matches)==1,'actual exact current original source texture owner path');q=matches[0];need(set(q)=={'path','name','uuid','materialIndex','materialUUID','mapUUID','bitmapID','decodeOrdinal','width','height','flipY','bytes','rgbaSHA256','rgbaBase64'} and q['name']==owner['name']==m['name'] and q['uuid']==m['uuid'] and type(q['materialIndex'])is int and 0<=q['materialIndex']<len(m['material']) and type(q['bitmapID'])is int and type(q['decodeOrdinal'])is int and all(type(q[k])is str and q[k] for k in ('materialUUID','mapUUID')) and q['materialUUID']!=q['mapUUID'],'exact actual original source mesh/material/map/bitmap owner identity and typed fields')
  z=m['material'][q['materialIndex']]['map'];need(z is not None and z=={'width':e['width'],'height':e['height'],'flipY':False} and [q['width'],q['height'],q['flipY']]==[e['width'],e['height'],False] and q['flipY']is False and all(type(q[k])is int for k in ('width','height','bytes')) and q['bytes']==e['width']*e['height']*4,'actual native material mapped original exact dimensions and row orientation')
  need(bitmap.get(q['bitmapID'])==e and source_bitmap_rgba(e,q),'actual native mapped original ImageBitmap exact input raw PNG identity AND detached RGBA pixels')
  v=next(x for x in N['bitmaps']if x['id']==q['bitmapID']);need(q['decodeOrdinal']==v['ordinal'] and v['resolvedOrdinal']<g['ordinal'] and v['bodyOrdinal']<g['afterOrdinal'] and all(g[k]==N[k]for k in ('documentToken','timeOrigin','url')) and g['writes']==0 and N['writes']==[],'actual original mapped native bitmap resolved before current source geometry observation, document exact')
  k=(asset,path,q['materialIndex']);entry=(q['uuid'],q['materialUUID'],q['mapUUID'],q['bitmapID'],q['decodeOrdinal']);need(mapHistory.setdefault(k,entry)==entry,'same native source texture and mapped material/Bitmap identity across view and asset revisit')
  need(all(k==j or (entry[1]!=v[1] and entry[2]!=v[2] and entry[3]!=v[3])for j,v in mapHistory.items()),'distinct original source texture/material/bitmap identities across exact asset owners')
  unique.add(k)
 need(len(unique)==len(rows) and all(tuple(r['path'])in bypath for r in rows),'exact consumed original mapped owner receipts')
 return True
def geom_check(g,E,N,sites,origin,history,paintIDs,mapHistory):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents,reverse,names=source_ancestor_graph(rows,s['active']);bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid,r['ancestors']))==(r['uuid'],pid,r['ancestors']),'same actual native source mesh and parent identities across pose/asset')
 mapped_owner_check(g,E,N,mapHistory)
 if s['asset']=='physical':
  parts_exact(s,ex)
  for part in s['parts'].values():
   key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents[key])==part['uuid'] and (node['name']if node else names[key])==part['name'] and parents[tuple(part['parentPath'])]==part['parent']and parents[()]==part['rootParent'],'actual current paired moving guard groups joined to exact source geometry paths')
  need(len(g['labels'])==len(ex['labels'])==13,'exact native source thirteen plaque texture roster')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.002 and f==12 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  q=E['cameraPlans'][s['asset']][s['view']];exact(s['target'],q['target'],'actual admitted source left-orbit/wheel target fixed to named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=(q['top']-q['bottom'])*(1 if s['asset']=='physical' and s['view'] in ('chamber','drum','support') else max(1,1/aspect));width=height*aspect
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
  # The exact current source commits the terminal motion and then issues
  # a second idle draw in that same callback. A stable snapshot therefore
  # owns that complete current source authority, never a precommit frame.
  # Explicit native loss/zero branches remain separately source-validated.
  need(frame['source']['ownerMap']==s['ownerMap'],'latest actual native rendered source exact independent current owner map')
  source_authority(frame['source'],s)
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='ne200-physical-doc-section'and f['owner']['id']=='ne200-physical-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Inovenso NE200 documentary physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'ne200-toolbar'),('ne200-physical-doc-views', 'DIV', 'ne200-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='ne200-physical-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'ne200-physical-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='ne200-physical-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='ne200-physical-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Inovenso NE200 documentary physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'ne200-physical-doc' in a['className'].split() and o['id']=='ne200-physical-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='ne200-physical-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='ne200-physical-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='ne200-physical-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry Inovenso NE200 July 2022 reconstruction','direct':'Exact original metric Inovenso NE200 July 2022','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Door '+('open dry inspection'if p['door']else'closed')+' · drum '+('alternate inert orientation'if p['drum']else'reference inert orientation')+'. Unpowered; no electrical, liquid, air, deposition, operating, safety, or measurement function.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='ne200-physical-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','bitmaps','measurements','rafRequests','rafCallbacks'):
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
RAF_FIELDS=('id','token','requestOrdinal','requestTime','requestStack','callbackOrdinal','callbackTime','timestamp','documentToken','timeOrigin','url','context','motionToken')
def raf_projection(c):return {k:c[k]for k in RAF_FIELDS}
def motion_identity(m):
 need(type(m)is dict,'exact native source motion object')
 return {k:m[k]for k in ('old','next','action','start','generation','duration','motionToken')}
def lexical_presentation_clock(sites):
 need(type(sites)is list and len(sites)==2 and all(type(q.get('command'))is dict for q in sites),'exact current compiled source motion lexical receipts')
 a,b=(q['command']for q in sites)
 need(json.dumps(a,sort_keys=True,separators=(',',':'))==json.dumps(b,sort_keys=True,separators=(',',':')) and a['durations']==DURATIONS and all(type(v)is int for v in a['durations'].values()),'exact both typed duplicate source presentation clock contracts')
 fields=('timer','nextTimer','presentationElapsed','presentationFraction','apply','movingDraw','presentationTimeWrite','presentationElapsedWrite','commit','terminalDraw')
 for k in fields:
  q=a[k];need(type(q)is dict and set(q)=={'line','column','endLine','endColumn','call','functionSha256'} and all(type(q[f])is int and q[f]>=0 for f in ('line','column','endLine','endColumn')) and (q['line'],q['column'])<(q['endLine'],q['endColumn']) and type(q['call'])is str and len(q['call'])>0 and re.fullmatch(r'[0-9a-f]{64}',q['functionSha256']),'exact typed source presentation clock AST span '+k)
 need(all(a[k]['call'].startswith('requestAnimationFrame(')for k in ('timer','nextTimer')) and a['timer']['functionSha256']==a['functionSha256'] and all(a[k]['functionSha256']==a['nextTimer']['functionSha256']for k in fields[1:]) and a['timer']['functionSha256']!=a['nextTimer']['functionSha256'],'exact initial and continued native RAF lexical owner')
 ordered=[a[k]for k in (*fields[2:],'nextTimer')]
 need(all((x['endLine'],x['endColumn'])<=(z['line'],z['column'])for x,z in zip(ordered,ordered[1:])),'exact actual clock interpolation and accepted draw/write/commit/next RAF source AST order')
 return True
def motion_token_roster(requests,count):
 tokens=[r['motionToken']for r in requests];need(all(type(t)is int and t>0 for t in tokens) and list(dict.fromkeys(tokens))==list(range(1,count+1)) and [t for i,t in enumerate(tokens)if i==0 or t!=tokens[i-1]]==list(range(1,count+1)),'distinct actual sequential source motion lease objects for all admitted commands')
 return True
def raf_ledger(N,sites,origin):
 R=N['rafRequests'];C=N['rafCallbacks'];need(N['rafObserverErrors']==[] and type(R)is list and type(C)is list and len(R)==len(C)>0 and [r['token']for r in R]==[c['token']for c in C] and [r['token']for r in R]==list(range(1,len(R)+1)) and len({r['id']for r in R})==len(R),'exact complete native source RAF request/callback ledger')
 cmd=sites[0]['command']
 for r,c in zip(R,C):
  for x in ('id','token','requestOrdinal','motionToken','context'):need(type(r[x])is int and r[x]>0 and type(c[x])is int and c[x]==r[x],'exact actual native RAF typed identity '+x)
  need(r['requestOrdinal']==r['ordinal'] and r['requestTime']==r['time'] and c['callbackOrdinal']==c['ordinal'] and c['callbackTime']==c['time'] and c['context']==r['context']==1 and c['requestOrdinal']<c['callbackOrdinal']<c['afterOrdinal']<N['ordinal'] and c['requestTime']<=c['callbackTime']<=c['afterTime'] and num(c['timestamp']) and 0<=c['timestamp']<=c['callbackTime'] and c['error'] is None,'exact actual native source RAF causal clocks and callback')
  need(all(r[k]==c[k]for k in ('requestStack','requestTime','documentToken','timeOrigin','url')),'exact same native RAF request identity, stack and document')
  site=cmd['timer'] if r['source']['motion']['presented'] is None else cmd['nextTimer']
  source_stack_site(r['requestStack'],site|{'file':sites[0]['file']},origin,'observeSourceRAF')
  need(r['source']['moving'] and r['source']['motion']['motionToken']==r['motionToken'] and c['sourceBefore']['moving'] and c['sourceBefore']['motion']['motionToken']==r['motionToken'],'exact same live native source motion object at timer request and native callback entry')
 for f in N['frames']:
  if f['raf'] is None:continue
  m=[c for c in C if c['token']==f['raf']['token']]
  need(len(m)==1 and f['raf']==raf_projection(m[0]) and m[0]['ordinal']<f['ordinal']<f['afterOrdinal']<m[0]['afterOrdinal'] and m[0]['time']<=f['time']<=f['afterTime']<=m[0]['afterTime'],'actual completed frame belongs exactly same native RAF callback')
 return True

MOTION_HELD=('asset','view','active','physical','roots','ownerMap','generation','target','labelOn')
def anchor_identity(a):
 if a is None:return None
 need(type(a)is dict and set(a)=={'name','path','uuid','local','world'} and type(a['name'])is str and type(a['uuid'])is str and bool(a['uuid']) and ints(a['path']) and type(a['local'])is list and len(a['local'])==3 and all(num(x)for x in a['local']) and type(a['world'])is list and len(a['world'])==3 and all(num(x)for x in a['world']),'exact typed current native selected dry source anchor')
 return {k:a[k]for k in ('name','path','uuid','local')}
def affine_point(M,v):return [sum(M[4*j+i]*v[j]for j in range(3))+M[12+i]for i in range(3)]
def independent_motion_anchor(E,s,ref):
 # Exact source mesh rest world matrix and closest independently rebuilt
 # current source part. All source part transforms are rigid, unit scale.
 geometry=E['states']['physical'];row=[r for r in geometry['geometry']if r['path']==ref['path']]
 need(len(row)==1 and row[0]['name']==ref['name'],'actual retained independently pinned physical selected mesh path/name')
 world=affine_point(row[0]['matrix'],ref['local']);parts=geometry['parts']
 owners=[k for k,p in parts.items()if ref['path'][:len(p['path'])]==p['path']]
 if not owners:return world
 key=max(owners,key=lambda k:len(parts[k]['path']));P=parts[key]['matrix']
 need(parts[key]['scale']==[1,1,1] and all(near(sum(P[4*i+k]*P[4*j+k]for k in range(3)),int(i==j))for i in range(3)for j in range(3)),'exact rigid source anchor parent coordinate frame')
 d=[world[i]-P[12+i]for i in range(3)];local=[sum(P[4*j+i]*d[i]for i in range(3))for j in range(3)]
 key0=motion_key(s)
 if key0 not in MOTION_CACHE:MOTION_CACHE[key0]=oracle(['--motion'],motion_request(key0))
 return affine_point(MOTION_CACHE[key0]['parts'][key]['matrix'],local)
def motion_owner(s,old,ref,E):
 need(all(s[k]==old[k]for k in MOTION_HELD),'actual immutable current source document model/root/camera target/label control through dry motion')
 need(s['selected']==(None if ref is None else ref['name']) and anchor_identity(s['anchor'])==ref,'actual retained selected source mesh and exact immutable local anchor through dry motion')
 source_state(s,E,False)
 if ref is not None:exact(s['anchor']['world'],independent_motion_anchor(E,s,ref),'actual selected dry source anchor world derived from same independently posed mesh/part')
 return True
def motion_check(k,a,z,N,early,arm=None,hit=None,E=None):
 need(E is not None,'independent current source motion owner oracle required');old=a['source'];end=z['source'];p=old['pose'];goal=transition(p,k);need(k in DURATIONS and end['pose']==goal,'actual committed exactly one source dry movement');same_parts(old,end)
 view=old['view'];auto=not available(view,old['asset'],E,goal);revision=old['serial']+1+int(auto);lease=old
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];source_authority(pre,old);oldRef=anchor_identity(old['anchor']);motion_owner(old,old,oldRef,E);same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 if auto:
  need(arm is hit is None and k=='door' and old['asset']=='physical' and old['view'] in ('chamber','drum','support')and p==OPEN and goal==ZERO,'exact source automatic current instrument view only on admitted dry door-close')
  view='instrument';autoFrames=[f for f in interval(N,a,z,'frames')if not f['source']['moving']and early['ordinal']<f['ordinal']<f['afterOrdinal']<bubble['ordinal']and f['source']['serial']==old['serial']+1]
  need(len(autoFrames)==1,'actual completed same-source automatic named-camera renderer before motion publication')
  f=autoFrames[0];lease=f['source'];target=E['cameraPlans']['physical'][view]['target'];expectedLease=dict(old,view=view,target=target,serial=old['serial']+1)
  source_authority(lease,expectedLease);camera_named(f['optics'],view,'physical')
  need(f['raf'] is None and f['after']['draws']>f['before']['draws'] and f['source']['pose']==p and not f['source']['moving'],'actual automatic camera draw before canonical dry motion')
 else:need(post['view']==view and end['view']==view,'actual dry same view unless exact source auto transition')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame'] is None,'actual synchronous same source motion publication and exact automatic view if admitted')

 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=5,'actual native source moving renderer frames including first and at least three intermediates')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and m['presented'] is None and m['elapsed']==0 and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='ne200-physical-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 if arm is None:
  ref=oldRef
 else:
  h=hit['hit'];ref={k:h[k]for k in ('name','path','uuid','local')}
  need(h['effectiveAction']==k,'actual current source selected ray dry action identity')
 motion_owner(post,lease,ref,E);motion_owner(end,lease,ref,E)
 j=axis(k);duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation'],'actual exact source action duration and motion lease')
 rs=interval(N,a,z,'rafRequests');cs=interval(N,a,z,'rafCallbacks')
 need(len(rs)==len(cs)>=5 and len({r['token']for r in rs})==len(rs)and [r['token']for r in rs]==[c['token']for c in cs] and all(r['motionToken']==m['motionToken'] for r in rs+cs),'complete actual same source native RAF request and callback lease')
 need(early['ordinal']<rs[0]['ordinal']<bubble['ordinal']<cs[0]['ordinal'] and m['start']<=rs[0]['time']<=bubble['time'],'actual first source callback scheduled from trusted trigger');source_authority(post,rs[0]['source'])
 elapsed=0;presented=None;prev=old;vals=[];used=set();terminalDraw=None
 for i,(r,c) in enumerate(zip(rs,cs)):
  pre=c['sourceBefore'];after=c['sourceAfter'];need(c['error']is None and c['motionToken']==m['motionToken']and c['afterOrdinal']<z['ordinal'],'actual successful source native callback completed')
  need(motion_identity(pre['motion'])==motion_identity(m) and pre['motion']['elapsed']==elapsed and pre['motion']['presented']==presented,'actual prior successfully drawn source presentation clock')
  source_authority(r['source'],pre);same_parts(old,pre);same_parts(old,after);motion_owner(r['source'],lease,ref,E);motion_owner(pre,lease,ref,E);motion_owner(after,lease,ref,E)
  need(pre['serial']==revision and pre['generation']==m['generation'] and pre['pose']==p and pre['asset']==old['asset']=='physical' and pre['view']==view and pre['active']==old['active']==end['active'] and pre['displayPose']==prev['displayPose'],'actual prior held source pose and immutable lease at native callback entry')
  ts=c['timestamp'];need(num(ts) and ts>=0 and (presented is None or ts>=presented),'actual native monotone RAF timestamp')
  nextElapsed=min(duration,elapsed+(0 if presented is None else min(ts-presented,duration/4)))
  t=nextElapsed/duration;k0=t*t*(3-2*t);want=dict(p,**{j:p[j]+(goal[j]-p[j])*k0})
  ff=[f for f in interval(N,c,dict(ordinal=c['afterOrdinal']),'frames')]
  need(len(ff)==(2 if t==1 else 1) and ff[0]['source']['moving'] and all(f['raf']==raf_projection(c) for f in ff) and all(f['afterOrdinal']<c['afterOrdinal'] for f in ff),'actual native source callback successful renderer frame count and exact RAF context')
  f=ff[0];q=f['source'];same_parts(old,q);motion_owner(q,lease,ref,E)
  need(q['motion']==pre['motion'] and q['serial']==revision and q['view']==view and q['asset']==old['asset']=='physical'and q['active']==old['active']==end['active'] and q['generation']==m['generation'] and q['pose']==p and all(q['displayPose'][v]==p[v]for v in POSE_KEYS if v!=j) and near(q['displayPose'],want),'actual single-axis independently computed smoothstep from genuine successful native RAF clock')
  used.add(f['ordinal']);vals.append(q['displayPose'][j])
  if t==1:
   need(i==len(cs)-1 and after['motion']is None and after['moving']is False and after['pose']==after['displayPose']==goal,'actual source canonical terminal commit only after successful moving draw')
   terminalDraw=ff[1];need(terminalDraw['source']['moving']is False and terminalDraw['source']['motion']is None and terminalDraw['source']['pose']==goal,'actual source committed idle redraw in same native RAF callback');source_authority(terminalDraw['source'],after);source_authority(after,end)
  else:
   need(i<len(cs)-1 and motion_identity(after['motion'])==motion_identity(m) and after['motion']['presented']==ts and after['motion']['elapsed']==nextElapsed and after['pose']==p and near(after['displayPose'],want),'actual new presentation clock recorded only after successful current draw')
   need(f['afterOrdinal']<rs[i+1]['ordinal']<c['afterOrdinal']<cs[i+1]['ordinal'],'actual next RAF queued after prior source draw and before native callback exit')
   source_authority(after,rs[i+1]['source'])
  prev=after;elapsed=nextElapsed;presented=ts
 for f in frames:
  if f['ordinal']in used:continue
  # A real resize/theme redraw can repeat the already presented pose, but
  # is never timestamp advancement or credited as a native motion frame.
  prior=[c for c in cs if c['afterOrdinal']<f['ordinal']]
  authority=prior[-1]['sourceAfter'] if prior else post
  need(f['raf']is None and authority['moving'] and f['source']['motion']==authority['motion'] and near(f['source']['displayPose'],authority['displayPose']),'actual incidental moving redraw only holds prior source presentation; no fake intermediate credit')
  source_authority(f['source'],authority);motion_owner(f['source'],lease,ref,E)
 need(terminalDraw is not None and elapsed==duration and len({v for v in vals if min(p[j],goal[j])<v<max(p[j],goal[j])})>=3 and vals[0]==p[j] and all(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals[1:-1]if v!=p[j]) and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:])) and abs(vals[-1]-goal[j])<1e-9,'actual genuine distinct monotone intermediates and terminal source dry movement')
 need(cs[-1]['afterOrdinal']<z['ordinal'] and terminalDraw['afterOrdinal']<z['ordinal'],'actual terminal source callback completed before checkpoint')
 terminal=[f for f in interval(N,a,z,'frames')if terminalDraw['ordinal']<=f['ordinal'] and not f['source']['moving']]
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual NE200 same source committed idle redraw before checkpoint')
 for f in terminal:source_authority(f['source'],end);motion_owner(f['source'],lease,ref,E)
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
SOURCE_AUTHORITY=('asset','view','active','physical','ownerMap','roots','parts','pose','displayPose','moving','motion','serial','generation','target','labelOn','selected','anchor')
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
def lexical_ray_clip(sites):
 need(type(sites)is list and len(sites)==2 and [q['phase']for q in sites]==['render','ray'] and all(type(q)is dict for q in sites),'exact two current source lexical observer sites')
 r,t=sites
 need(type(r['file'])is str and re.fullmatch(r'/_astro/[^/]+\.js',r['file']) and t['file']==r['file'] and r['ray']==t['ray'] and r['camera']==t['camera'] and all(type(x)is str and re.fullmatch(r'[$A-Za-z_][$A-Za-z0-9_]*',x)for x in (r['ray'],r['camera'])),'same current compiled source ray/camera lexical owner and path')
 need(r['rayClip']==t['rayClip'],'same exact source clip assignment record at both current lexical sites')
 def span(q,field,fn):
  need(type(q)is dict and set(q)=={'line','column','endLine','endColumn','call','functionSha256'} and all(type(q[k])is int and q[k]>=0 for k in ('line','column','endLine','endColumn')) and (q['line'],q['column'])<(q['endLine'],q['endColumn']) and type(q['functionSha256'])is str and re.fullmatch('[0-9a-f]{64}',q['functionSha256']) and q['functionSha256']==fn,'exact current source clip assignment half-open location/function owner')
  expected=r['ray']+'.'+field+'='+r['camera']+'.'+field
  need(q['call']==expected and q['line']==q['endLine'] and q['endColumn']-q['column']==len(expected.encode('utf-16-le'))//2,'exact current native source lexical ray assignment expression')
  return (q['line'],q['column']),(q['endLine'],q['endColumn'])
 for site in (r,t):
  c=site['rayClip'];need(type(c)is dict and set(c)=={'near','far','pointer','label'} and type(c['near'])is float and c['near']==.002 and type(c['far'])is int and c['far']==12,'exact current scanner source clip assignments and typed interval at each site')
  for k,fn,nextSite in (('pointer',t['raySetup']['functionSha256'],t['raySetup']),('label',r['labelMeasure']['functionSha256'],r['labelMeasure'])):
   v=c[k];need(type(v)is dict and set(v)=={'near','far'},'exact current source pointer/label clip assignment pair at each site')
   n0,n1=span(v['near'],'near',fn);f0,f1=span(v['far'],'far',fn)
   need(n1<=f0 and f1<=(nextSite['line'],nextSite['column']),'actual source clip assignments ordered before source operation')
 return True
def source_clip_receipts(u,rt,h,c,first):
 # The source breakpoint is at its pre-assignment witness box. The first
 # Raycaster has the Three default interval; subsequent source label/native
 # intersections only write the exact current source camera clip.
 def finite_clip(v):
  return type(v)is list and len(v)==2 and all(type(n)in (int,float) and math.isfinite(n)for n in v) and v==[.002,12]
 pre=u['preClip'];expected=u['expectedClip']
 need(type(first)is bool and type(pre)is list and len(pre)==2 and 'rayClip'not in u,'exact source pre-clip separately from intended current interval')
 need((type(pre[0])in (int,float) and pre[0]==0 and pre[1]=='+Infinity')if first else finite_clip(pre),'exact initial native default or subsequent source-assigned prior clipping')
 need(finite_clip(expected)and finite_clip(rt['rayClip'])and finite_clip(h['rayClip'])and expected==rt['rayClip']==h['rayClip']==[c['near'],c['far']],'exact current actual source setup and intersection clipping after lexical assignments')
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
 site=sites[1];source_stack_site(rt['stack'],site['raySetup']|{'file':site['file']},origin,'ray.setFromCamera');source_stack_site(h['stack'],site['rayIntersect'],origin,'ray.intersectObject');source_stack_site(h['stack'],site['rayCall']|{'file':site['file']},origin,'ray.intersectObject',1);source_clip_receipts(u,rt,h,c,u is N['arms'][0]);exact(rt['ndc'],[2*px/r['width']-1,1-2*py/r['height']],'native ray setup projected CSS release')
 v=h['hit'];e=ex['hit'];need(v and e and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual exact native first visible physical owner/action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local','uv','materialIndex'):exact(v[k],e[k],'actual independent source first visible nearest '+k)
 pre=G[a['preGeometry']];need(pre['source']==x['source']and pre['camera']==x['camera'],'native source actual pre-action exact scene geometry');m=next(r for r in pre['meshes']if r['path']==v['path']);need(m['uuid']==v['uuid']and m['name']==v['name'],'actual current source native first-hit mesh UUID/path')
 need(z['source']['selected']==a['mesh']and z['source']['anchor']['uuid']==v['uuid']and z['source']['anchor']['path']==v['path'],'actual exact source selected physical mesh identity')
 exact(z['source']['anchor']['local'],v['local'],'actual source local retained same selected physical anchor')
 if a['action']:motion_check(a['action'],x,z,N,up,u,h,E)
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
  need((t or not seen and f['source']['asset']==old['asset'])and f['source']['ownerMap']==src['ownerMap'],'actual old source redraw only before exact committed current target source frames')
  source_authority(f['source'],src)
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
 need(all(old[k]==new[k]for k in ('physical','ownerMap','parts','pose','displayPose','generation','labelOn'))and old['moving'] is new['moving'] is False and old['motion']is new['motion']is None,'actual source asset switch preserves independent physical model, exact dry display and label preference without unrelated motion')
 relevant=[e for e in rows if e['id']=='ne200-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='ne200-physical-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and r['source']['ownerMap']==src['ownerMap'],'actual early change retains old source, synchronous native change bubble and key release own new source')
  source_authority(r['source'],src)
  need(r['documentToken']==x['documentToken']==z['documentToken']and r['timeOrigin']==x['timeOrigin']==z['timeOrigin']and r['url']==x['url']==z['url']and r['writes']==x['writes']==z['writes']==0 and x['ordinal']<r['ordinal']<z['ordinal']and x['time']<=r['time']<=z['time'],'actual same current source native SELECT document and action clock')
  if i:
   q=relevant[i-1];need(q['ordinal']<r['ordinal']and q['time']<=r['time']and (r['token']==q['token'] if i%2 else r['token']!=q['token']),'actual distinct ordered native source SELECT event tokens')
 asset_frame_check(x,z,relevant,frames)
 return [r['ordinal']for r in relevant]
ASSET_VISITS=[('original-direct','direct'),('original-history','history'),('first-return-physical','physical'),('revisit-direct','direct'),('revisit-history','history'),('return-physical','physical')]
def native_asset_revisit(actions,S,G):
 a=[v for v in actions if v['kind']=='asset'];need([(v['name'],v['target'])for v in a]==ASSET_VISITS,'exact native original direct/history roundtrip and both actual revisits')
 seen={}
 for v in a:
  k=v['name'];asset=v['target'];q=S[v['after']];g=G[v['geometry']];src=q['source']
  need(v['after']==k+':after' and v['geometry']==k+':geometry' and g['name']==v['geometry'] and src['asset']==asset and g['source']==src and q['ordinal']<g['ordinal']<g['afterOrdinal'],'actual native SELECT committed source and exact after-action original geometry receipt')
  need(type(g['mappedImages'])is list and len(g['mappedImages'])=={'direct':0,'history':2,'physical':0}[asset],'actual exact mapped source receipt roster after native asset selection')
  if asset not in seen:seen[asset]=(src['active'],src['roots'][asset]['uuid'],g['mappedImages'])
  else:need(seen[asset]==(src['active'],src['roots'][asset]['uuid'],g['mappedImages']),'actual same original root, mapped material/map/bitmap ownership, raw decode identity and RGBA receipt after full native asset roundtrip')
 return True
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=('asset','view','active','physical','roots','parts','pose','displayPose','motion','moving','serial','generation','selected','anchor','target')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='ne200-physical-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys)and src['ownerMap']==old['ownerMap'],'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 for f in interval(N,x,z,'frames'):
  src=new if f['source']['labelOn']is target else old;source_authority(f['source'],src);need(f['source']['ownerMap']==src['ownerMap'],'actual source checkbox same current independent owner-map renderer')
 names={'labels-off':(False,'controls','Passive large red emergency-form silhouette'),'labels-on':(True,'controls','Passive large red emergency-form silhouette'),'light-glass-labels-off':(False,'beacon','Fixed amber inactive beacon upper dome'),'light-glass-labels-on':(True,'front','Same transparent front documentary window'),'dark-glass-labels-off':(False,'controls','Passive large red emergency-form silhouette'),'dark-glass-labels-on':(True,'front','Same transparent front documentary window')}
 need(a['name']in names and names[a['name']]==(target,old['view'],old['selected']) and old['asset']=='physical' and not interval(N,x,z,'arms'),'exact current native source label preference named purpose and selected owner')
 if a['name'] in ('labels-off','labels-on'):
  need(x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target,'actual source selected passive cap hide and restore label')
 if not target:need(z['layout']['label']['visible'] is False,'actual source label disabled hides all source panel')

 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'ne200-physical-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early,E=E)
 elif k in ('view','reset'):
  e=single_click(rows,'ne200-physical-doc-reset') if k=='reset' else single_click(rows,view=a['target']);old=x['source'];end=z['source'];need(k!='reset' or a['target']=='overview','actual source reset only overview')
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  canonicalTarget=E['cameraPlans'][old['asset']][a['target']]['target']
  # Current exact OrbitControls update can produce a binary64 final target
  # one ULP from the source named plan. Bind that actual current target to
  # the native camera and independent source plan before exact authority.
  need(type(end['target'])is list and len(end['target'])==3 and all(num(v)for v in end['target'])and end['target']==z['camera']['target'] and near(end['target'],canonicalTarget,1e-12),'actual source named camera target canonical within finite native binary64 roundtrip and exact current camera target')
  expectedView=dict(old,view=a['target'],serial=old['serial']+1,target=end['target'])
  source_authority(end,expectedView);need(end['ownerMap']==old['ownerMap'],'actual source named camera cannot substitute owner map')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']==('ne200-physical-doc-reset'if k=='reset'else'ne200-physical-doc-view-'+a['target']) and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==(None if k=='reset'else a['target']) and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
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
  e=single_click(rows,'themeToggle');need(z['theme']==a['target']!=x['theme']and z['source']['pose']==x['source']['pose'],'actual source native site theme only')
  source_authority(z['source'],x['source']);need(z['source']['ownerMap']==x['source']['ownerMap'],'actual site theme preserves current independent source owner map')
  for q in rows:
   if q['id']=='themeToggle'and q['type']=='click':
    source_authority(q['source'],x['source']);need(q['source']['ownerMap']==x['source']['ownerMap'],'actual theme click source authority')
  for f in interval(N,x,z,'frames'):
   source_authority(f['source'],x['source']);need(f['source']['ownerMap']==x['source']['ownerMap'],'actual theme redraw only same current source authority')
  w=interval(N,x,z,'themeWrites');need(len(w)==1 and w[0]['area']=='local'and w[0]['key']=='bts_theme'and w[0]['method']=='setItem'and w[0]['after']==a['target']and 'theme.js' in w[0]['stack'],'actual exact native site theme write only')
 elif k in ('wheel','drag'):
  need(x['source']['pose']==z['source']['pose']and x['source']['active']==z['source']['active'] and not interval(N,x,z,'arms'),'actual native camera gesture without false source physical action')
  if k=='drag':
   source_authority(z['source'],x['source'])
   for q in rows:
    if q['id']==DOC and q['type']in ('pointerdown','pointermove','pointerup','wheel'):source_authority(q['source'],x['source'])
   for f in interval(N,x,z,'frames'):source_authority(f['source'],x['source'])
   v=pointer_pair(rows,a['point']);moves=[r for r in rows if r['stage']=='early'and r['type']=='pointermove'and r['id']==DOC and r['buttons']==1]
   need(len(moves)>=3 and all(r['trusted']is r['targetCurrent']is True and r['pointerId']==v[0]['pointerId']and v[0]['ordinal']<r['ordinal']<v[-1]['ordinal']for r in moves)and math.dist([v[0]['x'],v[0]['y']],[v[-1]['x'],v[-1]['y']])>5 and x['camera']['matrix']!=z['camera']['matrix'],'actual native orthographic drag camera movement')
  else:
   v=[r for r in rows if r['stage']=='early'and r['type']=='wheel'and r['id']==DOC and r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is True and r['pointOwner']==DOC]
   need(len(v)==1 and v[0]['delta'][:2]==a['delta']and x['camera']['projection']!=z['camera']['projection'],'actual native source wheel zoom change')
   early=v[0];old=x['source'];end=z['source'];X=x['camera'];Z=z['camera'];canonical=E['cameraPlans'][old['asset']][old['view']]['target']
   need(old['view']=='overview'and old['target']==X['target']and end['target']==Z['target']and near(old['target'],canonical,1e-12)and near(end['target'],old['target'],1e-12),'actual wheel-only current source target finite binary64 roundtrip, exact native camera endpoints')
   source_authority(end,dict(old,target=end['target']))
   bubble=[q for q in rows if q['type']=='wheel'and q['stage']=='bubble'and q['token']==early['token']]
   need(len(bubble)==1,'exact completed trusted current wheel dispatch');b=bubble[0]
   need(early['phase']==1 and b['phase']==3 and early['trusted']is b['trusted']is early['targetCurrent']is b['targetCurrent']is True and early['pointOwnsCanvas']is b['pointOwnsCanvas']is True and early['pointOwner']==b['pointOwner']==DOC and early['id']==b['id']==DOC and early['delta']==b['delta'] and not early['defaultPrevented'] and b['defaultPrevented']is True and not early['hidden']and not b['hidden']and all(early[f]==b[f]==x[f]==z[f]for f in ('documentToken','timeOrigin','url','writes')),'actual exact same current trusted native wheel event, old early and consumed bubble')
   source_authority(early['source'],old);source_authority(b['source'],end)
   for q in rows:
    if q['id']==DOC and q['type']in ('pointerdown','pointermove','pointerup','wheel'):source_authority(q['source'],end if q['ordinal']>=b['ordinal']else old)
   fs=interval(N,x,z,'frames');inside=[f for f in fs if early['ordinal']<f['ordinal']<f['afterOrdinal']<b['ordinal']]
   need(inside and all(f['after']['draws']>f['before']['draws'] for f in inside),'actual successful source wheel optics draw before native bubble')
   for f in fs:
    src=end if f['ordinal']>early['ordinal']else old;source_authority(f['source'],src);need(f['optics']['target']==src['target'],'actual exact source and native wheel frame target')
   need(inside[-1]['ordinal']==Z['renderOrdinal']and inside[-1]['cameraMatrix']==Z['matrix']and inside[-1]['projection']==Z['projection'],'actual current source wheel last completed frame owns exact native release optics')

 elif k in ('glLose','glRestore'):
  lost=k=='glLose';name='webglcontextlost'if lost else'webglcontextrestored';early=[r for r in rows if r['type']==name and r['stage']=='early'];post=[r for r in rows if r['type']==name and r['stage']=='post-task'];iv=interval(N,x,z,'interventions')
  need(len(early)==len(post)==len(iv)==1 and iv[0]==a['result']and early[0]['token']==post[0]['token']and iv[0]['ordinal']<early[0]['ordinal']<post[0]['ordinal'] and early[0]['trusted']is post[0]['trusted']is early[0]['targetCurrent']is post[0]['targetCurrent']is True and early[0]['context']==post[0]['context']==iv[0]['context']==1 and post[0]['phase']==0 and post[0]['nativeLost']is lost and (not lost or post[0]['defaultPrevented']is True),'actual retained exact native source loss/restore event and completed dispatch')
  need(x['source']['pose']==z['source']['pose']and x['source']['parts']==z['source']['parts']and z['graphics']['nativeLost']is lost,'actual same source dry model held/restored')
  source_authority(z['source'],dict(x['source'],generation=x['source']['generation']+1));need(z['source']['ownerMap']==x['source']['ownerMap'],'actual native context lifecycle only increments source source generation')
  source_authority(early[0]['source'],x['source']);source_authority(post[0]['source'],z['source'])
  need(early[0]['source']['ownerMap']==post[0]['source']['ownerMap']==x['source']['ownerMap'],'actual source native context event exact independent owner map')
  if lost:need(z['graphics']['draws']==x['graphics']['draws'],'no actual current source draw during native loss')
  else:need(z['graphics']['draws']>x['graphics']['draws'],'actual restored current source real redraw')
 else:need(k=='zero','unknown native current source action')
 if k not in ('theme','zero'):need(not interval(N,x,z,'themeWrites'),'no unrelated native theme writes')
 if k not in ('ray',):need(not interval(N,x,z,'hits'),'no unconsumed native source physical ray')
def zero_check(a,x,y,z):
 X=x['layout']['canvas']['inline'];Y=y['layout']['canvas']['inline'];Z=z['layout']['canvas']['inline']
 need(X==Z and a['originalStyle']==X['attribute']and Y['height']=='0px'and Y['heightPriority']=='important'and Y['touchAction']==X['touchAction']and Y['touchPriority']==X['touchPriority']and Y['length']==X['length']+int(not X['height']),'exact actual native source original style custody and only zero-height stimulus')
 need(x['source']['pose']==y['source']['pose']==z['source']['pose']and x['source']['parts']==y['source']['parts']==z['source']['parts']and y['graphics']['draws']==x['graphics']['draws']and z['graphics']['draws']>y['graphics']['draws']and not y['graphics']['nativeLost'],'actual zero source viewport no draw/no source change, recovered actual current draw')
 source_authority(y['source'],x['source']);source_authority(z['source'],x['source']);need(x['source']['ownerMap']==y['source']['ownerMap']==z['source']['ownerMap'],'actual zero source viewport preserves independent owner map, full source authority')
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
ORIGINAL_PNGS=[('a23081b9fc1ba1f7570e69e4cb4fc68975f8d9cf63b3586af57d2c89b8c5ea2f',6596,555,90,'history','mesh_22',[49]),('64a38559ce32e1162db8b2dd07e5619eac932a1637c630316c72b66a24e60314',6248,588,110,'history','mesh_35',[96])]
def map_palettes(E):
 e=E['source']['embedded'];need(len(e)==len(ORIGINAL_PNGS)==2,'exact two original source texture roster')
 for i,(sha,n,w,h,asset,name,path) in enumerate(ORIGINAL_PNGS):
  v=e[i];b=base64.b64decode(v['base64'],validate=True);need(v['bytes']==len(b)==n and v['sha256']==SHA(b)==sha and v['mimeType']=='image/png' and v['asset']==asset and v['index']==i and v['owners']==[dict(name=name,path=path)] and not v['physicalOwners'],'exact immutable original source PNG bytes and owner')
  with Image.open(io.BytesIO(b))as im:need(im.size==(w,h),'exact original source PNG dimensions')
  g=[r for r in E['states'][asset]['geometry']if r['path']==path];need(len(g)==1 and g[0]['name']==name and any(m['map'] and m['map']['width']==w and m['map']['height']==h for m in g[0]['material']),'exact original source mapped mesh owner and dimensions')
 return True
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source,c):
 v=ray['renderSurface'];depth=ray['renderDepth']
 if v is None:need(depth is None,'exact source visual no-hit has no rendered depth');return None
 need(num(depth)and .002<=depth<=12 and c['near']==.002 and c['far']==12 and isinstance(v['world'],list)and len(v['world'])==3 and all(num(x)for x in v['world']),'actual exact independent display source intersection inside camera clip, not native raw ray')
 predicted=-sum((v['world'][k]-c['position'][k])*c['matrix'][8+k]for k in range(3));exact(depth,predicted,'exact independently derived source visual camera-space depth')
 row=rows[tuple(v['path'])]
 if not opaque_row(row):return None
 # Current NE200 explicitly assigns the same clipping interval to
 # native source Raycaster. Independent renderer surface and actual
 # native visible owner must agree for opaque foreground credit.
 if not ray['surface'] or not ray['hit'] or ray['surface']['path']!=v['path'] or ray['hit']['path']!=v['path']:return None
 return tuple(v['path'])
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


GLASS_MAT=[{'name':'Smoked clear documentary access window','color':'c1d1d2','metalness':0,'roughness':.18,'transparent':True,'opacity':.13,'depthWrite':False,'side':2,'map':None}]
GLASS_FRONT=(3,2);GLASS_RIGHT=(1,12);GLASS_LEFT=(1,3)
GLASS_NAMES={GLASS_FRONT:'Same transparent front documentary window',GLASS_RIGHT:'Fixed side smoked clear glass 1',GLASS_LEFT:'Fixed side smoked clear glass -1'}
def glass_blends(back,shades):
 # Actual same transparent DoubleSide source box: two visible passes per
 # pane, exact source opacity. Admit encoded and linear framebuffer source
 # over, not one-pass, arbitrary tint, or silently opaque treatment.
 e=tuple(back);l=[srgb_linear(k)for k in back]
 for shade in shades:
  e=tuple(.87*a+.13*b for a,b in zip(e,shade))
  l=[.87*a+.13*srgb_linear(b)for a,b in zip(l,shade)]
 return tuple(round(v)for v in e),tuple(round(255*(12.92*z if z<=.0031308 else 1.055*z**.41666-.055))for z in l)
def source_glass_color(bare,glazed,shades,frontBack=None):
 for q in glass_blends(bare,shades):
  want=[a-b for a,b in zip(q,bare)];actual=[a-b for a,b in zip(glazed,bare)]
  if frontBack is not None and len(shades)==2 and distance(bare,frontBack)<=2 and any(v[0]-frontBack[0] in (-3,-2) and max(abs(v[i]-frontBack[i])for i in (1,2))<=2 for v in glass_blends(frontBack,shades)):
   if want[0] in (-3,-2,-1) and -4<=actual[0]<=-1 and abs(actual[0]-want[0])<=1 and abs(actual[1]-want[1])<=1 and abs(actual[2]-want[2])<=1:return True
  if max(map(abs,want))>=3 and distance(glazed,q)<=2 and any(abs(d)>=3 and d*a>=abs(d)*max(1,abs(d)-2)for d,a in zip(want,actual)) and all(abs(d)<3 or d*a>=0 for d,a in zip(want,actual)):return True
 return False
def layer_unique(q):
 ans=[]
 for v in q['layers']:
  if ans and ans[-1]['path']==v['path'] and near(ans[-1]['world'],v['world'],1e-9):continue
  ans.append(v)
 return ans
def layer_shades(q,paths,rows,c):
 layers=layer_unique(q);need(len(layers)>=len(paths) and [tuple(v['path'])for v in layers[:len(paths)]]==list(paths) and q['renderSurface'] and q['hit'] and tuple(q['renderSurface']['path'])==tuple(q['hit']['path'])==paths[0],'actual exact native/renderer nearest source pane and independent ordered source layers')
 need(raster_owner(q,rows,{},c) is None,'actual source transparent never opaque geometry credit')
 V=[-x for x in q['direction']];need(near(sum(x*x for x in V),1,1e-8),'actual finite unit independent glass ray')
 shades=[]
 for i in range(0,len(paths),2):
  a,b=layers[i:i+2];path=paths[i];N=a['rawWorldNormal'];R=b['rawWorldNormal'];F=a['worldNormal'];G=b['worldNormal']
  need(rows[path]['name']==GLASS_NAMES[path]and rows[path]['material']==GLASS_MAT and near(N,[-v for v in R],1e-8)and near(F,G,1e-8)and near(sum(v*v for v in F),1,1e-8)and sum(x*y for x,y in zip(F,V))>0 and math.dist(a['world'],b['world'])>.0028,'actual two finite-thickness opposite indexed source surfaces for exact same pane')
  shades.extend(source_shader_rgb('c1d1d2',0,.18,n,V)for n in (F,G))
 return layers,shades
def opaque_shade(ray,row):
 h=ray['hit'];need(h and opaque_row(row)and len(row['material'])==1,'actual independent source opaque shade owner')
 m=row['material'][0];N=h['worldNormal'];need(near(sum(v*v for v in N),1,1e-8),'actual independent normalized opaque backing source normal')
 return source_shader_rgb(m['color'],m['metalness'],m['roughness'],N,[-v for v in ray['direction']])
def same_source_ray(a,b):
 need(near(a['origin'],b['origin'],1e-9)and near(a['direction'],b['direction'],1e-9),'same actual independent source ray origin and direction across pane peer')
def front_glass_ray(a,b,path,rows,other,c):
 same_source_ray(a,b);ls,shades=layer_shades(a,(GLASS_FRONT,GLASS_FRONT),rows,c);ls2=layer_unique(b)
 need(len(ls)>=3 and ls2 and tuple(ls[2]['path'])==tuple(ls2[0]['path'])==path and b['hit'] and tuple(b['hit']['path'])==path and raster_owner(b,other,{},c)==path and ls[2]['face']==ls2[0]['face']==b['hit']['face']and near(ls[2]['world'],ls2[0]['world'],1e-8)and near(ls[2]['world'],b['hit']['world'],1e-8)and near(ls[2]['worldNormal'],b['hit']['worldNormal'],1e-8)and rows[path]==other[path],'actual source front pane opens, same independent indexed backing face and unchanged source mesh')
 return opaque_shade(b,other[path]),shades
def side_glass_ray(a,rows,c):
 ls,shades=layer_shades(a,(GLASS_RIGHT,GLASS_RIGHT,GLASS_LEFT,GLASS_LEFT),rows,c)
 need(len(ls)==4,'actual exact fixed two transparent side panes and independent true matte behind, no opaque backdrop')
 return shades
@functools.lru_cache(maxsize=12)
def _glass_probe_cache(payload):return oracle(['--glass-probes'],json.loads(payload))
def glass_probes(kind,c):
 r=c['rect'];return _glass_probe_cache(json.dumps(dict(kind=kind,rect={k:r[k]for k in ('x','y','width','height')},camera={k:c[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom')}),sort_keys=True,separators=(',',':')))
def exact_glass_pair_source(kind,x,g,z,h):
 a=x['source'];b=z['source'];c=x['camera'];d=z['camera']
 need(kind in ('front','side')and a['asset']==b['asset']=='physical' and a['view']==b['view']==kind and a['pose']==a['displayPose']==ZERO and b['pose']==b['displayPose']==(OPEN if kind=='front'else ZERO) and x['ordinal']<z['ordinal'] and a['labelOn'] is b['labelOn'] is False and not x['layout']['label']['visible'] and not z['layout']['label']['visible'] and all(x[k]==z[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes')) and all(a[k]==b[k]for k in ('asset','active','physical','roots','ownerMap','generation','target')),'actual same current native source glass pair authority and registered label-free canvas')
 need((x['theme']==z['theme'] in ('light','dark')) if kind=='front'else (x['theme'],z['theme'])==('light','dark'),'actual front same-theme paired opening or fixed side opposite native themes')
 same_parts(a,b)
 for k in ('scene','camera','context','rect','scroll','backing','pixelRatio','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):exact(c[k],d[k],'actual same exact native glass peer current camera/backing/viewport '+k)
 need(c['currentCanvas'] is d['currentCanvas'] is True and not c['nativeLost'] and not d['nativeLost'],'actual native same current GL context')
 rows={tuple(q['path']):q for q in g['meshes']};other={tuple(q['path']):q for q in h['meshes']};need(set(rows)==set(other),'actual same native source mesh roster across pane peer')
 for path,name in GLASS_NAMES.items():
  q=rows[path];p=other[path];need(q['name']==p['name']==name and q['owner']==p['owner']==('door'if path==GLASS_FRONT else'shell')and q['material']==p['material']==GLASS_MAT and q['visible'] is p['visible'] is q['ancestorVisible'] is p['ancestorVisible'] is True and all(q[k]==p[k]for k in ('path','uuid','parentUUID','position','normal','uv','index')),'actual retained exact three transparent indexed source meshes')
  need((q['matrix']!=p['matrix']) if kind=='front'and path==GLASS_FRONT else q==p,'actual only retained source front pane rigid movement, side fixed')
 return rows,other
def glass_region(p,r,im,seen):
 X,Y=p['center'];pts=[tuple(q)for q in p['pixels']];need(set(pts)=={(X+i,Y+j)for i in range(-2,3)for j in range(-2,3)}and len(pts)==25 and not seen.intersection(pts) and all(0<=u<im.width and 0<=v<im.height for u,v in pts)and p['subpixelPairs']==100 and near(p['points'],[[u+.5-r['x'],v+.5-r['y']]for u,v in pts],1e-9),'exact contiguous 25 current source-registered dense pixels and independent fixed corner samples')
 seen.update(pts);return pts
def dense_glass_credit(ok,p):
 X,Y=p['center'];need(sum(ok.values())>=20 and all(sum(ok[(X+i,Y+j)]for i in range(-2,3))>=3 for j in range(-2,3)) and all(sum(ok[(X+i,Y+j)]for j in range(-2,3))>=3 for i in range(-2,3)),'actual dense signed source-specific translucent contribution in every independent 5×5 source region, no sparse pixel/tint credit')
 return sum(ok.values())
def glass_world_roster(kind,patches):
 expected=([[x,y,.304]for y in (.48,.64,.70)for x in (-.22,-.04,.20)]if kind=='front'else [[.3825,y,z]for y in (.59,.65,.75)for z in (-.22,-.13,.02)] if kind=='side'else None)
 need(expected is not None and [p['sourceWorld']for p in patches]==expected,'exact nine deterministic independent source pane regions, shifted lower row clears left gasket without changing source or native palette')
 return True
def source_glass_pair(kind,im,x,g,peer,z,h):
 rows,other=exact_glass_pair_source(kind,x,g,z,h);c=x['camera'];r=c['rect'];R=glass_probes(kind,c);need(R['kind']==kind and R['view']==kind and R['asset']=='physical'and R['rect']=={k:r[k]for k in ('x','y','width','height')}and im.size==peer.size,'actual exact current source-only pane probe camera')
 need(len(R['patches'])==9 and len(R['controls'])==3,'exact nine distributed source pane patches and independent exterior controls');glass_world_roster(kind,R['patches'])
 seen=set();world=[];total=0
 for p in R['patches']:
  path=tuple(p['path']);back=tuple(p['backingPath'])if p['backingPath']is not None else None
  need(path==(GLASS_FRONT if kind=='front'else GLASS_RIGHT) and p['name']==GLASS_NAMES[path] and (back is not None and p['backingName']==rows[back]['name'] if kind=='front'else back is None and p['backingName'] is None),'exact independent source pane and physical backing roster')
  pts=glass_region(p,r,im,seen);need(len(p['closed'])==25 and len(p['subpixelClosed'])==100 and len(p['opened'])==(25 if kind=='front'else 0) and len(p['subpixelOpened'])==(100 if kind=='front'else 0),'exact independent all source center and four fixed corner rays for every dense source patch')
  world.append(p['sourceWorld']);ok={}
  if kind=='front':
   for a,b in zip(p['subpixelClosed'],p['subpixelOpened']):front_glass_ray(a,b,back,rows,other,c)
   for pt,a,b in zip(pts,p['closed'],p['opened']):
    B,G=front_glass_ray(a,b,back,rows,other,c);bare=peer.getpixel(pt);glazed=im.getpixel(pt);ok[pt]=distance(bare,B)<=2 and source_glass_color(bare,glazed,G,frontBack=B)
  else:
   for a in p['subpixelClosed']:side_glass_ray(a,rows,c)
   for pt,a in zip(pts,p['closed']):
    G=side_glass_ray(a,rows,c);ok[pt]=source_glass_color(matte_rgb('light'),im.getpixel(pt),G) and source_glass_color(matte_rgb('dark'),peer.getpixel(pt),G)
    if ok[pt]:need(distance(im.getpixel(pt),peer.getpixel(pt))>8,'actual two fixed source pane transmission retains different peer matte, no opaque replacement')
  total+=dense_glass_credit(ok,p)
 need(all(math.dist(a,b)>.018 for i,a in enumerate(world)for b in world[i+1:]),'actual source-world distributed nine distinct glass regions, not a single fragment')
 controls=R['controls'];need(collections.Counter(p['path']is None for p in controls)=={True:1,False:2},'exact genuine exterior independent source matte and two stationary opaque controls')
 for p in controls:
  pts=glass_region(p,r,im,seen);path=tuple(p['path'])if p['path']is not None else None
  A=p['closed'];B=p['opened'];ac=p['subpixelClosed'];bc=p['subpixelOpened'];need(len(A)==25 and len(ac)==100 and len(B)==(25 if kind=='front'else 0) and len(bc)==(100 if kind=='front'else 0),'exact all exterior source control center/corner ray roster')
  if kind=='front':
   for a,b in zip(A+ac,B+bc):same_source_ray(a,b);need(a['renderSurface']==b['renderSurface'] and a['hit']==b['hit'],'actual unchanged native peer exterior source ray')
  if path is None:
   need(p['name'] is None and all(a['renderSurface'] is a['hit'] is None for a in A+ac+B+bc),'actual pure exterior source matte independently no indexed source hit')
   need(all(distance(im.getpixel(pt),matte_rgb(x['theme']))<=3 and distance(peer.getpixel(pt),matte_rgb(z['theme']))<=3 for pt in pts),'actual exact untouched exterior matte peer colors, no whole-frame tint')
   if kind=='front':need(all(im.getpixel(pt)==peer.getpixel(pt)for pt in pts),'actual unchanged same-theme exterior true matte')
  else:
   need(rows[path]==other[path] and p['name']==rows[path]['name']and opaque_row(rows[path]) and all(raster_owner(a,rows,{},c)==path for a in A+ac+B+bc),'actual same independent source exterior opaque control geometry')
   for pt,a in zip(pts,A):
    col=opaque_shade(a,rows[path]);need(im.getpixel(pt)==peer.getpixel(pt) and distance(im.getpixel(pt),col)<=2,'actual unchanged opaque exterior source control pixel demonstrates no global tint')
 return total
# Finite exact second official current native source bridge shade scopes.
# These source-owned points are never eligible by RGB alone. All are
# independently same opaque indexed source, exact current light peer,
# exact 20 source rays and per-pixel analytic r182 shader. True coincident
# dark matte is explicitly unobservable, excluded from dark denominator.
NE200_SHADE_SCOPES={
 ("drum",253):dict(view="drum",rect=(26,193.296875,253,458),pose=(1,0),path=(5,4),V=(0.1586692176528866,0.010577947843525786,0.9872751320624057),points={
  (39,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131313",0.013247010913659207),
  (39,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012933141264487191),
  (39,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933141264487191),
  (40,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933425417018474),
  (41,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933709540772442),
  (42,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012933993635747432),
  (42,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933993635747432),
  (43,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012934277701940333),
  (44,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293456173935048),
  (45,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012934845747975432),
  (45,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012934845747975432),
  (46,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935129727813077),
  (47,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293541367886164),
  (48,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012935697601118568),
  (48,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935697601118568),
  (49,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935981494581306),
  (50,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936265359249521),
  (51,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131313",0.013249996635211314),
  (51,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012936549195119773),
  (51,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936549195119773),
  (52,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936833002191173),
  (53,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937116780460056),
  (54,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012937400529925092),
  (54,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937400529925092),
  (55,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937684250585058),
  (56,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937967942437512),
  (57,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012938251605480566),
  (57,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938251605480566),
  (58,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938535239711446),
  (59,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938818845128486),
  (60,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012939102421730131),
  (60,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939102421730131),
  (61,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939385969513495),
  (62,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939669488477024),
  (63,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012939952978618496),
  (63,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939952978618496),
  (64,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131312",0.013253226136200613),
  (64,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012940236439936914),
  (64,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940236439936914),
  (65,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940519872429612),
  (66,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940803276092594),
  (67,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012941086650926859),
  (67,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941086650926859),
  (68,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941369996929075),
  (69,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941653314097024),
  (70,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294193660242926),
  (70,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294193660242926),
  (71,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942219861923454),
  (72,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942503092577495),
  (73,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012942786294389164),
  (73,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942786294389164),
  (74,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943069467357016),
  (75,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943352611478165),
  (76,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012943635726750724),
  (76,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943635726750724),
  (77,466):((40,41,39),(40,41,39),"1313131313131313131313131313131313131312",0.013256450401787134),
  (77,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012943918813173916),
  (77,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943918813173916),
  (78,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944201870745076),
  (79,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944484899460984),
  (80,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294476789932164),
  (80,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294476789932164),
  (81,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945050870323493),
  (82,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945333812464987),
  (83,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012945616725744347),
  (83,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945616725744347),
  (84,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294589961015935),
  (85,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946182465708),
  (86,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012946465292387077),
  (86,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946465292387077),
  (87,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946748090196913),
  (88,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947030859134623),
  (89,466):((40,41,39),(40,41,39),"1313131313131313131313131313131313131312",0.013259421997055876),
  (89,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012947313599197319),
  (89,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947313599197319),
  (90,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947596310382892),
  (91,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947878992690454),
  (92,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012948161646117451),
  (92,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948161646117451),
  (93,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948444270662218),
  (94,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948726866321869),
  (95,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012949009433095515),
  (95,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949009433095515),
  (96,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294929197098027),
  (97,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949574479974468),
  (98,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294985696007589),
  (98,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294985696007589),
  (99,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950139411282868),
  (100,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950421833592962),
  (101,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295070422700384),
  (101,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01295070422700384),
  (102,466):((40,41,39),(40,41,39),"1212131313121313131213131312131313131312",0.013262636184553811),
  (102,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012950986591515168),
  (102,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950986591515168),
  (103,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951268927123727),
  (104,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951551233826741),
  (105,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295183351162299),
  (105,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01295183351162299),
  (106,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012952115760510918),
  (107,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295239798048764),
  (108,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295268017155271),
  (108,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295268017155271),
  (109,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295296233370169),
  (110,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953244466934466),
  (111,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012953526571248153),
  (111,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953526571248153),
  (112,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295380864664164),
  (113,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954090693111375),
  (114,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012954372710656581),
  (114,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954372710656581),
  (115,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012954654699275037),
  (115,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954654699275037),
  (116,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.0129549366589643),
  (117,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955218589723483),
  (118,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295550049154881),
  (118,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295550049154881),
  (119,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955782364439616),
  (120,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295606420839357),
  (121,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012956346023408116),
  (121,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956346023408116),
  (122,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295662780948248),
  (123,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956909566613994),
  (124,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295719129479933),
  (124,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295719129479933),
  (125,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957472994039043),
  (126,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957754664329135),
  (127,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012958036305668497),
  (127,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958036305668497),
  (128,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958317918054463),
  (129,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958599501485368),
  (130,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295888105595977),
  (130,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295888105595977),
  (131,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959162581475114),
  (132,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959444078029736),
  (133,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295972554562086),
  (133,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295972554562086),
  (134,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960006984246375),
  (135,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960288393905617),
  (136,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01296056977459592),
  (136,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01296056977459592),
  (137,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960851126314843),
  (138,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961132449061274),
  (139,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012961413742831773),
  (139,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961413742831773),
  (140,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012961695007625895),
  (140,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961695007625895),
  (141,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961976243440754),
  (142,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962257450274572),
  (143,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012962538628125242),
  (143,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962538628125242),
  (144,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962819776990653),
  (145,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963100896869584),
  (146,467):((37,39,36),(37,39,36),"1312131313121313131213131312131313131313",0.012963381987759703),
  (146,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963381987759703),
  (147,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963663049658125),
  (148,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963944082563073),
  (149,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012964225086473546),
  (149,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964225086473546),
  (150,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964506061386993),
  (151,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964787007301415),
  (152,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012965067924214813),
  (152,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012965067924214813),
  (153,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965348812124744),
  (154,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965629671029877),
  (155,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.01296591050092799),
  (155,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296591050092799),
  (156,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966191301817198),
  (157,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296647207369539),
  (158,467):((37,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012966752816560123),
  (158,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966752816560123),
  (159,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967033530409955),
  (160,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296731421524322),
  (161,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012967594871056809),
  (161,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967594871056809),
  (162,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967875497849946),
  (163,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296815609561941),
  (164,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.01296843666436387),
  (164,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296843666436387),
  (165,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.012968717204082436),
  (165,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.012968717204082436),
  (166,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296899771477067),
  (167,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969278196428236),
  (168,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.012969558649053026),
  (168,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969558649053026),
  (169,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969839072642486),
  (170,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970119467195618),
  (171,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012970399832709423),
  (171,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970399832709423),
  (172,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970680169182014),
  (173,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970960476611837),
  (174,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012971240754996338),
  (174,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012971240754996338),
  (175,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297152100433463),
  (176,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012971801224623825),
  (177,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012972081415861592),
  (177,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972081415861592),
  (178,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012972361578047265),
  (178,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972361578047265),
  (179,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972641711176514),
  (180,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972921815250005),
  (181,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.01297320189026463),
  (181,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297320189026463),
  (182,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973481936217945),
  (183,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973761953108731),
  (184,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012974041940934544),
  (184,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974041940934544),
  (185,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974321899694163),
  (186,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297460182938348),
  (187,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012974881730002608),
  (187,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974881730002608),
  (188,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975161601549434),
  (189,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975441444020963),
  (190,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012975721257416306),
  (190,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975721257416306),
  (191,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012976001041732577),
  (192,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012976280796966999),
  (193,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.01297656052312024),
  (193,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297656052312024),
  (194,468):((35,36,34),(35,36,34),"1313131313131313131313131312131313131312",0.012976840220187968),
  (195,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012977119888169297),
  (196,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.01297739952706145),
  (196,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.01297739952706145),
  (197,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012977679136863096),
  (198,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.01297795871757268),
  (199,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012978238269186981),
  (199,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978238269186981),
  (200,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978517791705113),
  (201,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978797285123522),
  (202,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012979076749442209),
  (202,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979076749442209),
  (203,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012979356184658397),
  (203,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979356184658397),
  (204,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.0129796355907702),
  (205,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979914967775175),
  (206,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012980194315671212),
  (206,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012980194315671212),
  (207,468):((35,36,34),(35,36,34),"1212131313121213131212131312121313131312",0.012980473634456646),
  (208,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012980752924130479),
  (209,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.012981032184689045),
  (209,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981032184689045),
  (210,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981311416131902),
  (211,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981590618455607),
  (212,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.012981869791659162),
  (212,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981869791659162),
  (213,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012982148935740456),
  (214,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982428050697159),
  (215,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012982707136528271),
  (215,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982707136528271),
  (216,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012982986193229462),
  (216,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982986193229462),
  (217,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983265220801399),
  (218,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983544219241638),
  (219,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012983823188546628),
  (219,468):((35,36,34),(35,36,34),"1212121313121213131212131312121213121212",0.012983823188546628),
  (220,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984102128715813),
  (221,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984381039746196),
  (222,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012984659921636554),
  (222,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984659921636554),
  (223,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984938774385557),
  (224,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298521759798954),
  (225,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.01298549639244806),
  (225,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298549639244806),
  (226,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012985775157758006),
  (227,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986053893917493),
  (228,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012986332600926187),
  (228,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986332600926187),
  (229,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986611278779536),
  (230,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298688992747743),
  (231,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012987168547017425),
  (231,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012987168547017425),
  (232,468):((35,36,34),(35,36,34),"1212121213121212121212121212121212121212",0.012987447137397523),
  (233,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298772569861617),
  (234,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012988004230670036),
  (234,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012988004230670036),
  (235,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012988282733558565),
  (236,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298856120727887),
  (237,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.01298883965182962),
  (237,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298883965182962),
  (238,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298911806720926),
  (239,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989396453414126),
  (240,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012989674810443108),
  (240,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989674810443108),
  (241,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012989953138295318),
  (241,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989953138295318),
 }),
 ("drum",323):dict(view="drum",rect=(26,193.421875,323,458),pose=(1,0),path=(5,4),V=(0.1586692176528866,0.010577947843525786,0.9872751320624057),points={
  (74,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131313",0.013247010913659207),
  (74,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012933141264487191),
  (74,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933141264487191),
  (75,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933425417018474),
  (76,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933709540772442),
  (77,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012933993635747432),
  (77,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012933993635747432),
  (78,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012934277701940333),
  (79,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293456173935048),
  (80,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012934845747975432),
  (80,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012934845747975432),
  (81,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935129727813077),
  (82,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293541367886164),
  (83,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012935697601118568),
  (83,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935697601118568),
  (84,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935981494581306),
  (85,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936265359249743),
  (86,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012936549195119773),
  (86,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936549195119773),
  (87,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936833002191173),
  (88,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937116780460056),
  (89,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01293740052992498),
  (89,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293740052992498),
  (90,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293768425058528),
  (91,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131313",0.013251239370322243),
  (91,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012937967942437512),
  (91,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937967942437512),
  (92,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938251605480566),
  (93,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938535239711557),
  (94,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012938818845128486),
  (94,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938818845128486),
  (95,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939102421730131),
  (96,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939385969513495),
  (97,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012939669488477024),
  (97,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939669488477024),
  (98,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939952978618496),
  (99,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940236439936914),
  (100,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012940519872429612),
  (100,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940519872429612),
  (101,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940803276092483),
  (102,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294108665092697),
  (103,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012941369996929075),
  (103,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941369996929075),
  (104,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941653314097135),
  (105,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294193660242926),
  (106,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012942219861923343),
  (106,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942219861923343),
  (107,466):((40,41,39),(40,41,38),"1313131313131313131313131313131313131312",0.013255210919440041),
  (107,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012942503092577495),
  (107,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942503092577495),
  (108,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942786294389164),
  (109,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943069467357016),
  (110,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012943352611478276),
  (110,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943352611478276),
  (111,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943635726750724),
  (112,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943918813173916),
  (113,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012944201870745187),
  (113,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944201870745187),
  (114,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944484899460984),
  (115,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294476789932164),
  (116,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012945050870323493),
  (116,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945050870323493),
  (117,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945333812464987),
  (118,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945616725744347),
  (119,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294589961015935),
  (119,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294589961015935),
  (120,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946182465708),
  (121,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946465292387077),
  (122,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012946748090196802),
  (122,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946748090196802),
  (123,466):((40,41,39),(40,41,39),"1313131313131313131313131313131313131312",0.013259174534683837),
  (123,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012947030859134623),
  (123,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947030859134623),
  (124,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947313599197208),
  (125,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947596310382892),
  (126,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012947878992690454),
  (126,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947878992690454),
  (127,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948161646117451),
  (128,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948444270662218),
  (129,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012948726866321869),
  (129,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948726866321869),
  (130,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949009433095515),
  (131,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294929197098027),
  (132,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012949574479974468),
  (132,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949574479974468),
  (133,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294985696007589),
  (134,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950139411282868),
  (135,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012950421833592962),
  (135,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950421833592962),
  (136,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01295070422700395),
  (137,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950986591515279),
  (138,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012951268927123727),
  (138,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951268927123727),
  (139,466):((40,41,39),(40,41,39),"1212131313121313131213131312131313131312",0.013263130209423601),
  (139,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012951551233826741),
  (139,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951551233826741),
  (140,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951833511623101),
  (141,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012952115760510918),
  (142,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012952397980487751),
  (142,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012952397980487751),
  (143,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012952680171552378),
  (144,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295296233370169),
  (145,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012953244466934466),
  (145,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953244466934466),
  (146,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953526571248042),
  (147,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295380864664164),
  (148,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012954090693111375),
  (148,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954090693111375),
  (149,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954372710656581),
  (150,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954654699274926),
  (151,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.0129549366589643),
  (151,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.0129549366589643),
  (152,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955218589723816),
  (153,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295550049154881),
  (154,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012955782364439616),
  (154,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955782364439616),
  (155,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295606420839357),
  (155,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295606420839357),
  (156,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956346023408227),
  (157,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295662780948248),
  (158,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012956909566613994),
  (158,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956909566613994),
  (159,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295719129479933),
  (160,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957472994039043),
  (161,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012957754664329135),
  (161,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957754664329135),
  (162,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958036305668497),
  (163,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958317918054463),
  (164,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012958599501485368),
  (164,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958599501485368),
  (165,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295888105595977),
  (166,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959162581475003),
  (167,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012959444078029736),
  (167,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959444078029736),
  (168,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295972554562086),
  (169,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960006984246375),
  (170,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012960288393905617),
  (170,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960288393905617),
  (171,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01296056977459592),
  (171,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01296056977459592),
  (172,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960851126314843),
  (173,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961132449061274),
  (174,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012961413742831773),
  (174,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961413742831773),
  (175,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961695007625895),
  (176,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961976243440754),
  (177,467):((37,39,36),(37,39,36),"1213131313131313131313131313131313131313",0.012962257450274461),
  (177,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962257450274461),
  (178,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962538628125242),
  (179,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962819776990653),
  (180,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012963100896869917),
  (180,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963100896869917),
  (181,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963381987759703),
  (182,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963663049658125),
  (183,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012963944082563184),
  (183,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963944082563184),
  (184,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964225086473546),
  (185,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964506061386993),
  (186,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012964787007301415),
  (186,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964787007301415),
  (187,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012965067924214813),
  (188,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012965348812124744),
  (188,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965348812124744),
  (189,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965629671029877),
  (190,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296591050092799),
  (191,467):((37,39,36),(37,39,36),"1212131313121313131213131312131313131313",0.012966191301817198),
  (191,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966191301817198),
  (192,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296647207369539),
  (193,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966752816560123),
  (194,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012967033530410066),
  (194,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967033530410066),
  (195,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296731421524322),
  (196,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967594871056809),
  (197,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012967875497849946),
  (197,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967875497849946),
  (198,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296815609561941),
  (199,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296843666436387),
  (200,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.012968717204082436),
  (200,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.012968717204082436),
  (201,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.012968997714770447),
  (202,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969278196428236),
  (203,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.012969558649052915),
  (203,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969558649052915),
  (204,467):((38,39,36),(38,39,36),"1212121313121213131212131312121213121213",0.012969839072642486),
  (204,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969839072642486),
  (205,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970119467195618),
  (206,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970399832709423),
  (207,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012970680169182125),
  (207,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970680169182125),
  (208,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970960476611837),
  (209,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012971240754996338),
  (210,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.01297152100433463),
  (210,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297152100433463),
  (211,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012971801224623825),
  (212,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972081415861592),
  (213,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012972361578047265),
  (213,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972361578047265),
  (214,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972641711176514),
  (215,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972921815250005),
  (216,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.01297320189026463),
  (216,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297320189026463),
  (217,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973481936217945),
  (218,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973761953108731),
  (219,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012974041940934544),
  (219,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974041940934544),
  (220,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012974321899694052),
  (220,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974321899694052),
  (221,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974601829383814),
  (222,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974881730002608),
  (223,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012975161601549434),
  (223,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975161601549434),
  (224,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975441444020963),
  (225,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975721257416306),
  (226,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012976001041732577),
  (226,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012976001041732577),
  (227,468):((35,36,34),(35,36,34),"1213131313131313131313131313131313131312",0.012976280796966999),
  (228,468):((35,36,34),(35,36,34),"1213131313131313131313131313131313131312",0.012976560523120018),
  (229,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012976840220187968),
  (229,468):((35,36,34),(35,36,34),"1213131313131313131313131312131313131312",0.012976840220187968),
  (230,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012977119888169297),
  (231,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.01297739952706145),
  (232,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012977679136863096),
  (232,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012977679136863096),
  (233,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.01297795871757268),
  (234,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978238269186981),
  (235,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012978517791705113),
  (235,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978517791705113),
  (236,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012978797285123522),
  (236,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012978797285123522),
  (237,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979076749442209),
  (238,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979356184658397),
  (239,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.0129796355907702),
  (239,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.0129796355907702),
  (240,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.012979914967775175),
  (241,468):((35,36,34),(35,36,34),"1212131313121313131213131312131313131312",0.01298019431567099),
  (242,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012980473634456646),
  (242,468):((35,36,34),(35,36,34),"1212131313121213131212131312121313131312",0.012980473634456646),
  (243,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012980752924130479),
  (244,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981032184689045),
  (245,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.012981311416131902),
  (245,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981311416131902),
  (246,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981590618455607),
  (247,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981869791659162),
  (248,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.012982148935740567),
  (248,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131212",0.012982148935740567),
  (249,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121312",0.012982428050697159),
  (250,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982707136528271),
  (251,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012982986193229351),
  (251,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982986193229351),
  (252,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012983265220801399),
  (252,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983265220801399),
  (253,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983544219241638),
  (254,468):((35,36,34),(35,36,34),"1212121313121213131212131312121213121212",0.012983823188546628),
  (255,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012984102128715813),
  (255,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984102128715813),
  (256,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984381039746196),
  (257,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984659921636554),
  (258,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012984938774385668),
  (258,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984938774385668),
  (259,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298521759798954),
  (260,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298549639244806),
  (261,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012985775157758006),
  (261,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012985775157758006),
  (262,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986053893917826),
  (263,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986332600926076),
  (264,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012986611278779647),
  (264,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012986611278779647),
  (265,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.01298688992747743),
  (266,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012987168547017425),
  (267,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012987447137397523),
  (267,468):((35,36,34),(35,36,34),"1212121213121212121212121212121212121212",0.012987447137397523),
  (268,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.01298772569861617),
  (268,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298772569861617),
  (269,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012988004230670036),
  (270,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012988282733558565),
  (271,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012988561207278981),
  (271,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012988561207278981),
  (272,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01298883965182962),
  (273,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989118067209149),
  (274,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012989396453414126),
  (274,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989396453414126),
  (275,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989674810443108),
  (276,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012989953138295318),
  (277,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012990231436967203),
  (277,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012990231436967203),
  (278,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012990509706458542),
  (279,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012990787946765114),
  (280,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012991066157886255),
  (280,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012991066157886255),
  (281,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012991344339820188),
  (282,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01299162249256447),
  (283,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.01299190061611788),
  (283,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.01299190061611788),
  (284,468):((35,36,34),(35,36,34),"1212121212121212121212121212121212121212",0.012992178710477198),
 }),
 ("drum",701):dict(view="drum",rect=(26,193.109375,701,458),pose=(1,0),path=(5,4),V=(0.1586692176528866,0.010577947843525786,0.9872751320624057),points={
  (271,466):((40,41,38),(40,41,38),"1313131313131313131313131313131313131313",0.013249001889878542),
  (271,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01293541367886164),
  (271,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01293541367886164),
  (306,466):((40,41,39),(40,41,39),"1313131313131313131313131313131313131312",0.013257689109141935),
  (306,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012945333812464987),
  (306,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945333812464987),
  (341,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012955218589723483),
  (341,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955218589723483),
  (376,467):((37,39,36),(37,39,36),"1312131313121313131213131312131313131313",0.012965067924214813),
  (376,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012965067924214813),
  (412,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012975161601549434),
  (412,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975161601549434),
  (447,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012984938774385557),
  (447,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984938774385557),
  (272,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935697601118568),
  (273,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012935981494581306),
  (274,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936265359249743),
  (275,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936549195119773),
  (276,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012936833002191173),
  (277,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937116780460056),
  (278,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937400529925092),
  (279,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012937684250585058),
  (280,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.0129379679424374),
  (281,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938251605480566),
  (282,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938535239711557),
  (283,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012938818845128486),
  (284,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939102421730131),
  (285,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939385969513384),
  (286,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939669488476913),
  (287,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012939952978618274),
  (288,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940236439936914),
  (289,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940519872429612),
  (290,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012940803276092594),
  (291,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941086650926859),
  (292,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941369996929297),
  (293,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941653314097024),
  (294,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012941936602429815),
  (295,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942219861923343),
  (296,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942503092577273),
  (297,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012942786294389275),
  (298,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943069467356905),
  (299,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943352611478276),
  (300,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943635726750724),
  (301,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012943918813174138),
  (302,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944201870745187),
  (303,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012944484899461095),
  (304,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294476789932164),
  (305,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945050870323493),
  (274,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012936265359249743),
  (277,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012937116780460056),
  (280,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.0129379679424374),
  (283,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012938818845128486),
  (286,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012939669488476913),
  (289,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012940519872429612),
  (292,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012941369996929297),
  (295,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012942219861923343),
  (298,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012943069467356905),
  (301,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012943918813174138),
  (304,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294476789932164),
  (307,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012945616725743792),
  (308,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294589961015935),
  (309,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294618246570789),
  (310,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946465292387077),
  (311,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012946748090196802),
  (312,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947030859134623),
  (313,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947313599197208),
  (314,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947596310382892),
  (315,468):((34,35,33),(34,35,33),"1313131313131313131313131313131313131313",0.012947878992690565),
  (316,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948161646117451),
  (317,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948444270662218),
  (318,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012948726866321869),
  (319,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949009433095515),
  (320,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949291970980159),
  (321,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012949574479974468),
  (322,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01294985696007589),
  (323,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950139411282757),
  (324,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950421833592962),
  (325,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01295070422700395),
  (326,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012950986591515279),
  (327,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951268927123949),
  (328,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.01295155123382663),
  (329,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012951833511623101),
  (330,468):((34,36,33),(34,35,33),"1313131313131313131313131313131313131313",0.012952115760510918),
  (331,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295239798048764),
  (332,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295268017155271),
  (333,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012952962333701579),
  (334,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953244466934355),
  (335,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012953526571248042),
  (336,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295380864664164),
  (337,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954090693111486),
  (338,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295437271065647),
  (339,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954654699274926),
  (340,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012954936658964189),
  (309,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.01294618246570789),
  (312,467):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.012947030859134623),
  (315,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012947878992690565),
  (318,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012948726866321869),
  (321,467):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.012949574479974468),
  (324,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012950421833592962),
  (327,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012951268927123949),
  (330,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012952115760510918),
  (333,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012952962333701579),
  (336,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295380864664164),
  (339,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012954654699274926),
  (342,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955500491548921),
  (343,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012955782364439727),
  (344,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295606420839357),
  (345,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956346023408227),
  (346,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295662780948248),
  (347,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012956909566613994),
  (348,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295719129479933),
  (349,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957472994039043),
  (350,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012957754664329024),
  (351,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958036305668497),
  (352,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958317918054352),
  (353,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012958599501485368),
  (354,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01295888105595977),
  (355,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959162581475003),
  (356,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959444078029403),
  (357,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012959725545620748),
  (358,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960006984246375),
  (359,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960288393905395),
  (360,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.01296056977459592),
  (361,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012960851126314843),
  (362,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961132449061274),
  (363,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961413742831773),
  (364,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961695007625895),
  (365,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012961976243440754),
  (366,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962257450274461),
  (367,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962538628125242),
  (368,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012962819776990764),
  (369,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963100896869917),
  (370,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963381987759703),
  (371,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963663049658125),
  (372,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012963944082563073),
  (373,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964225086473546),
  (374,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964506061386993),
  (375,468):((34,36,33),(34,36,33),"1313131313131313131313131313131313131313",0.012964787007301415),
  (344,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.01295606420839357),
  (347,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012956909566613994),
  (350,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012957754664329024),
  (353,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012958599501485368),
  (356,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012959444078029403),
  (359,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012960288393905395),
  (362,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012961132449061274),
  (365,467):((37,39,36),(37,39,36),"1313131313131313131313131313131313131313",0.012961976243440754),
  (368,467):((37,39,36),(37,39,36),"1313131313131313131313131312131313131313",0.012962819776990764),
  (371,467):((37,39,36),(37,39,36),"1312131313121313131213131312131313131313",0.012963663049658125),
  (374,467):((37,39,36),(37,39,36),"1312131313121313131213131312131313131313",0.012964506061386993),
  (377,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965348812124744),
  (378,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012965629671029766),
  (379,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296591050092799),
  (380,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966191301817198),
  (381,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296647207369539),
  (382,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012966752816560123),
  (383,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967033530409955),
  (384,468):((34,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.01296731421524322),
  (385,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967594871057031),
  (386,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131313",0.012967875497849946),
  (387,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296815609561941),
  (388,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.01296843666436387),
  (389,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.012968717204082547),
  (390,468):((35,36,34),(34,36,33),"1313131313131313131313131313131313131312",0.012968997714770558),
  (391,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969278196428236),
  (392,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969558649053137),
  (393,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012969839072642486),
  (394,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970119467195618),
  (395,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970399832709534),
  (396,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970680169182125),
  (397,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012970960476611837),
  (398,468):((35,36,34),(34,36,34),"1313131313131313131313131313131313131312",0.012971240754996338),
  (399,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297152100433463),
  (400,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012971801224623825),
  (401,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972081415861592),
  (402,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972361578047265),
  (403,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972641711176514),
  (404,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012972921815250005),
  (405,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297320189026463),
  (406,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973481936217945),
  (407,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012973761953108731),
  (408,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974041940934544),
  (409,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974321899694163),
  (410,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974601829383814),
  (411,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012974881730002608),
  (379,467):((37,39,36),(37,39,36),"1312131313121313131213131312131313131313",0.01296591050092799),
  (382,467):((37,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012966752816560123),
  (385,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313131313",0.012967594871057031),
  (388,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.01296843666436387),
  (391,467):((38,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.012969278196428236),
  (394,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012970119467195618),
  (397,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012970960476611837),
  (400,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012971801224623825),
  (403,467):((38,39,36),(38,39,36),"1212121213121212131212121312121213121213",0.012972641711176514),
  (406,467):((38,39,36),(38,39,36),"1212121213121212121212121212121212121213",0.012973481936217945),
  (409,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012974321899694163),
  (413,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975441444020963),
  (414,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012975721257416306),
  (415,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012976001041732577),
  (416,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.012976280796966999),
  (417,468):((35,36,34),(35,36,34),"1313131313131313131313131313131313131312",0.01297656052312024),
  (418,468):((35,36,34),(35,36,34),"1313131313131313131313131312131313131312",0.012976840220187968),
  (419,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012977119888169297),
  (420,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.01297739952706145),
  (421,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012977679136863096),
  (422,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.01297795871757268),
  (423,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012978238269186981),
  (424,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012978517791705224),
  (425,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012978797285123744),
  (426,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012979076749442209),
  (427,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012979356184658397),
  (428,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.0129796355907702),
  (429,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012979914967775064),
  (430,468):((35,36,34),(35,36,34),"1312131313121313131213131312131313131312",0.012980194315671212),
  (431,468):((35,36,34),(35,36,34),"1312131313121213131212131312121313131312",0.012980473634456646),
  (432,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012980752924130479),
  (433,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981032184689045),
  (434,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981311416131902),
  (435,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012981590618455718),
  (436,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.01298186979165905),
  (437,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313131312",0.012982148935740567),
  (438,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982428050697159),
  (439,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982707136528271),
  (440,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012982986193229351),
  (441,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983265220801399),
  (442,468):((35,36,34),(35,36,34),"1212121313121213131212131312121313121212",0.012983544219241527),
  (443,468):((35,36,34),(35,36,34),"1212121313121213131212131312121213121212",0.012983823188546628),
  (444,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984102128715813),
  (445,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984381039746529),
  (446,468):((35,36,34),(35,36,34),"1212121213121212131212121312121213121212",0.012984659921636554),
  (415,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012976001041732577),
  (418,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012976840220187968),
  (421,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012977679136863096),
  (424,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012978517791705224),
  (427,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012979356184658397),
  (430,467):((38,39,36),(38,39,36),"1212121212121212121212121212121212121213",0.012980194315671212),
  (433,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.012981032184689045),
  (436,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121213",0.01298186979165905),
  (439,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012982707136528271),
  (442,467):((38,39,37),(38,39,36),"1212121212121212121212121212121212121212",0.012983544219241527),
  (445,467):((38,39,37),(38,39,37),"1212121212121212121212121212121212121212",0.012984381039746529),
 }),
 ("controls",701):dict(view="controls",rect=(26,193.109375,701,458),pose=(0,0),path=(1,21),V=(0.15308336434400477,0.40482045237636805,0.9014909233591393),points={
  (447,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (447,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (447,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (448,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (449,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (450,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (450,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (450,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (451,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (452,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (453,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (453,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (453,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (454,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (455,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (456,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (456,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (456,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (457,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (458,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (459,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (459,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (459,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (460,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (461,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (462,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (462,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (462,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (463,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (464,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (465,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (465,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (465,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (466,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (467,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (468,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (468,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (468,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (469,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (470,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (471,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (471,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (471,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (472,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (473,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (474,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (474,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (474,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (475,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (476,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (477,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (477,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (477,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (478,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (479,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (480,345):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (480,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (480,347):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (481,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (482,346):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
 }),
 ("controls",1268):dict(view="controls",rect=(78.5,156,1268,688),pose=(0,0),path=(1,21),V=(0.15308336434400477,0.40482045237636805,0.9014909233591393),points={
  (776,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (777,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (778,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (779,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (780,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (781,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (782,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (783,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (784,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (785,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (786,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (787,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (788,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (789,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (790,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (791,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (792,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (793,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (794,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (795,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (796,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (797,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (798,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (799,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (800,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (801,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (802,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (803,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (804,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (805,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (806,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (807,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (808,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (809,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (810,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (811,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (812,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (813,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (814,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (815,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (816,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (817,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (818,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (819,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (820,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (821,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (822,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (823,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (824,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (825,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (826,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (827,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (828,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (829,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (830,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (831,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (832,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (833,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (834,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (835,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (836,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (837,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (838,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (839,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (776,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (776,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (779,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (779,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (782,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (782,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (785,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (785,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (788,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (788,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (791,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (791,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (794,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (794,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (797,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (797,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (800,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (800,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (803,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (803,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (806,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (806,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (809,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (809,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (812,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (812,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (815,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (815,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (818,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (818,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (821,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (821,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (824,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (824,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (827,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (827,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (830,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (830,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (833,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (833,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (836,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (836,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (839,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (839,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (840,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (841,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (842,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (843,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (844,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (845,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (846,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (847,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (848,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (849,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (850,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (851,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (852,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (853,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (854,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (855,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (856,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (857,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (858,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (859,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (860,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (861,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (862,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (863,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (864,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (865,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (866,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (867,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (868,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (869,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (870,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (871,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (872,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (873,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (874,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (875,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (876,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (877,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (878,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (879,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (880,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (881,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (882,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (883,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (884,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (885,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (886,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (887,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (888,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (889,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (890,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (891,385):((34,37,37),(34,37,37),"0909090909090909090909090909090909090908",0),
  (892,385):((34,37,37),(34,37,37),"0909090909090909090809090908090909090908",0),
  (893,385):((34,37,37),(34,37,37),"0908090909080909090809090908090909090908",0),
  (894,385):((34,37,37),(34,37,37),"0908090909080909090809090908090909090908",0),
  (895,385):((34,37,37),(34,37,37),"0908090909080909090809090908090909090908",0),
  (896,385):((34,37,37),(34,37,37),"0908090909080909090809090908090909090908",0),
  (897,385):((34,37,37),(34,37,37),"0908090909080909090808090908080909090908",0),
  (898,385):((34,37,37),(34,37,37),"0908080909080809090808090908080909090908",0),
  (899,385):((34,37,37),(34,37,37),"0908080909080809090808090908080909090808",0),
  (900,385):((34,37,37),(34,37,37),"0808080909080809090808090908080909080908",0),
  (901,385):((34,37,37),(34,37,37),"0808080909080809090808090908080909080808",0),
  (902,385):((34,37,37),(34,37,37),"0808080909080809090808090908080809080808",0),
  (903,385):((34,37,37),(34,37,37),"0808080809080808090808080908080809080808",0),
  (842,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (842,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (845,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (845,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (848,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (848,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (851,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (851,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (854,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (854,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (857,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (857,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (860,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (860,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (863,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (863,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (866,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (866,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (869,384):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (869,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (872,384):((34,37,37),(34,37,37),"0908090909080909090809090908090909090909",0),
  (872,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (875,384):((34,37,37),(34,37,37),"0908090909080909090809090908090909090909",0),
  (875,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (878,384):((34,37,37),(34,37,37),"0908080909080809090808090908080909090909",0),
  (878,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (881,384):((34,37,37),(34,37,37),"0808080909080809090808090908080909080809",0),
  (881,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (884,384):((34,37,37),(34,37,37),"0808080809080808090808080908080809080809",0),
  (884,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (887,384):((34,37,37),(34,37,37),"0808080809080808080808080808080808080809",0),
  (887,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (890,384):((34,37,37),(34,37,37),"0808080808080808080808080808080808080809",0),
  (890,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (893,384):((34,37,37),(34,37,37),"0808080808080808080808080808080808080809",0),
  (893,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (896,384):((34,37,37),(34,37,37),"0808080808080808080808080808080808080809",0),
  (896,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (899,384):((34,37,37),(34,37,37),"0808080808080808080808080808080808080809",0),
  (899,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
  (902,384):((34,37,37),(34,37,37),"0808080808080808080808080808080808080808",0),
  (902,386):((34,37,37),(34,37,37),"0909090909090909090909090909090909090909",0),
 }),
 ("drum",1268):dict(view="drum",rect=(78.5,156,1268,688),pose=(1,0),path=(5,4),V=(0.1586692176528866,0.010577947843525786,0.9872751320624057),points={
  (586,567):((39,40,37),(39,40,37),"1313131313131313131313131313131313131313",0.008763685050055425),
  (586,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008622557970869416),
  (649,567):((39,40,38),(39,40,37),"1313131313131313131313131313131313131312",0.008770897663835098),
  (649,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008630420182942133),
  (649,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630420182942133),
  (712,567):((39,40,38),(39,40,38),"1212121212121212121212121212121212121212",0.008778074608314257),
  (712,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008638248439829521),
  (712,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638248439829521),
  (776,567):((39,41,38),(39,41,38),"1212121212121212121212121212121212121212",0.008785328862165542),
  (776,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008646166086096585),
  (776,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008646166086096585),
  (839,567):((40,41,38),(39,41,38),"1212121212121212121212121212121212121212",0.00879243364474147),
  (839,568):((38,39,36),(38,39,36),"1212121212121212121212121212121212121212",0.00865392559680922),
  (839,569):((36,37,35),(36,37,34),"1212121212121212121212121212121212121212",0.00865392559680922),
  (587,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008622683032586176),
  (588,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008622808085772538),
  (589,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008622933130427723),
  (590,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623058166551956),
  (591,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623183194143236),
  (592,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623308213202674),
  (593,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623433223729826),
  (594,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623558225723582),
  (595,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623683219183609),
  (596,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862380820411035),
  (597,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008623933180502807),
  (598,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624058148360314),
  (599,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624183107682537),
  (600,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624308058470365),
  (601,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862443300072191),
  (602,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624557934437282),
  (603,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624682859615707),
  (604,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624807776257293),
  (605,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008624932684361486),
  (606,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008625057583927731),
  (607,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008625182474956472),
  (608,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.0086253073574456),
  (609,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008625432231396557),
  (610,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008625557096808012),
  (611,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008625681953679298),
  (612,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862580680201086),
  (613,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862593164180192),
  (614,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626056473051702),
  (615,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626181295759983),
  (616,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626306109927095),
  (617,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626430915551708),
  (618,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626555712633377),
  (619,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.0086266805011731),
  (620,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862680528116877),
  (621,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008626930052621606),
  (622,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627054815529722),
  (623,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862717956989334),
  (624,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627304315712236),
  (625,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627429052985636),
  (626,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627553781713315),
  (627,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862767850189472),
  (628,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627803213530183),
  (629,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008627927916618594),
  (630,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628052611159842),
  (631,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628177297153816),
  (632,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628301974599295),
  (633,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628426643496057),
  (634,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628551303844545),
  (635,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628675955643983),
  (636,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008628800598892816),
  (637,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862892523359271),
  (638,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629049859741555),
  (639,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00862917447733913),
  (640,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629299086386655),
  (641,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629423686882243),
  (642,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629548278825783),
  (643,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629672862217053),
  (644,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629797437055386),
  (645,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008629922003340673),
  (646,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630046561072247),
  (647,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630171110250218),
  (648,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630295650873587),
  (589,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008622933130427723),
  (592,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008623308213202674),
  (595,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008623683219183609),
  (598,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008624058148360314),
  (601,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00862443300072191),
  (604,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008624807776257293),
  (607,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008625182474956472),
  (610,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008625557096808012),
  (613,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00862593164180192),
  (616,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008626306109927095),
  (619,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.0086266805011731),
  (622,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008627054815529722),
  (625,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008627429052985636),
  (628,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008627803213530183),
  (631,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008628177297153816),
  (634,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008628551303844545),
  (637,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00862892523359271),
  (640,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008629299086386655),
  (643,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008629672862217053),
  (646,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008630046561072247),
  (650,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630544706455967),
  (651,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630669221414089),
  (652,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630793727816277),
  (653,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008630918225661977),
  (654,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631042714951298),
  (655,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631167195683243),
  (656,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631291667858254),
  (657,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863141613147489),
  (658,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631540586533815),
  (659,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631665033033475),
  (660,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631789470974538),
  (661,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008631913900355781),
  (662,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632038321177538),
  (663,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632162733439142),
  (664,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632287137140038),
  (665,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632411532279671),
  (666,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632535918858153),
  (667,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632660296874817),
  (668,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632784666328885),
  (669,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008632909027220914),
  (670,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633033379550126),
  (671,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863315772331541),
  (672,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633282058517322),
  (673,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863340638515564),
  (674,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633530703228476),
  (675,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633655012736718),
  (676,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633779313680146),
  (677,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008633903606057092),
  (678,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634027889868223),
  (679,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634152165112874),
  (680,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.0086342764317906),
  (681,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863440068990129),
  (682,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634524939444277),
  (683,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634649180418785),
  (684,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634773412825258),
  (685,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008634897636662586),
  (686,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635021851931213),
  (687,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863514605863025),
  (688,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635270256758587),
  (689,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635394446316669),
  (690,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635518627304606),
  (691,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635642799720511),
  (692,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635766963565605),
  (693,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008635891118838557),
  (694,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636015265539032),
  (695,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636139403666587),
  (696,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636263533221111),
  (697,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636387654202271),
  (698,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.0086365117666094),
  (699,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636635870442166),
  (700,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636759965700458),
  (701,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008636884052383276),
  (702,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008637008130491286),
  (703,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008637132200022823),
  (704,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008637256260978221),
  (705,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008637380313357146),
  (706,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863750435715882),
  (707,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008637628392382912),
  (708,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863775241902942),
  (709,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863787643709768),
  (710,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638000446587468),
  (711,569):((35,36,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638124447498119),
  (652,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008630793727816277),
  (655,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008631167195683243),
  (658,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008631540586533815),
  (661,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008631913900355781),
  (664,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008632287137140038),
  (667,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008632660296874817),
  (670,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008633033379550126),
  (673,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00863340638515564),
  (676,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008633779313680146),
  (679,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008634152165112874),
  (682,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008634524939444277),
  (685,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008634897636662586),
  (688,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008635270256758587),
  (691,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008635642799720511),
  (694,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008636015265539032),
  (697,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008636387654202271),
  (700,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008636759965700458),
  (703,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.008637132200022823),
  (706,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00863750435715882),
  (709,568):((37,38,36),(37,38,36),"1313131313131313131313131313131313131313",0.00863787643709768),
  (713,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638372423581231),
  (714,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863849639875236),
  (715,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.00863862036534302),
  (716,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638744323353098),
  (717,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638868272781597),
  (718,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008638992213628405),
  (719,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639116145893189),
  (720,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639240069575282),
  (721,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639363984674686),
  (722,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639487891190512),
  (723,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639611789123092),
  (724,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639735678471316),
  (725,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639859559235408),
  (726,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008639983431414255),
  (727,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008640107295008082),
  (728,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008640231150016109),
  (729,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008640354996438782),
  (730,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008640478834274101),
  (731,569):((35,37,34),(35,36,34),"1313131313131313131313131313131313131313",0.008640602663523067),
  (732,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131313",0.00864072648418479),
  (733,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131313",0.008640850296259273),
  (734,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131313",0.008640974099745735),
  (735,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131313",0.00864109789464318),
  (736,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131313",0.008641221680952493),
  (737,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008641345458672456),
  (738,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008641469227802734),
  (739,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864159298834355),
  (740,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008641716740293792),
  (741,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008641840483653795),
  (742,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008641964218422116),
  (743,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864208794459953),
  (744,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008642211662184818),
  (745,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864233537117809),
  (746,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008642459071578568),
  (747,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864258276338603),
  (748,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008642706446600146),
  (749,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008642830121220246),
  (750,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008642953787246332),
  (751,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643077444677849),
  (752,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643201093514463),
  (753,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864332473375573),
  (754,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643448365400985),
  (755,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864357198845056),
  (756,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643695602903234),
  (757,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643819208759562),
  (758,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008643942806018323),
  (759,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644066394678962),
  (760,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644189974742034),
  (761,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864431354620665),
  (762,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644437109072034),
  (763,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644560663338963),
  (764,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644684209005549),
  (765,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.00864480774607257),
  (766,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008644931274538803),
  (767,569):((35,37,34),(35,37,34),"1313131313131313131313131313131313131312",0.008645054794404472),
  (768,569):((35,37,34),(35,37,34),"1313131313121313131213131312131313131312",0.008645178305669132),
  (769,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008645301808332007),
  (770,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008645425302392873),
  (771,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.00864554878785162),
  (772,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008645672264707804),
  (773,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008645795732960537),
  (774,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008645919192610263),
  (775,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.00864604264365576),
  (715,568):((37,39,36),(37,38,36),"1313131313131313131313131313131313131313",0.00863862036534302),
  (718,568):((37,39,36),(37,38,36),"1313131313121313131213131312131313131313",0.008638992213628405),
  (721,568):((37,39,36),(37,38,36),"1312131313121313131213131312131313131313",0.008639363984674686),
  (724,568):((37,39,36),(37,38,36),"1312131313121313131213131312131313131313",0.008639735678471316),
  (727,568):((37,39,36),(37,38,36),"1312131313121313131213131312131313131313",0.008640107295008082),
  (730,568):((37,39,36),(37,38,36),"1312131313121313131213131312121313131313",0.008640478834274101),
  (733,568):((37,39,36),(37,38,36),"1312121313121213131212131312121313131313",0.008640850296259273),
  (736,568):((37,39,36),(37,39,36),"1312121313121213131212131312121313131313",0.008641221680952493),
  (739,568):((37,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.00864159298834355),
  (742,568):((37,39,36),(37,39,36),"1212121313121213131212131312121313121213",0.008641964218422116),
  (745,568):((37,39,36),(37,39,36),"1212121213121212131212121312121213121213",0.00864233537117809),
  (748,568):((37,39,36),(37,39,36),"1212121213121212131212121312121213121213",0.008642706446600146),
  (751,568):((37,39,36),(37,39,36),"1212121213121212131212121312121213121213",0.008643077444677849),
  (754,568):((37,39,36),(37,39,36),"1212121213121212131212121312121213121213",0.008643448365400985),
  (757,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008643819208759562),
  (760,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008644189974742034),
  (763,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008644560663338963),
  (766,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008644931274538803),
  (769,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008645301808332007),
  (772,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008645672264707804),
  (775,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.00864604264365576),
  (777,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008646289519933181),
  (778,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008646412945164994),
  (779,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008646536361791135),
  (780,569):((35,37,34),(35,37,34),"1312131313121313131213131312131313131312",0.008646659769811382),
  (781,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.008646783169225514),
  (782,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.008646906560033307),
  (783,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.00864702994223343),
  (784,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.008647153315827105),
  (785,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.008647276680812555),
  (786,569):((35,37,34),(35,37,34),"1312121313121213131212131312121313131312",0.008647400037189668),
  (787,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.008647523384958888),
  (788,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.00864764672411833),
  (789,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.008647770054669102),
  (790,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.008647893376610094),
  (791,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.008648016689940752),
  (792,569):((35,37,34),(35,37,34),"1212121313121213131212131312121313121212",0.008648139994661519),
  (793,569):((35,37,34),(35,37,34),"1212121313121213131212121312121213121212",0.008648263290770841),
  (794,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008648386578269274),
  (795,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008648509857155484),
  (796,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008648633127430583),
  (797,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008648756389092904),
  (798,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008648879642142226),
  (799,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008649002886578883),
  (800,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.00864912612240154),
  (801,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008649249349610533),
  (802,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.00864937256820486),
  (803,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008649495778184413),
  (804,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008649618979549523),
  (805,569):((35,37,34),(35,37,34),"1212121213121212131212121312121213121212",0.008649742172298858),
  (806,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008649865356432418),
  (807,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008649988531949537),
  (808,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.00865011169884966),
  (809,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650234857132788),
  (810,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650358006799364),
  (811,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650481147847722),
  (812,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650604280277752),
  (813,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650727404089453),
  (814,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650850519282272),
  (815,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008650973625855207),
  (816,569):((35,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651096723808926),
  (817,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651219813142208),
  (818,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651342893854608),
  (819,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651465965947236),
  (820,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651589029417872),
  (821,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651712084267293),
  (822,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651835130494057),
  (823,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008651958168098828),
  (824,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652081197080608),
  (825,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652204217438952),
  (826,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652327229174195),
  (827,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652450232285003),
  (828,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652573226772375),
  (829,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652696212634092),
  (830,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652819189871042),
  (831,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008652942158482446),
  (832,569):((36,37,34),(35,37,34),"1212121212121212121212121212121212121212",0.008653065118467751),
  (833,569):((36,37,35),(35,37,34),"1212121212121212121212121212121212121212",0.008653188069827289),
  (834,569):((36,37,35),(35,37,34),"1212121212121212121212121212121212121212",0.00865331101255995),
  (835,569):((36,37,35),(35,37,34),"1212121212121212121212121212121212121212",0.00865343394666529),
  (836,569):((36,37,35),(36,37,34),"1212121212121212121212121212121212121212",0.008653556872143309),
  (837,569):((36,37,35),(36,37,34),"1212121212121212121212121212121212121212",0.008653679788993673),
  (838,569):((36,37,35),(36,37,34),"1212121212121212121212121212121212121212",0.008653802697215496),
  (779,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008646536361791135),
  (782,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008646906560033307),
  (785,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121213",0.008647276680812555),
  (788,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.00864764672411833),
  (791,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008648016689940752),
  (794,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008648386578269274),
  (797,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008648756389092904),
  (800,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.00864912612240154),
  (803,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008649495778184413),
  (806,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008649865356432418),
  (809,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008650234857132788),
  (812,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008650604280277752),
  (815,568):((37,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008650973625855207),
  (818,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008651342893854608),
  (821,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008651712084267293),
  (824,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008652081197080608),
  (827,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008652450232285003),
  (830,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008652819189871042),
  (833,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008653188069827289),
  (833,570):((34,35,33),(33,35,33),"1312121313121213131212131312121313131314",0.008736347014614121),
  (836,568):((38,39,36),(37,39,36),"1212121212121212121212121212121212121212",0.008653556872143309),
  (836,570):((34,35,33),(33,35,33),"1312121313121213131212131312121313131314",0.00873444666467138),
  (839,570):((34,35,33),(33,35,33),"1212121313121213131212131312121313121214",0.00873254635745091),
 }),
 ("drum-alternate",1268):dict(view="drum",rect=(78.5,156,1268,688),pose=(1,1),path=(5,4),V=(0.1586692176528866,0.010577947843525786,0.9872751320624057),points={
  (586,567):((39,40,37),(39,40,37),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008763685050055536),
  (586,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008622557970869305),
  (649,567):((39,40,38),(39,40,37),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00877089766383532),
  (649,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630420182942133),
  (649,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630420182942133),
  (712,567):((39,40,38),(39,40,38),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00877807460831459),
  (712,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863824843982941),
  (712,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863824843982941),
  (776,567):((39,41,38),(39,41,38),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008785328862165431),
  (776,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008646166086096807),
  (776,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008646166086096807),
  (839,567):((40,41,38),(39,41,38),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00879243364474147),
  (839,568):((38,39,36),(38,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008653925596808998),
  (839,569):((36,37,35),(36,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008653925596808998),
  (587,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008622683032586065),
  (588,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008622808085772538),
  (589,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008622933130427834),
  (590,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.0086230581665514),
  (591,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623183194143347),
  (592,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623308213202119),
  (593,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623433223729715),
  (594,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623558225723582),
  (595,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623683219183609),
  (596,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623808204110572),
  (597,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623933180502918),
  (598,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624058148360758),
  (599,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624183107683092),
  (600,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624308058470365),
  (601,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862443300072191),
  (602,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862455793443695),
  (603,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624682859615707),
  (604,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624807776257293),
  (605,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624932684361486),
  (606,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008625057583927842),
  (607,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862518247495625),
  (608,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008625307357445933),
  (609,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008625432231396557),
  (610,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008625557096808123),
  (611,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862568195367941),
  (612,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862580680201075),
  (613,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862593164180192),
  (614,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626056473051591),
  (615,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626181295760205),
  (616,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626306109926873),
  (617,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626430915551597),
  (618,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626555712634043),
  (619,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.0086266805011731),
  (620,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626805281168992),
  (621,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626930052621495),
  (622,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627054815529611),
  (623,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627179569893229),
  (624,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627304315712236),
  (625,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627429052985858),
  (626,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627553781713426),
  (627,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627678501895053),
  (628,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627803213530183),
  (629,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627927916618483),
  (630,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628052611159731),
  (631,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628177297153483),
  (632,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628301974598851),
  (633,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628426643495946),
  (634,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628551303844434),
  (635,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628675955643539),
  (636,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628800598892594),
  (637,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862892523359271),
  (638,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629049859741666),
  (639,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629174477339463),
  (640,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629299086386766),
  (641,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629423686882132),
  (642,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629548278825783),
  (643,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629672862217053),
  (644,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629797437055498),
  (645,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629922003340895),
  (646,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630046561071913),
  (647,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630171110249885),
  (648,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630295650873476),
  (589,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008622933130427834),
  (592,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623308213202119),
  (595,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008623683219183609),
  (598,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624058148360758),
  (601,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862443300072191),
  (604,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008624807776257293),
  (607,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862518247495625),
  (610,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008625557096808123),
  (613,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862593164180192),
  (616,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008626306109926873),
  (619,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.0086266805011731),
  (622,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627054815529611),
  (625,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627429052985858),
  (628,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008627803213530183),
  (631,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628177297153483),
  (634,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008628551303844434),
  (637,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00862892523359271),
  (640,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629299086386766),
  (643,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008629672862217053),
  (646,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630046561071913),
  (650,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630544706455523),
  (651,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630669221414089),
  (652,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630793727815833),
  (653,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630918225661754),
  (654,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631042714951631),
  (655,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631167195683465),
  (656,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631291667858143),
  (657,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631416131475111),
  (658,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631540586533815),
  (659,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631665033033808),
  (660,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631789470974649),
  (661,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863191390035567),
  (662,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632038321177538),
  (663,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632162733439253),
  (664,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632287137140038),
  (665,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632411532279782),
  (666,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632535918858042),
  (667,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632660296874817),
  (668,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632784666329218),
  (669,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632909027221247),
  (670,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633033379550348),
  (671,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633157723315743),
  (672,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633282058516989),
  (673,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633406385155529),
  (674,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633530703228254),
  (675,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863365501273683),
  (676,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633779313679923),
  (677,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633903606057092),
  (678,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634027889868112),
  (679,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634152165112874),
  (680,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.0086342764317906),
  (681,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863440068990129),
  (682,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634524939444055),
  (683,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634649180418563),
  (684,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863477341282537),
  (685,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634897636662808),
  (686,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635021851931102),
  (687,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635146058630028),
  (688,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635270256758254),
  (689,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635394446317113),
  (690,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635518627304606),
  (691,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635642799721066),
  (692,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635766963565716),
  (693,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635891118838557),
  (694,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636015265538699),
  (695,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636139403666587),
  (696,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636263533221222),
  (697,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636387654202271),
  (698,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.0086365117666094),
  (699,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636635870442277),
  (700,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636759965700458),
  (701,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636884052383387),
  (702,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008637008130491064),
  (703,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863713220002238),
  (704,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008637256260978332),
  (705,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008637380313356702),
  (706,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863750435715882),
  (707,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008637628392383023),
  (708,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008637752419029532),
  (709,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863787643709757),
  (710,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638000446587357),
  (711,569):((35,36,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638124447498119),
  (652,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008630793727815833),
  (655,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631167195683465),
  (658,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008631540586533815),
  (661,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863191390035567),
  (664,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632287137140038),
  (667,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008632660296874817),
  (670,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633033379550348),
  (673,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633406385155529),
  (676,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008633779313679923),
  (679,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634152165112874),
  (682,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634524939444055),
  (685,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008634897636662808),
  (688,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635270256758254),
  (691,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008635642799721066),
  (694,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636015265538699),
  (697,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636387654202271),
  (700,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008636759965700458),
  (703,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863713220002238),
  (706,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863750435715882),
  (709,568):((37,38,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863787643709757),
  (713,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638372423581009),
  (714,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638496398752471),
  (715,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638620365342797),
  (716,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638744323352876),
  (717,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638868272781597),
  (718,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638992213628405),
  (719,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639116145893078),
  (720,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639240069575282),
  (721,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639363984674353),
  (722,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639487891190845),
  (723,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00863961178912298),
  (724,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639735678471427),
  (725,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639859559235186),
  (726,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008639983431414255),
  (727,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00864010729500786),
  (728,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00864023115001622),
  (729,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008640354996438337),
  (730,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00864047883427399),
  (731,569):((35,37,34),(35,36,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008640602663522956),
  (732,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008640726484184902),
  (733,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008640850296259162),
  (734,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008640974099745402),
  (735,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.00864109789464318),
  (736,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008641221680952382),
  (737,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008641345458672345),
  (738,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008641469227802956),
  (739,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00864159298834355),
  (740,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008641716740294014),
  (741,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008641840483653573),
  (742,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008641964218422338),
  (743,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642087944599308),
  (744,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642211662184374),
  (745,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.0086423353711782),
  (746,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642459071578568),
  (747,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642582763385809),
  (748,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642706446600035),
  (749,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642830121220024),
  (750,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008642953787246221),
  (751,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008643077444677849),
  (752,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008643201093514796),
  (753,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00864332473375562),
  (754,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008643448365401096),
  (755,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00864357198845056),
  (756,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008643695602903123),
  (757,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00864381920875923),
  (758,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008643942806018101),
  (759,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644066394679073),
  (760,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644189974741923),
  (761,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644313546206761),
  (762,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644437109072256),
  (763,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.00864456066333874),
  (764,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644684209005549),
  (765,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644807746072458),
  (766,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008644931274538914),
  (767,569):((35,37,34),(35,37,34),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a2",0.008645054794404472),
  (768,569):((35,37,34),(35,37,34),"a3a3a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645178305669021),
  (769,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645301808332007),
  (770,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645425302392873),
  (771,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.00864554878785151),
  (772,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645672264707915),
  (773,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645795732960537),
  (774,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008645919192610152),
  (775,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.00864604264365576),
  (715,568):((37,39,36),(37,38,36),"a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3a3",0.008638620365342797),
  (718,568):((37,39,36),(37,38,36),"a3a3a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a3",0.008638992213628405),
  (721,568):((37,39,36),(37,38,36),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a3",0.008639363984674353),
  (724,568):((37,39,36),(37,38,36),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a3",0.008639735678471427),
  (727,568):((37,39,36),(37,38,36),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a3",0.00864010729500786),
  (730,568):((37,39,36),(37,38,36),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a2a3a3a3a3a3",0.00864047883427399),
  (733,568):((37,39,36),(37,38,36),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a3",0.008640850296259162),
  (736,568):((37,39,36),(37,39,36),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a3",0.008641221680952382),
  (739,568):((37,39,36),(37,39,36),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3",0.00864159298834355),
  (742,568):((37,39,36),(37,39,36),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3",0.008641964218422338),
  (745,568):((37,39,36),(37,39,36),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a3",0.0086423353711782),
  (748,568):((37,39,36),(37,39,36),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a3",0.008642706446600035),
  (751,568):((37,39,36),(37,39,36),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a3",0.008643077444677849),
  (754,568):((37,39,36),(37,39,36),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a3",0.008643448365401096),
  (757,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.00864381920875923),
  (760,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008644189974741923),
  (763,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.00864456066333874),
  (766,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008644931274538914),
  (769,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008645301808332007),
  (772,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008645672264707915),
  (775,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.00864604264365576),
  (777,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008646289519933514),
  (778,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008646412945165105),
  (779,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008646536361791135),
  (780,569):((35,37,34),(35,37,34),"a3a2a3a3a3a2a3a3a3a2a3a3a3a2a3a3a3a3a3a2",0.008646659769811604),
  (781,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008646783169225958),
  (782,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008646906560032974),
  (783,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008647029942233653),
  (784,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008647153315827105),
  (785,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008647276680812443),
  (786,569):((35,37,34),(35,37,34),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a2",0.008647400037189779),
  (787,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.008647523384958555),
  (788,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.00864764672411833),
  (789,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.008647770054669102),
  (790,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.008647893376610094),
  (791,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.008648016689941196),
  (792,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a2",0.008648139994660964),
  (793,569):((35,37,34),(35,37,34),"a2a2a2a3a3a2a2a3a3a2a2a2a3a2a2a2a3a2a2a2",0.008648263290770841),
  (794,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008648386578269052),
  (795,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008648509857155817),
  (796,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008648633127430583),
  (797,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008648756389092682),
  (798,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008648879642142226),
  (799,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649002886578772),
  (800,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.00864912612240154),
  (801,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649249349610977),
  (802,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649372568204972),
  (803,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649495778184857),
  (804,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649618979549523),
  (805,569):((35,37,34),(35,37,34),"a2a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2a3a2a2a2",0.008649742172298858),
  (806,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008649865356432085),
  (807,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008649988531949537),
  (808,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650111698849439),
  (809,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650234857133232),
  (810,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650358006799919),
  (811,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650481147847944),
  (812,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650604280277752),
  (813,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650727404089564),
  (814,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865085051928205),
  (815,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650973625855318),
  (816,569):((35,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651096723808926),
  (817,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651219813142319),
  (818,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651342893855274),
  (819,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651465965947347),
  (820,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651589029417872),
  (821,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651712084267182),
  (822,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651835130494057),
  (823,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651958168098939),
  (824,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865208119708083),
  (825,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652204217439285),
  (826,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652327229173862),
  (827,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652450232285447),
  (828,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652573226772042),
  (829,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652696212634092),
  (830,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652819189871042),
  (831,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652942158482668),
  (832,569):((36,37,34),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865306511846764),
  (833,569):((36,37,35),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.0086531880698274),
  (834,569):((36,37,35),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008653311012559839),
  (835,569):((36,37,35),(35,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865343394666529),
  (836,569):((36,37,35),(36,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865355687214353),
  (837,569):((36,37,35),(36,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008653679788993784),
  (838,569):((36,37,35),(36,37,34),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008653802697215274),
  (779,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008646536361791135),
  (782,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008646906560032974),
  (785,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a3",0.008647276680812443),
  (788,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00864764672411833),
  (791,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008648016689941196),
  (794,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008648386578269052),
  (797,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008648756389092682),
  (800,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00864912612240154),
  (803,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008649495778184857),
  (806,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008649865356432085),
  (809,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650234857133232),
  (812,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650604280277752),
  (815,568):((37,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008650973625855318),
  (818,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651342893855274),
  (821,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008651712084267182),
  (824,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865208119708083),
  (827,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652450232285447),
  (830,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.008652819189871042),
  (833,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.0086531880698274),
  (833,570):((34,35,33),(33,35,33),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a4",0.008736347014613788),
  (836,568):((38,39,36),(37,39,36),"a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2a2",0.00865355687214353),
  (836,570):((34,35,33),(33,35,33),"a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a3a3a4",0.00873444666467138),
  (839,570):((34,35,33),(33,35,33),"a2a2a2a3a3a2a2a3a3a2a2a3a3a2a2a3a3a2a2a4",0.008732546357451132),
 }),
}
NE200_SHADE_ROWS={
 (1,21):('Fixed lower front structural threshold','shell',None,[{'name':'graphite','color':'30363c','side':0,'metalness':.15,'roughness':.55,'transparent':False,'opacity':1,'depthWrite':True,'map':None}]),
 (5,4):('Same inert nominal 100 by 150 millimetre drum body','drum','drum',[{'name':'satin','color':'9da5a9','side':0,'metalness':.64,'roughness':.43,'transparent':False,'opacity':1,'depthWrite':True,'map':None}])
}
def shade_source_row(row,path):
 name,owner,action,material=NE200_SHADE_ROWS[path]
 need(tuple(row['path'])==path and row['name']==name and row['owner']==owner and row['action']==row['effectiveAction']==action and row['material']==material and opaque_row(row),'exact current finite source opaque registered shade owner/material')
 return material[0]
def source_shade_points(pt,r):
 X,Y=pt;rx=math.floor(r['x']+.5);ry=math.floor(r['y']+.5);sx,sy=X+.5-rx,Y+.5-ry;dx=1 if (X-rx)%2==0 else -1;dy=1 if (Y-ry)%2==0 else -1
 return [[X+.5-r['x'],Y+.5-r['y']]]+[[sx+a,sy+b]for a in (-.375,-.125,.125,.375)for b in (-.375,-.125,.125,.375)]+[[sx,sy],[sx+dx,sy],[sx,sy+dy]]
def source_shade_classify(pt,expected,qs,scope,c,rows,source,dark,light):
 path=scope['path'];row=rows[path];m=shade_source_row(row,path);rgb0,pred0,faceSig,geo0=expected
 need(scope['points'].get(pt)==expected,'exact current finite source shade point roster')
 need(tuple(dark)==tuple(light)==rgb0 and material_color(light,row,matte_rgb('light'),source),'actual exact finite dark source native RGB and independently distinguishable same current light source pixel')
 need(len(qs)==20 and all(raster_owner(q,rows,source,c)==path for q in qs),'actual exact same opaque source indexed native and clipped renderer owner at original plus sixteen registered subpixels and three quad rays')
 sig=bytes(q['renderSurface']['face']for q in qs).hex()
 need(sig==faceSig,'exact finite current source indexed face sequence in registered source shading')
 cen,nx,ny=qs[17:20];N=cen['renderSurface']['worldNormal']
 def view(n):return [sum(n[k]*c['matrix'][4*i+k]for k in range(3))for i in range(3)]
 n0=view(N);nn=[view(q['renderSurface']['worldNormal'])for q in (nx,ny)];geo=max(abs(v[j]-n0[j])for v in nn for j in range(3))
 V=[-v for v in cen['direction']]
 need(near(sum(v*v for v in N),1,1e-8)and near(V,list(scope['V']),1e-12)and abs(geo-geo0)<=1e-9,'actual registered source quad view-space geometric roughness and independent source normal/view')
 pred=source_shader_rgb(m['color'],m['metalness'],min(1,max(.0525,m['roughness'])+geo),N,V)
 need(pred==pred0 and distance(dark,pred)<=1,'actual exact independent source shader finite quantized near-matte RGB, not arbitrary matte or source palette waiver')
 if tuple(dark)==matte_rgb('dark'):
  need(pred==matte_rgb('dark'),'actual source quantized dark matte coincidence independently predicted exactly, not dark foreground')
  return 'unobservable'
 return 'visible'
def source_shade_pair(im,x,g,peer):
 c=x['camera'];s=x['source'];r=c['rect'];name=x['name'].removesuffix(':before').removeprefix('dark-physical-');scope=NE200_SHADE_SCOPES.get((name,r['width']))if x['theme']=='dark'and s['asset']=='physical'and x['name']=='dark-physical-'+name+':before'else None
 if scope is None:return {'credit':{},'unobservable':{}}
 need(peer is not None and s['view']==scope['view'] and (r['x'],r['y'],r['width'],r['height'])==scope['rect']and (s['pose']['door'],s['pose']['drum'])==scope['pose'],'exact finite current native source material shade view/pose/registered CSS source scope')
 i=peer['image'];y=peer['before'];z=peer['after'];h=peer['geometry'];d=y['camera'];v=y['source']
 need(i['name']=='light-physical-'+name and i['full']==i['name']+'-viewport.png'and y['theme']==z['theme']=='light'and y['ordinal']<h['ordinal']<h['afterOrdinal']<z['ordinal']and y['camera']==z['camera']==h['camera']and y['source']==z['source']==h['source']and y['layout']['label']==z['layout']['label']and y['graphics']==z['graphics'],'actual complete same current light peer native source render and screenshot bracket')
 need(set(c)==set(d)and all(c[k]==d[k]for k in c if k not in ('serial','lastFrame','renderOrdinal')) and set(s)==set(v)and all(s[k]==v[k]for k in s if k not in ('serial','lastFrame'))and all(x[k]==y[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes'))and c['currentCanvas']is d['currentCanvas']is True and not c['nativeLost']and not d['nativeLost'],'actual exact paired current native source camera, viewport, source pose, roots, model and selected owner')
 need(g['meshes']==h['meshes'],'actual exact paired full same source typed indexed geometry and native identities')
 raw=(peer['root']/i['full']).read_bytes();need(len(raw)==i['fullBytes']and SHA(raw)==i['fullSha'],'actual exact retained paired native light PNG raw identity')
 with Image.open(io.BytesIO(raw))as q:light=q.convert('RGB')
 need(light.size==im.size==tuple(peer['viewport']),'actual exact same current viewport peer PNG dimensions')
 rows={tuple(q['path']):q for q in g['meshes']};shade_source_row(rows[scope['path']],scope['path'])
 pts=list(scope['points']);points=[]
 for pt in pts:
  X,Y=pt;need(0<=X<im.width and 0<=Y<im.height,'exact finite current source material pixel in viewport')
  for q in (x,y):
   l=q['layout']['label'];b=l['rect']
   need(not l['visible']or not(b['x']-4<=X<=b['right']+4 and b['y']-4<=Y<=b['bottom']+4),'actual exact paired source shader point not covered by either native label panel')
  points.extend(source_shade_points(pt,r))
 rays=oracle(['--rays'],dict(asset='physical',pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points,raster=True,normals=True))
 need(len(rays)==20*len(pts),'exact all finite current independently indexed source shader rays')
 credit={};unobservable={}
 for j,pt in enumerate(pts):
  k=source_shade_classify(pt,scope['points'][pt],rays[20*j:20*j+20],scope,c,rows,s,im.getpixel(pt),light.getpixel(pt))
  (credit if k=='visible'else unobservable)[pt]=scope['path']
 need(set(credit).isdisjoint(unobservable)and set(credit)|set(unobservable)==set(pts),'exact finite source shade visible and explicitly unobservable dark pixels partition')
 return {'credit':credit,'unobservable':unobservable}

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
 shade=peer or {'credit':{},'unobservable':{}};usedShade=set();usedUnobservable=set()
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;owner=tuple(row['path'])
  def observable(p):
   if shade['unobservable'].get(p)==owner:usedUnobservable.add(p);return False
   return True
  def support(p,color):
   if shade['credit'].get(p)==owner:usedShade.add(p);return True
   return material_color(color,row,matte,source)
  def missing(p,color):return distance(color,matte)<=3 and shade['credit'].get(p)!=owner
  # Coincident exact dark matte is not credited as dark foreground.
  # Only independently current exact source/light-peer proven exact
  # quantized coincidences are excluded from the dark visible denominator.
  # All other visible points retain the original .85 material quota and
  # the original consecutive distinguishable background-gap prohibition.
  vis=[(p,im.getpixel(p))for p in path if observable(p)];pixels+=len(vis)
  need(len(vis)>=4,'actual source bridge still has distinguishable independent dark pixels after finite unobservable coincidences')
  absent=[missing(p,color)for p,color in vis]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(support(p,color)for p,color in vis)>=math.ceil(.85*len(vis)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==owner];crossVis=[(p,color,i)for p,color,i in cross if observable(p)];crossPixels+=len(crossVis)
  if cross:
   need(crossVis and (len(crossVis)>=2 or len(crossVis)==len(cross)),'actual source independent bridge cross-section still has distinguishable dark pixels')
   need(sum(support(p,color)for p,color,i in crossVis)>=math.ceil(.85*len(crossVis))and sum(missing(p,color)for p,color,i in crossVis)<=math.floor(.10*len(crossVis)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 need(usedShade==set(shade['credit'])and usedUnobservable==set(shade['unobservable']),'exact finite source shade/explicitly unobservable current bridge point roster consumed, no unrelated shade credit')
 return eligible,pixels,crossPixels,len(usedUnobservable)
def raster_grid(r,s):
 return (19,14)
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
 shade=source_shade_pair(im,x,g,peer);bridges,pixels,cross,unobservable=source_bridge_proof(im,stable,s,c,r,L,matte,rows,shade)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,bridgeUnobservableUnique=unobservable,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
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
# Exact current selected source label name/member scopes. Known distinct
# character profiles from prior same-source-font native evidence and
# current modeled source phases. No prior station-specific label alias.
NE200_SELECTED=('Passive large red emergency-form silhouette','Fixed opaque exterior capped connector 3','Fixed amber inactive beacon upper dome','Same transparent front documentary window','Same inert nominal 100 by 150 millimetre drum body','Fixed pale upper documentary support deck')
NE200_DISTINCT={'3':(.84,.16,.16),'0':(.84,.16,.16),'v':(.73,.20,.20),'u':(.73,.20,.20),'n':(.78,.18,.18),'c':(.78,.18,.18),'p':(.74,.18,.18),'s':(.75,.18,.18),'g':(.83,.14,.14),'w':(.73,.20,.20),'l':(.76,.18,.18),'S':(.82,.18,.18),'R':(.85,.13,.13),'F':(.82,.14,.14),'e':SOURCE_FLOATING_SIGNED['e'],'b':SOURCE_FLOATING_SIGNED['b'],'P':(.84,.16,.16),'4':(.80,.18,.18),'8':(.84,.16,.16),'k':(.82,.20,.20),'x':(.79,.18,.18),'y':(.75,.20,.20),'f':(.78,.18,.18),'1':(.82,.14,.14),'2':(.82,.14,.14),'X':(.83,.14,.14),'Z':(.82,.14,.14),'+':(.82,.14,.14)}
CURRENT_FLOATING_SIGNED={(name,i,ch):NE200_DISTINCT[ch]for name in NE200_SELECTED for i,ch in enumerate(name)if ch in NE200_DISTINCT}
# Exact current selected source occurrences, independently challenged with
# same-slot o→c/o→a, s→5, and h→b. No global glyph rule changes.
NE200_OSH_PROFILES={'o':(.84,.15,.15),'s':(.84,.14,.14),'h':(.84,.14,.14)}
NE200_OSH={(name,i,ch):NE200_OSH_PROFILES[ch]for name in NE200_SELECTED for i,ch in enumerate(name)if ch in NE200_OSH_PROFILES}
CURRENT_FLOATING_SIGNED.update(NE200_OSH)
# Exact finite current source-selected character slots only. Lowercase e/l/b
# use previously verified same 15.04px pinned source font counterforms.
# Upper R must contain its descending right leg, F must omit the E foot,
# and S must retain a left upper bowl and absent full top-right numeral edge.
NE200_COUNTERFORMS={(name,i,c):c for name in NE200_SELECTED for i,c in enumerate(name) if c in 'elbRSFP48h03'}
def selected_counterform(scope,aa,mm):
 c=NE200_COUNTERFORMS.get(scope)
 if c=='0':return sum(i in aa for i in (29,33,38,42,47,51))>=2
 if c=='3':return sum(i in aa for i in (27,28,45,46))<=1
 if c=='e':return sum(9*y+x in aa for y in range(3,6)for x in range(3,6))>=4
 if c=='b':return sum(9*y+x in aa for y in range(7,9)for x in range(3,6))>=4
 if c=='l':return all(sum(9*y+x in aa for x in range(9))>=5 for y in range(9)) and all(any(mm.getpixel((x,y))for x in range(mm.width))for y in range(mm.height))
 if c=='R':return sum(9*y+x in aa for y in (7,8)for x in range(5,9))>=3
 if c=='F':return sum(9*y+x in aa for y in (7,8)for x in range(5,9))<=2
 if c=='S':return sum(9*y in aa for y in range(1,5))>=1 and sum(9*y+8 in aa for y in (0,1))<=1
 if c=='P':return sum(9*y+x in aa for y in (7,8)for x in range(5,9))<=2
 if c=='h':return sum(9*y+x in aa for y in (7,8) for x in range(3,6))<=2
 if c=='4':return sum(9*y+x in aa for y in (7,8)for x in range(3))<=2
 if c=='8':return sum(9*y in aa for y in range(9))<=8 and all(sum(9*y+x in aa for y in rr for x in range(3,6))<=5 for rr in ((1,2,3),(5,6,7)))
 return True
# Exact second official retained current source floating label native RGB
# phases. Independent pinned source reference occupancy and actual native
# member occupancy are joined at exact legal trim and threshold.
NE200_FLOATING_PHASES={
 (("Passive large red emergency-form silhouette",2,"s"),"851fae1f5e7f991f2fc258bb565b17c196eca2bb090b695b3a8178d5dbe93d87",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf",(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,38,39,40,41,42,43,44,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78,79,80),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",3,"s"),"ff5cec8f3a29b3051e1f32235bf400e976b71c0653592c1c57a3377181adb750",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf",(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,38,39,40,41,42,43,44,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78,79,80),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",36,"h"),"df6b87204debb6d19f4103c84c25993733010f0de73da19f0780d5986d2c2c04",(9,18),(23,25,22),(245,241,230)):((0.42,(0,0),2,(7,11),"bcb2151a48937a8eab4f521ae7c39b13a30be413b337b91684d5369113a30908",(0,1,2,3,9,10,11,12,18,19,20,21,27,28,29,30,31,32,33,34,36,37,38,39,40,41,42,43,45,46,47,48,50,51,52,53,54,55,56,57,60,61,62,63,64,65,66,69,70,71,72,73,74,75,78,79,80),(0,1,2,9,10,11,18,19,20,27,28,29,30,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,69,70,71,72,73,74,78,79,80),True),None),
 (("Passive large red emergency-form silhouette",2,"s"),"8420ddd9fff050b9f35339919989dc014ac1fca746702e20911858888dcc630d",(7,18),(238,233,216),(39,41,37)):((0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793",(1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,32,37,38,39,40,41,42,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",3,"s"),"023147409f003357c35936c00c20b7a09c581e4507848b18c206b86ccb0484f5",(7,18),(238,233,216),(39,41,37)):((0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793",(1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,32,37,38,39,40,41,42,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",36,"h"),"ac3420cd155490cabefe569238c2d7d70cae4b3785d373fa7ad5be6f956f4e63",(9,18),(238,233,216),(39,41,37)):((0.26,(0,1),2,(7,11),"653821ca81e100d29cdb0e68908cff78745ea16abf62234b63869d2b70112567",(0,1,2,3,9,10,11,12,18,19,20,21,27,28,29,30,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,63,64,65,66,68,69,70,71,72,73,74,75,77,78,79,80),(0,1,2,9,10,11,18,19,20,27,28,29,30,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,69,70,71,72,73,74,78,79,80),False),(0.56,(0,0),2,(6,11),"656ecf332c1242bd304dba1a3ab759fa12b53227b79b1a7770e93cc5f7d4316f",(0,9,18,27,28,29,30,31,32,33,36,37,38,39,40,41,42,45,46,47,49,50,51,54,60,61,62,63,69,70,71,72,78,79,80),(0,1,2,9,10,11,18,19,20,27,28,29,30,31,32,33,34,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,69,70,71,72,73,74,78,79,80),True)),
 (("Fixed pale upper documentary support deck",17,"d"),"0751927975e739436d6a83fe009834a5522f38f55a6e752b892492b711997464",(9,18),(238,233,216),(39,41,37)):((0.42,(0,0),2,(7,11),"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3",(6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80),(6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80),True),None),
 (("Passive large red emergency-form silhouette",33,"s"),"f90555a7d75c2f1f22036a76f84722c14ce1a56bf601c5ca6481073b005fee99",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf",(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,38,39,40,41,42,43,44,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78,79,80),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Same inert nominal 100 by 150 millimetre drum body",37,"t"),"a4dce928faec7bb3f6f0dcec3cfc281affbd9ac3c5d492620161a2fb68e8140d",(4,18),(23,25,22),(245,241,230)):((0.26,(0,1),1,(3,9),"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656",(3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80),(3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79),True),None),
 (("Fixed pale upper documentary support deck",29,"s"),"8354468712ad1a2ba8c28e72dccc95b5f3bcec5b0f89d9adb8695fc677fc3af0",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf",(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,38,39,40,41,42,43,44,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78,79,80),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",2,"s"),"81eae74abbe9705d66f12f1d67914f7699c5461d7a7a4480e4313318aa70840f",(7,18),(238,233,216),(39,41,37)):((0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793",(1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,32,37,38,39,40,41,42,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",3,"s"),"011a2945b87241367b5800421295369c583bbc04eee1fbe3f1a068472cf44782",(7,18),(238,233,216),(39,41,37)):((0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793",(1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,32,37,38,39,40,41,42,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",33,"s"),"8982f0e025ac07ef10d0446891ba8a469fa97597d664505b57c62b9abaafa721",(7,18),(238,233,216),(39,41,37)):((0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793",(1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,32,37,38,39,40,41,42,46,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Fixed pale upper documentary support deck",29,"s"),"a0645e86cc792731044322737c4bb361650ec697e5c806fd875f8755284ba7ce",(7,18),(238,233,216),(39,41,37)):((0.42,(0,0),1,(5,7),"49af861a78214986e7400301f0d76008f87e06be6a1fcf91a2b4cb88eb7c2fca",(2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,38,39,40,41,42,43,44,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78,79,80),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",2,"s"),"8e8fca69687efc9470475c0aa2d9b58e1f1bbbd254c5428696b3f7ec1425f6e3",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52",(2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,38,39,40,41,42,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",3,"s"),"7d782eb8dce89b9f4e1be0cd7f8a221a3a00e614c2d6193ed17ce9eedc4d5ec1",(7,18),(23,25,22),(245,241,230)):((0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52",(2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,38,39,40,41,42,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",33,"s"),"5191a2eaa64889068f9c79231bbe61df1d1e44db40af09d754791bd1f30e7ef5",(8,18),(23,25,22),(245,241,230)):((0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52",(2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,38,39,40,41,42,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",2,"s"),"7341e813ff826d0f9b3cc88721f91f66a12e1317e5b4827eee512cc8766fbb09",(7,18),(238,233,216),(39,41,37)):((0.26,(1,1),1,(5,7),"be1ab7a72ed22be34fa008d2dfb2028650c1e4db6243afa7c91fedb5e96c2494",(0,1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",3,"s"),"1c5eec6abb4936e0d1caec745e81d7693f0fae0b4e8a18158230024f76f3bfe3",(7,18),(238,233,216),(39,41,37)):((0.26,(1,0),1,(5,7),"be1ab7a72ed22be34fa008d2dfb2028650c1e4db6243afa7c91fedb5e96c2494",(0,1,2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,47,48,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,72,73,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,17,18,19,20,21,24,27,28,29,30,31,36,37,38,39,40,41,42,43,44,48,49,50,51,52,53,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
 (("Passive large red emergency-form silhouette",33,"s"),"5630fa76d2327ed71dbb6527986a7c975aafbfa45ff580fb88d5667e11330072",(8,18),(238,233,216),(39,41,37)):((0.56,(0,0),2,(5,7),"eb94828ff829e622a7ac392ecaf8181a9bef49a468806ba42e1211f1cb06c273",(2,3,4,5,6,9,10,11,12,13,14,15,18,19,20,21,22,23,24,27,28,29,30,38,39,40,41,42,49,50,51,52,53,54,55,56,57,58,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),(2,3,4,5,6,9,10,11,12,13,14,15,16,18,19,20,21,27,28,29,30,31,32,37,38,39,40,41,42,43,48,49,50,51,52,53,54,55,56,59,60,61,62,63,64,65,66,67,68,69,70,71,74,75,76,77,78),True),None),
}
NE200_FLOATING_PHASE_SCOPES={k[0]for k in NE200_FLOATING_PHASES}
def source_float_phase(region,scope,font,size,target,bg):
 if scope not in NE200_FLOATING_PHASE_SCOPES or font!='twentieth' or size!=15.04:return None
 return NE200_FLOATING_PHASES.get((scope,SHA(region.tobytes()),region.size,tuple(target),tuple(bg)))
def exact_float_phase(reg,threshold,ltrim,rtrim,vi,mm,aa,bb,counter):
 return reg is not None and reg==(threshold,(ltrim,rtrim),vi,mm.size,SHA(mm.tobytes()),tuple(sorted(aa)),tuple(sorted(bb)),counter)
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
 phase=source_float_phase(region,source_scope,font,size,target,bg);phasePrimary=False;phaseCounter=phase is None or phase[1]is None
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
      counter=selected_counterform(source_scope,aa,mm)
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and counter
      if phase is not None:
       phasePrimary|=exact_float_phase(phase[0],threshold,ltrim,rtrim,vi,mm,aa,bb,counter)
       if phase[1]is not None:phaseCounter|=counter and exact_float_phase(phase[1],threshold,ltrim,rtrim,vi,mm,aa,bb,counter)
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
 signed|=phase is not None and phasePrimary and phaseCounter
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
  if scope in CURRENT_FLOATING_SIGNED or scope in NE200_FLOATING_PHASE_SCOPES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
'light-physical-overview':('physical','overview',ZERO),
'light-physical-controls':('physical','controls',ZERO),
'light-physical-ports':('physical','ports',ZERO),
'light-physical-beacon':('physical','beacon',ZERO),
'light-physical-door':('physical','door',ZERO),
'light-physical-side-glazed':('physical','side',ZERO),
'light-physical-front-glazed':('physical','front',ZERO),
'light-physical-front-open':('physical','front',OPEN),
'light-physical-chamber':('physical','chamber',OPEN),
'light-physical-drum':('physical','drum',OPEN),
'light-physical-drum-alternate':('physical','drum',ALTERNATE),
'light-physical-support':('physical','support',OPEN),
'light-physical-rearDetail':('physical','rearDetail',ZERO),
'light-original-direct':('direct','overview',ZERO),
'light-original-direct-front':('direct','front',ZERO),
'light-original-history':('history','overview',ZERO),
'dark-physical-overview':('physical','overview',ZERO),
'dark-physical-controls':('physical','controls',ZERO),
'dark-physical-door':('physical','door',ZERO),
'dark-physical-side-glazed':('physical','side',ZERO),
'dark-physical-front-glazed':('physical','front',ZERO),
'dark-physical-front-open':('physical','front',OPEN),
'dark-physical-drum':('physical','drum',OPEN),
'dark-physical-drum-alternate':('physical','drum',ALTERNATE),
'dark-physical-support':('physical','support',OPEN),
'dark-physical-rearDetail':('physical','rearDetail',ZERO),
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
  counts=raster_proof(im,clip,x,g,paired);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-ports','light-physical-beacon','light-physical-support','dark-physical-support'):need(counts['glyphs']>0,'actual selected passive source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(len(N['blobs'])==2,'exact two immutable original source PNG Blob creation')
 source_blob_order(N,E,origin)
def source_blob_order(N,E,origin):
 pins=E['pins'];d=N['digests']
 for e in E['source']['embedded']:
  need(e['asset'] in ('direct','history'),'exact immutable original source image asset')
  v=exact_embedded_png(e,N['blobs'],origin);n=pins['direct']['bytes'] if e['asset']=='direct'else pins['history']['rawBytes'];d0=next(q for q in d if q['bytes']==n)
  need(all(type(o)is int for o in (d0['afterOrdinal'],v['ordinal'],v['revocations'][0]['ordinal'],N['binds'][0]['ordinal']))and d0['afterOrdinal']<v['ordinal']<v['revocations'][0]['ordinal']<N['binds'][0]['ordinal'],'actual exact source image Blob create/revoke after owning raw source admission and before initial physical renderer grant')
 return True

FIRST_RUN=53268355910;FIRST_HEAD='61f9647fda0ef4e586251a3ef946da19aa356174';FIRST_TREE='a85af9edf5269ef7b91bfb50d6b75ecc9a1b1436';FIRST_BRANCH='equipment/qa-06-05-ne200-physical-first-101219'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=0,strictRed=True,failedStrictStep=10,nativeStarted=False,nativeQualified=False,reason='all four capture and strict jobs failed before native capture because stale first workflow required 20 source tests/passes while actual exact approved source and existing tests pass 23')
FIRST_EXPECTED=json.loads('{"run":{"id":53268355910,"head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174","head_branch":"equipment/qa-06-05-ne200-physical-first-101219","status":"completed","conclusion":"failure","event":"push","run_attempt":1},"jobs":[{"id":164962944141,"name":"capture (desktop)","status":"completed","conclusion":"failure","run_id":53268355910,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"failure","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164962943802,"name":"capture (narrow_320)","status":"completed","conclusion":"failure","run_id":53268355910,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"failure","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164962944150,"name":"capture (narrow_390)","status":"completed","conclusion":"failure","run_id":53268355910,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"failure","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164962944063,"name":"capture (narrow_768)","status":"completed","conclusion":"failure","run_id":53268355910,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"failure","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"skipped","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164964547734,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53268355910,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"failure","number":10},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"skipped","number":11},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"skipped","number":12},{"name":"Exact current first natural four-case physical union","status":"completed","conclusion":"skipped","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]}],"artifacts":[{"id":18452724267,"name":"ne200-physical-desktop","size_in_bytes":404736,"digest":"sha256:b4647ed34e6c3d9865df1285fba580656a7d9549327e314bb464e8c77c667b6c","expired":false,"workflow_run":{"id":53268355910,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-first-101219","head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174"}},{"id":18453359601,"name":"ne200-physical-narrow_320","size_in_bytes":405440,"digest":"sha256:27ff31d49ee63212730e6c11e4759d8faa7bab18cfab284b2119aa5ce452345c","expired":false,"workflow_run":{"id":53268355910,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-first-101219","head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174"}},{"id":18453961007,"name":"ne200-physical-narrow_390","size_in_bytes":405405,"digest":"sha256:2632402869e56ec4058c94b9652ad60526c526bc4c38a6992c7c4093b3366d2f","expired":false,"workflow_run":{"id":53268355910,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-first-101219","head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174"}},{"id":18453678629,"name":"ne200-physical-narrow_768","size_in_bytes":404717,"digest":"sha256:e6619cb23bdf2ab78d5a958bc71a24348bec32dbeacf3189015c229687f02105","expired":false,"workflow_run":{"id":53268355910,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-first-101219","head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174"}},{"id":18454202307,"name":"ne200-physical-strict-union","size_in_bytes":402353,"digest":"sha256:b1c2dc05780dec544877c1c58459e590206c05a08acc56e060cb51d98d22ee19","expired":false,"workflow_run":{"id":53268355910,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-first-101219","head_sha":"61f9647fda0ef4e586251a3ef946da19aa356174"}}],"members":{"ne200-physical-strict-union":["browser-selftest.json","build.log","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.CiVoDW6z.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/06-05/review/index.html","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json"],"ne200-physical-narrow_390":["artifact-inventory.json","browser-selftest.json","build.log","chrome.txt","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","first-natural-event.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.CiVoDW6z.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/06-05/review/index.html","runner.json","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json"],"ne200-physical-narrow_768":["artifact-inventory.json","browser-selftest.json","build.log","chrome.txt","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","first-natural-event.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.CiVoDW6z.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/06-05/review/index.html","runner.json","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json"],"ne200-physical-narrow_320":["artifact-inventory.json","browser-selftest.json","build.log","chrome.txt","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","first-natural-event.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.CiVoDW6z.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/06-05/review/index.html","runner.json","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json"],"ne200-physical-desktop":["artifact-inventory.json","browser-selftest.json","build.log","chrome.txt","clip22-selftest.json","clip24-selftest.json","compiled-manifest.json","first-natural-event.json","lineage.json","node22.txt","node24.txt","oracle.json","oracle22.json","production-paint-selftest.json","raw/_astro/BufferGeometryUtils.C2ZuqmFE.js","raw/_astro/GLTFLoader.DEQ_xH2x.js","raw/_astro/OrbitControls.CvX0IEyR.js","raw/_astro/SiteSearch.CyoqXoau.js","raw/_astro/client.BpK0GUeu.js","raw/_astro/hooks.module.Dtm_W4Ov.js","raw/_astro/jsxRuntime.module.DyQSt29u.js","raw/_astro/preact.module.D9mvYqus.js","raw/_astro/preload-helper.BlTxHScW.js","raw/_astro/review.astro_astro_type_script_index_0_lang.CiVoDW6z.js","raw/_astro/signals.module.B3kLpxlL.js","raw/_astro/three.core.NlUKceL7.js","raw/_astro/three.module.CPZQEbcc.js","raw/scripts/theme.js","raw/scripts/viewer-theme.js","raw/simulations/equipment/06-05/review/index.html","runner.json","scan22-selftest.json","scan24-selftest.json","sites.json","source-pins.json","source22.tap","source24.tap","union-selftest.json"]}}')
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first native RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first four capture RED before native, original strict RED job/step conclusions')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five original native artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first artifact ID, byte size, SHA, source head and branch')
 return FIRST_MARK
def first_raw(root,common):
 import zipfile
 need(first_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==FIRST_MARK,'exact immutable first native metadata')
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json'}|{r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'exact first five immutable native source ZIPs and direct API records')
 for r in FIRST_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact first raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='ne200-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==len(FIRST_EXPECTED['members'][r['name']])and sorted(ns)==FIRST_EXPECTED['members'][r['name']]and z.testzip()is None,'exact first original member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, lexical proof and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first native same-source compiled raw member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':89} and rz('browser-selftest.json')=={'positive':8,'negative':34} and rz('union-selftest.json')=={'positive':176,'negative':978},'exact original first dual scanner5/89 and historic modeled receipts')
   need(all(rz(n)=={'positive':4,'negative':4}for n in ('clip22-selftest.json','clip24-selftest.json')),'exact old source clip receipts')
   sites=rz('sites.json');lexical_ray_clip(sites);need(sites[0]['rayClip']['near']==.002 and sites[1]['rayClip']['near']==.002 and sites[0]['rayClip']['far']==12,'exact historical source native clip .002/12 valid; only stale source TAP workflow count failed')
   need(z.read('production-paint-selftest.json')==(common/'production-paint-selftest.json').read_bytes(),'exact first source compiled native paint modeled receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 23$',t,re.M)and re.search(r'^# pass 23$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'exact before-browser source test receipt')
   need(not any(n.endswith(('.png','capture.json','status.json','browser.log','union.json','jobs.json'))or n.startswith('published/')for n in ns),'exact first pre-native raw artifact never contained any actual browser or strict output')
   if strict:
    need('runner.json'not in ns and 'artifact-inventory.json'not in ns,'exact original strict prerequisite-only partial')
   else:
    case=r['name'].removeprefix('ne200-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH,'exact first official pre-native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first partial inventory membership')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact first raw partial inventory digest '+n)
 return FIRST_MARK


SECOND_RUN=53269821733;SECOND_HEAD='c9f0f11b2188b918d89df2668f501ac7ef4946af';SECOND_TREE='9996d32cd6ae059bfa46bd634d660a940c230d67';SECOND_BRANCH='equipment/qa-06-05-ne200-physical-second-101219'
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=14,nativeStarted=True,nativeQualified=False,reason='second genuine native four captures succeeded; strict INOVENSO / NE200 source member signed continuous core under shared registration failed before aggregate')
SECOND_EXPECTED=json.loads('{"run":{"id":53269821733,"head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af","head_branch":"equipment/qa-06-05-ne200-physical-second-101219","status":"completed","conclusion":"failure","event":"push","run_attempt":1},"jobs":[{"id":164967576446,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53269821733,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact second natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164967576150,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53269821733,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact second natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164967576353,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53269821733,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact second natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164967576407,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53269821733,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact second natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164969647879,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53269821733,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved NE200 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":11},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":12},{"name":"Retain exact first official native RED raw evidence","status":"completed","conclusion":"success","number":13},{"name":"Exact current second natural four-case physical union","status":"completed","conclusion":"failure","number":14},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":15},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":27},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":28},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":29},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":30},{"name":"Complete job","status":"completed","conclusion":"success","number":31}]}],"artifacts":[{"id":18454755951,"name":"ne200-physical-desktop","size_in_bytes":6266752,"digest":"sha256:069650d565e4c0e4dce6b26f496471ede97c4de77ed04d06c4df3cb3a1f07a99","expired":false,"workflow_run":{"id":53269821733,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-second-101219","head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af"}},{"id":18454371629,"name":"ne200-physical-narrow_320","size_in_bytes":4299206,"digest":"sha256:b5eb2f436f32c56af23a978c7db4f2b96d3debe75db53cc2ec93996db70fc272","expired":false,"workflow_run":{"id":53269821733,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-second-101219","head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af"}},{"id":18454732005,"name":"ne200-physical-narrow_390","size_in_bytes":4407761,"digest":"sha256:05a906b9e3b9f081c1bf1fc7d7a1f4fd18cd2eec666b891a82f5990e7a452159","expired":false,"workflow_run":{"id":53269821733,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-second-101219","head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af"}},{"id":18454353389,"name":"ne200-physical-narrow_768","size_in_bytes":5563197,"digest":"sha256:29f7bb9f3d100f2aab472bb727c9bf5ba39d9229380d9002e86593f68b8aea0a","expired":false,"workflow_run":{"id":53269821733,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-second-101219","head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af"}},{"id":18454008484,"name":"ne200-physical-strict-union","size_in_bytes":3078314,"digest":"sha256:b87d2ab198cf177ed03e6949307fcc2ca90c0de4e327054ba7f7d5e185c3e4c9","expired":false,"workflow_run":{"id":53269821733,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-05-ne200-physical-second-101219","head_sha":"c9f0f11b2188b918d89df2668f501ac7ef4946af"}}]}')
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second native RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second four captures GREEN and strict RED terminal')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five original native artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second artifact ID byte size digest source head branch')
 return SECOND_MARK
def second_raw(root,common,firstroot):
 import zipfile
 need(first_raw(firstroot,common)==FIRST_MARK,'exact first pre-native RED preserved independently')
 need(second_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==SECOND_MARK,'exact immutable second native metadata')
 need({p.name for p in root.iterdir()}=={'run.json','jobs.json','artifacts.json'}|{r['name']+'.zip'for r in SECOND_EXPECTED['artifacts']},'exact second five original ZIP and API records')
 for r in SECOND_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact second raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='ne200-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(71 if strict else 119)and z.testzip()is None,'exact second original member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second QA tree and unchanged source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json','production-paint-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact second/current unchanged source and compiled graph '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact second original same-source compiled raw member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':89}and rz('browser-selftest.json')=={'positive':8,'negative':34}and rz('union-selftest.json')=={'positive':177,'negative':986},'exact second historical source and modeled receipts')
   need(all(rz(n)=={'positive':4,'negative':4}for n in ('clip22-selftest.json','clip24-selftest.json')),'exact second source clip receipts')
   if strict:
    need(z.read('union.json')==b'' and 'capture.json'not in ns and rz('prior-first-verified.json')==FIRST_MARK,'exact second official strict RED with first pre-native RED marker')
    for p in firstroot.iterdir():
     n='prior-first/'+p.name
     if p.suffix=='.zip':need(z.read(n)==p.read_bytes(),'exact second stored original first raw '+n)
     else:need(rz(n)==read(p),'exact second stored original first metadata '+n)
   else:
    case=r['name'].removeprefix('ne200-physical-');desk=case=='desktop';runner=rz('runner.json')
    need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH,'exact second natural native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second natural branch event')
    need(rz('status.json')==dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]),'actual second native capture succeeded without strict qualification')
    q=rz('capture.json');N=q['native']
    need(q['schema']=='bts.ne200.physical-native-capture.v1'and q['case']==case and q['revision']==SECOND_HEAD and len(q['snapshots'])==(176 if desk else 163)and len(q['geometry'])==(58 if desk else 56)and len(q['actions'])==(61 if desk else 55)and len(q['images'])==26 and [i['name']for i in q['images']]==IMAGE_NAMES and len(N['hits'])==len(N['arms'])==len(N['raySetups'])==10 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==2 and len(N['paints'])==13 and N['writes']==[],'actual second complete native source captures, no strict qualification')
    for im in q['images']:
     for k in ('full','model'):
      raw=z.read(im[k]);need(len(raw)==im[k+'Bytes']and SHA(raw)==im[k+'Sha']and Image.open(io.BytesIO(raw)).format=='PNG','actual second original viewport PNG '+im[k])
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second raw original native inventory')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact second raw original member '+n)
 return SECOND_MARK


def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 23$',s,re.M)and re.search(r'^# pass 23$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 23 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-06-05-ne200-physical-native.yml']+['scripts/equipment-models/06-05-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 currentSites=read(common/'sites.json');v=dict(positive=1,negative=10,stationSHA256=currentSites[0]['sha256'],vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d');need(read(root/'production-paint-selftest.json')==read(common/'production-paint-selftest.json')==v,'actual emitted current source production constructor and paint modeled proof')
 for fn in ('clip22-selftest.json','clip24-selftest.json'):need(read(root/fn)==read(common/fn)=={'positive':4,'negative':4},'exact independent source visual clipping vs actual native source assigned camera interval model')
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==72,'exact complete source pin roster')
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
 need(C['schema']=='bts.ne200.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);lexical_presentation_clock(sites);raf_ledger(N,sites,origin);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};mapHistory={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs,mapHistory)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-cap':('controls','Passive large red emergency-form silhouette',None),'passive-port':('ports','Fixed opaque exterior capped connector 3',None),'passive-beacon':('beacon','Fixed amber inactive beacon upper dome',None),'native-door-open':('door','Same transparent front documentary window','door'),'native-drum-alternate':('drum','Same inert nominal 100 by 150 millimetre drum body','drum'),'passive-support':('support','Fixed pale upper documentary support deck',None),'dark-passive-cap':('controls','Passive large red emergency-form silhouette',None),'dark-native-door-open':('door','Same transparent front documentary window','door'),'dark-native-drum-alternate':('drum','Same inert nominal 100 by 150 millimetre drum body','drum'),'dark-passive-support':('support','Fixed pale upper documentary support deck',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete ten actual exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('return-drum','drum'),('return-door-auto-view','door'),('dark-return-drum','drum'),('dark-return-door-auto-view','door')] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete actual return dry motions and current source asset revisit')
 need([a['name']for a in A if a['kind']=='reset']==['native-reset','terminal-reset'],'complete actual native reset controls')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','bitmaps','measurements','rafRequests','rafCallbacks'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime'),('bodyOrdinal','bodyTime')):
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
 plan='light-overview passive-cap-view passive-cap labels-off labels-on passive-port-view passive-port passive-beacon-view passive-beacon light-glass-labels-off light-door-view light-side-glazed-view light-front-glazed-view native-door-open-view native-door-open light-front-open-view light-glass-labels-on light-chamber-view light-drum-view native-drum-alternate return-drum passive-support-view passive-support return-door-auto-view light-rear-view'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag'.split()
 plan+='native-reset original-direct direct-overview direct-front original-history history-overview first-return-physical revisit-direct revisit-history return-physical site-dark dark-overview dark-passive-cap-view dark-passive-cap dark-glass-labels-off dark-door-view dark-side-glazed-view dark-front-glazed-view dark-native-door-open-view dark-native-door-open dark-front-open-view dark-glass-labels-on dark-drum-view dark-native-drum-alternate dark-return-drum dark-passive-support-view dark-passive-support dark-return-door-auto-view dark-rear-view terminal-reset'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='ne200-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 motionActions=[a for a in A if a['kind']=='button'and a['control']in DURATIONS or a['kind']=='ray'and a['action']in DURATIONS]
 need(all(sum(S[a['before']]['ordinal']<f['ordinal']<S[a['after']]['ordinal']for a in motionActions)==1 for f in N['frames']if f['source']['moving']),'every actual current moving renderer frame belongs exactly one admitted native source command')
 need(all(sum(S[a['before']]['ordinal']<f['ordinal']<S[a['after']]['ordinal']for a in motionActions)==1 for f in N['rafRequests']+N['rafCallbacks']),'every actual native source RAF event belongs exactly one admitted dry motion action bracket')
 motion_token_roster(N['rafRequests'],len(motionActions))
 usedG=set()
 for a in A:
  x,z=S[a['before']],S[a['after']];need(x['ordinal']<z['ordinal']and a['before']==a['name']+':before'and a['after']==a['name']+':after','actual named current source action bracket')
  if a['kind']=='zero':zero_check(a,x,S[a['held']],z)
  else:action_check(a,x,z,G,N,E,sites,origin,used)
  for k in ('preGeometry','geometry'):
   if k in a:
    usedG.add(a[k]);g=G[a[k]];q=x if k=='preGeometry'else z
    need(g['source']==q['source']and g['camera']==q['camera']and q['ordinal']<g['ordinal'] and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual action current same source geometry/camera causal checkpoint')
 native_asset_revisit(A,S,G)
 counts=[];images={i['name']:i for i in I}
 for i in I:
  usedG.add(i['geometry']);pair=None
  if i['name'].startswith('dark-physical-') and ('light-'+i['name'][5:]) in images:
   j=images['light-'+i['name'][5:]];pair=dict(image=j,before=S[j['before']],after=S[j['after']],geometry=G[j['geometry']],root=root,viewport=viewport)
  counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,pair))
 glassSamples=0
 for kind,one,two in (('front','light-physical-front-glazed','light-physical-front-open'),('front','dark-physical-front-glazed','dark-physical-front-open'),('side','light-physical-side-glazed','dark-physical-side-glazed')):
  i,j=images[one],images[two]
  with Image.open(root/i['full'])as aa,Image.open(root/j['full'])as bb:glassSamples+=source_glass_pair(kind,aa.convert('RGB'),S[i['before']],G[i['geometry']],bb.convert('RGB'),S[j['before']],G[j['geometry']])
 need(glassSamples>=3*9*20,'actual complete native source front and both fixed side transparent pane contribution')
 need(len(mapHistory)==2 and len({v[3]for v in mapHistory.values()})==2 and {v[3]for v in mapHistory.values()}=={v['id']for v in N['bitmaps']} and not ({v[1]for v in mapHistory.values()} & {v[1]for v in paintIDs.values()}) and not ({v[2]for v in mapHistory.values()} & {v[2]for v in paintIDs.values()}),'exact all two mapped original native Bitmap/material/texture owners consumed; no physical plaque identity alias')
 need(usedG==set(G)and len(paintIDs)==13 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==13 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==10 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),bridgeUnobservableUnique=sum(q['bridgeUnobservableUnique']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx,glassPixels=glassSamples)


def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact old first native RED history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 if a.prior_second_check_only:need(a.prior_root and a.prior_second_root and a.independent,'exact second historical native RED CLI');print(json.dumps(second_raw(a.prior_second_root,a.independent,a.prior_root),sort_keys=True));return
 need(a.prior_root and a.prior_second_root,'exact first and second RED historical originals required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently verified first native RED history');second=second_raw(a.prior_second_root,common,a.prior_root);need(second==read(common/'prior-second-verified.json'),'exact independently verified second native RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent source default Raycaster construction, separate from explicit current source camera clipping');lexical_ray_clip(sites)
 lexical_presentation_clock(sites)
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official third natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'ne200-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('ne200-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.ne200.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical acquisition or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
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
 for p in (ZERO,OPEN,ALTERNATE):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,door=True),dict(ZERO,door=float('nan')),dict(ZERO,door=-.01),dict(ZERO,door=1.01),dict(ZERO,drum=1),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,door=.5),True))
 for p,k,q in ((ZERO,'door',OPEN),(OPEN,'door',ZERO),(OPEN,'drum',ALTERNATE),(ALTERNATE,'drum',OPEN)):yes(lambda p=p,k=k,q=q:need(transition(p,k)==q,'exact inverse dry source pose'))
 for p,k in ((ZERO,'drum'),(ALTERNATE,'door'),(ZERO,'foreign')):no(lambda p=p,k=k:transition(p,k))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==26,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="ne200-physical-doc-root"><section><div id="ne200-physical-doc-frame"><div id="ne200-physical-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':159,'triangles':34834},'direct':{'meshes':53,'triangles':8823},'history':{'meshes':97,'triangles':15636}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==13,'exact source native plaque roster'))
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  for j,original in enumerate(w['lines']):
   anchor=[w['width']/2,w['height']*(j+1)/(len(w['lines'])+1)];adv,ref,rb,_=font_label_ref(original,sz,'alphabetic');shift=sz*(1753-477)/4096;metric=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift]
   mask=Image.new('L',(w['width'],w['height']));mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
   yes(lambda:line_shape(mask,original,sz,anchor,adv,metric,None,shift,w))
   no(lambda:line_shape(Image.new('L',mask.size),original,sz,anchor,adv,metric,None,shift,w))
   # Current real source letter negative, same exact slot with filled area, no broad raster credit.
   wrong=Image.new('L',mask.size);ImageDraw.Draw(wrong).rectangle((round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1]),round(anchor[0]+rb[2])-1,round(anchor[1]+shift+rb[3])-1),fill=255)
   if original!='I':no(lambda:line_shape(wrong,original,sz,anchor,adv,metric,None,shift,w))
 # Exact current small registered source plaques and same-slot wrong-member masks.
 def small_source(w,alter=None,dx=0,dy=0):
  t=w['lines'][0];sz=w['initialFontSize'];adv,ref,rb,advances=font_label_ref(t,sz,'alphabetic');W,H=ref.size;anchor=[w['width']/2,w['height']/2];shift=sz*(1753-477)/4096;metrics=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift]
  cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
  mask=Image.new('L',(w['width'],w['height']));F=ImageFont.truetype(FONT,sz)
  if alter:
   new=ref.copy();j,alt=alter;lo,hi=cuts[j:j+2];a=ref.crop((lo,0,hi,H));orig=a.getbbox();bb=F.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=F,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox()).resize((orig[2]-orig[0],orig[3]-orig[1]));b=Image.new('L',a.size);b.paste(im,(orig[0],orig[1]));new.paste(b,(lo,0));mask.paste(new,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
  else:ImageDraw.Draw(mask).text((anchor[0]+dx,anchor[1]+shift+dy),t,font=F,fill=255,anchor='ms')
  line_shape(mask,t,sz,anchor,adv,metrics,None,shift,w)
 for w in E['states']['physical']['labels']:
  if w['name'] not in ('Passive control documentation 0','Passive control documentation 1','Passive control documentation 2','Passive control documentation 3','Fascia documentary large cap context'):continue
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda w=w,dx=dx,dy=dy:small_source(w,None,dx,dy))
  for j,c in enumerate(w['lines'][0]):
   for alt in {'I':'T','E':'F','N':'M','R':'B','P':'R','O':'Q','S':'5','T':'I'}.get(c,''):no(lambda w=w,j=j,alt=alt:small_source(w,(j,alt)))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=159,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,OPEN):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('drum','matrix',[0]*16),('support','position',[0,.01,0]),('door','rotation',[.1,0,0]),('base','visible',False),('support','scale',[1,.01,1]),('support','parent','foreign'),('drum','path',[999]),('base','uuid',q0['parts']['drum']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(OPEN,view='drum'),E));no(lambda:source_state(st(ZERO,view='drum'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='drum',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='door',mode='none'):
  goal=transition(p,k);auto=mode=='auto';v='instrument' if auto else 'door' if mode!='none'else'overview';old=st(p,view='support'if auto else v);new=st(goal,view=v);revision=3 if auto else 2;new['serial']=revision;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name='Fixed pale upper documentary support deck' if auto else 'Same transparent front documentary window'
   loc=oracle(['--locate'],dict(asset='physical',pose=p,view='support'if auto else v,width=323,height=458,name=name,owner='support'if auto else'door',action=None if auto else k))
   ref={q:loc['hit'][q]for q in ('name','path','local')};ref['uuid']='exact-modeled-current-source-mesh'
  def decorate(src):
   if ref is not None:
    src['selected']=ref['name'];src['anchor']=dict(ref,world=independent_motion_anchor(E,src,ref))
   return src
  if mode in ('button','auto'):decorate(old)
  decorate(new)
  lease=decorate(dict(st(p,view=v),serial=2)) if auto else old
  post=decorate(dict(lease,moving=True,motion=m0,serial=revision,lastFrame=None))
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=100,time=10000,camera={'renderOrdinal':64})
  base=dict(token=1,type='click',id='ne200-physical-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  arm=hit=None
  if mode=='ray':
   base.update(type='pointerup',id=DOC,tag='CANVAS',pointOwnsCanvas=True,context=1,nativeLost=False,buttons=0,pointerId=1,pointerType='mouse',button=0,primary=True)
   doc={q:base[q]for q in ('documentToken','timeOrigin','url')}
   arm=dict(doc,ordinal=6,time=6,eventOrdinal=5,eventToken=1);hit=dict(doc,ordinal=7,time=7,eventOrdinal=5,eventToken=1,armOrdinal=6,hit=dict(ref,action=k,effectiveAction=k))
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  j=axis(k);R=[];C=[];F=[];prev=post;reqordinal=10;reqtime=11
  for i in range(5):
   o=20+10*i;tm=2000+1500*i;ts=tm-1;elapsed=i*D/4;t=elapsed/D;sm=t*t*(3-2*t);disp=dict(p,**{j:p[j]+(goal[j]-p[j])*sm})
   m=dict(m0,presented=ts,elapsed=elapsed)
   frame=decorate(dict(st(p,disp,v),moving=True,motion=prev['motion'],serial=revision))
   after=decorate(dict(st(p,disp,v),moving=True,motion=m,serial=revision)) if i<4 else new
   ident=dict(id=i+1,token=i+1,requestOrdinal=reqordinal,requestTime=reqtime,requestStack='model',context=1,motionToken=1,documentToken='doc',timeOrigin=1,url='local')
   R.append(dict(ident,ordinal=reqordinal,time=reqtime,source=prev))
   c=dict(ident,callbackOrdinal=o,callbackTime=tm,timestamp=ts,ordinal=o,time=tm,sourceBefore=prev,sourceAfter=after,afterOrdinal=o+7,afterTime=tm+7,error=None);C.append(c)
   F.append(dict(source=frame,ordinal=o+1,time=tm+1,afterOrdinal=o+2,afterTime=tm+2,raf=raf_projection(c)))
   if i==4:F.append(dict(source=new,ordinal=o+4,time=tm+4,afterOrdinal=o+5,afterTime=tm+5,raf=raf_projection(c)))
   prev=after;reqordinal=o+3;reqtime=tm+3
  N=dict(events=[early,bubble],frames=F,arms=[]if arm is None else[arm],hits=[]if hit is None else[hit],rafRequests=R,rafCallbacks=C)
  mid=F[2]['source'];middle=mid['displayPose'];tail=F[-2]['source']
  if auto:
   optics=oracle(['--camera','instrument',323,458,'physical']);optics['rect']=mkrect(0,0,323,458);af=dict(source=lease,ordinal=8,time=8,afterOrdinal=9,afterTime=9,raf=None,optics=optics,before={'draws':1},after={'draws':2});N['frames']=[af,*F]
   yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
   no(lambda:motion_check(k,a,z,dict(N,frames=F),early,arm,hit,E))
   for field,value in [('view','overview'),('target',[0,0,0]),('selected','foreign'),('labelOn',False),('serial',1)]:
    ff=dict(af,source=dict(lease,**{field:value}));no(lambda ff=ff:motion_check(k,a,z,dict(N,frames=[ff,*F]),early,arm,hit,E))
   no(lambda:motion_check(k,a,z,dict(N,frames=[dict(af,optics=dict(optics,matrix=[0]*16)),*F]),early,arm,hit,E))
   return

  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(F[0],source=tail),*F[1:]]),early,arm,hit,E))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='drum' if j!='drum'else'door';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
  no(lambda:motion_check(k,a,z,dict(N,events=[early,dict(bubble,ordinal=95,time=9999)]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=F[:-1]),early,arm,hit,E))
  for field,value in [('timestamp',None),('motionToken',2),('error','render rejected'),('sourceAfter',new),('sourceBefore',dict(C[1]['sourceBefore'],motion=dict(C[1]['sourceBefore']['motion'],elapsed=D/2)))]:
   badC=[*C];badC[1]=dict(C[1],**{field:value});no(lambda badC=badC:motion_check(k,a,z,dict(N,rafCallbacks=badC),early,arm,hit,E))
  badF=[*F];badF[1]=dict(F[1],raf=None);no(lambda:motion_check(k,a,z,dict(N,frames=badF),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,rafRequests=R[:-1]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,rafCallbacks=[C[0],C[2],C[1],*C[3:]]),early,arm,hit,E))

  for field,value in [('labelOn',False),('selected','foreign selected mesh'),('anchor',dict(name='foreign',path=[999],uuid='foreign',local=[0,0,0],world=[0,0,0])),('target',[9,9,9]),('physical','foreign-root')]:
   badF=[*F];badF[2]=dict(F[2],source=dict(F[2]['source'],**{field:value}));no(lambda badF=badF:motion_check(k,a,z,dict(N,frames=badF),early,arm,hit,E))
  badEarly=dict(early,source=dict(old,labelOn=False));no(lambda:motion_check(k,a,z,dict(N,events=[badEarly,bubble]),badEarly,arm,hit,E))
  for mutation in (dict(labelOn=False),dict(selected='foreign selected mesh')):
   rr=[*R];cc=[*C];rr[2]=dict(R[2],source=dict(R[2]['source'],**mutation));cc[1]=dict(C[1],sourceAfter=dict(C[1]['sourceAfter'],**mutation));cc[2]=dict(C[2],sourceBefore=dict(C[2]['sourceBefore'],**mutation))
   no(lambda rr=rr,cc=cc:motion_check(k,a,z,dict(N,rafRequests=rr,rafCallbacks=cc),early,arm,hit,E))
  if ref is not None:
   for field,value in [('world',[8,8,8]),('uuid','foreign'),('local',[.1,.2,.3]),('path',[0,999])]:
    badF=[*F];badF[2]=dict(F[2],source=dict(F[2]['source'],anchor=dict(F[2]['source']['anchor'],**{field:value})));no(lambda badF=badF:motion_check(k,a,z,dict(N,frames=badF),early,arm,hit,E))
 for p,k in ((ZERO,'door'),(OPEN,'door'),(OPEN,'drum'),(ALTERNATE,'drum')):native_motion_model(p,k)
 native_motion_model(ZERO,'door','button');native_motion_model(ZERO,'door','ray');native_motion_model(OPEN,'door','auto')

 # Both trusted primary pointer endpoints own the exact source canvas
 # hit-tested by the native browser, not a self-contradictory foreign ID.
 base=dict(stage='early',id=DOC,pointOwner=DOC,trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,button=0,pointerType='mouse',context=1,nativeLost=False,pointerId=1,x=20,y=30)
 p0=[dict(base,type='pointerdown',buttons=1),dict(base,type='pointerup',buttons=0)]
 yes(lambda:pointer_pair(p0,[20,30]))
 for j in range(2):
  q=copy.deepcopy(p0);q[j]['pointOwner']='foreign-source-entity';no(lambda q=q:pointer_pair(q,[20,30]))
 # Exact source-owned first-fit native-shaped modeled paint, both
 # transparent one-line and opaque two-line caution. All actual candidate
 # short-circuit measurements are retained and source stack span is checked.
 def paint_model(w,mode=None):
  o='http://127.0.0.1:9999';f='/_astro/resmap-source.js';span=dict(file=f,line=0,column=0,endLine=0,endColumn=40)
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
 for w in E['states']['physical']['labels']:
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
 # Exact native same-document original PNG Blob modeled receipts.
 origin='http://127.0.0.1:9999';blobrows=[]
 for e in E['source']['embedded']:
  blobrows.append(dict(sha256=e['sha256'],size=e['bytes'],base64=e['base64'],type=e['mimeType'],documentURL=origin+ROOT,url=origin+ROOT,blobURL='blob:'+origin+'/'+str(e['index']),revocations=[dict(blobURL='blob:'+origin+'/'+str(e['index']))]))
 # Exact source lexical clip grant: both site records, typed spans and
 # source expressions bound to current pointer setup/label measure functions.
 def clip_span(field,col,fn):
  call='q.'+field+'=c.'+field
  return dict(line=0,column=col,endLine=0,endColumn=col+len(call),call=call,functionSha256=fn)
 f1='a'*64;f2='b'*64
 clip0=dict(near=.002,far=12,pointer=dict(near=clip_span('near',10,f1),far=clip_span('far',30,f1)),label=dict(near=clip_span('near',60,f2),far=clip_span('far',80,f2)))
 baseSite=dict(file='/_astro/current.js',ray='q',camera='c',raySetup=dict(line=0,column=50,functionSha256=f1),labelMeasure=dict(line=0,column=100,functionSha256=f2),rayClip=clip0)
 ss=[dict(baseSite,phase='render'),dict(copy.deepcopy(baseSite),phase='ray')]
 yes(lambda:lexical_ray_clip(ss))
 for field,value in [('near',.0004),('far',8),('far',12.0),('near',False),('near','0.002'),('pointer',None)]:
  q=copy.deepcopy(ss);q[0]['rayClip'][field]=value;q[1]['rayClip'][field]=value;no(lambda q=q:lexical_ray_clip(q))
 for a,b,k,value in [('pointer','near','call','foreign.near=c.near'),('label','far','functionSha256','a'*64),('pointer','near','line',False),('pointer','far','column',1),('label','near','endColumn',61)]:
  q=copy.deepcopy(ss)
  for z in q:z['rayClip'][a][b][k]=value
  no(lambda q=q:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip']['far']=12.0;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip']['pointer']['near']['line']=False;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss)
 for z in q:z['rayClip']['pointer']['near'].update(column=1,endColumn=1+len('q.near=c.near'))
 q[1]['rayClip']['pointer']['near']['column']=True;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip'].pop('label');no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['file']='/_astro/foreign.js';no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[0]['rayClip']['pointer']['near']['file']='/_astro/foreign.js';q[1]['rayClip']['pointer']['near']['file']='/_astro/foreign.js';no(lambda:lexical_ray_clip(q))
 origin='http://127.0.0.1:9999';ident=dict(documentToken='current-doc',timeOrigin=1,url=origin+ROOT);blobs=[];bits=[]
 for e in E['source']['embedded']:
  i=e['index'];url='blob:'+origin+'/'+str(i);blobs.append(dict(sha256=e['sha256'],size=e['bytes'],base64=e['base64'],type=e['mimeType'],documentURL=origin+ROOT,url=origin+ROOT,blobURL=url,ordinal=10+8*i,revocations=[dict(blobURL=url,ordinal=15+8*i)]))
  bits.append(dict(ident,id=i+1,ordinal=11+8*i,time=11+8*i,writes=0,type=e['mimeType'],bytes=e['bytes'],options={'premultiplyAlpha':'none','colorSpaceConversion':'none'},argCount=2,stack='modeled exact source stack',width=e['width'],height=e['height'],resolvedOrdinal=12+8*i,resolvedTime=12+8*i,rawSHA256=e['sha256'],bodyOrdinal=13+8*i,bodyTime=13+8*i))
 B=dict(ident,ordinal=120,time=120,writes=[],blobs=blobs,bitmaps=bits,binds=[{'ordinal':80}])
 yes(lambda:need(len(bitmap_decode_check(B,E,origin))==2,'exact native-shaped independent Bitmap source inputs'))
 for key,v in [('rawSHA256',E['source']['embedded'][1]['sha256']),('type','image/jpeg'),('bytes',0),('options',{}),('width',400),('documentToken','foreign'),('url','foreign'),('resolvedOrdinal',10),('bodyOrdinal',120),('id',True)]:
  q=copy.deepcopy(B);q['bitmaps'][0][key]=v;no(lambda q=q:bitmap_decode_check(q,E,origin))
 q=copy.deepcopy(B);q['bitmaps'].pop();no(lambda:bitmap_decode_check(q,E,origin))
 def geometry_map_model(asset):
  raw=E['states'][asset]['geometry'];ms=[dict(r,uuid=asset+':'+str(r['path']))for r in raw];by={tuple(v['path']):v for v in ms};m=[]
  for e in E['source']['embedded']:
   if e['asset']!=asset:continue
   path=e['owners'][0]['path'];r=by[tuple(path)];i=e['index'];j=next(j for j,v in enumerate(r['material'])if v['map'] is not None)
   m.append(dict(path=path,name=r['name'],uuid=r['uuid'],materialIndex=j,materialUUID='source-mat-'+str(i),mapUUID='source-map-'+str(i),bitmapID=i+1,decodeOrdinal=bits[i]['ordinal'],width=e['width'],height=e['height'],flipY=False,bytes=e['width']*e['height']*4,rgbaSHA256=SHA(png_rgba_source(e['base64'])),rgbaBase64=base64.b64encode(png_rgba_source(e['base64'])).decode()))
  return dict(ident,writes=0,ordinal=90,afterOrdinal=95,source={'asset':asset},meshes=ms,mappedImages=m)
 for e in E['source']['embedded']:
  raw=png_rgba_source(e['base64'])
  def receipt(b):return dict(bytes=len(b),rgbaBase64=base64.b64encode(b).decode(),rgbaSHA256=SHA(b))
  yes(lambda e=e,raw=raw:source_bitmap_rgba(e,receipt(raw)))
  indices=[next((i for i in range(0,len(raw),4)if test(raw[i+3])),None)for test in (lambda a:a==0,lambda a:a==255,lambda a:0<a<255)]
  for i in indices:
   if i is not None:
    q=bytearray(raw);q[i+3]=(q[i+3]+1)%256;no(lambda e=e,q=q:source_bitmap_rgba(e,receipt(q)))
  for i in indices[:2]:
   if i is not None:
    q=bytearray(raw);q[i]=(q[i]+30)%256;no(lambda e=e,q=q:source_bitmap_rgba(e,receipt(q)))
  if indices[2]is not None:
   i=next(i for i in range(0,len(raw),4)if 20<=raw[i+3]<=230)
   q=bytearray(raw);a=raw[i+3];p=premul_code(raw[i],a);q[i]=min(255,p*255//a);yes(lambda:source_bitmap_rgba(e,receipt(q)))
   q=bytearray(raw);q[i]=0 if raw[i]>127 else 255;no(lambda:source_bitmap_rgba(e,receipt(q)))
 D=geometry_map_model('direct');H=geometry_map_model('history');P=geometry_map_model('physical');mh={}
 yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(H,E,B,mh));yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(P,E,B,mh))
 yes(lambda:need(len(mh)==2,'exact two distinct original source texture owners'))
 for k,v in [('rgbaSHA256','0'*64),('rgbaBase64','AAAA'),('bitmapID',2),('decodeOrdinal',-1),('path',[999]),('mapUUID','foreign-revisit')]:
  q=copy.deepcopy(H);q['mappedImages'][0][k]=v;no(lambda q=q:mapped_owner_check(q,E,B,dict(mh)))
 q=copy.deepcopy(H);q['mappedImages'].pop();no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(H);q['mappedImages'][1]=q['mappedImages'][0];no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(H);q['documentToken']='foreign';no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(P);q['mappedImages']=[H['mappedImages'][0]];no(lambda:mapped_owner_check(q,E,B,{}))
 # Complete native-shaped exact source asset SELECT and renderer authority.
 old=st(ZERO);new=st(ZERO,asset='direct');old['serial']=7;new['serial']=9
 rr=mkrect(26,193,323,458);ls=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458);old['lastFrame']=new['lastFrame']=ls
 def modcam(src,ordinal):
  c=oracle(['--camera',src['view'],323,458,src['asset']]);c.update(scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,backing=[323,458],pixelRatio=1,rect=rr,renderOrdinal=ordinal,scroll=[0,0],active=src['active']);return c
 c0=modcam(old,2);c1=modcam(new,16)
 def sel(asset):return dict(id='ne200-physical-doc-asset',tag='SELECT',current=True,disabled=False,value=asset,options=[dict(value=k,text=t,selected=k==asset,disabled=False)for k,t in ASSET_TEXT])
 common=dict(documentToken='doc',timeOrigin=123,url=origin+ROOT,writes=0)
 ax=dict(common,ordinal=1,time=1,source=old,camera=c0,controls={'asset':sel('physical')})
 az=dict(common,ordinal=30,time=30,source=new,camera=c1,controls={'asset':sel('direct')})
 ar=[]
 for i,(tt,stage,ord0)in enumerate([('keydown','early',10),('keydown','bubble',11),('input','early',12),('input','bubble',13),('change','early',14),('change','bubble',20),('keyup','early',21),('keyup','bubble',22)]):
  ar.append(dict(common,ordinal=ord0,time=ord0,token=i//2+1,type=tt,stage=stage,id='ne200-physical-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,key='ArrowDown'if tt in ('keydown','keyup')else None,selected=sel('physical'if tt=='keydown'else'direct'),source=copy.deepcopy(old if i<5 else new)))
 af=dict(common,ordinal=16,afterOrdinal=17,time=16,afterTime=17,source=new,scene='scene',camera='camera',context=1,canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=rr,pixelRatio=1,backing=[323,458],backingAfter=[323,458],viewport=[0,0,323,458],viewportAfter=[0,0,323,458],cameraMatrix=c1['matrix'],projection=c1['projection'],before=dict(draws=1,clears=1,bad=0),after=dict(draws=2,clears=2,bad=0))
 aa=dict(target='direct',key='ArrowDown')
 yes(lambda:native_asset_action(aa,ax,az,ar,[af]))
 for i,k,v in [(4,'physical','foreign'),(5,'parts',dict(new['parts'],door=dict(new['parts']['door'],uuid='foreign'))),(5,'displayPose',OPEN),(4,'moving',True),(4,'motion',{'action':'door'}),(5,'labelOn',False),(5,'target',[0,0,0]),(4,'ownerMap',0)]:
  q=copy.deepcopy(ar);q[i]['source'][k]=v;no(lambda q=q:native_asset_action(aa,ax,az,q,[af]))
 for k,v in [('physical','foreign'),('displayPose',OPEN),('moving',True),('motion',{'action':'door'}),('labelOn',False),('target',[0,0,0]),('ownerMap',0)]:
  q=dict(af,source=dict(new,**{k:v}));no(lambda q=q:native_asset_action(aa,ax,az,ar,[q]))
 # Native checkbox preference's current renderer is joined to exact same
 # selected source owner and has no unadmitted physical changes.
 lo=st(ZERO,view='controls');lo['selected']='Passive large red emergency-form silhouette';lo['anchor']={'name':lo['selected'],'path':[0,12,21],'uuid':'source-cap','local':[0,0,0],'world':[.1,.2,.3]};ln=dict(lo,labelOn=False)
 lc=modcam(lo,16);lx=dict(common,ordinal=1,time=1,source=lo,camera=lc,controls={'labels':{'checked':True,'disabled':False}},layout={'label':{'visible':True}})
 lz=dict(common,ordinal=30,time=30,source=ln,camera=lc,controls={'labels':{'checked':False,'disabled':False}},layout={'label':{'visible':False}})
 lr=[]
 for i,(tt,stage,ord0)in enumerate([('input','early',10),('input','bubble',11),('change','early',14),('change','bubble',20)]):
  lr.append(dict(common,id='ne200-physical-doc-labels',type=tt,stage=stage,tag='INPUT',ordinal=ord0,time=ord0,token=i//2+1,trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,checked=False,source=ln if i==3 else lo))
 lf=dict(af,source=ln);la=dict(name='labels-off',target=False);L=dict(events=lr,frames=[lf],arms=[])
 yes(lambda:native_label_toggle(la,lx,lz,L))
 for k,v in [('physical','foreign'),('selected','foreign'),('target',[0,0,0]),('displayPose',OPEN),('moving',True),('ownerMap',0)]:
  no(lambda k=k,v=v:native_label_toggle(la,lx,lz,dict(L,frames=[dict(lf,source=dict(ln,**{k:v}))])))
 for k,v in [('ownerMap',0),('physical','foreign'),('target',[0,0,0])]:
  q=copy.deepcopy(lr);q[3]['source'][k]=v;no(lambda q=q:native_label_toggle(la,lx,lz,dict(L,events=q)))
 # Exact actual source camera frame and held snapshot full source authority.
 cf=dict(af,source=lo,scroll=[0,0],cameraMatrix=lc['matrix'],projection=lc['projection'])
 yes(lambda:camera_check(lc,lo,cf,E=E))
 for k,v in [('serial',lo['serial']-1),('generation',lo['generation']+1),('labelOn',False),('selected','foreign'),('physical','foreign'),('ownerMap',0),('target',[0,0,0]),('displayPose',OPEN),('moving',True)]:
  no(lambda k=k,v=v:camera_check(lc,lo,dict(cf,source=dict(lo,**{k:v})),E=E))
 pl=dict(lo,lastFrame=ls);pf=dict(cf,source=pl,afterOrdinal=17,error=None,currentCanvas=True,nativeLost=False,nativeLostAfter=False,after={'draws':10,'clears':3})
 PN=dict(frames=[pf],binds=[{'context':1,'scene':'scene','camera':'camera'}])
 pe=dict(ordinal=22,source=copy.deepcopy(pl),cameraLease={k:lc[k]for k in ('scene','camera','renderOrdinal','matrix','projection','inverse','scroll')},context=1,nativeLost=False,draws=10,clears=3,backing=[323,458],pixelRatio=1,canvasRect=lc['rect'])
 yes(lambda:native_pointer_event_frame(pe,PN,lc,pl))
 no(lambda:native_pointer_event_frame(dict(pe,source=dict(pl,ownerMap=0)),PN,lc,pl))
 no(lambda:native_pointer_event_frame(pe,dict(PN,frames=[dict(pf,source=dict(pl,ownerMap=0))]),lc,pl))


 # Current site theme and camera-only lifecycle cannot mutate source state.
 u0=st(ZERO);u0['serial']=3;uc=modcam(u0,20)
 tx=dict(common,ordinal=10,time=10,source=u0,theme='light',camera=uc)
 tz=dict(common,ordinal=30,time=30,source=u0,theme='dark',camera=uc)
 te=dict(common,ordinal=12,stage='early',type='click',trusted=True,targetCurrent=True,id='themeToggle',tag='BUTTON',source=u0)
 tb=dict(te,ordinal=14,stage='bubble');tf=dict(af,ordinal=20,source=u0)
 TN=dict(events=[te,tb],frames=[tf],themeWrites=[dict(ordinal=13,area='local',key='bts_theme',method='setItem',after='dark',stack='theme.js')],hits=[])
 ta=dict(kind='theme',target='dark')
 yes(lambda:action_check(ta,tx,tz,{},TN,E,[],origin,set()))
 for k,v in [('serial',4),('generation',1),('labelOn',False),('selected','foreign-source'),('ownerMap',0)]:
  no(lambda k=k,v=v:action_check(ta,tx,dict(tz,source=dict(u0,**{k:v})),{},TN,E,[],origin,set()))
  no(lambda k=k,v=v:action_check(ta,tx,tz,{},dict(TN,events=[dict(te,source=dict(u0,**{k:v})),tb]),E,[],origin,set()))
  no(lambda k=k,v=v:action_check(ta,tx,tz,{},dict(TN,frames=[dict(tf,source=dict(u0,**{k:v}))]),E,[],origin,set()))
 wa=dict(kind='wheel',delta=[0,-200]);wt=list(u0['target']);wt[2]=math.nextafter(wt[2],-math.inf);wsrc=dict(u0,target=wt);wc=dict(uc,target=wt,projection=[v*1.1 for v in uc['projection']],renderOrdinal=16)
 we=dict(common,ordinal=12,time=12,stage='early',phase=1,token=1,type='wheel',id=DOC,trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,delta=[0,-200,0,0],source=u0,defaultPrevented=False,hidden=False)
 wb=dict(we,ordinal=20,time=20,stage='bubble',phase=3,source=wsrc,defaultPrevented=True)
 wf=dict(af,ordinal=16,afterOrdinal=17,source=wsrc,optics={'target':wt},cameraMatrix=wc['matrix'],projection=wc['projection'])
 wn=dict(events=[we,wb],frames=[wf],themeWrites=[],hits=[],arms=[]);wx=dict(tx,theme='light');wz=dict(tx,ordinal=30,time=30,camera=wc,source=wsrc)
 yes(lambda:action_check(wa,wx,wz,{},wn,E,[],origin,set()))
 for k,v in [('serial',4),('generation',1),('labelOn',False),('selected','foreign-source'),('ownerMap',0)]:
  no(lambda k=k,v=v:action_check(wa,wx,dict(wz,source=dict(wsrc,**{k:v})),{},wn,E,[],origin,set()))
  no(lambda k=k,v=v:action_check(wa,wx,wz,{},dict(wn,events=[dict(we,source=dict(u0,**{k:v})),wb]),E,[],origin,set()))
  no(lambda k=k,v=v:action_check(wa,wx,wz,{},dict(wn,frames=[dict(wf,source=dict(wsrc,**{k:v}))]),E,[],origin,set()))
 no(lambda:action_check(wa,wx,wz,{},dict(wn,events=[we,dict(wb,source=u0)]),E,[],origin,set()))
 no(lambda:action_check(wa,wx,wz,{},dict(wn,frames=[dict(wf,source=u0)]),E,[],origin,set()))
 no(lambda:action_check(wa,wx,wz,{},dict(wn,frames=[dict(wf,optics={'target':u0['target']})]),E,[],origin,set()))
 no(lambda:action_check(wa,wx,wz,{},dict(wn,events=[we,dict(wb,ordinal=15)]),E,[],origin,set()))
 for delta in (1e-5,.1):
  tt=list(wt);tt[0]+=delta;ss=dict(wsrc,target=tt);cc=dict(wc,target=tt);ff=dict(wf,source=ss,optics={'target':tt})
  no(lambda ss=ss,cc=cc,ff=ff:action_check(wa,wx,dict(wz,source=ss,camera=cc),{},dict(wn,events=[we,dict(wb,source=ss)],frames=[ff]),E,[],origin,set()))

 v0=st(ZERO,view='overview');v1=st(ZERO,view='controls');v1['serial']=v0['serial']+1;vc=modcam(v1,16)
 vx=dict(common,ordinal=1,time=1,source=v0,camera=modcam(v0,2));vz=dict(common,ordinal=30,time=30,source=v1,camera=vc)
 ve=dict(common,ordinal=10,time=10,stage='early',type='click',id='ne200-physical-doc-view-controls',view='controls',tag='BUTTON',trusted=True,targetCurrent=True,phase=1,token=1,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False,source=v0)
 vb=dict(ve,ordinal=20,time=20,stage='bubble',phase=3,source=v1)
 vf=dict(af,source=v1,cameraMatrix=vc['matrix'],projection=vc['projection']);VN=dict(events=[ve,vb],frames=[vf],themeWrites=[],hits=[])
 va=dict(kind='view',target='controls');yes(lambda:action_check(va,vx,vz,{},VN,E,[],origin,set()))
 for k,v in [('ownerMap',0),('physical','foreign'),('labelOn',False),('displayPose',OPEN),('generation',1)]:
  nn=dict(v1,**{k:v});no(lambda nn=nn:action_check(va,vx,dict(vz,source=nn),{},dict(VN,events=[ve,dict(vb,source=nn)],frames=[dict(vf,source=nn)]),E,[],origin,set()))
 roundedTarget=list(v1['target']);roundedTarget[0]=math.nextafter(roundedTarget[0],math.inf)
 vv=dict(v1,target=roundedTarget);vvCam=dict(vc,target=roundedTarget);vvFrame=dict(vf,source=vv)
 yes(lambda:action_check(va,vx,dict(vz,source=vv,camera=vvCam),{},dict(VN,events=[ve,dict(vb,source=vv)],frames=[vvFrame]),E,[],origin,set()))
 no(lambda:action_check(va,vx,dict(vz,source=vv),{},dict(VN,events=[ve,dict(vb,source=vv)],frames=[vvFrame]),E,[],origin,set()))
 for delta in (.000001,.1):
  q=list(v1['target']);q[0]+=delta;nn=dict(v1,target=q);ncam=dict(vc,target=q);no(lambda nn=nn,ncam=ncam:action_check(va,vx,dict(vz,source=nn,camera=ncam),{},dict(VN,events=[ve,dict(vb,source=nn)],frames=[dict(vf,source=nn)]),E,[],origin,set()))

 for lost in (True,False):
  g0=st(ZERO);g1=dict(g0,generation=1);name='webglcontextlost'if lost else'webglcontextrestored';kind='glLose'if lost else'glRestore'
  gx=dict(common,ordinal=1,time=1,source=g0,graphics={'draws':5});gz=dict(common,ordinal=30,time=30,source=g1,graphics={'draws':5 if lost else 6,'nativeLost':lost})
  gi=dict(ordinal=5,context=1);ge=dict(ordinal=10,type=name,stage='early',token=1,trusted=True,targetCurrent=True,context=1,source=g0)
  gp=dict(ge,ordinal=20,stage='post-task',phase=0,nativeLost=lost,defaultPrevented=lost,source=g1)
  GN=dict(events=[ge,gp],interventions=[gi],themeWrites=[],hits=[]);ga=dict(kind=kind,result=gi)
  yes(lambda:action_check(ga,gx,gz,{},GN,E,[],origin,set()))
  for k,v in [('generation',2),('labelOn',False),('selected','foreign'),('ownerMap',0)]:
   nn=dict(g1,**{k:v});no(lambda nn=nn:action_check(ga,gx,dict(gz,source=nn),{},dict(GN,events=[ge,dict(gp,source=nn)]),E,[],origin,set()))
 za=dict(originalStyle='');ci=dict(attribute='',height='',heightPriority='',touchAction='',touchPriority='',length=0);zi=dict(ci,height='0px',heightPriority='important',length=1)
 qc=dict(uc,asset='physical');qz=dict(qc,renderOrdinal=qc['renderOrdinal']+1);qy=dict(qc,rect=mkrect(26,193,323,0))
 zx=dict(source=u0,layout={'canvas':{'inline':ci}},graphics={'draws':5},camera=qc)
 zy=dict(source=u0,layout={'canvas':{'inline':zi}},graphics={'draws':5,'nativeLost':False},camera=qy)
 zz=dict(source=u0,layout={'canvas':{'inline':ci}},graphics={'draws':6},camera=qz)
 yes(lambda:zero_check(za,zx,zy,zz))
 for k,v in [('generation',1),('labelOn',False),('selected','foreign'),('ownerMap',0)]:
  no(lambda k=k,v=v:zero_check(za,zx,dict(zy,source=dict(u0,**{k:v})),zz))
 # Actual native review requires explicit direct/history revisit geometry,
 # not just original asset selection or modeled same map identity.
 Aa=[];Ss={};Gg={}
 for j,(name,asset) in enumerate(ASSET_VISITS):
  gn=name+':geometry';sn=name+':after';src=dict(asset=asset,active='actual-'+asset,roots={asset:dict(uuid='actual-'+asset)});g=geometry_map_model(asset)
  Aa.append(dict(kind='asset',name=name,target=asset,after=sn,geometry=gn));Ss[sn]=dict(source=src,ordinal=10*j+1)
  Gg[gn]=dict(g,name=gn,source=src,ordinal=10*j+2,afterOrdinal=10*j+3)
 yes(lambda:native_asset_revisit(Aa,Ss,Gg))
 no(lambda:native_asset_revisit(Aa[:3]+Aa[-1:],Ss,Gg))
 q=copy.deepcopy(Aa);q[3]['target']='history';no(lambda:native_asset_revisit(q,Ss,Gg))
 q=copy.deepcopy(Gg);q.pop('revisit-direct:geometry');no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);q['revisit-history:geometry']['mappedImages'][0]['mapUUID']='foreign';no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);q['revisit-history:geometry']['mappedImages'].pop();no(lambda:native_asset_revisit(Aa,Ss,q))
 # Current independent source grid is finite and unchanged all ordinary views.
 yes(lambda:need(raster_grid({'width':253},{'asset':'physical','view':'overview'})==(19,14),'source current ordinary fixed lattice'))
 opaque=next(v for v in E['states']['physical']['geometry']if opaque_row(v));path=tuple(opaque['path']);rows={path:opaque};visual={'path':list(path),'distance':.2,'world':[0,0,-.2]};cameraClip=dict(near=.002,far=12,position=[0,0,0],matrix=I)
 yes(lambda:need(raster_owner(dict(hit=visual,surface=visual,renderSurface=visual,renderDepth=.2),rows,{},cameraClip)==path,'exact current explicit source clipped display and native owner'))
 yes(lambda:need(raster_owner(dict(hit={'path':[999]},surface={'path':[999]},renderSurface=visual,renderDepth=.2),rows,{},cameraClip)is None,'foreign raw native source owner cannot credit rendered opaque material'))
 yes(lambda:need(raster_owner(dict(hit=visual,surface=visual,renderSurface=None,renderDepth=None),rows,{},cameraClip)is None,'actual camera clipped raw source hit does not credit raster'))
 for wrong in (dict(renderDepth=.0001),dict(renderDepth=9),dict(renderDepth=True),dict(renderSurface=dict(visual,path=[999])),dict(renderSurface=dict(visual,world=[0,0,-.3])),dict(renderDepth=None),dict(renderSurface=None)):
  no(lambda wrong=wrong:raster_owner(dict(hit=visual,surface=visual,renderSurface=visual,renderDepth=.2)|wrong,rows,{},cameraClip))
 no(lambda:raster_owner(dict(hit=visual,surface=visual),rows,{},cameraClip))
 transparent=dict(opaque,material=[dict(opaque['material'][0],transparent=True)]);yes(lambda:need(raster_owner(dict(hit=visual,surface=visual,renderSurface=visual,renderDepth=.2),{path:transparent},{},cameraClip)is None,'no opaque paint credit through transparent source owner'))
 # Native floating member font family, CSS physical clamp and current source owner keyboard shape.
 yes(lambda:exact_label_family('"Twentieth Century", sans-serif'))
 for wrong in ('"Foreign", "Twentieth Century"','"Twentieth Century Fake", sans-serif','sans-serif, "Twentieth Century"'):
  no(lambda wrong=wrong:exact_label_family(wrong))
 yes(lambda:native_clamp_position(['2px','2px'],[2.,2.],[2.,2.]))
 no(lambda:native_clamp_position(['2px','3px'],[2.,2.],[2.,2.]))
 no(lambda:native_clamp_position(['2px','2px'],[2.,2.],[2.,2.015625]))
 floating_style=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='15.04px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background='rgb(245, 241, 230)',color='rgb(23, 25, 22)',border=['1px']*4,borderColor=['rgb(41, 39, 32)']*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='18.8px',letterSpacing='-0.376px')
 def floating_source_panel(tx,alter=None,phase=0,theme='light'):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20+phase,20,W+14.78125,27.828125);line=mkrect(b['x']+7.390625,b['y']+4.515625,W,17)
  sty=copy.deepcopy(floating_style);bg,ink,border=LABEL_PALETTE[theme];sty.update(background='rgb('+', '.join(map(str,bg))+')',color='rgb('+', '.join(map(str,ink))+')',borderColor=['rgb('+', '.join(map(str,border))+')']*4)
  l=dict(visible=True,style=sty,rect=b,members=[],nodes=[tx],text=tx,lines=[line]);im=Image.new('RGB',(W+56,68),matte_rgb(theme));draw=ImageDraw.Draw(im)
  draw.rectangle((math.floor(b['x']+.5),20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,17)))
   if not ch.isspace():draw.text((x+w/2,line['y']+8.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':theme})==sum(not c.isspace()for c in tx),'exact full current source modeled label members')
 for name in NE200_SELECTED:
  yes(lambda name=name:floating_source_panel(name))
 for name in NE200_SELECTED:
  for j,c in enumerate(name):
   if c in NE200_DISTINCT and c not in ('x','X'):
    no(lambda name=name,j=j:floating_source_panel(name,(j,'X')))

 # Distinct actual source member substitution families, not near-homographs.
 distinct={'o':'ca','s':'5','h':'b','e':'o','b':'h','r':'n','p':'q','n':'u','u':'n','v':'y','c':'o','d':'a','m':'n','g':'q','w':'v','S':'5','F':'E','P':'R','0':'O'}
 for name in NE200_SELECTED:
  for j,c in enumerate(name):
   for wrong in distinct.get(c,''):no(lambda name=name,j=j,wrong=wrong:floating_source_panel(name,(j,wrong)))
 numeric=NE200_SELECTED[4];zero_slots=[j for j,c in enumerate(numeric)if c=='0'];need(zero_slots==[20,21,28],'exact source physical drum nominal documentary numeral slots')
 for theme in ('light','dark'):
  for phase in (0,.25,.5,.75):
   yes(lambda theme=theme,phase=phase:floating_source_panel(numeric,phase=phase,theme=theme))
   for j in zero_slots:no(lambda j=j,theme=theme,phase=phase:floating_source_panel(numeric,(j,'O'),phase,theme))
 # Exact source connector index 3, not arbitrary alternate numerals or letters.
 connector=NE200_SELECTED[1];need(connector[39]=='3'and connector.count('3')==1,'exact current source connector numeral slot')
 for theme in ('light','dark'):
  for phase in (0,.25,.5,.75):
   yes(lambda theme=theme,phase=phase:floating_source_panel(connector,phase=phase,theme=theme))
   for wrong in '012456789BRSOQX':no(lambda wrong=wrong,theme=theme,phase=phase:floating_source_panel(connector,(39,wrong),phase,theme))


 # Exact independent actual source index layers for dense native-shaped
 # modeled paired pixels, not an actual capture. Full source oracle supplies
 # all current positions, ownership, pane/backing geometry and corners.
 def model_glass(kind,w,h):
  c=oracle(['--camera',kind,w,h,'physical']);c.update(rect=mkrect(26,193.40625,w,h),scene='scene',camera='camera',context=1,scroll=[0,0],backing=[w,h],pixelRatio=1,currentCanvas=True,nativeLost=False)
  a=st(ZERO,view=kind);b=st(OPEN if kind=='front'else ZERO,view=kind);a['labelOn']=b['labelOn']=False
  def rows(s):
   return [dict(q,uuid='mesh'+str(q['path']),parentUUID='parent'+str(q['path'][:-1]))for q in expected(s)['geometry']]
  G={'meshes':rows(a)};H={'meshes':rows(b)};R=glass_probes(kind,c);row={tuple(q['path']):q for q in G['meshes']};other={tuple(q['path']):q for q in H['meshes']}
  yes(lambda:glass_world_roster(kind,R['patches']))
  for scenario in ('foreign','duplicate','reorder'):
   pp=copy.deepcopy(R['patches'])
   if scenario=='foreign':pp[0]['sourceWorld'][0]+=.001
   elif scenario=='duplicate':pp[1]['sourceWorld']=pp[0]['sourceWorld']
   else:pp[0],pp[1]=pp[1],pp[0]
   no(lambda pp=pp:glass_world_roster(kind,pp))
  if kind=='side':
   for oldY in (.46,.48):
    pp=copy.deepcopy(R['patches'])
    for q in pp[:3]:q['sourceWorld'][1]=oldY
    no(lambda pp=pp:glass_world_roster(kind,pp))

  common=dict(documentToken='doc',timeOrigin=1,url='local',frame='f',loader='l',executionContext=2,writes=0,layout={'label':{'visible':False}},camera=c)
  x=dict(common,source=a,ordinal=1,theme='light');z=dict(common,source=b,ordinal=2,theme='light'if kind=='front'else'dark')
  aa=Image.new('RGB',(w+60,h+220),matte_rgb(x['theme']));bb=Image.new('RGB',aa.size,matte_rgb(z['theme']))
  for p in R['patches']:
   for pt,q in zip(p['pixels'],p['closed']):
    pt=tuple(pt)
    if kind=='front':
     o=p['opened'][p['pixels'].index(list(pt))];B,S=front_glass_ray(q,o,tuple(p['backingPath']),row,other,c);bb.putpixel(pt,B);aa.putpixel(pt,glass_blends(B,S)[0])
    else:
     S=side_glass_ray(q,row,c);aa.putpixel(pt,glass_blends(matte_rgb('light'),S)[0]);bb.putpixel(pt,glass_blends(matte_rgb('dark'),S)[0])
  for p in R['controls']:
   if p['path']is not None:
    path=tuple(p['path'])
    for pt,q in zip(p['pixels'],p['closed']):
     val=opaque_shade(q,row[path]);aa.putpixel(tuple(pt),val);bb.putpixel(tuple(pt),val)
  def gate(A=aa,X=x,U=G,B=bb,Z=z,V=H):return source_glass_pair(kind,A,X,U,B,Z,V)
  yes(lambda:need(gate()==9*25,'exact native-shaped source dense all nine pane regions positive'))
  for k,v in [('matrix',[0]*16),('rect',mkrect(25,193,w,h)),('context',2)]:
   no(lambda k=k,v=v:gate(Z=dict(z,camera=dict(c,**{k:v}))))
  for k,v in [('asset','direct'),('physical','foreign'),('labelOn',True),('pose',dict(ZERO,door=1)if kind=='side'else ZERO)]:
   no(lambda k=k,v=v:gate(Z=dict(z,source=dict(b,**{k:v}))))
  no(lambda:gate(X=dict(x,layout={'label':{'visible':True}})))
  for path in GLASS_NAMES:
   Q=copy.deepcopy(G);next(r for r in Q['meshes']if tuple(r['path'])==path)['material'][0]['opacity']=1
   no(lambda Q=Q:gate(U=Q))
  p=R['patches'][0];pts=[tuple(q)for q in p['pixels']]
  for rgb in ((255,0,255),matte_rgb('light'),(0,0,0)):
   A=aa.copy()
   for pt in pts:A.putpixel(pt,rgb)
   no(lambda A=A:gate(A=A))
  A=aa.copy()
  for pt in pts[4:]:A.putpixel(pt,(255,0,255))
  no(lambda:gate(A=A))
  A=aa.copy();p=next(q for q in R['controls']if q['path']is not None);pt=tuple(p['pixels'][0]);A.putpixel(pt,(255,0,255));no(lambda:gate(A=A))
  A=aa.copy();p=next(q for q in R['controls']if q['path']is None);pt=tuple(p['pixels'][0]);A.putpixel(pt,(255,0,255));no(lambda:gate(A=A))
  if kind=='front':
   A=aa.copy()
   for p in R['patches']:
    for pt in p['pixels']:A.putpixel(tuple(pt),bb.getpixel(tuple(pt)))
   no(lambda:gate(A=A))
  else:
   B=bb.copy()
   for p in R['patches']:
    for pt in p['pixels']:B.putpixel(tuple(pt),aa.getpixel(tuple(pt)))
   no(lambda:gate(B=B))
 for kind in ('front','side'):model_glass(kind,323,458)
 # Exact first official failed evidence immutable metadata.
 rt=copy.deepcopy(FIRST_EXPECTED['run']);jt={'total_count':5,'jobs':[dict(v,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for v in copy.deepcopy(FIRST_EXPECTED['jobs'])]};at={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(rt,jt,at)==FIRST_MARK,'exact prior first official RED metadata'))
 for k,v in (('conclusion','success'),('run_attempt',2),('head_sha','0'*40),('id',FIRST_RUN+1)):
  no(lambda k=k,v=v:first_meta_values(dict(rt,**{k:v}),jt,at))
 for what in ('step','job','artifact','digest'):
  j1,a1=copy.deepcopy(jt),copy.deepcopy(at)
  if what=='step':next(q for q in next(v for v in j1['jobs']if v['name']=='strict-union')['steps']if q['number']==10)['conclusion']='success'
  if what=='job':j1['jobs'].pop()
  if what=='artifact':a1['artifacts'][0]['id']+=1
  if what=='digest':a1['artifacts'][0]['digest']='sha256:'+'0'*64
  no(lambda j1=j1,a1=a1:first_meta_values(rt,j1,a1))
 # Actual second official exact source glyph mask phases (not synthetic
 # actual native qualification). Original signed source math unchanged.
 phases=[
  (((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,-1),"INOVENSO  /  NE200",(809,80),"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAP/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf+AAAAAAA//gAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/gA//gAAAD/+AAAAB///AAAB//AAAAB//AP/////AH/+AAAAf/wAAD//4AAAAAH//8AAAAAAAAAAAAAAAAfwAAAAAAAAD/+AAAAP/4AP/////AAAAf8AAAAAAAAAAAAAAAAAAAA//gA//wAAAD/+AAAAP///wAAB//AAAAB//AP/////AH/+AAAAf/wAAP//+AAAAAf///gAAAAAAAAAAAAAAA/gAAAAAAAAD//AAAAP/4AP/////AAAD//wAAAAA/+AAAAAAf/AAAA//gA//4AAAD/+AAAA////8AAA//gAAAD//AP/////AH//AAAAf/wAA////gAAAB////4AAAAAAAAAAAAAAA/gAAAAAAAAD//gAAAP/4AP/////AAAf//8AAAAH//wAAAAD//4AAA//gA//4AAAD/+AAAD/////AAA//gAAAD/+AP/////AH//gAAAf/wAB////wAAAH////+AAAAAAAAAAAAAAA/gAAAAAAAAD//gAAAP/4AP/////AAA///+AAAAf//8AAAAP//+AAA//gA//8AAAD/+AAAH/////wAA//wAAAD/+AP/////AH//gAAAf/wAD////8AAAf/////gAAAAAAAAAAAAAB/AAAAAAAAAD//wAAAP/4AP/////AAD////gAAA///+AAAAf///AAA//gA//+AAAD/+AAAf/////4AAf/wAAAH/+AP/////AH//wAAAf/wAH////8AAA//////wAAAAAAAAAAAAAB/AAAAAAAAAD//4AAAP/4AP/////AAH////wAAB////gAAB////gAA//gA///AAAD/+AAA//////8AAf/wAAAH/8AP/////AH//4AAAf/wAH////8AAB//////4AAAAAAAAAAAAAB/AAAAAAAAAD//8AAAP/4AP/////AAP////4AAD////wAAD////wAA//gA///AAAD/+AAB//////+AAP/4AAAH/8AP/////AH//8AAAf/wAP////4AAD//////8AAAAAAAAAAAAAB/AAAAAAAAAD//8AAAP/4AP/////AAf////8AAH////4AAD////4AA//gA///gAAD/+AAD///////AAP/4AAAP/4AP/////AH//8AAAf/wAf////wAAH//////+AAAAAAAAAAAAAD+AAAAAAAAAD//+AAAP/4AP/////AA/////8AAP////8AAH////8AA//gA///wAAD/+AAH///////gAP/4AAAP/4AP/////AH//+AAAf/wAf////gAAP///////AAAAAAAAAAAAAD+AAAAAAAAAD///AAAP/4AP/////AA/////+AAf////8AAP////+AA//gA///wAAD/+AAH///////wAH/8AAAf/4AP/////AH///AAAf/wAf/+//AAAf///////gAAAAAAAAAAAAD+AAAAAAAAAD///AAAP/4AP/////AB/////+AA/////+AAf/////AA//gA///4AAD/+AAP//8A///4AH/8AAAf/wAP/////AH///AAAf/wA//4D+AAAf//4B///gAAAAAAAAAAAAH8AAAAAAAAAD///gAAP/4AP/////AD//4f//AA//////AAf/////AA//gA///8AAD/+AAf//gAH//4AH/+AAAf/wAP/4AAAAH///gAAf/wA//wA8AAA///AAP//wAAAAAAAAAAAAH8AAAAAAAAAD///wAAP/4AP/4AAAAD//AH//AB//+f//AA//+f//gA//gA///8AAD/+AAf//AAB//8AD/+AAA//wAP/4AAAAH///wAAf/wA//gAIAAB//+AAD//4AAAAAAAAAAAAH8AAAAAAAAAD///wAAP/4AP/4AAAAD/+AD//AB//wD//gB//wD//wA//gA///+AAD/+AA//8AAA//8AD/+AAA//gAP/4AAAAH///wAAf/wA//gAAAAB//4AAB//4AAAAAAAAAAAAH8AAAAAAAAAD///4AAP/4AP/4AAAAH/+AB//gD//AB//gB//gA//wA//gA////gAD/+AB//wAAAP/+AB//AAB//AAP/4AAAAH///8AAf/wA//gAAAAD//gAAAf/8AAAAAAAAAAAAP4AAAAAAAAAD///+AAP/4AP/4AAAAH/8AA//gD/+AA//wD/+AAf/4A//gA////gAD/+AB//wAAAH//AB//AAB//AAP/4AAAAH///+AAf/wA//gAAAAH//AAAAP/+AAAAAAAAAAAAP4AAAAAAAAAD///+AAP/4AP/4AAAAH/8AA//gH/8AAf/wD/+AAP/4A//gA////wAD/+AD//gAAAD//AA//gAB//AAP/4AAAAH///+AAf/wA//wAAAAH//AAAAH/+AAAAAAAAAAAAfwAAAAAAAAAD////AAP/4AP/4AAAAH/8AA//gH/8AAP/4D/8AAP/4A//gA////4AD/+AD//AAAAD//gA//gAD/+AAP/4AAAAH////AAf/wA//wAAAAH/+AAAAH/+AAAAAAAAAAAAfwAAAAAAAAAD////gAP/4AP/4AAAAP/4AA//gP/4AAP/4H/8AAH/8A//gA////4AD/+AD//AAAAB//gA//wAD/+AAP/4AAAAH////gAf/wA//4AAAAP/+AAAAD//AAAAAAAAAAAAfwAAAAAAAAAD////gAP/4AP/4AAAAP/4AA//gP/4AAP/4H/8AAH/8A//gA////8AD/+AH/+AAAAB//gAf/wAH/+AAP/4AAAAH////gAf/wA//+AAAAP/8AAAAD//AAAAAAAAAAAAfwAAAAAAAAAD////wAP/4AP/4AAAAP/4AA//gP/4AAH/4H/4AAH/8A//gA//v/+AD/+AH/+AAAAA//gAf/wAH/8AAP/4AAAAH/9//wAf/wAf//gAAAP/8AAAAD//AAAAAAAAAAAA/gAAAAAAAAAD/+//4AP/4AP/4AAAAH/4AB//AP/wAAH/4H/4AAD/8A//gA//v//AD/+AH/+AAAAA//wAf/4AH/8AAP/4AAAAH/8//4Af/wAf//4AAAP/8AAAAB//AAAAAAAAAAAA/gAAAAAAAAAD/+//8AP/4AP/4AAAAAAAAB//AP/wAAH/8P/4AAD/8A//gA//n//AD/+AH/+AAAAA//wAP/4AP/4AAP/////AH/8//4Af/wAf//+AAAP/4AAAAB//AAAAAAAAAAAA/gAAAAAAAAAD/+f/8AP/4AP/////AAAAAB//Af/wAAH/8P/4AAD/+A//gA//j//gD/+AH/8AAAAA//wAP/4AP/4AAP/////AH/8f/8Af/wAP///gAAf/4AAAAB//AAAAAAAAAAAB/gAAAAAAAAAD/+P/+AP/4AP/////AAAAAD//Af/wAAH/8P/wAAD/+A//gA//h//wD/+AH/8AAAAA//wAH/8AP/4AAP/////AH/8P/+Af/wAH///4AAf/4AAAAB//gAAAAAAAAAAB/AAAAAAAAAAD/+H//AP/4AP/////AAAAAD/+Af/wAAD/8P/wAAD/+A//gA//h//wD/+AH/8AAAAA//wAH/8Af/wAAP/////AH/8P//Af/wAH///+AAf/4AAAAB//gAAAAAAAAAAB/AAAAAAAAAAD/+H//AP/4AP/////AAAAAH/+Af/gAAD/8P/wAAD/+A//gA//g//4D/+AP/8AAAAA//wAH/8Af/wAAP/////AH/8H//Af/wAD////AAf/4AAAAB//gAAAAAAAAAAB/AAAAAAAAAAD/+D//gP/4AP/////AAAAAP/8Af/gAAD/8P/wAAD/+A//gA//gf/8D/+AP/8AAAAA//wAD/+A//wAAP/////AH/8D//gf/wAB////gAf/4AAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+B//wP/4AP/////AAAAAP/8Af/gAAD/8P/wAAB/+A//gA//gf/8D/+AP/8AAAAA//wAD/+A//gAAP/////AH/8B//wf/wAAf///wAf/4AAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+B//wP/4AP/////AAAAAf/4Af/gAAD/8P/wAAB/+A//gA//gP/+D/+AH/8AAAAA//wAD//A//gAAP/////AH/8B//wf/wAAH///4Af/4AAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+A//4P/4AP/////AAAAAf/4Af/gAAD/8P/wAAB/+A//gA//gH//D/+AH/8AAAAA//wAB//B//gAAP/////AH/8A//4f/wAAB///4Af/4AAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+Af/8P/4AP/////AAAAA//wAf/gAAD/8P/wAAB/+A//gA//gH//j/+AH/8AAAAA//wAB//B//AAAP/////AH/8Af/8f/wAAAf//8Af/4AAAAB//gAAAAAAAAAAH8AAAAAAAAAAD/+Af/+P/4AP/////AAAAB//wAf/gAAD/8P/wAAB/+A//gA//gD//j/+AH/8AAAAA//wAA//h//AAAP/////AH/8Af/+f/wAAAD//+AP/4AAAAB//AAAAAAAAAAAH8AAAAAAAAAAD/+AP/+P/4AP/////AAAAD//gAf/gAAD/8P/wAAD/+A//gA//gB//z/+AH/+AAAAA//wAA//j/+AAAP/////AH/8AP/+f/wAAAA//+AP/4AAAAD//AAAAAAAAAAAH8AAAAAAAAAAD/+AH//P/4AP/////AAAAD//AAf/gAAD/8P/wAAD/+A//gA//gA//7/+AH/+AAAAB//gAA//j/+AAAP/4AAAAH/8AH//f/wAAAAf/+AP/8AAAAD//AAAAAAAAAAAP4AAAAAAAAAAD/+AD//v/4AP/4AAAAAAAH//AAf/wAAD/8P/wAAD/+A//gA//gA//7/+AH/+AAAAB//gAAf/3/+AAAP/4AAAAH/8AH////wAAAAH//AP/8AAAAD//AAAAAAAAAAAP4AAAAAAAAAAD/+AD//v/4AP/4AAAAAAAP/+AAf/wAAH/8P/4AAD/+A//gA//gAf///+AD//AAAAB//gAAf/3/8AAAP/4AAAAH/8AD////wAAAAH//AP/+AAAAH//AAAAAAAAAAAP4AAAAAAAAAAD/+AB////4AP/4AAAAAAAf/8AAf/wAAH/8P/4AAD/8A//gA//gAP///+AD//AAAAD//gAAf///8AAAP/4AAAAH/8AB////wAAAAD//AH/+AAAAH/+AAAAAAAAAAAP4AAAAAAAAAAD/+AA////4AP/4AAAAAAAf/8AAP/wAAH/4P/4AAD/8A//gA//gAP///+AD//gAAAD//AAAP///8AAAP/4AAAAH/8AA////wAAAAD//AH//AAAAP/+AAAAAAAAAAAfwAAAAAAAAAAD/+AA////4AP/4AAAAAAA//4AAP/wAAH/4H/4AAH/8A//gA//gAH///+AD//wAAAH//AAAP///4AAAP/4AAAAH/8AA////wAAAAB//AH//AAAAP/+AAAAAAAAAAAfwAAAAAAAAAAD/+AAf///4AP/4AAAAAAB//wAAP/4AAP/4H/4AAH/8A//gA//gAD///+AB//wAAAP//AAAP///4AAAP/4AAAAH/8AAf///wABAAD//AD//gAAAf/8AAAAAAAAAAAfwAAAAAAAAAAD/+AAP///4AP/4AAAAAAD//wAAP/4AAP/4H/8AAH/8A//gA//gAD///+AB//4AAAf/+AAAH///wAAAP/4AAAAH/8AAP///wADwAD//AD//wAAA//8AAAAAAAAAAA/gAAAAAAAAAAD/+AAP///4AP/4AAAAAAH//gAAH/8AAP/4H/8AAP/4A//gA//gAB///+AA//8AAA//8AAAH///wAAAP/4AAAAH/8AAP///wAD4AD//AB//4AAB//4AAAAAAAAAAA/gAAAAAAAAAAD/+AAH///4AP/4AAAAAAH//AAAH/8AAf/wD/+AAP/4A//gA//gAA///+AA///AAB//8AAAD///wAAAP/4AAAAH/8AAH///wAH8AH//AB//8AAH//4AAAAAAAAAAA/gAAAAAAAAAAD/+AAD///4AP/4AAAAAAP/+AAAH/+AA//wD/+AAf/4A//gA//gAAf//+AAf//gAH//4AAAD///gAAAP/4AAAAH/8AAD///wAP/AP/+AA///AAP//wAAAAAAAAAAA/gAAAAAAAAAAD/+AAB///4AP/4AAAAAAf/+AAAD/+AA//gD//AAf/wA//gA//gAAf//+AAP//8A///4AAAD///gAAAP/4AAAAH/8AAD///wAf/w//+AA///4B///gAAAAAAAAAAB/AAAAAAAAAAAD/+AAB///4AP/4AAAAAA//8AAAD//AB//gB//gA//wA//gA//gAAP//+AAP///////wAAAB///gAAAP/////AH/8AAB///wA/////+AAf///////gAAAAAAAAAAB/AAAAAAAAAAAD/+AAA///4AP/////AAA//4AAAD//wD//gB//wD//gA//gA//gAAH//+AAH///////gAAAB///AAAAP/////AH/8AAA///wB/////8AAP///////AAAAAAAAAAAB/AAAAAAAAAAAD/+AAAf//4AP/////AAB/////gB//+f//AA//+f//gA//gA//gAAH//+AAD///////AAAAB///AAAAP/////AH/8AAAf//wB/////8AAH//////+AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAf//4AP/////AAD/////gA/////+AA//////AA//gA//gAAD//+AAB//////+AAAAA//+AAAAP/////AH/8AAAf//wD/////4AAD//////8AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAP//4AP/////AAH/////gA/////+AAf/////AA//gA//gAAB//+AAA//////8AAAAA//+AAAAP/////AH/8AAAP//wD/////wAAB//////4AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAH//4AP/////AAP/////gAf////8AAP////+AA//gA//gAAB//+AAAf/////4AAAAAf/+AAAAP/////AH/8AAAH//wB/////gAAA//////wAAAAAAAAAAAD+AAAAAAAAAAAD/+AAAH//4AP/////AAP/////gAP////4AAP////8AA//gA//gAAA//+AAAP/////wAAAAAf/8AAAAP/////AH/8AAAH//wA/////gAAAf/////AAAAAAAAAAAAH8AAAAAAAAAAAD/+AAAD//4AP/////AAf/////gAH////wAAH////4AA//gA//gAAAf/+AAAD/////AAAAAAf/8AAAAP/////AH/8AAAD//wAf////AAAAP////+AAAAAAAAAAAAH8AAAAAAAAAAAD/+AAAB//4AP/////AA//////gAD////gAAD////wAA//gA//gAAAP/+AAAAf///4AAAAAAP/4AAAAP/////AH/8AAAB//wAD///4AAAAA////gAAAAAAAAAAAAP8AAAAAAAAAAAD/+AAAA//4AP/////AB//////gAA///+AAAAf///AAA//gA//gAAAH/+AAAAD///AAAAAAAP/4AAAAP/////AH/8AAAA//wAA///gAAAAAP//+AAAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAAf/4AP/////AD//////gAAf//4AAAAP//8AAA//gA//gAAAD/+AAAAAf/4AAAAAAAH/wAAAAP/////AH/8AAAAf/wAAP/+AAAAAAA//wAAAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAAP/4AP/////AH//////gAAD//gAAAAD//wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAP4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8AAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA","AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/wAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/+AAAAAAA//gAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA//gA//gAAAD/+AAAAD///AAAB//AAAAB//gP////+AH/8AAAAf/wAAH//4AAAAAH//+AAAAAAAAAAAAAAAA/gAAAAAAAAD/+AAAAP/4AP////+AAAA/+AAAAAA/+AAAAAAf/AAAA//gA//wAAAD/+AAAAf///wAAA//gAAAB//AP////+AH/+AAAAf/wAAf//+AAAAA////gAAAAAAAAAAAAAAA/gAAAAAAAAD//AAAAP/4AP////+AAAH//wAAAAH//wAAAAD//4AAA//gA//4AAAD/+AAAB////8AAA//gAAAB//AP////+AH//AAAAf/wAA////gAAAD////4AAAAAAAAAAAAAAA/gAAAAAAAAD//gAAAP/4AP////+AAAf//8AAAAf//8AAAAP//+AAA//gA//4AAAD/+AAAD/////AAA//gAAAD//AP////+AH//AAAAf/wAB////wAAAH////+AAAAAAAAAAAAAAB/AAAAAAAAAD//gAAAP/4AP////+AAB////AAAA///+AAAAf///AAA//gA//8AAAD/+AAAP/////gAAf/wAAAD/+AP////+AH//gAAAf/wAD////4AAAf/////AAAAAAAAAAAAAAB/AAAAAAAAAD//wAAAP/4AP////+AAD////gAAD////gAAB////wAA//gA//+AAAD/+AAAf/////4AAf/wAAAD/+AP////+AH//wAAAf/wAH////8AAA//////wAAAAAAAAAAAAAB/AAAAAAAAAD//4AAAP/4AP////+AAP////wAAH////wAAD////4AA//gA///AAAD/+AAA//////8AAf/4AAAH/8AP////+AH//4AAAf/wAP////4AAB//////4AAAAAAAAAAAAAD+AAAAAAAAAD//8AAAP/4AP////+AAf////4AAP////4AAH////8AA//gA///AAAD/+AAB//////+AAP/4AAAH/8AP////+AH//4AAAf/wAf////wAAD//////8AAAAAAAAAAAAAD+AAAAAAAAAD//8AAAP/4AP////+AA/////8AAP////4AAH////8AA//gA///gAAD/+AAD///////AAP/4AAAH/8AP////+AH//8AAAf/wAf////gAAH//////+AAAAAAAAAAAAAD+AAAAAAAAAD//+AAAP/4AP////+AA/////8AAf////8AAP////+AA//gA///wAAD/+AAH///////gAH/8AAAP/4AP////+AH//+AAAf/wA/////AAAP///////AAAAAAAAAAAAAD+AAAAAAAAAD///AAAP/4AP////+AB/////+AA/////+AAf/////AA//gA///wAAD/+AAP///////gAH/8AAAP/4AP////+AH//+AAAf/wA//4f+AAAf///////AAAAAAAAAAAAAH8AAAAAAAAAD///AAAP/4AP////+AD/////+AB//////AA//////gA//gA///4AAD/+AAf//8B///wAH/8AAAf/4AP////+AH///AAAf/wA//wD+AAA///4D///gAAAAAAAAAAAAH8AAAAAAAAAD///gAAP/4AP////+AD//wf//AB//4P//AA//8H//gA//gA///8AAD/+AAf//gAP//4AD/+AAAf/wAP/4AAAAH///gAAf/wB//gB8AAA///AAf//wAAAAAAAAAAAAH8AAAAAAAAAD///wAAP/4AP/4AAAAD//AH//AD//gD//gB//wB//wA//gA///+AAD/+AA//+AAD//4AD/+AAAf/wAP/4AAAAH///wAAf/wB//AAYAAB//8AAH//wAAAAAAAAAAAAP4AAAAAAAAAD///4AAP/4AP/4AAAAH/+AD//AD//AB//gB//gA//wA//gA///+AAD/+AB//8AAA//8AD//AAA//gAP/4AAAAH///wAAf/wB//AAAAAD//4AAB//4AAAAAAAAAAAAP4AAAAAAAAAD///4AAP/4AP/4AAAAH/+AB//AD/+AA//gB//AAf/wA//gA////AAD/+AB//4AAAf/+AB//AAA//gAP/4AAAAH///4AAf/wB//AAAAAD//wAAA//8AAAAAAAAAAAAP4AAAAAAAAAD///8AAP/4AP/4AAAAH/8AB//gH/8AA//wD/+AAf/4A//gA////gAD/+AD//wAAAP/+AB//AAA//gAP/4AAAAH///8AAf/wB//AAAAAH//gAAAf/8AAAAAAAAAAAAP4AAAAAAAAAD///+AAP/4AP/4AAAAP/8AA//gH/8AAf/wD/+AAP/4A//gA////gAD/+AD//gAAAH/+AB//gAB//AAP/4AAAAH///8AAf/wB//gAAAAH//AAAAP/8AAAAAAAAAAAAfwAAAAAAAAAD///+AAP/4AP/4AAAAP/8AA//gP/4AAf/wH/8AAP/4A//gA////wAD/+AD//AAAAH//AA//gAB//AAP/4AAAAH///+AAf/wB//gAAAAH/+AAAAP/+AAAAAAAAAAAAfwAAAAAAAAAD////AAP/4AP/4AAAAP/4AA//gP/4AAP/4H/8AAH/8A//gA////4AD/+AH//AAAAD//AA//gAD//AAP/4AAAAH////AAf/wB//wAAAAP/+AAAAH/+AAAAAAAAAAAAfwAAAAAAAAAD////gAP/4AP/4AAAAP/4AA//gP/wAAP/4H/4AAH/8A//gA////8AD/+AH/+AAAAD//AAf/wAD/+AAP/4AAAAH////gAf/wA//8AAAAP/8AAAAH/+AAAAAAAAAAAA/gAAAAAAAAAD////wAP/4AP/4AAAAP/4AA//AP/wAAP/4H/4AAH/8A//gA////8AD/+AH/+AAAAB//gAf/wAD/+AAP/4AAAAH////gAf/wA//+AAAAP/8AAAAD//AAAAAAAAAAAA/gAAAAAAAAAD////wAP/4AP/4AAAAP/4AB//AP/wAAH/4H/4AAD/8A//gA//v/+AD/+AH/8AAAAB//gAf/wAH/8AAP/4AAAAH/9//wAf/wA///gAAAP/4AAAAD//AAAAAAAAAAAA/gAAAAAAAAAD/+//4AP/4AP/4AAAAAAAAB//Af/wAAH/4P/4AAD/8A//gA//n//AD/+AP/8AAAAB//gAP/4AH/8AAP////+AH/8//4Af/wAf//8AAAf/4AAAAD//AAAAAAAAAAAA/gAAAAAAAAAD/+f/8AP/4AP////+AAAAAB//Af/wAAH/8P/4AAD/+A//gA//n//AD/+AP/8AAAAA//gAP/4AH/8AAP////+AH/8//4Af/wAf///AAAf/4AAAAB//AAAAAAAAAAAB/AAAAAAAAAAD/+f/8AP/4AP////+AAAAAD/+Af/gAAH/8P/wAAD/+A//gA//j//gD/+AP/8AAAAA//gAP/8AP/4AAP////+AH/8f/8Af/wAP///wAAf/4AAAAB//AAAAAAAAAAAB/AAAAAAAAAAD/+P/+AP/4AP////+AAAAAD/+Af/gAAH/8P/wAAD/+A//gA//h//wD/+AP/8AAAAA//gAH/8AP/4AAP////+AH/8P/+Af/wAP///4AAf/4AAAAB//AAAAAAAAAAAB/AAAAAAAAAAD/+H//AP/4AP////+AAAAAH/+Af/gAAH/8P/wAAD/+A//gA//g//4D/+AP/8AAAAA//wAH/8Af/4AAP////+AH/8H//Af/wAH///+AAf/4AAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+D//gP/4AP////+AAAAAH/8Af/gAAD/8P/wAAB/+A//gA//g//4D/+AP/4AAAAA//wAD/+Af/wAAP////+AH/8H//Af/wAD////AAf/wAAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+D//gP/4AP////+AAAAAP/8Af/gAAD/8P/wAAB/+A//gA//gf/8D/+AP/4AAAAA//wAD/+Af/wAAP////+AH/8D//gf/wAA////gAf/wAAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+B//wP/4AP////+AAAAAf/4Af/gAAD/8P/wAAB/+A//gA//gP/+D/+AP/4AAAAA//wAD/+A//gAAP////+AH/8B//wf/wAAf///wAf/wAAAAB//gAAAAAAAAAAD+AAAAAAAAAAD/+A//4P/4AP////+AAAAAf/4Af/gAAD/8P/wAAB/+A//gA//gP/+D/+AP/4AAAAA//wAB//A//gAAP////+AH/8B//wf/wAAH///4Af/wAAAAB//gAAAAAAAAAAH8AAAAAAAAAAD/+A//4P/4AP////+AAAAA//wAf/gAAD/8P/wAAB/+A//gA//gH//D/+AP/8AAAAA//gAB//A//gAAP////+AH/8A//4f/wAAB///4Af/4AAAAB//AAAAAAAAAAAH8AAAAAAAAAAD/+Af/8P/4AP////+AAAAB//wAf/gAAD/8P/wAAB/+A//gA//gD//j/+AP/8AAAAA//gAB//h//AAAP////+AH/8Af/8f/wAAAP//8Af/4AAAAB//AAAAAAAAAAAH8AAAAAAAAAAD/+AP/+P/4AP////+AAAAD//gAf/gAAH/8P/wAAD/+A//gA//gB//z/+AP/8AAAAA//gAA//h//AAAP////+AH/8AP/+f/wAAAD//8Af/4AAAAB//AAAAAAAAAAAP4AAAAAAAAAAD/+AH//P/4AP////+AAAAD//AAf/gAAH/8P/wAAD/+A//gA//gB//z/+AP/8AAAAB//gAA//j//AAAP/4AAAAH/8AP/+f/wAAAA//+Af/4AAAAD//AAAAAAAAAAAP4AAAAAAAAAAD/+AH//P/4AP/4AAAAAAAH//AAf/gAAH/8P/wAAD/+A//gA//gA//7/+AH/8AAAAB//gAAf/z/+AAAP/4AAAAH/8AH//f/wAAAAf/+AP/4AAAAD//AAAAAAAAAAAP4AAAAAAAAAAD/+AD//v/4AP/4AAAAAAAP/+AAf/gAAH/8P/wAAD/+A//gA//gAf///+AH/+AAAAB//gAAf/z/+AAAP/4AAAAH/8AD////wAAAAP/+AP/8AAAAD//AAAAAAAAAAAP4AAAAAAAAAAD/+AB////4AP/4AAAAAAAf/8AAf/wAAH/4P/4AAD/8A//gA//gAf///+AH/+AAAAD//AAAf/3/+AAAP/4AAAAH/8AD////wAAAAH//AP/8AAAAH/+AAAAAAAAAAAfwAAAAAAAAAAD/+AB////4AP/4AAAAAAA//8AAf/wAAH/4P/4AAD/8A//gA//gAP///+AH//AAAAD//AAAP///8AAAP/4AAAAH/8AB////wAAAAD//AP/+AAAAH/+AAAAAAAAAAAfwAAAAAAAAAAD/+AA////4AP/4AAAAAAA//4AAP/wAAH/4H/4AAD/8A//gA//gAH///+AD//AAAAH//AAAP///8AAAP/4AAAAH/8AA////wAAAAD//AH/+AAAAP/+AAAAAAAAAAAfwAAAAAAAAAAD/+AAf///4AP/4AAAAAAB//wAAP/wAAP/4H/4AAH/8A//gA//gAD///+AD//gAAAH/+AAAP///4AAAP/4AAAAH/8AAf///wAAAAD//AH//AAAAP/8AAAAAAAAAAA/gAAAAAAAAAAD/+AAP///4AP/4AAAAAAD//gAAP/4AAP/4H/8AAH/8A//gA//gAD///+AD//wAAAP/+AAAH///4AAAP/4AAAAH/8AAf///wABAAD//AH//gAAAf/8AAAAAAAAAAA/gAAAAAAAAAAD/+AAP///4AP/4AAAAAAH//gAAP/4AAf/wH/8AAP/4A//gA//gAB///+AB//4AAAf/+AAAH///4AAAP/4AAAAH/8AAP///wADgAH//AD//wAAA//8AAAAAAAAAAA/gAAAAAAAAAAD/+AAH///4AP/4AAAAAAH//AAAH/8AAf/wD/+AAP/4A//gA//gAA///+AB//8AAA//8AAAH///wAAAP/4AAAAH/8AAH///wAH4AH/+AD//4AAB//4AAAAAAAAAAA/gAAAAAAAAAAD/+AAD///4AP/4AAAAAAP/+AAAH/8AA//wD/+AAf/4A//gA//gAA///+AA//+AAD//8AAAD///wAAAP/4AAAAH/8AAH///wAP8AP/+AB//8AAH//4AAAAAAAAAAB/AAAAAAAAAAAD/+AAD///4AP/4AAAAAAf/8AAAH/+AA//gD//AAf/wA//gA//gAAf//+AA///gAP//4AAAD///wAAAP/4AAAAH/8AAD///wAf/g//+AB///AAf//wAAAAAAAAAAB/AAAAAAAAAAAD/+AAB///4AP/4AAAAAA//8AAAD//AB//gB//gA//wA//gA//gAAP//+AAf//8B///wAAAB///gAAAP////+AH/8AAB///wA/////8AA///4D///gAAAAAAAAAAB/AAAAAAAAAAAD/+AAA///4AP////+AAB//4AAAD//gD//AB//wB//gA//gA//gAAP//+AAP///////wAAAB///gAAAP////+AH/8AAB///wA/////8AAf///////gAAAAAAAAAAD+AAAAAAAAAAAD/+AAA///4AP////+AAB/////gB//4P//AA//8H//gA//gA//gAAH//+AAH///////gAAAB///AAAAP////+AH/8AAA///wB/////8AAP///////AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAf//4AP////+AAD/////gB/////+AA//////AA//gA//gAAD//+AAH///////AAAAA///AAAAP////+AH/8AAAf//wD/////4AAP//////+AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAP//4AP////+AAH/////gA/////+AAf/////AA//gA//gAAB//+AAD//////+AAAAA///AAAAP////+AH/8AAAP//wH/////wAAH//////8AAAAAAAAAAAD+AAAAAAAAAAAD/+AAAH//4AP////+AAP/////gAf////8AAP////+AA//gA//gAAB//+AAB//////8AAAAA//+AAAAP////+AH/8AAAP//wD/////gAAD//////4AAAAAAAAAAAH8AAAAAAAAAAAD/+AAAH//4AP////+AAf/////gAf////4AAP////8AA//gA//gAAA//+AAAf/////4AAAAAf/+AAAAP////+AH/8AAAH//wB/////AAAA//////wAAAAAAAAAAAH8AAAAAAAAAAAD/+AAAD//4AP////+AAf/////gAP////wAAH////4AA//gA//gAAAf/+AAAP/////gAAAAAf/+AAAAP////+AH/8AAAD//wA////+AAAAf/////AAAAAAAAAAAAH8AAAAAAAAAAAD/+AAAB//4AP////+AA//////gAH////gAAD////wAA//gA//gAAAf/+AAAH/////AAAAAAP/8AAAAP////+AH/8AAAD//wAf///8AAAAP////+AAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAB//4AP////+AB//////gAD////AAAB////gAA//gA//gAAAP/+AAAB////8AAAAAAP/8AAAAP////+AH/8AAAB//wAH///4AAAAD////4AAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAA//4AP////+AD//////gAA///+AAAAf///AAA//gA//gAAAH/+AAAAf///wAAAAAAP/4AAAAP////+AH/8AAAA//wAB///gAAAAA////gAAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAAf/4AP////+AD//////gAAf//4AAAAP//8AAA//gA//gAAAD/+AAAAH///AAAAAAAH/4AAAAP////+AH/8AAAAf/wAAf/+AAAAAAP//+AAAAAAAAAAAAAP4AAAAAAAAAAAD/+AAAAP/4AP////+AH//////gAAH//gAAAAD//wAAAAAAAAAAAAAAAAAAAAAf/wAAAAAAAH/4AAAAAAAAAAAAAAAAAAAAAAAD/wAAAAAAA//gAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/8AAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAfwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA/gAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAB/AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAD+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH8AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",(3,4)),
  (((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,16),"0",(49,80),"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/AAAAAAA//+AAAAAA///4AAAAAf///AAAAAP///8AAAAH////gAAAD////8AAAB/////gAAA/////4AAAf/////AAAH/////4AAD//8//+AAA//4B//wAAf/4AP/8AAH/8AB//gAD/+AAP/4AA//gAB//AAf/wAAf/wAH/8AAH/8AB//AAA//AAf/gAAP/wAH/4AAD/+AD/+AAA//gA//gAAP/4AP/4AAB/+AD/8AAAf/gA//AAAH/4AP/wAAB/+AD/8AAAf/gA//AAAH/4AP/wAAB/+AD/8AAAf/gA//AAAH/4AP/wAAB/+AD/+AAAf/gA//gAAP/4AP/4AAD/+AB/+AAA//AAf/gAAP/wAH/8AAH/8AB//AAB//AAP/4AAf/wAD/+AAP/4AA//wAH/+AAH/8AB//AAB//gA//wAAf/+Af/8AAD//8//+AAAf/////AAAH/////wAAA/////4AAAH////8AAAA////+AAAAH////AAAAAf///AAAAAD///AAAAAAH//AAAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=","AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAH/wAAAAAAP//gAAAAAP//+AAAAAH///wAAAAH////AAAAD////4AAAB/////AAAAf////wAAAP////+AAAH/////wAAD/////+AAA//8H//gAAf/8Af/8AAH/+AD//AAB//AAf/wAA//gAH/+AAP/4AA//gAH/8AAP/4AB//AAB//AAf/gAAf/wAH/4AAH/8AB/+AAA//AA//gAAP/wAP/4AAD/+AD/8AAA//gA//AAAP/4AP/wAAD/+AD/8AAAf/gA//AAAH/4AP/wAAB/+AD/8AAAf/gA//AAAH/4AP/wAAB/+AD/8AAA//gA//AAAP/4AP/wAAD/+AD/8AAA//gA//gAAP/wAP/4AAD/8AB/+AAA//AAf/gAAf/wAH/8AAH/8AB//AAD/+AAP/4AA//gAD/+AAf/4AA//wAH/8AAH/+AD//AAB//wB//gAAP//B//4AAD/////8AAAf/////AAAD/////gAAA/////wAAAH////4AAAA////8AAAAH///+AAAAAf///AAAAAD///AAAAAAP//AAAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA=",(4,5)),
  (((0,12,23),"Fascia front authorship documentary context","INOVENSO  /  NE200",92,17),"0",(47,80),"AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/AAAAAD//4AAAAP//+AAAAf///AAAB////gAAD////wAAD////4AAH////8AAP////+AAf/////AAf/////AA//+f//gB//wD//wB//gA//wD/+AAf/4D/+AAP/4D/8AAP/4H/8AAH/8H/8AAH/8H/4AAH/8H/4AAD/8P/4AAD/8P/4AAD/+P/wAAD/+P/wAAD/+P/wAAD/+P/wAAD/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAD/+P/wAAD/+P/wAAD/+P/4AAD/+P/4AAD/8P/4AAD/8H/4AAH/8H/4AAH/8H/8AAH/8H/8AAP/4D/+AAP/4D/+AAf/4D//AAf/wB//gA//wB//wD//gA//+f//gA//////AAf/////AAP////+AAP////8AAH////4AAD////wAAAf///AAAAP//8AAAAD//wAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA","AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAf/AAAAAD//4AAAAP//+AAAAf///AAAB////wAAD////4AAH////8AAH////8AAP////+AAf/////AA//////gA//8H//gB//wB//wB//gA//wB//AAf/wD/+AAf/4D/+AAP/4H/8AAP/4H/8AAH/8H/4AAH/8H/4AAH/8H/4AAD/8P/4AAD/8P/4AAD/+P/wAAD/+P/wAAD/+P/wAAD/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAB/+P/wAAD/+P/wAAD/+P/wAAD/+P/wAAD/+P/4AAD/8P/4AAD/8H/4AAD/8H/4AAH/8H/8AAH/8H/8AAP/4D/+AAP/4D/+AAf/4D//AAf/wB//gA//wB//wB//gA//8H//gA//////AAf/////AAP////+AAP////8AAH////4AAD////wAAB////gAAAf///AAAAP//8AAAAD//wAAAAAf+AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA",(4,5)),
  (((0,12,24),"Fascia touchscreen inactive notice","DISPLAY OFF",98,9),"F",(47,65),"AAAAAAAAAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/8AAAAAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAAAAAAAA","AAAAAAAAAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAAAAAAAA",(13,38,39)),
  (((0,12,24),"Fascia touchscreen inactive notice","DISPLAY OFF",98,10),"F",(43,65),"AAAAAAAAAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/8AAAAAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/////gAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAP/4AAAAAAAAAAAA","AAAAAAAAAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/////gAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAf/4AAAAAAAAAAAA",(13,38,39)),
  (((3,14),"Moving front passive context upper","DOCUMENTARY",88,5),"E",(42,58),"AAAAAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAAAAAAAAA","AAAAAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA//AAAAAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAA/////wAAAAAAAAA",(12,23,34,45)),
  (((3,15),"Moving front passive context lower","POWER",141,3),"E",(67,94),"AAAAAAAAAAAAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP//8AAAAAAAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAP///////+AAAAAAAAAAAAAA","AAAAAAAAAAAAAAAAAAAAAAAAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH//+AAAAAAAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAH////////AAAAAAAAAAAAAAAAAAAAAAAAAA",(19,20,73,74)),
 ]
 for scope,txt,shape,na,rb,missing in phases:
  a=Image.frombytes('1',shape,base64.b64decode(na)).convert('L');b=Image.frombytes('1',shape,base64.b64decode(rb)).convert('L')
  yes(lambda a=a,b=b,txt=txt,scope=scope:member_shape(a,b,txt,scope))
  for wrong in ((999,),scope[0]+(1,)):
   z=(wrong,*scope[1:]);no(lambda z=z:member_shape(a,b,txt,z))
  no(lambda:member_shape(a,b,txt,(scope[0],scope[1]+' foreign',*scope[2:])))
  no(lambda:member_shape(a,b,txt,(scope[0],scope[1],scope[2],scope[3]+1,scope[4])))
  no(lambda:member_shape(a,b,txt,(*scope[:4],scope[4]+1)))
  A=a.copy();A.putpixel((0,0),255-A.getpixel((0,0)));no(lambda:need(exact_plaque_phase(A,b,txt,scope,missing),'exact native retained signed phase bytes'))
  B=b.copy();B.putpixel((0,0),255-B.getpixel((0,0)));no(lambda:need(exact_plaque_phase(a,B,txt,scope,missing),'exact independent retained reference phase bytes'))
  no(lambda:need(exact_plaque_phase(a,b,txt,scope,(*missing,7)),'exact signed source missing row phase'))
  if scope[4]>=0:
   wrong={'0':'O','F':'E','E':'F'}[txt];_,wrongMask,_,_=font_label_ref(wrong,scope[3],'alphabetic');x0,y0,x1,y1=b.getbbox()
   A=Image.new('L',shape);A.paste(wrongMask.resize((x1-x0,y1-y0),Image.Resampling.NEAREST),(x0,y0));no(lambda:member_shape(A,b,txt,scope))
   if txt=='0':
    # Source-specific alternate uppercase O at finite plausible
    # registered shifts/compression, exact two actual source slots.
    for dx in (-2,-1,0,1,2):
     for dw in (-2,0,2):
      for dy in (-1,0,1):
       A=Image.new('L',shape);A.paste(wrongMask.resize((x1-x0+dw,y1-y0),Image.Resampling.NEAREST),(x0+dx,y0+dy));no(lambda:member_shape(A,b,txt,scope))

 # Exact source floating phase actual retained native RGB members and
 # independently pinned font references, no source shape threshold waiver.
 floatPhases=[
  (("Passive large red emergency-form silhouette",2,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm2Orm9dywkWhMNCcdHjRFbZu35+7m2Orfw4c+FxkjSXaBdFpMZpG35+7f2OrZw3w+FxkWNFp7pr7L7u7m9fHZ2Orm9dmwglAjFxkWFxkWNGSV0efm2Orm9efLw7CqrZt0VzQWFxw+isHf2OfSrW8xFxkdO1dZSS4WFydMmMjM2Orm9eC+n3lSOycWFxkxX5S+5/Hm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",3,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHf9fHm9fHm9fHm9fHm9fHm9fHm9erL9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm5+7m9dywkWhMNCcdHjRFbZu35+7Z5+7fw4c+FxkjSXaBdFpMZpG35+7Z9fHZw3w+FxkWNFp7pr7L7u7m9fHZ0efm9dmwglAjFxkWFxkWNGSV0efZisHf9efLw7CqrZt0VzQWFxw+isHSmMjMrW8xFxkdO1dZSS4WFydMmMvS5/Hm9eC+n3lSOycWFxkxX5S+5/HZ9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",36,"h"),(9,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHmw+Pfyoc+FxkdSY6+7vHm9fHm9fHm9fHm9fHmw+Pfyoc+FxkdSY6+7vHm9fHm9fHm9fHm9fHmw+Pfyoc+FxkdSY6+7vHm9fHm9fHm9fHm9fHmw+Pfyoc+FxkdSY6+7vHm9fHm9fHm9fHm9fHmw+Pfyoc+FxkWO2RtZkwxHiMqSXac0efm9fHmw+Pfyoc+FxkWFxkWFyMdFxkWFxkxbazS9efEw+Pfyoc+FxkWLGGV2OPSrW8xFxkWQoe+58SBw+Pfyoc+FxkWQoe+7vHf2JtSJRkWO3mw2rNnw+Pfyoc+FxkdSY6+7vHm2J9SJRkWO3mw4MiIw+Pfyoc+FxkdSY6+7vHm2J9SJRkWO3mw5+rLw+Pfyoc+FxkdSY6+7vHm2J9SJRkWO3mw5/Hm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",2,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklTjIlLURZjq+12+DY6Ne1roRTOi8lTjUxWpe77unSx6aHp7u1tItTQTIxTjUxYZ3B7unY4buNemA8NC8lJywxTjIlLUdfm8HS7unY7unY27J2VDglTjIlJzhCYW9ldISNwdrY7um7lF0xTjg8dKnH7unY1L6qzt3Y7uOwh1lBTjIlLT5NgaCq1OPY7unHu4tNOiwlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",3,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykrJyklJyklJyklJyklJyklJyklJzJCJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklOi8lLURZjq+12+DY6Ne1roRTOjIxQTIxWpe77unSx6aHp7u1tItTQTIxJywxYZ3B7unY4buNemA8NC8lJywxVDglLUdfm8HS7unY7unY27J2VDsxlF0xJzhCYW9ldISNwdrY7um7lF88h1lBdKnH7unY1L6qzt3Y7uOwh1Y2OiwlLT5NgaCq1OPY7unHu4tNOi8xJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",36,"h"),(9,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklYT4rWpS77unYx45NNCklJyklJyklJyklJyklYT4rWpS77unYx45NNCklJyklJyklJyklJyklYT4rWpS77unYx45NNCklJyklJyklJyklJyklYT4rWpS77unYx45NNCklJyklJyklJyklJyklYT4rWpS77unY1LKYtMfH6OPMx6NqTjglJyklYT4rWpS77unY7unY7uPY7unY7unHrnI8LTVIYT4rWpS77unY4bVwTjs8dKnH7unYzpdNQF2BYT4rWpS77unYzpRNNCwrToGq6OnY1KBZUW6YYT4rWpS77unYx45NNCwrToGq6OnY1KBZRlyBYT4rWpS77unYx45NNCwrToGq6OnY1KBZOjVCYT4rWpS77unYx45NNCwrToGq6OnY1KBZOiwlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Fixed pale upper documentary support deck",17,"d"),(9,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklOmON1OnY6L52TjIlJyklJyklJyklJyklJyklOmON1OnY6L52TjIlJyklJyklJyklJyklJyklOmON1OnY6L52TjIlJyklJyklJyklJyklJyklOmON1OnY6L52TjIlJyklJy82Z46k1ODY6Ne1tKmq2+nY6L52TjIlJyklQXKY2+nY7unY7unY7unY7unY6L52TjIlJy88erLM7unY27V8Z1pfjrjM7unY6L52Tjg8JzVIjsfY7unHp2k2JyklOmyY2+nY6L52Tj5IJy88erLM7unSx5FTOjI2Z5q77unY6L52Tjg2JyklR3We4enY7unY6OPY7unY7unY6L52TjIlJyklJzI8Z5Sq2+PY6NSqm46TzubY6L52TjIlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",33,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHf9fHm9fHm9fHm9fHm9fHm9fHm9erL9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9dywkWhMNCcdHjRFbZu35+7Z9fHfw4c+FxkjSXaBdFpMZpG35+7Z9fHZw3w+FxkWNFp7pr7L7u7m9fHZ9fHm9dmwglAjFxkWFxkWNGSV0efZ9fHm9efLw7CqrZt0VzQWFxw+isHS9e7SrW8xFxkdO1dZSS4WFydMmMvS9fHm9eC+n3lSOycWFxkxX5S+5/HZ9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Same inert nominal 100 by 150 millimetre drum body",37,"t"),(4,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm58+3vLq30ePm9e7SrWsxFxkqbbDS9e7SrWsxFxkqbbDS2KJZJRkWFxkWFxk+zKBZJRkWFxkWFxk+n8/MrWsxFxkqbbDSdLTGrWsxFxkqbbDS0eDSrWsxFxkqbbDSyuDSrWsxFxkqbbDS9e7SrWsxFxkqbbDS9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Fixed pale upper documentary support deck",29,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9dywkWhMNCcdHjRFbZu35+vS9fHfw4c+FxkjSXaBdFpMZpG35+vS9fHZw3w+FxkWNFp7pr7L7u7m9e7S9fHm9dmwglAjFxkWFxkWNGSV0eTS9fHm9efLw7CqrZt0VzQWFxw+isHZ9e7SrW8xFxkdO1dZSS4WFydMmMvf9fHm9eC+n3lSOycWFxkxX5S+5/Hm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",2,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykloWYxJzVCdJekztrS7uPHwaBqVDsloWYxQWyY2+nY4b6Nm6mwx6lwVDsloWYxQW+e4enY7tGklHVNQTUlJykloWYxJzVCdKO76OnY7unY7tGYdEsroWYxJy8xTmZldHh8p8TM7unSwYdIoWY2ToGq6OnY6Muqwc7S7unMtHtBoWYxJzI2YYeYx9fY7unY1KlwTjUlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",3,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklVDslJzVCdJekztrS7uPHwaBqVDslVDslQWyY2+nY4b6Nm6mwx6lwVDslJyklQW+e4enY7tGklHVNQTUlJykldEsrJzVCdKO76OnY7unY7tGYdEsrwYdILS8xTmZldHh8p8TM7unSwYdItHtBUoGq6OnY6Muqwc7S7unMtHs8TjUlJzI2YYeYx9fY7unY1KlwTjUlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",33,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykrJyklJyklJyklJyklJyklJyklJzJCJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklLURZjq+12+DY6Ne1roRTOjIxJywxWpe77unSx6aHp7u1tItTQTIxJywxYZ3B7unY4buNemA8NC8lJywxJyklLUdfm8HS7unY7unY27J2VDsxJyklJzhCYW9ldISNwdrY7um7lF88Jy88dKnH7unY1L6qzt3Y7uOwh1Y2JyklLT5NgaCq1OPY7unHu4tNOi8xJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Fixed pale upper documentary support deck",29,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklLURZjq+12+DY6Ne1roRTOjU8JywxWpe77unSx6aHp7u1tItTQTU8JywxYZ3B7unY4buNemA8NC8lJy88JyklLUdfm8HS7unY7unY27J2VD48JyklJzhCYW9ldISNwdrY7um7lF88Jy88dKnH7unY1L6qzt3Y7uOwh1QrJyklLT5NgaCq1OPY7unHu4tNOiwlJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",2,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm7vHf0aJ0V0IqHiAjO157tdLf9fHf7tacZi4WFzhZgoBgUFd0rdLf9dac7tKVXyoWFyM+bZSq0eDf9fHm9dKV7vHf0ZtgOxwWFxkWFyNFgrfS9fHf7vHm58iwtaycims+HhkWLGSc4O7m58iIUCMWFy5FX1M4HhkWO3aq4MWI7vHf2LOIZkwxFxkWJUl0tdbf9fHf9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",3,"s"),(7,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9erS9fHm9fHm9fHm9fHm9fHm9fHm9dyj9fHm9fHm9fHm9fHm9fHm9fHm9fHf9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHf0aJ0V0IqHiAjO157tdLf9ee+9dacZi4WFzhZgoBgUFd0rdLf9ee+9dKVXyoWFyM+bZSq0eDf9fHm9ee+9fHf0ZtgOxwWFxkWFyNFgrfS9ee+4O7m58iwtaycims+HhkWLGSc4OS+4MWIUCMWFy5FX1M4HhkWO3aq5+S+9fHf2LOIZkwxFxkWJUl0tdbf9ee+9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",33,"s"),(8,18),(23,25,22),(245,241,230),"9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9eCw9fHm9fHm9fHm9fHm9fHm9fHm9fHm57p09fHm9fHm9fHm9fHm9fHm9fHm9fHm9erL9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHf0aJ0V0IqHiAjO157tdLf9dKV9fHm9dacZi4WFzhZgoBgUFd0rdLf9dKV9fHm9dKVXyoWFyM+bZSq0eDf9fHm9dKV9fHm9fHf0ZtgOxwWFxkWFyNFgrfS9dKV9fHm9fHm58iwtaycims+HhkWLGSc4NCV9fHm7siIUCMWFy5FX1M4HhkWO3aq59CV9fHm9fHf2LOIZkwxFxkWJUl0tdbf9dKV9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm9fHm"),
  (("Passive large red emergency-form silhouette",2,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklNCwxVHuTwc7M7ubS1LiHbk4rJywxOktqtN3Y7tekm5qkx7uTdFErLUtqOk5wu+DY7uO7rotfVEErJyklLU5wNCwxVIGe2+nY7unY7uO7m2k2LSwxNCkrQVdfdHJqlKy76OnY4bJqRy8rQFqBx+PY7t21u77B7unY26ZfTF6BNCwrR2yBtMfM7unY6MeTdEsrJywrJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",3,"s"),(7,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJzI8JyklJyklJyklJyklJyklJyklLURlJyklJyklJyklJyklJyklJyklJywxJyklJyklJyklJyklJyklJyklJyklJywxVHuTwc7M7ubS1LiHbk4rJzVNLUtqtN3Y7tekm5qkx7uTdFErJzVNLU5wu+DY7uO7rotfVEErJyklJzVNLSwxVIGe2+nY7unY7uO7m2k2LTVNRy8rQVdfdHJqlKy76OnY4bJqRztNTF6Bx+PY7t21u77B7unY26ZfQTtNJywrR2yBtMfM7unY6MeTdEsrJzVNJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
  (("Passive large red emergency-form silhouette",33,"s"),(8,18),(238,233,216),(39,41,37),"JyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklLUFZJyklJyklJyklJyklJyklJyklJyklOmaTJyklJyklJyklJyklJyklJyklJyklJzU8JyklJyklJyklJyklJyklJyklJyklJyklJyklJywxVHuTwc7M7ubS1LiHbk4rLU5wJyklLUtqtN3Y7tekm5qkx7uTdFErLU5wJyklLU5wu+DY7uO7rotfVEErJyklLU5wJyklJywxVIGe2+nY7unY7uO7m2k2M05wJyklJykrQVdfdHJqlKy76OnY4bJqTFJwJyklNFqBx+PY7t21u77B7unY26ZfR1JwJyklJywrR2yBtMfM7unY6MeTdEsrLU5wJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJyklJykl"),
 ]
 for scope,shape,target,bg,raw in floatPhases:
  im=Image.frombytes('RGB',shape,base64.b64decode(raw));box=(0,0,*shape)
  yes(lambda:ink_support(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
  no(lambda:need(source_float_phase(im,(scope[0]+' foreign',scope[1],scope[2]),'twentieth',15.04,target,bg) is not None,'exact current source label phase scope'))
  no(lambda:need(source_float_phase(im,scope,'twentieth',15.05,target,bg) is not None,'exact source native label font size'))
  no(lambda:need(source_float_phase(im,scope,'twentieth',15.04,(255,0,255),bg) is not None,'exact source native label phase palette'))
  mm=im.copy();pts=[(x,y)for y in range(mm.height)for x in range(mm.width)if mm.getpixel((x,y))==bg];need(pts,'exact current native source phase exterior pixel');pt=pts[0];v=mm.getpixel(pt);mm.putpixel(pt,(v[0]-1 if v[0]>0 else v[0]+1,v[1],v[2]))
  no(lambda:need(source_float_phase(mm,scope,'twentieth',15.04,target,bg) is not None,'exact current native source phase raw RGB'))
  no(lambda:ink_support(mm,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
 # Independently source-indexed finite paired material shade controls.
 # Actual native qualification still requires full real source peer images.
 for name,width in NE200_SHADE_SCOPES:
  scope=NE200_SHADE_SCOPES[(name,width)];rx,ry,w,h=scope['rect'];r=mkrect(rx,ry,w,h);p=dict(zip(POSE_KEYS,scope['pose']));c=oracle(['--camera',scope['view'],w,h,'physical']);c['rect']=r
  source=dict(asset='physical',view=scope['view'],pose=p);rows={tuple(q['path']):q for q in oracle(['--state'],source)['geometry']}
  visible=next(pt for pt,v in scope['points'].items()if v[0]!=matte_rgb('dark'));coincide=next((pt for pt,v in scope['points'].items()if v[0]==matte_rgb('dark')),None)
  pts=[visible]+([coincide]if coincide is not None else[])
  rs=oracle(['--rays'],dict(asset='physical',pose=p,view=scope['view'],camera=c,width=w,height=h,points=[q for pt in pts for q in source_shade_points(pt,r)],raster=True,normals=True))
  for j,pt in enumerate(pts):
   shadeExpected=scope['points'][pt];qq=rs[20*j:20*j+20];rgb0=shadeExpected[0];status='unobservable'if rgb0==matte_rgb('dark')else'visible'
   yes(lambda:need(source_shade_classify(pt,shadeExpected,qq,scope,c,rows,source,rgb0,rgb0)==status,'exact current visible vs explicitly unobservable dark source registered shade'))
   no(lambda:source_shade_classify(pt,shadeExpected,qq,scope,c,rows,source,(255,0,255),rgb0))
   no(lambda:source_shade_classify(pt,shadeExpected,qq,scope,c,rows,source,rgb0,matte_rgb('light')))
   no(lambda:source_shade_classify((-1,-1),shadeExpected,qq,scope,c,rows,source,rgb0,rgb0))
   wrong=copy.deepcopy(qq);wrong[0]['renderSurface']['face']+=1;no(lambda:source_shade_classify(pt,shadeExpected,wrong,scope,c,rows,source,rgb0,rgb0))
   wrong=copy.deepcopy(qq);wrong[17]['renderSurface']['worldNormal']=[0,0,0];no(lambda:source_shade_classify(pt,shadeExpected,wrong,scope,c,rows,source,rgb0,rgb0))
   wrongRows=copy.deepcopy(rows);wrongRows[scope['path']]['material'][0]['color']='ffffff';no(lambda:source_shade_classify(pt,shadeExpected,qq,scope,c,wrongRows,source,rgb0,rgb0))
   wrongScope=dict(scope,points=dict(scope['points']));wrongExpected=(rgb0,(255,0,255),shadeExpected[2],shadeExpected[3]);wrongScope['points'][pt]=wrongExpected;no(lambda:source_shade_classify(pt,wrongExpected,qq,wrongScope,c,rows,source,rgb0,rgb0))
   wrongScope=dict(scope,points=dict(scope['points']));wrongExpected=(rgb0,shadeExpected[1],shadeExpected[2],shadeExpected[3]+.001);wrongScope['points'][pt]=wrongExpected;no(lambda:source_shade_classify(pt,wrongExpected,qq,wrongScope,c,rows,source,rgb0,rgb0))
 # Exact distinct second official historical RED metadata.
 rt2=copy.deepcopy(SECOND_EXPECTED['run']);jt2={'total_count':5,'jobs':[dict(v,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for v in copy.deepcopy(SECOND_EXPECTED['jobs'])]};at2={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(rt2,jt2,at2)==SECOND_MARK,'exact second official RED metadata'))
 for k,v in (('conclusion','success'),('run_attempt',2),('head_sha','0'*40),('id',SECOND_RUN+1)):
  no(lambda k=k,v=v:second_meta_values(dict(rt2,**{k:v}),jt2,at2))
 for what in ('step','job','artifact','digest'):
  j2,a2=copy.deepcopy(jt2),copy.deepcopy(at2)
  if what=='step':next(q for q in next(v for v in j2['jobs']if v['name']=='strict-union')['steps']if q['number']==14)['conclusion']='success'
  if what=='job':j2['jobs'].pop()
  if what=='artifact':a2['artifacts'][0]['id']+=1
  if what=='digest':a2['artifacts'][0]['digest']='sha256:'+'0'*64
  no(lambda j2=j2,a2=a2:second_meta_values(rt2,j2,a2))
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':220,'negative':1359}


if __name__=='__main__':main()
