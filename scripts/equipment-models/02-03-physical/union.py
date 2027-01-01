"""Focused current 02-03 MLA150 documentary physical native proof, no actual laser/optical process or hardware claim."""
import zipfile
import argparse,base64,hashlib,io,json,math,pathlib,re,subprocess,sys,urllib.parse,functools,collections,colorsys
from html.parser import HTMLParser
from PIL import Image,ImageFont,ImageDraw,ImageFilter
HERE=pathlib.Path(__file__).resolve().parent
CASES=('desktop','narrow_320','narrow_390','narrow_768')
ROOT='/simulations/equipment/02-03/review/';ENTRY=ROOT+'index.html';DOC='mla-doc-canvas'
SOURCE='043684b0fa9a5812a82df8654728299935d02793';SOURCE_TREE='71f43398b2b8ea5becdc2a899e4a5a8c1f0123f9'
BASE='f61a565f8e28431fab814ec4996d48542cd3a3de';BRANCH='equipment/qa-02-03-mla150-physical-third-043684'
SCAN_RECEIPT={'positive':4,'negative':29};BROWSER_RECEIPT={'positive':2,'negative':9}
ASSETS=('physical','direct','history');POSE_KEYS=('cut','x','z')
ZERO=dict(cut=False,x=0,z=0)
ASSET_TEXT=[('physical','NIST photo-informed autoloader installation'),('direct','Exact original manual-load metric reference'),('history','Exact original historical reference')]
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
PHOTO='/equipment-reference/crystal-palace/02-03-mla150-autoloader-nist.webp'
PHOTO_ALT='NIST photographed MLA 150 cabinet with separate left autoloader enclosure and right two-display workstation'
PHOTO_ATTRS=dict(src=PHOTO,loading='lazy',width='819',height='615',alt=PHOTO_ALT)
class PhotoHTML(HTMLParser):
 def __init__(self):
  super().__init__(convert_charrefs=True);self.stack=[];self.rows=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if t=='img' and d.get('src')==PHOTO:
   need(len(d)==len(a),'actual unique archived photo HTML attributes')
   self.rows.append((d,list(self.stack)))
  if t not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}:self.stack.append((t,d))
 def handle_endtag(self,t):
  for i in range(len(self.stack)-1,-1,-1):
   if self.stack[i][0]==t:self.stack=self.stack[:i];break
 def handle_startendtag(self,t,a):
  self.handle_starttag(t,a)
  if self.stack and self.stack[-1][0]==t:self.handle_endtag(t)
def exact_photo_declaration(html):
 p=PhotoHTML();p.feed(html);p.close();need(len(p.rows)==1,'exact single actual source archived photo IMG declaration');a,parents=p.rows[0]
 need({k:a.get(k)for k in PHOTO_ATTRS}==PHOTO_ATTRS and len(parents)>=4,'exact current source photo lazy/dimension/alt declaration')
 x,y,z,f=parents[-4:];need(x[0]=='article' and x[1].get('id')=='mla-doc' and y[0]=='section' and y[1].get('id')=='mla-doc-references' and z[0]=='div' and z[1].get('class')=='mla-doc-reference' and f[0]=='figure','exact independent source photo FIGURE and source section ancestry')
 return True
class LabelHTML(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.rows=[]
 def handle_starttag(self,t,a):
  d=dict(a)
  if d.get('id')=='mla-doc-label':
   need(len(d)==len(a),'exact distinct actual source label HTML attributes');self.rows.append((t,d,list(self.stack)))
  if t not in {'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}:self.stack.append((t,d))
 def handle_endtag(self,t):
  for i in range(len(self.stack)-1,-1,-1):
   if self.stack[i][0]==t:self.stack=self.stack[:i];break
 def handle_startendtag(self,t,a):
  self.handle_starttag(t,a)
  if self.stack and self.stack[-1][0]==t:self.handle_endtag(t)
def exact_label_declaration(html):
 p=LabelHTML();p.feed(html);p.close();need(len(p.rows)==1,'exact unique current source floating label declaration');t,a,parents=p.rows[0]
 need(t=='span'and a=={'id':'mla-doc-label','hidden':None,'data-astro-cid-ab7rvccq':None} and len(parents)>=3 and parents[-1][0]=='div'and parents[-1][1].get('id')=='mla-doc-frame'and parents[-2][0]=='section'and parents[-3][0]=='article'and parents[-3][1].get('id')=='mla-doc','exact source-declared sole Astro scoped label attribute and current owner ancestry')
 return True
def photo_initiator(r,root):
 need(r['type']=='Image'and r['url']==root.removesuffix(ROOT)+PHOTO and r['documentURL']==root,'exact current archived source NIST IMG request')
 a=r['initiator'];need(a=={'type':'other'} or type(a)is dict and set(a)=={'type','url','lineNumber','columnNumber'} and a['type']=='parser' and a['url']==root and type(a['lineNumber'])is type(a['columnNumber'])is int and min(a['lineNumber'],a['columnNumber'])>=0,'actual exact sole archived source lazy Image Other or document parser initiator')
 return True
def native_photo_receipt(photo,N,E,origin):
 need(photo['src']==E['source']['photo']['url']==PHOTO and photo['currentSrc']==origin+PHOTO and photo['complete']is photo['current']is True and photo['owner']=='FIGURE'and photo['tag']=='IMG'and photo['dimensions']==[819,615] and photo['attributes']==PHOTO_ATTRS and photo['figureCurrent'] is photo['groupCurrent'] is photo['sectionCurrent'] is photo['articleCurrent'] is True and photo['groupClass']=='mla-doc-reference'and photo['sectionId']=='mla-doc-references'and photo['sectionTag']=='SECTION'and photo['articleId']=='mla-doc' and rect(photo['rect']) and photo['documentToken']==N['documentToken'] and photo['timeOrigin']==N['timeOrigin'] and photo['url']==N['url'] and photo['writes']==0,'actual exact current native NIST lazy IMG source figure/section/article ownership and decoded dimensions')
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
   else:
    native_literal_import(path,init,ownerPath,owner,graph,R,dist,origin,T,ctx)
 elif kind=='Image':
  need(path==PHOTO,'actual only exact archived NIST source IMG');photo_initiator(r,root);exact_photo_declaration(parent(root,{'Document'}))
 elif kind=='Fetch':
  top,ownerPath,call=fetch_top(init,R,dist,origin,T,ctx);native_module_hash(top['url'],R,dist,origin,T,ctx)
  need(path in SOURCE_ASSET_PATHS and ownerPath==sites[0]['file'] and all(v['file']==ownerPath and v['assetFetch']==sites[0]['assetFetch']for v in sites),'actual exact source dynamic registry original asset only')
  site=sites[0]['assetFetch'];need(site['line']==top['lineNumber']==site['endLine']and site['column']<=top['columnNumber']<site['endColumn']and call.startswith('fetch('),'actual immediate source native fetch inside exact frozen AST call')
 else:need(False,'unexpected actual current native resource type')

SOURCE_ASSET_PATHS={'/equipment/02-03/mla150.gltf','/simulations/crystal-palace/working-models/02-03.glb.gz'}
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
 # The producer's wrapper frame itself is an init-script line with no
 # source URL. The first anchored current-origin source frame must own
 # the exact vendor operation; no lower or diagnostic URL mention rescue.
 need(type(stack)is str,'actual native Blob call stack')
 prefix=re.escape(origin)
 hits=[]
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()]* \()?('+prefix+r'/_astro/[^():\s]+\.js):([0-9]+):([0-9]+)\)?\s*',line)
  if m:hits.append(m);break
 need(len(hits)==1,'actual first source module frame in Blob stack');m=hits[0];seen=[q for q in T['scripts']if q['url']==m[1]and q['isModule']is True and q['executionContextId']==ctx['id']];need(len(seen)==1,'actual parsed current default source vendor Blob module');path,call=script_location(m[1],int(m[2])-1,int(m[3])-1,R,dist,origin,T,ctx,seen[0]['scriptId'])
 native_module_hash(m[1],R,dist,origin,T,ctx);need(path.startswith('/_astro/GLTFLoader.')and re.match(r'(?:[$A-Za-z_][$\w]*(?:\.[$A-Za-z_][$\w]*)*\.)?'+re.escape(operation)+r'\(',call),'actual native pinned vendor source Blob URL operation')
 return True
def embedded_blob(N,source,R,dist,origin,T,ctx):
 need(len(source['embedded'])==len(N['blobs'])==3,'exact three historical source PNG native Blobs')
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
DIRECT_BUFFER_SHA='fa365ad3ffaeff584a1dab008eb668acc7c693c5f752b7326f600c657fdd4c62'
def direct_buffer_identity(r,buffers):
 need(len(buffers)==1 and r['url'] in buffers and r['url'].startswith('data:application/octet-stream;base64,')and r['type']in ('Other','Fetch'),'exact sole direct source glTF data URI native resource class')
 data=buffers[r['url']];need(len(data)==15624 and SHA(data)==DIRECT_BUFFER_SHA and r['url']=='data:application/octet-stream;base64,'+base64.b64encode(data).decode('ascii'),'exact pinned original source binary buffer bytes and literal canonical URI')
 return data
BUFFER_METHODS={'fileLoader':'d625256fa818fee875c8eab20e0e453eed3497e4c6336d7e32c14d5739901cf5','gltfLoader':'560e370aee163fb407e7eabb91f48b87805ed55e4bc86a3592b01750b4a9097d'}
def vendor_buffer_owner(proof,kind,p,dist,graph):
 need(p==proof['path']and re.fullmatch(r'/_astro/'+(r'three\.core'if kind=='fileLoader'else 'GLTFLoader')+r'\.[A-Za-z0-9_-]+\.js',p)and proof['methodSHA256']==BUFFER_METHODS[kind],'exact current independently scanned native buffer vendor method')
 b=(dist/p.lstrip('/')).read_bytes();files=[f for f in graph['files']if f['path']==p];need(len(files)==1 and len(b)==proof['bytes']==files[0]['bytes']and SHA(b)==proof['sha256']==files[0]['sha256'],'exact current emitted source vendor bytes and reachable graph identity')
 return True
def frame_point(f,point,fn):
 need(f['functionName']==fn and (f['lineNumber'],f['columnNumber'])==(point['line'],point['column']),'exact native current source vendor point')
 return True
