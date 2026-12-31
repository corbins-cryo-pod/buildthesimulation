"""Native source text ownership and raster support, never inferred OCR."""
from PIL import Image
import math,re
TEXT={
 '#scope-footer':'*Inert documentary geometry and original illustrative stereo arithmetic only. No physical operation, optical setup, focal adjustment, calibration, measurements, acquired specimens or claimed real depth.',
 '#rights-footer':'Original source geometry and distinct historical geometry retained without scaling. Manufacturer documentation is linked only. Installed configuration is not established.'
}
GLYPH_JS=r"""selector=>{
 const q=window.__v12QA,root=document.querySelector(selector);if(!root||document.querySelectorAll(selector).length!==1||root.ownerDocument!==document||!root.isConnected)throw Error('Exact current source text owner unavailable');
 const plain=r=>({x:r.x,y:r.y,w:r.width,h:r.height}),rows=[],bbox=plain(root.getBoundingClientRect()),svg=root instanceof SVGSVGElement;
 if(svg){for(const [ordinal,e]of [...root.querySelectorAll('text')].entries()){
  const text=e.textContent,style=getComputedStyle(e),ctm=e.getScreenCTM(),n=e.getNumberOfChars();if(n!==text.length||!ctm)throw Error('Exact native SVG text roster absent');
  const box=plain(e.getBoundingClientRect()),chars=[];
  const project=r=>{const p=[new DOMPoint(r.x,r.y),new DOMPoint(r.x+r.width,r.y),new DOMPoint(r.x,r.y+r.height),new DOMPoint(r.x+r.width,r.y+r.height)].map(v=>v.matrixTransform(ctm));const xs=p.map(v=>v.x),ys=p.map(v=>v.y);return{x:Math.min(...xs),y:Math.min(...ys),w:Math.max(...xs)-Math.min(...xs),h:Math.max(...ys)-Math.min(...ys)}};
  for(let i=0;i<n;i++){const b=project(e.getExtentOfChar(i)),s=e.getStartPositionOfChar(i).matrixTransform(ctm),z=e.getEndPositionOfChar(i).matrixTransform(ctm);chars.push({i,ch:text[i],box:b,caret:[s.x,s.y,z.x,z.y]})}
  const paper=[...root.querySelectorAll('rect.diagram-label-bg')];if(paper.length!==root.querySelectorAll('text').length)throw Error('Exact native text background roster changed');
  rows.push({ordinal,text,owner:e.ownerDocument===document&&e.ownerSVGElement===root&&e.isConnected,box,fill:style.fill,background:getComputedStyle(paper[ordinal]).fill,family:style.fontFamily,size:style.fontSize,transform:[ctm.a,ctm.b,ctm.c,ctm.d,ctm.e,ctm.f],chars});
 }}else{
  if(root.childNodes.length!==1||root.firstChild.nodeType!==Node.TEXT_NODE)throw Error('Exact source text node not present');const t=root.firstChild,s=getComputedStyle(root),r=document.createRange(),chars=[];r.selectNodeContents(root);const box=plain(r.getBoundingClientRect()),lines=[...r.getClientRects()].map(plain);
  for(let i=0;i<t.length;i++){r.setStart(t,i);r.setEnd(t,i+1);const b=plain(r.getBoundingClientRect());r.collapse(true);const before=plain(r.getBoundingClientRect());r.setStart(t,i+1);r.setEnd(t,i+1);const after=plain(r.getBoundingClientRect());chars.push({i,ch:t.nodeValue[i],box:b,caret:[before.x,before.y,after.x,after.y]})}
  rows.push({ordinal:0,text:t.nodeValue,owner:root.ownerDocument===document&&t.parentNode===root,box,lines,fill:s.color,background:getComputedStyle(document.body).backgroundColor,family:s.fontFamily,size:s.fontSize,transform:null,chars});
 }
 return{selector,svg,owner:true,connected:true,documentURL:location.href,timeOrigin:performance.timeOrigin,root:bbox,viewport:{width:innerWidth,height:innerHeight,client:document.documentElement.clientWidth,dpr:devicePixelRatio,scrollX,scrollY},draws:q.draws,reads:q.reads,writes:q.writes.length,fontStatus:document.fonts.status,rows}
}"""
def finite(x):return type(x)in(int,float)and math.isfinite(x)
def color(s):
 assert type(s)is str;m=re.fullmatch(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)',s);assert m,s
 v=tuple(map(int,m.groups()));assert all(0<=i<=255 for i in v);return v
