import os,argparse,base64,hashlib,http.server,io,json,math,pathlib,threading,traceback,urllib.parse,subprocess,re,time,struct,sys
from PIL import Image
from ray import locate,poster_points
ROOT='/equipment-prototypes/07-13/current/';KEY='bts.07-13.dry-fictional-inventory.v1';DOC='ls0713-model'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
PEER=b'<!doctype html><meta charset="utf-8"><title>Worthington QA peer only</title><p>Independent fictional storage peer.</p>\n'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def bootstrap_script(runtime,seed,seedEnabled):
 return '('+runtime+'\n)('+json.dumps({'key':KEY,'seed':seed,'seedEnabled':seedEnabled},ensure_ascii=True)+');'
def lossless(p,e):return json.loads(p.evaluate('async()=>JSON.stringify(await ('+e+'))'))
def dump(p,x):
 p=pathlib.Path(p);tmp=p.with_name(p.name+'.partial-'+str(threading.get_ident()));tmp.write_text(json.dumps(x,ensure_ascii=True,indent=2)+'\n');tmp.replace(p)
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
 elif kind=='Runtime.executionContextCreated':n['live'][params['context']['id']]=params['context']
 elif kind=='Runtime.executionContextDestroyed':n['live'].pop(params['executionContextId'],None)
 elif kind=='Runtime.executionContextsCleared':n['live'].clear()
 return row

def physical_pause(n,e,origin):
 # No protocol request is permitted here. A physical pause is admitted from
 # the synchronous native callback + already received current Page/Runtime
 # and Debugger metadata, never a Page command while the source is paused.
 def need(x,m):
  if not x:raise AssertionError(m)
 frames=e.get('callFrames')
 need(type(frames)is list and bool(frames) and type(frames[0])is dict,'actual native pause has a top callFrame')
 f=frames[0];loc=f.get('location')
 need(type(loc)is dict and set(loc)=={'scriptId','lineNumber','columnNumber'} and type(loc['scriptId'])is str and bool(loc['scriptId']) and type(loc['lineNumber'])is int and loc['lineNumber']>=0 and type(loc['columnNumber'])is int and loc['columnNumber']>=0,'actual native top source location has exact typed script and nonnegative coordinates')
 rows=[x for x in n['scripts']if x['scriptId']==loc['scriptId']]
 need(len(rows)==1,'actual top pause uniquely identifies a parsed script');script=rows[0]
 need(type(script['url'])is str and type(script['executionContextId'])is int and script['executionContextId']>0 and type(script['isModule'])is bool and type(script.get('executionContextAuxData'))is dict,'typed actual parsed native source owner')
 hits=e.get('hitBreakpoints');need(type(hits)is list and all(type(x)is str and x for x in hits),'actual native pause retains exact breakpoint hit list')
 if e.get('reason')=='instrumentation':
  data=e.get('data');need(type(data)is dict and set(data)=={'scriptId','url'} and type(data['scriptId'])is str and type(data['url'])is str and data['scriptId']==loc['scriptId']==script['scriptId'] and data['url']==script['url'] and hits==[],'actual beforeScriptExecution data matches physically paused top script/URL, no lexical hits')
 else:need(type(f.get('callFrameId'))is str and bool(f['callFrameId']),'actual physical lexical top callFrame identity')
 doc=n['frameCache'];frameOrdinal=n['frameCacheOrdinal'];need(type(doc)is dict and not n['framePending'] and 'parentId'not in doc and type(frameOrdinal)is int and 0<frameOrdinal<=len(n['frameEvents'])and all(type(doc.get(k))is str and doc[k]for k in ('id','loaderId','url'))and doc['url']==origin+ROOT,'actual committed current root source frame while paused')
 frameRow=n['frameEvents'][frameOrdinal-1];need(frameRow['kind']=='Page.frameNavigated'and frameRow['params']['frame']==doc,'actual native current committed root frame event')
 ctx=n['live'].get(script['executionContextId']);need(type(ctx)is dict and ctx['id']==script['executionContextId'] and ctx['origin']==origin and type(ctx.get('auxData'))is dict and ctx['auxData']==script['executionContextAuxData'] and ctx['auxData'].get('frameId')==doc['id'] and ((ctx['auxData'].get('isDefault')is True and ctx['auxData'].get('type')=='default')or(ctx['auxData'].get('isDefault')is False and ctx['auxData'].get('type')=='isolated')),'actual pause belongs to a live exact current root default or isolated native context')
 ce=[x for x in n['frameEvents']if x['kind']=='Runtime.executionContextCreated'and x['params']['context']==ctx];se=[x for x in n['frameEvents']if x['kind']=='Debugger.scriptParsed'and x['params']==script]
 need(len(ce)==len(se)==1 and frameOrdinal<ce[0]['ordinal']<se[0]['ordinal'],'actual paused script parsed after exact current root commit and live context creation, never retired source')
 return f,loc,script,ctx,doc,dict(frame=doc['id'],loader=doc['loaderId'],url=doc['url'],executionContextId=ctx['id'],frameEventOrdinal=frameOrdinal,contextEventOrdinal=ce[0]['ordinal'],scriptEventOrdinal=se[0]['ordinal'])
def pristine_blank(n):
 rows=[v for v in n['frameEvents']if v['kind']=='initialTree']
 assert len(rows)==1,'one actual native initial root tree receipt';r=rows[0];blank=r['params']['frameTree']['frame'];cache=n['frameCache']
 assert type(blank)is dict and type(cache)is dict and 'parentId'not in blank and 'parentId'not in cache and not n['framePending'] and blank['url']=='about:blank' and all(type(blank.get(k))is str and blank[k] and cache.get(k)==blank[k]for k in ('id','loaderId','url')),'exact pristine native initial root id/loader/url before font domains'
 return blank,r['ordinal']

def begin_pause(n,e,clock=time.monotonic_ns):
 prior=n['activePauseOrdinal'];frames=e.get('callFrames');top=frames[0]if type(frames)is list and frames and type(frames[0])is dict else {}
 row=dict(ordinal=len(n['pauseEvents'])+1,observedNs=clock(),reason=e.get('reason'),data=e.get('data'),hitBreakpoints=e.get('hitBreakpoints'),location=top.get('location'),frameEventOrdinal=n['frameCacheOrdinal'],previousActivePauseOrdinal=prior,resume=None)
 n['pauseEvents'].append(row);n['activePauseOrdinal']=row['ordinal'];n['paused']=True
 return row
def validate_pause_entry(n,row):
 prior=row['previousActivePauseOrdinal']
 if type(row['ordinal'])is not int or row['ordinal']<=0 or n['activePauseOrdinal']!=row['ordinal'] or n['paused'] is not True:raise AssertionError('exact current physical native pause generation')
 if prior is not None:
  if type(prior)is not int or not 0<prior<row['ordinal']:raise AssertionError('exact earlier physical pause generation')
  prev=n['pauseEvents'][prior-1]
  if prev['ordinal']!=prior or type(prev.get('resumeCallNs'))is not int or not prev['observedNs']<prev['resumeCallNs']<row['observedNs'] or 'resumedNs'in prev:raise AssertionError('new native pause may reenter only during previous native resume RPC response')
 return True
def resume_pause(n,row,send,clock=time.monotonic_ns):
 if n['activePauseOrdinal']!=row['ordinal'] or n['paused'] is not True or 'resumeCallNs'in row:raise AssertionError('resume exactly one current physical native pause, never a retired generation')
 row['resumeCallNs']=clock()
 row['resume']=send('Debugger.resume')
 row['resumedNs']=clock()
 if n['activePauseOrdinal']==row['ordinal']:
  n['activePauseOrdinal']=None;n['paused']=False
 row['activePauseOrdinalAfterResume']=n['activePauseOrdinal'];row['pausedAfterResume']=n['paused']
 return row['resume']
