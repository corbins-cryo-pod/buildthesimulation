"""Ordinary native viewport, complete DOM Range and real pixel evidence."""
import collections,hashlib,json,math,re
from PIL import Image
READ=r"""()=>{const r=document.getElementById('am-custody'),root=document.documentElement,body=document.body;
const path=e=>{let a=[];for(let n=e;n;n=n.parentElement)a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n));return a.reverse().join('/')},rect=b=>({x:b.x,y:b.y,w:b.width,h:b.height}),box=e=>rect(e.getBoundingClientRect()),id=e=>({path:path(e),id:e.id||null,tag:e.tagName});
const clip=(e,own)=>{let lo=0,hi=root.clientWidth,top=0,bottom=innerHeight,rows=[];for(let n=own?e:e.parentElement;n&&n!==root;n=n.parentElement){const c=getComputedStyle(n),b=box(n),x=['hidden','clip','scroll','auto'].includes(c.overflowX),y=['hidden','clip','scroll','auto'].includes(c.overflowY),client={left:n.clientLeft,top:n.clientTop,width:n.clientWidth,height:n.clientHeight},z={x:b.x+client.left,y:b.y+client.top,w:client.width,h:client.height};if(x||y){rows.push({element:id(n),overflowX:c.overflowX,overflowY:c.overflowY,border:b,client,rect:z});if(x){lo=Math.max(lo,z.x);hi=Math.min(hi,z.x+z.w)}if(y){top=Math.max(top,z.y);bottom=Math.min(bottom,z.y+z.h)}}}return{lo,hi,top,bottom,rows,includesOwn:own}};
const tokens=[],nodes=[],put=(e,b,text,kind,k,i,st)=>{b=rect(b);if(b.w<=0||b.h<=0)return;const c=clip(e,kind==='text'),x=b.x+b.w/2,y=b.y+b.h/2,h=b.x>=c.lo&&b.x+b.w<=c.hi,v=b.y>=Math.max(64,c.top)&&b.y+b.h<=Math.min(innerHeight-16,c.bottom),hit=h&&v?document.elementFromPoint(x,y):null,owned=!!hit&&(hit===e||e.contains(hit)),style=getComputedStyle(e),probes=kind==='control'?[.2,.5,.8].map(f=>{const X=b.x+b.w*f,z=h&&v?document.elementFromPoint(X,y):null;return{fraction:f,x:X,y,owner:z?id(z):null,owned:z===e||!!z&&e.contains(z)}}):[];
tokens.push({key:k,element:id(e),text,kind,nodeIndex:i,wordStart:st,rect:b,absolute:{x:b.x+scrollX,y:b.y+scrollY,w:b.w,h:b.h},clip:c,horizontal:h,visible:v,owner:hit?id(hit):null,owned,probes,disabled:e.matches(':disabled'),color:style.color,font:style.fontFamily,fontSize:style.fontSize,opacity:style.opacity,opacityChain:(()=>{let a=[];for(let n=e;n;n=n.parentElement)a.push({element:id(n),opacity:getComputedStyle(n).opacity});return a})(),ownClip:kind==='control'?clip(e,true):null,client:{left:e.clientLeft,top:e.clientTop,width:e.clientWidth,height:e.clientHeight},value:kind==='control'&&'value'in e?e.value:null,selected:kind==='control'&&e.tagName==='SELECT'?e.selectedOptions[0]?.textContent:null})};
const walk=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);for(let n;n=walk.nextNode();){const e=n.parentElement;if(!n.data.trim()||!e||e.closest('dialog:not([open]),[hidden],svg,select')||getComputedStyle(e).visibility!=='visible')continue;const ni=Array.prototype.indexOf.call(e.childNodes,n),spans=[],whole=document.createRange();whole.selectNodeContents(n);const lines=[...whole.getClientRects()].map(b=>({x:b.x+scrollX,y:b.y+scrollY,w:b.width,h:b.height}));for(const x of n.data.matchAll(/\S+/g)){const a=document.createRange();a.setStart(n,x.index);a.setEnd(n,x.index+x[0].length);let i=0;const keys=[];for(const b of a.getClientRects()){const k=path(e)+'#'+ni+':'+x.index+':'+i++;keys.push(k);put(e,b,x[0],'text',k,ni,x.index)}spans.push({text:x[0],start:x.index,end:x.index+x[0].length,keys})}nodes.push({element:id(e),nodeIndex:ni,text:n.data,spans,lines})}
for(const e of r.querySelectorAll('button,input,select'))if(!e.closest('dialog:not([open]),[hidden]'))put(e,e.getBoundingClientRect(),e.textContent??'','control','control:'+path(e),null,null);
const s=box(r);return{viewport:{inner:innerWidth,innerHeight,client:root.clientWidth,root:root.scrollWidth,body:body.scrollWidth,scrollX,scrollY,documentX:document.scrollingElement.scrollLeft,documentHeight:document.scrollingElement.scrollHeight,rootHeight:root.scrollHeight,bodyHeight:body.scrollHeight,dpr:devicePixelRatio},section:{...s,absoluteY:s.y+scrollY,rootPath:path(r)},tokens,nodes,fonts:{status:document.fonts.status,heading:getComputedStyle(r.querySelector('h2')).fontFamily,body:getComputedStyle(body).fontFamily,label:getComputedStyle(r.querySelector('button')).fontFamily,panel:getComputedStyle(root).getPropertyValue('--panel').trim(),text:getComputedStyle(root).getPropertyValue('--text').trim(),bodyVar:getComputedStyle(root).getPropertyValue('--font-body').trim(),headingVar:getComputedStyle(root).getPropertyValue('--font-heading').trim(),labelVar:getComputedStyle(root).getPropertyValue('--font-label').trim()},dialogClosed:document.getElementById('am-consent').open===false}}"""
def sha(b):return hashlib.sha256(b).hexdigest()
def rgb(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m and (m[4]is None or float(m[4])==1),s;return tuple(map(int,m.groups()[:3]))
def lum(c):return sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]))
def contrast(a,b):
 lo,hi=sorted((lum(a),lum(b)));return (hi+.05)/(lo+.05)

