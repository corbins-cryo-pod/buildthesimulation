"""Ordinary native viewport, complete DOM Range and real pixel evidence."""
import collections,hashlib,json,math,re
from PIL import Image
READ=r"""()=>{const r=document.getElementById('doric-custody'),root=document.documentElement,body=document.body;
const path=e=>{let a=[];for(let n=e;n;n=n.parentElement)a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n));return a.reverse().join('/')},rect=b=>({x:b.x,y:b.y,w:b.width,h:b.height}),box=e=>rect(e.getBoundingClientRect()),id=e=>({path:path(e),id:e.id||null,tag:e.tagName});
const clip=(e,own)=>{let lo=0,hi=root.clientWidth,top=0,bottom=innerHeight,rows=[];for(let n=own?e:e.parentElement;n&&n!==root;n=n.parentElement){const c=getComputedStyle(n),b=box(n),x=['hidden','clip','scroll','auto'].includes(c.overflowX),y=['hidden','clip','scroll','auto'].includes(c.overflowY),client={left:n.clientLeft,top:n.clientTop,width:n.clientWidth,height:n.clientHeight},z={x:b.x+client.left,y:b.y+client.top,w:client.width,h:client.height};if(x||y){rows.push({element:id(n),overflowX:c.overflowX,overflowY:c.overflowY,border:b,client,rect:z});if(x){lo=Math.max(lo,z.x);hi=Math.min(hi,z.x+z.w)}if(y){top=Math.max(top,z.y);bottom=Math.min(bottom,z.y+z.h)}}}return{lo,hi,top,bottom,rows,includesOwn:own}};
const scrolled=e=>{let x=0;for(let n=e;n&&n!==r;n=n.parentElement)if(n.classList.contains('tablewrap'))x+=n.scrollLeft;return x};const tokens=[],nodes=[],put=(e,b,text,kind,k,i,st)=>{b=rect(b);if(b.w<=0||b.h<=0)return;const c=clip(e,kind==='text'),x=b.x+b.w/2,y=b.y+b.h/2,h=b.x>=c.lo&&b.x+b.w<=c.hi,v=b.y>=Math.max(64,c.top)&&b.y+b.h<=Math.min(innerHeight-16,c.bottom),hit=h&&v?document.elementFromPoint(x,y):null,owned=!!hit&&(hit===e||e.contains(hit)),style=getComputedStyle(e),probes=kind==='control'?[.2,.5,.8].map(f=>{const X=b.x+b.w*f,z=h&&v?document.elementFromPoint(X,y):null;return{fraction:f,x:X,y,owner:z?id(z):null,owned:z===e||!!z&&e.contains(z)}}):[];
tokens.push({key:k,element:id(e),text,kind,nodeIndex:i,wordStart:st,rect:b,absolute:{x:b.x+scrollX,y:b.y+scrollY,w:b.w,h:b.h},logicalAbsolute:{x:b.x+scrollX+scrolled(e),y:b.y+scrollY,w:b.w,h:b.h},tableOffset:scrolled(e),clip:c,horizontal:h,visible:v,owner:hit?id(hit):null,owned,probes,disabled:e.matches(':disabled'),color:style.color,font:style.fontFamily,fontSize:style.fontSize,opacity:style.opacity,opacityChain:(()=>{let a=[];for(let n=e;n;n=n.parentElement)a.push({element:id(n),opacity:getComputedStyle(n).opacity});return a})(),ownClip:kind==='control'?clip(e,true):null,client:{left:e.clientLeft,top:e.clientTop,width:e.clientWidth,height:e.clientHeight},value:kind==='control'&&'value'in e?e.value:null,selected:kind==='control'&&e.tagName==='SELECT'?e.selectedOptions[0]?.textContent:null})};
const walk=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);for(let n;n=walk.nextNode();){const e=n.parentElement;if(!n.data.trim()||!e||e.closest('dialog:not([open]),[hidden],svg,select')||getComputedStyle(e).visibility!=='visible')continue;const ni=Array.prototype.indexOf.call(e.childNodes,n),spans=[],whole=document.createRange();whole.selectNodeContents(n);const lineRects=[...whole.getClientRects()].map(rect),lines=lineRects.map(b=>({x:b.x+scrollX+scrolled(e),y:b.y+scrollY,w:b.w,h:b.h}));for(const x of n.data.matchAll(/\S+/g)){const a=document.createRange();a.setStart(n,x.index);a.setEnd(n,x.index+x[0].length);let i=0;const keys=[];for(const b of a.getClientRects()){const k=path(e)+'#'+ni+':'+x.index+':'+i++;keys.push(k);put(e,b,x[0],'text',k,ni,x.index)}spans.push({text:x[0],start:x.index,end:x.index+x[0].length,keys})}nodes.push({element:id(e),nodeIndex:ni,text:n.data,spans,lines,lineRects})}
for(const e of r.querySelectorAll('button,input,select'))if(!e.closest('dialog:not([open]),[hidden]'))put(e,e.getBoundingClientRect(),e.textContent??'','control','control:'+path(e),null,null);
const widthBox=n=>{const c=getComputedStyle(n);return {element:id(n),rect:box(n),overflowX:c.overflowX,overflowY:c.overflowY,direction:c.direction,transform:c.transform,borderLeft:parseFloat(c.borderLeftWidth),borderRight:parseFloat(c.borderRightWidth),clientLeft:n.clientLeft,clientTop:n.clientTop,clientWidth:n.clientWidth,clientHeight:n.clientHeight,offsetWidth:n.offsetWidth,scrollWidth:n.scrollWidth}};
const f=r.querySelector('#doric-file'),l=f.parentElement,fs=getComputedStyle(f),ls=getComputedStyle(l),fileChain=[];for(let n=l;n;n=n.parentElement){fileChain.push(widthBox(n))}
const file={element:id(f),type:f.type,accept:f.accept,label:id(l),labelClass:l.className,rect:box(f),labelRect:box(l),inputBoxSizing:fs.boxSizing,inputMinWidth:fs.minWidth,labelMinWidth:ls.minWidth,inputMeasure:widthBox(f),chain:fileChain};const titleFaces=[...document.fonts].filter(f=>f.family.replace(/^["']|["']$/g,'')==='Futura Book').map(f=>({family:f.family,status:f.status,style:f.style,weight:f.weight}));const s=box(r);return{file,document:{url:location.href,timeOrigin:performance.timeOrigin},viewport:{inner:innerWidth,innerHeight,client:root.clientWidth,root:root.scrollWidth,body:body.scrollWidth,scrollX,scrollY,documentX:document.scrollingElement.scrollLeft,documentHeight:document.scrollingElement.scrollHeight,rootHeight:root.scrollHeight,bodyHeight:body.scrollHeight,dpr:devicePixelRatio},section:{...s,absoluteY:s.y+scrollY,rootPath:path(r)},tables:[...r.querySelectorAll('.tablewrap')].map(e=>({element:id(e),className:e.className,rect:box(e),clientWidth:e.clientWidth,scrollWidth:e.scrollWidth,left:e.scrollLeft,top:e.scrollTop})),tokens,nodes,fonts:{status:document.fonts.status,titleFaces,titleFaceCheck:document.fonts.check(getComputedStyle(r.querySelector('h1')).fontSize+' "Futura Book"'),heading:getComputedStyle(r.querySelector('h2')).fontFamily,body:getComputedStyle(body).fontFamily,label:getComputedStyle(r.querySelector('button')).fontFamily,panel:getComputedStyle(root).getPropertyValue('--panel').trim(),text:getComputedStyle(root).getPropertyValue('--text').trim(),bodyVar:getComputedStyle(root).getPropertyValue('--font-body').trim(),headingVar:getComputedStyle(root).getPropertyValue('--font-heading').trim(),labelVar:getComputedStyle(root).getPropertyValue('--font-label').trim()},dialogClosed:document.getElementById('doric-consent').open===false}}"""
def sha(b):return hashlib.sha256(b).hexdigest()
def rgb(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m and (m[4]is None or float(m[4])==1),s;return tuple(map(int,m.groups()[:3]))
def lum(c):return sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]))
def contrast(a,b):
 lo,hi=sorted((lum(a),lum(b)));return (hi+.05)/(lo+.05)

