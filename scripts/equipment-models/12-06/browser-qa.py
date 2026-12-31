#!/usr/bin/env python3
import argparse, base64, hashlib, http.server, json, os, re, threading, time, urllib.parse, pathlib, collections
from playwright.sync_api import sync_playwright
P=pathlib.Path
BASE='/equipment-prototypes/12-06/current/'
KEY='bts.12-06.inert-reslice-journal.v1'
def save(p,d): p.write_text(json.dumps(d,ensure_ascii=True,indent=2)+'\n')
def sha(b): return hashlib.sha256(b).hexdigest()
def req(x,m='assertion failed'):
 if not x: raise AssertionError(m)
def rect_center(r): return ((r['left']+r['right'])/2,(r['top']+r['bottom'])/2)
class Handler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self): self.send_header('Cache-Control','no-store'); super().end_headers()
 def log_message(self,*a): pass
class QA:
 def __init__(self,context,out,origin,published,seeds,case):
  self.c=context;self.out=out;self.origin=origin;self.published=published;self.seeds=seeds;self.case=case;self.groups=[];self.pages=[];self.net=[];self.native=[];self.errors=[];self.life=[];self.downloads=[];self.routes=[];self.p=None;self.runtime=P(__file__).with_name('qa-runtime.js').read_text()
  context.expose_binding('nloQALife',lambda source,data:self.life.append({'page':self.pages.index(source['page']) if source['page'] in self.pages else -1,**json.loads(data)}))
  context.add_init_script("window.addEventListener('pagehide',e=>window.nloQALife(JSON.stringify({trusted:e.isTrusted,persisted:e.persisted,events:window.nloQA?.events()??[],raw:window.nloQA?.read()??null})),true)")
 def page(self,seed=None,delay=False,poison=False):
  p=self.c.new_page();idx=len(self.pages);self.pages.append(p);self.p=p
  session=self.c.new_cdp_session(p);session.send('Network.enable');session.send('Debugger.enable');session.send('Runtime.enable')
  for event in ['Network.requestWillBeSent','Network.responseReceived','Network.loadingFinished','Network.loadingFailed','Runtime.executionContextCreated','Debugger.scriptParsed']:
   session.on(event,lambda data,event=event:self.native.append({'page':idx,'type':event,'data':data}))
  def parsed(d):
   if not d.get('url','').startswith('blob:'+self.origin+'/'): return
   row={'page':idx,'type':'verified-blob-module','data':d};self.native.append(row)
   try:
    source=session.send('Debugger.getScriptSource',{'scriptId':d['scriptId']})['scriptSource'].encode('utf-8');row['bytes']=len(source);row['sha256']=sha(source)
   except Exception as e:row['sourceError']=str(e)
  session.on('Debugger.scriptParsed',parsed)
  # PW entry-order receipts are appended before any body/header wait; reentrant events retain their original order.
  requests={}
  def request(r):
   row={'page':idx,'type':'request','i':len(self.net),'url':r.url,'method':r.method,'resource':r.resource_type};requests[r]=row['i'];self.net.append(row)
  def response(r):
   row={'page':idx,'type':'response','i':len(self.net),'request':requests.get(r.request),'url':r.url,'status':r.status};self.net.append(row)
   try:
    row['headers']=r.all_headers();body=r.body();row.update(bytes=len(body),sha256=sha(body))
    url=urllib.parse.urlparse(r.url);path=url.path
    if path.endswith('/OrbitControls.js'): row['bomless']=body.removeprefix(b'\xef\xbb\xbf')==P('public/vendor/three/OrbitControls.js').read_bytes().removeprefix(b'\xef\xbb\xbf')
   except Exception as e: row['bodyError']=str(e)
  p.on('request',request);p.on('response',response);p.on('pageerror',lambda e:self.errors.append({'page':idx,'error':str(e)}));p.on('requestfailed',lambda r:self.errors.append({'page':idx,'request':r.url,'failure':r.failure}))
  # Observation precedes fixture injection in one native init script; preserve exact escaped UTF-16 units.
  seed_script="if(!sessionStorage.getItem('nlo.qa.seed')){localStorage.setItem("+json.dumps(KEY)+","+json.dumps(seed)+");sessionStorage.setItem('nlo.qa.seed','1')}" if seed is not None else ''
  p.add_init_script(self.runtime+'\n'+seed_script)
  if delay:
   p.add_init_script("""(()=>{const native=File.prototype.arrayBuffer,wait=new Map(),receipts=[],releases=[];File.prototype.arrayBuffer=async function(){const data=await Reflect.apply(native,this,arguments),hash=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',data)),x=>x.toString(16).padStart(2,'0')).join('');return new Promise(done=>{wait.set(this.name,()=>done(data));receipts.push({name:this.name,size:data.byteLength,sha256:hash,type:this.type,lastModified:this.lastModified})})};window.nloQADelay={receipts,releases,release:n=>{const f=wait.get(n);if(!f)return false;wait.delete(n);releases.push({name:n,at:performance.now()});f();return true}}})()""")
  if poison:
   path='/equipment/12-06/lsm980-nlo-display.glb'
   def route(rt):
    b=P('dist'+path).read_bytes();corrupt=bytes([b[0]^1])+b[1:];self.routes.append({'path':path,'actual':sha(b),'replacement':sha(corrupt),'bytes':len(corrupt)})
    rt.fulfill(status=200,body=corrupt,content_type='model/gltf-binary')
   p.route('**'+path,route)
  p.goto(self.origin+BASE,wait_until='load');p.evaluate('document.fonts.ready');p.wait_for_timeout(200)
  if not poison: p.wait_for_function("window.nloInspection&&['ready','sealed','corrupt'].includes(document.getElementById('nlo-custody').dataset.phase)",timeout=60000)
  else: p.wait_for_function("document.getElementById('nlo-custody').dataset.phase==='unknown'",timeout=60000)
  return p,session
 def ready(self,writer=True):
  self.p.wait_for_function("document.getElementById('nlo-custody').dataset.authority==="+json.dumps('true' if writer else 'false'))
 # JS JSON serialization keeps isolated UTF-16 code units escaped across PW's UTF-8 protocol.
 def snap(self): return json.loads(self.p.evaluate('JSON.stringify(nloQA.snapshot())'))
 def events(self): return json.loads(self.p.evaluate('JSON.stringify(nloQA.events())'))
 def horizontal(self):
  s=self.snap();req(s['viewport'][2]==s['clientWidth'] and 0<s['clientWidth']<=s['viewport'][0] and s['scroll'][0]==s['rootScrollLeft']==0,('horizontal scroll',s['viewport'],s['clientWidth'],s['scroll'],s['rootScrollLeft']))
 def loc(self,id):return self.p.locator('#nlo-'+id)
 def click(self,id):self.loc(id).click()
 def select(self,id,v):
  e=self.loc(id);e.click();self.p.keyboard.press('End');self.p.keyboard.press('Enter');req(e.input_value()==str(v),(id,e.input_value(),v))
 def group(self,name,transition=None,geometry=None,target=None,shot=False):
  self.p.wait_for_timeout(90)
  s=self.snap();g={'name':name,'page':self.pages.index(self.p),'snapshot':s,'events':self.events()}
  delay=self.p.evaluate('window.nloQADelay?{receipts:nloQADelay.receipts,releases:nloQADelay.releases}:null')
  if delay is not None:g['fileDelay']=delay
  if transition:g['transition']={'before':transition[0],'events':transition[1]}
  if geometry is not None:g['geometry']=geometry
  if target is not None:g['target']=target
  if shot:
   path=name+'.png';self.p.screenshot(path=str(self.out/path),animations='disabled');g['png']=path
  self.groups.append(g);return g
 def active(self,name,**kw):
  g=self.group(name,**kw);s=g['snapshot'];req(s['report'] and s['graphics'] and not s['canvasHidden'] and not s['chartHidden'],name);return g
 def hidden(self,name,**kw):
  g=self.group(name,**kw);s=g['snapshot'];req(not s['report'] and s['scene'] is None and s['canvasHidden'] and s['chartHidden'] and s['plaqueHidden'] and not s['authority'] and not s['graphics'],name);return g
 def view(self,asset,view):
  self.p.locator('[data-nlo-asset="'+asset+'"]').click();self.p.locator('[data-nlo-view="'+view+'"]').click();self.loc('model').scroll_into_view_if_needed();self.p.wait_for_timeout(140)
 def survey(self,name,asset,view,target_name=None,action=None):
  self.view(asset,view);b=self.snap()['canvas']
  # All native hit queries are within the actual on-screen unobscured canvas.
  center=self.seeds['actionCenters'].get(target_name) if target_name else None
  q=self.p.evaluate("""([left,top,width,height,center])=>{const a=[],seen=new Set(),query=(x,y)=>{x=Math.round(x);y=Math.round(y);const k=x+','+y;if(seen.has(k))return;seen.add(k);if(document.elementFromPoint(x,y)?.id==='nlo-model')a.push({x,y,hit:nloInspection.hitAt(x,y)})};for(let y=1;y<6;y++)for(let x=1;x<6;x++)query(left+width*x/6,top+height*y/6);if(center){const s=nloInspection.scene(),mul=(m,v)=>[0,1,2,3].map(i=>m[i]*v[0]+m[i+4]*v[1]+m[i+8]*v[2]+m[i+12]*v[3]),p=mul(s.projection,mul(s.worldInverse,[...center,1])),cx=left+(p[0]/p[3]+1)*width/2,cy=top+(1-p[1]/p[3])*height/2;for(const dy of [-3,0,3])for(const dx of [-3,0,3])query(cx+dx,cy+dy)}return a}""",[b['left'],b['top'],b['width'],b['height'],center])
  selected=None
  if target_name:
   candidates=[(i,x) for i,x in enumerate(q) if x['hit'] and x['hit']['originalName']==target_name and x['hit']['action']==action]
   req(candidates,{'view':view,'target':target_name,'survey':len(q)})
   i,x=min(candidates,key=lambda ix:(ix[1]['x']-(b['left']+b['width']/2))**2+(ix[1]['y']-(b['top']+b['height']/2))**2);selected={'query':i,'name':target_name,'action':action}
  g=self.active(name,geometry=q,target=selected,shot=True);return (q[selected['query']] if selected else next((x for x in q if x['hit']),None)),g
 def point_action(self,name,view,native_name,action,modality,session):
  point,g=self.survey(name+'-before','direct',view,native_name,action);x,y=point['x'],point['y']
  if modality=='mouse': self.p.mouse.click(x,y)
  elif modality=='pen':
   session.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':x,'y':y,'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'})
   session.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':x,'y':y,'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  else:
   session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y,'id':1}]})
   session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
  out=self.active(name,transition=(g['name'],[[action,None]]),shot=True)
  evt=out['events'][g['snapshot']['eventCount']:];down=[e for e in evt if e['type']=='pointerdown' and e['trusted'] and e['target']=='nlo-model' and e['kind']==modality];up=[e for e in evt if e['type']=='pointerup' and e['trusted'] and e['target']=='nlo-model' and e['kind']==modality];req(len(down)==len(up)==1 and down[0]['id']==up[0]['id'],'native action ownership')
 def dl(self,id,name):
  with self.p.expect_download() as info:self.click(id)
  d=info.value;path=self.out/name;d.save_as(path);b=path.read_bytes();self.downloads.append({'name':name,'page':self.pages.index(self.p),'suggested':d.suggested_filename,'bytes':len(b),'sha256':sha(b),'groupBefore':self.groups[-1]['name'] if self.groups else None});return b
 def choose(self,name,text=None,content=None):
  if content is None: content=text.encode('utf-8')
  # PW buffer payload uses scripted untrusted input/change; a real local path uses native Chromium file selection.
  req(name in ('old-A.json','new-B.json','accepted.json','malformed.json'));fixtures=self.out/'chooser-fixtures';fixtures.mkdir(exist_ok=True);path=fixtures/name;req(not path.exists());path.write_bytes(content)
  with self.p.expect_file_chooser() as info:self.loc('file').click()
  f=info.value;req(f.element.evaluate("e=>e===document.getElementById('nlo-file')&&e.ownerDocument===document&&e.isConnected"),'native chooser owner');f.set_files(str(path.resolve()))
 def consent(self,affirm):
  self.loc('consent').wait_for(state='visible');self.click('affirm' if affirm else 'cancel');self.loc('consent').wait_for(state='hidden')
 def normal(self):
  self.page();self.ready();self.active('start',shot=True)
  self.click('measure');self.active('xy-measured',transition=('start',[['measure',None]]),shot=True);req(self.snap()['labels']['voxel-count']=='96')
  self.select('contrast','high');self.active('high',transition=('xy-measured',[['window','high']]))
  self.select('transmission',2);self.active('t-quarter',transition=('high',[['theoryTransmission',2]]))
  self.select('excitation',2);self.active('q-double',transition=('t-quarter',[['theoryExcitation',2]]),shot=True)
  self.click('xz');self.active('xz',transition=('q-double',[['plane','XZ']]))
  self.click('measure');self.active('xz-measured',transition=('xz',[['measure',None]]),shot=True);req(self.snap()['labels']['voxel-count']=='72')
  self.dl('image-out','original-xz.png');self.dl('report','diagnostic.json');raw=self.dl('download','journal.json');req(raw.decode()==self.snap()['raw'])
  self.loc('slice').focus();self.loc('slice').press('Home');self.active('xz-zero',transition=('xz-measured',[['index',0]]))
  self.click('measure');self.active('blank-measured',transition=('xz-zero',[['measure',None]]));req(self.snap()['labels']['voxel-count']=='0')
  self.click('seal');sealed=self.active('sealed',transition=('blank-measured',[['seal',None]]));req(sealed['snapshot']['phase']=='sealed')
  p=self.p;p.reload(wait_until='load');self.ready();self.active('reopened',shot=True);req(self.snap()['raw']==sealed['snapshot']['raw'])
 def geometry(self,asset):
  self.page();self.ready()
  for view in ['whole','front','rear','side','top','stand','scanner','stage','desk','controls']:
   self.survey(asset+'-'+view,asset,view)
  self.p.locator('#theme').click();self.p.wait_for_timeout(160);self.survey(asset+'-alternate-matte',asset,'whole')
  if asset=='history':
   point,g=self.survey('history-passive-before',asset,'controls');req(point and point['hit']['action'] is None);self.p.mouse.click(point['x'],point['y']);out=self.active('history-passive-after',shot=True);req(out['snapshot']['raw']==g['snapshot']['raw'])
 def pointer(self):
  _,cdp=self.page();self.ready()
  self.point_action('mouse-cycle','desk','Workstation_monitor_screen','cyclePlane','mouse',cdp)
  self.point_action('pen-center','stage','Inert_stack_window','center','pen',cdp)
  self.point_action('touch-measure','controls','Workstation_stack_button','measure','touch',cdp)
  point,g=self.survey('negative-before','direct','controls','Workstation_stack_button','measure')
  self.p.evaluate("""([x,y])=>{const c=document.getElementById('nlo-model');for(const [t,b] of [['pointerdown',1],['pointerup',0]])c.dispatchEvent(new PointerEvent(t,{bubbles:true,pointerId:777,pointerType:'mouse',isPrimary:true,button:0,buttons:b,clientX:x,clientY:y}))}""",[point['x'],point['y']])
  out=self.active('synthetic-refused');req(out['snapshot']['raw']==g['snapshot']['raw'] and out['snapshot']['scene']['camera']==g['snapshot']['scene']['camera'])
  self.p.mouse.move(point['x'],point['y']);self.p.mouse.down();self.p.mouse.move(point['x']+20,point['y']+20);self.p.mouse.up();out=self.active('drag-no-action');req(out['snapshot']['raw']==g['snapshot']['raw'])
 def consent_case(self):
  self.page(delay=True);self.ready();self.active('start')
  self.choose('old-A.json',self.seeds['seed']);self.p.wait_for_function("nloQADelay.receipts.some(x=>x.name==='old-A.json')")
  self.choose('new-B.json',self.seeds['seed2']);self.p.wait_for_function("nloQADelay.receipts.some(x=>x.name==='new-B.json')")
  req(self.p.evaluate("nloQADelay.release('old-A.json')"));self.p.wait_for_timeout(100);g=self.active('stale-A-refused');req(not g['snapshot']['dialog'] and g['snapshot']['raw'] is None)
  req(self.p.evaluate("nloQADelay.release('new-B.json')"));self.loc('consent').wait_for(state='visible');self.active('B-consent',shot=True);self.consent(False);self.active('cancelled');req(self.snap()['raw'] is None)
  self.choose('accepted.json',self.seeds['seed2']);self.p.wait_for_function("nloQADelay.receipts.some(x=>x.name==='accepted.json')");req(self.p.evaluate("nloQADelay.release('accepted.json')"));self.loc('consent').wait_for(state='visible');self.active('valid-consent');self.consent(True);self.active('imported',shot=True);req(self.snap()['raw']==self.seeds['seed2'])
  self.choose('malformed.json',content=b'\xef\xbb\xbf'+self.seeds['seed'].encode());self.p.wait_for_function("nloQADelay.receipts.some(x=>x.name==='malformed.json')");req(self.p.evaluate("nloQADelay.release('malformed.json')"));self.p.wait_for_timeout(120);g=self.active('malformed-refused');req(not g['snapshot']['dialog'] and g['snapshot']['raw']==self.seeds['seed2'])
  self.p.reload(wait_until='load');self.ready();self.active('reopened');req(self.snap()['raw']==self.seeds['seed2'])
 def authority(self):
  writer,_=self.page();self.ready();self.active('writer-start');reader,_=self.page();self.ready(False);self.active('reader-start');req(self.snap()['disabled']['nlo-measure'])
  self.p=writer;self.click('measure');g=self.active('writer-measured',transition=('writer-start',[['measure',None]]));self.p=reader;reader.wait_for_function("document.getElementById('nlo-custody').dataset.phase==='unknown'");self.hidden('peer-withdrawn',shot=True);req(self.snap()['raw']==g['snapshot']['raw'])
  self.p=writer;writer.close();self.p=reader;reader.reload(wait_until='load');self.ready();self.active('reader-reopened',shot=True);req(self.snap()['raw']==g['snapshot']['raw'])
  self.click('center');self.active('successor-write',transition=('reader-reopened',[['center',None]]))
 def gl(self):
  self.page();self.ready();self.active('start');self.click('measure');before=self.active('before-loss',transition=('start',[['measure',None]]))
  self.p.evaluate("""()=>{const c=document.getElementById('nlo-model').getContext('webgl2');const e=c.getExtension('WEBGL_lose_context');if(!e)throw Error('native extension unavailable');window.nloLose=e;e.loseContext()}""")
  self.p.wait_for_function("document.getElementById('nlo-custody').dataset.phase==='unknown'");g=self.hidden('native-loss',shot=True);req(g['snapshot']['raw']==before['snapshot']['raw'])
  req(any(e['type']=='webglcontextlost' and e['trusted'] and e['target']=='nlo-model' for e in g['events']))
  self.p.evaluate('window.nloLose.restoreContext()');self.p.wait_for_function("nloQA.events().some(x=>x.type==='webglcontextrestored'&&x.trusted)",timeout=20000);self.hidden('restored-still-hidden');self.p.reload(wait_until='load');self.ready();self.active('reopened',shot=True);req(self.snap()['raw']==before['snapshot']['raw'])
 def lifecycle(self):
  self.page(seed=self.seeds['corrupt']);self.ready(False);self.p.wait_for_timeout(250)
  g=self.group('corrupt',shot=True);rawBytes=bytes.fromhex(self.seeds['forensic']);units=[int.from_bytes(rawBytes[i:i+2],'little') for i in range(0,len(rawBytes),2)];req(g['snapshot']['phase']=='corrupt' and g['snapshot']['raw']==self.seeds['corrupt'] and g['snapshot']['rawUnits']==units and g['snapshot']['canvasHidden'])
  b=self.dl('download','forensic.bin');req(b.hex()==self.seeds['forensic']);self.loc('repair').wait_for(state='visible');self.click('repair');self.loc('consent').wait_for(state='visible');self.group('repair-consent',shot=True);self.consent(True);self.ready();self.active('repaired');req(self.snap()['raw']==self.seeds['blank'])
  self.click('measure');g=self.active('before-departure',transition=('repaired',[['measure',None]]));self.p.goto(self.origin+'/equipment/12-06/example-section.json');self.p.wait_for_timeout(150);self.p.goto(self.origin+BASE);self.ready();self.active('reopen-after-departure');req(self.snap()['raw']==g['snapshot']['raw'])
 def narrow(self):
  self.page();self.ready();self.click('measure')
  for phase in ['initial-theme','alternate-theme']:
   if phase=='alternate-theme':self.p.locator('#theme').click();self.p.wait_for_timeout(100)
   self.view('direct','whole');self.active(phase+'-top',shot=True);self.horizontal()
   self.loc('chart').scroll_into_view_if_needed();self.active(phase+'-chart',shot=True);self.horizontal()
   self.p.locator('#scope-footer').scroll_into_view_if_needed();self.active(phase+'-footer',shot=True);self.horizontal()
   rows=[]
   selectors=['h1','.head>p:not(.kicker)','#nlo-status','#nlo-chart h2','#nlo-chart dt','#nlo-chart dd','#nlo-theory-response','.records button','.records label','#scope-footer','#rights-footer']
   for si,sel in enumerate(selectors):
    loc=self.p.locator(sel)
    for i in range(loc.count()):
     owner=loc.nth(i);owner.scroll_into_view_if_needed();self.p.wait_for_timeout(20)
     row=owner.evaluate("""(e,selector)=>{const st=getComputedStyle(e),r=document.createRange(),nodes=Array.from(e.childNodes).filter(n=>n.nodeType===3&&n.nodeValue.trim()),chars=[],box=e.getBoundingClientRect().toJSON();let offset=0;for(const n of nodes)for(let k=0;k<n.length;k++){r.setStart(n,k);r.setEnd(n,k+1);const b=r.getBoundingClientRect().toJSON();chars.push({i:offset++,ch:n.nodeValue[k],box:b})}let bg=e;while(bg&&getComputedStyle(bg).backgroundColor==='rgba(0, 0, 0, 0)')bg=bg.parentElement;return {text:nodes.map(x=>x.nodeValue).join(''),rect:box,chars,font:st.fontFamily,size:st.fontSize,ink:st.color,opacity:st.opacity,background:bg?getComputedStyle(bg).backgroundColor:null,viewport:[innerWidth,innerHeight],clientWidth:document.documentElement.clientWidth,scrollWidth:document.documentElement.scrollWidth,scrollX,rootScrollLeft:document.documentElement.scrollLeft,fonts:document.fonts.status,connected:e.isConnected,theme:document.documentElement.dataset.theme??'light',nativeSelector:selector,nativeOrdinal:Array.from(document.querySelectorAll(selector)).indexOf(e),nativeCount:document.querySelectorAll(selector).length,owner:e.ownerDocument===document&&e.matches(selector)}}""",sel)
     req(row['scrollWidth']==row['clientWidth'] and 0<row['clientWidth']<=row['viewport'][0] and row['scrollX']==row['rootScrollLeft']==0,('horizontal role scroll',sel,i,row['viewport'],row['scrollWidth'],row['clientWidth']))
     row.update(selector=sel,ordinal=i,png=f'{phase}-text-{si:02d}-{i:02d}.png');self.p.screenshot(path=str(self.out/row['png']),animations='disabled');rows.append(row)
   self.groups[-1]['textLayout']=rows
   self.horizontal()
 def integrity(self):
  self.page(poison=True);self.hidden('poison-refused',shot=True);req(self.snap()['raw'] is None and len(self.routes)==1)
 def finish(self):
  for p in self.pages:
   if not p.is_closed():
    try:p.wait_for_timeout(200)
    except:pass
  save(self.out/'model-input.json',{'case':self.case,'groups':self.groups})
  save(self.out/'network.json',self.net);save(self.out/'cdp.json',self.native);save(self.out/'errors.json',self.errors);save(self.out/'lifecycle.json',self.life);save(self.out/'downloads.json',self.downloads);save(self.out/'routes.json',self.routes)
