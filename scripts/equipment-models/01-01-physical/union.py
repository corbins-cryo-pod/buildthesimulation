"""Focused CAD console documentary physical native source proof, restricted planar layout only."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zipfile
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/01-01/review/';ENTRY=ROOT+'index.html';DOC='cad-model'
SOURCE='5e12543cabf9b871e1fc46f56d1831a272dfed20';SOURCE_TREE='e286cf9dfc864102e11247f43fddd5ae7d8e9ead'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-01-01-cad-physical-fifth-5e1254'
SCAN_RECEIPT={'positive':5,'negative':18};BROWSER_RECEIPT={'positive':25,'negative':27};SELFTEST_RECEIPT={'positive':37,'negative':153}
ASSETS=('enhanced','direct','history')
ASSET_TEXT=[('enhanced','Detailed original-design reconstruction'),('direct','Original metric Mk I (unchanged)'),('history','Historical installed Palace model (unchanged)')]
LAYOUT='/equipment/01-01/layout.mjs'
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
def span_contains(site,line,col,full=False):
 prefix='call'if full else '';start=(site['callLine'],site['callColumn'])if full else(site['line'],site['column']);end=(site['callEndLine'],site['callEndColumn'])if full else(site['endLine'],site['endColumn']);return start<=(line,col)<end
def parsed_script(T,ctx,url,digest,module,scriptId=None):
 need(type(T)is dict and type(ctx)is dict and type(ctx.get('auxData'))is dict and ctx['auxData'].get('isDefault')is True and ctx['auxData'].get('type')=='default'and isinstance(ctx['auxData'].get('frameId'),str)and bool(ctx['auxData']['frameId'])and re.fullmatch(r'[0-9a-f]{64}',digest) is not None,'exact current default native context and independently derived source script digest')
 rows=[q for q in T['scripts']if q.get('scriptId')==scriptId]if scriptId is not None else[q for q in T['scripts']if q.get('url')==url and q.get('executionContextId')==ctx['id']and q.get('isModule')is module]
 need(len(rows)==1,'exact unique native current parsed source script ID')
 q=rows[0];need(type(q.get('scriptId'))is str and q['scriptId'] and q['url']==url and q['executionContextId']==ctx['id'] and q['executionContextAuxData']==ctx['auxData'] and q['isModule']is module and q['hash']==digest,'actual current native parsed script hash/source bytes and exact default context auxiliary identity');return q
def inline_script_hash(html,site):
 raw=html.encode('utf-16-le');a,b=site['scriptRawStart'],site['scriptRawEnd'];need(type(a)is int and type(b)is int and 0<=a<b<=len(raw)//2,'exact parse5 UTF16 source script raw range')
 body=raw[2*a:2*b].decode('utf-16-le').encode('utf-8');need(len(body)==site['scriptBytes']and SHA(body)==site['scriptSha256'],'exact independently rebuilt whole root inline script raw extent/hash');return site['scriptSha256']
def transport_owner(r,R,dist,origin,sites,graph,T=None,ctx=None):
 path,query=observed_path(r['url'],origin);kind=r['type'];init=r['initiator'];need(type(init)is dict and type(kind)is str,'actual typed native initiator/resource')
 allowed={'/styles/theme.css':'v=2','/scripts/theme.js':'v=3'};need(query==allowed.get(path,''),'exact finite source publication query')
 parents={v['url']:v for v in R.values()};need(len(parents)==len(R),'exact unique current document source request URLs')
 def parent(url,kinds):
  need(url in parents and parents[url]['type']in kinds,'exact actual same-document observed source resource owner');p,_=observed_path(url,origin);f=dist/p.lstrip('/');need(f.is_file(),'exact actual admitted parent bytes');return f.read_text(encoding='utf8')
 root=origin+ROOT
 def literal(text,p):return any(x in text for x in ('"'+p+'"',"\x27"+p+"\x27",'"./'+p.split('/')[-1]+'"',"\x27./"+p.split('/')[-1]+"\x27",'"'+p.split('/')[-1]+'"',"\x27"+p.split('/')[-1]+"\x27"))
 if path==ENTRY:need(kind=='Document'and init['type']=='other'and r['url']==root,'exact current root document');return
 if path=='/favicon.ico':need(kind=='Other'and init['type']=='other','exact site icon native request');return
 if kind=='Stylesheet':
  need(path.startswith('/styles/')or path.startswith('/_astro/')and path.endswith('.css'),'exact current source stylesheet class');need(init['type']=='parser'and init['url']==root and literal(parent(root,{'Document'}),urllib.parse.urlsplit(r['url']).path+('?' + query if query else '')),'actual source current declared HTML stylesheet')
 elif kind=='Font':
  need(path.startswith('/fonts/')and path.endswith(('.otf','.ttf','.woff','.woff2'))and init['type']=='parser','exact source native font class');css=parent(init['url'],{'Stylesheet'});need(path in css or path.split('/')[-1]in css,'actual current source stylesheet font-face URL')
 elif kind=='Script':
  need(path in ('/scripts/theme.js','/scripts/viewer-theme.js',LAYOUT)or path.startswith('/_astro/')and path.endswith('.js'),'exact current finite source script class')
  if init['type']=='parser':need(init['url']==root and literal(parent(root,{'Document'}),path+('?' + query if query else '')) and path in graph['roots'],'actual current declared HTML source script')
  else:
   need(init['type']=='script','actual native source script import')
   frames=init.get('stack',{}).get('callFrames',[]);q=frames[0]if frames else init;owner=q['url']
   if owner==root:
    html=parent(root,{'Document'});v=[e for e in graph['inlineImports']if e['path']==path and (span_contains(e,q['lineNumber'],q['columnNumber'])or e['kind']=='layout'and (q['lineNumber'],q['columnNumber'])==(e['assignment']['line'],e['assignment']['column']))];need(len(v)==1 and frames and type(q.get('scriptId'))is str and q['scriptId'],'actual root inline original CAD layout or exact finite Astro island lexical import span')
    parsed_script(T,ctx,root,inline_script_hash(html,v[0]),False,q['scriptId'])
   else:
    parent(owner,{'Script'});op,oq=observed_path(owner,origin);need(not oq,'exact queryless native compiled module owner');owners=[z for z in graph['files']if z['path']==op and path in z['edges']];need(len(owners)==1,'exact one admitted independent compiled parent module');z=owners[0];v=[e for e in z['edgeSites']if e['path']==path and (span_contains(e,q['lineNumber'],q['columnNumber'])or span_contains(e,q['lineNumber'],q['columnNumber'],True))];need(len(v)==1,'actual exact same-document observed module static/dynamic literal source edge and source coordinate')
    body=(dist/op.lstrip('/')).read_bytes();need(len(body)==z['bytes']and SHA(body)==z['sha256'],'exact independently rebuilt module parent bytes');need(not frames or type(q.get('scriptId'))is str and q['scriptId'],'actual native dynamic import immediate parsed script ID')
    parsed_script(T,ctx,owner,z['sha256'],True,q['scriptId']if frames else None)
 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx);site=sites[0]['assetFetch'];need(path in SOURCE_ASSET_PATHS and ownerPath==site['file'] and all(v['assetFetch']==site for v in sites) and span_contains(site,top['lineNumber'],top['columnNumber']),'actual exact native source pinned original asset default-Fetch lexical call')
 else:need(False,'unexpected actual current native resource type')
SOURCE_ASSET_PATHS={'/equipment/01-01/mask-console.glb','/simulations/crystal-palace/working-models/01-01.glb.gz'}
def script_location(url,line,column,R,dist,origin,T,ctx,scriptId=None):
 parents=[v for v in R.values()if v['url']==url and v['type']=='Script'];need(len(parents)==1,'actual same-document requested script source owner')
 path,_=observed_path(url,origin);f=dist/path.lstrip('/');need(f.is_file(),'actual admitted native script body')
 if scriptId is not None:
  parsed_script(T,ctx,url,SHA(f.read_bytes()),True,scriptId)
 need(type(line)is int and line>=0 and type(column)is int and column>=0,'exact typed native source location')
 lines=f.read_text().split('\n');need(line<len(lines),'actual source line');units=lines[line].encode('utf-16-le');need(2*column<len(units),'actual source UTF16 column')
 return path,units[2*column:].decode('utf-16-le')
def fetch_top(init,R,dist,origin,T,ctx):
 stack=init.get('stack',{}).get('callFrames',[]);need(init.get('type')=='script'and type(stack)is list and stack,'actual immediate source native Fetch')
 top=stack[0];need(type(top.get('scriptId'))is str and top['scriptId'],'actual immediate native source parsed script ID')
 path,call=script_location(top['url'],top['lineNumber'],top['columnNumber'],R,dist,origin,T,ctx,top['scriptId'])
 return top,path,call
def stack_vendor(stack,operation,R,dist,origin,T,ctx):
 # Actual immediate native source frame, never a valid lower frame after an unadmitted URL.
 url,l,c=stack_first(stack,origin)
 seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual parsed current default source vendor Blob module')
 path,call=script_location(url,l,c,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx,downloads,sites):
 need(len(source['embedded'])==1 and len(N['blobs'])==1+len(downloads),'exact one historical source PNG and exact native exported Blob roster')
 out={}
 for e in source['embedded']:
  rows=[b for b in N['blobs']if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
  need(len(rows)==1,'exact native original historical PNG body identity');b=rows[0];need(e['mimeType']=='image/png'and b['type']==e['mimeType'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx);out[b['blobURL']]=('source-embedded-png-'+e['sha256'],data,'image')
 for d in downloads:
  bs=[b for b in N['blobs']if b['blobURL']==d['url']];need(len(bs)==1,'actual native download same exact Blob URL');b=bs[0];data=base64.b64decode(b['base64'],validate=True);need(b['type']==('application/json'if d['control']=='report'else'application/octet-stream')and b['documentURL']==b['url']==origin+ROOT and d['url'].startswith('blob:'+origin+'/')and len(data)==b['size']==d['bytes'] and SHA(data)==b['sha256']==d['sha256']and len(b['revocations'])==1,'actual exact current native/export Blob bytes and MIME');stack_span(b['stack'],sites[0]['exportBlob'],origin)
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal'] and b['ordinal']<b['resolvedOrdinal'],'actual source export native Blob created and revoked once');out[b['blobURL']]=('source-export-blob-'+b['sha256'],data,'export')
 need(len(out)==len(N['blobs']),'actual complete native original and export Blob roster');return out
def texture_constructor_graph(sites,graph,dist,origin,T,ctx,R):
 p=sites[0]['planPaint']['textureConstructor'];need(all(q['planPaint']['textureConstructor']==p for q in sites)and p['kind']=='production-three-canvas-texture'and p['canvasShape']=='bdb96a1c63287537ba662ed192db8f1812b620a8d1d9e463be40fcbcd80edcfe'and p['baseShape']=='23d46e89b20708b5c99d926a2331c2d81a8e335be95dd6de2aa499bac31ef71f'and p['referenceVendorSHA256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d'and re.fullmatch(r'/_astro/three\.core\.[A-Za-z0-9_-]+\.js',p['path']),'exact source scanner current production CanvasTexture and true Texture canonical constructor receipt')
 v=[r for r in graph['files']if r['path']==p['path']];owner=[r for r in graph['files']if r['path']==sites[0]['file']];need(len(v)==len(owner)==1 and p['path']in owner[0]['edges']and v[0]['bytes']==p['bytes']and v[0]['sha256']==p['sha256']and any(q['path']==p['path']and q['kind']=='ImportDeclaration'for q in owner[0]['edgeSites']),'exact independently scanned direct current source vendor import graph identity')
 raw=(dist/p['path'].lstrip('/')).read_bytes();need(len(raw)==p['bytes']and SHA(raw)==p['sha256']and len([r for r in R.values()if r['url']==origin+p['path']and r['type']=='Script'])==1,'actual current native vendor observed independent source exact body')
 parsed_script(T,ctx,origin+p['path'],p['sha256'],True)
def transport_check(T,N,source,sites,graph,dist,root,origin,downloads):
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
  parsed_script(T,ctx,origin+s['file'],s['sha256'],True,sid)
  need(loc['lineNumber']==s['line']==s['endLine']and s['column']<=loc['columnNumber']<s['endColumn']and x['actualBytes']==s['bytes']and x['actualSha']==s['sha256']and T['scriptSources'][sid]=={'bytes':s['bytes'],'sha':s['sha256']}and json.loads(x['bindingJSON'],object_pairs_hook=unique_pairs)==x['binding'],'exact actual emitted source AST site and lossless lexical grant')
 need(set(T['scriptSources'])=={x['location']['scriptId']for x in wire},'exact source script byte grants')
 R=T['requests'];P=T['responses'];Z=T['finished'];B=T['bodies'];S=T['serverBodies'];need(set(R)==set(P)==set(Z)==set(B)==set(S)and R,'complete actual native request/response/finish/body accounting')

 texture_constructor_graph(sites,graph,dist,origin,T,ctx,R)
 for d in N['digests']:
  u,l,c=stack_first(d['stack'],origin);seen=[q for q in T['scripts']if q['url']==u and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual native original source digest current parsed default module');path,call=script_location(u,l,c,R,dist,origin,T,ctx,seen[0]['scriptId']);need(path==sites[0]['assetFetch']['file']and re.match(r'(?:crypto\.subtle\.)?digest\((?:"SHA-256"|\x27SHA-256\x27),',call),'actual immediate native exact original source SHA-256 call')
 embedded=embedded_blob(N,source,R,dist,origin,T,ctx,downloads,sites);ids=[];paths=[];blobRequests=[]
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   path,data,kind=embedded[r['url']]
   if kind=='image':
    need(r['type']=='Fetch'and b['representation']=='base64','actual native original historical image Fetch');top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch');blobRequests.append(r['url'])
   else:need(r['type']in ('Other','Document','Fetch')and r['url'] in {d['url']for d in downloads},'exact native source export download Blob request only')
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==1 and set(blobRequests)=={k for k,v in embedded.items()if v[2]=='image'}and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS)and paths.count(LAYOUT)==1,'exact native current original source fetches, historical PNG and public restricted source module')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def rgb(x):
 if x.startswith('#'):return tuple(bytes.fromhex(x[1:]))
 a=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*1(?:\.0+)?)?\)',x);need(a is not None,'exact source RGB');return tuple(map(int,a.groups()))
def stack_first(stack,origin):
 need(type(stack)is str,'actual native source stack')
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?((?:https?://|blob:https?://)[^()\s]+):([0-9]+):([0-9]+)\)?\s*',line)
  if m:
   need(m[1].startswith(origin+'/'),'actual immediate native source stack rejects foreign current URL')
   return m[1],int(m[2])-1,int(m[3])-1
  # The only unqualified frames before the source call are native init-script wrappers.
  need(not re.search(r'(?:https?://|blob:)',line),'actual anchored native V8 source frame, not a URL mention')
 need(False,'exact anchored native current first source module stack')
def stack_span(trace,site,origin):
 url,l,c=stack_first(trace,origin);need(url==origin+site['file']and span_contains(site,l,c),'actual immediate source stack exact current source lexical site')
@functools.lru_cache(maxsize=64)
def source_oracle(asset,pressed,view):return oracle(['--state'],dict(asset=asset,pose=pressed,view=view))
def expected(s):return source_oracle(s['asset'],s['pressed'],s['view'])
@functools.lru_cache(maxsize=64)
def layout_oracle(journal):return oracle(['--layout'],dict(actions=json.loads(journal)))
def layout_expected(journal):return layout_oracle(json.dumps(journal,separators=(',',':')))
def source_state(s,E,stable=True):
 need(s['asset']in ASSETS and s['view']in E['views'] and s['ownerMap']==E['counts'][s['asset']]['meshes']and isinstance(s['active'],str)and s['active'] and isinstance(s['enhanced'],str)and s['enhanced']and (s['active']==s['enhanced'])is(s['asset']=='enhanced'),'exact current source attached physical/original owner map identity')
 need(type(s['revision'])is int and s['revision']>=0 and type(s['layoutRevision'])is int and s['layoutRevision']>=0 and type(s['loading'])is bool and s['pressed'] in (None,*E['actions'])and (s['pressed']is None or s['asset']=='enhanced'),'exact source finite physical and restricted session state')
 if stable:need(not s['loading']and s['pressed']is None,'actual terminal stable physical control pose')
 need(s['chosen'] in {p['id']for p in E['states'][s['asset']]['parts']}and len(s['target'])==3 and all(num(v)for v in s['target']),'actual exact current selected source component and camera target')
 a=s['layout'];need(set(a)=={'layout','layer','loaded','result'}and a['loaded']is True and set(a['layer'])=={'pads','traces','outline'}and all(type(v)is bool for v in a['layer'].values()),'actual exact source rectangular layout state')
 intact=E['layout']['initial']['state']['layout'];opened=E['layout']['open']['state']['layout'];need(a['layout']==intact or a['layout']==opened,'actual exact restricted source intact/open or original admitted file shape')
 ref=E['layout']['intact'if a['layout']==intact else'open']['state']['result']
 need(a['result'] is None or a['result']==ref,'actual exact restricted original layout continuity/spacing result')
 need(s['example']in ('intact','open',None) and (s['example']is None or (s['example']=='intact')is(a['layout']==intact)),'actual exact source example identity')
 w=E['states']['enhanced']['controlPoses']if s['pressed']is None else E['controlStates'][s['pressed']];v=s['controlPoses'];need(set(v)==set(w)==set(E['actions']),'actual complete exact source three dry key mechanisms')
 for k,q in v.items():
  need(type(q['cap'])is str and q['cap']and type(q['moving'])is str and q['moving'] and q['cap']!=q['moving'],'actual retained cap and moving group identity')
  for a in ('localY','capMatrix','springScaleY'):exact(q[a],w[k][a],'actual exact source independently reconstructed dry physical cap/spring '+k+' '+a)
 return s
def canonical_normal(r,w,E):
 p=E['normalProof'];raw=r['normalRaw'];a=base64.b64decode(raw['base64'],validate=True);need(len(a)==raw['bytes']==r['normal']['bytes']==14916 and SHA(a)==raw['sha256']==r['normal']['sha256']and r['normal']['count']==1243 and r['normal']['itemSize']==3 and len(a)//4==p['words'],'actual full retained source native Float32 normal words before canonical analytic near-zero')
 v=bytearray(a)
 for i in range(p['wordStart'],p['wordEnd']+1,p['wordStep']):
  x=struct.unpack_from('<f',a,4*i)[0];need(num(x)and abs(x)<=p['maximumAbsolute'],'actual exact source near-zero analytic normal X only');struct.pack_into('<I',v,4*i,0)
 need(SHA(v)==w['normal']['sha256']==p['canonicalSHA256'],'all other source native normal words exact and only exact analytic zero range canonicalized')
def current_texture_upload(g,row,p,N):
 s=g['source'];plans=[q for q in N['plans']if q['completedOrdinal']<g['ordinal']];need(plans and p['planOrdinal']==plans[-1]['ordinal']and p['version']==len(plans),'exact current source CanvasTexture version equals complete native source plan prefix, including off-frustum')
 result=oracle(['--frustum'],dict(asset=s['asset'],pose=s['pressed'],camera=g['camera']));need(result['path']==row['path']and result['name']==row['name']=='LIVE_PLAN_SURFACE'and result['frustumCulled']is p['frustumCulled']is True and type(result['intersects'])is bool,'independent r182 current source CRT frustum culling under actual native camera and geometry')
 uploads=[q for q in N['planUploads']if q['mapUUID']==p['mapUUID'] and q['mapVersion']==p['version'] and q['planOrdinal']==p['planOrdinal'] and q['afterOrdinal']<g['ordinal']]
 if not g['camera']['nativeLost'] and result['intersects']:need(uploads,'actual currently visible source CRT same native source texture plan uploaded before healthy geometry')
 return result['intersects']
def geometry_check(g,E,N,history,maps):
 s=g['source'];source_state(s,E);e=expected(s);rows=g['meshes'];want=e['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows)and g['labels']==[],'complete unique current source actual mesh/path roster')
 parents={():s['active']};reverse={s['active']:()};by={tuple(r['path']):r for r in rows};ids={r['uuid']for r in rows}
 for r,w in zip(rows,want):
  special=s['asset']=='enhanced'and r['name']=='Keyboard external service lead'and r['path']==[65]
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):
   if special and k=='normal':canonical_normal(r,w,E)
   else:exact(r[k],w[k],'exact native source indexed mesh '+w['name']+' '+k)
  need(('normalRaw'in r)is special,'only exact keyboard service lead native raw normal exception')
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==by[pa]['uuid']if pa in by else pid not in ids),'actual exact current native mesh parent graph');parents[pa]=pid;reverse[pid]=pa
  key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same native source object and parent identity across exact asset and control pose')
  if r['name']=='LIVE_PLAN_SURFACE':
   need(s['asset']=='enhanced'and r['owner']=='screen','actual exact source CRT live plan mesh owner');p=r['livePlan'];need(p['sameCanvas']is True and p['canvasTexture']is True and type(p['mapUUID'])is str and p['mapUUID'] and type(p['version'])is int and p['version']>0 and p['planOrdinal'] in {q['ordinal']for q in N['plans']},'actual same native source map canvas, genuine CanvasTexture and current plan version')
   need(maps.setdefault('uuid',p['mapUUID'])==p['mapUUID'],'actual persistent same source CRT texture object')
   current_texture_upload(g,r,p,N)
  else:need('livePlan'not in r,'actual source live plan only exact CRT mesh')
 for k,p in s['controlPoses'].items():
  maps.setdefault('control-'+k,(p['cap'],p['moving']));need(maps['control-'+k]==(p['cap'],p['moving']),'actual same physical source key cap and moving group across all views')
 if s['asset']=='enhanced':
  for k,w in e['controlPoses'].items():
   need(by[tuple(w['capPath'])]['uuid']==s['controlPoses'][k]['cap']and by[tuple(w['capPath'])]['owner']==k,'actual same native source control cap mesh exact independent path')
def camera_named(c,view,E=None):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height']]);
 if E is not None:exact(c['target'],E['views'][view]['target'],'actual independently declared source named OrbitControls target')
 for k in ('matrix','projection','inverse','position','fov','aspect','near','far','zoom'):exact(c[k],w[k],'actual exact independently fitted source named perspective camera '+k)
def camera_check(c,s,f,held=False,initial=False):
 need(all(c[k]==v for k,v in s.items()),'exact same native camera duplicate current source state');need(c['currentCanvas']is True and c['scene']==f['scene']and c['camera']==f['camera']and c['context']==f['context']==1 and c['active']==s['active']and c['renderOrdinal']==f['ordinal']and c['near']==.003 and c['far']==12 and 0<c['fov']<135 and c['zoom']>0 and c['pixelRatio']==1 and all(num(v)for v in c['matrix']+c['projection']+c['inverse']),'actual current native perspective renderer/camera')
 need(c['backing']==f['backingAfter'] and near(c['matrix'],f['cameraMatrix'])and near(c['projection'],f['projection']),'actual current camera and exact last real completed native frame backing')
 r=c['rect'];q=f['rect']
 if r['height']==0:need(held and r['width']==q['width'],'actual zero-sized source holds unchanged previous backing');return
 need(rect(r)and [r['width'],r['height']]==[q['width'],q['height']]and c['backing']==[math.floor(r[k])for k in ('width','height')]and near(c['aspect'],r['width']/r['height']),'exact actual current perspective canvas/backing/aspect')
 if r!=q:
  scroll=all(abs(r[k]+c['scroll'][i]-q[k]-f['scroll'][i])<=1e-8 for i,k in enumerate(('x','y')))
  need(scroll or initial and r['x']==q['x']and c['scroll']==f['scroll'],'exact current native scroll or first source document layout translation')
 if not held:need(f['source']['active']==s['active']and f['source']['pressed']==s['pressed']and f['source']['layout']==s['layout']and f['source']['layoutRevision']==s['layoutRevision'],'actual latest completed current source physical and layout frame')
def source_claim(s,E):
 e=expected(s);p=next(x for x in e['parts']if x['id']==s['chosen']);return p['label']+(' · linked source layout action on native physical tap.'if s['asset']=='enhanced'and s['chosen']in E['actions']else' · passive physical inspection.')
def source_title_overflow(l):
 t=l['title'];w=l['root']['client'][0];r=t['rect'];narrow=l['viewport'][0]<=680;need(t['current']is True and t['tag']=='H1'and t['text']=='CAD and mask workstation'and (not narrow or t['overflowWrap']=='anywhere'and t['minWidth']=='0px')and type(t['overflowWrap'])is str and type(t['minWidth'])is str and rect(r)and 0<=r['x']<r['right']<=w and type(t['clientWidth'])is int and type(t['scrollWidth'])is int and 0<t['scrollWidth']<=t['clientWidth'],'actual current route-specific source title native horizontal containment')
 a=t['textRects'];need(a and all(rect(q)and r['x']-.015625<=q['x'] and q['right']<=r['right']+.015625 and q['x']>=-.015625 and q['right']<=w+.015625 for q in a),'actual native source title text line Range horizontal containment, including narrow wrapping')
 z=l['overflows'];need(type(z)is list and len({tuple(q['path'])for q in z})==len(z),'actual current HTML overflowing-element census unique DOM paths')
 for q in z:
  p=q['rect'];need(ints(q['path'])and q['path'] and all(v>=0 for v in q['path'])and rect(p)and type(q['clientWidth'])is int and type(q['scrollWidth'])is int and (p['x']<0 or p['right']>w or q['scrollWidth']>q['clientWidth'])and q['tag']!='H1','actual explicit native overflowing-element receipt (route title cannot appear), no hidden root overflow waiver')
def snapshot_check(q,E,N,viewport,initial=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics'];held=q['hidden']or g['nativeLost']or c['rect']['height']==0
 need(q['theme']in ('light','dark')and q['writes']==0 and q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin'],'actual current source native document and no product writes')
 need(l['viewport']==list(viewport)and l['scroll'][0]==0 and 0<l['root']['client'][0]<=viewport[0]and l['root']['scroll'][0]<=l['root']['client'][0]and l['body']['scroll'][0]<=l['body']['client'][0],'actual source no horizontal document overflow');source_title_overflow(l)
 a,o,d,m=l['article'],l['owner'],l['canvas'],l['map'];need(a['id']=='cad-physical'and a['current']is True and o['id']=='cad-viewport'and o['current']is True and d['id']==DOC and d['current']is True and m['id']=='cad-map'and m['current']is True and inside(o['rect'],a['rect'],.001)and inside(m['rect'],a['rect'],.001)and (held or inside(d['rect'],o['rect'],.001)),'actual source current article/current owned native 3D and plan canvas')
 need(c['rect']==d['rect'],'actual current native camera CSS rectangle');fs=[f for f in N['frames']if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['bad']==0 and g['context']==1 and g['nativeLost']is c['nativeLost'],'actual complete current latest native render receipt');camera_check(c,s,fs[-1],held,initial)
 ctrl=q['controls'];op=ctrl['asset'];need(op['id']=='cad-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(v['value'],v['text'])for v in op['options']]==ASSET_TEXT and all(v['selected']is(v['value']==s['asset'])and v['disabled']is False for v in op['options'])and op['disabled']is held,'actual current exact source asset selector readiness')
 e=expected(s);p=ctrl['part'];need(p['id']=='cad-part'and p['tag']=='SELECT'and p['current']is True and p['value']==s['chosen']and p['disabled']is held and [(v['value'],v['text'])for v in p['options']]==[(v['id'],v['label'])for v in e['parts']]and all(v['selected']is(v['value']==s['chosen'])and v['disabled']is False for v in p['options']),'actual exact current source physical part selector')
 need([v['view']for v in ctrl['views']]==list(E['views'])and all(v['current']is True and v['disabled']is held for v in ctrl['views']),'actual exact source named camera control roster')
 need(ctrl['partStatus']==source_claim(s,E),'actual truthful current source selected physical component caption')
 a=s['layout'];buttons=ctrl['buttons'];need(set(buttons)=={'pads','traces','outline','check','gap','reset','export','report'}and all(v['id']=='cad-'+k and v['tag']=='BUTTON'and v['current']is True and v['disabled']is(k=='report'and a['result']is None)for k,v in buttons.items()),'actual independent source restricted layout tools readiness')
 for k,n in [('pads','contacts'),('traces','routing'),('outline','outline')]:need(buttons[k]['text']==('Hide 'if a['layer'][k]else'Show ')+n and buttons[k]['pressed']==str(a['layer'][k]).lower(),'actual exact source current layer caption')
 need(buttons['gap']['text']==('Restore intact example'if s['example']=='open'else'Replace with disconnected example'),'actual exact current restricted source example control')
 title={'enhanced':'Original-design detailed console · live CRT and three source action keys · virtual dry inspection.','direct':'Exact original metric Mk I preserved · passive reference only.','history':'Exact historical installed Palace asset preserved · passive reference only.'}[s['asset']]
 if q['hidden']:title='Document hidden · physical inspection parked.'
 elif g['nativeLost']:title='Graphics held · layout panel remains available.'
 need(ctrl['status']==title,'actual truthful current physical source status, no real fabrication claim')
 p=a['layout'];need(ctrl['specimen']==p['sampleId']+' · '+format(p['dbuUm'],'g')+' µm/DBU · source revision '+str(p['revision'])+' · session change '+str(s['layoutRevision']),'actual exact current restricted layout caption')
 result=a['result'];msg='Run the restricted design-rule and continuity check.'if result is None else ' '.join(result['findings'])if result['findings']else'PASS · '+' and '.join(result['contactIds'])+' connected · '+format(result['spacingDbu'],',')+' DBU / '+format(result['spacingUm'],'.3f')+' µm spacing.'
 need(ctrl['result']==msg,'actual exact restricted planar source check result caption')
 need(l['planOrdinal'] in {p['ordinal']for p in N['plans']} and ctrl['file']['current']is True,'actual current source native plan and source file input')

FONT=HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf'
def plan_spec(s):
 p=s['layout'];b=p['outline'];k=min(620/(b[2]-b[0]),305/(b[3]-b[1]));X=lambda x:360+(x-(b[2]+b[0])/2)*k;Y=lambda y:220.5-(y-(b[1]+b[3])/2)*k
 out=[('fillRect',[0,0,720,450],'#102c27',None),('fillText',['RESTRICTED PLAN / '+p['sampleId'],24,29,672],'#b0d8ab',(700,20)),('fillText',['DBU '+format(p['dbuUm'],'g')+' µm  ·  CONTACTS '+str(len(p['pads'])),24,55,672],'#b0d8ab',(400,17))]
 for key,shapes in [('outline',[{'bounds':b}]),('traces',p['traces']),('pads',p['pads'])]:
  if not s['layer'][key]:continue
  for m in shapes:
   a=m['bounds'];q=[X(a[0]),Y(a[3]),(a[2]-a[0])*k,(a[3]-a[1])*k];col='#79b58b'if key=='traces'else'#d8a95c'
   out.append(('strokeRect'if key=='outline'else'fillRect',q,'#84a887'if key=='outline'else col,None))
   if key=='pads':out.append(('fillText',[m['id'],q[0],q[1]-7,680],col,(400,17)))
 r=s['result'];col='#efa381'if r and r['findings']else'#b7ddac';t='CHECK NOT RUN'if not r else'CHECK FINDINGS · '+str(len(r['findings']))if r['findings']else'CHECK PASS · '+format(r['spacingUm'],'.3f')+' µm'
 out.extend([('fillText',[t,24,396,672],col,(700,18)),('fillText',['ILLUSTRATIVE RECTANGULAR WITNESS / NOT A FABRICATION FILE VALIDATION',24,425,672],col,(400,15))]);return out
def font_css(value,weight,size):
 a=re.fullmatch(r'(?:(normal|bold|400|700) )?'+str(size)+r'px "Twentieth Century", sans-serif',value)
 return a is not None and (700 if a.group(1)in('bold','700')else 400)==weight
def blend(pixel,bg,ink,tol=3):
 v=[(i-b)for b,i in zip(bg,ink)];den=sum(x*x for x in v);a=0 if not den else sum((p-b)*x for p,b,x in zip(pixel,bg,v))/den
 return a if -.02<=a<=1.02 and max(abs(p-b-a*x)for p,b,x in zip(pixel,bg,v))<=tol else -1
def plan_background(x,y):
 if y%20==0:return rgb('#1a3a32'if y%80 else'#294b40')
 if x%20==0:return rgb('#1a3a32'if x%80 else'#294b40')
 return rgb('#102c27')
def plan_pixel_base(spec,x,y,before=None):
 bg=plan_background(x,y)
 for k,a,col,f in spec[3:before]:
  if k=='fillRect'and a[0]<=x+.5<a[0]+a[2]and a[1]<=y+.5<a[1]+a[3]:bg=rgb(col)
  if k=='strokeRect'and a[0]-.5<=x+.5<=a[0]+a[2]+.5 and a[1]-.5<=y+.5<=a[1]+a[3]+.5 and min(abs(x+.5-a[0]),abs(x+.5-a[0]-a[2]),abs(y+.5-a[1]),abs(y+.5-a[1]-a[3]))<=.5:bg=rgb(col)
 return bg
def plan_spacing(op,viewport):
 q=op['spacing'];size=20 if viewport[0]<=680 else 22;spacing=-.025*size;value='-0.5px'if size==20 else'-0.55px'
 need(q['viewport']==list(viewport)and q['canvasFontSize']==str(size)+'px'and q['canvasLetterSpacing']==value and q['contextLetterSpacing']in ('0px',value)and re.fullmatch(r'(?:"TeX Gyre Schola"|TeX Gyre Schola),\s*(?:"Times New Roman"|Times New Roman),\s*serif',q['canvasFontFamily'])is not None,'actual native source Canvas inherited publisher CSS letter spacing and exact computed style (explicit context value retained)')
 return spacing
def tight_ink(ft,text,spacing):
 ext=[]
 for j,ch in enumerate(text):
  if ch.isspace():continue
  mask,off=ft.getmask2(ch,mode='L',anchor='ls');b=mask.getbbox();need(b is not None,'exact nonempty pinned source native glyph ink');x=ft.getlength(text)-ft.getlength(text[j:])+spacing*j;ext.append((x+b[0]+off[0],b[1]+off[1],x+b[2]+off[0],b[3]+off[1]))
 need(ext,'exact independent source composed nonempty text ink');return min(v[0]for v in ext),min(v[1]for v in ext),max(v[2]for v in ext),max(v[3]for v in ext)
def source_ascent_offset(text,size):
 known={('RESTRICTED PLAN / RECT_PAIR',20):1,('DBU 0.001 µm  ·  CONTACTS 2',17):2,('P1',17):-1,('P2',17):-1,('CHECK NOT RUN',18):0,('ILLUSTRATIVE RECTANGULAR WITNESS / NOT A FABRICATION FILE VALIDATION',15):2,('CHECK PASS · 40.000 µm',18):3,('CHECK FINDINGS · 1',18):3}
 need((text,size)in known,'exact finite source plan font text and signed ink metric baseline');return known[(text,size)]
def plan_glyph(im,op,spec,i,font,spacing):
 text,x,y,m=op['args'];w,size=spec[i][3];ft=ImageFont.truetype(str(font),size);advance=ft.getlength(text)+spacing*len(text);need(spacing in(-.5,-.55)and num(op['advance'])and op['advance']>0 and abs(op['advance']-advance)<=.2,'actual pinned source plan font advance with exact inherited source tracking');need(op['textAlign']=='start'and op['textBaseline']=='alphabetic'and len(op['inkMetrics'])==4 and all(num(v)for v in op['inkMetrics']),'actual signed native source plan ink')
 # One common horizontal scale only if the source's explicit maxWidth demands it.
 scale=min(1,m/op['advance']);need(scale>0,'actual source fit');ink=rgb(spec[i][2]);L,T,R,B=tight_ink(ft,text,spacing);need(op['inkMetrics'][0]+L==0 and abs(op['inkMetrics'][1]-R)<=.2 and op['inkMetrics'][2]+T==source_ascent_offset(text,size)and op['inkMetrics'][3]-B==0,'actual independent tight signed pinned native glyph metrics with exact source tracking and observed source font ascent profile')
 # Native source glyphs must be registered to the same baseline; no per-character translation.
 for j,ch in enumerate(text):
  if ch.isspace():continue
  a=ft.getlength(text)-ft.getlength(text[j:])+spacing*j;b=ft.getlength(text)-ft.getlength(text[j+1:])+spacing*(j+1);l,t,r,bb=ft.getbbox(ch,anchor='ls')
  ref=Image.new('L',(max(1,r-l+4),max(1,bb-t+4)));ImageDraw.Draw(ref).text((2-l,2-t),ch,fill=255,font=ft,anchor='ls')
  qx=x+a*scale;qx2=x+b*scale;lo=max(0,math.floor(qx+l*scale-1));hi=min(720,math.ceil(qx+r*scale+1));top=max(0,math.floor(y+t-1));bottom=min(450,math.ceil(y+bb+1));need(lo<hi and top<bottom,'source glyph positive bounded current region')
  seen=0;support=0;positive=0;outside=0
  for yy in range(top,bottom):
   for xx in range(lo,hi):
    bg=plan_pixel_base(spec,xx,yy,i);alpha=blend(im.getpixel((xx,yy)),bg,ink,4)
    if alpha>=.28:seen+=1
    rx=(xx+.5-qx)/scale-l+2;ry=yy+.5-y-t+2
    near_ref=max((ref.getpixel((u,v))for u in range(max(0,math.floor(rx)-1),min(ref.width,math.floor(rx)+2))for v in range(max(0,math.floor(ry)-1),min(ref.height,math.floor(ry)+2))),default=0)
    if near_ref>=128:support+=1;positive+=alpha>=.25
    elif alpha>=.55 and qx+1<xx+.5<qx2-1:outside+=1
  need(seen>=1 and positive>=max(1,math.ceil(.16*support))and outside<=max(2,math.ceil(.20*seen)),'actual source-owned independently registered plan glyph '+ch)
def plan_check(p,s,site,origin,viewport,initial=False):
 spec=plan_spec(s);need(len(spec)==len(p['ops']) and p['ordinal']<p['completedOrdinal']and p['time']<=p['completedTime'],'exact current native source plan op roster');stack_span(p['stack'],{**site['ops'][0],'file':site['file']},origin)
 raw=base64.b64decode(p['png'].removeprefix('data:image/png;base64,'),validate=True);need(p['png'].startswith('data:image/png;base64,'),'actual source native plan PNG')
 im=Image.open(io.BytesIO(raw)).convert('RGB');need(im.size==(720,450),'exact actual source 720×450 backing')
 prev=p['ordinal'];glyphs=0
 for i,(op,e)in enumerate(zip(p['ops'],spec)):
  k,a,col,f=e;need(op['kind']==k and near(op['args'],a,1e-8)and rgb(op['stroke']if k=='strokeRect'else op['fill'])==rgb(col)and prev<op['ordinal']<p['completedOrdinal']and p['time']<=op['time']<=p['completedTime'],'exact source ordered native current paint call');prev=op['ordinal']
  if f:
   need(font_css(op['font'],*f)and type(op['fontReady'])is bool and (op['fontReady']or initial),'exact actual native source selected pinned font')
   spacing=plan_spacing(op,viewport)
   if op['fontReady']:plan_glyph(im,op,spec,i,FONT,spacing);glyphs+=len([c for c in a[0]if not c.isspace()])
 # Independent source fill and grid occupancy. Exclude only exact source text bounds, never claimed ranges.
 glyphboxes=[]
 for op,e in zip(p['ops'],spec):
  if e[3]:
   f=ImageFont.truetype(str(FONT),e[3][1]);t,x,y,m=e[1];spacing=plan_spacing(op,viewport);l,top,r,b=tight_ink(f,t,spacing);glyphboxes.append((x+l-3,y+top-source_ascent_offset(t,e[3][1])-3,x+min(r,m)+3,y+b+3))
 n=collections.Counter();good=collections.Counter()
 for yy in range(2,448,3):
  for xx in range(2,718,3):
   if any(l<=xx<=r and t<=yy<=b for l,t,r,b in glyphboxes):continue
   if any(k in('fillRect','strokeRect')and i>=3 and min(abs(xx+.5-a[0]),abs(xx+.5-a[0]-a[2]),abs(yy+.5-a[1]),abs(yy+.5-a[1]-a[3]))<2 and a[0]-2<=xx<=a[0]+a[2]+2 and a[1]-2<=yy<=a[1]+a[3]+2 for i,(k,a,col,f)in enumerate(spec)):continue
   bg=plan_pixel_base(spec,xx,yy);n[bg]+=1;good[bg]+=max(abs(a-b)for a,b in zip(im.getpixel((xx,yy)),bg))<=2
 need(sum(n.values())>10000 and all(good[k]>=math.ceil(.98*v)for k,v in n.items()),'actual complete independent plan backing source rectangles/grid and hidden-layer absence')
 for j,(k,a,col,f)in enumerate(spec):
  if k!='strokeRect':continue
  x,y,w,h=a
  for side in range(4):
   horizontal=side<2;edge=(y if side==0 else y+h)if horizontal else(x if side==2 else x+w);beg=(x if horizontal else y)+3;end=(x+w if horizontal else y+h)-3;hits=0;total=0
   for t in range(math.ceil(beg),math.floor(end),5):
    coords=[(t,v)if horizontal else(v,t)for v in range(math.floor(edge)-1,math.floor(edge)+2)];total+=1
    goodEdge=False
    for xx,yy in coords:
     if not(0<=xx<720 and 0<=yy<450):continue
     alpha=blend(im.getpixel((xx,yy)),plan_pixel_base(spec,xx,yy,j),rgb(col),4)
     if alpha>=.28 and abs((yy if horizontal else xx)+.5-edge)<=1:goodEdge=True
    hits+=goodEdge
   need(total>=10 and hits>=math.ceil(.80*total),'actual independent source native one-pixel rectangle stroke each complete visible side')
 return im,glyphs
def plan_upload_check(N,sites,origin,C,root):
 T=C['transport'];ctx=[c for c in T['liveContexts'].values()if c.get('auxData',{}).get('isDefault')and c['auxData'].get('frameId')==T['frame']['id']];need(len(ctx)==1,'actual source plan upload native default renderer context');ctx=ctx[0]
 for u in N['planUploads']:
  p=[q for q in N['plans']if q['ordinal']==u['planOrdinal']];frames=[f for f in N['frames']if f['ordinal']<u['ordinal']<u['afterOrdinal']<f['afterOrdinal']]
  need(len(p)==len(frames)==1 and p[0]['completedOrdinal']<u['ordinal'] and u['context']==1 and u['canvas']==DOC and u['sourceCanvas']=='cad-map'and u['sourceCurrent']is True and [u['width'],u['height']]==[720,450]and u['args'].count('cad-map')==1 and u['method']in('texImage2D','texSubImage2D')and u['asset']=='enhanced'and u['active']==frames[0]['source']['active']and isinstance(u['mapUUID'],str)and type(u['mapVersion'])is int and 'error'not in u,'actual native current source canvas uploaded inside exact source render')
  url,line,col=stack_first(u['stack'],origin);seen=[v for v in T['scripts']if v['url']==url and v['isModule']is True and v['executionContextId']==ctx['id']];need(len(seen)==1,'actual source native plan upload exact admitted parsed vendor module');path,call=script_location(url,line,col,T['requests'],root/'published',origin,T,ctx,seen[0]['scriptId']);need(path.startswith('/_astro/three.module.')and re.match(r'(?:[$A-Za-z_][$\w]*\.)?'+re.escape(u['method'])+r'\(\.\.\.arguments\)',call),'actual pinned Three r182 native texture upload exact source lexical spread call')
def image_pixels(i,x,z,g,root,viewport,planImages):
 full=(root/i['full']).read_bytes();body=(root/i['model']).read_bytes();need(len(full)==i['fullBytes']and SHA(full)==i['fullSha']and len(body)==i['modelBytes']and SHA(body)==i['modelSha'],'exact retained actual native viewport and source crop bytes')
 im=Image.open(io.BytesIO(full)).convert('RGB');m=Image.open(io.BytesIO(body)).convert('RGB');r=x['layout']['map']['rect']if i.get('kind')=='plan'else x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(im.size==tuple(viewport)and clip==i['clip']and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1]and im.crop(tuple(clip)).tobytes()==m.tobytes()and x['source']==z['source']and x['layout']['planOrdinal']==z['layout']['planOrdinal'],'exact stable owned actual native crop')
 if i.get('kind')=='plan':
  src=planImages[x['layout']['planOrdinal']];good=total=0;colors=set()
  for yy in range(2,m.height-2,max(1,m.height//25)):
   for xx in range(2,m.width-2,max(1,m.width//35)):
    sx=(clip[0]+xx+.5-r['x'])*720/r['width'];sy=(clip[1]+yy+.5-r['y'])*450/r['height']
    a=[src.getpixel((u,v))for u in range(max(0,math.floor(sx)-2),min(720,math.floor(sx)+3))for v in range(max(0,math.floor(sy)-2),min(450,math.floor(sy)+3))]
    if a and len(set(a))==1:
     total+=1;colors.add(a[0]);good+=max(abs(p-q)for p,q in zip(m.getpixel((xx,yy)),a[0]))<=3
  need(total>=45 and good>=math.ceil(.95*total)and len(colors)>=2,'actual responsive source plan reciprocal native backing compositing')
  return {'planPixels':good}
 need(x['camera']==z['camera']and x['graphics']==z['graphics']and x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and g['source']==x['source']and g['camera']==x['camera'],'static current native model exact source geometry/image bracket')
 return raster_proof(m,clip,x,g,planImages[x['layout']['planOrdinal']],i['name']in ('light-enhanced-crt','dark-enhanced-crt'))

def matte_rgb(theme):return (232,223,206)if theme=='light'else(48,47,45)
def distance(a,b):return max(abs(x-y)for x,y in zip(a,b))
@functools.lru_cache(maxsize=256)
def opaque_minimum(col,metalness):
 def lin(v):
  x=v/255;return x/12.92 if x<=.04045 else((x+.055)/1.055)**2.4
 def srgb(v):return 12.92*v if v<=.0031308 else 1.055*v**(1/2.4)-.055
 return max(0,math.floor(255*srgb(max(lin(a)*lin(b)*2.2*(1-metalness)/math.pi for a,b in zip(bytes.fromhex(col),bytes.fromhex('9eaba2')))))-1)
@functools.lru_cache(maxsize=1)
def historical_texture():
 e=oracle([])['source']['embedded'];need(len(e)==1,'exact original source sole historical embedded PNG')
 e=e[0];raw=base64.b64decode(e['base64'],validate=True);need(e['owners']==[{'name':'mesh_48','path':[48]}]and e['mimeType']=='image/png'and e['bytes']==len(raw)==60056 and [e['width'],e['height']]==[900,563]and e['sha256']==SHA(raw)=='e56a139ed4740565a552e95262144003e321fedc3df57168f38a4a500e44c758','exact immutable source original historical map PNG and physical mesh ownership')
 with Image.open(io.BytesIO(raw))as im:
  need(im.size==(900,563)and im.convert('RGBA').getchannel('A').getextrema()==(255,255),'exact source original texture opaque image')
  return im.convert('RGB')
def texture_for(row,asset,plan):
 if not any(m['map'] for m in row['material']):return None
 need(len(row['material'])==1,'exact single source native screen texture material');m=row['material'][0];need(m['color']=='ffffff'and m['metalness']is None and m['roughness']is None and m['opacity']==1 and m['transparent']is False and m['depthWrite']is True,'exact currently owned unlit opaque white source screen material')
 if row['name']=='mesh_48':
  need(asset=='history'and row['path']==[48]and m['map']=={'width':900,'height':563,'flipY':False},'only exact historical source mesh48 original PNG map');return historical_texture(),False
 need(asset=='enhanced'and row['name']=='LIVE_PLAN_SURFACE'and m['map']=={'width':720,'height':450,'flipY':True}and plan is not None and plan.size==(720,450),'only exact current native enhanced CRT source plan canvas texture');return plan,True
def tex_coord(hit,texture):
 uv=hit['uv'];need(isinstance(uv,list)and len(uv)==2 and all(num(v)for v in uv),'actual independently indexed source triangle texture coordinates');im,flip=texture;return (min(1,max(0,uv[0]))*im.width,min(1,max(0,1-uv[1]if flip else uv[1]))*im.height)
def texture_rho(hits,texture):
 a=[tex_coord(q,texture)for q in hits];need(len(a)==5,'exact five independent current source texture rays')
 return max(math.hypot(a[2][0]-a[1][0],a[2][1]-a[1][1])/4,math.hypot(a[4][0]-a[3][0],a[4][1]-a[3][1])/4,1)
def texture_bounds(hit,texture,rho,extra=0):
 im,flip=texture;u,v=tex_coord(hit,texture);need(num(rho)and 1<=rho<=2*max(im.size),'finite independently computed source texture footprint')
 # Immutable source glTF uses CLAMP_TO_EDGE, LINEAR and LINEAR_MIPMAP_LINEAR;
 # native CanvasTexture uses the same source clamp/filter. At a source-proved
 # interior point, both bilinear and trilinear sRGB decoding/encoding are monotone
 # convex combinations of source texels. Use two upper-mip texel footprints,
 # including the four-ray derivative neighborhood, not a global source hue.
 rad=2*(2**math.ceil(math.log2(rho)))+1+extra;L=max(0,min(im.width-1,math.floor(u-rad)));T=max(0,min(im.height-1,math.floor(v-rad)));R=max(L+1,min(im.width,math.ceil(u+rad)));B=max(T+1,min(im.height,math.ceil(v+rad)))
 return im.crop((L,T,R,B)).getextrema()
def texture_color(pixel,hit,texture,rho,extra=0):
 b=texture_bounds(hit,texture,rho,extra);return all(a-3<=c<=z+3 for c,(a,z)in zip(pixel,b))
def material_color(pixel,row,matte):
 if distance(pixel,matte)<9:
  graphite={'name':'Graphite powdercoat','color':'30362f','side':0,'metalness':.25,'roughness':.65,'transparent':False,'opacity':1,'depthWrite':True,'map':None}
  r,g,b=pixel
  if matte==(48,47,45)and distance(pixel,matte)>=4 and graphite in row['material']and 45<=r<=55 and 47<=g<=56 and 36<=b<=44 and 1<=g-r<=3 and r-b>=9 and g-b>=11:return True
  return False
 h,s,v=colorsys.rgb_to_hsv(*(x/255 for x in pixel))
 for m in row['material']:
  if m['transparent']or m['opacity']!=1:continue
  if m['map']:continue
  col=m['color']
  if not col or max(pixel)<opaque_minimum(col,m['metalness']):continue
  base=rgb('#'+col);sh,ss,sv=colorsys.rgb_to_hsv(*(x/255 for x in base))
  if max(base)<=85 and max(pixel)<=10:return True
  if ss<.14 and s<.30:return True
  if ss>=.14 and min(abs(h-sh),1-abs(h-sh))<.15 and (s>.05 or v<.20):return True
 return False
def source_bridge_proof(im,stable,source,c,r,label,matte,clip,textures,rhos):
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
 rays=oracle(['--rays'],dict(asset=source['asset'],pose=source['pressed'],view=source['view'],camera=c,width=r['width'],height=r['height'],points=req))
 need(len(rays)==len(req),'exact independently ray-registered continuous source bridge roster')
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel((p[0]-clip[0],p[1]-clip[1]))for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  key=tuple(row['path']);texture=textures.get(key);rho=rhos.get(key)
  def supported(p,i):return texture_color(p,rays[i]['hit'],texture,rho)if texture else material_color(p,row,matte)
  def matte_absent(p,i):return distance(p,matte)<=3 and not(texture and texture_color(matte,rays[i]['hit'],texture,rho))
  absent=[matte_absent(p,i)for p,i in zip(colors,ids)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(supported(p,i)for p,i in zip(colors,ids))>=math.ceil(.85*len(colors)),'actual continuous source material/UV texture silhouette bridge, not disconnected ray markers')
  cross=[(im.getpixel((p[0]-clip[0],p[1]-clip[1])),i)for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(supported(p,i)for p,i in cross)>=math.ceil(.85*len(cross))and sum(matte_absent(p,i)for p,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels

def raster_proof(im,clip,x,g,plan=None,namedCRT=False):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);points=[];groups=[]
 for iy in range(1,12):
  for ix in range(1,16):
   X=round(r['x']+r['width']*ix/16);Y=round(r['y']+r['height']*iy/12)
   if not(clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
   P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))];groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
 rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pressed'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points))
 need(len(rays)==len(points),'exact independent current source camera native ray lattice')
 rows={tuple(z['path']):z for z in g['meshes']};miss=hit=goodMiss=goodHit=0;seenMiss=set();possibleMiss=set();seenHit=set();owners=set();stable={};textures={k:t for k,z in rows.items()if (t:=texture_for(z,s['asset'],plan))is not None};rhos={};texQuiet=texGood=texCount=0
 pix=lambda p:im.getpixel((p[0]-clip[0],p[1]-clip[1]))
 for j,(ix,iy,P)in enumerate(groups):
  hits=[v['hit']for v in rays[5*j:5*j+5]];colors=[pix(p)for p in P];sector=(ix//5,iy//4)
  if all(v is None for v in hits):
   miss+=1;possibleMiss.add(sector)
   if all(distance(pix((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
  elif all(v and v['path']==hits[0]['path']for v in hits):
   z=rows[tuple(hits[0]['path'])]
   if all(not m['transparent']and m['opacity']==1 for m in z['material']):
    stable[(ix,iy)]=(P[0],z);hit+=1
    key=tuple(z['path']);texture=textures.get(key)
    if texture:
     rho=texture_rho(hits,texture);rhos[key]=max(rhos.get(key,1),rho);texCount+=1
     bb=texture_bounds(hits[0],texture,rho);quiet=max(b-a for a,b in bb)<=45;texQuiet+=quiet
     if quiet:texGood+=texture_color(colors[0],hits[0],texture,rho)
     ok=all(texture_color(v,h0,texture,rho)for v,h0 in zip(colors,hits))and sum(texture_color(pix((P[0][0]+dx,P[0][1]+dy)),hits[0],texture,rho,math.ceil(2*rho))for dx in range(-2,3)for dy in range(-2,3))>=21
    else:ok=all(material_color(v,z,matte)for v in colors)and sum(material_color(pix((P[0][0]+dx,P[0][1]+dy)),z,matte)for dx in range(-2,3)for dy in range(-2,3))>=21
    if ok:goodHit+=1;seenHit.add(sector);owners.add(z['name'])
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source native matte distributed negative space')
 need(hit>=4 and goodHit>=math.ceil(.60*hit)and len(seenHit)>=2 and len(owners)>=min(2,len({r['name']for p,r in stable.values()})),'reciprocal independently predicted source opaque native material/foreground')
 n=im.width*im.height;back=sum(distance(p,matte)<=3 for p in im.getdata());fore=sum(distance(p,matte)>=9 for p in im.getdata());need(back/n>=.55*goodMiss/len(groups) and fore/n>=.55*goodHit/len(groups),'distributed actual native matte/foreground area')
 if namedCRT:need(s['asset']=='enhanced'and s['view']=='crt'and texCount>=4 and texQuiet>=3 and texGood>=math.ceil(.85*texQuiet),'actual named CRT current native same-plan texture reciprocal independently indexed quiet source footprints')
 if texQuiet:need(texGood>=math.ceil(.85*texQuiet),'actual native source mapped quiet local texels independently aligned to exact source texture')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,None,matte,clip,textures,rhos)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,textureFootprints=texCount,textureQuiet=texGood)
def plan_check_all(C,S,N,E,sites,origin,root):
 # Every actual plan must correspond to a source state actually observed in a source
 # synchronous native action or snapshot, not a self-declared invented crop.
 P={};glyphs=0;sourceStates={}
 for x in list(S.values())+N['frames']+N['events']:
  s=x.get('source')
  if s and s.get('layout') and isinstance(s['layout'],dict):
   sourceStates[s['layoutRevision']]=s['layout']
 site=next(s['planPaint']for s in sites if s['phase']=='render');plans=N['plans'];need(len(plans)>=2 and all(a['completedOrdinal']<b['ordinal']for a,b in zip(plans,plans[1:])),'exact complete sequential source native plans')
 # Native plan ops independently identify source layout; later source action gate independently
 # proves each observed state and binds every stable snapshot to latest plan ordinal.
 byspec={json.dumps(plan_spec(s),sort_keys=True):s for s in sourceStates.values()}
 for j,p in enumerate(plans):
  matches=[s for s in byspec.values()if len(plan_spec(s))==len(p['ops']) and all(o['kind']==e[0]and near(o['args'],e[1],1e-8)for o,e in zip(p['ops'],plan_spec(s)))]
  need(len(matches)>=1,'every native plan exact independent source layout paint semantics');im,n=plan_check(p,matches[0],site,origin,C['viewport'],j==0);P[p['ordinal']]=im;glyphs+=n
 for x in S.values():
  s=x['source'];q=[p for p in plans if p['completedOrdinal']<x['ordinal']];need(q and q[-1]['ordinal']==x['layout']['planOrdinal'],'exact latest complete native source plan before checkpoint')
  spec=plan_spec(s['layout']);need(len(spec)==len(q[-1]['ops'])and all(o['kind']==e[0]and near(o['args'],e[1],1e-8)for o,e in zip(q[-1]['ops'],spec)),'current source checkpoint exact native panel plan state')
 plan_upload_check(N,sites,origin,C,root);return P,glyphs

def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]
def single_click(rows,id):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and r['id']==id and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click '+id);return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual current source trusted primary pointer down/up')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native initial CSS pointer');return a
def native_ray_check(a,x,z,G,N,E,sites,origin,used):
 arms=interval(N,x,z,'arms');setups=interval(N,x,z,'raySetups');hits=interval(N,x,z,'hits');need(len(arms)==len(setups)==len(hits)==1,'exact one actual native current source release grant, real setup and intersection')
 u,k,h=arms[0],setups[0],hits[0];down,up=pointer_pair(interval(N,x,z,'events'),a['point']);need(down['ordinal']<up['ordinal']==h['eventOrdinal']==k['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']==k['armOrdinal']<k['ordinal']==h['setupOrdinal']<k['afterOrdinal']<h['ordinal']and up['token']==u['eventToken']==k['eventToken']==h['eventToken']and h['ordinal']not in used,'actual native current source exact release chronology');used.add(h['ordinal'])
 w=u['witness'];c=u['camera'];r=c['rect'];s=x['source'];need(all(w[k]==s[k]for k in ('asset','view','chosen','revision','layoutRevision','loading','pressed'))and w['active']==s['active']==c['active'],'actual source current same down/up native witness')
 exact(w['box'],{k:r[k]for k in('x','y','width','height')},'actual native CSS witness');exact(w['matrix'],c['matrix'],'actual source camera matrix');exact(w['projection'],c['projection'],'actual source camera projection')
 exact(c['matrix'],x['camera']['matrix'],'actual same pre-action source camera');exact(c['projection'],x['camera']['projection'],'actual same pre-action source projection')
 fs=[f for f in N['frames']if f['afterOrdinal']<u['ordinal']];need(fs and fs[-1]['ordinal']==c['renderOrdinal']and c['context']==1,'actual latest native source draw before real ray')
 need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'actual native source release point')
 e=oracle(['--ray'],dict(asset=s['asset'],pose=s['pressed'],view=s['view'],camera=c,width=r['width'],height=r['height'],x=up['x']-r['x'],y=up['y']-r['y']))
 need(u['site']=='witness-box-before-ray-methods'and h['camera']==k['camera']==c and 'error'not in k and near(a['independentRay'],e,1e-8),'retained independent source nearest ray and actual native arm camera')
 loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual source reciprocal locator and integer native click')
 exact(k['ndc'],[2*(up['x']-r['x'])/r['width']-1,1-2*(up['y']-r['y'])/r['height']],'actual genuine native source ray NDC setup from same physical pointer release',1e-12)
 for f0 in ('origin','direction'):exact(k[f0],e[f0],'actual independently exact post-native setFromCamera source ray '+f0,1e-8);exact(h[f0],k[f0],'actual native source same setup ray '+f0)
 site=next(s0 for s0 in sites if s0['phase']=='ray');stack_span(k['stack'],site['raySetup'],origin);stack_span(h['stack'],site['rayIntersect'],origin)
 v=h['hit'];ex=e['hit'];need(v and ex and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual source first visible native physical owner and action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local','uv'):exact(v[k],ex[k],'actual independent current source first visible hit '+k,1e-8)
 pre=G[a['preGeometry']];need(pre['source']==s and pre['camera']==x['camera']and x['ordinal']<pre['ordinal']<pre['afterOrdinal']<down['ordinal'],'actual pre-action physical source native mesh bracket')
 mesh=[r for r in pre['meshes']if r['path']==v['path']];need(len(mesh)==1 and mesh[0]['uuid']==v['uuid']and mesh[0]['name']==v['name'],'native actual current first hit source mesh identity')
 need(z['source']['chosen']==a['target']and z['source']['active']==s['active']and z['source']['pressed']is None,'actual source selected exact physical owner and released control')
 frames=interval(N,x,z,'frames')
 if a['action']:
  pressed=[f for f in frames if f['source']['pressed']==a['target']]
  release=[f for f in frames if f['source']['pressed']is None and pressed and f['ordinal']>pressed[0]['afterOrdinal']]
  need(s['asset']=='enhanced'and pressed and release and h['ordinal']<pressed[0]['ordinal']and release[-1]['afterOrdinal']<z['ordinal']and pressed[0]['source']['layoutRevision']==s['layoutRevision']+1,'actual native modeled moving source key press then release and one source layout mutation')
 else:need(s['layout']==z['source']['layout']and s['layoutRevision']==z['source']['layoutRevision'],'passive original or physical source control does not mutate layout')
 return h['ordinal']
def asset_action(a,x,z,N):
 old=x['source']['asset'];target=a['target'];events=interval(N,x,z,'events');key=[q for q in events if q['id']=='cad-asset'and q['type']=='keydown'and q['stage']=='early'];inp=[q for q in events if q['id']=='cad-asset'and q['type']=='input'and q['stage']=='early'];change=[q for q in events if q['id']=='cad-asset'and q['type']=='change'and q['stage']=='early']
 need(old!=target and target in ASSETS and len(key)==len(inp)==len(change)==1 and key[0]['key']==a['key']and key[0]['ordinal']<inp[0]['ordinal']<change[0]['ordinal']and all(q['trusted']is q['targetCurrent']is True and q['tag']=='SELECT'for q in key+inp+change),'actual current trusted native keyboard SELECT input/change chronology')
 for q in inp+change:
  sel=q['selected'];need(sel['current']is True and sel['value']==target and [(v['value'],v['text'])for v in sel['options']]==ASSET_TEXT and all(v['selected']is(v['value']==target)and v['disabled']is False for v in sel['options']),'actual native ordered selected source asset option')
 targetframes=[f for f in interval(N,x,z,'frames')if f['source']['asset']==target]
 need(targetframes and change[0]['ordinal']<targetframes[0]['ordinal']and targetframes[-1]['afterOrdinal']<z['ordinal']and z['source']['asset']==target and z['source']['active']!=x['source']['active'] and z['source']['view']=='whole'and z['controls']['asset']['disabled']is False,'actual complete source-verified native target renderer before committed ready source')
 need(all(f['source']['asset']==old if f['ordinal']<targetframes[0]['ordinal']else f['source']['asset']==target for f in interval(N,x,z,'frames')),'actual source old retained until exact target activation')
def event_tokens(rows):
 groups=collections.OrderedDict()
 for q in rows:
  need(type(q['token'])is int and q['token']>0 and q['stage']in('early','bubble','post-task')and q['trusted'] is True,'actual trusted native current event token');groups.setdefault(q['token'],[]).append(q)
 need(list(groups)==list(range(1,len(groups)+1)),'actual strictly increasing unique current native event tokens')
 for token,g in groups.items():
  need(g[0]['stage']=='early'and len({q['stage']for q in g})==len(g)and [q['stage']for q in g]==sorted([q['stage']for q in g],key=('early','bubble','post-task').index)and all(q['type']==g[0]['type']and q['id']==g[0]['id']and q['tag']==g[0]['tag']and q['targetWindow']==g[0]['targetWindow']and q['targetDocument']==g[0]['targetDocument']for q in g)and all(a['ordinal']<b['ordinal']and a['time']<=b['time']for a,b in zip(g,g[1:])),'actual one native source event stages and same immutable target')
  need(all(q['phase']==0 and q['type']in('webglcontextlost','webglcontextrestored')if q['stage']=='post-task'else q['phase']in(1,2,3)for q in g),'actual exact native stage phase')
def source_clock(N,E,sites,origin):
 event_tokens(N['events']);token=N['documentToken'];url=N['url'];time=N['timeOrigin'];need(isinstance(token,str)and num(time)and url==origin+ROOT and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0,'exact native current document identity no product storage or invalid graphics')
 own=[]
 def add(o,t):
  need(type(o)is int and 0<o<N['ordinal']and num(t)and 0<=t<=N['time'],'exact causal native source clock');own.append((o,t))
 for k in ('observer',):
  q=N[k];need(q['documentToken']==token and q['ordinal']==1 and q['readyState']=='loading'and q['article']is q['canvas']is False,'genuine early native observer before source DOM');add(q['ordinal'],q['time'])
 for k in ('events','frames','arms','raySetups','staleRayArms','hits','binds','interventions','themeWrites','digests','blobs','plans','planUploads','fileReads','fileGates'):
  for q in N[k]:
   need(q['documentToken']==token and q['timeOrigin']==time and q['url']==url and q['writes']==0,'actual exact source native event document/current write custody');add(q['ordinal'],q['time'])
   for a,b in [('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime'),('completedOrdinal','completedTime')]:
    if a in q:need(q[a]>q['ordinal']and q[b]>=q['time'],'actual completed native operation chronology');add(q[a],q[b])
   for e in q.get('ops',[])+q.get('revocations',[]):add(e['ordinal'],e['time'])
   for k2 in ('nativeResolved','delivered'):
    if k2 in q:add(q[k2]['ordinal'],q[k2]['time'])
 own.sort();need(len({o for o,t in own})==len(own)and all(a[1]<=b[1]for a,b in zip(own,own[1:])),'exact unique monotonic current native source operation clocks')
 bind=N['binds'];need(len(bind)==1 and bind[0]['context']==1 and bind[0]['canvas']==DOC and bind[0]['currentCanvas']is True,'actual single exact native source renderer binding')
 f0=bind[0];prev={'draws':0,'clears':0,'bad':0,'lossCalls':0,'restoreCalls':0}
 for f in N['frames']:
  need(f0['ordinal']<f['ordinal']<f['afterOrdinal'] and f['context']==1 and f['scene']==f0['scene']and f['camera']==f0['camera']and f['canvas']==DOC and f['currentCanvas']is True and not f['nativeLost']and not f['nativeLostAfter'] and 'error'not in f and f['before']['bad']==f['after']['bad']==0 and f['after']['draws']>f['before']['draws']and f['after']['clears']>f['before']['clears']and f['before']['draws']==prev['draws']and f['before']['clears']==prev['clears'],'actual complete native source clear/draw custody no unsupported rendering')
  native_frame_viewport(f);need(f['theme'] in ('light','dark')and f['matte']==('e8dfce'if f['theme']=='light'else'302f2d'),'actual source-owned native theme matte');source_state(f['source'],E,False);prev=f['after']
 need(N['stats']['draws']==prev['draws']and N['stats']['clears']==prev['clears'],'actual exact terminal default framebuffer counts')
 d=N['digests'];need(len(d)==3 and {q['bytes']for q in d}=={941188,175326,1640400}and all(q['algorithm']=='SHA-256'and 'sha256'in q and 'error'not in q for q in d),'actual exact three source native digest receipts')
 expected={941188:E['pins']['direct']['sha256'],175326:E['pins']['history']['sha256'],1640400:E['pins']['history']['rawSha']}
 for q in d:
  need(q['sha256']==expected[q['bytes']],'actual native full exact original source digest')
  asset='direct'if q['bytes']==941188 else'history';f=[f for f in N['frames']if f['source']['asset']==asset];need(f and q['afterOrdinal']<f[0]['ordinal'],'actual original bytes verified before native source activation')

def file_selection_proof(a,x,f):
 q=a['nativeSelection'];n=q['node'];r=q['root'];attrs=n['attributes'];request=q['request'];need(q['method']=='DOM.setFileInputFiles'and q['response']=={}and q['frame']==x['frame']and q['loader']==x['loader']and q['documentURL']==x['url']==r['documentURL']and r['nodeType']==9 and type(r['nodeId'])is int and r['nodeId']>0 and q['query']=={'nodeId':r['nodeId'],'selector':'#cad-file'},'actual native current exact physical source document CDP File selection')
 need(n['nodeType']==1 and n['nodeName']=='INPUT'and type(n['nodeId'])is int and n['nodeId']>0 and type(n['backendNodeId'])is int and n['backendNodeId']>0 and len(attrs)%2==0 and len(set(attrs[::2]))==len(attrs)//2 and dict(zip(attrs[::2],attrs[1::2])).get('id')=='cad-file'and dict(zip(attrs[::2],attrs[1::2])).get('type')=='file','actual native current exact physical source File input node identity')
 paths=request['files'];need(request['nodeId']==n['nodeId']and isinstance(paths,list)and len(paths)==1 and type(paths[0])is str and paths[0].startswith('/')and '..'not in paths[0].split('/')and pathlib.PurePosixPath(paths[0]).name==q['file']==f['file']and q['bytes']==f['bytes']and q['sha256']==f['sha256'],'actual native CDP path-backed exact current source File bytes/stimulus, no synthetic buffer')
 need(paths[0].endswith('/equipment/01-01/'+f['file'])if a['kind'] in ('file','staleFile')else paths[0].endswith('/native-inputs/invalid.gds'),'actual current native exact source original file or retained malformed file path')
def file_proof(a,x,z,C,N,sites,origin):
 f=[q for q in C['files']if q['name']==a['name']];reads=interval(N,x,z,'fileReads');ev=[v for v in interval(N,x,z,'events')if v['id']=='cad-file'and v['type']in('input','change')and v['stage']=='early']
 need(len(f)==len(reads)==1 and len(ev)==2 and [e['type']for e in ev]==['input','change']and ev[0]['token']!=ev[1]['token']and ev[0]['ordinal']<ev[1]['ordinal']and all(e['trusted']is e['targetCurrent']is True and e['tag']=='INPUT'for e in ev)and ev[0]['files']==ev[1]['files'],'actual exactly one native path-backed current source File input/change and read');f=f[0];file_selection_proof(a,x,f);r=reads[0];v=ev[1]['files'];raw=base64.b64decode(f['base64'],validate=True)
 need(len(v)==1 and v[0]['name']==r['name']==f['file']and v[0]['size']==r['size']==f['bytes']==len(raw)and v[0]['type']==r['type'] and r['type']in ('','application/octet-stream')and v[0]['lastModified']==r['lastModified']and r['base64']==f['base64']and SHA(raw)==f['sha256']==r['sha256']and ev[1]['ordinal']<r['ordinal']<r['resolvedOrdinal']<z['ordinal'],'actual native current lossless chooser file identity/bytes/source chronology')
 stack_span(r['stack'],next(q['fileRead']for q in sites if q['phase']=='render'),origin);return f,r
def lifecycle_check(C,sites,origin):
 L=C['lifecycle'];need(len(L)==(1 if C['case']=='desktop'else 0),'exact separate genuine early source departure case roster')
 if not L:return
 q=L[0];b=q['before'];a,z=q['receipts'];site=next(s for s in sites if s['phase']=='render')
 need(q['kind']=='earlyPagehide'and q['sourceFile']==site['file']and b['url']==origin+ROOT and b['assetDisabled']is True and not b['planText']and q['heldURL']==origin+LAYOUT and q['after']=='about:blank','actual separate native unresolved original layout source retirement')
 need(a['kind']=='source-registration'and a['capture']is True and a['url']==z['url']==b['url']and a['timeOrigin']==z['timeOrigin']and a['ordinal']==1 and z['ordinal']==2 and a['time']<=z['time']and z['kind']=='late-pagehide'and z['registration']==a['ordinal']and z['trusted']is z['currentWindow']is True and (z['targetWindow']or z['targetDocument'])and z['assetDisabled']is True and not z['planText']and not z['started'],'actual native current source pagehide before initialization while original module unresolved');need(stack_first(a['stack'],origin)[0]==origin+site['file'],'actual exact current source early listener registration stack')
 n=q['native'];need([r['ordinal']for r in n]==list(range(1,len(n)+1)),'actual separate native CDP callback chronology')
 frame=[r for r in n if r['kind']=='Page.frameNavigated'and r['data']['frame']['url']==b['url']];blank=[r for r in n if r['kind']=='Page.frameNavigated'and r['data']['frame']['url']=='about:blank'];request=[r for r in n if r['kind']=='Network.requestWillBeSent'and r['data']['request']['url']==q['heldURL']]
 need(len(frame)==len(blank)==len(request)==1 and frame[0]['ordinal']<request[0]['ordinal']<blank[0]['ordinal']and request[0]['data']['frameId']==frame[0]['data']['frame']['id']and request[0]['data']['loaderId']==frame[0]['data']['frame']['loaderId']and not any(r['kind']=='Network.responseReceived'and r['data']['requestId']==request[0]['data']['requestId']and r['ordinal']<blank[0]['ordinal']for r in n),'actual held current source original module HTTP unresolved before separate native about:blank commit')
VISIBILITY_DEFAULTS=('--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding')
def driver_clock(q,source=None):
 need(type(q)is dict and set(q)=={'beginNs','endNs','wallBeginNs','wallEndNs'} and all(type(v)is int and v>0 for v in q.values())and q['beginNs']<=q['endNs']and q['wallBeginNs']<=q['wallEndNs']and abs((q['endNs']-q['beginNs'])-(q['wallEndNs']-q['wallBeginNs']))<=2_000_000,'actual monotone driver and wall clock bracket')
 if source is not None:
  now=(source['timeOrigin']+source['time'])*1_000_000;need(num(now)and q['wallBeginNs']-2_000_000<=now<=q['wallEndNs']+2_000_000,'actual same source document performance checkpoint within driver wall bracket')
 return q
def native_visibility_stimulus(r,x,p,y,z):
 # Native EWMH manager, real physical browser window changes and the
 # source's independently observed trusted Document lifecycle are separate.
 need(type(r)is dict and set(r)=={'kind','beforeOrdinal','preparedOrdinal','heldOrdinal','afterOrdinal','commands','wm','target','context','window','originalBounds','minimizedBounds','restoredBounds'}and r['kind']=='native-openbox-window-minimize-restore','exact actual native Openbox window minimize/restore receipt')
 wm=r['wm'];need(type(wm)is dict and set(wm)=={'display','pid','root','owner','own'}and type(wm['pid'])is int and wm['pid']>1 and re.fullmatch(r':\d+(?:\.\d+)?',wm['display']),'actual isolated native Xvfb display and window manager process receipt')
 need(re.fullmatch(r'_NET_SUPPORTING_WM_CHECK\(WINDOW\): window id # (0x[0-9a-fA-F]+)',wm['root'])and wm['root'].endswith(' # '+wm['owner']) and wm['root']in wm['own'].splitlines()and re.search(r'(?m)^_NET_WM_NAME\(UTF8_STRING\) = "Openbox"$',wm['own']),'actual source desktop Openbox EWMH supporting root/self/name identity')
 Q=r['commands'];need(type(Q)is list and 14<=len(Q)<=197 and all(type(v)is dict and set(v)=={'method','params','response','beginNs','endNs','wallBeginNs','wallEndNs'}and type(v['response'])is dict for v in Q)and all(a['endNs']<=b['beginNs'] and a['wallEndNs']<=b['wallBeginNs']for a,b in zip(Q,Q[1:])),'actual ordered native physical window command receipts')
 clocks=[driver_clock(q['driverClock'],q)for q in (x,p,y,z)];xx,pp,yy,zz=clocks
 for q in Q:driver_clock({k:q[k]for k in xx})
 need(all(a['endNs']<=b['beginNs']and a['wallEndNs']<=b['wallBeginNs']for a,b in zip(clocks,clocks[1:])) and all(abs((v['wallBeginNs']-v['beginNs'])-(xx['wallBeginNs']-xx['beginNs']))<=2_000_000 for v in [*clocks,*Q]),'actual one current driver monotonic/wall clock domain')
 def between(a,b,rows):
  need(bool(rows)and a['endNs']<=rows[0]['beginNs']<=rows[-1]['endNs']<=b['beginNs'] and a['wallEndNs']<=rows[0]['wallBeginNs']<=rows[-1]['wallEndNs']<=b['wallBeginNs'],'actual native WM command sequence bracketed by real source snapshots')
 i=0
 def take(method,params):
  nonlocal i
  need(i<len(Q)and Q[i]['method']==method and Q[i]['params']==params,'actual exact native window command '+method)
  q=Q[i]['response'];i+=1;return q
 args=take('Browser.getBrowserCommandLine',{})['arguments'];need(type(args)is list and all(type(a)is str for a in args)and '--enable-automation'in args and all(not any(a==f or a.startswith(f+'=')for a in args)for f in VISIBILITY_DEFAULTS)and not any(a.startswith('--headless')for a in args),'actual headful native Chrome without background suppressing harness defaults')
 src=take('Target.getTargetInfo',{})['targetInfo'];target=src['targetId'];context=src['browserContextId'];f=take('Page.getFrameTree',{})['frameTree'];need(not f.get('childFrames') and all(f['frame'][k]==x[v]for k,v in (('id','frame'),('loaderId','loader'),('url','url'))) and target==x['frame'],'actual native current page-session source root FrameTree and target identity before minimize');need(type(target)is str and target and type(context)is str and context and src['type']=='page'and src['url']==x['url']==y['url']==z['url']and target==r['target']and context==r['context'],'actual native current source browser target and context before physical minimize')
 win=take('Browser.getWindowForTarget',dict(targetId=target));window=win['windowId'];original=win['bounds'];need(type(window)is int and window>0 and window==r['window']and original==r['originalBounds']and original.get('windowState')=='normal'and all(type(original[k])is int for k in ('left','top','width','height'))and min(original['width'],original['height'])>0,'actual exact original normal physical browser window bounds')
 need(take('Emulation.setFocusEmulationEnabled',dict(enabled=False))=={},'actual harness override removed only; not qualifying visibility')
 between(xx,pp,Q[:i]);mstart=i
 need(take('Browser.setWindowBounds',dict(windowId=window,bounds=dict(windowState='minimized')))=={},'actual native physical desktop window minimize command')
 def poll(kind,wanted=None):
  j=i;last=None
  while i<len(Q)and Q[i]['method']=='Browser.getWindowBounds':
   last=take('Browser.getWindowBounds',dict(windowId=window))['bounds']
   need(last.get('windowState')in ('normal','minimized')and all(type(last[k])is int for k in ('left','top','width','height')),'actual finite native physical window observed bounds')
   if last['windowState']==kind and (wanted is None or last==wanted):break
  need(0<i-j<=64 and last is not None and last['windowState']==kind and (wanted is None or last==wanted),'actual requested physical Chrome WM window state reached in finite query roster')
  return last
 need(poll('minimized')==r['minimizedBounds'],'actual native WM reports minimized original source window');between(pp,yy,Q[mstart:i]);rstart=i
 need(take('Browser.setWindowBounds',dict(windowId=window,bounds=dict(windowState='normal')))=={},'actual native WM restore original source window normal')
 poll('normal')
 need(take('Browser.setWindowBounds',dict(windowId=window,bounds={k:original[k]for k in ('left','top','width','height')}))=={},'actual restore exact original physical window dimensions')
 need(poll('normal',original)==r['restoredBounds'],'actual original physical native normal window exact bounds recovered')
 final=take('Target.getTargetInfo',{})['targetInfo'];f=take('Page.getFrameTree',{})['frameTree'];need(not f.get('childFrames')and all(f['frame'][k]==z[v]for k,v in (('id','frame'),('loaderId','loader'),('url','url'))) and final['targetId']==z['frame'],'actual native current restored page-session source root FrameTree and target identity');need(final['targetId']==target and final['browserContextId']==context and final['type']=='page'and final['url']==x['url'],'actual same source native browser page after physical restore')
 w=take('Browser.getWindowForTarget',dict(targetId=target));need(w['windowId']==window and w['bounds']==original and i==len(Q),'actual exact original physical source window recovered, no extra native target command')
 between(yy,zz,Q[rstart:i]);need(r['beforeOrdinal']==x['ordinal']and r['preparedOrdinal']==p['ordinal']and x['ordinal']<p['ordinal']<y['ordinal']<z['ordinal']and r['heldOrdinal']==y['ordinal']and r['afterOrdinal']==z['ordinal']and all(x[k]==p[k]==y[k]==z[k]for k in ('frame','loader','executionContext','documentToken','timeOrigin'))and type(x['executionContext'])is int,'actual same native current source frame/default context and exact source held/restored checkpoints')
 return True

def action_check_all(C,S,G,N,E,sites,origin,root):
 J=[];refs={0:layout_expected(J)};used=set();downloads=set();fileIDs=set();A=C['actions'];mutations=[];consumedPlans=set()
 for a in sorted(A,key=lambda a:S[a['after']]['ordinal']):
  x,z=S[a['before']],S[a['after']];s,t=x['source'],z['source'];kind=a['kind'];events=interval(N,x,z,'events');change=None;trigger=None
  need(x['ordinal']<z['ordinal'] and s['layoutRevision']in refs and refs[s['layoutRevision']]['state']==s['layout']and refs[s['layoutRevision']]['example']==s['example'],'actual action prior exact independent source layout state')
  if kind=='ray':
   trigger=native_ray_check(a,x,z,G,N,E,sites,origin,used);change=a['action']
  elif kind=='asset':asset_action(a,x,z,N)
  elif kind=='view':single_click(events,'cad-view-'+a['target']);need(t['view']==a['target'],'actual source named camera transition');camera_named(z['camera'],a['target'],E)
  elif kind=='theme':single_click(events,'themeToggle');need(z['theme']==a['target']and x['theme']!=z['theme'],'actual site native theme transition')
  elif kind=='button':
   k=a['control'];trigger=single_click(events,'cad-'+k)['ordinal'];change=['layer',k]if k in('pads','traces','outline')else['gap',s['example']!='open']if k=='gap'else[k,None];need(k in('pads','traces','outline','gap','reset','check'),'exact authorized dry source layout button')
  elif kind in('file','invalidFile','staleFile'):
   f,r=file_proof(a,x,z,C,N,sites,origin);fileIDs.add(r['ordinal'])
   if kind=='file':
    need(a['target']=='intact'and f['base64']==E['layout']['initial']['gds']['base64']and z['controls']['file']['value']=='','actual exact native original intact file import');change=['import',f['base64']];trigger=r['ordinal']
   elif kind=='invalidFile':need(base64.b64decode(f['base64'])==b'invalid restricted GDSII bytes'and 'Invalid GDSII'in z['controls']['layoutStatus'],'actual malformed native file source rejection')
   else:
    y=S[a['held']];g=[q for q in N['fileGates']if q['kind']=='file-delay'and q['ordinal']==a['gate']['ordinal']];rel=[q for q in N['fileGates']if q['kind']=='file-release'and q['ordinal']==a['release']['ordinal']];reset=next(q for q in A if q['name']=='stale-file-reset')
    need(len(g)==len(rel)==1 and f['base64']==E['layout']['open']['gds']['base64']and g[0]['readOrdinal']==r['ordinal']==rel[0]['readOrdinal']and r['gate']==g[0]['ordinal']==rel[0]['gate']and g[0]['nativeResolved']['ordinal']<y['ordinal']<S[reset['before']]['ordinal']<S[reset['after']]['ordinal']<rel[0]['ordinal']<g[0]['delivered']['ordinal']<z['ordinal']and y['source']['layout']==s['layout']and t['layout']==S[reset['after']]['source']['layout']and t['layoutRevision']==s['layoutRevision']+1,'actual original native read held across exact current reset and released stale without import')
  elif kind=='download':
   click=single_click(events,'cad-'+a['control']);ref=refs[s['layoutRevision']];e=ref['gds']if a['control']=='export'else ref['report'];d=[q for q in C['downloads']if q['name']==a['name']];bl=[q for q in N['blobs']if q['blobURL']==a['url']]
   need(len(d)==len(bl)==1 and e is not None and (root/a['file']).read_bytes()==base64.b64decode(e['base64'])and a['sha256']==e['sha256']and a['bytes']==e['bytes']and a['suggestedFilename']==s['layout']['layout']['sampleId']+('.gds'if a['control']=='export'else'-check.json'),'actual native portable source export exact independent retained bytes')
   b=bl[0];need(b['type']==('application/octet-stream'if a['control']=='export'else'application/json')and b['base64']==e['base64']and b['sha256']==e['sha256']and click['ordinal']<b['ordinal']<b['resolvedOrdinal']<z['ordinal']and len(b['revocations'])==1 and b['ordinal']<b['revocations'][0]['ordinal']<z['ordinal'],'actual native current source Blob creator and retirement');stack_span(b['stack'],next(q['exportBlob']for q in sites if q['phase']=='render'),origin);downloads.add(b['blobURL'])
  elif kind in('wheel','drag'):
   need(s['active']==t['active']and near(s['target'],t['target'],1e-12)and (x['camera']['matrix']!=z['camera']['matrix']or x['camera']['projection']!=z['camera']['projection']),'actual source physical camera movement')
   if kind=='wheel':
    w=[v for v in events if v['id']==DOC and v['type']=='wheel'and v['stage']=='early'];need(len(w)==1 and w[0]['trusted']is w[0]['targetCurrent']is w[0]['pointOwnsCanvas']is True and w[0]['delta'][:2]==a['delta']and w[0]['context']==1,'actual native owned current wheel delta')
   else:
    d,u=pointer_pair(events,a['point']);need(abs(u['x']-a['end'][0])<=1 and abs(u['y']-a['end'][1])<=1 and len([v for v in events if v['type']=='pointermove'and v['stage']=='early'and v['id']==DOC and v['buttons']==1])>=3,'actual native held movement and current release')
  elif kind in('zero','hidden'):
   y=S[a['held']];need(x['graphics']['draws']==y['graphics']['draws']<z['graphics']['draws'] and y['graphics']['clears']==x['graphics']['clears']and x['source']['layout']==y['source']['layout']==t['layout']and s['active']==y['source']['active']==t['active']and y['controls']['asset']['disabled']is True and z['controls']['asset']['disabled']is False,'actual source held native no draws/layout transitions and genuine restoration')
   if kind=='zero':
    A0=x['layout']['canvas']['inline'];B0=y['layout']['canvas']['inline'];Z0=z['layout']['canvas']['inline'];need(A0==Z0 and A0['attribute']==a['originalStyle']and B0['cssText'].rstrip()==(A0['cssText'].rstrip()+' height: 0px !important;').strip()and y['camera']['rect']['height']==0 and y['camera']['backing']==x['camera']['backing']and y['camera']['matrix']==x['camera']['matrix']and y['camera']['projection']==x['camera']['projection'],'actual source original inline style append only zero height and exact restoration')
   else:
    p=S[a['prepared']];native_visibility_stimulus(a['stimulus'],x,p,y,z);need(p['hidden']is False and p['controls']['asset']['disabled']is False and p['source']==x['source'] and p['graphics']['draws']==x['graphics']['draws'],'actual same prepared source visible after removing focus emulation, no source transition');w=[v for v in events if v['type']=='visibilitychange'and v['stage']=='early'and v['trusted']and v['targetDocument']];need(x['hidden']is z['hidden']is False and y['hidden']is True and len(w)==2 and w[0]['hidden']is True and w[1]['hidden']is False and p['ordinal']<w[0]['ordinal']<y['ordinal']<w[1]['ordinal']<z['ordinal'],'actual separate native document hidden and visible event')
    commands=a['stimulus']['commands'];wm=[q for q in commands if q['method']=='Browser.setWindowBounds'and q['params']['bounds'].get('windowState')in ('minimized','normal')];need(len(wm)==2,'actual distinct native window min/restore wall time commands')
    for e,cmd,snap in zip(w,wm,(y,z)):
     eventWall=(e['timeOrigin']+e['time'])*1_000_000;need(cmd['wallBeginNs']-2_000_000<=eventWall<=snap['driverClock']['wallEndNs']+2_000_000,'actual native trusted Document visibility event occurs during corresponding physical WM command/source checkpoint bracket')
  elif kind in('glLose','glRestore'):
   k='lose'if kind=='glLose'else'restore';e='webglcontextlost'if k=='lose'else'webglcontextrestored';w=[v for v in events if v['type']==e and v['stage']=='post-task'];inter=interval(N,x,z,'interventions');need(len(w)==len(inter)==1 and inter[0]==a['result']and inter[0]['kind']=='gl'and inter[0]['action']==k and inter[0]['context']==w[0]['context']==1 and w[0]['trusted']is w[0]['targetCurrent']is True and w[0]['phase']==0 and inter[0]['ordinal']<w[0]['ordinal']and x['graphics']['nativeLost']is(k=='restore')and z['graphics']['nativeLost']is(k=='lose'),'actual current exact native GL context loss/restore and post-task callback')
   if k=='lose':need(w[0]['defaultPrevented']is True and x['graphics']['draws']==z['graphics']['draws'],'actual native context loss default prevention and no invalid draw')
   else:need(z['graphics']['draws']>x['graphics']['draws']and inter[0]['lossToken']==next(q['token']for q in N['events']if q['type']=='webglcontextlost'and q['stage']=='post-task'),'actual exact lost context extension restored and source redrawn')
  else:need(False,'exact finite source native action '+kind)
  if change is not None:
   need(s['layoutRevision']==len(J),'actual current exact independent layout mutation prefix');J.append(change);refs[len(J)]=layout_expected(J);need(t['layoutRevision']==len(J)and t['layout']==refs[len(J)]['state']and t['example']==refs[len(J)]['example'],'actual exactly one source dry restricted layout mutation')
   pp=interval(N,x,z,'plans');need(len(pp)==1 and pp[0]['ordinal'] not in consumedPlans and type(trigger)is int and trigger<pp[0]['ordinal']<pp[0]['completedOrdinal']<z['ordinal'],'actual one source-native synchronous paint of exactly one authorized layout mutation');q=pp[0];spec=plan_spec(t['layout']);need(len(spec)==len(q['ops'])and all(o['kind']==e[0]and near(o['args'],e[1],1e-8)for o,e in zip(q['ops'],spec)),'actual authorized native plan mutation has exact independent new layout geometry');consumedPlans.add(q['ordinal']);mutations.append((q['completedOrdinal'],len(J)))
  elif kind!='staleFile':need(s['layoutRevision']==t['layoutRevision']and s['layout']==t['layout']and s['example']==t['example'],'actual passive native current source no extra layout mutation')
 initial=[p for p in N['plans']if p['ordinal']not in consumedPlans];need(len(initial)==2 and all(p['completedOrdinal']<min(q['ordinal']for q in S.values())for p in initial),'actual exact two source bootstrap plan paints and all subsequent authorized mutation plan receipts');need(mutations==sorted(mutations),'actual monotonic source mutation plan chronology')
 for x in list(S.values())+N['frames']+N['events']+list(G.values()):layout_prefix_check(x,mutations,refs)
 need(used=={q['ordinal']for q in N['hits']}and len(N['hits'])==len(N['arms'])==len(N['raySetups'])and not N['staleRayArms']and fileIDs=={q['ordinal']for q in N['fileReads']}and downloads=={q['url']for q in C['downloads']},'exact complete native physical hit/file/download consumption')
 lifecycle_check(C,sites,origin);return {'actions':len(A),'rays':len(used),'layoutMutations':len(J),'files':len(fileIDs),'downloads':len(downloads)}
def layout_prefix_check(x,mutations,refs):
 s=x.get('source')
 if s:
  rev=max([0]+[n for o,n in mutations if o<x['ordinal']]);need(s['layoutRevision']==rev and s['layout']==refs[rev]['state']and s['example']==refs[rev]['example'],'actual source layout receipt exact causal authorized plan mutation prefix, not a valid future state')
def focused_selftest():
 pos=neg=0
 def accept(f):
  nonlocal pos;f();pos+=1
 def reject(f):
  nonlocal neg
  try:f()
  except (AssertionError,KeyError,ValueError,TypeError):neg+=1;return
  raise AssertionError('expected source-native adversary refusal')
 E=oracle([]);initial=E['layout']['initial']['state'];spec=plan_spec(initial)
 accept(lambda:need(spec[0]==('fillRect',[0,0,720,450],'#102c27',None)and any(a[1][0]=='P1'for a in spec)and spec[-1][1][0].startswith('ILLUSTRATIVE RECTANGULAR'),'source finite plan'))
 accept(lambda:need(font_css('bold 20px "Twentieth Century", sans-serif',700,20)and font_css('17px "Twentieth Century", sans-serif',400,17),'native CSSOM exact pinned font'))
 for v in ['20px Arial','italic bold 20px "Twentieth Century", sans-serif','999px "Twentieth Century", sans-serif','20px "Twentieth Century", sans-serif']:reject(lambda v=v:need(font_css(v,700,20),'wrong actual source font'))
 for p in [(255,0,255),(0,255,255),(255,255,0)]:reject(lambda p=p:need(blend(p,(16,44,39),(176,216,171))>=0,'false common source backing color'))
 accept(lambda:need(blend((96,130,105),(16,44,39),(176,216,171))>=0,'actual source common alpha model'))
 e=E['states']['enhanced'];r=next(q for q in e['geometry']if q['name']=='Keyboard external service lead');accept(lambda:need(r['normal']['sha256']==E['normalProof']['canonicalSHA256'],'exact canonical source lead'))
 for v in ('000000','ffffff','ff00ff'):
  if v!='000000':reject(lambda v=v:need(distance(rgb('#'+v),matte_rgb('light'))<3,'false native source matte'))

 # Exact typed native rounded viewport vs floor backing, including positive fraction.
 import copy,tempfile
 frame={'rect':{'x':12.5,'y':20.,'width':255.625,'height':460.25,'right':268.125,'bottom':480.25},'pixelRatio':1,'backing':[255,460],'backingAfter':[255,460],'viewport':[0,0,256,460],'viewportAfter':[0,0,256,460]}
 accept(lambda:native_frame_viewport(frame))
 for k,v in [('pixelRatio',2),('backing',[256,460]),('backingAfter',[0,460]),('viewport',[0,0,255,460]),('viewportAfter',[0,0,256,461])]:
  bad=copy.deepcopy(frame);bad[k]=v;reject(lambda bad=bad:native_frame_viewport(bad))
 # Native source key press/input/change must identify the actual current enabled selected option.
 def asset_model():
  old={'source':{'asset':'enhanced','active':'root0'},'ordinal':2};new={'source':{'asset':'direct','active':'root1','view':'whole'},'ordinal':30,'controls':{'asset':{'disabled':False}}};cap={'target':'direct','key':'ArrowDown'}
  selection={'current':True,'value':'direct','options':[{'value':v,'text':t,'selected':v=='direct','disabled':False}for v,t in ASSET_TEXT]}
  ev=[{'id':'cad-asset','type':k,'stage':'early','ordinal':o,'key':'ArrowDown'if k=='keydown'else None,'trusted':True,'targetCurrent':True,'tag':'SELECT','selected':copy.deepcopy(selection)}for k,o in [('keydown',3),('input',4),('change',5)]]
  n={'events':ev,'frames':[{'ordinal':10,'afterOrdinal':11,'source':{'asset':'direct'}}]};return cap,old,new,n
 accept(lambda:asset_action(*asset_model()))
 for variant in range(7):
  cap,old,new,n=asset_model()
  if variant==0:n['events'].pop(1)
  if variant==1:n['events'][0]['key']='End'
  if variant==2:n['events'][1]['selected']['options'][1]['disabled']=True
  if variant==3:n['events'][2]['selected']['options'][1]['selected']=False
  if variant==4:n['frames'][0]['ordinal']=4
  if variant==5:n['frames'].append({'ordinal':15,'afterOrdinal':16,'source':{'asset':'enhanced'}})
  if variant==6:new['source']['active']='root0'
  reject(lambda:asset_action(cap,old,new,n))
 # Exact actual source-reachable root inline imports and children require lexical AST coordinates.
 origin='http://127.0.0.1:8123';inline='window.cadPhysicalLayout=import("/equipment/01-01/layout.mjs");';html='<script>/*µ𐐷*/'+inline+'</script>';body='/*µ𐐷*/'+inline;start=len('<script>'.encode('utf-16-le'))//2;end=start+len(body.encode('utf-16-le'))//2;site={'line':1,'column':10,'endLine':1,'endColumn':26,'path':LAYOUT,'scriptRawStart':start,'scriptRawEnd':end,'scriptBytes':len(body.encode()),'scriptSha256':SHA(body.encode()),'kind':'layout','assignment':{'line':1,'column':1}}
 with tempfile.TemporaryDirectory()as tmp:
  dp=pathlib.Path(tmp);d=dp/ENTRY.lstrip('/');d.parent.mkdir(parents=True);d.write_text(html)
  rr={'doc':{'url':origin+ROOT,'type':'Document'}};q={'url':origin+LAYOUT,'type':'Script','initiator':{'type':'script','stack':{'callFrames':[{'url':origin+ROOT,'lineNumber':1,'columnNumber':14,'scriptId':'2'}]}}}
  graph={'inlineImports':[site],'roots':[LAYOUT],'files':[]};ctx={'id':5,'auxData':{'isDefault':True,'type':'default','frameId':'F'}};tt={'scripts':[{'url':origin+ROOT,'scriptId':'2','executionContextId':5,'executionContextAuxData':ctx['auxData'],'isModule':False,'hash':site['scriptSha256']}]}
  accept(lambda:transport_owner(q,rr,dp,origin,[],graph,tt,ctx))
  assignment=copy.deepcopy(q);assignment['initiator']['stack']['callFrames'][0]['columnNumber']=1
  accept(lambda:transport_owner(assignment,rr,dp,origin,[],graph,tt,ctx))
  for point in (0,2,9):
   bad=copy.deepcopy(q);bad['initiator']['stack']['callFrames'][0]['columnNumber']=point;reject(lambda:transport_owner(bad,rr,dp,origin,[],graph,tt,ctx))
  for mode in range(10):
   a=copy.deepcopy(q);b=copy.deepcopy(tt);c=copy.deepcopy(rr);f=a['initiator']['stack']['callFrames'][0]
   if mode==0:f['columnNumber']=26
   if mode==1:f['url']=origin+'/foreign'
   if mode==2:a['initiator']['stack']['callFrames']=[]
   if mode==3:b['scripts'][0]['executionContextId']=6
   if mode==4:a['url']+='?forged=1'
   if mode==5:a['type']='Image'
   if mode==6:b['scripts'][0]['hash']='0'*64
   if mode==7:b['scripts'][0]['executionContextAuxData']['frameId']='foreign'
   if mode==8:b['scripts'][0]['executionContextAuxData']['isDefault']=False
   if mode==9:b['scripts'][0]['executionContextAuxData']['type']='isolated'
   reject(lambda:transport_owner(a,c,dp,origin,[],graph,b,ctx))
  # Same source module's static import has no initiator scriptId in actual Chromium;
  # a dynamic module import has its native immediate scriptId. Both require the same
  # privately observed exact compiled module body and default document auxiliary data.
  owner='/_astro/owner.fixture.js';child='/_astro/child.fixture.js';src=b'import "./child.fixture.js";';p=dp/owner.lstrip('/');p.parent.mkdir(parents=True);p.write_bytes(src);rr['module']={'url':origin+owner,'type':'Script'}
  edge={'path':child,'line':0,'column':7,'endLine':0,'endColumn':27,'callLine':0,'callColumn':0,'callEndLine':0,'callEndColumn':28}
  graph['files']=[{'path':owner,'bytes':len(src),'sha256':SHA(src),'edges':[child],'edgeSites':[edge]}]
  mod={'url':origin+owner,'scriptId':'7','executionContextId':5,'executionContextAuxData':ctx['auxData'],'isModule':True,'hash':SHA(src)}
  tt['scripts'].append(mod)
  m={'url':origin+child,'type':'Script','initiator':{'type':'script','url':origin+owner,'lineNumber':0,'columnNumber':7}}
  for mode in ('static','dynamic'):
   a=copy.deepcopy(m)
   if mode=='dynamic':a['initiator']['stack']={'callFrames':[dict(a['initiator'],scriptId='7')]}
   accept(lambda:transport_owner(a,rr,dp,origin,[],graph,tt,ctx))
   for variant in range(5):
    b=copy.deepcopy(tt);bad=copy.deepcopy(a)
    if variant==0:b['scripts'][1]['hash']='0'*64
    if variant==1:b['scripts'][1]['executionContextAuxData']['frameId']='foreign'
    if variant==2:b['scripts'][1]['executionContextAuxData']['type']='isolated'
    if variant==3:b['scripts'][1]['isModule']=False
    if variant==4:b['scripts'][1]['executionContextId']=10
    reject(lambda:transport_owner(bad,rr,dp,origin,[],graph,b,ctx))
  forged=copy.deepcopy(graph);forged['inlineImports'][0]['scriptRawEnd']-=1
  reject(lambda:transport_owner(q,rr,dp,origin,[],forged,tt,ctx))
 # Independent source layout revision and real source file fixture, not a fabricated native packet.
 e=layout_expected([['layer','pads'],['layer','traces'],['reset',None],['gap',True],['check',None]])
 accept(lambda:need(e['serial']==5 and e['gds']['sha256']==E['layout']['open']['gds']['sha256']and e['report']['sha256']==E['layout']['open']['report']['sha256'],'actual source restricted independent replay'))
 # Modeled source-plan glyph raster from the actual bundled source font; one fixed shared
 # native-style registration. This is a test of the verifier, not native browser evidence.
 ft=ImageFont.truetype(str(FONT),20);text2,x,y,m=spec[1][1];im=Image.new('RGB',(720,450));im.putdata([plan_background(xx,yy)for yy in range(450)for xx in range(720)])
 def tracked(im,text,x,y,ink,spacing):
  draw=ImageDraw.Draw(im)
  for j,ch in enumerate(text):draw.text((x+ft.getlength(text)-ft.getlength(text[j:])+spacing*j,y),ch,fill=ink,font=ft,anchor='ls')
 spacing=-.5;tracked(im,text2,x,y,rgb(spec[1][2]),spacing);l,t,r,b=tight_ink(ft,text2,spacing);op={'args':spec[1][1],'advance':ft.getlength(text2)+spacing*len(text2),'textAlign':'start','textBaseline':'alphabetic','inkMetrics':[-l,r,-t+source_ascent_offset(text2,20),b]}
 accept(lambda:plan_glyph(im,op,spec,1,FONT,spacing))
 for mode in range(3):
  a=Image.new('RGB',(720,450));a.putdata([plan_background(xx,yy)for yy in range(450)for xx in range(720)])
  if mode==1:tracked(a,text2,x+18,y,rgb(spec[1][2]),spacing)
  if mode==2:tracked(a,text2,x,y,(255,0,255),spacing)
  reject(lambda:plan_glyph(a,op,spec,1,FONT,spacing))
 # Source material light floor is independently derived, preserving low-value dark materials.
 row={'name':'modeled cabinet','material':[{'color':'dedad2','metalness':0.,'transparent':False,'opacity':1,'map':None}]}
 accept(lambda:need(material_color((160,159,154),row,matte_rgb('light')),'actual source modeled neutral cabinet support'))
 for p in [(0,0,0),(255,0,255),matte_rgb('light')]:reject(lambda:need(material_color(p,row,matte_rgb('light')),'false source material support'))

 # Actual source-native plan revision cannot be attached to an observation before its
 # corresponding source-paint completion, even if that future state is otherwise valid.
 refs={0:layout_expected([]),1:layout_expected([['layer','pads']])}
 def obs(rev,o):return {'ordinal':o,'source':{'layoutRevision':rev,'layout':refs[rev]['state'],'example':refs[rev]['example']}}
 accept(lambda:layout_prefix_check(obs(0,4),[(5,1)],refs));accept(lambda:layout_prefix_check(obs(1,6),[(5,1)],refs))
 reject(lambda:layout_prefix_check(obs(1,4),[(5,1)],refs));reject(lambda:layout_prefix_check(obs(0,6),[(5,1)],refs))
 valid='Error\n at wrapper (<anonymous>:1:3)\n at native ('+origin+'/_astro/three.module.fixture.js:1:3)'
 accept(lambda:need(stack_first(valid,origin)==(origin+'/_astro/three.module.fixture.js',0,2),'actual native anchored vendor source stack'))
 for tr in ['Error\n at foreign (https://foreign.invalid/main.js:1:2)\n'+valid.splitlines()[-1],'Error\n unrelated '+origin+'/_astro/three.module.fixture.js:1:3\n'+valid.splitlines()[-1]]:reject(lambda:stack_first(tr,origin))
 # Native GL upload joins exact current source backing, exact physical renderer/frame,
 # exact currently observed compiled source vendor body and immediate native call site.
 with tempfile.TemporaryDirectory()as tmp:
  dp=pathlib.Path(tmp);vp='/_astro/three.module.fixture.js';dst=dp/'published'/vp.lstrip('/');dst.parent.mkdir(parents=True);dst.write_text('r.texSubImage2D(...arguments)')
  t={'frame':{'id':'F'},'liveContexts':{'3':{'id':3,'auxData':{'isDefault':True,'type':'default','frameId':'F'}}},'scripts':[{'url':origin+vp,'isModule':True,'executionContextId':3,'executionContextAuxData':{'isDefault':True,'type':'default','frameId':'F'},'hash':SHA(dst.read_bytes()),'scriptId':'7'}],'requests':{'r':{'url':origin+vp,'type':'Script'}}}
  u={'ordinal':11,'afterOrdinal':12,'context':1,'canvas':DOC,'sourceCanvas':'cad-map','sourceCurrent':True,'width':720,'height':450,'args':['cad-map'],'method':'texSubImage2D','asset':'enhanced','active':'A','mapUUID':'m','mapVersion':1,'planOrdinal':2,'stack':'Error\n at wrapped (<anonymous>:1:9)\n at texSub ('+origin+vp+':1:1)'}
  n={'plans':[{'ordinal':2,'completedOrdinal':3}],'frames':[{'ordinal':10,'afterOrdinal':13,'source':{'active':'A'}}],'planUploads':[u]};C={'transport':t}
  accept(lambda:plan_upload_check(n,[],origin,C,dp))
  for k,v in [('sourceCanvas','foreign'),('context',2),('afterOrdinal',14),('planOrdinal',4),('args',[None]),('sourceCurrent',False),('stack','Error\n at foreign (https://foreign.invalid/main.js:1:1)\n'+u['stack'].splitlines()[-1])]:
   z=copy.deepcopy(n);z['planUploads'][0][k]=v;reject(lambda:plan_upload_check(z,[],origin,C,dp))

 # Full source-ray raster checker must reject an entirely blank viewport and
 # disconnected colored ray markers, against the actual independently loaded source mesh.
 w,h=255,340;cam=oracle(['--camera','whole',w,h]);cam['rect']={'x':0,'y':0,'width':w,'height':h,'right':w,'bottom':h};x={'camera':cam,'theme':'light','source':{'asset':'enhanced','view':'whole','pressed':None}};g={'meshes':E['states']['enhanced']['geometry']}
 blank=Image.new('RGB',(w,h),matte_rgb('light'));modelPlan=Image.new('RGB',(720,450),rgb('#102c27'));reject(lambda:raster_proof(blank,[0,0,w,h],x,g,modelPlan))
 # Every patch has actual independently computed source depth/owner and a legitimate
 # material color, but disjoint rectangles cannot establish continuous physical geometry.
 points=[];pixels=[]
 for iy in range(1,12):
  for ix in range(1,16):
   X=round(w*ix/16);Y=round(h*iy/12);pixels.append((X,Y));points.append([X+.5,Y+.5])
 rays=oracle(['--rays'],dict(asset='enhanced',pose=None,view='whole',camera=cam,width=w,height=h,points=points));rows={tuple(z['path']):z for z in g['meshes']};marker=blank.copy();draw=ImageDraw.Draw(marker)
 for (X,Y),q in zip(pixels,rays):
  if not q['hit']:continue
  z=rows[tuple(q['hit']['path'])];col=None
  for m in z['material']:
   if not m['transparent']and m['opacity']==1:
    col=rgb('#102c27')if m['map']else rgb('#'+m['color'])if m['color']else None
    if col is not None:break
  if col is not None:draw.rectangle((X-w//34,Y-h//26,X+w//34,Y+h//26),fill=col)
 reject(lambda:raster_proof(marker,[0,0,w,h],x,g,modelPlan))

 evt=lambda token,stage,o,phase:dict(token=token,stage=stage,ordinal=o,time=o,type='pointerup',id=DOC,tag='CANVAS',targetWindow=False,targetDocument=False,trusted=True,phase=phase)
 valid=[evt(1,'early',1,1),evt(1,'bubble',2,3),evt(2,'early',3,1)]
 accept(lambda:event_tokens(valid))
 for mode in range(5):
  a=copy.deepcopy(valid)
  if mode==0:a[2]['token']=1
  if mode==1:a[2]['token']=3
  if mode==2:a[1]['id']='foreign'
  if mode==3:a[0]['trusted']=False
  if mode==4:a[1]['stage']='post-task';a[1]['phase']=0
  reject(lambda:event_tokens(a))
 # Exact source historical PNG, not a generic hue tolerance; one known dominant quiet
 # footprint from the actual immutable original bitmap and the live source plan flipY convention.
 hist=historical_texture();quiet=next((x,y)for y in range(15,hist.height-15,13)for x in range(15,hist.width-15,13)if max(b-a for a,b in hist.crop((x-6,y-6,x+7,y+7)).getextrema())<=2)
 hx,hy=quiet;hh={'uv':[(hx+.5)/hist.width,(hy+.5)/hist.height]};texture=(hist,False);gcol=hist.getpixel((hx,hy))
 accept(lambda:need(texture_color(gcol,hh,texture,1),'exact source genuine historical local PNG texel'))
 for bad in [(255,0,255),(0,0,0),rgb('#d8a95c')]:reject(lambda bad=bad:need(texture_color(bad,hh,texture,1),'false source historical texture color'))
 plan=Image.new('RGB',(720,450),rgb('#102c27'));ImageDraw.Draw(plan).rectangle((40,40,100,100),fill=rgb('#d8a95c'));hp={'uv':[70.5/720,1-70.5/450]}
 accept(lambda:need(texture_color(rgb('#d8a95c'),hp,(plan,True),1),'exact independent source live-plan texture flipY and UV point'))
 reject(lambda:need(texture_color(rgb('#d8a95c'),hp,(plan,False),1),'wrong source native texture orientation'))
 reject(lambda:need(texture_color(rgb('#102c27'),hp,(plan,True),1),'wrong local source texel despite real palette'))
 # Exact current source r182 Frustum check uses actual source geometry and same
 # camera shape; no uploaded-texture bypass for an independently visible CRT.
 cr=next(z for z in E['states']['enhanced']['geometry']if z['name']=='LIVE_PLAN_SURFACE');p0={'frustumCulled':True,'mapUUID':'map','version':2,'planOrdinal':4};nn={'plans':[{'ordinal':2,'completedOrdinal':3},{'ordinal':4,'completedOrdinal':5}],'planUploads':[]}
 def framed(v):
  c=oracle(['--camera',v,274,340]);c['nativeLost']=False;return {'source':{'asset':'enhanced','pressed':None},'camera':c,'ordinal':10}
 culled=framed('keys');visible=framed('crt');accept(lambda:need(current_texture_upload(culled,cr,p0,nn)is False,'actual independent source modeled off-frustum CRT may defer upload'))
 reject(lambda:current_texture_upload(visible,cr,p0,nn))
 n2=copy.deepcopy(nn);n2['planUploads']=[{'mapUUID':'map','mapVersion':2,'planOrdinal':4,'afterOrdinal':9}]
 accept(lambda:need(current_texture_upload(visible,cr,p0,n2)is True,'actual independent visible source current map upload'))
 for key,val in [('version',1),('planOrdinal',2),('frustumCulled',False)]:
  bad=dict(p0,**{key:val});reject(lambda bad=bad:current_texture_upload(culled,cr,bad,nn))
 n3=copy.deepcopy(n2);n3['planUploads'][0]['mapVersion']=1;reject(lambda:current_texture_upload(visible,cr,p0,n3))
 # Modeled exact current native path-backed source File custody and bad CDP proof.
 f={'file':'example-intact.gds','bytes':442,'sha256':E['layout']['initial']['gds']['sha256']};xx={'frame':'F','loader':'L','url':origin+ROOT}
 sel={'method':'DOM.setFileInputFiles','response':{},'frame':'F','loader':'L','documentURL':xx['url'],'root':{'nodeId':1,'nodeType':9,'documentURL':xx['url']},'query':{'nodeId':1,'selector':'#cad-file'},'node':{'nodeId':2,'backendNodeId':3,'nodeType':1,'nodeName':'INPUT','attributes':['id','cad-file','type','file']},'request':{'nodeId':2,'files':['/actual/dist/equipment/01-01/example-intact.gds']},'file':f['file'],'bytes':442,'sha256':f['sha256']}
 a={'kind':'file','nativeSelection':sel};accept(lambda:file_selection_proof(a,xx,f))
 for k,v in [('frame','foreign'),('loader','foreign'),('sha256','0'*64),('method','synthetic DataTransfer'),('request',{'nodeId':2,'files':['/foreign/example-intact.gds']}),('response',{'unexpected':True})]:
  bad=dict(a,nativeSelection=dict(sel,**{k:v}));reject(lambda bad=bad:file_selection_proof(bad,xx,f))
 # Exact source inherited typography at the independently published media boundary,
 # with the actual native effective advance checked separately; no broad tracking waiver.
 def spcase(width):
  size=20 if width<=680 else 22;value='-0.5px'if size==20 else'-0.55px';return {'spacing':{'viewport':[width,844],'canvasFontSize':str(size)+'px','canvasLetterSpacing':value,'contextLetterSpacing':'0px','canvasFontFamily':'"TeX Gyre Schola", "Times New Roman", serif'}}
 for width in (320,680,681,768):accept(lambda width=width:need(plan_spacing(spcase(width),[width,844])==-.025*(20 if width<=680 else 22),'exact source inherited tracking at native CSS media breakpoint'))
 for k,v in [('canvasFontSize','999px'),('canvasLetterSpacing','0px'),('contextLetterSpacing','-4px'),('canvasFontFamily','Arial'),('viewport',[999,844])]:
  bad=spcase(320);bad['spacing'][k]=v;reject(lambda bad=bad:plan_spacing(bad,[320,844]))
 reject(lambda:plan_glyph(im,op,spec,1,FONT,-.55))
 graphite={'name':'source exact dark graphite','material':[{'name':'Graphite powdercoat','color':'30362f','side':0,'metalness':.25,'roughness':.65,'transparent':False,'opacity':1,'depthWrite':True,'map':None}]}
 accept(lambda:need(material_color((48,50,39),graphite,matte_rgb('dark')),'actual source dark low contrast graphite sample, not matte'))
 for rgb0,m in [((48,47,45),graphite),((48,50,39),row),((48,48,40),graphite),((50,47,40),graphite)]:reject(lambda rgb0=rgb0,m=m:need(material_color(rgb0,m,matte_rgb('dark')),'foreign or actual dark matte low contrast source sample'))
 # Modeled route-specific source title full native horizontal Range/census proof.
 t={'current':True,'tag':'H1','text':'CAD and mask workstation','overflowWrap':'anywhere','minWidth':'0px','rect':{'x':25,'y':100,'width':255,'height':104,'right':280,'bottom':204},'clientWidth':255,'scrollWidth':255,'textRects':[{'x':25,'y':101,'width':250,'height':40,'right':275,'bottom':141},{'x':25,'y':145,'width':42,'height':40,'right':67,'bottom':185}]};lay={'title':t,'viewport':[320,844],'root':{'client':[305,844]},'overflows':[]};accept(lambda:source_title_overflow(lay));wide=copy.deepcopy(lay);wide['viewport']=[768,844];wide['root']['client']=[753,844];wide['title']['overflowWrap']='normal';wide['title']['minWidth']='auto';accept(lambda:source_title_overflow(wide))
 for mode in range(5):
  bad=copy.deepcopy(lay)
  if mode==0:bad['title']['scrollWidth']=293
  if mode==1:bad['title']['overflowWrap']='normal'
  if mode==2:bad['title']['minWidth']='auto'
  if mode==3:bad['title']['textRects'][0].update(width=293,right=318)
  if mode==4:bad['title']['current']=False
  reject(lambda bad=bad:source_title_overflow(bad))
 return {'positive':pos,'negative':neg}
OLD_RUN=53139834925;OLD_HEAD='b01fc44df45cdef0f0f64c8639732f65b8864992';OLD_BRANCH='equipment/qa-01-01-cad-physical-first-1d3eba';OLD_SOURCE='1d3eba17a3ef0c354f55195d928cead9e5d9c06d';OLD_SOURCE_TREE='b0fb4c5ebd33b80db2b91f69b4a9eec9db8ad2dc';OLD_QA_TREE='99232d2c236eb5cbf95c7fa36813f892c3d82c48'
OLD_EXPECTED={'run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'event': 'push', 'status': 'completed', 'conclusion': 'failure', 'run_attempt': 1, 'workflow_id': 476690495, 'run_number': 1}, 'jobs': [{'id': 164554839426, 'name': 'capture (desktop)', 'status': 'completed', 'conclusion': 'failure', 'run_id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'run_attempt': 1, 'steps': [{'number': 1, 'name': 'Set up job', 'status': 'completed', 'conclusion': 'success'}, {'number': 2, 'name': 'Exact first natural isolated source QA push', 'status': 'completed', 'conclusion': 'success'}, {'number': 3, 'name': 'Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 4, 'name': 'Exact approved CAD V2 source and additive focused QA ancestry', 'status': 'completed', 'conclusion': 'success'}, {'number': 5, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 6, 'name': 'Pinned Node 22 source and physical oracle', 'status': 'completed', 'conclusion': 'success'}, {'number': 7, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 8, 'name': 'Pinned Node 24 exact standard production current build', 'status': 'completed', 'conclusion': 'success'}, {'number': 9, 'name': 'Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 10, 'name': 'Actual native browser prerequisites and producer/verifier modeled boundaries', 'status': 'completed', 'conclusion': 'success'}, {'number': 11, 'name': 'Genuine native physical reconstruction and source dry inspection controls', 'status': 'completed', 'conclusion': 'failure'}, {'number': 12, 'name': 'Exact complete native artifact file/member inventory', 'status': 'completed', 'conclusion': 'success'}, {'number': 13, 'name': 'Run actions/upload-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 23, 'name': 'Post Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 24, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 25, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 26, 'name': 'Post Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 27, 'name': 'Complete job', 'status': 'completed', 'conclusion': 'success'}]}, {'id': 164554839845, 'name': 'capture (narrow_320)', 'status': 'completed', 'conclusion': 'success', 'run_id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'run_attempt': 1, 'steps': [{'number': 1, 'name': 'Set up job', 'status': 'completed', 'conclusion': 'success'}, {'number': 2, 'name': 'Exact first natural isolated source QA push', 'status': 'completed', 'conclusion': 'success'}, {'number': 3, 'name': 'Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 4, 'name': 'Exact approved CAD V2 source and additive focused QA ancestry', 'status': 'completed', 'conclusion': 'success'}, {'number': 5, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 6, 'name': 'Pinned Node 22 source and physical oracle', 'status': 'completed', 'conclusion': 'success'}, {'number': 7, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 8, 'name': 'Pinned Node 24 exact standard production current build', 'status': 'completed', 'conclusion': 'success'}, {'number': 9, 'name': 'Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 10, 'name': 'Actual native browser prerequisites and producer/verifier modeled boundaries', 'status': 'completed', 'conclusion': 'success'}, {'number': 11, 'name': 'Genuine native physical reconstruction and source dry inspection controls', 'status': 'completed', 'conclusion': 'success'}, {'number': 12, 'name': 'Exact complete native artifact file/member inventory', 'status': 'completed', 'conclusion': 'success'}, {'number': 13, 'name': 'Run actions/upload-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 23, 'name': 'Post Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 24, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 25, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 26, 'name': 'Post Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 27, 'name': 'Complete job', 'status': 'completed', 'conclusion': 'success'}]}, {'id': 164554839693, 'name': 'capture (narrow_390)', 'status': 'completed', 'conclusion': 'success', 'run_id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'run_attempt': 1, 'steps': [{'number': 1, 'name': 'Set up job', 'status': 'completed', 'conclusion': 'success'}, {'number': 2, 'name': 'Exact first natural isolated source QA push', 'status': 'completed', 'conclusion': 'success'}, {'number': 3, 'name': 'Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 4, 'name': 'Exact approved CAD V2 source and additive focused QA ancestry', 'status': 'completed', 'conclusion': 'success'}, {'number': 5, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 6, 'name': 'Pinned Node 22 source and physical oracle', 'status': 'completed', 'conclusion': 'success'}, {'number': 7, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 8, 'name': 'Pinned Node 24 exact standard production current build', 'status': 'completed', 'conclusion': 'success'}, {'number': 9, 'name': 'Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 10, 'name': 'Actual native browser prerequisites and producer/verifier modeled boundaries', 'status': 'completed', 'conclusion': 'success'}, {'number': 11, 'name': 'Genuine native physical reconstruction and source dry inspection controls', 'status': 'completed', 'conclusion': 'success'}, {'number': 12, 'name': 'Exact complete native artifact file/member inventory', 'status': 'completed', 'conclusion': 'success'}, {'number': 13, 'name': 'Run actions/upload-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 23, 'name': 'Post Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 24, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 25, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 26, 'name': 'Post Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 27, 'name': 'Complete job', 'status': 'completed', 'conclusion': 'success'}]}, {'id': 164554839767, 'name': 'capture (narrow_768)', 'status': 'completed', 'conclusion': 'success', 'run_id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'run_attempt': 1, 'steps': [{'number': 1, 'name': 'Set up job', 'status': 'completed', 'conclusion': 'success'}, {'number': 2, 'name': 'Exact first natural isolated source QA push', 'status': 'completed', 'conclusion': 'success'}, {'number': 3, 'name': 'Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 4, 'name': 'Exact approved CAD V2 source and additive focused QA ancestry', 'status': 'completed', 'conclusion': 'success'}, {'number': 5, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 6, 'name': 'Pinned Node 22 source and physical oracle', 'status': 'completed', 'conclusion': 'success'}, {'number': 7, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 8, 'name': 'Pinned Node 24 exact standard production current build', 'status': 'completed', 'conclusion': 'success'}, {'number': 9, 'name': 'Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 10, 'name': 'Actual native browser prerequisites and producer/verifier modeled boundaries', 'status': 'completed', 'conclusion': 'success'}, {'number': 11, 'name': 'Genuine native physical reconstruction and source dry inspection controls', 'status': 'completed', 'conclusion': 'success'}, {'number': 12, 'name': 'Exact complete native artifact file/member inventory', 'status': 'completed', 'conclusion': 'success'}, {'number': 13, 'name': 'Run actions/upload-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 23, 'name': 'Post Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 24, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 25, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 26, 'name': 'Post Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 27, 'name': 'Complete job', 'status': 'completed', 'conclusion': 'success'}]}, {'id': 164556733537, 'name': 'strict-union', 'status': 'completed', 'conclusion': 'failure', 'run_id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba', 'run_attempt': 1, 'steps': [{'number': 1, 'name': 'Set up job', 'status': 'completed', 'conclusion': 'success'}, {'number': 2, 'name': 'Initialize current independent strict artifact', 'status': 'completed', 'conclusion': 'success'}, {'number': 3, 'name': 'Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 4, 'name': 'Exact approved CAD V2 source and additive focused QA ancestry', 'status': 'completed', 'conclusion': 'success'}, {'number': 5, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 6, 'name': 'Pinned Node 22 source and physical oracle', 'status': 'completed', 'conclusion': 'success'}, {'number': 7, 'name': 'Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 8, 'name': 'Pinned Node 24 exact standard production current build', 'status': 'completed', 'conclusion': 'success'}, {'number': 9, 'name': 'Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'success'}, {'number': 10, 'name': 'Independently modeled and exact current union prerequisites', 'status': 'completed', 'conclusion': 'success'}, {'number': 11, 'name': 'Run actions/download-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 12, 'name': 'Retain exact independently built current requested resource bodies', 'status': 'completed', 'conclusion': 'success'}, {'number': 13, 'name': 'Exact current first natural four-case physical union', 'status': 'completed', 'conclusion': 'failure'}, {'number': 14, 'name': 'Run actions/upload-artifact@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 25, 'name': 'Post Run actions/setup-python@v5', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 26, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 27, 'name': 'Post Run actions/setup-node@v4', 'status': 'completed', 'conclusion': 'skipped'}, {'number': 28, 'name': 'Post Run actions/checkout@v4', 'status': 'completed', 'conclusion': 'success'}, {'number': 29, 'name': 'Complete job', 'status': 'completed', 'conclusion': 'success'}]}], 'artifacts': [{'id': 18401963210, 'name': 'cad-physical-desktop', 'size_in_bytes': 2553163, 'digest': 'sha256:9e4bf4d1927fa1fac1165f13085b60f00d7bae5625fc5f617ec007868dfe56cd', 'workflow_run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba'}}, {'id': 18402305177, 'name': 'cad-physical-narrow_320', 'size_in_bytes': 3637946, 'digest': 'sha256:04072f2ec16b3acd7073126ee928a287de7db7abd12186e601409394d6c8cf43', 'workflow_run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba'}}, {'id': 18400644546, 'name': 'cad-physical-narrow_390', 'size_in_bytes': 3923985, 'digest': 'sha256:026786675cb33cbfd2776216e7e392c22a19af750ade242a5fb774609af60031', 'workflow_run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba'}}, {'id': 18401857556, 'name': 'cad-physical-narrow_768', 'size_in_bytes': 4721641, 'digest': 'sha256:885cb885f0fac5db18e79eaae7fa270019ff2fc52f9ed8881606e32786e8b044', 'workflow_run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba'}}, {'id': 18402021534, 'name': 'cad-physical-strict-union', 'size_in_bytes': 1473946, 'digest': 'sha256:8047a1a42012867c5def2461ce5ad3d54c02c76e6acbdf120230852d79480ba3', 'workflow_run': {'id': 53139834925, 'head_sha': 'b01fc44df45cdef0f0f64c8639732f65b8864992', 'head_branch': 'equipment/qa-01-01-cad-physical-first-1d3eba'}}]}
OLD_ZIP_MEMBERS={'cad-physical-desktop': 56, 'cad-physical-narrow_320': 96, 'cad-physical-narrow_390': 96, 'cad-physical-narrow_768': 96, 'cad-physical-strict-union': 65}
OLD_CSS_PATH='/_astro/review.DbQSRDT9.css';OLD_CSS_SHA256='fd54e92e3a7203094e32de11a0e40a03d1e9eaba3159598a753f204804dc8841';OLD_ENTRY_SHA256='62bbf2612adc9fb6b9bd39dad6dca966eebbac628083e7a1c8472b754589027b';OLD_TITLE_DELTA=b'@media(max-width:680px){body:has(#cad-physical) .hero .pageTitle{min-width:0;overflow-wrap:anywhere}}'
def prior_values(run,jobs,arts):
 rk=('id','head_sha','head_branch','event','status','conclusion','run_attempt','workflow_id','run_number')
 jk=('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')
 sk=('number','name','status','conclusion')
 ak=('id','name','size_in_bytes','digest')
 need(jobs['total_count']==len(jobs['jobs'])==5 and arts['total_count']==len(arts['artifacts'])==5,'exact five prior official jobs/artifacts')
 return {'run':{k:run[k]for k in rk},'jobs':sorted([{**{k:j[k]for k in jk},'steps':[{k:s[k]for k in sk}for s in j['steps']]}for j in jobs['jobs']],key=lambda q:q['name']),'artifacts':sorted([{**{k:a[k]for k in ak},'workflow_run':{k:a['workflow_run'][k]for k in ('id','head_sha','head_branch')}}for a in arts['artifacts']],key=lambda q:q['name'])}

def prior_metadata(root):
 values=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(values==OLD_EXPECTED,'exact immutable prior first natural official RED run, five terminal jobs and actual artifact roster')
 return {'run':OLD_RUN,'head':OLD_HEAD,'branch':OLD_BRANCH,'conclusion':'failure','receipt':SHA(json.dumps(values,sort_keys=True,separators=(',',':')).encode())}
def prior_zip(path,expected):
 raw=path.read_bytes();need(len(raw)==expected['size_in_bytes']and 'sha256:'+SHA(raw)==expected['digest'],'exact prior original official immutable artifact ZIP bytes')
 z=zipfile.ZipFile(io.BytesIO(raw));names=z.namelist();need(len(names)==OLD_ZIP_MEMBERS[expected['name']]and len(names)==len(set(names))and all(n and not n.startswith('/')and '..'not in n.split('/') for n in names)and z.testzip()is None,'exact prior raw original artifact CRC/member roster')
 return z
def prior_capture(z,name):
 def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
 inv=get('artifact-inventory.json');files=inv['files'];actual={i.filename for i in z.infolist()if not i.is_dir()and i.filename!='artifact-inventory.json'};need(actual==set(files)and inv['runner']==get('runner.json'),'exact prior old capture inventory')
 for n,v in files.items():
  b=z.read(n);need(v=={'bytes':len(b),'sha256':SHA(b)},'exact prior retained raw member body '+n)
 l=get('lineage.json');r=get('runner.json');st=get('status.json');c=get('capture.json');need(l['sourceCommit']==OLD_SOURCE and l['sourceTree']==OLD_SOURCE_TREE and l['qa']==OLD_HEAD and l['qaTree']==OLD_QA_TREE and r['GITHUB_RUN_ID']==str(OLD_RUN)and r['GITHUB_SHA']==OLD_HEAD and r['GITHUB_REF']=='refs/heads/'+OLD_BRANCH and st['revision']==c['revision']==OLD_HEAD,'exact archived old source/QA branch/capture identity')
 for f in ('source22.tap','source24.tap'):
  t=z.read(f).decode();need(re.search(r'^# tests 15$',t,re.M)and re.search(r'^# pass 15$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'actual prior completed old source regression')
 if name=='cad-physical-desktop':
  need(st['error'].splitlines()[-1]=='playwright._impl._errors.TimeoutError: Page.wait_for_function: Timeout 15000ms exceeded.'and c['native'] is None and len(c['actions'])==14 and c['actions'][-1]['name']=='export-open-report'and c['snapshots'][-1]['name']=='import-intact:before'and c['files']==[],'immutable first desktop RED incomplete native imported-file proof')
 else:
  n=c['native'];need(st['error']is None and len(c['actions'])==24 and len(c['images'])==13 and len(n['arms'])==5 and len(n['hits'])==2 and [h['hit']['name']for h in n['hits']]==['LAYER_TRACES_cap','RUN_CHECK_cap']and [h['armOrdinal']for h in n['hits']]==[n['arms'][0]['ordinal'],n['arms'][2]['ordinal']] and n['hits'][0]['ordinal']>n['arms'][1]['ordinal'] and n['hits'][1]['ordinal']>n['arms'][3]['ordinal'],'immutable prior narrow native ray proof shifted/incomplete, no retrospective synthesis')
  if name=='cad-physical-narrow_320':
   a=c['snapshots'][-1]['layout']['root'];need(a['client'][0]==305 and a['scroll'][0]==318,'immutable prior narrow source title overflow actual width')
def prior_source_publication(old,new):
 a0=json.loads(old.read('compiled-manifest.json'),object_pairs_hook=unique_pairs);b0=read(new/'compiled-manifest.json')
 a={r['path']:r for r in a0['files']if r['path']!=ENTRY};b={r['path']:r for r in b0['files']if r['path']!=ENTRY};need(a==b and a0['roots']==b0['roots']and a0['islands']==b0['islands'],'exact unchanged old/current independently built source module graph and Astro owners')
 for path,q in a.items():need(old.read('raw/'+path.lstrip('/'))==(new/'raw'/path.lstrip('/')).read_bytes(),'exact old/current source JavaScript byte preservation')
 oldcss=old.read('published/'+OLD_CSS_PATH.lstrip('/'));oldhtml=old.read('raw/'+ENTRY.lstrip('/'));need(len(oldcss)==1547 and SHA(oldcss)==OLD_CSS_SHA256 and SHA(oldhtml)==OLD_ENTRY_SHA256,'exact immutable prior original source raw HTML/CSS')
 current=(new/'raw'/ENTRY.lstrip('/')).read_bytes();links=re.findall(rb'<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"',current);candidates=[]
 for p in links:
  path=p.decode();f=new/'published'/path.lstrip('/')
  if path.startswith('/_astro/review.')and f.is_file():
   body=f.read_bytes()
   if b'#cad-physical{min-width:0}'in body:candidates.append((p,body))
 need(len(candidates)==1,'exact current independently retained dedicated route-only CSS');p,css=candidates[0];need(css.count(OLD_TITLE_DELTA)==1 and css.replace(OLD_TITLE_DELTA,b'',1)==oldcss and current.count(p)==1 and current.replace(p,OLD_CSS_PATH.encode(),1)==oldhtml,'exact one route-only responsive source title correction; current emitted CSS/HTML inverse matches old actual bytes')
 old_p=json.loads(old.read('source-pins.json'),object_pairs_hook=unique_pairs);new_p=read(new/'source-pins.json');need(len(old_p)==len(new_p)==72 and [r['path']for r in old_p]==[r['path']for r in new_p],'exact old/current source pin ancestry roster');changed=[r['path']for r,n in zip(old_p,new_p)if r!=n];need(changed==['docs/equipment-development/01-01-cad-physical-review.md','src/pages/simulations/equipment/01-01/review.astro','tests/equipment-01-01-physical.test.mjs'],'exact three approved route title correction source paths')
 for f in ('oracle.json','oracle22.json'):need(old.read(f)==(new/f).read_bytes(),'exact old/current source independent geometry and solver unchanged')
def prior_history(root,common):
 marker=prior_metadata(root);need(marker==read(common/'prior-first-verified.json'),'exact current independently repeated prior official metadata receipt')
 for a in OLD_EXPECTED['artifacts']:
  name=a['name']
  with prior_zip(root/(name+'.zip'),a)as z:
   if name=='cad-physical-strict-union':
    need(z.read('union.json')==b'', 'immutable first official strict aggregate RED empty success packet')
    l=json.loads(z.read('lineage.json'));need(l['sourceCommit']==OLD_SOURCE and l['qa']==OLD_HEAD and l['qaTree']==OLD_QA_TREE,'immutable prior independently built old source comparator')
    prior_source_publication(z,common)
   else:prior_capture(z,name)
 return marker

# Exact independent physical capture aggregate, first natural branch only.
SECOND_RUN=53142427483;SECOND_HEAD='3fca96358e096c09d0e5197756b17b1c4f8f3e4f';SECOND_BRANCH='equipment/qa-01-01-cad-physical-second-5e1254';SECOND_QA_TREE='e5c7ab49901337b1791906f8057a6602a902ce30'
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53142427483,\"status\":\"completed\",\"conclusion\":\"failure\",\"workflow_id\":476690495,\"run_number\":2,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"event\":\"push\",\"run_attempt\":1},\"jobs\":[{\"id\":164562987243,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":13,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164562987681,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164562987651,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164562987534,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":25,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":26,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":27,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":28,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164564685661,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain prior official native RED originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":16,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":30,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":31,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":32,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18403217105,\"name\":\"cad-physical-desktop\",\"size_in_bytes\":4923855,\"digest\":\"sha256:0eb2b71399e3ec0d44ff8c4d83c0732e727a7995da91a1e071993811c00299a9\",\"workflow_run\":{\"id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\"}},{\"id\":18402138947,\"name\":\"cad-physical-narrow_320\",\"size_in_bytes\":3701804,\"digest\":\"sha256:26e2b3a5bb7799a99ced410511d4b207b9aec62ae32738a9b316f9a682c807c7\",\"workflow_run\":{\"id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\"}},{\"id\":18403600178,\"name\":\"cad-physical-narrow_390\",\"size_in_bytes\":3932582,\"digest\":\"sha256:3a9ad37080b5a804aade3da43960e0ea4e1fba497609b5b4781b5a0ed5fc137e\",\"workflow_run\":{\"id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\"}},{\"id\":18402443039,\"name\":\"cad-physical-narrow_768\",\"size_in_bytes\":4730803,\"digest\":\"sha256:ee5ce1a6e7a49d73d1bb160dd414ed489a3c75d01c6cba5da55763c33d699b18\",\"workflow_run\":{\"id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\"}},{\"id\":18403700808,\"name\":\"cad-physical-strict-union\",\"size_in_bytes\":17646322,\"digest\":\"sha256:a018061b0691eb227eb11cbe998b4962398f524cd303a38fe95c9ae5d77de987\",\"workflow_run\":{\"id\":53142427483,\"head_sha\":\"3fca96358e096c09d0e5197756b17b1c4f8f3e4f\",\"head_branch\":\"equipment/qa-01-01-cad-physical-second-5e1254\"}}]}")
SECOND_ZIP_MEMBERS={'cad-physical-desktop':74,'cad-physical-narrow_320':100,'cad-physical-narrow_390':100,'cad-physical-narrow_768':100,'cad-physical-strict-union':74}
def second_prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==SECOND_EXPECTED,'exact immutable second prior official RED run, three green narrow and desktop/strict RED, exact native artifact roster')
 return dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,conclusion='failure',receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def second_prior_zip(root,common):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in SECOND_EXPECTED['artifacts']},'exact five original second official artifacts')
 firstMarker=read(common/'prior-first-verified.json');need(prior_metadata(common/'prior-first')==firstMarker,'actual independently repeated first official prior RED custody')
 for a in SECOND_EXPECTED['artifacts']:
  name=a['name'];p=root/(name+'.zip');raw=p.read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact second official immutable original raw ZIP bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();need(len(names)==len(set(names))==SECOND_ZIP_MEMBERS[name]and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact second original raw CRC/member roster')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   l=get('lineage.json');exact_lineage(l,SECOND_HEAD);need(l['qaTree']==SECOND_QA_TREE,'exact second official frozen QA tree and same approved current source')
   for f in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact second and independently rebuilt current unchanged source bytes '+f)
   graph=get('compiled-manifest.json')
   for g in graph['files']:
    f='raw/'+g['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes(),'exact second and independently rebuilt current source actual compiled graph module '+f)
   for f in ('source22.tap','source24.tap'):
    t=z.read(f).decode();need(re.search(r'^# tests 16$',t,re.M)and re.search(r'^# pass 16$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'exact retained second approved source dual TAP16')
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':18}and get('browser-selftest.json')=={'positive':24,'negative':21}and get('union-selftest.json')=={'positive':33,'negative':117},'exact original second modeled QA prerequisite receipts, not current new visibility proof')
   need(get('prior-first-verified.json')==firstMarker,'exact second original first prior official normalized metadata')
   if name=='cad-physical-strict-union':
    need(z.read('union.json')==b'','immutable second official strict RED empty aggregate')
    j=get('jobs.json');rows=j['jobs'];oldJobs={r['name']:r for r in SECOND_EXPECTED['jobs']}
    need(j['total_count']==len(rows)==5 and {r['name']for r in rows}==set(oldJobs),'exact second strict retained preterminal official job roster')
    for r in rows:
     w=oldJobs[r['name']];need(r['id']==w['id'] and r['head_sha']==SECOND_HEAD and r['head_branch']==SECOND_BRANCH and r['run_id']==SECOND_RUN and r['run_attempt']==1,'exact second strict historical official job identity')
     need((r['status'],r['conclusion'])==('in_progress',None) if r['name']=='strict-union'else (r['status'],r['conclusion'])==(w['status'],w['conclusion']),'exact historical desktop RED and three narrow green; strict preterminal only')
    for f in names:
     if f.startswith('published/')and not f.endswith('/'):need(z.read(f)==(common/f).read_bytes(),'exact second unchanged independent standard production source published bytes '+f)
    nested={f for f in names if f.startswith('prior-first/')and f.endswith('.zip')}
    need(nested=={'prior-first/'+r['name']+'.zip'for r in OLD_EXPECTED['artifacts']},'exact second strict nested five immutable first prior raw originals')
    for f in nested:need(z.read(f)==(common/f).read_bytes(),'exact second strict nested prior first original raw bytes '+f)
    need(prior_values(*(get('prior-first/'+f)for f in ('run.json','jobs.json','artifacts.json')))==OLD_EXPECTED,'exact original second strict nested first official metadata')
    continue
   inv=get('artifact-inventory.json');files=inv['files'];actual={n.filename for n in z.infolist()if not n.is_dir()and n.filename!='artifact-inventory.json'}
   r=get('runner.json');need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(SECOND_RUN)and r['GITHUB_SHA']==SECOND_HEAD and r['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1','exact immutable second original capture native runner and full inventory')
   for f,v in files.items():
    b=z.read(f);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second raw original artifact member '+f)
   need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact retained second isolated branch first natural push')
   need(prior_values(*(get('prior-first/'+f)for f in ('run.json','jobs.json','artifacts.json')))==OLD_EXPECTED,'exact second original capture independently repeated first official metadata')
   st=get('status.json');c=get('capture.json');N=c['native'];need(st['revision']==c['revision']==SECOND_HEAD and st['pageerrors']==[] and st['case']==c['case']==name.removeprefix('cad-physical-'),'exact second original capture status/revision and no page errors')
   need(len(c['images'])==13 and N['staleRayArms']==[] and len(N['arms'])==len(N['raySetups'])==len(N['hits']),'exact old second completed genuine intended ray setup/return roster')
   if name=='cad-physical-desktop':
    end=c['snapshots'][-1];need(st['error'].splitlines()[-1]=='playwright._impl._errors.TimeoutError: Page.wait_for_function: Timeout 15000ms exceeded.'and 'self.hidden()'in st['error'] and end['name']=='hidden:before'and end['ordinal']==954 and end['hidden']is False and end['controls']['asset']['disabled']is False and len(c['actions'])==44 and len(c['snapshots'])==117 and len(c['geometry'])==27 and len(c['files'])==len(c['downloads'])==3 and len(N['hits'])==7 and not c['lifecycle']and not any(v['ordinal']>954 for v in N['events'])and len(c['transport']['requests'])==31 and c['transport']['bodies']=={},'immutable second desktop RED at absent actual native hidden transition after genuine earlier operations; no native terminal or retrospectively synthesized browser result')
   else:
    need(st['error']is None and len(c['actions'])==24 and len(c['snapshots'])==75 and len(c['geometry'])==21 and len(N['hits'])==5 and len(c['transport']['requests'])==len(c['transport']['bodies'])==31 and c['snapshots'][-1]['name']=='terminal:before'and c['files']==c['downloads']==c['lifecycle']==[],'immutable second three original narrow capture greens with genuine actual terminal receipt, not new verification')
 return True
def second_prior_history(root,common):
 marker=second_prior_metadata(root);need(marker==read(common/'prior-second-verified.json'),'exact independently repeated second prior official metadata receipt')
 second_prior_zip(root,common)
 return marker
THIRD_RUN=53144730562;THIRD_HEAD='75eab166865219cd13a0b4d476be49a158dff2e8';THIRD_BRANCH='equipment/qa-01-01-cad-physical-third-5e1254';THIRD_QA_TREE='0cde037ec0cbfaf5019f61efa219e58045bad393'
THIRD_EXPECTED=json.loads("{\"run\":{\"id\":53144730562,\"status\":\"completed\",\"conclusion\":\"failure\",\"workflow_id\":476690495,\"run_number\":3,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"event\":\"push\",\"run_attempt\":1},\"jobs\":[{\"id\":164570216200,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":13,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":14,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164570216220,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":13,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":14,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164570216199,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":13,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":14,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164570216032,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact third natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":13,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":14,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164570271337,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain prior official native RED originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Retain exact second official native partial originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":17,\"name\":\"Exact current third natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":18,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":34,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":35,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":36,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":37,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18403628237,\"name\":\"cad-physical-desktop\",\"size_in_bytes\":196,\"digest\":\"sha256:1481e248c8d22aa2bce0a34d76804edabb67ad838124e093d32fb50c6929b25f\",\"workflow_run\":{\"id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\"}},{\"id\":18403073724,\"name\":\"cad-physical-narrow_320\",\"size_in_bytes\":196,\"digest\":\"sha256:59a8f6ea377bfab9a6fa7fe67d967a83f7b9cd7627da37036b263930603925cb\",\"workflow_run\":{\"id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\"}},{\"id\":18403473632,\"name\":\"cad-physical-narrow_390\",\"size_in_bytes\":196,\"digest\":\"sha256:59a8f6ea377bfab9a6fa7fe67d967a83f7b9cd7627da37036b263930603925cb\",\"workflow_run\":{\"id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\"}},{\"id\":18403588633,\"name\":\"cad-physical-narrow_768\",\"size_in_bytes\":196,\"digest\":\"sha256:1481e248c8d22aa2bce0a34d76804edabb67ad838124e093d32fb50c6929b25f\",\"workflow_run\":{\"id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\"}},{\"id\":18403074148,\"name\":\"cad-physical-strict-union\",\"size_in_bytes\":51516560,\"digest\":\"sha256:64221f91dcf2726a80beae4910503a5de9d6096a35669dfa6f7aac3f5c172927\",\"workflow_run\":{\"id\":53144730562,\"head_sha\":\"75eab166865219cd13a0b4d476be49a158dff2e8\",\"head_branch\":\"equipment/qa-01-01-cad-physical-third-5e1254\"}}]}")
def third_prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==THIRD_EXPECTED,'exact immutable third prior official four pre-checkout capture RED and strict RED, exact original artifact roster')
 return dict(run=THIRD_RUN,head=THIRD_HEAD,branch=THIRD_BRANCH,conclusion='failure',precheckout=True,nativeEvidence=False,receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def third_prior_zip(root,common):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in THIRD_EXPECTED['artifacts']},'exact five original third official failed branch event artifacts')
 first=read(common/'prior-first-verified.json');second=read(common/'prior-second-verified.json')
 need(prior_metadata(common/'prior-first')==first and second_prior_metadata(common/'prior-second')==second,'exact independently repeated first and second official prior RED receipts')
 for a in THIRD_EXPECTED['artifacts']:
  n=a['name'];raw=(root/(n+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact third immutable prior official raw artifact ZIP bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=n=='cad-physical-strict-union'
   need(len(names)==len(set(names))==(53 if strict else 1) and all(v and not v.startswith('/')and '..'not in v.split('/')for v in names)and z.testzip()is None,'exact third original raw CRC/member roster')
   if not strict:
    need(names==['artifact-inventory.json']and z.read('artifact-inventory.json')==b'{\n  "runner": null,\n  "files": {}\n}\n','immutable third actual capture failed initial natural push receipt before runner/lineage/source/browser records; no manufactured event or native evidence')
    continue
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   line=get('lineage.json');exact_lineage(line,THIRD_HEAD);need(line['qaTree']==THIRD_QA_TREE,'exact third strict actual same approved source build and isolated frozen QA tree')
   need(z.read('union.json')==b''and not any(v.startswith('published/')or v.endswith('/capture.json')or v=='capture.json'for v in names),'immutable third official failed strict aggregate, no current native published body or native capture')
   for f in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact third old and independently rebuilt current unchanged source bytes '+f)
   for q in get('compiled-manifest.json')['files']:
    f='raw/'+q['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes(),'exact third independent source compiled raw body '+f)
   for f in ('source22.tap','source24.tap'):
    s=z.read(f).decode();need(re.search(r'^# tests 16$',s,re.M)and re.search(r'^# pass 16$',s,re.M)and re.search(r'^# fail 0$',s,re.M),'exact retained third same source dual TAP16')
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':18}and get('browser-selftest.json')=={'positive':25,'negative':24}and get('union-selftest.json')=={'positive':35,'negative':133},'exact historical third modeled native prerequisites, never a natural browser run')
   j=get('jobs.json');rows=j['jobs'];old={q['name']:q for q in THIRD_EXPECTED['jobs']};need(j['total_count']==len(rows)==5 and {q['name']for q in rows}==set(old),'exact retained third strict own preterminal official job roster')
   for q in rows:
    e=old[q['name']];need(q['id']==e['id']and q['head_sha']==THIRD_HEAD and q['head_branch']==THIRD_BRANCH and q['run_id']==THIRD_RUN and q['run_attempt']==1,'exact third strict retained official job identity')
    need((q['status'],q['conclusion'])==('in_progress',None)if q['name']=='strict-union'else(q['status'],q['conclusion'])==('completed','failure'),'exact third prior all four capture RED and strict preterminal in original aggregate')
   for label,expected,marker in [('prior-first',OLD_EXPECTED,first),('prior-second',SECOND_EXPECTED,second)]:
    need(get(label+'-verified.json')==marker and prior_values(*(get(label+'/'+f)for f in ('run.json','jobs.json','artifacts.json')))==expected,'exact third strict nested official previous RED metadata')
    nset={n for n in names if n.startswith(label+'/')and n.endswith('.zip')};need(nset=={label+'/'+a['name']+'.zip'for a in expected['artifacts']},'exact third strict nested five previous original raw files')
    for f in nset:need(z.read(f)==(common/f).read_bytes(),'exact immutable third strict nested earlier official raw archive bytes '+f)
 return True
def third_prior_history(root,common):
 m=third_prior_metadata(root);need(m==read(common/'prior-third-verified.json'),'exact independently repeated third official RED metadata')
 third_prior_zip(root,common);return m
FOURTH_RUN=53145840265;FOURTH_HEAD='ef43d7011b193a305b0a4ae15e88b7a835ab4539';FOURTH_BRANCH='equipment/qa-01-01-cad-physical-fourth-5e1254';FOURTH_QA_TREE='bdd6ac3e07055a749852134a2a422586ffe6bb3c'
FOURTH_EXPECTED=json.loads("{\"run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"event\":\"push\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_attempt\":1,\"workflow_id\":476690495,\"run_number\":4},\"jobs\":[{\"id\":164573712922,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact fourth natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain exact immutable third official pre-checkout and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":15,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":30,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":31,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":32,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164573712615,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact fourth natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain exact immutable third official pre-checkout and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":30,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":31,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":32,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164573712904,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact fourth natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain exact immutable third official pre-checkout and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":30,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":31,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":32,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164573712864,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Exact fourth natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain exact immutable third official pre-checkout and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":29,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":30,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":31,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":32,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":33,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]},{\"id\":164575553502,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\",\"run_attempt\":1,\"steps\":[{\"number\":1,\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":2,\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":3,\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":4,\"name\":\"Exact approved CAD V2 source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":5,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":6,\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":7,\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":8,\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":9,\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":10,\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":11,\"name\":\"Verify immutable first official native RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":12,\"name\":\"Retain exact immutable second official native desktop and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":13,\"name\":\"Retain exact immutable third official pre-checkout and strict RED metadata\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":14,\"name\":\"Retain prior official native RED originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":15,\"name\":\"Retain exact second official native partial originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":16,\"name\":\"Retain exact third official pre-checkout and strict originals once in strict history\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":17,\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":18,\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":19,\"name\":\"Exact current fourth natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\"},{\"number\":20,\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":37,\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":38,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":39,\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\"},{\"number\":40,\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\"},{\"number\":41,\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\"}]}],\"artifacts\":[{\"id\":18404935473,\"name\":\"cad-physical-desktop\",\"size_in_bytes\":4936593,\"digest\":\"sha256:643ebcdf2875df8cdaa8df19749d84425f8302b3411b0546406d3263916ffc24\",\"workflow_run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\"}},{\"id\":18404236942,\"name\":\"cad-physical-narrow_320\",\"size_in_bytes\":3712380,\"digest\":\"sha256:b80da7b6b767d6696fb92fff16b02656b2f86dde2a86d41faf08b53cec1bf452\",\"workflow_run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\"}},{\"id\":18403004666,\"name\":\"cad-physical-narrow_390\",\"size_in_bytes\":3943586,\"digest\":\"sha256:02eee63c01370a3971d738c6f0d4e6eea7a9e754587de6505efb73abe692f987\",\"workflow_run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\"}},{\"id\":18404831311,\"name\":\"cad-physical-narrow_768\",\"size_in_bytes\":4743321,\"digest\":\"sha256:7d28bc833a8b90ff6129d8102624d0b76989803cf1eae5bf4b93d96121ce1a4a\",\"workflow_run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\"}},{\"id\":18404956777,\"name\":\"cad-physical-strict-union\",\"size_in_bytes\":103956911,\"digest\":\"sha256:39894189c634974bcf1fe45234d0b4dc52931f6f84d09758e4dd7c45a00c249c\",\"workflow_run\":{\"id\":53145840265,\"head_sha\":\"ef43d7011b193a305b0a4ae15e88b7a835ab4539\",\"head_branch\":\"equipment/qa-01-01-cad-physical-fourth-5e1254\"}}]}")
FOURTH_ZIP_MEMBERS={'cad-physical-desktop':82,'cad-physical-narrow_320':108,'cad-physical-narrow_390':108,'cad-physical-narrow_768':108,'cad-physical-strict-union':92}
def fourth_prior_metadata(root):
 v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')));need(v==FOURTH_EXPECTED,'exact fourth official desktop native visibility RED, three narrow GREEN, strict RED and immutable original artifact roster')
 return dict(run=FOURTH_RUN,head=FOURTH_HEAD,branch=FOURTH_BRANCH,conclusion='failure',visibilityUnverified=True,receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode()))
def fourth_prior_zip(root,common):
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in FOURTH_EXPECTED['artifacts']},'exact five original fourth official artifacts')
 past=[('prior-first',OLD_EXPECTED,prior_metadata),('prior-second',SECOND_EXPECTED,second_prior_metadata),('prior-third',THIRD_EXPECTED,third_prior_metadata)]
 markers={label:fn(common/label)for label,expected,fn in past}
 need(all(markers[label]==read(common/(label+'-verified.json'))for label,_,_ in past),'exact first three official immutable RED receipts')
 for a in FOURTH_EXPECTED['artifacts']:
  name=a['name'];p=root/(name+'.zip');raw=p.read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact fourth official immutable original raw ZIP bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();need(len(names)==len(set(names))==FOURTH_ZIP_MEMBERS[name]and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact fourth original raw CRC/member roster')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   l=get('lineage.json');exact_lineage(l,FOURTH_HEAD);need(l['qaTree']==FOURTH_QA_TREE,'exact fourth official frozen QA tree and same approved current source')
   for f in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact fourth and independently rebuilt current unchanged source bytes '+f)
   graph=get('compiled-manifest.json')
   for g in graph['files']:
    f='raw/'+g['path'].lstrip('/');need(z.read(f)==(common/f).read_bytes(),'exact fourth and independently rebuilt current source actual compiled graph module '+f)
   for f in ('source22.tap','source24.tap'):
    t=z.read(f).decode();need(re.search(r'^# tests 16$',t,re.M)and re.search(r'^# pass 16$',t,re.M)and re.search(r'^# fail 0$',t,re.M),'exact retained fourth approved source dual TAP16')
   need(get('scan22-selftest.json')==get('scan24-selftest.json')=={'positive':5,'negative':18}and get('browser-selftest.json')=={'positive':25,'negative':24}and get('union-selftest.json')=={'positive':36,'negative':139},'exact original fourth modeled QA prerequisite receipts, not current new visibility proof')
   for label,expected,fn in past:need(get(label+'-verified.json')==markers[label] and prior_values(*(get(label+'/'+f)for f in ('run.json','jobs.json','artifacts.json')))==expected,'exact fourth retained prior official normalized metadata '+label)
   if name=='cad-physical-strict-union':
    need(z.read('union.json')==b'','immutable fourth official strict RED empty aggregate')
    j=get('jobs.json');rows=j['jobs'];oldJobs={r['name']:r for r in FOURTH_EXPECTED['jobs']}
    need(j['total_count']==len(rows)==5 and {r['name']for r in rows}==set(oldJobs),'exact fourth strict retained preterminal official job roster')
    for r in rows:
     w=oldJobs[r['name']];need(r['id']==w['id'] and r['head_sha']==FOURTH_HEAD and r['head_branch']==FOURTH_BRANCH and r['run_id']==FOURTH_RUN and r['run_attempt']==1,'exact fourth strict historical official job identity')
     need((r['status'],r['conclusion'])==('in_progress',None) if r['name']=='strict-union'else (r['status'],r['conclusion'])==(w['status'],w['conclusion']),'exact historical desktop RED and three narrow green; strict preterminal only')
    for f in names:
     if f.startswith('published/')and not f.endswith('/'):need(z.read(f)==(common/f).read_bytes(),'exact fourth unchanged independent standard production source published bytes '+f)
    for label,expected,fn in past:
     nested={f for f in names if f.startswith(label+'/')and f.endswith('.zip')}
     need(nested=={label+'/'+r['name']+'.zip'for r in expected['artifacts']},'exact fourth strict nested all original previous archive members '+label)
     for f in nested:need(z.read(f)==(common/f).read_bytes(),'exact immutable fourth strict nested earlier official raw archive bytes '+f)
    continue
   inv=get('artifact-inventory.json');files=inv['files'];actual={n.filename for n in z.infolist()if not n.is_dir()and n.filename!='artifact-inventory.json'}
   r=get('runner.json');need(actual==set(files)and inv['runner']==r and r['GITHUB_RUN_ID']==str(FOURTH_RUN)and r['GITHUB_SHA']==FOURTH_HEAD and r['GITHUB_REF']=='refs/heads/'+FOURTH_BRANCH and r['GITHUB_RUN_ATTEMPT']=='1','exact immutable fourth original capture native runner and full inventory')
   for f,v in files.items():
    b=z.read(f);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact fourth raw original artifact member '+f)
   need(get('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FOURTH_HEAD,ref='refs/heads/'+FOURTH_BRANCH),'exact retained fourth isolated branch first natural push')
   need(prior_values(*(get('prior-first/'+f)for f in ('run.json','jobs.json','artifacts.json')))==OLD_EXPECTED,'exact fourth original capture independently repeated first official metadata')
   st=get('status.json');c=get('capture.json');N=c['native'];need(st['revision']==c['revision']==FOURTH_HEAD and st['pageerrors']==[] and st['case']==c['case']==name.removeprefix('cad-physical-'),'exact fourth original capture status/revision and no page errors')
   need(len(c['images'])==13 and N['staleRayArms']==[] and len(N['arms'])==len(N['raySetups'])==len(N['hits']),'exact old fourth completed genuine intended ray setup/return roster')
   if name=='cad-physical-desktop':
    end=c['snapshots'][-1];need(st['error'].splitlines()[-1]=='playwright._impl._errors.TimeoutError: Page.wait_for_function: Timeout 15000ms exceeded.'and 'self.hidden()'in st['error'] and 'line 270' in st['error'] and end['name']=='hidden:before'and end['ordinal']==953 and end['hidden']is False and end['controls']['asset']['disabled']is False and len(c['actions'])==44 and len(c['snapshots'])==117 and len(c['geometry'])==27 and len(c['files'])==len(c['downloads'])==3 and len(N['hits'])==7 and N['ordinal']==954 and not c['lifecycle']and not any(v['ordinal']>953 for v in N['events'])and len(c['transport']['requests'])==31 and c['transport']['bodies']=={},'immutable fourth desktop RED at absent actual native hidden transition after genuine earlier operations; no native terminal or retrospectively synthesized browser result')
   else:
    need(st['error']is None and len(c['actions'])==24 and len(c['snapshots'])==75 and len(c['geometry'])==21 and len(N['hits'])==5 and len(c['transport']['requests'])==len(c['transport']['bodies'])==31 and c['snapshots'][-1]['name']=='terminal:before'and c['files']==c['downloads']==c['lifecycle']==[],'immutable fourth three original narrow capture greens with genuine actual terminal receipt, not new verification')
 return True

def fourth_prior_history(root,common):
 m=fourth_prior_metadata(root);need(m==read(common/'prior-fourth-verified.json'),'exact independently repeated fourth official RED metadata')
 fourth_prior_zip(root,common);return m

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  p=root/n;need(p.resolve().is_relative_to(root.resolve())and not p.is_symlink(),'safe exact artifact member');b=p.read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 16$',s,re.M)and re.search(r'^# pass 16$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 16 tests')
def required_lineage(revision):
 qa=['.github/workflows/equipment-01-01-cad-physical-native.yml']+['scripts/equipment-models/01-01-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
 return dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=revision,qaPaths=sorted(qa))
def exact_lineage(line,revision):
 expected=required_lineage(revision)
 need(type(line)is dict and set(line)==set(expected)|{'qaTree'}and all(line[k]==v for k,v in expected.items())and re.fullmatch(r'[0-9a-f]{40}',line['qaTree'])and line['qaTree'] not in (SOURCE_TREE,expected['baseTree']),'exact approved source and additive native QA lineage')
def frozen_inputs(root,common,revision,run,case=None):
 line=read(root/'lineage.json');need(prior_metadata(root/'prior-first')==read(root/'prior-first-verified.json')==read(common/'prior-first-verified.json'),'exact per-capture independently repeated official prior RED metadata');need(second_prior_metadata(root/'prior-second')==read(root/'prior-second-verified.json')==read(common/'prior-second-verified.json'),'exact per-capture independently repeated second official prior RED metadata');need(third_prior_metadata(root/'prior-third')==read(root/'prior-third-verified.json')==read(common/'prior-third-verified.json'),'exact per-capture independently repeated third official pre-checkout RED metadata');need(fourth_prior_metadata(root/'prior-fourth')==read(root/'prior-fourth-verified.json')==read(common/'prior-fourth-verified.json'),'exact per-capture independently repeated fourth official desktop visibility RED metadata');need(line==read(common/'lineage.json'),'exact independent current source lineage');exact_lineage(line,revision)
 for name in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json'):
  need((root/name).read_bytes()==(common/name).read_bytes(),'exact independently rebuilt native source/compiled fixture '+name)
 manifest=read(root/'compiled-manifest.json');files=manifest['files'];need(len(files)==len({q['path']for q in files}),'exact compiled file roster unique')
 for q in files:
  name=q['path'];need(type(name)is str and name.startswith('/') and '..'not in name.split('/') and '%'not in name,'exact safe independently rebuilt source path')
  p=root/'raw'/name.lstrip('/');c=common/'raw'/name.lstrip('/');need(p.resolve().is_relative_to((root/'raw').resolve())and c.resolve().is_relative_to((common/'raw').resolve()),'exact current compiled raw source root')
  b=p.read_bytes();need(len(b)==q['bytes']and SHA(b)==q['sha256']and b==c.read_bytes(),'exact retained actual and fresh source module bytes')
 need((root/'oracle.json').read_bytes()==(root/'oracle22.json').read_bytes(),'byte-identical Node22/24 source oracles');tap(root/'source22.tap');tap(root/'source24.tap')
 for fn,v in [('scan22-selftest.json',SCAN_RECEIPT),('scan24-selftest.json',SCAN_RECEIPT),('browser-selftest.json',BROWSER_RECEIPT),('union-selftest.json',SELFTEST_RECEIPT)]:need(read(root/fn)==read(common/fn)==v,'exact native prerequisite '+fn)
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==72,'exact complete source pin roster')
 changed=[p for p in pins if p['mainGit']!=p['git']]
 need(len(changed)==12 and sum(p['mainGit'] is None for p in changed)==11,'exact source-only change roster')
 for p in pins:
  b=pathlib.Path(p['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(p['bytes'],p['sha256'],p['git']),'exact pinned local source bytes '+p['path'])
 if case:
  r=read(root/'runner.json');need(r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(run)and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==revision and r['GITHUB_REF']=='refs/heads/'+BRANCH and r['GITHUB_JOB']=='capture'and r['RUNNER_OS']=='Linux'and r['RUNNER_ARCH']=='X64'and isinstance(r['RUNNER_NAME'],str)and r['RUNNER_NAME'],'exact current native runner')
  ev=read(root/'first-natural-event.json');need(ev==dict(created=True,forced=False,deleted=False,before='0'*40,after=revision,ref='refs/heads/'+BRANCH)and all(type(ev[k])is bool for k in ('created','forced','deleted')),'exact immutable first natural branch event')
def capture_plan(case):
 a='light-whole light-crt native-pads-view native-pads native-route-view native-route reset-visible native-check-view native-check disconnected-example native-open-check-view native-open-check'.split()
 if case=='desktop':a+='export-open-gds export-open-report import-intact check-import-intact export-intact-gds invalid-file stale-file-reset stale-file native-passive-keyboard-view native-passive-keyboard orbit-whole native-wheel native-drag restore-whole'.split()
 a+='original-direct direct-whole native-direct-passive-pads-view native-direct-passive-pads original-history history-whole'.split()
 if case=='desktop':a+='native-history-passive-pads-view native-history-passive-pads'.split()
 a+='return-enhanced site-dark dark-whole dark-crt dark-keys terminal-view'.split()
 if case=='desktop':a+='zero gl-loss held-layout-toggle gl-restore hidden'.split()
 images='light-enhanced-whole light-enhanced-crt light-plan-initial light-enhanced-keys light-plan-pads-hidden light-plan-intact-check light-plan-open-check light-original-direct light-original-history dark-enhanced-whole dark-enhanced-crt dark-plan-terminal dark-enhanced-keys'.split()
 return a,images
def capture_consumption(C,S,G,case):
 A=C['actions'];I=C['images'];plan,ip=capture_plan(case)
 need([q['name']for q in A]==plan and [q['name']for q in I]==ip,'complete exact ordered current CAD source action/image roster')
 need([q['name']for q in I if q.get('kind')=='plan']==[n for n in ip if '-plan-'in n],'exact source native plan raster versus physical geometry roster')
 need([q['name']for q in C['files']]==(['import-intact','invalid-file','stale-file']if case=='desktop'else[])and [q['name']for q in C['downloads']]==(['export-open-gds','export-open-report','export-intact-gds']if case=='desktop'else[]),'complete exact current source native file and download rosters')
 need([q['kind']for q in C['lifecycle']]==(['earlyPagehide']if case=='desktop'else[]),'complete exact separate native early source retirement roster')
 usedS=set();usedG=set();progress=[];inner=None;outer=None
 def bracket(q):
  name=q['name'];b=q['before'];a=q['after'];need(b==name+':before'and a==name+':after'and b in S and a in S and not {b,a}&usedS,'exact unique current native receipt bracket')
  x,z=S[b],S[a];need(x['ordinal']<z['ordinal'],'actual source native receipt bracket order');usedS.update((b,a));return x,z
 for q in A:
  x,z=bracket(q);stop=z['ordinal'];name=q['name']
  if 'held'in q:
   need(q['held']==name+':held'and q['held']in S and q['held']not in usedS and x['ordinal']<S[q['held']]['ordinal']<z['ordinal'],'actual unique held native checkpoint');usedS.add(q['held'])
  need(('held'in q)is(q['kind'] in ('zero','hidden','staleFile')),'exact current source held action roster')
  need(('prepared'in q)is(q['kind']=='hidden'),'exact current native WM prepared checkpoint roster')
  if 'prepared'in q:
   p=q['prepared'];need(p==name+':prepared'and p in S and p not in usedS and x['ordinal']<S[p]['ordinal']<S[q['held']]['ordinal'],'actual unique prepared native source checkpoint');usedS.add(p)
  for k in ('preGeometry','geometry'):
   if k not in q:continue
   n=q[k];need(n in G and n not in usedG,'exact unique actual source action geometry');usedG.add(n);g=G[n];r=x if k=='preGeometry'else z
   need(g['source']==r['source']and g['camera']==r['camera']and r['ordinal']<g['ordinal']<g['afterOrdinal']and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual same current source action geometry bracket')
   stop=max(stop,g['afterOrdinal'])
  p=(x['ordinal'],stop,name)
  if name=='stale-file-reset':inner=p
  elif name=='stale-file':outer=p;need(inner and 'held'in q and x['ordinal']<S[q['held']]['ordinal']<inner[0]<inner[1]<z['ordinal'],'exact native stale-file reset strictly within real file-read gate')
  if name!='stale-file-reset':progress.append(p)
 for q in I:
  x,z=bracket(q)
  need(('geometry'in q)is(q.get('kind')!='plan'),'exact owned source plan versus 3D screenshot geometry')
  if 'geometry'in q:
   n=q['geometry'];need(n in G and n not in usedG,'exact unique source native image geometry');usedG.add(n);g=G[n]
   need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal'],'exact current native image geometry receipt')
  progress.append((x['ordinal'],z['ordinal'],q['name']))
 progress.sort()
 need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and 'terminal:before'in S and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S)and usedG==set(G),'complete uniquely consumed nonoverlapping native actions and image checkpoints, exact nested stale-file exception')
 return progress
def case_check(root,E,sites,dist,case,revision,run,common):
 need(read(root/'status.json')==dict(case=case,revision=revision,error=None,pageerrors=[]),'complete actual native physical capture and driver cleanup')
 C=read(root/'capture.json');viewport=[1440,1000]if case=='desktop'else[int(case.split('_')[1]),844];N=C['native'];origin=C['origin']
 need(C['schema']=='bts.cad.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 total=inventory(root);frozen_inputs(root,common,revision,run,case)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin,C['downloads'])
 source_clock(N,E,sites,origin)
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({q['name']for q in A})==len(A)and len({q['name']for q in I})==len(I),'complete unique current source snapshot and geometry/action/image rosters')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'complete chronological source checkpoints')
 capture_consumption(C,S,G,case)
 need(C.get('visibilityStimulus')==next((v['stimulus']for v in C['actions']if v['kind']=='hidden'),None) if case=='desktop' else C.get('visibilityStimulus') is None,'exact retained physical window stimulus and completed native current action')
 current=C['transport']['frame'];history={};maps={}
 for g in G.values():geometry_check(g,E,N,history,maps)
 prev=None;commits=[e['observedNs']for e in C['transport']['frameEvents']if e['kind']=='Page.frameNavigated'and e['params']['frame']['id']==current['id']and e['params']['frame']['loaderId']==current['loaderId']];need(len(commits)==1,'exact actual native current root frame commit for driver clock')
 for x in S.values():
  clock=driver_clock(x['driverClock'],x);need(clock['beginNs']>commits[0]and (prev is None or prev['driverClock']['endNs']<=clock['beginNs']),'actual source document current snapshot driver clock anchored after native frame commit')
  need((x['frame'],x['loader'],x['executionContext'])==(current['id'],current['loaderId'],ctx),'exact current native default source frame/context/loader')
  snapshot_check(x,E,N,viewport,x is C['snapshots'][0])
  if prev is not None:need(all(x['graphics'][k]>=prev['graphics'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls')),'actual native graphics monotone counter receipts')
  prev=x
 planImages,planGlyphs=plan_check_all(C,S,N,E,sites,origin,root)
 actionStats=action_check_all(C,S,G,N,E,sites,origin,root)
 counts=[]
 for i in I:counts.append(image_pixels(i,S[i['before']],S[i['after']],G[i['geometry']]if 'geometry'in i else None,root,viewport,planImages))
 end=S['terminal:before']
 need(end is C['snapshots'][-1]and end['source']['asset']=='enhanced'and end['source']['view']=='whole'and end['theme']=='dark'and not end['graphics']['nativeLost']and not end['hidden'],'actual terminal native source inspection same enhanced dark recovered current viewport')
 need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact native source renderer counter and context recovery')
 # The terminal primary snapshot and all retained checkpoints are physical
 # current-document receipts, distinct from every retained native event and
 # plan/file/GL row; native source_clock separately verifies its own ledger.
 primary=[]
 for r in (N['observer'],*S.values(),*G.values(),*(q for k in ('events','frames','arms','raySetups','staleRayArms','hits','binds','interventions','writes','themeWrites','digests','blobs','plans','planUploads','fileReads','fileGates')for q in N[k])):
  need(r['documentToken']==N['documentToken']and r['timeOrigin']==N['timeOrigin']and r['url']==N['url']and r['writes']==0,'actual terminal same source document primary receipt')
  primary.append((r['ordinal'],r['time']))
  for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime'),('completedOrdinal','completedTime')):
   if a in r:primary.append((r[a],r[b]))
  for q in [*r.get('revocations',[]),*r.get('ops',[]),*(r[k]for k in ('nativeResolved','delivered')if k in r)]:primary.append((q['ordinal'],q['time']))
 primary.sort()
 need(len({q[0]for q in primary})==len(primary)and all(type(a)is int and 0<a<N['ordinal']and num(b)and 0<=b<=N['time']for a,b in primary)and all(a[1]<=b[1]for a,b in zip(primary,primary[1:])),'actual primary, nested and checkpoint mutually distinct native ordinal and monotone clock domain')
 fields={k:sum(q.get(k,0)for q in counts)for k in sorted(set().union(*(q.keys()for q in counts)))}
 need(type(actionStats)is dict and all(type(v)is int and v>=0 for v in actionStats.values()),'exact current native action counts')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(N['hits']),images=len(I),planGlyphs=planGlyphs,files=total,context=ctx,actionCounts=actionStats,rasterCounts=fields)
def official_jobs(j,revision,run):
 rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==revision and r['run_id']==run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need((r['status'],r['conclusion']) in (('in_progress',None),('completed','success')),'actual current strict aggregate job')
def orchestration_selftest():
 pos=neg=0;rev='e'*40
 l=dict(required_lineage(rev),qaTree='d'*40);exact_lineage(l,rev);pos+=1
 def reject(fn):
  nonlocal neg
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError):neg+=1;return
  raise AssertionError('accepted altered source aggregate fixture')
 for k,v in [('base','c'*40),('sourceCommit','c'*40),('sourceTree','c'*40),('qaTree',SOURCE_TREE),('qa','c'*40),('qaPaths',l['qaPaths'][:-1])]:reject(lambda k=k,v=v:exact_lineage(dict(l,**{k:v}),rev))
 jobs=[dict(id=i+1,name=('capture ('+c+')')if c!='strict-union'else c,head_sha=rev,run_id=1,head_branch=BRANCH,run_attempt=1,status='completed'if c!='strict-union'else'in_progress',conclusion='success'if c!='strict-union'else None)for i,c in enumerate((*CASES,'strict-union'))];j=dict(total_count=5,jobs=jobs);official_jobs(j,rev,1);pos+=1
 for k,v in [('id',jobs[1]['id']),('head_sha','a'*40),('run_attempt',2),('conclusion','failure'),('status','queued')]:reject(lambda k=k,v=v:official_jobs(dict(j,jobs=[dict(jobs[0],**{k:v}),*jobs[1:]]),rev,1))
 reject(lambda:official_jobs(dict(j,jobs=[*jobs[:-1],dict(jobs[-1],status='completed',conclusion=None)]),rev,1))
 import copy
 rr=copy.deepcopy(OLD_EXPECTED['run']);jj={'total_count':5,'jobs':copy.deepcopy(OLD_EXPECTED['jobs'])};aa={'total_count':5,'artifacts':copy.deepcopy(OLD_EXPECTED['artifacts'])};need(prior_values(rr,jj,aa)==OLD_EXPECTED,'exact modeled prior official RED normalization');pos+=1
 for k,v in [('head_sha','0'*40),('conclusion','success'),('run_attempt',2)]:
  bad=dict(rr,**{k:v});reject(lambda bad=bad:need(prior_values(bad,jj,aa)==OLD_EXPECTED,'foreign prior run identity'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['conclusion']='success';reject(lambda:need(prior_values(rr,bad,aa)==OLD_EXPECTED,'altered prior desktop RED'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;reject(lambda:need(prior_values(rr,jj,bad)==OLD_EXPECTED,'altered prior official ZIP digest'))
 # Modeled physical native command protocol, not native visibility evidence.
 U='http://127.0.0.1:1234'+ROOT;X=dict(url=U,frame='source',loader='L',executionContext=3,documentToken='D',timeOrigin=1000,ordinal=10,time=10);P=dict(X,ordinal=15,time=20);Y=dict(X,ordinal=20,time=30);Z=dict(X,ordinal=30,time=40)
 def model_clock(q):
  n=int((q['timeOrigin']+q['time'])*1_000_000);q['driverClock']=dict(beginNs=n-100,endNs=n+100,wallBeginNs=n-100,wallEndNs=n+100)
 for q in (X,P,Y,Z):model_clock(q)
 si=dict(targetId='source',browserContextId='CTX',url=U,type='page');ob=dict(left=12,top=14,width=1500,height=1100,windowState='normal');mb=dict(ob,windowState='minimized')
 specs=[('Browser.getBrowserCommandLine',{},dict(arguments=['chrome','--enable-automation'])),('Target.getTargetInfo',{},dict(targetInfo=si)),('Page.getFrameTree',{},dict(frameTree=dict(frame=dict(id='source',loaderId='L',url=U)))),('Browser.getWindowForTarget',dict(targetId='source'),dict(windowId=17,bounds=ob)),('Emulation.setFocusEmulationEnabled',dict(enabled=False),{}),('Browser.setWindowBounds',dict(windowId=17,bounds=dict(windowState='minimized')),{}),('Browser.getWindowBounds',dict(windowId=17),dict(bounds=mb)),('Browser.setWindowBounds',dict(windowId=17,bounds=dict(windowState='normal')),{}),('Browser.getWindowBounds',dict(windowId=17),dict(bounds=ob)),('Browser.setWindowBounds',dict(windowId=17,bounds={k:ob[k]for k in ('left','top','width','height')}),{}),('Browser.getWindowBounds',dict(windowId=17),dict(bounds=ob)),('Target.getTargetInfo',{},dict(targetInfo=si)),('Page.getFrameTree',{},dict(frameTree=dict(frame=dict(id='source',loaderId='L',url=U)))),('Browser.getWindowForTarget',dict(targetId='source'),dict(windowId=17,bounds=ob))]
 wmroot='_NET_SUPPORTING_WM_CHECK(WINDOW): window id # 0x123'
 stimulus=dict(kind='native-openbox-window-minimize-restore',beforeOrdinal=10,preparedOrdinal=15,heldOrdinal=20,afterOrdinal=30,wm=dict(display=':99',pid=99,root=wmroot,owner='0x123',own=wmroot+'\n_NET_WM_NAME(UTF8_STRING) = "Openbox"'),target='source',context='CTX',window=17,originalBounds=ob,minimizedBounds=mb,restoredBounds=ob,commands=[dict(method=m,params=p,response=r,beginNs=t,endNs=t+100,wallBeginNs=t,wallEndNs=t+100)for (m,p,r),t in zip(specs,[1_011_000_000+i*1_000_000 for i in range(5)]+[1_021_000_000+i*1_000_000 for i in range(2)]+[1_031_000_000+i*1_000_000 for i in range(7)])])
 need(native_visibility_stimulus(stimulus,X,P,Y,Z),'exact modeled native physical WM source minimize restore');pos+=1
 for path,val in [(('wm','owner'),'0x234'),(('wm','own'),wmroot+'\n_NET_WM_NAME(UTF8_STRING) = "Foreign"'),(('commands',0,'response','arguments'),['--enable-automation',VISIBILITY_DEFAULTS[0]]),(('commands',0,'response','arguments'),['--enable-automation','--headless=new']),(('commands',1,'response','targetInfo','url'),U+'/foreign'),(('commands',4,'params','enabled'),True),(('commands',5,'params','bounds','windowState'),'normal'),(('commands',6,'response','bounds','windowState'),'normal'),(('commands',6,'params','windowId'),18),(('commands',9,'params','bounds','width'),30),(('commands',11,'response','targetInfo','browserContextId'),'foreign'),(('commands',6,'beginNs'),1),(('heldOrdinal',),99)]:
  bad=copy.deepcopy(stimulus);v=bad
  for k in path[:-1]:v=v[k]
  v[path[-1]]=val;reject(lambda bad=bad:native_visibility_stimulus(bad,X,P,Y,Z))
 reject(lambda:native_visibility_stimulus(stimulus,X,P,dict(Y,frame='foreign'),Z))
 for mode in ('pre-document','foreign-target','foreign-loader','prepared-clock'):
  bad=copy.deepcopy(stimulus);pp=copy.deepcopy(P)
  if mode=='pre-document':
   for q in bad['commands']:
    for k in ('beginNs','endNs','wallBeginNs','wallEndNs'):q[k]-=100_000_000
  elif mode=='foreign-target':
   bad['target']='foreign'
   for i in (1,11):bad['commands'][i]['response']['targetInfo']['targetId']='foreign'
   for i in (3,13):bad['commands'][i]['params']['targetId']='foreign'
  elif mode=='foreign-loader':bad['commands'][2]['response']['frameTree']['frame']['loaderId']='foreign'
  else:pp['driverClock']['beginNs']=1
  reject(lambda bad=bad,pp=pp:native_visibility_stimulus(bad,X,pp,Y,Z))
 rr=copy.deepcopy(SECOND_EXPECTED['run']);jj=dict(total_count=5,jobs=copy.deepcopy(SECOND_EXPECTED['jobs']));aa=dict(total_count=5,artifacts=copy.deepcopy(SECOND_EXPECTED['artifacts']))
 need(prior_values(rr,jj,aa)==SECOND_EXPECTED,'exact modeled second prior official RED normalization');pos+=1
 for k,v in [('head_sha','0'*40),('conclusion','success')]:
  bad=dict(rr,**{k:v});reject(lambda bad=bad:need(prior_values(bad,jj,aa)==SECOND_EXPECTED,'foreign second official run'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['conclusion']='success';reject(lambda:need(prior_values(rr,bad,aa)==SECOND_EXPECTED,'altered second desktop RED'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['run_attempt']=2;reject(lambda:need(prior_values(rr,bad,aa)==SECOND_EXPECTED,'altered second native attempt'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;reject(lambda:need(prior_values(rr,jj,bad)==SECOND_EXPECTED,'altered second official ZIP'))
 bad=copy.deepcopy(aa);bad['artifacts'].pop();reject(lambda:need(prior_values(rr,jj,bad)==SECOND_EXPECTED,'missing second official partial artifact'))
 rr=copy.deepcopy(THIRD_EXPECTED['run']);jj=dict(total_count=5,jobs=copy.deepcopy(THIRD_EXPECTED['jobs']));aa=dict(total_count=5,artifacts=copy.deepcopy(THIRD_EXPECTED['artifacts']))
 need(prior_values(rr,jj,aa)==THIRD_EXPECTED,'exact modeled third prior pre-checkout official RED normalization');pos+=1
 for k,v in [('head_sha','0'*40),('conclusion','success')]:
  bad=dict(rr,**{k:v});reject(lambda bad=bad:need(prior_values(bad,jj,aa)==THIRD_EXPECTED,'foreign third official run'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['conclusion']='success';reject(lambda:need(prior_values(rr,bad,aa)==THIRD_EXPECTED,'altered third capture RED'))
 bad=copy.deepcopy(jj);bad['jobs'][0]['steps'][1]['conclusion']='success';reject(lambda:need(prior_values(rr,bad,aa)==THIRD_EXPECTED,'altered third initial push receipt failure'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;reject(lambda:need(prior_values(rr,jj,bad)==THIRD_EXPECTED,'altered third official raw ZIP'))
 bad=copy.deepcopy(aa);bad['artifacts'].pop();reject(lambda:need(prior_values(rr,jj,bad)==THIRD_EXPECTED,'missing third official artifact'))
 rr=copy.deepcopy(FOURTH_EXPECTED['run']);jj=dict(total_count=5,jobs=copy.deepcopy(FOURTH_EXPECTED['jobs']));aa=dict(total_count=5,artifacts=copy.deepcopy(FOURTH_EXPECTED['artifacts']))
 need(prior_values(rr,jj,aa)==FOURTH_EXPECTED,'exact modeled fourth prior desktop RED three narrow GREEN official normalization');pos+=1
 for k,v in [('head_sha','0'*40),('run_attempt',2)]:reject(lambda k=k,v=v:need(prior_values(dict(rr,**{k:v}),jj,aa)==FOURTH_EXPECTED,'foreign fourth official run'))
 for ix,v in [(0,'success'),(1,'failure')]:
  bad=copy.deepcopy(jj);bad['jobs'][ix]['conclusion']=v;reject(lambda bad=bad:need(prior_values(rr,bad,aa)==FOURTH_EXPECTED,'altered fourth official job outcome'))
 bad=copy.deepcopy(aa);bad['artifacts'][0]['digest']='sha256:'+'0'*64;reject(lambda:need(prior_values(rr,jj,bad)==FOURTH_EXPECTED,'altered fourth official raw ZIP'))
 bad=copy.deepcopy(aa);bad['artifacts'].pop();reject(lambda:need(prior_values(rr,jj,bad)==FOURTH_EXPECTED,'missing fourth official raw ZIP'))
 return dict(positive=pos,negative=neg)
def selftest():
 a=focused_selftest();b=orchestration_selftest();need(type(a)is dict and set(a)=={'positive','negative'}and all(type(v)is int and v>0 for v in a.values()),'exact focused checker modeled test counters');print(json.dumps({k:a[k]+b[k]for k in a},sort_keys=True))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--second-prior-meta',type=pathlib.Path);p.add_argument('--third-prior-meta',type=pathlib.Path);p.add_argument('--fourth-prior-meta',type=pathlib.Path);p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:print(json.dumps(prior_metadata(a.prior_meta),sort_keys=True));return
 if a.second_prior_meta:print(json.dumps(second_prior_metadata(a.second_prior_meta),sort_keys=True));return
 if a.third_prior_meta:print(json.dumps(third_prior_metadata(a.third_prior_meta),sort_keys=True));return
 if a.fourth_prior_meta:print(json.dumps(fourth_prior_metadata(a.fourth_prior_meta),sort_keys=True));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);first=prior_history(common/'prior-first',common);second=second_prior_history(common/'prior-second',common);third=third_prior_history(common/'prior-third',common);fourth=fourth_prior_history(common/'prior-fourth',common)
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 official_jobs(read(a.jobs),a.revision,a.run)
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'cad-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 rows=[case_check(a.input/('cad-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.cad.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,priorThird=third,priorFourth=fourth,rows=rows,scope='Focused standalone documentary source reconstruction, restricted illustrative layout and dry visual interaction only; no actual fabrication, hardware, process calibration, XR, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
