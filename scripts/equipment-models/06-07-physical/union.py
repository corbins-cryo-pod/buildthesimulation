"""Focused current 06-07 Fluigent MFCS-EZ physical review documentary physical native proof, no actual optical acquisition or equipment process or hardware claim."""
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys,struct,zlib
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter,ImageChops
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/06-07/review/';ENTRY=ROOT+'index.html';DOC='mfcs-physical-doc-canvas'
SOURCE='ea0607b5bd644632c4807922ea4f41a2c666a87f';SOURCE_TREE='02829cf6bba9ef4b8cb785bf9bae5e789d3dbbb6'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-06-07-mfcs-physical-third-ea0607'
SCAN_RECEIPT={'positive':5,'negative':91};BROWSER_RECEIPT={'positive':10,'negative':42}
ASSETS=('physical','direct','history');POSE_KEYS=('left','right');ZERO={'left':0,'right':0};LEFT=dict(ZERO,left=1);RIGHT=dict(ZERO,right=1);BOTH=dict(LEFT,right=1)
DURATIONS={'left':1050,'right':1050}
PARTS=('shell','front','display','outlets','switches','left','right','rear','inlet','rocker','power','usb')
PARENTS={'display':'front','outlets':'front','switches':'front','left':'switches','right':'switches','inlet':'rear','rocker':'rear','power':'rear','usb':'rear'}
ASSET_TEXT=[('physical','Photo-informed dry reconstruction'),('direct','Exact original metric cabinet and detached ruler'),('history','Exact historical Crystal Palace reference')]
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

SOURCE_ASSET_PATHS={'/equipment/06-07/mfcs-ez-dormant.glb','/simulations/crystal-palace/working-models/06-07.glb.gz'}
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
 need(len(source['embedded'])==len(N['blobs'])==2,'exact two original source PNG native Blobs')
 out={}
 for e in source['embedded']:
  b=exact_embedded_png(e,N['blobs'],origin)
  data=base64.b64decode(b['base64'],validate=True);need(len(data)==e['bytes']and SHA(data)==e['sha256']and data[:8]==b'\x89PNG\r\n\x1a\n','exact historical image original bytes')
  with Image.open(io.BytesIO(data))as im:need(im.size==(e['width'],e['height']),'actual original source PNG dimensions')
  v=b['revocations'][0];need(v['blobURL']==b['blobURL']and v['documentURL']==b['documentURL']and b['ordinal']<v['ordinal']and b['ordinal']<b['resolvedOrdinal'],'actual original source Blob create/revoke custody')
  stack_vendor(b['stack'],'createObjectURL',R,dist,origin,T,ctx,graph);stack_vendor(v['stack'],'revokeObjectURL',R,dist,origin,T,ctx,graph)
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
def bitmap_vendor_check(N,source,R,dist,origin,T,ctx,graph):
 bitmap_decode_check(N,{'source':source},origin)
 for v in N['bitmaps']:
  url,line,col=stack_first(v['stack'],origin,'observeOriginalImageBitmap');seen=[q for q in T['scripts']if q['url']==url and q['isModule'] is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual current parsed native Three ImageBitmapLoader module')
  path,call=script_location(url,line,col,R,dist,origin,T,ctx,seen[0]['scriptId'])
  need(path.startswith('/_astro/three.core.') and call.startswith('createImageBitmap('),'actual immediate exact pinned vendor native ImageBitmap decode source site')
  exact_image_site(graph,'bitmap','createImageBitmap',path,line,col,dist)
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
 need(len(blobRequests)==2 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and two original PNGs transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 site_manifest_inventory(R,paths)
 need(paths.count(ENTRY)==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
CAPTIONS={k:('Press dry '+k+' cap','Release dry '+k+' cap') for k in POSE_KEYS}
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
  need(a['uuid'] and a['rootParent']==s['physical'] and a['parent']==(s['parts'][parent]['uuid'] if parent else s['physical']),'exact actual source component parent '+k)
 need(len({a['uuid']for a in s['parts'].values()})==len(PARTS),'all actual distinct source part identities')
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],True);d=source_pose(s['displayPose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and available(s['view'],s['asset'],E,p) and s['ownerMap']==E['counts']['physical']['meshes']==93 and set(s['roots'])==set(ASSETS) and len({v['uuid']for v in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible'] is (k==s['asset'])for k,v in s['roots'].items()),'exact current original and physical roots')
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
MFCS_PLAQUE_PROFILES={((1, 4), 'Front plain documentary manufacturer identity', 'FLUIGENT', 98): {'F': (0.8, 28), 'G': (0.8, 28), 'I': (0.8, 28), 'N': (0.8, 28), 'T': (0.8, 28)}, ((1, 5), 'Front plain documentary model identity', 'MFCS - EZ', 61): {'M': (0.8, 18), 'F': (0.8, 18), 'S': (0.8, 18), 'E': (0.8, 18), 'Z': (0.8, 18)}, ((2, 5, 3, 0), 'Rear documentary inactive rocker caption', 'OFF', 49): {'O': (0.90, 12), 'F': (0.8, 14)}, ((2, 8), 'Rear documentary nameplate', 'MFCS - EZ', 114): {'M': (0.8, 34), 'F': (0.8, 34), 'S': (0.8, 34), 'E': (0.8, 34), 'Z': (0.8, 34)}, ((2, 8), 'Rear documentary nameplate', 'DOCUMENTARY', 114): {'D': (0.8, 34), 'O': (0.89, 34), 'C': (0.8, 34), 'M': (0.8, 34), 'R': (0.8, 34), 'Y': (0.8, 34)}, ((2, 8), 'Rear documentary nameplate', 'NO SERIAL ASSIGNED', 114): {'O': (0.89, 34), 'S': (0.8, 34), 'R': (0.8, 34), 'A': (0.8, 34), 'D': (0.8, 34)}}
# Exact first native current source registered F paint phases: no generic shape relaxation.
MFCS_NATIVE_PLAQUE_PHASES=json.loads("[{\"scope\":[[1,4],\"Front plain documentary manufacturer identity\",\"FLUIGENT\",98,0],\"size\":[41,65],\"shaNative\":\"d14cf06e86942b302938b9082ca49b474260246a59cc6a2ae58d1afc0a01dbcb\",\"shaRef\":\"a2b6a217db4b46519ddc890c96472f2c083e495f7437ecab6dab0384b5d97467\",\"missing\":[13,38,39],\"residual\":[0,21]},{\"scope\":[[2,5,3,0],\"Rear documentary inactive rocker caption\",\"OFF\",49,1],\"size\":[23,33],\"shaNative\":\"6daa891f2f03006ea06e22d4e423d00f0ab74903c5319b6553091f4ab97c422b\",\"shaRef\":\"ec021fcb38c920883d4a2e6e47b8388dae8ca365b63f11acf34bccdd4af72600\",\"missing\":[],\"residual\":[0,19]},{\"scope\":[[2,5,3,0],\"Rear documentary inactive rocker caption\",\"OFF\",49,2],\"size\":[21,33],\"shaNative\":\"216942e414aea3716c72c0c55f241947eac69abb4bd818773812f3a088f3c665\",\"shaRef\":\"e2dfb84d91b3a9f6810f6c2765234e0a219c7a179924418a8a0eceb8239694f7\",\"missing\":[],\"residual\":[0,20]}]")
def mfcs_native_plaque_phase(a,b,scope):
 if scope is None:return None
 path,name,text,size,j=scope
 if text[j]!='F':return None
 for q in MFCS_NATIVE_PLAQUE_PHASES:
  if [list(path),name,text,size,j]!=q['scope'] or list(a.size)!=q['size'] or a.size!=b.size:continue
  if SHA(a.tobytes())==q['shaNative'] and SHA(b.tobytes())==q['shaRef']:return q
 return None
def source_plaque_counterform(a,b,scope):
 path,name,text,size,j=scope
 v=MFCS_PLAQUE_PROFILES.get((path,name,text,size),{}).get(text[j])
 if v is None:return
 floor,limit=v;A={i for i,z in enumerate(a.getdata())if z};B={i for i,z in enumerate(b.getdata())if z}
 need(A and B and len(A&B)/len(A|B)>=floor,'exact source physically owned registered documentary member silhouette '+text[j])
 nativePhase=mfcs_native_plaque_phase(a,b,scope)
 for index,(actual,reference) in enumerate(((a,b),(b,a))):
  residual=ImageChops.subtract(actual,reference.filter(ImageFilter.MaxFilter(3)));nres=sum(z!=0 for z in residual.getdata())
  need(nres<=limit or (nativePhase is not None and nativePhase['missing']==[] and nres==nativePhase['residual'][index]),'exact source registered reciprocal radius-one member core '+text[j])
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
 nativePhase=mfcs_native_plaque_phase(a,b,scope)
 need(regular or (nativePhase is not None and nativePhase['missing'] and missing==nativePhase['missing']),'source member signed continuous core under shared registration '+txt)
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
  need(len(g['labels'])==len(ex['labels'])==8,'exact native source eight plaque texture roster')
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
  # The exact current source commits the terminal motion and then issues
  # a second idle draw in that same callback. A stable snapshot therefore
  # owns that complete current source authority, never a precommit frame.
  # Explicit native loss/zero branches remain separately source-validated.
  need(frame['source']['ownerMap']==s['ownerMap'],'latest actual native rendered source exact independent current owner map')
  source_authority(frame['source'],s)
def flow_shape(f,r,scroll,controls=None,zero=False):
 need(type(f)is dict and set(f)=={'scroll','section','rows','owner','canvas','controls'}and f['scroll']==scroll and len(f['rows'])==2,'exact actual source upstream native row roster')
 rows=f['rows'];need(all(type(x)is dict and set(x)=={'id','tag','current','parentCurrent','rect','className','text'}and x['current']is x['parentCurrent']is True and type(x['text'])is str for x in [f['section'],*rows,f['owner'],f['canvas']]),'exact native direct source upstream ownership')
 need([(x['id'],x['tag'],x['className'])for x in rows]==FLOW_ROWS and f['section']['tag']=='SECTION'and f['section']['id']=='mfcs-physical-doc-section'and f['owner']['id']=='mfcs-physical-doc-frame'and f['owner']['className']==''and f['canvas']['id']==DOC and f['canvas']['tag']=='CANVAS','exact current source layout direct child identities')
 b=f['owner']['rect'];need(f['canvas']['rect']==r and all(rect(x['rect'])for x in [f['section'],*rows,f['owner']])and near([r['x'],r['y'],r['right']],[b['x']+1,b['y']+1,b['right']-1]) and (zero and r['height']==0 or not zero and near(r['bottom'],b['bottom']-1)),'actual source 1px frame border and current canvas relation')
 if controls is not None:need(f['controls']==controls,'actual source snapshot upstream controls exact')
 return True

def heading_check(l):
 h=l['heading'];w=l['root']['client'][0];need(h['current']is True and h['tag']=='H1'and h['text']=='Fluigent MFCS-EZ physical review' and rect(h['rect']) and 0<h['clientWidth']<=w and h['scrollWidth']<=h['clientWidth'] and h['rect']['x']>=0 and h['rect']['right']<=w and h['textRects']and all(rect(r)and r['x']>=0 and r['right']<=w for r in h['textRects']),'actual current shared source title and native Range no horizontal overflow')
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