def position_f32(mesh):
 # Exact bytes are captured by the native Float32 view, copied before
 # JSON.stringify can erase the sign bit of zero. This is an independent
 # decoder/digest check, not numeric re-encoding as a surrogate.
 q=mesh['positionF32'];position=mesh['position']
 if type(q)is not dict or type(position)is not list or type(q.get('base64'))is not str or type(q.get('sha256'))is not str or not re.fullmatch(r'[0-9a-f]{64}',q['sha256']) or set(q)!={'encoding','count','bytes','base64','sha256'} or q['encoding']!='f32le' or type(q['count'])is not int or q['count']<=0 or q['count']%3 or type(q['bytes'])is not int or q['bytes']!=q['count']*4 or len(position)!=q['count']:raise AssertionError('exact typed source native Float32 position receipt')
 data=base64.b64decode(q['base64'],validate=True)
 if len(data)!=q['bytes'] or base64.b64encode(data).decode('ascii')!=q['base64'] or SHA(data)!=q['sha256']:raise AssertionError('exact native position bitstream and independent raw digest')
 values=struct.unpack('<'+str(q['count'])+'f',data)
 if not all(type(v)in(int,float)and math.isfinite(v) and math.isfinite(x) and v==x for v,x in zip(position,values)):raise AssertionError('canonical JSON position numerics match exact finite native Float32 words')
 return data

