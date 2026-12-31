#!/usr/bin/env python3
"""Actual headful Chromium native source/custody/render receipts. No source mutation or mock browser."""
import argparse,base64,copy,hashlib,http.server,json,math,mimetypes,pathlib,subprocess,struct,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
KEY='bts.instrument.12-03.current.v1';ENTRY='/equipment-prototypes/12-03/current/'
CASES=['normal','pointer','consent','custody','gl','integrity','visual_direct','visual_history','narrow_320','narrow_390','narrow_768','lifecycle']
SHA=lambda b:hashlib.sha256(b).hexdigest()
MIMES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.gz':'application/gzip','.ttf':'font/ttf','.otf':'font/otf','.ico':'image/x-icon','.png':'image/png','.webp':'image/webp'}
def write(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=True,separators=(',',':'))+'\n')
def record_pw_response(rows,requests,r):
 # all_headers() can synchronously re-enter the Playwright dispatcher.
 # Retain actual callback-entry order/time first; do not fabricate a timestamp.
 row={'kind':'response','id':requests[r.request],'url':r.url,'status':r.status,'atNs':time.monotonic_ns()}
 rows.append(row);row['headers']=r.all_headers()
class Server:
 def __init__(self,dist):
  self.dist=dist.resolve();self.rows=[];self.lock=threading.Lock();self.poison=False;self.target='/equipment/12-03/lsm980-static.glb'
  owner=self
  class Handler(http.server.BaseHTTPRequestHandler):
   def do_GET(self):
    path=urllib.parse.unquote(urllib.parse.urlsplit(self.path).path);r={'url':self.path,'path':path,'startNs':time.monotonic_ns()}
    try:
     if path=='/qa-peer.html':b=b'<!doctype html><html><title>Independent same-origin peer</title></html>';typ=MIMES['.html']
     else:
      target=owner.dist/path.lstrip('/');target=target/'index.html'if path.endswith('/')else target
      assert target.resolve().is_relative_to(owner.dist) and target.is_file()
      b=target.read_bytes();typ=MIMES[target.suffix]
     if owner.poison and path==owner.target:b=bytes([b[0]^1])+b[1:];r['poison']=True
     self.send_response(200);self.send_header('Content-Type',typ);self.send_header('Content-Length',str(len(b)));self.send_header('Cache-Control','no-store');self.end_headers();r.update(status=200,mime=typ,bytes=len(b),sha256=SHA(b),headerNs=time.monotonic_ns());self.wfile.write(b);self.wfile.flush();r['finishNs']=time.monotonic_ns()
    except BaseException as e:r.update(error=repr(e),finishNs=time.monotonic_ns());self.send_error(404)
    finally:
     with owner.lock:owner.rows.append(r)
   def log_message(self,*args):pass
  self.http=http.server.ThreadingHTTPServer(('127.0.0.1',0),Handler);self.base='http://127.0.0.1:'+str(self.http.server_port);self.t=threading.Thread(target=self.http.serve_forever,daemon=True);self.t.start()
 def close(self):self.http.shutdown();self.http.server_close()
