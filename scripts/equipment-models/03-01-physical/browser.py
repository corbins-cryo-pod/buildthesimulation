import argparse,base64,hashlib,http.server,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT='/simulations/equipment/03-01/review/'
DOC='bjd-canvas'
CASES=('desktop','narrow_320','narrow_390','narrow_768')
KEY='bts.equipment.03-01.cold-witness.v1'
SHA=lambda b:hashlib.sha256(b).hexdigest()
HERE=pathlib.Path(__file__).resolve().parent
def need(x,m):
 if not x:raise AssertionError(m)
require=need
def dump(p,x):
 p=pathlib.Path(p);tmp=p.with_name(p.name+'.partial');tmp.write_text(json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False)+'\n');tmp.replace(p)
def lossless(p,e,arg=None):
 return json.loads(p.evaluate('async(arg)=>JSON.stringify(await ('+e+')(arg))',arg))
def oracle(args,v=None):
 return json.loads(subprocess.check_output(['node',str(HERE/'oracle.mjs'),*map(str,args)],input=None if v is None else json.dumps(v).encode()))
def navigation_receipt(n,kind,params):
 row=dict(kind=kind,ordinal=len(n['frameEvents'])+1,observedNs=time.monotonic_ns(),params=params);n['frameEvents'].append(row)
 if kind in ('initialTree','Page.frameNavigated'):
  f=params['frameTree']['frame']if kind=='initialTree'else params['frame']
  if 'parentId'not in f:
   if kind=='initialTree'and n['frameCache']is not None:
    assert all(n['frameCache'][k]==f[k]for k in ('id','loaderId','url')),'initial native frame event/tree mismatch'
   else:n['frameCache']=dict(f);n['frameCacheOrdinal']=row['ordinal'];n['framePending']=False
 elif kind=='Page.frameStartedLoading'and n['frameCache']and params['frameId']==n['frameCache']['id']:n['framePending']=True
 elif kind=='Page.frameDetached'and n['frameCache']and params['frameId']==n['frameCache']['id']:n['frameCache']=None;n['frameCacheOrdinal']=None;n['framePending']=True
 elif kind=='Page.navigatedWithinDocument'and n['frameCache']and params['frameId']==n['frameCache']['id']:n['frameCache']=dict(n['frameCache'],url=params['url']);n['frameCacheOrdinal']=row['ordinal']
 elif kind=='Runtime.executionContextCreated':n['liveContexts'][params['context']['id']]=params['context'];n['contexts'].append(params['context'])
 elif kind=='Runtime.executionContextDestroyed':n['liveContexts'].pop(params['executionContextId'],None)
 elif kind=='Runtime.executionContextsCleared':n['liveContexts'].clear()
 return row

def physical_breakpoint(n,e,origin):
 # Exact cached native current root context only: no Page commands can
 # execute while Chrome has suspended its source JavaScript call frame.
 frames=e.get('callFrames');require(type(frames)is list and bool(frames)and type(frames[0])is dict,'actual native paused top lexical frame');f=frames[0];loc=f.get('location');hits=e.get('hitBreakpoints')
 require(type(loc)is dict and set(loc)=={'scriptId','lineNumber','columnNumber'} and type(loc['scriptId'])is str and loc['scriptId'] and type(loc['lineNumber'])is int and loc['lineNumber']>=0 and type(loc['columnNumber'])is int and loc['columnNumber']>=0 and type(f.get('callFrameId'))is str and f['callFrameId'],'exact typed native physical lexical location')
 require(type(hits)is list and len(hits)==1 and type(hits[0])is str and hits[0]in n['active'],'exact single current native compiled breakpoint identity');bp=hits[0];site=n['active'][bp]
 rows=[x for x in n['scripts']if x['scriptId']==loc['scriptId']];require(len(rows)==1,'unique actual physically paused compiled script');script=rows[0]
 doc=n['frameCache'];fo=n['frameCacheOrdinal'];require(type(doc)is dict and 'parentId'not in doc and not n['framePending'] and type(fo)is int and 0<fo<=len(n['frameEvents'])and all(type(doc.get(k))is str and doc[k]for k in ('id','loaderId','url'))and doc['url']==origin+ROOT,'actual committed cached root source document while debugger paused')
 row=n['frameEvents'][fo-1];require(row['kind']=='Page.frameNavigated'and row['params']['frame']==doc,'exact actual current native source root commit')
 require(type(script.get('executionContextId'))is int and script['executionContextId']>0,'actual typed parsed source context');ctx=n['liveContexts'].get(script['executionContextId'])
 require(type(ctx)is dict and ctx['id']==script['executionContextId'] and script['url']==origin+site['file'] and script['isModule']is True and ctx['origin']==origin and ctx.get('auxData')==script.get('executionContextAuxData') and ctx['auxData'].get('isDefault')is True and ctx['auxData'].get('type')=='default'and ctx['auxData'].get('frameId')==doc['id'],'actual current live default native source context and exact compiled script owner')
 ce=[v for v in n['frameEvents']if v['kind']=='Runtime.executionContextCreated'and v['params']['context']==ctx];se=[v for v in n['frameEvents']if v['kind']=='Debugger.scriptParsed'and v['params']==script]
 require(len(ce)==len(se)==1 and fo<ce[0]['ordinal']<se[0]['ordinal'],'native current root/context/script event chronology, no retired script')
 require(loc['lineNumber']==site['line'] and site['column']<=loc['columnNumber']<site['endColumn'] and site['line']==site['endLine'],'resolved native physical compiled call site')
 return bp,site,f,loc,script,doc,ctx,dict(frameEventOrdinal=fo,contextEventOrdinal=ce[0]['ordinal'],scriptEventOrdinal=se[0]['ordinal'])