class Handler(http.server.SimpleHTTPRequestHandler):
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def log_message(self,*args):pass
 def do_GET(self):
  if urllib.parse.urlsplit(self.path).path=='/qa-peer.html':self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  super().do_GET()
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.origin='http://127.0.0.1:'+str(server.server_port);self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True);self.dist=pathlib.Path(a.dist).resolve();self.pub=json.load(open(a.published));self.seeds=json.load(open(a.seeds));self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.pages=[];self.contexts=[];self.snapshots=[];self.scenes=[];self.rays=[];self.actions=[];self.images=[];self.roles=[];self.layouts=[];self.downloads=[];self.files=[];self.errors=[];self.focus_controls=[];self.nativeFonts=[]
  paths=[x['url']for x in self.pub['files'][ROOT+'index.html']['edges']if x['path']==ROOT+'app.mjs'and x['kind']=='script'];self.need(len(paths)==1,'exact published source module URL');self.module=self.origin+paths[0]
 def need(self,q,m):
  if not q:raise AssertionError(m)
 def context(self,width=1440,height=1000,touch=False):
  c=self.b.new_context(viewport={'width':width,'height':height},device_scale_factor=1,accept_downloads=True,has_touch=touch,color_scheme='light');self.contexts.append(c);return c
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def idle(self,p):
  s,n=self.info(p);self.need(n['paused'] is False and n['activePauseOrdinal'] is None,'no Page or document capture RPC while any physical debugger pause generation remains active');return s,n
 def frame(self,p):
  _,n=self.info(p);f=n['frameCache'];self.need(f is not None and not n['framePending']and all(isinstance(f.get(k),str)and f[k]for k in ('id','loaderId','url')),'current cached native root frame');return dict(f)
 def verify_frame_after_navigation(self,p):
  s,n=self.idle(p);f=self.frame(p);row=n['frameEvents'][n['frameCacheOrdinal']-1];self.need(row['kind']=='Page.frameNavigated'and row['params']['frame']==f,'actual top native navigated frame');queryCallNs=time.monotonic_ns();tree=s.send('Page.getFrameTree');self.idle(p);actual=tree['frameTree']['frame'];self.need(all(actual[k]==f[k]for k in ('id','loaderId','url')),'post-unpause native frame tree corroborates exact cached navigation');navigation_receipt(n,'unpausedTreeConfirm',dict(tree=tree,frameEventOrdinal=row['ordinal'],queryCallNs=queryCallNs));return f
 def pause_context(self,p,script):
  _,n=self.info(p);self.need(n['paused']and script['url']==self.module and script['isModule']is True,'current paused native source script');doc=self.frame(p);frameOrdinal=n['frameCacheOrdinal'];frameRow=n['frameEvents'][frameOrdinal-1];arm=n['armFrame'];self.need(arm is not None and frameRow['kind']=='Page.frameNavigated'and frameRow['params']['frame']==doc and doc['id']==arm['id']and doc['loaderId']!=arm['loaderId']and frameOrdinal>arm['navigationOrdinal']and doc['url']==self.origin+ROOT,'exact source navigation event after current instrumentation arm')
  live=[v for v in n['live'].values()if v.get('auxData',{}).get('isDefault')is True and v['auxData'].get('frameId')==doc['id']];self.need(len(live)==1 and live[0]['id']==script['executionContextId']and live[0]['origin']==self.origin and script.get('executionContextAuxData')==live[0]['auxData'],'exact current live native default source context');ctx=live[0]
  ce=[v for v in n['frameEvents']if v['kind']=='Runtime.executionContextCreated'and v['params']['context']==ctx];se=[v for v in n['frameEvents']if v['kind']=='Debugger.scriptParsed'and v['params']==script];self.need(len(ce)==len(se)==1 and frameOrdinal<ce[0]['ordinal']<se[0]['ordinal'],'native current frame/context/script event chronology')
  return doc,ctx,dict(frameEventOrdinal=frameOrdinal,contextEventOrdinal=ce[0]['ordinal'],scriptEventOrdinal=se[0]['ordinal'])
 def arm(self,p):
  s,n=self.info(p);self.need(not n['active']and n.get('instrumentation') is None,'clean native breakpoint arm before current source navigation')
  f=self.frame(p);self.need(not n['paused']and n['activePauseOrdinal'] is None,'no instrumentation arm while debugger paused');n['armFrame']=dict(id=f['id'],loaderId=f['loaderId'],url=f['url'],frameEventOrdinal=n['frameCacheOrdinal'],navigationOrdinal=len(n['frameEvents']))
  response=s.send('Debugger.setInstrumentationBreakpoint',{'instrumentation':'beforeScriptExecution'});i=response.get('breakpointId');self.need(type(i)is str and bool(i) and response=={'breakpointId':i},'exact native current instrumentation arm response');n['instrumentation']=i
  n['debugTimeline'].append(dict(kind='arm',ordinal=len(n['debugTimeline'])+1,breakpointId=i,previousFrame=n['armFrame'],armedNs=time.monotonic_ns(),armResponse=response))
 def arm_source(self,p,e,script,ctx,doc,nav):
  s,n=self.info(p);self.need(n.get('instrumentation') and not n['active'],'actual native beforeScriptExecution app instrumentation')
  id=n['instrumentation'];response=s.send('Debugger.removeBreakpoint',{'breakpointId':id});disarmedNs=time.monotonic_ns();self.need(response=={},'exact native current instrumentation disarm response');n['instrumentation']=None
  code=s.send('Debugger.getScriptSource',{'scriptId':script['scriptId']})['scriptSource'].encode();want=self.pub['files'][ROOT+'app.mjs'];self.need((len(code),SHA(code))==(want['bytes'],want['sha256']),'actual exact app native before-execution module bytes')
  row=dict(kind='instrumentation',ordinal=len(n['debugTimeline'])+1,breakpointId=id,reason=e['reason'],nativeData=e.get('data'),script=script,context=ctx,frame=doc['id'],loader=doc['loaderId'],url=doc['url'],bytes=len(code),sha256=SHA(code),locations=[],disarmedNs=disarmedNs,disarmResponse=response,**nav)
  n['debugTimeline'].append(row)
  for site in self.pub['sites']:
   if site['kind']not in ('bind','ray','fileRead','modalShow','acceptReplace'):continue
   begin=dict(scriptId=script['scriptId'],lineNumber=site['line'],columnNumber=site['column']);end=dict(scriptId=script['scriptId'],lineNumber=site['line'],columnNumber=site['endColumn']+1)
   choices=s.send('Debugger.getPossibleBreakpoints',{'start':begin,'end':end,'restrictToFunction':False})['locations'];exact=[v for v in choices if v['scriptId']==script['scriptId']and v['lineNumber']==site['line']and site['column']<=v['columnNumber']<=site['endColumn']]
   self.need(bool(exact),'actual executable exact lexical breakpoint '+site['kind']);selected=min(exact,key=lambda v:v['columnNumber']);location={k:selected[k]for k in ('scriptId','lineNumber','columnNumber')};b=s.send('Debugger.setBreakpoint',{'location':location});self.need(b['actualLocation']==location,'exact actual script-identified lexical breakpoint')
   record=dict(site=site,possible=choices,selected=selected,breakpointId=b['breakpointId'],actualLocation=b['actualLocation']);row['locations'].append(record);n['active'][b['breakpointId']]=record
 def page(self,c,label,seed=None,route=ROOT,seedEnabled=True):
  p=c.new_page();script=bootstrap_script(self.runtime,seed,seedEnabled);p.add_init_script(script);s=c.new_cdp_session(p);target=s.send('Target.getTargetInfo')['targetInfo'];n=dict(id=len(self.pages),label=label,origin=self.origin,bootstrapConfig=dict(seed=seed,seedEnabled=seedEnabled,scriptSHA256=SHA(script.encode()),scriptBytes=len(script.encode())),targetId=target['targetId'],browserContextId=target['browserContextId'],requests={},responses={},finished={},failures=[],redirects=[],network=[],bodies={},documents=[],live={},scripts=[],active={},instrumentation=None,debugTimeline=[],bindings=[],hits=[],fileScopes=[],modalScopes=[],acceptScopes=[],debugErrors=[],pagehide=[],frameEvents=[],frameCache=None,frameCacheOrdinal=None,framePending=False,armFrame=None,paused=False,activePauseOrdinal=None,pauseEvents=[]);self.pages.append((p,s,n))
  for method in ('Page.frameNavigated','Page.frameStartedLoading','Page.frameDetached','Page.navigatedWithinDocument'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Page.enable');initial=s.send('Page.getFrameTree');self.need(initial['frameTree']['frame']['url']=='about:blank','exact pristine root native initial tree before debugger enable');navigation_receipt(n,'initialTree',initial)
  s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  for method in ('Runtime.executionContextCreated','Runtime.executionContextDestroyed','Runtime.executionContextsCleared'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Runtime.enable')
  def order(k,e):
   o=len(n['network'])+1;n['network'].append(dict(kind=k,id=e['requestId'],ordinal=o,time=e['timestamp']));return o
  def request(e):
   if 'redirectResponse'in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]=dict(url=e['request']['url'],method=e['request']['method'],loader=e.get('loaderId'),frame=e.get('frameId'),type=e.get('type'),initiator=e.get('initiator'),documentURL=e.get('documentURL'),time=e['timestamp'],ordinal=order('request',e))
  s.on('Network.requestWillBeSent',request);s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:dict(url=e['response']['url'],status=e['response']['status'],loader=e.get('loaderId'),frame=e.get('frameId'),type=e.get('type'),time=e['timestamp'],ordinal=order('response',e))}));s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:dict(time=e['timestamp'],ordinal=order('finish',e))}));s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  def parsed(e):
   q={k:e.get(k)for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')};n['scripts'].append(q);navigation_receipt(n,'Debugger.scriptParsed',q)
  s.on('Debugger.scriptParsed',parsed);s.send('Debugger.enable')
  def pause(e):
   recordPause=begin_pause(n,e)
   try:
    validate_pause_entry(n,recordPause)
    f,loc,script,physicalContext,physicalDoc,physicalReceipt=physical_pause(n,e,self.origin);recordPause.update(physicalReceipt)
    if e['reason']=='instrumentation':
     # All physical beforeScriptExecution callbacks must belong to the
     # currently armed root source navigation, not a peer or a late event.
     arm=n['armFrame'];self.need(type(n.get('instrumentation'))is str and bool(n['instrumentation']) and not n['active'] and type(arm)is dict and physicalDoc['id']==arm['id'] and physicalDoc['loaderId']!=arm['loaderId'] and physicalReceipt['frameEventOrdinal']>arm['navigationOrdinal'],'actual native instrumentation callback during current source arm only')
     # Resume unrelated native scripts, but before the exact current module
     # evaluates, install script-ID breakpoints at verified executable sites.
     if script['url']==self.module:
      doc,ctx,nav=self.pause_context(p,script);self.need(doc==physicalDoc and ctx==physicalContext and all(nav[k]==physicalReceipt[k]for k in nav),'exact physical current source instrumentation and lexical owner agree');self.arm_source(p,e,script,ctx,doc,nav)
     return
    hits=e['hitBreakpoints'];self.need(len(hits)==1 and hits[0]in n['active'],'exact actual source native breakpoint');bp=hits[0];record=n['active'][bp];site=record['site'];doc,ctx,nav=self.pause_context(p,script);self.need(doc==physicalDoc and ctx==physicalContext and all(nav[k]==physicalReceipt[k]for k in nav),'physical current lexical pause and source owner agree')
    self.need(script['url']==self.module and script['isModule'] is True and ctx['auxData']['isDefault'] is True and ctx['auxData']['frameId']==doc['id']and ctx['origin']==self.origin and loc==record['actualLocation'],'actual exact default-context script-identified source call location')
    code=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();want=self.pub['files'][site['path']];self.need((len(code),SHA(code))==(want['bytes'],want['sha256']),'actual independently rebuilt source module bytes')
    expr={'bind':'__lsQA.bind(renderer,scene,camera,rig)','ray':'__lsQA.hit(ray,rig,view)','fileRead':'__lsQA.fileScope(f,epoch,fileEpoch,a)','modalShow':'__lsQA.modalScope(dialog,epoch,fileEpoch,a,pending,raw)','acceptReplace':'__lsQA.acceptScope(p,fileEpoch,forensic)'}[site['kind']]
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':f['callFrameId'],'expression':'JSON.stringify('+expr+')','returnByValue':True,'silent':True});self.need('exceptionDetails'not in result and result['result'].get('type')=='string' and isinstance(result['result'].get('value'),str),'actual native source scope available as lossless JSON string')
    wire=result['result']['value'];binding=json.loads(wire);receipt=dict(site=site,script=script,context=ctx,location=loc,loader=doc['loaderId'],frame=doc['id'],url=doc['url'],bytes=len(code),sha256=SHA(code),binding=binding,bindingJSON=wire,breakpointId=bp,debugOrdinal=len(n['debugTimeline'])+1,**nav)
    n['debugTimeline'].append(dict(kind='pause',ordinal=receipt['debugOrdinal'],breakpointId=bp,scriptId=script['scriptId'],loader=doc['loaderId'],frame=doc['id'],location=loc,reason=e['reason'],**nav))
    if site['kind']=='bind':n['bindings'].append(receipt);n['active'].pop(bp);s.send('Debugger.removeBreakpoint',{'breakpointId':bp})
    else:n[{'ray':'hits','fileRead':'fileScopes','modalShow':'modalScopes','acceptReplace':'acceptScopes'}[site['kind']]].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:
    try:resume_pause(n,recordPause,s.send)
    except Exception as ex:recordPause['resumeError']=str(ex);n['debugErrors'].append('Debugger.resume: '+str(ex))
  s.on('Debugger.paused',pause);p.on('pageerror',lambda e:self.errors.append(dict(page=n['id'],error=str(e))));p.on('console',lambda e:n['pagehide'].append(json.loads(e.text.removeprefix('LS0713-PAGEHIDE ')))if e.text.startswith('LS0713-PAGEHIDE ')else None)
  n['fontDomains']=None
  if route==ROOT and (self.a.case=='visual'or self.a.case.startswith('narrow_')):
   blank,initialTreeOrdinal=pristine_blank(n);self.need(not n['network'],'initial source target before navigation and before native resource callbacks')
   command=[dict(method='DOM.enable',result=s.send('DOM.enable')),dict(method='CSS.enable',result=s.send('CSS.enable'))]
   self.need(not n['network']and command==[dict(method='DOM.enable',result={}),dict(method='CSS.enable',result={})],'one pre-navigation native DOM/CSS enable; no orphan source callbacks')
   n['fontDomains']=dict(targetId=n['targetId'],blankURL=blank['url'],blankFrame=blank['id'],blankLoader=blank['loaderId'],initialTreeOrdinal=initialTreeOrdinal,beforeNetwork=0,commands=command,afterNetwork=len(n['network']),navigationURL=self.origin+route)
  if route==ROOT:self.arm(p)
  self.idle(p);p.goto(self.origin+route,wait_until='load',timeout=60000);self.check_bootstrap(p);return p
 def check_bootstrap(self,p):
  s,n=self.info(p);f=self.verify_frame_after_navigation(p);ctx=[v for v in n['live'].values()if v.get('auxData',{}).get('isDefault')and v['auxData'].get('frameId')==f['id']];self.need(len(ctx)==1,'actual native bootstrap current default context');q=lossless(p,'__lsQA.evidence().bootstrap');self.need(q['url']==f['url']and q['ordinal']==1 and q['readyState']=='loading'and q['sourceRootAbsent'] is True and q['sourceCanvasAbsent'] is True,'actual synchronous pre-source bootstrap executed before DOM source');n.setdefault('bootstraps',[]).append(dict(frame=f['id'],loader=f['loaderId'],context=ctx[0],marker=q,frameEventOrdinal=n['frameCacheOrdinal'],treeConfirmOrdinal=next(v['ordinal']for v in reversed(n['frameEvents'])if v['kind']=='unpausedTreeConfirm')))
 def snap(self,p,name):
  s,n=self.idle(p);f=self.frame(p);q=lossless(p,'__lsQA.snapshot()');ctx=[v for v in n['live'].values()if v.get('auxData',{}).get('isDefault')and v['auxData'].get('frameId')==f['id']];self.need(len(ctx)==1,'exact native current execution context');q.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=ctx[0]['id'],locks=lossless(p,'navigator.locks.query()'));self.snapshots.append(q);return q
 def ready(self,p,writer=True):
  self.idle(p);w='&&__lsQA.snapshot().authority===true'if writer else'&&__lsQA.snapshot().authority===false';p.wait_for_function("()=>['ready','sealed'].includes(document.querySelector('#ls0713')?.dataset.phase)&&document.querySelector('#ls0713-model').dataset.ready==='true'"+w,timeout=45000);p.evaluate('()=>document.fonts.ready.then(()=>true)');self.need(not self.info(p)[1]['debugErrors'],'actual native source binding')
 def flush(self,p):
  s,n=self.idle(p);p.wait_for_timeout(2000 if self.downloads else 250);self.idle(p);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId']for x in n['documents']):return
  ids=[i for i,r in n['requests'].items()if r['loader']==f['loaderId']and r['frame']==f['id']]
  for i,r in n['requests'].items():
   if i not in n['bodies']and urllib.parse.urlsplit(r['url']).path in ('/favicon.ico','/favicon-16.png','/favicon-32.png'):ids.append(i)
  ids=list(dict.fromkeys(ids))
  for i in ids:
   if i in n['bodies']or i not in n['responses']:continue
   r=n['responses'][i];u=urllib.parse.urlsplit(r['url']);path=u.path+'index.html'if u.path.endswith('/')else u.path
   try:
    data=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(data['body'])if data['base64Encoded']else data['body'].encode();n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if data['base64Encoded']else'UTF8')
   except Exception as ex:n['bodies'][i]=dict(path=path,error=str(ex))
  p.evaluate('()=>__lsQA.settle()')
  for x in n['scripts']:
   if x['executionContextId']in n['live']and x['url'].startswith('blob:'+self.origin+'/')and 'bytes'not in x:
    try:b=s.send('Debugger.getScriptSource',{'scriptId':x['scriptId']})['scriptSource'].encode();x.update(bytes=len(b),sha256=SHA(b))
    except Exception as ex:x['error']=str(ex)
  terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId']);n['documents'].append(dict(frame=f,ids=ids,contexts=list(n['live'].values()),evidence=lossless(p,'__lsQA.evidence()'),terminal=terminal))
  for bp in list(n['active']):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
  if n.get('instrumentation'):s.send('Debugger.removeBreakpoint',{'breakpointId':n['instrumentation']});n['instrumentation']=None
 def reload(self,p):
  self.flush(p);self.arm(p);self.idle(p);p.reload(wait_until='load');self.check_bootstrap(p);self.ready(p)
 def click(self,p,selector):
  self.idle(p);l=p.locator(selector);self.need(l.is_enabled(),'disabled '+selector);l.click()
 def center(self,p,l):
  self.idle(p);l.evaluate("e=>e.scrollIntoView({block:'center',inline:'center',behavior:'instant'})");p.wait_for_timeout(120);b=l.bounding_box();client=p.evaluate('()=>[document.documentElement.clientWidth,innerHeight]')
  self.need(b is not None,'actual visible native owner');return b,client
 def pose(self,p,view):
  self.click(p,'#ls0713 button[data-view="'+view+'"]');self.center(p,p.locator('#'+DOC));p.wait_for_timeout(120)
 def theme(self,p,theme):
  if p.locator('html').get_attribute('data-theme')!=theme:self.click(p,'[data-theme-toggle]')
  p.wait_for_function('()=>document.documentElement.dataset.theme==='+json.dumps(theme));p.wait_for_timeout(200)
 def geometry(self,p):
  self.idle(p);g=lossless(p,'__lsQA.geometry()');self.need(type(g['meshes'])is list and bool(g['meshes']),'actual current source native mesh roster');[position_f32(m)for m in g['meshes']];f=self.frame(p);n=self.info(p)[1];g.update(id=len(self.scenes),page=n['id'],frame=f['id'],loader=f['loaderId']);self.scenes.append(g);return g
 def native(self,p,kind,phase,x,y,buttons=None):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel','move':'touchMove'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase in ('down','move')else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1 if buttons is None else buttons,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def ray(self,p,name,kind,target,action,value=None,view='desk-top',pose=True):
  if pose:self.pose(p,view)
  a=self.snap(p,name+':before');g=self.geometry(p);names=[m['name']for m in g['meshes']if target(m['owner'])];self.need(bool(names),'source owner roster for native action');hit=locate(g['camera'],g,names);self.need(0<=hit['x']<a['client'][0]and 0<=hit['y']<a['client'][1],'actual visible source ray')
  self.native(p,kind,'down',hit['x'],hit['y']);self.native(p,kind,'up',hit['x'],hit['y']);p.wait_for_timeout(100);z=self.snap(p,name+':after')
  if action in ('slot','select'):self.need(z['writes']==a['writes']+1 and json.loads(z['raw'])['events'][-1]==dict(action=action,value=value),'actual native owned inventory action')
  else:self.need(z['raw']==a['raw']and z['writes']==a['writes'],'passive/independent poster cannot write fictional inventory')
  self.rays.append(dict(name=name,pointer=kind,action=action,value=value,before=a['name'],after=z['name'],geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']));return hit
 def act(self,p,name,id,action,value=None):
  a=self.snap(p,name+':before');self.click(p,'#ls0713-'+id);p.wait_for_timeout(90);z=self.snap(p,name+':after');self.need(z['writes']==a['writes']+1 and json.loads(z['raw'])['events'][-1]==dict(action=action,value=value),'actual imported source button event '+name);self.actions.append(dict(kind='write',id='ls0713-'+id,action=action,value=value,before=a['name'],after=z['name']))
 def file(self,p,name,data):
  before=self.snap(p,name+':before');dest=self.out/name;dest.write_bytes(data.encode()if isinstance(data,str)else data)
  with p.expect_file_chooser()as d:self.click(p,'#ls0713-file')
  fc=d.value;self.need(fc.element.evaluate("e=>e===document.getElementById('ls0713-file')&&e.isConnected&&e.ownerDocument===document"),'actual owned native chooser');fc.set_files(str(dest.resolve()));p.wait_for_timeout(180);z=self.snap(p,name+':selected');self.files.append(dict(name=name,file=dest.name,path=str(dest.resolve()),bytes=len(dest.read_bytes()),sha256=SHA(dest.read_bytes()),mtime=dest.stat().st_mtime_ns//1000000,before=before['name'],selected=z['name']));return z
 def download(self,p,name,selector,suggested):
  a=self.snap(p,name+':before')
  with p.expect_download()as d:self.click(p,selector)
  x=d.value;dest=self.out/name;x.save_as(dest);self.need(x.suggested_filename==suggested and x.url.startswith('blob:'+self.origin+'/'),'exact native download filename/URL')
  p.wait_for_timeout(2000);z=self.snap(p,name+':after');self.downloads.append(dict(name=name,file=dest.name,url=x.url,suggested=x.suggested_filename,selector=selector,bytes=len(dest.read_bytes()),sha256=SHA(dest.read_bytes()),before=a['name'],after=z['name']))
 def texture_fonts(self,p):
  s,n=self.info(p);f=self.frame(p)
  if any(v['loader']==f['loaderId']and v['page']==n['id']for v in self.nativeFonts):return
  self.need(n['fontDomains'] is not None,'exact native pre-navigation font domains already enabled')
  probeText='ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 - ·'
  for css in ('bold 34px sans-serif','bold 24px sans-serif','bold 19px sans-serif','19px sans-serif'):
   stem='font-'+str(n['id'])+'-'+css.replace(' ','-');before=self.snap(p,stem+':before')
   style=p.evaluate("""([css,text])=>{const e=document.createElement('span');e.id='ls0713-native-font-probe';e.style.cssText='position:fixed;left:8px;top:8px;max-width:calc(100% - 16px);box-sizing:border-box;overflow-wrap:anywhere;white-space:normal;display:block;z-index:2147483647;background:#e8dfce;color:#282621;padding:4px;letter-spacing:normal;word-spacing:normal;direction:ltr;font-kerning:auto;';e.style.font=css;e.textContent=text;document.body.append(e);const s=getComputedStyle(e);return{font:s.fontFamily,weight:s.fontWeight,size:s.fontSize,style:s.fontStyle,text:e.textContent}}""",[css,probeText])
   row=dict(page=n['id'],loader=f['loaderId'],frame=f['id'],documentToken=before['documentToken'],executionContext=before['executionContext'],before=before['name'],css=css,style=style);self.nativeFonts.append(row)
   try:
    p.evaluate("()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))")
    paint=p.evaluate("""()=>{const e=document.getElementById('ls0713-native-font-probe'),s=getComputedStyle(e),r=e.getBoundingClientRect(),rect=b=>[b.x,b.y,b.width,b.height],g=document.createElement('canvas').getContext('2d');g.font=s.fontWeight+' '+s.fontSize+' sans-serif';g.textAlign='left';g.textBaseline='alphabetic';const metric=t=>{const m=g.measureText(t);return{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent,fontAscent:m.fontBoundingBoxAscent,fontDescent:m.fontBoundingBoxDescent}};return{tag:e.tagName,id:e.id,parent:e.parentElement.tagName,connected:e.isConnected&&e.ownerDocument===document,text:e.textContent,rect:rect(r),viewport:[document.documentElement.clientWidth,innerHeight,devicePixelRatio],position:s.position,display:s.display,visibility:s.visibility,opacity:s.opacity,color:s.color,bg:s.backgroundColor,weight:s.fontWeight,font:s.fontFamily,size:s.fontSize,style:s.fontStyle,padding:s.padding,letterSpacing:s.letterSpacing,wordSpacing:s.wordSpacing,direction:s.direction,fontKerning:s.fontKerning,owner:document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===e,lines:[...(()=>{const q=document.createRange();q.selectNodeContents(e);return q.getClientRects()})()].map(rect),members:Array.from(e.textContent,(ch,i)=>{const q=document.createRange();q.setStart(e.firstChild,i);q.setEnd(e.firstChild,i+1);return{char:ch,offset:i,rect:rect(q.getBoundingClientRect()),metrics:metric(ch)}})}}""")
    full=p.screenshot(animations='disabled');dest=self.out/(stem+'-probe.png');dest.write_bytes(full);row.update(paint=paint,probeFile=dest.name,probeSHA256=SHA(full))
    root=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':root,'selector':'#ls0713-native-font-probe'})['nodeId'];native=s.send('DOM.describeNode',{'nodeId':node})['node'];font=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'];row.update(nodeId=node,nativeNode=native,nativeFonts=font)
    self.need(paint['connected']and paint['owner']and paint['visibility']=='visible'and len(font)==1 and font[0]['isCustomFont']is False and font[0]['glyphCount']>0,'actual one native painted generic sans platform font')
    rows=subprocess.check_output(['fc-list','-f','%{file}\t%{family}\t%{postscriptname}\t%{index}\n'],text=True,stderr=subprocess.DEVNULL).splitlines();matches=[]
    for line in rows:
     path,family,ps,index=line.split('\t')
     if ps!=font[0]['postScriptName']or font[0]['familyName'] not in family.split(','):continue
     source=pathlib.Path(path).resolve()
     if not source.is_file() or not any(source.is_relative_to(pathlib.Path(x))for x in ('/usr/share/fonts','/usr/local/share/fonts')):continue
     raw=source.read_bytes();matches.append(dict(path=str(source),family=family,postscript=ps,index=int(index),sha256=SHA(raw),bytes=len(raw)))
    self.need(matches and len({(x['sha256'],x['index'])for x in matches})==1,'one exact actual native generic font file identity');m=sorted(matches,key=lambda x:x['path'])[0];dest=self.out/('native-font-'+m['sha256']+'.bin');dest.write_bytes(pathlib.Path(m['path']).read_bytes());row.update(native=font[0],font=m,file=dest.name)
   finally:
    p.evaluate("()=>document.getElementById('ls0713-native-font-probe')?.remove()");self.need(p.locator('#ls0713-native-font-probe').count()==0,'transient native font probe removed before source photo');z=self.snap(p,stem+':after');row.update(snapshot=z['name'],removed=True)
 def photo(self,p,name,view):
  self.pose(p,view);self.texture_fonts(p);l=p.locator('#'+DOC);b,client=self.center(p,l);a=self.snap(p,name+':before');g=self.geometry(p);textures=lossless(p,'__lsQA.texturePixels()');points=p.evaluate('()=>{const c=document.getElementById("ls0713-model"),b=c.getBoundingClientRect();return Array.from({length:49},(_,i)=>{const x=Math.floor(b.x+b.width*(i%7+1)/8),y=Math.floor(b.y+b.height*(Math.floor(i/7)+1)/8),e=document.elementFromPoint(x+.5,y+.5);return{x,y,id:e?.id??null,tag:e?.tagName??null,owner:e===c&&c.ownerDocument===document&&c.isConnected}})}');poster=poster_points(g['camera'],g)if view=='poster'else[];posterOwners=p.evaluate('rows=>rows.map(v=>{const e=document.elementFromPoint(v.x+.5,v.y+.5),c=document.getElementById("ls0713-model");return{x:v.x,y:v.y,id:e?.id??null,tag:e?.tagName??null,owner:e===c&&c.isConnected&&c.ownerDocument===document}})',poster);full=p.screenshot(animations='disabled');g2=self.geometry(p);textures2=lossless(p,'__lsQA.texturePixels()');z=self.snap(p,name+':after');clip=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['width']),math.ceil(b['y']+b['height'])];im=Image.open(io.BytesIO(full)).convert('RGB');path=self.out/(name+'-viewport.png');path.write_bytes(full)
  self.images.append(dict(name=name,view=view,before=a['name'],after=z['name'],geometry=g['id'],geometryAfter=g2['id'],file=path.name,sha256=SHA(full),clip=clip,rect=b,client=client,textures=textures,points=points,posterOwners=posterOwners,sameTextures=textures==textures2))
  self.need(0<=clip[0]<clip[2]<=client[0]and 0<=clip[1]<clip[3]<=client[1]and g['camera']['latestDraw']==g2['camera']['latestDraw']and textures==textures2 and g['meshes']==g2['meshes'],'complete native static source model screenshot bracket')
 def role(self,p,name,selector):
  l=p.locator(selector);b,client=self.center(p,l);a=self.snap(p,name+':before')
  expr="""e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),members=[],nodes=[];let n;const box=b=>[b.x,b.y,b.width,b.height];while(n=w.nextNode()){const i=nodes.length,p=n.parentElement,st=getComputedStyle(p),z=p.getBoundingClientRect();nodes.push({text:n.data,node:i,tag:p.tagName,owner:e.contains(p)&&p.ownerDocument===document&&p.isConnected,rect:box(z),lines:[...(()=>{const u=document.createRange();u.selectNodeContents(n);return u.getClientRects()})()].map(box)});for(let k=0;k<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(k)),j=k+c.length;if(!/\\s/u.test(c)){const rr=document.createRange();rr.setStart(n,k);rr.setEnd(n,j);members.push({node:i,offset:k,end:j,char:c,rect:box(rr.getBoundingClientRect()),font:st.fontFamily,weight:st.fontWeight,size:st.fontSize,color:st.color,transform:st.textTransform})}k=j}}return{tag:e.tagName,id:e.id,text:e.textContent,connected:e.isConnected&&e.ownerDocument===document,rect:box(r),font:s.fontFamily,weight:s.fontWeight,size:s.fontSize,color:s.color,bg:getComputedStyle(document.body).backgroundColor,style:s.fontStyle,lineHeight:s.lineHeight,transform:s.textTransform,display:s.display,visibility:s.visibility,viewport:[innerWidth,innerHeight,devicePixelRatio],ancestry:[...(()=>{const a=[];for(let z=e;z;z=z.parentElement)a.push({tag:z.tagName,id:z.id,classes:z.className});return a})()],nodes,members}}"""
  s,n=self.info(p);self.need(n['fontDomains'] is not None,'exact native pre-navigation font domains already enabled');root=s.send('DOM.getDocument',{'depth':0})['root']['nodeId'];node=s.send('DOM.querySelector',{'nodeId':root,'selector':selector})['nodeId'];self.need(node>0,'native exact source role CDP DOM owner')
  capture=lambda:dict(l.evaluate(expr),platformFonts=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'],nodeId=node,nativeQuads=s.send('DOM.getContentQuads',{'nodeId':node})['quads'],nativeNode=s.send('DOM.describeNode',{'nodeId':node})['node']);d=capture();full=p.screenshot(animations='disabled');d2=capture();z=self.snap(p,name+':after');clip=[math.floor(b['x']),math.floor(b['y']),math.ceil(b['x']+b['width']),math.ceil(b['y']+b['height'])];path=self.out/(name+'-viewport.png');path.write_bytes(full);self.roles.append(dict(name=name,selector=selector,before=a['name'],after=z['name'],detail=d,detailAfter=d2,file=path.name,sha256=SHA(full),clip=clip,client=client));self.need(d==d2 and 0<=clip[0]<clip[2]<=client[0]and 0<=clip[1]<clip[3]<=client[1],'exact visible native role pre/post crop')
 def normal(self):
  p=self.page(self.context(),'normal');self.ready(p);self.snap(p,'normal-initial');self.ray(p,'passive-vessel','mouse',lambda o:o['source']and o['action'] is None,None,view='vessel');self.ray(p,'artwork-switch','mouse',lambda o:o['action']=='poster-next','poster-next',view='poster');self.click(p,'#ls0713-poster-inspect')
  self.ray(p,'select-V02','mouse',lambda o:o['action']=='select'and o['value']=='V02','select','V02');self.act(p,'retrieve','retrieve','retrieve');self.ray(p,'slot-T2C4','mouse',lambda o:o['action']=='slot'and o['value']=='T2-C4','slot','T2-C4');self.act(p,'place','place','place','T2-C4');self.act(p,'retrieve-again','retrieve','retrieve');self.act(p,'return','return','return');self.act(p,'seal','seal','seal');z=self.snap(p,'normal-final');self.need(z['raw']==self.seeds['normal']['raw'],'exact independently generated final journal')
  a=self.snap(p,'replay-before');p.locator('#ls0713-replay').focus();p.locator('#ls0713-replay').press('Home');z=self.snap(p,'replay-zero');self.need(z['values']['replay']=='0'and z['raw']==a['raw']and z['writes']==a['writes'],'actual native historical prefix');p.locator('#ls0713-replay').press('End');self.snap(p,'replay-latest');self.download(p,'journal.json','#ls0713-save','07-13-dry-inventory.json');self.download(p,'report.json','#ls0713-report','07-13-dry-inventory-report.json');self.download(p,'artwork.json','#ls0713-poster-save','07-13-original-artwork.json');self.reload(p);self.snap(p,'normal-reload')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer');self.ready(p)
  for typ,id in [('mouse','V02'),('pen','V03'),('touch','V04')]:self.ray(p,'pointer-'+typ,typ,lambda o,id=id:o['action']=='select'and o['value']==id,'select',id)
  for typ,test in [('mouse','drag'),('pen','unheld'),('touch','cancel')]:
   self.pose(p,'desk-top');a=self.snap(p,test+'-before');g=self.geometry(p);h=locate(g['camera'],g,[m['name']for m in g['meshes']if m['owner']['action']=='slot'and m['owner']['value']=='T3-C4']);self.native(p,typ,'down',h['x'],h['y'])
   if test=='drag':
    for i in range(1,6):self.native(p,typ,'move',h['x']+i*9,h['y']+i*4)
    self.native(p,typ,'up',h['x']+45,h['y']+20)
   elif test=='unheld':self.native(p,typ,'move',h['x']+20,h['y']+4,buttons=0);self.native(p,typ,'up',h['x'],h['y'])
   else:self.native(p,typ,'cancel',h['x'],h['y'])
   z=self.snap(p,test+'-after');g2=self.geometry(p);self.need(z['raw']==a['raw']and z['writes']==a['writes'],'native nonaction never writes');self.actions.append(dict(kind=test,pointer=typ,point=[h['x'],h['y']],geometry=g['id'],geometryAfter=g2['id'],before=a['name'],after=z['name']))
 def focus(self):
  import inspect,playwright
  from playwright._impl._driver import compute_driver_executable
  from playwright._repo_version import version
  root=pathlib.Path(os.environ['LS0713_FOCUS_DRIVER_ROOT']).resolve();pkg=pathlib.Path(inspect.getfile(playwright)).resolve().parent;node,cli=map(lambda x:pathlib.Path(x).resolve(),compute_driver_executable());compiled=pkg/'driver/package/lib/server/chromium/crPage.js'
  self.need(version=='1.57.0' and pkg==root/'playwright' and node==pkg/'driver/node' and cli==pkg/'driver/package/cli.js' and (len(compiled.read_bytes()),SHA(compiled.read_bytes()))==(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'actual native focus driver exact isolated reviewed package')
  c=self.context(touch=True);p=self.page(c,'focus-source');self.ready(p);peer=self.page(c,'focus-peer',route='/qa-peer.html',seedEnabled=False);bc=self.b.new_browser_cdp_session();args=bc.send('Browser.getBrowserCommandLine')['arguments'];self.need(not set(args)&{'--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'},'real native focus driver flags')
  targets={};xdo=lambda *a:subprocess.check_output(['xdotool',*a],text=True).strip()
  for label,page in [('source',p),('peer',peer)]:
   s,n=self.info(page);s.send('Emulation.setFocusEmulationEnabled',{'enabled':False});targets[label]=s.send('Target.getTargetInfo')['targetInfo']['targetId']
  def activate(label,stage):
   page=p if label=='source'else peer;bc.send('Target.activateTarget',{'targetId':targets[label]});page.wait_for_timeout(170);title=page.title();wins=xdo('search','--onlyvisible','--name',re.escape(title)).splitlines();self.need(len(wins)==1,'actual native unique X11 title');xdo('windowfocus','--sync',wins[0]);page.wait_for_timeout(120);self.need(xdo('getwindowfocus')==wins[0],'actual native X11 target focused');self.focus_controls.append(dict(stage=stage,target=label,targetId=targets[label],window=wins[0],source=lossless(p,'({focused:document.hasFocus(),hidden:document.hidden})'),peer=lossless(peer,'({focused:document.hasFocus(),hidden:document.hidden})')))
  for typ in ('mouse','pen','touch'):
   activate('source',typ+'-arm');self.pose(p,'desk-top');g=self.geometry(p);h=locate(g['camera'],g,[m['name']for m in g['meshes']if m['owner']['action']=='slot'and m['owner']['value']=='T3-C4'])
   if typ!='touch':
    p.mouse.move(h['x'],h['y']);p.wait_for_timeout(100)
    screen=lossless(p,"__lsQA.evidence().events.filter(e=>e.type==='pointermove'&&e.trusted&&e.canvasCurrent).at(-1)");self.need(screen and abs(screen['x']-h['x'])<=1 and abs(screen['y']-h['y'])<=1,'native coordinate alignment witness');xdo('mousemove','--sync',str(round(screen['screenX'])),str(round(screen['screenY'])));p.wait_for_timeout(100)
   a=self.snap(p,typ+'-focus-before');self.native(p,typ,'down',h['x'],h['y']);activate('peer',typ+'-depart');mid=self.snap(p,typ+'-focus-departed');self.need(not mid['focused']or mid['visibility']=='hidden','genuine source departure');activate('source',typ+'-return');self.native(p,typ,'up',h['x'],h['y']);z=self.snap(p,typ+'-focus-after');g2=self.geometry(p);self.need(a['raw']==z['raw']and a['writes']==z['writes'],'native focus retirement no action');self.actions.append(dict(kind='focus',pointer=typ,before=a['name'],departed=mid['name'],after=z['name'],geometry=g['id'],geometryAfter=g2['id'],point=[h['x'],h['y']]))
   self.ray(p,'focus-recovery-'+typ,typ,lambda o:o['action']=='slot'and o['value']=='T3-C4','slot','T3-C4')
 def authority(self):
  c=self.context();p=self.page(c,'owner',self.seeds['a']['raw']);self.ready(p);reader=self.page(c,'reader',seedEnabled=False);self.ready(reader,False);a=self.snap(p,'owner-before');r=self.snap(reader,'reader-before');self.need(not r['authority'],'actual reader no writer');peer=self.page(c,'peer',route='/qa-peer.html',seedEnabled=False);peer.evaluate("(v)=>{__lsQA.driver(v[0]);__lsQA.driver(v[1])}",[self.seeds['b']['raw'],self.seeds['a']['raw']]);p.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='retired'");reader.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='retired'");self.snap(p,'owner-retired');self.snap(reader,'reader-retired');successor=self.page(c,'successor',seedEnabled=False);self.ready(successor);z=self.snap(successor,'successor');self.need(z['raw']==a['raw']and z['authority'],'actual ABA exact prior raw and fresh exclusive successor')
 def consent(self):
  p=self.page(self.context(),'consent',self.seeds['a']['raw']);self.ready(p)
  for name,data in [('bom.json',b'\xef\xbb\xbf'+self.seeds['b']['raw'].encode()),('malformed.json',b'\xc3\x28'),('noncanonical.json',self.seeds['b']['raw']+' ')]:z=self.file(p,name,data);self.need(not z['modal']and z['raw']==self.seeds['a']['raw'],'malformed canonical file refused')
  z=self.file(p,'cancel.json',self.seeds['b']['raw']);self.need(z['modal'],'actual native consent modal');self.click(p,'#ls0713-cancel');self.snap(p,'cancelled')
  s,_=self.info(p);a=self.snap(p,'chooser-cancel-before');self.idle(p);s.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#ls0713-file');p.wait_for_function('()=>__lsQA.events.some(e=>e.type==="cancel"&&e.id==="ls0713-file"&&e.ordinal>'+str(a['ordinal'])+'&&e.trusted)');self.idle(p);s.send('Page.setInterceptFileChooserDialog',{'enabled':False});self.snap(p,'chooser-cancel-after')
  z=self.file(p,'accept.json',self.seeds['b']['raw']);self.need(z['modal'],'actual native affirmative modal');self.click(p,'#ls0713-accept');self.ready(p);self.snap(p,'consent-accepted')
 def gl(self):
  p=self.page(self.context(),'gl',self.seeds['a']['raw']);self.ready(p);a=self.snap(p,'gl-before');p.evaluate("__lsQA.gl('lose')");p.wait_for_function("()=>__lsQA.glEvents.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.defaultPrevented&&e.lost)");h=self.snap(p,'gl-held');self.need(h['raw']==a['raw']and h['writes']==a['writes']and not h['authority']and not h['canvas']['visible'],'native graphics held and concealed');p.evaluate("__lsQA.gl('restore')");self.ready(p);z=self.snap(p,'gl-restored');self.need(z['canvas']['latestDraw']>a['canvas']['latestDraw']and z['raw']==a['raw'],'actual source restored current graphics');self.ray(p,'gl-recovery','mouse',lambda o:o['action']=='slot'and o['value']=='T3-C4','slot','T3-C4')
 def lifecycle(self):
  p=self.page(self.context(),'lifecycle',self.seeds['a']['raw']);self.ready(p);p.evaluate('__lsQA.latePagehide()');self.snap(p,'lifecycle-before');self.flush(p);self.idle(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.check_bootstrap(p);p.wait_for_function('async()=>!(await navigator.locks.query()).held.some(x=>x.name==='+json.dumps(KEY)+')');self.snap(p,'lifecycle-peer');self.flush(p);self.arm(p);self.idle(p);p.goto(self.origin+ROOT,wait_until='load');self.check_bootstrap(p);self.ready(p);self.snap(p,'lifecycle-reopened')
 def integrity(self):
  damaged='wrong'+chr(0)+chr(0xd800)+'\n';p=self.page(self.context(),'integrity',damaged);p.wait_for_function("()=>document.querySelector('#ls0713').dataset.phase==='corrupt'&&!document.querySelector('#ls0713-save').disabled");a=self.snap(p,'corrupt-before');self.need(a['raw']==damaged and a['rawUnits'][-3:]==[0,55296,10],'exact native NUL/lone surrogate');self.download(p,'forensic.utf16le','#ls0713-save','07-13-forensic.utf16le');z=self.file(p,'repair.json',self.seeds['blank']['raw']);self.need(z['modal'],'native explicit repair consent');self.click(p,'#ls0713-accept');self.ready(p);self.snap(p,'repair-recovered')
 def viewport(self):
  p=self.page(self.context(),'viewport',self.seeds['a']['raw']);self.ready(p);self.pose(p,'desk');a=self.snap(p,'viewport-start')
  for name,w,h in [('collapse','0px','0px'),('subpixel','.25px','.25px'),('fractional','242.8px','300px'),('recover',None,None)]:
   p.evaluate('([w,h])=>__lsQA.setLayout(w,h)',[w,h]);p.wait_for_timeout(180)
   if w in ('0px','.25px'):self.theme(p,'dark'if name=='collapse'else'light')
   z=self.snap(p,'viewport-'+name);self.need(z['raw']==a['raw']and z['writes']==a['writes'],'native viewport change no inventory mutation')
 def visual(self):
  p=self.page(self.context(),'visual',self.seeds['a']['raw']);self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme)
   for view in ('whole','vessel','poster','desk-top'):self.photo(p,theme+'-'+view,view)
   for sel in ('h1','#ls0713-identity','#ls0713-counts','#ls0713-authority','#ls0713-replay-summary'):self.role(p,theme+'-role-'+sel.replace('#',''),sel)
 def narrow(self):
  width=int(self.a.case.split('_')[1]);p=self.page(self.context(width,844),'narrow',self.seeds['a']['raw']);self.ready(p)
  for theme in ('light','dark'):
   self.theme(p,theme);self.photo(p,theme+'-desk-top','desk-top');self.photo(p,theme+'-vessel','vessel')
   for sel in ('h1','#ls0713-identity','#ls0713-counts','#ls0713-authority'):self.role(p,theme+'-role-'+sel.replace('#',''),sel)
   a=self.snap(p,theme+'-layout-before');ly=lossless(p,'__lsQA.layout()');z=self.snap(p,theme+'-layout-after');self.layouts.append(dict(before=a['name'],after=z['name'],layout=ly))
 def execute(self):
  if self.a.case.startswith('narrow_'):self.narrow()
  else:getattr(self,self.a.case)()
  self.need(not self.errors,'actual source pageerrors')
 def persist(self,error):
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('scenes',self.scenes),('rays',self.rays),('actions',self.actions),('images',self.images),('roles',self.roles),('layouts',self.layouts),('downloads',self.downloads),('files',self.files),('focus-controls',self.focus_controls),('native-fonts',self.nativeFonts),('transport',[{k:v for k,v in n.items()if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
 def retain(self,error):
  # Never issue a browser RPC after a failed capture until local partial
  # evidence is durably saved. Failed captures are not completed by flush.
  self.persist(error if error is not None else 'Native capture completed; terminal evidence collection pending')
  if error is not None:return error
  for p,s,n in self.pages:
   try:self.need(not n['paused']and n['activePauseOrdinal']is None,'terminal evidence cannot issue browser RPC while debugger paused');self.flush(p)
   except Exception as ex:n['flushError']=str(ex);error='Native terminal evidence collection failed: '+str(ex);break
  self.persist(error);return error
 def failure_cleanup(self):
  rows=[]
  for p,s,n in self.pages:
   if n['paused']:
    token=n['activePauseOrdinal'];row=dict(page=n['id'],method='Debugger.resume',pauseOrdinal=token,attemptNs=time.monotonic_ns());rows.append(row);dump(self.out/'failure-cleanup.json',rows)
    try:
     row['result']=s.send('Debugger.resume');row['returnedNs']=time.monotonic_ns()
     if n['activePauseOrdinal']==token:n['activePauseOrdinal']=None;n['paused']=False
    except Exception as ex:row['error']=str(ex)
    dump(self.out/'failure-cleanup.json',rows)
   if n['paused']or n['activePauseOrdinal']is not None:
    rows.append(dict(page=n['id'],method='Page.stopLoading',blocked='physical debugger pause still active',pauseOrdinal=n['activePauseOrdinal'],attemptNs=time.monotonic_ns()));dump(self.out/'failure-cleanup.json',rows);continue
   row=dict(page=n['id'],method='Page.stopLoading',attemptNs=time.monotonic_ns());rows.append(row);dump(self.out/'failure-cleanup.json',rows)
   try:row['result']=s.send('Page.stopLoading');row['returnedNs']=time.monotonic_ns()
   except Exception as ex:row['error']=str(ex)
   dump(self.out/'failure-cleanup.json',rows)
 def terminal_watchdog(self):
  def expired():
   try:dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error='Native terminal evidence/browser cleanup exceeded bounded deadline; partial evidence retained',pageerrors=self.errors));dump(self.out/'terminal-timeout.json',dict(case=self.a.case,revision=self.a.revision,forcedExit=True,deadlineSeconds=45))
   finally:os._exit(1)
  timer=threading.Timer(45,expired);timer.daemon=True;timer.start();return timer
def producer_selftest():
 positives=negatives=0
 def pos(v,m):
  nonlocal positives
  if not v:raise AssertionError(m)
  positives+=1
 def neg(fn,m):
  nonlocal negatives
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,struct.error):negatives+=1;return
  raise AssertionError(m)
 def state():return dict(activePauseOrdinal=None,paused=False,pauseEvents=[],frameCacheOrdinal=3)
 def event():return dict(reason='other',data=None,hitBreakpoints=['BP'],callFrames=[dict(location=dict(scriptId='S',lineNumber=1,columnNumber=2))])
 def timer(*v):it=iter(v);return lambda:next(it)
 n=state();clock=timer(10,20,30,40,50,60)
 a=begin_pause(n,event(),clock);validate_pause_entry(n,a)
 def send(method):
  b=begin_pause(n,event(),clock);validate_pause_entry(n,b);resume_pause(n,b,lambda _: {},clock)
  return {}
 resume_pause(n,a,send,clock);b=n['pauseEvents'][1]
 pos(a['observedNs']<a['resumeCallNs']<b['observedNs']<b['resumeCallNs']<b['resumedNs']<a['resumedNs']and b['previousActivePauseOrdinal']==1 and a['activePauseOrdinalAfterResume']is None and b['activePauseOrdinalAfterResume']is None and n['activePauseOrdinal']is None and n['paused']is False,'actual reentrant response-return overlap does not falsify native callback order')
 n=state();clock=timer(10,20,30,40,50,60);a=begin_pause(n,event(),clock);validate_pause_entry(n,a)
 def send_partial(method):
  b=begin_pause(n,event(),clock);validate_pause_entry(n,b);return {}
 resume_pause(n,a,send_partial,clock);b=n['pauseEvents'][1]
 pos(a['activePauseOrdinalAfterResume']==2 and a['pausedAfterResume']is True and n['paused']is True and n['activePauseOrdinal']==2,'older native response preserves newer active physical pause token')
 resume_pause(n,b,lambda _: {},clock);pos(n['paused']is False and n['activePauseOrdinal']is None and b['activePauseOrdinalAfterResume']is None,'exact newer native response retires its own physical token')
 neg(lambda:resume_pause(n,a,lambda _: {},timer(70,80)),'no retired native callback resume')
 n=state();clock=timer(10,20);a=begin_pause(n,event(),clock);b=begin_pause(n,event(),clock);neg(lambda:validate_pause_entry(n,b),'no new physical pause before previous native resume call')
 n=state();clock=timer(10,20);a=begin_pause(n,event(),clock);validate_pause_entry(n,a)
 def fail(_):raise ValueError('native resume failure')
 neg(lambda:resume_pause(n,a,fail,clock),'native resume error never clears current physical token')
 pos(n['paused']is True and n['activePauseOrdinal']==1 and a['resumeCallNs']==20 and 'resumedNs'not in a,'partial failed native resume remains physically active')
 tester=QA.__new__(QA);tester.info=lambda p:(None,n)
 neg(lambda:tester.idle(None),'native Page/document RPC refused while physical debugger token active')
 n['paused']=False;neg(lambda:tester.idle(None),'native Page/document RPC refused even if only physical token remains')
 n['activePauseOrdinal']=None;pos(tester.idle(None)[1]is n,'native Page/document RPC allowed only after exact terminal pause retirement')
 raw=struct.pack('<6I',0x3f800000,0x80000000,0,0xbf800000,0x3e800000,0x40000000)
 mesh=dict(position=[1,0,0,-1,.25,2],positionF32=dict(encoding='f32le',count=6,bytes=24,base64=base64.b64encode(raw).decode(),sha256=SHA(raw)))
 pos(position_f32(mesh)==raw and struct.unpack_from('<I',raw,4)[0]==0x80000000 and struct.unpack_from('<I',raw,8)[0]==0,'exact native Float32 negative zero preserved separately from JSON canonical zero')
 import copy
 for k,v in [('encoding','f32be'),('count',5),('count',True),('bytes',23),('sha256','0'*64),('base64',mesh['positionF32']['base64']+'='),('base64','?')]:
  x=copy.deepcopy(mesh);x['positionF32'][k]=v;neg(lambda x=x:position_f32(x),'invalid exact native Float32 bit receipt '+k)
 for v in [float('nan'),True,1.00000001,-2]:
  x=copy.deepcopy(mesh);x['position'][0]=v;neg(lambda x=x:position_f32(x),'invalid canonical JSON position numeric witness')
 x=copy.deepcopy(mesh);bad=struct.pack('<6I',0x7f800000,0x80000000,0,0xbf800000,0x3e800000,0x40000000);x['positionF32'].update(base64=base64.b64encode(bad).decode(),sha256=SHA(bad));neg(lambda:position_f32(x),'native nonfinite Float32 cannot pass JSON position proof')
 # Directly exercise the exact runtime helper with a real Node Float32 typed
 # view over an offset backing buffer, not a reconstructed list of numbers.
 runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();first=runtime.index(' function capturePositionF32(');last=runtime.index('\n q.geometry=',first);helper=runtime[first:last]
 js=helper+'''const a=new Float32Array(new ArrayBuffer(40),8,6);a.set([1,-0,0,-1,.25,2]);const p=capturePositionF32({array:a,itemSize:3,count:2});a.fill(7);const bytes=Buffer.from(p.receipt.base64,'base64');const hash=Buffer.from(await crypto.subtle.digest("SHA-256",p.bytes.buffer)).toString("hex");const wrong=[{array:new Float64Array(6),itemSize:3,count:2},{array:new Float32Array(6),itemSize:2,count:3},{array:new Float32Array(6),itemSize:3,count:1},{array:new Float32Array([Infinity,0,0]),itemSize:3,count:1}];let rejected=0;for(const q of wrong){try{capturePositionF32(q)}catch(e){rejected++}}console.log(JSON.stringify({position:p.values,positionF32:{...p.receipt,sha256:hash},words:[...Array.from({length:6},(_,i)=>bytes.readUInt32LE(i*4))],rejected}));'''
 actual=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],text=True))
 pos(position_f32(actual)==raw and actual['words']==list(struct.unpack('<6I',raw))and actual['rejected']==4,'exact native runtime typed offset view and copied signed-zero bytes verified by independent Python digest and word decoding')
 print(json.dumps(dict(positive=positives,negative=negatives+actual['rejected'])))