FLOW_ROWS=[('', 'DIV', 'mfcs-toolbar'),('mfcs-physical-doc-views', 'DIV', 'mfcs-toolbar')]
class SourceDOM(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.labels=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='mfcs-physical-doc-label':need(len(d)==len(a),'exact source unique label HTML attributes');self.labels.append((t,d,list(self.stack)))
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
 need(t=='div'and len(cid)==1 and a=={'id':'mfcs-physical-doc-label','hidden':None,cid[0]:None}and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='mfcs-physical-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='mfcs-physical-doc-root','actual exact built source scope label and direct source ancestry')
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
 heading_check(l);hd=l['heading'];need(hd['current'] and hd['tag']=='H1' and hd['text']=='Fluigent MFCS-EZ physical review' and hd['scrollWidth']<=hd['clientWidth'] and all(v['x']>=hd['rect']['x']-.02 and v['right']<=hd['rect']['right']+.02 for v in hd['textRects']),'current source heading range containment')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE' and a['current'] and 'mfcs-physical-doc' in a['className'].split() and o['id']=='mfcs-physical-doc-frame' and o['current'] and d['id']==DOC and d['current'] and inside(o['rect'],a['rect'],.001),'exact source article and canvas owner')
 if not zero:need(rect(d['rect']) and inside(d['rect'],o['rect'],.001),'current source canvas containment')
 exact(c['rect'],d['rect'],'actual canvas CSS rectangle')
 fs=[f for f in N['frames'] if f['afterOrdinal']<q['ordinal']];need(fs and fs[-1]['ordinal']==g['lastFrame']==c['renderOrdinal'] and g['context']==1 and g['bad']==0 and g['nativeLost'] is c['nativeLost'],'exact current frame record')
 f=fs[-1]
 camera_check(c,s,f,zero,initial,reflow,E)
 b=q['controls'];sel=b['asset'];unavailable=zero or c['nativeLost'];need(sel['id']=='mfcs-physical-doc-asset' and sel['tag']=='SELECT' and sel['current'] and sel['value']==s['asset'] and [(o['value'],o['text']) for o in sel['options']]==ASSET_TEXT and all(o['disabled'] is False and o['selected'] is(o['value']==s['asset']) for o in sel['options']) and sel['disabled'] is unavailable,'current exact source SELECT')
 for k in DURATIONS:
  v=b[k];need(v['current'] and v['id']=='mfcs-physical-doc-'+k and v['tag']=='BUTTON' and v['disabled'] is(unavailable or s['asset']!='physical' or not admitted(s['pose'],k)) and v['text']==source_command_text(s['pose'],k),'actual exact source dry control '+k)
 need(b['reset']['current'] and b['reset']['id']=='mfcs-physical-doc-reset' and b['reset']['disabled'] is unavailable,'actual source reset readiness')
 need(b['labels']['current']and b['labels']['checked']is s['labelOn']and b['labels']['disabled']is unavailable,'canonical source floating label control')
 need([v['view']for v in b['views']]==list(E['views'])and all(v['current']and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or not available(v['view'],s['asset'],E,s['pose']))for v in b['views']),'canonical source view roster')
 if unavailable:need(b['status']==('Native graphics lost. Prior dry pose restored.'if c['nativeLost']else'Verified current model unavailable.'),'actual current source unavailable status')
 else:
  title={'physical':'Photo-informed dry Fluigent MFCS-EZ reconstruction','direct':'Exact original metric Fluigent MFCS-EZ','history':'Exact historical Crystal Palace reference'}[s['asset']]
  p=s['pose']
  want=title+' · '+('Left cap '+('pressed'if p['left']else'released')+' · Right cap '+('pressed'if p['right']else'released')+'. Unpowered; no process or acquired measurement.'if s['asset']=='physical'else'Source geometry shown unchanged and passive.')
  need(b['status']==want,'actual exact current documentary status')
 label=l['label'];need(label['current'] and label['parent']=='mfcs-physical-doc-frame' and label['checked'] is s['labelOn'],'current source label owner')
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
 translation=a['translation'];need(type(translation)is dict and set(translation)=={'line','column','endLine','endColumn','call','functionSha256','file'} and type(a['transforms'])is dict and set(a['transforms'])==set(POSE_KEYS) and all(a['transforms'][k]==translation for k in POSE_KEYS),'exact source same action-indexed retained cap translation span for both independent keys')
 need(translation['file']==sites[0]['file'] and all(type(translation[k])is int and translation[k]>=0 for k in ('line','column','endLine','endColumn')) and (translation['line'],translation['column'])<(translation['endLine'],translation['endColumn']) and re.fullmatch(r'[0-9a-f]{64}',translation['functionSha256']) and '.position.z=' in re.sub(r'\s+','',translation['call']),'exact current emitted source dry cap translation lexical owner and finite assignment')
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
def mfcs_motion_endpoint(actual,want,goal):
 # Source smoothstep can round to the exact endpoint one real frame
 # before elapsed equals duration. Only exact binary64 recomputation
 # (not the existing numeric near check) admits that endpoint.
 return actual!=goal or want==goal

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
  need(arm is hit is None and early['type']=='click'and early['id']=='mfcs-physical-doc-'+k and early['tag']=='BUTTON'and early['view']is None,'actual current exact source named dry control')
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
 elapsed=0;presented=None;prev=old;vals=[];wantVals=[];used=set();terminalDraw=None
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
  need(mfcs_motion_endpoint(q['displayPose'][j],want[j],goal[j]),'exact binary64 source preterminal displayed endpoint, never near-only goal')
  used.add(f['ordinal']);vals.append(q['displayPose'][j]);wantVals.append(want[j])
  if t==1:
   need(i==len(cs)-1 and after['motion']is None and after['moving']is False and after['pose']==after['displayPose']==goal,'actual source canonical terminal commit only after successful moving draw')
   terminalDraw=ff[1];need(terminalDraw['source']['moving']is False and terminalDraw['source']['motion']is None and terminalDraw['source']['pose']==goal,'actual source committed idle redraw in same native RAF callback');source_authority(terminalDraw['source'],after);source_authority(after,end)
  else:
   need(i<len(cs)-1 and motion_identity(after['motion'])==motion_identity(m) and after['motion']['presented']==ts and after['motion']['elapsed']==nextElapsed and after['pose']==p and near(after['displayPose'],want),'actual new presentation clock recorded only after successful current draw')
   need(mfcs_motion_endpoint(after['displayPose'][j],want[j],goal[j]),'exact source postpresentation rounded endpoint, never premature goal')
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
 need(terminalDraw is not None and elapsed==duration and len({v for v in vals if min(p[j],goal[j])<v<max(p[j],goal[j])})>=3 and vals[0]==p[j] and len(vals)==len(wantVals) and all(min(p[j],goal[j])<v<max(p[j],goal[j])or v==goal[j]and wantVals[i]==goal[j]for i,v in enumerate(vals[1:-1],1)if v!=p[j]) and all((v-u)*(goal[j]-p[j])>=-1e-10 for u,v in zip(vals,vals[1:])) and abs(vals[-1]-goal[j])<1e-9,'actual genuine distinct monotone intermediates and terminal source dry movement')
 need(cs[-1]['afterOrdinal']<z['ordinal'] and terminalDraw['afterOrdinal']<z['ordinal'],'actual terminal source callback completed before checkpoint')
 terminal=[f for f in interval(N,a,z,'frames')if terminalDraw['ordinal']<=f['ordinal'] and not f['source']['moving']]
 need(terminal and terminal[-1]['afterOrdinal']<z['ordinal'] and terminal[-1]['ordinal']==z['camera']['renderOrdinal'],'actual MFCS same source committed idle redraw before checkpoint')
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
 relevant=[e for e in rows if e['id']=='mfcs-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='mfcs-physical-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
  need(type(g['mappedImages'])is list and len(g['mappedImages'])=={'direct':0,'history':2,'physical':0}[asset],'actual exact mapped source receipt roster after native asset selection')
  if asset not in seen:seen[asset]=(src['active'],src['roots'][asset]['uuid'],g['mappedImages'])
  else:need(seen[asset]==(src['active'],src['roots'][asset]['uuid'],g['mappedImages']),'actual same original root, mapped material/map/bitmap ownership, raw decode identity and RGBA receipt after full native asset roundtrip')
 return True
def native_label_toggle(a,x,z,N):
 old=x['source'];new=z['source'];target=a['target'];need(type(target)is bool and old['labelOn']is not target and new['labelOn']is target and x['controls']['labels']['checked']is old['labelOn']and z['controls']['labels']['checked']is target and not x['controls']['labels']['disabled']and not z['controls']['labels']['disabled'],'actual native current source label checkbox preference')
 keys=tuple(k for k in SOURCE_AUTHORITY if k!='labelOn')
 need(all(old[k]==new[k]for k in keys)and old['selected']and old['anchor']and not old['moving'],'actual same selected source physical anchor and camera-only label change')
 rows=[q for q in interval(N,x,z,'events')if q['id']=='mfcs-physical-doc-labels'and q['type']in ('input','change')]
 need([(q['type'],q['stage'])for q in rows]==[('input','early'),('input','bubble'),('change','early'),('change','bubble')] and rows[0]['token']==rows[1]['token']!=rows[2]['token']==rows[3]['token'],'actual native source checkbox exact change lifecycle')
 for i,q in enumerate(rows):
  src=q['source'];need(q['trusted']is q['targetCurrent']is True and q['tag']=='INPUT'and q['phase']==(1 if i%2==0 else 3)and q['checked']is target and src['labelOn']is (target if i==3 else old['labelOn'])and all(src[k]==old[k]for k in keys),'actual checkbox only synchronously commits source preference at change')
 need(all(q['documentToken']==x['documentToken']==z['documentToken']and q['timeOrigin']==x['timeOrigin']==z['timeOrigin']and q['url']==x['url']==z['url']and q['writes']==0 for q in rows),'actual same current native label source document')
 fs=[f for f in interval(N,x,z,'frames')if f['source']['labelOn'] is target];need(fs and rows[2]['ordinal']<fs[0]['ordinal']<fs[0]['afterOrdinal']<rows[3]['ordinal'] and fs[0]['after']['draws']>fs[0]['before']['draws'],'actual source preference redraw before native completion')
 for f in interval(N,x,z,'frames'):
  src=new if f['source']['labelOn'] is target else old;source_authority(f['source'],src)
 need(a['name']==('labels-on' if target else 'labels-off') and old['asset']=='physical' and old['view']=='controls' and old['selected']=='Fixed dark unpowered display face' and x['layout']['label']['visible'] is (not target) and z['layout']['label']['visible'] is target and not interval(N,x,z,'arms'),'actual exact selected passive receiver visible→hidden and hidden→visible native label preference')
 X=x['camera'];Z=z['camera'];need(all(X[k]==Z[k]for k in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')) and all(abs(X['rect'][k]+X['scroll'][i]-Z['rect'][k]-Z['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))),'native label preference changes only visibility, same source camera and pure document scroll translation')
def mfcs_named_command_route(a,x,z,E):
 old=x['source'];end=z['source'];k=a['control'];goal=transition(old['pose'],k)
 need(available(old['view'],'physical',E,goal) and end['view']==old['view'] and end['pose']==goal and end['serial']==old['serial']+1,'actual source independent cap motion retains named camera and changes only one axis')
 return True
def action_check(a,x,z,G,N,E,sites,origin,used):
 k=a['kind'];need(x['ordinal']<z['ordinal']and x['writes']==z['writes']==0,'exact current native source action bracket no product storage')
 rows=interval(N,x,z,'events')
 if k=='ray':ray_check(a,x,z,G,N,E,sites,origin,used)
 elif k=='button':
  early=single_click(rows,'mfcs-physical-doc-'+a['control'])
  mfcs_named_command_route(a,x,z,E);motion_check(a['control'],x,z,N,early,E=E)
 elif k in ('view','reset'):
  target=a['target'];need(k!='reset' or target=='overview','exact source Reset view only')
  control='mfcs-physical-doc-reset' if k=='reset' else 'mfcs-physical-doc-view-'+target;eventView=None if k=='reset' else target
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
   v=pointer_pair(rows,a['point']);moves=[r for r in rows if r['stage']=='early'and r['type']=='pointermove'and r['id']==DOC and r['buttons']==1]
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
  need(old['asset']=='physical'and old['view']=='controls'and old['pose']==ZERO and a['mesh']=='Same retained dry left physical button cap' and old['selected']=='Fixed dark unpowered display face','exact current active cap focus retirement source')
  X,Z=x['camera'],z['camera'];need(all(X[f]==Z[f]for f in ('scene','camera','context','active','matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','backing','pixelRatio')),'actual native focus retirement retains exact source camera and backing')
  rr=X['rect'];px,py=a['point'];need(rr['x']<=px<rr['right'] and rr['y']<=py<rr['bottom'],'actual source held pointer in current native canvas')
  ray=oracle(['--ray'],dict(asset='physical',pose=old['pose'],view=old['view'],camera=X,width=rr['width'],height=rr['height'],x=px-rr['x'],y=py-rr['y']))
  need(ray==a['independentRay'] and ray['hit']['name']==a['mesh'] and ray['hit']['owner']=='switches' and ray['hit']['effectiveAction']=='left','actual source-derived active dry cap ray would trigger only a nonretired pointer')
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
ORIGINAL_PNGS=[('6443dc05ae2fa763984ea46237eaedd3c6449e75c7e854f96b6b1ad766d78be5',5104,661,105,'history','mesh_22',[55]),('39d6cbcfadda9ea9d48cdb46d4ddd4f365bbeb58d409da451276dbfbe277b0cf',6188,661,105,'history','mesh_23',[56])]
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
 # Current MFCS explicitly assigns the same clipping interval to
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
MFCS_SHADE_ROWS=[]
for _bank in ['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']:
 _d=json.loads(zlib.decompress(base64.b64decode(_bank,validate=True)))
 MFCS_SHADE_ROWS.extend(dict(_q,points=_d["blocks"][_q["block"]])for _q in _d["rows"])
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

# Finite actual source-shader witnesses, exact current source rows and pixels.
# Source clip and actual current native geometry remain independent. The
# 4x4 registered rays establish source footprint, not a GPU sample pattern.
def mfcs_shade_points(r,pt):
 x,y=pt;u=x+.5-math.floor(r['x']+.5);v=y+.5-math.floor(r['y']+.5)
 return [[x+.5-r['x'],y+.5-r['y']]]+[[u+dx,v+dy]for dx in (-.375,-.125,.125,.375)for dy in (-.375,-.125,.125,.375)]+[[u,v]]
def mfcs_peer_view(peer,name,x,g,row,allow_other_pose=False):
 if peer is None or name not in peer:return None
 i,b,z,h,root,viewport=peer[name]
 if not (i['name']==name and b['ordinal']<h['ordinal']<h['afterOrdinal']<z['ordinal'] and b['camera']==z['camera']==h['camera'] and b['source']==z['source']==h['source'] and b['layout']['label']==z['layout']['label'] and b['graphics']==z['graphics']):return None
 if b['documentToken']!=x['documentToken'] or b['timeOrigin']!=x['timeOrigin'] or b['url']!=x['url'] or b['writes']!=0:return None
 src=b['source'];old=x['source'];c=b['camera'];d=x['camera']
 if not all(src[k]==old[k]for k in ('asset','active','physical','ownerMap','roots','view','generation')) or src['moving'] or old['moving']:return None
 if not all(c[k]==d[k]for k in ('scene','camera','context','currentCanvas','matrix','projection','inverse','target','position','left','right','top','bottom','near','far','zoom','rect','backing','pixelRatio','nativeLost')):return None
 if not allow_other_pose and (src['pose']!=old['pose'] or h['meshes']!=g['meshes']):return None
 pr=next((v for v in h['meshes']if v['path']==row['path']),None)
 if pr!=row:return None
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes()
 if len(f)!=i['fullBytes'] or SHA(f)!=i['fullSha'] or len(m)!=i['modelBytes'] or SHA(m)!=i['modelSha']:return None
 with Image.open(io.BytesIO(f))as n,Image.open(io.BytesIO(m))as model:
  im=n.convert('RGB');mi=model.convert('RGB')
 if im.size!=tuple(viewport) or im.crop(tuple(i['clip'])).tobytes()!=mi.tobytes():return None
 L=b['layout']['label'];bg=None
 if L['visible']:
  native_label_members(L);bg,_=label_panel_pixels(im,L,b['theme']);label_raster(im,b)
 return dict(im=im,snapshot=b,rows={tuple(v['path']):v for v in h['meshes']},label=L,bg=bg)
def mfcs_label_intersects(label,pt,margin=0):
 if not label or not label['visible']:return False
 r=label['rect'];x,y=pt
 return x<r['right']+margin and x+1>r['x']-margin and y<r['bottom']+margin and y+1>r['y']-margin
def mfcs_shade_geometry_pixel(q,row,rays,V):
 # q stores a source-only registered geometric witness, not an observed
 # adaptive palette. Retain all source indexed/raw/rendered owner joins.
 if not opaque_row(row) or len(row['material'])!=1:return False
 if len(rays)!=18:return False
 normals=[];faces=[]
 for r in rays:
  a=r.get('hit');b=r.get('surface');c=r.get('renderSurface')
  if not a or not b or not c:return False
  if any(v['path']!=row['path'] or v['name']!=row['name'] or v['owner']!=row['owner'] or v['materialIndex']!=0 for v in (a,b,c)) or not(a['face']==b['face']==c['face']):return False
  if a['face'] not in q['faces'] or not near(a['rawWorldNormal'],a['worldNormal'],1e-8) or not all(near(v['rawWorldNormal'],a['rawWorldNormal'],1e-8) for v in (b,c)):return False
  if not num(r['renderDepth']) or not .002<=r['renderDepth']<=12:return False
  normals.append(a['rawWorldNormal']);faces.append(a['face'])
 if 'rawFace'in q and faces[0]!=q['rawFace'] or 'regFace'in q and faces[-1]!=q['regFace']:return False
 m=row['material'][0]
 if q.get('mode','flat')=='flat':
  if not all(near(n,q['normal'],1e-8)for n in normals):return False
  predicted=source_shader_rgb(m['color'],m['metalness'],m['roughness'],normals[-1],V)
 elif q.get('mode')=='center-dominant':
  if not (row['path']==[2,7,1] and q['point'] in ([141,435],[142,435]) and near(normals[0],q['normal'],1e-8) and near(normals[-1],q['normal'],1e-8) and len(q['normals'])==18 and all(near(n,v,1e-8)for n,v in zip(normals,q['normals'])) and sum(near(n,q['normal'],1e-8)for n in normals[1:-1])==sum(near(n,q['normal'],1e-8)for n in q['normals'][1:-1]) and sum(near(n,q['normal'],1e-8)for n in normals[1:-1])>=12):return False
  predicted=source_shader_rgb(m['color'],m['metalness'],m['roughness'],normals[-1],V)
 else:return False
 return list(predicted)==q['pred'] and distance(predicted,q['rgb'])<=1

def mfcs_exact_shade_pixel(q,pixel,row,rays,V,matte,peerVerified):
 return tuple(pixel)==tuple(q['rgb']) and tuple(pixel)!=tuple(matte) and (distance(pixel,matte)>3 or peerVerified is True) and mfcs_shade_geometry_pixel(q,row,rays,V)
def mfcs_shade_observed(q,pixel,matte,geometry,peerVerified):
 return geometry is True and tuple(pixel)==tuple(q['rgb']) and tuple(pixel)!=tuple(matte) and (distance(pixel,matte)>3 or peerVerified is True)
MFCS_SHADE_SOURCE_CACHE={}
def mfcs_shade_cache_key(q,src,c,peer=False):
 fields=('matrix','projection','inverse','position','target','left','right','top','bottom','near','far','zoom','rect','backing','pixelRatio')
 return (peer,id(q['points']),tuple(q['path']),src['active'],src['asset'],src['view'],json.dumps(src['pose'],sort_keys=True),json.dumps({k:c[k]for k in fields},sort_keys=True,separators=(',',':')))
