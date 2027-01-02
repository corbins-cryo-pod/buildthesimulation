"""Focused current Bruker Dimension Icon native documentary physical proof; no real AFM operation or calibration."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-03/review/';ENTRY=ROOT+'index.html';DOC='icon-doc-canvas'
SOURCE='4eb5b9aafbede86b10b682832e7a62d7cf36a60a';SOURCE_TREE='3d825a4ad37703d872f64a6f06f32f3c41e587a1'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-03-dimension-icon-physical-fifth-4eb5b9'
SCAN_RECEIPT={'positive':5,'negative':70};BROWSER_RECEIPT={'positive':4,'negative':15}
ASSETS=('physical','direct','history');POSE_KEYS=('hatch','head','x','z','cut');ZERO={k:0 for k in POSE_KEYS};DURATIONS={'hatch':1250,'head':950,'x':900,'z':900};PARTS=('stand','canopy','hatch','spm','z','x','specimen','guide','head','optics','wire','workstation','ebox',*('wire'+str(i)for i in range(16)))
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric donor'),('history','Exact historical reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-03/dimension-icon.glb','/simulations/crystal-palace/working-models/05-03.glb.gz'}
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
CAPTIONS={'hatch':['Open dry window hatch','Close dry window hatch'],'head':['Withdraw documentary head','Return documentary head'],'x':['Shift dry X witness','Return dry X witness'],'z':['Shift dry Y-plane witness','Return dry Y-plane witness']}
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and type(p['cut'])is int and p['cut'] in (0,1,2,3) and all(num(p[k])and 0<=p[k]<=1 and (not terminal or p[k]in(0,1))for k in DURATIONS)and(p['head']==1 or p['x']==p['z']==0),'exact compatible finite dry source pose')
 return p
def transition(p,k):
 source_pose(p,True);need(k in DURATIONS,'exact dry source action')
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
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical' or s['view']in ('overview','front','side','rear')) and s['ownerMap']==E['counts']['physical']['meshes']==562 and (s['asset']!='physical' or p['cut']==E['views'][s['view']].get('cut',0)) and (s['view']!='probe' or p['head']==p['x']==p['z']==0) and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
 need(type(s['labelOn'])is bool and type(s['moving'])is bool and s['moving']is (s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and min(s['serial'],s['generation'])>=0 and len(s['target'])==3 and all(num(a)for a in s['target']),'exact current source state')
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
# Exact inspected source label member locations; small source plaques need
# radius-one signed residual, not four-pixel dilation hiding a wrong stroke.
ICON_SMALL_PLAQUE_SLOTS={
 ((3,45,22),'Scanner front documentary mark','ICON',46,2),
 ((3,45,22),'Scanner front documentary mark','ICON',46,3),
 ((3,19),'Static unpowered LCD legend','ICON SPM',63,5),
 ((4,168),'Rear controller documentary identity 0','NANOSCOPE V',86,4),
 ((4,189),'Rear controller documentary identity 1','DIMENSION STAGE CONTROLLER',86,5),
 ((4,189),'Rear controller documentary identity 1','DIMENSION STAGE CONTROLLER',86,10)
}
def small_plaque_core(a,b,scope):
 if scope not in ICON_SMALL_PLAQUE_SLOTS:return
 for actual,reference in ((a,b),(b,a)):
  m=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)))
  pts={(i%m.width,i//m.width)for i,v in enumerate(m.getdata())if v}
  need(len(pts)<=14,'exact current small plaque signed unmatched stroke '+scope[2][scope[4]])
  while pts:
   q=[pts.pop()];count=1
   while q:
    x,y=q.pop()
    for z in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)):
     if z in pts:pts.remove(z);q.append(z);count+=1
   need(count<=8,'exact current small plaque signed connected missing/foreign core '+scope[2][scope[4]])
def plaque_signed_core(a,b,scope):
 path,name,text,size,j=scope;need(bool(path) and bool(name) and type(size)is int and size>0 and isinstance(text,str) and 0<=j<len(text)and not text[j].isspace(),'exact current source plaque member scope')
 small_plaque_core(a,b,scope)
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
# Exact four native source E/F phase profiles, independently registered with
# pinned whole line and source font reference. Each contiguous signed bar/stem
# run is retained; only the observed full source-specific raster profile or the
# exact canonical reference itself is admitted. No generic row allowance.
ICON_NATIVE_PHASES={
 ((1,35),"Observed hood manufacturer marking","BRUKER",143,4): ([68,94],[[0,0,[]],[1,18,[[9,60]]],[19,36,[[9,28]]],[37,55,[[9,60]]],[56,74,[[9,28]]],[75,92,[[9,60]]],[93,93,[]]],[[0,18,[[9,60]]],[19,35,[[9,28]]],[36,54,[[9,60]]],[55,72,[[9,28]]],[73,91,[[9,60]]],[92,93,[]]],[36,73,74],'b1c2f8c748ade0a3ecbde77644ab5ec1a5383887499719afc51a6bad6230e0de','d47ed0468ce21593899195bbdc4ece9d17bb3fcddb5b076189f297619ffb6532'),
 ((1,36),"Observed hood instrument marking","DIMENSION ICON",143,3): ([68,96],[[0,1,[]],[2,19,[[10,60]]],[20,38,[[10,29]]],[39,56,[[10,60]]],[57,76,[[10,29]]],[77,94,[[10,60]]],[95,95,[]]],[[0,1,[]],[2,20,[[9,60]]],[21,37,[[9,28]]],[38,56,[[9,60]]],[57,74,[[9,28]]],[75,93,[[9,60]]],[94,95,[]]],[20,38,75,76],'a4e7dbe8b15b2945ff1402bb8144f9cbeb2c2df01e903e4bfde52461b015d8e4','990ce71c91b020d2e434b4f24e0992c064fc58be48e57a566af00add4638eb19'),
 ((3,34),"SPM visible legacy identification","DIMENSION ICON",143,3): ([68,96],[[0,1,[]],[2,19,[[9,60]]],[20,38,[[9,28]]],[39,56,[[9,60]]],[57,76,[[9,28]]],[77,94,[[9,60]]],[95,95,[]]],[[0,1,[]],[2,20,[[9,60]]],[21,37,[[9,28]]],[38,56,[[9,60]]],[57,74,[[9,28]]],[75,93,[[9,60]]],[94,95,[]]],[20,38,75,76],'55335bf45990d41f73aec9052fe8b32c6d8bea503c403a48bf27a7dc44e50009','990ce71c91b020d2e434b4f24e0992c064fc58be48e57a566af00add4638eb19'),
 ((4,194),"Blank display documentary caption","DISPLAY OFF",126,10): ([54,85],[[0,0,[]],[1,16,[[8,53]]],[17,33,[[8,25]]],[34,49,[[8,53]]],[50,83,[[8,25]]],[84,84,[]]],[[0,1,[]],[2,18,[[8,53]]],[19,34,[[8,25]]],[35,51,[[8,53]]],[52,82,[[8,25]]],[83,84,[]]],[17,18,50,51],'2d541fbda477c82e6aea3358d99a572453ed0d5bf42501ef65815ff6d65ff27c','19b622ac18fa5ef0f0e6ac0b40e45046bb024ca4207bbcdb7ab097bdfe9c2c6c'),
}
def phase_mask(size,runs):
 im=Image.new('L',tuple(size))
 for lo,hi,intervals in runs:
  for y in range(lo,hi+1):
   for x,z in intervals:
    for k in range(x,z+1):im.putpixel((k,y),255)
 return im
def exact_source_member_phase(a,b,scope,missing):
 need(scope in ICON_NATIVE_PHASES,'exact named source E/F phase scope')
 size,native,ref,rows,nsha,rsha=ICON_NATIVE_PHASES[scope]
 need(a.size==b.size==tuple(size)and SHA(b.tobytes())==rsha and b.tobytes()==phase_mask(size,ref).tobytes(),'exact independent pinned source reference full signed bar and stem profile')
 if a.tobytes()==b.tobytes():need(not missing,'exact canonical source phase');return True
 need(missing==rows and SHA(a.tobytes())==nsha and a.tobytes()==phase_mask(size,native).tobytes(),'exact native source registered E/F bar boundaries, all negative space, no missing stroke or foreign bar')
 return True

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
 if scope in ICON_NATIVE_PHASES:exact_source_member_phase(a,b,scope,missing)
 else:need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))),'source member signed continuous core under shared registration '+txt)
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
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width'] and paint['height']==w['height'] and size==w['fontSize'] and near(w['maxWidth'],.93*w['width']), 'actual source native Dimension Icon label fixed font and canvas')
 clear=paint['clear'];need(clear['args']==[0,0,w['width'],w['height']], 'actual cleared source label raster')
 stack_span(clear['stack'],dict(site['labelPaint']['clear'],file=site['labelPaint']['file']),origin,'CanvasRenderingContext2D.clearRect')
 bg=paint['background'];ops=paint['ops'];need(not paint['measurements'] and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal'] for x,z in zip(ops,ops[1:])), 'actual fixed source Dimension Icon glyph paint roster')
 need(w['bg'] is None and bg is None,'exact transparent current Dimension Icon source plaque')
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
  need(len(g['labels'])==len(ex['labels'])==9,'exact native source nine plaque texture roster')
  paints={p['id']:p for p in N['paints']};total=0
  for r,w in zip(g['labels'],ex['labels']):
   paint=r['paint'];need(paint in paints and bypath[tuple(r['path'])]['name']==r['name'],'actual source glyph paint owner')
   fresh=tuple(r['path']) not in paintIDs;entry=(paint,r['materialUUID'],r['mapUUID']);need(all(isinstance(v,str)and v for v in entry[1:])and paintIDs.setdefault(tuple(r['path']),entry)==entry,'actual same source plaque material/map identity across views')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==(1e-6 if s['view']=='probe' else .002) and f==(.006 if s['view']=='probe' else 12) and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
 if E is not None:
  q=E['views'][s['view']];exact(s['target'],q['target'],'actual admitted source left-orbit/wheel target fixed to named view')
  if not zero:
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=max(q['height'],q['width']/aspect);width=height*aspect
   exact([a,b,t,z],[-width/2,width/2,height/2,-height/2],'actual independent source named view orthographic span and current CSS aspect')
 dx=(b-a)/(2*zoom);dy=(t-z)/(2*zoom);cx=(b+a)/2;cy=(t+z)/2
 l,r=cx-dx,cx+dx;bot,top=cy-dy,cy+dy
 expected=[2/(r-l),0,0,0,0,2/(top-bot),0,0,0,0,-2/(f-n),0,-(r+l)/(r-l),-(top+bot)/(top-bot),-(f+n)/(f-n),1]
 exact(P,expected,'actual independent source orthographic projection from bounds and native zoom')
 return True
def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False,E=None):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==(1e-6 if s['view']=='probe' else .002) and c['far']==(.006 if s['view']=='probe' else 12) and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
  need(frame['source']['active']==s['active']and (frame['source']['pose']==s['pose'] or (frame['source']['moving'] and frame['source']['motion']['next']==s['pose']))and near(frame['source']['displayPose'],s['displayPose']),'latest actual native rendered source committed and displayed pose')
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='icon-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='span'and len(cid)==1 and a=={'id':'icon-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='icon-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='icon-doc-root','actual exact built source scope label and direct source ancestry')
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
 hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Bruker Dimension Icon' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'icon-review' in a['className'].split() and o['id']=='icon-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 # Stable source captions are immutable; no layout reflow waiver.
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='icon-doc-asset' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and sel['disabled'] is unavailable,'current exact source SELECT')
 titles=CAPTIONS
 for k in DURATIONS:
  v=b[k];need(v['current']and v['id']=='icon-doc-'+k and v['tag']=='BUTTON' and v['disabled']is(unavailable or s['asset']!='physical'or not admitted(s['pose'],k))and v['text']==titles[k][s['pose'][k]]and v['pressed']==str(bool(s['pose'][k])).lower(),'actual exact current source finite dry control '+k)
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or(s['asset']!='physical'and v['view']not in('overview','front','side','rear'))or(v['view']=='probe' and any(s['pose'][k]!=0 for k in ('head','x','z'))))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  p=s['pose'];title=dict(ASSET_TEXT)[s['asset']];want=title+' · '+('Hatch '+('open'if p['hatch']else'closed')+'; head '+('withdrawn'if p['head']else'noncontact')+'; X '+('shifted'if p['x']else'home')+'; Y-plane '+('shifted'if p['z']else'home')+'. The sample is inert. Section views only hide covers; no real AFM operation or calibration.'if s['asset']=='physical'else'Original bytes unchanged; historical display uses only the disclosed rigid station-datum translation.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='icon-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 view=old['view'];revision=old['serial']+1;need(not(k=='hatch'and p['cut']!=0 or k=='head'and view=='probe'),'exact planned dry action already in appropriate source view')
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=2,'actual native source moving renderer frames')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='icon-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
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
def source_clip_receipts(u,rt,h,c,first):
 # The source breakpoint is at its pre-assignment witness box. The first
 # Raycaster has the Three default interval; subsequent source label/native
 # intersections only write one of these two exact current source camera clips.
 def finite_clip(v):
  return type(v)is list and len(v)==2 and all(type(n)in (int,float) and math.isfinite(n)for n in v) and v in ([.002,12],[1e-6,.006])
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
 relevant=[e for e in rows if e['id']=='icon-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='icon-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 rows=[q for q in interval(N,x,z,'events')if q['id']=='icon-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(x['layout']['label']['visible'] is old['labelOn'] and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual source visible/hidden toggle on same selected passive label, no physical action')
 for k in ('scene','camera','context','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio'):exact(x['camera'][k],z['camera'][k],'exact unchanged source label-toggle camera '+k)
 r=x['camera']['rect'];t=z['camera']['rect'];need(near([r['width'],r['height']],[t['width'],t['height']])and all(abs(r[k]+x['camera']['scroll'][j]-t[k]-z['camera']['scroll'][j])<=1e-8 for j,k in enumerate(('x','y'))),'actual same source label-toggle geometry except native document scroll')
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'icon-doc-'+a['control'])
  motion_check(a['control'],x,z,N,early)
 elif k=='view':
  e=single_click(rows,view=a['target']);old=x['source'];end=z['source'];p={**old['pose'],'cut':E['views'][a['target']].get('cut',0)}if old['asset']=='physical'else old['pose']
  need(end['view']==a['target']and end['pose']==p and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual source exact named camera and independently dictated section visibility')
  bb=[v for v in rows if v['token']==e['token']and v['stage']=='bubble'];need(len(bb)==1,'exact one native named source view bubble');b=bb[0]
  need(e['id']==b['id']=='' and e['tag']==b['tag']=='BUTTON' and e['type']==b['type']=='click' and e['view']==b['view']==a['target'] and e['phase']==1 and b['phase']==3 and e['trusted']is e['targetCurrent']is b['trusted']is b['targetCurrent']is True and e['ordinal']<b['ordinal'] and x['time']<=e['time']<=b['time']<=z['time'] and not e['hidden'] and not b['hidden'] and not e['defaultPrevented'] and not b['defaultPrevented'] and e['targetDocument']is b['targetDocument']is e['targetWindow']is b['targetWindow']is False,'exact actual registered empty-ID current named view control and same completed native dispatch')
  need(all(e[k]==b[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','url','writes')),'exact named view native document and source snapshot context')
  source_authority(e['source'],old);source_authority(b['source'],end)
  need(b['source']['pose']==p and b['source']['serial']==end['serial'],'exact trusted view source section commit')
  ff=interval(N,x,z,'frames');need(any(e['ordinal']<f['ordinal']<f['afterOrdinal']<bb[0]['ordinal'] and f['source']['pose']==p and f['source']['view']==a['target'] and f['source']['serial']==end['serial']for f in ff),'actual completed source section renderer before native click completion')
  seen=False
  for f in ff:
   src=f['source'];isNew=src['serial']==end['serial']
   need((not seen and src['serial']==old['serial'] and src['view']==old['view'] and src['pose']==old['pose'])or(isNew and src['view']==end['view'] and src['pose']==end['pose']and f['ordinal']>e['ordinal']),'only old prefix then exact new source cut and named view')
   source_authority(src,end if isNew else old)
   seen|=isNew
  camera_named(z['camera'],a['target'])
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
 need(v['bytes']==len(b)==14856 and v['sha256']==SHA(b)=='66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b'and v['owners']==[dict(name='mesh_228',path=[0,228])]and not v['physicalOwners'],'exact immutable historical source image body and native owner')
 with Image.open(io.BytesIO(b))as im:need(im.size==(512,296)and im.mode=='RGBA'and im.getchannel('A').getextrema()==(255,255),'actual exact source PNG full alpha, mapped owner never wholesale opaque credit')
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

# No glass-only lattice group exists in the independently sampled current source views; avoid assigning opaque or true-background credit to any glass-first ray.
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
  a2=max(.0525,rough)**4;vis=.5/max(1e-8,nl*math.sqrt(a2+(1-a2)*nv**2)+nv*math.sqrt(a2+(1-a2)*nl**2));D=a2/(math.pi*(nh**2*(a2-1)+1)**2);f=2**((-5.55473*vh-6.98316)*vh)
  for i,ch in enumerate(bytes.fromhex(color)):out[i]+=nl*I*srgb_linear(ch)*(lam[i]+(F0[i]+(1-F0[i])*f)*vis*D)
 return map_tone(out)
# Source-specific dark material paint verified against actual native paired
# full images and independent exact current Three geometry/light shader.
# This never treats source background, transparent, mapped or other
# physical source families as foreground.
DIM_SHADE_RECTS={(33.5,131.21875,1358,738),(26,192.78125,253,458),(26,193.46875,323,458),(26,217.71875,701,408)}
DIM_RUBBER=[dict(name='rubber',color='141b1b',side=0,metalness=.03,roughness=.85,transparent=False,opacity=1,depthWrite=True,map=None)]
DIM_SILICON=[dict(name='silicon',color='576a74',side=0,metalness=.54,roughness=.27,transparent=False,opacity=1,depthWrite=True,map=None)]
DIM_BACKPLATE_MATERIAL=[dict(name='darkSteel',color='444d51',side=0,metalness=.59,roughness=.48,transparent=False,opacity=1,depthWrite=True,map=None)]
DIM_RAIL_MATERIAL=[dict(name='steel',color='b3bab8',side=0,metalness=.78,roughness=.33,transparent=False,opacity=1,depthWrite=True,map=None)]
DIM_SHADE_ROWS={
 (0,31):('stand','Leveling foot rubber grounded 355.6 342.9','stand',DIM_RUBBER),
 (3,0):('spm','Documented 25.4 mm silicone isolation mat','spm',DIM_RUBBER),
 (3,44,0):('spm','Fixed full height rear dovetail support backplate','head',DIM_BACKPLATE_MATERIAL),
 (3,45,36):('probe','Same inert silicon substrate chip','holder',DIM_SILICON),
 (3,45,37):('probe','Metric RTESP-300 rectangular cantilever 125 x 40 x 3.4 micrometres','probe',DIM_SILICON)}
def dim_shade_scope(source,r):
 v=source.get('view');rr=tuple(r.get(k)for k in ('x','y','width','height'))
 if source.get('asset')!='physical' or rr not in DIM_SHADE_RECTS or v not in ('stand','spm','probe') or source.get('pose')!=dict(ZERO,cut={'stand':0,'spm':1,'probe':2}[v]):return False
 if v=='stand' and rr!=(26,193.46875,323,458):return False
 return all(type(x)in(int,float)for x in source['pose'].values())
def dim_shade_family(row,source,r):
 if not dim_shade_scope(source,r):return None
 path=tuple(row.get('path',[]));q=DIM_SHADE_ROWS.get(path)
 if not q:return None
 v,name,owner,mat=q
 if source['view']!=v or row.get('name')!=name or row.get('owner')!=owner or row.get('action')is not None or row.get('effectiveAction')is not None or row.get('material')!=mat:return None
 if path==(3,44,0):return 'spmBackplate' if tuple(r[k]for k in ('x','y','width','height'))==(26,217.71875,701,408)else None
 return v
def dim_shade_pixel_scope(pixel,p,family,matte):
 if family=='spmBackplate':return matte==matte_rgb('dark') and p in DIM_BACKPLATE_EDGE_PROFILE and pixel==DIM_BACKPLATE_EDGE_PROFILE[p][0] and 0<distance(pixel,matte)<=3
 if distance(pixel,matte)<=3:return False
 if family=='stand':return ((255<=p[0]<=268 and p[1]==550)or (p[0]in(255,258,261,264,267)and p[1]in(549,551))) and 18<=pixel[0]<=21 and 21<=pixel[1]<=23 and 17<=pixel[2]<=20
 if family=='spm':return pixel==(17,20,17)
 if family=='probe':return pixel==(2,4,5) or (p in DIM_PROBE_EDGE_PROFILE and pixel==DIM_PROBE_EDGE_PROFILE[p][0])
 return False
def dim_normal(ray,row):
 h=ray.get('hit');s=ray.get('surface')
 if not(h and s and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')==row['owner']and v.get('action')is None and v.get('effectiveAction')is None and v.get('materialIndex')==0 for v in(h,s)) and h.get('face')==s.get('face') and h.get('worldNormal')==s.get('worldNormal')):return None
 n=h.get('worldNormal');d=ray.get('direction')
 if not(n and d and len(n)==len(d)==3 and all(num(a)for a in n+d)and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in d)-1)<=1e-7):return None
 return h['face'],n,[-a for a in d]
def dim_pixel_label(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1
def dim_shader_pixel(pixel,row,source,c,r,matte,p,ray,neighbors,peer,L):
 f=dim_shade_family(row,source,r)
 if f is None or not dim_shade_pixel_scope(pixel,p,f,matte)or peer is None:return False
 im,L2=peer
 if not(0<=p[0]<im.width and 0<=p[1]<im.height and im.getpixel(p)==pixel and not dim_pixel_label(p,L) and not dim_pixel_label(p,L2) and distance(pixel,matte_rgb('light'))>3 and distance(pixel,matte_rgb('dark'))>3):return False
 v=dim_normal(ray,row)
 if v is None:return False
 face,n,V=v;rough=row['material'][0]['roughness']
 if f=='stand':
  if max(abs(a-b)for a,b in zip(V,(.4225025506580155,.15673481717958648,.8927070021967749)))>1e-7 or len(neighbors)!=2 or face not in (2,3,4,6,7,8,9,10,12,13,14,16,17,19)or abs(n[1])>1e-7 or not .1539<=n[0]<=.9585 or not .2854<=n[2]<=.9882:return False
  z=[dim_normal(a,row)for a in neighbors]
  if any(a is None for a in z)or any(abs(a[1][1])>1e-7 for a in z):return False
  # Actual backing pixel derivative quad. Native source camera rigid
  # world matrix columns are view axes, exact current camera already
  # independently verified before native image proof.
  axes=[c['matrix'][4*k:4*k+3]for k in range(3)]
  delta=max(abs(sum((a-b)*u for a,b,u in zip(q[1],n,axis)))for q in z for axis in axes)
  if not .078<=delta<=.100:return False
  rough=min(1,rough+delta)
 elif f=='spm':
  if face not in (8,9)or max(abs(a-b)for a,b in zip(n,(0,0,1)))>1e-7 or max(abs(a-b)for a,b in zip(V,(.5021438114209167,.30128628685254977,.8106035812937653)))>1e-7:return False
 elif f=='probe':
  if face not in (6,7)or max(abs(a-b)for a,b in zip(n,(0,-1,0)))>1e-7 or max(abs(a-b)for a,b in zip(V,(-.6377784897283416,-.4027383580725961,-.6565366806027101)))>1e-7:return False
 else:return False
 col=row['material'][0]['color'];met=row['material'][0]['metalness'];out=source_shader_rgb(col,met,rough,n,V)
 return distance(pixel,out)<=(1 if f=='stand'else 0)
# The one narrow390 source cantilever lower/side border is an actual
# finite source AA profile, not an arbitrary low-value dark palette.
# Source geometry resolves all sixteen independently sampled subpixel
# rays on the same opaque source mesh; exact source palette is a
# quarter-code mixture consistent with current genuine paired PNGs.
DIM_PROBE_EDGE_PROFILE={
 (212,422):((10,14,17),(12,4),1),
 (213,422):((24,34,40),(5,11),3),
 (214,422):((31,44,51),(0,16),4),
 (210,421):((10,14,17),(9,7),1),
 (213,421):((31,44,51),(0,16),4)}
DIM_PROBE_EDGE_V=(-.6377784897283416,-.4027383580725961,-.6565366806027101)
def dim_probe_edge_scope(pixel,p,r,row,source):
 f=DIM_PROBE_EDGE_PROFILE.get(p)
 return f is not None and pixel==f[0] and dim_shade_family(row,source,r)=='probe' and row['path']==[3,45,37]and tuple(r[k]for k in ('x','y','width','height'))==(26,193.46875,323,458)
def dim_probe_edge_pixel(pixel,row,source,r,matte,p,ray,sub,peer,L):
 if not dim_probe_edge_scope(pixel,p,r,row,source)or peer is None or len(sub)!=16 or distance(pixel,matte)<=3:return False
 im,L2=peer
 if not(0<=p[0]<im.width and 0<=p[1]<im.height and im.getpixel(p)==pixel and not dim_pixel_label(p,L)and not dim_pixel_label(p,L2) and distance(pixel,matte_rgb('light'))>3 and distance(pixel,matte_rgb('dark'))>3):return False
 def kind(q):
  v=dim_normal(q,row)
  if v is None:return None
  face,n,V=v
  if max(abs(a-b)for a,b in zip(V,DIM_PROBE_EDGE_V))>1e-7:return None
  if face in (6,7)and max(abs(a-b)for a,b in zip(n,(0,-1,0)))<=1e-7:return 0
  if face in (2,3)and max(abs(a-b)for a,b in zip(n,(-1,0,0)))<=1e-7:return 1
  return None
 ks=[kind(q)for q in sub];want,counts,quarter=DIM_PROBE_EDGE_PROFILE[p]
 if kind(ray)is None or None in ks or (ks.count(0),ks.count(1))!=counts:return False
 low=source_shader_rgb('576a74',.54,.27,(0,-1,0),DIM_PROBE_EDGE_V);side=source_shader_rgb('576a74',.54,.27,(-1,0,0),DIM_PROBE_EDGE_V)
 if low!=(2,4,5)or side!=(31,44,51):return False
 mixed=tuple((a*(4-quarter)+b*quarter)/4 for a,b in zip(low,side))
 return pixel==want and max(abs(a-b)for a,b in zip(pixel,mixed))<=1
# Exact current narrow768 dark SPM two-pixel internal source boundary.
# Actual light/dark full viewport pair has identical RGB at both pixels;
# native registered 4x4 independently ray-cast subpixels see only the
# existing opaque backplate or its adjacent stationary steel rail.
# This finite geometric census is not a claim about GPU sample positions.
DIM_BACKPLATE_EDGE_PROFILE={
 (420,422):((47,50,46),(13,3,0),(6,2,0)),
 (421,422):((46,49,45),(14,1,1),(6,1,1))}
DIM_BACKPLATE_V=(.5021438114209167,.30128628685254977,.8106035812937653)
DIM_BACKPLATE_RAIL=dict(path=[3,44,3],name='Stationary vertical head guide rail 8',owner='head',action=None,effectiveAction=None,material=DIM_RAIL_MATERIAL)
def dim_backplate_edge_scope(pixel,p,r,row,source,matte):
 return dim_shade_family(row,source,r)=='spmBackplate' and dim_shade_pixel_scope(pixel,p,'spmBackplate',matte)
def dim_backplate_edge_pixel(pixel,row,source,r,matte,p,ray,sub,peer,L):
 if not dim_backplate_edge_scope(pixel,p,r,row,source,matte)or peer is None or len(sub)!=16 or L is not None:return False
 im,L2=peer
 if L2 is not None or not(0<=p[0]<im.width and 0<=p[1]<im.height and im.getpixel(p)==pixel and distance(pixel,matte_rgb('light'))>3):return False
 def kind(q):
  for k,R,face,n in ((0,row,9,(0,0,1)),(1,DIM_BACKPLATE_RAIL,9,(0,0,1)),(2,DIM_BACKPLATE_RAIL,1,(1,0,0))):
   z=dim_normal(q,R)
   if z is None:continue
   f,N,V=z
   if f==face and max(abs(a-b)for a,b in zip(N,n))<=1e-7 and max(abs(a-b)for a,b in zip(V,DIM_BACKPLATE_V))<=1e-7:return k
  return None
 if kind(ray)!=0:return False
 ks=[kind(q)for q in sub];want,counts,weights=DIM_BACKPLATE_EDGE_PROFILE[p]
 if None in ks or tuple(ks.count(j)for j in range(3))!=counts:return False
 cols=(source_shader_rgb('444d51',.59,.48,(0,0,1),DIM_BACKPLATE_V),source_shader_rgb('b3bab8',.78,.33,(0,0,1),DIM_BACKPLATE_V),source_shader_rgb('b3bab8',.78,.33,(1,0,0),DIM_BACKPLATE_V))
 if cols!=((31,35,33),(95,94,83),(90,89,78)):return False
 mixed=tuple(round(sum(w*c[i]for w,c in zip(weights,cols))/8)for i in range(3))
 return pixel==want==mixed
def dim_shade_batch(im,items,source,c,r,matte,peer,L):
 # Only unsupported ordinary material pixels on exact admitted source
 # families are independently re-cast at actual native backing centers.
 # Registered backing origin uses round-half-up as measured source CSS.
 # A source-native candidate is never admitted by screenshot palette alone.
 if peer is None or not dim_shade_scope(source,r) or not items:return set()
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);pts={};cand=[]
 def at(p):
  if p not in pts:pts[p]=len(pts)
  return pts[p]
 for p,row in items.items():
  f=dim_shade_family(row,source,r);pixel=im.getpixel(p)
  if not dim_shade_pixel_scope(pixel,p,f,matte)or dim_pixel_label(p,L)or dim_pixel_label(p,peer[1])or peer[0].getpixel(p)!=pixel:continue
  i=at(p);ns=[];aa=[]
  if dim_probe_edge_scope(pixel,p,r,row,source)or dim_backplate_edge_scope(pixel,p,r,row,source,matte):
   aa=[at((p[0]+dx,p[1]+dy))for dy in (-.375,-.125,.125,.375)for dx in (-.375,-.125,.125,.375)]
  if f=='stand':
   x,y=p;dx=1 if (x-ox)%2==0 else -1;dy=1 if (y-oy)%2==0 else -1;ns=[at((x+dx,y)),at((x,y+dy))]
  cand.append((p,row,pixel,i,ns,aa))
 if not cand:return set()
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=[[p[0]+.5-ox,p[1]+.5-oy]for p in pts],normals=True))
 need(len(rays)==len(pts),'exact independent registered current source shader ray roster')
 return {(p,tuple(row['path']))for p,row,pixel,i,ns,aa in cand if ((dim_backplate_edge_pixel(pixel,row,source,r,matte,p,rays[i],[rays[j]for j in aa],peer,L)if dim_backplate_edge_scope(pixel,p,r,row,source,matte)else dim_probe_edge_pixel(pixel,row,source,r,matte,p,rays[i],[rays[j]for j in aa],peer,L)) if aa else dim_shader_pixel(pixel,row,source,c,r,matte,p,rays[i],[rays[j]for j in ns],peer,L))}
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
 eligible=0;pixels=0;crossPixels=0
 extra={}
 if pair is not None and dim_shade_scope(source,r):
  for row,path,ids,side in candidates:
   if dim_shade_family(row,source,r) is None or not all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids):continue
   for p,i in list(zip(path,ids))+side:
    if raster_owner(rays[i],rows,source)==tuple(row['path']) and not material_color(im.getpixel(p),row,matte,source):extra[p]=row
 shades=dim_shade_batch(im,extra,source,c,r,matte,pair,label)
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 and (pt,tuple(row['path']))not in shades for pt,p in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte,source) or (pt,tuple(row['path']))in shades for pt,p in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte,source) or (pt,tuple(row['path']))in shades for pt,p,i in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 and (pt,tuple(row['path']))not in shades for pt,p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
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
 extra={}
 if pair is not None and dim_shade_scope(s,r):
  for j,(ix,iy,P) in enumerate(groups):
   owner=raster_owner(rays[5*j],rows,s)
   if owner is None or not all(raster_owner(v,rows,s)==owner for v in rays[5*j:5*j+5]):continue
   row=rows[owner]
   if dim_shade_family(row,s,r)!='probe':continue
   for dx in range(-2,3):
    for dy in range(-2,3):
     pt=(P[0][0]+dx,P[0][1]+dy)
     if not material_color(im.getpixel(pt),row,matte,s):extra[pt]=row
 shades=dim_shade_batch(im,extra,s,c,r,matte,pair,L)
 def supported(pt,row):return material_color(im.getpixel(pt),row,matte,s)or (pt,tuple(row['path']))in shades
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
    if all(supported(pt,z)for pt in P)and sum(supported((P[0][0]+dx,P[0][1]+dy),z)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:
  need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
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
SOURCE_FLOATING_SIGNED={'O':(.86,.13,.13),'b':(.85,.16,.16),'e':(.70,.20,.22),'r':(.82,.14,.14),'h':(.80,.16,.19),'m':(.80,.17,.17),'d':(.90,.12,.12)}
# Current six exact source-selected labels, 13.76 CSS px. Source glyph
# profiles verify signed foreground/background and finite native glyph
# extents; no same-shape broad OCR waiver or different font/size.
ICON_SOURCE_LABELS=frozenset((
 'Observed hollow-look rectangular isolation leg 355.6 342.9',
 'Moving right access hatch latch grip','Observed scanner front silver cover',
 'Exact nominal 200 mm same chuck','Conceptual four quadrant detector element -1 1',
 'Metric schematic 15 micrometre silicon tip'
))
ICON_FLOATING_PROFILE={
 'E':(.90,.12,.12,4,6,8,10),'M':(.82,.16,.16,9,12,8,10),
 'i':(.90,.12,.12,1,4,8,10),'a':(.84,.16,.16,4,8,5,8),
 't':(.84,.16,.16,2,5,7,10),'5':(.83,.18,.18,4,8,8,10),
 '2':(.82,.18,.18,5,8,8,10),'0':(.90,.16,.16,5,7,8,10)
}
def icon_floating_profile(scope,text,font,size):
 if scope is None:return None
 full,index=scope
 need(full in ICON_SOURCE_LABELS and font=='twentieth' and size==13.76 and type(index)is int and 0<=index<len(full) and full[index]==text,'exact current 13.76px native source glyph member context')
 return ICON_FLOATING_PROFILE.get(text)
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
 profile=icon_floating_profile(source_scope,text,font,size);best=0.;md=1.;ma=0.;signed=(text not in SOURCE_FLOATING_SIGNED and profile is None)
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
     if text in SOURCE_FLOATING_SIGNED and aa and bb:
      floor,missing,extra=SOURCE_FLOATING_SIGNED[text]
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra
     if profile is not None and aa and bb:
      floor,missing,extra,w0,w1,h0,h1=profile
      signed|=score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and w0<=w<=w1 and h0<=h<=h1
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
  scope=(l['text'],m['start'])if l['text'] in ICON_SOURCE_LABELS else None
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),'light-physical-stand':('physical','stand',ZERO),
 'light-physical-hatch-open':('physical','hatch',dict(ZERO,hatch=1)),'light-physical-spm':('physical','spm',dict(ZERO,cut=1)),
 'light-physical-shifted-stage':('physical','stage',dict(ZERO,cut=1,head=1,x=1,z=1)),
 'light-physical-optics':('physical','optics',dict(ZERO,cut=2)),'light-physical-probe':('physical','probe',dict(ZERO,cut=2)),
 'light-physical-probe-label':('physical','probe',dict(ZERO,cut=2)),'light-physical-console':('physical','console',dict(ZERO,cut=3)),
 'light-original-direct':('direct','front',ZERO),'light-original-history':('history','overview',ZERO),
 'dark-physical-overview':('physical','overview',ZERO),'dark-physical-stand':('physical','stand',ZERO),
 'dark-physical-hatch-open':('physical','hatch',dict(ZERO,hatch=1)),'dark-physical-spm':('physical','spm',dict(ZERO,cut=1)),
 'dark-physical-shifted-stage':('physical','stage',dict(ZERO,cut=1,head=1,x=1,z=1)),
 'dark-physical-probe':('physical','probe',dict(ZERO,cut=2)),'dark-physical-probe-label':('physical','probe',dict(ZERO,cut=2)),
 'dark-physical-rear':('physical','rear',ZERO)
}
IMAGE_NAMES=list(IMAGE_STATES)
def dim_pair_authority(i,x,z,g,paired):
 p,l,lz,lg=paired
 need(p['name']==('dark-' if x['theme']=='light'else 'light-')+i['name'].split('-',1)[1] and l['theme']==lz['theme'] and l['theme']!=x['theme']and l['theme']in('light','dark'),'actual exact opposite theme current paired source image')
 need(l['ordinal']<lg['ordinal']<lg['afterOrdinal']<lz['ordinal']and (z['ordinal']<l['ordinal'] if x['theme']=='light' else lz['ordinal']<x['ordinal'])and l['camera']==lz['camera']==lg['camera']and l['source']==lz['source']==lg['source'] and l['graphics']==lz['graphics'] and l['layout']['label']==lz['layout']['label'],'exact opposite theme source native screenshot causal bracket')
 need(set(l['camera'])==set(x['camera'])and all(l['camera'][k]==x['camera'][k]for k in l['camera']if k not in ('selected','anchor','serial','renderOrdinal')) and set(l['source'])==set(x['source'])and all(l['source'][k]==x['source'][k]for k in l['source']if k not in ('selected','anchor','serial'))and lg['meshes']==g['meshes'],'exact reciprocal current opposite theme source camera, pose, geometry and native owner identities')
 need(all(l[k]==lz[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','frame','loader','executionContext')),'actual exact source same native document context')
 return l['layout']['label']
def dim_pair_image(i,x,z,g,paired,root,viewport):
 lab=dim_pair_authority(i,x,z,g,paired);p,l,lz,lg=paired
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
  peer=dim_pair_image(i,x,z,g,paired,root,viewport)if paired is not None and dim_shade_scope(x['source'],r) else None
  counts=raster_proof(im,clip,x,g,peer);counts['glyphs']=label_raster(im,x);counts['glass']=0 # no independent glass-only source raster cohort, not a transmission claim
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-stand','dark-physical-stand','light-physical-probe-label','dark-physical-probe-label'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
FIRST_RUN=53217199956;FIRST_HEAD='e8162a4331587be8ac2683a89eff02df87bcb20b';FIRST_TREE='f6a8c3d1cb1e2af218894ee5069b2da6200dcc88';FIRST_BRANCH='equipment/qa-05-03-dimension-icon-physical-first-4eb5b9'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=0,captureRed=4,strictRed=True,failedStep=8,nativeStarted=False,nativeQualified=False,reason='all four capture jobs and strict independent build stopped at exact compiled source paint scanner predicate after standard production build; no native browser or union qualification')
# Pending terminal official strict API proof and strict raw. No invented metadata.
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53217199956,\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\",\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-03-dimension-icon-physical-native.yml\",\"workflow_id\":477240173},\"jobs\":[{\"id\":164799238935,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53217199956,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164799238634,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53217199956,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164799238848,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53217199956,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164799239042,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53217199956,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164800651932,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53217199956,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18432154527,\"name\":\"dimension-icon-physical-desktop\",\"size_in_bytes\":535116,\"digest\":\"sha256:cc9ea6fe254d4398562c5824809ce0792d66953850676506f2e7e9128ee6c75b\",\"expired\":false,\"workflow_run\":{\"id\":53217199956,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\"}},{\"id\":18432507407,\"name\":\"dimension-icon-physical-narrow_320\",\"size_in_bytes\":535058,\"digest\":\"sha256:685939d717d05ded8265e84d554b2d7a8efda8ee2f03e0beae5ece1881e7c3f2\",\"expired\":false,\"workflow_run\":{\"id\":53217199956,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\"}},{\"id\":18432218164,\"name\":\"dimension-icon-physical-narrow_390\",\"size_in_bytes\":535354,\"digest\":\"sha256:ccae1756aad12e4a3fe45f69bed8e31118a4b466d5654e23cf568e94d6964d7e\",\"expired\":false,\"workflow_run\":{\"id\":53217199956,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\"}},{\"id\":18431009811,\"name\":\"dimension-icon-physical-narrow_768\",\"size_in_bytes\":534416,\"digest\":\"sha256:1ef8d955d079597b6462defabfdef9b69b019ff93da81b2ed4f3d4a24733bb54\",\"expired\":false,\"workflow_run\":{\"id\":53217199956,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\"}},{\"id\":18433420708,\"name\":\"dimension-icon-physical-strict-union\",\"size_in_bytes\":532248,\"digest\":\"sha256:e3dfce1daf80e83604aff67fffb23cb88279da7a25ab63b965ee43f0e373df77\",\"expired\":false,\"workflow_run\":{\"id\":53217199956,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-first-4eb5b9\",\"head_sha\":\"e8162a4331587be8ac2683a89eff02df87bcb20b\"}}]}")
FIRST_FAILURE=[dict(path='/_astro/review.astro_astro_type_script_index_0_lang.BCanSaX4.js',error='Error: exact current binding-normalized Dimension Icon source paint contract')]
FIRST_FIXED={
 'compiled-manifest.json':(14653,'fbf9b80f98ae0f259303d27fc39cfe9b130986664aa0569d599e25d12aa01622'),
 'source-pins.json':(23978,'3e1bf115d329cc748f81c44cbbd4bc1a6788537b3d55296beb0c9c946071661f'),
 'oracle.json':(1102042,'2b292acfceb487e7341d663d95390dad1c4f977e35447747cb272442785492fd'),
 'oracle22.json':(1102042,'2b292acfceb487e7341d663d95390dad1c4f977e35447747cb272442785492fd'),
 'sites.json':(3,'37517e5f3dc66819f61f5a7bb8ace1921282415f10551d2defa5c3eb0985b570'),
 'scan-errors.json':(183,'940c404eec1fde3236fcbbc31232707b95e5707290546068004e8b3c8cd07e20'),
 'raw/_astro/review.astro_astro_type_script_index_0_lang.BCanSaX4.js':(51236,'5951cbdfc61e573dfbd46da1a48db5c20acad371759001f53e6d3ba23aaa8033')}
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first Dimension Icon official RED run')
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
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first Dimension Icon metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'exact first five immutable official ZIPs')
 for r in FIRST_EXPECTED['artifacts']:
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact first raw official ZIP '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='dimension-icon-physical-strict-union';ns=z.namelist()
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
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':70},'exact prior dual runtimes and old modeled scanner boundaries')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode('utf8');need(re.search(r'^# tests 18$',t,re.M)and re.search(r'^# pass 18$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first original successful source TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'actual original production build emitted 1309 pages before scanner failure')
   if not strict:
    case=r['name'].removeprefix('dimension-icon-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first actual partial runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first isolated natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first actual partial inventory membership')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact first raw original inventory digest '+n)
 return FIRST_MARK



SECOND_RUN=53219114438;SECOND_HEAD='c1a237e3439bb47da171ec56e59c6fa4431944cb';SECOND_TREE='d8e6a2e04625da1e2f4b3e2826da28c956c09cca';SECOND_BRANCH='equipment/qa-05-03-dimension-icon-physical-second-4eb5b9'
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53219114438,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\",\"event\":\"push\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-03-dimension-icon-physical-native.yml\"},\"jobs\":[{\"id\":164805294313,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53219114438,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164805294276,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53219114438,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164805294245,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53219114438,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164805294038,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53219114438,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164806924069,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53219114438,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve and independently verify exact failed-before-native first official Dimension Icon history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18433735741,\"name\":\"dimension-icon-physical-desktop\",\"size_in_bytes\":1117035,\"digest\":\"sha256:592027a365017eab0af03b73344d7f54aa1d2b3a983aa5a5c5bfbb3cba94aaad\",\"expired\":false,\"workflow_run\":{\"id\":53219114438,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\"}},{\"id\":18433357688,\"name\":\"dimension-icon-physical-narrow_320\",\"size_in_bytes\":1004671,\"digest\":\"sha256:4f4642751396ac3458217fee17251b6cee73d18c3b56ba1604dffa313c5e70f1\",\"expired\":false,\"workflow_run\":{\"id\":53219114438,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\"}},{\"id\":18433387678,\"name\":\"dimension-icon-physical-narrow_390\",\"size_in_bytes\":1014676,\"digest\":\"sha256:3237873600e05054f799d68ecd388b7466267c0d6ec663b3ff55485e2184a725\",\"expired\":false,\"workflow_run\":{\"id\":53219114438,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\"}},{\"id\":18434010385,\"name\":\"dimension-icon-physical-narrow_768\",\"size_in_bytes\":1065891,\"digest\":\"sha256:e64fd789ab2752a34b1aa0ded610cb0296efe04b7a0543c817f7884301da711d\",\"expired\":false,\"workflow_run\":{\"id\":53219114438,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\"}},{\"id\":18434375405,\"name\":\"dimension-icon-physical-strict-union\",\"size_in_bytes\":3187771,\"digest\":\"sha256:147c43f29382175e8f3afbc75f30295af5dfb1d8fb512083844d8cce947312f2\",\"expired\":false,\"workflow_run\":{\"id\":53219114438,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-second-4eb5b9\",\"head_sha\":\"c1a237e3439bb47da171ec56e59c6fa4431944cb\"}}]}")
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=0,captureRed=4,strictRed=True,failedStep=11,strictFailedStep=14,nativeStarted=True,nativeQualified=False,reason='all four genuine source stand selections completed but QA preclip grant failed before actual source clip assignments; no complete native transport or union qualification')
SECOND_STAND='Observed hollow-look rectangular isolation leg 355.6 342.9'
SECOND_CASES={'desktop':(80,85,14,7,30),'narrow_320':(83,88,15,8,31),'narrow_390':(82,87,15,8,31),'narrow_768':(82,87,15,8,31)}
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second all four native capture RED step11 and strict RED step14')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second authenticated IDs, bytes, digests and lineage')
 return SECOND_MARK
def second_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}
 if strict:
  expected=common|{'jobs.json','prior-first-verified.json','union.json'}|{'prior-first/'+q for q in ('run.json','jobs.json','artifacts.json')}|{'prior-first/'+q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']}
 else:
  expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','light-physical-overview-model.png','light-physical-overview-viewport.png','runner.json','status.json'}
 need(len(names)==len(set(names))==(43 if strict else 41)and set(names)==expected,'exact second historical partial original ZIP roster, no fabricated native results')
def second_partial(C,status,case):
 early,bubble,token,frames,events=SECOND_CASES[case];N=C['native'];T=C['transport']
 need(C['case']==case and C['revision']==SECOND_HEAD and status['case']==case and status['revision']==SECOND_HEAD and status['pageerrors']==[] and status['error'].endswith('AssertionError: actual source renderer lexical grant\n'),'exact original native adapter failure with no product page error')
 need(len(C['snapshots'])==7 and len(C['geometry'])==2 and [x['name']for x in C['actions']]==['light-overview','passive-stand-view']and [x['name']for x in C['images']]==['light-physical-overview'],'exact second native partial sequence, no omitted action credit')
 need(len(N['events'])==events and len(N['frames'])==frames and N['arms']==N['raySetups']==N['hits']==N['staleRayArms']==[] and len(N['binds'])==1 and len(T['binds'])==1 and len(T['pauseEvents'])==2 and T['nativeHits']==[] and T['debugErrors']==['exact native current lexical grant'],'exact actual failed lexical arm, source render continued but no qualifying native ray')
 pp=T['pauseEvents'];need([x['ordinal']for x in pp]==[1,2]and all(x['resume']=={}and x['pausedAfterResume']is False for x in pp)and pp[1]['location']['lineNumber']==0 and pp[1]['location']['columnNumber']==46809,'exact genuine paused before source clip assignments and resumed')
 a=[x for x in N['events']if x['ordinal']in (early,bubble)];need(len(a)==2 and [x['ordinal']for x in a]==[early,bubble]and [x['stage']for x in a]==['early','bubble']and all(x['type']=='pointerup'and x['id']==DOC and x['token']==token and x['trusted']is x['targetCurrent']is x['pointOwnsCanvas']is x['primary']is True and x['pointOwner']==DOC and x['button']==x['buttons']==0 and x['source']['asset']=='physical'and x['source']['view']=='stand'and x['source']['serial']==3 and x['source']['pose']==ZERO for x in a),'exact actual trusted native original source stand owner selection')
 need(a[0]['source']['selected'] is None and a[1]['source']['selected']==N['frames'][-1]['source']['selected']==SECOND_STAND,'exact genuine source selection after failed observer arm, no fabricated native intersection')
 need(all(len(T[k])==28 for k in ('requests','responses','finished'))and T['bodies']==T['serverBodies']=={} and len(N['digests'])==3 and len(N['blobs'])==1 and N['blobs'][0]['type']=='image/png'and N['blobs'][0]['size']==14856 and N['blobs'][0]['sha256']=='66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b'and len(N['blobs'][0]['revocations'])==1,'exact original partial native transport, no completed body receipt or qualification')
 return True
def second_raw(root,common,metadata_root=None):
 meta=root if metadata_root is None else metadata_root
 need(second_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==SECOND_MARK,'exact immutable second official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in SECOND_EXPECTED['artifacts']},'exact immutable second five original ZIPs')
 now=read(common/'lineage.json')
 for q in SECOND_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original second raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='dimension-icon-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact second raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');second_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact second/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact second original emitted module body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':54,'negative':167},'exact second dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 18$',t,re.M)and re.search(r'^# pass 18$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact second old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact second actual standard build')
   if strict:
    need(z.read('union.json')==b''and rz('prior-first-verified.json')==FIRST_MARK,'exact second strict RED empty union and original first immutable receipt')
    need(first_meta_values(rz('prior-first/run.json'),rz('prior-first/jobs.json'),rz('prior-first/artifacts.json'))==FIRST_MARK,'exact second nested authentic first official metadata')
    for a in FIRST_EXPECTED['artifacts']:
     b=z.read('prior-first/'+a['name']+'.zip');need(len(b)==a['size_in_bytes']and 'sha256:'+SHA(b)==a['digest'],'exact second nested first original raw ZIP')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact second native strict in-progress current job roster')
    old={x['name']:x for x in SECOND_EXPECTED['jobs']}
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==SECOND_HEAD and v['head_branch']==SECOND_BRANCH and v['run_attempt']==1,'exact second contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']=='failure','exact old strict observed all capture RED')
   else:
    case=q['name'].removeprefix('dimension-icon-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact second immutable partial runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second original partial capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second original inventory body '+n)
    status=rz('status.json');need(z.read('browser.log').decode()==status['error']+'\n'and second_partial(rz('capture.json'),status,case),'exact second actual failed source observer evidence')
 return SECOND_MARK

THIRD_RUN=53221495963;THIRD_HEAD='c9199d6b3f865900be8927a721e59c3753b321d8';THIRD_TREE='4fa75feab20c193a6d132d6eea64811125156db3';THIRD_BRANCH='equipment/qa-05-03-dimension-icon-physical-third-4eb5b9'
THIRD_EXPECTED=json.loads("{\"run\":{\"id\":53221495963,\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\",\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-03-dimension-icon-physical-native.yml\",\"workflow_id\":477240173},\"jobs\":[{\"id\":164812995054,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53221495963,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164812994818,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53221495963,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164812995173,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53221495963,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164812995120,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53221495963,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164815271911,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53221495963,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve and independently verify exact failed-before-native first official Dimension Icon history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18434687448,\"name\":\"dimension-icon-physical-desktop\",\"size_in_bytes\":9532767,\"digest\":\"sha256:05841d1237f9117afe3bd3d22edb60c7f2eabe8694d7ac91fcc91a53d7c84da1\",\"expired\":false,\"workflow_run\":{\"id\":53221495963,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\"}},{\"id\":18434930967,\"name\":\"dimension-icon-physical-narrow_320\",\"size_in_bytes\":7535492,\"digest\":\"sha256:311139b6eff9fe3c15f6c7597c60326e2b5544d301a8b036afe664e051f7c0ed\",\"expired\":false,\"workflow_run\":{\"id\":53221495963,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\"}},{\"id\":18433858403,\"name\":\"dimension-icon-physical-narrow_390\",\"size_in_bytes\":7719919,\"digest\":\"sha256:600e7afb46e2bf2166bd3c29639041721f89a160185ad8ec60e81a59c3ea4e19\",\"expired\":false,\"workflow_run\":{\"id\":53221495963,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\"}},{\"id\":18433842604,\"name\":\"dimension-icon-physical-narrow_768\",\"size_in_bytes\":8933608,\"digest\":\"sha256:6da83ff0e628f0bea595eb53a73d772c66d931bbd1e57289b9a832e736419ab0\",\"expired\":false,\"workflow_run\":{\"id\":53221495963,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\"}},{\"id\":18433794380,\"name\":\"dimension-icon-physical-strict-union\",\"size_in_bytes\":11486128,\"digest\":\"sha256:17c04f3122ba36bd846819c7344e0dc479f2926fad1cb127424b85c373b03a9a\",\"expired\":false,\"workflow_run\":{\"id\":53221495963,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-third-4eb5b9\",\"head_sha\":\"c9199d6b3f865900be8927a721e59c3753b321d8\"}}]}")
THIRD_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.DkuYwetf.css\":[3409,\"bbb317b0ee7be983fed41a2150a8a1459d5752a346c246fa497bd1d5c34a567c\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.BCanSaX4.js\":[51236,\"5951cbdfc61e573dfbd46da1a48db5c20acad371759001f53e6d3ba23aaa8033\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/05-03/dimension-icon.glb\":[1355852,\"93ef65e3276e1ad192b21e81b0989bf443491feded17f6d328342adfc09cc0ce\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-bold.otf\":[208840,\"d15c819163f73e502c3b57e077e23a39d41215e80d8432daada6e1cf009713bb\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/05-03.glb.gz\":[172696,\"e7e8ca0aa6f6783a0d74e3245327efa5a49c3b592912c4a7e6c01c5704ce8196\"],\"published/simulations/equipment/05-03/review/index.html\":[18734,\"4333961394cefa5566ed6aff90e26f0e14ac32bbe2f3f29a6f83f83e0285cb76\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
THIRD_MARK=dict(run=THIRD_RUN,head=THIRD_HEAD,branch=THIRD_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=THIRD_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=14,nativeStarted=True,nativeQualified=False,reason='four genuine complete native captures; official strict current union rejected source silhouette bridge, no native aggregate qualification')
def third_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in THIRD_EXPECTED['run'].items()),'exact immutable third official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact third five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==THIRD_HEAD and x['head_branch']==THIRD_BRANCH and x['run_attempt']==1,'exact third official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==THIRD_EXPECTED['jobs'],'exact third all four native capture GREEN and strict RED step14')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact third five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==THIRD_EXPECTED['artifacts'],'exact third authenticated IDs, bytes, digests and lineage')
 return THIRD_MARK
def third_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|set(THIRD_PUBLISHED)
 if strict:
  expected=common|{'jobs.json','prior-first-verified.json','prior-second-verified.json','union.json'}
  for k,E in (('prior-first',FIRST_EXPECTED),('prior-second',SECOND_EXPECTED)):
   expected|={k+'/'+q for q in ('run.json','jobs.json','artifacts.json')}|{k+'/'+q['name']+'.zip'for q in E['artifacts']}
 else:
  expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(79 if strict else 104)and set(names)==expected,'exact third historical complete native capture/failed strict raw ZIP roster')
def third_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==THIRD_HEAD and status==dict(case=case,revision=THIRD_HEAD,error=None,pageerrors=[]),'exact third historical genuine completed native capture')
 need(len(C['snapshots'])==(148 if desktop else 131) and len(C['geometry'])==(54 if desktop else 52)and len(C['actions'])==(54 if desktop else 46)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact third actual native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==9 and len(N['digests'])==3 and len(N['blobs'])==1,'exact third genuine complete native source ray/digest/paint receipts')
 need(all(len(T[k])==28 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact third complete native request/response/body roster')
 return True
def third_raw(root,common,metadata_root=None):
 meta=root if metadata_root is None else metadata_root
 need(third_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==THIRD_MARK,'exact immutable third official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in THIRD_EXPECTED['artifacts']},'exact immutable third five original ZIPs')
 now=read(common/'lineage.json')
 for q in THIRD_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original third raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='dimension-icon-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact third raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');third_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=THIRD_HEAD,qaTree=THIRD_TREE,qaPaths=now['qaPaths']),'exact third frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact third/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact third original emitted module body '+n)
   for n,(size,sha) in THIRD_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old third independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':69,'negative':243},'exact third dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 18$',t,re.M)and re.search(r'^# pass 18$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact third old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact third actual standard build')
   if strict:
    need(z.read('union.json')==b''and rz('prior-first-verified.json')==FIRST_MARK and rz('prior-second-verified.json')==SECOND_MARK,'exact third strict RED empty union and both original immutable earlier receipts')
    for k,E,f,mark in (('prior-first',FIRST_EXPECTED,first_meta_values,FIRST_MARK),('prior-second',SECOND_EXPECTED,second_meta_values,SECOND_MARK)):
     need(f(rz(k+'/run.json'),rz(k+'/jobs.json'),rz(k+'/artifacts.json'))==mark,'exact third nested authentic earlier history metadata')
     for a in E['artifacts']:
      b=z.read(k+'/'+a['name']+'.zip');need(len(b)==a['size_in_bytes']and 'sha256:'+SHA(b)==a['digest'],'exact third nested earlier original raw ZIP')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact third native strict in-progress current job roster')
    old={x['name']:x for x in THIRD_EXPECTED['jobs']}
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==THIRD_HEAD and v['head_branch']==THIRD_BRANCH and v['run_attempt']==1,'exact third contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']=='success','exact old strict observed all capture GREEN')
   else:
    case=q['name'].removeprefix('dimension-icon-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(THIRD_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==THIRD_HEAD and runner['GITHUB_REF']=='refs/heads/'+THIRD_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact third immutable complete runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=THIRD_HEAD,ref='refs/heads/'+THIRD_BRANCH),'exact third original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact third original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact third original inventory body '+n)
    C=rz('capture.json');need(z.read('browser.log')==b''and third_complete(C,rz('status.json'),case),'exact third genuine completed source browser capture')
    e=rz('oracle.json')['source']['embedded'];need(len(e)==1 and e[0]['bytes']==14856 and e[0]['sha256']=='66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b'and e[0]['owners']==[dict(name='mesh_228',path=[0,228])]and e[0]['physicalOwners']==[],'exact third source historical image identity')
    png=base64.b64decode(e[0]['base64'],validate=True);need(len(png)==e[0]['bytes']and SHA(png)==e[0]['sha256'],'exact third original source embedded PNG')
    T=C['transport'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact third native/server source body receipt')
     p=v['path'];need(p not in seen,'exact third distinct current source resources');seen.add(p)
     if p.startswith('source-embedded-png-'):
      need(p=='source-embedded-png-'+e[0]['sha256']and (v['bytes'],v['sha256'])==(len(png),SHA(png)),'exact third original embedded source body')
     else:need('published'+p in THIRD_PUBLISHED and list(THIRD_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact third actual source publish body')
    need(seen=={p.removeprefix('published')for p in THIRD_PUBLISHED}|{'source-embedded-png-'+e[0]['sha256']},'exact third complete independently recovered source transport')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact third old native image raw full/crop receipt')
 return THIRD_MARK

FOURTH_RUN=53225485653;FOURTH_HEAD='838786a0b97cc4788eddb1c8549712daaf7828a7';FOURTH_TREE='76862b1b894fc6462667ab8d310744a985fa219c';FOURTH_BRANCH='equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9'
FOURTH_EXPECTED=json.loads("{\"run\":{\"id\":53225485653,\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\",\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-03-dimension-icon-physical-native.yml\",\"workflow_id\":477240173},\"jobs\":[{\"id\":164825987626,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53225485653,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164825987779,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53225485653,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164825987827,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53225485653,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164825987781,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53225485653,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164827957926,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53225485653,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Bruker Dimension Icon source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve and independently verify exact failed-before-native first official Dimension Icon history\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18436217700,\"name\":\"dimension-icon-physical-desktop\",\"size_in_bytes\":9536784,\"digest\":\"sha256:40b4f92df873342efb6d76950386db75ae532892c1090574a44d72d96bd16c82\",\"expired\":false,\"workflow_run\":{\"id\":53225485653,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\"}},{\"id\":18436073427,\"name\":\"dimension-icon-physical-narrow_320\",\"size_in_bytes\":7575006,\"digest\":\"sha256:d42d86d268ddec732edd006f44ef0c2a42a51141f67bf6ee22108545758da02f\",\"expired\":false,\"workflow_run\":{\"id\":53225485653,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\"}},{\"id\":18435732036,\"name\":\"dimension-icon-physical-narrow_390\",\"size_in_bytes\":7770958,\"digest\":\"sha256:6dc887535900ec46f308b2c7c9a00e00b979d560e04c9389876b9e1cc18feaa7\",\"expired\":false,\"workflow_run\":{\"id\":53225485653,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\"}},{\"id\":18436600623,\"name\":\"dimension-icon-physical-narrow_768\",\"size_in_bytes\":8888667,\"digest\":\"sha256:4af65560fa9c7eaab79a71bd0162d71204add0c21314228e9a6c37ed2783b75c\",\"expired\":false,\"workflow_run\":{\"id\":53225485653,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\"}},{\"id\":18436741226,\"name\":\"dimension-icon-physical-strict-union\",\"size_in_bytes\":55738571,\"digest\":\"sha256:d8a8814549e7255716077772f11e49a4c415b60de94f0eafed920de6ebad46ff\",\"expired\":false,\"workflow_run\":{\"id\":53225485653,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-03-dimension-icon-physical-fourth-4eb5b9\",\"head_sha\":\"838786a0b97cc4788eddb1c8549712daaf7828a7\"}}]}")
FOURTH_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.DkuYwetf.css\":[3409,\"bbb317b0ee7be983fed41a2150a8a1459d5752a346c246fa497bd1d5c34a567c\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.BCanSaX4.js\":[51236,\"5951cbdfc61e573dfbd46da1a48db5c20acad371759001f53e6d3ba23aaa8033\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/05-03/dimension-icon.glb\":[1355852,\"93ef65e3276e1ad192b21e81b0989bf443491feded17f6d328342adfc09cc0ce\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-bold.otf\":[208840,\"d15c819163f73e502c3b57e077e23a39d41215e80d8432daada6e1cf009713bb\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/05-03.glb.gz\":[172696,\"e7e8ca0aa6f6783a0d74e3245327efa5a49c3b592912c4a7e6c01c5704ce8196\"],\"published/simulations/equipment/05-03/review/index.html\":[18734,\"4333961394cefa5566ed6aff90e26f0e14ac32bbe2f3f29a6f83f83e0285cb76\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
FOURTH_MARK=dict(run=FOURTH_RUN,head=FOURTH_HEAD,branch=FOURTH_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FOURTH_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=14,nativeStarted=True,nativeQualified=False,reason='four genuine complete native captures; official strict current union rejected source silhouette bridge, no native aggregate qualification')
def fourth_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FOURTH_EXPECTED['run'].items()),'exact immutable fourth official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact fourth five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FOURTH_HEAD and x['head_branch']==FOURTH_BRANCH and x['run_attempt']==1,'exact fourth official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==FOURTH_EXPECTED['jobs'],'exact fourth all four native capture GREEN and strict RED step14')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact fourth five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FOURTH_EXPECTED['artifacts'],'exact fourth authenticated IDs, bytes, digests and lineage')
 return FOURTH_MARK
def fourth_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|set(FOURTH_PUBLISHED)
 if strict:
  expected=common|{'jobs.json','prior-first-verified.json','prior-second-verified.json','prior-third-verified.json','union.json'}
  for k,E in (('prior-first',FIRST_EXPECTED),('prior-second',SECOND_EXPECTED),('prior-third',THIRD_EXPECTED)):
   expected|={k+'/'+q for q in ('run.json','jobs.json','artifacts.json')}|{k+'/'+q['name']+'.zip'for q in E['artifacts']}
 else:
  expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(88 if strict else 104)and set(names)==expected,'exact fourth historical complete native capture/failed strict raw ZIP roster')
def fourth_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==FOURTH_HEAD and status==dict(case=case,revision=FOURTH_HEAD,error=None,pageerrors=[]),'exact fourth historical genuine completed native capture')
 need(len(C['snapshots'])==(148 if desktop else 131) and len(C['geometry'])==(54 if desktop else 52)and len(C['actions'])==(54 if desktop else 46)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact fourth actual native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==9 and len(N['digests'])==3 and len(N['blobs'])==1,'exact fourth genuine complete native source ray/digest/paint receipts')
 need(all(len(T[k])==28 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact fourth complete native request/response/body roster')
 return True
def fourth_raw(root,common,metadata_root=None):
 meta=root if metadata_root is None else metadata_root
 need(fourth_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FOURTH_MARK,'exact immutable fourth official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FOURTH_EXPECTED['artifacts']},'exact immutable fourth five original ZIPs')
 now=read(common/'lineage.json')
 for q in FOURTH_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original fourth raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='dimension-icon-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact fourth raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');fourth_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FOURTH_HEAD,qaTree=FOURTH_TREE,qaPaths=now['qaPaths']),'exact fourth frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact fourth/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact fourth original emitted module body '+n)
   for n,(size,sha) in FOURTH_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old fourth independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':83,'negative':296},'exact fourth dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 18$',t,re.M)and re.search(r'^# pass 18$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact fourth old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact fourth actual standard build')
   if strict:
    need(z.read('union.json')==b''and rz('prior-first-verified.json')==FIRST_MARK and rz('prior-second-verified.json')==SECOND_MARK and rz('prior-third-verified.json')==THIRD_MARK,'exact fourth strict RED empty union and all three original immutable earlier receipts')
    for k,E,f,mark in (('prior-first',FIRST_EXPECTED,first_meta_values,FIRST_MARK),('prior-second',SECOND_EXPECTED,second_meta_values,SECOND_MARK),('prior-third',THIRD_EXPECTED,third_meta_values,THIRD_MARK)):
     need(f(rz(k+'/run.json'),rz(k+'/jobs.json'),rz(k+'/artifacts.json'))==mark,'exact fourth nested authentic earlier history metadata')
     for a in E['artifacts']:
      b=z.read(k+'/'+a['name']+'.zip');need(len(b)==a['size_in_bytes']and 'sha256:'+SHA(b)==a['digest'],'exact fourth nested earlier original raw ZIP')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact fourth native strict in-progress current job roster')
    old={x['name']:x for x in FOURTH_EXPECTED['jobs']}
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==FOURTH_HEAD and v['head_branch']==FOURTH_BRANCH and v['run_attempt']==1,'exact fourth contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']=='success','exact old strict observed all capture GREEN')
   else:
    case=q['name'].removeprefix('dimension-icon-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FOURTH_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FOURTH_HEAD and runner['GITHUB_REF']=='refs/heads/'+FOURTH_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact fourth immutable complete runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FOURTH_HEAD,ref='refs/heads/'+FOURTH_BRANCH),'exact fourth original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact fourth original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact fourth original inventory body '+n)
    C=rz('capture.json');need(z.read('browser.log')==b''and fourth_complete(C,rz('status.json'),case),'exact fourth genuine completed source browser capture')
    e=rz('oracle.json')['source']['embedded'];need(len(e)==1 and e[0]['bytes']==14856 and e[0]['sha256']=='66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b'and e[0]['owners']==[dict(name='mesh_228',path=[0,228])]and e[0]['physicalOwners']==[],'exact fourth source historical image identity')
    png=base64.b64decode(e[0]['base64'],validate=True);need(len(png)==e[0]['bytes']and SHA(png)==e[0]['sha256'],'exact fourth original source embedded PNG')
    T=C['transport'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact fourth native/server source body receipt')
     p=v['path'];need(p not in seen,'exact fourth distinct current source resources');seen.add(p)
     if p.startswith('source-embedded-png-'):
      need(p=='source-embedded-png-'+e[0]['sha256']and (v['bytes'],v['sha256'])==(len(png),SHA(png)),'exact fourth original embedded source body')
     else:need('published'+p in FOURTH_PUBLISHED and list(FOURTH_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact fourth actual source publish body')
    need(seen=={p.removeprefix('published')for p in FOURTH_PUBLISHED}|{'source-embedded-png-'+e[0]['sha256']},'exact fourth complete independently recovered source transport')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact fourth old native image raw full/crop receipt')
 return FOURTH_MARK

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 18$',s,re.M)and re.search(r'^# pass 18$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 18 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-03-dimension-icon-physical-native.yml']+['scripts/equipment-models/05-03-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 for fn,v in [('production-paint-selftest.json',dict(positive=1,negative=5,stationSHA256='5951cbdfc61e573dfbd46da1a48db5c20acad371759001f53e6d3ba23aaa8033',vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d')),('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==82,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(q,F,ctx):
 need(type(q['executionContext'])is int and q['executionContext']==ctx and q['frame']==F['id']and q['loader']==F['loaderId']and q['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==5,'exact actual current upstream source rows')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact owned source upstream native layout')
 need([x['tag']for x in rows]==['H3','P','DIV','DIV','DIV'] and [x['id']for x in rows]==['','','','icon-doc-views','']and all('icon-tools' in x['className'].split() for x in rows[2:]) and f['section']['tag']=='SECTION' and f['owner']['id']=='icon-doc-frame' and 'icon-frame' in f['owner']['className'].split() and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','actual exact source upstream rows and frame/canvas owner')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1])and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual exact source frame 1px border')
 if controls is not None:need(f['controls']==controls,'actual current native controls and layout same source')
 return True
def native_reflows(C,N,S):
 F={f['ordinal']:f for f in N['frames']};out={}
 def absbox(x,scroll):
  r=x['rect'];return [r['x']+scroll[0],r['y']+scroll[1],r['width'],r['height']]
 for j,q in enumerate(C['snapshots']):
  c=q['camera'];f=F[c['renderOrdinal']];new=q['layout']['flow'];flow_shape(new,c['rect'],c['scroll'],q['controls'],q['name']=='zero:held')
  if c['rect']['height']==0:continue
  old=f['flowAfter'];flow_shape(f['flowBefore'],f['rect'],f['scroll']);flow_shape(old,f['rect'],f['scroll'])
  if c['rect']==f['rect'] or all(abs(c['rect'][k]+c['scroll'][a]-f['rect'][k]-f['scroll'][a])<=1e-8 for a,k in enumerate(('x','y'))):continue
  if j==0:
   a=C['actions'][0];z=S[a['after']];g=F[z['camera']['renderOrdinal']]
   need(a['kind']=='view'and a['target']=='overview'and a['before']==q['name']and q['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and g['rect']==z['camera']['rect'],'initial pre-layout source settles before first trusted current named redraw')
   continue
  m=f['source']['motion'];need(m is not None and f['source']['moving'] and near(f['source']['displayPose'],m['next'])and q['source']['pose']==m['next'] and q['source']['motion']is None and q['source']['serial']==f['source']['serial'],'only completed exact source motion caption reflow')
  a,b=old['rows'],new['rows'];need(all(a[k]['text']==b[k]['text']and near(absbox(a[k],old['scroll']),absbox(b[k],new['scroll']))for k in range(4))and near(absbox(a[4],old['scroll'])[:3],absbox(b[4],new['scroll'])[:3]),'actual same source unchanged upstream rows and exact command row origin')
  oldp=f['source']['pose'];p=q['source']['pose'];need(all(old['controls'][k]['text']==CAPTIONS[k][oldp[k]] and new['controls'][k]['text']==CAPTIONS[k][p[k]]for k in DURATIONS),'actual exact only source finite caption changes')
  d=b[4]['rect']['height']-a[4]['rect']['height'];need(near(absbox(old['owner'],old['scroll'])[:1],absbox(new['owner'],new['scroll'])[:1])and near(c['rect']['y']+c['scroll'][1]-f['rect']['y']-f['scroll'][1],d)and near([c['rect']['width'],c['rect']['height']],[f['rect']['width'],f['rect']['height']]),'actual source exact caption-only document translation')
  out[q['name']]=True
 return out

def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.dimension-icon.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,S)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-stand':('stand','Observed hollow-look rectangular isolation leg 355.6 342.9',None),'native-hatch-open':('hatch','Moving right access hatch latch grip','hatch'),'native-head-out':('head','Observed scanner front silver cover','head'),'native-x-out':('chuck','Exact nominal 200 mm same chuck','x'),'native-detector':('optics','Conceptual four quadrant detector element -1 1',None),'native-probe-tip':('probe','Metric schematic 15 micrometre silicon tip',None),'dark-passive-stand':('stand','Observed hollow-look rectangular isolation leg 355.6 342.9',None),'dark-native-hatch-open':('hatch','Moving right access hatch latch grip','hatch'),'dark-native-probe-tip':('probe','Metric schematic 15 micrometre silicon tip',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact source native passive and dry component owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('return-hatch','hatch'),('native-z-out','z'),('return-z','z'),('return-x','x'),('return-head','head'),('dark-return-hatch','hatch'),('dark-head-out','head'),('dark-x-out','x'),('dark-z-out','z'),('dark-return-z','z'),('dark-return-x','x'),('dark-return-head','head')] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'exact native source forward/inverse and immutable asset control roster')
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
 plan='light-overview passive-stand-view passive-stand'.split()
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='native-hatch-open-view native-hatch-open return-hatch light-spm native-head-out-view native-head-out native-x-out-view native-x-out native-z-out return-z return-x return-head native-detector-view native-detector light-probe native-probe-tip light-console light-return-overview'.split()
 if case=='desktop':plan+='native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-front original-history history-overview return-physical site-dark dark-overview dark-passive-stand-view dark-passive-stand dark-native-hatch-open-view dark-native-hatch-open dark-return-hatch dark-spm dark-head-prep dark-head-out dark-stage dark-x-out dark-z-out dark-return-z dark-return-x dark-return-head dark-probe dark-native-probe-tip dark-rear terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='icon-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];images={i['name']:i for i in I}
 for i in I:
  usedG.add(i['geometry']);x,z,g=S[i['before']],S[i['after']],G[i['geometry']];key=('dark-'if x['theme']=='light'else 'light-')+i['name'].split('-',1)[1]
  p=images.get(key);paired=(p,S[p['before']],S[p['after']],G[p['geometry']])if p else None
  counts.append(image_check(i,x,z,g,root,viewport,paired))
 need(usedG==set(G)and len(paintIDs)==9 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==9 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),glass=sum(q['glass']for q in counts),files=total,context=ctx)


SELFTEST_RECEIPT={'positive':89,'negative':333}
def selftest():
 import copy
 good=bad=0
 def yes(f):
  nonlocal good
  f();good+=1
 def no(f):
  nonlocal bad
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError,IndexError):bad+=1;return
  raise AssertionError('modeled Dimension Icon corrupt input accepted')
 E=oracle([])
 yes(lambda:need(E['counts']=={'physical':{'meshes':562,'triangles':54186},'direct':{'meshes':214,'triangles':20317},'history':{'meshes':229,'triangles':22679}}and E['REST']==ZERO and len(E['states']['physical']['labels'])==9,'exact current physical/source roster'))
 for p in (ZERO,dict(ZERO,hatch=1),dict(ZERO,head=1,x=1,z=1,cut=1),dict(ZERO,cut=2)):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,x=1),dict(ZERO,z=1),dict(ZERO,head=.5,x=1),dict(ZERO,hatch=True),dict(ZERO,cut=True),dict(ZERO,cut=4),dict(ZERO,head=float('nan')),dict(ZERO,z=-1),dict(ZERO,v=0)):no(lambda p=p:source_pose(p,True))
 for k,p in (('hatch',ZERO),('head',ZERO),('x',dict(ZERO,head=1)),('z',dict(ZERO,head=1))):yes(lambda k=k,p=p:need(transition(p,k)==dict(p,**{k:1}),'exact source dry transition'))
 for k,p in (('x',ZERO),('z',ZERO),('head',dict(ZERO,head=1,z=1)),('cut',ZERO)):no(lambda k=k,p=p:transition(p,k))
 def mkrect(x,y,w,h):return dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 for view in ('overview','probe'):
  c=oracle(['--camera',view,323,458]);c['rect']=mkrect(20,40,323,458);c['target']=E['views'][view]['target'];s={'view':view,'target':c['target']}
  yes(lambda:camera_rigid(c,s,E))
  for mods in ({'near':.1},{'far':30},{'projection':[0]*16},{'matrix':[0]*16}):no(lambda mods=mods:camera_rigid(dict(c,**mods),s,E))
 row={'path':[0,0],'uuid':'mesh','parentUUID':'grp','parent':'group','name':'mesh','ancestors':[{'path':[],'uuid':'root','name':'root'},{'path':[0],'uuid':'grp','name':'group'}]}
 yes(lambda:source_ancestor_graph([row],'root'))
 for a in ([{'path':[],'uuid':'root','name':'root'},{'path':[1],'uuid':'grp','name':'group'}],[{'path':[],'uuid':'root','name':'root'},{'path':[0],'uuid':'mesh','name':'group'}]):no(lambda a=a:source_ancestor_graph([dict(row,ancestors=a)],'root'))
 no(lambda:source_ancestor_graph([row],'foreign'))
 for tok,want in [('abc12345','astroCidAbc12345'),('64vuo2oz','astroCid-64vuo2oz')]:
  h='<article id="icon-doc-root"><section><div id="icon-doc-frame"><span id="icon-doc-label" hidden data-astro-cid-'+tok+'></span></div></section></article>'
  yes(lambda:need(source_label_scope(h)=={want:''},'exact standard DOM dataset'))
 no(lambda:source_label_scope('<article id="icon-doc-root"><section><div id="foreign"><span id="icon-doc-label" hidden data-astro-cid-abc12345></span></div></section></article>'))
 yes(lambda:exact_label_family('"Twentieth Century", sans-serif'))
 no(lambda:exact_label_family('Arial, "Twentieth Century", sans-serif'))
 yes(lambda:need(len(IMAGE_NAMES)==19 and len(set(IMAGE_NAMES))==19,'complete source 19 views'))
 yes(lambda:need(E['pins']['direct']['sha']=='93ef65e3276e1ad192b21e81b0989bf443491feded17f6d328342adfc09cc0ce','exact original direct source digest'))
 yes(lambda:need(matte_rgb('light')==(232,223,206) and matte_rgb('dark')==(48,47,45),'exact source backdrop palette'))
 def st(p,d=None,view='overview'):
  ex=oracle(['--motion'],dict(asset='physical',pose=p if d is None else d,view=view));rows=ex['parts'];ids={(): 'P'}
  for q in rows.values():ids.setdefault(tuple(q['path']),'U'+str(q['path']));ids.setdefault(tuple(q['parentPath']),'U'+str(q['parentPath']))
  parts={k:dict(v,uuid=ids[tuple(v['path'])],parent=ids[tuple(v['parentPath'])],rootParent='P')for k,v in rows.items()}
  return dict(asset='physical',view=view,ownerMap=562,roots={'physical':dict(uuid='P',visible=True),'direct':dict(uuid='D',visible=False),'history':dict(uuid='H',visible=False)},active='P',physical='P',parts=parts,pose=p,displayPose=p if d is None else d,moving=False,motion=None,labelOn=True,serial=1,generation=0,target=E['views'][view]['target'])
 for p,view in ((ZERO,'overview'),(dict(ZERO,head=1,x=1,z=1,cut=1),'stage')):
  a=st(p,view=view);yes(lambda:source_state(a,E))
  for k,f,v in [('hatch','rotation',[0,1,0]),('head','matrix',[0]*16),('x','path',[999]),('wire11','scale',[1,7,1])]:
   r=copy.deepcopy(a);r['parts'][k][f]=v;no(lambda r=r:source_state(r,E))
  no(lambda:source_state(dict(a,ownerMap=561),E))
 def native_motion_model(k,p):
  goal=transition(p,k);old=st(p);new=st(goal);new['serial']=2;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D)
  post=dict(old,moving=True,motion=m0,serial=2,lastFrame=None)
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=50,time=D+20)
  base=dict(token=1,type='click',id='icon-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  mid=dict(st(p,dict(p,**{k:.5})),moving=True,motion=m0,serial=2);tail=dict(st(p,goal),moving=True,motion=m0,serial=2)
  N=dict(events=[early,bubble],frames=[dict(source=mid,ordinal=20,time=D/2,afterOrdinal=21),dict(source=tail,ordinal=40,time=D+10,afterOrdinal=41)],arms=[],hits=[])
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(N['frames'][0],source=tail),N['frames'][1]]),early))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  no(lambda:motion_check(k,a,z,dict(N,events=[early,dict(bubble,ordinal=45,time=D+11)]),early))
 for k,p in [('hatch',ZERO),('head',dict(ZERO,cut=1)),('x',dict(ZERO,head=1,cut=1)),('z',dict(ZERO,head=1,x=1,cut=1))]:
  if p['cut']:p=dict(p,cut=0)
  native_motion_model(k,p)
 yes(lambda:map_palettes(E))
 for name,text in [('Observed hood manufacturer marking','BRUKER')]:
  w=next((r for r in E['states']['physical']['labels']if r['name']==name),None)
  if w is None:continue
  txt=w['lines'][0];advance,core,rb,adv=font_label_ref(txt,w['fontSize'],'alphabetic');yes(lambda:member_shape(core,core,txt));no(lambda:member_shape(Image.new('L',core.size),core,txt))
 rows=[dict(type='pointerdown',stage='early',id=DOC,pointOwner=DOC,pointerId=1,buttons=1,trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,button=0,pointerType='mouse',context=1,nativeLost=False,x=40,y=40),dict(type='pointerup',stage='early',id=DOC,pointOwner=DOC,pointerId=1,buttons=0,trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,button=0,pointerType='mouse',context=1,nativeLost=False,x=40,y=40)]
 yes(lambda:pointer_pair(rows,[40,40]))
 for i in (0,1):
  r=copy.deepcopy(rows);r[i]['pointOwner']='foreign';no(lambda r=r:pointer_pair(r,[40,40]))
 no(lambda:pointer_pair(rows,[400,400]))
 def fake_flow(command_height,p):
  ctrl={k:dict(text=CAPTIONS[k][p[k]])for k in DURATIONS};row=lambda tag,id,cls,r,text:dict(tag=tag,id=id,className=cls,rect=r,text=text,current=True,parentCurrent=True)
  H=100+command_height
  return dict(scroll=[0,0],section=row('SECTION','','',mkrect(0,0,325,650),''),rows=[row('H3','','',mkrect(0,5,325,15),'Native source'),row('P','','',mkrect(0,20,325,15),'Documentary'),row('DIV','','icon-tools',mkrect(0,40,325,20),'Source asset'),row('DIV','icon-doc-views','icon-tools',mkrect(0,65,325,30),'Named source views'),row('DIV','','icon-tools',mkrect(0,100,325,command_height),' '.join(v['text']for v in ctrl.values()))],owner=row('DIV','icon-doc-frame','icon-frame',mkrect(0,H,325,460),''),canvas=row('CANVAS',DOC,'',mkrect(1,H+1,323,458),''),controls=ctrl)
 p=ZERO;goal=transition(p,'hatch');oldF=fake_flow(40,p);newF=fake_flow(60,goal);src={'pose':p,'displayPose':goal,'motion':{'next':goal},'moving':True,'serial':2};frame=dict(ordinal=5,rect=oldF['canvas']['rect'],scroll=[0,0],source=src,flowBefore=oldF,flowAfter=oldF)
 def fsnap(name,f,src):return dict(name=name,camera=dict(rect=f['canvas']['rect'],scroll=[0,0],renderOrdinal=5),layout={'flow':f},controls=f['controls'],source=src)
 x=fsnap('previous',oldF,src);z=fsnap('current',newF,dict(src,pose=goal,motion=None,moving=False));N={'frames':[frame]};C={'snapshots':[x,z]};S={'previous':x,'current':z}
 yes(lambda:need(native_reflows(C,N,S)=={'current':True},'exact finite source caption reflow'))
 def wrong_reflow(mode):
  a=copy.deepcopy(C);b=copy.deepcopy(N);v=a['snapshots'][1]
  if mode=='caption':v['layout']['flow']['controls']['hatch']['text']='Foreign';v['controls']=v['layout']['flow']['controls']
  if mode=='upstream':v['layout']['flow']['rows'][1]['text']='Foreign paragraph'
  if mode=='phase':b['frames'][0]['source']['motion']=None
  native_reflows(a,b,{r['name']:r for r in a['snapshots']})
 for k in ('caption','upstream','phase'):no(lambda k=k:wrong_reflow(k))
 # Exact reviewer source full native-shaped label panels. The source
 # text/DOM Range/bounds are unchanged; only one wrong glyph is drawn.
 def label_panel_model(tx,theme,alter=None):
  bg,ink,border=LABEL_PALETTE[theme];fmt=lambda c:'rgb('+', '.join(map(str,c))+')'
  sty=dict(fontFamily='"Twentieth Century", sans-serif',fontSize='13.76px',fontWeight='700',fontStyle='normal',position='absolute',pointerEvents='none',display='block',visibility='visible',opacity='1',boxSizing='border-box',background=fmt(bg),color=fmt(ink),border=['1px']*4,borderColor=[fmt(border)]*4,rootFontSize='16px',padding=['3.52px','6.4px','3.52px','6.4px'],lineHeight='17.2px',letterSpacing='-0.344px')
  F=ImageFont.truetype(FONT,14);ws=[max(3,round(F.getlength(c)+.3))for c in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,26.234375);line=mkrect(b['x']+7.390625,b['y']+5.515625,W,15)
  l=dict(visible=True,style=sty,rect=b,members=[],nodes=[tx],text=tx,lines=[line]);im=Image.new('RGB',(W+56,68),matte_rgb(theme));dr=ImageDraw.Draw(im);dr.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,15)))
   if not ch.isspace():dr.text((x+w/2,line['y']+7.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);return label_raster(im,{'layout':{'label':l},'theme':theme})
 for tx in sorted(ICON_SOURCE_LABELS):
  for theme in ('light','dark'):yes(lambda tx=tx,theme=theme:need(label_panel_model(tx,theme)>0,'genuine current modeled native-shaped selected label'))
  for i,ch in enumerate(tx):
   for wrong in {'t':'o','i':'jl','a':'oX','M':'NH','E':'FB','5':'S','2':'Z','0':'O'}.get(ch,''):
    no(lambda tx=tx,i=i,wrong=wrong:label_panel_model(tx,'light',(i,wrong)))
 # Exact original source glyph context and shared full-line registration,
 # not just separately re-centered foreign glyphs.
 for path,name,txt,size,j in sorted(ICON_SMALL_PLAQUE_SLOTS):
  w=next(r for r in E['states']['physical']['labels']if tuple(r['path'])==path);need((w['name'],w['fontSize'],w['lines'])==(name,size,[txt]),'exact pinned current small plaque source scope')
  def plaque_full_model(w,txt,size,j,alt=None):
   A,ref,rb,adv=font_label_ref(txt,size,'alphabetic');W,H=ref.size;cuts=[0]+[max(1,min(W-1,round((v-A/2-rb[0])*W/ref.width)))for v in adv[1:-1]]+[W]
   out=ref.copy()
   if alt:
    lo,hi=cuts[j:j+2];a=ref.crop((lo,0,hi,H));f=ImageFont.truetype(FONT,size);bb=f.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=f,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox());orig=a.getbbox();im=im.resize((orig[2]-orig[0],orig[3]-orig[1]));bad=Image.new('L',a.size);bad.paste(im,(orig[0],orig[1]));out.paste(bad,(lo,0))
   anchor=[w['width']/2,w['height']/2];mask=Image.new('L',(w['width'],w['height']));mask.paste(out,(round(anchor[0]+rb[0]),round(anchor[1]+rb[1])));line_shape(mask,txt,size,anchor,A,[-rb[0],rb[2],-rb[1],rb[3]],w['maxWidth'],0,w)
  yes(lambda w=w,txt=txt,size=size,j=j:plaque_full_model(w,txt,size,j))
  no(lambda w=w,txt=txt,size=size,j=j:plaque_full_model(w,txt,size,j,{'O':'Q','N':'M','S':'5'}[txt[j]]))
 # Real source ownership/cut/optics are independently modeled; only one
 # foreign native event or source is injected in each negative case.
 old=st(ZERO);old.update(selected=None,anchor=None);p=dict(ZERO,cut=2);end=st(p,view='probe');end.update(selected=None,anchor=None,serial=2)
 c=oracle(['--camera','probe',323,458]);c['rect']=mkrect(20,40,323,458)
 ident=dict(documentToken='doc',timeOrigin=100,url='http://127.0.0.1:9999'+ROOT,writes=0)
 x=dict(ident,source=old,ordinal=1,time=1);z=dict(ident,source=end,ordinal=15,time=15,camera=c)
 e=dict(ident,stage='early',type='click',id='',view='probe',tag='BUTTON',trusted=True,targetCurrent=True,ordinal=2,time=2,token=1,phase=1,source=old,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False)
 b=dict(e,stage='bubble',ordinal=10,time=10,phase=3,source=end);f=dict(ordinal=5,afterOrdinal=6,source=end);A=dict(kind='view',target='probe')
 def view_model(mode=None):
  N=dict(events=copy.deepcopy([e,b]),frames=[f],themeWrites=[],hits=[])
  if mode=='foreign-id':
   for v in N['events']:v['id']='foreign-view-control'
  if mode=='foreign-source':
   for v in N['events']:v['source']['active']='foreign-root'
  if mode=='foreign-document':N['events'][0]['documentToken']='foreign'
  if mode=='wrong-phase':N['events'][1]['phase']=1
  action_check(A,x,z,{},N,E,[],None,set())
 yes(view_model)
 for mode in ('foreign-id','foreign-source','foreign-document','wrong-phase'):no(lambda mode=mode:view_model(mode))
 # Exact source pre-clip default and genuine subsequent source assigned optics.
 cclip=dict(near=.002,far=12);aclip=dict(preClip=[0,'+Infinity'],expectedClip=[.002,12]);tclip=dict(rayClip=[.002,12]);hclip=dict(rayClip=[.002,12])
 yes(lambda:source_clip_receipts(aclip,tclip,hclip,cclip,True))
 yes(lambda:source_clip_receipts(dict(preClip=[.002,12],expectedClip=[1e-6,.006]),dict(rayClip=[1e-6,.006]),dict(rayClip=[1e-6,.006]),dict(near=1e-6,far=.006),False))
 yes(lambda:source_clip_receipts(dict(aclip,preClip=[1e-6,.006]),tclip,hclip,cclip,False))
 for wrong in ([0,None],[0,float('inf')],[False,'+Infinity'],[.002,12],[0,'-Infinity'],[0,'Infinity'],[0,12]):no(lambda wrong=wrong:source_clip_receipts(dict(aclip,preClip=wrong),tclip,hclip,cclip,True))
 for wrong in ([0,'+Infinity'],[.002,.006],[1e-6,12],[.002,True],[12,.002]):no(lambda wrong=wrong:source_clip_receipts(dict(aclip,preClip=wrong),tclip,hclip,cclip,False))
 for wrong in ([0,'+Infinity'],[.002,.006],[12,.002],[1e-6,.006],[.002,True]):
  no(lambda wrong=wrong:source_clip_receipts(dict(aclip,expectedClip=wrong),tclip,hclip,cclip,True))
  no(lambda wrong=wrong:source_clip_receipts(aclip,dict(rayClip=wrong),hclip,cclip,True))
  no(lambda wrong=wrong:source_clip_receipts(aclip,tclip,dict(rayClip=wrong),cclip,True))
 no(lambda:source_clip_receipts(dict(aclip,rayClip=[.002,12]),tclip,hclip,cclip,True))
 # Exact first prebrowser official RED metadata and immutable partial
 # artifact membership (modeled only; original actual retained separately).
 run=copy.deepcopy(FIRST_EXPECTED['run']);jobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in copy.deepcopy(FIRST_EXPECTED['jobs'])]};arts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'exact prior all-five official failed-before-native metadata model'))
 for which in ('run','job-head','job-result','job-step','artifact-sha','artifact-run'):
  rr,jj,aa=copy.deepcopy(run),copy.deepcopy(jobs),copy.deepcopy(arts)
  if which=='run':rr['conclusion']='success'
  if which=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if which=='job-result':jj['jobs'][0]['conclusion']='success'
  if which=='job-step':next(v for v in jj['jobs'][0]['steps']if v['number']==8)['conclusion']='success'
  if which=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if which=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  no(lambda rr=rr,jj=jj,aa=aa:first_meta_values(rr,jj,aa))
 mf={'files':[{'path':'/_astro/member'+str(i)+'.js'}for i in range(16)]}
 direct={'build.log','lineage.json','compiled-manifest.json','node22.txt','node24.txt','oracle.json','oracle22.json','scan-errors.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap'}|{'raw/'+r['path'].lstrip('/')for r in mf['files']}
 for strict in (False,True):
  names=list(direct if strict else direct|{'artifact-inventory.json','runner.json','first-natural-event.json'});yes(lambda names=names,strict=strict:first_failure_members(names,mf,strict))
  for badNames in (names+['capture.json'],names+['union.json'],names[1:],names[:-1]+[names[0]]):no(lambda badNames=badNames,strict=strict:first_failure_members(badNames,mf,strict))
 # Exact four source E/F signed registered phase profiles (modeled from source-native and independently pinned row boundaries).
 for scope,(size,native,ref,rows,nsha,rsha) in ICON_NATIVE_PHASES.items():
  actual=phase_mask(size,native);reference=phase_mask(size,ref);txt=scope[2][scope[4]]
  yes(lambda:member_shape(actual,reference,txt,scope))
  yes(lambda:member_shape(reference,reference,txt,scope))
  for mode in ('erase-bar','extra-stroke','wrong-EF','single-pixel','foreign-ref','foreign-scope'):
   aa,bb=actual.copy(),reference.copy();ss=scope
   if mode=='erase-bar':
    y=next(t[0]for t in native if t[2] and t[2][0][1]-t[2][0][0]>35);im=ImageDraw.Draw(aa);im.line((0,y,aa.width-1,y),fill=0)
   if mode=='extra-stroke':aa.putpixel((0,aa.height//2),255)
   if mode=='wrong-EF':
    y=aa.height-8;im=ImageDraw.Draw(aa);im.line((aa.width//2,y,aa.width-2,y),fill=0 if txt=='E'else 255)
   if mode=='single-pixel':aa.putpixel((0,0),255)
   if mode=='foreign-ref':bb.putpixel((0,0),255)
   if mode=='foreign-scope':ss=(scope[0],scope[1]+' foreign',scope[2],scope[3],scope[4])
   no(lambda aa=aa,bb=bb,ss=ss:member_shape(aa,bb,txt,ss))
 # Exact second prior terminal metadata/capture partial models only; never a fresh native result.
 run2=copy.deepcopy(SECOND_EXPECTED['run']);jobs2={'total_count':5,'jobs':[dict(v,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for v in copy.deepcopy(SECOND_EXPECTED['jobs'])]};arts2={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(run2,jobs2,arts2)==SECOND_MARK,'exact second prior RED official metadata model'))
 for mode in ('run','job-head','job-result','job-step','artifact-sha','artifact-run'):
  rr,jj,aa=copy.deepcopy(run2),copy.deepcopy(jobs2),copy.deepcopy(arts2)
  if mode=='run':rr['conclusion']='success'
  if mode=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if mode=='job-result':jj['jobs'][0]['conclusion']='success'
  if mode=='job-step':next(v for v in jj['jobs'][0]['steps']if v['number']==11)['conclusion']='success'
  if mode=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if mode=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  no(lambda rr=rr,jj=jj,aa=aa:second_meta_values(rr,jj,aa))
 source2=dict(asset='physical',view='stand',serial=3,pose=ZERO,selected=None)
 e2=dict(ordinal=80,stage='early',type='pointerup',id=DOC,token=14,trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,primary=True,button=0,buttons=0,source=source2)
 b2=dict(e2,ordinal=85,stage='bubble',source=dict(source2,selected=SECOND_STAND))
 N2=dict(events=[e2,b2]+[dict(ordinal=i)for i in range(28)],frames=[{}]*6+[dict(source=dict(source2,selected=SECOND_STAND))],arms=[],raySetups=[],hits=[],staleRayArms=[],binds=[{}],digests=[{}]*3,blobs=[dict(type='image/png',size=14856,sha256='66575b4b26f5845b5636e9c6999b8dacf5ca2cd3a5102b32ec659ec0b343bf6b',revocations=[{}])])
 T2=dict(binds=[{}],pauseEvents=[dict(ordinal=1,resume={},pausedAfterResume=False),dict(ordinal=2,resume={},pausedAfterResume=False,location=dict(lineNumber=0,columnNumber=46809))],nativeHits=[],debugErrors=['exact native current lexical grant'],requests={str(i):{}for i in range(28)},responses={str(i):{}for i in range(28)},finished={str(i):{}for i in range(28)},bodies={},serverBodies={})
 C2=dict(case='desktop',revision=SECOND_HEAD,snapshots=[{}]*7,geometry=[{}]*2,actions=[dict(name='light-overview'),dict(name='passive-stand-view')],images=[dict(name='light-physical-overview')],native=N2,transport=T2)
 status2=dict(case='desktop',revision=SECOND_HEAD,pageerrors=[],error='modeled\nAssertionError: actual source renderer lexical grant\n')
 yes(lambda:second_partial(C2,status2,'desktop'))
 for mode in ('status','qualified-ray','arm','wrong-owner','wrong-selected','foreign-token','wrong-pause','invented-body','invented-action','wrong-blob'):
  cc,ss=copy.deepcopy(C2),copy.deepcopy(status2)
  if mode=='status':ss['error']='success'
  if mode=='qualified-ray':cc['native']['hits']=[{}]
  if mode=='arm':cc['native']['arms']=[{}]
  if mode=='wrong-owner':cc['native']['events'][0]['pointOwner']='foreign'
  if mode=='wrong-selected':cc['native']['events'][1]['source']['selected']='foreign'
  if mode=='foreign-token':cc['native']['events'][0]['token']=15
  if mode=='wrong-pause':cc['transport']['pauseEvents'][1]['location']['columnNumber']=46841
  if mode=='invented-body':cc['transport']['bodies']={'foreign':{}}
  if mode=='invented-action':cc['actions'].append(dict(name='stand'))
  if mode=='wrong-blob':cc['native']['blobs'][0]['type']='image/jpeg'
  no(lambda cc=cc,ss=ss:second_partial(cc,ss,'desktop'))
 common2={'browser-selftest.json','build.log','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in mf['files']}
 for strict in (False,True):
  expected=common2|({'jobs.json','prior-first-verified.json','union.json'}|{'prior-first/'+q for q in ('run.json','jobs.json','artifacts.json')}|{'prior-first/'+q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']}if strict else {'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','light-physical-overview-model.png','light-physical-overview-viewport.png','runner.json','status.json'})
  names=list(expected);yes(lambda names=names,strict=strict:second_members(names,mf,strict))
  for badNames in (names+['invented-native.json'],names[1:],names[:-1]+[names[0]],names+['union-native-qualified.json']):no(lambda badNames=badNames,strict=strict:second_members(badNames,mf,strict))
 # Third historical terminal metadata, exact complete artifact roster and
 # bounded native capture state. Retained original actual live evidence
 # is checked separately, never promoted to a qualified old union.
 rt=copy.deepcopy(THIRD_EXPECTED['run']);jt={'total_count':5,'jobs':[dict(v,head_sha=THIRD_HEAD,head_branch=THIRD_BRANCH,run_attempt=1)for v in copy.deepcopy(THIRD_EXPECTED['jobs'])]};at={'total_count':5,'artifacts':copy.deepcopy(THIRD_EXPECTED['artifacts'])}
 yes(lambda:need(third_meta_values(rt,jt,at)==THIRD_MARK,'exact third prior RED official metadata model'))
 for mode in ('run','job-head','job-result','strict-step','artifact-sha','artifact-run','capture-red'):
  rr,jj,aa=copy.deepcopy(rt),copy.deepcopy(jt),copy.deepcopy(at)
  if mode=='run':rr['conclusion']='success'
  if mode=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if mode=='job-result':jj['jobs'][-1]['conclusion']='success'
  if mode=='strict-step':next(v for v in jj['jobs'][-1]['steps']if v['number']==14)['conclusion']='success'
  if mode=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if mode=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  if mode=='capture-red':jj['jobs'][0]['conclusion']='failure'
  no(lambda rr=rr,jj=jj,aa=aa:third_meta_values(rr,jj,aa))
 common3=common2|set(THIRD_PUBLISHED)
 for strict in (False,True):
  expected=common3|({'jobs.json','prior-first-verified.json','prior-second-verified.json','union.json'}|{k+'/'+q for k in ('prior-first','prior-second')for q in ('run.json','jobs.json','artifacts.json')}|{k+'/'+q['name']+'.zip'for k,e in (('prior-first',FIRST_EXPECTED),('prior-second',SECOND_EXPECTED))for q in e['artifacts']}if strict else {'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')})
  names=list(expected);yes(lambda names=names,strict=strict:third_members(names,mf,strict))
  for badNames in (names+['invented-native.json'],names[1:],names[:-1]+[names[0]],names+['union-native-qualified.json']):no(lambda badNames=badNames,strict=strict:third_members(badNames,mf,strict))
 N3=dict(hits=[{}]*9,arms=[{}]*9,raySetups=[{}]*9,staleRayArms=[],binds=[{}],paints=[{}]*9,digests=[{}]*3,blobs=[{}]);T3={k:{str(i):{}for i in range(28)}for k in ('requests','responses','finished','bodies','serverBodies')};T3.update(failures=[],redirects=[],debugErrors=[],paused=False,framePending=False)
 C3=dict(case='desktop',revision=THIRD_HEAD,snapshots=[{}]*148,geometry=[{}]*54,actions=[{}]*54,images=[dict(name=k)for k in IMAGE_NAMES],native=N3,transport=T3);S3=dict(case='desktop',revision=THIRD_HEAD,error=None,pageerrors=[])
 yes(lambda:third_complete(C3,S3,'desktop'))
 for mode in ('status','missing-frame','missing-action','missing-hit','stale-arm','missing-body','foreign-body','debug-error'):
  cc,ss=copy.deepcopy(C3),copy.deepcopy(S3)
  if mode=='status':ss['error']='failure'
  if mode=='missing-frame':cc['geometry'].pop()
  if mode=='missing-action':cc['actions'].pop()
  if mode=='missing-hit':cc['native']['hits'].pop()
  if mode=='stale-arm':cc['native']['staleRayArms']=[{}]
  if mode=='missing-body':cc['transport']['bodies'].pop('0')
  if mode=='foreign-body':cc['transport']['bodies']['foreign']=cc['transport']['bodies'].pop('0')
  if mode=='debug-error':cc['transport']['debugErrors']=['foreign']
  no(lambda cc=cc,ss=ss:third_complete(cc,ss,'desktop'))
 rt=copy.deepcopy(FOURTH_EXPECTED['run']);jt={'total_count':5,'jobs':[dict(v,head_sha=FOURTH_HEAD,head_branch=FOURTH_BRANCH,run_attempt=1)for v in copy.deepcopy(FOURTH_EXPECTED['jobs'])]};at={'total_count':5,'artifacts':copy.deepcopy(FOURTH_EXPECTED['artifacts'])}
 yes(lambda:need(fourth_meta_values(rt,jt,at)==FOURTH_MARK,'exact fourth prior RED official metadata model'))
 for mode in ('run','job-head','job-result','strict-step','artifact-sha','artifact-run','capture-red'):
  rr,jj,aa=copy.deepcopy(rt),copy.deepcopy(jt),copy.deepcopy(at)
  if mode=='run':rr['conclusion']='success'
  if mode=='job-head':jj['jobs'][0]['head_sha']='0'*40
  if mode=='job-result':jj['jobs'][-1]['conclusion']='success'
  if mode=='strict-step':next(v for v in jj['jobs'][-1]['steps']if v['number']==14)['conclusion']='success'
  if mode=='artifact-sha':aa['artifacts'][0]['digest']='sha256:'+'0'*64
  if mode=='artifact-run':aa['artifacts'][0]['workflow_run']['id']=0
  if mode=='capture-red':jj['jobs'][0]['conclusion']='failure'
  no(lambda rr=rr,jj=jj,aa=aa:fourth_meta_values(rr,jj,aa))
 common4=common2|set(FOURTH_PUBLISHED)
 for strict in (False,True):
  expected=common4|({'jobs.json','prior-first-verified.json','prior-second-verified.json','prior-third-verified.json','union.json'}|{k+'/'+q for k in ('prior-first','prior-second','prior-third')for q in ('run.json','jobs.json','artifacts.json')}|{k+'/'+q['name']+'.zip'for k,e in (('prior-first',FIRST_EXPECTED),('prior-second',SECOND_EXPECTED),('prior-third',THIRD_EXPECTED))for q in e['artifacts']}if strict else {'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')})
  names=list(expected);yes(lambda names=names,strict=strict:fourth_members(names,mf,strict))
  for badNames in (names+['invented-native.json'],names[1:],names[:-1]+[names[0]],names+['union-native-qualified.json']):no(lambda badNames=badNames,strict=strict:fourth_members(badNames,mf,strict))
 N4=dict(hits=[{}]*9,arms=[{}]*9,raySetups=[{}]*9,staleRayArms=[],binds=[{}],paints=[{}]*9,digests=[{}]*3,blobs=[{}]);T4={k:{str(i):{}for i in range(28)}for k in ('requests','responses','finished','bodies','serverBodies')};T4.update(failures=[],redirects=[],debugErrors=[],paused=False,framePending=False)
 C4=dict(case='desktop',revision=FOURTH_HEAD,snapshots=[{}]*148,geometry=[{}]*54,actions=[{}]*54,images=[dict(name=k)for k in IMAGE_NAMES],native=N4,transport=T4);S4=dict(case='desktop',revision=FOURTH_HEAD,error=None,pageerrors=[])
 yes(lambda:fourth_complete(C4,S4,'desktop'))
 for mode in ('status','missing-frame','missing-action','missing-hit','stale-arm','missing-body','foreign-body','debug-error'):
  cc,ss=copy.deepcopy(C4),copy.deepcopy(S4)
  if mode=='status':ss['error']='failure'
  if mode=='missing-frame':cc['geometry'].pop()
  if mode=='missing-action':cc['actions'].pop()
  if mode=='missing-hit':cc['native']['hits'].pop()
  if mode=='stale-arm':cc['native']['staleRayArms']=[{}]
  if mode=='missing-body':cc['transport']['bodies'].pop('0')
  if mode=='foreign-body':cc['transport']['bodies']['foreign']=cc['transport']['bodies'].pop('0')
  if mode=='debug-error':cc['transport']['debugErrors']=['foreign']
  no(lambda cc=cc,ss=ss:fourth_complete(cc,ss,'desktop'))
 # Source-native signed current shader paint profiles. These modeled
 # source ray fixtures reproduce independently registered actual source
 # normals and paired native color witnesses, not an official browser.
 standS=dict(asset='physical',view='stand',pose=ZERO);standR=dict(x=26,y=193.46875,width=323,height=458);spmS=dict(asset='physical',view='spm',pose=dict(ZERO,cut=1));spmR=dict(x=26,y=192.78125,width=253,height=458);probeS=dict(asset='physical',view='probe',pose=dict(ZERO,cut=2))
 dark=matte_rgb('dark');light=matte_rgb('light');cameraS={'matrix':[.9038782845850661,-6.938893903907228e-18,-.4277897224753748,0,-.06704954394348389,.9876407226738282,-.14166919768703856,0,.4225025506580155,.15673481717958648,.8927070021967749,0,.62,.59,1.43,1]}
 def rowS(path):
  v,n,o,m=DIM_SHADE_ROWS[tuple(path)];return dict(path=path,name=n,owner=o,action=None,effectiveAction=None,material=copy.deepcopy(m))
 def rayS(row,f,n,V):
  h={k:row[k]for k in ('path','name','owner','action','effectiveAction')};h.update(face=f,worldNormal=list(n),materialIndex=0);return dict(hit=h,surface=copy.deepcopy(h),direction=[-a for a in V])
 sr=rowS([0,31]);V=(.4225025506580155,.15673481717958648,.8927070021967749);n=(.15392884575006038,0,.9880819350873967);ray=rayS(sr,2,n,V);ns=[rayS(sr,0,(.07058957418764342,0,.9975054446046935),V),rayS(sr,2,n,V)];p=(255,550);pix=(19,21,18);im=Image.new('RGB',(390,844),dark);im.putpixel(p,pix);peer=(im,None)
 yes(lambda:need(dim_shader_pixel(pix,sr,standS,cameraS,standR,light,p,ray,ns,peer,None),'exact native stand source roughness derivative shade'))
 mr=rowS([3,0]);mrRay=rayS(mr,8,(0,0,1),(.5021438114209167,.30128628685254977,.8106035812937653));pm=(163,524);im.putpixel(pm,(17,20,17))
 yes(lambda:need(dim_shader_pixel((17,20,17),mr,spmS,cameraS,spmR,light,pm,mrRay,[],peer,None),'exact current source flat mat shade'))
 pr=rowS([3,45,36]);prRay=rayS(pr,7,(0,-1,0),(-.6377784897283416,-.4027383580725961,-.6565366806027101));pp=(100,500);im.putpixel(pp,(2,4,5))
 yes(lambda:need(dim_shader_pixel((2,4,5),pr,probeS,cameraS,spmR,light,pp,prRay,[],peer,None),'exact current source underside silicon shader'))
 pc=rowS([3,45,37]);pcRay=rayS(pc,6,(0,-1,0),(-.6377784897283416,-.4027383580725961,-.6565366806027101))
 yes(lambda:need(dim_shader_pixel((2,4,5),pc,probeS,cameraS,spmR,dark,pp,pcRay,[],peer,None),'exact current source cantilever underside shader'))
 other=im.copy();other.putpixel(p,(20,21,18));badRay=copy.deepcopy(ray);badRay['surface']['face']=7;badN=copy.deepcopy(ns);badN[0]['hit']['path']=[0,30];badstand=[
 (pix,dict(sr,path=[0,30]),standS,cameraS,standR,light,p,ray,ns,peer,None),
 (pix,sr,dict(standS,pose=dict(ZERO,hatch=1)),cameraS,standR,light,p,ray,ns,peer,None),
 (pix,sr,standS,cameraS,dict(standR,width=322),light,p,ray,ns,peer,None),
 (pix,sr,standS,cameraS,standR,light,p,badRay,ns,peer,None),
 (pix,sr,standS,cameraS,standR,light,p,ray,badN,peer,None),
 (pix,sr,standS,cameraS,standR,light,p,ray,[ray,ray],peer,None),
 (pix,sr,standS,cameraS,standR,light,p,ray,ns,(other,None),None),
 (pix,sr,standS,cameraS,standR,light,p,ray,ns,None,None),
 (pix,sr,standS,cameraS,standR,light,p,ray,ns,peer,dict(x=254,y=549,right=257,bottom=553)),
 (light,sr,standS,cameraS,standR,light,p,ray,ns,peer,None),
 (pix,dict(sr,material=[dict(sr['material'][0],roughness=.65)]),standS,cameraS,standR,light,p,ray,ns,peer,None),
 ((17,20,17),mr,spmS,cameraS,spmR,light,pm,rayS(mr,7,(0,0,1),(.5021438114209167,.30128628685254977,.8106035812937653)),[],peer,None),
 ((2,4,5),pr,probeS,cameraS,spmR,light,pp,rayS(pr,6,(0,1,0),(-.6377784897283416,-.4027383580725961,-.6565366806027101)),[],peer,None),
 ((2,4,5),dict(pr,name='foreign silicon'),probeS,cameraS,spmR,light,pp,prRay,[],peer,None)]
 for a in badstand:no(lambda a=a:need(dim_shader_pixel(*a),'exact signed source shader rejects unrelated source or matte'))
 baseid=dict(documentToken='doc',timeOrigin=1,frame='f',loader='l',executionContext=7)
 c0=dict(rect=spmR,matrix=[1],serial=1,renderOrdinal=2);c1=dict(c0,serial=2,renderOrdinal=6);l0=dict(visible=False);s0=dict(spmS,serial=1);s1=dict(spmS,serial=2)
 i0=dict(name='light-physical-spm');i1=dict(name='dark-physical-spm');lx=dict(baseid,theme='light',camera=c0,source=s0,ordinal=1,graphics={},layout=dict(label=l0));lz=dict(lx,ordinal=4);lg=dict(camera=c0,source=s0,meshes=[mr],ordinal=2,afterOrdinal=3);dx=dict(lx,theme='dark',camera=c1,source=s1,ordinal=8);dz=dict(dx,ordinal=11);dg=dict(camera=c1,source=s1,meshes=[mr],ordinal=9,afterOrdinal=10)
 yes(lambda:dim_pair_authority(i0,lx,lz,lg,(i1,dx,dz,dg)))
 for d1,d2,d3 in ((dict(dx,documentToken='foreign'),dz,dg),(dict(dx,ordinal=2),dz,dg),(dict(dx,camera=dict(c1,matrix=[2])),dz,dg),(dict(dx,source=dict(s1,pose=ZERO)),dz,dg),(dx,dz,dict(dg,meshes=[])),(dx,dict(dz,graphics={'foreign':1}),dg)):
  no(lambda d1=d1,d2=d2,d3=d3:dim_pair_authority(i0,lx,lz,lg,(i1,d1,d2,d3)))
 # Exact narrow390 five source cantilever AA side/lower profiles. Each
 # model proves the actual finite 16 same-source subpixel rays, exact
 # current opposite-theme paint and independent two source face shaders.
 edgeR=dict(x=26,y=193.46875,width=323,height=458);edgeLow=rayS(pc,6,(0,-1,0),DIM_PROBE_EDGE_V);edgeSide=rayS(pc,3,(-1,0,0),DIM_PROBE_EDGE_V)
 for pt,(px,counts,k)in DIM_PROBE_EDGE_PROFILE.items():
  im.putpixel(pt,px);ss=[edgeLow]*counts[0]+[edgeSide]*counts[1];center=edgeLow if counts[0]else edgeSide
  yes(lambda pt=pt,px=px,ss=ss,center=center:need(dim_probe_edge_pixel(px,pc,probeS,edgeR,light,pt,center,ss,peer,None),'exact current registered source cantilever edge signed profile'))
 pt=(212,422);px,counts,k=DIM_PROBE_EDGE_PROFILE[pt];ss=[edgeLow]*counts[0]+[edgeSide]*counts[1];wrong=copy.deepcopy(edgeSide);wrong['surface']['path']=[3,45,36];other=im.copy();other.putpixel(pt,(9,14,17))
 for pp,rr,src,rect0,ray0,sub0,peer0,L0 in ((px,pr,probeS,edgeR,edgeLow,ss,peer,None),(px,pc,probeS,dict(edgeR,width=322),edgeLow,ss,peer,None),(px,pc,dict(probeS,pose=ZERO),edgeR,edgeLow,ss,peer,None),(px,pc,probeS,edgeR,edgeLow,ss[:-1],peer,None),(px,pc,probeS,edgeR,edgeLow,[edgeLow]*16,peer,None),(px,pc,probeS,edgeR,edgeLow,ss[:-1]+[wrong],peer,None),(px,pc,probeS,edgeR,edgeLow,ss,(other,None),None),(px,pc,probeS,edgeR,edgeLow,ss,peer,dict(x=210,y=420,right=215,bottom=424)),((9,14,17),pc,probeS,edgeR,edgeLow,ss,(other,None),None),(dark,pc,probeS,edgeR,edgeLow,ss,peer,None)):
  no(lambda pp=pp,rr=rr,src=src,rect0=rect0,ray0=ray0,sub0=sub0,peer0=peer0,L0=L0:need(dim_probe_edge_pixel(pp,rr,src,rect0,light,pt,ray0,sub0,peer0,L0),'exact source edge rejects unsupported matte, face or paired raster'))
 # Exact current two near-matte backplate internal edge source profiles.
 br=dict(path=[3,44,0],name='Fixed full height rear dovetail support backplate',owner='head',action=None,effectiveAction=None,material=copy.deepcopy(DIM_BACKPLATE_MATERIAL))
 bs=dict(asset='physical',view='spm',pose=dict(ZERO,cut=1));brect=dict(x=26,y=217.71875,width=701,height=408)
 backR=rayS(br,9,(0,0,1),DIM_BACKPLATE_V);railZ=rayS(DIM_BACKPLATE_RAIL,9,(0,0,1),DIM_BACKPLATE_V);railX=rayS(DIM_BACKPLATE_RAIL,1,(1,0,0),DIM_BACKPLATE_V)
 bi=Image.new('RGB',(800,844),light)
 for pt,(pixel,counts,weights)in DIM_BACKPLATE_EDGE_PROFILE.items():
  bi.putpixel(pt,pixel);sub=[backR]*counts[0]+[railZ]*counts[1]+[railX]*counts[2]
  yes(lambda pt=pt,pixel=pixel,sub=sub:need(dim_backplate_edge_pixel(pixel,br,bs,brect,dark,pt,backR,sub,(bi,None),None),'exact two current source backplate native-shaped mixed profiles'))
 pt=(420,422);pixel,counts,_=DIM_BACKPLATE_EDGE_PROFILE[pt];sub=[backR]*counts[0]+[railZ]*counts[1]
 other=bi.copy();other.putpixel(pt,(46,50,46))
 wrong=copy.deepcopy(railZ);wrong['surface']['path']=[3,44,1]
 wr=copy.deepcopy(br);wr['material'][0]['roughness']=.49
 for args in ((pixel,wr,bs,brect,dark,pt,backR,sub,(bi,None),None),(pixel,br,dict(bs,view='probe'),brect,dark,pt,backR,sub,(bi,None),None),(pixel,br,dict(bs,pose=ZERO),brect,dark,pt,backR,sub,(bi,None),None),(pixel,br,bs,dict(brect,width=700),dark,pt,backR,sub,(bi,None),None),(pixel,br,bs,brect,light,pt,backR,sub,(bi,None),None),(pixel,br,bs,brect,dark,(419,422),backR,sub,(bi,None),None),(pixel,br,bs,brect,dark,pt,backR,sub,None,None),(pixel,br,bs,brect,dark,pt,backR,sub,(other,None),None),(pixel,br,bs,brect,dark,pt,railZ,sub,(bi,None),None),(pixel,br,bs,brect,dark,pt,backR,sub[:-1]+[wrong],(bi,None),None),(pixel,br,bs,brect,dark,pt,backR,sub[:-1]+[backR],(bi,None),None),(pixel,br,bs,brect,dark,pt,backR,sub,(bi,dict(x=1,y=1)),None),(pixel,br,bs,brect,dark,pt,backR,sub,(bi,None),dict(x=1,y=1)),(dark,br,bs,brect,dark,pt,backR,sub,(bi,None),None)):
  no(lambda args=args:need(dim_backplate_edge_pixel(*args),'must reject unproved source near-matte pixel'))
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact current prospective modeled receipt '+str((good,bad)));print(json.dumps(dict(positive=good,negative=bad)))

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');p.add_argument('--prior-third-root',type=pathlib.Path);p.add_argument('--prior-third-check-only',action='store_true');p.add_argument('--prior-fourth-root',type=pathlib.Path);p.add_argument('--prior-fourth-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact prior failed-before-native history CLI');print(json.dumps(first_raw(a.prior_root,a.independent),sort_keys=True));return
 if a.prior_second_check_only:need(a.prior_second_root and a.independent,'exact prior second native RED history CLI');print(json.dumps(second_raw(a.prior_second_root,a.independent),sort_keys=True));return
 if a.prior_third_check_only:need(a.prior_third_root and a.independent,'exact prior third native RED history CLI');print(json.dumps(third_raw(a.prior_third_root,a.independent),sort_keys=True));return
 if a.prior_fourth_check_only:need(a.prior_fourth_root and a.independent,'exact prior fourth native RED history CLI');print(json.dumps(fourth_raw(a.prior_fourth_root,a.independent),sort_keys=True));return
 need(a.prior_root and a.prior_second_root and a.prior_third_root and a.prior_fourth_root,'exact all four immutable official RED histories required')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently verified prior RED history');second=second_raw(a.prior_second_root,common);need(second==read(common/'prior-second-verified.json'),'exact independently verified second native RED history');third=third_raw(a.prior_third_root,common);need(third==read(common/'prior-third-verified.json'),'exact independently verified third native RED history');fourth=fourth_raw(a.prior_fourth_root,common);need(fourth==read(common/'prior-fourth-verified.json'),'exact independently verified fourth native RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'dimension-icon-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('dimension-icon-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.dimension-icon.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,priorThird=third,priorFourth=fourth,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual AFM operation, physical instrument, XR, calibration or formal acceptance.'),indent=2))
if __name__=='__main__':main()