def native_direct_buffer(r,buffers,R,dist,origin,T,ctx,graph):
 data=direct_buffer_identity(r,buffers)
 grants=graph['directBuffer'];need(set(grants)==set(BUFFER_METHODS),'exact current source vendor direct buffer method pair')
 top,p,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);native_module_hash(top['url'],R,dist,origin,T,ctx)
 core=grants['fileLoader'];vendor_buffer_owner(core,'fileLoader',p,dist,graph);frame_point(top,core['point'],'load');need(re.match(r'fetch\([$A-Za-z_][$\w]*\)\.then\(',call),'actual immediate native FileLoader Fetch of direct source data URI')
 frames=r['initiator']['stack']['callFrames'];need(len(frames)>=3,'actual original source glTF native loader ancestry')
 g=grants['gltfLoader']
 for f,name,point,rx in [(frames[1],'',g['loadPoint'],r'load\([$A-Za-z_][$\w]*\.resolveURL\('),(frames[2],'loadBuffer',g['promisePoint'],r'new Promise\(')]:
  native_module_hash(f['url'],R,dist,origin,T,ctx);p,call=script_location(f['url'],f['lineNumber'],f['columnNumber'],R,dist,origin,T,ctx,f['scriptId']);vendor_buffer_owner(g,'gltfLoader',p,dist,graph);frame_point(f,point,name);need(re.match(rx,call),'exact actual current GLTFLoader original embedded buffer ancestry call')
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

 embedded=embedded_blob(N,source,R,dist,origin,T,ctx);ids=[];paths=[];blobRequests=[];D=source['directBuffer'];raw=read(dist/'equipment/02-03/mla150.gltf');buf=raw['buffers'];need(len(buf)==1 and buf[0]['uri']==D['uri'] and D['mimeType']=='application/octet-stream' and D['uri'].startswith('data:application/octet-stream;base64,'),'exact independent current direct glTF URI');data=base64.b64decode(D['uri'].split(',',1)[1],validate=True);need(len(data)==D['bytes']==buf[0]['byteLength'] and SHA(data)==D['sha256'],'exact independent direct source buffer bytes');buffers={D['uri']:data}
 for i,r in R.items():
  p=P[i];z=Z[i];b=B[i];q=S[i];ids.extend([r['order'],p['order'],z['order']]);u=urllib.parse.urlsplit(r['url'])
  need(r['method']=='GET'and p['status']==200 and r['type']==p['type'] and r['url']==p['url']and r['loaderId']==p['loaderId']==F['loaderId']and r['frameId']==p['frameId']==F['id']and r['documentURL']==F['url']and finite_seq(r,['timestamp'])and finite_seq(p,['timestamp'])and finite_seq(z,['time','bytes'])and r['timestamp']<=min(p['timestamp'],z['time'])and r['order']<p['order']<z['order'],'actual current native request response and callback order')
  need(b['representation']in('base64','UTF8')and {k:b[k]for k in ('path','bytes','sha256')}==q,'actual native response body receipt')
  if r['url']in embedded:
   e,data=embedded[r['url']];need(r['type']=='Fetch'and b['representation']=='base64','exact native historical source image fetch class')
   top,ownerPath,call=fetch_top(r['initiator'],R,dist,origin,T,ctx);native_module_hash(top['url'],R,dist,origin,T,ctx);need(ownerPath.startswith('/_astro/three.core.')and call.startswith('fetch('),'actual immediate pinned native ImageBitmapLoader fetch')
   path='source-embedded-png-'+e['sha256'];blobRequests.append(r['url'])
  elif r['url']in buffers:
   need(b['representation']=='base64','exact native source embedded binary response representation')
   data=native_direct_buffer(r,buffers,R,dist,origin,T,ctx,graph);path='source-embedded-buffer-'+SHA(data)
  else:
   transport_owner(r,R,dist,origin,sites,graph,T,ctx)
   need(u.scheme+'://'+u.netloc==origin and not u.fragment and '..'not in u.path.split('/')and '%'not in u.path and u.path.startswith('/'),'actual safe source same-origin path')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;f=dist/path.lstrip('/');ret=root/'published'/path.lstrip('/')
   need(f.is_file()and ret.is_file()and f.resolve().is_relative_to(dist.resolve())and ret.resolve().is_relative_to((root/'published').resolve()),'actual retained safe source path');data=f.read_bytes();need(ret.read_bytes()==data,'actual native retained body independent rebuilt source')
  if path==source['photo']['url']:need(len(data)==source['photo']['bytes'] and SHA(data)==source['photo']['sha256'],'exact independently pinned NIST photo')
  paths.append(path);need(q=={'path':path,'bytes':len(data),'sha256':SHA(data)},'exact native response body current source or original PNG')
 need(len(blobRequests)==3 and set(blobRequests)==set(embedded)and all(paths.count(k)==1 for k in SOURCE_ASSET_PATHS),'exact current original source direct/installed fetches and all three historical PNG transport')
 need(sorted(ids)==list(range(1,len(ids)+1))and T['transportOrdinal']==len(ids),'complete actual native callback chronology')
 need(paths.count(ENTRY)==1 and paths.count(source['photo']['url'])==1 and paths.count('source-embedded-buffer-'+D['sha256'])==1 and any(r['type']=='Document'and r['url']==origin+ROOT for r in R.values())and all(s['file']in paths for s in sites),'actual current route and source module')
 for s in sites:
  b=(dist/s['file'].lstrip('/')).read_bytes();need(len(b)==s['bytes']and SHA(b)==s['sha256'],'exact independently built native source AST module bytes')
 need(graph['islands'] and all(paths.count(q[k])==1 for q in graph['islands'] for k in ('component','renderer')),'all actual current source client-load Astro island scripts accounted')
 return len(R),sorted(set(paths)),ctx['id']
def exact(a,b,m,eps=1e-9):need(near(a,b,eps),m)
def source_pose(p,terminal=False):
 need(set(p)==set(POSE_KEYS) and type(p['cut'])is bool and all(type(p[k])is int and -1<=p[k]<=1 for k in ('x','z')),'exact discrete bounded dry MLA stage indices')
 return p
def source_state(s,E,terminal=True):
 p=source_pose(s['pose'],terminal)
 need(s['asset']in ASSETS and s['view']in E['views'] and (s['asset']=='physical'or s['view']in ('overview','front','left','right','rear'))and s['ownerMap']==579 and set(s['roots'])==set(ASSETS) and len({x['uuid']for x in s['roots'].values()})==3 and s['active']==s['roots'][s['asset']]['uuid'] and s['physical']==s['roots']['physical']['uuid'] and all(v['visible']is(k==s['asset'])for k,v in s['roots'].items()),'exact current three source roots and active documentary model')
 need(type(s['serial'])is int and type(s['generation'])is int and len(s['target'])==3 and all(num(v)for v in s['target']),'actual finite source pose/camera lifecycle')
 B=E['states']['physical']['parts'];parts=s['parts'];need(set(parts)==set(B)=={'main','loader','frame','bridge','zMove','xMove','workstation','wafer','chuck'}and len({x['uuid']for x in parts.values()})==9 and all(x['uuid'] and x['parent'] and x['name'] and x['path'] and len(x['matrix'])==16 and all(num(y)for y in x['matrix'])and type(x['visible'])is bool for x in parts.values()),'actual retained nine exact source physical group and mesh identities')
 for k,w in B.items():
  a=parts[k];pos=list(w['position']);mat=list(w['matrix']);
  if k=='zMove':pos[2]=.06*p['z']
  if k=='xMove':pos[0]=.065*p['x']
  if k in ('zMove','xMove','wafer','chuck'):mat[14]+=.06*p['z']
  if k in ('xMove','wafer','chuck'):mat[12]+=.065*p['x']
  need(a['name']==w['name']and a['path']==w['path']and a['visible'] is w['visible'],'actual same exact physical source group identity')
  exact(a['position'],pos,'native same source dry local carriage transform '+k);exact(a['rotation'],w['rotation'],'native exact unchanged source rotation '+k);exact(a['matrix'],mat,'native exact staged source world transform '+k)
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
FONT=str(HERE.parents[2]/'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf')
def geom_check(g,E,N,sites,origin,history,paintIDs):
 s=g['source'];source_state(s,E);ex=expected(s);rows=g['meshes'];want=ex['geometry'];need(len(rows)==len(want)==E['counts'][s['asset']]['meshes'] and len({tuple(r['path'])for r in rows})==len(rows)and len({r['uuid']for r in rows})==len(rows),'complete unique actual current physical source mesh path/UUID roster')
 parents={():s['active']};reverse={s['active']:()};bypath={tuple(r['path']):r for r in rows}
 for r,z in zip(rows,want):
  for k in ('path','name','originalName','parent','owner','action','effectiveAction','visible','ancestorVisible','material','matrix','inverse','position','normal','uv','index'):exact(r[k],z[k],'exact actual current source mesh attribute/material/pose '+k+' '+z['name'])
  pa=tuple(r['path'][:-1]);pid=r['parentUUID'];need(pid and (pa not in parents or parents[pa]==pid)and (pid not in reverse or reverse[pid]==pa)and (pid==bypath[pa]['uuid']if pa in bypath else pid not in {v['uuid']for v in rows}),'actual same native source parent/path graph')
  parents[pa]=pid;reverse[pid]=pa;key=(s['asset'],tuple(r['path']));need(history.setdefault(key,(r['uuid'],pid))==(r['uuid'],pid),'same actual native source mesh and parent identities across pose/asset')
 if s['asset']=='physical':
  parts_exact(s,ex)
  for k in ('wafer','chuck'):
   r=next(v for v in rows if v['path']==s['parts'][k]['path']);need(r['uuid']==s['parts'][k]['uuid'] and r['parentUUID']==s['parts'][k]['parent'] and r['name']==s['parts'][k]['name'],'actual same physical source wafer/chuck mesh identities')
 need(not g['labels'] and not ex['labels'],'no invented texture typography; physical source legends are indexed geometry')
 return 0
def camera_named(c,view):
 r=c['rect'];w=oracle(['--camera',view,r['width'],r['height']])
 for k in ('matrix','projection','inverse','position','left','right','top','bottom','near','far','zoom'):exact(c[k],w[k],'actual exact independently rebuilt named orthographic source camera '+k)
LABEL_DATASET={'astroCidAb7rvccq':''}
FLOW_ROWS=[('','H3','',None),('','P','',None),('','DIV','mla-doc-tools',None),('mla-doc-views','DIV','mla-doc-tools',None),('','DIV','mla-doc-tools','Illustrative dry stage controls'),('mla-doc-pose','P','',None)]
def flow_shape(flow,rect0,scroll,controls=None,zero=False):
 need(type(flow)is dict and set(flow)=={'scroll','section','rows','owner','canvas','controls'}and flow['scroll']==scroll and len(flow['rows'])==6,'actual exact current native source upstream flow and scroll roster')
 rows=flow['rows'];nodes=[flow['section'],*rows,flow['owner'],flow['canvas']]
 need(all(type(a)is dict and set(a)=={'id','tag','current','parentCurrent','rect','className','ariaLabel','text'}and a['current']is a['parentCurrent']is True and type(a['text'])is str for a in nodes),'actual exact current native source direct layout owner elements')
 need([(a['id'],a['tag'],a['className'],a['ariaLabel'])for a in rows]==FLOW_ROWS and flow['section']['tag']=='SECTION'and flow['section']['id']==''and flow['owner']['id']=='mla-doc-frame'and flow['owner']['className']=='mla-doc-frame'and flow['owner']['tag']=='DIV'and flow['canvas']['id']==DOC and flow['canvas']['tag']=='CANVAS','actual exact source section/row/frame/canvas ownership roster')
 need(flow['canvas']['rect']==rect0 and (zero or flow['owner']['rect']==rect0)and all(rect(a['rect'])for a in [flow['section'],*rows,flow['owner']]),'actual exact source upstream owner and canvas rectangles')
 if controls is not None:need(flow['controls']==controls,'actual exact snapshot current source controls in source upstream flow')
 need(rows[5]['text']==flow['controls']['pose'] and flow['controls']['commands']['cut']['text'] in rows[4]['text'] and rows[0]['text']=='01 · Physical instrument','actual exact native source flow pose/cut/section captions')
 return True
def flow_page(a,flow):
 r=a['rect'];x,y=flow['scroll'];return (r['x']+x,r['y']+y,r['width'],r['height'])
def source_control_reflow(q,frame,next_frame,before,case,action):
 c=q['camera'];s=q['source'];old=frame['flowBefore'];new=q['layout']['flow'];need(old==frame['flowAfter'],'actual source upstream rows unchanged during exact native renderer call')
 flow_shape(old,frame['rect'],frame['scroll']);flow_shape(new,c['rect'],c['scroll'],q['controls'])
 # No arbitrary vertical offset: only these exact source control publications
 # from the current finite action plan may account for a layout change.
 if case=='narrow_320' and action=='return-physical':
  index=5;need(before['source']['asset']=='history' and s['asset']=='physical' and s['view']=='overview'and s['pose']==ZERO and old['controls']['pose']=='Original reference · dry controls disabled' and new['controls']['pose']=='Dry stage X 0 · Z 0'and old['controls']['asset']['value']==new['controls']['asset']['value']=='physical','actual exact source return from original reference changes the upstream pose caption')
 elif case=='narrow_768' and action=='restore-exterior':
  index=4;need(before['source']['asset']==s['asset']=='physical'and before['source']['pose']==dict(ZERO,cut=True) and s['pose']==ZERO and before['source']['view']==s['view']=='stage' and old['controls']['commands']['cut']['text']=='Restore exterior skin'and old['controls']['commands']['cut']['pressed']=='true'and new['controls']['commands']['cut']['text']=='Inspect internal structure'and new['controls']['commands']['cut']['pressed']=='false' and old['controls']['pose']==new['controls']['pose']=='Dry stage X 0 · Z 0','actual exact source restoring exterior changes upstream dry control caption and flex wrap')
 else:need(False,'unexpected source row reflow outside exact current source action scope')
 need(old['scroll']==new['scroll'] and flow_page(old['section'],old)[:3]==flow_page(new['section'],new)[:3],'exact source section origin/width and unchanged actual native scroll')
 A=[*old['rows'],old['owner']];B=[*new['rows'],new['owner']]
 P=[flow_page(a,old)for a in A];Q=[flow_page(b,new)for b in B]
 need(all(p[0]==z[0]and p[2]==z[2]and (i==index or p[3]==z[3])for i,(p,z)in enumerate(zip(P,Q))) and P[0][:2]==Q[0][:2],'actual upstream source row widths and only exact named row height changes')
 need(all(a['text']==b['text']for i,(a,b)in enumerate(zip(old['rows'],new['rows']))if i!=index),'only exact changed source text row')
 need(all(P[i+1][1]-P[i][1]-P[i][3]==Q[i+1][1]-Q[i][1]-Q[i][3]for i in range(6)),'actual source upstream inter-row gap and source frame adjacency exact')
 delta=Q[index][3]-P[index][3];need(delta!=0 and Q[-1][1]-P[-1][1]==delta and flow_page(new['canvas'],new)[1]-flow_page(old['canvas'],old)[1]==delta,'exact actual native changed source row height accounts for all source canvas page translation')
 need(frame['source']['asset']==s['asset']and frame['source']['pose']==s['pose'] and frame['source']['active']==s['active']and frame['source']['view']==s['view']and frame['source']['serial']==s['serial'] and frame['scene']==c['scene']and frame['camera']==c['camera']and frame['context']==c['context']and frame['backingAfter']==c['backing']and frame['pixelRatio']==c['pixelRatio']and near(frame['cameraMatrix'],c['matrix'])and near(frame['projection'],c['projection']),'actual same rendered source pose, scene, camera, projection/backing during upstream reflow')
 l=q['layout']['label'];need(l['hidden'] is True and l['visible'] is False and l['dataset']==LABEL_DATASET and not l['nodes'] and not l['members'],'actual source reflow holds old label hidden and no stale owner metadata')
 r=frame['rect'];need(s['lastFrame']==dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1]),'actual stale CSS translation only, source last completed native render lease retained')
 need(frame['afterOrdinal']<q['ordinal']<next_frame['ordinal'] and next_frame['source']['asset']==s['asset'] and next_frame['source']['active']==s['active'] and next_frame['source']['pose']==s['pose'] and next_frame['source']['view']==s['view'] and next_frame['source']['serial']==s['serial'] and next_frame['scene']==c['scene']and next_frame['camera']==c['camera']and next_frame['context']==c['context']and next_frame['backingAfter']==c['backing'] and near(next_frame['cameraMatrix'],c['matrix']) and near(next_frame['projection'],c['projection']),'actual next genuine current source redraw before any source mutation with unchanged geometry/camera')
 flow_shape(next_frame['flowBefore'],next_frame['rect'],next_frame['scroll']);need(flow_page(next_frame['flowBefore']['canvas'],next_frame['flowBefore'])==flow_page(new['canvas'],new),'actual next genuine source redraw uses exact reflowed page rectangle')
 return True