def mfcs_shade_credits(im,x,g,peer,imageName):
 r=x['camera']['rect'];c=x['camera'];src=x['source'];matte=matte_rgb(x['theme']);currentRows={tuple(v['path']):v for v in g['meshes']};out=set()
 if src['asset']!='physical' or imageName is None:return out
 for q in MFCS_SHADE_ROWS:
  if q['image']!=imageName or q['rect']!=r or q['pose']!=src['pose'] or q['view']!=src['view'] or not near(q['V'],c['matrix'][8:11],1e-12):continue
  key=tuple(q['path']);row=currentRows.get(key)
  need(row is not None and row['name']==q['name'] and row['material']==[q['material']] and opaque_row(row),'exact current finite source shader owner/material row')
  pts=q['points'];P=[tuple(v['point'])for v in pts]
  need(len(P)==len(set(P)) and all(r['x']<=a<r['right'] and r['y']<=b<r['bottom'] for a,b in P),'exact finite source shade point roster')
  peers={}
  for n in q.get('peers',[]):
   peers[n['name']]=mfcs_peer_view(peer,n['name'],x,g,row,n.get('otherPose',False))
  # Identical source-only immutable pose, root, current rigid camera and
  # source witness table may share geometric proofs, never actual pixels.
  ck=mfcs_shade_cache_key(q,src,c)
  if ck not in MFCS_SHADE_SOURCE_CACHE:
   proofs=[]
   for k in range(0,len(P),256):
    chunk=P[k:k+256];request=[v for pt in chunk for v in mfcs_shade_points(r,pt)]
    rays=oracle(['--rays-normal'],dict(asset='physical',pose=src['pose'],view=src['view'],camera=c,width=r['width'],height=r['height'],points=request,raster=True))
    need(len(rays)==len(request),'exact complete finite source registered ray footprint')
    for j,pt in enumerate(chunk):
     rr=rays[18*j:18*j+18];proofs.append(all(raster_owner(a,currentRows,src,c)==key for a in rr) and mfcs_shade_geometry_pixel(pts[k+j],row,rr,c['matrix'][8:11]))
   MFCS_SHADE_SOURCE_CACHE[ck]=proofs
  proofs=MFCS_SHADE_SOURCE_CACHE[ck];peerGeo={}
  for spec in q.get('peers',[]):
   rec=peers[spec['name']]
   if rec is not None and spec.get('otherPose',False) and spec['mode']!='occluded':
    ps=rec['snapshot'];pc=ps['camera'];g0=ps['source'];pck=mfcs_shade_cache_key(q,g0,pc,True)
    if pck not in MFCS_SHADE_SOURCE_CACHE:
     pp=[]
     for k in range(0,len(P),256):
      chunk=P[k:k+256];request0=[v for pt in chunk for v in mfcs_shade_points(pc['rect'],pt)]
      rr=oracle(['--rays'],dict(asset='physical',pose=g0['pose'],view=g0['view'],camera=pc,width=pc['rect']['width'],height=pc['rect']['height'],points=request0,raster=True));need(len(rr)==len(request0),'exact current legal source peer registered ray footprint')
      pp.extend(all(raster_owner(v,rec['rows'],g0,pc)==key for v in rr[18*j:18*j+18])for j in range(len(chunk)))
     MFCS_SHADE_SOURCE_CACHE[pck]=pp
    peerGeo[spec['name']]=MFCS_SHADE_SOURCE_CACHE[pck]
  for j,pt in enumerate(P):
    rowPoint=pts[j];pixel=im.getpixel(pt)
    if mfcs_label_intersects(x['layout']['label'],pt):continue
    if not proofs[j]:continue
    peerVerified=False;peerRules=True
    for spec in q.get('peers',[]):
     rec=peers[spec['name']]
     if rec is None:peerRules=False;break
     peerColor=rec['im'].getpixel(pt);label=rec['label'];ps=rec['snapshot'];g0=ps['source']
     if spec['mode'] in ('occluded','per-point'):
      covered=mfcs_label_intersects(label,pt)
      if covered is not rowPoint.get('peerCovered') or tuple(peerColor)!=tuple(rowPoint['peerRGB']):peerRules=False;break
      if covered:
       if not(label['visible'] and label['text']==spec['label'] and g0['selected']==spec['label']):peerRules=False;break
       # Exact native label-panel/text pixel; never material evidence.
       continue
      if spec['mode']=='occluded' or tuple(peerColor)!=tuple(rowPoint['rgb']):peerRules=False;break
     elif mfcs_label_intersects(label,pt,4) or tuple(peerColor)!=tuple(rowPoint['rgb']):peerRules=False;break
     if spec.get('otherPose',False):
      # An exact legal other dry pose is source-independent at this stationary
      # row; check the current peer through its own actual clipped camera.
      if not peerGeo[spec['name']][j]:peerRules=False;break
     if ps['theme']=='light':peerVerified=True
    if not peerRules:continue
    if mfcs_shade_observed(rowPoint,pixel,matte,proofs[j],peerVerified):out.add((pt,key))
 return out
def mfcs_material_at(im,pt,row,matte,source,credits):
 pixel=im.getpixel(pt)
 return material_color(pixel,row,matte,source) or (tuple(pixel)!=tuple(matte) and (pt,tuple(row['path'])) in credits)


def source_bridge_proof(im,stable,source,c,r,label,matte,rows,peer=None,credits=frozenset()):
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
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(raster_owner(rays[i],rows,source,c)==tuple(row['path'])for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(color,matte)<=3 and (p,tuple(row['path'])) not in credits for p,color in zip(path,colors)]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(mfcs_material_at(im,p,row,matte,source,credits)for p,color in zip(path,colors))>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[(p,im.getpixel(p),i)for p,i in side if raster_owner(rays[i],rows,source,c)==tuple(row['path'])];crossPixels+=len(cross)
  if cross:need(sum(mfcs_material_at(im,p,row,matte,source,credits)for p,color,i in cross)>=math.ceil(.85*len(cross))and sum(distance(color,matte)<=3 and (p,tuple(row['path'])) not in credits for p,color,i in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
 return eligible,pixels,crossPixels
# Exact whole matched source cameras preserve the original historic datum
# .76m above the new grounded instrument. Sparse native source silhouette
# uses a fixed denser grid and a source-only lattice footprint for foreground
# sectors, never the observed image or observed successful foreground bbox.
SPARSE_WHOLE={('physical','overview'),('direct','overview'),('direct','front'),('history','overview'),('history','front')}
def sparse_whole(s):return (s['asset'],s['view'])in SPARSE_WHOLE
def raster_grid(r,s):
 key=(s['asset'],s['view'])
 if key==('history','front'):return (81,61)
 if key==('history','overview'):return (61,45)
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
def raster_proof(im,clip,x,g,peer=None,imageName=None):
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
 rows={tuple(z['path']):z for z in g['meshes']};credits=mfcs_shade_credits(im,x,g,peer,imageName)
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
    if all(mfcs_material_at(im,pt,z,matte,s,credits)for pt in P)and sum(mfcs_material_at(im,(P[0][0]+dx,P[0][1]+dy),z,matte,s,credits)for dx in range(-2,3)for dy in range(-2,3))>=21:goodHit+=1;owners.add(z['name']);goodRows[(ix,iy)]=z['name'];densePixels+=25;denseGroups+=1
 need(goodMiss>=math.ceil(.90*miss)and len(seenMiss)>=min(2,len(possibleMiss)),'reciprocal independent source no-hit matte, distributed current actual negative space wherever source predicts it')
 if miss==0:need(hit>=len(groups)*.40,'source-filled view has independent stable opaque projection')
 need(hit==len(stable) and goodHit==len(goodRows) and owners==set(goodRows.values()),'actual complete source foreground row accounting');foreground_coverage(stable,goodRows,s,nx,ny)
 area=im.crop(tuple(clip));n=area.width*area.height;back=sum(distance(p,matte)<=3 for p in area.getdata());fore=sum(distance(p,matte)>3 for p in area.getdata());need(back/n>=.55*goodMiss/len(mg) and fore/n>=.55*goodHit/len(groups),'actual source distributed matte and foreground area, not sparse ray markers')
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte,rows,peer,credits)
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
MFCS_SELECTED=('Fixed dark unpowered display face', 'Same retained dry left physical button cap', 'Same retained dry right physical button cap', 'Same retained photographed white faceted passive closure 3', 'Rear round interface actual black retaining lip', 'Rear metal inlet narrow passive cylindrical relief', 'Rear black fixed slightly angled rocker face', 'Rear square source visible inactive pale internal tongue')
MFCS_MEMBER_PROFILES={'h':(.84,.14,.14),'1':(.84,.14,.14),'k':(.82,.13,.16),'0':(.90,.12,.12),'y':(.79,.15,.15),'7':(.80,.17,.17),'4':(.80,.17,.17),'P':(.75,.19,.19),'s':(.80,.16,.16),'v':(.73,.20,.20),'c':(.77,.18,.18),'n':(.76,.18,.18),'l':(.76,.18,.18),'S':(.81,.16,.15),'g':(.83,.14,.14),'u':(.73,.20,.20),'p':(.74,.18,.18),'2':(.83,.14,.14),'5':(.82,.14,.14),'q':(.82,.14,.14),'F':(.82,.14,.14),'o':(.84,.15,.15),'w':(.73,.20,.20),'j':(.77,.18,.18),'f':(.76,.18,.18),'x':(.77,.18,.18)}
CURRENT_FLOATING_SIGNED={(name,j,c):MFCS_MEMBER_PROFILES[c] for name in MFCS_SELECTED for j,c in enumerate(name) if c in MFCS_MEMBER_PROFILES}
MFCS_LEADING_R=tuple((name,0,'R')for name in MFCS_SELECTED if name.startswith('R'))
for scope in MFCS_LEADING_R:CURRENT_FLOATING_SIGNED[scope]=(.85,.13,.13)
# Exact current seven finite confusion profiles above additionally distinguish
# same-slot k/h, 0/O, y/v, S/5, o/a, 7/1 and 4/A against authentic prior
# 15.04px companion native glyphs and full current source modeled phase masks.
# Exact current selected source texts only. Prior authentic native same-font
# companion census 353 e / 118 l / 50 b verified these signed counterforms.
MFCS_COUNTERFORMS={(text,i,c):c for text in MFCS_SELECTED for i,c in enumerate(text)if c in ('e','l','b','h','q')}
def selected_counterform(scope,aa,mm):
 if scope in MFCS_LEADING_R:return sum(9*y+x in aa for y in (7,8)for x in range(5,9))>=3
 c=MFCS_COUNTERFORMS.get(scope)
 if c=='e':return sum(9*y+x in aa for y in range(3,6)for x in range(3,6))>=4
 if c=='b':return sum(9*y+x in aa for y in range(7,9)for x in range(3,6))>=4
 if c=='l':return all(sum(9*y+x in aa for x in range(9))>=5 for y in range(9)) and all(any(mm.getpixel((x,y))for x in range(mm.width))for y in range(mm.height))
 if c=='h':return sum(9*y+x in aa for y in (7,8)for x in (3,4,5))<=2
 if c=='q':return sum(9*y+x in aa for y in (6,7,8)for x in range(6))<=1 and sum(9*y+x in aa for y in (6,7,8)for x in (6,7,8))>=7
 return True
def mfcs_lowercase_l_raw(cov,w,h):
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
# Exact native bounded selected source member paint phases from first retained capture.
# Raw RGB and independently registered pinned-font shape both required. No other source slot.
MFCS_NATIVE_FLOAT_PHASES=json.loads("[{\"scope\":[\"Rear round interface actual black retaining lip\",36,\"t\"],\"theme\":\"light\",\"shape\":[4,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.84,0.1,0.16],\"rgbSHA\":\"db5fd517d8f94c1810b95e7cc7f77bb477edf1f61709eac2e2c2e99f11895e73\",\"candidate\":{\"threshold\":0.26,\"trim\":[0,1],\"ref\":1,\"shape\":[3,9],\"maskSHA\":\"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656\",\"score\":0.8181818181818182,\"missing\":0.05263157894736842,\"extra\":0.14285714285714285,\"counterform\":true,\"grid\":[3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80],\"refGrid\":[3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79]}},{\"scope\":[\"Rear round interface actual black retaining lip\",37,\"a\"],\"theme\":\"light\",\"shape\":[9,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.9,0.1,0.1],\"rgbSHA\":\"12e0188e6b26970603e91f482b4a1a91bdb5d1be5fdcc22ab8ff149a1afee7bf\",\"candidate\":{\"threshold\":0.26,\"trim\":[1,0],\"ref\":1,\"shape\":[7,7],\"maskSHA\":\"f27ff015a7527a8d54ad9a9f23e2230f4c09c34d04e51517623e87aee379e6eb\",\"score\":0.8933333333333333,\"missing\":0.014705882352941176,\"extra\":0.0945945945945946,\"counterform\":true,\"grid\":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,39,42,43,44,45,46,47,48,50,51,52,53,55,56,57,58,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[2,3,4,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,58,59,60,61,62,64,65,66,67,68,69,70,71,74,75,76,78,79,80]}},{\"scope\":[\"Fixed dark unpowered display face\",21,\"d\"],\"theme\":\"dark\",\"shape\":[9,18],\"ink\":[238,233,216],\"bg\":[39,41,37],\"profile\":[0.9,0.12,0.12],\"rgbSHA\":\"331e53e9742507bbb2223d90b7dde72701cfc17ed2d7a4587565c7f4a74812c7\",\"candidate\":{\"threshold\":0.42,\"trim\":[0,0],\"ref\":2,\"shape\":[7,11],\"maskSHA\":\"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3\",\"score\":0.8983050847457628,\"missing\":0.03636363636363636,\"extra\":0.07017543859649122,\"counterform\":true,\"grid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80]}},{\"scope\":[\"Fixed dark unpowered display face\",21,\"d\"],\"theme\":\"dark\",\"shape\":[9,18],\"ink\":[238,233,216],\"bg\":[39,41,37],\"profile\":[0.9,0.12,0.12],\"rgbSHA\":\"ad4dee980836af08b1d1bb96a2b26e7506abca5ebe8f73956f48b418bf8376a5\",\"candidate\":{\"threshold\":0.42,\"trim\":[0,0],\"ref\":2,\"shape\":[7,11],\"maskSHA\":\"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3\",\"score\":0.8983050847457628,\"missing\":0.03636363636363636,\"extra\":0.07017543859649122,\"counterform\":true,\"grid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80]}},{\"scope\":[\"Same retained photographed white faceted passive closure 3\",37,\"t\"],\"theme\":\"light\",\"shape\":[4,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.84,0.1,0.16],\"rgbSHA\":\"04129cc18b5d9a583a548b3853e204016e46cc2696d8148e664a4ea68104cd43\",\"candidate\":{\"threshold\":0.26,\"trim\":[0,1],\"ref\":1,\"shape\":[3,9],\"maskSHA\":\"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656\",\"score\":0.8181818181818182,\"missing\":0.05263157894736842,\"extra\":0.14285714285714285,\"counterform\":true,\"grid\":[3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80],\"refGrid\":[3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79]}}]")
def mfcs_native_float_phase(scope,region,size,target,bg,profile,threshold,ltrim,rtrim,vi,mm,aa,bb,score,missing,extra):
 if scope is None or size!=15.04 or scope[2] not in ('t','a','d'):return False
 for q in MFCS_NATIVE_FLOAT_PHASES:
  if list(scope)!=q['scope'] or list(region.size)!=q['shape'] or list(target)!=q['ink'] or list(bg)!=q['bg'] or list(profile)!=q['profile']:continue
  c=q['candidate']
  if threshold!=c['threshold'] or [ltrim,rtrim]!=c['trim'] or vi!=c['ref'] or list(mm.size)!=c['shape']:continue
  if sorted(aa)!=c['grid'] or sorted(bb)!=c['refGrid'] or score!=c['score'] or missing!=c['missing'] or extra!=c['extra']:continue
  if SHA(region.tobytes())==q['rgbSHA'] and SHA(mm.tobytes())==c['maskSHA'] and selected_counterform(scope,aa,mm):return True
 return False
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
 if profile is not None or source_scope in MFCS_COUNTERFORMS:need(size==15.04 and text==source_scope[2] and font=='twentieth','exact current source glyph size/member')
 if MFCS_COUNTERFORMS.get(source_scope)=='l' and not mfcs_lowercase_l_raw(cov,region.width,region.height):return 'source-untrimmed-l-stem',0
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
      currentMissing=len(bb-aa)/len(bb);currentExtra=len(aa-bb)/len(aa)
      currentSigned=score>=floor and currentMissing<=missing and currentExtra<=extra and selected_counterform(source_scope,aa,mm)
      signed|=currentSigned or (not currentSigned and mfcs_native_float_phase(source_scope,region,size,target,bg,profile,threshold,ltrim,rtrim,vi,mm,aa,bb,score,currentMissing,currentExtra))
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
  if scope in CURRENT_FLOATING_SIGNED or scope in MFCS_COUNTERFORMS:need(l['nodes']==[l['text']] and m['node']==0 and m['start']==index and m['end']==index+1 and l['text'][index]==m['char'],'exact current source selected label member ranges')
  ink_support(im,box,m['char'],'twentieth',size,col,bg,source_scope=scope);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_STATES={
'light-physical-overview':('physical','overview',ZERO),
'light-physical-instrument':('physical','instrument',ZERO),
'light-physical-controls':('physical','controls',ZERO),
'light-physical-left':('physical','controls',LEFT),
'light-physical-both':('physical','controls',BOTH),
'light-physical-right':('physical','controls',RIGHT),
'light-physical-outputs':('physical','outputs',ZERO),
'light-physical-rearDetail':('physical','rearDetail',ZERO),
'light-physical-inlet':('physical','inlet',ZERO),
'light-physical-switch':('physical','switch',ZERO),
'light-physical-usb':('physical','usb',ZERO),
'light-original-direct':('direct','overview',ZERO),
'light-original-direct-front':('direct','front',ZERO),
'light-original-history':('history','overview',ZERO),
'light-original-history-front':('history','front',ZERO),
'dark-physical-overview':('physical','overview',ZERO),
'dark-physical-instrument':('physical','instrument',ZERO),
'dark-physical-controls':('physical','controls',ZERO),
'dark-physical-right':('physical','controls',RIGHT),
'dark-physical-both':('physical','controls',BOTH),
'dark-physical-left':('physical','controls',LEFT),
'dark-physical-outputs':('physical','outputs',ZERO),
'dark-physical-rearDetail':('physical','rearDetail',ZERO),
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
  counts=raster_proof(im,clip,x,g,paired,i['name']);counts['glyphs']=label_raster(im,x)
 s=x['source'];need((s['asset'],s['view'],s['pose'])==IMAGE_STATES[i['name']],'actual exact named source asset, view and dry posture')
 if i['name']in('light-physical-controls','dark-physical-controls','light-physical-left','light-physical-both','light-physical-outputs','light-physical-inlet'):need(counts['glyphs']>0,'actual selected passive source label pixels')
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

def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 19$',s,re.M)and re.search(r'^# pass 19$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 19 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-06-07-mfcs-physical-native.yml']+['scripts/equipment-models/06-07-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 need(C['schema']=='bts.mfcs.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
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
 target={'passive-display': ('display', 'Fixed dark unpowered display face', None), 'native-left-press': ('switches', 'Same retained dry left physical button cap', 'left'), 'native-right-press': ('switches', 'Same retained dry right physical button cap', 'right'), 'passive-output': ('outlets', 'Same retained photographed white faceted passive closure 3', None), 'passive-power': ('power', 'Rear round interface actual black retaining lip', None), 'passive-inlet': ('inlet', 'Rear metal inlet narrow passive cylindrical relief', None), 'passive-rocker': ('rocker', 'Rear black fixed slightly angled rocker face', None), 'passive-usb': ('usb', 'Rear square source visible inactive pale internal tongue', None), 'dark-passive-display': ('display', 'Fixed dark unpowered display face', None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'complete actual nine exact source owner rays')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('light-left-release','left'),('light-right-release','right'),('dark-right-press','right'),('dark-left-press','left'),('dark-right-release','right'),('dark-left-release','left')] and [(a['name'],a['target'])for a in A if a['kind']=='asset']==ASSET_VISITS,'complete exact independent dry cap actions and original native asset controls')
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
 plan='light-overview light-instrument passive-display-view passive-display'.split()
 if case=='desktop':plan+=['labels-off','labels-on','focus-retire']
 plan+='native-left-press native-right-press light-left-release light-right-release passive-output-view passive-output passive-power-view passive-power passive-inlet-view passive-inlet passive-rocker-view passive-rocker passive-usb-view passive-usb'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview direct-front original-history history-overview history-front first-return-physical revisit-direct revisit-history return-physical site-dark dark-overview dark-instrument dark-passive-display-view dark-passive-display dark-right-press dark-left-press dark-right-release dark-left-release dark-outputs-view dark-rear-view terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan and [(a['name'],a['target'])for a in A if a['kind']=='reset']==([('restore-overview','overview')]if case=='desktop'else[])+[('terminal-view','overview')],'exact complete ordered current native source action plan and actual Reset button')
 selectRows=[e for e in N['events']if e['id']=='mfcs-physical-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==48 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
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
 counts=[];images={i['name']:i for i in I};peerDocs={i['name']:(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport)for i in I}
 for i in I:
  usedG.add(i['geometry']);counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport,peerDocs))
 need(len(mapHistory)==2 and len({v[3]for v in mapHistory.values()})==2 and {v[3]for v in mapHistory.values()}=={v['id']for v in N['bitmaps']} and not ({v[1]for v in mapHistory.values()} & {v[1]for v in paintIDs.values()}) and not ({v[2]for v in mapHistory.values()} & {v[2]for v in paintIDs.values()}),'exact both mapped original native Bitmap/material/texture owners consumed; no physical plaque identity alias')
 need(usedG==set(G)and len(paintIDs)==8 and {v[0]for v in paintIDs.values()}=={r['id']for r in N['paints']} and len({v[1]for v in paintIDs.values()})==len({v[2]for v in paintIDs.values()})==8 and len(used)==len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and not N['staleRayArms'],'all current native source geometry/caution paint and ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 progress=[];usedS=set()
 for a in [*A,*I]:
  x,z=S[a['before']],S[a['after']];progress.append((x['ordinal'],z['ordinal']));usedS.update((a['before'],a['after']))
  if 'held'in a:usedS.add(a['held'])
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed actual source action and visual chronology')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)


FIRST_RUN=53280506226;FIRST_HEAD='61acaef17f4e3aa484d75fb9844ef498e33c4530';FIRST_TREE='6bd42aa3821cb3e0d5ab677805017a792911f3de';FIRST_BRANCH='equipment/qa-06-07-mfcs-physical-first-ea0607'
FIRST_EXPECTED=json.loads("{\"run\":{\"id\":53280506226,\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\",\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-06-07-mfcs-physical-native.yml\",\"workflow_id\":477655695},\"jobs\":[{\"id\":165001905903,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53280506226,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165001905494,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53280506226,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165001905960,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53280506226,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165001905813,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53280506226,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact first natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165003725150,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53280506226,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Exact current first natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":13},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":14},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":26},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":28},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":29}]}],\"artifacts\":[{\"id\":18459590033,\"name\":\"mfcs-physical-desktop\",\"size_in_bytes\":4875849,\"digest\":\"sha256:a575143cf21143d35d22b00a62efe32e07a9c70b08c795f6b598cc21bc563c8f\",\"expired\":false,\"workflow_run\":{\"id\":53280506226,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\"}},{\"id\":18458678297,\"name\":\"mfcs-physical-narrow_320\",\"size_in_bytes\":3388622,\"digest\":\"sha256:21f031b824f8e40ccd4f3e588ab18f235829cd910e57e2891a9875ee0838a7bb\",\"expired\":false,\"workflow_run\":{\"id\":53280506226,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\"}},{\"id\":18458628462,\"name\":\"mfcs-physical-narrow_390\",\"size_in_bytes\":3564956,\"digest\":\"sha256:db9dfd3acd701391091e9b9c26af74431d3e5d74e9dfdf230e414523f92ffa75\",\"expired\":false,\"workflow_run\":{\"id\":53280506226,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\"}},{\"id\":18459535638,\"name\":\"mfcs-physical-narrow_768\",\"size_in_bytes\":4410028,\"digest\":\"sha256:d909a067ec1b7d29efd986d90c78cb7a25e9b3cdf370d834698dd7eb615baffa\",\"expired\":false,\"workflow_run\":{\"id\":53280506226,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\"}},{\"id\":18458058889,\"name\":\"mfcs-physical-strict-union\",\"size_in_bytes\":974036,\"digest\":\"sha256:7474d22c56d3df26d270cded1172d99e44dec0777fe75fa1e7a0b190e1fb10f1\",\"expired\":false,\"workflow_run\":{\"id\":53280506226,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-first-ea0607\",\"head_sha\":\"61acaef17f4e3aa484d75fb9844ef498e33c4530\"}}]}")
FIRST_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.V6DwbTkX.css\":[2410,\"8feef4b023ccb715c8ac6c4e042505c98b0e33b31b1be2e2dd3bcfc92c70485a\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.BATN94UX.js\":[35419,\"d5071e1e26a6acce570654be59196765f66df1ed1806a256da48acea893b9f8c\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/06-07/mfcs-ez-dormant.glb\":[53448,\"557ea9c634e3ce8d3ce0c0ca981fbd5cd11f28e3e7b0f847771ae58ebacec270\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/06-07.glb.gz\":[24403,\"d54e2c5c117204e18dc16d175127b1f312f2fbbe00acbfd83ccedf4e17b94abf\"],\"published/simulations/equipment/06-07/review/index.html\":[15005,\"cb1417ef3bca67f4743ee3f0c64e13e9e204a46e591c6d1f75535bd8d7366daf\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
FIRST_MARK=dict(run=FIRST_RUN,head=FIRST_HEAD,branch=FIRST_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=FIRST_TREE,conclusion='failure',captureGreen=4,captureRed=0,strictRed=True,strictFailedStep=13,artifacts=5)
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
 need(len(names)==len(set(names))==(62 if strict else 113)and set(names)==expected,'exact first historical complete native capture/failed strict raw ZIP roster')