class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()

class Capture:
 def __init__(self,a,b,server):
  self.a=a;self.browser=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.sites=json.load(open(a.sites));need(len(self.sites)==2 and {q['phase']for q in self.sites}=={'render','ray'},'exact two source-only compiled lexical sites')
  self.expected=json.load(open(a.expected));self.runtime=(HERE/'runtime.js').read_text()
  self.width=1440 if a.case=='desktop'else int(a.case.split('_')[1]);self.height=1000 if a.case=='desktop'else 844
  self.snapshots=[];self.geometry=[];self.actions=[];self.images=[];self.errors=[];self.native=None
  self.transport=dict(origin=self.origin,requests={},responses={},finished={},failures=[],redirects=[],bodies={},serverBodies={},scripts=[],contexts=[],liveContexts={},scriptSources={},breakpoints=[],binds=[],nativeHits=[],frameEvents=[],frameCache=None,frameCacheOrdinal=None,framePending=False,paused=False,activePauseOrdinal=None,pauseEvents=[],debugErrors=[],active={})
  self.p=None;self.s=None
 def watchdog(self,seconds,label):
  def expire():
   try:dump(self.out/'timeout.json',dict(case=self.a.case,revision=self.a.revision,phase=label,seconds=seconds,forcedExit=True))
   finally:os._exit(1)
  t=threading.Timer(seconds,expire);t.daemon=True;t.start();return t
 def setup(self):
  n=self.transport;c=self.browser.new_context(viewport={'width':self.width,'height':self.height},device_scale_factor=1,color_scheme='light',has_touch=False)
  p=c.new_page();self.p=p;p.add_init_script(script=self.runtime);s=c.new_cdp_session(p);self.s=s
  for method in ('Page.frameNavigated','Page.frameStartedLoading','Page.frameDetached','Page.navigatedWithinDocument'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Page.enable');initial=s.send('Page.getFrameTree');need(initial['frameTree']['frame']['url']=='about:blank','pristine native initial root before source');navigation_receipt(n,'initialTree',initial)
  for method in ('Runtime.executionContextCreated','Runtime.executionContextDestroyed','Runtime.executionContextsCleared'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Runtime.enable');s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  def order():n['transportOrdinal']=n.get('transportOrdinal',0)+1;return n['transportOrdinal']
  def request(e):
   if 'redirectResponse'in e:n['redirects'].append(e['redirectResponse'])
   need(e['requestId']not in n['requests'],'unique current native request ID')
   n['requests'][e['requestId']]={k:e.get(k)for k in ('loaderId','frameId','type','initiator','documentURL','timestamp')};n['requests'][e['requestId']].update(url=e['request']['url'],method=e['request']['method'],order=order())
  def response(e):
   need(e['requestId']not in n['responses'],'unique current native response ID')
   n['responses'][e['requestId']]={k:e.get(k)for k in ('loaderId','frameId','type','timestamp')};n['responses'][e['requestId']].update(url=e['response']['url'],status=e['response']['status'],order=order())
  def finished(e):
   need(e['requestId']not in n['finished'],'unique current native finish ID')
   n['finished'][e['requestId']]=dict(bytes=e['encodedDataLength'],time=e['timestamp'],order=order())
  s.on('Network.requestWillBeSent',request);s.on('Network.responseReceived',response);s.on('Network.loadingFinished',finished);s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  def parsed(e):
   q={k:e.get(k)for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')};n['scripts'].append(q);navigation_receipt(n,'Debugger.scriptParsed',q)
  s.on('Debugger.scriptParsed',parsed);s.send('Debugger.enable')
  def pause(e):
   old=n['activePauseOrdinal'];record=dict(ordinal=len(n['pauseEvents'])+1,observedNs=time.monotonic_ns(),reason=e.get('reason'),data=e.get('data'),hitBreakpoints=e.get('hitBreakpoints'),location=(e.get('callFrames')or[{}])[0].get('location'),frameEventOrdinal=n['frameCacheOrdinal'],previousActivePauseOrdinal=old,resume=None);n['pauseEvents'].append(record);n['activePauseOrdinal']=record['ordinal'];n['paused']=True
   timer=self.watchdog(45,'source-physical-pause')
   try:
    if old is not None:need(n['pauseEvents'][old-1]['resumeCallNs']<record['observedNs'],'actual reentrant pause only after older native resume call')
    bp,site,frame,loc,script,document,context,nav=physical_breakpoint(n,e,self.origin);record.update(frame=document['id'],loader=document['loaderId'],url=document['url'],executionContextId=context['id'],**nav)
    if loc['scriptId']not in n['scriptSources']:
     raw=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();n['scriptSources'][loc['scriptId']]=dict(bytes=len(raw),sha=SHA(raw))
    code=n['scriptSources'][loc['scriptId']];need((code['bytes'],code['sha'])==(site['bytes'],site['sha256']),'exact executed current source module bytes')
    if site['phase']=='render':
     f=lambda key:site[key]
     getter='()=>({active:'+f('active')+',asset:'+f('asset')+',view:'+f('view')+',opened:'+f('opened')+',moving:!!'+f('pose')+',progress:'+f('physical')+'.hinge.rotation.x/'+f('physical')+'.angle,target:'+f('controls')+'.target})'
     expr='globalThis.__bjdPhysicalQA.bind('+','.join([f('renderer'),f('scene'),f('camera'),f('roots'),f('physical'),getter])+')'
    else:expr='globalThis.__bjdPhysicalQA.nativeHit('+','.join([site['ray'],site['active'],site['physical']])+')'
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':'JSON.stringify('+expr+')','returnByValue':True,'silent':True});need('exceptionDetails'not in result and result['result'].get('type')=='string'and type(result['result'].get('value'))is str,'exact native current lexical grant')
    wire=result['result']['value'];receipt=dict(site=site,location=loc,script=script,context=context,frame=document['id'],loader=document['loaderId'],documentURL=document['url'],actualBytes=code['bytes'],actualSha=code['sha'],binding=json.loads(wire),bindingJSON=wire,breakpoint=bp,pauseOrdinal=record['ordinal'],**nav)
    if site['phase']=='render':
     n['binds'].append(receipt);n['active'].pop(bp);need(s.send('Debugger.removeBreakpoint',{'breakpointId':bp})=={},'exact remove terminal first render lexical breakpoint')
    else:n['nativeHits'].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:
    try:
     record['resumeCallNs']=time.monotonic_ns();record['resume']=s.send('Debugger.resume');record['resumedNs']=time.monotonic_ns()
     if n['activePauseOrdinal']==record['ordinal']:n['activePauseOrdinal']=None;n['paused']=False
     record['activePauseOrdinalAfterResume']=n['activePauseOrdinal'];record['pausedAfterResume']=n['paused'];timer.cancel()
    except Exception as ex:record['resumeError']=str(ex);n['debugErrors'].append(str(ex))
  s.on('Debugger.paused',pause);p.on('pageerror',lambda e:self.errors.append(str(e)))
  for site in self.sites:
   result=s.send('Debugger.setBreakpointByUrl',{'lineNumber':site['line'],'columnNumber':site['column'],'url':self.origin+site['file']})
   need(result['breakpointId']not in n['active'],'unique native compiled breakpoint');n['active'][result['breakpointId']]=site;n['breakpoints'].append(dict(site=site,result=result))
  p.goto(self.origin+ROOT,wait_until='load',timeout=60000);self.confirm_frame()
  self.ready('physical')
  if p.locator('html').get_attribute('data-theme')!='light':self.theme('light','initial-light-theme')
 def confirm_frame(self):
  n=self.transport;s=self.s;p=self.p;need(not n['paused']and n['activePauseOrdinal']is None,'no Page command while native source paused')
  f=n['frameCache'];fo=n['frameCacheOrdinal'];need(f and not n['framePending']and n['frameEvents'][fo-1]['kind']=='Page.frameNavigated'and f['url']==self.origin+ROOT,'exact actual current source root')
  query=navigation_receipt(n,'unpausedTreeQuery',dict(frameEventOrdinal=fo,frame=f,paused=False,activePauseOrdinal=None));query['params']['queryCallNs']=query['observedNs']
  tree=s.send('Page.getFrameTree');actual=tree['frameTree']['frame'];need(all(actual[k]==f[k]for k in ('id','loaderId','url'))and n['frameCache']==f and n['frameCacheOrdinal']==fo and not n['framePending'],'actual independent current root tree corroboration')
  response=navigation_receipt(n,'unpausedTreeConfirm',dict(tree=tree,frameEventOrdinal=fo,queryEventOrdinal=query['ordinal'],queryCallNs=query['observedNs'],responseActivePauseOrdinal=n['activePauseOrdinal']))
  deadline=time.monotonic_ns()+45_000_000_000
  while n['paused']:
   need(time.monotonic_ns()<deadline,'bounded native current resume before Page caller continues');p.wait_for_timeout(10)
  need(n['activePauseOrdinal']is None and n['frameCache']==f and n['frameCacheOrdinal']==fo and not n['framePending'],'unchanged current source document after exact native pause')
  navigation_receipt(n,'unpausedTreeReturn',dict(frameEventOrdinal=fo,queryEventOrdinal=query['ordinal'],responseEventOrdinal=response['ordinal'],paused=False,activePauseOrdinal=None))
  n['frame']=dict(f)
 def ready(self,asset):
  p=self.p
  status={'physical':'Photo-informed documentary model','original':'Exact original metric donor','installed':'Exact installed historical geometry'}[asset]
  p.wait_for_function("""a=>{const q=globalThis.__bjdPhysicalQA;if(!q)return false;const s=q.snapshot();return s.source?.asset===a.asset&&!s.source.moving&&s.controls.asset.value===a.asset&&!s.controls.asset.disabled&&s.controls.status.includes(a.status)&&!s.graphics?.nativeLost&&s.graphics?.draws>0&&s.graphics?.bad===0}""",arg=dict(asset=asset,status=status),timeout=60000)
  p.evaluate('()=>document.fonts.ready.then(()=>true)');need(not self.transport['debugErrors']and len(self.transport['binds'])==1,'actual source renderer lexical grant')
 def snap(self,name):
  need(not self.transport['paused']and all(q['name']!=name for q in self.snapshots),'unique actual source current checkpoint')
  q=lossless(self.p,'()=>__bjdPhysicalQA.snapshot()');n=self.transport;f=n['frameCache'];c=[x for x in n['liveContexts'].values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==f['id']]
  need(len(c)==1 and q['url']==f['url'],'exact source current active default context')
  q.update(name=name,frame=f['id'],loader=f['loaderId'],executionContext=c[0]['id']);self.snapshots.append(q);return q
 def geom(self,name,raw=False):
  need(all(q['name']!=name for q in self.geometry),'unique current geometry checkpoint')
  q=lossless(self.p,'a=>__bjdPhysicalQA.geometry(a)',raw);q['name']=name;self.geometry.append(q);return q
 def brack(self,kind,name,fn,extra=None,geometry=False):
  a=self.snap(name+':before');v=fn();self.p.wait_for_timeout(45);z=self.snap(name+':after');row=dict(kind=kind,name=name,before=a['name'],after=z['name'],**(extra or {}))
  if v is not None:row['result']=v
  if geometry:row['geometry']=self.geom(name+':geometry')['name']
  self.actions.append(row);return a,z,row
 def theme(self,target,name):
  p=self.p;old=p.locator('html').get_attribute('data-theme')
  if old==target:return
  a,z,row=self.brack('theme',name,lambda:p.locator('#themeToggle').click(),dict(target=target))
  need(z['theme']==target and a['theme']!=target,'actual trusted site theme toggle')
 def view(self,name,tag):
  p=self.p;button=p.locator('#bjd-views button[data-view="'+name+'"]');need(button.is_visible()and button.is_enabled(),'actual current visible source named view')
  a,z,row=self.brack('view',tag,lambda:button.click(),dict(target=name))
  need(z['source']['view']==name,'actual lexical source named camera view')

 def asset(self,target,name):
  l=self.p.locator('#bjd-asset');old=l.input_value();need(old!=target,'distinct native source asset')
  ix=['physical','original','installed'].index(target);prev=['physical','original','installed'].index(old);key='Home'if ix==0 else'End'if ix==2 else'ArrowDown'if prev==0 else'ArrowUp'
  def f():l.focus();l.press(key);self.ready(target)
  a,z,row=self.brack('asset',name,f,dict(target=target,key=key))
  need(z['source']['asset']==target and z['controls']['asset']['value']==target and not z['controls']['asset']['disabled'],'actual committed distinct source asset')
 def scroll_canvas(self):
  p=self.p
  p.evaluate("()=>document.getElementById('bjd-canvas').scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  p.wait_for_timeout(80)
  r=p.locator('#'+DOC).bounding_box();need(r is not None and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=self.width and r['y']+r['height']<=self.height,'actual centered current canvas complete CSS rectangle')
 def image(self,name,raw=False):
  p=self.p;self.scroll_canvas();a=self.snap(name+':before');g=self.geom(name+':geometry',raw)
  r=a['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
  need(0<=clip[0]<clip[2]<=self.width and 0<=clip[1]<clip[3]<=self.height,'exact whole current canvas screenshot')
  full=name+'-viewport.png';model=name+'-model.png';data=p.screenshot(type='png',animations='allow');(self.out/full).write_bytes(data)
  with Image.open(io.BytesIO(data))as im:
   need(im.size==(self.width,self.height),'actual native viewport dimensions');im.crop(tuple(clip)).save(self.out/model)
  z=self.snap(name+':after');need(a['camera']==z['camera'] and a['source']==z['source'] and a['raw']==z['raw'] and a['writes']==z['writes'],'stable actual source/camera/raw screenshot')
  b=(self.out/model).read_bytes();self.images.append(dict(name=name,before=a['name'],after=z['name'],geometry=g['name'],full=full,model=model,clip=clip,fullBytes=len(data),fullSha=SHA(data),modelBytes=len(b),modelSha=SHA(b)))
 def hinge(self,opened,name):
  p=self.p;before=self.snap(name+':before');need(before['source']['asset']=='physical'and before['source']['opened']is(not opened),'exact inverse documentary source pose')
  p.locator('#bjd-hinge').click();self.ready('physical')
  z=self.snap(name+':after');need(z['source']['opened']is opened and z['source']['progress']==int(opened)and not z['source']['moving'],'actual same source documentary terminal pose')
  self.actions.append(dict(kind='hinge',name=name,before=before['name'],after=z['name'],target=opened,geometry=self.geom(name+':geometry')['name']))
 def click_owner(self,target,view,name,action):
  self.view(view,name+'-view');self.scroll_canvas()
  # A native wheel outside the canvas must really translate the document before
  # the first fresh physical pointer; never call a source draw artificially.
  p=self.p;o=self.snap(name+':scroll-origin');r0=o['camera']['rect']
  owner=p.evaluate('''()=>{const x=2,y=Math.floor(innerHeight/2),t=document.elementFromPoint(x,y),can=document.getElementById('bjd-canvas');return {point:[x,y],outside:!!t&&t!==can&&t.isConnected&&t.ownerDocument===document&&t.getRootNode()===document,remaining:document.scrollingElement.scrollHeight-innerHeight-scrollY}}''')
  need(owner['outside'],'actual native document wheel outside source canvas')
  dy=32 if owner['remaining']>=32 and r0['y']>=34 else -32
  need((dy>0 or o['camera']['scroll'][1]>=32)and (dy<0 and r0['bottom']+32<=self.height or dy>0),'actual translated source canvas remains within native viewport')
  p.mouse.move(*owner['point']);p.mouse.wheel(0,dy)
  p.wait_for_function("a=>scrollY!==a",arg=o['camera']['scroll'][1],timeout=10000);p.wait_for_timeout(100)
  a=self.snap(name+':before');g=self.geom(name+':geometry');c=a['camera'];r=c['rect'];x=a['source']
  need(x['asset']=='physical'and x==o['source']and c['scroll'][1]!=o['camera']['scroll'][1]and c['renderOrdinal']==o['camera']['renderOrdinal']and 0<=r['y']<r['bottom']<=self.height,'actual translated stationary source canvas before first source gesture')
  loc=oracle(['--locate','physical',view,target,r['width'],r['height'],int(x['opened'])])
  px0=round(r['x']+loc['x']);py0=round(r['y']+loc['y']);points=[(px0+dx,py0+dy)for dx,dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2)]]
  def matches(v):return v and (v['owner']=='documentary-cover'if action else v['name']==target and v['owner']is None)
  rr=None
  for px,py in points:
   rr=oracle(['--ray'],dict(asset='physical',pose=[x['opened']],camera=c,x=px-r['x'],y=py-r['y'],width=r['width'],height=r['height']))
   if matches(rr['hit']):break
  need(rr and matches(rr['hit']),'actual independent source nearest foreground at integer pointer coordinates')
  self.p.mouse.click(px,py);self.ready('physical');z=self.snap(name+':after')
  need(z['controls']['part']=='Selected: '+rr['hit']['name']and z['source']['opened']is((not x['opened'])if action else x['opened'])and not self.transport['debugErrors'],'actual trusted source pointer/action identity')
  self.actions.append(dict(kind='ray',name=name,before=a['name'],after=z['name'],target=target,action=action,point=[px,py],scrollOrigin=o['name'],scrollPoint=owner['point'],scrollDelta=[0,dy,0,0],independentRay=rr,preGeometry=g['name'],geometry=self.geom(name+':after-geometry')['name']))
 def camera_input(self,kind,name):
  self.scroll_canvas();a=self.snap(name+':before');r=a['camera']['rect'];x=round(r['x']+r['width']*.48);y=round(r['y']+r['height']*.48);m=self.p.mouse;m.move(x,y)
  if kind=='wheel':m.wheel(0,-160);motion=dict(point=[x,y],delta=[0,-160])
  else:
   end=[x+42,y+26];m.down();m.move(*end,steps=6);m.up();motion=dict(point=[x,y],end=end,steps=6)
  self.p.wait_for_timeout(80);z=self.snap(name+':after');need((a['camera']['matrix']!=z['camera']['matrix']or a['camera']['projection']!=z['camera']['projection'])and a['source']['active']==z['source']['active'],'actual trusted source orthographic camera change')
  self.actions.append(dict(kind=kind,name=name,before=a['name'],after=z['name'],**motion))
 def gl(self):
  p=self.p;self.scroll_canvas();a=self.snap('gl-loss:before');g=lossless(p,'()=>__bjdPhysicalQA.gl("lose")')
  p.wait_for_function("()=>{const s=__bjdPhysicalQA.snapshot();return s.graphics.nativeLost&&s.controls.hinge.disabled&&s.controls.asset.disabled}",timeout=15000)
  p.wait_for_function("async()=>{const q=await __bjdPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.trusted&&e.defaultPrevented)}",timeout=15000)
  z=self.snap('gl-loss:after');self.actions.append(dict(kind='glLose',name='gl-loss',before=a['name'],after=z['name'],result=g))
  x=self.snap('gl-blocked:before');r=x['camera']['rect'];point=[round(r['x']+r['width']/2),round(r['y']+r['height']/2)]
  p.mouse.click(*point);p.wait_for_timeout(60);y=self.snap('gl-blocked:after')
  need(x['source']==y['source']and x['graphics']==y['graphics']and y['controls']['hinge']['disabled'],'native real unavailable source input cannot change pose or draw')
  self.actions.append(dict(kind='glBlocked',name='gl-blocked',before=x['name'],after=y['name'],point=point))
  b=self.snap('gl-restore:before');rr=lossless(p,'()=>__bjdPhysicalQA.gl("restore")');self.ready('physical')
  p.wait_for_function("async()=>{const q=await __bjdPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextrestored'&&e.stage==='post-task'&&e.trusted)}",timeout=15000)
  e=self.snap('gl-restore:after');self.actions.append(dict(kind='glRestore',name='gl-restore',before=b['name'],after=e['name'],result=rr,geometry=self.geom('gl-restored:geometry')['name']))
 def desktop(self):
  self.view('physical-overview','light-overview-view');self.image('light-physical-overview',True)
  self.view('physical-front','light-front-view');self.image('light-physical-front')
  self.click_owner('Upper red round inactive cap','physical-rack-detail','passive-rack',False)
  self.click_owner('Stationary clear-looking guard plate','physical-rack-detail','passive-guard',False);self.image('light-physical-rack-detail')
  self.click_owner('documentary-cover','physical-chamber','native-open-cover',True)
  self.view('physical-holder','light-holder-view');self.image('light-physical-open-holder')
  self.hinge(False,'button-close-cover');self.view('physical-chamber','light-chamber-view');self.image('light-physical-closed-chamber')
  self.view('physical-overview','wheel-overview-view');self.camera_input('wheel','native-wheel');self.camera_input('drag','native-drag');self.view('physical-overview','restore-view')
  self.asset('original','old-original');self.view('physical-overview','original-view');self.image('light-original-overview',True)
  self.asset('installed','old-installed');self.view('physical-overview','installed-view');self.image('light-installed-overview',True)
  self.asset('physical','return-physical');self.theme('dark','site-dark');self.view('physical-overview','dark-overview-view');self.image('dark-physical-overview')
  self.view('physical-rack-detail','dark-rack-view');self.image('dark-physical-rack-detail')
  self.view('physical-chamber','dark-chamber-view');self.hinge(True,'button-open-cover');self.view('physical-holder','dark-holder-view');self.image('dark-physical-open-holder')
  self.hinge(False,'button-close-dark');self.view('physical-overview','terminal-overview-view');self.gl()
 def narrow(self):
  self.view('physical-overview','light-overview-view');self.image('light-physical-overview',True)
  self.click_owner('Upper red round inactive cap','physical-rack-detail','passive-rack',False);self.image('light-physical-rack-detail')
  self.click_owner('documentary-cover','physical-chamber','native-open-cover',True);self.view('physical-holder','light-holder-view');self.image('light-physical-open-holder')
  self.hinge(False,'button-close-cover');self.theme('dark','site-dark');self.view('physical-overview','dark-overview-view');self.image('dark-physical-overview')
  self.view('physical-chamber','dark-chamber-view');self.image('dark-physical-closed-chamber')
  target='installed'if self.width==390 else'original';self.asset(target,'old-'+target);self.view('physical-overview','old-overview-view');self.image('dark-'+target+'-overview',True);self.asset('physical','return-physical')
 def flush(self):
  self.confirm_frame();p=self.p;s=self.s;n=self.transport;p.wait_for_timeout(150);self.native=lossless(p,'()=>__bjdPhysicalQA.evidence()')
  f=n['frame'];need(not n['paused']and not n['debugErrors']and not self.errors and not n['failures']and not n['redirects'],'exact completed native source transport no errors')
  embedded=self.expected['source']['embedded'];blobs=self.native['blobs'];need(len(embedded)==len(blobs)==1,'one original historical embedded source PNG native Blob')
  e=embedded[0];b=blobs[0];need(b['type']==e['mime']=='image/png'and b['size']==e['bytes']and b['sha256']==e['sha256']and b['base64']==e['base64']and b['documentURL']==f['url'],'exact native source embedded historical bytes')
  need(set(n['requests'])==set(n['responses'])==set(n['finished']),'all actual response/finish receipts')
  for i,r in n['requests'].items():
   res=n['responses'][i];u=urllib.parse.urlsplit(r['url']);need(r['method']=='GET'and res['status']==200 and r['loaderId']==f['loaderId']and r['frameId']==f['id'],'exact current native request response')
   if r['url'].startswith('blob:'):
    need(r['url']==b['blobURL'],'exact single original historical Blob URL');path='source-embedded-png-'+e['sha256'];expected=base64.b64decode(e['base64'])
   else:
    need(u.scheme+'://'+u.netloc==self.origin and not u.fragment,'exact same-origin native source')
    path=u.path+'index.html'if u.path.endswith('/')else u.path;dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve();need(dst.is_relative_to(pathlib.Path(self.a.dist).resolve())and dst.is_file(),'actual safe built source path');expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   v=s.send('Network.getResponseBody',{'requestId':i});body=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(body),sha256=SHA(body),representation='base64'if v['base64Encoded']else'UTF8');need(body==expected,'exact native resource body')
   if not r['url'].startswith('blob:'):
    out=self.out/'published'/path.lstrip('/');out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists():need(out.read_bytes()==body,'exact duplicate source body')
    else:out.write_bytes(body)
  for bp in list(n['active']):need(s.send('Debugger.removeBreakpoint',{'breakpointId':bp})=={},'exact native lexical breakpoint retirement');n['active'].pop(bp)
  need(not n['active']and n['activePauseOrdinal']is None and not n['paused'],'terminal source debugger idle')
 def persist(self,error):
  n={k:v for k,v in self.transport.items()if k!='active'}
  dump(self.out/'capture.json',dict(schema='bts.bjd.physical-native-capture.v1',case=self.a.case,revision=self.a.revision,viewport=[self.width,self.height],origin=self.origin,snapshots=self.snapshots,geometry=self.geometry,actions=self.actions,images=self.images,native=self.native,transport=n))
  dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors))
 def execute(self):
  self.setup()
  if self.a.case=='desktop':self.desktop()
  else:self.narrow()
  self.snap('terminal:before')
  self.flush()
  need(not self.errors,'no actual native source page error')
