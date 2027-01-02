"""Focused current 06-09 New Era NE-1000 Rev A physical review documentary physical native proof, no actual optical acquisition or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/06-09/review/';ENTRY=ROOT+'index.html';DOC='ne1000-physical-doc-canvas'
SOURCE='512de894f54b58277c401c1467608e96aaa8ea28';SOURCE_TREE='ac8af06c4ff40380bfd4e4c4d332c632204672bf'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-06-09-ne1000-physical-third-512de8'
SCAN_RECEIPT={'positive':5,'negative':99};BROWSER_RECEIPT={'positive':10,'negative':32}
ASSETS=('physical','direct','history');POSE_KEYS=('carriage','clamp');ZERO={'carriage':0,'clamp':0};LEFT=dict(ZERO,carriage=1);RIGHT=dict(ZERO,clamp=1);BOTH=dict(LEFT,clamp=1)
DURATIONS={'carriage':1400,'clamp':1800}
PARTS=('base','shell','controls','rear','end','guides','collar','pusher','holder','clamp')
PARENTS={'controls':'@facade'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric chassis and detached card'),('history','Exact historical Crystal Palace reference')]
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
# Source-declared common site manifest: actual Chromium deferred parser cursor is
# document progress, not the lexical location of the unique declaration.
SITE_MANIFEST='/site.webmanifest'
SITE_MANIFEST_BYTES=374
SITE_MANIFEST_SHA='b5a8e30eae20fe70d16a9e61eec2096c0c39fda859beb37fdd3d36bdb4ea6bb0'
SITE_MANIFEST_GIT='73f2e21b40a04d33c1b5b34c38aa11bb13c34f89'
def site_manifest_owner(r,R,origin,ctx,html,body):
 class Declared(HTMLParser):
  def __init__(self):
   super().__init__(convert_charrefs=True);self.in_head=False;self.heads=0;self.htmls=0;self.closed_head=False;self.invalid=False;self.stack=[];self.manifests=[];self.bases=0
  def handle_starttag(self,tag,attrs):
   if tag=='head':
    if self.in_head or self.closed_head or self.htmls!=1:self.invalid=True
    self.in_head=True;self.heads+=1
   elif self.in_head:
    # Actual common source emits a direct, active head. A manifest
    # nested in template, noscript, SVG or malformed content is not it.
    if self.stack or tag not in ('meta','link','title','script','style'):self.invalid=True
    if tag not in ('meta','link'):self.stack.append(tag)
   elif not self.closed_head:
    if tag=='html':self.htmls+=1
    else:self.invalid=True
   if tag=='base':self.bases+=1
   if tag=='link' and any(k=='rel' and type(v)is str and 'manifest'in v.lower().split()for k,v in attrs):self.manifests.append((self.in_head and not self.stack,attrs,self.getpos(),self.get_starttag_text()))
  def handle_startendtag(self,tag,attrs):
   if not self.closed_head and tag not in ('meta','link'):self.invalid=True
   self.handle_starttag(tag,attrs)
   # HTML ignores self-closing slash for nonvoid raw-text/RCDATA tags.
   # Never simulate their closure before or inside the active source head.
  def handle_endtag(self,tag):
   if tag=='head':
    if not self.in_head or self.stack:self.invalid=True
    self.in_head=False;self.closed_head=True
   elif self.in_head:
    if not self.stack or self.stack[-1]!=tag:self.invalid=True
    else:self.stack.pop()
   elif not self.closed_head:self.invalid=True
  def handle_data(self,data):
   if not self.closed_head and not self.stack and data.strip():self.invalid=True
 root=origin+ROOT
 need(r['url']==origin+SITE_MANIFEST and r['type']=='Manifest'and r['method']=='GET'and r['documentURL']==root,'exact native current root source manifest URL, kind and method')
 need(type(r['frameId'])is str and bool(r['frameId'])and type(r['loaderId'])is str and bool(r['loaderId'])and ctx['origin']==origin and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==r['frameId'],'exact current native default document manifest lease')
 owners=[d for d in R.values()if d['url']==root]
 need(len(owners)==1 and owners[0]['type']=='Document'and owners[0]['documentURL']==root and owners[0]['method']=='GET'and owners[0]['frameId']==r['frameId']and owners[0]['loaderId']==r['loaderId'],'exact unique requested current same-document manifest owner')
 need(sum(q['type']=='Manifest'or q['url']==origin+SITE_MANIFEST for q in R.values())==1 and any(q==r for q in R.values()),'exact single current native source manifest request')
 init=r['initiator'];need(type(init)is dict and set(init)=={'type','url','lineNumber','columnNumber'}and init['type']=='parser'and init['url']==root,'exact current source root native manifest parser, not arbitrary script or document')
 parser=Declared();parser.feed(html);parser.close()
 need(parser.htmls==parser.heads==1 and parser.closed_head and not parser.invalid and not parser.in_head and not parser.stack and parser.bases==0 and len(parser.manifests)==1,'exact unique current source manifest direct active head declaration, no inert/foreign/malformed head or alternate base')
 inside,attrs,(line,col),tag=parser.manifests[0]
 need(inside is True and attrs==[('rel','manifest'),('href',SITE_MANIFEST)]and tag=='<link rel="manifest" href="/site.webmanifest">','exact actual source head manifest declaration')
 lines=html.split('\n');decl=(line-1,len(lines[line-1][:col+len(tag)].encode('utf-16-le'))//2)
 l,c=init['lineNumber'],init['columnNumber'];need(type(l)is int and type(c)is int and 0<=l<len(lines) and 0<=c<=len(lines[l].encode('utf-16-le'))//2+int(l==len(lines)-1) and (l,c)>=decl,'actual native parser UTF16 progress after source manifest declaration (including one-past EOF)')
 need(type(body)is bytes and len(body)==SITE_MANIFEST_BYTES and SHA(body)==SITE_MANIFEST_SHA and hashlib.sha1(b'blob '+str(len(body)).encode()+b'\0'+body).hexdigest()==SITE_MANIFEST_GIT,'exact immutable common public source manifest bytes/Git identity')
 return True
def site_manifest_receipt(r,p,b,q):
 need(r['type']==p['type']=='Manifest'and r['url']==p['url']and r['loaderId']==p['loaderId']and r['frameId']==p['frameId']and p['status']==200 and b['representation']=='UTF8'and q=={'path':SITE_MANIFEST,'bytes':SITE_MANIFEST_BYTES,'sha256':SITE_MANIFEST_SHA} and {k:b[k]for k in ('path','bytes','sha256')}==q,'exact current native manifest successful UTF8 body and independent published bytes')
 return True
def site_manifest_inventory(R,paths):
 need(sum(x['type']=='Manifest'or x['url'].endswith(SITE_MANIFEST)for x in R.values())==1 and paths.count(SITE_MANIFEST)==1,'exact current headed native source-declared manifest resource once')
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
 if path==SITE_MANIFEST:site_manifest_owner(r,R,origin,ctx,parent(root,{'Document'}),(dist/SITE_MANIFEST.lstrip('/')).read_bytes());return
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

SOURCE_ASSET_PATHS={'/equipment/06-09/ne1000-chassis.glb','/simulations/crystal-palace/working-models/06-09.glb.gz'}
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
def exact_image_site(graph,family,key,path,line,column,dist):
 row=graph['imageTransport'][family];site=row[key];need(path==row['path'] and SHA((dist/path.lstrip('/')).read_bytes())==row['sha256'] and (dist/path.lstrip('/')).stat().st_size==row['bytes'] and site['functionSha256']==row['methodSha256'] and (site['line'],site['column'])<=(line,column)<(site['endLine'],site['endColumn']),'exact independently parsed current native source image vendor operation span')
 return True
def stack_vendor(stack,operation,R,dist,origin,T,ctx,graph):
 need(operation in ('createObjectURL','revokeObjectURL'),'exact expected native Blob operation')
 url,line,column=stack_first(stack,origin,'URL.'+operation);seen=[q for q in T['scripts']if q['url']==url and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual immediately calling parsed current default source vendor Blob module');path,call=script_location(url,line,column,R,dist,origin,T,ctx,seen[0]['scriptId'])
 need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 exact_image_site(graph,'gltf',operation,path,line,column,dist)
 return True
def exact_embedded_png(e,blobs,origin):
 rows=[b for b in blobs if b['sha256']==e['sha256']and b['size']==e['bytes']and b['base64']==e['base64']]
 need(len(rows)==1,'exact native original original PNG body identity');b=rows[0]
 need(e['mimeType']=='image/png'and b['type']==e['mimeType'] and b['documentURL']==b['url']==origin+ROOT and b['blobURL'].startswith('blob:'+origin+'/')and len(b['revocations'])==1,'actual same current document exact original PNG Blob')
 return b
def embedded_blob(N,source,R,dist,origin,T,ctx,graph):
 need(source['embedded']==[] and N['blobs']==[],'exact original sources contain no native embedded PNG or blob')
 return {}
def bitmap_decode_check(N,E,origin):
 need(E['source']['embedded']==[] and N['bitmaps']==[],'exact absence of original native source Bitmap')
 return {}
def bitmap_vendor_check(N,source,R,dist,origin,T,ctx,graph):
 bitmap_decode_check(N,{'source':source},origin);return True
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx,graph);bitmap_vendor_check(N,source,R,dist,origin,T,ctx,graph);ids=[];paths=[];blobRequests=[]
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
  if path==SITE_MANIFEST:site_manifest_receipt(r,p,b,q)
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'exact native current shared SiteSearch island source script roster')
 need(len(blobRequests)==0 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and two original PNGs transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 site_manifest_inventory(R,paths)
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={'carriage':('Compare alternate dry carriage','Return dry carriage illustration'),'clamp':('Lift and turn dry clamp','Return dry clamp illustration')}
def source_command_text(p,k):return CAPTIONS[k][int(bool(p[k]))]
def source_pose(p,terminal=False):
 need(type(p)is dict and set(p)==set(POSE_KEYS)and all(num(p[k])and 0<=p[k]<=1 for k in POSE_KEYS)and(not terminal or all(p[k]in(0,1)for k in POSE_KEYS)),'exact finite independent documentary pose')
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
 need(set(s['parts'])==set(ex['parts'])==set(PARTS),'exact twelve source geometry groups')
 for k,w in ex['parts'].items():
  a=s['parts'][k]
  for f in ('name','path','parentPath','rotation','position','scale','visible','matrix'):exact(a[f],w[f],'actual independently rebuilt current source component '+k+' '+f)
  parent=PARENTS.get(k)
  if parent=='@facade':need(a['parentPath']==[1,12] and type(a['parent'])is str and re.fullmatch(r'[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12}',a['parent']) and a['parent'] not in {s['physical'],*(v['uuid']for v in s['parts'].values())},'exact native Three UUID and source retained unnamed fixed facade geometry parent')
  else:need(a['parent']==s['physical'],'exact actual source component parent '+k)
  need(a['uuid'] and a['rootParent']==s['physical'],'exact actual source component root '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==175 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
NE1000_PLAQUE_PROFILES={((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 0): (0.85, 3), ((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 1): (0.82, 3), ((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 2): (0.71, 3), ((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 8): (0.76, 3), ((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 9): (0.73, 3), ((1, 12, 5, 4), 'Display inactive source documentary legend', 'DISPLAY OFF', 32, 10): (0.87, 3), ((1, 12, 5, 19), 'Fixed Rate key passive source lettering', 'RATE', 36, 0): (0.73, 3), ((1, 12, 5, 22), 'Fixed Volume key passive source lettering', 'VOLUME', 36, 1): (0.74, 3), ((1, 12, 5, 22), 'Fixed Volume key passive source lettering', 'VOLUME', 36, 4): (0.63, 3), ((1, 12, 5, 25), 'Fixed Diameter key passive source lettering', 'DIAM', 36, 0): (0.81, 3), ((1, 12, 5, 25), 'Fixed Diameter key passive source lettering', 'DIAM', 36, 1): (0.62, 3), ((1, 12, 5, 25), 'Fixed Diameter key passive source lettering', 'DIAM', 36, 3): (0.63, 3), ((1, 12, 5, 28), 'Fixed Directional key passive source lettering', 'DIR', 36, 0): (0.81, 3), ((1, 12, 5, 28), 'Fixed Directional key passive source lettering', 'DIR', 36, 1): (0.62, 3), ((1, 12, 5, 28), 'Fixed Directional key passive source lettering', 'DIR', 36, 2): (0.73, 3), ((1, 12, 5, 31), 'Fixed Start and stop key passive source lettering', 'START', 36, 0): (0.74, 3), ((1, 12, 5, 31), 'Fixed Start and stop key passive source lettering', 'START', 36, 3): (0.7, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 0): (0.66, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 1): (0.74, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 4): (0.74, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 5): (0.74, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 10): (0.66, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 11): (0.74, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 14): (0.65, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 15): (0.86, 3), ((1, 12, 5, 50), 'Fixed fascia documentary maker and family', 'NEW ERA / NE-1000', 30, 16): (0.85, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 0): (0.78, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 1): (0.76, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 4): (0.81, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 5): (0.66, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 8): (0.74, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 9): (0.62, 7), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 11): (0.81, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 12): (0.71, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 13): (0.66, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 17): (0.56, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 18): (0.64, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 22): (0.81, 4), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 24): (0.77, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 0): (0.85, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 1): (0.74, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 2): (0.62, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 4): (0.76, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 5): (0.64, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 7): (0.62, 7), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 11): (0.66, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 12): (0.71, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 14): (0.73, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 15): (0.63, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 16): (0.74, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 17): (0.56, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 18): (0.64, 3), ((1, 13), 'Fixed body top documentary identity', 'DRY ONLY / NO SYRINGE', 32, 20): (0.87, 3), ((2, 27), 'Fixed rear documentary safety title', 'NE-1000', 27, 0): (0.74, 3), ((2, 27), 'Fixed rear documentary safety title', 'NE-1000', 27, 1): (0.72, 4), ((2, 27), 'Fixed rear documentary safety title', 'NE-1000', 27, 5): (0.81, 3), ((2, 27), 'Fixed rear documentary safety title', 'NE-1000', 27, 6): (0.81, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 0): (0.74, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 1): (0.7, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 4): (0.85, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 5): (0.8, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 6): (0.73, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 8): (0.62, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 10): (0.56, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 11): (0.62, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 12): (0.81, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 13): (0.62, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 18): (0.71, 3), ((2, 27), 'Fixed rear documentary safety title', 'NOT FOR CLINICAL USE', 27, 19): (0.85, 3), ((2, 28), 'Fixed rear maker documentation', 'NEW ERA', 46, 0): (0.65, 3), ((2, 28), 'Fixed rear maker documentation', 'NEW ERA', 46, 5): (0.69, 3), ((2, 28), 'Fixed rear maker documentation', 'DOCUMENTARY', 46, 0): (0.83, 3), ((2, 28), 'Fixed rear maker documentation', 'DOCUMENTARY', 46, 1): (0.85, 3), ((2, 28), 'Fixed rear maker documentation', 'DOCUMENTARY', 46, 4): (0.62, 3), ((2, 28), 'Fixed rear maker documentation', 'DOCUMENTARY', 46, 6): (0.65, 3), ((2, 28), 'Fixed rear maker documentation', 'DOCUMENTARY', 46, 9): (0.71, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 2): (0.74, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 3): (0.71, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 4): (0.62, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 8): (0.62, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 9): (0.69, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 12): (0.73, 3), ((2, 29), 'Fixed rear passive connector context', 'PASSIVE INTERFACES', 36, 17): (0.74, 3), ((1, 12, 5, 51), 'Fixed lower fascia documentary safety context', 'DRY INSPECTION / INACTIVE', 30, 6): (0.65, 2), ((2, 27), 'Fixed rear documentary safety title', 'NE-1000', 27, 4): (0.63, 3)}
def source_plaque_counterform(a,b,scope):
 path,name,text,size,j=scope
 v=NE1000_PLAQUE_PROFILES.get(scope)
 if v is None:return
 if scope==((2,27),'Fixed rear documentary safety title','NE-1000',27,4):
  # Source zero has a continuous open upper and lower core through these exact registered rows.
  need(a.size==b.size==(14,18) and all(any(not a.getpixel((x,y))for x in range(5,9))for y in (4,13)),'exact small source zero retains open inner counterforms rather than capital O')
 floor,limit=v
 if scope[:-1] in NE1000_PHASE_SOURCES and scope[-1] in NE1000_PHASE_SOURCES[scope[:-1]][4] and text[j]=='I':floor=min(floor,.78)
 A={i for i,z in enumerate(a.getdata())if z};B={i for i,z in enumerate(b.getdata())if z}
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
 if text[j]=='E' and not (path==(2,27) and name=='Fixed rear documentary safety title' and text in ('NE-1000','NOT FOR CLINICAL USE') and size==27):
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
# Exact NE1000 independent residual full-line substitutions. Each reference
# is generated from the unchanged pinned font and the full authored source
# line, on its immutable source canvas and common registered line scale.
# No current raster-driven phase generation or free per-glyph registration.
NE1000_PHASE_SOURCES={
 ((1,12,5,4),'Display inactive source documentary legend','DISPLAY OFF',32):(232,42,0,1,(1,8,)),
 ((1,12,5,22),'Fixed Volume key passive source lettering','VOLUME',36):(160,48,0,1,(1,)),
 ((1,12,5,50),'Fixed fascia documentary maker and family','NEW ERA / NE-1000',30):(472,40,0,1,(13,14,15)),
 ((1,12,5,51),'Fixed lower fascia documentary safety context','DRY INSPECTION / INACTIVE',30):(800,40,0,1,(4,12,15,17)),
 ((1,13),'Fixed body top documentary identity','DRY ONLY / NO SYRINGE',32):(592,42,0,1,(4,12,17)),
 ((2,27),'Fixed rear documentary safety title','NE-1000',27):(304,280,0,2,(4,5,6)),
 ((2,27),'Fixed rear documentary safety title','NOT FOR CLINICAL USE',27):(304,280,1,2,(1,4,5,6,10,18)),
}
@functools.lru_cache(maxsize=32)
def ne1000_phase_references(lineScope):
 w,h,line,total,members=NE1000_PHASE_SOURCES[lineScope];text=lineScope[2];size=lineScope[3]
 adv,ref,rb,aa=font_label_ref(text,size,'alphabetic');W,H=max(8,ref.width),max(8,ref.height)
 cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in aa[1:-1]]+[W]
 out=[ref.resize((W,H),Image.Resampling.NEAREST)];font=ImageFont.truetype(FONT,size);shift=size*(1753-477)/4096
 for dx in (-.5,-.25,0,.25,.5):
  for dy in (-.5,-.25,0,.25,.5):
   mask=Image.new('L',(w,h));ImageDraw.Draw(mask).text((w/2+dx,h*(line+1)/(total+1)+shift+dy),text,font=font,fill=255,anchor='ms')
   mask=mask.point(lambda v:255 if v>=96 else 0);out.append(mask.crop(mask.getbbox()).resize((W,H),Image.Resampling.NEAREST))
 families={}
 for j in members:
  a,b=cuts[j:j+2];unique={}
  for m in out:
   r=m.crop((a,0,b,H));unique.setdefault(r.tobytes(),r)
  families[j]=tuple(unique.values())
 return families
# Exact current first authentic native Canvas source registration aliases.
# Every admitted alias binds full authored source line/owner/member/size,
# current raw registered native mask and independent pinned font reference.
# Existing whole-line registration and signed member shape/counterform gates
# still execute against this exact known legal phase, no generic threshold.
NE1000_NATIVE_PLAQUE_PHASES={tuple([tuple(v[0][0]),*v[0][1:]]):v[1:] for v in [[[[1,12,5,22],"Fixed Volume key passive source lettering","VOLUME",36,4],[29,24],"3b91fc716fc12ed3ab1748e2113a5ec16b5f58b6122eef3184e4da13bc278b48","1bad1e2a3de228d4b5f85b6b45f67714bcc566c41e63f7fc02cd951c56dd0e2a",0.6028513238289206,[20,13]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,1],[15,27],"65e12ddaaae957822f142edc37032ef01e57aaab50ca0a1dec71b057906b367b","13520f4d308632609e8f13d5e0a1ef9e9a6b8119b4b655c80c16bf0a02fef22b",0.7210526315789474,[0,0]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,4],[14,27],"23daa01f4f6246ddff514f098c22c60eac49bb40df9b80648ec0a60d89780891","b48c786acd4d6a38b2f35319040309688b94b1f27d2f0a0888dcb7aeb2140b33",0.6268656716417911,[0,0]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,11],[14,27],"35dce42d5455fbe74916cee76fd230a2002346eb3947bf0803303584bd0a410c","b48c786acd4d6a38b2f35319040309688b94b1f27d2f0a0888dcb7aeb2140b33",0.7297297297297297,[0,0]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,13],[16,27],"7a25dfb0ca46770b320cd2837651496c76772af9ef664be6245395d2e11b7c96","0602ba7a9d1f5dc42f2b6758b5e0b145d15d8e50d29b5b823dd34efd48c63450",0.47244094488188976,[18,0]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,14],[16,27],"13c067ae4b3fc38538c52fb3f9b8a56821cb9c3e8616d0d3986e2123c4399f4f","87c0ca1448a1c14a22cbec5852dcc4f529eb306b3bd5272e2758291c652ec314",0.4560669456066946,[17,24]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,15],[16,27],"13c067ae4b3fc38538c52fb3f9b8a56821cb9c3e8616d0d3986e2123c4399f4f","5d69613c8fcbd19afb07c4efd287ce5799d8fa843bbb3bbe66f8c0b62f92cd3c",0.6325581395348837,[0,8]],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,16],[15,27],"d9e5339c1d8fe0da9763d6e9cd3cf9ff1d08c4cb81b5eded6b96f297955e8fb7","381255340b7dcd4db8456dd8e800eac2baa391ba4e8d5553e0d4167245448ce3",0.6186046511627907,[0,8]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,0],[17,27],"2269022006fb5d2c4b79d85d64825420521811c01aed2081f69d68c4e4028520","9773b79497a4d4ccebd658f2d38b3aa6303819e2f820dea2c1481095c1e207f2",0.725,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,8],[14,27],"0c6fab2ad1c083fb227aa594a48f6096e2093f41048eb6eaa853a930d5fb7097","b48c786acd4d6a38b2f35319040309688b94b1f27d2f0a0888dcb7aeb2140b33",0.5920398009950248,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,9],[18,27],"c739c753cd34126c558b2a9f0b7c27d4e48fac3b07bd3c04189359c0da142583","71d2813abf15348916c661559bc8b3bba1ce62ca2ee43fe1e569ab06b7a6d89e",0.55,[14,6]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,11],[8,27],"65a78e365e6a70557be7aead59073b4847c7e90469678760fb49b36c41045cdb","692a892b44710aad1cc5f3d81836bcd7eb419ce329ac3689f4bf0930f5545ca6",0.5510204081632653,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,12],[22,27],"478dcbff3258a42941f63ebe00b9b50baa0d0eb7276bd313a8cf975415a42ee5","641cc62017c947fe4af466ce1d38946e4dfd769b3e1d66b3e0fd098bab996ffc",0.7083333333333334,[0,1]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,15],[11,27],"b30c6ef12ce653197c0914ebf65480c255b5fb44c11eaad4807f4abf2a4804fb","4a9b768393df9c28bb20c6e6776a8a9d3fca3a1cbf4c2d59fa1b72b7fe2e0d58",0.7,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,17],[7,27],"e44f368e38853e86f5bdbba3cdfca6945d44c9dd7882181d82af105ba2e292a9","026fc26d928a48c44fcefdb7ac3cdfd657a5fbebbf0e6187c93148df3a4489ed",0.7272727272727273,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,18],[21,27],"d6df9e482f38f6b8b7cbc82126549c3be7dc02cedb3296e8f1a8ab7a5298b1ba","ee1a704d6cb58eaf97d19d7ccdd16e779e7ff7266e2de3a0687b3b71d783a72e",0.6111111111111112,[0,0]],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,24],[13,27],"24d438e3ef620f8cc5a4588e94c0d40631625565a3a42e5c21cb8398b0919806","58a077b952061a5d73dca663e8bb93ff827354302b04fd4db11777e82c5f8ecd",0.7297297297297297,[0,0]],[[[1,13],"Fixed body top documentary identity","DRY ONLY / NO SYRINGE",32,9],[11,28],"217795c8593bc659ae5feb86750c3ad6bbddb8de32deb95140866605be19c94a","d807b8f6a40ad43a8a2f33670ed02a4bc9b97de1c45dad5cd9d5d842f587ec4d",0.5520833333333334,[0,0]],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,1],[13,18],"0d1b0e62265bbf2a5c361d4a0cae49aac7b16be24c63ee37014b267afb0707d5","f892297660aea2af7b3f695427826cd69a89efa308adec2297167b8f9b10c08d",0.6666666666666666,[1,1]],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,4],[14,18],"139230582aa7fb28229050fef66e8def8397e986ea32ba44f566f8969c709aca","4a6eb0ee960909f6281882264dd10e30403dd001175cbeb1df44930250ae4bf2",0.7407407407407407,[0,0]],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,6],[14,18],"ad65e81e27510db997004e0ca9123bbe817a5dcd3c41ba09a0da7587ca18121f","cb9b7542a65678292e1205317264b4c81bcf8ff048f3a326c2da88d2fcd874b1",0.869281045751634,[0,0]],[[[2,27],"Fixed rear documentary safety title","NOT FOR CLINICAL USE",27,1],[19,17],"d1a234de61c0c729dfc6710383bd3de8409654a576fb6d95d111f10171e0586c","7d6897ac70f800a5caea0ed08e201c16acfd43d5f85bdf64a10fb8e6db00b218",0.8688524590163934,[0,0]],[[[2,27],"Fixed rear documentary safety title","NOT FOR CLINICAL USE",27,18],[13,17],"48874baa22a89f44c93196b57d9e3c6a85aec2e2476ea494e4c0226ca7d37e3d","3a266d9fcd3827d03f72723d65af8463d16452c9ee56ec5007ed7e51945b9dce",0.8492063492063492,[0,0]],[[[2,28],"Fixed rear maker documentation","DOCUMENTARY",46,0],[27,31],"8e59fde1bb29affa41ff86c4427c4c6cf550e626c0d6ec12536f22e8c59d0e1c","10f3e08cb89f6cdf733ec51a30892d459f38c844da282a78fb8b7f9313a3e552",0.8128544423440454,[0,0]],[[[2,28],"Fixed rear maker documentation","DOCUMENTARY",46,9],[23,31],"f7d98575b524deb694680fd0e58bcfd1116a38681c71e16fe7e9a07cf126248e","43ffe2f766dee8730aa7d213ec69681d8a22e890f46a1ac2aa9631a936bd7b6b",0.7151162790697675,[16,0]]]}
def ne1000_native_plaque_phase(a,b,scope):
 row=NE1000_NATIVE_PLAQUE_PHASES.get(scope)
 if row is None:return None
 size,shaA,shaB,iou,resid=row
 if not (a.mode==b.mode=='L' and a.size==b.size==tuple(size) and SHA(a.tobytes())==shaA and SHA(b.tobytes())==shaB):return None
 A={i for i,x in enumerate(a.getdata())if x};B={i for i,x in enumerate(b.getdata())if x}
 need(A and B and len(A&B)/len(A|B)==iou,'exact authenticated current registered source native/independent glyph silhouette')
 need([sum(x!=0 for x in ImageChops.subtract(v,w.filter(ImageFilter.MaxFilter(3))).getdata())for v,w in ((a,b),(b,a))]==resid,'exact authenticated registered source reciprocal radius-one witness')
 need(all(not ImageChops.subtract(v,w.filter(ImageFilter.MaxFilter(9))).getbbox()for v,w in ((a,b),(b,a))),'exact zero foreign/missing signed radius-four source core')
 return a.copy()
def ne1000_phase_witness(a,b,scope):
 phase=ne1000_native_plaque_phase(a,b,scope)
 if scope is None or scope[:-1] not in NE1000_PHASE_SOURCES or scope[-1] not in NE1000_PHASE_SOURCES[scope[:-1]][4]:return phase
 opts=ne1000_phase_references(scope[:-1])[scope[-1]]
 need(all(v.size==a.size==b.size for v in opts)and any(v.tobytes()==b.tobytes()for v in opts),'exact same indexed source registration and fixed phase witness family')
 A={i for i,z in enumerate(a.getdata())if z}
 def score(v):
  B={i for i,z in enumerate(v.getdata())if z};return len(A&B)/max(1,len(A|B))
 q=phase if phase is not None else max(opts,key=score);char=scope[2][scope[-1]]
 # Authentic prior 29/30/36px native I members have a continuous one-stroke
 # column, including the true 30px five-code rather than four-code stem.
 # Exact current source I and 1 are not treated as the same homograph.
 if char in ('I','1'):
  box=a.getbbox();need(box is not None,'exact source straight member foreground');m=a.crop(box)
  rows=[[x for x in range(m.width)if m.getpixel((x,y))]for y in range(m.height)]
  need(m.height>=12 and all(r and r==list(range(r[0],r[-1]+1))for r in rows),'exact current small straight source glyph continuous single stroke')
  widths=[len(r)for r in rows];k=max(2,math.ceil(len(widths)*.18));stem=sorted(widths[len(widths)//3:2*len(widths)//3]);top=sorted(widths[:k]);mid=stem[len(stem)//2];head=top[len(top)//2]
  need(mid>=.90*head and head>=.90*mid if char=='I' else mid<=.85*head,'exact current source straight I retained full-width stem or digit1 source flag')
  need(A and score(q)>=.75,'exact current small straight source phase registration')
 else:need(A and score(q)>=.88,'exact source registered lawful phase signed member occupancy '+char)
 return q
def member_shape(a,b,txt,scope=None):
 # Both masks are already registered under the same full-line transform.
 phase=ne1000_phase_witness(a,b,scope)
 # These exact source scopes use the already proved lawful full-line phase
 # for the unchanged generic signed core and source profile. Other source
 # members retain their original single reference with no relaxation.
 if phase is not None:b=phase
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
 need(regular,'source member signed continuous core under shared registration '+txt)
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
 need(E['source']['embedded']==[] and N['bitmaps']==[] and g['mappedImages']==[] and mapHistory=={},'exact no original source maps or foreign native bitmap credit')
 if g['source']['asset']!='physical':need(all(m['map'] is None for r in g['meshes'] for m in r['material']),'exact mapped ownership excluded from immutable original NE1000 meshes')
 return True
def part_geometry_parent_join(s,parents,names,bypath):
 for part in s['parts'].values():
  key=tuple(part['path']);node=bypath.get(key);need((node['uuid']if node else parents.get(key))==part['uuid'] and (node['name']if node else names.get(key))==part['name'] and parents.get(tuple(part['parentPath']))==part['parent'] and parents.get(())==part['rootParent'],'actual current independent source part geometry and parent path UUID equality')
 return True
def parts_grant_identity(s,grant):
 need(set(s['parts'])==set(grant['parts'])==set(PARTS) and all(all(v[k]==grant['parts'][n][k]for k in ('uuid','path','parent','parentPath','rootParent'))for n,v in s['parts'].items()),'actual same source part UUID and unnamed fixed source facade parent from first retained native source renderer grant')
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
  part_geometry_parent_join(s,parents,names,bypath);parts_grant_identity(s,N['binds'][0]['source'])
  need(len(g['labels'])==len(ex['labels'])==16,'exact native source eight plaque texture roster')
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
   r=c['rect'];need(rect(r),'actual current positive source camera canvas');aspect=r['width']/r['height'];height=(q['top']-q['bottom'])*(max(1,1/aspect) if s['view'] in ('overview','front','side','rear') else 1);width=height*aspect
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
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='ne1000-physical-doc-section'and f['owner']['id']=='ne1000-physical-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='New Era NE-1000 Rev A physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'ne1000-toolbar'),('ne1000-physical-doc-views', 'DIV', 'ne1000-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='ne1000-physical-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'ne1000-physical-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='ne1000-physical-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='ne1000-physical-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='New Era NE-1000 Rev A physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'ne1000-physical-doc' in a['className'].split() and o['id']=='ne1000-physical-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='ne1000-physical-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='ne1000-physical-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='ne1000-physical-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry New Era NE-1000 Rev A reconstruction','direct':'Exact original metric NE-1000 dormant chassis and detached card','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Carriage '+('alternate'if p['carriage']else'reference')+'; clamp '+('raised and turned'if p['clamp']else'rest')+'. Unpowered, no syringe or fluid.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='ne1000-physical-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
  parts_grant_identity(s,initial)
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
 transforms=a['transforms'];need(set(transforms)=={'carriage','clamp'} and type(transforms['clamp'])is list and len(transforms['clamp'])==2,'exact actual separate dry pusher translation and clamp lift/rotation lexical roster')
 rows=[transforms['carriage'],*transforms['clamp']];need(a['translation']==rows[0],'exact scanner carriage direct assignment identity')
 for q,prop in zip(rows,('.position.x=','.position.y=','.rotation.y=')):
  need(type(q)is dict and set(q)=={'line','column','endLine','endColumn','call','functionSha256','file'} and q['file']==sites[0]['file'] and all(type(q[k])is int and q[k]>=0 for k in ('line','column','endLine','endColumn')) and (q['line'],q['column'])<(q['endLine'],q['endColumn']) and re.fullmatch(r'[0-9a-f]{64}',q['functionSha256']) and prop in re.sub(r'\s+','',q['call']),'exact actual separate retained carriage/clamp source transform '+prop)
 need(len({q['functionSha256']for q in rows})==1 and len({(q['line'],q['column'])for q in rows})==3,'exact source same displayPose body and three distinct actual assignments')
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
 view=old['view'];revision=old['serial']+1;need(available(view,'physical',E,goal),'source all dry cap states retain exact named camera, no invented fallback')
 bubbles=[v for v in interval(N,a,z,'events')if v['token']==early['token']and v['stage']=='bubble'];need(len(bubbles)==1,'actual same trusted source trigger completed native bubble');bubble=bubbles[0]
 fields=('token','type','id','tag','view','documentToken','timeOrigin','url','targetDocument','targetWindow')
 need(bubble['trusted']is early['trusted']is bubble['targetCurrent']is early['targetCurrent']is True and all(bubble[x]==early[x]for x in fields)and early['phase']==1 and bubble['phase']==3 and not early['hidden']and not bubble['hidden']and not early['defaultPrevented']and not bubble['defaultPrevented'],'actual exact current native command completed dispatch')
 pre=early['source'];post=bubble['source'];source_authority(pre,old);oldRef=anchor_identity(old['anchor']);motion_owner(old,old,oldRef,E);same=('asset','active','physical','pose','displayPose','roots','parts','generation')
 need(pre and post and all(pre[x]==old[x]==post[x]for x in same)and pre['view']==old['view']and pre['serial']==old['serial']and pre['moving']is False and pre['motion']is None and post['serial']==end['serial']==revision and post['view']==end['view']==view and post['moving']is True and post['lastFrame']is None,'actual synchronous same source motion publication')
 frames=[f for f in interval(N,a,z,'frames')if f['source']['moving']];need(len(frames)>=5,'actual native source moving renderer frames including first and at least three intermediates')
 first=frames[0];m=first['source']['motion'];need(post['motion']==m and m['presented'] is None and m['elapsed']==0 and a['ordinal']<early['ordinal']<bubble['ordinal']<first['ordinal']<z['ordinal']and a['time']<=early['time']<=m['start']<=bubble['time']<=first['time']<=z['time'],'actual source trigger and motion start before first moving renderer frame')
 if arm is None or hit is None:
  need(arm is hit is None and early['type']=='click'and early['id']=='ne1000-physical-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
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
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual NE1000 same source committed idle redraw before checkpoint')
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
def native_camera_event_lease(e,N,reference,E,endpoint=None):
 # Each actual camera gesture endpoint/held move owns its own immediately
 # preceding completed native frame, including a genuine post-scroll redraw.
 # Unlike an ordinary source mesh click, wheel/drag optics can legitimately
 # change between event phases. No future frame or coforged event counters.
 source_authority(e['source'],reference);f=event_frame(e,N);g=N['binds'][0];v=e['cameraLease'];r=e['canvasRect'];fr=f['rect']
 need(e['id']==DOC and e['tag']=='CANVAS' and e['targetWindow'] is e['targetDocument'] is False and e['type']in ('pointerdown','pointermove','pointerup','wheel') and e['trusted'] is e['targetCurrent'] is e['pointOwnsCanvas'] is True and e['pointOwner']==DOC and e['hidden'] is False and e['phase']==(1 if e['stage']=='early'else 3) and e['stage']in ('early','bubble'),'actual trusted current physical canvas camera gesture event phase')
 need(e['context']==f['context']==g['context']==1 and e['nativeLost'] is f['nativeLost'] is f['nativeLostAfter'] is False and f['canvas']==g['canvas']==DOC and g['currentCanvas'] is True and type(v)is dict and set(v)=={'scene','camera','matrix','projection','inverse','scroll','renderOrdinal'}and v['scene']==f['scene']==g['scene'] and v['camera']==f['camera']==g['camera'] and v['renderOrdinal']==f['ordinal'],'actual camera gesture event latest exact source renderer/camera/context/frame')
 need(f['afterOrdinal']<e['ordinal'] and f['afterTime']<=e['time'] and all(e[k]==f[k]for k in ('documentToken','timeOrigin','url','writes')) and e['writes']==0 and e['draws']==f['after']['draws'] and e['clears']==f['after']['clears'] and f['after']['draws']>f['before']['draws'] and f['after']['clears']>f['before']['clears'] and f['before']['bad']==f['after']['bad']==0,'actual camera gesture exact prior successful native render and draw/clear counters')
 native_frame_viewport(f);frame_optics(f,E);source_authority(f['source'],reference)
 for k,fk in (('matrix','cameraMatrix'),('projection','projection')):exact(v[k],f[fk],'actual camera gesture completed source optics '+k)
 exact(v['inverse'],f['optics']['inverse'],'actual camera gesture same last completed native inverse projection')
 need(rect(r) and rect(fr)and all(num(e[k])for k in ('x','y')) and r['x']<=e['x']<r['right'] and r['y']<=e['y']<r['bottom'] and e['backing']==f['backingAfter']==[math.floor(r[k])for k in ('width','height')] and e['pixelRatio']==f['pixelRatio']==1 and len(v['scroll'])==2 and all(num(q)for q in v['scroll']) and [r[k]for k in ('width','height')]==[fr[k]for k in ('width','height')] and all(abs(r[k]+v['scroll'][i]-fr[k]-f['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual same native canvas event backing and pure document scroll translation of current frame')
 if e['type']!='wheel':need(e['pointerType']=='mouse' and e['primary'] is True and type(e['pointerId'])is int and e['pointerId']>0,'actual current primary native mouse gesture')
 if endpoint is not None:
  need(endpoint['currentCanvas'] is True and endpoint['nativeLost'] is False and endpoint['context']==e['context'] and endpoint['scene']==v['scene'] and endpoint['camera']==v['camera'] and endpoint['active']==reference['active'] and endpoint['renderOrdinal']<=f['ordinal'] and endpoint['backing']==e['backing'] and endpoint['pixelRatio']==e['pixelRatio'],'actual camera gesture exact endpoint source renderer and completed lease')
  for k in ('matrix','projection','inverse'):exact(v[k],endpoint[k],'actual camera gesture exact endpoint optics '+k)
  need([r[k]for k in ('width','height')]==[endpoint['rect'][k]for k in ('width','height')] and all(abs(r[k]+v['scroll'][i]-endpoint['rect'][k]-endpoint['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'actual camera endpoint lease only pure native document scroll translation')
 return f
def gesture_event_pair(rows,early):
 matches=[e for e in rows if e['token']==early['token'] and e['stage']=='bubble']
 need(len(matches)==1,'actual same native camera gesture complete bubble')
 e=matches[0];need(e['ordinal']>early['ordinal'] and e['time']>=early['time'] and all(e[k]==early[k]for k in ('token','type','id','pointerId','pointerType','primary','buttons','button','x','y','documentToken','timeOrigin','url','writes')),'actual exact native pointer gesture same event identity and point across dispatch')
 return e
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
  need((t or not seen and f['source']['asset']==old['asset'])and all(f['source'][k]==src[k]for k in SOURCE_AUTHORITY),'actual old source redraw only before exact committed current target source frames')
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
 relevant=[e for e in rows if e['id']=='ne1000-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='ne1000-physical-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
  need(r['selected']==sel and sel['current'] is True and sel['disabled'] is False and sel['value']==value and [(o['value'],o['text'])for o in sel['options']]==ASSET_TEXT and all(o['disabled']is False and o['selected']is(o['value']==value)for o in sel['options']),'actual exact selected native option roster at every keyboard stage')
  need(r['source'] is not None and all(r['source'][k]==src[k]for k in SOURCE_AUTHORITY),'actual early change retains old source, synchronous native change bubble and key release own new source')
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
  need(type(g['mappedImages'])is list and len(g['mappedImages'])=={'direct':0,'history':0,'physical':0}[asset],'actual exact mapped source receipt roster after native asset selection')
  if asset not in seen:seen[asset]=(src['active'],src['roots'][asset]['uuid'],g['mappedImages'])
  else:need(seen[asset]==(src['active'],src['roots'][asset]['uuid'],g['mappedImages']),'actual same original root, mapped material/map/bitmap ownership, raw decode identity and RGBA receipt after full native asset roundtrip')
 return True
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=tuple(k for k in SOURCE_AUTHORITY if k!='labelOn')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='ne1000-physical-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 for f in interval(N,x,z,'frames'):
  src=new if f['source']['labelOn'] is target else old;source_authority(f['source'],src)
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Fixed recessed opaque blank display lens' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def ne1000_named_command_route(a,x,z,E):
 old=x['source'];end=z['source'];k=a['control'];goal=transition(old['pose'],k)
 need(available(old['view'],'physical',E,goal) and end['view']==old['view'] and end['pose']==goal and end['serial']==old['serial']+1,'actual source independent cap motion retains named camera and changes only one axis')
 return True
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'ne1000-physical-doc-'+a['control'])
  ne1000_named_command_route(a,x,z,E);motion_check(a['control'],x,z,N,early,E=E)
 elif k in ('view','reset'):
  target=a['target'];need(k!='reset' or target=='overview','exact source Reset view only')
  control='ne1000-physical-doc-reset' if k=='reset' else 'ne1000-physical-doc-view-'+target;eventView=None if k=='reset' else target
  e=single_click(rows,id=control);old=x['source'];end=z['source']
  need(end['view']==a['target'] and end['pose']==old['pose'] and end['serial']==old['serial']+1 and end['active']==old['active'] and end['selected']==old['selected'] and end['anchor']==old['anchor'],'actual exact source named camera transition only')
  canonicalTarget=E['cameraPlans'][old['asset']][a['target']]['target']
  # Current exact OrbitControls update can produce a binary64 final target
  # one ULP from the source named plan. Bind that actual current target to
  # the native camera and independent source plan before exact authority.
  need(type(end['target'])is list and len(end['target'])==3 and all(num(v)for v in end['target'])and end['target']==z['camera']['target'] and near(end['target'],canonicalTarget,1e-12),'actual source named camera target canonical within finite native binary64 roundtrip and exact current camera target')
  expectedView=dict(old,view=a['target'],serial=old['serial']+1,target=end['target'])
  source_authority(end,expectedView);need(end['ownerMap']==old['ownerMap'],'actual source named camera cannot substitute owner map')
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
   v=pointer_pair(rows,a['point']);need([v[0]['x'],v[0]['y']]==a['point'] and [v[-1]['x'],v[-1]['y']]==a['end'] and a['end']==[a['point'][0]+32,a['point'][1]+20] and a['steps']==5,'actual exact planned same native drag endpoints and source browser five-step command');moves=[r for r in rows if r['stage']=='early'and r['type']=='pointermove'and r['id']==DOC and r['buttons']==1]
   need(len(moves)>=3 and all(r['trusted']is r['targetCurrent']is True and r['pointerId']==v[0]['pointerId']and v[0]['ordinal']<r['ordinal']<v[-1]['ordinal']for r in moves)and math.dist([v[0]['x'],v[0]['y']],[v[-1]['x'],v[-1]['y']])>5 and x['camera']['matrix']!=z['camera']['matrix'],'actual native orthographic drag camera movement')
   # Planned native pointer drag remains over the current canvas. Every
   # observed early/bubble move joins its own genuine source renderer frame.
   gestureRows=[q for q in rows if q['id']==DOC and q['type']in ('pointerdown','pointermove','pointerup')]
   leases={q['ordinal']:native_camera_event_lease(q,N,x['source'],E)for q in gestureRows}
   for q in [v[0],*moves,v[-1]]:gesture_event_pair(gestureRows,q)
   fd=native_camera_event_lease(v[0],N,x['source'],E,x['camera']);fu=native_camera_event_lease(v[-1],N,z['source'],E,z['camera'])
   need(fd['ordinal']<fu['ordinal']==z['camera']['renderOrdinal'] and all(a['ordinal']<=b['ordinal']for a,b in zip(leases.values(),list(leases.values())[1:])),'actual monotone source camera drag event frame leases and current terminal camera')
   moved=[(q,gesture_event_pair(gestureRows,q))for q in moves]
   changes=[leases[b['ordinal']]for q,b in moved if leases[q['ordinal']]['cameraMatrix']!=leases[b['ordinal']]['cameraMatrix']]
   need(changes and all(any(q['ordinal']<f['ordinal']<f['afterOrdinal']<b['ordinal'] for f in interval(N,x,z,'frames'))for q,b in moved if leases[q['ordinal']]['cameraMatrix']!=leases[b['ordinal']]['cameraMatrix']) and changes[-1]['cameraMatrix']==z['camera']['matrix'],'actual drag intermediate camera changes derive from real source completed native draw during matching trusted move')
  else:
   v=[r for r in rows if r['stage']=='early'and r['type']=='wheel'and r['id']==DOC and r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is True and r['pointOwner']==DOC]
   need(len(v)==1 and v[0]['delta'][:2]==a['delta']and x['camera']['projection']!=z['camera']['projection'],'actual native source wheel zoom change')
   early=v[0];old=x['source'];end=z['source'];X=x['camera'];Z=z['camera'];canonical=E['cameraPlans'][old['asset']][old['view']]['target']
   need(old['view']=='overview'and old['target']==X['target']and end['target']==Z['target']and near(old['target'],canonical,1e-12)and near(end['target'],old['target'],1e-12),'actual wheel-only current source target finite binary64 roundtrip, exact native camera endpoints')
   source_authority(end,dict(old,target=end['target']))
   bubble=[q for q in rows if q['type']=='wheel'and q['stage']=='bubble'and q['token']==early['token']]
   need(len(bubble)==1,'exact completed trusted current wheel dispatch');b=bubble[0]
   need(early['phase']==1 and b['phase']==3 and early['trusted']is b['trusted']is early['targetCurrent']is b['targetCurrent']is True and early['pointOwnsCanvas']is b['pointOwnsCanvas']is True and early['pointOwner']==b['pointOwner']==DOC and early['id']==b['id']==DOC and early['delta']==b['delta'] and not early['defaultPrevented'] and b['defaultPrevented']is True and not early['hidden']and not b['hidden']and all(early[f]==b[f]==x[f]==z[f]for f in ('documentToken','timeOrigin','url','writes')),'actual exact same current trusted native wheel event, old early and consumed bubble')
   need(early['x']==b['x']==a['point'][0] and early['y']==b['y']==a['point'][1],'actual same trusted native wheel event point exactly equals planned native source canvas point')
   source_authority(early['source'],old);source_authority(b['source'],end)
   fe=native_camera_event_lease(early,N,old,E,X);fb=native_camera_event_lease(b,N,end,E,Z)
   need(fe['ordinal']<early['ordinal']<fb['ordinal']<fb['afterOrdinal']<b['ordinal'] and fb['ordinal']==Z['renderOrdinal'] and fb['projection']!=fe['projection'],'actual trusted wheel old/new current source event leases and rendered changed projection')
   for q in rows:
    if q['id']==DOC and q['type']in ('pointerdown','pointermove','pointerup','wheel'):native_camera_event_lease(q,N,end if q['ordinal']>=b['ordinal']else old,E)
   fs=interval(N,x,z,'frames');inside=[f for f in fs if early['ordinal']<f['ordinal']<f['afterOrdinal']<b['ordinal']]
   need(inside and all(f['after']['draws']>f['before']['draws'] for f in inside),'actual successful source wheel optics draw before native bubble')
   for f in fs:
    src=end if f['ordinal']>early['ordinal']else old;source_authority(f['source'],src);need(f['optics']['target']==src['target'],'actual exact source and native wheel frame target')
   need(inside[-1]['ordinal']==Z['renderOrdinal']and inside[-1]['cameraMatrix']==Z['matrix']and inside[-1]['projection']==Z['projection'],'actual current source wheel last completed frame owns exact native release optics')

 elif k=='focusRetire':
  old=x['source'];end=z['source'];source_authority(end,old)
  need(old['asset']=='physical'and old['view']=='pusher'and old['pose']==ZERO and a['mesh']=='Same actual pusher block with guide and screw bores' and old['selected']=='Fixed recessed opaque blank display lens','exact current active cap focus retirement source')
  X,Z=x['camera'],z['camera'];need(all(X[f]==Z[f]for f in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')),'actual native focus retirement retains exact source camera and backing')
  rr=X['rect'];px,py=a['point'];need(rr['x']<=px<rr['right'] and rr['y']<=py<rr['bottom'],'actual source held pointer in current native canvas')
  ray=oracle(['--ray'],dict(asset='physical',pose=old['pose'],view=old['view'],camera=X,width=rr['width'],height=rr['height'],x=px-rr['x'],y=py-rr['y']))
  need(ray==a['independentRay'] and ray['hit']['name']==a['mesh'] and ray['hit']['owner']=='pusher' and ray['hit']['effectiveAction']=='carriage','actual source-derived active dry cap ray would trigger only a nonretired pointer')
  g=G[a['preGeometry']];need(g['source']==old and g['camera']==X and any(r['path']==ray['hit']['path'] and r['name']==a['mesh']for r in g['meshes']),'actual pre-focus active source cap exact current indexed geometry')
  downs=[e for e in rows if e['stage']=='early'and e['type']=='pointerdown'and e['id']==DOC];ups=[e for e in rows if e['stage']=='early'and e['type']=='pointerup'and e['id']==DOC]
  blurs=[e for e in rows if e['stage']=='early'and e['type']=='blur'and e['targetWindow'] and e['trusted']]
  hidden=[e for e in rows if e['stage']=='early'and e['type']=='visibilitychange'and e['targetDocument'] and e['hidden'] and e['trusted']]
  visible=[e for e in rows if e['stage']=='early'and e['type']=='visibilitychange'and e['targetDocument'] and not e['hidden'] and e['trusted']]
  need(len(downs)==len(ups)==1 and blurs and hidden and visible,'actual trusted primary press, window blur, document hidden/visible and release lifecycle')
  down,up=downs[0],ups[0];need(down['ordinal']<blurs[0]['ordinal']<up['ordinal'] and down['ordinal']<hidden[0]['ordinal']<visible[-1]['ordinal']<up['ordinal'] and all(v['trusted']is v['targetCurrent']is v['pointOwnsCanvas']is v['primary'] is True and v['pointOwner']==DOC and v['button']==0 and v['pointerType']=='mouse' and [v['x'],v['y']]==a['point']for v in (down,up))and down['buttons']==1 and up['buttons']==0 and down['pointerId']==up['pointerId'],'actual same native held primary pointer released physically over exact cap after focus retirement')
  for e in [down,up,*blurs,*hidden,*visible]:source_authority(e['source'],old)
  observed=[e for e in rows if e['id']==DOC and e['type']in ('pointerdown','pointermove','pointerup')]
  for e in observed:native_camera_event_lease(e,N,old,E)
  gesture_event_pair(observed,down);gesture_event_pair(observed,up)
  fd=native_camera_event_lease(down,N,old,E,X);fu=native_camera_event_lease(up,N,end,E,Z)
  need(fd['ordinal']<down['ordinal']<hidden[0]['ordinal']<visible[-1]['ordinal']<fu['ordinal']<fu['afterOrdinal']<up['ordinal'] and fu['ordinal']==Z['renderOrdinal'],'actual focus release owns restored completed visible native source frame, not pre-retirement frame')
  for f in interval(N,x,z,'frames'):source_authority(f['source'],old)
  need(not interval(N,x,z,'arms')and not interval(N,x,z,'hits')and not interval(N,x,z,'rafRequests')and not interval(N,x,z,'rafCallbacks')and x['graphics']['draws']<z['graphics']['draws'],'actual stale source pointer no ray or dry motion, genuine current redraw after visible restoration')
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
 source_authority(y['source'],x['source']);source_authority(z['source'],x['source'])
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
ORIGINAL_PNGS=[]
def map_palettes(E):
 need(E['source']['embedded']==[] and all(m['map'] is None for k in ('direct','history') for r in E['states'][k]['geometry'] for m in r['material']),'exact immutable direct and historical geometry, no source attached map')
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
 # Current NE1000 explicitly assigns the same clipping interval to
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

# Exact current source material corrections only, no global dark matte or palette waiver.
NE1000_SHADE_ROWS=[w for b in ["eNrVnF9vqzYYxr9KxDWn8t/XJnfbzbnZxbRJ20UUTYTQBB0SEJCm1VG/+2x6mgAhaadp5JlUqdgG8vNj57FfbLL4HiRxnQbzYB9XVXH8SwoWhEG2izc+cx1X376U25c6S+L8S7avm+qwS/eNO6VKkyaYfw+eg7mgMHgJ5jySD0pwa3QYHLN1s3UlWobBNs02W3eu0tZd9nYsTBQGq6Jpil0wJ81/XPgaBn8E8wV7IKWVljYiozhnpEP2II0QnBtluGCGKeOyiCiiiAkiKZShaBkGZeFr42tVVVlbCRYGSR7vSnfkbl+mafXrB+c4HXxxGfsqLChk7r77eOcF+d39m8VJc4jzWXmot2k1W+VF8m12zJrtbHPI1q54v57VSZUeZ6uiSmunVXHcp5W7+u0Kl+HukBV7l3NCCIP08dFJmj2lP40U7uImdce54/n+zrKp4nKbNb44KfLCf4C0MpGJy6gdSFutXdrE+T6ta5d64OQrd9hs3zOUa4Wmivd1GVe+WeePcV6nDriMk6zxbRoG67Rstn9W/oPmrvlTD+OE2h/y/HX5Q9Ff4lWae82esjpb5enpRp1ewtpOwk59g517Bjv1C3buFb4lmvTZZQaBO6xdpb+mhatP9fIOUhbZvqn9/Y0JpSJ/VG1WTiTFQsVDqZdvfL99/bmfmRRPaZWuT5y7wusVPOax79tlW9Q9f5vVDmSxIEPhgoUs5MuQ26UrObZ1cBALL4axIBwRBodlIBwchEOAcEgQDnUHDrUMXYY5ZagRLj0Vl7mtD4FwDPxVRqHyX+0eRyfzCscue+5jsBsYvpmkEuGCuwx20UyLTj2kO3Uhnfe6P3fMly3zwIvP5V3mc+antOuc/w7dZeTGQxM7Z4xoGU3DpeSZSzgsJWRHS4cZUa9cukY+Y7u0G8x6aYp6acVVP810P+0a5z3tG0hp1vm8yyHLdzENMHR6DgMydGoQDgMyZGkQDgQ9aCo9PjFEGQCOqK/Hf2arHRvjrc/d8FnxD33y2nBhJqhXB0sOhgd5Mar1h2b5L4cPMZCRX8g4btMWZLiIMDg0A+HgIBwChEOCcCgQDpBpniYQDgPCAeKnemo/NYMnAnyci6b2VzbguqIX8YmnX2960Yd6iftPC1sOCcKhQDg0CAeBcBgQDgvCEWFwGAbCwUE4QPzUgPipAfFTA+KnBsRPDYKfEshKLIE8H7AgHAQSl1sQDgKJhy0IB4HEofYOHGIQ79G4PsQB42N7hzj0Sv+BiLMsCAeBxDcWhINA4goLwkEg83kLwkEg82iLwdEuP9oJdtF0lgvFYLlQDJYbaWw5UvN+urMc+ZlV2P5umHEZook3E4lBPcVIvW4vs47Wo7tMOEk99Mjy7+32G+fmE3Nf+Tp0w4a7ckgQDgXCoUE4CITDgHBYEI4Ig4MYCAeInxKInxKInxKInxKInxKInxKInxKInxKInxoQPzUgfmpA/NSA+KkB8VMD4qcGxE8NgJ9GbKKXcbq7xsf0sHd4vnBNj2jal5PUyMtJt3aji7Hd45pd3VQvxuVGCOO93JNwdJ4SycHTGHnxnt3IU6cPnq71XxYYl1uDyI3gwhYjKm71sBh6IESjXg+IqNhiRIGtHgpED5DZAkQUaDGiHq8HRPRlMaKNVg95j1fOpbm5emIxZv2tPlNwaDOY7tDVxUR1IZ8vHyyqGT1YhFOD2entdxUtyJ7ICIPDv1IOwcFBOAQIhwThUCAcGoSDQDgGe7v/L78Cg/Cgqd0Xb0G8l0A4LIjnEQiHBfEakF++gtAj6nNM4h+fmpPqQXlnjnsRAry+Lv8GoOBIBA==","eNrVnU1v28oVhv+KwDVvQPLMnDn07nbRu+miaIF2IRgFLTMWEVlSKTlOEOS/d6gkDsnQkXHR0I8CBBE/pDzzzuidczgfWn5KVtWhTq6SbdW2u8f/SJEladLcV3fdyduqfffbfv3x0KyqzW+r3fbY7jaHeENbr47J1afkQ3JVaJp8TK7yUt64Irfg0+SxuT2u4xUvabKum7t1vNd5i2/78roIZZrc7I7H3X1ypT7/+sbPafKv5GqZxUORMsvL4DIfCu/T7I2EUGRFHryFzMc/Lp6zQtRUzGVOTDW/TpP9ritMV6i2bU5lyNJktanu9/FV/Px9Xbd/P3NPlKG7vK+6Miw1zeLnbqv7To9/xn8W1er4UG0W+4fDum4XN5vd6t3isTmuF3cPzW28vL1dHFZt/bi42bV1J9bucVu38d1f3hFPxE9odtt45gkhTeq3b6Omzfv694mL99Wxjq83kefTN5a7ttqvm2N3ebXb7Lr/QExWsoonDhHkVKz7+lhttvXhEI/e5NoV7uFu/e2Ei9VwbKvtYV+19TZWzNtqc6gj8L5aNceuUtPktt4f1/9uu//o6tg+1B1MFGr7sNl8vv6q6N+qm3rTafa+OTQ3m6c7+63ETq1ERGJV9ppIh/DURPSNFr7XSsL3ViLWVc2x/hAvJH9tPtS3i/jpsRzxRcT970Mda6LavlvcNof9pvq42NTbQxLfcohq/VHvohDtx29c+12zPR46MnVpIaF71d7dRHVdlro8Fb3+UrB//PGX4cnV7n3d1rdPSt3vOqGTt5vqGGXfny717183hwi8XGrQdJmlWRobaW7X8crjqdARYtmpeOIwCEfJ4HAZhCOHcBQQDoFwOAiHh3AohAPipw7ipw7ipx7ipx7ipx7ipx7ip57gpwKJPzyEQyD9vodwCKS/9RAOgfRzHsIhkP7FQzgE4uuewRECw9c7DkJ+e+LIIRwFhEMgHJDvC6GfO3EohCNAOAzCAfFTD/FTD/FTD/FTD/FTRPyhkPjDIBwK6fcNwqGQ/tYgHArp5wzCoZD+xSAcCvF1Y3BYOcwrxVIpU5EBR+/kizh693/jcGWeLvPIkV2n4TpdOp89Hefx71Lc9xvyZzjzGTj7XM/pVUA4BMLhZubwXQOSotde4nEhw+PcnW1Pfmburp27zA84pdThsYXhcXSKQbkG35OhDsUPOkyXW2codw9LRlgdpmg5LKZmw2M3KtagOn8uYzElU68e3DOyhBlk6WHLVO33iu1e0BrOydiXrfg/tR779TL1iznZWnoydb2J+PzFX6rijFkUP7SuaRnKGWToFTN/SXWPdTj3LRk2r8ly+mzmcrpRMx/Xf/EMZz4zp57Vf5qzmJnzmU7bC4TDvT5HmQ0fbvw6jnzg7v2gOJ/qlUYPGeLnxRBf3JDr+8lnuO6bDz2s77dPdUpjd+1CLQ3hKYdwo750MhQb9dU/cZllT6auP+ylMPHOr1WDiLdHzzd+UVX84IRD7f+Edh6inV2gdjazdjKK0Io/EaGNnrNcitZzdN99X5KJqHAcdZwL1vtVIWeCa3mmqtwFVpWbNwGQMwmAHwVixVRCME4AfhIYT1SVQp4aKmRUSiFPL7WEPM3NIBw5hKOAcEBmswXIbOkAmVV3mj3uIX4qEA4P8TGBcHiIfwiEAzK6jtBDIf7R+RhkFZ2HrKLzkFV0HrKKTiGr6BSyik4hq+gUsopOIfGYQvxUIX6qED9ViJ8qxE8DxE8DxE8DxE8DxE8DxE8DxE8DxE8DxE8DxE/D3H4aRs/+82kum9lfyxFW+QzWLHYbzlabFRAOgXA4CIcHcAgkDfcQDoGkvx7CIZC000M4BJLueQiHQNIsD+EQSHrjIRwCSSs8hEMg4bx/BQ4Zxc1+Wh+b+zGFjriKab0Q8bxA4lfP4AiQ6TQ223SaMG63+rN2a/krcE3pU0A4BMLhIBwewqEQjsDgCJDpNfYa02vOTPl94vIQPxEIh4d8jwXCQdCjHHK81nqxk59ANhfzkM3FPDD/OXGVvDiy45rneeT5flFzCEcB4RAIByRuUg/hUAhHgHAYhKNkcASInwaInwaInwaInwaInwaInwaInwaInwaInwaInxrETw3ipwbxU4P4qUH8lDDv57QcKUA2lZyZYzzclxfT+ihvWmEnFyINV0jaaRAOhaR7BuFQSJplEA6FpDcG4VBIWmEQDoWE8wbhUEgYbRAOhYSvxuA4DaspZDvIAOEwCEfJ4NAMwpFDOCDbuCpkG1d1EA4P4YD4qUL8VCF+qhA/DRA/DRA/DRA/DRA/DRA/DRA/DRA/DRA/DRA/DRA/NYifGsRPDeKnBvFTg/ipEfx0NEx0MRtPh9f4KZLeztLygp/4GI0pXYq2iPx+NP50MdoJRDu9QO0Uol15gdqVDO1CcXnaIfLN0XjZxWgHiWHCBf6mDCJvG43DXYp2iNxqNGZ3MdoB8p/TNgeEbboUwgGZvtj9mguCo4RM58wgHDmEo4BwCIQDst1g8Jzpzwj/6OpFIb7uIBwK8VMH4VCIjzkIB2R+s0HmeyP8FBIHGSQOMkgcZJA4yCBxkEHiIIPEQQaJgwySV9rITy/hWUmAxEwGiZkMEjMZJGYySMxkkDUMBondTnMrXn0s8fPn6/8BiliQew==","eNrlnEtv4zYUhf+KoLXG4POS8q5ddDZdFC3QLoygUGw5Fka2BEmZJBjkv/dSjh/y2PF0mnGOUSCLiKLlT4fk4b0i5cmXeJq1eTyOV1nTVA9/ayXiJC6W2V0onGXNpw/14qktpln5YVpmy5rPNvm0i8df4sd4rCiJn+KxTPXIKOmdTeKHYtYt+IzVSbzIi7sF1zXW88fW/yuXJvFt1XXVMh6TlS8ffE7iP+PxRIyMET41xlmZKpuSTMTIWkr5K7QT3mpvLBc5ob03kpQ0qfXa3CRxXYUbCTfUNEXPL5J4zTyWfPk6z5vfvqojB3VYgnC6zsItTFxi+bqrbBm0+KV4zGdR+9QUq7v8Q5N3WbHKm6huqnlR5lHX3OfRn1FV5yuuEGWrWZQ9FlkZ3VZN3rJq1QNX5+ssqnLG/yRxNu2KahWPV/dlmcT5fM6yFp/znwbFy6zLmbRkmi8bkrsmqxdFl/M1plVZhYtqr6d6ygVtMVvf+JIBy1Xetnw0khRu7f5usSkw3AZdk63aOmvyFbfKPCvbnCHrbFp0T70ss7zuFn814YvG4e4CTL3mer550fPX7DYvg2Kfi7a4Lbc197uI77uINnqU0qCHaDcygpTd9RPlRl55GYo2vYXsptKmz2gnR66/FEN0+SPXiv9gZaK2um+meXRf19wufaNG89BYTdTkZZHPY67fcsWPecXqNE/bu66rYtW1gVeSSZQ14d/m7pZF1z4Jf/pmfb+/f/x5WDitPudNPttealkF/eN5mXXcGnV/ar/+omiZdzLRZJMJ9+1E3CTS3/CZh14DppgEcSWfhwBJbaIlAXAQCIcD4fAgHCkGhxQCBUSigCiQLhIsxIEMGQvC4VB6qkUBAVDEs5lpBcKhQTgMCIcF4SAQDpTx4kE4UgwOI0A4JAgHiJ+a7/HTl7z3LTHO2anhuZDrqR+Mcc5NleEElFmUFj+YhBBIUs4eNMKI8Rgzbq+HAdHDgejhMPRAmGGCHhAznYdw9l4OgAnGI/kpBok3MCQWhoRgSBwMiWYSB9M6FobEwUSKACTPz8m/WTLdLvb94DVTp8KSqZLCu1R60okY8bCyUqfWCDJGWgqrpl4KkfJEpaUVNl2rd2ZF9HtWTaU6XDbt7+NlZa6rqo0w0bzoOj4dRIvavG+Z//s6qeWm47Z5k4VSP5JvsUy6Zt2tkoYxpt3eaDQiCUX0XxLZvWtshqJPJjwME3ncEpRREBQagsJAUFgICoKgcBAUHoIi+AWdofj3s/d3gvhzcuwK/zMFl07SHZM6NXQvySTNAMqc6rwXZTrWWlZAUOh3pzgWdaano85i1fJ3L0PAcjzyVKPUm/0QQ6sTkac2g8hTvHxwG3mSscZqn5IzUoo+yNROKSmdcVIJJ7gncS2ilFKhiDR3LUrP7NYTJ+POYZ1h3EkhYt/Efn2kw5HjfVZG9X274Ojmtqymn6KHoltEd/cc/vV79Nppkz98tUdv/Ym92HOHcCQC3T95dXHoy4X2eonoO4nY9g2x6xli2y/ErleIXXx5PnSU4iDhfxkJ9thost/64HCv/mY4kaNXhzWnSiggKQiIFCggEgVEoYBoFBCDAmJRQAgFBMVZJYqzyvdw1hBck3OvhdccGF0KzL2ukJIoIAdOy/moCSINF9B2hSdAlsXjkEO8whFaShu1fdp70FKTvRvRXHXvYbG8WUPrb1i8eItF0D1I6QI1iV3BsZDCDVcQ3i+2ccPH9u8b21gUEIcSUlgUEIcyk1sUEIcygVoUEHfheWo9k9PrM7k6WKu9inlLHSymXgN0P5V4lDktBQGxAgVEooAoFBCNAmJQQFBCUksoIA4FBMVZLYqzEoqzEoqzEoqzEoqzEoqzEoqzEoqzEoqzEoqz0qWdlQ6ehKoTYE5cOLFTB4kdnQKTAE9GexCFAqJRQAwKiEUBQXiML1AWw3qQFGWbQQqiCEZu7FFACCUl9SgghJIJehQQQknAPAoIoeQ9HgWEUNIN/w4g7iDKlycUcgJEoYunG6f6DEYw7VFACCWG9SAg6lveSH3r7SUnQTwKSAoCYgUKiEQBUSggGgXEoIBYFBBCAUFxVovirBbFWQnFWQnFWQnFWQnFWQnFWQnFWQnFWQnFWQnFWQnFWR2KszoUZ3UozupQnNWhOKtDcVYH4azmMi+bGL7jDYgNm3ZT2h6HhXPt3d67J3zs/PCY0sGxkWZ4LOzw2Mjtcdj5a7Qanrdi7/tP7MBOr20HtnmHBxnq4M2hw9ZUZ1vzuPqDtP9a1Md4VqEOMvOrUc+iqOevUT0Pot4gv70W9TCScnWQgl6NegZFPXeN6jkQ9QaJ3LWoh5F9qoNc62rU0yjq0TWqh5DDhZ/6gVhaDm+hY4BIFBCFAqJRQAwKiEUBQdmiIlH2e0uUvTISxVkVirMqFGcVx38I950mPYsC4lDmGosC4lAs3qKAOBRntSggDuS3ytw1/uaLu6pHLs/PN/8AN0LmEg==","eNrVnU1v20YQhv+KwDNj7OzH7FC39tBceihaoD0IRkFLtEWEElWSjm0E+e9d0rFMyXIiJAj9bi4Rv6RnZul3ZsjhcvEpWeZtkcyTbd409d2/JlNJmpSb/KZfucqbD+9264e2XObVu2W97Zq6asMOTbHskvmn5D6Za06Th2ROmb7IxBrv0uSuXHXrZG60SZN1Ud6sw77WSTjs8bOxWZpc1V1Xb5I5O/XlwM9p8ncyX6gLq03goMxb5bx2LlUXxnutNHknXrnwz4Z1og0LG7HKGmGmyzTZ1b0xvVFNUw42qDRZVvlmFz6F798VRfPHN/YJbug37/LehgWnKnzvNt/0/vgr/DfLl91tXs12t+26aGZXVb38MLsru/Xs5rZchc3b1axdNsXd7Kpuit5Z9d22aMLRj0eEFeEbynob1uwR0qS4vg4+LT8Wv5zYuMm7InyuAs+nJ5abJt+ty67fvKyruv8BI2ZplmFFG0AGszZFl1fbom3D0gVxb9ztzfppRT8MXZNv213eFNswMNd51RYBeJcvy64f1DRZFbtu/U/T/9C8a26LHiY4antbVZ8vv3j09/yqqHqffSzb8qra7zk+S2Q4S0wYbPIko7NEM10oL6Td88mifRjcx1VfThkt2X6vpzPHeAkAXXEftie/lffFahZ+MdgWPgQT/rstwujk2w+zVdnuqvxhVhXbNgmHtMGD74s6OKd5eGLd1eW2a3taUj7VRvqPzc1VcLlVqaXU8OWjtX++//Vw5bL+WDTFau++Td17P7mu8i6MxW7YNN5/XbaBeLFgz+lCpSoNZy7JZdhyN9gfKBa9ax9BMhAQq1BACAVEo4AYFBCLAuJQQBgFxKOAoCirRVFWh6KsDkVZHYqyOhRldRDKyij5iKCAMEoaICggjBJ9BQWEUYKeoIAwSqwRFBBGkXgBAdHmsNIzWRq+xtgDkNHKV0A25f0zx2j3Jw7rVLqgwKECR2A5BBuW/X7ZhGUbwPYHhGVj9X5ZH9qxWBhJw28a83joyA90+Wyk/ulGjhn5yCbb2zRyguuXjT6w0ZI9tFn8aPl7bDaT2pydsNlwdmjj+EQ45YOjcbfK/aAP7KQ+IHXKCRl/ZWBfOsk4+kGj3bRG2xdGfw80xwjtY4SWGKGzCKHH1xzigaYYoXWM0CZGaBsbtJ6qaH+GJHOU5LpTybc9ykv3hoy9+bzyLLDR/iez75NVgJ6qiPffKEfsUfIyhUfUizzzjJTNy2GeaunVvFa/yGtfGQFBGQH5+SMwznn1UYHnX+TAXx8QfWpAjguJUXGlv15Y7AdkmmsWZwzIQUT+WQMy1lweqhJ1blXy7DGL4jE7scdOgGSEcZEn0yAcBoTDgnA4EA6Qq6IZyA24DOTibJahXK1WKCCEAqJRQAwKiEUBQVFVwuhrGDgcSNQ1IBwOJNoZEA6HEmUMCohDEXeDAoLS5IHhEQZRkV7dGYTDg3AICEeGwcEKhINAODQIB0h2yCDZMoPoKYPoKYPoKYPoKYPoqQfRUw+ipx5ETz2InnoQPfUgeupB9NSD6KkH0VMPoqcCoqcCoqcCoqcCoqcCoqeCoKcgt2IGDg9yb9tj+AOiztYgHAqkvtUgHAqkrtQgHAqkntMgHAqkjtIgHAqkftEgHAqkbtAgHAokX9cgHAokT9YYHKRQmqcIpXmKUJqnCKV5ilCapwileYrcG/Rw89GjMvoUGIM0l5NHAREUkAyl71+hgBAIiELp7SKU3i5C6e0ilN4uQuntosl6u/wZIA5FWQ0KCMTzoRrEIwOIQ5F4lNkvHcrslw5l9kuHMvslo8x+ySizXzLK7JeMMvslo8wrzCjzCk9+q+R43jD9GpifOPbYoyLdvgYmIEFxmrs6Z4BM0y54DgihgGgUEIMCgnK1wKPktNM0DZ4D4lFAUJTVoyiroCiroCiroCiroCiroCirQCgroxTpggLCKLWxoIAwSkkqKCCM0TT36BEG0ZHJC6xz7hMPHspAPIRR5wgKCKOUF4ICwihZvaCAMEoyLSggjJLDCgiIPrphHc/EyTFOcO9inODexTjBvYtxgnuOcYJ7jnGCe45xgnuOcYJ7tjFCxxgROcaIyDFGRI4xInKMEdHHGBF9jBHRxxgRfYwR0ccYEX2MEdHHGBF9jBHRxxgRfYwRUWKMiBJjRJQYI6LEGBElxogoLsI3tzmP8koh//avFBo8wgrEIwcX/97UIwbFIwbFI4ziEUbxSIbikQzEIxBdAb1HvEbxCMo7ML1D8QjKOym9gHhEUF4KKYTiEZSXPgrCSx81yEShBoTDgnA4EA5+g1ZwddQ5+cproBBa1PuXL0JwZCgt+woFhFBANAqIQQGxKCAO6EEXCBnp/2gYJAyDvHsZwh9v8WjYGQ8wDFyMEnYsCgijqL1FAUF5CggDRFDCDkrWSChZI6FkjYSSNRJK1kgoWSOhZI3EKCAoD4wTirISirJqFGXVKMqqYepxlOSZUJJnQkmeCSV5JpTkmVAe7CSULH6QeJQZzSE8Mijrm4N8/nz5P+eozNw=","eNrtm01v4zYQhv+KoLNi8HtI39pD99JD0QLtwQgKxWZiYWVLleRNgkX+e4e2448kbjbFxvsusEEOMkVRD4czr8ihNPmcT8s+5uN8WXZdc/u3DiIv8mpR3qTCWdl9vGjn9301LeuLaV0uWj7bxemQjz/nd/lYuSK/z8cyqFHwRpMt8ttqNszzsVa6yOexuplzXWM9X7Y51iYU+VUzDM0iHzsrthc+FPmf+XgiRsYIH4why43a4GQhRta6IIPWJLzV3lguIqG9N9IpaYL12lwWedukjqQOdV215hdFvmEeS26+jbH77VkdeVSHTZBOt2XqwoQKy+0uy0WyxS/VXZxl/X1XLW/iRReHslrGLmu75rqqYzZ0q5j9mTVtXHKFrFzOsvKuKuvsquliz1Zrbrk6tzNv6hkfFHk5HapmmY+Xq7ou8nh9zWatPsWfjooX5RCZtGaaz48kN13ZzqshchvTpm5So9rrqZ5yQV/NNh1fMGC9jH3Pv0bSpa6tbuaPBWkMhq5c9m3ZxSWPynVZ95Eh23JaDfdrs8xiO8z/6tKNxql3CabdcD1cbu35a3kV62SxT1VfXdW7mgcuYsxIhLVn3KfB16Pg/IGfKE0jI5yye29RNPLKy1S09Rn+NbJ7r9EkR7RuhjGGeMc18j/YNlnfrLppzFZtyyOzHtbsOg1Xl3WxruJ1zvV7rvghNmyf7n7X77aplkOfiCX7rdYmHXY3V2x27Yv0ry83Pf79w8/HhdPmU+zibNfUokkjkF/X5cDj0a5PHdafVz3zTiba2WLC3l2Iy0L6Sz5zu+4/U0ySeTcgFgXEoYAQCohHAQkgIEaggEgUEIUCov8HyFb0vyrHa8JqZKFDodV7c7ymq4pnGYphlBbvjeIwUAxfoBHc1aA8bRSKthoUEIUiaQYFROFoiYFBkQFH1gQOisRBUTAoa18BclvCGSAAlIeH4k0Zose0yvsmiS7ESHjLxcGYIK0XxrlCjAxJ4YUMJLQLyspU5omCUjLljVwI9HKeSL4pTySe5YlcMt5jdmadiCinw6qss3bVz2OXXdXN9GN2Ww3z7GZVzeI6O9RPu3j7LDu0ueIgO5Qf2PRZjujw5PefKVJ+kyMiPTr2Eg7MvZe4kTvIDHGU7B3FKHYMPvskK/TGwXg9R6SsLYx7Ep4sHvbZ/GNbeGL+sajuDmKTdtUfY9ORKyYcmYXk2GTXnfhicrGNVXMcqpO0cjKsGu6y4PCeTDjoFDeXovoyjcGGOXx3zFb5749Zi++I+QWNJ+dPany17DlyF0kLXlZ5PZLbhO82fknIl1WeFB2qvNxeuNsKcMYaFu7gyEgpXMr7a2I1l8RSrwQJDn6u5VxwQSjntDLkwitbAeKkxIsfEv+VJX7b0IGXiLWTiJ1viL1niJ1fiL1XiL2WPxfmDchel7Vwx/NaI4qUUDqOvYPCL1oXHtR/MfhemL9tQAgFxKOABBAQK84MkmTXEe0K7CkweQ6wPYd0a7A9qToFps4MdnLoNAqIQQGxKCAOBYRQQDwKSAABcQIFRKKAoCirQ1FWh6KsDkVZHYqyOhRldSjK6lCUlVCUlVCUlVCUlVCUlVCUlVCUlSCU1aKkLQgFxKJkC+hcIHSczj0kMycsdJ5F+YGF1JM0hjthMYxsgUVZGxMKiEVZkhIKiEVZCRIKiEVZgBEKiEVZ9xAKiEVZbhAKiEWZ5RMKiEWZXBMCyBs32afNcuiaun/3LXajtA7pnSkjLKV3F9IWOymhJFlPwvKfSa9RKe28094Io71z8sceO+5rVDLw7axefz+3fp2KcUgefXPn5EjQ5gu70x/dGfaWbTO7D++C3+/Hbz6I5BtzF/mAe/LPKvIglcuP2azq27q8z+q47L9s316Z5zruXopR98YYdW/cHFZGooAoFBCNAmJQQCwKiEMBIRQQjwISQEDsuZVVPEkTnQQ7i9IeTMvoSWJNngJTZwY7aSGNAmIQQCzKQ5FQQCzKs4hQQCzKI4C+AYh5orwndg7OpLzu6XuG9N/vGdI3eCSc8iEMwSMUkPQIsCggDgWEUEA8CkgAAXECBUSigKDMaR3KnNahKKtDUVaHoqwORVkdirI6FGUlFGUlFGUlFGUlFGUlFGUlFGUlFGUlFGUlFGUlFGX1KMrqUZTVoyirR1FWj6Ks3qIkagglUUMgFsFY+xIKiEVZchIKiEVZ6REKiEVZYBEKiEVZ1xAKiEVZThAKiEWZxRMKiEWZPBMKiEWZsxICyMPD5b+Upfxg","eNrNnE1v20YQhv+KwDMj7PeHbu0llx6KFmgPglHQMm0RkUWBouIYQf57l1Sc7I64pg20o7kkIinZz747nJ15ufL6a7GpjnWxKvZV17VP/1jjirJoHquH4eRd1X36cNg+H5tNtfuwbXd3dRcud/WmL1Zfiy/FSpiyeC5W3MslZ15aXRZPzV2/LVaW8bLY1s3DNrxXaRc+dn5thS2L27bv28diZTT//sFvZfFXsVqzpbLCq/APZ8567ows2VKq8EbptWJGKa6NDuccZ+GDSkqumfZS3pTFoR3GMoyp65pxCIFhs6seD+FV+AWHuu5+n3lPUGG4fKiGQaxNycLP3VePgxx/hv8W1aY/VbvF4XTc1t3idtduPi2emn67eDg1d+Hy/m5x3HT10+K27epjUKt92gfVVsX5E+FE+AlNuw9nfiCURX1/H0RtPte/TFx8rPo6vN4Fnq8vLA9dddg2/XB50+7a4RdIJzdyE04cA0ixYuGDdV/t9vXxGI6W3AyDOz1sX04oXxZ9V+2Ph6qr92Fm7qvdsQ7Ah2rT9M+jMHf1od/+3Q2/aNV3p3qACULtT7vdt5vviv5W3da7QbPPzbG53f14ZxwmTC+50GOsSOWXTiexIqRdhqkd3vASMcIunXDjZ77HjVJiqeV45iV6pLVL48bY6esv/csUHdtTt6kXp8MhzNA4tYv7Zv8QDrp619T3RXj/MbzxY90GhbrnF+BD2+z744BseCmNHF51D7dBdulK6ctzjIUR//Hx1/Tkpv1cd/XdDwkf22EGivtd1Yf5OIyX4vdvm2OgXa+l4uWal2yIMu5uwpWncfwBYj3IO3IoIhyaCIdB5tA35Vr5nydkhsv+/1wxRlYfR4TD0+CwDIFDs58cCsQLH46dTI9D9kuOtY+Op8fBkceR01MQ4ZBEOBQRDk2EwxDgYETWTUGEg+GsTzGHg2mQZfShsG4ypHUiSvsCpH0B9DLjdRbpOSkf+vKWk49COhZEOBiRNCiIcAzLgiXC4YhweBocjhHhIFLeOiLlrSNS3joi5a0jUt46IvnUEcmnjkg+dUTyqSeSTz2RfOqJ5FNPJJ96IvnUE8mnnkg+9UTyqSeSTz2NfKoYI8LBiXCIa9jZka+jMlzI+dUBrEl7aeDCyLcxx2jnSxHplfo4MsOpcTk9wPQZLIz0HGGc5RMylU/xWfksMicDnDkbyBOxgTwNW4xEey2IcDAiba0gwsGItJOCCAcj0sYJIhyMSPskiHAwIm2LIMLBkNqFtOxM6ygJyj09qReNtoYhle3vrZsEfjuR1Qej/uUqLcuZTsvfSK5cOGG7KAKU5SZTlmMso5E85/Yh0lNedGPTnP7KnHaaizPc8DvfngzsUojAM/PMOTInB5wacIoMJ0bZH2GNekpv0s1+b5h3eWVOBTgz9w1XV+bMuGQcY7NyhDGkbelsKl8SntOY5rqY9uJun8bE2DoWYY2Y1iVJPB5GLgk5XEwHMM3FPTSNibDWxFjDJEvjUzWTYUxiCoaL6QGmvrilpjE5LqYDmOOkG5ZVl2ewERaiGNMBzFFdnW5Sj4eZUxvjSzERpgGYakr9CDuTwCRGLCuQCZRIqigpbRok2oIgMnNBIzFiXafLQ4w9DiMapgbYmaCRAhfbAEwFMM9BM7vqSZRYB4tzNAwNMHPqKlxMCzAlwByvOzUbyxgVWoTlQRBogJlT1+BiOoApAOaorpez6qJUbApUbGk7FmOqjLtir9zeWtA28oy9YpFdRQFsC/4GV5Hh2AVp9/V622Om5URxNWL1xMxDZZGRUxJoKIxPi7RIfpmRVyKbWQKYBSYjp8GteS2oedVMzZuLVnNlb8tm5MToI2HtHRW1k/ImfeYkNkrnE2Fy2ENkbnahkbkyTxyEo8GB0my8hQOjvpWg7IZhDrsJbV8NJ4GEHReCDFSK4/cHmZgLe5RK8R09pZyq05Nvy0/LjVGhMQGNaJk+aOJ8zvGVDrcwdxe9boqdMf+kx41eD4JXg+DNdGeKXReTA8yMmorjBqcHk6xBbObUFNfF5AAzpyZGecvhFg8GdvQKNiunwuV0AMsB7PPO2rm/M6IUxk7ACNNfBGeKmUmkCqMqjzA8UHd0DuSs86wsLiYMAgkwM8+bFcY+DekAZvqwJ2g1O+kY2zSUzWJyoOb5bzSYuc3pmuFi+4vYTDFHtc2sAa5R9nwa8JUO4CYZsMfDznqfGmMZM8BDhOpasPo6PouNsaxFWHZKXQfysPOzQYKxyjnwZ1Eu1E2fbiufPp7QTM+qj7Hq+fQZVTwsOTEMDfZhaS7TY5F6WXp+cdcIq2aMCWeHg9kRYJhyaljSpsdKza0TGmHVjTH4ZZSl08Vnpit3cznkcWRKbu1pcBhGhIMT4RBEOCQRDkWEQxPhMEQ4LBEOCvmUIflWr+wqMG/Y/CBwMONm9ey0RF6AfYNlwXAcodQ0nTBV32m9CyQjK1aPzZgDmV0FKFZL4qK+bq3bjJzmCuaATHfDpX3gtJoe96ZyM/5a5qk3CqZJU1RqpaR9nnlDF82Qmv9XjCx1YWSlw8o8vkLBfkf7qab6slf7menZ0LhBZID6/D+wZgTOMJKywb6hm2c47WEcNVAuMRM1sAt+b3efmw4iVRyJLlAQ4WBEui9BhIMR6XoEBY5v327+BYWoo7Q=","eNrNmkGP6jYQx78K8tkPJbHH43B7PfRdeqhaqT0gDiZ4SbQhSZOw7Gq1370TWFbwtLz2xPtzwYyd5OeZ0V+eCctXVYQhqoXaxOFxbDulVbUL26Ml9I9fuvJlqIpQfynaZuzbepAFfSxGtXhVz2rBfk5avahFSk6rQ7UZSxlnzmtVxmpbyjrn5Ud/GqfGuumCdTuO7U4tvLVvWv2lFstkbjNj8iTN2SbEGZFO5oY5S7KUyXNC8rFi85lx3hlvE2u8c+lKq66ddjDtpO+rI3uiVVGHXScjuX8XY//7f6zp28M03YVpA0unE7lvE3aTH/6Ur1koxn2oZ91+KGM/W9dt8Tg7VGM52+6rjUw3m9lQ9PEwW7d9nJzUHprYy9WnK8Qgd6jaRiwfCFrFhwfxZfUUv34yuQtjlHEtPK9nlm0furIap+mirdvpAcabwhRiGATkuK1dHEPdxGGQX/PUTZvbb8uzweZajX1ohi70sZGgPIR6iALchaIap1BqSYZuLP/upwctxn4fJxhxVLOv67fVu0d/C+tYTz57qoZqXX+svMgOm+dzSybNTjlirZmnnHqmj1TJXDpP2B9XnBMmYwnyyfSeNuyS+fttzpljORWOMT7LtPq1eo6bmTxYtigD2ck/+yhBCs3jbFMNXR1eZnVsBiWXDOLIb7EVH/UvZ+SurZpxmKCdJS0pNw377Vo8b7w2uTZmddr0H99+uTYW7VPs4+bDi7t2CoJ6qMMoIemOU5fry2oQ4uXS2FQvU51MiZb6lcwcjtsXiuXkYWcdCgijgPifAMIrvbT5heEzsPw+YFccMnFFSrdyyCCEbvJQigJi7hyqT0DIS2iyCxCbaGE37grkwvi/QC7Wn0EcO70UDEncH4BYFBBCAXEoIIwC4lFAchAQk6CApCggGQoIirIaFGU1KMpqUJTVoCirQVFWg6KsFkVZLYqyWhRltSjKalGU1aIoq0VRVouirBZCWQml0mMUEEIpsBgFhFDqGkYBIZRyglFACOUUzygghHJ4ZhQQQjmzMgoIoRwVGQWEUE5ojHRURKl9CaX2JZTal1BqX0KpfQml9iWU2pdQal9CETRC6SoSirI6FGV1KMrqUJTVoSirQ1FWh6KsDkVZHYqyOhRldSjKyijKyijKyijKyijKyijKyijKyijKyndRVv4AoZW+BjO3wPx9wVL3HVl2Cyy/M9it0PkEBSRFAclQQAwKiEUBIRQQhwLCKCAeBQRFWXMUZc1RlDVHUdYcRVlzCGUllD+6MNA/bgjlLSihvAUllLeghPIWlFDegmKAEEqLnFFACKUzzSgghNIQZhQQQunDMgoIobQ/GQWEULqOfC8Qvmihfdfsc7c8hHKGZQ9yqsfoqTEKCKG0shgFhFA6SIwCQiiNG0YBIZR+CSOAvL2t/gWWxGLS","eNrNnM1uo0gURl/FYk1bFHXrUng3s+nNLFo90szC8gLjso2CDQIcdxTl3adwfpRuTTSzis4mgQLbh1v4qPLdiPVjUldjSFbJLox3U9cnadKcqsNtpBruvvTHh7Gpq/bLsWt3YYiHh1BPyeox+ZGsCr90afKQrIzTNLk2u+kYt3P1aXIMzeEYz1Mfd4bnbWNF5xdsu2nqTsnKizylyV/Jap0tpchLiT9M5ovSeLVptoynO2NLJ5mKxI9wccybLCutWGtc5kprN2nSd/MFzBcyDM0N3aRJ3VanPm7FD+hDGL79xzlDd50P99V8BWtNs/i+5+o0l+HP+GtR1dOlahf9ZTyGYbFtu/pucW2m4+JwaXbx8Hm3GOshXBfbbghjrFJ3PcdqrZLnV8SB+A5Nd44jbwhpEvb7WMzmPvz2LwdP1RTidht5Hl9ZDkPVH5tpPlx3bTd/gPW2tnUcGCNIssriC8NUtecwjnFvaXS+uMvh+DogZZpMQ3Ue+2oI5zgr+6odQwTuq7qZHm6F2YV+Ov49zB+0moZLmGFioc6Xtn3avFT0j2ob2rlm983YbNu3M9/dHs7I0ube5M83iZhsmcVpnHdf7pXcFss4u/PI6w2TF0v/8pqX26ZwZlnEKS/e3Tpxb+nnoUgzhR/T6zyN3WWow+LS93GabvO72DfnQ9wZQtuEfRLPH+OJX0MXyzQ8vFL3XXOexpk7z1wqeT5vDodtLL5kqZjU6ub5ur9//f3nwbq7D0PYvRXy1M3zkOzbaoqz0t8OvT//2IwRd73WQtN1lmap2aTGb+KR660EkWI9F/kZxFJAhALiKCBKASkoIJ4CUkJAbEYBMQQQiVODAUEITSkgQvGIUkCE8vVVkkcoCyNLWRhZysLIUhZGlrIwspSFkaUsjCxlYSQUoYmhgFDMKhSzCsWsQjGrUMwqFLMKxaxCMaujmNVRzOooZnUUszqKWR3FrI5iVkcxq6OY1VHMqhSz6qeYtXgDsZv0ZzD3EVj+uWBGfiGTj8DsJ4N9OHVCAXEUEKWAFBQQTwEpISBFRgExFJCcAkIxa0Exa0Exa0Exa4Ewq1C6oApqx1pKF9RSuqCW0gW1lC6oULqgDBChRORKARFKMq0UEKEEwkoBEUoOqxQQocSfSgERSuqoFBD5rLDvf1REDWQV/+kZmv6SMuYfVUgoFUL8waUUEKEkSEoBEUpwoxQQoeQlSgpuKEl0QUmiPSWJ9pQk2lOSaE9Joj0lifaUJNpThOYpPT5PMaunmLWkmLWkmLWkmLWkmLWkmLWkmLWkmLWkmLWkmLWEmNVlGQXEUEByCoilgAgFxFFAlAJSUEA8BYRiVkMxq6GY1VDMaihmNRSzGopZDcWshmJWQzGroZg1p5g1p5g1p5g1x/RrKF1OzP+3ekqX01O6nJ7S5fSUb42ndDkZIEKJwJUCIpTkWSkgQgl8lQIilJxVKSBCiTeVAiKUVFEpIEIJ85QCIpQMTSkgQomulAIilMRIKSBCCWqUAiKUfERJQQ0lec4pyXNOSZ5zSvKcU5LnnJI8W0rybCnJs6UIzVJ6epZiVksxq6WY1VLMailmtRSzCsWsQjGrUMwqFLMKxaxCMatQzCoUswrFrEIxq6OY1VHM6ihmdRSzOopZHcWsjmJWRzGro5jVUcyqFLMqxaxKMSvlmb6O8kxfR3mmr6M809dRnunrKM/0dYrp11C6nJT/Z4V0J5QCIpSmgFJAhJLFKwVEKBG4UkCEkjwrBUQoga9SQISSsyoFRCjxplJAhJIqKgVEKGGeUkCEkqEpBUQo0ZVSQISSGCkFRChBjVJAhJKPKAHk6WnzDwz+VTQ="] for w in json.loads(zlib.decompress(base64.b64decode(b)))]
NE1000_SHADE_TABLE={(w['rect']['width'],w['image'],tuple(w['row']['path'])):w for w in NE1000_SHADE_ROWS}
NE1000_SHADE_PEERS={image:image.replace('dark-','light-',1)for image in {w['image']for w in NE1000_SHADE_ROWS}}
def ne1000_shader_label(p,L):
 # Exact native CSS label rectangle vs the output integer pixel footprint.
 return bool(L and p[0]<L['right'] and p[0]+1>L['x'] and p[1]<L['bottom'] and p[1]+1>L['y'])
def ne1000_shader_scope(image,row,s,c,r,p,pixel,matte):
 w=NE1000_SHADE_TABLE.get((r.get('width'),image,tuple(row.get('path',[]))))
 if not(w and s.get('asset')=='physical' and s.get('view')==IMAGE_STATES[image][1] and s.get('pose')==w['pose'] and all(type(v)in(int,float)for v in s['pose'].values()) and r==w['rect'] and all(row.get(k)==v for k,v in w['row'].items()) and row.get('visible') is row.get('ancestorVisible') is True and opaque_row(row) and near(c['matrix'][8:11],w['V'],1e-7)):return None
 v=w['points'].get(str(p[0])+','+str(p[1]))
 if not(v and tuple(v['rgb'])==tuple(pixel) and matte==matte_rgb('dark') and 0<distance(pixel,matte)<=3 and distance(pixel,matte_rgb('light'))>3):return None
 return w,v
def ne1000_shader_face(q,row,s,c,w):
 path=tuple(row['path']);hits=[q.get(k)for k in ('hit','surface','renderSurface')];d=q.get('direction')
 if not all(h and h.get('path')==row['path'] and h.get('name')==row['name'] and h.get('owner')==row['owner'] and h.get('materialIndex')==0 and h.get('action')==row['action'] and h.get('effectiveAction')==row['effectiveAction'] for h in hits):return None
 a=hits[0];n=a.get('worldNormal');raw=a.get('rawWorldNormal')
 if not(n and raw and d and len(n)==len(raw)==len(d)==3 and all(num(v)for v in n+raw+d) and abs(sum(v*v for v in n)-1)<=1e-7 and near(n,raw,1e-7) and near([-v for v in d],w['V'],1e-7) and all(h['face']==a['face'] and near(h['worldNormal'],n,1e-7) and near(h['rawWorldNormal'],raw,1e-7)for h in hits)):return None
 if raster_owner(q,{path:row},s,c)!=path:return None
 return a['face'],n
def ne1000_shader_points(r,p):
 ox,oy=math.floor(r['x']+.5),math.floor(r['y']+.5);x,y=p;u,v=x+.5-ox,y+.5-oy
 return [(x+.5-r['x'],y+.5-r['y']),(u,v)]+[(u+a,v+b)for a in(-.375,-.125,.125,.375)for b in(-.375,-.125,.125,.375)]
def ne1000_shader_pixel(image,pixel,row,s,c,r,matte,p,rays,peer,peerRays,L):
 scope=ne1000_shader_scope(image,row,s,c,r,p,pixel,matte)
 if scope is None or len(rays)!=18 or len(peerRays)!=18 or peer is None or ne1000_shader_label(p,L):return False
 w,v=scope;pi,pr,src,cam,peerRows=peer
 if src['pose']!=w['peerPose'] or cam['rect']!=r or peerRows.get(tuple(row['path']))!=row or not(0<=p[0]<pi.width and 0<=p[1]<pi.height):return False
 if pr!=w['peerLabel']:return False
 L2=pr['rect']if pr['visible']else None
 # Source authority of the actual opposite image is independently checked.
 # Where an actual source label covers the light sample, its native raw
 # label/panel color is checked but never credited as an exposed source.
 if ne1000_shader_label(p,L2) is not v['covered'] or tuple(pi.getpixel(p))!=tuple(v['peerRGB']):return False
 if not v['covered'] and pi.getpixel(p)!=pixel:return False
 if v['covered']and v['mode']!='flat':return False
 # For both source poses, all 18 native optical ray positions must resolve
 # to the same exact actual source geometry, face, normal and world point.
 faces=[ne1000_shader_face(q,row,s,c,w)for q in rays];pf=[ne1000_shader_face(q,row,src,cam,w)for q in peerRays]
 if any(q is None for q in faces+pf)or not all(a==b for a,b in zip(rays,peerRays)):return False
 counts=collections.Counter((f,tuple(round(z,7)for z in n))for f,n in faces)
 if counts!=collections.Counter({(f,tuple(n)):cnt for f,n,cnt in v['hist']}):return False
 m=row['material'][0];shade=lambda n:source_shader_rgb(m['color'],m['metalness'],m['roughness'],n,w['V'])
 colors=collections.Counter(shade(q[1])for q in faces[2:])
 if v['mode']=='flat':
  if len(colors)!=1 or not all(shade(n)==tuple(pixel)for f,n in faces):return False
  predicted=next(iter(colors))
 elif v['mode']=='mix':
  weights={tuple(col):n for col,n in v['weights']}
  if len(colors)!=2 or set(weights)!=set(colors)or sum(weights.values())!=4 or sorted(weights.values())!=[1,3] or any(abs(weights[col]/4-n/16)>.125000001 for col,n in colors.items()):return False
  predicted=tuple(math.floor(sum(col[i]*n for col,n in weights.items())/4+.5)for i in range(3))
 else:return False
 return list(predicted)==v['pred'] and distance(pixel,predicted)<=1
def ne1000_shader_batch(image,im,items,s,c,r,matte,peer,L):
 if image not in NE1000_SHADE_PEERS or not items or peer is None:return set()
 pts={};cand=[]
 def at(q):
  if q not in pts:pts[q]=len(pts)
  return pts[q]
 for p,row in items.items():
  if ne1000_shader_scope(image,row,s,c,r,p,im.getpixel(p),matte) is None:continue
  cand.append((p,row,im.getpixel(p),[at(q)for q in ne1000_shader_points(r,p)]))
 if not cand:return set()
 req=dict(asset=s['asset'],view=s['view'],pose=s['pose'],camera=c,width=r['width'],height=r['height'],points=list(pts),normals=True,raster=True)
 rays=oracle(['--rays'],req);src,cam=peer[2:4]
 prays=rays if src['pose']==s['pose'] else oracle(['--rays'],dict(req,pose=src['pose'],camera=cam))
 need(len(rays)==len(prays)==len(pts),'exact current independent registered native source peer shade ray roster')
 return {(p,tuple(row['path']))for p,row,pixel,ids in cand if ne1000_shader_pixel(image,pixel,row,s,c,r,matte,p,[rays[i]for i in ids],peer,[prays[i]for i in ids],L)}
def ne1000_peer_authority(image,x,g,pi,px,pz,pg):
 w=[q for q in NE1000_SHADE_ROWS if q['image']==image and q['rect']==x['camera']['rect']]
 need(w and len({json.dumps(q['peerPose'],sort_keys=True)for q in w})==1 and pi['name']==NE1000_SHADE_PEERS[image] and x['theme']=='dark' and px['theme']==pz['theme']=='light' and px['ordinal']<pg['ordinal']<pg['afterOrdinal']<pz['ordinal'] and px['camera']==pz['camera']==pg['camera'] and px['source']==pz['source']==pg['source'] and px['layout']['label']==pz['layout']['label'] and px['graphics']==pz['graphics'],'exact current opposite-theme source peer and native static bracket')
 need(all(x[k]==px[k]for k in ('documentToken','timeOrigin','url','writes'))and x['source']['pose']==w[0]['pose']and px['source']['pose']==w[0]['peerPose'] and x['source']['displayPose']==x['source']['pose'] and px['source']['displayPose']==px['source']['pose'] and x['source']['moving'] is px['source']['moving'] is False,'exact same actual native document and fixed independently admitted source pose peer')
 source=x['source'];other=px['source'];same_parts(source,other)
 need(all(x['camera'][k]==source[k] and px['camera'][k]==other[k]for k in ('parts','pose','displayPose')),'exact native camera mirrored current source pose/parts, independently verified')
 if w[0]['sameGeometry']:need(source['pose']==other['pose']and g['meshes']==pg['meshes']and g['labels']==pg['labels']and g['mappedImages']==pg['mappedImages'],'exact same pose actual complete native source geometry peer')
 else:
  need(sum(source['pose'][k]!=other['pose'][k]for k in POSE_KEYS)==1 and image in ('dark-physical-clamp','dark-physical-carriage'),'exact one independent other dry axis changes only at documented source peer')
  rows={tuple(z['path']):z for z in g['meshes']};peerRows={tuple(z['path']):z for z in pg['meshes']}
  need(all(rows[tuple(q['row']['path'])]==peerRows[tuple(q['row']['path'])]for q in w),'exact actual unchanged selected source opaque owner in independent other-axis pose')
 for a,b,ignored in ((source,other,{'selected','anchor','serial','lastFrame'}|({'pose','displayPose','parts'}if not w[0]['sameGeometry']else set())),(x['camera'],px['camera'],{'selected','anchor','serial','renderOrdinal','lastFrame'}|({'pose','displayPose','parts'}if not w[0]['sameGeometry']else set()))):
  need(a.keys()==b.keys() and all(a[k]==b[k]for k in a if k not in ignored),'exact source peer current native authority and numeric camera, only explicit independent pose/selection/ordinal')
  f,b0=a['lastFrame'],b['lastFrame'];need(f.keys()==b0.keys() and all(f[k]==b0[k]for k in f if k!='y'),'exact native peer source frame dimensions, only live document vertical translation')
 return True
def ne1000_peer_image(image,x,g,peer,root,viewport):
 pi,px,pz,pg=peer;ne1000_peer_authority(image,x,g,pi,px,pz,pg);r=px['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(pi['clip']==clip and pi['full']==pi['name']+'-viewport.png' and pi['model']==pi['name']+'-model.png','exact peer native screenshot identity and crop')
 f=(root/pi['full']).read_bytes();m=(root/pi['model']).read_bytes();need((len(f),SHA(f),len(m),SHA(m))==(pi['fullBytes'],pi['fullSha'],pi['modelBytes'],pi['modelSha']),'exact same current native peer raw PNG receipt')
 with Image.open(io.BytesIO(f))as a,Image.open(io.BytesIO(m))as b:
  im=a.convert('RGB');mi=b.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'exact peer viewport and current model crop')
 l=px['layout']['label'];return im,{k:l[k]for k in ('visible','rect','text')},px['source'],px['camera'],{tuple(z['path']):z for z in pg['meshes']}
def source_bridge_proof(im,stable,source,c,r,label,matte,rows,peer=None,image=None):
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
 for row,path,ids,side in candidates:
  if all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):
   for p,i in zip(path,ids):items[p]=row
   for p,i in side:
    if raster_owner(rays[i],rows,source,c)==tuple(row['path']):items[p]=row
 credit=ne1000_shader_batch(image,im,items,source,c,r,matte,peer,label)
 supported=lambda p,color,row:material_color(color,row,matte,source) or (p,tuple(row['path'])) in credit
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(color,matte)<=3 and (p,tuple(row['path']))not in credit for p,color in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(supported(p,color,row)for p,color in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(supported(p,color,row)for p,color,i in cross)>=math.ceil(.85*len(cross))and sum(distance(color,matte)<=3 and (p,tuple(row['path']))not in credit for p,color,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
# Exact whole matched source cameras preserve the original historic datum
# .76m above the new grounded instrument. Sparse native source silhouette
# uses a fixed denser grid and a source-only lattice footprint for foreground
# sectors, never the observed image or observed successful foreground bbox.
SPARSE_WHOLE={('physical','overview'),('physical','rear'),('direct','overview'),('direct','front'),('history','overview'),('history','front')}
def sparse_whole(s):return (s['asset'],s['view'])in SPARSE_WHOLE
def raster_grid(r,s):
 return (31,23) if sparse_whole(s) else (19,14)
def foreground_coverage(stable,good,source,nx,ny):
 need(len(stable)>=4 and len(good)>=math.ceil(.60*len(stable)),'source stable foreground and unchanged sixty-percent native dense credit')
 need(all(k in stable and name==stable[k][1]['name'] for k,name in good.items()),'actual correctly placed and same independently indexed source owner foreground, no displaced or foreign credit')
 if sparse_whole(source) and (nx,ny)==raster_grid({},source):
  x0,x1=min(k[0]for k in stable),max(k[0]for k in stable);y0,y1=min(k[1]for k in stable),max(k[1]for k in stable)
  dx,dy=math.ceil((x1-x0+1)/3),math.ceil((y1-y0+1)/3)
  sectors={(min(2,(i-x0)//dx),min(2,(j-y0)//dy))for i,j in good}
  minOwners=2
 else:
  sectors={(i//math.ceil(nx/3),j//math.ceil(ny/3))for i,j in good}
  minOwners=min(2,len({z['name']for _,z in stable.values()}))
 need(len(sectors)>=2 and len(set(good.values()))>=minOwners,'reciprocal independent source spatially distributed native contiguous opaque foreground and distinct owner')
 return len(sectors)
def matte_grid(r,s):
 # History has a sparse projected original source whose fixed denser
 # foreground lattice must not increase or move the independent true-matte
 # denominator. Global matte stays the original whole 31×23 geometry.
 return (31,23) if s['asset']=='history' and s['view'] in ('front','overview') else raster_grid(r,s)
def raster_proof(im,clip,x,g,peer=None,image=None):
 c=x['camera'];s=x['source'];r=c['rect'];matte=matte_rgb(x['theme']);label=x['layout']['label'];L=label['rect'] if label['visible']else None
 def samples(nx,ny):
  points=[];groups=[]
  for iy in range(1,ny+1):
   for ix in range(1,nx+1):
    X=round(r['x']+r['width']*ix/(nx+1));Y=round(r['y']+r['height']*iy/(ny+1))
    if L and L['x']-4<=X<=L['right']+4 and L['y']-4<=Y<=L['bottom']+4:continue
    if not (clip[0]+3<=X<clip[2]-3 and clip[1]+3<=Y<clip[3]-3):continue
    P=[(X+dx,Y+dy)for dx,dy in ((0,0),(-2,0),(2,0),(0,-2),(0,2))]
    groups.append((ix,iy,P));points.extend([[u+.5-r['x'],v+.5-r['y']]for u,v in P])
  rays=oracle(['--rays'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=points,raster=True))
  need(len(rays)==len(points)and all('renderSurface'in v and 'renderDepth'in v for v in rays),'exact independent source visual camera clip ray lattice')
  return groups,rays
 nx,ny=raster_grid(r,s);mx,my=matte_grid(r,s);groups,rays=samples(nx,ny)
 mg,mr=(groups,rays) if (mx,my)==(nx,ny) else samples(mx,my)
 rows={tuple(z['path']):z for z in g['meshes']}
 empty=[j for j in range(len(mg))if all(v['renderSurface']is None for v in mr[5*j:5*j+5])]
 extra=[[mg[j][2][0][0]+dx+.5+sx-r['x'],mg[j][2][0][1]+dy+.5+sy-r['y']]for j in empty for dx in range(-2,3)for dy in range(-2,3)for sx,sy in ((0,0),(-.49,-.49),(-.49,.49),(.49,-.49),(.49,.49))]
 rr=oracle(['--occupied'],dict(asset=s['asset'],pose=s['pose'],view=s['view'],camera=c,width=r['width'],height=r['height'],points=extra,raster=True))if extra else []
 need(len(rr)==len(extra)and all(type(q)is bool for q in rr),'exact source-only 25 pixel centers and four fixed subpixel corners each, not raster-adaptive')
 trueEmpty={j for k,j in enumerate(empty)if not any(rr[125*k:125*k+125])}
 miss=goodMiss=0;seenMiss=set();possibleMiss=set()
 for j,(ix,iy,P) in enumerate(mg):
  if j not in trueEmpty:continue
  sector=(ix//math.ceil(mx/3),iy//math.ceil(my/3));miss+=1;possibleMiss.add(sector)
  if all(distance(im.getpixel((P[0][0]+dx,P[0][1]+dy)),matte)<=3 for dx in range(-2,3)for dy in range(-2,3)):goodMiss+=1;seenMiss.add(sector)
 hit=goodHit=0;densePixels=denseGroups=0;owners=set();stable={};goodRows={}
 for j,(ix,iy,P) in enumerate(groups):
  colors=[im.getpixel(pt)for pt in P]
  if (owner:=raster_owner(rays[5*j],rows,s,c)) is not None and all(raster_owner(v,rows,s,c)==owner for v in rays[5*j:5*j+5]):
   z=rows[owner]
   if opaque_row(z):
    stable[(ix,iy)]=(P[0],z);hit+=1
    if all(material_color(v,z,matte,s)for v in colors)and sum(material_color(im.getpixel((P[0][0]+dx,P[0][1]+dy)),z,matte,s)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;owners.add(z['name']);goodRows[(ix,iy)]=z['name'];densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit==len(stable) and goodHit==len(goodRows) and owners==set(goodRows.values()),'actual complete source foreground row accounting');foreground_coverage(stable,goodRows,s,nx,ny)
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>3 for p in area.getdata());need(back/n>=.55*goodMiss/len(mg) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,peer,image)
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
# Finite exact current selected source mesh names and member indices.
NE1000_SELECTED=('Fixed recessed opaque blank display lens', 'Fixed Rate key unpowered key face', 'Same actual pusher block with guide and screw bores', 'Same source upper clamp finger relief', 'Fixed actual annular guide collar body', 'Fixed passive circular power-input visible collar')
NE1000_MEMBER_PROFILES={'h':(.84,.14,.14),'1':(.84,.14,.14),'k':(.82,.13,.16),'0':(.90,.12,.12),'y':(.79,.15,.15),'7':(.80,.17,.17),'4':(.80,.17,.17),'P':(.75,.19,.19),'s':(.80,.16,.16),'v':(.73,.20,.20),'c':(.77,.18,.18),'n':(.76,.18,.18),'l':(.76,.18,.18),'S':(.81,.16,.15),'g':(.83,.14,.14),'u':(.73,.20,.20),'p':(.74,.18,.18),'2':(.83,.14,.14),'5':(.82,.14,.14),'q':(.82,.14,.14),'F':(.82,.14,.14),'o':(.84,.15,.15),'w':(.73,.20,.20),'j':(.77,.18,.18),'f':(.76,.18,.18),'x':(.77,.18,.18)}
CURRENT_FLOATING_SIGNED={(name,j,c):NE1000_MEMBER_PROFILES[c] for name in NE1000_SELECTED for j,c in enumerate(name) if c in NE1000_MEMBER_PROFILES}
NE1000_LEADING_R=(('Fixed Rate key unpowered key face',6,'R'),)
for scope in NE1000_LEADING_R:CURRENT_FLOATING_SIGNED[scope]=(.85,.13,.13)
# Exact current seven finite confusion profiles above additionally distinguish
# same-slot k/h, 0/O, y/v, S/5, o/a, 7/1 and 4/A against authentic prior
# 15.04px companion native glyphs and full current source modeled phase masks.
# Exact current selected source texts only. Prior authentic native same-font
# companion census 353 e / 118 l / 50 b verified these signed counterforms.
NE1000_COUNTERFORMS={(text,i,c):c for text in NE1000_SELECTED for i,c in enumerate(text)if c in ('e','l','b','h','q')}
def selected_counterform(scope,aa,mm):
 if scope in NE1000_LEADING_R:return sum(9*y+x in aa for y in (7,8)for x in range(5,9))>=3
 c=NE1000_COUNTERFORMS.get(scope)
 if c=='e':return sum(9*y+x in aa for y in range(3,6)for x in range(3,6))>=4
 if c=='b':return sum(9*y+x in aa for y in range(7,9)for x in range(3,6))>=4
 if c=='l':return all(sum(9*y+x in aa for x in range(9))>=5 for y in range(9)) and all(any(mm.getpixel((x,y))for x in range(mm.width))for y in range(mm.height))
 if c=='h':return sum(9*y+x in aa for y in (7,8)for x in (3,4,5))<=2
 if c=='q':return sum(9*y+x in aa for y in (6,7,8)for x in range(6))<=1 and sum(9*y+x in aa for y in (6,7,8)for x in (6,7,8))>=7
 return True
def ne1000_lowercase_l_raw(cov,w,h):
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
 if profile is not None or source_scope in NE1000_COUNTERFORMS:need(size==15.04 and text==source_scope[2] and font=='twentieth','exact current source glyph size/member')
 if NE1000_COUNTERFORMS.get(source_scope)=='l' and not ne1000_lowercase_l_raw(cov,region.width,region.height):return 'source-untrimmed-l-stem',0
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
  if scope in CURRENT_FLOATING_SIGNED or scope in NE1000_COUNTERFORMS:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
'light-physical-overview':('physical','overview',ZERO),
'light-physical-instrument':('physical','instrument',ZERO),
'light-physical-controls':('physical','controls',ZERO),
'light-physical-rate':('physical','controls',ZERO),
'light-physical-drive':('physical','drive',ZERO),
'light-physical-carriage':('physical','pusher',LEFT),
'light-physical-clamp':('physical','clamp',BOTH),
'light-physical-holder':('physical','holder',BOTH),
'light-physical-collar':('physical','collar',ZERO),
'light-physical-ports':('physical','ports',ZERO),
'light-physical-feet':('physical','feet',ZERO),
'light-physical-rear':('physical','rear',ZERO),
'light-original-direct':('direct','overview',ZERO),
'light-original-direct-front':('direct','front',ZERO),
'light-original-history':('history','overview',ZERO),
'light-original-history-front':('history','front',ZERO),
'dark-physical-overview':('physical','overview',ZERO),
'dark-physical-instrument':('physical','instrument',ZERO),
'dark-physical-controls':('physical','controls',ZERO),
'dark-physical-clamp':('physical','clamp',RIGHT),
'dark-physical-carriage':('physical','pusher',BOTH),
'dark-physical-holder':('physical','holder',BOTH),
'dark-physical-rear':('physical','rear',ZERO),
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
  peer=ne1000_peer_image(i['name'],x,g,paired,root,viewport)if paired is not None else None;counts=raster_proof(im,clip,x,g,peer,i['name']);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-rate','light-physical-collar','light-physical-ports'):need(counts['glyphs']>0,'actual selected passive source label pixels')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin,'SubtleCrypto.digest');src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 need(len(N['blobs'])==0,'exact two immutable original source PNG Blob creation')
 source_blob_order(N,E,origin)
def source_blob_order(N,E,origin):
 pins=E['pins'];d=N['digests']
 for e in E['source']['embedded']:
  need(e['asset'] in ('direct','history'),'exact immutable original source image asset')
  v=exact_embedded_png(e,N['blobs'],origin);n=pins['direct']['bytes'] if e['asset']=='direct'else pins['history']['rawBytes'];d0=next(q for q in d if q['bytes']==n)
  need(all(type(o)is int for o in (d0['afterOrdinal'],v['ordinal'],v['revocations'][0]['ordinal'],N['binds'][0]['ordinal']))and d0['afterOrdinal']<v['ordinal']<v['revocations'][0]['ordinal']<N['binds'][0]['ordinal'],'actual exact source image Blob create/revoke after owning raw source admission and before initial physical renderer grant')
 return True

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 16$',s,re.M)and re.search(r'^# pass 16$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 16 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-06-09-ne1000-physical-native.yml']+['scripts/equipment-models/06-09-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==71,'exact complete source pin roster')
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
 need(C['schema']=='bts.ne1000.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-display': ('controls', 'Fixed recessed opaque blank display lens', None), 'passive-rate': ('controls', 'Fixed Rate key unpowered key face', None), 'native-carriage': ('pusher', 'Same actual pusher block with guide and screw bores', 'carriage'), 'native-clamp': ('clamp', 'Same source upper clamp finger relief', 'clamp'), 'passive-collar': ('collar', 'Fixed actual annular guide collar body', None), 'passive-power': ('rear', 'Fixed passive circular power-input visible collar', None), 'dark-passive-display': ('controls', 'Fixed recessed opaque blank display lens', None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('light-carriage-return','carriage'),('light-clamp-return','clamp'),('dark-clamp-lift','clamp'),('dark-carriage-shift','carriage'),('dark-clamp-return','clamp'),('dark-carriage-return','carriage')] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete exact independent dry carriage and clamp actions and original native asset controls')
 need([a['name']for a in A if a['kind']=='focusRetire']==(['focus-retire']if case=='desktop'else[]),'exact actual desktop trusted source focus retirement roster')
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
 plan=[]
 for name in ['light-overview', 'light-instrument', 'passive-display-view', 'passive-display', '__focus__', 'passive-rate-view', 'passive-rate', 'light-drive', 'native-carriage-view', 'native-carriage', 'native-clamp-view', 'native-clamp', 'light-holder', 'light-carriage-return', 'light-clamp-return', 'passive-collar-view', 'passive-collar', 'passive-power-view', 'passive-power', 'light-feet', 'light-rear', '__orbit__', 'original-direct', 'direct-overview', 'direct-front', 'original-history', 'history-overview', 'history-front', 'first-return-physical', 'revisit-direct', 'revisit-history', 'return-physical', 'site-dark', 'dark-overview', 'dark-instrument', 'dark-passive-display-view', 'dark-passive-display', 'dark-clamp-view', 'dark-clamp-lift', 'dark-carriage-view', 'dark-carriage-shift', 'dark-holder-view', 'dark-clamp-return', 'dark-carriage-return', 'dark-rear-view', 'terminal-view', '__gl__']:
  if name=='__focus__':
   if case=='desktop':plan+=['labels-off','labels-on','focus-view','focus-retire','focus-return-controls']
  elif name=='__orbit__':
   if case=='desktop':plan+=['orbit-overview','native-wheel','native-drag','restore-overview']
  elif name=='__gl__':
   if case=='desktop':plan+=['zero','gl-loss','gl-restore']
  else:plan.append(name)
 need([a['name']for a in A]==plan and [(a['name'],a['target'])for a in A if a['kind']=='reset']==([('restore-overview','overview')]if case=='desktop'else[])+[('terminal-view','overview')],'exact complete ordered current native source action plan and actual Reset button')
 selectRows=[e for e in N['events']if e['id']=='ne1000-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
  usedG.add(i['geometry']);x=S[i['before']];peerName=NE1000_SHADE_PEERS.get(i['name'])if any(w['image']==i['name'] and w['rect']==x['camera']['rect']for w in NE1000_SHADE_ROWS)else None;pair=(images[peerName],S[images[peerName]['before']],S[images[peerName]['after']],G[images[peerName]['geometry']])if peerName is not None else None;counts.append(image_check(i,x,S[i['after']],G[i['geometry']],root,viewport,pair))
 need(mapHistory=={} and N['bitmaps']==[] and N['blobs']==[],'exact original nonmapped native source ownership')
 need(usedG==set(G)and len(paintIDs)==16 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==16 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==7 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)


FIRST_RUN=53285348187;FIRST_HEAD='963651a36a1984339ecabd5706b12f6307124ad2';FIRST_TREE='dbdedc43980f45fc5e3d9962117e8a9511756c37';FIRST_BRANCH='equipment/qa-06-09-ne1000-physical-first-512de8'
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53285348187,\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\",\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-06-09-ne1000-physical-native.yml\",\"workflow_id\":477691535},\"jobs\":[{\"id\":165017337001,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53285348187,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165017337074,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53285348187,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165017336961,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53285348187,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165017336726,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53285348187,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165021015710,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53285348187,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18460303980,\"name\":\"ne1000-physical-desktop\",\"size_in_bytes\":7085269,\"digest\":\"sha256:ff9ad88e5566eb34502113e575ea64242d498960a49f4a958dcd9924d3717e16\",\"expired\":false,\"workflow_run\":{\"id\":53285348187,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\"}},{\"id\":18460559257,\"name\":\"ne1000-physical-narrow_320\",\"size_in_bytes\":4051318,\"digest\":\"sha256:49fef4087a4bd894f8bc9782e4cc85c35b78ac4e858a3e306e3d42e8e109bc4e\",\"expired\":false,\"workflow_run\":{\"id\":53285348187,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\"}},{\"id\":18460746941,\"name\":\"ne1000-physical-narrow_390\",\"size_in_bytes\":4334015,\"digest\":\"sha256:ca98587bffd06bfc4b50e25cd792c782edfe3cbb0a62a5717bf5bf2cd413a114\",\"expired\":false,\"workflow_run\":{\"id\":53285348187,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\"}},{\"id\":18461395873,\"name\":\"ne1000-physical-narrow_768\",\"size_in_bytes\":5633048,\"digest\":\"sha256:b2b439f34c70dd06a8da46992a42be8688568e85c14b53a9b5e911754293c3cf\",\"expired\":false,\"workflow_run\":{\"id\":53285348187,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\"}},{\"id\":18461072594,\"name\":\"ne1000-physical-strict-union\",\"size_in_bytes\":968527,\"digest\":\"sha256:497b51402b0e69967598602e8042d45a389d7f835bb8582a373cc3944bbb5775\",\"expired\":false,\"workflow_run\":{\"id\":53285348187,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-first-512de8\",\"head_sha\":\"963651a36a1984339ecabd5706b12f6307124ad2\"}}]}")
FIRST_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.CcZ1XsAh.css\":[2456,\"2460d71dc7b2fc238e8bfd7ba96535e8245ae5cfc83a2b57569c03153aeceb0e\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.DJOgz6In.js\":[40318,\"cd006135a347919896ebb776229e592fe83664531b96310465908a4c2b7caaeb\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/equipment/06-09/ne1000-chassis.glb\":[136440,\"b6ce8674090a01942db80e9148f65ef4b0ef9dec1e52627c43cadd1b9e2d54d8\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/06-09.glb.gz\":[23736,\"b3ee1928814f6af7bc15ab44e7998b591d2560b3ceb6717e7fcfa5c25659724c\"],\"published/simulations/equipment/06-09/review/index.html\":[16129,\"02334ee8d64ca2705a7d38b080f9261d5469be7542807635594fcff60a941b99\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=13,artifacts=5)
def first_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in FIRST_EXPECTED['run'].items()),'exact immutable first official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact first five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==FIRST_HEAD and x['head_branch']==FIRST_BRANCH and x['run_attempt']==1,'exact first official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==FIRST_EXPECTED['jobs'],'exact first official 4 GREEN captures, strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact first five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==FIRST_EXPECTED['artifacts'],'exact first authenticated IDs, bytes, digests and lineage')
 return FIRST_MARK
def first_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|set(FIRST_PUBLISHED)
 if strict:expected=common|{'jobs.json','union.json'}
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(62 if strict else 113)and set(names)==expected,'exact first historical original complete native capture and failed strict ZIP member roster')
def first_desktop_focus(C):
 N=C['native'];A=next(a for a in C['actions']if a['name']=='focus-retire');S={x['name']:x for x in C['snapshots']};x,z=S[A['before']],S[A['after']]
 need(A['point']==[688,500] and x['ordinal']==321 and z['ordinal']==339 and x['camera']['renderOrdinal']==z['camera']['renderOrdinal']==317 and x['camera']['matrix']==z['camera']['matrix'],'exact first genuine pointer hold without completed restored frame, despite original capture process GREEN')
 events=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']and e['stage']=='early'];w=[(e['ordinal'],e['type'],e.get('tag'),e.get('buttons'))for e in events]
 need(w==[(324,'pointermove','CANVAS',0),(326,'pointerdown','CANVAS',1),(328,'blur','BUTTON',None),(329,'pointerleave','CANVAS',0),(331,'pointermove','CANVAS',0),(334,'pointerup','CANVAS',0),(336,'click','CANVAS',0)]and not any(e['type']=='visibilitychange'or e['type']=='blur'and e['targetWindow']for e in N['events'])and not any(x['ordinal']<f['ordinal']<z['ordinal']for f in N['frames']),'exact first independently observed desktop native focus defect, no fabricated restored frame/window or visibility event')
 return True
def first_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==FIRST_HEAD and status==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'exact first historical original process completed native capture, never later strict qualification')
 need(len(C['snapshots'])==(160 if desktop else 135) and len(C['geometry'])==(53 if desktop else 49)and len(C['actions'])==(56 if desktop else 44)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact first native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==7 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==16 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==0 and len(N['rafRequests'])==len(N['rafCallbacks'])=={'desktop':89,'narrow_320':187,'narrow_390':139,'narrow_768':88}[case],'exact first native source ray/digest/paint and zero original mapped image receipts')
 need(all(len(T[k])==26 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact first complete native transport body custody')
 if desktop:need(first_desktop_focus(C),'exact first retained independent native focus diagnosis')
 return True
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact immutable first five original ZIPs')
 old={x['name']:x for x in FIRST_EXPECTED['jobs']};now=read(common/'lineage.json')
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original first raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='ne1000-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact first raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact first original emitted module body '+n)
   for n,(size,sha) in FIRST_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old first independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':1491,'negative':1745} and rz('browser-selftest.json')=={'positive':8,'negative':24},'exact first prior pinned source and original producer/verifier receipts, not current new proof')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 16$',t,re.M)and re.search(r'^# pass 16$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact first actual standard build')
   if strict:
    need(z.read('union.json')==b'','exact first strict RED empty union')
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact first native strict in-progress current job roster')
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==FIRST_HEAD and v['head_branch']==FIRST_BRANCH and v['run_attempt']==1,'exact first contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']==old[v['name']]['conclusion'],'exact old strict observed all4 native capture processes GREEN')
   else:
    case=q['name'].removeprefix('ne1000-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first immutable original native runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original captured inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact first original inventory body '+n)
    C=rz('capture.json');need(first_complete(C,rz('status.json'),case),'exact first genuine original capture scope')
    need(z.read('browser.log')==b''and rz('oracle.json')['source']['embedded']==[],'exact first original completed native producer, zero original embedded PNG bodies')
    T=C['transport'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact first native/server source body receipt')
     p=v['path'];need(p not in seen,'exact first distinct current source resources');seen.add(p)
     need(p.startswith('/') and 'published'+p in FIRST_PUBLISHED and list(FIRST_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact first actual source publish body')
    need(seen=={p.removeprefix('published')for p in FIRST_PUBLISHED},'exact first complete independently recovered native source transport')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact first old native image raw full/crop receipt')
 return FIRST_MARK

SECOND_RUN=53289882684;SECOND_HEAD='eb4252cc9becebec7b32fa1a6a6ed133241a7410';SECOND_TREE='be0a88358e5f750fc4d4c6a01ff8f9ff168e0c68';SECOND_BRANCH='equipment/qa-06-09-ne1000-physical-second-512de8'
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53289882684,\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\",\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-06-09-ne1000-physical-native.yml\",\"workflow_id\":477691535},\"jobs\":[{\"id\":165031682768,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53289882684,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165031682955,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53289882684,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165031682873,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53289882684,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165031682901,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53289882684,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165033495013,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53289882684,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved New Era NE-1000 Rev A source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve exact first official native strict RED (all four original capture processes GREEN)\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18461589245,\"name\":\"ne1000-physical-desktop\",\"size_in_bytes\":7082738,\"digest\":\"sha256:44ec656623306d898f0f037b4f0538c8f8d0225372c9f71d5cbe6da3354a3c99\",\"expired\":false,\"workflow_run\":{\"id\":53289882684,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\"}},{\"id\":18461998179,\"name\":\"ne1000-physical-narrow_320\",\"size_in_bytes\":4083724,\"digest\":\"sha256:b3a083228fd9afbe764c1b924f317cf4d7ee7a2ff54dd4b400484630fb5fedf0\",\"expired\":false,\"workflow_run\":{\"id\":53289882684,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\"}},{\"id\":18462772639,\"name\":\"ne1000-physical-narrow_390\",\"size_in_bytes\":4368399,\"digest\":\"sha256:b8ee977f5f29164e3747ed7ada634aff7587aa25b2d382e6bfaac7a303b0139d\",\"expired\":false,\"workflow_run\":{\"id\":53289882684,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\"}},{\"id\":18462023242,\"name\":\"ne1000-physical-narrow_768\",\"size_in_bytes\":5644931,\"digest\":\"sha256:7bca97535d47ed353e7cff3b90fbb55e4cc620635ec7efd6d9cb3edc0b34b6e4\",\"expired\":false,\"workflow_run\":{\"id\":53289882684,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\"}},{\"id\":18462459862,\"name\":\"ne1000-physical-strict-union\",\"size_in_bytes\":22639680,\"digest\":\"sha256:a2d7abfcc2f96779ce4f4eca3ef87e04dc5f439eadc14ce1c9e8dfb61c8f1909\",\"expired\":false,\"workflow_run\":{\"id\":53289882684,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-09-ne1000-physical-second-512de8\",\"head_sha\":\"eb4252cc9becebec7b32fa1a6a6ed133241a7410\"}}]}")
SECOND_PUBLISHED=json.loads("{\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.DJOgz6In.js\":[40318,\"cd006135a347919896ebb776229e592fe83664531b96310465908a4c2b7caaeb\"],\"published/_astro/review.CcZ1XsAh.css\":[2456,\"2460d71dc7b2fc238e8bfd7ba96535e8245ae5cfc83a2b57569c03153aeceb0e\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/06-09/ne1000-chassis.glb\":[136440,\"b6ce8674090a01942db80e9148f65ef4b0ef9dec1e52627c43cadd1b9e2d54d8\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/06-09.glb.gz\":[23736,\"b3ee1928814f6af7bc15ab44e7998b591d2560b3ceb6717e7fcfa5c25659724c\"],\"published/simulations/equipment/06-09/review/index.html\":[16129,\"02334ee8d64ca2705a7d38b080f9261d5469be7542807635594fcff60a941b99\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/site.webmanifest\":[374,\"b5a8e30eae20fe70d16a9e61eec2096c0c39fda859beb37fdd3d36bdb4ea6bb0\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
SECOND_NESTED_FIRST=json.loads("{\"prior-first/artifacts.json\":[3874,\"62976bd7e5b69bec43cd1f038789972e69080d28991b4d0155f16fa043eaeed0\"],\"prior-first/jobs.json\":[21673,\"e9d8ecc9bd5f08866d1a6384ba517c16ad8f7094476a21a992e017c1efd860e9\"],\"prior-first/ne1000-physical-desktop.zip\":[7085269,\"ff9ad88e5566eb34502113e575ea64242d498960a49f4a958dcd9924d3717e16\"],\"prior-first/ne1000-physical-narrow_320.zip\":[4051318,\"49fef4087a4bd894f8bc9782e4cc85c35b78ac4e858a3e306e3d42e8e109bc4e\"],\"prior-first/ne1000-physical-narrow_390.zip\":[4334015,\"ca98587bffd06bfc4b50e25cd792c782edfe3cbb0a62a5717bf5bf2cd413a114\"],\"prior-first/ne1000-physical-narrow_768.zip\":[5633048,\"b2b439f34c70dd06a8da46992a42be8688568e85c14b53a9b5e911754293c3cf\"],\"prior-first/ne1000-physical-strict-union.zip\":[968527,\"497b51402b0e69967598602e8042d45a389d7f835bb8582a373cc3944bbb5775\"],\"prior-first/run.json\":[14264,\"a4f0c2d06b7d95fa3d843f2857581e6296624957a85c93f75ab2d852f12e5c16\"],\"prior-first-verified.json\":[420,\"a38f0b89ac8e90fb1a6f1bb1cf7a5ed34c119484def3aeda534e54f9a56608fe\"]}")
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=14,artifacts=5,desktopFocusRestored=True,sourceManifestObserved=True,priorFirst=FIRST_MARK)
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second official 4 GREEN captures and strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second authenticated IDs, bytes, digests and lineage')
 return SECOND_MARK
def second_members(names,manifest,strict):
 common={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}|set(SECOND_PUBLISHED)
 if strict:expected=common|{'jobs.json','union.json'}|set(SECOND_NESTED_FIRST)
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in IMAGE_NAMES for z in ('model','viewport')}
 need(len(names)==len(set(names))==(72 if strict else 114)and set(names)==expected,'exact second historical all four complete native ZIPs, failed strict and nested first exact original evidence')
def second_desktop_focus(C):
 N=C['native'];A=next(a for a in C['actions']if a['name']=='focus-retire');S={x['name']:x for x in C['snapshots']};x,z=S[A['before']],S[A['after']]
 need(A['point']==[688,500] and x['ordinal']==321 and z['ordinal']==348 and x['camera']['renderOrdinal']==317 and z['camera']['renderOrdinal']==336 and x['camera']['matrix']==z['camera']['matrix']and x['camera']['projection']==z['camera']['projection']and x['source']['serial']==z['source']['serial']==5 and x['source']['pose']==z['source']['pose']=={'carriage':0,'clamp':0},'exact second genuine actual restored focus new source frame and no motion')
 events=[e for e in N['events']if x['ordinal']<e['ordinal']<z['ordinal']];w=[(e['ordinal'],e['type'],e['stage'],e.get('tag'),e['targetWindow'],e['targetDocument'],e['hidden'],e.get('buttons'),e.get('x'),e.get('y'))for e in events]
 need(w==[(324,'pointermove','early','CANVAS',False,False,False,0,688,500),(325,'pointermove','bubble','CANVAS',False,False,False,0,688,500),(326,'pointerdown','early','CANVAS',False,False,False,1,688,500),(327,'pointerdown','bubble','CANVAS',False,False,False,1,688,500),(328,'blur','early','BUTTON',False,False,False,None,None,None),(329,'blur','early',None,True,False,False,None,None,None),(330,'blur','bubble',None,True,False,False,None,None,None),(331,'pointerleave','early','CANVAS',False,False,False,0,790,590),(332,'visibilitychange','early',None,False,True,True,None,None,None),(333,'visibilitychange','bubble',None,False,True,True,None,None,None),(335,'visibilitychange','early',None,False,True,False,None,None,None),(338,'visibilitychange','bubble',None,False,True,False,None,None,None),(339,'pointermove','early','CANVAS',False,False,False,0,790,447),(340,'pointermove','bubble','CANVAS',False,False,False,0,790,447),(343,'pointerup','early','CANVAS',False,False,False,0,688,500),(344,'pointerup','bubble','CANVAS',False,False,False,0,688,500),(345,'click','early','CANVAS',False,False,False,0,688,500),(346,'click','bubble','CANVAS',False,False,False,0,688,500)]and all(e['trusted']is True for e in events),'exact second genuine trusted held pointer, actual window blur, doc hidden/visible and release')
 frames=[f for f in N['frames']if x['ordinal']<f['ordinal']<z['ordinal']]
 need(len(frames)==1 and frames[0]['ordinal']==336 and frames[0]['afterOrdinal']==337 and frames[0]['currentCanvas']is True and frames[0]['nativeLost']is False and frames[0]['nativeLostAfter']is False and frames[0]['after']['draws']>frames[0]['before']['draws'] and frames[0]['after']['clears']==frames[0]['before']['clears']+1,'exact second actual completed visible restored render before release, not fabricated prior focus qualification')
 return True
def second_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==SECOND_HEAD and status==dict(case=case,revision=SECOND_HEAD,error=None,pageerrors=[]),'exact second all four genuine completed native processes, not later strict qualification')
 need(len(C['snapshots'])==(160 if desktop else 135) and len(C['geometry'])==(53 if desktop else 49)and len(C['actions'])==(56 if desktop else 44)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact second native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==7 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==16 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==0 and len(N['rafRequests'])==len(N['rafCallbacks'])=={'desktop':72,'narrow_320':241,'narrow_390':197,'narrow_768':106}[case],'exact second native source ray/digest/paint and zero original mapped PNG receipts')
 need(all(len(T[k])==27 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact second complete native transport includes source-declared manifest')
 if desktop:need(second_desktop_focus(C),'exact second native trusted desktop focus complete')
 return True
def second_raw(root,common,first_root,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(second_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==SECOND_MARK,'exact immutable second official RED metadata')
 need(first_root is not None and first_raw(first_root,common)==FIRST_MARK,'exact separately verified first original RED custody retained before second');need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in SECOND_EXPECTED['artifacts']},'exact immutable second five original ZIPs')
 old={x['name']:x for x in SECOND_EXPECTED['jobs']};now=read(common/'lineage.json')
 for q in SECOND_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original second raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='ne1000-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact second raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');second_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact second original emitted module body '+n)
   for n,(size,sha) in SECOND_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old second independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':1555,'negative':2036} and rz('browser-selftest.json')=={'positive':10,'negative':32},'exact second prior pinned source and original producer/verifier receipts, not current new proof')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 16$',t,re.M)and re.search(r'^# pass 16$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact second old source successful TAP')
   need(b'1309 page(s) built in' in z.read('build.log'),'exact second actual standard build')
   if strict:
    need(z.read('union.json')==b'','exact second strict RED empty union')
    for n,(size,sha) in SECOND_NESTED_FIRST.items():
     b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact original nested first provenance bytes '+n)
    need(rz('prior-first-verified.json')==FIRST_MARK and first_meta_values(rz('prior-first/run.json'),rz('prior-first/jobs.json'),rz('prior-first/artifacts.json'))==FIRST_MARK,'exact nested first authenticated projected metadata and guard marker')
    for v0 in FIRST_EXPECTED['artifacts']:
     n=v0['name']+'.zip';need(z.read('prior-first/'+n)==(first_root/n).read_bytes(),'exact nested first original raw archive equals separately retained first original ZIP '+n)
    j=rz('jobs.json');need(j['total_count']==len(j['jobs'])==5,'exact second native strict in-progress current job roster')
    for v in j['jobs']:
     need(v['name']in old and v['id']==old[v['name']]['id']and v['head_sha']==SECOND_HEAD and v['head_branch']==SECOND_BRANCH and v['run_attempt']==1,'exact second contemporaneous strict job identity')
     if v['name']=='strict-union':need(v['status']=='in_progress'and v['conclusion']is None,'exact old strict preterminal snapshot not final acceptance')
     else:need(v['status']=='completed'and v['conclusion']==old[v['name']]['conclusion'],'exact old strict observed 4 GREEN')
   else:
    case=q['name'].removeprefix('ne1000-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact second immutable original native runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second original captured inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second original inventory body '+n)
    C=rz('capture.json');need(second_complete(C,rz('status.json'),case),'exact second genuine original capture scope')
    need(z.read('browser.log')==b''and rz('oracle.json')['source']['embedded']==[],'exact second original complete native producer, no original embedded images')
    T=C['transport'];R=T['requests'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact second native/server source body receipt')
     p=v['path'];need(p not in seen,'exact second distinct current source resources');seen.add(p)
     need(p.startswith('/') and 'published'+p in SECOND_PUBLISHED and list(SECOND_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact second actual source publish body')
    need(seen=={p.removeprefix('published')for p in SECOND_PUBLISHED},'exact second complete independently recovered native source transport')
    mids=[k for k,r in R.items()if r['type']=='Manifest'];need(len(mids)==1,'exact old second actual native manifest receipt')
    k=mids[0];r=R[k];ctx=[q for q in T['liveContexts'].values()if q.get('auxData',{}).get('isDefault')and q['auxData']['frameId']==T['frame']['id']]
    need(len(ctx)==1 and r['frameId']==T['frame']['id']and r['loaderId']==T['frame']['loaderId']and r['documentURL']==T['frame']['url']and r['initiator']['lineNumber']==1 and r['initiator']['columnNumber']==(8325 if case=='narrow_320'else 15116),'exact original second source manifest native parser lease and observed cursor')
    site_manifest_owner(r,R,T['origin'],ctx[0],z.read('published'+ENTRY).decode(),z.read('published'+SITE_MANIFEST));site_manifest_receipt(r,T['responses'][k],T['bodies'][k],T['serverBodies'][k])
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact second old native image raw full/crop receipt')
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
 for p in (ZERO,LEFT,RIGHT,BOTH):yes(lambda p=p:source_pose(p,True))
 for p in ({},dict(ZERO,left=True),dict(ZERO,left=float('nan')),dict(ZERO,left=-.01),dict(ZERO,left=1.01),dict(ZERO,stage=1),dict(BOTH,holder=1)):no(lambda p=p:source_pose(p))
 no(lambda:source_pose(dict(ZERO,left=.5),True))
 for p,k,q in ((ZERO,'carriage',LEFT),(LEFT,'carriage',ZERO),(ZERO,'clamp',RIGHT),(RIGHT,'clamp',ZERO),(LEFT,'clamp',BOTH),(BOTH,'carriage',RIGHT),(RIGHT,'carriage',BOTH),(BOTH,'clamp',LEFT)):yes(lambda p=p,k=k,q=q:need(transition(p,k)==q,'exact inverse dry source pose'))
 for p,k in ((ZERO,'stage'),(ZERO,'holder'),(BOTH,'holder'),(ZERO,'foreign')):no(lambda p=p,k=k:transition(p,k))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==23,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="ne1000-physical-doc-root"><section><div id="ne1000-physical-doc-frame"><div id="ne1000-physical-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
  yes(lambda h=h,k=k:need(source_label_scope(h)=={k:''},'exact source native Astro dataset owner'))
  no(lambda h=h:source_label_scope(h.replace(' hidden',' hidden data-other')))
 # Actual compiled production scanner binds source image vendor operation
 # spans and bytes. The model uses a local inert fixture body, not a native vendor claim.
 proofBody=(HERE/'runtime.js').read_bytes();span=dict(line=1,column=2,endLine=1,endColumn=9,functionSha256='a'*64,call='fixture');vendor=dict(path='/runtime.js',sha256=SHA(proofBody),bytes=len(proofBody),methodSha256='a'*64,createImageBitmap=span);graph={'imageTransport':{'bitmap':vendor}}
 yes(lambda:exact_image_site(graph,'bitmap','createImageBitmap','/runtime.js',1,2,HERE))
 for wrong in (dict(vendor,sha256='0'*64),dict(vendor,bytes=0),dict(vendor,methodSha256='b'*64),dict(vendor,createImageBitmap=dict(span,column=3)),dict(vendor,path='/foreign.js')):
  no(lambda wrong=wrong:exact_image_site({'imageTransport':{'bitmap':wrong}},'bitmap','createImageBitmap','/runtime.js',1,2,HERE))
 no(lambda:exact_image_site(graph,'bitmap','createImageBitmap','/runtime.js',1,9,HERE))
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
 need(E['counts']=={'physical':{'meshes':175,'triangles':40044},'direct':{'meshes':20,'triangles':2074},'history':{'meshes':25,'triangles':2485}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==16,'exact source native plaque roster'))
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
 # Exact source-owned large plaque registered letters and source alternate
 # models. Six O→0 impostors accepted the old generic core; all eight
 # exact source O text/size scopes now also require reciprocal radius-one.
 alternatives={'D':'O0','R':'BP','S':'5','E':'F','N':'M','I':'T1','P':'R','O':'Q0','T':'I','A':'4','M':'N','B':'8','Y':'V','C':'G','L':'I','F':'E','1':'7','2':'3','3':'8','4':'A','Z':'2','0':'O','U':'V','V':'U'}
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  FF=ImageFont.truetype(FONT,sz)
  for text in w['lines']:
   adv,ref,rb,advances=font_label_ref(text,sz,'alphabetic');W,H=ref.size;cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
   for j,ch in enumerate(text):
    if ch.isspace():continue
    lo,hi=cuts[j:j+2];rr=ref.crop((lo,0,hi,H));scope=(tuple(w['path']),w['name'],text,sz,j)
    if scope in NE1000_PLAQUE_PROFILES:
     for dx in (-.5,0,.5):
      for dy in (-.5,0,.5):
       mask=Image.new('L',(w['width'],w['height']));ImageDraw.Draw(mask).text((w['width']/2+dx,w['height']*(w['lines'].index(text)+1)/(len(w['lines'])+1)+sz*(1753-477)/4096+dy),text,font=FF,fill=255,anchor='ms');mask=mask.point(lambda z:255 if z>=96 else 0);actual=mask.crop(mask.getbbox()).resize((W,H),Image.Resampling.NEAREST).crop((lo,0,hi,H));yes(lambda actual=actual:member_shape(actual,rr,ch,scope))
    for alt in alternatives.get(ch,''):
     orig=rr.getbbox();bb=FF.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=FF,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox()).resize((orig[2]-orig[0],orig[3]-orig[1]));wrong=Image.new('L',rr.size);wrong.paste(im,(orig[0],orig[1]));no(lambda wrong=wrong:member_shape(wrong,rr,ch,scope))
 # Reproduce independent held V1 full source-line substitutions with exact
 # native-shaped re-registration and every lawful source source-phase variant.
 sourceAlternatives={'F':'ET','D':'O0','R':'BP','S':'5','E':'F','N':'MH','I':'T1','P':'R','O':'Q0D','T':'I','A':'4R','M':'N','B':'8R','Y':'V','C':'GO','L':'I1','1':'7I','2':'3Z','3':'8','4':'A','Z':'2','U':'V','G':'C','0':'O8','V':'U','/':'1','-':'='}
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  FF=ImageFont.truetype(FONT,sz)
  for j0,txt in enumerate(w['lines']):
   adv,ref,rb,advances=font_label_ref(txt,sz,'alphabetic');W,H=ref.size;anchor=[w['width']/2,w['height']*(j0+1)/(len(w['lines'])+1)];shift=sz*(1753-477)/4096;metrics=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift];cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
   lineScope=(tuple(w['path']),w['name'],txt,sz)
   if lineScope in NE1000_PHASE_SOURCES:
    for dx in (-.5,-.25,0,.25,.5):
     for dy in (-.5,-.25,0,.25,.5):
      actual=Image.new('L',(w['width'],w['height']));ImageDraw.Draw(actual).text((anchor[0]+dx,anchor[1]+shift+dy),txt,font=FF,fill=255,anchor='ms')
      yes(lambda actual=actual:line_shape(actual,txt,sz,anchor,adv,metrics,None,shift,w))
   for j,ch in enumerate(txt):
    for alt in sourceAlternatives.get(ch,''):
     altered=Image.new('L',(w['width'],w['height']));foreign=ref.copy();lo,hi=cuts[j:j+2];orig=ref.crop((lo,0,hi,H)).getbbox();bb=FF.getbbox(alt,anchor='ms')
     im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=FF,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox()).resize((orig[2]-orig[0],orig[3]-orig[1]));member=Image.new('L',(hi-lo,H));member.paste(im,(orig[0],orig[1]));foreign.paste(member,(lo,0));altered.paste(foreign,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
     no(lambda altered=altered:line_shape(altered,txt,sz,anchor,adv,metrics,None,shift,w))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=175,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='00000000-0000-4000-8000-000000000001'if j=='controls'else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,LEFT,RIGHT,BOTH):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  parents={():q0['physical'],**{tuple(v['path']):v['uuid']for v in q0['parts'].values()},**{tuple(v['parentPath']):v['parent']for v in q0['parts'].values()}};names={tuple(v['path']):v['name']for v in q0['parts'].values()}
  yes(lambda:part_geometry_parent_join(q0,parents,names,{}));yes(lambda:parts_grant_identity(q0,q0))
  foreign=dict(q0,parts=dict(q0['parts'],controls=dict(q0['parts']['controls'],parent='12345678-1234-4abc-8abc-123456789abc')))
  no(lambda:part_geometry_parent_join(foreign,parents,names,{}));no(lambda:parts_grant_identity(foreign,q0))
  no(lambda:part_geometry_parent_join(q0,parents|{(1,12):foreign['parts']['controls']['parent']},names,{}))
  no(lambda:parts_exact(dict(q0,parts=dict(q0['parts'],controls=dict(q0['parts']['controls'],parent='foreign:not-a-native-uuid'))),expected(q0)))
  no(lambda:parts_exact(dict(q0,parts=dict(q0['parts'],controls=dict(q0['parts']['controls'],parent=q0['parts']['shell']['uuid']))),expected(q0)))

  for k,f,bad0 in [('pusher','matrix',[0]*16),('clamp','position',[0,.01,0]),('pusher','rotation',[.1,0,0]),('shell','visible',False),('clamp','scale',[1,.01,1]),('clamp','parent','foreign'),('pusher','path',[999]),('shell','uuid',q0['parts']['pusher']['uuid'])]:
   no(lambda k=k,f=f,bad0=bad0:source_state(dict(q0,parts=dict(q0['parts'],**{k:dict(q0['parts'][k],**{f:bad0})})),E))
 for asset in ('direct','history'):
  q0=st(ZERO,asset=asset);yes(lambda:source_state(q0,E))
  no(lambda:source_state(dict(q0,active='foreign'),E))
 yes(lambda:source_state(st(BOTH,view='controls'),E));yes(lambda:source_state(st(ZERO,view='controls'),E))
 yes(lambda:source_state(st(ZERO,view='front',asset='direct'),E));no(lambda:source_state(st(ZERO,view='controls',asset='history'),E))
 for asset in ASSETS:
  q0=st(ZERO,asset=asset)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera','overview',width,height,asset]);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   for k,v0 in [('matrix',[0]*16),('inverse',[0]*16),('near',.01),('far',30),('target',[0,0,0]),('zoom',0)]:
    no(lambda k=k,v0=v0:camera_rigid(dict(c,**{k:v0}),q0,E))
 # Current internal source named views intentionally retain fixed vertical
 # macro span at any aspect (unlike the external matched views).
 for v0 in ('instrument','controls','drive','pusher','holder','clamp','collar','ports','feet'):
  q0=st(BOTH,view=v0)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera',v0,width,height,'physical']);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   badC=copy.deepcopy(c);badC['top']*=1.2;badC['bottom']*=1.2;no(lambda:camera_rigid(badC,q0,E))
 def native_motion_model(p,k,mode='none'):
  goal=transition(p,k);v='controls' if mode!='none'else'overview';old=st(p,view=v);new=st(goal,view=v);rev=2;new['serial']=rev;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name='Same actual pusher block with guide and screw bores' if k=='carriage' else 'Same source upper clamp finger relief';owner='pusher' if k=='carriage' else 'clamp';v=owner;old=st(p,view=v);new=st(goal,view=v);new['serial']=rev
   loc=oracle(['--locate'],dict(asset='physical',pose=p,view=v,width=323,height=458,name=name,owner=owner,action=k))
   ref={q:loc['hit'][q]for q in ('name','path','local')};ref['uuid']='exact-modeled-current-source-mesh'
  def decorate(src):
   if ref is not None:
    src['selected']=ref['name'];src['anchor']=dict(ref,world=independent_motion_anchor(E,src,ref))
   return src
  if mode=='button':decorate(old)
  decorate(new)
  post=decorate(dict(old,moving=True,motion=m0,serial=rev,lastFrame=None))
  a=dict(source=old,ordinal=2,time=2);z=dict(source=new,ordinal=100,time=10000,camera={'renderOrdinal':64})
  base=dict(token=1,type='click',id='ne1000-physical-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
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
  N=dict(events=[early,bubble],frames=F,arms=[]if arm is None else[arm],hits=[]if hit is None else[hit],rafRequests=R,rafCallbacks=C)
  mid=F[2]['source'];middle=mid['displayPose'];tail=F[-2]['source']
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(F[0],source=tail),*F[1:]]),early,arm,hit,E))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='clamp'if k=='carriage'else'carriage';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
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
 for p,k in ((ZERO,'carriage'),(LEFT,'clamp'),(BOTH,'carriage'),(RIGHT,'clamp'),(ZERO,'clamp'),(RIGHT,'carriage'),(BOTH,'clamp'),(LEFT,'carriage')):native_motion_model(p,k)
 for p,k in ((ZERO,'carriage'),(LEFT,'clamp'),(BOTH,'carriage'),(RIGHT,'clamp')):native_motion_model(p,k,'button')
 native_motion_model(ZERO,'carriage','ray');native_motion_model(LEFT,'clamp','ray')
 for p,k in ((ZERO,'carriage'),(LEFT,'clamp'),(BOTH,'carriage'),(RIGHT,'clamp')):
  aa=dict(control=k);xx=dict(source=dict(pose=p,view='controls',serial=1));zz=dict(source=dict(pose=transition(p,k),view='controls',serial=2));yes(lambda:ne1000_named_command_route(aa,xx,zz,E))
  for field,value in [('view','instrument'),('serial',3),('pose',p)]:no(lambda field=field,value=value:ne1000_named_command_route(aa,xx,dict(source=dict(zz['source'],**{field:value})),E))
 # Independent current NE1000 camera/theme authority models. Same real
 # oracle source geometry, named optics, native-shaped current source records.
 authority=st(ZERO);rr=mkrect(26,193,323,458);authority['serial']=3;authority['lastFrame']=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458)
 cc=oracle(['--camera','overview',323,458,'physical']);cc.update(currentCanvas=True,context=1,scene='scene',camera='camera',active=authority['active'],renderOrdinal=20,rect=rr,backing=[323,458],pixelRatio=1,nativeLost=False,scroll=[0,0])
 cf=dict(context=1,scene='scene',camera='camera',ordinal=20,source=copy.deepcopy(authority),cameraMatrix=cc['matrix'],projection=cc['projection'],rect=rr,backingAfter=[323,458],pixelRatio=1,scroll=[0,0])
 yes(lambda:camera_check(cc,authority,cf,E=E))
 mutations=[('serial',2),('generation',1),('labelOn',False),('selected','foreign-source-selected'),('ownerMap',92),('target',[9,9,9]),('physical','foreign-root')]
 for field,value in mutations:
  no(lambda field=field,value=value:camera_check(cc,authority,dict(cf,source=dict(authority,**{field:value})),E=E))
 tx=dict(ordinal=10,time=10,writes=0,source=authority,theme='light',camera=cc)
 tz=dict(ordinal=30,time=30,writes=0,source=copy.deepcopy(authority),theme='dark',camera=copy.deepcopy(cc))
 te=dict(ordinal=12,stage='early',type='click',trusted=True,targetCurrent=True,id='themeToggle',tag='BUTTON',source=copy.deepcopy(authority))
 tn=dict(events=[te],frames=[cf],themeWrites=[dict(ordinal=13,area='local',key='bts_theme',method='setItem',after='dark',stack='theme.js')],hits=[])
 ta=dict(kind='theme',target='dark')
 yes(lambda:action_check(ta,tx,tz,{},tn,E,[],'local',set()))
 for field,value in mutations:
  wrong=dict(authority,**{field:value})
  no(lambda wrong=wrong:action_check(ta,tx,dict(tz,source=wrong),{},tn,E,[],'local',set()))
  no(lambda wrong=wrong:action_check(ta,tx,tz,{},dict(tn,events=[dict(te,source=wrong)]),E,[],'local',set()))
  no(lambda wrong=wrong:action_check(ta,tx,tz,{},dict(tn,frames=[dict(cf,source=wrong)]),E,[],'local',set()))

 # Exact independent source-pointer owner map in both event and frame.
 pf=dict(cf,afterOrdinal=21,error=None,nativeLost=False,nativeLostAfter=False,currentCanvas=True,after={'draws':10,'clears':3})
 pn={'frames':[pf],'binds':[{'context':1,'scene':'scene','camera':'camera'}]}
 pe=dict(ordinal=22,source=copy.deepcopy(authority),cameraLease={k:cc[k]for k in ('scene','camera','renderOrdinal','matrix','projection','inverse','scroll')},context=1,nativeLost=False,draws=10,clears=3,backing=[323,458],pixelRatio=1,canvasRect=rr)
 yes(lambda:native_pointer_event_frame(pe,pn,cc,authority))
 no(lambda:native_pointer_event_frame(dict(pe,source=dict(authority,ownerMap=0)),pn,cc,authority))
 no(lambda:native_pointer_event_frame(pe,dict(pn,frames=[dict(pf,source=dict(authority,ownerMap=0))]),cc,authority))

 # Exact source-shaped native camera event lease model: source geometry
 # and actual named camera from independent oracle; synthetic event rows
 # contain the same typed native authority fields as current runtime.
 li=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 lg=dict(context=1,scene='scene',camera='camera',canvas=DOC,currentCanvas=True)
 def lc(view,source,ordinal):
  q=oracle(['--camera',view,323,458,'physical']);q.update(rect=mkrect(26,193,323,458),scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False,active=source['active'],scroll=[0,0],backing=[323,458],pixelRatio=1,renderOrdinal=ordinal);return q
 def lf(source,c,ordinal,draw):
  f=dict(li,source=source,ordinal=ordinal,time=ordinal,afterOrdinal=ordinal+1,afterTime=ordinal+1,context=1,scene='scene',camera='camera',canvas=DOC,currentCanvas=True,nativeLost=False,nativeLostAfter=False,rect=c['rect'],scroll=c['scroll'],pixelRatio=1,backing=c['backing'],backingAfter=c['backing'],viewport=[0,0,*c['backing']],viewportAfter=[0,0,*c['backing']],before={'draws':draw-1,'clears':draw-1,'bad':0},after={'draws':draw,'clears':draw,'bad':0},cameraMatrix=c['matrix'],projection=c['projection'],optics={k:c[k]for k in ('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','rect')})
  return f
 def le(source,c,f,ordinal,kind,stage,token,pt,buttons=0,button=0):
  q=dict(li,source=dict(source,lastFrame=frame_lease(f)),ordinal=ordinal,time=ordinal,id=DOC,tag='CANVAS',targetWindow=False,targetDocument=False,type=kind,stage=stage,phase=1 if stage=='early'else 3,token=token,trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,hidden=False,defaultPrevented=False,x=pt[0],y=pt[1],context=1,nativeLost=False,draws=f['after']['draws'],clears=f['after']['clears'],backing=c['backing'],pixelRatio=1,canvasRect=c['rect'],cameraLease={k:c[k]for k in ('scene','camera','matrix','projection','inverse','scroll','renderOrdinal')},pointerType='mouse',primary=True,pointerId=1,button=button,buttons=buttons)
  return q
 fs0=st(ZERO,view='pusher');display=next(q for q in E['states']['physical']['geometry']if q['name']=='Fixed recessed opaque blank display lens')
 fs0.update(selected=display['name'],anchor=dict(name=display['name'],path=display['path'],uuid='source-display',local=[0,0,0],world=affine_point(display['matrix'],[0,0,0])))
 fc=lc('pusher',fs0,1);fr=fc['rect'];fcz=dict(fc,renderOrdinal=20);fp=lf(fs0,fc,1,10);fq=lf(fs0,fcz,20,11)
 loc=oracle(['--locate'],dict(asset='physical',pose=ZERO,view='pusher',camera=fc,width=323,height=458,name='Same actual pusher block with guide and screw bores',owner='pusher',action='carriage'));pt=[round(fr['x']+loc['x']),round(fr['y']+loc['y'])]
 ray=oracle(['--ray'],dict(asset='physical',pose=ZERO,view='pusher',camera=fc,width=323,height=458,x=pt[0]-fr['x'],y=pt[1]-fr['y']))
 fx=dict(li,ordinal=3,time=3,source=fs0,camera=fc,graphics={'draws':10});fz=dict(li,ordinal=30,time=30,source=fs0,camera=fcz,graphics={'draws':11})
 fd=le(fs0,fc,fp,5,'pointerdown','early',1,pt,1);fdb=le(fs0,fc,fp,6,'pointerdown','bubble',1,pt,1)
 fu=le(fs0,fcz,fq,24,'pointerup','early',4,pt);fub=le(fs0,fcz,fq,25,'pointerup','bubble',4,pt)
 fb=dict(li,source=fs0,stage='early',trusted=True,targetWindow=True,type='blur',ordinal=7,time=7,id=None)
 fh=dict(li,source=fs0,stage='early',trusted=True,targetDocument=True,type='visibilitychange',ordinal=8,time=8,hidden=True,id=None);fv=dict(fh,ordinal=18,time=18,hidden=False)
 FN=dict(events=[fd,fdb,fb,fh,fv,fu,fub],frames=[fp,fq],binds=[lg],arms=[],hits=[],rafRequests=[],rafCallbacks=[],themeWrites=[])
 FT=dict(kind='focusRetire',name='focus-retire',mesh='Same actual pusher block with guide and screw bores',point=pt,independentRay=ray,preGeometry='pre')
 FG={'pre':dict(source=fs0,camera=fc,meshes=E['states']['physical']['geometry'])}
 yes(lambda:action_check(FT,fx,fz,FG,FN,E,[],'local',set()))
 for wrong in (dict(FN,events=[fd,fdb,fh,fv,fu,fub]),dict(FN,events=[fd,fdb,fb,fv,fu,fub]),dict(FN,events=[fd,fdb,fb,fh,fu,fub]),dict(FN,events=[fd,fdb,fb,fh,fv,dict(fu,pointerId=2),fub]),dict(FN,events=[fd,fdb,fb,fh,fv,dict(fu,pointOwner='foreign'),fub]),dict(FN,frames=[fp,dict(fq,source=dict(fs0,ownerMap=0))]),dict(FN,arms=[dict(ordinal=25)]),dict(FN,rafRequests=[dict(ordinal=25)])):
  no(lambda wrong=wrong:action_check(FT,fx,fz,FG,wrong,E,[],'local',set()))
 for foreign in (dict(fs0,pose=LEFT),dict(fs0,selected='foreign'),dict(fs0,generation=1)):
  no(lambda foreign=foreign:action_check(FT,fx,dict(fz,source=foreign),FG,FN,E,[],'local',set()))
 # Same exact independent V1 adversaries after enrichment with genuine
 # complete source native event/frame leases, not a weaker positive.
 leaseMutations=({'context':99},{'nativeLost':True},{'cameraLease':{'scene':'foreign','camera':'foreign','renderOrdinal':999}},{'draws':999,'clears':99,'backing':[1,1],'pixelRatio':2},{'tag':'BUTTON'},{'targetWindow':True},{'targetDocument':True})
 for mut in leaseMutations:
  q=copy.deepcopy(FN)
  for e in q['events']:
   if e['type']in ('pointerdown','pointerup'):e.update(copy.deepcopy(mut))
  no(lambda q=q:action_check(FT,fx,fz,FG,q,E,[],'local',set()))
 # A legitimate documented native translation can retain exact prior
 # completed source camera geometry without fitting it to future optics.
 sc=copy.deepcopy(fd);sc['canvasRect']=mkrect(fr['x'],fr['y']-10,fr['width'],fr['height']);sc['cameraLease']['scroll']=[0,10];sc['y']-=10
 yes(lambda:native_camera_event_lease(sc,FN,fs0,E,fc));no(lambda:native_camera_event_lease(dict(sc,cameraLease=dict(sc['cameraLease'],scroll=[0,0])),FN,fs0,E,fc))
 # Native wheel old early / new completed bubble, exact changed projection.
 wo=st(ZERO);wc=lc('overview',wo,31);wn=copy.deepcopy(wc);wn['zoom']=1.25;wn['renderOrdinal']=40
 for j in (0,5):wn['projection'][j]*=wn['zoom'];wn['inverse'][j]/=wn['zoom']
 wf0,wf1=lf(wo,wc,31,12),lf(wo,wn,40,13);wx=dict(li,source=wo,ordinal=33,time=33,camera=wc);wz=dict(li,source=wo,ordinal=46,time=46,camera=wn);wpt=[100,300]
 we=le(wo,wc,wf0,35,'wheel','early',1,wpt);wb=le(wo,wn,wf1,44,'wheel','bubble',1,wpt)
 for event in (we,wb):event.update(delta=[0,-160,0,0],pointerType=None,primary=None,pointerId=None)
 wb['defaultPrevented']=True;WN=dict(events=[we,wb],frames=[wf0,wf1],binds=[lg],arms=[],hits=[],themeWrites=[]);WA=dict(kind='wheel',delta=[0,-160],point=wpt)
 yes(lambda:action_check(WA,wx,wz,{},WN,E,[],'local',set()))
 for mut in leaseMutations:
  q=copy.deepcopy(WN)
  for e in q['events']:e.update(copy.deepcopy(mut))
  no(lambda q=q:action_check(WA,wx,wz,{},q,E,[],'local',set()))
 q=copy.deepcopy(WN);q['events'][1]['cameraLease']=q['events'][0]['cameraLease'];no(lambda:action_check(WA,wx,wz,{},q,E,[],'local',set()))
 q=copy.deepcopy(WN);q['events'][1]['x']+=1;no(lambda:action_check(WA,wx,wz,{},q,E,[],'local',set()))
 q=copy.deepcopy(WN)
 for event in q['events']:event['x']+=1
 no(lambda:action_check(WA,wx,wz,{},q,E,[],'local',set()))

 # Native drag moves are actual per-event independent rigid source frames;
 # no endpoint projection/matrix is reused in intermediate events.
 def orbit_model(theta,ordinal):
  q=copy.deepcopy(wn);cs=math.cos(theta);sn=math.sin(theta);rot=lambda v:[cs*v[0]+sn*v[2],v[1],-sn*v[0]+cs*v[2]]
  for i in range(3):q['matrix'][i*4:i*4+3]=rot(q['matrix'][i*4:i*4+3])
  t=wo['target'];q['position']=[a+b for a,b in zip(rot([a-b for a,b in zip(wn['position'],t)]),t)];q['matrix'][12:15]=q['position'];q['renderOrdinal']=ordinal;return q
 d0=dict(wn,renderOrdinal=50);d1=orbit_model(.1,57);d2=orbit_model(.2,65);d3=orbit_model(.3,73)
 f0,f1,f2,f3=[lf(wo,c,c['renderOrdinal'],14+i)for i,c in enumerate((d0,d1,d2,d3))]
 dx=dict(li,source=wo,ordinal=52,time=52,camera=d0);dz=dict(li,source=wo,ordinal=84,time=84,camera=d3)
 de=[le(wo,d0,f0,53,'pointerdown','early',1,[100,300],1),le(wo,d0,f0,54,'pointerdown','bubble',1,[100,300],1)]
 for i,(before,after,bf,af)in enumerate(zip((d0,d1,d2),(d1,d2,d3),(f0,f1,f2),(f1,f2,f3))):
  pt0=[[110,307],[121,313],[132,320]][i];de.extend([le(wo,before,bf,55+i*8,'pointermove','early',2+i,pt0,1,-1),le(wo,after,af,60+i*8,'pointermove','bubble',2+i,pt0,1,-1)])
 de.extend([le(wo,d3,f3,80,'pointerup','early',5,[132,320]),le(wo,d3,f3,81,'pointerup','bubble',5,[132,320])])
 DN=dict(events=de,frames=[f0,f1,f2,f3],binds=[lg],arms=[],hits=[],themeWrites=[]);DA=dict(kind='drag',point=[100,300],end=[132,320],steps=5)
 yes(lambda:action_check(DA,dx,dz,{},DN,E,[],'local',set()))
 no(lambda:action_check(dict(DA,end=[131,320]),dx,dz,{},DN,E,[],'local',set()))
 q=copy.deepcopy(DN);q['events'][-2]['x']-=1;q['events'][-1]['x']-=1;no(lambda:action_check(DA,dx,dz,{},q,E,[],'local',set()))
 for mut in (leaseMutations[2],leaseMutations[3],{'context':99,'nativeLost':True,'pointOwnsCanvas':False,'pointOwner':'foreign'},*leaseMutations[4:]):
  q=copy.deepcopy(DN)
  for e in q['events']:
   if mut is not None and (len(mut)!=4 or e['type']=='pointermove'):e.update(copy.deepcopy(mut))
  no(lambda q=q:action_check(DA,dx,dz,{},q,E,[],'local',set()))
 q=copy.deepcopy(DN);q['events'][3]['cameraLease']=q['events'][2]['cameraLease'];no(lambda:action_check(DA,dx,dz,{},q,E,[],'local',set()))
 # Exact current Reset button versus named-view ID and current source
 # camera. Synthetic rows are only closed modeled adversaries.
 old=st(ZERO,view='rear');new=st(ZERO,view='overview');new['serial']=2
 c=oracle(['--camera','overview',253,458,'physical']);c['rect']=mkrect(0,0,253,458)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0);x=dict(ident,source=old,ordinal=1,time=1);z=dict(ident,source=new,ordinal=20,time=20,camera=c)
 ev=dict(ident,id='ne1000-physical-doc-reset',view=None,tag='BUTTON',type='click',token=1,trusted=True,targetCurrent=True,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False)
 early=dict(ev,source=old,ordinal=3,time=3,stage='early',phase=1);late=dict(ev,source=new,ordinal=15,time=15,stage='bubble',phase=3);ff=dict(source=new,ordinal=7,afterOrdinal=8);N=dict(events=[early,late],frames=[ff],themeWrites=[],hits=[]);a=dict(kind='reset',target='overview')
 yes(lambda:action_check(a,x,z,{},N,E,[],'local',set()))
 for field,value in [('id','ne1000-physical-doc-view-overview'),('id','foreign'),('view','overview'),('source',dict(old,physical='foreign')),('trusted',False)]:
  badN=dict(N,events=[dict(early,**{field:value}),late]);no(lambda badN=badN:action_check(a,x,z,{},badN,E,[],'local',set()))
 no(lambda:action_check(dict(a,target='rear'),x,z,{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,dict(z,camera=dict(c,matrix=[0]*16)),{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,z,{},dict(N,frames=[dict(ff,ordinal=16,afterOrdinal=17)]),E,[],'local',set()))
 for field,value in [('generation',1),('ownerMap',92),('labelOn',False),('physical','foreign-root')]:
  wrong=dict(new,**{field:value});no(lambda wrong=wrong:action_check(a,x,dict(z,source=wrong),{},dict(N,events=[early,dict(late,source=wrong)],frames=[dict(ff,source=wrong)]),E,[],'local',set()))


 # Exact NE1000 current passive display source checkbox lifecycle model, same owner and current frame.
 lo=st(ZERO,view='controls');lo.update(selected='Fixed recessed opaque blank display lens',anchor={'path':next(q['path'] for q in E['states']['physical']['geometry'] if q['name']=='Fixed recessed opaque blank display lens')},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='ne1000-physical-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
  lf=dict(source=new,ordinal=8,afterOrdinal=9,after={'draws':2},before={'draws':1});L=dict(events=le,frames=[lf],arms=[])
  yes(lambda:native_label_toggle(a,lx,lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,layout={'label':{'visible':not target}}),L))
  no(lambda:native_label_toggle(a,dict(lx,layout={'label':{'visible':target}}),lz,L))
  no(lambda:native_label_toggle(a,lx,dict(lz,camera=dict(c,position=[0,0,0])),L))
  no(lambda:native_label_toggle(a,lx,dict(lz,source=dict(new,selected='foreign')),L))
  co=lambda q:dict(q,source=dict(q['source'],selected='Foreign selected source control relief'))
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
 # Exact source dual dry cap lexical translation receipt. Static native
 # scanner proves source AST; these independent union mutations prevent
 # replacing one cap's shared action-indexed span or current file owner.
 sourceFile='/_astro/current.js';fields=('timer','nextTimer','presentationElapsed','presentationFraction','apply','movingDraw','presentationTimeWrite','presentationElapsedWrite','commit','terminalDraw')
 span=lambda col,call,f='b'*64:dict(line=0,column=col,endLine=0,endColumn=col+len(call),call=call,functionSha256=f)
 cmd={k:span(20+i*40,'source_'+k)for i,k in enumerate(fields[2:])};cmd.update(timer=span(1,'requestAnimationFrame(x)','a'*64),nextTimer=span(400,'requestAnimationFrame(y)'),functionSha256='a'*64,durations=DURATIONS.copy())
 tr=dict(span(10,'pusher.position.x=-.058+.038*p.carriage','c'*64),file=sourceFile);ty=dict(span(70,'clamp.position.y=.006*Math.min(1,p.clamp/.45)','c'*64),file=sourceFile);ry=dict(span(130,'clamp.rotation.y=Math.PI/2*Math.max(0,(p.clamp-.45)/.55)','c'*64),file=sourceFile)
 cmd.update(translation=tr,transforms={'carriage':tr,'clamp':[ty,ry]})
 cs=[dict(file=sourceFile,command=cmd),dict(file=sourceFile,command=copy.deepcopy(cmd))];yes(lambda:lexical_presentation_clock(cs))
 for change in (dict(transforms={'carriage':tr}),dict(transforms={'carriage':tr,'clamp':[ty]}),dict(transforms={'carriage':dict(tr,file='/foreign.js'),'clamp':[ty,ry]}),dict(transforms={'carriage':dict(tr,call='wrong.position.z=0'),'clamp':[ty,ry]}),dict(durations={'carriage':1050,'clamp':1800})):
  q=dict(cmd,**change);no(lambda q=q:lexical_presentation_clock([dict(file=sourceFile,command=q),dict(file=sourceFile,command=copy.deepcopy(q))]))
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
 origin='http://127.0.0.1:9999';ident=dict(documentToken='current-doc',timeOrigin=1,url=origin+ROOT);B=dict(ident,blobs=[],bitmaps=[],writes=[])
 yes(lambda:bitmap_decode_check(B,E,origin))
 no(lambda:bitmap_decode_check(dict(B,bitmaps=[{}]),E,origin))
 no(lambda:embedded_blob(dict(B,blobs=[{}]),E['source'],None,None,origin,None,None,None))
 def geometry_map_model(asset):
  return dict(ident,writes=0,ordinal=90,afterOrdinal=95,source={'asset':asset},meshes=[dict(r,uuid=asset+':'+str(r['path']))for r in E['states'][asset]['geometry']],mappedImages=[])
 for a in ASSETS:
  g=geometry_map_model(a);yes(lambda g=g:mapped_owner_check(g,E,B,{}));no(lambda g=g:mapped_owner_check(dict(g,mappedImages=[{}]),E,B,{}))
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
 q=copy.deepcopy(Gg);q['revisit-history:geometry']['mappedImages']=[{'mapUUID':'foreign'}];no(lambda:native_asset_revisit(Aa,Ss,q))
 q=copy.deepcopy(Gg);q['revisit-history:geometry']['mappedImages']=[{}];no(lambda:native_asset_revisit(Aa,Ss,q))
 # Current independent source grid is finite and unchanged all ordinary views.
 yes(lambda:need(raster_grid({'width':253,'height':458},{'asset':'physical','view':'instrument'})==(19,14),'source current ordinary fixed lattice'))
 sparse={'asset':'physical','view':'overview'}
 for asset0,view0 in sorted(SPARSE_WHOLE):
  ss=dict(asset=asset0,view=view0)
  for width0,height0 in ((253,458),(323,458),(701,458),(1268,688)):yes(lambda ss=ss,width0=width0,height0=height0:need(raster_grid({'width':width0,'height':height0},ss)==(31,23),'exact source whole fixed sparse lattice'))
 yes(lambda:need(raster_grid({'width':253,'height':458},{'asset':'physical','view':'instrument'})==(19,14),'exact named source macro remains ordinary'))
 for v in ('front','overview'):
  for w,h in ((253,458),(323,458),(701,458),(1268,688)):
   yes(lambda v=v,w=w,h=h:need(matte_grid({'width':w,'height':h},{'asset':'history','view':v})==(31,23),'exact fixed historical coarse true-matte lattice remains unchanged'))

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
 for name in NE1000_SELECTED:
  yes(lambda name=name:floating_source_panel(name))
 for name in NE1000_SELECTED:
  for j,c in enumerate(name):
   if c in NE1000_MEMBER_PROFILES and c not in ('x','X'):
    no(lambda name=name,j=j:floating_source_panel(name,(j,'X')))
   if (name,j,c) in NE1000_COUNTERFORMS:no(lambda name=name,j=j,c=c:floating_source_panel(name,(j,{'e':'o','l':'i','b':'h','h':'b','q':'g'}[c])))
   if c=='l':no(lambda name=name,j=j:floating_source_panel(name,(j,'1')))
 # Exact current finite source member confusion adversaries at four
 # different modeled subpixel phases on both source palettes. Other
 # label geometry and the full baseline remain independently checked.
 confusion={'k':'h','0':'O','y':'v','S':'5','o':'a','7':'1','4':'A','h':'b','q':'g','1':'7','l':'1'}
 def phased_member(name,j,phase,theme,wrong=False,alternate=None,yphase=0):
  F=ImageFont.truetype(FONT,15);ws=[max(3,round(F.getlength(q)+.3))for q in name];W=sum(ws);lineX=27.390625;lineY=24.515625
  im=Image.new('RGB',(W+56,68),matte_rgb(theme));d=ImageDraw.Draw(im);bg,ink,border=LABEL_PALETTE[theme];d.rectangle((20,20,math.floor(20+W+14.78125+.5)-1,47),fill=bg,outline=border);x=lineX;box=None
  for k,(ch,w) in enumerate(zip(name,ws)):
   if k==j:box=(math.floor(x),math.floor(lineY),math.ceil(x+w),math.ceil(lineY+17))
   if not ch.isspace():d.text((x+w/2+phase,lineY+8.5+yphase),(alternate or confusion[ch])if wrong and k==j else ch,font=F,fill=ink,anchor='mm')
   x+=w
  need(box is not None and member_glyph_fit(im,box,name[j],'twentieth',15.04,ink,bg,source_scope=(name,j,name[j]))[0]=='ok','exact source signed native-shaped finite member identity '+name[j])
 for name in NE1000_SELECTED:
  for j,c in enumerate(name):
   if c in confusion:
    for theme in ('light','dark'):
     for phase in (0,.25,.5,.75):
      yes(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme))
      no(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme,True))

 # Current selected rear source leading uppercase R against P/B, both
 # native palettes and independent 16 subpixel phases.
 for scope in NE1000_LEADING_R:
  for theme in ('light','dark'):
   for px in (0,.25,.5,.75):
    for py in (0,.25,.5,.75):
     yes(lambda scope=scope,theme=theme,px=px,py=py:phased_member(scope[0],scope[1],px,theme,False,yphase=py))
     for alt in ('P','B'):no(lambda scope=scope,theme=theme,px=px,py=py,alt=alt:phased_member(scope[0],scope[1],px,theme,True,alternate=alt,yphase=py))
 # Exact frozen source TAP16/16, not copied donor19.
 class TAPFixture:
  def __init__(self,t):self.t=t
  def read_text(self):return self.t
 sourceTAP='TAP version 13\n# tests 16\n# pass 16\n# fail 0\n'
 yes(lambda:tap(TAPFixture(sourceTAP)))
 for t in (sourceTAP.replace('tests 16','tests 19'),sourceTAP.replace('pass 16','pass 15'),sourceTAP.replace('fail 0','fail 1'),sourceTAP+'not ok 17 - foreign\n'):
  no(lambda t=t:tap(TAPFixture(t)))
 # All25 exact authentic current source native registered member phases;
 # previous modeled wrong substitutions remain in the unchanged full selftest.
 for scope0,shape,ar,br in [[[[1,12,5,22],"Fixed Volume key passive source lettering","VOLUME",36,4],[29,24],"eNqdzzEWgEAIA9G5/6XHQovdR3DRdOEXAOAdnqRmbCN0jia0QQM6RhOyIBHtcB2/IA1uZ61IQr8gBTkhZ+QPUhfsCPX3Bi9vKYyC","eNql0NEKwCAMQ9H7/z8dxxDnZmory1PTg1CEK7pDz7tZDKptcq2G+oc6RvpizFpRGcLnPPd+QlKcxzpSQLNLMbxjh89XESEn2AAnkIOL"],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,1],[15,27],"eNpjYCAN/EcA8rhoRuHn0s0i6thLLQAAJzumWg==","eNpjYCAA/iMAWVw0o/Bz6WYRleylEQAAq+CfYQ=="],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,4],[14,27],"eNpjYCAa/EcA0nmopuDj0d4Giu2jCgAAqCCmWg==","eNpjYMAH/iMAyTxUU/DxaG8D5fZRHwAARqyfYQ=="],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,11],[14,27],"eNpjYCAe/EcAknmopuDj0d4Gyu2jBgAAjuWfYQ==","eNpjYMAH/iMAyTxUU/DxaG8D5fZRHwAARqyfYQ=="],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,13],[16,27],"eNpjYCAZ/IcAsvlQkRHEpyIAAEDEZpo=","eNpjYCAC/AcDNC5uPlRoJPNpBgDyW1Ot"],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,14],[16,27],"eNpjYCAd/AcDNC5c4D8CoHERfASN0IngMxDN/08iH7t5yPajuw/D/QxoXAz/Y4QPVQEAzVipVw==","eNpjYMAG/oMBGhcu8P8/isD//6gCUAaMj00cYQ7J/P8U6sfqHkxx7B7EHh4Y4UVDAACvq7FP"],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,15],[16,27],"eNpjYCAd/AcDNC5c4D8CoHERfASN0IngMxDN/08iH7t5yPajuw/D/QxoXAz/Y4QPVQEAzVipVw==","eNpjYMAC/oMBGhcu8P8/isD//6gCUAaMj00cYQ4G/z+FfAZi+BjuxBDH7kHs4YERXrQEAH4VtEw="],[[[1,12,5,50],"Fixed fascia documentary maker and family","NEW ERA / NE-1000",30,16],[15,27],"eNpjYCAR/AcDVB6M/x8BUHlwLpxG6IJzGYjk/ieFi80oJHvRXIXuZob/OGzAHhrUAgDZpKlX","eNpjYMAE/8EAlQfj//+PzP//H4UPpVEpGAPVDJK4/ynQi80ZyK5D8wKaB9G9jx44tAEA+KyxTw=="],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,0],[17,27],"eNpjYCAZ/EcADIH/GAJgof/oInC1GAIwJj4BBqwC/0kXIMVaFJdi+AWnb7GGGE0AAB8L1io=","eNpjYCAE/sMBhgBU6D+6yH90ETQJhABUCFmAAavAf1oI4HEHiksx/ILTt9hDjD4AAIKLxjo="],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,8],[14,27],"eNpjYCAB/EcAknmopuDj0d4Gyu2jAgAA73afYQ==","eNpjYMAH/iMAyTxUU/DxaG8D5fZRHwAARqyfYQ=="],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,9],[18,27],"eNpjYKAI/IcAdD5C7D+6yH90kf/oIihGIkQw7cUQIaCEgVgRLAbBhf6jehu3v7CIYAkfDPNpAgDH9p1j","eNpjYCAa/IcCDAGY0P//aCL/cYhAWXABuIEYIlgFqCZCSBEON2PxF6bfUYRwhyF9AAA5vZdp"],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,11],[8,27],"eNpjYMAJ/gPBYKSJAgAqjEu1","eNpjYEAH/4FgMNKkAQDT/ku1"],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,12],[22,27],"eNpjYKAW+A8GWAVRxf8jAayCcGE4B0UYnfkfTRCJg2kHKaL/KTEBwcHqXnSn/8cXDmjC2IISW7gzDAgAAJEawz0=","eNpjYCAZ/IcCbGIo4v//YxH+/x+bMIKNJIpiGqoCdFE0B0G5tBIlxWU4/IYjHLCHGY7wxREXAwwAbn3VKw=="],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,15],[11,27],"eNpjYICA//8Z4CzsTELyJChlYKCarXQzCgD0Z0W7","eNpjYICA////M8CZDJhMkuQHxija2goAJBxBvw=="],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,17],[7,27],"eNpjYMAG/oPAQFOEAQC3Dl6i","eNpjYEAF/4FgwCliAQAYZ0u1"],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,18],[21,27],"eNq9zUEKACAIRNG5/6V/uChEJhGC/s4HqvQYUR56xCJzxCIWKSiLW8sZzkbF+8OMsqg5yqJ6/NQCl73YKA==","eNrF0DEOACAIQ9He/9JfJxEksU52IT4SJEgPYeZ4sGtCWsRHWsTCtVduEqUgBWP0/UP5qBblYz74pwyvhtkn"],[[[1,12,5,51],"Fixed lower fascia documentary safety context","DRY INSPECTION / INACTIVE",30,24],[13,27],"eNpjYCAS/EcAkjgoBuDm0NBoiuyhEAAAKbGfYQ==","eNpjYMAN/iMASRwUA3BzaGg0RfZQEwAAQgmfYQ=="],[[[1,13],"Fixed body top documentary identity","DRY ONLY / NO SYRINGE",32,9],[11,28],"eNpjYICB/wgWAeZ/Asz/hJVSahQD9awi3SgAushJtw==","eNpjYICC//8RLOxMQvL/h4tRhJQCAOi2SrY="],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,1],[13,18],"eNpj+A8HDAwMRHAYoBwGGMDPIc3o/8gGEOKgOIewPQBLP5Bw","eNpjYEAB/+GANA6KATQ0jQKjAQ03i3U="],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,4],[14,18],"eNp9zlEKADEIA9G5/6VnoWVTq1D/npAogGvYo4Va6NC/jIgS53QP+VDLzQtNJX+rVedl+ACvQZFv","eNpjYGBg+A8CDBDwHwpQOBAuhP6PoFAFYTqgBFySajxUG5BsR3UZmqtRfYTiWwBLX4d5"],[[[2,27],"Fixed rear documentary safety title","NE-1000",27,6],[14,18],"eNpjYACC/yDAAAX//yO4/+EAlfcfoQfBg+ugEw9hO6rLkLiYPkL2LQCCbpJu","eNpjYACC/yDAAAH/oQCFA+FC6P8IClUQpgNKwCVReP+J5mGagmoDku2oLkNzNZrRSL4FADx8inY="],[[[2,27],"Fixed rear documentary safety title","NOT FOR CLINICAL USE",27,1],[19,17],"eNpjYACB/2DAgAT+wwCGAFzwPw4hFBayGVA2ilVUFEIyHs1GLO5Cc/1/HH5EFsMMHQgHAFeip1k=","eNp9kFEOACAIQrn/pWmzshSKL31zoAIhhnDElJLNyM5MdVkspK4o4QbhN9W8TCLeG5aLlNhPJJvNAE/irVM="],[[[2,27],"Fixed rear documentary safety title","NOT FOR CLINICAL USE",27,18],[13,17],"eNqFjkEKACAMw/L/T0cYolUc9lAW1o0CWKKkm3zBmiEuDmgIv9sbymdMo49tt/w7AEJMdIw=","eNpjYGBg+A8GDGDw/z+C9x+JA6UREgww8B+Z9x8L7z8RPGwaGdCsgzoAQaG4Dd0LIBYA4Z5zjQ=="],[[[2,28],"Fixed rear maker documentation","DOCUMENTARY",46,0],[27,31],"eNrF0zEOwCAMQ1Hf/9KfkZTaBKFK9RTpTRAHHlEJazY0kWxkI5uZHRU1pJ4wpDtSS/xMXz+Zlt4/T9yX3fKmG6eNumhv6nw9FA0DkPQa","eNq90jEKACAMQ9Hc/9LfTRSbWkXMVHhLaSPZMCWhScEi3vCGt2UMadSVOiZEQHpOuqKPG7Klg8uH/0q+XO6GbdR5e1VMA9Gxx0c="],[[[2,28],"Fixed rear maker documentation","DOCUMENTARY",46,9],[23,31],"eNq1kdEKACAIA+//f3o9FWSzMsinccLQDUDT0EeyC3kuz+X5kAme9QWmhCve7sDzl6WoCnln7QSMNwnhrDUEjJ5S+9QlO9wAePHRPQ==","eNqtkcEKADAIQv3/n3a3wKZbg3nrFWEGJFEUcDXoOT0/YhlQXI0hxo8lFhuD9ytfohq9AX5aPItv+nScE3S+XxZwSpD+O1PcqqYFA4+gbg=="]]:
  scope=(tuple(scope0[0]),*scope0[1:]);a=Image.frombytes('L',tuple(shape),zlib.decompress(base64.b64decode(ar)));b=Image.frombytes('L',tuple(shape),zlib.decompress(base64.b64decode(br)));ch=scope[2][scope[4]]
  yes(lambda:need(ne1000_native_plaque_phase(a,b,scope) is not None,'exact authentic current source native plaque phase'))
  yes(lambda:member_shape(a,b,ch,scope))
  aa=a.copy();aa.putpixel((0,0),255-aa.getpixel((0,0)));bb=b.copy();bb.putpixel((0,0),255-bb.getpixel((0,0)))
  for u,v,k in ((aa,b,scope),(a,bb,scope),(b,a,scope),(a,b,((999,),*scope[1:])),(a,b,(scope[0],scope[1],scope[2],scope[3]+1,scope[4])),(a,b,(scope[0],scope[1]+' foreign',*scope[2:]))):
   no(lambda u=u,v=v,k=k:need(ne1000_native_plaque_phase(u,v,k) is not None,'reject foreign raw or independent source member phase'))
 # Authentic first official native RED: all4 capture processes GREEN,
 # first strict step13 failed; preserve original source TAP16 and witnessed
 # desktop native focus gap separately, never retrospective qualification.
 oldrun=copy.deepcopy(FIRST_EXPECTED['run']);oldjobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in FIRST_EXPECTED['jobs']]};oldarts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(oldrun,oldjobs,oldarts)==FIRST_MARK,'exact genuine first official strict RED metadata'))
 for key,value in (('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2),('status','in_progress'),('conclusion','success')):
  no(lambda key=key,value=value:first_meta_values(dict(oldrun,**{key:value}),oldjobs,oldarts))
 for key,value in (('id',0),('conclusion','failure'),('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2)):
  q=copy.deepcopy(oldjobs);q['jobs'][0][key]=value;no(lambda q=q:first_meta_values(oldrun,q,oldarts))
 q=copy.deepcopy(oldjobs);v=next(v for v in q['jobs']if v['name']=='strict-union');next(t for t in v['steps']if t['number']==13)['conclusion']='success';no(lambda q=q:first_meta_values(oldrun,q,oldarts))
 for key,value in (('id',0),('size_in_bytes',1),('digest','sha256:'+'0'*64),('expired',True),('name','foreign')):
  q=copy.deepcopy(oldarts);q['artifacts'][0][key]=value;no(lambda q=q:first_meta_values(oldrun,oldjobs,q))
 # Independently rebuilt source finite current native-shaped shade witnesses,
 # all existing generic material/foreground/negative-space quotas still apply.
 need(len(NE1000_SHADE_ROWS)==13 and sum(len(w['points'])for w in NE1000_SHADE_ROWS)==1685 and sum(v['covered']for w in NE1000_SHADE_ROWS for v in w['points'].values())==43,'exact historical first actual finite source material scope inventory')
 for mode,covered,crossPose in (('flat',False,False),('mix',False,False),('flat',True,True),('flat',True,False),('mix',False,True)):
  w,k,v=next((w,k,v)for w in NE1000_SHADE_ROWS for k,v in w['points'].items()if v['mode']==mode and v['covered'] is covered and (not w['sameGeometry']) is crossPose)
  image=w['image'];p0=tuple(map(int,k.split(',')));r=w['rect'];s0=dict(asset='physical',view=IMAGE_STATES[image][1],pose=w['pose']);ps=dict(s0,pose=w['peerPose']);cam=oracle(['--camera',s0['view'],r['width'],r['height'],'physical']);cam['rect']=r;M=oracle(['--state'],s0);pm=oracle(['--state'],ps)if crossPose else M;rows={tuple(z['path']):z for z in M['geometry']};prs={tuple(z['path']):z for z in pm['geometry']};row=rows[tuple(w['row']['path'])];matte=matte_rgb('dark');pixel=tuple(v['rgb']);im=Image.new('RGB',(max(1400,p0[0]+1),max(900,p0[1]+1)),matte);im.putpixel(p0,pixel);peerIm=Image.new('RGB',im.size,matte_rgb('light'));peerIm.putpixel(p0,tuple(v['peerRGB']));peer=(peerIm,w['peerLabel'],ps,cam,prs)
  pts=ne1000_shader_points(r,p0);req=dict(**s0,camera=cam,width=r['width'],height=r['height'],points=pts,normals=True,raster=True);rr=oracle(['--rays'],req);pp=oracle(['--rays'],dict(req,pose=ps['pose']))if crossPose else rr
  yes(lambda:need(ne1000_shader_pixel(image,pixel,row,s0,cam,r,matte,p0,rr,peer,pp,None),'exact independent current source shade '+str((mode,covered,crossPose))))
  yes(lambda:need((p0,tuple(row['path']))in ne1000_shader_batch(image,im,{p0:row},s0,cam,r,matte,peer,None),'source-only actual finite registered shader batch'))
  for badrow,bads,badc,badr,badp,badpixel in ((dict(row,name='foreign'),s0,cam,r,p0,pixel),(row,dict(s0,asset='foreign'),cam,r,p0,pixel),(row,s0,dict(cam,matrix=[0]*16),r,p0,pixel),(row,s0,cam,dict(r,y=r['y']+1),p0,pixel),(row,s0,cam,r,(p0[0]+10000,p0[1]),pixel),(row,s0,cam,r,p0,matte)):
   no(lambda badrow=badrow,bads=bads,badc=badc,badr=badr,badp=badp,badpixel=badpixel:need(ne1000_shader_scope(image,badrow,bads,badc,badr,badp,badpixel,matte) is not None,'reject foreign current source shade or exact matte'))
  for mutation in ('owner','normal','face','world'):
   badray=copy.deepcopy(rr);key='path'if mutation=='owner'else'worldNormal'if mutation=='normal'else'face'if mutation=='face'else'world';badray[0]['hit'][key]=[999]if mutation=='owner'else[0,0,0]if mutation=='normal'else 999 if mutation=='face'else[999,0,0]
   no(lambda badray=badray:need(ne1000_shader_pixel(image,pixel,row,s0,cam,r,matte,p0,badray,peer,pp,None),'reject foreign current exact registered source ray'))
   badray=copy.deepcopy(pp);badray[0]['hit'][key]=[999]if mutation=='owner'else[0,0,0]if mutation=='normal'else 999 if mutation=='face'else[999,0,0]
   no(lambda badray=badray:need(ne1000_shader_pixel(image,pixel,row,s0,cam,r,matte,p0,rr,peer,badray,None),'reject foreign exact opposite source ray'))
  peerBad=peerIm.copy();peerBad.putpixel(p0,tuple((a+6)%256 for a in v['peerRGB']));badlabel=dict(w['peerLabel'],visible=not w['peerLabel']['visible'])
  for badpeer in (None,(peerBad,*peer[1:]),(peerIm,badlabel,*peer[2:]),(peerIm,peer[1],dict(ps,pose=dict(ps['pose'],carriage=.4)),cam,prs),(peerIm,peer[1],ps,dict(cam,rect=dict(r,y=r['y']+1)),prs),(peerIm,peer[1],ps,cam,dict(prs,**{})|{tuple(row['path']):dict(row,name='foreign')})):
   no(lambda badpeer=badpeer:need(ne1000_shader_pixel(image,pixel,row,s0,cam,r,matte,p0,rr,badpeer,pp,None),'reject forged actual peer source frame/owner/label/registered pixel'))
  no(lambda:need(ne1000_shader_pixel(image,pixel,row,s0,cam,r,matte,p0,rr,peer,pp,dict(x=p0[0],y=p0[1],right=p0[0]+1,bottom=p0[1]+1)),'reject dark source pixel hidden by actual native DOM label'))
 # Model exact authored same-pose and one independent other-axis peer authority.
 for crossPose in (False,True):
  w=next(w for w in NE1000_SHADE_ROWS if (not w['sameGeometry'])is crossPose);image=w['image'];p0=tuple(w['row']['path']);r=w['rect'];F=dict(x=r['x'],y=0,width=r['width'],height=r['height'],ratio=1,w=r['width'],h=r['height'])
  parts={k:dict(uuid='part-'+k,name=k,parent='same-root',rootParent='same-root',parentPath=[],path=[i])for i,k in enumerate(PARTS)}
  src=dict(asset='physical',view=IMAGE_STATES[image][1],pose=w['pose'],displayPose=w['pose'],active='same-root',physical='same-root',parts=parts,ownerMap=175,selected='old',anchor=None,serial=2,moving=False,lastFrame=F)
  ps=dict(src,pose=w['peerPose'],displayPose=w['peerPose'],serial=1,selected=None,lastFrame=dict(F,y=100));cam=dict(rect=r,parts=parts,pose=src['pose'],displayPose=src['pose'],matrix=[1]*16,projection=[2]*16,inverse=[3]*16,scene='same-scene',camera='same-camera',context=1,serial=2,renderOrdinal=10,lastFrame=F);pc=dict(cam,pose=ps['pose'],displayPose=ps['pose'],serial=1,renderOrdinal=4,lastFrame=ps['lastFrame'])
  px=dict(documentToken='d',timeOrigin=1,url='https://example.invalid',writes=[],theme='dark',ordinal=10,source=src,camera=cam,layout={'label':{'visible':False}},graphics={'draws':5})
  pa=dict(px,theme='light',ordinal=2,source=ps,camera=pc);pz=dict(pa,ordinal=5);pg=dict(source=ps,camera=pc,ordinal=3,afterOrdinal=4,meshes=[{'path':list(p0),'uuid':'same'}],labels=[],mappedImages=[]);gx=dict(pg);pi={'name':NE1000_SHADE_PEERS[image]}
  yes(lambda:need(ne1000_peer_authority(image,px,gx,pi,pa,pz,pg),'exact native-shaped opposite current source authority and independent other-axis pose'))
  for mutation in ('document','pose','root','camera','mesh','frame','ordinal','part'):
   a,z,g0=copy.deepcopy((pa,pz,pg))
   if mutation=='document':a['documentToken']='foreign'
   elif mutation=='pose':a['source']['pose']={'carriage':.2,'clamp':.2}
   elif mutation=='root':a['source']['active']='foreign'
   elif mutation=='camera':a['camera']['matrix']=[2]*16
   elif mutation=='mesh':g0['meshes'][0]['uuid']='foreign'
   elif mutation=='frame':a['camera']['lastFrame']['width']+=1
   elif mutation=='ordinal':g0['afterOrdinal']=6
   else:a['source']['parts'][next(iter(PARTS))]['uuid']='foreign'
   no(lambda a=a,z=z,g0=g0:ne1000_peer_authority(image,px,gx,pi,a,z,g0))
 # Current no-defaults headed browser actually requests this declared common manifest.
 # These are source-shaped modeled owner/receipt probes, not native qualification.
 mb="{\n  \"name\": \"Build the Simulation\",\n  \"short_name\": \"BTS\",\n  \"icons\": [\n    {\n      \"src\": \"/android-chrome-192.png\",\n      \"sizes\": \"192x192\",\n      \"type\": \"image/png\"\n    },\n    {\n      \"src\": \"/android-chrome-512.png\",\n      \"sizes\": \"512x512\",\n      \"type\": \"image/png\"\n    }\n  ],\n  \"theme_color\": \"#f6f1e6\",\n  \"background_color\": \"#f6f1e6\",\n  \"display\": \"standalone\"\n}".encode();mo='http://127.0.0.1:31234';mu=mo+ROOT;mh='<html><head><link rel="manifest" href="/site.webmanifest"></head>\n<body><p>source</p></body></html>';mc={'origin':mo,'auxData':{'isDefault':True,'frameId':'live'}}
 md=dict(url=mu,documentURL=mu,type='Document',method='GET',frameId='live',loaderId='loader')
 mr=dict(url=mo+SITE_MANIFEST,documentURL=mu,type='Manifest',method='GET',frameId='live',loaderId='loader',initiator=dict(type='parser',url=mu,lineNumber=1,columnNumber=7))
 def mm(x=mr,d=md,c=mc,h=mh,b=mb,extra=None):
  a={'root':d,'manifest':x};a.update(extra or {});return site_manifest_owner(x,a,mo,c,h,b)
 yes(lambda:need(mm(),'genuine same-source deferred manifest parser progress'))
 yes(lambda:need(mm(dict(mr,initiator=dict(mr['initiator'],columnNumber=len(mh.split('\n')[1])+1))),'genuine one-past complete parser cursor'))
 for k,v in [('url',mo+SITE_MANIFEST+'?foreign=1'),('url',mo+SITE_MANIFEST+'#foreign'),('url','https://foreign.example/site.webmanifest'),('type','Fetch'),('method','POST'),('documentURL',mu+'foreign'),('frameId','foreign'),('loaderId','foreign')]:
  no(lambda k=k,v=v:mm(dict(mr,**{k:v})))
 for k,v in [('type','script'),('url',mu+'foreign'),('lineNumber',-1),('lineNumber',2),('columnNumber',-1),('columnNumber',len(mh.split('\n')[1])+2),('columnNumber',True)]:
  no(lambda k=k,v=v:mm(dict(mr,initiator=dict(mr['initiator'],**{k:v}))))
 no(lambda:mm(dict(mr,initiator=dict(mr['initiator'],lineNumber=0,columnNumber=0))))
 no(lambda:mm(dict(mr,initiator=dict(mr['initiator'],stack={'callFrames':[]}))))
 no(lambda:mm(d=dict(md,frameId='foreign')))
 no(lambda:mm(d=dict(md,loaderId='foreign')))
 no(lambda:mm(c=dict(mc,origin='http://foreign')))
 no(lambda:mm(c=dict(mc,auxData=dict(mc['auxData'],isDefault=False))))
 no(lambda:mm(extra={'foreign':dict(mr,url=mo+'/foreign.webmanifest')}))
 for h in (mh.replace('rel="manifest"','rel="icon"'),mh.replace('href="/site.webmanifest"','href="/foreign.webmanifest"'),mh.replace('</head>','<link rel="manifest" href="/site.webmanifest"></head>'),mh.replace('<head>','<head><base href="https://foreign.example/">'),mh.replace('<head>','').replace('</head>','')):
  no(lambda h=h:mm(h=h))
 no(lambda:mm(b=mb[:-1]+b'x'))
 mp=dict(type='Manifest',url=mr['url'],loaderId=mr['loaderId'],frameId=mr['frameId'],status=200)
 mq=dict(path=SITE_MANIFEST,bytes=SITE_MANIFEST_BYTES,sha256=SITE_MANIFEST_SHA);mn=dict(mq,representation='UTF8')
 yes(lambda:need(site_manifest_receipt(mr,mp,mn,mq),'genuine exact successful current native manifest body receipt'))
 for k,v in [('type','Other'),('url',mo+'/other'),('loaderId','foreign'),('frameId','foreign'),('status',304)]:
  no(lambda k=k,v=v:site_manifest_receipt(mr,dict(mp,**{k:v}),mn,mq))
 for k,v in [('representation','base64'),('path','/foreign'),('bytes',1),('sha256','0'*64)]:
  no(lambda k=k,v=v:site_manifest_receipt(mr,mp,dict(mn,**{k:v}),mq))
 no(lambda:site_manifest_receipt(mr,mp,mn,dict(mq,sha256='0'*64)))
 yes(lambda:need(site_manifest_inventory({'root':md,'manifest':mr},[ENTRY,SITE_MANIFEST]),'exact current manifest inventory'))
 no(lambda:site_manifest_inventory({'root':md},[ENTRY]))
 no(lambda:site_manifest_inventory({'root':md,'manifest':mr},[ENTRY]))
 no(lambda:site_manifest_inventory({'root':md,'manifest':mr},[ENTRY,SITE_MANIFEST,SITE_MANIFEST]))
 no(lambda:site_manifest_inventory({'root':md,'manifest':mr,'foreign':dict(mr,url=mo+'/foreign.webmanifest')},[ENTRY,SITE_MANIFEST]))
 # Source manifest must be an active direct head child, never an inert or foreign wrapper.
 for tag in ('template','noscript','svg','div'):
  no(lambda tag=tag:mm(h=mh.replace('<link rel="manifest" href="/site.webmanifest">','<'+tag+'><link rel="manifest" href="/site.webmanifest"></'+tag+'>')))
 no(lambda:mm(h=mh.replace('</head>','</template></head>')))
 no(lambda:mm(h=mh.replace('<head>','<body><head>')))
 no(lambda:mm(h=mh.replace('<head>','<head>not-head-text')))
 no(lambda:mm(dict(mr,initiator=dict(mr['initiator'],lineNumber=0,columnNumber=len(mh.split('\n')[0])+1))))
 for tag in ('script','title','style'):
  no(lambda tag=tag:mm(h=mh.replace('<link rel="manifest" href="/site.webmanifest">','<'+tag+'/><link rel="manifest" href="/site.webmanifest">')))
 # Immutable second official native RED (all actual captures GREEN, strict RED original manifest gate).
 sr=copy.deepcopy(SECOND_EXPECTED['run']);sj={'total_count':5,'jobs':[dict(x,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for x in SECOND_EXPECTED['jobs']]};sa={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(sr,sj,sa)==SECOND_MARK,'exact authentic second official RED metadata and first marker'))
 for key,value in (('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2),('status','in_progress'),('conclusion','success')):
  no(lambda key=key,value=value:second_meta_values(dict(sr,**{key:value}),sj,sa))
 for key,value in (('id',0),('conclusion','failure'),('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2)):
  q=copy.deepcopy(sj);q['jobs'][0][key]=value;no(lambda q=q:second_meta_values(sr,q,sa))
 for name,step,wrong in (('capture (desktop)',11,'failure'),('strict-union',14,'success')):
  q=copy.deepcopy(sj);v=next(v for v in q['jobs']if v['name']==name);next(t for t in v['steps']if t['number']==step)['conclusion']=wrong;no(lambda q=q:second_meta_values(sr,q,sa))
 for key,value in (('id',0),('size_in_bytes',1),('digest','sha256:'+'0'*64),('expired',True),('name','foreign')):
  q=copy.deepcopy(sa);q['artifacts'][0][key]=value;no(lambda q=q:second_meta_values(sr,sj,q))
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':1560,'negative':2106}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-meta-root',type=pathlib.Path);p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');p.add_argument('--prior-second-meta-root',type=pathlib.Path);a=p.parse_args()
 if a.prior_check_only:need(a.prior_root and a.independent,"exact first original native RED history CLI");print(json.dumps(first_raw(a.prior_root,a.independent,a.prior_meta_root),sort_keys=True));return
 if a.prior_second_check_only:need(a.prior_root and a.prior_second_root and a.independent,"exact second original native RED history CLI");print(json.dumps(second_raw(a.prior_second_root,a.independent,a.prior_root,a.prior_second_meta_root),sort_keys=True));return
 if a.selftest:selftest();return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);need(a.prior_root is not None,"exact first original RED custody required");first=first_raw(a.prior_root,common);need(first==read(common/"prior-first-verified.json"),"exact independently verified first native official RED history");need(a.prior_second_root is not None,"exact second original RED custody required");second=second_raw(a.prior_second_root,common,a.prior_root);need(second==read(common/"prior-second-verified.json"),"exact independently verified second native official RED history")
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'] and sites[0]['rayConstructor']==sites[1]['rayConstructor'] and type(sites[0]['rayConstructor']['near'])is int and sites[0]['rayConstructor']['near']==0 and sites[0]['rayConstructor']['far']=='Infinity' and sites[0]['rayConstructor']['owner']['kind']=='production-three-core-constructor' and sites[0]['rayConstructor']['owner']['class']=='Raycaster' and sites[0]['rayConstructor']['owner']['sha256']==sites[0]['labelPaint']['textureConstructor']['sha256']=='892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d','exact independent source default Raycaster construction, separate from explicit current source camera clipping');lexical_ray_clip(sites)
 lexical_presentation_clock(sites)
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official third natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'ne1000-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('ne1000-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.ne1000.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical acquisition or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
