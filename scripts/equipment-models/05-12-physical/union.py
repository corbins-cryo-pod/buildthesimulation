"""Focused current 05-12 Rigaku D/Max-B physical review documentary physical native proof, no radiation emission or actual diffraction measurement or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/05-12/review/';ENTRY=ROOT+'index.html';DOC='rigaku-doc-canvas'
SOURCE='f6cfd422c545477375ffccde75184e484e00cfa7';SOURCE_TREE='6ea9fae70f7344f39d28e8273a879f07780b6bbd'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-05-12-rigaku-physical-third-f6cfd4'
SCAN_RECEIPT={'positive':5,'negative':97};BROWSER_RECEIPT={'positive':11,'negative':42}
ASSETS=('physical','direct','history');POSE_KEYS=('door','angle','cut');ZERO=dict.fromkeys(POSE_KEYS,0);OPEN=dict(ZERO,door=1);SECTION=dict(OPEN,cut=1);TURNED=dict(SECTION,angle=1);CUT=dict(ZERO,cut=1)
DURATIONS={'door':1650,'angle':1450};COMMANDS=('door','angle','cut')
PARTS=('base','controls','rear','frame','tracks','leftPanel','door','auxiliary','bay','axis','sample','source','receiver')
PARENTS={'controls':'base','rear':'base','frame':'base','tracks':'frame','leftPanel':'frame','door':'frame','bay':'base','axis':'bay','sample':'axis','source':'axis','receiver':'axis'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric Rigaku D/Max-B'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/05-12/dmax-b.glb','/simulations/crystal-palace/working-models/05-12.glb.gz'}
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
def source_no_blobs(source,N):
 need(source['embedded']==[] and N['blobs']==[] and N['bitmaps']==[],'exact original binary source has no embedded image/Blob transport')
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

 source_no_blobs(source,N);ids=[];paths=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  transport_owner(r,R,dist,origin,sites,graph,T,ctx)
  need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe current same-origin source path')
  path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
  need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original metric and historical native source fetches')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'door':('Shift dry front panel','Return dry front panel'),'angle':('Move dry angular geometry','Return dry angular geometry'),'cut':('Inspect visual section','Restore visual enclosure')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS) and p['cut'] in (0,1) and (not terminal or all(p[k]in (0,1)for k in POSE_KEYS)),'exact finite independent documentary pose')
 return p
def axis(k):return k
def transition(p,k):
 source_pose(p,True);need(k in COMMANDS,'exact supported dry source action')
 need(k!='door' or p['cut']==0,'actual source retained door can translate only with visual enclosure intact')
 return dict(p,**{k:1-p[k]})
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
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==419 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
# Exact source-owned retained native binary mask pairs, second official actual.
# Only the already-measured direct shared-line registration continuity rows
# differ. The normal shape/negative space and reciprocal signed core remain.
RIGAKU_PLAQUE_PHASES={
 ((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,None):((508,68),"f194eb98bfaf91c72b6e370daa38248c6dba108fdc822b095744279465b00108","5ec2e4776da389c5f82f8cafdc7c0e002213d02cc51446b69149c69af590ab1b",[3,4]),
 ((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,8):((50,68),"b1805e99486bdabfdba10bbfdd919197bd07c892728155cffb9e35c8a7427c9f","552cb770ea915510b50a91bdfebbd6b7a283d821da08b23c56b3a1aed75484d1",[3,4]),
 ((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,9):((45,68),"245982875039d81aa721f0f5cbebd2be159a9e16f7044bb6c739519bcebefa49","628f4336b9b9565063e52f76e45c58a43935180bebb66b3385879b462ef856fb",[3,4]),
 ((0,13,133),"Main documentary source family","RIGAKU D/MAX-B",147,None):((1122,128),"7edda39aa3197f10599379671b4f1d774824dbcc2967d7a23e2ad85947109ad0","cf2ccf1294cb0b48570a3d53b49517a5a7b8e560aad20aabf2fd1ea6f2052eb9",[5,7,102]),
}
def exact_plaque_phase(a,b,scope,missing):
 if scope not in RIGAKU_PLAQUE_PHASES:return False
 size,ha,hb,rows=RIGAKU_PLAQUE_PHASES[scope]
 return a.mode==b.mode=='L' and a.size==b.size==size and missing==rows and SHA(a.tobytes())==ha and SHA(b.tobytes())==hb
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
 need((len(missing)<=2 and not any(z==x+1 for x,z in zip(missing,missing[1:]))) or exact_plaque_phase(a,b,scope,missing),'source member signed continuous core under shared registration '+txt)
 if scope is not None and scope[-1] is not None and not txt.isspace():plaque_signed_core(a,b,scope)

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,shift,source=None):
 refadvance,ref,rb,advances=font_label_ref(text,size,"alphabetic");need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=1 if maxWidth is None else min(1,maxWidth/advance);refscale=1 if maxWidth is None else min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 need(all(num(z)for z in inkMetrics)and all(abs(v-w)<=3 for v,w in zip(box,[x-l*scale,y-a,x+r*scale,y+d])),'actual source plaque line at native measured ink bounds')
 need(abs(L-(x+rb[0]*refscale))<=5 and abs(R-(x+rb[2]*refscale))<=5 and abs(T-(y+shift+rb[1]))<=3 and abs(B-(y+shift+rb[3]))<=3,'independent pinned source plaque text center and source hhea middle baseline')
 W=max(8,ref.width);H=max(8,ref.height);aa=b.crop(box).resize((W,H),Image.Resampling.NEAREST);rr=ref.resize((W,H),Image.Resampling.NEAREST)
 fullscope=(tuple(source['path']),source['name'],text,size,None)if source is not None else None;member_shape(aa,rr,text,fullscope)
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
 need(g['mappedImages']==[],'exact original/source has no native mapped original image owners');s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents,reverse,names=source_ancestor_graph(rows,s['active']);bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid,r['ancestors']))==(r['uuid'],pid,r['ancestors']),'same actual native source mesh and parent identities across pose/asset')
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
 a,b,t,z,n,f,zoom=(c[k]for k in ('left','right','top','bottom','near','far','zoom'));need(all(num(x)for x in (a,b,t,z,n,f,zoom))and a<b and z<t and n==.001 and f==12 and .65<=zoom<=6,'actual exact source orthographic bounds, zoom and clipping')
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
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.001 and c['far']==12 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='rigaku-doc-section'and f['owner']['id']=='rigaku-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Rigaku D/Max-B physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'rigaku-toolbar'),('rigaku-doc-views', 'DIV', 'rigaku-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='rigaku-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'rigaku-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='rigaku-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='rigaku-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Rigaku D/Max-B physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'rigaku-doc' in a['className'].split() and o['id']=='rigaku-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='rigaku-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in COMMANDS:
  v=b[k];need(v['current'] and v['id']=='rigaku-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='rigaku-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry Rigaku D/Max-B reconstruction','direct':'Exact original metric Rigaku D/Max-B','history':'Exact historical Crystal Palace reference'}[s['asset']]
  want=title+' · '+('Front panel '+('shifted dry'if s['pose']['door'] else'seated dry')+' · linked angular geometry '+('illustrative alternate'if s['pose']['angle'] else'reference pose')+' · enclosure '+('visual section'if s['pose']['cut'] else'visible')+'. Unpowered, no radiation, acquisition or calibration.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='rigaku-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 cut=a['cut'];need(type(cut)is dict and set(cut)=={'branch','apply','commit','draw','rollbackApply','rollbackCommit'},'exact source cut immediate branch, owned apply, commit, draw and rollback AST contract')
 for k,v in cut.items():
  need(type(v)is dict and set(v)=={'line','column','endLine','endColumn','call','functionSha256'} and v['functionSha256']==a['functionSha256'] and all(type(v[f])is int and v[f]>=0 for f in ('line','column','endLine','endColumn')) and (v['line'],v['column'])<(v['endLine'],v['endColumn']) and isinstance(v['call'],str) and v['call'],'exact typed synchronous cut source lexical span '+k)
 ordered=[cut[k]for k in ('apply','commit','draw','rollbackApply','rollbackCommit')]
 need(all((x['endLine'],x['endColumn'])<=(z['line'],z['column'])for x,z in zip(ordered,ordered[1:])),'exact source cut apply, commit, completed draw and failure rollback lexical order')
 need((cut['branch']['line'],cut['branch']['column'])<=(ordered[0]['line'],ordered[0]['column']) and (ordered[-1]['endLine'],ordered[-1]['endColumn'])<=(cut['branch']['endLine'],cut['branch']['endColumn']) and (cut['branch']['endLine'],cut['branch']['endColumn'])<=(a['timer']['line'],a['timer']['column']),'exact discrete visual section owned branch ends before native presentation RAF command')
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
  need(arm is hit is None and early['type']=='click'and early['id']=='rigaku-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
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
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual Rigaku same source committed idle redraw before checkpoint')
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
  c=site['rayClip'];need(type(c)is dict and set(c)=={'near','far','pointer','label'} and type(c['near'])is float and c['near']==.001 and type(c['far'])is int and c['far']==12,'exact current scanner source clip assignments and typed interval at each site')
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
  return type(v)is list and len(v)==2 and all(type(n)in (int,float) and math.isfinite(n)for n in v) and v==[.001,12]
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
 relevant=[e for e in rows if e['id']=='rigaku-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='rigaku-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
  need(type(g['mappedImages'])is list and len(g['mappedImages'])==0,'actual no mapped original images after native asset selection')
  if asset not in seen:seen[asset]=(src['active'],src['roots'][asset]['uuid'],g['mappedImages'])
  else:need(seen[asset]==(src['active'],src['roots'][asset]['uuid'],g['mappedImages']),'actual same exact original root and no introduced image after full native asset roundtrip')
 return True
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=('asset','view','active','physical','roots','parts','pose','displayPose','motion','moving','serial','generation','selected','anchor','target')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='rigaku-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Passive unlit indicator cap 448' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive control visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def native_cut_action(a,x,z,N,E,early):
 old=x['source'];end=z['source'];need(a['control']=='cut' and old['asset']==end['asset']=='physical' and end['pose']==transition(old['pose'],'cut') and end['displayPose']==end['pose'] and old['displayPose']==old['pose'] and end['serial']==old['serial']+1 and not old['moving'] and not end['moving'] and old['motion'] is end['motion'] is None,'actual instantaneous source-owned reversible visual enclosure, no motion lease')
 same_parts(old,end);source_state(old,E);source_state(end,E);need(all(old[k]==end[k]for k in ('asset','view','active','roots','physical','ownerMap','generation','target','selected','anchor','labelOn')),'actual cut retains exact same source current geometry identity, selection and camera target')
 rows=interval(N,x,z,'events');bb=[e for e in rows if e['token']==early['token']and e['stage']=='bubble'];need(len(bb)==1,'actual exact one completed visual section source click');b=bb[0]
 need(early['id']==b['id']=='rigaku-doc-cut' and early['tag']==b['tag']=='BUTTON' and early['type']==b['type']=='click' and early['view'] is b['view'] is None and early['phase']==1 and b['phase']==3 and early['trusted']is early['targetCurrent']is b['trusted']is b['targetCurrent']is True and x['ordinal']<early['ordinal']<b['ordinal']<z['ordinal'] and x['time']<=early['time']<=b['time']<=z['time'] and not any(e['hidden'] or e['defaultPrevented'] or e['targetDocument'] or e['targetWindow']for e in (early,b)) and all(early[k]==b[k]==x[k]==z[k]for k in ('documentToken','timeOrigin','url','writes')),'actual trusted exact native source cut early and same current bubble')
 source_authority(early['source'],old);source_authority(b['source'],end)
 need(not any(interval(N,x,z,k)for k in ('rafRequests','rafCallbacks','arms','hits')),'actual visual section no timer or ray command')
 A=x['camera'];B=z['camera'];keys=('scene','camera','context','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')
 need(all(A[k]==B[k]for k in keys)and A['currentCanvas'] is B['currentCanvas'] is True and all(abs(A['rect'][k]+A['scroll'][i]-B['rect'][k]-B['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual visual source section rigid same camera and pure scroll translation')
 ff=interval(N,x,z,'frames');new=[f for f in ff if f['source']['serial']==end['serial']];need(new and early['ordinal']<new[0]['ordinal']<new[0]['afterOrdinal']<b['ordinal'] and z['camera']['renderOrdinal']==new[-1]['ordinal'],'actual first completed source new cut render before same native click bubble')
 afterEarly=0;seen=False
 for f in ff:
  src=f['source'];target=src['serial']==end['serial'];need(not seen or target,'no prior source pose reversal after committed cut')
  source_authority(src,end if target else old);need(f['raf'] is None and f['scene']==A['scene'] and f['camera']==A['camera'] and f['context']==A['context'] and f['currentCanvas'] is True and near(f['cameraMatrix'],A['matrix']) and near(f['projection'],A['projection']) and f['backingAfter']==A['backing'] and not f['nativeLost'] and not f['nativeLostAfter'],'actual source current native section frame unchanged optics, no synthetic timer')
  native_frame_viewport(f);need(f['ordinal']<f['afterOrdinal'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears'],'actual source rendered cut/old frame completed')
  if not target and f['ordinal']>early['ordinal']:
   afterEarly+=1;need(afterEarly==1 and src['lastFrame']==early['source']['lastFrame'] and src['lastFrame'] is not None and all(src['lastFrame'][k]==frame_lease(f)[k]for k in ('width','height','ratio','w','h')) and any(src['lastFrame'][k]!=frame_lease(f)[k]for k in ('x','y')) and f['afterOrdinal']<new[0]['ordinal'],'actual source witness may redraw exactly one prior display only at translated current canvas rectangle')
  if target:need(early['ordinal']<f['ordinal'],'actual source new cut starts only after exact native trigger')
  seen|=target
 need(b['source']['lastFrame']==frame_lease([f for f in new if f['afterOrdinal']<b['ordinal']][-1]) and end['lastFrame']==frame_lease(new[-1]),'actual source visual cut native latest completed viewport publication')
 return True
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'rigaku-doc-'+a['control'])
  if a['control']=='cut':native_cut_action(a,x,z,N,E,early)
  else:motion_check(a['control'],x,z,N,early,E=E)
 elif k in ('view','reset'):
  target=a['target'];need(k!='reset' or target=='overview','exact source reset view only')
  control='rigaku-doc-reset' if k=='reset' else 'rigaku-doc-view-'+target;eventView=None if k=='reset' else target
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
def map_palettes(E):
 need(E['source']['embedded']==[],'exact no embedded image or source texture in both original Rigaku GLBs')
 return True
def opaque_row(row):
 return bool(row['material'])and all(not m['transparent']and m['opacity']==1 and m['map']is None for m in row['material'])
def raster_owner(ray,rows,source,c):
 v=ray['renderSurface'];depth=ray['renderDepth']
 if v is None:need(depth is None,'exact source visual no-hit has no rendered depth');return None
 need(num(depth)and .001<=depth<=12 and c['near']==.001 and c['far']==12 and isinstance(v['world'],list)and len(v['world'])==3 and all(num(x)for x in v['world']),'actual exact independent display source intersection inside camera clip, not native raw ray')
 predicted=-sum((v['world'][k]-c['position'][k])*c['matrix'][8+k]for k in range(3));exact(depth,predicted,'exact independently derived source visual camera-space depth')
 row=rows[tuple(v['path'])]
 if not opaque_row(row):return None
 # Current Rigaku explicitly assigns the same clipping interval to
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

GLASS_MAT=[{'name':'Inert smoke documentary sheet','color':'75868d','metalness':0,'roughness':.23,'transparent':True,'opacity':.20,'depthWrite':False,'side':2,'map':None}]
GLASS_PATHS={'enclosure':{(0,17,41,6):'Left front fixed panel retained smoke-transparent pane',(0,17,42,6):'Right front sliding panel retained smoke-transparent pane'},'side':{(0,17,32):'Fixed smoked side documentary sheet 610'},'rear':{(0,17,27):'Fixed smoked side documentary sheet -610'}}
def srgb_linear(r):
 v=r/255
 return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def map_tone(v):
 A=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777));B=((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602))
 v=[x*1.15/.6 for x in v];a=[sum(x*y for x,y in zip(v,r))for r in A];f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a];out=[max(0,min(1,sum(x*y for x,y in zip(f,r))))for r in B]
 return tuple(round(255*(12.92*x if x<=.0031308 else 1.055*x**.41666-.055))for x in out)
def source_shader_rgb(color,metal,rough,N,V,linear=None):
 B=[srgb_linear(x)for x in bytes.fromhex(color)] if linear is None else list(linear);F0=[.04*(1-metal)+b*metal for b in B];lam=[b*(1-metal)/math.pi for b in B]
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
 # Known source opacity and Three DoubleSide two-pass ordering. Source
 # output may composite encoded channels or linearized framebuffer values.
 # The one-pass adjacent alternative is retained only as a finite material
 # source-over model, never to permit an unchanged, opaque or tinted image.
 out=[]
 for G in ((shades[0],),(shades[1],shades[0])):
  e=tuple(back);l=[srgb_linear(k)for k in back]
  for shade in G:
   e=tuple(.8*a+.2*b for a,b in zip(e,shade))
   l=[.8*a+.2*srgb_linear(b)for a,b in zip(l,shade)]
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
def exact_glass_ray(q,z,path,backpath,rows):
 need(q['renderSurface'] and tuple(q['renderSurface']['path'])==path and q['hit'] and tuple(q['hit']['path'])==backpath and z['renderSurface'] and tuple(z['renderSurface']['path'])==backpath and z['hit'] and tuple(z['hit']['path'])==backpath and q['hit']['face']==z['hit']['face']and near(q['hit']['world'],z['hit']['world'],1e-8)and near(q['direction'],z['direction'],1e-8),'exact same source camera ray, two transparent pane surfaces and same opaque source backing after visual cut')
 def unique(q):
  result=[]
  for v in q['layers']:
   if result and result[-1]['path']==v['path']and near(result[-1]['world'],v['world'],1e-9):continue
   result.append(v)
  return result
 G=unique(q);C=unique(z);need(len(G)>=3 and [tuple(v['path'])for v in G[:3]]==[path,path,backpath] and C and tuple(C[0]['path'])==backpath,'exact two actual indexed source glass layers and same opaque source, no intermediate foreign sheet')
 N=G[0]['rawWorldNormal'];N2=G[1]['rawWorldNormal'];F=G[0]['worldNormal'];F2=G[1]['worldNormal'];V=[-v for v in q['direction']];need(len(N)==len(N2)==len(F)==len(F2)==3 and near(N,[-v for v in N2],1e-8) and near(F,F2,1e-8) and near(sum(k*k for k in F),1,1e-8)and sum(a*b for a,b in zip(F,V))>0 and math.dist(G[0]['world'],G[1]['world'])>.003,'exact indexed opposite glass normals, separated physical source sheet thickness and face-oriented native shading normal')
 need(near(q['hit']['worldNormal'],z['hit']['worldNormal'],1e-8)and near(sum(x*x for x in z['hit']['worldNormal']),1,1e-8),'actual same independent opaque backing source face and normal')
 base=rows[backpath];need(opaque_row(base)and len(base['material'])==1,'actual source opaque backing material, not glass or texture credit');m=base['material'][0]
 B=source_shader_rgb(m['color'],m['metalness'],m['roughness'],z['hit']['worldNormal'],V);G1=[source_shader_rgb('75868d',0,.23,n,V)for n in (F,F2)]
 return B,G1
@functools.lru_cache(maxsize=30)
def _glass_probe_cached(payload):return oracle(['--glass-probes'],json.loads(payload))
def glass_probes(c,r,view):
 return _glass_probe_cached(json.dumps(dict(asset='physical',pose=ZERO,view=view,width=r['width'],height=r['height'],camera={k:c[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom')},rect={k:r[k]for k in ('x','y','width','height')}),sort_keys=True,separators=(',',':')))
@functools.lru_cache(maxsize=60)
def _glass_control_cached(payload):return oracle(['--layers'],json.loads(payload))
def control_shades(c,r,v,p,rows):
 points=p['points'];coords=p['pixels'];need(near(points,[[u+.5-r['x'],w+.5-r['y']]for u,w in coords],1e-9),'exact registered source exterior control coordinates')
 def rays(pose):return _glass_control_cached(json.dumps(dict(asset='physical',pose=pose,view=v,width=r['width'],height=r['height'],camera={k:c[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom')},points=points),sort_keys=True,separators=(',',':')))
 A=rays(ZERO);B=rays(CUT);need(len(A)==len(B)==25,'exact source exterior native controls independent ray roster')
 result=[]
 for a,b in zip(A,B):
  if p['path'] is None:need(p['controlNormal'] is None and a['renderSurface'] is b['renderSurface'] is None and a['hit'] is b['hit'] is None,'exact independent native true matte exterior control ray in both poses');result.append(None);continue
  path=tuple(p['path']);need(raster_owner(a,rows,{},c)==raster_owner(b,rows,{},c)==path and a['hit']['face']==b['hit']['face'] and near(a['hit']['world'],b['hit']['world'],1e-8)and near(a['hit']['worldNormal'],b['hit']['worldNormal'],1e-8)and near(a['hit']['worldNormal'],p['controlNormal'],1e-7)and near(a['direction'],b['direction'],1e-8),'exact same source exterior opaque backing and actual face under unchanged pane-independent control')
  row=rows[path];need(len(row['material'])==1,'exact stationary source control one material');m=row['material'][0];result.append(source_shader_rgb(m['color'],m['metalness'],m['roughness'],a['hit']['worldNormal'],[-u for u in a['direction']]))
 return result
def glass_control_roster(R,v,r,rows,prior):
 # Independently ray-derived current CSS exterior controls must span
 # true matte and a physically present stationary source object. The
 # exact source helper path is the authority, not a guessed pixel/width
 # table; join that actual typed native row and independent counterpart.
 controls=R['controls'];need(v in GLASS_PATHS and type(controls)is list and len(controls)==2 and collections.Counter(q['path'] is None for q in controls)=={True:1,False:1},'exact one true matte and one stationary opaque source exterior control')
 q=next(p for p in controls if p['path'] is not None);m=next(p for p in controls if p['path'] is None)
 need(ints(q['path']) and bool(q['path']) and m['name'] is m['controlNormal'] is None and len(q['controlNormal'])==3 and all(num(k)for k in q['controlNormal']) and near(sum(k*k for k in q['controlNormal']),1,1e-7),'exact actual source native exterior row and independent normal or true matte')
 path=tuple(q['path']);row=rows[path];need(row==prior[path] and q['name']==row['name'] and row['visible'] is row['ancestorVisible'] is True and opaque_row(row),'exact stationary same native source opaque row/material/geometry across pair')
 return q
def source_glass_pair(glazed,x,g,bare,z,h):
 a=x['source'];b=z['source'];c=x['camera'];d=z['camera'];r=c['rect'];v=a['view'];need(v in GLASS_PATHS and a['asset']==b['asset']=='physical' and b['view']==v and a['pose']==a['displayPose']==ZERO and b['pose']==b['displayPose']==CUT and x['theme']==z['theme']in ('light','dark') and x['ordinal']<z['ordinal'] and b['serial']==a['serial']+1 and all(a[k]==b[k]for k in ('active','physical','roots','selected','anchor','labelOn','generation','target'))and a['selected'] is a['anchor'] is None and not x['layout']['label']['visible'] and not z['layout']['label']['visible'] and all(x[k]==z[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes')),'actual same native source document exact seated pane then visual cut, no source label overlay or foreign peer')
 for k in ('scene','camera','context','rect','scroll','backing','pixelRatio','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom'):exact(c[k],d[k],'actual identical source glass pair camera, viewport, backing and context '+k)
 need(glazed.size==bare.size and c['currentCanvas'] is d['currentCanvas'] is True and not c['nativeLost'] and not d['nativeLost'],'exact actual same current native graphics and viewport')
 rows={tuple(q['path']):q for q in g['meshes']};old={tuple(q['path']):q for q in h['meshes']};need(set(rows)==set(old),'actual retained exact physical source mesh roster in both pane states')
 for path,name in GLASS_PATHS[v].items():
  q=rows[path];p=old[path];need(q['name']==p['name']==name and q['owner']==('door'if v=='enclosure'else'frame') and q['material']==p['material']==GLASS_MAT and q['visible'] is p['visible'] is True and q['ancestorVisible'] is True and p['ancestorVisible'] is False and all(q[k]==p[k]for k in ('path','uuid','parentUUID','matrix','position','normal','uv','index'))and not opaque_row(q),'actual same retained exact transparent source pane, cut hides only ancestor, no opaque credit')
 R=glass_probes(c,r,v);need(R['view']==v and R['width']==r['width'] and R['height']==r['height'] and R['rect']=={k:r[k]for k in ('x','y','width','height')},'exact independently source-derived native glass and control probe viewport')
 stationary=glass_control_roster(R,v,r,rows,old);patches=R['patches'];roster=collections.Counter(tuple(p['path'])for p in patches);limit=2 if v=='rear' and r['width']==253 and r['height']==458 else 3
 need(set(roster)==set(GLASS_PATHS[v]) and all(limit<=n<=3 for n in roster.values()) and len(R['controls'])==2,'all actual four source sheets have three dense distributed source-only patches (two minimum only for exact narrow253 rear projection) and paired exterior controls')
 seen=set();count=collections.Counter();world={}
 for p in patches:
  path=tuple(p['path']);backpath=tuple(p['backingPath']);need(p['name']==GLASS_PATHS[v][path] and p['backingName']==rows[backpath]['name'] and rows[backpath]==old[backpath] and p['subpixelPairs']==100,'exact source indexed same opaque backing and 100 fixed independently source-proved corners, no raster-adaptive selection')
  X,Y=p['center'];pts=[tuple(t)for t in p['pixels']];want=[(X+i,Y+j)for j in range(-2,3)for i in range(-2,3)]
  need((pts==want or sorted(pts)==sorted(want)) and near(p['points'],[[u+.5-r['x'],w+.5-r['y']]for u,w in pts],1e-9),'exact 25 contiguous registered source glass pixels')
  need(len(set(pts))==25 and not seen.intersection(pts) and all(0<=u<bare.width and 0<=w<bare.height for u,w in pts) and len(p['closed'])==len(p['cut'])==25,'exact disjoint complete native paired source glass pixel region')
  seen.update(pts);world.setdefault(path,[]).append(p['sourceWorld']);good={}
  for pt,q,z0 in zip(pts,p['closed'],p['cut']):
   B,G=exact_glass_ray(q,z0,path,backpath,rows);need(near(q['layers'][0]['rawWorldNormal'],p['paneNormal'],1e-7) and near(z0['hit']['worldNormal'],p['backingNormal'],1e-7),'exact source helper flat independently indexed glass/backing normals over each dense source patch');need(raster_owner(q,rows,a,c) is None and raster_owner(z0,old,b,d)==backpath,'actual independent renderer clip and opaque behind glass proof, no opaque pane credit');bp=bare.getpixel(pt);gp=glazed.getpixel(pt)
   good[pt]=glass_color_pair(bp,gp,B,G)
  need(sum(good.values())>=20 and all(sum(good[(X+i,Y+j)]for i in range(-2,3))>=3 for j in range(-2,3)) and all(sum(good[(X+i,Y+j)]for j in range(-2,3))>=3 for i in range(-2,3)),'actual dense signed source-specific transparent contribution in every patch and row/column, no arbitrary actual color or sparse markers')
  count[path]+=sum(good.values())
 for path,points in world.items():need(len(points)==roster[path] and all(math.dist(a,b)>=.02-1e-9 for i,a in enumerate(points)for b in points[i+1:]),'actual independently distributed glass patch source world centers, not one sampled spot')
 for p in R['controls']:
  X,Y=p['center'];pts=[tuple(t)for t in p['pixels']];need(set(pts)=={(X+i,Y+j)for i in range(-2,3)for j in range(-2,3)}and not seen.intersection(pts) and p['subpixelPairs']==100 and all(0<=u<bare.width and 0<=w<bare.height for u,w in pts),'exact disjoint paired source exterior control pixels');seen.update(pts)
  path=p['path'];shades=control_shades(c,r,v,p,rows)
  if path is None:
   need(p['name'] is None and all(k is None for k in shades) and all(distance(glazed.getpixel(pt),matte_rgb(x['theme']))<=3 and distance(bare.getpixel(pt),matte_rgb(x['theme']))<=3 and glazed.getpixel(pt)==bare.getpixel(pt) for pt in pts),'actual same independent true native matte outside source pane, no whole-frame tint')
  else:
   path=tuple(path);need(rows[path]==old[path] and p['name']==rows[path]['name'] and opaque_row(rows[path]) and all(glazed.getpixel(pt)==bare.getpixel(pt) and distance(bare.getpixel(pt),shade)<=2 for pt,shade in zip(pts,shades)),'actual stationary opaque source exterior controls retain exact paired native source shader pixels')
 need(set(count)==set(GLASS_PATHS[v]) and all(20*roster[path]<=n<=25*roster[path] for path,n in count.items()),'complete current independent source transparent pane coverage')
 return {GLASS_PATHS[v][k]:n for k,n in count.items()}
@functools.lru_cache(maxsize=1)
def rigaku_original_box():
 # Literal pinned user-supplied original indexed GLB. It has POSITION only,
 # no authored NORMAL; recover each source flat triangle normal geometrically.
 b=(HERE.parents[2]/'public/equipment/05-12/dmax-b.glb').read_bytes()
 need(len(b)==45876 and SHA(b)==FIRST_DIGESTS[45876] and struct.unpack_from('<4sII',b,0)==(b'glTF',2,len(b)),'exact original metric Rigaku direct GLB for source flat shading')
 n,kind=struct.unpack_from('<I4s',b,12);need(kind==b'JSON','exact direct GLB JSON chunk');g=json.loads(b[20:20+n],object_pairs_hook=unique_pairs);m,kind=struct.unpack_from('<I4s',b,20+n);raw=b[28+n:28+n+m];need(kind==b'BIN\0' and len(raw)==m and 28+n+m==len(b),'exact direct GLB binary chunk')
 a,j=g['accessors'][:2];v,w=g['bufferViews'][:2]
 need((a['bufferView'],a['componentType'],a['count'],a['type'],j['bufferView'],j['componentType'],j['count'],j['type'])==(0,5126,8,'VEC3',1,5123,36,'SCALAR') and v==dict(buffer=0,byteOffset=0,byteLength=96) and w==dict(buffer=0,byteOffset=96,byteLength=72),'exact direct shared original unit cube indexed position bytes')
 coords=struct.unpack('<24f',raw[:96]);ix=struct.unpack('<36H',raw[96:168]);return g,[coords[k:k+3]for k in range(0,24,3)],ix,SHA(raw[:96]),SHA(struct.pack('<36I',*ix))
def rigaku_original_flat(row,hit):
 g,p,ix,ph,ih=rigaku_original_box();path=tuple(row['path'])
 original={(0,18):(19,'Console_inset',2,16), (0,30):(31,'Console_scan_key',7,23)}
 if path not in original:return None
 n,name,mesh,mi=original[path];node=g['nodes'][n];pr=g['meshes'][mesh]['primitives'];need(g['scenes'][g['scene']]['nodes']==[0]and g['nodes'][0]['children'][path[1]]==n and node['name']==row['name']==row['originalName']==name and node['mesh']==mesh and pr==[dict(attributes={'POSITION':0},indices=1,material=mi)] and row['position']==dict(count=8,itemSize=3,bytes=96,sha256=ph) and row['index']==dict(count=36,itemSize=1,bytes=144,sha256=ih)and row['normal'] is row['uv'] is None and hit['rawWorldNormal'] is hit['worldNormal'] is None,'exact original position-only named source face, native typed row and no stored normal')
 face=hit['face'];inds=list(ix[3*face:3*face+3]);need(face==2 and hit['triangle']==inds==[4,5,6],'exact original direct source indexed face 2')
 M=row['matrix'];Q=[tuple(sum(M[j*4+k]*p[ii][j]for j in range(3))+M[12+k]for k in range(3))for ii in inds];a=[Q[1][k]-Q[0][k]for k in range(3)];b=[Q[2][k]-Q[0][k]for k in range(3)];normal=[a[(k+1)%3]*b[(k+2)%3]-a[(k+2)%3]*b[(k+1)%3]for k in range(3)];size=math.sqrt(sum(k*k for k in normal));need(size>0,'exact nonzero direct source indexed face area');normal=[x/size for x in normal];need(near(normal,[0,0,1],1e-9),'exact source original front flat +Z geometric normal')
 mat=g['materials'][mi]['pbrMetallicRoughness'];want={'Console_inset':([.17,.23,.27,1],.38,.54),'Console_scan_key':([.13,.55,.19,1],.07,.53)}[name];need((mat['baseColorFactor'],mat['metallicFactor'],mat['roughnessFactor'])==want and row['material'][0]['metalness']==want[1] and row['material'][0]['roughness']==want[2],'exact original source raw linear material factors')
 return normal,mat['baseColorFactor'][:3]

RIGAKU_SHADE_PROFILES=json.loads("[{\"case\":\"desktop\",\"image\":\"dark-physical-rear-cut\",\"view\":\"rear\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[78.5,156.03125,1268,688],\"V\":[-0.5920359457597797,0.20193474118938232,-0.7802024091407951],\"row\":{\"path\":[0,18,16],\"name\":\"Observed central lower charcoal instrument base\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[0,0,-1],\"faces\":[104,105],\"pts\":{\"rgb\":[38,39,37],\"points\":[586477,587477,588477,589477,590477,591477,592477,593477,594477,595477,596477,597477,598477,599477,600477,601477,602477,603477,604477,605477,606477,607477,608477,609477,610477,611477,612477,613477,614477,615477,616477,617477,618477,619477,620477,621477,622477,623477,624477,625477,626477,627477,628477,629477,630477,631477,632477,633477,634477,635477,636477,637477,638477,639477,640477,641477,642477,643477,644477,645477,646477,647477,648477,649477,586476,586478,589476,589478,592476,592478,595476,595478,598476,598478,601476,601478,604476,604478,607476,607478,610476,610478,613476,613478,616476,616478,619476,619478,622476,622478,625476,625478,628476,628478,631476,631478,634476,634478,637476,637478,640476,640478,643476,643478,646476,646478,649476,649478]}},{\"case\":\"desktop\",\"image\":\"dark-physical-controls\",\"view\":\"controls\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":0},\"theme\":\"dark\",\"rect\":[78.5,156.03125,1268,688],\"V\":[0.26696436896185216,0.12346425177140431,0.9557649314760023],\"row\":{\"path\":[0,13,0],\"name\":\"Continuous dark charcoal lower front control fascia\",\"owner\":\"controls\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[0,0,1],\"faces\":[8,9],\"pts\":{\"rgb\":[40,41,37],\"points\":[839339,840339,841339,842339,843339,844339,845339,846339,847339,848339,849339,850339,851339,852339,853339,854339,855339,856339,857339,858339,859339,860339,861339,862339,863339,864339,865339,866339,867339,868339,869339,870339,871339,872339,873339,874339,875339,876339,877339,878339,879339,880339,881339,882339,883339,884339,885339,886339,887339,888339,889339,890339,891339,892339,893339,894339,895339,896339,897339,898339,899339,900339,901339,902339,903339,839338,839340,842338,842340,845338,845340,848338,848340,851338,851340,854338,854340,857338,857340,860338,860340,863338,863340,866338,866340,869338,869340,872338,872340,875338,875340,878338,878340,881338,881340,884338,884340,887338,887340,890338,890340,893338,893340,896338,896340,899338,899340,902338,902340,904339,905339,906339,907339,908339,909339,910339,911339,912339,913339,914339,915339,916339,917339,918339,919339,920339,921339,922339,923339,924339,925339,926339,927339,928339,929339,930339,931339,932339,933339,934339,935339,936339,937339,938339,939339,940339,941339,942339,943339,944339,945339,946339,947339,948339,949339,950339,951339,952339,953339,954339,955339,956339,957339,958339,959339,960339,961339,962339,963339,964339,965339,966339,903338,903340,906338,906340,909338,909340,912338,912340,915338,915340,918338,918340,921338,921340,924338,924340,927338,927340,930338,930340,933338,933340,936338,936340,939338,939340,942338,942340,945338,945340,948338,948340,951338,951340,954338,954340,957338,957340,960338,960340,963338,963340,966338,966340,967339,968339,969339,970339,971339,972339,973339,974339,975339,976339,977339,978339,979339,980339,981339,982339,983339,984339,985339,986339,987339,988339,989339,990339,991339,992339,993339,994339,995339,996339,997339,998339,999339,1000339,1001339,1002339,1003339,1004339,1005339,1006339,1007339,1008339,1009339,1010339,1011339,1012339,1013339,1014339,1015339,1016339,1017339,1018339,1019339,1020339,1021339,1022339,1023339,1024339,1025339,1026339,1027339,1028339,1029339,1030339,969338,969340,972338,972340,975338,975340,978338,978340,981338,981340,984338,984340,987338,987340,990338,990340,993338,993340,996338,996340,999338,999340,1002338,1002340,1005338,1005340,1008338,1008340,1011338,1011340,1014338,1014340,1017338,1017340,1020338,1020340,1023338,1023340,1026338,1026340,1029338,1029340,1031339,1032339,1033339,1034339,1035339,1036339,1037339,1038339,1039339,1040339,1041339,1042339,1043339,1044339,1045339,1046339,1047339,1048339,1049339,1050339,1051339,1052339,1053339,1054339,1055339,1056339,1057339,1058339,1059339,1060339,1061339,1062339,1063339,1064339,1065339,1066339,1067339,1068339,1069339,1070339,1071339,1072339,1073339,1074339,1075339,1076339,1077339,1078339,1079339,1080339,1081339,1082339,1083339,1084339,1085339,1086339,1087339,1088339,1089339,1090339,1091339,1092339,1093339,1030338,1030340,1033338,1033340,1036338,1036340,1039338,1039340,1042338,1042340,1045338,1045340,1048338,1048340,1051338,1051340,1054338,1054340,1057338,1057340,1060338,1060340,1063338,1063340,1066338,1066340,1069338,1069340,1072338,1072340,1075338,1075340,1078338,1078340,1081338,1081340,1084338,1084340,1087338,1087340,1090338,1090340,1093338,1093340,1030661,1031661,1032661,1033661,1034661,1035661,1036661,1037661,1038661,1039661,1040661,1041661,1042661,1043661,1044661,1045661,1046661,1047661,1048661,1049661,1050661,1051661,1052661,1053661,1054661,1055661,1056661,1057661,1058661,1059661,1060661,1061661,1062661,1063661,1064661,1065661,1066661,1067661,1068661,1069661,1070661,1071661,1072661,1073661,1074661,1075661,1076661,1077661,1078661,1079661,1080661,1081661,1082661,1083661,1084661,1085661,1086661,1087661,1088661,1089661,1090661,1091661,1092661,1093661,1030660,1030662,1033660,1033662,1036660,1036662,1039660,1039662,1042660,1042662,1045660,1045662,1048660,1048662,1051660,1051662,1054660,1054662,1057660,1057662,1060660,1060662,1063660,1063662,1066660,1066662,1069660,1069662,1072660,1072662,1075660,1075662,1078660,1078662,1081660,1081662,1084660,1084662,1087660,1087662,1090660,1090662,1093660,1093662]}},{\"case\":\"desktop\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[78.5,156.03125,1268,688],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,32,7],\"name\":\"Fixed inert blind end cap at documentary reference\",\"owner\":\"source\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"black\",\"color\":\"202426\",\"side\":0,\"metalness\":0.1,\"roughness\":0.7,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"curve\",\"paired\":true,\"normal\":null,\"faces\":null,\"pts\":[[142371,[40,41,37],[118,118,118,118,118,118,118,118,118,118,118,118,118,118,118,118,118,118,118,118],[[-2.6711627997607845e-17,0.43623398712270667,0.8998332670439709],[-2.662036430349308e-17,0.43474353765657814,0.9005543051176],[-2.747158577744882e-17,0.44864504147384315,0.893710035056636]],[[-2.703137219993511e-17,-2.6390945790573755e-17],[0.4309968484244744,0.44145580704157444],[0.897282993502759,0.9023534322249628]],0.013668962256168593,[40,41,37]],[142372,[40,40,36],[119,119,119,119,118,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119],[[-2.5946349683579243e-17,0.4237360418543626,0.9057857179452532],[-2.585447879770336e-17,0.4222356761943366,0.9064860913156425],[-2.5176189522520027e-17,0.41115836997489413,0.911563927982886]],[[-2.626827482645422e-17,-2.5623563881808313e-17],[0.41846454884735595,0.4289934792351527],[0.903307585916181,0.9082331316121313]],0.013707032000487118,[40,40,36]],[142373,[39,40,36],[119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119],[[-2.5176189522520027e-17,0.41115836997489413,0.911563927982886],[-2.5083764494607475e-17,0.4096489544888524,0.9122432428284629],[-2.5946349683579243e-17,0.4237360418543626,0.9057857179452532]],[[-2.550011034214554e-17,-2.4851486846190445e-17],[0.4058555720315052,0.4164483992297209],[0.9091593538973258,0.9139372268657076]],0.013707032000487118,[39,40,36]],[142374,[39,39,36],[119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119],[[-2.4401594460794225e-17,0.3985082706734689,0.917164738858206],[-2.4308669242404435e-17,0.39699068645737523,0.9178226380222392],[-2.362301840877417e-17,0.3857931568701349,0.9225853023499646]],[[-2.4727322381413198e-17,-2.407516471362315e-17],[0.3931772675241008,0.40382781212603824],[0.9148350114383998,0.9194626889125418]],0.013713571534152702,[39,39,36]],[142375,[38,39,35],[119,119,119,119,119,119,119,119,119,119,119,119,119,120,120,120,120,119,119,119],[[-2.362301840877417e-17,0.3857931568701349,0.9225853023499646],[-2.3529647696197305e-17,0.38426829718232847,0.9232214662693853],[-2.4401594460794225e-17,0.3985082706734689,0.917164738858206]],[[-2.39503620906321e-17,-2.3295125029288104e-17],[0.38043825134238096,0.3911390857046519],[0.9203315791790091,0.9248063240027888]],0.013713571534152702,[38,39,35]],[142376,[38,38,35],[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120],[[-2.2840760766442844e-17,0.37301792049929494,0.9278241379627831],[-2.2746862901990804e-17,0.37148445214195297,0.928439175076533],[-2.205351476036393e-17,0.36016121873084145,0.9328900774058619]],[[-2.3169765593738433e-17,-2.2510840062168542e-17],[0.3676299070080824,0.3783909765849292],[0.9256458657818893,0.929972177795244]],0.013725009903132742,[38,38,35]],[142377,[37,38,34],[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120],[[-2.205351476036393e-17,0.36016121873084145,0.9328900774058619],[-2.195902470861292e-17,0.358618079221326,0.9334843722610501],[-2.2840760766442844e-17,0.37301792049929494,0.9278241379627831]],[[-2.2384647849476494e-17,-2.1721543138204913e-17],[0.35473971120993886,0.3655690319683173],[0.930784230026351,0.9349650995040881]],0.013725009903132742,[37,38,34]],[142378,[37,37,34],[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,121],[[-2.12615124815324e-17,0.3472268411362476,0.9377811689272413],[-2.1166483346075103e-17,0.34567489772196036,0.9383543387680969],[-2.0465201697681655e-17,0.3342221003168632,0.9424943435691192]],[[-2.1594588473138005e-17,-2.0927676903470148e-17],[0.3417748929062399,0.3526663843783632],[0.9357491230717199,0.9397818483983015]],0.013743102651162797,[37,37,34]],[142379,[36,37,33],[121,120,120,120,120,121,121,121,121,121,121,121,121,121,121,121,121,121,121,120],[[-2.0465201697681655e-17,0.3342221003168632,0.9424943435691192],[-2.0369687585464087e-17,0.3326622366312087,0.9430460414632583],[-2.12615124815324e-17,0.3472268411362476,0.9377811689272413]],[[-2.0800031567907143e-17,-2.0129692567513785e-17],[0.32874282090745655,0.339690286569788],[0.9405373513104811,0.9444194818521099]],0.013743102651162797,[36,37,33]],[142380,[36,36,33],[121,121,121,121,121,121,121,121,121,121,121,121,121,121,121,121,121,121,121,121],[[-1.9665038001986908e-17,0.3211544366731972,0.9470268358421112],[-1.9569093869444357e-17,0.3195875502227923,0.9475567517265624],[-1.8861483510783318e-17,0.30803139713704314,0.9513761918283435]],[[-2.0001429597946048e-17,-1.9328048622855363e-17],[0.315650982963983,0.32664812784244107],[0.9451460207698217,0.9488753642886252]],0.013729672776217509,[36,36,33]],[141372,[40,40,36],[119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119,119],[[-2.585447879770336e-17,0.4222356761943366,0.9064860913156425],[-2.5946349683579243e-17,0.4237360418543626,0.9057857179452532],[-2.5083764494607475e-17,0.4096489544888524,0.9122432428284629]],[[-2.617665246895597e-17,-2.5531453820871426e-17],[0.4169602771622378,0.4274971723514952],[0.9040166854828929,0.9089247093509946]],0.013708310442680838,[40,40,36]],[143372,[40,40,37],[119,118,118,118,118,119,119,119,118,119,119,119,119,119,119,119,119,119,118,119],[[-2.6038150716803947e-17,0.42523526673403994,0.9050828514150678],[-2.6129881139924637e-17,0.42673333846322364,0.9043774974224158],[-2.5268551093615654e-17,0.4126667491325035,0.9108820747826862]],[[-2.635982468016788e-17,-2.5715606762071428e-17],[0.41996772338883487,0.4304886020421607],[0.9025960134588374,0.9075390412051698]],0.013705640677521336,[40,40,37]],[141375,[38,39,35],[119,119,119,119,119,119,119,119,119,120,120,119,119,120,120,120,120,119,119,119],[[-2.3529647696197305e-17,0.38426829718232847,0.9232214662693853],[-2.362301840877417e-17,0.3857931568701349,0.9225853023499646],[-2.4308669242404435e-17,0.39699068645737523,0.9178226380222392]],[[-2.3857171717993422e-17,-2.320159461224026e-17],[0.37891078385630794,0.38961717119132067],[0.9209769052005989,0.9254332055191223]],0.013712963422629398,[38,39,35]],[143375,[38,39,35],[119,119,119,119,119,119,119,119,119,119,119,119,119,120,120,119,119,119,119,119],[[-2.3716338736233887e-17,0.38731719370659845,0.921946523101663],[-2.3809607888379367e-17,0.38884039478681953,0.9213051326146134],[-2.4494462717868263e-17,0.4000249246407303,0.9165042605826652]],[[-2.404349930851399e-17,-2.3388577536456575e-17],[0.3819644464636185,0.3926601321349859],[0.9196836524760758,0.9241770185617804]],0.013714067071580016,[38,39,35]],[141378,[37,37,34],[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,121],[[-2.1166483346075103e-17,0.34567489772196036,0.9383543387680969],[-2.12615124815324e-17,0.3472268411362476,0.9377811689272413],[-2.0369687585464087e-17,0.3326622366312087,0.9430460414632583]],[[-2.1499779138878987e-17,-2.083243750650511e-17],[0.3402195156610308,0.3511180305899529],[0.9363312066756254,0.9403460433071293]],0.013743186028353283,[37,37,34]],[143378,[37,37,34],[120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120,120],[[-2.135647996745886e-17,0.34877777773731833,0.9372054533327352],[-2.1451385031186783e-17,0.3503276949065527,0.9366271970114157],[-2.0560660679918182e-17,0.3357810636616196,0.9419400603468733]],[[-2.1689333452935503e-17,-2.1022857375585426e-17],[0.3433293078356472,0.35421368717869045],[0.9351645116316577,0.9392150905842045]],0.013742906420623868,[37,37,34]]]},{\"case\":\"desktop\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[78.5,156.03125,1268,688],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,0],\"name\":\"Grounded lower circular drive platform\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"graphite\",\"color\":\"41494d\",\"side\":0,\"metalness\":0.24,\"roughness\":0.52,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"curve\",\"paired\":true,\"normal\":null,\"faces\":null,\"pts\":[[193798,[34,37,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5139436965708721,0,0.857823919435141],[-0.51198065449637,0,0.8589969787033415],[-0.5139436965708725,0,0.8578239194351408]],[[-0.514679184336334,-0.5129624910007441],[0,0],[0.8573828416821075,0.858411022078766]],0.0016181745331271813,[34,37,35]],[194798,[34,37,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.51198065449637,0,0.8589969787033415],[-0.5139436965708721,0,0.857823919435141],[-0.5119806544963696,0,0.8589969787033416]],[[-0.5127170908712533,-0.5109981909899305],[0,0],[0.8585576187586473,0.8595817871529261]],0.0016181745331271813,[34,37,35]],[195798,[34,38,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.510015104420474,0,0.8601654452853665],[-0.5080470778825751,0,0.8613293020993635],[-0.5100151044204744,0,0.8601654452853663]],[[-0.5107524776057059,-0.5090313987338395],[0,0],[0.8597278096116427,0.8607479509723337]],0.0016114969827589753,[34,37,35]],[196798,[34,38,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5080470778825751,0,0.8613293020993635],[-0.510015104420474,0,0.8601654452853665],[-0.5080470778825744,0,0.8613293020993638]],[[-0.5087853760381649,-0.5070621458258605],[0,0],[0.8608933970763762,0.8619094965658946]],0.0016114969827589753,[34,38,35]],[197798,[34,38,36],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5060766065294274,0,0.8624885322853046],[-0.5041037221126168,0,0.8636431192061949],[-0.5060766065294273,0,0.8624885322853046]],[[-0.5068158177754214,-0.5050904639654805],[0,0],[0.8620543642094916,0.8630664071849488]],0.0016047223513632192,[34,38,36]],[198798,[34,38,36],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5041037221126168,0,0.8636431192061949],[-0.5060766065294274,0,0.8624885322853046],[-0.5041037221126169,0,0.8636431192061947]],[[-0.5048438345300473,-0.5031163849557444],[0,0],[0.863210694290217,0.864218666304462]],0.0016047223513632192,[34,38,36]],[199798,[34,38,36],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5021284564860057,0,0.864793046449254],[-0.5001508416031741,0,0.865938297827066],[-0.5021284564860057,0,0.864793046449254]],[[-0.5028694581178517,-0.5011399407006938],[0,0],[0.8643623708215544,0.8653662576241954]],0.0015978519785266876,[34,38,36]],[200798,[34,38,36],[176,175,175,176,176,175,175,176,176,175,175,176,176,175,175,176,176,175,175,175],[[-0.5001508416031741,0,0.865938297827066],[-0.5021284564860057,0,0.864793046449254],[-0.5001508416031739,0,0.8659382978270661]],[[-0.5008927204553202,-0.49922086192977416],[0,0],[0.8655093775314445,0.8664747722894726]],0.0015978519785266876,[34,38,36]],[201798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4983009992959643,0,0.8670041027011599],[-0.496459412829036,0,0.868059935380875],[-0.4983009992959639,0,0.86700410270116]],[[-0.49899095469109955,-0.497380515263373],[0,0],[0.8666071931021949,0.8675324910551427]],0.0014785202273456255,[34,38,36]],[202798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.496459412829036,0,0.868059935380875],[-0.4983009992959643,0,0.8670041027011599],[-0.4964594128290364,0,0.8680599353808748]],[[-0.49715029751273043,-0.4955376949968261],[0,0],[0.8676644407159967,0.8685864337170093]],0.0014785202273456255,[34,38,36]],[203798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4946153647774048,0,0.8691119841114345],[-0.4927688792532292,0,0.8701602333131045],[-0.49461536477740503,0,0.8691119841114345]],[[-0.49530716973551936,-0.4936924251881744],[0,0],[0.8687179102612017,0.8696365846213112]],0.0014732510765091966,[34,38,36]],[204798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4927688792532292,0,0.8701602333131045],[-0.4946153647774048,0,0.8691119841114345],[-0.49276887925322915,0,0.8701602333131047]],[[-0.49346159543107404,-0.4918447300033032],[0,0],[0.8697675861025285,0.870682928262624]],0.0014732510765091966,[34,38,36]],[205798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4909199804757256,0,0.8712046675550544],[-0.4890686927695854,0,0.8722452715564865],[-0.4909199804757256,0,0.8712046675550547]],[[-0.49161359877864924,-0.48999463371436514],[0,0],[0.8708134527531745,0.8717254492849942]],0.0014678986760098267,[34,38,36]],[193797,[34,37,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5139436965708725,0,0.8578239194351407],[-0.5119806544963699,0,0.8589969787033414],[-0.5139436965708721,0,0.8578239194351409]],[[-0.5146791843363343,-0.5129624910007441],[0,0],[0.8573828416821074,0.858411022078766]],0.0016181745331276254,[34,37,35]],[193799,[34,37,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5139436965708725,0,0.8578239194351408],[-0.5119806544963696,0,0.8589969787033416],[-0.5139436965708721,0,0.857823919435141]],[[-0.5146791843363344,-0.5129624910007441],[0,0],[0.8573828416821074,0.858411022078766]],0.0016181745331276254,[34,37,35]],[196797,[34,38,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5080470778825747,0,0.8613293020993636],[-0.510015104420474,0,0.8601654452853664],[-0.508047077882575,0,0.8613293020993636]],[[-0.508785376038165,-0.5070621458258601],[0,0],[0.860893397076376,0.8619094965658948]],0.0016114969827591974,[34,38,35]],[196799,[34,38,35],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5080470778825744,0,0.8613293020993638],[-0.5100151044204744,0,0.8601654452853663],[-0.5080470778825751,0,0.8613293020993635]],[[-0.5087853760381645,-0.5070621458258605],[0,0],[0.8608933970763765,0.8619094965658946]],0.0016114969827596415,[34,38,35]],[199797,[34,38,36],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5021284564860056,0,0.8647930464492539],[-0.5001508416031737,0,0.8659382978270662],[-0.5021284564860056,0,0.8647930464492541]],[[-0.5028694581178516,-0.5011399407006938],[0,0],[0.8643623708215543,0.8653662576241952]],0.0015978519785272427,[34,38,36]],[199799,[34,38,36],[175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175,175],[[-0.5021284564860057,0,0.864793046449254],[-0.5001508416031739,0,0.8659382978270661],[-0.5021284564860057,0,0.864793046449254]],[[-0.5028694581178514,-0.5011399407006935],[0,0],[0.8643623708215544,0.8653662576241954]],0.0015978519785269096,[34,38,36]],[202797,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4964594128290364,0,0.8680599353808748],[-0.49830099929596416,0,0.8670041027011599],[-0.496459412829036,0,0.868059935380875]],[[-0.4971502975127304,-0.495537694996826],[0,0],[0.8676644407159968,0.8685864337170093]],0.0014785202273452924,[34,38,36]],[202799,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4964594128290364,0,0.8680599353808748],[-0.4983009992959639,0,0.86700410270116],[-0.496459412829036,0,0.868059935380875]],[[-0.49715029751273015,-0.495537694996826],[0,0],[0.867664440715997,0.8685864337170093]],0.0014785202273450704,[34,38,36]],[205797,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4909199804757256,0,0.8712046675550547],[-0.48906869276958537,0,0.8722452715564865],[-0.49091998047572527,0,0.8712046675550548]],[[-0.49161359877864913,-0.48999463371436514],[0,0],[0.8708134527531746,0.8717254492849942]],0.0014678986760096047,[34,38,36]],[205799,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4909199804757256,0,0.8712046675550547],[-0.48906869276958537,0,0.8722452715564865],[-0.4909199804757256,0,0.8712046675550544]],[[-0.49161359877864963,-0.48999463371436514],[0,0],[0.8708134527531745,0.8717254492849942]],0.0014678986760096047,[34,38,36]],[206798,[34,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4890686927695854,0,0.8722452715564865],[-0.4909199804757256,0,0.8712046675550544],[-0.48906869276958537,0,0.8722452715564865]],[[-0.48976320406356927,-0.48814216069819094],[0,0],[0.8718554948759495,0.8727641324830561]],0.0014678986760098267,[34,38,36]],[207798,[35,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.48721504056337994,0,0.8732820301877419],[-0.4853590483879516,0,0.8743149284713957],[-0.48721504056337994,0,0.873282030187742]],[[-0.48791043567563774,-0.4862873354346898],[0,0],[0.8728936972843883,0.8737989628031322]],0.0014624638453996086,[34,38,36]],[208798,[35,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4853590483879516,0,0.8743149284713957],[-0.48721504056337994,0,0.8732820301877419],[-0.4853590483879516,0,0.8743149284713957]],[[-0.4860553181075356,-0.4844301825052343],[0,0],[0.8739280449438515,0.8748299253443181]],0.0014624638453996086,[35,38,36]],[209798,[35,39,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.48350074087479605,0,0.8753439515833323],[-0.48164014275442907,0,0.8763690848538036],[-0.48350074087479605,0,0.8753439515833323]],[[-0.48419787595320346,-0.4825707265910338],[0,0],[0.874958522972607,0.8758570053595518]],0.0014569474273042893,[35,39,36]],[210798,[35,39,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.48164014275442907,0,0.8763690848538036],[-0.48350074087479605,0,0.8753439515833323],[-0.48164014275442885,0,0.8763690848538035]],[[-0.4823381339062161,-0.4807089924714983],[0,0],[0.8759851166428966,0.8768801882566608]],0.0014569474273042893,[35,39,36]],[211798,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4797772788547418,0,0.8773903137684729],[-0.47791217409934805,0,0.8784076239694384],[-0.4797772788547418,0,0.8773903137684729]],[[-0.4804761167581429,-0.4788450050225887],[0,0],[0.8770078113819828,0.8778994595993992]],0.0014513502870616701,[35,39,37]],[212798,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.47791217409934805,0,0.8784076239694384],[-0.4797772788547418,0,0.8773903137684729],[-0.4779121740993477,0,0.8784076239694387]],[[-0.47861184939689627,-0.4769787892151547],[0,0],[0.8780265927731817,0.8789148051084615]],0.0014513502870616701,[35,39,37]],[213798,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4760448535059171,0,0.8794210012562413],[-0.4741753421844958,0,0.8804304315868555],[-0.4760448535059169,0,0.8794210012562413]],[[-0.4767453568050707,-0.4751103701132644],[0,0],[0.8790414465568763,0.8799262106624833]],0.00145436426774892,[35,39,37]],[214798,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4741753421844958,0,0.8804304315868555],[-0.4760448535059171,0,0.8794210012562413],[-0.47417534218449603,0,0.8804304315868554]],[[-0.4748766640582681,-0.4732397728725226],[0,0],[0.8800523586315138,0.8809336622990198]],0.00145436426774892,[35,39,37]],[215798,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.47230366533582135,0,0.8814359010786594],[-0.4704298482496231,0,0.8824373960093921],[-0.47230366533582113,0,0.8814359010786598]],[[-0.4730057963234168,-0.4713670227383749],[0,0],[0.8810593150545826,0.8819371462155113]],0.001460958468655238,[35,39,37]],[216798,[35,39,37],[177,176,176,176,176,176,176,176,176,176,176,176,177,176,176,176,177,176,176,177],[[-0.4704298482496231,0,0.8824373960093921],[-0.47230366533582135,0,0.8814359010786594],[-0.470429848249623,0,0.8824373960093921]],[[-0.47113277885707155,-0.46949214504440645],[0,0],[0.8820623020435766,0.8829366487702286]],0.001460958468655238,[35,39,37]],[217798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.46855391630291376,0,0.8834349028180867],[-0.46667589495827044,0,0.8844284081059909],[-0.46855391630291365,0,0.8834349028180867]],[[-0.4692576370037161,-0.4676151652106272],[0,0],[0.8830613059769342,0.8839321564831985]],0.0014674735253256133,[35,39,37]],[218798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.46667589495827044,0,0.8844284081059909],[-0.46855391630291376,0,0.8834349028180867],[-0.4666758949582702,0,0.884428408105991]],[[-0.4673803961940425,-0.46573610874175075],[0,0],[0.8840563133949668,0.8849236560371139]],0.0014674735253256133,[35,39,37]],[219798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4647958097621084,0,0.8854178986374659],[-0.4629136863429417,0,0.8864033613408675],[-0.4647958097621084,0,0.8854178986374659]],[[-0.4655010819432305,-0.46385500122545936],[0,0],[0.8850473110007632,0.8859111342782239]],0.001473908383443634,[35,39,37]],[220798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4629136863429417,0,0.8864033613408675],[-0.4647958097621084,0,0.8854178986374659],[-0.46291368634294183,0,0.8864033613408675]],[[-0.46361971984921047,-0.4619718683306619],[0,0],[0.8860342856610796,0.886894578217207]],0.001473908383443634,[35,39,37]],[221798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4610295504096388,0,0.8873847833094088],[-0.45914342774966443,0,0.8883621518020052],[-0.4610295504096389,0,0.8873847833094088]],[[-0.4617363355909228,-0.4600867358057465],[0,0],[0.8870172244072078,0.8878739750300227]],0.0014802620106033615,[35,39,37]],[222798,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45914342774966443,0,0.8883621518020052],[-0.4610295504096388,0,0.8873847833094088],[-0.4591434277496643,0,0.8883621518020052]],[[-0.4598509549265661,-0.4581996294768165],[0,0],[0.8879961144358264,0.8888493120587472]],0.0014802620106033615,[35,39,37]],[223798,[36,40,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4572553442273199,0,0.8893354542440974],[-0.4553653257819683,0,0.8903046782284602],[-0.45725534422732006,0,0.8893354542440975]],[[-0.45796360369183425,-0.456310575245926],[0,0],[0.8889709431098346,0.8898205768123886]],0.0014865333967674088,[36,40,37]],[224798,[36,40,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4553653257819683,0,0.8903046782284602],[-0.4572553442273199,0,0.8893354542440974],[-0.4553653257819681,0,0.8903046782284602]],[[-0.45607430779815034,-0.45441959908930185],[0,0],[0.889941697959163,0.8907877569676842]],0.0014865333967674088,[36,40,37]],[225798,[36,40,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4534733984262539,0,0.8912698115159876],[-0.45157958824431904,0,0.8922308420364605],[-0.453473398426254,0,0.8912698115159875]],[[-0.4541830932308879,-0.45252672705556146],[0,0],[0.8909083666815698,0.8917508403698767]],0.0014927215547164696,[36,40,37]],[226798,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45157958824431904,0,0.8922308420364605],[-0.4534733984262539,0,0.8912698115159876],[-0.45157958824431926,0,0.8922308420364604]],[[-0.4522899860475871,-0.4506319852639202],[0,0],[0.8918709371434151,0.8927098150334732]],0.0014927215547164696,[36,40,38]],[227798,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.44968392139000307,0,0.893187757889297],[-0.4477864240850474,0,0.8941405473442786],[-0.44968392139000385,0,0.8931877578892966]],[[-0.45039501237616153,-0.44873539990239397],[0,0],[0.8928293973804161,0.8936646691429838]],0.0014988255204740897,[36,40,38]],[228798,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4477864240850474,0,0.8941405473442786],[-0.44968392139000307,0,0.893187757889297],[-0.4477864240850475,0,0.8941405473442785]],[[-0.44849819841310096,-0.44683699722599324],[0,0],[0.8937837355983843,0.8946153910536401]],0.0014988255204740897,[36,40,38]],[229798,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.44588712261727875,0,0.8950891988422629],[-0.44398604333880026,0,0.8960337009958704],[-0.44588712261727886,0,0.8950891988422628]],[[-0.4465995704216627,-0.4449368035549115],[0,0],[0.8947339401739416,0.8955619692920966]],0.0015048443537291067,[36,40,38]],[230798,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.44398604333880026,0,0.8960337009958704],[-0.44588712261727875,0,0.8950891988422629],[-0.44398604333880104,0,0.8960337009958702]],[[-0.4446991547300595,-0.44303484527270476],[0,0],[0.8956799996552176,0.8965043925571089]],0.0015048443537291067,[36,40,38]],[231798,[36,40,38],[178,177,177,178,178,177,177,178,178,177,177,178,178,177,177,178,178,178,178,178],[[-0.44209609921562804,0,0.8969676912009293],[-0.4403107868495457,0,0.8978454271108885],[-0.4420960992156285,0,0.8969676912009291]],[[-0.4427969777296411,-0.44120368929844733],[0,0],[0.8966219027625276,0.8974069893584734]],0.001416131557546274,[36,40,38]],[232798,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4403107868495457,0,0.8978454271108885],[-0.44209609921562804,0,0.8969676912009293],[-0.4403107868495459,0,0.8978454271108884]],[[-0.4409805097609701,-0.4394173944336352],[0,0],[0.8975166795168518,0.8982830029946881]],0.001416131557546274,[36,40,38]],[233798,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4385235146202582,0,0.898719715553796],[-0.43673430310321887,0,0.8995905449108198],[-0.4385235146202586,0,0.8987197155537958]],[[-0.4391939700733259,-0.4376291499837544],[0,0],[0.8983922621278695,0.8991555633395683]],0.001422014660741211,[36,40,38]],[234798,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.43673430310321887,0,0.8995905449108198],[-0.4385235146202582,0,0.898719715553796],[-0.43673430310321903,0,0.8995905449108197]],[[-0.4374054833731489,-0.4358389765624697],[0,0],[0.8992643899961245,0.9000246588338449]],0.001422014660741211,[36,40,38]],[235798,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4349431729500079,0,0.900457903682443],[-0.4331501448871478,0,0.9013217804892117],[-0.4349431729500079,0,0.900457903682443]],[[-0.435615070283612,-0.4340468948589816],[0,0],[0.9001330515772675,0.9008902780379398]],0.0014278339434529164,[36,40,38]],[236798,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4331501448871478,0,0.9013217804892117],[-0.4349431729500079,0,0.900457903682443],[-0.4331501448871477,0,0.9013217804892117]],[[-0.4338227515032736,-0.4322529256368351],[0,0],[0.9009982354467344,0.901752409632709]],0.0014278339434529164,[36,40,38]],[237798,[36,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.43135523971490697,0,0.9021821640724755],[-0.429558478306097,0,0.9030390432951115],[-0.4313552397149069,0,0.9021821640724756]],[[-0.43202854780488775,-0.4304570897327221],[0,0],[0.9018599303004873,0.9026110424201751]],0.0014335885367993129,[36,40,38]],[238798,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.429558478306097,0,0.9030390432951115],[-0.43135523971490697,0,0.9021821640724755],[-0.4295584783060968,0,0.9030390432951116]],[[-0.4302324800342042,-0.42865940805527114],[0,0],[0.9027181249557461,0.9034661653242498]],0.0014335885367993129,[36,41,38]],[239798,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4277598816048628,0,0.9038924071422405],[-0.42595947062546236,0,0.9047422447219294],[-0.4277598816048629,0,0.9038924071422404]],[[-0.42843456910875966,-0.42685990158383663],[0,0],[0.9035728083517075,0.9043177673914392]],0.0014392775864817686,[37,41,38]],[240798,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.42595947062546236,0,0.9047422447219294],[-0.4277598816048628,0,0.9038924071422405],[-0.4259594706254626,0,0.9047422447219293]],[[-0.42663483601666324,-0.42505859136727625],[0,0],[0.9044239695502518,0.9051658377915434]],0.0014392775864817686,[37,41,38]],[241798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4241572664510426,0,0.9055885452658836],[-0.4223532902324071,0,0.906431298130123],[-0.42415726645104296,0,0.9055885452658834]],[[-0.4248333018153733,-0.42325549852271804],[0,0],[0.9052715977366395,0.9060103658183417]],0.001444900253137149,[37,41,39]],[242798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4223532902324071,0,0.906431298130123],[-0.4241572664510426,0,0.9055885452658836],[-0.4223532902324074,0,0.9064312981301229]],[[-0.42302998763046573,-0.42145064423432915],[0,0],[0.9061156822201941,0.9068513408902635]],0.001444900253137149,[37,41,39]],[243798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4205475631867747,0,0.9072704927956522],[-0.4187401065965315,0,0.9081061188691142],[-0.4205475631867741,0,0.9072704927956524]],[[-0.4212249146544002,-0.41964404975206837],[0,0],[0.9069562124349737,0.9076887525510511]],0.0014504557126788775,[37,41,39]],[244798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4187401065965315,0,0.9081061188691142],[-0.4205475631867747,0,0.9072704927956522],[-0.41874010659653127,0,0.9081061188691141]],[[-0.4194181041452721,-0.4178357363904383],[0,0],[0.9077931779404302,0.9085225904704076]],0.0014504557126788775,[37,41,39]],[245798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41693094180798124,0,0.9089381660834305],[-0.415120090230082,0,0.9097666242984345],[-0.41693094180798124,0,0.9089381660834305]],[[-0.41760957742556226,-0.4160257255272274],[0,0],[0.9086265684220571,0.9093528444446325]],0.0014559431566324443,[37,41,39]],[246798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.415120090230082,0,0.9097666242984345],[-0.41693094180798124,0,0.9089381660834305],[-0.41512009023008184,0,0.9097666242984345]],[[-0.41579935588088185,-0.41421403860224676],[0,0],[0.9094563736920225,0.9101795043972462]],0.0014559431566324443,[37,41,39]],[247798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4133075733331802,0,0.9105914835014866],[-0.4114934126477383,0,0.91141273380808],[-0.41330757333318,0,0.9105914835014867]],[[-0.4139874609587064,-0.4124006971160593],[0,0],[0.9102825836897923,0.9110025603796009]],0.0014613617924639222,[37,41,39]],[248798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4114934126477383,0,0.91141273380808],[-0.4133075733331802,0,0.9105914835014866],[-0.4114934126477381,0,0.9114127338080801]],[[-0.412173914167103,-0.4105857226287079],[0,0],[0.9111051884827402,0.9118220025714788]],0.0014613617924639222,[37,41,39]],[249798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4096776297630561,0,0.9122303654624331],[-0.4078602463259864,0,0.9130443688380677],[-0.4096776297630561,0,0.9122303654624331]],[[-0.4103587370734586,-0.4087691367584288],[0,0],[0.9119241782667438,0.9126378212816785]],0.001466710843894603,[37,41,39]],[250798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4078602463259864,0,0.9130443688380677],[-0.4096776297630561,0,0.9122303654624331],[-0.4078602463259869,0,0.9130443688380676]],[[-0.40854195130319393,-0.40695096118036705],[0,0],[0.9127395433667693,0.913450006948588]],0.001466710843894603,[37,41,39]],[251798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4060412840396437,0,0.9138547344383775],[-0.4042207646621092,0,0.9146614528971797],[-0.40604128403964396,0,0.9138547344383774]],[[-0.40672357853847785,-0.4051312176252835],[0,0],[0.9135512742374424,0.914258550140744]],0.001471989551212638,[37,41,39]],[252798,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4042207646621092,0,0.9146614528971797],[-0.4060412840396437,0,0.9138547344383775],[-0.40422076466210866,0,0.9146614528971799]],[[-0.4049036405169301,-0.40330992787825515],[0,0],[0.9143593614636077,0.9150634415573802]],0.001471989551212638,[37,41,39]],[208797,[35,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4853590483879516,0,0.8743149284713959],[-0.4872150405633796,0,0.8732820301877421],[-0.4853590483879514,0,0.874314928471396]],[[-0.4860553181075353,-0.4844301825052341],[0,0],[0.8739280449438516,0.8748299253443182]],0.0014624638453996086,[35,38,36]],[208799,[35,38,36],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4853590483879516,0,0.8743149284713957],[-0.48721504056337994,0,0.873282030187742],[-0.4853590483879516,0,0.8743149284713957]],[[-0.48605531810753577,-0.48443018250523395],[0,0],[0.8739280449438515,0.8748299253443184]],0.0014624638453996086,[35,38,36]],[211797,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.47977727885474153,0,0.877390313768473],[-0.47791217409934794,0,0.8784076239694385],[-0.47977727885474153,0,0.877390313768473]],[[-0.48047611675814317,-0.4788450050225884],[0,0],[0.8770078113819826,0.8778994595993993]],0.001451350287061559,[35,39,37]],[211799,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4797772788547418,0,0.8773903137684729],[-0.4779121740993477,0,0.8784076239694387],[-0.4797772788547418,0,0.8773903137684729]],[[-0.480476116758143,-0.4788450050225887],[0,0],[0.8770078113819827,0.8778994595993992]],0.0014513502870620032,[35,39,37]],[214797,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.4741753421844958,0,0.8804304315868555],[-0.4760448535059172,0,0.8794210012562411],[-0.47417534218449614,0,0.8804304315868553]],[[-0.47487666405826845,-0.4732397728725225],[0,0],[0.8800523586315135,0.8809336622990197]],0.00145436426774892,[35,39,37]],[214799,[35,39,37],[176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176,176],[[-0.47417534218449603,0,0.8804304315868554],[-0.4760448535059169,0,0.8794210012562413],[-0.4741753421844958,0,0.8804304315868555]],[[-0.4748766640582682,-0.4732397728725226],[0,0],[0.8800523586315138,0.8809336622990198]],0.0014543642677484758,[35,39,37]],[217797,[35,39,37],[177,176,176,176,177,176,176,177,177,176,177,177,177,176,177,177,177,177,177,176],[[-0.46855391630291365,0,0.8834349028180867],[-0.46667589495827,0,0.8844284081059911],[-0.46855391630291365,0,0.8834349028180867]],[[-0.4692576370037162,-0.4676151652106272],[0,0],[0.8830613059769342,0.8839321564831985]],0.0014674735253259463,[35,39,37]],[217799,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.46855391630291365,0,0.8834349028180867],[-0.4666758949582702,0,0.884428408105991],[-0.46855391630291376,0,0.8834349028180867]],[[-0.4692576370037161,-0.46761516521062685],[0,0],[0.8830613059769342,0.8839321564831987]],0.0014674735253257243,[35,39,37]],[220797,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4629136863429417,0,0.8864033613408676],[-0.4647958097621083,0,0.885417898637466],[-0.46291368634294183,0,0.8864033613408675]],[[-0.4636197198492105,-0.4619718683306621],[0,0],[0.8860342856610797,0.8868945782172069]],0.001473908383443523,[35,39,37]],[220799,[35,39,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.46291368634294183,0,0.8864033613408675],[-0.4647958097621084,0,0.8854178986374659],[-0.4629136863429417,0,0.8864033613408675]],[[-0.46361971984921047,-0.46197186833066184],[0,0],[0.8860342856610796,0.8868945782172071]],0.001473908383443412,[35,39,37]],[223797,[36,40,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45725534422731984,0,0.8893354542440975],[-0.4553653257819679,0,0.8903046782284604],[-0.4572553442273201,0,0.8893354542440975]],[[-0.45796360369183436,-0.4563105752459259],[0,0],[0.8889709431098346,0.8898205768123886]],0.0014865333967677419,[36,40,37]],[223799,[36,40,37],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45725534422732006,0,0.8893354542440975],[-0.4553653257819681,0,0.8903046782284602],[-0.4572553442273199,0,0.8893354542440974]],[[-0.45796360369183436,-0.456310575245926],[0,0],[0.8889709431098346,0.8898205768123886]],0.001486533396767853,[36,40,37]],[226797,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45157958824431904,0,0.8922308420364605],[-0.45347339842625384,0,0.8912698115159877],[-0.45157958824431893,0,0.8922308420364605]],[[-0.45228998604758697,-0.4506319852639202],[0,0],[0.891870937143415,0.8927098150334732]],0.0014927215547164696,[36,40,38]],[226799,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.45157958824431926,0,0.8922308420364604],[-0.453473398426254,0,0.8912698115159875],[-0.45157958824431904,0,0.8922308420364605]],[[-0.45228998604758675,-0.45063198526392023],[0,0],[0.8918709371434154,0.8927098150334731]],0.0014927215547162476,[36,40,38]],[229797,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.4458871226172791,0,0.8950891988422627],[-0.4439860433388008,0,0.8960337009958703],[-0.445887122617279,0,0.8950891988422627]],[[-0.4465995704216626,-0.4449368035549112],[0,0],[0.8947339401739416,0.8955619692920969]],0.0015048443537288847,[36,40,38]],[229799,[36,40,38],[177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177,177],[[-0.44588712261727886,0,0.8950891988422628],[-0.44398604333880104,0,0.8960337009958702],[-0.44588712261727875,0,0.8950891988422629]],[[-0.4465995704216624,-0.444936803554911],[0,0],[0.8947339401739417,0.895561969292097]],0.0015048443537284406,[36,40,38]],[232797,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4403107868495457,0,0.8978454271108885],[-0.4420960992156284,0,0.8969676912009291],[-0.4403107868495463,0,0.8978454271108882]],[[-0.44098050976096986,-0.4394173944336352],[0,0],[0.8975166795168517,0.8982830029946882]],0.0014161315575464961,[36,40,38]],[232799,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4403107868495459,0,0.8978454271108884],[-0.4420960992156285,0,0.8969676912009291],[-0.4403107868495457,0,0.8978454271108885]],[[-0.44098050976097,-0.43941739443363514],[0,0],[0.8975166795168517,0.8982830029946882]],0.001416131557546274,[36,40,38]],[235797,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4349431729500078,0,0.9004579036824432],[-0.4331501448871479,0,0.9013217804892119],[-0.434943172950008,0,0.9004579036824428]],[[-0.435615070283612,-0.4340468948589814],[0,0],[0.9001330515772675,0.9008902780379398]],0.0014278339434528053,[36,40,38]],[235799,[36,40,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4349431729500079,0,0.900457903682443],[-0.4331501448871477,0,0.9013217804892117],[-0.4349431729500079,0,0.900457903682443]],[[-0.4356150702836117,-0.43404689485898174],[0,0],[0.9001330515772678,0.9008902780379396]],0.0014278339434530274,[36,40,38]],[238797,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.429558478306097,0,0.9030390432951115],[-0.43135523971490664,0,0.9021821640724759],[-0.4295584783060969,0,0.9030390432951116]],[[-0.43023248003420456,-0.428659408055271],[0,0],[0.902718124955746,0.9034661653242498]],0.0014335885367990908,[36,41,38]],[238799,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4295584783060968,0,0.9030390432951116],[-0.4313552397149069,0,0.9021821640724756],[-0.429558478306097,0,0.9030390432951115]],[[-0.4302324800342042,-0.42865940805527114],[0,0],[0.9027181249557462,0.9034661653242498]],0.0014335885367993129,[36,41,38]],[241797,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4241572664510429,0,0.9055885452658836],[-0.42235329023240714,0,0.906431298130123],[-0.4241572664510428,0,0.9055885452658837]],[[-0.4248333018153733,-0.4232554985227182],[0,0],[0.9052715977366393,0.9060103658183415]],0.0014449002531373711,[37,41,39]],[241799,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.42415726645104296,0,0.9055885452658834],[-0.4223532902324074,0,0.9064312981301229],[-0.4241572664510426,0,0.9055885452658836]],[[-0.4248333018153734,-0.42325549852271793],[0,0],[0.9052715977366393,0.9060103658183418]],0.001444900253137149,[37,41,39]],[244797,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41874010659653105,0,0.9081061188691142],[-0.4205475631867743,0,0.9072704927956523],[-0.4187401065965315,0,0.9081061188691142]],[[-0.41941810414527164,-0.4178357363904383],[0,0],[0.9077931779404304,0.9085225904704076]],0.0014504557126788775,[37,41,39]],[244799,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41874010659653127,0,0.9081061188691141],[-0.4205475631867741,0,0.9072704927956524],[-0.4187401065965315,0,0.9081061188691142]],[[-0.41941810414527186,-0.41783573639043853],[0,0],[0.9077931779404304,0.9085225904704076]],0.0014504557126784334,[37,41,39]],[247797,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4133075733331802,0,0.9105914835014864],[-0.4114934126477382,0,0.9114127338080801],[-0.4133075733331799,0,0.9105914835014866]],[[-0.41398746095870625,-0.41240069711605903],[0,0],[0.9102825836897923,0.911002560379601]],0.0014613617924639222,[37,41,39]],[247799,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41330757333318,0,0.9105914835014867],[-0.4114934126477381,0,0.9114127338080801],[-0.4133075733331802,0,0.9105914835014866]],[[-0.413987460958706,-0.41240069711605903],[0,0],[0.9102825836897925,0.9110025603796009]],0.0014613617924639222,[37,41,39]],[250797,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4078602463259868,0,0.9130443688380677],[-0.4096776297630561,0,0.9122303654624331],[-0.4078602463259863,0,0.9130443688380677]],[[-0.40854195130319393,-0.40695096118036717],[0,0],[0.9127395433667693,0.9134500069485878]],0.001466710843894381,[37,41,39]],[250799,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4078602463259869,0,0.9130443688380676],[-0.4096776297630561,0,0.9122303654624331],[-0.4078602463259864,0,0.9130443688380677]],[[-0.4085419513031942,-0.4069509611803669],[0,0],[0.9127395433667692,0.9134500069485879]],0.001466710843894159,[37,41,39]]]},{\"case\":\"desktop\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[78.5,156.03125,1268,688],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,33,19],\"name\":\"Same sealed point-detector external charcoal case\",\"owner\":\"receiver\",\"action\":\"angle\",\"effectiveAction\":\"angle\",\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[-0.09681926388164576,0,0.9953019793717968],\"faces\":[74],\"pts\":{\"rgb\":[36,37,33],\"points\":[1275798,1276798]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-enclosure-cut\",\"view\":\"enclosure\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[0.5199264256075152,0.14423765355563326,0.8419453730805568],\"row\":{\"path\":[0,18,16],\"name\":\"Observed central lower charcoal instrument base\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[1,0,0],\"faces\":[86],\"pts\":{\"rgb\":[39,39,34],\"points\":[447590,448590,449590,450590,451590,452590,453590,454590,455590,456590,457590,458590,459590,460590,461590,462590,463590,464590,465590,466590,467590,468590,469590,470590,471590,472590,473590,474590,475590,476590,477590,478590,479590,480590,481590,482590,447589,447591,450589,450591,453589,453591,456589,456591,459589,459591,462589,462591,465589,465591,468589,468591,471589,471591,474589,474591,477589,477591,480589,480591]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-side-cut\",\"view\":\"side\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[0.9968617210651017,0.0791625484375228,2.220446049250313e-16],\"row\":{\"path\":[0,18,16],\"name\":\"Observed central lower charcoal instrument base\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[1,0,0],\"faces\":[86,87],\"pts\":{\"rgb\":[39,39,35],\"points\":[374405,374406,374407,374408,374409,375405,375406,375407,375408,375409,376405,376406,376407,376408,376409,377405,377406,377407,377408,377409,378405,378406,378407,378408,378409,410405,410406,410407,410408,410409,411405,411406,411407,411408,411409,412405,412406,412407,412408,412409,413405,413406,413407,413408,413409,414405,414406,414407,414408,414409,379407,380407,381407,382407,383407,384407,385407,386407,387407,388407,389407,390407,391407,392407,393407,394407,395407,396407,397407,398407,399407,400407,401407,402407,403407,404407,405407,406407,407407,408407,409407,379406,379408,382406,382408,385406,385408,388406,388408,391406,391408,394406,394408,397406,397408,400406,400408,403406,403408,406406,406408,409406,409408]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-rear-cut\",\"view\":\"rear\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[-0.5920359457597797,0.20193474118938232,-0.7802024091407951],\"row\":{\"path\":[0,18,16],\"name\":\"Observed central lower charcoal instrument base\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[0,0,-1],\"faces\":[104,105],\"pts\":{\"rgb\":[38,39,37],\"points\":[306407,307407,308407,309407,310407,311407,312407,313407,314407,315407,316407,317407,318407,319407,320407,321407,322407,323407,324407,325407,326407,327407,328407,329407,330407,331407,332407,333407,334407,335407,336407,337407,338407,339407,340407,341407,306406,306408,309406,309408,312406,312408,315406,315408,318406,318408,321406,321408,324406,324408,327406,327408,330406,330408,333406,333408,336406,336408,339406,339408]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-controls\",\"view\":\"controls\",\"asset\":\"physical\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":0},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[0.26696436896185216,0.12346425177140431,0.9557649314760023],\"row\":{\"path\":[0,13,0],\"name\":\"Continuous dark charcoal lower front control fascia\",\"owner\":\"controls\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[0,0,1],\"faces\":[8,9],\"pts\":{\"rgb\":[40,41,37],\"points\":[587315,588315,589315,590315,591315,592315,593315,594315,595315,596315,597315,598315,599315,600315,601315,602315,603315,604315,605315,606315,607315,608315,609315,610315,611315,612315,613315,614315,615315,616315,617315,618315,619315,620315,621315,622315,587314,587316,590314,590316,593314,593316,596314,596316,599314,599316,602314,602316,605314,605316,608314,608316,611314,611316,614314,614316,617314,617316,620314,620316,623315,624315,625315,626315,627315,628315,629315,630315,631315,632315,633315,634315,635315,636315,637315,638315,639315,640315,641315,642315,643315,644315,645315,646315,647315,648315,649315,650315,651315,652315,653315,654315,655315,656315,657315,622314,622316,625314,625316,628314,628316,631314,631316,634314,634316,637316,640316,643316,646316,649316,652316,655316,657316,657317,657318,657319,657320,657321,657322,657323,657324,657325,657326,657327,657328,657329,657330,657331,657332,657333,657334,657335,657336,657337,657338,657339,657340,657341,657342,657343,657344,657345,657346,658315,656318,658318,656321,658321,656324,658324,656327,658327,656330,658330,656333,658333,656336,658336,656339,658339,656342,658342,656345,658345,657347,657348,657349,657350,657351,657352,657353,657354,657355,657356,657357,657358,657359,657360,657361,657362,657363,657364,657365,657366,657367,657368,657369,657370,657371,657372,657373,657374,657375,657376,656346,658346,656349,658349,656352,658352,656355,658355,656358,658358,656361,658361,656364,658364,656367,658367,656370,658370,656373,658373,656376,658376,657377,657378,657379,657380,657381,657382,657383,657384,657385,657386,657387,657388,657389,657390,657391,657392,657393,657394,657395,657396,657397,657398,657399,657400,657401,657402,657403,657404,657405,657406,657407,656379,658379,656382,658382,656385,658385,656388,658388,656391,658391,656394,658394,656397,658397,656400,658400,656403,658403,656406,658406,657408,657409,657410,657411,657412,657413,657414,657415,657416,657417,657418,657419,657420,657421,657422,657423,657424,657425,657426,657427,657428,657429,657430,657431,657432,657433,657434,657435,657436,657437,656407,658407,656410,658410,656413,658413,656416,658416,656419,658419,656422,658422,656425,658425,656428,658428,656431,658431,656434,658434,656437,658437,657438,657439,657440,657441,657442,657443,657444,657445,657446,657447,657448,657449,657450,657451,657452,657453,657454,657455,657456,657457,657458,657459,657460,657461,657462,657463,657464,657465,657466,657467,657468,656440,658440,656443,658443,656446,658446,656449,658449,656452,658452,656455,658455,656458,658458,656461,658461,656464,658464,656467,658467,657469,657470,657471,657472,657473,657474,657475,657476,657477,657478,657479,657480,657481,657482,657483,657484,657485,657486,657487,657488,657489,657490,657491,657492,657493,657494,657495,657496,657497,657498,656468,658468,656471,658471,656474,658474,656477,658477,656480,658480,656483,658483,656486,658486,656489,658489,656492,658492,656495,658495,656498,658498,657499,657500,657501,657502,657503,657504,657505,657506,657507,657508,657509,657510,657511,657512,657513,657514,657515,657516,657517,657518,657519,657520,657521,657522,657523,657524,657525,657526,657527,657528,657529,656501,658501,656504,658504,656507,658507,656510,658510,656513,658513,656516,658516,656519,658519,656522,658522,656525,658525,656528,658528,622529,623529,624529,625529,626529,627529,628529,629529,630529,631529,632529,633529,634529,635529,636529,637529,638529,639529,640529,641529,642529,643529,644529,645529,646529,647529,648529,649529,650529,651529,652529,653529,654529,655529,656529,622528,622530,625528,625530,628528,628530,631528,631530,634528,634530,637528,637530,640528,640530,643528,643530,646528,646530,649528,649530,652528,652530,655528,655530]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,33,1],\"name\":\"Same retained radial dry receiver arm\",\"owner\":\"receiver\",\"action\":\"angle\",\"effectiveAction\":\"angle\",\"material\":[{\"name\":\"graphite\",\"color\":\"41494d\",\"side\":0,\"metalness\":0.24,\"roughness\":0.52,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[-0.5,0,0.8660254037844386],\"faces\":[68,69],\"pts\":{\"rgb\":[34,38,36],\"points\":[447498,448498,449498,450498,451498,452498,453498,454498,455498,456498,457498,458498,459498,460498,461498,462498,463498,464498,465498,466498,467498,468498,469498,470498,471498,472498,473498,474498,475498,476498,477498,478498,479498,480498,481498,482498,447497,447499,450497,450499,453497,453499,456497,456499,459497,459499,462497,462499,465497,465499,468497,468499,471497,471499,474497,474499,477497,477499,480497,480499,517529,518529,519529,520529,521529,522529,523529,524529,525529,526529,527529,528529,529529,530529,531529,532529,533529,534529,535529,536529,537529,538529,539529,540529,541529,542529,543529,544529,545529,546529,547529,548529,549529,550529,551529,552529,517528,517530,520528,520530,523528,523530,526528,526530,529528,529530,532528,532530,535528,535530,538528,538530,541528,541530,544528,544530,547528,547530,550528,550530]}},{\"case\":\"narrow_768\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.109375,701,458],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,0],\"name\":\"Grounded lower circular drive platform\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"graphite\",\"color\":\"41494d\",\"side\":0,\"metalness\":0.24,\"roughness\":0.52,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"curve\",\"paired\":true,\"normal\":null,\"faces\":null,\"pts\":[[61621,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4271979383637801,0,0.9041581285691879],[-0.4298999263536084,0,0.9028765437872234],[-0.4271979383637801,0,0.9041581285691879]],[[-0.42821166572151204,-0.42618363737002446],[0,0],[0.9036784656834576,0.9046366713980015]],0.0021580581849213187,[37,41,38]],[61620,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.42719793836377984,0,0.904158128569188],[-0.42989992635360846,0,0.9028765437872236],[-0.4271979383637801,0,0.9041581285691879]],[[-0.42821166572151187,-0.42618363737002457],[0,0],[0.9036784656834577,0.9046366713980014]],0.002158058184921652,[37,41,38]],[61622,[37,41,38],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4271979383637801,0,0.9041581285691879],[-0.4298999263536084,0,0.9028765437872234],[-0.4271979383637801,0,0.9041581285691879]],[[-0.42821166572151187,-0.42618363737002446],[0,0],[0.9036784656834577,0.9046366713980015]],0.0021580581849213187,[37,41,38]],[62621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4244918712094286,0,0.9054317485471324],[-0.42178179648639713,0,0.9066973674565882],[-0.42449187120942855,0,0.9054317485471325]],[[-0.4255071198822481,-0.42347605896884516],[0,0],[0.9049550767466383,0.9059072951909678]],0.0021707787858430416,[37,41,38]],[63621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.42178179648639713,0,0.9066973674565882],[-0.4244918712094286,0,0.9054317485471324],[-0.4217817964863971,0,0.9066973674565882]],[[-0.42279853958558516,-0.42076449993542964],[0,0],[0.9062237002662733,0.9071699044799094]],0.0021707787858430416,[37,41,39]],[64621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4190677861298889,0,0.9079549496688666],[-0.41634991240492447,0,0.9092044601960616],[-0.4190677861298888,0,0.9079549496688665]],[[-0.42008599664057933,-0.41804903232978413],[0,0],[0.9074843003746627,0.9084244638758531]],0.0021832714864545855,[37,41,39]],[65621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41634991240492447,0,0.9092044601960616],[-0.4190677861298889,0,0.9079549496688666],[-0.41634991240492414,0,0.9092044601960619]],[[-0.41736956318969287,-0.4153297285381363],[0,0],[0.9087368418430305,0.9096709386324473]],0.0021832714864545855,[37,41,39]],[66621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4136282478967265,0,0.9104458646959107],[-0.41090286550102706,0,0.9116791294765088],[-0.4136282478967267,0,0.9104458646959106]],[[-0.4146493116992043,-0.4126066612632897],[0,0],[0.9099812900864369,0.9109092946507686]],0.0021955321931252936,[37,41,39]],[67621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41090286550102706,0,0.9116791294765088],[-0.4136282478967265,0,0.9104458646959107],[-0.41090286550102706,0,0.9116791294765089]],[[-0.41192531494954515,-0.4098799035149045],[0,0],[0.9112176111685497,0.9121394984839832]],0.0021955321931252936,[37,41,39]],[68621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4081738384143081,0,0.9129042215008815],[-0.4054412401239697,0,0.9141211083914086],[-0.40817383841430765,0,0.9129042215008817]],[[-0.40919764602556397,-0.4071495285997127],[0,0],[0.9124457718062686,0.9133615173418638]],0.002207556935438948,[37,41,39]],[69621,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4054412401239697,0,0.9141211083914086],[-0.4081738384143081,0,0.9129042215008815],[-0.40544124012396987,0,0.9141211083914087]],[[-0.4064663783067227,-0.4044156101116628],[0,0],[0.9136657393742068,0.9145753190951589]],0.002207556935438948,[37,41,39]],[64620,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4190677861298887,0,0.9079549496688666],[-0.41634991240492436,0,0.9092044601960616],[-0.4190677861298887,0,0.9079549496688666]],[[-0.42008599664057944,-0.41804903232978413],[0,0],[0.9074843003746627,0.9084244638758531]],0.0021832714864545855,[37,41,39]],[64622,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.4190677861298888,0,0.9079549496688665],[-0.41634991240492414,0,0.9092044601960619],[-0.4190677861298889,0,0.9079549496688666]],[[-0.42008599664057944,-0.418049032329784],[0,0],[0.9074843003746627,0.908424463875853]],0.0021832714864548075,[37,41,39]],[67620,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41090286550102695,0,0.9116791294765089],[-0.4136282478967266,0,0.9104458646959105],[-0.4109028655010268,0,0.9116791294765088]],[[-0.41192531494954526,-0.4098799035149043],[0,0],[0.9112176111685497,0.9121394984839833]],0.0021955321931252936,[37,41,39]],[67622,[37,41,39],[178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178,178],[[-0.41090286550102706,0,0.9116791294765089],[-0.4136282478967267,0,0.9104458646959106],[-0.41090286550102706,0,0.9116791294765088]],[[-0.41192531494954504,-0.4098799035149046],[0,0],[0.9112176111685497,0.9121394984839832]],0.0021955321931252936,[37,41,39]]]},{\"case\":\"narrow_768\",\"image\":\"light-original-direct-front\",\"view\":\"front\",\"asset\":\"direct\",\"pose\":{\"door\":0,\"angle\":0,\"cut\":0},\"theme\":\"light\",\"rect\":[26,193.109375,701,458],\"V\":[0,0.005263084999327658,0.9999861498722319],\"row\":{\"path\":[0,18],\"name\":\"Console_inset\",\"owner\":null,\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"grayblue\",\"color\":\"73848e\",\"side\":0,\"metalness\":0.38,\"roughness\":0.54,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"direct-mix\",\"paired\":false,\"normal\":null,\"faces\":null,\"pts\":{\"rgb\":[124,161,127],\"points\":[501468,502468,503468,504468,505468,506468,507468]},\"other\":{\"path\":[0,30],\"name\":\"Console_scan_key\",\"owner\":null,\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"green\",\"color\":\"65c479\",\"side\":0,\"metalness\":0.07,\"roughness\":0.53,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"sourceRGB\":[[111,123,122],[137,200,132]]},{\"case\":\"narrow_390\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,193.421875,323,458],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,33,1],\"name\":\"Same retained radial dry receiver arm\",\"owner\":\"receiver\",\"action\":\"angle\",\"effectiveAction\":\"angle\",\"material\":[{\"name\":\"graphite\",\"color\":\"41494d\",\"side\":0,\"metalness\":0.24,\"roughness\":0.52,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[-0.5,0,0.8660254037844386],\"faces\":[68,69],\"pts\":{\"rgb\":[34,38,36],\"points\":[220468,221468,222468,223468,224468,225468,226468,227468,228468,229468,230468,231468,232468,233468,234468,235468,236468,237468,238468,239468,240468,241468,242468,243468,244468,245468,246468,247468,220467,220469,223467,223469,226467,226469,229467,229469,232467,232469,235467,235469,236467,236469,239467,239469,242467,242469,245467,245469,248469,301499,302499,303499,304499,305499,306499,307499,308499,309499,310499,311499,312499,313499,314499,315499,316499,317499,301498,301500,304498,304500,307498,307500,310498,310500,313498,313500,316498,316500]}},{\"case\":\"narrow_320\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,192.859375,253,458],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,33,33,1],\"name\":\"Same retained radial dry receiver arm\",\"owner\":\"receiver\",\"action\":\"angle\",\"effectiveAction\":\"angle\",\"material\":[{\"name\":\"graphite\",\"color\":\"41494d\",\"side\":0,\"metalness\":0.24,\"roughness\":0.52,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[-0.5,0,0.8660254037844386],\"faces\":[68,69],\"pts\":{\"rgb\":[34,38,36],\"points\":[203468,204468,205468,206468,207468,208468,209468,210468,211468,212468,213468,214468,215468,216468,217468,218468,219468,220468,221468,222468,223468,224468,203467,203469,206467,206469,209467,209469,212467,212469,215467,215469,216467,216469,219467,219469,222469,225469]}},{\"case\":\"narrow_320\",\"image\":\"dark-physical-sample\",\"view\":\"sample\",\"asset\":\"physical\",\"pose\":{\"door\":1,\"angle\":0,\"cut\":1},\"theme\":\"dark\",\"rect\":[26,192.859375,253,458],\"V\":[0.2951677548168504,0.3588313882087201,0.8855032644505509],\"row\":{\"path\":[0,18,16],\"name\":\"Observed central lower charcoal instrument base\",\"owner\":\"goniometer\",\"action\":null,\"effectiveAction\":null,\"material\":[{\"name\":\"charcoal\",\"color\":\"34383a\",\"side\":0,\"metalness\":0.16,\"roughness\":0.58,\"transparent\":false,\"opacity\":1,\"depthWrite\":true,\"map\":null}]},\"mode\":\"flat\",\"paired\":true,\"normal\":[0,0,1],\"faces\":[68],\"pts\":{\"rgb\":[38,39,35],\"points\":[77620,78620,79620,80620,81620,82620,83620,84620,85620,86620,87620,88620,89620,77619,77621,80619,80621,83619,83621,86619,86621,89619,89621]}}]")
for _q in RIGAKU_SHADE_PROFILES:
 _pts=_q.pop('pts');_q['pixels']={}
 if _q['mode']=='curve':
  for _p,_rgb,_f,_n,_b,_d,_pr in _pts:_q['pixels'][(_p//1000,_p%1000)]=dict(rgb=_rgb,faces=_f,quad=_n,normalBounds=_b,deriv=_d,pred=_pr)
 else:
  for _p in _pts['points']:_q['pixels'][(_p//1000,_p%1000)]=_pts['rgb']
def rigaku_shade_profiles(s,r,matte):
 return [v for v in RIGAKU_SHADE_PROFILES if s.get('asset')==v['asset'] and s.get('view')==v['view'] and s.get('pose')==v['pose'] and all(type(x)in(int,float)for x in s['pose'].values()) and tuple(r.get(q)for q in ('x','y','width','height'))==tuple(v['rect']) and matte==matte_rgb(v['theme'])]
def rigaku_shade_row(row,v):
 return all(row.get(k)==v['row'][k] for k in ('path','name','owner','action','effectiveAction','material'))
def rigaku_shade_profile(s,r,matte,pt,row):
 return next((v for v in rigaku_shade_profiles(s,r,matte)if tuple(pt) in v['pixels'] and rigaku_shade_row(row,v)),None)
def rigaku_label_covers(p,L):
 return L is not None and math.floor(L['x'])-1<=p[0]<math.ceil(L['right'])+1 and math.floor(L['y'])-1<=p[1]<math.ceil(L['bottom'])+1
def rigaku_shade_rgb(v,p):
 q=v['pixels'][p];return tuple(q['rgb']if isinstance(q,dict)else q)
def rigaku_peer_authority(x,g,z,h,after):
 a=x['source'];b=z['source'];c=x['camera'];d=z['camera'];need(x['theme']=='dark'and z['theme']=='light' and z['ordinal']<x['ordinal'] and z['ordinal']<h['ordinal']<h['afterOrdinal']<after['ordinal'] and z['camera']==h['camera']==after['camera'] and z['source']==h['source']==after['source'] and z['layout']['label']==after['layout']['label'] and z['graphics']==after['graphics'],'actual current earlier light source native screenshot exact independent source/geometry bracket')
 need(a['asset']==b['asset']=='physical'and a['view']==b['view'] and a['pose']==a['displayPose']==b['pose']==b['displayPose'] and all(x[k]==z[k]for k in ('documentToken','timeOrigin','url','frame','loader','executionContext','writes'))and c['currentCanvas'] is d['currentCanvas'] is True and not c['nativeLost']and not d['nativeLost'],'actual registered same native source darkness/light pair, not another renderer/camera or moving source')
 for key in a:
  if key not in ('serial','lastFrame'):exact(a[key],b[key],'actual same complete native source authority across paired shade '+key)
 for key in c:
  if key not in ('serial','renderOrdinal','lastFrame'):exact(c[key],d[key],'actual same complete native source camera authority across paired shade '+key)
 for f,k in ((a,b),(c,d)):
  L=f['lastFrame'];R=k['lastFrame'];need(L is not None and R is not None and all(L[q]==R[q]for q in ('width','height','ratio','w','h')),'only actual paired source scroll translation can differ, same renderer frame/backing extents')
 need(g['meshes']==h['meshes'],'actual same full native source typed geometry across paired shade, not reassigned owner')
 return True
def rigaku_shade_peer(i,x,g,paired,root,viewport):
 need(paired is not None,'actual source-specific near-matte foreground requires native light counterpart')
 j,z,y,h=paired;need(i['name'].startswith('dark-') and j['name']=='light-'+i['name'][5:]and j['full']==j['name']+'-viewport.png' and j['model']==j['name']+'-model.png' and rigaku_peer_authority(x,g,z,h,y),'actual paired named native light image and source authority')
 f=(root/j['full']).read_bytes();m=(root/j['model']).read_bytes();need((len(f),SHA(f),len(m),SHA(m))==(j['fullBytes'],j['fullSha'],j['modelBytes'],j['modelSha']),'actual paired native exact viewport and model bytes')
 R=z['camera']['rect'];clip=[math.ceil(R['x']),math.ceil(R['y']),math.floor(R['right']),math.floor(R['bottom'])];need(j['clip']==clip,'exact peer registered source canvas crop')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport) and mi.size==(clip[2]-clip[0],clip[3]-clip[1]) and im.crop(tuple(clip)).tobytes()==mi.tobytes(),'actual exact current peer source model crop')
 L=z['layout']['label'];return im,L['rect'] if L['visible']else None
def rigaku_shade_points(p,r,mode):
 x,y=p;ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);P=[[x+.5-r['x'],y+.5-r['y']]]+[[x+.5+dx-ox,y+.5+dy-oy]for dy in(-.375,-.125,.125,.375)for dx in(-.375,-.125,.125,.375)]
 if mode=='curve':
  dx=1 if(x-ox)%2==0 else -1;dy=1 if(y-oy)%2==0 else -1;P.extend([[x+.5-ox,y+.5-oy],[x+.5+dx-ox,y+.5-oy],[x+.5-ox,y+.5+dy-oy]])
 return P
def rigaku_shade_pixel(pixel,row,s,c,r,matte,p,rays,peer,L,v,rows):
 if v is None or rigaku_shade_profile(s,r,matte,p,row)!=v or tuple(pixel)!=rigaku_shade_rgb(v,p) or len(rays)!=(20 if v['mode']=='curve' else 17) or pixel==matte or rigaku_label_covers(p,L):return False
 if v['paired']:
  if peer is None or distance(pixel,matte)>3:return False
  im,L2=peer
  if not(0<=p[0]<im.width and 0<=p[1]<im.height) or im.getpixel(p)!=pixel or rigaku_label_covers(p,L2) or distance(pixel,matte_rgb('light'))<=3:return False
 elif peer is not None or distance(pixel,matte)<=3:return False
 if v['mode']=='direct-mix':
  hist=collections.Counter();shades={}
  for j,ray in enumerate(rays):
   q=ray.get('renderSurface');d=ray.get('direction');path=tuple(q['path'])if q else None
   if path not in (tuple(v['row']['path']),tuple(v['other']['path']))or path not in rows or not near(d,[-a for a in v['V']],1e-7) or raster_owner(ray,rows,s,c)!=path:return False
   choose=v['row'] if path==tuple(v['row']['path'])else v['other'];rr=rows[path]
   if any(rr.get(k)!=choose[k]for k in ('path','name','owner','action','effectiveAction','material'))or q['materialIndex']!=0 or q['face']!=2 or j==0 and path!=tuple(v['row']['path']):return False
   N,B=rigaku_original_flat(rr,q);m=rr['material'][0];shades[path]=source_shader_rgb(m['color'],m['metalness'],m['roughness'],N,[-a for a in d],B);hist[path]+=1
  if hist!=collections.Counter({tuple(v['row']['path']):13,tuple(v['other']['path']):4}):return False
  return all(distance(shades[tuple(k)],rgb)<=1 for k,rgb in zip((v['row']['path'],v['other']['path']),v['sourceRGB'])) and distance(pixel,tuple((a+b)/2 for a,b in zip(shades[tuple(v['row']['path'])],shades[tuple(v['other']['path'])])))<=1
 Ns=[];Fs=[];m=row['material'][0]
 for ray in rays:
  q=ray.get('renderSurface');d=ray.get('direction');n=q.get('rawWorldNormal')if q else None
  if not q or any(q.get(k)!=row[k]for k in ('path','name','owner','action','effectiveAction'))or q['materialIndex']!=0 or not n or not near(n,q.get('worldNormal'),1e-7) or abs(sum(a*a for a in n)-1)>1e-7 or not near(d,[-a for a in v['V']],1e-7) or raster_owner(ray,rows,s,c)!=tuple(row['path']):return False
  Ns.append(n);Fs.append(q['face'])
 if v['mode']=='flat':
  return all(f in v['faces']and near(n,v['normal'],1e-7)and source_shader_rgb(m['color'],m['metalness'],m['roughness'],n,v['V'])==pixel for f,n in zip(Fs,Ns))
 if v['mode']!='curve':return False
 expected=v['pixels'][p];bounds=[[min(n[j]for n in Ns[:17]),max(n[j]for n in Ns[:17])]for j in range(3)]
 if Fs!=expected['faces'] or not near(bounds,expected['normalBounds'],1e-7) or not near(Ns[-3:],expected['quad'],1e-7):return False
 nv=[[sum(n[j]*c['matrix'][i*4+j]for j in range(3))for i in range(3)]for n in Ns[-3:]];geo=max(abs(a-b)for adj in nv[1:]for a,b in zip(adj,nv[0]));pred=source_shader_rgb(m['color'],m['metalness'],min(1,m['roughness']+geo),Ns[-3],v['V'])
 return abs(geo-expected['deriv'])<=1e-7 and pred==tuple(expected['pred']) and distance(pixel,pred)<=1
def rigaku_shade_batch(im,items,s,c,r,matte,peer,L,rows):
 if not items or not rigaku_shade_profiles(s,r,matte):return set()
 req=[];slots=[]
 for p,row in items.items():
  v=rigaku_shade_profile(s,r,matte,p,row)
  if v is None or im.getpixel(p)!=rigaku_shade_rgb(v,p):continue
  q=rigaku_shade_points(p,r,v['mode']);slots.append((p,row,v,len(req),len(req)+len(q)));req.extend(q)
 rays=[]
 for k in range(0,len(req),1500):rays.extend(oracle(['--rays-normal'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=req[k:k+1500],raster=True)))
 need(len(rays)==len(req),'exact independent indexed source shader support ray roster')
 return {p for p,row,v,a,b in slots if rigaku_shade_pixel(im.getpixel(p),row,s,c,r,matte,p,rays[a:b],peer,L,v,rows)}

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
 items={}
 if rigaku_shade_profiles(source,r,matte):
  for row,path,ids,side in candidates:
   if all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):
    for p,i in list(zip(path,ids))+side:
     if raster_owner(rays[i],rows,source,c)==tuple(row['path'])and rigaku_shade_profile(source,r,matte,p,row):items[p]=row
 extra=rigaku_shade_batch(im,items,source,c,r,matte,peer,label,rows)
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(co,matte)<=3 and p not in extra for co,p in zip(colors,path)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(co,row,matte,source) or p in extra for co,p in zip(colors,path))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel(p),i,p)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(material_color(co,row,matte,source) or p in extra for co,i,p in cross)>=math.ceil(.85*len(cross))and sum(distance(co,matte)<=3 and p not in extra for co,i,p in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
def raster_grid(r,s):return (19,14)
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
 denseItems={}
 if rigaku_shade_profiles(s,r,matte):
  for j,(ix,iy,P) in enumerate(groups):
   if j in trueEmpty:continue
   path=raster_owner(rays[5*j],rows,s,c)
   if path is None or not all(raster_owner(v,rows,s,c)==path for v in rays[5*j:5*j+5]):continue
   row=rows[path]
   for dx in range(-2,3):
    for dy in range(-2,3):
     pt=(P[0][0]+dx,P[0][1]+dy)
     if rigaku_shade_profile(s,r,matte,pt,row):denseItems[pt]=row
 denseExtra=rigaku_shade_batch(im,denseItems,s,c,r,matte,peer,L,rows)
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
    if all(material_color(v,z,matte,s) or pt in denseExtra for v,pt in zip(colors,P))and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte,s) or (P[0][0]+dx,P[0][1]+dy)in denseExtra for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;seenHit.add(sector);owners.add(z['name']);densePixels+=25;denseGroups+=1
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
# Exact current selected source label name/member scopes. Known distinct
# character profiles from prior same-source-font native evidence and
# current modeled source phases. No prior station-specific label alias.
RIGAKU_SELECTED=('Passive unlit indicator cap 448','Passive inactive auxiliary control cap','Right front sliding panel retained dark passive grip','Same inert flat vertical documentary specimen','Fixed inert blind end cap at documentary reference','Same sealed point-detector external charcoal case')
RIGAKU_DISTINCT={'v':(.73,.20,.20),'u':(.73,.20,.20),'n':(.78,.18,.18),'c':(.78,.18,.18),'p':(.74,.18,.18),'s':(.75,.18,.18),'g':(.83,.14,.14),'w':(.73,.20,.20),'l':(.76,.18,.18),'S':(.82,.18,.18),'R':(.85,.13,.13),'F':(.82,.14,.14),'e':SOURCE_FLOATING_SIGNED['e'],'b':SOURCE_FLOATING_SIGNED['b'],'P':(.84,.16,.16),'4':(.80,.18,.18),'8':(.84,.16,.16),'k':(.82,.20,.20),'x':(.79,.18,.18),'y':(.75,.20,.20),'f':(.78,.18,.18),'1':(.82,.14,.14),'2':(.82,.14,.14),'X':(.83,.14,.14),'Z':(.82,.14,.14),'+':(.82,.14,.14)}
CURRENT_FLOATING_SIGNED={(name,i,ch):RIGAKU_DISTINCT[ch]for name in RIGAKU_SELECTED for i,ch in enumerate(name)if ch in RIGAKU_DISTINCT}
# Exact current selected source occurrences, independently challenged with
# same-slot o→c/o→a, s→5, and h→b. No global glyph rule changes.
RIGAKU_OSH_PROFILES={'o':(.84,.15,.15),'s':(.84,.14,.14),'h':(.84,.14,.14)}
RIGAKU_OSH={(name,i,ch):RIGAKU_OSH_PROFILES[ch]for name in RIGAKU_SELECTED for i,ch in enumerate(name)if ch in RIGAKU_OSH_PROFILES}
CURRENT_FLOATING_SIGNED.update(RIGAKU_OSH)
# Exact finite current source-selected character slots only. Lowercase e/l/b
# use previously verified same 15.04px pinned source font counterforms.
# Upper R must contain its descending right leg, F must omit the E foot,
# and S must retain a left upper bowl and absent full top-right numeral edge.
RIGAKU_COUNTERFORMS={(name,i,c):c for name in RIGAKU_SELECTED for i,c in enumerate(name) if c in 'elbRSFP48h'}
def selected_counterform(scope,aa,mm):
 c=RIGAKU_COUNTERFORMS.get(scope)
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
# Exact retained native floating source signed phase registrations, not a
# weakened source shape test. The named DOM member and full RGB crop identity
# must pair the same independently rendered pinned glyph occupancy/trim.
RIGAKU_FLOAT_PHASES={
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(23,25,22),(245,241,230),"dc6ce759456235ba752a47cdc4defbd0da8c0814294ca6323d3ff2f8075a195d"):(0.26,(0,1),0,(6,10),"24eb05377c6eaea0908211db339493deae91b9bb53efdc9ddbf8c563abff9465","07efff3f8ffffff3ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"bb3d2214359cb08f67a9c0f0569a8bef2f617857f6b0456527e68eb93232f3b7"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"ff5cec8f3a29b3051e1f32235bf400e976b71c0653592c1c57a3377181adb750"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"1495839534364f00f94f2eb3dfeb88ca1206693a17e41c3949bf40438dc38e05"):(0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52","07cfffffe07c0f9fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"d6f059228308be895becfa9e92861e5dbc2cb19a7b9766117477fc2c32a595aa"):(0.42,(1,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52","07cfffffe07c0f9fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(23,25,22),(245,241,230),"b9b455bbb23e40b3b45b6fba6a58db8fe221da6204770441fab692b9d86cd104"):(0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52","07cfffffe07c0f9fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Same sealed point-detector external charcoal case",5,"s"),(7,18),(23,25,22),(245,241,230),"944c9504bfa2d3f9910bbd9f5b681145b076289e67bf3d6c2636855630a9da9a"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Same sealed point-detector external charcoal case",47,"s"),(7,18),(23,25,22),(245,241,230),"7969bf2f49076950bd658dcced61e9919455df2c83050a992253df59acee1914"):(0.42,(0,1),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52","07cfffffe07c0f9fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Same sealed point-detector external charcoal case",47,"s"),(7,18),(23,25,22),(245,241,230),"e15776bd2166c8a8c719a0c7cbdd633ef0e4cc6c9736d7c46f3d088d55cd308f"):(0.42,(0,0),2,(5,7),"7e78d86bc69154b487e7bc1f200ed7b4412c3dcb6f1de9dbf029caaf5e02bb52","07cfffffe07c0f9fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"3ee91ab22eb87571e81b25bf7e8dee87874594bac0d97ac1e8c277dcfe865f55"):(0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"06a51bec26700436fba3c1f8ba0980ec336ae78d73fe5091e6d19d16c2e4ce87"):(0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"b6776ee9e8cd8618dca3662e86ef51486b828f77deb8195d4a79a503d05f7431"):(0.42,(0,1),0,(6,10),"76ee4a7f2ac2a17c114666dfcdf4b0118aaa980657474236fbc4fe5cc704f604","07efff3f8fffff73ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"57c5721c45ef1a6e48343ec26e48730847d005a420d2376214a5248ee783f739"):(0.26,(1,1),1,(5,7),"be1ab7a72ed22be34fa008d2dfb2028650c1e4db6243afa7c91fedb5e96c2494","07fffffff9ff0f9fcfe7f","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"5488caac8d93f59ec975a71839d0217e7cced7bb9d2db9bc50cd788e0bd57ef0"):(0.26,(1,0),1,(5,7),"be1ab7a72ed22be34fa008d2dfb2028650c1e4db6243afa7c91fedb5e96c2494","07fffffff9ff0f9fcfe7f","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(9,18),(238,233,216),(39,41,37),"0f1a15327db15d1f0047fc1714bbf49f5cfa73eb931551907c5cfef74284e4f7"):(0.26,(1,0),1,(7,10),"8162747aa4ad19faaf8f5a6293667fe57e93397722e5e2532045ddf5686a25f0","0fefffbfdfffff7bffefe","07efff1fdefe7f71ffe7c"),
 (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"00f002d7c5794e3387e4e397f7497f873d7297f6756053587ab07d3c0aa6fb8c"):(0.56,(0,0),2,(5,7),"eb94828ff829e622a7ac392ecaf8181a9bef49a468806ba42e1211f1cb06c273","07cfffffe07c079fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"5817b7d8cb096813fcc92bd8bcc18878e7dcfc7a25d1e61979f6e1a948778b0e"):(0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(23,25,22),(245,241,230),"bb3d2214359cb08f67a9c0f0569a8bef2f617857f6b0456527e68eb93232f3b7"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(23,25,22),(245,241,230),"ff5cec8f3a29b3051e1f32235bf400e976b71c0653592c1c57a3377181adb750"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(23,25,22),(245,241,230),"d02c8241cdf7d0689e132dd5c370925fd766e3f94cf668712a9fc661281cc91f"):(0.26,(1,0),0,(6,10),"9578b2bea24d1311dc87e0828d0a5b8dd10b8105c66fba93e3e311a7808d6c12","07efff1f8ffffff1ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"cf9fa7dfd89c6fa8f5d382f0f2fc7511486341f372500b27fb2db1cd6dcbaffd"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(23,25,22),(245,241,230),"52570b6f5a7a6f80216c578c506670d411845c6173ccaf54eaaf25657a7999f7"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"485062b329ce202e3472433457dc1af75ae48a4a390a93795d244bf3b47a930c"):(0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"023147409f003357c35936c00c20b7a09c581e4507848b18c206b86ccb0484f5"):(0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"93e70bd6f74cd5689593993f6440a6c140b87812382d8c48eeccbd5d670488fb"):(0.42,(0,0),0,(6,10),"9578b2bea24d1311dc87e0828d0a5b8dd10b8105c66fba93e3e311a7808d6c12","07efff1f8ffffff1ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"81eae74abbe9705d66f12f1d67914f7699c5461d7a7a4480e4313318aa70840f"):(0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"011a2945b87241367b5800421295369c583bbc04eee1fbe3f1a068472cf44782"):(0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"0ec280c295d54a06cf4b8fdaceb162a5de0d6afc568fcdf66aab477459bf444c"):(0.42,(0,1),0,(6,10),"76ee4a7f2ac2a17c114666dfcdf4b0118aaa980657474236fbc4fe5cc704f604","07efff3f8fffff73ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"83b7f7c873bf2d76facf48ac392ac7806042cfe007b79f4b85d1db9d755be603"):(0.26,(0,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"851fae1f5e7f991f2fc258bb565b17c196eca2bb090b695b3a8178d5dbe93d87"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"9f3f4c53a1afad5bb6fd07f764d6e02b8342d2b59eeb37ecf9d9b1e94d04e2c5"):(0.26,(1,0),2,(6,7),"d8133f6790684e639d530341c1bd563934769b93d2de22addf175252a7f06793","07effffffc7e1f9fcfe7e","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"c167eae3b5c7367bacd5f74216313be99bdd6b83b8ce26143234e9c59ad739b5"):(0.56,(0,0),2,(5,7),"eb94828ff829e622a7ac392ecaf8181a9bef49a468806ba42e1211f1cb06c273","07cfffffe07c079fcfe7c","07cfff9ff0fe1f83dfe7c"),
 (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"559c72162c921e29019136583f9e2a4e3ddc4e34eb9d06c2fb7478f8c87e08db"):(0.42,(0,1),0,(6,10),"76ee4a7f2ac2a17c114666dfcdf4b0118aaa980657474236fbc4fe5cc704f604","07efff3f8fffff73ffe7e","07efff1f8fffe3f1ffe7e"),
 (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"d0b50e44b3db2d99ff19ea953570517e6564000f7aa007f419dcb80af09201f2"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"9e238b3418a01550c9ad60f7c7e0077fb54f8b5e6979c69645c4aa4735c8933d"):(0.42,(0,0),1,(5,7),"ef2ff50b4d5661ff0939536fa9ab57ea2b234af6939aaccb004e151e377e5dbf","1fcfffffe1fc0fffffe7c","07cfff9bf1ff0f93ffe7c"),
 (("Same inert flat vertical documentary specimen",25,"d"),(9,18),(238,233,216),(39,41,37),"fa547e15f663dba95309ad07f7c37ea08847d0834ef382620d6039ffca23653f"):(0.42,(0,0),2,(7,11),"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3","1feff7bfdffeff70381c0","1fefff1f8fffff70381c0"),
}
RIGAKU_FLOAT_PHASE_SCOPES={k[0]for k in RIGAKU_FLOAT_PHASES}
def floating_phase_lookup(region,text,font,size,target,bg,scope):
 if scope not in RIGAKU_FLOAT_PHASE_SCOPES or font!='twentieth' or size!=15.04 or text!=scope[2] or region.mode!='RGB':return None
 return RIGAKU_FLOAT_PHASES.get((scope,region.size,tuple(target),tuple(bg),SHA(region.tobytes())))
def floating_phase_matches(phase,threshold,trim,j,mm,aa,bb):
 if phase is None:return False
 bits=lambda s:format(sum(1<<i for i in s),'021x')
 return phase==(threshold,trim,j,mm.size,SHA(mm.tobytes()),bits(aa),bits(bb))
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
 profile=profile or SOURCE_FLOATING_SIGNED.get(text);best=0.;md=1.;ma=0.;signed=profile is None;phase=floating_phase_lookup(region,text,font,size,target,bg,source_scope)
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
   for j,(rw,rh,rd,bb) in enumerate(refs):
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
     if profile is not None and aa and bb:
      floor,missing,extra=profile
      signed|=(score>=floor and len(bb-aa)/len(bb)<=missing and len(aa-bb)/len(aa)<=extra and selected_counterform(source_scope,aa,mm)) or floating_phase_matches(phase,threshold,(ltrim,rtrim),j,mm,aa,bb)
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
  if scope in CURRENT_FLOATING_SIGNED or scope in RIGAKU_FLOAT_PHASE_SCOPES:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
 'light-physical-overview':('physical','overview',ZERO),
 'light-physical-enclosure-glazed':('physical','enclosure',ZERO),
 'light-physical-enclosure-cut':('physical','enclosure',CUT),
 'light-physical-side-glazed':('physical','side',ZERO),
 'light-physical-side-cut':('physical','side',CUT),
 'light-physical-rear-glazed':('physical','rear',ZERO),
 'light-physical-rear-cut':('physical','rear',CUT),
 'light-physical-controls':('physical','controls',ZERO),
 'light-physical-auxiliary':('physical','auxiliary',ZERO),
 'light-physical-open-overview':('physical','overview',OPEN),
 'light-physical-open-bay':('physical','bay',OPEN),
 'light-physical-ring':('physical','ring',SECTION),
 'light-physical-sample':('physical','sample',SECTION),
 'light-physical-source':('physical','source',SECTION),
 'light-physical-alternate-ring':('physical','ring',TURNED),
 'light-physical-alternate-receiver':('physical','receiver',TURNED),
 'light-physical-rear-ports':('physical','rearPorts',ZERO),
 'light-original-direct':('direct','overview',ZERO),
 'light-original-direct-front':('direct','front',ZERO),
 'light-original-history':('history','overview',ZERO),
 'dark-physical-overview':('physical','overview',ZERO),
 'dark-physical-enclosure-glazed':('physical','enclosure',ZERO),
 'dark-physical-enclosure-cut':('physical','enclosure',CUT),
 'dark-physical-side-glazed':('physical','side',ZERO),
 'dark-physical-side-cut':('physical','side',CUT),
 'dark-physical-rear-glazed':('physical','rear',ZERO),
 'dark-physical-rear-cut':('physical','rear',CUT),
 'dark-physical-controls':('physical','controls',ZERO),
 'dark-physical-open-overview':('physical','overview',OPEN),
 'dark-physical-sample':('physical','sample',SECTION),
 'dark-physical-alternate-ring':('physical','ring',TURNED)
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
  shade=rigaku_shade_profiles(x['source'],r,matte_rgb(x['theme']));peer=rigaku_shade_peer(i,x,g,paired,root,viewport)if any(v['paired']for v in shade)else None
  counts=raster_proof(im,clip,x,g,peer);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','light-physical-auxiliary','light-physical-sample','light-physical-source','dark-physical-controls','dark-physical-sample'):need(counts['glyphs']>0,'actual selected passive source control label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(N['blobs']==[] and N['bitmaps']==[],'exact original Rigaku source no embedded image Blob creation')
def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 22$',s,re.M)and re.search(r'^# pass 22$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 22 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-05-12-rigaku-physical-native.yml']+['scripts/equipment-models/05-12-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 currentSites=read(common/'sites.json');v=dict(positive=1,negative=12,stationSHA256=currentSites[0]['sha256'],vendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d');need(read(root/'production-paint-selftest.json')==read(common/'production-paint-selftest.json')==v,'actual emitted current source production constructor and paint modeled proof')
 for fn in ('clip22-selftest.json','clip24-selftest.json'):need(read(root/fn)==read(common/fn)=={'positive':4,'negative':4},'exact independent source visual clipping vs actual current native ray interval')
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==78,'exact complete source pin roster')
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
 need(C['schema']=='bts.rigaku.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);scope=source_label_scope((dist/ENTRY.lstrip('/')).read_text());total=inventory(root);frozen_inputs(root,common,revision,run,case);prime_motion(N,C['snapshots']);source_clock(N,E);lexical_presentation_clock(sites);raf_ledger(N,sites,origin);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=False;glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflows(C,N,scope)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,scope,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target=dict((k,tuple(v))for k,v in [["passive-control",["controls","Passive unlit indicator cap 448",None]],["passive-aux",["auxiliary","Passive inactive auxiliary control cap",None]],["native-door-open",["door","Right front sliding panel retained dark passive grip","door"]],["passive-sample",["sample","Same inert flat vertical documentary specimen",None]],["passive-source",["source","Fixed inert blind end cap at documentary reference",None]],["native-angle",["receiver","Same sealed point-detector external charcoal case","angle"]],["dark-passive-control",["controls","Passive unlit indicator cap 448",None]],["dark-passive-sample",["sample","Same inert flat vertical documentary specimen",None]]])
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual eight exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[tuple(v)for v in [["light-enclosure-cut","cut"],["light-enclosure-restore","cut"],["light-side-cut","cut"],["light-side-restore","cut"],["light-rear-cut","cut"],["light-rear-restore","cut"],["section-open","cut"],["return-angle","angle"],["section-close","cut"],["return-door","door"],["dark-enclosure-cut","cut"],["dark-enclosure-restore","cut"],["dark-side-cut","cut"],["dark-side-restore","cut"],["dark-rear-cut","cut"],["dark-rear-restore","cut"],["dark-open-door","door"],["dark-section-open","cut"],["dark-angle","angle"],["dark-return-angle","angle"],["dark-section-close","cut"],["dark-return-door","door"]]] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete exact all source dry panel, linked angular geometry, visual section and native source asset controls')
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
 plan=['light-overview']+["light-enclosure-glazed-view","light-enclosure-cut","light-enclosure-restore","light-side-glazed-view","light-side-cut","light-side-restore","light-rear-glazed-view","light-rear-cut","light-rear-restore"]+['passive-control-view','passive-control']
 if case=='desktop':plan+=['labels-off','labels-on']
 plan+='passive-aux-view passive-aux native-door-open-view native-door-open light-open-overview light-open-bay section-open light-ring passive-sample-view passive-sample passive-source-view passive-source native-angle-view native-angle light-alternate-ring light-alternate-receiver return-angle section-close return-door light-rear-ports'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag'.split()
 plan+=['restore-overview']
 plan+='original-direct direct-overview direct-front original-history history-overview first-return-physical revisit-direct revisit-history return-physical site-dark dark-overview'.split()+["dark-enclosure-glazed-view","dark-enclosure-cut","dark-enclosure-restore","dark-side-glazed-view","dark-side-cut","dark-side-restore","dark-rear-glazed-view","dark-rear-cut","dark-rear-restore"]+'dark-passive-control-view dark-passive-control dark-open-door dark-open-overview dark-section-open dark-passive-sample-view dark-passive-sample dark-angle dark-alternate-ring dark-return-angle dark-section-close dark-return-door terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan and [(a['name'],a['target'])for a in A if a['kind']=='reset']==[('restore-overview','overview')],'exact complete ordered current native source action plan and real Reset button')
 selectRows=[e for e in N['events']if e['id']=='rigaku-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];imageByName={i['name']:i for i in I}
 for i in I:
  peer=imageByName.get('light-'+i['name'][5:])if i['name'].startswith('dark-')else None;paired=(peer,S[peer['before']],S[peer['after']],G[peer['geometry']])if peer else None
  usedG.add(i['geometry']);counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,paired))
 glassCounts={}
 for theme in ('light','dark'):
  glassCounts[theme]={}
  for view in GLASS_PATHS:
   panel=imageByName[theme+'-physical-'+view+'-glazed'];cut=imageByName[theme+'-physical-'+view+'-cut']
   with Image.open(root/panel['full'])as im,Image.open(root/cut['full'])as peer:
    result=source_glass_pair(im.convert('RGB'),S[panel['before']],G[panel['geometry']],peer.convert('RGB'),S[cut['before']],G[cut['geometry']])
   need(not set(result).intersection(glassCounts[theme]),'each exact source glass pane consumed once per current theme');glassCounts[theme].update(result)
  need(len(glassCounts[theme])==4,'all four actual source panes proven with independent paired native hulls each theme')
 need(usedG==set(G)and len(paintIDs)==7 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==7 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==8 and not N['staleRayArms'],'all current native source geometry/paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),glassSamples=sum(sum(a.values())for a in glassCounts.values()),glassPanes=glassCounts,files=total,context=ctx)


# Immutable first natural official source-observer producer failure.
# Old native source interaction is retained as partial and never credited
# as a completed current capture or native union. No retrospective pass.
FIRST_RUN=53252694118
FIRST_HEAD='22a858a296a7ef34fae4bc20634b5bfe31418d43'
FIRST_TREE='d5a34198cfc850f110f050a75300171817326b3c'
FIRST_BRANCH='equipment/qa-05-12-rigaku-physical-first-f6cfd4'
FIRST_STEP=13
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53252694118,\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\",\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-12-rigaku-physical-native.yml\",\"workflow_id\":477465393},\"jobs\":[{\"id\":164913394625,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53252694118,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164913394610,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53252694118,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164913394321,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53252694118,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164913394558,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53252694118,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164915155518,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53252694118,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18446957999,\"name\":\"rigaku-physical-desktop\",\"size_in_bytes\":2166970,\"digest\":\"sha256:17341315dd405556b56f15f6bb08a17f9312077a616a77fbffe7565cc57e5364\",\"expired\":false,\"workflow_run\":{\"id\":53252694118,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\"}},{\"id\":18447467985,\"name\":\"rigaku-physical-narrow_320\",\"size_in_bytes\":1691263,\"digest\":\"sha256:85e79335326ecd2ab8f580daf29aab131e6ecf16d95d6f04259ab39d6dce917a\",\"expired\":false,\"workflow_run\":{\"id\":53252694118,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\"}},{\"id\":18446433965,\"name\":\"rigaku-physical-narrow_390\",\"size_in_bytes\":1753952,\"digest\":\"sha256:ad5788a3326f187e8b6a307dd8b782757f7982fc0fbe8d4fbaac89f6909b6c51\",\"expired\":false,\"workflow_run\":{\"id\":53252694118,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\"}},{\"id\":18446907938,\"name\":\"rigaku-physical-narrow_768\",\"size_in_bytes\":2056066,\"digest\":\"sha256:b2cfaf034ced40b372acc892458bee817f48ba06575d0cc472f5b8cf19d77fdc\",\"expired\":false,\"workflow_run\":{\"id\":53252694118,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\"}},{\"id\":18447383002,\"name\":\"rigaku-physical-strict-union\",\"size_in_bytes\":444776,\"digest\":\"sha256:3b473050a6c0d254d06c3e67bcc88b2cafa789f9d20136dc0a0fdcead339aa07\",\"expired\":false,\"workflow_run\":{\"id\":53252694118,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-first-f6cfd4\",\"head_sha\":\"22a858a296a7ef34fae4bc20634b5bfe31418d43\"}}]}")
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=0,captureRed=4,strictRed=True,strictFailedStep=FIRST_STEP,nativeStarted=True,nativeQualified=False,partialNativeImages=28,nativeRayReceipts=0,reason='four genuine partial native captures rejected at actual current source lexical grant: observer donor near .002 versus exact source .001/12; zero native ray grants, official strict RED')
FIRST_ACTIONS=['light-overview','light-enclosure-glazed-view','light-enclosure-cut','light-enclosure-restore','light-side-glazed-view','light-side-cut','light-side-restore','light-rear-glazed-view','light-rear-cut','light-rear-restore','passive-control-view']
FIRST_IMAGES=['light-physical-overview','light-physical-enclosure-glazed','light-physical-enclosure-cut','light-physical-side-glazed','light-physical-side-cut','light-physical-rear-glazed','light-physical-rear-cut']
FIRST_CASES={'desktop':(262,267,57,15,109),'narrow_320':(284,289,63,23,115),'narrow_390':(284,289,63,23,115),'narrow_768':(273,278,56,21,108)}
FIRST_DIGESTS={45876:'c991e1e9e2df7bf7beac2910a64950597c47a22e5f64ee34247234f3e7dc7145',108703:'6a4e66234faded1a3dd80c80ae0d52cf40c67d446cfe5ee9d474567dec5a123d',572732:'f9a817136d1b533719856e085c7463b5973788db53101b3c8dc0c998cfb6ff7d'}
FIRST_COMMON={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first official Rigaku RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({q['id']for q in jobs['jobs']})==5,'exact first five official jobs')
 j=[]
 for q in jobs['jobs']:
  need(q['head_sha']==FIRST_HEAD and q['head_branch']==FIRST_BRANCH and q['run_attempt']==1,'exact first official source revision/branch/attempt')
  j.append({**{k:q[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:u[k]for k in ('name','status','conclusion','number')}for u in q['steps']]})
 need(sorted(j,key=lambda q:q['name'])==FIRST_EXPECTED['jobs'],'exact prior all four native producer RED and strict RED official steps')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({q['id']for q in arts['artifacts']})==5,'exact five original first official raw artifacts')
 a=[{k:q[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for q in arts['artifacts']]
 need(sorted(a,key=lambda q:q['name'])==FIRST_EXPECTED['artifacts'],'exact first authenticated original artifact identities, raw bytes/digest and actual source/run lineage')
 return FIRST_MARK
def first_members(names,manifest,strict):
 common=FIRST_COMMON|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}
 if strict:expected=common|{'jobs.json','union.json'}
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{v+'-'+k+'.png'for v in FIRST_IMAGES for k in ('viewport','model')}
 need(len(names)==len(set(names))==(36 if strict else 55) and set(names)==expected,'exact original prior partial native ZIP member roster; no fabricated terminal native results or published body flush')
def first_partial(C,status,case):
 early,bubble,token,frames,events=FIRST_CASES[case];N=C['native'];T=C['transport'];vp=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]
 need(C['schema']=='bts.rigaku.physical-native-capture.v1' and C['case']==case and C['revision']==FIRST_HEAD and C['viewport']==vp and status['case']==case and status['revision']==FIRST_HEAD and status['pageerrors']==[] and type(status['error'])is str and status['error'].endswith('AssertionError: actual source renderer lexical grant\n'),'actual original partial native observer failure and no product page error')
 need(len(C['snapshots'])==37 and len(C['geometry'])==14 and [q['name']for q in C['actions']]==FIRST_ACTIONS and [q['name']for q in C['images']]==FIRST_IMAGES and C['snapshots'][-1]['name']=='passive-control:before'and C['geometry'][-1]['name']=='passive-control:pre-geometry'and C['snapshots'][-1]['source']['selected'] is C['geometry'][-1]['source']['selected'] is None,'exact original first prior source partial sequence, 7 earlier images and first ray failed, no terminal or completed ray credit')
 need(len(N['events'])==events and len(N['frames'])==frames and N['arms']==N['raySetups']==N['hits']==N['staleRayArms']==[] and len(N['binds'])==len(T['binds'])==1 and len(T['pauseEvents'])==2 and T['nativeHits']==[] and T['debugErrors']==['exact native current lexical grant'],'exact old genuine native renderer grant then failed actual source observer ray arm, no qualifying native hit')
 pp=T['pauseEvents'];ex=pp[1]['evaluationException'];need([q['ordinal']for q in pp]==[1,2]and all(q['resume']=={}and q['pausedAfterResume'] is False for q in pp)and pp[1]['location']['lineNumber']==0 and pp[1]['location']['columnNumber']==42930 and ex['exception']['description'].splitlines()[0]=='Error: Foreign actual native pre-clip state'and ex['stackTrace']['callFrames'][0]['functionName']=='q.nativeHit'and 'evaluationException'not in pp[0],'actual first exact source debugger paused at preclip source site, observer mismatch and genuine resumed source')
 a=[q for q in N['events']if q['ordinal']in(early,bubble)]
 need(len(a)==2 and [q['ordinal']for q in a]==[early,bubble] and [q['stage']for q in a]==['early','bubble'] and all(q['type']=='pointerup'and q['id']==DOC and q['token']==token and q['trusted']is q['targetCurrent']is q['pointOwnsCanvas']is q['primary']is True and q['pointOwner']==DOC and q['button']==q['buttons']==0 and q['source']['asset']=='physical' and q['source']['view']=='controls' and q['source']['serial']==12 and q['source']['pose']==ZERO for q in a),'exact prior native source trusted first passive control selection event')
 need(a[0]['source']['selected'] is None and a[0]['source']['anchor'] is None and a[1]['source']['selected']==N['frames'][-1]['source']['selected']=='Passive unlit indicator cap 448'and a[1]['source']['anchor']['path']==[0,13,127] and a[1]['source']['anchor']==N['frames'][-1]['source']['anchor'],'actual source click continued after observer throw, same source selection but no actual native ray grant')
 need(all(len(T[k])==26 for k in ('requests','responses','finished'))and set(T['requests'])==set(T['responses'])==set(T['finished']) and T['bodies']==T['serverBodies']=={} and T['paused']is False and T['activePauseOrdinal'] is None and T['failures']==T['redirects']==[],'exact genuine prior partial native requests, no completed source body/terminal flush')
 need(len(N['digests'])==3 and {q['bytes']:q['sha256']for q in N['digests']}==FIRST_DIGESTS and all(q['algorithm']=='SHA-256'for q in N['digests']) and N['blobs']==N['bitmaps']==N['rafRequests']==N['rafCallbacks']==N['rafObserverErrors']==N['writes']==N['themeWrites']==[] and len(N['paints'])==7 and len(N['measurements'])==2,'actual original source digest and seven native plaque paints, partial first only, no dry motion claimed')
 return True
def first_png_custody(z,C):
 need([q['name']for q in C['images']]==FIRST_IMAGES,'exact original prior 7 image names')
 for i in C['images']:
  need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','exact original first actual native source PNG names')
  f=z.read(i['full']);m=z.read(i['model']);need((len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact original first retained native image bytes')
  with Image.open(io.BytesIO(f))as im,Image.open(io.BytesIO(m))as mi:
   clip=i['clip'];need(ints(clip,4)and 0<=clip[0]<clip[2]<=im.width and 0<=clip[1]<clip[3]<=im.height and im.size==tuple(C['viewport']) and im.convert('RGB').crop(tuple(clip)).tobytes()==mi.convert('RGB').tobytes() and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual prior partial viewport PNG and same retained exact source crop; not strict native qualification')
 return True
def first_strict_partial(z,names):
 need('capture.json'not in names and 'status.json'not in names and z.read('union.json')==b'','exact first official strict RED empty union, no fabricated native qualification')
 j=json.loads(z.read('jobs.json'),object_pairs_hook=unique_pairs);need(j['total_count']==len(j['jobs'])==5 and len({q['id']for q in j['jobs']})==5,'exact prior strict contemporaneous actual job roster')
 want={q['name']:q for q in FIRST_EXPECTED['jobs']}
 for q in j['jobs']:
  need(q['name']in want and q['id']==want[q['name']]['id'] and q['head_sha']==FIRST_HEAD and q['head_branch']==FIRST_BRANCH and q['run_attempt']==1,'actual first strict contemporaneous source SHA/job identity')
  if q['name']=='strict-union':need(q['status']=='in_progress'and q['conclusion'] is None,'old first strict actual in-progress API snapshot, not final acceptance')
  else:need(q['status']=='completed'and q['conclusion']=='failure','actual old strict saw all four native producer RED')
 return True
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first official run metadata')
 need({q.name for q in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact original five official first raw ZIPs')
 now=read(common/'lineage.json')
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original first raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='rigaku-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact first actual original raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact historical first QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source, lexical graph and source helper proof '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact original emitted pinned current source module bytes '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':97}and rz('browser-selftest.json')=={'positive':8,'negative':25}and rz('union-selftest.json')=={'positive':2208,'negative':2007},'exact prior dual and immutable old modeled prerequisite receipts, not current model')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 22$',t,re.M)and re.search(r'^# pass 22$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact prior original source TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'actual original successful source build')
   if strict:first_strict_partial(z,ns)
   else:
    case=q['name'].removeprefix('rigaku-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact prior original partial native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact prior immutable first natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact actual prior partial native artifact inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact prior original partial artifact body '+n)
    status=rz('status.json');C=rz('capture.json');need(z.read('browser.log').decode()==status['error']+'\n'and first_partial(C,status,case) and first_png_custody(z,C),'exact prior original honest producer failure and partial native image custody')
 return FIRST_MARK

# Immutable second natural official native producer GREEN, strict native union RED.
# The full previous native captures are retained but never promoted by this guard.
SECOND_RUN=53254457935
SECOND_HEAD='1f56623ceb0c42b6c10b2d397c615593e2251941'
SECOND_TREE='f274807b5c97931b3fd0af4aac7c28a0cfa71110'
SECOND_BRANCH='equipment/qa-05-12-rigaku-physical-second-f6cfd4'
SECOND_CASES=json.loads("{\"desktop\":{\"case\":\"desktop\",\"size\":9830772,\"sha\":\"16ded476b8772cec3d05459aca551f22a08280fee5559a14e4b782a309035071\",\"members\":129,\"counts\":{\"snapshots\":212,\"geometry\":77,\"actions\":74,\"images\":31},\"native\":{\"events\":687,\"frames\":142,\"rafRequests\":54,\"rafCallbacks\":54,\"arms\":8,\"raySetups\":8,\"hits\":8,\"binds\":1,\"paints\":7,\"measurements\":84},\"transport\":{\"requests\":26,\"responses\":26,\"finished\":26,\"bodies\":26,\"serverBodies\":26,\"pauseEvents\":9,\"nativeHits\":8,\"binds\":1,\"debugErrors\":0},\"context\":1,\"terminal\":\"terminal:before\"},\"narrow_320\":{\"case\":\"narrow_320\",\"size\":7000134,\"sha\":\"183b04ce654afa0896ca3e0301bdd96d39ee7d527ce2313abc8d512796b511ca\",\"members\":129,\"counts\":{\"snapshots\":195,\"geometry\":75,\"actions\":66,\"images\":31},\"native\":{\"events\":640,\"frames\":254,\"rafRequests\":140,\"rafCallbacks\":140,\"arms\":8,\"raySetups\":8,\"hits\":8,\"binds\":1,\"paints\":7,\"measurements\":84},\"transport\":{\"requests\":26,\"responses\":26,\"finished\":26,\"bodies\":26,\"serverBodies\":26,\"pauseEvents\":9,\"nativeHits\":8,\"binds\":1,\"debugErrors\":0},\"context\":1,\"terminal\":\"terminal:before\"},\"narrow_390\":{\"case\":\"narrow_390\",\"size\":7301444,\"sha\":\"f38e4db011e5ad2e9c5fb23b88eb941f783243e124d5b89bf9fb77e0d6b77cbc\",\"members\":129,\"counts\":{\"snapshots\":195,\"geometry\":75,\"actions\":66,\"images\":31},\"native\":{\"events\":640,\"frames\":315,\"rafRequests\":201,\"rafCallbacks\":201,\"arms\":8,\"raySetups\":8,\"hits\":8,\"binds\":1,\"paints\":7,\"measurements\":84},\"transport\":{\"requests\":26,\"responses\":26,\"finished\":26,\"bodies\":26,\"serverBodies\":26,\"pauseEvents\":9,\"nativeHits\":8,\"binds\":1,\"debugErrors\":0},\"context\":1,\"terminal\":\"terminal:before\"},\"narrow_768\":{\"case\":\"narrow_768\",\"size\":8777593,\"sha\":\"c00ea6b3d437fe81b2c664ceaf455e3183ff14143742e5fc80cd823b69e1f770\",\"members\":129,\"counts\":{\"snapshots\":195,\"geometry\":75,\"actions\":66,\"images\":31},\"native\":{\"events\":619,\"frames\":175,\"rafRequests\":76,\"rafCallbacks\":76,\"arms\":8,\"raySetups\":8,\"hits\":8,\"binds\":1,\"paints\":7,\"measurements\":72},\"transport\":{\"requests\":26,\"responses\":26,\"finished\":26,\"bodies\":26,\"serverBodies\":26,\"pauseEvents\":9,\"nativeHits\":8,\"binds\":1,\"debugErrors\":0},\"context\":1,\"terminal\":\"terminal:before\"}}")
SECOND_PUBLISHED=set(json.loads("[\"/_astro/BufferGeometryUtils.C2ZuqmFE.js\",\"/_astro/GLTFLoader.DEQ_xH2x.js\",\"/_astro/OrbitControls.CvX0IEyR.js\",\"/_astro/SiteSearch.CyoqXoau.js\",\"/_astro/client.BpK0GUeu.js\",\"/_astro/hooks.module.Dtm_W4Ov.js\",\"/_astro/index.ETcVc8vt.css\",\"/_astro/jsxRuntime.module.DyQSt29u.js\",\"/_astro/preact.module.D9mvYqus.js\",\"/_astro/preload-helper.BlTxHScW.js\",\"/_astro/review.BkN4bB7L.css\",\"/_astro/review.astro_astro_type_script_index_0_lang.Dqev3Jok.js\",\"/_astro/three.core.NlUKceL7.js\",\"/_astro/three.module.CPZQEbcc.js\",\"/equipment/05-12/dmax-b.glb\",\"/favicon.ico\",\"/fonts/futura/Futura-Book.ttf\",\"/fonts/tex-gyre-schola/texgyreschola-italic.otf\",\"/fonts/tex-gyre-schola/texgyreschola-regular.otf\",\"/fonts/twentieth-century/Twentieth-Century-Bold.ttf\",\"/scripts/theme.js\",\"/scripts/viewer-theme.js\",\"/simulations/crystal-palace/working-models/05-12.glb.gz\",\"/simulations/equipment/05-12/review/index.html\",\"/styles/theme.css\",\"/styles/viewer-theme.css\"]"))
SECOND_STEP=14
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53254457935,\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\",\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-05-12-rigaku-physical-native.yml\",\"workflow_id\":477465393},\"jobs\":[{\"id\":164919011988,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53254457935,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164919011977,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53254457935,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164919012065,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53254457935,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164919011768,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53254457935,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164921080688,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53254457935,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Rigaku D/Max-B source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve and independently verify exact first official Rigaku partial native producer RED\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18448457077,\"name\":\"rigaku-physical-desktop\",\"size_in_bytes\":9830772,\"digest\":\"sha256:16ded476b8772cec3d05459aca551f22a08280fee5559a14e4b782a309035071\",\"expired\":false,\"workflow_run\":{\"id\":53254457935,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\"}},{\"id\":18448555789,\"name\":\"rigaku-physical-narrow_320\",\"size_in_bytes\":7000134,\"digest\":\"sha256:183b04ce654afa0896ca3e0301bdd96d39ee7d527ce2313abc8d512796b511ca\",\"expired\":false,\"workflow_run\":{\"id\":53254457935,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\"}},{\"id\":18447743233,\"name\":\"rigaku-physical-narrow_390\",\"size_in_bytes\":7301444,\"digest\":\"sha256:f38e4db011e5ad2e9c5fb23b88eb941f783243e124d5b89bf9fb77e0d6b77cbc\",\"expired\":false,\"workflow_run\":{\"id\":53254457935,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\"}},{\"id\":18447309560,\"name\":\"rigaku-physical-narrow_768\",\"size_in_bytes\":8777593,\"digest\":\"sha256:c00ea6b3d437fe81b2c664ceaf455e3183ff14143742e5fc80cd823b69e1f770\",\"expired\":false,\"workflow_run\":{\"id\":53254457935,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\"}},{\"id\":18448621612,\"name\":\"rigaku-physical-strict-union\",\"size_in_bytes\":9181271,\"digest\":\"sha256:177e941fc85a01dd1dd0cdd97e0ca1d5f3e4b790aef6ca60195f36a4d8ee503e\",\"expired\":false,\"workflow_run\":{\"id\":53254457935,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-05-12-rigaku-physical-second-f6cfd4\",\"head_sha\":\"1f56623ceb0c42b6c10b2d397c615593e2251941\"}}]}")
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=SECOND_STEP,nativeStarted=True,nativeQualified=False,nativeImages=124,nativeRayReceipts=32,reason='four genuine full native producer captures GREEN; official strict RED at independently registered documentary source plaque signed continuity phase; no retroactive qualification')
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second official Rigaku RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({q['id']for q in jobs['jobs']})==5,'exact second five official jobs')
 j=[]
 for q in jobs['jobs']:
  need(q['head_sha']==SECOND_HEAD and q['head_branch']==SECOND_BRANCH and q['run_attempt']==1,'exact second official source revision/branch/attempt')
  j.append({**{k:q[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:u[k]for k in ('name','status','conclusion','number')}for u in q['steps']]})
 need(sorted(j,key=lambda q:q['name'])==SECOND_EXPECTED['jobs'],'exact prior second four producer GREEN and strict official RED steps')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({q['id']for q in arts['artifacts']})==5,'exact five original second official raw artifacts')
 a=[{k:q[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for q in arts['artifacts']]
 need(sorted(a,key=lambda q:q['name'])==SECOND_EXPECTED['artifacts'],'exact second authenticated original artifact identities, raw bytes/digest and actual source/run lineage')
 return SECOND_MARK
def second_members(names,manifest,strict):
 common=FIRST_COMMON|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|{'published/'+p.lstrip('/')for p in SECOND_PUBLISHED}
 if strict:expected=common|{'jobs.json','union.json','prior-first-verified.json'}|{'prior-first/'+n for n in ('run.json','jobs.json','artifacts.json')}|{'prior-first/'+q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']}
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{v+'-'+k+'.png'for v in IMAGE_NAMES for k in ('viewport','model')}
 need(len(names)==len(set(names))==(71 if strict else 129) and set(names)==expected,'exact original second prior native ZIP member roster and nested first RED, no invented union result')
def second_capture(C,status,case):
 w=SECOND_CASES[case];N=C['native'];T=C['transport'];vp=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844]
 need(C['schema']=='bts.rigaku.physical-native-capture.v1'and C['case']==case and C['revision']==SECOND_HEAD and C['viewport']==vp and status==dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]),'actual original second full native producer GREEN, not strict qualification')
 need(all(len(C[k])==n for k,n in w['counts'].items())and all(len(N[k])==n for k,n in w['native'].items())and all(len(T[k])==n for k,n in w['transport'].items()),'exact original second retained source native receipt census')
 need(N['contexts']==w['context'] and len({q['name']for q in C['snapshots']})==len(C['snapshots']) and len({q['name']for q in C['geometry']})==len(C['geometry']) and [q['name']for q in C['images']]==IMAGE_NAMES,'exact original second unique source native evidence roster')
 end=C['snapshots'][-1];need(end['name']==w['terminal']=='terminal:before'and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost']and N['stats']['bad']==0 and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual original second terminal native software source pose, no hardware qualification')
 need(len(N['digests'])==3 and {q['bytes']:q['sha256']for q in N['digests']}==FIRST_DIGESTS and N['staleRayArms']==N['rafObserverErrors']==[]and T['debugErrors']==T['failures']==T['redirects']==[]and T['paused']is False and T['activePauseOrdinal']is None,'exact second original source immutable digests and native observer completion')
 need(set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies']) and {q['path']for q in T['serverBodies'].values()}==SECOND_PUBLISHED,'complete original second actual 26 native request-body roster')
 return True
def second_png_custody(z,C):
 need([q['name']for q in C['images']]==IMAGE_NAMES,'exact original second 31 image names')
 for i in C['images']:
  need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','exact original second actual native source PNG names')
  f=z.read(i['full']);m=z.read(i['model']);need((len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact original second retained native image bytes')
  with Image.open(io.BytesIO(f))as im,Image.open(io.BytesIO(m))as mi:
   clip=i['clip'];need(ints(clip,4)and 0<=clip[0]<clip[2]<=im.width and 0<=clip[1]<clip[3]<=im.height and im.size==tuple(C['viewport']) and im.convert('RGB').crop(tuple(clip)).tobytes()==mi.convert('RGB').tobytes() and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual second viewport PNG and same retained exact source crop; no retrospective strict qualification')
 return True
def second_strict_meta(z,names):
 need('capture.json'not in names and 'status.json'not in names and z.read('union.json')==b'','exact second official strict RED empty union, no fabricated native qualification')
 j=json.loads(z.read('jobs.json'),object_pairs_hook=unique_pairs);need(j['total_count']==len(j['jobs'])==5 and len({q['id']for q in j['jobs']})==5,'exact prior second strict contemporaneous actual job roster')
 want={q['name']:q for q in SECOND_EXPECTED['jobs']}
 for q in j['jobs']:
  need(q['name']in want and q['id']==want[q['name']]['id'] and q['head_sha']==SECOND_HEAD and q['head_branch']==SECOND_BRANCH and q['run_attempt']==1,'actual second strict contemporaneous source SHA/job identity')
  if q['name']=='strict-union':need(q['status']=='in_progress'and q['conclusion'] is None,'old second strict actual in-progress API snapshot, not final acceptance')
  else:need(q['status']=='completed'and q['conclusion']=='success','actual old second strict saw all four native producer GREEN')
 def readnested(n):return json.loads(z.read('prior-first/'+n+'.json'),object_pairs_hook=unique_pairs)
 need(first_meta_values(readnested('run'),readnested('jobs'),readnested('artifacts'))==FIRST_MARK and json.loads(z.read('prior-first-verified.json'),object_pairs_hook=unique_pairs)==FIRST_MARK,'exact retained second prior first official immutable RED marker and nested direct API')
 return True
def second_strict_partial(z,names):
 need(second_strict_meta(z,names),'exact original second strict metadata and nested first mark')
 for q in FIRST_EXPECTED['artifacts']:
  b=z.read('prior-first/'+q['name']+'.zip');need(len(b)==q['size_in_bytes'] and 'sha256:'+SHA(b)==q['digest'],'exact unchanged first original raw nested in second strict '+q['name'])
 return True
def second_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(second_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==SECOND_MARK,'exact immutable second official run metadata')
 need({q.name for q in root.glob('*.zip')}=={q['name']+'.zip'for q in SECOND_EXPECTED['artifacts']},'exact original five official second raw ZIPs')
 now=read(common/'lineage.json');published={}
 for q in SECOND_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original second raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='rigaku-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact second actual original raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');second_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact historical second QA tree and unchanged approved source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact second/current unchanged source, lexical graph and source helper proof '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact second original emitted pinned current source module bytes '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':97}and rz('browser-selftest.json')=={'positive':11,'negative':42}and rz('union-selftest.json')=={'positive':2217,'negative':2091},'exact prior second dual and immutable old modeled receipts, not current model')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 22$',t,re.M)and re.search(r'^# pass 22$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact prior second original source TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'actual second original successful source build')
   if strict:
    second_strict_partial(z,ns);need(set(published)==SECOND_PUBLISHED,'exact prior four capture published roster before strict');
    for p,v in published.items():
     b=z.read('published/'+p.lstrip('/'));need(v==dict(bytes=len(b),sha256=SHA(b)),'exact original second strict independently built published body '+p)
   else:
    case=q['name'].removeprefix('rigaku-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact original second native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second immutable natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact actual prior second native artifact inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact prior second original native artifact body '+n)
    status=rz('status.json');C=rz('capture.json');need(z.read('browser.log')==b'' and second_capture(C,status,case) and second_png_custody(z,C),'exact prior second honest complete producer and native image custody; official strict RED')
    for r in C['transport']['serverBodies'].values():
     p=r['path'];b=z.read('published/'+p.lstrip('/'));v=dict(bytes=len(b),sha256=SHA(b));need(v==dict(bytes=r['bytes'],sha256=r['sha256']) and (p not in published or published[p]==v),'exact second original actual published native body '+p);published[p]=v
 return SECOND_MARK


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
 for p in (ZERO,OPEN,SECTION,TURNED,CUT):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,angle=True),dict(ZERO,angle=float('nan')),dict(ZERO,angle=-.01),dict(ZERO,angle=1+.0001),dict(ZERO,angle=float('inf')),dict(ZERO,unknown=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,angle=1/2),True))
 for p,q in ((ZERO,OPEN),(OPEN,ZERO)):yes(lambda p=p,q=q:need(transition(p,'door')==q,'exact paired source dry pose'))
 for k in ('polish','travel','turret','focus','x-plus','z-minus'):no(lambda k=k:transition(ZERO,k))
 for k in ('door','angle','cut'):yes(lambda k=k:source_pose(transition(ZERO,k),True))
 no(lambda:transition(CUT,'door'));no(lambda:source_pose(dict(ZERO,cut=.5)))
 yes(lambda:need(rect(dict(x=0,y=0,width=2,height=3,right=2,bottom=3)),'rect'))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==31,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="rigaku-doc-root"><section><div id="rigaku-doc-frame"><div id="rigaku-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':419,'triangles':53290},'direct':{'meshes':144,'triangles':6732},'history':{'meshes':214,'triangles':13436}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==7,'exact source native plaque roster'))
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  for j,original in enumerate(w['lines']):
   anchor=[w['width']/2,w['height']*(j+1)/(len(w['lines'])+1)];adv,ref,rb,_=font_label_ref(original,sz,'alphabetic');shift=round(sz*.285*64)/64;metric=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift]
   mask=Image.new('L',(w['width'],w['height']));mask.paste(ref,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
   yes(lambda:line_shape(mask,original,sz,anchor,adv,metric,None,shift,w))
   no(lambda:line_shape(Image.new('L',mask.size),original,sz,anchor,adv,metric,None,shift,w))
   # Current real source letter negative, same exact slot with filled area, no broad raster credit.
   wrong=Image.new('L',mask.size);ImageDraw.Draw(wrong).rectangle((round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1]),round(anchor[0]+rb[2])-1,round(anchor[1]+shift+rb[3])-1),fill=255)
   no(lambda:line_shape(wrong,original,sz,anchor,adv,metric,None,shift,w))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=419,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,OPEN):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('sample','matrix',[0]*16),('sample','position',[0,.01,0]),('receiver','rotation',[.1,0,0]),('base','visible',False),('sample','scale',[1,.01,1]),('sample','parent','foreign'),('door','path',[999]),('base','uuid',q0['parts']['receiver']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(OPEN,view='sample'),E));yes(lambda:source_state(st(ZERO,view='sample'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='sample',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 def native_motion_model(p,k='door',mode='none'):
  goal=transition(p,k);v='enclosure' if k=='door' else 'receiver';old=st(p,view=v);new=st(goal,view=v);new['serial']=2;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name='Right front sliding panel retained dark passive grip' if k=='door' else 'Same sealed point-detector external charcoal case'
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
  base=dict(token=1,type='click',id='rigaku-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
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
  foreign='angle' if j=='door' else 'door';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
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
 for p in (ZERO,OPEN):native_motion_model(p,'door')
 for p in (SECTION,TURNED):native_motion_model(p,'angle')
 native_motion_model(ZERO,'door','button');native_motion_model(ZERO,'door','ray')
 native_motion_model(SECTION,'angle','button');native_motion_model(SECTION,'angle','ray')
 for old,k,goal in ((ZERO,'cut',CUT),(CUT,'cut',ZERO),(OPEN,'cut',SECTION),(SECTION,'cut',OPEN),(SECTION,'angle',TURNED),(TURNED,'angle',SECTION)):
  yes(lambda old=old,k=k,goal=goal:need(transition(old,k)==goal,'exact reversible source enclosure and independently held angle'))
 no(lambda:transition(SECTION,'door'))

 # Source exact instantaneous cut action: actual independent current
 # pose/group roster and completed native-shaped synchronous frame, not
 # credit as a dry interpolation; one genuine currentFrame translated prefix.
 def cut_model(prefix=False):
  old=st(ZERO,view='enclosure');new=st(CUT,view='enclosure');new['serial']=2;c=oracle(['--camera','enclosure',253,458,'physical'])
  r=mkrect(26,200,253,458);r2=mkrect(26,100,253,458) if prefix else r
  c.update(scene='scene',camera='camera',context=1,currentCanvas=True,rect=r,scroll=[0,0],backing=[253,458],pixelRatio=1,nativeLost=False,renderOrdinal=1)
  d=dict(c,rect=r2,scroll=[0,100]if prefix else[0,0],renderOrdinal=20)
  old['lastFrame']=dict(x=r['x'],y=r['y'],width=253,height=458,ratio=1,w=253,h=458);new['lastFrame']=dict(old['lastFrame'],y=r2['y'])
  ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0);x=dict(ident,source=old,camera=c,ordinal=2,time=2);z=dict(ident,source=new,camera=d,ordinal=50,time=50)
  event=dict(ident,id='rigaku-doc-cut',tag='BUTTON',type='click',view=None,token=1,trusted=True,targetCurrent=True,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False)
  early=dict(event,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(event,stage='bubble',phase=3,ordinal=30,time=30,source=new)
  def fr(q,n):return dict(source=q,ordinal=n,afterOrdinal=n+1,raf=None,scene='scene',camera='camera',context=1,currentCanvas=True,cameraMatrix=c['matrix'],projection=c['projection'],backing=[253,458],backingAfter=[253,458],viewport=[0,0,253,458],viewportAfter=[0,0,253,458],pixelRatio=1,rect=r2,nativeLost=False,nativeLostAfter=False,before=dict(draws=1,clears=1),after=dict(draws=2,clears=2))
  q=fr(dict(new,lastFrame=None),20);rows=[fr(old,10),q]if prefix else[q];N=dict(events=[early,bubble],frames=rows,rafRequests=[],rafCallbacks=[],arms=[],hits=[]);a=dict(control='cut')
  yes(lambda:native_cut_action(a,x,z,N,E,early))
  for wrong in (dict(a,control='door'),dict(a,control='angle')):no(lambda wrong=wrong:native_cut_action(wrong,x,z,N,E,early))
  for wrong in (dict(new,selected='foreign'),dict(new,pose=ZERO),dict(new,parts=old['parts']),dict(new,serial=4),dict(new,physical='foreign')):
   no(lambda wrong=wrong:native_cut_action(a,x,dict(z,source=wrong),N,E,early))
  for field,value in [('id','foreign'),('trusted',False),('source',dict(new,labelOn=False)),('token',2),('ordinal',15)]:
   badN=dict(N,events=[early,dict(bubble,**{field:value})]);no(lambda badN=badN:native_cut_action(a,x,z,badN,E,early))
  for wrong in (dict(q,raf={'token':1}),dict(q,source=old),dict(q,currentCanvas=False),dict(q,projection=[0]*16)):
   badN=dict(N,frames=rows[:-1]+[wrong]);no(lambda badN=badN:native_cut_action(a,x,z,badN,E,early))
  no(lambda:native_cut_action(a,x,z,dict(N,rafRequests=[dict(ordinal=11)]),E,early))
  if prefix:no(lambda:native_cut_action(a,x,z,dict(N,frames=[rows[0],dict(rows[0],ordinal=13,afterOrdinal=14),q]),E,early))
 for p in (False,True):cut_model(p)

 # Exact current Reset button versus named-view ID and current source
 # camera. Synthetic rows are only closed modeled adversaries.
 old=st(ZERO,view='rearPorts');new=st(ZERO,view='overview');new['serial']=2
 c=oracle(['--camera','overview',253,458,'physical']);c['rect']=mkrect(0,0,253,458)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0);x=dict(ident,source=old,ordinal=1,time=1);z=dict(ident,source=new,ordinal=20,time=20,camera=c)
 ev=dict(ident,id='rigaku-doc-reset',view=None,tag='BUTTON',type='click',token=1,trusted=True,targetCurrent=True,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False)
 early=dict(ev,source=old,ordinal=3,time=3,stage='early',phase=1);late=dict(ev,source=new,ordinal=15,time=15,stage='bubble',phase=3);ff=dict(source=new,ordinal=7,afterOrdinal=8);N=dict(events=[early,late],frames=[ff],themeWrites=[],hits=[]);a=dict(kind='reset',target='overview')
 yes(lambda:action_check(a,x,z,{},N,E,[],'local',set()))
 for field,value in [('id','rigaku-doc-view-overview'),('id','foreign'),('view','overview'),('source',dict(old,physical='foreign')),('trusted',False)]:
  badN=dict(N,events=[dict(early,**{field:value}),late]);no(lambda badN=badN:action_check(a,x,z,{},badN,E,[],'local',set()))
 no(lambda:action_check(dict(a,target='rear'),x,z,{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,dict(z,camera=dict(c,matrix=[0]*16)),{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,z,{},dict(N,frames=[dict(ff,ordinal=16,afterOrdinal=17)]),E,[],'local',set()))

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
  o='http://127.0.0.1:9999';f='/_astro/rigaku-source.js';span=dict(file=f,line=0,column=0,endLine=0,endColumn=40)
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
 # Actual source palette acceptance does not allow generic magenta as
 # dark neutral cabinet or light silver; opaque source document only.
 row=next(r for r in E['states']['physical']['geometry'] if opaque_row(r) and colorsys.rgb_to_hsv(*(v/255 for v in rgb('#'+r['material'][0]['color'])))[1]<.15)
 yes(lambda:need(opaque_row(row),'source exact opaque cabinet'))
 no(lambda:need(material_color((255,0,255),row,matte_rgb('light'),q0),'foreign magenta accepted'))
 no(lambda:need(material_color(matte_rgb('light'),row,matte_rgb('light'),q0),'matte accepted as source'))
 # A filled foreign stripe is rejected by the independent source-owned
 # Independently retained actual registered source native/reference masks.
 import zlib
 for sc,sz,missing,a64,b64 in (
  (((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,None),(508,68),[3,4],"eJzl181tHSEQAGBWe+AW0gEtpANaSgVmU0FKcCmmk2yUQ47hiBXEZGZgl59l7UiW4kOQ3pMN73viZ5jZJ8SkqW3W+/dNv7M3b+M3Xs06ARIBACFhEzqdXkcBu+DXyr0LYA82Z70J2Alf8B+Pr539LsEJ03ufveReBbA1XsJSfGDvV/KR/cPgQeQ57oePrU88Fhf8qA2dD60vnyaPYzidwwP7RB56H7NXwMsffDp7NvJA06UZY0uj32i/qlep8zv7DcJSfCw+Za/Jy8Hr6n32NtASWg+Hd7z91QOND96ZSEdw53XjZe+DMMGQl9kv4fCbyNHheIs7b0L2GDcR/0GqE4Vg513x+GbhGbw9/Mbe0fwW9ivsGtTod5EpvwnlBe2cxVDbhD08BS192a7gkQNFrP7wvngKRPzSz8WTzO80riF7CU9p8CHfIfR8tJ8aD6dXxWOExBsfRDnaw++88Bsv98PH06+tF53H3eTNXKCEf/WJxhf6nhIap+fPv+oh+28X7xu/kqdxKOE/+BUeyW+NpyPsPYWeLeGvXPG/8FLR+Nck5MVvJf6ypzt28T/B3fjQeWdKFnAzLzEuB0/zvfdcPsj/wIxHXs68GHzJE63/zuMqXbyOF58mfi8eFzt6NfpY8mTvw41P+EfvQ/VcvtjbSPeL8lLvVdKj90eeb73Jfpn4OHh3683EQ+e33tvT60SebnHvJRjyNX5/1zqVy0/2Cm59EO39e37BU9L0/f1b4Wn0fublrYfW4xQhVB9Pv3IKzn7vvRdd/rJTvxw+dPmPtr56zr82vuZxgR8bv4su/9OTy9VTCaFjhtjl/95b8rp6Lj/F2+oxYI/6I0Tjc/3CRdz4NXuLd6j17vCKPZW+iTfFp1w/T29PX+q3rJ7LT/Ga/EaM6/fg6/MD59+5p148Yj34TbTPP1S/Z15ljy/VedN6l+vfzMvTy8E3T3T5YcIfXu7V47SI4B6s917wFQ0v+6XzuvGePQZw8Vw+isdl0cMmHZXpfKresTeveQ35INmr6inayaeZpxxI4cRLCaL6WLy4tuyv7cO8+9Le+9fXm3+9vdW/jb+7f/jPffyX/g+jf6Ul","eJzl10tu2zAQAFAKWnCp3oDX6I43s3SDHikquugyR4iOwCWLEpzOTxRpU6qDAkWKEkjsSPMiiR7O0MZ0hu8dfMf4YH7M/DKHTigAnfQAZoLFeIm80aE4wCZIvMUYjINtDj7iQVjwj4A/K/vNkk89b4EOOozZfaKDu4/sw4j/aI6ND7XHmKjesTfqE59LlU/qo3h6MnrSEw/sM90uhFM/1D7TweIXnhf0w51PlR8rP5HPxa/sFwg8Y5XP4h1NsT33m/g50hTgGKJ6qPxUeZpQnIPdB/brhd/44zvzEYPxGj5ZnujKL+w9efzla+/VY06Qt5Ufw+7X2hsbORVmTBWc8mjoMGwjTrOnW3d5AtP6jf3MiYRz1vUGp5mT1WV34SkZPhfPqabeq5/A5Tsf1Efxn9QP8mDqnXoLunzstvvInl41tboedv9y5bfD81Nvu5/Uj7wUG58oeIC39C4/rbvPxWtqFT8cHj91Cl55vloP4l/znZcpqD2dB10+xb+xH+HLpR/J255/xUVV/FJ7vR7lr3hHuS7XMG5R/x0XVUCDqvV0v0vtuYr8qfcSc/hvtNjQYETrXaI3raclzlzaB/mvEDB4yhhhf+dzx68Qn/aJS1rPOyzNa3v/U6bYxseenxNf7BkfDn8r3mf2XGUaz0u98eup50rTegvUgtTbc+/g8OujP/L/J73ffSp+2ot7uPcvtTf+R99bLmGPfoSXaJr1X89fx8e2fkipaHzs+ZE8PHopFXX9nA/P7cccJUV9OPNcv3269Kmp363n/uFzz6MNg/p09A8jpabuX+7w3D7Uz+pz078a77h/UuvreE+fnPiqf9Ze+zftUc48n+H+XTyXqmr/wPWz4514ZLx/6PtN+vfu7Xb4CXizYEH2L8Vzqav2T+i3C88F6NQvutnseAu82eICeuoNL9HiuX2oH4sfGs+lstq/Rsqvjh/ESyqd+MB+TieeKoWk0olf2fuuN+JlmyG1Qra0uXjZrNIqUs/tZ/fyZUHKDJhHbx6H+MdRB9vUj7nyz44P9u3tr/vbP+4vUuN/8NJ+nh2/AP+cr0U="),
  (((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,8),(50,68),[3,4],"eJyl0LENxSAMBFAQhUtGYBRG42/2M0pGoKRAOD7HBMpIccErKO5s514MdSUaYycZrOTJb6NMDsCTU17/UBeBuSl/QJxvUl/EoblxaIvUDeJFboTc3AIoRvWIN5g1/sZv1EkAbUIb3SFFyiBayoD4gJLyb2ABiTdKxabHm8N/mwvAOYUY","eJyt0LENgCAQhWEMBaUjMAqj4SaOoqM4AiXFhfMeIXpnKKXgS2jeH5ybnkCatWkiT0i8GU6QDcyXoci9GDwfVbNjPnBUrK1XPATMR9Ik8qhIdbBgPhcD9wp+KWj4UqXhhaRhgK2OVCBkIC+ItEhFqg8yn0tn/vF/nhu1Pomh"),
  (((0,13,132),"Passive right fascia documentary status","DRY / INACTIVE",78,9),(45,68),[3,4],"eJyt0KsRgDAQBNDNICJTAqWkJSQuKY0OaIESkIgMy30iQGAYTjyRudm5DfA6s5K4iYUNCCSBKFZ5Vkczm8WkGsyBXNUDpUYuGGqShSBq7uieN5uaf/KRTG/iVqDfE7kjyYUNuV/rl3uL3ijfmnrrYMpSs+xFY6f3b/w2F56ndg4=","eJyt0LENwzAMBMAXVLDUCB6Fo8WjaZSMkNKF4Q/9NAIBijuruEYE+SQwv8o1dG4hSaCEHSabXKTLl+RpFJbTDd4rP7Bu8VUk1qa+jfi5HJP7f33wrmbuNs7K6ZnE+I5UmbAqbSbPLa6NfNi0DReoMi9zXcnU+8n3BSMre5c="),
  (((0,13,133),"Main documentary source family","RIGAKU D/MAX-B",147,None),(1122,128),[5,7,102],"eJzt2zmu3boZAGAJKlhqCVyKlkYFKVJmCdmKgiwgS3h8SJFWgYswiCBG4j9yOoPt2BfGVXF9Bon89HOmjofh+x8m/h8S/drjE9M75vNnC9Txy2LG+I2J2e+IWWL06o2vTphjhK+ODqb5eYzrs5xdjDGkVybG7f53vD6R1AhzfboDdK8x8T4kqxuDd2QodcEscDVlh5cHTsfrb+csZVdhfAcjN9DDQOYWrp5zTHoj6RBmYR5gdo1x90ltjNzAEjQGTxoVZgXMqi/fOR2NiRw1eJdhUp4dzF5gdsiyxGBIMEB8+cnpbIKZ8piTCzBjgncwfE0TM1G4MZ+lwER+4eUkI7GqMdMjDF/jQirPPsanq7kD4IBIhA2HT1WAscKcfcxGmD1hAqQmmF2/cDr6GBCJsIRPJTxSYoCB+tjD+EcYU9W+ArPTi1MwLku4wMwpix6GavBTTBik/PnyoIvbqLbOZ0K5MMYSqYnhtz5hjgwzc5rpo1G1vhKzEmbME34LQzVSYRb+VDCptkwV5qgxU44xOWZJ5dfDUHPqYQ7CnNym1OWnbgiG/uq7NJQFYFw6p4tZ8VTAnBlGCmy5L1dDU4Xx9PWc32WBgQy7mA1P3dJH58CmDGOxryowscbY/C5nepUw0AH3Mf4BJovRSiNUE7MTZsnv8j0Mtd3HmBQUKx12H+Pyu7QZBttWFwPNZbqvwJKOGiNFv+mh6e5yIJ/rxQTJGDU8ZJiNMTgh+CqM0xgPTUowI2FuZYbZZg55jsG+ooEJKbOjhYmCWfH7Kyk1NJEBMLNgxkhtLHBwPWMsD8U1ZuIgGMKs0IVK9ACTkooFxhLGCGaKqqd9CyM11MThGSaMamiigKx0U4fC+JSd5+AKZoE3bQx3STdmbGI2ennooYkwW3oxCsaAf6ILHdWeEQo6fdzGTBUG7o07TcZc9WUqMYYwQ46BS9cGJvJcuoGhb9OCso3xhDn10NTFzFjwTgU3EAb7vB7G0VqnhZkU5iptPTQVGKcxKe/lfB+zlBgPhLXEXO1gfgVDzcjy/A7b4I2hyU0HYzEDKxiTY3bG/EWvQBGz9jAzT8MVhlZkHQw1QXs0MEZhrhN/U6NBF4ONd5h5vqowVIavYvYSg10LzJlewqRQGyjRFNxTYfYHGKMw033z9/jxX2piJUZtm2SdXo6BIl4bGPsUk75ewhPMxPF+jHHUEvkesHRvDJdhGzO1MF8Ew2Pj2MBYmM80MUMLwx3JS5i/pywIY0uMDE00ag9lp6enGYD5s2Ci3GULQ4OfKzAbYE5ZXauWRZe7BibmmDlhVsHQpw8xewOzaIyrMCPOXAKmgphsP25OfSVi/vUe5k/X10v8h2BshvEZZsZF3COM5VHkOucLha2DGR5jDsv1cYl6NNAryjSfeQXzb/ryCea+acb8jtk6jbEtTODeb+9hzokx3AT6mIMwV2J/vOLo4l8ZE2QXz0Y9NCFm5zYuGNXkUknjjtNIF3wlJmrMnI0GiPHcrBAzVpjjDQx0JGMPYxhjWpitXN4CZqQv7+RxtjrSaS9gtpTYH66z3P3Xwym7TKhM3oMAYX2E8Q3M9iYmEmbMMFNeNUvM1sOEQWPWNzBjgfG83ymbcxrjn2FiwoS3MBPuPF2fronkIRY5RldN1bQpF8TsOWb/FgyUFGFkrdSMjGwWDU3MKKvi1+vMRPtJBWYTTLPOxAYmfDfM3ZROxGAnhphma0onYIg6GI95vt60De0nufi3EqPmnTXGyyDVwkyAOYd3Or0Kg3sFq2CaPTCsWCNPYRuYLcM8HpsKzFJieKpnY2NsYoxvY2gpNdCo/QpmPhnzz+sDtYuSYbYKE2RcUMXawXx5NoXIMGeGSYnwBUuJCbCJzY2pg1nx+d1rk6sGxmmM2t/zGCHsyVID4/qr5jOMmTPMs2mnxtxTTBvhluFB61lgdsIEmm0iJjzCGMI8m5Ajxh49jNW7WAXm/qyOzKk6OCu7/MW6aW1jgsbAnqlLH6bqNOuNo6PALAnzH6wKsm7SGApSsaJsYXD4W0ITA8d9nSxvNcamcTXoCuxiVJglx9ivx0SN4YV/A+NKDL0pMWoXYh1Ut9HEHClPX2A2xsQCMzNmVZgV89skuHu1P9PC4Fq7wCw1hjeLGphFdXqLYNYKo3auHmDcjkWoMGOGsbSNVmC264XNMVuNCdWeXgtjCswUIUWN8YiZpYFUGK8wdP4qwQ2820mYbeBlksb4DmbKMAutUxuYWT3xt7THws9EcoxU9RqDe3rpj8YcCpMS501pjTGAMTkmMIaDe+Q75EZm6xpjC8zYx+B2fSMyRuYz/MDXNTGOa5fPpvjYpjFgGrMCxmSYSKuxBmaSmR5v16thIdLrnbKDUE4lxr2Aof5opI6uxIwKg7NTqKpTA4NVPTQwEUfULWECfmBxVMow+PCrjTk1ZqO1RIXB6s37ORlm1BhHA3GBgeUDrTkaGLgIMPLwSwc35s8oob+hhkcYDuozjIFR4qzGpg2nfBoD43loYAxjIv+QiTEWMBN2iIKhXDHG1KFlT295oMQBKZ2T6mz6u2vMyhhaQ6UVl9epOchKYfDuS0zjITvcf8IsvPDHSdgCmLnE4HhwY+4dugxj4gPMojG2/vkB3EvC2AKTDs8zM8MY6oLVOZQaT5g6mFQolsZqHt8Yk6o/Ynz184ON56xUfjvWgmJCoN5D3zkQZoEWc/I8DBJcZDKbBza9mDs/zGhi4L7bmF1hdiTcixYa4GkuUP2YB9ZvpGIMV7UVbwpX3IBxtNXH53QwscQEjTnUz/bk8pMwgTBcaQcuaYVZInb2bcz93XwyxkJndvKYanBiQmNdC6Oe+DMGfqPETwQHHtk0pkgtRa3GRI3ZBl7Ph+Lyg2oyYwx/wyWdY3jxpTZ8VNH2MHtR+4YHmJMwU40ZBCO/WWlihhwzE4bKJBV47+eUUS0tEUPTBjg/cG0fqZLj6ELgvNDvqB0KszPGM4Zmp9W97Nz7cct3UhdjhZkyTBnn0MNQ0xkRsw2DHpy4+nNXLCdxXaQK72CmxL96pbIsm8NeYAwGU2N2ms7bqv5vPEhthLFcF8cag+PBKNHLb+2+mYNCcKXoGbMxxkJFt1XPsMpcgjCGi58xC2OoC5bo5akNuKAsMNz34+Bzv5wrjMwluCzlZ9tU7VLxjlSncc1PjUelBnVAYSbErIYyxjnCMGSDEzcHmvLt/C0X/9TALKos9exI6nOG2QDDUXBp9kQ7ML68nEYCwSxUAvxbJytdxcJTctWYBl2F3P4Qc1AHM5UYj5gJR6gNC1PtHhUYqx74UFqU2lBiRoUZMMYHLUTV4MSXE+bgvCdqpIxRnSht0bioJkeDKqUcswLGCuakQSlbA0Za7AR85MJ5O9lgWksMrU9m1f9iavS6wEwJwz94PTkiBQZyBpJ6yjFJb9Y/nN5V1ocqvZ9/fGI6x9grvp9xfGJ6x/SxMOvPJsjxiekdH+o/AX9iesf8oTC/6n+P/ubjQ2Hs8fycH3Z8YnrH8qEw4fk5P+z4xPQO98Ka64cdvw7mf2vwEHo=","eJzt2zuS5LYZAGCwECDkEXAUHA10OVDoI/goossH8BFElYINxSonVJnVMAn8TxBg98ysVhMMg+neGQL4iPeDa8z3v1z6EyJ97zU+/mqBuL4wvcvv3y+uIX0wsu+JCSktH4rg3Zh0XKWIXUrz+Tkcv+HYQvnl+dvFANSn3HZj2kQkaVIYeKIjUr6pfMaS3gjJQfCN4lkkZlQxR8il5xjxAFsDM2CkgTCTDD6reBATiNfAxPOmNoYf4Bkmh/aJusaEWVPikRj6UwuT0+xg1gqzluffK4wvX0KFeVA8M2MG+hPcuArMkOEdDJVTXBsYi3VkRIxIAzIkUaVxZMK8umJsZnYwFObExDvMnEMTnjIkUakAZlQVYMASewUza8ymMA4rosMCrzCLzGHABM6rK8blW3uY5YrxV4xFDNVLqnKJqojD7JO1ccDICmbMUfQwWIPPO1uYFTFrjo8qPJUOF7cTbZ3YVmN8jqKHwXwHzK4wo6h9G5LamAkxg464wgQkNTHYPAQm0G8JYxCzaMx+xVgdscNvr2CgOQ1nPBeMp9zOf3Fc37mqcENw+FNGXGFivqeLmV7C5MFpvMEsiBl1xA5ZA7a96QYzK8zD0IeRtScAZtKYdMV4jRkVpnTAfczCmFRjgsBwL97ErIgJ+ik1pvR5fQy23ekW488nDa9gon5Kj3n0EmZTGBhtABNlu5rk0HQ2L5fTOb7YGrOM9JQa46jz+CBmlkNTbuuIObNsQ0zCas2YmTAjdattTInf4QDMHwXDLXSRQxMaCmZkzFCeL+BTBoXxxdjAbDkxnL+CYipdKIMN5FzG0NCUv3vEOMbYhGPQ2sCEUpWaGPsWzCqHJsyQGePZBWYWnXXEqvwUk919zJASd4q5nnYwA2Ogk6M5osbEkk1tDPUC54Iyp12e7YKBRrMojEOMUZhH+bshzEoYiK+NsZhaHzPj7bscmroYnJnFB5c0YaAD7mDMLcYKzDE4jX1MlJicQtgbGOjzehgoxLyGy5ilgzk6PC8XfT0MNF7jabIJuhcw4YpxVFNcSlRNjhu9GA3uMDnESLMygYEOuIfBsE8xx40/NzBTjcGncwtjdsRgGXYwo8b8cuRxhYHWnKcpYg/nKaYUr1UYKsN7TNgIM6b/Ya2uMWKnAvqZFiaHtRNjHogJ+OhtDM7/Q2nnDQzc717EROwWRDCJmW8wVmP+kzH/BYwXGCu+Y3BPmHTBGML8wpj4GuZcw2XMmYTARIXh0QBHbYOYjTBqc/D43T9LyicmccQdzHaDedAUZmhg4nPMKDG/YgfWwQwa84+M+Y12fRhjRDOH4ANMozaIBbodtR93YGAaXzCPN2B+OqIKArPzTFP0xhB8JIztYrzE/IZ/7GDoYxGYXyHZKDGxxkDzgg5n7WIcYb69B/MvxnjChCSHJrnW3mBex6ODxDwcbWj9jn/sY3bEHKH+fqQdBWbj8Sgk1WgLZqVm1cEcOWvl7hrN0m8wA6ySNabUC87wK2bBWRetKC+YHeZkAwZ4I+ZvhFl5RTuqoQkwc728HSpMrDDzLSYqzMFgzFBjZNUshIkws8RwLhzRDx/B5J8QfHWEce/EbLCoGDDAU4yFzZ4hY/hZFp73Wl0Aos5gKoBZJeYMJDHmDZjjt1P+uZTkFysxYjSQTfses3L3+sacMVhSgJl5edLMGd4sMk1M/md8Iyav4cYKA5EDxrUwSag6mEVh5rdgzk7mwZhJYa4VOM9nzgs3pduY3bzWz1ww/64xPO+89jNp4crTak25lIPA3PfAHQycIUyGML6JWXlc6GBm2GN6ZWwqmHx2e2LCgdkZQ7d1hgPCLG0MLKUA8+1NmMeB+UaYHIQChNQYtXMvgq2ExyaJmSDpV+Yzt5iHONWJNWYr+8bUsl/C3M70ILF8dnti/IE5U2ljZkNLBphTAWbvYHK1GxHzbA4Mo7bfIXGfEmFyxQuIwZohMHkSTI1JzPQkBveyYXXwfszOJ4FDA2OeYnKqjjDxfqkCHwqzAiaWQzOBWStMzL11VUy76G1zaIdHP88WcfARNsCMiUeT/NPLvZqtwoSM+QPqJa+bBCbh1xfW2sMthltKWTTXGJ8H+a2PCRrj349JF8zexkTRtHFF6RRmof2Zuy0RwMRSG/ac5lJhcp2j/RmJGQkzMSYJTLxgthsMTJkqTODOInED+LmHCQITcC9XYdaXttEkJnQw2AA8HlxJzHx88QmP+nmzqHQuFcbeY1yFKbvtDUzImKmHWQQG8ROX9Er7wPi2CRMU5own/6gwVmHKPnCFcQUz8hTC+CZm05vSsACqMWMHswvMUjCwQ97AOI1ZICdF5m56u76D8RVmSOXIbRdnwku5fXfYwzcwm8CsV8zOBxmMGWpMgA5pvsHAqgcOMhp1xooXM7D1is5PYKBGjdgNrgoTX8fAeVMDM2hM2dY4MbaBWQhja0yCDCuYPBCn0uPwafkZAg6/th6G3hJxCSeZEvPQx4KlwGuMlZjYwVCr62FKIMIkg+9juBrD7W7lPWjEjBh0umJ8hZlxTsEYD5jIGDgWdBqT+CgZYtt4dx4x4YKJV8yOpSy3VeVACY2EMAu+tNPCQO3aqSVjbEPJQY15wJxIYXzjkD0/S8YE2hLJUW74LhmVdDn6pBP/8hE1JiSseuaKCaLAy2jixcoJZ3oZ4xmTO91MWqnbHwkzECYvVmn7VD53B5PbaMmOAJhJYnI/AJhFYs4NL5oCwyS4rNoTrhTKPTVm05hAE9+II2x5WePyyspWWs75RWy90kBdMDwFJMxUz04EZhWYFTBjwYiJEJ/hCExEjBMYKt2ZMJYxsURxhymvSbcxpdyxpS5GB38gZkOMFwkFwiyACRpTxVa6ZzgXz739BphEmAnGtOsLYIARrx9wCzJU7QSm1C491xeYuYlJ8E/GNN/Ty8tb9foB9S0PQ9VuUJgyj6N7FOYsNr9fMZhybgr00uDWwzzamA0wK2BGmiw0MUZjRuwfcAMNR5zFyNkQBqd1bhIrR2DyJJcxjqZReI8u9CcYC5iZs10EX3mdizcRk/GQewu90DjyPfrROhjLmIVfwa0zduFxgcXUMLCOKQzMNsqj1I9mYEFpoLMomUnvAluYh0ym8XIybsgEkX2BGgZV+EgYmJJbButHE5hFYLCHw0mRMWpwoupPcwkM4alh0L5tLHPIklk4HiTVhVJjKpjhgpkAs4oX2icdnOdFC2IcNQzCBMZEXBhQ4hxbyfa4UlALmAkxpuwENF/1p74xD06AsdRQLGMeAjMbqFhyQsL1WWHmghkZs2EzEoMTBceRgDCG6iKdgghMoA/9oh1XoQ4Gb9wM700tdXAcKDbCBKwOZPeM8QnXB/p1MihZjcFjsIkqa8zT/5yFtsZMjNkp7REjFhjqt0bKNFF/jSilsqBEzHTB7NhG1bIriY5tkBiLEVO1GxVmw/BkMbIG1RibMfTq624Zs4ngcpNaXlE+dOfyov/VF/c+3+WyvXRUmqn9++H5g/y46wvTuz4VxvaaxV9xfWF616f6T8BfmN71qTCf6n8kf2F6l9+f3/PDri9M7/pUmPDCLPGHXV+Y3hXX5/f8sOsL07s+FeZDC8r/A+/fNlk="),
 ):
  a,b=[Image.frombytes('1',sz,zlib.decompress(base64.b64decode(s))).convert('L')for s in (a64,b64)];t=sc[2]if sc[4]is None else sc[2][sc[4]]
  yes(lambda:need(exact_plaque_phase(a,b,sc,missing),'exact actual source registered phase'))
  yes(lambda:member_shape(a,b,t,sc))
  altered=a.copy();altered.putpixel((0,0),255-altered.getpixel((0,0)));reference=b.copy();reference.putpixel((0,0),255-reference.getpixel((0,0)))
  for foreign in (None,((999,),*sc[1:]),(sc[0],'foreign source',*sc[2:]),(sc[0],sc[1],'foreign text',*sc[3:]),(*sc[:3],sc[3]+1,sc[4]),(*sc[:4],0 if sc[4] is None else sc[4]+1)):
   no(lambda:need(exact_plaque_phase(a,b,foreign,missing),'foreign source scope cannot admit actual phase'))
  for na,nb,nm in ((altered,b,missing),(a,reference,missing),(a,b,missing+[11]),(a.convert('1'),b,missing),(a,b.resize((sz[0]+1,sz[1])),missing)):
   no(lambda:need(exact_plaque_phase(na,nb,sc,nm),'foreign native/reference phase or missing signed rows'))
  no(lambda:member_shape(a,b,t,None))
  no(lambda:member_shape(altered,b,t,sc))
  no(lambda:member_shape(a,reference,t,sc))
 # Exact retained registered native floating RGB phases, with independent same font
 # template and full source member/palette scope. Old signed counterforms remain.
 for scope,sz,ink0,bg0,rgb64 in (
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(23,25,22),(245,241,230),"eJz7+vHZV1qjV6e3diV4msiKK2g5xZUsO30TLH7/1EQfOUkxcUlZHS0gKSZun7vnwbOv7y6tzdASl1QOn3Hk3YMN1dZi4gquXSfuA7U82F7ipAxWCUEmCWtvgsx/fqQjXA8urpW26PQ7oPnvTi9LBJoj61m5+PD2jnBDMVWf6sMPnp26vqEEYuaR+zC7tHLXXLpxd3uTE1C7cvzsI+/ubCixB7MXnQa5sw/iThhS95kIds/Xx/tmpFiABZWtg9Nn7Lr0jvaBCQBcAiI5"),
  (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GG1t559vXOhokZPibqsnImrrmztz9/BxS8f7jdTlxS2bOssSTKJ20iUPD+2js3D9cABcVMoqqX7Tv97h1Q+02Q9psbmgKUgeIgqZSpF5+DzXx++vCGVWtnl4SbiInL2HUdvL/25qW1+YbikrLW4ZGeemLi6j4zTpwBqXywb35lkLU6ULth/JR9z2njTQABdyU/"),
  (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZVyqj+1gEX50m3oTn7559vbNhYoaPibqsnIlr7uztz9/dfP7u/uF2O3FJZc+yxpIon7SJIMGvH28ergEKiplEVS/bd/odUOPHmxefP/t6c0NTgDJQHCSVMvXi85tdB+9/fX768IZVa2eXhJuIicvYdR28NOPEmbX5huKSstbhkZ56YuLqPjNOX3oOdMODffMrg6zVgdoN46fse/7xJrWDCIQAgL8l5w=="),
  (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GGqnfd/Prx/sVFJeFOWnIKytZx1Vsv3QcJXpuTpicmbhHZ1JAQEF6yFiJ4aWq8lpi4sl3ulFUXH9xHaJ+dYC0jJi4JlHJt2n4JLPjs+YkNW9fM6cq2k5MU00mZAxR8d6IjQFlMXM81PtgCKGhdtgqi/cbmjjQfQ6B2Vc+Srdfu08KbAMZGIvg="),
  (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GGtl66//Xj/YuLSsKdtOQUlK3jqoEia4GC1+ak6YmJW0Q2NSQEhJeARIDqL02N1xITV7bLnbLq4gOQSNP2SyDtsxOsZcTEJYFSrkARnZQ5D949e35iw9Y1c7qy7eQkxYAi1mWrHhztCFAWE9dzjQ+2AAoCRbZeA9l+Y3NHmo8hULuqZwlYhPreBAAYpCL5"),
  (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ18GI7l9cVBLupCWnoGwdV7310n2Q4LU5aXpi4haRTQ0JAeElayGCl6bGa4mJK9vlTll18cF9hPbZCdYyYuKSQCnXpu2XIOLPT2zYumZOV7adnKSYTsocoMi7Ex0BymLieq7xwRZAQeuyVRDtNzZ3pPkYArWrepZsvXafev5CIAAtGygq"),
  (("Same sealed point-detector external charcoal case",5,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ14FFdzZMzPAxUZeVM3HNnb39+Tug4P3D7XbiksqeZY0lUT5pE7c/f33p68ebh2uAgmImUdXL9p1+9+7Zu0tTQdpvbmgKUAaKg6RSpp7e0wgSfH768IZVa2eXhJuIicvYta2c+PXdpbX5huKSstbhkZ56YuLqPjOOHgWpfLBvfmWQtTpQu2H8lH3P6ehxAAPwJkY="),
  (("Same sealed point-detector external charcoal case",47,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ14FD7z7ev7ioJNxJS05B2Tqueuul+yDBa3PS9MTELSKbGhICwkvWXrr/7kjHu0tT47XExJXtcqesuvgAqOzmnhoLkPbZCdYyYuKSQCnXpi0H1mZovfv47PmJDVvXzOnKtpOTFNNJmbym2uL5iY4AZTFxPdf4YAugoHXZqlv7G4Hab2zuSPMxBGpX9SzZeu0+Pf0OAPQdIjQ="),
  (("Same sealed point-detector external charcoal case",47,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ14FD7z7ev7ioJNxJS05B2Tqueuul+yDBa3PS9MTELSKbGhICwkvWAgUfbHh3aWq8lpi4sl3ulFUXH4CUPViTDtI+O8FaRkxcEijl2rT9zI3ZQe8+Pnt+YsPWNXO6su3kJMV0UuacXZX+/ERHgLKYuJ5rfLAFUNC6bNXzWxuA2m9s7kjzMQRqV/Us2XrtPj39DgB7VSSD"),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH2SoxEVV3dSpZPqSc7cuvXt8/OCCrBBrkKBjzozbL2883Nc7e+WG4ysLoIL58x6+vPHu4pIppb6OpkjaF+9+ARQHSc0o8dYGCeob+qWlllTULD9y5t3LSwfbPUpctP0aVwGVvTi96uC5S+9entlS7QhSaWSW2D7j+HWQ9isrC/xMaeJNAKQ1caw="),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVpwfSJl5xiLWquqlTyfQl525devf4+MEFWUARIHLMmXH75Y2H+3pnr9xwfGUBSJmmqmP+vIcvb7y7uGRKqa+jKUikxFsbpH3x7hdAcZDUDKDIwXYPXX1Dv7TUkoqa5UfOvHt5CSiypdoxqHEVUNmL06sOnrv07uWZLdU2fkBDjMwS22ccvw7SfmVlgZ8pTcIEALipchU="),
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"eJxT11RVpzUydcqbsuTcrUvvnp25sqO3KtwQJKijHdW39cXLG+9eXnr4AEjeeHdxcrqjqrq+Tcn6M0DBgy1OJo6Ryy/eePds95QokBbHnN5zj8EqIejWvBJ3baC4VWzNwbtw8TNb6px0geYb2VRtBZpz49yCrMTMxt23brw40p5opxriGbn8CsxMfZsqkF1n1hWZ+TkHzz4HcszuFg8Tl3iQvUB2tZO6jiHQnQhLgejx1j6we3TtfNs3HQcLXrp9cEZ7mo0u7QMTABo0qic="),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVHzhkomMYUj354Lkz755durKjPc9PW13H0Mo7a8vdG++uL5k9a8nx3ZNLArV1vbOs/Ap2P7jx7vHudd3xIY7aQL26fgUg7Y3zbr+88e4lSGp2ppmujqGJprZjeHxJUdaUNbtfvLzxcFOWu762Q1Tj8cc33t3dunvfQaDi28vifeIaTXS03XMatxw/AxR5cXxyiTfQdm26+R0ADGhw9A=="),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVJxsZ2WAK6rqkYlGpY4jdBB3DkOrJB8+deffs0pUd7Xl+2uqmvrreWVvu3nh3fcnsWUuO755cEggW9CvY/eDGu8e713XHhzhqg/QCBYHaG+fdfnnj3UuQ1OxMM11TX3d9bcfw+JKirClrdr94eePhpix3a1+fuMbjj2+8u7t1976DQMW3l8U7Wvuq62i75zRuOX4GKPLi+OQSb5BF5IcGiQgAdClxOA=="),
  (("Passive unlit indicator cap 448",30,"8"),(9,18),(238,233,216),(39,41,37),"eJxT11RVpyrSBZI6hiEVvbvPnXn38tLD40umFDmZ6EClrNJ6r7y88e7ljRd3LwHJd892T0kwBEtp+zWuevHyxsP1We6mNiXrQXoPNjrpgnXpemetuwjSBUMHF2aaQQzUdYycffwSXOrKslRHfYhd2iHdG4AGvjjYnpeQOvvgpXd3V/VFgexaV+ZdBzdfR9uvBaTsytxIKx3VKemOeSuPA825vSbL3dqpCqTsxu2V8UAzkR0PQ2d210FdqK5vlj5x1UOw+MNzqxY2BlvpUzlgKUEAckuzvA=="),
  (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH4RIxzCkevLBc2fePbt0ZUd7np82UFDXO2vL3Rvvri+ZPWvJ8d2TSwLBgn4Fux/cePd497ru+BBHbYT2xnm3X9549xIkNTvTDCyu7RgeX1KUNWXN7hcvbzzclAUUNIlqPP74xru7W3fvOwhUfHtZPFi7tntO45bjZ4AiL45PLvHWpqbXYAgAij5uqA=="),
  (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH1Ck6xLZt37r7Qc3Xlzfuq4l2MrITF3HMGr67ncvLx1f1r5899Yt3cGOYMHEuQffvbzxcHdvVYKNib6quo4ZSLt7/OyDl4DiQHR7U1mINUhQ3cIpMT+1pKX34C2g+O4p8Y7q+jYlK48D1VzZt+rc3RvvHm9oD7MBabfzbVyw6spjoLLju7t9rfTNsDhShzJBHAgAvSRvqA=="),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GG1t559vXOhokZPibqsnImrrmztz9/BxS8f7jdTlxS2bOssSTKJ20iUPD+2js3D9cABcVMoqqX7Tv97h1Q+02Q9psbmgKUgeIgqZSpF5+DzXx++vCGVWtnl4SbiInL2HUdvL/25qW1+YbikrLW4ZGeemLi6j4zTpwBqXywb35lkLU6ULth/JR9z2njTQABdyU/"),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZVyqj+1gEX50m3oTn7559vbNhYoaPibqsnIlr7uztz9/dfP7u/uF2O3FJZc+yxpIon7SJIMGvH28ergEKiplEVS/bd/odUOPHmxefP/t6c0NTgDJQHCSVMvXi85tdB+9/fX768IZVa2eXhJuIicvYdR28NOPEmbX5huKSstbhkZ56YuLqPjNOX3oOdMODffMrg6zVgdoN46fse/7xJrWDCIQAgL8l5w=="),
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(23,25,22),(245,241,230),"eJz7+vHZV1qjOxsm5vuYqIuJa1kElE09/AAs+Or0/EQtcUkxcWUtHWUxIEMnY86Dd8++PthQbS8mruDadeTm8yONngpi4vYle0Babh7u8lGVBKmEINWo/ouvgOL3L85PMIGLa/nMOHEfbOmqEgugiEXu/O17ZieYyMg6la0Cmn9kT6OnDMzMBxtKrIFaguZfun/pWEcA0BnKYHsPgu1V9pl4+j7InXFa4kj2irtVH34M8sK783NynWTBXjD0zGjceuk+zUPy4zMA/rEiKg=="),
  (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZV3qg+8Qrfv7u2dc7GyZm+Jioy8qZuObO3g4Uef7u/uF2O3FJZc+yxpIon7SJIMGvH28ergEKiplEVS/bd/odSOTZxefPvt7c0BSgDBQHSaVMBYp0Hbz/9fnpwxtWrZ1dEm4iJi5jBxSZceLM2nxDcUlZ6/BITz0xcXWfGafvPwe64cG++ZVB1upA7YbxU/Y9p02YAADaWSZk"),
  (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GI7myYmOFjoi4rZ+KaO3v783c3v368f7jdTlxS2bOssSTKJ20iRPDm4RqgoJhJVPWyfaffvQPqvQnSfnNDU4AyUBwklTL14nOw4PPThzesWju7JNxETFzGruvgpa/vLq3NNxSXlLUOj/TUExNX95lx+hJI5YN98yuDrNWB2g3jp+x7DjETHVEo+AwAh+gncg=="),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH2SoxEVV1yWyb/3W2w9uvLi+dV1LsJW+aom7YdT03e9eXjq+rH357q1buoMdjQyBgolzD757eePh7t6qBBsTfVV1HUOQdvf42QcvAcWB6PamshALkJnqFk6J+aklLb0HbwHFd0+JNSzxtClZeRyo5sq+Vefu3nj3eEN7pCNIu51v44JVVx4DlR3f3e1rpUMTbwIA8KJx8w=="),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVpzLSxiJo5ES8CVb6qroukX3rt95+cOPF9a3rWoKtjAwdjQyjpu9+9/LS8WXty3dv3dIdDBRR1zFMnHvw3csbD3f3ViXYmOirAkVCLFR13eNnH7wEFAei25vKQqwNp8Qaqls4JeanlrT0HrwFFN89Jd6mPdKxZOVxoJor+1adu3vj3eMN7WFmVjqquna+jQtWXXkMVHZ8d7evlb4htYMIhABovnE7"),
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"eJxT11RVpzHSdYnsW7n19uMb7x4cPLi4LMoRLG7k1Lj1zLuXN949O/Pw2Q0g4+H6LHcjVXW7yIUXgYK7p8QaWsU2ngNKXZycbqeqrmOYOHHDi5cglRD0YneZnynQKO2QuiW34eIPNvRFGYItjV93BShycF1dcHrLPKCCK4tTgebHpbWfewkz0y5yOVDNg1WNftoRcTXHgS58vBVkb0I7yN7HW/vCtUHu3HHmHZK97073JtqBvGASUrDuHFjk8fHj6xvz/LRpHZJABAB5xKo4"),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH2RoYZqhuqlTyfQl525devf4+MEFWSHWIEHHnBm3X954uK939soNx1cWQAXz5z18eePdxSVTSn0dTZG0L979AigOkppR4q0NEtQ39EtLLamoWX7kzLuXlw62eyxMM/NrXAVU9uL0qoPnLr17eWZLtSNIpZFZYvuM49dB2q+sLPAzpYk3AURJdCg="),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH2QoxFpV3dSpZPqSc7cuvXt8/OCCLKAIEDnmzLj98sbDfb2zV244vrIApExT1TF/3sOXN95dXDKl1NfRFCRS4q0N0r549wugOEhqBlDkYLuHrr6hX1pqSUXN8iNn3r28BBTZUu0Y1LgKqOzF6VUHz1169/LMlmobP6AhRmaJ7TOOXwdpv7KywM+UJt4EALI9cg8="),
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"eJxT11RVpzUydcqbsuTcrUvvnp25sqO3KtwQJKijHdW39cXLG+9eXnr4AEjeeHdxcrqjqrq+Tcn6M0DBgy1OJo6Ryy/eePds95QokBbHnN5zj8EqIejWvBJ3baC4VWzNwbtw8TNb6px0geYb2VRtBZpz49yCrMTMxt23brw40p5op9oYH7v8CsxMfZsqkF1n1hWZ5YVFzD4HcszuFg8Tl3iQvUB2tZO6jiHQnQhLgejx1j6we3TtfNs3HQcLXrp9cEZ7mo0u7QMTAHP5qqY="),
  (("Same inert flat vertical documentary specimen",37,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVH3xI1yWyb/3W2w9uvLi+dV1LsJWRmbqOYdT03e9eXjq+rH357q1buoMdwYKJcw++e3nj4e7eqgQbE31VdR0zkHb3+NkHLwHFgej2prIQa5CguoVTYn5qSUvvwVtA8d1T4h3V9W1KVh4Hqrmyb9W5uzfePd7QHmYD0m7n27hg1ZXHQGXHd3f7WumbYXGkDmWCmqoATYNvqA=="),
  (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ10GGbrx69vXOhokZPibqsnImrrmztz9/BxS8f7jdTlxS2bOssSTKJ20iUPD+jVc3D9cABcVMoqqX7Tv97h1Q+02Q9psbmgKUgeIgqZSpF5+DzXx++vCGVWtnl4SbiInL2HUdvH/j+aW1+YbikrLW4ZGeemLi6j4zTpwBqXywb35lkLU6ULth/JR9z2njTQAG/CbO"),
  (("Passive unlit indicator cap 448",2,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVHzi0MM1Q3dSpZPqSc7cuvXt8/OCCrBBrkKBjzozbL2883Nc7e+WG4ysLoIL58x6+vPHu4pIppb6OpkjaF+9+ARQHSc0o8dYGCeob+qWlllTULD9y5t3LSwfbPRammfk1rgIqe3F61cFzl969PLOl2gak0sgssX3G8esg7VdWFviZ0s/vAA/+dCM="),
  (("Passive unlit indicator cap 448",3,"s"),(7,18),(238,233,216),(39,41,37),"eJxT11RVHzgUYq2qrmMYUj354Lkz755durKjPc9PGyio65215e6Nd9eXzJ615PjuySWB2kDFun4Fux/cePd497ru+BBHkEiJtzZIe+O82y9vvHsJkpqdaXaw3UNXU9sxPL6kKGvKmt0vXt54uClrS7WNZVTj8cc33t3dunvfQaDi28vi/UyBtmu75zRuOX4GKPLi+GSQgfTyOwAXinHq"),
  (("Passive unlit indicator cap 448",30,"8"),(8,18),(238,233,216),(39,41,37),"eJxT11RVpxYydcqbsuTcrUvvnp25sqO3KtwQJKijHdW39cXLG+9eXnr4AEjeeHdxcrqjqrq+Tcn6M0DBgy1OJo6Ryy/eePds95QokBbHnN5zj8EqIejWvBJ3baC4VWzNwbtw8TNb6px0geYb2VRtBZpz49yCrMTMxt23brw40p5op9oYH7v8CsxMfZsqkF1n1hWZ5YVFzD4HcszuFg8Tl3iQvUB2tZO6jiHQnQhLgejx1j6we3TtfNs3HQcLXrp9cEZ7mo0uFQONRAQASIeqpg=="),
  (("Right front sliding panel retained dark passive grip",42,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZ14FDN149+3pnw8QMHxN1WTkT19zZ25+/AwreP9xuJy6p7FnWWBLlkzYRKHj/xqubh2uAgmImUdXL9p1+9w6o/SZI+80NTQHKQHGQVMrUi8/BZj4/fXjDqrWzS8JNxMRl7LoO3r/x/NLafENxSVnr8EhPPTFxdZ8ZJ86AVD7YN78yyFodqN0wfsq+53T0OwBLvybO"),
  (("Right front sliding panel retained dark passive grip",43,"s"),(7,18),(23,25,22),(245,241,230),"eJz7+vHZV/LRfSyCr04Tb8Lzd8++3tkwMcPHRF1WzsQ1d/b25+9uPn93/3C7nbiksmdZY0mUT9pEkODXjzcP1wAFxUyiqpftO/0OqPHjzYvPn329uaEpQBkoDpJKmXrx+c2ug/e/Pj99eMOqtbNLwk3ExGXsug5emnHizNp8Q3FJWevwSE89MXF1nxmnLz0HuuHBvvmVQdbqQO2G8VP2Pf94k4LQIA0BALKPJec="),
  (("Same inert flat vertical documentary specimen",25,"d"),(9,18),(238,233,216),(39,41,37),"eJxT11RVpyWySu698vLGi31lfka0kdI3S+9bcuXBjRfXt25Zueo2kpRj0Qwg9x0SAkmZGqrr21RtOgPk3t5akx4V37fjDFTKLVLd1KPvOFDl8eWZZiC7cmZADAwOKoDpunR8YrCVkVn6rN1QXc7BQJXupfMeQqx4jGoX0IVGNulTVt1+fOPFlVWz+yafe4bdXzRFAKK8rso="),
 ):
  region=Image.frombytes('RGB',sz,zlib.decompress(base64.b64decode(rgb64)));box=(0,0,*sz);ch=scope[2];phase=floating_phase_lookup(region,ch,'twentieth',15.04,ink0,bg0,scope)
  yes(lambda:need(phase is not None,'retained exact source member RGB phase lookup'));yes(lambda:need(member_glyph_fit(region,box,ch,'twentieth',15.04,ink0,bg0,source_scope=scope)[0]=='ok','actual selected pinned source glyph same native phase'));yes(lambda:ink_support(region,box,ch,'twentieth',15.04,ink0,bg0,source_scope=scope))
  alt=region.copy();v=alt.getpixel((0,0));alt.putpixel((0,0),(v[0]^1,v[1],v[2]))
  for im,ch0,font0,size0,ink1,bg1,sc in ((alt,ch,'twentieth',15.04,ink0,bg0,scope),(region,ch,'twentieth',15.04,ink0,bg0,None),(region,ch,'twentieth',15.04,ink0,bg0,('foreign source',scope[1],ch)),(region,ch,'twentieth',15.04,ink0,bg0,(scope[0],999,ch)),(region,'?', 'twentieth',15.04,ink0,bg0,scope),(region,ch,'foreign',15.04,ink0,bg0,scope),(region,ch,'twentieth',15.05,ink0,bg0,scope),(region,ch,'twentieth',15.04,bg0,ink0,scope),(region.resize((sz[0]+1,sz[1])),ch,'twentieth',15.04,ink0,bg0,scope)):
   no(lambda:need(floating_phase_lookup(im,ch0,font0,size0,ink1,bg1,sc) is not None,'foreign actual member scope/RGB/palette/size cannot admit retained phase'))
  threshold,trim,j,_,_,_,_=phase;cv=[];d=[t-b for t,b in zip(ink0,bg0)]
  for p in region.getdata():
   av=[(x-b)/c for x,b,c in zip(p,bg0,d)];cv.append(tuple(av)if all(-.05<=v<=1.05 for v in av)else (0,0,0))
  m=Image.new('L',sz);m.putdata([255 if sum(v)/3>=threshold else 0 for v in cv]);m=m.crop((trim[0],0,m.width-trim[1],m.height));m=m.crop(m.getbbox());aa={k for k,v in enumerate(m.resize((9,9),Image.Resampling.BOX).getdata())if v>=72};bb=template_shape('twentieth',ch,15.04)[j][3]
  yes(lambda:need(floating_phase_matches(phase,threshold,trim,j,m,aa,bb),'exact native and pinned reference registered signed occupancy'))
  for t0,tr,j0,mm,a0,b0 in ((threshold+.001,trim,j,m,aa,bb),(threshold,(9,9),j,m,aa,bb),(threshold,trim,j+1,m,aa,bb),(threshold,trim,j,m,aa^{0},bb),(threshold,trim,j,m,aa,bb^{0})):
   no(lambda:need(floating_phase_matches(phase,t0,tr,j0,mm,a0,b0),'foreign registered signed source occupancy cannot admit retained phase'))
 # signed glyph core, even if contained in the exact expected glyph box.
 for txt in ('F','E','O'):
  _,ref,_,_=font_label_ref(txt,48,'alphabetic');scope=((1,), 'source exact modeled glyph',txt,48,0)
  yes(lambda:plaque_signed_core(ref,ref,scope))
  no(lambda:plaque_signed_core(Image.new('L',ref.size,255),ref,scope))
 # Exact Rigaku passive receiver source checkbox lifecycle model, same owner and current frame.
 lo=st(ZERO,view='controls');lo.update(selected='Passive unlit indicator cap 448',anchor={'path':next(q['path'] for q in E['states']['physical']['geometry'] if q['name']=='Passive unlit indicator cap 448')},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='rigaku-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
  lf=dict(source=new,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1});L=dict(events=le,frames=[lf],arms=[])
  yes(lambda:native_label_toggle(a,lx,lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,layout={'label':{'visible':not target}}),L))
  no(lambda:native_label_toggle(a,dict(lx,layout={'label':{'visible':target}}),lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,camera=dict(c,position=[0,0,0])),L))
  no(lambda:native_label_toggle(a,lx,dict(lz,source=dict(new,selected='foreign')),L))
 # Current source exact default ray is distinct from actual camera clipping. No bot can claim clipped source intersection.
 arm=dict(preClip=[0,'+Infinity'],expectedClip=[.001,12]);clip=dict(rayClip=[.001,12]);cclip=dict(near=.001,far=12)
 yes(lambda:source_clip_receipts(arm,clip,clip,cclip,True))
 yes(lambda:source_clip_receipts(dict(arm,preClip=[.001,12]),clip,clip,cclip,False))
 for bad0 in ([.002,8],[.002,12],[False,'+Infinity'],[0,None],[0,'Infinity'],[0,8],[0,'-Infinity']):
  no(lambda bad0=bad0:source_clip_receipts(dict(arm,preClip=bad0),clip,clip,cclip,True))
  no(lambda bad0=bad0:source_clip_receipts(dict(arm,expectedClip=bad0),clip,clip,cclip,True))
  no(lambda bad0=bad0:source_clip_receipts(arm,dict(rayClip=bad0),clip,cclip,True))
  no(lambda bad0=bad0:source_clip_receipts(arm,clip,dict(rayClip=bad0),cclip,True))
 no(lambda:source_clip_receipts(arm,clip,clip,dict(near=0,far=12),True))
 no(lambda:source_clip_receipts(arm,clip,clip,cclip,False))
 yes(lambda:source_no_blobs(E['source'],{'blobs':[],'bitmaps':[]}))
 no(lambda:source_no_blobs({'embedded':[{}]},{'blobs':[],'bitmaps':[]}))
 no(lambda:source_no_blobs(E['source'],{'blobs':[{}],'bitmaps':[]}))
 no(lambda:source_no_blobs(E['source'],{'blobs':[],'bitmaps':[{}]}))
 # Exact current source native completed frame/event source authority, modeled only.
 s0=st(ZERO);c=oracle(['--camera','overview',253,458,'physical']);r=mkrect(20,40,253,458);f=dict(ordinal=10,afterOrdinal=11,scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,nativeLostAfter=False,source=s0,backingAfter=[253,458],pixelRatio=1,rect=r,scroll=[0,0],cameraMatrix=c['matrix'],projection=c['projection'],after={'draws':3,'clears':2})
 s0['lastFrame']=frame_lease(f);cc=dict(c,scene='scene',camera='camera',context=1,currentCanvas=True,backing=[253,458],pixelRatio=1,rect=r,scroll=[0,0])
 cam=dict(scene='scene',camera='camera',matrix=c['matrix'],projection=c['projection'],inverse=c['inverse'],scroll=[0,0],renderOrdinal=10)
 ev=dict(ordinal=20,source=s0,context=1,nativeLost=False,cameraLease=cam,draws=3,clears=2,backing=[253,458],pixelRatio=1,canvasRect=r)
 NN=dict(frames=[f],binds=[dict(scene='scene',camera='camera',context=1)])
 yes(lambda:native_pointer_event_frame(ev,NN,cc,s0))
 for wrong in (dict(ev,cameraLease=dict(cam,scene='foreign')),dict(ev,cameraLease=dict(cam,matrix=[0]*16)),dict(ev,cameraLease=dict(cam,renderOrdinal=9)),dict(ev,draws=2),dict(ev,backing=[0,0]),dict(ev,source=dict(s0,active='foreign')),dict(ev,source=dict(s0,parts={})),dict(ev,source=dict(s0,serial=0)),dict(ev,source=dict(s0,lastFrame=None)),dict(ev,canvasRect=mkrect(20,40,252,458))):
  no(lambda wrong=wrong:native_pointer_event_frame(wrong,NN,cc,s0))
 # Visual source clip and fixed source-only dense narrow overview; modeled, no actual screenshot qualification.
 yes(lambda:need(raster_grid({'width':253},{'asset':'physical','view':'overview'})==(19,14),'exact finite geometry source narrow overview grid'))
 for rr,ss in (({'width':323},{'asset':'physical','view':'overview'}),({'width':253},{'asset':'direct','view':'overview'}),({'width':253},{'asset':'physical','view':'sample'})):
  yes(lambda rr=rr,ss=ss:need(raster_grid(rr,ss)==(19,14),'unchanged ordinary source grid'))
 opaque=next(v for v in E['states']['physical']['geometry']if opaque_row(v));path=tuple(opaque['path']);rows={path:opaque};visual={'path':list(path),'distance':.2,'world':[0,0,-.2]};cameraClip=dict(near=.001,far=12,position=[0,0,0],matrix=I)
 yes(lambda:need(raster_owner(dict(hit=visual,surface=visual,renderSurface=visual,renderDepth=.2),rows,{},cameraClip)==path,'exact matching native and rendered source owner'))
 yes(lambda:need(raster_owner(dict(hit={'path':[999]},surface={'path':[999]},renderSurface=visual,renderDepth=.2),rows,{},cameraClip)is None,'foreign raw source owner no credit'))
 yes(lambda:need(raster_owner(dict(hit=visual,surface=visual,renderSurface=None,renderDepth=None),rows,{},cameraClip)is None,'actual camera clipped raw source hit does not credit raster'))
 for wrong in (dict(renderDepth=.0005),dict(renderDepth=13),dict(renderDepth=True),dict(renderSurface=dict(visual,path=[999])),dict(renderSurface=dict(visual,world=[0,0,-.3])),dict(renderDepth=None),dict(renderSurface=None)):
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
 def floating_source_panel(tx,alter=None,theme='light'):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx];W=sum(ws);b=mkrect(20,20,W+14.78125,27.828125);line=mkrect(b['x']+7.390625,b['y']+4.515625,W,17)
  l=dict(visible=True,style=copy.deepcopy(floating_style),rect=b,members=[],nodes=[tx],text=tx,lines=[line]);l['style']['background']='rgb('+', '.join(map(str,LABEL_PALETTE[theme][0]))+')';l['style']['color']='rgb('+', '.join(map(str,LABEL_PALETTE[theme][1]))+')';l['style']['borderColor']=['rgb('+', '.join(map(str,LABEL_PALETTE[theme][2]))+')']*4;im=Image.new('RGB',(W+56,68),matte_rgb(theme));draw=ImageDraw.Draw(im);bg,ink,border=LABEL_PALETTE[theme]
  draw.rectangle((20,20,math.floor(b['right']+.5)-1,math.floor(b['bottom']+.5)-1),fill=bg,outline=border);x=line['x']
  for i,(ch,w) in enumerate(zip(tx,ws)):
   l['members'].append(dict(char=ch,node=0,start=i,end=i+1,rect=mkrect(x,line['y'],w,17)))
   if not ch.isspace():draw.text((x+w/2,line['y']+8.5),alter[1]if alter and i==alter[0]else ch,font=F,fill=ink,anchor='mm')
   x+=w
  native_label_members(l);need(label_raster(im,{'layout':{'label':l},'theme':theme})==sum(not c.isspace()for c in tx),'exact full current source modeled label members')
 # Exact eight source-selected full native-shaped panels and distinct foreign source member substitutions.
 for tx in RIGAKU_SELECTED:
  yes(lambda tx=tx:floating_source_panel(tx))
  substitutions={'v':'X','u':'X','n':'m','c':'o','p':'b','s':'X','g':'X','w':'X','l':'X','S':'0','1':'2','2':'1','X':'Z','Z':'X','+':'-','O':'Q','b':'p','e':'z','r':'x','d':'n','E':'F','M':'X','i':'X','a':'X','t':'X','P':'R','4':'A','8':'B','k':'h','x':'k','y':'v','f':'t'}
  used=set()
  for i,ch in enumerate(tx):
   if ch in substitutions and ch not in used:
    used.add(ch);no(lambda tx=tx,i=i,ch=ch:floating_source_panel(tx,(i,substitutions[ch])))
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(c)+.3))for c in tx];bg,ink,_=LABEL_PALETTE['light']
  for dx in (0,.5):
   for dy in (0,.5):
    im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
    for i,(ch,w) in enumerate(zip(tx,ws)):
     if (tx,i,ch) in CURRENT_FLOATING_SIGNED:
      draw.text((x+w/2,y+8.5),ch,font=F,fill=ink,anchor='mm');box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17));yes(lambda im=im.copy(),box=box,ch=ch,scope=(tx,i,ch):need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','exact current selected source fractional glyph phase'))
     x+=w

 # Current exact 448 source indicator digit 8: two bowls and at least
 # one left-edge negative-space row. Modeled same-font actual source
 # full Range both themes, all sixteen subpixel phases. A B has a
 # continuous left stem in every admitted phase; a 3 lacks left bowl.
 tx='Passive unlit indicator cap 448';idx=tx.index('8');F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx]
 for theme in ('light','dark'):
  bg,ink,_=LABEL_PALETTE[theme]
  for dx in (0,.25,.5,.75):
   for dy in (0,.25,.5,.75):
    for glyph in ('8','B','3'):
     im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
     for j,(ch,w)in enumerate(zip(tx,ws)):
      if not ch.isspace():draw.text((x+w/2,y+8.5),glyph if j==idx else ch,font=F,fill=ink,anchor='mm')
      if j==idx:box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17))
      x+=w
     calc=lambda im=im,box=box:need(member_glyph_fit(im,box,'8','twentieth',15.04,ink,bg,source_scope=(tx,idx,'8'))[0]=='ok','actual exact source 448 indicator 8 counterforms')
     (yes if glyph=='8'else no)(calc)
 # Independent current source full-panel hold: every one of nine o,
 # ten s, two h current selected slots. Exact actual current pinned font
 # source-shaped panel and Range, not replacement metadata. Both themes
 # and all sixteen fractional phases of the same source member.
 need(collections.Counter(k[2]for k in RIGAKU_OSH)=={'o':9,'s':10,'h':2},'exact current source independent o/s/h member roster')
 substitutions={'o':('c','a'),'s':('5',),'h':('b',)}
 for tx in RIGAKU_SELECTED:
  for theme in ('light','dark'):
   yes(lambda tx=tx,theme=theme:floating_source_panel(tx,theme=theme))
   for scope in RIGAKU_OSH:
    if scope[0]!=tx:continue
    for wrong in substitutions[scope[2]]:no(lambda tx=tx,scope=scope,wrong=wrong,theme=theme:floating_source_panel(tx,(scope[1],wrong),theme))
   F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in tx];bg,ink,_=LABEL_PALETTE[theme]
   for dx in (0,.25,.5,.75):
    for dy in (0,.25,.5,.75):
     for scope in RIGAKU_OSH:
      if scope[0]!=tx:continue
      idx=scope[1];ch=scope[2]
      for glyph in (ch,*substitutions[ch]):
       im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
       for j,(c,w)in enumerate(zip(tx,ws)):
        if not c.isspace():draw.text((x+w/2,y+8.5),glyph if j==idx else c,font=F,fill=ink,anchor='mm')
        if j==idx:box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17))
        x+=w
       calc=lambda im=im,box=box,ch=ch,scope=scope,bg=bg,ink=ink:need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','actual exact source current selected signed o/s/h competing glyph')
       (yes if ch==glyph else no)(calc)
 # Real independent indexed source-probe geometry with modeled pixel
 # values; cannot substitute for the official native paired screenshots.
 # All four source panes, fixed paired renderer context and every source
 # pane's dense 5×5 panel counterexamples are explicitly exercised.
 def model_glass(v,rectY=193.40625):
  a=st(ZERO,view=v);b=st(CUT,view=v);b['serial']=2
  c=oracle(['--camera',v,253,458,'physical']);r=mkrect(26,rectY,253,458);c.update(scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,rect=r,scroll=[0,0],backing=[253,458],pixelRatio=1)
  base=dict(theme='dark',documentToken='doc',timeOrigin=1,url='local',frame='frame',loader='loader',executionContext=1,writes=0,camera=c,layout={'label':{'visible':False}})
  x=dict(base,source=a,ordinal=1);z=dict(base,source=b,ordinal=50)
  def geo(src):
   return {'meshes':[dict(q,uuid='mesh-'+str(q['path']),parentUUID='parent-'+str(q['path'][:-1]))for q in expected(src)['geometry']]}
  g=geo(a);h=geo(b);rows={tuple(q['path']):q for q in g['meshes']};R=glass_probes(c,r,v)
  if v=='rear':need(len(R['patches'])==(3 if rectY==193.9 else 2),'exact actual source narrow rear CSS fractional phase independently supplies two or three genuine disjoint source patches')
  bare=Image.new('RGB',(320,844),matte_rgb('dark'));glazed=bare.copy()
  for p in R['patches']:
   path=tuple(p['path']);backpath=tuple(p['backingPath'])
   for pt,q,k in zip(p['pixels'],p['closed'],p['cut']):
    B,G=exact_glass_ray(q,k,path,backpath,rows);options=glass_blends(B,G);rgbp=max(options,key=lambda x:distance(B,x));need(glass_color_pair(B,rgbp,B,G),'source geometry exact modeled meaningful transparent contribution')
    bare.putpixel(tuple(pt),B);glazed.putpixel(tuple(pt),rgbp)
  for p in R['controls']:
   if p['path'] is not None:
    for pt,col in zip(p['pixels'],control_shades(c,r,v,p,rows)):
     bare.putpixel(tuple(pt),col);glazed.putpixel(tuple(pt),col)
  yes(lambda:need(len(source_glass_pair(glazed,x,g,bare,z,h))==len(GLASS_PATHS[v]),'exact modeled all source panes and disjoint exterior controls'))
  for p in R['patches']:
   for mode in ('unchanged','magenta','sparse','matte'):
    wrong=glazed.copy()
    for n,pt in enumerate(p['pixels']):
     if mode=='sparse'and n%6==0:continue
     wrong.putpixel(tuple(pt),bare.getpixel(tuple(pt))if mode in ('unchanged','sparse')else(255,0,255)if mode=='magenta'else matte_rgb('dark'))
    no(lambda wrong=wrong:source_glass_pair(wrong,x,g,bare,z,h))
  for p in R['controls']:
   wrong=glazed.copy();wrong.putpixel(tuple(p['pixels'][0]),(255,0,255));no(lambda wrong=wrong:source_glass_pair(wrong,x,g,bare,z,h))
  priorRows={tuple(q['path']):q for q in h['meshes']};opaqueControl=glass_control_roster(R,v,r,rows,priorRows);yes(lambda:need(opaqueControl['path'] is not None,'exact actual opaque control independently source-selected'))
  matteControl=next(p for p in R['controls']if p['path'] is None)
  for broken in (dict(R,controls=[matteControl,matteControl]),dict(R,controls=[matteControl]),dict(R,controls=[matteControl,dict(opaqueControl,path=[999])])):
   no(lambda broken=broken:glass_control_roster(broken,v,r,rows,priorRows))
  wrong=glazed.copy();wrongBare=bare.copy()
  for pt in opaqueControl['pixels']:
   pt=tuple(pt);value=bare.getpixel(pt);color=(min(255,value[0]+30) if value[0]<=225 else value[0]-30,value[1],value[2]);wrong.putpixel(pt,color);wrongBare.putpixel(pt,color)
  no(lambda:source_glass_pair(wrong,x,g,bare,z,h))
  no(lambda:source_glass_pair(wrong,x,g,wrongBare,z,h))

  for peer in (dict(z,camera=dict(c,context=2)),dict(z,camera=dict(c,matrix=[0]*16)),dict(z,source=dict(b,active='foreign')),dict(z,source=dict(b,pose=ZERO)),dict(z,theme='light')):
   no(lambda peer=peer:source_glass_pair(glazed,x,g,bare,peer,h))
  foreign=copy.deepcopy(g);p0=next(q for q in foreign['meshes']if tuple(q['path'])in GLASS_PATHS[v]);p0['material'][0]['opacity']=1;no(lambda:source_glass_pair(glazed,x,foreign,bare,z,h))
 for v in GLASS_PATHS:model_glass(v)
 model_glass('rear',193.9)
 def scope_span(i,fn,call='exact'):return dict(line=0,column=i,endLine=0,endColumn=i+1,call=call,functionSha256=fn)
 cf='a'*64;tf='b'*64
 command=dict(functionSha256=cf,durations=DURATIONS,timer=scope_span(1,cf,'requestAnimationFrame(x=>y(x,p))'),nextTimer=scope_span(20,tf,'requestAnimationFrame(x=>y(x,p))'))
 for i,k in enumerate(('presentationElapsed','presentationFraction','apply','movingDraw','presentationTimeWrite','presentationElapsedWrite','commit','terminalDraw'),2):command[k]=scope_span(i,tf)
 command['timer']=scope_span(40,cf,'requestAnimationFrame(x=>y(x,p))');command['cut']={k:scope_span(i+25,cf)for i,k in enumerate(('apply','commit','draw','rollbackApply','rollbackCommit'))};command['cut']['branch']=dict(scope_span(24,cf),endColumn=31)
 xx=[dict(command=command),dict(command=copy.deepcopy(command))]
 yes(lambda:lexical_presentation_clock(xx))
 for key,value in [('movingDraw',dict(command['movingDraw'],line=False)),('nextTimer',dict(command['nextTimer'],call='foreign()')),('presentationElapsedWrite',dict(command['presentationElapsedWrite'],column=1)),('timer',dict(command['timer'],functionSha256=tf))]:
  brokenSites=copy.deepcopy(xx);brokenSites[1]['command'][key]=value;no(lambda brokenSites=brokenSites:lexical_presentation_clock(brokenSites))
  brokenSites=copy.deepcopy(xx);brokenSites[0]['command'][key]=brokenSites[1]['command'][key]=value;no(lambda brokenSites=brokenSites:lexical_presentation_clock(brokenSites))
 for field,value in [('apply',dict(command['cut']['apply'],functionSha256=tf)),('commit',dict(command['cut']['commit'],column=10)),('branch',dict(command['cut']['branch'],endColumn=28))]:
  badSites=copy.deepcopy(xx)
  for r in badSites:r['command']['cut'][field]=value
  no(lambda badSites=badSites:lexical_presentation_clock(badSites))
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
 def clip_span(field,col,fn):
  call='q.'+field+'=c.'+field
  return dict(line=0,column=col,endLine=0,endColumn=col+len(call),call=call,functionSha256=fn)
 f1='a'*64;f2='b'*64
 clip0=dict(near=.001,far=12,pointer=dict(near=clip_span('near',10,f1),far=clip_span('far',30,f1)),label=dict(near=clip_span('near',60,f2),far=clip_span('far',80,f2)))
 baseSite=dict(file='/_astro/current.js',ray='q',camera='c',raySetup=dict(line=0,column=50,functionSha256=f1),labelMeasure=dict(line=0,column=100,functionSha256=f2),rayClip=clip0)
 ss=[dict(baseSite,phase='render'),dict(copy.deepcopy(baseSite),phase='ray')]
 yes(lambda:lexical_ray_clip(ss))
 for field,value in [('near',.0004),('far',8),('far',12.0),('near',False),('near','0.0004'),('pointer',None)]:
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

 Aa=[];Ss={};Gg={}
 for j,(name,asset) in enumerate(ASSET_VISITS):
  gn=name+':geometry';sn=name+':after';src=dict(asset=asset,active='actual-'+asset,roots={asset:dict(uuid='actual-'+asset)})
  Aa.append(dict(kind='asset',name=name,target=asset,after=sn,geometry=gn));Ss[sn]=dict(source=src,ordinal=10*j+1)
  Gg[gn]=dict(mappedImages=[],name=gn,source=src,ordinal=10*j+2,afterOrdinal=10*j+3)
 yes(lambda:native_asset_revisit(Aa,Ss,Gg))
 no(lambda:native_asset_revisit(Aa[:3]+Aa[-1:],Ss,Gg))
 q=copy.deepcopy(Aa);q[3]['target']='history';no(lambda:native_asset_revisit(q,Ss,Gg))
 q=copy.deepcopy(Gg);q.pop('revisit-direct:geometry');no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);q['revisit-history:geometry']['mappedImages']=[{'mapUUID':'foreign'}];no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);rr=copy.deepcopy(Ss);q['revisit-history:geometry']['source']['active']='foreign';rr['revisit-history:after']['source']['active']='foreign';no(lambda:native_asset_revisit(Aa,rr,q))
 sub={'e':'o','l':'i','b':'h','v':'u','u':'v','n':'h','c':'o','p':'q','s':'z','g':'q','w':'v','1':'l','S':'5','R':'P','F':'E','X':'Z','Z':'X','+':'-','d':'b','i':'l','a':'o','t':'f','P':'R','4':'A','8':'B','k':'h','x':'k','y':'v','f':'t'}
 need(len(RIGAKU_COUNTERFORMS)==sum(c in 'elbRSFP48h' for name in RIGAKU_SELECTED for c in name),'exact current selected-source counterform member roster')
 for tx in RIGAKU_SELECTED:
  for i,ch in enumerate(tx):
   if ch in sub:no(lambda tx=tx,i=i,ch=ch:floating_source_panel(tx,(i,sub[ch])))
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(c)+.3))for c in tx];bg,ink,_=LABEL_PALETTE['light']
  for dx in (0,.25,.5,.75):
   for dy in (0,.25,.5,.75):
    im=Image.new('RGB',(sum(ws)+60,68),bg);draw=ImageDraw.Draw(im);x=27.390625+dx;y=24.515625+dy
    for ch,w in zip(tx,ws):
     if not ch.isspace():draw.text((x+w/2,y+8.5),ch,font=F,fill=ink,anchor='mm')
     x+=w
    x=27.390625+dx
    for i,(ch,w) in enumerate(zip(tx,ws)):
     if (tx,i,ch) in RIGAKU_COUNTERFORMS:
      box=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+17));yes(lambda im=im,box=box,ch=ch,scope=(tx,i,ch):need(member_glyph_fit(im,box,ch,'twentieth',15.04,ink,bg,source_scope=scope)[0]=='ok','exact current source signed counterform fractional phase'))
     x+=w
 # Prior genuine first official partial native RED custody. These are
 # modeled negatives, not invented original artifacts: the literal raw
 # archive and direct API identities are independently required below.
 E0=FIRST_EXPECTED;run=copy.deepcopy(E0['run']);jobs={'total_count':5,'jobs':[dict(q,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for q in E0['jobs']]};arts={'total_count':5,'artifacts':copy.deepcopy(E0['artifacts'])}
 yes(lambda:need(first_meta_values(run,jobs,arts)==FIRST_MARK,'exact prior first official partial native RED metadata'))
 for field,val in (('head_sha','f'*40),('conclusion','success'),('run_attempt',2),('status','in_progress')):
  no(lambda field=field,val=val:first_meta_values(dict(run,**{field:val}),jobs,arts))
 for field,val in (('conclusion','success'),('id',1),('head_branch','foreign')):
  q=copy.deepcopy(jobs);q['jobs'][0][field]=val;no(lambda q=q:first_meta_values(run,q,arts))
 for field,val in (('id',1),('size_in_bytes',1),('digest','sha256:'+'f'*64),('expired',True)):
  q=copy.deepcopy(arts);q['artifacts'][0][field]=val;no(lambda q=q:first_meta_values(run,jobs,q))
 manifest={'files':[dict(path='/_astro/native-source-'+str(j)+'.js')for j in range(16)]};raw={'raw/'+q['path'].lstrip('/')for q in manifest['files']};common=FIRST_COMMON|raw
 cap=sorted(common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{v+'-'+k+'.png'for v in FIRST_IMAGES for k in ('viewport','model')});strict=sorted(common|{'jobs.json','union.json'})
 yes(lambda:first_members(cap,manifest,False));yes(lambda:first_members(strict,manifest,True))
 for rows,mode in ((cap[:-1],False),(cap+[cap[0]],False),(cap+['union.json'],False),(strict[:-1],True),(strict+['capture.json'],True),(strict+['published/foreign'],True)):
  no(lambda rows=rows,mode=mode:first_members(rows,manifest,mode))
 for case,(a,b,t,nf,ne)in FIRST_CASES.items():
  z0=dict(asset='physical',view='controls',serial=12,pose=ZERO,selected=None,anchor=None);z1=dict(z0,selected='Passive unlit indicator cap 448',anchor={'path':[0,13,127]})
  ev=dict(type='pointerup',id=DOC,token=t,trusted=True,targetCurrent=True,pointOwnsCanvas=True,primary=True,pointOwner=DOC,button=0,buttons=0)
  before=dict(ev,ordinal=a,stage='early',source=z0);after=dict(ev,ordinal=b,stage='bubble',source=z1)
  err=dict(exception=dict(description='Error: Foreign actual native pre-clip state'),stackTrace=dict(callFrames=[dict(functionName='q.nativeHit')]))
  pauses=[dict(ordinal=1,resume={},pausedAfterResume=False),dict(ordinal=2,resume={},pausedAfterResume=False,location=dict(lineNumber=0,columnNumber=42930),evaluationException=err)]
  native=dict(events=[dict(ordinal=-j-1)for j in range(ne-2)]+[before,after],frames=[dict(source=z0)]*(nf-1)+[dict(source=z1)],arms=[],raySetups=[],hits=[],staleRayArms=[],binds=[{}],digests=[dict(bytes=n,sha256=h,algorithm='SHA-256')for n,h in FIRST_DIGESTS.items()],blobs=[],bitmaps=[],rafRequests=[],rafCallbacks=[],rafObserverErrors=[],writes=[],themeWrites=[],paints=[{}]*7,measurements=[{}]*2)
  transport=dict(binds=[{}],pauseEvents=pauses,nativeHits=[],debugErrors=['exact native current lexical grant'],bodies={},serverBodies={},paused=False,activePauseOrdinal=None,failures=[],redirects=[],**{k:{str(j):{}for j in range(26)}for k in ('requests','responses','finished')})
  C=dict(schema='bts.rigaku.physical-native-capture.v1',case=case,revision=FIRST_HEAD,viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844],snapshots=[{}]*36+[dict(name='passive-control:before',source=z0)],geometry=[{}]*13+[dict(name='passive-control:pre-geometry',source=z0)],actions=[dict(name=x)for x in FIRST_ACTIONS],images=[dict(name=x)for x in FIRST_IMAGES],native=native,transport=transport)
  status=dict(case=case,revision=FIRST_HEAD,pageerrors=[],error='modeled trace\nAssertionError: actual source renderer lexical grant\n')
  yes(lambda:first_partial(C,status,case))
  no(lambda:first_partial(C,dict(status,error=None),case))
  no(lambda:first_partial(C,dict(status,pageerrors=['foreign']),case))
  for key,val in (('hits',[{}]),('arms',[{}]),('frames',native['frames'][:-1]),('digests',native['digests'][:-1]),('paints',[{}]*6)):
   no(lambda key=key,val=val:first_partial(dict(C,native=dict(native,**{key:val})),status,case))
  for key,val in (('debugErrors',[]),('bodies',{'foreign':{}}),('pauseEvents',pauses[:1])):
   no(lambda key=key,val=val:first_partial(dict(C,transport=dict(transport,**{key:val})),status,case))
  for wrong in (dict(C,actions=C['actions']+[dict(name='passive-control')]),dict(C,images=C['images']+[dict(name='foreign')]),dict(C,snapshots=C['snapshots'][:-1])):
   no(lambda wrong=wrong:first_partial(wrong,status,case))
  q=copy.deepcopy(C);q['native']['events'][-1]['source']=dict(z1,selected='foreign');no(lambda q=q:first_partial(q,status,case))
 class PriorModeledBytes:
  def __init__(self,bodies):self.bodies=bodies
  def read(self,n):return self.bodies[n]
 oldJobs=copy.deepcopy(jobs);u=next(q for q in oldJobs['jobs']if q['name']=='strict-union');u['status']='in_progress';u['conclusion']=None
 strictFiles={'union.json':b'','jobs.json':json.dumps(oldJobs).encode()}
 yes(lambda:first_strict_partial(PriorModeledBytes(strictFiles),strict))
 no(lambda:first_strict_partial(PriorModeledBytes(dict(strictFiles,**{'union.json':b'{}'})),strict))
 no(lambda:first_strict_partial(PriorModeledBytes(strictFiles),strict+['capture.json']))
 for field,val in (('conclusion','success'),('id',1)):
  q=copy.deepcopy(oldJobs);q['jobs'][0][field]=val;no(lambda q=q:first_strict_partial(PriorModeledBytes(dict(strictFiles,**{'jobs.json':json.dumps(q).encode()})),strict))
 im=Image.new('RGB',(8,8),(232,223,206));im.putpixel((3,3),(5,4,3));buf=io.BytesIO();im.save(buf,format='PNG');full=buf.getvalue();buf=io.BytesIO();im.crop((2,2,6,6)).save(buf,format='PNG');crop=buf.getvalue();pngBodies={};pngRows=[]
 for name in FIRST_IMAGES:
  f=name+'-viewport.png';m=name+'-model.png';pngBodies[f]=full;pngBodies[m]=crop;pngRows.append(dict(name=name,full=f,model=m,fullBytes=len(full),modelBytes=len(crop),fullSha=SHA(full),modelSha=SHA(crop),clip=[2,2,6,6]))
 pngCase=dict(images=pngRows,viewport=[8,8]);yes(lambda:first_png_custody(PriorModeledBytes(pngBodies),pngCase))
 q=copy.deepcopy(pngCase);q['images'][0]['clip']=[0,0,4,4];no(lambda:first_png_custody(PriorModeledBytes(pngBodies),q))
 q=copy.deepcopy(pngCase);q['images'].pop();no(lambda:first_png_custody(PriorModeledBytes(pngBodies),q))
 q=dict(pngBodies);q[pngRows[0]['model']]=full;no(lambda:first_png_custody(PriorModeledBytes(q),pngCase))
 # Exact second official full producer GREEN and strict RED historical custody.
 H=SECOND_EXPECTED;run2=copy.deepcopy(H['run']);jobs2={'total_count':5,'jobs':[dict(q,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for q in H['jobs']]};arts2={'total_count':5,'artifacts':copy.deepcopy(H['artifacts'])}
 yes(lambda:need(second_meta_values(run2,jobs2,arts2)==SECOND_MARK,'exact prior second official RED metadata'))
 for field,val in (('head_sha','f'*40),('conclusion','success'),('run_attempt',2),('status','in_progress')):no(lambda field=field,val=val:second_meta_values(dict(run2,**{field:val}),jobs2,arts2))
 for field,val in (('conclusion','failure'),('id',1),('head_branch','foreign'),('run_attempt',2)):
  q=copy.deepcopy(jobs2);q['jobs'][0][field]=val;no(lambda q=q:second_meta_values(run2,q,arts2))
 for field,val in (('id',1),('size_in_bytes',1),('digest','sha256:'+'f'*64),('expired',True)):
  q=copy.deepcopy(arts2);q['artifacts'][0][field]=val;no(lambda q=q:second_meta_values(run2,jobs2,q))
 common2=FIRST_COMMON|raw|{'published/'+p.lstrip('/')for p in SECOND_PUBLISHED}
 cap2=sorted(common2|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{v+'-'+k+'.png'for v in IMAGE_NAMES for k in ('viewport','model')});strict2=sorted(common2|{'jobs.json','union.json','prior-first-verified.json'}|{'prior-first/'+n for n in ('run.json','jobs.json','artifacts.json')}|{'prior-first/'+q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']})
 yes(lambda:second_members(cap2,manifest,False));yes(lambda:second_members(strict2,manifest,True))
 for rows,mode in ((cap2[:-1],False),(cap2+[cap2[0]],False),(cap2+['union.json'],False),(strict2[:-1],True),(strict2+['capture.json'],True),(strict2+['published/foreign'],True),(strict2+['prior-first/foreign.zip'],True)):no(lambda rows=rows,mode=mode:second_members(rows,manifest,mode))
 for case,w in SECOND_CASES.items():
  N2={k:[{}]*n for k,n in w['native'].items()};N2.update(contexts=w['context'],staleRayArms=[],rafObserverErrors=[],stats=dict(bad=0,lossCalls=int(case=='desktop'),restoreCalls=int(case=='desktop')),digests=[dict(bytes=n,sha256=h)for n,h in FIRST_DIGESTS.items()])
  T2={k:[{}]*n for k,n in w['transport'].items()};T2.update({k:{str(j):{}for j in range(26)}for k in ('requests','responses','finished','bodies')});T2.update(serverBodies={str(j):dict(path=p)for j,p in enumerate(sorted(SECOND_PUBLISHED))},failures=[],redirects=[],paused=False,activePauseOrdinal=None)
  end=dict(name='terminal:before',theme='dark',source=dict(asset='physical',view='overview',pose=ZERO),graphics=dict(nativeLost=False));C2=dict(schema='bts.rigaku.physical-native-capture.v1',case=case,revision=SECOND_HEAD,viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844],snapshots=[dict(name=str(j))for j in range(w['counts']['snapshots']-1)]+[end],geometry=[dict(name=str(j))for j in range(w['counts']['geometry'])],actions=[{}]*w['counts']['actions'],images=[dict(name=v)for v in IMAGE_NAMES],native=N2,transport=T2)
  status2=dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]);yes(lambda:second_capture(C2,status2,case))
  no(lambda:second_capture(C2,dict(status2,error='failed'),case));no(lambda:second_capture(C2,dict(status2,pageerrors=['foreign']),case))
  for key,val in (('hits',[{}]*7),('frames',N2['frames'][:-1]),('staleRayArms',[{}]),('digests',N2['digests'][:-1])):no(lambda key=key,val=val:second_capture(dict(C2,native=dict(N2,**{key:val})),status2,case))
  for key,val in (('debugErrors',['foreign']),('serverBodies',{}),('failures',['foreign']),('activePauseOrdinal',1)):no(lambda key=key,val=val:second_capture(dict(C2,transport=dict(T2,**{key:val})),status2,case))
  no(lambda:second_capture(dict(C2,snapshots=C2['snapshots'][:-1]),status2,case));no(lambda:second_capture(dict(C2,images=C2['images'][:-1]),status2,case))
 jobs2Snapshot=copy.deepcopy(jobs2);s2=next(q for q in jobs2Snapshot['jobs']if q['name']=='strict-union');s2['status']='in_progress';s2['conclusion']=None
 strictFiles2={'union.json':b'','jobs.json':json.dumps(jobs2Snapshot).encode(),'prior-first-verified.json':json.dumps(FIRST_MARK).encode(),'prior-first/run.json':json.dumps(run).encode(),'prior-first/jobs.json':json.dumps(jobs).encode(),'prior-first/artifacts.json':json.dumps(arts).encode()}
 yes(lambda:second_strict_meta(PriorModeledBytes(strictFiles2),strict2))
 for fname,body in (('union.json',b'{}'),('prior-first-verified.json',b'{}'),('prior-first/run.json',json.dumps(dict(run,conclusion='success')).encode()),('prior-first/jobs.json',json.dumps(dict(jobs,total_count=0)).encode())):no(lambda fname=fname,body=body:second_strict_meta(PriorModeledBytes(dict(strictFiles2,**{fname:body})),strict2))
 q=copy.deepcopy(jobs2Snapshot);q['jobs'][0]['conclusion']='failure';no(lambda:second_strict_meta(PriorModeledBytes(dict(strictFiles2,**{'jobs.json':json.dumps(q).encode()})),strict2));no(lambda:second_strict_meta(PriorModeledBytes(strictFiles2),strict2+['capture.json']))
 pngBodies2={};pngRows2=[]
 for name in IMAGE_NAMES:
  f=name+'-viewport.png';m=name+'-model.png';pngBodies2[f]=full;pngBodies2[m]=crop;pngRows2.append(dict(name=name,full=f,model=m,fullBytes=len(full),modelBytes=len(crop),fullSha=SHA(full),modelSha=SHA(crop),clip=[2,2,6,6]))
 pngCase2=dict(images=pngRows2,viewport=[8,8]);yes(lambda:second_png_custody(PriorModeledBytes(pngBodies2),pngCase2))
 q=copy.deepcopy(pngCase2);q['images'][0]['clip']=[0,0,4,4];no(lambda:second_png_custody(PriorModeledBytes(pngBodies2),q));q=copy.deepcopy(pngCase2);q['images'].pop();no(lambda:second_png_custody(PriorModeledBytes(pngBodies2),q));q=dict(pngBodies2);q[pngRows2[0]['model']]=full;no(lambda:second_png_custody(PriorModeledBytes(q),pngCase2))
 # Modeled shader counterexamples use exact retained source camera rows and independently
 # cast native-shaped original source geometry, never invented official captures.
 shadeCameras=json.loads("{\"desktop|dark-physical-rear-cut\":{\"matrix\":[-0.7966134596566834,0,0.6044890370336007,0,0.1220673372451991,0.9793989791197341,0.16086393280375078,0,-0.5920359457597797,0.20193474118938232,-0.7802024091407951,0,-2.75,1.8500000000000005,-3.4,1],\"projection\":[0.4697720786048862,0,0,0,0,0.8658008658008658,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[2.1286918604651164,0,0,0,0,1.155,0,0,0,0,-5.9995,0,0,0,-6.0005,1.0000000000000002],\"position\":[-2.75,1.8500000000000005,-3.4],\"target\":[-0.17000000000000004,0.9700000000000001,0],\"left\":-2.1286918604651164,\"right\":2.1286918604651164,\"top\":1.155,\"bottom\":-1.155,\"near\":0.001,\"far\":12,\"zoom\":1},\"desktop|dark-physical-controls\":{\"matrix\":[0.9631338487859055,0,-0.26902265577985907,0,-0.03321468090541636,0.9923490205237909,-0.1189125999960647,0,0.26696436896185216,0.12346425177140431,0.9557649314760023,0,0.8399999999999999,1.07,2.15,1],\"projection\":[2.5837464323268744,0,0,0,0,4.761904761904762,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.38703488372093015,0,0,0,0,0.21,0,0,0,0,-5.9995,0,0,0,-6.0005,1],\"position\":[0.8399999999999999,1.07,2.15],\"target\":[0.347,0.842,0.385],\"left\":-0.3870348837209302,\"right\":0.3870348837209302,\"top\":0.21,\"bottom\":-0.21,\"near\":0.001,\"far\":12,\"zoom\":1},\"desktop|dark-physical-sample\":{\"matrix\":[0.9486832980505138,-6.938893903907228e-18,-0.316227766016838,0,-0.1134724482699643,0.9334023970593834,-0.3404173448098929,0,0.2951677548168504,0.3588313882087201,0.8855032644505509,0,0.32000000000000006,1.47,0.72,1],\"projection\":[4.9326068253513045,0,0,0,0,9.090909090909092,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.2027325581395349,0,0,0,0,0.11,0,0,0,0,-5.9995,0,0,0,-6.000499999999999,1],\"position\":[0.32000000000000006,1.47,0.72],\"target\":[0.065,1.16,-0.045000000000000005],\"left\":-0.2027325581395349,\"right\":0.2027325581395349,\"top\":0.11,\"bottom\":-0.11,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|dark-physical-enclosure-cut\":{\"matrix\":[0.8508425691460791,0,-0.5254207100304474,0,-0.07578545034432652,0.9895430760188083,-0.12272353571887709,0,0.5199264256075152,0.14423765355563326,0.8419453730805568,0,1.55,1.88,2.5099999999999993,1],\"projection\":[1.1667006317505604,0,0,0,0,1.7857142857142856,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.8571179039301311,0,0,0,0,0.56,0,0,0,0,-5.9995,0,0,0,-6.0005,1],\"position\":[1.55,1.88,2.5099999999999993],\"target\":[0,1.45,0],\"left\":-0.8571179039301311,\"right\":0.8571179039301311,\"top\":0.56,\"bottom\":-0.56,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|dark-physical-side-cut\":{\"matrix\":[2.220446049250313e-16,0,-0.9999999999999999,0,-0.0791625484375228,0.9968617210651018,-1.3877787807814457e-17,0,0.9968617210651017,0.0791625484375228,2.220446049250313e-16,0,3.4,1.25,2.0818995585505003e-16,1],\"projection\":[0.6163701450757678,0,0,0,0,0.9433962264150942,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[1.6224017467248908,0,0,0,0,1.06,0,0,0,0,-5.9995,0,0,0,-6.000499999999999,1],\"position\":[3.4,1.25,2.0818995585505003e-16],\"target\":[0,0.98,0],\"left\":-1.6224017467248908,\"right\":1.6224017467248908,\"top\":1.06,\"bottom\":-1.06,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|dark-physical-rear-cut\":{\"matrix\":[-0.7966134596566834,0,0.6044890370336007,0,0.1220673372451991,0.9793989791197341,0.16086393280375078,0,-0.5920359457597797,0.20193474118938232,-0.7802024091407951,0,-2.75,1.8500000000000005,-3.4,1],\"projection\":[0.5656730335760293,0,0,0,0,0.8658008658008658,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[1.7678056768558952,0,0,0,0,1.155,0,0,0,0,-5.999499999999999,0,0,0,-6.000499999999998,0.9999999999999999],\"position\":[-2.75,1.8500000000000005,-3.4],\"target\":[-0.17000000000000004,0.9700000000000001,0],\"left\":-1.7678056768558952,\"right\":1.7678056768558952,\"top\":1.155,\"bottom\":-1.155,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|dark-physical-controls\":{\"matrix\":[0.9631338487859055,0,-0.26902265577985907,0,-0.03321468090541636,0.9923490205237909,-0.1189125999960647,0,0.26696436896185216,0.12346425177140431,0.9557649314760023,0,0.8399999999999999,1.07,2.15,1],\"projection\":[3.111201684668161,0,0,0,0,4.761904761904762,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.32141921397379913,0,0,0,0,0.21000000000000002,0,0,0,0,-5.9995,0,0,0,-6.000499999999999,1],\"position\":[0.8399999999999999,1.07,2.15],\"target\":[0.347,0.842,0.385],\"left\":-0.32141921397379913,\"right\":0.32141921397379913,\"top\":0.21,\"bottom\":-0.21,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|dark-physical-sample\":{\"matrix\":[0.9486832980505138,-6.938893903907228e-18,-0.316227766016838,0,-0.1134724482699643,0.9334023970593834,-0.3404173448098929,0,0.2951677548168504,0.3588313882087201,0.8855032644505509,0,0.32000000000000006,1.47,0.72,1],\"projection\":[5.939566852548308,0,0,0,0,9.090909090909092,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.16836244541484718,0,0,0,0,0.11,0,0,0,0,-5.9995,0,0,0,-6.0005,1],\"position\":[0.32000000000000006,1.47,0.72],\"target\":[0.065,1.16,-0.045000000000000005],\"left\":-0.16836244541484716,\"right\":0.16836244541484716,\"top\":0.11,\"bottom\":-0.11,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_768|light-original-direct-front\":{\"matrix\":[1,0,0,0,0,0.9999861498722319,-0.005263084999327658,0,0,0.005263084999327658,0.9999861498722319,0,-0.17000000000000004,1.0200000000000005,3.8,1],\"projection\":[0.6049558831299202,0,0,0,0,0.9259259259259258,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[1.6530131004366813,0,0,0,0,1.08,0,0,0,0,-5.999499999999999,0,0,0,-6.000499999999999,0.9999999999999999],\"position\":[-0.17000000000000004,1.0200000000000005,3.8],\"target\":[-0.17000000000000004,1,0],\"left\":-1.6530131004366813,\"right\":1.6530131004366813,\"top\":1.08,\"bottom\":-1.08,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_390|dark-physical-sample\":{\"matrix\":[0.9486832980505138,-6.938893903907228e-18,-0.316227766016838,0,-0.1134724482699643,0.9334023970593834,-0.3404173448098929,0,0.2951677548168504,0.3588313882087201,0.8855032644505509,0,0.32000000000000006,1.47,0.72,1],\"projection\":[9.090909090909092,0,0,0,0,6.411274315204446,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.10999999999999999,0,0,0,0,0.1559752321981424,0,0,0,0,-5.999499999999999,0,0,0,-6.000499999999998,0.9999999999999999],\"position\":[0.32000000000000006,1.47,0.72],\"target\":[0.065,1.16,-0.045000000000000005],\"left\":-0.11,\"right\":0.11,\"top\":0.1559752321981424,\"bottom\":-0.1559752321981424,\"near\":0.001,\"far\":12,\"zoom\":1},\"narrow_320|dark-physical-sample\":{\"matrix\":[0.9486832980505138,-6.938893903907228e-18,-0.316227766016838,0,-0.1134724482699643,0.9334023970593834,-0.3404173448098929,0,0.2951677548168504,0.3588313882087201,0.8855032644505509,0,0.32000000000000006,1.47,0.72,1],\"projection\":[9.090909090909092,0,0,0,0,5.021834061135372,0,0,0,0,-0.16668055671305942,0,0,0,-1.0001666805567129,1],\"inverse\":[0.11,0,0,0,0,0.19913043478260872,0,0,0,0,-5.9995,0,0,0,-6.0005,1],\"position\":[0.32000000000000006,1.47,0.72],\"target\":[0.065,1.16,-0.045000000000000005],\"left\":-0.11,\"right\":0.11,\"top\":0.1991304347826087,\"bottom\":-0.1991304347826087,\"near\":0.001,\"far\":12,\"zoom\":1}}")
 shadeRows=oracle([])['states']['direct']['geometry'];shadeOriginal={tuple(q['path']):q for q in shadeRows}
 for sh in RIGAKU_SHADE_PROFILES:
  cc=shadeCameras[sh['case']+'|'+sh['image']];shadeRect=dict(zip(('x','y','width','height'),sh['rect']));scene=dict(asset=sh['asset'],view=sh['view'],pose=sh['pose']);matte=matte_rgb(sh['theme']);pt=next(iter(sh['pixels']));color=rigaku_shade_rgb(sh,pt);path=tuple(sh['row']['path']);row=shadeOriginal[path]if sh['mode']=='direct-mix'else sh['row'];rows=shadeOriginal if sh['mode']=='direct-mix'else{path:row};rays=oracle(['--rays-normal'],dict(asset=scene['asset'],view=scene['view'],pose=scene['pose'],camera=cc,width=shadeRect['width'],height=shadeRect['height'],points=rigaku_shade_points(pt,shadeRect,sh['mode']),raster=True))
  peerIm=Image.new('RGB',(pt[0]+2,pt[1]+2),matte_rgb('light'));peerIm.putpixel(pt,color);peer=(peerIm,None)if sh['paired']else None
  yes(lambda:need(rigaku_shade_profile(scene,shadeRect,matte,pt,row)==sh,'exact source-named shader profile lookup'))
  def shade_ok(pixel=color,rr=row,ss=scene,rc=shadeRect,point=pt,rs=rays,pr=peer,LL=None,other=rows):return rigaku_shade_pixel(pixel,rr,ss,cc,rc,matte,point,rs,pr,LL,sh,other)
  yes(lambda:need(shade_ok(),'exact independent source native-shaped shader witness'))
  for wrong in (dict(scene,asset='history'),dict(scene,view='foreign'),dict(scene,pose=dict(scene['pose'],angle=1))):no(lambda wrong=wrong:need(shade_ok(ss=wrong),'foreign source shader scope'))
  no(lambda:need(shade_ok(rc=dict(shadeRect,width=shadeRect['width']+1)),'foreign source shader viewport'));no(lambda:need(shade_ok(point=(-1,-1)),'foreign source registered pixel'));no(lambda:need(shade_ok(pixel=matte),'true matte fabricated source foreground'));no(lambda:need(shade_ok(pixel=(255,0,255)),'arbitrary fake source color'))
  for field,val in (('name','foreign'),('owner','foreign'),('material',[])):
   no(lambda field=field,val=val:need(shade_ok(rr=dict(row,**{field:val})),'foreign source typed owner/material'))
  q=copy.deepcopy(rays);q[0]['renderSurface']['face']=999;no(lambda:need(shade_ok(rs=q),'foreign indexed source triangle'))
  q=copy.deepcopy(rays);q[0]['direction']=[0,1,0];no(lambda:need(shade_ok(rs=q),'foreign source camera ray direction'))
  no(lambda:need(shade_ok(LL=dict(x=pt[0]-1,y=pt[1]-1,right=pt[0]+1,bottom=pt[1]+1)),'source selection overlay is not material shade'))
  if sh['paired']:
   no(lambda:need(shade_ok(pr=None),'missing actual native light counterpart'));wrongIm=peerIm.copy();wrongIm.putpixel(pt,(255,0,255));no(lambda:need(shade_ok(pr=(wrongIm,None)),'wrong native peer shade'));no(lambda:need(shade_ok(pr=(peerIm,dict(x=pt[0]-1,y=pt[1]-1,right=pt[0]+1,bottom=pt[1]+1))),'peer label overlay is not source shade'))
  else:
   no(lambda:need(shade_ok(pr=(peerIm,None)),'foreign light-only source peer'));other=copy.deepcopy(rows);other[tuple(sh['other']['path'])]['material']=[];no(lambda:need(shade_ok(other=other),'wrong original neighboring source face material'));q=copy.deepcopy(rays);j=next(j for j,z in enumerate(q)if z['renderSurface']['path']==sh['other']['path']);q[j]=q[0];no(lambda:need(shade_ok(rs=q),'wrong original sampled source face proportions'))
   q=copy.deepcopy(rays);q[0]['renderSurface']['triangle']=[0,1,2];no(lambda:need(shade_ok(rs=q),'wrong original source indexed triangle positions'))
   other=copy.deepcopy(rows);other[path]['position']=dict(other[path]['position'],sha256='0'*64);no(lambda:need(shade_ok(other=other),'wrong original source typed position bytes'))
   other=copy.deepcopy(rows);other[path]['normal']={'foreign':True};no(lambda:need(shade_ok(other=other),'foreign original stored normal cannot replace geometric face'))
 # Exact paired-source native image authority is distinct from shade math.
 lf=dict(x=0,y=0,width=253,height=458,ratio=1,w=253,h=458);cam=dict(scene='scene',camera='camera',context='ctx',rect={'x':26,'y':193,'width':253,'height':458},currentCanvas=True,nativeLost=False,lastFrame=lf,serial=2,renderOrdinal=20);src=dict(asset='physical',view='controls',pose=ZERO,displayPose=ZERO,roots=['root'],active='root',physical='root',selected=None,anchor=None,labelOn=True,parts={},ownerMap='ownerMap',lastFrame=lf,serial=2)
 oldsrc=dict(src,serial=1);oldcam=dict(cam,serial=1,renderOrdinal=10);base=dict(documentToken='document',timeOrigin=1,url='source',frame='frame',loader='loader',executionContext=1,writes=[],layout={'label':{'visible':False}},graphics={'draws':3});dark=dict(base,theme='dark',ordinal=30,source=src,camera=cam);light=dict(base,theme='light',ordinal=10,source=oldsrc,camera=oldcam);oldgeom=dict(source=oldsrc,camera=oldcam,ordinal=11,afterOrdinal=12,meshes=[{'uuid':'mesh'}]);after=dict(light,ordinal=13);newgeom=dict(meshes=oldgeom['meshes'])
 yes(lambda:rigaku_peer_authority(dark,newgeom,light,oldgeom,after))
 for field,val in (('active','foreign'),('selected','foreign'),('ownerMap','foreign'),('labelOn',False),('pose',OPEN),('lastFrame',dict(lf,width=1))):
  no(lambda field=field,val=val:rigaku_peer_authority(dict(dark,source=dict(src,**{field:val})),newgeom,light,oldgeom,after))
 for field,val in (('camera','foreign'),('context','foreign'),('rect',dict(cam['rect'],x=27)),('lastFrame',dict(lf,w=2))):
  no(lambda field=field,val=val:rigaku_peer_authority(dict(dark,camera=dict(cam,**{field:val})),newgeom,light,oldgeom,after))
 no(lambda:rigaku_peer_authority(dark,dict(meshes=[{'uuid':'foreign'}]),light,oldgeom,after));no(lambda:rigaku_peer_authority(dict(dark,documentToken='foreign'),newgeom,light,oldgeom,after));no(lambda:rigaku_peer_authority(dark,newgeom,light,oldgeom,dict(after,ordinal=11)))
 need(dict(positive=good,negative=bad)==SELFTEST_RECEIPT,'exact current prospective modeled receipt '+str((good,bad)))
 print(json.dumps(dict(positive=good,negative=bad)))

SELFTEST_RECEIPT={'positive':2409,'negative':2983}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_second_check_only:
  need(a.prior_second_root and a.independent and not a.prior_check_only,'exact prior authentic second raw/API and independent unchanged source compare path');print(json.dumps(second_raw(a.prior_second_root,a.independent),indent=2));return
 if a.prior_check_only:
  need(a.prior_root and a.independent,'exact prior authentic first raw/API and independent unchanged source compare path');print(json.dumps(first_raw(a.prior_root,a.independent),indent=2));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and a.prior_root and a.prior_second_root and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=first_raw(a.prior_root,common);need(first==read(common/'prior-first-verified.json'),'exact independently verified immutable prior official first partial native RED history')
 second=second_raw(a.prior_second_root,common);need(second==read(common/'prior-second-verified.json'),'exact independently verified immutable prior official second native strict RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent current source Raycaster construction and explicit source clip proof');lexical_ray_clip(sites);lexical_presentation_clock(sites)
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official third natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'rigaku-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('rigaku-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.rigaku.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no radiation emission or actual diffraction measurement or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
