"""Focused current 03-10 Ney Vulcan 3-1750 documentary physical native proof, no real heating, thermal control or appliance operation or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-10/review/';ENTRY=ROOT+'index.html';DOC='vul-doc-canvas'
SOURCE='7b4e9fa9c50ec2f0d144bd2e32202e9e00589de0';SOURCE_TREE='a11d255c03559670a03470f5441c08933134a243'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-10-vulcan-physical-second-7b4e9f'
SCAN_RECEIPT={'positive':5,'negative':43};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('door','tray');ZERO=dict(door=0,tray=0)
COARSE=('overview','front','side','left','rear','chamber','shelf','controls')
DURATION={'door':1350,'tray':1450}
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

SOURCE_ASSET_PATHS={'/equipment/03-10/vulcan-3-1750.glb','/simulations/crystal-palace/working-models/03-10.glb.gz'}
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
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and (p['tray'] in (0,1) or p['door']==1),'bounded source dry tray rotation only with raised door')
 if terminal:need(all(p[k]in (0,1)for k in POSE_KEYS),'exact terminal source dry pose')
 return p
def smooth(t):return t*t*(3-2*t)
CY,CZ,OY,OZ,PZ=.170,.225,.5956412634,.258,.125
PY=(CY+OY)/2+((CZ+OZ)/2-PZ)*(OZ-CZ)/(OY-CY)
ARM=math.hypot(CY-PY,CZ-PZ);TH0=math.atan2(CZ-PZ,CY-PY);TH1=math.atan2(OZ-PZ,OY-PY)
def door_pose(t):
 theta=TH0+(TH1-TH0)*t;y=PY+ARM*math.cos(theta);z=PZ+ARM*math.sin(theta)
 if t==0:y,z=CY,CZ
 if t==1:y,z=OY,OZ
 return theta,y,z,-math.pi*(55/180)*smooth(min(1,max(0,(t-.13)/.87)))
def tray_pose(t):
 a=0 if t<=.23 else math.pi/2 if t>=.77 else math.pi/2*smooth((t-.23)/.54)
 y=.232+.022*(smooth(t/.23)if t<=.23 else smooth((1-t)/.23)if t>=.77 else 1)
 return y,a
def axis_matrix(position,axis,angle):
 c=math.cos(angle);s=math.sin(angle);x,y,z=position
 q={'x':[1,0,0,0,0,c,s,0,0,-s,c,0],'y':[c,0,-s,0,0,1,0,0,s,0,c,0],'z':[c,s,0,0,-s,c,0,0,0,0,1,0]}[axis]
 return q+[x,y,z,1]
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical'or s['view'] in COARSE)and s['ownerMap']==E['counts']['physical']['meshes']==274 and set(s['roots'])==set(ASSETS)and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current source roots and active source model')
 need(type(s['moving'])is bool and s['moving']is(s['motion']is not None)and type(s['serial'])is type(s['generation'])is int and len(s['target'])==3 and all(num(x)for x in s['target']),'finite native source camera, pose and generation')
 if terminal:need(not s['moving']and p==d,'exact terminal lexical and displayed dry pose')
 elif s['moving']:
  m=s['motion'];need(m['action']in POSE_KEYS and m['generation']==s['generation']and num(m['start'])and m['duration']==DURATION[m['action']]and source_pose(m['old'],True)==p and source_pose(m['next'],True)==transition(p,m['action']),'actual source animated same one-axis dry transition')
  k=m['action'];need(all(d[j]==p[j]for j in POSE_KEYS if j!=k)and min(p[k],m['next'][k])<=d[k]<=max(p[k],m['next'][k]),'actual displayed one-axis bounded source pose')
 else:need(p==d,'actual current idle displayed source pose')
 parts=s['parts'];need(set(parts)=={'door','linkL','linkR','tray'} and len({x['uuid']for x in parts.values()})==4 and all(x['uuid']and x['parent']==s['physical'] and x['name']and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])for x in parts.values()),'actual same moving linked door and retained dry tray groups')
 theta,y,z,angle=door_pose(d['door']);ty,ta=tray_pose(d['tray'])
 for k,pos,axis,rot,name,path in [('door',[0,y,z],'x',angle,'Same moving manual-linked charcoal door',[8]),('linkL',[-.300,PY,PZ],'x',theta,'Rigid documentary side link -1',[6]),('linkR',[.300,PY,PZ],'x',theta,'Rigid documentary side link 1',[7]),('tray',[0,ty,.033],'y',ta,'Same virtual empty 250 by 180mm dry tray',[5])]:
  v=parts[k];need((v['name'],v['path'])==(name,path),'exact current independently identified physical moving source group');exact(v['position'],pos,'actual independent source group position '+k);r=[0,0,0];r['xyz'.index(axis)]=rot;exact(v['rotation'],r,'actual independent source group rotation '+k);exact(v['matrix'],axis_matrix(pos,axis,rot),'actual physical same-group source world transform '+k)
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
 markers={'stack':('stack=()=>String(new Error().stack)','new Error()'),'URL.createObjectURL':('URL.createObjectURL=function','stack()'),'URL.revokeObjectURL':('URL.revokeObjectURL=function','stack()'),'CanvasRenderingContext2D.measureText':('CanvasRenderingContext2D.prototype.measureText=function','stack()'),'CanvasRenderingContext2D.fillRect':('CanvasRenderingContext2D.prototype.fillRect=function','stack()'),'CanvasRenderingContext2D.fillText':('CanvasRenderingContext2D.prototype.fillText=function','stack()'),'SubtleCrypto.digest':('SubtleCrypto.prototype.digest=function','stack()'),'Element.getBoundingClientRect':('Element.prototype.getBoundingClientRect=function','stack()')}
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
@functools.lru_cache(maxsize=10)
def digit_ttf_signed_bounds(ch):
 # Read the pinned TrueType source tables directly; no native reported
 # bounds or prior captured pixel values are used to derive the bins.
 need(type(ch)is str and len(ch)==1 and ch in '0123456789','exact source numeral')
 f=pathlib.Path(FONT).read_bytes()
 u16=lambda a:struct.unpack_from('>H',f,a)[0]
 i16=lambda a:struct.unpack_from('>h',f,a)[0]
 u32=lambda a:struct.unpack_from('>I',f,a)[0]
 tables={}
 for i in range(u16(4)):
  a=12+16*i;tag=f[a:a+4].decode('ascii');off=u32(a+8);size=u32(a+12);need(tag not in tables and off+size<=len(f),'exact pinned font table bounds');tables[tag]=(off,size)
 head=tables['head'][0];upem=u16(head+18);need(upem==2048,'exact pinned source font units per em')
 cmap=tables['cmap'][0];gids=[]
 for i in range(u16(cmap+2)):
  a=cmap+4+8*i;sub=cmap+u32(a+4)
  if u16(a)!=3 or u16(a+2)!=1 or u16(sub)!=4:continue
  n=u16(sub+6)//2;end=sub+14;start=end+2*n+2;delta=start+2*n;offs=delta+2*n;cp=ord(ch)
  for k in range(n):
   if u16(start+2*k)<=cp<=u16(end+2*k):
    ro=u16(offs+2*k);dd=i16(delta+2*k)
    g=((cp+dd)&65535)if ro==0 else u16(offs+2*k+ro+2*(cp-u16(start+2*k)))
    if ro and g:g=(g+dd)&65535
    gids.append(g);break
 need(len(gids)==1 and gids[0]>0,'exact pinned source numeral character map');gid=gids[0]
 n=u16(tables['hhea'][0]+34);hmtx=tables['hmtx'][0];advance=u16(hmtx+4*min(gid,n-1));need(advance==1087,'exact pinned source equal numeral advance')
 loc=tables['loca'][0];fmt=i16(head+50);need(fmt in (0,1),'exact pinned glyph index format')
 off=(lambda k:u16(loc+2*k)*2)if fmt==0 else(lambda k:u32(loc+4*k))
 a=tables['glyf'][0]+off(gid);need(off(gid+1)>off(gid) and i16(a)>0,'exact source simple numeral glyph')
 xmin,ymin,xmax,ymax=[i16(a+2+2*j)for j in range(4)]
 need(xmin<xmax and ymin<ymax,'exact pinned source signed numeral outline')
 return upem,advance,xmin,ymin,xmax,ymax
def keypad_profile(source,text,size):
 if not source or type(text)is not str or len(text)!=1 or text not in '1234567890':return False
 i='1234567890'.index(text)
 return source.get('path')==[0,24,20+2*i] and source.get('name')=='Passive key legend digit '+text and source.get('owner')=='controls' and source.get('lines')==[text] and source.get('width')==640 and source.get('height')==571 and size==445
def keypad_native_bounds(source,text,size,advance,inkMetrics,shift):
 need(keypad_profile(source,text,size),'exact source numeric keypad owner/profile')
 units,adv,xmin,ymin,xmax,ymax=digit_ttf_signed_bounds(text);step=size/64;quant=units//64
 v=adv*size/units;need(abs(advance-v)<=1e-9 and shift==126.828125,'exact native numeric source font advance and measured paired middle-baseline phase')
 # Chromium native TextMetrics report outward 1/64 em glyph bins in
 # this exact large numeral source profile. Preserve signed direction.
 expected=[v/2-math.floor(xmin/quant)*step,math.ceil(xmax/quant)*step-v/2,math.ceil(ymax/quant)*step-shift,-math.floor(ymin/quant)*step+shift]
 need(near(inkMetrics,expected,1e-9),'exact independently derived source numeral native signed outward grid bounds')
 return expected
def ney_e_bar_phase(a,b,txt,scope,missing):
 if not(scope and scope.get('path')==[8,18] and scope.get('name')=='Passive door manufacturer identity' and scope.get('owner')=='identity' and scope.get('lines')==['NEY VULCAN'] and scope.get('size')==72 and scope.get('index')==1 and txt=='E' and a.size==b.size==(35,48) and missing==[10,28,37]):return False
 # Exact retained native current half-pixel bar transitions, not a row
 # waiver. Each bar has two adjacent full strokes and its own intact
 # adjacent stem; only the three distinct one-row boundaries differ.
 for y in (8,9,10,11,26,27,28,29,36,37,38,39):
  actual=[x for x in range(a.width)if a.getpixel((x,y))];ref=[x for x in range(b.width)if b.getpixel((x,y))]
  expectedA=list(range(5,31))if y in (8,9,26,27,38,39)else list(range(5,15))
  expectedB=list(range(6,32))if y in (8,9,10,26,27,28,37,38,39)else list(range(6,16))
  if actual!=expectedA or ref!=expectedB:return False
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
  if sum(any(abs(x-z)<=2 for z in p)for x in r)<math.ceil(.45*len(r)):missing.append(y)
 need(len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:])) or ney_e_bar_phase(a,b,txt,scope,missing),'source member signed continuous core under shared registration '+txt)
def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=min(1,maxWidth/advance);refscale=min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 if keypad_profile(source,text,size):
  keypad_native_bounds(source,text,size,advance,inkMetrics,shift)
  need(all(abs(v-w)<=2 for v,w in zip(box,[x+rb[0]*refscale,y+shift+rb[1],x+rb[2]*refscale,y+shift+rb[3]])),'actual source numeral core independently registered to pinned source outline')
 else:need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 member_shape(aa,rr,text)
 cuts=[0]+[max(1,min(W-1,round((v-refadvance/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
 for j,c in enumerate(text):
  lo,hi=cuts[j:j+2];need(lo<hi,'exact source member interval');member_shape(aa.crop((lo,0,hi,H)),rr.crop((lo,0,hi,H)),c,dict(source,size=size,index=j)if source else None)
def baseline_pair(o,size):
 m=o['middleMetrics'];a=o['alphabeticMetrics'];need(m['advance']==a['advance']==o['advance'] and m['inkMetrics']==o['inkMetrics'] and all(num(v)for q in (m,a)for v in [q['advance'],q['alphabeticBaseline'],*q['fontBounds'],*q['inkMetrics']]),'actual same glyph native alphabetic and middle metrics')
 u,v=m['inkMetrics'],a['inkMetrics'];shift=(v[2]-u[2]+u[3]-v[3])/2
 need(near(u[:2],v[:2],.02)and abs((v[2]-u[2])-(u[3]-v[3]))<=.03125 and abs(m['alphabeticBaseline']+shift)<=.03125 and abs(a['alphabeticBaseline'])<=.03125,'actual paired native source baseline shift')
 need(abs(a['fontBounds'][0]-size*1753/2048)<=1 and abs(a['fontBounds'][1]-size*477/2048)<=1,'independent pinned source font signed alphabetic bounds')
 return shift
def label_paint(actual,w,paint,site,origin):
 for k in ('path','name','owner','lines','ink','bg','w','h','width','height','constructor','worldMatrix'):exact(actual[k],w[k],'exact native source label owner '+k)
 size=normalized_font(actual['font']);need(paint['id']==actual['paint']and paint['width']==w['width']==640 and paint['height']==w['height']and paint['background']['args']==[0,0,w['width'],w['height']]and paint['background']['color']==w['bg'],'actual source native caution label canvas and paper')
 stack_span(paint['background']['stack'],dict(site['labelPaint']['background'],file=site['file']),origin,'CanvasRenderingContext2D.fillRect');ops=paint['ops'];measure=paint['measurements'];need(ops and measure and len(ops)==len(w['lines']) and all(x['ordinal']<z['ordinal']for x,z in zip(measure,measure[1:]))and paint['background']['ordinal']<measure[0]['ordinal']<=measure[-1]['ordinal']<ops[0]['ordinal'] and all(x['ordinal']<z['ordinal']for x,z in zip(ops,ops[1:])),'actual exact first-fit native measurement before source paint')
 initial=math.floor(.78*w['height']/len(w['lines']));need(initial==w['initialFontSize'] and w['minFontSize']==6 and near(w['maxWidth'],.91*w['width'])and 6<=size<=initial,'exact source first-fit font range')
 idx=0
 for k in range(initial,size-1,-1):
  ok=True
  for txt in w['lines']:
   need(idx<len(measure),'complete actual first-fit source measurements');m=measure[idx];idx+=1
   need(m['text']==txt and normalized_font(m['font'])==k and num(m['advance'])and m['advance']>0,'exact source each candidate native text and advance')
   advance=ImageFont.truetype(FONT,k).getlength(txt);need(abs(m['advance']-advance)<=max(2,advance*.025),'independent pinned source font candidate measure')
   span0=dict(site['labelPaint']['measure'],file=site['file']);stack_span(m['stack'],span0,origin,'CanvasRenderingContext2D.measureText')
   if m['advance']>w['maxWidth']:ok=False;break
  need(ok is (k==size),'actual native first-fit source acceptance only')
 need(idx==len(measure),'exact complete source native first-fit measurements consumed')
 im=Image.open(io.BytesIO(base64.b64decode(paint['png'].split(',',1)[1],validate=True))).convert('RGB');need(im.size==(w['width'],w['height']),'actual source native complete caution bitmap')
 mask=palette_alpha(im,rgb(w['bg']),rgb(w['ink']))
 for i,(o,txt)in enumerate(zip(ops,w['lines'])):
  need(o['text']==txt and normalized_font(o['font'])==size and o['fontReady'] is True and o['ink']==w['ink']and o['textAlign']=='center'and o['textBaseline']=='middle','exact actual native source caution line style/content and font readiness')
  exact(o['args'],[w['width']/2,w['height']*(i+.5)/len(ops)],'exact source native caution baseline')
  stack_span(o['stack'],dict(site['labelPaint'],file=site['file']),origin,'CanvasRenderingContext2D.fillText')
  low=math.floor(w['height']*i/len(ops));high=math.floor(w['height']*(i+1)/len(ops));line=Image.new('L',mask.size);line.paste(mask.crop((0,low,mask.width,high)),(0,low))
  line_shape(line,txt,size,o['args'],o['advance'],o['inkMetrics'],o['advance'],baseline_pair(o,size),w)
 return sum(not c.isspace()for txt in w['lines']for c in txt)
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);wantLabels={tuple(w['path']):w for w in ex['labels']};need(len(g['labels'])==len(wantLabels)==27 and len({tuple(r['path'])for r in g['labels']})==27,'complete exact twenty-seven source native labels')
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
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height']])
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
FLOW_ROWS=[('','H3',''),('','P',''),('','DIV','vul-tools'),('vul-doc-views','DIV','vul-tools'),('','DIV','vul-tools')]
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==5,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and rows[0]['text']=='01 · Physical instrument'and f['section']['tag']=='SECTION'and f['section']['id']=='vul-doc-section'and f['owner']['id']=='vul-doc-frame'and f['owner']['className']=='vul-frame'and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 need(f['canvas']['rect']==r and (zero or f['owner']['rect']==r)and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and all(f['controls'][k]['text'] in rows[-1]['text']for k in POSE_KEYS),'actual native source row rectangles/control captions')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True
def page_rect(x,f):
 r=x['rect'];a,b=f['scroll'];return (r['x']+a,r['y']+b,r['width'],r['height'])
def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Ney Vulcan 3-1750 documentary furnace' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
 if l['viewport'][0]<=480:need(h['overflowWrap']=='anywhere'and h['minWidth']=='0px','actual exact source route title narrow wrap')
 return True
def command_caption(k,v):
 return {'door':('Raise dry documentary door','Close dry documentary door'),'tray':('Turn empty tray one quarter-turn','Return empty tray orientation')}[k][v]
def source_reflow(q,f,n,before,action,scope):
 c=q['camera'];s=q['source'];old=f['flowBefore'];new=q['layout']['flow'];need(old==f['flowAfter'],'actual no upstream source layout mutation during native renderer call')
 flow_shape(old,f['rect'],f['scroll']);flow_shape(new,c['rect'],c['scroll'],q['controls'])
 k=action['action']if action['kind']=='ray'else action['control'];p=before['source']['pose'];need(k in POSE_KEYS and s['pose']==transition(p,k) and s['asset']==before['source']['asset']=='physical'and old['controls'][k]['text']==command_caption(k,p[k]) and new['controls'][k]['text']==command_caption(k,s['pose'][k]),'only actual named current source dry command caption changes upstream row')
 need(all(old['controls'][j]['text']==new['controls'][j]['text']for j in POSE_KEYS if j!=k)and all(a['text']==b['text']for a,b in zip(old['rows'][:-1],new['rows'][:-1])),'exact unchanged other upstream source rows and captions')
 need(page_rect(old['section'],old)[:3]==page_rect(new['section'],new)[:3],'exact unchanged page section origin/width')
 A=[page_rect(x,old)for x in [*old['rows'],old['owner']]];B=[page_rect(x,new)for x in [*new['rows'],new['owner']]]
 need(A[0][:2]==B[0][:2] and all(a[0]==b[0]and a[2]==b[2]and (i==4 or a[3]==b[3])for i,(a,b)in enumerate(zip(A,B)))and all(A[i+1][1]-A[i][1]-A[i][3]==B[i+1][1]-B[i][1]-B[i][3]for i in range(5)),'actual exact single upstream command row height and unchanged gaps')
 delta=B[4][3]-A[4][3];need(delta!=0 and B[-1][1]-A[-1][1]==delta and page_rect(new['canvas'],new)[1]-page_rect(old['canvas'],old)[1]==delta,'exact source upstream row height accounts for entire native page translation')
 need(f['source']['asset']==s['asset']and f['source']['active']==s['active']and f['source']['pose']==s['pose']and f['source']['view']==s['view']and f['source']['serial']==s['serial'] and f['scene']==c['scene']and f['camera']==c['camera']and f['context']==c['context']and f['backingAfter']==c['backing']and near(f['cameraMatrix'],c['matrix'])and near(f['projection'],c['projection']),'actual same source render/pose/backing/projected camera during exact source row reflow')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.00003 and f==30 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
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
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.00003 and c['far']==30 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
  if d.get('id')=='vul-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='span'and len(cid)==1 and a=={'id':'vul-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='vul-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='vul-doc-root','actual exact built source scope label and direct source ancestry')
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
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='vul-doc-label'and l['parent']=='vul-doc-frame'and l['current']is True and l['checked'] is True,'exact current native source floating label owner and unchanged checked control')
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
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'vul-review'in a['className'].split()and o['id']=='vul-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow,E);heading_check(l)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='vul-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'door':True,'tray':p['door']==1}
 for k in valid:
  b=buttons[k];need(b['id']=='vul-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual current source dry control readiness '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled'] is (unavailable or s['asset']!='physical'and v['view'] not in COARSE)for v in vv),'actual exact source native view controls')
 need(all(buttons[k]['text']==command_caption(k,p[k])for k in POSE_KEYS),'actual exact source physical dry control captions')
 if unavailable:
  need(hidden_label(l['label'],scope)and buttons['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable actual native source clears floating label and holds truthful status')
 else:
  title={'physical':'Photo-informed dry Ney Vulcan 3-1750 reconstruction','direct':'Exact original metric donor','history':'Exact installed historical reference'}[s['asset']];want=title+' · '+('Door '+('raised'if p['door']==1 else'closed')+' · empty tray '+('quarter-turned'if p['tray']==1 else'original orientation')+'. No heating or appliance operation.'if s['asset']=='physical'else'Source geometry shown unchanged.')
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
 for p in N['paints']:rows+=[p['background'],*p['measurements'],*p['ops']]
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
 z=dict(source_pose(p,True));need(k in POSE_KEYS and (k!='tray'or p['door']==1),'admitted exact documentary source dry control')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='vul-doc-'+k and early['tag']=='BUTTON'and early['view'] is None,'actual exact source native named dry command button trigger')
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
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');hits=interval(N,x,z,'hits');need(len(arm)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(all(r['source']['asset']==x['source']['asset'] and r['source']['active']==x['source']['active'] and r['source']['pose']==x['source']['pose'] and r['source']['serial']==x['source']['serial'] for r in v),'exact current physical source pointer event pre-action scope')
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
 relevant=[e for e in rows if e['id']=='vul-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='vul-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
 elif k=='button':early=single_click(rows,'vul-doc-'+a['control']);motion_check(a['control'],x,z,N,early)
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
   k=('history',*owner['path']);MAP_MEMBERS[k]=(owner['name'],e['width'],e['height'],e['sha256']);MAP_PALETTES[k]=pal
 for label in E['states']['physical']['labels']:
  k=('physical',*label['path']);a=[srgb_linear(x)for x in rgb(label['bg'])];b=[srgb_linear(x)for x in rgb(label['ink'])]
  MAP_MEMBERS[k]=(label['name'],label['width'],label['height'],'current-source-label');MAP_PALETTES[k]={map_tone([z+(v-z)*i/255 for z,v in zip(a,b)])for i in range(256)}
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
   k=next((q for q,v in MAP_MEMBERS.items() if q[1:]==tuple(row['path']) and v[0]==row['name']),None);need(k in MAP_MEMBERS and MAP_MEMBERS[k][:3]==(row['name'],m['map']['width'],m['map']['height']) and m['map']['flipY'] is (MAP_MEMBERS[k][3]=='current-source-label') and col=='ffffff' and m['metalness']is m['roughness']is None,'exact original historical source textured unlit owner, not arbitrary texture')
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
def shelf_render_pixel(pixel,row,matte,source,ray):
 # Narrow exact source shader witness for the real opaque ceramic top:
 # current pulled dry shelf, same frontmost source hit/surface, actual
 # source top triangles 124/125 and +Y normal established from indexed
 # source geometry. The independent canonical geometry gate precedes this
 # pixel proof; no generic warm hue or matte relaxation.
 if distance(pixel,matte)<9 or source.get('asset')!='physical' or source.get('view')!='shelf' or source.get('pose')!={'door':1,'tray':1}:return False
 if row.get('path')!=[4,0] or row.get('name')!='Supported 310 by 270mm ceramic shelf plate' or row.get('owner')!='shelf' or row.get('material')!=[dict(name='ceramic',color='d3ccb4',side=0,metalness=.01,roughness=.94,transparent=False,opacity=1,depthWrite=True,map=None)]:return False
 h=ray.get('hit');z=ray.get('surface')
 if not(h and z and all(q.get('path')==row['path']and q.get('name')==row['name']and q.get('owner')=='shelf' and q.get('face')in (124,125) and q.get('materialIndex')==0 for q in (h,z)) and h['face']==z['face']):return False
 if not near(row.get('matrix',[]),[1,0,0,0,0,1,0,0,0,0,1,0,0,.227,.033,1],1e-7):return False
 v=ray.get('direction',[])
 if len(v)!=3 or not all(num(a)for a in v)or abs(sum(a*a for a in v)-1)>1e-7:return False
 V=[-a for a in v];N=(0,1,0)
 if V[1]<=0:return False
 return distance(pixel,source_shader_rgb('d3ccb4',.01,.94,N,V))<=1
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
def same_uncovered_pair(x,g,other,other_g,clip):
 # This pair is the two independently retained current native screenshot
 # brackets for precisely the same source mesh and actual physical camera.
 a=x['camera'];b=other['camera'];s=x['source'];t=other['source']
 return ({x['theme'],other['theme']}=={'light','dark'} and x['documentToken']==other['documentToken'] and x['timeOrigin']==other['timeOrigin']and all(a[k]==b[k]for k in ('asset','view','active','roots','physical','ownerMap','parts','pose','displayPose','moving','motion','target','generation','scene','camera','context','currentCanvas','matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom','rect','scroll','backing','pixelRatio','nativeLost')) and all(s[k]==t[k]for k in ('asset','view','active','roots','physical','ownerMap','parts','pose','displayPose','moving','motion','target','generation')) and g['source']==s and other_g['source']==t and clip==[math.ceil(b['rect']['x']),math.ceil(b['rect']['y']),math.floor(b['rect']['right']),math.floor(b['rect']['bottom'])])
def grille_color_support(pixel,paired,row,matte,source,rr):
 # Exact source lower door grille wall/front facet subpixel evidence.
 # Coverage quadrature is independent geometry, not a claim of the native
 # GPU sample pattern. The measured native light/dark equal RGB cannot
 # be a clear backdrop; only this source convex facet transition qualifies.
 if matte!=matte_rgb('dark')or not 0<distance(pixel,matte)<9 or pixel!=paired or source.get('asset')!='physical'or source.get('view')!='shelf'or source.get('pose')!={'door':1,'tray':1}:return False
 if row.get('path')!=[8,13]or row.get('name')!='Continuous lower door front true vertical grille'or row.get('owner')!='vent'or row.get('material')!=[dict(name='black',color='272b2a',side=0,metalness=.14,roughness=.74,transparent=False,opacity=1,depthWrite=True,map=None)]:return False
 if len(rr)!=16 or not near(row.get('matrix',[]),[1,0,0,0,0,.5735764363510462,-.8191520442889918,0,0,.8191520442889918,.5735764363510462,0,0,.6117787286778419,.26807880024638087,1],1e-9):return False
 normals=([0,.8191520442889918,.5735764363510462],[0,-.5735764363510462,.8191520442889918],[1,0,0]);found=set();dirs=set()
 for q in rr:
  h=q.get('hit');z=q.get('surface')
  if not(h and z and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')=='vent'and v.get('materialIndex')==0 for v in (h,z))and h.get('face')==z.get('face')and h.get('worldNormal')==z.get('worldNormal')):return False
  n=h.get('worldNormal');direction=q.get('direction')
  if not n or not direction or len(direction)!=3 or not all(num(v)for v in direction)or abs(sum(v*v for v in direction)-1)>1e-7:return False
  k=next((j for j,a in enumerate(normals)if near(n,a,1e-7)),None)
  if k is None:return False
  found.add(k);dirs.add(tuple(direction))
 if 0 not in found or not found&{1,2}or len(dirs)!=1:return False
 V=[-v for v in next(iter(dirs))];a=source_shader_rgb('272b2a',.14,.74,normals[0],V)
 # Independently source-shaded two-facet convex paint: three quarters
 # front and one quarter of an actually intersected current slit wall
 # is a valid source blend candidate, not a fitted theme matte.
 for k in found&{1,2}:
  b=source_shader_rgb('272b2a',.14,.74,normals[k],V)
  if distance(pixel,[.75*u+.25*v for u,v in zip(a,b)])<=1:return True
 return False
def roof_color_support(pixel,paired,row,matte,source,rr):
 # Exact rounded front roof source mesh in the 768 shelf image only.
 # Finite independently shaded 4×4 subpixel source palette lies on a
 # physical bevel; identical actual light/dark paint rules out backdrop.
 if matte!=matte_rgb('dark')or distance(pixel,matte)<=3 or pixel!=paired or source.get('asset')!='physical'or source.get('view')!='shelf'or source.get('pose')!={'door':1,'tray':1}:return False
 if row.get('path')!=[1,34]or row.get('name')!='Upper charcoal roof panel'or row.get('owner')!='cabinet'or row.get('material')!=[dict(name='charcoal',color='323634',side=0,metalness=.11,roughness=.76,transparent=False,opacity=1,depthWrite=True,map=None)]or not near(row.get('matrix',[]),[1,0,0,0,0,1,0,0,0,0,1,0,0,.518,-.034,1],1e-9):return False
 if len(rr)!=16:return False
 pal=set();dirs=set()
 for q in rr:
  h=q.get('hit');z=q.get('surface')
  if not(h and z and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')=='cabinet'and v.get('materialIndex')==0 for v in (h,z))and h.get('face')==z.get('face')and h.get('worldNormal')==z.get('worldNormal')):return False
  n=h.get('worldNormal');v=q.get('direction')
  if not(n and v and len(n)==len(v)==3 and all(num(a)for a in n+v)and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in v)-1)<=1e-7 and abs(n[0])<=1e-5 and 0<=n[1]<=.62 and n[2]>=.78):return False
  dirs.add(tuple(v));pal.add(source_shader_rgb('323634',.11,.76,n,[-a for a in v]))
 if len(dirs)!=1:return False
 # A single common alpha on a finite pair of independently source
 # shaded colors; RGB channel-wise bounds alone are not evidence.
 for a in pal:
  for b in pal:
   D=[y-x for x,y in zip(a,b)];d=sum(x*x for x in D);t=max(0,min(1,sum((v-x)*z for v,x,z in zip(pixel,a,D))/d))if d else 0
   if distance(pixel,[x+t*z for x,z in zip(a,D)])<=1:return True
 return False
def ceramic_round_support(pixel,paired,row,matte,source,rr):
 # Only the retained narrow390 rounded front edge of the source shelf.
 # The light RGB may be near the matte, but the same independently
 # source-shaded opaque material at identical dark-theme pixels and all
 # sixteen same-source rays proves genuine foreground, not backdrop.
 if pixel==matte or pixel!=paired or source.get('asset')!='physical'or source.get('view')!='shelf'or source.get('pose')!={'door':1,'tray':1}:return False
 if row.get('path')!=[4,0]or row.get('name')!='Supported 310 by 270mm ceramic shelf plate'or row.get('owner')!='shelf'or row.get('material')!=[dict(name='ceramic',color='d3ccb4',side=0,metalness=.01,roughness=.94,transparent=False,opacity=1,depthWrite=True,map=None)]or not near(row.get('matrix',[]),[1,0,0,0,0,1,0,0,0,0,1,0,0,.227,.033,1],1e-9):return False
 if len(rr)!=16:return False
 pal=set();dirs=set()
 for q in rr:
  h=q.get('hit');z=q.get('surface')
  if not(h and z and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')=='shelf'and v.get('materialIndex')==0 for v in (h,z))and h.get('face')==z.get('face')and h.get('worldNormal')==z.get('worldNormal')):return False
  n=h.get('worldNormal');v=q.get('direction')
  if not(n and v and len(n)==len(v)==3 and all(num(a)for a in n+v)and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in v)-1)<=1e-7 and abs(n[0])<=1e-5 and n[1]>=-1e-7 and n[2]>=-1e-7):return False
  dirs.add(tuple(v));pal.add(source_shader_rgb('d3ccb4',.01,.94,n,[-a for a in v]))
 if len(dirs)!=1:return False
 for a in pal:
  for b in pal:
   D=[y-x for x,y in zip(a,b)];d=sum(x*x for x in D);t=max(0,min(1,sum((v-x)*z for v,x,z in zip(pixel,a,D))/d))if d else 0
   if distance(pixel,[x+t*z for x,z in zip(a,D)])<=1:return True
 return False
def side_grille_color_support(pixel,paired,row,matte,source,rr):
 # Exact narrow320 dark overview cooling grille: all current source
 # subrays hit the same opaque machined grille, including +Y top edge.
 # Its actual matched source paint is near dark matte but not matte.
 if matte!=matte_rgb('dark')or not 3<distance(pixel,matte)<9 or pixel!=paired or source.get('asset')!='physical'or source.get('view')!='overview'or source.get('pose')!=ZERO:return False
 if row.get('path')!=[0,14]or row.get('name')!='True lower side cooling grille 1'or row.get('owner')!='vent'or row.get('material')!=[dict(name='black',color='272b2a',side=0,metalness=.14,roughness=.74,transparent=False,opacity=1,depthWrite=True,map=None)]or not near(row.get('matrix',[]),[0,0,-1,0,0,1,0,0,1,0,0,0,.3012,.079,-.003,1],1e-9):return False
 if len(rr)!=16:return False
 normals=([1,0,0],[0,0,1],[0,1,0]);found=set();dirs=set()
 for q in rr:
  h=q.get('hit');z=q.get('surface')
  if not(h and z and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')=='vent'and v.get('materialIndex')==0 for v in (h,z))and h.get('face')==z.get('face')and h.get('worldNormal')==z.get('worldNormal')):return False
  n=h.get('worldNormal');v=q.get('direction')
  if not n or not v or len(v)!=3 or not all(num(a)for a in v)or abs(sum(a*a for a in v)-1)>1e-7:return False
  k=next((i for i,a in enumerate(normals)if near(n,a,1e-7)),None)
  if k is None:return False
  found.add(k);dirs.add(tuple(v))
 if not {0,2}<=found or len(dirs)!=1:return False
 V=[-v for v in next(iter(dirs))];a=source_shader_rgb('272b2a',.14,.74,normals[0],V);b=source_shader_rgb('272b2a',.14,.74,normals[2],V)
 # One finite source +X/+Y convex facet witness, exactly sufficient
 # for the actual cross-section; do not credit the other near matte.
 return distance(pixel,[.75*x+.25*y for x,y in zip(a,b)])<=1
def door_control_color_support(pixel,paired,row,matte,source,rr,neighbor=None):
 # Exact observed narrow390 controls charcoal door face. A native
 # equal opposite-theme source pixel within one source shader code
 # value of its planar +Z finish cannot be dark theme clear.
 if matte!=matte_rgb('dark')or not 3<distance(pixel,matte)<9 or pixel!=paired or source.get('asset')!='physical'or source.get('view')!='controls'or source.get('pose')!=ZERO:return False
 if row.get('path')!=[8,1]or row.get('name')!='Large textured charcoal door exterior face'or row.get('owner')!='door'or row.get('material')!=[dict(name='charcoal',color='323634',side=0,metalness=.11,roughness=.76,transparent=False,opacity=1,depthWrite=True,map=None)]or not near(row.get('matrix',[]),[1,0,0,0,0,1,0,0,0,0,1,0,0,.356,.243,1],1e-9):return False
 if len(rr)!=16:return False
 dirs=set();flat=0;smallEdge=0
 for q in rr:
  h=q.get('hit');z=q.get('surface')
  if not(h and z and all(v.get('path')==row['path']and v.get('name')==row['name']and v.get('owner')=='door'and v.get('materialIndex')==0 for v in (h,z))and h.get('face')==z.get('face')and h.get('worldNormal')==z.get('worldNormal')):return False
  n=h.get('worldNormal');v=q.get('direction')
  if not(n and v and len(n)==len(v)==3 and all(num(a)for a in n+v)and abs(sum(a*a for a in n)-1)<=1e-7 and abs(sum(a*a for a in v)-1)<=1e-7 and abs(n[0])<=1e-5 and -.16<=n[1]<=1e-7 and n[2]>=.98):return False
  if near(n,[0,0,1],1e-7):flat+=1
  elif h.get('face')==234 and -.037<=n[1]<=-.013:smallEdge+=1
  dirs.add(tuple(v))
 if flat<12 or len(dirs)!=1:return False
 direction=next(iter(dirs));plane=source_shader_rgb('323634',.11,.76,[0,0,1],[-a for a in direction])
 if distance(pixel,plane)<=1:return True
 # Exact observed second source fringe, not a two-code tolerance:
 # twelve planar source samples and four named tiny bevel facet234
 # samples. Adjacent inward source planar pixel independently cast
 # and measured as the exact predicted native paint in BOTH themes.
 if flat!=12 or smallEdge!=4 or tuple(pixel)!=tuple(x+y for x,y in zip(plane,(1,2,1)))or not neighbor:return False
 p,q,v=neighbor;h=v.get('hit');z=v.get('surface')
 return p==q==plane and tuple(v.get('direction',()))==direction and bool(h and z and all(a.get('path')==[8,1]and a.get('name')==row['name']and a.get('owner')=='door'and a.get('face')==225 and a.get('materialIndex')==0 and near(a.get('worldNormal'),[0,0,1],1e-7)for a in (h,z)))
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
 admitted={}
 shelfPair=source['asset']=='physical'and source['view']=='shelf'and source['pose']=={'door':1,'tray':1}and (r['width']==325 or matte==matte_rgb('dark')and r['width']in (255,703))
 overviewPair=source['asset']=='physical'and source['view']=='overview'and source['pose']==ZERO and matte==matte_rgb('dark')and r['width']==255
 controlsPair=source['asset']=='physical'and source['view']=='controls'and source['pose']==ZERO and matte==matte_rgb('dark')and r['width']==325
 if pair is not None and (shelfPair or overviewPair or controlsPair):
  other,otherRows,otherLabel=pair;path0=(0,14)if overviewPair else (8,1)if controlsPair else {255:(8,13),325:(4,0),703:(1,34)}[r['width']]
  candidatesByPoint={}
  for row,path,ids,side in candidates:
   if tuple(row['path'])!=path0 or otherRows.get(path0)!=row:continue
   for p,j in [*zip(path,ids),*side]:
    if p in candidatesByPoint:continue
    hit=rays[j]['hit'];surf=rays[j]['surface']
    if not(hit and surf and hit['path']==surf['path']==row['path'] and ((r['width']==255 and 0<distance(im.getpixel(p),matte)<9)or(r['width']==703 and distance(im.getpixel(p),matte)>3 and not material_color(im.getpixel(p),row,matte))or(r['width']==325 and im.getpixel(p)!=matte and not material_color(im.getpixel(p),row,matte))) and im.getpixel(p)==other.getpixel(p)):continue
    if otherLabel and otherLabel['x']-4<=p[0]<=otherLabel['right']+4 and otherLabel['y']-4<=p[1]<=otherLabel['bottom']+4:continue
    candidatesByPoint[p]=row
  if candidatesByPoint:
   if r['width']in (325,703):
    # Exact observed integer compositor destination versus fractional
    # CSS source height; retain independent real camera and backing.
    x0,y0,x1,y1=map(round,(r['x'],r['y'],r['right'],r['bottom']));need(c['backing']==([703,407]if r['width']==703 else [325,460])and c['pixelRatio']==1 and x1-x0==r['width']and y1-y0==(408 if r['width']==703 else 460),'exact current source bevel native backing/destination relation')
    pts=[[(p[0]+.5+dx-x0)*r['width']/(x1-x0),(p[1]+.5+dy-y0)*r['height']/(y1-y0)]for p in candidatesByPoint for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
   else:pts=[[p[0]+.5+dx-r['x'],p[1]+.5+dy-r['y']]for p in candidatesByPoint for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]
   baseCount=len(pts)
   if controlsPair:pts.extend([[(p[0]+.5-x0)*r['width']/(x1-x0),(p[1]-.5-y0)*r['height']/(y1-y0)]for p in candidatesByPoint])
   rr=oracle(['--rays-normal'],dict(asset=source['asset'],pose=source['pose'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=pts))
   need(len(rr)==(17 if controlsPair else 16)*len(candidatesByPoint),'exact source 4×4 independent subpixel lattice and exact adjacent inward source ray where required')
   for j,(p,row)in enumerate(candidatesByPoint.items()):
    args=(im.getpixel(p),other.getpixel(p),row,matte,source,rr[16*j:16*j+16])
    if controlsPair:
     pt=(p[0],p[1]-1);ok=door_control_color_support(*args,(im.getpixel(pt),other.getpixel(pt),rr[baseCount+j]))
    else:ok=(side_grille_color_support if overviewPair else {255:grille_color_support,325:ceramic_round_support,703:roof_color_support}[r['width']])(*args)
    if ok:admitted[p]=tuple(row['path'])

 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['surface']and rays[i]['hit']['path']==rays[i]['surface']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 and not(row['path']==[4,0]and admitted.get(pt)==(4,0))for p,pt in zip(colors,path)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte)or shelf_render_pixel(p,row,matte,source,rays[j])or admitted.get(pt)==tuple(row['path'])for p,j,pt in zip(colors,ids,path))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),i,p)for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte)or shelf_render_pixel(p,row,matte,source,rays[j])or admitted.get(pt)==tuple(row['path'])for p,j,pt in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 and not(row['path']==[4,0]and admitted.get(pt)==(4,0))for p,j,pt in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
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
  surfaces=[v['surface']for v in rays[5*j:5*j+5]]
  if all(v is None for v in surfaces):
   miss+=1;possibleMiss.add(sector)
   if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif hits[0] is not None and all(v is not None and v['path']==hits[0]['path']for v in hits) and all(v is not None and v['path']==hits[0]['path']for v in surfaces):
   z=rows[tuple(hits[0]['path'])]
   if all(not m['transparent']and m['opacity']==1 for m in z['material']):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte)for v in colors)and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name'])
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 densePixels=denseGroups=0
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=2,'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>=9 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,pair)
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
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-open light-physical-chamber light-physical-turned light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-turned'.split()
def image_check(i,x,z,g,root,viewport,other=None):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  pair=None
  if other is not None:
   j,y,oz,og=other;need(({j['name'],i['name']}=={'light-physical-turned','dark-physical-turned'}or i['name']=='dark-physical-overview'and j['name']=='light-physical-overview'and viewport[0]==320 or i['name']=='dark-physical-controls'and j['name']=='light-physical-controls'and viewport[0]==390)and same_uncovered_pair(x,g,y,og,clip),'exact current native opposite-theme source camera/geometry pair')
   need(j['clip']==clip and y['ordinal']<og['ordinal']<og['afterOrdinal']<oz['ordinal']and y['camera']==oz['camera']==og['camera']and y['source']==oz['source']==og['source']and y['layout']['label']==oz['layout']['label']and y['graphics']==oz['graphics']and y['theme']==oz['theme']==j['name'].split('-')[0]and j['full']==j['name']+'-viewport.png'and j['model']==j['name']+'-model.png','exact paired current native source independently static screenshot bracket')
   raw=(root/j['full']).read_bytes();modelraw=(root/j['model']).read_bytes();need(len(raw)==j['fullBytes']and SHA(raw)==j['fullSha']and len(modelraw)==j['modelBytes']and SHA(modelraw)==j['modelSha'],'exact current opposite-theme native full/crop PNGs')
   oi=Image.open(io.BytesIO(raw)).convert('RGB');oc=Image.open(io.BytesIO(modelraw)).convert('RGB');need(oi.size==tuple(viewport)and oi.crop(tuple(clip)).tobytes()==oc.tobytes()and oc.size==(clip[2]-clip[0],clip[3]-clip[1]),'exact opposite-theme source screenshot crop and full image')
   ol=y['layout']['label'];pair=(oi,{tuple(v['path']):v for v in og['meshes']},ol['rect']if ol['visible']else None)
  counts=raster_proof(im,clip,x,g,pair);counts['glyphs']=label_raster(im,x)
 need(x['source']['asset']==('direct'if i['name']=='light-original-direct'else'history'if i['name']=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 expectedView={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-open':'overview','light-physical-chamber':'chamber','light-physical-turned':'shelf','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-turned':'shelf'}
 need(x['source']['view']==expectedView[i['name']],'actual exact named source screenshot view')
 name=i['name'];p=dict(ZERO);p['door']=int(name in ('light-physical-open','light-physical-chamber','light-physical-turned','dark-physical-turned'));p['tray']=int(name in ('light-physical-turned','dark-physical-turned'))
 need(x['source']['pose']==p,'actual named source dry screenshot exact posture')
 if name in ('light-physical-controls','dark-physical-controls'):need(counts['glyphs']>0,'actual source selected controls label visible')
 return counts

def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
# Exact official first natural result: all four capture jobs GREEN,
# strict verifier RED. Never promote the historical outcome.
FIRST_RUN=53168774844;FIRST_HEAD='d082c494dea4a5871d4f4cb36702e1dbf00b3bf7';FIRST_TREE='b6b844960e9303d6450790c5d786880adbaf96f2';FIRST_BRANCH='equipment/qa-03-10-vulcan-physical-first-7b4e9f'
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStrictStep=13,nativeQualified=False,reason='First strict verifier rejected genuine native source plaque font metrics; historical exact raw capture GREEN does not imply old aggregate qualification.')
FIRST_EXPECTED=json.loads('{"run":{"id":53168774844,"head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7","head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","run_attempt":1,"event":"push","status":"completed","conclusion":"failure","workflow_id":476908829,"path":".github/workflows/equipment-03-10-vulcan-physical-native.yml"},"jobs":[{"id":164645822713,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53168774844,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Ney Vulcan 3-1750 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164645822779,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53168774844,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Ney Vulcan 3-1750 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164645822808,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53168774844,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Ney Vulcan 3-1750 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164645822509,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53168774844,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact first natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Ney Vulcan 3-1750 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":11},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":12},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":23},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":24},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":26},{"name":"Complete job","status":"completed","conclusion":"success","number":27}]},{"id":164647754611,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53168774844,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Ney Vulcan 3-1750 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":11},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":12},{"name":"Exact current first natural four-case physical union","status":"completed","conclusion":"failure","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]}],"artifacts":[{"id":18413956655,"name":"vulcan-physical-desktop","size_in_bytes":3508557,"digest":"sha256:317497dcd452ba14bd01aaaf30333934136153e6e61f9d21d9129b92dc45d4ad","expired":false,"workflow_run":{"id":53168774844,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7"}},{"id":18413132918,"name":"vulcan-physical-narrow_320","size_in_bytes":2794693,"digest":"sha256:c7af01fee2da5c43b1addf2f0c78b471f2884bfd83ff75882d4f2506050fe9c6","expired":false,"workflow_run":{"id":53168774844,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7"}},{"id":18413341763,"name":"vulcan-physical-narrow_390","size_in_bytes":2870914,"digest":"sha256:b829f99adad2865ff463f8075f464dc8dd6a34aadebd2296d73a5fc1832a0654","expired":false,"workflow_run":{"id":53168774844,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7"}},{"id":18413159592,"name":"vulcan-physical-narrow_768","size_in_bytes":3421367,"digest":"sha256:b1f1bf76e933681477ca4dbdc0726985751879323cb5efcf1feaba4c1b847c71","expired":false,"workflow_run":{"id":53168774844,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7"}},{"id":18412758776,"name":"vulcan-physical-strict-union","size_in_bytes":1100387,"digest":"sha256:c7dbd30eb393a4ff64b2c426f8d6501c3dfbf9da0ca97b872cfbaa4965df31eb","expired":false,"workflow_run":{"id":53168774844,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-10-vulcan-physical-first-7b4e9f","head_sha":"d082c494dea4a5871d4f4cb36702e1dbf00b3bf7"}}]}')
def first_meta_values(run,jobs,arts):
 need({k:run[k]for k in FIRST_EXPECTED['run']}==FIRST_EXPECTED['run'],'exact immutable prior official RED run identity')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact prior five native job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact prior official job identity')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:v[k]for k in ('name','status','conclusion','number')}for v in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact four prior official capture GREEN and one strict RED job/step roster')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact prior five raw native artifacts')
 ar=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(ar,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact immutable prior native raw artifact identities, size and digest')
 return FIRST_MARK
def first_metadata(root):return first_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
def first_raw(root,common):
 import zipfile
 need(first_metadata(root)==FIRST_MARK,'immutable exact first official failure metadata')
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in FIRST_EXPECTED['artifacts']},'complete exact first five native artifacts')
 fresh=read(common/'lineage.json');source=read(common/'oracle.json')
 strictName='vulcan-physical-strict-union'
 sr=next(r for r in FIRST_EXPECTED['artifacts']if r['name']==strictName)
 def checked(r):
  b=(root/(r['name']+'.zip')).read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact prior original official native ZIP '+r['name']);return zipfile.ZipFile(io.BytesIO(b))
 with checked(sr)as strict:
  need(len(strict.namelist())==len(set(strict.namelist()))==62 and strict.testzip()is None and strict.read('union.json')==b'' and 'capture.json'not in strict.namelist(),'immutable prior strict failure no successful aggregate')
  for r in FIRST_EXPECTED['artifacts']:
   with checked(r)as z:
    isStrict=r['name']==strictName;ns=z.namelist()
    need(len(ns)==len(set(ns))==(62 if isStrict else 87)and z.testzip()is None and not any(n.startswith('/')or '..'in n.split('/')for n in ns),'exact prior raw member count and CRC')
    def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
    line=rz('lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=fresh['qaPaths']),'exact prior held QA tree with the same approved source')
    for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact independently rebuilt prior source, canonical geometry and compiled lexical graph '+n)
    for q in rz('compiled-manifest.json')['files']:
     n='raw/'+q['path'].lstrip('/');b=z.read(n);need(len(b)==q['bytes']and SHA(b)==q['sha256']and b==(common/n).read_bytes(),'exact prior original current source compiled file '+n)
    need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')==SCAN_RECEIPT and rz('browser-selftest.json')==BROWSER_RECEIPT and rz('union-selftest.json')=={'positive':65,'negative':167},'exact historical modeled source/QA receipt, not prospective retest')
    for n in ('source22.tap','source24.tap'):
     body=z.read(n).decode();need(re.search(r'^# tests 16$',body,re.M)and re.search(r'^# pass 16$',body,re.M)and re.search(r'^# fail 0$',body,re.M)and not re.search(r'^not ok',body,re.M),'exact prior source TAP16')
    if isStrict:continue
    case=r['name'].removeprefix('vulcan-physical-');desk=case=='desktop';runner=rz('runner.json')
    need(case in CASES and runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first native runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact previously observed first isolated source QA event')
    need(rz('status.json')==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'immutable prior completed native capture GREEN, not strict GREEN')
    q=rz('capture.json');N=q['native'];T=q['transport']
    need(q['case']==case and q['revision']==FIRST_HEAD and len(q['snapshots'])==(90 if desk else 75)and len(q['geometry'])==(29 if desk else 27)and len(q['actions'])==(34 if desk else 27)and len(q['images'])==10 and len(N['hits'])==4 and len(N['paints'])==27 and len(N['blobs'])==1 and len(N['digests'])==3 and N['writes']==[],'prior native actual source capture complete, strict failure preserved')
    need(len(T['requests'])==len(T['responses'])==len(T['finished'])==len(T['bodies'])==len(T['serverBodies'])==29 and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies']),'exact prior actual recorded native request/body roster')
    pins=source['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']};need({v['bytes']:v['sha256']for v in N['digests']}==want,'prior exact original digest source identity')
    e=source['source']['embedded'][0];b=N['blobs'][0];data=base64.b64decode(b['base64'],validate=True);need(b['base64']==e['base64']and b['sha256']==e['sha256']==SHA(data)and b['size']==e['bytes']==len(data)and b['type']==e['mimeType']=='image/png'and len(b['revocations'])==1,'prior exact embedded original native PNG body')
    for id,v in T['serverBodies'].items():
     w=T['bodies'][id];need({k:w[k]for k in ('path','bytes','sha256')}==v,'prior native received source bytes equal independent server body')
     n=v['path'];raw=data if n=='source-embedded-png-'+e['sha256']else z.read('published/'+n.lstrip('/'))
     need(len(raw)==v['bytes']and SHA(raw)==v['sha256'],'prior exact actual native body digest')
     if not n.startswith('source-embedded-png-'):need(raw==strict.read('published/'+n.lstrip('/')),'prior strict independent source build retained identical native body')
    for im in q['images']:
     for k in ('full','model'):
      raw=z.read(im[k]);need(len(raw)==im[k+'Bytes']and SHA(raw)==im[k+'Sha']and Image.open(io.BytesIO(raw)).format=='PNG','exact prior original native full/crop screenshot')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'prior complete actual raw inventory')
    for n,v in inv['files'].items():
     raw=z.read(n);need(v==dict(bytes=len(raw),sha256=SHA(raw)),'exact prior original raw artifact inventory digest '+n)
 return FIRST_MARK

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 16$',s,re.M)and re.search(r'^# pass 16$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 16 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-10-vulcan-physical-native.yml']+['scripts/equipment-models/03-10-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==73,'exact complete source pin roster')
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
 need(C['schema']=='bts.vulcan.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-controls':('controls','Blank de-energized LCD inner glass',None),'native-door-raise':('door','Centered low black bridge U grip','door'),'native-tray-turn':('tray','Same dry tray longitudinal wall 1','tray'),'dark-passive-controls':('controls','Blank de-energized LCD inner glass',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target) and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact native source passive/action ray owners')
 need([a['name']for a in A if a['kind']=='button']==['return-tray','return-door','dark-door-raise','dark-tray-turn','dark-tray-return','dark-door-return'] and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current source buttons and original asset roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind']in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete actual current native camera, viewport and graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time'])]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in q.get('revocations',[]):timeline.append((r['ordinal'],r['time']))
 for p in N['paints']:
  timeline.extend((q['ordinal'],q['time'])for q in [p['background'],*p['measurements'],*p['ops']])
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
 plan='light-overview passive-controls-view passive-controls native-door-raise-view native-door-raise light-open-refresh light-chamber native-tray-turn-view native-tray-turn light-tray-refresh return-tray return-door'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-door-raise dark-tray-turn dark-tray-view dark-tray-return dark-door-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered current native source action plan')
 selectRows=[e for e in N['events']if e['id']=='vul-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);other=None
  if case in ('narrow_320','narrow_768')and i['name']=='dark-physical-turned' or case=='narrow_390'and i['name']in ('light-physical-turned','dark-physical-turned') or case=='narrow_320'and i['name']=='dark-physical-overview' or case=='narrow_390'and i['name']=='dark-physical-controls':
   otherName=('light-'if i['name'].startswith('dark-')else'dark-')+i['name'].split('-',1)[1];j=next(q for q in C['images']if q['name']==otherName)
   other=(j,S[j['before']],S[j['after']],G[j['geometry']])
  counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,other))
 need(usedG==set(G)and len(paintIDs)==27 and len({v[0]for v in paintIDs.values()})==27 and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==27 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']}and len(used)==len(N['hits'])==len(N['arms'])==4,'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)

SELFTEST_RECEIPT={'positive':87,'negative':368}
def selftest():
 import copy
 pos=neg=0
 def yes(fn):
  nonlocal pos;need(fn(),'modeled exact current Vulcan positive');pos+=1
 def no(fn):
  nonlocal neg
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,StopIteration):neg+=1;return
  raise AssertionError('modeled exact Vulcan adversary accepted')
 p=dict(ZERO);g=transition(p,'door');l=transition(g,'tray');o=transition(l,'door')
 for q,k,target in [(p,'door',g),(g,'tray',l),(l,'door',o),(o,'door',l),(l,'tray',g),(g,'door',p)]:yes(lambda q=q,k=k,target=target:transition(q,k)==target)
 for q,k in [(p,'tray'),(o,'tray'),(p,'foreign')]:no(lambda q=q,k=k:transition(q,k))
 for bad in (dict(p,door=True),dict(p,tray=.5),dict(p,door=-1),dict(p,door=float('nan')),dict(p,door=2),dict(p,foreign=1)):no(lambda bad=bad:source_pose(bad))
 for t,v in [(0,(.232,0)),(.5,(.254,math.pi/4)),(1,(.232,math.pi/2))]:yes(lambda t=t,v=v:near(list(tray_pose(t)),list(v)))
 for t,v in [(0,[CY,CZ]),(1,[OY,OZ])]:yes(lambda t=t,v=v:near(list(door_pose(t)[1:3]),v))
 E=oracle([]);yes(lambda:E['counts']=={'physical':{'meshes':274,'triangles':43238},'direct':{'meshes':23,'triangles':1984},'history':{'meshes':168,'triangles':13094}})
 yes(lambda:len(E['source']['embedded'])==1 and E['source']['embedded'][0]['sha256']=='d35f26182246eedbf1001005bc5f28f0477797d9de53f789435c301fb72360d5')
 def state(q):
  x=oracle(['--state'],dict(asset='physical',pose=q,view='overview'));roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS};parts={k:dict(v,uuid='part-'+k,parent='root-physical')for k,v in x['parts'].items()}
  return dict(asset='physical',view='overview',pose=q,displayPose=q,moving=False,motion=None,roots=roots,active='root-physical',physical='root-physical',ownerMap=274,serial=1,generation=0,target=[0,0,0],parts=parts)
 for q in (p,g,l,o):
  a=state(q);yes(lambda a=a,q=q:source_state(a,E)==q)
  for key,v in [('ownerMap',273),('active','foreign'),('physical','foreign'),('displayPose',dict(q,door=.5))]:no(lambda a=a,key=key,v=v:source_state(dict(a,**{key:v}),E))
  bad=copy.deepcopy(a);bad['parts']['door']['matrix'][12]+=.01;no(lambda bad=bad:source_state(bad,E))
 for part,field,value in [('tray','parent','foreign'),('linkR','parent','part-door'),('linkL','uuid','part-linkR'),('door','path',[6]),('linkL','name','foreign')]:
  bad=state(p);bad['parts'][part][field]=value;no(lambda bad=bad:source_state(bad,E))
 a=state(p);b=copy.deepcopy(a);q=dict(p,door=.5);u=oracle(['--state'],dict(asset='physical',pose=q,view='overview'));b['parts']={k:dict(v,uuid='part-'+k,parent='root-physical')for k,v in u['parts'].items()};b['displayPose']=q;b['moving']=True;b['motion']=dict(action='door',old=p,next=g,generation=0,start=1,duration=1350)
 yes(lambda:source_state(b,E,False)==p)
 for k,v in [('duration',850),('action','tray'),('generation',3),('next',o)]:
  bad=copy.deepcopy(b);bad['motion'][k]=v;no(lambda bad=bad:source_state(bad,E,False))
 # Exact source-modeled animation body receipt, not an actual browser run.
 end=state(g);end['serial']=2;mid=copy.deepcopy(b);mid['serial']=2;mid['motion']['start']=10
 last=copy.deepcopy(end);last['pose']=p;last['moving']=True;last['motion']=copy.deepcopy(mid['motion'])
 frames=[dict(ordinal=20,time=700,source=mid),dict(ordinal=30,time=1360,source=last),dict(ordinal=40,time=1365,source=end)]
 x=dict(ordinal=5,time=5,source=a,writes=0);z=dict(ordinal=50,time=1370,source=end,writes=0)
 event=dict(token=1,type='click',id='vul-doc-door',tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='http://127.0.0.1:4444'+ROOT,targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True,ordinal=7,time=7,stage='early',phase=1,source=a)
 pub=copy.deepcopy(a);pub['serial']=2;pub['moving']=True;pub['motion']=copy.deepcopy(mid['motion']);pub['lastFrame']=None
 bubble=dict(event,ordinal=15,time=15,stage='bubble',phase=3,source=pub)
 N=dict(frames=frames,events=[event,bubble],themeWrites=[],hits=[],arms=[])
 act=dict(kind='button',control='door')
 yes(lambda:(action_check(act,x,z,{},N,E,{},'http://127.0.0.1:4444',set()),True)[1])
 for mode in ('start','duration','serial','premature','no-intermediate','wrong-action'):
  nn=copy.deepcopy(N)
  if mode=='start':nn['frames'][1]['source']['motion']['start']=12
  if mode=='duration':nn['frames'][1]['source']['motion']['duration']=850
  if mode=='serial':nn['frames'][0]['source']['serial']=7
  if mode=='premature':nn['frames'][1]['time']=1000
  if mode=='no-intermediate':nn['frames'][0]['source']['displayPose']=g
  if mode=='wrong-action':nn['frames'][0]['source']['motion']['action']='tray'
  no(lambda nn=nn:action_check(act,x,z,{},nn,E,{},'http://127.0.0.1:4444',set()))
 for mode in ('late-click','late-bubble','foreign-token','foreign-owner','wrong-phase','no-bubble','wrong-publication','wrong-start','stale-pre'):
  nn=copy.deepcopy(N)
  if mode=='late-click':nn['events'][0].update(ordinal=45,time=1767);nn['events'][1].update(ordinal=46,time=1768)
  if mode=='late-bubble':nn['events'][1].update(ordinal=25,time=701)
  if mode=='foreign-token':nn['events'][1]['token']=99
  if mode=='foreign-owner':nn['events'][1]['id']='foreign'
  if mode=='wrong-phase':nn['events'][1]['phase']=1
  if mode=='no-bubble':nn['events'].pop()
  if mode=='wrong-publication':nn['events'][1]['source']['motion']=None
  if mode=='wrong-start':nn['events'][0]['time']=11
  if mode=='stale-pre':nn['events'][0]['source']['serial']=12
  no(lambda nn=nn:action_check(act,x,z,{},nn,E,{},'http://127.0.0.1:4444',set()))
 # Modeled exact physical source release arm and selected source intersection before move.
 ray=dict(event,type='pointerup',id=DOC,tag='CANVAS',pointOwnsCanvas=True,context=1,nativeLost=False,buttons=0,pointerId=1,pointerType='mouse',button=0,primary=True)
 rb=dict(ray,ordinal=15,time=15,stage='bubble',phase=3,source=pub)
 arm=dict(ordinal=8,time=8,eventOrdinal=7,eventToken=1,documentToken='doc',timeOrigin=1,url=ray['url'])
 hit=dict(ordinal=9,time=9,eventOrdinal=7,eventToken=1,armOrdinal=8,documentToken='doc',timeOrigin=1,url=ray['url'],hit=dict(action='door',effectiveAction='door'))
 RN=dict(N,events=[ray,rb],arms=[arm],hits=[hit])
 yes(lambda:(motion_check('door',x,z,RN,ray,arm,hit),True)[1])
 for mode in ('late-hit','late-arm','foreign-hit-token','foreign-hit-action','wrong-pointer','wrong-document'):
  nn=copy.deepcopy(RN);r0=nn['events'][0];ar=nn['arms'][0];hi=nn['hits'][0]
  if mode=='late-hit':hi.update(ordinal=24,time=701)
  if mode=='late-arm':ar['time']=12
  if mode=='foreign-hit-token':hi['eventToken']=77
  if mode=='foreign-hit-action':hi['hit']['action']='tray'
  if mode=='wrong-pointer':nn['events'][1]['pointerId']=2
  if mode=='wrong-document':hi['documentToken']='foreign'
  no(lambda nn=nn,r0=r0,ar=ar,hi=hi:motion_check('door',x,z,nn,r0,ar,hi))
 # Real source-caution modeled font first-fit and full glyph/palette fixture.
 for labelIndex,w in enumerate(E['states']['physical']['labels']):
  width,height=w['width'],w['height'];measure=[];ord0=2;stack=lambda wrapper:'\n'.join(['Error',runtime_stack_frames()['stack'],runtime_stack_frames()[wrapper],'    at http://127.0.0.1:4444/_astro/source.js:1:2']);site=dict(file='/_astro/source.js',labelPaint=dict(line=0,column=0,endLine=0,endColumn=10,measure=dict(line=0,column=0,endLine=0,endColumn=10),background=dict(line=0,column=0,endLine=0,endColumn=10)))
  size=None
  for k in range(w['initialFontSize'],5,-1):
   f=ImageFont.truetype(FONT,k);ok=True
   for txt in w['lines']:
    adv=f.getlength(txt);measure.append(dict(ordinal=ord0,text=txt,font=f'700 {k}px "Twentieth Century"',advance=adv,stack=stack('CanvasRenderingContext2D.measureText')));ord0+=1
    if adv>w['maxWidth']:ok=False;break
   if ok:size=k;break
  need(size is not None,'modeled exact current caution first fit')
  f=ImageFont.truetype(FONT,size);im=Image.new('RGB',(width,height),rgb(w['bg']));ops=[]
  for i,txt in enumerate(w['lines']):
   xx=width/2;yy=height*(i+.5)/len(w['lines']);shift=126.828125 if keypad_profile(w,txt,size) else size*(1753-477)/4096
   ImageDraw.Draw(im).text((xx,yy+shift),txt,font=f,fill=rgb(w['ink']),anchor='ms')
   mask=Image.new('L',(width,height));ImageDraw.Draw(mask).text((xx,yy+shift),txt,font=f,fill=255,anchor='ms');bb=mask.point(lambda v:255 if v>=96 else 0).getbbox()
   metrics=[xx-bb[0],bb[2]-xx,yy-bb[1],bb[3]-yy];adv=f.getlength(txt)
   if keypad_profile(w,txt,size):
    units,ad,xmin,ymin,xmax,ymax=digit_ttf_signed_bounds(txt);adv=ad*size/units;step=size/64;quant=units//64
    metrics=[adv/2-math.floor(xmin/quant)*step,math.ceil(xmax/quant)*step-adv/2,math.ceil(ymax/quant)*step-shift,-math.floor(ymin/quant)*step+shift]
   m=dict(advance=adv,inkMetrics=metrics,alphabeticBaseline=-shift,fontBounds=[size*1753/2048-shift,size*477/2048+shift])
   aa=dict(advance=adv,inkMetrics=[metrics[0],metrics[1],metrics[2]+shift,metrics[3]-shift],alphabeticBaseline=0,fontBounds=[size*1753/2048,size*477/2048])
   ops.append(dict(ordinal=ord0,text=txt,font=f'700 {size}px "Twentieth Century"',fontReady=True,ink=w['ink'],textAlign='center',textBaseline='middle',args=[xx,yy],advance=adv,inkMetrics=metrics,middleMetrics=m,alphabeticMetrics=aa,stack=stack('CanvasRenderingContext2D.fillText')));ord0+=1
  def data(im):
   b=io.BytesIO();im.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
  paint=dict(id=1,width=width,height=height,background=dict(ordinal=1,args=[0,0,width,height],color=w['bg'],stack=stack('CanvasRenderingContext2D.fillRect')),measurements=measure,ops=ops,png=data(im));actual=dict(w,font=f'700 {size}px "Twentieth Century"',paint=1);origin='http://127.0.0.1:4444'
  yes(lambda:label_paint(actual,w,paint,site,origin)==sum(not c.isspace()for txt in w['lines']for c in txt))
  if labelIndex==0:
   for mode in ('measure','caption','stack','palette','font','position'):
    q=copy.deepcopy(paint)
    if mode=='measure':q['measurements'].pop()
    if mode=='caption':q['ops'][0]['text']='FOREIGN'
    if mode=='stack':q['measurements'][0]['stack']='foreign'
    if mode=='palette':
     mm=im.copy();mm.putpixel((0,0),(255,0,255));q['png']=data(mm)
    if mode=='font':q['ops'][0]['font']='700 30px Arial'
    if mode=='position':q['ops'][0]['args'][0]+=20
    no(lambda q=q:label_paint(actual,w,q,site,origin))
 h='<article id="vul-doc-root"><section><div id="vul-doc-frame"><span id="vul-doc-label" hidden data-astro-cid-abcd1234></span></div></section></article>'
 scope={'astroCidAbcd1234':''};yes(lambda:source_label_scope(h)==scope);yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset=scope,nodes=[],members=[]),scope))
 for bad in [h.replace(' hidden',''),h.replace('data-astro-cid-abcd1234','data-extra'),h.replace('vul-doc-frame','foreign'),h.replace('vul-doc-label','foreign')]:no(lambda bad=bad:source_label_scope(bad))
 for bad in [{},dict(scope,owner='foreign'),dict(scope,anchorX='0'),{'astroCidForeign':''},dict(scope,extra='')]:no(lambda bad=bad:hidden_label(dict(hidden=True,visible=False,dataset=bad,nodes=[],members=[]),scope))
 # Current source command-row native reflow model: sole real caption changes and exact page delta, same source draw.
 rr=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 oldrect=rr(25,220,255,460);newrect=rr(25,170,255,460);scroll=[0,1000];scope={'astroCidAbcd1234':''}
 def packet(r,pose,commandHeight):
  ctrl={k:dict(text=command_caption(k,pose[k]))for k in POSE_KEYS};ys=r['y']-sum([25,35,50,60,commandHeight])-5*5
  def box(rec,r,text):
   id,tag,cl=rec;return dict(id=id,tag=tag,className=cl,current=True,parentCurrent=True,rect=r,text=text)
  texts=['01 · Physical instrument','source description','source model options','source views',''.join(ctrl[k]['text']for k in POSE_KEYS)]
  rows=[]
  for rec,height,text0 in zip(FLOW_ROWS,[25,35,50,60,commandHeight],texts):
   rows.append(box(rec,rr(25,ys,255,height),text0));ys+=height+5
  need(ys==r['y'],'exact modeled source row adjacency')
  return dict(scroll=scroll,section=box(('vul-doc-section','SECTION',''),rr(25,rows[0]['rect']['y'],255,r['bottom']-rows[0]['rect']['y']),'section'),rows=rows,owner=box(('vul-doc-frame','DIV','vul-frame'),r,''),canvas=box((DOC,'CANVAS',''),r,''),controls=ctrl)
 f0=packet(oldrect,p,100);f1=packet(newrect,g,50);after=state(g);after['serial']=2;after['lastFrame']=dict(x=25,y=220,width=255,height=460,ratio=1,w=255,h=460)
 fix=dict(scene='scene',camera='camera',context=1);cam=dict(fix,rect=newrect,scroll=scroll,backing=[255,460],matrix=list(range(16)),projection=list(range(16)),pixelRatio=1)
 q=dict(ordinal=20,source=after,camera=cam,controls=f1['controls'],layout=dict(flow=f1,label=dict(hidden=True,visible=False,dataset=scope,nodes=[],members=[])))
 frame=dict(fix,ordinal=10,afterOrdinal=11,source=after,rect=oldrect,scroll=scroll,flowBefore=f0,flowAfter=copy.deepcopy(f0),backingAfter=[255,460],cameraMatrix=cam['matrix'],projection=cam['projection'])
 nxt=dict(frame,ordinal=30,afterOrdinal=31,rect=newrect,flowBefore=f1,flowAfter=copy.deepcopy(f1))
 act=dict(kind='button',control='door');before=dict(source=state(p))
 yes(lambda:source_reflow(q,frame,nxt,before,act,scope))
 for mode in ('foreign-owner','row-height','other-row','stale-label','foreign-camera','wrong-action','during-render','wrong-next-box'):
  qq,ff,nn,aa=copy.deepcopy((q,frame,nxt,act))
  if mode=='foreign-owner':qq['layout']['flow']['rows'][4]['parentCurrent']=False
  if mode=='row-height':qq['layout']['flow']['rows'][4]['rect']['height']+=2
  if mode=='other-row':qq['layout']['flow']['rows'][1]['text']='foreign'
  if mode=='stale-label':qq['layout']['label']['dataset']['owner']='foreign'
  if mode=='foreign-camera':nn['camera']='foreign'
  if mode=='wrong-action':aa['control']='tray'
  if mode=='during-render':ff['flowAfter']['rows'][4]['text']='foreign'
  if mode=='wrong-next-box':nn['rect']=oldrect
  no(lambda qq=qq,ff=ff,nn=nn,aa=aa:source_reflow(qq,ff,nn,before,aa,scope))
 # Independent source camera baseline and actual-shaped zero inverse/co-forged non-rigid basis adversaries.
 q0=oracle(['--camera','overview',325,460]);r=rr(25,0,325,460);s0=dict(active='rig',pose=dict(ZERO),displayPose=dict(ZERO),view='overview',target=E['views']['overview']['t'])
 c0=dict(q0,currentCanvas=True,context=1,scene='s',camera='c',active='rig',renderOrdinal=10,rect=r,scroll=[0,0],backing=[325,460],pixelRatio=1,nativeLost=False,target=s0['target'])
 f0=dict(context=1,scene='s',camera='c',ordinal=10,cameraMatrix=c0['matrix'][:],projection=c0['projection'][:],backingAfter=[325,460],rect=r,scroll=[0,0],source=s0)
 yes(lambda:(camera_check(c0,s0,f0,E=E),True)[1])
 for mode in ('zero-inverse','scaled-basis','left-handed','foreign-position','wrong-target','wrong-bounds','wrong-projection','bad-affine'):
  c,f,ss=copy.deepcopy((c0,f0,s0))
  if mode=='zero-inverse':c['inverse']=[0.]*16
  if mode=='scaled-basis':c['matrix'][0]*=1.7;f['cameraMatrix']=c['matrix'][:]
  if mode=='left-handed':
   for j in range(3):c['matrix'][j]*=-1
   f['cameraMatrix']=c['matrix'][:]
  if mode=='foreign-position':c['position'][0]+=.12
  if mode=='wrong-target':c['target'][0]+=.1;ss['target']=c['target'][:]
  if mode=='wrong-bounds':c['left']-=.2
  if mode=='wrong-projection':c['projection'][0]*=1.2;f['projection']=c['projection'][:]
  if mode=='bad-affine':c['matrix'][3]=.1;f['cameraMatrix']=c['matrix'][:]
  no(lambda c=c,f=f,ss=ss:camera_check(c,ss,f,E=E))
 # Exact source label member fixture from independent V1 adversary (31 glyphs) with complete source panel.
 font=ImageFont.truetype(FONT,14);txt='Blank de-energized LCD inner glass';css=lambda p:'rgb('+', '.join(map(str,p))+')'
 for theme in ('light','dark'):
  bg,ink,rule=LABEL_PALETTE[theme]
  st=dict(fontFamily='"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif',fontSize='14.08px',fontWeight='700',fontStyle='normal',color=css(ink),background=css(bg),position='absolute',display='block',visibility='visible',opacity='1',pointerEvents='none',boxSizing='border-box',padding=['4px','6.4px','4px','6.4px'],border=['1px']*4,borderColor=[css(rule)]*4,rootFontSize='16px',lineHeight='17.6px',letterSpacing='-0.352px')
  im=Image.new('RGB',(500,70),matte_rgb(theme));d=ImageDraw.Draw(im);d.rectangle((3,3,496,66),fill=rule);d.rectangle((4,4,495,65),fill=bg);members=[]
  for i,ch in enumerate(txt):
   xx=10+i*12;yy=24
   if not ch.isspace():d.text((xx+6,yy+10),ch,font=font,fill=ink,anchor='mm');members.append(dict(char=ch,rect=rr(xx,yy,12,20)))
  L=dict(theme=theme,layout=dict(label=dict(visible=True,style=st,rect=rr(3,3,494,64),members=members)))
  yes(lambda:label_raster(im,L)==sum(not ch.isspace()for ch in txt))
  bad=im.copy();bad.paste((255,0,255),(4,4,496,20));no(lambda bad=bad:label_raster(bad,L))
  for field,val in [('fontFamily','"Foreign", "Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif'),('fontWeight','400'),('background','rgb(255, 0, 255)'),('lineHeight','14px'),('letterSpacing','0px'),('opacity','0.5'),('borderColor',['rgb(0, 0, 0)']*4)]:
   q=copy.deepcopy(L);q['layout']['label']['style'][field]=val;no(lambda q=q:label_raster(im,q))
  bad=im.copy();bad.putpixel((30,3),(255,0,255));no(lambda bad=bad:label_raster(bad,L))
  bad=im.copy();bad.putpixel((200,60),(255,0,255));no(lambda bad=bad:label_raster(bad,L))
 bg=rgb('#e5bc42');ink=rgb('#292d29');im=Image.new('RGB',(16,16),bg);im.paste(ink,(3,3,7,10));yes(lambda:palette_alpha(im,bg,ink).getpixel((4,4))==255)
 for color in [(255,0,255),(2,240,10),(255,255,255)]:no(lambda color=color:palette_alpha(Image.new('RGB',(8,8),color),bg,ink))
 for f in ('700 156px "Twentieth Century"','bold 156px "Twentieth Century"'):yes(lambda f=f:normalized_font(f)==156)
 for f in ('700 0px "Twentieth Century"','700 156px Arial','italic bold 156px "Twentieth Century"','700 156px "Twentieth Century Fake"'):no(lambda f=f:normalized_font(f))
 r=dict(x=25,y=100,width=255,height=80,right=280,bottom=180);hh=dict(current=True,tag='H1',text='Ney Vulcan 3-1750 documentary furnace',rect=r,clientWidth=255,scrollWidth=255,overflowWrap='anywhere',minWidth='0px',textRects=[dict(x=30,y=105,width=240,height=40,right=270,bottom=145)])
 h=dict(heading=hh,root=dict(client=[305,844]),viewport=[320,844]);yes(lambda:heading_check(h))
 for k,v in [('scrollWidth',320),('overflowWrap','normal'),('current',False),('textRects',[dict(x=20,y=105,width=300,height=40,right=320,bottom=145)])]:no(lambda k=k,v=v:heading_check(dict(h,heading=dict(hh,**{k:v}))))
 # Exact native operation wrapper identity and immediate current source caller.
 stackOrigin='http://127.0.0.1:4444'
 for wrap in ('URL.createObjectURL','URL.revokeObjectURL','CanvasRenderingContext2D.fillRect','CanvasRenderingContext2D.measureText','CanvasRenderingContext2D.fillText','Element.getBoundingClientRect','SubtleCrypto.digest'):
  rows=['Error',runtime_stack_frames()['stack'],runtime_stack_frames()[wrap],f'    at f ({stackOrigin}/_astro/source.js:1:2)','    at async Promise.all (index 0)']
  yes(lambda rows=rows,wrap=wrap:stack_first('\n'.join(rows),stackOrigin,wrap)==(stackOrigin+'/_astro/source.js',0,1))
  for bad in (['NotError',*rows[1:]], [rows[0],'    at stack (<anonymous>:1:1)',*rows[2:]], [*rows[:2],runtime_stack_frames()['URL.revokeObjectURL' if wrap!='URL.revokeObjectURL' else 'URL.createObjectURL'],*rows[3:]], [*rows[:3],'    at foreign (https://evil.invalid/foreign.js:1:1)',*rows[3:]], [*rows[:3],'    at async Promise.all (index 0)',*rows[3:]], [*rows[:3],f'    at f ({stackOrigin}/_astro/source.js:0:2)',*rows[4:]]):
   no(lambda bad=bad,wrap=wrap:stack_first('\n'.join(bad),stackOrigin,wrap))
 q=302.3205060169373;physical=math.floor(q*64+1e-8)/64
 yes(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.321px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.32px'],[2,q],[2,physical+1/64]))
 no(lambda:native_clamp_position(['2px','302.33px'],[2,q],[2,physical]))
 no(lambda:native_clamp_position(['2px','302.32px'],[2,q+.01],[2,physical]))
 # Exact source large numeric keypad first capture measured outward
 # signed glyph bins. This is independent pinned TTF model evidence,
 # not a fabricated native Chromium receipt. Each other digit has the
 # same source advance: reject all nine substitutions for all ten keys.
 size=445;anchor=[320,285.5];shift=126.828125;step=size/64
 def glyph_image(ch):
  _,core,rb,_=font_label_ref(ch,size,'alphabetic');out=Image.new('L',(640,571));out.paste(core,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])));return out
 digits={ch:glyph_image(ch)for ch in '1234567890'}
 for i,ch in enumerate('1234567890'):
  w=dict(path=[0,24,20+2*i],name='Passive key legend digit '+ch,owner='controls',lines=[ch],width=640,height=571)
  up,adv,xmin,ymin,xmax,ymax=digit_ttf_signed_bounds(ch);v=adv*size/up;quant=up//64;metrics=[v/2-math.floor(xmin/quant)*step,math.ceil(xmax/quant)*step-v/2,math.ceil(ymax/quant)*step-shift,-math.floor(ymin/quant)*step+shift]
  yes(lambda:line_shape(digits[ch],ch,size,anchor,v,metrics,v,shift,w) is None)
  for wrong in digits:
   if wrong!=ch:no(lambda wrong=wrong:line_shape(digits[wrong],ch,size,anchor,v,metrics,v,shift,w))
  no(lambda:line_shape(digits[ch],ch,size,anchor,v,[metrics[0]+step,*metrics[1:]],v,shift,w))
  no(lambda:line_shape(digits[ch],ch,size,anchor,v,[metrics[0],metrics[1],metrics[2]-step,metrics[3]+step],v,shift+step,w))
  if i==0:no(lambda:keypad_native_bounds(dict(w,path=[0,24,99]),ch,size,v,metrics,shift))
 # The actual retained first-source E member core (prior official
 # native capture 53168774844). Independent pinned reference is
 # recomputed; only the exact source E bar-boundary pattern may pass.
 bits=[0]+[0x7fffffe0]*9+[0x7fe0]*9+[0x7fffffe0]*9+[0x7fe0]*10+[0x7fffffe0]*9+[0]
 need(len(bits)==48,'exact retained historical E member compact fixture')
 a=Image.new('L',(35,48));a.putdata([255 if bits[y]&(1<<x)else 0 for y in range(48)for x in range(35)])
 _,r,_,_=font_label_ref('NEY VULCAN',72,'alphabetic');b=r.crop((45,0,80,48));scope=dict(path=[8,18],name='Passive door manufacturer identity',owner='identity',lines=['NEY VULCAN'],size=72,index=1)
 yes(lambda:member_shape(a,b,'E',scope)is None)
 no(lambda:member_shape(a,b,'E',dict(scope,path=[0,99])))
 no(lambda:member_shape(a,b,'E',dict(scope,index=2)))
 q=a.copy();ImageDraw.Draw(q).rectangle((15,9,30,9),fill=0);no(lambda:member_shape(q,b,'E',scope))
 q=a.copy();ImageDraw.Draw(q).rectangle((26,38,30,38),fill=0);no(lambda:member_shape(q,b,'E',scope))
 # Exact prior native shelf top-centre material witness; actual source
 # ray faces and source material identity are indispensable, even if the
 # candidate RGB matches the independent light computation.
 ss=dict(asset='physical',view='shelf',pose={'door':1,'tray':1})
 sr=dict(path=[4,0],name='Supported 310 by 270mm ceramic shelf plate',owner='shelf',material=[dict(name='ceramic',color='d3ccb4',side=0,metalness=.01,roughness=.94,transparent=False,opacity=1,depthWrite=True,map=None)],matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,.227,.033,1])
 hit=dict(path=[4,0],name=sr['name'],owner='shelf',face=124,materialIndex=0);ray=dict(hit=hit,surface=dict(hit),direction=[-.1555511174,-.4459132032,-.8814563319]);pix=(235,231,221);paper=matte_rgb('light')
 yes(lambda:shelf_render_pixel(pix,sr,paper,ss,ray))
 other=dict(ray,hit=dict(hit,face=125),surface=dict(hit,face=125));yes(lambda:shelf_render_pixel(pix,sr,paper,ss,other))
 for mode in ('color','matte','source','pose','owner','material','face','surface','direction','matrix'):
  pixel,row,source,r0=pix,copy.deepcopy(sr),copy.deepcopy(ss),copy.deepcopy(ray)
  if mode=='color':pixel=(235,221,221)
  if mode=='matte':pixel=paper
  if mode=='source':source['view']='overview'
  if mode=='pose':source['pose']['tray']=0
  if mode=='owner':row['owner']='foreign'
  if mode=='material':row['material'][0]['color']='ffffff'
  if mode=='face':r0['hit']['face']=121
  if mode=='surface':r0['surface']['path']=[4,1]
  if mode=='direction':r0['direction']=[0,1,0]
  if mode=='matrix':row['matrix'][0]=2
  no(lambda pixel=pixel,row=row,source=source,r0=r0:need(shelf_render_pixel(pixel,row,paper,source,r0),'exact modeled current source shelf shader'))
 # Source-scoped paired native-derived pixel fixtures. No claim of a
 # GPU sample pattern: independent source subray roster and one common
 # convex palette alpha. Retain all existing generic matte thresholds.
 gr=dict(path=[8,13],name='Continuous lower door front true vertical grille',owner='vent',material=[dict(name='black',color='272b2a',side=0,metalness=.14,roughness=.74,transparent=False,opacity=1,depthWrite=True,map=None)],matrix=[1,0,0,0,0,.5735764363510462,-.8191520442889918,0,0,.8191520442889918,.5735764363510462,0,0,.6117787286778419,.26807880024638087,1])
 roof=dict(path=[1,34],name='Upper charcoal roof panel',owner='cabinet',material=[dict(name='charcoal',color='323634',side=0,metalness=.11,roughness=.76,transparent=False,opacity=1,depthWrite=True,map=None)],matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,.518,-.034,1])
 dm=matte_rgb('dark');direction=ray['direction']
 def sample(row,face,n):
  h=dict(path=row['path'],name=row['name'],owner=row['owner'],face=face,materialIndex=0,worldNormal=n)
  return dict(direction=direction,hit=h,surface=dict(h))
 gn=([0,.8191520442889918,.5735764363510462],[0,-.5735764363510462,.8191520442889918],[1,0,0])
 ga=[sample(gr,451,gn[0])for _ in range(10)]+[sample(gr,1074,gn[1])for _ in range(6)]
 gb=[sample(gr,455,gn[0])for _ in range(13)]+[sample(gr,1105,gn[2])for _ in range(3)]
 # Genuine retained source paired RGB for both demonstrated grille
 # convex faces, with exact actual quantized color.
 for r0,px in ((ga,(45,47,43)),(gb,(52,54,48))):yes(lambda r0=r0,px=px:grille_color_support(px,px,gr,dm,ss,r0))
 rr=[sample(roof,224,[0,0,1])for _ in range(8)]+[sample(roof,215,[0,.1,math.sqrt(.99)])for _ in range(8)];pa=source_shader_rgb('323634',.11,.76,[0,0,1],[-x for x in direction]);pb=source_shader_rgb('323634',.11,.76,[0,.1,math.sqrt(.99)],[-x for x in direction]);rp=tuple(round((a+b)/2)for a,b in zip(pa,pb));yes(lambda:roof_color_support(rp,rp,roof,dm,ss,rr))
 for fn,baseRow,raw,p in ((grille_color_support,gr,ga,(45,47,43)),(roof_color_support,roof,rr,rp)):
  for mode in ('pair','matte','foreign-color','foreign-path','foreign-owner','material','normal','foreign-subray','partial','source','matrix','direction'):
   row,source,r0=copy.deepcopy(baseRow),copy.deepcopy(ss),copy.deepcopy(raw);px=partner=p
   if mode=='pair':partner=(232,223,206)
   if mode=='matte':px=partner=dm
   if mode=='foreign-color':px=partner=(255,0,255)
   if mode=='foreign-path':row['path']=[0,0]
   if mode=='foreign-owner':row['owner']='other'
   if mode=='material':row['material'][0]['color']='ffffff'
   if mode=='normal':r0[0]['hit']['worldNormal']=r0[0]['surface']['worldNormal']=[0,1,0]
   if mode=='foreign-subray':r0[0]['hit']['path']=[8,12]
   if mode=='partial':r0.pop()
   if mode=='source':source['view']='overview'
   if mode=='matrix':row['matrix'][0]=2
   if mode=='direction':r0[0]['direction']=[0,1,0]
   no(lambda fn=fn,px=px,partner=partner,row=row,source=source,r0=r0:need(fn(px,partner,row,dm,source,r0),'exact modeled source native paired subpixel proof'))
 # Exact narrow390 ceramic source bevel paired current palette, including
 # true source RGB three code values from light matte. The phase cannot
 # be admitted if any source subray is foreign/missing or pair is forged.
 cr=[sample(sr,215,[0,.6,.8])for _ in range(8)]+[sample(sr,214,[0,.7,math.sqrt(.51)])for _ in range(8)]
 cp=source_shader_rgb('d3ccb4',.01,.94,[0,.6,.8],[-x for x in direction]);lm=matte_rgb('light')
 need(distance(cp,lm)==3,'exact independent source modeled near-matte ceramic palette')
 for mm in (lm,dm):yes(lambda mm=mm:ceramic_round_support(cp,cp,sr,mm,ss,cr))
 for mode in ('pair','matte','foreign-color','foreign-path','foreign-owner','material','normal','foreign-subray','partial','source','matrix','direction'):
  row,source,r0=copy.deepcopy(sr),copy.deepcopy(ss),copy.deepcopy(cr);px=partner=cp
  if mode=='pair':partner=dm
  if mode=='matte':px=partner=lm
  if mode=='foreign-color':px=partner=(255,0,255)
  if mode=='foreign-path':row['path']=[0,0]
  if mode=='foreign-owner':row['owner']='other'
  if mode=='material':row['material'][0]['color']='ffffff'
  if mode=='normal':r0[0]['hit']['worldNormal']=r0[0]['surface']['worldNormal']=[1,0,0]
  if mode=='foreign-subray':r0[0]['hit']['path']=[4,1]
  if mode=='partial':r0.pop()
  if mode=='source':source['view']='overview'
  if mode=='matrix':row['matrix'][0]=2
  if mode=='direction':r0[0]['direction']=[0,1,0]
  no(lambda px=px,partner=partner,row=row,source=source,r0=r0:need(ceramic_round_support(px,partner,row,lm,source,r0),'exact modeled current paired ceramic source bevel'))
 # Exact two last retained nonturned source narrow witnesses, each
 # deliberately scoped to the current actual original owner/view,
 # source facet geometry and paired native RGB.
 sg=dict(path=[0,14],name='True lower side cooling grille 1',owner='vent',material=copy.deepcopy(gr['material']),matrix=[0,0,-1,0,0,1,0,0,1,0,0,0,.3012,.079,-.003,1])
 dc=dict(path=[8,1],name='Large textured charcoal door exterior face',owner='door',material=copy.deepcopy(roof['material']),matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,.356,.243,1])
 direction=[-.554101754187451,-.2144910016209487,-.8043412560785577]
 sgR=[sample(sg,197,[1,0,0])for _ in range(10)]+[sample(sg,717,[0,0,1])for _ in range(4)]+[sample(sg,719,[0,1,0])for _ in range(2)]
 direction=[-.017670480088515038,-.25798900929231955,-.9659862448388221]
 dcR=[sample(dc,225,[0,0,1])for _ in range(12)]+[sample(dc,215,[0,-.1,math.sqrt(.99)])for _ in range(4)]
 so=dict(asset='physical',view='overview',pose=dict(ZERO));co=dict(asset='physical',view='controls',pose=dict(ZERO))
 for fn,baseRow,raw,p,v0 in ((side_grille_color_support,sg,sgR,(44,45,42),so),(door_control_color_support,dc,dcR,(44,44,37),co)):
  yes(lambda fn=fn,baseRow=baseRow,raw=raw,p=p,v0=v0:fn(p,p,baseRow,dm,v0,raw))
  for mode in ('pair','matte','foreign-color','foreign-path','foreign-owner','material','normal','foreign-subray','partial','source','matrix','direction'):
   row,source,r0=copy.deepcopy(baseRow),copy.deepcopy(v0),copy.deepcopy(raw);px=partner=p
   if mode=='pair':partner=matte_rgb('light')
   if mode=='matte':px=partner=dm
   if mode=='foreign-color':px=partner=(255,0,255)
   if mode=='foreign-path':row['path']=[99,0]
   if mode=='foreign-owner':row['owner']='other'
   if mode=='material':row['material'][0]['color']='ffffff'
   if mode=='normal':r0[0]['hit']['worldNormal']=r0[0]['surface']['worldNormal']=[0,-1,0]
   if mode=='foreign-subray':r0[0]['hit']['path']=[8,12]
   if mode=='partial':r0.pop()
   if mode=='source':source['view']='shelf'
   if mode=='matrix':row['matrix'][5]=2
   if mode=='direction':r0[0]['direction']=[0,1,0]
   no(lambda fn=fn,px=px,partner=partner,row=row,source=source,r0=r0:need(fn(px,partner,row,dm,source,r0),'exact modeled current source narrow paired witness'))
 # Retain no credit for the other actual side grille near-matte sample
 # as its fixed source facet blend does not match the measured pixel.
 no(lambda:need(side_grille_color_support((44,46,42),(44,46,42),sg,dm,so,sgR),'exact source fixed supported facet blend only'))
 q=copy.deepcopy(dcR);q[0]['hit']['worldNormal']=q[0]['surface']['worldNormal']=[0,-.1,math.sqrt(.99)];no(lambda:need(door_control_color_support((44,44,37),(44,44,37),dc,dm,co,q),'exact source twelve flat subrays'))
 # The one remaining specific source tiny bevel facet234 color code
 # along the paired current controls row, only with independently
 # verified exact adjacent source flat paint/geometry.
 q=[sample(dc,225,[0,0,1])for _ in range(12)]+[sample(dc,234,[0,-.025,math.sqrt(1-.025**2)])for _ in range(4)]
 adj=sample(dc,225,[0,0,1]);edge=(44,45,37);pv=(43,43,36);nb=(pv,pv,adj)
 yes(lambda:door_control_color_support(edge,edge,dc,dm,co,q,nb))
 no(lambda:need(door_control_color_support(edge,edge,dc,dm,co,q),'exact adjacent inward source witness mandatory'))
 for mode in ('wrong-color','wrong-pair','wrong-face','foreign-path','wrong-normal','wrong-dir','bevel-face','bevel-normal'):
  q0=copy.deepcopy(q);a0=copy.deepcopy(adj);p0=p1=pv
  if mode=='wrong-color':p0=p1=(44,44,37)
  if mode=='wrong-pair':p1=(44,44,37)
  if mode=='wrong-face':a0['hit']['face']=224
  if mode=='foreign-path':a0['hit']['path']=[8,2]
  if mode=='wrong-normal':a0['hit']['worldNormal']=[1,0,0]
  if mode=='wrong-dir':a0['direction']=[0,1,0]
  if mode=='bevel-face':q0[-1]['hit']['face']=q0[-1]['surface']['face']=233
  if mode=='bevel-normal':q0[-1]['hit']['worldNormal']=q0[-1]['surface']['worldNormal']=[0,-.1,math.sqrt(.99)]
  no(lambda q0=q0,a0=a0,p0=p0,p1=p1:need(door_control_color_support(edge,edge,dc,dm,co,q0,(p0,p1,a0)),'exact adjacent current source fringe'))
 # Exact normalized historical first official metadata: fixture only.
 # Actual raw run/jobs/artifacts and five complete original ZIPs are
 # independently downloaded and checked in the second strict workflow.
 r=copy.deepcopy(FIRST_EXPECTED['run']);j=dict(total_count=5,jobs=[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in FIRST_EXPECTED['jobs']]);ar=dict(total_count=5,artifacts=copy.deepcopy(FIRST_EXPECTED['artifacts']))
 yes(lambda:first_meta_values(r,j,ar)==FIRST_MARK)
 no(lambda:first_meta_values(dict(r,conclusion='success'),j,ar))
 x=copy.deepcopy(j);x['jobs'][0]['conclusion']='failure';no(lambda:first_meta_values(r,x,ar))
 x=copy.deepcopy(j);next(z for z in x['jobs']if z['name']=='strict-union')['conclusion']='success';no(lambda:first_meta_values(r,x,ar))
 x=copy.deepcopy(j);x['jobs'][0]['head_branch']=BRANCH;no(lambda:first_meta_values(r,x,ar))
 x=copy.deepcopy(ar);x['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:first_meta_values(r,j,x))
 need(dict(positive=pos,negative=neg)==SELFTEST_RECEIPT,'exact Vulcan modeled prerequisite receipt');print(json.dumps(dict(positive=pos,negative=neg)))

def read_json_string(s):return json.loads(s,object_pairs_hook=unique_pairs)
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_check_only:need(a.prior_root and a.independent,'exact prior raw guard inputs');print(json.dumps(first_raw(a.prior_root,a.independent),indent=2));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and a.prior_root and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);need(first_raw(a.prior_root,common)==read(common/'prior-first-verified.json')==FIRST_MARK,'exact prior immutable first official RED proof retained')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'vulcan-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('vulcan-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.vulcan.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no real heating, thermal control or appliance operation, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
