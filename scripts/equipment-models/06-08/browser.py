import argparse,base64,hashlib,http.server,io,json,math,pathlib,threading,urllib.parse,traceback
from playwright.sync_api import sync_playwright
from PIL import Image
KEY='bts.equipment.06-08.synthetic.v1'
ROUTE='/simulations/equipment/06-08/simulator/'
REGISTER='/simulations/equipment/06-08/'
CASES=('normal','pointer','authority','consent','gl','lifecycle','visual','narrow_320','narrow_390','narrow_768')
PEER=b'<!doctype html><meta charset="utf-8"><title>Flow EZ QA peer</title><p>Native storage peer only.</p>'
SHA=lambda b:hashlib.sha256(b).hexdigest()
INITIAL={'schema':'bts.flowez.synthetic.v1','revision':0,'profile':'reachable','mode':'flow','sensor':True,'target':.2,'pressure':1}
def canonical(x):return json.dumps(x,separators=(',',':'),ensure_ascii=False)
def changed(**k):return canonical(INITIAL|k)
def need(x,m='assertion'):
 if not x:raise AssertionError(m)
def stable_scene(s):return {k:v for k,v in s.items() if k not in ('renderOrdinal','renderStartOrdinal','clearReceipt')}
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  if urllib.parse.urlsplit(self.path).path=='/qa-peer.html':
   self.send_response(200);self.send_header('Content-Type','text/html');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  return super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True);self.dist=pathlib.Path(a.dist).resolve()
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.pages=[];self.contexts=[];self.actions=[];self.snaps=[];self.photos=[];self.rays=[];self.files=[];self.downloads=[];self.roles=[];self.pointerStages=[];self.layoutChecks=[];self.chooserCancels=[];self.captureDiagnostics=[];self.errors=[]
 def context(self,width=1440,height=1000,touch=False,theme='light'):
  c=self.b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True,has_touch=touch,color_scheme=theme);self.contexts.append(c);return c
 def page(self,c,label,route=ROUTE,aba=False,denied=False):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps({'key':KEY,'aba':aba,'denied':denied})+')');s=c.new_cdp_session(p)
  n={'id':len(self.pages),'label':label,'origin':self.origin,'requests':{},'responses':{},'finished':{},'failed':[],'bodies':{},'documents':[],'pagehide':[]}
  self.pages.append((p,s,n));s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':20000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  def request(e):
   need('redirectResponse' not in e,'unexpected redirect');n['requests'][e['requestId']]={'url':e['request']['url'],'method':e['request']['method'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type'),'initiator':e.get('initiator')}
  s.on('Network.requestWillBeSent',request);s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:{'url':e['response']['url'],'status':e['response']['status'],'loader':e.get('loaderId'),'frame':e.get('frameId'),'type':e.get('type')}}));s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:e['encodedDataLength']}));s.on('Network.loadingFailed',lambda e:n['failed'].append(e));p.on('pageerror',lambda e:self.errors.append(str(e)));p.on('console',lambda e:n['pagehide'].append(json.loads(e.text.removeprefix('FEZ-QA-PAGEHIDE '))) if e.text.startswith('FEZ-QA-PAGEHIDE ') else None)
  p.goto(self.origin+route,wait_until='load',timeout=60000);return p
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def frame(self,p):return self.info(p)[0].send('Page.getFrameTree')['frameTree']['frame']
 def evaluate(self,p,e):return json.loads(p.evaluate('async()=>JSON.stringify(await ('+e+'))'))
 def snap(self,p,name):
  f=self.frame(p);n=self.info(p)[1];x=self.evaluate(p,'__fezqa.snap()');x.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId']);self.snaps.append(x);return x
 def center(self,l):
  l.evaluate("e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
 def layout_check(self,p,name):
  a=self.snap(p,name)
  rows=p.evaluate("""()=>{const path=e=>{const a=[];for(let x=e;x.parentElement;x=x.parentElement)a.unshift([...x.parentElement.children].indexOf(x));return a};const rect=e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]};const root=Math.min(document.documentElement.clientWidth,document.body.clientWidth);return [...document.querySelectorAll('*')].map(e=>{const b=rect(e),s=getComputedStyle(e);let clip=null;for(let q=e.parentElement;q;q=q.parentElement){const z=getComputedStyle(q);if(['auto','scroll','hidden','clip'].includes(z.overflowX)){clip={path:path(q),id:q.id,overflowX:z.overflowX,rect:rect(q)};break}}return{path:path(e),id:e.id,tag:e.tagName,classes:e.getAttribute('class')||'',visible:!!e.getClientRects().length,rect:b,client:e.clientWidth,scroll:e.scrollWidth,overflowX:s.overflowX,minWidth:s.minWidth,maxWidth:s.maxWidth,display:s.display,clip,exceeds:b[0]<0||b[2]>root,ownOverflow:e.scrollWidth>e.clientWidth}})}""")
  b=self.snap(p,name+':after');self.layoutChecks.append({'name':name,'before':a,'after':b,'nodes':rows})
  q=a['layout'];need(q['docScroll']<=q['docClient'] and q['bodyScroll']<=q['bodyClient'] and q['scrollX']==0,'page horizontal overflow against actual scrollbar-reduced client; retained DOM census '+name)
 def flush(self,p,depart=False):
  p.wait_for_load_state('networkidle',timeout=20000);p.evaluate('()=>document.fonts.ready.then(()=>true)');p.wait_for_timeout(150);s,n=self.info(p);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId'] for x in n['documents']):return
  for i,row in n['requests'].items():
   if i in n['bodies'] or i not in n['responses']:continue
   u=urllib.parse.urlsplit(row['url']);icon=u.path in ('/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest') and row['type'] in ('Other','Image','Manifest')
   if (row['loader']!=f['loaderId'] or row['frame']!=f['id']) and not icon:continue
   if not row['url'].startswith(self.origin+'/'):continue
   path=urllib.parse.urlsplit(row['url']).path;path=path+'index.html' if path.endswith('/') else path
   if path=='/qa-peer.html':expected=PEER
   else:
    dest=(self.dist/path.lstrip('/')).resolve();need(dest.is_relative_to(self.dist),'escaped path')
    if not dest.is_file():continue
    expected=dest.read_bytes()
   try:
    q=s.send('Network.getResponseBody',{'requestId':i});actual=base64.b64decode(q['body']) if q['base64Encoded'] else q['body'].encode('utf-8')
    n['bodies'][i]={'path':path,'bytes':len(actual),'sha256':SHA(actual),'expectedBytes':len(expected),'expectedSha256':SHA(expected),'representation':'base64' if q['base64Encoded'] else 'text'}
   except Exception as e:n['bodies'][i]={'path':path,'error':str(e)}
  p.evaluate('()=>__fezqa.blobSettled()')
  n['documents'].append({'frame':f,'evidence':self.evaluate(p,'__fezqa.evidence()'),'requestIds':[i for i,row in n['requests'].items() if row['loader']==f['loaderId'] and row['frame']==f['id']],'departing':depart})
  if depart:p.evaluate('()=>__fezqa.armPagehide()')
 def ready(self,p,writer=True):
  p.wait_for_function("()=>document.getElementById('fez-asset')?.textContent.includes('3D asset loaded')&&(__fezqa.draws['fez-h-model']??0)>0&&__fezqa.snap().authority==="+str(writer).lower(),timeout=60000)
 def loc(self,p,id):return p.locator('#fez-h-'+id)
 def click(self,p,id):l=self.loc(p,id);need(l.is_enabled(),'disabled '+id);l.click()
 def wait_writes(self,p,n):p.wait_for_function('n=>__fezqa.writes.length===n',arg=n,timeout=12000)
 def action(self,p,name,id,value=None):
  a=self.snap(p,name+':before');l=self.loc(p,id);need(l.is_enabled(),'inactive control')
  if id in ('profile','mode'):
   l.focus();prev=a['selected'][id]['index'];values=['reachable','limited','alternate'] if id=='profile' else ['flow','pressure'];nxt=values.index(value);need(abs(prev-nxt)==1,'native closed selection single-step only');l.press('ArrowDown' if nxt>prev else 'ArrowUp')
  elif id=='sensor':l.click()
  elif id in ('target','pressure'):l.fill(str(value));l.press('Tab')
  else:l.click()
  self.wait_writes(p,a['writes']+1);b=self.snap(p,name+':after');self.actions.append({'name':name,'id':id,'value':value,'before':a,'after':b});return b
 def theme(self,p,t):
  if (p.locator('html').get_attribute('data-theme') or 'light')!=t:p.locator('[data-theme-toggle]').click()
  p.wait_for_function('t=>document.documentElement.dataset.theme===t',arg=t)
 def scene(self,p,id):return self.evaluate(p,'__fezqa.scene('+json.dumps(id)+')')
 def photo(self,p,name,id='fez-h-model'):
  l=p.locator('#'+id);self.center(l);p.wait_for_timeout(200);s=self.scene(p,id);a=self.snap(p,name+':before');box=l.bounding_box();vw=p.viewport_size
  diag={'kind':'photo','name':name,'id':id,'before':a,'scene':s,'locatorBox':box,'viewport':vw,'crop':None};self.captureDiagnostics.append(diag)
  need(s and s['id']==id,'live scene missing');need(box and box['x']>=0 and box['y']>=0,'canvas off viewport')
  # Native viewport screenshot, then integer interior crop avoids element-screenshot reflow.
  x0=math.ceil(box['x']);y0=math.ceil(box['y']);x1=math.floor(box['x']+box['width']);y1=math.floor(box['y']+box['height']);diag['crop']=[x0,y0,x1,y1];need(box['x']+box['width']<=min(a['layout']['docClient'],a['layout']['bodyClient']) and box['y']+box['height']<=vw['height'] and x1<=min(a['layout']['docClient'],a['layout']['bodyClient']) and y1<=vw['height'],'canvas clipped by actual client')
  screen=p.screenshot(animations='disabled');full=Image.open(io.BytesIO(screen)).convert('RGB');im=full.crop((x0,y0,x1,y1));f=self.out/(name+'.png');im.save(f);com=self.out/(name+'-compositor.png');com.write_bytes(screen)
  samples=p.evaluate("""async ({id,x0,y0,w,h})=>{const out=[];for(const yy of [.08,.185,.29,.395,.5,.605,.71,.815,.92])for(const xx of [.08,.185,.29,.395,.5,.605,.71,.815,.92]){const px=Math.round(xx*(w-1)),py=Math.round(yy*(h-1)),x=x0+px+.5,y=y0+py+.5;out.push({px,py,x,y,owner:document.elementFromPoint(x,y)?.id??null,hit:await __fezqa.hitAt(id,x,y)})}return out}""",{'id':id,'x0':x0,'y0':y0,'w':im.width,'h':im.height})
  for q in samples:q['rgb']=list(im.getpixel((q['px'],q['py'])))
  z=self.scene(p,id);b=self.snap(p,name+':after');need(a['raw']==b['raw'] and a['writes']==b['writes'] and stable_scene(s)==stable_scene(z),'screenshot source drift')
  self.photos.append({'name':name,'id':id,'png':f.name,'compositor':com.name,'sha':SHA(f.read_bytes()),'compositorSha':SHA(screen),'crop':[x0,y0,x1,y1],'bitmap':list(im.size),'before':a,'after':b,'scene':s,'afterScene':z,'samples':samples})
 def ray(self,p,name,key,kind='mouse'):
  l=p.locator('#fez-h-model');self.center(l);p.wait_for_timeout(150);x=-1.11+['reachable','limited','alternate','zero'].index(key)*.74
  h=p.evaluate("""async x=>{const [a,b]=await __fezqa.project('fez-h-model',[x,.114,.65]);for(const [dx,dy]of [[0,0],[1,0],[-1,0],[0,1],[0,-1]]){const xx=a+dx,yy=b+dy,hit=await __fezqa.hitAt('fez-h-model',xx,yy);if(hit?.action&&document.elementFromPoint(xx,yy)?.id==='fez-h-model')return{x:xx,y:yy,hit}}return null}""",x);need(h,'key ray unavailable')
  s=self.scene(p,'fez-h-model');a=self.snap(p,name+':before')
  if kind=='mouse':p.mouse.click(h['x'],h['y'])
  elif kind=='touch':p.touchscreen.tap(h['x'],h['y'])
  else:
   cdp=self.info(p)[0];cdp.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':h['x'],'y':h['y'],'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'});cdp.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':h['x'],'y':h['y'],'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  self.wait_writes(p,a['writes']+1);afterScene=self.scene(p,'fez-h-model');b=self.snap(p,name+':after');native=p.evaluate("""async ({a,b,kind})=>{const ev=__fezqa.events.filter(e=>a<e.ordinal&&e.ordinal<=b&&e.trusted&&e.id==='fez-h-model'&&e.pointerType===kind&&['pointerdown','pointerup'].includes(e.type));return await Promise.all(ev.map(async e=>({type:e.type,ordinal:e.ordinal,x:e.x,y:e.y,hit:await __fezqa.hitAt('fez-h-model',e.x,e.y)})))}""",{'a':a['ordinal'],'b':b['ordinal'],'kind':kind});self.rays.append({'name':name,'key':key,'kind':kind,'scene':s,'before':a,'after':b,'nativePoints':native,'afterScene':afterScene,**h})
 def file(self,p,name,data,defer=False):
  f=self.out/name;f.write_bytes(data if isinstance(data,bytes) else data.encode());a=self.snap(p,'file:'+name+':before')
  if defer:p.evaluate('n=>__fezqa.gates[n]="arm"',name)
  with p.expect_file_chooser() as evt:self.click(p,'file')
  chooser=evt.value;need(chooser.element.evaluate("e=>e===document.getElementById('fez-h-file')&&e.ownerDocument===document&&e.isConnected"),'wrong chooser');chooser.set_files(str(f.resolve()))
  if defer:p.wait_for_function('n=>typeof __fezqa.gates[n]?.resolve==="function"',arg=name)
  else:p.wait_for_function('n=>__fezqa.files.some(x=>x.name===n&&x.delivered)',arg=name)
  self.files.append({'name':name,'sha':SHA(f.read_bytes()),'bytes':f.stat().st_size,'before':a,'after':self.snap(p,'file:'+name+':after'),'deferred':defer})
 def deliver(self,p,name,reject=False):p.evaluate('([n,r])=>__fezqa.release(n,r)',[name,reject]);p.wait_for_function('n=>__fezqa.files.some(x=>x.name===n&&x.delivered)',arg=name);p.wait_for_timeout(120);return self.snap(p,'deliver:'+name)
 def export(self,p):
  a=self.snap(p,'export:before')
  with p.expect_download() as evt:self.click(p,'save')
  d=evt.value;f=self.out/'exported.json';d.save_as(f);p.wait_for_timeout(1650);self.downloads.append({'name':f.name,'sha':SHA(f.read_bytes()),'bytes':f.stat().st_size,'suggested':d.suggested_filename,'url':d.url,'before':a,'after':self.snap(p,'export:after')})
 def normal(self):
  p=self.page(self.context(),'normal',REGISTER);need(p.locator('a[href="'+ROUTE+'"]').count()>0,'register route link absent');self.flush(p,depart=True);p.locator('a[href="'+ROUTE+'"]').first.click();p.wait_for_load_state('load');self.ready(p)
  self.snap(p,'initial');self.photo(p,'original-before','fez-model');self.photo(p,'hydraulic-before')
  p.locator('#fez-frame').select_option('narrow');need('X −2 mm per side' in p.locator('#fez-result').inner_text(),'old comparison changed')
  self.action(p,'limited','profile','limited');self.action(p,'sensor-off','sensor');self.action(p,'pressure','pressure',.45);self.action(p,'zero','zero');self.action(p,'sensor-on','sensor');self.action(p,'flow','mode','flow');self.action(p,'target','target',.1);self.action(p,'alternate','profile','alternate');self.export(p);self.photo(p,'hydraulic-after')
  self.flush(p,depart=True);p.reload(wait_until='load');self.ready(p);self.snap(p,'reload')
 def pointer(self):
  p=self.page(self.context(),'pointer');self.ready(p);self.ray(p,'mouse-limited','limited');self.ray(p,'pen-alternate','alternate','pen');self.photo(p,'pointer-model')
  # Trusted orbit drag must not commit. The subsequent genuine same-ID unheld pen move must not rotate further.
  l=p.locator('#fez-h-model');self.center(l);p.wait_for_timeout(150);b=l.bounding_box();x=b['x']+b['width']*.5;y=b['y']+b['height']*.5
  preDrag=self.scene(p,'fez-h-model');a=self.snap(p,'drag:before');p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+45,y+20,steps=5);p.mouse.up();p.wait_for_timeout(150);postDrag=self.scene(p,'fez-h-model');z=self.snap(p,'drag:after');self.pointerStages.append({'name':'drag','before':a,'after':z,'scene':preDrag,'afterScene':postDrag,'planned':{'from':[x,y],'to':[x+45,y+20],'steps':5}});need(a['raw']==z['raw'] and a['writes']==z['writes'] and preDrag['camera']!=postDrag['camera'],'uncontaminated native held drag must move camera without write')
  cdp=self.info(p)[0];penStart=self.snap(p,'unheld-pen:start');cdp.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'});pre=self.scene(p,'fez-h-model');n=self.snap(p,'unheld-pen:before');cdp.send('Input.dispatchMouseEvent',{'type':'mouseMoved','x':x+25,'y':y+10,'button':'none','buttons':0,'pointerType':'pen'});after=self.scene(p,'fez-h-model');v=self.snap(p,'unheld-pen:after');self.pointerStages.append({'name':'unheld-pen','start':penStart,'before':n,'after':v,'scene':pre,'afterScene':after});need(pre['camera']==after['camera'] and n['raw']==v['raw'] and n['writes']==v['writes'],'unheld pen movement or write');cdp.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':x+25,'y':y+10,'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  t=self.page(self.context(touch=True),'touch');self.ready(t);self.ray(t,'touch-zero','zero','touch')
 def authority(self):
  c=self.context();p=self.page(c,'owner',aba=True);self.ready(p);self.action(p,'owner-reset','reset');a=self.snap(p,'owner-A')
  contender=self.page(c,'contender');self.ready(contender,False);contender.wait_for_function('()=>__fezqa.leases.some(x=>x.granted===false&&x.released)');self.snap(contender,'contender-denied');
  peer=self.page(c,'peer','/qa-peer.html');p.bring_to_front();p.evaluate('v=>__fezqa.restoreRaw=v',a['raw'])
  b=changed(revision=2,profile='limited',target=.9);peer.evaluate('v=>__fezqa.externalWrite(v)',b);p.wait_for_function('()=>!__fezqa.snap().authority&&__fezqa.leases.some(x=>x.released)')
  x=self.snap(p,'owner-retired');need(x['raw']==a['raw'],'controlled ABA failed');p.evaluate("()=>document.getElementById('fez-h-reset').click()");self.snap(p,'owner-sticky')
  contender.bring_to_front();contender.wait_for_function('()=>__fezqa.snap().raw===null || !__fezqa.snap().authority');self.click(contender,'claim');self.ready(contender);self.action(contender,'successor-write','reset')
  self.snap(p,'owner-after-successor');denied=self.page(self.context(),'storage-denied',denied=True);self.ready(denied,False);denied.wait_for_function('()=>__fezqa.denials.length>0&&__fezqa.leases.some(x=>x.released)');self.snap(denied,'storage-denied')
 def consent(self):
  p=self.page(self.context(),'consent');self.ready(p);a=changed(profile='limited',target=.9);b=changed(profile='alternate')
  self.file(p,'A.json',a,True);self.file(p,'B.json',b,True);self.deliver(p,'B.json');p.wait_for_function('()=>__fezqa.snap().modal');self.snap(p,'B-modal')
  self.deliver(p,'A.json',True);self.snap(p,'B-stale-reject');self.click(p,'accept');self.wait_writes(p,1);self.snap(p,'B-accepted')
  self.file(p,'cancel-prior.json',a,True)
  cdp,_=self.info(p);before=self.snap(p,'native-chooser-cancel:before')
  params={'enabled':True,'cancel':True};enable=cdp.send('Page.setInterceptFileChooserDialog',params)
  try:
   self.click(p,'file');p.wait_for_function("n=>__fezqa.events.some(x=>x.ordinal>n&&x.type==='cancel'&&x.id==='fez-h-file'&&x.trusted)",arg=before['ordinal'],timeout=12000)
   after=self.snap(p,'native-chooser-cancel:after')
  finally:disable=cdp.send('Page.setInterceptFileChooserDialog',{'enabled':False})
  self.chooserCancels.append({'before':before,'after':after,'method':'Page.setInterceptFileChooserDialog','enable':params,'enableResult':enable,'disable':{'enabled':False},'disableResult':disable})
  self.deliver(p,'cancel-prior.json');need(not self.snap(p,'chooser-cancel')['modal'],'canceled read reopened consent')
  for name,data in [('bom.json',b'\xef\xbb\xbf'+a.encode()),('malformed.json',b'\xff'),('enum.json',changed(profile=['limited'])),('duplicate.json',a.replace('"revision":0','"revision":0,"revision":0'))]:
   self.file(p,name,data);p.wait_for_function("()=>__fezqa.snap().status?.startsWith('Import refused:')");need(not self.snap(p,'refused:'+name)['modal'],'invalid imported')
  self.file(p,'valid.json',a);p.wait_for_function('()=>__fezqa.snap().modal');self.snap(p,'valid-modal');self.click(p,'accept');self.wait_writes(p,2);self.snap(p,'valid-accepted')
 def gl(self):
  p=self.page(self.context(),'gl');self.ready(p);self.action(p,'gl-limited','profile','limited');self.photo(p,'gl-before')
  p.evaluate("()=>document.getElementById('fez-h-model').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))");need(self.snap(p,'untrusted-loss')['authority'],'false loss parked writer')
  p.evaluate("()=>document.getElementById('fez-h-model').dispatchEvent(new Event('webglcontextrestored',{cancelable:true}))");need(self.snap(p,'untrusted-restore')['authority'],'false restore parked writer')
  self.action(p,'gl-after-counterfeit-reset','reset');a=self.snap(p,'gl-base')
  chooser=[];downloads=[];p.on('filechooser',lambda e:chooser.append(e));p.on('download',lambda e:downloads.append(e))
  for key in ('reset','save','file'):
   p.evaluate('id=>__fezqa.arm(id)','fez-h-'+key);self.snap(p,'arm-'+key+':before');self.click(p,key)
   p.wait_for_function("id=>__fezqa.graphicsArms.some(x=>x.id===id&&x.post)",arg='fez-h-'+key);p.wait_for_function('()=>__fezqa.snap().lost===true&&!__fezqa.snap().authority');self.snap(p,'arm-'+key+':held')
   if key=='reset':
    self.snap(p,'gl-held');p.set_viewport_size({'width':320,'height':844});p.wait_for_timeout(150);self.snap(p,'gl-held-resized')
   p.evaluate('()=>__fezqa.restore()');p.wait_for_function('()=>__fezqa.snap().lost===false&&__fezqa.snap().authority',timeout=20000)
   self.snap(p,'arm-'+key+':restored')
   if key=='reset':self.layout_check(p,'gl-restored-layout');self.photo(p,'gl-restored');self.snap(p,'gl-restored-state')
  need(not chooser and not downloads,'native pre-event loss produced chooser/download');self.action(p,'gl-resumed','reset')
  z=self.page(self.context(),'gl-stale');self.ready(z);self.action(z,'gl-stale-reset','reset');v=self.snap(z,'gl-stale-base')
  z.evaluate('()=>__fezqa.loss()');z.wait_for_function('()=>__fezqa.snap().lost===true&&!__fezqa.snap().authority');self.snap(z,'gl-stale-held')
  z.evaluate('v=>__fezqa.driftOnRestore(v)',changed(revision=2,profile='limited',target=.9));z.evaluate('()=>__fezqa.restore()')
  z.wait_for_function('()=>__fezqa.snap().lost===false&&!__fezqa.snap().authority&&__fezqa.leases.some(x=>x.released)',timeout=20000);self.snap(z,'gl-stale-retired')
 def lifecycle(self):
  c=self.context();p=self.page(c,'departing');self.ready(p);self.action(p,'depart-reset','reset')
  p.evaluate("()=>__fezqa.lockState('source-before-departure')");self.snap(p,'source-before-departure');self.flush(p,depart=True)
  p.goto(self.origin+'/qa-peer.html',wait_until='load');p.evaluate("()=>__fezqa.lockState('peer-after-departure')");self.snap(p,'peer-after-departure');self.flush(p,depart=True)
  p.goto(self.origin+ROUTE,wait_until='load');self.ready(p);p.evaluate("()=>__fezqa.lockState('source-after-departure')");self.snap(p,'after-pagehide');self.action(p,'after-pagehide-reset','reset')
 def visual(self):
  p=self.page(self.context(),'visual');self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme);self.photo(p,'original-'+theme,'fez-model');self.photo(p,'network-'+theme);self.capture_roles(p,theme)
 def narrow(self,w):
  p=self.page(self.context(w,1000),'narrow');self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme);self.layout_check(p,'narrow-layout-'+theme);self.capture_roles(p,theme);self.photo(p,'network-'+theme)
 def native_chart_style(self,l):
  return l.evaluate("""e=>{const box=x=>{const r=x.getBoundingClientRect();return[r.left,r.top,r.right,r.bottom]},bbox=x=>{const r=x.getBBox();return[r.x,r.y,r.width,r.height]},matrix=x=>{const m=x.getScreenCTM();return[m.a,m.b,m.c,m.d,m.e,m.f]};const g=e.querySelector(':scope > g'),labels=[...g.querySelectorAll(':scope > text')],media=matchMedia('(max-width: 480px)').matches,rules=[];const visit=(sheet,rs,parents)=>{for(const rule of rs){if(rule instanceof CSSMediaRule)visit(sheet,rule.cssRules,[...parents,rule.conditionText]);else if(rule instanceof CSSStyleRule&&rule.selectorText.includes('.fez-h-chart')&&rule.style.getPropertyValue('font-size')){const n=sheet.ownerNode;rules.push({selector:rule.selectorText,size:rule.style.getPropertyValue('font-size'),priority:rule.style.getPropertyPriority('font-size'),media:parents,sheetDisabled:sheet.disabled,sheetMedia:sheet.media.mediaText,active:!sheet.disabled&&(!sheet.media.mediaText||matchMedia(sheet.media.mediaText).matches)&&parents.every(q=>matchMedia(q).matches),matches:labels.map(t=>t.matches(rule.selectorText)),sheetHref:sheet.href,ownerTag:n?.tagName??null,ownerHref:n?.getAttribute('href')??null,inlineCss:sheet.href===null&&n?.tagName==='STYLE'?n.textContent:null})}else if(rule.cssRules)visit(sheet,rule.cssRules,[...parents,'other:'+rule.constructor.name])}};for(const sheet of document.styleSheets){try{visit(sheet,sheet.cssRules,[])}catch(ex){if(ex.name!=='SecurityError')throw ex}}const vb=e.viewBox.baseVal;return{className:e.getAttribute('class'),viewBox:[vb.x,vb.y,vb.width,vb.height],box:box(e),matrix:matrix(e),viewport:[innerWidth,innerHeight,devicePixelRatio],media,groupTag:g.tagName,groupFont:g.getAttribute('font-size'),groupComputed:getComputedStyle(g).fontSize,labels:labels.map(t=>{const s=getComputedStyle(t),n=t.firstChild,ranges=[];for(let i=0;i<n.length;i++){const r=document.createRange();r.setStart(n,i);r.setEnd(n,i+1);const q=r.getBoundingClientRect();ranges.push({ch:n.data[i],offset:i,rect:[q.left,q.top,q.right,q.bottom]})}return{tag:t.tagName,parent:t.parentElement.tagName,x:t.getAttribute('x'),y:t.getAttribute('y'),text:t.textContent,ownFont:t.getAttribute('font-size'),inlineFont:t.style.fontSize,size:s.fontSize,font:s.fontFamily,weight:s.fontWeight,style:s.fontStyle,letterSpacing:s.letterSpacing,textAnchor:s.textAnchor,box:box(t),bbox:bbox(t),matrix:matrix(t),ranges}}),rules}}""")
 def capture_roles(self,p,theme):
  p.evaluate('()=>document.fonts.ready.then(()=>true)')
  # Native viewport crop of exact text owner and DOM Range members; no element screenshot reflow.
  selectors=['#fez-hydraulic h3','#fez-hydraulic > p','#fez-hydraulic .fez-h-grid > div:first-child > p','#fez-hydraulic h4','#fez-hydraulic legend','#fez-hydraulic label','#fez-hydraulic button','#fez-h-authority','#fez-h-status','#fez-h-reading','#fez-hydraulic summary','#fez-hydraulic svg']
  for i,sel in enumerate(selectors):
   for j,l in enumerate(p.locator(sel).all()):
    if not l.is_visible():continue
    self.center(l);p.wait_for_timeout(100);name=f'role-{theme}-{i}-{j}';sceneBefore=self.scene(p,'fez-h-model');before=self.snap(p,name+':before')
    rec=l.evaluate("""e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);const members=[],walk=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(let n; n=walk.nextNode();){const p=n.parentElement;if(!p||p.closest('select,option,input')||!p.getClientRects().length)continue;const cs=getComputedStyle(p);let bg=p;while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;const back=bg?getComputedStyle(bg).backgroundColor:'rgb(255, 255, 255)';for(let k=0;k<n.length;k++){const offset=k;let ch=n.data[k];if(/\s/.test(ch))continue;for(const cl of ['ffi','ffl','ff','fi','fl'])if(n.data.startsWith(cl,k)){ch=cl;break}const r=document.createRange();r.setStart(n,k);r.setEnd(n,k+ch.length);k+=ch.length-1;const a=r.getBoundingClientRect();if(a.width<=0||a.height<=0)continue;const path=[];for(let n0=n;n0!==e;n0=n0.parentNode)path.unshift([...n0.parentNode.childNodes].indexOf(n0));members.push({ch,path,offset,rect:[a.left,a.top,a.right,a.bottom],owner:p.tagName,color:cs.color,font:cs.fontFamily,size:cs.fontSize,weight:cs.fontWeight,style:cs.fontStyle,background:back,layers:(()=>{let q=p,out=[];while(q){const z=getComputedStyle(q);out.push({tag:q.tagName,id:q.id,background:z.backgroundColor,opacity:z.opacity,disabled:q.matches(':disabled')});q=q.parentElement}return out})(),contained:e.contains(p),ownerHit:(()=>{const hit=document.elementFromPoint((a.left+a.right)/2,(a.top+a.bottom)/2);return !!hit&&(hit===p||p.contains(hit)||e===hit||e.contains(hit))})()})}}const select=e.querySelector('select');const control=select?(()=>{const r=select.getBoundingClientRect(),s=getComputedStyle(select);let q=select,layers=[];while(q){const z=getComputedStyle(q);layers.push({tag:q.tagName,id:q.id,background:z.backgroundColor,opacity:z.opacity,disabled:q.matches(':disabled')});q=q.parentElement}return{id:select.id,owner:'SELECT',value:select.value,text:select.selectedOptions[0]?.textContent,index:select.selectedIndex,rect:[r.left,r.top,r.right,r.bottom],font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,style:s.fontStyle,color:s.color,layers,ownerHit:document.elementFromPoint((r.left+r.right)/2,(r.top+r.bottom)/2)===select}})():null;return{text:e.innerText??e.textContent,members,control,box:[b.left,b.top,b.right,b.bottom],color:s.color,font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,background:s.backgroundColor,tag:e.tagName,id:e.id,visible:!!e.getClientRects().length,fontFaces:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style}))}}""")
    chartStyle=self.native_chart_style(l) if i==11 else None
    diag={'kind':'role','name':name,'theme':theme,'selector':sel,'index':j,'before':before,'scene':sceneBefore,'owner':rec,'viewport':p.viewport_size,'crop':None,'chartStyle':chartStyle,'chartStyleAfter':None};self.captureDiagnostics.append(diag)
    box=rec['box'];rects=[m['rect']for m in rec['members']];need(rects,'native role has no visible Range members')
    x0=min(math.ceil(box[0]),*(math.floor(r[0])for r in rects));y0=min(math.ceil(box[1]),*(math.floor(r[1])for r in rects));x1=max(math.floor(box[2]),*(math.ceil(r[2])for r in rects));y1=max(math.floor(box[3]),*(math.ceil(r[3])for r in rects));vw=p.viewport_size;diag['crop']=[x0,y0,x1,y1]
    need(0<=rec['box'][0]<rec['box'][2]<=min(before['layout']['docClient'],before['layout']['bodyClient']) and 0<=rec['box'][1]<rec['box'][3]<=vw['height'] and 0<=x0<x1<=min(before['layout']['docClient'],before['layout']['bodyClient']) and 0<=y0<y1<=vw['height'],'clipped text owner against actual client '+sel)
    screen=p.screenshot(animations='disabled');img=Image.open(io.BytesIO(screen)).convert('RGB');comp=self.out/(name+'-compositor.png');comp.write_bytes(screen);crop=self.out/(name+'.png');img.crop((x0,y0,x1,y1)).save(crop)
    after=l.evaluate("e=>{const b=e.getBoundingClientRect();return[b.left,b.top,b.right,b.bottom]}");need(after==rec['box'],'role reflow');sceneAfter=self.scene(p,'fez-h-model');post=self.snap(p,name+':after');need(before['raw']==post['raw'] and before['writes']==post['writes'] and stable_scene(sceneBefore)==stable_scene(sceneAfter),'role model conservation')
    chartAfter=self.native_chart_style(l) if i==11 else None;diag['chartStyleAfter']=chartAfter;need(chartStyle==chartAfter,'native chart computed style/geometry changed during role capture')
    self.roles.append({'name':name,'theme':theme,'selector':sel,'index':j,'owner':rec,'before':before,'after':post,'scene':sceneBefore,'afterScene':sceneAfter,'crop':[x0,y0,x1,y1],'png':crop.name,'compositor':comp.name,'sha':SHA(crop.read_bytes()),'compositorSha':SHA(screen),'chartStyle':chartStyle,'chartStyleAfter':chartAfter})
 def run(self):
  if self.a.case.startswith('narrow_'):self.narrow(int(self.a.case.split('_')[1]))
  else:getattr(self,self.a.case)()
 def finalize(self,err):
  for p,s,n in self.pages:
   try:self.flush(p)
   except Exception as e:self.errors.append('flush '+str(e))
  result={'case':self.a.case,'error':err,'pageErrors':self.errors,'pages':[n for p,s,n in self.pages],'actions':self.actions,'snapshots':self.snaps,'photos':self.photos,'rays':self.rays,'files':self.files,'downloads':self.downloads,'roles':self.roles,'pointerStages':self.pointerStages,'layoutChecks':self.layoutChecks,'chooserCancels':self.chooserCancels,'captureDiagnostics':self.captureDiagnostics}
  (self.out/'receipt.json').write_text(json.dumps(result,indent=2)+'\n')
  for c in self.contexts:c.close()
  if err or self.errors:raise RuntimeError(str(err or self.errors))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--case',choices=CASES,required=True);ap.add_argument('--dist',required=True);ap.add_argument('--out',required=True);ap.add_argument('--chrome',required=True);a=ap.parse_args()
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *x,**kw:Handler(*x,directory=a.dist,**kw));threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright() as p:
  b=p.chromium.launch(executable_path=a.chrome,headless=False,args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader','--disable-lcd-text']);q=QA(a,b,server);error=None
  try:q.run()
  except Exception:error=traceback.format_exc()
  finally:q.finalize(error);b.close();server.shutdown()
if __name__=='__main__':main()
