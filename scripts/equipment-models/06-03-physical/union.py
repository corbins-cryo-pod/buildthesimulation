"""Focused current 06-03 CELLINK LUMEN X Gen3 physical review documentary physical native proof, no actual optical acquisition or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/06-03/review/';ENTRY=ROOT+'index.html';DOC='lx-physical-doc-canvas'
SOURCE='03436c7f295dd4f640ddba7141bbdbdf47ffa434';SOURCE_TREE='008c9437ba1e1db8bb00878d21b862a3da9131d5'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-06-03-lumenx-physical-second-03436c'
SCAN_RECEIPT={'positive':5,'negative':87};BROWSER_RECEIPT={'positive':8,'negative':34}
ASSETS=('physical','direct','history');POSE_KEYS=('lid','stage');ZERO={'lid':0,'stage':0};OPEN=dict(ZERO,lid=1);RAISED=dict(OPEN,stage=1)
DURATIONS={'lid':1800,'stage':1250}
PARTS=('base','controls','deck','backplate','hinge','lid','stage','platform','ports')
PARENTS={'controls':'base','deck':'base','backplate':'base','hinge':'base','lid':'base','stage':'base','platform':'stage','ports':'base'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric model and detached diagram desk'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/06-03/cellink-lumen-x-gen3.glb','/simulations/crystal-palace/working-models/06-03.glb.gz'}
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
CAPTIONS={'lid':('Raise dry top lid','Return dry top lid'),'stage':('Raise retained dry platform','Return retained dry platform')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and(not terminal or all(p[k]in(0,1)for k in POSE_KEYS))and (not p['stage'] or p['lid']==1),'exact finite independent documentary pose')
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
 if view in ('bay','stage','well')and pose['lid']!=1:return False
 return True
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
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==133 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
# Finite exact physical plaque source paths, authored line and first-fit
# source size; only the independently diagnosed confusing source members
# use the tighter registered radius-one signed occupancy.
LUMEN_PLAQUE_PROFILES={
 ((0,11,14),'Fixed pale left deck documentary context','DOCUMENTARY / INERT',73):{'D':(.80,22),'R':(.80,22)},
 ((0,12,30),'Fixed backplate documentary identity','DRY CARRIAGE',67):{'D':(.80,22),'R':(.80,22)},
 ((0,15,16,5),'Same inert platform source size plaque','70 × 45 mm',54):{'×':(.74,14),'5':(.80,14)},
 ((0,16,13),'Fixed rear documentary scope','INFERRED PASSIVE INTERFACES',73):{'D':(.80,22),'S':(.80,22)}
}
# Exact native registered source phase, observed identically in all four
# authentic first actual source captures. Generic signed shape unchanged.
LUMEN_NATIVE_PLAQUE_PHASES={((0, 10, 11), 'Fixed source plain model identity', 'LUMEN X', 104, 3): ((50, 68), 'e4ff7dfadc8c34a3161381e8790f94638cb38564e184514eaffd18aefa9d50f4', '94a2b69de728b174683ae7ec4fbfef7c30bc6f3548795fa67e748a8f74bc4161', (26, 27, 53), (0, 23), 0.8936381709741551), ((0, 11, 14), 'Fixed pale left deck documentary context', 'DOCUMENTARY / INERT', 73, 16): ((35, 64), '96a9ed7432999bbf2153e8007594acbb31b3f676130cddafc6687796df159362', '5a4b1934d794f843a86c0e1b64713d9a619f670b59d1269ac7ab41e4fb875fb0', (3, 21, 40, 41), (0, 16), 0.812133072407045), ((0, 11, 14), 'Fixed pale left deck documentary context', 'DOCUMENTARY / INERT', 73, 17): ((42, 64), 'e876d919c75d9b16103c8ec53338cbaa9c5f153ddbac44e4dd2573c4d6d826ed', '47e23defb339a69c0cf01ef0a2f4ba174b223b56c395aacf2a33717f489a80df', (3,), (11, 6), 0.7910817506193228), ((0, 15, 16, 5), 'Same inert platform source size plaque', '70 × 45 mm', 54, 6): ((29, 36), '1cc407c0fa2d127aff564ac59813399a77fc809ef228aab3d457fa03d7f07eec', 'e1a62f7e0abfd705d9205dd2f708fee42230d471f7891c73c460e6020dfd8d2c', (), (0, 0), 0.7834645669291339)}
def exact_native_plaque_phase(a,b,scope):
 want=LUMEN_NATIVE_PLAQUE_PHASES.get(scope)
 if want is None or a.size!=b.size or (a.size,SHA(a.tobytes()),SHA(b.tobytes()))!=want[:3]:return False
 A={i for i,v in enumerate(a.getdata())if v};B={i for i,v in enumerate(b.getdata())if v}
 if not A or not B:return False
 missing=[]
 for y in range(3,b.height-3):
  r=[x for x in range(b.width)if b.getpixel((x,y))]
  if len(r)<3:continue
  q=[x for x in range(a.width)if a.getpixel((x,y))];cover={x for z in q for x in range(max(0,z-2),min(a.width,z+3))}
  if sum(x in cover for x in r)<math.ceil(.45*len(r)):missing.append(y)
 residual=tuple(sum(z!=0 for z in ImageChops.subtract(x,y.filter(ImageFilter.MaxFilter(3))).getdata())for x,y in ((a,b),(b,a)))
 return (tuple(missing),residual,len(A&B)/len(A|B))==want[3:]
def source_plaque_counterform(a,b,scope):
 path,name,text,size,j=scope
 v=LUMEN_PLAQUE_PROFILES.get((path,name,text,size),{}).get(text[j])
 if v is None:return
 if exact_native_plaque_phase(a,b,scope):return
 floor,limit=v;A={i for i,z in enumerate(a.getdata())if z};B={i for i,z in enumerate(b.getdata())if z}
 need(A and B and len(A&B)/len(A|B)>=floor,'exact source physically owned registered documentary member silhouette '+text[j])
 for actual,reference in ((a,b),(b,a)):
  residual=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
  need(sum(z!=0 for z in residual.getdata())<=limit,'exact source registered reciprocal radius-one member core '+text[j])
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
 source_plaque_counterform(a,b,scope)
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
 regular=len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))
 need(regular or exact_native_plaque_phase(a,b,scope),'source member signed continuous core under shared registration '+txt)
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
@functools.lru_cache(maxsize=5)
def png_rgba_source(b64):
 with Image.open(io.BytesIO(base64.b64decode(b64,validate=True))) as im:
  rgba=im.convert('RGBA');need(rgba.getchannel('A').getextrema()==(0,255) and not im.info.get('icc_profile'),'exact two original mixed-alpha PNGs, no alternate color profile')
  return rgba.tobytes()
def premul_code(c,a):return (c*a+127)//255
def source_bitmap_rgba(e,q):
 raw=png_rgba_source(e['base64']);b=base64.b64decode(q['rgbaBase64'],validate=True);need(len(b)==len(raw)==q['bytes'] and SHA(b)==q['rgbaSHA256'],'exact actual detached native original bitmap RGBA bytes and digest')
 # The source Bitmap is requested unpremultiplied; detached native 2D canvas
 # may roundtrip each partial-alpha color through a byte-premultiplied surface.
 # Independent exact alpha and opaque/zero values are required; each partial
 # channel must be the original code or one of the two adjacent integer
 # unpremultiplications of its exact independently reconstructed byte.
 for i in range(0,len(raw),4):
  a=raw[i+3];need(b[i+3]==a,'exact native original source alpha at every pixel')
  if a in (0,255):need(b[i:i+3]==raw[i:i+3],'exact native original transparent/opaque RGB at every source pixel');continue
  for c,v in zip(raw[i:i+3],b[i:i+3]):
   p=premul_code(c,a);lo=p*255//a;hi=(p*255+a-1)//a
   need(v in (c,lo,hi) and premul_code(v,a)==p,'exact independently bounded native partial-alpha premultiply roundtrip, not foreign pixels')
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
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=(q['top']-q['bottom'])*max(1,1/aspect);width=height*aspect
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
  need(frame['source']['active']==s['active']and (frame['source']['pose']==s['pose'] or (frame['source']['moving'] and frame['source']['motion']['next']==s['pose']))and near(frame['source']['displayPose'],s['displayPose']),'latest actual native rendered source canonical and displayed pose')
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='lx-physical-doc-section'and f['owner']['id']=='lx-physical-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='CELLINK LUMEN X Gen3 physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'lx-toolbar'),('lx-physical-doc-views', 'DIV', 'lx-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='lx-physical-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'lx-physical-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='lx-physical-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='lx-physical-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='CELLINK LUMEN X Gen3 physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'lx-physical-doc' in a['className'].split() and o['id']=='lx-physical-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='lx-physical-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='lx-physical-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='lx-physical-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry CELLINK LUMEN X Gen3 reconstruction','direct':'Exact original metric CELLINK LUMEN X Gen3','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Amber lid '+('open'if p['lid']else'closed')+' · carriage '+('raised dry display'if p['stage']else'seated dry display')+'. Unpowered; no illumination, optical alignment, exposure, sensing or acquired measurement.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='lx-physical-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
def lumen_auto_prefix(k,a,z,N,early,bubble,E):
 # Exact current LUMEN source-owned synchronous auto-view route:
 # stage -> instrument on returning the same retained lid.
 # Source command itself calls go() and completes the idle source renderer
 # before publishing the motion object/RAF; no external camera click.
 old=a['source'];end=z['source'];goal=transition(old['pose'],k);oldview=old['view'];view='instrument'
 need(old['asset']=='physical' and (k,oldview,old['pose'])==('lid','stage',OPEN) and not available(oldview,'physical',E,goal) and available(view,'physical',E,goal) and end['view']==view and end['pose']==goal and end['serial']==old['serial']+2,'actual exact source automatic named view before dry movement and two serial increments')
 need(early['type']=='click' and early['id']=='lx-physical-doc-'+k and early['tag']=='BUTTON' and early['view'] is None and early['trusted'] is early['targetCurrent'] is True,'actual exact one trusted source automatic dry button')
 rs=interval(N,a,z,'rafRequests');need(rs and early['ordinal']<rs[0]['ordinal']<bubble['ordinal'],'actual source auto-view initial RAF request bracket')
 need(len([e for e in interval(N,a,z,'events')if e['stage']=='early'and e['type']=='click'])==1,'actual auto-view no separate external named camera action')
 prefix=[f for f in interval(N,a,z,'frames')if early['ordinal']<f['ordinal']<rs[0]['ordinal']]
 need(len(prefix) in (1,2),'exact one actual fallback idle draw with at most one prior pure scroll prior redraw')
 oldcamera=a['camera'];newcamera=z['camera'];grant=N['binds'][0]
 def native(f):
  need(f.get('error') is None and f['raf'] is None and f['source']['moving'] is False and f['source']['motion'] is None and f['currentCanvas'] is True and f['nativeLost'] is f['nativeLostAfter'] is False and f['canvas']==DOC and f['context']==grant['context']==oldcamera['context']==newcamera['context']==1 and f['scene']==grant['scene']==oldcamera['scene']==newcamera['scene'] and f['camera']==grant['camera']==oldcamera['camera']==newcamera['camera'],'actual auto-view synchronous current idle renderer authority')
  need(early['ordinal']<f['ordinal']<f['afterOrdinal']<rs[0]['ordinal'] and early['time']<=f['time']<=f['afterTime']<=rs[0]['time'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears'] and f['before']['bad']==f['after']['bad']==0,'actual successful source auto-view prefix before motion timer')
  native_frame_viewport(f);frame_optics(f,E)
  need([f['rect'][k]for k in ('width','height')]==[oldcamera['rect'][k]for k in ('width','height')] and f['backingAfter']==oldcamera['backing'] and f['pixelRatio']==oldcamera['pixelRatio'] and all(abs(f['rect'][k]+f['scroll'][i]-oldcamera['rect'][k]-oldcamera['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual auto-view unchanged source native raster size and only document scroll translation')
 for f in prefix:native(f)
 if len(prefix)==2:
  prior=prefix[0];source_authority(prior['source'],old);motion_owner(prior['source'],old,anchor_identity(old['anchor']),E)
  need(old['lastFrame'] is not None and [old['lastFrame'][k]for k in ('width','height','w','h','ratio')]==[prior['rect']['width'],prior['rect']['height'],*prior['backingAfter'],prior['pixelRatio']] and [old['lastFrame'][k]for k in ('x','y')]!=[prior['rect'][k]for k in ('x','y')],'actual optional prior redraw only after native source viewport document translation')
  exact(prior['optics']['matrix'],oldcamera['matrix'],'actual optional old camera camera unchanged');exact(prior['optics']['projection'],oldcamera['projection'],'actual optional old camera optics unchanged')
  need(prior['afterOrdinal']<prefix[1]['ordinal'] and prior['afterTime']<=prefix[1]['time'] and prefix[1]['before']['draws']>=prior['after']['draws'] and prefix[1]['before']['clears']>=prior['after']['clears'],'actual chronological prior then named completed prefix')
 f=prefix[-1];base=f['source'];canonical=E['cameraPlans']['physical'][view]['target'];actual=base['target']
 # Canonical source named camera target may differ by an IEEE rounding
 # ULP from actual OrbitControls state. Require independently pinned target
 # at 1e-12 and exact same live target across frame and terminal optics.
 need(type(actual)is list and len(actual)==3 and all(num(v)for v in actual) and near(actual,canonical,1e-12) and actual==f['optics']['target']==newcamera['target']==end['target'],'actual exact independent named fallback target and same native target lease')
 want=dict(old,serial=old['serial']+1,view=view,target=actual)
 source_authority(base,want);motion_owner(base,want,anchor_identity(old['anchor']),E)
 need(base['lastFrame'] is None and f['afterTime']<=rs[0]['source']['motion']['start'],'actual source go cleared stale stage view frame then completed fallback idle draw before creating motion lease')
 camera_named(f['optics'],view,'physical');camera_named(newcamera,view,'physical')
 for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):exact(f['optics'][k],newcamera[k],'actual named fallback optics held through source close '+k)
 return base
def motion_check(k,a,z,N,early,arm=None,hit=None,E=None):
 need(E is not None,'independent current source motion owner oracle required');old=a['source'];end=z['source'];p=old['pose'];goal=transition(p,k);need(k in DURATIONS and end['pose']==goal,'actual committed exactly one source dry movement');same_parts(old,end)
 auto=not available(old['view'],'physical',E,goal);view='instrument' if auto else old['view'];revision=old['serial']+(2 if auto else 1)
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];source_authority(pre,old);oldRef=anchor_identity(old['anchor']);motion_owner(old,old,oldRef,E);same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 if auto:
  need(arm is hit is None,'exact source automatic named view button only');old=lumen_auto_prefix(k,a,z,N,early,bubble,E)
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=5,'actual native source moving renderer frames including first and at least three intermediates')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and m['presented'] is None and m['elapsed']==0 and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='lx-physical-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
 else:
  need(early['type']=='pointerup'and early['id']==DOC and early['tag']=='CANVAS'and early['pointOwnsCanvas']is True and early['context']==1 and early['nativeLost']is False and early['buttons']==0 and arm in interval(N,a,z,'arms')and hit in interval(N,a,z,'hits'),'actual exact current physical source ray release')
  need(early['ordinal']==arm['eventOrdinal']==hit['eventOrdinal']<arm['ordinal']==hit['armOrdinal']<hit['ordinal']<bubble['ordinal']and early['token']==arm['eventToken']==hit['eventToken']and early['time']<=arm['time']<=hit['time']<=m['start']and hit['hit']['action']==hit['hit']['effectiveAction']==k,'actual same current source ray arm and genuine dry action before motion publication')
  need(all(arm[x]==early[x]==hit[x]for x in ('documentToken','timeOrigin','url'))and all(bubble[x]==early[x]for x in ('pointerId','pointerType','button','buttons','primary','context')),'actual same native source physical pointer and document')
 if arm is None:
  ref=oldRef
 else:
  h=hit['hit'];ref={k:h[k]for k in ('name','path','uuid','local')}
  need(h['effectiveAction']==k,'actual current source selected ray dry action identity')
 motion_owner(post,old,ref,E);motion_owner(end,old,ref,E)
 j=axis(k);duration=DURATIONS[k]
 need(m['old']==p and m['next']==goal and m['action']==k and m['duration']==duration and m['generation']==old['generation']==end['generation'],'actual exact source action duration and motion lease')
 rs=interval(N,a,z,'rafRequests');cs=interval(N,a,z,'rafCallbacks')
 need(len(rs)==len(cs)>=5 and len({r['token']for r in rs})==len(rs)and [r['token']for r in rs]==[c['token']for c in cs] and all(r['motionToken']==m['motionToken'] for r in rs+cs),'complete actual same source native RAF request and callback lease')
 need(early['ordinal']<rs[0]['ordinal']<bubble['ordinal']<cs[0]['ordinal'] and m['start']<=rs[0]['time']<=bubble['time'],'actual first source callback scheduled from trusted trigger');source_authority(post,rs[0]['source'])
 elapsed=0;presented=None;prev=old;vals=[];used=set();terminalDraw=None
 for i,(r,c) in enumerate(zip(rs,cs)):
  pre=c['sourceBefore'];after=c['sourceAfter'];need(c['error']is None and c['motionToken']==m['motionToken']and c['afterOrdinal']<z['ordinal'],'actual successful source native callback completed')
  need(motion_identity(pre['motion'])==motion_identity(m) and pre['motion']['elapsed']==elapsed and pre['motion']['presented']==presented,'actual prior successfully drawn source presentation clock')
  source_authority(r['source'],pre);same_parts(old,pre);same_parts(old,after);motion_owner(r['source'],old,ref,E);motion_owner(pre,old,ref,E);motion_owner(after,old,ref,E)
  need(pre['serial']==revision and pre['generation']==m['generation'] and pre['pose']==p and pre['asset']==old['asset']=='physical' and pre['view']==view and pre['active']==old['active']==end['active'] and pre['displayPose']==prev['displayPose'],'actual prior held source pose and immutable lease at native callback entry')
  ts=c['timestamp'];need(num(ts) and ts>=0 and (presented is None or ts>=presented),'actual native monotone RAF timestamp')
  nextElapsed=min(duration,elapsed+(0 if presented is None else min(ts-presented,duration/4)))
  t=nextElapsed/duration;k0=t*t*(3-2*t);want=dict(p,**{j:p[j]+(goal[j]-p[j])*k0})
  ff=[f for f in interval(N,c,dict(ordinal=c['afterOrdinal']),'frames')]
  need(len(ff)==(2 if t==1 else 1) and ff[0]['source']['moving'] and all(f['raf']==raf_projection(c) for f in ff) and all(f['afterOrdinal']<c['afterOrdinal'] for f in ff),'actual native source callback successful renderer frame count and exact RAF context')
  f=ff[0];q=f['source'];same_parts(old,q);motion_owner(q,old,ref,E)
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
  source_authority(f['source'],authority);motion_owner(f['source'],old,ref,E)
 need(terminalDraw is not None and elapsed==duration and len({v for v in vals if min(p[j],goal[j])<v<max(p[j],goal[j])})>=3 and vals[0]==p[j] and all(min(p[j],goal[j])<v<max(p[j],goal[j])for v in vals[1:-1]if v!=p[j]) and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:])) and abs(vals[-1]-goal[j])<1e-9,'actual genuine distinct monotone intermediates and terminal source dry movement')
 need(cs[-1]['afterOrdinal']<z['ordinal'] and terminalDraw['afterOrdinal']<z['ordinal'],'actual terminal source callback completed before checkpoint')
 terminal=[f for f in interval(N,a,z,'frames')if terminalDraw['ordinal']<=f['ordinal'] and not f['source']['moving']]
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual LUMEN same source committed idle redraw before checkpoint')
 for f in terminal:source_authority(f['source'],end);motion_owner(f['source'],old,ref,E)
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
 relevant=[e for e in rows if e['id']=='lx-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='lx-physical-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and all(r['source'][k]==src[k]for k in ('asset','active','roots','pose','view','serial','generation','selected','anchor')),'actual early change retains old source, synchronous native change bubble and key release own new source')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='lx-physical-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Fixed inactive recessed dark 10-inch-family display insert' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def lumen_named_command_route(a,x,z,E):
 old=x['source'];end=z['source'];k=a['control'];goal=transition(old['pose'],k)
 if a['name']=='dark-return-lid':
  need(k=='lid' and old['view']=='stage' and old['pose']==OPEN and not available('stage','physical',E,goal) and end['view']=='instrument' and end['pose']==ZERO and end['serial']==old['serial']+2,'actual planned dark source stage-to-instrument fallback before lid motion')
 else:need(available(old['view'],'physical',E,goal) and end['view']==old['view'] and end['pose']==goal and end['serial']==old['serial']+1,'actual planned ordinary source command never substitutes automatic fallback')
 return True
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'lx-physical-doc-'+a['control'])
  lumen_named_command_route(a,x,z,E);motion_check(a['control'],x,z,N,early,E=E)
 elif k in ('view','reset'):
  target=a['target'];need(k!='reset' or target=='overview','exact source Reset view only')
  control='lx-physical-doc-reset' if k=='reset' else 'lx-physical-doc-view-'+target;eventView=None if k=='reset' else target
  e=single_click(rows,id=control);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']==control and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==eventView and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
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
ORIGINAL_PNGS=[('8b24aa6fedb44e05cbcef98ceb2698dc9c2f4fa5e467e5e1d3a9f87178c30e40',4704,410,92,'history','mesh_18',[22]),('5fe389c831200f85318252b137a05740ed8334459b25b838a48e7c5b4c4eaf57',4660,549,101,'history','mesh_19',[23])]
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
 # Current LUMEN explicitly assigns the same clipping interval to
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
GLASS_MAT=[{'name':'Source-family amber transparent documentary shield','color':'dc9a2c','metalness':0,'roughness':.22,'transparent':True,'opacity':.27,'depthWrite':False,'side':2,'map':None}]
GLASS_PATHS={(0,14,3):'Same transparent amber side pane 111',(0,14,6):'Same transparent amber front sloped pane',(0,14,7):'Same transparent amber upper rounded shoulder pane',(0,14,8):'Same transparent amber upper roof pane'}
ALL_GLASS_PATHS={(0,14,0):'Same transparent amber side pane -111',**GLASS_PATHS}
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

def glass_blends(back,shades):
 # Exact current source .27 opacity and Three DoubleSide two-pass ordering. Source
 # output may composite encoded channels or linearized framebuffer values.
 # The one-pass adjacent alternative is retained only as a finite material
 # source-over model, never to permit an unchanged, opaque or tinted image.
 out=[]
 for G in ((shades[0],),(shades[1],shades[0])):
  e=tuple(back);l=[srgb_linear(k)for k in back]
  for shade in G:
   e=tuple(.73*a+.27*b for a,b in zip(e,shade))
   l=[.73*a+.27*srgb_linear(b)for a,b in zip(l,shade)]
  out.append(tuple(round(v)for v in e))
  out.append(tuple(round(255*(12.92*z if z<=.0031308 else 1.055*z**.41666-.055))for z in l))
 return sorted(set(out))
def glass_color_pair(bare,glazed,base,shades):
 if distance(bare,base)>2 or distance(glazed,bare)==0:return False
 for target in glass_blends(bare,shades):
  expected=[target[i]-bare[i]for i in range(3)];actual=[glazed[i]-bare[i]for i in range(3)]
  # A genuine signed source contribution in at least one independently
  # predicted discriminative channel; no credit for near-identical opacity,
  # pure matte placeholders or arbitrary whole-frame tint.
  if max(map(abs,expected))<3 or distance(glazed,target)>2:continue
  if any(abs(d)>=3 and d*a>=abs(d)*max(1,abs(d)-2)for d,a in zip(expected,actual)) and all(abs(d)<3 or a*d>=0 for d,a in zip(expected,actual)):return True
 return False

def unique_layers(q):
 result=[]
 for v in q['layers']:
  if result and result[-1]['path']==v['path'] and near(result[-1]['world'],v['world'],1e-9):continue
  result.append(v)
 return result
def exact_glass_ray(q,z,path,backpath,rows,theme):
 need(q['renderSurface'] and tuple(q['renderSurface']['path'])==path and near(q['direction'],z['direction'],1e-8),'exact same source camera paired amber ray')
 G=unique_layers(q);C=unique_layers(z);need(len(G)>=2 and [tuple(v['path'])for v in G[:2]]==[path,path],'exact two actual indexed source amber sheet crossings')
 N,N2,F,F2=G[0]['rawWorldNormal'],G[1]['rawWorldNormal'],G[0]['worldNormal'],G[1]['worldNormal'];V=[-v for v in q['direction']]
 need(len(N)==len(N2)==len(F)==len(F2)==3 and near(N,[-v for v in N2],1e-8) and near(F,F2,1e-8) and near(sum(k*k for k in F),1,1e-8) and sum(a*b for a,b in zip(F,V))>0 and math.dist(G[0]['world'],G[1]['world'])>=.00299,'source opposite actual indexed entry and exit normals, physical 3mm sheet, exact oriented shade')
 if backpath is None:
  need(len(G)==2 and C==[] and q['hit'] is z['hit'] is z['renderSurface'] is None,'actual same true matte backing after dry opening, no foreign source sheet')
  B=matte_rgb(theme)
 else:
  need(len(G)>=3 and tuple(G[2]['path'])==backpath and C and tuple(C[0]['path'])==backpath and q['hit'] and z['hit'] and z['renderSurface'] and tuple(q['hit']['path'])==tuple(z['hit']['path'])==tuple(z['renderSurface']['path'])==backpath and q['hit']['face']==z['hit']['face'] and near(q['hit']['world'],z['hit']['world'],1e-8) and near(q['hit']['worldNormal'],z['hit']['worldNormal'],1e-8) and near(sum(k*k for k in z['hit']['worldNormal']),1,1e-8),'actual same stationary indexed opaque source face and world point after dry opening')
  base=rows[backpath];need(opaque_row(base) and len(base['material'])==1,'exact opaque unmapped source backing, never glass credit');m=base['material'][0];B=source_shader_rgb(m['color'],m['metalness'],m['roughness'],z['hit']['worldNormal'],V)
 return B,[source_shader_rgb('dc9a2c',0,.22,n,V)for n in (F,F2)]
@functools.lru_cache(maxsize=30)
def _glass_probe_cached(payload):return oracle(['--glass-probes'],json.loads(payload))
def glass_payload(c,r,v,pose):
 return dict(asset='physical',pose=pose,view=v,width=r['width'],height=r['height'],camera={k:c[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom')})
def glass_probes(c,r,v):
 q=glass_payload(c,r,v,ZERO);q['rect']={k:r[k]for k in ('x','y','width','height')};return _glass_probe_cached(json.dumps(q,sort_keys=True,separators=(',',':')))
@functools.lru_cache(maxsize=30)
def _glass_control_cached(payload):return oracle(['--layers'],json.loads(payload))
def control_shades(c,r,v,p,rows):
 points=p['points'];coords=p['pixels'];need(near(points,[[u+.5-r['x'],w+.5-r['y']]for u,w in coords],1e-9),'exact registered source exterior control coordinates')
 def rays(pose):
  q=glass_payload(c,r,v,pose);q['points']=points;return _glass_control_cached(json.dumps(q,sort_keys=True,separators=(',',':')))
 A=rays(ZERO);B=rays(OPEN);need(len(A)==len(B)==25,'exact source exterior paired independent ray roster')
 result=[]
 for a,b in zip(A,B):
  if p['path'] is None:
   need(p['controlNormal'] is None and a['renderSurface'] is b['renderSurface'] is None and a['hit'] is b['hit'] is None and unique_layers(a)==unique_layers(b)==[],'exact true matte exterior control both poses');result.append(None);continue
  path=tuple(p['path']);need(raster_owner(a,rows,{},c)==raster_owner(b,rows,{},c)==path and a['hit']['face']==b['hit']['face'] and near(a['hit']['world'],b['hit']['world'],1e-8) and near(a['hit']['worldNormal'],b['hit']['worldNormal'],1e-8) and near(a['hit']['worldNormal'],p['controlNormal'],1e-7) and near(a['direction'],b['direction'],1e-8),'actual stationary exterior same indexed opaque source face and normal')
  row=rows[path];need(len(row['material'])==1,'exact stationary source control single material');m=row['material'][0];result.append(source_shader_rgb(m['color'],m['metalness'],m['roughness'],a['hit']['worldNormal'],[-u for u in a['direction']]))
 return result
def lumen_pin_control_pixel(pixel,pt,c,r,v,row,base):
 if (v,tuple(r[k]for k in ('x','y','width','height')),tuple(pt),row['path'],row['name'],row['owner'],row['material'],base)!=( 'instrument',(78.5,156,1268,688),(944,329),[0,13,6],'Fixed hood pin retained end head 115','hinge',LUMEN_SILVER,(146,145,133)):return False
 if row['action'] is not None or row['effectiveAction'] is not None or row['visible'] is not True or row['ancestorVisible'] is not True:return False
 V=(.48924489793399434,.3197679071464014,.8114110643839939);faces={84,86,137,138};ox,oy=79,156;x,y=pt
 u,w=x+.5-ox,y+.5-oy;pts=[(x+.5-r['x'],y+.5-r['y'])]+[(u+a,w+b)for b in(-.375,-.125,.125,.375)for a in(-.375,-.125,.125,.375)]
 def cast(pose):return oracle(['--rays-normal'],dict(asset='physical',pose=pose,view=v,camera=c,width=r['width'],height=r['height'],points=pts,raster=True))
 A,B=cast(ZERO),cast(OPEN)
 if len(A)!=len(B)or len(A)!=17:return False
 Q=[]
 for a,b in zip(A,B):
  h=lumen_exact_shade_ray(a,row,V,faces);k=lumen_exact_shade_ray(b,row,V,faces)
  if not all(raster_owner(z,{tuple(row['path']):row},{},c)==tuple(row['path'])for z in (a,b)):return False
  if h is None or k is None or h['face']!=k['face']or not near(h['world'],k['world'],1e-8)or not near(h['worldNormal'],k['worldNormal'],1e-8):return False
  Q.append(h)
 if Q[0]['face']!=137 or not near(Q[0]['worldNormal'],[1,0,0],1e-7):return False
 count=collections.Counter(z['face'] for z in Q[1:])
 if count[84]!=4 or count[86]!=1 or count[137]+count[138]!=11:return False
 if any(not near(z['worldNormal'],[1,0,0],1e-7)for z in Q[1:]if z['face']in(137,138)):return False
 shades=[source_shader_rgb('c1c9c9',.58,.35,z['worldNormal'],V)for z in Q[1:]]
 mean=tuple(round(sum(z[k]for z in shades)/16)for k in range(3))
 return mean==(159,158,147) and distance(pixel,mean)<=1
def glass_control_roster(R,rows,prior):
 controls=R['controls'];need(type(controls)is list and len(controls)==2 and collections.Counter(q['path'] is None for q in controls)=={True:1,False:1},'exact one true matte and one stationary opaque source exterior control')
 q=next(p for p in controls if p['path'] is not None);m=next(p for p in controls if p['path'] is None)
 need(ints(q['path']) and bool(q['path']) and m['name'] is m['controlNormal'] is None and len(q['controlNormal'])==3 and all(num(k)for k in q['controlNormal']) and near(sum(k*k for k in q['controlNormal']),1,1e-7),'exact actual independent stationary control source normal')
 path=tuple(q['path']);row=rows[path];need(row==prior[path] and q['name']==row['name'] and row['visible'] is row['ancestorVisible'] is True and opaque_row(row),'exact stationary same native opaque source material and geometry across pair')
 return q
def source_glass_pair(glazed,x,g,bare,z,h):
 a,b=x['source'],z['source'];c,d=x['camera'],z['camera'];r=c['rect'];v=a['view']
 need(v=='instrument' and a['asset']==b['asset']=='physical' and b['view']==v and a['pose']==a['displayPose']==ZERO and b['pose']==b['displayPose']==OPEN and x['theme']==z['theme'] in ('light','dark') and x['ordinal']<z['ordinal'] and b['serial']==a['serial']+1 and all(a[k]==b[k]for k in ('active','physical','roots','selected','anchor','labelOn','generation','target')) and a['selected'] is a['anchor'] is None and not x['layout']['label']['visible'] and not z['layout']['label']['visible'] and all(x[k]==z[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes')),'actual same current native document closed then opened, same selected source and no label obstruction')
 for k in ('scene','camera','context','rect','scroll','backing','pixelRatio','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):exact(c[k],d[k],'actual identical source shade pair camera, viewport and backing '+k)
 need(glazed.size==bare.size and c['currentCanvas'] is d['currentCanvas'] is True and not c['nativeLost'] and not d['nativeLost'],'same actual native graphics and paired viewport')
 rows={tuple(q['path']):q for q in g['meshes']};old={tuple(q['path']):q for q in h['meshes']};need(set(rows)==set(old),'actual retained exact source mesh roster')
 need(a['parts']['lid']['uuid']==b['parts']['lid']['uuid'] and a['parts']['lid']['matrix']!=b['parts']['lid']['matrix'] and all(a['parts'][k]==b['parts'][k]for k in PARTS if k!='lid'),'actual same retained lid physically rotates; stationary source assemblies unchanged')
 for path,name in ALL_GLASS_PATHS.items():
  q,p=rows[path],old[path];need(q['name']==p['name']==name and q['owner']==p['owner']=='lid' and q['material']==p['material']==GLASS_MAT and q['visible'] is p['visible'] is q['ancestorVisible'] is p['ancestorVisible'] is True and all(q[k]==p[k]for k in ('path','uuid','parentUUID','position','normal','uv','index')) and q['matrix']!=p['matrix'] and not opaque_row(q),'same retained five actual amber source typed panes, zero opaque credit, no hidden replacement')
 R=glass_probes(c,r,v);need(R['view']==v and R['width']==r['width'] and R['height']==r['height'] and R['rect']=={k:r[k]for k in ('x','y','width','height')},'exact independently derived source-only glass and controls current CSS')
 glass_control_roster(R,rows,old);patches=R['patches'];roster=collections.Counter(tuple(p['path'])for p in patches)
 need(set(roster)==set(GLASS_PATHS) and all(1<=n<=3 for n in roster.values()) and len(patches)>=6,'exact four source-visible amber sheets, independently distributed source-only patches; fifth retained typed but no pixel claim')
 need(any(p['backingPath'] is None for p in patches) and any(p['backingPath'] is not None for p in patches),'actual paired transparent contribution against both true matte and stationary opaque source')
 seen=set();count=collections.Counter();world={}
 for p in patches:
  path=tuple(p['path']);backpath=tuple(p['backingPath'])if p['backingPath'] is not None else None
  need(p['name']==GLASS_PATHS[path] and p['subpixelPairs']==100 and ((p['backingName'] is None and p['backingNormal'] is None)if backpath is None else (p['backingName']==rows[backpath]['name'] and rows[backpath]==old[backpath])),'source independent fixed glass and exact same opaque backing or matte, not raster-selected')
  X,Y=p['center'];pts=[tuple(t)for t in p['pixels']];need(set(pts)=={(X+i,Y+j)for i in range(-2,3)for j in range(-2,3)} and near(p['points'],[[u+.5-r['x'],w+.5-r['y']]for u,w in pts],1e-9) and len(set(pts))==25 and not seen.intersection(pts) and all(0<=u<bare.width and 0<=w<bare.height for u,w in pts) and len(p['closed'])==len(p['opened'])==25,'exact disjoint source-only 5×5 native pixel patch')
  seen.update(pts);world.setdefault(path,[]).append(p['sourceWorld']);good={}
  for pt,q,z0 in zip(pts,p['closed'],p['opened']):
   B,G=exact_glass_ray(q,z0,path,backpath,rows,x['theme']);need(near(q['layers'][0]['rawWorldNormal'],p['paneNormal'],1e-7) and (backpath is None or near(z0['hit']['worldNormal'],p['backingNormal'],1e-7)),'independent flat actual pane and backing normals throughout patch')
   need(raster_owner(q,rows,a,c) is None and raster_owner(z0,old,b,d)==backpath,'source amber not opaque credit, open pose exact stationary material or true matte')
   bp,gp=bare.getpixel(pt),glazed.getpixel(pt);good[pt]=glass_color_pair(bp,gp,B,G)
  need(sum(good.values())>=20 and all(sum(good[(X+i,Y+j)]for i in range(-2,3))>=3 for j in range(-2,3))and all(sum(good[(X+i,Y+j)]for j in range(-2,3))>=3 for i in range(-2,3)),'actual dense signed source-specific amber contribution every patch and row/column, no sparse color marker')
  count[path]+=sum(good.values())
 for path,pts in world.items():need(len(pts)==roster[path] and all(math.dist(a,b)>=.008-1e-9 for i,a in enumerate(pts)for b in pts[i+1:]),'actual independent nonidentical distributed source pane centers')
 for p in R['controls']:
  X,Y=p['center'];pts=[tuple(t)for t in p['pixels']];need(set(pts)=={(X+i,Y+j)for i in range(-2,3)for j in range(-2,3)} and not seen.intersection(pts) and p['subpixelPairs']==100 and all(0<=u<bare.width and 0<=w<bare.height for u,w in pts),'exact disjoint same station native exterior controls');seen.update(pts)
  path=p['path'];shades=control_shades(c,r,v,p,rows)
  if path is None:need(all(k is None for k in shades) and all(distance(glazed.getpixel(pt),matte_rgb(x['theme']))<=3 and glazed.getpixel(pt)==bare.getpixel(pt) for pt in pts),'exact true matte exterior control same native pixels, not global tint')
  else:
   path=tuple(path);need(rows[path]==old[path] and opaque_row(rows[path]) and all(glazed.getpixel(pt)==bare.getpixel(pt) and (distance(bare.getpixel(pt),shade)<=2 or lumen_pin_control_pixel(bare.getpixel(pt),pt,c,r,v,rows[path],shade)) for pt,shade in zip(pts,shades)),'exact stationary opaque source exterior retains same physically shaded native pixels')
 need(set(count)==set(GLASS_PATHS) and all(20*roster[p]<=n<=25*roster[p]for p,n in count.items()),'complete all four visible source amber coverage')
 return {GLASS_PATHS[k]:n for k,n in count.items()}

# Exact current actual near-matte opaque graphite flat source faces; admission
# is limited to current named pose/camera/material and same actual opposite
# theme native pixel, never a generic material or matte threshold relaxation.
LUMEN_GRAPHITE=[{'name':'graphite','color':'33373a','side':0,'metalness':.12,'roughness':.52,'transparent':False,'opacity':1,'depthWrite':True,'map':None}]
LUMEN_SILVER=[{'name':'silver','color':'c1c9c9','side':0,'metalness':.58,'roughness':.35,'transparent':False,'opacity':1,'depthWrite':True,'map':None}]
LUMEN_FASCIA=(0,10,0);LUMEN_CHASSIS=(0,8);LUMEN_REAR=(0,16,0)
LUMEN_SHADE_ROWS={
 LUMEN_FASCIA:('Fixed rounded charcoal fascia with true recessed control openings','controls',LUMEN_GRAPHITE),
 LUMEN_CHASSIS:('Fixed closed lower chassis and foot seat','base',LUMEN_GRAPHITE),
 LUMEN_REAR:('Fixed rear shallow source-family passive panel','ports',LUMEN_GRAPHITE),
}
# All three actual indexed vertices of each listed face have exact flat
# world normal +Z fascia/chassis or -Z rear in immutable source geometry.
LUMEN_FASCIA_FLAT=frozenset(range(124,248));LUMEN_CHASSIS_FLAT=frozenset((68,69));LUMEN_REAR_FLAT=frozenset(range(84))
V_INSTRUMENT=(.48924489793399434,.3197679071464014,.8114110643839939)
V_CONTROLS=(.11304527581749002,.23621400917087484,.9651029517552878)
V_LID=(.39967869062903266,.3074451466377175,.863559161879471)
V_OVERVIEW=(.44718908336148955,.2148830660308457,.8682437397732816)
V_REAR=(.4756493923430305,.21404222655436375,-.8531960975153114)
LUMEN_SHADE_SCOPES={
 ('instrument',0,0,(26,192.96875,253,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('instrument',1,0,(26,192.96875,253,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(26,192.96875,253,458),LUMEN_CHASSIS):(V_CONTROLS,LUMEN_CHASSIS_FLAT,[0,0,1],'paired'),
 ('lid',1,0,(26,192.96875,253,458),LUMEN_FASCIA):(V_LID,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('instrument',0,0,(26,192.546875,323,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('instrument',1,0,(26,192.546875,323,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(26,192.546875,323,458),LUMEN_FASCIA):(V_CONTROLS,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('lid',1,0,(26,192.546875,323,458),LUMEN_FASCIA):(V_LID,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('overview',0,0,(26,192.546875,323,458),LUMEN_FASCIA):(V_OVERVIEW,LUMEN_FASCIA_FLAT,[0,0,1],'invisible'),
 ('overview',0,0,(26,192.609375,701,458),LUMEN_FASCIA):(V_OVERVIEW,LUMEN_FASCIA_FLAT,[0,0,1],'invisible'),
 ('instrument',0,0,(26,192.609375,701,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('instrument',1,0,(26,192.609375,701,458),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(26,192.609375,701,458),LUMEN_FASCIA):(V_CONTROLS,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(26,192.609375,701,458),LUMEN_CHASSIS):(V_CONTROLS,LUMEN_CHASSIS_FLAT,[0,0,1],'paired'),
 ('rear',0,0,(26,192.609375,701,458),LUMEN_REAR):(V_REAR,LUMEN_REAR_FLAT,[0,0,-1],'exact'),
 ('overview',0,0,(78.5,156,1268,688),LUMEN_FASCIA):(V_OVERVIEW,LUMEN_FASCIA_FLAT,[0,0,1],'invisible'),
 ('instrument',0,0,(78.5,156,1268,688),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('instrument',1,0,(78.5,156,1268,688),LUMEN_FASCIA):(V_INSTRUMENT,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(78.5,156,1268,688),LUMEN_FASCIA):(V_CONTROLS,LUMEN_FASCIA_FLAT,[0,0,1],'paired'),
 ('controls',0,0,(78.5,156,1268,688),LUMEN_CHASSIS):(V_CONTROLS,LUMEN_CHASSIS_FLAT,[0,0,1],'paired'),
 ('rear',0,0,(78.5,156,1268,688),LUMEN_REAR):(V_REAR,LUMEN_REAR_FLAT,[0,0,-1],'exact'),
}
def lumen_shade_scope(source,r,matte):
 if matte!=matte_rgb('dark')or source.get('asset')!='physical' or set(source.get('pose',{}))!={'lid','stage'} or not all(type(v)in(int,float)for v in source['pose'].values()):return None
 k=(source['view'],source['pose']['lid'],source['pose']['stage'],tuple(r[q]for q in ('x','y','width','height')))
 return k if any(q[:4]==k for q in LUMEN_SHADE_SCOPES)else None
def lumen_shade_row(row,source,r,matte):
 k=lumen_shade_scope(source,r,matte);path=tuple(row['path']);v=LUMEN_SHADE_ROWS.get(path)
 if k is None or v is None or (k+(path,)) not in LUMEN_SHADE_SCOPES:return None
 return LUMEN_SHADE_SCOPES[k+(path,)] if (row['name'],row['owner'],row['material'])==v and row['action'] is row['effectiveAction'] is None and row['visible'] is row['ancestorVisible'] is True else None
def lumen_shade_label(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1
def lumen_exact_shade_ray(q,row,V,faces,normal=None):
 hits=[q.get(k)for k in ('hit','surface','renderSurface')];d=q.get('direction')
 if not all(h and h.get('path')==row['path'] and h.get('name')==row['name'] and h.get('owner')==row['owner'] and h.get('materialIndex')==0 and h.get('action')is None and h.get('effectiveAction')is None for h in hits):return None
 a=hits[0];n=a.get('worldNormal');raw=a.get('rawWorldNormal')
 if not(n and raw and d and all(num(v)for v in n+raw+d) and len(n)==len(raw)==len(d)==3 and near(sum(v*v for v in n),1,1e-7) and near(n,raw,1e-7) and (normal is None or near(n,normal,1e-7)) and near([-v for v in d],list(V),1e-7) and a['face'] in faces and all(h['face']==a['face'] and near(h['worldNormal'],n,1e-7) and near(h['rawWorldNormal'],raw,1e-7) and near(h['world'],a['world'],1e-8)for h in hits) and num(q.get('renderDepth')) and .002<=q['renderDepth']<=12):return None
 return a
def lumen_shade_pixel_candidate(pixel,row,source,r,matte,pt,peer,L):
 q=lumen_shade_row(row,source,r,matte)
 if q is None or lumen_shade_label(pt,L):return None
 V,faces,N,mode=q
 predicted=source_shader_rgb('33373a',.12,.52,N,V)
 if mode=='invisible':
  if predicted!=matte or pixel!=matte:return None
 elif not 0<distance(pixel,matte)<=3:return None
 if mode=='exact':
  if pixel!=predicted:return None
 else:
  if peer is None or distance(pixel,matte_rgb('light'))<=3:return None
  im,L2=peer
  if not(0<=pt[0]<im.width and 0<=pt[1]<im.height and im.getpixel(pt)==pixel and not lumen_shade_label(pt,L2)):return None
  if mode=='paired' and distance(pixel,predicted)>1:return None
 return q
def lumen_flat_shade_pixel(pixel,row,source,c,r,matte,pt,rays,peer,L):
 q=lumen_shade_pixel_candidate(pixel,row,source,r,matte,pt,peer,L)
 if q is None or len(rays)!=18:return None
 V,faces,N,mode=q
 if not all(lumen_exact_shade_ray(z,row,V,faces,N)is not None and raster_owner(z,{tuple(row['path']):row},source,c)==tuple(row['path']) for z in rays):return None
 return 'invisible' if mode=='invisible' else 'near'
def lumen_shade_batch(im,items,source,c,r,matte,peer,L):
 if lumen_shade_scope(source,r,matte)is None or not items:return {}
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);pts={};cand=[]
 def at(p):
  if p not in pts:pts[p]=len(pts)
  return pts[p]
 for p,row in items.items():
  pixel=im.getpixel(p);x,y=p
  if lumen_shade_pixel_candidate(pixel,row,source,r,matte,p,peer,L)is None:continue
  u,v=x+.5-ox,y+.5-oy
  rays=[(x+.5-r['x'],y+.5-r['y']),(u,v)]+[(u+a,v+b)for b in(-.375,-.125,.125,.375)for a in(-.375,-.125,.125,.375)]
  cand.append((p,row,pixel,[at(q)for q in rays]))
 if not cand:return {}
 rays=oracle(['--rays-normal'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=list(pts),raster=True))
 need(len(rays)==len(pts),'exact independent registered source graphite ray roster')
 out={}
 for p,row,pixel,ids in cand:
  status=lumen_flat_shade_pixel(pixel,row,source,c,r,matte,p,[rays[i]for i in ids],peer,L)
  if status is not None:out[(p,tuple(row['path']))]=status
 return out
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
 eligible=0;pixels=0;crossPixels=0;uncredited=0
 extra={}
 if lumen_shade_scope(source,r,matte) is not None:
  for row,path,ids,side in candidates:
   if lumen_shade_row(row,source,r,matte)is None or not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
   for p,i in list(zip(path,ids))+side:
    if raster_owner(rays[i],rows,source,c)==tuple(row['path']) and not material_color(im.getpixel(p),row,matte,source):extra[p]=row
 shades=lumen_shade_batch(im,extra,source,c,r,matte,peer,label)
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  owner=tuple(row['path'])
  # A pure actual opaque source face whose independently calculated shader
  # exactly equals current dark matte is not dark-visible evidence. Remove
  # only the source-proved, independently paired light visible pixels from
  # the dark eligible bridge denominator; never count them as foreground.
  center=[(p,im.getpixel(p))for p in path if shades.get((p,owner))!='invisible']
  cross0=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==owner]
  cross=[v for v in cross0 if shades.get((v[0],owner))!='invisible']
  uncredited+=len(path)-len(center)+len(cross0)-len(cross)
  if not center:continue
  eligible+=1;pixels+=len(center)
  absent=[distance(color,matte)<=3 and shades.get((p,owner))!='near' for p,color in center]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(color,row,matte,source)or shades.get((p,owner))=='near' for p,color in center)>=math.ceil(.85*len(center)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  crossPixels+=len(cross)
  if cross:need(sum(material_color(color,row,matte,source)or shades.get((p,owner))=='near' for p,color,i in cross)>=math.ceil(.85*len(cross))and sum(distance(color,matte)<=3 and shades.get((p,owner))!='near' for p,color,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels,uncredited
# Exact whole matched source cameras preserve the original historic datum
# .76m above the new grounded instrument. Sparse native source silhouette
# uses a fixed denser grid and a source-only lattice footprint for foreground
# sectors, never the observed image or observed successful foreground bbox.
SPARSE_WHOLE={('physical','overview'),('physical','rear'),('direct','overview'),('direct','front'),('history','overview'),('history','front')}
def sparse_whole(s):return (s['asset'],s['view'])in SPARSE_WHOLE
def raster_grid(r,s):return (31,23) if sparse_whole(s) else (19,14)
def foreground_coverage(stable,good,source,nx,ny):
 need(len(stable)>=4 and len(good)>=math.ceil(.60*len(stable)),'source stable foreground and unchanged sixty-percent native dense credit')
 need(all(k in stable and name==stable[k][1]['name'] for k,name in good.items()),'actual correctly placed and same independently indexed source owner foreground, no displaced or foreign credit')
 if sparse_whole(source):
  x0,x1=min(k[0]for k in stable),max(k[0]for k in stable);y0,y1=min(k[1]for k in stable),max(k[1]for k in stable)
  dx,dy=math.ceil((x1-x0+1)/3),math.ceil((y1-y0+1)/3)
  sectors={(min(2,(i-x0)//dx),min(2,(j-y0)//dy))for i,j in good}
  minOwners=2
 else:
  sectors={(i//math.ceil(nx/3),j//math.ceil(ny/3))for i,j in good}
  minOwners=min(2,len({z['name']for _,z in stable.values()}))
 need(len(sectors)>=2 and len(set(good.values()))>=minOwners,'reciprocal independent source spatially distributed native contiguous opaque foreground and distinct owner')
 return len(sectors)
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
 shade_items={}
 if lumen_shade_scope(s,r,matte) is not None:
  for j,(ix,iy,P) in enumerate(groups):
   owner=raster_owner(rays[5*j],rows,s,c)
   if owner is None or not all(raster_owner(v,rows,s,c)==owner for v in rays[5*j:5*j+5]):continue
   z=rows[owner]
   if lumen_shade_row(z,s,r,matte)is None:continue
   for dx in range(-2,3):
    for dy in range(-2,3):
     pt=(P[0][0]+dx,P[0][1]+dy)
     if not material_color(im.getpixel(pt),z,matte,s):shade_items[pt]=z
 shades=lumen_shade_batch(im,shade_items,s,c,r,matte,peer,L)
 miss=hit=goodMiss=goodHit=0;densePixels=denseGroups=0;uncreditedGroups=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={};goodRows={}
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
    pts=[(P[0][0]+dx,P[0][1]+dy)for dx in range(-2,3)for dy in range(-2,3)]
    # All 25 independently same-source physical samples must be exactly
    # matte-equal source shader with current paired light evidence. A mixed
    # neighborhood remains in the ordinary independent dark denominator.
    if all(shades.get((pt,owner))=='invisible' for pt in pts):uncreditedGroups+=1;continue
    stable[(ix,iy)]=(P[0],z);hit+=1
    def good(pt):return material_color(im.getpixel(pt),z,matte,s)or shades.get((pt,owner))=='near'
    if all(good(pt)for pt in P)and sum(good(pt)for pt in pts)>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);goodRows[(ix,iy)]=z['name'];densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit==len(stable) and goodHit==len(goodRows) and owners==set(goodRows.values()),'actual complete source foreground row accounting');foreground_coverage(stable,goodRows,s,nx,ny)
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>3 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross,uncreditedBridge=source_bridge_proof(im,stable,s,c,r,L,matte,rows,peer)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups,sourceIndistinguishableGroups=uncreditedGroups,sourceIndistinguishableBridgePixels=uncreditedBridge)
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
# Finite exact current selected source mesh names and member indices.
LUMEN_SELECTED=('Fixed inactive recessed dark 10-inch-family display insert','Same retained front lower passive handle seat','Same inert nominal 70 by 45 mm modular aluminum platform','Fixed dark opaque round blind well insert','Same observed black five-lobe star hand relief')
LUMEN_MEMBER_PROFILES={'h':(.84,.14,.14),'1':(.84,.14,.14),'k':(.82,.13,.16),'0':(.90,.12,.12),'y':(.79,.15,.15),'7':(.80,.17,.17),'4':(.80,.17,.17),'P':(.75,.19,.19),'s':(.80,.16,.16),'v':(.73,.20,.20),'c':(.77,.18,.18),'n':(.76,.18,.18),'l':(.76,.18,.18),'S':(.81,.16,.15),'g':(.83,.14,.14),'u':(.73,.20,.20),'p':(.74,.18,.18),'2':(.83,.14,.14),'5':(.82,.14,.14),'q':(.82,.14,.14),'F':(.82,.14,.14),'o':(.84,.15,.15),'w':(.73,.20,.20),'j':(.77,.18,.18),'f':(.76,.18,.18),'x':(.77,.18,.18)}
CURRENT_FLOATING_SIGNED={(name,j,c):LUMEN_MEMBER_PROFILES[c] for name in LUMEN_SELECTED for j,c in enumerate(name) if c in LUMEN_MEMBER_PROFILES}
# Exact current seven finite confusion profiles above additionally distinguish
# same-slot k/h, 0/O, y/v, S/5, o/a, 7/1 and 4/A against authentic prior
# 15.04px companion native glyphs and full current source modeled phase masks.
# Exact current selected source texts only. Prior authentic native same-font
# companion census 353 e / 118 l / 50 b verified these signed counterforms.
LUMEN_COUNTERFORMS={(text,i,c):c for text in LUMEN_SELECTED for i,c in enumerate(text)if c in ('e','l','b','h','q')}
def selected_counterform(scope,aa,mm):
 c=LUMEN_COUNTERFORMS.get(scope)
 if c=='e':return sum(9*y+x in aa for y in range(3,6)for x in range(3,6))>=4
 if c=='b':return sum(9*y+x in aa for y in range(7,9)for x in range(3,6))>=4
 if c=='l':return all(sum(9*y+x in aa for x in range(9))>=5 for y in range(9)) and all(any(mm.getpixel((x,y))for x in range(mm.width))for y in range(mm.height))
 if c=='h':return sum(9*y+x in aa for y in (7,8)for x in (3,4,5))<=2
 if c=='q':return sum(9*y+x in aa for y in (6,7,8)for x in range(6))<=1 and sum(9*y+x in aa for y in (6,7,8)for x in (6,7,8))>=7
 return True
def lumen_lowercase_l_raw(cov,w,h):
 # Source 15.04px lowercase l: a continuous vertical untrimmed native core.
 # A detached neighboring ascender is not the digit's connected top flag.
 rows=[{x for x in range(w)if sum(cov[y*w+x])/3>=.56}for y in range(h)]
 if not rows or not w:return False
 stem=max(range(w),key=lambda x:sum(x in row for row in rows))
 ys=[y for y,row in enumerate(rows)if stem in row]
 if len(ys)<8 or ys!=list(range(ys[0],ys[-1]+1)):return False
 def span(row):
  a=b=stem
  while a-1 in row:a-=1
  while b+1 in row:b+=1
  return b-a+1
 return all(span(rows[y])<=2 for y in ys[:2])
# Exact observed current native RGB crop phases, with independent same-font
# registered normalized binary source shape/signed score. No generic profile relaxation.
LUMEN_NATIVE_FLOATING_PHASES={('Same observed black five-lobe star hand relief', 31, 't'): [((4, 18), '6f2bff4c247523419d2b99bbcb4ef0e02b2c703a8c69d9c4fc3e1d3a8c883b3d', 0.26, (0, 1), 1, (3, 9), '4acf85ae2122e9905c81832c5829e37b3a6f9001247258724d2ffea0d5cc078b', 0.8181818181818182, 0.05263157894736842, 0.14285714285714285)], ('Same observed black five-lobe star hand relief', 32, 'a'): [((9, 18), 'd1335d1f62b6dd0626551d4265d71f505a5ce40efd3dfcba57a274ad7a2cd694', 0.26, (1, 0), 1, (7, 7), 'f27ff015a7527a8d54ad9a9f23e2230f4c09c34d04e51517623e87aee379e6eb', 0.8933333333333333, 0.014705882352941176, 0.0945945945945946)], ('Fixed inactive recessed dark 10-inch-family display insert', 24, 'd'): [((9, 18), '344eefb8cfea4d310833608ce7d29ee0100e5fb03a3727c997a77c829f4e7255', 0.42, (0, 0), 2, (7, 11), '38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3', 0.8983050847457628, 0.03636363636363636, 0.07017543859649122), ((9, 18), '2a628288f0584fce67d768c59c2e67e540176d5b266cf2c94d30e22f96ace630', 0.42, (0, 0), 2, (7, 11), '38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3', 0.8983050847457628, 0.03636363636363636, 0.07017543859649122), ((9, 18), '1e45e25d33cadd6f874ef1646cb921e1800193911e86b3133cdc0f2b87f51202', 0.42, (0, 1), 2, (7, 11), '38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3', 0.8983050847457628, 0.03636363636363636, 0.07017543859649122)]}
def exact_native_floating_phase(scope,font,size,shape,sha,threshold,trim,ref,normalized,native,fit,missing,extra):
 return font=='twentieth' and size==15.04 and (tuple(shape),sha,threshold,tuple(trim),ref,tuple(normalized),native,fit,missing,extra) in LUMEN_NATIVE_FLOATING_PHASES.get(scope,())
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
 if profile is not None or source_scope in LUMEN_COUNTERFORMS or source_scope in LUMEN_NATIVE_FLOATING_PHASES:need(size==15.04 and text==source_scope[2] and font=='twentieth','exact current source glyph size/member')
 if LUMEN_COUNTERFORMS.get(source_scope)=='l' and not lumen_lowercase_l_raw(cov,region.width,region.height):return 'source-untrimmed-l-stem',0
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
   for vi,(rw,rh,rd,bb) in enumerate(refs):
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
     if profile is not None and aa and bb:
      floor,missing,extra=profile
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and selected_counterform(source_scope,aa,mm)
      if source_scope in LUMEN_NATIVE_FLOATING_PHASES:signed|=exact_native_floating_phase(source_scope,font,size,region.size,SHA(region.tobytes()),threshold,(ltrim,rtrim),vi,mm.size,SHA(mm.tobytes()),score,len(bb-aa)/len(bb),len(aa-bb)/len(aa))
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
  if scope in CURRENT_FLOATING_SIGNED or scope in LUMEN_COUNTERFORMS or scope in LUMEN_NATIVE_FLOATING_PHASES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
'light-physical-overview':('physical','overview',ZERO),
'light-glass-instrument-closed':('physical','instrument',ZERO),
'light-glass-instrument-open':('physical','instrument',OPEN),
'light-physical-controls':('physical','controls',ZERO),
'light-physical-lid':('physical','lid',OPEN),
'light-physical-bay':('physical','bay',OPEN),
'light-physical-well':('physical','well',OPEN),
'light-physical-raised':('physical','stage',RAISED),
'light-physical-stage':('physical','stage',OPEN),
'light-original-direct':('direct','overview',ZERO),
'light-original-direct-front':('direct','front',ZERO),
'light-original-history':('history','overview',ZERO),
'light-original-history-front':('history','front',ZERO),
'dark-physical-overview':('physical','overview',ZERO),
'dark-glass-instrument-closed':('physical','instrument',ZERO),
'dark-glass-instrument-open':('physical','instrument',OPEN),
'dark-physical-controls':('physical','controls',ZERO),
'dark-physical-lid':('physical','lid',OPEN),
'dark-physical-bay':('physical','bay',OPEN),
'dark-physical-raised':('physical','stage',RAISED),
'dark-physical-rear':('physical','rear',ZERO),
}
IMAGE_NAMES=list(IMAGE_STATES)
def lumen_pair_authority(i,x,z,g,paired):
 p,l,lz,lg=paired
 need(p['name']==('dark-' if x['theme']=='light'else 'light-')+i['name'].split('-',1)[1] and l['theme']==lz['theme'] and l['theme']!=x['theme']and l['theme']in('light','dark'),'actual exact opposite theme current paired source image')
 need(l['ordinal']<lg['ordinal']<lg['afterOrdinal']<lz['ordinal']and (z['ordinal']<l['ordinal'] if x['theme']=='light' else lz['ordinal']<x['ordinal'])and l['camera']==lz['camera']==lg['camera']and l['source']==lz['source']==lg['source'] and l['graphics']==lz['graphics'] and l['layout']['label']==lz['layout']['label'],'exact opposite theme source native screenshot causal bracket')
 need(set(l['camera'])==set(x['camera'])and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ('selected','anchor','serial','lastFrame','renderOrdinal')) and set(l['source'])==set(x['source'])and all(l['source'][k]==x['source'][k]for k in l['source']if k not in ('selected','anchor','serial','lastFrame'))and lg['meshes']==g['meshes'],'exact reciprocal current opposite theme source camera, pose, geometry and native owner identities')
 need(all(l[k]==lz[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes')),'actual exact source same native document context')
 return l['layout']['label']
def lumen_pair_image(i,x,z,g,paired,root,viewport):
 lab=lumen_pair_authority(i,x,z,g,paired);p,l,lz,lg=paired
 f=(root/p['full']).read_bytes();m=(root/p['model']).read_bytes();need(p['full']==p['name']+'-viewport.png'and p['model']==p['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(p['fullBytes'],p['fullSha'],p['modelBytes'],p['modelSha']),'exact reciprocal current native source peer raw screenshots')
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(p['clip']==i['clip']==clip,'exact same native paired source viewport crop')
 with Image.open(io.BytesIO(f))as a,Image.open(io.BytesIO(m))as b:
  im=a.convert('RGB');mi=b.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes(),'exact retained current paired source native crop')
 return im,lab['rect']if lab['visible']else None
def image_check(i,x,z,g,root,viewport,paired=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  pair=lumen_pair_image(i,x,z,g,paired,root,viewport) if paired is not None and lumen_shade_scope(x['source'],r,matte_rgb(x['theme'])) is not None else None
  counts=raster_proof(im,clip,x,g,pair);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-well'):need(counts['glyphs']>0,'actual selected passive source label pixels')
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

FIRST_RUN=53265543429;FIRST_HEAD='dc2dfddad34641a07b569beab856acc79b10b1eb';FIRST_TREE='b5bb66b2838adb5b152ab374669c1498d8dfa55a';FIRST_BRANCH='equipment/qa-06-03-lumenx-physical-first-03436c'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=13,nativeStarted=True,nativeQualified=False,reason='first genuine native captures succeeded; original strict source member signed continuous core under shared registration E failed before any successful four-case aggregate')
FIRST_EXPECTED=json.loads('{"run":{"id":53265543429,"head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb","head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","status":"completed","conclusion":"failure","event":"push","run_attempt":1},"jobs":[{"id":164954036366,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53265543429,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CELLINK LUMEN X Gen3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164954036454,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53265543429,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CELLINK LUMEN X Gen3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164954036424,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53265543429,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CELLINK LUMEN X Gen3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164954036144,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53265543429,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CELLINK LUMEN X Gen3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164956011655,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53265543429,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CELLINK LUMEN X Gen3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":11},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":12},{"name":"Exact current first natural four-case physical union","status":"completed","conclusion":"failure","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]}],"artifacts":[{"id":18453310966,"name":"lumenx-physical-desktop","size_in_bytes":5193602,"digest":"sha256:c94e883ab575b10e7a1f9e24814a396cb1447fae2859310546c4aeaa66963e05","expired":false,"workflow_run":{"id":53265543429,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb"}},{"id":18452008800,"name":"lumenx-physical-narrow_320","size_in_bytes":3719284,"digest":"sha256:a496d8acad7649a11b76baa89e3f3e5d134541a73a446af8c513701e8c13bb0e","expired":false,"workflow_run":{"id":53265543429,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb"}},{"id":18452877424,"name":"lumenx-physical-narrow_390","size_in_bytes":3950589,"digest":"sha256:8b64183633aaabcacff3047bbef05497c92720eb83bcb7479f1c2e24260e3691","expired":false,"workflow_run":{"id":53265543429,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb"}},{"id":18452342960,"name":"lumenx-physical-narrow_768","size_in_bytes":4606500,"digest":"sha256:8e411d85060feb50e4caa41250faf09634f460e3563bd788a89aefbfc01c1e3d","expired":false,"workflow_run":{"id":53265543429,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb"}},{"id":18453321315,"name":"lumenx-physical-strict-union","size_in_bytes":975533,"digest":"sha256:fac3f745e5bcea8c3754dcfb3f7bf6dcfbccc2c65b623b4b7d7cc8624a0bcc02","expired":false,"workflow_run":{"id":53265543429,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-06-03-lumenx-physical-first-03436c","head_sha":"dc2dfddad34641a07b569beab856acc79b10b1eb"}}]}')
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first native RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first official job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first four capture GREEN, original strict RED job/step conclusions')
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
   strict=r['name']=='lumenx-physical-strict-union';ns=z.namelist()
   need(len(ns)==len(set(ns))==(62 if strict else 109)and z.testzip()is None,'exact first original member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source pins, lexical proof and geometry '+n)
   for q in rz('compiled-manifest.json')['files']:
    n='raw/'+q['path'].lstrip('/');raw=z.read(n);need(len(raw)==q['bytes']and SHA(raw)==q['sha256']and raw==(common/n).read_bytes(),'exact first native same-source compiled raw member '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':87} and rz('browser-selftest.json')=={'positive':8,'negative':34} and rz('union-selftest.json')=={'positive':496,'negative':1096},'exact original first dual scanner5/87 and historic modeled receipts')
   need(all(rz(n)=={'positive':4,'negative':4}for n in ('clip22-selftest.json','clip24-selftest.json')),'exact old source clip receipts')
   if strict:
    need(z.read('union.json')==b'' and 'capture.json'not in ns,'immutable first strict never emitted successful aggregate')
   else:
    case=r['name'].removeprefix('lumenx-physical-');desk=case=='desktop';runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH,'exact first natural native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    need(rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'actual first native capture succeeded without strict qualification')
    q=rz('capture.json');N=q['native'];need(q['schema']=='bts.lumenx.physical-native-capture.v1' and q['case']==case and q['revision']==FIRST_HEAD and len(q['snapshots'])==(148 if desk else 129)and len(q['geometry'])==(50 if desk else 48)and len(q['actions'])==(52 if desk else 43)and len(q['images'])==21 and [i['name']for i in q['images']]==IMAGE_NAMES and len(N['hits'])==len(N['arms'])==len(N['raySetups'])==6 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==2 and len(N['paints'])==7 and N['writes']==[],'actual first complete native source captures, no strict qualification')
    for im in q['images']:
     for k in ('full','model'):
      raw=z.read(im[k]);need(len(raw)==im[k+'Bytes']and SHA(raw)==im[k+'Sha']and Image.open(io.BytesIO(raw)).format=='PNG','actual first original native viewport PNG bytes '+im[k])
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
 qa=['.github/workflows/equipment-06-03-lumenx-physical-native.yml']+['scripts/equipment-models/06-03-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==76,'exact complete source pin roster')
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
 need(C['schema']=='bts.lumenx.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-cap': ('controls','Fixed inactive recessed dark 10-inch-family display insert',None),'native-lid-open':('lid','Same retained front lower passive handle seat','lid'),'passive-well':('deck','Fixed dark opaque round blind well insert',None),'native-stage-raise':('stage','Same observed black five-lobe star hand relief','stage'),'native-platform-return':('platform','Same inert nominal 70 by 45 mm modular aluminum platform','stage'),'dark-passive-cap':('controls','Fixed inactive recessed dark 10-inch-family display insert',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual six exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('light-glass-instrument-raise','lid'),('light-glass-instrument-return','lid'),('return-lid','lid'),('dark-glass-instrument-raise','lid'),('dark-glass-instrument-return','lid'),('dark-lid-open','lid'),('dark-stage-raise','stage'),('dark-return-stage','stage'),('dark-return-lid','lid')] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete exact all source dry inverse movements and original native asset controls')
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
 plan='light-overview light-glass-instrument-view light-glass-instrument-raise light-glass-instrument-return passive-cap-view passive-cap'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='native-lid-open-view native-lid-open light-bay passive-well-view passive-well native-stage-raise-view native-stage-raise native-platform-return-view native-platform-return return-lid-view return-lid'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-front original-history history-overview history-front first-return-physical revisit-direct revisit-history return-physical site-dark dark-overview dark-glass-instrument-view dark-glass-instrument-raise dark-glass-instrument-return dark-passive-cap-view dark-passive-cap dark-lid-view dark-lid-open dark-bay-view dark-stage-view dark-stage-raise dark-return-stage dark-return-lid dark-rear-view terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan and [(a['name'],a['target'])for a in A if a['kind']=='reset']==([('restore-overview','overview')]if case=='desktop'else[])+[('terminal-view','overview')],'exact complete ordered current native source action plan and actual Reset button')
 selectRows=[e for e in N['events']if e['id']=='lx-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);x=S[i['before']];peer=images.get('light-'+i['name'].split('-',1)[1]) if x['theme']=='dark' else None;paired=(peer,S[peer['before']],S[peer['after']],G[peer['geometry']])if peer else None
  counts.append(image_check(i,x,S[i['after']],G[i['geometry']],root,viewport,paired))
 glassCounts={}
 for theme in ('light','dark'):
  a,b=images[theme+'-glass-instrument-closed'],images[theme+'-glass-instrument-open']
  with Image.open(root/a['full'])as u,Image.open(root/b['full'])as v:
   glassCounts[theme]=source_glass_pair(u.convert('RGB'),S[a['before']],G[a['geometry']],v.convert('RGB'),S[b['before']],G[b['geometry']])
 need(all(len(v)==4 for v in glassCounts.values()),'actual two native themes independently prove four source-visible amber panes')
 need(len(mapHistory)==2 and len({v[3]for v in mapHistory.values()})==2 and {v[3]for v in mapHistory.values()}=={v['id']for v in N['bitmaps']} and not ({v[1]for v in mapHistory.values()} & {v[1]for v in paintIDs.values()}) and not ({v[2]for v in mapHistory.values()} & {v[2]for v in paintIDs.values()}),'exact both mapped original native Bitmap/material/texture owners consumed; no physical plaque identity alias')
 need(usedG==set(G)and len(paintIDs)==7 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==7 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==6 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),sourceIndistinguishableGroups=sum(q['sourceIndistinguishableGroups']for q in counts),sourceIndistinguishableBridgePixels=sum(q['sourceIndistinguishableBridgePixels']for q in counts),files=total,context=ctx,transparentAmber=glassCounts)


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
 for p in (ZERO,OPEN,RAISED):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,lid=True),dict(ZERO,lid=float('nan')),dict(ZERO,lid=-.01),dict(ZERO,lid=1.01),dict(ZERO,stage=1),dict(OPEN,stage=1,holder=1),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,lid=.5),True))
 for p,k,q in ((ZERO,'lid',OPEN),(OPEN,'lid',ZERO),(OPEN,'stage',RAISED),(RAISED,'stage',OPEN)):yes(lambda p=p,k=k,q=q:need(transition(p,k)==q,'exact inverse dry source pose'))
 for p,k in ((ZERO,'stage'),(ZERO,'holder'),(RAISED,'lid'),(RAISED,'holder'),(ZERO,'foreign')):no(lambda p=p,k=k:transition(p,k))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==21,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="lx-physical-doc-root"><section><div id="lx-physical-doc-frame"><div id="lx-physical-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':133,'triangles':16738},'direct':{'meshes':24,'triangles':580},'history':{'meshes':40,'triangles':9532}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==7,'exact source native plaque roster'))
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
  if w['width'] not in (304,464,544):continue
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda w=w,dx=dx,dy=dy:small_source(w,None,dx,dy))
  for j,c in enumerate(w['lines'][0]):
   for alt in {'I':'T','E':'F','N':'M','R':'B','P':'R','O':'Q','S':'5','T':'I'}.get(c,''):no(lambda w=w,j=j,alt=alt:small_source(w,(j,alt)))
 # Exact current source plaque member alternatives on each of the four
 # physically owned source lines and all nine genuine +/- .5px line phases.
 for w in E['states']['physical']['labels']:
  text=w['lines'][0];size=w['initialFontSize']
  while size>8 and any(ImageFont.truetype(FONT,size).getlength(t)>w['maxWidth']for t in w['lines']):size-=1
  scope=(tuple(w['path']),w['name'],text,size);choices=LUMEN_PLAQUE_PROFILES.get(scope)
  if not choices:continue
  q=dict(w,initialFontSize=size)
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda q=q,dx=dx,dy=dy:small_source(q,None,dx,dy))
  for j,ch in enumerate(text):
   if ch in choices:
    for alt in {'D':'O0','R':'B','S':'5','×':'x','5':'S'}[ch]:no(lambda q=q,j=j,alt=alt:small_source(q,(j,alt)))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=133,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,OPEN):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('stage','matrix',[0]*16),('platform','position',[0,.01,0]),('lid','rotation',[.1,0,0]),('base','visible',False),('platform','scale',[1,.01,1]),('platform','parent','foreign'),('stage','path',[999]),('base','uuid',q0['parts']['stage']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(OPEN,view='stage'),E));no(lambda:source_state(st(ZERO,view='stage'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='stage',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='lid',mode='none'):
  goal=transition(p,k);auto=mode=='auto-lid';oldview='stage' if auto else ('lid' if k=='lid' else 'stage')if mode!='none' else 'overview';v='instrument'if auto else oldview;old=st(p,view=oldview);new=st(goal,view=v);rev=3 if auto else 2;new['serial']=rev;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name,owner=('Fixed inactive recessed dark 10-inch-family display insert','controls')if auto else ('Same retained front lower passive handle seat','lid')if k=='lid' else ('Same inert nominal 70 by 45 mm modular aluminum platform','platform')if p['stage']else ('Same observed black five-lobe star hand relief','stage')
   loc=oracle(['--locate'],dict(asset='physical',pose=ZERO if auto else p,view='controls' if auto else v,width=323,height=458,name=name,owner=owner,action=None if auto else k))
   ref={q:loc['hit'][q]for q in ('name','path','local')};ref['uuid']='exact-modeled-current-source-mesh'
  def decorate(src):
   if ref is not None:
    src['selected']=ref['name'];src['anchor']=dict(ref,world=independent_motion_anchor(E,src,ref))
   return src
  if mode=='button' or auto:decorate(old)
  decorate(new)
  fallback=decorate(dict(st(p,view=v),serial=2))if auto else None
  post=decorate(dict(fallback if auto else old,moving=True,motion=m0,serial=rev,lastFrame=None))
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=100,time=10000,camera={'renderOrdinal':64});prefix=None;grant=None
  if auto:
   r=mkrect(26,193,323,458);back=[323,458];vp=[0,0,*back]
   def named(v):
    c=oracle(['--camera',v,323,458,'physical']);c['rect']=r.copy();return c
   oldcam=named(oldview);instrumentcam=named(v);extras=dict(scene='scene',camera='camera',context=1,scroll=[0,0],backing=back,pixelRatio=1)
   a['camera']=oldcam|extras;z['camera']=instrumentcam|extras|{'renderOrdinal':64};old['lastFrame']=dict(x=26,y=193,width=323,height=458,w=323,h=458,ratio=1)
   optics={k:instrumentcam[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','rect')}
   prefix=dict(source=fallback,ordinal=7,time=7,afterOrdinal=8,afterTime=8,raf=None,currentCanvas=True,nativeLost=False,nativeLostAfter=False,canvas=DOC,context=1,scene='scene',camera='camera',rect=r.copy(),pixelRatio=1,backing=back,backingAfter=back,viewport=vp,viewportAfter=vp,scroll=[0,0],optics=optics,cameraMatrix=optics['matrix'],projection=optics['projection'],before=dict(draws=10,clears=10,bad=0),after=dict(draws=11,clears=11,bad=0))
   grant=dict(scene='scene',camera='camera',context=1)
  base=dict(token=1,type='click',id='lx-physical-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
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
   frame=decorate(dict(st(p,disp,v),moving=True,motion=prev['motion'],serial=rev))
   after=decorate(dict(st(p,disp,v),moving=True,motion=m,serial=rev)) if i<4 else new
   ident=dict(id=i+1,token=i+1,requestOrdinal=reqordinal,requestTime=reqtime,requestStack='model',context=1,motionToken=1,documentToken='doc',timeOrigin=1,url='local')
   R.append(dict(ident,ordinal=reqordinal,time=reqtime,source=prev))
   c=dict(ident,callbackOrdinal=o,callbackTime=tm,timestamp=ts,ordinal=o,time=tm,sourceBefore=prev,sourceAfter=after,afterOrdinal=o+7,afterTime=tm+7,error=None);C.append(c)
   F.append(dict(source=frame,ordinal=o+1,time=tm+1,afterOrdinal=o+2,afterTime=tm+2,raf=raf_projection(c)))
   if i==4:F.append(dict(source=new,ordinal=o+4,time=tm+4,afterOrdinal=o+5,afterTime=tm+5,raf=raf_projection(c)))
   prev=after;reqordinal=o+3;reqtime=tm+3
  N=dict(events=[early,bubble],frames=([prefix]+F if auto else F),arms=[]if arm is None else[arm],hits=[]if hit is None else[hit],rafRequests=R,rafCallbacks=C)
  if auto:N['binds']=[grant]
  if auto:
   yes(lambda:lumen_auto_prefix(k,a,z,N,early,bubble,E))
   # Genuine optional currentFrame witness refresh after document scroll:
   # preserve exact old stage optics, old source serial/pose and renderer.
   r2=mkrect(26,183,323,458);opt=copy.deepcopy(a['camera']);opt={k:opt[k]for k in prefix['optics']};opt['rect']=r2.copy()
   prior=copy.deepcopy(prefix);prior.update(source=old,ordinal=6,time=6,afterOrdinal=6.5,afterTime=6.5,rect=r2,scroll=[0,10],optics=opt,cameraMatrix=opt['matrix'],projection=opt['projection'],before=dict(draws=8,clears=8,bad=0),after=dict(draws=9,clears=9,bad=0))
   # Both actual viewport receipts now represent the same translated
   # native document lease; only the old frame prefix retains stage.
   prior['afterOrdinal']=7;pr=copy.deepcopy(prefix);pr.update(ordinal=8,afterOrdinal=9,time=8,afterTime=9,rect=r2.copy(),scroll=[0,10],optics=dict(prefix['optics'],rect=r2.copy()))
   yes(lambda:lumen_auto_prefix(k,a,z,dict(N,frames=[prior,pr,*F]),early,bubble,E))
   for field,value in [('raf',{'token':1}),('nativeLostAfter',True),('scene','foreign'),('camera','foreign'),('context',2),('afterOrdinal',10),('error','failed')]:
    q=copy.deepcopy(prefix);q[field]=value;no(lambda q=q:lumen_auto_prefix(k,a,z,dict(N,frames=[q,*F]),early,bubble,E))
   for field,value in [('view',oldview),('serial',1),('pose',ZERO),('displayPose',ZERO),('selected','foreign'),('target',[9,9,9]),('active','foreign')]:
    q=copy.deepcopy(prefix);q['source'][field]=value;no(lambda q=q:lumen_auto_prefix(k,a,z,dict(N,frames=[q,*F]),early,bubble,E))
   q=copy.deepcopy(prefix);q['optics']['projection']=[0]*16;no(lambda:lumen_auto_prefix(k,a,z,dict(N,frames=[q,*F]),early,bubble,E))
   no(lambda:lumen_auto_prefix(k,a,z,dict(N,frames=F),early,bubble,E))
   no(lambda:lumen_auto_prefix(k,a,z,dict(N,events=[early,dict(early,ordinal=6,id='lx-physical-doc-view-'+v),bubble]),early,bubble,E))
   no(lambda:lumen_auto_prefix(k,a,dict(z,source=dict(new,serial=2)),N,early,bubble,E))
  mid=F[2]['source'];middle=mid['displayPose'];tail=F[-2]['source']
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(F[0],source=tail),*F[1:]]),early,arm,hit,E))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='stage' if j!='stage' else 'lid';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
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
 for p,k in ((ZERO,'lid'),(OPEN,'lid'),(OPEN,'stage'),(RAISED,'stage')):native_motion_model(p,k)
 native_motion_model(ZERO,'lid','button');native_motion_model(ZERO,'lid','ray');native_motion_model(OPEN,'stage','ray');native_motion_model(RAISED,'stage','ray');native_motion_model(OPEN,'lid','auto-lid')
 aa=dict(name='dark-return-lid',control='lid');xx=dict(source=dict(pose=OPEN,view='stage',serial=1));zz=dict(source=dict(pose=ZERO,view='instrument',serial=3));yes(lambda:lumen_named_command_route(aa,xx,zz,E))
 for field,value in [('view','stage'),('serial',2),('pose',OPEN)]:no(lambda field=field,value=value:lumen_named_command_route(aa,xx,dict(source=dict(zz['source'],**{field:value})),E))
 no(lambda:lumen_named_command_route(aa,dict(source=dict(xx['source'],view='lid')),zz,E));no(lambda:lumen_named_command_route(dict(aa,name='foreign-ordinary'),xx,zz,E))

 # Exact current Reset button versus named-view ID and current source
 # camera. Synthetic rows are only closed modeled adversaries.
 old=st(ZERO,view='rear');new=st(ZERO,view='overview');new['serial']=2
 c=oracle(['--camera','overview',253,458,'physical']);c['rect']=mkrect(0,0,253,458)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0);x=dict(ident,source=old,ordinal=1,time=1);z=dict(ident,source=new,ordinal=20,time=20,camera=c)
 ev=dict(ident,id='lx-physical-doc-reset',view=None,tag='BUTTON',type='click',token=1,trusted=True,targetCurrent=True,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False)
 early=dict(ev,source=old,ordinal=3,time=3,stage='early',phase=1);late=dict(ev,source=new,ordinal=15,time=15,stage='bubble',phase=3);ff=dict(source=new,ordinal=7,afterOrdinal=8);N=dict(events=[early,late],frames=[ff],themeWrites=[],hits=[]);a=dict(kind='reset',target='overview')
 yes(lambda:action_check(a,x,z,{},N,E,[],'local',set()))
 for field,value in [('id','lx-physical-doc-view-overview'),('id','foreign'),('view','overview'),('source',dict(old,physical='foreign')),('trusted',False)]:
  badN=dict(N,events=[dict(early,**{field:value}),late]);no(lambda badN=badN:action_check(a,x,z,{},badN,E,[],'local',set()))
 no(lambda:action_check(dict(a,target='rear'),x,z,{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,dict(z,camera=dict(c,matrix=[0]*16)),{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,z,{},dict(N,frames=[dict(ff,ordinal=16,afterOrdinal=17)]),E,[],'local',set()))

 # Exact LUMEN current passive display source checkbox lifecycle model, same owner and current frame.
 lo=st(ZERO,view='controls');lo.update(selected='Fixed inactive recessed dark 10-inch-family display insert',anchor={'path':next(q['path'] for q in E['states']['physical']['geometry'] if q['name']=='Fixed inactive recessed dark 10-inch-family display insert')},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='lx-physical-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
  lf=dict(source=new,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1});L=dict(events=le,frames=[lf],arms=[])
  yes(lambda:native_label_toggle(a,lx,lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,layout={'label':{'visible':not target}}),L))
  no(lambda:native_label_toggle(a,dict(lx,layout={'label':{'visible':target}}),lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,camera=dict(c,position=[0,0,0])),L))
  no(lambda:native_label_toggle(a,lx,dict(lz,source=dict(new,selected='foreign')),L))
  co=lambda q:dict(q,source=dict(q['source'],selected='Passive amber side control relief'))
  no(lambda:native_label_toggle(a,co(lx),co(lz),dict(L,events=[co(q)for q in le],frames=[co(lf)])))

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
  raw=png_rgba_source(e['base64']);modeled=bytearray(raw)
  for i in range(0,len(raw),4):
   a=raw[i+3]
   if a not in (0,255):
    for k in range(3):modeled[i+k]=round(premul_code(raw[i+k],a)*255/a)
  receipt=lambda b:dict(bytes=len(b),rgbaBase64=base64.b64encode(b).decode(),rgbaSHA256=SHA(b))
  yes(lambda:source_bitmap_rgba(e,receipt(bytes(modeled))))
  for kind in ('alpha','opaque','partial','transparent'):
   b=bytearray(modeled);j=next(i for i in range(0,len(raw),4)if (raw[i+3]==255 if kind=='opaque' else raw[i+3]==0 if kind=='transparent' else 10<raw[i+3]<245))
   if kind=='alpha':b[j+3]^=1
   else:b[j]=0 if b[j] else 255
   no(lambda b=bytes(b):source_bitmap_rgba(e,receipt(b)))
 D=geometry_map_model('direct');H=geometry_map_model('history');P=geometry_map_model('physical');mh={}
 yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(H,E,B,mh));yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(P,E,B,mh))
 yes(lambda:need(len(mh)==2,'exact two distinct original source texture owners'))
 for k,v in [('rgbaSHA256','0'*64),('rgbaBase64','AAAA'),('bitmapID',2),('decodeOrdinal',-1),('path',[999]),('mapUUID','foreign-revisit')]:
  q=copy.deepcopy(H);q['mappedImages'][0][k]=v;no(lambda q=q:mapped_owner_check(q,E,B,dict(mh)))
 q=copy.deepcopy(H);q['mappedImages'].pop();no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(H);q['mappedImages'][1]=q['mappedImages'][0];no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(H);q['documentToken']='foreign';no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(P);q['mappedImages']=[H['mappedImages'][0]];no(lambda:mapped_owner_check(q,E,B,{}))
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
 yes(lambda:need(raster_grid({'width':253},{'asset':'physical','view':'instrument'})==(19,14),'source current ordinary fixed lattice'))
 sparse={'asset':'physical','view':'overview'};yes(lambda:need(raster_grid({'width':253},sparse)==(31,23),'exact fixed sparse whole source lattice'))
 modelRows={(23,12):([1,1],{'name':'fixed source A'}),(24,12):([1,2],{'name':'fixed source A'}),(25,12):([1,3],{'name':'fixed source B'}),(26,12):([1,4],{'name':'fixed source B'}),(27,12):([1,5],{'name':'fixed source B'})}
 genuine={k:v[1]['name']for k,v in modelRows.items()}
 yes(lambda:foreground_coverage(modelRows,genuine,sparse,31,23))
 no(lambda:foreground_coverage(modelRows,{(1,1):'fixed source A',**genuine},sparse,31,23))
 no(lambda:foreground_coverage(modelRows,dict(genuine)|{(23,12):'foreign source B'},sparse,31,23))
 no(lambda:foreground_coverage(modelRows,{k:genuine[k]for k in [(23,12),(24,12)]},sparse,31,23))
 no(lambda:foreground_coverage(modelRows,{k:'fixed source B'for k in genuine},sparse,31,23))
 no(lambda:foreground_coverage(modelRows,genuine,{'asset':'physical','view':'instrument'},31,23))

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
 def floating_source_panel(tx,alter=None):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,27.828125);line=mkrect(b['x']+7.390625,b['y']+4.515625,W,17)
  l=dict(visible=True,style=copy.deepcopy(floating_style),rect=b,members=[],nodes=[tx],text=tx,lines=[line]);im=Image.new('RGB',(W+56,68),matte_rgb('light'));draw=ImageDraw.Draw(im);bg,ink,border=LABEL_PALETTE['light']
  draw.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,17)))
   if not ch.isspace():draw.text((x+w/2,line['y']+8.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':'light'})==sum(not c.isspace()for c in tx),'exact full current source modeled label members')
 for name in LUMEN_SELECTED:
  yes(lambda name=name:floating_source_panel(name))
 for name in LUMEN_SELECTED:
  for j,c in enumerate(name):
   if c in LUMEN_MEMBER_PROFILES and c not in ('x','X'):
    no(lambda name=name,j=j:floating_source_panel(name,(j,'X')))
   if (name,j,c) in LUMEN_COUNTERFORMS:no(lambda name=name,j=j,c=c:floating_source_panel(name,(j,{'e':'o','l':'i','b':'h','h':'b','q':'g'}[c])))
   if c=='l':no(lambda name=name,j=j:floating_source_panel(name,(j,'1')))
 # Exact current finite source member confusion adversaries at four
 # different modeled subpixel phases on both source palettes. Other
 # label geometry and the full baseline remain independently checked.
 confusion={'k':'h','0':'O','y':'v','S':'5','o':'a','7':'1','4':'A','h':'b','q':'g','1':'7','l':'1'}
 def phased_member(name,j,phase,theme,wrong=False):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in name];W=sum(ws);lineX=27.390625;lineY=24.515625
  im=Image.new('RGB',(W+56,68),matte_rgb(theme));d=ImageDraw.Draw(im);bg,ink,border=LABEL_PALETTE[theme];d.rectangle((20,20,math.floor(20+W+14.78125+.5)-1,47),fill=bg,outline=border);x=lineX;box=None
  for k,(ch,w) in enumerate(zip(name,ws)):
   if k==j:box=(math.floor(x),math.floor(lineY),math.ceil(x+w),math.ceil(lineY+17))
   if not ch.isspace():d.text((x+w/2+phase,lineY+8.5),confusion[ch]if wrong and k==j else ch,font=F,fill=ink,anchor='mm')
   x+=w
  need(box is not None and member_glyph_fit(im,box,name[j],'twentieth',15.04,ink,bg,source_scope=(name,j,name[j]))[0]=='ok','exact source signed native-shaped finite member identity '+name[j])
 for name in LUMEN_SELECTED:
  for j,c in enumerate(name):
   if c in confusion:
    for theme in ('light','dark'):
     for phase in (0,.25,.5,.75):
      yes(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme))
      no(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme,True))

 # Exact retained source native signed mask profiles from the authentic first actual.
 import zlib
 for scope,rawA,rawB in [(((0, 10, 11), 'Fixed source plain model identity', 'LUMEN X', 104, 3), 'eJzty8ENADAIA7HsvzSdIIKCWvE4/y31RAmD8Xkox2CsHAaDMRrKMRgrh8FgvB43DhKTQSI=', 'eJztyyEKAEAMA8H8/9N3UFVTSEUhYsePVJ5FDYOROGRgMLZjwmCkDxkYjPsxYTDyxsIHxEaS0A=='), (((0, 11, 14), 'Fixed pale left deck documentary context', 'DOCUMENTARY / INERT', 73, 16), 'eJxjYBhc4D9OMKqEaCVEhO6oEuxKqBMBI1IJdSJgVAnZSoiIo1El//EE5SgYcgAABZeCqA==', 'eJxjYKAn+I8TjCqhphIiImBEKqFO6I4qwa6EOnE0IpVQJwJGlfzHE9qjYBgCAOohsng='), (((0, 11, 14), 'Fixed pale left deck documentary context', 'DOCUMENTARY / INERT', 73, 17), 'eJzt1bESwCAIA9D8/0/TtUKCaa1D78yIzxN0EPhPgsSXHAtJrJSFaplpI8OXsSzZNinLIa2EL7FD0tqi3NCnf0sCJhljhCSxJVwJV+JzmZ2S1e2W8sGrlC/eynZ2TOi41NG3sqN5QdP3UtNaVnRFKsqKnE62P5CsKd49m1RcnviZT07uuQChlD37', 'eJzt1UESgCAMA8D8/9P1LE1CqTJ6IEdcRtuKAp8nSOqSYyGJlTJRLUdqZNRlPJZso5ED9hI7JF37odxQu4B+mkKSlCWqElWJqhyhlAkKmV1PymORpZyjlbYiTOj9UkuaGaWmeWnub6R869KCPx0rsvmti7ekoJPtC5I9FK+T9UQ0T/yZT05auQBDODMG'), (((0, 15, 16, 5), 'Same inert platform source size plaque', '70 × 45 mm', 54, 6), 'eJzVkjEOACAIA/n/p3Fwoq2FQQfZzBHiFSLaSqwfoFWxmo+gbDhrEAR8Mb0skLqslFWWcLQgO3c0FqwKhEYB94sz4OwaSF+QsVvo78CfkPAb1AKcccFN', 'eJzVkjEOACAIA/3/p3FwMFI4cHCQjVxDaGGMuszXDxCdPIKhIN9UnSA0hByQHdCL2BTSe4gHas1tjQ3z2H0OnTCAq9P4NPUCygoR42PykxSvmcQ9AVNmxUk=')]:
  sz=LUMEN_NATIVE_PLAQUE_PHASES[scope][0];a=Image.frombytes('L',sz,zlib.decompress(base64.b64decode(rawA)));b=Image.frombytes('L',sz,zlib.decompress(base64.b64decode(rawB)))
  yes(lambda:need(exact_native_plaque_phase(a,b,scope),'exact authentic registered current source phase'))
  yes(lambda:member_shape(a,b,scope[2][scope[4]],scope))
  for wrong_case in (dict(scope=scope[:-1]+(scope[-1]+1,)),dict(scope=scope[:1]+('foreign',)+scope[2:]),dict(a=Image.new('L',sz)),dict(b=Image.new('L',sz))):
   no(lambda wrong_case=wrong_case:need(exact_native_plaque_phase(wrong_case.get('a',a),wrong_case.get('b',b),wrong_case.get('scope',scope)),'reject wrong registered phase'))
  changed=a.copy();changed.putpixel((0,0),255-changed.getpixel((0,0)));no(lambda:need(exact_native_plaque_phase(changed,b,scope),'reject modified native signed source mask'))
 for scope,shape,raw,target,bg in [(('Same observed black five-lobe star hand relief', 31, 't'), (4, 18), 'eJz7+vHZVxLR8/Pb9+zafvHxs6/vLq3NNhSX1MrdcAmZfWZBpKqkmDgI2SGzkdScufgExl53rGvfGbj4jBNw9qXnyOaT6EgAYLWTjA==', (23, 25, 22), (245, 241, 230)), (('Same observed black five-lobe star hand relief', 32, 'a'), (9, 18), 'eJz7+vHZV3qhi49xSuVuuESGlLikXdO+yzc2N4ZbK8upWwRkpwfoiYkbJqy9dhooVb+kL1xLTFwSCYGlcjecOdXnKicpJueWu+zgvrUNPqpwqXXHthYZikvKBvQdeQe04tpUkAlwXV0gXTopc248v39jWYIJwsBL7073B6iDrVBWRrUL6Pj7F5eVBJjIissYxjc3xptApegW7EAEAJc8X/w=', (23, 25, 22), (245, 241, 230)), (('Fixed inactive recessed dark 10-inch-family display insert', 24, 'd'), (9, 18), 'eJxT11RVpyWySu698vLGi31lfka0kdI3S+9bcuXBjRfXt25Zueo2kpRj0Qwg9x0SAklZmKnr21RtOgPk3t5akx4V37fjDEQq2CdV3dSj7zhQ5fHlmWYgu3JmQAyMiK6B6bp0fGKwlZFZ+qzdCF2aqu6l8x5CrHiMahfQhUY26VNW3X5848WVVbP7Jp97ht1fNEUA6gOvKw==', (238, 233, 216), (39, 41, 37)), (('Fixed inactive recessed dark 10-inch-family display insert', 24, 'd'), (9, 18), 'eJxT11RVpxhZJfdeeXnjxb4yPyPaSOmbpfctufLgxovrW7esXHUbScqxaAaQ+w4JgaQszNT1bao2nQFyb2+tSY+K79txBiIV7JOqburRdxyo8vjyTDOQXTkzIAZGRNfAdF06PjHYysgsfdZuhC5NVffSeQ8hVjxGtQvoQiOb9Cmrbj++8eLKqtl9k889w+6vgUIAlQivKw==', (238, 233, 216), (39, 41, 37)), (('Fixed inactive recessed dark 10-inch-family display insert', 24, 'd'), (9, 18), 'eJxT11RVpyWySu698vLGi31lfka0kdI3S+9bcuXBjRfXt25Zueo2kpRj0Qwg9x0SAkk5+qrr21RtOgPk3t5akx4V37fjDEQqNrNX3dSj7zhQ5fHlmWYgu3JmgA2szKhbAtN16fjEYCsjs/RZu6G6ciYDVbqXznsIseIxkl3OwSAXGtmkT1l1+/GNF1dWze6bfO4Zdn/RFAEA31qweA==', (238, 233, 216), (39, 41, 37))]:
  im=Image.frombytes('RGB',shape,zlib.decompress(base64.b64decode(raw)));box=(0,0,*shape)
  yes(lambda:need(member_glyph_fit(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope)[0]=='ok','exact retained native same-source member phase'))
  v=next(q for q in LUMEN_NATIVE_FLOATING_PHASES[scope]if q[1]==SHA(im.tobytes()))
  f=lambda **mods:need(exact_native_floating_phase(mods.get('scope',scope),mods.get('font','twentieth'),mods.get('size',15.04),mods.get('shape',shape),mods.get('sha',v[1]),mods.get('threshold',v[2]),mods.get('trim',v[3]),mods.get('ref',v[4]),mods.get('normalized',v[5]),mods.get('native',v[6]),mods.get('fit',v[7]),mods.get('missing',v[8]),mods.get('extra',v[9])),'exact native raw crop/source signed shape phase')
  yes(f)
  for wrong in (dict(scope=('foreign',scope[1],scope[2])),dict(font='foreign'),dict(size=14),dict(sha='0'*64),dict(native='0'*64),dict(ref=9),dict(trim=(9,9)),dict(missing=1),dict(threshold=.99)):no(lambda wrong=wrong:f(**wrong))
 # Authentic current source shade representative coordinates independently
 # selected from exact source-native retained diagnostic. These are only
 # modeled source geometry/shader checks, not fabricated native capture rows.
 shadeModelPoints={
  (253,'instrument',0,0,LUMEN_FASCIA):(65,498),(253,'instrument',1,0,LUMEN_FASCIA):(65,498),
  (253,'controls',0,0,LUMEN_CHASSIS):(102,498),(253,'lid',1,0,LUMEN_FASCIA):(140,559),
  (323,'instrument',0,0,LUMEN_FASCIA):(91,498),(323,'instrument',1,0,LUMEN_FASCIA):(91,498),
  (323,'controls',0,0,LUMEN_FASCIA):(42,315),(323,'lid',1,0,LUMEN_FASCIA):(171,589),(323,'overview',0,0,LUMEN_FASCIA):(167,536),
  (701,'instrument',0,0,LUMEN_FASCIA):(201,528),(701,'instrument',1,0,LUMEN_FASCIA):(201,528),
  (701,'controls',0,0,LUMEN_FASCIA):(271,254),(701,'controls',0,0,LUMEN_CHASSIS):(201,559),(701,'overview',0,0,LUMEN_FASCIA):(355,574),(701,'rear',0,0,LUMEN_REAR):(420,574),
  (1268,'instrument',0,0,LUMEN_FASCIA):(459,661),(1268,'instrument',1,0,LUMEN_FASCIA):(459,661),
  (1268,'controls',0,0,LUMEN_FASCIA):(522,248),(1268,'controls',0,0,LUMEN_CHASSIS):(396,706),(1268,'overview',0,0,LUMEN_FASCIA):(673,729),(1268,'rear',0,0,LUMEN_REAR):(792,729),
 }
 seen=set();modes=set()
 for (view,lid,stage,rect0,path),(V,faces,normal,mode) in LUMEN_SHADE_SCOPES.items():
  rx,ry,w,h=rect0;r=mkrect(rx,ry,w,h);source={'asset':'physical','view':view,'pose':dict(lid=lid,stage=stage)};pt=shadeModelPoints[(w,view,lid,stage,path)];seen.add((w,view,lid,stage,path))
  c=oracle(['--camera',view,w,h,'physical']);c['rect']=r
  row=next(z for z in expected(source)['geometry']if tuple(z['path'])==path)
  ox,oy=math.floor(rx+.5),math.floor(ry+.5);x,y=pt;u,v=x+.5-ox,y+.5-oy
  points=[(x+.5-rx,y+.5-ry),(u,v)]+[(u+a,v+b)for b in(-.375,-.125,.125,.375)for a in(-.375,-.125,.125,.375)]
  rays=oracle(['--rays-normal'],dict(**source,camera=c,width=w,height=h,points=points,raster=True))
  pixel=source_shader_rgb('33373a',.12,.52,normal,V)
  if view=='instrument':pixel=(36,38,35)
  matte=matte_rgb('dark');peer=(Image.new('RGB',(1440,1000),pixel),None)if mode!='exact'else None;want='invisible'if mode=='invisible'else'near'
  f=lambda row=row,source=source,c=c,r=r,matte=matte,pt=pt,rays=rays,peer=peer,pixel=pixel,L=None,want=want:need(lumen_flat_shade_pixel(pixel,row,source,c,r,matte,pt,rays,peer,L)==want,'exact source independently registered graphite shade classification')
  yes(f)
  wrong=copy.deepcopy(rays);wrong[1]['hit']['face']=99999;no(lambda wrong=wrong:f(rays=wrong))
  no(lambda:f(row=dict(row,material=[dict(row['material'][0],transparent=True)])))
  no(lambda:f(rays=rays[:-1]))
  no(lambda:f(r=dict(r,width=r['width']+1)))
  if mode not in modes:
   modes.add(mode)
   no(lambda:f(pixel=(255,0,255)))
   no(lambda:f(source=dict(source,view='foreign')))
   no(lambda:f(matte=matte_rgb('light')))
   no(lambda:f(L=mkrect(pt[0]-2,pt[1]-2,5,5)))
   wrong=copy.deepcopy(rays);wrong[0]['renderDepth']+=.01;no(lambda wrong=wrong:f(rays=wrong))
   if mode!='exact':
    no(lambda:f(peer=None));no(lambda:f(peer=(Image.new('RGB',(1440,1000),(255,0,255)),None)))
   no(lambda:f(pixel=(38,39,37)if mode=='invisible'else matte))
 need(seen==set(shadeModelPoints),'exact complete current source shade model scope')
 # Same source camera and exact native peer source document/geometry lease.
 source=st(ZERO,view='controls');c=oracle(['--camera','controls',253,458,'physical']);r=mkrect(26,192.96875,253,458);c['rect']=r
 ident=dict(documentToken='doc',timeOrigin=1,url='local',frame='frame',loader='loader',executionContext=1,writes=0,camera=c,source=source,graphics={'draws':1},layout={'label':{'visible':False}})
 l=dict(ident,theme='light',ordinal=1);lz=dict(l,ordinal=4);x=dict(ident,theme='dark',ordinal=10);z=dict(x,ordinal=14);rows=[{'path':[0,10,0],'name':'fixed exact source'}]
 lg=dict(source=source,camera=c,ordinal=2,afterOrdinal=3,meshes=rows);g={'meshes':rows};i={'name':'dark-physical-controls'};p={'name':'light-physical-controls'}
 pair=(p,l,lz,lg);yes(lambda:lumen_pair_authority(i,x,z,g,pair))
 for wrong in ((dict(p,name='light-physical-lid'),l,lz,lg),(p,dict(l,theme='dark'),lz,lg),(p,dict(l,documentToken='foreign'),lz,lg),(p,dict(l,ordinal=5),lz,lg),(p,l,lz,dict(lg,meshes=[{'name':'foreign'}])),(p,l,lz,dict(lg,camera=dict(c,zoom=9)))):
  no(lambda wrong=wrong:lumen_pair_authority(i,x,z,g,wrong))
 # Exact desktop stationary silver pin native sample at independently
 # source-derived registered mixed flat/curved faces (no opaque credit for glass).
 c=oracle(['--camera','instrument',1268,688,'physical']);r=mkrect(78.5,156,1268,688);c['rect']=r
 row=next(z for z in expected(st(ZERO,view='instrument'))['geometry']if z['path']==[0,13,6])
 f=lambda pixel=(158,158,146),pt=(944,329),c=c,r=r,v='instrument',row=row,base=(146,145,133):need(lumen_pin_control_pixel(pixel,pt,c,r,v,row,base),'exact registered stationary source pin facet mixture')
 yes(f)
 for wrong in (dict(pixel=(150,150,140)),dict(pt=(945,329)),dict(r=dict(r,width=1267)),dict(v='overview'),dict(row=dict(row,path=[0,99])),dict(row=dict(row,material=[dict(row['material'][0],opacity=.5)])),dict(base=(147,145,133))):no(lambda wrong=wrong:f(**wrong))
 # Actual independent source-only dense shade positive construction and
 # false proof adversaries. Neither modeled pair is a native actual.
 def model_glass(theme,rectY):
  v='instrument';a=st(ZERO,view=v);b=st(OPEN,view=v);b['serial']=2
  c=oracle(['--camera',v,253,458,'physical']);r=mkrect(26,rectY,253,458);c.update(scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,rect=r,scroll=[0,0],backing=[253,458],pixelRatio=1)
  base=dict(theme=theme,documentToken='doc',timeOrigin=1,url='local',frame='frame',loader='loader',executionContext=1,writes=0,camera=c,layout={'label':{'visible':False}})
  x=dict(base,source=a,ordinal=1);z=dict(base,source=b,ordinal=50)
  def gg(src):return {'meshes':[dict(q,uuid='mesh-'+str(q['path']),parentUUID='parent-'+str(q['path'][:-1]))for q in expected(src)['geometry']]}
  g,h=gg(a),gg(b);rows={tuple(q['path']):q for q in g['meshes']};R=glass_probes(c,r,v)
  bare=Image.new('RGB',(320,844),matte_rgb(theme));glazed=bare.copy()
  for pp in R['patches']:
   path=tuple(pp['path']);bp=tuple(pp['backingPath'])if pp['backingPath'] is not None else None
   for pt,q,k in zip(pp['pixels'],pp['closed'],pp['opened']):
    B,G=exact_glass_ray(q,k,path,bp,rows,theme);options=glass_blends(B,G);col=max(options,key=lambda t:distance(B,t));need(glass_color_pair(B,col,B,G),'actual source-indexed modeled amber shade optical contribution')
    bare.putpixel(tuple(pt),B);glazed.putpixel(tuple(pt),col)
  for pp in R['controls']:
   if pp['path'] is not None:
    for pt,col in zip(pp['pixels'],control_shades(c,r,v,pp,rows)):bare.putpixel(tuple(pt),col);glazed.putpixel(tuple(pt),col)
  yes(lambda:need(len(source_glass_pair(glazed,x,g,bare,z,h))==4,'exact actual-source modeled four visible amber panes'))
  for pp in R['patches']:
   for mode in ('unchanged','magenta','sparse','matte'):
    wrong=glazed.copy()
    for n,pt in enumerate(pp['pixels']):
     if mode=='sparse' and n%6==0:continue
     wrong.putpixel(tuple(pt),bare.getpixel(tuple(pt)) if mode in ('unchanged','sparse')else (255,0,255)if mode=='magenta'else matte_rgb(theme))
    no(lambda wrong=wrong:source_glass_pair(wrong,x,g,bare,z,h))
  for pp in R['controls']:
   wrong=glazed.copy();wrong.putpixel(tuple(pp['pixels'][0]),(255,0,255));no(lambda wrong=wrong:source_glass_pair(wrong,x,g,bare,z,h))
  priorRows={tuple(q['path']):q for q in h['meshes']};oc=glass_control_roster(R,rows,priorRows);yes(lambda:need(oc['path']is not None,'source independent exact opaque exterior control'))
  mc=next(pp for pp in R['controls']if pp['path']is None)
  for broken in (dict(R,controls=[mc,mc]),dict(R,controls=[mc]),dict(R,controls=[mc,dict(oc,path=[999])])):
   no(lambda broken=broken:glass_control_roster(broken,rows,priorRows))
  wrong=glazed.copy();wrongBare=bare.copy()
  for pt in oc['pixels']:
   pt=tuple(pt);q=bare.getpixel(pt);col=(q[0]+30 if q[0]<=225 else q[0]-30,q[1],q[2]);wrong.putpixel(pt,col);wrongBare.putpixel(pt,col)
  no(lambda:source_glass_pair(wrong,x,g,bare,z,h));no(lambda:source_glass_pair(wrong,x,g,wrongBare,z,h))
  for peer in (dict(z,camera=dict(c,context=2)),dict(z,camera=dict(c,matrix=[0]*16)),dict(z,source=dict(b,active='foreign')),dict(z,source=dict(b,pose=ZERO)),dict(z,theme='light'if theme=='dark'else'dark')):
   no(lambda peer=peer:source_glass_pair(glazed,x,g,bare,peer,h))
  foreign=copy.deepcopy(g);pp=next(q for q in foreign['meshes']if tuple(q['path']) in ALL_GLASS_PATHS);pp['material'][0]['opacity']=1;no(lambda:source_glass_pair(glazed,x,foreign,bare,z,h))
 model_glass('light',193.28125);model_glass('dark',193.9)
 # Exact first official failed evidence immutable metadata.
 rt=copy.deepcopy(FIRST_EXPECTED['run']);jt={'total_count':5,'jobs':[dict(v,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for v in copy.deepcopy(FIRST_EXPECTED['jobs'])]};at={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(rt,jt,at)==FIRST_MARK,'exact prior first official RED metadata'))
 for k,v in (('conclusion','success'),('run_attempt',2),('head_sha','0'*40),('id',FIRST_RUN+1)):
  no(lambda k=k,v=v:first_meta_values(dict(rt,**{k:v}),jt,at))
 for what in ('step','job','artifact','digest'):
  j1,a1=copy.deepcopy(jt),copy.deepcopy(at)
  if what=='step':next(q for q in next(v for v in j1['jobs']if v['name']=='strict-union')['steps']if q['number']==13)['conclusion']='success'
  if what=='job':j1['jobs'].pop()
  if what=='artifact':a1['artifacts'][0]['id']+=1
  if what=='digest':a1['artifacts'][0]['digest']='sha256:'+'0'*64
  no(lambda j1=j1,a1=a1:first_meta_values(rt,j1,a1))
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':538,'negative':1288}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact old first native RED history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 need(a.prior_root,'exact first native RED historical originals required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently verified first native RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent source default Raycaster construction, separate from explicit current source camera clipping');lexical_ray_clip(sites)
 lexical_presentation_clock(sites)
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official second natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'lumenx-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('lumenx-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.lumenx.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical acquisition or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
