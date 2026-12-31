import argparse,base64,hashlib,http.server,inspect,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
from ray import locate,nearest
ROOT='/simulations/equipment/07-09/simulator/'
KEY='bts.equipment.07-09.opaque-records.v1'
DOC='lonza09-canvas';DESK='lonza-record-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Lonza QA independent peer</title><p>Independent storage peer only.</p>\n'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
FOCUS_IGNORED=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
SHA=lambda b:hashlib.sha256(b).hexdigest()
def require(x,m):
 if not x:raise AssertionError(m)
def dump(p,x):pathlib.Path(p).write_text(json.dumps(x,ensure_ascii=True,indent=2)+'\n')
def lossless(p,e,arg=None):
 return json.loads(p.evaluate('async(arg)=>JSON.stringify(await ('+e+')(arg))',arg))
def state(raw):return json.loads(raw) if raw is not None else dict(schema='bts.lonza.fictional-opaque-records.v1',equipment='07-09',revision=0,left='C01',right='C04',focus='left',view='labels')
def canonical(s):return json.dumps(s,separators=(',',':'),ensure_ascii=True)
def transition(s,a):
 v=dict(s);v['revision']+=1;k=a[0];arg=a[1] if len(a)>1 else None
 if k=='condition':
  slot=v['focus'];other='right'if slot=='left'else'left'
  if v[other]==arg:v[other]=v[slot]
  v[slot]=arg
 elif k in('focus','view'):v[k]=arg
 elif k=='swap':v['left'],v['right']=v['right'],v['left']
 elif k=='reset':v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unsupported source action')
 return v
def drawing_view(s):return 'STACK-CROPPED'if s['documentary']['drawing'].startswith('STACK-CROPPED')else'STACK-FULL'
def names_for(c):return ['Record_'+c,'ID '+c,'Observation '+c,'Nominal record marker '+c,'Left selector '+c,'Right selector '+c]