def native_reflow_roster(C,N,case):
 S={q['name']:q for q in C['snapshots']};A={a['name']:a for a in C['actions']};frames={f['ordinal']:f for f in N['frames']};allowed={}
 plan={'narrow_320':('return-physical','return-physical:after','site-dark:before'),'narrow_768':('restore-exterior','restore-exterior:after','original-direct:before')}.get(case)
 for q in C['snapshots']:
  c=q['camera'];f=frames[c['renderOrdinal']];flow_shape(q['layout']['flow'],c['rect'],c['scroll'],q['controls'],q['name']=='zero:held')
  if c['rect']['height']==0:continue
  flow_shape(f['flowBefore'],f['rect'],f['scroll']);flow_shape(f['flowAfter'],f['rect'],f['scroll'])
  if c['rect']==f['rect'] or all(abs(c['rect'][k]+c['scroll'][j]-f['rect'][k]-f['scroll'][j])<=1e-8 for j,k in enumerate(('x','y'))):continue
  if q is C['snapshots'][0]:continue # existing initial font settling proof unchanged
  need(plan and q['name']in plan[1:],'unexpected actual current native source layout reflow')
  action=plan[0];a=A[action];need(a['kind']==('asset'if action=='return-physical'else'button') and (a.get('target')=='physical'if action=='return-physical'else a.get('control')=='cut'),'actual exact source named action owns native control publication')
  before=S[a['before']];after=S[a['after']];need(before['ordinal']<f['ordinal']<after['ordinal']<=q['ordinal'],'actual current source render and post-control publication in exact source action')
  next_frames=[r for r in N['frames']if q['ordinal']<r['ordinal']];need(next_frames,'actual next source redraw after upstream layout proof');next_frame=next_frames[0]
  need(not any(q['ordinal']<r['ordinal']<next_frame['ordinal']for r in N['arms']+N['hits'])and not any(q['ordinal']<S[i['before']]['ordinal']<next_frame['ordinal']for i in C['images']),'no native source ray/image while CSS source lease awaiting exact redraw')
  source_control_reflow(q,f,next_frame,before,case,action);allowed[q['name']]=True
 if allowed:need(set(allowed)==set(plan[1:]),'complete actual exact paired source reflow snapshot roster, no single or extra row')
 return allowed

def camera_check(c,s,frame,allow_zero=False,initial=False,reflow=False):
 need(c['currentCanvas']is True and c['context']==frame['context']and c['scene']==frame['scene']and c['camera']==frame['camera']and c['active']==s['active']and c['renderOrdinal']==frame['ordinal'] and len(c['matrix'])==len(c['projection'])==len(c['inverse'])==16 and all(num(x)for x in c['matrix']+c['projection']+c['inverse']) and c['near']==.01 and c['far']==30 and .65<=c['zoom']<=6 and c['pixelRatio']==1,'current retained actual native source orthographic camera and renderer')
 if allow_zero:
  need(c['rect']['height']==0,'actual zero source viewport');return
 need(rect(c['rect']) and c['backing']==[math.floor(c['rect'][k])for k in ('width','height')]and min(c['backing'])>0,'exact CSS and floor source backing domain')
 exact(c['matrix'],frame['cameraMatrix'],'actual current camera vs latest actual source render');exact(c['projection'],frame['projection'],'actual projection vs latest actual source render')
 need(c['backing']==frame['backingAfter']and [c['rect'][k]for k in ('width','height')]==[frame['rect'][k]for k in ('width','height')],'same source actual render/backing geometry')
 if c['rect']!=frame['rect']:
  translation=all(abs(c['rect'][k]+c['scroll'][j]-frame['rect'][k]-frame['scroll'][j])<=1e-8 for j,k in enumerate(('x','y')))
  need(translation or reflow is True or initial and c['rect']['x']==frame['rect']['x']and c['scroll']==frame['scroll'],'only exact native document scroll translation, source-owned control reflow or initial pre-font layout settling')
 if not c['nativeLost']:
  need(frame['source']['active']==s['active']and frame['source']['pose']==s['pose'],'latest actual native rendered source canonical dry pose')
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
def label_check(x,E,N,sites,origin):
 s=x['source'];c=x['camera'];l=x['layout']['label'];o=x['layout']['owner'];need(l['id']=='mla-doc-label'and l['parent']=='mla-doc-frame'and l['current']is True,'exact current native source floating label owner')
 if not l['visible']:
  need(l['hidden']is True and not any(k in l['dataset']for k in ('owner','anchorX','anchorY','sourceAsset','shifted')) and not l['nodes'] and not l['members'],'actual hidden source label clears stale geometric identity');return
 need(not l['hidden'] and l['checked']and l['offsetOwner']and s['selected'] and s['anchor'] and l['text']==s['selected']==s['anchor']['name']==l['dataset']['owner']and l['fontReady']is True and l['dataset']['sourceAsset']==s['asset'],'actual exact source selected owner native visible label')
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
 need(l['dataset']['shifted']==str(expectedXY!=[ax-m['width']/2,ay-m['height']-8]).lower(),'actual exact source clamped label metadata')
 st=l['style'];need('Twentieth Century'in st['fontFamily']and st['fontWeight']=='700'and st['fontStyle']=='normal'and abs(float(st['fontSize'].removesuffix('px'))-.88*float(st['rootFontSize'].removesuffix('px')))<.001 and st['position']=='absolute'and st['pointerEvents']=='none','actual exact source floating label native font and DOM style')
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
def snapshot_check(q,E,N,sites,origin,viewport,initial=False,zero=False,reflow=False):
 s=q['source'];source_state(s,E);c=q['camera'];l=q['layout'];g=q['graphics'];need(q['theme'] in ('light','dark') and not q['hidden']and q['writes']==0 and q['documentToken']==N['documentToken']and q['timeOrigin']==N['timeOrigin'],'actual current standalone source document and no product writes')
 need(l['viewport']==list(viewport)and l['scroll'][0]==0 and 0<l['root']['client'][0]<=viewport[0]and l['root']['scroll'][0]<=l['root']['client'][0]and l['body']['scroll'][0]<=l['body']['client'][0],'actual current source no horizontal document overflow')
 a=l['article'];o=l['owner'];d=l['canvas'];need(a['tag']=='ARTICLE'and a['current']is True and 'mla-doc'in a['className'].split()and o['id']=='mla-doc-frame'and o['tag']=='DIV'and o['current']is True and d['id']==DOC and d['tag']=='CANVAS'and d['current']is True and inside(o['rect'],a['rect'],.001),'actual current source article and native canvas owner')
 if not zero:need(rect(d['rect'])and inside(d['rect'],o['rect'],.001),'actual native current canvas fully within source frame')
 exact(c['rect'],d['rect'],'actual current source camera CSS canvas receipt')
 f=[v for v in N['frames']if v['afterOrdinal']<q['ordinal']];need(f and f[-1]['ordinal']==g['lastFrame']==c['renderOrdinal']and g['context']==1 and g['bad']==0 and g['nativeLost']is c['nativeLost'],'exact latest completed actual native source renderer and healthy draw ledger')
 camera_check(c,s,f[-1],zero,initial,reflow)
 buttons=q['controls'];op=buttons['asset'];need(op['id']=='mla-doc-asset'and op['tag']=='SELECT'and op['current']is True and op['value']==s['asset']and [(x['value'],x['text'])for x in op['options']]==ASSET_TEXT and all(x['disabled']is False and x['selected']is(x['value']==s['asset'])for x in op['options']),'actual current exact source asset native select roster')
 unavailable=zero or c['nativeLost'];need(op['disabled']is unavailable,'actual current source readiness native control')
 p=s['pose'];valid={'cut':True,'x-minus':p['cut']and p['x']>-1,'x-plus':p['cut']and p['x']<1,'z-minus':p['cut']and p['z']>-1,'z-plus':p['cut']and p['z']<1,'park':p['cut']and(p['x']!=0 or p['z']!=0)}
 need(set(buttons['commands'])==set(valid),'actual exact six source dry command roster')
 for k in valid:
  b=buttons['commands'][k];need(b['id']=='mla-doc-'+k and b['tag']=='BUTTON'and b['current']is True and b['disabled']is (unavailable or s['asset']!='physical' or not valid[k]),'actual native current source dry control state '+k)
 vv=buttons['views'];need([v['view']for v in vv]==list(E['views'])and all(v['current'] is True and v['pressed']==str(v['view']==s['view']).lower()and v['disabled']is(unavailable or s['asset']!='physical'and v['view']not in ('overview','front','left','right','rear'))for v in vv),'actual exact source native view controls')
 cut=buttons['commands']['cut'];need(cut['text']==('Restore exterior skin'if p['cut']else 'Inspect internal structure')and cut['pressed']==str(p['cut']).lower(),'exact actual source dry cut inspection caption')
 need(buttons['pose']==(f"Dry stage X {p['x']} · Z {p['z']}" if s['asset']=='physical'else 'Original reference · dry controls disabled'),'actual source dry stage pose caption')
 if unavailable:
  need(not l['label']['visible']and buttons['status']==('Native graphics lost. Dry pose retained.'if c['nativeLost']else'Verified current model unavailable.'),'unavailable current source clears floating label and holds truthful status')
 else:
  title=dict(ASSET_TEXT)[s['asset']]
  want=title+' · '+(('Illustrative inspection mask; not an open machine.'if p['cut']else'Exterior view; closed documentary skin.')+f" Dry stage position {p['x']}, {p['z']} (unitless illustrative indices)." if s['asset']=='physical'else'Source meshes unchanged; rigid +1.15 m Z placement for metric comparison.'if s['asset']=='history'else'Source meshes unchanged. Original numerical simulator is separate.')
  need(buttons['status']==want,'actual current source caption no actual machine operation');label_check(q,E,N,sites,origin)
 if s['selected'] is None:need(buttons['part']=='Select a visible component.','actual current source no selection caption')
 else:
  a=s['anchor'];ex=expected(s);r=next(v for v in ex['geometry']if v['path']==a['path']);desc=E['descriptions'].get(r['owner'],'Immutable original reference mesh; not a measured manufacturer component.')
  need(buttons['part']==s['selected']+' · '+desc,'actual exact source selected documentary component caption')
 return True
def source_clock(N,E):
 need(N['observer']['ordinal']==1 and N['observer']['readyState']=='loading'and N['observer']['article']is N['observer']['canvas']is False and N['contexts']==1 and N['writes']==[] and N['stats']['bad']==0 and len(N['binds'])==1,'actual source bootstrap before DOM, sole actual renderer, no product writes')
 rows=[]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  a=N[k];need(all(x['ordinal']<z['ordinal']and x['time']<=z['time']for x,z in zip(a,a[1:])),'exact native family chronology '+k);rows+=a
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
 z=dict(p);source_pose(p)
 if k=='cut':z['cut']=not p['cut']
 elif k=='park':need(p['cut'],'actual open documentary mask before stage motion');z['x']=z['z']=0
 else:
  need(p['cut']and k in ('x-minus','x-plus','z-minus','z-plus'),'actual exact enabled dry stage command')
  axis,sign=k.split('-');z[axis]+=1 if sign=='plus'else -1
 return source_pose(z)
