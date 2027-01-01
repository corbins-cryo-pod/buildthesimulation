import argparse,base64,hashlib,http.server,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT='/simulations/equipment/08-10/review/'
DOC='ult-doc-model'
CASES=('desktop','narrow_320','narrow_390','narrow_768')
KEY='bts.equipment.08-10.allocation-review.v1'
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
     getter='()=>({active:'+f('active')+',asset:'+f('asset')+',view:'+f('view')+',enhanced:'+f('enhanced')+',pressed:'+f('pressed')+',target:'+f('controls')+'.target})'
     expr='globalThis.__ultPhysicalQA.bind('+','.join([f('renderer'),f('scene'),f('camera'),f('world'),f('owners'),f('glazing'),getter])+')'
    else:expr='globalThis.__ultPhysicalQA.nativeHit('+','.join([site['ray'],site['active'],site['owners'],site['glazing']])+')'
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
  self.ready('direct')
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
  status={'direct':'Original metric GLB loaded','history':'Installed Palace geometry loaded'}[asset]
  p.wait_for_function("""a=>{const q=globalThis.__ultPhysicalQA;if(!q)return false;const s=q.snapshot();return s.source?.asset===a.asset&&s.controls.asset.value===a.asset&&!s.controls.asset.disabled&&s.controls.status.includes(a.status)&&!s.graphics?.nativeLost&&s.graphics?.draws>0&&s.graphics?.bad===0}""",arg=dict(asset=asset,status=status),timeout=60000)
  p.evaluate("""()=>document.fonts.load('bold 32px "Twentieth Century"').then(()=>document.fonts.ready).then(()=>true)""");p.wait_for_timeout(100);need(not self.transport['debugErrors']and len(self.transport['binds'])==1,'native actual source renderer lexical grant')
 def snap(self,name):
  need(not self.transport['paused']and all(q['name']!=name for q in self.snapshots),'unique actual source current checkpoint')
  q=lossless(self.p,'()=>__ultPhysicalQA.snapshot()');n=self.transport;f=n['frameCache'];c=[x for x in n['liveContexts'].values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==f['id']]
  need(len(c)==1 and q['url']==f['url'],'exact source current active default context')
  q.update(name=name,frame=f['id'],loader=f['loaderId'],executionContext=c[0]['id']);self.snapshots.append(q);return q
 def geom(self,name,raw=False):
  need(all(q['name']!=name for q in self.geometry),'unique current geometry checkpoint')
  q=lossless(self.p,'a=>__ultPhysicalQA.geometry(a)',raw);q['name']=name;self.geometry.append(q);return q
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
  p=self.p;button=p.locator('#ult-doc-views button[data-view="'+name+'"]');need(button.is_visible()and button.is_enabled(),'actual current visible source named view')
  a,z,row=self.brack('view',tag,lambda:button.click(),dict(target=name))
  need(z['source']['view']==name,'actual lexical source named camera view')
 def select_part(self,target,name):
  p=self.p;l=p.locator('#ult-doc-part')
  old=l.input_value();options=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');need(target in options and old in options,'exact current source owner option')
  if old==target:return
  aidx=options.index(old);bidx=options.index(target);keys=['ArrowDown']*(bidx-aidx)if bidx>aidx else ['ArrowUp']*(aidx-bidx)
  # Home/End can directly reach either end with one genuine native key event.
  if bidx==0:keys=['Home']
  elif bidx==len(options)-1:keys=['End']
  progression=[]
  def f():
   l.focus()
   for k in keys:l.press(k);progression.append(l.input_value())
   return progression
  a,z,row=self.brack('part',name,f,dict(target=target,keys=keys))
  need(z['controls']['part']['value']==target and progression[-1]==target,'actual source selected owner via trusted keyboard')
 def asset(self,target,name):
  p=self.p;l=p.locator('#ult-doc-asset-mode');old=l.input_value();need(old!=target,'distinct native source asset')
  key='Home'if target=='direct'else'End'
  immediate={}
  def f():
   l.focus();l.press(key);immediate.update(lossless(p,'()=>__ultPhysicalQA.snapshot()'));self.ready(target);return immediate
  a,z,row=self.brack('asset',name,f,dict(target=target,key=key),geometry=True)
  need(z['source']['asset']==target and z['controls']['asset']['value']==target and not z['controls']['asset']['disabled'],'actual committed source asset after async readiness')
 def preview(self,control,name):
  p=self.p;a,z,row=self.brack('preview',name,lambda:p.locator('#ult-doc-'+control+'-preview').click(),dict(control=control),geometry=True)
  need(a['source']['asset']==z['source']['asset'],'exact same active source asset during dry pose')
 def scroll_canvas(self):
  self.p.locator('#'+DOC).scroll_into_view_if_needed();self.p.wait_for_timeout(60)
 def image(self,name,raw=False):
  p=self.p;self.scroll_canvas();a=self.snap(name+':before');g=self.geom(name+':geometry',raw)
  r=a['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])]
  need(0<=clip[0]<clip[2]<=self.width and 0<=clip[1]<clip[3]<=self.height,'exact whole current source canvas within native viewport')
  full=name+'-viewport.png';model=name+'-model.png';data=p.screenshot(type='png',animations='allow');(self.out/full).write_bytes(data)
  with Image.open(io.BytesIO(data))as im:
   need(im.size==(self.width,self.height),'actual native viewport screenshot dimensions');im.crop(tuple(clip)).save(self.out/model)
  z=self.snap(name+':after');need(a['camera']==z['camera'] and a['source']==z['source'] and a['raw']==z['raw']and a['writes']==z['writes'],'unchanged actual source model/camera/custody across native screenshot')
  b=(self.out/model).read_bytes()
  self.images.append(dict(name=name,before=a['name'],after=z['name'],geometry=g['name'],full=full,model=model,clip=clip,fullBytes=len(data),fullSha=SHA(data),modelBytes=len(b),modelSha=SHA(b)))
 def click_owner(self,target,view,name):
  self.view(view,name+'-view');self.scroll_canvas();a=self.snap(name+':before');c=a['camera'];r=c['rect'];x=a['source'];need(x['asset']=='direct'and x['enhanced']and x['pressed']is None,'actual enhanced source pointer target')
  loc=oracle(['--locate','direct',view,target,r['width'],r['height'],1])
  px0=round(r['x']+loc['x']);py0=round(r['y']+loc['y']);rr=None
  for px,py in [(px0+dx,py0+dy)for dx in (0,1,-1,2,-2)for dy in (0,1,-1,2,-2)]:
   rr=oracle(['--ray'],dict(asset='direct',pose=[True,None],camera=c,x=px-r['x'],y=py-r['y'],width=r['width'],height=r['height']))
   if rr['hit']and rr['hit']['owner']==target:break
  need(rr and rr['hit']and rr['hit']['owner']==target,'independent exact source foreground owner at actual native screen point')
  self.p.mouse.click(px,py);self.p.wait_for_timeout(45);z=self.snap(name+':after')
  need(z['controls']['part']['value']==target and not self.transport['debugErrors'],'actual native pointer selected source part')
  self.actions.append(dict(kind='ray',name=name,before=a['name'],after=z['name'],target=target,point=[px,py],locator=loc,independentRay=rr,geometry=self.geom(name+':geometry')['name']))
 def camera_input(self,kind,name):
  self.scroll_canvas();a=self.snap(name+':before');r=a['camera']['rect'];x=round(r['x']+r['width']*.48);y=round(r['y']+r['height']*.48);m=self.p.mouse
  m.move(x,y)
  if kind=='wheel':m.wheel(0,-160);motion=dict(point=[x,y],delta=[0,-160])
  else:
   end=[x+42,y+26];m.down();m.move(*end,steps=6);m.up();motion=dict(point=[x,y],end=end,steps=6)
  self.p.wait_for_timeout(80);z=self.snap(name+':after');need(a['camera']['matrix']!=z['camera']['matrix'] and a['source']['active']==z['source']['active'],'actual trusted source camera change')
  self.actions.append(dict(kind=kind,name=name,before=a['name'],after=z['name'],**motion))
 def gl(self):
  p=self.p
  a=self.snap('gl-loss:before');g=lossless(p,'()=>__ultPhysicalQA.gl("lose")');p.wait_for_function("""()=>{const s=__ultPhysicalQA.snapshot();return s.graphics.nativeLost&&s.controls.status.includes('Graphics held')}""",timeout=15000)
  p.wait_for_function("""async()=>{const q=await __ultPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.trusted&&e.defaultPrevented)}""",timeout=15000)
  z=self.snap('gl-loss:after');self.actions.append(dict(kind='glLose',name='gl-loss',before=a['name'],after=z['name'],result=g,geometry=self.geom('gl-held:geometry')['name']))
  button=p.locator('#ult-doc-key-preview');need(button.is_disabled(),'native loss disabled visual key');button.scroll_into_view_if_needed();box=button.bounding_box();need(box,'visible disabled control')
  self.brack('glBlocked','gl-blocked-preview',lambda:p.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2),geometry=True)
  b=self.snap('gl-restore:before');r=lossless(p,'()=>__ultPhysicalQA.gl("restore")');self.ready('direct')
  p.wait_for_function("""async()=>{const q=await __ultPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextrestored'&&e.stage==='post-task'&&e.trusted)}""",timeout=15000)
  e=self.snap('gl-restore:after');self.actions.append(dict(kind='glRestore',name='gl-restore',before=b['name'],after=e['name'],result=r,geometry=self.geom('gl-restored:geometry')['name']))
 def desktop(self):
  self.view('whole','light-whole-view');self.image('light-enhanced-whole',True)
  self.click_owner('58','front','native-f1');self.image('light-f1-rest')
  self.preview('key','f1-press');self.image('light-f1-press');self.preview('key','f1-release');self.image('light-f1-release')
  self.click_owner('0','pedal','native-pedal');self.image('light-pedal-rest');self.preview('key','pedal-press');self.image('light-pedal-press');self.preview('key','pedal-release');self.image('light-pedal-release')
  self.view('rear','light-rear-view');self.image('light-enhanced-rear')
  self.view('accessory','light-accessory-view');self.image('light-enhanced-accessory')
  self.view('whole','wheel-whole-view');self.camera_input('wheel','native-wheel');self.camera_input('drag','native-drag');self.view('whole','restore-named-camera')
  self.preview('exterior','show-original');self.image('light-original-direct',True);self.preview('exterior','restore-exterior')
  self.asset('history','old-history');self.image('light-original-history',True)
  self.view('front','history-front-view');self.image('light-history-front')
  self.view('rear','history-rear-view');self.image('light-history-rear')
  self.asset('direct','return-direct')
  # Sweep every ordered native source selector label, including hidden legacy-only parts.
  self.sweep('direct')
  self.asset('history','sweep-history');self.sweep('history');self.asset('direct','return-from-sweep')
  self.theme('dark','site-dark')
  for v in ('whole','front','rear','accessory','pedal'):
   self.view(v,'dark-'+v+'-view');self.image('dark-enhanced-'+v)
  self.select_part('58','gl-f1-select');self.gl()
 def sweep(self,asset):
  l=self.p.locator('#ult-doc-part');options=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');need(l.input_value()==options[0],'initial exact source selector roster')
  for i,v in enumerate(options[1:],1):self.select_part(v,'sweep-'+asset+'-'+str(i))
 def narrow(self):
  for theme in ('light','dark'):
   self.theme(theme,'site-'+theme)
   for view,owner in [('whole','29'),('front','58'),('rear','72'),('pedal','0')]:
    self.select_part(owner,theme+'-'+view+'-select')
    self.view(view,theme+'-'+view+'-view');self.image(theme+'-enhanced-'+view,theme=='light'and view=='whole')
  self.preview('exterior','show-original');self.image('dark-original-direct',True);self.preview('exterior','restore-exterior')
  self.asset('history','old-history');self.image('dark-original-history',True);self.asset('direct','return-direct')
 def flush(self):
  self.confirm_frame();p=self.p;s=self.s;n=self.transport
  p.wait_for_timeout(150);self.native=lossless(p,'()=>__ultPhysicalQA.evidence()')
  f=n['frame'];need(not n['paused']and not n['debugErrors']and not self.errors and not n['failures']and not n['redirects'],'exact completed native current source transport; no error/redirect')
  need(set(n['requests'])==set(n['responses'])==set(n['finished']),'exact all actual response/finish receipts')
  for i,r in n['requests'].items():
   res=n['responses'][i];u=urllib.parse.urlsplit(r['url']);need(r['method']=='GET'and res['status']==200 and r['loaderId']==f['loaderId']and r['frameId']==f['id'],'exact current native owned request response')
   need(not r['url'].startswith('blob:')and u.scheme+'://'+u.netloc==self.origin and not u.fragment,'exact same-origin actual source resource; original assets have no embedded images')
   path=u.path+'index.html'if u.path.endswith('/')else u.path;dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
   need(dst.is_relative_to(pathlib.Path(self.a.dist).resolve())and dst.is_file(),'actual current safe built resource');expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   v=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if v['base64Encoded']else'UTF8')
   need(b==expected,'exact native HTTP response body equals current actual source build or original historical PNG')
   if not r['url'].startswith('blob:'):
    published=self.out/'published'/path.lstrip('/');published.parent.mkdir(parents=True,exist_ok=True)
    if published.exists():need(published.read_bytes()==b,'exact repeated native current published resource body')
    else:published.write_bytes(b)
  for bp in list(n['active']):need(s.send('Debugger.removeBreakpoint',{'breakpointId':bp})=={},'exact remove remaining native ray breakpoint');n['active'].pop(bp)
  need(not n['active']and n['activePauseOrdinal']is None and not n['paused'],'actual terminal source breakpoint retirement')
 def persist(self,error):
  n={k:v for k,v in self.transport.items()if k!='active'}
  dump(self.out/'capture.json',dict(schema='bts.ultimus.physical-native-capture.v1',case=self.a.case,revision=self.a.revision,viewport=[self.width,self.height],origin=self.origin,snapshots=self.snapshots,geometry=self.geometry,actions=self.actions,images=self.images,native=self.native,transport=n))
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
 expected=oracle([]);yes(expected['schema']=='bts.ultimus.physical-native-oracle.v1'and expected['triangles']==23403 and len(expected['geometry']['history'])==84)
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
