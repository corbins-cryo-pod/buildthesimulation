"""Ordinary native viewport, complete DOM Range and real pixel evidence."""
import collections,hashlib,json,math,re
from PIL import Image
READ=r"""()=>{const r=document.getElementById('nc-custody'),root=document.documentElement,body=document.body;
const path=e=>{let a=[];for(let n=e;n;n=n.parentElement)a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n));return a.reverse().join('/')},rect=b=>({x:b.x,y:b.y,w:b.width,h:b.height}),box=e=>rect(e.getBoundingClientRect()),id=e=>({path:path(e),id:e.id||null,tag:e.tagName});
const clip=(e,own)=>{let lo=0,hi=root.clientWidth,top=0,bottom=innerHeight,rows=[];for(let n=own?e:e.parentElement;n&&n!==root;n=n.parentElement){const c=getComputedStyle(n),b=box(n),x=['hidden','clip','scroll','auto'].includes(c.overflowX),y=['hidden','clip','scroll','auto'].includes(c.overflowY),client={left:n.clientLeft,top:n.clientTop,width:n.clientWidth,height:n.clientHeight},z={x:b.x+client.left,y:b.y+client.top,w:client.width,h:client.height};if(x||y){rows.push({element:id(n),overflowX:c.overflowX,overflowY:c.overflowY,border:b,client,rect:z});if(x){lo=Math.max(lo,z.x);hi=Math.min(hi,z.x+z.w)}if(y){top=Math.max(top,z.y);bottom=Math.min(bottom,z.y+z.h)}}}return{lo,hi,top,bottom,rows,includesOwn:own}};
const tokens=[],nodes=[],put=(e,b,text,kind,k,i,st)=>{b=rect(b);if(b.w<=0||b.h<=0)return;const c=clip(e,kind==='text'),x=b.x+b.w/2,y=b.y+b.h/2,h=b.x>=c.lo&&b.x+b.w<=c.hi,v=b.y>=Math.max(64,c.top)&&b.y+b.h<=Math.min(innerHeight-16,c.bottom),hit=h&&v?document.elementFromPoint(x,y):null,owned=!!hit&&(hit===e||e.contains(hit)),style=getComputedStyle(e),probes=kind==='control'?[.2,.5,.8].map(f=>{const X=b.x+b.w*f,z=h&&v?document.elementFromPoint(X,y):null;return{fraction:f,x:X,y,owner:z?id(z):null,owned:z===e||!!z&&e.contains(z)}}):[];
tokens.push({key:k,element:id(e),text,kind,nodeIndex:i,wordStart:st,rect:b,absolute:{x:b.x+scrollX,y:b.y+scrollY,w:b.w,h:b.h},clip:c,horizontal:h,visible:v,owner:hit?id(hit):null,owned,probes,disabled:e.matches(':disabled'),color:style.color,font:style.fontFamily,fontSize:style.fontSize,opacity:style.opacity,ownClip:kind==='control'?clip(e,true):null,client:{left:e.clientLeft,top:e.clientTop,width:e.clientWidth,height:e.clientHeight},value:kind==='control'&&'value'in e?e.value:null,selected:kind==='control'&&e.tagName==='SELECT'?e.selectedOptions[0]?.textContent:null})};
const walk=document.createTreeWalker(r,NodeFilter.SHOW_TEXT);for(let n;n=walk.nextNode();){const e=n.parentElement;if(!n.data.trim()||!e||e.closest('dialog:not([open]),[hidden],svg,select')||getComputedStyle(e).visibility!=='visible')continue;const ni=Array.prototype.indexOf.call(e.childNodes,n),spans=[];for(const x of n.data.matchAll(/\S+/g)){const a=document.createRange();a.setStart(n,x.index);a.setEnd(n,x.index+x[0].length);let i=0;const keys=[];for(const b of a.getClientRects()){const k=path(e)+'#'+ni+':'+x.index+':'+i++;keys.push(k);put(e,b,x[0],'text',k,ni,x.index)}spans.push({text:x[0],start:x.index,end:x.index+x[0].length,keys})}nodes.push({element:id(e),nodeIndex:ni,text:n.data,spans})}
for(const e of r.querySelectorAll('button,input,select'))if(!e.closest('dialog:not([open]),[hidden]'))put(e,e.getBoundingClientRect(),e.textContent??'','control','control:'+path(e),null,null);
const s=box(r);return{viewport:{inner:innerWidth,innerHeight,client:root.clientWidth,root:root.scrollWidth,body:body.scrollWidth,scrollX,scrollY,documentX:document.scrollingElement.scrollLeft,documentHeight:document.scrollingElement.scrollHeight,rootHeight:root.scrollHeight,bodyHeight:body.scrollHeight,dpr:devicePixelRatio},section:{...s,absoluteY:s.y+scrollY,rootPath:path(r)},tokens,nodes,fonts:{status:document.fonts.status,heading:getComputedStyle(r.querySelector('h2')).fontFamily,body:getComputedStyle(body).fontFamily,label:getComputedStyle(r.querySelector('button')).fontFamily,panel:getComputedStyle(root).getPropertyValue('--panel').trim(),text:getComputedStyle(root).getPropertyValue('--text').trim()},legacyClosed:document.getElementById('nc-original').open===false}}"""
def sha(b):return hashlib.sha256(b).hexdigest()
def rgb(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m and (m[4]is None or float(m[4])==1),s;return tuple(map(int,m.groups()[:3]))
def lum(c):return sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]))
def contrast(a,b):
 lo,hi=sorted((lum(a),lum(b)));return (hi+.05)/(lo+.05)
