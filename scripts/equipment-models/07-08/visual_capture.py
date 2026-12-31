"""QA-only image, role, table, and typed census producer. Source untouched."""
import hashlib,io,math,pathlib,base64,json
from PIL import Image
from visual_roles import system_font,MANDATORY,MODEL_FRACTIONS
DOC='octo-model';DESK='macs-ledger-model'
def require(q,m):
 if not q:raise AssertionError(m)
SHA=lambda b:hashlib.sha256(b).hexdigest()
ROLE_JS=r"""e=>{const rect=b=>[b.x,b.y,b.width,b.height],path=n=>{const a=[];while(n!==document.documentElement){const p=n.parentElement;if(!p)throw Error('detached source element');a.unshift([...p.children].indexOf(n));n=p}return a},nodePath=(n,e)=>{const a=[];while(n!==e){const p=n.parentNode;if(!p)throw Error('detached role node');a.unshift([...p.childNodes].indexOf(n));n=p}return a};
 const css=n=>{const q=getComputedStyle(n);let opacity=1;for(let x=n;x;x=x.parentElement)opacity*=Number(getComputedStyle(x).opacity);return{font:q.fontFamily,size:q.fontSize,weight:q.fontWeight,fontStyle:q.fontStyle,color:q.color,transform:q.textTransform,letterSpacing:q.letterSpacing,textAlign:q.textAlign,textIndent:q.textIndent,direction:q.direction,lineHeight:q.lineHeight,padding:[q.paddingLeft,q.paddingTop,q.paddingRight,q.paddingBottom],border:[q.borderLeftWidth,q.borderTopWidth,q.borderRightWidth,q.borderBottomWidth],display:q.display,visibility:q.visibility,opacity}};
 const ancestry=[];for(let n=e;n;n=n.parentElement)ancestry.push({tag:n.tagName,id:n.id,classes:[...n.classList],path:path(n),connected:n.isConnected});
 let paper=null;for(let n=e;n;n=n.parentElement){const z=getComputedStyle(n).backgroundColor;if(z!=='rgba(0, 0, 0, 0)'&&z!=='transparent'){paper=z;break}}
 const members=[],textNodes=[],walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=walk.nextNode()){const p=nodePath(n,e),par=n.parentElement,s=css(par);textNodes.push({path:p,text:n.data,parentTag:par.tagName,parentId:par.id});
  for(let i=0;i<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(i)),j=i+c.length;if(!/\s/u.test(c)){const r=document.createRange();r.setStart(n,i);r.setEnd(n,j);const b=r.getBoundingClientRect(),t=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2);
   members.push({char:c,path:p,begin:i,end:j,rect:rect(b),styles:s,owner:{tag:t?.tagName??null,id:t?.id??null,path:t?path(t):null,within:t===e||e.contains(t),connected:t?.isConnected===true}})}i=j}}
 const b=e.getBoundingClientRect(),whole=document.createRange();whole.selectNodeContents(e);return {ranges:[...whole.getClientRects()].map(rect),tag:e.tagName,id:e.id,text:e.textContent,rect:{x:b.x,y:b.y,width:b.width,height:b.height},theme:document.documentElement.dataset.theme,style:css(e),fonts:[...document.fonts].map(f=>({family:f.family,weight:f.weight,style:f.style,status:f.status})),fontReady:document.fonts.check(getComputedStyle(e).fontSize+' '+getComputedStyle(e).fontFamily,e.textContent),paper,viewport:[innerWidth,innerHeight,devicePixelRatio],client:[document.documentElement.clientWidth,document.documentElement.clientHeight],ancestry,textNodes,members}
}"""
ELEMENT_JS="""e=>{const b=e.getBoundingClientRect(),path=n=>{const a=[];while(n!==document.documentElement){const p=n.parentElement;if(!p)throw Error('detached source element');a.unshift([...p.children].indexOf(n));n=p}return a},owner=[];for(let n=e;n;n=n.parentElement)owner.push({tag:n.tagName,id:n.id,classes:[...n.classList],path:path(n),connected:n.isConnected});return{tag:e.tagName,id:e.id,text:e.textContent,rect:{x:b.x,y:b.y,width:b.width,height:b.height},theme:document.documentElement.dataset.theme,viewer:globalThis.BTSViewer?.color?.(),owner,viewport:[innerWidth,innerHeight,devicePixelRatio],client:[document.documentElement.clientWidth,document.documentElement.clientHeight]}}"""
TABLE_JS=r"""e=>{const rect=b=>[b.x,b.y,b.width,b.height],path=n=>{const a=[];while(n!==document.documentElement){const p=n.parentElement;if(!p)throw Error('detached table source element');a.unshift([...p.children].indexOf(n));n=p}return a},b=e.getBoundingClientRect(),rows=[...e.querySelectorAll('tr')],owner=e.querySelector('tbody'),clip=[Math.max(0,b.x),Math.max(0,b.y),Math.min(innerWidth,b.right),Math.min(innerHeight,b.bottom)];
 return {left:e.scrollLeft,top:e.scrollTop,rect:rect(b),client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rows:rows.map(r=>[...r.cells].map(c=>c.textContent)),owner:{tag:e.tagName,classes:[...e.classList],path:path(e),connected:e.isConnected,tableTag:e.querySelector('table')?.tagName,bodyTag:owner?.tagName,bodyId:owner?.id},visible:rows.map((r,i)=>{const rb=r.getBoundingClientRect();return{row:i,rect:rect(rb),cells:[...r.cells].map((c,j)=>{const cb=c.getBoundingClientRect(),t=c.firstChild,cs=getComputedStyle(c);let members=[];if(t?.nodeType===3&&c.childNodes.length===1)for(let k=0;k<t.data.length;){const ch=String.fromCodePoint(t.data.codePointAt(k)),z=k+ch.length;if(!/\s/u.test(ch)){const r=document.createRange();r.setStart(t,k);r.setEnd(t,z);const q=r.getBoundingClientRect(),hit=document.elementFromPoint(q.x+q.width/2,q.y+q.height/2);if(q.width>0&&q.height>0&&q.x>=clip[0]&&q.y>=clip[1]&&q.right<=clip[2]&&q.bottom<=clip[3])members.push({char:ch,begin:k,end:z,rect:rect(q),owner:hit===c&&c.isConnected})}k=z}return{column:j,tag:c.tagName,text:c.textContent,rect:rect(cb),path:path(c),connected:c.isConnected,font:cs.fontFamily,size:cs.fontSize,weight:cs.fontWeight,color:cs.color,style:cs.fontStyle,transform:cs.textTransform,members}})}}).filter(r=>r.rect[1]<clip[3]&&r.rect[1]+r.rect[3]>clip[1])}
}"""
CENSUS_JS="""ids=>{const root=document.documentElement,b=document.body,rr=e=>{const q=e.getBoundingClientRect();return [q.x,q.y,q.width,q.height]},path=e=>{const a=[];while(e!==root){const p=e.parentElement;if(!p)throw Error('detached native census element');a.unshift([...p.children].indexOf(e));e=p}return a},nodes=[root,...root.querySelectorAll('*')];
 const rows=nodes.map(e=>{const s=getComputedStyle(e),p=path(e);return {path:p,parent:p.length?p.slice(0,-1):null,id:e.id,tag:e.tagName,classes:[...e.classList],connected:e.isConnected,display:s.display,visibility:s.visibility,overflowX:s.overflowX,overflowY:s.overflowY,rect:rr(e),client:e.clientWidth,scroll:e.scrollWidth,clientHeight:e.clientHeight,scrollHeight:e.scrollHeight,inputType:('type'in e)?e.type:null,text:e.tagName==='LABEL'?e.textContent.trim():ids.includes(e.id)?e.textContent:null}});
 const f=document.getElementById('macs-ledger-file'),l=f.parentElement;return {client:root.clientWidth,rootScroll:root.scrollWidth,bodyClient:b.clientWidth,bodyScroll:b.scrollWidth,viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:[scrollX,scrollY],theme:root.dataset.theme,rows,file:{inputPath:path(f),labelPath:path(l),input:rr(f),label:rr(l)}}
}"""
def snapshot(self,p,name):return self.snap(p,name)['name']
def cameras(self,p):return {k:self.camera(p,k)for k in ('documentary','desk')}
def role_detail(self,p,selector,l):
 d=l.evaluate(ROLE_JS);s,_=self.info(p);root=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId'];require(node>0,'exact actual native role CDP DOM node');d['platformFonts']=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts']
 def font_receipt(alias,name):
  v=system_font(alias);b=pathlib.Path(v['path']).read_bytes();require(len(b)==v['bytes'] and SHA(b)==v['sha256'],'exact current runner font bytes');dest=self.out/name
  if dest.exists():require(dest.read_bytes()==b,'same exact platform font across native role images')
  else:dest.write_bytes(b)
  return dict(v,file=name)
 d['systemFont']=font_receipt('system-ui','runner-font-system-ui.ttf')if d['style']['font'].split(',')[0].strip()=='system-ui'else None
 d['fallbackFont']=font_receipt('Arial','runner-font-arial-fallback.ttf')if selector=='h1.pageTitle'else None
 return d
