#!/usr/bin/env python3
"""Real standard-dist software-browser evidence; no product hook or physical claim."""
import argparse,base64,collections,csv,io,math,hashlib,http.server,json,os,pathlib,re,sys,threading,time,traceback,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright,expect
from PIL import Image
from qa_geometry import visual_case,pointer_case
KEY='bts.equipment.10-02.passive-custody.v1'
ROUTE='/simulations/equipment/10-02/simulator/'
MODEL='/equipment/10-02/digidata-1550b.glb';MODEL_SHA='2a81038a193f9124c35a0254f526cac42728baaf76d57bbd85a4b7b8c1015588'
POISON_SHA='03925f459bf3266a173cfe7c91fbad68879726d504a12ba77401d3a05386c966'
TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb'
SOLVER='/equipment/10-02/adc.mjs';SOLVER_SHA='73ca0620eea55905ee539cdf764f7f88d1965ac140a725480c1704fad38e9114'
MANIFEST='/equipment/10-02/xr-manifest.json';ARCHIVE='/equipment/10-02/multiclamp-input.json'
SOURCES={MODEL:(644092,MODEL_SHA,'model/gltf-binary'),SOLVER:(5133,SOLVER_SHA,'text/javascript; charset=utf-8'),MANIFEST:(3584,'375c58639acab5614ebba9b92b36bde8678528bca2ead9d077b3f823389e2f7a','application/json; charset=utf-8'),ARCHIVE:(4617,'29976a1ddf9ab740e8a5d95ed4f441ee0293601d9f455d3410cfc04a2a4ee4a5','application/json; charset=utf-8')}
SOURCE_IMAGES={'b99bc6be35bbeacfca1fd9240870d9734e3f046bedb15aaf37d6a43fab14761e':21068,'93089e238c3342bcee5c4837db14f3690d010ea5fcf81a70b02a7e082fee0921':24300}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
FAVICONS={'/favicon.ico':{'bytes':2630,'sha256':'6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','mime':'image/x-icon'},'/favicon-32.png':{'bytes':821,'sha256':'c9c57e4132d54359b0b75fb550778c7d5218f1169bddf8ef9cb930d27b5b0b3e','mime':'image/png'},'/favicon-16.png':{'bytes':438,'sha256':'cbff309e6b2dfd6f36253d92c9f6725f94062ffadbe14dbfa51e032835ff0b58','mime':'image/png'}}
FAV_REQ=('host','user-agent','accept','referer','sec-fetch-site','sec-fetch-mode','sec-fetch-dest')
MODEL_REQ=('host','user-agent','accept','referer','origin','sec-fetch-site','sec-fetch-mode','sec-fetch-dest','accept-language','cache-control','pragma')
VIEWER='/scripts/viewer-theme.js';CASES=['normal','early','authority','shared','consent','gl','visual','pointer','narrow','integrity','lifecycle']
UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest()
ACT=lambda a,v=None:'[data-pc-action="'+a+'"]'+('' if v is None else '[data-pc-value="'+str(v)+'"]')
def console_category(x):
 t=x['text'].lower()
 if 'webgl' in t or 'swiftshader' in t or 'shader' in t or 'gpu' in t:return 'graphics-related message (not causal attribution)'
 if 'deprecated' in t or 'deprecation' in t:return 'deprecation'
 if 'failed to load resource' in t or 'net::err' in t or 'http status' in t:return 'network-related message'
 return 'other'
def rgb_css(s):
 v=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[.\d]+)?\)',s);assert v,s;return tuple(map(int,v.groups()))
def compare_nominal(a,b):
 delta=[]
 def visit(x,y,p=''):
  if isinstance(y,dict):assert type(x)is dict and list(x)==list(y),(p,x,y);[visit(x[k],v,p+'.'+k)for k,v in y.items()]
  elif isinstance(y,list):assert type(x)is list and len(x)==len(y);[visit(u,v,p+f'[{i}]')for i,(u,v)in enumerate(zip(x,y))]
  elif type(y)is float or type(y)is int and type(x)is float:
   assert type(x)in [int,float]and math.isfinite(x)and math.isfinite(y);d=abs(x-y);bound=1e-12*max(abs(y),1e-6) if p.endswith(('currentA','estimatedCurrentA','estimatedCurrentRmsA','cF')) else 1e-12*max(abs(y),1)
   assert d<=bound,(p,x,y,d,bound)
   if d:delta.append({'path':p,'actual':x,'expected':y,'abs':d,'bound':bound})
  else:assert type(x)is type(y) and x==y,(p,x,y)
 visit(a,b);return {'scope':'Original ideal mathematical output, separate browser float comparison; canonical journal uses byte identity, not this numeric bound','differences':delta,'count':len(delta)}