from html.parser import HTMLParser
from pathlib import Path
import time
DYNAMIC={'am-status':'Fictional dry board; cabinet remains static. Exclusive virtual custody.','am-fixture':'INERT-SORT-BOARD-01','am-lease-label':'Exclusive virtual writer','am-round':'R-TEAL','am-square':'Empty','am-revision':'2','am-sequence':'1 / 128','am-source':'Original metric cabinet and separate fictional board.','am-field':'780 mm preset vertical field at zoom 1','am-feature':'Select a visible original source surface.'}
VOID={'area','base','br','col','embed','hr','img','input','link','meta','param','source','track','wbr'}
class SourceText(HTMLParser):
 def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.text=[];self.nodes=[]
 def handle_starttag(self,tag,attrs):
  if tag not in VOID:self.stack.append((tag,dict(attrs).get('id')))
 def handle_startendtag(self,tag,attrs):pass
 def handle_endtag(self,tag):
  assert self.stack and self.stack[-1][0]==tag,(tag,self.stack);self.stack.pop()
 def handle_data(self,data):
  if not data.strip()or any(t in ['dialog','select','svg']for t,_ in self.stack):return
  tag,id=self.stack[-1];value=' '.join((DYNAMIC.get(id,data)).split());self.text.append(value);self.nodes.append((tag.upper(),id,value))
def source_nodes():
 path=Path(__file__).resolve().parents[3]/'src/pages/simulations/equipment/10-15/simulator.astro';raw=path.read_text();p=SourceText();p.feed(raw[raw.index('<article '):raw.index('</article>')+len('</article>')]);assert not p.stack and len(p.text)>30;return p.nodes
def source_roster():return [v for _,_,v in source_nodes()]

def source_controls():
 return [('BUTTON',None,'Original cabinet + board'),('BUTTON',None,'Historical cabinet'),('BUTTON',None,'Whole source'),('BUTTON',None,'Front'),('BUTTON',None,'Rear'),('BUTTON',None,'Side'),('BUTTON',None,'Left face detail'),('BUTTON',None,'Right face detail'),('BUTTON',None,'Dry board macro'),('SELECT','am-token','R-TEAL / circleS-AMBER / square'),('SELECT','am-slot','CircleSquare'),('BUTTON','am-place','Match dry label'),('BUTTON','am-remove','Return marker'),('BUTTON','am-reset','Restore empty board'),('BUTTON','am-report','Original board JSON'),('BUTTON','am-download','Exact journal / forensic bytes'),('BUTTON','am-seal','Seal journal'),('INPUT','am-file',''),('BUTTON','am-repair','Repair readable corrupt journal')]
