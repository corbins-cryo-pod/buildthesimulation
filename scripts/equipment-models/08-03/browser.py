import argparse,base64,hashlib,http.server,inspect,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
from ray import locate,nearest
ROOT='/simulations/equipment/08-03/review/'
KEY='bts.equipment.08-03.loop-review.v1'
DOC='bond-doc-model';DESK='bond-loop-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Bondtec 5630i QA independent peer</title><p>Independent storage peer only.</p>\n'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
FOCUS_IGNORED=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
SHA=lambda b:hashlib.sha256(b).hexdigest()
def require(x,m):
 if not x:raise AssertionError(m)
def dump(p,x):pathlib.Path(p).write_text(json.dumps(x,ensure_ascii=True,indent=2)+'\n')
def lossless(p,e,arg=None):
 return json.loads(p.evaluate('async(arg)=>JSON.stringify(await ('+e+')(arg))',arg))
def state(raw):return json.loads(raw) if raw is not None else dict(schema='bts.bondtec.loop-review.v1',equipment='08-03',revision=0,rise=120,alignment='registered',selected='W2',seated=True,applied=True)
def canonical(s):return json.dumps(s,separators=(',',':'),ensure_ascii=True)
def transition(s,a):
 v=dict(s,revision=s['revision']+1);k=a[0];arg=a[1]if len(a)>1 else None
 if k=='wire':v['selected']=arg
 elif k=='rise':v['rise']=arg
 elif k=='alignment':v.update(alignment=arg,applied=False)
 elif k=='seat':v.update(seated=not v['seated'],applied=False)
 elif k=='align':require(v['seated'],'fictional coupon seated');v['applied']=True
 elif k=='reset':v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('unknown exact plan action')
 return v
def drawing_view(s):return s['documentary']['part']
def part_snapshot_name(kind,asset,part):
 require(kind in ('part','partPrime') and asset in ('direct','history') and type(part)is str and re.fullmatch(r'(?:0|[1-9][0-9]*)',part) is not None,'exact documentary source namespace')
 return asset+'-'+kind+'-'+part
def require_part_snapshot(s,asset,part):
 d=s['documentary']
 status='Original metric GLB loaded' if asset=='direct' else 'Installed Palace geometry loaded'
 require(asset in ('direct','history') and d['assetMode']==asset and d['part']==part and d['ready']=='true' and status in d['asset'] and ' · ' in d['partInfo'],'current native documentary asset/selection')
 return d
def part_name_selftest():
 names=[part_snapshot_name(k,a,v)+':'+p for a in ('direct','history') for k in ('part','partPrime') for v in ('67','77','94') for p in ('before','after')]
 require(len(names)==len(set(names))==24,'cross-asset reused numeric source IDs and part/prime phases remain unique')
 for kind,asset,part in [('part','both','67'),('prime','direct','67'),('part','history','067'),('part','history',67),('part','history','67:before')]:
  try:part_snapshot_name(kind,asset,part)
  except AssertionError:pass
  else:raise AssertionError('invalid exact documentary namespace admitted')
 d=dict(documentary=dict(assetMode='direct',part='67',ready='true',asset='3D asset loaded · Original metric GLB loaded',partInfo='Nominal original source · Inspection only.'))
 require_part_snapshot(d,'direct','67')
 for asset,part in [('history','67'),('direct','77')]:
  try:require_part_snapshot(d,asset,part)
  except AssertionError:pass
  else:raise AssertionError('foreign native documentary asset or selection admitted')