def first_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==FIRST_HEAD and status==dict(case=case,revision=FIRST_HEAD,error=None,pageerrors=[]),'exact first historical genuine completed native capture')
 need(len(C['snapshots'])==(148 if desktop else 127) and len(C['geometry'])==(57 if desktop else 53)and len(C['actions'])==(50 if desktop else 40)and [x['name']for x in C['images']]==IMAGE_NAMES,'exact first actual native source snapshot/geometry/action/image roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==9 and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==8 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==2 and len(N['rafRequests'])==len(N['rafCallbacks'])=={'desktop':70,'narrow_320':233,'narrow_390':184,'narrow_768':116}[case],'exact first genuine complete native source ray/digest/paint and two embedded image receipts')
 need(all(len(T[k])==28 for k in ('requests','responses','finished','bodies','serverBodies'))and set(T['requests'])==set(T['responses'])==set(T['finished'])==set(T['bodies'])==set(T['serverBodies'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact first complete native request/response/body roster')
 return True
def first_raw(root,common,metadata_root=None):
 import zipfile
 meta=root if metadata_root is None else metadata_root
 need(first_meta_values(read(meta/'run.json'),read(meta/'jobs.json'),read(meta/'artifacts.json'))==FIRST_MARK,'exact immutable first official RED metadata')
 need({p.name for p in root.glob('*.zip')}=={q['name']+'.zip'for q in FIRST_EXPECTED['artifacts']},'exact immutable first five original ZIPs')
 now=read(common/'lineage.json')
 for q in FIRST_EXPECTED['artifacts']:
  raw=(root/(q['name']+'.zip')).read_bytes();need(len(raw)==q['size_in_bytes']and 'sha256:'+SHA(raw)==q['digest'],'exact original first raw ZIP '+q['name'])
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   strict=q['name']=='mfcs-physical-strict-union';ns=z.namelist();need(z.testzip()is None,'exact first raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');first_members(ns,manifest,strict)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=FIRST_HEAD,qaTree=FIRST_TREE,qaPaths=now['qaPaths']),'exact first frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source/compiled graph and helper receipts '+n)
   need(rz('browser-selftest.json')=={'positive':8,'negative':34},'exact prior first native browser receipt separate from corrected current focus producer')
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact first original emitted module body '+n)
   for n,(size,sha) in FIRST_PUBLISHED.items():
    b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old first independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':1042,'negative':1714},'exact first dual runtimes and prospective old checker receipt')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 19$',t,re.M)and re.search(r'^# pass 19$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact first old source successful TAP')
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
    case=q['name'].removeprefix('mfcs-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(FIRST_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==FIRST_HEAD and runner['GITHUB_REF']=='refs/heads/'+FIRST_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact first immutable complete runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=FIRST_HEAD,ref='refs/heads/'+FIRST_BRANCH),'exact first original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact first original complete capture inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact first original inventory body '+n)
    C=rz('capture.json');need(z.read('browser.log')==b''and first_complete(C,rz('status.json'),case),'exact first genuine completed source browser capture')
    embedded=rz('oracle.json')['source']['embedded'];need(len(embedded)==2 and all(x['asset']=='history' and x['mimeType']=='image/png' and len(base64.b64decode(x['base64'],validate=True))==x['bytes'] and SHA(base64.b64decode(x['base64'],validate=True))==x['sha256'] for x in embedded),'exact first historical source two embedded PNG bodies');embeddedPaths={'source-embedded-png-'+x['sha256']:(x['bytes'],x['sha256']) for x in embedded}
    T=C['transport'];seen=set()
    for k,v in T['serverBodies'].items():
     b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact first native/server source body receipt')
     p=v['path'];need(p not in seen,'exact first distinct current source resources');seen.add(p)
     if p in embeddedPaths:need(embeddedPaths[p]==(v['bytes'],v['sha256']),'exact first original embedded PNG transport body')
     else:need(p.startswith('/') and 'published'+p in FIRST_PUBLISHED and list(FIRST_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact first actual source publish body')
    need(seen=={p.removeprefix('published')for p in FIRST_PUBLISHED}|set(embeddedPaths),'exact first complete independently recovered source transport')
    for i in C['images']:
     f=z.read(i['full']);m=z.read(i['model']);need(i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png'and (len(f),SHA(f),len(m),SHA(m))==(i['fullBytes'],i['fullSha'],i['modelBytes'],i['modelSha']),'exact first old native image raw full/crop receipt')
 return FIRST_MARK

SECOND_RUN=53287303959;SECOND_HEAD='ca02ac6e8cd692fad95fdf5d115b5c0dda39a759';SECOND_TREE='964b9a1e8f9839e50116b267bc221114dfb455a9';SECOND_BRANCH='equipment/qa-06-07-mfcs-physical-second-ea0607'
SECOND_EXPECTED=json.loads("{\"run\":{\"id\":53287303959,\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\",\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"status\":\"completed\",\"conclusion\":\"failure\",\"event\":\"push\",\"run_attempt\":1,\"path\":\".github/workflows/equipment-06-07-mfcs-physical-native.yml\",\"workflow_id\":477655695},\"jobs\":[{\"id\":165023571361,\"name\":\"capture (desktop)\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53287303959,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165023571373,\"name\":\"capture (narrow_320)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53287303959,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165023571459,\"name\":\"capture (narrow_390)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53287303959,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165023571212,\"name\":\"capture (narrow_768)\",\"status\":\"completed\",\"conclusion\":\"success\",\"run_id\":53287303959,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Exact second natural isolated source QA push\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Actual native browser prerequisites and producer/verifier modeled boundaries\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Genuine native physical reconstruction and source dry inspection controls\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Exact complete native artifact file/member inventory\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":23},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":24},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":25},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":26},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":27}]},{\"id\":165025595211,\"name\":\"strict-union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"run_id\":53287303959,\"steps\":[{\"name\":\"Set up job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":1},{\"name\":\"Initialize current independent strict artifact\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":2},{\"name\":\"Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":3},{\"name\":\"Exact approved Fluigent MFCS-EZ source and additive focused QA ancestry\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":4},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":5},{\"name\":\"Pinned Node 22 source and physical oracle\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":6},{\"name\":\"Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":7},{\"name\":\"Pinned Node 24 exact standard production current build\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":8},{\"name\":\"Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":9},{\"name\":\"Independently modeled and exact current union prerequisites\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":10},{\"name\":\"Run actions/download-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":11},{\"name\":\"Preserve immutable first official native RED and original raw evidence\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":12},{\"name\":\"Retain exact independently built current requested resource bodies\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":13},{\"name\":\"Exact current second natural four-case physical union\",\"status\":\"completed\",\"conclusion\":\"failure\",\"number\":14},{\"name\":\"Run actions/upload-artifact@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":15},{\"name\":\"Post Run actions/setup-python@v5\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":27},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":28},{\"name\":\"Post Run actions/setup-node@v4\",\"status\":\"completed\",\"conclusion\":\"skipped\",\"number\":29},{\"name\":\"Post Run actions/checkout@v4\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":30},{\"name\":\"Complete job\",\"status\":\"completed\",\"conclusion\":\"success\",\"number\":31}]}],\"artifacts\":[{\"id\":18461528628,\"name\":\"mfcs-physical-desktop\",\"size_in_bytes\":839748,\"digest\":\"sha256:1153bbfb9e3f19c9078a5c37655b2ed5a768775acefc08eaf098cb9538f30b4a\",\"expired\":false,\"workflow_run\":{\"id\":53287303959,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\"}},{\"id\":18461487016,\"name\":\"mfcs-physical-narrow_320\",\"size_in_bytes\":3408900,\"digest\":\"sha256:305afcb95a2de19b1f653232e20a7be5f59d80119caaed28b796d48adbfa36e4\",\"expired\":false,\"workflow_run\":{\"id\":53287303959,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\"}},{\"id\":18462340369,\"name\":\"mfcs-physical-narrow_390\",\"size_in_bytes\":3542664,\"digest\":\"sha256:8f294ddf6b44ff67e8de3d83e3471c15b4fe46f139c2b0fcb2c52cffceed412b\",\"expired\":false,\"workflow_run\":{\"id\":53287303959,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\"}},{\"id\":18461392778,\"name\":\"mfcs-physical-narrow_768\",\"size_in_bytes\":4394893,\"digest\":\"sha256:d7bc1f90c96e0859bfbf47d830bd43581d0b3f33ad115842e77a4c88f961d9c2\",\"expired\":false,\"workflow_run\":{\"id\":53287303959,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\"}},{\"id\":18461782182,\"name\":\"mfcs-physical-strict-union\",\"size_in_bytes\":17760479,\"digest\":\"sha256:851e722269ddfcb1b7d2dd7d537b51cc374353627a2f41e78b877999582bbba0\",\"expired\":false,\"workflow_run\":{\"id\":53287303959,\"repository_id\":1146959310,\"head_repository_id\":1146959310,\"head_branch\":\"equipment/qa-06-07-mfcs-physical-second-ea0607\",\"head_sha\":\"ca02ac6e8cd692fad95fdf5d115b5c0dda39a759\"}}]}")
SECOND_PUBLISHED=json.loads("{\"published/_astro/BufferGeometryUtils.C2ZuqmFE.js\":[6319,\"842576b816fba24b02d11ed499e3c7f2324f7e29f2199378d4f0186fba0fe756\"],\"published/_astro/GLTFLoader.DEQ_xH2x.js\":[43970,\"6d20762e62eab361a49220a49f152aa5f75e040f18803aba6d2bb39ab195fa61\"],\"published/_astro/OrbitControls.CvX0IEyR.js\":[19242,\"d20c640b253542cc3d6129318e630882509a26c1a124cd535ff1bb9f54592367\"],\"published/_astro/SiteSearch.CyoqXoau.js\":[5586,\"b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2\"],\"published/_astro/client.BpK0GUeu.js\":[1251,\"50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10\"],\"published/_astro/hooks.module.Dtm_W4Ov.js\":[3025,\"017eca431873ef79f0a62bb0d9fccaf3470b7cf0df4f5922b14d24724030b703\"],\"published/_astro/index.ETcVc8vt.css\":[14963,\"862a7e83221467b35a61f698aea9416bd8458ca0293dc17ba68b9f9e4cb24a33\"],\"published/_astro/jsxRuntime.module.DyQSt29u.js\":[415,\"898f3389e9e229ae80912ebc36d60c1f55aba4736607721bdccd954596c55089\"],\"published/_astro/preact.module.D9mvYqus.js\":[10567,\"ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3\"],\"published/_astro/preload-helper.BlTxHScW.js\":[1110,\"1a526fef747c3ce4f3c9dd4b3191886606ffb0447dfd46fb875e565f8381108b\"],\"published/_astro/review.V6DwbTkX.css\":[2410,\"8feef4b023ccb715c8ac6c4e042505c98b0e33b31b1be2e2dd3bcfc92c70485a\"],\"published/_astro/review.astro_astro_type_script_index_0_lang.BATN94UX.js\":[35419,\"d5071e1e26a6acce570654be59196765f66df1ed1806a256da48acea893b9f8c\"],\"published/_astro/three.core.NlUKceL7.js\":[375414,\"892ae7949fbe2c08c8c15717155b3a65dfc0fe07a2facdc7f4930b0d7b95463d\"],\"published/_astro/three.module.CPZQEbcc.js\":[350228,\"4d966fc820e18b797a4ce41d1dd266e8cdae2b224dc604ad7589277822a563ef\"],\"published/equipment/06-07/mfcs-ez-dormant.glb\":[53448,\"557ea9c634e3ce8d3ce0c0ca981fbd5cd11f28e3e7b0f847771ae58ebacec270\"],\"published/favicon.ico\":[2630,\"6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5\"],\"published/fonts/futura/Futura-Book.ttf\":[64136,\"d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447\"],\"published/fonts/tex-gyre-schola/texgyreschola-italic.otf\":[207652,\"8e3e70a463b76d202616aa12a9252c491ed86294b401167de6160a40b2d835b4\"],\"published/fonts/tex-gyre-schola/texgyreschola-regular.otf\":[206044,\"c362df3941cb94782e1407ba1d76fd3023d03397218f75d9b163e235c0dbef2c\"],\"published/fonts/twentieth-century/Twentieth-Century-Bold.ttf\":[45328,\"67114ab11789f15f2ea6c7437ba2085bc311b04d16f01f0f071afc7ea8e147a7\"],\"published/scripts/theme.js\":[1801,\"fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9\"],\"published/scripts/viewer-theme.js\":[4093,\"abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6\"],\"published/simulations/crystal-palace/working-models/06-07.glb.gz\":[24403,\"d54e2c5c117204e18dc16d175127b1f312f2fbbe00acbfd83ccedf4e17b94abf\"],\"published/simulations/equipment/06-07/review/index.html\":[15005,\"cb1417ef3bca67f4743ee3f0c64e13e9e204a46e591c6d1f75535bd8d7366daf\"],\"published/styles/theme.css\":[1496,\"8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b\"],\"published/styles/viewer-theme.css\":[1283,\"a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61\"]}")
SECOND_NESTED_FIRST=json.loads("{\"prior-first/artifacts.json\":[3854,\"c2fcd01c10dcd77c772106f85e3a757a15225ce5e7eb0474c437012388bb8bdc\"],\"prior-first/jobs.json\":[21613,\"673ebd1a9f741bf707d9947336dab3f1d21fa7a9d40c1d7183da0e9186427356\"],\"prior-first/mfcs-physical-desktop.zip\":[4875849,\"a575143cf21143d35d22b00a62efe32e07a9c70b08c795f6b598cc21bc563c8f\"],\"prior-first/mfcs-physical-narrow_320.zip\":[3388622,\"21f031b824f8e40ccd4f3e588ab18f235829cd910e57e2891a9875ee0838a7bb\"],\"prior-first/mfcs-physical-narrow_390.zip\":[3564956,\"db9dfd3acd701391091e9b9c26af74431d3e5d74e9dfdf230e414523f92ffa75\"],\"prior-first/mfcs-physical-narrow_768.zip\":[4410028,\"d909a067ec1b7d29efd986d90c78cb7a25e9b3cdf370d834698dd7eb615baffa\"],\"prior-first/mfcs-physical-strict-union.zip\":[974036,\"7474d22c56d3df26d270cded1172d99e44dec0777fe75fa1e7a0b190e1fb10f1\"],\"prior-first-verified.json\":[418,\"c683519eb139e31e36929b963fb77302f5ffcbe3380456cfd2c2413d1ea39f9e\"],\"prior-first/run.json\":[14186,\"6902053f71fd8716b22b12047c3ca2384fc1f7728403593093f215eac90f9c42\"]}")
SECOND_MARK=dict(run=SECOND_RUN,head=SECOND_HEAD,branch=SECOND_BRANCH,source=SOURCE,sourceTree=SOURCE_TREE,qaTree=SECOND_TREE,conclusion='failure',captureGreen=3,captureRed=1,desktopFailedStep=11,strictRed=True,strictFailedStep=14,artifacts=5,priorFirst=FIRST_MARK)
def second_meta_values(run,jobs,arts):
 need(all(run[k]==v for k,v in SECOND_EXPECTED['run'].items()),'exact immutable second official RED metadata')
 need(jobs['total_count']==len(jobs['jobs'])==5 and len({x['id']for x in jobs['jobs']})==5,'exact second five official jobs')
 j=[]
 for x in jobs['jobs']:
  need(x['head_sha']==SECOND_HEAD and x['head_branch']==SECOND_BRANCH and x['run_attempt']==1,'exact second official job SHA/branch/attempt')
  j.append({**{k:x[k]for k in ('id','name','status','conclusion','run_id')},'steps':[{k:y[k]for k in ('name','status','conclusion','number')}for y in x['steps']]})
 need(sorted(j,key=lambda x:x['name'])==SECOND_EXPECTED['jobs'],'exact second official 3 GREEN captures, desktop focus RED and strict RED')
 need(arts['total_count']==len(arts['artifacts'])==5 and len({x['id']for x in arts['artifacts']})==5,'exact second five official raw artifacts')
 a=[{k:x[k]for k in ('id','name','size_in_bytes','digest','expired','workflow_run')}for x in arts['artifacts']]
 need(sorted(a,key=lambda x:x['name'])==SECOND_EXPECTED['artifacts'],'exact second authenticated IDs, bytes, digests and lineage')
 return SECOND_MARK