def element_detail(self,p,selector,l,kind):
 if kind=='role':return role_detail(self,p,selector,l)
 d=l.evaluate(ELEMENT_JS)
 if kind=='webgl':d['camera']=self.camera(p,'documentary'if selector=='#'+DOC else'desk')
 if kind=='file':d['input']=l.locator('input').evaluate("e=>({id:e.id,tag:e.tagName,type:e.type,rect:[e.getBoundingClientRect().x,e.getBoundingClientRect().y,e.getBoundingClientRect().width,e.getBoundingClientRect().height],connected:e.isConnected,parent:e.parentElement.tagName,label:e.parentElement.textContent.trim()})")
 if kind=='photo':d['photo']=l.evaluate('e=>({src:e.currentSrc,complete:e.complete,width:e.naturalWidth,height:e.naturalHeight,connected:e.isConnected,parent:e.parentElement.tagName})')
 if kind=='chart':d['chart']=l.evaluate("e=>({width:e.width,height:e.height,role:e.getAttribute('role'),label:e.getAttribute('aria-label'),png:e.toDataURL('image/png')})")
 return d
def capture_png(self,p,name,clip):
 screen=p.screenshot(animations='disabled');full=self.out/(name+'-viewport.png');full.write_bytes(screen);crop=Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip));buf=io.BytesIO();crop.save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(name+'.png');dest.write_bytes(raw);return {'file':dest.name,'full':full.name,'bytes':len(raw),'sha256':SHA(raw),'fullSha256':SHA(screen),'clip':clip}