def selftest():
 import copy
 positive=negative=0
 def yes(v):
  nonlocal positive;need(v,'modeled exact physical native producer positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError):negative+=1;return
  raise AssertionError('modeled physical producer adversary accepted')
 origin='http://127.0.0.1:4444';site=dict(phase='render',file='/_astro/source.js',line=0,column=10,endLine=0,endColumn=24,call='r.render(s,c)')
 blank=dict(id='F',loaderId='B',url='about:blank');doc=dict(id='F',loaderId='L',url=origin+ROOT);ctx=dict(id=7,origin=origin,auxData=dict(isDefault=True,type='default',frameId='F'))
 script=dict(scriptId='S',url=origin+site['file'],isModule=True,executionContextId=7,executionContextAuxData=ctx['auxData'],hash='hash')
 n=dict(frameEvents=[],frameCache=None,frameCacheOrdinal=None,framePending=False,contexts=[],liveContexts={},scripts=[],active={'bp':site})
 navigation_receipt(n,'initialTree',dict(frameTree=dict(frame=blank)));navigation_receipt(n,'Page.frameNavigated',dict(frame=doc));navigation_receipt(n,'Runtime.executionContextCreated',dict(context=ctx));navigation_receipt(n,'Debugger.scriptParsed',script);n['scripts'].append(script)
 e=dict(reason='other',hitBreakpoints=['bp'],callFrames=[dict(callFrameId='frame',location=dict(scriptId='S',lineNumber=0,columnNumber=10))])
 yes(physical_breakpoint(n,e,origin)[0]=='bp')
 for bad in (dict(e,hitBreakpoints=[]),dict(e,hitBreakpoints=['foreign']),dict(e,callFrames=[]),dict(e,callFrames=[dict(e['callFrames'][0],location=dict(scriptId='S',lineNumber=0,columnNumber=24))]),dict(e,callFrames=[dict(e['callFrames'][0],location=dict(scriptId='S',lineNumber=1,columnNumber=10))]),dict(e,callFrames=[dict(e['callFrames'][0],location=dict(scriptId='foreign',lineNumber=0,columnNumber=10))])):no(lambda bad=bad:physical_breakpoint(n,bad,origin))
 for kind,params in [('Runtime.executionContextsCleared',{}),('Page.frameStartedLoading',dict(frameId='F')),('Page.frameNavigated',dict(frame=dict(doc,loaderId='foreign')))]:
  b=copy.deepcopy(n);navigation_receipt(b,kind,params);no(lambda b=b:physical_breakpoint(b,e,origin))
 # Native script bytes wrapper must be a parsed standalone IIFE, not a
 # malformed expression around a trailing semicolon as earlier stations.
 runtime=(HERE/'runtime.js').read_bytes();subprocess.run(['node','--check',str(HERE/'runtime.js')],check=True,capture_output=True);yes(runtime.startswith(b'(function(){')and runtime.rstrip().endswith(b'})();'))

 model=r"""import * as T from 'three';
import {makePhysical,PHYSICAL_VIEWS}from './src/lib/equipment/03-01/physical-detail.mjs';
import {createHash}from 'node:crypto';import assert from 'node:assert/strict';
globalThis.window=globalThis;const listeners={};globalThis.addEventListener=(name,fn)=>{(listeners[name]??=[]).push(fn)};globalThis.scrollX=0;globalThis.scrollY=0;globalThis.location={href:'http://127.0.0.1:4444/simulations/equipment/03-01/review/'};
class St{getItem(){return null}setItem(){}removeItem(){}clear(){}}globalThis.Storage=St;globalThis.localStorage=new St();
globalThis.PointerEvent=class{};globalThis.WheelEvent=class{};globalThis.KeyboardEvent=class{};globalThis.HTMLSelectElement=class{};
class NativeElement{constructor(box){this._nativeRect=box}getBoundingClientRect(){if(!(this instanceof NativeElement))throw TypeError('Illegal native Element receiver');return {...this._nativeRect}}}globalThis.Element=NativeElement;
const can=Object.assign(new NativeElement({x:0,y:0,width:255,height:460,right:255,bottom:460}),{id:'bjd-canvas',getRootNode(){return document},isConnected:true,width:255,height:460});
globalThis.document={getElementById(id){return id===can.id?can:null},documentElement:{dataset:{theme:'light'}}};can.ownerDocument=document;
class GL{constructor(){this.canvas=can;this.drawingBufferWidth=255;this.drawingBufferHeight=460;this.VIEWPORT=1;this.lost=false}isContextLost(){return this.lost}clear(){}drawElements(){}drawArrays(){}getParameter(){return [0,0,255,460]}getExtension(){return{loseContext:()=>{this.lost=true},restoreContext:()=>{this.lost=false}}}}
globalThis.WebGL2RenderingContext=GL;
const gl=new GL(),s=new T.Scene(),physical=makePhysical(T),old=new T.Group(),historical=new T.Group(),roots=new Map([['physical',physical.root],['original',old],['installed',historical]]);
s.background=new T.Color('#e8dfce');for(const [k,v]of roots){s.add(v);v.visible=k==='physical'}
let active=physical.root,asset='physical',view='physical-overview',opened=false,moving=false;
const plan=PHYSICAL_VIEWS[view],h=plan.span*Math.max(1,460/255),w=h*255/460,cam=new T.OrthographicCamera(-w/2,w/2,h/2,-h/2,.01,20);cam.position.fromArray(plan.p);cam.lookAt(...plan.t);cam.updateMatrixWorld(true);const target=new T.Vector3(...plan.t);
const renderer={isWebGLRenderer:true,domElement:can,getContext:()=>gl,getPixelRatio:()=>1,render(){gl.clear();gl.drawElements()}};
await import(process.argv[1]);const q=globalThis.__bjdPhysicalQA;
let positives=0,negatives=0;const yes=x=>{assert(x);positives++};const no=async f=>{let bad=false;try{await f()}catch{bad=true}assert(bad);negatives++};
const grant=q.bind(renderer,s,cam,roots,physical,()=>({active,asset,view,opened,moving,progress:physical.hinge.rotation.x/physical.angle,target}));yes(grant.currentCanvas&&grant.source.asset==='physical'&&grant.roots.length===3);
renderer.render(s,cam);const a=await q.geometry(true);yes(a.meshes.length===448&&a.rawGeometry===true&&a.camera.context===grant.context);
const mesh=[];active.traverse(o=>{if(o.isMesh)mesh.push(o)});
function hashAttr(attr,fmt){if(!attr)return null;const b=Buffer.alloc(attr.count*attr.itemSize*4);for(let i=0;i<attr.count;i++)for(let k=0;k<attr.itemSize;k++){const n=attr.getComponent(i,k);if(fmt==='u32')b.writeUInt32LE(n,(i*attr.itemSize+k)*4);else b.writeFloatLE(n,(i*attr.itemSize+k)*4)}return {sha:createHash('sha256').update(b).digest('hex'),bytes:b.length,raw:b.toString('base64')}}
for(let i=0;i<mesh.length;i++){const m=mesh[i],r=a.meshes[i];assert.equal(r.name,m.name);assert.equal(r.owner,physical.action(m));for(const [k,f,fmt]of [['position',m.geometry.attributes.position,'f32'],['normal',m.geometry.attributes.normal,'f32'],['uv',m.geometry.attributes.uv,'f32'],['index',m.geometry.index,'u32']]){const x=hashAttr(f,fmt);if(!x){assert.equal(r[k],null);continue}assert.equal(r[k].sha256,x.sha);assert.equal(r[k].bytes,x.bytes);assert.equal(r[k].base64,x.raw)}}yes(true);
const matrices=a.meshes.map(m=>m.matrix.slice());physical.setOpen(true);opened=true;renderer.render(s,cam);const moved=await q.geometry(false);yes(moved.meshes.length===448&&moved.meshes.some((m,i)=>JSON.stringify(m.matrix)!==JSON.stringify(matrices[i]))&&moved.meshes.every((m,i)=>m.uuid===a.meshes[i].uuid&&m.parentUUID===a.meshes[i].parentUUID&&m.position.sha256===a.meshes[i].position.sha256&&!Object.hasOwn(m.position,'base64')));
physical.setOpen(false);opened=false;renderer.render(s,cam);const restored=await q.geometry(false);yes(restored.meshes.every((m,i)=>JSON.stringify(m.matrix)===JSON.stringify(matrices[i])));
const ev=await q.evidence();yes(ev.frames.length===3&&ev.stats.draws===3&&ev.stats.clears===3&&ev.stats.bad===0&&ev.writes.length===0);
const outside=Object.assign(new NativeElement({x:0,y:0,width:320,height:844,right:320,bottom:844}),{tagName:'HTML',ownerDocument:document,isConnected:true,getRootNode:()=>document});
document.elementFromPoint=()=>outside;const wheelEvent={target:outside,isTrusted:true,clientX:2,clientY:420,deltaX:0,deltaY:32,deltaZ:0,deltaMode:0};
listeners.wheel.at(-1)(wheelEvent);scrollY=32;can._nativeRect={x:0,y:-32,width:255,height:460,right:255,bottom:428};listeners.scroll.at(-1)({isTrusted:true,target:document,currentTarget:window});
let scrolls=await q.evidence();yes(scrolls.documentWheels.length===1&&scrolls.documentScrolls.length===1&&scrolls.documentWheels[0].ordinal<scrolls.documentScrolls[0].ordinal&&scrolls.documentScrolls[0].rect.y===-32&&scrolls.documentScrolls[0].scroll[1]===32);
listeners.wheel.at(-1)({...wheelEvent,isTrusted:false});listeners.wheel.at(-1)({...wheelEvent,target:can});listeners.scroll.at(-1)({isTrusted:false,target:document,currentTarget:window});listeners.scroll.at(-1)({isTrusted:true,target:can,currentTarget:window});
scrolls=await q.evidence();yes(scrolls.documentWheels.length===1&&scrolls.documentScrolls.length===1);
await no(()=>q.bind(renderer,s,cam,roots,physical,()=>({})));await no(()=>renderer.render(new T.Scene(),cam));await no(()=>q.nativeHit(new T.Raycaster(),active,physical));
old.visible=true;await no(()=>q.geometry(false));old.visible=false;
const attr=mesh[0].geometry.attributes.position,n0=attr.getX(0);attr.setX(0,NaN);await no(()=>q.geometry(false));attr.setX(0,n0);
await no(()=>q.gl('restore'));const lose=q.gl('lose');yes(lose.context===grant.context&&lose.after===true);await no(()=>q.gl('restore'));
console.log(JSON.stringify({positive:positives,negative:negatives,meshRows:mesh.length}));
"""
 result=json.loads(subprocess.check_output(['node','--input-type=module','-e',model,(HERE/'runtime.js').as_uri()]))
 need(result==dict(positive=9,negative=7,meshRows=448),'exact actual source modeled runtime/fake GL fixture');positive+=result['positive'];negative+=result['negative']
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true')
 for key in ('case','dist','out','chrome','sites','expected','revision'):ap.add_argument('--'+key)
 a=ap.parse_args()
 if a.selftest:selftest();return
 need(all(getattr(a,k)for k in ('case','dist','out','chrome','sites','expected','revision'))and a.case in CASES,'exact physical capture arguments')
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(pathlib.Path(a.dist).resolve())));threading.Thread(target=server.serve_forever,daemon=True).start()
 q=None;error=None;t=None
 try:
  with sync_playwright()as w:
   b=w.chromium.launch(executable_path=a.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
   q=Capture(a,b,server)
   try:q.execute()
   except Exception:error=traceback.format_exc();print(error)
   # Small bounded capture families, one compact terminal persist. A
   # terminal timeout can never publish status success.
   t=q.watchdog(180,'terminal-persist-browser-driver-cleanup')
   q.persist(error or 'native capture complete; browser terminal cleanup pending')
   try:b.close();server.shutdown()
   except Exception:error=error or traceback.format_exc()
  # Never publish a null status before browser AND Playwright driver
  # context-manager cleanup returned successfully.
 except Exception:error=error or traceback.format_exc()
 finally:
  if t:t.cancel()
  if q is not None:dump(q.out/'status.json',dict(case=a.case,revision=a.revision,error=error,pageerrors=q.errors))
 if error is not None:raise SystemExit(1)
if __name__=='__main__':main()