from html.parser import HTMLParser
from pathlib import Path
import time
DYNAMIC={'doric-status':'Detached unitless archive; cabinet stays dormant. Exclusive virtual custody.','doric-fixture':'DORIC-DETACHED-ARITHMETIC-001','doric-lease-label':'Exclusive virtual writer','doric-card-name':'DOUBLE','doric-total':'16','doric-circle-count':'2','doric-square-count':'6','doric-diamond-count':'8','doric-circle-share':'12.5%','doric-square-share':'37.5%','doric-diamond-share':'50%','doric-revision':'1','doric-sequence':'1 / 128','doric-source':'Original metric dormant LEDD_1 cabinet and separate detached count-card exhibit.','doric-field':'500 mm fixed preset · 500 mm current horizontal field','doric-feature':'Select a visible original source surface.'}
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
class SourceText(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.text=[];self.controls=[];self.started=False;self.finished=False
 def handle_starttag(self,tag,attrs):
  attr=dict(attrs);active=self.started and not self.finished
  if tag=='main' and attr.get('id')=='doric-custody':assert not self.started;self.started=True;active=True
  if not active:return
  if tag in ['button','input','select'] and not any(t=='dialog'for t,_,_ in self.stack):
   row={'tag':tag.upper(),'id':attr.get('id'),'text':''};self.controls.append(row)
  else:row=None
  if tag not in VOID:self.stack.append((tag,attr.get('id'),row))
 def handle_startendtag(self,tag,attrs):self.handle_starttag(tag,attrs)
 def handle_endtag(self,tag):
  if not self.started or self.finished or tag in VOID:return
  assert self.stack and self.stack[-1][0]==tag,(tag,self.stack);self.stack.pop()
  if tag=='main':assert not self.stack;self.finished=True
 def handle_data(self,data):
  if not self.started or self.finished or not self.stack:return
  for _,_,row in self.stack:
   if row is not None:row['text']+=data
  if not data.strip()or any(t in ['dialog','select','svg','script','style']for t,_,_ in self.stack):return
  tag,id,_=self.stack[-1];self.text.append(' '.join((DYNAMIC.get(id,data)).split()))
def source_roster(data):
 p=SourceText();p.feed(data.decode('utf-8','strict'));assert p.started and p.finished and not p.stack and len(p.text)>60 and len(p.controls)==19
 return {'text':p.text,'controls':[(x['tag'],x['id'],' '.join(x['text'].split()))for x in p.controls]}
def finite(x):return type(x)in(int,float) and math.isfinite(x)
def path_under(path,parent):return type(path)is str and type(parent)is str and (path==parent or path.startswith(parent+'/'))
def numeric_rect(r):
 assert set(r)=={'x','y','w','h'} and all(finite(v)for v in r.values())and r['w']>0 and r['h']>0
 return r
def shift_rect(r,x,y):
 numeric_rect(r);assert finite(x)and finite(y)
 return {'x':r['x']+x,'y':r['y']+y,'w':r['w'],'h':r['h']}
def table_offsets(native):
 root=native['section']['rootPath'];tables=native['tables'];assert type(root)is str and root
 out={}
 for t in tables:
  p=t['element']['path'];assert p!=root and path_under(p,root) and p not in out and type(t['className'])is str and 'tablewrap' in t['className'].split() and t['element']['tag']=='DIV'
  assert all(type(t[k])is int and t[k]>=0 for k in ['clientWidth','scrollWidth'])and finite(t['left'])and finite(t['top'])and 0<=t['left']<=max(0,t['scrollWidth']-t['clientWidth'])and t['top']==0;numeric_rect(t['rect']);out[p]=t['left']
 return out
def actual_coordinates(native,askedY=None,askedTableX=None):
 v=native['viewport'];doc=native['document'];root=native['section']['rootPath'];assert type(doc['url'])is str and doc['url'] and finite(doc['timeOrigin'])and doc['timeOrigin']>=0
 assert all(type(v[k])is int and v[k]>0 for k in ['inner','innerHeight','client','root','body','documentHeight','rootHeight','bodyHeight']) and all(finite(v[k])for k in ['scrollX','scrollY','documentX','dpr']) and v['scrollX']==v['documentX']==0 and v['dpr']==1 and 0<=v['scrollY']<=max(0,v['documentHeight']-v['innerHeight'])
 if askedY is not None:assert type(askedY)is int and askedY>=0 and v['scrollY']==min(askedY,max(0,v['documentHeight']-v['innerHeight']))
 tables=table_offsets(native)
 if askedTableX is not None:
  assert type(askedTableX)is int and askedTableX>=0 and all(t['left']==min(askedTableX,max(0,t['scrollWidth']-t['clientWidth']))for t in native['tables'])
 section=native['section'];assert section['absoluteY']==section['y']+v['scrollY']
 def offset(e):
  p=e['path'];assert path_under(p,root);return sum(x for t,x in tables.items()if path_under(p,t))
 for row in native['tokens']:
  r=row['rect'];absolute=shift_rect(r,v['scrollX'],v['scrollY']);off=offset(row['element']);numeric_rect(row['absolute']);numeric_rect(row['logicalAbsolute']);assert finite(row['tableOffset'])and row['tableOffset']==off and row['absolute']==absolute and row['logicalAbsolute']==shift_rect(absolute,off,0)
  # Each genuinely containing table is an exact actual clipping ancestor, not
  # arbitrary claimed logical shift or somebody else's scrolled table.
  assert all(p in {x['element']['path']for x in row['clip']['rows']}for p in tables if p!=row['element']['path'] and path_under(row['element']['path'],p))
 for node in native['nodes']:
  off=offset(node['element']);rects=node['lineRects'];assert rects;[numeric_rect(t)for t in node['lines']];assert node['lines']==[shift_rect(shift_rect(r,v['scrollX'],v['scrollY']),off,0)for r in rects]
 return v
def document_key(a):
 assert type(a['page'])is str and a['page'] and type(a['document'])is int and a['document']>0 and type(a['url'])is str and finite(a['timeOrigin']) and a['timeOrigin']>=0
 return {k:a[k]for k in ['page','document','url','timeOrigin']}
def viewport_key(v):return {'width':v['inner'],'height':v['innerHeight'],'client':v['client'],'dpr':v['dpr'],'scrollX':v['scrollX'],'scrollY':v['scrollY']}
def segment_coordinates(seg,firstAudit,askedY,askedTableX):
 before=seg['before'];after=seg['after'];a=seg['audit'];doc=document_key(firstAudit);assert document_key(a)==doc
 assert before['document']==after['document']=={'url':doc['url'],'timeOrigin':doc['timeOrigin']}
 v=actual_coordinates(before,askedY,askedTableX);assert actual_coordinates(after,askedY,askedTableX)==v
 shot=seg['image'];assert shot['documentBefore']==shot['documentAfter']==doc and shot['viewport']==shot['afterViewport']==viewport_key(v)
 assert seg['raw']==a['raw'] and seg['writes']==a['writes']
 return v

def actual_roster(native,expected):
 nodes=native['nodes'];tokens=native['tokens'];assert len({t['key']for t in tokens})==len(tokens);assert [' '.join(n['text'].split())for n in nodes]==expected['text'] and len(nodes)==len(expected['text'])
 controls=[t for t in tokens if t['kind']=='control'];assert len(controls)==19 and [(t['element']['tag'],t['element']['id'],' '.join(t['text'].split()))for t in controls]==[tuple(x)for x in expected['controls']];assert all(len(t['probes'])==3 for t in controls);assert next(t for t in controls if t['element']['id']=='doric-card')['selected']=='Double'
 flat={t['key']:t for t in tokens};seen=set();regions=set();nodeIDs=set();controlRegions=set()
 def region(b):
  assert set(b)=={'x','y','w','h'} and all(type(z)in(int,float)and math.isfinite(z)for z in b.values())and b['w']>0 and b['h']>0
  return (math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h']))
 for t in controls:
  k=region(t['logicalAbsolute']);assert k not in controlRegions and t['key']=='control:'+t['element']['path'];controlRegions.add(k)
 for n in nodes:
  identity=(n['element']['path'],n['nodeIndex']);assert identity not in nodeIDs and type(n['nodeIndex'])is int and n['nodeIndex']>=0;nodeIDs.add(identity)
  lines=n['lines'];assert lines;[region(line)for line in lines]
  expected=[(m.group(0),m.start(),m.end())for m in re.finditer(r'\S+',n['text'])];assert [(v['text'],v['start'],v['end'])for v in n['spans']]==expected
  for span in n['spans']:
   assert span['keys'] and all(k not in seen and k in flat for k in span['keys']);seen.update(span['keys']);assert all(flat[k]['text']==span['text'] and flat[k]['nodeIndex']==n['nodeIndex'] and flat[k]['wordStart']==span['start'] and flat[k]['element']==n['element'] and flat[k]['kind']=='text'for k in span['keys'])
   for i,k in enumerate(span['keys']):
    t=flat[k];assert k==n['element']['path']+'#'+str(n['nodeIndex'])+':'+str(span['start'])+':'+str(i)
    a=t['logicalAbsolute'];r=region(a);assert r not in regions;regions.add(r)
    assert any(a['x']>=line['x'] and a['x']+a['w']<=line['x']+line['w'] and a['y']>=line['y'] and a['y']+a['h']<=line['y']+line['h'] for line in lines)
 assert seen=={t['key']for t in tokens if t['kind']=='text'}
 assert all(t['kind'] in ['text','control']for t in tokens);return {t['key']:{k:t[k]for k in ['element','text','kind','nodeIndex','wordStart','logicalAbsolute']}for t in tokens}

def family(x):return tuple(v.strip().strip('"\'')for v in x.split(','))
def fonts(n):
 f=n['fonts'];assert f['status']=='loaded';assert family(f['bodyVar'])==('TeX Gyre Schola','Times New Roman','serif');assert family(f['headingVar'])==('Twentieth Century','Bodoni MT Compressed','Arial','sans-serif');assert family(f['body'])==family(f['bodyVar']) and family(f['heading'])==family(f['headingVar'])
 assert type(f['labelVar'])is str and f['labelVar']==''
 labelFamily=('system-ui','sans-serif');assert family(f['label'])==labelFamily
 assert f['titleFaceCheck'] is True and len(f['titleFaces'])==1;face=f['titleFaces'][0];assert set(face)=={'family','status','style','weight'} and family(face['family'])==('Futura Book',) and face['status']=='loaded' and face['style']=='normal' and face['weight']=='400'
 titlePath=n['section']['rootPath']+'/H1:2';titleRows=[t for t in n['tokens']if t['element']['path']==titlePath];titleNodes=[z for z in n['nodes']if z['element']['path']==titlePath];assert len(titleNodes)==1 and titleNodes[0]['element']=={'path':titlePath,'id':None,'tag':'H1'} and titleNodes[0]['text']=='Doric LED Driver';assert [t['text']for t in titleRows]==['Doric','LED','Driver']
 titlePx={320:'28px',390:'28px',768:'29.184px'}[n['viewport']['inner']]
 for t in n['tokens']:
  assert t['font'] and type(t['fontSize'])is str and re.fullmatch(r'\d+(?:\.\d+)?px',t['fontSize']) and float(t['fontSize'][:-2])>=10
  if t['element']['path']==titlePath:assert t['element']==titleNodes[0]['element'] and t['kind']=='text' and family(t['font'])==('Futura Book','Arial','sans-serif') and t['fontSize']==titlePx
  else:
   assert t['element']['tag']!='H1' and family(t['font']) in [family(f['bodyVar']),family(f['headingVar']),labelFamily,('Arial','sans-serif'),('monospace',)]
   if t['kind']=='control' or t['element']['tag'] in ('BUTTON','INPUT','SELECT'):assert family(t['font'])==labelFamily
 file_proof(n);return f
def measured_width(c):
 r=numeric_rect(c['rect']);assert c['direction']=='ltr' and c['transform']=='none';left,right=c['borderLeft'],c['borderRight'];assert all(finite(z)and z>=0 for z in (left,right)) and left+right<r['w']
 assert all(type(c[k])is int and c[k]>=0 for k in ('clientLeft','clientTop','clientWidth','clientHeight','offsetWidth','scrollWidth')) and c['clientWidth']>0 and c['clientHeight']>0
 # CSSOM integer width rounding is applied to the actual untransformed
 # fractional border/padding boxes. No pixel tolerance or self-equal widths.
 whole=math.floor(r['w']+.5);padding=math.floor(r['w']-left-right+.5)
 assert c['offsetWidth']==whole and c['clientWidth']==padding and c['clientLeft']==math.floor(left+.5)
 return r['x']+left,r['x']+r['w']-right
def contained_x(r,span):assert span[0]<=r['x'] and r['x']+r['w']<=span[1]
def file_proof(n):
 v=n['viewport'];assert v['root']==v['client'] and v['body']<=v['client'] and v['scrollX']==v['documentX']==0
 f=n['file'];path=n['section']['rootPath']+'/SECTION:5/DIV:2/DIV:1/LABEL:2/INPUT:0';label=path.rsplit('/',1)[0];assert f['element']=={'path':path,'tag':'INPUT','id':'doric-file'} and f['label']=={'path':label,'tag':'LABEL','id':None} and f['type']=='file' and f['accept']=='.utf16le,application/octet-stream' and f['labelClass']=='doric-file'
 assert f['inputBoxSizing']=='border-box' and f['inputMinWidth']==f['labelMinWidth']=='0px';rect=f['rect'];lr=f['labelRect'];numeric_rect(rect);numeric_rect(lr);assert rect['x']==lr['x'] and rect['w']==lr['w'] and rect['w']>0 and rect['y']>=lr['y'] and rect['y']+rect['h']<=lr['y']+lr['h'] and 0<=rect['x'] and rect['x']+rect['w']<=v['client']
 parts=label.split('/');chain=f['chain'];assert [c['element']['path']for c in chain]==['/'.join(parts[:i])for i in range(len(parts),0,-1)]
 assert chain[0]['element']==f['label'] and chain[0]['rect']==lr
 rootPath=n['section']['rootPath'];station=[c for c in chain if c['element']['path']==rootPath];assert len(station)==1 and station[0]['element']=={'path':rootPath,'tag':'MAIN','id':'doric-custody'} and station[0]['rect']=={k:n['section'][k]for k in ('x','y','w','h')}
 html,body=chain[-1],chain[-2];assert html['element']=={'path':'HTML:-1','id':None,'tag':'HTML'} and body['element']=={'path':'HTML:-1/BODY:1','id':None,'tag':'BODY'}
 assert html['rect']['x']==0 and html['rect']['w']==html['clientWidth']==v['client'] and html['scrollWidth']==v['root'] and body['scrollWidth']==v['body']
 for i,c in enumerate(chain):
  cp=c['element']['path'];assert c['element']=={'path':cp,'tag':cp.rsplit('/',1)[-1].split(':')[0],'id':'doric-custody'if cp==rootPath else None}
  # Ordinary file ancestors cannot hide horizontal overflow; the separate
  # table scrollers are not in this chain and retain their existing proof.
  assert c['overflowX'] not in ('hidden','clip','scroll','auto') and c['overflowY'] not in ('hidden','clip','scroll','auto') and 0<c['scrollWidth']<=c['clientWidth']
  span=measured_width(c);contained_x(rect,span);contained_x(lr,span)
  if i:contained_x(chain[i-1]['rect'],span)
 inputMeasure=f['inputMeasure'];assert inputMeasure['element']==f['element'] and inputMeasure['rect']==rect;measured_width(inputMeasure)
 rows=[t for t in n['tokens']if t['element']==f['element']];assert len(rows)==1;row=rows[0];assert row['kind']=='control' and row['rect']==rect and row['horizontal']is True and row['tableOffset']==0 and row['clip']=={'lo':0,'hi':v['client'],'top':0,'bottom':v['innerHeight'],'rows':[],'includesOwn':False}
 assert [z['element']for z in row['opacityChain']]==[f['element'],*[c['element']for c in chain]]
 client={k:inputMeasure['client'+k.title()]for k in ('left','top','width','height')};assert row['client']==client
 # Join the actual input native clip row to the same measured client/rect;
 # native internal file-button clipping is distinct from page overflow.
 modes=('hidden','clip','scroll','auto');xclip=inputMeasure['overflowX'] in modes;yclip=inputMeasure['overflowY'] in modes
 clips=[];lo,hi,top,bottom=0,v['client'],0,v['innerHeight']
 if xclip or yclip:
  cr={'x':rect['x']+client['left'],'y':rect['y']+client['top'],'w':client['width'],'h':client['height']}
  clips=[{'element':f['element'],'overflowX':inputMeasure['overflowX'],'overflowY':inputMeasure['overflowY'],'border':rect,'client':client,'rect':cr}]
  if xclip:lo=max(lo,cr['x']);hi=min(hi,cr['x']+cr['w'])
  if yclip:top=max(top,cr['y']);bottom=min(bottom,cr['y']+cr['h'])
 assert row['ownClip']=={'lo':lo,'hi':hi,'top':top,'bottom':bottom,'rows':clips,'includesOwn':True};return row['key']

def glyph(row,crop):
 pixels=list(crop.convert('RGB').getdata());assert pixels;c=rgb(row['color']);bg,n=collections.Counter(pixels).most_common(1)[0];op=1
 for a in row['opacityChain']:
  v=float(a['opacity']);assert 0<=v<=1;op*=v
 effective=tuple(round(v*op+b*(1-op))for v,b in zip(c,bg));direction=lum(effective)-lum(bg);support=[];near=[]
 for i,p in enumerate(pixels):
  if direction*(lum(p)-lum(bg))>0 and contrast(p,bg)>=2:
   support.append(i); 
   if max(abs(v-w)for v,w in zip(p,effective))<=30:near.append(i)
 z={'background':list(bg),'foreground':list(c),'effective':list(effective),'opacity':op,'backgroundCount':n,'nearInk':len(near),'contrast2':len(support),'unique':len(set(pixels)),'nearPositions':near,'contrastPositions':support}
 if row['kind']=='control':assert len(row['probes'])==3 and all(p['owned']is True for p in row['probes']) and len(set(pixels))>=3 and max(len(near),len(support))>=2;assert row['ownClip']['includesOwn']is True and row['clip']['includesOwn']is False
 else:assert len(near)>=2 and len(support)>=2 and contrast(effective,bg)>=2,('strict actual native glyph support',row['text'],z)
 return z

def distinct_ink(qualified):
 # Match two distinct genuine qualifying native pixels per text fragment.
 # A button border/label is a separate control proof, not a second textual glyph.
 candidates={}
 for k,z in qualified.items():
  row=z['row']
  if row['kind']!='text':continue
  b=z['box'];w=b[2]-b[0];a=row['logicalAbsolute'];r=row['rect'];sx=a['x']-r['x'];sy=a['y']-r['y'];assert sx==int(sx) and sy==int(sy)
  pixels={(b[0]+i%w+int(sx),b[1]+i//w+int(sy))for i in z['glyph']['nearPositions']}
  assert len(pixels)>=2
  for slot in range(2):candidates[(k,slot)]=sorted(pixels)
 owner={};matched={}
 def assign(slot,seen):
  for pixel in candidates[slot]:
   if pixel in seen:continue
   seen.add(pixel)
   old=owner.get(pixel)
   if old is None or assign(old,seen):owner[pixel]=slot;matched[slot]=pixel;return True
  return False
 for slot in sorted(candidates,key=lambda s:(len(candidates[s]),s)):assert assign(slot,set()),('reused native ink support',slot)
 result={k:[list(matched[(k,i)])for i in range(2)]for k,i in sorted(matched)if i==0}
 # Within one real native viewport no two text ranges may reuse a pixel,
 # even if they lie in differently-scrolled contained tables.
 physical={}
 for k,pair in result.items():
  z=qualified[k];row=z['row'];a=row['logicalAbsolute'];r=row['rect'];sx=int(a['x']-r['x']);sy=int(a['y']-r['y']);seen=physical.setdefault(z['segment'],set());pixels={(x-sx,y-sy)for x,y in pair};assert not seen&pixels;seen.update(pixels)
 return result

def stable(q,p,name):
 seen=[];last=None;count=0;deadline=time.monotonic()+15
 while True:
  a=p.evaluate(READ);at=p.evaluate('performance.now()');assert type(at)in(int,float)and math.isfinite(at)and at>=0 and (not seen or at>=seen[-1]['at']);seen.append({'at':at,'value':a})
  if a==last:count+=1
  else:last=a;count=1
  if count>=5 and at-seen[-count]['at']>=500:break
  assert time.monotonic()<deadline,('native ordinary layout did not settle',name);p.wait_for_timeout(125)
 q.save('narrow/'+name+'-settled.json',seen);return a

def narrow_case(q):
 route=q.dist/'simulations/equipment/11-01/simulator/index.html';sourceBytes=route.read_bytes();expected=source_roster(sourceBytes);q.save('narrow/source-roster.json',{'bytes':len(sourceBytes),'sha256':sha(sourceBytes),'expected':expected})
 for W in [320,390,768]:
  p=q.open(seed='A',size=(W,844));initial=q.ready(p);q.add_peer(p)
  for mode in ['light','dark']:
   if mode=='dark':assert q.theme(p)=='dark'
   from qa_geometry import frame,center,pixel_receipt,camera_equal
   modelName=f'{W}-{mode}-matched-model';center(p,'#doric-model');a,g,r=frame(q,p,modelName+'-pre','direct','whole',True,grid=True);image=q.shot(p,modelName,'#doric-model');c,h,z=frame(q,p,modelName+'-post','direct','whole',True,grid=True);assert camera_equal(r['replay'],z['replay']) and r['replay']['support']==z['replay']['support'] and a['raw']==c['raw']==initial['raw']and a['writes']==c['writes']==[]and r['replay']['lease']==z['replay']['lease'];assert a['dom']['theme']==c['dom']['theme']==mode;q.group('narrow-fixed-source-'+str(W)+'-'+mode,before=a,after=c,pre=r,post=z,image=image,pixels=pixel_receipt(q,image,r['replay']['support'],mode))
   p.evaluate('()=>document.fonts.ready.then(()=>{document.querySelectorAll("#doric-custody .tablewrap").forEach(e=>e.scrollLeft=0);window.scrollTo(0,0)})');name=f'{W}-{mode}';first=stable(q,p,name+'-initial');firstAudit=q.audit(p);actual_coordinates(first,0,0);assert first['document']=={'url':firstAudit['url'],'timeOrigin':firstAudit['timeOrigin']};roster=actual_roster(first,expected);fonts(first);v=first['viewport'];assert first['dialogClosed'] and v['root']==v['client'] and v['body']<=v['client'] and v['scrollX']==v['documentX']==0 and v['dpr']==1
   sec=first['section'];start=max(0,math.floor(sec['absoluteY']-90));end=max(start,math.ceil(sec['absoluteY']+sec['h']-v['innerHeight']+40));vertical=list(range(start,end+1,480))
   if vertical[-1]!=end:vertical.append(end)
   qualified={};fail=[];segments=[];raw=initial['raw'];plan=[]
   for y in vertical:
    p.evaluate('y=>{document.querySelectorAll("#doric-custody .tablewrap").forEach(e=>e.scrollLeft=0);window.scrollTo(0,y)}',y);base=stable(q,p,f'{name}-vertical-{y}');actual_coordinates(base,y,0);assert base['document']==first['document'];visible=[x for x in base['tables']if x['rect']['y']<844 and x['rect']['y']+x['rect']['h']>0];maxX=max([max(0,x['scrollWidth']-x['clientWidth'])for x in visible]+[0]);step=max(1,min([x['clientWidth']-16 for x in visible]+[W-16]));horizontal=list(range(0,maxX+1,step))
    if horizontal[-1]!=maxX:horizontal.append(maxX)
    for x in horizontal:
     i=len(plan);plan.append({'y':y,'tableX':x,'visibleTables':[t['element']['path']for t in visible]})
     p.evaluate('x=>{document.querySelectorAll("#doric-custody .tablewrap").forEach(e=>{e.scrollLeft=x})}',x);segment=f'{name}-{i:02d}';before=stable(q,p,segment);shot=q.shot(p,'ordinary-'+segment);after=p.evaluate(READ);a=q.audit(p);im=Image.open(q.out/shot['path']).convert('RGB');assert im.size==(W,844)
     if before!=after:fail.append({'kind':'layout-changed','segment':i})
     if actual_roster(before,expected)!=roster:fail.append({'kind':'roster-changed','segment':i})
     fonts(before);fonts(after);assert all(t['left']==min(x,max(0,t['scrollWidth']-t['clientWidth']))and t['top']==0 for t in before['tables'])
     if before['viewport']['root']!=before['viewport']['client']or before['viewport']['body']>before['viewport']['client']or before['viewport']['scrollX']!=0:fail.append({'kind':'overflow','segment':i})
     for ti,row in enumerate(before['tokens']):
      if not row['horizontal']:
       if not any(c['element']['path'] in {t['element']['path']for t in before['tables']} for c in row['clip']['rows']):fail.append({'kind':'non-table-horizontal-clip','segment':i,'key':row['key']})
       continue
      if not row['visible']or not row['owned']or row['key']in qualified:continue
      r=row['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']))
      if not(0<=box[0]<box[2]<=W and 0<=box[1]<box[3]<=844):continue
      crop=im.crop(box);f=q.out/'narrow'/(segment+'-'+str(ti)+'.png');crop.save(f)
      try:g=glyph(row,crop)
      except AssertionError as e:fail.append({'kind':'glyph','segment':i,'key':row['key'],'crop':str(f.relative_to(q.out)),'reason':str(e)});continue
      qualified[row['key']]={'segment':i,'box':list(box),'crop':str(f.relative_to(q.out)),'sha256':sha(f.read_bytes()),'size':list(crop.size),'glyph':g,'row':row}
     rec={'askedY':y,'askedTableX':x,'before':before,'after':after,'image':shot,'raw':a['raw'],'writes':a['writes'],'audit':{k:a[k]for k in ['page','document','url','timeOrigin','raw','writes']}};segments.append(rec);q.save('narrow/'+segment+'-receipt.json',rec);segment_coordinates(rec,firstAudit,y,x);assert a['raw']==raw and not a['writes'] and a['dom']['authority']=='true'
   fileKey=file_proof(first)
   if fileKey not in qualified or qualified[fileKey]['row']['owned'] is not True:fail.append({'kind':'native-file-coverage-missing','key':fileKey})
   missing=sorted(set(roster)-set(qualified));fail.extend({'kind':'coverage-missing','key':k}for k in missing);lease=q.lease(p);assert lease['distinct']is True and lease['acquired']is False
   ink=distinct_ink(qualified);proof={'distinctInk':ink,'width':W,'mode':mode,'vertical':vertical,'plan':plan,'first':first,'roster':roster,'firstAudit':firstAudit,'segments':segments,'qualified':qualified,'failures':fail,'lease':lease};q.save('narrow/'+name+'-coverage.json',proof)
   if fail:q.visual_failures.extend({'width':W,'mode':mode,**x}for x in fail)
   q.group('ordinary-'+name,width=W,mode=mode,coverage='narrow/'+name+'-coverage.json',qualified=len(qualified),failureCount=len(fail),raw=raw)
  q.record(f'narrow-{W}-unchanged',raw);q.close(p)
 assert not q.visual_failures,q.visual_failures
