import argparse,base64,hashlib,http.server,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT='/simulations/equipment/01-01/review/'
DOC='cad-model'
CASES=('desktop','narrow_320','narrow_390','narrow_768')
KEY='bts_theme'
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

def native_file_selection(s,frame,path):
 path=path.resolve();need(path.is_file()and path.suffix=='.gds','actual path-backed restricted source File chosen from existing bytes');raw=path.read_bytes()
 root=s.send('DOM.getDocument',{'depth':0,'pierce':False})['root'];need(type(root.get('nodeId'))is int and root['nodeId']>0 and root.get('nodeType')==9 and root.get('documentURL')==frame['url'],'actual current native source DOM document before trusted file selection')
 query={'nodeId':root['nodeId'],'selector':'#cad-file'};nodeId=s.send('DOM.querySelector',query)['nodeId'];need(type(nodeId)is int and nodeId>0,'actual exact current source file input node');node=s.send('DOM.describeNode',{'nodeId':nodeId})['node'];attrs=node.get('attributes',[])
 need(node.get('nodeId')==nodeId and type(node.get('backendNodeId'))is int and node['backendNodeId']>0 and node.get('nodeType')==1 and node.get('nodeName')=='INPUT'and len(attrs)%2==0 and dict(zip(attrs[::2],attrs[1::2])).get('id')=='cad-file'and dict(zip(attrs[::2],attrs[1::2])).get('type')=='file','actual current source DOM file input element')
 request={'nodeId':nodeId,'files':[str(path)]};response=s.send('DOM.setFileInputFiles',request);need(response=={},'actual native CDP path-backed source File selection, no in-page synthetic DataTransfer')
 return dict(method='DOM.setFileInputFiles',frame=frame['id'],loader=frame['loaderId'],documentURL=frame['url'],root=root,query=query,node=node,request=request,response=response,file=path.name,bytes=len(raw),sha256=SHA(raw))

VISIBILITY_DEFAULTS=('--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding')
def native_target_command(session,method,params,ledger):
 row=dict(method=method,params=params,beginNs=time.monotonic_ns(),wallBeginNs=time.time_ns());ledger.append(row)
 try:
  response=session.send(method,params);row['response']=response;need(type(response)is dict,'actual native target command response');return response
 except Exception as e:
  row['error']=str(e);raise
 finally:row['wallEndNs']=time.time_ns();row['endNs']=time.monotonic_ns()
def openbox_receipt():
 display=os.environ.get('DISPLAY','');pid=os.environ.get('QA_WM_PID','');need(display and pid.isdecimal()and int(pid)>1,'actual desktop isolated Xvfb window manager process')
 os.kill(int(pid),0)
 root=subprocess.check_output(['xprop','-root','_NET_SUPPORTING_WM_CHECK'],text=True).strip();m=re.fullmatch(r'_NET_SUPPORTING_WM_CHECK\(WINDOW\): window id # (0x[0-9a-fA-F]+)',root);need(m is not None,'actual native EWMH supporting window manager root property');owner=m[1]
 own=subprocess.check_output(['xprop','-id',owner,'_NET_SUPPORTING_WM_CHECK','_NET_WM_NAME'],text=True).strip()
 need(root in own.splitlines() and re.search(r'(?m)^_NET_WM_NAME\(UTF8_STRING\) = "Openbox"$',own),'actual live Openbox EWMH manager identity on Xvfb')
 return dict(display=display,pid=int(pid),root=root,owner=owner,own=own)
def wait_native_window(browser_session,window,kind,ledger,wanted=None):
 until=time.monotonic()+6
 while True:
  q=native_target_command(browser_session,'Browser.getWindowBounds',dict(windowId=window),ledger);b=q['bounds']
  if b.get('windowState')==kind and (wanted is None or b==wanted):return b
  need(time.monotonic()<until,'native physical browser window manager did not reach requested state '+kind);time.sleep(.1)
def native_source_frame(page_session,ledger,snapshot):
 tree=native_target_command(page_session,'Page.getFrameTree',{},ledger)['frameTree'];f=tree['frame'];need(not tree.get('childFrames')and all(f[k]==snapshot[v]for k,v in (('id','frame'),('loaderId','loader'),('url','url'))),'exact native same page session current source frame loader URL');return f
def begin_native_visibility(page_session,browser_session,snapshot,r):
 url=snapshot['url']
 L=r['commands'];cmd=native_target_command(browser_session,'Browser.getBrowserCommandLine',{},L)['arguments']
 need(type(cmd)is list and all(type(a)is str for a in cmd)and all(not any(a==f or a.startswith(f+'=')for a in cmd)for f in VISIBILITY_DEFAULTS)and not any(a.startswith('--headless')for a in cmd),'actual headful native Chrome without default harness background suppression')
 src=native_target_command(page_session,'Target.getTargetInfo',{},L)['targetInfo'];target=src['targetId'];context=src['browserContextId'];f=native_source_frame(page_session,L,snapshot)
 need(type(target)is str and target and type(context)is str and context and src['type']=='page'and src['url']==url and target==f['id'],'actual current source browser target and context')
 win=native_target_command(browser_session,'Browser.getWindowForTarget',{'targetId':target},L);window=win['windowId'];bounds=win['bounds']
 need(type(window)is int and window>0 and bounds.get('windowState')=='normal'and all(type(bounds[k])is int for k in ('left','top','width','height'))and bounds['width']>0 and bounds['height']>0,'actual normal native source browser window and bounds')
 r.update(target=target,context=context,window=window,originalBounds=bounds)
 need(native_target_command(page_session,'Emulation.setFocusEmulationEnabled',{'enabled':False},L)=={},'actual remove harness-only focus emulation (not a visibility stimulus)')
 return bounds
def minimize_native_visibility(browser_session,r):
 L=r['commands'];window=r['window'];need(native_target_command(browser_session,'Browser.setWindowBounds',dict(windowId=window,bounds=dict(windowState='minimized')),L)=={},'actual native desktop window minimize request')
 r['minimizedBounds']=wait_native_window(browser_session,window,'minimized',L)
def return_native_visibility(browser_session,r):
 L=r['commands'];window=r['window'];original=r['originalBounds']
 need(native_target_command(browser_session,'Browser.setWindowBounds',dict(windowId=window,bounds=dict(windowState='normal')),L)=={},'actual native desktop window restore request')
 wait_native_window(browser_session,window,'normal',L)
 # Restore physical window dimensions independently from windowState.
 need(native_target_command(browser_session,'Browser.setWindowBounds',dict(windowId=window,bounds={k:original[k]for k in ('left','top','width','height')}),L)=={},'actual original source browser window bounds restoration')
 r['restoredBounds']=wait_native_window(browser_session,window,'normal',L,original)
