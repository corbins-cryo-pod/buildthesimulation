"""Focused current 04-02 Oxford ICP documentary physical native proof, no actual plasma, vacuum, electrical or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/04-02/review/';ENTRY=ROOT+'index.html';DOC='icp-doc-canvas'
SOURCE='bd93c51f502f6d8ad838c2a153b8707eae13314a';SOURCE_TREE='2e86444be7559a1e2d4810cee2b07cb34ed50b4a'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-04-02-icp-physical-second-bd93c5'
SCAN_RECEIPT={'positive':5,'negative':42};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('lid','transfer','seat','cut');ZERO=dict(lid=0,transfer=0,seat=0,cut=0)
DURATION={'lid':1550,'transfer':1350,'seat':650}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric ICP reference'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/04-02/oxford-icp180.gltf','/simulations/crystal-palace/working-models/04-02.glb.gz'}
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
DIRECT_BUFFER_SHA='f5c512c658a611296507f4a92eab6f0b1e315f14889db8443e301be61da478e5'
def inline_source_data(source,dist):
 p=dist/'equipment/04-02/oxford-icp180.gltf';raw=p.read_bytes();need(len(raw)==169036 and SHA(raw)=='ae84d41ed42852c5e14bc69f899444625b0b0bc344473cdec80ccda0c12ccace','exact pinned original metric source glTF before native inline admission')
 q=json.loads(raw,object_pairs_hook=unique_pairs);need(len(q['buffers'])==1 and not q.get('images'),'sole source metric glTF original inline binary buffer')
 d=q['buffers'][0];uri=d['uri'];need(uri.startswith('data:application/octet-stream;base64,'),'exact original metric source data URI')
 data=base64.b64decode(uri.split(',',1)[1],validate=True);need(len(data)==d['byteLength']==88296 and SHA(data)==DIRECT_BUFFER_SHA and uri.split(',',1)[1]==base64.b64encode(data).decode(),'exact independently rebuilt metric inline bytes')
 need(source['directBuffer']==dict(url=uri,bytes=len(data),sha256=SHA(data)),'exact canonical original inline receipt')
 return {uri:data}
def direct_buffer_payload(r,buffers):
 need(len(buffers)==1 and r['url'] in buffers and r['url'].startswith('data:application/octet-stream;base64,')and r['type']in ('Other','Fetch'),'exact sole direct source glTF data URI native resource class')
 d=buffers[r['url']];need(len(d)==88296 and SHA(d)==DIRECT_BUFFER_SHA,'exact pinned metric source inline bin bytes');return d
def direct_buffer_chain(frames,m,g,origin):
 need(type(frames)is list and len(frames)>=3,'exact actual current GLTF buffer native frame chain')
 for f,k,point,name in [(frames[0],m,m['point'],'load'),(frames[1],g,g['loadPoint'],''),(frames[2],g,g['promisePoint'],'loadBuffer')]:
  need(f.get('url')==origin+k['path'] and f.get('functionName')==name and type(f.get('scriptId'))is str and f['scriptId'] and type(f.get('lineNumber'))is type(f.get('columnNumber'))is int and (f['lineNumber'],f['columnNumber'])==(point['line'],point['column']),'exact immediate native FileLoader and GLTFLoader source frames in order')
 return True
def native_direct_buffer(r,buffers,R,dist,origin,T,ctx,sites,graph):
 data=direct_buffer_payload(r,buffers);db=graph['directBuffer'];need(set(db)=={'fileLoader','gltfLoader'},'exact current independent source inline native vendor pair')
 m,g=db['fileLoader'],db['gltfLoader'];need(m['methodSHA256']=='d625256fa818fee875c8eab20e0e453eed3497e4c6336d7e32c14d5739901cf5' and g['methodSHA256']=='560e370aee163fb407e7eabb91f48b87805ed55e4bc86a3592b01750b4a9097d','exact independent pinned r182 FileLoader/GLTFLoader method structures')
 top,path,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);native_module_hash(top['url'],R,dist,origin,T,ctx)
 vendor=sites[0]['labelPaint']['textureConstructor'];need(path==m['path']==vendor['path'] and m['sha256']==vendor['sha256']==SHA((dist/path.lstrip('/')).read_bytes())and m['bytes']==len((dist/path.lstrip('/')).read_bytes()),'exact current native declared r182 FileLoader and texture vendor source identity')
 need(top['functionName']=='load'and (top['lineNumber'],top['columnNumber'])==(m['point']['line'],m['point']['column'])and call.startswith('fetch('),'actual immediate exact source vendor FileLoader native data fetch')
 fs=r['initiator']['stack']['callFrames'];direct_buffer_chain(fs,m,g,origin)
 for f,name,point,prefix in [(fs[1],'',g['loadPoint'],'load('),(fs[2],'loadBuffer',g['promisePoint'],'new Promise(')]:
  native_module_hash(f['url'],R,dist,origin,T,ctx);p,t=script_location(f['url'],f['lineNumber'],f['columnNumber'],R,dist,origin,T,ctx,f['scriptId'])
  need(p==g['path']and SHA((dist/p.lstrip('/')).read_bytes())==g['sha256'] and len((dist/p.lstrip('/')).read_bytes())==g['bytes'] and f['functionName']==name and (f['lineNumber'],f['columnNumber'])==(point['line'],point['column'])and t.startswith(prefix),'exact immediate current native GLTFLoader inline buffer call ancestry')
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);buffers=inline_source_data(source,dist);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  elif r['url']in buffers:
   need(b['representation']=='base64','exact native source inline binary response representation');data=native_direct_buffer(r,buffers,R,dist,origin,T,ctx,sites,graph);path='source-embedded-buffer-'+SHA(data)
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(paths.count('source-embedded-buffer-'+DIRECT_BUFFER_SHA)==1,'exact one sole original inline metric glTF native buffer response')
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']

def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and p['cut'] in (0,1) and not(p['lid']>0 and p['transfer']>0)and (p['seat']==0 or p['transfer']==1),'bounded source dry interlock pose')
 if terminal:need(all(p[k]in (0,1)for k in POSE_KEYS),'exact terminal source dry pose')
 return p
def available(view,asset,E):
 return view in E['views'] and (asset=='physical'or view in ('overview','front','side','rear'))
def axis_matrix(position,axis,angle):
 c=math.cos(angle);s=math.sin(angle);x,y,z=position
 q={'x':[1,0,0,0,0,c,s,0,0,-s,c,0],'y':[c,0,-s,0,0,1,0,0,s,0,c,0],'z':[c,s,0,0,-s,c,0,0,0,0,1,0]}[axis]
 return q+[x,y,z,1]
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and available(s['view'],s['asset'],E)and s['ownerMap']==E['counts']['physical']['meshes']==423 and set(s['roots'])==set(ASSETS)and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current source roots and active source model')
 need(type(s['moving'])is bool and s['moving']is(s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(x)for x in s['target']),'finite native source camera, pose and generation')
 if terminal:need(not s['moving']and p==d,'exact terminal lexical and displayed dry pose')
 elif s['moving']:
  m=s['motion'];need(m['action']in DURATION and m['generation']==s['generation']and num(m['start'])and m['duration']==DURATION[m['action']]and source_pose(m['old'],True)==p and source_pose(m['next'],True)==transition(p,m['action']),'actual source animated same one-axis dry transition')
  k=m['action'];need(all(d[j]==p[j]for j in POSE_KEYS if j!=k)and min(p[k],m['next'][k])<=d[k]<=max(p[k],m['next'][k]),'actual displayed one-axis bounded source pose')
 else:need(p==d,'actual current idle displayed source pose')
 parts=s['parts'];base=E['states']['physical']['parts'];need(set(parts)==set(base)=={'base','load','lid','chamber','rails','carrier','seat','wafer','source','shield'} and len({x['uuid']for x in parts.values()})==10 and all(type(x['uuid'])is str and x['uuid'] and x['name'] and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])for x in parts.values()),'actual source same guide, carrier, seat, wafer and cover hierarchy')
 worlds={():I};ids={():s['physical']}
 for k,w in base.items():
  v=parts[k];path=tuple(w['path']);parent=tuple(w['parentPath']);need(v['name']==w['name'] and v['path']==w['path'] and v['parentPath']==w['parentPath'] and parent in ids and v['parent']==ids[parent],'actual independent source same part name/path and native parent '+k)
  pos=list(w['position']);rot=[0,0,0]
  if k=='lid':rot[2]=math.pi/2*d['lid']
  if k=='carrier':pos[0]=-.525+.525*d['transfer']
  if k=='seat':pos[1]=-.005*d['seat']
  M=mat4(worlds[parent],axis_matrix(pos,'z',rot[2]));exact(v['position'],pos,'actual source part local position '+k);exact(v['rotation'],rot,'actual source actual part local rotation '+k);exact(v['matrix'],M,'actual source part world matrix '+k);worlds[path]=M;ids[path]=v['uuid']
 return p
@functools.lru_cache(maxsize=48)
def source_oracle(asset,poseJSON,view):return oracle(['--state'],dict(asset=asset,pose=json.loads(poseJSON),view=view))
def expected(s):return source_oracle(s['asset'],json.dumps(s['pose'],sort_keys=True,separators=(',',':')),s['view'])
def parts_exact(s,ex):
 # All five native group/mesh transforms bound to independently rebuilt
 # actual source constructor with current canonical dry pose.
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','matrix'):exact(a[f],w[f],'native exact independently rebuilt physical '+k+' '+f)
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
def member_shape_exact(a,b,txt):
 # Single complete shared full-line registration; no independently
 # shifted character or foreign glyph is accepted.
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
def member_shape(a,b,txt):
 # Actual browser/pinned rasterizer can differ by a single code-pixel
 # sampling phase on narrow strokes. Shared line registration and native
 # signed ink metrics remain mandatory; member test permits only finite
 # whole-image translation and rejects clipped ink during that move.
 try:return member_shape_exact(a,b,txt)
 except AssertionError as old:
  if len(txt)!=1 or txt.isspace():raise
  for dx,dy in ((1,0),(-1,0),(0,1),(0,-1)):
   z=Image.new('L',a.size);z.paste(a,(dx,dy))
   if sum(bool(x)for x in z.getdata())!=sum(bool(x)for x in a.getdata()):continue
   try:member_shape_exact(z,b,txt);return
   except AssertionError:pass
  raise old
def line_shape(mask,text,size,anchor,advance,inkMetrics,shift):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box;x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l,y-a,x+r,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]))<=5 and abs(R-(x+rb[2]))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST);member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,ch in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),ch)
def baseline_pair(o,size):
 m=o['middleMetrics'];a=o['alphabeticMetrics'];need(m['advance']==a['advance']==o['advance'] and m['inkMetrics']==o['inkMetrics'] and all(num(v)for q in (m,a)for v in [q['advance'],q['alphabeticBaseline'],*q['fontBounds'],*q['inkMetrics']]),'actual same glyph native alphabetic and middle metrics')
 u,v=m['inkMetrics'],a['inkMetrics'];shift=(v[2]-u[2]+u[3]-v[3])/2
 need(near(u[:2],v[:2],.02)and abs((v[2]-u[2])-(u[3]-v[3]))<=.03125 and abs(m['alphabeticBaseline']+shift)<=.03125 and abs(a['alphabeticBaseline'])<=.03125,'actual paired native source baseline shift')
 need(abs(a['fontBounds'][0]-size*1753/2048)<=1 and abs(a['fontBounds'][1]-size*477/2048)<=1,'independent pinned source font signed alphabetic bounds')
 return shift
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] and paint['background'] is w['bg'] is None,'actual source native transparent documentary plaque canvas')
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
  line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low));line_shape(line,txt,size,anchor,o['advance'],o['inkMetrics'],baseline_pair(o,size))
 return sum(not ch.isspace()for txt in w['lines']for ch in txt)
def actual_source_attribute(r,w,k):
 a,b=r[k],w[k]
 if type(b)is dict and 'alternateSha256'in b:
  need(r['name']=='Passive white source cover pull grip' and r['path']==[7,25] and k in ('position','normal') and b['count']==663 and b['itemSize']==3 and b['bytes']==7956 and set(a)=={'count','itemSize','bytes','sha256','base64'},'exact source-scoped dual grip attribute')
  raw=base64.b64decode(a['base64'],validate=True);need(len(raw)==a['bytes']==7956 and SHA(raw)==a['sha256'] and a['sha256'] in (b['sha256'],b['alternateSha256']) and a['count']==663 and a['itemSize']==3,'exact source native grip full dual typed bytes')
 else:exact(a,b,'exact actual source typed '+k+' '+r['name'])
def actual_source_grip_pair(r,w,history):
 # Only the two independently observed complete native position/normal
 # tuples are admitted. Float32 coordinate variation is not a per-field
 # option: one source-constructor output must stay fixed for its retained
 # physical mesh UUID throughout the current document.
 for k in ('position','normal'):actual_source_attribute(r,w,k)
 need(r['path']==w['path']==[7,25] and r['name']==w['name']=='Passive white source cover pull grip' and type(r['uuid'])is str and bool(r['uuid']),'exact one live source dual grip owner')
 actual=tuple(r[k]['sha256']for k in ('position','normal'));pairs=(tuple(w[k]['sha256']for k in ('position','normal')),tuple(w[k]['alternateSha256']for k in ('position','normal')))
 need(pairs==(('ac34c1c77b63d1003398e901c4aaa7a579fa89276d86573315e814d17113c730','df6cc838ad3cba59df6c28b8fdb54b74063f0c67f01953410d8ba4356af7f0a2'),('eb6ea63a93b58a421b059937e1794643c2172484c000f895f976f1d2b7f076b2','d379a92768fc91aeed1d89c6b9c80849e6060d39a0374a45ccb82b621a01873a'))and actual in pairs,'exact complete matched source grip Float32 constructor pair, not mixed profiles')
 key=('physical','grip-pair',tuple(r['path']))
 need(history.setdefault(key,(r['uuid'],actual))==(r['uuid'],actual),'same native retained source grip UUID and complete geometry profile throughout')
 return True
def actual_source_coil_profile(r,w,history):
 # Exact current source coil TubeGeometry: canonical Node and independently
 # reproduced native libm profile differ by precisely two Float32 words.
 # This is whole-byte custody, never a numerical tolerance or a per-word
 # substitution in retained native evidence.
 need(r['path']==w['path']==[6,7]and r['name']==w['name']=='Passive illustrative helical source coil exterior only'and r['owner']==w['owner']=='coil'and type(r['uuid'])is str and bool(r['uuid']),'exact passive source coil owner')
 fixed={'position':'ee5d03f4f18551f89f58ee6e9e133626f73193833d9e093ba0b3e4f87d267bca','uv':'eaa411be387dc605950569fe20e4dac55bb782587a4790b9a46dc0e482357635','index':'fdcd445540c45538bb375a46ce93f63853085792d83cde209cd25b7848508215'}
 for k,h in fixed.items():need(r[k]==w[k] and w[k]['sha256']==h,'exact unchanged source coil '+k)
 a,b=r['normal'],w['normal'];canonical='bb24d2a0772e316fb7a609b6afef0ab4fe7caf716acbf8c44028c4f1b0233dc0';alternate='1b453993873430bbc3d5f88cb1807b73f0d2248cdfcecf186a29740ce58f3e96'
 need(b==dict(count=25103,itemSize=3,bytes=301236,sha256=canonical,alternateSha256=alternate)and a['count']==25103 and a['itemSize']==3 and a['bytes']==301236 and a['sha256'] in (canonical,alternate),'exact one of two whole source-generated coil normal profiles')
 key=('physical','coil-normal-profile',tuple(r['path']));new=key not in history
 if new:
  need(set(a)=={'count','itemSize','bytes','sha256','base64'},'actual first native source coil full normal raw custody');raw=base64.b64decode(a['base64'],validate=True);need(len(raw)==301236 and SHA(raw)==a['sha256'],'exact full native coil normal bytes')
  history[key]=(r['uuid'],a['sha256'])
 else:need(set(a)=={'count','itemSize','bytes','sha256'}and history[key]==(r['uuid'],a['sha256']),'same actual source native coil mesh and full normal profile digest throughout retained geometry')
 return True
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  if s['asset']=='physical' and z['path']==[7,25]:actual_source_grip_pair(r,z,history)
  elif s['asset']=='physical' and z['path']==[6,7]:actual_source_coil_profile(r,z,history)
  else:
   for k in ('position','normal'):actual_source_attribute(r,z,k)
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);wafer=s['parts']['wafer'];wr=bypath[tuple(wafer['path'])];need(wr['uuid']==wafer['uuid'] and wr['parentUUID']==wafer['parent'],'same actual source wafer mesh and native carrier seat parent');wantLabels={tuple(w['path']):w for w in ex['labels']};need(len(g['labels'])==len(wantLabels )==6 and len({tuple(r['path'])for r in g['labels']})==6,'complete exact six source native labels')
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
FLOW_ROWS=[('','DIV','icp-toolbar'),('icp-doc-views','DIV','icp-toolbar')]
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='icp-doc-section'and f['owner']['id']=='icp-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True
def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Oxford PlasmaLab 100 ICP' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
 if l['viewport'][0]<=480:need(h['overflowWrap']=='anywhere'and h['minWidth']=='0px','actual exact source route title narrow wrap')
 return True
def command_caption(k,v):
 return {'lid':('Open dry cover','Close dry cover'),'transfer':('Move dry carrier','Return dry carrier'),'seat':('Seat dry witness','Raise dry witness'),'cut':('Sectional inspection','Restore exterior')}[k][v]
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.01 and f==20 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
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
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.01 and c['far']==20 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
  if d.get('id')=='icp-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'icp-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='icp-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='icp-doc-root','actual exact built source scope label and direct source ancestry')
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
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='icp-doc-label'and l['parent']=='icp-doc-frame'and l['current']is True and l['checked'] is True,'exact current native source floating label owner and unchanged checked control')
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
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'icp-doc'in a['className'].split()and o['id']=='icp-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow,E);heading_check(l)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='icp-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'lid':p['transfer']==p['seat']==0,'transfer':p['lid']==p['seat']==0,'seat':p['transfer']==1,'cut':True}
 for k in valid:
  b=buttons[k];need(b['id']=='icp-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual current source dry control readiness '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled'] is (unavailable or not available(v['view'],s['asset'],E))for v in vv),'actual exact source native view controls')
 need(buttons['reset']['id']=='icp-doc-reset'and buttons['reset']['tag']=='BUTTON'and buttons['reset']['current'] is True and buttons['reset']['disabled'] is unavailable and all(buttons[k]['text']==command_caption(k,p[k])for k in POSE_KEYS),'actual exact source physical dry control captions')
 if unavailable:
  need(hidden_label(l['label'],scope)and buttons['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable actual native source clears floating label and holds truthful status')
 else:
  title={'physical':'Photo-informed dry PlasmaLab family reconstruction','direct':'Exact original metric ICP reference','history':'Exact historical Crystal Palace reference'}[s['asset']];want=title+' · '+('Cover '+('open'if p['lid'] else'closed')+' · carrier '+('at chamber'if p['transfer'] else'at load-lock')+' · witness '+('seated'if p['seat'] else'on fork')+' · '+('sectional display'if p['cut'] else'exterior display')+'. Unpowered documentary model. No process operation.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(buttons['status']==want,'actual current source caption no real machine/process claim');label_check(q,E,N,sites,origin,scope)
 if s['selected'] is None:need(buttons['part']=='Select a visible component.','actual current source no selection caption')
 else:
  a=s['anchor'];ex=expected(s);r=next(v for v in ex['geometry']if v['path']==a['path']);desc=E['descriptions'].get(r['owner'],'Immutable reference mesh, not a manufacturer measurement.')
  need(buttons['part']==s['selected']+' · '+desc,'actual exact source selected documentary component caption')
 return True
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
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
def transition(p,k):
 z=dict(source_pose(p,True));need(k in POSE_KEYS and (k!='lid'or p['transfer']==p['seat']==0)and (k!='transfer'or p['lid']==p['seat']==0)and (k!='seat'or p['transfer']==1),'admitted exact documentary source dry control')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='icp-doc-'+k and early['tag']=='BUTTON'and early['view'] is None,'actual exact source native named dry command button trigger')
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
def cut_check(a,z,N,early):
 p=a['source']['pose'];q=transition(p,'cut');rows=interval(N,a,z,'events');same=[e for e in rows if e['token']==early['token']];need(len(same)==2 and same[0]==early and same[1]['stage']=='bubble' and early['phase']==1 and same[1]['phase']==3 and early['trusted'] is same[1]['trusted'] is early['targetCurrent'] is same[1]['targetCurrent'] is True and early['type']=='click' and early['id']=='icp-doc-cut' and early['tag']=='BUTTON','actual trusted source single sectional button')
 b=same[1];old=a['source'];new=z['source'];A=a['camera'];Z=z['camera']
 need(early['source']==old and b['source']==new and new['pose']==new['displayPose']==q and old['serial']+1==new['serial'] and all(v['moving'] is False and v['motion'] is None for v in (old,new)),'actual instantaneous sectional source visibility commit, no fictitious motion')
 need(all(old[k]==new[k]for k in old if k not in ('pose','displayPose','serial','lastFrame')) and all(A[k]==Z[k]for k in ('matrix','projection','backing','scene','camera','context','pixelRatio')),'actual same source physical objects and view/camera through cut')
 fs=interval(N,a,z,'frames');need(1<=len(fs)<=2 and a['ordinal']<early['ordinal']<fs[0]['ordinal'] and fs[-1]['afterOrdinal']<b['ordinal']<z['ordinal'],'actual current cut frame(s) complete inside exact native source button dispatch')
 if len(fs)==2:
  f=fs[0];need(f['source']==old and old['lastFrame'] is not None,'optional one native currentFrame old-pose prerequisite redraw only')
  oldRect=A['rect'];r=f['rect'];lf=old['lastFrame']
  need([r[k]for k in ('width','height')]==[oldRect[k]for k in ('width','height')]and [r['x'],r['y']]!=[oldRect['x'],oldRect['y']]and all(near(r[k]+f['scroll'][i],oldRect[k]+A['scroll'][i],1e-8)for i,k in enumerate(('x','y'))) and lf==dict(x=oldRect['x'],y=oldRect['y'],width=oldRect['width'],height=oldRect['height'],ratio=A['pixelRatio'],w=A['backing'][0],h=A['backing'][1]),'exact old native viewport lease stale only by genuine current document scroll translation')
  need(f['afterOrdinal']<fs[-1]['ordinal'] and f['rect']==fs[-1]['rect'] and f['scroll']==fs[-1]['scroll'],'old source prerequisite redraw completed before new target cut render on same current canvas')
 f=fs[-1];r=f['rect'];need(f['source']==dict(new,lastFrame=None) and f['source']['parts']==old['parts'] and f['rect']==Z['rect'] and f['scroll']==Z['scroll'] and new['lastFrame']==dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=f['pixelRatio'],w=f['backingAfter'][0],h=f['backingAfter'][1]),'actual current independently retained target source cut render and committed viewport')
 for f in fs:
  need(f['cameraMatrix']==A['matrix']==Z['matrix'] and f['projection']==A['projection']==Z['projection'] and f['backing']==f['backingAfter']==A['backing']==Z['backing'] and f['scene']==A['scene'] and f['camera']==A['camera'] and f['context']==A['context'] and f['pixelRatio']==A['pixelRatio'] and f['currentCanvas'] is True and not f['nativeLost'] and not f['nativeLostAfter'],'actual physical current cut frame same source renderer/camera/backing, no context or source pose ambiguity')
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
 relevant=[e for e in rows if e['id']=='icp-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='icp-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 elif k=='button':
  early=single_click(rows,'icp-doc-'+a['control']);cut_check(x,z,N,early) if a['control']=='cut' else motion_check(a['control'],x,z,N,early)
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


def matte_rgb(theme):return (232,223,206) if theme=='light' else (48,47,45) # exact shared viewer-theme override, station frame retains its raw #252624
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
  with Image.open(io.BytesIO(b))as im:need(im.size==(e['width'],e['height']) in ((660,150),(500,104)) and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact historical source fully opaque original map dimensions and alpha');rank=sorted(im.convert('RGB').getcolors(1<<24),reverse=True)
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
  return (k in MAP_MEMBERS and MAP_MEMBERS[k] in (('mesh_17',660,150,'f772d079fb9093d2046a6b0082f6e0ce9a147824527299c910a379ee23b579d4'),('mesh_18',500,104,'1bf92abde5703909e0da98d0a520dcd4247f86c73113c50e729bc86498c8dd1c')) and row['name']==MAP_MEMBERS[k][0] and m['transparent'] is True and m['opacity']==1 and m['depthWrite'] is False and m['map']==dict(width=MAP_MEMBERS[k][1],height=MAP_MEMBERS[k][2],flipY=False)and m['color']=='ffffff' and m['metalness'] is m['roughness'] is None)
 return bool(row['material'])and all(one(m)for m in row['material'])
def material_color(pixel,row,matte):
 # Source-owned opaque geometry and true native RGB distinction are the
 # screenshot scope here, not a calibrated shader or colorimeter. Pale
 # surfaces legitimately close to backdrop remain distinct at integer RGB,
 # and dark desaturated material can become near-neutral under warm lights.
 if pixel==matte or not opaque_row(row):return False
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 for m in row['material']:
  col=m['color']
  if m['map']:
   k=('history',*row['path']);need(k in MAP_MEMBERS and MAP_MEMBERS[k][:3]==(row['name'],m['map']['width'],m['map']['height']) and m['map']['flipY'] is False and col=='ffffff' and m['metalness']is m['roughness']is None,'exact original history texture owner palette')
   if map_pixel(k,pixel):return True
   continue
  if not col or max(pixel)<opaque_minimum(col,m['metalness']):continue
  base=rgb('#'+col);sh,ss,sv=colorsys.rgb_to_hsv(*(x/255 for x in base))
  if max(base)<=90 and max(pixel)<=100:return True
  if ss<.24 and s<.36:return True
  if s<=.09 or min(abs(h-sh),1-abs(h-sh))<.18:return True
 return False
def strong_source_color(pixel,row,matte):
 return distance(pixel,matte)>=9 and material_color(pixel,row,matte)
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
 eligible=0;pixels=0;crossPixels=0;strongBridges=0;verified=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['surface']and rays[i]['hit']['path']==rays[i]['surface']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[p==matte for p in colors]
  cross=[im.getpixel(p)for p,i in side if rays[i]['hit']and rays[i]['surface']and rays[i]['hit']['path']==rays[i]['surface']['path']==row['path']];crossPixels+=len(cross)
  # Count only independently ray-registered, actual dense native same-source
  # bridges. All tested opaque source paths stay in the denominator. This
  # is distributed model visibility evidence, not exact per-face lighting.
  ok=not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte)for p in colors)>=math.ceil(.85*len(colors)) and len(cross)>=2 and sum(material_color(p,row,matte)for p in cross)>=math.ceil(.85*len(cross)) and sum(p==matte for p in cross)<=math.floor(.10*len(cross))
  if ok:
   verified+=1
   if sum(strong_source_color(p,row,matte)for p in colors)>=math.ceil(.60*len(colors)):strongBridges+=1
 need(eligible>=1 and verified>=max(1,math.ceil(.70*eligible)) and strongBridges>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous dense source silhouette and cross-section across distributed source geometry')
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
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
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
    if all(strong_source_color(v,z,matte)for v in colors)and sum(strong_source_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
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
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-load light-physical-coil light-physical-transfer light-physical-seated light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-seated'.split()
def image_check(i,x,z,g,root,viewport):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g);counts['glyphs']=label_raster(im,x)
 name=i['name'];need(x['source']['asset']==('direct'if name=='light-original-direct'else'history'if name=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 views={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-load':'load','light-physical-coil':'coil','light-physical-transfer':'chamber','light-physical-seated':'chamber','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-seated':'chamber'}
 need(x['source']['view']==views[name],'exact current named source screenshot view')
 p=dict(ZERO);p['lid']=int(name=='light-physical-load');p['cut']=int(name in ('light-physical-coil','light-physical-transfer','light-physical-seated','dark-physical-seated'));p['transfer']=int(name in ('light-physical-transfer','light-physical-seated','dark-physical-seated'));p['seat']=int(name in ('light-physical-seated','dark-physical-seated'))
 need(x['source']['pose']==p,'exact named source dry screenshot posture')
 if name in ('light-physical-controls','light-physical-load','light-physical-coil','light-physical-seated','dark-physical-controls'):need(counts['glyphs']>0,'actual selected passive owner native floating label')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
OLD_RUN=53179426970;OLD_HEAD='50dd1642c05102836187fd4fe80c568f733c5d42';OLD_BRANCH='equipment/qa-04-02-icp-physical-first-bd93c5';OLD_QA_TREE='c856858ec3596cfbb98fb1cf65df65a58a1e0421'
OLD_EXPECTED=json.loads("{\"run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"event\":\"push\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_attempt\":1,\"workflow_id\":476986488,\"run_number\":1},\"jobs\":[{\"id\":164679495605,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved Oxford PlasmaLab 100 ICP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164679495608,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved Oxford PlasmaLab 100 ICP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164679495590,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved Oxford PlasmaLab 100 ICP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164679495398,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved Oxford PlasmaLab 100 ICP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":23,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":24,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164681589555,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved Oxford PlasmaLab 100 ICP source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18418280311,\"name\":\"icp-physical-desktop\",\"size_in_bytes\":5939502,\"digest\":\"sha256:88d2c0bc4a3d94093b8162705f973b1a1e25c93c40b4023fd7b7b7ff12692ade\",\"workflow_run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\"}},{\"id\":18417806772,\"name\":\"icp-physical-narrow_320\",\"size_in_bytes\":4387374,\"digest\":\"sha256:57fccb6f5090dd281eaf2c94bd8562675040e17d0784dde88d9d378566d5961b\",\"workflow_run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\"}},{\"id\":18417713320,\"name\":\"icp-physical-narrow_390\",\"size_in_bytes\":4551158,\"digest\":\"sha256:b64efcf9c0fb83f5891a260d0f0d2c0d8e66e4448d795aad56e4963379b1da36\",\"workflow_run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\"}},{\"id\":18417347892,\"name\":\"icp-physical-narrow_768\",\"size_in_bytes\":5163642,\"digest\":\"sha256:3be072d915a0433ee8580269ffa063cd2fe5562d94ad61dc829b355fc6bfdb34\",\"workflow_run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\"}},{\"id\":18417752406,\"name\":\"icp-physical-strict-union\",\"size_in_bytes\":1239784,\"digest\":\"sha256:d89cce8d068b4a7a30c2fb81e2116277293a1447e9a42c34a78f747bf4373562\",\"workflow_run\":{\"id\":53179426970,\"head_sha\":\"50dd1642c05102836187fd4fe80c568f733c5d42\",\"head_branch\":\"equipment/qa-04-02-icp-physical-first-bd93c5\"}}]}")
OLD_COUNTS={'desktop':(108,44,42,21,107,941),'narrow_320':(93,42,35,26,227,1104),'narrow_390':(93,42,35,24,218,1084),'narrow_768':(93,42,35,19,173,989)}
def prior_values(run,jobs,arts):
 rk=('id','head_sha','head_branch','event','status','conclusion','run_attempt','workflow_id','run_number')
 jk=('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')
 sk=('number','name','status','conclusion');ak=('id','name','size_in_bytes','digest')
 need(jobs['total_count']==len(jobs['jobs'])==5 and arts['total_count']==len(arts['artifacts'])==5,'exact five prior official jobs and artifacts')
 return {'run':{k:run[k]for k in rk},'jobs':sorted([{**{k:j[k]for k in jk},'steps':[{k:s[k]for k in sk}for s in j['steps']]}for j in jobs['jobs']],key=lambda q:q['name']),'artifacts':sorted([{**{k:a[k]for k in ak},'workflow_run':{k:a['workflow_run'][k]for k in ('id','head_sha','head_branch')}}for a in arts['artifacts']],key=lambda q:q['name'])}
def prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==OLD_EXPECTED,'exact immutable first official four capture GREEN and strict RED with original artifact roster')
 return dict(run=OLD_RUN,head=OLD_HEAD,branch=OLD_BRANCH,conclusion='failure',captureConclusion='success',strictConclusion='failure',receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def prior_zip(root,common):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in OLD_EXPECTED['artifacts']},'exact five original official first native raw ZIPs')
 for a in OLD_EXPECTED['artifacts']:
  name=a['name'];raw=(root/(name+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact immutable first official original raw artifact bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=name=='icp-physical-strict-union'
   need(len(names)==len(set(names))==(61 if strict else 88)and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact old official full ZIP member roster and CRC')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   l=get('lineage.json');exact_lineage(l,OLD_HEAD);need(l['qaTree']==OLD_QA_TREE,'exact first original frozen QA tree and unchanged approved source')
   for f in ('source-pins.json','sites.json','compiled-manifest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact first old and independently rebuilt current unchanged source bytes '+f)
   old_oracle=z.read('oracle.json');need(old_oracle==z.read('oracle22.json') and SHA(old_oracle)=='3911d51f2763dfcbd7fde3404e4d6d671bf6219402effb6f47dab34ebb9e4a9b','exact historical independently frozen dual oracle bytes')
   current=read(common/'oracle.json');row=[r for r in current['states']['physical']['geometry']if r['path']==[6,7]];need(len(row)==1 and row[0]['normal'].pop('alternateSha256',None)=='1b453993873430bbc3d5f88cb1807b73f0d2248cdfcecf186a29740ce58f3e96','exact only new source-specific independent coil normal variant metadata');need(current==get('oracle.json'),'unchanged full old/current source geometry oracle apart from explicit coil metadata')
   for q in get('compiled-manifest.json')['files']:
    f='raw/'+q['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes(),'exact first old and fresh current source compiled body '+f)
   for f in ('source22.tap','source24.tap'):
    s=z.read(f).decode();need(re.search(r'^# tests 21$',s,re.M)and re.search(r'^# pass 21$',s,re.M)and re.search(r'^# fail 0$',s,re.M),'exact old direct approved source regression')
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':42}and get('browser-selftest.json')=={'positive':2,'negative':9}and get('union-selftest.json')=={'positive':39,'negative':52},'exact old modeled prerequisite receipts, never reclassified current')
   if strict:
    need(z.read('union.json')==b'','immutable official first strict aggregate RED, empty result')
    j=get('jobs.json');rows=j['jobs'];old={q['name']:q for q in OLD_EXPECTED['jobs']};need(j['total_count']==len(rows)==5 and {q['name']for q in rows}==set(old),'exact first strict retained preterminal official job roster')
    for q in rows:
     e=old[q['name']];need(q['id']==e['id']and q['head_sha']==OLD_HEAD and q['head_branch']==OLD_BRANCH and q['run_id']==OLD_RUN and q['run_attempt']==1,'exact first strict historical official native job identity')
     need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','success'),'exact first four native capture GREEN and strict preterminal result in retained original')
    for f in names:
     if f.startswith('published/')and not f.endswith('/'):need(z.read(f)==(common/f).read_bytes(),'exact old source and fresh current standard production response body '+f)
    continue
   inv=get('artifact-inventory.json');files=inv['files'];actual={q.filename for q in z.infolist()if not q.is_dir()and q.filename!='artifact-inventory.json'};r=get('runner.json');case=name.removeprefix('icp-physical-')
   need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(OLD_RUN)and r['GITHUB_SHA']==OLD_HEAD and r['GITHUB_REF']=='refs/heads/'+OLD_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1'and r['QA_CASE']==case,'exact first original native capture runner and complete inventory')
   for f,v in files.items():
    b=z.read(f);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact old native capture member '+f)
   need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD_HEAD,ref='refs/heads/'+OLD_BRANCH),'exact retained first isolated branch native push event')
   st=get('status.json');c=get('capture.json');N=c['native'];sn,geo,act,measure,frames,end=OLD_COUNTS[case]
   need(st==dict(case=case,revision=OLD_HEAD,error=None,pageerrors=[])and c['revision']==OLD_HEAD and c['case']==case,'exact immutable first actual capture GREEN with zero page errors')
   need((len(c['snapshots']),len(c['geometry']),len(c['actions']),len(c['images']),len(N['measurements']),len(N['frames']))==(sn,geo,act,11,measure,frames)and c['snapshots'][-1]['name']=='terminal:before'and c['snapshots'][-1]['ordinal']==end and N['ordinal']==end+1,'exact historical native actual completed source roster, never substitute for current')
   need(len(N['arms'])==len(N['hits'])==9 and len(N['paints'])==6 and len(N['digests'])==3 and len(N['blobs'])==2 and N['writes']==[] and len(N['themeWrites'])==1 and len(c['transport']['requests'])==len(c['transport']['bodies'])==31,'exact original actual prior native source transport and paint custody')
 return True
def prior_history(root,common):
 v=prior_metadata(root);need(v==read(common/'prior-first-verified.json'),'exact independent immutable first prior official metadata')
 prior_zip(root,common);return v


def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 21$',s,re.M)and re.search(r'^# pass 21$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 21 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-04-02-icp-physical-native.yml']+['scripts/equipment-models/04-02-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(prior_metadata(root/'prior-first')==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json'),'exact independently repeated immutable first official strict RED metadata');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==68,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(q,F,ctx):
 need(type(q['executionContext'])is int and q['executionContext']==ctx and q['frame']==F['id']and q['loader']==F['loaderId']and q['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
def shared_matte_scope(dist):
 css=(dist/'styles/viewer-theme.css').read_text();js=(dist/'scripts/viewer-theme.js').read_text()
 need(re.search(r':root\s*\{\s*--viewer-bg:\s*#e8dfce;',css)and re.search(r'html\[data-theme="dark"\]\s*\{\s*--viewer-bg:\s*#302f2d;',css)and 'canvas.hasAttribute(\'data-bts-preserve-backdrop\')'in js and 'scene.background = tint;'in js and 'scene.background = matte;'in js,'exact deployed shared source theme wrapper and palette, separately restored station background')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.icp.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 shared_matte_scope(dist);map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-controls':('control','Red passive stop mushroom solid passive cap',None),'native-lid-open':('load','Actual curved load-lock cover pull grip','lid'),'passive-load-wafer':('wafer','Inert nominal 100 mm specimen disc',None),'passive-coil':('coil','Passive illustrative helical source coil exterior only',None),'native-transfer':('carrier','Persistent guide bearing body 67','transfer'),'native-seat':('carrier','Central rigid fork stem and guided seat','seat'),'passive-seated-wafer':('wafer','Inert nominal 100 mm specimen disc',None),'native-return-carrier':('carrier','Persistent guide bearing body 67','transfer'),'dark-passive-controls':('control','Red passive stop mushroom solid passive cap',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact native source passive/action ray owners')
 buttons=[('return-lid','lid'),('section-open','cut'),('return-seat','seat'),('section-close','cut'),('dark-section-open','cut'),('dark-transfer','transfer'),('dark-seat','seat'),('dark-return-seat','seat'),('dark-return-carrier','transfer'),('dark-section-close','cut')]
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==buttons and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current source dry buttons and original asset roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','raySetups','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in q.get('revocations',[]):timeline.append((r['ordinal'],r['time']))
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
 plan='light-overview passive-controls-view passive-controls native-lid-open-view native-lid-open passive-load-wafer return-lid section-open passive-coil-view passive-coil native-transfer-view native-transfer light-transfer-chamber native-seat passive-seated-wafer return-seat native-return-carrier section-close'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-section-open dark-transfer dark-seat dark-chamber dark-return-seat dark-return-carrier dark-section-close terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='icp-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 need(usedG==set(G)and len(paintIDs)==6 and len({v[0]for v in paintIDs.values()})==6 and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==6 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']}and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)
SELFTEST_RECEIPT={'positive':45,'negative':71}
def selftest():
 global oracle
 import copy
 pos=neg=0
 def yes(f):
  nonlocal pos
  need(f() is not False,'modeled exact source positive');pos+=1
 def no(f):
  nonlocal neg
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError,StopIteration):neg+=1;return
  raise AssertionError('modeled exact source adversary accepted')
 E=oracle([]);p=dict(ZERO);a=transition(p,'lid');b=transition(p,'transfer');c=transition(b,'seat');s=transition(p,'cut')
 yes(lambda:E['counts']=={'physical':{'meshes':423,'triangles':147332},'direct':{'meshes':391,'triangles':17692},'history':{'meshes':168,'triangles':12892}})
 yes(lambda:len(E['states']['physical']['labels'])==6 and len(E['source']['embedded'])==2 and E['source']['directBuffer']['bytes']==88296 and E['source']['directBuffer']['sha256']==DIRECT_BUFFER_SHA)
 for old,k,new in ((p,'lid',a),(a,'lid',p),(p,'transfer',b),(b,'seat',c),(c,'seat',b),(b,'transfer',p),(p,'cut',s),(s,'cut',p)):yes(lambda old=old,k=k,new=new:transition(old,k)==new)
 for old,k in [(a,'transfer'),(a,'seat'),(b,'lid'),(c,'transfer'),(c,'lid'),(p,'seat'),(p,'foreign')]:no(lambda old=old,k=k:transition(old,k))
 for bad in (dict(p,lid=True),dict(p,lid=-.1),dict(p,cut=.5),dict(p,seat=1),dict(p,lid=1,transfer=1),dict(p,seat=.4,transfer=.5),dict(p,foreign=0),dict(p,transfer=float('nan'))):no(lambda bad=bad:source_pose(bad))
 def state(q,d=None,m=None):
  d=q if d is None else d;ex=oracle(['--motion'],dict(asset='physical',pose=d,view='overview'));roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS};parts={}
  for k,v in ex['parts'].items():
   parent=next((name for name,w in ex['parts'].items()if w['path']==v['parentPath']),None);parts[k]=dict(v,uuid='part-'+k,parent='part-'+parent if parent else'root-physical')
  return dict(asset='physical',view='overview',pose=q,displayPose=d,moving=m is not None,motion=m,roots=roots,active='root-physical',physical='root-physical',ownerMap=423,serial=1,generation=0,target=E['views']['overview']['target'],parts=parts)
 for q in [p,a,b,c,s,dict(a,cut=1),dict(b,cut=1),dict(c,cut=1)]:
  x=state(q);yes(lambda x=x:source_state(x,E)==x['pose'])
 x=state(c)
 for k,f,v in [('wafer','parent','part-load'),('carrier','path',[8]),('lid','position',[0,0,0]),('seat','uuid','part-wafer'),('wafer','matrix',[0]*16),('source','name','foreign'),('shield','parentPath',[5])]:
  z=copy.deepcopy(x);z['parts'][k][f]=v;no(lambda z=z:source_state(z,E))
 for k,old,new,mid in [('lid',p,a,dict(p,lid=.45)),('transfer',p,b,dict(p,transfer=.5)),('seat',b,c,dict(b,seat=.6))]:
  m=dict(old=old,next=new,action=k,start=1,generation=0,duration=DURATION[k]);z=state(old,mid,m);yes(lambda z=z:source_state(z,E,False)==z['pose']);bad=copy.deepcopy(z);bad['motion']['duration']+=1;no(lambda bad=bad:source_state(bad,E,False))
 grip=oracle(['--grip']);w=next(v for v in E['states']['physical']['geometry']if v['path']==[7,25]);row=dict(w,**grip)
 for k in ('position','normal'):
  yes(lambda k=k:actual_source_attribute(row,w,k));bad=copy.deepcopy(row);bad[k]['sha256']='0'*64;no(lambda bad=bad,k=k:actual_source_attribute(bad,w,k));bad=copy.deepcopy(row);bad[k]['base64']='AAAA';no(lambda bad=bad,k=k:actual_source_attribute(bad,w,k));bad=copy.deepcopy(row);bad['path']=[7,26];no(lambda bad=bad,k=k:actual_source_attribute(bad,w,k))
 # Reconstruct the exact second full raw source profile from only its
 # independently observed 11 + 15 native Float32 words. This is a finite
 # model fixture, not a general numerical allowance or reconstructed native
 # capture. Both resulting complete digests must be exact oracle values.
 changes={"position":[[975,625843110,623077753],[978,625656198,623261328],[981,625145545,623762866],[987,623750414,625133093],[990,623239761,625634631],[993,623052849,625818206],[996,623239761,625634631],[999,623750414,625133093],[1005,625145545,623762866],[1008,625656198,623261328],[1011,625843110,623077753]],"normal":[[975,665210880,2812499968],[978,663750630,2811065784],[981,656822272,2804111360],[984,213349387,2360618423],[987,2804305920,656627712],[990,2811234278,663582136],[993,2812694528,665016320],[996,2811234278,663582136],[999,2804305920,656627712],[1002,2374604552,226959945],[1005,656822272,2804111360],[1008,663750630,2811065784],[1011,665210880,2812499968],[1959,2895580124,2893336184],[1977,748096756,745853097]]}
 canonical=tuple(grip[k]['sha256']for k in ('position','normal'))==tuple(w[k]['sha256']for k in ('position','normal'))
 need(canonical or tuple(grip[k]['sha256']for k in ('position','normal'))==tuple(w[k]['alternateSha256']for k in ('position','normal')),'exact current modeled source pair')
 alt=copy.deepcopy(grip)
 for k,rows in changes.items():
  raw=bytearray(base64.b64decode(grip[k]['base64'],validate=True))
  for i,v22,v24 in rows:
   actual=struct.unpack_from('<I',raw,4*i)[0];need(actual==(v24 if canonical else v22),'exact original finite source raw fixture word')
   struct.pack_into('<I',raw,4*i,v22 if canonical else v24)
  alt[k]['base64']=base64.b64encode(raw).decode();alt[k]['sha256']=SHA(raw)
  need(alt[k]['sha256']==w[k]['alternateSha256'if canonical else'sha256'],'exact whole second source dual profile')
 A=dict(w,uuid='same-native-grip',**grip);B=dict(w,uuid='same-native-grip',**alt)
 retained={}
 yes(lambda:actual_source_grip_pair(A,w,retained));yes(lambda:actual_source_grip_pair(B,w,{}));yes(lambda:actual_source_grip_pair(A,w,retained))
 for bad in (dict(A,normal=B['normal']),dict(A,position=B['position'])):no(lambda bad=bad:actual_source_grip_pair(bad,w,{}))
 no(lambda:actual_source_grip_pair(B,w,retained))
 # Complete independently regenerated source coil normal profiles, not an
 # arbitrary tolerance. Both legal full raw profiles and stable repeats
 # must pass. Native later rows must retain the first source digest.
 coil=oracle(['--coil']);wcoil=next(v for v in E['states']['physical']['geometry']if v['path']==[6,7]);A=dict(wcoil,uuid='same-native-coil',normal=coil['canonical']);B=dict(wcoil,uuid='same-native-coil',normal=coil['alternate'])
 ha={};hb={};yes(lambda:actual_source_coil_profile(A,wcoil,ha));yes(lambda:actual_source_coil_profile(B,wcoil,hb))
 digest=lambda row:dict(row,normal={k:v for k,v in row['normal'].items()if k!='base64'})
 yes(lambda:actual_source_coil_profile(digest(A),wcoil,ha));yes(lambda:actual_source_coil_profile(digest(B),wcoil,hb))
 no(lambda:actual_source_coil_profile(digest(B),wcoil,ha));no(lambda:actual_source_coil_profile(digest(A),wcoil,hb));no(lambda:actual_source_coil_profile(digest(A),wcoil,{}))
 for k,v in [('uuid','foreign'),('name','foreign'),('path',[6,8])]:
  bad=dict(digest(A),**{k:v});no(lambda bad=bad:actual_source_coil_profile(bad,wcoil,ha))
 for k in ('position','uv','index'):
  bad=copy.deepcopy(A);bad[k]['sha256']='0'*64;no(lambda bad=bad:actual_source_coil_profile(bad,wcoil,{}))
 bad=copy.deepcopy(A);bad['normal']['base64']='AAAA';no(lambda:actual_source_coil_profile(bad,wcoil,{}))
 bad=copy.deepcopy(A);bad['normal']['sha256']='0'*64;no(lambda:actual_source_coil_profile(bad,wcoil,{}))
 no(lambda:actual_source_coil_profile(A,wcoil,ha))
 # Native source camera independently reconstructed and no arbitrary shear/zoom/foreign target.
 z=state(p);r={'x':25,'y':100,'width':255,'height':458,'right':280,'bottom':558};cam=oracle(['--camera','overview',255,458,'physical']);cam.update(asset='physical',target=z['target'],rect=r)
 yes(lambda:camera_rigid(cam,z,E))
 for k,v in [('matrix',[0]*16),('projection',[0]*16),('inverse',[0]*16),('near',.02),('zoom',0),('target',[1,1,1])]:
  bad=copy.deepcopy(cam);bad[k]=v;no(lambda bad=bad:camera_rigid(bad,z,E))
 # Cut is synchronous but currentFrame may legitimately redraw the exact
 # old pose once after a trusted click auto-scroll. No other old-prefix
 # source transition, camera shift or stale bubble is admitted.
 def cut_fixture(prefix):
  xsource=state(p);zsource=state(s);zsource['serial']=xsource['serial']+1
  for q in (xsource,zsource):q['selected']=None;q['anchor']=None
  basecam=dict(cam,scene='scene',camera='camera',context=1,backing=[255,458],pixelRatio=1,scroll=[0,0]);endcam=copy.deepcopy(basecam)
  if prefix:endcam['scroll']=[0,20];endcam['rect']=dict(basecam['rect'],y=80,bottom=538)
  def lf(c):
   r=c['rect'];return dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1])
  xsource['lastFrame']=lf(basecam);zsource['lastFrame']=lf(endcam)
  x=dict(ordinal=10,source=xsource,camera=basecam);z=dict(ordinal=20,source=zsource,camera=endcam)
  def event(stage,ordinal,src):return dict(token=1,type='click',id='icp-doc-cut',tag='BUTTON',phase=1 if stage=='early'else 3,stage=stage,ordinal=ordinal,trusted=True,targetCurrent=True,source=src)
  e=event('early',12,xsource);b=event('bubble',18,zsource)
  def fr(ordinal,src):return dict(ordinal=ordinal,afterOrdinal=ordinal+1,source=src,rect=endcam['rect'],scroll=endcam['scroll'],cameraMatrix=endcam['matrix'],projection=endcam['projection'],backing=endcam['backing'],backingAfter=endcam['backing'],scene='scene',camera='camera',context=1,pixelRatio=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False)
  N=dict(events=[e,b],frames=([fr(13,xsource)]if prefix else[])+[fr(15,dict(zsource,lastFrame=None))])
  return x,z,N,e
 for prefix in (False,True):
  x,z,N,e=cut_fixture(prefix);yes(lambda x=x,z=z,N=N,e=e:cut_check(x,z,N,e))
 for mutation in ('old-serial','foreign-scroll','new-stale-lease','new-old-pose','multiple-old','bubble-before-target','camera-move'):
  x,z,N,e=copy.deepcopy(cut_fixture(True));f,g=N['frames']
  if mutation=='old-serial':f['source']=dict(f['source'],serial=2)
  if mutation=='foreign-scroll':f['scroll']=[0,21]
  if mutation=='new-stale-lease':g['source']=dict(g['source'],lastFrame=x['source']['lastFrame'])
  if mutation=='new-old-pose':g['source']=dict(g['source'],pose=p)
  if mutation=='multiple-old':N['frames'].insert(1,dict(f))
  if mutation=='bubble-before-target':N['events'][1]['ordinal']=14
  if mutation=='camera-move':g['cameraMatrix']=I
  no(lambda x=x,z=z,N=N,e=e:cut_check(x,z,N,e))
 h='<article id="icp-doc-root"><section><div id="icp-doc-frame"><div id="icp-doc-label" hidden data-astro-cid-abcd1234></div></div></section></article>';scope={'astroCidAbcd1234':''};yes(lambda:source_label_scope(h)==scope)
 for bad in [h.replace(' hidden',''),h.replace('data-astro-cid-abcd1234','data-extra'),h.replace('icp-doc-frame','foreign'),h.replace('icp-doc-label','foreign')]:no(lambda bad=bad:source_label_scope(bad))
 yes(lambda:exact_label_family('"Twentieth Century", sans-serif'))
 for bad in ['Arial, "Twentieth Century"','Arial','"Twentieth Century", serif','Twentieth Century']:no(lambda bad=bad:exact_label_family(bad))
 yes(lambda:matte_rgb('dark')==(48,47,45)and matte_rgb('light')==(232,223,206))
 map_palettes(E);yes(lambda:len(MAP_MEMBERS)==2 and set(MAP_MEMBERS)=={('history',166),('history',167)})
 for k in ('physical','direct','history'):
  rr=E['states'][k]['geometry'][0];yes(lambda rr=rr:opaque_row(rr))
 # Shared source native output shape, not an exact colorimeter: true matte
 # is never opaque foreground; low black and pale distinct pixels retain
 # actual bounded source material support without a sparse dot waiver.
 rr=next(v for v in E['states']['physical']['geometry']if v['material'][0]['color']=='d8d8ce');yes(lambda:not material_color(matte_rgb('light'),rr,matte_rgb('light')))
 yes(lambda:material_color((225,218,202),rr,matte_rgb('light')))
 yes(lambda:not strong_source_color((225,218,202),rr,matte_rgb('light')))
 # Scope exact native glyph reference and reject shifted/wrong geometry.
 advance,ref,rb,_=font_label_ref('OXFORD',48,'alphabetic');yes(lambda:member_shape(ref,ref,'OXFORD')is None)
 blank=Image.new('L',ref.size);no(lambda:member_shape(blank,ref,'OXFORD'))
 # Modeled source-owned dense bridge proof independently rejects sparse
 # click markers, erased bridge, and foreign colors. The mock only defines
 # ray geometry here; actual browser aggregation always uses real oracle.
 row=next(v for v in E['states']['physical']['geometry']if v['material'][0]['color']=='252a2b'and opaque_row(v))
 oldOracle=oracle;stable={(1,1):((10,10),row),(2,1):((30,10),row),(1,2):((10,30),row)};r=dict(x=0,y=0,width=64,height=64,right=64,bottom=64);m=matte_rgb('light')
 def fake(args,v):
  need(args==['--rays'],'modeled source bridge oracle only')
  return [dict(hit={'path':row['path']},surface={'path':row['path']})for q in v['points']]
 oracle=fake
 try:
  good=Image.new('RGB',(64,64),m);pen=ImageDraw.Draw(good);pen.line([(10,10),(30,10)],fill=(32,35,34),width=3);pen.line([(10,10),(10,30)],fill=(32,35,34),width=3)
  source=dict(asset='physical',pose=p,view='overview')
  yes(lambda:source_bridge_proof(good,stable,source,cam,r,None,m)[0]==2)
  for bad in (Image.new('RGB',(64,64),m),Image.new('RGB',(64,64),(255,0,255))):
   no(lambda bad=bad:source_bridge_proof(bad,stable,source,cam,r,None,m))
  dots=Image.new('RGB',(64,64),m)
  for pt,_ in stable.values():dots.putpixel(pt,(32,35,34))
  no(lambda:source_bridge_proof(dots,stable,source,cam,r,None,m))
 finally:oracle=oldOracle
 need(dict(positive=pos,negative=neg)==SELFTEST_RECEIPT,'exact modeled source receipt');print(json.dumps(dict(positive=pos,negative=neg)))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),indent=2));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;prior=prior_history(common/'prior-first',common);frozen_inputs(common,common,a.revision,a.run);E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'icp-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('icp-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.icp.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=prior,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual plasma, vacuum, process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