PERIOD_PATH='HTML:-1/BODY:1/MAIN:0/SECTION:5/P:4'
PERIOD_KEY=PERIOD_PATH+'#8:0:0'
def period_identity(row,native,box):
 # This exact literal is the terminal text after the final pinned source link;
 # no other punctuation or ordinary text gets this glyph rule.
 assert row['key']==PERIOD_KEY and row['text']=='.' and row['kind']=='text' and type(row['nodeIndex'])is type(row['wordStart'])is int and row['nodeIndex']==8 and row['wordStart']==0 and row['element']=={'path':PERIOD_PATH,'id':None,'tag':'P'} and row['owner']==row['element']
 assert row['horizontal']is row['visible']is row['owned']is True and row['disabled']is False and row['font']=='Arial, sans-serif' and row['fontSize']=='14.08px' and row['opacity']=='1' and row['rect']['w']==3.5625 and row['rect']['h']==16
 assert native['tokens'].count(row)==1 and native['viewport']['dpr']==1 and native['section']['rootPath']==PERIOD_PATH.rsplit('/',1)[0]
 p=__import__('pathlib').Path(__file__).resolve().parents[3]/'src/pages/simulations/equipment/10-13/simulator.astro';raw=p.read_bytes();assert sha(raw)=='940ffe9e9161077da48655a72c3d2602e1f8a9cf56e5d16e9b20387a42068f8f' and b'<a href="/models/neuropixels-engineering/README.md">Original package provenance</a>.</p>' in raw
 nodes=native['nodes'];target={'element':row['element'],'nodeIndex':8,'text':'.','spans':[{'text':'.','start':0,'end':1,'keys':[PERIOD_KEY]}]};assert nodes.count(target)==1;ni=nodes.index(target);assert ni>0 and ni==len(nodes)-1
 prior=nodes[ni-1];assert prior['element']=={'path':PERIOD_PATH+'/A:3','id':None,'tag':'A'} and prior['nodeIndex']==0 and prior['text']=='Original package provenance'
 r=row['rect'];assert list(box)==[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])]
 links=[t for t in native['tokens']if t['element']==prior['element']]
 assert [(t['text'],t['nodeIndex'],t['wordStart'],t['kind'],t['key'])for t in links]==[(w,0,o,'text',PERIOD_PATH+'/A:3#0:'+str(o)+':0')for w,o in [('Original',0),('package',9),('provenance',17)]]
 return [t['rect']for t in links]