def scroll_adjust(rect,client):
 x,y,w,h=[rect[k]for k in ('x','y','width','height')];W,H=client
 require(0<=x and x+w<=W and w>0 and 0<h<=H,'source element fits native viewport without clipping')
 if y<0:return math.floor(y)
 if y+h>H:return math.ceil(y+h-H)
 return 0
def fit_scroll(self,p,l):
 l.scroll_into_view_if_needed();p.wait_for_timeout(100)
 initial=l.evaluate('e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}}')
 old=self.scroll_receipt(p);client=p.evaluate('()=>[document.documentElement.clientWidth,document.documentElement.clientHeight]');delta=scroll_adjust(initial,client)
 if delta:
  p.evaluate('dy=>window.scrollBy({left:0,top:dy,behavior:"instant"})',delta);p.wait_for_timeout(100)
 final=l.evaluate('e=>{const b=e.getBoundingClientRect();return {x:b.x,y:b.y,width:b.width,height:b.height}}');cur=self.scroll_receipt(p)
 require(scroll_adjust(final,client)==0 and old['locals']==cur['locals']and old['root'][0]==cur['root'][0]and cur['root'][1]-old['root'][1]==delta,'actual owned viewport scroll adjustment, full target and exact local scroll')
 return dict(initial=initial,actual=final,delta=delta,before=old,after=cur,client=client)
