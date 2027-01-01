"""Focused current 03-08 Parylene documentary physical native proof, no actual deposition process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/03-08/review/';ENTRY=ROOT+'index.html';DOC='scs-doc-canvas'
SOURCE='e6b51c2948844c0bf96f6275b52d6a2643ae4a51';SOURCE_TREE='4e5471d640a566307f3a6fef3361dbc6643dd7ce'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-03-08-parylene-physical-fourth-e6b51c'
SCAN_RECEIPT={'positive':7,'negative':54};BROWSER_RECEIPT={'positive':5,'negative':10}
ASSETS=('physical','direct','history');POSE_KEYS=('cover','stage','knob0','knob1','knob2','pressed')
ZERO=dict(cover=0,stage=0,knob0=0,knob1=0,knob2=0,pressed=None)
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
def source_module_url_binding(module):
 u=module['urlBinding'];d=u['declaration'];a=module['load'];ident=u['identifier']
 need(u['path']==module['file']=='/equipment/03-08/witness.mjs'and u['origin']=='window.location.origin'and type(ident)is str and re.fullmatch(r'[$A-Za-z_][$\w]*',ident),'exact independently scanned current same-origin source runtime public witness URL')
 need(d['functionSha256']==a['functionSha256'] and (d['line'],d['column'])<(d['endLine'],d['endColumn'])<=(a['line'],a['column'])<(a['endLine'],a['endColumn']) and re.fullmatch(re.escape(ident)+r'\s*=\s*new URL\(\s*([\x22\x27])/equipment/03-08/witness\.mjs\1\s*,\s*window\.location\.origin\s*\)\.href',d['call'])and re.fullmatch(r'import\(\s*(?:/\*\s*@vite-ignore\s*\*/\s*)?'+re.escape(ident)+r'\s*\)',a['call']),'actual independently parsed current runtime URL declaration and exact native import lexical binding')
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
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js','/equipment/03-08/witness.mjs')or path.startswith('/_astro/')and path.endswith('.js'),'exact current source JS resource class')
  if path=='/equipment/03-08/witness.mjs':need(init['type']=='script'and source_module_url_binding(sites[0]['sourceModule']),'actual native original witness current runtime import, never parser material')
  if any(path==q[k]for q in graph['islands']for k in ('component','renderer')):
   native_island_import(path,init,graph,T,ctx,origin);return
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')),'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);owner=init.get('url')if not frames else frames[0]['url'];txt=parent(owner,{'Document','Script'})
   ownerPath,_=observed_path(owner,origin)
   if ownerPath==ENTRY:native_island_import(path,init,graph,T,ctx,origin)
   else:
    need(any(z['path']==ownerPath and path in z['edges']for z in graph['files']),'actual same-document independently parsed source import edge')
    if path=='/equipment/03-08/witness.mjs':
     top=frames[0];site=sites[0];a=site['sourceModule']['load'];need(ownerPath==site['file']and (a['line'],a['column'])<=(top['lineNumber'],top['columnNumber'])<(a['endLine'],a['endColumn']),'actual immediate source original read-only witness module dynamic lexical import')
     script_location(top['url'],top['lineNumber'],top['columnNumber'],R,dist,origin,T,ctx,top['scriptId']);parsed=[x for x in T['scripts']if x['scriptId']==top['scriptId']];need(len(parsed)==1 and parsed[0]['hash']==site['sha256'] and parsed[0]['executionContextAuxData']==ctx['auxData'],'exact actual current emitted native witness-import owner script bytes/context')

 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/03-08/labcoter2.glb','/simulations/crystal-palace/working-models/03-08.glb.gz'}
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
def immediate_blob_vendor(stack,operation,origin):
 # These two anonymous wrapper coordinates are exact for this retained
 # current runtime.js (and the genuine companion native source stack).
 # Playwright init-script prepends one line. The immediate third frame
 # must be the current source vendor, never a lower frame found by scan.
 need(type(stack)is str and operation in ('createObjectURL','revokeObjectURL'),'actual native Blob call stack type')
 lines=stack.splitlines();column={'createObjectURL':271,'revokeObjectURL':642}[operation]
 need(len(lines)>=4 and lines[0]=='Error' and lines[1].strip()=='at stack (<anonymous>:6:195)'and lines[2].strip()==f'at URL.{operation} (<anonymous>:16:{column})','actual exact native current Blob observer wrapper stack')
 m=re.fullmatch(r'\s*at (?:[^()]* \()?('+re.escape(origin)+r'/_astro/GLTFLoader\.[A-Za-z0-9_-]+\.js):([0-9]+):([0-9]+)\)?\s*',lines[3])
 need(m is not None,'actual immediate current native GLTFLoader Blob source frame, no skipped foreign caller')
 return m[1],int(m[2])-1,int(m[3])-1
def stack_vendor(stack,operation,R,dist,origin,T,ctx):
 url,line,col=immediate_blob_vendor(stack,operation,origin)
 seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']]
 need(len(seen)==1 and seen[0]['executionContextAuxData']==ctx['auxData'],'actual parsed current default source vendor Blob module')
 path,call=script_location(url,line,col,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(seen[0]['hash']==SHA((dist/path.lstrip('/')).read_bytes())and path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native exact current vendor source Blob URL operation and script hash')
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
def native_module_proof(T,source,sites,graph,paths,origin,ctx):
 site=sites[0];c=site['labelPaint']['textureConstructor'];w=source['witness']
 need(c['kind']=='exact-production-pinned-three-canvas-texture'and all(v['labelPaint']['textureConstructor']==c and v['sourceModule']==site['sourceModule']for v in sites),'actual independently parsed current source plaque CanvasTexture import and original witness module')
 need(re.fullmatch(r'/_astro/three\.core\.[A-Za-z0-9_-]+\.js',c['path'])and c['referenceVendorSHA256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d'and c['canvasShape']=='bdb96a1c63287537ba662ed192db8f1812b620a8d1d9e463be40fcbcd80edcfe'and c['baseShape']=='23d46e89b20708b5c99d926a2331c2d81a8e335be95dd6de2aa499bac31ef71f','current exact pinned Three r182 constructor and base structural identity')
 need(site['sourceModule']['file']==w['url'] and site['sourceModule']['sha256']==w['sha256']and source_module_url_binding(site['sourceModule']),'actual independently pinned original source fixed geometric witness module runtime URL')
 files={z['path']:z for z in graph['files']};need(len(files)==len(graph['files']) and site['file']in files,'actual complete unique compiled source graph module roster')
 for v in (dict(path=c['path'],bytes=c['bytes'],sha256=c['sha256']),dict(path=w['url'],bytes=w['bytes'],sha256=w['sha256'])):
  path=v['path'];need(path in files and all(files[path][k]==v[k]for k in ('bytes','sha256'))and path in files[site['file']]['edges'] and paths.count(path)==1,'actual current compiled direct graph edge and native published exact dependency')
  parsed=[x for x in T['scripts']if x['url']==origin+path]
  need(len(parsed)==1 and parsed[0]['isModule']is True and parsed[0]['executionContextId']==ctx['id']and parsed[0]['executionContextAuxData']==ctx['auxData']and parsed[0]['hash']==v['sha256'],'actual current live native source module execution owner and exact emitted source hash')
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
  ce=fe[p['contextEventOrdinal']-1];se=fe[p['scriptEventOrdinal']-1];need(ce['kind']=='Runtime.executionContextCreated'and ce['params']['context']==x['context']==ctx and se['kind']=='Debugger.scriptParsed' and se['params']==x['script'] and se['params']['scriptId']==sid and se['params']['url']==origin+s['file'] and se['params']['isModule'] is True and se['params']['executionContextId']==ctx['id'] and p['executionContextId']==ctx['id'],'exact native active source compiled module grant')
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[];buffers={}
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  elif r['url']in buffers:
   need(r['type']=='Fetch','exact direct raw glTF embedded buffer Fetch')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native FileLoader buffer fetch')
   data=buffers[r['url']];path='source-embedded-buffer-'+SHA(data)
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  if path=='/equipment/03-08/witness.mjs':need(len(data)==source['witness']['bytes'] and SHA(data)==source['witness']['sha256'] and all(z['sourceModule']['file']==path and z['sourceModule']['sha256']==SHA(data) for z in sites),'exact independently pinned actual original witness module publication')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and both historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and paths.count('/equipment/03-08/witness.mjs')==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 native_module_proof(T,source,sites,graph,paths,origin,ctx)
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'all actual current source client-load Astro island scripts accounted')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(set(p)==set(POSE_KEYS) and all(num(p[k])for k in POSE_KEYS if k!='pressed')and 0<=p['cover']<=1 and 0<=p['stage']<=2*math.pi+1e-9 and all(-.58-1e-9<=p[k]<=.58+1e-9 for k in ('knob0','knob1','knob2')) and (p['pressed'] is None or p['pressed'] in ('power','alarm','process','emergency') or type(p['pressed'])is str and re.fullmatch(r'key-[0-3]-[0-3]',p['pressed'])),'bounded inert source documentary pose')
 if terminal:need(p['cover']in(0,1)and p['pressed'] is None and all(any(abs(p[k]-x)<=1e-9 for x in (-.58,0,.58))for k in ('knob0','knob1','knob2')),'exact terminal dry source pose')
 return p
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],terminal);d=source_pose(s['displayPose'],terminal)
 need(p['cover']in(0,1)and near(p['stage']/(math.pi/6),round(p['stage']/(math.pi/6)))and all(any(abs(p[k]-x)<=1e-9 for x in (-.58,0,.58))for k in ('knob0','knob1','knob2'))and (not s['moving']or p['pressed'] is None),'actual canonical source dry pose discrete, separate from native displayed intermediate')
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical'or s['view']in ('overview','front','side','rear'))and s['ownerMap']==456 and set(s['roots'])==set(ASSETS)and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current three source roots and active documentary model')
 need(type(s['moving'])is bool and s['moving']is(s['motion']is not None) and type(s['serial'])is int and type(s['generation'])is int and len(s['target'])==3 and all(num(v)for v in s['target']),'actual finite source pose/camera lifecycle')
 if terminal:need(not s['moving']and p==d,'actual terminal canonical and displayed dry source pose')
 elif s['moving']:
  m=s['motion'];need(m['generation']==s['generation'] and num(m['start'])and source_pose(m['old'])==p and source_pose(m['next'])and m['duration']in(520,1250),'actual source bounded current motion witness')
 else:need(p==d,'actual source idle displayed dry pose')
 parts=s['parts'];need(set(parts)=={'hood','stage','wafer','parking','knob0','knob1','knob2'}and len({x['uuid']for x in parts.values()})==7 and all(x['uuid'] and x['parent'] and x['name'] and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])and type(x['visible'])is bool for x in parts.values()),'actual retained seven exact source physical group identities')
 C=d['cover'];offset=[0,.335*3*C,0]if C<=1/3 else [.515*(3*C-1),.335,0]if C<=2/3 else [.515,.335*(3-3*C),0]
 exact(parts['hood']['position'],[offset[0],.9782+offset[1],.018],'actual same source bell jar staged dry lift/transfer/seat')
 need(parts['parking']['visible']is(C>0),'actual authored parking support visible only open dry cover')
 exact(parts['stage']['rotation'][1],d['stage'],'actual same-body dry specimen fixture rotation')
 for k in ('knob0','knob1','knob2'):exact(parts[k]['rotation'][2],d[k],'actual exact dry selector held pose')
 # Every actual source animation frame carries the native group world
 # matrix, not merely a textual dry pose. Root stays at fixed metric datum.
 B=E['states']['physical']['parts']
 def ry(a):
  c=math.cos(a);q=math.sin(a);return [c,0,-q,0,0,1,0,0,q,0,c,0,0,0,0,1]
 def rz(a):
  c=math.cos(a);q=math.sin(a);return [c,q,0,0,-q,c,0,0,0,0,1,0,0,0,0,1]
 def tr(v):return [1,0,0,0,0,1,0,0,0,0,1,0,*v,1]
 h=parts['hood']['position'];t=B['stage']['position']
 current={'hood':tr(h),'stage':mat4(B['stage']['matrix'],ry(d['stage'])),'wafer':mat4(mat4(mat4(tr(t),ry(d['stage'])),tr([-v for v in t])),B['wafer']['matrix']),'parking':B['parking']['matrix']}
 current.update({k:mat4(B[k]['matrix'],rz(d[k]))for k in ('knob0','knob1','knob2')})
 for k in current:
  a=parts[k];need(a['name']==B[k]['name'] and a['path']==B[k]['path']and (a['visible']is True if k!='parking'else a['visible']is(d['cover']>0)),'actual same source physical group and pose visibility')
  exact(a['matrix'],current[k],'actual exact source moving world transform '+k,2e-8)
  if k!='hood':exact(a['position'],B[k]['position'],'actual same source local group seat '+k)
 if p['pressed'] is None:need(s['relief'] is None,'no invented retained physical relief when source released')
 else:
  a=s['relief'];need(a and a['key']==p['pressed'] and a['uuid'] and a['path'] and num(a['baseZ']) and num(a['stroke']) and .001-1e-9<=a['stroke']<=.002+1e-9 and len(a['position'])==3,'actual same current native dry momentary key identity and source local stroke')
  ex=expected(s);r=next((v for v in ex['geometry'] if v['path']==a['path']),None);need(r is not None and r['name']==a['name'] and r['action']==a['key'],'actual current physical source relief mesh and action')
  exact(a['matrix'],r['matrix'],'actual original native physical relief displaced exact source world geometry',2e-8)
  if a['key'].startswith('key-'):
   i,j=map(int,a['key'].split('-')[1:]);X,Y,Z,stroke=-.131+i*.079-.0195+j*.013,.001,.016,.001
  else:X,Y,Z,stroke={'power':(-.193,.028,.018,.002),'alarm':(.193,.028,.018,.002),'process':(.193,-.04,.018,.002),'emergency':(-.193,-.036,.029,.002)}[a['key']]
  exact([a['baseZ'],a['stroke']],[Z,stroke],'actual exact authored native relief stroke and seated starting coordinate')
  exact(a['position'],[X,Y,Z-stroke],'actual exact source local inert key stroke')
 return p
@functools.lru_cache(maxsize=48)
def source_oracle(asset,poseJSON,view):return oracle(['--state'],dict(asset=asset,pose=json.loads(poseJSON),view=view))
def expected(s):return source_oracle(s['asset'],json.dumps(s['pose'],sort_keys=True,separators=(',',':')),s['view'])
def parts_exact(s,ex):
 # All five native group/mesh transforms bound to independently rebuilt
 # actual source constructor with current canonical dry pose.
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','rotation','position','matrix','visible'):exact(a[f],w[f],'native exact independently rebuilt physical '+k+' '+f)
def normalized_font(x):
 # Chromium Canvas CSSOM serializes numeric 700 as the keyword bold.
 # Only exact same normal pinned Twentieth Century face/size/fallback.
 m=re.fullmatch(r'''(700|bold) ([1-9][0-9]*)px (?:"Twentieth Century"|'Twentieth Century'|Twentieth Century), sans-serif''',x)
 need(m is not None,'actual exact pinned Twentieth Century normal bold Canvas font')
 return '700 '+m[2]+'px Twentieth Century, sans-serif'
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
# The four exact large source lines have native Chromium middle-baseline
# semantics that differ from Pillow middle placement. Prior genuine native
# source paint retained all four identical signed metrics and source extents;
# the prospective actual native alphabetic baseline is separately measured
# on the same context after the original unchanged source fillText, restoring
# the original baseline exactly. Do not expand this named correction.
LARGE_SOURCE_LINES={
 ('SCS',371):([512,230.5],962.56,569.54296875,[278.974609375,276.25732421875,137.734375,111.53125]),
 ('INSTRUMENT',180):([512,112],962.56,993.33984375,[486.669921875,492.44921875,65.703125,53.296875]),
 ('REFERENCE',180):([512,336],962.56,869.765625,[423.8828125,425.662109375,65.703125,53.296875]),
 ('MANUAL LINK BELOW',180):([512,560],962.56,1689.697265625,[839.8486328125,841.2900390625,65.703125,53.296875])}
@functools.lru_cache(maxsize=16)
def source_alpha_ref(text,size):
 f=ImageFont.truetype(FONT,size);advance=f.getlength(text);im=Image.new('L',(max(1024,math.ceil(advance)+100),size*3));x=im.width/2;y=size*2
 ImageDraw.Draw(im).text((x,y),text,font=f,fill=255,anchor='ms')
 b=im.point(lambda z:255 if z>=96 else 0).getbbox();need(b,'actual pinned alphabetic source font core')
 return advance,[b[0]-x,b[1]-y,b[2]-x,b[3]-y]
@functools.lru_cache(maxsize=1)
def pinned_canvas_font_extents():
 # Exact independent source face SFNT metrics. The pinned face does not
 # select USE_TYPO_METRICS; its hhea and Windows metrics agree. Historical
 # captures did not retain native fontBoundingBox metrics. Require this
 # actual selected face with at most one CSS pixel of native representation,
 # rather than pretending that old native bounds were measured.
 import struct
 b=pathlib.Path(FONT).read_bytes();tables={}
 for i in range(struct.unpack_from('>H',b,4)[0]):
  tag,_,off,n=struct.unpack_from('>4sIII',b,12+16*i);need(tag not in tables and off+n<=len(b),'exact pinned source font SFNT table custody');tables[tag]=b[off:off+n]
 units=struct.unpack_from('>H',tables[b'head'],18)[0];asc,desc,gap=struct.unpack_from('>hhh',tables[b'hhea'],4);selection=struct.unpack_from('>H',tables[b'OS/2'],62)[0];ta,td,tg,wa,wd=struct.unpack_from('>hhhHH',tables[b'OS/2'],68)
 need((units,asc,desc,gap,selection,ta,td,tg,wa,wd)==(2048,1753,-477,0,0x20,1413,-387,391,1753,477)and not(selection&0x80)and (asc,-desc)==(wa,wd),'exact pinned selected Twentieth Century Bold hhea/Windows extents, no typo metrics selection')
 return units,asc,-desc
def native_canvas_font_bounds(m,a,size,shift):
 units,asc,desc=pinned_canvas_font_extents()
 need(abs(a['alphabeticBaseline'])<=1/64 and abs(m['alphabeticBaseline']+shift)<=1/64,'actual signed current Canvas alphabetic baseline, middle anchor above alphabetic origin')
 need(all(abs(bound-size*n/units)<=1 for bound,n in zip(a['fontBounds'],(asc,desc))),'actual native alphabetic fontBounds have pinned selected face absolute extents')
 for q in (m,a):
  need(all(v>=0 for v in q['fontBounds']) and q['fontBounds'][0]>=max(0,q['inkMetrics'][2]) and q['fontBounds'][1]>=max(0,q['inkMetrics'][3]),'actual nonnegative native fontBounds contain their own signed native glyph ink')
 return True
def large_source_baseline(text,size,anchor,advance,inkMetrics,maxWidth,box,measure):
 want=LARGE_SOURCE_LINES[(text,size)]
 need(anchor==want[0]and maxWidth==want[1]and abs(advance-want[2])<=1e-9 and near(inkMetrics,want[3],1e-9),'exact retained named large source native middle signed metrics, source placement and advance')
 need(type(measure)is dict and set(measure)=={'middle','alphabetic','restored'}and measure['restored']is True,'actual original source native Canvas baseline restored after paired native measurement')
 m=measure['middle'];a=measure['alphabetic']
 for q in (m,a):need(type(q)is dict and set(q)=={'advance','inkMetrics','alphabeticBaseline','fontBounds'} and type(q['inkMetrics'])is list and len(q['inkMetrics'])==4 and type(q['fontBounds'])is list and len(q['fontBounds'])==2 and all(num(v)for v in [q['advance'],q['alphabeticBaseline'],*q['inkMetrics'],*q['fontBounds']]),'actual native middle/alphabetic typed finite source TextMetrics')
 need(abs(m['advance']-advance)<=1e-9 and abs(a['advance']-advance)<=1e-9 and near(m['inkMetrics'],inkMetrics,1e-9)and near(a['inkMetrics'][:2],m['inkMetrics'][:2],1e-9),'actual paired same source font/text/advance and horizontal signed native bearings')
 # Canvas middle vs alphabetic use the same glyph bounds with a native
 # baseline translation. All independent native metrics must agree.
 s1=a['inkMetrics'][2]-m['inkMetrics'][2];s2=m['inkMetrics'][3]-a['inkMetrics'][3];shift=(s1+s2)/2
 need(0<shift<size and abs(s1-s2)<=1/64 and abs(a['fontBounds'][0]-m['fontBounds'][0]-shift)<=1/64 and abs(m['fontBounds'][1]-a['fontBounds'][1]-shift)<=1/64,'actual native same source alphabetic/middle baseline shift from signed ink, font and baseline metrics')
 native_canvas_font_bounds(m,a,size,shift)
 # Exact source font independently anchored to alphabetic baseline.
 refadvance,rb=source_alpha_ref(text,size);need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual native pinned source full font advance')
 sc=min(1,maxWidth/refadvance);x,y=anchor
 expect=[x+rb[0]*sc,y+shift+rb[1],x+rb[2]*sc,y+shift+rb[3]]
 need(all(abs(v-z)<=2 for v,z in zip(box,expect)),'actual large native source core at independent pinned alphabetic glyph bearings')
 # Native TextMetrics includes conservative fractional glyph/sidebearing
 # padding; actual core must be within its original signed envelope, not
 # an arbitrarily tolerated displacement. Strong independent core anchor
 # above remains obligatory.
 l,r,asc,des=inkMetrics;q=min(1,maxWidth/advance)
 topMinimum=math.floor(y-asc)-1 if size==180 else y-asc-1
 need(box[0]>=x-l*q-1 and box[1]>=topMinimum and box[2]<=x+r*q+1 and box[3]<=y+des+1,'actual named native core contained by exact middle signed ink envelope and source 180px top paint quantization')
 return True

def line_shape(mask,text,size,anchor,advance,inkMetrics,maxWidth,measure=None):
 refadvance,ref,rb,advances=font_label_ref(text,size);need(abs(advance-refadvance)<=max(2,refadvance*.025),'actual pinned native source plaque full advance')
 b=mask.point(lambda v:255 if v>=96 else 0);box=b.getbbox();need(box,'actual source plaque line foreground');L,T,R,B=box
 scale=min(1,maxWidth/advance);refscale=min(1,maxWidth/refadvance);x,y=anchor;l,r,a,d=inkMetrics
 if (text,size) in LARGE_SOURCE_LINES and measure is not None:large_source_baseline(text,size,anchor,advance,inkMetrics,maxWidth,box,measure)
 else:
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
  need(o['baselineRestored']is True and type(o['middleMetrics'])is dict and type(o['alphabeticMetrics'])is dict,'actual source native paired measurement completed without changing source paint baseline')
  line_shape(line,txt,size,o['args'][:2],o['advance'],o['inkMetrics'],o['args'][2],dict(middle=o['middleMetrics'],alphabetic=o['alphabeticMetrics'],restored=o['baselineRestored']))
 return len(ops)
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex);waferPath=tuple(s['parts']['wafer']['path']);donors=[r for r in rows if tuple(r['path'][:-1])==waferPath];need(len(donors)==2 and {r['name']for r in donors}=={'Exact source WITNESS_RECT','Exact source P1_MARK'}and all(r['parentUUID']==s['parts']['wafer']['uuid'] for r in donors),'actual same exact source donor witness group and two native meshes')
  for r in donors:
   direct=next(v for v in E['states']['direct']['geometry']if v['name']==r['name'].removeprefix('Exact source '));need(all(r[k]==direct[k]for k in ('position','normal','uv','index')),'actual exact original donor witness typed geometry')
  need(len(g['labels'])==len(ex['labels'])==14 and len({r['name']for r in g['labels']})==14,'exact physical source native label roster')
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
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height'],c['pose']['stage']])
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
FLOW_ROWS=[('','H3','',None),('','P','',None),('','DIV','scs-tools',None),('scs-doc-views','DIV','scs-tools',None),('','DIV','scs-tools',None)]
COVER_REFLOWS=(('native-cover-open','light-open-chamber'),('native-cover-return','original-direct'),('dark-cover-open','dark-chamber'),('dark-cover-return','terminal-view'))
def flow_shape(flow,rect0,scroll,controls=None,zero=False):
 need(type(flow)is dict and set(flow)=={'scroll','section','rows','owner','canvas','controls'}and flow['scroll']==scroll and len(flow['rows'])==5,'actual exact current native source upstream flow and scroll roster')
 rows=flow['rows'];nodes=[flow['section'],*rows,flow['owner'],flow['canvas']]
 need(all(type(a)is dict and set(a)=={'id','tag','current','parentCurrent','rect','className','ariaLabel','text'}and a['current']is a['parentCurrent']is True and type(a['text'])is str for a in nodes),'actual exact current native source direct layout owner elements')
 need([(a['id'],a['tag'],a['className'],a['ariaLabel'])for a in rows]==FLOW_ROWS and flow['section']['tag']=='SECTION'and flow['section']['id']==''and flow['owner']['id']=='scs-doc-frame'and flow['owner']['className']=='scs-frame'and flow['owner']['tag']=='DIV'and flow['canvas']['id']==DOC and flow['canvas']['tag']=='CANVAS','actual exact source section/row/frame/canvas ownership roster')
 need(flow['canvas']['rect']==rect0 and (zero or flow['owner']['rect']==rect0)and all(rect(a['rect'])for a in [flow['section'],*rows,flow['owner']]),'actual exact source upstream owner and canvas rectangles')
 if controls is not None:need(flow['controls']==controls,'actual exact snapshot current source controls in native upstream flow')
 need(flow['controls']['cover']['text'] in rows[4]['text'] and rows[0]['text']=='01 · Physical instrument','actual exact native source flow cover and section captions')
 return True
def flow_page(a,flow):
 r=a['rect'];x,y=flow['scroll'];return (r['x']+x,r['y']+y,r['width'],r['height'])
def source_cover_reflow(q,frame,next_frame,before,successor_after,action,successor):
 c=q['camera'];s=q['source'];old=frame['flowBefore'];new=q['layout']['flow'];need(old==frame['flowAfter'],'actual source upstream rows unchanged during exact native renderer call')
 flow_shape(old,frame['rect'],frame['scroll']);flow_shape(new,c['rect'],c['scroll'],q['controls'])
 need((action,successor)in COVER_REFLOWS,'actual exact named source cover control publication and next source action')
 opened=action.endswith('open');index=4;prev=before['source']
 need(prev['asset']==s['asset']=='physical' and prev['pose']['cover']==(0 if opened else 1) and s['pose']==dict(prev['pose'],cover=1 if opened else 0) and s['view']=='chamber' and not s['moving']and frame['source']['pose']==s['pose'] and not frame['source']['moving'],'actual source final cover state only changed from exact prior dry pose')
 need(old['controls']['cover']['text']==('Lift and park dry bell jar'if opened else'Return dry bell jar')and new['controls']['cover']['text']==('Return dry bell jar'if opened else'Lift and park dry bell jar'),'actual source only named cover caption change after native motion render')
 need(old['scroll']==new['scroll'] and flow_page(old['section'],old)[:3]==flow_page(new['section'],new)[:3],'exact source section origin/width and unchanged actual native scroll')
 A=[*old['rows'],old['owner']];B=[*new['rows'],new['owner']]
 P=[flow_page(a,old)for a in A];Q=[flow_page(b,new)for b in B]
 need(all(p[0]==z[0]and p[2]==z[2]and (i==index or p[3]==z[3])for i,(p,z)in enumerate(zip(P,Q))) and P[0][:2]==Q[0][:2],'actual upstream source row widths and only exact named cover row height changes')
 need(all(a['text']==b['text']for i,(a,b)in enumerate(zip(old['rows'],new['rows']))if i!=index),'only exact changed source cover caption row')
 need(all(P[i+1][1]-P[i][1]-P[i][3]==Q[i+1][1]-Q[i][1]-Q[i][3]for i in range(5)),'actual source upstream inter-row gap and source frame adjacency exact')
 delta=Q[index][3]-P[index][3];need((delta<0 if opened else delta>0) and Q[-1][1]-P[-1][1]==delta and flow_page(new['canvas'],new)[1]-flow_page(old['canvas'],old)[1]==delta,'exact actual native cover row height accounts for all source canvas page translation')
 need(frame['source']['asset']==s['asset']and frame['source']['active']==s['active']and frame['source']['view']==s['view']and frame['source']['serial']==s['serial'] and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backingAfter']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],c['matrix'])and near(frame['projection'],c['projection']),'actual same rendered source pose, scene, camera, projection/backing during cover source reflow')
 l=q['layout']['label'];need(l['hidden'] is True and l['visible'] is False and l['dataset']=={'astroCidYmwt7deq':''} and not l['nodes'] and not l['members'],'actual source reflow holds old label hidden and no stale owner metadata')
 r=frame['rect'];need(s['lastFrame']==dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1]),'actual stale CSS translation only, source last completed native render lease retained')
 z=successor_after['source'];nc=successor_after['camera'];ns=next_frame['source'];target='direct'if successor=='original-direct'else'physical';view='overview'if successor in ('original-direct','terminal-view')else'chamber'
 need(frame['afterOrdinal']<q['ordinal']<next_frame['ordinal']<next_frame['afterOrdinal']<successor_after['ordinal'] and ns['asset']==z['asset']==target and ns['active']==z['active'] and ns['pose']==z['pose']==s['pose'] and ns['view']==z['view']==view and ns['serial']==z['serial']==s['serial']+(2 if target=='direct'else 1) and all(ns['roots'][k]['uuid']==s['roots'][k]['uuid']for k in ASSETS),'actual next genuine non-coordinate named view or asset source render before any stale native ray')
 need(next_frame['scene']==nc['scene']==c['scene']and next_frame['camera']==nc['camera']==c['camera']and next_frame['context']==nc['context']==c['context']and next_frame['backingAfter']==nc['backing']==c['backing'] and near(next_frame['cameraMatrix'],nc['matrix']) and near(next_frame['projection'],nc['projection']),'actual next named source render exact current source backing/camera')
 flow_shape(next_frame['flowBefore'],next_frame['rect'],next_frame['scroll']);need(flow_page(next_frame['flowBefore']['canvas'],next_frame['flowBefore'])==flow_page(new['canvas'],new),'actual next genuine source render uses exact reflowed page rectangle')
 return True
def native_reflow_roster(C,N,case):
 S={q['name']:q for q in C['snapshots']};A={a['name']:a for a in C['actions']};frames={f['ordinal']:f for f in N['frames']};allowed={}
 plan={n:(a,b)for a,b in COVER_REFLOWS for n in (a+':after',b+':before')}if case=='narrow_768'else{}
 for q in C['snapshots']:
  c=q['camera'];f=frames[c['renderOrdinal']];flow_shape(q['layout']['flow'],c['rect'],c['scroll'],q['controls'],q['name']=='zero:held')
  if c['rect']['height']==0:continue
  flow_shape(f['flowBefore'],f['rect'],f['scroll']);flow_shape(f['flowAfter'],f['rect'],f['scroll'])
  if c['rect']==f['rect'] or all(abs(c['rect'][k]+c['scroll'][j]-f['rect'][k]-f['scroll'][j])<=1e-8 for j,k in enumerate(('x','y'))):continue
  if q is C['snapshots'][0]:continue
  need(q['name']in plan,'unexpected actual current native source layout reflow')
  action,successor=plan[q['name']];a=A[action];b=A[successor]
  need((a['kind']=='ray' and a['action']=='cover' if action.startswith('native')else a['kind']=='button' and a['control']=='cover')and (b['kind']=='asset'and b['target']=='direct'if successor=='original-direct'else b['kind']=='view'and b['target']==('overview'if successor=='terminal-view'else'chamber')),'actual named source controls and non-coordinate successor action')
  before=S[a['before']];after=S[a['after']];sb=S[b['before']];sa=S[b['after']]
  need(before['ordinal']<f['ordinal']<after['ordinal']<=q['ordinal']<=sb['ordinal']<sa['ordinal'],'actual exact current source cover control publication in named action')
  next_frames=[r for r in N['frames']if q['ordinal']<r['ordinal']];need(next_frames,'actual next source redraw after upstream cover row proof');nf=next_frames[0]
  events=[r for r in N['events']if sb['ordinal']<r['ordinal']<nf['ordinal'] and r['stage']=='early'and r['trusted'] is r['targetCurrent'] is True and (r['type']=='change'and r['id']=='scs-doc-asset'if b['kind']=='asset'else r['type']=='click'and r['view']==b['target'])]
  need(len(events)==1 and not any(q['ordinal']<r['ordinal']<nf['ordinal']for r in N['arms']+N['hits'])and not any(q['ordinal']<S[i['before']]['ordinal']<nf['ordinal']for i in C['images']),'actual next non-coordinate source input before fresh render; no stale source ray/image')
  source_cover_reflow(q,f,nf,before,sa,action,successor);allowed[q['name']]=True
 if allowed:need(set(allowed)==set(plan),'complete actual exact eight source cover reflow snapshots')
 return allowed

def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.00003 and c['far']==30 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
 if allow_zero:
  need(c['rect']['height']==0,'actual zero source viewport');return
 need(rect(c['rect']) and c['backing']==[math.floor(c['rect'][k])for k in ('width','height')]and min(c['backing'])>0,'exact CSS and floor source backing domain')
 exact(c['matrix'],frame['cameraMatrix'],'actual current camera vs latest actual source render');exact(c['projection'],frame['projection'],'actual projection vs latest actual source render')
 need(c['backing']==frame['backingAfter']and [c['rect'][k]for k in ('width','height')]==[frame['rect'][k]for k in ('width','height')],'same source actual render/backing geometry')
 if c['rect']!=frame['rect']:
  translation=all(abs(c['rect'][k]+c['scroll'][j]-frame['rect'][k]-frame['scroll'][j])<=1e-8 for j,k in enumerate(('x','y')))
  need(translation or reflow is True or initial and c['rect']['x']==frame['rect']['x']and c['scroll']==frame['scroll'],'only exact native document scroll translation, source-owned cover control reflow or initial pre-font layout settling')
 if not c['nativeLost']:
  need(frame['source']['active']==s['active']and frame['source']['pose']==s['pose']and frame['source']['displayPose']==s['displayPose'],'latest actual native rendered source canonical and displayed pose')
def source_label_css_position(style,box,owner,values):
 # Source writes finite unrounded px strings. Blink CSSOM serializes to
 # six significant decimal digits; its physical layout remains 1/64px
 # floored from the original internal source value. Both independently
 # checked, not a blanket placement tolerance.
 need(all(num(v)and v>=2 for v in values),'actual source finite clamped label coordinates')
 for i,k in enumerate(('left','top')):
  v=values[i];q=format(round(v,9),'.6g')+'px';need(style[k]==q,'actual source exact native CSSOM label placement serialization')
  axis=('x','y')[i];need(abs((box[axis]-owner[axis])-math.floor(v*64+1e-8)/64)<=1e-8,'actual source exact native physical label layout 1/64px coordinate')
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
def source_label_cascade(styles):
 # Exact current standard production source shared Layout important rule
 # intentionally wins over the ordinary component's 1.2 declaration.
 # Require both independent source-owned compiled selectors, not a broad
 # native computed line-height tolerance or a route source CSS edit.
 common='body,body *{line-height:1.25!important;letter-spacing:-.025em!important}'
 need(type(styles)is list and styles and all(type(v)is str for v in styles),'actual admitted current source stylesheet roster')
 need(sum(v.count(common)for v in styles)==1,'exact current source shared line-height and letter-spacing important rule')
 route=[]
 for s in styles:route+=re.findall(r'#scs-doc-label\[data-astro-cid-[a-z0-9]+\]\{([^{}]+)\}',s)
 need(len(route)==1 and re.search(r'(?:^|;)font-size:\.88rem(?:;|$)',route[0]) and re.search(r'(?:^|;)line-height:1\.2(?:;|$)',route[0]) and 'line-height:1.2!important'not in route[0],'exact source route native label ordinary line-height before shared important cascade')
 return True
COMPILED_LABEL_SCOPE='<div id="scs-doc-frame" class="scs-frame" data-astro-cid-ymwt7deq><canvas id="scs-doc-canvas" data-bts-preserve-backdrop="true" aria-label="Interactive documentary Labcoter 2 cabinet and dry chamber" data-astro-cid-ymwt7deq></canvas><span id="scs-doc-label" hidden data-astro-cid-ymwt7deq></span></div>'
def compiled_label_scope(html):
 need(type(html)is str and html.count(COMPILED_LABEL_SCOPE)==1 and all(len(re.findall(r'\bid=["\']'+id+r'["\']',html))==1 for id in ('scs-doc-frame','scs-doc-canvas','scs-doc-label')),'exact independently published source frame/canvas/label declaration scoped marker and source ownership')
 return True
def current_label_cascade(T,dist):
 docs=[k for k,r in T['requests'].items()if r['type']=='Document'];need(len(docs)==1,'exact current native source document for generated label marker')
 b=T['serverBodies'][docs[0]];need(b['path']==ROOT+'index.html','exact current native source document root body');f=dist/b['path'].lstrip('/');data=f.read_bytes();need(len(data)==b['bytes']and SHA(data)==b['sha256'],'exact independent source document marker bytes');compiled_label_scope(data.decode('utf8'))
 styles=[]
 for k,r in T['requests'].items():
  if r['type']!='Stylesheet':continue
  b=T['serverBodies'][k];path=b['path'];f=dist/path.lstrip('/');need(f.is_file()and path.endswith('.css'),'actual admitted native current CSS source file')
  data=f.read_bytes();need(len(data)==b['bytes']and SHA(data)==b['sha256'],'actual independent exact native current CSS publication');styles.append(data.decode('utf8'))
 return source_label_cascade(styles)
def label_line_geometry(l,owner,lineHeightFactor=1.2):
 # Pinned Twentieth Century face hhea 1753/-477, unitsPerEm 2048;
 # Blink native Range height rounds individual ascent/descent to device
 # pixel font metrics. Source CSS line-height 1.2 and exact source box
 # padding determine every physical line box. Retain only the two
 # neighboring integer half-leading baseline placements, not arbitrary
 # line translation; source layout-unit quantization is independently
 # anchored to the actual measured outer rectangle.
 st=l['style'];b=l['rect'];lines=l['lines'];need(lines,'actual complete source label native text lines')
 size=float(st['fontSize'][:-2]);lh=float(st['lineHeight'][:-2]);root=float(st['rootFontSize'][:-2]);need(abs(lh-lineHeightFactor*size)<.002,'exact current source CSS label line height')
 floor64=lambda x:math.floor(x*64+1e-8)/64
 pTop=floor64(root*.25);pLeft=floor64(root*.4);stride=floor64(lh);rh=math.floor(size*1753/2048+.5)+math.floor(size*477/2048+.5);lead=(stride-rh)/2
 need(abs(b['height']-(2+2*pTop+len(lines)*stride))<=1/64,'actual native source measured border/padding and exact line stack size')
 need(b['width']<=owner['width']*.8+1/64,'actual exact source label max width within owner')
 x=b['x']+1+pLeft;right=b['right']-1-pLeft;y0=b['y']+1+pTop
 starts={y0+math.floor(lead),y0+math.ceil(lead)}
 need(any(abs(lines[0]['y']-v)<=1/64 for v in starts),'actual native source first line vertically anchored to exact source padding and font leading')
 for j,r in enumerate(lines):
  need(rect(r) and abs(r['x']-x)<=1e-8 and r['right']<=right+1/64 and r['height']==rh and abs(r['y']-(lines[0]['y']+j*stride))<=1/64,'actual source left-aligned text Range line at exact current native source box and line position')
  members=[m['rect']for m in l['members']if not m['char'].isspace()and abs(m['rect']['y']-r['y'])<.04]
  need(members and abs(min(v['x']for v in members)-r['x'])<=1e-8 and all(v['right']<=r['right']+1/64 for v in members),'actual native source member start anchored to exact source left aligned line')
 return True
def label_check(x,E,N,sites,origin):
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='scs-doc-label'and l['parent']=='scs-doc-frame'and l['current']is True,'exact current native source floating label owner')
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
 source_label_css_position(l['style'],b,o['rect'],expectedXY)
 st=l['style'];label_style_source(st,m,x['theme']);label_line_geometry(l,o['rect'],1.25)
 need(type(st['letterSpacing'])is str and st['letterSpacing'].endswith('px') and abs(float(st['letterSpacing'][:-2])+.025*float(st['fontSize'][:-2]))<.0001,'actual exact native shared important source label letter spacing')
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
WITNESS_TEXTS=('The original fixed-coordinate witness comparison is available after the shell is parked.','Exact original fixed tags: TOP-EXPOSED 2.500 µm · SIDE-EXPOSED 2.500 µm · P1 0.000 µm · PASS (synthetic geometry only).')
def snapshot_check(q,E,N,sites,origin,viewport,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics'];need(q['theme'] in ('light','dark') and not q['hidden']and q['writes']==0 and q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin'],'actual current standalone source document and no product writes')
 need(l['viewport']==list(viewport)and l['scroll'][0]==0 and 0<l['root']['client'][0]<=viewport[0]and l['root']['scroll'][0]<=l['root']['client'][0]and l['body']['scroll'][0]<=l['body']['client'][0],'actual current source no horizontal document overflow')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'scs-review'in a['className'].split()and o['id']=='scs-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='scs-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'cover':True,'stage':p['cover']==1,'inspect':p['cover']==1}
 for k in valid:
  b=buttons[k];need(b['id']=='scs-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual native current source dry control state '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or s['asset']!='physical'and v['view']not in ('overview','front','side','rear')or s['asset']=='physical'and v['view']in ('fixture','coupon','parking')and p['cover']!=1)for v in vv),'actual exact source native view controls')
 need(buttons['cover']['text']==('Return dry bell jar'if p['cover']==1 else'Lift and park dry bell jar')and buttons['stage']['text']=='Rotate dry fixture'and buttons['inspect']['text']=='Read original witness tags','actual exact native source dry captions')
 need(WITNESS_TEXTS[1]==E['source']['witness']['text'] and buttons['witness'] in WITNESS_TEXTS,'actual source original fixed geometric witness only')
 if unavailable:
  need(not l['label']['visible']and buttons['status']==('Native graphics lost. Dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable current source clears floating label and holds truthful status')
 else:
  title=dict(ASSET_TEXT)[s['asset']];want=title+' · '+('Dry bell jar '+('parked on illustrative cradle'if p['cover']==1 else'seated')+'; no deposition or machine operation.'if s['asset']=='physical'else'Source geometry shown unchanged.')
  need(buttons['status']==want,'actual current source caption no actual machine operation');label_check(q,E,N,sites,origin)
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
 if k=='cover':z['cover']=1-p['cover']
 elif k=='stage':need(p['cover']==1,'actual open dry cover before fixture turn');z['stage']=(0 if p['stage']>=2*math.pi-1e-9 else p['stage'])+math.pi/6
 elif k in ('knob0','knob1','knob2'):z[k]=-.58 if p[k]>=.58 else p[k]+.58
 else:need(False,'unexpected dry physical action')
 return z
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]
def stage_progress_receipt(a,z,N):
 rows=[]
 for f in interval(N,a,z,'frames'):
  need(f['afterOrdinal']<z['ordinal'],'actual source stage observation only completed native renderer rows')
  s=f['source'];rows.append(dict(ordinal=f['ordinal'],afterOrdinal=f['afterOrdinal'],time=f['time'],afterTime=f['afterTime'],moving=s['moving'],stage=s['displayPose']['stage'],committed=s['pose']['stage'],motion=s['motion']))
 return dict(before=a['ordinal'],after=z['ordinal'],rows=rows)
def stage_interior(a,z,N):
 old=a['source']['pose']['stage'];new=z['source']['pose']['stage']
 return any(f['source']['moving'] and min(old,new)+1e-9<f['source']['displayPose']['stage']<max(old,new)-1e-9 for f in interval(N,a,z,'frames'))
def stage_missed(a,z,N):
 # Only the original named desktop stage action can owe a retry. It
 # retains the genuine source motion lease, exact old-state draws and
 # missed native deadline followed immediately by the real final draw.
 p=a['source']['pose'];q=transition(p,'stage');exact(z['source']['pose'],q,'actual original stage endpoint')
 need(a['name']=='native-stage:before' and a['layout']['viewport']==[1440,1000] and p['stage']==0 and q['stage']==math.pi/6,'exact original desktop stage gesture eligible for one retry only')
 fs=interval(N,a,z,'frames');moving=[f for f in fs if f['source']['moving']];need(moving and not stage_interior(a,z,N) and fs[-1]['source']['moving'] is False and fs[-1]['source']['displayPose']==q,'actual original stage has endpoint but no intermediate, requires retry')
 m=moving[0]['source']['motion'];deadline=m['start']+m['duration'];j=fs.index(moving[0]);need(m['duration']==520 and near(m['old'],p)and near(m['next'],q)and fs[j:-1]==moving and deadline<fs[-1]['time'],'exact completed native missed-stage deadline and next final source render')
 for f in moving:
  s=f['source'];need(s['motion']==m and m['generation']==s['generation']and m['start']<=f['time']<=f['afterTime']<deadline and s['displayPose']==p,'actual original stage source lease and old pose-only frame, not invented motion')
 return True
def stage_retry_plan(case,A,S,N):
 acts=[a for a in A if a['kind']=='ray'and a['action']=='stage'];need(len(acts) in (1,2)and acts[0]['name']=='native-stage'and (len(acts)==1 or case=='desktop'and acts[1]['name']=='native-stage-retry'),'exact bounded native stage gesture roster')
 for a in acts:
  x,z=S[a['before']],S[a['after']];need(a['stageObservation']==stage_progress_receipt(x,z,N),'actual source native stage observation matches complete immutable renderer ledger')
  need(a['target']=='fixture'and a['mesh']=='Illustrated rotating support plate'and x['source']['asset']==z['source']['asset']=='physical'and x['source']['view']==z['source']['view']=='fixture'and x['source']['active']==z['source']['active'],'exact same current native physical source stage action')
 x,z=S[acts[0]['before']],S[acts[0]['after']]
 if len(acts)==1:need(stage_interior(x,z,N),'actual primary native fixture stage intermediate required without retry');return False
 b,c=S[acts[1]['before']],S[acts[1]['after']]
 need(not stage_interior(x,z,N)and stage_missed(x,z,N)and z['ordinal']<b['ordinal'] and b['source']['pose']==z['source']['pose'] and b['source']['roots']==z['source']['roots']and b['source']['active']==z['source']['active'] and c['source']['pose']==transition(b['source']['pose'],'stage'),'exact one optional same-object native stage repeat only after known primary scheduling miss')
 need(stage_interior(b,c,N),'actual repeat must genuinely render interior source motion')
 motion_check('stage',b,c,N)
 return True
def motion_check(k,a,z,N,allow_missed=False):
 if allow_missed:
  need(k=='stage' and stage_missed(a,z,N),'actual original missed stage cannot stand alone')
  return
 p=a['source']['pose'];q=transition(p,k);exact(z['source']['pose'],q,'actual exact source canonical dry motion transition')
 fs=interval(N,a,z,'frames');moving=[f for f in fs if f['source']['moving']]
 need(fs and fs[-1]['source']['moving'] is False and near(fs[-1]['source']['displayPose'],q),'actual native source rendered final dry motion')
 short=False
 if len(moving)==1 and k=='stage' and a['name']in ('native-stage:before','native-stage-retry:before') and a['layout']['viewport']==[1440,1000]:
  f=moving[0];m=f['source']['motion'];deadline=m['start']+m['duration'];j=fs.index(f)
  short=m['duration']==520 and m['start']<=f['time']<=f['afterTime']<deadline<fs[-1]['time'] and j+1==len(fs)-1 and f['source']['displayPose']['stage'] not in (p['stage'],q['stage'])
 need(len(moving)>=2 or short,'actual genuine native source intermediate motion, one desktop stage frame only with retained missed deadline and next final draw')
 last=None
 for f in moving:
  s=f['source'];m=s['motion'];need(m and near(m['old'],p)and near(m['next'],q)and m['generation']==s['generation']and m['duration']==(1250 if k=='cover'else 520)and m['start']<=f['time'],'actual source motion lexical old/next generation')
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
def ray_check(a,x,z,G,N,E,sites,origin,used,allow_missed=False):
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
 if a['action'] in ('cover','stage','knob0','knob1','knob2'):motion_check(a['action'],x,z,N,allow_missed)
 elif a['action']=='inspect':need(x['source']['pose']==z['source']['pose']and x['controls']['witness']==WITNESS_TEXTS[0]and z['controls']['witness']==WITNESS_TEXTS[1]and x['source']['pose']['cover']==1,'actual exact source fixed geometric read-only witness')
 elif a['action'] is not None:
  fs=interval(N,x,z,'frames');p=x['source']['pose'];need(p==z['source']['pose']and any(f['source']['pose']==dict(p,pressed=a['action']) and f['source']['displayPose']==dict(p,pressed=a['action'])and f['source']['relief']['uuid']==v['uuid']and f['source']['relief']['path']==v['path'] for f in fs)and fs[-1]['source']['pose']==p,'actual native momentary inert physical relief and automatic exact return')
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
 relevant=[e for e in rows if e['id']=='scs-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='scs-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and all(r['source'][k]==src[k]for k in ('asset','active','roots','pose','view','serial','generation','selected','anchor')),'actual early change retains old source, synchronous native change bubble and key release own new source')
  need(r['documentToken']==x['documentToken']==z['documentToken']and r['timeOrigin']==x['timeOrigin']==z['timeOrigin']and r['url']==x['url']==z['url']and r['writes']==x['writes']==z['writes']==0 and x['ordinal']<r['ordinal']<z['ordinal']and x['time']<=r['time']<=z['time'],'actual same current source native SELECT document and action clock')
  if i:
   q=relevant[i-1];need(q['ordinal']<r['ordinal']and q['time']<=r['time']and (r['token']==q['token'] if i%2 else r['token']!=q['token']),'actual distinct ordered native source SELECT event tokens')
 asset_frame_check(x,z,relevant,frames)
 return [r['ordinal']for r in relevant]
def action_check(a,x,z,G,N,E,sites,origin,used,allow_missed=False):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used,allow_missed)
 elif k=='button':
  single_click(rows,'scs-doc-'+a['control'])
  if a['control']=='inspect':need(x['source']['pose']==z['source']['pose'] and x['source']['pose']['cover']==1 and z['controls']['witness']==WITNESS_TEXTS[1],'actual exact trusted fixed-coordinate source read-only witness')
  else:motion_check(a['control'],x,z,N)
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
def material_color(pixel,row,matte):
 if distance(pixel,matte)<9:return False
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
# Exact opaque source rows with genuine prior native bridge false REDs.
# Only bridge pixel color compatibility changes; the independent stable
# lattice, same-path continuous and transverse ray roster, matte gap,
# 85% color and cross occupancy requirements retain their original bounds.
BRIDGE_DECK=dict(name='paint',color='d6cfba',side=0,metalness=.13,roughness=.62,transparent=False,opacity=1,depthWrite=True,map=None)
BRIDGE_STEEL=dict(name='steel',color='aeb3aa',side=0,metalness=.85,roughness=.28,transparent=False,opacity=1,depthWrite=True,map=None)
BRIDGE_TITLE=dict(name='',color='ffffff',side=0,metalness=None,roughness=None,transparent=False,opacity=1,depthWrite=True,map=dict(width=1024,height=672,flipY=True))
BRIDGE_VIEWPORTS={(1440,1000):'desktop',(320,844):'narrow_320',(390,844):'narrow_390',(768,844):'narrow_768'}
BRIDGE_FIXTURE_PALETTES={"narrow_320":[[228,222,208],[229,224,210],[230,225,212],[230,226,214],[224,217,202],[227,221,206],[229,224,212]],"narrow_390":[[224,218,202],[225,219,203],[226,220,204],[226,220,205],[227,221,206],[228,222,208],[228,223,210],[229,224,211],[230,225,213],[230,226,214],[225,219,204],[227,221,207],[229,224,212],[230,225,212]],"narrow_768":[[224,218,202],[225,219,203],[225,219,204],[226,220,205],[227,221,206],[227,221,207],[228,222,208],[228,223,209],[229,224,210],[229,224,211],[230,225,213],[230,226,214],[230,226,213],[224,218,203],[226,221,206],[227,222,207],[229,223,210],[230,225,212],[231,226,214]],"desktop":[[224,218,202],[224,218,203],[225,219,203],[225,219,204],[226,220,204],[226,220,205],[226,221,206],[227,221,206],[227,221,207],[227,222,207],[228,222,208],[228,223,209],[229,223,210],[229,224,211],[230,225,212],[230,225,213],[230,226,214],[231,226,214],[229,224,210],[226,220,206],[225,220,204],[229,225,212],[230,226,213]]}
def source_bridge_kind(row,name,case):
 if row['path']==[0,12] and row['name']=='Top work deck' and row['material']==[BRIDGE_DECK]:
  if name=='light-physical-controls' and case in ('desktop','narrow_320'):return 'pair'
  if name=='light-physical-fixture' and case in BRIDGE_FIXTURE_PALETTES:return 'fixture'
 if row['path']==[0,26] and row['name']=='Generic linked reference title' and row['material']==[BRIDGE_TITLE] and name=='light-physical-chamber' and case=='narrow_320':return 'pair'
 if row['path']==[2,0] and row['name']=='True steel chamber shell with open sight aperture' and row['material']==[BRIDGE_STEEL] and name in ('dark-physical-controls','dark-physical-chamber') and case in BRIDGE_FIXTURE_PALETTES:return 'pair'
 if row['path']==[3,14] and row['name']=='Source witness rectangular dry fixture seat' and row['material']==[BRIDGE_STEEL] and name=='light-physical-coupon' and case=='desktop':return 'coupon'
 return None
def exact_bridge_palette(pixel,row,name,case,matte):
 if matte!=matte_rgb('light') or distance(pixel,matte)<=3:return False
 k=source_bridge_kind(row,name,case)
 if k=='fixture':return list(pixel) in BRIDGE_FIXTURE_PALETTES[case]
 if k=='coupon':return pixel==(52,49,38)
 return False
def label_free_pixel(pt,label):
 # Exact pixel cell with one complete spare CSS pixel outside the native
 # label's measured border box. Source style has no shadow or transform.
 if not label or not label['visible']:return True
 x,y=pt;r=label['rect']
 return x+2<=r['x'] or x>=r['right']+1 or y+2<=r['y'] or y>=r['bottom']+1
def bridge_pair_sample(pixel,other,row,otherRow,hit,pt,label,otherLabel,matte,otherMatte):
 return (otherRow==row and hit is not None and hit['path']==row['path'] and label_free_pixel(pt,label) and label_free_pixel(pt,otherLabel) and pixel==other and distance(pixel,matte)>3 and material_color(other,row,otherMatte))
def bridge_pair_prepare(name,x,g,clip,root,viewport,images,S,G):
 if name not in ('light-physical-controls','light-physical-chamber','dark-physical-controls','dark-physical-chamber'):return None
 theme=x['theme'];alt=('dark'if theme=='light'else'light')+name[len(theme):]
 i=images[alt];y,z=S[i['before']],S[i['after']];h=G[i['geometry']]
 need(y['theme']!=theme and y['source']['asset']==x['source']['asset']=='physical' and y['source']['view']==x['source']['view'] and y['documentToken']==x['documentToken'] and y['url']==x['url'] and y['timeOrigin']==x['timeOrigin'],'exact paired opposite-theme current native source identity')
 # Pose/parts differ only by the already independently checked named
 # dry actions; each eligible opaque row must be byte-equivalent and
 # the paired independent ray must still hit that exact row.
 fixed=set(x['camera'])-{'parts','pose','displayPose','selected','anchor','serial','renderOrdinal'}
 need(set(y['camera'])==set(x['camera'])and all(y['camera'][k]==x['camera'][k]for k in fixed),'exact paired native same camera/projection/source scene/viewport and backing')
 need(i['clip']==clip and y['ordinal']<h['ordinal']<h['afterOrdinal']<z['ordinal']and y['camera']==z['camera']==h['camera']and y['source']==z['source']==h['source']and y['layout']['label']==z['layout']['label']and y['graphics']==z['graphics'],'exact paired current static source native screenshot bracket')
 need(i['full']==alt+'-viewport.png'and i['model']==alt+'-model.png','exact opposite native source screenshot name')
 b=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes()
 need(len(b)==i['fullBytes']and SHA(b)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'exact genuine paired native PNG custody')
 with Image.open(io.BytesIO(b))as v,Image.open(io.BytesIO(m))as q:
  im=v.convert('RGB');model=q.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==model.tobytes()and model.size==(clip[2]-clip[0],clip[3]-clip[1]),'exact paired native viewport/source canvas crop')
 return dict(x=y,rows={tuple(q['path']):q for q in h['meshes']},im=im)
def source_bridge_proof(im,stable,source,c,r,label,matte,context=None):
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
 pairGood=set();paletteGood=set();pairRays={};pair=None
 if context:
  name=context['name'];case=context['case'];pair=context.get('pair')
  if pair:
   wanted={}
   for row,path,ids,side in candidates:
    if source_bridge_kind(row,name,case)!='pair' or pair['rows'].get(tuple(row['path']))!=row:continue
    if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
    for pt,i in [*zip(path,ids),*side]:
     if not(rays[i]['hit']and rays[i]['hit']['path']==row['path'])or material_color(im.getpixel(pt),row,matte):continue
     if label_free_pixel(pt,context['label']) and label_free_pixel(pt,pair['x']['layout']['label']):wanted[i]=req[i]
   if wanted:
    q=pair['x'];cc=q['camera'];rr=cc['rect'];ps=q['source'];pr=oracle(['--rays'],dict(asset=ps['asset'],pose=ps['pose'],view=ps['view'],camera=cc,width=rr['width'],height=rr['height'],points=list(wanted.values())))
    need(len(pr)==len(wanted),'exact paired reciprocal native source bridge ray roster')
    pairRays=dict(zip(wanted,pr))
 def compatible(pt,i,row):
  v=im.getpixel(pt)
  if material_color(v,row,matte):return True
  if not context:return False
  if exact_bridge_palette(v,row,context['name'],context['case'],matte):
   paletteGood.add(pt);return True
  if pair and i in pairRays and source_bridge_kind(row,context['name'],context['case'])=='pair' and bridge_pair_sample(v,pair['im'].getpixel(pt),row,pair['rows'].get(tuple(row['path'])),pairRays[i]['hit'],pt,context['label'],pair['x']['layout']['label'],matte,matte_rgb(pair['x']['theme'])):
   pairGood.add(pt);return True
  return False
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 for p in colors]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(compatible(pt,i,row)for pt,i in zip(path,ids))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  crossRows=[(pt,i)for pt,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];cross=[im.getpixel(pt)for pt,i in crossRows];crossPixels+=len(cross)
  if cross:need(sum(compatible(pt,i,row)for pt,i in crossRows)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 for p in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels,len(pairGood),len(paletteGood)
def raster_proof(im,clip,x,g,context=None):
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
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=2,'reciprocal independent source opaque geometry distributed native contiguous foreground')
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>=9 for p in area.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross,paired,palette=source_bridge_proof(im,stable,s,c,r,L,matte,context)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,sourcePairedBridgePixels=paired,sourcePaletteBridgePixels=palette,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];bg,col=label_panel_pixels(im,l,x['theme']);size=float(st['fontSize'].removesuffix('px'));n=0
 for m in l['members']:
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  ink_support(im,box,m['char'],'twentieth',size,col,bg);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-chamber light-physical-coupon light-physical-fixture light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-chamber'.split()
def image_check(i,x,z,g,root,viewport,allImages=None,S=None,G=None,stage_retry=False):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  context=None
  if allImages is not None:
   case=BRIDGE_VIEWPORTS[tuple(viewport)];pair=bridge_pair_prepare(i['name'],x,g,clip,root,viewport,allImages,S,G)
   context=dict(name=i['name'],case=case,label=x['layout']['label'],pair=pair)
  counts=raster_proof(im,clip,x,g,context);counts['glyphs']=label_raster(im,x)
 need(x['source']['asset']==('direct'if i['name']=='light-original-direct'else'history'if i['name']=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 expectedView={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-chamber':'chamber','light-physical-coupon':'coupon','light-physical-fixture':'fixture','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-chamber':'chamber'};need(x['source']['view']==expectedView[i['name']],'actual exact named screenshot current source view')
 p=x['source']['pose'];opened=i['name'] in ('light-physical-chamber','light-physical-coupon','light-physical-fixture','dark-physical-chamber');turned=i['name'] not in ('light-physical-overview','light-physical-controls','light-physical-chamber');knob=i['name'] not in ('light-physical-overview','light-physical-controls')
 stage=(math.pi/3 if stage_retry and i['name'] in ('light-original-direct','light-original-history','dark-physical-overview','dark-physical-controls','dark-physical-chamber')else math.pi/6)if turned else 0
 need(p==dict(ZERO,cover=int(opened),stage=stage,knob0=.58 if knob else 0),'actual image exact named source dry pose, only actual bounded optional stage repeat changes later source pose')
 if i['name'] in ('light-physical-controls','dark-physical-controls','light-physical-coupon'):need(counts['glyphs']>0,'actual source selected component label visible in native screenshot')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin);src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
PRIOR_RUN=53140153031;PRIOR_HEAD='91116b37903e7948c0beb0377b19bc7e5a91da83';PRIOR_BRANCH='equipment/qa-03-08-parylene-physical-first-697d58'
PRIOR_SOURCE='697d58e4da9030cef8f9a3f0042aaf22d75f2ec5';PRIOR_SOURCE_TREE='c959151cfb526ea0f70610be78a08a81e86363f1';PRIOR_TREE='71f6a379b65eac348c39174da88bde2d6fb4f1de'
PRIOR_MARK=dict(run=PRIOR_RUN,head=PRIOR_HEAD,branch=PRIOR_BRANCH,source=PRIOR_SOURCE,sourceTree=PRIOR_SOURCE_TREE,qaTree=PRIOR_TREE,conclusion='failure',jobs=5,prebrowser=True,nativeEvidence=False,failedStep=8,reason='standard production client build failed before browser')
PRIOR_EXPECTED=json.loads("{\"jobs\":[{\"id\":164555846706,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53140153031,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164555846761,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53140153031,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164555846461,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53140153031,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164555846671,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53140153031,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":164556461038,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53140153031,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18402151131,\"name\":\"parylene-physical-desktop\",\"size_in_bytes\":142093,\"digest\":\"sha256:dff13d5fe2f227b38b8501babbb6c5852c2ce13cdb57c0a25bf2899ce3295cc5\",\"expired\":false,\"workflow_run\":{\"id\":53140153031,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-first-697d58\",\"head_sha\":\"91116b37903e7948c0beb0377b19bc7e5a91da83\"}},{\"id\":18401672700,\"name\":\"parylene-physical-narrow_320\",\"size_in_bytes\":142034,\"digest\":\"sha256:7888485a80dc79c8eaa6f72b4e25866a9b78e2dc87163dd3127774869371088a\",\"expired\":false,\"workflow_run\":{\"id\":53140153031,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-first-697d58\",\"head_sha\":\"91116b37903e7948c0beb0377b19bc7e5a91da83\"}},{\"id\":18401427837,\"name\":\"parylene-physical-narrow_390\",\"size_in_bytes\":142023,\"digest\":\"sha256:71f2cb49ad183054812de65bbde42b796f9d6b61c9a85e3946d85093691f6915\",\"expired\":false,\"workflow_run\":{\"id\":53140153031,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-first-697d58\",\"head_sha\":\"91116b37903e7948c0beb0377b19bc7e5a91da83\"}},{\"id\":18401966859,\"name\":\"parylene-physical-narrow_768\",\"size_in_bytes\":142032,\"digest\":\"sha256:4227575e0ebd0da0aaefecadb4cf6d3199da2e9dfa529158fc7d106c72fa45b8\",\"expired\":false,\"workflow_run\":{\"id\":53140153031,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-first-697d58\",\"head_sha\":\"91116b37903e7948c0beb0377b19bc7e5a91da83\"}},{\"id\":18402415640,\"name\":\"parylene-physical-strict-union\",\"size_in_bytes\":140391,\"digest\":\"sha256:fbb5c6baafffd3501a5ca845bce1fcc21a943fcfe0367f42359ce135fd2a67e9\",\"expired\":false,\"workflow_run\":{\"id\":53140153031,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-first-697d58\",\"head_sha\":\"91116b37903e7948c0beb0377b19bc7e5a91da83\"}}]}")
def prior_meta_values(run,jobs,arts):
 expected=dict(id=PRIOR_RUN,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 need(all(run[k]==v for k,v in expected.items()),'exact immutable prior first natural official failed source packaging run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact prior first official five prebrowser jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==PRIOR_HEAD and x['head_branch']==PRIOR_BRANCH and x['run_attempt']==1,'exact prior first official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:r[k]for k in ('name','status','conclusion','number')}for r in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==PRIOR_EXPECTED['jobs'],'exact immutable prior first job and step terminal conclusions')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({r['id']for r in arts['artifacts']})==5,'exact immutable five original partial artifact roster')
 a=[{k:r[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for r in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==PRIOR_EXPECTED['artifacts'],'exact old official partial artifacts IDs, size, SHA, branch, source and availability')
 return PRIOR_MARK
def prior_metadata(root):return prior_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
def prior_zip(root,common):
 import zipfile
 core={'build.log','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','scan22-selftest.json','scan24-selftest.json','source-pins.json','source22.tap','source24.tap'}
 extra={'artifact-inventory.json','runner.json','first-natural-event.json'}
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in PRIOR_EXPECTED['artifacts']},'exact old five immutable prebrowser source packaging ZIPs')
 for r in PRIOR_EXPECTED['artifacts']:
  p=root/(r['name']+'.zip');b=p.read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact prior official raw ZIP bytes '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='parylene-physical-strict-union';ns=z.namelist();want=core|(set()if strict else extra)
   need(len(ns)==len(set(ns))==len(want)==(11 if strict else 14)and set(ns)==want and z.testzip()is None,'exact prior failed standard build artifact roster, CRC, no browser/native evidence')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=PRIOR_SOURCE,sourceTree=PRIOR_SOURCE_TREE,qa=PRIOR_HEAD,qaTree=PRIOR_TREE,qaPaths=now['qaPaths']),'exact prior first source V2 lineage before current source packaging correction')
   need(SHA(z.read('source-pins.json'))=='f7fa56d2ffb3d089255848351dbbd271fbd18f77b0956c9f2f28ac79d5200fd3','exact prior original source V2 pin bytes')
   old={q['path']:q for q in rz('source-pins.json')};new={q['path']:q for q in read(common/'source-pins.json')}
   changes={'src/lib/equipment/03-08/physical-client.mjs':('dad41764c5ab65526eb0e9e27caf28a99bc70cbb','a833003a49a45425ef20f3188e7cf268103e99bd'),'tests/equipment-03-08-physical.mjs':('dcbad53a2bed44b0da18f394b77d072b02b18963','5ee356da9ee8a744e1cb07bdd885c621c95873b4')}
   need(len(old)==len(new)==70 and old.keys()==new.keys() and {k for k in old if old[k]!=new[k]}==set(changes) and all((old[k]['git'],new[k]['git'])==pair for k,pair in changes.items()),'exact two source V3 packaging/test changes, all prior original/physical geometry pins preserved')
   for n in ('oracle.json','oracle22.json'):need(z.read(n)==(common/n).read_bytes() and SHA(z.read(n))=='9a9082939023fd81bbfd6fd70cbc08c766187af0044e9463f31cd3ca4233a21f','exact prior and current independent unchanged source canonical physical/original geometry')
   need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':5,'negative':36},'exact prior source dual pinned Node and scanner model receipts')
   for n in ('source22.tap','source24.tap'):
    body=z.read(n).decode();need(re.search(r'^# tests 22$',body,re.M)and re.search(r'^# pass 22$',body,re.M)and re.search(r'^# fail 0$',body,re.M)and not re.search(r'^not ok',body,re.M),'exact prior V2 source TAP22, no browser results')
   body=z.read('build.log').decode();need('building client (vite)'in body and 'transforming...'in body and 'Complete!'not in body,'actual prior retained stdout ends before production build success; official step8 failed, no native claim')
   if not strict:
    case=r['name'].removeprefix('parylene-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(PRIOR_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==PRIOR_HEAD and runner['GITHUB_REF']=='refs/heads/'+PRIOR_BRANCH and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact old source producer official runner identity, no native result')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=PRIOR_HEAD,ref='refs/heads/'+PRIOR_BRANCH),'exact old immutable first natural branch push receipt')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact old prebrowser complete inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact old raw partial inventory digest '+n)
 return PRIOR_MARK
def prior_raw(root,common):
 need(prior_metadata(root)==read(common/'prior-first-verified.json')==PRIOR_MARK,'exact immutable official previous source packaging RED normalized evidence')
 return prior_zip(root,common)
SECOND_RUN=53142677327;SECOND_HEAD='a73d8565301ce52dcdbeb82a2dcb6eef09a617a3';SECOND_TREE='951d994ee1b8cee90fd9fd8aaa1010dd52687b1d';SECOND_BRANCH='equipment/qa-03-08-parylene-physical-second-e6b51c'
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStep=15,reason='strict native source plaque ink bounds QA failure; prior captures immutable without revised prospective receipts')
SECOND_EXPECTED=json.loads("{\"jobs\":[{\"id\":164563771358,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142677327,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Retain exact immutable first official source packaging RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164563771652,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142677327,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Retain exact immutable first official source packaging RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164563771701,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142677327,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Retain exact immutable first official source packaging RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164563771551,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142677327,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Retain exact immutable first official source packaging RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]},{\"id\":164565621098,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53142677327,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Parylene V3 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Retain exact immutable first official source packaging RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact five original official partial artifact ZIPs\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":15},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":16},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":30},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":31},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":32},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":33}]}],\"artifacts\":[{\"id\":18403037806,\"name\":\"parylene-physical-desktop\",\"size_in_bytes\":4668755,\"digest\":\"sha256:f54479719f08420c5b75b24d24cc10675e1875332e617c94396641b723a2e6ef\",\"expired\":false,\"workflow_run\":{\"id\":53142677327,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-second-e6b51c\",\"head_sha\":\"a73d8565301ce52dcdbeb82a2dcb6eef09a617a3\"}},{\"id\":18401809551,\"name\":\"parylene-physical-narrow_320\",\"size_in_bytes\":3592705,\"digest\":\"sha256:2c5ce4284203566c58d7180b9b4e9ecd12d4831b1893683df769ae854cb620b1\",\"expired\":false,\"workflow_run\":{\"id\":53142677327,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-second-e6b51c\",\"head_sha\":\"a73d8565301ce52dcdbeb82a2dcb6eef09a617a3\"}},{\"id\":18402284418,\"name\":\"parylene-physical-narrow_390\",\"size_in_bytes\":3709216,\"digest\":\"sha256:11f00b4a28fa93f8a592abd771831388fed99918b64922c287b39ac578c8ac91\",\"expired\":false,\"workflow_run\":{\"id\":53142677327,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-second-e6b51c\",\"head_sha\":\"a73d8565301ce52dcdbeb82a2dcb6eef09a617a3\"}},{\"id\":18402403254,\"name\":\"parylene-physical-narrow_768\",\"size_in_bytes\":4037787,\"digest\":\"sha256:d388e0b88507cc4cf53164a2826c5eda694d6876c11be5a33006eed12cff9a57\",\"expired\":false,\"workflow_run\":{\"id\":53142677327,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-second-e6b51c\",\"head_sha\":\"a73d8565301ce52dcdbeb82a2dcb6eef09a617a3\"}},{\"id\":18403251849,\"name\":\"parylene-physical-strict-union\",\"size_in_bytes\":1905086,\"digest\":\"sha256:1f9ff41b235968bad66f14623918b7aa4e6c7c34a7a20c116c7a0ca47d3ffdd9\",\"expired\":false,\"workflow_run\":{\"id\":53142677327,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-03-08-parylene-physical-second-e6b51c\",\"head_sha\":\"a73d8565301ce52dcdbeb82a2dcb6eef09a617a3\"}}]}")
def second_meta_values(run,jobs,arts):
 want=dict(id=SECOND_RUN,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1);need(all(run[k]==v for k,v in want.items()),'exact immutable second natural official native strict failed run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact prior second official native job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact prior second official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:r[k]for k in ('name','status','conclusion','number')}for r in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact immutable second four capture GREEN and strict RED official step terminal conclusions')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({r['id']for r in arts['artifacts']})==5,'exact prior second official five original native artifact roster')
 a=[{k:r[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for r in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact immutable second official raw native artifacts IDs/size/SHA/source branch')
 return SECOND_MARK
def second_metadata(root):return second_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
def second_zip(root,common):
 import zipfile
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in SECOND_EXPECTED['artifacts']},'exact previous five immutable native ZIPs')
 for r in SECOND_EXPECTED['artifacts']:
  p=root/(r['name']+'.zip');b=p.read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact prior second official raw ZIP bytes '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='parylene-physical-strict-union';ns=z.namelist();need(len(ns)==len(set(ns))==(73 if strict else 93)and z.testzip()is None,'exact prior second native raw member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact prior second source V3 unchanged and prior QA V4 lineage')
   for n in ('source-pins.json','oracle.json','oracle22.json'):need(z.read(n)==(common/n).read_bytes(),'exact previous second original and physical source bytes/geometry unchanged '+n)
   need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':7,'negative':54}and rz('union-selftest.json')=={'positive':66,'negative':152}and rz('browser-selftest.json')=={'positive':2,'negative':9},'exact previous second current source dual scanner and prior QA model receipts')
   if strict:
    need(z.read('union.json')==b'' and 'capture.json'not in ns,'immutable prior second official strict native proof never emitted successful aggregate')
   else:
    case=r['name'].removeprefix('parylene-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH,'exact previous second original native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact previous second isolated natural source push')
    need(rz('status.json')==dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]),'immutable prior second original capture native GREEN status')
    q=rz('capture.json');need(q['case']==case and q['revision']==SECOND_HEAD and len(q['native']['paints'])==14 and all('alphabeticMetrics'not in o for v in q['native']['paints']for o in v['ops']),'actual previous second source native receipt exists but new prospective alphabetic measurements not fabricated')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact prior second native inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact previous second raw native inventory digest '+n)
 return SECOND_MARK
def second_raw(root,common):
 need(second_metadata(root)==read(common/'prior-second-verified.json')==SECOND_MARK,'exact immutable official prior second native strict RED normalized evidence')
 return second_zip(root,common)

THIRD_RUN=53147734574;THIRD_HEAD='bbc5696b5a7756edff944c756ada27fc4fa47c6d';THIRD_TREE='703bb0fb078927cee9052183e0d9cf7a7cc97ea6';THIRD_BRANCH='equipment/qa-03-08-parylene-physical-third-e6b51c'
THIRD_MARK=dict(run=THIRD_RUN,head=THIRD_HEAD,branch=THIRD_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=THIRD_TREE,conclusion='failure',captureGreen=4,strictRed=True,failedStep=15,reason='desktop native stage first actual moving frame held original pose and subsequent render missed intermediate before deadline; third strict never accepted')
THIRD_EXPECTED=json.loads('{"jobs":[{"id":164579700601,"name":"capture (desktop)","status":"completed","conclusion":"success","run_id":53147734574,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact third natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Parylene V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Retain exact immutable first official source packaging RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164579700501,"name":"capture (narrow_320)","status":"completed","conclusion":"success","run_id":53147734574,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact third natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Parylene V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Retain exact immutable first official source packaging RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164579700239,"name":"capture (narrow_390)","status":"completed","conclusion":"success","run_id":53147734574,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact third natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Parylene V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Retain exact immutable first official source packaging RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164579700486,"name":"capture (narrow_768)","status":"completed","conclusion":"success","run_id":53147734574,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Exact third natural isolated source QA push","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Parylene V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Actual native browser prerequisites and producer/verifier modeled boundaries","status":"completed","conclusion":"success","number":10},{"name":"Retain exact immutable first official source packaging RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Genuine native physical reconstruction and source dry inspection controls","status":"completed","conclusion":"success","number":12},{"name":"Exact complete native artifact file/member inventory","status":"completed","conclusion":"success","number":13},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":14},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"success","number":25},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":26},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"success","number":27},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":28},{"name":"Complete job","status":"completed","conclusion":"success","number":29}]},{"id":164581579643,"name":"strict-union","status":"completed","conclusion":"failure","run_id":53147734574,"steps":[{"name":"Set up job","status":"completed","conclusion":"success","number":1},{"name":"Initialize current independent strict artifact","status":"completed","conclusion":"success","number":2},{"name":"Run actions/checkout@v4","status":"completed","conclusion":"success","number":3},{"name":"Exact approved Parylene V3 source and additive focused QA ancestry","status":"completed","conclusion":"success","number":4},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":5},{"name":"Pinned Node 22 source and physical oracle","status":"completed","conclusion":"success","number":6},{"name":"Run actions/setup-node@v4","status":"completed","conclusion":"success","number":7},{"name":"Pinned Node 24 exact standard production current build","status":"completed","conclusion":"success","number":8},{"name":"Run actions/setup-python@v5","status":"completed","conclusion":"success","number":9},{"name":"Independently modeled and exact current union prerequisites","status":"completed","conclusion":"success","number":10},{"name":"Retain exact immutable first official source packaging RED metadata","status":"completed","conclusion":"success","number":11},{"name":"Retain exact five original official partial artifact ZIPs","status":"completed","conclusion":"success","number":12},{"name":"Run actions/download-artifact@v4","status":"completed","conclusion":"success","number":13},{"name":"Retain exact independently built current requested resource bodies","status":"completed","conclusion":"success","number":14},{"name":"Exact current third natural four-case physical union","status":"completed","conclusion":"failure","number":15},{"name":"Run actions/upload-artifact@v4","status":"completed","conclusion":"success","number":16},{"name":"Post Run actions/setup-python@v5","status":"completed","conclusion":"skipped","number":29},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":30},{"name":"Post Run actions/setup-node@v4","status":"completed","conclusion":"skipped","number":31},{"name":"Post Run actions/checkout@v4","status":"completed","conclusion":"success","number":32},{"name":"Complete job","status":"completed","conclusion":"success","number":33}]}],"artifacts":[{"id":18405218069,"name":"parylene-physical-desktop","size_in_bytes":4698867,"digest":"sha256:1715d2d47fbcbc6ffa0c53d654ac7fdbc6ca240b6987fc8cafcfc0d3774f43db","expired":false,"workflow_run":{"id":53147734574,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-08-parylene-physical-third-e6b51c","head_sha":"bbc5696b5a7756edff944c756ada27fc4fa47c6d"}},{"id":18404814538,"name":"parylene-physical-narrow_320","size_in_bytes":3621989,"digest":"sha256:f82bfbad5b18beba019f020cfeb626652cc6104e3ce032cfdd4bdac0d153bb01","expired":false,"workflow_run":{"id":53147734574,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-08-parylene-physical-third-e6b51c","head_sha":"bbc5696b5a7756edff944c756ada27fc4fa47c6d"}},{"id":18404428385,"name":"parylene-physical-narrow_390","size_in_bytes":3738701,"digest":"sha256:3ac977f749aa7440753e9807b11bd30674547ae1468d4225bf56727184c4c808","expired":false,"workflow_run":{"id":53147734574,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-08-parylene-physical-third-e6b51c","head_sha":"bbc5696b5a7756edff944c756ada27fc4fa47c6d"}},{"id":18405660152,"name":"parylene-physical-narrow_768","size_in_bytes":4069900,"digest":"sha256:41c7d1aaf98ff82aef2d8f30fdb11594b0f158d6ee8f91d52bd1682cf7e799e7","expired":false,"workflow_run":{"id":53147734574,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-08-parylene-physical-third-e6b51c","head_sha":"bbc5696b5a7756edff944c756ada27fc4fa47c6d"}},{"id":18404229817,"name":"parylene-physical-strict-union","size_in_bytes":19678163,"digest":"sha256:5f861c78eadb3ba1ab73fac5b635165eff161b45bcb416bcf349fc113f89d81a","expired":false,"workflow_run":{"id":53147734574,"repository_id":1146959310,"head_repository_id":1146959310,"head_branch":"equipment/qa-03-08-parylene-physical-third-e6b51c","head_sha":"bbc5696b5a7756edff944c756ada27fc4fa47c6d"}}]}')

def third_meta_values(run,jobs,arts):
 want=dict(id=THIRD_RUN,head_sha=THIRD_HEAD,head_branch=THIRD_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1);need(all(run[k]==v for k,v in want.items()),'exact immutable third natural official strict RED run')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact third official native job roster')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==THIRD_HEAD and x['head_branch']==THIRD_BRANCH and x['run_attempt']==1,'exact third official job SHA/branch/attempt')
  row={k:x[k]for k in ('id','name','status','conclusion','run_id')};row['steps']=[{k:r[k]for k in ('name','status','conclusion','number')}for r in x['steps']];j.append(row)
 need(sorted(j,key=lambda x:x['name'])==THIRD_EXPECTED['jobs'],'exact immutable third four capture GREEN and strict RED official terminal job/step roster')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({r['id']for r in arts['artifacts']})==5,'exact third official five original native artifact roster')
 a=[{k:r[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for r in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==THIRD_EXPECTED['artifacts'],'exact immutable third official native artifacts IDs/size/SHA/current source branch')
 return THIRD_MARK
def third_metadata(root):return third_meta_values(read(root/'run.json'),read(root/'jobs.json'),read(root/'artifacts.json'))
def third_zip(root,common):
 import zipfile
 need({p.name for p in root.glob('*.zip')}=={r['name']+'.zip'for r in THIRD_EXPECTED['artifacts']},'exact previous five immutable third native ZIPs')
 for r in THIRD_EXPECTED['artifacts']:
  p=root/(r['name']+'.zip');b=p.read_bytes();need(len(b)==r['size_in_bytes']and 'sha256:'+SHA(b)==r['digest'],'exact third original official raw ZIP bytes '+r['name'])
  with zipfile.ZipFile(io.BytesIO(b))as z:
   strict=r['name']=='parylene-physical-strict-union';ns=z.namelist();need(len(ns)==len(set(ns))==(82 if strict else 97)and z.testzip()is None,'exact third official raw ZIP member roster and CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   line=rz('lineage.json');now=read(common/'lineage.json');need(line==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=THIRD_HEAD,qaTree=THIRD_TREE,qaPaths=now['qaPaths']),'exact third source V3 unchanged and prior QA V6 lineage')
   for n in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):need(z.read(n)==(common/n).read_bytes(),'exact third original and physical source/compiled oracle unchanged '+n)
   need(z.read('node22.txt')==b'v22.15.0\n' and z.read('node24.txt')==b'v24.24.0\n' and rz('scan22-selftest.json')==rz('scan24-selftest.json')=={'positive':7,'negative':54}and rz('union-selftest.json')=={'positive':87,'negative':314}and rz('browser-selftest.json')=={'positive':2,'negative':9},'exact third dual source/scanner and old QA model receipts')
   if strict:
    need(z.read('union.json')==b'' and 'capture.json'not in ns,'immutable prior third strict native proof never emitted successful aggregate')
   else:
    case=r['name'].removeprefix('parylene-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(THIRD_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==THIRD_HEAD and runner['GITHUB_REF']=='refs/heads/'+THIRD_BRANCH,'exact previous third original native runner identity')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=THIRD_HEAD,ref='refs/heads/'+THIRD_BRANCH),'exact previous third isolated natural source push')
    need(rz('status.json')==dict(case=case,revision=THIRD_HEAD,error=None,pageerrors=[]),'immutable previous third exact original native capture GREEN')
    q=rz('capture.json');N=q['native'];need(q['case']==case and q['revision']==THIRD_HEAD and len(N['paints'])==14 and all(o['baselineRestored']is True and type(o['middleMetrics'])is dict and type(o['alphabeticMetrics'])is dict for v in N['paints']for o in v['ops']),'actual previous third successful capture and genuine paired source glyph metrics')
    S={v['name']:v for v in q['snapshots']};a=next(v for v in q['actions']if v['name']=='native-stage');x,y=S[a['before']],S[a['after']];need('stageObservation'not in a and not any(v['name']=='native-stage-retry'for v in q['actions']),'prior third did not retain prospective fourth retry observation')
    if case=='desktop':need(stage_missed(x,y,N),'exact previous third actual desktop no intermediate stage movement, not a completed strict proof')
    else:need(stage_interior(x,y,N),'exact original prior narrow stage actual intermediate motion')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact prior third native inventory membership')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact previous third raw native inventory digest '+n)
 return THIRD_MARK
def third_raw(root,common):
 need(third_metadata(root)==read(common/'prior-third-verified.json')==THIRD_MARK,'exact immutable official prior third native strict RED normalized evidence')
 return third_zip(root,common)

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 23$',s,re.M)and re.search(r'^# pass 23$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 23 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-03-08-parylene-physical-native.yml']+['scripts/equipment-models/03-08-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 expected=dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree']!=SOURCE_TREE,'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 need(prior_metadata(root/'prior-first')==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json')==PRIOR_MARK,'exact immutable prior official source V2 packaging RED verified in current source job')
 need(second_metadata(root/'prior-second')==read(root/'prior-second-verified.json')==read(common/'prior-second-verified.json')==SECOND_MARK,'exact immutable prior second official native strict RED receipt')
 need(third_metadata(root/'prior-third')==read(root/'prior-third-verified.json')==read(common/'prior-third-verified.json')==THIRD_MARK,'exact immutable prior third official native strict RED receipt')
 for fn in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/fn).read_bytes()==(common/fn).read_bytes(),'exact independently rebuilt native source/compiled fixture '+fn)
 manifest=read(root/'compiled-manifest.json')
 for q in manifest['files']:
  p=root/'raw'/q['path'].lstrip('/');b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256'] and b==(common/'raw'/q['path'].lstrip('/')).read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==70,'exact complete source pin roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64','exact current native runner')
  need(read(root/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH),'exact immutable first natural branch event')
def snapshot_native_context(x,F,ctx):
 need(type(x['executionContext'])is int and x['executionContext']==ctx and x['frame']==F['id']and x['loader']==F['loaderId']and x['url']==F['url'],'actual source snapshot exact current default native frame/loader/context')
 return True
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.parylene.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 total=inventory(root);frozen_inputs(root,common,revision,run,case);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 current_label_cascade(C['transport'],dist)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=set();glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflow_roster(C,N,case)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 retry=stage_retry_plan(case,A,S,N)
 target={'passive-controls':('controls','FURNACE face caption',None),'native-knob':('controls','Selector 0 grip pointer','knob0'),'native-key':('controls','FURNACE inactive key 0','key-0-0'),'native-cover-open':('cover','Observed side grab handle 1','cover'),'native-stage':('fixture','Illustrated rotating support plate','stage'),'native-witness':('witness','Exact source WITNESS_RECT','inspect'),'native-cover-return':('cover','Observed side grab handle 1','cover'),'dark-passive-controls':('controls','FURNACE face caption',None)}
 if retry:
  at=list(target.items());at.insert(6,('native-stage-retry',('fixture','Illustrated rotating support plate','stage')));target=dict(at)
 need(all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'exact named source actual dry interaction owners and nearest mesh roster')
 need([a['name']for a in A if a['kind']=='ray']==list(target)and [a['name']for a in A if a['kind']=='button']==['read-witness','dark-cover-open','dark-cover-return']and [a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current native dry source interaction roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and len([a for a in A if a['kind']=='wheel'])==int(case=='desktop')and [a['kind']for a in A if a['kind'] in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete native viewport/graphics intervention roster')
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
 plan='light-overview passive-controls-view passive-controls native-knob-view native-knob native-key-view native-key native-cover-open-view native-cover-open light-open-chamber native-stage-view native-stage sample-coupon-view native-witness light-fixture-view read-witness native-cover-return-view native-cover-return'.split()
 if retry:plan.insert(plan.index('native-cover-return-view'),'native-stage-retry')
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-cover-open dark-chamber dark-cover-return terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered source native action plan')
 selectRows=[e for e in N['events']if e['id']=='scs-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 usedG=set();usedS=set();progress=[]
 for a in A:
  x,z=S[a['before']],S[a['after']];need(x['ordinal']<z['ordinal']and a['before']==a['name']+':before'and a['after']==a['name']+':after','actual named current source action bracket')
  need(not {a['before'],a['after']}&usedS,'unique actual native action snapshot brackets');usedS.update((a['before'],a['after']));stop=z['ordinal']
  if a['kind']=='zero':zero_check(a,x,S[a['held']],z);usedS.add(a['held'])
  else:action_check(a,x,z,G,N,E,sites,origin,used,retry and a['name']=='native-stage')
  for k in ('preGeometry','geometry'):
   if k in a:
    need(a[k]not in usedG,'unique actual source action geometry');usedG.add(a[k]);g=G[a[k]];q=x if k=='preGeometry'else z;stop=max(stop,g['afterOrdinal'])
    need(g['source']==q['source']and g['camera']==q['camera']and q['ordinal']<g['ordinal'] and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual action current same source geometry/camera causal checkpoint')
  progress.append((x['ordinal'],stop,a['name']))
 counts=[]
 for i in I:
  need(i['geometry']not in usedG and not {i['before'],i['after']}&usedS,'unique current actual native image brackets')
  usedG.add(i['geometry']);usedS.update((i['before'],i['after']));counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,{v['name']:v for v in I},S,G,retry));progress.append((S[i['before']]['ordinal'],S[i['after']]['ordinal'],i['name']))
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed native action and screenshot chronology')
 firstRead=S['native-witness:after']['ordinal'];need(all(q['controls']['witness']==WITNESS_TEXTS[int(q['ordinal']>=firstRead)]for q in S.values()),'original fixed geometric witness appears only after genuine native source selection then remains exact')
 need(usedG==set(G)and len(paintIDs)==14 and set(paintIDs.values())=={r['id']for r in N['paints']}and len(used)==len(N['hits'])==len(N['arms'])==8+int(retry),'all exact current native geometry/source paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and near(end['source']['pose'],dict(ZERO,stage=math.pi/3 if retry else math.pi/6,knob0=.58))and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 return dict(case=case,stageRetry=retry,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),sourcePairedBridgePixels=sum(q['sourcePairedBridgePixels']for q in counts),sourcePaletteBridgePixels=sum(q['sourcePaletteBridgePixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)

SELFTEST_RECEIPT={'positive':90,'negative':330}
def selftest():
 import copy
 positive=negative=0
 def yes(f):
  nonlocal positive
  need(f(),'modeled current SCS exact positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError):negative+=1;return
  raise AssertionError('modeled exact SCS adversary accepted')
 # Actual retained source near-matte bridge samples, not a lower global
 # color/occupancy threshold. Fixture/coupon exact named source palette;
 # paired static geometry samples must have independent same-path hit,
 # genuine opposite native pixel equality, and no label overlap.
 dr=dict(path=[0,12],name='Top work deck',material=[BRIDGE_DECK])
 sr=dict(path=[2,0],name='True steel chamber shell with open sight aperture',material=[BRIDGE_STEEL])
 tr=dict(path=[0,26],name='Generic linked reference title',material=[BRIDGE_TITLE])
 cr=dict(path=[3,14],name='Source witness rectangular dry fixture seat',material=[BRIDGE_STEEL])
 lm,dm=matte_rgb('light'),matte_rgb('dark');clear=dict(visible=False);pt=(25,25);blocked=dict(visible=True,rect=dict(x=24,y=24,right=30,bottom=30))
 for c in BRIDGE_FIXTURE_PALETTES:
  color=tuple(BRIDGE_FIXTURE_PALETTES[c][0]);yes(lambda c=c,color=color:exact_bridge_palette(color,dr,'light-physical-fixture',c,lm))
  for row,name,case,pixel,matte in [(dict(dr,path=[0,13]),'light-physical-fixture',c,color,lm),(dict(dr,material=[BRIDGE_STEEL]),'light-physical-fixture',c,color,lm),(dr,'light-physical-controls',c,color,lm),(dr,'light-physical-fixture',c,lm,lm),(dr,'light-physical-fixture',c,(255,0,255),lm),(dr,'light-physical-fixture',c,color,dm)]:
   no(lambda row=row,name=name,case=case,pixel=pixel,matte=matte:need(exact_bridge_palette(pixel,row,name,case,matte),'exact scoped source bridge palette'))
 yes(lambda:exact_bridge_palette((52,49,38),cr,'light-physical-coupon','desktop',lm))
 for row,name,case,pixel in [(sr,'light-physical-coupon','desktop',(52,49,38)),(cr,'light-physical-coupon','narrow_768',(52,49,38)),(cr,'light-physical-coupon','desktop',(52,49,37)),(cr,'light-physical-fixture','desktop',(52,49,38))]:
  no(lambda row=row,name=name,case=case,pixel=pixel:need(exact_bridge_palette(pixel,row,name,case,lm),'exact scoped source coupon steel bridge'))
 for row,name,case,pixel,matte,otherMatte in [(dr,'light-physical-controls','narrow_320',(224,218,202),lm,dm),(tr,'light-physical-chamber','narrow_320',(224,220,213),lm,dm),(sr,'dark-physical-controls','narrow_320',(50,49,39),dm,lm),(sr,'dark-physical-chamber','desktop',(52,51,40),dm,lm)]:
  hit=dict(path=row['path'])
  yes(lambda row=row,name=name,case=case,pixel=pixel,matte=matte,otherMatte=otherMatte,hit=hit:source_bridge_kind(row,name,case)=='pair'and bridge_pair_sample(pixel,pixel,row,row,hit,pt,clear,clear,matte,otherMatte))
  for other,otherRow,H,L,R in [((255,0,255),row,hit,clear,clear),(pixel,dict(row,path=[999]),hit,clear,clear),(pixel,row,dict(path=[999]),clear,clear),(pixel,row,None,clear,clear),(pixel,row,hit,blocked,clear),(pixel,row,hit,clear,blocked),(matte,row,hit,clear,clear)]:
   no(lambda other=other,otherRow=otherRow,H=H,L=L,R=R,row=row,pixel=pixel,matte=matte,otherMatte=otherMatte:need(bridge_pair_sample(pixel,other,row,otherRow,H,pt,L,R,matte,otherMatte),'exact opposite source native bridge sample'))
 for row,name,case in [(dr,'light-physical-controls','narrow_390'),(dr,'dark-physical-controls','desktop'),(tr,'light-physical-chamber','desktop'),(sr,'dark-physical-overview','desktop'),(dict(sr,material=[dict(BRIDGE_STEEL,color='000000')]),'dark-physical-controls','desktop')]:
  no(lambda row=row,name=name,case=case:need(source_bridge_kind(row,name,case)=='pair','exact named paired native source bridge scope'))
 F=dict(id='F',loaderId='L',url='http://127.0.0.1:4444'+ROOT);rs=dict(frame='F',loader='L',executionContext=3,url=F['url'])
 yes(lambda:snapshot_native_context(rs,F,3))
 for k,v in [('frame','foreign'),('loader','foreign'),('executionContext',4)]:no(lambda k=k,v=v:snapshot_native_context(dict(rs,**{k:v}),F,3))
 # A slow actual desktop renderer can retain exactly one genuine
 # interior stage pose and then reach the absolute source deadline.
 pp=dict(ZERO,cover=1,knob0=.58);qq=dict(pp,stage=math.pi/6)
 sa=dict(name='native-stage:before',ordinal=10,source=dict(pose=pp),layout=dict(viewport=[1440,1000]));sz=dict(ordinal=40,source=dict(pose=qq))
 ff=dict(ordinal=20,time=107,afterTime=108,source=dict(moving=True,motion=dict(old=pp,next=qq,start=100,generation=0,duration=520),generation=0,displayPose=dict(pp,stage=.00003)))
 zz=dict(ordinal=30,time=700,afterTime=701,source=dict(moving=False,displayPose=qq))
 yes(lambda:motion_check('stage',sa,sz,dict(frames=[ff,zz]))is None)
 no(lambda:motion_check('stage',sa,sz,dict(frames=[zz])))
 bad=copy.deepcopy(ff);bad['source']['displayPose']=pp;no(lambda:motion_check('stage',sa,sz,dict(frames=[bad,zz])))
 no(lambda:motion_check('stage',dict(sa,name='foreign:before'),sz,dict(frames=[ff,zz])))
 no(lambda:motion_check('stage',dict(sa,layout=dict(viewport=[768,844])),sz,dict(frames=[ff,zz])))
 no(lambda:motion_check('stage',sa,sz,dict(frames=[ff,dict(zz,time=619)])))
 no(lambda:motion_check('stage',sa,sz,dict(frames=[dict(ff,afterTime=621),zz])))
 # Exact prospective current source stage retry model, with both real chronological action brackets.
 def stage_pair_model():
  x=copy.deepcopy(sa);y=copy.deepcopy(sz);w=dict(name='native-stage-retry:before',ordinal=50,source=dict(pose=qq),layout=dict(viewport=[1440,1000]));v=dict(name='native-stage-retry:after',ordinal=90,source=dict(pose=dict(qq,stage=math.pi/3)))
  for q in (x,y,w,v):q['source'].update(asset='physical',view='fixture',active='same',roots={'physical':{'uuid':'same'}})
  f=copy.deepcopy(ff);f['afterOrdinal']=21;f['source']['displayPose']=pp;f['source']['pose']=pp
  z=copy.deepcopy(zz);z['afterOrdinal']=31;z['source']['pose']=qq;z['source']['motion']=None
  g=dict(ordinal=60,afterOrdinal=61,time=1110,afterTime=1111,source=dict(moving=True,motion=dict(old=qq,next=v['source']['pose'],start=1100,generation=0,duration=520),generation=0,pose=qq,displayPose=dict(qq,stage=.7)))
  h=dict(ordinal=80,afterOrdinal=81,time=1700,afterTime=1701,source=dict(moving=False,motion=None,pose=v['source']['pose'],displayPose=v['source']['pose']))
  N=dict(frames=[f,z,g,h]);S={q['name']:q for q in (x,dict(y,name='native-stage:after'),w,v)}
  A=[dict(kind='ray',name=n,before=n+':before',after=n+':after',action='stage',target='fixture',mesh='Illustrated rotating support plate')for n in ('native-stage','native-stage-retry')]
  for a in A:a['stageObservation']=stage_progress_receipt(S[a['before']],S[a['after']],N)
  return A,S,N
 A,S,N=stage_pair_model();yes(lambda:stage_retry_plan('desktop',A,S,N)is True)
 no(lambda:stage_retry_plan('narrow_768',A,S,N))
 no(lambda:stage_retry_plan('desktop',A[:1],S,N))
 for field,val in [('stage',0),('moving',False)]:
  B,T,M=copy.deepcopy((A,S,N))
  if field=='stage':M['frames'][2]['source']['displayPose']=dict(qq)
  else:M['frames'][2]['source']['moving']=False
  B[1]['stageObservation']=stage_progress_receipt(T[B[1]['before']],T[B[1]['after']],M)
  no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));B[1]['stageObservation']['rows'][0]['stage']=0;no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));M['frames'][0]['source']['displayPose']=dict(pp,stage=.1);B[0]['stageObservation']=stage_progress_receipt(T[B[0]['before']],T[B[0]['after']],M);no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));M['frames'][1]['time']=619;B[0]['stageObservation']=stage_progress_receipt(T[B[0]['before']],T[B[0]['after']],M);no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));T[B[1]['before']]['source']['active']='foreign';no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));T[B[1]['before']]['source']['pose']=pp;no(lambda:stage_retry_plan('desktop',B,T,M))
 B,T,M=copy.deepcopy((A,S,N));M['frames'][0]['source']['displayPose']=dict(pp,stage=.00003);B[0]['stageObservation']=stage_progress_receipt(T[B[0]['before']],T[B[0]['after']],M);yes(lambda:stage_retry_plan('desktop',B[:1],T,M)is False)
 # Current V5 source-specific actual large-font baseline, global CSS
 # cascade and cover reflow prospective models. No fabricated actual
 # alpha or upstream source row receipts in old official artifacts.
 for (t,size),(xy,limit,adv,ink) in LARGE_SOURCE_LINES.items():
  shift=106 if size==371 else 51;f=ImageFont.truetype(FONT,size);W=max(1024,math.ceil(f.getlength(t))+100);H=461 if size==371 else 672;x,y=xy
  def alpha_mask(txt):
   raw=Image.new('L',(W,H));ImageDraw.Draw(raw).text((W/2,y+shift),txt,font=f,fill=255,anchor='ms');sc=min(1,limit/adv)
   return raw.transform((1024,H),Image.Transform.AFFINE,(1/sc,0,W/2-x/sc,0,1,0),resample=Image.Resampling.BILINEAR)
  mask=alpha_mask(t);units,fa,fd=pinned_canvas_font_extents();fa=round(size*fa/units);fd=round(size*fd/units);measurement=dict(restored=True,middle=dict(advance=adv,inkMetrics=ink,alphabeticBaseline=-shift,fontBounds=[fa-shift,fd+shift]),alphabetic=dict(advance=adv,inkMetrics=[ink[0],ink[1],ink[2]+shift,ink[3]-shift],alphabeticBaseline=0,fontBounds=[fa,fd]))
  yes(lambda:line_shape(mask,t,size,xy,adv,ink,limit,measurement)is None)
  # Preserve the same paired shift and real source glyph bitmap while
  # falsifying absolute face bounds or the signed middle baseline.
  bad=copy.deepcopy(measurement);bad['middle']['alphabeticBaseline']=shift;no(lambda:line_shape(mask,t,size,xy,adv,ink,limit,bad))
  for j,extent in [(0,-10),(1,-10),(0,10),(1,5),(0,fa+8),(1,fd+8),(0,fa-8),(1,fd-8)]:
   bad=copy.deepcopy(measurement);bad['alphabetic']['fontBounds'][j]=extent;bad['middle']['fontBounds'][j]=extent+(-shift if j==0 else shift);no(lambda:line_shape(mask,t,size,xy,adv,ink,limit,bad))
  bad=copy.deepcopy(measurement);bad['middle']['inkMetrics']=[v+1 for v in ink];no(lambda:line_shape(mask,t,size,xy,adv,ink,limit,bad))
  bad=copy.deepcopy(measurement);bad['middle']['alphabeticBaseline']-=4;bad['alphabetic']['inkMetrics'][2]+=4;bad['alphabetic']['inkMetrics'][3]-=4;bad['middle']['fontBounds'][0]-=4;bad['middle']['fontBounds'][1]+=4;no(lambda:line_shape(mask,t,size,xy,adv,ink,limit,bad))
  no(lambda:line_shape(mask,t,size,xy,adv,ink,limit-1,measurement))
  no(lambda:line_shape(mask,t,size,xy,adv,ink,limit,dict(measurement,restored=False)))
  no(lambda:line_shape(alpha_mask('!'+t[1:]),t,size,xy,adv,ink,limit,measurement))
 shared='body,body *{line-height:1.25!important;letter-spacing:-.025em!important}';route='#scs-doc-label[data-astro-cid-model]{position:absolute;font-size:.88rem;line-height:1.2;background:var(--panel)}'
 yes(lambda:source_label_cascade([shared,route]))
 yes(lambda:compiled_label_scope(COMPILED_LABEL_SCOPE))
 for b in [COMPILED_LABEL_SCOPE.replace('data-astro-cid-ymwt7deq></span>','></span>'),COMPILED_LABEL_SCOPE.replace('data-astro-cid-ymwt7deq></span>','data-astro-cid-foreign></span>'),COMPILED_LABEL_SCOPE.replace('data-astro-cid-ymwt7deq></span>','data-astro-cid-ymwt7deq data-owner="foreign"></span>'),COMPILED_LABEL_SCOPE+'<span id="scs-doc-label"></span>',COMPILED_LABEL_SCOPE.replace('</canvas><span','</canvas></div><span')]:no(lambda b=b:compiled_label_scope(b))
 for bad in [[shared.replace('1.25!important','1.2!important'),route],[shared,route.replace('1.2','1.2!important')],[shared,shared,route]]:no(lambda bad=bad:source_label_cascade(bad))
 rr=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 def reflow_model(action,successor):
  opened=action.endswith('open');delta=-54.125 if opened else 54.125;w,h=703,407.03125
  oldrect=rr(25,220,w,h);newrect=rr(25,220+delta,w,h);scroll=[0,1026 if opened else 971]
  oldc=dict(cover=dict(text='Lift and park dry bell jar'if opened else'Return dry bell jar'))
  newc=dict(cover=dict(text='Return dry bell jar'if opened else'Lift and park dry bell jar'))
  def packet(r,controls,shift):
   hh=[24,60,84,120,96.125 if opened else 42];hh[4]+=shift;y=r['y']-sum(hh)-50
   texts=['01 · Physical instrument','same source introduction','same source asset options','same source views',controls['cover']['text']+' Rotate dry fixture Read original witness tags']
   def row(i,rec,text):
    id,tag,cls,aria=rec;return dict(id=id,tag=tag,current=True,parentCurrent=True,rect=i,className=cls,ariaLabel=aria,text=text)
   rows=[]
   for rec,he,txt in zip(FLOW_ROWS,hh,texts):
    rows.append(row(rr(r['x'],y,w,he),rec,txt));y+=he+10
   assert y==r['y']
   return dict(scroll=scroll,section=row(rr(r['x'],rows[0]['rect']['y'],w,r['bottom']-rows[0]['rect']['y']),('','SECTION','',None),'source section'),rows=rows,owner=row(r,('scs-doc-frame','DIV','scs-frame',None),''),canvas=row(r,(DOC,'CANVAS','',None),''),controls=controls)
  old=packet(oldrect,oldc,0);new=packet(newrect,newc,delta)
  pose=dict(ZERO,cover=int(opened),knob0=.58,stage=math.pi/6 if action!='native-cover-open'else 0)
  st=dict(asset='physical',pose=pose,active='physical-root',view='chamber',serial=4,moving=False,roots={k:dict(uuid=k+'-root',visible=k=='physical')for k in ASSETS},lastFrame=dict(x=oldrect['x'],y=oldrect['y'],width=w,height=h,ratio=1,w=math.floor(w),h=math.floor(h)))
  camera=dict(scene='scene',camera='camera',context=1,pixelRatio=1,backing=[math.floor(w),math.floor(h)],matrix=list(range(16)),projection=list(range(16)),rect=newrect,scroll=scroll)
  q=dict(ordinal=20,source=st,camera=camera,controls=newc,layout=dict(flow=new,label=dict(hidden=True,visible=False,dataset={'astroCidYmwt7deq':''},nodes=[],members=[])))
  frame=dict(ordinal=10,afterOrdinal=11,flowBefore=old,flowAfter=copy.deepcopy(old),rect=oldrect,scroll=scroll,source=copy.deepcopy(st),scene='scene',camera='camera',context=1,backingAfter=camera['backing'],pixelRatio=1,cameraMatrix=camera['matrix'],projection=camera['projection'])
  target='direct'if successor=='original-direct'else'physical';view='overview'if successor in ('original-direct','terminal-view')else'chamber'
  targetst=dict(st,asset=target,active=target+'-root',view=view,serial=4+(2 if target=='direct'else 1));nextframe=dict(frame,ordinal=30,afterOrdinal=31,flowBefore=new,flowAfter=copy.deepcopy(new),rect=newrect,source=targetst)
  before=dict(source=dict(st,pose=dict(pose,cover=0 if opened else 1)))
  successor_after=dict(ordinal=40,source=copy.deepcopy(targetst),camera=copy.deepcopy(camera))
  return q,frame,nextframe,before,successor_after,action,successor
 for action,successor in COVER_REFLOWS:
  q,f,n,b,z,a,c=reflow_model(action,successor);yes(lambda:source_cover_reflow(q,f,n,b,z,a,c))
  for mut in ('foreign-row','wrong-height','changed-gap','stale-label','wrong-next-pose','wrong-next-camera','wrong-next-rect'):
   qq,ff,nn,bb,zz,aa,cc=copy.deepcopy((q,f,n,b,z,a,c))
   if mut=='foreign-row':qq['layout']['flow']['rows'][4]['parentCurrent']=False
   if mut=='wrong-height':qq['layout']['flow']['rows'][4]['rect']['height']+=1
   if mut=='changed-gap':
    r=qq['layout']['flow']['rows'][2]['rect'];r['y']+=2;r['bottom']+=2
   if mut=='stale-label':qq['layout']['label']['dataset']={'owner':'foreign'}
   if mut=='wrong-next-pose':nn['source']['pose']=dict(ZERO,stage=1)
   if mut=='wrong-next-camera':nn['cameraMatrix']=[0]*16
   if mut=='wrong-next-rect':nn['rect']=rr(25,220,nn['rect']['width'],nn['rect']['height'])
   no(lambda qq=qq,ff=ff,nn=nn,bb=bb,zz=zz,aa=aa,cc=cc:source_cover_reflow(qq,ff,nn,bb,zz,aa,cc))
 oldrun=dict(id=SECOND_RUN,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 oldjobs=dict(total_count=5,jobs=[dict(j,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for j in SECOND_EXPECTED['jobs']]);oldarts=dict(total_count=5,artifacts=copy.deepcopy(SECOND_EXPECTED['artifacts']))
 yes(lambda:second_meta_values(oldrun,oldjobs,oldarts)==SECOND_MARK)
 no(lambda:second_meta_values(dict(oldrun,conclusion='success'),oldjobs,oldarts))
 bad=copy.deepcopy(oldjobs);bad['jobs'][-1]['conclusion']='success';no(lambda:second_meta_values(oldrun,bad,oldarts))
 bad=copy.deepcopy(oldarts);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:second_meta_values(oldrun,oldjobs,bad))
 thirdrun=dict(id=THIRD_RUN,head_sha=THIRD_HEAD,head_branch=THIRD_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 thirdjobs=dict(total_count=5,jobs=[dict(j,head_sha=THIRD_HEAD,head_branch=THIRD_BRANCH,run_attempt=1)for j in THIRD_EXPECTED['jobs']]);thirdarts=dict(total_count=5,artifacts=copy.deepcopy(THIRD_EXPECTED['artifacts']))
 yes(lambda:third_meta_values(thirdrun,thirdjobs,thirdarts)==THIRD_MARK)
 no(lambda:third_meta_values(dict(thirdrun,conclusion='success'),thirdjobs,thirdarts))
 no(lambda:third_meta_values(dict(thirdrun,head_sha='0'*40),thirdjobs,thirdarts))
 bad=copy.deepcopy(thirdjobs);bad['jobs'][-1]['conclusion']='success';no(lambda:third_meta_values(thirdrun,bad,thirdarts))
 bad=copy.deepcopy(thirdjobs);next(v for v in bad['jobs'][-1]['steps']if v['number']==15)['conclusion']='success';no(lambda:third_meta_values(thirdrun,bad,thirdarts))
 bad=copy.deepcopy(thirdarts);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:third_meta_values(thirdrun,thirdjobs,bad))
 bad=copy.deepcopy(thirdarts);bad['artifacts'][0]['workflow_run']['head_branch']='foreign';no(lambda:third_meta_values(thirdrun,thirdjobs,bad))
 no(lambda:third_meta_values(thirdrun,dict(thirdjobs,total_count=4),thirdarts))

 # Source label V2 full-panel and exact native source line/font custody.
 def modeled_label(theme,split=False):
  bg,ink,rule=LABEL_PALETTE[theme];css=lambda p:'rgb('+', '.join(map(str,p))+')'
  st=dict(fontFamily='"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif',fontSize='14.08px',fontWeight='700',fontStyle='normal',color=css(ink),background=css(bg),position='absolute',display='block',visibility='visible',opacity='1',pointerEvents='none',boxSizing='border-box',padding=['4px','6.4px','4px','6.4px'],border=['1px']*4,borderColor=[css(rule)]*4,rootFontSize='16px',lineHeight='16.896px')
  x=20.3125;y=30.25;w=170;h=26.890625;B=(x,y,x+w,y+h);d=lambda a,b,c,e:dict(x=a,y=b,width=c,height=e,right=a+c,bottom=b+e)
  line=d(x+7.390625,y+5,120,15);m=[dict(char='A',rect=d(line['x'],line['y'],7,15))]
  l=dict(visible=True,style=st,rect=d(x,y,w,h),lines=[line],members=m)
  outer=matte_rgb(theme);im=Image.new('RGB',(240,110),outer)
  if split:
   inner=(x+1,y+1,x+w-1,y+h-1)
   for j in range(math.floor(y),math.ceil(y+h)):
    for i in range(math.floor(x),math.ceil(x+w)):
     a=area_pixel(i,j,B);b=area_pixel(i,j,inner);im.putpixel((i,j),tuple(round((a-b)*r+b*p+(1-a)*e)for r,p,e in zip(rule,bg,outer)))
  else:
   X,Y,U,V=(math.floor(a+.5)for a in B);dr=ImageDraw.Draw(im);dr.rectangle((X,Y,U-1,V-1),fill=rule);dr.rectangle((X+1,Y+1,U-2,V-2),fill=bg)
  im.putpixel((math.ceil(line['x']+2),math.ceil(line['y']+4)),ink)
  return im,l
 for theme in ('light','dark'):
  for split in (False,True):
   im,l=modeled_label(theme,split)
   yes(lambda:label_panel_pixels(im,l,theme)==LABEL_PALETTE[theme][:2])
   yes(lambda:label_line_geometry(l,dict(width=400)))
   yes(lambda:label_style_source(l['style'],l['style'],theme)==LABEL_PALETTE[theme])
   for p in [(24,34),(30,38),(20,30),(60,30)]:
    bad=im.copy();bad.putpixel(p,(255,0,255));no(lambda bad=bad:label_panel_pixels(bad,l,theme))
  im,l=modeled_label(theme)
  for val in ('"Foreign", "Twentieth Century"','"Twentieth Century Fake"','"Twentieth Century", Arial, sans-serif'):
   bad=dict(l['style'],fontFamily=val);no(lambda bad=bad:label_style_source(bad,l['style'],theme))
  no(lambda:label_style_source(l['style'],dict(l['style'],fontWeight='400'),theme))
  no(lambda:label_style_source(dict(l['style'],background='rgb(255,0,255)'),l['style'],theme))
  for axis in ('x','y'):
   q=copy.deepcopy(l);far='right'if axis=='x'else'bottom'
   for z in [*q['lines'],*(m['rect']for m in q['members'])]:z[axis]+=4;z[far]+=4
   no(lambda q=q:label_line_geometry(q,dict(width=400)))
  # Co-forged padding/background leaves original glyph Range intact.
  bad=im.copy();b=l['rect'];r=l['members'][0]['rect']
  for j in range(math.ceil(b['y']),math.floor(b['bottom'])):
   for i in range(math.ceil(b['x']),math.floor(b['right'])):
    if not (math.floor(r['x'])<=i<math.ceil(r['right'])and math.floor(r['y'])<=j<math.ceil(r['bottom'])):bad.putpixel((i,j),(255,0,255))
  no(lambda:label_panel_pixels(bad,l,theme))
 for op,column in [('createObjectURL',271),('revokeObjectURL',642)]:
  O='http://127.0.0.1:4444';stack=f'Error\n    at stack (<anonymous>:6:195)\n    at URL.{op} (<anonymous>:16:{column})\n    at {O}/_astro/GLTFLoader.Model.js:1:4\n    at async Promise.all (index 0)'
  yes(lambda:immediate_blob_vendor(stack,op,O)==(O+'/_astro/GLTFLoader.Model.js',0,3))
  a=stack.splitlines();a.insert(3,'    at foreign (https://example.invalid/foreign.js:1:1)');no(lambda:immediate_blob_vendor('\n'.join(a),op,O))
  no(lambda:immediate_blob_vendor(stack.replace(':6:195',':7:195'),op,O))
  no(lambda:immediate_blob_vendor(stack.replace(f':16:{column}',f':16:{column+1}'),op,O))
 # Exact official prior source packaging RED metadata, never a native PASS.
 priorRun=dict(id=PRIOR_RUN,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,status='completed',conclusion='failure',event='push',run_attempt=1)
 priorJobs=dict(total_count=5,jobs=[dict(q,head_sha=PRIOR_HEAD,head_branch=PRIOR_BRANCH,run_attempt=1)for q in PRIOR_EXPECTED['jobs']])
 priorArts=dict(total_count=5,artifacts=copy.deepcopy(PRIOR_EXPECTED['artifacts']))
 yes(lambda:prior_meta_values(priorRun,priorJobs,priorArts)==PRIOR_MARK)
 no(lambda:prior_meta_values(dict(priorRun,head_sha='0'*40),priorJobs,priorArts));no(lambda:prior_meta_values(dict(priorRun,conclusion='success'),priorJobs,priorArts))
 bad=copy.deepcopy(priorJobs);bad['jobs'][0]['steps'][7]['conclusion']='success';no(lambda:prior_meta_values(priorRun,bad,priorArts))
 bad=copy.deepcopy(priorJobs);bad['jobs'][0]['run_attempt']=2;no(lambda:prior_meta_values(priorRun,bad,priorArts))
 bad=copy.deepcopy(priorArts);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior_meta_values(priorRun,priorJobs,bad))
 bad=copy.deepcopy(priorArts);bad['artifacts'].pop();no(lambda:prior_meta_values(priorRun,priorJobs,bad))
 p=dict(ZERO)
 z=transition(p,'cover');yes(lambda:z['cover']==1)
 o=transition(z,'stage');yes(lambda:abs(o['stage']-math.pi/6)<1e-10)
 a=transition(o,'knob0');yes(lambda:a['knob0']==.58)
 yes(lambda:transition(a,'knob0')['knob0']==-.58)
 yes(lambda:transition(o,'cover')['cover']==0)
 no(lambda:transition(p,'stage'))
 no(lambda:transition(p,'physical process'))
 for k,v in [('cover',True),('cover',-1),('stage',float('nan')),('stage',10),('pressed','key'),('knob0',5)]:no(lambda k=k,v=v:source_pose(dict(p,**{k:v}),True))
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
 no(lambda:source_pose(dict(p,cover=.5),True))
 # Source-shaped native SELECT transition with actual source overview
 # camera matrices and an old redraw before the first target render.
 selectCam=oracle(['--camera','overview',255,460]);selectRect=dict(x=0,y=0,width=255,height=460,right=255,bottom=460);selectLease=dict(x=0,y=0,width=255,height=460,ratio=1,w=255,h=460)
 def select_model(old,new,key):
  def sel(v):return dict(id='scs-doc-asset',tag='SELECT',current=True,value=v,disabled=False,options=[dict(value=a,text=b,disabled=False,selected=a==v)for a,b in ASSET_TEXT])
  def st(v,serial):return dict(asset=v,active='root-'+v,roots={k:dict(uuid='root-'+k,visible=k==v)for k in ASSETS},pose=p,view='overview',serial=serial,generation=0,selected=None,anchor=None,parts={k:dict(uuid='stable-'+k)for k in ('hood','stage','wafer','parking','knob0','knob1','knob2')},lastFrame=copy.deepcopy(selectLease))
  common=dict(documentToken='native-doc',timeOrigin=1000,url='http://127.0.0.1:1234'+ROOT,writes=0)
  camera=dict(selectCam,rect=selectRect,pixelRatio=1,backing=[255,460],scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False)
  x=dict(common,ordinal=10,time=20,source=st(old,2),controls=dict(asset=sel(old)),camera=dict(camera,renderOrdinal=8));z=dict(common,ordinal=40,time=50,source=st(new,4),controls=dict(asset=sel(new)),camera=dict(camera,renderOrdinal=35));a=dict(kind='asset',target=new,key=key)
  rr=[]
  for i,(t,stage)in enumerate((t,stage)for t in ('keydown','input','change','keyup')for stage in ('early','bubble')):
   o=[11,12,13,14,20,30,32,33][i];rr.append(dict(common,ordinal=o,time=o+10,token=10+i//2,id='scs-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,type=t,stage=stage,key=key if t in ('keydown','keyup')else None,selected=sel(old if t=='keydown'else new),source=st(old,2)if i<5 else st(new,4)))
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
 yes(lambda:normalized_font('bold 148px "Twentieth Century", sans-serif')==normalized_font('700 148px "Twentieth Century", sans-serif'))
 for x in ('italic bold 148px "Twentieth Century", sans-serif','600 148px "Twentieth Century", sans-serif','bold 148px "Foreign", sans-serif','bold 148px "Twentieth Century", serif'):no(lambda x=x:normalized_font(x))
 # Exact genuine retained PVD shared source CSSOM/native layout values,
 # used only as modeled semantics; current Parylene must retain its own.
 for v,l,t,x,y in [([307.09374999999994,113.43749999999994],'307.094px','113.438px',307.09375,113.4375),([78.09374999999997,160.3124999999999],'78.0938px','160.312px',78.09375,160.3125),([648.59375,235.9062499999999],'648.594px','235.906px',648.59375,235.90625),([115.09374999999994,150.93749999999997],'115.094px','150.938px',115.09375,150.9375)]:
  yes(lambda:source_label_css_position(dict(left=l,top=t),dict(x=x,y=y),dict(x=0,y=0),v))
 v=[307.09374999999994,113.43749999999994];st=dict(left='307.094px',top='113.438px');bo=dict(x=307.09375,y=113.4375);originBox=dict(x=0,y=0)
 for st0,bo0,v0 in [(dict(st,left='307.09375px'),bo,v),(dict(st,top='113.437px'),bo,v),(st,dict(bo,x=307.109375),v),(st,dict(bo,y=113.453125),v),(st,bo,[float('nan'),v[1]])]:no(lambda st0=st0,bo0=bo0,v0=v0:source_label_css_position(st0,bo0,originBox,v0))
 # Source-shaped actual retained Astro island native import positions,
 # explicitly model-only. Parylene deployed HTML is independently scanned.
 O='http://127.0.0.1:4444';ctx=dict(id=3,auxData=dict(isDefault=True,type='default',frameId='F'));component='/_astro/SiteSearch.Current.js';renderer='/_astro/client.Current.js';rt=dict(sha256='53b6bbda82ae145cfc0fb1941cb035359d1c8b298798339cf53f5a543836ad65',component=dict(line=1,column=4527,endLine=1,endColumn=4569),renderer=dict(line=1,column=4572,endLine=1,endColumn=4581))
 gr=dict(islands=[dict(component=component,renderer=renderer,runtime=rt)],files=[dict(path=ENTRY,edges=[component,renderer])]);T=dict(scripts=[dict(scriptId='9',url=O+ROOT,isModule=False,hash=rt['sha256'],executionContextId=3,executionContextAuxData=ctx['auxData'])])
 def init(col):return dict(type='script',stack=dict(callFrames=[dict(url=O+ROOT,scriptId='9',lineNumber=1,columnNumber=col)]))
 yes(lambda:native_island_import(component,init(4539),gr,T,ctx,O));yes(lambda:native_island_import(renderer,init(4579),gr,T,ctx,O))
 no(lambda:native_island_import(component,dict(type='parser',url=O+ROOT),gr,T,ctx,O));no(lambda:native_island_import(component,init(4579),gr,T,ctx,O));no(lambda:native_island_import('/_astro/Other.js',init(4539),gr,T,ctx,O))
 for k,v in [('hash','0'*64),('executionContextId',99),('isModule',True)]:
  bad=copy.deepcopy(T);bad['scripts'][0][k]=v;no(lambda bad=bad:native_island_import(component,init(4539),gr,bad,ctx,O))
 bad=copy.deepcopy(gr);bad['files'][0]['edges']=[];no(lambda:native_island_import(component,init(4539),bad,T,ctx,O))
 bad=copy.deepcopy(gr);bad['islands'].append(copy.deepcopy(bad['islands'][0]));no(lambda:native_island_import(component,init(4539),bad,T,ctx,O))
 w=E['source']['witness'];vendor=dict(kind='exact-production-pinned-three-canvas-texture',path='/_astro/three.core.Current.js',bytes=375414,sha256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d',referenceVendorSHA256='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d',canvasShape='bdb96a1c63287537ba662ed192db8f1812b620a8d1d9e463be40fcbcd80edcfe',baseShape='23d46e89b20708b5c99d926a2331c2d81a8e335be95dd6de2aa499bac31ef71f');app='/_astro/current.js';site=dict(file=app,labelPaint=dict(textureConstructor=vendor),sourceModule=dict(file=w['url'],sha256=w['sha256'],urlBinding=dict(identifier='e',path=w['url'],origin='window.location.origin',declaration=dict(line=0,column=1,endLine=0,endColumn=70,call='e=new URL("/equipment/03-08/witness.mjs",window.location.origin).href',functionSha256='a'*64)),load=dict(line=0,column=100,endLine=0,endColumn=109,call='import(e)',functionSha256='a'*64)));paths=[app,vendor['path'],w['url']];gr=dict(files=[dict(path=app,edges=paths[1:]),dict(path=vendor['path'],bytes=vendor['bytes'],sha256=vendor['sha256']),dict(path=w['url'],bytes=w['bytes'],sha256=w['sha256'])]);O='http://127.0.0.1:4444';ctx=dict(id=1,auxData=dict(isDefault=True,frameId='F'));T=dict(scripts=[dict(url=O+z,isModule=True,executionContextId=1,executionContextAuxData=ctx['auxData'],hash=vendor['sha256']if z==vendor['path']else w['sha256'])for z in paths[1:]])
 yes(lambda:native_module_proof(T,E['source'],[site,site],gr,paths,O,ctx))
 bad=copy.deepcopy(gr);bad['files'][1]['sha256']='0'*64;no(lambda:native_module_proof(T,E['source'],[site,site],bad,paths,O,ctx))
 no(lambda:native_module_proof(T,E['source'],[site,site],gr,paths[:-1],O,ctx))
 bad=copy.deepcopy(T);bad['scripts'][0]['executionContextId']=99;no(lambda:native_module_proof(bad,E['source'],[site,site],gr,paths,O,ctx))
 for k,a0 in [('origin','window.location.href'),('path','/equipment/03-08/foreign.mjs')]:
  bad=copy.deepcopy(site);bad['sourceModule']['urlBinding'][k]=a0;no(lambda bad=bad:native_module_proof(T,E['source'],[bad,bad],gr,paths,O,ctx))
 bad=copy.deepcopy(site);bad['sourceModule']['load']['call']='import(foreign)';no(lambda:native_module_proof(T,E['source'],[bad,bad],gr,paths,O,ctx))
 bad=copy.deepcopy(T);bad['scripts'][1]['hash']='0'*64;no(lambda:native_module_proof(bad,E['source'],[site,site],gr,paths,O,ctx))
 def frame_model(poses,terminal=True):
  ex=oracle(['--state'],dict(asset='physical',pose=poses,view='overview'));parts={k:dict(q,uuid='uuid-'+k,parent='parent-'+k)for k,q in ex['parts'].items()};src=dict(asset='physical',view='overview',ownerMap=456,roots={k:dict(uuid=k,visible=k=='physical')for k in ASSETS},active='physical',physical='physical',moving=False,motion=None,serial=1,generation=0,target=[0,.64,0],parts=parts,pose=poses,displayPose=poses,relief=None);return src
 for C in (0,1):
  src=frame_model(dict(ZERO,cover=C,stage=math.pi/6 if C else 0,knob0=.58 if C else 0));yes(lambda:source_state(src,E)==src['pose'])
  bad=copy.deepcopy(src);bad['parts']['wafer']['matrix'][12]+=.005;no(lambda:source_state(bad,E))
  bad=copy.deepcopy(src);bad['parts']['hood']['matrix'][13]+=.01;no(lambda:source_state(bad,E))
 # Explicit source actual held-key true model and source moving intermediate.
 src=frame_model(dict(ZERO,pressed='key-0-0'),False)
 ex=oracle(['--state'],dict(asset='physical',pose=src['pose'],view='overview'));r=next(v for v in ex['geometry']if v['action']=='key-0-0')
 src['relief']=dict(key='key-0-0',uuid='source-hit-key',path=r['path'],name=r['name'],position=[-.1505,.001,.015],matrix=r['matrix'],baseZ=.016,stroke=.001)
 yes(lambda:source_state(src,E,False)==src['pose'])
 for k,v in [('stroke',.008),('path',[999]),('matrix',[0]*16)]:
  bad=copy.deepcopy(src);bad['relief'][k]=v;no(lambda bad=bad:source_state(bad,E,False))
 mid=frame_model(dict(ZERO,cover=.5),False);mid['moving']=True;mid['pose']=dict(ZERO);mid['motion']=dict(old=dict(ZERO),next=dict(ZERO,cover=1),start=100,generation=0,duration=1250);yes(lambda:source_state(mid,E,False)==ZERO)
 bad=copy.deepcopy(mid);bad['pose']['cover']=.5;no(lambda:source_state(bad,E,False))
 # All actual source plaque constructor recipes, independent pinned
 # font model, and a source member replacement with original metadata.
 for l in E['states']['physical']['labels']:
  for j,t in enumerate(l['lines']):
   W,H=l['width'],l['height'];size=int(l['font'].split()[1].removesuffix('px'));x,y=W/2,H*(j+.5)/len(l['lines']);f=ImageFont.truetype(FONT,size)
   def rawmask(txt):
    width=max(W,math.ceil(f.getlength(txt))+100);im=Image.new('L',(width,H));ImageDraw.Draw(im).text((width/2,y),txt,font=f,fill=255,anchor='mm');return im
   def qmask(txt):
    raw=rawmask(txt);scale=min(1,.94*W/f.getlength(txt));return raw.transform((W,H),Image.Transform.AFFINE,(1/scale,0,raw.width/2-x/scale,0,1,0),resample=Image.Resampling.BILINEAR)
   raw=rawmask(t);box=raw.point(lambda v:255 if v>=96 else 0).getbbox();mt=[raw.width/2-box[0],box[2]-raw.width/2,y-box[1],box[3]-y];adv=f.getlength(t);q=qmask(t)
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
 need(dict(positive=positive,negative=negative)==SELFTEST_RECEIPT,'exact current modeled native QA receipt counts')
 print(json.dumps(dict(positive=positive,negative=negative)))
def read_json_string(s):return json.loads(s,object_pairs_hook=unique_pairs)
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-second-meta',type=pathlib.Path);p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-third-meta',type=pathlib.Path);p.add_argument('--prior-third-root',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),sort_keys=True));return
 if a.prior_second_meta:print(json.dumps(second_metadata(a.prior_second_meta),sort_keys=True));return
 if a.prior_third_meta:print(json.dumps(third_metadata(a.prior_third_meta),sort_keys=True));return
 need(a.prior_root and a.prior_second_root and a.prior_third_root,'exact immutable first second third official raw failure roots')
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);prior=prior_raw(a.prior_root,common);second=second_raw(a.prior_second_root,common);third=third_raw(a.prior_third_root,common)
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'parylene-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('parylene-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.parylene.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=prior,priorSecond=second,priorThird=third,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual deposition process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