def names_for(c):return [c,'Control '+c] if c.startswith(('Wire_','Rise_','Align_'))or c in('Seat_coupon','Confirm_alignment')else['Wire_'+c,'Control Wire_'+c]
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path=='/qa-peer.html':
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  if path=='/equipment/08-03/bondtec-5630i.glb' and self.server.delay:
   self.server.pending.set();self.server.release.wait(40);require(self.server.release.is_set(),'actual delayed GLB release deadline')
  return super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.sites=json.load(open(a.sites));self.expected=json.load(open(a.expected))
  self.pages=[];self.contexts=[];self.actions=[];self.snapshots=[];self.rays=[];self.geometry=[];self.images=[];self.roles=[];self.files=[];self.downloads=[];self.errors=[];self.focus_controls=[];self.layout=[];self.preassert=[]
 def context(self,w=1440,h=1000,touch=False):
  c=self.b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,color_scheme='light',accept_downloads=True);self.contexts.append(c);return c
 def page(self,c,label,route=ROOT,seed=None,seed_enabled=False,wait='load'):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps(dict(key=KEY,seed=seed,seedEnabled=seed_enabled,seedId=label),ensure_ascii=True)+')')
  s=c.new_cdp_session(p);n=dict(id=len(self.pages),contextId=self.contexts.index(c),label=label,origin=self.origin,requests={},responses={},finished={},failures=[],redirects=[],bodies={},serverBodies={},scripts=[],breakpoints=[],binds=[],documents=[],pagehide=[],leaseConsole=[],debugErrors=[],active={},contexts=[],liveContexts={},scriptSources={},nativeHits=[]);self.pages.append((p,s,n))
  s.send('Page.enable')
  # CSS inspection is enabled only in a pristine blank document, before
  # recording any actual navigation/Network callbacks. No late inspector
  # replay/cache-only orphan is admitted into native transport.
  if self.a.case=='visual'or self.a.case.startswith('narrow_'):
   blank=s.send('Page.getFrameTree')['frameTree']['frame'];require(blank['url']=='about:blank','pristine native source font inspection frame')
   de=s.send('DOM.enable');ce=s.send('CSS.enable');n['fontDomain']={'blank':blank,'dom':de,'css':ce,'target':s.send('Target.getTargetInfo')['targetInfo']['targetId']}
  s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  def created(e):
   q=e['context'];n['contexts'].append(q);n['liveContexts'][q['id']]=q
  s.on('Runtime.executionContextCreated',created);s.on('Runtime.executionContextDestroyed',lambda e:n['liveContexts'].pop(e['executionContextId'],None));s.on('Runtime.executionContextsCleared',lambda e:n['liveContexts'].clear());s.send('Runtime.enable')
  def order():
   n['transportOrdinal']=n.get('transportOrdinal',0)+1;return n['transportOrdinal']
  def request(e):
   if 'redirectResponse' in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]={k:e.get(k) for k in ('loaderId','frameId','type','initiator','documentURL','timestamp')};n['requests'][e['requestId']].update(url=e['request']['url'],method=e['request']['method'],order=order())
  s.on('Network.requestWillBeSent',request)
  s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:{'url':e['response']['url'],'status':e['response']['status'],'loaderId':e.get('loaderId'),'frameId':e.get('frameId'),'type':e.get('type'),'timestamp':e.get('timestamp'),'order':order()}}))
  s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:{'bytes':e['encodedDataLength'],'time':e['timestamp'],'order':order()}}))
  s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  s.on('Debugger.scriptParsed',lambda e:n['scripts'].append({k:e.get(k) for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')}));s.send('Debugger.enable')
  def pause(e):
   try:
    matches=[x for x in e.get('hitBreakpoints',[]) if x in n['active']];require(len(matches)==1,'exact native compiled breakpoint identity')
    bp=matches[0];site=n['active'][bp];frame=e['callFrames'][0];loc=frame['location'];script=next(x for x in n['scripts']if x['scriptId']==loc['scriptId']);document=s.send('Page.getFrameTree')['frameTree']['frame'];context=n['liveContexts'][script['executionContextId']]
    require(script['url']==self.origin+site['file'] and script['isModule'] is True and context['auxData']['isDefault'] is True and context['auxData']['frameId']==document['id'] and context['origin']==self.origin,'actual source default context, owning document and built module')
    require(loc['lineNumber']==site['line'] and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'resolved native call site')
    if site['phase']=='render':expr='globalThis.__bondQA.bind('+json.dumps(site['kind'])+','+site['renderer']+','+site['scene']+','+site['camera']+')'
    else:expr='globalThis.__bondQA.nativeHit('+json.dumps(site['kind'])+','+site['ray']+','+site['model']+','+site['owners']+','+json.dumps(site['recursive'])+')'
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
   if e.text.startswith('BOND-QA-PAGEHIDE '):n['pagehide'].append(json.loads(e.text.removeprefix('BOND-QA-PAGEHIDE ')))
   if e.text.startswith('BOND-QA-LEASE '):n['leaseConsole'].append(json.loads(e.text.removeprefix('BOND-QA-LEASE ')))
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
  e="()=>globalThis.__bondQA&&(__bondQA.snapshot().refs.includes('desk')||__bondQA.snapshot().ledger.modelHidden===true)"+("&&__bondQA.snapshot().refs.includes('documentary')&&__bondQA.snapshot().documentary.ready==='true'" if doc else '')
  e+="&&document.querySelector('#bond-loop-authority').textContent==="+json.dumps('Exclusive writer'if writer else'Read only')
  self.wait(p,e);p.evaluate('()=>document.fonts.ready.then(()=>true)');require(not self.info(p)[1]['debugErrors'],'native scene binding error')
 def snap(self,p,name):
  v=lossless(p,'()=>__bondQA.snapshot()');f=self.frame(p);n=self.info(p)[1];cx=[c for c in n['liveContexts'].values()if c.get('auxData',{}).get('isDefault')and c['auxData'].get('frameId')==f['id']];require(len(cx)==1,'exact current native default source execution context');v.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=cx[0]['id'],locks=lossless(p,'async()=>navigator.locks?await navigator.locks.query():null'));self.snapshots.append(v);return v
 def flush(self,p):
  s,n=self.info(p);p.wait_for_timeout(1650 if self.downloads else 200);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId'] for x in n['documents']):return
  ids=[i for i,r in n['requests'].items() if r['loaderId']==f['loaderId'] and r['frameId']==f['id']];icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest'};ids=list(dict.fromkeys(ids+[i for i,r in n['requests'].items() if urllib.parse.urlsplit(r['url']).path in icons and i not in n['bodies']]))
  p.evaluate('()=>__bondQA.settle()')
  for i in ids:
   if i in n['bodies'] or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlsplit(r['url']);path=u.path+'index.html' if u.path.endswith('/')else u.path
   if r['url'].startswith('blob:'):
    expected=base64.b64decode(self.expected['source']['embedded']['base64']);path='source-embedded-png'
   elif path=='/qa-peer.html':expected=PEER
   else:
    dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
    if not dst.is_relative_to(pathlib.Path(self.a.dist).resolve()) or not dst.is_file():continue
    expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   try:
    v=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if v['base64Encoded']else'UTF8')
   except Exception as e:n['bodies'][i]=dict(path=path,error=str(e))
  p.evaluate('()=>__bondQA.settle()');terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId']);n['documents'].append(dict(frame=f,ids=ids,terminal=terminal,evidence=lossless(p,'()=>__bondQA.evidence()')))
  for bp,site in list(n['active'].items()):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
 def reload(self,p,writer=True):
  self.flush(p);self.arm_breakpoints(p);p.reload(wait_until='load');self.ready(p,writer=writer)
 def click(self,p,s):q=p.locator(s);require(q.is_enabled(),'disabled '+s);q.click()
 def select(self,p,s,v):
  l=p.locator(s);options=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');require(v in options,'known exact select value');l.focus();l.press('Home')
  for _ in range(options.index(v)):l.press('ArrowDown')
  l.press('Tab');require(l.input_value()==v,'native keyboard selection '+s)
 def camera(self,p,kind):return lossless(p,'k=>__bondQA.camera(k)',kind)
 def geometry_for(self,p,kind):
  g=lossless(p,'k=>__bondQA.geometry(k)',kind);f=self.frame(p);g.update(id=len(self.geometry),page=self.info(p)[1]['id'],frame=f['id'],loader=f['loaderId']);self.geometry.append(g);return g
 def pose(self,p,kind,view):
  self.click(p,'#bond-doc-views [data-view="'+view+'"]'if kind=='documentary'else '#bond-loop-'+view);self.center(p,p.locator('#'+(DOC if kind=='documentary'else DESK)),view+'-pose');p.wait_for_timeout(80)
 def native(self,p,kind,phase,x,y):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase=='down'else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def native_ray(self,p,name,kind,names,action,pointer='mouse',pose=True):
  if pose:self.pose(p,kind,'whole'if kind=='documentary'else'cards')
  a=self.snap(p,name+':before');cam=self.camera(p,kind);g=self.geometry_for(p,kind);hit=locate(cam,g,names)
  require(hit['x']>=0 and hit['y']>=0 and hit['x']<a['client'][0] and hit['y']<a['client'][1],'visible native ray')
  self.native(p,pointer,'down',hit['x'],hit['y']);self.native(p,pointer,'up',hit['x'],hit['y']);p.wait_for_timeout(80);z=self.snap(p,name+':after')
  self.rays.append(dict(name=name,kind=kind,pointer=pointer,action=action,before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  if kind=='desk':
   old=state(a['raw'])
   if action:
    old=transition(old,action);require(z['raw']==canonical(old) and z['writes']==a['writes']+1,'one exact named desk action '+name)
   else:require(z['raw']==a['raw'] and z['writes']==a['writes'],'passive desk no write')
  elif action:require(drawing_view(z)==action and z['raw']==a['raw'] and z['writes']==a['writes'],'exact documentary part selection without write')
  else:require(drawing_view(z)==drawing_view(a) and a['raw']==z['raw'] and a['writes']==z['writes'],'passive documentary/current drawing view')
  return hit
 def export(self,p,selector,name):
  a=self.snap(p,name+':before')
  with p.expect_download()as d:self.click(p,selector)
  v=d.value;raw=pathlib.Path(v.path()).read_bytes();dest=self.out/(name+'.bin');dest.write_bytes(raw);z=self.snap(p,name+':after')
  self.downloads.append(dict(name=name,page=a['page'],selector=selector,suggested=v.suggested_filename,url=v.url,file=dest.name,bytes=len(raw),sha256=SHA(raw),before=a['name'],after=z['name']))
  require(a['raw']==z['raw'] and a['writes']==z['writes'],'export is read-only');return raw
 def file(self,p,name,raw):
  dest=self.out/name;dest.write_bytes(raw);before=self.snap(p,name+':before')
  with p.expect_file_chooser()as d:self.click(p,'#bond-loop-file')
  fc=d.value;require(fc.element.evaluate("e=>e===document.getElementById('bond-loop-file')&&e.ownerDocument===document&&e.isConnected"),'exact native file chooser owner')
  fc.set_files(str(dest.resolve()));p.wait_for_timeout(120);after=self.snap(p,name+':after');self.files.append(dict(name=name,page=before['page'],file=dest.name,bytes=len(raw),sha256=SHA(raw),before=before['name'],after=after['name'],actualChooser=True,sourcePath=str(dest.resolve()),mtimeNs=dest.stat().st_mtime_ns));return after
 def theme(self,p,want):
  if p.locator('html').get_attribute('data-theme')!=want:self.click(p,'#themeToggle')
  self.wait(p,'()=>document.documentElement.dataset.theme==='+json.dumps(want));p.wait_for_timeout(100)
 def normal(self):
  p=self.page(self.context(),'normal',seed_enabled=True);self.ready(p);self.snap(p,'normal-start')
  self.pose(p,'documentary','head');self.native_ray(p,'doc-head','documentary',['head_cap'],'72',pose=False)
  self.pose(p,'documentary','console');self.native_ray(p,'doc-console','documentary',['RUN_DISPLAY'],'60',pose=False)
  self.pose(p,'documentary','rear');self.native_ray(p,'doc-passive','documentary',['IEC_power'],None,pose=False)
  for name,control,act in [('desk-wire','W1',['wire','W1']),('desk-rise','Rise_250',['rise',250]),('desk-transform','Align_shift-right',['alignment','shift-right']),('desk-align','Confirm_alignment',['align']),('desk-seat','Seat_coupon',['seat']),('desk-reseat','Seat_coupon',['seat']),('desk-realign','Confirm_alignment',['align'])]:self.native_ray(p,name,'desk',names_for(control),act)
  self.native_ray(p,'desk-passive','desk',['Board identity'],None)
  self.export(p,'#bond-loop-save','normal-state');self.export(p,'#bond-loop-report','normal-report')
  def form(name,selector,act,key=None):
   a=self.snap(p,name+':before');l=p.locator(selector)
   if key:l.focus();l.press(key);l.press('Tab')
   else:self.click(p,selector)
   z=self.snap(p,name+':after');require(z['raw']==canonical(transition(state(a['raw']),act))and z['writes']==a['writes']+1,'exact one native form write '+name)
   self.actions.append(dict(kind='loopForm',name=name,selector=selector,action=act,before=a['name'],after=z['name']))
  form('form-wire','#bond-loop-wire',['wire','W2'],'ArrowDown')
  form('form-rise','#bond-loop-rise',['rise',500],'ArrowDown')
  form('form-transform','#bond-loop-alignment',['alignment','quarter-turn'],'ArrowDown')
  form('form-align','#bond-loop-align',['align']);form('form-reset','#bond-loop-reset',['reset'])
  part_name_selftest()
  def visit_parts(asset,options):
   l=p.locator('#bond-doc-part');mode=p.locator('#bond-doc-asset-mode');actual=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');require(actual==options and len(set(actual))==len(actual) and mode.input_value()==asset,'exact native documentary asset and part roster')
   def visit(v,kind,key):
    observed=mode.input_value();previous=l.input_value();require(observed==asset and v in actual and previous in actual and previous!=v,'distinct native source part selection for current asset')
    name=part_snapshot_name(kind,observed,v);before=name+':before';after=name+':after';require(not any(q['name'] in (before,after) for q in self.snapshots),'unique source asset scoped snapshot names')
    a=self.snap(p,before);require_part_snapshot(a,observed,previous);l.focus();l.press(key);require(l.input_value()==v and mode.input_value()==observed,'single native key selects exact part within current source asset');l.press('Tab');z=self.snap(p,after);require_part_snapshot(z,observed,v)
    camera=self.camera(p,'documentary');require(camera['asset']==observed and camera['rendererCanvas']==DOC and camera['context']==z['graphics'][DOC]['context'],'current native camera and source asset owner')
    self.actions.append(dict(kind=kind,id=v,asset=observed,name=name,selector='#bond-doc-part',before=a['name'],after=z['name'],camera=camera))
   if l.input_value()==options[-1]:visit(options[0],'partPrime','Home')
   visit(options[-1],'partPrime','End')
   for v in options:visit(v,'part','Home'if v==options[0]else'ArrowDown')
  visit_parts('direct',['67','72','70','75','77','80','111','90','63','113','60','56','94'])
  self.select(p,'#bond-doc-asset-mode','history');self.wait(p,"()=>document.getElementById('bond-doc-asset').textContent.includes('Installed Palace geometry loaded')")
  self.pose(p,'documentary','head');self.native_ray(p,'history-head','documentary',['scarlet_bondhead_drum'],'84',pose=False)
  self.pose(p,'documentary','rear');self.native_ray(p,'history-passive','documentary',['rear_vent_0','rear_vent_1','rear_vent_2','rear_vent_3','rear_vent_4','rear_vent_5'],None,pose=False)
  visit_parts('history',['1','84','67','73','77','69','4','48','94','159','182','123'])
  self.select(p,'#bond-doc-asset-mode','direct');self.wait(p,"()=>document.getElementById('bond-doc-asset').textContent.includes('Original metric GLB loaded')");self.snap(p,'direct-restored')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer',seed_enabled=True);self.ready(p);self.click(p,'#bond-doc-label-toggle')
  for kind in ('mouse','pen','touch'):
   self.native_ray(p,'pointer-desk-'+kind,'desk',names_for('W1'),['wire','W1'],kind)
   self.pose(p,'documentary','head');self.native_ray(p,'pointer-doc-'+kind,'documentary',['head_cap'],'72',kind,pose=False)
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('Rise_250'));a=self.snap(p,'drag-before')
  x,y=hit['x'],hit['y'];self.native(p,'mouse','down',x,y)
  for i in range(1,6):self.native(p,'mouse','move',x+9*i,y+4*i)
  self.native(p,'mouse','up',x+45,y+20);z=self.snap(p,'drag-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'native drag cannot append')
  self.actions.append(dict(kind='drag',before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('Rise_250'));a=self.snap(p,'touch-cancel-before');self.native(p,'touch','down',hit['x'],hit['y']);self.native(p,'touch','cancel',hit['x'],hit['y']);z=self.snap(p,'touch-cancel-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'actual touch cancellation');self.actions.append(dict(kind='touchCancel',before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  self.native_ray(p,'touch-recovery','desk',names_for('Rise_250'),['rise',250],'touch')
  for kind in ('mouse','pen'):
   self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('W2'));a=self.snap(p,'unheld-'+kind+'-before');x,y=hit['x'],hit['y'];self.native(p,kind,'down',x,y);cd,_=self.info(p);cd.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x+35,y=y+10,buttons=0,pointerType=kind));z=self.snap(p,'unheld-'+kind+'-after');require(cam['matrix']==self.camera(p,'desk')['matrix']and a['raw']==z['raw']and a['writes']==z['writes'],'unheld native pointer camera cannot move or write');self.actions.append(dict(kind='unheld',pointer=kind,before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  for renderer,names,act in [('desk',names_for('W2'),['wire','W2']),('documentary',['head_cap'],'72')]:
   for kind in ('mouse','pen','touch'):
    self.pose(p,renderer,'cards'if renderer=='desk'else'head');cam=self.camera(p,renderer);g=self.geometry_for(p,renderer);hit=locate(cam,g,names);x,y=hit['x'],hit['y'];tag='overlay-'+renderer+'-'+kind;a=self.snap(p,tag+':before')
    self.native(p,kind,'down',x,y);overlay=lossless(p,'v=>__bondQA.overlay(...v)',[x,y,True]);self.native(p,kind,'up',x,y);z=self.snap(p,tag+':obscured-release');afterCam=self.camera(p,renderer)
    require(a['raw']==z['raw']and a['writes']==z['writes']and drawing_view(a)==drawing_view(z)and cam['matrix']==afterCam['matrix'],'captured overlay cannot write, select or move camera')
    removed=lossless(p,'v=>__bondQA.overlay(...v)',[x,y,False]);end=self.snap(p,tag+':removed');self.actions.append(dict(kind='overlay',renderer=renderer,pointer=kind,before=a['name'],after=z['name'],removed=end['name'],camera=cam,afterCamera=afterCam,geometry=g['id'],point=[x,y],hit=hit['hit'],overlay=overlay,removal=removed))
    self.native_ray(p,tag+'-recovery',renderer,names,act,kind,pose=False)
 def authority(self):
  c=self.context();p=self.page(c,'writer',seed_enabled=True);self.ready(p);peer=self.page(c,'peer');self.ready(peer,writer=False)
  a=self.snap(peer,'peer-denied-before');self.click(peer,'#bond-loop-claim');self.wait(peer,"()=>document.getElementById('bond-loop-status').textContent.includes('No exclusive lock')");z=self.snap(peer,'peer-denied-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'peer denied')
  self.native_ray(p,'writer-wire','desk',names_for('W1'),['wire','W1']);self.wait(peer,"()=>document.getElementById('bond-loop-wire').value==='W1'")
  a=self.snap(p,'aba-before');raw=a['raw'];other=state(raw);other.update(selected='W2',revision=other['revision']+1);peer.evaluate('([a,b])=>{__bondQA.driverRaw(a);__bondQA.driverRaw(b)}',[canonical(other),raw])
  self.wait(p,"()=>document.getElementById('bond-loop-status').textContent.includes('retired authority')");z=self.snap(p,'aba-after');require(z['raw']==raw and z['writes']==a['writes']and z['ledger']['claim']is True and z['ledger']['authority']=='Read only','native ABA retirement')
  self.wait(peer,"()=>!document.getElementById('bond-loop-claim').disabled");self.click(peer,'#bond-loop-claim');self.ready(peer);self.native_ray(peer,'exclusive-successor','desk',names_for('Rise_250'),['rise',250]);self.actions.append(dict(kind='authority',before=a['name'],after=z['name'],peer=self.snap(peer,'successor-final')['name']))
 def consent(self):
  p=self.page(self.context(),'consent',seed_enabled=True);self.ready(p);a=self.snap(p,'consent-start');s=state(a['raw']);s.update(revision=11,rise=250,alignment='quarter-turn',selected='W1',seated=True,applied=True);raw=canonical(s).encode()
  self.file(p,'valid-cancel.json',raw);self.wait(p,"()=>document.getElementById('bond-loop-consent').open");self.click(p,'#bond-loop-reject');z=self.snap(p,'dialog-rejected');require(z['raw']==a['raw']and z['writes']==a['writes'],'dialog reject exact')
  cd,_=self.info(p);before=self.snap(p,'chooser-cancel-before');on=cd.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#bond-loop-file');self.wait(p,"()=>__bondQA.evidence().events.some(x=>x.type==='cancel'&&x.id==='bond-loop-file'&&x.trusted&&x.ordinal>"+str(before['ordinal'])+")");off=cd.send('Page.setInterceptFileChooserDialog',{'enabled':False});after=self.snap(p,'chooser-cancel-after');self.actions.append(dict(kind='chooserCancel',before=before['name'],after=after['name'],enable=on,disable=off));require(before['raw']==after['raw']and before['writes']==after['writes'],'actual chooser cancel no write')
  for name,b in [('bad-utf8.json',bytes([255])),('bad-bom.json',bytes([239,187,191])+raw),('bad-report.json',b'{"schema":"bts.bondtec.loop-review-report.v1"}')]:
   z=self.file(p,name,b);require(not z['ledger']['modal']and z['raw']==a['raw']and z['writes']==a['writes'],'invalid file no modal/write')
  self.file(p,'valid-import.json',raw);self.wait(p,"()=>document.getElementById('bond-loop-consent').open");before=self.snap(p,'valid-modal');self.click(p,'#bond-loop-accept');after=self.snap(p,'valid-accepted');s['revision']=state(a['raw'])['revision']+1;require(after['raw']==canonical(s)and after['writes']==a['writes']+1,'exact imported revision')
  self.actions.append(dict(kind='consent',before=before['name'],after=after['name'],input='valid-import.json'));self.export(p,'#bond-loop-save','import-state');self.export(p,'#bond-loop-report','import-report');self.reload(p);require(self.snap(p,'import-reload')['raw']==after['raw'],'exact reload')
 def integrity(self):
  corrupt='wrong'+chr(0)+chr(0xd800)+chr(10);c=self.context();p=self.page(c,'bad-storage',seed=corrupt,seed_enabled=True);self.ready(p,writer=False);self.wait(p,"()=>document.getElementById('bond-loop-reading').textContent==='No verified loop plan.'");a=self.snap(p,'corrupt-start')
  require(a['raw']==corrupt and a['ledger']['save'] is True and a['ledger']['report'] is True and a['ledger']['controls'] is True and a['writes']==0 and a['ledger']['modelHidden']and a['ledger']['chartHidden']and a['ledger']['records']==[],'exact corrupt raw held; no invented state')
  peer=self.page(c,'integrity-peer','/qa-peer.html');valid=canonical(dict(state(None),revision=2,selected='W1'));peer.evaluate('r=>__bondQA.driverRaw(r)',valid)
  self.wait(p,"()=>!document.getElementById('bond-loop-claim').disabled");self.click(p,'#bond-loop-claim');self.ready(p);z=self.snap(p,'integrity-recovered');require(z['raw']==valid and z['writes']==0,'peer corrected, no invented write');self.export(p,'#bond-loop-save','recovered-state');peer.evaluate('r=>__bondQA.driverRaw(r)',corrupt);self.wait(p,"()=>document.getElementById('bond-loop-reading').textContent.startsWith('Last verified snapshot, not current')");end=self.snap(p,'integrity-retired');require(end['ledger']['authority']=='Read only'and end['ledger']['chartNote']=='Last verified geometry only; current stored plan unknown.'and end['writes']==z['writes'],'corrupt peer retirement')
 def gl(self):
  self.server.delay=True;p=self.page(self.context(),'gl',seed_enabled=True,wait='domcontentloaded');self.wait(p,"()=>__bondQA.snapshot().graphics['bond-doc-model'].lost===false");require(self.server.pending.wait(8),'actual native GLB request still delayed');self.ready(p,doc=False)
  a=self.snap(p,'delayed-before-loss');require(a['documentary']['ready'] is None,'asset not loaded')
  self.gl_cycle(p,DOC,'delayed-documentary',restore_wait=False);self.server.release.set();self.server.delay=False;self.ready(p);a=self.snap(p,'delayed-ready');require(a['documentary']['ready']=='true','actual delayed asset recovered')
  self.gl_cycle(p,DESK,'ledger-live');self.gl_cycle(p,DOC,'documentary-live')
 def gl_cycle(self,p,id,name,restore_wait=True):
  a=self.snap(p,name+':before-loss');p.evaluate('id=>__bondQA.gl(id,"lose")',id);p.wait_for_function('([id,ord])=>__bondQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextlost"&&x.stage==="post-task"&&x.trusted&&x.defaultPrevented&&x.ordinal>ord)',arg=[id,a['ordinal']])
  h=self.snap(p,name+':held');require(h['graphics'][id]['lost'] is True,'genuine native context lost')
  if id==DESK:require(h['ledger']['authority']=='Read only' and h['ledger']['controls'] is True,'ledger authority held')
  else:require(h['documentary']['ready'] is None,'documentary no ready while lost')
  if id==DESK:
   l=p.locator('#bond-loop-reset');l.scroll_into_view_if_needed();bb=l.bounding_box();require(bb and not l.is_enabled(),'actual held ledger reset disabled');p.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
  else:
   self.theme(p,'dark'if h['theme']=='light'else'light')
  held_action=self.snap(p,name+':held-action');require(held_action['graphics'][id]['draws']==h['graphics'][id]['draws']and held_action['raw']==h['raw']and held_action['writes']==h['writes'],'native held attempted action cannot draw/write')
  p.evaluate('id=>__bondQA.gl(id,"restore")',id);p.wait_for_function('([id,ord])=>__bondQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextrestored"&&x.stage==="post-task"&&x.trusted&&x.ordinal>ord)',arg=[id,h['ordinal']]);p.wait_for_timeout(160)
  if restore_wait:self.ready(p)
  z=self.snap(p,name+':after-restore');require(a['raw']==z['raw'] and a['writes']==z['writes'] and z['graphics'][id]['lost'] is False,'exact held raw/write and genuine restored context')
  self.actions.append(dict(kind='gl',canvas=id,name=name,before=a['name'],held=h['name'],heldAction=held_action['name'],after=z['name'],pendingAsset=not restore_wait))
 def lifecycle(self):
  c=self.context();p=self.page(c,'lifecycle',seed_enabled=True);self.ready(p);self.native_ray(p,'lifecycle-write','desk',names_for('W1'),['wire','W1']);peer=self.page(c,'lifecycle-peer');self.ready(peer,writer=False)
  p.evaluate('()=>__bondQA.latePagehide()');a=self.snap(p,'life-armed');self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.wait(peer,"()=>!document.getElementById('bond-loop-claim').disabled");self.snap(peer,'life-peer-empty');self.click(peer,'#bond-loop-claim');self.ready(peer)
  self.native_ray(peer,'lifecycle-successor','desk',names_for('Rise_250'),['rise',250]);self.flush(p);self.arm_breakpoints(p);p.goto(self.origin+ROOT,wait_until='load');self.ready(p,writer=False)
  self.actions.append(dict(kind='lifecycle',before=a['name'],after=self.snap(p,'life-returned')['name'],peer=self.snap(peer,'life-peer')['name']))
 def viewport(self):
  p=self.page(self.context(),'viewport',seed_enabled=True);self.ready(p);failures=[]
  for id in (DOC,DESK):
   self.pose(p,'documentary'if id==DOC else'desk','whole'if id==DOC else'overview')
   for name,css,want in [('collapsed',{'display':'none'},'dark'),('positive',{'display':'block','width':'242.4px','height':'300px'},'light'),('fractional',{'width':'242.8px','height':'300px'},'dark'),('subpixel',{'width':'.25px','height':'.25px'},'light'),('recovered',{'width':'270px','height':'300px'},'dark')]:
    tag='viewport-'+id+'-'+name;a=self.snap(p,tag+':before');p.evaluate('o=>__bondQA.armLayout(o)',dict(canvas=id,target='themeToggle',event='click',css=css));self.theme(p,want);z=self.snap(p,tag+':after')
    self.actions.append(dict(kind='viewport',canvas=id,name=name,before=a['name'],after=z['name']))
    if name in ('collapsed','subpixel'):
     if not(z['graphics'][id]['draws']==a['graphics'][id]['draws'] ):failures.append('actual invalid viewport native draw '+id+' '+name)
    else:
     expect=[270,300]if name=='recovered'else[242,300]
     if not(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws'] ):failures.append('actual positive/fractional backing '+id+' '+name)
   p.evaluate('id=>__bondQA.clearLayout(id)',id);self.theme(p,'light');self.snap(p,'viewport-return-'+id)
  require(not failures,'; '.join(failures))
 def focus(self):
  c=self.context(touch=True);p=self.page(c,'focus-source',seed_enabled=True);self.ready(p);peer=self.page(c,'focus-peer','/qa-peer.html');bc=self.b.new_browser_cdp_session()
  driver=pathlib.Path(os.environ['BOND_FOCUS_DRIVER_ROOT']).resolve()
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
   activate('source',kind+'-armed');self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for('W1'));a=self.snap(p,'focus-'+kind+'-before')
   self.native(p,kind,'down',hit['x'],hit['y']);activate('peer',kind+'-departed');mid=self.snap(p,'focus-'+kind+'-departed')
   require(not mid['focused'] or mid['hidden'],'genuine source focus departure')
   if kind=='mouse':
    self.wait(p,'()=>document.hidden===true');self.snap(p,'hidden-theme-before');p.evaluate("()=>__bondQA.hiddenTheme('dark')");p.wait_for_timeout(100);self.snap(p,'hidden-theme-held')
   activate('source',kind+'-returned');
   if kind=='mouse':
    self.wait(p,'()=>document.hidden===false');p.wait_for_timeout(100);self.snap(p,'hidden-theme-returned')
   self.native(p,kind,'up',hit['x'],hit['y']);z=self.snap(p,'focus-'+kind+'-after')
   require(a['raw']==z['raw'] and a['writes']==z['writes'],'native focus gesture cannot append')
   self.actions.append(dict(kind='focus',pointer=kind,before=a['name'],departed=mid['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit'],afterCamera=self.camera(p,'desk'),targets=targets))
   self.native_ray(p,'focus-recovery-'+kind,'desk',names_for('W1'),['wire','W1'],kind)
 def scroll_receipt(self,p):
  return lossless(p,"()=>({root:[scrollX,scrollY],locals:[...document.querySelectorAll('.bond-scroll')].map(e=>[e.scrollLeft,e.scrollTop])})")
 def restore_scroll(self,p,v):
  p.evaluate("v=>{document.querySelectorAll('.bond-scroll').forEach((e,i)=>e.scrollTo({left:v.locals[i][0],top:v.locals[i][1],behavior:'instant'}));window.scrollTo({left:v.root[0],top:v.root[1],behavior:'instant'})}",v)
  require(self.scroll_receipt(p)==v,'exact original page and local table scroll restored')
 def center(self,p,l,name):
  l.evaluate("e=>{const r=e.getBoundingClientRect(),top=Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,Math.round(scrollY+r.y+r.height/2-innerHeight/2)));window.scrollTo({left:0,top,behavior:'instant'})}")
  p.wait_for_timeout(100);b=l.bounding_box();owner=l.evaluate("e=>({id:e.id,tag:e.tagName,owner:e.ownerDocument===document&&e.isConnected,client:[document.documentElement.clientWidth,innerHeight],rect:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height}})")
  self.preassert.append(dict(name=name,page=self.info(p)[1]['id'],bbox=b,owner=owner))
  require(b is not None and owner['owner'] and b['x']>=0 and b['y']>=0 and b['x']+b['width']<=owner['client'][0] and b['y']+b['height']<=owner['client'][1],'exact native screenshot owner wholly within client '+name+' '+repr(owner))
  return b
 def floating_label(self,p):
  # The real floating label can overlap the model crop; retain its exact DOM
  # ownership, native placement, styling and text Range before/after pixels.
  return lossless(p,"""()=>{const e=document.getElementById('bond-doc-part-label'),v=document.getElementById('bond-doc-viewport'),canvas=document.getElementById('bond-doc-model'),check=document.getElementById('bond-doc-label-toggle'),s=getComputedStyle(e),rect=r=>[r.x,r.y,r.width,r.height],r=e.getBoundingClientRect(),nodes=[],members=[];const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){const i=nodes.length,own=n.parentElement,st=getComputedStyle(own),path=[];for(let q=own;q!==e;q=q.parentElement)path.unshift([...q.parentElement.children].indexOf(q));const owner={path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(own.getBoundingClientRect())};const line=document.createRange();line.selectNodeContents(n);nodes.push({node:i,text:n.data,...owner,lines:[...line.getClientRects()].map(rect)});for(let k=0;k<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(k)),j=k+c.length;if(!/\\s/u.test(c)){const range=document.createRange();range.setStart(n,k);range.setEnd(n,j);members.push({char:c,offset:k,end:j,node:i,rect:rect(range.getBoundingClientRect()),font:st.fontFamily,size:st.fontSize,weight:st.fontWeight,color:st.color,transform:st.textTransform,opacity:st.opacity,owner})}k=j}}
   return {id:e.id,tag:e.tagName,rootTag:e.tagName,owner:e.isConnected&&e.ownerDocument===document&&e.parentElement===v&&canvas.parentElement===v,parent:v.id,canvas:canvas.id,checked:check.checked,hidden:e.hidden,text:e.textContent,theme:document.documentElement.dataset.theme,rect:{x:r.x,y:r.y,width:r.width,height:r.height},viewport:rect(v.getBoundingClientRect()),client:[document.documentElement.clientWidth,innerHeight],left:e.style.left,top:e.style.top,display:s.display,visibility:s.visibility,position:s.position,pointerEvents:s.pointerEvents,zIndex:s.zIndex,transform:s.transform,background:s.backgroundColor,border:s.borderColor,opacity:s.opacity,fontReady:document.fonts.check(s.fontSize+' '+s.fontFamily),nodes,members,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight}))}}
  """)
 def title_platform_font(self,p,selector):
  require(selector=='h1.pageTitle','only exact source H1 native platform font')
  s,n=self.info(p);require(n.get('fontDomain',{}).get('blank',{}).get('url')=='about:blank','native early CSS domain already enabled')
  root=s.send('DOM.getDocument',{'depth':0})['root'];node=s.send('DOM.querySelector',{'nodeId':root['nodeId'],'selector':selector})['nodeId'];require(node>0,'exact current native H1 CDP node')
  desc=s.send('DOM.describeNode',{'nodeId':node,'depth':0})['node'];fonts=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'];frame=s.send('Page.getFrameTree')['frameTree']['frame']
  require(desc['nodeName']=='H1'and desc['localName']=='h1'and desc['nodeId']==node and desc['backendNodeId']>0,'exact native typed H1 font owner')
  selected=[v for v in fonts if v['isCustomFont']is False and v['glyphCount']>0];require(len(selected)==1,'one actual source-selected native title system fallback')
  # Browser runs on the same native runner as Fontconfig. Capture exact
  # Arial Regular selection and bytes; union independently verifies family,
  # PostScript identity, cmap, SHA and its own runner lookup.
  fmt='%{file}\n%{family}\n%{postscriptname}\n%{style}\n';result=subprocess.run(['fc-match','-f',fmt,'Arial:style=Regular'],check=True,capture_output=True,text=True).stdout.splitlines()
  require(len(result)==4,'actual native Fontconfig fallback selection');file,family,ps,style=result
  require(pathlib.Path(file).is_file()and selected[0]['familyName']in family.split(',')and selected[0]['postScriptName']==ps,'actual CDP selected system font and exact native Fontconfig face')
  raw=pathlib.Path(file).read_bytes();sha=SHA(raw);rel='platform-fonts/'+sha+'.ttf';dest=self.out/rel;dest.parent.mkdir(exist_ok=True);dest.write_bytes(raw)
  return {'selector':selector,'nativeNode':{'nodeId':node,'backendNodeId':desc['backendNodeId'],'nodeName':desc['nodeName'],'localName':desc['localName']},'fonts':fonts,'frame':{'id':frame['id'],'loaderId':frame['loaderId'],'url':frame['url']},'target':n['fontDomain']['target'],'fallback':{'path':file,'family':family,'postScriptName':ps,'style':style,'file':rel,'bytes':len(raw),'sha256':sha}}
 def image(self,p,selector,name,kind='element'):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact screenshot locator');rect=self.center(p,l,name)
  camBefore=geoBefore=labelBefore=None
  if kind=='webgl':
   k='documentary'if selector=='#'+DOC else'desk';camBefore=self.camera(p,k);geoBefore=self.geometry_for(p,k)['id'];labelBefore=self.floating_label(p)if k=='documentary'else None
  nativeBefore=self.snap(p,name+':image-before');require(rect is not None,'visible native screenshot owner')
  x,y,w,h=map(rect.get,['x','y','width','height']);vp=p.viewport_size;require(x>=0 and y>=0 and x+w<=vp['width'] and y+h<=vp['height'],'native element screenshot wholly inside viewport '+name)
  clip=[max(0,math.floor(x)),max(0,math.floor(y)),min(vp['width'],math.ceil(x+w)),min(vp['height'],math.ceil(y+h))];screen=p.screenshot(animations='disabled');full=self.out/(name+'-viewport.png');full.write_bytes(screen)
  crop=Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip));buf=io.BytesIO();crop.save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(name+'.png');dest.write_bytes(raw)
  detail=l.evaluate("e=>({tag:e.tagName,id:e.id,connected:e.isConnected,ownerDocument:e.ownerDocument===document,parentTag:e.parentElement?.tagName,parentId:e.parentElement?.id,classes:[...e.classList],text:e.textContent,rect:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height},theme:document.documentElement.dataset.theme,style:{font:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor},fontReady:document.fonts.check(getComputedStyle(e).fontSize+' '+getComputedStyle(e).fontFamily),viewer:globalThis.BTSViewer?.color?.(),range:[...(()=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects()})()].map(x=>[x.x,x.y,x.width,x.height])})")
  if kind=='webgl':
   k='documentary'if selector=='#'+DOC else'desk';detail['cameraBefore']=camBefore;detail['geometryBefore']=geoBefore;detail['camera']=self.camera(p,k);detail['geometry']=self.geometry_for(p,k)['id'];detail['floatingLabelBefore']=labelBefore;detail['floatingLabelAfter']=self.floating_label(p)if k=='documentary'else None

  if kind=='file':detail['input']=l.locator('input').evaluate('e=>({id:e.id,tag:e.tagName,type:e.type,rect:[e.getBoundingClientRect().x,e.getBoundingClientRect().y,e.getBoundingClientRect().width,e.getBoundingClientRect().height]})')
  if kind=='photo':detail['photo']=l.evaluate("e=>({src:e.currentSrc,complete:e.complete,width:e.naturalWidth,height:e.naturalHeight,owner:e.isConnected&&e.ownerDocument===document&&e.closest('article.tsx0714')===document.querySelector('article.tsx0714'),fit:getComputedStyle(e).objectFit,position:getComputedStyle(e).objectPosition,padding:getComputedStyle(e).padding,border:getComputedStyle(e).borderWidth})")
  if kind=='role':
   detail.update(l.evaluate("e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),members=[],nodes=[];let n;const rect=x=>[x.x,x.y,x.width,x.height];while(n=w.nextNode()){const node=nodes.length,own=n.parentElement,s=getComputedStyle(own),path=[];for(let q=own;q!==e;q=q.parentElement)path.unshift([...q.parentElement.children].indexOf(q));const b=own.getBoundingClientRect();nodes.push({node,text:n.data,path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b),lines:[...(()=>{const a=document.createRange();a.selectNodeContents(n);return a.getClientRects()})()].map(rect)});for(let i=0;i<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(i)),j=i+c.length;if(!/\\s/u.test(c)){const r=document.createRange();r.setStart(n,i);r.setEnd(n,j);const a=r.getBoundingClientRect();members.push({char:c,offset:i,end:j,node,rect:rect(a),font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,color:s.color,transform:s.textTransform,letterSpacing:s.letterSpacing,opacity:s.opacity,owner:{path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b)}})}i=j}}return{members,nodes,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),rootTag:e.tagName}}"))
  if kind=='role' and selector=='h1.pageTitle':detail['platformFont']=self.title_platform_font(p,selector)
  if kind=='chart':detail['chart']=lossless(p,'id=>__bondQA.chartNative(id)',selector[1:])
  nativeAfter=self.snap(p,name+':image-after')
  self.restore_scroll(p,old);self.images.append(dict(name=name,selector=selector,kind=kind,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,detail=detail,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old,restoredScroll=self.scroll_receipt(p)));return detail
 def center_row(self,p,tr,name):
  tr.evaluate("e=>{const r=e.getBoundingClientRect();window.scrollTo({left:0,top:Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,Math.round(scrollY+r.y+r.height/2-innerHeight/2))),behavior:'instant'})}");p.wait_for_timeout(60);b=tr.bounding_box();self.preassert.append(dict(name=name,page=self.info(p)[1]['id'],bbox=b,owner={'tag':'TR','client':[p.viewport_size['width'],p.viewport_size['height']]}));require(b and b['y']>=0 and b['y']+b['height']<=p.viewport_size['height'],'whole native table row visible')
 def table_tiles(self,p,name,selector):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact table scroll owner')
  dims=l.evaluate('e=>({client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rows:e.querySelectorAll("tr").length})')
  maximum=max(0,dims['scroll'][0]-dims['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,dims['client'][0]-16)),maximum]))
  rows=list(range(dims['rows']));require(rows[0]==0,'actual table rows')
  for j,row in enumerate(rows):
   tr=l.locator('tr').nth(row);self.center_row(p,tr,name+'-'+str(row))
   for k,x in enumerate(offsets):
    l.evaluate('(e,x)=>e.scrollTo({left:x,top:0,behavior:"instant"})',x);p.wait_for_timeout(40)
    b=l.bounding_box();rb=tr.bounding_box();vp=p.viewport_size;clip=[max(0,math.floor(b['x'])),max(0,math.floor(rb['y'])),min(vp['width'],math.ceil(b['x']+b['width'])),min(vp['height'],math.ceil(rb['y']+rb['height']))];require(clip[2]>clip[0] and clip[3]>clip[1] and rb['y']>=0 and rb['y']+rb['height']<=vp['height'],'actual whole source row visible')
    nativeBefore=self.snap(p,name+'-'+str(j)+'-'+str(k)+':image-before');screen=p.screenshot(animations='disabled');n=name+'-'+str(j)+'-'+str(k);full=self.out/(n+'-viewport.png');full.write_bytes(screen);buf=io.BytesIO();Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip)).save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(n+'.png');dest.write_bytes(raw)
    receipt=l.evaluate("(e,row)=>{const r=x=>[x.x,x.y,x.width,x.height],tr=e.querySelectorAll('tr')[row];return {left:e.scrollLeft,top:e.scrollTop,rect:r(e.getBoundingClientRect()),ownerTag:e.tagName,ownerClass:e.className,ownerConnected:e.isConnected,ownerTable:e.querySelector('tbody')?.id,documentOwner:e.ownerDocument===document,rowRect:r(tr.getBoundingClientRect()),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight})),row:row,tag:tr.tagName,connected:tr.isConnected,within:e.contains(tr),cells:[...tr.cells].map((c,cell)=>{const q=getComputedStyle(c),m=[],w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n,ordinal=0;while(n=w.nextNode()){for(let i=0;i<n.data.length;){const ch=String.fromCodePoint(n.data.codePointAt(i)),j=i+ch.length;if(!/\\s/u.test(ch)){const a=document.createRange();a.setStart(n,i);a.setEnd(n,j);m.push({char:ch,node:ordinal,offset:i,end:j,rect:r(a.getBoundingClientRect()),owner:{tag:c.tagName,connected:c.isConnected,within:tr.contains(c)}})}i=j}ordinal++}return{cell,text:c.textContent,rect:r(c.getBoundingClientRect()),font:q.fontFamily,size:q.fontSize,weight:q.fontWeight,color:q.color,tag:c.tagName,lines:[...(()=>{const a=document.createRange();a.selectNodeContents(c);return a.getClientRects()})()].map(r),members:m}})}}",row)
    nativeAfter=self.snap(p,n+':image-after')
    self.images.append(dict(name=n,selector=selector,kind='table',row=row,offset=x,actual=receipt,dimensions=dims,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old))
  self.restore_scroll(p,old)
  for r in self.images:
   if r['name'].startswith(name+'-') and r['kind']=='table':r['restoredScroll']=self.scroll_receipt(p)
 def census(self,p,name):
  value=lossless(p,"()=>{const rr=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]},nodes=[...document.querySelectorAll('html,html *')],map=new Map(nodes.map((e,i)=>[e,i]));return {client:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyClient:document.body.clientWidth,bodyScroll:document.body.scrollWidth,scrollX,inner:innerWidth,theme:document.documentElement.dataset.theme,rows:nodes.map((e,i)=>{const s=getComputedStyle(e);return {i,parent:map.get(e.parentElement)??null,id:e.id,tag:e.tagName,inputType:e instanceof HTMLInputElement?e.type:null,cls:typeof e.className==='string'?e.className:'',display:s.display,visibility:s.visibility,overflowX:s.overflowX,connected:e.isConnected,rect:rr(e),client:e.clientWidth,scroll:e.scrollWidth}}),file:{input:rr(document.getElementById('bond-loop-file')),label:rr(document.getElementById('bond-loop-file').parentElement)}}}")
  snapshot=self.snap(p,name+':layout');value.update(name=name,page=self.info(p)[1]['id'],snapshot=snapshot['name']);self.layout.append(value);require(value['rootScroll']<=value['client'] and value['bodyScroll']<=value['bodyClient'] and value['scrollX']==0,'no actual root/body horizontal overflow')
  f=value['file'];a,b=f['input'],f['label'];require(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5,'native chooser contained by label')
 def visual(self,width=1440):
  p=self.page(self.context(width,844 if width<1000 else 1000),'visual',seed_enabled=True);self.ready(p)
  self.native_ray(p,'visual-wire','desk',names_for('W1'),['wire','W1']);self.native_ray(p,'visual-rise','desk',names_for('Rise_250'),['rise',250]);self.native_ray(p,'visual-selected','desk',names_for('W2'),['wire','W2'])
  for theme in ('light','dark'):
   a=self.snap(p,'visual-'+theme+'-reset:before');self.click(p,'#bond-loop-reset');z=self.snap(p,'visual-'+theme+'-reset:after');require(z['raw']==canonical(transition(state(a['raw']),['reset']))and z['writes']==a['writes']+1,'actual visual reset write')
   self.actions.append(dict(kind='loopForm',name='visual-'+theme+'-reset',selector='#bond-loop-reset',action=['reset'],before=a['name'],after=z['name']))
   self.theme(p,theme);self.census(p,theme+'-census');self.snap(p,theme+'-visual-state')
   for asset,views in [('direct',['whole','head','stage']),('history',['whole','console','head'])]:
    if asset!=p.locator('#bond-doc-asset-mode').input_value():self.select(p,'#bond-doc-asset-mode',asset);self.wait(p,"()=>document.getElementById('bond-doc-asset').textContent.includes("+json.dumps('Installed Palace geometry loaded'if asset=='history'else'Original metric GLB loaded')+")")
    # The selected source part is centered for each detailed native capture.
    for view in views:
     chosen={'direct':{'whole':'67','head':'72','stage':'111'},'history':{'whole':'1','console':'182','head':'84'}}[asset][view]
     if p.locator('#bond-doc-part').input_value()!=chosen:self.select(p,'#bond-doc-part',chosen)
     self.pose(p,'documentary',view);name=theme+'-'+asset+'-'+view;detail=self.image(p,'#'+DOC,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
   self.select(p,'#bond-doc-asset-mode','direct');self.wait(p,"()=>document.getElementById('bond-doc-asset').textContent.includes('Original metric GLB loaded')")
   for view in ['overview','cards']:
    self.pose(p,'desk',view);name=theme+'-desk-'+view;detail=self.image(p,'#'+DESK,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
   for rise,key in [(120,None),(240,'ArrowDown'),(250,'ArrowDown')]:
    if key:
     name='visual-'+theme+'-rise-'+str(rise);a=self.snap(p,name+':before');l=p.locator('#bond-loop-rise');l.focus();l.press(key);l.press('Tab');z=self.snap(p,name+':after');require(z['raw']==canonical(transition(state(a['raw']),['rise',rise]))and z['writes']==a['writes']+1,'actual visual rise source write');self.actions.append(dict(kind='loopForm',name=name,selector='#bond-loop-rise',action=['rise',rise],before=a['name'],after=z['name']))
    require(p.locator('#bond-loop-rise').input_value()==str(rise),'exact chart state')
    for kind in ('plan','profile'):self.image(p,'#bond-loop-'+kind,theme+'-'+kind+'-'+str(rise),'chart')
   self.image(p,'.bond-io label:has(#bond-loop-file)',theme+'-file-control','file')
   for selector in ('h1.pageTitle','#bond-doc-asset','#bond-doc-part-info','#bond-loop-reading','#bond-loop-comparison','#bond-loop-selection','#bond-loop-chart-note','#bond-loop-authority','#bond-loop-status'):
    name=theme+'-role-'+selector.replace('#','').replace('.','-');detail=self.image(p,selector,name,'role');self.roles.append(dict(name=name,selector=selector,detail=detail))
   self.table_tiles(p,theme+'-table-0','.bond-scroll:has(#bond-loop-record-table)');self.snap(p,theme+'-visual-end')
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
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('actions',self.actions),('rays',self.rays),('geometry',self.geometry),('images',self.images),('roles',self.roles),('files',self.files),('downloads',self.downloads),('layout',self.layout),('preassert',self.preassert),('focus-controls',self.focus_controls),('transport',[{k:v for k,v in n.items() if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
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