def second_members(names,manifest,strict,desktop):
 common={'browser-selftest.json','build.log','clip22-selftest.json','clip24-selftest.json','compiled-manifest.json','lineage.json','node22.txt','node24.txt','oracle.json','oracle22.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','sites.json','source-pins.json','source22.tap','source24.tap','union-selftest.json'}|{'raw/'+q['path'].lstrip('/')for q in manifest['files']}
 if not desktop:common|=set(SECOND_PUBLISHED)
 if strict:expected=common|{'jobs.json','union.json'}|set(SECOND_NESTED_FIRST)
 else:expected=common|{'artifact-inventory.json','browser.log','capture.json','chrome.txt','first-natural-event.json','runner.json','status.json'}|{k+'-'+z+'.png'for k in (IMAGE_NAMES[:2]if desktop else IMAGE_NAMES)for z in ('model','viewport')}
 need(len(names)==len(set(names))==(71 if strict else 45 if desktop else 113)and set(names)==expected,'exact second historical native ZIP roster: partial desktop, complete three narrow, failed strict and nested exact first evidence')
def second_desktop_focus(C):
 N=C['native'];S={x['name']:x for x in C['snapshots']};x=S['focus-retire:before']
 need(x is C['snapshots'][-1] and x['ordinal']==167 and x['camera']['renderOrdinal']==161 and [a['name']for a in C['actions']]==['light-overview','light-instrument','passive-display-view','passive-display','labels-off','labels-on'] and C['geometry'][-1]['name']=='focus-retire:pre-geometry','exact second original partial desktop source prefix ends before trusted held pointer retirement completes')
 events=[e for e in N['events']if e['ordinal']>x['ordinal']];w=[(e['ordinal'],e['type'],e['stage'],e.get('tag'),e['targetWindow'],e['targetDocument'],e['hidden'],e.get('buttons'),e.get('x'),e.get('y'))for e in events]
 need(w==[(170,'pointermove','early','CANVAS',False,False,False,0,660,545),(171,'pointermove','bubble','CANVAS',False,False,False,0,660,545),(172,'pointerdown','early','CANVAS',False,False,False,1,660,545),(173,'pointerdown','bubble','CANVAS',False,False,False,1,660,545),(174,'blur','early','INPUT',False,False,False,None,None,None),(175,'blur','early',None,True,False,False,None,None,None),(176,'blur','bubble',None,True,False,False,None,None,None),(177,'pointerleave','early','CANVAS',False,False,False,0,790,590)] and all(e['trusted']is True for e in events),'exact second actual native held input and true window blur, no hidden or release')
 need(not any(e['type']=='visibilitychange'for e in N['events'])and not any(f['ordinal']>x['ordinal']for f in N['frames']) and not any(e['type']=='pointerup'for e in events),'exact second source document never hidden/visible and no completed new frame or release; no synthetic evidence')
 return True