def actual_roster(native):
 nodes=native['nodes'];tokens=native['tokens'];root=native['section']['rootPath'];assert type(root)is str and re.search(r'/ARTICLE:\d+$',root) and [(n['element']['tag'],n['element']['id'],' '.join(n['text'].split()))for n in nodes]==source_nodes();assert all(t['element']['path'].startswith(root+'/')and t['element']['path'].split('/')[-1].split(':')[0]==t['element']['tag']for t in tokens);assert len({t['key']for t in tokens})==len(tokens);assert len(nodes)==69 and [' '.join(n['text'].split())for n in nodes]==source_roster() and sum(len(n['spans'])for n in nodes)==485
 controls=[t for t in tokens if t['kind']=='control'];assert len(controls)==19 and [(t['element']['tag'],t['element']['id'],' '.join(t['text'].split()))for t in controls]==source_controls();assert all(len(t['probes'])==3 for t in controls);assert next(t for t in controls if t['element']['id']=='am-token')['selected']=='R-TEAL / circle' and next(t for t in controls if t['element']['id']=='am-slot')['selected']=='Circle'
 flat={t['key']:t for t in tokens};seen=set();regions=set();nodeIDs=set();controlRegions=set()
 def region(b):
  assert set(b)=={'x','y','w','h'} and all(type(z)in(int,float)and math.isfinite(z)for z in b.values())and b['w']>0 and b['h']>0
  return (math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h']))
 for t in controls:
  k=region(t['absolute']);assert k not in controlRegions and t['key']=='control:'+t['element']['path'];controlRegions.add(k)
 for n in nodes:
  identity=(n['element']['path'],n['nodeIndex']);assert identity not in nodeIDs and type(n['nodeIndex'])is int and n['nodeIndex']>=0;nodeIDs.add(identity)
  lines=n['lines'];assert lines;[region(line)for line in lines];previousLine=-1;previousCenter=None
  expected=[(m.group(0),m.start(),m.end())for m in re.finditer(r'\S+',n['text'])];assert [(v['text'],v['start'],v['end'])for v in n['spans']]==expected
  for span in n['spans']:
   assert span['keys'] and all(k not in seen and k in flat for k in span['keys']);seen.update(span['keys']);assert all(flat[k]['text']==span['text'] and flat[k]['nodeIndex']==n['nodeIndex'] and flat[k]['wordStart']==span['start'] and flat[k]['element']==n['element'] and flat[k]['kind']=='text'for k in span['keys'])
   for i,k in enumerate(span['keys']):
    t=flat[k];assert k==n['element']['path']+'#'+str(n['nodeIndex'])+':'+str(span['start'])+':'+str(i)
    a=t['absolute'];r=region(a);assert r not in regions;regions.add(r)
    containing=[j for j,line in enumerate(lines)if a['x']>=line['x'] and a['x']+a['w']<=line['x']+line['w'] and a['y']>=line['y'] and a['y']+a['h']<=line['y']+line['h']];assert containing;line=containing[0];center=a['x']+a['w']/2;assert line>=previousLine and (line>previousLine or center>previousCenter);previousLine=line;previousCenter=center
 assert seen=={t['key']for t in tokens if t['kind']=='text'}
 assert all(t['kind'] in ['text','control']for t in tokens);return {t['key']:{k:t[k]for k in ['element','text','kind','nodeIndex','wordStart','absolute']}for t in tokens}

def family(x):return tuple(v.strip().strip('"\'')for v in x.split(','))
def fonts(n):
 f=n['fonts'];assert f['status']=='loaded';assert family(f['bodyVar'])==('TeX Gyre Schola','Times New Roman','serif');assert family(f['headingVar'])==('Twentieth Century','Bodoni MT Compressed','Arial','sans-serif');assert family(f['body'])==family(f['bodyVar']) and family(f['heading'])==family(f['headingVar'])
 assert family(f['label'])==family(f['bodyVar']);assert all(t['font'] and type(t['fontSize'])is str and re.fullmatch(r'\d+(?:\.\d+)?px',t['fontSize']) and float(t['fontSize'][:-2])>=10 and family(t['font']) in [family(f['bodyVar']),family(f['headingVar']),('Arial','sans-serif')]for t in n['tokens'])
 return f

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
  b=z['box'];w=b[2]-b[0];a=row['absolute'];r=row['rect'];sx=a['x']-r['x'];sy=a['y']-r['y'];assert sx==int(sx) and sy==int(sy)
  pixels={(b[0]+v['index']%w+int(sx),b[1]+v['index']//w+int(sy))for v in z['inkOwners']if v['owned']is True}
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
 return {k:[list(matched[(k,i)])for i in range(2)]for k,i in sorted(matched)if i==0}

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
 for W in [320,390,768]:
  p=q.open(seed='A',size=(W,844));initial=q.ready(p)
  for mode in ['light','dark']:
   if mode=='dark':assert q.theme(p)=='dark'
   p.evaluate('()=>document.fonts.ready.then(()=>window.scrollTo(0,0))');name=f'{W}-{mode}';first=stable(q,p,name+'-initial');firstAudit=q.audit(p);roster=actual_roster(first);fonts(first);v=first['viewport'];assert first['dialogClosed'] and v['root']==v['client'] and v['body']<=v['client'] and v['scrollX']==v['documentX']==0 and v['dpr']==1
   sec=first['section'];start=max(0,math.floor(sec['absoluteY']-90));end=max(start,math.ceil(sec['absoluteY']+sec['h']-v['innerHeight']+40));plan=list(range(start,end+1,480));
   if plan[-1]!=end:plan.append(end)
   qualified={};fail=[];segments=[];raw=initial['raw']
   for i,y in enumerate(plan):
    p.evaluate('y=>window.scrollTo(0,y)',y);segment=f'{name}-{i:02d}';before=stable(q,p,segment);shot=q.shot(p,'ordinary-'+segment);after=p.evaluate(READ);a=q.audit(p);im=Image.open(q.out/shot['path']).convert('RGB');assert im.size==(W,844)
    if before!=after:fail.append({'kind':'layout-changed','segment':i})
    if actual_roster(before)!=roster:fail.append({'kind':'roster-changed','segment':i})
    fonts(before);fonts(after)
    if before['viewport']['root']!=before['viewport']['client']or before['viewport']['body']>before['viewport']['client']or before['viewport']['scrollX']!=0:fail.append({'kind':'overflow','segment':i})
    for ti,row in enumerate(before['tokens']):
     if not row['horizontal']:fail.append({'kind':'horizontal-clip','segment':i,'key':row['key']});continue
     if not row['visible']or not row['owned']or row['key']in qualified:continue
     r=row['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']))
     if not(0<=box[0]<box[2]<=W and 0<=box[1]<box[3]<=844):continue
     crop=im.crop(box);f=q.out/'narrow'/(segment+'-'+str(ti)+'.png');crop.save(f)
     try:g=glyph(row,crop)
     except AssertionError as e:fail.append({'kind':'glyph','segment':i,'key':row['key'],'crop':str(f.relative_to(q.out)),'reason':str(e)});continue
     qualified[row['key']]={'segment':i,'box':list(box),'crop':str(f.relative_to(q.out)),'sha256':sha(f.read_bytes()),'glyph':g,'row':row}
    # Query genuine DOM hit ownership at every actual qualifying text pixel
    # center while the exact viewport/layout screenshot is still current.
    keys=[k for k,z in qualified.items()if z['segment']==i and z['row']['kind']=='text'];requests=[]
    for k in keys:
     z=qualified[k];X,Y,U,V=z['box'];w=U-X;r=z['row']
     requests.append({'key':k,'owner':r['element']['path'],'points':[{'index':j,'x':X+j%w+.5,'y':Y+j//w+.5}for j in z['glyph']['nearPositions']]})
    owners=p.evaluate("""rows=>{const path=e=>{const a=[];for(let n=e;n;n=n.parentElement)a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n));return a.reverse().join('/')};return rows.map(r=>({key:r.key,points:r.points.map(v=>{const t=document.elementFromPoint(v.x,v.y),owner=t?path(t):null;return {...v,owner,owned:owner===r.owner||!!owner&&owner.startsWith(r.owner+'/')}})}))}""",requests)
    assert [r['key']for r in owners]==keys
    for o in owners:qualified[o['key']]['inkOwners']=o['points']
    postInk=p.evaluate(READ)
    if postInk!=after:fail.append({'kind':'layout-changed-during-native-ink','segment':i})
    rec={'askedY':y,'before':before,'after':after,'postInk':postInk,'image':shot,'raw':a['raw'],'writes':a['writes']};segments.append(rec);q.save('narrow/'+segment+'-receipt.json',rec);assert a['raw']==raw and not a['writes'] and a['dom']['authority']=='true'
   missing=sorted(set(roster)-set(qualified));fail.extend({'kind':'coverage-missing','key':k}for k in missing);lease=q.lease(p);assert lease['distinct']is True and lease['acquired']is False
   try:ink=distinct_ink(qualified)
   except AssertionError as e:ink={};fail.append({'kind':'distinct-native-ink','reason':str(e)})
   proof={'distinctInk':ink,'width':W,'mode':mode,'plan':plan,'first':first,'roster':roster,'firstAudit':firstAudit,'segments':segments,'qualified':qualified,'failures':fail,'lease':lease};q.save('narrow/'+name+'-coverage.json',proof)
   if fail:q.visual_failures.extend({'width':W,'mode':mode,**x}for x in fail)
   q.group('ordinary-'+name,width=W,mode=mode,coverage='narrow/'+name+'-coverage.json',qualified=len(qualified),failureCount=len(fail),raw=raw)
  q.record(f'narrow-{W}-unchanged',raw);q.close(p)
 assert not q.visual_failures,q.visual_failures