class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path=='/qa-peer.html':
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  if path=='/equipment/07-09/lonza-core-x.glb' and self.server.delay:
   self.server.pending.set();self.server.release.wait(40);require(self.server.release.is_set(),'actual delayed GLB release deadline')
  return super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.sites=json.load(open(a.sites));self.expected=json.load(open(a.expected))
  self.pages=[];self.contexts=[];self.actions=[];self.snapshots=[];self.rays=[];self.geometry=[];self.images=[];self.roles=[];self.files=[];self.downloads=[];self.errors=[];self.focus_controls=[];self.layout=[];self.image_attempts=[]
 def context(self,w=1440,h=1000,touch=False):
  c=self.b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,color_scheme='light',accept_downloads=True);self.contexts.append(c);return c
 def page(self,c,label,route=ROOT,seed=None,seed_enabled=False,wait='load'):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps(dict(key=KEY,seed=seed,seedEnabled=seed_enabled,seedId=label),ensure_ascii=True)+')')
  s=c.new_cdp_session(p);n=dict(id=len(self.pages),contextId=self.contexts.index(c),label=label,origin=self.origin,requests={},responses={},finished={},failures=[],redirects=[],bodies={},serverBodies={},scripts=[],breakpoints=[],binds=[],documents=[],pagehide=[],leaseConsole=[],debugErrors=[],active={},contexts=[],liveContexts={},scriptSources={},nativeHits=[],networkEvents=[],networkSequence=0,cssPreenable=None);self.pages.append((p,s,n));target=s.send('Target.getTargetInfo')['targetInfo'];n['nativeBrowserContextId']=target['browserContextId'];n['targetId']=target['targetId']
  s.send('Page.enable');s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  def created(e):
   q=e['context'];n['contexts'].append(q);n['liveContexts'][q['id']]=q
  s.on('Runtime.executionContextCreated',created);s.on('Runtime.executionContextDestroyed',lambda e:n['liveContexts'].pop(e['executionContextId'],None));s.on('Runtime.executionContextsCleared',lambda e:n['liveContexts'].clear());s.send('Runtime.enable')
  def network(kind,e):
   n['networkSequence']+=1;ordinal=n['networkSequence'];n['networkEvents'].append(dict(kind=kind,requestId=e['requestId'],ordinal=ordinal,timestamp=e['timestamp']));return ordinal
  def request(e):
   if 'redirectResponse' in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]={k:e.get(k) for k in ('loaderId','frameId','type','initiator','documentURL','timestamp')};n['requests'][e['requestId']].update(url=e['request']['url'],method=e['request']['method'],ordinal=network('request',e))
  def response(e):
   n['responses'][e['requestId']]={'url':e['response']['url'],'status':e['response']['status'],'loaderId':e.get('loaderId'),'frameId':e.get('frameId'),'type':e.get('type'),'timestamp':e.get('timestamp'),'ordinal':network('response',e)}
  def finish(e):
   n['finished'][e['requestId']]={'bytes':e['encodedDataLength'],'time':e['timestamp'],'ordinal':network('finished',e)}
  s.on('Network.requestWillBeSent',request)
  s.on('Network.responseReceived',response)
  s.on('Network.loadingFinished',finish)
  s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  # CSS inspector's ResourceContentLoader must be enabled only on the
  # pristine initial blank native target, after network callback capture.
  if label=='visual':
   before=s.send('Page.getFrameTree')['frameTree']['frame'];start=len(n['networkEvents']);dom=s.send('DOM.enable');css=s.send('CSS.enable');after=s.send('Page.getFrameTree')['frameTree']['frame'];end=len(n['networkEvents'])
   require(before['url']==after['url']=='about:blank'and before['id']==after['id']==n['targetId']and before['loaderId']==after['loaderId']and start==end==0 and not n['failures']and dom==css=={},'native CSS domain activated on pristine blank target before any station resource')
   n['cssPreenable']=dict(before=before,after=after,networkBefore=start,networkAfter=end,commands=['DOM.enable','CSS.enable'],results=[dom,css],targetId=n['targetId'])
  s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k) for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')}));s.send('Debugger.enable')
  def pause(e):
   try:
    matches=[x for x in e.get('hitBreakpoints',[]) if x in n['active']];require(len(matches)==1,'exact native compiled breakpoint identity')
    bp=matches[0];site=n['active'][bp];frame=e['callFrames'][0];loc=frame['location'];script=next(x for x in n['scripts']if x['scriptId']==loc['scriptId']);document=s.send('Page.getFrameTree')['frameTree']['frame'];context=n['liveContexts'][script['executionContextId']]
    require(script['url']==self.origin+site['file'] and script['isModule'] is True and context['auxData']['isDefault'] is True and context['auxData']['frameId']==document['id'] and context['origin']==self.origin,'actual source default context, owning document and built module')
    require(loc['lineNumber']==site['line'] and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'resolved native call site')
    if site['phase']=='render':expr='globalThis.__lonzaQA.bind('+json.dumps(site['kind'])+','+site['renderer']+','+site['scene']+','+site['camera']+')'
    else:expr='globalThis.__lonzaQA.nativeHit('+json.dumps(site['kind'])+','+site['ray']+','+site['model']+','+site['owners']+','+json.dumps(site['recursive'])+')'
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':expr,'returnByValue':True,'silent':True})
    require('exceptionDetails' not in result and 'value' in result['result'],'native scope exposes exact actual renderer/scene/camera or source ray/owner')
    if loc['scriptId']not in n['scriptSources']:
     code=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();n['scriptSources'][loc['scriptId']]=dict(bytes=len(code),sha=SHA(code))
    code=n['scriptSources'][loc['scriptId']];require((code['bytes'],code['sha'])==(site['bytes'],site['sha256']),'actual executed compiled module bytes')
    receipt=dict(site=site,location=loc,script=script,context=context,frame=document['id'],loader=document['loaderId'],documentURL=document['url'],actualBytes=code['bytes'],actualSha=code['sha'],binding=result['result']['value'],breakpoint=bp)
    if site['phase']=='render':
     n['binds'].append(receipt);n['active'].pop(bp);s.send('Debugger.removeBreakpoint',{'breakpointId':bp})
    else:n['nativeHits'].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:s.send('Debugger.resume')
  s.on('Debugger.paused',pause)
  p.on('pageerror',lambda e:self.errors.append(dict(page=n['id'],error=str(e))))
  def console(e):
   if e.text.startswith('LONZA-QA-PAGEHIDE '):n['pagehide'].append(json.loads(e.text.removeprefix('LONZA-QA-PAGEHIDE ')))
   if e.text.startswith('LONZA-QA-LEASE '):n['leaseConsole'].append(json.loads(e.text.removeprefix('LONZA-QA-LEASE ')))
  p.on('console',console)
  if route==ROOT:self.arm_breakpoints(p)
  p.goto(self.origin+route,wait_until=wait,timeout=60000);return p
 def arm_breakpoints(self,p):
  s,n=self.info(p)
  for site in self.sites:
   if site['phase'] not in ('render','ray'):continue
   result=s.send('Debugger.setBreakpointByUrl',{'lineNumber':site['line'],'columnNumber':site['column'],'url':self.origin+site['file']});n['active'][result['breakpointId']]=site;n['breakpoints'].append(dict(site=site,result=result))
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def frame(self,p):return self.info(p)[0].send('Page.getFrameTree')['frameTree']['frame']
 def wait(self,p,e,timeout=30000):p.wait_for_function(e,timeout=timeout)
 def ready(self,p,writer=True,doc=True):
  e="()=>globalThis.__lonzaQA&&__lonzaQA.snapshot().refs.includes('desk')"+("&&__lonzaQA.snapshot().refs.includes('documentary')&&document.querySelector('#lonza09-canvas').dataset.ready==='true'" if doc else '')
  e+="&&document.querySelector('#lonza-record-authority').textContent==="+json.dumps('Exclusive writer'if writer else'Read only')
  self.wait(p,e);p.evaluate('()=>document.fonts.ready.then(()=>true)');require(not self.info(p)[1]['debugErrors'],'native scene binding error')
 def snap(self,p,name):
  v=lossless(p,'()=>__lonzaQA.snapshot()');f=self.frame(p);n=self.info(p)[1];cx=[c for c in n['liveContexts'].values()if c.get('auxData',{}).get('isDefault')and c['auxData'].get('frameId')==f['id']];require(len(cx)==1,'exact current native default source execution context');v.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=cx[0]['id'],locks=lossless(p,'async()=>navigator.locks?await navigator.locks.query():null'));self.snapshots.append(v);return v
 def flush(self,p):
  s,n=self.info(p);p.wait_for_timeout(1650 if self.downloads else 200);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId'] for x in n['documents']):return
  ids=[i for i,r in n['requests'].items() if r['loaderId']==f['loaderId'] and r['frameId']==f['id']];icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest'};ids=list(dict.fromkeys(ids+[i for i,r in n['requests'].items() if urllib.parse.urlsplit(r['url']).path in icons and i not in n['bodies']]))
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
  p.evaluate('()=>__lonzaQA.settle()');terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId']);n['documents'].append(dict(frame=f,ids=ids,terminal=terminal,evidence=lossless(p,'()=>__lonzaQA.evidence()')))
  for bp,site in list(n['active'].items()):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
 def reload(self,p,writer=True):
  self.flush(p);self.arm_breakpoints(p);p.reload(wait_until='load');self.ready(p,writer=writer)
 def click(self,p,s):q=p.locator(s);require(q.is_enabled(),'disabled '+s);q.click()
 def select(self,p,s,v):
  l=p.locator(s);options=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');require(v in options,'known exact select value');l.focus();l.press('Home')
  for _ in range(options.index(v)):l.press('ArrowDown')
  l.press('Tab');require(l.input_value()==v,'native keyboard selection '+s)
 def camera(self,p,kind):return lossless(p,'k=>__lonzaQA.camera(k)',kind)
 def geometry_for(self,p,kind):
  g=lossless(p,'k=>__lonzaQA.geometry(k)',kind);f=self.frame(p);g.update(id=len(self.geometry),page=self.info(p)[1]['id'],frame=f['id'],loader=f['loaderId']);self.geometry.append(g);return g
 def pose(self,p,kind,view):
  self.click(p,'[data-lonza09-view="'+view+'"]'if kind=='documentary'else '#lonza-record-'+view);p.locator('#'+(DOC if kind=='documentary'else DESK)).scroll_into_view_if_needed();p.wait_for_timeout(80)
 def native(self,p,kind,phase,x,y):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase=='down'else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def native_ray(self,p,name,kind,names,action,pointer='mouse',pose=True):
  if pose:self.pose(p,kind,'archive'if kind=='documentary'else'cards')
  a=self.snap(p,name+':before');cam=self.camera(p,kind);g=self.geometry_for(p,kind);hit=locate(cam,g,names)
  require(hit['x']>=0 and hit['y']>=0 and hit['x']<a['client'][0] and hit['y']<a['client'][1],'visible native ray')
  self.native(p,pointer,'down',hit['x'],hit['y']);self.native(p,pointer,'up',hit['x'],hit['y']);p.wait_for_timeout(80);z=self.snap(p,name+':after')
  self.rays.append(dict(name=name,kind=kind,pointer=pointer,action=action,before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  if kind=='desk':
   old=state(a['raw'])
   if action:
    old=transition(old,action);require(z['raw']==canonical(old) and z['writes']==a['writes']+1,'one exact named desk action '+name)
   else:require(z['raw']==a['raw'] and z['writes']==a['writes'],'passive desk no write')
  elif action=='next':require(drawing_view(z)!=drawing_view(a) and a['raw']==z['raw'] and a['writes']==z['writes'],'original documentary drawing-only action')
  else:require(drawing_view(z)==drawing_view(a) and a['raw']==z['raw'] and a['writes']==z['writes'],'passive documentary no state change')
  return hit
 def export(self,p,selector,name):
  a=self.snap(p,name+':before')
  with p.expect_download()as d:self.click(p,selector)
  v=d.value;raw=pathlib.Path(v.path()).read_bytes();dest=self.out/(name+'.bin');dest.write_bytes(raw);z=self.snap(p,name+':after')
  self.downloads.append(dict(name=name,page=a['page'],selector=selector,suggested=v.suggested_filename,url=v.url,file=dest.name,bytes=len(raw),sha256=SHA(raw),before=a['name'],after=z['name']))
  require(a['raw']==z['raw'] and a['writes']==z['writes'],'export is read-only');return raw
 def file(self,p,name,raw):
  dest=self.out/name;dest.write_bytes(raw);before=self.snap(p,name+':before')
  with p.expect_file_chooser()as d:self.click(p,'#lonza-record-file')
  fc=d.value;require(fc.element.evaluate("e=>e===document.getElementById('lonza-record-file')&&e.ownerDocument===document&&e.isConnected"),'exact native file chooser owner')
  fc.set_files(str(dest.resolve()));p.wait_for_timeout(120);after=self.snap(p,name+':after');self.files.append(dict(name=name,page=before['page'],file=dest.name,bytes=len(raw),sha256=SHA(raw),before=before['name'],after=after['name'],actualChooser=True,sourcePath=str(dest.resolve()),mtimeNs=dest.stat().st_mtime_ns));return after
 def theme(self,p,want):
  if p.locator('html').get_attribute('data-theme')!=want:self.click(p,'#themeToggle')
  self.wait(p,'()=>document.documentElement.dataset.theme==='+json.dumps(want));p.wait_for_timeout(100)
 def normal(self):
  p=self.page(self.context(),'normal',seed_enabled=True);self.ready(p);self.snap(p,'normal-start')
  self.click(p,'#lonza09-next');self.snap(p,'drawing-cropped');self.export(p,'#lonza09-export','drawing-cropped-export');self.click(p,'#lonza09-reset');self.snap(p,'drawing-full');self.export(p,'#lonza09-export','drawing-full-export')
  self.click(p,'#lonza09-label');self.snap(p,'documentary-label-hidden')
  self.native_ray(p,'doc-next','documentary',['detached_outline_panel',''],'next')
  self.pose(p,'documentary','orbit');self.native_ray(p,'doc-passive','documentary',['core_case_envelope','x_case_envelope','x_sealed_drawer_outline'],None,pose=False)
  for i in range(1,7):
   c='C0'+str(i);self.native_ray(p,'desk-condition-'+c,'desk',names_for(c),['condition',c])
  for id,action in [('Focus_left',['focus','left']),('Focus_right',['focus','right']),('Swap_pair',['swap']),('View_labels',['view','labels']),('View_provenance',['view','provenance'])]:
   self.native_ray(p,'desk-'+id,'desk',[id,'Control '+id],action)
  self.native_ray(p,'desk-passive','desk',['Fictional record tray slab','Inert tray support','Tray identity'],None)
  self.export(p,'#lonza-record-save','normal-state');self.export(p,'#lonza-record-report','normal-report')
  self.click(p,'#lonza09-label')
  for part in self.expected['parts']:
   if p.locator('#lonza09-part').input_value()==part['id']:
    other=next(x['id']for x in self.expected['parts']if x['id']!=part['id']);self.select(p,'#lonza09-part',other);self.snap(p,'label-prime-'+part['id'])
   before=self.snap(p,'label-'+part['id']+':before');require(before['documentary']['part']!=part['id'],'real changed native part selection')
   self.select(p,'#lonza09-part',part['id']);a=self.snap(p,'label-'+part['id']);require(a['documentary']['partInfo']==part['label']+' · '+part['note'],'exact documentary part label '+part['id']);self.actions.append(dict(kind='part',id=part['id'],before=before['name'],snapshot=a['name'],camera=self.camera(p,'documentary')))
  self.click(p,'#lonza09-label');self.snap(p,'label-hidden')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer',seed_enabled=True);self.ready(p);self.click(p,'#lonza09-label')
  for kind in ('mouse','pen','touch'):
   self.native_ray(p,'pointer-desk-'+kind,'desk',names_for('C02'),['condition','C02'],kind)
   self.native_ray(p,'pointer-doc-'+kind,'documentary',['detached_outline_panel',''],'next',kind)
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('C06'));a=self.snap(p,'drag-before')
  x,y=hit['x'],hit['y'];self.native(p,'mouse','down',x,y)
  for i in range(1,6):self.native(p,'mouse','move',x+9*i,y+4*i)
  self.native(p,'mouse','up',x+45,y+20);z=self.snap(p,'drag-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'native drag cannot append')
  self.actions.append(dict(kind='drag',before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('C06'));a=self.snap(p,'touch-cancel-before');self.native(p,'touch','down',hit['x'],hit['y']);self.native(p,'touch','cancel',hit['x'],hit['y']);z=self.snap(p,'touch-cancel-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'actual native touch cancellation');self.actions.append(dict(kind='touchCancel',before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  self.native_ray(p,'touch-recovery','desk',names_for('C06'),['condition','C06'],'touch')
 def authority(self):
  c=self.context();p=self.page(c,'writer',seed_enabled=True);self.ready(p);peer=self.page(c,'peer');self.ready(peer,writer=False)
  a=self.snap(peer,'peer-denied-before');self.click(peer,'#lonza-record-claim');self.wait(peer,"()=>document.getElementById('lonza-record-status').textContent.includes('No exclusive lock')");z=self.snap(peer,'peer-denied-after');require(a['raw']==z['raw'] and a['writes']==z['writes'],'peer denied')
  self.native_ray(p,'writer-condition','desk',names_for('C03'),['condition','C03']);self.wait(peer,"()=>document.getElementById('lonza-record-condition').value==='C03'")
  a=self.snap(p,'aba-before');raw=a['raw'];other=state(raw);other['left']='C02';other['revision']+=1;peer.evaluate('([a,b])=>{__lonzaQA.driverRaw(a);__lonzaQA.driverRaw(b)}',[canonical(other),raw])
  self.wait(p,"()=>document.getElementById('lonza-record-status').textContent.includes('retired authority')");z=self.snap(p,'aba-after');require(z['raw']==raw and z['writes']==a['writes'] and z['ledger']['claim'] is True and z['ledger']['authority']=='Read only','native ABA retirement')
  self.wait(peer,"()=>!document.getElementById('lonza-record-claim').disabled");self.click(peer,'#lonza-record-claim');self.ready(peer);self.native_ray(peer,'exclusive-successor','desk',names_for('C05'),['condition','C05'])
  self.actions.append(dict(kind='authority',before=a['name'],after=z['name'],peer=self.snap(peer,'successor-final')['name']))
 def consent(self):
  p=self.page(self.context(),'consent',seed_enabled=True);self.ready(p);a=self.snap(p,'consent-start');s=state(a['raw']);s.update(revision=11,left='C02',right='C06',focus='right',view='provenance');raw=canonical(s).encode()
  self.file(p,'valid-cancel.json',raw);self.wait(p,"()=>document.getElementById('lonza-record-consent').open");self.click(p,'#lonza-record-reject');z=self.snap(p,'dialog-rejected');require(z['raw']==a['raw'] and z['writes']==a['writes'],'dialog reject preserves exact state')
  cd,_=self.info(p);before=self.snap(p,'chooser-cancel-before');on=cd.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#lonza-record-file');self.wait(p,"()=>__lonzaQA.evidence().events.some(x=>x.type==='cancel'&&x.id==='lonza-record-file'&&x.trusted&&x.ordinal>"+str(before['ordinal'])+")");off=cd.send('Page.setInterceptFileChooserDialog',{'enabled':False});after=self.snap(p,'chooser-cancel-after')
  self.actions.append(dict(kind='chooserCancel',before=before['name'],after=after['name'],enable=on,disable=off));require(before['raw']==after['raw'] and before['writes']==after['writes'],'native chooser cancel no write')
  for name,b in [('bad-utf8.json',bytes([255])),('bad-bom.json',b'\xef\xbb\xbf'+raw),('bad-report.json',b'{"schema":"bts.lonza.fictional-opaque-report.v1"}')]:
   z=self.file(p,name,b);require(not z['ledger']['modal'] and z['raw']==a['raw'] and z['writes']==a['writes'],'invalid file no modal/write')
  self.file(p,'valid-import.json',raw);self.wait(p,"()=>document.getElementById('lonza-record-consent').open");before=self.snap(p,'valid-modal');self.click(p,'#lonza-record-accept');after=self.snap(p,'valid-accepted');s['revision']=state(a['raw'])['revision']+1;require(after['raw']==canonical(s) and after['writes']==a['writes']+1,'one exact imported revision')
  self.actions.append(dict(kind='consent',before=before['name'],after=after['name'],input='valid-import.json'));self.export(p,'#lonza-record-save','import-state');self.export(p,'#lonza-record-report','import-report');self.reload(p);require(self.snap(p,'import-reload')['raw']==after['raw'],'exact reload import')
 def integrity(self):
  corrupt='wrong\x00\ud800\n';c=self.context();p=self.page(c,'bad-storage',seed=corrupt,seed_enabled=True);self.ready(p,writer=False);a=self.snap(p,'corrupt-start')
  require(a['raw']==corrupt and a['ledger']['save'] is True and a['ledger']['report'] is True and a['ledger']['controls'] is True and a['writes']==0,'exact corrupt raw remains held')
  peer=self.page(c,'integrity-peer','/qa-peer.html');valid=canonical(dict(state(None),revision=2,left='C02'));peer.evaluate('r=>__lonzaQA.driverRaw(r)',valid)
  self.wait(p,"()=>!document.getElementById('lonza-record-claim').disabled");self.click(p,'#lonza-record-claim');self.ready(p);z=self.snap(p,'integrity-recovered');require(z['raw']==valid and z['writes']==0,'actual corrected peer data without invented write');self.export(p,'#lonza-record-save','recovered-state')
 def gl(self):
  self.server.delay=True;p=self.page(self.context(),'gl',seed_enabled=True,wait='domcontentloaded');self.wait(p,"()=>__lonzaQA.snapshot().graphics['lonza09-canvas'].lost===false");require(self.server.pending.wait(8),'actual native GLB request still delayed')
  a=self.snap(p,'delayed-before-loss');require(a['documentary']['ready'] is None,'asset not loaded')
  self.gl_cycle(p,DOC,'delayed-documentary',restore_wait=False);self.server.release.set();self.server.delay=False;self.ready(p);a=self.snap(p,'delayed-ready');require(a['documentary']['ready']=='true','actual delayed asset recovered')
  self.gl_cycle(p,DESK,'ledger-live');self.gl_cycle(p,DOC,'documentary-live')
  self.native_ray(p,'gl-restart-desk','desk',names_for('C03'),['condition','C03']);self.click(p,'#lonza09-label');self.native_ray(p,'gl-restart-drawing','documentary',['detached_outline_panel',''],'next')
  a=self.snap(p,'gl-restart-before-reload');self.reload(p);z=self.snap(p,'gl-restart-reloaded');require(a['raw']==z['raw']and z['writes']==0 and a['loader']!=z['loader']and z['ledger']['authority']=='Exclusive writer','actual post-restore write persists through fresh source restart')
  self.actions.append(dict(kind='glRestart',before=a['name'],after=z['name']))
 def gl_cycle(self,p,id,name,restore_wait=True):
  a=self.snap(p,name+':before-loss');p.evaluate('id=>__lonzaQA.gl(id,"lose")',id);p.wait_for_function('([id,ord])=>__lonzaQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextlost"&&x.stage==="post-task"&&x.trusted&&x.defaultPrevented&&x.ordinal>ord)',arg=[id,a['ordinal']])
  h=self.snap(p,name+':held');require(h['graphics'][id]['lost'] is True,'genuine native context lost')
  if id==DESK:require(h['ledger']['authority']=='Read only' and h['ledger']['controls'] is True,'ledger authority held')
  else:require(h['documentary']['ready'] is None,'documentary no ready while lost')
  if id==DESK:
   l=p.locator('#lonza-record-reset');l.scroll_into_view_if_needed();bb=l.bounding_box();require(bb and not l.is_enabled(),'actual held ledger reset disabled');p.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
  else:
   self.click(p,'#lonza09-next')
  held_action=self.snap(p,name+':held-action');require(held_action['graphics'][id]['draws']==h['graphics'][id]['draws']and held_action['raw']==h['raw']and held_action['writes']==h['writes'],'native held attempted action cannot draw/write')
  p.evaluate('id=>__lonzaQA.gl(id,"restore")',id);p.wait_for_function('([id,ord])=>__lonzaQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextrestored"&&x.stage==="post-task"&&x.trusted&&x.ordinal>ord)',arg=[id,h['ordinal']]);p.wait_for_timeout(160)
  if restore_wait:self.ready(p)
  z=self.snap(p,name+':after-restore');require(a['raw']==z['raw'] and a['writes']==z['writes'] and z['graphics'][id]['lost'] is False,'exact held raw/write and genuine restored context')
  self.actions.append(dict(kind='gl',canvas=id,name=name,before=a['name'],held=h['name'],heldAction=held_action['name'],after=z['name'],pendingAsset=not restore_wait))
 def lifecycle(self):
  c=self.context();p=self.page(c,'lifecycle',seed_enabled=True);self.ready(p);self.native_ray(p,'lifecycle-write','desk',names_for('C01'),['condition','C01']);peer=self.page(c,'lifecycle-peer');self.ready(peer,writer=False)
  p.evaluate('()=>__lonzaQA.latePagehide()');a=self.snap(p,'life-armed');self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.wait(peer,"()=>!document.getElementById('lonza-record-claim').disabled");self.snap(peer,'life-peer-empty');self.click(peer,'#lonza-record-claim');self.ready(peer)
  self.native_ray(peer,'lifecycle-successor','desk',names_for('C04'),['condition','C04']);self.flush(p);self.arm_breakpoints(p);p.goto(self.origin+ROOT,wait_until='load');self.ready(p,writer=False)
  self.actions.append(dict(kind='lifecycle',before=a['name'],after=self.snap(p,'life-returned')['name'],peer=self.snap(peer,'life-peer')['name']))
 def viewport(self):
  p=self.page(self.context(),'viewport',seed_enabled=True);self.ready(p);failures=[]
  for id in (DOC,DESK):
   self.pose(p,'documentary'if id==DOC else'desk','orbit'if id==DOC else'overview')
   for name,css,want in [('collapsed',{'display':'none'},'dark'),('positive',{'display':'block','width':'242.4px','height':'300px'},'light'),('fractional',{'width':'242.8px','height':'300px'},'dark'),('subpixel',{'width':'.25px','height':'.25px'},'light'),('recovered',{'width':'270px','height':'300px'},'dark')]:
    tag='viewport-'+id+'-'+name;a=self.snap(p,tag+':before');p.evaluate('o=>__lonzaQA.armLayout(o)',dict(canvas=id,target='themeToggle',event='click',css=css));self.theme(p,want);z=self.snap(p,tag+':after')
    self.actions.append(dict(kind='viewport',canvas=id,name=name,before=a['name'],after=z['name']))
    if name in ('collapsed','subpixel'):
     if not(z['graphics'][id]['draws']==a['graphics'][id]['draws'] and (id!=DOC or z['documentary']['ready'] is None)):failures.append('actual invalid viewport native draw '+id+' '+name)
    else:
     expect=[270,300]if name=='recovered'else[242,300]
     if not(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws'] and (id!=DOC or z['documentary']['ready']=='true')):failures.append('actual positive/fractional backing '+id+' '+name)
   p.evaluate('id=>__lonzaQA.clearLayout(id)',id);self.theme(p,'light');self.snap(p,'viewport-return-'+id)
  require(not failures,'; '.join(failures))
 def focus(self):
  c=self.context(touch=True);p=self.page(c,'focus-source',seed_enabled=True);self.ready(p);peer=self.page(c,'focus-peer','/qa-peer.html');bc=self.b.new_browser_cdp_session()
  driver=pathlib.Path(os.environ['LONZA_FOCUS_DRIVER_ROOT']).resolve()
  import playwright
  require(pathlib.Path(playwright.__file__).resolve().is_relative_to(driver),'exact focus-only driver root')
  script=driver/'playwright/driver/package/lib/server/chromium/crPage.js';require((len(script.read_bytes()),SHA(script.read_bytes()))==(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'exact patched driver bytes')
  argv=bc.send('Browser.getBrowserCommandLine')['arguments'];require(not set(argv)&set(FOCUS_IGNORED),'actual Chrome native focus suppressors absent')
  targets={}
  for label,page in [('source',p),('peer',peer)]:
   s,_=self.info(page);info=s.send('Target.getTargetInfo')['targetInfo'];disabled=s.send('Emulation.setFocusEmulationEnabled',{'enabled':False});targets[label]=dict(targetId=info['targetId'],url=info['url'],window=bc.send('Browser.getWindowForTarget',{'targetId':info['targetId']})['windowId'],disabled=disabled)
  xdo=lambda *a:subprocess.check_output(['xdotool',*a],text=True).strip()
  def cursor():
   v=dict(x.split('=',1)for x in xdo('getmouselocation','--shell').splitlines()if '='in x);return [int(v['X']),int(v['Y'])]
  def activate(label,stage):
   page=p if label=='source'else peer;uid=targets[label]['targetId'];result=bc.send('Target.activateTarget',{'targetId':uid});page.wait_for_timeout(170)
   title=page.title();windows=xdo('search','--onlyvisible','--name',re.escape(title)).splitlines();require(len(windows)==1 and windows[0].isdigit(),'unique exact native Chrome X11 title '+title)
   win=windows[0];xdo('windowfocus','--sync',win);page.wait_for_timeout(120);actual=xdo('getwindowfocus');native_title=xdo('getwindowname',win)
   require(actual==win and native_title.startswith(title),'native X11 focus/tab title')
   self.focus_controls.append(dict(stage=stage,target=label,targetId=uid,result=result,window=win,focused=actual,nativeTitle=native_title,cursor=cursor(),source=lossless(p,'()=>({focused:document.hasFocus(),hidden:document.hidden,visibility:document.visibilityState})'),peer=lossless(peer,'()=>({focused:document.hasFocus(),hidden:document.hidden,visibility:document.visibilityState})')))
  def align(point):
   # Real X11 cursor must coincide with the CDP native gesture coordinate
   # before arming, so tab activation cannot feed an unrelated OS move to
   # OrbitControls. Calibrate using a genuine observed owning pointermove.
   X,Y=map(round,point);dims=lossless(p,'()=>({screenX,screenY,outerWidth,outerHeight,innerWidth,innerHeight})');edge=round((dims['outerWidth']-dims['innerWidth'])/2);sx=round(dims['screenX']+edge+X);sy=round(dims['screenY']+dims['outerHeight']-dims['innerHeight']-edge+Y)
   start=lossless(p,'()=>__lonzaQA.snapshot().ordinal');attempts=[]
   for i in range(5):
    if cursor()==[sx,sy]:xdo('mousemove','--sync',str(sx+3),str(sy+3));p.wait_for_timeout(50)
    xdo('mousemove','--sync',str(sx),str(sy));p.wait_for_timeout(120)
    row=lossless(p,'ord=>__lonzaQA.evidence().events.filter(x=>x.ordinal>ord&&x.type==="pointermove"&&x.stage==="early"&&x.trusted).at(-1)??null',start);actual=cursor();attempts.append(dict(screen=[sx,sy],actual=actual,event=row))
    if row and row['id']==DESK and row['canvasCurrent'] and row['pointOwnsCanvas'] and row['buttons']==0 and row['pointerType']=='mouse'and abs(row['x']-X)<=1 and abs(row['y']-Y)<=1 and abs(row['screenX']-actual[0])<=1 and abs(row['screenY']-actual[1])<=1:
     return dict(point=point,rounded=[X,Y],actual=actual,start=start,event=row,attempts=attempts,dims=dims)
    if row:sx+=round(X-row['x']);sy+=round(Y-row['y']);start=row['ordinal']
   raise AssertionError('actual X11 cursor could not align to exact source canvas')
  for kind in ('mouse','pen','touch'):
   activate('source',kind+'-armed');self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('C03'));alignment=align([hit['x'],hit['y']])if kind!='touch'else None
   require(self.camera(p,'desk')['matrix']==cam['matrix'],'actual cursor alignment cannot move source camera before arm');a=self.snap(p,'focus-'+kind+'-before')
   self.native(p,kind,'down',hit['x'],hit['y']);activate('peer',kind+'-departed');mid=self.snap(p,'focus-'+kind+'-departed')
   require(not mid['focused'] or mid['hidden'],'genuine source focus departure')
   activate('source',kind+'-returned');self.native(p,kind,'up',hit['x'],hit['y']);z=self.snap(p,'focus-'+kind+'-after')
   require(a['raw']==z['raw'] and a['writes']==z['writes'],'native focus gesture cannot append');require(self.camera(p,'desk')['matrix']==cam['matrix'] and self.camera(p,'desk')['projection']==cam['projection'],'actual isolated focus gesture cannot move camera')
   self.actions.append(dict(kind='focus',pointer=kind,before=a['name'],departed=mid['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit'],afterCamera=self.camera(p,'desk'),targets=targets,alignment=alignment))
   self.native_ray(p,'focus-recovery-'+kind,'desk',names_for('C03'),['condition','C03'],kind)
 def scroll_receipt(self,p):
  return lossless(p,"()=>({root:[scrollX,scrollY],locals:[...document.querySelectorAll('.lr-scroll,.tablewrap')].map(e=>[e.scrollLeft,e.scrollTop])})")
 def restore_scroll(self,p,v):
  p.evaluate("v=>{document.querySelectorAll('.lr-scroll,.tablewrap').forEach((e,i)=>e.scrollTo({left:v.locals[i][0],top:v.locals[i][1],behavior:'instant'}));window.scrollTo({left:v.root[0],top:v.root[1],behavior:'instant'})}",v)
  require(self.scroll_receipt(p)==v,'exact original page and local table scroll restored')
 def image(self,p,selector,name,kind='element'):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact screenshot locator')
  l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})")
  if kind=='photo':p.wait_for_function('s=>document.querySelector(s).complete&&document.querySelector(s).naturalWidth>0',arg=selector)
  p.wait_for_timeout(120)
  nativeBefore=self.snap(p,name+':image-before');rect=l.bounding_box();vp=p.viewport_size
  owner=l.evaluate("e=>({tag:e.tagName,id:e.id,connected:e.isConnected,documentOwner:e.ownerDocument===document,ancestors:(()=>{const q=[];for(let a=e;a;a=a.parentElement){const b=a.getBoundingClientRect(),s=getComputedStyle(a);q.push({tag:a.tagName,id:a.id,rect:[b.x,b.y,b.width,b.height],overflowX:s.overflowX,overflowY:s.overflowY})}return q})()})")
  attempt=dict(name=name,selector=selector,kind=kind,page=nativeBefore['page'],snapshot=nativeBefore['name'],rect=rect,viewport=vp,client=nativeBefore['client'],scroll=self.scroll_receipt(p),originalScroll=old,owner=owner);self.image_attempts.append(attempt)
  require(rect is not None and owner['connected'] and owner['documentOwner'],'visible current native screenshot owner '+name)
  x,y,w,h=map(rect.get,['x','y','width','height']);cw,ch=nativeBefore['client'];require(x>=0 and y>=0 and w>0 and h>0 and x+w<=cw and y+h<=ch and x+w<=vp['width'] and y+h<=vp['height'],'native element screenshot wholly inside actual client and viewport '+name)
  geometry=None;textureBefore=None;cameraBefore=None
  if kind=='webgl':
   gkind='documentary'if selector=='#'+DOC else'desk';cameraBefore=self.camera(p,gkind);geometry=self.geometry_for(p,gkind)
   if gkind=='documentary':textureBefore=lossless(p,'()=>__lonzaQA.textureNative()')
  clip=[max(0,math.floor(x)),max(0,math.floor(y)),min(vp['width'],math.ceil(x+w)),min(vp['height'],math.ceil(y+h))];screen=p.screenshot(animations='disabled');full=self.out/(name+'-viewport.png');full.write_bytes(screen)
  crop=Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip));buf=io.BytesIO();crop.save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(name+'.png');dest.write_bytes(raw)
  detail=l.evaluate("e=>({tag:e.tagName,id:e.id,connected:e.isConnected,ownerDocument:e.ownerDocument===document,parentTag:e.parentElement?.tagName,parentId:e.parentElement?.id,classes:[...e.classList],text:e.textContent,rect:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height},theme:document.documentElement.dataset.theme,style:{font:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor},fontReady:document.fonts.check(getComputedStyle(e).fontSize+' '+getComputedStyle(e).fontFamily),viewer:globalThis.BTSViewer?.color?.(),range:[...(()=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects()})()].map(x=>[x.x,x.y,x.width,x.height])})")
  require(detail['rect']==rect,'exact screenshot owner rect remains unchanged '+name)
  if kind=='webgl':
   detail['cameraBefore']=cameraBefore;detail['geometryBefore']=geometry['id'];detail['camera']=self.camera(p,gkind);detail['geometry']=self.geometry_for(p,gkind)['id']
   if textureBefore is not None:
    after=lossless(p,'()=>__lonzaQA.textureNative()');textureBytes=base64.b64decode(textureBefore.pop('png').split(',',1)[1],validate=True);later=base64.b64decode(after.pop('png').split(',',1)[1],validate=True);diagram=base64.b64decode(textureBefore.pop('diagramPng').split(',',1)[1],validate=True);diagramAfter=base64.b64decode(after.pop('diagramPng').split(',',1)[1],validate=True);require(textureBytes==later and diagram==diagramAfter,'actual source display and native 2D drawing texture backing stable through screenshot')
    file=self.out/(name+'-texture.png');file.write_bytes(textureBytes);df=self.out/(name+'-texture-diagram.png');df.write_bytes(diagram);detail['texture']={'before':textureBefore,'after':after,'file':file.name,'bytes':len(textureBytes),'sha256':SHA(textureBytes),'diagramFile':df.name,'diagramBytes':len(diagram),'diagramSha256':SHA(diagram)}
  if kind=='file':detail['input']=l.locator('input').evaluate('e=>({id:e.id,tag:e.tagName,type:e.type,rect:[e.getBoundingClientRect().x,e.getBoundingClientRect().y,e.getBoundingClientRect().width,e.getBoundingClientRect().height]})')
  if kind=='photo':detail['photo']=l.evaluate("e=>({src:e.currentSrc,complete:e.complete,width:e.naturalWidth,height:e.naturalHeight,owner:e.isConnected&&e.ownerDocument===document&&e.closest('#lonza09-sources')===document.getElementById('lonza09-sources'),fit:getComputedStyle(e).objectFit,position:getComputedStyle(e).objectPosition,padding:getComputedStyle(e).padding,border:getComputedStyle(e).borderWidth})")
  if kind=='role':
   if selector=='#lonza09-result':
    s,n=self.info(p);require(n['cssPreenable']is not None,'exact already-enabled native CSS target');rt=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':rt,'selector':selector})['nodeId'];require(node>0,'exact native source role CDP node')
    detail['platformFonts']=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'];rr=subprocess.check_output(['fc-match','-f','%{file}\\n%{family}\\n%{postscriptname}\\n','system-ui:style=Regular'],text=True,stderr=subprocess.DEVNULL).splitlines();require(len(rr)==3 and all(rr),'exact actual system-ui fontconfig resolution');fp=pathlib.Path(rr[0]).resolve();require(fp.is_file()and any(fp.is_relative_to(pathlib.Path(x))for x in ('/usr/share/fonts','/usr/local/share/fonts')),'actual native system font path');rawfont=fp.read_bytes();fontname='native-system-ui-'+SHA(rawfont)+'.ttf';fontfile=self.out/fontname;require(not fontfile.exists()or fontfile.read_bytes()==rawfont,'same exact native runner system-ui font bytes');fontfile.write_bytes(rawfont);detail['systemFont']={'path':str(fp),'family':rr[1],'postscript':rr[2],'bytes':len(rawfont),'sha256':SHA(rawfont)};detail['systemFontFile']={'file':fontname,'bytes':len(rawfont),'sha256':SHA(rawfont)}
   detail.update(l.evaluate("e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),members=[],nodes=[];let n;const rect=x=>[x.x,x.y,x.width,x.height];while(n=w.nextNode()){const node=nodes.length,own=n.parentElement,s=getComputedStyle(own),path=[];for(let q=own;q!==e;q=q.parentElement)path.unshift([...q.parentElement.children].indexOf(q));const b=own.getBoundingClientRect();nodes.push({node,text:n.data,path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b),lines:[...(()=>{const a=document.createRange();a.selectNodeContents(n);return a.getClientRects()})()].map(rect)});for(let i=0;i<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(i)),j=i+c.length;if(!/\\s/u.test(c)){const r=document.createRange();r.setStart(n,i);r.setEnd(n,j);const a=r.getBoundingClientRect();members.push({char:c,offset:i,end:j,node,rect:rect(a),font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,color:s.color,transform:s.textTransform,opacity:s.opacity,owner:{path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b)}})}i=j}}return{members,nodes,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),rootTag:e.tagName}}"))
  if kind=='chart':
   rawBacking=base64.b64decode(l.evaluate("e=>e.toDataURL('image/png').split(',')[1]"));back=self.out/(name+'-backing.png');back.write_bytes(rawBacking);detail['raster']=lossless(p,'()=>__lonzaQA.drawingNative()');detail['backing']={'file':back.name,'bytes':len(rawBacking),'sha256':SHA(rawBacking),'dimensions':l.evaluate('e=>[e.width,e.height]')}
  nativeAfter=self.snap(p,name+':image-after')
  self.restore_scroll(p,old);self.images.append(dict(name=name,selector=selector,kind=kind,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,detail=detail,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old,restoredScroll=self.scroll_receipt(p)));return detail
 def table_tiles(self,p,name,selector):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact table scroll owner')
  dims=l.evaluate('e=>({client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rows:e.querySelectorAll("tr").length})')
  maximum=max(0,dims['scroll'][0]-dims['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,dims['client'][0]-16)),maximum]))
  rows=list(range(dims['rows']));require(rows[0]==0,'actual table rows')
  for j,row in enumerate(rows):
   l.locator('tr').nth(row).scroll_into_view_if_needed()
   for k,x in enumerate(offsets):
    l.evaluate('(e,x)=>e.scrollTo({left:x,top:0,behavior:"instant"})',x);p.wait_for_timeout(40)
    b=l.bounding_box();vp=p.viewport_size;clip=[max(0,math.floor(b['x'])),max(0,math.floor(b['y'])),min(vp['width'],math.ceil(b['x']+b['width'])),min(vp['height'],math.ceil(b['y']+b['height']))];require(clip[2]>clip[0] and clip[3]>clip[1],'table tile visible')
    nativeBefore=self.snap(p,name+'-'+str(j)+'-'+str(k)+':image-before');screen=p.screenshot(animations='disabled');n=name+'-'+str(j)+'-'+str(k);full=self.out/(n+'-viewport.png');full.write_bytes(screen);buf=io.BytesIO();Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip)).save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(n+'.png');dest.write_bytes(raw)
    receipt=l.evaluate("(e,row)=>{const r=x=>[x.x,x.y,x.width,x.height],tr=e.querySelectorAll('tr')[row];return {left:e.scrollLeft,top:e.scrollTop,rect:r(e.getBoundingClientRect()),ownerTag:e.tagName,ownerClass:e.className,ownerConnected:e.isConnected,ownerTable:e.querySelector('tbody')?.id,documentOwner:e.ownerDocument===document,rowRect:r(tr.getBoundingClientRect()),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),row:row,tag:tr.tagName,connected:tr.isConnected,within:e.contains(tr),cells:[...tr.cells].map((c,cell)=>{const q=getComputedStyle(c),m=[],w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n,ordinal=0;while(n=w.nextNode()){for(let i=0;i<n.data.length;){const ch=String.fromCodePoint(n.data.codePointAt(i)),j=i+ch.length;if(!/\\s/u.test(ch)){const a=document.createRange();a.setStart(n,i);a.setEnd(n,j);m.push({char:ch,node:ordinal,offset:i,end:j,rect:r(a.getBoundingClientRect()),owner:{tag:c.tagName,connected:c.isConnected,within:tr.contains(c)}})}i=j}ordinal++}return{cell,text:c.textContent,rect:r(c.getBoundingClientRect()),font:q.fontFamily,size:q.fontSize,weight:q.fontWeight,color:q.color,tag:c.tagName,lines:[...(()=>{const a=document.createRange();a.selectNodeContents(c);return a.getClientRects()})()].map(r),members:m}})}}",row)
    nativeAfter=self.snap(p,n+':image-after')
    self.images.append(dict(name=n,selector=selector,kind='table',row=row,offset=x,actual=receipt,dimensions=dims,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old))
  self.restore_scroll(p,old)
  for r in self.images:
   if r['name'].startswith(name+'-') and r['kind']=='table':r['restoredScroll']=self.scroll_receipt(p)
 def census(self,p,name):
  value=lossless(p,"()=>{const rr=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]},nodes=[...document.querySelectorAll('html,html *')],map=new Map(nodes.map((e,i)=>[e,i]));return {client:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyClient:document.body.clientWidth,bodyScroll:document.body.scrollWidth,scrollX,inner:innerWidth,theme:document.documentElement.dataset.theme,rows:nodes.map((e,i)=>{const s=getComputedStyle(e);return {i,parent:map.get(e.parentElement)??null,id:e.id,tag:e.tagName,headingOrHeader:['H2','TH'].includes(e.tagName)?e.textContent.trim():null,inputType:e instanceof HTMLInputElement?e.type:null,cls:typeof e.className==='string'?e.className:'',display:s.display,visibility:s.visibility,overflowX:s.overflowX,connected:e.isConnected,rect:rr(e),client:e.clientWidth,scroll:e.scrollWidth}}),file:{input:rr(document.getElementById('lonza-record-file')),label:rr(document.getElementById('lonza-record-file').parentElement)}}}")
  snapshot=self.snap(p,name+':layout');value.update(name=name,page=self.info(p)[1]['id'],snapshot=snapshot['name']);self.layout.append(value);require(value['rootScroll']<=value['client'] and value['bodyScroll']<=value['bodyClient'] and value['scrollX']==0,'no actual root/body horizontal overflow')
  f=value['file'];a,b=f['input'],f['label'];require(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5,'native chooser contained by label')
 def visual(self,width=1440):
  p=self.page(self.context(width,844 if width<1000 else 1000),'visual',seed_enabled=True);self.ready(p)
  self.native_ray(p,'visual-right','desk',['Focus_right','Control Focus_right'],['focus','right'])
  self.native_ray(p,'visual-condition','desk',names_for('C04'),['condition','C04'])
  self.native_ray(p,'visual-source','desk',['View_provenance','Control View_provenance'],['view','provenance'])
  for theme in ('light','dark'):
   self.theme(p,theme);self.click(p,'#lonza09-reset');
   if theme=='dark':self.click(p,'#lonza09-next')
   self.census(p,theme+'-census');a=self.snap(p,theme+'-visual-state')
   for kind,id,views in [('documentary',DOC,['orbit','archive']),('desk',DESK,['overview','cards'])]:
    for view in views:
     self.pose(p,kind,view);name=theme+'-'+kind+'-'+view;detail=self.image(p,'#'+id,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
   self.click(p,'#lonza09-reset');self.image(p,'#lonza09-diagram',theme+'-drawing-full','chart');self.click(p,'#lonza09-next');self.image(p,'#lonza09-diagram',theme+'-drawing-cropped','chart')
   self.image(p,'.lr-io label:has(#lonza-record-file)',theme+'-file-control','file')
   for photo in ('front-quarter.webp','front-elevation.webp'):
    selector='#lonza09-sources img[src$="'+photo+'"]';self.image(p,selector,theme+'-photo-'+photo.replace('.webp',''),'photo')
   for selector in ('h1.pageTitle','#lonza09-status','#lonza09-model','#lonza09-result','#lonza09-part-info','#lonza-record-reading','#lonza-record-comparison','#lonza-record-provenance','#lonza-record-authority'):
    name=theme+'-role-'+selector.replace('#','').replace('.','-');detail=self.image(p,selector,name,'role');self.roles.append(dict(name=name,selector=selector,detail=detail))
   self.table_tiles(p,theme+'-table-0','.lr-scroll:has(#lonza-record-record-table)')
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
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('actions',self.actions),('rays',self.rays),('geometry',self.geometry),('images',self.images),('roles',self.roles),('files',self.files),('downloads',self.downloads),('layout',self.layout),('focus-controls',self.focus_controls),('image-attempts',self.image_attempts),('transport',[{k:v for k,v in n.items() if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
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