def second_complete(C,status,case):
 N=C['native'];T=C['transport'];desktop=case=='desktop'
 need(C['case']==case and C['revision']==SECOND_HEAD and status['case']==case and status['revision']==SECOND_HEAD and status['pageerrors']==[] and (status['error'] is None if not desktop else status['error'].endswith('AssertionError: actual trusted native focus retirement hidden observation missing\n')),'exact second historical genuine partial desktop/native process complete narrow status')
 need(len(C['snapshots'])==(17 if desktop else 127) and len(C['geometry'])==(5 if desktop else 53)and len(C['actions'])==(6 if desktop else 40)and [x['name']for x in C['images']]==(IMAGE_NAMES[:2]if desktop else IMAGE_NAMES),'exact second native source snapshot/geometry/action/image prefix or complete roster')
 need(len(N['hits'])==len(N['arms'])==len(N['raySetups'])==(1 if desktop else 9) and N['staleRayArms']==[] and len(N['binds'])==1 and len(N['paints'])==8 and len(N['digests'])==3 and len(N['blobs'])==len(N['bitmaps'])==2 and len(N['rafRequests'])==len(N['rafCallbacks'])=={'desktop':0,'narrow_320':267,'narrow_390':144,'narrow_768':89}[case],'exact second source native ray/digest/paint and two original source Bitmap receipts')
 need(all(len(T[k])==28 for k in ('requests','responses','finished'))and set(T['requests'])==set(T['responses'])==set(T['finished'])and not any(T[k]for k in ('failures','redirects','debugErrors','paused','framePending')),'exact second native observed source requests')
 if desktop:need(T['bodies']==T['serverBodies']=={} and second_desktop_focus(C),'exact second partial desktop no complete body custody and no native hidden release')
 else:need(len(T['bodies'])==len(T['serverBodies'])==28 and set(T['requests'])==set(T['bodies'])==set(T['serverBodies']),'exact second complete narrow native transport')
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
   strict=q['name']=='mfcs-physical-strict-union';desktop=q['name']=='mfcs-physical-desktop';ns=z.namelist();need(z.testzip()is None,'exact second raw CRC')
   def rz(n):return json.loads(z.read(n),object_pairs_hook=unique_pairs)
   manifest=rz('compiled-manifest.json');second_members(ns,manifest,strict,desktop)
   need(rz('lineage.json')==dict(base=BASE,baseTree='be02ea4d232a3c6db5989f4f9feedb3854cdd550',sourceCommit=SOURCE,sourceTree=SOURCE_TREE,qa=SECOND_HEAD,qaTree=SECOND_TREE,qaPaths=now['qaPaths']),'exact second frozen QA tree and same source')
   for n in ('source-pins.json','oracle.json','oracle22.json','compiled-manifest.json','sites.json','production-paint-selftest.json','scan22-selftest.json','scan24-selftest.json','clip22-selftest.json','clip24-selftest.json'):need(z.read(n)==(common/n).read_bytes(),'exact first/current unchanged source/compiled graph and helper receipts '+n)
   for row in manifest['files']:
    n='raw/'+row['path'].lstrip('/');b=z.read(n);need(len(b)==row['bytes']and SHA(b)==row['sha256']and b==(common/n).read_bytes(),'exact second original emitted module body '+n)
   if not desktop:
    for n,(size,sha) in SECOND_PUBLISHED.items():
     b=z.read(n);need(len(b)==size and SHA(b)==sha,'exact old second independent published source body '+n)
   need(z.read('node22.txt')==b'v22.15.0\n'and z.read('node24.txt')==b'v24.24.0\n'and rz('union-selftest.json')=={'positive':1080,'negative':1912} and rz('browser-selftest.json')=={'positive':10,'negative':42},'exact second prior pinned source and original producer/verifier receipts, not current new proof')
   for n in ('source22.tap','source24.tap'):
    t=z.read(n).decode();need(re.search(r'^# tests 19$',t,re.M)and re.search(r'^# pass 19$',t,re.M)and re.search(r'^# fail 0$',t,re.M)and not re.search(r'^not ok',t,re.M),'exact second old source successful TAP')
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
     else:need(v['status']=='completed'and v['conclusion']==old[v['name']]['conclusion'],'exact old strict observed 3 GREEN and desktop RED')
   else:
    case=q['name'].removeprefix('mfcs-physical-');runner=rz('runner.json');need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==str(SECOND_RUN)and runner['GITHUB_RUN_ATTEMPT']=='1'and runner['GITHUB_SHA']==SECOND_HEAD and runner['GITHUB_REF']=='refs/heads/'+SECOND_BRANCH and runner['GITHUB_JOB']=='capture'and runner['RUNNER_OS']=='Linux'and runner['RUNNER_ARCH']=='X64','exact second immutable original native runner')
    need(rz('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=SECOND_HEAD,ref='refs/heads/'+SECOND_BRANCH),'exact second original natural branch event')
    inv=rz('artifact-inventory.json');need(inv['runner']==runner and set(inv['files'])==set(ns)-{'artifact-inventory.json'},'exact second original captured inventory')
    for n,v in inv['files'].items():
     b=z.read(n);need(v==dict(bytes=len(b),sha256=SHA(b)),'exact second original inventory body '+n)
    C=rz('capture.json');need(second_complete(C,rz('status.json'),case),'exact second genuine original capture scope')
    if desktop:need(SHA(z.read('status.json'))=='769ddc4c902ee4ecdc47a619820d642222e6a6d85dd0b4d76065239ff3c9e785' and SHA(z.read('browser.log'))=='162f04f6d8e5fa7807775572caf70a8981c32a21a0fdc64749742901ae878abb' and SHA(z.read('capture.json'))=='6e118a6a6da64c0ac79fcc47f0cc66ed0e9fd2f9506340ed45288e2de920fc12','exact second desktop partial producer failure and retained actual capture, not full native evidence')
    else:
     need(z.read('browser.log')==b'','exact second genuine completed narrow native capture log')
     embedded=rz('oracle.json')['source']['embedded'];need(len(embedded)==2 and all(x['asset']=='history' and x['mimeType']=='image/png' and len(base64.b64decode(x['base64'],validate=True))==x['bytes'] and SHA(base64.b64decode(x['base64'],validate=True))==x['sha256'] for x in embedded),'exact second immutable two original PNG bodies');embeddedPaths={'source-embedded-png-'+x['sha256']:(x['bytes'],x['sha256']) for x in embedded}
     T=C['transport'];seen=set()
     for k,v in T['serverBodies'].items():
      b=T['bodies'][k];need({x:b[x]for x in ('path','bytes','sha256')}==v,'exact second native/server source body receipt')
      p=v['path'];need(p not in seen,'exact second distinct current source resources');seen.add(p)
      if p in embeddedPaths:need(embeddedPaths[p]==(v['bytes'],v['sha256']),'exact second original embedded PNG transport body')
      else:need(p.startswith('/') and 'published'+p in SECOND_PUBLISHED and list(SECOND_PUBLISHED['published'+p])==[v['bytes'],v['sha256']],'exact second actual source publish body')
     need(seen=={p.removeprefix('published')for p in SECOND_PUBLISHED}|set(embeddedPaths),'exact second complete independently recovered narrow source transport')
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
 for p,k,q in ((ZERO,'left',LEFT),(LEFT,'left',ZERO),(ZERO,'right',RIGHT),(RIGHT,'right',ZERO),(LEFT,'right',BOTH),(BOTH,'left',RIGHT),(RIGHT,'left',BOTH),(BOTH,'right',LEFT)):yes(lambda p=p,k=k,q=q:need(transition(p,k)==q,'exact inverse dry source pose'))
 for p,k in ((ZERO,'stage'),(ZERO,'holder'),(BOTH,'holder'),(ZERO,'foreign')):no(lambda p=p,k=k:transition(p,k))
 no(lambda:need(rect(dict(x=0,y=0,width=0,height=3,right=0,bottom=3)),'zero rect'))
 yes(lambda:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[]),{'astroCidAbcdefgh':''}))
 for mod in ({'hidden':False},{'dataset':{'owner':'foreign'}},{'nodes':[1]}):no(lambda mod=mod:hidden_label(dict(hidden=True,visible=False,dataset={'astroCidAbcdefgh':''},nodes=[],members=[])|mod,{'astroCidAbcdefgh':''}))
 yes(lambda:need(len(IMAGE_NAMES)==23,'exact image roster'))
 for t,k in [('abcdef12','astroCidAbcdef12'),('1bcdef12','astroCid-1bcdef12')]:
  h='<article id="mfcs-physical-doc-root"><section><div id="mfcs-physical-doc-frame"><div id="mfcs-physical-doc-label" hidden data-astro-cid-'+t+'></div></div></section></article>'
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
 need(E['counts']=={'physical':{'meshes':93,'triangles':22122},'direct':{'meshes':53,'triangles':8232},'history':{'meshes':57,'triangles':11648}},'exact current source geometry roots')
 yes(lambda:need(len(E['states']['physical']['labels'])==8,'exact source native plaque roster'))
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
 alternatives={'D':'O0','R':'BP','S':'5','E':'F','N':'M','I':'T1','P':'R','O':'Q0','T':'I','A':'4','M':'N','B':'8','Y':'V','C':'G','L':'I','F':'E','1':'7','2':'3','3':'8','4':'A','Z':'2'}
 for w in E['states']['physical']['labels']:
  sz=w['initialFontSize']
  while sz>8 and any(ImageFont.truetype(FONT,sz).getlength(t)>w['maxWidth']for t in w['lines']):sz-=1
  FF=ImageFont.truetype(FONT,sz)
  for text in w['lines']:
   adv,ref,rb,advances=font_label_ref(text,sz,'alphabetic');W,H=ref.size;cuts=[0]+[max(1,min(W-1,round((v-adv/2-rb[0])*W/ref.width)))for v in advances[1:-1]]+[W]
   for j,ch in enumerate(text):
    if ch.isspace():continue
    lo,hi=cuts[j:j+2];rr=ref.crop((lo,0,hi,H));scope=(tuple(w['path']),w['name'],text,sz,j)
    if ch in MFCS_PLAQUE_PROFILES.get((tuple(w['path']),w['name'],text,sz),{}):
     for dx in (-.5,0,.5):
      for dy in (-.5,0,.5):
       mask=Image.new('L',(w['width'],w['height']));ImageDraw.Draw(mask).text((w['width']/2+dx,w['height']/2+sz*(1753-477)/4096+dy),text,font=FF,fill=255,anchor='ms');mask=mask.point(lambda z:255 if z>=96 else 0);actual=mask.crop(mask.getbbox()).resize((W,H),Image.Resampling.NEAREST).crop((lo,0,hi,H));yes(lambda actual=actual:member_shape(actual,rr,ch,scope))
    for alt in alternatives.get(ch,''):
     orig=rr.getbbox();bb=FF.getbbox(alt,anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),alt,font=FF,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox()).resize((orig[2]-orig[0],orig[3]-orig[1]));wrong=Image.new('L',rr.size);wrong.paste(im,(orig[0],orig[1]));no(lambda wrong=wrong:member_shape(wrong,rr,ch,scope))
 # Exact independent full-line OFF O→0 wrong source member at size49.
 w=next(q for q in E['states']['physical']['labels']if q['path']==[2,5,3,0]);txt='OFF';sz=49;adv,ref,rb,advances=font_label_ref(txt,sz,'alphabetic');W,H=ref.size;anchor=[w['width']/2,w['height']/2];shift=sz*(1753-477)/4096;metric=[-rb[0],rb[2],-rb[1]-shift,rb[3]+shift];F=ImageFont.truetype(FONT,sz);cut=max(1,min(W-1,round((advances[1]-adv/2-rb[0])*W/ref.width)))
 for px in (-.5,0,.5):
  for py in (-.5,0,.5):
   actual=Image.new('L',(w['width'],w['height']));ImageDraw.Draw(actual).text((anchor[0]+px,anchor[1]+shift+py),txt,font=F,fill=255,anchor='ms')
   yes(lambda actual=actual:line_shape(actual,txt,sz,anchor,adv,metric,None,shift,w))
 wrong=Image.new('L',(w['width'],w['height']));new=ref.copy();orig=ref.crop((0,0,cut,H)).getbbox();bb=F.getbbox('0',anchor='ms');im=Image.new('L',(max(1,bb[2]-bb[0]+4),max(1,bb[3]-bb[1]+4)));ImageDraw.Draw(im).text((2-bb[0],2-bb[1]),'0',font=F,fill=255,anchor='ms');im=im.point(lambda v:255 if v>=96 else 0);im=im.crop(im.getbbox()).resize((orig[2]-orig[0],orig[3]-orig[1]));member=Image.new('L',(cut,H));member.paste(im,(orig[0],orig[1]));new.paste(member,(0,0));wrong.paste(new,(round(anchor[0]+rb[0]),round(anchor[1]+shift+rb[1])))
 no(lambda:line_shape(wrong,txt,sz,anchor,adv,metric,None,shift,w))
 roots={k:dict(uuid='root-'+k,visible=k=='physical')for k in ASSETS}
 def st(p,display=None,view='overview',asset='physical'):
  dd=p if display is None else display
  q=dict(asset=asset,view=view,pose=p,displayPose=dd,ownerMap=93,roots={k:dict(v,visible=k==asset)for k,v in roots.items()},active='root-'+asset,physical='root-physical',labelOn=True,moving=False,motion=None,serial=1,generation=0,target=E['cameraPlans'][asset][view]['target'],selected=None,anchor=None,lastFrame=None)
  k=motion_key(q)
  if k not in MOTION_CACHE:MOTION_CACHE[k]=oracle(['--motion'],motion_request(k))
  q['parts']={j:dict(x,uuid='part-'+j,parent='part-'+PARENTS[j]if j in PARENTS else 'root-physical',rootParent='root-physical')for j,x in MOTION_CACHE[k]['parts'].items()}
  return q
 for p in (ZERO,LEFT,RIGHT,BOTH):
  q0=st(p);yes(lambda:source_state(q0,E));yes(lambda:parts_exact(q0,expected(q0)))
  for k,f,bad0 in [('left','matrix',[0]*16),('right','position',[0,.01,0]),('left','rotation',[.1,0,0]),('shell','visible',False),('right','scale',[1,.01,1]),('right','parent','foreign'),('left','path',[999]),('shell','uuid',q0['parts']['left']['uuid'])]:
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
 for v0 in ('instrument','controls','outputs','rearDetail','inlet','switch','usb'):
  q0=st(BOTH,view=v0)
  for width,height in ((253,458),(323,458),(701,458),(1268,688)):
   c=oracle(['--camera',v0,width,height,'physical']);c['rect']=mkrect(0,0,width,height)
   yes(lambda:camera_rigid(c,q0,E))
   badC=copy.deepcopy(c);badC['top']*=1.2;badC['bottom']*=1.2;no(lambda:camera_rigid(badC,q0,E))
 def native_motion_model(p,k,mode='none',rounded=False):
  goal=transition(p,k);v='controls' if mode!='none'else'overview';old=st(p,view=v);new=st(goal,view=v);rev=2;new['serial']=rev;D=DURATIONS[k];m0=dict(old=p,next=goal,action=k,start=10,generation=0,duration=D,presented=None,elapsed=0,motionToken=1)
  ref=None
  if mode!='none':
   name='Same retained dry '+k+' physical button cap';owner='switches'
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
  base=dict(token=1,type='click',id='mfcs-physical-doc-'+k,tag='BUTTON',view=None,documentToken='doc',timeOrigin=1,url='local',targetDocument=False,targetWindow=False,hidden=False,defaultPrevented=False,trusted=True,targetCurrent=True)
  arm=hit=None
  if mode=='ray':
   base.update(type='pointerup',id=DOC,tag='CANVAS',pointOwnsCanvas=True,context=1,nativeLost=False,buttons=0,pointerId=1,pointerType='mouse',button=0,primary=True)
   doc={q:base[q]for q in ('documentToken','timeOrigin','url')}
   arm=dict(doc,ordinal=6,time=6,eventOrdinal=5,eventToken=1);hit=dict(doc,ordinal=7,time=7,eventOrdinal=5,eventToken=1,armOrdinal=6,hit=dict(ref,action=k,effectiveAction=k))
  early=dict(base,stage='early',phase=1,ordinal=5,time=5,source=old);bubble=dict(base,stage='bubble',phase=3,ordinal=12,time=12,source=post)
  j=axis(k);R=[];C=[];F=[];prev=post;reqordinal=10;reqtime=11
  stamps=[20,20+D/4,20+D/2,20+3*D/4,20+(D*(1-1e-7)if rounded=='near' else math.nextafter(D,0)),20+D]if rounded else None
  count=6 if rounded else 5;z['camera']['renderOrdinal']=20+10*(count-1)+4
  elapsed=0;last=None
  for i in range(count):
   o=20+10*i;tm=2000+1500*i;ts=stamps[i]if rounded else tm-1;elapsed=min(D,elapsed+(0 if last is None else min(ts-last,D/4)));last=ts;t=elapsed/D;sm=t*t*(3-2*t);disp=dict(p,**{j:p[j]+(goal[j]-p[j])*sm})
   m=dict(m0,presented=ts,elapsed=elapsed)
   frame=decorate(dict(st(p,disp,v),moving=True,motion=prev['motion'],serial=rev))
   after=decorate(dict(st(p,disp,v),moving=True,motion=m,serial=rev)) if i<count-1 else new
   ident=dict(id=i+1,token=i+1,requestOrdinal=reqordinal,requestTime=reqtime,requestStack='model',context=1,motionToken=1,documentToken='doc',timeOrigin=1,url='local')
   R.append(dict(ident,ordinal=reqordinal,time=reqtime,source=prev))
   c=dict(ident,callbackOrdinal=o,callbackTime=tm,timestamp=ts,ordinal=o,time=tm,sourceBefore=prev,sourceAfter=after,afterOrdinal=o+7,afterTime=tm+7,error=None);C.append(c)
   F.append(dict(source=frame,ordinal=o+1,time=tm+1,afterOrdinal=o+2,afterTime=tm+2,raf=raf_projection(c)))
   if i==count-1:F.append(dict(source=new,ordinal=o+4,time=tm+4,afterOrdinal=o+5,afterTime=tm+5,raf=raf_projection(c)))
   prev=after;reqordinal=o+3;reqtime=tm+3
  N=dict(events=[early,bubble],frames=F,arms=[]if arm is None else[arm],hits=[]if hit is None else[hit],rafRequests=R,rafCallbacks=C)
  mid=F[2]['source'];middle=mid['displayPose'];tail=F[-2]['source']
  if rounded:
   need(stamps[-2]<stamps[-1]and C[-2]['sourceAfter']['motion']['elapsed']<D and F[-3]['source']['moving'],'exact modeled source penultimate clock without premature commit')
   if rounded=='near':
    need(F[-3]['source']['displayPose'][j]!=goal[j]and near(F[-3]['source']['displayPose'][j],goal[j]),'exact source near-but-not-equal penultimate state')
    yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
    gparts=st(p,goal,v)['parts'];forgedFrame=dict(F[-3]['source'],displayPose=goal,parts=gparts);forgedAfter=dict(C[-2]['sourceAfter'],displayPose=goal,parts=gparts)
    badF=[*F];badF[-3]=dict(F[-3],source=forgedFrame);badC=[*C];badC[-2]=dict(C[-2],sourceAfter=forgedAfter);badC[-1]=dict(C[-1],sourceBefore=forgedAfter);badR=[*R];badR[-1]=dict(R[-1],source=forgedAfter)
    no(lambda:motion_check(k,a,z,dict(N,frames=badF,rafCallbacks=badC,rafRequests=badR),early,arm,hit,E))
    no(lambda:motion_check(k,a,z,dict(N,rafCallbacks=badC,rafRequests=badR),early,arm,hit,E));return
   need(F[-3]['source']['displayPose'][j]==goal[j],'exact genuine rounded penultimate source endpoint')
   yes(lambda:motion_check(k,a,z,N,early,arm,hit,E));return
  yes(lambda:source_state(mid,E,False));yes(lambda:motion_check(k,a,z,N,early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=N['frames'][-1:]),early,arm,hit,E))
  no(lambda:motion_check(k,a,z,dict(N,frames=[dict(F[0],source=tail),*F[1:]]),early,arm,hit,E))
  no(lambda:source_state(dict(mid,motion=dict(m0,duration=D-1)),E,False))
  foreign='right'if k=='left'else'left';wrong=dict(middle,**{foreign:.25});no(lambda:source_state(dict(mid,displayPose=wrong),E,False))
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
 for p,k in ((ZERO,'left'),(LEFT,'right'),(BOTH,'left'),(RIGHT,'right'),(ZERO,'right'),(RIGHT,'left'),(BOTH,'right'),(LEFT,'left')):native_motion_model(p,k)
 native_motion_model(RIGHT,'right',rounded=True)
 native_motion_model(RIGHT,'right',rounded='near')
 for x0,y0 in ((0,1),(1,0)):
  t0=math.nextafter(1050,0)/1050;k0=t0*t0*(3-2*t0);want=x0+(y0-x0)*k0
  yes(lambda:need(t0<1 and want==y0 and mfcs_motion_endpoint(y0,want,y0),'exact binary64 endpoint before terminal clock'))
  for t1 in (.5,.9,.9999,.9999999):
   k1=t1*t1*(3-2*t1);v=x0+(y0-x0)*k1;no(lambda v=v:need(mfcs_motion_endpoint(y0,v,y0),'reject premature exact endpoint at independently nonterminal source evaluation'))
  no(lambda:need(mfcs_motion_endpoint(y0,math.nextafter(y0,x0),y0),'reject near-only coforged endpoint'))
 for p,k in ((ZERO,'left'),(LEFT,'right'),(BOTH,'left'),(RIGHT,'right')):native_motion_model(p,k,'button')
 native_motion_model(ZERO,'left','ray');native_motion_model(LEFT,'right','ray')
 for p,k in ((ZERO,'left'),(LEFT,'right'),(BOTH,'left'),(RIGHT,'right')):
  aa=dict(control=k);xx=dict(source=dict(pose=p,view='controls',serial=1));zz=dict(source=dict(pose=transition(p,k),view='controls',serial=2));yes(lambda:mfcs_named_command_route(aa,xx,zz,E))
  for field,value in [('view','instrument'),('serial',3),('pose',p)]:no(lambda field=field,value=value:mfcs_named_command_route(aa,xx,dict(source=dict(zz['source'],**{field:value})),E))
 # Independent current MFCS camera/theme authority models. Same real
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
 fs0=st(ZERO,view='controls');display=next(q for q in E['states']['physical']['geometry']if q['name']=='Fixed dark unpowered display face')
 fs0.update(selected=display['name'],anchor=dict(name=display['name'],path=display['path'],uuid='source-display',local=[0,0,0],world=affine_point(display['matrix'],[0,0,0])))
 fc=lc('controls',fs0,1);fr=fc['rect'];fcz=dict(fc,renderOrdinal=20);fp=lf(fs0,fc,1,10);fq=lf(fs0,fcz,20,11)
 loc=oracle(['--locate'],dict(asset='physical',pose=ZERO,view='controls',camera=fc,width=323,height=458,name='Same retained dry left physical button cap',owner='switches',action='left'));pt=[round(fr['x']+loc['x']),round(fr['y']+loc['y'])]
 ray=oracle(['--ray'],dict(asset='physical',pose=ZERO,view='controls',camera=fc,width=323,height=458,x=pt[0]-fr['x'],y=pt[1]-fr['y']))
 fx=dict(li,ordinal=3,time=3,source=fs0,camera=fc,graphics={'draws':10});fz=dict(li,ordinal=30,time=30,source=fs0,camera=fcz,graphics={'draws':11})
 fd=le(fs0,fc,fp,5,'pointerdown','early',1,pt,1);fdb=le(fs0,fc,fp,6,'pointerdown','bubble',1,pt,1)
 fu=le(fs0,fcz,fq,24,'pointerup','early',4,pt);fub=le(fs0,fcz,fq,25,'pointerup','bubble',4,pt)
 fb=dict(li,source=fs0,stage='early',trusted=True,targetWindow=True,type='blur',ordinal=7,time=7,id=None)
 fh=dict(li,source=fs0,stage='early',trusted=True,targetDocument=True,type='visibilitychange',ordinal=8,time=8,hidden=True,id=None);fv=dict(fh,ordinal=18,time=18,hidden=False)
 FN=dict(events=[fd,fdb,fb,fh,fv,fu,fub],frames=[fp,fq],binds=[lg],arms=[],hits=[],rafRequests=[],rafCallbacks=[],themeWrites=[])
 FT=dict(kind='focusRetire',name='focus-retire',mesh='Same retained dry left physical button cap',point=pt,independentRay=ray,preGeometry='pre')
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
  pt0=[105+i*5,300];de.extend([le(wo,before,bf,55+i*8,'pointermove','early',2+i,pt0,1,-1),le(wo,after,af,60+i*8,'pointermove','bubble',2+i,pt0,1,-1)])
 de.extend([le(wo,d3,f3,80,'pointerup','early',5,[115,300]),le(wo,d3,f3,81,'pointerup','bubble',5,[115,300])])
 DN=dict(events=de,frames=[f0,f1,f2,f3],binds=[lg],arms=[],hits=[],themeWrites=[]);DA=dict(kind='drag',point=[100,300])
 yes(lambda:action_check(DA,dx,dz,{},DN,E,[],'local',set()))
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
 ev=dict(ident,id='mfcs-physical-doc-reset',view=None,tag='BUTTON',type='click',token=1,trusted=True,targetCurrent=True,hidden=False,defaultPrevented=False,targetDocument=False,targetWindow=False)
 early=dict(ev,source=old,ordinal=3,time=3,stage='early',phase=1);late=dict(ev,source=new,ordinal=15,time=15,stage='bubble',phase=3);ff=dict(source=new,ordinal=7,afterOrdinal=8);N=dict(events=[early,late],frames=[ff],themeWrites=[],hits=[]);a=dict(kind='reset',target='overview')
 yes(lambda:action_check(a,x,z,{},N,E,[],'local',set()))
 for field,value in [('id','mfcs-physical-doc-view-overview'),('id','foreign'),('view','overview'),('source',dict(old,physical='foreign')),('trusted',False)]:
  badN=dict(N,events=[dict(early,**{field:value}),late]);no(lambda badN=badN:action_check(a,x,z,{},badN,E,[],'local',set()))
 no(lambda:action_check(dict(a,target='rear'),x,z,{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,dict(z,camera=dict(c,matrix=[0]*16)),{},N,E,[],'local',set()))
 no(lambda:action_check(a,x,z,{},dict(N,frames=[dict(ff,ordinal=16,afterOrdinal=17)]),E,[],'local',set()))
 for field,value in [('generation',1),('ownerMap',92),('labelOn',False),('physical','foreign-root')]:
  wrong=dict(new,**{field:value});no(lambda wrong=wrong:action_check(a,x,dict(z,source=wrong),{},dict(N,events=[early,dict(late,source=wrong)],frames=[dict(ff,source=wrong)]),E,[],'local',set()))


 # Exact MFCS current passive display source checkbox lifecycle model, same owner and current frame.
 lo=st(ZERO,view='controls');lo.update(selected='Fixed dark unpowered display face',anchor={'path':next(q['path'] for q in E['states']['physical']['geometry'] if q['name']=='Fixed dark unpowered display face')},labelOn=True)
 ident=dict(documentToken='doc',timeOrigin=1,url='local',writes=0)
 c=oracle(['--camera','controls',253,458,'physical']);c.update(scene='scene',camera='camera',context=1,active=lo['active'],backing=[253,458],pixelRatio=1,rect=mkrect(0,0,253,458),scroll=[0,0])
 for target in (False,True):
  old=dict(lo,labelOn=not target);new=dict(lo,labelOn=target);a={'name':'labels-on' if target else 'labels-off','target':target}
  lx=dict(ident,source=old,ordinal=1,camera=c,controls={'labels':{'checked':not target,'disabled':False}},layout={'label':{'visible':not target}})
  lz=dict(ident,source=new,ordinal=20,camera=c,controls={'labels':{'checked':target,'disabled':False}},layout={'label':{'visible':target}})
  le=[]
  for i,(kind,stage)in enumerate([('input','early'),('input','bubble'),('change','early'),('change','bubble')]):
   le.append(dict(ident,id='mfcs-physical-doc-labels',type=kind,stage=stage,tag='INPUT',token=1+i//2,ordinal=[3,4,6,12][i],trusted=True,targetCurrent=True,phase=1 if i%2==0 else 3,checked=target,source=new if i==3 else old))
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
 tr=dict(span(10,'moving[k].position.z=-travel*p[k]','c'*64),file=sourceFile);cmd.update(translation=tr,transforms={'left':tr,'right':tr})
 cs=[dict(file=sourceFile,command=cmd),dict(file=sourceFile,command=copy.deepcopy(cmd))]
 yes(lambda:lexical_presentation_clock(cs))
 for change in (dict(transforms={'left':tr}),dict(transforms={'left':tr,'right':dict(tr,column=11)}),dict(translation=dict(tr,file='/foreign.js'),transforms={'left':dict(tr,file='/foreign.js'),'right':dict(tr,file='/foreign.js')}),dict(translation=dict(tr,call='wrong.position.x=0'),transforms={'left':dict(tr,call='wrong.position.x=0'),'right':dict(tr,call='wrong.position.x=0')}),dict(durations={'left':1050,'right':1800})):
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
 yes(lambda:need(raster_grid({'width':253,'height':458},{'asset':'physical','view':'instrument'})==(19,14),'source current ordinary fixed lattice'))
 sparse={'asset':'physical','view':'overview'}
 for asset0,view0 in sorted(SPARSE_WHOLE):
  ss=dict(asset=asset0,view=view0)
  for width0,height0 in ((253,458),(323,458),(701,458),(1268,688)):yes(lambda ss=ss,width0=width0,height0=height0:need(raster_grid({'width':width0,'height':height0},ss)==((81,61)if (ss['asset'],ss['view'])==('history','front')else(61,45)if (ss['asset'],ss['view'])==('history','overview')else(31,23)),'exact source whole fixed sparse lattice'))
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
 for name in MFCS_SELECTED:
  yes(lambda name=name:floating_source_panel(name))
 for name in MFCS_SELECTED:
  for j,c in enumerate(name):
   if c in MFCS_MEMBER_PROFILES and c not in ('x','X'):
    no(lambda name=name,j=j:floating_source_panel(name,(j,'X')))
   if (name,j,c) in MFCS_COUNTERFORMS:no(lambda name=name,j=j,c=c:floating_source_panel(name,(j,{'e':'o','l':'i','b':'h','h':'b','q':'g'}[c])))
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
 for name in MFCS_SELECTED:
  for j,c in enumerate(name):
   if c in confusion:
    for theme in ('light','dark'):
     for phase in (0,.25,.5,.75):
      yes(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme))
      no(lambda name=name,j=j,theme=theme,phase=phase:phased_member(name,j,phase,theme,True))

 # Current selected rear source leading uppercase R against P/B, both
 # native palettes and independent 16 subpixel phases.
 for scope in MFCS_LEADING_R:
  for theme in ('light','dark'):
   for px in (0,.25,.5,.75):
    for py in (0,.25,.5,.75):
     yes(lambda scope=scope,theme=theme,px=px,py=py:phased_member(scope[0],0,px,theme,False,yphase=py))
     for alt in ('P','B'):no(lambda scope=scope,theme=theme,px=px,py=py,alt=alt:phased_member(scope[0],0,px,theme,True,alternate=alt,yphase=py))
 # Exact native RGB plus normalized pinned source member witness, never broad floor.
 for q in json.loads("[{\"scope\":[\"Rear round interface actual black retaining lip\",36,\"t\"],\"theme\":\"light\",\"shape\":[4,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.84,0.1,0.16],\"rgbSHA\":\"db5fd517d8f94c1810b95e7cc7f77bb477edf1f61709eac2e2c2e99f11895e73\",\"rgb64\":\"eJz7+vHZVxLR8/Pb9+zafvHxs6/vLq3NNhSX1MrdcAmZfWNRpKqkmDgI2Z1ZgGDPP38GpuZMyZZjUPa6YxcfwPWeOfUAu5mkOhIAOPyTUw==\",\"candidate\":{\"threshold\":0.26,\"trim\":[0,1],\"ref\":1,\"shape\":[3,9],\"maskSHA\":\"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656\",\"mask64\":\"eJxj+P+f4T8UMMBICAIAJQQU7A==\",\"score\":0.8181818181818182,\"missing\":0.05263157894736842,\"extra\":0.14285714285714285,\"counterform\":true,\"grid\":[3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80],\"refGrid\":[3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79]}},{\"scope\":[\"Rear round interface actual black retaining lip\",37,\"a\"],\"theme\":\"light\",\"shape\":[9,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.9,0.1,0.1],\"rgbSHA\":\"12e0188e6b26970603e91f482b4a1a91bdb5d1be5fdcc22ab8ff149a1afee7bf\",\"rgb64\":\"eJz7+vHZVzqh+xcf45B6dTp3wyVcGvFIiUvaNe27fGNzY7i1spy6RUB2eoCemLhhwto7N4FS9Uv6wrXExCWREFgqd8OZU32ucpJicm65yw7uW9vgowqXWndsa5GhuKRsQN+Rd0Arrk0FmQDX1QXSpZMy58bz+zeWJZggDLz07nR/gDrYCmVlVLsugTy+rCTARFZcxjC+uTHeBCpFr2AHIQDGKmBf\",\"candidate\":{\"threshold\":0.26,\"trim\":[1,0],\"ref\":1,\"shape\":[7,7],\"maskSHA\":\"f27ff015a7527a8d54ad9a9f23e2230f4c09c34d04e51517623e87aee379e6eb\",\"mask64\":\"eJz7/x8NMEApBjiPAUUCAE0cKtY=\",\"score\":0.8933333333333333,\"missing\":0.014705882352941176,\"extra\":0.0945945945945946,\"counterform\":true,\"grid\":[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,39,42,43,44,45,46,47,48,50,51,52,53,55,56,57,58,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[2,3,4,6,7,8,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,32,33,34,35,36,37,38,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,58,59,60,61,62,64,65,66,67,68,69,70,71,74,75,76,78,79,80]}},{\"scope\":[\"Fixed dark unpowered display face\",21,\"d\"],\"theme\":\"dark\",\"shape\":[9,18],\"ink\":[238,233,216],\"bg\":[39,41,37],\"profile\":[0.9,0.12,0.12],\"rgbSHA\":\"331e53e9742507bbb2223d90b7dde72701cfc17ed2d7a4587565c7f4a74812c7\",\"rgb64\":\"eJxT11RVpyWySu698vLGi31lfkbaOKWsnXDrwmMgWETfLL1vyZUHN15c37pl5arbEClTQ6CUY9EMIPcdEoJK6dtUbToD5N7eWpMeFd+34wxCytSj7zhQ5fHlmWYgu3Jm3EbXden4xGArI7P0WbvfIdnlXjrvIcSKx6h2AV1oZJM+ZdXtxzdeXFk1u2/yuWdIUvRCAF8Mrko=\",\"candidate\":{\"threshold\":0.42,\"trim\":[0,0],\"ref\":2,\"shape\":[7,11],\"maskSHA\":\"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3\",\"mask64\":\"eJxjYACC//8ZsFL/wQBKwVlgOSgPVQkAvtQv0Q==\",\"score\":0.8983050847457628,\"missing\":0.03636363636363636,\"extra\":0.07017543859649122,\"counterform\":true,\"grid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80]}},{\"scope\":[\"Fixed dark unpowered display face\",21,\"d\"],\"theme\":\"dark\",\"shape\":[9,18],\"ink\":[238,233,216],\"bg\":[39,41,37],\"profile\":[0.9,0.12,0.12],\"rgbSHA\":\"ad4dee980836af08b1d1bb96a2b26e7506abca5ebe8f73956f48b418bf8376a5\",\"rgb64\":\"eJxT11RVpxhZJfdeeXnjxb4yP2sbXFLBPqk4dZka4pQyAovom6X3Lbny4MaL61u3rFx1GyJl5wuUciyaAeS+Q0JQKX2bqk1ngNzbW2vSo+L7dpxBSJl69B0Hqjy+PNMMZFfOjNvoui4dnxhsZWSWPmv3OyS73EvnPYRY8RjVLqALjWzSp6y6/fjGiyurZvdNPvcMSWoQIABgla+v\",\"candidate\":{\"threshold\":0.42,\"trim\":[0,0],\"ref\":2,\"shape\":[7,11],\"maskSHA\":\"38bed24984fd407eb6be6fd1d6b798f868c5dd582d7873e9fb9864e548e3dce3\",\"mask64\":\"eJxjYACC//8ZsFL/wQBKwVlgOSgPVQkAvtQv0Q==\",\"score\":0.8983050847457628,\"missing\":0.03636363636363636,\"extra\":0.07017543859649122,\"counterform\":true,\"grid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,37,38,39,40,41,42,43,44,45,46,47,48,50,51,52,53,54,55,56,57,59,60,61,62,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80],\"refGrid\":[6,7,8,15,16,17,24,25,26,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,45,46,47,51,52,53,54,55,56,60,61,62,63,64,65,66,67,68,69,70,71,73,74,75,76,77,78,79,80]}},{\"scope\":[\"Same retained photographed white faceted passive closure 3\",37,\"t\"],\"theme\":\"light\",\"shape\":[4,18],\"ink\":[23,25,22],\"bg\":[245,241,230],\"profile\":[0.84,0.1,0.16],\"rgbSHA\":\"04129cc18b5d9a583a548b3853e204016e46cc2696d8148e664a4ea68104cd43\",\"rgb64\":\"eJz7+vHZVxLR8/Pb9+zafvHxs6/vLq3NNhSX1MrdcAmZfWNRpKqkmDgI2Z1ZgGDPP38GpuZYyZZjUPa6AxcfwPUeO/UAu5mkOhIAMwKTQQ==\",\"candidate\":{\"threshold\":0.26,\"trim\":[0,1],\"ref\":1,\"shape\":[3,9],\"maskSHA\":\"083864c326396f349a27e195bc2cd7645ea29509f52c5f9d9a29d7ccb03f0656\",\"mask64\":\"eJxj+P+f4T8UMMBICAIAJQQU7A==\",\"score\":0.8181818181818182,\"missing\":0.05263157894736842,\"extra\":0.14285714285714285,\"counterform\":true,\"grid\":[3,4,5,6,7,8,12,13,14,15,16,17,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,39,40,41,42,43,44,45,46,47,48,49,50,51,52,53,57,58,59,60,61,62,66,67,68,69,70,71,75,76,77,78,79,80],\"refGrid\":[3,4,5,6,7,12,13,14,15,16,18,19,20,21,22,23,24,25,26,27,28,29,30,31,32,33,34,35,36,37,38,39,40,41,42,43,44,48,49,50,51,52,57,58,59,60,61,66,67,68,69,70,75,76,77,78,79]}}]"):
  scope=tuple(q['scope']);reg=Image.frombytes('RGB',tuple(q['shape']),zlib.decompress(base64.b64decode(q['rgb64'],validate=True)));c=q['candidate'];mm=Image.frombytes('L',tuple(c['shape']),zlib.decompress(base64.b64decode(c['mask64'],validate=True)))
  aa=set(c['grid']);bb=set(c['refGrid']);args=[scope,reg,15.04,tuple(q['ink']),tuple(q['bg']),tuple(q['profile']),c['threshold'],*c['trim'],c['ref'],mm,aa,bb,c['score'],c['missing'],c['extra']]
  yes(lambda reg=reg,scope=scope,q=q:ink_support(reg,(0,0,*reg.size),scope[2],'twentieth',15.04,tuple(q['ink']),tuple(q['bg']),source_scope=scope))
  yes(lambda args=args:need(mfcs_native_float_phase(*args),'exact native source finite selected phase'))
  foreign=reg.copy();px=foreign.getpixel((0,0));foreign.putpixel((0,0),((px[0]+1)%256,px[1],px[2]))
  wrongMask=mm.copy();wrongMask.putpixel((0,0),255-wrongMask.getpixel((0,0)))
  for idx,replacement in ((0,('foreign',scope[1],scope[2])),(1,foreign),(2,15.05),(3,(0,1,2)),(6,.99),(9,99),(10,wrongMask),(12,{99}),(13,.1)):
   forged=list(args);forged[idx]=replacement
   no(lambda forged=forged:need(mfcs_native_float_phase(*forged),'exact source native finite phase mutation rejected'))
 # Three exact current native F signed registered members, old general source gates retained.
 for w in json.loads("[{\"scope\":[[1,4],\"Front plain documentary manufacturer identity\",\"FLUIGENT\",98,0],\"size\":[41,65],\"shaNative\":\"d14cf06e86942b302938b9082ca49b474260246a59cc6a2ae58d1afc0a01dbcb\",\"shaRef\":\"a2b6a217db4b46519ddc890c96472f2c083e495f7437ecab6dab0384b5d97467\",\"missing\":[13,38,39],\"residual\":[0,21],\"nativePacked\":\"AAAAAAAA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//gAAAAAAAAAAAAA\",\"refPacked\":\"AAAAAAAA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//////AA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAA//wAAAAAAAAAAAAA\"},{\"scope\":[[2,5,3,0],\"Rear documentary inactive rocker caption\",\"OFF\",49,1],\"size\":[23,33],\"shaNative\":\"6daa891f2f03006ea06e22d4e423d00f0ab74903c5319b6553091f4ab97c422b\",\"shaRef\":\"ec021fcb38c920883d4a2e6e47b8388dae8ca365b63f11acf34bccdd4af72600\",\"missing\":[],\"residual\":[0,19],\"nativePacked\":\"P//wP//wP//wP//wP//wP//wP4AAP4AAP4AAP4AAP4AAP4AAP4AAP//wP//wP//wP//wP//wP//wP8AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AA\",\"refPacked\":\"AAAAP//wP//wP//wP//wP//wP//wP//wP4AAP4AAP4AAP4AAP4AAP4AAP//wP//wP//wP//wP//wP//wP//wP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAP4AAAAAA\"},{\"scope\":[[2,5,3,0],\"Rear documentary inactive rocker caption\",\"OFF\",49,2],\"size\":[21,33],\"shaNative\":\"216942e414aea3716c72c0c55f241947eac69abb4bd818773812f3a088f3c665\",\"shaRef\":\"e2dfb84d91b3a9f6810f6c2765234e0a219c7a179924418a8a0eceb8239694f7\",\"missing\":[],\"residual\":[0,20],\"nativePacked\":\"H//4H//4H//4H//4H//4H//4H8AAH8AAH8AAH8AAH8AAH8AAH8AAH//4H//4H//4H//4H//4H//4H8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AA\",\"refPacked\":\"AAAAH//4H//4H//4H//4H//4H//4H//4H8AAH8AAH8AAH8AAH8AAH8AAH//4H//4H//4H//4H//4H//4H//4H8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAH8AAAAAA\"}]"):
  scope=(tuple(w['scope'][0]),*w['scope'][1:]);A=Image.frombytes('1',tuple(w['size']),base64.b64decode(w['nativePacked'],validate=True)).convert('L');B=Image.frombytes('1',tuple(w['size']),base64.b64decode(w['refPacked'],validate=True)).convert('L')
  yes(lambda A=A,B=B,scope=scope:member_shape(A,B,'F',scope))
  yes(lambda A=A,B=B,scope=scope:need(mfcs_native_plaque_phase(A,B,scope) is not None,'exact source native F phase'))
  wrongA=A.copy();wrongA.putpixel((0,0),255-wrongA.getpixel((0,0)));wrongB=B.copy();wrongB.putpixel((0,0),255-wrongB.getpixel((0,0)))
  for na,nb,ns in ((wrongA,B,scope),(A,wrongB,scope),(A,B,((999,),*scope[1:])),(A,B,(scope[0],scope[1],scope[2],scope[3]+1,scope[4]))):
   no(lambda na=na,nb=nb,ns=ns:need(mfcs_native_plaque_phase(na,nb,ns) is not None,'exact native plaque phase rejects wrong registered source'))

 oldrun=copy.deepcopy(FIRST_EXPECTED['run']);oldjobs={'total_count':5,'jobs':[dict(x,head_sha=FIRST_HEAD,head_branch=FIRST_BRANCH,run_attempt=1)for x in FIRST_EXPECTED['jobs']]};oldarts={'total_count':5,'artifacts':copy.deepcopy(FIRST_EXPECTED['artifacts'])}
 yes(lambda:need(first_meta_values(oldrun,oldjobs,oldarts)==FIRST_MARK,'exact genuine old official strict RED metadata'))
 for key,value in (('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2),('status','in_progress'),('conclusion','success')):
  no(lambda key=key,value=value:first_meta_values(dict(oldrun,**{key:value}),oldjobs,oldarts))
 for key,value in (('id',0),('conclusion','failure'),('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2)):
  q=copy.deepcopy(oldjobs);q['jobs'][0][key]=value;no(lambda q=q:first_meta_values(oldrun,q,oldarts))
 q=copy.deepcopy(oldjobs);q['jobs'][-1]['steps'][12]['conclusion']='success';no(lambda q=q:first_meta_values(oldrun,q,oldarts))
 for key,value in (('id',0),('size_in_bytes',1),('digest','sha256:'+'0'*64),('expired',True),('name','foreign')):
  q=copy.deepcopy(oldarts);q['artifacts'][0][key]=value;no(lambda q=q:first_meta_values(oldrun,oldjobs,q))
 # Independent exact source shader prospective models. Native current actual
 # receipt replay uses the full finite source list and actual peer images.
 shadeSeen=set()
 for w0 in MFCS_SHADE_ROWS:
  for v0 in w0['points']:
   mode=v0.get('mode','flat');key=(tuple(w0['path']),w0['view'],w0['rect']['width'],tuple(v0['rgb']),mode,tuple(v0['point']) if mode!='flat' else None)
   if key in shadeSeen:continue
   shadeSeen.add(key)
   r0=w0['rect'];ss=dict(asset='physical',pose=w0['pose'],view=w0['view']);cc=oracle(['--camera',ss['view'],r0['width'],r0['height'],'physical'])
   row0=next(q for q in expected(ss)['geometry']if q['path']==w0['path']);pt0=tuple(v0['point']);rgb0=tuple(v0['rgb']);matte0=matte_rgb(w0['image'].split('-')[0])
   rr=oracle(['--rays-normal'],dict(asset='physical',pose=ss['pose'],view=ss['view'],camera=cc,width=r0['width'],height=r0['height'],points=mfcs_shade_points(r0,pt0),raster=True))
   yes(lambda v0=v0,rgb0=rgb0,row0=row0,rr=rr,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,rr,w0['V'],matte0,True),'exact modeled finite current source shade and sampled source geometry, no native claim'))
   no(lambda v0=v0,row0=row0,rr=rr,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,matte0,row0,rr,w0['V'],matte0,True),'never exact matte source shader credit'))
   no(lambda v0=v0,rgb0=rgb0,row0=row0,rr=rr,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,((rgb0[0]+1)%256,*rgb0[1:]),row0,rr,w0['V'],matte0,True),'no arbitrary nearby actual RGB source shader credit'))
   no(lambda v0=v0,rgb0=rgb0,row0=row0,rr=rr,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,rr[:-1],w0['V'],matte0,True),'missing exact registered source ray'))
   altered=copy.deepcopy(rr);altered[0]['hit']['path']=[999]
   no(lambda altered=altered,v0=v0,rgb0=rgb0,row0=row0,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,altered,w0['V'],matte0,True),'foreign actual source shader owner'))
   altered=copy.deepcopy(rr);altered[-1]['hit']['face']+=999
   no(lambda altered=altered,v0=v0,rgb0=rgb0,row0=row0,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,altered,w0['V'],matte0,True),'wrong indexed registered source shader face'))
   altered=copy.deepcopy(rr);altered[0]['hit']['rawWorldNormal']=[0,0,0]
   no(lambda altered=altered,v0=v0,rgb0=rgb0,row0=row0,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,altered,w0['V'],matte0,True),'wrong raw interpolated source normal'))
   if distance(rgb0,matte0)<=3:no(lambda v0=v0,rgb0=rgb0,row0=row0,rr=rr,w0=w0,matte0=matte0:need(mfcs_exact_shade_pixel(v0,rgb0,row0,rr,w0['V'],matte0,False),'near matte needs exact current legal unoccluded light peer'))
 lbl0=dict(visible=True,rect=dict(x=28,y=344.375,right=277,bottom=391))
 yes(lambda:need(mfcs_label_intersects(lbl0,(248,349)),'exact actual panel cover never underlying material'))
 no(lambda:need(not mfcs_label_intersects(lbl0,(248,349)),'actual current source label-covered point cannot receive shader credit'))
 # Immutable second official native RED (real desktop blur, no hidden).
 sr=copy.deepcopy(SECOND_EXPECTED['run']);sj={'total_count':5,'jobs':[dict(x,head_sha=SECOND_HEAD,head_branch=SECOND_BRANCH,run_attempt=1)for x in SECOND_EXPECTED['jobs']]};sa={'total_count':5,'artifacts':copy.deepcopy(SECOND_EXPECTED['artifacts'])}
 yes(lambda:need(second_meta_values(sr,sj,sa)==SECOND_MARK,'exact authentic second official RED metadata and first marker'))
 for key,value in (('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2),('status','in_progress'),('conclusion','success')):
  no(lambda key=key,value=value:second_meta_values(dict(sr,**{key:value}),sj,sa))
 for key,value in (('id',0),('conclusion','success'),('head_sha','0'*40),('head_branch',BRANCH),('run_attempt',2)):
  q=copy.deepcopy(sj);q['jobs'][0][key]=value;no(lambda q=q:second_meta_values(sr,q,sa))
 for name,step in (('capture (desktop)',11),('strict-union',14)):
  q=copy.deepcopy(sj);v=next(v for v in q['jobs']if v['name']==name);next(t for t in v['steps']if t['number']==step)['conclusion']='success';no(lambda q=q:second_meta_values(sr,q,sa))
 for key,value in (('id',0),('size_in_bytes',1),('digest','sha256:'+'0'*64),('expired',True),('name','foreign')):
  q=copy.deepcopy(sa);q['artifacts'][0][key]=value;no(lambda q=q:second_meta_values(sr,sj,q))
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
 print(json.dumps(dict(positive=good,negative=bad)))
SELFTEST_RECEIPT={'positive':1089,'negative':1994}

def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-root',type=pathlib.Path);p.add_argument('--prior-check-only',action='store_true');p.add_argument('--prior-meta-root',type=pathlib.Path);p.add_argument('--prior-second-root',type=pathlib.Path);p.add_argument('--prior-second-check-only',action='store_true');p.add_argument('--prior-second-meta-root',type=pathlib.Path);a=p.parse_args()
 if a.prior_check_only:need(a.prior_root and a.independent,"exact first original official native strict RED history CLI");print(json.dumps(first_raw(a.prior_root,a.independent,a.prior_meta_root),sort_keys=True));return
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
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'mfcs-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 result=[case_check(a.input/('mfcs-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.mfcs.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,priorFirst=first,priorSecond=second,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual optical acquisition or equipment process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