class Runner:
 def __init__(self,browser,server,out,dist,case):
  self.browser,self.server,self.out,self.dist,self.case=browser,server,out,dist,case;out.mkdir(parents=True,exist_ok=True);self.pages=[];self.groups=[];self.model=[];self.errors=[];self.console=[];self.network=[];self.rasters=[];self.seq=0
  self.size=(int(case.split('_')[1]),844)if case.startswith('narrow_')else(1600,1000)
  self.context=browser.new_context(viewport={'width':self.size[0],'height':self.size[1]},device_scale_factor=1,accept_downloads=True,service_workers='block',has_touch=True)
  self.context.add_init_script(path=str(pathlib.Path(__file__).with_name('qa-runtime.js')))
 def save(self,n,v):write(self.out/n,v)
 def group(self,name,**v):assert name not in {x['name']for x in self.groups};self.groups.append(dict(name=name,**v));self.save('groups.json',self.groups)
 def raw_model(self,name,a):self.model.append(dict(kind='raw',name=name,raw=a['raw']));self.save('model-input.json',self.model)
 def open(self,label,peer=False,seed=None):
  p=self.context.new_page();n={'label':label,'pw':[],'cdp':[],'errors':[],'console':[],'nav':[],'scripts':[],'downloads':[]};self.network.append(n);self.pages.append(p);cdp=self.context.new_cdp_session(p);n['_cdp']=cdp;n['_requests']={};n['_frames']={};n['_scripts']=[]
  if seed is not None:p.add_init_script('localStorage.setItem('+json.dumps(KEY)+','+json.dumps(seed)+')')
  def add(kind,data):n['cdp'].append({'kind':kind,'atNs':time.monotonic_ns(),'value':data})
  for name in ['Network.requestWillBeSent','Network.responseReceived','Network.loadingFinished','Network.loadingFailed','Network.requestServedFromCache','Network.requestWillBeSentExtraInfo','Network.responseReceivedExtraInfo','Page.frameNavigated','Runtime.executionContextCreated','Runtime.executionContextDestroyed','Runtime.executionContextsCleared','Debugger.scriptParsed']:
   cdp.on(name,lambda v,name=name:add(name,v))
  cdp.send('Network.enable',{'maxTotalBufferSize':100_000_000,'maxResourceBufferSize':20_000_000});cdp.send('Page.enable');cdp.send('Runtime.enable');cdp.send('Debugger.enable')
  def req(r):
   k=len(n['_requests'])+1;assert r not in n['_requests'];n['_requests'][r]=k
   row={'kind':'request','id':k,'url':r.url,'method':r.method,'type':r.resource_type,'navigation':r.is_navigation_request(),'atNs':time.monotonic_ns()}
   try:row.update(frameMain=r.frame is p.main_frame,frameURL=r.frame.url,frameParentNull=r.frame.parent_frame is None,framePageSame=r.frame.page is p)
   except BaseException as e:row['frameError']=repr(e)
   n['pw'].append(row)
  def response(r):record_pw_response(n['pw'],n['_requests'],r)
  def finished(r):n['pw'].append({'kind':'finished','id':n['_requests'][r],'atNs':time.monotonic_ns()})
  p.on('request',req);p.on('response',response);p.on('requestfinished',finished);p.on('requestfailed',lambda r:n['pw'].append({'kind':'failed','id':n['_requests'][r],'failure':r.failure,'atNs':time.monotonic_ns()}))
  p.on('framenavigated',lambda f:n['nav'].append({'url':f.url,'main':f is p.main_frame,'atNs':time.monotonic_ns()}))
  p.on('pageerror',lambda e:n['errors'].append(str(e)));p.on('console',lambda e:n['console'].append({'type':e.type,'text':e.text,'location':e.location}))
  n['gotoNs']=time.monotonic_ns();p.goto(self.server.base+('/qa-peer.html'if peer else ENTRY),wait_until='domcontentloaded');n['returnedNs']=time.monotonic_ns();n['frameTree']=cdp.send('Page.getFrameTree')
  return p

 def audit(self,p):
  a=json.loads(p.evaluate('async()=>JSON.stringify(await window.__lsmQA.audit())'));a['page']=self.network[self.pages.index(p)]['label'];return a
 def ready(self,p):
  p.wait_for_function("()=>document.querySelector('#custody')?.dataset.phase==='ready'&&!document.querySelector('#lsm-model').hidden&&window.__lsmQA.draws>0");return self.audit(p)
 def writer(self,p):
  p.wait_for_function("()=>document.querySelector('#authority')?.textContent==='Exclusive virtual writer lease'&&!document.querySelector('#cycle').disabled");return self.audit(p)
 def click(self,p,sel):
  p.locator(sel).click();p.wait_for_timeout(60)
 def center(self,p,sel):
  a=self.audit(p);p.locator(sel).evaluate('(e)=>e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})');p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  r=p.locator(sel).evaluate('(e)=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}');v=p.viewport_size;b=self.audit(p);assert a['raw']==b['raw'] and a['writes']==b['writes'] and a['lease']==b['lease']
  assert r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=v['width'] and r['y']+r['height']<=v['height'],(sel,r,v)
  return {'before':a,'after':b,'target':sel,'rect':[r[x]for x in ('x','y','width','height')]}
 def pose(self,p,asset,view):
  self.click(p,'[data-asset="'+asset+'"]');self.click(p,'[data-view="'+('whole'if asset=='phantom'else view)+'"]');return self.center(p,'#lsm-model')
 def shot(self,p,name):
  f='images/'+name+'.png';(self.out/f).parent.mkdir(exist_ok=True);before=self.audit(p);raw=p.screenshot(path=str(self.out/f));after=self.audit(p);assert before['raw']==after['raw'] and before['writes']==after['writes']and before['lease']==after['lease']
  return {'file':f,'bytes':len(raw),'sha256':SHA(raw),'viewport':p.viewport_size,'before':before,'after':after}
 def sample(self,p,name,asset=None,view=None,probe=None,kind='nearest'):
  a=self.audit(p);geometry=p.evaluate("()=>window.__lsmQA.geometry()");plot=p.evaluate("()=>window.__lsmQA.plot()");profile=p.evaluate("()=>window.__lsmQA.profile()");b=self.audit(p)
  assert a['raw']==b['raw'] and a['writes']==b['writes']and a['lease']==b['lease'] and geometry['frame']['draw']==b['draws']
  row={'kind':'science-geometry','name':name,'raw':b['raw'],'theme':b['dom']['theme'],'asset':asset,'view':view,'geometry':geometry,'plot':plot,'profile':profile,'audit':b}
  if probe:
   job={'asset':asset,'frame':geometry['frame'],'name':probe,'kind':kind};z=subprocess.run(['node',str(pathlib.Path(__file__).with_name('qa-seeds.mjs')),'--probe'],input=json.dumps(job),encoding='utf-8',check=True,capture_output=True);q=json.loads(z.stdout);assert q,(job,kind)
   native=p.evaluate("p=>window.__lsmQA.rayAt(...p)",q['point']);assert native['owned']and native['hit'];row['probe']={'request':job,'derived':q,'native':native}
  self.model.append(row);self.save('model-input.json',self.model);return row
 def native_action(self,p,name,selector,kind,value=None,drive=None):
  self.center(p,selector);a=self.audit(p);issue=time.monotonic_ns()
  if drive:drive()
  else:self.click(p,selector)
  returned=time.monotonic_ns();p.wait_for_function('n=>window.__lsmQA.writes.length===n',arg=len(a['writes'])+1);b=self.audit(p)
  assert json.loads(b['raw'])['events'][-1]=={'type':kind,'payload':value}
  self.group(name,before=a,after=b,selector=selector,action={'type':kind,'payload':value},driver={'issueNs':issue,'returnNs':returned,'observedNs':time.monotonic_ns()});self.raw_model(name,b);return b
 def download(self,p,sel,name):
  self.center(p,sel);a=self.audit(p)
  with p.expect_download() as x:p.locator(sel).click()
  d=x.value;f='downloads/'+name;(self.out/f).parent.mkdir(exist_ok=True);d.save_as(str(self.out/f));raw=(self.out/f).read_bytes();b=self.audit(p);assert a['raw']==b['raw']and a['writes']==b['writes']and a['lease']==b['lease'];q={'file':f,'name':d.suggested_filename,'bytes':len(raw),'sha256':SHA(raw),'raw':a['raw'],'url':d.url,'selector':sel,'before':a,'after':b};blobs=[z for z in b['blobs']if z['url']==d.url and not any(x['url']==d.url for x in a['blobs'])];assert len(blobs)==1;q['blob']=blobs[0];self.network[self.pages.index(p)]['downloads'].append(q);return q
 def tap(self,p,name,asset,view,probe,action=False,kind='nearest',mode='left'):
  preposition=self.pose(p,asset,view);r=self.sample(p,name+'-geometry',asset,view,probe,kind);point=r['probe']['native']['point'];p.mouse.move(*point);p.wait_for_timeout(50);a=self.audit(p);start=time.monotonic_ns()
  if mode=='drag':p.mouse.down();p.mouse.move(point[0]+25,point[1]+12);p.mouse.move(*point);p.mouse.up()
  elif mode=='right':p.mouse.down(button='right');p.mouse.move(point[0]+25,point[1]+12);p.mouse.up(button='right')
  elif mode=='chord':p.mouse.down(button='left');p.mouse.down(button='right');p.mouse.move(point[0]+1,point[1]);p.mouse.move(*point);p.mouse.up(button='right');p.mouse.up(button='left')
  elif mode=='wheel':p.mouse.wheel(0,-120)
  elif mode=='touch':p.touchscreen.tap(*point)
  elif mode=='pen':
   cdp=self.network[self.pages.index(p)]['_cdp'];cdp.send('Input.dispatchMouseEvent',{'type':'mousePressed','x':point[0],'y':point[1],'button':'left','buttons':1,'clickCount':1,'pointerType':'pen'});cdp.send('Input.dispatchMouseEvent',{'type':'mouseReleased','x':point[0],'y':point[1],'button':'left','buttons':0,'clickCount':1,'pointerType':'pen'})
  else:p.mouse.down(button=mode);p.mouse.up(button=mode)
  end=time.monotonic_ns();p.wait_for_timeout(80);b=self.audit(p)
  self.group(name,before=a,after=b,geometry=r['name'],point=point,action=action,mode=mode,preposition=preposition,driver={'issueNs':start,'returnNs':end,'observedNs':time.monotonic_ns()});self.raw_model(name,b)
  if action:assert len(b['writes'])==len(a['writes'])+1 and json.loads(b['raw'])['events'][-1]=={'type':'cycle','payload':None}
  else:assert a['raw']==b['raw'] and a['writes']==b['writes']
  return b
 def native_file(self,p,payload,name):
  f='inputs/'+name;(self.out/f).parent.mkdir(exist_ok=True);(self.out/f).write_bytes(payload);self.center(p,'#import');a=self.audit(p)
  with p.expect_file_chooser()as fc:p.locator('#import').click()
  fc.value.set_files(str(self.out/f));p.wait_for_timeout(150);b=self.audit(p);return a,b,{'file':f,'name':name,'sha256':SHA(payload),'bytes':len(payload)}
 def terminal(self,p,name,payload,how):
  a,z,f=self.native_file(p,payload,name+'.json');p.wait_for_function("()=>document.querySelector('#consent').open");z=self.audit(p)
  if how=='escape':p.keyboard.press('Escape')
  else:self.click(p,'#affirm'if how=='affirm'else '#cancel')
  p.wait_for_function("()=>!document.querySelector('#consent').open");b=self.audit(p);self.group(name,before=a,open=z,after=b,input=f,terminal=how)
  if how!='affirm':assert a['raw']==b['raw']and a['writes']==b['writes']
  else:assert b['raw']==payload.decode() and len(b['writes'])==len(a['writes'])+(0 if a['raw']==b['raw']else 1)
  return b
 def normal(self):
  p=self.open('normal');self.ready(p);a=self.writer(p);assert a['raw']is None and not a['writes'];self.group('initial',audit=a);self.raw_model('initial',a)
  self.pose(p,'phantom','phantom');self.sample(p,'initial-science','phantom','phantom')
  self.native_action(p,'orientation','#orientation','orientation','XZ',lambda:p.locator('#orientation').press('ArrowDown'))
  self.native_action(p,'slice','#slice','slice',0,lambda:p.locator('#slice').press('Home'))
  self.native_action(p,'signal-measure','#measure','measure');self.pose(p,'phantom','phantom');self.sample(p,'signal-science','phantom','phantom')
  self.group('signal-exports',journal=self.download(p,'#download','signal.json'),report=self.download(p,'#report','signal-report.json'),csv=self.download(p,'#csv','signal.csv'),png=self.download(p,'#png','signal.png'))
  self.native_action(p,'background','#channel','channel','background',lambda:p.locator('#channel').press('ArrowDown'))
  self.native_action(p,'background-measure','#measure','measure');self.pose(p,'phantom','phantom');self.sample(p,'background-science','phantom','phantom');self.group('background-exports',report=self.download(p,'#report','background-report.json'),csv=self.download(p,'#csv','background.csv'),png=self.download(p,'#png','background.png'))
  self.tap(p,'source-cycle','direct','display','plane_select_overlay',True)
  self.native_action(p,'reset','#reset','reset');self.finish(p)
 def pointer(self):
  p=self.open('pointer');self.ready(p);self.writer(p)
  self.tap(p,'owned-cycle','direct','display','plane_select_overlay',True)
  self.tap(p,'rear-occluder','direct','rear','plane_select_overlay',False,'occluded-cycle')
  self.tap(p,'passive-table','direct','whole','large_active_tabletop')
  self.tap(p,'held-drag','direct','display','plane_select_overlay',mode='drag')
  self.tap(p,'right-pan','direct','display','plane_select_overlay',mode='right')
  self.tap(p,'chord','direct','display','plane_select_overlay',mode='chord')
  self.tap(p,'wheel','direct','display','plane_select_overlay',mode='wheel')
  self.tap(p,'touch-cycle','direct','display','plane_select_overlay',True,mode='touch')
  self.tap(p,'pen-cycle','direct','display','plane_select_overlay',True,mode='pen')
  self.tap(p,'historical-passive','history','stage','76_by_26_mm_synthetic_slide_glass')
  self.tap(p,'historical-keypad','history','whole','Virtual_keypad_base');self.finish(p)
 def consent(self):
  p=self.open('consent');self.ready(p);self.writer(p);a=self.native_action(p,'make-good','#measure','measure');good=a['raw'].encode();self.native_action(p,'supersede','#reset','reset')
  for i,b in enumerate([b'\xef\xbb\xbf'+good,b'\xc3\x28',good+b' ',b'{}',b' '*131073]):
   a,z,f=self.native_file(p,b,'bad-'+str(i)+'.dat');assert not z['dom']['dialog'] and a['raw']==z['raw']and a['writes']==z['writes'];self.group('invalid-'+str(i),before=a,after=z,input=f)
  self.terminal(p,'cancel',good,'cancel');self.terminal(p,'escape',good,'escape');b=self.terminal(p,'affirm',good,'affirm');self.raw_model('affirm',b);self.terminal(p,'identical',good,'affirm');self.finish(p)
 def custody(self):
  p=self.open('writer');self.ready(p);self.writer(p);a=self.native_action(p,'writer-measure','#measure','measure');q=self.open('reader');self.ready(q);r=self.audit(q);assert r['dom']['values']['authority']=='Known read-only virtual record';self.group('exclusive',writer=a,reader=r)
  pre=self.audit(p);p.evaluate("k=>{dispatchEvent(new StorageEvent('storage',{key:k,oldValue:'x',newValue:'y',storageArea:localStorage}));dispatchEvent(new StorageEvent('storage',{key:k,oldValue:'x',newValue:'y',storageArea:sessionStorage}));dispatchEvent(new StorageEvent('storage',{key:'other',storageArea:localStorage}))}",KEY);post=self.audit(p);self.group('synthetic-storage-inert',before=pre,after=post);assert pre['reads']==post['reads']and pre['writes']==post['writes']and pre['raw']==post['raw']
  peer=self.open('peer',True);u=self.audit(peer)
  # Controlled external peer writes native localStorage; not a claim of CAS.
  peer.evaluate('([k,v])=>{localStorage.setItem(k,"foreign");localStorage.setItem(k,v)}',[KEY,a['raw']]);v=self.audit(peer)
  for x in [p,q]:x.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='held'");x.wait_for_function("async k=>!(await navigator.locks.query()).held.some(y=>y.name===k)",arg=KEY)
  b,c=self.audit(p),self.audit(q);self.group('peer-aba',writerBefore=a,readerBefore=r,peerBefore=u,peerAfter=v,writerAfter=b,readerAfter=c);assert b['raw']==c['raw']==a['raw'] and b['writes']==a['writes']and c['writes']==r['writes'];self.finish(p);self.finish(q)
  peer.evaluate('k=>localStorage.setItem(k,"foreign"+String.fromCharCode(0,0xd800))',KEY);p=self.open('corrupt-reopen');p.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='corrupt'&&!document.querySelector('#new').disabled");a=self.audit(p);f=self.download(p,'#forensic','forensic.utf16le');self.click(p,'#new');z=self.audit(p);self.click(p,'#affirm');self.ready(p);b=self.audit(p);self.group('exact-corrupt-repair',before=a,open=z,after=b,forensic=f);self.raw_model('repair',b);self.finish(p);self.finish(peer)
 def gl(self):
  p=self.open('gl');self.ready(p);self.writer(p);self.native_action(p,'measure','#measure','measure');a=self.audit(p)
  p.evaluate("()=>document.querySelector('#lsm-model').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))");b=self.audit(p);self.group('synthetic-inert',before=a,after=b)
  p.evaluate("()=>{const g=window.__lsmQA.renderer.getContext(),e=g.getExtension('WEBGL_lose_context');if(!e)throw Error('Native extension unavailable');window.__lsmNativeLoss=e;e.loseContext()}");p.wait_for_function("()=>document.querySelector('#lsm-model').hidden&&window.__lsmQA.renderer.getContext().isContextLost()");c=self.audit(p);self.group('native-loss',before=b,after=c)
  p.evaluate("()=>window.__lsmNativeLoss.restoreContext()");self.ready(p);d=self.audit(p);self.group('native-same-raw-restore',before=c,after=d);self.raw_model('restore',d);assert c['raw']==d['raw']and c['writes']==d['writes']and d['draws']>c['draws']
  lossBefore=self.audit(p);p.evaluate("()=>window.__lsmNativeLoss.loseContext()");p.wait_for_function("()=>document.querySelector('#lsm-model').hidden&&window.__lsmQA.renderer.getContext().isContextLost()");a=self.audit(p);peer=self.open('peer',True);u=self.audit(peer);peer.evaluate("k=>localStorage.setItem(k,'external-drift')",KEY);v=self.audit(peer);p.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='held'");drift=self.audit(p);p.evaluate("()=>window.__lsmNativeLoss.restoreContext()");p.wait_for_function("()=>!window.__lsmQA.renderer.getContext().isContextLost()");b=self.audit(p);self.group('native-loss-drift-retired',lossBefore=lossBefore,before=a,drift=drift,after=b,peerBefore=u,peerAfter=v);assert b['dom']['canvasHidden']and b['raw']=='external-drift'and b['writes']==a['writes'];self.finish(p);self.finish(peer)
 def integrity(self):
  for label,target in [('poison-solver','/equipment/12-03/solver.mjs'),('poison-direct','/equipment/12-03/lsm980-static.glb'),('poison-history','/simulations/crystal-palace/working-models/12-03.glb.gz')]:
   self.server.poison=True;self.server.target=target;p=self.open(label);p.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='held'");a=self.audit(p);self.group(label,audit=a,target=target);assert a['attachCount']==0 and not a['writes']and a['dom']['canvasHidden']and not a['lease']['held'];self.finish(p);self.server.poison=False
  p=self.open('verified-reopen');self.ready(p);self.writer(p);a=self.audit(p);self.group('verified-reopen',audit=a);self.raw_model('verified',a);p.evaluate('()=>window.__lsmQA.denyReads=true');self.click(p,'#cycle');p.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='held'");b=self.audit(p);self.group('controlled-read-denial',before=a,after=b);self.finish(p)
  p=self.open('write-denial');self.ready(p);a=self.writer(p);p.evaluate('()=>window.__lsmQA.denyWrites=true');self.click(p,'#cycle');p.wait_for_function("()=>document.querySelector('#custody').dataset.phase==='held'");b=self.audit(p);self.group('controlled-write-denial',before=a,after=b);self.finish(p)
 def lifecycle(self):
  p=self.open('lifecycle-origin');self.ready(p);self.writer(p);a=self.native_action(p,'measure','#measure','measure')
  p.evaluate("""k=>window.addEventListener('pagehide',e=>{const r=document.querySelector('#custody');sessionStorage.setItem('lsm-qa-native-pagehide',JSON.stringify({trusted:e.isTrusted,currentWindow:e.currentTarget===window,url:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),raw:localStorage.getItem(k),phase:r.dataset.phase,authority:document.querySelector('#authority').textContent,hidden:document.querySelector('#lsm-model').hidden,dataHidden:document.querySelector('#data').hidden,eventTime:e.timeStamp,writes:structuredClone(window.__lsmQA.writes),persisted:e.persisted}))},{capture:false,once:true})""",KEY)
  n=self.network[self.pages.index(p)];n['priorAudits']=[a];self.capture_transports(p);p.goto(self.server.base+'/qa-peer.html',wait_until='domcontentloaded');event=p.evaluate("()=>JSON.parse(sessionStorage.getItem('lsm-qa-native-pagehide'))");p.wait_for_function("async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)",arg=KEY);assert event['trusted']and event['phase']=='departed'and event['hidden']and event['dataHidden'];self.finish(p)
  p=self.open('lifecycle-reopen');self.ready(p);self.writer(p);b=self.audit(p);self.group('native-pagehide-reopen',before=a,event=event,after=b);assert a['raw']==b['raw']==event['raw']and not b['writes'];self.raw_model('reopen',b);self.finish(p)
 def visual(self):
  p=self.open('visual');self.ready(p);self.writer(p)
  for theme in ['light','dark']:
   pre=self.center(p,'#theme');a=self.audit(p);cur=a['dom']['theme']
   if cur!=theme:self.click(p,'#theme');p.wait_for_function('t=>document.documentElement.dataset.theme===t',arg=theme)
   b=self.audit(p);self.group('theme-'+theme,before=a,after=b,preposition=pre,changed=cur!=theme)
   views=['whole','front','rear','side','top','scan','detector','stage','display']if self.case.startswith('visual_')else['whole','display']
   assets=[self.case.split('_')[1]]if self.case.startswith('visual_')else['direct','history']
   for asset in assets:
    for view in views:
     name=theme+'-'+asset+'-'+view;pre=self.pose(p,asset,view);r=self.sample(p,name,asset,view);shot=self.shot(p,name);self.group('visual-'+name,model=r['name'],shot=shot,preposition=pre)
   name=theme+'-phantom';pre=self.pose(p,'phantom','phantom');r=self.sample(p,name,'phantom','phantom');self.group('visual-'+name,model=r['name'],shot=self.shot(p,name),preposition=pre)
   for name,sel in [('head','main .head'),('data','#measurements'),('scope','#scope-footer'),('records','#data .records'),('profile','#profiles'),('plot','#plot-caption')]:
    pre=self.center(p,sel);a=self.audit(p);m=p.locator(sel).evaluate("""(e,selector)=>{const box=e.getBoundingClientRect(),v=document.documentElement,glyphs=[];const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);for(let node;node=walker.nextNode();){const parent=node.parentElement;if(!parent?.getClientRects().length)continue;const c=getComputedStyle(parent);if(c.visibility!=='visible'||c.display==='none')continue;let i=0;for(const u of node.data){const begin=i;i+=u.length;if(/\\s/u.test(u))continue;let b,ctm=null;if(parent instanceof SVGTextContentElement){let q=parent.getExtentOfChar(begin),t=parent.getScreenCTM();let ps=[[q.x,q.y],[q.x+q.width,q.y],[q.x,q.y+q.height],[q.x+q.width,q.y+q.height]].map(([x,y])=>new DOMPoint(x,y).matrixTransform(t));let x=Math.min(...ps.map(p=>p.x)),y=Math.min(...ps.map(p=>p.y));b={x,y,width:Math.max(...ps.map(p=>p.x))-x,height:Math.max(...ps.map(p=>p.y))-y};ctm=[t.a,t.b,t.c,t.d,t.e,t.f]}else{const rg=document.createRange();rg.setStart(node,begin);rg.setEnd(node,i);b=rg.getBoundingClientRect()}if(!b.width||!b.height)continue;let bg=null;for(let a=parent.parentElement;a;a=a.parentElement){const x=getComputedStyle(a).backgroundColor;if(x!=='rgba(0, 0, 0, 0)'){bg=x;break}}glyphs.push({text:u,rect:[b.x,b.y,b.width,b.height],color:ctm?c.fill:c.color,font:c.fontFamily,size:c.fontSize,weight:c.fontWeight,opacity:c.opacity,parent:parent.tagName,disabled:parent.matches(':disabled'),backdrop:bg,ctm})}}return {role:{selector,matches:e.matches(selector),unique:document.querySelectorAll(selector).length===1&&document.querySelector(selector)===e,owner:e.ownerDocument===document,connected:e.isConnected,tag:e.tagName,id:e.id,classes:[...e.classList],inData:!!e.closest('#data')},glyphs,text:e instanceof SVGElement?e.textContent:e.innerText,rect:[box.x,box.y,box.width,box.height],font:getComputedStyle(e).fontFamily,viewport:[innerWidth,innerHeight],root:[v.clientWidth,v.scrollWidth],scroll:[scrollX,scrollY],rows:e instanceof SVGSVGElement&&e.id==='profiles'?[...e.querySelectorAll('text')].map((n,i)=>{const b=n.getBoundingClientRect(),c=getComputedStyle(n);return {ordinal:i,tag:n.tagName,parent:n.parentElement===e,owner:n.ownerDocument===document,connected:n.isConnected,text:n.textContent,font:c.fontFamily,size:c.fontSize,weight:c.fontWeight,rect:[b.x,b.y,b.width,b.height]}}):[]}}""",sel);self.group('text-'+theme+'-'+name,audit=a,measurement=m,shot=self.shot(p,theme+'-text-'+name),preposition=pre)
  self.finish(p)
 def capture_transports(self,p):
  n=self.network[self.pages.index(p)];cdp=n['_cdp'];p.wait_for_timeout(80)
  ids={r['value']['requestId'] for r in n['cdp'] if r['kind']=='Network.loadingFinished'};n.setdefault('nativeBodies',[])
  for id in sorted(ids):
   if any(x['id']==id and 'error'not in x for x in n['nativeBodies']):continue
   n['nativeBodies']=[x for x in n['nativeBodies'] if x['id']!=id]
   try:
    b=cdp.send('Network.getResponseBody',{'requestId':id});data=base64.b64decode(b['body'],validate=True)if b['base64Encoded']else b['body'].encode();f='network/'+n['label']+'-cdp-'+id.replace('.','_')+'.bin';(self.out/f).parent.mkdir(exist_ok=True);(self.out/f).write_bytes(data);n['nativeBodies'].append({'id':id,'file':f,'bytes':len(data),'sha256':SHA(data),'encoding':b['base64Encoded'],'observedNs':time.monotonic_ns()})
   except BaseException as e:n['nativeBodies'].append({'id':id,'error':repr(e)})
  n.setdefault('pwBodies',[])
  for r,id in n['_requests'].items():
   if any(x['id']==id and 'error'not in x for x in n['pwBodies']):continue
   n['pwBodies']=[x for x in n['pwBodies']if x['id']!=id]
   if not any(x['id']==id and x['kind']=='finished'for x in n['pw']):continue
   try:
    res=r.response();assert res and res.request is r;data=res.body();f='network/'+n['label']+'-pw-'+str(id)+'.bin';(self.out/f).write_bytes(data);n['pwBodies'].append({'id':id,'file':f,'bytes':len(data),'sha256':SHA(data),'observedNs':time.monotonic_ns(),'sameRequest':True})
   except BaseException as e:n['pwBodies'].append({'id':id,'error':repr(e)})
  for v in n['cdp']:
   if v['kind']=='Debugger.scriptParsed'and v['value'].get('url','').startswith('blob:'+self.server.base):
    s=v['value'];
    if any(x['scriptId']==s['scriptId']for x in n['scripts']):continue
    src=cdp.send('Debugger.getScriptSource',{'scriptId':s['scriptId']})['scriptSource'];b=src.encode();f='network/'+n['label']+'-script-'+s['scriptId']+'.mjs';(self.out/f).write_bytes(b);n['scripts'].append({'scriptId':s['scriptId'],'file':f,'sha256':SHA(b),'bytes':len(b),'observedNs':time.monotonic_ns()})
 def finish(self,p):
  self.capture_transports(p);n=self.network[self.pages.index(p)];cdp=n['_cdp'];n['finalAudit']=self.audit(p);n['finalTree']=cdp.send('Page.getFrameTree');n['finishedNs']=time.monotonic_ns();p.close();self.save('network.json',[{k:v for k,v in z.items()if not k.startswith('_')}for z in self.network])
 def run(self):
  fn=self.visual if self.case.startswith(('narrow_','visual_'))else getattr(self,self.case);fn()
 def retain(self):
  self.save('groups.json',self.groups);self.save('model-input.json',self.model);self.save('rasters.json',self.rasters);self.save('network.json',[{k:v for k,v in z.items()if not k.startswith('_')}for z in self.network]);self.save('server.json',self.server.rows)
def main():
 p=argparse.ArgumentParser();p.add_argument('--case',choices=CASES,required=True);p.add_argument('--dist',type=pathlib.Path,required=True);p.add_argument('--out',type=pathlib.Path,required=True);p.add_argument('--chrome',required=True);p.add_argument('--headless',action='store_true');a=p.parse_args();server=Server(a.dist)
 try:
  with sync_playwright()as pw:
   b=pw.chromium.launch(executable_path=a.chrome,headless=a.headless,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);r=Runner(b,server,a.out,a.dist,a.case);err=None
   try:r.run()
   except BaseException as e:
    err=repr(e);traceback.print_exc()
    for page in r.pages:
     if not page.is_closed():
      try:r.finish(page)
      except BaseException as inner:r.network[r.pages.index(page)]['partialFinishError']=repr(inner)
   finally:r.retain();r.save('result.json',{'case':a.case,'verified':err is None,'error':err,'groups':[x['name']for x in r.groups],'base':server.base,'headless':a.headless});b.close()
   if err:raise RuntimeError(err)
 finally:server.close()
if __name__=='__main__':main()