def image(self,p,selector,name,kind='element'):
 old=self.scroll_receipt(p);origin=snapshot(self,p,'image:'+name+':origin');l=p.locator(selector);require(l.count()==1,'exact screenshot locator');placement=fit_scroll(self,p,l)
 d=element_detail(self,p,selector,l,kind);rect=d['rect'];x,y,w,h=[rect[k]for k in ('x','y','width','height')];vp=p.viewport_size
 require(rect==placement['actual'] and x>=0 and y>=0 and x+w<=placement['client'][0] and y+h<=placement['client'][1] and w>0 and h>0,'native element screenshot wholly inside viewport '+name)
 clip=[math.floor(x),math.floor(y),min(vp['width'],math.ceil(x+w)),min(vp['height'],math.ceil(y+h))]
 before=snapshot(self,p,'image:'+name+':before');bCam=cameras(self,p);scroll=self.scroll_receipt(p);extra={}
 if kind=='webgl':
  k=d['camera']['kind'];g=self.geometry_for(p,k);extra['geometry']=g['id']
 files=capture_png(self,p,name,clip)
 if kind=='webgl':
  W=clip[2]-clip[0];H=clip[3]-clip[1];points=[{'px':math.floor(u*(W-1)+.5),'py':math.floor(v*(H-1)+.5)}for v in MODEL_FRACTIONS for u in MODEL_FRACTIONS]
  for q in points:q.update(x=clip[0]+q['px']+.5,y=clip[1]+q['py']+.5)
  owners=p.evaluate("a=>a.map(q=>{const t=document.elementFromPoint(q.x,q.y);return{tag:t?.tagName??null,id:t?.id??null,connected:t?.isConnected===true}})",points);im=Image.open(self.out/files['full']).convert('RGB')
  for q,owner in zip(points,owners):q.update(owner=owner,rgb=list(im.getpixel((clip[0]+q['px'],clip[1]+q['py']))))
  extra['modelSamples']=points
 after=snapshot(self,p,'image:'+name+':after');aCam=cameras(self,p);ad=element_detail(self,p,selector,l,kind)
 if kind=='webgl':
  afterGeometry=json.loads(p.evaluate('async k=>JSON.stringify(await __octoQA.geometry(k))',k));require(all(g[key]==afterGeometry[key]for key in ('kind','scene','raw','meshes')),'exact native screenshot scene geometry before and after compositor capture');extra['geometryStable']=True;extra['geometryAfter']=afterGeometry
 require(d==ad and bCam==aCam and scroll==self.scroll_receipt(p),'same source role/scene/native geometry and exact screenshot scroll bracket')
 self.restore_scroll(p,old);restored=snapshot(self,p,'image:'+name+':restored')
 self.images.append(dict(name=name,selector=selector,kind=kind,page=self.info(p)[1]['id'],detail=d,afterDetail=ad,origin=origin,before=before,after=after,restored=restored,beforeCameras=bCam,afterCameras=aCam,captureScroll=scroll,placement=placement,originalScroll=old,restoredScroll=self.scroll_receipt(p),**files,**extra));return d
def table_tiles(self,p,name,selector):
 old=self.scroll_receipt(p);origin=snapshot(self,p,'table:'+name+':origin');l=p.locator(selector);require(l.count()==1,'exact table scroll owner')
 dims=l.evaluate('e=>({client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rows:e.querySelectorAll("tr").length})');offsets=sorted(set([0,math.floor(max(0,dims['scroll'][0]-dims['client'][0])/2),max(0,dims['scroll'][0]-dims['client'][0])]))
 rows=sorted(set([0,dims['rows']//2,dims['rows']-1]));require(rows[0]==0,'actual native table rows');created=[]
 for j,row in enumerate(rows):
  l.locator('tr').nth(row).scroll_into_view_if_needed()
  for k,x in enumerate(offsets):
   l.evaluate('(e,x)=>e.scrollTo({left:x,top:0,behavior:"instant"})',x);p.wait_for_timeout(50);receipt=l.evaluate(TABLE_JS);b=receipt['rect'];vp=p.viewport_size;clip=[max(0,math.floor(b[0])),max(0,math.floor(b[1])),min(vp['width'],math.ceil(b[0]+b[2])),min(vp['height'],math.ceil(b[1]+b[3]))]
   require(clip[2]>clip[0]and clip[3]>clip[1],'actual table tile visible');n=name+'-'+str(j)+'-'+str(k);before=snapshot(self,p,'image:'+n+':before');bCam=cameras(self,p);scroll=self.scroll_receipt(p);files=capture_png(self,p,n,clip);after=snapshot(self,p,'image:'+n+':after');aCam=cameras(self,p);ad=l.evaluate(TABLE_JS)
   require(receipt==ad and bCam==aCam and scroll==self.scroll_receipt(p),'exact before/after native table owner, rows, geometry and scene')
   z=dict(name=n,selector=selector,kind='table',row=row,offset=x,actual=receipt,afterActual=ad,dimensions=dims,page=self.info(p)[1]['id'],origin=origin,before=before,after=after,beforeCameras=bCam,afterCameras=aCam,captureScroll=scroll,originalScroll=old,**files);self.images.append(z);created.append(z)
 self.restore_scroll(p,old);restored=snapshot(self,p,'table:'+name+':restored')
 for r in created:r.update(restored=restored,restoredScroll=self.scroll_receipt(p))
def census(self,p,name):
 before=snapshot(self,p,'census:'+name+':before');bCam=cameras(self,p);v=p.evaluate(CENSUS_JS,list(MANDATORY));after=snapshot(self,p,'census:'+name+':after');aCam=cameras(self,p);require(bCam==aCam,'stable native source camera at typed layout census')
 v.update(name=name,page=self.info(p)[1]['id'],before=before,after=after,beforeCameras=bCam,afterCameras=aCam);self.layout.append(v);require(v['rootScroll']<=v['client']and v['bodyScroll']<=v['bodyClient']<=v['client'],'native true client no horizontal overflow')
