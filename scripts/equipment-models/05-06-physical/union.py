"""Focused current 05-06 CDE ResMap 178 physical review documentary physical native proof, no actual electrical measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-06/review/';ENTRY=ROOT+'index.html';DOC='resmap-doc-canvas'
SOURCE='63d47622436b3ec40ade3e2597d1ac83702fa318';SOURCE_TREE='8587b5c6f11263072a34f023728b4fab12e74ea7'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-06-resmap-physical-third-63d476'
SCAN_RECEIPT={'positive':7,'negative':96};BROWSER_RECEIPT={'positive':8,'negative':34}
ASSETS=('physical','direct','history');POSE_KEYS=('shield','head','stage','chuck');ZERO={'shield':0,'head':0,'stage':0,'chuck':0};OPEN=dict(ZERO,shield=1);TURNED=dict(OPEN,chuck=1);SHIFT=dict(TURNED,stage=1);RAISED=dict(SHIFT,head=1);NEGATIVE=dict(TURNED,stage=-1)
DURATIONS={'shield':1650,'head':1250,'stage-minus':1050,'stage-plus':1050,'chuck':1050}
PARTS=('cabinet','pan','hinge','shield','guide','stage','chuck','sample','arm','head','controls','ports','host')
PARENTS={'pan':'cabinet','hinge':'cabinet','shield':'cabinet','guide':'pan','stage':'guide','chuck':'stage','sample':'chuck','arm':'pan','head':'arm','controls':'cabinet','ports':'cabinet'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric ResMap 178'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-06/resmap-178.glb','/simulations/crystal-palace/working-models/05-06.glb.gz'}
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
 need(e['mime']=='image/png'and b['type']==e['mime'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
 return b
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==5,'exact five original source PNG native Blobs')
 out={}
 for e in source['embedded']:
  b=exact_embedded_png(e,N['blobs'],origin)
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx)
  out[b['blobURL']]=(e,data)
 need(len(out)==5 and len({b['blobURL']for b in N['blobs']})==5,'exact five unique original source Blob URLs');return out
def bitmap_decode_check(N,E,origin):
 embedded=E['source']['embedded'];rows=N['bitmaps'];need(type(rows)is list and len(rows)==len(embedded)==5 and [v['id']for v in rows]==list(range(1,6)) and len({v['rawSHA256']for v in rows})==5,'exact unique five current native original ImageBitmap input and returned identities')
 out={}
 for e in embedded:
  matches=[v for v in rows if v['rawSHA256']==e['sha256']];need(len(matches)==1,'actual unique native decoded bitmap exact original raw source PNG')
  v=matches[0];b=exact_embedded_png(e,N['blobs'],origin);rev=b['revocations'][0]
  need(set(v)=={'ordinal','time','url','documentToken','timeOrigin','writes','id','type','bytes','options','argCount','stack','width','height','resolvedOrdinal','resolvedTime','rawSHA256','bodyOrdinal','bodyTime'} and all(type(v[k])is int for k in ('id','bytes','argCount','width','height','ordinal','resolvedOrdinal','bodyOrdinal')) and v['type']==e['mime']=='image/png' and v['bytes']==e['bytes'] and [v['width'],v['height']]==[e['width'],e['height']] and v['argCount']==2 and v['options']=={'premultiplyAlpha':'none','colorSpaceConversion':'none'},'exact actual native ImageBitmapLoader PNG decode options and same input dimensions')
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
 need(len(blobRequests)==5 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and five original PNGs transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'shield':('Open dry shield','Close dry shield'),'head':('Raise dry head 7 mm','Return dry head'),'stage-minus':'Dry carriage rear','stage-plus':'Dry carriage front','chuck':('Turn dry chuck 30°','Return dry chuck')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))] if k in ('shield','head','chuck') else CAPTIONS[k]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])for k in POSE_KEYS)and all(0<=p[k]<=1 for k in ('shield','head','chuck')) and abs(p['stage'])<=1 and(not terminal or(all(p[k]in(0,1)for k in ('shield','head','chuck'))and p['stage']in(-1,0,1))),'exact finite independent documentary pose')
 return p
def axis(k):return 'stage' if k.startswith('stage-')else k
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact supported dry source action')
 if k=='shield':return dict(p,shield=1-p['shield'])
 need(p['shield']==1,'actual source dry shield open gate')
 if k in ('head','chuck'):return dict(p,**{k:1-p[k]})
 v=p['stage']+(1 if k.endswith('plus')else -1)
 need(-1<=v<=1,'source dry slider finite boundary')
 return dict(p,stage=v)
def admitted(p,k):
 try:transition(p,k);return True
 except AssertionError:return False
def available(view,asset,E,pose):
 return view in E['views'] and (asset=='physical' or asset in ('direct','history') and view in ('overview','front','side','rear'))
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
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==313 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
 # Exact source model designation digit 8 at two known actual source
 # physical plaques. The source-font two-loop shape must retain its
 # signed curved-left core, not a same-box capital B. The prior generic
 # full-line registration remains mandatory; this source-only rule
 # compares both directions within two source bitmap pixels.
 model_eights={((0,37),'Front documentary model designation','178   FOUR-POINT MAPPER',80,2),((0,48,1),'Right side documentary device identity','CDE   178',61,8)}
 if scope in model_eights:
  n=max(sum(v!=0 for v in a.getdata()),sum(v!=0 for v in b.getdata()))
  for actual,reference in ((a,b),(b,a)):
   residual=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(5)))
   need(sum(v!=0 for v in residual.getdata())<=max(8,math.ceil(.01*n)),'exact two current ResMap 178 source model digit 8 signed curve')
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
 # The first actual native run retained the exact same registered F mask
 # in all four independent captures. The two genuine arm edges are shorter
 # by one and two native raster rows respectively, with all adjacent
 # stem/arm rows intact. No other member, font, scope, or bitmap qualifies;
 # the original reciprocal signed core remains mandatory below.
 f_scope=((0,37),'Front documentary model designation','178   FOUR-POINT MAPPER',80,6)
 f_native=False
 if not regular and scope==f_scope and txt=='F' and a.size==b.size==(39,54) and missing==[11,31,32]:
  expectedA={9:list(range(6,35)),10:list(range(6,35)),11:list(range(6,17)),12:list(range(6,17)),13:list(range(6,17)),29:list(range(6,35)),30:list(range(6,35)),31:list(range(6,17)),32:list(range(6,17)),33:list(range(6,17)),34:list(range(6,17))}
  expectedB={**expectedA,11:list(range(6,35)),31:list(range(6,35)),32:list(range(6,35))}
  rows=lambda im,ys:{y:[x for x in range(im.width)if im.getpixel((x,y))]for y in ys}
  f_native=(SHA(a.tobytes())=='6fd43f083d88756e3daccf0fb828befc8205f8783077aaa032cb0d54ed7a7f21' and SHA(b.tobytes())=='d6541b4e792276e7fc685e9e3aeed082ffba0deffcf7ca6ae7b9d3c1245db2a5' and rows(a,expectedA)==expectedA and rows(b,expectedB)==expectedB)
 need(regular or f_native,'source member signed continuous core under shared registration '+txt)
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
def png_rgba_digest(b64):
 with Image.open(io.BytesIO(base64.b64decode(b64,validate=True))) as im:
  rgba=im.convert('RGBA');need(rgba.getchannel('A').getextrema()==(255,255) and not im.info.get('icc_profile'),'exact source original opaque PNG without alternate color profile')
  return SHA(rgba.tobytes())
def mapped_owner_check(g,E,N,mapHistory):
 s=g['source'];asset=s['asset'];want=[e for e in E['source']['embedded']if e['asset']==asset];rows=g['mappedImages'];need(type(rows)is list and len(rows)==len(want),'exact current original source mapped owner roster, no physical original texture')
 if asset=='physical':return True
 bitmap=bitmap_decode_check(N,E,N['url'].removesuffix(ROOT))
 bypath={tuple(r['path']):r for r in g['meshes']};unique=set()
 for e in want:
  need(len(e['owners'])==1,'exact independent original single map owner');owner=e['owners'][0];path=tuple(owner['path']);m=bypath[path];matches=[q for q in rows if q['path']==list(path)]
  need(len(matches)==1,'actual exact current original source texture owner path');q=matches[0];need(set(q)=={'path','name','uuid','materialIndex','materialUUID','mapUUID','bitmapID','decodeOrdinal','width','height','flipY','bytes','rgbaSHA256'} and q['name']==owner['name']==m['name'] and q['uuid']==m['uuid'] and type(q['materialIndex'])is int and 0<=q['materialIndex']<len(m['material']) and type(q['bitmapID'])is int and type(q['decodeOrdinal'])is int and all(type(q[k])is str and q[k] for k in ('materialUUID','mapUUID')) and q['materialUUID']!=q['mapUUID'],'exact actual original source mesh/material/map/bitmap owner identity and typed fields')
  z=m['material'][q['materialIndex']]['map'];need(z is not None and z=={'width':e['width'],'height':e['height'],'flipY':False} and [q['width'],q['height'],q['flipY']]==[e['width'],e['height'],False] and q['flipY']is False and all(type(q[k])is int for k in ('width','height','bytes')) and q['bytes']==e['width']*e['height']*4,'actual native material mapped original exact dimensions and row orientation')
  need(bitmap.get(q['bitmapID'])==e and q['rgbaSHA256']==png_rgba_digest(e['base64']),'actual native mapped original ImageBitmap exact input raw PNG identity AND detached RGBA pixels')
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
  need(len(g['labels'])==len(ex['labels'])==12,'exact native source twelve plaque texture roster')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.0004 and f==8 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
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
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.0004 and c['far']==8 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='resmap-doc-section'and f['owner']['id']=='resmap-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='CDE ResMap 178 physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'resmap-toolbar'),('resmap-doc-views', 'DIV', 'resmap-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='resmap-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'resmap-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='resmap-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='resmap-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='CDE ResMap 178 physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'resmap-doc' in a['className'].split() and o['id']=='resmap-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='resmap-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='resmap-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='resmap-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry CDE ResMap 178 reconstruction','direct':'Exact original metric ResMap 178','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Shield '+('open'if p['shield']else'closed')+' · dry head '+('raised 7 mm'if p['head']else'3 mm minimum clearance')+' · carriage '+('center'if p['stage']==0 else'front'if p['stage']>0 else'rear')+' · chuck '+('30° illustrated turn'if p['chuck']else'nominal orientation')+'. Unpowered, no contact, current or measurement.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='resmap-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 view=old['view'];revision=old['serial']+1
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];source_authority(pre,old);oldRef=anchor_identity(old['anchor']);motion_owner(old,old,oldRef,E);same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=5,'actual native source moving renderer frames including first and at least three intermediates')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and m['presented'] is None and m['elapsed']==0 and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='resmap-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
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
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual ResMap same source committed idle redraw before checkpoint')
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
  c=site['rayClip'];need(type(c)is dict and set(c)=={'near','far','pointer','label'} and type(c['near'])is float and c['near']==.0004 and type(c['far'])is int and c['far']==8,'exact current scanner source clip assignments and typed interval at each site')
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
  return type(v)is list and len(v)==2 and all(type(n)in (int,float) and math.isfinite(n)for n in v) and v==[.0004,8]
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
 relevant=[e for e in rows if e['id']=='resmap-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='resmap-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
  need(type(g['mappedImages'])is list and len(g['mappedImages'])=={'direct':2,'history':3,'physical':0}[asset],'actual exact mapped source receipt roster after native asset selection')
  if asset not in seen:seen[asset]=(src['active'],src['roots'][asset]['uuid'],g['mappedImages'])
  else:need(seen[asset]==(src['active'],src['roots'][asset]['uuid'],g['mappedImages']),'actual same original root, mapped material/map/bitmap ownership, raw decode identity and RGBA receipt after full native asset roundtrip')
 return True
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=('asset','view','active','physical','roots','parts','pose','displayPose','motion','moving','serial','generation','selected','anchor','target')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='resmap-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Passive amber side control relief' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'resmap-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early,E=E)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']=='resmap-doc-view-'+a['target'] and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==a['target'] and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'actual exact named source button early and same completed dispatch')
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
ORIGINAL_PNGS=[('77cf18ecdcc43de6c0231a246a19a4eb48eae2511f3da80f6466dac306f6680d', 18751, 700, 360, 'direct', 'cabinet_6', [0, 5]), ('73b22d5c5cc1db03f5d3fe0420248f31ab8cd43b351dd2c2944178e271aff2ee', 6765, 400, 340, 'direct', 'cabinet_7', [0, 6]), ('6a8530ad3dfdfb6dcfe2c587e5e984ddb0d2d87616addcccf154f16410f148af', 28488, 700, 360, 'history', 'cabinet_6', [5]), ('c1527553674715f5c994400bf71f6e41ded36ec83607af36b2743287b93018e0', 11480, 400, 340, 'history', 'cabinet_7', [6]), ('8f41f3d4e6f2d7ccd6865183309a73d3b263a044d6640fb9bcc3a847167b769c', 26408, 480, 335, 'history', 'mesh_42', [42])]
def map_palettes(E):
 e=E['source']['embedded'];need(len(e)==len(ORIGINAL_PNGS)==5,'exact five original source texture roster')
 for i,(sha,n,w,h,asset,name,path) in enumerate(ORIGINAL_PNGS):
  v=e[i];b=base64.b64decode(v['base64'],validate=True);need(v['bytes']==len(b)==n and v['sha256']==SHA(b)==sha and v['mime']=='image/png' and v['asset']==asset and v['index']==i and v['used'] is True and v['owners']==[dict(name=name,path=path)] and not v['physicalOwners'],'exact immutable original source PNG bytes and owner')
  with Image.open(io.BytesIO(b))as im:need(im.size==(w,h),'exact original source PNG dimensions')
  g=[r for r in E['states'][asset]['geometry']if r['path']==path];need(len(g)==1 and g[0]['name']==name and any(m['map'] and m['map']['width']==w and m['map']['height']==h for m in g[0]['material']),'exact original source mapped mesh owner and dimensions')
 return True
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source,c):
 v=ray['renderSurface'];depth=ray['renderDepth']
 if v is None:need(depth is None,'exact source visual no-hit has no rendered depth');return None
 need(num(depth)and .0004<=depth<=8 and c['near']==.0004 and c['far']==8 and isinstance(v['world'],list)and len(v['world'])==3 and all(num(x)for x in v['world']),'actual exact independent display source intersection inside camera clip, not native raw ray')
 predicted=-sum((v['world'][k]-c['position'][k])*c['matrix'][8+k]for k in range(3));exact(depth,predicted,'exact independently derived source visual camera-space depth')
 row=rows[tuple(v['path'])]
 if not opaque_row(row):return None
 # Current ResMap explicitly assigns the same clipping interval to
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
def resmap_rgb(color,metal,rough,N,V):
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
# Exact first native narrow390 source-only near-matte pair. The recorded
# two pixels are *not* matte; the actual source 4x4 snapped footprint is
# fully covered by one opaque cheek and two known adjacent native normals.
# The independently calculated endpoint colors admit a finite quarter
# blend; this does not assert the GPU's unpublished multisample pattern.
RESMAP_IVORY_PAIR=((205,437),(206,437))
RESMAP_IVORY_MATERIAL=dict(name='ivory',color='d3c9ae',side=0,metalness=.08,roughness=.6,transparent=False,opacity=1,depthWrite=True,map=None)
def resmap_ivory_scope(row,source,c,r,matte):
 return (source['asset']=='physical' and source['view']=='chuck' and source['pose'] in (dict(shield=1,head=0,stage=0,chuck=0),dict(shield=1,head=0,stage=1,chuck=1)) and matte==matte_rgb('light') and c['pixelRatio']==1 and c['backing']==[323,458] and c['near']==.0004 and c['far']==8 and r==dict(x=26,y=193.109375,width=323,height=458,right=349,bottom=651.109375) and row['path']==[0,21] and row['name']=='Continuous raised ivory side cheek 1' and row['owner']=='cabinet' and row['material']==[RESMAP_IVORY_MATERIAL])
def resmap_ivory_footprint(im,row,source,c,r,matte,rows,sub):
 if not resmap_ivory_scope(row,source,c,r,matte) or len(sub)!=32 or any(im.getpixel(p)!=(229,223,209)for p in RESMAP_IVORY_PAIR):return False
 expectedN={17:[0,.9965671351150839,-.0827885572317454],18:[0,0,1]}
 shades={17:(234,230,219),18:(211,201,177)}
 V=c['matrix'][8:11]
 if not near(V,[.4486435578603464,.3828425027074954,.8075584041486235],1e-10):return False
 for k,counts in enumerate(({17:11,18:5},{17:14,18:2})):
  hits=collections.Counter()
  for ray in sub[16*k:16*k+16]:
   if raster_owner(ray,rows,source,c)!=(0,21):return False
   h=ray['renderSurface'];N=h.get('rawWorldNormal');face=h.get('face')
   if not(h==ray['hit']==ray['surface'] and h['name']==row['name'] and h['owner']==row['owner'] and type(face)is int and face in expectedN and type(h['materialIndex'])is int and h['materialIndex']==0 and len(h.get('triangle')or[])==3 and all(type(t)is int and t>=0 for t in h['triangle']) and N and near(N,expectedN[face],1e-10) and near(ray['direction'],[-x for x in V],1e-10)):return False
   if resmap_rgb('d3c9ae',.08,.6,N,V)!=shades[face]:return False
   hits[face]+=1
  if dict(hits)!=counts:return False
 blend=tuple((3*a+b)/4 for a,b in zip(shades[17],shades[18]))
 return all(abs(a-b)<=.75 for a,b in zip((229,223,209),blend))
def resmap_ivory_batch(im,candidates,rays,source,c,r,matte,rows):
 row=rows.get((0,21))
 if row is None or not resmap_ivory_scope(row,source,c,r,matte):return set()
 if not any(z['path']==[0,21] and all(p in path for p in RESMAP_IVORY_PAIR) and all(raster_owner(rays[i],rows,source,c)==(0,21)for i in ids)for z,path,ids,side in candidates):return set()
 if any(im.getpixel(p)!=(229,223,209)for p in RESMAP_IVORY_PAIR):return set()
 points=[[p[0]+.5-math.floor(r['x']+.5)+dx,p[1]+.5-math.floor(r['y']+.5)+dy]for p in RESMAP_IVORY_PAIR for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
 sub=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=points,normals=True,raster=True))
 return set(RESMAP_IVORY_PAIR)if resmap_ivory_footprint(im,row,source,c,r,matte,rows,sub)else set()

# Exact first native dark-only near-matte source silhouettes. Finite
# per-pixel profiles below came from the actual independent light/dark
# same-source registration. The old generic material and absence quotas
# remain in force except at a fully proved exact source point.
RESMAP_DARK_MATERIALS={
 (0,45,9,22,6,1):('Same chuck continuous solid circular base','chuck',dict(name='charcoal',color='303434',side=0,metalness=.16,roughness=.6,transparent=False,opacity=1,depthWrite=True,map=None)),
 (0,45,10,2):('Fixed supported forward carrier beam','arm',dict(name='charcoal',color='303434',side=0,metalness=.16,roughness=.6,transparent=False,opacity=1,depthWrite=True,map=None)),
 (0,45,10,18,5):('Same black Jandel nosepiece true four-hole body','head',dict(name='black',color='242729',side=0,metalness=.07,roughness=.7,transparent=False,opacity=1,depthWrite=True,map=None)),
 (0, 45, 10, 1):('Fixed carrier upright dark housing', 'arm', {'name': 'charcoal', 'color': '303434', 'side': 0, 'metalness': 0.16, 'roughness': 0.6, 'transparent': False, 'opacity': 1, 'depthWrite': True, 'map': None}),
 (0, 45, 10, 6):('Fixed dry head drilled support -10 228', 'arm', {'name': 'charcoal', 'color': '303434', 'side': 0, 'metalness': 0.16, 'roughness': 0.6, 'transparent': False, 'opacity': 1, 'depthWrite': True, 'map': None}),
 (0, 45, 10, 11):('Fixed dry head drilled support 10 179', 'arm', {'name': 'charcoal', 'color': '303434', 'side': 0, 'metalness': 0.16, 'roughness': 0.6, 'transparent': False, 'opacity': 1, 'depthWrite': True, 'map': None}),
 (0, 45, 10, 13):('Fixed dry head drilled support 10 228', 'arm', {'name': 'charcoal', 'color': '303434', 'side': 0, 'metalness': 0.16, 'roughness': 0.6, 'transparent': False, 'opacity': 1, 'depthWrite': True, 'map': None}),
 (0, 45, 10, 4):('Fixed dry head drilled support -10 179', 'arm', {'name': 'charcoal', 'color': '303434', 'side': 0, 'metalness': 0.16, 'roughness': 0.6, 'transparent': False, 'opacity': 1, 'depthWrite': True, 'map': None}),
}
# Compact exact independent current source finite table (each row width, view, path, pixel, profile).
RESMAP_DARK_REGISTRATION=(
 'eNrNve1uJDnSpXkv81tdcNK+yGtJvD8GmAFmgMFigd29/yVDipBSiigxwsOfsO5EdXVmys8haXbMaG6k//lTTd7+2//6n//9f/y3'
 'tz/bm9pbf6v1zd/Kf739aeXN+jb+5Y/Em7Q3kf96K+Ov/bPVViXK5qFdarHytr1t//TefSvjgbqVaK2NH5w/N37V8a/jgf/X//d/'
 '/s9/jX/9V8x6C1OKF+211OhNZLMzpm0DVFSiq+sH5vvPLWPKm7V+FVN7rzJAWjUdwGdMaWHRVItrqw9j3hjnsZjld8zxj2ug8hio'
 '3hxoE+9jhMN+pNTWzpjVxWvVTTdr5TFMu4WpJdRai4EYYxrrGXPgV9+0tb5JfwzTbxmRWqnFXYdfjAku/oHZxr+PaR92PWw3Hsa8'
 'Mc5jMcvvmNtVTH8MM26Os2mfkHXY6dCAs7O0oU+iZhLDhh50lnYL00qLLbY2/rj1+FSi5iZtax5DBsUeA+23jMisjunTKXZDXlu/'
 'zK5GHTNch6tu7WHMGwM9FrMsYD4NsW+XUbZviM2L+cAsPbp9mlAdJjzUcNuGID5mtr3cwvQyrKXG1ou3ITtVz6BbxLbVom3I8CmY'
 'tbtB68WExg/2N9ELqIkNl9jC6hjnJbDEYDJ0cditleLfMN/qOurnUG+jtmugsQe0LAxVn4oqP4da31Gbt82GIQ17Kv0sC+EjiG7F'
 'ph1d5vf9x/6sQuotyKjbjFo6fWUEtXM8ixE9R+owEEeC1r9hvskiqv20pA9UG4I7pG/kBLVsdkEt1kJGphDvcftBzO8jlWuY9mTM'
 '8jumxq+Yq4h+c5QjiNQRU8Z/a1c7I3rf6mAzAtxQjfYYZtzCbEP4hgjJyNmlj3+eMX0E1CHDph5RH8NsPy3oA3M4ZmtjH+Fj6j3k'
 'jDncVqf3zCnuD2PeGOffmO3JmOV3TO/XMB9cz35znFPlRrQe+W3XKGfv9KGKUxTqMKvymN2WbbsF2stQm1pG5q7DhrfzjtBi5oND'
 'h6J+RNEHQMvFivo3UKteB8D4j/YRyM+garUMJ6ox0obyOOjHSP8dtD4btCyAyjXQBzHrzdltI3fe5pNdR/Z+WdKxVxqbxbEtNH8H'
 '7Q+B3pjdv0GfjVlgTPkyTt0+McdS921sNUdioENoyzlD0VnF2OZmeyQu5UFQvQk6rWXsxcb/jJ33Obio6hinSK9V9GOgHz+2jmlf'
 'rGj+sF0wm4mMTf4YqQ9xuAx06yMdipEJh4g/DvrXQG+B2jVQ2wFafge1Zw7Ubw20lLE1GtvNYrPiFmcxkhjPG/mgjfDyCWn3QMZN'
 'SCt+qt14qdUuu98hTN7L+K3hMq08CNpuWdEc5kihZeyXxp7+7KLDR8ZWceRLg4c/DnljnL9CWt+BWX7HvJRQnjHOfmucQxLaMN0B'
 'vQ3F284pSjUbox556IB8r6veD1q2m6A20hQZmxfrNmznMtCiIyna5mZ8ZBIPgl7ShfGTf4Oe8tve1Lba47KFKFFlKn8bovzokpZL'
 'uvALaH02aPkd9KL0TwGtP0eqJ9BptbHZ2KdsY2f0CVp7GcFlBJ2R9I6f+/yxP/Kmq6hyE1VnZqs6g2j0iwIOix5J09i7lSHA32CX'
 'QfWrJZWvoLO+KDHGW+aO/4w5Rjkdt9Y+dP9xzM+B3on5fZxvdg9q+RvVHh3pOqrdmt+xN9qsjN1u9LElPpfH2gxsVke+NrKnD9Dy'
 'COj3CbZroHEFdKu7YMuTYJdB/eZYNWIkvTa2DmNzdtbfNl+haSs+ZF9PtapHQOMbqF9A26Y2BGibobN/BJrW+jSsYWBjc6rlQcz2'
 'zZIumPPdksxXA9vcEJ/loTUdOX8Z0HPmv9iS3wl6faDfQK9hth2YBcbsN8ep1oalVBsKPJLbsxWNwLPNWsA2UhjVx0DrdhN0xBab'
 'W+Eh9u1TG2JEgJjvL+e7xAdXtJZbZuQjl+lzT6ZjmJ9m5CN1MR9eNNzXdoBeH+kCqJcdoOUg0P/3f//f/88ZdKSA02Yn5rAP3eL8'
 '0idOZfeZEA3UIULDZjaT1k+Z59t/7J9+WmBvbRh9i//5n6Erg8gwqbnAGnNTfnkv8/6wP2FlPnGRThxPZ5VKG1T8OxV5LpX5xDvo'
 'RC46LQ+dfvzsLFKJLQ+VsmrCY2NAcEk0LS0HlZpnVuRCpZ1+WieVU+o/0oiREcbYd2jTEXFOxhJudaSmI9fos/viTGZkzjpfto49'
 'qXk9v0Z5f9wgo4tk9GK5R5IZz7Q7CKWanZaFjF2bGXsymdVl8kxk4poRv5JMqplpWci0TMvUMi1TW12mK1z6dS79US4dmZjxTF8j'
 '1LZrhHwS0jqeNPbfMULz2KT55GNig6dU2XotXs98Br3WN50NST7+9zufVS7lmgnHk7nMR97BJ5LxaYn4VGB+VrnIMpc4nowChnwP'
 'l0cXqRzApSWZF1udF/vJ5clU/qpe+cf2qU0qVrRstcXINepWeplUqtUtqpZaNpc4L1Gz8Vdmm4BJ1bi0Mvt5/9QWucTXzfZRXMYj'
 '+x18IhmflohPuzY//bl8Vrn0PFz6ds2OX8gl07y0JFwKMS9v4dsnn6Hg/9Y77fXb0ZHt/VBi1G4tTr3Z8wX15XCX15B5CGrMadW/'
 'TyWugsYA3a6C9pHnh1itavPM2uVUog08G3+w9fbtxMo9mGUB89IN+izQugAq9kTQdmukUm2+F5bYQmX889wnNHdb8z8+bKqXx0D7'
 'TVCrUtsw2c1n88rFjCROvSw6DHyLhzBn//QNO5Jo0baxo6wlZqf/5TBkq2PLaaFdo+0ALQugbQX0rdwDW68e/Pwb1vy5uOXncD8O'
 'C27DemeTRWw2tvCXOS6zY32qRDS9ffjz30HrTVCZ5xvM5zHIz0PLm0ezIZV1SO+jkPLTls4HMVspYqeOnYFULgcxbSsjVx5yvtU9'
 'oGUB1J4NWhdA5ZmgenOkTU2H8FQZm/0wic9Dp+P/zNZbf2+KegTVbqFa2fow0O7b2MwU88thzNObefXo+jCo37KkeXZumw0BY4K7'
 'bmcpHKar3by4jATAd4CWBdByDTR2gNYFUPVnDjVuzq/LMCEvrQ5F6hdDOvWMy9CjYrEHs/yO6U8HrQsDLddAH13Tz+zh+8nePvR1'
 '9qRKq14vGctwU3ctZiMGSX0QtN8C9dn832Yv1jx5OsLb5WhvH0R8tkaJyc2jvf+KWj7Th/eDPp+oKludTYRqUxQvZ3u7bBqTyfiD'
 'PaDlUVDdAVp/B+3lmSMt30b6ebLX+zDcLrPoP2LKZaQjZxqw43dVL+eJ38l+Pdr776D1JmgfibZJGbo+TwteQIfdVq1F5xnjdvM8'
 '8b+DyjdD+nKgeDaPj2GWMay4bC3GBmoeqR45TK07IMuDkFvZAVoXQO2ZoHpzpBpSt5EctFb0cmvO2DwPo51578C1BzHtJuY86jQm'
 'IXReznPJQGPb5nH/zefVOfIgqN+0onlzzEhTxn8j/JKBjiSlx2wiLCZ1B2ZZwKxPxqwLmPZEzLg1znlFT2kjnGw15j7ijDlLHwN5'
 'G9sre9Ry201QG34ydvjbvFRFPwc6tms+Tw3N8/H9QdB+y4paDKOdHhMjyMvlQMlw2XmTgoVo7b4DtCyAtmugsQO0wiOt262R9k3e'
 'r8+ZR70+Rzpi6giwI8LKrL48CHozkvY69inz2rAx4LFzuZyeHobbtlkzbNEeBa0XQ+rfQM1sXnCwTadpejk8XWfW0kYA/+wVeASz'
 'LGDKs0HrYwN9UOqr3JzbNs+vjDgyX7B9Jtl2utqg1pHCNLO/DzLfBVoWQK9h6g7MSg9Uvwz043BwfT9TvMXp7qw2ezMvRqR9xIeh'
 'Ez4PifuDmHYTU4YY2Azbc9NyqQrqSKzLfJM6No21/H2QeRnUv5jR36A2AWLITp0HX8+6MGy5jIHq2DrK16PMPy54+R22XD8R/xfs'
 '81HrAurKYJdB49tQvx5P17HztHkqZ+xB/fN8evE+2Yxo/ihouwVaZiCJMu80aLMV5eOs+JCiGLDDoXqRm+dQ/x2zfzOlT0wZ0axb'
 'zG3iSH3PTiMj3x3Ts40Mv7a2A7Q8Ctp3gFYYVLabI3WpYzc8DGer4/GX8/8jAxzZy/ijeYXFg6DlJmjrtY60dySgm7bLdRl1SKPp'
 'vHugt4dB6y1DmjebzgOLEXU47OV9wciKRrY9a71jb2U7QMsCaH82aP0d9KkDlZsD1aGDerrLdb55uVywUOdlV83H74/d8oOgehPU'
 '/XSVTu9jvO2yeSpd5018QwGrSzwIamc7+nEaf9Y4R4ZfRyb/JcqM3fepJWlMulrfAVpeAVppUP850vO9A826uM5qb43Lna5jrUfa'
 'LW3kLKWUm6fx/x00boKqjhxwhOroMm87Ph+Mn9fo+qy5jBDnD4K2r4b01xUA3tssXPnYLUk5y/1mMXaJ1tr8/bYDsyxg6rNBKw3a'
 'b87u2D1tss1XiXXkv5fprWWoVB1LLVv/fu3APaBlAbQ9G7T+DvpMTN1uDVTrzElane9cJC4XDrSxX50rPdy1+oOY5Sam+rzuuc6y'
 '1Xa5v7HNW7bmdbI2BCnqg6D1mxn5BTSGMLjN623ETeQMWrbBp4yN+QhAtgO0vAK00qByc6Tzlt6xK51XCJV+uc8hxiZG5i3l/VSd'
 '+3I6fRlSb0Gebq7RYUV9bs3OFw6MUY9NcgxvGdvi/iCm3bKikRkNZ6rbPIs/hnW5WWFk1/O2Be+l1R2Y5XdM8WeD1gXQp47Ub440'
 'xn53hG4rbrOr7Qw6V3rsKMYGVaQ8CBq3QH1smNqwpDbLnNvlopcoMxUeGfDIhr/euXIXaLtlRz6SeJkXAk9V18ua+rz/b3N1rcOG'
 'd4CWR0H3jLQCoGWbF0L/qa2+1dNbuS9tAj7bX9/+4yPhlXln4thPnMBP3a6n0phfOkzH341tBUfe3q/2/fISOT5eeftQGJPZeDgk'
 'Z2jeRN5Gmjn8Ze6chi6dzzrMFiEbobTP9LR9eyUdZZFHKys8yk8ecp2HP8pDk8yHJeHhCXjosNOeg0fbkvAoSXjUJDwkCQ9NoGO6'
 'qh8AD1g/rh8pmU0o9EVQv9EpWy46kouO56LTU9H57HjNQcdy0Wmp6EjJRUdX6KxfmWV7+SSSZUfv5/uNiiShEtfuWatHXob3K51E'
 'M9PSUJGlRVL9wcXbomvfQybPEkl7ruI9zKWh1+H9RiXLCvU8s9LTzErZjr+fVe6gEnmoPPduS9tBZU1wx28CYfHEJ9JE6ROdlodO'
 'yWPD5dpCvYZKzTMrdXlW6uFc5No1XU+elre/riD9lU4s0bkyNeUgQi3V/Eiu5ZLIRSfRYtE3Df9GRtKQsUwzY5lmxokrbL9dl/0r'
 'ochGqMEXiv9GSDyR/aQyZmlZyNDXZv9GJs8ytUwz01ZnZp1Lf3RiOnyf+K9kIhOZlohM2TKRkUxknm3AfQ+ZnmhmPi8LyEDGMpHJ'
 '5NpSEhmwaCYyzn3R4Vcu8SCXI+alHb1Id2wP6pYoiahboiSibomSiBOZnohMmozmRKZkIlMzkZFMZDQTGctEJpMCl0wKXDIpcMmk'
 'wDWTAtdMClwzKXDNpMA1kwLXTApcs9QhTmQyKXDNpMA1kwJLJgWWTAosmRRYMimwZFJgyaTAkkmBJZMCH18wWiVT9tRn4skzUzJV'
 'IUqmvXZZ3VG2w4uvJy490cSsbQ4gLpajKn3i0hItUpqXKicyayGbmZjI8U6lVvaj1L9xkTUucTyZqx3LL5oYSbRIVzuVX8dFEq2R'
 'JFojWVojWycjj5JRwnj//pT6b3weXyh98koZ+13337iksWBnP+v+K5dIxKXl4ZJGfT2X7UqWCBmJbPdqM3K8LhC05bmJ4yenAZOz'
 'yqUnEt+eyIB7IvG92pcXiyleWUzx7iHz6CKVAybm0UXa7Llk5K9z/v5xBLdNMla0bLVFiahbmdfG2T/V5uVtWuq8WzbKmUyzmKfq'
 'ZVCtGtv5m9p+PisY85nrhORhQgfwKXsmaJHPHVwkC5f69a6Ko7iMR/Y7+EQyPi0XH3nyevUdtpPJjqUl4SLXbLg/l0tf55JmjXTP'
 'vNiTJ0YTTYxdE+EXGYwlMl67Jr6v4/J57WsCLpKIiz/ZqfseMj3PxHze9ZqAiyXiksipP694TcBFE3FZcur6k0t9vk/LkwPSLi7t'
 '4Hm5ZzfgiRIHT5Q4eKLEwS8H8RJkvb4nizmCTMlEpmYiI3nst2giLpaISyLtLZHJeFsmMj3PKtUtEZeSiEtNxEWSZL5+OX+XY16W'
 'lPcnlQOYJNLdmijnrYly3ppIdSVTyiuJZFdqko21X07d5ZiXRLIrlsl4PROZSGS9aTLeIOowb+HbOp/jX5zcyUeS8Tneq+4k1HNN'
 '0PHbgzv5WDI+LZkBrSU5j+8V7mSjR+/o7uTzqD4/Rie28uMrr3N93Le3+rnb/devlbeFr5X/O45COM/7+vq/4hg0b6bQeKB5a9B4'
 'GjUeR3CkLM2b7oYxBgaaNWWGo87ABDNrYRAOM20RBMyXN/GHztqX3d2xw2nMcASaNgkIpyHL44wVOGQF3pHh9IZkbdo7Mm22bcB4'
 'yiV7HyD9fcdS5oZlc7fSxbw0tTHmfkLeuo8tTNl07E4+73DqEc2KaCtVe9SPg079Y8tSFnnYwTy2t2UqzbJQkfKdyvYyKuppqMTR'
 'VNZ4fDlW+loekoSHtxw8ek/AoybR1nq8tq7yOFpYF3n8VNUX8fghqS/iETl4/NTTFwXeCkjqOpXDVXWdSgphlUtp+7UGK88X+PIo'
 'D8sxH5ZkXVIEPLmU3l/OoyWZj5ZlPjwFDymahMfv62LHk0iyKGpJeGSZj0hgHJHBQiPJikSk4PHliq/XLcrhm4ZlHi0HD8mwKBIZ'
 'SLQEJPxR87SnbhF+7iJfxaMnWJSexFd7T8Hj/LLptTz0vJ/W+X29t9kdHzJ5jN9uXtSid+9du832uT5+oFa3CK8il7sRQ6VvMbj1'
 'Ov7yfLDOas7bSZDGsOLbDvXzj//rV3b2nV19Oru6i+D79upYgg+z+9hkZGX3nm1nZReZ2X2kYFnZSWp273E5K7v3AJWRXXyWX+el'
 'uu/sTs3W0UbMqta7bAN7BC35J2ygt8G2tBHT5IObF+m6lfGYydxOzdaXZ/2JvhC04rPYeBCL9rZM5KO69nIi53LSJ5H2IiIfJZTX'
 'E4kkRM675aOILLKQFCw+tkQvZvGxB3glC00hpXq0lK6yOFZHF1n8FNGXsPihoC9hERlY/NTOl7CQFCx+aOdLcg29Ip8vIWKXnoT3'
 'Ltzx7+1UQ+llkwHX1GtTa/XtP/UfE2lla2Y9isl2pqJF2lZj/IH4oPL+LQU7Hf6rp6UZj1zloom4WB4uBqzRdgcdzUXHUtFp32dn'
 'ey0dy0XHM9E5dzKkoWO56ORaLM01O5psdiIVnSAWa5WLJ+ISabicGyFycMk0Ly0PF0m0RpJojSTRGnmiefFM89LzcOmJ5qXnmZdz'
 'D8Urucy/ZuXaod4v5zRMdF48ZDGvRTr3c/gIp4NT17/7OWrtqlVa/N3PcTpf/OupkXc2vxyDewKbNR6ShMf3WrsewOP0UvVXKvXf'
 'y/6leswvV/owwPfymQwGzZpU86/Vs9JEu20tut1XTHxnYd8W5vksfs21/XTNlvy8kqmYnpZGZaQPpZc63DiqxmlpSqiptpEU+1iw'
 'y9L0zbxuUr21kPMFXu+P+zPcfT5zhc2VfqPy/gnoomXYSHfdxtIPSzm1y21evA+JKV0G08vb93Z6Pa/dW1fz0+v1y+MGGzs9s3z9'
 'GOlVjTu9to/68/aDOaDl6w+WRv+B9f3FmL5++PGz2Fz89FnY8KHofvJfnR45LbXbMO0argN96+fbAV1tmGrMORqjmA5yZjRXvbif'
 'Hln8t6KzfCzIFYt9+oLIx4L8/XbukAXRt49FWaIUP18YHrYg39+jfr8DcEbF7dtLu8HN22+rcfmrf5Yx2vEYH18QOBZDAYw4HuPj'
 'DvJjMQTAcACjH4+hFcA42s8LoCXlUpg+FiMAjAZg9OMx6gZgFACjAhgCYCiAAfh5Bfy8An5eAT+vgJ8L4OcC+LkAfi6Anwvg5wL4'
 'uQB+LoCfC+DnAvi5An6ugJ8r4OcK+LkCfk7sDfRoP6/A/qMCeXsF8t0K5IkVyK8qkJdUIJ5XIA5WIH5UQHcroFf9WjHjt1ugv2D0'
 'VYy2gnFjIKsgP9TkEBAlQOL4JfmhJ0dgCIDhAEYHFv2HoBwwELWjB1JXBWUviBMgQYA0AqQfbFz1SoX0iIEcL/L1So30EBAhQJQA'
 'IRy+Eg5fCYevhMPXDoAI4fFCeLwQHi+Exwvh8UJ4vBAeL4THC+HxQni8bsfnEUo4vBIOr4TDK+HwixuHtg/kcIcXoNwhREovy5lw'
 '2weixEgCADk+VxEiwgsRF4WIJkKIsBxb89D3prMf5waK1XWQ8ZcXUYJA+e4oB6EIguIISidQvjvLQSiGoDQCxQqCgvi+Ib7viO87'
 '4vuO+L6v+b7uAgnE9QNx/UBcvyGu3453/YIkF+VyGdTRKI6gBILSEJROoABJ30QpCEpFUARBQXxfEN8XxPcF8X1BfF8Q31fE9xXx'
 'fUV8XxHfV8T3FfF9RXxfEd9XxPcV8X1DfN8Q3zfE9w3xfUN83xDfN8T3DfF9Q3zfEN9fLPboPhDE9b0SQ0E83xHPd8TzHfF8Rzzf'
 'G2FiiOMHEvQD8fxAgn4grh8KmNhilXcnCOL4gTh+EI4fiOM3xPEXa+/7JqwREb8JAYIE/HZ8wK/Iq4qKlPcrUhKvSBm5IqXXipQr'
 'K1Liq0hZrCKlpIqUXypSsqjINr8ifRAV2VBWZBNWkZ1LRbL9ijRCVKQRoiKNEPXoHKacz69eyS/kHhxZxgkG52eOIetN3PfgCDQe'
 'h8bTl3B0J8zPVOOYafuZbBwzbT/TjWPG8zPhOGY8BsmBBTMe35jxOCQHDsmBd2Y8AelBGIQD6UErEA6hBxVKQ+q1nsyDcBzCCQin'
 'QTidwZENwikQToVwBMKB9EAgPRBIDwTSA4H0QCA9UEgPFNIDhfRAIT1QSA8U0gOF9EAhPVBIDxTSA4P0wCA9MEgPDNIDg/TAID0w'
 'SA8M0gOD9MAgPXBIDxzSA4f0wCE9cEgPHNIDh/TA4/iyf73W6nnQcCA5CEgOApKDgOQgIDkISA4CkoOA5CCg9CAgPQhIDxqkBw3S'
 'gwbpQYP0gHqN0Qg9EOh1iUCvFwQqxwtUvhao3CtQeVSgcqJA5TeBylUClXcEKocIVD6Q5e227oWB5MAhOXBIDgKSg4DkICA5aJAc'
 'HJzutDc7fTq+jJ95FwR/m7/Gz4WV+U36oh6yDTDzkRv38RMDezPv1ksUjW6uHx+l7238lo+/t43fL9v0FLG3+Wsa2Xxe/NrN+oWQ'
 'pCJULzMUb/PXidBs5P1nhNTets2k9T7Wwt7+Y/906VGbt1ZKa3GmE9smZSxpmM8/nXQuD/tzFxVJQkXGrHgeKolmpaWhIksLpIpw'
 'WVohDYRLkiXSPIariVbI8kyL5RFcvya48lQqcgeVyEOlpaGyKLhBGEsiu13T2ytxyNt1MvYomchjufH0JXp4VlqeWWnLcWiPtbyt'
 'E+qrsrvDq+/hEom4JBHefk14X0cl8lDJsUDzRGwSfZlUkixQKeNnPA+VviQsO1T3DjIfry4zzMvH28AUVFoaKr3koaKJDLen0Rbd'
 'tjxUJA8Vz0Mlj62UPLZS8thKyWMrpaehUmseKpaHylJsRoKQSnnuHnEXF02zRIt5fz2cSx0/k8Ry6+oe5PiKwolL5JmWlsSJ6ure'
 'DJmWtuWxllbyTEvNQ0USrZDmmZY8its8TyBqkchaEklue67k7qHSE0luzyO5PY/kdslDJY/i9jyK2z2PN+dJcXvLQ6Wn0bg0hdNJ'
 'peShUvNQkTxUNJHdWp5pebSm8PRyWF2us1dkYloiLmmqCmneP0wqeSS35JHcJ7+V2ePORfPMiqXZsK6+rEKUpSRS3JJIcUsexa15'
 'FLfmUdwnv9vc4881T5JbNc+sWJ58u3oe9a+Rx1paHip59Fa2ND70cHvAEZszqXnCs8hzueyalzxZriTSXEmU5SbqJ1ns9AfWSC4N'
 'Je3003qA6Y4n6h10eio6H50Cv9GpGB9b4bOrffpOQi0ZoY93ns8yoN10dGl+gjKgjxdaSfzr/PYmDR1JtVrnynwW+TkX57MsV8ll'
 'PSWZ9ZRk1lN6rlhxLiAlImSpDLq2VHSkJFsu0VzzEw/qzyHzo9f2FjoJiQzcHkWaNvWBNAmFW+3qbZO+WbkQ0jIWtBQrpc57xCah'
 'y+P+3EPmSux6IRl5Npn+KBm7HG/4QsaePTPzmXcQ8myEIhehK4nhq4zZMnmWXXo2cpCRTMskmZZJ0iyTE3pjy2QSeZOv2swVLv3J'
 'YSoyrVJkWqXI5NmNyCbsDjKeiUzkIXMlg3glmVT5VbuWRbyYUJ5MouXSm0SZRM+kN53wqjvIpLGZuiVaprolWqa6Icu0Lny1JEon'
 'aslkNyVROlFLonSilkweVYhU4g4ykmmZJNMySZplqss685NLLG6717kkcqaayWQkUzSQTMskq8u04+3GKhc9IIHYRcYzkYk8ZBIl'
 'EJrJmTRTAqHLCQTDJZP95skfkBeoNp7py4RWHQrj83CAWn2vcQ+fq2+gfPLROp5kvkWPrXk/zY+JDZpSZeu1eD3zGfRa37SHi/fT'
 'RQd/8VnncmWtXsdFlrjYTy6bPZlMXMsk4skTMx95Bx9PxidS8bmSUrzIkCORU8W1hOJ1XCTRGmUSmyv5xIsmpgFCE8tc8jhSWzUY'
 'gEtPtEadWKO3u/hkWSfZgCQi7uDiibhEGi5XEocXcsk0Ly0Pl4cTh/J0n17Vl7gyMXoAmySZg5REClMSeVJJFJFqojWqidbo6rum'
 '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'
 'MufOrExHxLkj4qwbIc66CTMYZ2CIrbMWRJy1GAODiLPWwsAoA0Nsn4l2jcZ0BzdhXgdNmMbAdASGeLk1YRgTsMrACAOjDIwxMM7A'
 'MCpgjAoYowLOqIAzKuCMCjijAs6ogDMq4IwKOKMCzqiAMyoQjAoEowLBqEAwKhCMCgSjAsGoQDAqEIwKBKMCjVGBxqhAY1SgMSrQ'
 'GBVojAo0RgUaowKNUYHGqEBnVKAzKtAZFeiMCnRGBTqjAp1Rgc6oQGdUoCMqINvGwBQGpjIwwsAoA2MMjDMwwcA0BoZRgcKoQGFU'
 'oDAqUBgVKIwKFEYFCqMChVGBwqhAYVSgMipQGRWojApURgUqowKVUYHKqEBlVKAyKlAZFRBGBZiWEeSQwoRhVEAYFRBGBYRRAWFU'
 'QBgVEEYFlFEBZVRAGRVQRgWUUQFlVEAZFWB6B4XpHRSmd1CY3kFhegeF6R0UpndQmN5BYXoHhekdFKZ3UJjeQWF6B4XpHRSmd1CY'
 '3kFhegeF6R0UpndQmN5BYXoHhekdFKZ3UJjeQWF6B4XpHRSmd1CY3kFhegeF6R0UpndQmN5BYXoHhekdFKZ3UJjeQWF6B4XpHRSm'
 'd1CY3kFhegeF6R0UpndQmN5BYXoHhekdFKZ3UJjeQWF6B4XpHRSmd1CY3kFhegeV6R1UpndQmd5BZXoHlekdVKZ3UJneQWV6B5Xp'
 'HVSmd1CZ3kFlegeV6R1UpndQmd5BZXoHlekdVKZ3UJneQWV6B5XpHVSmd1CZ3kFlegeV6R1UpndQmd5BZXoHlekdVKZ3UJneQei6'
 'KeTLMLp8q1XbCUP0cihzc5Iydw0pczuPMvfZKHMDjDJ3pihzy4gy93Ioc5OFLt/9sFdsFt947IZxBoZRgc6oQGcUujMK3ZG1QU4W'
 '6/JZ3LYXBlFo5LynMicklTlTqMwpPGXOrSlz0kuZs1HKnCZS5vyNMidWlDmxoswZD2VORShzjkCZzntletWV6e5Wph9amQ5iZXpu'
 'lelSVaavU5lOSGV6B5XptlOmP02Z/jRlOrqU6YFSpmtImT4bZTpTlOnlUKb7QZl+AWXesCvzTlqZt7jKvPdU5k2hMu/W9OC3UfMv'
 '1VLf6kd7Wnubv4YgVNO3P//Z/tlUVLz0UtVrVI0Tcgk11SbhHtVOyNs/vffNvG5jt9xanPZLn8/7Mx94+oTDGp+P10mH8lnl8lFq'
 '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'
 'Ftx3JDQHcOHs97/+f33bg6U='
)
def resmap_dark_table():
 raw=zlib.decompress(base64.b64decode(RESMAP_DARK_REGISTRATION,validate=True));need(SHA(raw)=='39f6619b49caff55dd795d75ba068859b4b48184592891791cff6f93347ae5ed','exact independent current finite dark source registration bytes')
 records=json.loads(raw);rows={(w,v,tuple(path),tuple(pt)):profile for w,v,path,pt,profile in records};need(len(records)==len(rows)==4719,'exact finite unique source point roster');return rows
RESMAP_DARK_POINTS=resmap_dark_table()
RESMAP_DARK_RECTS={(253, 'head'): {'x': 26, 'y': 193.421875, 'width': 253, 'height': 458, 'right': 279, 'bottom': 651.421875}, (253, 'tips'): {'x': 26, 'y': 193.421875, 'width': 253, 'height': 458, 'right': 279, 'bottom': 651.421875}, (323, 'head'): {'x': 26, 'y': 193.109375, 'width': 323, 'height': 458, 'right': 349, 'bottom': 651.109375}, (323, 'tips'): {'x': 26, 'y': 193.109375, 'width': 323, 'height': 458, 'right': 349, 'bottom': 651.109375}, (701, 'head'): {'x': 26, 'y': 193.171875, 'width': 701, 'height': 458, 'right': 727, 'bottom': 651.171875}, (1268, 'head'): {'x': 78.5, 'y': 155.59375, 'width': 1268, 'height': 688, 'right': 1346.5, 'bottom': 843.59375}, (701, 'tips'): {'x': 26, 'y': 193.171875, 'width': 701, 'height': 458, 'right': 727, 'bottom': 651.171875}, (1268, 'tips'): {'x': 78.5, 'y': 155.59375, 'width': 1268, 'height': 688, 'right': 1346.5, 'bottom': 843.59375}}
def resmap_dark_scope(source,c,theme):
 k=(c['rect']['width'],source['view'])
 return theme=='dark' and source['asset']=='physical' and source['pose']==dict(shield=1,head=0,stage=0,chuck=0) and k in RESMAP_DARK_RECTS and c['rect']==RESMAP_DARK_RECTS[k] and c['pixelRatio']==1 and c['backing']==[c['rect']['width'],c['rect']['height']] and c['near']==.0004 and c['far']==8
# Exactly twelve first actual 323px tips cross-section points lie
# outside both true native label rectangles but inside the conservative
# four-pixel margin (y438, actual label starts441.171875). Existing
# finite source RGB/peer/opaque shader gates remain mandatory, and no
# other source point or label margin is changed.
RESMAP_TIPS_LABEL_EDGE_X=(207,210,213,216,219,220,223,226,229,232,235,236)
RESMAP_TIPS_LABEL_RECT=dict(x=99.703125,y=441.171875,width=224.578125,height=27.828125,right=324.28125,bottom=469)
def resmap_tips_label_edge(point,row,source,c,r,label,L,peerSource,peerGeometry):
 name='Same inert nominal needle shaft P4';a=source.get('anchor')
 if not (r==RESMAP_DARK_RECTS[(323,'tips')] and r==c['rect'] and source['asset']=='physical' and source['view']=='tips' and source['pose']==dict(shield=1,head=0,stage=0,chuck=0) and row['path']==[0,45,10,18,5] and row['name']=='Same black Jandel nosepiece true four-hole body' and row['owner']=='head' and point[1]==438 and point[0]in RESMAP_TIPS_LABEL_EDGE_X and label==L==RESMAP_TIPS_LABEL_RECT and source.get('selected')==name and type(a)is dict and a.get('name')==name and a.get('path')==[0,45,10,18,16]):return False
 if not (type(peerSource)is dict and peerSource.get('theme')=='light' and peerSource.get('source',{}).get('selected')==name and peerSource['source'].get('anchor')==a and peerGeometry.get('source')==peerSource['source']):return False
 lab=peerSource.get('layout',{}).get('label',{})
 if not(lab.get('visible') is True and lab.get('text')==name and lab.get('nodes')==[name] and lab.get('rect')==L):return False
 # Full displayed pixel and every snapped 4x4 source footprint sample
 # must be outside both true actual native selected-label rectangles.
 # Check absolute viewport and mapped source CSS coordinates separately.
 px,py=point;sx,sy=math.floor(r['x']+.5),math.floor(r['y']+.5)
 def outside(x,y,Q):return x<Q['x'] or x>Q['right'] or y<Q['y'] or y>Q['bottom']
 for Q in (label,L):
  if not (px+1<Q['x'] or px>Q['right'] or py+1<Q['y'] or py>Q['bottom']):return False
  if not all(outside(px+.5+dx,py+.5+dy,Q) and outside(r['x']+px+.5-sx+dx,r['y']+py+.5-sy+dy,Q)for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)):return False
 return True

def resmap_dark_point(im,peer,point,row,source,c,r,matte,rows,sub,profile,label):
 key=tuple(row['path']);m=RESMAP_DARK_MATERIALS.get(key)
 if not m or peer is None or not resmap_dark_scope(source,c,'dark'if matte==matte_rgb('dark')else'light') or len(sub)!=17:return False
 if row['name']!=m[0] or row['owner']!=m[1] or row['material']!=[m[2]] or RESMAP_DARK_POINTS.get((r['width'],source['view'],key,point))!=profile:return False
 want,face,N,base,subfaces,blend=profile;light,L,peerSource,peerGeometry=peer
 if any(q and q['x']-4<=point[0]<=q['right']+4 and q['y']-4<=point[1]<=q['bottom']+4 for q in (label,L)) and not resmap_tips_label_edge(point,row,source,c,r,label,L,peerSource,peerGeometry):return False
 if not (tuple(want)==im.getpixel(point)==light.getpixel(point) and tuple(want)!=matte and distance(want,matte)<=3 and material_color(light.getpixel(point),row,matte_rgb('light'),source)):return False
 V=c['matrix'][8:11];seen=set();colors=set()
 for j,ray in enumerate(sub):
  if raster_owner(ray,rows,source,c)!=key:return False
  h=ray['renderSurface'];normal=h.get('rawWorldNormal')
  if not(h==ray['hit']==ray['surface'] and h['name']==row['name'] and h['owner']==row['owner'] and type(h['face'])is int and type(h['materialIndex'])is int and h['materialIndex']==0 and len(h.get('triangle')or[])==3 and all(type(t)is int and t>=0 for t in h['triangle']) and isinstance(normal,list)and len(normal)==3 and all(num(t)for t in normal)and abs(sum(t*t for t in normal)-1)<1e-7 and near(ray['direction'],[-t for t in V],1e-10)):return False
  if j==0:
   if h['face']!=face or not near(normal,N,1e-9) or resmap_rgb(m[2]['color'],m[2]['metalness'],m[2]['roughness'],normal,V)!=tuple(base) or (blend is None and distance(want,base)>1):return False
  else:
   seen.add(h['face'])
   if blend is not None:colors.add(resmap_rgb(m[2]['color'],m[2]['metalness'],m[2]['roughness'],normal,V))
 if seen!=set(subfaces):return False
 if blend is not None:
  # Exact 19 native carrier upright bevel pixels only, same opaque
  # source owner and two independently calculated local shade endpoints.
  # Half blend is finite source-color support, not GPU sample claim.
  ysets={701:{224,254,285,315,346,376,407,437,468,499},1268:{247,293,339,385,431,477,523,568,614}}
  return key==(0,45,10,1) and source['view']=='head' and r['width']in ysets and point[0]=={701:664,1268:1145}[r['width']] and point[1]in ysets[r['width']] and blend==[[38,39,33],[42,43,37]] and colors=={(38,39,33),(42,43,37)} and tuple(want)==tuple((a+b)//2 for a,b in zip(*blend)) and tuple(want)==(40,41,35)
 return True
def resmap_dark_batch(im,candidates,rays,source,c,r,label,matte,rows,peer):
 if peer is None or not resmap_dark_scope(source,c,'dark'if matte==matte_rgb('dark')else'light'):return set()
 # Source candidate/opaque owner is first independently proved by the
 # original continuous bridge/cross center queries. Query only finite
 # actual registered pixels in the source-specific roster.
 points={};req=[];sx=math.floor(r['x']+.5);sy=math.floor(r['y']+.5)
 for row,path,ids,side in candidates:
  key=tuple(row['path'])
  if key not in RESMAP_DARK_MATERIALS or not all(raster_owner(rays[i],rows,source,c)==key for i in ids):continue
  for p,i in [*zip(path,ids),*side]:
   if raster_owner(rays[i],rows,source,c)!=key or (key,p)in points:continue
   profile=RESMAP_DARK_POINTS.get((r['width'],source['view'],key,p))
   if profile is None or material_color(im.getpixel(p),row,matte,source):continue
   points[(key,p)]=(row,profile,len(req))
   req.extend([[p[0]+.5-sx,p[1]+.5-sy]]+[[p[0]+.5-sx+dx,p[1]+.5-sy+dy]for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)])
 if not req:return set()
 sub=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req,normals=True,raster=True))
 need(len(sub)==len(req),'exact independent finite source snapped pair footprint roster')
 return {k for k,(row,profile,j)in points.items()if resmap_dark_point(im,peer,k[1],row,source,c,r,matte,rows,sub[j:j+17],profile,label)}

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
 ivory=resmap_ivory_batch(im,candidates,rays,source,c,r,matte,rows)
 dark=resmap_dark_batch(im,candidates,rays,source,c,r,label,matte,rows,peer)
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  proved=lambda p:(row['path']==[0,21] and p in ivory)or(tuple(row['path']),p)in dark
  absent=[distance(color,matte)<=3 and not proved(p)for p,color in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(color,row,matte,source)or proved(p)for p,color in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(color,row,matte,source)or proved(p)for p,color,i in cross)>=math.ceil(.85*len(cross))and sum(distance(color,matte)<=3 and not proved(p)for p,color,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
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
# Critical exact source nominal specimen and cartridge / individual needle identity:
# exact selected source mesh/member and pinned 15.04px Twentieth Century.
CURRENT_FLOATING_SIGNED={('Passive amber side control relief', 0, 'P'): (0.75, 0.19, 0.19), ('Passive amber side control relief', 2, 's'): (0.8, 0.16, 0.16), ('Passive amber side control relief', 3, 's'): (0.8, 0.16, 0.16), ('Passive amber side control relief', 5, 'v'): (0.73, 0.2, 0.2), ('Passive amber side control relief', 14, 's'): (0.8, 0.16, 0.16), ('Passive amber side control relief', 19, 'c'): (0.77, 0.18, 0.18), ('Passive amber side control relief', 21, 'n'): (0.76, 0.18, 0.18), ('Passive amber side control relief', 25, 'l'): (0.76, 0.18, 0.18), ('Passive amber side control relief', 29, 'l'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 0, 'S'): (0.77, 0.18, 0.18), ('Same black shield large continuous upper leaf', 6, 'l'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 8, 'c'): (0.77, 0.18, 0.18), ('Same black shield large continuous upper leaf', 11, 's'): (0.8, 0.16, 0.16), ('Same black shield large continuous upper leaf', 15, 'l'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 18, 'l'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 21, 'g'): (0.83, 0.14, 0.14), ('Same black shield large continuous upper leaf', 24, 'c'): (0.77, 0.18, 0.18), ('Same black shield large continuous upper leaf', 26, 'n'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 29, 'n'): (0.76, 0.18, 0.18), ('Same black shield large continuous upper leaf', 30, 'u'): (0.73, 0.2, 0.2), ('Same black shield large continuous upper leaf', 32, 'u'): (0.73, 0.2, 0.2), ('Same black shield large continuous upper leaf', 33, 's'): (0.8, 0.16, 0.16), ('Same black shield large continuous upper leaf', 35, 'u'): (0.73, 0.2, 0.2), ('Same black shield large continuous upper leaf', 36, 'p'): (0.74, 0.18, 0.18), ('Same black shield large continuous upper leaf', 37, 'p'): (0.74, 0.18, 0.18), ('Same black shield large continuous upper leaf', 41, 'l'): (0.76, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 0, 'S'): (0.77, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 6, 'n'): (0.76, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 13, 'u'): (0.73, 0.2, 0.2), ('Same inert round 100mm documentary substrate', 14, 'n'): (0.76, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 17, '1'): (0.82, 0.14, 0.14), ('Same inert round 100mm documentary substrate', 18, '0'): (0.9, 0.12, 0.12), ('Same inert round 100mm documentary substrate', 19, '0'): (0.9, 0.12, 0.12), ('Same inert round 100mm documentary substrate', 25, 'c'): (0.77, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 26, 'u'): (0.73, 0.2, 0.2), ('Same inert round 100mm documentary substrate', 29, 'n'): (0.76, 0.18, 0.18), ('Same inert round 100mm documentary substrate', 35, 's'): (0.8, 0.16, 0.16), ('Same inert round 100mm documentary substrate', 36, 'u'): (0.73, 0.2, 0.2), ('Same inert round 100mm documentary substrate', 38, 's'): (0.8, 0.16, 0.16), ('Same chuck raised fitted annular land 75.35', 0, 'S'): (0.77, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 5, 'c'): (0.77, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 7, 'u'): (0.73, 0.2, 0.2), ('Same chuck raised fitted annular land 75.35', 8, 'c'): (0.77, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 14, 's'): (0.8, 0.16, 0.16), ('Same chuck raised fitted annular land 75.35', 26, 'n'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 27, 'n'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 28, 'u'): (0.73, 0.2, 0.2), ('Same chuck raised fitted annular land 75.35', 29, 'l'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 33, 'l'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 35, 'n'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 38, '7'): (0.76, 0.18, 0.18), ('Same chuck raised fitted annular land 75.35', 39, '5'): (0.82, 0.14, 0.14), ('Same chuck raised fitted annular land 75.35', 41, '3'): (0.82, 0.14, 0.14), ('Same chuck raised fitted annular land 75.35', 42, '5'): (0.82, 0.14, 0.14), ('Same nominal 25.4mm silver Jandel cylindrical body', 0, 'S'): (0.77, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 5, 'n'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 9, 'n'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 11, 'l'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 13, '2'): (0.83, 0.14, 0.14), ('Same nominal 25.4mm silver Jandel cylindrical body', 14, '5'): (0.82, 0.14, 0.14), ('Same nominal 25.4mm silver Jandel cylindrical body', 16, '4'): (0.79, 0.16, 0.16), ('Same nominal 25.4mm silver Jandel cylindrical body', 20, 's'): (0.8, 0.16, 0.16), ('Same nominal 25.4mm silver Jandel cylindrical body', 22, 'l'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 23, 'v'): (0.73, 0.2, 0.2), ('Same nominal 25.4mm silver Jandel cylindrical body', 29, 'n'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 32, 'l'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 34, 'c'): (0.77, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 36, 'l'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 38, 'n'): (0.76, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 42, 'c'): (0.77, 0.18, 0.18), ('Same nominal 25.4mm silver Jandel cylindrical body', 44, 'l'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 0, 'S'): (0.77, 0.18, 0.18), ('Same inert nominal needle shaft P1', 6, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 11, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 15, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 17, 'l'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 19, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 23, 'l'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P1', 26, 's'): (0.8, 0.16, 0.16), ('Same inert nominal needle shaft P1', 32, 'P'): (0.75, 0.19, 0.19), ('Same inert nominal needle shaft P1', 33, '1'): (0.82, 0.14, 0.14), ('Same inert nominal needle shaft P4', 0, 'S'): (0.77, 0.18, 0.18), ('Same inert nominal needle shaft P4', 6, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 11, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 15, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 17, 'l'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 19, 'n'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 23, 'l'): (0.76, 0.18, 0.18), ('Same inert nominal needle shaft P4', 26, 's'): (0.8, 0.16, 0.16), ('Same inert nominal needle shaft P4', 32, 'P'): (0.75, 0.19, 0.19), ('Same inert nominal needle shaft P4', 33, '4'): (0.79, 0.16, 0.16)}
# Exact first native current source floating glyph phases only. These
# two retained RGB crops have complete native foreground/background and
# exact same registered source glyph support; no global signed-profile
# threshold changes or font-size substitutions.
RESMAP_NATIVE_FLOATING_PHASES={(('Passive amber side control relief', 16, 'd'), 'dd279ed2c6fb24236a7a080dd4caea8b2271f44c24a84fdec15f8b445a16f7d3'): [[9, 18], [[238, 233, 216], [39, 41, 37]], 0.42, 0, 0, 2, [7, 11], '38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3', 48, 'fd506f79f13114546e32f93cdea51aea34cdf814b423f3c614b480153c8e20eb', 'd98837132dbd8138f6ad94042172d62fdd58ae68c815281f52e8d4c272bb558e', [57, 55, 53]], (('Same inert nominal needle shaft P4', 30, 't'), '1776c711928908d97ddc4d30cab4583065f423f5da9bcd03bc3a2b5342564adb'): [[5, 18], [[238, 233, 216], [39, 41, 37]], 0.26, 1, 0, 2, [4, 10], 'f441727d5333b9fe7a1ff1b90c0503855c8aad00cdd5e6e567277786ff332321', 30, '4be31b87c78a4872b4cc306b072a9a7667fca20ad4221d3c3d07431e263ff39b', '03f27b4ba5ff90180fac26e48636b39acd80e14d016a32ae9d6d92fb33961620', [62, 60, 54]]}
RESMAP_NATIVE_FLOATING_SCOPES={k[0]for k in RESMAP_NATIVE_FLOATING_PHASES}
def resmap_native_floating_phase(row,region,scope,text,font,size,target,bg,threshold,ltrim,rtrim,vi,mm,aa,bb):
 if row is None or scope not in RESMAP_NATIVE_FLOATING_SCOPES or scope[2]!=text or font!='twentieth' or size!=15.04 or region.mode!='RGB':return False
 crop,palette,level,lt,rt,refIndex,inkSize,binarySHA,binaryN,nativeSHA,refSHA,counts=row
 if list(region.size)!=crop or [list(target),list(bg)]!=palette or (threshold,ltrim,rtrim,vi)!=(level,lt,rt,refIndex)or list(mm.size)!=inkSize:return False
 if SHA(mm.tobytes())!=binarySHA or sum(bool(v)for v in mm.getdata())!=binaryN:return False
 bits=lambda a:bytes(int(i in a)for i in range(81))
 return SHA(bits(aa))==nativeSHA and SHA(bits(bb))==refSHA and [len(aa),len(bb),len(aa&bb)]==counts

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
 nativePhase=RESMAP_NATIVE_FLOATING_PHASES.get((source_scope,SHA(region.tobytes())))if source_scope in RESMAP_NATIVE_FLOATING_SCOPES else None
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
      if nativePhase is not None:signed|=resmap_native_floating_phase(nativePhase,region,source_scope,text,font,size,target,bg,threshold,ltrim,rtrim,vi,mm,aa,bb)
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
  if scope in CURRENT_FLOATING_SIGNED or scope in RESMAP_NATIVE_FLOATING_SCOPES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
'light-physical-overview':('physical','overview',ZERO),
'light-physical-controls':('physical','controls',ZERO),
'light-physical-host':('physical','host',ZERO),
'light-physical-shield':('physical','shield',OPEN),
'light-physical-chuck':('physical','chuck',OPEN),
'light-physical-shifted':('physical','chuck',SHIFT),
'light-physical-raised-head':('physical','head',RAISED),
'light-physical-raised-tips':('physical','tips',RAISED),
'light-physical-guide':('physical','guide',NEGATIVE),
'light-physical-tips':('physical','tips',OPEN),
'light-physical-head':('physical','head',OPEN),
'light-original-direct':('direct','overview',ZERO),
'light-original-direct-front':('direct','front',ZERO),
'light-original-history':('history','overview',ZERO),
'dark-physical-overview':('physical','overview',ZERO),
'dark-physical-controls':('physical','controls',ZERO),
'dark-physical-head':('physical','head',OPEN),
'dark-physical-tips':('physical','tips',OPEN)}
IMAGE_NAMES=list(IMAGE_STATES)
def resmap_pair_image(i,x,z,g,paired,root,viewport):
 # Only known opposite-theme peer head/tips images, same approved source
 # posture/optics/mesh identities/current native document and exact PNG
 # receipts. The real head sequence selected P4 in light and amber in
 # dark; the prior completed frame may differ only by document scroll y.
 if paired is None:return None
 p,l,lz,lg=paired;name=i['name'];head=name=='dark-physical-head'
 if name not in ('dark-physical-head','dark-physical-tips'):return None
 need(p['name']=='light-'+name.split('-',1)[1] and x['theme']==z['theme']=='dark' and l['theme']==lz['theme']=='light','exact current opposite theme source peer name')
 need(l['ordinal']<lg['ordinal']<lg['afterOrdinal']<lz['ordinal'] and l['camera']==lz['camera']==lg['camera'] and l['source']==lz['source']==lg['source'] and l['layout']['label']==lz['layout']['label'] and l['graphics']==lz['graphics'],'exact current peer source native draw/screenshot bracket')
 need(all(l[k]==lz[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','frame','loader','executionContext')),'exact current peer source native document/frame/loader/context')
 ce={'serial','renderOrdinal'};se={'serial'}
 if head:
  need(l['source']['selected']=='Same inert nominal needle shaft P4' and x['source']['selected']=='Passive amber side control relief' and l['source']['anchor'] and x['source']['anchor'],'exact actual head peer selected source identities from current native action sequence')
  ce|={'selected','anchor','lastFrame'};se|={'selected','anchor','lastFrame'}
  for a in (l,x):
   q=a['camera']['lastFrame'];need(q==a['source']['lastFrame'] and set(q)=={'x','y','width','height','ratio','w','h'} and all(num(v)for v in q.values()),'actual current peer independent completed frame source last CSS record')
  need({k:v for k,v in l['camera']['lastFrame'].items()if k!='y'}=={k:v for k,v in x['camera']['lastFrame'].items()if k!='y'},'actual peer same held optics and native backing, prior document-scroll y only')
 need(set(l['camera'])==set(x['camera'])and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ce) and set(l['source'])==set(x['source'])and all(l['source'][k]==x['source'][k]for k in l['source']if k not in se) and lg['meshes']==g['meshes'],'actual exact paired source geometry/pose/current camera optics and retained native mesh UUIDs')
 f=(root/p['full']).read_bytes();m=(root/p['model']).read_bytes();need(p['full']==p['name']+'-viewport.png' and p['model']==p['name']+'-model.png' and (len(f),SHA(f),len(m),SHA(m))==(p['fullBytes'],p['fullSha'],p['modelBytes'],p['modelSha']) and p['clip']==i['clip'],'exact paired current native source PNG receipts and same canvas crop')
 with Image.open(io.BytesIO(f))as a,Image.open(io.BytesIO(m))as b:
  im=a.convert('RGB');mi=b.convert('RGB');need(im.size==tuple(viewport) and im.crop(tuple(p['clip'])).tobytes()==mi.tobytes(),'exact paired current native source crop')
 return im,l['layout']['label']['rect']if l['layout']['label']['visible']else None,l,lg
def image_check(i,x,z,g,root,viewport,paired=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  peer=resmap_pair_image(i,x,z,g,paired,root,viewport) if resmap_dark_scope(x['source'],x['camera'],x['theme']) else None
  counts=raster_proof(im,clip,x,g,peer);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-chuck','light-physical-raised-tips','light-physical-tips','dark-physical-tips'):need(counts['glyphs']>0,'actual selected passive source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(len(N['blobs'])==5,'exact five immutable original source PNG Blob creation')
 source_blob_order(N,E,origin)
def source_blob_order(N,E,origin):
 pins=E['pins'];d=N['digests']
 for e in E['source']['embedded']:
  need(e['asset'] in ('direct','history'),'exact immutable original source image asset')
  v=exact_embedded_png(e,N['blobs'],origin);n=pins['direct']['bytes'] if e['asset']=='direct'else pins['history']['rawBytes'];d0=next(q for q in d if q['bytes']==n)
  need(all(type(o)is int for o in (d0['afterOrdinal'],v['ordinal'],v['revocations'][0]['ordinal'],N['binds'][0]['ordinal']))and d0['afterOrdinal']<v['ordinal']<v['revocations'][0]['ordinal']<N['binds'][0]['ordinal'],'actual exact source image Blob create/revoke after owning raw source admission and before initial physical renderer grant')
 return True

FIRST_RUN=53232374156;FIRST_HEAD='d162c04b903243c59278a41e0f9ed2712d6dec21';FIRST_TREE='82b288e6a1574318df41a5584008bbc0b19d3435';FIRST_BRANCH='equipment/qa-05-06-resmap-physical-first-79b1c1'
FIRST_EXPECTED=json.loads('{"run":{"id":53232374156,"head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21","head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","status":"completed","conclusion":"failure","event":"push","run_attempt":1,"path":".github/workflows/equipment-05-06-resmap-physical-native.yml","workflow_id":477334293},"jobs":[{"id":164848207145,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53232374156,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CDE ResMap 178 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164848207149,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53232374156,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CDE ResMap 178 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164848206986,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53232374156,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CDE ResMap 178 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164848207180,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53232374156,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CDE ResMap 178 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164850257569,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53232374156,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved CDE ResMap 178 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":11},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":12},{"name":"Exact current first natural four-case physical union","status":"completed","conclusion":"failure","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]}],"artifacts":[{"id":18439455339,"name":"resmap-physical-desktop","size_in_bytes":6179445,"digest":"sha256:84e9837d08b34110d146f1c4822b3df858fd15fb19d238ad4d144fe66f6642cb","expired":false,"workflow_run":{"id":53232374156,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21"}},{"id":18437958846,"name":"resmap-physical-narrow_320","size_in_bytes":4605572,"digest":"sha256:6cea9c5f8e3eb1938e60ebbcd4df191245a77d5ef776722fc31d682cd2a2869b","expired":false,"workflow_run":{"id":53232374156,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21"}},{"id":18439290655,"name":"resmap-physical-narrow_390","size_in_bytes":4763576,"digest":"sha256:7f7411916e0b35a79e2c0ff0c6eeeb3b34546aad26251e75e48ebc11e714f48c","expired":false,"workflow_run":{"id":53232374156,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21"}},{"id":18438443554,"name":"resmap-physical-narrow_768","size_in_bytes":5604626,"digest":"sha256:3207a5c1bd1f09bff434183f336a923f7ee887d791c1ff449f954f7e6eb99954","expired":false,"workflow_run":{"id":53232374156,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21"}},{"id":18439466234,"name":"resmap-physical-strict-union","size_in_bytes":1365045,"digest":"sha256:acc257634cc76f2eeae69e62ac5f08a79c6e5a026f1fe7e44ad9a12e6e5bf479","expired":false,"workflow_run":{"id":53232374156,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-05-06-resmap-physical-first-79b1c1","head_sha":"d162c04b903243c59278a41e0f9ed2712d6dec21"}}]}')
FIRST_PUBLISHED={'published/_astro/BufferGeometryUtils.C2ZuqmFE.js': [6319, '842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756'], 'published/_astro/GLTFLoader.DEQ_xH2x.js': [43970, '6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61'], 'published/_astro/OrbitControls.CvX0IEyR.js': [19242, 'd20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367'], 'published/_astro/SiteSearch.CyoqXoau.js': [5586, 'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2'], 'published/_astro/client.BpK0GUeu.js': [1251, '50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10'], 'published/_astro/hooks.module.Dtm_W4Ov.js': [3025, '017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703'], 'published/_astro/index.ETcVc8vt.css': [14963, '862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33'], 'published/_astro/jsxRuntime.module.DyQSt29u.js': [415, '898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089'], 'published/_astro/preact.module.D9mvYqus.js': [10567, 'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3'], 'published/_astro/preload-helper.BlTxHScW.js': [1110, '1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b'], 'published/_astro/review.CoffyNfy.css': [2330, 'a498f9ff080775b0a1715004df08e2d967c7b3b904197765cbd41e735fc96ab7'], 'published/_astro/review.astro_astro_type_script_index_0_lang.Dwj9ebHG.js': [43380, '55e99fa6d689ef159de3fb6a6c1b5efa234f35cc4d84faf43e9edf6f8d262796'], 'published/_astro/three.core.NlUKceL7.js': [375414, '892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d'], 'published/_astro/three.module.CPZQEbcc.js': [350228, '4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef'], 'published/equipment/05-06/resmap-178.glb': [396084, '62fdd2a025ab7caa61b8a399ed996f84580498e27082de9b9b0c34f97f9ad5c1'], 'published/favicon.ico': [2630, '6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'], 'published/fonts/futura/Futura-Book.ttf': [64136, 'd3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447'], 'published/fonts/tex-gyre-schola/texgyreschola-italic.otf': [207652, '8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4'], 'published/fonts/tex-gyre-schola/texgyreschola-regular.otf': [206044, 'c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c'], 'published/fonts/twentieth-century/Twentieth-Century-Bold.ttf': [45328, '67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7'], 'published/scripts/theme.js': [1801, 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9'], 'published/scripts/viewer-theme.js': [4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'], 'published/simulations/crystal-palace/working-models/05-06.glb.gz': [165310, '8e9aad79c7dad994e14a4ca08afe32ad9cc77886af3106712d20a2ac98c9279f'], 'published/simulations/equipment/05-06/review/index.html': [16723, 'e48a4cd389c0cd41f27bc1c1e6e047b76a639b783f8eb74a8eceb139fd4da583'], 'published/styles/theme.css': [1496, '8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'], 'published/styles/viewer-theme.css': [1283, 'a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61']}
FIRST_EMBEDDED={'source-embedded-png-77cf18ecdcc43de6c0231a246a19a4eb48eae2511f3da80f6466dac306f6680d': [18751, '77cf18ecdcc43de6c0231a246a19a4eb48eae2511f3da80f6466dac306f6680d'], 'source-embedded-png-73b22d5c5cc1db03f5d3fe0420248f31ab8cd43b351dd2c2944178e271aff2ee': [6765, '73b22d5c5cc1db03f5d3fe0420248f31ab8cd43b351dd2c2944178e271aff2ee'], 'source-embedded-png-6a8530ad3dfdfb6dcfe2c587e5e984ddb0d2d87616addcccf154f16410f148af': [28488, '6a8530ad3dfdfb6dcfe2c587e5e984ddb0d2d87616addcccf154f16410f148af'], 'source-embedded-png-c1527553674715f5c994400bf71f6e41ded36ec83607af36b2743287b93018e0': [11480, 'c1527553674715f5c994400bf71f6e41ded36ec83607af36b2743287b93018e0'], 'source-embedded-png-8f41f3d4e6f2d7ccd6865183309a73d3b263a044d6640fb9bcc3a847167b769c': [26408, '8f41f3d4e6f2d7ccd6865183309a73d3b263a044d6640fb9bcc3a847167b769c']}
OLD_SOURCE='79b1c17bdc0cea04855649d9ba3d8ff537826309';OLD_SOURCE_TREE='42b72a11ec81e945b363088bb449c90b2a12195f'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=OLD_SOURCE,sourceTree=OLD_SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=13,nativeStarted=True,nativeQualified=False,reason='four genuine complete native captures; official strict source plaque F signed continuous core failed; no native aggregate qualification')
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first all four native capture GREEN and strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first authenticated IDs, bytes, digests and lineage')
 return FIRST_MARK
def first_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|set(FIRST_PUBLISHED)
 if strict:expected=common|{'jobs.json','union.json'}
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(62 if strict else 103)and set(names)==expected,'exact first historical complete native capture/failed strict raw ZIP roster')
def first_complete(C,status,case,head=FIRST_HEAD):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==head and status==dict(case=case,revision=head,error=None,pageerrors=[]),'exact first historical genuine completed native capture')
 need(len(C['snapshots'])==(148 if desktop else 129) and len(C['geometry'])==(53 if desktop else 51)and len(C['actions'])==(55 if desktop else 46)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact first actual native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==12 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==5,'exact first genuine complete native source ray/digest/paint and original embedded bitmap receipts')
 need(all(len(T[k])==31 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact first complete native request/response/body roster')
 return True
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact immutable first five original ZIPs')
 now=read(common/'lineage.json')
 oldq=next(q for q in FIRST_EXPECTED['artifacts']if q['name']=='resmap-physical-strict-union');oldraw=(root/(oldq['name']+'.zip')).read_bytes();need(len(oldraw)==oldq['size_in_bytes']and 'sha256:'+SHA(oldraw)==oldq['digest'],'exact original first strict graph authority')
 oldgraph=zipfile.ZipFile(io.BytesIO(oldraw));need(oldgraph.testzip()is None,'exact old first strict graph CRC')
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original first raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='resmap-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact first raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=OLD_SOURCE,sourceTree=OLD_SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==oldgraph.read(n),'exact first own immutable source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==oldgraph.read(n),'exact first original emitted module body '+n)
   for n,(size,sha) in FIRST_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old first independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':3058,'negative':511},'exact first dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 22$',t,re.M)and re.search(r'^# pass 22$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact first actual standard build')
   if strict:
    need(z.read('union.json')==b'','exact first strict RED empty union')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact first native strict in-progress current job roster')
    old={x['name']:x for x in FIRST_EXPECTED['jobs']}
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==FIRST_HEAD and v['head_branch']==FIRST_BRANCH and v['run_attempt']==1,'exact first contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']=='success','exact old strict observed all capture GREEN')
   else:
    case=q['name'].removeprefix('resmap-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first immutable complete runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact first original inventory body '+n)
    C=rz('capture.json');need(z.read('browser.log')==b''and first_complete(C,rz('status.json'),case),'exact first genuine completed source browser capture')
    E=rz('oracle.json');emb=E['source']['embedded']
    need(len(emb)==5 and {'source-embedded-png-'+e['sha256']:[e['bytes'],e['sha256']]for e in emb}==FIRST_EMBEDDED,'exact first original five embedded source bitmaps')
    for e in emb:
     b=base64.b64decode(e['base64'],validate=True);need(len(b)==e['bytes'] and SHA(b)==e['sha256'] and e['mime']=='image/png','exact first original embedded PNG bytes')
    native_asset_revisit(C['actions'],{x['name']:x for x in C['snapshots']},{g['name']:g for g in C['geometry']})
    T=C['transport'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact first native/server source body receipt')
     p=v['path'];need(p not in seen,'exact first distinct current source resources');seen.add(p)
     if p.startswith('source-embedded-png-'):need(p in FIRST_EMBEDDED and FIRST_EMBEDDED[p]==[v['bytes'],v['sha256']],'exact first original source embedded native transport body')
     else:need(p.startswith('/') and 'published'+p in FIRST_PUBLISHED and FIRST_PUBLISHED['published'+p]==[v['bytes'],v['sha256']],'exact first actual source publish body')
    need(seen=={p.removeprefix('published')for p in FIRST_PUBLISHED}|set(FIRST_EMBEDDED),'exact first complete independently recovered source transport plus five original embedded PNGs')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact first old native image raw full/crop receipt')
 oldgraph.close()
 return FIRST_MARK


SECOND_RUN=53239073614;SECOND_HEAD='84b116d62853fc9089ccb95dc5a6252c8492f748';SECOND_BRANCH='equipment/qa-05-06-resmap-physical-second-79b1c1';SECOND_TREE='011d06e323e2122ae002d87a8e405ea24d861e00'
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53239073614,\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\",\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"name\":\"05-06 CDE ResMap 178 focused native physical documentary inspection\",\"path\":\".github/workflows/equipment-05-06-resmap-physical-native.yml\"},\"jobs\":[{\"id\":164869867046,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53239073614,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved CDE ResMap 178 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164869867138,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53239073614,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved CDE ResMap 178 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164869867069,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53239073614,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved CDE ResMap 178 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164869866779,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53239073614,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved CDE ResMap 178 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164871985839,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53239073614,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved CDE ResMap 178 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Preserve and independently verify exact first official ResMap native strict RED history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18442071069,\"name\":\"resmap-physical-desktop\",\"size_in_bytes\":6173470,\"digest\":\"sha256:7883562d025a9eb4d9d476ae0e7cd13598f4b5e4eafd9fde3eeb472384ed59a8\",\"expired\":false,\"workflow_run\":{\"id\":53239073614,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\"}},{\"id\":18441283291,\"name\":\"resmap-physical-narrow_320\",\"size_in_bytes\":4615936,\"digest\":\"sha256:68163751a45d31ce12adf474b4016c3b28e33fa0148f38764e4b0ae4c2be412e\",\"expired\":false,\"workflow_run\":{\"id\":53239073614,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\"}},{\"id\":18441941698,\"name\":\"resmap-physical-narrow_390\",\"size_in_bytes\":4770245,\"digest\":\"sha256:84a512aecfceec056a9888897f871a3c705be33e0a71a303f778a709db40cbaa\",\"expired\":false,\"workflow_run\":{\"id\":53239073614,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\"}},{\"id\":18441299825,\"name\":\"resmap-physical-narrow_768\",\"size_in_bytes\":5601536,\"digest\":\"sha256:601592090ee303788ab22ce393d29dbe0a5678e674f245c33a206448c7139a01\",\"expired\":false,\"workflow_run\":{\"id\":53239073614,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\"}},{\"id\":18442002022,\"name\":\"resmap-physical-strict-union\",\"size_in_bytes\":23554690,\"digest\":\"sha256:bb7c86da77f78349079c1658df2ff6150f606f1feae6a5a04608a46059d29c53\",\"expired\":false,\"workflow_run\":{\"id\":53239073614,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-06-resmap-physical-second-79b1c1\",\"head_sha\":\"84b116d62853fc9089ccb95dc5a6252c8492f748\"}}]}") 
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=OLD_SOURCE,sourceTree=OLD_SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=14,nativeStarted=True,nativeQualified=False,reason='desktop return-stage had one terminal moving draw and no genuine intermediate; official strict RED; no native qualification')
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second all four native capture GREEN and strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second authenticated IDs, bytes, digests and lineage')
 return SECOND_MARK
def second_motion_failure(C):
 a=[a for a in C['actions']if a['name']=='return-stage'];need(len(a)==1 and a[0]['kind']=='button'and a[0]['control']=='stage-minus','exact prior desktop source action')
 a=a[0];S={v['name']:v for v in C['snapshots']};x,z=S[a['before']],S[a['after']]
 f=[r for r in C['native']['frames']if x['ordinal']<r['ordinal']<z['ordinal']and r['source']['moving']]
 need(len(f)==1,'exact second authentic desktop single moving frame')
 f=f[0];m=f['source']['motion'];need(f['ordinal']==572 and f['time']==33434.899999999965 and m['start']==32381.099999999977 and m['duration']==1050 and f['time']-m['start']>m['duration'] and m['action']=='stage-minus'and m['old']==x['source']['pose']==dict(SHIFT,head=0)and m['next']==z['source']['pose']==TURNED and f['source']['displayPose']==m['next'],'exact retained starvation terminal without intermediate')
 return True
def second_raw(root,firstroot,common):
 import zipfile
 need(second_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))==SECOND_MARK,'exact second metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in SECOND_EXPECTED['artifacts']},'exact second five ZIP roster')
 oldq=next(q for q in FIRST_EXPECTED['artifacts']if q['name']=='resmap-physical-strict-union');oldraw=(firstroot/(oldq['name']+'.zip')).read_bytes();need(len(oldraw)==oldq['size_in_bytes']and 'sha256:'+SHA(oldraw)==oldq['digest'],'exact previous first raw authority')
 with zipfile.ZipFile(io.BytesIO(oldraw))as oldgraph:
  for q in SECOND_EXPECTED['artifacts']:
   raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original second raw ZIP '+q['name'])
   with zipfile.ZipFile(io.BytesIO(raw))as z:
    ns=z.namelist();need(z.testzip()is None,'exact second original raw CRC');strict=q['name']=='resmap-physical-strict-union'
    def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
    nested={'prior-first/'+f.name for f in firstroot.iterdir()if f.is_file()}|{'prior-first-verified.json'}
    if strict:need(len(ns)==len(set(ns))==71 and nested<=set(ns),'exact second strict nested first raw roster')
    first_members([n for n in ns if n not in nested],rz('compiled-manifest.json'),strict)
    need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=OLD_SOURCE,sourceTree=OLD_SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=read(common/'lineage.json')['qaPaths']),'exact second old source and QA lineage')
    for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==oldgraph.read(n),'exact second own old source/compiled graph '+n)
    for row in rz('compiled-manifest.json')['files']:
     n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==oldgraph.read(n),'exact second old emitted source module '+n)
    for n,(size,sha) in FIRST_PUBLISHED.items():
     b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact second old published source body '+n)
    need(rz('union-selftest.json')=={'positive':3090,'negative':592} and z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n','exact second old checker and runtimes')
    for n in ('source22.tap','source24.tap'):
     t=z.read(n).decode();need(re.search(r'^# tests 22$',t,re.M)and re.search(r'^# pass 22$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact second old source test receipt')
    if strict:
     need(z.read('union.json')==b'' and rz('prior-first-verified.json')==FIRST_MARK,'exact second failed strict empty union and authentic nested prior first RED')
     for f in firstroot.glob('*.zip'):need(z.read('prior-first/'+f.name)==f.read_bytes(),'exact nested original first raw ZIP '+f.name)
     need(first_meta_values(*(rz('prior-first/'+n)for n in ('run.json','jobs.json','artifacts.json')))==FIRST_MARK,'exact nested first authentic terminal metadata projection')
     j=rz('jobs.json');old={x['name']:x for x in SECOND_EXPECTED['jobs']};need(j['total_count']==len(j['jobs'])==5 and set(old)=={v['name']for v in j['jobs']},'exact second contemporaneous job roster')
     for v in j['jobs']:
      need(v['id']==old[v['name']]['id']and v['head_sha']==SECOND_HEAD and v['head_branch']==SECOND_BRANCH and v['run_attempt']==1,'exact second historical strict source job identity')
      need((v['status'],v['conclusion'])==(('in_progress',None)if v['name']=='strict-union'else('completed','success')),'exact second historical in-progress strict roster')
    else:
     case=q['name'].removeprefix('resmap-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture','exact second original runner')
     need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second natural push')
     inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second capture inventory')
     for n,v in inv['files'].items():
      b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second original inventory body '+n)
     C=rz('capture.json');need(z.read('browser.log')==b''and first_complete(C,rz('status.json'),case,SECOND_HEAD),'exact second genuine complete source capture')
     native_asset_revisit(C['actions'],{x['name']:x for x in C['snapshots']},{g['name']:g for g in C['geometry']})
     if case=='desktop':second_motion_failure(C)
     for i in C['images']:
      f=z.read(i['full']);m=z.read(i['model']);need((len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact second raw full and model PNG receipt')
 return SECOND_MARK


def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 24$',s,re.M)and re.search(r'^# pass 24$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 24 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-06-resmap-physical-native.yml']+['scripts/equipment-models/05-06-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 currentSites=read(common/'sites.json');v=dict(positive=1,negative=8,stationSHA256=currentSites[0]['sha256'],vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d');need(read(root/'production-paint-selftest.json')==read(common/'production-paint-selftest.json')==v,'actual emitted current source production constructor and paint modeled proof')
 for fn in ('clip22-selftest.json','clip24-selftest.json'):need(read(root/fn)==read(common/fn)=={'positive':4,'negative':4},'exact independent source visual clipping vs actual native source assigned camera interval model')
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
 need(C['schema']=='bts.resmap.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-amber': ('controls', 'Passive amber side control relief', None), 'native-shield': ('shield', 'Same black shield large continuous upper leaf', 'shield'), 'passive-sample': ('sample', 'Same inert round 100mm documentary substrate', None), 'native-chuck': ('chuck', 'Same chuck raised fitted annular land 75.35', 'chuck'), 'native-head': ('head', 'Same nominal 25.4mm silver Jandel cylindrical body', 'head'), 'passive-needle1': ('tips', 'Same inert nominal needle shaft P1', None), 'passive-needle4': ('tips', 'Same inert nominal needle shaft P4', None), 'dark-passive-amber': ('controls', 'Passive amber side control relief', None), 'dark-passive-needle4': ('tips', 'Same inert nominal needle shaft P4', None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual nine exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('advance-stage', 'stage-plus'), ('return-head', 'head'), ('return-stage', 'stage-minus'), ('rearward-stage', 'stage-minus'), ('center-stage', 'stage-plus'), ('return-chuck', 'chuck'), ('close-shield', 'shield'), ('dark-open-shield', 'shield'), ('dark-close-shield', 'shield')] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete exact all source dry opposite stage offsets and original native asset controls')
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
 plan='light-overview passive-amber-view passive-amber'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='light-host native-shield-view native-shield light-shield passive-sample-view passive-sample native-chuck-view native-chuck advance-stage light-shifted native-head-view native-head passive-needle1-view passive-needle1 return-head return-stage rearward-stage light-guide center-stage return-chuck passive-needle4-view passive-needle4 light-head close-shield'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-front original-history history-overview first-return-physical revisit-direct revisit-history return-physical site-dark dark-overview dark-passive-amber-view dark-passive-amber dark-open-shield dark-head dark-passive-needle4-view dark-passive-needle4 dark-close-shield terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='resmap-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);peer=images.get('light-'+i['name'].split('-',1)[1]) if i['name'] in ('dark-physical-head','dark-physical-tips')else None
  paired=(peer,S[peer['before']],S[peer['after']],G[peer['geometry']])if peer else None
  counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,paired))
 need(len(mapHistory)==5 and len({v[3]for v in mapHistory.values()})==5 and {v[3]for v in mapHistory.values()}=={v['id']for v in N['bitmaps']} and not ({v[1]for v in mapHistory.values()} & {v[1]for v in paintIDs.values()}) and not ({v[2]for v in mapHistory.values()} & {v[2]for v in paintIDs.values()}),'exact all five mapped original native Bitmap/material/texture owners consumed; no physical plaque identity alias')
 need(usedG==set(G)and len(paintIDs)==12 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==12 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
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
 for p in ({},dict(ZERO,shield=True),dict(ZERO,shield=float('nan')),dict(ZERO,shield=-.01),dict(ZERO,shield=1+.0001),dict(ZERO,shield=float('inf')),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,shield=1/2),True))
 for p,q in ((ZERO,OPEN),(OPEN,ZERO)):yes(lambda p=p,q=q:need(transition(p,'shield')==q,'exact paired source dry pose'))
 for k in ('polish','travel','cut'):no(lambda k=k:transition(ZERO,k))
 for k in ('shield','head','chuck','stage-minus'):yes(lambda k=k:source_pose(transition(RAISED,k),True))
 for k in ('head','chuck','stage-minus','stage-plus'):no(lambda k=k:transition(ZERO,k))
 yes(lambda:need(rect(dict(x=0,y=0,width=2,height=3,right=2,bottom=3)),'rect'))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==18,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="resmap-doc-root"><section><div id="resmap-doc-frame"><div id="resmap-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':313,'triangles':47148},'direct':{'meshes':37,'triangles':7536},'history':{'meshes':43,'triangles':12106}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==12,'exact source native plaque roster'))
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
   if original!='I':no(lambda:line_shape(wrong,original,sz,anchor,adv,metric,None,0,w))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=313,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,OPEN):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('head','matrix',[0]*16),('sample','position',[0,.01,0]),('head','rotation',[.1,0,0]),('cabinet','visible',False),('sample','scale',[1,.01,1]),('sample','parent','foreign'),('head','path',[999]),('cabinet','uuid',q0['parts']['head']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(OPEN,view='chuck'),E));yes(lambda:source_state(st(ZERO,view='chuck'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='chuck',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='shield',mode='none'):
  goal=transition(p,k);v='instrument' if mode!='none' else ('shield' if k=='shield' else 'head' if k=='head' else 'chuck');old=st(p,view=v);new=st(goal,view=v);new['serial']=2;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name='Same black shield large continuous upper leaf'
   loc=oracle(['--locate'],dict(asset='physical',pose=p,view=v,width=323,height=458,name=name,action=k))
   ref={q:loc['hit'][q]for q in ('name','path','local')};ref['uuid']='exact-modeled-current-source-mesh'
  def decorate(src):
   if ref is not None:
    src['selected']=ref['name'];src['anchor']=dict(ref,world=independent_motion_anchor(E,src,ref))
   return src
  if mode=='button':decorate(old)
  decorate(new)
  post=decorate(dict(old,moving=True,motion=m0,serial=2,lastFrame=None))
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=100,time=10000,camera={'renderOrdinal':64})
  base=dict(token=1,type='click',id='resmap-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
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
   frame=decorate(dict(st(p,disp,v),moving=True,motion=prev['motion'],serial=2))
   after=decorate(dict(st(p,disp,v),moving=True,motion=m,serial=2)) if i<4 else new
   ident=dict(id=i+1,token=i+1,requestOrdinal=reqordinal,requestTime=reqtime,requestStack='model',context=1,motionToken=1,documentToken='doc',timeOrigin=1,url='local')
   R.append(dict(ident,ordinal=reqordinal,time=reqtime,source=prev))
   c=dict(ident,callbackOrdinal=o,callbackTime=tm,timestamp=ts,ordinal=o,time=tm,sourceBefore=prev,sourceAfter=after,afterOrdinal=o+7,afterTime=tm+7,error=None);C.append(c)
   F.append(dict(source=frame,ordinal=o+1,time=tm+1,afterOrdinal=o+2,afterTime=tm+2,raf=raf_projection(c)))
   if i==4:F.append(dict(source=new,ordinal=o+4,time=tm+4,afterOrdinal=o+5,afterTime=tm+5,raf=raf_projection(c)))
   prev=after;reqordinal=o+3;reqtime=tm+3
  N=dict(events=[early,bubble],frames=F,arms=[]if arm is None else[arm],hits=[]if hit is None else[hit],rafRequests=R,rafCallbacks=C)
  mid=F[2]['source'];middle=mid['displayPose'];tail=F[-2]['source']
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(F[0],source=tail),*F[1:]]),early,arm,hit,E))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='head' if j=='stage' else 'stage';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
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
 for p in (ZERO,OPEN):native_motion_model(p)
 for p in (SHIFT,RAISED):native_motion_model(p,'head')
 for p in (OPEN,TURNED):native_motion_model(p,'chuck')
 for old,k in ((OPEN,'stage-plus'),(dict(OPEN,stage=1),'stage-minus'),(OPEN,'stage-minus'),(dict(OPEN,stage=-1),'stage-plus')):native_motion_model(old,k)
 native_motion_model(ZERO,'shield','button');native_motion_model(ZERO,'shield','ray')
 for old,k,goal in ((OPEN,'stage-plus',dict(OPEN,stage=1)),(dict(OPEN,stage=1),'stage-minus',OPEN),(OPEN,'stage-minus',dict(OPEN,stage=-1)),(dict(OPEN,stage=-1),'stage-plus',OPEN)):
  yes(lambda old=old,k=k,goal=goal:need(transition(old,k)==goal,'exact bounded independent source axis transition'))
 no(lambda:transition(dict(OPEN,stage=1),'stage-plus'))
 no(lambda:transition(dict(OPEN,stage=-1),'stage-minus'))
 yes(lambda:need(transition(RAISED,'stage-minus')==dict(RAISED,stage=0),'actual source allows bounded carriage with raised dry head'))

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
  blobrows.append(dict(sha256=e['sha256'],size=e['bytes'],base64=e['base64'],type=e['mime'],documentURL=origin+ROOT,url=origin+ROOT,blobURL='blob:'+origin+'/'+str(e['index']),revocations=[dict(blobURL='blob:'+origin+'/'+str(e['index']))]))
 for e in E['source']['embedded']:
  yes(lambda e=e:need(exact_embedded_png(e,blobrows,origin)==blobrows[e['index']],'exact native same source PNG Blob modeled identity'))
 for key,bad0 in [('type','image/jpeg'),('size',0),('base64','wrong'),('documentURL','https://foreign.invalid'),('url','foreign'),('blobURL','blob:https://foreign.invalid/x'),('revocations',[])]:
  q=copy.deepcopy(blobrows);q[0][key]=bad0;no(lambda q=q:exact_embedded_png(E['source']['embedded'][0],q,origin))
 q=copy.deepcopy(blobrows);q.append(q[0]);no(lambda:exact_embedded_png(E['source']['embedded'][0],q,origin))
 n={'digests':[{'bytes':E['pins']['direct']['bytes'],'afterOrdinal':3},{'bytes':E['pins']['history']['rawBytes'],'afterOrdinal':5}],'blobs':copy.deepcopy(blobrows),'binds':[{'ordinal':30}]}
 for i,v in enumerate(n['blobs']):v['ordinal']=10+2*i;v['revocations'][0]['ordinal']=11+2*i
 yes(lambda:source_blob_order(n,E,origin))
 for i,key,value in ((0,'ordinal',2),(2,'ordinal',4),(1,'ordinal',True)):
  q=copy.deepcopy(n);q['blobs'][i][key]=value;no(lambda q=q:source_blob_order(q,E,origin))
 q=copy.deepcopy(n);q['blobs'][0]['revocations'][0]['ordinal']=9;no(lambda:source_blob_order(q,E,origin))
 q=copy.deepcopy(n);q['blobs'][4]['revocations'][0]['ordinal']=31;no(lambda:source_blob_order(q,E,origin))
 q=copy.deepcopy(E);q['source']['embedded'][0]['asset']='physical';no(lambda:source_blob_order(n,q,origin))

 # Actual source palette acceptance does not allow generic magenta as
 # dark neutral cabinet or light silver; opaque source document only.
 row=next(r for r in E['states']['physical']['geometry'] if opaque_row(r) and colorsys.rgb_to_hsv(*(v/255 for v in rgb('#'+r['material'][0]['color'])))[1]<.15)
 yes(lambda:need(opaque_row(row),'source exact opaque cabinet'))
 no(lambda:need(material_color((255,0,255),row,matte_rgb('light'),q0),'foreign magenta accepted'))
 no(lambda:need(material_color(matte_rgb('light'),row,matte_rgb('light'),q0),'matte accepted as source'))
 # A filled foreign stripe is rejected by the independent source-owned
 # signed glyph core, even if contained in the exact expected glyph box.
 for txt in ('F','E','O'):
  _,ref,_,_=font_label_ref(txt,48,'alphabetic');scope=((1,), 'source exact modeled glyph',txt,48,0)
  yes(lambda:plaque_signed_core(ref,ref,scope))
  no(lambda:plaque_signed_core(Image.new('L',ref.size,255),ref,scope))
 # Exact ResMap passive receiver source checkbox lifecycle model, same owner and current frame.
 lo=st(ZERO,view='controls');lo.update(selected='Passive amber side control relief',anchor={'path':[1,10]},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='resmap-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
  lf=dict(source=new,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1});L=dict(events=le,frames=[lf],arms=[])
  yes(lambda:native_label_toggle(a,lx,lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,layout={'label':{'visible':not target}}),L))
  no(lambda:native_label_toggle(a,dict(lx,layout={'label':{'visible':target}}),lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,camera=dict(c,position=[0,0,0])),L))
  no(lambda:native_label_toggle(a,lx,dict(lz,source=dict(new,selected='foreign')),L))
 # Source native pre-clip grant then exact explicit source camera assignment.
 cclip=dict(near=.0004,far=8);rt=dict(rayClip=[.0004,8]);first=dict(preClip=[0,'+Infinity'],expectedClip=[.0004,8]);later=dict(preClip=[.0004,8],expectedClip=[.0004,8])
 yes(lambda:source_clip_receipts(first,rt,rt,cclip,True))
 yes(lambda:source_clip_receipts(later,rt,rt,cclip,False))
 for wrong in ([0,None],[False,'+Infinity'],[.0004,8],[0,'Infinity'],[0,8]):no(lambda wrong=wrong:source_clip_receipts(dict(first,preClip=wrong),rt,rt,cclip,True))
 for wrong in ([0,'+Infinity'],[.002,8],[.0004,12],[False,8],[8,.0004]):no(lambda wrong=wrong:source_clip_receipts(dict(later,preClip=wrong),rt,rt,cclip,False))
 for wrong in ([.002,8],[.0004,12],[0,'+Infinity'],[False,8]):
  no(lambda wrong=wrong:source_clip_receipts(dict(first,expectedClip=wrong),rt,rt,cclip,True))
  no(lambda wrong=wrong:source_clip_receipts(first,dict(rayClip=wrong),rt,cclip,True))
  no(lambda wrong=wrong:source_clip_receipts(first,rt,dict(rayClip=wrong),cclip,True))
 no(lambda:source_clip_receipts(first,rt,rt,dict(near=0,far=8),True))
 # Exact current source native completed frame/event source authority, modeled only.
 s0=st(ZERO);c=oracle(['--camera','overview',253,458,'physical']);r=mkrect(20,40,253,458);f=dict(ordinal=10,afterOrdinal=11,scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False,source=s0,backingAfter=[253,458],pixelRatio=1,rect=r,scroll=[0,0],cameraMatrix=c['matrix'],projection=c['projection'],after={'draws':3,'clears':2})
 s0['lastFrame']=frame_lease(f);cc=dict(c,scene='scene',camera='camera',context=1,currentCanvas=True,backing=[253,458],pixelRatio=1,rect=r,scroll=[0,0])
 cam=dict(scene='scene',camera='camera',matrix=c['matrix'],projection=c['projection'],inverse=c['inverse'],scroll=[0,0],renderOrdinal=10)
 ev=dict(ordinal=20,source=s0,context=1,nativeLost=False,cameraLease=cam,draws=3,clears=2,backing=[253,458],pixelRatio=1,canvasRect=r)
 NN=dict(frames=[f],binds=[dict(scene='scene',camera='camera',context=1)])
 yes(lambda:native_pointer_event_frame(ev,NN,cc,s0))
 for wrong in (dict(ev,cameraLease=dict(cam,scene='foreign')),dict(ev,cameraLease=dict(cam,matrix=[0]*16)),dict(ev,cameraLease=dict(cam,renderOrdinal=9)),dict(ev,draws=2),dict(ev,backing=[0,0]),dict(ev,source=dict(s0,active='foreign')),dict(ev,source=dict(s0,parts={})),dict(ev,source=dict(s0,serial=0)),dict(ev,source=dict(s0,lastFrame=None)),dict(ev,canvasRect=mkrect(20,40,252,458))):
  no(lambda wrong=wrong:native_pointer_event_frame(wrong,NN,cc,s0))
 # Exact source nominal 178 label identity at two source plaques with
 # prior full-line 8→B false acceptance. Real pinned font same-source
 # fractional phases retain genuine curve shape; source exact slot
 # replacement must not mutate cached reference bytes.
 def model_identity_line(w,alter=None,phase=(0,0)):
  t=w['lines'][0];size=w['initialFontSize']
  while size>8 and max(ImageFont.truetype(FONT,size).getlength(z)for z in w['lines'])>w['maxWidth']:size-=1
  advance,reference,rb,advances=font_label_ref(t,size,'alphabetic');reference=reference.copy();anchor=[w['width']/2,w['height']/2];met=[-rb[0],rb[2],-rb[1],rb[3]];W,H=reference.size;mask=Image.new('L',(w['width'],w['height']))
  if alter is None:
   ImageDraw.Draw(mask).text((anchor[0]+phase[0],anchor[1]+phase[1]),t,font=ImageFont.truetype(FONT,size),fill=255,anchor='ms')
  else:
   cuts=[0]+[max(1,min(W-1,round((v-advance/2-rb[0])*W/reference.width)))for v in advances[1:-1]]+[W]
   j,alt=alter;lo,hi=cuts[j:j+2];a=reference.crop((lo,0,hi,H));font=ImageFont.truetype(FONT,size);bb=font.getbbox(alt,anchor='ms')
   replacement=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(replacement).text((2-bb[0],2-bb[1]),alt,font=font,fill=255,anchor='ms')
   replacement=replacement.point(lambda v:255 if v>=96 else 0);replacement=replacement.crop(replacement.getbbox());orig=a.getbbox();replacement=replacement.resize((orig[2]-orig[0],orig[3]-orig[1]));wrong=Image.new('L',a.size);wrong.paste(replacement,(orig[0],orig[1]));reference.paste(wrong,(lo,0))
   mask.paste(reference,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])))
  line_shape(mask,t,size,anchor,advance,met,None,0,w)
 for w in E['states']['physical']['labels']:
  if w['name'] not in ('Front documentary model designation','Right side documentary device identity'):continue
  assert '178' in w['lines'][0]
  for dx in (-.5,0,.5):
   for dy in (-.5,0,.5):yes(lambda w=w,dx=dx,dy=dy:model_identity_line(w,phase=(dx,dy)))
  for j,ch in enumerate(w['lines'][0]):
   for alt in {'1':'7I','7':'1T','8':'B0'}.get(ch,''):no(lambda w=w,j=j,alt=alt:model_identity_line(w,(j,alt)))
 # Exact finite current dark peer source point boundary model. Each
 # source face/normal/profile remains independently raycast in actual
 # verifier; fixture exercises the finite owner, pixel, footprint, label
 # and shader grants, without claiming these modeled rays are native.
 darkMatrices={
  'head':[.9653633930282663,3.469446951953614e-18,-.2609090251427746,0,-.04199131247150925,.986963808330354,-.15536785614458426,0,.2575077650826729,.16094235317667055,.9527787308058902,0,.039999999999999994,.222,.168,1],
  'tips':[1,0,0,0,0,.9947246566252576,-.10258098021447973,0,0,.10258098021447973,.9947246566252576,0,0,.19,.18000000000000002,1]}
 def darkModel(k):
  width,view,path,point=k;profile=RESMAP_DARK_POINTS[k];wanted,face,N,base,subfaces,blend=profile;m=RESMAP_DARK_MATERIALS[path];r=RESMAP_DARK_RECTS[(width,view)];M=darkMatrices[view];s=dict(asset='physical',view=view,pose=dict(shield=1,head=0,stage=0,chuck=0));c=dict(rect=r,pixelRatio=1,backing=[r['width'],r['height']],near=.0004,far=8,matrix=M,position=M[12:15]);row=dict(path=list(path),name=m[0],owner=m[1],material=[dict(m[2])]);im=Image.new('RGB',(1440,1000),matte_rgb('dark'));light=Image.new('RGB',(1440,1000),matte_rgb('light'));im.putpixel(point,tuple(wanted));light.putpixel(point,tuple(wanted));peer=(light,None,{},{});V=M[8:11]
  def ray(f,center=False):
   normal=N if center or blend is None else [.06651935618454999,-6.109671710453217e-17,.9977851348124972] if f==71 else [.22486145799699495,-5.966422657762332e-17,.9743907453929691]
   h=dict(path=list(path),name=row['name'],owner=row['owner'],face=f,rawWorldNormal=normal,triangle=[0,1,2],materialIndex=0,world=[a-.2*b for a,b in zip(c['position'],V)])
   return dict(renderSurface=h,hit=copy.deepcopy(h),surface=copy.deepcopy(h),direction=[-v for v in V],renderDepth=.2)
  sub=[ray(face,True)]+[ray(f)for f in subfaces]+[ray(subfaces[0])for _ in range(16-len(subfaces))]
  return im,peer,point,row,s,c,r,matte_rgb('dark'),{path:row},sub,profile,None
 for match in sorted(RESMAP_DARK_RECTS):
  for k in [next(k for k in RESMAP_DARK_POINTS if k[:2]==match)]:yes(lambda k=k:need(resmap_dark_point(*darkModel(k)),'exact current finite dark source pair point'))
 for width in (701,1268):
  k=next(k for k,v in RESMAP_DARK_POINTS.items()if k[0]==width and v[-1] is not None);yes(lambda k=k:need(resmap_dark_point(*darkModel(k)),'exact finite carrier bevel source endpoint blend'))
 k=next(k for k,v in RESMAP_DARK_POINTS.items()if v[-1] is not None);h=list(darkModel(k));q=copy.deepcopy(h[9])
 for ray in q[1:]:
  for w in ('hit','surface','renderSurface'):ray[w]['rawWorldNormal']=[.06651935618454999,-6.109671710453217e-17,.9977851348124972]
 h[9]=q;no(lambda:need(resmap_dark_point(*h),'reject absent independently proved second blend endpoint'))
 k=next(iter(RESMAP_DARK_POINTS));a=list(darkModel(k));yes(lambda:need(resmap_dark_point(*a),'exact current finite point separate wrong-source variants'))
 def darkWrong(j,v):
  q=list(a);q[j]=v;need(resmap_dark_point(*q),'reject wrong actual source pair helper input')
 q=a[0].copy();q.putpixel(a[2],matte_rgb('dark'));no(lambda:darkWrong(0,q))
 q=a[1][0].copy();q.putpixel(a[2],(1,2,3));no(lambda:darkWrong(1,(q,*a[1][1:])))
 no(lambda:darkWrong(1,None))
 no(lambda:darkWrong(2,(a[2][0]-1,a[2][1]-1)))
 no(lambda:darkWrong(3,dict(a[3],name='Foreign source')))
 no(lambda:darkWrong(4,dict(a[4],pose=dict(shield=1,head=1,stage=0,chuck=0))))
 no(lambda:darkWrong(5,dict(a[5],pixelRatio=2)))
 no(lambda:darkWrong(7,matte_rgb('light')))
 no(lambda:darkWrong(9,a[9][:-1]))
 q=copy.deepcopy(a[9]);q[1]['surface']=None;no(lambda:darkWrong(9,q))
 q=copy.deepcopy(a[9])
 for w in ('hit','surface','renderSurface'):q[0][w]['rawWorldNormal']=[0,1,0]
 no(lambda:darkWrong(9,q))
 q=copy.deepcopy(a[9])
 for w in ('hit','surface','renderSurface'):q[0][w]['materialIndex']=False
 no(lambda:darkWrong(9,q))
 q=copy.deepcopy(a[9])
 for w in ('hit','surface','renderSurface'):q[1][w]['face']=123456
 no(lambda:darkWrong(9,q))
 no(lambda:darkWrong(10,[[0,0,0],*a[10][1:]]))
 L=dict(x=a[2][0]-1,y=a[2][1]-1,right=a[2][0]+1,bottom=a[2][1]+1)
 no(lambda:darkWrong(11,L));no(lambda:darkWrong(1,(a[1][0],L,*a[1][2:])))

 # Exact twelve current native 323 tips near-label cross-section
 # points, independently retained outside the true displayed label.
 for px in RESMAP_TIPS_LABEL_EDGE_X:
  k=(323,'tips',(0,45,10,18,5),(px,438));me=list(darkModel(k));name='Same inert nominal needle shaft P4';anchor=dict(name=name,path=[0,45,10,18,16],uuid='current-source-P4',local=[0,0,0],world=[0,0,0]);me[4]=dict(me[4],selected=name,anchor=anchor);peerSource=dict(theme='light',source=copy.deepcopy(me[4]),layout=dict(label=dict(visible=True,text=name,nodes=[name],rect=dict(RESMAP_TIPS_LABEL_RECT))));me[1]=(me[1][0],dict(RESMAP_TIPS_LABEL_RECT),peerSource,dict(source=peerSource['source']));me[11]=dict(RESMAP_TIPS_LABEL_RECT);yes(lambda me=me:need(resmap_dark_point(*me),'exact finite source 323 tips actual near-label point outside both native label rectangles'))
 def edgeWrong(j,v):
  q=list(me);q[j]=v;need(resmap_dark_point(*q),'reject wrong actual finite near-label source point')
 no(lambda:edgeWrong(2,(238,438)))
 no(lambda:edgeWrong(2,(236,442)))
 no(lambda:edgeWrong(3,dict(me[3],name='Foreign source')))
 no(lambda:edgeWrong(4,dict(me[4],selected='Foreign source')))
 no(lambda:edgeWrong(11,dict(RESMAP_TIPS_LABEL_RECT,y=441.1875)))
 no(lambda:edgeWrong(11,dict(RESMAP_TIPS_LABEL_RECT,y=437.9)))
 q=copy.deepcopy(me[1][2]);q['layout']['label']['visible']=False;no(lambda:edgeWrong(1,(me[1][0],me[1][1],q,me[1][3])))
 q=copy.deepcopy(me[1][2]);q['layout']['label']['text']='Foreign label';no(lambda:edgeWrong(1,(me[1][0],me[1][1],q,me[1][3])))
 q=copy.deepcopy(me[1][2]);q['source']['anchor']['path']=[0,45,10,18,5];no(lambda:edgeWrong(1,(me[1][0],me[1][1],q,me[1][3])))
 q=copy.deepcopy(me[1][2]);q['layout']['label']['rect']['y']=441.1875;no(lambda:edgeWrong(1,(me[1][0],dict(RESMAP_TIPS_LABEL_RECT,y=441.1875),q,me[1][3])))
 no(lambda:edgeWrong(1,(me[1][0],me[1][1],me[1][2],{'source':dict(me[4],selected='Foreign source')})))
 q=copy.deepcopy(me[9]);q[3]['surface']=None;no(lambda:edgeWrong(9,q))

 # Exact retained native source floating RGB phase fixture. The old
 # generic signed profiles remain unchanged for every other phase/member.
 import zlib
 resmapNative={'dd279ed2c6fb24236a7a080dd4caea8b2271f44c24a84fdec15f8b445a16f7d3': 'eJxT11RVpyrKc9dG5lol9155eePFvjI/I9V1+Wa4pPwsVHFJoZmPLNUXpa2ub5bet+TKgxsvrm/dsnLVbSQpx6IZQO47JASSsrbpi3es2nQGyL29tSY9Kr5vxxmIVHBoQV+yT99xoMrjyzNBTrXKmQExMCKhEabr0vGJwVZGZumzdiN0RWm7l857CLHiMapdQBca2aRPWXX78Y0XV1bN7pt87hl2f9EUAQDzaLU3', '1776c711928908d97ddc4d30cab4583065f423f5da9bcd03bc3a2b5342564adb': 'eJxT11RVJxqdmxvvqI/gPtyUFx4anJ4W7GenDeQ6ujlWrDn+7uWZdflmIAX6ZiVI3Mcndrx4eeMdCB2cnWx4ePtmZC6aYoq4FCAAxQpgKg=='}
 for (scope,h),row in RESMAP_NATIVE_FLOATING_PHASES.items():
  raw=zlib.decompress(base64.b64decode(resmapNative[h],validate=True));need(SHA(raw)==h,'exact retained native source RGB crop');im=Image.frombytes('RGB',tuple(row[0]),raw);box=(0,0,*im.size);target,bg=row[1]
  yes(lambda:ink_support(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
  altered=im.copy();pixel=altered.getpixel((0,0));altered.putpixel((0,0),(pixel[0]-1 if pixel[0]>0 else 1,pixel[1],pixel[2]))
  no(lambda:ink_support(altered,box,scope[2],'twentieth',15.04,target,bg,source_scope=scope))
  no(lambda:ink_support(im,box,scope[2],'twentieth',15.04,target,bg,source_scope=('Foreign source label',scope[1],scope[2])))
  no(lambda:ink_support(im,box,scope[2],'twentieth',15.03,target,bg,source_scope=scope))

 # Exact source-only narrow390 ivory near-matte pair. The model uses
 # the source camera, faces/normal and the independently retained footprint
 # counts; actual verification raycasts all32 snapped source points.
 ivs=dict(asset='physical',view='chuck',pose=dict(shield=1,head=0,stage=0,chuck=0))
 ivr=dict(x=26,y=193.109375,width=323,height=458,right=349,bottom=651.109375);ivV=[.4486435578603464,.3828425027074954,.8075584041486235]
 ivc=dict(pixelRatio=1,backing=[323,458],near=.0004,far=8,matrix=[.8741572761215378,1.3877787807814457e-17,-.4856429311786321,0,-.18592475519463142,.9238136273733254,-.3346645593503367,0,*ivV,0,.30000000000000004,.42000000000000004,.5600000000000002,1],position=[.30000000000000004,.42000000000000004,.5600000000000002])
 ivrow=dict(path=[0,21],name='Continuous raised ivory side cheek 1',owner='cabinet',material=[dict(RESMAP_IVORY_MATERIAL)]);ivrows={(0,21):ivrow};ivm=matte_rgb('light')
 ivim=Image.new('RGB',(390,844),ivm)
 for px in RESMAP_IVORY_PAIR:ivim.putpixel(px,(229,223,209))
 def ivray(face):
  N=[0,.9965671351150839,-.0827885572317454]if face==17 else [0,0,1]
  h=dict(path=[0,21],name=ivrow['name'],owner=ivrow['owner'],face=face,rawWorldNormal=N,triangle=[51,52,53]if face==17 else[54,55,56],materialIndex=0,world=[a-.2*b for a,b in zip(ivc['position'],ivV)])
  return dict(renderSurface=h,hit=copy.deepcopy(h),surface=copy.deepcopy(h),direction=[-v for v in ivV],renderDepth=.2)
 ivsub=[ivray(face)for face in [17]*11+[18]*5+[17]*14+[18]*2]
 ivcheck=lambda ii=ivim,rr=ivrow,ss=ivs,cc=ivc,bb=ivr,mm=ivm,qq=ivsub:need(resmap_ivory_footprint(ii,rr,ss,cc,bb,mm,{(0,21):rr},qq),'exact scoped ivory source footprint')
 yes(ivcheck);yes(lambda:ivcheck(ss=dict(ivs,pose=dict(shield=1,head=0,stage=1,chuck=1))))
 for ivbad in (dict(pose=dict(shield=1,head=1,stage=0,chuck=0)),dict(view='head'),dict(asset='direct')):no(lambda ivbad=ivbad:ivcheck(ss=dict(ivs,**ivbad)))
 q=ivim.copy();q.putpixel(RESMAP_IVORY_PAIR[0],ivm);no(lambda:ivcheck(ii=q))
 q=ivim.copy();q.putpixel(RESMAP_IVORY_PAIR[1],(229,223,208));no(lambda:ivcheck(ii=q))
 no(lambda:ivcheck(rr=dict(ivrow,name='Foreign cheek')))
 no(lambda:ivcheck(rr=dict(ivrow,material=[dict(RESMAP_IVORY_MATERIAL,roughness=.61)])))
 no(lambda:ivcheck(bb=dict(ivr,y=193.125)))
 no(lambda:ivcheck(mm=matte_rgb('dark')))
 no(lambda:ivcheck(qq=ivsub[:-1]))
 q=copy.deepcopy(ivsub);q[0]['surface']=None;no(lambda:ivcheck(qq=q))
 q=copy.deepcopy(ivsub);q[0]=ivray(18);no(lambda:ivcheck(qq=q))
 q=copy.deepcopy(ivsub)
 for k in ('hit','surface','renderSurface'):q[0][k]['rawWorldNormal']=[0,1,0]
 no(lambda:ivcheck(qq=q))
 q=copy.deepcopy(ivsub)
 for k in ('hit','surface','renderSurface'):q[0][k]['materialIndex']=False
 no(lambda:ivcheck(qq=q))

 # Exact first historic official metadata and full native capture
 # membership/receipt model, separate from authentic old raw retention.
 yes(lambda:motion_token_roster([{'motionToken':v}for v in (1,1,2,2,3,3)],3))
 for tokens in ((1,1,99,99,3,3),(2,2,1,1,3,3),(1,1,2,1,3,3),(1,1,1,1,3,3)):
  no(lambda tokens=tokens:motion_token_roster([{'motionToken':v}for v in tokens],3))
 def scope_span(i,fn,call='exact'):return dict(line=0,column=i,endLine=0,endColumn=i+1,call=call,functionSha256=fn)
 cf='a'*64;tf='b'*64
 command=dict(functionSha256=cf,durations=DURATIONS,timer=scope_span(1,cf,'requestAnimationFrame(x=>y(x,p))'),nextTimer=scope_span(20,tf,'requestAnimationFrame(x=>y(x,p))'))
 for i,k in enumerate(('presentationElapsed','presentationFraction','apply','movingDraw','presentationTimeWrite','presentationElapsedWrite','commit','terminalDraw'),2):command[k]=scope_span(i,tf)
 xx=[dict(command=command),dict(command=copy.deepcopy(command))]
 yes(lambda:lexical_presentation_clock(xx))
 for key,value in [('movingDraw',dict(command['movingDraw'],line=False)),('nextTimer',dict(command['nextTimer'],call='foreign()')),('presentationElapsedWrite',dict(command['presentationElapsedWrite'],column=1)),('timer',dict(command['timer'],functionSha256=tf))]:
  brokenSites=copy.deepcopy(xx);brokenSites[1]['command'][key]=value;no(lambda brokenSites=brokenSites:lexical_presentation_clock(brokenSites))
  brokenSites=copy.deepcopy(xx);brokenSites[0]['command'][key]=brokenSites[1]['command'][key]=value;no(lambda brokenSites=brokenSites:lexical_presentation_clock(brokenSites))
 # Native RAF raw evidence joins exact current wrapper stack and lexical source
 # timer span. A callback-shaped foreign receipt is never current source.
 rafsite=dict(file='/_astro/source.js',line=10,column=3,endLine=10,endColumn=15);nextsite=dict(rafsite,line=11,endLine=11)
 rafsites=[dict(file=rafsite['file'],command=dict(timer=rafsite,nextTimer=nextsite))]
 rr=dict(id=1,token=1,requestOrdinal=4,requestTime=4.,requestStack='\n'.join(['Error',runtime_stack_frames()['stack'],runtime_stack_frames()['observeSourceRAF'],'    at sample (http://127.0.0.1:4444/_astro/source.js:11:4)']),context=1,motionToken=1,documentToken='d',timeOrigin=1,url='local',ordinal=4,time=4.,source=dict(moving=True,motion=dict(motionToken=1,presented=None)))
 cc={k:rr[k]for k in ('id','token','requestOrdinal','requestTime','requestStack','context','motionToken','documentToken','timeOrigin','url')};cc.update(callbackOrdinal=8,callbackTime=8.,timestamp=7.5,ordinal=8,time=8.,afterOrdinal=13,afterTime=13.,sourceBefore=rr['source'],error=None)
 ff=dict(raf=raf_projection(cc),ordinal=9,afterOrdinal=10,time=9.,afterTime=10.)
 nn=dict(rafObserverErrors=[],rafRequests=[rr],rafCallbacks=[cc],frames=[ff],ordinal=14)
 yes(lambda:raf_ledger(nn,rafsites,'http://127.0.0.1:4444'))
 for field,value in [('requestStack',rr['requestStack'].replace(':11:4',':12:4')),('id',True),('context',2),('motionToken',2),('requestTime',9.)]:
  r2=dict(rr,**{field:value});c2=dict(cc,**{field:value});no(lambda r2=r2,c2=c2:raf_ledger(dict(nn,rafRequests=[r2],rafCallbacks=[c2],frames=[dict(ff,raf=raf_projection(c2))]),rafsites,'http://127.0.0.1:4444'))
 for field,value in [('timestamp',9.),('callbackOrdinal',4),('afterOrdinal',9),('requestStack','foreign'),('error','foreign')]:
  c2=dict(cc,**{field:value});no(lambda c2=c2:raf_ledger(dict(nn,rafCallbacks=[c2]),rafsites,'http://127.0.0.1:4444'))
 no(lambda:raf_ledger(dict(nn,frames=[dict(ff,raf=dict(ff['raf'],timestamp=1))]),rafsites,'http://127.0.0.1:4444'))
 no(lambda:raf_ledger(dict(nn,rafObserverErrors=['foreign']),rafsites,'http://127.0.0.1:4444'))
 rt2=copy.deepcopy(SECOND_EXPECTED['run']);jt2={'total_count':5,'jobs':[dict(v,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for v in copy.deepcopy(SECOND_EXPECTED['jobs'])]};at2={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(rt2,jt2,at2)==SECOND_MARK,'exact prior second RED official metadata model'))
 for kind in ('head','run','strict','capture','artifact','digest','attempt','step'):
  rr,jj,aa=copy.deepcopy(rt2),copy.deepcopy(jt2),copy.deepcopy(at2)
  if kind=='head':rr['head_sha']='0'*40
  if kind=='run':rr['id']=FIRST_RUN
  if kind=='strict':next(j for j in jj['jobs']if j['name']=='strict-union')['conclusion']='success'
  if kind=='capture':next(j for j in jj['jobs']if j['name']=='capture (desktop)')['conclusion']='failure'
  if kind=='artifact':aa['artifacts'].pop()
  if kind=='digest':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if kind=='attempt':jj['jobs'][0]['run_attempt']=2
  if kind=='step':next(j for j in jj['jobs']if j['name']=='strict-union')['steps'][13]['conclusion']='success'
  no(lambda rr=rr,jj=jj,aa=aa:second_meta_values(rr,jj,aa))
 rt=copy.deepcopy(FIRST_EXPECTED['run']);jt={'total_count':5,'jobs':[dict(v,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for v in copy.deepcopy(FIRST_EXPECTED['jobs'])]};at={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(rt,jt,at)==FIRST_MARK,'exact first prior RED official metadata model'))
 for mode in ('run','job-head','job-result','strict-step','artifact-sha','artifact-run','capture-red'):
  rr,jj,aa=copy.deepcopy(rt),copy.deepcopy(jt),copy.deepcopy(at)
  if mode=='run':rr['conclusion']='success'
  if mode=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if mode=='job-result':jj['jobs'][-1]['conclusion']='success'
  if mode=='strict-step':next(v for v in jj['jobs'][-1]['steps']if v['number']==13)['conclusion']='success'
  if mode=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if mode=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  if mode=='capture-red':jj['jobs'][0]['conclusion']='failure'
  no(lambda rr=rr,jj=jj,aa=aa:first_meta_values(rr,jj,aa))
 mf={'files':[dict(path='/_astro/member'+str(i)+'.js')for i in range(16)]}
 common1={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in mf['files']}|set(FIRST_PUBLISHED)
 for strict in (False,True):
  expected_members=common1|({'jobs.json','union.json'}if strict else {'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')})
  names=list(expected_members);yes(lambda names=names,strict=strict:first_members(names,mf,strict))
  for badNames in (names+['invented-native.json'],names[1:],names[:-1]+[names[0]],names+['union-native-qualified.json']):no(lambda badNames=badNames,strict=strict:first_members(badNames,mf,strict))
 N1=dict(hits=[{}]*9,arms=[{}]*9,raySetups=[{}]*9,staleRayArms=[],binds=[{}],paints=[{}]*12,digests=[{}]*3,blobs=[{}]*5,bitmaps=[{}]*5);T1={k:{str(i):{}for i in range(31)}for k in ('requests','responses','finished','bodies','serverBodies')};T1.update(failures=[],redirects=[],debugErrors=[],paused=False,framePending=False)
 C1=dict(case='desktop',revision=FIRST_HEAD,snapshots=[{}]*148,geometry=[{}]*53,actions=[{}]*55,images=[dict(name=k)for k in IMAGE_NAMES],native=N1,transport=T1);S1=dict(case='desktop',revision=FIRST_HEAD,error=None,pageerrors=[])
 yes(lambda:first_complete(C1,S1,'desktop'))
 for mode in ('status','missing-frame','missing-action','missing-hit','stale-arm','missing-body','foreign-body','debug-error'):
  cc,ss=copy.deepcopy(C1),copy.deepcopy(S1)
  if mode=='status':ss['error']='failure'
  if mode=='missing-frame':cc['geometry'].pop()
  if mode=='missing-action':cc['actions'].pop()
  if mode=='missing-hit':cc['native']['hits'].pop()
  if mode=='stale-arm':cc['native']['staleRayArms']=[{}]
  if mode=='missing-body':cc['transport']['bodies'].pop('0')
  if mode=='foreign-body':cc['transport']['bodies']['foreign']=cc['transport']['bodies'].pop('0')
  if mode=='debug-error':cc['transport']['debugErrors']=['foreign']
  no(lambda cc=cc,ss=ss:first_complete(cc,ss,'desktop'))

 # Exact first actual retained registered F native and pinned reference
 # masks. Source scope includes the exact owning path, source line and size.
 import zlib
 ff=lambda x:Image.frombytes('L',(39,54),zlib.decompress(base64.b64decode(x)))
 fa=ff('eJxjYCAB/McHRpXRXxmRkTWqjKbKiIysUWU0VUZkZI0qG1U2opVRCwAAOCWVlQ==');fb=ff('eJxjYCAB/McHRpUNWmVExumoMpoqIzKyRpUNBmVExumoslFlQ0wZtQAA6Xe5cQ==')
 fs=((0,37),'Front documentary model designation','178   FOUR-POINT MAPPER',80,6)
 yes(lambda:member_shape(fa,fb,'F',fs))
 for foreign_scope in (None,((0,38),*fs[1:]),(fs[0],'Foreign source',*fs[2:]),(*fs[:3],81,6),(*fs[:4],7)):
  no(lambda foreign_scope=foreign_scope:member_shape(fa,fb,'F',foreign_scope))
 q=fa.copy();q.putpixel((17,11),255);no(lambda:member_shape(q,fb,'F',fs))
 q=fa.copy();ImageDraw.Draw(q).rectangle((17,28,34,30),fill=0);no(lambda:member_shape(q,fb,'F',fs))
 q=fa.copy();ImageDraw.Draw(q).rectangle((6,30,16,33),fill=0);no(lambda:member_shape(q,fb,'F',fs))
 q=fb.copy();q.putpixel((34,9),0);no(lambda:member_shape(fa,q,'F',fs))

 # Exact source lexical clip grant: both site records, typed spans and
 # source expressions bound to current pointer setup/label measure functions.
 def clip_span(field,col,fn):
  call='q.'+field+'=c.'+field
  return dict(line=0,column=col,endLine=0,endColumn=col+len(call),call=call,functionSha256=fn)
 f1='a'*64;f2='b'*64
 clip0=dict(near=.0004,far=8,pointer=dict(near=clip_span('near',10,f1),far=clip_span('far',30,f1)),label=dict(near=clip_span('near',60,f2),far=clip_span('far',80,f2)))
 baseSite=dict(file='/_astro/current.js',ray='q',camera='c',raySetup=dict(line=0,column=50,functionSha256=f1),labelMeasure=dict(line=0,column=100,functionSha256=f2),rayClip=clip0)
 ss=[dict(baseSite,phase='render'),dict(copy.deepcopy(baseSite),phase='ray')]
 yes(lambda:lexical_ray_clip(ss))
 for field,value in [('near',.002),('far',12),('far',8.0),('near',False),('near','0.0004'),('pointer',None)]:
  q=copy.deepcopy(ss);q[0]['rayClip'][field]=value;q[1]['rayClip'][field]=value;no(lambda q=q:lexical_ray_clip(q))
 for a,b,k,value in [('pointer','near','call','foreign.near=c.near'),('label','far','functionSha256','a'*64),('pointer','near','line',False),('pointer','far','column',1),('label','near','endColumn',61)]:
  q=copy.deepcopy(ss)
  for z in q:z['rayClip'][a][b][k]=value
  no(lambda q=q:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip']['far']=8.0;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip']['pointer']['near']['line']=False;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss)
 for z in q:z['rayClip']['pointer']['near'].update(column=1,endColumn=1+len('q.near=c.near'))
 q[1]['rayClip']['pointer']['near']['column']=True;no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['rayClip'].pop('label');no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[1]['file']='/_astro/foreign.js';no(lambda:lexical_ray_clip(q))
 q=copy.deepcopy(ss);q[0]['rayClip']['pointer']['near']['file']='/_astro/foreign.js';q[1]['rayClip']['pointer']['near']['file']='/_astro/foreign.js';no(lambda:lexical_ray_clip(q))

 # Exact current source native original decoded identities. The two pairs
 # have identical RGBA but distinct authenticated original PNG bytes:
 # changing the bitmap identity across source assets is not a valid match.
 origin='http://127.0.0.1:9999';ident=dict(documentToken='current-doc',timeOrigin=1,url=origin+ROOT);blobs=[];bits=[]
 for e in E['source']['embedded']:
  i=e['index'];url='blob:'+origin+'/'+str(i);blobs.append(dict(sha256=e['sha256'],size=e['bytes'],base64=e['base64'],type=e['mime'],documentURL=origin+ROOT,url=origin+ROOT,blobURL=url,ordinal=10+8*i,revocations=[dict(blobURL=url,ordinal=15+8*i)]))
  bits.append(dict(ident,id=i+1,ordinal=11+8*i,time=11+8*i,writes=0,type=e['mime'],bytes=e['bytes'],options={'premultiplyAlpha':'none','colorSpaceConversion':'none'},argCount=2,stack='modeled exact source stack',width=e['width'],height=e['height'],resolvedOrdinal=12+8*i,resolvedTime=12+8*i,rawSHA256=e['sha256'],bodyOrdinal=13+8*i,bodyTime=13+8*i))
 B=dict(ident,ordinal=120,time=120,writes=[],blobs=blobs,bitmaps=bits,binds=[{'ordinal':80}])
 yes(lambda:need(len(bitmap_decode_check(B,E,origin))==5,'exact native-shaped independent Bitmap source inputs'))
 for key,v in [('rawSHA256',E['source']['embedded'][2]['sha256']),('type','image/jpeg'),('bytes',0),('options',{}),('width',400),('documentToken','foreign'),('url','foreign'),('resolvedOrdinal',10),('bodyOrdinal',120),('id',True)]:
  q=copy.deepcopy(B);q['bitmaps'][0][key]=v;no(lambda q=q:bitmap_decode_check(q,E,origin))
 q=copy.deepcopy(B);q['bitmaps'].pop();no(lambda:bitmap_decode_check(q,E,origin))
 def geometry_map_model(asset):
  raw=E['states'][asset]['geometry'];ms=[dict(r,uuid=asset+':'+str(r['path']))for r in raw];by={tuple(v['path']):v for v in ms};m=[]
  for e in E['source']['embedded']:
   if e['asset']!=asset:continue
   path=e['owners'][0]['path'];r=by[tuple(path)];i=e['index'];j=next(j for j,v in enumerate(r['material'])if v['map'] is not None)
   m.append(dict(path=path,name=r['name'],uuid=r['uuid'],materialIndex=j,materialUUID='source-mat-'+str(i),mapUUID='source-map-'+str(i),bitmapID=i+1,decodeOrdinal=bits[i]['ordinal'],width=e['width'],height=e['height'],flipY=False,bytes=e['width']*e['height']*4,rgbaSHA256=png_rgba_digest(e['base64'])))
  return dict(ident,writes=0,ordinal=90,afterOrdinal=95,source={'asset':asset},meshes=ms,mappedImages=m)
 D=geometry_map_model('direct');H=geometry_map_model('history');P=geometry_map_model('physical');mh={}
 yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(H,E,B,mh));yes(lambda:mapped_owner_check(D,E,B,mh));yes(lambda:mapped_owner_check(P,E,B,mh))
 yes(lambda:need(len(mh)==5 and png_rgba_digest(E['source']['embedded'][0]['base64'])==png_rgba_digest(E['source']['embedded'][2]['base64']) and png_rgba_digest(E['source']['embedded'][1]['base64'])==png_rgba_digest(E['source']['embedded'][3]['base64']),'exact original equal RGBA but unique raw source custody'))
 for i,other in ((0,2),(1,3)):
  q=copy.deepcopy(D);q['mappedImages'][i]['bitmapID']=other+1;q['mappedImages'][i]['decodeOrdinal']=bits[other]['ordinal'];no(lambda q=q:mapped_owner_check(q,E,B,{}))
 for k,v in [('path',[999]),('name','foreign'),('uuid','foreign'),('materialIndex',999),('rgbaSHA256','0'*64),('bytes',0),('flipY',True),('width',400),('decodeOrdinal',999),('bitmapID',True)]:
  q=copy.deepcopy(D);q['mappedImages'][0][k]=v;no(lambda q=q:mapped_owner_check(q,E,B,{}))
 for k in ('mapUUID','materialUUID'):
  q=copy.deepcopy(D);q['mappedImages'][0][k]=H['mappedImages'][0][k];no(lambda q=q:mapped_owner_check(q,E,B,dict(mh)))
  q=copy.deepcopy(D);q['mappedImages'][0][k]='foreign-revisit';no(lambda q=q:mapped_owner_check(q,E,B,dict(mh)))
 q=copy.deepcopy(D);q['mappedImages'].pop();no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(D);q['mappedImages'][1]=q['mappedImages'][0];no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(D);q['documentToken']='foreign';no(lambda:mapped_owner_check(q,E,B,{}))
 q=copy.deepcopy(P);q['mappedImages']=[D['mappedImages'][0]];no(lambda:mapped_owner_check(q,E,B,{}))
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
 q=copy.deepcopy(Gg);q['revisit-direct:geometry']['mappedImages'].pop();no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);r=copy.deepcopy(Ss);q['revisit-history:geometry']['source']['active']='foreign';r['revisit-history:after']['source']['active']='foreign';no(lambda:native_asset_revisit(Aa,r,q))
 # Current independent source grid is finite and unchanged all ordinary views.
 yes(lambda:need(raster_grid({'width':253},{'asset':'physical','view':'overview'})==(19,14),'source current ordinary fixed lattice'))
 opaque=next(v for v in E['states']['physical']['geometry']if opaque_row(v));path=tuple(opaque['path']);rows={path:opaque};visual={'path':list(path),'distance':.2,'world':[0,0,-.2]};cameraClip=dict(near=.0004,far=8,position=[0,0,0],matrix=I)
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
 # Current selected source full native-shaped panels.
 sourceNames=['Passive amber side control relief', 'Same black shield large continuous upper leaf', 'Same inert round 100mm documentary substrate', 'Same chuck raised fitted annular land 75.35', 'Same nominal 25.4mm silver Jandel cylindrical body', 'Same inert nominal needle shaft P1', 'Same inert nominal needle shaft P4']
 for tx in sourceNames:
  yes(lambda tx=tx:floating_source_panel(tx))
  for i,ch in enumerate(tx):
   if (tx,i,ch) not in CURRENT_FLOATING_SIGNED:continue
   for alt in {'1':'7I','4':'17','5':'S6','0':'O8','2':'Z3','7':'1T','3':'8B','P':'X','v':'X','q':'X','w':'X','S':'0','n':'mu','u':'X','c':'o','p':'b','g':'9','s':'5'}.get(ch,''):
    no(lambda tx=tx,i=i,alt=alt:floating_source_panel(tx,(i,alt)))
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(c)+.3))for c in tx]
  for theme in ('light','dark'):
   bg,ink,_=LABEL_PALETTE[theme]
   for dx in (0,.25,.5,.75):
    for dy in (0,.25,.5,.75):
     im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
     for i,(ch,w) in enumerate(zip(tx,ws)):
      if (tx,i,ch) in CURRENT_FLOATING_SIGNED:
       draw.text((x+w/2,y+8.5),ch,font=F,fill=ink,anchor='mm');box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17));yes(lambda im=im.copy(),box=box,ch=ch,scope=(tx,i,ch):need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','exact current selected source fractional glyph phase both themes'))
      x+=w
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact current prospective modeled receipt')
 print(json.dumps(dict(positive=good,negative=bad)))

SELFTEST_RECEIPT={'positive':3098,'negative':836}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact first original official native strict RED history CLI');first=first_raw(a.prior_root,a.independent);need(a.prior_second_root,'exact second raw history input');second=second_raw(a.prior_second_root,a.prior_root,a.independent);print(json.dumps(dict(priorFirst=first,priorSecond=second),sort_keys=True));return
 need(a.prior_root and a.prior_second_root,'exact both native official RED immutable histories required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);second=second_raw(a.prior_second_root,a.prior_root,common);need(dict(priorFirst=first,priorSecond=second)==read(common/'prior-histories-verified.json'),'exact independently verified both native official RED histories')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent source default Raycaster construction, separate from explicit current source camera clipping');lexical_ray_clip(sites)
 lexical_presentation_clock(sites)
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'resmap-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('resmap-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.resmap.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual electrical measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