def inside(b,v):
 return all(finite(b[k])for k in ['x','y','w','h']) and b['w']>0 and b['h']>0 and b['x']>=0 and b['y']>=0 and b['x']+b['w']<=v['client'] and b['y']+b['h']<=v['height']
def in_box(x,y,b):return b['x']<=x<b['x']+b['w']and b['y']<=y<b['y']+b['h']
def glyph_proof(receipt,shot,viewport_file,expected=None):
 assert receipt['owner']is receipt['connected']is True and receipt['fontStatus']=='loaded' and receipt['viewport']==shot['viewport']
 assert receipt['documentURL']==shot['documentBefore']['url'] and receipt['timeOrigin']==shot['documentBefore']['timeOrigin']
 im=Image.open(viewport_file).convert('RGB');v=receipt['viewport'];assert im.size==(v['width'],v['height'])
 assert receipt['root']=={'x':shot['box']['x'],'y':shot['box']['y'],'w':shot['box']['width'],'h':shot['box']['height']} and inside(receipt['root'],v)
 if not receipt['svg']:expected=[TEXT[receipt['selector']]]
 assert type(expected)is list and expected and [x['text']for x in receipt['rows']]==expected
 ret=[]
 for j,row in enumerate(receipt['rows']):
  assert row['ordinal']==j and row['owner']is True and inside(row['box'],v)and row['text']
  family=row['family'].replace('"','').replace("'","").split(',')[0].strip();assert family==('BTS Gothic'if receipt['svg']else'BTS Century')
  fg=color(row['fill']);bg=color(row['background']);delta=[a-b for a,b in zip(fg,bg)];norm=sum(x*x for x in delta);assert norm>0
  chars=row['chars'];assert len(chars)==len(row['text']) and [(x['i'],x['ch'])for x in chars]==list(enumerate(row['text']))
  regions=[];prev=None;positive=[]
  for c in chars:
   b=c['box'];caret=c['caret'];assert len(caret)==4 and all(finite(x)for x in caret)
   if c['ch'].isspace():continue
   assert inside(b,v) and b['h']>=9 and b['x']>=row['box']['x']-.001 and b['x']+b['w']<=row['box']['x']+row['box']['w']+.001
   # Distinct real caret progression; actual wrapped HTML lines may restart X.
   assert (caret[2]>caret[0] and caret[3]==caret[1]) or (not receipt['svg'] and caret[3]>caret[1])
   if prev is not None:assert caret[1]>prev[1] or caret[1]==prev[1] and caret[0]>=prev[0] and caret[0]!=prev[0]
   prev=caret;regions.append(c)
  for c in regions:
   b=c['box'];ink=[]
   for y in range(math.floor(b['y']),math.ceil(b['y']+b['h'])):
    for x in range(math.floor(b['x']),math.ceil(b['x']+b['w'])):
     if not in_box(x+.5,y+.5,b) or any(z is not c and in_box(x+.5,y+.5,z['box'])for z in regions):continue
     rgb=im.getpixel((x,y));w=sum((r-z)*d for r,z,d in zip(rgb,bg,delta))/norm
     if w>=.45:ink.append([x,y,*rgb])
   assert len(ink)>=2,(row['text'],c['i'],c['ch'],b,ink)
   positive.append({'i':c['i'],'ch':c['ch'],'ink':ink})
  assert len(positive)==len(regions);ret.append({'text':row['text'],'count':len(positive),'minimumHeight':min(x['box']['h']for x in regions),'chars':positive})
 return ret