def main():
 from playwright.sync_api import sync_playwright
 a=argparse.ArgumentParser();a.add_argument('--case',choices=CASES,required=True);a.add_argument('--dist',required=True);a.add_argument('--out',required=True);a.add_argument('--chrome',required=True);a.add_argument('--published',required=True);a.add_argument('--seeds',required=True);a.add_argument('--revision',required=True);a=a.parse_args()
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=a.dist));threading.Thread(target=server.serve_forever,daemon=True).start()
 timer=None;error=None
 try:
  with sync_playwright() as pw:
   ignore=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']if a.case=='focus'else[]
   args=['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-dev-shm-usage','--no-sandbox'];b=pw.chromium.launch(executable_path=a.chrome,headless=False,args=args,ignore_default_args=ignore);q=QA(a,b,server)
   try:q.execute()
   except Exception as e:error=str(e)or type(e).__name__;traceback.print_exc()
   if error is not None:q.persist(error)
   timer=q.terminal_watchdog();error=q.retain(error)
   if error is not None:q.failure_cleanup()
   try:b.close()
   except Exception as e:error=error or 'Browser close failed: '+str(e);q.persist(error)
   server.shutdown()
 finally:
  if timer is not None:timer.cancel()
 if error is not None:raise SystemExit(1)
if __name__=='__main__':
 if sys.argv[1:]==['--producer-selftest']:producer_selftest()
 else:main()