def exact_period(row,crop,native,box,x,c,bg):
 links=period_identity(row,native,box);r=row['rect'];direction=lum(c)-lum(bg);points=[]
 assert crop.width in (4,5) and crop.height==17 and contrast(c,bg)>=3
 for i,p in enumerate(x):
  ix,iy=i%crop.width,i//crop.width;X,Y=box[0]+ix+.5,box[1]+iy+.5
  if not (r['x']<=X<r['x']+r['w'] and r['y']<=Y<r['y']+r['h']):continue
  if any(t['x']<=X<t['x']+t['w'] and t['y']<=Y<t['y']+t['h']for t in links):continue
  C=contrast(p,bg)
  if direction*(lum(p)-lum(bg))>0 and C>=2:points.append({'pixel':[ix,iy],'point':[X,Y],'contrast':C})
 assert len(points)>=4;xs=[p['pixel'][0]for p in points];ys=[p['pixel'][1]for p in points];bb=[min(xs),min(ys),max(xs),max(ys)]
 assert bb[2]-bb[0]+1 in (2,3) and bb[3]-bb[1]+1==2 and len(points)==(bb[2]-bb[0]+1)*2
 assert all(r['y']+r['h']*.625<=p['point'][1]<r['y']+r['h']*.875 for p in points) and max(p['contrast']for p in points)>=8
 return {'kind':'exact terminal original footer period','bounds':bb,'interiorSupport':points,'strongest':max(p['contrast']for p in points)}