def interval(N,x,z,key):return [r for r in N[key]if x['ordinal']<r['ordinal']<z['ordinal']]
def motion_check(k,a,z,N,click):
 p=a['source']['pose'];q=transition(p,k);need(p!=q and z['source']['pose']==q,'actual exact source canonical dry stage or mask transition')
 fs=interval(N,a,z,'frames');target=[f for f in fs if f['source']['pose']==q]
 bubble=[e for e in interval(N,a,z,'events') if e['stage']=='bubble' and e['token']==click['token'] and e['type']=='click' and e['id']==click['id']];need(len(bubble)==1 and target and click['ordinal']<target[0]['ordinal']<target[0]['afterOrdinal']<bubble[0]['ordinal'] and all(f['source']['pose'] in (p,q) for f in fs)and fs[-1]['source']['pose']==q,'actual source native completed current stage/mask physical render after trusted click')
 need(z['source']['active']==a['source']['active'] and z['source']['serial']==a['source']['serial']+1 and z['source']['selected']==a['source']['selected'],'actual same source retained selected mesh across dry stage movement')
 # Discrete dry preview; actual native parts world transforms are independently checked for every frame.
def single_click(rows,id=None,view=None):
 a=[r for r in rows if r['stage']=='early'and r['type']=='click'and r['trusted']is r['targetCurrent']is True and (r['id']==id if id else r['view']==view)and r['tag']=='BUTTON'];need(len(a)==1,'actual one trusted current source-owned button click');return a[0]
def pointer_pair(rows,p):
 a=[r for r in rows if r['stage']=='early'and r['type']in ('pointerdown','pointerup')and r['id']==DOC]
 need(len(a)==2 and [r['type']for r in a]==['pointerdown','pointerup']and a[0]['pointerId']==a[1]['pointerId']and [r['buttons']for r in a]==[1,0]and all(r['trusted']is r['targetCurrent']is r['pointOwnsCanvas']is r['primary']is True and r['button']==0 and r['pointerType']=='mouse'and r['context']==1 and not r['nativeLost']for r in a),'actual native source same trusted current pointer pair')
 need(abs(a[0]['x']-p[0])<=1 and abs(a[0]['y']-p[1])<=1,'actual native source exact planned CSS initial pointer')
 return a
def ray_check(a,x,z,G,N,E,sites,origin,used):
 arm=interval(N,x,z,'arms');hits=interval(N,x,z,'hits');need(len(arm)==len(hits)==1,'one actual native source release arm and one subsequent real source intersection')
 u=arm[0];h=hits[0];v=pointer_pair(interval(N,x,z,'events'),a['point']);up=v[-1]
 need(v[0]['ordinal']<up['ordinal']==h['eventOrdinal']==u['eventOrdinal']<u['ordinal']==h['armOrdinal']<h['ordinal'] and up['token']==u['eventToken']==h['eventToken'] and h['ordinal']not in used,'exact actual native source pointer release arm and return chronology');used.add(h['ordinal'])
 w=u['witness'];c=u['camera'];r=c['rect'];need(w['pose']==x['source']['pose']==c['pose'] and w['source']==x['source']['active']==c['active']and w['asset']==x['source']['asset']and w['view']==x['source']['view']and w['serial']==x['source']['serial'],'same native source exact down/up witness')
 exact(w['box'],{k:r[k]for k in ('x','y','width','height')},'actual source dry pointer CSS box');exact(w['camera'],c['matrix'],'source witness actual native camera');exact(w['projection'],c['projection'],'source witness native projection')
 exact(c['matrix'],x['camera']['matrix'],'exact source actual pre-action camera matrix');exact(c['projection'],x['camera']['projection'],'same actual current pre-action source camera projection')
 f=[r0 for r0 in N['frames']if r0['afterOrdinal']<u['ordinal']];need(f and f[-1]['ordinal']==c['renderOrdinal'] and c['context']==1 and f[-1]['rect']==r and f[-1]['backingAfter']==c['backing'] and f[-1]['source']['pose']==w['pose'] and f[-1]['source']['active']==w['source'],'actual source release owns exact post-scroll current completed native render and source pose')
 lease=dict(x=r['x'],y=r['y'],width=r['width'],height=r['height'],ratio=c['pixelRatio'],w=c['backing'][0],h=c['backing'][1]);need(c['lastFrame']==lease and f[-1]['afterOrdinal']<u['ordinal'],'exact source current frame lease at native release')
 px=up['x']-r['x'];py=up['y']-r['y'];need(abs(up['x']-a['point'][0])<=1 and abs(up['y']-a['point'][1])<=1,'native actual pointer release at planned source point')
 ex=oracle(['--ray'],dict(asset=x['source']['asset'],pose=x['source']['pose'],view=x['source']['view'],camera=c,width=r['width'],height=r['height'],x=px,y=py))
 need(h['camera']==u['camera']and near(a['independentRay'],ex,1e-9),'actual retained independent source ray and same native arm camera');loc=a['locator'];need(loc['hit']['name']==a['mesh']and loc['hit']['owner']==a['target']and loc['hit']['effectiveAction']==a['action']and abs(round(r['x']+loc['x'])-a['point'][0])<=2 and abs(round(r['y']+loc['y'])-a['point'][1])<=2,'actual retained reciprocal exact selected source locator near real click');exact(u['origin'],ex['origin'],'actual source ray origin independent');exact(u['direction'],ex['direction'],'actual source ray direction independent');exact(h['origin'],u['origin'],'actual same ray after native source release resume');exact(h['direction'],u['direction'],'actual same ray direction after native source resume')
 v=h['hit'];e=ex['hit'];need(v and e and v['name']==a['mesh']and v['owner']==a['target']and v['effectiveAction']==a['action'],'actual exact native first visible physical owner/action')
 for k in ('name','path','owner','action','effectiveAction','face','distance','world','local'):exact(v[k],e[k],'actual independent source first visible nearest '+k)
 pre=G[a['preGeometry']];need(pre['source']==x['source']and pre['camera']==x['camera'],'native source actual pre-action exact scene geometry');m=next(r for r in pre['meshes']if r['path']==v['path']);need(m['uuid']==v['uuid']and m['name']==v['name'],'actual current source native first-hit mesh UUID/path')
 need(z['source']['selected']==a['mesh']and z['source']['anchor']['uuid']==v['uuid']and z['source']['anchor']['path']==v['path'],'actual exact source selected physical mesh identity')
 exact(z['source']['anchor']['local'],v['local'],'actual source local retained same selected physical anchor')
 need(a['action'] is None and x['source']['pose']==z['source']['pose'],'passive actual source owner no invented machine action')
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
 relevant=[e for e in rows if e['id']=='mla-doc-asset'and e['type']in ('keydown','input','change','keyup')]
 plan=[(k,stage)for k in ('keydown','input','change','keyup')for stage in ('early','bubble')]
 need([(r['type'],r['stage'])for r in relevant]==plan and len({r['token']for r in relevant})==4 and all(type(r['token'])is int and r['token']>0 for r in relevant),'actual complete trusted native SELECT down/input/change/up early and bubble roster')
 for i,r in enumerate(relevant):
  t,stage=plan[i];prior=i<5;value=old['asset']if t=='keydown'else new['asset'];src=old if prior else new;sel=x['controls']['asset']if t=='keydown'else z['controls']['asset']
  need(r['id']==sel['id']=='mla-doc-asset'and r['tag']==sel['tag']=='SELECT'and r['trusted']is r['targetCurrent']is True and r['phase']==(1 if stage=='early'else 3)and r['key']==(key if t in ('keydown','keyup')else None),'actual native trusted owned SELECT key, input, change and completed bubble phase')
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
  click=single_click(rows,'mla-doc-'+a['control']);motion_check(a['control'],x,z,N,click)
 elif k=='view':
  single_click(rows,view=a['target']);p=dict(x['source']['pose'])
  if x['source']['asset']=='physical':p['cut']=E['views'][a['target']].get('cut',False)
  need(z['source']['view']==a['target']and z['source']['pose']==p,'actual source exact named camera and documentary cut only');camera_named(z['camera'],a['target'])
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
 # Exact current source uses HemisphereLight(0xffffff,0x62676c,1.7),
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
 v=[lin(a)*lin(b)*1.7*(1-metalness)/math.pi*1.05/.6 for a,b in zip(bytes.fromhex(col),bytes.fromhex('62676c'))]
 rows=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777))
 a=[sum(x*y for x,y in zip(v,row))for row in rows]
 f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a]
 floor=max(0,min(1,sum(x*y for x,y in zip(f,(1.4994,.50429,.9963)))/3))
 return max(0,math.floor(255*srgb(floor))-1)
# Exact historical source PNG maps (only three immutable owner paths).
# Nine source maps are not assumed; these three actual embedded bodies
# have exact known dimensions and original mesh identity. The material is
# the source white, opaque unlit MeshBasic; Three r182 ACES1.05 output.
MAP_MEMBERS={(0,29):('mesh_6',640,360,'1447b31932ce8c2e675c923e9d4f92b178ba1049f1d906681768a8df326e5018'),(0,30):('mesh_7',640,360,'9a5bdb54c35118107f791b80b3bf3a699310ae398f841f52a14ad91f37e54150'),(0,66):('mesh_13',760,100,'a8aec419a74af8adb491d819f9291b4daa767483b6431072fe5c2ea5855063ec')}
MAP_PALETTES={}
def srgb_linear(r):
 v=r/255
 return v/12.92 if v<=.04045 else ((v+.055)/1.055)**2.4
def map_tone(v):
 A=((.59719,.35458,.04823),(.076,.90834,.01566),(.0284,.13383,.83777));B=((1.60475,-.53108,-.07367),(-.10208,1.10813,-.00605),(-.00327,-.07276,1.07602))
 v=[x*1.05/.6 for x in v];a=[sum(x*y for x,y in zip(v,r))for r in A];f=[(x*(x+.0245786)-.000090537)/(x*(.983729*x+.432951)+.238081)for x in a];out=[max(0,min(1,sum(x*y for x,y in zip(f,r))))for r in B]
 return tuple(round(255*(12.92*x if x<=.0031308 else 1.055*x**.41666-.055))for x in out)
def map_palettes(E):
 if MAP_PALETTES:return
 for e in E['source']['embedded']:
  need(len(e['owners'])==1,'exact original historical map owner roster');o=e['owners'][0];k=tuple(o['path'])
  need(MAP_MEMBERS[k]==(o['name'],e['width'],e['height'],e['sha256']),'exact three historical source map mesh/dimensions/digest')
  b=base64.b64decode(e['base64'],validate=True);need(SHA(b)==e['sha256']and len(b)==e['bytes'],'exact original source map bytes')
  with Image.open(io.BytesIO(b))as im:rank=sorted(im.convert('RGB').getcolors(1<<24),reverse=True)
  need(len(rank)<=256 and len(rank)>=2,'finite exact source old PNG palette')
  # Actual old PNG anti-aliased captions have one or two dominant inks and
  # a neutral backing. Include exact all 8-bit source palette samples and
  # linear interpolants with the actual six most prevalent colors, which
  # model a local source filtering mixture; this is not arbitrary hue
  # admission and does not claim an exact UV sample or texture lighting.
  allv=[tuple(srgb_linear(c)for c in pix)for _,pix in rank];major=allv[:6];pal={map_tone(v)for v in allv}
  for a in allv:
   for z in major:
    for i in range(1,64):
     t=i/64;pal.add(map_tone([x+(y-x)*t for x,y in zip(a,z)]))
  MAP_PALETTES[k]=pal
 need(set(MAP_PALETTES)==set(MAP_MEMBERS),'exact independent source palette owner set')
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
   k=tuple(row['path']);need(k in MAP_MEMBERS and MAP_MEMBERS[k][:3]==(row['name'],m['map']['width'],m['map']['height']) and m['map']['flipY']is False and col=='ffffff' and m['metalness']is m['roughness']is None,'exact original historical source textured unlit owner, not arbitrary texture')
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
 eligible=0;pixels=0;crossPixels=0
 for row,path,ids,side in candidates:
  if not all(rays[i]['hit']and rays[i]['hit']['path']==row['path']for i in ids):continue
  eligible+=1;colors=[im.getpixel(p)for p in path];pixels+=len(colors)
  # Native exact background-colored gaps may not split a continuous
  # independently ray-proved opaque surface. Isolated single-pixel AA
  # and local normal/texture shading retain the source-specific support.
  absent=[distance(p,matte)<=3 for p in colors]
  need(not any(a and b for a,b in zip(absent,absent[1:])) and sum(material_color(p,row,matte)for p in colors)>=math.ceil(.85*len(colors)),'actual continuous source material silhouette bridge, not disconnected ray markers')
  cross=[im.getpixel(p)for p,i in side if rays[i]['hit']and rays[i]['hit']['path']==row['path']];crossPixels+=len(cross)
  if cross:need(sum(material_color(p,row,matte)for p in cross)>=math.ceil(.85*len(cross))and sum(distance(p,matte)<=3 for p in cross)<=math.floor(.10*len(cross)),'actual independent same source bridge cross-section, not a one-pixel synthetic connector')
 need(eligible>=1 and pixels>=4 and crossPixels>=2,'actual independently reciprocal continuous opaque source silhouette and cross-section')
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
 bridges,pixels,cross=source_bridge_proof(im,stable,s,c,r,L,matte)
 return dict(matte=goodMiss,foreground=goodHit,owners=len(owners),bridges=bridges,bridgePixels=pixels,bridgeCrossPixels=cross,denseSamplePixels=densePixels,denseSampleGroups=denseGroups)