def main():
 p=argparse.ArgumentParser();p.add_argument('--case',required=True);p.add_argument('--dist',default='dist');p.add_argument('--out',required=True);p.add_argument('--chrome',required=True);a=p.parse_args();out=P(a.out);out.mkdir(parents=True,exist_ok=True);seeds=json.loads((out/'seeds22.json').read_text());pub=json.loads((out/'published.json').read_text())
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=a.dist));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
 with sync_playwright() as pw:
  browser=pw.chromium.launch(executable_path=a.chrome,headless=False,args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-networking'])
  width=int(a.case.split('_')[1]) if a.case.startswith('narrow_') else 1440
  context=browser.new_context(viewport={'width':width,'height':1000 if width==1440 else 844},device_scale_factor=1,has_touch=a.case=='pointer',accept_downloads=True)
  qa=QA(context,out,origin,pub,seeds,a.case)
  try:
   if a.case.startswith('geometry_'):qa.geometry(a.case.split('_')[1])
   elif a.case.startswith('narrow_'):qa.narrow()
   elif a.case=='consent':qa.consent_case()
   else:getattr(qa,a.case)()
   qa.finish();req(not qa.errors,qa.errors)
  except Exception as e:
   # A red native gate must leave the current native observations, not just earlier passing groups.
   state={'exception':repr(e)}
   try:state.update(snapshot=qa.snap(),events=qa.events(),fileDelay=qa.p.evaluate('window.nloQADelay?{receipts:nloQADelay.receipts,releases:nloQADelay.releases}:null'))
   except Exception as witness:state['witnessError']=repr(witness)
   save(out/'failure-state.json',state);raise
  finally:
   qa.finish();context.close();browser.close();server.shutdown()
if __name__=='__main__':main()
