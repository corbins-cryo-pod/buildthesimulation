import argparse,base64,hashlib,http.server,inspect,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
from ray import locate,nearest
import visual_capture as vc
ROOT='/simulations/equipment/07-08/simulator/'
KEY='bts.equipment.07-08.record-ledger.v1'
DOC='octo-model';DESK='macs-ledger-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Octo QA independent peer</title><p>Independent storage peer only.</p>\n'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
FOCUS_IGNORED=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
SHA=lambda b:hashlib.sha256(b).hexdigest()
def require(x,m):
 if not x:raise AssertionError(m)
def dump(p,x):pathlib.Path(p).write_text(json.dumps(x,ensure_ascii=True,indent=2)+'\n')
def lossless(p,e,arg=None):
 return json.loads(p.evaluate('async(arg)=>JSON.stringify(await ('+e+')(arg))',arg))
def state(raw):return json.loads(raw) if raw is not None else dict(schema='bts.octo.fictional-record-ledger.v1',equipment='07-08',revision=0,fixture='complete',group='all',view='reported')
def canonical(s):return json.dumps(s,separators=(',',':'),ensure_ascii=True)
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path=='/qa-peer.html':
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  if path=='/equipment/07-08/octo-documentary.glb' and self.server.delay:
   self.server.pending.set();self.server.release.wait(40);require(self.server.release.is_set(),'actual delayed GLB release deadline')
  return super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.sites=json.load(open(a.sites));self.expected=json.load(open(a.expected))
  self.pages=[];self.contexts=[];self.actions=[];self.snapshots=[];self.rays=[];self.geometry=[];self.images=[];self.roles=[];self.files=[];self.downloads=[];self.errors=[];self.focus_controls=[];self.layout=[]
 def context(self,w=1440,h=1000,touch=False):
  c=self.b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,color_scheme='light',accept_downloads=True);self.contexts.append(c);return c
 def page(self,c,label,route=ROOT,seed=None,seed_enabled=False,wait='load'):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps(dict(key=KEY,seed=seed,seedEnabled=seed_enabled,seedId=label),ensure_ascii=True)+')')
  s=c.new_cdp_session(p);n=dict(id=len(self.pages),label=label,origin=self.origin,requests={},responses={},finished={},networkEvents=[],cssPreenable=None,failures=[],redirects=[],bodies={},serverBodies={},scripts=[],breakpoints=[],binds=[],documents=[],pagehide=[],leaseConsole=[],destroyedContexts=[],debugErrors=[],active={},contexts=[],liveContexts={},scriptSources={},nativeHits=[],generation=0);self.pages.append((p,s,n));target=s.send('Target.getTargetInfo')['targetInfo'];n['browserContextId']=target['browserContextId'];n['targetId']=target['targetId']
  s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  def created(e):
   q=e['context'];n['contexts'].append(q);n['liveContexts'][q['id']]=q
  s.on('Runtime.executionContextCreated',created);s.on('Runtime.executionContextDestroyed',lambda e:(n['destroyedContexts'].append(e['executionContextId']),n['liveContexts'].pop(e['executionContextId'],None)));s.on('Runtime.executionContextsCleared',lambda e:(n['destroyedContexts'].extend(n['liveContexts'].keys()),n['liveContexts'].clear()));s.send('Runtime.enable')
  def native_event(kind,e):
   o=len(n['networkEvents'])+1;n['networkEvents'].append(dict(ordinal=o,kind=kind,requestId=e['requestId'],timestamp=e['timestamp']));return o
  def request(e):
   o=native_event('request',e)
   if 'redirectResponse' in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]={k:e.get(k) for k in ('loaderId','frameId','type','initiator','documentURL','timestamp')};n['requests'][e['requestId']].update(url=e['request']['url'],method=e['request']['method'],callbackOrdinal=o)
  def response(e):
   o=native_event('response',e);n['responses'][e['requestId']]={'url':e['response']['url'],'status':e['response']['status'],'loaderId':e.get('loaderId'),'frameId':e.get('frameId'),'type':e.get('type'),'timestamp':e.get('timestamp'),'mimeType':e['response'].get('mimeType'),'fromDiskCache':e['response'].get('fromDiskCache',False),'fromServiceWorker':e['response'].get('fromServiceWorker',False),'callbackOrdinal':o}
  def finished(e):
   o=native_event('finished',e);n['finished'][e['requestId']]={'bytes':e['encodedDataLength'],'time':e['timestamp'],'callbackOrdinal':o}
  s.on('Network.requestWillBeSent',request);s.on('Network.responseReceived',response);s.on('Network.loadingFinished',finished)
  s.on('Network.loadingFailed',lambda e:(native_event('failed',e),n['failures'].append(e)))
  # Chromium InspectorResourceContentLoader is activated only on the
  # pristine about:blank page, with ordinary network recording already
  # attached. Preserve exact CDP command results and frame/event bracket.
  if label=='visual':
   before=s.send('Page.getFrameTree')['frameTree']['frame'];start=len(n['networkEvents']);dom=s.send('DOM.enable');css=s.send('CSS.enable');after=s.send('Page.getFrameTree')['frameTree']['frame'];end=len(n['networkEvents'])
   require(before['url']==after['url']=='about:blank'and before['id']==after['id']and before['loaderId']==after['loaderId']and start==end==0 and dom==css=={},'native CSS domain enabled only before station navigation, no cache-only app traffic')
   n['cssPreenable']=dict(before=before,after=after,networkBefore=start,networkAfter=end,commands=['DOM.enable','CSS.enable'],results=[dom,css],targetId=n['targetId'])
  s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k) for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')}));s.send('Debugger.enable')
  def pause(e):
   try:
    matches=[x for x in e.get('hitBreakpoints',[]) if x in n['active']];require(len(matches)==1,'exact native compiled breakpoint identity')
    bp=matches[0];active=n['active'][bp];site=active['site'];frame=e['callFrames'][0];loc=frame['location'];script=next(x for x in n['scripts']if x['scriptId']==loc['scriptId']);document=s.send('Page.getFrameTree')['frameTree']['frame'];context=n['liveContexts'][script['executionContextId']]
    require(script['url']==self.origin+site['file'] and script['isModule'] is True and context['auxData']['isDefault'] is True and context['auxData']['frameId']==document['id'] and context['origin']==self.origin,'actual source default context, owning document and built module')
    require(loc['lineNumber']==site['line'] and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'resolved native call site')
    if site['phase']=='render':expr='globalThis.__octoQA.bind('+json.dumps(site['kind'])+','+site['renderer']+','+site['scene']+','+site['camera']+')'
    else:expr='globalThis.__octoQA.nativeHit('+json.dumps(site['kind'])+','+site['ray']+','+site['model']+','+site['owners']+','+json.dumps(site['recursive'])+')'
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':expr,'returnByValue':True,'silent':True})
    require('exceptionDetails' not in result and 'value' in result['result'],'native scope exposes exact actual renderer/scene/camera or source ray/owner')
    if loc['scriptId']not in n['scriptSources']:
     code=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();n['scriptSources'][loc['scriptId']]=dict(bytes=len(code),sha=SHA(code))
    code=n['scriptSources'][loc['scriptId']];require((code['bytes'],code['sha'])==(site['bytes'],site['sha256']),'actual executed compiled module bytes')
    receipt=dict(site=site,location=loc,script=script,context=context,frame=document['id'],loader=document['loaderId'],documentURL=document['url'],actualBytes=code['bytes'],actualSha=code['sha'],binding=result['result']['value'],breakpoint=bp,generation=active['generation'])
    if site['phase']=='render':
     n['binds'].append(receipt);n['active'].pop(bp);s.send('Debugger.removeBreakpoint',{'breakpointId':bp})
    else:n['nativeHits'].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:s.send('Debugger.resume')
  s.on('Debugger.paused',pause)
  p.on('pageerror',lambda e:self.errors.append(dict(page=n['id'],error=str(e))))
  def console(e):
   if e.text.startswith('OCTO-QA-PAGEHIDE '):n['pagehide'].append(json.loads(e.text.removeprefix('OCTO-QA-PAGEHIDE ')))
   if e.text.startswith('OCTO-QA-LEASE '):n['leaseConsole'].append(json.loads(e.text.removeprefix('OCTO-QA-LEASE ')))
  p.on('console',console)
  if route==ROOT:self.arm_breakpoints(p)
  p.goto(self.origin+route,wait_until=wait,timeout=60000);return p
 def arm_breakpoints(self,p):
  s,n=self.info(p);n['generation']+=1
  for site in self.sites:
   if site['phase']=='write':continue
   result=s.send('Debugger.setBreakpointByUrl',{'lineNumber':site['line'],'columnNumber':site['column'],'url':self.origin+site['file']});n['active'][result['breakpointId']]=dict(site=site,generation=n['generation']);n['breakpoints'].append(dict(site=site,result=result,generation=n['generation']))
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def frame(self,p):return self.info(p)[0].send('Page.getFrameTree')['frameTree']['frame']
 def wait(self,p,e,timeout=30000):p.wait_for_function(e,timeout=timeout)
 def ready(self,p,writer=True,doc=True):
  e="()=>globalThis.__octoQA&&__octoQA.snapshot().refs.includes('desk')"+("&&__octoQA.snapshot().refs.includes('documentary')&&document.querySelector('#octo-model').dataset.ready==='true'" if doc else '')
  e+="&&document.querySelector('#macs-ledger-authority').textContent==="+json.dumps('Exclusive writer'if writer else'Read only')
  self.wait(p,e);p.evaluate('()=>document.fonts.ready.then(()=>true)');require(not self.info(p)[1]['debugErrors'],'native scene binding error')
 def snap(self,p,name):
  v=lossless(p,'()=>__octoQA.snapshot()');f=self.frame(p);n=self.info(p)[1];cx=[c for c in n['liveContexts'].values()if c.get('auxData',{}).get('isDefault')and c['auxData'].get('frameId')==f['id']];require(len(cx)==1,'exact current native default source execution context');v.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=cx[0]['id'],locks=lossless(p,'async()=>navigator.locks?await navigator.locks.query():null'));self.snapshots.append(v);return v
 def flush(self,p):
  s,n=self.info(p);p.wait_for_timeout(160);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId'] for x in n['documents']):return
  ids=[i for i,r in n['requests'].items() if r['loaderId']==f['loaderId'] and r['frameId']==f['id']];icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'};ids=list(dict.fromkeys(ids+[i for i,r in n['requests'].items() if urllib.parse.urlsplit(r['url']).path in icons and i not in n['bodies']]))
  for i in ids:
   if i in n['bodies'] or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlsplit(r['url']);path=u.path+'index.html' if u.path.endswith('/')else u.path
   if path=='/qa-peer.html':expected=PEER
   else:
    dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
    if not dst.is_relative_to(pathlib.Path(self.a.dist).resolve()) or not dst.is_file():continue
    expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   try:
    v=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if v['base64Encoded']else'UTF8')
   except Exception as e:n['bodies'][i]=dict(path=path,error=str(e))
  p.evaluate('()=>__octoQA.settle()');terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId']);n['documents'].append(dict(frame=f,ids=ids,terminal=terminal,evidence=lossless(p,'()=>__octoQA.evidence()')))
  for bp,site in list(n['active'].items()):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
 def reload(self,p,writer=True):
  self.flush(p);self.arm_breakpoints(p);p.reload(wait_until='load');self.ready(p,writer=writer)
 def click(self,p,s):q=p.locator(s);require(q.is_enabled(),'disabled '+s);q.click()
 def select(self,p,s,v):
  l=p.locator(s);options=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');require(v in options,'known exact select value');l.focus();l.press('Home')
  for _ in range(options.index(v)):l.press('ArrowDown')
  l.press('Tab');require(l.input_value()==v,'native keyboard selection '+s)
 def camera(self,p,kind):return lossless(p,'k=>__octoQA.camera(k)',kind)
 def geometry_for(self,p,kind):
  g=lossless(p,'k=>__octoQA.geometry(k)',kind);f=self.frame(p);g.update(id=len(self.geometry),page=self.info(p)[1]['id'],frame=f['id'],loader=f['loaderId']);self.geometry.append(g);return g
 def pose(self,p,kind,view):
  self.click(p,'[data-view="'+view+'"]'if kind=='documentary'else '#macs-ledger-'+view);p.locator('#'+(DOC if kind=='documentary'else DESK)).scroll_into_view_if_needed();p.wait_for_timeout(80)
 def native(self,p,kind,phase,x,y):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase=='down'else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def native_ray(self,p,name,kind,names,action,pointer='mouse',pose=True):
  if pose:self.pose(p,kind,'chart'if kind=='documentary'else'records')
  a=self.snap(p,name+':before');cam=self.camera(p,kind);g=self.geometry_for(p,kind);hit=locate(cam,g,names)
  require(hit['x']>=0 and hit['y']>=0 and hit['x']<a['client'][0] and hit['y']<a['client'][1],'visible native ray')
  self.native(p,pointer,'down',hit['x'],hit['y']);self.native(p,pointer,'up',hit['x'],hit['y']);p.wait_for_timeout(80);z=self.snap(p,name+':after')
  self.rays.append(dict(name=name,kind=kind,pointer=pointer,action=action,before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  if kind=='desk':
   old=state(a['raw'])
   if action:
    old[action[0]]=action[1];old['revision']+=1;require(z['raw']==canonical(old) and z['writes']==a['writes']+1,'one exact named desk action '+name)
   else:require(z['raw']==a['raw'] and z['writes']==a['writes'],'passive desk no write')
  elif action=='cycle':
   require(z['documentary']['shape']==['octagon','square','disk'][(['octagon','square','disk'].index(a['documentary']['shape'])+1)%3] and a['raw']==z['raw'] and a['writes']==z['writes'],'documentary static shape-only action')
  elif action=='overlay':require(z['documentary']['overlay']!=a['documentary']['overlay'] and a['raw']==z['raw'] and a['writes']==z['writes'],'documentary static overlay-only action')
  else:require(z['documentary']['shape']==a['documentary']['shape'] and z['documentary']['overlay']==a['documentary']['overlay'] and a['raw']==z['raw'],'passive documentary surface')
  return hit
 def export(self,p,selector,name):
  a=self.snap(p,name+':before')
  with p.expect_download()as d:self.click(p,selector)
  v=d.value;raw=pathlib.Path(v.path()).read_bytes();dest=self.out/(name+'.bin');dest.write_bytes(raw);z=self.snap(p,name+':after')
  self.downloads.append(dict(name=name,page=a['page'],selector=selector,suggested=v.suggested_filename,url=v.url,file=dest.name,bytes=len(raw),sha256=SHA(raw),before=a['name'],after=z['name']))
  require(a['raw']==z['raw'] and a['writes']==z['writes'],'export is read-only');return raw
 def file(self,p,name,raw):
  dest=self.out/name;dest.write_bytes(raw);before=self.snap(p,name+':before')
  with p.expect_file_chooser()as d:self.click(p,'#macs-ledger-file')
  fc=d.value;require(fc.element.evaluate("e=>e===document.getElementById('macs-ledger-file')&&e.ownerDocument===document&&e.isConnected"),'exact native file chooser owner')
  fc.set_files(str(dest.resolve()));p.wait_for_timeout(120);after=self.snap(p,name+':after');self.files.append(dict(name=name,page=before['page'],file=dest.name,bytes=len(raw),sha256=SHA(raw),before=before['name'],after=after['name'],actualChooser=True,sourcePath=str(dest.resolve()),mtimeNs=dest.stat().st_mtime_ns));return after
 def theme(self,p,want):
  if p.locator('html').get_attribute('data-theme')!=want:self.click(p,'#themeToggle')
  self.wait(p,'()=>document.documentElement.dataset.theme==='+json.dumps(want));p.wait_for_timeout(100)
 def normal(self):
  p=self.page(self.context(),'normal',seed_enabled=True);self.ready(p);self.snap(p,'normal-start')
  self.select(p,'#shape','square');self.snap(p,'shape-square');self.select(p,'#shape','disk');self.snap(p,'shape-disk')
  self.export(p,'#json','shape-export')
  self.native_ray(p,'doc-cycle','documentary',['Plaque_Change_Shape'],'cycle')
  self.native_ray(p,'doc-overlay','documentary',['Plaque_Overlay_Disk'],'overlay')
  self.pose(p,'documentary','whole');self.native_ray(p,'doc-passive','documentary',['Orange_main_shell','Yellow_sloping_operator_fascia'],None,pose=False)
  for k in 'ABCDEFGH':self.native_ray(p,'desk-group-'+k,'desk',['Ledger_group_'+k,'Label '+k,*['Record '+k+'-'+str(j)for j in range(1,5)]],['group',k])
  for k in ('complete','gaps','none'):self.native_ray(p,'desk-fixture-'+k,'desk',['Ledger_fixture_'+k,'Fixture '+k],['fixture',k])
  for k in ('all','reported','bounds'):
   action=['group','all']if k=='all'else['view',k]
   self.native_ray(p,'desk-view-'+k,'desk',['Ledger_group_all'if k=='all'else'Ledger_view_'+k,'View '+k],action)
  self.native_ray(p,'desk-passive','desk',['Record desk slab','Inert desk support','Record desk identity'],None)
  self.export(p,'#macs-ledger-save','normal-state');self.export(p,'#macs-ledger-report','normal-report')
  for part in self.expected['parts']:
   self.select(p,'#octo-part',part['id']);a=self.snap(p,'label-'+part['id']);require(a['documentary']['partInfo']==part['label']+' · '+part['note'],'exact documentary part label '+part['id']);self.actions.append(dict(kind='part',id=part['id'],snapshot=a['name'],camera=self.camera(p,'documentary')))
  self.click(p,'#octo-label');self.snap(p,'label-hidden')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer',seed_enabled=True);self.ready(p)
  for kind in ('mouse','pen','touch'):
   self.native_ray(p,'pointer-desk-'+kind,'desk',['Ledger_group_B','Label B','Record B-1'],['group','B'],kind)
   self.native_ray(p,'pointer-doc-'+kind,'documentary',['Plaque_Change_Shape'],'cycle',kind)
  self.pose(p,'desk','records');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,['Label H','Ledger_group_H','Record H-1']);a=self.snap(p,'drag-before')
  x,y=hit['x'],hit['y'];self.native(p,'mouse','down',x,y)
  for i in range(1,6):self.native(p,'mouse','move',x+9*i,y+4*i)
  self.native(p,'mouse','up',x+45,y+20);z=self.snap(p,'drag-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'native drag cannot append')
  self.actions.append(dict(kind='drag',before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  self.pose(p,'desk','records');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,['Ledger_group_H','Label H']);a=self.snap(p,'touch-cancel-before');self.native(p,'touch','down',hit['x'],hit['y']);self.native(p,'touch','cancel',hit['x'],hit['y']);z=self.snap(p,'touch-cancel-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'actual native touch cancellation');self.actions.append(dict(kind='touchCancel',before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  self.native_ray(p,'touch-recovery','desk',['Ledger_group_H','Label H'],['group','H'],'touch')
 def authority(self):
  c=self.context();p=self.page(c,'writer',seed_enabled=True);self.ready(p);peer=self.page(c,'peer');self.ready(peer,writer=False)
  a=self.snap(peer,'peer-denied-before');self.click(peer,'#macs-ledger-claim');self.wait(peer,"()=>document.getElementById('macs-ledger-status').textContent.includes('No exclusive lock')");z=self.snap(peer,'peer-denied-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'peer denied')
  self.native_ray(p,'writer-group','desk',['Ledger_group_C','Label C'],['group','C']);self.wait(peer,"()=>document.getElementById('macs-ledger-group').value==='C'")
  a=self.snap(p,'aba-before');raw=a['raw'];other=state(raw);other['group']='D';other['revision']+=1;peer.evaluate('([a,b])=>{__octoQA.driverRaw(a);__octoQA.driverRaw(b)}',[canonical(other),raw])
  self.wait(p,"()=>document.getElementById('macs-ledger-status').textContent.includes('retired authority')");z=self.snap(p,'aba-after');require(z['raw']==raw and z['writes']==a['writes'] and z['ledger']['claim'] is True and z['ledger']['authority']=='Read only','native ABA retirement')
  self.wait(peer,"()=>!document.getElementById('macs-ledger-claim').disabled");self.click(peer,'#macs-ledger-claim');self.ready(peer);self.native_ray(peer,'exclusive-successor','desk',['Ledger_group_E','Label E'],['group','E'])
  self.actions.append(dict(kind='authority',before=a['name'],after=z['name'],peer=self.snap(peer,'successor-final')['name']))
 def consent(self):
  p=self.page(self.context(),'consent',seed_enabled=True);self.ready(p);a=self.snap(p,'consent-start');s=state(a['raw']);s.update(revision=11,fixture='gaps',group='H',view='bounds');raw=canonical(s).encode()
  self.file(p,'valid-cancel.json',raw);self.wait(p,"()=>document.getElementById('macs-ledger-consent').open");self.click(p,'#macs-ledger-reject');z=self.snap(p,'dialog-rejected');require(z['raw']==a['raw'] and z['writes']==a['writes'],'dialog reject preserves exact state')
  cd,_=self.info(p);before=self.snap(p,'chooser-cancel-before');on=cd.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#macs-ledger-file');self.wait(p,"()=>__octoQA.evidence().events.some(x=>x.type==='cancel'&&x.id==='macs-ledger-file'&&x.trusted&&x.ordinal>"+str(before['ordinal'])+")");off=cd.send('Page.setInterceptFileChooserDialog',{'enabled':False});after=self.snap(p,'chooser-cancel-after')
  self.actions.append(dict(kind='chooserCancel',before=before['name'],after=after['name'],enable=on,disable=off));require(before['raw']==after['raw'] and before['writes']==after['writes'],'native chooser cancel no write')
  for name,b in [('bad-utf8.json',bytes([255])),('bad-bom.json',b'\xef\xbb\xbf'+raw),('bad-report.json',b'{"schema":"bts.octo.fictional-record-report.v1"}')]:
   z=self.file(p,name,b);require(not z['ledger']['modal'] and z['raw']==a['raw'] and z['writes']==a['writes'],'invalid file no modal/write')
  self.file(p,'valid-import.json',raw);self.wait(p,"()=>document.getElementById('macs-ledger-consent').open");before=self.snap(p,'valid-modal');self.click(p,'#macs-ledger-accept');after=self.snap(p,'valid-accepted');s['revision']=state(a['raw'])['revision']+1;require(after['raw']==canonical(s) and after['writes']==a['writes']+1,'one exact imported revision')
  self.actions.append(dict(kind='consent',before=before['name'],after=after['name'],input='valid-import.json'));self.export(p,'#macs-ledger-save','import-state');self.export(p,'#macs-ledger-report','import-report');self.reload(p);require(self.snap(p,'import-reload')['raw']==after['raw'],'exact reload import')
 def integrity(self):
  corrupt='wrong\x00\ud800\n';c=self.context();p=self.page(c,'bad-storage',seed=corrupt,seed_enabled=True);self.ready(p,writer=False);a=self.snap(p,'corrupt-start')
  require(a['raw']==corrupt and a['ledger']['save'] is True and a['ledger']['report'] is True and a['ledger']['controls'] is True and a['writes']==0,'exact corrupt raw remains held')
  peer=self.page(c,'integrity-peer','/qa-peer.html');valid=canonical(dict(state(None),revision=2,fixture='gaps'));peer.evaluate('r=>__octoQA.driverRaw(r)',valid)
  self.wait(p,"()=>!document.getElementById('macs-ledger-claim').disabled");self.click(p,'#macs-ledger-claim');self.ready(p);z=self.snap(p,'integrity-recovered');require(z['raw']==valid and z['writes']==0,'actual corrected peer data without invented write');self.export(p,'#macs-ledger-save','recovered-state')
 def gl(self):
  self.server.delay=True;p=self.page(self.context(),'gl',seed_enabled=True,wait='domcontentloaded');self.wait(p,"()=>__octoQA.snapshot().graphics['octo-model'].lost===false");require(self.server.pending.wait(8),'actual native GLB request still delayed')
  a=self.snap(p,'delayed-before-loss');require(a['documentary']['ready'] is None,'asset not loaded')
  self.gl_cycle(p,DOC,'delayed-documentary',restore_wait=False);self.server.release.set();self.server.delay=False;self.ready(p);a=self.snap(p,'delayed-ready');require(a['documentary']['ready']=='true','actual delayed asset recovered')
  self.gl_cycle(p,DESK,'ledger-live');self.gl_cycle(p,DOC,'documentary-live')
 def gl_cycle(self,p,id,name,restore_wait=True):
  a=self.snap(p,name+':before-loss');p.evaluate('id=>__octoQA.gl(id,"lose")',id);p.wait_for_function('([id,ord])=>__octoQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextlost"&&x.stage==="post-task"&&x.trusted&&x.defaultPrevented&&x.ordinal>ord)',arg=[id,a['ordinal']])
  h=self.snap(p,name+':held');require(h['graphics'][id]['lost'] is True,'genuine native context lost')
  if id==DESK:require(h['ledger']['authority']=='Read only' and h['ledger']['controls'] is True,'ledger authority held')
  else:require(h['documentary']['ready'] is None,'documentary no ready while lost')
  if id==DESK:
   l=p.locator('#macs-ledger-reset');l.scroll_into_view_if_needed();bb=l.bounding_box();require(bb and not l.is_enabled(),'actual held ledger reset disabled');p.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
  else:
   self.select(p,'#shape','disk'if h['documentary']['shape']!='disk'else'square')
  held_action=self.snap(p,name+':held-action');require(held_action['graphics'][id]['draws']==h['graphics'][id]['draws']and held_action['raw']==h['raw']and held_action['writes']==h['writes'],'native held attempted action cannot draw/write')
  p.evaluate('id=>__octoQA.gl(id,"restore")',id);p.wait_for_function('([id,ord])=>__octoQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextrestored"&&x.stage==="post-task"&&x.trusted&&x.ordinal>ord)',arg=[id,h['ordinal']]);p.wait_for_timeout(160)
  if restore_wait:self.ready(p)
  z=self.snap(p,name+':after-restore');require(a['raw']==z['raw'] and a['writes']==z['writes'] and z['graphics'][id]['lost'] is False,'exact held raw/write and genuine restored context')
  self.actions.append(dict(kind='gl',canvas=id,name=name,before=a['name'],held=h['name'],heldAction=held_action['name'],after=z['name'],pendingAsset=not restore_wait))
 def lifecycle(self):
  c=self.context();p=self.page(c,'lifecycle',seed_enabled=True);self.ready(p);self.native_ray(p,'lifecycle-write','desk',['Ledger_group_A','Label A'],['group','A']);peer=self.page(c,'lifecycle-peer');self.ready(peer,writer=False)
  p.evaluate('()=>__octoQA.latePagehide()');a=self.snap(p,'life-armed');self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.wait(peer,"()=>!document.getElementById('macs-ledger-claim').disabled");self.click(peer,'#macs-ledger-claim');self.ready(peer)
  self.native_ray(peer,'lifecycle-successor','desk',['Ledger_group_D','Label D'],['group','D']);self.flush(p);self.arm_breakpoints(p);p.goto(self.origin+ROOT,wait_until='load');self.ready(p,writer=False)
  self.actions.append(dict(kind='lifecycle',before=a['name'],after=self.snap(p,'life-returned')['name'],peer=self.snap(peer,'life-peer')['name']))
 def viewport(self):
  p=self.page(self.context(),'viewport',seed_enabled=True);self.ready(p);self.pose(p,'documentary','whole');self.pose(p,'desk','overview');failures=[]
  for id in (DOC,DESK):
   initial=self.snap(p,'viewport-'+id+'-initial')
   for name,css in [('collapsed',{'display':'none'}),('positive',{'display':'block','width':'242.4px','height':'300px'}),('fractional',{'width':'242.8px','height':'300px'}),('subpixel',{'width':'.4px','height':'.4px'}),('recovered',{'width':'242.4px','height':'300px'})]:
    a=self.snap(p,'viewport-'+id+'-'+name+':before');want='dark'if a['theme']=='light'else'light';p.evaluate('o=>__octoQA.armLayout(o)',dict(canvas=id,target='themeToggle',event='click',css=css));self.theme(p,want);z=self.snap(p,'viewport-'+id+'-'+name+':after')
    self.actions.append(dict(kind='viewport',canvas=id,name=name,before=a['name'],after=z['name'],camera=None if name in ('collapsed','subpixel')else lossless(p,'k=>__octoQA.camera(k,true)','documentary'if id==DOC else'desk')))
    if name in ('collapsed','subpixel'):
     if not(z['graphics'][id]['draws']==a['graphics'][id]['draws']and z['graphics'][id]['clears']==a['graphics'][id]['clears']and(id!=DOC or z['documentary']['ready'] is None)):failures.append('native source wrapper drew invalid '+id+' '+name)
    elif not(z['graphics'][id]['backing']==[242,300]and z['graphics'][id]['draws']>a['graphics'][id]['draws']and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws']and(id!=DOC or z['documentary']['ready']=='true')):failures.append('native positive fractional backing '+id+' '+name)
   p.evaluate('id=>__octoQA.clearLayout(id)',id);self.theme(p,initial['theme']);self.snap(p,'viewport-'+id+'-return')
  require(not failures,'; '.join(failures))
 def focus(self):
  c=self.context(touch=True);p=self.page(c,'focus-source',seed_enabled=True);self.ready(p);peer=self.page(c,'focus-peer','/qa-peer.html');bc=self.b.new_browser_cdp_session()
  driver=pathlib.Path(os.environ['OCTO_FOCUS_DRIVER_ROOT']).resolve()
  import playwright
  require(pathlib.Path(playwright.__file__).resolve().is_relative_to(driver),'exact focus-only driver root')
  script=driver/'playwright/driver/package/lib/server/chromium/crPage.js';require((len(script.read_bytes()),SHA(script.read_bytes()))==(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'exact patched driver bytes')
  argv=bc.send('Browser.getBrowserCommandLine')['arguments'];require(not set(argv)&set(FOCUS_IGNORED),'actual Chrome native focus suppressors absent')
  targets={}
  for label,page in [('source',p),('peer',peer)]:
   s,_=self.info(page);info=s.send('Target.getTargetInfo')['targetInfo'];disabled=s.send('Emulation.setFocusEmulationEnabled',{'enabled':False});targets[label]=dict(targetId=info['targetId'],url=info['url'],window=bc.send('Browser.getWindowForTarget',{'targetId':info['targetId']})['windowId'],disabled=disabled)
  xdo=lambda *a:subprocess.check_output(['xdotool',*a],text=True).strip()
  def activate(label,stage):
   page=p if label=='source'else peer;uid=targets[label]['targetId'];result=bc.send('Target.activateTarget',{'targetId':uid});page.wait_for_timeout(170)
   title=page.title();windows=xdo('search','--onlyvisible','--name',re.escape(title)).splitlines();require(len(windows)==1 and windows[0].isdigit(),'unique exact native Chrome X11 title '+title)
   win=windows[0];xdo('windowfocus','--sync',win);page.wait_for_timeout(120);actual=xdo('getwindowfocus');native_title=xdo('getwindowname',win)
   require(actual==win and native_title.startswith(title),'native X11 focus/tab title')
   self.focus_controls.append(dict(stage=stage,target=label,targetId=uid,result=result,window=win,focused=actual,nativeTitle=native_title,source=lossless(p,'()=>({focused:document.hasFocus(),hidden:document.hidden,visibility:document.visibilityState})'),peer=lossless(peer,'()=>({focused:document.hasFocus(),hidden:document.hidden,visibility:document.visibilityState})')))
  for kind in ('mouse','pen','touch'):
   activate('source',kind+'-armed');self.pose(p,'desk','records');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,['Ledger_group_C','Label C']);a=self.snap(p,'focus-'+kind+'-before')
   self.native(p,kind,'down',hit['x'],hit['y']);activate('peer',kind+'-departed');mid=self.snap(p,'focus-'+kind+'-departed')
   require(not mid['focused'] or mid['hidden'],'genuine source focus departure')
   activate('source',kind+'-returned');hover=None
   if kind in ('mouse','pen'):
    target=p.locator('#macs-ledger-authority');bb=target.bounding_box();require(bb and bb['width']>0 and bb['height']>0,'visible native foreign authority hover target');hx=bb['x']+bb['width']/2;hy=bb['y']+bb['height']/2;require(0<=hx<p.viewport_size['width']and 0<=hy<p.viewport_size['height'],'actual visible foreign hover target')
    owned=p.evaluate('([x,y])=>document.elementFromPoint(x,y)?.id', [hx,hy]);require(owned=='macs-ledger-authority','exact visible native foreign hover owner');ss,_=self.info(p);ss.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=hx,y=hy,buttons=0,pointerType='mouse'));hover=dict(id=owned,point=[hx,hy])
   self.native(p,kind,'up',hit['x'],hit['y']);z=self.snap(p,'focus-'+kind+'-after')
   require(a['raw']==z['raw'] and a['writes']==z['writes'],'native focus gesture cannot append')
   self.actions.append(dict(kind='focus',pointer=kind,before=a['name'],departed=mid['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit'],afterCamera=self.camera(p,'desk'),targets=targets,hover=hover))
   self.native_ray(p,'focus-recovery-'+kind,'desk',['Ledger_group_C','Label C'],['group','C'],kind)
 def scroll_receipt(self,p):
  return lossless(p,"()=>({root:[scrollX,scrollY],locals:[...document.querySelectorAll('.macs-scroll,.dn-table')].map(e=>[e.scrollLeft,e.scrollTop])})")
 def restore_scroll(self,p,v):
  p.evaluate("v=>{document.querySelectorAll('.macs-scroll,.dn-table').forEach((e,i)=>e.scrollTo({left:v.locals[i][0],top:v.locals[i][1],behavior:'instant'}));window.scrollTo({left:v.root[0],top:v.root[1],behavior:'instant'})}",v)
  require(self.scroll_receipt(p)==v,'exact original page and local table scroll restored')
 def image(self,p,selector,name,kind='element'):return vc.image(self,p,selector,name,kind)
 def table_tiles(self,p,name,selector):return vc.table_tiles(self,p,name,selector)
 def census(self,p,name):return vc.census(self,p,name)
 def visual(self,width=1440):
  p=self.page(self.context(width,844 if width<1000 else 1000),'visual',seed_enabled=True);self.ready(p);self.native_ray(p,'visual-gaps','desk',['Ledger_fixture_gaps','Fixture gaps'],['fixture','gaps']);self.native_ray(p,'visual-bounds','desk',['Ledger_view_bounds','View bounds'],['view','bounds'])
  for theme in ('light','dark'):
   self.theme(p,theme);self.census(p,theme+'-census');a=self.snap(p,theme+'-visual-state')
   for kind,id,views in [('documentary',DOC,['whole','chart']),('desk',DESK,['overview','records'])]:
    for view in views:
     self.pose(p,kind,view);name=theme+'-'+kind+'-'+view;self.image(p,'#'+id,name,'webgl');image=self.images[-1];self.actions.append(dict(kind='visualCam',name=name,camera=image['detail']['camera'],geometry=image['geometry']))
   self.image(p,'#shape-chart',theme+'-shape-chart','chart');self.image(p,'.macs-io label:has(#macs-ledger-file)',theme+'-file-control','file')
   for photo in ('reference-overview.webp','reference-side.webp'):
    selector='#evidence img[src$="'+photo+'"]';p.locator(selector).scroll_into_view_if_needed();p.wait_for_function('s=>document.querySelector(s).complete&&document.querySelector(s).naturalWidth>0',arg=selector);self.image(p,selector,theme+'-photo-'+photo.replace('.webp',''),'photo')
   for selector in ('h1.pageTitle','#status','#asset','#macs-ledger-reading','#macs-ledger-bounds','#macs-ledger-authority'):
    name=theme+'-role-'+selector.replace('#','').replace('.','-');detail=self.image(p,selector,name,'role');self.roles.append(dict(name=name,selector=selector,detail=detail))
   for i,selector in enumerate(('.macs-scroll:nth-of-type(1)','.macs-scroll:nth-of-type(2)')):
    # Explicit section-owned table selectors by exact child position.
    q='#macs-ledger-group-table'if i==0 else'#macs-ledger-record-table';container=p.locator(q).locator('xpath=../..');require(container.evaluate("e=>e.classList.contains('macs-scroll')"),'exact table scroll owner')
    self.table_tiles(p,theme+'-table-'+str(i),'.macs-scroll:has('+q+')')
   self.snap(p,theme+'-visual-end')
 def execute(self):
  try:
   if self.a.case.startswith('narrow_'):self.visual(int(self.a.case.split('_')[1]))
   else:getattr(self,self.a.case)()
   require(not self.errors,'actual native pageerrors '+repr(self.errors))
  finally:
   self.server.release.set()
 def retain(self,error):
  for p,s,n in self.pages:
   try:self.flush(p)
   except Exception as e:n['flushError']=str(e)
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('actions',self.actions),('rays',self.rays),('geometry',self.geometry),('images',self.images),('roles',self.roles),('files',self.files),('downloads',self.downloads),('layout',self.layout),('focus-controls',self.focus_controls),('transport',[{k:v for k,v in n.items() if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
def main():
 ap=argparse.ArgumentParser()
 for n in ('case','dist','out','chrome','sites','expected','revision'):ap.add_argument('--'+n,required=True)
 a=ap.parse_args();require(a.case in CASES,'known exact case')
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(pathlib.Path(a.dist).resolve())));server.delay=False;server.pending=threading.Event();server.release=threading.Event();threading.Thread(target=server.serve_forever,daemon=True).start()
 with sync_playwright()as w:
  b=w.chromium.launch(executable_path=a.chrome,headless=False,ignore_default_args=FOCUS_IGNORED if a.case=='focus'else None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
  q=QA(a,b,server);error=None
  try:q.execute()
  except Exception as e:error=traceback.format_exc();print(error)
  finally:q.retain(error);b.close();server.shutdown()
  if error:raise SystemExit(1)
if __name__=='__main__':main()