NARROW_READ="""()=>{const section=document.getElementById('pc-custody'),root=document.documentElement,body=document.body,box=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},all=[];
const path=e=>{if(!e)return null;const a=[];for(let n=e;n;n=n.parentElement){a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n))}return a.reverse().join('/')};
const clip=(e,own)=>{let lo=0,hi=root.clientWidth,top=0,bottom=innerHeight,rows=[];for(let n=own?e:e.parentElement;n&&n!==root;n=n.parentElement){const c=getComputedStyle(n),r=box(n),x=['hidden','clip','scroll','auto'].includes(c.overflowX),y=['hidden','clip','scroll','auto'].includes(c.overflowY),client={left:n.clientLeft,top:n.clientTop,width:n.clientWidth,height:n.clientHeight},r2={x:r.x+client.left,y:r.y+client.top,w:client.width,h:client.height};if(x||y){rows.push({path:path(n),tag:n.tagName,id:n.id||null,overflowX:c.overflowX,overflowY:c.overflowY,borderRect:r,client,rect:r2});if(x){lo=Math.max(lo,r2.x);hi=Math.min(hi,r2.x+r2.w)}if(y){top=Math.max(top,r2.y);bottom=Math.min(bottom,r2.y+r2.h)}}}return {ownerPath:path(e),includesOwn:own,lo,hi,top,bottom,rows}};
const identity=e=>({path:path(e),tag:e?.tagName??null,id:e?.id||null});
const typedStyle=(e,text,kind)=>{if(kind!=='text'||!(['/', '·'].includes(text)||['pc-replay-2','pc-repair'].includes(e.id)))return null;const stack=[];for(let n=e;n;n=n.parentElement){const c=getComputedStyle(n);stack.push({path:path(n),background:c.backgroundColor,image:c.backgroundImage,opacity:c.opacity,filter:c.filter,backdrop:c.backdropFilter,blend:c.mixBlendMode,backgroundBlend:c.backgroundBlendMode,mask:c.maskImage,shadow:c.textShadow,color:c.color,textFill:c.webkitTextFillColor})}return {owner:identity(e),ownerText:e.textContent,buttonDisabled:e.tagName==='BUTTON'&&e.disabled===true,matchDisabled:e.matches(':disabled'),hasDisabled:e.hasAttribute('disabled'),view:e.dataset.pcView??null,action:e.dataset.pcAction??null,rail:!!e.closest('.pc-rail'),stack:stack.reverse()}};
const add=(e,r,text,own,kind,nodeIndex=null,wordStart=null,fragment=null,nodeText=null)=>{if(r.width<=0||r.height<=0)return;const b={x:r.x,y:r.y,w:r.width,h:r.height},c=clip(e,own),h=b.x>=c.lo&&b.x+b.w<=c.hi,v=b.y>=Math.max(64,c.top)&&b.y+b.h<=Math.min(innerHeight-16,c.bottom),x=b.x+b.w/2,y=b.y+b.h/2,hit=v&&h?document.elementFromPoint(x,y):null,owned=!!hit&&(e===hit||e.contains(hit));let probes=[];const el=identity(e),k=kind==='text'?el.path+'#'+nodeIndex+':'+wordStart+':'+fragment:'control:'+el.path;
if(kind==='file')for(const f of [.2,.5,.8]){const px=b.x+b.w*f,py=b.y+b.h/2,z=v&&h?document.elementFromPoint(px,py):null;probes.push({fraction:f,x:px,y:py,queried:v&&h,hit:identity(z),owned:z===e})}
all.push({key:k,text,kind,element:el,nodeIndex,wordStart,fragment,nodeText,wordLength:kind==='text'?text.length:null,typedStyle:typedStyle(e,text,kind),color:getComputedStyle(e).color,font:getComputedStyle(e).fontSize,fontFamily:getComputedStyle(e).fontFamily,rect:b,clip:c,horizontal:h,visible:v,owner:{queried:v&&h,x,y,hit:identity(hit),insideElement:owned},owned:owned&&(kind!=='file'||probes.every(p=>p.owned)),probes,ownClip:kind==='file'?clip(e,true):null,fileClient:kind==='file'?{left:e.clientLeft,top:e.clientTop,width:e.clientWidth,height:e.clientHeight}:null})};
const walk=document.createTreeWalker(section,NodeFilter.SHOW_TEXT);for(let n; n=walk.nextNode();){const e=n.parentElement;if(!e||!n.data.trim()||e.closest('dialog:not([open]),[hidden],svg')||getComputedStyle(e).visibility!=='visible')continue;const m=n.data.matchAll(/\\S+/g);for(const x of m){const r=document.createRange();r.setStart(n,x.index);r.setEnd(n,x.index+x[0].length);let i=0;for(const b of r.getClientRects())add(e,b,x[0],true,'text',Array.prototype.indexOf.call(e.childNodes,n),x.index,i++,n.data)}}
for(const e of section.querySelectorAll('button,input'))if(!e.closest('dialog:not([open]),[hidden]'))add(e,e.getBoundingClientRect(),e.textContent??'',e.tagName!=='INPUT','input'===e.tagName.toLowerCase()?'file':'control');
return{scroll:{inner:innerWidth,height:innerHeight,x:scrollX,y:scrollY,documentX:document.scrollingElement.scrollLeft,documentY:document.scrollingElement.scrollTop,documentHeight:document.scrollingElement.scrollHeight,root:root.scrollWidth,client:root.clientWidth,body:body.scrollWidth,rootHeight:root.scrollHeight,bodyHeight:body.scrollHeight},section:box(section),sectionPath:path(section),tokens:all,dpr:devicePixelRatio,fonts:{status:document.fonts.status,heading:getComputedStyle(section.querySelector('h2')).fontFamily,body:getComputedStyle(document.body).fontFamily,label:getComputedStyle(section.querySelector('button')).fontFamily,panel:getComputedStyle(root).getPropertyValue('--panel').trim(),text:getComputedStyle(root).getPropertyValue('--text').trim()}}}"""
# Typed exceptions are only for authored punctuation and legally disabled
# controls. They are not an alternate criterion for ordinary enabled text.
def rgba_css(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m,s
 r,g,b=map(int,m.groups()[:3]);a=float(m[4])if m[4]is not None else 1.;assert all(0<=x<=255 for x in (r,g,b))and 0<=a<=1
 return (r,g,b),a
def over_rgb(f,b,a):return tuple(math.floor(a*x+(1-a)*y+.5)for x,y in zip(f,b))
def luminance(rgb):
 c=[v/255 for v in rgb];return sum((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)*w for x,w in zip(c,[.2126,.7152,.0722]))
def visual_contrast(a,b):
 lo,hi=sorted((luminance(a),luminance(b)));return (hi+.05)/(lo+.05)
def source_typed_route(v,a,ramp):
 e=v['element'];r=v['typedStyle'];assert v['kind']=='text' and r and v['wordLength']==len(v['text']) and v['fragment']==0 and v['nodeIndex']==0 and v['nodeText']==r['ownerText'] and v['nodeText'][v['wordStart']:v['wordStart']+v['wordLength']]==v['text'] and r['owner']==e
 d=a['dom'];assert a['raw']==ramp and d['authority']==d['graphics']=='true' and d['phase']=='acquired' and d['profile']=='ramp' and not d['dialog']
 state=json.loads(ramp)['checkpoint'];assert state['profile']=='ramp'and state['capture']['profile']=='ramp'and state['revision']==1 and state['acquisitions']==1
 if e['id'] in ['pc-replay-2','pc-repair']:
  assert e['tag']=='BUTTON' and v['nodeText']=={'pc-replay-2':'Second channel file replay','pc-repair':'Repair readable corrupt journal'}[e['id']] and r['buttonDisabled'] and r['matchDisabled'] and r['hasDisabled'] and any(x['id']==e['id'] and x['disabled'] for x in d['controls'])
  assert r['view']is r['action']is None and r['rail']is False
  return 'disabled-control'
 assert v['text'] in ['/','·']and v['wordLength']==1 and not r['buttonDisabled']and not r['matchDisabled']and not r['hasDisabled']
 tag=e['tag'];rid=e['id'];txt=v['nodeText']
 assert r['view']is r['action']is None and not r['rail'] and ((rid=='pc-revision' and tag=='DD' and txt=='1 / 128' and v['text']=='/')or (rid in ['pc-source','pc-result']and tag=='P' and txt==d['values'][rid[3:]] and v['text']=='·'))
 if rid=='pc-source':assert txt=='Original metric 1550B source · 46 named nodes, 13,468 triangles; dry plug movement and flex inferred.'
 if rid=='pc-result':assert txt=='CAL-RAMP-12 · source revision 0 · selected output revision 1 · 13 samples per channel · 2 overload flag(s).'
 return 'slash'if v['text']=='/'else'middle-dot'
def typed_pixel_proof(v,crop,mode,a,parallel):
 kind=source_typed_route(v,a,parallel);style=v['typedStyle'];rows=style['stack'];assert len(rows)>=2 and rows[0]['path']=='HTML:-1'and rows[-1]['path']==v['element']['path'] and len({x['path']for x in rows})==len(rows)
 assert all(y['path'].rsplit('/',1)[0]==x['path']for x,y in zip(rows,rows[1:]))
 assert all(x['image']=='none'and x['filter']=='none'and x['backdrop']=='none'and x['blend']=='normal'and x['backgroundBlend']=='normal'and x['mask']=='none'for x in rows)
 for x in rows[:-1]:assert x['shadow']=='none'
 assert all(x['opacity']=='1'for x in rows[:-1]);own=rows[-1];assert own['opacity']=='1' and (own['shadow']=='none'if kind=='disabled-control'else own['shadow']=='rgb('+', '.join(map(str,rgb_css(v['color'])))+') 0.13px 0.1px 0.16px')
 ink,alpha=rgba_css(v['color']);assert alpha==1 and rgba_css(own['color'])==(ink,1.) and rgba_css(own['textFill'])==(ink,1.)
 expect_ink={'light':[(17,17,17),(107,80,53),(81,72,62)],'dark':[(238,229,213),(220,195,149),(185,170,147)]}[mode];assert ink in expect_ink
 # Actual solid browser backdrops composited root-to-owner. No inferred
 # raster background; modal native crop pixels must equal this independently.
 bg=None
 for row in rows[:-1]:
  col,u=rgba_css(row['background'])
  if bg is None:assert u==1;bg=col
  else:bg=over_rgb(col,bg,u)
 panel,u=rgba_css(own['background']);local=over_rgb(panel,bg,u)
 opacity=float(own['opacity']);effective_bg=over_rgb(local,bg,opacity);effective_ink=over_rgb(ink,bg,opacity)
 assert effective_bg==({'light':(245,241,230),'dark':(38,37,35)}[mode])
 if kind=='disabled-control':assert u==1 and panel==bg==effective_bg and ink==expect_ink[2] and visual_contrast(effective_ink,effective_bg)>=4.5
 else:assert visual_contrast(effective_ink,effective_bg)>=3
 w,h=crop.size;xs=list(crop.getdata());background,count=collections.Counter(xs).most_common(1)[0]
 assert background==effective_bg and count>len(xs)/2
 sign=luminance(effective_ink)-luminance(effective_bg);assert sign!=0
 def strong(limit):
  return [(i%w,i//w)for i,c in enumerate(xs)if (luminance(c)-luminance(effective_bg))*sign>0 and visual_contrast(c,effective_bg)>=limit]
 near=sum(max(abs(x-y)for x,y in zip(c,effective_ink))<=30 and (luminance(c)-luminance(effective_bg))*sign>0 and visual_contrast(c,effective_bg)>=2 for c in xs)
 high=strong(3);wide=strong(2);weak=strong(1.3)
 result={'kind':kind,'background':list(effective_bg),'effectiveForeground':list(effective_ink),'uncompositedForeground':list(ink),'parentBackdrop':list(bg),'ownerPanel':list(panel),'ownerOpacity':opacity,'backgroundPixels':count,'totalPixels':len(xs),'effectiveNearInk':near,'strong3':len(high),'directional2':len(wide),'directional1_3':len(weak)}
 if kind=='disabled-control':assert v['rect']['h']>=8 and near>=2 and len(high)>=2 and len(wide)>=2 and len(set(xs))>=2
 elif kind=='slash':
  assert 2<=w<=8 and 8<=h<=24 and len(wide)>=8 and high
  x=[p[0]for p in wide];y=[p[1]for p in wide];left,right,top,bottom=min(x),max(x),min(y),max(y);height=bottom-top+1
  upper=[p[0]for p in wide if p[1]<=top+(height-1)/3];lower=[p[0]for p in wide if p[1]>=bottom-(height-1)/3];slope=sum(upper)/len(upper)-sum(lower)/len(lower)
  assert 2<=right-left+1<=5 and 7<=height<=14 and slope>=1 and len(set(xs))>=3
  connected={wide[0]};remaining=set(wide)
  while True:
   add={p for p in remaining-connected if any(max(abs(p[0]-z[0]),abs(p[1]-z[1]))<=1 for z in connected)}
   if not add:break
   connected.update(add)
  assert connected==remaining
  result.update({'shapeBounds':[left,top,right,bottom],'topMinusBottomCentroidX':slope,'connectedDirectional2':len(connected)})
 else:
  assert 2<=w<=8 and 8<=h<=24 and high and len(weak)>=4
  x=[p[0]for p in weak];y=[p[1]for p in weak];left,right,top,bottom=min(x),max(x),min(y),max(y)
  assert 2<=right-left+1<=4 and 2<=bottom-top+1<=4 and .30<=top/h<=bottom/h<=.70 and len(set(xs))>=3
  seen={weak[0]};todo=[weak[0]];remaining=set(weak)
  while todo:
   x0,y0=todo.pop()
   for u in remaining-seen:
    if max(abs(u[0]-x0),abs(u[1]-y0))<=1:seen.add(u);todo.append(u)
  assert seen==remaining
  result.update({'shapeBounds':[left,top,right,bottom],'connectedWeakPixels':len(seen)})
 return result

def token_id(v):return {k:v[k]for k in ['key','text','kind','element','nodeIndex','wordStart','fragment','nodeText','wordLength']}
TEXT_TYPES={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.md':'text/markdown','.webmanifest':'application/manifest+json'}
BINARY_TYPES={'.glb.gz':'application/gzip','.glb':'model/gltf-binary','.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.ico':'image/x-icon','.otf':'font/otf','.ttf':'font/ttf','.woff':'font/woff','.woff2':'font/woff2','.wasm':'application/wasm','.pdf':'application/pdf'}
FORBIDDEN_REQUEST=('if-none-match','if-modified-since','if-match','if-unmodified-since','if-range','range')

def binary_type(path):
 return next((mime for suffix,mime in BINARY_TYPES.items()if path.lower().endswith(suffix)),None)
def typed_rule(url,utf8):
 path=urllib.parse.unquote(urllib.parse.urlparse(url).path);kind=path.lower();suffix=pathlib.Path(kind).suffix
 if path==SOLVER:
  assert utf8 and utf8['contentType']=='text/javascript; charset=utf-8';return ('text/javascript; charset=utf-8',('fetch',))
 if path==MODEL:return ('model/gltf-binary',('fetch',))
 if kind.endswith('/') or suffix=='.html':
  assert utf8 and utf8['contentType']=='text/html; charset=utf-8';return ('text/html; charset=utf-8',('document',))
 if suffix in TEXT_TYPES:
  assert utf8 and utf8['contentType']==TEXT_TYPES[suffix]+'; charset=utf-8',path
  types={'.js':('script',),'.mjs':('script',),'.css':('stylesheet',),'.json':('fetch','xhr'),'.md':('fetch','xhr'),'.webmanifest':('manifest',)}
  return utf8['contentType'],types[suffix]
 mime=binary_type(path);assert mime is not None,('unregistered actual typed route',path)
 if mime.startswith('font/'):types=('font',)
 elif mime=='image/x-icon':types=('image','other')
 elif mime.startswith('image/'):types=('image',)
 else:types=('fetch','xhr')
 return mime,types
def normalized(headers):return {k.lower():str(v)for k,v in headers.items()}
def strict_headers(req,res,expected_type,body_bytes,blob=False):
 assert not any(k in req for k in FORBIDDEN_REQUEST) and not any(k in res for k in ['content-encoding','content-range','location'])
 assert res.get('content-type','').lower()==expected_type.lower()
 if blob:assert res.get('content-length')in [None,str(body_bytes)]
 else:assert res.get('cache-control','').lower().strip()=='no-store' and res.get('content-length')==str(body_bytes)
 return {'mime':res['content-type'].lower(),'length':res.get('content-length'),'encoding':res.get('content-encoding'),'range':res.get('content-range'),'location':res.get('location'),'cacheControl':res.get('cache-control'),'conditional':{k:req.get(k)for k in FORBIDDEN_REQUEST}}
def named_tuple(url,method,typ,status,size,digest,file,typed):
 return (url,method,typ.lower(),status,size,digest,file,typed['mime'],typed['length'],typed['encoding'],typed['range'],typed['location'],typed['cacheControl'],tuple(typed['conditional'].items()))
class NoRedirect(urllib.request.HTTPRedirectHandler):
 def redirect_request(self,*a,**k):raise AssertionError('Unexpected direct loopback redirect')
def exact_utf8_manifest(root):
 # Override only exact built regular files whose bytes round-trip strict UTF-8.
 # Binary, failed-decoding and unknown MIME remain unchanged.
 root=pathlib.Path(root).resolve();out={}
 for f in root.rglob('*'):
  if not f.is_file() or f.is_symlink() or f.suffix.lower()not in TEXT_TYPES:continue
  b=f.read_bytes()
  try:s=b.decode('utf-8','strict')
  except UnicodeDecodeError:continue
  assert s.encode('utf-8')==b
  out[str(f.relative_to(root))]={'bytes':len(b),'sha256':SHA(b),'contentType':TEXT_TYPES[f.suffix.lower()]+'; charset=utf-8'}
 return out
class ModelFixture:
 # Ordinary loopback HTTP only. The on-disk standard published donor never
 # changes. A single locked integrity-only epoch changes transmitted bytes.
 def __init__(self,dist,case):
  self.path=(dist/MODEL.lstrip('/')).resolve();self.case=case;self.original=self.path.read_bytes();assert len(self.original)==644092 and SHA(self.original)==MODEL_SHA and self.original[-1]==1
  self.poison=self.original[:-1]+bytes([self.original[-1]^1]);assert len(self.poison)==644092 and SHA(self.poison)==POISON_SHA
  self.cv=threading.Condition();self.phase='original';self.epoch=0;self.active=0;self.reservedPoison=0;self.complete=False;self.caseVerified=None;self.redFinal=False;self.rows=[];self.transitions=[]
 def begin(self,path,method,headers):
  with self.cv:
   phase=self.phase;reason=None
   if path!=MODEL:reason='not exact model path'
   elif method!='GET':reason='not exact GET'
   elif any(k in headers for k in FORBIDDEN_REQUEST):reason='conditional or range refused'
   elif phase=='retired':reason='fixture retired'
   elif phase=='poison' and (self.case!='integrity' or self.epoch!=1 or self.reservedPoison>=2):reason='poison epoch or duplicate refused'
   elif phase!='original' and phase!='poison':reason='unregistered fixture phase'
   row={'ordinal':len(self.rows)+1,'path':path,'method':method,'phase':phase,'epoch':self.epoch,'requestHeaders':headers,'responseHeaders':{},'status':None,'bodyBytes':0,'bodySHA256':None,'distSHA256':None,'startedAt':time.monotonic(),'finishedAt':None,'complete':False,'accepted':reason is None,'refusal':reason,'error':None};self.rows.append(row);self.active+=1
   if row['accepted'] and phase=='poison':self.reservedPoison+=1
   return row
 def finish(self,row,error=None):
  with self.cv:row['error']=error;row['finishedAt']=time.monotonic();self.active-=1;assert self.active>=0;self.cv.notify_all()
 def idle(self):
  with self.cv:assert self.cv.wait_for(lambda:self.active==0,timeout=5),('actual model server transfer active',self.active)
 @staticmethod
 def exact_rows(rows,phase,count):
  expected=MODEL_SHA if phase=='original'else POISON_SHA;epoch=0 if phase=='original'else 1
  assert len(rows)==count and all(x['phase']==phase and x['epoch']==epoch and x['accepted']and x['refusal']is None and x['error']is None and x['complete']and x['status']==200 and x['method']=='GET'and x['path']==MODEL and x['bodyBytes']==644092 and x['bodySHA256']==expected and x['distSHA256']==MODEL_SHA and x['startedAt']<=x['finishedAt']for x in rows)
 def arm(self,proof):
  self.idle()
  with self.cv:
   assert self.case=='integrity' and self.phase=='original'and self.epoch==0 and self.active==self.reservedPoison==0 and not self.transitions and not self.complete
   self.exact_rows(self.rows,'original',3);assert proof['page']=='page-1'and proof['document']==1 and proof['closed']is True and proof['allPriorClosed']is True and max(max(x['finishedAt']for x in self.rows),proof['closedAt'])<=time.monotonic()
   transport=proof['transport'];assert transport['serverOrdinals']==[1,2,3]and len(transport['nativeIDs'])==len(transport['playwrightIDs'])==2 and {tuple(v)for v in transport['nativeIDs']}=={('page-1',i)for i in proof['modelNativeIDs']}and sum(x['count']for x in transport['classes'])==2
   self.phase='poison';self.epoch=1;self.transitions.append({'kind':'arm','from':'original','to':'poison','epoch':1,'at':time.monotonic(),'active':self.active,'originalOrdinals':[x['ordinal']for x in self.rows],'proof':proof})
 def disarm(self,proof):
  self.idle()
  with self.cv:
   assert self.case=='integrity'and self.phase=='poison'and self.epoch==1 and self.active==0 and self.reservedPoison==2 and len(self.transitions)==1 and not self.complete
   self.exact_rows(self.rows[:3],'original',3);self.exact_rows(self.rows[3:],'poison',2);assert proof['page']=='page-2'and proof['document']==1 and proof['closed']is True and proof['allPriorClosed']is True and max(max(x['finishedAt']for x in self.rows),proof['closedAt'])<=time.monotonic()
   transport=proof['transport'];assert transport['serverOrdinals']==[1,2,3,4,5]and len(transport['nativeIDs'])==len(transport['playwrightIDs'])==4 and {tuple(v)for v in transport['nativeIDs']if v[0]=='page-2'}=={('page-2',i)for i in proof['modelNativeIDs']}and sum(x['count']for x in transport['classes'])==4
   self.phase='retired';self.epoch=2;self.transitions.append({'kind':'disarm','from':'poison','to':'retired','epoch':2,'at':time.monotonic(),'active':self.active,'poisonOrdinals':[x['ordinal']for x in self.rows[3:]],'proof':proof})
 def red_cleanup(self):
  with self.cv:
   self.redFinal=True;self.complete=False
   if self.case=='integrity'and self.phase!='retired':
    prior=self.phase;self.phase='retired';self.epoch+=1;self.transitions.append({'kind':'red-cleanup','from':prior,'to':'retired','epoch':self.epoch,'at':time.monotonic(),'active':self.active,'complete':False})
 def terminal(self):
  with self.cv:
   try:raw=self.path.read_bytes();distError=None
   except Exception as e:raw=None;distError=str(e)
   return {'case':self.case,'phase':self.phase,'epoch':self.epoch,'active':self.active,'reservedPoison':self.reservedPoison,'complete':self.complete,'caseVerified':self.caseVerified,'redFinal':self.redFinal,'count':len(self.rows),'distBytes':len(raw)if raw is not None else None,'distSHA256':SHA(raw)if raw is not None else None,'distUnchanged':raw==self.original,'distError':distError,'transitions':list(self.transitions)}
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,directory=None,utf8_manifest=None,**kwargs):
  self.utf8_manifest=utf8_manifest or {};self.utf8_root=pathlib.Path(directory).resolve();super().__init__(*args,directory=directory,**kwargs)
 def guess_type(self,path):
  f=pathlib.Path(path).resolve();rel=str(f.relative_to(self.utf8_root))if f.is_relative_to(self.utf8_root)else None
  return self.utf8_manifest[rel]['contentType']if rel in self.utf8_manifest else binary_type(str(f))or super().guess_type(path)
 def log_message(self,fmt,*args):print('HTTP',fmt%args,flush=True)
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def is_model_path(self):
  # Reject alternate encodings, query or normalized aliases of the donor;
  # never poison a path other than the exact intended URL.
  return urllib.parse.unquote(urllib.parse.urlsplit(self.path).path)==MODEL or pathlib.Path(self.translate_path(self.path)).resolve()==self.server.model.path
 def do_HEAD(self):
  if self.is_model_path():self.send_error(405,'QA donor fixture requires exact GET');return
  return super().do_HEAD()
 def do_GET(self):
  if self.is_model_path():
   self.modelReceipt=self.server.model.begin(self.path,self.command,normalized(self.headers));r=self.modelReceipt;err=None
   try:
    raw=self.server.model.path.read_bytes();r['distSHA256']=SHA(raw);assert raw==self.server.model.original
    if not r['accepted']:self.send_error(409 if r['phase'] in ['poison','retired']else 400,r['refusal']);return
    return super().do_GET()
   except Exception as e:err=str(e);raise
   finally:self.server.model.finish(r,err);del self.modelReceipt
  if not urllib.parse.urlparse(self.path).path.startswith('/favicon'):return super().do_GET()
  self.faviconReceipt={'path':self.path,'method':self.command,'requestHeaders':normalized(self.headers),'responseHeaders':{},'status':None,'bodyBytes':0,'bodySHA256':None,'startedAt':time.monotonic(),'finishedAt':None,'complete':False,'error':None};r=self.faviconReceipt
  with self.server.favicon_lock:self.server.favicon_active+=1
  try:super().do_GET()
  except Exception as e:r['error']=str(e);raise
  finally:
   r['finishedAt']=time.monotonic()
   with self.server.favicon_lock:self.server.favicon_receipts.append(r);self.server.favicon_active-=1
   del self.faviconReceipt
 def send_head(self):
  if hasattr(self,'modelReceipt')and self.modelReceipt['phase']=='poison':
   r=self.modelReceipt;assert r['accepted']and r['epoch']==1 and r['path']==MODEL and r['method']=='GET';raw=self.server.model.poison;assert len(raw)==644092 and SHA(raw)==POISON_SHA
   self.send_response(200);self.send_header('Content-Type','model/gltf-binary');self.send_header('Content-Length',str(len(raw)));self.send_header('Last-Modified',self.date_time_string(self.server.model.path.stat().st_mtime));self.end_headers();return io.BytesIO(raw)
  return super().send_head()
 def receipt(self):return getattr(self,'modelReceipt',None)or getattr(self,'faviconReceipt',None)
 def send_response(self,code,message=None):
  r=self.receipt()
  if r is not None:r['status']=code
  return super().send_response(code,message)
 def send_header(self,key,value):
  r=self.receipt()
  if r is not None:
   h=r['responseHeaders'];k=key.lower();h[k]=str(value)if k not in h else h[k]+'\n'+str(value)
  return super().send_header(key,value)
 def copyfile(self,source,outputfile):
  receipt=self.receipt()
  if receipt is None:return super().copyfile(source,outputfile)
  digest=hashlib.sha256();count=0
  class Writer:
   def write(_,b):
    nonlocal count
    n=outputfile.write(b);assert n==len(b);digest.update(b);count+=n;return n
  super().copyfile(source,Writer());receipt.update(bodyBytes=count,bodySHA256=digest.hexdigest(),complete=True)
class QA:
 def __init__(self,browser,base,out,seeds,dist,locator,case,utf8_manifest,nominal):
  self.browser,self.base,self.out,self.seeds,self.dist,self.locator,self.case=browser,base,out,seeds,dist,locator,case;self.utf8_manifest=utf8_manifest
  self.documents={};self.nativeExtra={};self.nativeRequestIndex={};self.mainReceipts=[];self.faviconReceipts=[];self.navigationPlans={};self.pwNavigations={};self.cdpNavigations={};self.cdpOrphans=[];self.cdpCacheEvents=[];self.nativeBodyCache={};self.nativeBodyReads=[];self.ordinaryReceipts=[];self.pwFinishEvents=[];self.pwRequestDuplicates=[];self.poisonDocuments=set();self.nativeNetwork={};self.nativeSessions={};self.nativeReceipts=[];self.blobReceipts=[];self.preActionReceipts=[];self.nativeOnlyReceipts=[];self.downloads=[];self.blobDocuments={};self.request_objects={};self.groups=[];self.raws=[];self.responses=[];self.requests=[];self.request_ids={};self.response_objects={};self.finished={};self.failures=[];self.console=[];self.errors=[];self.contexts=[];self.pages=[];self.images=[];self.provenance=[];self.no_fit=[];self.visual_failures=[];self.pauses=[]
  self.nominal=nominal;self.runtime=pathlib.Path(__file__).with_name('qa-runtime.js').read_text();out.mkdir(parents=True,exist_ok=True)
 def save(self,name,data):
  p=self.out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=True,indent=2)+'\n');return data
 def group(self,name,**data):
  assert name not in {x['group']for x in self.groups},('duplicate exact group',name)
  self.groups.append({'group':name,**data});self.save('groups.json',self.groups);print('GROUP',name,flush=True)
 def seed(self,name):return None if name is None else self.seeds['records'][name]['raw']
 def record(self,name,raw,kind='canonical'):
  if kind=='corrupt':assert raw==MARKER;row={'name':name,'kind':kind,'raw':None,'rawMalformed':raw}
  else:assert raw is None or isinstance(raw,str);row={'name':name,'kind':'canonical','raw':raw}
  self.raws.append(row);self.save('raws.json',self.raws)
 def pw_navigated(self,p,pid,f):
  if f==p.main_frame:self.pwNavigations[pid].append({'document':self.documents[pid],'url':f.url,'parentNull':f.parent_frame is None,'ordinal':len(self.pwNavigations[pid])+1,'at':time.monotonic()})
 def pw_owner(self,r,pid):
  p=next(p for p,n in self.pages if n==pid);f=r.frame;events=self.pwNavigations[pid]
  return {'main':f==p.main_frame,'parentNull':f.parent_frame is None,'frameURL':f.url,'navigation':r.is_navigation_request(),'activeNavigation':dict(events[-1])if events else None}
 def request(self,r,pid):
  i=len(self.requests)+1
  if r in self.request_ids:self.pwRequestDuplicates.append({'first':self.request_ids[r],'next':i,'page':pid,'url':r.url})
  else:self.request_ids[r]=i;self.request_objects[i]=r
  self.requests.append({'id':i,'page':pid,'document':self.documents[pid],'url':r.url,'method':r.method,'type':r.resource_type,'redirectedFrom':r.redirected_from.url if r.redirected_from else None,'owner':self.pw_owner(r,pid),'at':time.monotonic()})
 def response(self,r,pid):
  i=self.request_ids.get(r.request);row={'id':i,'page':pid,'document':next((x['document']for x in self.requests if x['id']==i),None),'url':r.url,'status':r.status,'type':r.request.resource_type,'owner':self.pw_owner(r.request,pid),'at':time.monotonic()};self.responses.append(row)
  if i not in self.response_objects:self.response_objects[i]=(r,row)
 def requestfinished(self,r,pid):
  i=self.request_ids.get(r);row={'id':i,'page':pid,'document':next((x['document']for x in self.requests if x['id']==i),None),'url':r.url,'owner':self.pw_owner(r,pid),'at':time.monotonic()};self.pwFinishEvents.append(row)
  if i not in self.finished:self.finished[i]=row
 def requestfailed(self,r,pid):
  self.failures.append({'id':self.request_ids.get(r),'page':pid,'url':r.url,'failure':r.failure,'owner':self.pw_owner(r,pid),'at':time.monotonic()})
 def http_reference(self,path):
  if path==MODEL:before=len(self.server.model.rows);assert before==0 and self.server.model.phase=='original'
  url=self.base+path;request=urllib.request.Request(url,headers={'Accept-Encoding':'identity'},method='GET');opener=urllib.request.build_opener(urllib.request.ProxyHandler({}),NoRedirect())
  with opener.open(request,timeout=30) as response:
   b=response.read();code=response.status;headers=normalized(response.headers);actualURL=response.geturl()
  f=self.dist/path.lstrip('/');f=f/'index.html' if f.is_dir() else f;assert code==200 and actualURL==url and b==f.read_bytes()
  rel=str(f.relative_to(self.dist));utf8=self.utf8_manifest.get(rel);mime,_=typed_rule(url,utf8);typed=strict_headers(normalized(dict(request.header_items())),headers,mime,len(b))
  if utf8:assert typed['mime']==utf8['contentType']and SHA(b)==utf8['sha256']and len(b)==utf8['bytes'] and b.decode('utf-8','strict').encode('utf-8')==b
  fixture={}
  if path==MODEL:
   self.server.model.idle();assert len(self.server.model.rows)==before+1;modelReceipt=self.server.model.rows[-1];ModelFixture.exact_rows([modelReceipt],'original',1);assert modelReceipt['bodySHA256']==SHA(b)and strict_headers(modelReceipt['requestHeaders'],modelReceipt['responseHeaders'],mime,len(b))==typed;fixture={'modelReceipt':modelReceipt}
  self.group('standard-http-'+path,path=path,requestedURL=url,url=actualURL,method=request.get_method(),status=code,bytes=len(b),sha256=SHA(b),requestHeaders=normalized(dict(request.header_items())),headers=headers,typed=typed,utf8=utf8,**fixture)
 def open(self,seed='A',size=(1440,1000),units=None,boot=False,delay=False,tamper=False,existing=None,deny=False,touch=False):
  if existing is None:
   ctx=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,color_scheme='light',accept_downloads=True,has_touch=touch)
   self.contexts.append(ctx)
   ctx.add_init_script(script='('+self.runtime+')('+json.dumps({'key':KEY,'seed':self.seed(seed),'units':units,'bootGate':boot,'delayLease':delay,'traceStorage':self.case in ('authority','early'),'timerSite':self.locator['timerSite'],'denyStartup':deny,'captureGeometry':self.case=='pointer'})+')')
  else:ctx=existing
  p=ctx.new_page();pid='page-'+str(len(self.pages)+1);self.pages.append((p,pid));self.documents[pid]=0;self.navigationPlans[pid]=[];self.pwNavigations[pid]=[];self.cdpNavigations[pid]=[];p.on('framenavigated',lambda f:self.pw_navigated(p,pid,f));self.install_network(p,pid);p.on('request',lambda r:self.request(r,pid));p.on('response',lambda r:self.response(r,pid));p.on('requestfinished',lambda r:self.requestfinished(r,pid));p.on('requestfailed',lambda r:self.requestfailed(r,pid))
  p.on('console',lambda m:self.console.append({'page':pid,'type':m.type,'text':m.text,'location':m.location}))
  p.on('pageerror',lambda e:self.errors.append({'page':pid,'error':str(e)}))
  if tamper:
   assert self.case=='integrity' and pid=='page-2' and self.documents[pid]==0 and self.server.model.phase=='poison'and self.server.model.epoch==1;self.poisonDocuments.add((pid,1))
  else:assert self.server.model.phase=='original'
  self.navigate(p,ROUTE);return p
 def pid(self,p):return next(pid for page,pid in self.pages if page==p)
 def navigate(self,p,path,reload=False):
  pid=self.pid(p);self.documents[pid]+=1;self.navigationPlans[pid].append({'document':self.documents[pid],'url':self.base+path,'reload':reload,'at':time.monotonic()})
  if reload:p.reload(wait_until='domcontentloaded')
  else:p.goto(self.base+path,wait_until='domcontentloaded')
 def install_network(self,p,pid):
  c=p.context.new_cdp_session(p);self.nativeSessions[pid]=c;rows=self.nativeNetwork.setdefault(pid,{});extra=self.nativeExtra.setdefault(pid,{});index=self.nativeRequestIndex.setdefault(pid,{})
  def nav(e):
   f=e['frame']
   if not f.get('parentId'):self.cdpNavigations[pid].append({'document':self.documents[pid],'event':e,'at':time.monotonic(),'ordinal':len(self.cdpNavigations[pid])+1})
  c.on('Page.frameNavigated',nav);c.send('Page.enable')
  c.send('Network.enable',{'maxTotalBufferSize':40_000_000,'maxResourceBufferSize':8_000_000})
  def started(e):
   i=e['requestId'];old=rows.get(i);event={'kind':'start','event':e,'at':time.monotonic(),'document':self.documents[pid]};index.setdefault(i,[]).append({k:v for k,v in event.items()if k!='kind'})
   if old is None:rows[i]={'id':i,'page':pid,'document':self.documents[pid],'start':e,'events':[event]}
   else:old.setdefault('redirects',[]).append(e);old['events'].append(event)
  def update(e,key):
   i=e['requestId'];event={'kind':key,'event':e,'at':time.monotonic(),'document':self.documents[pid]}
   if key=='cache':self.cdpCacheEvents.append({'page':pid,**event})
   if i in rows:
    r=rows[i];r['events'].append(event)
    if key not in r:r[key]=e
   else:self.cdpOrphans.append({'page':pid,**event})
  def more(e,kind):
   row=extra.setdefault(e['requestId'],{'request':[],'response':[]});row[kind].append({'event':e,'document':self.documents[pid],'at':time.monotonic()})
  c.on('Network.requestWillBeSentExtraInfo',lambda e:more(e,'request'));c.on('Network.responseReceivedExtraInfo',lambda e:more(e,'response'))
  c.on('Network.requestWillBeSent',started);c.on('Network.responseReceived',lambda e:update(e,'response'));c.on('Network.loadingFinished',lambda e:update(e,'finished'));c.on('Network.loadingFailed',lambda e:update(e,'failed'));c.on('Network.requestServedFromCache',lambda e:update(e,'cache'))
 def extra_complete(self,row,http=True):
  e=self.nativeExtra[row['page']].get(row['id'],{'request':[],'response':[]});z=row.get('response')
  if z is None:return False
  return bool((not http and z.get('hasExtraInfo')is False and not e['request']and not e['response'])or (z.get('hasExtraInfo')is True and len(e['request'])==len(e['response'])==1))
 def extra_proof(self,row,mime,size,primary,blob=False,aborted=False):
  extras=self.nativeExtra[row['page']].get(row['id'],{'request':[],'response':[]});a=extras['request'];b=extras['response'];z=row.get('response')
  assert len(a)<=1 and len(b)<=1 and all(x['event']['requestId']==row['id']and x['document']==row['document']for x in a+b)
  if z is None:
   assert blob and aborted and not b
   if a:assert all(k not in normalized(a[0]['event']['headers'])for k in FORBIDDEN_REQUEST)
   return {'request':list(a),'response':list(b),'hasExtraInfo':None,'typed':None,'scope':'actual aborted download without native response; any request ExtraInfo retained'}
  flag=z['hasExtraInfo'];assert type(flag)is bool;assert flag or blob
  if flag:
   assert len(a)==len(b)==1 and b[0]['event']['statusCode']==z['response']['status']==200
   typed=strict_headers(normalized(a[0]['event']['headers']),normalized(b[0]['event']['headers']),mime,size,blob=blob);assert typed==primary
  else:
   assert not a and not b;typed=None
  return {'request':list(a),'response':list(b),'hasExtraInfo':flag,'typed':typed,'scope':'native declared ExtraInfo; no inference of absent HTTP headers'}
 @staticmethod
 def native_lifecycle(r,kinds=('start','response','finished')):
  # CDP responseReceived callback timestamp is not a network transfer-end
  # timestamp. A previously independently verified sibling QA run proved 50 HTTP header timing intervals
  # and callbacks but responseReceived was later than loadingFinished.
  # Keep native message order/identity independent of transfer clock.
  events=r['events'];assert tuple(x['kind']for x in events)==kinds and not r.get('redirects') and not r['start'].get('redirectResponse')
  assert all(x['event']==r[x['kind']]and x['event']['requestId']==r['id']and x['document']==r['document']for x in events)
  finite=lambda x:type(x)in (int,float)and math.isfinite(x)and x>=0
  callbacks=[x['at']for x in events];assert all(finite(x)for x in callbacks)and all(x<y for x,y in zip(callbacks,callbacks[1:]))
  start=r['start']['timestamp'];terminal=r[kinds[-1]]['timestamp'];assert finite(start)and finite(terminal)and start<=terminal
  response=r.get('response');stamp=response['timestamp']if response is not None else None
  if response is not None:assert finite(stamp)and start<=stamp
  url=r['start']['request']['url'];scheme=urllib.parse.urlparse(url).scheme;assert scheme in ['http','https','blob']
  timing=response['response'].get('timing')if response is not None else None
  if timing is not None:
   t=timing['requestTime'];h0=timing['receiveHeadersStart'];h1=timing['receiveHeadersEnd'];assert all(finite(x)for x in (t,h0,h1))and h0<=h1
   headersStart=t+h0/1000;headersEnd=t+h1/1000
   assert finite(headersStart)and finite(headersEnd)and start<=t<=headersStart<=headersEnd<=terminal and headersEnd<=stamp
   proof={'kind':'native HTTP ResourceTiming'if scheme!='blob'else'native Blob ResourceTiming','start':start,'responseEvent':stamp,'terminal':terminal,'requestTime':t,'receiveHeadersStartMs':h0,'receiveHeadersEndMs':h1,'headerStart':headersStart,'headerEnd':headersEnd,'callbackAt':callbacks,'responseEventMinusTerminal':stamp-terminal}
  else:
   assert scheme=='blob'
   # A genuine Blob carries no HTTP ResourceTiming in the retained actual
   # sibling run, not a prior Digidata run. No fabricated header-arrival time. Existing actual native
   # exact body/type/create/revoke/frame/ExtraInfo/download gates still apply.
   proof={'kind':'native Blob without ResourceTiming','start':start,'responseEvent':stamp,'terminal':terminal,'requestTime':None,'receiveHeadersStartMs':None,'receiveHeadersEndMs':None,'headerStart':None,'headerEnd':None,'callbackAt':callbacks,'responseEventMinusTerminal':stamp-terminal if stamp is not None else None}
  if 'clockProof'in r:assert r['clockProof']==proof
  else:r['clockProof']=proof
  return proof
 @staticmethod
 def native_owner(r,binding):
  a=r['start'];z=r.get('response');assert r['page']==binding['page'] and r['document']==binding['document'] and a['loaderId']==binding['loaderId']and a['frameId']==binding['frameId']and a['documentURL']==binding['url']
  if z is not None:assert z['loaderId']==binding['loaderId']and z['frameId']==binding['frameId']and z['type']==a['type']
 def document_binding(self,p):
  pid=self.pid(p);doc=self.documents[pid];plan=self.navigationPlans[pid][-1];url=plan['url'];assert plan['document']==doc and p.url==url
  pw=self.pwNavigations[pid];cdp=self.cdpNavigations[pid];assert len(pw)==len(cdp)==doc and pw[-1]['document']==cdp[-1]['document']==doc and pw[-1]['url']==url and pw[-1]['parentNull']
  f=cdp[-1]['event']['frame'];active=self.nativeSessions[pid].send('Page.getFrameTree')['frameTree']['frame'];assert f['id']==active['id'] and f['loaderId']==active['loaderId'] and f['url']==active['url']==url and not f.get('parentId')and not active.get('parentId')
  r=[x for x in self.nativeNetwork[pid].values()if x['document']==doc and x['start']['type']=='Document'and x['start']['request']['url']==url];assert len(r)==1
  binding={'page':pid,'document':doc,'url':url,'loaderId':f['loaderId'],'frameId':f['id'],'plan':plan,'playwrightNavigation':pw[-1],'cdpNavigation':cdp[-1],'frameTree':active,'mainRequestId':r[0]['id']}
  self.native_owner(r[0],binding);assert r[0]['start']['request']['method']=='GET' and r[0]['start']['frameId']==f['id'] and r[0]['start']['loaderId']==f['loaderId'] and r[0]['start']['documentURL']==url and len([e for e in r[0]['events']if e['kind']=='start'])==1
  return binding
 @staticmethod
 def pw_binding(r,owner,binding,stage):
  nav=binding['playwrightNavigation'];old=owner['activeNavigation'];assert owner['main']and owner['parentNull']and owner['navigation']==(r['type']=='document')
  if owner['navigation']:
   assert r['url']==binding['url']
   if stage=='request':assert old is None if binding['document']==1 else old['document']==binding['document']-1
   else:assert old==nav or (old is None if binding['document']==1 else old['document']==binding['document']-1)
   assert owner['frameURL']==(old['url']if old else'about:blank')
  else:assert old==nav and owner['frameURL']==binding['url']
 def pw_document(self,r,binding):
  z=self.response_objects[r['id']][1];f=self.finished[r['id']];assert r['page']==z['page']==f['page']==binding['page'] and r['document']==z['document']==f['document']==binding['document'] and r['url']==z['url']==f['url'] and r['at']<=z['at']<=f['at']
  for stage,owner in [('request',r['owner']),('response',z['owner']),('finished',f['owner'])]:self.pw_binding(r,owner,binding,stage)
 def retain_named_body(self,actual):
  digest=SHA(actual);f=self.out/'native-bodies'/str(digest+'.bin');f.parent.mkdir(parents=True,exist_ok=True)
  if f.exists():assert f.read_bytes()==actual
  else:f.write_bytes(actual)
  return str(f.relative_to(self.out))
 def retain_published_body(self,raw):
  digest=SHA(raw);f=self.out/'published-bodies'/str(digest+'.bin');f.parent.mkdir(parents=True,exist_ok=True)
  if f.exists():assert f.read_bytes()==raw
  else:f.write_bytes(raw)
  return str(f.relative_to(self.out))
 def native_body(self,pid,row):
  key=(pid,row['id'])
  assert row['page']==pid and row['document']==self.documents[pid] and self.nativeNetwork[pid][row['id']] is row and 'finished'in row and 'response'in row
  if key not in self.nativeBodyCache:
   started=time.monotonic();assert max(x['at']for x in row['events'])<=started
   response=self.nativeSessions[pid].send('Network.getResponseBody',{'requestId':row['id']});returned=time.monotonic();assert type(response['base64Encoded'])is bool and started<=returned
   raw=base64.b64decode(response['body'],validate=True)if response['base64Encoded']else response['body'].encode('utf-8')
   rec={'page':pid,'document':row['document'],'nativeID':row['id'],'url':row['start']['request']['url'],'requestedAt':started,'returnedAt':returned,'base64Encoded':response['base64Encoded'],'bytes':len(raw),'sha256':SHA(raw),'bodyFile':self.retain_named_body(raw)}
   self.nativeBodyCache[key]=(raw,rec);self.nativeBodyReads.append(rec);self.save('native-cdp-body-reads.json',self.nativeBodyReads)
  raw,rec=self.nativeBodyCache[key];assert rec['document']==row['document']and rec['url']==row['start']['request']['url'] and rec['bodyFile']==self.retain_named_body(raw);return raw
 def body_receipt(self,r):
  response,row=self.response_objects[r['id']]
  if 'bodySHA256' not in row and 'bodyError' not in row:
   try:
    original=self.request_objects[r['id']];assert original is response.request;r['headers']=normalized(original.all_headers());r['redirectedTo']=original.redirected_to.url if original.redirected_to else None;row['headers']=normalized(response.all_headers())
    bodyReadAt=time.monotonic();assert self.finished[r['id']]['at']<=bodyReadAt;actual=response.body();row['bodyRead']={'requestAt':bodyReadAt,'returnedAt':time.monotonic(),'sameNativeRequest':True};url=urllib.parse.urlparse(row['url'])
    if url.scheme=='blob':
     row.update(bodyBytes=len(actual),bodySHA256=SHA(actual),nativeFinished=self.finished[r['id']],bodyFile=self.retain_named_body(actual))
    else:
     name=urllib.parse.unquote(url.path).lstrip('/');f=self.dist/name;f=f/'index.html' if f.is_dir() else f;expected=f.read_bytes()
     row.update(bodyBytes=len(actual),bodySHA256=SHA(actual),distBytes=len(expected),distSHA256=SHA(expected),distBodyFile=self.retain_published_body(expected),sameDist=actual==expected,nativeFinished=self.finished[r['id']])
     row['bodyFile']=self.retain_named_body(actual)
     utf8=self.utf8_manifest.get(str(f.relative_to(self.dist)));row['utf8']=utf8
     if utf8:assert row['headers']['content-type'].lower()==utf8['contentType'] and row['bodySHA256']==utf8['sha256'] and row['bodyBytes']==utf8['bytes'] and actual.decode('utf-8','strict').encode('utf-8')==actual
     mime,types=typed_rule(row['url'],utf8);assert r['type']in types;row['typed']=strict_headers(r['headers'],row['headers'],mime,len(actual))
   except Exception as e:row['bodyError']=str(e)
  return row
 def check_local(self,r,row):
  assert row['status']==200 and row.get('nativeFinished') and row.get('bodyBytes',0)>0 and 'bodyError' not in row and row['url']==r['url'] and row['type']==r['type'] and r['method']=='GET' and r['redirectedFrom'] is None and r['redirectedTo']is None
  path=urllib.parse.urlparse(row['url']).path;poison=(r['page'],r['document'])in self.poisonDocuments and path==MODEL
  if path==TECH_PATH:assert row['bodySHA256']==row['distSHA256']==TECH_SHA and row['bodyBytes']==row['distBytes']==7033 and row['sameDist']is True
  elif path==MODEL:assert row['distSHA256']==MODEL_SHA and row['distBytes']==row['bodyBytes']==644092 and row['bodySHA256']==(POISON_SHA if poison else MODEL_SHA) and row['sameDist'] is (not poison)
  elif path in SOURCES:count,digest,mime=spec(path);assert row['distSHA256']==row['bodySHA256']==digest and row['distBytes']==row['bodyBytes']==count and row['sameDist']is True
  else:assert row['sameDist']is True and row['distBytes']==row['bodyBytes'] and row['distSHA256']==row['bodySHA256']
  mime,types=typed_rule(row['url'],row.get('utf8'));assert r['type']in types and row['typed']==strict_headers(r['headers'],row['headers'],mime,row['bodyBytes'])
  if row.get('utf8'):assert row['typed']['mime']==row['utf8']['contentType'] and row['bodySHA256']==row['utf8']['sha256'] and row['bodyBytes']==row['utf8']['bytes']
 @staticmethod
 def stack_positions(s):
  return [(u,int(l)-1,int(c)-1)for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',s)]
 @staticmethod
 def cdp_positions(s):
  out=set()
  while s:
   out.update((v['url'],v['lineNumber'],v['columnNumber'])for v in s.get('callFrames',[]) if v.get('url'));s=s.get('parent')
  return out
 def main_document_http(self,p,binding):
  pid,doc=binding['page'],binding['document'];n=self.nativeNetwork[pid][binding['mainRequestId']];self.native_lifecycle(n);self.native_owner(n,binding)
  r=[x for x in self.requests if (x['page'],x['document'])==(pid,doc)and x['url']==binding['url']and x['type']=='document'];assert len(r)==1;r=r[0]
  z=self.body_receipt(r);self.check_local(r,z);self.pw_document(r,binding);a=n['start'];resp=n['response']['response'];assert resp['url']==a['request']['url']==r['url'] and resp['status']==200 and resp['mimeType']=='text/html'and a['request']['method']=='GET'and not any(resp.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
  h=normalized(a['request']['headers']);rh=normalized(resp['headers']);typed=strict_headers(h,rh,'text/html; charset=utf-8',z['bodyBytes']);assert typed==z['typed'];extra=self.extra_proof(n,'text/html; charset=utf-8',z['bodyBytes'],typed)
  raw=self.native_body(pid,n);assert raw.decode('utf-8','strict').encode('utf-8')==raw and len(raw)==z['bodyBytes']and SHA(raw)==z['bodySHA256']and self.retain_named_body(raw)==z['bodyFile']
  result={'page':pid,'document':doc,'binding':binding,'native':n,'playwright':{'request':dict(r),'response':dict(z)},'typed':typed,'extra':extra,'bytes':len(raw),'sha256':SHA(raw),'bodyFile':z['bodyFile'],'completedAt':time.monotonic()}
  old=[x for x in self.mainReceipts if (x['page'],x['document'])==(pid,doc)]
  if old:assert len(old)==1 and {k:v for k,v in old[0].items()if k!='completedAt'}=={k:v for k,v in result.items()if k!='completedAt'};result=old[0]
  else:self.mainReceipts.append(result);self.save('native-main-document-receipts.json',self.mainReceipts)
  return result
 def named_source_http(self,p,a,label,held=False,valid=True,denied=False):
  pid=self.pid(p);doc=self.documents[pid];assert valid is ((pid,doc)not in self.poisonDocuments) and (not denied or self.case=='early');urls={self.base+x for x in SOURCES};want=2 if denied else 6
  deadline=time.monotonic()+15
  while True:
   native=[x for x in self.nativeNetwork[pid].values() if x['document']==doc];main=[x for x in native if x['start']['request']['url']==self.base+ROUTE and x['start']['type']=='Document'];named=[x for x in native if x['start']['request']['url'] in urls]
   requests=[x for x in self.requests if x['page']==pid and x['document']==doc and x['url'] in urls];observed=self.audit(p);qrows=observed['sources']+observed.get('legacyFetches',[])
   if len(main)==1 and len(named)==len(requests)==len(qrows)==want and len(observed['sources'])==(0 if denied else 4) and all(x.get('nativeSHA256')for x in observed['sources']) and all('response'in x and 'finished'in x and self.extra_complete(x) for x in named+main) and all(x['id']in self.finished and x['id']in self.response_objects for x in requests) and len([x for x in self.requests if (x['page'],x['document'])==(pid,doc)and x['url']==self.base+ROUTE and x['type']=='document'and x['id']in self.finished and x['id']in self.response_objects])==1:break
   if time.monotonic()>=deadline:raise AssertionError(('current-document exact named native body incomplete',pid,doc,main,named,requests,qrows))
   p.wait_for_timeout(20)
  assert collections.Counter((x['path'],x['kind'])for x in observed['legacyFetches'])==collections.Counter([(MODEL,'legacy-Request-object'),(MANIFEST,'legacy-direct-string')]);assert all(x['inputKind']==('Request' if x['path']==MODEL else'string')and (x['path']!=MANIFEST or x['argsLength']==0)for x in observed['legacyFetches'])
  assert {x['path']for x in observed['sources']}==(set()if denied else set(SOURCES)) and len(main)==1 and main[0]['start']['loaderId']
  binding=self.document_binding(p);loader=binding['loaderId'];frame=binding['frameId'];assert binding['mainRequestId']==main[0]['id'];mainReceipt=self.main_document_http(p,binding);matched=[];used=set()
  for x in qrows:
   positions=[v for v in self.stack_positions(x['stack'])if v[0]!=self.base+ROUTE];assert positions;options=[]
   for y in named:
    e=y['start']
    if e['request']['url']!=x['url']:continue
    same=set(positions)&self.cdp_positions(e['initiator'].get('stack',{}))
    if e['type']=='Fetch' and positions[0] in same and (x['kind']!='direct-string-candidate' or any(u==self.base+self.locator['path'] for u,_,_ in same)):options.append((y,sorted(same)))
   assert len(options)==1,(x,options,named)
   y,overlap=options[0];assert y['id']not in used;self.native_lifecycle(y);self.native_owner(y,binding);used.add(y['id']);assert y['events'][0]['at']>=binding['cdpNavigation']['at']
   resp=y['response']['response']
   assert resp['status']==200 and resp['url']==x['url'] and y['response']['type']==y['start']['type']=='Fetch' and y['start']['request']['method']=='GET'and not resp.get('fromDiskCache')and not resp.get('fromServiceWorker')and not resp.get('fromPrefetchCache')
   h=normalized(y['start']['request']['headers']);rh=normalized(resp['headers']);count,wanted,mime=spec(x['path'],valid);typed=strict_headers(h,rh,mime,count);assert resp['mimeType'].lower()==mime.split(';')[0];extra=self.extra_proof(y,mime,count,typed)
   raw=self.native_body(pid,y);sha=SHA(raw)
   assert len(raw)==count and sha==wanted
   if x['kind']=='direct-string-candidate':assert sha==x['nativeSHA256'] and resp['url']==x['responseURL'] and x['responseType']=='basic' and not x['responseRedirected'] and x['status']==200 and strict_headers({},x['responseHeaders'],mime,count)==typed
   if x['path']!=MODEL:assert raw.decode('utf-8','strict').encode('utf-8')==raw
   matched.append({'kind':x['kind'],'path':x['path'],'url':x['url'],'source':x,'native':y,'overlap':overlap,'bytes':len(raw),'sha256':sha,'bodyFile':self.retain_named_body(raw),'requestHeaders':h,'responseHeaders':rh,'typed':typed,'extra':extra})
  assert used=={x['id']for x in named};pw=[]
  for req in requests:
   row=self.body_receipt(req);self.check_local(req,row);self.pw_document(req,binding);pw.append({'request':dict(req),'response':dict(row)})
  nativeKeys=[named_tuple(x['url'],x['native']['start']['request']['method'],x['native']['start']['type'],x['native']['response']['response']['status'],x['bytes'],x['sha256'],x['bodyFile'],x['typed'])for x in matched];pwKeys=[named_tuple(x['response']['url'],x['request']['method'],x['request']['type'],x['response']['status'],x['response']['bodyBytes'],x['response']['bodySHA256'],x['response']['bodyFile'],x['response']['typed'])for x in pw];assert collections.Counter(nativeKeys)==collections.Counter(pwKeys)
  classes=[{'typedTuple':k,'cdpIDs':[x['native']['id']for x,v in zip(matched,nativeKeys)if v==k],'playwrightIDs':[x['request']['id']for x,v in zip(pw,pwKeys)if v==k]}for k in sorted(set(nativeKeys))]
  final=self.audit(p)
  if held:
   m=next(i for i in final['sources']if i['path']==MODEL);assert m['nativeResolved'] and m['waiting'] and not m['delivered'] and not m['appDigestCalls'] and not final['leases'] and final['contexts']==final['draws']==0 and final['reads']>0 and not final['writes']
  completedAt=time.monotonic();assert mainReceipt['completedAt']<=completedAt
  r={'completedAt':completedAt,'label':label,'page':pid,'document':doc,'loaderId':loader,'frameId':frame,'binding':binding,'mainReceipt':mainReceipt,'held':held,'denied':denied,'valid':valid,'typedEquivalentClasses':classes,'observerSnapshot':observed,'prebody':a,'beforePeer':final if held else None,'matched':matched,'playwright':pw};self.nativeReceipts.append(r);self.save('named-source-native-receipts.json',self.nativeReceipts);return r
 def audit(self,p):
  # Numeric code units replace malformed strings before the driver is invoked.
  return p.evaluate("""()=>{const q=window.__pcQA;return q.safe({raw:q.raw(),units:q.units(),reads:q.reads,writes:q.writes,readTrace:q.readTrace,accessorFaults:q.accessorFaults,draws:q.draws,clears:q.clears,contexts:q.contexts,dom:q.dom(),events:q.events,storageEvents:q.storageEvents,storageTail:q.storageTail,storageAfter:q.storageAfter,tailInstalled:q.tailInstalled,callbacks:q.callbacks,files:q.files,fileEvents:q.fileEvents,blobs:q.blobs,sources:q.sources,legacyFetches:q.legacyFetches,leases:q.leases,timers:q.timers,timerOverflow:q.timerOverflow})}""")
 def raw(self,p):
  a=p.evaluate('()=>window.__pcQA.safe({raw:window.__pcQA.raw()})');assert 'rawMalformed' not in a;return a['raw']
 def source_evidence(self,p,label,valid=True):
  r=p.evaluate('async()=>window.__pcQA.evidence()');r['page']=self.pid(p);r['document']=self.documents[r['page']];assert valid is ((r['page'],r['document'])not in self.poisonDocuments);self.provenance.append({'label':label,'valid':valid,**r});self.save('native-provenance.json',self.provenance)
  sources=r['sources'];assert len(sources)==4 and {x['path'] for x in sources}==set(SOURCES)
  for x in sources:
   count,expected,mime=spec(x['path'],valid);assert x['status']==200 and x['responseURL']==self.base+x['path'] and x['responseType']=='basic' and not x['responseRedirected'] and x['responseBodyUnused'] and x['bodyUnusedAtCall'] and x['bodyUsedAfterCall'] and x['bodyUsedResolved'] and x['bodyArgs']==0 and x['responseHeaders']['cache-control']=='no-store' and x['bodyCalls']==1 and x['responseId']==x['id'] and x['sameOriginalResponse'] and x['inputKind']=='string' and x['fetchOptions']=={'credentials':'same-origin','cache':'no-store'} and self.base+self.locator['path'] in x['stack'] and x['nativeResolved'] and x['delivered'] and x['sameNativeBuffer']
   assert x['responseAt']<=x['bodyCalledAt']<=x['nativeResolvedAt']<=x['nativeHashAt']<=x['deliveredAt']
   assert len(x['appDigestCalls'])==1 and x['appDigestCalls'][0]['sameBuffer'] and x['appDigestCalls'][0]['algorithm']=='SHA-256' and x['appDigestCalls'][0]['delivered'] and x['appDigestCalls'][0]['at']>=x['deliveredAt']
   strict_headers({},x['responseHeaders'],mime,count)
   assert x['appDigestHex']==x['nativeSHA256']==expected and x['nativeBytes']==count
  if valid:
   solver=[x for x in r['blobs'] if x.get('sha256')==SOLVER_SHA and x['type']=='text/javascript']
   assert len(solver)==1 and solver[0]['bytes']==5133 and solver[0]['revokedAt'] is not None
  pid=self.pid(p);doc=self.documents[pid]
  if not any(x['page']==pid and x['document']==doc and not x['held'] for x in self.nativeReceipts):r['namedHTTP']=self.named_source_http(p,self.audit(p),label,valid=valid)
  if valid:self.pre_action_blob(p,label)
  return r
 def pre_action_blob(self,p,label):
  pid,doc=self.pid(p),self.documents[self.pid(p)]
  if any((z['page'],z['document'])==(pid,doc)for z in self.preActionReceipts):return
  deadline=time.monotonic()+25
  while True:
   actual=p.evaluate('async()=>window.__pcQA.evidence()');created=[x for x in actual['blobs']if x['type']in ['image/png','text/javascript']]
   req=[x for x in self.requests if (x['page'],x['document'])==(pid,doc)and x['url'].startswith('blob:')];native=[x for x in self.nativeNetwork[pid].values()if x['document']==doc and x['start']['request']['url'].startswith('blob:')]
   if len(created)==5 and all(x.get('sha256')and x['revokedAt'] is not None for x in created)and len(req)==len(native)==5 and all(x['id']in self.finished and x['id']in self.response_objects for x in req)and all('finished'in x and self.extra_complete(x,http=False)for x in native):break
   assert time.monotonic()<deadline,('actual pre-action source image/module native completion missing',created,req,native);p.wait_for_timeout(50)
  binding=self.document_binding(p);self.blob_document(p,binding);z=next(x for x in self.blobReceipts if (x['page'],x['document'])==(pid,doc))
  assert not z['downloads'] and len(z['created'])==len(z['native'])==len(z['requests'])==5
  receipt={'page':pid,'document':doc,'label':label,'completedAt':time.monotonic(),'audit':self.audit(p),'blob':z}
  self.preActionReceipts.append(receipt);self.save('native-pre-action-blobs.json',self.preActionReceipts)
 def ready(self,p,authority=True):
  p.wait_for_function("""v=>{const q=window.__pcQA,d=q.dom();return d&&d.authority===String(v)&&d.graphics==='true'&&['ready','acquired','blocked','parked'].includes(d.phase)&&d.canvas.ready==='true'&&q.contexts===1&&q.draws>0}""",arg=authority,timeout=120000)
  a=self.audit(p);self.source_evidence(p,'ready-'+str(len(self.provenance)));return a
 def flush(self,p,boot_blocked=False,strict=True,native_only=None,final=True):
  assert not boot_blocked and strict and not p.is_closed();return self.flush_native_only(p,self.pid(p),native_only or 'ordinary-completion',final)
 def flush_native_only(self,p,pid,reason,final):
  # Exactly two previously observed complete-native/global-idle false-red
  # contexts. No global idle inference, arbitrary grace sleep or hidden timeout.
  # The original load gate, 25-second pending-request bound, exact bodies,
  # native module and Blob receipts are retained, with explicit late arrivals.
  assert not p.is_closed();doc=self.documents[pid];assert type(final)is bool
  prior=[x for x in self.nativeOnlyReceipts if (x['page'],x['document'])==(pid,doc)];assert not any(x['phase']=='final'for x in prior) and (final or not prior)
  phase='final'if final else'preliminary';name='actual-native-only-flush-'+phase+'-'+reason+'-'+pid+'-document-'+str(doc)
  p.wait_for_load_state('load',timeout=60000)
  receipt={'reason':reason,'phase':phase,'group':name,'ordinal':len(self.nativeOnlyReceipts)+1,'page':pid,'document':doc,'rounds':[],'final':None}
  self.nativeOnlyReceipts.append(receipt);self.save('native-only-flush.json',self.nativeOnlyReceipts)
  deadline=time.monotonic()+25;previous=None
  def snapshot():
   requested=[r for r in self.requests if r['page']==pid and r['document']==doc]
   ids=[r['id']for r in requested];failed=[f for f in self.failures if f['page']==pid]
   responses=[x for x in self.responses if x['id'] in ids];finished=[x for x in self.finished.values()if x['id']in ids]
   observed=[x for x in self.nativeNetwork[pid].values()if x['document']==doc];favicon=[x for x in observed if urllib.parse.urlparse(x['start']['request']['url']).path.startswith('/favicon')];pendingCDP=[x['id']for x in favicon if 'finished'not in x or not self.extra_complete(x)]
   nativePending=[];nativeFailures=[]
   for x in observed:
    blob=x['start']['request']['url'].startswith('blob:')
    if 'failed'in x:
     if not blob:nativeFailures.append(x['id'])
     elif 'response'in x and not self.extra_complete(x,http=False):nativePending.append(x['id'])
    elif 'finished'not in x or not self.extra_complete(x,http=not blob):nativePending.append(x['id'])
   return {'faviconIDs':[x['id']for x in favicon],'faviconPending':pendingCDP,'nativeIDs':[x['id']for x in observed],'nativePending':nativePending,'nativeFailures':nativeFailures,'nativeCache':[e for e in self.cdpCacheEvents if e['page']==pid],'requested':ids,'responseIDs':[x['id']for x in responses],'finishedIDs':[x['id']for x in finished],'failed':failed,'pending':[i for i in ids if i not in self.finished or i not in self.response_objects]}

  while True:
   assert not p.is_closed() and self.documents[pid]==doc
   before=snapshot();assert before['requested'] and not before['failed'] and not before['nativeFailures']and not before['nativeCache'] and not self.cdpOrphans
   if before['pending'] or before['faviconPending']or before['nativePending']:
    receipt['rounds'].append({'before':before,'pending':True});self.save('native-only-flush.json',self.nativeOnlyReceipts)
    assert time.monotonic()<deadline,('native current document pending',before)
    p.wait_for_timeout(50);previous=None;continue
   requested=[r for r in self.requests if r['page']==pid and r['document']==doc]
   assert all(r['url'].startswith(self.base+'/')or r['url'].startswith('blob:'+self.base+'/')for r in requested)
   for r in requested:
    row=self.body_receipt(r)
    assert row['status']==200 and row['nativeFinished']==self.finished[r['id']] and row['bodyBytes']>0 and 'bodyError'not in row and r['redirectedFrom'] is None
    if r['url'].startswith(self.base+'/'):self.check_local(r,row)
   mid=snapshot()
   if mid!=before:
    receipt['rounds'].append({'before':before,'pending':True,'lateBeforeReceipts':mid});self.save('native-only-flush.json',self.nativeOnlyReceipts);previous=None
    assert time.monotonic()<deadline;continue
   # Existing exact source-body/script and Blob proof, not a substitute.
   binding=self.document_binding(p);self.native_lifecycle(self.nativeNetwork[pid][binding['mainRequestId']]);self.native_owner(self.nativeNetwork[pid][binding['mainRequestId']],binding);self.main_document_http(p,binding);[self.pw_document(r,binding)for r in requested];self.favicon_document(p,binding);self.blob_document(p,binding);a=self.audit(p)
   if a['sources'] and not any(x['page']==pid and x['document']==doc and not x['held'] for x in self.nativeReceipts):
    self.named_source_http(p,a,'final-current-document',valid=(pid,doc)not in self.poisonDocuments)
   elif p.url==self.base+ROUTE and not a['sources'] and not any(x['page']==pid and x['document']==doc for x in self.nativeReceipts):
    assert self.case=='early';self.named_source_http(p,a,'denied-legacy-only',denied=True)
   ordinary=self.ordinary_document(p,binding,requested,before['nativeIDs'])
   nativeBodyIDs=[x['nativeID']for x in self.nativeBodyReads if (x['page'],x['document'])==(pid,doc)]
   # Actual ordinary event-loop task (MessageChannel); not a timer/grace delay
   # or networkidle. Read the current resource timing record without requesting
   # any extra resource or triggering a render.
   task=p.evaluate("""()=>new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();resolve({readyState:document.readyState,url:location.href,at:performance.now(),resourceEntries:performance.getEntriesByType('resource').map(e=>({name:e.name,initiatorType:e.initiatorType,responseEnd:e.responseEnd}))})};c.port2.postMessage(null)})""")
   postBinding=self.document_binding(p);end=snapshot();assert postBinding==binding and not end['failed']and not end['nativeFailures']and not end['nativeCache']and task['readyState']=='complete' and task['url']==binding['url']
   row={'before':before,'after':end,'task':task,'documentBindingBefore':binding,'documentBindingAfter':postBinding,'bodyIDs':[r['id']for r in requested if self.response_objects[r['id']][1].get('bodySHA256')],'nativeBodyIDs':nativeBodyIDs,'ordinaryIDs':[x['native']['id']for x in ordinary['native']]}
   receipt['rounds'].append(row);self.save('native-only-flush.json',self.nativeOnlyReceipts)
   complete=before==end and not end['pending']and not end['faviconPending']and not end['nativePending']and len(set(end['requested']))==len(end['requested']) and sorted(end['requested'])==sorted(end['responseIDs'])==sorted(end['finishedIDs'])==sorted(row['bodyIDs'])
   signature=(end,task['resourceEntries'],row['bodyIDs'],row['nativeBodyIDs'],row['ordinaryIDs'])
   if complete and previous==signature:
    receipt['final']={'snapshot':end,'task':task,'bodyIDs':row['bodyIDs'],'nativeBodyIDs':row['nativeBodyIDs'],'ordinaryIDs':row['ordinaryIDs'],'stableCompleteRounds':2,'documentBinding':binding,'sourceReceipts':[x['label']for x in self.nativeReceipts if (x['page'],x['document'])==(pid,doc)],'blobReceipts':sum((x['page'],x['document'])==(pid,doc)for x in self.blobReceipts)}
    assert receipt['final']['blobReceipts']==1
    if p.url==self.base+ROUTE:assert receipt['final']['sourceReceipts']
    self.save('native-only-flush.json',self.nativeOnlyReceipts);self.group(name,receipt=receipt);return
   previous=signature if complete else None
   assert time.monotonic()<deadline,('native current document never stabilized',receipt)
 @staticmethod
 def auto_icon_class(n,binding,extra):
  a=n['start'];r=n['response'];z=r['response'];u=a['request']['url'];path=urllib.parse.urlparse(u).path;origin=binding['url'].split('/',3)[0]+'//'+binding['url'].split('/',3)[2]
  assert path in FAVICONS and u==origin+path and a['request']['method']=='GET'and z['url']==u and z['status']==200 and z['mimeType'].lower()==FAVICONS[path]['mime']and n['document']==binding['document']and n['page']==binding['page']and a['documentURL']==binding['url']and a['frameId']==r['frameId']==binding['frameId']and a['loaderId']==r['loaderId']==binding['loaderId']and r['type']==a['type']and r['hasExtraInfo']is True and not n.get('cache')and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
  assert extra['hasExtraInfo']is True and len(extra['request'])==len(extra['response'])==1
  h=normalized(extra['request'][0]['event']['headers']);primary=normalized(a['request']['headers']);expect={'referer':binding['url'],'sec-fetch-dest':'image','sec-fetch-mode':'no-cors','sec-fetch-site':'same-origin'}
  assert a['type']=='Other'and a['initiator']['type']=='other'and type(a['hasUserGesture'])is bool and extra['hasExtraInfo']is True and len(extra['request'])==len(extra['response'])==1
  assert all(h.get(k)==v and (k not in primary or primary[k]==v)for k,v in expect.items())
  return {'type':'Other','initiator':'other','hasUserGesture':a['hasUserGesture'],'requestHeaders':expect,'scope':'actual observed CDP-only auto icon; not inferred user gesture cause'}
 def favicon_document(self,p,binding):
  pid,doc=binding['page'],binding['document'];known=[];current=[x for x in self.nativeNetwork[pid].values()if x['document']==doc and urllib.parse.urlparse(x['start']['request']['url']).path.startswith('/favicon')]
  for n in current:
   a=n['start'];u=a['request']['url'];path=urllib.parse.urlparse(u).path;assert path in FAVICONS and u==self.base+path and a['type']in ['Image','Other']and a['request']['method']=='GET';ref=FAVICONS[path]
   self.native_lifecycle(n);self.native_owner(n,binding);assert n['events'][0]['at']>=binding['cdpNavigation']['at']
   z=n['response']['response'];assert z['url']==u and z['status']==200 and z['mimeType'].lower()==ref['mime']and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
   typed=strict_headers(normalized(a['request']['headers']),normalized(z['headers']),ref['mime'],ref['bytes']);extra=self.extra_proof(n,ref['mime'],ref['bytes'],typed)
   raw=self.native_body(pid,n);f=self.dist/path[1:];assert len(raw)==ref['bytes']and SHA(raw)==ref['sha256']and raw==f.read_bytes();bodyFile=self.retain_named_body(raw)
   pw=[x for x in self.requests if (x['page'],x['document'])==(pid,doc)and x['url']==u];assert len(pw)<=1
   if pw:
    assert a['type']=='Image'and pw[0]['type']=='image';auto=None
    r=pw[0];receipt=self.body_receipt(r);self.check_local(r,receipt);self.pw_document(r,binding);assert r['type']==a['type'].lower()and receipt['bodyFile']==bodyFile and receipt['typed']==typed
   else:auto=self.auto_icon_class(n,binding,extra)
   known.append({'native':n,'extra':extra,'autoClass':auto,'typed':typed,'path':path,'bytes':len(raw),'sha256':SHA(raw),'bodyFile':bodyFile,'playwrightID':pw[0]['id']if pw else None,'scope':'native CDP+PW'if pw else'native CDP-only actual body; no invented PW request'})
  assert len({x['path']for x in known})==len(known)
  z={'page':pid,'document':doc,'binding':binding,'native':known};self.faviconReceipts=[x for x in self.faviconReceipts if (x['page'],x['document'])!=(pid,doc)]+[z];self.save('native-favicon-receipts.json',self.faviconReceipts)
 @staticmethod
 def ordinary_key(url,method,typ,status,size,digest,file,typed,headers):
  return named_tuple(url,method,typ,status,size,digest,file,typed)+(tuple((k,headers.get(k))for k in MODEL_REQ),)
 def ordinary_document(self,p,binding,requested,nativeIDs):
  pid,doc=binding['page'],binding['document'];favicon=next(z for z in self.faviconReceipts if (z['page'],z['document'])==(pid,doc))
  auto={x['native']['id']for x in favicon['native']if x['autoClass'] is not None};native=[];pw=[]
  ids=set(nativeIDs);assert len(ids)==len(nativeIDs)
  for n in self.nativeNetwork[pid].values():
   if n['id']not in ids:continue
   u=n['start']['request']['url'];path=urllib.parse.unquote(urllib.parse.urlparse(u).path)
   if u.startswith('blob:')or n['id']==binding['mainRequestId']or path in SOURCES or n['id']in auto:continue
   assert u.startswith(self.base+'/')and n['document']==doc
   self.native_lifecycle(n);self.native_owner(n,binding);a=n['start'];z=n['response']['response']
   assert z['url']==u and z['status']==200 and a['request']['method']=='GET'and z['mimeType'] and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])and n['events'][0]['at']>=binding['cdpNavigation']['at']
   raw=self.native_body(pid,n);f=self.dist/path.lstrip('/');assert f.is_file();expected=f.read_bytes();assert raw==expected and raw;distBody=self.retain_published_body(expected)
   utf=self.utf8_manifest.get(str(f.relative_to(self.dist)));mime,types=typed_rule(u,utf)
   assert a['type'].lower()in types and z['mimeType'].lower()==mime.split(';')[0]
   if utf:assert utf['sha256']==SHA(raw) and utf['bytes']==len(raw) and raw.decode('utf-8','strict').encode('utf-8')==raw
   h=normalized(a['request']['headers']);rh=normalized(z['headers']);typed=strict_headers(h,rh,mime,len(raw));extra=self.extra_proof(n,mime,len(raw),typed);assert extra['hasExtraInfo']is True
   eh=normalized(extra['request'][0]['event']['headers'])
   native.append({'native':n,'extra':extra,'url':u,'bytes':len(raw),'sha256':SHA(raw),'bodyFile':self.retain_named_body(raw),'typed':typed,'utf8':utf,'requestHeaders':h,'responseHeaders':rh,'extraRequestHeaders':eh,'distBodyFile':distBody})
  for r in requested:
   path=urllib.parse.unquote(urllib.parse.urlparse(r['url']).path)
   if r['url'].startswith('blob:')or r['type']=='document'or path in SOURCES:continue
   z=self.body_receipt(r);self.check_local(r,z);self.pw_document(r,binding)
   pw.append({'request':dict(r),'response':dict(z)})
  nk=[self.ordinary_key(x['url'],x['native']['start']['request']['method'],x['native']['start']['type'],x['native']['response']['response']['status'],x['bytes'],x['sha256'],x['bodyFile'],x['typed'],x['extraRequestHeaders'])for x in native]
  pk=[self.ordinary_key(x['response']['url'],x['request']['method'],x['request']['type'],x['response']['status'],x['response']['bodyBytes'],x['response']['bodySHA256'],x['response']['bodyFile'],x['response']['typed'],x['request']['headers'])for x in pw]
  assert collections.Counter(nk)==collections.Counter(pk),('actual ordinary native↔PW exact typed body equivalence',nk,pk)
  classes=[{'typedTuple':k,'cdpIDs':[x['native']['id']for x,v in zip(native,nk)if k==v],'playwrightIDs':[x['request']['id']for x,v in zip(pw,pk)if k==v]}for k in sorted(set(nk),key=lambda v:json.dumps(v,sort_keys=True))]
  receipt={'page':pid,'document':doc,'binding':binding,'native':native,'playwright':pw,'typedEquivalentClasses':classes,'autoIconIDs':sorted(auto),'completedAt':time.monotonic(),'scope':'Every ordinary actual local HTTP request (including explicit PW image favicon) joined by exact typed native/PW body multiset, not invented cross-API request ID'}
  self.ordinaryReceipts=[z for z in self.ordinaryReceipts if (z['page'],z['document'])!=(pid,doc)]+[receipt];self.save('native-ordinary-http-receipts.json',self.ordinaryReceipts)
  return receipt
 def blob_document(self,p,binding):
  pid=self.pid(p);doc=self.documents[pid];q=p.evaluate('async()=>window.__pcQA.evidence()');blobs=q['blobs'];self.blobDocuments[(pid,doc)]=blobs
  assert len({x['url']for x in blobs})==len(blobs)
  mod=[x for x in blobs if x['type']in ['text/javascript','application/javascript']]
  sourceImages=[x for x in blobs if x['type']=='image/png']
  assert all(x.get('sha256') in SOURCE_IMAGES and x['bytes']==SOURCE_IMAGES[x['sha256']] and x['revokedAt'] is not None and x['revokedAt']>=x['at'] and x.get('stack') for x in sourceImages)
  copies=(1+int(bool(mod))) if p.url==self.base+ROUTE else 0
  assert collections.Counter(x['sha256']for x in sourceImages)==collections.Counter({k:copies for k in SOURCE_IMAGES if copies})
  assert all(x['origin']==self.base and x['url'].startswith('blob:'+self.base+'/') and x.get('sha256') and x['bytes']==x['size'] for x in blobs)
  assert len(mod)<=1 and all(x['type']=='text/javascript' and x['sha256']==SOLVER_SHA and x['bytes']==5133 and x['revokedAt'] is not None and x['revokedAt']>=x['at'] for x in mod)
  req=[x for x in self.requests if x['page']==pid and x['document']==doc and x['url'].startswith('blob:')];rows=[]
  for r in req:
   b=[x for x in blobs if x['url']==r['url']];assert len(b)==1 and r['redirectedFrom'] is None
   b=b[0];assert r['id'] in self.finished and r['id'] in self.response_objects,('unobserved native Blob completion',r)
   row=self.body_receipt(r);assert row['status']==200 and row['nativeFinished']==self.finished[r['id']]and row['bodyBytes']==b['bytes']and row['bodySHA256']==b['sha256'] and 'bodyError'not in row and row['url']==r['url']==b['url']and r['method']=='GET' and r['redirectedFrom']is None and r['redirectedTo']is None;row['typed']=strict_headers(r['headers'],row['headers'],b['type'],b['bytes'],blob=True)
   if b['type']=='text/javascript':assert r['type']=='script'
   elif b in sourceImages:assert r['type']in ['fetch','image']
   else:assert b['type'] in ['application/octet-stream','application/json','text/csv'];assert r['type']!='script'
   rows.append({'request':dict(r),'response':dict(row),'creation':b,'kind':'solver-module' if b['type']=='text/javascript'else ('source-image' if b['type'].startswith('image/')else 'download')})
  for b in mod+sourceImages:assert len([x for x in rows if x['creation']['url']==b['url']and x['kind']==('solver-module' if b in mod else 'source-image')])==1
  downloads=[x for x in self.downloads if (x['page'],x['document'])==(pid,doc)]
  for x in downloads:
   b=[b for b in blobs if b['url']==x['url']];assert len(b)==1 and b[0]['type'] in ['application/octet-stream','application/json','text/csv'] and b[0]['sha256']==x['sha256']and b[0]['bytes']==x['bytes']and b[0]['revokedAt'] is not None
  assert len({x['url']for x in downloads})==len(downloads) and {x['url']for x in blobs if x not in mod+sourceImages}=={x['url']for x in downloads}
  native=[x for x in self.nativeNetwork[pid].values()if x['document']==doc and x['start']['request']['url'].startswith('blob:')];nativeBlobs=[]
  for n in native:
   url=n['start']['request']['url'];b=[x for x in blobs if x['url']==url];assert len(b)==1;b=b[0];assert n['start']['request']['method']=='GET' and n['events'][0]['at']>=binding['cdpNavigation']['at'];self.native_owner(n,binding)
   pm=[x for x in rows if x['request']['url']==url];d=[x for x in downloads if x['url']==url]
   if b['type']=='text/javascript':
    assert n['start']['type']=='Script'and len(pm)==1 and not d and pm[0]['kind']=='solver-module'
   elif b in sourceImages:assert n['start']['type']in ['Fetch','Image'] and len(pm)==1 and not d and pm[0]['kind']=='source-image'
   else:assert n['start']['type']!='Script' and len(d)==1 and len(pm)<=1
   if 'failed'in n:
    # A native browser Download is not a fetched module. Retain its actual
    # aborted network lifecycle only when a separately saved named Download
    # matches the exact created/revoked Blob bytes, never for a Script.
    assert not pm and len(d)==1 and b['type']in ['application/octet-stream','application/json','text/csv']and n['start']['type']in ['Document','Other']and n['failed']['errorText']=='net::ERR_ABORTED'and n['failed'].get('canceled')is True
    self.native_lifecycle(n,('start','response','failed')if 'response'in n else('start','failed'))
    typed=None
    if 'response'in n:
     z=n['response']['response'];assert z['url']==url and z['status']==200 and z['mimeType'].lower()==b['type'].split(';')[0];typed=strict_headers(normalized(n['start']['request']['headers']),normalized(z['headers']),b['type'],b['bytes'],blob=True)
    assert all(k not in normalized(n['start']['request']['headers'])for k in FORBIDDEN_REQUEST)
    extra=self.extra_proof(n,b['type'],b['bytes'],typed,blob=True,aborted=True)
    nativeBlobs.append({'native':n,'extra':extra,'creation':b,'kind':'native-download-aborted','download':d[0],'typed':typed,'playwrightID':None});continue
   self.native_lifecycle(n);z=n['response']['response'];assert z['url']==url and z['status']==200 and z['mimeType'].lower()==b['type'].split(';')[0]and not z.get('fromDiskCache')and not z.get('fromServiceWorker')and not z.get('fromPrefetchCache')
   h=normalized(n['start']['request']['headers']);rh=normalized(z['headers']);typed=strict_headers(h,rh,b['type'],b['bytes'],blob=True);extra=self.extra_proof(n,b['type'],b['bytes'],typed,blob=True)
   raw=self.native_body(pid,n);assert len(raw)==b['bytes']and SHA(raw)==b['sha256'];bodyFile=self.retain_named_body(raw)
   if pm:
    assert len(pm)==1 and pm[0]['request']['type']==n['start']['type'].lower()and pm[0]['response']['bodyFile']==bodyFile and pm[0]['response']['typed']==typed
   else:assert len(d)==1 and (self.out/d[0]['file']).read_bytes()==raw
   nativeBlobs.append({'native':n,'extra':extra,'creation':b,'kind':'solver-module'if b in mod else('source-image'if b['type'].startswith('image/')else'completed-download'),'playwrightID':pm[0]['request']['id']if pm else None,'download':d[0]if d else None,'typed':typed,'bodyFile':bodyFile})
  assert len({x['native']['id']for x in nativeBlobs})==len(nativeBlobs)and len({x['creation']['url']for x in nativeBlobs})==len(nativeBlobs)
  assert sorted(x['playwrightID']for x in nativeBlobs if x['playwrightID']is not None)==sorted(x['request']['id']for x in rows)
  assert {x['creation']['url']for x in nativeBlobs if x['kind']=='solver-module'}=={x['url']for x in mod} and sum(x['kind']=='solver-module'for x in nativeBlobs)==len(mod)
  assert {x['creation']['url']for x in nativeBlobs if x['kind']=='source-image'}=={x['url']for x in sourceImages} and sum(x['kind']=='source-image'for x in nativeBlobs)==len(sourceImages)
  receipt={'page':pid,'document':doc,'binding':binding,'created':blobs,'requests':rows,'downloads':downloads,'native':nativeBlobs,'downloadNetwork':[{'url':d['url'],'nativeIDs':[x['native']['id']for x in nativeBlobs if x['creation']['url']==d['url']],'kind':next((x['kind']for x in nativeBlobs if x['creation']['url']==d['url']),'download-object-only-no-network-claim')}for d in downloads],'scope':'Native Network transfer and exact Blob source bytes; not Debugger parse/execution evidence. Original embedded PNGs exact donor source bytes and each observed typed native Fetch/Image; no script/download exception.'}
  self.blobReceipts=[x for x in self.blobReceipts if (x['page'],x['document'])!=(pid,doc)]+[receipt];self.save('native-blob-receipts.json',self.blobReceipts)
 def close(self,p,native_only=None):
  self.flush(p,native_only=native_only);p.context.close()
 def add_peer(self,p):
  p.evaluate('()=>window.__pcQA.addPeer()');p.wait_for_function("()=>document.querySelector('#qa-pc-peer')?.contentDocument!==null")
 def lease(self,p):
  self.add_peer(p);return p.evaluate('()=>window.__pcQA.leaseProbe()')
 def neutral(self,a):
  d=a['dom'];assert d and d['phase']=='unknown' and d['authority']=='false' and d['graphics']=='false' and not d['dialog']
  assert all(d[c]['hidden'] and d[c]['display']=='none' and d[c]['aria']=='true' and d[c]['ready'] is None for c in ['canvas','chart'])
  assert d['chartChildren']==0 and not d['samples'] and d['motion']=='false' and d['profile'] is None
  assert all(x['disabled'] for x in d['controls']) and all(v=='—' for v in d['values'].values()) and not any(x['isCanvas'] for x in d['owner'])
 def shot(self,p,name,selector=None,full=False):
  f=self.out/'images'/(name+'.png');f.parent.mkdir(parents=True,exist_ok=True)
  if selector:p.locator(selector).screenshot(path=str(f),animations='disabled',timeout=90000)
  else:p.screenshot(path=str(f),full_page=full,animations='disabled',timeout=90000)
  z={'path':str(f.relative_to(self.out)),'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)};self.images.append(z);self.save('images.json',self.images);return z
 def pixels(self,shot):
  im=Image.open(self.out/shot['path']).convert('RGB');w,h=im.size;return [list(im.getpixel((int(x*w),int(y*h)))) for x in [.2,.35,.5,.65,.8] for y in [.2,.35,.5,.65,.8]]
 def neutral_pixels(self,p,name,prior):
  self.neutral(self.audit(p));shot=self.shot(p,name,'#pc-custody .pc-camera');r={'image':shot,'samplePixels':self.pixels(shot),'priorPixels':self.pixels(prior)}
  self.save(name+'-pixels.json',r);assert len(set(map(tuple,r['samplePixels'])))==1 and len(set(map(tuple,r['priorPixels'])))>1 and shot['sha256']!=prior['sha256'];return r
 def theme(self,p):
  old=p.evaluate('document.documentElement.dataset.theme');p.locator('[data-theme-toggle]').first.click();p.wait_for_function('(v)=>document.documentElement.dataset.theme!==v',arg=old);return p.evaluate('document.documentElement.dataset.theme')
 def backdrop(self,p,shot):
  im=Image.open(self.out/shot['path']).convert('RGB');w,h=im.size
  return {'css':p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--panel').trim()"),'pixels':[list(im.getpixel((int(x*w),int(y*h))))for x in [.03,.10,.90,.97]for y in [.03,.06]]}
 def palette_compare(self,l,d):
  assert l['css']!=d['css'];delta=[sum(a)-sum(b)for a,b in zip(l['pixels'],d['pixels'])];assert max(delta)>=60,(l,d);return delta
 def click(self,p,sel):
  el=p.locator(sel);expect(el).to_be_enabled(timeout=90000);el.click()
 def trusted_action(self,p,action,value=None):
  old=self.raw(p);n=0 if old is None else len(json.loads(old)['events'])
  start=self.audit(p)['events'];self.click(p,ACT(action,value))
  p.wait_for_function("([n,a,v])=>{const r=window.__pcQA.raw();return r!==null&&JSON.parse(r).events[n]?.action===a&&JSON.parse(r).events[n]?.value===v}",arg=[n,action,value],timeout=90000)
  p.wait_for_function("()=>window.__pcQA.dom().motion==='false'",timeout=90000)
  a=self.audit(p);assert len(json.loads(a['raw'])['events'])==n+1 and any(x['trusted'] and x['type']=='click' and x['action']==action and (value is None or x['value']==str(value)) for x in a['events'][len(start):])
  self.record(action+'-'+str(n+1),a['raw']);return a
 def download(self,p,sel,name):
  n=p.evaluate('window.__pcQA.blobs.length')
  with p.expect_download(timeout=90000) as d:self.click(p,sel)
  f=self.out/'downloads'/name;f.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(f));b=f.read_bytes()
  p.wait_for_function("n=>window.__pcQA.blobs.slice(n).some(x=>x.revokedAt!==null&&x.sha256)",arg=n,timeout=10000)
  receipt={'file':str(f.relative_to(self.out)),'suggested':d.value.suggested_filename,'url':d.value.url,'bytes':len(b),'sha256':SHA(b),'page':self.pid(p),'document':self.documents[self.pid(p)]};self.downloads.append(receipt);self.save('native-download-receipts.json',self.downloads);return receipt,b
 def report(self,p,profile):
  want=self.nominal['reports'][profile];revision=want['revision'];rr,data=self.download(p,'#pc-report',f'{profile}-r{revision}.json');actual=json.loads(data)
  assert actual==want and actual['provenance']['source']=='10-02'and actual['provenance']['type']=='simulated' and actual['provenance']['configuration']=='Digidata 1550B, no ANC'
  channels=actual['channels'];n=len(channels[0]['codes']);assert all(len(c['codes'])==len(c['samples'])==len(c['overload'])==n and all(type(k)is int and -32768<=k<=32767 and v==k*actual['provenance']['lsbV'] and o in [-1,0,1]for k,v,o in zip(c['codes'],c['samples'],c['overload']))for c in channels)
  if profile=='ramp':assert n==13 and channels[0]['codes'][0]==-32768 and channels[0]['codes'][-1]==32767 and channels[0]['overload'][0]==-1 and channels[0]['overload'][-1]==1
  elif profile=='dual':assert n==9 and [c['terminal']for c in channels]==['AI6','AI7']and actual['dtS']==.0005 and actual['t0S']==2
  else:assert n==131 and actual['sampleId']=='PATCH1U-CH1' and actual['parentRevision']==1
  cr,cb=self.download(p,'#pc-csv',f'{profile}-r{revision}.csv');rows=list(csv.DictReader(io.StringIO(cb.decode('utf-8'))));assert len(rows)==n
  fields=['time_s']+[c['terminal']+suffix for c in channels for suffix in ['_V','_signed_code','_overload']]
  for i,row in enumerate(rows):
   assert list(row)==fields and float(row['time_s'])==actual['t0S']+i*actual['dtS']
   for c in channels:k=c['terminal'];assert float(row[k+'_V'])==c['samples'][i] and int(row[k+'_signed_code'])==c['codes'][i] and int(row[k+'_overload'])==c['overload'][i]
  replays=[]
  for k,c in enumerate(channels):
   d,db=self.download(p,'#pc-replay-'+str(k+1),profile+'-replay-'+str(k+1)+'.csv');lines=db.decode().splitlines();assert lines[:6]==['# sampleId: '+actual['sampleId'],'# contactId: '+c['id'],'# revision: '+str(revision),'# source: 10-02 Digidata '+c['terminal'],'# kind: simulated ADC trace replay','time_s,'+c['terminal']+'_V'];assert len(lines)==6+n
   for i,row in enumerate(lines[6:]):t,v=map(float,row.split(','));assert t==actual['t0S']+i*actual['dtS'] and v==c['samples'][i]
   replays.append(d)
  if len(channels)==1:expect(p.locator('#pc-replay-2')).to_be_disabled()
  chart=self.chart_receipt(p,profile+'-r'+str(revision));samples=self.audit(p)['dom']['samples']
  assert len(chart['before']['overloads'])==sum(x!=0 for c in channels for x in c['overload']) and len([x for x in chart['before']['paths']if x['cls'].startswith('pc-trace ')])==len(channels)
  k=0
  for c in channels:
   for i in sorted({0,(n-1)//2,n-1}):
    text=samples[k];k+=1;assert text.startswith(c['terminal']+' n='+str(i)+': ') and ('signed code '+str(c['codes'][i])+',')in text and text.endswith('in range'if c['overload'][i]==0 else' high overload'if c['overload'][i]>0 else' low overload')
  assert len(samples)==k
  self.group('actual-original-ideal-'+profile,originalNominal=want,actual=actual,report=rr,csv=cr,replays=replays,chart=chart,samples=samples);return actual
 def chart_receipt(self,p,name):
  q=p.locator('#pc-chart');expect(q).to_be_visible();q.scroll_into_view_if_needed()
  def read():return q.evaluate("""s=>{const box=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}},r=box(s);return{rect:r,viewBox:s.getAttribute('viewBox'),children:s.childElementCount,labels:[...s.querySelectorAll('text')].map(e=>({text:e.textContent,rect:box(e),font:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,fill:getComputedStyle(e).fill,cls:e.getAttribute('class')})),title:s.querySelector('title')?.textContent??null,paths:[...s.querySelectorAll('path')].map(e=>({cls:e.getAttribute('class'),d:e.getAttribute('d')})),overloads:[...s.querySelectorAll('rect.pc-overload')].map(e=>Object.fromEntries(['x','y','width','height'].map(k=>[k,Number(e.getAttribute(k))]))),dpr:devicePixelRatio,background:getComputedStyle(s.closest('.pc-pane')).backgroundColor,theme:document.documentElement.dataset.theme}}""")
  before=read();img=self.shot(p,name+'-chart','#pc-chart');after=read();receipt={'before':before,'after':after,'image':img,'glyphs':[]};f=self.out/img['path'];im=Image.open(f).convert('RGB');w,h=im.size;b=before['rect'];bg=rgb_css(before['background'])
  for v in before['labels']:
   z=v['rect'];x0=math.floor((z['x']-b['x'])*w/b['w']);y0=math.floor((z['y']-b['y'])*h/b['h']);x1=math.ceil((z['x']+z['w']-b['x'])*w/b['w']);y1=math.ceil((z['y']+z['h']-b['y'])*h/b['h']);inside=x0>=0 and y0>=0 and x1<=w and y1<=h and x1>x0 and y1>y0
   crop=im.crop((max(0,x0),max(0,y0),min(w,x1),min(h,y1)))if inside else None
   colors=list(crop.getdata()) if crop else [];ink=rgb_css(v['fill']);matched=sum(max(abs(k-l)for k,l in zip(c,ink))<=30 and max(abs(k-l)for k,l in zip(c,bg))>=24 for c in colors)
   receipt['glyphs'].append({'label':v,'cropRect':[x0,y0,x1,y1],'inside':inside,'exactInkPixels':matched,'distinctColors':len(set(colors))})
  self.save('chart-'+name+'.json',receipt)
  if not(before==after and before['dpr']==1 and all(x['font']==('12px'if x['cls']=='pc-tick'else'13px') and x['weight']=='700' for x in before['labels']) and len(receipt['glyphs'])>=1 and all(x['inside']and x['label']['rect']['h']>=8 and x['exactInkPixels']>=2 and x['distinctColors']>2 for x in receipt['glyphs'])):self.visual_failures.append({'reason':'native SVG glyph bounds or native ink pixels','name':name,'receipt':receipt})
  # Screen glyph rectangles must not overlap (axis labels and tick text).
  for i,u in enumerate(before['labels']):
   for v in before['labels'][i+1:]:
    a,c=u['rect'],v['rect'];over=max(0,min(a['x']+a['w'],c['x']+c['w'])-max(a['x'],c['x']))*max(0,min(a['y']+a['h'],c['y']+c['h'])-max(a['y'],c['y']))
    if over>0:self.visual_failures.append({'reason':'actual native chart glyph overlap','name':name,'a':u,'b':v,'area':over})
  return receipt
 def normal(self):
  p=self.open(seed=None);a=self.ready(p);assert a['raw'] is None and not a['writes'];self.add_peer(p);assert not self.lease(p)['acquired']
  self.click(p,'#dd-run');expect(p.locator('#dd-metrics')).to_contain_text('revision 1');assert self.raw(p)is None;self.group('original-legacy-ideal-exercise-no-new-custody',status=p.locator('#dd-metrics').inner_text(),audit=self.audit(p))
  a=self.trusted_action(p,'run');assert a['raw']==self.seed('ramp') and a['dom']['phase']=='acquired';self.report(p,'ramp')
  for act,last in [('power','blocked-power'),('usb','blocked-usb'),('connected','blocked-source')]:
   self.trusted_action(p,act);a=self.trusted_action(p,'run');assert a['dom']['phase']=='blocked' and a['dom']['chart']['hidden']and json.loads(a['raw'])['checkpoint']['last']==last and json.loads(a['raw'])['checkpoint']['capture']is None;expect(p.locator('#pc-report')).to_be_disabled();self.group('blocked-'+act,audit=a);self.trusted_action(p,act)
  self.trusted_action(p,'profile','dual');self.trusted_action(p,'map',7);a=self.trusted_action(p,'run');assert json.loads(a['raw'])['checkpoint']['last']=='blocked-map' and a['dom']['chart']['hidden'];self.group('blocked-dual-at-AI7',audit=a)
  self.trusted_action(p,'map',6);self.trusted_action(p,'rate',2000);a=self.trusted_action(p,'run');assert json.loads(a['raw'])['checkpoint']['acquisitions']==2;self.report(p,'dual')
  self.trusted_action(p,'profile','archive');self.trusted_action(p,'map',0);self.trusted_action(p,'rate',1000);a=self.trusted_action(p,'run');assert json.loads(a['raw'])['checkpoint']['acquisitions']==3;self.report(p,'archive')
  raw=a['raw'];export,b=self.download(p,'#pc-download','normal-final.utf16le');assert b==raw.encode('utf-16-le')
  self.flush(p);self.navigate(p,ROUTE,reload=True);b=self.ready(p);assert b['raw']==raw and not b['writes'] and b['dom']['phase']=='acquired' and b['dom']['profile']=='archive';self.record('normal-reload',raw);self.group('same-journal-reload-and-nominal-withholding',before=a,after=b,export=export,source=self.source_evidence(p,'normal-reload'));self.close(p)
 def early(self):
  A,B=self.seed('A'),self.seed('B')
  for name,ops,expected in [('remove',[{'raw':None}],None),('clear-A',[{'clear':True},{'raw':A}],A),('B-A',[{'raw':B},{'raw':A}],A)]:
   p=self.open(boot=True);p.wait_for_function("()=>window.__pcQA.sources.some(x=>x.path.endsWith('/digidata-1550b.glb')&&x.nativeResolved&&x.nativeSHA256&&x.waiting&&!x.delivered)&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).length===3&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).every(x=>x.appDigestHex)",timeout=90000)
   p.evaluate('async()=>{await document.fonts.ready;return true}');a=self.audit(p);m=next(x for x in a['sources']if x['path']==MODEL)
   assert m['nativeSHA256']==MODEL_SHA and m['nativeBytes']==644092 and m['bodyCalls']==1 and m['sameOriginalResponse'] and not m['appDigestCalls'] and not m['delivered'] and not a['leases'] and a['contexts']==0 and a['reads']>0 and not a['writes'] and a['raw']==A
   fonts=p.evaluate("()=>({status:document.fonts.status,faces:[...document.fonts].map(x=>({family:x.family,status:x.status})),heading:getComputedStyle(document.querySelector('#pc-custody h2')).fontFamily,body:getComputedStyle(document.body).fontFamily})");assert fonts['status']=='loaded'
   native=self.named_source_http(p,a,'early-held-'+name,held=True);peerSetupStartedAt=time.monotonic();assert native['completedAt']<=peerSetupStartedAt;self.add_peer(p);p.evaluate('()=>window.__pcQA.installTail()')
   p.evaluate("({key,b})=>{window.__pcQA.peerOps([{key:'qa-unrelated',raw:'other'},{area:'session',raw:b}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}",{'key':KEY,'b':B})
   p.wait_for_function("()=>window.__pcQA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__pcQA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
   inert=self.audit(p);assert inert['dom']['phase']=='loading' and inert['reads']==native['beforePeer']['reads'] and not inert['writes'] and inert['contexts']==0
   peerStartedAt=time.monotonic();assert native['completedAt']<=peerStartedAt;peer=p.evaluate('ops=>window.__pcQA.safe(window.__pcQA.peerOps(ops))',ops);peerFinishedAt=time.monotonic();assert peer['distinct']and peer['rows'][-1]['rawAfter']==expected
   p.wait_for_function("()=>window.__pcQA.dom().phase==='unknown'&&window.__pcQA.storageTail.some(x=>x.isTrusted&&x.area==='local'&&(x.key===null||x.key==='bts.equipment.10-02.passive-custody.v1'))")
   pending=self.audit(p);self.neutral(pending);assert pending['raw']==expected and pending['reads']==inert['reads'] and not pending['writes'] and pending['contexts']==0 and not pending['leases']
   m=next(x for x in pending['sources']if x['path']==MODEL);assert m['waiting']and not m['delivered']and not m['appDigestCalls'];lease=self.lease(p);assert lease['acquired']and lease['distinct']
   p.evaluate('()=>window.__pcQA.bootRelease()');p.wait_for_function("()=>window.__pcQA.sources.length===4&&window.__pcQA.sources.every(x=>x.delivered)");p.evaluate('()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))')
   final=self.audit(p);self.neutral(final);assert final['raw']==expected and final['reads']==pending['reads'] and not final['writes'] and final['contexts']==final['draws']==0 and not final['leases']
   m=next(x for x in final['sources']if x['path']==MODEL);assert m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt'] and m['sameNativeBuffer'] and not m['appDigestCalls'] and 'appDigestHex'not in m
   assert not any(x['type']=='text/javascript'for x in final['blobs']);self.record('early-'+name,expected);self.group('early-native-preflight-exact-body-'+name,fonts=fonts,fontScope='native CSS/font readiness while actual model ArrayBuffer held',native=native,before=a,inert=inert,pending=pending,peer=peer,peerSetupStartedAt=peerSetupStartedAt,peerStartedAt=peerStartedAt,peerFinishedAt=peerFinishedAt,lease=lease,after=final,image=self.shot(p,'early-'+name,'#pc-custody .pc-camera'));self.close(p)
  p=self.open(seed=None,boot=True);p.wait_for_function("()=>window.__pcQA.sources.some(x=>x.path.endsWith('/digidata-1550b.glb')&&x.nativeHashAt&&x.waiting&&!x.delivered)&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).length===3&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).every(x=>x.appDigestHex)");native=self.named_source_http(p,self.audit(p),'early-held-benign',held=True)
  peerSetupStartedAt=time.monotonic();assert native['completedAt']<=peerSetupStartedAt;self.add_peer(p);peerStartedAt=time.monotonic();assert peerSetupStartedAt<=peerStartedAt;peer=p.evaluate('()=>window.__pcQA.holdPeerLease()');peerFinishedAt=time.monotonic();assert peer['distinct']and peer['acquired'];before=self.audit(p);assert before['raw'] is None and before['reads']>0 and not before['writes']and not before['leases']and before['contexts']==0
  p.evaluate('()=>window.__pcQA.bootRelease()');self.ready(p,False);p.wait_for_function("()=>window.__pcQA.leases.some(x=>x.kind==='native-offer'&&x.name===null)");a=self.audit(p);assert a['raw']is None and a['dom']['phase']=='ready' and not a['writes'];p.evaluate('()=>window.__pcQA.peerLeaseRelease()');self.record('early-blank-readonly',None);self.group('early-benign-blank-native-peer-readonly',peer=peer,before=before,audit=a,native=native,peerSetupStartedAt=peerSetupStartedAt,peerStartedAt=peerStartedAt,peerFinishedAt=peerFinishedAt);self.close(p)
  for deny in ['read','accessor']:
   p=self.open(deny=deny);p.wait_for_function("()=>window.__pcQA.dom()?.phase==='unknown'",timeout=120000);a=self.audit(p);self.neutral(a);assert a['raw']==A and not a['writes']and not a['leases'] and not a['sources']and a['contexts']==a['draws']==0 and not any(x['type']=='text/javascript'for x in a['blobs'])
   if deny=='read':assert a['reads']==1 and len(a['readTrace'])==1 and self.base+self.locator['path'] in a['readTrace'][0]['stack']
   else:assert a['reads']==0 and any(self.base+self.locator['path']in x['stack']for x in a['accessorFaults'])
   native=self.named_source_http(p,a,'initial-'+deny+'-denied-legacy-only',denied=True);lease=self.lease(p);assert lease['distinct']and lease['acquired'];final=self.audit(p);assert not final['sources']and final['reads']==a['reads'];self.record('initial-'+deny+'-denied-A',A);self.group('initial-exact-'+deny+'-denial-before-source',audit=a,final=final,native=native,lease=lease);self.close(p)
 def healthy_shared(self,p):
  n=p.evaluate('window.__pcQA.callbacks.length');self.theme(p)
  p.wait_for_function("n=>window.__pcQA.callbacks.slice(n).some(x=>x.after.draws>x.before.draws)",arg=n,timeout=90000)
  rows=p.evaluate('n=>window.__pcQA.safe(window.__pcQA.callbacks.slice(n))',n);a=next(x for x in rows if x['after']['draws']>x['before']['draws'])
  assert a['error'] is None and a['after']['raw']==a['before']['raw'] and a['after']['writes']==a['before']['writes']
  self.group('healthy-original-shared-'+str(len(self.groups)),callback=a);return a['ordinal']
 def arm_shared(self,p,ordinal,peer=None,loss=False):
  n=p.evaluate('window.__pcQA.callbacks.length');p.evaluate("([ordinal,peer,loss])=>{const q=window.__pcQA;q.arm={ordinal,themeNumber:q.themeNumber+1,peer,loss}}",[ordinal,peer,loss]);self.theme(p)
  p.wait_for_function("n=>window.__pcQA.callbacks.slice(n).some(x=>x.adversary!==null)",arg=n,timeout=90000)
  a=p.evaluate("n=>window.__pcQA.safe(window.__pcQA.callbacks.slice(n).find(x=>x.adversary!==null))",n);self.save('armed-'+str(len(self.groups))+'.json',a);return a
 def shared_refusal(self,x,loss=False):
  b,a=x['before'],x['after'];assert b['dom']['authority']=='true' and not b['dom']['canvas']['hidden'] and b['dom']['canvas']['display']!='none'
  assert x['error'] is None and a['draws']==b['draws'] and a['writes']==b['writes'] and a['raw']==b['raw'] and a['storageCount']==b['storageCount']
  assert a['dom']['authority']=='false' and a['dom']['canvas']['hidden'] and a['dom']['canvas']['display']=='none';assert (a['reads']==b['reads'] if loss else a['reads']>b['reads'])
  if loss:assert x['adversary']['actualLost'] and a['nativeLoss']==b['nativeLoss']==0
 def shared(self):
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);p.locator('#pc-model').scroll_into_view_if_needed();prior=self.shot(p,'shared-prior','#pc-custody .pc-camera')
  B=self.seed('B');a=self.arm_shared(p,ordinal,[{'raw':B}]);self.shared_refusal(a);assert a['adversary']['peer']['rows'][0]['rawAfter']==B
  after=self.audit(p);self.neutral(after);assert after['raw']==B and self.lease(p)['acquired'];self.record('shared-B',after['raw'])
  self.group('actual-original-shared-stale-before-getter',callback=a,after=after,pixels=self.neutral_pixels(p,'shared-neutral',prior));self.close(p)
 def authority(self):
  A,B=self.seed('A'),self.seed('B')
  for name,ops in [('B-A',[{'raw':B},{'raw':A}]),('clear-A',[{'clear':True},{'raw':A}])]:
   p=self.open();self.ready(p);self.add_peer(p)
   if name=='clear-A':
    n=len(self.audit(p)['timers']);old=self.audit(p);assert old['dom']['theme']=='light'
    assert self.theme(p)=='dark';p.wait_for_function("n=>window.__pcQA.timers.slice(n).some(x=>x.deliveries===1&&x.after)",arg=n,timeout=90000)
    new=self.audit(p);rows=new['timers'][n:];assert new['raw']==old['raw'] and not new['writes'] and new['dom']['authority']=='true' and rows and all(x['error'] is None for x in rows)
    self.group('healthy-deferred-theme-native-task',before=old,after=new,timers=rows)
   p.locator('#pc-model').scroll_into_view_if_needed();prior=self.shot(p,name+'-prior','#pc-custody .pc-camera');p.evaluate('()=>window.__pcQA.installTail()')
   denial=p.evaluate('()=>window.__pcQA.denyFresh()');assert denial['name']=='SecurityError'
   peer=p.evaluate('ops=>window.__pcQA.safe(window.__pcQA.peerOps(ops))',ops)
   p.wait_for_function("()=>window.__pcQA.dom().phase==='unknown'&&window.__pcQA.storageTail.some(x=>x.phase==='noncapture-after-theme'&&x.isTrusted)")
   after=self.audit(p);pre=next(e for e in after['storageEvents']if e['isTrusted']and e['area']=='local'and(e['key'] is None if name=='clear-A' else e['newValue']==B))
   same=[pre]+[x for x in after['storageTail']if x['sequence']==pre['sequence']]
   lease=self.lease(p);pixels=self.neutral_pixels(p,name+'-neutral',prior);final=self.audit(p)
   data={'peer':peer,'denial':denial,'orderedEvent':same,'after':after,'final':final,'lease':lease,'pixels':pixels};self.save('authority-'+name+'-preassert.json',data)
   assert peer['distinct'] and peer['rows'][-1]['rawAfter']==A and [x['phase']for x in same]==['capture-before-source','capture-after-source','noncapture-after-theme']
   assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['eventPhase']==2 and x['area']=='local' and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in same)
   for x in same[1:]:self.neutral({'dom':x['dom']})
   assert final['raw']==A and not final['writes'] and final['reads']==pre['reads'] and final['draws']==pre['draws'] and lease['acquired'] and lease['distinct']
   assert len(final['readTrace'])==pre['reads'] and not final['timerOverflow']
   if name=='clear-A':
    pending=[x for x in final['timers']if x['scheduled']['sequence']==pre['sequence']]
    # Actual listener scheduling order is observed, not assumed. If an
    # observer queued before capture, that exact native task must be canceled.
    assert all(x['cancel'] and x['cancel']['sourceMatch'] and x['deliveries']==0 and x['scheduled']['at']<=x['cancel']['at']<=same[1]['at']for x in pending)
    n=len(final['timers']);assert self.theme(p)=='dark';p.evaluate("()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))");retiredPixels=self.neutral_pixels(p,'retired-theme-neutral',prior);r=self.audit(p);self.neutral(r)
    assert len(r['timers'])==n
    assert r['reads']==final['reads'] and r['draws']==final['draws'] and r['writes']==final['writes'] and r['raw']==A
    self.group('retired-native-theme-no-rearm',pending=pending,before=final,after=r,pixels=retiredPixels)
   self.record('authority-'+name,A);self.group('captured-'+name,**data);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate("({key,b})=>{window.__pcQA.peerOps([{area:'session',raw:b},{key:'qa-unrelated',raw:'other'}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}",{'key':KEY,'b':B})
  p.wait_for_function("()=>window.__pcQA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__pcQA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes']==a['writes'] and not self.lease(p)['acquired'];self.group('foreign-session-synthetic-inert',audit=b);self.close(p,native_only='last-inert-close')
 def file(self,p,data,name,wait_app=True):
  f=self.out/'native-inputs'/name;f.parent.mkdir(parents=True,exist_ok=True)
  with f.open('xb') as stream:stream.write(data)
  assert f.read_bytes()==data;start=self.audit(p)
  with p.expect_file_chooser(timeout=30000) as fc:self.click(p,'#pc-file')
  fc.value.set_files(str(f.resolve()))
  p.wait_for_function("n=>['input','change'].every(t=>window.__pcQA.fileEvents.some(x=>x.name===n&&x.type===t&&x.sha256))&&window.__pcQA.files.some(x=>x.name===n&&x.sha256)",arg=name,timeout=90000)
  a=self.audit(p);native=[x for x in a['fileEvents']if x['name']==name];app=[x for x in a['files'][len(start['files']):]if x['name']==name]
  receipt={'input':str(f.relative_to(self.out)),'bytes':len(data),'sha256':SHA(data),'native':native,'app':app,'clicks':[x for x in a['events'][len(start['events']):]if x['id']=='pc-file'and x['type']=='click']}
  self.save('file-'+name+'.json',receipt)
  assert len(native)==2 and [x['type']for x in native]==['input','change']and all(x['trusted']and x['sha256']==SHA(data)and x['bytes']==len(data)for x in native) and len(app)==1 and app[0]['sha256']==SHA(data)
  assert native[0]['fileIdentity']==native[1]['fileIdentity']==app[0]['fileIdentity']
  assert len(receipt['clicks'])==1 and receipt['clicks'][0]['trusted'] and receipt['clicks'][0]['at']<=native[0]['at']<=native[1]['at']<=app[0]['at']
  return receipt
 def consent(self):
  A,B,C=map(self.seed,['A','B','C']);data=base64.b64decode(self.seeds['records']['B']['utf16LE'])
  p=self.open();a=self.ready(p);p.locator('#pc-file').set_input_files({'name':'synthetic.utf16le','mimeType':'application/octet-stream','buffer':data})
  p.wait_for_function("()=>window.__pcQA.fileEvents.filter(x=>x.name==='synthetic.utf16le').length===2")
  b=self.audit(p);assert not any(x['trusted']for x in b['fileEvents']if x['name']=='synthetic.utf16le') and len(b['files'])==len(a['files']) and not b['dom']['dialog'] and b['raw']==A and b['writes']==a['writes'];self.group('untrusted-buffer-inert',audit=b)
  for i,z in enumerate([b'\xff\xfe'+data,data+b'\x00']):
   r=self.file(p,z,'bad-'+str(i)+'.utf16le');p.wait_for_function("()=>document.getElementById('pc-status').textContent.includes('Import refused')")
   b=self.audit(p);assert b['raw']==A and not b['writes'] and not b['dom']['dialog'];self.group('invalid-before-consent-'+str(i),file=r,audit=b)
  r=self.file(p,data,'valid-B.utf16le');expect(p.locator('#pc-consent')).to_be_visible();self.click(p,'#pc-affirm')
  p.wait_for_function('r=>window.__pcQA.raw()===r',arg=B);b=self.audit(p);assert len(b['writes'])==1 and any(x['trusted']and x['id']=='pc-affirm'for x in b['events']);self.record('imported-B',B);self.group('actual-trusted-file-affirm',file=r,audit=b);self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);prior=self.shot(p,'consent-before','#pc-custody .pc-camera');r=self.file(p,data,'stale-open.utf16le');expect(p.locator('#pc-consent')).to_be_visible()
  peer=p.evaluate('v=>window.__pcQA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__pcQA.dom().phase==='unknown'&&!document.getElementById('pc-consent').open");b=self.audit(p);self.neutral(b);assert peer['rows'][-1]['rawAfter']==C and b['raw']==C and not b['writes']and self.lease(p)['acquired'];self.record('consent-peer-C',C);self.group('actual-stale-open-consent-withdraw',file=r,peer=peer,audit=b,pixels=self.neutral_pixels(p,'consent-stale-neutral',prior));self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);p.evaluate('()=>window.__pcQA.deferFile=true');r=self.file(p,data,'deferred-B.utf16le');p.wait_for_function('()=>window.__pcQA.fileGate!==null')
  peer=p.evaluate('v=>window.__pcQA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__pcQA.dom().phase==='unknown'");p.evaluate('()=>window.__pcQA.fileGate()');p.evaluate('()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))')
  b=self.audit(p);self.neutral(b);assert b['raw']==C and not b['writes'] and not b['dom']['dialog']and self.lease(p)['acquired'];self.record('deferred-C',C);self.group('actual-deferred-file-stale',file=r,peer=peer,audit=b);self.close(p)
  p=self.open(seed=None,units=UNITS);p.wait_for_function("()=>window.__pcQA.dom()?.phase==='corrupt'&&document.getElementById('pc-download').disabled===false",timeout=120000)
  self.source_evidence(p,'readable-corrupt-source');before=self.audit(p);assert before['raw'] is None and before['rawMalformed']==MARKER and before['units']==UNITS and not before['writes']
  export,z=self.download(p,'#pc-download','forensic.utf16le');assert z==b''.join(x.to_bytes(2,'little')for x in UNITS);after=self.audit(p);assert after['rawMalformed']==MARKER and after['units']==UNITS and not after['writes']
  expect(p.locator('#pc-repair')).to_be_enabled();pre=self.audit(p);assert pre['rawMalformed']==MARKER and pre['units']==UNITS and not pre['writes']
  for k,a in [('corrupt-original',before),('corrupt-after-download',after),('corrupt-before-repair',pre)]:self.record(k,a['rawMalformed'],'corrupt')
  self.save('forensic-pre-repair.json',{'before':before,'afterDownload':after,'preRepair':pre,'exactDownload':export})
  self.click(p,'#pc-repair');expect(p.locator('#pc-consent')).to_be_visible();self.click(p,'#pc-affirm');p.wait_for_function('r=>window.__pcQA.raw()===r',arg=self.seed('blank'))
  b=self.ready(p);assert len(b['writes'])==1 and b['raw']==self.seed('blank');self.record('explicit-repair',b['raw']);self.group('exact-UTF16-forensic-repair',export=export,audit=b);self.close(p)
  p=self.open(seed='cap127');a=self.ready(p);assert a['raw']==self.seed('cap127');expect(p.locator(ACT('run'))).to_be_disabled();b=self.trusted_action(p,'park');assert b['raw']==self.seed('cap128')and len(b['writes'])==1;expect(p.locator(ACT('power'))).to_be_disabled();self.group('actual-cap127-128-park-reserve',audit=b);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);quota=p.evaluate('()=>window.__pcQA.fullQuota()');assert quota['next']=='QuotaExceededError';self.click(p,ACT('power'));p.wait_for_function("()=>document.getElementById('pc-status').textContent.includes('Storage write refused')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes'][-1]['error']=='QuotaExceededError';self.record('quota-prior-A',b['raw']);self.group('actual-origin-quota-no-commit',quota=quota,audit=b);self.close(p)
 def gl(self):
  p=self.open();a=self.ready(p);p.evaluate("""()=>{const c=document.getElementById('pc-model');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}""");self.healthy_shared(p);b=self.audit(p);assert b['raw']==a['raw'] and b['writes']==a['writes'] and b['dom']['authority']=='true'and b['dom']['contextLost'] is False;self.group('synthetic-loss-inert-native-healthy',audit=b);self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);quota=p.evaluate('()=>window.__pcQA.fullQuota()');assert quota['next']=='QuotaExceededError';p.locator('#pc-model').scroll_into_view_if_needed();prior=self.shot(p,'GL-before','#pc-custody .pc-camera');x=self.arm_shared(p,ordinal,loss=True);self.shared_refusal(x,True)
  p.wait_for_function("()=>window.__pcQA.events.some(e=>e.type==='webglcontextlost'&&e.id==='pc-model'&&e.trusted)",timeout=90000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes'] and self.lease(p)['acquired'];self.record('native-loss-A',a['raw']);self.group('true-pre-event-and-native-loss-no-write',quota=quota,callback=x,audit=a,pixels=self.neutral_pixels(p,'GL-neutral',prior))
  p.evaluate('()=>window.__pcQA.lossExtension.restoreContext()');p.wait_for_function("()=>window.__pcQA.events.some(e=>e.type==='webglcontextrestored'&&e.id==='pc-model'&&e.trusted)",timeout=90000)
  b=self.audit(p);self.neutral(b);assert b['raw']==a['raw'] and not b['writes'] and b['dom']['contextLost']is False and self.lease(p)['acquired'];self.group('true-native-restored-withdrawn',audit=b);self.close(p)
 def visual(self):visual_case(self)
 def pointer(self):pointer_case(self)
 def narrow(self):
  # Ordinary viewport, no locator section reflow or adaptive screenshot fit.
  for width in [320,360,390]:
   p=self.open(seed=None,size=(width,844));self.ready(p);self.trusted_action(p,'run');self.add_peer(p)
   for mode in ['light','dark']:
    if p.evaluate('document.documentElement.dataset.theme')!=mode:
     draws=self.audit(p)['draws'];self.theme(p);p.wait_for_function('n=>window.__pcQA.draws>n',arg=draws)
    p.evaluate('async()=>{await document.fonts.ready;return true}');a=self.audit(p);assert a['raw']==self.seed('ramp') and a['dom']['authority']=='true';lease=self.lease(p);assert lease['distinct']and not lease['acquired']
    chart=self.chart_receipt(p,f'narrow-{width}-{mode}');base=p.evaluate(NARROW_READ);root=base['section'];top=max(0,math.floor(root['y']+base['scroll']['y'])-80);bottom=math.ceil(root['y']+base['scroll']['y']+root['h']);stride=600;plan=list(range(top,bottom,stride));captures=[];covered=set();inkEvidence={};baselineIDs={v['key']:token_id(v)for v in base['tokens']};baselineStyles={v['key']:v['typedStyle']for v in base['tokens']};assert len(baselineIDs)==len(base['tokens']);allKeys=set(baselineIDs);fail=[]
    self.save(f'narrow-{width}-{mode}-plan.json',{'base':base,'plan':plan,'source':a,'lease':lease})
    for i,y in enumerate(plan):
     p.evaluate('y=>window.scrollTo({top:y,left:0,behavior:"instant"})',y)
     samples=[];sampleTimes=[];deadline=time.monotonic()+10
     while True:
      q=p.evaluate(NARROW_READ);samples.append(q);sampleTimes.append(time.monotonic())
      if len(samples)>=5 and sampleTimes[-1]-sampleTimes[-5]>=.5 and all(v==samples[-1]for v in samples[-5:]):break
      assert time.monotonic()<deadline,('ordinary layout did not settle',width,mode,y,samples[-5:]);p.wait_for_timeout(125)
     before=samples[-1];captureStarted=time.monotonic();img=self.shot(p,f'narrow-{width}-{mode}-{i:02d}');captureFinished=time.monotonic();after=p.evaluate(NARROW_READ);receipt={'targetY':y,'captureStarted':captureStarted,'captureFinished':captureFinished,'stableSamples':samples[-5:],'stableSampleTimes':sampleTimes[-5:],'before':before,'after':after,'image':img,'visiblePixelEvidence':[]};captures.append(receipt)
     for moment,q in [('before',before),('after',after)]:
      d=q['scroll'];assert d['inner']==width and d['y']==d['documentY']==min(y,max(0,d['documentHeight']-d['height'])) and q['dpr']==1 and d['x']==d['documentX']==0 and q['fonts']['status']=='loaded' and all(q['fonts'][k]for k in ['heading','body','label','panel','text'])
      if not(d['root']==d['client'] and d['body']<=d['client']):fail.append({'segment':i,'moment':moment,'reason':'native root/body horizontal overflow','scroll':d})
      for v in q['tokens']:
       if not v['horizontal']:fail.append({'segment':i,'moment':moment,'reason':'horizontal actual text/control clip','token':v})
       if v['visible'] and v['owned']:covered.add(v['key'])
     if before!=after:fail.append({'segment':i,'reason':'native before-after layout changed'})
     im=Image.open(self.out/img['path']).convert('RGB');assert list(im.size)==[width,844]
     for v in before['tokens']:
      if not(v['visible']and v['owned'])or v['kind']=='control' or v['key']in inkEvidence:continue
      b=v['rect'];coords=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h'])];assert 0<=coords[0]<coords[2]<=width and 0<=coords[1]<coords[3]<=844
      crop=im.crop(tuple(coords));pixels=list(crop.getdata());ink=rgb_css(v['color']);fg=sum(max(abs(a-b)for a,b in zip(x,ink))<=30 for x in pixels);other=sum(max(abs(a-b)for a,b in zip(x,ink))>=24 for x in pixels);z={'key':v['key'],'kind':v['kind'],'cropRect':coords,'text':v['text'],'ink':list(ink),'nearInk':fg,'contrastOther':other,'colors':len(set(pixels))}
      if v['kind']=='file':
       f=self.out/'file-crops'/f'{width}-{mode}-{i}.png';f.parent.mkdir(parents=True,exist_ok=True);crop.save(f);z['file']={'path':str(f.relative_to(self.out)),'sha256':SHA(f.read_bytes()),'size':list(crop.size)};ok=z['colors']>=3 and len(v['probes'])==3 and all(x['owned']for x in v['probes'])
      else:
       ok=b['h']>=8 and fg>=1 and other>=1 and z['colors']>=2
       targeted=v['element']['id'] in ['pc-replay-2','pc-repair']
       if targeted or (not ok and v['text'] in ['/','·']):
        try:z['typed']=typed_pixel_proof(v,crop,mode,a,self.seed('ramp'));ok=True
        except Exception as err:z['typedError']=repr(err);ok=False
      z['qualifies']=ok;receipt['visiblePixelEvidence'].append(z);inkEvidence[v['key']]=z
      if not ok:fail.append({'segment':i,'reason':'actual visible DOM text/native file pixel evidence','token':v,'pixels':z})
     assert len(before['tokens'])==len(after['tokens'])==len(baselineIDs) and {v['key']:token_id(v)for v in before['tokens']}==baselineIDs=={v['key']:token_id(v)for v in after['tokens']} and {v['key']:v['typedStyle']for v in before['tokens']}==baselineStyles=={v['key']:v['typedStyle']for v in after['tokens']}
     self.save(f'narrow-{width}-{mode}-captures.json',captures)
    missing=sorted(allKeys-covered)
    if missing:fail.append({'reason':'text/control never simultaneously visible and owned','keys':missing})
    typed_controls=[x for x in inkEvidence.values()if x.get('typed',{}).get('kind')=='disabled-control'];expected_disabled={(v['element']['id'],v['wordStart'],v['text'])for v in base['tokens']if v['kind']=='text'and v['element']['id']in ['pc-replay-2','pc-repair']};got_disabled={(baselineIDs[x['key']]['element']['id'],baselineIDs[x['key']]['wordStart'],x['text'])for x in typed_controls}
    if got_disabled!=expected_disabled or len(got_disabled)!=8:fail.append({'reason':'exact eight disabled button word receipts required','count':len(got_disabled),'missing':sorted(expected_disabled-got_disabled)})
    final=self.audit(p);assert final['raw']==a['raw']and final['writes']==a['writes']and final['leases']==a['leases'] and final['dom']['authority']=='true';receipt={'width':width,'theme':mode,'plan':plan,'baseline':base,'lease':lease,'chart':chart,'captures':captures,'allKeys':sorted(allKeys),'baselineIdentity':baselineIDs,'covered':sorted(covered),'pixelEvidenceKeys':sorted(inkEvidence),'failures':fail,'before':a,'after':final}
    self.save(f'narrow-{width}-{mode}-receipt.json',receipt);self.visual_failures.extend({'width':width,'theme':mode,**x}for x in fail);self.group('ordinary-narrow-'+str(width)+'-'+mode,receipt=receipt)
   self.record('ordinary-narrow-'+str(width),self.raw(p));self.close(p)
 def closed_model_document(self,p,closedAt,valid):
  pid=self.pid(p);doc=self.documents[pid];assert p.is_closed() and all(x.is_closed()for x,_ in self.pages)
  final=[x for x in self.nativeOnlyReceipts if (x['page'],x['document'],x['phase'])==(pid,doc,'final')];assert len(final)==1 and not final[0]['final']['snapshot']['pending']and not final[0]['final']['snapshot']['failed']and not final[0]['final']['snapshot']['faviconPending']
  rows=[x for x in self.nativeReceipts if (x['page'],x['document'])==(pid,doc)and x['valid']is valid and not x['held']];assert len(rows)==1;models=[x for x in rows[0]['matched']if x['path']==MODEL];assert len(models)==2 and len({x['native']['id']for x in models})==2 and all(x['sha256']==(MODEL_SHA if valid else POISON_SHA)for x in models)
  return {'page':pid,'document':doc,'closed':True,'allPriorClosed':True,'closedAt':closedAt,'finalGroup':final[0]['group'],'namedReceipt':rows[0]['label'],'modelNativeIDs':[x['native']['id']for x in models],'transport':self.model_transport_multiset()}
 def integrity(self):
  p=self.open();a=self.ready(p);r=self.source_evidence(p,'exact-direct-native-source');assert a['raw']==self.seed('A');self.record('integrity-valid',a['raw']);self.group('one-exact-direct-source-and-solver-Blob',evidence=r,audit=a);self.close(p);closedAt=time.monotonic();self.server.model.arm(self.closed_model_document(p,closedAt,True))
  p=self.open(tamper=True,boot=True);p.wait_for_function("()=>window.__pcQA.sources.some(x=>x.path.endsWith('/digidata-1550b.glb')&&x.nativeHashAt&&x.waiting&&!x.delivered)&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).length===3&&window.__pcQA.sources.filter(x=>!x.path.endsWith('/digidata-1550b.glb')).every(x=>x.appDigestHex)",timeout=120000)
  held=self.named_source_http(p,self.audit(p),'poison-held-native',held=True,valid=False);releasedStartedAt=time.monotonic();assert held['completedAt']<=releasedStartedAt;p.evaluate('()=>window.__pcQA.bootRelease()');releasedFinishedAt=time.monotonic();p.wait_for_function("()=>window.__pcQA.dom()?.phase==='unknown'&&document.getElementById('pc-status').textContent.includes('hash mismatch')",timeout=120000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes']and a['contexts']==a['draws']==0 and not a['leases'];lease=self.lease(p);assert lease['distinct']and lease['acquired']
  p.wait_for_function("()=>window.__pcQA.sources.every(x=>x.appDigestHex)",timeout=60000);r=self.source_evidence(p,'same-length-poison-direct',valid=False);assert not any(x.get('sha256')==SOLVER_SHA and x['type']=='text/javascript' for x in r['blobs'])
  self.record('integrity-negative-A',a['raw']);self.group('same-length-poison-fail-closed',audit=a,evidence=r,lease=lease,held=held,releasedStartedAt=releasedStartedAt,releasedFinishedAt=releasedFinishedAt);self.close(p);closedAt=time.monotonic();self.server.model.disarm(self.closed_model_document(p,closedAt,False))
 def lifecycle(self):
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate('()=>window.__pcQA.installTail()');self.flush(p,native_only='first-before-departure');self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-pc-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-pc-pagehide-tail')||'[]')})")
  assert receipt['before'] and receipt['after'];before,after=receipt['before'][-1],receipt['after'][-1]
  assert before['trusted'] and after['trusted']and before['currentWindow']and after['currentWindow']and before['target']in ['Window','Document']and after['target']==before['target'] and before['raw']==after['raw']==a['raw']and not after['writes'];self.neutral(after)
  self.flush(p);self.navigate(p,ROUTE);b=self.ready(p);assert b['raw']==a['raw'] and not b['writes'];self.record('pagehide-reentry',b['raw']);self.group('native-pagehide-and-exact-reentry',events=receipt,audit=b);self.close(p)
  p=self.open(delay=True);p.wait_for_function("()=>window.__pcQA.leases.some(x=>x.kind==='native-offer'&&x.name!==null)&&window.__pcQA.leaseRelease!==null",timeout=120000)
  a=self.ready(p,False);p.evaluate('()=>window.__pcQA.installTail()');self.flush(p);assert not any(x['kind']=='delivery'for x in a['leases']);self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-pc-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-pc-pagehide-tail')||'[]'),lease:JSON.parse(sessionStorage.getItem('qa-pc-leases')||'[]')})")
  assert receipt['after'] and receipt['after'][-1]['trusted']and not any(x['kind']=='delivery'for x in receipt['lease']);self.neutral(receipt['after'][-1])
  self.flush(p,native_only='pending-home-before-successor',final=False);successor=self.lease(p);assert successor['distinct']and successor['acquired'];self.record('pending-offer-raw',a['raw']);self.group('native-pending-offer-pagehide-no-observed-delivery',before=a,events=receipt,successor=successor);self.close(p)
 def finish(self,ok,error):
  for p,pid in self.pages:
   if not p.is_closed():
    try:self.save(pid+'-partial.json',self.audit(p));p.screenshot(path=str(self.out/(pid+'-partial.png')),timeout=10000)
    except Exception as e:self.save(pid+'-partial-error.json',str(e))
  self.save('requests.json',self.requests);self.save('responses.json',self.responses);self.save('requestfinished.json',list(self.finished.values()));self.save('requestfailed.json',self.failures);self.save('console.json',self.console);self.save('page-errors.json',self.errors);self.save('named-source-native-receipts.json',self.nativeReceipts);self.save('native-blob-receipts.json',self.blobReceipts);self.save('native-pre-action-blobs.json',self.preActionReceipts);self.save('native-only-flush.json',self.nativeOnlyReceipts);self.save('native-download-receipts.json',self.downloads);self.save('native-cdp-network.json',self.nativeNetwork);self.save('native-cdp-cache-events.json',self.cdpCacheEvents);self.save('native-cdp-body-reads.json',self.nativeBodyReads);self.save('native-ordinary-http-receipts.json',self.ordinaryReceipts);self.save('native-cdp-extra.json',self.nativeExtra);self.save('native-cdp-request-index.json',self.nativeRequestIndex);self.save('native-main-document-receipts.json',self.mainReceipts);self.save('native-favicon-receipts.json',self.faviconReceipts);self.save('native-favicon-server.json',self.server.favicon_receipts);self.save('native-favicon-server-terminal.json',{'active':self.server.favicon_active,'count':len(self.server.favicon_receipts)});self.save('native-model-server.json',self.server.model.rows);self.save('native-model-server-terminal.json',self.server.model.terminal());self.save('native-document-binding.json',{'plans':self.navigationPlans,'pwNavigations':self.pwNavigations,'cdpNavigations':self.cdpNavigations,'cdpOrphans':self.cdpOrphans,'pwFinishEvents':self.pwFinishEvents,'pwRequestDuplicates':self.pwRequestDuplicates});self.save('console-classification.json',{'scope':'Retained native console messages by exact level and text; no warning-free claim','byType':dict(collections.Counter(x['type']for x in self.console)),'byCategory':dict(collections.Counter(console_category(x)for x in self.console)),'categories':[console_category(x)for x in self.console],'messages':self.console})
  for k,v in [('groups',self.groups),('raws',self.raws),('images',self.images),('native-provenance',self.provenance),('visual-failures',self.visual_failures),('geometry-pauses',self.pauses)]:self.save(k+'.json',v)
  levels=dict(collections.Counter(x['type'] for x in self.console));self.save('result.json',{'case':self.case,'verified':ok,'error':error,'groups':[g['group']for g in self.groups],'raws':len(self.raws),'images':len(self.images),'requests':len(self.requests),'responses':len(self.responses),'finished':len(self.finished),'consoleLevels':levels,'visualFailures':self.visual_failures,'poisonDocuments':[list(x)for x in sorted(self.poisonDocuments)],'scope':'actual headful software standard-dist; read-only CDP geometry only in visual case; no real operation or calibration'})
 def final_extra_and_favicon(self):
  docs={(x['page'],x['document'])for x in self.requests};assert {(x['page'],x['document'])for x in self.mainReceipts}=={(x['page'],x['document'])for x in self.faviconReceipts}==docs and len(self.mainReceipts)==len(self.faviconReceipts)==len(docs)
  for pid,extras in self.nativeExtra.items():
   for rid,x in extras.items():
    assert rid in self.nativeRequestIndex[pid] and len(self.nativeRequestIndex[pid][rid])==1 and len(x['request'])<=1 and len(x['response'])<=1
  for r in self.mainReceipts:
   n=r['native'];assert r['extra']==self.extra_proof(n,'text/html; charset=utf-8',r['bytes'],r['typed'])
  for r in self.nativeReceipts:
   for x in r['matched']:assert x['extra']==self.extra_proof(x['native'],spec(x['path'])[2],x['bytes'],x['typed'])
  for z in self.blobReceipts:
   for x in z['native']:assert x['extra']==self.extra_proof(x['native'],x['creation']['type'],x['creation']['bytes'],x['typed'],blob=True,aborted=x['kind']=='native-download-aborted')
  favs=[x for z in self.faviconReceipts for x in z['native']];assert len({(x['native']['page'],x['native']['id'])for x in favs})==len(favs)
  assert {(x['native']['page'],x['native']['id'])for x in favs}=={(pid,n['id'])for pid,rows in self.nativeNetwork.items()for n in rows.values()if urllib.parse.urlparse(n['start']['request']['url']).path.startswith('/favicon')}
  assert sorted(x['playwrightID']for x in favs if x['playwrightID']is not None)==sorted(x['id']for x in self.requests if urllib.parse.urlparse(x['url']).path.startswith('/favicon'))
  def key(path,h,typed,size,sha):return (path,tuple((k,h.get(k))for k in FAV_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),size,sha)
  observed=[]
  for x in favs:
   n=x['native'];ref=FAVICONS[x['path']];extra=self.extra_proof(n,ref['mime'],x['bytes'],x['typed']);assert extra==x['extra'];observed.append(key(x['path'],normalized(extra['request'][0]['event']['headers']),x['typed'],x['bytes'],x['sha256']))
  server=[]
  with self.server.favicon_lock:assert self.server.favicon_active==0;serverRows=list(self.server.favicon_receipts)
  for r in serverRows:
   path=r['path'];ref=FAVICONS[path];assert r['method']=='GET'and r['status']==200 and r['complete']and r['error']is None and r['bodyBytes']==ref['bytes']and r['bodySHA256']==ref['sha256']and r['startedAt']<=r['finishedAt']
   typed=strict_headers(r['requestHeaders'],r['responseHeaders'],ref['mime'],ref['bytes']);server.append(key(path,r['requestHeaders'],typed,r['bodyBytes'],r['bodySHA256']))
  assert collections.Counter(observed)==collections.Counter(server),'actual favicon transport equivalence classes'
  # Exact current-doc time bounds distinguish repeated identical favicon
  # requests from different sequential navigations, without inventing IDs.
  assigned=set()
  for z in self.faviconReceipts:
   dc=(z['page'],z['document']);ordinary=next(x for x in self.ordinaryReceipts if (x['page'],x['document'])==dc);lower=z['binding']['plan']['at'];upper=ordinary['completedAt']
   for x in z['native']:
    k=key(x['path'],normalized(x['extra']['request'][0]['event']['headers']),x['typed'],x['bytes'],x['sha256'])
    possible=[i for i,(r,v)in enumerate(zip(serverRows,server))if v==k and lower<=r['startedAt']<=r['finishedAt']<=upper]
    assert len(possible)==1 and possible[0]not in assigned;assigned.add(possible[0])
    if x['autoClass'] is not None:assert all(serverRows[possible[0]]['requestHeaders'].get(k)==v for k,v in x['autoClass']['requestHeaders'].items())
    x['serverIndex']=possible[0];x['serverTimeBounds']=[lower,upper]
  assert assigned==set(range(len(serverRows)));self.save('native-favicon-receipts.json',self.faviconReceipts)
 def model_transport_multiset(self):
  fixture=self.server.model;fixture.idle();state=fixture.terminal();rows=fixture.rows
  assert state['active']==0 and state['distUnchanged'] and state['distBytes']==644092 and state['distSHA256']==MODEL_SHA and [r['ordinal']for r in rows]==list(range(1,len(rows)+1))
  direct=[g for g in self.groups if g['group']=='standard-http-'+MODEL];assert len(direct)==1 and direct[0]['modelReceipt']==rows[0];ModelFixture.exact_rows([rows[0]],'original',1)
  # Match exact source URL/body/typed response + observed request-header
  # equivalence classes across real server, CDP ExtraInfo and actual PW.
  # All raw headers remain retained; no invented unique cross-API ID.
  def key(mode,h,typed,sha):return (mode,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
  native={};pw={}
  for z in self.nativeReceipts:
   mode='original'if z['valid']else'poison'
   for x in z['matched']:
    if x['path']!=MODEL:continue
    k=(z['page'],x['native']['id']);v=key(mode,normalized(x['extra']['request'][0]['event']['headers']),x['typed'],x['sha256'])
    if k in native:assert native[k]==v
    else:native[k]=v
   for x in z['playwright']:
    r=x['request'];a=x['response']
    if r['url']!=self.base+MODEL:continue
    k=r['id'];v=key(mode,r['headers'],a['typed'],a['bodySHA256'])
    if k in pw:assert pw[k]==v
    else:pw[k]=v
  assert set(native)=={(pid,n['id'])for pid,items in self.nativeNetwork.items()for n in items.values()if n['start']['request']['url']==self.base+MODEL}
  assert set(pw)=={r['id']for r in self.requests if r['url']==self.base+MODEL}
  expected=[]
  for r in rows[1:]:
   ModelFixture.exact_rows([r],r['phase'],1);typed=strict_headers(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',644092);expected.append(key(r['phase'],r['requestHeaders'],typed,r['bodySHA256']))
  assert collections.Counter(expected)==collections.Counter(native.values())==collections.Counter(pw.values()) and len(rows)==1+len(native)==1+len(pw)
  assert rows[0]['finishedAt']<=min(x[0]['at']for x in self.navigationPlans.values())
  return {'serverOrdinals':[r['ordinal']for r in rows], 'nativeIDs':sorted([list(k)for k in native]), 'playwrightIDs':sorted(pw),'classes':[{'tuple':k,'count':v}for k,v in sorted(collections.Counter(expected).items(),key=lambda x:json.dumps(x[0]))]}
 def final_model_server(self):
  fixture=self.server.model;transport=self.model_transport_multiset();state=fixture.terminal();rows=fixture.rows
  if self.case=='integrity':
   assert state['phase']=='retired'and state['epoch']==2 and not state['complete']and state['reservedPoison']==2 and len(rows)==5 and len(state['transitions'])==2
   arm,end=state['transitions'];assert arm['kind']=='arm'and end['kind']=='disarm'and arm['active']==end['active']==0 and arm['originalOrdinals']==[1,2,3]and end['poisonOrdinals']==[4,5]and end['proof']['transport']==transport and arm['proof']['closedAt']<=arm['at']<=self.navigationPlans['page-2'][0]['at']<=min(r['startedAt']for r in rows[3:]) and max(max(r['finishedAt']for r in rows[:3]),arm['proof']['closedAt'])<=arm['at'] and max(max(r['finishedAt']for r in rows[3:]),end['proof']['closedAt'])<=end['at']
   with fixture.cv:fixture.complete=True
  else:assert state['phase']=='original'and state['epoch']==0 and not state['complete']and not state['transitions']and state['reservedPoison']==0 and all(r['phase']=='original'for r in rows)
 def final_http(self):
  assert not self.errors and not self.failures and not self.cdpOrphans and not self.cdpCacheEvents and not self.pwRequestDuplicates and len(self.pwFinishEvents)==len(self.finished) and len(self.responses)==len(self.response_objects)==len(self.requests)==len(self.finished)
  local=[r for r in self.requests if r['url'].startswith(self.base+'/')];responses=[r for r in self.responses if r['url'].startswith(self.base+'/')]
  assert local and len(local)==len(responses) and {x['id']for x in local}=={x['id']for x in responses} and len({x['id']for x in local})==len(local)
  assert all(x['status']==200 and x.get('nativeFinished') and x.get('bodyBytes',0)>0 and 'bodyError'not in x and (x['sameDist']or (x['page'],x['document'])in self.poisonDocuments and x['url']==self.base+MODEL and x['bodyBytes']==644092 and x['bodySHA256']==POISON_SHA)for x in responses)
  assert all(x['url'].startswith(self.base+'/')for x in self.requests if x['url'].startswith(('http://','https://')))
  for x in local:self.check_local(x,self.response_objects[x['id']][1])
  blobIDs={x['request']['id']for b in self.blobReceipts for x in b['requests']};assert blobIDs=={x['id']for x in self.requests if x['url'].startswith('blob:')}
  assert {(b['page'],x['native']['id'])for b in self.blobReceipts for x in b['native']}=={(pid,r['id'])for pid,rows in self.nativeNetwork.items()for r in rows.values()if r['start']['request']['url'].startswith('blob:')}
  self.final_extra_and_favicon();self.final_model_server()
  expected={(z['page'],z['document'])for z in self.provenance if z['valid']};assert {(z['page'],z['document'])for z in self.preActionReceipts}==expected and len(self.preActionReceipts)==len(expected)
  for z in self.preActionReceipts:
   f=next(x for x in self.blobReceipts if (x['page'],x['document'])==(z['page'],z['document']));assert all(x in f['native']for x in z['blob']['native'])and all(x in f['requests']for x in z['blob']['requests'])and all(x in f['created']for x in z['blob']['created'])
   assert len(z['blob']['native'])==5 and not z['audit']['writes'] and not z['blob']['downloads']
  ordinaryNative={(z['page'],x['native']['id'])for z in self.ordinaryReceipts for x in z['native']};ordinaryPW={x['request']['id']for z in self.ordinaryReceipts for x in z['playwright']}
  autoNative={(z['page'],x['native']['id'])for z in self.faviconReceipts for x in z['native']if x['autoClass'] is not None}
  sourceNative={(z['page'],x['native']['id'])for z in self.nativeReceipts for x in z['matched']};sourcePW={x['request']['id']for z in self.nativeReceipts for x in z['playwright']}
  mainNative={(z['page'],z['native']['id'])for z in self.mainReceipts};mainPW={z['playwright']['request']['id']for z in self.mainReceipts}
  blobNative={(z['page'],x['native']['id'])for z in self.blobReceipts for x in z['native']};allNative={(pid,n['id'])for pid,rows in self.nativeNetwork.items()for n in rows.values()}
  parts=[ordinaryNative,autoNative,sourceNative,mainNative,blobNative];assert set.union(*parts)==allNative and sum(map(len,parts))==len(allNative)
  pp=[ordinaryPW,sourcePW,mainPW,blobIDs];assert set.union(*pp)=={r['id']for r in self.requests}and sum(map(len,pp))==len(self.requests)
  bodyIDs={(x['page'],x['nativeID'])for x in self.nativeBodyReads};assert len(bodyIDs)==len(self.nativeBodyReads)and bodyIDs=={(pid,n['id'])for pid,rows in self.nativeNetwork.items()for n in rows.values()if 'finished'in n}
  for pid,rows in self.nativeNetwork.items():
   assert set(rows)==set(self.nativeRequestIndex[pid])
   for n in rows.values():
    assert not n.get('cache')and len(self.nativeRequestIndex[pid][n['id']])==1
    if not n['start']['request']['url'].startswith('blob:'):self.native_lifecycle(n)
  assert all(c['page'] in self.documents and isinstance(c['text'],str) for c in self.console)
  actualDocs={(r['page'],r['document'])for r in self.requests};finals=[(x['page'],x['document'])for x in self.nativeOnlyReceipts if x['phase']=='final'];assert len(finals)==len(set(finals)) and set(finals)==actualDocs
  prelim=[(x['page'],x['document'],x['reason'])for x in self.nativeOnlyReceipts if x['phase']=='preliminary'];expected={'visual':[('page-1',1,'pre-geometry')],'pointer':[('page-1',1,'pre-pointer-geometry'),('page-2',1,'pre-touch-geometry')],'lifecycle':[('page-2',2,'pending-home-before-successor')]};assert prelim==expected.get(self.case,[])
  assert [x['ordinal']for x in self.nativeOnlyReceipts]==list(range(1,len(self.nativeOnlyReceipts)+1))
  for x in self.nativeOnlyReceipts:
   final=x['final'];ids={r['id']for r in self.requests if (r['page'],r['document'])==(x['page'],x['document'])};observed=set(final['snapshot']['requested']);assert final and not final['snapshot']['nativePending']and not final['snapshot']['nativeCache']and not final['snapshot']['nativeFailures'] and observed==set(final['snapshot']['responseIDs'])==set(final['snapshot']['finishedIDs'])==set(final['bodyIDs']) and (observed==ids if x['phase']=='final'else observed<=ids)
   assert sum(g['group']==x['group']and g['receipt']==x for g in self.groups)==1
  for path in [ROUTE,self.locator['path']]:assert any(x['url']==self.base+path and x['sameDist']for x in responses),path
  self.group('actual-native-requestfinished-and-body-outside-handler',localRequests=len(local),localResponses=len(responses),ordinaryNative=len(ordinaryNative),ordinaryPW=len(ordinaryPW),autoIcons=len(autoNative),nativeAll=len(allNative),nativeBodies=len(bodyIDs))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--case',choices=CASES,required=True);ap.add_argument('--dist',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--seeds',type=pathlib.Path,required=True);ap.add_argument('--locator',type=pathlib.Path,required=True);ap.add_argument('--revision',required=True);ap.add_argument('--nominal',type=pathlib.Path,required=True);a=ap.parse_args()
 dist=a.dist.resolve();out=a.out.resolve();
 for path,ref in FAVICONS.items():
  raw=(dist/path[1:]).read_bytes();assert len(raw)==ref['bytes']and SHA(raw)==ref['sha256']
 out.mkdir(parents=True,exist_ok=True);utf8=exact_utf8_manifest(dist);(out/'exact-utf8-mime-manifest.json').write_text(json.dumps(utf8,indent=2)+'\n');handler=lambda *v,**kw:Handler(*v,directory=str(dist),utf8_manifest=utf8,**kw)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);server.favicon_receipts=[];server.favicon_active=0;server.favicon_lock=threading.Lock();server.model=ModelFixture(dist,a.case);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright()as pw:
  flags=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'];browser=pw.chromium.launch(executable_path=a.chrome,headless=False,args=flags)
  q=QA(browser,base,out,json.loads(a.seeds.read_text()),dist,json.loads(a.locator.read_text()),a.case,utf8,json.loads(a.nominal.read_text()));q.server=server;ok=False;error=None
  try:
   cdp=browser.new_browser_cdp_session();q.save('browser.json',{'revision':a.revision,'actualVersion':cdp.send('Browser.getVersion'),'gpu':cdp.send('SystemInfo.getInfo'),'flags':flags})
   for path in dict.fromkeys([ROUTE,*SOURCES,VIEWER,q.locator['path'],'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment/10-02/passive-session.mjs','/equipment/10-02/example-output.json','/simulations/crystal-palace/working-models/10-02.glb.gz']):q.http_reference(path)
   getattr(q,a.case)();q.final_http();assert q.raws and not q.visual_failures;ok=True
  except Exception:error=traceback.format_exc();print(error,flush=True)
  finally:
   if not ok:server.model.red_cleanup()
   with server.model.cv:server.model.caseVerified=ok
   q.finish(ok,error);browser.close();server.shutdown()
 if not ok:raise SystemExit(1)
if __name__=='__main__':main()
