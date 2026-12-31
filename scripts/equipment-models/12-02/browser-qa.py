#!/usr/bin/env python3
"""Actual headful Chromium native source/custody/render receipts. No source mutation or mock browser."""
import argparse,base64,copy,hashlib,http.server,json,math,mimetypes,pathlib,struct,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
KEY='bts.12-02.inert-reticle-journal.v1';ENTRY='/equipment-prototypes/12-02/current/'
CASES=['normal','pointer','consent','custody','gl','integrity','visual_direct','visual_history','narrow_320','narrow_390','narrow_768','lifecycle']
SHA=lambda b:hashlib.sha256(b).hexdigest()
MIMES={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.gz':'application/gzip','.ttf':'font/ttf','.otf':'font/otf','.ico':'image/x-icon','.png':'image/png'}
def write(p,v):p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(v,ensure_ascii=True,separators=(',',':'))+'\n')
def record_pw_response(rows,requests,r):
 # all_headers() can synchronously re-enter the Playwright dispatcher.
 # Retain actual callback-entry order/time first; do not fabricate a timestamp.
 row={'kind':'response','id':requests[r.request],'url':r.url,'status':r.status,'atNs':time.monotonic_ns()}
 rows.append(row);row['headers']=r.all_headers()
class Server:
 def __init__(self,dist):
  self.dist=dist.resolve();self.rows=[];self.lock=threading.Lock();self.poison=False;self.target='/equipment/12-02/nikon-ti2-optical.glb'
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
  self.size=(int(case.split('_')[1]),1000)if case.startswith('narrow_')else(1440,1000)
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
  a=p.evaluate('()=>window.__ti2QA.audit()');a['page']=self.network[self.pages.index(p)]['label'];return a
 def ready(self,p):p.wait_for_function("()=>document.querySelector('#ti2-custody')?.dataset.phase==='ready' && document.querySelector('#ti2-model')?.dataset.ready==='true'");p.wait_for_function('()=>window.__ti2QA.draws>0');return self.audit(p)
 def writer(self,p):p.wait_for_function("()=>document.querySelector('#ti2-custody')?.dataset.authority==='true'");return self.audit(p)
 def click(self,p,sel):
  p.locator(sel).click();p.wait_for_timeout(30)
 def center(self,p,sel):
  p.locator(sel).evaluate('(e)=>e.scrollIntoView({block:"center",inline:"nearest",behavior:"instant"})')
  p.evaluate('()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
  r=p.locator(sel).bounding_box();v=p.viewport_size
  assert r and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=v['width'] and r['y']+r['height']<=v['height'],(sel,r,v)
  return r
 def pose(self,p,asset,view):
  self.click(p,'[data-ti2-asset="'+asset+'"]');self.click(p,'[data-ti2-view="'+view+'"]')
  p.wait_for_function('([a,v])=>{const d=document.querySelector("#ti2-custody").dataset;return d.asset===a&&d.view===v}',arg=[asset,view]);return self.center(p,'#ti2-model')
 def shot(self,p,name):
  f='images/'+name+'.png';(self.out/f).parent.mkdir(exist_ok=True);before=self.audit(p);raw=p.screenshot(path=str(self.out/f));after=self.audit(p);assert before['raw']==after['raw'] and before['writes']==after['writes']
  return {'file':f,'sha256':SHA(raw),'viewport':p.viewport_size,'before':before['frame'],'after':after['frame'],'rawBefore':before['raw'],'rawAfter':after['raw'],'writesBefore':before['writes'],'writesAfter':after['writes'],'leaseBefore':before['lease'],'leaseAfter':after['lease'],'authorityBefore':before['dom']['authority'],'authorityAfter':after['dom']['authority']}
 def hit_grid(self,p,target=None):
  js='''target=>{const c=document.querySelector('#ti2-model'),r=c.getBoundingClientRect(),out=[];const sample=(x,y)=>{const point=[x,y],owned=document.elementFromPoint(x,y)===c,hit=owned?window.__ti2QA.hit(x,y):null;return {point,owned,hit}};for(const a of [.02,.5,.98])for(const b of [.02,.5,.98])out.push(sample(Math.round(r.x+r.width*a),Math.round(r.y+r.height*b)));if(target!==null){for(const n of [13,31,61]){for(let j=1;j<n;j++)for(let i=1;i<n;i++){const v=sample(Math.round(r.x+r.width*i/n),Math.round(r.y+r.height*j/n));if(v.hit?.originalName===target){out.push(v);return out}}}}return out}'''
  rows=p.evaluate(js,target);assert len(rows)>=9 and all(z['owned'] is True for z in rows)
  if target is not None:assert rows[-1]['hit'] and rows[-1]['hit']['originalName']==target,target
  return rows
 def geometry(self,p,name,asset,whole=False,target=None):
  self.center(p,'#ti2-model');hits=self.hit_grid(p,target);a=self.audit(p);g=p.evaluate('()=>window.__ti2QA.geometry()');assert g and g['frame']['draw']==a['draws']
  row={'name':name,'raw':a['raw'],'asset':asset,'view':a['dom']['view'],'theme':a['dom']['theme'],'whole':whole,'geometry':g,'hits':hits};self.model.append(row);self.save('model-input.json',self.model);return a,g,hits
 def raster(self,p,name,export=False):
  a=self.audit(p);r=p.evaluate('()=>window.__ti2QA.raster()');assert (r['width'],r['height'])==(400,256);f='rasters/'+name+'.rgba';(self.out/f).parent.mkdir(exist_ok=True);b=base64.b64decode(r['rgba'],validate=True);assert len(b)==400*256*4;(self.out/f).write_bytes(b);z=self.audit(p);assert a['raw']==z['raw'] and a['writes']==z['writes'];q={'name':name,'file':f,'sha256':SHA(b),'raw':a['raw'],'measured':a['dom']['values']['pitch']!='—','before':a,'after':z}
  if export:q['png']=self.download(p,'#ti2-image-out',name+'.png')
  self.rasters.append(q);self.save('rasters.json',self.rasters);self.raw_model('raster-replay-'+name,a);return q
 def download(self,p,sel,name):
  before=self.audit(p)
  with p.expect_download() as x:p.locator(sel).click()
  d=x.value;f='downloads/'+name;(self.out/f).parent.mkdir(exist_ok=True);d.save_as(str(self.out/f));b=(self.out/f).read_bytes();after=self.audit(p);assert before['raw']==after['raw'] and before['writes']==after['writes'];q={'file':f,'name':d.suggested_filename,'bytes':len(b),'sha256':SHA(b),'raw':before['raw'],'url':d.url,'selector':sel,'before':before,'after':after};blobs=[z for z in after['blobs']if z['url']==d.url and not any(a['url']==d.url for a in before['blobs'])];assert len(blobs)==1;q['blob']=blobs[0];self.network[self.pages.index(p)]['downloads'].append(q);return q
 def native_tap(self,p,view,target,action):
  self.pose(p,'direct',view);a,g,hits=self.geometry(p,'before-'+target,'direct',target=target);x,y=hits[-1]['point'];issue=time.monotonic_ns();p.mouse.move(x,y);returned=time.monotonic_ns();p.wait_for_function("([n,x,y])=>{const s=window.__ti2QA.events.slice(n).filter(e=>e.type==='pointermove'&&e.canvas&&e.trusted);return s.length===1&&s[0].x===x&&s[0].y===y&&s[0].buttons===0}",arg=[len(a['events']),x,y]);pre=self.audit(p);observed=time.monotonic_ns()
  approach=dict(before=a,after=pre,events=pre['events'][len(a['events']):],issueNs=issue,returnedNs=returned,observedNs=observed);self.save('approach-'+target+'.json',approach)
  downIssue=time.monotonic_ns();p.mouse.down(button='left');downReturn=time.monotonic_ns();upIssue=time.monotonic_ns();p.mouse.up(button='left');upReturn=time.monotonic_ns();p.wait_for_function('n=>window.__ti2QA.writes.length===n',arg=len(pre['writes'])+1);b=self.audit(p)
  rows=b['events'][len(pre['events']):];self.group('native-'+target,before=pre,after=b,point=[x,y],hit=hits[-1]['hit'],events=rows,action=action,geometry='before-'+target,approach=approach,drivers={'downIssueNs':downIssue,'downReturnNs':downReturn,'upIssueNs':upIssue,'upReturnNs':upReturn,'observedNs':time.monotonic_ns()});self.raw_model(target,b)
  assert json.loads(b['raw'])['events'][-1]=={'action':action,'value':None}
  assert len(b['writes'])==len(pre['writes'])+1
 def native_file(self,p,payload,name):
  f='inputs/'+name;(self.out/f).parent.mkdir(exist_ok=True);(self.out/f).write_bytes(payload);a=self.audit(p)
  with p.expect_file_chooser()as fc:p.locator('#ti2-file').click()
  fc.value.set_files(str(self.out/f));p.wait_for_timeout(100);b=self.audit(p);return a,b,{'file':f,'name':name,'sha256':SHA(payload),'bytes':len(payload)}
 def normal(self):
  p=self.open('normal');self.ready(p);a=self.writer(p);assert a['raw'] is None and not a['writes'];self.raw_model('initial',a);self.group('initial-exclusive',audit=a)
  self.raster(p,'initial',True);self.native_tap(p,'reticle','Sealed_reticle','measure');self.raster(p,'10-measured',True);self.group('report-10',report=self.download(p,'#ti2-report','10-report.json'))
  self.native_tap(p,'controls','Controller_magnification_dial','toggle');self.native_tap(p,'controls','Controller_capture_key','measure');self.raster(p,'20-measured',True);self.group('report-20',report=self.download(p,'#ti2-report','20-report.json'))
  p.locator('#ti2-focus').focus();p.keyboard.press('End');p.locator('#ti2-measure').click();b=self.audit(p);self.raw_model('focus-refused',b);self.group('focus-refused',audit=b);assert not json.loads(b['raw'])['checkpoint']['measured'] and b['dom']['controls']['ti2-report']['disabled']is True
  p.locator('#ti2-focus').focus();p.keyboard.press('Home');self.click(p,'#ti2-reset');self.click(p,'#ti2-measure');b=self.audit(p);self.raw_model('recover',b)
  self.group('journal',receipt=self.download(p,'#ti2-download','journal.json'));self.finish(p)
 def pointer(self):
  p=self.open('pointer');self.ready(p);self.writer(p);self.pose(p,'direct','controls');a,g,h=self.geometry(p,'pointer-source','direct',target='Controller_magnification_dial');x,y=h[-1]['point']
  p.mouse.move(x,y);p.wait_for_timeout(40);a=self.audit(p);p.mouse.down();p.mouse.move(x+30,y+10);p.mouse.move(x,y);p.mouse.up();b=self.audit(p);self.group('actual-drag-no-write',before=a,after=b,point=[x,y]);assert a['raw']==b['raw'] and a['writes']==b['writes']
  self.pose(p,'direct','controls');a,g,h=self.geometry(p,'pointer-right-source','direct',target='Controller_magnification_dial');x,y=h[-1]['point'];p.mouse.move(x,y);p.wait_for_timeout(40);a=self.audit(p);p.mouse.down(button='right');p.mouse.up(button='right');b=self.audit(p);self.group('actual-right-no-write',before=a,after=b,point=[x,y]);assert a['raw']==b['raw']and a['writes']==b['writes']
  self.pose(p,'history','controls');a,g,h=self.geometry(p,'historical-passive','history');point=next(z['point']for z in h if z['hit'] is not None);p.mouse.move(*point);p.wait_for_timeout(40);a=self.audit(p);p.mouse.down();p.mouse.up();b=self.audit(p);self.group('actual-history-passive',before=a,after=b,point=point);assert a['raw']==b['raw'] and a['writes']==b['writes'];self.finish(p)
 def consent(self):
  p=self.open('consent');self.ready(p);self.writer(p);self.click(p,'#ti2-measure');a=self.audit(p);good=a['raw'];self.click(p,'#ti2-reset');before=self.audit(p)
  for i,b in enumerate([b'\xef\xbb\xbf'+good.encode(),b'\xc3\x28',good.encode()+b' ',b'{}']):
   a,z,f=self.native_file(p,b,'bad-'+str(i)+'.dat');p.wait_for_function("()=>document.querySelector('#ti2-status').textContent.startsWith('Import refused')");z=self.audit(p);self.group('invalid-before-consent-'+str(i),before=a,after=z,input=f);assert not z['dom']['dialog'] and a['raw']==z['raw'] and a['writes']==z['writes']
  a,z,f=self.native_file(p,good.encode(),'good.json');p.wait_for_function("()=>document.querySelector('#ti2-consent').open");z=self.audit(p);self.click(p,'#ti2-cancel');b=self.audit(p);self.group('native-cancel',before=a,open=z,after=b,input=f);assert a['raw']==b['raw'] and a['writes']==b['writes']
  a,z,f=self.native_file(p,good.encode(),'affirm.json');p.wait_for_function("()=>document.querySelector('#ti2-consent').open");z=self.audit(p);self.click(p,'#ti2-affirm');b=self.audit(p);self.group('native-affirm',before=a,open=z,after=b,input=f);assert b['raw']==good and len(b['writes'])==len(a['writes'])+1;self.raw_model('affirm',b)
  a,z,f=self.native_file(p,good.encode(),'identical.json');p.wait_for_function("()=>document.querySelector('#ti2-status').textContent.startsWith('Identical current')");b=self.audit(p);self.group('identical-refused',before=a,after=b,input=f);assert not b['dom']['dialog'] and b['writes']==a['writes']
  self.finish(p)
 def custody(self):
  p=self.open('writer');self.ready(p);self.writer(p);self.click(p,'#ti2-measure');a=self.audit(p);q=self.open('competing');self.ready(q);self.group('read-only-competitor',writer=a,reader=self.audit(q));assert self.audit(q)['dom']['authority']=='false'
  readerBefore=self.audit(q);peer=self.open('peer',True);peerBefore=self.audit(peer);peer.evaluate('([k,v])=>localStorage.setItem(k,v)',[KEY,'foreign-corrupt']);peerAfter=self.audit(peer);p.wait_for_function("()=>document.querySelector('#ti2-custody').dataset.phase==='unknown'");q.wait_for_function("()=>document.querySelector('#ti2-custody').dataset.phase==='unknown'");p.wait_for_function("async k=>{const l=await navigator.locks.query();return ![...l.held,...l.pending].some(x=>x.name===k)}",arg=KEY);b=self.audit(p);c=self.audit(q);self.group('peer-sticky-withdraw',before=a,readerBefore=readerBefore,peerBefore=peerBefore,peerAfter=peerAfter,writer=b,reader=c);assert b['raw']==c['raw']=='foreign-corrupt' and b['writes']==a['writes'];assert b['lease']['held']==[]
  self.finish(p);self.finish(q)
  p=self.open('corrupt-reopen');p.wait_for_function("()=>document.querySelector('#ti2-custody').dataset.phase==='corrupt'");p.wait_for_function("()=>!document.querySelector('#ti2-download').disabled");a=self.audit(p);f=self.download(p,'#ti2-download','forensic.utf16le');p.wait_for_function("()=>!document.querySelector('#ti2-repair').disabled");self.click(p,'#ti2-repair');z=self.audit(p);self.click(p,'#ti2-affirm');self.ready(p);b=self.audit(p);self.group('exact-forensic-repair',before=a,consent=z,after=b,forensic=f);self.raw_model('repair',b);assert len(b['writes'])==1;self.finish(p);self.finish(peer)
 def gl(self):
  p=self.open('gl');self.ready(p);self.writer(p);self.click(p,'#ti2-measure');a=self.audit(p);p.evaluate("()=>document.querySelector('#ti2-model').dispatchEvent(new Event('webglcontextlost',{cancelable:true}))");b=self.audit(p);self.group('synthetic-gl-refused',before=a,after=b);assert b['dom']['authority']=='true'and a['writes']==b['writes']
  lossBefore=b;p.evaluate("()=>{const g=window.__ti2QA.renderer.getContext(),e=g.getExtension('WEBGL_lose_context');if(!e)throw Error('Native extension unavailable');window.__ti2NativeLoss=e;e.loseContext()}");p.wait_for_function("()=>document.querySelector('#ti2-custody').dataset.phase==='unknown'");p.wait_for_function("async k=>{const l=await navigator.locks.query();return ![...l.held,...l.pending].some(x=>x.name===k)}",arg=KEY);b=self.audit(p);self.group('native-loss-withdraw',before=lossBefore,after=b);assert b['writes']==a['writes']and b['dom']['canvasHidden']is True
  restoreBefore=b;p.evaluate("()=>window.__ti2NativeLoss.restoreContext()");p.wait_for_function("()=>window.__ti2QA.events.some(e=>e.type==='webglcontextrestored'&&e.trusted)&&!window.__ti2QA.renderer.getContext().isContextLost()");b=self.audit(p);self.group('native-restore-stays-withdrawn',before=restoreBefore,after=b);assert b['dom']['phase']=='unknown'and b['writes']==a['writes'];self.finish(p)
  p=self.open('gl-explicit-reopen');self.ready(p);self.writer(p);b=self.audit(p);self.group('explicit-reopen',after=b);assert b['raw']==a['raw']and not b['writes'];self.raw_model('reopened',b);self.finish(p)
 def integrity(self):
  self.server.poison=True;p=self.open('poison');p.wait_for_function("()=>document.querySelector('#ti2-custody').dataset.phase==='unknown'");a=self.audit(p);self.group('same-length-source-poison',audit=a);assert not a['writes']and a['attachCount']==0 and a['dom']['canvasHidden']is True and not a['lease']['held'];self.finish(p);self.server.poison=False
  p=self.open('verified-reopen');self.ready(p);self.writer(p);a=self.audit(p);self.group('verified-source-reopen',audit=a);self.raw_model('verified',a);self.finish(p)
 def lifecycle(self):
  p=self.open('lifecycle-origin');self.ready(p);self.writer(p);self.click(p,'#ti2-measure');a=self.audit(p)
  p.evaluate("""k=>window.addEventListener('pagehide',e=>{const root=document.querySelector('#ti2-custody');sessionStorage.setItem('ti2-qa-native-pagehide',JSON.stringify({trusted:e.isTrusted,target:e.target===document?'Document':e.target===window?'Window':'other',currentWindow:e.currentTarget===window,url:location.href,timeOrigin:performance.timeOrigin,at:performance.now(),raw:localStorage.getItem(k),phase:root.dataset.phase,authority:root.dataset.authority,hidden:document.querySelector('#ti2-model').hidden,graphics:root.dataset.graphics,eventTime:e.timeStamp,capture:window.__ti2QA.eventReceipt(e),writes:structuredClone(window.__ti2QA.writes)}))},{capture:false,once:true})""",KEY)
  n=self.network[self.pages.index(p)];n['priorAudits']=[a];self.capture_transports(p);p.goto(self.server.base+'/qa-peer.html',wait_until='domcontentloaded');event=p.evaluate("()=>JSON.parse(sessionStorage.getItem('ti2-qa-native-pagehide'))");p.wait_for_function("async k=>{const l=await navigator.locks.query();return ![...l.held,...l.pending].some(x=>x.name===k)}",arg=KEY);assert event['trusted']is True and event['phase']=='unknown'and event['hidden']is True;self.finish(p)
  p=self.open('lifecycle-reopen');self.ready(p);self.writer(p);b=self.audit(p);self.group('native-pagehide-reopen',before=a,event=event,after=b);assert a['raw']==b['raw']==event['raw']and not b['writes'];self.raw_model('lifecycle-reopen',b);self.finish(p)
 def visual(self):
  p=self.open('visual');self.ready(p);self.writer(p)
  for theme in ['light','dark']:
   cur=p.evaluate('()=>document.documentElement.dataset.theme')
   if cur!=theme:self.click(p,'#theme');p.wait_for_function('t=>document.documentElement.dataset.theme===t',arg=theme)
   views=['whole','front','rear','side','top','oculars','controls','reticle','nosepiece']if self.case.startswith('visual_')else['whole','controls','reticle']
   for asset in ([self.case.split('_')[1]]if self.case.startswith('visual_')else['direct','history']):
    for view in views:
     name=theme+'-'+asset+'-'+view;self.pose(p,asset,view);a,g,hits=self.geometry(p,name,asset,whole=view in ['whole','front','rear','side','top']);shot=self.shot(p,name);self.group('visual-'+name,audit=a,geometry=name,shot=shot)
   self.pose(p,'direct','reticle');self.center(p,'#ti2-raster');self.raster(p,theme+'-raster',False);self.group('raster-'+theme,audit=self.audit(p),rasterName=theme+'-raster',shot=self.shot(p,theme+'-raster'))
   for name,sel in [('head','main .head'),('data','#ti2-chart dl'),('scope','#scope-footer'),('rights','#rights-footer'),('records','.records')]:
    box=self.center(p,sel);a=self.audit(p);m=p.locator(sel).evaluate(r'''e=>{const r=e.getBoundingClientRect(),v=document.documentElement;const canvas=e.ownerDocument.createTreeWalker(e,NodeFilter.SHOW_TEXT),glyphs=[];for(let node;node=canvas.nextNode();){const parent=node.parentElement;if(!parent?.getClientRects().length)continue;const c=getComputedStyle(parent);if(c.visibility!=='visible'||c.display==='none')continue;let i=0;for(const u of node.data){const begin=i;i+=u.length;if(/\s/u.test(u))continue;const rg=e.ownerDocument.createRange();rg.setStart(node,begin);rg.setEnd(node,i);const b=rg.getBoundingClientRect();if(!b.width||!b.height)continue;glyphs.push({text:u,rect:[b.x,b.y,b.width,b.height],color:c.color,font:c.fontFamily,size:c.fontSize,opacity:c.opacity,parent:parent.tagName,disabled:parent.matches(':disabled'),backdrop:(()=>{for(let a=parent.parentElement;a;a=a.parentElement){const bg=getComputedStyle(a).backgroundColor;if(bg.startsWith('rgb('))return bg;if(bg!=='rgba(0, 0, 0, 0)')return bg}return null})()})}}return {glyphs,text:e.innerText,rect:[r.x,r.y,r.width,r.height],font:getComputedStyle(e).fontFamily,viewport:[innerWidth,innerHeight],root:[v.clientWidth,v.scrollWidth],scroll:[scrollX,scrollY],rows:[...e.querySelectorAll('h1,h2,button,label,dt,dd,span,p')].filter(x=>x.innerText.trim()).map(x=>{const z=x.getBoundingClientRect();return {text:x.innerText,rect:[z.x,z.y,z.width,z.height],font:getComputedStyle(x).fontFamily,color:getComputedStyle(x).color}})}}''');shot=self.shot(p,theme+'-text-'+name);self.group('text-'+theme+'-'+name,audit=a,measurement=m,shot=shot)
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