def glyph(row,crop,native=None,box=None):
 x=list(crop.convert('RGB').getdata());c=rgb(row['color']);bg,n=collections.Counter(x).most_common(1)[0];direction=lum(c)-lum(bg)
 support=[(i%crop.width,i//crop.width)for i,p in enumerate(x)if direction*(lum(p)-lum(bg))>0 and contrast(p,bg)>=2]
 near=sum(max(abs(v-z)for v,z in zip(p,c))<=30 and direction*(lum(p)-lum(bg))>0 and contrast(p,bg)>=2 for p in x)
 z={'background':bg,'foreground':c,'backgroundCount':n,'nearInk':near,'contrast2':len(support),'unique':len(set(x))}
 if row['kind']=='control':
  # Native control visual is separately tied to real owned border and three
  # actual interior probes; do not claim browser-native option text OCR.
  assert all(p['owned']for p in row['probes']) and len(set(x))>=3 and max(near,len(support))>=2
 elif row.get('key')==PERIOD_KEY:z['terminalPeriod']=exact_period(row,crop,native,box,x,c,bg)
 elif row['text'] in ('·','/'):
  # Isolated printed punctuation is not a full-width letter: retain exact
  # DOM identity, native color direction, actual shape/support/contrast.
  assert row['nodeIndex'] is not None and row['wordStart'] is not None and 2<=crop.width<=12 and 8<=crop.height<=28
  assert support and len(set(x))>=2
  a,b=[p[0]for p in support],[p[1]for p in support];w,h=max(a)-min(a)+1,max(b)-min(b)+1
  assert contrast(c,bg)>=3 and (1<=w<=5 and 1<=h<=5 if row['text']=='·'else 1<=w<=7 and h>=4)
  z.update(bounds=[min(a),min(b),max(a),max(b)])
 else:assert row['rect']['h']>=8 and near>=2 and len(support)>=2 and len(set(x))>=2
 return z
def stable(q,p,name):
 # Passive pre-capture settle with exact suffix, followed by one native screenshot
 # and strict whole before/after geometry equality. No post-capture recapture.
 seen=[];last=None;count=0;deadline=__import__('time').monotonic()+15
 while True:
  a=p.evaluate(READ);at=p.evaluate('performance.now()');seen.append({'at':at,'value':a})
  if a==last:count+=1
  else:last=a;count=1
  if count>=5 and at-seen[-count]['at']>=500:break
  assert __import__('time').monotonic()<deadline,('layout did not settle',name);p.wait_for_timeout(125)
 q.save('narrow/'+name+'-settled.json',seen);return a
def exact_chart_source_labels(chart):
 assert chart['title']=='Original fixed synthetic depth-gradient and common-tone trace'
 assert chart['description']=='Synthetic voltage in microvolts versus time in seconds. Not biological or measured data.'

def narrow_case(q):
 for W in [320,390,768]:
  p=q.open(seed='defaultReplay',size=(W,844));initial=q.ready(p)
  for mode in ['light','dark']:
   if mode=='dark':assert q.theme(p)=='dark'
   p.evaluate('()=>document.fonts.ready.then(()=>window.scrollTo(0,0))')
   first=stable(q,p,f'{W}-{mode}-initial');firstAudit=q.audit(p);assert len(first['nodes'])>20 and len(first['tokens'])>100;v=first['viewport'];assert first['legacyClosed'] and first['fonts']['status']=='loaded' and v['root']==v['client'] and v['body']<=v['client'] and v['scrollX']==v['documentX']==0 and v['dpr']==1
   sec=first['section'];start=max(0,math.floor(sec['absoluteY']-90));end=max(start,math.ceil(sec['absoluteY']+sec['h']-v['innerHeight']+40));plan=list(range(start,end+1,480))
   if plan[-1]!=end:plan.append(end)
   plan=list(dict.fromkeys(plan));roster={x['key']:{k:x[k]for k in ['element','text','kind','nodeIndex','wordStart','absolute']}for x in first['tokens']};assert len(roster)==len(first['tokens'])
   qualified={};fail=[];records=[];raw=initial['raw']
   for i,y in enumerate(plan):
    p.evaluate('y=>window.scrollTo(0,y)',y);name=f'{W}-{mode}-{i:02d}';before=stable(q,p,name);shot=q.shot(p,'ordinary-'+name);after=p.evaluate(READ);a=q.audit(p)
    im=Image.open(q.out/shot['path']).convert('RGB');assert im.size==(W,844)
    rr={x['key']:{k:x[k]for k in ['element','text','kind','nodeIndex','wordStart','absolute']}for x in before['tokens']}
    if before!=after:fail.append({'kind':'layout-changed','segment':i})
    if roster!=rr:fail.append({'kind':'roster-changed','segment':i})
    if before['viewport']['root']!=before['viewport']['client']or before['viewport']['body']>before['viewport']['client']or before['viewport']['scrollX']!=0:fail.append({'kind':'overflow','segment':i})
    for ti,row in enumerate(before['tokens']):
     if not row['horizontal']:fail.append({'kind':'horizontal-clip','segment':i,'key':row['key']});continue
     if not row['visible']or not row['owned'] or row['key'] in qualified:continue
     r=row['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']))
     if not (0<=box[0]<box[2]<=W and 0<=box[1]<box[3]<=844):continue
     crop=im.crop(box);f=q.out/'narrow'/(name+'-'+str(ti)+'.png');crop.save(f)
     try:
      g=glyph(row,crop,before,box);periodOwners=None
      if 'terminalPeriod'in g:
       pts=[v['point']for v in g['terminalPeriod']['interiorSupport']]
       periodOwners=p.evaluate('''pts=>{const path=e=>{let a=[];for(let n=e;n;n=n.parentElement)a.push(n.tagName+':'+Array.prototype.indexOf.call(n.parentElement?.children??[],n));return a.reverse().join('/')};const p=document.querySelector('#nc-custody p.nc-footer');return pts.map(([x,y])=>{const h=document.elementFromPoint(x,y);return {point:[x,y],path:h?path(h):null,owned:h===p,tag:h?.tagName??null}})}''',pts)
       assert len(periodOwners)==len(pts) and all(o=={'point':xy,'path':PERIOD_PATH,'owned':True,'tag':'P'}and o['owned']is True for o,xy in zip(periodOwners,pts))
     except AssertionError as e:fail.append({'kind':'glyph','segment':i,'key':row['key'],'crop':str(f.relative_to(q.out)),'reason':str(e)});continue
     qualified[row['key']]={'segment':i,'box':list(box),'crop':str(f.relative_to(q.out)),'sha256':sha(f.read_bytes()),'glyph':g,'row':row}
     if periodOwners is not None:qualified[row['key']]['periodOwners']=periodOwners
    rec={'askedY':y,'before':before,'after':after,'image':shot,'raw':a['raw'],'writes':a['writes']};records.append(rec);q.save('narrow/'+name+'-receipt.json',rec)
    assert a['raw']==raw and not a['writes'] and a['dom']['authority']=='true'
   missing=sorted(set(roster)-set(qualified));fail.extend({'kind':'coverage-missing','key':x}for x in missing)
   p.locator('#nc-chart').scroll_into_view_if_needed();chartJS='''()=>{const s=document.getElementById('nc-chart'),b=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,w:r.width,h:r.height}};return{rect:b(s),viewBox:s.getAttribute('viewBox'),labels:[...s.querySelectorAll('text')].map((e,index)=>({index,tag:e.tagName,text:e.textContent,kind:'text',rect:b(e),color:getComputedStyle(e).fill,font:getComputedStyle(e).fontFamily,fontSize:getComputedStyle(e).fontSize,fontWeight:getComputedStyle(e).fontWeight})),path:s.querySelector('.nc-trace').getAttribute('d'),title:s.querySelector('title').textContent,description:s.querySelector('desc').textContent}}'''
   chart=p.evaluate(chartJS);shot=q.shot(p,f'ordinary-chart-{W}-{mode}');chartAfter=p.evaluate(chartJS);im=Image.open(q.out/shot['path']).convert('RGB');assert chart==chartAfter and len(chart['labels'])==8;exact_chart_source_labels(chart);exact_chart_source_labels(chartAfter)
   chartRows=[]
   for i,row in enumerate(chart['labels']):
    r=row['rect'];box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']));assert 0<=box[0]<box[2]<=W and 64<=box[1]<box[3]<=844
    crop=im.crop(box);f=q.out/'narrow'/f'chart-{W}-{mode}-{i}.png';crop.save(f);proof=glyph(row,crop)
    rgb0=rgb(row['color']);dark=lum(rgb0)-lum(tuple(proof['background']));pts=[(j%crop.width+box[0],j//crop.width+box[1])for j,v in enumerate(crop.getdata())if dark*(lum(v)-lum(tuple(proof['background'])))>0 and contrast(v,tuple(proof['background']))>=2]
    owners=p.evaluate('''([i,pts])=>pts.slice(0,32).map(([x,y])=>{const hit=document.elementFromPoint(x+.5,y+.5),root=document.getElementById('nc-chart'),label=root.querySelectorAll('text')[i];return {x,y,owned:hit===label||label.contains(hit),rootOwned:hit===root||root.contains(hit),tag:hit?.tagName??null,labelIndex:[...root.querySelectorAll('text')].indexOf(hit)}})''',[i,pts])
    assert pts and any(x['owned'] for x in owners);chartRows.append({'row':row,'box':list(box),'crop':str(f.relative_to(q.out)),'sha256':sha(f.read_bytes()),'glyph':proof,'owners':owners})
   assert [x['text']for x in chart['labels']][3:]==['0','0.5','1','Synthetic µV','Synthetic time (s)'] and 'TeX Gyre Schola'in first['fonts']['body'] and 'Twentieth Century'in first['fonts']['heading']
   chartProof={'before':chart,'after':chartAfter,'shot':shot,'rows':chartRows,'raw':q.raw(p)};assert chartProof['raw']==raw
   q.add_peer(p);lease=q.lease(p);assert lease['distinct']is True and lease['acquired']is False
   proof={'width':W,'mode':mode,'plan':plan,'first':first,'roster':roster,'firstAudit':firstAudit,'segments':records,'qualified':qualified,'failures':fail,'lease':lease,'chart':chartProof};q.save(f'narrow/{W}-{mode}-coverage.json',proof)
   if fail:q.visual_failures.extend({'width':W,'mode':mode,**x}for x in fail)
   q.group(f'ordinary-{W}-{mode}',width=W,mode=mode,coverage=f'narrow/{W}-{mode}-coverage.json',qualified=len(qualified),failureCount=len(fail),raw=raw)
  q.record(f'narrow-{W}-unchanged',raw);q.close(p)
 assert not q.visual_failures,q.visual_failures