def label_raster(im,x):
 l=x['layout']['label']
 if not l['visible']:return 0
 st=l['style'];col=rgb(st['color']);bg=rgb(st['background']);size=float(st['fontSize'].removesuffix('px'));n=0
 for m in l['members']:
  if m['char'].isspace():continue
  r=m['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['right']),math.ceil(r['bottom']))
  ink_support(im,box,m['char'],'twentieth',size,col,bg);n+=1
 need(n>=1,'actual selected native source floating label pixels');return n
IMAGE_NAMES='light-physical-overview light-physical-controls light-physical-stage light-physical-wafer light-physical-moved light-original-direct light-original-history dark-physical-overview dark-physical-controls dark-physical-wafer'.split()
def image_check(i,x,z,g,root,viewport):
 r=x['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
 need(i['clip']==clip and 0<=clip[0]<clip[2]<=viewport[0]and 0<=clip[1]<clip[3]<=viewport[1],'actual exact complete source canvas image crop')
 need(x['ordinal']<g['ordinal']<g['afterOrdinal']<z['ordinal']and x['camera']==z['camera']==g['camera']and x['source']==z['source']==g['source']and x['layout']['label']==z['layout']['label']and x['graphics']==z['graphics'],'actual exact source current scene and native draw static screenshot bracket')
 need(x['theme']==z['theme']==i['name'].split('-')[0]and i['full']==i['name']+'-viewport.png'and i['model']==i['name']+'-model.png','actual named native current source theme image')
 f=(root/i['full']).read_bytes();m=(root/i['model']).read_bytes();need(len(f)==i['fullBytes']and SHA(f)==i['fullSha']and len(m)==i['modelBytes']and SHA(m)==i['modelSha'],'actual exact native full and model PNG bytes')
 with Image.open(io.BytesIO(f))as native,Image.open(io.BytesIO(m))as model:
  im=native.convert('RGB');mi=model.convert('RGB');need(im.size==tuple(viewport)and im.crop(tuple(clip)).tobytes()==mi.tobytes()and mi.size==(clip[2]-clip[0],clip[3]-clip[1]),'actual retained source model exact crop from viewport')
  counts=raster_proof(im,clip,x,g);counts['glyphs']=label_raster(im,x)
 need(x['source']['asset']==('direct'if i['name']=='light-original-direct'else'history'if i['name']=='light-original-history'else'physical'),'actual rendered exact current physical/original source asset')
 expectedView={'light-physical-overview':'overview','light-physical-controls':'controls','light-physical-stage':'stage','light-physical-wafer':'wafer','light-physical-moved':'stage','light-original-direct':'overview','light-original-history':'overview','dark-physical-overview':'overview','dark-physical-controls':'controls','dark-physical-wafer':'wafer'};need(x['source']['view']==expectedView[i['name']],'actual exact named screenshot current source view')
 p=x['source']['pose'];opened=i['name']in ('light-physical-stage','light-physical-wafer','light-physical-moved','dark-physical-wafer')
 q=dict(ZERO,cut=opened,x=1 if i['name']=='light-physical-moved'else 0,z=-1 if i['name']=='light-physical-moved'else 0)
 need(p==q,'actual image exact named source dry pose')
 if i['name'] in ('light-physical-controls','dark-physical-controls','light-physical-wafer'):need(counts['glyphs']>0,'actual source selected component label visible in native screenshot')
 return counts
def source_digest_check(N,E,sites,origin,dist):
 pins=E['pins'];want={pins['direct']['bytes']:pins['direct']['sha'],pins['history']['bytes']:pins['history']['sha'],pins['history']['rawBytes']:pins['history']['rawSha']}
 d=N['digests'];need(len(d)==3 and {p['bytes']:p['sha256']for p in d}==want and len({p['bytes']for p in d})==3,'actual exact original raw/compressed/decoded source digest bytes before parser')
 for p in d:
  url,line,col=stack_first(p['stack'],origin);src=(dist/sites[0]['file'].lstrip('/')).read_text().split('\n');need(0<=line<len(src),'actual native original digest source line');raw=src[line].encode('utf-16-le');prefix=raw[:2*col].decode('utf-16-le');suffix=raw[2*col:].decode('utf-16-le');call=(prefix+suffix);starts=[len(call[:m.start()].encode('utf-16-le'))//2 for m in re.finditer(r'crypto\.subtle\.digest\([\x22\x27]SHA-256[\x22\x27],',call)];need(any(v<=col<v+len('crypto.subtle.digest(')for v in starts),'actual exact independent native SHA-256 lexical source call');need(url==origin+sites[0]['file']and p['algorithm']=='SHA-256'and p['ordinal']<p['afterOrdinal']<N['binds'][0]['ordinal']and p['time']<=p['afterTime'],'actual original source native SHA-256 completion before first source renderer')
 need(next(p for p in d if p['bytes']==pins['history']['bytes'])['afterOrdinal']<next(p for p in d if p['bytes']==pins['history']['rawBytes'])['ordinal'],'actual compressed original admitted before decoded native source digest')
 for b in N['blobs']:need(next(p for p in d if p['bytes']==pins['history']['rawBytes'])['afterOrdinal']<b['ordinal']<N['binds'][0]['ordinal'],'actual original decoded source admission before historical image creation')
def inventory(root):
 d=read(root/'artifact-inventory.json');files=d['files'];actual={p.relative_to(root).as_posix()for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'}
 need(actual==set(files)and d['runner']==read(root/'runner.json'),'complete exact native capture inventory/current runner')
 for n,v in files.items():
  b=(root/n).read_bytes();need(v==dict(bytes=len(b),sha256=SHA(b)),'exact retained native capture artifact file '+n)
 return len(files)
def tap(p):
 s=p.read_text();need(re.search(r'^# tests 25$',s,re.M)and re.search(r'^# pass 25$',s,re.M)and re.search(r'^# fail 0$',s,re.M)and not re.search(r'^not ok',s,re.M),'complete current source regression 25 tests')
def exact_lineage(line,revision):
 qa=['.github/workflows/equipment-02-03-mla150-physical-native.yml']+['scripts/equipment-models/02-03-physical/'+p for p in ('oracle.mjs','scan.mjs','union.py','browser.py','runtime.js','source-pins.json')]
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
 pins=read(root/'source-pins.json');need(pins==read(HERE/'source-pins.json')and len(pins)==len({p['path']for p in pins})==68,'exact complete source pin roster')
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
 need(C['schema']=='bts.mla150.physical-native-capture.v1'and C['revision']==revision and C['case']==case and C['viewport']==viewport and re.fullmatch(r'http://127\.0\.0\.1:[1-9][0-9]{0,4}',origin)and N['url']==origin+ROOT,'actual current source document and viewport')
 map_palettes(E);total=inventory(root);frozen_inputs(root,common,revision,run,case);source_clock(N,E);source_digest_check(N,E,sites,origin,dist)
 req,paths,ctx=transport_check(C['transport'],N,E['source'],sites,read(common/'compiled-manifest.json'),dist,root,origin)
 photo=C['photo'];native_photo_receipt(photo,N,E,origin);exact_label_declaration((dist/ENTRY.lstrip('/')).read_text())
 S={x['name']:x for x in C['snapshots']};G={x['name']:x for x in C['geometry']};A=C['actions'];I=C['images']
 need(len(S)==len(C['snapshots'])and len(G)==len(C['geometry'])and len({a['name']for a in A})==len(A)and [i['name']for i in I]==IMAGE_NAMES,'complete unique current source source/native image roster')
 need(all(x['ordinal']<z['ordinal']for x,z in zip(C['snapshots'],C['snapshots'][1:]))and all(x['afterOrdinal']<z['ordinal']for x,z in zip(C['geometry'],C['geometry'][1:])),'actual current snapshot and geometry chronology')
 history={};paintIDs={};geom_check.verified=set();glyphs=0
 for name,g in G.items():glyphs+=geom_check(g,E,N,sites,origin,history,paintIDs)
 used=set();zero={'zero:held'};zero={a['held']for a in A if a['kind']=='zero'}
 reflows=native_reflow_roster(C,N,case)
 for name,x in S.items():snapshot_native_context(x,C['transport']['frame'],ctx);snapshot_check(x,E,N,sites,origin,viewport,x is C['snapshots'][0],name in zero,reflows.get(name,False))
 target={'passive-controls':('controls','Main upper small button passive lens or cap',None),'passive-wafer':('wafer','Seated illustrative 100 mm wafer',None),'dark-passive-controls':('controls','Main upper small button passive lens or cap',None)}
 need([a['name']for a in A if a['kind']=='ray']==list(target)and all((a['target'],a['mesh'],a['action'])==target[a['name']]for a in A if a['kind']=='ray'),'exact complete native passive component ray roster')
 need([(a['name'],a['control'])for a in A if a['kind']=='button']==[('dry-x-plus','x-plus'),('dry-z-minus','z-minus'),('dry-park','park'),('restore-exterior','cut')],'exact native source stage and mask command roster')
 need([a['name']for a in A if a['kind']=='drag']==(['native-drag']if case=='desktop'else[])and [a['name']for a in A if a['kind']=='wheel']==(['native-wheel']if case=='desktop'else[]),'exact source desktop camera input roster')
 need([a['target']for a in A if a['kind']=='asset']==['direct','history','physical'],'complete current native source original asset controls')
 need([a['kind']for a in A if a['kind'] in ('zero','glLose','glRestore')]==(['zero','glLose','glRestore']if case=='desktop'else[]),'complete current native graphics intervention roster')
 timeline=[(N['observer']['ordinal'],N['observer']['time']),(photo['ordinal'],photo['time'])]
 for k in ('events','frames','arms','hits','binds','interventions','themeWrites','digests','blobs','measurements'):
  for q in N[k]:
   timeline.append((q['ordinal'],q['time']))
   for a,b in (('afterOrdinal','afterTime'),('resolvedOrdinal','resolvedTime')):
    if a in q:timeline.append((q[a],q[b]))
   for r in q.get('revocations',[]):timeline.append((r['ordinal'],r['time']))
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
 plan='light-overview passive-controls-view passive-controls light-stage passive-wafer-view passive-wafer move-stage-view dry-x-plus dry-z-minus dry-park restore-exterior'.split()
 if case=='desktop':plan+='orbit-overview native-wheel native-drag restore-overview'.split()
 plan+='original-direct direct-overview original-history history-overview return-physical site-dark dark-overview dark-passive-controls-view dark-passive-controls dark-wafer terminal-view'.split()
 if case=='desktop':plan+=['zero','gl-loss','gl-restore']
 need([a['name']for a in A]==plan,'exact complete ordered native MLA source action plan')
 selectRows=[e for e in N['events']if e['id']=='mla-doc-asset'and e['type']in ('keydown','input','change','keyup')];assetActions=[a for a in A if a['kind']=='asset'];need(len(selectRows)==24 and all(sum(S[a['before']]['ordinal']<e['ordinal']<S[a['after']]['ordinal']for a in assetActions)==1 for e in selectRows),'complete exact native SELECT events consumed in current source asset action brackets')
 usedG=set();usedS=set();progress=[]
 for a in A:
  x,z=S[a['before']],S[a['after']];need(x['ordinal']<z['ordinal']and a['before']==a['name']+':before'and a['after']==a['name']+':after','actual named current source action bracket')
  need(not {a['before'],a['after']}&usedS,'unique actual native action snapshot brackets');usedS.update((a['before'],a['after']));stop=z['ordinal']
  if a['kind']=='zero':zero_check(a,x,S[a['held']],z);usedS.add(a['held'])
  else:action_check(a,x,z,G,N,E,sites,origin,used)
  for k in ('preGeometry','geometry'):
   if k in a:
    need(a[k]not in usedG,'unique actual source action geometry');usedG.add(a[k]);g=G[a[k]];q=x if k=='preGeometry'else z;stop=max(stop,g['afterOrdinal'])
    need(g['source']==q['source']and g['camera']==q['camera']and q['ordinal']<g['ordinal'] and (k!='preGeometry'or g['afterOrdinal']<z['ordinal']),'actual action current same source geometry/camera causal checkpoint')
  progress.append((x['ordinal'],stop,a['name']))
 counts=[]
 for i in I:
  need(i['geometry']not in usedG and not {i['before'],i['after']}&usedS,'unique current actual native image brackets')
  usedG.add(i['geometry']);usedS.update((i['before'],i['after']));counts.append(image_check(i,S[i['before']],S[i['after']],G[i['geometry']],root,viewport));progress.append((S[i['before']]['ordinal'],S[i['after']]['ordinal'],i['name']))
 progress.sort();need(all(a[1]<b[0]for a,b in zip(progress,progress[1:]))and progress[-1][1]<photo['ordinal']<S['terminal:before']['ordinal']and usedS|{'terminal:before'}==set(S),'complete uniquely consumed native action and screenshot chronology')
 need(usedG==set(G) and len(used)==len(N['hits'])==len(N['arms'])==sum(a['kind']=='ray' for a in A),'all exact actual native geometry and source ray actions consumed')
 end=S['terminal:before'];need(all(end['graphics'][k]==N['stats'][k]for k in ('draws','clears','bad','lossCalls','restoreCalls'))and N['stats']['lossCalls']==N['stats']['restoreCalls']==int(case=='desktop'),'actual terminal exact renderer native counters and context recovery roster');need(end is C['snapshots'][-1]and end['source']['asset']=='physical'and end['source']['view']=='overview'and end['theme']=='dark'and end['source']['pose']==ZERO and not end['graphics']['nativeLost'],'actual terminal same donor dry source pose recovered, no physical process')
 return dict(case=case,requests=req,snapshots=len(S),geometry=len(G),meshRows=sum(len(q['meshes'])for q in G.values()),actions=len(A),rays=len(used),images=len(I),glyphs=glyphs+sum(q['glyphs']for q in counts),matte=sum(q['matte']for q in counts),foreground=sum(q['foreground']for q in counts),bridges=sum(q['bridges']for q in counts),bridgePixels=sum(q['bridgePixels']for q in counts),bridgeCrossPixels=sum(q['bridgeCrossPixels']for q in counts),denseSamplePixels=sum(q['denseSamplePixels']for q in counts),denseSampleGroups=sum(q['denseSampleGroups']for q in counts),files=total,context=ctx)

# Immutable first and second official RED histories, not current native acceptance.
PRIOR_SPECS=[{'run': 53139313184, 'head': 'f63d02b51d060be947e364f220e0866a07c78498', 'branch': 'equipment/qa-02-03-mla150-physical-first-043684', 'qaTree': '1c8cea445cc3506f198dad4d5eb0043831509002', 'union': {'positive': 43, 'negative': 109}, 'receipt': '357de54c45d2345256e09c9947dd1ef8610054b53db69e25400297ef30804dd9', 'artifacts': [{'id': 18401527605, 'name': 'mla150-physical-desktop', 'size_in_bytes': 4918432, 'digest': 'sha256:151f37828deafa2192488a24e9d9808111163ad480f322a8c14113389bc4f612', 'workflow_run': {'id': 53139313184, 'head_sha': 'f63d02b51d060be947e364f220e0866a07c78498', 'head_branch': 'equipment/qa-02-03-mla150-physical-first-043684'}}, {'id': 18401955767, 'name': 'mla150-physical-narrow_320', 'size_in_bytes': 3395270, 'digest': 'sha256:6cb087fa4061b7a460d3ac0dbea3e937215edf8d8a9a85c75f5e1005d3bc62cd', 'workflow_run': {'id': 53139313184, 'head_sha': 'f63d02b51d060be947e364f220e0866a07c78498', 'head_branch': 'equipment/qa-02-03-mla150-physical-first-043684'}}, {'id': 18401277885, 'name': 'mla150-physical-narrow_390', 'size_in_bytes': 3526952, 'digest': 'sha256:34f68fcc9401c320ba73a4a911cc3ee2741dad2306aa8e8ff712f95d9eba29bf', 'workflow_run': {'id': 53139313184, 'head_sha': 'f63d02b51d060be947e364f220e0866a07c78498', 'head_branch': 'equipment/qa-02-03-mla150-physical-first-043684'}}, {'id': 18400649037, 'name': 'mla150-physical-narrow_768', 'size_in_bytes': 4255862, 'digest': 'sha256:6e795a874efd87b444c60a9c25518b97fb23a8d9e0dd9295a62ce9267c637029', 'workflow_run': {'id': 53139313184, 'head_sha': 'f63d02b51d060be947e364f220e0866a07c78498', 'head_branch': 'equipment/qa-02-03-mla150-physical-first-043684'}}, {'id': 18402236852, 'name': 'mla150-physical-strict-union', 'size_in_bytes': 1420534, 'digest': 'sha256:e33fb6dbbbafb4f07e60c1c3d62e00c1f3bfb43ee03d1294e588d5f386d5ed90', 'workflow_run': {'id': 53139313184, 'head_sha': 'f63d02b51d060be947e364f220e0866a07c78498', 'head_branch': 'equipment/qa-02-03-mla150-physical-first-043684'}}]}, {'run': 53142078788, 'head': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'branch': 'equipment/qa-02-03-mla150-physical-second-043684', 'qaTree': 'a4c8edac6c30a7a8b1fe9238a4365dc6a750d79b', 'union': {'positive': 49, 'negative': 143}, 'receipt': 'f0bc9a22725639d5c3da1f070b69e59e71bd5fffceb86f8bcbeeeb7204f9fc61', 'artifacts': [{'id': 18402043321, 'name': 'mla150-physical-desktop', 'size_in_bytes': 4939005, 'digest': 'sha256:006f5fe6fe524333d83ce6d68db0afd234b7185dd8f7938ea101a361978275f9', 'workflow_run': {'id': 53142078788, 'head_sha': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'head_branch': 'equipment/qa-02-03-mla150-physical-second-043684'}}, {'id': 18402257825, 'name': 'mla150-physical-narrow_320', 'size_in_bytes': 3411147, 'digest': 'sha256:e8db4cac74fd3383c9a292b2ae95faca8af3e1ce1294c48f1330d9036c4884bb', 'workflow_run': {'id': 53142078788, 'head_sha': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'head_branch': 'equipment/qa-02-03-mla150-physical-second-043684'}}, {'id': 18402393368, 'name': 'mla150-physical-narrow_390', 'size_in_bytes': 3542972, 'digest': 'sha256:6c36f9084f356334eb6991c020227754e18001f573ee834ee85720979858c1a6', 'workflow_run': {'id': 53142078788, 'head_sha': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'head_branch': 'equipment/qa-02-03-mla150-physical-second-043684'}}, {'id': 18403335871, 'name': 'mla150-physical-narrow_768', 'size_in_bytes': 4269146, 'digest': 'sha256:bf666a53fc245801e28310a56b69fd24d91c498e757805a5acafb148e8b79bbc', 'workflow_run': {'id': 53142078788, 'head_sha': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'head_branch': 'equipment/qa-02-03-mla150-physical-second-043684'}}, {'id': 18403192383, 'name': 'mla150-physical-strict-union', 'size_in_bytes': 1421105, 'digest': 'sha256:2e9456cdd55e852050c427a8bf15527744e8548cbbe327c02aece663a7c0b681', 'workflow_run': {'id': 53142078788, 'head_sha': '6ce057e1c172c9a509e5f996f6f492c8a68814ad', 'head_branch': 'equipment/qa-02-03-mla150-physical-second-043684'}}]}]
def prior_values(run,jobs,arts):
 rk=('id','head_sha','head_branch','event','status','conclusion','run_attempt','workflow_id','run_number')
 jk=('id','name','status','conclusion','run_id','head_sha','head_branch','run_attempt')
 sk=('number','name','status','conclusion')
 ak=('id','name','size_in_bytes','digest')
 need(jobs['total_count']==len(jobs['jobs'])==5 and arts['total_count']==len(arts['artifacts'])==5,'exact five official prior jobs and artifacts')
 return dict(run={k:run[k]for k in rk},jobs=sorted([{**{k:j[k]for k in jk},'steps':[{k:x[k]for k in sk}for x in j['steps']]}for j in jobs['jobs']],key=lambda q:q['name']),artifacts=sorted([{**{k:a[k]for k in ak},'workflow_run':{k:a['workflow_run'][k]for k in ('id','head_sha','head_branch')}}for a in arts['artifacts']],key=lambda q:q['name']))
def prior_metadata(root,i):
 spec=PRIOR_SPECS[i-1];v=prior_values(*(read(root/f)for f in ('run.json','jobs.json','artifacts.json')))
 receipt=SHA(json.dumps(v,sort_keys=True,separators=(',',':')).encode())
 need(receipt==spec['receipt'] and v['artifacts']==spec['artifacts'],'exact immutable official prior four green captures and strict RED terminal receipt')
 return dict(run=spec['run'],head=spec['head'],branch=spec['branch'],conclusion='failure',receipt=receipt)
def prior_history(root,i,common):
 spec=PRIOR_SPECS[i-1];marker=prior_metadata(root,i)
 need({p.name for p in root.glob('*.zip')}=={a['name']+'.zip'for a in spec['artifacts']},'exact five original prior official artifacts')
 for a in spec['artifacts']:
  name=a['name'];raw=(root/(name+'.zip')).read_bytes();need(len(raw)==a['size_in_bytes']and 'sha256:'+SHA(raw)==a['digest'],'exact prior immutable original raw ZIP bytes')
  with zipfile.ZipFile(io.BytesIO(raw))as z:
   names=z.namelist();strict=name=='mla150-physical-strict-union'
   need(len(names)==len(set(names))==(63 if strict else 88) and all(n and not n.startswith('/')and '..'not in n.split('/')for n in names)and z.testzip()is None,'exact prior raw original artifact member and CRC roster')
   def get(f):return json.loads(z.read(f),object_pairs_hook=unique_pairs)
   l=get('lineage.json');exact_lineage(l,spec['head']);need(l['qaTree']==spec['qaTree'],'exact prior original frozen QA and identical approved source lineage')
   for f in ('source-pins.json','oracle.json','oracle22.json','sites.json','compiled-manifest.json','scan22-selftest.json','scan24-selftest.json','browser-selftest.json'):
    need(z.read(f)==(common/f).read_bytes(),'exact prior original and independently rebuilt current unchanged source evidence '+f)
   need(get('union-selftest.json')==spec['union'],'exact historical modeled QA receipt never substituted')
   for prefix,expected in [('raw/',17),('published/',29)]:
    members={n for n in names if n.startswith(prefix) and not n.endswith('/')}
    current={str(p.relative_to(common)).replace('\\','/')for p in (common/prefix).rglob('*')if p.is_file()}
    need(len(members)==expected and members==current and all(z.read(n)==(common/n).read_bytes()for n in members),'exact preserved prior original and current unchanged built bytes '+prefix)
   if strict:
    need(z.read('union.json')==b'','immutable prior official strict RED empty union, no retrospective acceptance')
    jobs=get('jobs.json');need(jobs['total_count']==len(jobs['jobs'])==5 and {j['name']for j in jobs['jobs']}=={'capture ('+c+')'for c in CASES}|{'strict-union'} and all(j['head_sha']==spec['head']and j['head_branch']==spec['branch']and j['run_id']==spec['run']and j['run_attempt']==1 and ((j['status'],j['conclusion'])==('in_progress',None) if j['name']=='strict-union' else (j['status'],j['conclusion'])==('completed','success'))for j in jobs['jobs']),'exact prior original in-progress strict API capture; terminal failure separately preserved')
   else:
    case=name.removeprefix('mla150-physical-');inv=get('artifact-inventory.json');files=inv['files'];r=get('runner.json');c=get('capture.json');st=get('status.json')
    need(set(files)==set(names)-{'artifact-inventory.json'}and len(files)==87 and inv['runner']==r and all(v==dict(bytes=len(z.read(n)),sha256=SHA(z.read(n)))for n,v in files.items()),'exact complete prior original raw member inventory')
    need(case in CASES and c['case']==case and c['revision']==spec['head'] and st==dict(case=case,revision=spec['head'],error=None,pageerrors=[]) and r['QA_CASE']==case and r['GITHUB_RUN_ID']==str(spec['run'])and r['GITHUB_RUN_ATTEMPT']=='1'and r['GITHUB_SHA']==spec['head']and r['GITHUB_REF']=='refs/heads/'+spec['branch'],'exact prior successfully captured, not accepted, original native case identity')
 return marker
def prior_markers(root,common=None):
 for i,name in enumerate(('first','second'),1):
  mark=prior_metadata(root/('prior-'+name),i);need(mark==read(root/('prior-'+name+'-verified.json')),'exact current independently checked prior official metadata marker')
  if common is not None:need(mark==read(common/('prior-'+name+'-verified.json')),'exact capture and strict independently checked prior metadata agree')
 return True

SELFTEST_RECEIPT={'positive':50,'negative':158}
def selftest():
 import copy
 positive=negative=0
 def yes(f):
  nonlocal positive
  need(f(),'modeled current MLA exact positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError):negative+=1;return
  raise AssertionError('modeled exact MLA adversary accepted')
 # Current prospective native source-owned lazy IMG declaration and
 # two exact source control reflow models. The old official artifact has
 # no upstream row rects; these are explicit model fixtures, never actual.
 O='http://127.0.0.1:4444';ROOTURL=O+ROOT
 img='<img src="'+PHOTO+'" loading="lazy" width="819" height="615" alt="'+PHOTO_ALT+'">'
 html='<article id="mla-doc"><section id="mla-doc-references"><div class="mla-doc-reference"><figure>'+img+'</figure></div></section></article>'
 yes(lambda:exact_photo_declaration(html))
 for bad in [html.replace('loading="lazy"','loading="eager"'),html.replace('width="819"','width="818"'),html.replace('<figure>','<div>').replace('</figure>','</div>'),html.replace(img,img+img),html.replace('id="mla-doc-references"','id="foreign"')]:no(lambda bad=bad:exact_photo_declaration(bad))
 req=dict(type='Image',url=O+PHOTO,documentURL=ROOTURL,initiator={'type':'other'});yes(lambda:photo_initiator(req,ROOTURL))
 yes(lambda:photo_initiator(dict(req,initiator=dict(type='parser',url=ROOTURL,lineNumber=1,columnNumber=16695)),ROOTURL))
 for bad in [dict(req,type='Other'),dict(req,url=O+'/foreign.webp'),dict(req,documentURL=O+'/foreign/'),dict(req,initiator=dict(type='other',stack={})),dict(req,initiator=dict(type='parser',url=O+'/foreign',lineNumber=1,columnNumber=2)),dict(req,initiator=dict(type='parser',url=ROOTURL,lineNumber=-1,columnNumber=2))]:no(lambda bad=bad:photo_initiator(bad,ROOTURL))
 rr=lambda x,y,w,h:dict(x=x,y=y,width=w,height=h,right=x+w,bottom=y+h)
 native=dict(documentToken='document',timeOrigin=1000,url=ROOTURL,writes=0)
 provenance=dict(native,src=PHOTO,currentSrc=O+PHOTO,complete=True,current=True,owner='FIGURE',tag='IMG',dimensions=[819,615],attributes=PHOTO_ATTRS,figureCurrent=True,groupCurrent=True,groupClass='mla-doc-reference',sectionCurrent=True,sectionId='mla-doc-references',sectionTag='SECTION',articleCurrent=True,articleId='mla-doc',rect=rr(25,100,255,190))
 yes(lambda:native_photo_receipt(provenance,native,dict(source=dict(photo=dict(url=PHOTO))),O))
 for field,value in [('tag','DIV'),('figureCurrent',False),('articleId','foreign'),('documentToken','foreign'),('attributes',dict(PHOTO_ATTRS,loading='eager'))]:no(lambda field=field,value=value:native_photo_receipt(dict(provenance,**{field:value}),native,dict(source=dict(photo=dict(url=PHOTO))),O))
 labelhtml='<article id="mla-doc"><section><div id="mla-doc-frame"><span id="mla-doc-label" hidden data-astro-cid-ab7rvccq></span></div></section></article>'
 yes(lambda:exact_label_declaration(labelhtml))
 for bad in [labelhtml.replace('ab7rvccq','foreign'),labelhtml.replace(' data-astro-cid-ab7rvccq',''),labelhtml.replace(' hidden',''),labelhtml.replace(' id="mla-doc-label"',' id="mla-doc-label" data-owner="foreign"'),labelhtml.replace('id="mla-doc-frame"','id="foreign"')]:no(lambda bad=bad:exact_label_declaration(bad))
 def reflow_model(case):
  narrow=case=='narrow_320';action='return-physical'if narrow else'restore-exterior';index=5 if narrow else 4;delta=-19 if narrow else 54.125;w,h=(255,460)if narrow else(703,407.03125)
  oldrect=rr(25,220,w,h);newrect=rr(25,220+delta,w,h);scroll=[0,1169 if narrow else 1066]
  oldc=dict(asset=dict(value='physical'),commands=dict(cut=dict(text='Inspect internal structure'if narrow else'Restore exterior skin',pressed='false'if narrow else'true')),pose='Original reference · dry controls disabled'if narrow else'Dry stage X 0 · Z 0')
  newc=dict(asset=dict(value='physical'),commands=dict(cut=dict(text='Inspect internal structure',pressed='false')),pose='Dry stage X 0 · Z 0')
  def packet(r,controls,shift):
   hh=[24,60,84,120,42,38];hh[index]+=shift;y=r['y']-sum(hh)-60
   texts=['01 · Physical instrument','same source introduction','same source asset options','same source views',controls['commands']['cut']['text']+' X / Z movement buttons',controls['pose']]
   def row(i,rec,text):
    id,tag,cls,aria=rec;return dict(id=id,tag=tag,current=True,parentCurrent=True,rect=i,className=cls,ariaLabel=aria,text=text)
   rows=[]
   for rec,he,txt in zip(FLOW_ROWS,hh,texts):
    rows.append(row(rr(r['x'],y,w,he),rec,txt));y+=he+10
   assert y==r['y']
   section=row(rr(r['x'],rows[0]['rect']['y'],w,r['bottom']-rows[0]['rect']['y']),('','SECTION','',None),'source section')
   owner=row(r,('mla-doc-frame','DIV','mla-doc-frame',None),'')
   canvas=row(r,(DOC,'CANVAS','',None),'')
   return dict(scroll=scroll,section=section,rows=rows,owner=owner,canvas=canvas,controls=controls)
  old=packet(oldrect,oldc,0);new=packet(newrect,newc,delta)
  st=dict(asset='physical',pose=dict(ZERO),active='physical-root',view='overview'if narrow else'stage',serial=4,lastFrame=dict(x=oldrect['x'],y=oldrect['y'],width=w,height=h,ratio=1,w=math.floor(w),h=math.floor(h)))
  camera=dict(scene='scene',camera='camera',context=1,pixelRatio=1,backing=[math.floor(w),math.floor(h)],matrix=list(range(16)),projection=list(range(16)),rect=newrect,scroll=scroll)
  q=dict(ordinal=20,source=st,camera=camera,controls=newc,layout=dict(flow=new,label=dict(hidden=True,visible=False,dataset=dict(LABEL_DATASET),nodes=[],members=[])))
  frame=dict(ordinal=10,afterOrdinal=11,flowBefore=old,flowAfter=copy.deepcopy(old),rect=oldrect,scroll=scroll,source=copy.deepcopy(st),scene='scene',camera='camera',context=1,backingAfter=camera['backing'],pixelRatio=1,cameraMatrix=camera['matrix'],projection=camera['projection'])
  nextframe=dict(frame,ordinal=30,afterOrdinal=31,flowBefore=new,flowAfter=copy.deepcopy(new),rect=newrect)
  before=dict(source=dict(st,asset='history'if narrow else'physical',pose=dict(ZERO,cut=not narrow),view=st['view']))
  return q,frame,nextframe,before,case,action
 for case in ('narrow_320','narrow_768'):
  q,f,n,b,c,a=reflow_model(case);yes(lambda:source_control_reflow(q,f,n,b,c,a))
  for bad in ({}, {'astroCidForeign':''},dict(LABEL_DATASET,owner='foreign'),dict(LABEL_DATASET,anchorX='0'),dict(LABEL_DATASET,extra='')):
   qq=copy.deepcopy(q);qq['layout']['label']['dataset']=bad;no(lambda qq=qq:source_control_reflow(qq,f,n,b,c,a))
  for mutation in ('foreign-row','wrong-height','changed-gap','stale-label','wrong-next-pose','wrong-next-camera','wrong-next-rect','during-render','wrong-action'):
   qq,ff,nn,bb,cc,aa=copy.deepcopy((q,f,n,b,c,a))
   idx=5 if c=='narrow_320'else 4
   if mutation=='foreign-row':qq['layout']['flow']['rows'][idx]['parentCurrent']=False
   if mutation=='wrong-height':qq['layout']['flow']['rows'][idx]['rect']['height']+=1
   if mutation=='changed-gap':
    r=qq['layout']['flow']['rows'][2]['rect'];r['y']+=2;r['bottom']+=2
   if mutation=='stale-label':qq['layout']['label']['dataset']={'owner':'foreign'}
   if mutation=='wrong-next-pose':nn['source']['pose']=dict(ZERO,x=1)
   if mutation=='wrong-next-camera':nn['cameraMatrix']=[0]*16
   if mutation=='wrong-next-rect':nn['rect']=rr(25,220,nn['rect']['width'],nn['rect']['height'])
   if mutation=='during-render':ff['flowAfter']['rows'][idx]['text']='foreign'
   if mutation=='wrong-action':aa='unrelated'
   no(lambda qq=qq,ff=ff,nn=nn,bb=bb,cc=cc,aa=aa:source_control_reflow(qq,ff,nn,bb,cc,aa))
 p=dict(ZERO);z=transition(p,'cut');yes(lambda:z==dict(p,cut=True));u=transition(z,'x-plus');yes(lambda:u==dict(z,x=1));v=transition(u,'z-minus');yes(lambda:v==dict(z,x=1,z=-1));yes(lambda:transition(v,'park')==z);yes(lambda:transition(z,'cut')==p)
 for k in ('x-plus','x-minus','z-plus','z-minus','park','physical process'):no(lambda k=k:transition(p,k))
 for k,v0 in [('cut',1),('x',True),('z',-2),('x',.5),('z',float('nan')),('foreign',1)]:no(lambda k=k,v0=v0:source_pose(dict(p,**{k:v0})))
 no(lambda:transition(u,'x-plus'));no(lambda:transition(v,'z-minus'));yes(lambda:source_pose(p)==p)
 E=oracle([]);yes(lambda:E['counts']=={'physical':{'meshes':579,'triangles':119554},'direct':{'meshes':123,'triangles':7056},'history':{'meshes':148,'triangles':10566}})
 def source(asset,pose,serial=0,view='overview'):
  a=expected(dict(asset='physical',pose=pose,view=view));parts={k:dict(v,uuid='part-'+k,parent='parent-'+str(v['path'][:-1]))for k,v in a['parts'].items()}
  return dict(asset=asset,view=view,pose=pose,active='root-'+asset,physical='root-physical',roots={k:dict(uuid='root-'+k,visible=k==asset)for k in ASSETS},ownerMap=579,serial=serial,generation=0,target=[0,0,0],parts=parts,selected=None,anchor=None,lastFrame=None)
 for pp in (p,z,u,v):
  a=source('physical',pp,view='stage'if pp['cut']else'overview');yes(lambda:source_state(a,E)==pp)
 for pp in (p,z):
  a=source('direct',pp);yes(lambda:source_state(a,E)==pp)
 for k,field,value in [('xMove','position',[.08,0,0]),('zMove','matrix',[0]*16),('wafer','matrix',[0]*16),('chuck','visible',False),('loader','name','foreign'),('main','path',[3]),('bridge','rotation',[1,0,0])]:
  a=source('physical',v,view='stage');a['parts'][k][field]=value;no(lambda a=a:source_state(a,E))
 a=source('physical',v,view='stage')
 for field,value in [('ownerMap',578),('active','other'),('pose',dict(v,x=2)),('generation',.5),('view','foreign')]:
  bad=dict(a,**{field:value});no(lambda bad=bad:source_state(bad,E))
 bad=copy.deepcopy(a);bad['roots']['history']['visible']=True;no(lambda:source_state(bad,E))
 bad=copy.deepcopy(a);bad['parts']['wafer']['uuid']=bad['parts']['chuck']['uuid'];no(lambda:source_state(bad,E))
 # Native geometry actual source typed arrays and UUID role roster. Fixtures
 # use exact current oracle rows, synthetic identities only (not native evidence).
 def model_geo(pose):
  a=source('physical',pose,view='stage');ex=expected(a);ids={():a['active']}
  for k,v in a['parts'].items():ids[tuple(v['path'])]=v['uuid']
  rows=[]
  for r in ex['geometry']:
   path=tuple(r['path']);parent=path[:-1];pid=ids.setdefault(parent,'native-node-'+str(parent));uid=ids.setdefault(path,'native-node-'+str(path));rows.append(dict(r,uuid=uid,parentUUID=pid))
  for k in ('chuck','wafer'):
   m=next(r for r in rows if r['path']==a['parts'][k]['path']);a['parts'][k]['parent']=m['parentUUID']
  return dict(source=a,meshes=rows,labels=[])
 g=model_geo(v);yes(lambda:geom_check(g,E,{},[],'',{},{} )==0)
 for field,value in [('name','foreign'),('position',None),('material',[]),('matrix',[0]*16),('owner','foreign'),('visible',not g['meshes'][0]['visible'])]:
  bad=copy.deepcopy(g);bad['meshes'][0][field]=value;no(lambda bad=bad:geom_check(bad,E,{},[],'',{},{}))
 bad=copy.deepcopy(g);bad['meshes'].pop();no(lambda:geom_check(bad,E,{},[],'',{},{}))
 bad=copy.deepcopy(g);bad['meshes'][1]['uuid']=bad['meshes'][0]['uuid'];no(lambda:geom_check(bad,E,{},[],'',{},{}))
 bad=copy.deepcopy(g);bad['labels']=[{}];no(lambda:geom_check(bad,E,{},[],'',{},{}))
 # Case-shape trusted physical source command must render new canonical
 # dry geometry inside native event dispatch before its completed bubble.
 a=dict(ordinal=10,source=source('physical',z,2,'stage'));b=dict(ordinal=30,source=source('physical',u,3,'stage'));click=dict(ordinal=12,token=8,type='click',id='mla-doc-x-plus',stage='early');bubble=dict(click,ordinal=20,stage='bubble');fr=dict(ordinal=15,afterOrdinal=16,source=b['source']);N={'frames':[fr],'events':[click,bubble]};yes(lambda:motion_check('x-plus',a,b,N,click)is None)
 for f in (dict(fr,ordinal=11),dict(fr,afterOrdinal=21),dict(fr,source=a['source'])):no(lambda f=f:motion_check('x-plus',a,b,dict(N,frames=[f]),click))
 no(lambda:motion_check('z-minus',a,b,N,click));no(lambda:motion_check('x-plus',a,b,dict(N,events=[click]),click))
 no(lambda:motion_check('x-plus',a,dict(b,source=dict(b['source'],serial=9)),N,click))
 yes(lambda:read_json_string('{"x":{"y":2}}')=={'x':{'y':2}});no(lambda:read_json_string('{"x":2,"x":3}'))
 # Exact source material support and native raster primitives.
 bg=(232,223,206);mat={'material':[dict(color='777777',metalness=.18,map=None,transparent=False,opacity=1)]}
 yes(lambda:material_color((130,130,130),mat,bg));yes(lambda:not material_color((150,25,190),mat,bg));yes(lambda:not material_color(bg,mat,bg))
 yes(lambda:not material_color((130,130,130),{'material':[dict(color='777777',metalness=.18,map=None,transparent=True,opacity=.3)]},bg))
 map_palettes(E)
 row=next(r for r in E['states']['history']['geometry']if r['path']==[0,29]);navy=map_tone(tuple(srgb_linear(v)for v in (24,37,50)))
 yes(lambda:navy==(7,20,33));yes(lambda:material_color(navy,row,bg));yes(lambda:not material_color((200,12,180),row,bg));yes(lambda:not material_color(bg,row,bg))
 bad=dict(row,path=[0,31]);no(lambda:material_color(navy,bad,bg))
 bad=dict(row,name='other');no(lambda:material_color(navy,bad,bg))
 row=next(r for r in E['states']['history']['geometry']if r['path']==[0,66]);red=map_tone(tuple(srgb_linear(v)for v in (160,32,54)));yes(lambda:red==(177,0,45));yes(lambda:material_color(red,row,bg));yes(lambda:not material_color((0,200,180),row,bg))
 D=E['source']['directBuffer'];data=base64.b64decode(D['uri'].split(',',1)[1],validate=True);buffers={D['uri']:data};r=dict(url=D['uri'],type='Other');yes(lambda:direct_buffer_identity(r,buffers)==data);yes(lambda:direct_buffer_identity(dict(r,type='Fetch'),buffers)==data)
 for kind in ('Image','Script','XHR'):no(lambda kind=kind:direct_buffer_identity(dict(r,type=kind),buffers))
 no(lambda:direct_buffer_identity(dict(r,url='data:application/octet-stream;base64,AAAA'),buffers));no(lambda:direct_buffer_identity(r,{D['uri']:data[:-1]+bytes([data[-1]^1])}));no(lambda:direct_buffer_identity(r,{D['uri']:data,'foreign':b''}))
 # Native imported owner script proof is exact current module bytes, then
 # exact independently scanned source static literal or dynamic call span.
 import tempfile
 with tempfile.TemporaryDirectory()as tmp:
  dist=pathlib.Path(tmp);(dist/'_astro').mkdir();owner='/_astro/owner.js';dest='/_astro/dep.js';body=b'import x from "./dep.js"; const y=()=>import("./dep.js");';(dist/'_astro'/'owner.js').write_bytes(body);O='http://127.0.0.1:4444';ctx=dict(id=3,auxData=dict(isDefault=True,frameId='F'));R={'a':dict(url=O+owner,type='Script')};T=dict(scripts=[dict(scriptId='7',url=O+owner,isModule=True,executionContextId=3,executionContextAuxData=ctx['auxData'],hash=SHA(body))]);sourcePos=dict(line=0,column=14,endLine=0,endColumn=24);callPos=dict(line=0,column=38,endLine=0,endColumn=56)
  gr=dict(files=[dict(path=owner,edges=[dest],imports=[dict(target=dest,kind='ImportDeclaration',source=sourcePos,call=dict(sourcePos)),dict(target=dest,kind='ImportExpression',source=dict(callPos),call=callPos)])]);static=dict(type='script',url=O+owner,lineNumber=0,columnNumber=14)
  dyn=dict(type='script',stack=dict(callFrames=[dict(url=O+owner,scriptId='7',lineNumber=0,columnNumber=40)]))
  yes(lambda:native_literal_import(dest,static,owner,O+owner,gr,R,dist,O,T,ctx));yes(lambda:native_literal_import(dest,dyn,owner,O+owner,gr,R,dist,O,T,ctx))
  no(lambda:native_literal_import(dest,dict(static,columnNumber=15),owner,O+owner,gr,R,dist,O,T,ctx));no(lambda:native_literal_import(dest,dict(static,source='foreign',columnNumber=40),owner,O+owner,gr,R,dist,O,T,ctx))
  bad=copy.deepcopy(dyn);bad['stack']['callFrames'][0]['columnNumber']=14;no(lambda:native_literal_import(dest,bad,owner,O+owner,gr,R,dist,O,T,ctx))
  bad=copy.deepcopy(T);bad['scripts'][0]['hash']='0'*64;no(lambda:native_literal_import(dest,dyn,owner,O+owner,gr,R,dist,O,bad,ctx))
 F=dict(id='frame',loaderId='loader',url='http://127.0.0.1:4444'+ROOT);q=dict(frame=F['id'],loader=F['loaderId'],url=F['url'],executionContext=9)
 yes(lambda:snapshot_native_context(q,F,9))
 for field,value in [('frame','other'),('loader','other'),('url','other'),('executionContext',8),('executionContext',True)]:no(lambda field=field,value=value:snapshot_native_context(dict(q,**{field:value}),F,9))
 pt=dict(line=4,column=17);fr=dict(functionName='load',lineNumber=4,columnNumber=17);yes(lambda:frame_point(fr,pt,'load'))
 for k,v0 in [('functionName','foreign'),('lineNumber',5),('columnNumber',18)]:no(lambda k=k,v0=v0:frame_point(dict(fr,**{k:v0}),pt,'load'))
 # Source-shaped native SELECT transition with actual source overview
 # camera matrices and an old redraw before the first target render.
 selectCam=oracle(['--camera','overview',255,460]);selectRect=dict(x=0,y=0,width=255,height=460,right=255,bottom=460);selectLease=dict(x=0,y=0,width=255,height=460,ratio=1,w=255,h=460)
 def select_model(old,new,key):
  def sel(v):return dict(id='mla-doc-asset',tag='SELECT',current=True,value=v,disabled=False,options=[dict(value=a,text=b,disabled=False,selected=a==v)for a,b in ASSET_TEXT])
  def st(v,serial):return dict(asset=v,active='root-'+v,roots={k:dict(uuid='root-'+k,visible=k==v)for k in ASSETS},pose=p,view='overview',serial=serial,generation=0,selected=None,anchor=None,parts={k:dict(uuid='stable-'+k)for k in ('main','loader','frame','bridge','zMove','xMove','workstation','wafer','chuck')},lastFrame=copy.deepcopy(selectLease))
  common=dict(documentToken='native-doc',timeOrigin=1000,url='http://127.0.0.1:1234'+ROOT,writes=0)
  camera=dict(selectCam,rect=selectRect,pixelRatio=1,backing=[255,460],scene='scene',camera='camera',context=1,currentCanvas=True,nativeLost=False)
  x=dict(common,ordinal=10,time=20,source=st(old,2),controls=dict(asset=sel(old)),camera=dict(camera,renderOrdinal=8));z=dict(common,ordinal=40,time=50,source=st(new,4),controls=dict(asset=sel(new)),camera=dict(camera,renderOrdinal=35));a=dict(kind='asset',target=new,key=key)
  rr=[]
  for i,(t,stage)in enumerate((t,stage)for t in ('keydown','input','change','keyup')for stage in ('early','bubble')):
   o=[11,12,13,14,20,30,32,33][i];rr.append(dict(common,ordinal=o,time=o+10,token=10+i//2,id='mla-doc-asset',tag='SELECT',trusted=True,targetCurrent=True,phase=1 if stage=='early'else 3,type=t,stage=stage,key=key if t in ('keydown','keyup')else None,selected=sel(old if t=='keydown'else new),source=st(old,2)if i<5 else st(new,4)))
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
 print(json.dumps(dict(positive=positive,negative=negative)))
def read_json_string(s):return json.loads(s,object_pairs_hook=unique_pairs)
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--input',type=pathlib.Path);p.add_argument('--jobs',type=pathlib.Path);p.add_argument('--revision');p.add_argument('--run',type=int);p.add_argument('--independent',type=pathlib.Path);p.add_argument('--prior-meta',type=pathlib.Path);p.add_argument('--prior-index',type=int,choices=(1,2));a=p.parse_args()
 if a.selftest:selftest();return
 if a.prior_meta:need(a.prior_index in (1,2),'exact prior official index');print(json.dumps(prior_metadata(a.prior_meta,a.prior_index)));return
 need(a.input and a.jobs and a.revision and a.run and a.independent and re.fullmatch(r'[0-9a-f]{40}',a.revision),'exact current physical native strict aggregate CLI')
 common=a.independent;frozen_inputs(common,common,a.revision,a.run);prior_markers(common)
 for i,name in enumerate(('first','second'),1):need(prior_history(common/('prior-'+name),i,common)==read(common/('prior-'+name+'-verified.json')),'exact preserved prior original official RED history')
 E=read(common/'oracle.json');need(E==oracle([]),'exact independently recomputed current canonical physical/original source geometry')
 sites=read(common/'sites.json');need(len(sites)==2 and [s['phase']for s in sites]==['render','ray'],'exact independently scanned current native lexical source render/ray')
 j=read(a.jobs);rows=j['jobs'];need(j['total_count']==len(rows)==5 and len({r['id']for r in rows})==5 and {r['name']for r in rows}=={'capture ('+c+')'for c in CASES}|{'strict-union'},'exact current official first natural native job roster')
 for r in rows:
  need(r['head_sha']==a.revision and r['run_id']==a.run and r['head_branch']==BRANCH and r['run_attempt']==1,'exact current official job source revision and attempt')
  if r['name']!='strict-union':need(r['status']=='completed'and r['conclusion']=='success','actual completed official native physical capture')
  else:need(r['status']in ('in_progress','completed')and r['conclusion'] in (None,'success'),'actual current strict aggregate job')
 need({q.name for q in a.input.iterdir()if q.is_dir()}=={'mla150-physical-'+c for c in CASES},'exact four current native physical artifact directories')
 for case in CASES:prior_markers(a.input/('mla150-physical-'+case),common)
 result=[case_check(a.input/('mla150-physical-'+c),E,sites,common/'published',c,a.revision,a.run,common)for c in CASES]
 print(json.dumps(dict(schema='bts.mla150.physical-native-union.v1',revision=a.revision,run=a.run,source=SOURCE,rows=result,scope='Focused standalone documentary physical reconstruction and dry visual interaction only; no actual laser/optical process, hardware, XR, calibration, or formal acceptance.'),indent=2))
if __name__=='__main__':main()
