import argparse,base64,hashlib,http.server,io,json,math,os,pathlib,threading,traceback,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT='/equipment-prototypes/06-03/current/';KEY='bts.06-03.inert-mask-traveler.v1';CASES=('normal','authority','consent','gl','visual','narrow','integrity')
SHA=lambda b:hashlib.sha256(b).hexdigest()
class Handler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
class QA:
 def __init__(self,a,b,origin):
  self.a=a;self.b=b;self.origin=origin;self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True);self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.seeds=json.load(open(a.seeds));self.pins=json.load(open(a.pins))
  self.pages=[];self.docs=[];self.contexts=[];self.snapshots=[];self.raws=[];self.images=[];self.rays=[];self.roles=[];self.errors=[]
 def need(self,q,m):
  if not q:raise AssertionError(m)
 def raw(self,k):return self.seeds[k]['raw']
 def wait(self,p,e,t=25000):p.wait_for_function(e,timeout=t)
 def context(self,seed=None,width=1440,height=1000,deny=False,aba=False):
  c=self.b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True);c.add_init_script('('+self.runtime+')('+json.dumps({'key':KEY,'seed':seed,'denied':deny,'aba':aba})+')');self.contexts.append(c);return c
 def page(self,c,route=ROOT):
  p=c.new_page();s=c.new_cdp_session(p);n={'id':len(self.pages),'origin':self.origin,'requests':{},'responses':{},'bodies':{},'scripts':[],'live':{},'documents':[],'pagehide':[],'failures':[],'finished':{},'serverBodies':{}}
  self.pages.append((p,s,n));s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':64000000,'maxResourceBufferSize':12000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  s.on('Runtime.executionContextCreated',lambda e:n['live'].update({e['context']['id']:e['context']}));s.on('Runtime.executionContextDestroyed',lambda e:n['live'].pop(e['executionContextId'],None));s.on('Runtime.executionContextsCleared',lambda e:n['live'].clear());s.send('Runtime.enable');s.send('Debugger.enable')
  s.on('Network.requestWillBeSent',lambda e:n['requests'].update({e['requestId']:{'url':e['request']['url'],'method':e['request']['method'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type')}}))
  s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:{'url':e['response']['url'],'status':e['response']['status'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type')}}))
  s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:{'encodedDataLength':e['encodedDataLength'],'timestamp':e['timestamp']}}))
  s.on('Network.loadingFailed',lambda e:n['failures'].append(e));s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k) for k in ['scriptId','url','isModule','executionContextId','executionContextAuxData','hash']}))
  p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda e:n['pagehide'].append(json.loads(e.text.removeprefix('LX-QA-PAGEHIDE '))) if e.text.startswith('LX-QA-PAGEHIDE ') else None)
  p.goto(self.origin+route,wait_until='load',timeout=45000);return p
 def info(self,p):return next((s,n) for x,s,n in self.pages if x is p)
 def snap(self,p,name):
  s,n=self.info(p);frame=s.send('Page.getFrameTree')['frameTree']['frame'];q=p.evaluate('window.__lxqa.snap()');q.update({'name':name,'page':n['id'],'loader':frame['loaderId'],'frame':frame['id']});self.snapshots.append(q)
  if q['raw']!='readable damaged journal':self.raws.append({'name':name,'raw':q['raw']})
  return q
 def flush(self,p):
  s,n=self.info(p);p.wait_for_timeout(120);f=s.send('Page.getFrameTree')['frameTree']['frame'];ids=[i for i,v in n['requests'].items() if v['loader']==f['loaderId'] and v['frame']==f['id']]
  icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
  capture_ids=list(dict.fromkeys(ids+[i for i,row in n['requests'].items() if urllib.parse.urlparse(row['url']).path in icons]))
  for i in capture_ids:
   if i in n['bodies'] or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlparse(r['url']);path=u.path+'index.html' if u.path.endswith('/') else u.path
   if not r['url'].startswith(self.origin+'/'):continue
   if path not in self.pins:
    # Legacy Astro-generated pages use build-specific bundles. Read the actual
    # standard-dist file and retain its exact raw bytes/hash beside native CDP.
    # Never infer an absent file or accept a foreign URL.
    dest=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
    if not dest.is_relative_to(pathlib.Path(self.a.dist).resolve()) or not dest.is_file():continue
    raw=dest.read_bytes();n['serverBodies'][i]={'path':path,'bytes':len(raw),'sha256':SHA(raw),'bom':raw[:3].hex()}
   try:
    b=s.send('Network.getResponseBody',{'requestId':i});raw=base64.b64decode(b['body']) if b['base64Encoded'] else b['body'].encode();n['bodies'][i]={'path':path,'bytes':len(raw),'sha256':SHA(raw),'representation':'base64-bytes' if b['base64Encoded'] else 'decoded-text'}
   except Exception as e:n['bodies'][i]={'path':path,'error':str(e)}
  p.evaluate('()=>window.__lxqa.blobSettled()')
  live=list(n['live'].values());liveids={x['id'] for x in live}
  for x in n['scripts']:
   if x['executionContextId'] in liveids and x['url'].startswith('blob:'+self.origin+'/') and 'bytes' not in x:
    try:b=s.send('Debugger.getScriptSource',{'scriptId':x['scriptId']})['scriptSource'].encode();x.update(bytes=len(b),sha256=SHA(b))
    except Exception as e:x['sourceError']=str(e)
  n['documents'].append({'frame':f,'ids':ids,'contexts':live,'evidence':p.evaluate('window.__lxqa.evidence()')})
 def reload(self,p):self.flush(p);p.reload(wait_until='load');self.ready(p)
 def ready(self,p,writer=True):self.wait(p,"()=>window.lxInspection?.scene()&&document.querySelector('#lx-model').dataset.ready==='true'"+("&&document.querySelector('#lx-current').dataset.authority==='true'" if writer else ''))
 def click(self,p,s):l=p.locator(s);self.need(l.is_enabled(),'disabled '+s);l.click()
 def action(self,p,k,phase):
  a=self.snap(p,k+':before');self.click(p,f'[data-lx-action="{k}"]');self.wait(p,f"()=>document.querySelector('#lx-current').dataset.phase==={json.dumps(phase)}");b=self.snap(p,k+':after');self.need(b['writes']==a['writes']+1,'action write '+k)
 def view(self,p,v):self.click(p,f'[data-lx-view="{v}"]');self.wait(p,f"()=>window.lxInspection.scene().view==={json.dumps(v)}")
 def asset(self,p,v):self.click(p,f'[data-lx-asset="{v}"]');self.wait(p,f"()=>window.lxInspection.scene().asset==={json.dumps(v)}")
 def theme(self,p,v):
  if p.locator('html').get_attribute('data-theme')!=v:self.click(p,'#theme');self.wait(p,f"()=>document.documentElement.dataset.theme==={json.dumps(v)}")
 def scene(self,p):return p.evaluate('window.lxInspection.scene()')
 def geometry(self,p):return p.evaluate("""()=>{const r=id=>{const b=document.querySelector(id).getBoundingClientRect();return{x:b.left,y:b.top,width:b.width,height:b.height}};return{host:r('#lx-host'),canvas:r('#lx-model'),viewport:[innerWidth,innerHeight,devicePixelRatio]}}""")
 def photo(self,p,name,selector='#lx-model'):
  l=p.locator(selector);l.scroll_into_view_if_needed()
  if selector=='#lx-model' and self.a.case=='narrow':l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})")
  p.wait_for_timeout(120);file=name+'.png';path=self.out/file
  if selector=='#lx-model':
   s,n=self.info(p);frame=s.send('Page.getFrameTree')['frameTree']['frame'];before=p.evaluate('window.__lxqa.snap()');beforeScene=self.scene(p);beforeGeometry=self.geometry(p)
  viewportProof=None
  if selector=='#lx-model' and self.a.case=='narrow':
   box=beforeGeometry['canvas'];clip=[math.ceil(box['x']),math.ceil(box['y']),math.floor(box['x']+box['width']),math.floor(box['y']+box['height'])]
   full=p.screenshot(animations='disabled');comp=Image.open(io.BytesIO(full)).convert('RGB');self.need(0<=clip[0]<clip[2]<=comp.width and 0<=clip[1]<clip[3]<=comp.height,'narrow model fully visible native viewport')
   h=SHA(full);nativeFile=f'model-viewport-{name}-{h}.png';(self.out/nativeFile).write_bytes(full);im=comp.crop(clip);im.save(path);viewportProof={'file':nativeFile,'sha256':h,'bitmap':list(comp.size),'clip':clip}
  else:l.screenshot(path=str(path),animations='disabled');im=Image.open(path).convert('RGB')
  if selector=='#lx-model':
   after=p.evaluate('window.__lxqa.snap()');afterScene=self.scene(p);afterGeometry=self.geometry(p);afterFrame=s.send('Page.getFrameTree')['frameTree']['frame']
   self.need(frame['id']==afterFrame['id'] and frame['loaderId']==afterFrame['loaderId'] and beforeScene==afterScene and beforeGeometry==afterGeometry and before['raw']==after['raw'] and before['writes']==after['writes'] and before['authority']==after['authority'],'actual model screenshot source/camera/viewport/owner bracket')
  r={'name':name,'file':file,'bitmap':list(im.size),'sha256':SHA(path.read_bytes()),'kind':'model' if selector=='#lx-model' else 'text-overview','theme':p.locator('html').get_attribute('data-theme'),'viewport':p.evaluate('[innerWidth,innerHeight,devicePixelRatio]'),'selector':selector,'elementBox':l.bounding_box(),'text':l.inner_text() if selector!='#lx-model' else None}
  if r['kind']=='model':
   r['scene']=self.scene(p);r['geometry']=self.geometry(p);r['snapshot']=self.snap(p,'image:'+name)
   self.need(r['scene']==afterScene and r['geometry']==afterGeometry,'actual model screenshot reciprocal sample scene')
   r['native']={'page':n['id'],'loader':frame['loaderId'],'frame':frame['id'],'before':before,'after':after,'beforeScene':beforeScene,'afterScene':afterScene,'beforeGeometry':beforeGeometry,'afterGeometry':afterGeometry}
   if viewportProof:r['nativeViewport']=viewportProof
   g=r['geometry'];g['samples']=p.evaluate("""({w,h,clip})=>{const b=document.querySelector('#lx-model').getBoundingClientRect(),out=[];for(const y of [.08,.185,.29,.395,.5,.605,.71,.815,.92])for(const x of [.08,.185,.29,.395,.5,.605,.71,.815,.92]){const px=Math.round(x*(w-1)),py=Math.round(y*(h-1)),cx=clip?clip[0]+px+.5:b.left+(px+.5)/w*b.width,cy=clip?clip[1]+py+.5:b.top+(py+.5)/h*b.height;out.push({px,py,cx,cy,owner:document.elementFromPoint(cx,cy)?.id??null,hit:window.lxInspection.hitAt(cx,cy)})}return out}""",{'w':im.width,'h':im.height,'clip':viewportProof['clip'] if viewportProof else None})
   for x in g['samples']:x['rgb']=list(im.getpixel((x['px'],x['py'])))
   r['matte']=p.evaluate("""()=>({css:getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim(),shared:BTSViewer.color(),clear:window.__lxqa.clears.at(-1),draws:window.__lxqa.draws})""")
  self.images.append(r);self.need(im.width>100 and im.height>18 and len(im.getcolors(im.width*im.height) or [])>8,'empty screenshot '+name)
 def ray(self,p,name,w,action,source):
  p.locator('#lx-model').scroll_into_view_if_needed()
  hit=p.evaluate("""({w,a,source})=>{const s=lxInspection.scene(),m=new DOMMatrix(s.camera).inverse(),proj=new DOMMatrix(s.projection),v=proj.transformPoint(m.transformPoint(new DOMPoint(...w,1))),b=document.querySelector('#lx-model').getBoundingClientRect(),x=b.left+(v.x/v.w+1)*b.width/2,y=b.top+(1-v.y/v.w)*b.height/2;for(const [dx,dy]of [[0,0],[1,0],[-1,0],[0,1],[0,-1],[2,0],[-2,0],[0,2],[0,-2]]){const h=lxInspection.hitAt(x+dx,y+dy);if(h?.action===a&&h.source===source)return{x:x+dx,y:y+dy,hit:h}}return null}""",{'w':w,'a':action,'source':source});self.need(hit is not None,'nearest view '+name)
  r={'name':name,'scene':self.scene(p),'geometry':self.geometry(p),'before':self.snap(p,name+':before'),**hit};p.mouse.click(hit['x'],hit['y']);p.wait_for_timeout(70);r['after']=self.snap(p,name+':after');r['afterHit']=p.evaluate('([x,y])=>lxInspection.hitAt(x,y)',[hit['x'],hit['y']]);self.rays.append(r);self.need(r['after']['writes']==r['before']['writes']+1,'actual ray write '+name)
 def file(self,p,name,data,defer=False,repair=False):
  self.snap(p,'file:'+name+':before');path=self.out/name;path.write_bytes(data.encode() if isinstance(data,str) else data)
  if defer:p.evaluate('(n)=>__lxqa.gates[n]="arm"',name)
  with p.expect_file_chooser() as f:self.click(p,'#lx-repair' if repair else '#lx-import')
  f.value.set_files(str(path))
  if defer:self.wait(p,f"()=>typeof __lxqa.gates[{json.dumps(name)}]?.resolve==='function'")
  self.snap(p,'file:'+name+':selected')
 def deliver(self,p,name,reject=False):self.snap(p,'deliver:'+name+':before');p.evaluate('([n,r])=>__lxqa.release(n,r)',[name,reject]);p.wait_for_timeout(180);self.snap(p,'deliver:'+name+':after')
 def affirm(self,p,name,expected):
  self.wait(p,"()=>document.querySelector('#lx-consent').open");a=self.snap(p,name+':modal');self.click(p,'#lx-affirm');self.wait(p,"()=>!document.querySelector('#lx-consent').open");b=self.snap(p,name+':affirmed');self.need(b['raw']==expected and b['writes']==a['writes']+1,'native consent exact')
 def download(self,p,s,name):
  with p.expect_download() as d:self.click(p,s)
  path=self.out/name;d.value.save_as(path);return path
 def normal(self):
  c=self.context();p=self.page(c,'/simulations/equipment/06-03/simulator/');self.wait(p,"()=>document.querySelector('#lx-asset')?.textContent.includes('3D asset loaded')");self.flush(p);p.locator('a[href="'+ROOT+'"]').click();p.wait_for_url(self.origin+ROOT);self.ready(p);self.photo(p,'initial-direct');self.view(p,'top')
  for i,x in enumerate([.209,.276,.343],1):self.ray(p,'point-P0'+str(i),[x,.0845,.117],'point:P-0'+str(i),True)
  self.view(p,'desk');self.photo(p,'original-desk');self.asset(p,'history');self.snap(p,'history-before');self.photo(p,'history-whole');self.view(p,'front');self.photo(p,'history-front');self.view(p,'rear');self.photo(p,'history-rear');self.snap(p,'history-after');self.asset(p,'direct');self.view(p,'top')
  keys=['place','begin','next','pause','resume','release','recover','clear']
  def k(a,n):
   i=keys.index(a);self.ray(p,n,[.731-.154+i%4*.103,.079,-.014+.106+i//4*.043],a,False)
  for a,n in [('place','place'),('begin','begin'),('next','next1'),('pause','pause'),('resume','resume'),('next','next2'),('next','next3'),('next','next4'),('release','release')]:k(a,n)
  self.view(p,'stack');self.photo(p,'released-stack');a=self.snap(p,'released');self.download(p,'#lx-export','released-export.json');self.download(p,'#lx-report','released-report.json');self.reload(p);self.snap(p,'reloaded')
  self.view(p,'top');k('clear','clear');k('place','place2');k('recover','recover');self.snap(p,'normal-end')
 def authority(self):
  c=self.context(self.raw('a'));p=self.page(c);self.ready(p);q=self.page(c);self.ready(q,False);self.snap(p,'owner-before');self.snap(q,'peer-before');q.evaluate('(v)=>__lxqa.externalWrite(v)',self.raw('b'));self.wait(p,"()=>document.querySelector('#lx-current').dataset.phase==='unknown'");self.snap(p,'owner-withdrawn');self.snap(q,'peer-withdrawn');self.reload(p);self.snap(p,'successor')
  c=self.context(self.raw('a'),aba=True);p=self.page(c);self.ready(p);q=self.page(c);self.ready(q,False);self.snap(p,'aba-owner-before');self.snap(q,'aba-peer-before');p.evaluate('(v)=>__lxqa.restoreRaw=v',self.raw('a'));q.evaluate('(v)=>__lxqa.externalWrite(v)',self.raw('b'));self.wait(p,"()=>document.querySelector('#lx-current').dataset.phase==='unknown'");self.snap(p,'aba-withdrawn');self.snap(q,'aba-peer-after')
 def consent(self):
  p=self.page(self.context());self.ready(p);A,B=self.raw('a'),self.raw('b')
  self.file(p,'A.json',A,True);self.file(p,'B.json',B,True);self.deliver(p,'B.json');self.wait(p,"()=>document.querySelector('#lx-consent').open");self.deliver(p,'A.json');self.affirm(p,'B-wins',B)
  self.file(p,'A2.json',A,True);self.file(p,'B2.json',self.raw('released'),True);self.deliver(p,'B2.json');self.wait(p,"()=>document.querySelector('#lx-consent').open");self.deliver(p,'A2.json',True);self.affirm(p,'B2-wins',self.raw('released'))
  self.file(p,'cancel-stale.json',A,True);s,_=self.info(p);s.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#lx-import');self.wait(p,"()=>__lxqa.events.some(e=>e.id==='lx-file'&&e.type==='cancel'&&e.trusted)");s.send('Page.setInterceptFileChooserDialog',{'enabled':False});self.deliver(p,'cancel-stale.json');self.snap(p,'cancel-retired')
  self.file(p,'BOM.json',b'\xef\xbb\xbf'+A.encode());p.wait_for_timeout(200);self.snap(p,'bom-refused')
 def gl(self):
  p=self.page(self.context(self.raw('released')));self.ready(p);self.photo(p,'gl-before');self.snap(p,'gl-before');p.evaluate('__lxqa.loss()');self.wait(p,"()=>document.querySelector('#lx-current').dataset.phase==='unknown'");self.snap(p,'gl-lost');p.wait_for_timeout(250);self.snap(p,'gl-settled');self.reload(p);self.snap(p,'gl-reopened')
 def visual(self):
  p=self.page(self.context(self.raw('released')));self.ready(p)
  for t in ['light','dark']:
   self.theme(p,t)
   for a,views in [('direct',['whole','front','rear','side','top','case','desk','mask','stack']),('history',['whole','front','rear','side','top','case'])]:
    self.asset(p,a)
    for v in views:self.view(p,v);self.photo(p,f'{t}-{a}-{v}')
   self.asset(p,'direct')
 def integrity(self):
  p=self.page(self.context(deny=True));self.wait(p,"()=>document.querySelector('#lx-current').dataset.phase==='unknown'");self.snap(p,'denied')
  p=self.page(self.context('readable damaged journal'));self.wait(p,"()=>document.querySelector('#lx-current').dataset.phase==='corrupt'&&!document.querySelector('#lx-export').disabled");self.snap(p,'forensic-before');self.download(p,'#lx-export','forensic.utf16le');self.snap(p,'forensic-after');self.file(p,'repair.json',self.raw('a'),repair=True);self.affirm(p,'repair',self.raw('a'));self.ready(p);self.snap(p,'repair-recovered')
  p=self.page(self.context(self.raw('paused')));self.ready(p);self.snap(p,'paused-reload');self.need(p.locator('[data-lx-action="resume"]').is_disabled(),'interrupted resume available');self.action(p,'recover','empty')
  p=self.page(self.context());self.ready(p);self.snap(p,'synthetic-before');p.locator('[data-lx-action="place"]').evaluate('(e)=>e.click()');self.snap(p,'synthetic-after')
  for k,v in [('design','aperture'),('filter','neighbor'),('threshold','75'),('spacing','2'),('spacing','3'),('carrier','TRAY-B')]:
   l=p.locator(f'[data-lx-edit="{k}"]');self.snap(p,'edit:'+k+':'+v+':before');l.focus();l.press('ArrowDown');l.press('Tab');self.wait(p,f"()=>document.querySelector('[data-lx-edit={k}]').value==={json.dumps(v)}");self.snap(p,'edit:'+k+':'+v+':after')
  for a,b in [('place','placed'),('begin','reviewing'),('next','reviewing'),('next','reviewing'),('next','reviewing'),('next','complete'),('release','released')]:self.action(p,a,b)
  self.snap(p,'alternate-released');self.view(p,'stack');self.photo(p,'alternate-stack')
 def overview(self,p,name,selector):
  l=p.locator(selector);p.mouse.move(0,0);s,n=self.info(p);f=s.send('Page.getFrameTree')['frameTree']['frame']
  # Viewport-sized captures cannot resize the viewport or reflow a tall element.
  witness='''e=>{const b=e.getBoundingClientRect();return {rect:{x:b.left+scrollX,y:b.top+scrollY,w:b.width,h:b.height},scroll:[scrollX,scrollY],viewport:[innerWidth,innerHeight,devicePixelRatio],doc:[document.documentElement.scrollWidth,document.documentElement.scrollHeight],theme:document.documentElement.dataset.theme,text:e.innerText,owner:{tag:e.tagName,id:e.id,connected:e.isConnected}}}'''
  initial=l.evaluate(witness);scene=self.scene(p);before=p.evaluate('window.__lxqa.snap()');b=initial['rect'];width,height,dpr=initial['viewport']
  box=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['w']),math.ceil(b['y']+b['h'])]
  self.need(dpr==1 and 0<=box[0]<box[2]<=width and 0<=box[1]<box[3]<=initial['doc'][1],'overview exact document rectangle')
  canvas=Image.new('RGB',(box[2]-box[0],box[3]-box[1]));tiles=[];row=box[1]
  while row<box[3]:
   p.evaluate('(y)=>window.scrollTo(0,y)',min(row,max(0,initial['doc'][1]-height)));p.wait_for_timeout(50)
   pre=l.evaluate(witness);preScene=self.scene(p);preSnap=p.evaluate('window.__lxqa.snap()')
   full=p.screenshot(animations='disabled');im=Image.open(io.BytesIO(full)).convert('RGB');post=l.evaluate(witness);postScene=self.scene(p);postSnap=p.evaluate('window.__lxqa.snap()');ff=s.send('Page.getFrameTree')['frameTree']['frame']
   self.need(pre==post and preScene==postScene==scene and ff['id']==f['id'] and ff['loaderId']==f['loaderId'] and preSnap['raw']==postSnap['raw']==before['raw'] and preSnap['writes']==postSnap['writes']==before['writes'],'overview native stable tile bracket')
   self.need(all(pre[k]==initial[k] for k in initial if k!='scroll') and im.size==(width,height),'overview invariant actual layout')
   sx,sy=pre['scroll'];self.need(sx==0 and type(sy) is int and sy<=row<sy+height,'overview exact viewport row')
   end=min(box[3],sy+height);clip=[box[0],row-sy,box[2],end-sy];dest=[0,row-box[1]];canvas.paste(im.crop(clip),tuple(dest))
   h=SHA(full);file=f'overview-tile-{name}-{len(tiles):02d}-{h}.png';(self.out/file).write_bytes(full)
   tiles.append({'file':file,'sha256':h,'bitmap':list(im.size),'clip':clip,'dest':dest,'before':pre,'after':post,'beforeScene':preScene,'afterScene':postScene,'beforeState':preSnap,'afterState':postSnap,'frame':ff['id'],'loader':ff['loaderId']});row=end
  file=name+'.png';path=self.out/file;canvas.save(path)
  self.images.append({'name':name,'file':file,'bitmap':list(canvas.size),'sha256':SHA(path.read_bytes()),'kind':'text-overview','theme':initial['theme'],'viewport':initial['viewport'],'selector':selector,'elementBox':{'x':b['x'],'y':b['y'],'width':b['w'],'height':b['h']},'text':initial['text'],'documentBox':box,'initial':initial,'tiles':tiles,'native':{'page':n['id'],'frame':f['id'],'loader':f['loaderId'],'before':before,'scene':scene}})
 def narrow(self):
  roster=[('kicker','.head .kicker',1),('title','.head h1',1),('intro','.head p:not(.kicker)',1),('section-title','#source-title,#study-title',2),('model-field','#lx-field,#lx-feature,#lx-distance',3),('toolbar','#lx-current > .toolbar button,.visual-grid .toolbar button',22),('edit-label','.edit-grid label',5),('edit-select','.edit-grid select',5),('data-label','.data dt',7),('data-value','.data dd',7),('caption','.mask-grid figcaption',2),('chart-head','#lx-chart thead th',9),('chart-cell','#lx-rows td',36),('records-title','.records h2',1),('records-action','.records button',4),('records-description','.records p',1),('reference-title','.evidence h2',1),('reference-text','.evidence > p',3),('reference-head','.evidence th',3),('reference-cell','.evidence td',12),('footer','footer p',1)]
  for width in [390,768,1024]:
   p=self.page(self.context(self.raw('released'),width,844));self.ready(p)
   for theme in ['light','dark']:
    self.theme(p,theme);self.view(p,'stack');pref=f'{width}-{theme}'
    for label,selector in [('chart','#lx-chart'),('header','.head'),('controls','.visual-grid > section:nth-child(2)'),('records','.records'),('references','.evidence'),('footer','footer')]:self.overview(p,pref+'-'+label,selector)
    self.photo(p,pref+'-model')
    for role,selector,n in roster:
     self.need(p.locator(selector).count()==n,'role cardinality '+role)
     for i in range(n):self.role(p,width,theme,role,selector,i)
 def role(self,p,width,theme,role,selector,i):
  l=p.locator(selector).nth(i);l.scroll_into_view_if_needed();l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center'})");p.mouse.move(width-1,0);p.wait_for_timeout(40)
  script=r"""e=>{
   const b=e.getBoundingClientRect(),cs=getComputedStyle(e),body=getComputedStyle(document.body),norm=s=>s.trim().replace(/\s+/g,' '),members=[];
   const rgb=s=>s.match(/[\d.]+/g).map(Number).slice(0,3);
   const ink=n=>{let a=n.nodeType===3?n.parentElement:n,o=1;const color=rgb(getComputedStyle(a).color);for(let x=a;x;x=x.parentElement)o*=Number(getComputedStyle(x).opacity);const bg=rgb(body.backgroundColor);return color.map((v,i)=>Math.round(v*o+bg[i]*(1-o)))};
   const owner=(x,y)=>{const t=document.elementFromPoint(x,y);return {contained:!!t&&(t===e||e.contains(t)),tag:t?.tagName??null,id:t?.id??null,rootTag:e.tagName,rootId:e.id,roleOrdinal:[...document.querySelectorAll(SELECTOR)].indexOf(e)}};
   const add=(text,r,n,node,begin,end,kind)=>{const x=r.left,y=r.top,w=r.width,h=r.height;members.push({text,x,y,w,h,node,begin,end,kind,ink:ink(n),owner:owner(x+w/2,y+h/2)})};
   let text;
   if(e.tagName==='SELECT'){
    text=e.selectedOptions[0]?.textContent??'';const x=b.left+parseFloat(cs.paddingLeft),y=b.top+Math.max(2,(b.height-parseFloat(cs.fontSize)*1.25)/2);
    const cv=document.createElement('canvas'),g=cv.getContext('2d');g.font=cs.fontSize+' '+cs.fontFamily;const measured=g.measureText(text).width;
    add(text,{left:x,top:y,width:Math.min(measured+3,b.width-parseFloat(cs.paddingLeft)-parseFloat(cs.paddingRight)-15),height:parseFloat(cs.fontSize)*1.25},e,0,0,text.length,'native-select-band')
   }else{
    text=e.tagName==='LABEL'?[...e.childNodes].filter(n=>n.nodeType===3).map(n=>n.textContent).join(' '):e.innerText;
    const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let node=0;
    for(let n=walker.nextNode();n;n=walker.nextNode()){
     if(!n.textContent.trim()||n.parentElement.closest('select,option')||getComputedStyle(n.parentElement).display==='none')continue;
     const t=n.textContent;let i=0;
     while(i<t.length){const c=String.fromCodePoint(t.codePointAt(i));if(/\s/u.test(c)){i+=c.length;continue}
      const lig=t.slice(i).match(/^(ffi|ffl|ff|fi|fl)/),member=lig?lig[0]:c;const range=document.createRange();range.setStart(n,i);range.setEnd(n,i+member.length);
      const rects=[...range.getClientRects()].filter(x=>x.width>0&&x.height>0);
      if(rects.length===1)add(member,rects[0],n,node,i,i+member.length,'native-range');else for(let j=i;j<i+member.length;){const ch=String.fromCodePoint(t.codePointAt(j)),a=document.createRange();a.setStart(n,j);a.setEnd(n,j+ch.length);for(const r of a.getClientRects())if(r.width>0&&r.height>0)add(ch,r,n,node,j,j+ch.length,'native-range');j+=ch.length}
      i+=member.length
     }node++
    }
   }
   const t=e.closest('.tablewrap'),tb=t?.getBoundingClientRect();
   return {text:norm(text),font:cs.fontFamily,size:parseFloat(cs.fontSize),rect:{x:b.left,y:b.top,w:b.width,h:b.height},members,viewport:[innerWidth,innerHeight,devicePixelRatio],scroll:{x:scrollX,y:scrollY,doc:document.documentElement.scrollWidth,body:document.body.scrollWidth},theme:document.documentElement.dataset.theme,table:t?{x:tb.left,y:tb.top,w:tb.width,h:tb.height,left:t.scrollLeft,scrollWidth:t.scrollWidth,clientWidth:t.clientWidth}:null,identity:{tag:e.tagName,id:e.id,ordinal:[...document.querySelectorAll(SELECTOR)].indexOf(e),connected:e.isConnected,selected:e.getAttribute('aria-pressed'),disabled:!!e.disabled}};
  }"""
  script=script.replace('SELECTOR',json.dumps(selector));s,n=self.info(p);f=s.send('Page.getFrameTree')['frameTree']['frame']
  before=p.evaluate('window.__lxqa.snap()');scene=self.scene(p);d=l.evaluate(script)
  full=p.screenshot(animations='disabled');im=Image.open(io.BytesIO(full)).convert('RGB');h=SHA(full);fullName=f'role-composed-{width}-{theme}-{h}.png';fullPath=self.out/fullName
  if not fullPath.exists():fullPath.write_bytes(full)
  after=p.evaluate('window.__lxqa.snap()');afterScene=self.scene(p);afterD=l.evaluate(script);afterFrame=s.send('Page.getFrameTree')['frameTree']['frame']
  self.need(d==afterD and scene==afterScene and f['id']==afterFrame['id'] and f['loaderId']==afterFrame['loaderId'],'current native role stable screenshot bracket')
  b=d['rect'];clip=[max(0,math.floor(b['x'])),max(0,math.floor(b['y'])),min(im.width,math.ceil(b['x']+b['w'])),min(im.height,math.ceil(b['y']+b['h']))]
  if d['table']:
   t=d['table'];clip=[max(clip[0],math.floor(t['x'])),max(clip[1],math.floor(t['y'])),min(clip[2],math.ceil(t['x']+t['w'])),min(clip[3],math.ceil(t['y']+t['h']))]
  self.need(clip[2]>clip[0] and clip[3]>clip[1] and im.size==(width,844),'native composed role clip')
  crop=im.crop(clip);name=f'role-{width}-{theme}-{role}-{i:02d}.png';path=self.out/name;crop.save(path)
  d.update({'role':role,'selector':selector,'ordinal':i,'width':width,'mode':theme,'file':name,'bitmap':list(crop.size),'sha256':SHA(path.read_bytes()),'composed':{'file':fullName,'sha256':h,'bitmap':list(im.size),'clip':clip},'native':{'page':n['id'],'loader':f['loaderId'],'frame':f['id'],'before':before,'after':after,'scene':scene}})
  self.roles.append(d);self.need(d['text'] and d['members'] and all(q['owner']['contained'] for q in d['members']),'native role member ownership '+name)
 def finish(self,error):
  try:
   for p,s,n in self.pages:self.flush(p)
   with urllib.request.urlopen(self.origin+'/vendor/three/OrbitControls.js',timeout=10) as response:
    b=response.read();orbit={'url':response.geturl(),'status':response.status,'bytes':len(b),'sha256':SHA(b),'bom':b[:3].hex()}
  except Exception as e:self.errors.append('transport '+str(e));orbit=None
  for name,obj in [('status.json',{'case':self.a.case,'revision':self.a.revision,'error':error,'pageerrors':self.errors}),('snapshots.json',self.snapshots),('raws.json',self.raws),('images.json',self.images),('rays.json',self.rays),('roles.json',self.roles),('transport.json',[{k:v for k,v in n.items() if k!='live'} for _,_,n in self.pages]),('orbit-server.json',orbit)]:
   (self.out/name).write_text(json.dumps(obj,indent=2)+'\n')
def main():
 p=argparse.ArgumentParser();p.add_argument('--case',choices=CASES,required=True)
 for k in ['dist','out','chrome','seeds','pins','revision']:p.add_argument('--'+k,required=True)
 a=p.parse_args();root=pathlib.Path(a.dist).resolve();server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *x,**k:Handler(*x,directory=str(root),**k));threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as w:
  b=w.chromium.launch(executable_path=a.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);q=QA(a,b,f'http://127.0.0.1:{server.server_port}');error=None
  try:getattr(q,a.case)()
  except Exception:error=traceback.format_exc();print(error,flush=True)
  finally:q.finish(error);b.close();server.shutdown()
  if error or q.errors:raise SystemExit(1)
if __name__=='__main__':main()
