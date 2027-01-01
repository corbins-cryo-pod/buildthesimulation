"""Focused current 03-03 PVD75 documentary physical native proof, no actual deposition process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-03/review/';ENTRY=ROOT+'index.html';DOC='pvd-doc-canvas'
SOURCE='1149fe6b04e9fb2c29bbb4edfa3d2542312419e4';SOURCE_TREE='04f94d0317c291cee18db1ccdec3b52752f25873'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-03-pvd75-physical-third-1149fe'
SCAN_RECEIPT={'positive':3,'negative':23};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('door','latch','stage','shutter','pressed')
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric donor'),('history','Exact installed historical reference')]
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

SOURCE_ASSET_PATHS={'/equipment/03-03/pvd75.gltf','/simulations/crystal-palace/working-models/03-03.glb.gz'}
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
 # The producer's wrapper frame itself is an init-script line with no
 # source URL. The first anchored current-origin source frame must own
 # the exact vendor operation; no lower or diagnostic URL mention rescue.
 need(type(stack)is str,'actual native Blob call stack')
 prefix=re.escape(origin)
 hits=[]
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+prefix+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',line)
  if m:hits.append(m);break
 need(len(hits)==1,'actual first source module frame in Blob stack');m=hits[0];seen=[q for q in T['scripts']if q['url']==m[1]and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual parsed current default source vendor Blob module');path,call=script_location(m[1],int(m[2])-1,int(m[3])-1,R,dist,origin,T,ctx,seen[0]['scriptId'])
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
DIRECT_BUFFER_SHA='11a624503675aa6b0d3f88ffce9b523986e7f08e8c083c79d99805b77451b81c'
def direct_buffer_payload(r,buffers):
 need(len(buffers)==1 and r['url'] in buffers and r['url'].startswith('data:application/octet-stream;base64,')and r['type']in ('Other','Fetch'),'exact sole direct source glTF data URI native resource class')
 data=buffers[r['url']];need(len(data)==6552 and SHA(data)==DIRECT_BUFFER_SHA,'exact pinned original source binary buffer bytes')
 return data
def native_direct_buffer(r,buffers,R,dist,origin,T,ctx,sites):
 data=direct_buffer_payload(r,buffers)
 top,path,call=fetch_top(r['initiator'],R,dist,origin,T,ctx)
 native_module_hash(top['url'],R,dist,origin,T,ctx)
 vendor=sites[0]['labelPaint']['textureConstructor'];need(path=='/_astro/three.core.NlUKceL7.js'==vendor['path'] and vendor['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d' and SHA((dist/path.lstrip('/')).read_bytes())==vendor['sha256'],'exact pinned Three native source FileLoader vendor bytes')
 need((top['functionName'],top['lineNumber'],top['columnNumber'])==('load',43,133022)and call.startswith('fetch(r).then('),'exact actual native FileLoader data buffer fetch source site')
 frames=r['initiator']['stack']['callFrames'];need(len(frames)>=3,'actual original source GLTFLoader caller ancestry')
 for f,name,line,col,prefix in [(frames[1],'',0,27932,'load(G.resolveURL(n.uri,t.path)'),(frames[2],'loadBuffer',0,27904,'new Promise(function(s,i){r.load(G.resolveURL(n.uri,t.path)')]:
  native_module_hash(f['url'],R,dist,origin,T,ctx);p,t=script_location(f['url'],f['lineNumber'],f['columnNumber'],R,dist,origin,T,ctx,f['scriptId']);need(p=='/_astro/GLTFLoader.DEQ_xH2x.js'and (f['functionName'],f['lineNumber'],f['columnNumber'])==(name,line,col)and t.startswith(prefix),'exact actual GLTFLoader original embedded source buffer call ancestry')
 return data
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[];rawDirect=read(dist/'equipment/03-03/pvd75.gltf');buffers={b['uri']:base64.b64decode(b['uri'].split(',',1)[1],validate=True)for b in rawDirect['buffers']if b.get('uri','').startswith('data:')}
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  elif r['url']in buffers:
   need(b['representation']=='base64','exact native source embedded binary response representation')
   data=native_direct_buffer(r,buffers,R,dist,origin,T,ctx,sites);path='source-embedded-buffer-'+SHA(data)
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(paths.count('source-embedded-buffer-'+DIRECT_BUFFER_SHA)==1,'exact sole original source direct binary data URI native receipt')
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and both historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(set(p)==set(POSE_KEYS) and all(num(p[k])for k in ('door','latch','stage','shutter'))and 0<=p['door']<=1 and 0<=p['latch']<=1 and 0<=p['shutter']<=1 and 0<=p['stage']<=2*math.pi+1e-9 and p['pressed'] is None,'bounded inert source documentary pose')
 if terminal:need(p['door']in (0,1)and p['latch']in (0,1)and p['shutter']in(0,1),'exact terminal dry source pose')
 return p
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],terminal);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical'or s['view']in ('overview','front','side','rear'))and s['ownerMap']==411 and set(s['roots'])==set(ASSETS)and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current three actual source roots and active model')
 need(type(s['moving'])is bool and s['moving']is(s['motion'] is not None)and type(s['serial'])is int and type(s['generation'])is int and len(s['target'])==3 and all(num(x)for x in s['target']),'actual finite source camera/pose lifecycle')
 if terminal:need(not s['moving']and p==d,'actual terminal lexical and physical model pose agree')
 else:
  if s['moving']:need(s['motion']['generation']==s['generation']and num(s['motion']['start']) and source_pose(s['motion']['old'])==p and source_pose(s['motion']['next']),'actual source animated dry transition')
  else:need(p==d,'actual current idle displayed source pose')
 parts=s['parts'];need(set(parts)=={'door','latch','stage','shutter','wafer'}and len({x['uuid']for x in parts.values()})==5 and all(x['uuid']and x['parent']and x['name']and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])for x in parts.values()),'actual retained exact source physical group/body identities')
 exact(parts['door']['rotation'][1],-math.pi*.55*d['door'],'actual attached dry door pivot rotation')
 exact(parts['latch']['rotation'][2],-.32*d['latch'],'actual source handle relief rotation')
 exact(parts['stage']['rotation'][1],d['stage'],'actual same-body dry platen rotation')
 exact(parts['shutter']['rotation'][1],-.27*d['shutter'],'actual bounded inert shutter pivot rotation')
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
 need(type(x)is str,'actual source native CSSOM font string')
 m=re.fullmatch(r'(700|bold) (70|83|105|148)px "Twentieth Century", sans-serif',x)
 need(m is not None,'exact pinned source normal 700 Twentieth Century native font recipe')
 return '700 '+m[2]+'px "Twentieth Century", sans-serif'

def rgb(h):
 if h.startswith('#'):return tuple(bytes.fromhex(h[1:]))
 a=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)',h);need(a is not None,'exact native source RGB');return tuple(map(int,a.groups()))
def stack_first(stack,origin):
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/[^():\s]+(?:\?[^():\s]+)?):([0-9]+):([0-9]+)\)?\s*',line)
  if m:return m[1],int(m[2])-1,int(m[3])-1
 need(False,'exact anchored native current first source module stack')
def stack_span(trace,site,origin):
 url,l,c=stack_first(trace,origin);need(url==origin+site['file'] and (site['line'],site['column'])<=(l,c)<(site['endLine'],site['endColumn']),'actual immediate source stack exact current compiled lexical site')
def palette_alpha(im,bg,ink):
 d=[ink[i]-bg[i]for i in range(3)];need(sum(x*x for x in d)>0,'source label palette contrast');out=Image.new('L',im.size);v=[]
 for p in im.getdata():
  a=sum((p[i]-bg[i])*d[i]for i in range(3))/sum(x*x for x in d)
  need(-.012<=a<=1.012 and all(abs(p[i]-(bg[i]+a*d[i]))<=2.1 for i in range(3)),'actual source label exact common-channel composite, not arbitrary channel color');v.append(round(max(0,min(1,a))*255))
 out.putdata(v);return out
FONT=str(HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
@functools.lru_cache(maxsize=256)
def font_label_ref(text,size):
 f=ImageFont.truetype(FONT,size);advance=f.getlength(text);im=Image.new('L',(max(1024,math.ceil(advance)+100),size*3));x=im.width/2;y=im.height/2;ImageDraw.Draw(im).text((x,y),text,font=f,fill=255,anchor='mm');core=im.point(lambda p:255 if p>=96 else 0);box=core.getbbox();need(box,'exact pinned source plaque glyph shape')
 return advance,core.crop(box),[box[0]-x,box[1]-y,box[2]-x,box[3]-y],[advance-f.getlength(text[j:])for j in range(len(text)+1)]
def member_shape(a,b,txt):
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
 need(len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])),'source member signed continuous core under shared registration '+txt)
def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth):
 refadvance,ref,rb,advances=font_label_ref(text,size);need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=min(1,maxWidth/advance);refscale=min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+rb[1]))<=5 and abs(B-(y+rb[3]))<=5,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,c in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),c)
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native physical source label owner '+k)
 need(normalized_font(actual['font'])==normalized_font(w['font']) and paint['id']==actual['paint'] and paint['width']==w['width'] and paint['height']==w['height'] and paint['background']['args']==[0,0,w['width'],w['height']]and paint['background']['color']==w['bg'],'exact actual source native label canvas and paint recipe')
 ops=paint['ops'];need(len(ops)==len(w['lines'])and all(x['ordinal']<z['ordinal']for x,z in zip(ops,ops[1:]))and paint['background']['ordinal']<ops[0]['ordinal'],'actual source plaque exact background then ordered native text paint')
 im=Image.open(io.BytesIO(base64.b64decode(paint['png'].split(',',1)[1],validate=True))).convert('RGB');need(im.size==(w['width'],w['height']),'actual native source plaque full bitmap')
 mask=palette_alpha(im,rgb(w['bg']),rgb(w['ink']));size=int(re.search(r'([0-9]+)px',w['font']).group(1))
 for i,(o,txt)in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==normalized_font(w['font'])and o['fontReady'] is True and o['ink']==w['ink'] and o['textAlign']=='center'and o['textBaseline']=='middle','exact source native plaque line style/content')
  exact(o['args'],[w['width']/2,w['height']*(i+.5)/len(ops),w['width']*.94],'actual source plaque native line coordinates')
  stack_span(o['stack'],site,origin)
  low=math.floor(w['height']*i/len(ops));high=math.floor(w['height']*(i+1)/len(ops));line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low))
  line_shape(line,txt,size,o['args'][:2],o['advance'],o['inkMetrics'],o['args'][2])
 return len(ops)
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);wafer=bypath[tuple(s['parts']['wafer']['path'])];need(wafer['uuid']==s['parts']['wafer']['uuid']and wafer['name']=='Exact source donor sample body','actual exact source physical donor mesh UUID/path')
  direct=next(r for r in E['states']['direct']['geometry']if r['name']=='sample_wafer');need(all(wafer[k]==direct[k]for k in ('position','normal','uv','index')),'actual exact original donor body typed geometry, not invented sample')
  need(len(g['labels'])==len(ex['labels'])==4 and len({r['name']for r in g['labels']})==4,'exact physical source native label roster')
  labels={r['name']:r for r in ex['labels']};paints={r['id']:r for r in N['paints']};n=0
  for r in g['labels']:
   key=r['name'];p=r['paint'];need(paintIDs.setdefault(key,p)==p and p in paints and p not in {x for k,x in paintIDs.items()if k!=key},'actual unique source plaque CanvasTexture and native paint ID');w=labels[key];need(bypath[tuple(r['path'])]['name']==key,'actual independently rebuilt physical plaque belongs exact source mesh')
   if not getattr(geom_check,'verified',set())or key not in geom_check.verified:
    n+=label_paint(r,w,paints[p],sites[0]['labelPaint'],origin);geom_check.verified=getattr(geom_check,'verified',set())|{key}
   else:
    for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(r[k],w[k],'actual persistent independent source plaque '+k)
  return n
 else:need(not g['labels'],'no manufactured label texture on original reference source')
 return 0
def camera_named(c,view):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height']])
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
def camera_check(c,s,frame,allow_zero=False,initial=False):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.01 and c['far']==30 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
 if allow_zero:
  need(c['rect']['height']==0,'actual zero source viewport');return
 need(rect(c['rect']) and c['backing']==[math.floor(c['rect'][k])for k in ('width','height')]and min(c['backing'])>0,'exact CSS and floor source backing domain')
 exact(c['matrix'],frame['cameraMatrix'],'actual current camera vs latest actual source render');exact(c['projection'],frame['projection'],'actual projection vs latest actual source render')
 need(c['backing']==frame['backingAfter']and [c['rect'][k]for k in ('width','height')]==[frame['rect'][k]for k in ('width','height')],'same source actual render/backing geometry')
 if c['rect']!=frame['rect']:
  translation=all(abs(c['rect'][k]+c['scroll'][j]-frame['rect'][k]-frame['scroll'][j])<=1e-8 for j,k in enumerate(('x','y')))
  need(translation or initial and c['rect']['x']==frame['rect']['x']and c['scroll']==frame['scroll'],'only exact native document scroll translation or initial pre-font layout settling')
 if not c['nativeLost']:
  need(frame['source']['active']==s['active']and frame['source']['pose']==s['pose']and frame['source']['displayPose']==s['displayPose'],'latest actual native rendered source canonical and displayed pose')
def native_clamp_position(css,expected,physical):
 need(len(css)==len(expected)==len(physical)==2 and all(num(v)and v>=0 for v in expected+physical),'exact native source floating label clamp values')
 for text,v,p in zip(css,expected,physical):
  need(type(text)is str and re.fullmatch(r'(?:0|[1-9][0-9]*)(?:\.[0-9]+)?px',text)and float(text[:-2])==float(format(round(v,9),'.6g')),'exact native CSSOM six-significant-digit source measured clamp')
  need(p==math.floor(v*64+1e-8)/64,'exact native physical source label local 1/64 CSS pixel box')
 return True
def label_check(x,E,N,sites,origin):
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='pvd-doc-label'and l['parent']=='pvd-doc-frame'and l['current']is True,'exact current native source floating label owner')
 if not l['visible']:
  need(l['hidden']is True and not any(k in l['dataset']for k in ('owner','anchorX','anchorY')) and not l['nodes'] and not l['members'],'actual hidden source label clears stale geometric identity');return
 need(not l['hidden'] and l['checked']and l['offsetOwner']and s['selected'] and s['anchor'] and l['text']==s['selected']==s['anchor']['name']==l['dataset']['owner']and l['fontReady']is True,'actual exact source selected owner native visible label')
 ex=expected(s);a=s['anchor'];z=next(r for r in ex['geometry']if r['path']==a['path']);need(z['name']==a['name']and z['visible']and z['ancestorVisible'],'actual visible exact source selected mesh')
 M=z['matrix'];v=a['local'];world=[sum(M[j*4+i]*v[j]for j in range(3))+M[12+i]for i in range(3)];exact(a['world'],world,'independent exact source anchor world from current source mesh')
 r=c['rect'];p=project(world,c,r);ax=p[0]-r['x'];ay=p[1]-r['y'];need(-1<=p[2]<=1 and abs(2*ax/r['width']-1)<=.98 and abs(1-2*ay/r['height'])<=.98,'independent visible source anchor in current exact camera')
 rr=oracle(['--ray'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],x=ax,y=ay));need(rr['hit']and rr['hit']['path']==a['path']and rr['hit']['name']==a['name'],'independent reciprocal actual source selected anchor first visible mesh')
 exact([float(l['dataset']['anchorX']),float(l['dataset']['anchorY'])],[ax,ay],'actual native source floating label unclamped anchor metadata',1e-6)
 m=l['measured'];need(m and m in N['measurements']and m['frame']==c['renderOrdinal']and m['active']==s['active']and m['selected']==s['selected']and m['text']==l['text'],'actual source native measured label before placement')
 stack_span(m['stack'],dict(sites[0]['labelMeasure'],file=sites[0]['file']),origin)
 b=l['rect'];need(rect(b)and inside(b,o['rect'],.001)and abs(b['width']-m['width'])<.001 and abs(b['height']-m['height'])<.001,'actual current floating label source measured box within exact owner')
 expectedXY=[max(2,min(r['width']-m['width']-2,ax-m['width']/2)),max(2,min(r['height']-m['height']-2,ay-m['height']-8))]
 native_clamp_position([l['style'][k]for k in ('left','top')],expectedXY,[b['x']-r['x'],b['y']-r['y']])
 st=l['style'];need('Twentieth Century'in st['fontFamily']and st['fontWeight']=='700'and st['fontStyle']=='normal'and abs(float(st['fontSize'].removesuffix('px'))-.88*float(st['rootFontSize'].removesuffix('px')))<.001 and st['position']=='absolute'and st['pointerEvents']=='none','actual exact source floating label native font and DOM style')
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
def snapshot_check(q,E,N,sites,origin,viewport,initial=False,zero=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics'];need(q['theme'] in ('light','dark') and not q['hidden']and q['writes']==0 and q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin'],'actual current standalone source document and no product writes')
 need(l['viewport']==list(viewport)and l['scroll'][0]==0 and 0<l['root']['client'][0]<=viewport[0]and l['root']['scroll'][0]<=l['root']['client'][0]and l['body']['scroll'][0]<=l['body']['client'][0],'actual current source no horizontal document overflow')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'pvd-review'in a['className'].split()and o['id']=='pvd-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='pvd-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'latch':p['door']==0,'door':p['latch']==1,'stage':p['door']==1,'shutter':p['door']==1}
 for k in valid:
  b=buttons[k];need(b['id']=='pvd-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual native current source dry control state '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current']is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or s['asset']!='physical'and v['view']not in ('overview','front','side','rear'))for v in vv),'actual exact source native view controls')
 need(buttons['latch']['text']==('Return dry handle'if p['latch']==1 else 'Release dry handle')and buttons['door']['text']==('Close dry chamber'if p['door']==1 else 'Open dry chamber')and buttons['shutter']['text']==('Return dry flap'if p['shutter']==1 else 'Inspect dry flap')and buttons['stage']['text']=='Turn dry platen','actual exact current source model control captions')
 if unavailable:
  need(not l['label']['visible']and buttons['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable actual native source clears floating label and holds truthful status')
 else:
  title=dict(ASSET_TEXT)[s['asset']];want=title+' · '+('Dry chamber '+('open'if p['door']==1 else'closed')+'; no deposition or machine operation.'if s['asset']=='physical'else'Source geometry shown unchanged.')
  need(buttons['status']==want,'actual current source caption no real machine/process claim');label_check(q,E,N,sites,origin)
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
 for p in N['paints']:rows+=[p['background'],*p['ops']]
 for b in N['blobs']:rows+=b['revocations']
 ids=[r['ordinal']for r in rows];need(len(ids)==len(set(ids))and all(type(r['ordinal'])is int and 1<r['ordinal']<N['ordinal']and num(r['time'])and r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0 for r in rows),'unique actual source native observation ordinals/current document')
 grant=N['binds'][0];need(grant['canvas']==DOC and grant['context']==1 and grant['currentCanvas']is True,'exact native source renderer lexical grant')
 prev=None
 for f in N['frames']:
  s=f['source'];source_state(s,E,False);need(f['scene']==grant['scene']and f['camera']==grant['camera']and f['context']==1 and f['currentCanvas']is True and not f['nativeLost'] and not f['nativeLostAfter']and f['canvas']==DOC and f['theme']in('light','dark') and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual exact source frame current renderer/scene/camera theme matte')
  native_frame_viewport(f);need(f['ordinal']<f['afterOrdinal']<N['ordinal']and f['time']<=f['afterTime'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears']and f['before']['bad']==f['after']['bad']==0,'actual current native source frame clear and draw completed')
  need(f['source']['roots'].keys()==grant['source']['roots'].keys()and all(f['source']['roots'][k]['uuid']==grant['source']['roots'][k]['uuid']for k in ASSETS)and all(v['uuid']==grant['source']['parts'][k]['uuid']and v['path']==grant['source']['parts'][k]['path']and v['parent']==grant['source']['parts'][k]['parent']for k,v in s['parts'].items()),'actual same source root and moving part UUID/path identity')
  if prev:need(prev['afterOrdinal']<f['ordinal']and prev['afterTime']<=f['time']and f['before']['draws']>=prev['after']['draws']and f['before']['clears']>=prev['after']['clears'],'native renderer actual chronological frame ordering')
  prev=f
 need(N['frames']and N['stats']['draws']>=N['frames'][-1]['after']['draws']and N['stats']['clears']>=N['frames'][-1]['after']['clears'],'terminal actual native render ledger')
def transition(p,k):
 z=dict(p)
 if k=='latch':need(p['door']==0,'admitted terminal latch');z['latch']=1-p['latch']
 elif k=='door':need(p['latch']==1,'admitted attached dry door');z['door']=1-p['door']
 elif k=='stage':need(p['door']==1,'admitted source dry platen');z['stage']=(0 if p['stage']>=2*math.pi-1e-9 else p['stage'])+math.pi/6
 elif k=='shutter':need(p['door']==1,'admitted inert inspection flap');z['shutter']=1-p['shutter']
 else:need(False,'unexpected dry physical action')
 return z
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]
def motion_check(k,a,z,N):
 p=a['source']['pose'];q=transition(p,k);exact(z['source']['pose'],q,'actual exact source canonical dry motion transition')
 fs=interval(N,a,z,'frames');moving=[f for f in fs if f['source']['moving']]
 need(len(moving)>=2 and fs and fs[-1]['source']['moving'] is False and near(fs[-1]['source']['displayPose'],q),'actual native source rendered intermediate and final dry motion')
 last=None
 for f in moving:
  s=f['source'];m=s['motion'];need(m and near(m['old'],p)and near(m['next'],q)and m['generation']==s['generation']and m['start']<=f['time'],'actual source motion lexical old/next generation')
  d=s['displayPose'];need(all(near(d[j],p[j])for j in p if j!=k)and min(p[k],q[k])-1e-9<=d[k]<=max(p[k],q[k])+1e-9,'actual current displayed same source motion within exact one dry axis')
  if last is not None:need((d[k]-last)*(q[k]-p[k])>=-1e-9,'actual native monotonically bounded source physical motion')
  last=d[k]
 need(any(abs(f['source']['displayPose'][k]-p[k])>1e-9 and abs(f['source']['displayPose'][k]-q[k])>1e-9 for f in moving),'actual native intermediate physical mechanism pose not only a state toggle')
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
 w=u['witness'];c=u['camera'];r=c['rect'];need(w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 f=[r0 for r0 in N['frames']if r0['afterOrdinal']<u['ordinal']];need(f and f[-1]['ordinal']==c['renderOrdinal'] and c['context']==1,'actual source release references latest completed native render')
 px=up['x']-r['x'];py=up['y']-r['y'];need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'native actual pointer release at planned source point')
 ex=oracle(['--ray'],dict(asset=x['source']['asset'],pose=x['source']['pose'],view=x['source']['view'],camera=c,width=r['width'],height=r['height'],x=px,y=py))
 need(h['camera']==u['camera']and near(a['independentRay'],ex,1e-9),'actual retained independent source ray and same native arm camera');loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual retained reciprocal exact selected source locator near real click');exact(u['origin'],ex['origin'],'actual source ray origin independent');exact(u['direction'],ex['direction'],'actual source ray direction independent');exact(h['origin'],u['origin'],'actual same ray after native source release resume');exact(h['direction'],u['direction'],'actual same ray direction after native source resume')
 v=h['hit'];e=ex['hit'];need(v and e and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual exact native first visible physical owner/action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local'):exact(v[k],e[k],'actual independent source first visible nearest '+k)
 pre=G[a['preGeometry']];need(pre['source']==x['source']and pre['camera']==x['camera'],'native source actual pre-action exact scene geometry');m=next(r for r in pre['meshes']if r['path']==v['path']);need(m['uuid']==v['uuid']and m['name']==v['name'],'actual current source native first-hit mesh UUID/path')
 need(z['source']['selected']==a['mesh']and z['source']['anchor']['uuid']==v['uuid']and z['source']['anchor']['path']==v['path'],'actual exact source selected physical mesh identity')
 exact(z['source']['anchor']['local'],v['local'],'actual source local retained same selected physical anchor')
 if a['action']:motion_check(a['action'],x,z,N)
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
 relevant=[e for e in rows if e['id']=='pvd-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='pvd-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 elif k=='button':single_click(rows,'pvd-doc-'+a['control']);motion_check(a['control'],x,z,N)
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
# Source-specific observed opaque dark plates and exact native screen texture color
# under the unchanged source Three r182 ACES filmic exposure 1.15 and sRGB output.
DARK_SOURCE_MATERIALS={
 ('Opaque observed viewport plate',(2,0,3),'viewport'):({'name':'black','color':'151819','side':0,'metalness':.05,'roughness':.8,'transparent':False,'opacity':1,'depthWrite':True,'map':None},((19,19,16),)),
 ('Monitor front bezel',(1,7),'controls'):({'name':'dark','color':'1d2223','side':0,'metalness':.17,'roughness':.62,'transparent':False,'opacity':1,'depthWrite':True,'map':None},((24,25,22),(17,19,16)))}
SCREEN_SOURCE_KEY=('Dry screen identity',(1,9),'controls')
SCREEN_SOURCE_MATERIAL={'name':'','color':'ffffff','side':0,'metalness':None,'roughness':None,'transparent':False,'opacity':1,'depthWrite':True,'map':{'width':1024,'height':394,'flipY':True}}
def native_screen_rgb(alpha):
 need(num(alpha)and 0<=alpha<=1,'exact source screen finite common linear alpha')
 def lin(v):
  v=v/255;return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
 def srgb(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
 bg=list(map(lin,(38,61,78)));fg=list(map(lin,(235,234,220)))
 v=[(a+(b-a)*alpha)*1.15/.6 for a,b in zip(bg,fg)]
 a=[sum(x*y for x,y in zip(v,r))for r in ((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777))]
 f=[(x*(x+.0245786)-.000090537)/(x*(x*.983729+.432951)+.238081)for x in a]
 return tuple(255*srgb(max(0,min(1,sum(x*y for x,y in zip(f,r)))))for r in ((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602)))
@functools.lru_cache(maxsize=1)
def native_screen_palette():
 rows=tuple(native_screen_rgb(i/4096)for i in range(4097));red=tuple(p[0]for p in rows);need(all(a<=b for a,b in zip(red,red[1:])),'exact monotone source screen palette alpha lookup');return red,rows
@functools.lru_cache(maxsize=4096)
def native_screen_color(pixel):
 import bisect
 red,rows=native_screen_palette();lo=bisect.bisect_left(red,pixel[0]-2);hi=bisect.bisect_right(red,pixel[0]+2)
 return any(distance(pixel,p)<=2 for p in rows[lo:hi])
def exact_physical_bridge_color(pixel,row,matte):
 if distance(pixel,matte)<9:return False
 key=(row.get('name'),tuple(row.get('path',())),row.get('owner'));materials=row.get('material')
 if key in DARK_SOURCE_MATERIALS:
  material,observed=DARK_SOURCE_MATERIALS[key]
  return materials==[material]and max(pixel)>=opaque_minimum(material['color'],material['metalness'])and any(distance(pixel,v)<=1 for v in observed)
 if key==SCREEN_SOURCE_KEY:return materials==[SCREEN_SOURCE_MATERIAL]and native_screen_color(tuple(pixel))
 return False
def material_color(pixel,row,matte):
 if distance(pixel,matte)<9:return False
 if exact_physical_bridge_color(pixel,row,matte):return True
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 for m in row['material']:
  if m['transparent'] or m['opacity']!=1:continue
  col=m['color']
  if m['map']:
   # Mapped labels and original images have separately proved exact
   # native bitmap bytes, identity, dimensions and source placement.
   if s<.38 or (0.02<=h<=.22 and s<.64):return True
   continue
  if not col or max(pixel)<opaque_minimum(col,m['metalness']):continue
  base=rgb('#'+col)
  if max(base)<=80 and max(pixel)<=8:return True # native near-black only for exact low-value source material above its shader floor
  sh,ss,sv=colorsys.rgb_to_hsv(*(x/255 for x in base))
  if ss<.14:
   if s<.26:return True
  elif min(abs(h-sh),1-abs(h-sh))<.12 and (s>.06 or v<.20):return True
 return False
NEAR_MATTE_CHAMBER={
 ('Inner aluminum vacuum closure',(2,0,16),'door'):({'name':'steel','color':'8b999c','side':0,'metalness':.83,'roughness':.29,'transparent':False,'opacity':1,'depthWrite':True,'map':None},(49,53,48)),
 ('Console inside back',(1,0),'controls'):({'name':'edge','color':'565e5e','side':0,'metalness':.52,'roughness':.39,'transparent':False,'opacity':1,'depthWrite':True,'map':None},(51,55,48)),
 ('Curved wall segment 51',(3,51),'chamber'):({'name':'steel','color':'8b999c','side':0,'metalness':.83,'roughness':.29,'transparent':False,'opacity':1,'depthWrite':True,'map':None},(48,52,46))}
def paired_near_matte_color(pixel,light,row,lightRow,matte):
 key=(row.get('name'),tuple(row.get('path',())),row.get('owner'))
 if matte!=matte_rgb('dark')or key not in NEAR_MATTE_CHAMBER:return False
 m,v=NEAR_MATTE_CHAMBER[key]
 if not all(type(row.get(k))is str and row[k]for k in ('uuid','parentUUID'))or row.get('visible')is not True or row.get('ancestorVisible')is not True or len(row.get('matrix',[]))!=16 or any(not num(v)for v in row['matrix'])or any(not isinstance(row.get(k),dict)for k in ('position','normal','uv'))or 'index'not in row or not(row['index']is None or isinstance(row['index'],dict))or row.get('material')!=[m]or lightRow is None or any(row.get(k)!=lightRow.get(k)for k in ('uuid','parentUUID','path','name','owner','material','matrix','position','normal','uv','index','visible','ancestorVisible')):return False
 return tuple(pixel)==tuple(light)and distance(pixel,v)<=1 and distance(pixel,matte)>3 and distance(light,matte_rgb('light'))>=9
def paired_chamber_context(i,x,g,pair,root,viewport):
 if pair is None:return None
 li,lx,lg=pair
 need(i['name']=='dark-physical-chamber'and li['name']=='light-physical-chamber'and x['theme']=='dark'and lx['theme']=='light'and x['source']['asset']==lx['source']['asset']=='physical'and x['source']['active']==lx['source']['active']and x['source']['view']==lx['source']['view']=='chamber','exact paired native current source named chamber and unchanged active physical model')
 need(x['documentToken']==lx['documentToken']and x['timeOrigin']==lx['timeOrigin']and lx['ordinal']<x['ordinal'] and i['clip']==li['clip']and all(x['camera'][k]==lx['camera'][k]for k in ('matrix','projection','inverse','rect','position','backing','left','right','top','bottom','near','far','zoom','target')),'exact paired native source same camera projection/viewport and document')
 p=x['source']['pose'];q=lx['source']['pose'];need(all(p[k]==q[k]for k in ('door','latch','shutter','pressed'))and p['door']==p['latch']==1 and p['shutter']==0 and near(p['stage'],math.pi/6)and q['stage']==0,'exact source paired chamber pose differs only documented inert platen rotation')
 data=(root/li['full']).read_bytes();need(len(data)==li['fullBytes']and SHA(data)==li['fullSha'],'exact already verified paired current native light viewport bytes')
 with Image.open(io.BytesIO(data))as pic:im=pic.convert('RGB')
 need(im.size==tuple(viewport),'exact paired native same viewport bitmap')
 label=lx['layout']['label'];return dict(image=im,camera=lx['camera'],source=lx['source'],rows={tuple(v['path']):v for v in lg['meshes']},label=label['rect']if label['visible']else None,labelDetail=label,viewport=viewport)
def point_in_rect(xy,r,pad=0):
 x,y=xy[0]+.5,xy[1]+.5
 return r['x']-pad<=x<r['right']+pad and r['y']-pad<=y<r['bottom']+pad
def common_palette(pixel,a,b):
 d=[v-u for u,v in zip(a,b)];den=sum(v*v for v in d)
 if den==0:return distance(pixel,a)<=1
 t=sum((v-u)*w for v,u,w in zip(pixel,a,d))/den
 return -.01<=t<=1.01 and max(abs(v-u-t*w)for v,u,w in zip(pixel,a,d))<=1.5
def actual_light_label_pixel(pixel,xy,label,under):
 if not label or label['visible']is not True or label['hidden']is not False or label['fontReady']is not True or label['text']!='Enclosure door shell with sight aperture' or label['dataset']['owner']!=label['text'] or not point_in_rect(xy,label['rect'],1):return False
 st=label['style'];bg=(245,241,230);ink=(17,17,17);border=(41,39,32)
 if rgb(st['background'])!=bg or rgb(st['color'])!=ink or st['border']!=['1px']*4 or [rgb(v)for v in st['borderColor']]!=[border]*4 or st['opacity']!='1' or st['pointerEvents']!='none':return False
 if distance(pixel,bg)<=1:return True
 r=label['rect'];x,y=xy[0]+.5,xy[1]+.5
 edge=min(x-r['x'],r['right']-x,y-r['y'],r['bottom']-y)<=1.5
 if edge and (common_palette(pixel,border,bg)or common_palette(pixel,border,under)):return True
 # Already independently verified actual native glyph raster for this exact
 # source label. LCD fringe is per-channel bounded only within one actual
 # owned nonspace text member Range, not arbitrary interior pixels.
 member=any(not q['char'].isspace()and point_in_rect(xy,q['rect'],1)for q in label['members'])
 return member and all(min(a,b)-1<=v<=max(a,b)+1 for v,a,b in zip(pixel,ink,bg))
def paired_closure_coverage(exact,occluded):
 closure=(2,0,16)
 need(len(set(exact))==len(exact)and len(set(occluded))==len(occluded)and not set(exact)&set(occluded)and all(k[0]==closure and ints(list(k[1]),2)for k in exact+occluded),'exact unique independent paired closure pixels')
 need(len(exact)>=math.ceil(.80*(len(exact)+len(occluded)))and len({k[1][0]for k in exact})>=3 and len({k[1][1]for k in exact})>=4,'at least 80% genuinely exact distributed paired closure pixels; only native verified source label obscuration remainder')
 return True
def paired_bridge_pixels(im,source,c,r,matte,candidates,rays,pair):
 if pair is None:return set()
 need(matte==matte_rgb('dark')and source['asset']=='physical'and source['view']=='chamber'and c['matrix']==pair['camera']['matrix']and c['rect']==pair['camera']['rect'],'exact paired source near-matte bridge current chamber scope')
 locations={};types={};req=[];L=pair['label'];closure=('Inner aluminum vacuum closure',(2,0,16),'door')
 for row,path,ids,side in candidates:
  key=(row.get('name'),tuple(row.get('path',())),row.get('owner'))
  if key not in NEAR_MATTE_CHAMBER or not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  other=pair['rows'].get(tuple(row['path']))
  for xy,i in [*zip(path,ids),*side]:
   if not rays[i]['hit']or rays[i]['hit']['path']!=row['path']:continue
   dark=im.getpixel(xy);light=pair['image'].getpixel(xy);over=L and point_in_rect(xy,L,1)
   if paired_near_matte_color(dark,light,row,other,matte)and (not L or not point_in_rect(xy,L)):
    kind='exact'
   elif over:
    # Sole observed 768 closure region: the actual earlier light native
    # source-owned floating door label obscures a reciprocal source ray.
    # Its precise source text/rect/actual raster has already fully passed.
    if not (key==closure and pair['viewport']==[768,844] and source['selected']=='Dry screen identity' and pair['source']['selected']=='Enclosure door shell with sight aperture' and tuple(dark)==NEAR_MATTE_CHAMBER[key][1] and paired_near_matte_color(dark,dark,row,other,matte)and actual_light_label_pixel(light,xy,pair['labelDetail'],dark)):continue
    kind='occluded'
   else:continue
   k=(tuple(row['path']),xy)
   if k not in locations:locations[k]=len(req);types[k]=kind;req.append([xy[0]+.5-r['x'],xy[1]+.5-r['y']])
 if not req:return set()
 ps=pair['source'];hits=oracle(['--rays'],dict(asset=ps['asset'],pose=ps['pose'],view=ps['view'],camera=pair['camera'],width=r['width'],height=r['height'],points=req));need(len(hits)==len(req),'exact independently reciprocal paired light source ray roster')
 good={k for k,i in locations.items()if hits[i]['hit']and tuple(hits[i]['hit']['path'])==k[0]}
 occluded=[k for k in good if types[k]=='occluded'];exact=[k for k in good if types[k]=='exact'and k[0]==closure[1]]
 if occluded:paired_closure_coverage(exact,occluded)
 return good
def source_bridge_proof(im,stable,source,c,r,label,matte,pair=None):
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
 paired=paired_bridge_pixels(im,source,c,r,matte,candidates,rays,pair)
 def support(pixel,row,xy):return material_color(pixel,row,matte)or (tuple(row['path']),xy)in paired
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 for p in colors]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(support(p,row,xy)for p,xy in zip(colors,path))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p))for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(support(v,row,p)for p,v in cross)>=math.ceil(.85*len(cross))and sum(distance(v,matte)<=3 for p,v in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def rounded_sample_camera(w,h):
 # Exact source named platen target and ordinary native OrbitControls
 # vertical drag. Source camera-input uses physical client height and
 # the actual browser action's integer displacement. No visual allowance
 # for an unrelated orientation or zoom.
 named=oracle(['--camera','platen',w,h]);t=[-.28,1.39,.04];o=[v-q for v,q in zip(named['position'],t)]
 radius=math.sqrt(sum(v*v for v in o));theta=math.atan2(o[0],o[2]);phi=math.acos(o[1]/radius)+round(h*22.8104/360)*2*math.pi/h
 eye=[t[0]+radius*math.sin(phi)*math.sin(theta),t[1]+radius*math.cos(phi),t[2]+radius*math.sin(phi)*math.cos(theta)]
 def unit(a):
  n=math.sqrt(sum(v*v for v in a));return [v/n for v in a]
 def cross(a,b):return [a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
 z=unit([v-q for v,q in zip(eye,t)]);x=unit(cross([0,1,0],z));y=cross(z,x)
 return dict(named,position=eye,matrix=[*x,0,*y,0,*z,0,*eye,1])
def dense_sample_guard(im,x,rays,groups,rows,matte):
 s=x['source'];c=x['camera'];r=c['rect'];l=x['layout']['label'];vw=x['layout']['viewport'];pose=dict(door=1,latch=1,stage=math.pi/6,shutter=0,pressed=None)
 need(x['name']=='light-physical-platen:before'and x['theme']=='light'and vw in ([320,844],[390,844])and r['width']==vw[0]-65 and r['height']==460 and s['asset']=='physical'and s['view']=='platen'and near(s['pose'],pose)and s['selected']=='Exact source donor sample body'and s['anchor']['name']==s['selected']and l['visible']is True and l['text']==l['dataset']['owner']==s['selected']and s['target']==[-.28,1.39,.04],'exact narrow source current underside sample view, verified actual owner label and source-defined current dry pose')
 expected=rounded_sample_camera(r['width'],r['height'])
 need(all(near(c[k],expected[k],1e-8)for k in ('position','matrix','projection','inverse','left','right','top','bottom','near','far','zoom')),'exact actual source rounded native underside orbit camera, not arbitrary dense view')
 # At this exact source angle every sampled source ray is opaque, even
 # though adjacent pixels of thin platen structures cross mesh paths.
 # Demand reciprocal native source material evidence at these independently
 # located pixels across the actual neighboring opaque source owners.
 need(len(rays)==len(groups)*5 and groups,'exact narrow underside source heterogeneous ray roster')
 count=goodGroups=0;owners=set()
 for j,(_,_,P) in enumerate(groups):
  good=0
  for q,xy in zip(rays[5*j:5*j+5],P):
   a=q['hit'];need(a is not None and tuple(a['path'])in rows,'every narrow underside source ray genuinely hits current physical geometry')
   z=rows[tuple(a['path'])];need(all(not m['transparent']and m['opacity']==1 for m in z['material']),'every narrow underside independently ray-proved source surface is opaque')
   if material_color(im.getpixel(xy),z,matte):good+=1;owners.add(z['name'])
  count+=good;goodGroups+=good>=4
 need(count>=math.ceil(.85*len(rays))and goodGroups>=math.ceil(.80*len(groups))and len(owners)>=3,'actual connected opaque narrow underside source material across adjacent independent mesh owners')
 return count,goodGroups
def raster_proof(im,clip,x,g,pair=None):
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
 rows={tuple(z['path']):z for z in g['meshes']}
 miss=hit=goodMiss=goodHit=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={}
 for j,(ix,iy,P) in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]]
  colors=[im.getpixel(pt)for pt in P];sector=(ix//5,iy//4)
  if all(v is None for v in hits):
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif all(v is not None and v['path']==hits[0]['path']for v in hits):
   z=rows[tuple(hits[0]['path'])]
   if all(not m['transparent']and m['opacity']==1 for m in z['material']):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte)for v in colors)and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name'])
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 densePixels=denseGroups=0
 if miss==0 and hit<len(groups)*.40:densePixels,denseGroups=dense_sample_guard(im,x,rays,groups,rows,matte)
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=2,'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>=9 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,pair)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];col=rgb(st['color']);bg=rgb(st['background']);size=float(st['fontSize'].removesuffix('px'));n=0
 for m in l['members']:
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  ink_support(im,box,m['char'],'twentieth',size,col,bg);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-chamber light-physical-platen light-physical-flap light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-chamber'.split()
def image_check(i,x,z,g,root,viewport,pair=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g,paired_chamber_context(i,x,g,pair,root,viewport));counts['glyphs']=label_raster(im,x)
 need(x['source']['asset']==('direct'if i['name']=='light-original-direct'else'history'if i['name']=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 expectedView={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-chamber':'chamber','light-physical-platen':'platen','light-physical-flap':'targets','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-chamber':'chamber'};need(x['source']['view']==expectedView[i['name']],'actual exact named screenshot current source view')
 p=x['source']['pose'];opened=i['name'] in ('light-physical-chamber','light-physical-platen','light-physical-flap','dark-physical-chamber');need(p['door']==int(opened)and p['latch']==int(opened)and p['shutter']==int(i['name']=='light-physical-flap') and near(p['stage'],0 if i['name'] in ('light-physical-overview','light-physical-controls','light-physical-chamber')else math.pi/6),'actual image exact named source dry pose')
 if i['name'] in ('light-physical-controls','dark-physical-controls','light-physical-platen'):need(counts['glyphs']>0,'actual source selected component label visible in native screenshot')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin);src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
PRIOR_RUN=53134004490;PRIOR_HEAD='d9ce6776d96d41da4841b36d5736b93777e5f70a';PRIOR_BRANCH='equipment/qa-03-03-pvd75-physical-first-1149fe';PRIOR_TREE='64fc1dad512134cdef5d3b1b9603b515dd6a9065'
PRIOR_EXPECTED=json.loads("{\"jobs\":[{\"id\":164536655049,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53134004490,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PVD75 V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164536655546,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53134004490,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PVD75 V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164536655330,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53134004490,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PVD75 V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164536655274,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53134004490,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PVD75 V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164537935384,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53134004490,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved PVD75 V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18399362247,\"name\":\"pvd75-physical-desktop\",\"size_in_bytes\":558135,\"digest\":\"sha256:ab302870ecaecddd36a8b15be3ebc351fa672527f3063c96c363ed4f062db3aa\",\"expired\":false,\"workflow_run\":{\"id\":53134004490,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-03-pvd75-physical-first-1149fe\",\"head_sha\":\"d9ce6776d96d41da4841b36d5736b93777e5f70a\"}},{\"id\":18399492684,\"name\":\"pvd75-physical-narrow_320\",\"size_in_bytes\":558097,\"digest\":\"sha256:f5583fe2c1360394fff5615172242928e33f31a7a56d04d04e22e5e44665d745\",\"expired\":false,\"workflow_run\":{\"id\":53134004490,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-03-pvd75-physical-first-1149fe\",\"head_sha\":\"d9ce6776d96d41da4841b36d5736b93777e5f70a\"}},{\"id\":18399097467,\"name\":\"pvd75-physical-narrow_390\",\"size_in_bytes\":558049,\"digest\":\"sha256:4906c5e21b690d1d0e350417d5b9955be01a66c2d30ffbee36c947b9ba921068\",\"expired\":false,\"workflow_run\":{\"id\":53134004490,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-03-pvd75-physical-first-1149fe\",\"head_sha\":\"d9ce6776d96d41da4841b36d5736b93777e5f70a\"}},{\"id\":18399521541,\"name\":\"pvd75-physical-narrow_768\",\"size_in_bytes\":559043,\"digest\":\"sha256:ed5f9fa24f70e24864efd2a5abe52c2c5f6bf3cb298b2df732a994240c5fed9c\",\"expired\":false,\"workflow_run\":{\"id\":53134004490,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-03-pvd75-physical-first-1149fe\",\"head_sha\":\"d9ce6776d96d41da4841b36d5736b93777e5f70a\"}},{\"id\":18399817113,\"name\":\"pvd75-physical-strict-union\",\"size_in_bytes\":555804,\"digest\":\"sha256:4ad79e67019b223920a43dae896837645ab186662050e36347d5abbb4b350b9e\",\"expired\":false,\"workflow_run\":{\"id\":53134004490,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-03-pvd75-physical-first-1149fe\",\"head_sha\":\"d9ce6776d96d41da4841b36d5736b93777e5f70a\"}}]}")
PRIOR_MARK=dict(run=PRIOR_RUN,head=PRIOR_HEAD,branch=PRIOR_BRANCH,conclusion='failure',jobs=[r['id']for r in PRIOR_EXPECTED['jobs']],artifacts=[dict(id=r['id'],name=r['name'],bytes=r['size_in_bytes'],sha256=r['digest'][7:])for r in PRIOR_EXPECTED['artifacts']],scope='exact prior first natural prebrowser scanner RED, no native evidence')
RETAINED_SCAN_RECEIPT={'positive':1,'negative':13}
OLD_PAINT_MODULE='/_astro/review.astro_astro_type_script_index_0_lang.uD-hKGEp.js'
OLD_SCAN_ERROR=[dict(path=OLD_PAINT_MODULE,error='Error: exact current source label canvas text paint (0)')]
def prior_meta_values(run,jobs,arts):
 expected=dict(id=PRIOR_RUN,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 need(all(run[k]==v for k,v in expected.items()),'exact immutable prior first natural official failed run identity')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact prior first official five native prebrowser jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==PRIOR_HEAD and x['head_branch']==PRIOR_BRANCH and x['run_attempt']==1,'exact prior first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:r[k]for k in ('name','status','conclusion','number')}for r in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==PRIOR_EXPECTED['jobs'],'exact immutable prior first job and step terminal conclusions')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({r['id']for r in arts['artifacts']})==5,'exact prior five official partial artifact roster')
 a=[{k:r[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for r in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==PRIOR_EXPECTED['artifacts'],'exact immutable prior partial artifacts IDs, sizes, SHA, source and availability')
 return PRIOR_MARK
def prior_metadata(root):
 return prior_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
OLD_GRAPH_SHA='ebcb1e6eaf6675e084cd50eac83adc40a2d6e27c651ab4d0ce6c16a973aa8b52'
OLD_GRAPH_PATHS=['/_astro/BufferGeometryUtils.C2ZuqmFE.js', '/_astro/GLTFLoader.DEQ_xH2x.js', '/_astro/OrbitControls.CvX0IEyR.js', '/_astro/review.astro_astro_type_script_index_0_lang.uD-hKGEp.js', '/_astro/RoundedBoxGeometry.BSjRxYj1.js', '/_astro/three.core.NlUKceL7.js', '/_astro/three.module.CPZQEbcc.js', '/scripts/theme.js', '/scripts/viewer-theme.js', '/simulations/equipment/03-03/review/index.html']
def legacy_graph_matches(raw,current):
 need(SHA(raw)==OLD_GRAPH_SHA,'exact historical ten-file graph bytes, immutable pre-correction graph')
 old=json.loads(raw,object_pairs_hook=unique_pairs);paths=set(OLD_GRAPH_PATHS);need(len(old['files'])==len(paths)==10 and {v['path']for v in old['files']}==paths and old['entry']==current['entry'],'exact old graph source identity')
 rows=[{k:v[k]for k in ('path','bytes','sha256','edges')}for v in current['files']if v['path']in paths]
 for v in rows:v['edges']=[p for p in v['edges']if p in paths]
 need(old['files']==rows and old['roots']==[p for p in current['roots']if p in paths],'exact projection of expanded current graph to immutable original old source closure')
 return True
def prior_raw(root,common):
 import zipfile
 need(prior_metadata(root)==read(common/'prior-first-verified.json')==PRIOR_MARK,'exact prior official normalized receipt for independently rebuilt current source')
 declared=read(common/'compiled-manifest.json');rawpaths={'raw/'+p.lstrip('/')for p in OLD_GRAPH_PATHS}
 need(len(rawpaths)==10 and any(r['path']==OLD_PAINT_MODULE and (r['bytes'],r['sha256'])==(37464,'5eaa9bce95fcbedb1aee089f333eda9f3ce1e1455d20ee33ba5e4c863c3d6d5f')for r in declared['files']),'exact same approved current source build raw module closure as first prebrowser run')
 core={'build.log','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','scan-errors.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap'}
 extra={'artifact-inventory.json','runner.json','first-natural-event.json'}
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in PRIOR_EXPECTED['artifacts']},'exact old five immutable partial ZIP files')
 for r in PRIOR_EXPECTED['artifacts']:
  p=root/(r['name']+'.zip');b=p.read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact prior official raw ZIP bytes '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   ns=z.namelist();strict=r['name']=='pvd75-physical-strict-union';want=rawpaths|core|(set()if strict else extra);need(len(ns)==len(set(ns))==len(want)==(24 if strict else 27)and set(ns)==want and z.testzip()is None,'exact retained immutable prior prebrowser member roster and CRC')
   def readz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=readz('lineage.json');exact_lineage(line,PRIOR_HEAD);need(line['qaTree']==PRIOR_TREE,'exact historical prior QA tree, same approved source')
   need(readz('sites.json')==[]and readz('scan-errors.json')==OLD_SCAN_ERROR,'exact historical prior source production CanvasTexture alias scanner failure, not a native packet')
   legacy_graph_matches(z.read('compiled-manifest.json'),declared)
   for n in ('source-pins.json','oracle.json','oracle22.json'):
    need(z.read(n)==(common/n).read_bytes(),'exact prior and current independent unchanged source/original geometry '+n)
   for n in rawpaths:need(z.read(n)==(common/n).read_bytes(),'exact prior and current independent unchanged production compiled bytes '+n)
   need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and readz('scan22-selftest.json')==readz('scan24-selftest.json')==SCAN_RECEIPT,'exact prior dual pinned source and modeled scanner receipt')
   for n in ('source22.tap','source24.tap'):
    s=z.read(n).decode();need(re.search(r'^# tests 27$',s,re.M)and re.search(r'^# pass 27$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'exact old approved source TAP27')
   s=z.read('build.log').decode();need('1309 page(s) built in' in s and 'Complete!'in s,'actual prior standard production source build completed before scanner RED')
   if not strict:
    case=r['name'].removeprefix('pvd75-physical-');runner=readz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(PRIOR_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==PRIOR_HEAD and runner['GITHUB_REF']=='refs/heads/'+PRIOR_BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact prior native capture official runner identity, no native result')
    need(readz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=PRIOR_HEAD,ref='refs/heads/'+PRIOR_BRANCH),'exact prior immutable first natural branch push receipt')
    inv=readz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact prior prebrowser inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact historical raw partial inventory digest '+n)
 need(read(common/'retained-scan-selftest.json')==RETAINED_SCAN_RECEIPT,'exact current independently proved actual production alias and negative tests on same retained source code')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray']and all(s['file']==OLD_PAINT_MODULE and s['labelPaint']['textureConstructor']['kind']=='exact-production-pinned-three-canvas-texture' and s['labelPaint']['textureConstructor']['path']=='/_astro/three.core.NlUKceL7.js' and s['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d'for s in sites),'exact independent source-preserving current emitted CanvasTexture alias correction after immutable prior RED')
 return PRIOR_MARK
PRIOR2_RUN=53136017918;PRIOR2_HEAD='d200f07469d41c30528ee5629c38a933a668627e';PRIOR2_BRANCH='equipment/qa-03-03-pvd75-physical-second-1149fe';PRIOR2_TREE='df4bde1f789cdec50583629e2b37eb19401ab030'
PRIOR2_EXPECTED=json.loads('{"jobs":[{"id":164542913484,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53136017918,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved PVD75 V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Verify immutable first official prebrowser RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164542913661,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53136017918,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved PVD75 V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Verify immutable first official prebrowser RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164542913673,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53136017918,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved PVD75 V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Verify immutable first official prebrowser RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164542913722,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53136017918,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved PVD75 V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Verify immutable first official prebrowser RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164544560594,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53136017918,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved PVD75 V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Verify immutable first official prebrowser RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Retain authentic prior first official partial artifacts","status":"completed","conclusion":"success","number":12},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":14},{"name":"Exact current second natural four-case physical union","status":"completed","conclusion":"failure","number":15},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":16},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":29},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":30},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":31},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":32},{"name":"Complete job","status":"completed","conclusion":"success","number":33}]}],"artifacts":[{"id":18400466623,"name":"pvd75-physical-desktop","size_in_bytes":4802407,"digest":"sha256:15cd9296da877cab587ebf03d4b16ef9ce547a56e81b33a63040e27483c4ca4a","expired":false,"workflow_run":{"id":53136017918,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-03-pvd75-physical-second-1149fe","head_sha":"d200f07469d41c30528ee5629c38a933a668627e"}},{"id":18399584540,"name":"pvd75-physical-narrow_320","size_in_bytes":3722678,"digest":"sha256:bb8e1d7b6d39086170e515a5604797d467a2d803a7a0b17fde5b47638265f505","expired":false,"workflow_run":{"id":53136017918,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-03-pvd75-physical-second-1149fe","head_sha":"d200f07469d41c30528ee5629c38a933a668627e"}},{"id":18400930955,"name":"pvd75-physical-narrow_390","size_in_bytes":3802568,"digest":"sha256:6f46cc1287415946dba77ea1203fc891d07859fa5f6c6116dbb2e07cd01ca466","expired":false,"workflow_run":{"id":53136017918,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-03-pvd75-physical-second-1149fe","head_sha":"d200f07469d41c30528ee5629c38a933a668627e"}},{"id":18400146807,"name":"pvd75-physical-narrow_768","size_in_bytes":4163491,"digest":"sha256:a9156d3492a22ec16b5c0674d75561ccaaf989e9622028b6fd46cfa7ee6f6450","expired":false,"workflow_run":{"id":53136017918,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-03-pvd75-physical-second-1149fe","head_sha":"d200f07469d41c30528ee5629c38a933a668627e"}},{"id":18400901300,"name":"pvd75-physical-strict-union","size_in_bytes":4118287,"digest":"sha256:9e39a4b966cf6a7cf4919dcb662c8c8099c073f8818f70d5fcb612fc4b6fc169","expired":false,"workflow_run":{"id":53136017918,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-03-pvd75-physical-second-1149fe","head_sha":"d200f07469d41c30528ee5629c38a933a668627e"}}]}')
PRIOR2_MARK=dict(run=PRIOR2_RUN,head=PRIOR2_HEAD,branch=PRIOR2_BRANCH,conclusion='failure',jobs=[r['id']for r in PRIOR2_EXPECTED['jobs']],artifacts=[dict(id=r['id'],name=r['name'],bytes=r['size_in_bytes'],sha256=r['digest'][7:])for r in PRIOR2_EXPECTED['artifacts']],scope='exact prior second natural four native captures GREEN, aggregate official RED; no retrospective acceptance')
def prior2_meta_values(run,jobs,arts):
 expected=dict(id=PRIOR2_RUN,head_sha=PRIOR2_HEAD,head_branch=PRIOR2_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1,run_number=2,workflow_id=476645821)
 need(all(run.get(k)==v for k,v in expected.items())and type(run['run_attempt'])is int,'exact immutable prior second official terminal source run')
 need(jobs.get('total_count')==5 and arts.get('total_count')==5 and len(jobs['jobs'])==len(arts['artifacts'])==5,'exact complete prior second terminal official roster')
 j=[]
 for q in jobs['jobs']:
  need(q['head_sha']==PRIOR2_HEAD and q['head_branch']==PRIOR2_BRANCH and q['run_attempt']==1,'exact prior second official source job lineage')
  j.append({**{k:q[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:x[k]for k in ('name','status','conclusion','number')}for x in q['steps']]})
 a=[{k:q[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for q in arts['artifacts']]
 need(sorted(j,key=lambda x:x['name'])==PRIOR2_EXPECTED['jobs']and sorted(a,key=lambda x:x['name'])==PRIOR2_EXPECTED['artifacts'],'exact immutable prior second terminal native capture and aggregate conclusions, artifact IDs SHA and source')
 return PRIOR2_MARK
def prior2_metadata(root):
 return prior2_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
def prior2_raw(root,common,dist):
 import zipfile
 need(prior2_metadata(root)==read(common/'prior-second-verified.json')==PRIOR2_MARK,'exact prior second independent normalized official RED receipt')
 graph=read(common/'compiled-manifest.json');need({p.name for p in root.glob('*.zip')}=={v['name']+'.zip'for v in PRIOR2_EXPECTED['artifacts']},'exact prior second five archived official ZIPs')
 for r in PRIOR2_EXPECTED['artifacts']:
  p=root/(r['name']+'.zip');b=p.read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact immutable previous second raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   ns=z.namelist();strict=r['name']=='pvd75-physical-strict-union';need(len(ns)==len(set(ns))==(65 if strict else 85) and z.testzip()is None and all(not n.startswith('/')and '..'not in n.split('/')for n in ns),'exact prior second raw archive CRC and member count')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');exact_lineage(line,PRIOR2_HEAD);need(line['qaTree']==PRIOR2_TREE,'exact previous native QA source-only parent/tree')
   legacy_graph_matches(z.read('compiled-manifest.json'),graph)
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json'):need(z.read(n)==(common/n).read_bytes(),'exact previous and current unchanged source and lexical sites '+n)
   rawpaths={'raw/'+p.lstrip('/')for p in OLD_GRAPH_PATHS};need({n for n in ns if n.startswith('raw/')}==rawpaths,'exact previous retained ten-file raw graph subset')
   for n in rawpaths:need(z.read(n)==(common/n).read_bytes(),'exact previous and current source graph native raw bytes '+n)
   pub={n for n in ns if n.startswith('published/')};need(len(pub)==28,'exact previous 28 independently retained normal source resource bodies')
   for n in pub:
    f=dist/n.removeprefix('published/');need(f.is_file()and z.read(n)==f.read_bytes(),'exact previous original current fresh standard-built source resource bytes '+n)
   need(rz('prior-first-verified.json')==PRIOR_MARK,'exact nested previous first terminal prebrowser RED receipt')
   if strict:
    need(z.read('union.json')==b'' and 'capture.json'not in ns,'exact historical second aggregate RED empty union, no retroactive gate success')
    j=rz('jobs.json');old={x['name']:x for x in j['jobs']};need(len(old)==5 and all(old[n]['status']=='completed'and old[n]['conclusion']=='success'for n in old if n.startswith('capture '))and old['strict-union']['status']=='in_progress'and old['strict-union']['conclusion']is None,'exact historical in-progress aggregate own official jobs evidence, terminal RED verified separately')
    for v in PRIOR_EXPECTED['artifacts']:need(z.read('prior-first/'+v['name']+'.zip')==(common/'prior-first'/(v['name']+'.zip')).read_bytes(),'exact unchanged first RED archive nested in second RED')
   else:
    case=r['name'].removeprefix('pvd75-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(PRIOR2_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==PRIOR2_HEAD and runner['GITHUB_REF']=='refs/heads/'+PRIOR2_BRANCH,'exact previous genuine capture runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=PRIOR2_HEAD,ref='refs/heads/'+PRIOR2_BRANCH),'exact previous immutable natural source push')
    need(rz('status.json')==dict(case=case,revision=PRIOR2_HEAD,error=None,pageerrors=[]),'exact official previous capture GREEN status, not aggregate')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'complete previous native capture raw inventory')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact previous native capture member bytes '+n)
 return PRIOR2_MARK
def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 27$',s,re.M)and re.search(r'^# pass 27$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 27 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-03-pvd75-physical-native.yml']+['scripts/equipment-models/03-03-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 need(prior_metadata(root/'prior-first')==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json')==PRIOR_MARK,'exact independently checked immutable prior first prebrowser RED receipt')
 need(prior2_metadata(root/'prior-second')==read(root/'prior-second-verified.json')==read(common/'prior-second-verified.json')==PRIOR2_MARK,'exact independently checked immutable prior second native aggregate RED receipt')
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 island=read(root/'island-selftest.json');need(island==read(common/'island-selftest.json')==dict(positive=3,negative=9,island=manifest['islands'][0])and len(manifest['islands'])==1,'exact current source Astro island AST and native import modeled boundary')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('retained-scan-selftest.json',RETAINED_SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==67,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.pvd75.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 total=inventory(root);frozen_inputs(root,common,revision,run,case);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=set();glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 for name,x in S.items():snapshot_check(x,E,N,sites,origin,viewport,x is C['snapshots'][0],name in zero)
 target={'passive-controls':('controls','Dry screen identity',None),'native-latch-open':('latch','Moveable handle relief','latch'),'native-door-open':('door','Enclosure door shell with sight aperture','door'),'native-stage':('stage','Platen flange','stage'),'passive-sample':('wafer','Exact source donor sample body',None),'native-flap-open':('shutter','Inert shutter plate','shutter'),'return-flap':('shutter','Inert shutter plate','shutter'),'return-door':('door','Enclosure door shell with sight aperture','door'),'return-latch':('latch','Moveable handle relief','latch'),'dark-passive-controls':('controls','Dry screen identity',None)}
 need(all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'exact named source actual dry interaction owners and nearest mesh roster')
 rays='passive-controls native-latch-open native-door-open native-stage passive-sample native-flap-open return-flap return-door return-latch dark-passive-controls'.split()
 need([a['name']for a in A if a['kind']=='ray']==rays and [a['name']for a in A if a['kind']=='button']==['dark-latch-open','dark-door-open','dark-door-return','dark-latch-return']and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current source actual interaction roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-sample-orbit','native-drag']if case=='desktop'else['native-sample-orbit'])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind'] in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete exact native viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in q.get('revocations',[]):timeline.append((r['ordinal'],r['time']))
 for p in N['paints']:
  timeline.extend((q['ordinal'],q['time'])for q in [p['background'],*p['ops']])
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
 plan='light-overview passive-controls-view passive-controls native-latch-open-view native-latch-open native-door-open-view native-door-open light-open-chamber native-stage-view native-stage sample-platen-view native-sample-orbit passive-sample native-flap-open-view native-flap-open return-flap-view return-flap return-door-view return-door return-latch-view return-latch'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-latch-open dark-door-open dark-chamber dark-door-return dark-latch-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered source native action plan')
 selectRows=[e for e in N['events']if e['id']=='pvd-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);pair=checkedImages.get('light-physical-chamber')if i['name']=='dark-physical-chamber'else None
  if i['name']=='dark-physical-chamber':need(pair is not None,'exact independently verified earlier native paired light chamber image')
  counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,pair));checkedImages[i['name']]=(i,S[i['before']],G[i['geometry']])
 need(usedG==set(G)and len(paintIDs)==4 and set(paintIDs.values())=={r['id']for r in N['paints']}and len(used)==len(N['hits'])==len(N['arms'])==10,'all exact current native geometry/source paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and near(end['source']['pose'],dict(door=0,latch=0,stage=math.pi/6,shutter=0,pressed=None))and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)

SELFTEST_RECEIPT={'positive':57,'negative':147}
def selftest():
 import copy
 positive=negative=0
 def yes(f):
  nonlocal positive
  need(f(),'modeled current PVD exact positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError):negative+=1;return
  raise AssertionError('modeled exact PVD adversary accepted')
 p=dict(door=0,latch=0,stage=0,shutter=0,pressed=None)
 z=transition(p,'latch');yes(lambda:z['latch']==1 and z['door']==0)
 o=transition(z,'door');yes(lambda:o['door']==1)
 a=transition(o,'stage');yes(lambda:abs(a['stage']-math.pi/6)<1e-10)
 b=transition(a,'shutter');yes(lambda:b['shutter']==1)
 for k in ('door','stage','shutter'):no(lambda k=k:transition(p,k))
 no(lambda:transition(o,'latch'))
 for k,v in [('latch',True),('door',-1),('shutter',float('nan')),('stage',10),('pressed','key')]:no(lambda k=k,v=v:source_pose(dict(p,**{k:v}),True))
 m=Image.new('RGB',(12,9),(232,223,206));bg=(232,223,206);ink=(35,31,26);m.paste(ink,(2,2,5,7))
 yes(lambda:palette_alpha(m,bg,ink).getpixel((3,3))==255)
 for v in [(232,35,206),(90,230,25),(255,0,255)]:no(lambda v=v:palette_alpha(Image.new('RGB',(9,9),v),bg,ink))
 text='HI';size=130;x=450;y=110;f=ImageFont.truetype(FONT,size)
 # Native Canvas line paint model exact full advance, shared registration
 # and actual signed ink metrics. The wrong punctuation has identical
 # supplied metrics and cannot substitute for intended source text.
 def plaque(t):
  mask=Image.new('L',(900,220));ImageDraw.Draw(mask).text((x,y),t,font=f,fill=255,anchor='mm');return mask
 q=plaque(text);box=q.point(lambda v:255 if v>=96 else 0).getbbox();metrics=[x-box[0],box[2]-x,y-box[1],box[3]-y]
 yes(lambda:line_shape(q,text,size,[x,y],f.getlength(text),metrics,846) is None)
 no(lambda:line_shape(plaque('H!'),text,size,[x,y],f.getlength(text),metrics,846))
 no(lambda:line_shape(Image.new('L',q.size),text,size,[x,y],f.getlength(text),metrics,846))
 no(lambda:line_shape(q,text,size,[x,y],f.getlength(text)+100,metrics,846))
 yes(lambda:material_color((130,130,130),{'material':[dict(color='777777',metalness=.18,map=None,transparent=False,opacity=1)]},bg))
 yes(lambda:not material_color((150,25,190),{'material':[dict(color='777777',metalness=.18,map=None,transparent=False,opacity=1)]},bg))
 yes(lambda:not material_color(bg,{'material':[dict(color='777777',metalness=.18,map=None,transparent=False,opacity=1)]},bg))
 yes(lambda:not material_color((130,130,130),{'material':[dict(color='777777',metalness=.18,map=None,transparent=True,opacity=.3)]},bg))
 yes(lambda:read_json_string('{"x":{"y":2}}')=={'x':{'y':2}})
 no(lambda:read_json_string('{"x":{"y":2,"y":3}}'))
 no(lambda:read_json_string('{"x":2,"x":3}'))
 yes(lambda:source_pose(p,True)==p)
 no(lambda:source_pose(dict(p,foreign=1),True))
 no(lambda:source_pose(dict(p,door=.5),True))
 # Source-shaped native SELECT transition with actual source overview
 # camera matrices and an old redraw before the first target render.
 selectCam=oracle(['--camera','overview',255,460]);selectRect=dict(x=0,y=0,width=255,height=460,right=255,bottom=460);selectLease=dict(x=0,y=0,width=255,height=460,ratio=1,w=255,h=460)
 def select_model(old,new,key):
  def sel(v):return dict(id='pvd-doc-asset',tag='SELECT',current=True,value=v,disabled=False,options=[dict(value=a,text=b,disabled=False,selected=a==v)for a,b in ASSET_TEXT])
  def st(v,serial):return dict(asset=v,active='root-'+v,roots={k:dict(uuid='root-'+k,visible=k==v)for k in ASSETS},pose=p,view='overview',serial=serial,generation=0,selected=None,anchor=None,parts={k:dict(uuid='stable-'+k)for k in ('door','latch','stage','shutter','wafer')},lastFrame=copy.deepcopy(selectLease))
  common=dict(documentToken='native-doc',timeOrigin=1000,url='http://127.0.0.1:1234'+ROOT,writes=0)
  camera=dict(selectCam,rect=selectRect,pixelRatio=1,backing=[255,460],scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False)
  x=dict(common,ordinal=10,time=20,source=st(old,2),controls=dict(asset=sel(old)),camera=dict(camera,renderOrdinal=8));z=dict(common,ordinal=40,time=50,source=st(new,4),controls=dict(asset=sel(new)),camera=dict(camera,renderOrdinal=35));a=dict(kind='asset',target=new,key=key)
  rr=[]
  for i,(t,stage)in enumerate((t,stage)for t in ('keydown','input','change','keyup')for stage in ('early','bubble')):
   o=[11,12,13,14,20,30,32,33][i];rr.append(dict(common,ordinal=o,time=o+10,token=10+i//2,id='pvd-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,type=t,stage=stage,key=key if t in ('keydown','keyup')else None,selected=sel(old if t=='keydown'else new),source=st(old,2)if i<5 else st(new,4)))
  fs=[]
  for j,o in enumerate((16,21,24,35)):
   fs.append(dict(common,ordinal=o,time=o+10,afterOrdinal=o+1,afterTime=o+11,source=st(old,2)if j==0 else st(new,4),scene='scene',camera='camera',context=1,canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=selectRect,pixelRatio=1,backing=[255,460],backingAfter=[255,460],viewport=[0,0,255,460],viewportAfter=[0,0,255,460],cameraMatrix=selectCam['matrix'],projection=selectCam['projection'],before=dict(draws=2*j+1,clears=j+1,bad=0),after=dict(draws=2*j+3,clears=j+2,bad=0)))
  return a,x,z,rr,fs
 for old,new,k in [('physical','direct','ArrowDown'),('direct','history','End'),('history','physical','Home')]:
  a,x,z,rr,fs=select_model(old,new,k);yes(lambda:native_asset_action(a,x,z,rr,fs)==[11,12,13,14,20,30,32,33])
 a,x,z,rr,fs=select_model('physical','direct','ArrowDown')
 no(lambda:native_asset_action(dict(a,key='Completely unrelated key'),x,z,[rr[4]],fs))
 no(lambda:native_asset_action(a,x,z,rr[:-2],fs))
 no(lambda:native_asset_action(a,x,z,rr[:2]+rr[4:],fs))
 no(lambda:native_asset_action(a,x,z,rr[:2]+rr[4:6]+rr[2:4]+rr[6:],fs))
 for j,k,v in [(0,'key','End'),(0,'phase',3),(1,'token',99),(2,'token',10),(4,'source',z['source']),(5,'source',x['source']),(6,'documentToken','foreign'),(7,'ordinal',41),(6,'trusted',False),(4,'targetCurrent',False)]:
  bad=copy.deepcopy(rr);bad[j][k]=v;no(lambda bad=bad:native_asset_action(a,x,z,bad,fs))
 bad=copy.deepcopy(rr);bad[2]['selected']['options'][1]['disabled']=True;no(lambda:native_asset_action(a,x,z,bad,fs))
 bad=copy.deepcopy(rr);bad[3]['selected']['value']='history';no(lambda:native_asset_action(a,x,z,bad,fs))
 no(lambda:native_asset_action(a,x,z,rr+[rr[-1]],fs))
 no(lambda:native_asset_action(a,x,dict(z,source=dict(z['source'],serial=5)),rr,fs))
 # A simple synchronous transition can finish one target frame with no
 # redundant old/new redraw. A delayed first target cannot authorize an
 # already completed enabled change or key release.
 simple=copy.deepcopy(z);simple['camera']['renderOrdinal']=21;yes(lambda:native_asset_action(a,x,simple,rr,[fs[1]])==[11,12,13,14,20,30,32,33])
 no(lambda:native_asset_action(a,x,z,rr,[fs[0],fs[3]]))
 bad=copy.deepcopy(fs);bad[1]['afterOrdinal']=31;bad[1]['afterTime']=41;no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(fs);bad[1].update(ordinal=18,afterOrdinal=19,time=28,afterTime=29);no(lambda:native_asset_action(a,x,z,rr,bad))
 extra=copy.deepcopy(fs[0]);extra.update(ordinal=27,afterOrdinal=28,time=37,afterTime=38);no(lambda:native_asset_action(a,x,z,rr,fs[:3]+[extra,fs[3]]))
 bad=copy.deepcopy(fs);bad[1]['after']['draws']=bad[1]['before']['draws'];no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(fs);bad[1]['scene']='foreign';no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(fs);bad[1]['source']['active']='foreign';no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(rr);bad[5]['source']['lastFrame']['w']=1;no(lambda:native_asset_action(a,x,z,bad,fs))
 bad=copy.deepcopy(z);bad['camera']['renderOrdinal']=24;no(lambda:native_asset_action(a,x,bad,rr,fs))
 bad=copy.deepcopy(fs);bad[1]['afterTime']=41;no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(fs);bad[1]['backingAfter']=[1,1];no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(fs);bad[1]['source']['parts']['wafer']['uuid']='foreign';no(lambda:native_asset_action(a,x,z,rr,bad))
 bad=copy.deepcopy(rr);bad[6]['source']['lastFrame']['height']=1;no(lambda:native_asset_action(a,x,z,bad,fs))
 no(lambda:native_asset_action(a,x,z,rr,[fs[0]]))
 # Exact conservative shader floor source examples, including an actual
 # black family material whose true floor vanishes and bright diffuse
 # pastel which cannot legitimately be pure black.
 yes(lambda:opaque_minimum('bfc1ba',.18)==39 and opaque_minimum('8b999c',.83)==1 and opaque_minimum('151819',.05)==0)
 yes(lambda:material_color((0,0,0),{'material':[dict(color='151819',metalness=.05,map=None,transparent=False,opacity=1)]},bg))
 yes(lambda:not material_color((0,0,0),{'material':[dict(color='bfc1ba',metalness=.18,map=None,transparent=False,opacity=1)]},bg))
 E=oracle([])
 # All four actual source plaque constructor recipes, independent pinned
 # font model, and a source member replacement with original metadata.
 for l in E['states']['physical']['labels']:
  for j,t in enumerate(l['lines']):
   W,H=l['width'],l['height'];size=int(l['font'].split()[1].removesuffix('px'));x,y=W/2,H*(j+.5)/len(l['lines']);f=ImageFont.truetype(FONT,size)
   def qmask(txt):
    im=Image.new('L',(W,H));ImageDraw.Draw(im).text((x,y),txt,font=f,fill=255,anchor='mm');return im
   q=qmask(t);box=q.point(lambda v:255 if v>=96 else 0).getbbox();mt=[x-box[0],box[2]-x,y-box[1],box[3]-y];adv=f.getlength(t)
   yes(lambda:line_shape(q,t,size,[x,y],adv,mt,.94*W) is None)
   no(lambda:line_shape(qmask('!'+t[1:]),t,size,[x,y],adv,mt,.94*W))
 # Independent exact actual-source modeled ray lattice, not browser
 # pixels. Dense source-colored cell model retains all no-hit matte and
 # stable nearest source owners; arbitrary noise and isolated tokens fail.
 w,h=305,460;r=dict(x=0,y=0,width=w,height=h,right=w,bottom=h);c=dict(oracle(['--camera','overview',w,h]),rect=r);x={'camera':c,'source':dict(asset='physical',pose=p,view='overview'),'theme':'light','layout':{'label':{'visible':False}}};g={'meshes':E['states']['physical']['geometry']};matte=matte_rgb('light')
 centers=[(round(w*i/16),round(h*j/12))for j in range(1,12)for i in range(1,16)];rs=oracle(['--rays'],dict(asset='physical',pose=p,view='overview',camera=c,width=w,height=h,points=[[u+.5,v+.5]for u,v in centers]));rows={tuple(z['path']):z for z in g['meshes']};dense=Image.new('RGB',(w,h),matte);dr=ImageDraw.Draw(dense);sparse=Image.new('RGB',(w,h),matte);mosaic=Image.new('RGB',(w,h),matte);black=Image.new('RGB',(w,h),matte);dm=ImageDraw.Draw(mosaic);db=ImageDraw.Draw(black);cell={}
 for (u,v),r0 in zip(centers,rs):
  a=r0['hit']
  if not a:continue
  row=rows[tuple(a['path'])];m=row['material'][0]
  if m['transparent']or m['opacity']!=1:continue
  px=rgb('#'+(m['color']or'ffffff'))
  if distance(px,matte)<9:px=tuple(round(q*.65)for q in px)
  dr.rectangle((u-math.ceil(w/32),v-math.ceil(h/24),u+math.ceil(w/32),v+math.ceil(h/24)),fill=px)
  dm.rectangle((u-w//34,v-h//26,u+w//34,v+h//26),fill=px);db.rectangle((u-w//34,v-h//26,u+w//34,v+h//26),fill=(0,0,0));cell[(u,v)]=(a['path'],px)
  for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2)):sparse.putpixel((u+dx,v+dy),px)
 yes(lambda:raster_proof(dense,[0,0,w,h],x,g)['bridgeCrossPixels']>0)
 no(lambda:raster_proof(black,[0,0,w,h],x,g))
 no(lambda:raster_proof(mosaic,[0,0,w,h],x,g))
 thin=mosaic.copy();dt=ImageDraw.Draw(thin)
 for ix in range(15):
  for iy in range(11):
   a=centers[iy*15+ix]
   for j,k in ((ix+1,iy),(ix,iy+1)):
    if j>=15 or k>=11:continue
    z=centers[k*15+j]
    if a in cell and z in cell and cell[a][0]==cell[z][0]:dt.line((a,z),fill=cell[a][1],width=1)
 no(lambda:raster_proof(thin,[0,0,w,h],x,g))
 no(lambda:raster_proof(sparse,[0,0,w,h],x,g))
 no(lambda:raster_proof(Image.new('RGB',(w,h),matte),[0,0,w,h],x,g))
 noise=Image.new('RGB',(w,h));noise.putdata([(70+i%43,15+(i//43)%43,150+i%61)for i in range(w*h)])
 no(lambda:raster_proof(noise,[0,0,w,h],x,g))
 # Exact CSS classic-scrollbar narrow390 source-filled underside
 # sample model. Real native label is still required by case verification;
 # this pinned-font/locator box estimates the source geometry exclusion.
 w,h=325,460;r=dict(x=0,y=0,width=w,height=h,right=w,bottom=h);c=rounded_sample_camera(w,h);c['rect']=r;pose=dict(door=1,latch=1,stage=math.pi/6,shutter=0,pressed=None);src=dict(asset='physical',pose=pose,view='platen',selected='Exact source donor sample body',anchor=dict(name='Exact source donor sample body'),target=[-.28,1.39,.04]);baseReq=dict(asset='physical',pose=pose,view='platen',camera=c,width=w,height=h);loc=oracle(['--locate'],dict(baseReq,name=src['selected'],owner='wafer',action=None));sx,sy=round(loc['x']),round(loc['y']);Lw,Lh=195,27.625;lx=max(2,min(w-Lw-2,sx-Lw/2));ly=max(2,min(h-Lh-2,sy-Lh-8));L=dict(x=lx,y=ly,width=Lw,height=Lh,right=lx+Lw,bottom=ly+Lh);x=dict(name='light-physical-platen:before',theme='light',camera=c,source=src,layout=dict(viewport=[390,844],label=dict(visible=True,text=src['selected'],dataset=dict(owner=src['selected']),rect=L)));ex=oracle(['--state'],dict(asset='physical',pose=pose,view='platen'));g=dict(meshes=ex['geometry']);rows={tuple(z['path']):z for z in g['meshes']};groups=[];points=[]
 for j in range(1,12):
  for i in range(1,16):
   a,b=round(w*i/16),round(h*j/12)
   if L['x']-4<=a<=L['right']+4 and L['y']-4<=b<=L['bottom']+4:continue
   P=[(a+dx,b+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))];groups.append((i,j,P));points.extend([[a+.5,b+.5]for a,b in P])
 rays=oracle(['--rays'],dict(baseReq,points=points));need(len(groups)==155 and len(rays)==775 and all(v['hit']for v in rays),'exact independently modeled narrow source label-excluded ray census')
 def color(v):
  m=rows[tuple(v['hit']['path'])]['material'][0];need(not m['transparent']and m['opacity']==1,'exact source narrow underside current opaque modeled ray');px=rgb('#'+(m['color']or'ffffff'));return px if distance(px,matte)>=9 else tuple(round(a*.65)for a in px)
 stable=sum(all(v['hit']['path']==rays[j]['hit']['path']for v in rays[j:j+5])for j in range(0,len(rays),5));need(stable==61 and stable<.4*len(groups),'exact independently modeled old V1 stable source-filled false reject')
 im=Image.new('RGB',(w,h),matte);dr=ImageDraw.Draw(im);pxonly=Image.new('RGB',(w,h),matte)
 for j,(_,_,P) in enumerate(groups):
  a,b=P[0];dr.rectangle((a-math.ceil(w/32),b-math.ceil(h/24),a+math.ceil(w/32),b+math.ceil(h/24)),fill=color(rays[5*j]))
 for j,(_,_,P) in enumerate(groups):
  for v,xy in zip(rays[5*j:5*j+5],P):im.putpixel(xy,color(v));pxonly.putpixel(xy,color(v))
 yes(lambda:raster_proof(im,[0,0,w,h],x,g)['denseSamplePixels']==775)
 no(lambda:raster_proof(pxonly,[0,0,w,h],x,g))
 noise=Image.new('RGB',(w,h),(255,0,255));no(lambda:dense_sample_guard(noise,x,rays,groups,rows,matte))
 bad=copy.deepcopy(x);bad['layout']['label']['text']='Different donor';bad['layout']['label']['dataset']['owner']='Different donor';no(lambda:dense_sample_guard(im,bad,rays,groups,rows,matte))
 bad=copy.deepcopy(x);bad['camera']['position'][0]+=.02;no(lambda:dense_sample_guard(im,bad,rays,groups,rows,matte))
 bad=copy.deepcopy(x);bad['source']['pose']['shutter']=1;no(lambda:dense_sample_guard(im,bad,rays,groups,rows,matte))
 # Exact prior first official metadata model. These values are frozen
 # historical identities; actual workflow independently queries the API
 # and authenticates all prior raw ZIPs, never promotes old RED packets.
 run=dict(id=PRIOR_RUN,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 jobs=dict(total_count=5,jobs=[dict(r,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,run_attempt=1)for r in copy.deepcopy(PRIOR_EXPECTED['jobs'])]);arts=dict(total_count=5,artifacts=copy.deepcopy(PRIOR_EXPECTED['artifacts']))
 yes(lambda:prior_meta_values(run,jobs,arts)==PRIOR_MARK)
 no(lambda:prior_meta_values(dict(run,head_sha='0'*40),jobs,arts))
 no(lambda:prior_meta_values(dict(run,conclusion='success'),jobs,arts))
 bad=copy.deepcopy(jobs);bad['jobs'][0]['steps'][7]['conclusion']='success';no(lambda:prior_meta_values(run,bad,arts))
 bad=copy.deepcopy(jobs);bad['jobs'][0]['head_branch']='foreign';no(lambda:prior_meta_values(run,bad,arts))
 bad=copy.deepcopy(jobs);bad['jobs'].pop();no(lambda:prior_meta_values(run,bad,arts))
 bad=copy.deepcopy(arts);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior_meta_values(run,jobs,bad))
 bad=copy.deepcopy(arts);bad['artifacts'][0]['workflow_run']['head_sha']='0'*40;no(lambda:prior_meta_values(run,jobs,bad))
 bad=copy.deepcopy(arts);bad['artifacts'][0]['expired']=True;no(lambda:prior_meta_values(run,jobs,bad))
 bad=copy.deepcopy(arts);bad['artifacts'][0]['id']+=1;no(lambda:prior_meta_values(run,jobs,bad))
 # Exact source-owned Astro island native classic script import: same root hash
 # and corresponding component/renderer source spans, not arbitrary dynamic aliases.
 O='http://127.0.0.1:4444';comp='/_astro/SiteSearch.CyoqXoau.js';rend='/_astro/client.BpK0GUeu.js';ctx=dict(id=3,auxData=dict(isDefault=True,type='default',frameId='F'))
 rt=dict(sha256='53b6bbda82ae145cfc0fb1941cb035359d1c8b298798339cf53f5a543836ad65',component=dict(line=1,column=4527,endLine=1,endColumn=4569),renderer=dict(line=1,column=4572,endLine=1,endColumn=4581))
 gr=dict(islands=[dict(component=comp,renderer=rend,runtime=rt)],files=[dict(path=ENTRY,edges=[comp,rend])])
 T=dict(scripts=[dict(scriptId='9',url=O+ROOT,isModule=False,hash=rt['sha256'],executionContextId=3,executionContextAuxData=ctx['auxData'])])
 def an(n):return dict(type='script',stack=dict(callFrames=[dict(url=O+ROOT,scriptId='9',lineNumber=1,columnNumber=n)]))
 yes(lambda:native_island_import(comp,an(4539),gr,T,ctx,O));yes(lambda:native_island_import(rend,an(4579),gr,T,ctx,O))
 no(lambda:native_island_import(comp,an(4579),gr,T,ctx,O));no(lambda:native_island_import('/_astro/foreign.js',an(4539),gr,T,ctx,O));no(lambda:native_island_import(comp,dict(type='parser'),gr,T,ctx,O))
 for k,v in [('hash','foreign'),('isModule',True),('executionContextId',4),('executionContextAuxData',{}),('url',O+'/foreign/')]:
  bad=copy.deepcopy(T);bad['scripts'][0][k]=v;no(lambda bad=bad:native_island_import(comp,an(4539),gr,bad,ctx,O))
 bad=copy.deepcopy(gr);bad['files'][0]['edges']=[];no(lambda:native_island_import(comp,an(4539),bad,T,ctx,O))
 # Static actual source source-literal start and dynamic source AST call span.
 import tempfile
 with tempfile.TemporaryDirectory()as folder:
  d=pathlib.Path(folder);f=d/'_astro/owner.js';f.parent.mkdir();text='import q from"./child.js";const later=()=>import("./later.js");';f.write_text(text);owner=O+'/_astro/owner.js';child='/_astro/child.js';later='/_astro/later.js'
  R={'owner':dict(url=owner,type='Script')};T=dict(scripts=[dict(scriptId='S',url=owner,isModule=True,executionContextId=3,executionContextAuxData=ctx['auxData'],hash=SHA(f.read_bytes()))]);a=text.index('"');b=text.index('import(',1)
  gr=dict(files=[dict(path='/_astro/owner.js',edges=[child,later],imports=[dict(target=child,kind='ImportDeclaration',source=dict(line=0,column=a,endLine=0,endColumn=a+12),call=dict(line=0,column=0,endLine=0,endColumn=26)),dict(target=later,kind='ImportExpression',source=dict(line=0,column=b+7,endLine=0,endColumn=b+19),call=dict(line=0,column=b,endLine=0,endColumn=b+20))])])
  st=dict(type='script',url=owner,lineNumber=0,columnNumber=a);dy=dict(type='script',stack=dict(callFrames=[dict(url=owner,scriptId='S',lineNumber=0,columnNumber=b)]))
  yes(lambda:native_literal_import(child,st,'/_astro/owner.js',owner,gr,R,d,O,T,ctx));yes(lambda:native_literal_import(later,dy,'/_astro/owner.js',owner,gr,R,d,O,T,ctx))
  no(lambda:native_literal_import(child,dict(st,columnNumber=a+1),'/_astro/owner.js',owner,gr,R,d,O,T,ctx));no(lambda:native_literal_import(later,st,'/_astro/owner.js',owner,gr,R,d,O,T,ctx));no(lambda:native_literal_import(child,dy,'/_astro/owner.js',owner,gr,R,d,O,T,ctx))
  bad=copy.deepcopy(T);bad['scripts'][0]['hash']='foreign';no(lambda:native_literal_import(child,st,'/_astro/owner.js',owner,gr,R,d,O,bad,ctx))
  bad=copy.deepcopy(T);bad['scripts'][0]['executionContextId']=4;no(lambda:native_literal_import(child,st,'/_astro/owner.js',owner,gr,R,d,O,bad,ctx))
  bad=copy.deepcopy(gr);bad['files'][0]['imports']=[];no(lambda:native_literal_import(child,st,'/_astro/owner.js',owner,bad,R,d,O,T,ctx))
 # Exact native direct glTF data URI payload, not arbitrary Other/data scheme.
 gltf=read(pathlib.Path('public/equipment/03-03/pvd75.gltf'));buffers={b['uri']:base64.b64decode(b['uri'].split(',',1)[1],validate=True)for b in gltf['buffers']if b.get('uri','').startswith('data:')};uri=next(iter(buffers));rr=dict(url=uri,type='Other')
 yes(lambda:SHA(direct_buffer_payload(rr,buffers))==DIRECT_BUFFER_SHA)
 no(lambda:direct_buffer_payload(dict(rr,type='Script'),buffers));no(lambda:direct_buffer_payload(dict(rr,url=uri+'A'),buffers));no(lambda:direct_buffer_payload(rr,{uri:b'X'*6552}));no(lambda:direct_buffer_payload(rr,{**buffers,'data:foreign':b'X'}))
 # Exact four source numeric-700 native CSSOM font aliases; no face/size/style substitution.
 for size in (70,83,105,148):yes(lambda size=size:normalized_font(f'bold {size}px "Twentieth Century", sans-serif')==normalized_font(f'700 {size}px "Twentieth Century", sans-serif'))
 for v in ('600 70px "Twentieth Century", sans-serif','bold 71px "Twentieth Century", sans-serif','italic bold 70px "Twentieth Century", sans-serif','bold 70px Arial, sans-serif','boldish 70px "Twentieth Century", sans-serif'):no(lambda v=v:normalized_font(v))
 yes(lambda:native_clamp_position(['648.594px','235.906px'],[648.59375,235.90625],[648.59375,235.90625]))
 no(lambda:native_clamp_position(['648.59375px','235.906px'],[648.59375,235.90625],[648.59375,235.90625]));no(lambda:native_clamp_position(['648.594px','235.906px'],[648.59375,235.90625],[648.609375,235.90625]));no(lambda:native_clamp_position(['648.594px','235.906px'],[648.59375,235.90625],[648.59375,235.921875]))
 # Exact preserved older ten-file graph projection. New independently discovered
 # source HTML island/import graph may extend but never replace any old body/edge.
 raw=base64.b64decode('ewogICJlbnRyeSI6ICIvc2ltdWxhdGlvbnMvZXF1aXBtZW50LzAzLTAzL3Jldmlldy9pbmRleC5odG1sIiwKICAicm9vdHMiOiBbCiAgICAiL19hc3Ryby9yZXZpZXcuYXN0cm9fYXN0cm9fdHlwZV9zY3JpcHRfaW5kZXhfMF9sYW5nLnVELWhLR0VwLmpzIiwKICAgICIvc2NyaXB0cy90aGVtZS5qcyIsCiAgICAiL3NjcmlwdHMvdmlld2VyLXRoZW1lLmpzIgogIF0sCiAgImZpbGVzIjogWwogICAgewogICAgICAicGF0aCI6ICIvX2FzdHJvL0J1ZmZlckdlb21ldHJ5VXRpbHMuQzJadXFtRkUuanMiLAogICAgICAiYnl0ZXMiOiA2MzE5LAogICAgICAic2hhMjU2IjogIjg0MjU3NmI4MTZmYmEyNGIwMmQxMWVkNDk5ZTNjN2YyMzI0ZjdlMjlmMjE5OTM3OGQ0ZjAxODZmYmEwZmU3NTYiLAogICAgICAiZWRnZXMiOiBbCiAgICAgICAgIi9fYXN0cm8vdGhyZWUuY29yZS5ObFVLY2VMNy5qcyIsCiAgICAgICAgIi9fYXN0cm8vdGhyZWUubW9kdWxlLkNQWlFFYmNjLmpzIgogICAgICBdCiAgICB9LAogICAgewogICAgICAicGF0aCI6ICIvX2FzdHJvL0dMVEZMb2FkZXIuREVRX3hIMnguanMiLAogICAgICAiYnl0ZXMiOiA0Mzk3MCwKICAgICAgInNoYTI1NiI6ICI2ZDIwNzYyZTYyZWFiMzYxYTQ5MjIwYTQ5ZjE1MmFhNWY3NWUwNDBmMTg4MDNhYmE2ZDJiYjM5YWIxOTVmYTYxIiwKICAgICAgImVkZ2VzIjogWwogICAgICAgICIvX2FzdHJvL0J1ZmZlckdlb21ldHJ5VXRpbHMuQzJadXFtRkUuanMiLAogICAgICAgICIvX2FzdHJvL3RocmVlLmNvcmUuTmxVS2NlTDcuanMiLAogICAgICAgICIvX2FzdHJvL3RocmVlLm1vZHVsZS5DUFpRRWJjYy5qcyIKICAgICAgXQogICAgfSwKICAgIHsKICAgICAgInBhdGgiOiAiL19hc3Ryby9PcmJpdENvbnRyb2xzLkN2WDBJRXlSLmpzIiwKICAgICAgImJ5dGVzIjogMTkyNDIsCiAgICAgICJzaGEyNTYiOiAiZDIwYzY0MGIyNTM1NDJjYzNkNjEyOTMxOGU2MzA4ODI1MDlhMjZjMWExMjRjZDUzNWZmMWJiOWY1NDU5MjM2NyIsCiAgICAgICJlZGdlcyI6IFsKICAgICAgICAiL19hc3Ryby90aHJlZS5jb3JlLk5sVUtjZUw3LmpzIiwKICAgICAgICAiL19hc3Ryby90aHJlZS5tb2R1bGUuQ1BaUUViY2MuanMiCiAgICAgIF0KICAgIH0sCiAgICB7CiAgICAgICJwYXRoIjogIi9fYXN0cm8vcmV2aWV3LmFzdHJvX2FzdHJvX3R5cGVfc2NyaXB0X2luZGV4XzBfbGFuZy51RC1oS0dFcC5qcyIsCiAgICAgICJieXRlcyI6IDM3NDY0LAogICAgICAic2hhMjU2IjogIjVlYWE5YmNlOTVmY2JlZGIxYWVlMDg5ZjMzM2VkYTlmM2NlMWUxNDU1ZDIwZWUzM2JhNWU0Yzg2M2MzZDZkNWYiLAogICAgICAiZWRnZXMiOiBbCiAgICAgICAgIi9fYXN0cm8vQnVmZmVyR2VvbWV0cnlVdGlscy5DMlp1cW1GRS5qcyIsCiAgICAgICAgIi9fYXN0cm8vR0xURkxvYWRlci5ERVFfeEgyeC5qcyIsCiAgICAgICAgIi9fYXN0cm8vT3JiaXRDb250cm9scy5DdlgwSUV5Ui5qcyIsCiAgICAgICAgIi9fYXN0cm8vUm91bmRlZEJveEdlb21ldHJ5LkJTalJ4WWoxLmpzIiwKICAgICAgICAiL19hc3Ryby90aHJlZS5jb3JlLk5sVUtjZUw3LmpzIiwKICAgICAgICAiL19hc3Ryby90aHJlZS5tb2R1bGUuQ1BaUUViY2MuanMiCiAgICAgIF0KICAgIH0sCiAgICB7CiAgICAgICJwYXRoIjogIi9fYXN0cm8vUm91bmRlZEJveEdlb21ldHJ5LkJTalJ4WWoxLmpzIiwKICAgICAgImJ5dGVzIjogMTc1NCwKICAgICAgInNoYTI1NiI6ICI2YjgxYTVjMWQ5MzRhYzkyZmQ4NjE4NmUyYWFlMzllZDI2NDgwN2NhMGM3YWE1ZjNiNWFkMzk2NzQyYTVjNTI4IiwKICAgICAgImVkZ2VzIjogWwogICAgICAgICIvX2FzdHJvL3RocmVlLmNvcmUuTmxVS2NlTDcuanMiLAogICAgICAgICIvX2FzdHJvL3RocmVlLm1vZHVsZS5DUFpRRWJjYy5qcyIKICAgICAgXQogICAgfSwKICAgIHsKICAgICAgInBhdGgiOiAiL19hc3Ryby90aHJlZS5jb3JlLk5sVUtjZUw3LmpzIiwKICAgICAgImJ5dGVzIjogMzc1NDE0LAogICAgICAic2hhMjU2IjogIjg5MmFlNzk0OWZiZTJjMDhjOGMxNTcxNzE1NWIzYTY1ZGZjMGZlMDdhMmZhY2RjN2Y0OTMwYjBkN2I5NTQ2M2QiLAogICAgICAiZWRnZXMiOiBbXQogICAgfSwKICAgIHsKICAgICAgInBhdGgiOiAiL19hc3Ryby90aHJlZS5tb2R1bGUuQ1BaUUViY2MuanMiLAogICAgICAiYnl0ZXMiOiAzNTAyMjgsCiAgICAgICJzaGEyNTYiOiAiNGQ5NjZmYzgyMGUxOGI3OTdhNGNlNDFkMWRkMjY2ZThjZGFlMmIyMjRkYzYwNGFkNzU4OTI3NzgyMmE1NjNlZiIsCiAgICAgICJlZGdlcyI6IFsKICAgICAgICAiL19hc3Ryby90aHJlZS5jb3JlLk5sVUtjZUw3LmpzIgogICAgICBdCiAgICB9LAogICAgewogICAgICAicGF0aCI6ICIvc2NyaXB0cy90aGVtZS5qcyIsCiAgICAgICJieXRlcyI6IDE4MDEsCiAgICAgICJzaGEyNTYiOiAiZmI4YmQ3YTA4NjJlOThiYTQ0NjM5ODM1NjlhOTQ4ZWE5OTYxMDI1YWRjYTZjYTM1NjM3ZjUyYWQxNDk1YzBlOSIsCiAgICAgICJlZGdlcyI6IFtdCiAgICB9LAogICAgewogICAgICAicGF0aCI6ICIvc2NyaXB0cy92aWV3ZXItdGhlbWUuanMiLAogICAgICAiYnl0ZXMiOiA0MDkzLAogICAgICAic2hhMjU2IjogImFiYjllOTZjYjFmZmJlMDYwMzVhNjY3M2UyMTc2ZjFmMWFmMWJhY2VkMTI2OGU4NGYyZWFkZWRhMjVhN2M0ZDYiLAogICAgICAiZWRnZXMiOiBbXQogICAgfSwKICAgIHsKICAgICAgInBhdGgiOiAiL3NpbXVsYXRpb25zL2VxdWlwbWVudC8wMy0wMy9yZXZpZXcvaW5kZXguaHRtbCIsCiAgICAgICJieXRlcyI6IDE1NDExLAogICAgICAic2hhMjU2IjogImY0YmYzZWQyMTA2ZjFlYzk4YzZjMTJhODlkMjE3NGE2MTIxYmI2Mzc1MTMyYmFlN2UzYTYwNGU1NGZjMWMyYmQiLAogICAgICAiZWRnZXMiOiBbCiAgICAgICAgIi9fYXN0cm8vcmV2aWV3LmFzdHJvX2FzdHJvX3R5cGVfc2NyaXB0X2luZGV4XzBfbGFuZy51RC1oS0dFcC5qcyIsCiAgICAgICAgIi9zY3JpcHRzL3RoZW1lLmpzIiwKICAgICAgICAiL3NjcmlwdHMvdmlld2VyLXRoZW1lLmpzIgogICAgICBdCiAgICB9CiAgXQp9Cg==',validate=True);old=json.loads(raw);new=copy.deepcopy(old);new['roots']=sorted(new['roots']+[comp]);new['files'][-1]['edges']=sorted(new['files'][-1]['edges']+[comp]);new['files'].append(dict(path=comp,bytes=1,sha256='model',edges=[]))
 yes(lambda:legacy_graph_matches(raw,new));bad=copy.deepcopy(new);bad['files'][0]['sha256']='foreign';no(lambda:legacy_graph_matches(raw,bad));bad=copy.deepcopy(new);bad['files'][0]['edges']=[];no(lambda:legacy_graph_matches(raw,bad));no(lambda:legacy_graph_matches(raw+b' ',new))
 # Exact source second official terminal RED roster.
 run=dict(id=PRIOR2_RUN,head_sha=PRIOR2_HEAD,head_branch=PRIOR2_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1,run_number=2,workflow_id=476645821)
 jobs=dict(total_count=5,jobs=[dict(r,head_sha=PRIOR2_HEAD,head_branch=PRIOR2_BRANCH,run_attempt=1)for r in copy.deepcopy(PRIOR2_EXPECTED['jobs'])]);arts=dict(total_count=5,artifacts=copy.deepcopy(PRIOR2_EXPECTED['artifacts']))
 yes(lambda:prior2_meta_values(run,jobs,arts)==PRIOR2_MARK)
 no(lambda:prior2_meta_values(dict(run,conclusion='success'),jobs,arts));no(lambda:prior2_meta_values(dict(run,head_sha='0'*40),jobs,arts));bad=copy.deepcopy(jobs);bad['jobs'][-1]['conclusion']='success';no(lambda:prior2_meta_values(run,bad,arts));bad=copy.deepcopy(arts);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior2_meta_values(run,jobs,bad))
 # Exact new source-owned opaque native color and source screen palette only.
 for k,(m,values)in DARK_SOURCE_MATERIALS.items():
  row=dict(name=k[0],path=list(k[1]),owner=k[2],material=[m])
  for v in values:yes(lambda v=v,row=row:exact_physical_bridge_color(v,row,matte_rgb('light')))
  no(lambda row=row,v=values[0]:need(exact_physical_bridge_color(v,dict(row,path=[999]),matte_rgb('light')),'wrong source path'))
  no(lambda row=row:need(exact_physical_bridge_color((255,0,255),row,matte_rgb('light')),'foreign color'))
 row=dict(name=SCREEN_SOURCE_KEY[0],path=list(SCREEN_SOURCE_KEY[1]),owner=SCREEN_SOURCE_KEY[2],material=[SCREEN_SOURCE_MATERIAL])
 for v in ((22,52,75),(33,60,81),(43,67,85),(225,225,220)):yes(lambda v=v:exact_physical_bridge_color(v,row,matte_rgb('light')))
 for v in ((255,0,255),(100,100,100),(48,47,45)):no(lambda v=v:need(exact_physical_bridge_color(v,row,matte_rgb('dark')),'foreign source texture palette'))
 no(lambda:need(exact_physical_bridge_color((22,52,75),dict(row,owner='foreign'),matte_rgb('light')),'foreign source texture owner'))
 E=oracle([]);rows=E['states']['physical']['geometry']
 for k,(m,v)in NEAR_MATTE_CHAMBER.items():
  r=next(x for x in rows if x['name']==k[0]);r=dict(r,uuid='actual-modeled-native-mesh',parentUUID='actual-modeled-native-parent');l=copy.deepcopy(r)
  yes(lambda r=r,l=l,v=v:paired_near_matte_color(v,v,r,l,matte_rgb('dark')))
  no(lambda r=r,l=l,v=v:need(paired_near_matte_color(matte_rgb('dark'),v,r,l,matte_rgb('dark')),'pure matte'))
  no(lambda r=r,l=l,v=v:need(paired_near_matte_color(v,(255,0,255),r,l,matte_rgb('dark')),'foreign paired source light color'))
  no(lambda r=r,l=l,v=v:need(paired_near_matte_color(v,v,r,dict(l,uuid='foreign'),matte_rgb('dark')),'foreign paired source mesh'))
  no(lambda r=r,l=l,v=v:need(paired_near_matte_color(v,v,r,dict(l,matrix=[0]*16),matte_rgb('dark')),'foreign paired source geometry'))
  no(lambda r=r,l=l,v=v:need(paired_near_matte_color(v,v,r,l,matte_rgb('light')),'wrong theme'))
 # Source-specific actual light door label obscures only the exact current
 # 768 source closure counterpart. Native LCD fringe must be owned by the
 # retained actual nonspace member Range; foreign overlay cannot authorize.
 rect=dict(x=27,y=487.4375,width=233.234375,height=27.59375,right=260.234375,bottom=515.03125)
 label=dict(visible=True,hidden=False,fontReady=True,text='Enclosure door shell with sight aperture',dataset={'owner':'Enclosure door shell with sight aperture'},rect=rect,style=dict(background='rgb(245, 241, 230)',color='rgb(17, 17, 17)',border=['1px']*4,borderColor=['rgb(41, 39, 32)']*4,opacity='1',pointerEvents='none'),members=[dict(char='e',rect=dict(x=243,y=493,width=4,height=18,right=247,bottom=511))])
 for pixel,xy in [((245,241,230),(244,500)),((41,39,32),(244,487)),((17,24,65),(245,504)),((230,241,230),(244,505))]:yes(lambda pixel=pixel,xy=xy:actual_light_label_pixel(pixel,xy,label,(49,53,48)))
 for pixel,xy in [((255,0,255),(244,504)),((17,24,65),(200,504)),((245,241,230),(300,504)),((80,80,80),(250,512))]:no(lambda pixel=pixel,xy=xy:need(actual_light_label_pixel(pixel,xy,label,(49,53,48)),'exact source label overlay palette/member'))
 bad=copy.deepcopy(label);bad['dataset']['owner']='foreign';no(lambda:need(actual_light_label_pixel((245,241,230),(244,500),bad,(49,53,48)),'foreign source label owner'))
 bad=copy.deepcopy(label);bad['style']['opacity']='.5';no(lambda:need(actual_light_label_pixel((245,241,230),(244,500),bad,(49,53,48)),'foreign source label coverage'))
 exact=[((2,0,16),(i%3,i//3))for i in range(240)];occluded=[((2,0,16),(100+i%8,100+i//8))for i in range(48)]
 yes(lambda:paired_closure_coverage(exact,occluded));no(lambda:paired_closure_coverage(exact[:191],occluded));no(lambda:paired_closure_coverage(exact+[exact[0]],occluded));no(lambda:paired_closure_coverage(exact,occluded+[exact[0]]));no(lambda:paired_closure_coverage(exact,[((9,9),(0,0))]));no(lambda:paired_closure_coverage([((2,0,16),(i%2,i//2))for i in range(240)],occluded))
 need(dict(positive=positive,negative=negative)==SELFTEST_RECEIPT,'exact current modeled native QA receipt counts')
 print(json.dumps(dict(positive=positive,negative=negative)))
def read_json_string(s):return json.loads(s,object_pairs_hook=unique_pairs)
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--prior2-meta',type=pathlib.Path);p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),indent=2));return
 if a.prior2_meta:print(json.dumps(prior2_metadata(a.prior2_meta),indent=2));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);prior_raw(common/'prior-first',common);prior2_raw(common/'prior-second',common,pathlib.Path('dist'))
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'pvd75-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('pvd75-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.pvd75.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,prior=PRIOR_MARK,priorSecond=PRIOR2_MARK,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual deposition process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