def finish_native_visibility(page_session,browser_session,r,snapshot):
 L=r['commands'];q=native_target_command(page_session,'Target.getTargetInfo',{},L)['targetInfo'];f=native_source_frame(page_session,L,snapshot);need(q['targetId']==r['target']==f['id']and q['browserContextId']==r['context']and q['type']=='page'and q['url']==snapshot['url'],'actual same restored native source browser target and context')
 w=native_target_command(browser_session,'Browser.getWindowForTarget',dict(targetId=r['target']),L);need(w['windowId']==r['window']and w['bounds']==r['originalBounds'],'actual restored original physical browser window identity and normal bounds')

class Capture:
 def __init__(self,a,b,server):
  self.a=a;self.browser=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  allSites=json.load(open(a.sites));self.sites=[q for q in allSites if q['phase']in ('render','ray')];need(len(self.sites)==2 and {q['phase']for q in self.sites}=={'render','ray'},'exact two source-only compiled lexical sites')
  self.expected=json.load(open(a.expected));self.runtime=(HERE/'runtime.js').read_text()
  self.width=1440 if a.case=='desktop'else int(a.case.split('_')[1]);self.height=1000 if a.case=='desktop'else 844
  self.snapshots=[];self.geometry=[];self.actions=[];self.images=[];self.downloads=[];self.files=[];self.lifecycle=[];self.errors=[];self.native=None;self.visibilityStimulus=None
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
     getter='()=>({'+','.join(k+':'+f(k) for k in ('active','enhanced','asset','view','chosen','revision','session','loading','pressed','last'))+',target:'+f('orbit')+'.target})'
     expr='globalThis.__cadPhysicalQA.bind('+','.join([f('renderer'),f('scene'),f('camera'),getter])+')'
    else:expr='globalThis.__cadPhysicalQA.nativeHit('+','.join([site['ray'],site['active'],site['event'],site['witness']])+')'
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
  self.ready('enhanced')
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
 def ready(self,asset,pose=None):
  p=self.p;p.wait_for_function("""a=>{const q=globalThis.__cadPhysicalQA;if(!q)return false;try{const s=q.snapshot(),x=s.source;return x?.asset===a.asset&&!x.loading&&x.pressed===null&&s.controls.asset.value===a.asset&&!s.controls.asset.disabled&&s.controls.status.includes(a.asset==='enhanced'?'Original-design detailed console':a.asset==='direct'?'Exact original metric Mk I':'Exact historical installed Palace')&&!s.graphics?.nativeLost&&s.graphics?.draws>0&&s.graphics?.bad===0}catch{return false}}""",arg=dict(asset=asset),timeout=60000)
  p.evaluate('()=>document.fonts.ready.then(()=>true)');need(not self.transport['debugErrors']and len(self.transport['binds'])==1,'actual source renderer lexical grant')
 def snap(self,name):
  need(not self.transport['paused']and all(q['name']!=name for q in self.snapshots),'unique actual current source checkpoint');clock=dict(beginNs=time.monotonic_ns(),wallBeginNs=time.time_ns());q=lossless(self.p,'()=>__cadPhysicalQA.snapshot()');clock.update(wallEndNs=time.time_ns(),endNs=time.monotonic_ns());q['driverClock']=clock;n=self.transport;f=n['frameCache'];c=[x for x in n['liveContexts'].values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==f['id']]
  need(len(c)==1 and q['url']==f['url'],'exact actual current default source context');q.update(name=name,frame=f['id'],loader=f['loaderId'],executionContext=c[0]['id']);self.snapshots.append(q);return q
 def geom(self,name):
  need(all(q['name']!=name for q in self.geometry),'unique current geometry checkpoint');q=lossless(self.p,'()=>__cadPhysicalQA.geometry()');q['name']=name;self.geometry.append(q);return q
 def brack(self,kind,name,fn,extra=None,geometry=False):
  a=self.snap(name+':before');v=fn();self.p.wait_for_timeout(100);z=self.snap(name+':after');row=dict(kind=kind,name=name,before=a['name'],after=z['name'],**(extra or {}))
  if v is not None:row['result']=v
  if geometry:row['geometry']=self.geom(name+':geometry')['name']
  self.actions.append(row);return a,z,row
 def theme(self,target,name):
  p=self.p;old=p.locator('html').get_attribute('data-theme')
  if old==target:return
  a,z,row=self.brack('theme',name,lambda:p.locator('#themeToggle').click(),dict(target=target));need(z['theme']==target and a['theme']!=target,'actual trusted native site theme')
 def view(self,name,tag):
  p=self.p;button=p.locator('#cad-view-'+name);need(button.is_visible()and button.is_enabled(),'actual current source named view')
  a,z,row=self.brack('view',tag,lambda:button.click(),dict(target=name));need(z['source']['view']==name,'actual source named camera after native button')
 def asset(self,target,name):
  l=self.p.locator('#cad-asset');old=l.input_value();need(old!=target,'distinct actual source asset')
  ix=['enhanced','direct','history'].index(target);prev=['enhanced','direct','history'].index(old);key='Home'if ix==0 else'End'if ix==2 else'ArrowDown'if prev==0 else'ArrowUp'
  def f():l.focus();l.press(key);self.ready(target)
  a,z,row=self.brack('asset',name,f,dict(target=target,key=key),True);need(z['source']['asset']==target and z['controls']['asset']['value']==target and not z['controls']['asset']['disabled'],'actual committed current distinct source asset')
 def scroll_canvas(self):
  p=self.p;p.evaluate("()=>document.getElementById('cad-model').scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");p.wait_for_timeout(100)
  r=p.locator('#'+DOC).bounding_box();need(r is not None and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=self.width and r['y']+r['height']<=self.height,'actual centered current canvas complete CSS rectangle')
 def image(self,name):
  p=self.p;self.scroll_canvas();a=self.snap(name+':before');g=self.geom(name+':geometry')
  r=a['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(0<=clip[0]<clip[2]<=self.width and 0<=clip[1]<clip[3]<=self.height,'exact whole actual source model screenshot')
  full=name+'-viewport.png';model=name+'-model.png';data=p.screenshot(type='png',animations='allow');(self.out/full).write_bytes(data)
  with Image.open(io.BytesIO(data))as im:need(im.size==(self.width,self.height),'actual viewport screenshot');im.crop(tuple(clip)).save(self.out/model)
  z=self.snap(name+':after');need(a['camera']==z['camera'] and a['source']==z['source'] and a['writes']==z['writes'] and a['layout']['planOrdinal']==z['layout']['planOrdinal'],'stable actual source/camera/label/native draw image bracket')
  m=(self.out/model).read_bytes();self.images.append(dict(name=name,before=a['name'],after=z['name'],geometry=g['name'],full=full,model=model,clip=clip,fullBytes=len(data),fullSha=SHA(data),modelBytes=len(m),modelSha=SHA(m)))
 def button(self,control,name,held=False):
  p=self.p;b=p.locator('#cad-'+control);need(b.is_enabled(),'actual admitted source layout control')
  x=self.snap(name+':before');b.click()
  if not held:self.ready(x['source']['asset'])
  z=self.snap(name+':after');self.actions.append(dict(kind='button',name=name,before=x['name'],after=z['name'],control=control))
  return x,z
 def click_owner(self,owner,view,name,mesh,action=None,keep=False):
  if not keep:self.view(view,name+'-view')
  self.scroll_canvas();x=self.snap(name+':before');g=self.geom(name+':pre-geometry');c=x['camera'];r=c['rect'];s=x['source']
  req=dict(asset=s['asset'],pose=s['pressed'],view=view,camera=c,width=r['width'],height=r['height'],name=mesh,owner=owner,action=action)
  loc=oracle(['--locate'],req);need(loc and loc['hit'],'exact independent current source locator')
  px0=round(r['x']+loc['x']);py0=round(r['y']+loc['y']);rr=None
  for dx,dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2)]:
   px,py=px0+dx,py0+dy
   rr=oracle(['--ray'],dict(asset=s['asset'],pose=s['pressed'],view=view,camera=c,width=r['width'],height=r['height'],x=px-r['x'],y=py-r['y']))
   h=rr.get('hit')
   if h and h['name']==mesh and h['owner']==owner and h['effectiveAction']==action:break
  need(rr and rr['hit']and rr['hit']['name']==mesh and rr['hit']['owner']==owner and rr['hit']['effectiveAction']==action,'actual independent exact nearest source owner and action')
  self.p.mouse.click(px,py);self.ready(s['asset']);z=self.snap(name+':after');need(z['source']['chosen']==owner and z['source']['active']==s['active'] and not self.transport['debugErrors'],'actual trusted physical source selected exact owner')
  self.actions.append(dict(kind='ray',name=name,before=x['name'],after=z['name'],target=owner,mesh=mesh,action=action,point=[px,py],locator=loc,independentRay=rr,preGeometry=g['name'],geometry=self.geom(name+':after-geometry')['name']))
 def map_image(self,name):
  p=self.p;p.locator('#cad-map').evaluate("(e)=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");p.wait_for_timeout(100);a=self.snap(name+':before');r=a['layout']['map']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(0<=clip[0]<clip[2]<=self.width and 0<=clip[1]<clip[3]<=self.height,'actual whole source plan viewport')
  full=name+'-viewport.png';model=name+'-model.png';data=p.screenshot(type='png');(self.out/full).write_bytes(data)
  with Image.open(io.BytesIO(data))as im:need(im.size==(self.width,self.height),'exact native viewport source map');im.crop(tuple(clip)).save(self.out/model)
  z=self.snap(name+':after');need(a['source']==z['source'] and a['layout']['planOrdinal']==z['layout']['planOrdinal'],'stable actual source plan image');m=(self.out/model).read_bytes();self.images.append(dict(name=name,kind='plan',before=a['name'],after=z['name'],full=full,model=model,clip=clip,fullBytes=len(data),fullSha=SHA(data),modelBytes=len(m),modelSha=SHA(m)))
 def file_input(self,kind,name):
  p=self.p;f=p.locator('#cad-file');path=pathlib.Path(self.a.dist)/'equipment/01-01'/('example-'+kind+'.gds');raw=path.read_bytes();x=self.snap(name+':before')
  selection=native_file_selection(self.s,self.transport['frameCache'],path);p.wait_for_function("()=>document.getElementById('cad-file').value===''",timeout=15000);p.wait_for_function("async n=>{const e=await __cadPhysicalQA.evidence();return e.fileReads.some(r=>r.name===n&&Number.isInteger(r.resolvedOrdinal)&&typeof r.sha256==='string'&&!r.error)}",arg=path.name,timeout=15000);z=self.snap(name+':after')
  self.actions.append(dict(kind='file',name=name,before=x['name'],after=z['name'],target=kind,nativeSelection=selection));self.files.append(dict(name=name,file=path.name,bytes=len(raw),sha256=SHA(raw),base64=base64.b64encode(raw).decode()))
 def invalid_file(self):
  name='invalid-file';p=self.p;f=p.locator('#cad-file');raw=b'invalid restricted GDSII bytes';x=self.snap(name+':before');path=self.out/'native-inputs'/'invalid.gds';path.parent.mkdir(parents=True,exist_ok=True);path.write_bytes(raw);selection=native_file_selection(self.s,self.transport['frameCache'],path);p.wait_for_function("()=>document.getElementById('cad-file').value===''",timeout=15000);p.wait_for_function("async n=>{const e=await __cadPhysicalQA.evidence();return e.fileReads.some(r=>r.name===n&&Number.isInteger(r.resolvedOrdinal)&&typeof r.sha256==='string'&&!r.error)}",arg=path.name,timeout=15000);z=self.snap(name+':after')
  need(z['source']['layout']==x['source']['layout'] and z['source']['layoutRevision']==x['source']['layoutRevision'] and 'Invalid GDSII' in z['controls']['layoutStatus'],'actual malformed native file rejected without source session change')
  self.actions.append(dict(kind='invalidFile',name=name,before=x['name'],after=z['name'],nativeSelection=selection));self.files.append(dict(name=name,file='invalid.gds',bytes=len(raw),sha256=SHA(raw),base64=base64.b64encode(raw).decode()))
 def stale_file(self):
  name='stale-file';p=self.p;f=p.locator('#cad-file');path=pathlib.Path(self.a.dist)/'equipment/01-01/example-open.gds';raw=path.read_bytes();x=self.snap(name+':before');gate=lossless(p,'n=>__cadPhysicalQA.holdFile(n)',path.name);selection=native_file_selection(self.s,self.transport['frameCache'],path);p.wait_for_function("()=>__cadPhysicalQA.fileGateStatus()?.resolved===true",timeout=15000);y=self.snap(name+':held')
  self.button('reset','stale-file-reset');release=lossless(p,'()=>__cadPhysicalQA.releaseFile()');p.wait_for_timeout(250);p.wait_for_function("async n=>{const e=await __cadPhysicalQA.evidence();return e.fileReads.some(r=>r.name===n&&Number.isInteger(r.resolvedOrdinal)&&typeof r.sha256==='string'&&!r.error)}",arg=path.name,timeout=15000);z=self.snap(name+':after');self.actions.append(dict(kind='staleFile',name=name,before=x['name'],held=y['name'],after=z['name'],gate=gate,release=release,nativeSelection=selection));self.files.append(dict(name=name,file=path.name,bytes=len(raw),sha256=SHA(raw),base64=base64.b64encode(raw).decode()))
 def download(self,control,name):
  p=self.p;x=self.snap(name+':before')
  with p.expect_download(timeout=15000)as d:p.locator('#cad-'+control).click()
  v=d.value;path=self.out/(name+'-'+v.suggested_filename);v.save_as(path);raw=path.read_bytes();p.wait_for_timeout(1100);z=self.snap(name+':after');row=dict(name=name,control=control,before=x['name'],after=z['name'],file=path.name,suggestedFilename=v.suggested_filename,url=v.url,bytes=len(raw),sha256=SHA(raw));self.downloads.append(row);self.actions.append(dict(kind='download',**row))
 def camera_input(self,kind,name,vertical=False):
  self.scroll_canvas();x=self.snap(name+':before');r=x['camera']['rect'];px=round(r['x']+r['width']*.48);py=round(r['y']+r['height']*.48);m=self.p.mouse;m.move(px,py)
  if kind=='wheel':m.wheel(0,-160);motion=dict(point=[px,py],delta=[0,-160])
  else:
   end=[px,py-round(r['height']*(22.8104/360))]if vertical else[px+32,py+20];m.down();m.move(*end,steps=5);m.up();motion=dict(point=[px,py],end=end,steps=5)
  self.p.wait_for_timeout(100);z=self.snap(name+':after');need((x['camera']['matrix']!=z['camera']['matrix']or x['camera']['projection']!=z['camera']['projection'])and x['source']['active']==z['source']['active'],'actual native perspective orbit or wheel camera change');self.actions.append(dict(kind=kind,name=name,before=x['name'],after=z['name'],**motion))
 def zero(self):
  p=self.p;self.scroll_canvas();x=self.snap('zero:before');style=x['layout']['canvas']['inline']['attribute']
  p.locator('#'+DOC).evaluate("(c)=>{c.style.setProperty('height','0px','important')}")
  p.wait_for_function("()=>{const q=__cadPhysicalQA.snapshot();return q.layout.canvas.rect.height===0&&q.controls.asset.disabled}",timeout=15000)
  y=self.snap('zero:held');p.locator('#'+DOC).evaluate("(c,s)=>{if(s===null)c.removeAttribute('style');else c.setAttribute('style',s)}",style)
  self.ready('enhanced');self.scroll_canvas();z=self.snap('zero:after');need(z['layout']['canvas']['inline']['attribute']==style and y['graphics']['draws']==x['graphics']['draws'] and z['graphics']['draws']>y['graphics']['draws'],'actual zero-sized source holds draw and preserves style custody')
  self.actions.append(dict(kind='zero',name='zero',before=x['name'],held=y['name'],after=z['name'],originalStyle=style))
 def gl(self):
  p=self.p;self.scroll_canvas();x=self.snap('gl-loss:before');g=lossless(p,'()=>__cadPhysicalQA.gl("lose")')
  p.wait_for_function("""()=>{const s=__cadPhysicalQA.snapshot();return s.graphics.nativeLost&&s.controls.status.includes('Graphics held')}""",timeout=15000)
  p.wait_for_function("""async()=>{const q=await __cadPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.trusted&&e.defaultPrevented&&e.phase===0)}""",timeout=15000)
  z=self.snap('gl-loss:after');self.actions.append(dict(kind='glLose',name='gl-loss',before=x['name'],after=z['name'],result=g,geometry=self.geom('gl-held:geometry')['name']))
  self.button('outline','held-layout-toggle',held=True);x=self.snap('gl-restore:before');g=lossless(p,'()=>__cadPhysicalQA.gl("restore")');self.ready('enhanced')
  p.wait_for_function("""async()=>{const q=await __cadPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextrestored'&&e.stage==='post-task'&&e.trusted&&e.phase===0)}""",timeout=15000)
  z=self.snap('gl-restore:after');self.actions.append(dict(kind='glRestore',name='gl-restore',before=x['name'],after=z['name'],result=g,geometry=self.geom('gl-restored:geometry')['name']))
 def hidden(self):
  p=self.p;x=self.snap('hidden:before');browserCDP=self.browser.new_browser_cdp_session()
  stimulus=dict(kind='native-openbox-window-minimize-restore',beforeOrdinal=x['ordinal'],commands=[]);self.visibilityStimulus=stimulus
  try:
   stimulus['wm']=openbox_receipt();begin_native_visibility(self.s,browserCDP,x,stimulus)
   # Disabling a harness override is not native hiding; first confirm
   # the same source document remains genuinely visible and enabled.
   prepared=self.snap('hidden:prepared');stimulus['preparedOrdinal']=prepared['ordinal'];need(prepared['hidden']is False and prepared['controls']['asset']['disabled']is False,'actual source remains visible after harness focus override disabled')
   minimize_native_visibility(browserCDP,stimulus)
   p.wait_for_function("()=>document.hidden&&document.visibilityState==='hidden'&&__cadPhysicalQA.snapshot().controls.asset.disabled",timeout=15000,polling=100)
   y=self.snap('hidden:held');stimulus['heldOrdinal']=y['ordinal'];return_native_visibility(browserCDP,stimulus)
   p.wait_for_function("()=>!document.hidden&&document.visibilityState==='visible'",timeout=15000,polling=100)
   self.ready('enhanced');finish_native_visibility(self.s,browserCDP,stimulus,x);z=self.snap('hidden:after');stimulus['afterOrdinal']=z['ordinal']
   need(x['source']['layout']==y['source']['layout']==z['source']['layout'] and x['graphics']['draws']==y['graphics']['draws'] and z['graphics']['draws']>y['graphics']['draws'],'actual hidden current source no layout change or held draw, native return redraw')
   self.actions.append(dict(kind='hidden',name='hidden',before=x['name'],held=y['name'],prepared=prepared['name'],after=z['name'],stimulus=stimulus))
  finally:browserCDP.detach()
 def early_lifecycle(self):
  # Separate actual native current document. Delay only the original source module HTTP response.
  context=self.browser.new_context(viewport={'width':self.width,'height':self.height})
  page=context.new_page();receipts=[];routes=[];native=[];cdp=context.new_cdp_session(page)
  for event in ('Page.frameNavigated','Runtime.executionContextCreated','Runtime.executionContextsCleared','Network.requestWillBeSent','Network.responseReceived','Network.loadingFailed'):
   cdp.on(event,lambda row,event=event:native.append(dict(kind=event,data=row,ordinal=len(native)+1)))
  cdp.send('Page.enable');cdp.send('Runtime.enable');cdp.send('Network.enable')
  sourceFile=next(q['file']for q in self.sites if q['phase']=='render')
  page.expose_binding('__cadLifeReceipt',lambda source,row:receipts.append(row))
  page.add_init_script(script="""(()=>{let seq=0;const native=EventTarget.prototype.addEventListener,identity=()=>({ordinal:++seq,time:performance.now(),timeOrigin:performance.timeOrigin,url:location.href});
  const output=row=>globalThis.__cadLifeReceipt(row).catch(()=>{});
  EventTarget.prototype.addEventListener=function(type,fn,opt){const result=Reflect.apply(native,this,arguments);if(this===window&&type==='pagehide'&&typeof fn==='function'&&String(new Error().stack).includes(__SOURCE_FILE__)){
    const r={...identity(),kind:'source-registration',capture:opt===true||opt?.capture===true,stack:String(new Error().stack)};output(r);
    Reflect.apply(native,window,['pagehide',e=>output({...identity(),kind:'late-pagehide',registration:r.ordinal,trusted:e.isTrusted,targetWindow:e.target===window,targetDocument:e.target===document,currentWindow:e.currentTarget===window,phase:e.eventPhase,persisted:e.persisted,assetDisabled:document.getElementById('cad-asset')?.disabled,planText:document.getElementById('cad-specimen')?.textContent,started:!!document.getElementById('cad-model')?.width&&document.getElementById('cad-status')?.textContent?.includes('Original-design detailed console')}),true])
  }return result};
  })();""".replace("__SOURCE_FILE__",json.dumps(self.origin+sourceFile)))
  def delay(route):routes.append(route)
  page.route('**/equipment/01-01/layout.mjs',delay)
  page.goto(self.origin+ROOT,wait_until='commit',timeout=30000)
  deadline=time.monotonic()+20
  while not routes or not any(r['kind']=='source-registration'for r in receipts):need(time.monotonic()<deadline,'actual early source retirement listener registered before delayed layout');page.wait_for_timeout(50)
  before=page.evaluate("()=>({url:location.href,ready:document.readyState,assetDisabled:document.getElementById('cad-asset').disabled,planText:document.getElementById('cad-specimen').textContent,status:document.getElementById('cad-status').textContent})")
  need(before['assetDisabled']and not before['planText'],'actual delayed original layout no source initialization')
  heldURL=routes[0].request.url
  page.goto('about:blank',wait_until='commit',timeout=30000)
  deadline=time.monotonic()+10
  while not any(r['kind']=='late-pagehide'for r in receipts):need(time.monotonic()<deadline,'actual native early pagehide delivered');page.wait_for_timeout(50)
  need(len(routes)==1 and len(receipts)==2,'exact one source registration and one genuine departure before source import resolves')
  self.lifecycle.append(dict(kind='earlyPagehide',before=before,heldURL=heldURL,receipts=receipts,after=page.url,native=native,sourceFile=sourceFile))
  context.close()
 def physical(self):
  self.view('whole','light-whole');self.image('light-enhanced-whole')
  self.view('crt','light-crt');self.image('light-enhanced-crt');self.map_image('light-plan-initial')
  self.click_owner('LAYER_PADS','keys','native-pads','LAYER_PADS_cap',['layer','pads']);self.image('light-enhanced-keys');self.map_image('light-plan-pads-hidden')
  self.click_owner('LAYER_TRACES','keys','native-route','LAYER_TRACES_cap',['layer','traces'])
  self.button('reset','reset-visible')
  self.click_owner('RUN_CHECK','keys','native-check','RUN_CHECK_cap',['check',None]);self.map_image('light-plan-intact-check')
  self.button('gap','disconnected-example');self.click_owner('RUN_CHECK','keys','native-open-check','RUN_CHECK_cap',['check',None]);self.map_image('light-plan-open-check')
  if self.a.case=='desktop':
   self.download('export','export-open-gds');self.download('report','export-open-report')
   self.file_input('intact','import-intact');self.button('check','check-import-intact');self.download('export','export-intact-gds')
   self.invalid_file();self.stale_file()
   self.click_owner('keyboard','keyboard','native-passive-keyboard','Keyboard seated key 2/2 W',None)
   self.view('whole','orbit-whole');self.camera_input('wheel','native-wheel');self.camera_input('drag','native-drag');self.view('whole','restore-whole')
  self.asset('direct','original-direct');self.view('whole','direct-whole');self.image('light-original-direct');self.click_owner('LAYER_PADS','keys','native-direct-passive-pads','LAYER_PADS',None)
  self.asset('history','original-history');self.view('whole','history-whole');self.image('light-original-history')
  if self.a.case=='desktop':self.click_owner('LAYER_PADS','keys','native-history-passive-pads','LAYER_PADS_cap',None)
  self.asset('enhanced','return-enhanced');self.theme('dark','site-dark');self.view('whole','dark-whole');self.image('dark-enhanced-whole')
  self.view('crt','dark-crt');self.image('dark-enhanced-crt');self.map_image('dark-plan-terminal')
  self.view('keys','dark-keys');self.image('dark-enhanced-keys')
  self.view('whole','terminal-view')
  if self.a.case=='desktop':self.zero();self.gl();self.hidden()
 def flush(self):
  self.confirm_frame();p=self.p;s=self.s;n=self.transport;p.wait_for_timeout(150);self.native=lossless(p,'()=>__cadPhysicalQA.evidence()')
  need(len(self.native['arms'])==len(self.native['raySetups'])==len(self.native['hits'])==sum(a['kind']=='ray'for a in self.actions)and not self.native['staleRayArms'],'exact one actual source native pre-method grant, real ray setup and same-event returned intersection per intended physical action');f=n['frame'];need(len(self.native['digests'])==3 and sorted(x['bytes']for x in self.native['digests'])==[175326,941188,1640400] and all(x.get('algorithm')=='SHA-256'and 'sha256'in x for x in self.native['digests']),'exact three actual original source byte digest calls')
  need(not n['paused']and not n['debugErrors']and not self.errors and not n['failures']and not n['redirects'],'exact completed native source transport no errors')
  embedded=self.expected['source']['embedded'];blobs=self.native['blobs'];need(len(embedded)==1,'exact one native source historical embedded image Blob object')
  pngs={}
  for e in embedded:
   m=[b for b in blobs if b['sha256']==e['sha256'] and b['size']==e['bytes'] and b['type']==e['mimeType'] and b['base64']==e['base64'] and b['documentURL']==f['url']];need(len(m)==1,'exact native original historical image Blob body');pngs[m[0]['blobURL']]=dict(e,prefix='source-embedded-png-')
  for b in blobs:
   if b['blobURL'] not in pngs:
    need(b['type']in ('application/octet-stream','application/json')and any(b['sha256']==d['sha256']and b['size']==d['bytes']for d in self.downloads),'exact expected native export blob')
    pngs[b['blobURL']]={'sha256':b['sha256'],'base64':b['base64'],'prefix':'source-export-blob-'}
  need(set(n['requests'])==set(n['responses'])==set(n['finished']),'all actual source native request response finish IDs')
  buffers={}
  for i,r in n['requests'].items():
   res=n['responses'][i];u=urllib.parse.urlsplit(r['url']);need(r['method']=='GET'and res['status']==200 and r['type']==res['type'] and r['loaderId']==f['loaderId']and r['frameId']==f['id'],'exact same native current source document request/response')
   if r['url'] in pngs:
    e=pngs[r['url']];path=e['prefix']+e['sha256'];expected=base64.b64decode(e['base64'])
   elif r['url']in buffers:path='source-embedded-buffer-'+SHA(buffers[r['url']]);expected=buffers[r['url']]
   else:
    need(u.scheme+'://'+u.netloc==self.origin and not u.fragment,'exact native current source local URL')
    path=u.path+'index.html'if u.path.endswith('/')else u.path;dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve();need(dst.is_relative_to(pathlib.Path(self.a.dist).resolve())and dst.is_file(),'actual exact built source path');expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   v=s.send('Network.getResponseBody',{'requestId':i});body=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(body),sha256=SHA(body),representation='base64'if v['base64Encoded']else'UTF8');need(body==expected,'exact actual native current resource bytes '+path)
   if r['url']not in pngs and r['url']not in buffers:
    out=self.out/'published'/path.lstrip('/');out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists():need(out.read_bytes()==body,'exact duplicate native source body')
    else:out.write_bytes(body)
  for bp in list(n['active']):need(s.send('Debugger.removeBreakpoint',{'breakpointId':bp})=={},'exact current native lexical breakpoint retirement');n['active'].pop(bp)
  need(not n['active']and n['activePauseOrdinal']is None and not n['paused'],'terminal native source debugger idle')
 def persist(self,error):
  n={k:v for k,v in self.transport.items()if k!='active'}
  dump(self.out/'capture.json',dict(schema='bts.cad.physical-native-capture.v1',case=self.a.case,revision=self.a.revision,viewport=[self.width,self.height],origin=self.origin,snapshots=self.snapshots,geometry=self.geometry,actions=self.actions,images=self.images,files=self.files,downloads=self.downloads,lifecycle=self.lifecycle,visibilityStimulus=self.visibilityStimulus,native=self.native,transport=n))
  dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors))
 def execute(self):
  self.setup();self.physical();self.snap('terminal:before');self.flush();
  if self.a.case=='desktop':
   timer=self.watchdog(60,'early-native-pagehide');self.early_lifecycle();timer.cancel()
  need(not self.errors,'no native current source page error')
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
 runtime=(HERE/'runtime.js').read_bytes();subprocess.run(['node','--check',str(HERE/'runtime.js')],check=True,capture_output=True);yes(runtime.startswith(b'(()=>{')and runtime.rstrip().endswith(b'})();'))

 # Actual runtime wrapper tested with Node's real native File/Blob and WebCrypto,
 # isolated mock document only. No claim of native Chromium from this fixture.
 model="""const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict');
 globalThis.window=globalThis;globalThis.location={href:'http://127.0.0.1:4444/simulations/equipment/01-01/review/'};
 globalThis.document={readyState:'loading',documentElement:{dataset:{}},querySelector:()=>null,getElementById:()=>null};const eventHooks={};globalThis.addEventListener=(t,f,c)=>{if(c===true)eventHooks[t]=f};globalThis.scrollX=globalThis.scrollY=0;globalThis.PointerEvent=class{};globalThis.KeyboardEvent=class{};globalThis.WheelEvent=class{};globalThis.HTMLSelectElement=class{};globalThis.HTMLInputElement=class{};
 globalThis.Element=class{getBoundingClientRect(){return{x:0,y:0,width:100,height:100,right:100,bottom:100}}};globalThis.HTMLCanvasElement=class{constructor(id){this.id=id;this.ownerDocument=document;this.isConnected=true;this.width=720;this.height=450}getRootNode(){return document}};const map=new HTMLCanvasElement('cad-map'),model=new HTMLCanvasElement('cad-model'),foreign=new HTMLCanvasElement('foreign');document.getElementById=id=>({[map.id]:map,[model.id]:model}[id]??null);document.elementFromPoint=()=>model;globalThis.WebGL2RenderingContext=class{constructor(canvas){this.canvas=canvas}isContextLost(){return false}texSubImage2D(...a){this.last=a;if(a[0]===-1)throw Error('native test failure');return 71}};globalThis.Storage=class{setItem(){}removeItem(){}clear(){}};globalThis.CanvasRenderingContext2D=class{fillText(){}fillRect(){}strokeRect(){}};
 vm.runInThisContext(fs.readFileSync(process.argv[1],'utf8'));const q=globalThis.__cadPhysicalQA;
 (async()=>{let positives=0,negatives=0;const yes=x=>{assert(x);positives++},no=f=>{assert.throws(f);negatives++};
 const a=q.holdFile('held.gds');yes(a.kind==='file-delay');no(()=>q.holdFile('held.gds'));no(()=>q.releaseFile());
 const other=await new File(['other'],'other.gds').arrayBuffer();yes(Buffer.from(other).toString()==='other');yes(q.fileGateStatus().readOrdinal===null);
 let delivered=false;const native=new File(['exact raw'],'held.gds').arrayBuffer().then(v=>{delivered=true;return v});
 for(let i=0;i<100&&!q.fileGateStatus().resolved;i++)await new Promise(r=>setTimeout(r,1));
 yes(q.fileGateStatus().resolved===true&&!delivered);const r=q.releaseFile();yes(r.gate===a.ordinal&&r.readOrdinal>r.gate);yes(Buffer.from(await native).toString()==='exact raw');no(()=>q.releaseFile());no(()=>q.holdFile('foreign.txt'));
 const gl=new WebGL2RenderingContext(model);yes(gl.texSubImage2D(1,2,map)===71&&gl.last[2]===map);yes(gl.texSubImage2D(1,2,foreign)===71);const otherGL=new WebGL2RenderingContext(foreign);yes(otherGL.texSubImage2D(1,2,map)===71);no(()=>gl.texSubImage2D(-1,2,map));const e=await q.evidence();yes(e.planUploads.length===2&&e.planUploads[0].args[2]==='cad-map'&&e.planUploads[0].context===e.planUploads[1].context&&e.planUploads[0].afterOrdinal>e.planUploads[0].ordinal&&e.planUploads[1].error==='Error: native test failure');yes(e.fileReads.length===2&&e.fileGates.length===2&&e.fileReads[1].sha256===require('node:crypto').createHash('sha256').update('exact raw').digest('hex'));yes(e.fileGates[0].nativeResolved.ordinal<e.fileGates[0].delivered.ordinal&&e.fileGates[1].ordinal<e.fileGates[0].delivered.ordinal);
 const V=(...a)=>({toArray:()=>a.slice(),clone:()=>V(...a),isVector3:true}),M={elements:[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]},scene={isScene:true,uuid:'scene'},root={uuid:'active',parent:scene,visible:true,children:[]};
 const child=(name,id)=>({name,uuid:id,parent:root,visible:true,worldToLocal:v=>v});const c1=child('PADS','p1'),c2=child('TRACES','p2');root.children=[c1,c2];const active={root,owners:new Map([[c1,'LAYER_PADS'],[c2,'LAYER_TRACES']]),controls:new Map()},x={active,enhanced:active,asset:'enhanced',view:'keys',chosen:'desk',pressed:null,loading:false,revision:1,session:{serial:0,current:{},example:'intact'},target:V(0,0,0),last:null};
 const cam={isPerspectiveCamera:true,uuid:'cam',matrixWorld:M,projectionMatrix:M,projectionMatrixInverse:M,position:V(0,0,1),fov:36,aspect:1,near:.003,far:12,zoom:1};const renderer={isWebGLRenderer:true,domElement:model,getContext:()=>gl,getPixelRatio:()=>1,render(){return 7}};q.bind(renderer,scene,cam,()=>x);
 const makeEvent=(px,id)=>{const v=Object.assign(new PointerEvent,{type:'pointerup',isTrusted:true,currentTarget:model,target:model,eventPhase:2,button:0,buttons:0,isPrimary:true,pointerId:id,pointerType:'mouse',clientX:px,clientY:50,defaultPrevented:false});eventHooks.pointerup(v);return v};
 const witness={active:'active',asset:'enhanced',view:'keys',chosen:'desk',revision:1,layoutRevision:0,loading:false,pressed:null,matrix:M.elements,projection:M.elements,box:{x:0,y:0,width:100,height:100}};
 const ndc=x=>({isVector2:true,x,y:0,toArray:()=>[x,0]});
 class Ray{constructor(){this.ray={origin:V(99,99,99),direction:V(0,0,99)};this.target=c1}setFromCamera(v,c){this.ray.origin=V(0,0,1);this.ray.direction=V(v.x,0,-1);return 'native setup result'}intersectObject(a,b){return [{object:this.target,faceIndex:3,distance:1,point:V(1,2,3),uv:V(.1,.2)}]}}
 const ray=new Ray();let ev=makeEvent(25,1);const arm=q.nativeHit(ray,root,ev,witness);yes(arm.site==='witness-box-before-ray-methods'&&!Object.hasOwn(arm,'origin'));no(()=>q.nativeHit(ray,root,ev,witness));yes(ray.setFromCamera(ndc(-.5),cam)==='native setup result'&&ray.setFromCamera===Ray.prototype.setFromCamera);yes(ray.intersectObject(root,true)[0].object===c1&&ray.intersectObject===Ray.prototype.intersectObject);
 ev=makeEvent(75,2);ray.target=c2;const arm2=q.nativeHit(ray,root,ev,witness);ray.setFromCamera(ndc(.5),cam);ray.intersectObject(root,true);let r0=await q.evidence();yes(r0.arms.length===2&&r0.raySetups.length===2&&r0.hits.length===2&&r0.hits[0].armOrdinal===arm.ordinal&&r0.hits[0].hit.name==='PADS'&&r0.hits[1].armOrdinal===arm2.ordinal&&r0.hits[1].hit.name==='TRACES'&&r0.hits[1].direction[0]===.5&&r0.hits[0].direction[0]===-.5&&r0.hits[1].setupOrdinal===r0.raySetups[1].ordinal&&r0.raySetups[1].afterOrdinal<r0.hits[1].ordinal);
 ev=makeEvent(25,3);q.nativeHit(ray,root,ev,witness);no(()=>ray.setFromCamera(ndc(.5),cam));yes(ray.setFromCamera===Ray.prototype.setFromCamera&&ray.intersectObject===Ray.prototype.intersectObject);
 ev=makeEvent(25,4);q.nativeHit(ray,root,ev,witness);no(()=>ray.intersectObject(root,true));yes(ray.setFromCamera===Ray.prototype.setFromCamera&&ray.intersectObject===Ray.prototype.intersectObject);
 ev=makeEvent(25,5);q.nativeHit(ray,root,ev,witness);await new Promise(r=>setTimeout(r,10));r0=await q.evidence();yes(r0.staleRayArms.length===3&&ray.setFromCamera===Ray.prototype.setFromCamera&&ray.intersectObject===Ray.prototype.intersectObject&&r0.hits.length===2);
 ev=makeEvent(75,6);q.nativeHit(ray,root,ev,witness);ray.setFromCamera(ndc(.5),cam);ray.intersectObject(root,true);r0=await q.evidence();yes(r0.hits.length===3&&r0.hits[2].eventToken!==r0.hits[1].eventToken&&r0.hits[2].hit.name==='TRACES'&&r0.hits[2].armOrdinal===r0.arms.at(-1).ordinal);
 console.log(JSON.stringify({positives,negatives}))})().catch(e=>{console.error(e);process.exit(1)});
 """
 z=json.loads(subprocess.check_output(['node','-e',model,str(HERE/'runtime.js')]))
 positive+=z['positives'];negative+=z['negatives']
 # Native path-backed File chooser must target exact current DOM document/node,
 # and preserve actual CDP request/return. This is a modeled transport, not Chromium.
 import tempfile
 class NativeDOM:
  def __init__(self,mode=None):self.calls=[];self.mode=mode
  def send(self,k,a):
   self.calls.append((k,a))
   if k=='DOM.getDocument':return {'root':{'nodeId':1,'nodeType':9,'documentURL':doc['url']if self.mode!='foreign'else origin+'/foreign'}}
   if k=='DOM.querySelector':return {'nodeId':2 if self.mode!='missing'else 0}
   if k=='DOM.describeNode':return {'node':{'nodeId':2,'backendNodeId':3,'nodeType':1,'nodeName':'INPUT','attributes':['id','cad-file','type','file'if self.mode!='wrong'else 'text']}}
   if k=='DOM.setFileInputFiles':return {}if self.mode!='failed'else {'unexpected':True}
   raise AssertionError(k)
 with tempfile.TemporaryDirectory()as tmp:
  f=pathlib.Path(tmp)/'example-intact.gds';f.write_bytes(b'native file test');s=NativeDOM();q=native_file_selection(s,doc,f)
  yes(q['request']=={'nodeId':2,'files':[str(f.resolve())]}and q['response']=={}and [k for k,_ in s.calls]==['DOM.getDocument','DOM.querySelector','DOM.describeNode','DOM.setFileInputFiles']and q['sha256']==SHA(f.read_bytes()))
  for mode in ('foreign','missing','wrong','failed'):no(lambda mode=mode:native_file_selection(NativeDOM(mode),doc,f))
 # Parse the exact native early lifecycle init script actually passed by producer.
 import inspect,ast,textwrap
 tree=ast.parse(textwrap.dedent(inspect.getsource(Capture.early_lifecycle)))
 scripts=[n.value for n in ast.walk(tree) if isinstance(n,ast.Constant) and isinstance(n.value,str) and n.value.startswith('(()=>{let seq=0;')]
 need(len(scripts)==1,'exact actual lifecycle bootstrap source');v=scripts[0].replace('__SOURCE_FILE__',json.dumps(origin+site['file']))
 subprocess.run(['node','-e','new Function(process.argv[1])',v],check=True,capture_output=True);yes(v.count(origin+site['file'])==1)
 class TargetModel:
  def __init__(self,mode=None):self.mode=mode;self.bounds=dict(left=12,top=14,width=1500,height=1100,windowState='normal')
  def send(self,m,p):
   if m=='Browser.getBrowserCommandLine':return dict(arguments=['chrome','--enable-automation']+(['--disable-backgrounding-occluded-windows']if self.mode=='flags'else[]))
   if m=='Target.getTargetInfo':return dict(targetInfo=dict(targetId='source',browserContextId=''if self.mode=='context'else'CTX',type='page',url='http://127.0.0.1:1234'+ROOT))
   if m=='Page.getFrameTree':return dict(frameTree=dict(frame=dict(id='foreign'if self.mode=='frame'else'source',loaderId='L',url='http://127.0.0.1:1234'+ROOT)))
   if m=='Browser.getWindowForTarget':return dict(windowId=99 if self.mode=='window'and p else 17,bounds=dict(self.bounds))
   if m=='Emulation.setFocusEmulationEnabled':return {}
   if m=='Browser.setWindowBounds':
    state=p['bounds'].get('windowState')
    if (state=='minimized'and self.mode=='minimize')or(state=='normal'and self.mode=='restore'):return {'error':'native window transition rejected'}
    self.bounds.update(p['bounds']);return {}
   if m=='Browser.getWindowBounds':return dict(bounds=dict(self.bounds))
   raise AssertionError(m)
 def model(mode=None):
  c=TargetModel(mode);r=dict(commands=[]);url='http://127.0.0.1:1234'+ROOT
  snap=dict(url=url,frame='source',loader='L');begin_native_visibility(c,c,snap,r);minimize_native_visibility(c,r);return_native_visibility(c,r);finish_native_visibility(c,c,r,snap);return r
 r=model();yes(r['minimizedBounds']['windowState']=='minimized'and r['restoredBounds']==r['originalBounds']and len(r['commands'])==14)
 for mode in ('flags','context','minimize','restore','frame'):no(lambda mode=mode:model(mode))
 c=TargetModel();q=dict(commands=[]);url='http://127.0.0.1:1234'+ROOT;snap=dict(url=url,frame='source',loader='L');begin_native_visibility(c,c,snap,q);minimize_native_visibility(c,q);return_native_visibility(c,q);c.mode='window';no(lambda:finish_native_visibility(c,c,q,snap))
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
   b=w.chromium.launch(executable_path=a.chrome,headless=False,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'],ignore_default_args=list(VISIBILITY_DEFAULTS)if a.case=='desktop'else None)
   q=Capture(a,b,server)
   try:q.execute()
   except Exception:
    error=traceback.format_exc();print(error)
    if q.p is not None and not q.transport['paused']and q.transport['activePauseOrdinal']is None:
     partial=q.watchdog(30,'partial-native-evidence-before-driver-cleanup')
     try:q.native=lossless(q.p,'()=>__cadPhysicalQA.evidence()')
     except Exception:q.transport['partialEvidenceError']=traceback.format_exc()
     finally:partial.cancel()
    elif q.transport['paused']:q.transport['partialEvidenceError']='native source remained paused; no Page evaluation attempted'
   # Small bounded capture families, one compact terminal persist. A
   # terminal timeout can never publish status success.
   t=q.watchdog(240,'terminal-persist-browser-driver-cleanup')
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
