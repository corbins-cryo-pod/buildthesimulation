import argparse,base64,copy,hashlib,struct,http.server,inspect,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from contextlib import contextmanager
from PIL import Image
from ray import locate,nearest,nearest_documentary
ROOT='/simulations/equipment/08-07/review/'
KEY='bts.equipment.08-07.coverage-review.v1'
DOC='evga-doc-model';DESK='evga-cov-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>EVG810 QA independent peer</title><p>Independent storage peer only.</p>\n'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
FOCUS_IGNORED=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
SHA=lambda b:hashlib.sha256(b).hexdigest()
def require(x,m):
 if not x:raise AssertionError(m)
def compact(x):return json.dumps(x,ensure_ascii=True,separators=(',',':'),allow_nan=False)
def json_object_items(v):
 # CDP's liveContexts uses actual integer execution-context IDs. JSON
 # object keys are strings at every depth, including streamed dictionaries.
 seen=set()
 for k,y in v.items():
  require(type(k) in (str,int),'exact JSON object key type (string or integer)')
  name=str(k);require(name not in seen,'duplicate canonical JSON object key');seen.add(name)
  yield name,y
def validate_json_objects(v):
 # Below the streaming frontier compact() uses the standard JSON encoder;
 # validate all deeper object keys before it can coerce ambiguous keys.
 if isinstance(v,dict):
  for _,y in json_object_items(v):validate_json_objects(y)
 elif isinstance(v,(list,tuple)):
  for y in v:validate_json_objects(y)
def dump(p,x):
 p=pathlib.Path(p);tmp=p.with_name(p.name+'.partial-'+str(threading.get_ident()))
 def emit(f,v,depth):
  if depth>0 and type(v)is list:
   f.write('[')
   for i,y in enumerate(v):
    if i:f.write(',')
    emit(f,y,depth-1)
   f.write(']')
  elif depth>0 and type(v)is dict:
   f.write('{')
   for i,(k,y)in enumerate(json_object_items(v)):
    if i:f.write(',')
    f.write(compact(k)+':');emit(f,y,depth-1)
   f.write('}')
  else:
   validate_json_objects(v);f.write(compact(v))
 with tmp.open('w',encoding='ascii')as f:
  # Geometry and snapshots stream each complete row; transport splits
  # page, document and native evidence families to individual whole rows.
  emit(f,x,6 if p.name=='transport.json'else 1 if p.name in('geometry.json','snapshots.json')else 0);f.write('\n')
 tmp.replace(p)
def exact_pairs(rows):
 out={}
 for k,v in rows:
  require(k not in out,'duplicate terminal native lexical object key');out[k]=v
 return out
TERMINAL_ARRAYS=('modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','captureObservations')
TERMINAL_BUDGET={'checkpoint':120,'body':120,'native':300,'serialize':120,'cleanup':60}
TERMINAL_MAX=720
def source_terminal_chunk(v,seal,family,start,limit):
 require(type(v)is dict and set(v)=={'documentToken','ordinal','family','start','end','bytes','nativeSha256','wire'} and v['documentToken']==seal['documentToken'] and v['ordinal']==seal['ordinal'] and v['family']==family and type(v['start'])is int and v['start']==start and type(v['end'])is int and start<v['end']<=min(start+limit,seal['lengths'][family]),'exact native terminal family and bounded contiguous source chunk')
 wire=v['wire'];require(type(wire)is str and type(v['bytes'])is int and len(wire.encode('utf8'))==v['bytes'] and 0<v['bytes']<=2097152 and v['nativeSha256']==SHA(wire.encode('utf8')),'bounded lossless exact actual native terminal wire bytes and native digest')
 rows=json.loads(wire,object_pairs_hook=exact_pairs,parse_constant=lambda x:(_ for _ in ()).throw(ValueError('nonfinite native terminal JSON')))
 require(type(rows)is list and len(rows)==v['end']-start,'exact terminal native chunk row count')
 return rows,wire.encode('utf8')
def terminal_param(seal,terminal):
 require(type(seal)is dict and set(seal)=={'documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease','lengths','scalars'} and all(seal[x]==terminal[x]for x in ('documentToken','url','ordinal','timeOrigin','raw','rawUnits','writes','lease')),'exact current source terminal seal/snapshot identity')
 require(set(seal['lengths'])==set(TERMINAL_ARRAYS) and all(type(x)is int and x>=0 for x in seal['lengths'].values()) and seal['lengths']['writes']==seal['writes'],'exact complete native terminal family lengths')
 require(set(seal['scalars'])=={'documentToken','timeOrigin','bootstrap','initialTime','seedApplied','initialRaw','initialUnits','stats','refs'} and seal['scalars']['documentToken']==seal['documentToken'] and seal['scalars']['timeOrigin']==seal['timeOrigin'],'exact native terminal scalar data and source identity')
 return True
def lossless(p,e,arg=None):
 return json.loads(p.evaluate('async(arg)=>JSON.stringify(await ('+e+')(arg))',arg))
def state(raw):return json.loads(raw) if raw is not None else dict(schema='bts.evg810.coverage-review.v1',equipment='08-07',revision=0,face='A',profile='even',site='P19',counts={f:dict(even=0,centre=0,rim=0)for f in ('A','B')})
def canonical(s):return json.dumps(s,separators=(',',':'),ensure_ascii=True)
def transition(s,a):
 v=copy.deepcopy(s);v['revision']+=1;k=a[0]
 if k in ('face','profile','site'):v[k]=a[1]
 elif k=='inspect':v['face'],v['site']=a[1:]
 elif k=='mark':v['counts'][v['face']][v['profile']]+=1;require(v['counts'][v['face']][v['profile']]<=4,'exact fictional limit')
 elif k=='reset':v=dict(state(None),revision=v['revision'])
 else:raise AssertionError('Unknown fictional coverage action')
 return v
def drawing_view(s):return s['documentary']['part']
def names_for(a):
 k=a[0]
 if k=='inspect':return ['Mark column '+a[1]+' '+a[2],'Locus plaque '+a[1]+' '+a[2]]
 name='Face '+a[1]if k=='face'else a[1].capitalize()if k=='profile'else k.capitalize()
 return ['Control '+name,'Key '+name]
DIRECT_PARTS=['0','1','2','4','16','20','21','43','47','52','60','63','66','68','116','118','119','121','122','125','126','127','129','134']
HISTORY_PARTS=['0','1','9','11','66','67','70','74','76','77','78','83','84','85','86','88','100','103','104','107','111','113','115','117','119','120','123','127','128','130','132','135','138','148','151','154','156','162','166','172','192','194']
SITES=['P'+str(i).zfill(2)for i in range(1,38)]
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
 require(loc['lineNumber']==site['line'] and site['column']<=loc['columnNumber']<=site['column']+len(site['call']),'resolved native physical compiled call site')
 return bp,site,f,loc,script,doc,ctx,dict(frameEventOrdinal=fo,contextEventOrdinal=ce[0]['ordinal'],scriptEventOrdinal=se[0]['ordinal'])
def pristine_blank(n):
 rows=[v for v in n['frameEvents']if v['kind']=='initialTree'];require(len(rows)==1,'one actual native initial root tree receipt');r=rows[0];blank=r['params']['frameTree']['frame'];cache=n['frameCache']
 require(type(blank)is dict and type(cache)is dict and 'parentId'not in blank and 'parentId'not in cache and not n['framePending'] and blank['url']=='about:blank' and all(type(blank.get(k))is str and blank[k] and cache.get(k)==blank[k]for k in ('id','loaderId','url')),'exact pristine native initial root id/loader/url before font domains')
 return blank,r['ordinal']

class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*args):pass
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  path=urllib.parse.urlsplit(self.path).path
  if path=='/qa-peer.html':
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(PEER)));self.end_headers();self.wfile.write(PEER);return
  if path=='/equipment/08-07/evg810.glb' and self.server.delay:
   self.server.pending.set();self.server.release.wait(40);require(self.server.release.is_set(),'actual delayed GLB release deadline')
  return super().do_GET()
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
class QA:
 def __init__(self,a,b,server):
  self.a=a;self.b=b;self.server=server;self.origin=f'http://127.0.0.1:{server.server_port}';self.out=pathlib.Path(a.out);self.out.mkdir(parents=True,exist_ok=True)
  self.runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();self.sites=json.load(open(a.sites));self.expected=json.load(open(a.expected))
  self.pages=[];self.contexts=[];self.actions=[];self.snapshots=[];self.rays=[];self.geometry=[];self.images=[];self.roles=[];self.files=[];self.downloads=[];self.errors=[];self.focus_controls=[];self.layout=[];self.preassert=[]
  self.processStartNs=a.processStartNs;self.hardDeadlineNs=self.processStartNs+43*60*1_000_000_000;self.terminalStartNs=None;self.phaseRows=[];self.terminalDocuments=[];self.bodyReceipts=[];self.finalized=False
 def context(self,w=1440,h=1000,touch=False):
  c=self.b.new_context(viewport={'width':w,'height':h},device_scale_factor=1,has_touch=touch,color_scheme='light',accept_downloads=True);self.contexts.append(c);return c
 def page(self,c,label,route=ROOT,seed=None,seed_enabled=False,wait='load'):
  p=c.new_page();p.add_init_script('('+self.runtime+')('+json.dumps(dict(key=KEY,seed=seed,seedEnabled=seed_enabled,seedId=label),ensure_ascii=True)+')')
  s=c.new_cdp_session(p);n=dict(id=len(self.pages),contextId=self.contexts.index(c),label=label,bootstrapConfig=dict(seed=seed,seedEnabled=seed_enabled,seedId=label),origin=self.origin,requests={},responses={},finished={},failures=[],redirects=[],bodies={},serverBodies={},scripts=[],breakpoints=[],binds=[],documents=[],pagehide=[],leaseConsole=[],debugErrors=[],active={},contexts=[],liveContexts={},scriptSources={},nativeHits=[],frameEvents=[],frameCache=None,frameCacheOrdinal=None,framePending=False,paused=False,activePauseOrdinal=None,pauseEvents=[]);self.pages.append((p,s,n))
  for method in ('Page.frameNavigated','Page.frameStartedLoading','Page.frameDetached','Page.navigatedWithinDocument'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Page.enable');initial=s.send('Page.getFrameTree');require(initial['frameTree']['frame']['url']=='about:blank','exact pristine initial native root before debugger enable');navigation_receipt(n,'initialTree',initial)
  # CSS inspection is enabled only in a pristine blank document, before
  # recording any actual navigation/Network callbacks. No late inspector
  # replay/cache-only orphan is admitted into native transport.
  if self.a.case=='visual'or self.a.case.startswith('narrow_'):
   blank,initialTreeOrdinal=pristine_blank(n)
   de=s.send('DOM.enable');ce=s.send('CSS.enable');n['fontDomain']={'blank':blank,'dom':de,'css':ce,'target':s.send('Target.getTargetInfo')['targetInfo']['targetId'],'initialTreeOrdinal':initialTreeOrdinal};require(de==ce=={}and not n['requests'],'pristine native DOM/CSS font domains before actual resource callbacks')
  s.send('Network.enable',{'maxTotalBufferSize':96000000,'maxResourceBufferSize':24000000});s.send('Network.setCacheDisabled',{'cacheDisabled':True})
  for method in ('Runtime.executionContextCreated','Runtime.executionContextDestroyed','Runtime.executionContextsCleared'):s.on(method,lambda e,method=method:navigation_receipt(n,method,e))
  s.send('Runtime.enable')
  def order():
   n['transportOrdinal']=n.get('transportOrdinal',0)+1;return n['transportOrdinal']
  def request(e):
   if 'redirectResponse' in e:n['redirects'].append(e['redirectResponse'])
   n['requests'][e['requestId']]={k:e.get(k) for k in ('loaderId','frameId','type','initiator','documentURL','timestamp')};n['requests'][e['requestId']].update(url=e['request']['url'],method=e['request']['method'],order=order())
  s.on('Network.requestWillBeSent',request)
  s.on('Network.responseReceived',lambda e:n['responses'].update({e['requestId']:{'url':e['response']['url'],'status':e['response']['status'],'loaderId':e.get('loaderId'),'frameId':e.get('frameId'),'type':e.get('type'),'timestamp':e.get('timestamp'),'order':order()}}))
  s.on('Network.loadingFinished',lambda e:n['finished'].update({e['requestId']:{'bytes':e['encodedDataLength'],'time':e['timestamp'],'order':order()}}))
  s.on('Network.loadingFailed',lambda e:n['failures'].append(e))
  def parsed(e):
   q={k:e.get(k)for k in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash')};n['scripts'].append(q);navigation_receipt(n,'Debugger.scriptParsed',q)
  s.on('Debugger.scriptParsed',parsed);s.send('Debugger.enable')
  def pause(e):
   record=begin_pause(n,e)
   timer=self.pause_watchdog(n,record)
   try:
    validate_pause_entry(n,record)
    bp,site,frame,loc,script,document,context,nav=physical_breakpoint(n,e,self.origin);record.update(frame=document['id'],loader=document['loaderId'],url=document['url'],executionContextId=context['id'],**nav)
    if loc['scriptId']not in n['scriptSources']:
     code=s.send('Debugger.getScriptSource',{'scriptId':loc['scriptId']})['scriptSource'].encode();n['scriptSources'][loc['scriptId']]=dict(bytes=len(code),sha=SHA(code))
    code=n['scriptSources'][loc['scriptId']];require((code['bytes'],code['sha'])==(site['bytes'],site['sha256']),'actual executed compiled module bytes before lexical grant')
    if site['phase']=='render':
     rs=[v for v in self.sites if v['phase']=='ray' and v['kind']==site['kind'] and v['file']==site['file']];require(len(rs)==1,'exact source render+ray lexical module owner');rsite=rs[0]
     expr='globalThis.__evgaQA.bind('+json.dumps(site['kind'])+','+site['renderer']+','+site['scene']+','+site['camera']+','+rsite['owners']+','+(rsite['glazing']or'null')+')'
    else:expr='globalThis.__evgaQA.nativeHit('+json.dumps(site['kind'])+','+site['ray']+','+site['model']+','+site['owners']+','+json.dumps(site['recursive'])+','+(site['glazing']or'null')+')'
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':'JSON.stringify('+expr+')','returnByValue':True,'silent':True})
    require('exceptionDetails'not in result and result['result'].get('type')=='string'and type(result['result'].get('value'))is str,'native scope exposes exact actual renderer/scene/camera or source ray/owner as lossless JSON')
    wire=result['result']['value'];receipt=dict(site=site,location=loc,script=script,context=context,frame=document['id'],loader=document['loaderId'],documentURL=document['url'],actualBytes=code['bytes'],actualSha=code['sha'],binding=json.loads(wire),bindingJSON=wire,breakpoint=bp,pauseOrdinal=record['ordinal'],**nav)
    if site['phase']=='render':
     n['binds'].append(receipt);n['active'].pop(bp);s.send('Debugger.removeBreakpoint',{'breakpointId':bp})
    else:n['nativeHits'].append(receipt)
   except Exception as ex:n['debugErrors'].append(str(ex))
   finally:
    try:resume_pause(n,record,s.send);timer.cancel()
    except Exception as ex:record['resumeError']=str(ex);n['debugErrors'].append('Debugger.resume: '+str(ex))
  s.on('Debugger.paused',pause)
  p.on('pageerror',lambda e:self.errors.append(dict(page=n['id'],error=str(e))))
  def console(e):
   if e.text.startswith('EVGA-QA-PAGEHIDE '):n['pagehide'].append(json.loads(e.text.removeprefix('EVGA-QA-PAGEHIDE ')))
   if e.text.startswith('EVGA-QA-LEASE '):n['leaseConsole'].append(json.loads(e.text.removeprefix('EVGA-QA-LEASE ')))
  p.on('console',console)
  if route==ROOT:self.arm_breakpoints(p)
  p.goto(self.origin+route,wait_until=wait,timeout=60000);self.confirm_frame(p);return p
 def arm_breakpoints(self,p):
  s,n=self.info(p);self.idle(p)
  for site in self.sites:
   if site['phase'] not in ('render','ray'):continue
   result=s.send('Debugger.setBreakpointByUrl',{'lineNumber':site['line'],'columnNumber':site['column'],'url':self.origin+site['file']});n['active'][result['breakpointId']]=site;n['breakpoints'].append(dict(site=site,result=result))
 def info(self,p):return next((s,n)for x,s,n in self.pages if x is p)
 def idle(self,p):
  s,n=self.info(p);require(n['paused'] is False and n['activePauseOrdinal'] is None,'no capture/document RPC while any native physical pause remains active');return s,n
 def frame(self,p):
  _,n=self.info(p);f=n['frameCache'];require(not n['paused']and n['activePauseOrdinal'] is None and type(f)is dict and not n['framePending']and all(type(f.get(k))is str and f[k]for k in ('id','loaderId','url')),'current cached actual native root frame, not debugger paused');return dict(f)
 def confirm_frame(self,p):
  s,n=self.info(p);require(not n['paused'],'never query Page frame tree while debugger paused');f=self.frame(p);row=n['frameEvents'][n['frameCacheOrdinal']-1];require(row['kind']=='Page.frameNavigated'and row['params']['frame']==f,'current actual source/peer root navigation event')
  # Record the actual synchronous invocation before yielding into the CDP
  # command. An already-sent response may be delivered during a later pause;
  # this never permits issuing a new Page command while paused.
  require(n['paused'] is False,'current native debugger unpaused at Page query invocation')
  query=navigation_receipt(n,'unpausedTreeQuery',dict(frameEventOrdinal=row['ordinal'],frame=f,paused=n['paused'],activePauseOrdinal=n['activePauseOrdinal']));query['params']['queryCallNs']=query['observedNs']
  tree=s.send('Page.getFrameTree');actual=tree['frameTree']['frame'];require(all(actual[k]==f[k]for k in ('id','loaderId','url')) and n['frameCacheOrdinal']==row['ordinal'] and n['frameCache']==f and not n['framePending'],'actual Page tree result corroborates exact unchanged cached current root')
  response=navigation_receipt(n,'unpausedTreeConfirm',dict(tree=tree,frameEventOrdinal=row['ordinal'],queryEventOrdinal=query['ordinal'],queryCallNs=query['observedNs'],responseActivePauseOrdinal=n['activePauseOrdinal']))
  # Playwright's waitForTimeout is a bounded server-side timer, not a
  # Chromium Page/Runtime command. If a response arrived during a physical
  # pause, yield only to the already-running debugger callback until resume.
  deadline=time.monotonic_ns()+45_000_000_000
  while n['paused'] or n['activePauseOrdinal'] is not None:
   require(time.monotonic_ns()<deadline,'actual debugger response overlap resume barrier deadline');p.wait_for_timeout(10)
  require(n['paused'] is False and n['activePauseOrdinal'] is None and n['frameCacheOrdinal']==row['ordinal']and n['frameCache']==f and not n['framePending'],'exact unpaused unchanged current source cache before caller continues')
  navigation_receipt(n,'unpausedTreeReturn',dict(frameEventOrdinal=row['ordinal'],queryEventOrdinal=query['ordinal'],responseEventOrdinal=response['ordinal'],paused=n['paused'],activePauseOrdinal=None));return f
 def wait(self,p,e,timeout=30000):p.wait_for_function(e,timeout=timeout)
 def ready(self,p,writer=True,doc=True):
  e="()=>globalThis.__evgaQA&&(__evgaQA.snapshot().refs.includes('desk')||__evgaQA.snapshot().ledger.modelHidden===true)"+("&&__evgaQA.snapshot().refs.includes('documentary')&&__evgaQA.snapshot().documentary.ready==='true'" if doc else '')
  e+="&&document.querySelector('#evga-cov-authority').textContent==="+json.dumps('Exclusive writer'if writer else'Read only')
  self.wait(p,e);p.evaluate('()=>document.fonts.ready.then(()=>true)');require(not self.info(p)[1]['debugErrors'],'native scene binding error')
 def snap(self,p,name,v=None):
  if v is None:self.idle(p);v=lossless(p,'()=>__evgaQA.snapshot()')
  self.idle(p);f=self.frame(p);n=self.info(p)[1];cx=[c for c in n['liveContexts'].values()if c.get('auxData',{}).get('isDefault')and c['auxData'].get('frameId')==f['id']];require(len(cx)==1,'exact current native default source execution context');v.update(name=name,page=n['id'],frame=f['id'],loader=f['loaderId'],executionContext=cx[0]['id'],locks=lossless(p,'async()=>navigator.locks?await navigator.locks.query():null'));self.snapshots.append(v);return v
 def journal(self):
  dump(self.out/'terminal-retention.json',dict(processStartNs=self.processStartNs,hardDeadlineNs=self.hardDeadlineNs,terminalStartNs=self.terminalStartNs,phases=self.phaseRows,documents=self.terminalDocuments,bodies=self.bodyReceipts,finalized=self.finalized))
 @contextmanager
 def phase(self,kind,page=None,loader=None):
  start=time.monotonic_ns();deadline=min(start+TERMINAL_BUDGET[kind]*1_000_000_000,self.hardDeadlineNs)
  if self.terminalStartNs is not None:deadline=min(deadline,self.terminalStartNs+TERMINAL_MAX*1_000_000_000)
  require(start<deadline,'native terminal phase budget already expired')
  row=dict(id=len(self.phaseRows),kind=kind,page=page,loader=loader,startNs=start,deadlineNs=deadline,endNs=None,status='running');self.phaseRows.append(row);self.journal()
  def expired():
   if row['status']!='running':return
   row['status']='timeout';row['endNs']=time.monotonic_ns()
   try:
    self.journal();dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error='Native terminal phase exceeded bounded deadline: '+kind,pageerrors=self.errors));dump(self.out/'terminal-timeout.json',dict(case=self.a.case,revision=self.a.revision,forcedExit=True,phase=row.copy()))
   finally:os._exit(1)
  timer=threading.Timer(max(.001,(deadline-time.monotonic_ns())/1e9),expired);timer.daemon=True;timer.start()
  try:
   yield row
   ended=time.monotonic_ns();require(ended<=deadline,'native terminal phase deadline')
   row['endNs']=ended;row['status']='done'
  except BaseException as ex:
   row['endNs']=time.monotonic_ns();row['status']='failed';row['error']=str(ex);raise
  finally:
   timer.cancel();self.journal()
 def native_terminal(self,p,n,f,phase):
  self.idle(p);initial=lossless(p,'()=>__evgaQA.beginTerminal()');terminal=self.snap(p,'terminal-'+str(n['id'])+'-'+f['loaderId'],initial['snapshot']);seal=initial['seal'];terminal_param(seal,terminal);require(not n['paused']and n['activePauseOrdinal'] is None and terminal['frame']==f['id'] and terminal['loader']==f['loaderId'] and terminal['url']==f['url'],'exact current native terminal frame, loader, URL and unpaused context')
  record=dict(page=n['id'],frame=f['id'],loader=f['loaderId'],phase=phase['id'],terminal=terminal['name'],before=seal,after=None,chunks=[]);self.terminalDocuments.append(record);self.journal()
  ev=dict(seal['scalars']);folder=self.out/'terminal-chunks';folder.mkdir(exist_ok=True)
  for family in TERMINAL_ARRAYS:
   rows=[];count=seal['lengths'][family]
   while len(rows)<count:
    start=len(rows);begin=time.monotonic_ns();v=lossless(p,'v=>__evgaQA.terminalChunk(v)',dict(family=family,start=start,limit=512));part,wire=source_terminal_chunk(v,seal,family,start,512)
    end=time.monotonic_ns();require(begin<=end<=phase['deadlineNs'],'bounded native terminal chunk timing');name=str(len(self.terminalDocuments)-1)+'-'+family+'-'+str(start)+'.json';dst=folder/name;tmp=dst.with_suffix('.partial');tmp.write_bytes(wire);tmp.replace(dst)
    record['chunks'].append(dict(family=family,start=start,end=v['end'],documentToken=v['documentToken'],ordinal=v['ordinal'],bytes=len(wire),sha256=SHA(wire),nativeSha256=v['nativeSha256'],file='terminal-chunks/'+name,beginNs=begin,endNs=end))
    rows.extend(part)
   ev[family]=rows
   self.journal()
  after=lossless(p,'()=>__evgaQA.endTerminal()');require(after==seal and self.frame(p)==f,'exact unchanged native terminal seal and cached frame after all bounded family reads');record['after']=after;self.journal()
  return terminal,ev
 def flush(self,p):
  s,n=self.info(p);f=self.frame(p)
  if any(x['frame']['loaderId']==f['loaderId'] for x in n['documents']):return
  if self.terminalStartNs is None:self.persist('Native intermediate document evidence collection pending')
  with self.phase('body',n['id'],f['loaderId']) as bodyPhase:
   p.wait_for_timeout(1650 if self.downloads else 200)
   require(self.frame(p)==f,'same current native frame before body transfer')
   ids=[i for i,r in n['requests'].items() if r['loaderId']==f['loaderId'] and r['frameId']==f['id']];icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'};ids=list(dict.fromkeys(ids+[i for i,r in n['requests'].items() if urllib.parse.urlsplit(r['url']).path in icons and i not in n['bodies']]))
   bodyReceipt=dict(page=n['id'],frame=f['id'],loader=f['loaderId'],phase=bodyPhase['id'],ids=ids,bodies={},serverBodies={},complete=False);self.bodyReceipts.append(bodyReceipt);self.journal()
   p.evaluate('()=>__evgaQA.settle()')
   for i in ids:
    if i in n['bodies'] or i not in n['responses']:continue
    r=n['responses'][i];u=urllib.parse.urlsplit(r['url']);path=u.path+'index.html' if u.path.endswith('/')else u.path
    if r['url'].startswith('blob:'):
     rows=lossless(p,'()=>__evgaQA.evidence().blobs');native=next((v for v in rows if v['url']==r['url']),None);require(native is not None and 'base64'in native,'actual source native embedded Blob receipt');expected=base64.b64decode(native['base64']);matches=[e for e in self.expected['source']['embedded'] if SHA(expected)==e['sha256']];require(len(matches)==1,'exact one original embedded image byte match');path='source-embedded-png-'+matches[0]['sha256']
    elif path=='/qa-peer.html':expected=PEER
    else:
     dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve()
     if not dst.is_relative_to(pathlib.Path(self.a.dist).resolve()) or not dst.is_file():continue
     expected=dst.read_bytes()
    n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
    try:
     v=s.send('Network.getResponseBody',{'requestId':i});b=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(b),sha256=SHA(b),representation='base64'if v['base64Encoded']else'UTF8')
    except Exception as e:n['bodies'][i]=dict(path=path,error=str(e))
    bodyReceipt['bodies'][i]=n['bodies'][i];bodyReceipt['serverBodies'][i]=n['serverBodies'][i];self.journal()
   bodyReceipt['bodies']={i:n['bodies'][i]for i in ids if i in n['bodies']};bodyReceipt['serverBodies']={i:n['serverBodies'][i]for i in ids if i in n['serverBodies']};require(set(bodyReceipt['bodies'])==set(bodyReceipt['serverBodies'])==set(ids) and all('error'not in v for v in bodyReceipt['bodies'].values()),'complete exact actual native document body receipts before terminal seal');bodyReceipt['complete']=True;self.journal()
  with self.phase('native',n['id'],f['loaderId']) as phase:
   p.evaluate('()=>__evgaQA.settle()');terminal,evidence=self.native_terminal(p,n,f,phase);n['documents'].append(dict(frame=f,ids=ids,terminal=terminal,evidence=evidence))
   for bp,site in list(n['active'].items()):s.send('Debugger.removeBreakpoint',{'breakpointId':bp});n['active'].pop(bp)
 def reload(self,p,writer=True):
  self.flush(p);self.arm_breakpoints(p);p.reload(wait_until='load');self.confirm_frame(p);self.ready(p,writer=writer)
 def click(self,p,s):q=p.locator(s);require(q.is_enabled(),'disabled '+s);q.click()
 def select(self,p,s,v):
  require(s=='#evga-doc-asset-mode' and v in ('direct','history'),'exact source asset selector only')
  l=p.locator(s);name='asset-switch-'+str(sum(q['kind']=='assetSwitch'for q in self.actions));a=self.snap(p,name+':before');old=a['documentary']['assetMode']
  options=l.locator('option').evaluate_all('(a)=>a.map(x=>({value:x.value,disabled:x.disabled,selected:x.selected}))')
  require(old in ('direct','history')and old!=v and l.input_value()==old and l.is_enabled() and a['documentary']['assetDisabled']is False and a['documentary']['ready']=='true' and options==[dict(value=k,disabled=False,selected=k==old)for k in ('direct','history')],'exact current source two-option native asset selection')
  key='Home'if v=='direct'else'End';l.focus();l.press(key)
  status='3D asset loaded · Original metric GLB loaded. Original nominal direct model; only the legacy visual poses can be previewed.'if v=='direct'else'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'
  # The source deliberately restores the previous value while a validated
  # history fetch is in flight. Wait for committed current ready state;
  # the native input/change and post-target-dispatch bubble remain retained.
  self.wait(p,'()=>{const e=document.getElementById("evga-doc-asset-mode");return e&&e.value==='+json.dumps(v)+'&&!e.disabled&&document.getElementById("evga-doc-asset").textContent==='+json.dumps(status)+'}',timeout=30000)
  l.press('Tab');z=self.snap(p,name+':after');require(z['documentary']['ready']=='true' and z['documentary']['assetMode']==v and z['documentary']['assetDisabled']is False and z['documentary']['asset']==status and z['documentary']['part']==(DIRECT_PARTS if v=='direct'else HISTORY_PARTS)[0] and z['raw']==a['raw']and z['writes']==a['writes']and z['lease']==a['lease'],'actual committed source asset selection, no fictional write')
  self.actions.append(dict(kind='assetSwitch',name=name,selector=s,asset=v,key=key,before=a['name'],after=z['name']))
  return z
 def camera(self,p,kind):self.idle(p);return lossless(p,'k=>__evgaQA.camera(k)',kind)
 def geometry_for(self,p,kind):
  self.idle(p);g=lossless(p,'k=>__evgaQA.geometry(k)',kind)
  for m in g['meshes']:
   r=m['positionF32'];b=base64.b64decode(r['base64'],validate=True);require(r['encoding']=='f32le'and r['count']==len(m['position'])and r['bytes']==len(b)==r['count']*4 and SHA(b)==r['sha256']and r['base64']==m['positionFloat32LE']and all(type(x)in(int,float)and math.isfinite(x)and x==y for x,y in zip(m['position'],struct.unpack('<'+str(r['count'])+'f',b))),'exact native typed Float32 source geometry')
  f=self.frame(p);g.update(id=len(self.geometry),page=self.info(p)[1]['id'],frame=f['id'],loader=f['loaderId']);self.geometry.append(g);return g
 def pose(self,p,kind,view):
  self.click(p,'#evga-doc-views [data-view="'+view+'"]'if kind=='documentary'else '#evga-cov-'+view);self.center(p,p.locator('#'+(DOC if kind=='documentary'else DESK)),view+'-pose');p.wait_for_timeout(80)
 def native(self,p,kind,phase,x,y):
  s,_=self.info(p)
  if kind=='touch':return s.send('Input.dispatchTouchEvent',{'type':{'down':'touchStart','up':'touchEnd','cancel':'touchCancel','move':'touchMove'}[phase],'touchPoints':[{'x':x,'y':y,'id':7}]if phase in ('down','move')else[]})
  if phase=='move':return s.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=1,pointerType=kind))
  return s.send('Input.dispatchMouseEvent',dict(type='mousePressed'if phase=='down'else'mouseReleased',x=x,y=y,button='left',buttons=1 if phase=='down'else 0,clickCount=1,pointerType=kind))
 def owner_names(self,asset,action):
  return list(dict.fromkeys(v['name']for v in self.expected['geometry'][asset]if v['owner']==action))
 def native_ray(self,p,name,kind,names,action,pointer='mouse',pose=True):
  if pose:self.pose(p,kind,'whole'if kind=='documentary'else'cards')
  a=self.snap(p,name+':before');cam=self.camera(p,kind);g=self.geometry_for(p,kind);hit=locate(cam,g,names,documentary=kind=='documentary')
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
  with p.expect_file_chooser()as d:self.click(p,'#evga-cov-file')
  fc=d.value;require(fc.element.evaluate("e=>e===document.getElementById('evga-cov-file')&&e.ownerDocument===document&&e.isConnected"),'exact native file chooser owner')
  fc.set_files(str(dest.resolve()));p.wait_for_timeout(120);after=self.snap(p,name+':after');self.files.append(dict(name=name,page=before['page'],file=dest.name,bytes=len(raw),sha256=SHA(raw),before=before['name'],after=after['name'],actualChooser=True,sourcePath=str(dest.resolve()),mtimeNs=dest.stat().st_mtime_ns));return after
 def theme(self,p,want):
  if p.locator('html').get_attribute('data-theme')!=want:self.click(p,'#themeToggle')
  self.wait(p,'()=>document.documentElement.dataset.theme==='+json.dumps(want));p.wait_for_timeout(100)
 def form(self,p,name,selector,act,key=None):
  a=self.snap(p,name+':before');l=p.locator(selector)
  if key:
   require(l.locator('option[value=""]').count()==1 and l.locator('option[value=""]').evaluate('e=>e.disabled===true&&e.isConnected'),'Unknown is disabled display-only')
   l.focus();l.press(key);l.press('Tab')
  else:self.click(p,selector)
  z=self.snap(p,name+':after');require(z['raw']==canonical(transition(state(a['raw']),act))and z['writes']==a['writes']+1,'exact one native form write '+name)
  self.actions.append(dict(kind='loopForm',name=name,selector=selector,action=act,before=a['name'],after=z['name']))
 def preview(self,p,k,name):
  a=self.snap(p,name+':before');self.click(p,'#evga-doc-'+k+'-preview');z=self.snap(p,name+':after');g=self.geometry_for(p,'documentary')
  require(z['raw']==a['raw']and z['writes']==a['writes']and a['documentary'][k+'Preview']!=z['documentary'][k+'Preview'],'exact original documentary authored pose toggle only')
  self.actions.append(dict(kind='preview',name=name,control=k,before=a['name'],after=z['name'],geometry=g['id'],camera=self.camera(p,'documentary')))
 def normal(self):
  p=self.page(self.context(),'normal',seed_enabled=True);self.ready(p);self.snap(p,'normal-start')
  self.preview(p,'lid','preview-0-lid');self.pose(p,'documentary','coupon');self.native_ray(p,'doc-coupon','documentary',self.owner_names('direct','125'),'125',pose=False)
  for i,k in enumerate(('flip','load','lid','lid','load','lid','lid','flip','load','lid','lid','load','lid'),1):self.preview(p,k,'preview-'+str(i)+'-'+k)
  self.pose(p,'documentary','console');self.native_ray(p,'doc-console','documentary',self.owner_names('direct','63'),'63',pose=False)
  for k,act in [('faceA',['face','A']),('faceB',['face','B']),('even',['profile','even']),('centre',['profile','centre']),('rim',['profile','rim']),('mark',['mark']),('reset',['reset'])]:self.native_ray(p,'desk-'+k,'desk',names_for(act),act)
  for f,id in [('A','P19'),('B','P37')]:
   act=['inspect',f,id];self.native_ray(p,'locus-'+f+'-'+id,'desk',names_for(act)+(['Matched locus ring '+f]if id=='P19'else[]),act)
  self.native_ray(p,'desk-passive','desk',['Board identity'],None)
  self.export(p,'#evga-cov-save','normal-state');self.export(p,'#evga-cov-report','normal-report')
  # Native single-key transitions, all actual select options tested for both faces.
  self.form(p,'form-reset','#evga-cov-reset',['reset'])
  for f in ('A','B'):
   if f=='B':self.form(p,'form-face-B','#evga-cov-face',['face','B'],'ArrowDown')
   for i,id in enumerate(SITES):self.form(p,'form-site-'+f+'-'+id,'#evga-cov-site',['site',id],'Home'if i==0 else'ArrowDown')
  self.form(p,'form-profile-centre','#evga-cov-profile',['profile','centre'],'ArrowDown')
  self.form(p,'form-profile-rim','#evga-cov-profile',['profile','rim'],'ArrowDown')
  self.form(p,'form-mark','#evga-cov-mark',['mark'])
  self.part_sweep(p,'direct',DIRECT_PARTS,'normal')
  self.select(p,'#evga-doc-asset-mode','history');self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes('Installed Palace geometry loaded')")
  self.pose(p,'documentary','console');self.native_ray(p,'history-console','documentary',self.owner_names('history','113'),'113',pose=False)
  self.pose(p,'documentary','rack');self.native_ray(p,'history-rack','documentary',self.owner_names('history','162'),'162',pose=False)
  self.part_sweep(p,'history',HISTORY_PARTS,'normal')
  self.select(p,'#evga-doc-asset-mode','direct');self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes('Original metric GLB loaded')");self.snap(p,'direct-restored')
 def part_path(self,p,asset,target,name):
  l=p.locator('#evga-doc-part');options=DIRECT_PARTS if asset=='direct'else HISTORY_PARTS
  a=self.snap(p,name+':before');old=a['documentary']['part'];require(a['documentary']['assetMode']==asset and old in options and target in options and old!=target,'exact distinct current native documentary path endpoints')
  actual=l.locator('option').evaluate_all('(a)=>a.map(o=>({value:o.value,disabled:o.disabled,selected:o.selected}))');require(actual==[dict(value=v,disabled=False,selected=v==old)for v in options]and l.input_value()==old,'exact current source-native documentary select option roster before path')
  i,j=options.index(old),options.index(target);step=1 if j>i else -1
  straight=[['ArrowDown'if step==1 else'ArrowUp',options[k]]for k in range(i+step,j+step,step)]
  home=([['Home',options[0]]]if i else[])+[['ArrowDown',options[k]]for k in range(1,j+1)]
  end=([['End',options[-1]]]if i!=len(options)-1 else[])+[['ArrowUp',options[k]]for k in range(len(options)-2,j-1,-1)]
  path=min((straight,home,end),key=len);require(path and path[-1][1]==target,'exact finite native keyboard path')
  l.focus()
  for key,value in path:
   l.press(key);require(l.input_value()==value,'actual native keyboard documentary intermediate selection')
  l.press('Tab');z=self.snap(p,name+':after');require(z['documentary']['assetMode']==asset and z['documentary']['part']==target and z['raw']==a['raw']and z['writes']==a['writes']and z['lease']==a['lease'],'actual complete named documentary keyboard path, no fictional write')
  self.actions.append(dict(kind='partPath',name=name,id=target,asset=asset,path=path,before=a['name'],after=z['name']))
  return z
 def part_sweep(self,p,asset,options,prefix):
  l=p.locator('#evga-doc-part');actual=l.locator('option').evaluate_all('(a)=>a.map(x=>x.value)');require(actual==options,'exact native documentary part roster')
  def visit(v,kind,key):
   tag=prefix+'-'+kind+'-'+asset+'-'+v;a=self.snap(p,tag+':before');require(l.input_value()!=v,'distinct native source part selection');l.focus();l.press(key);require(l.input_value()==v,'single native key selects exact part');l.press('Tab');p.wait_for_timeout(40)
   camera=self.camera(p,'documentary');labelBefore=self.floating_label(p);z=self.snap(p,tag+':after');labelAfter=self.floating_label(p)
   require(labelBefore==labelAfter and z['documentary']['part']==v and z['documentary']['labelHidden']==labelAfter['hidden'] and labelAfter['documentToken']==z['documentToken'] and labelAfter['dataset']==z['documentary']['labelDataset'],'exact current native source part label owner and source snapshot')
   self.actions.append(dict(kind=kind,name=tag,id=v,asset=asset,before=a['name'],after=z['name'],camera=camera,floatingLabelBefore=labelBefore,floatingLabelAfter=labelAfter))
  if l.input_value()==options[-1]:visit(options[0],'partPrime','Home')
  visit(options[-1],'partPrime','End')
  for v in options:visit(v,'part','Home'if v==options[0]else'ArrowDown')
 def pointer(self):
  p=self.page(self.context(touch=True),'pointer',seed_enabled=True);self.ready(p);self.click(p,'#evga-doc-label-toggle');self.preview(p,'lid','pointer-lid-open')
  for kind in ('mouse','pen','touch'):
   self.native_ray(p,'pointer-desk-'+kind,'desk',names_for(['face','A']),['face','A'],kind)
   self.pose(p,'documentary','coupon');self.native_ray(p,'pointer-doc-'+kind,'documentary',self.owner_names('direct','125'),'125',kind,pose=False)
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for(['mark']));a=self.snap(p,'drag-before')
  x,y=hit['x'],hit['y'];self.native(p,'mouse','down',x,y)
  for i in range(1,6):self.native(p,'mouse','move',x+9*i,y+4*i)
  self.native(p,'mouse','up',x+45,y+20);z=self.snap(p,'drag-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'native drag cannot append')
  self.actions.append(dict(kind='drag',before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for(['mark']));a=self.snap(p,'touch-cancel-before');self.native(p,'touch','down',hit['x'],hit['y']);self.native(p,'touch','cancel',hit['x'],hit['y']);z=self.snap(p,'touch-cancel-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'actual touch cancellation');self.actions.append(dict(kind='touchCancel',before=a['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit']))
  self.native_ray(p,'touch-recovery','desk',names_for(['mark']),['mark'],'touch')
  for kind in ('mouse','pen'):
   self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for(['face','B']));a=self.snap(p,'unheld-'+kind+'-before');x,y=hit['x'],hit['y'];self.native(p,kind,'down',x,y);cd,_=self.info(p);cd.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x+35,y=y+10,buttons=0,pointerType=kind));z=self.snap(p,'unheld-'+kind+'-after');require(cam['matrix']==self.camera(p,'desk')['matrix']and a['raw']==z['raw']and a['writes']==z['writes'],'unheld native pointer camera cannot move or write');self.actions.append(dict(kind='unheld',pointer=kind,before=a['name'],after=z['name'],camera=cam,afterCamera=self.camera(p,'desk'),geometry=g['id'],point=[x,y],hit=hit['hit']))
  # Actual native capture challenge for both original source canvas and
  # detached teaching rig: separately release and held move, all pointer types.
  for renderer,names,act in [('desk',names_for(['face','B']),['face','B']),('documentary',self.owner_names('direct','125'),'125')]:
   id=DESK if renderer=='desk'else DOC
   for pointer in ('mouse','pen','touch'):
    for mode in ('release','move'):
     self.pose(p,renderer,'cards'if renderer=='desk'else'coupon');cam=self.camera(p,renderer);g=self.geometry_for(p,renderer);hit=locate(cam,g,names,documentary=renderer=='documentary');x,y=hit['x'],hit['y'];name='overlay-'+renderer+'-'+mode+'-'+pointer
     if pointer!='touch':
      cd,_=self.info(p);cd.send('Input.dispatchMouseEvent',dict(type='mouseMoved',x=x,y=y,buttons=0,pointerType=pointer));p.wait_for_timeout(80);c=self.camera(p,renderer);require(c['matrix']==cam['matrix']and c['projection']==cam['projection'],'actual unheld preposition does not move source camera')
     a=self.snap(p,name+':before');self.native(p,pointer,'down',x,y);cover=lossless(p,'v=>__evgaQA.coverPhysical(v)',dict(id=id,x=x,y=y,pointer=pointer));checkpoints=[]
     if mode=='move':self.native(p,pointer,'move',x+3,y+1);checkpoints.append(lossless(p,'t=>__evgaQA.overlayCheckpoint(t)','pointermove'))
     self.native(p,pointer,'up',x+3 if mode=='move'else x,y+1 if mode=='move'else y);checkpoints.append(lossless(p,'t=>__evgaQA.overlayCheckpoint(t)','pointerup'))
     uncover=lossless(p,'()=>__evgaQA.uncoverPhysical()');z=self.snap(p,name+':after');afterCam=self.camera(p,renderer)
     require(a['raw']==z['raw']and a['writes']==z['writes']and drawing_view(a)==drawing_view(z)and cam['matrix']==afterCam['matrix']and cam['projection']==afterCam['projection'],'actual foreign physical overlay cannot write, select or move source camera')
     self.actions.append(dict(kind='overlayRelease'if mode=='release'else'overlayMove',name=name,renderer=renderer,pointer=pointer,before=a['name'],after=z['name'],camera=cam,afterCamera=afterCam,geometry=g['id'],point=[x,y],hit=hit['hit'],cover=cover,uncover=uncover,captureCheckpoints=checkpoints))
    self.native_ray(p,'overlay-recovery-'+renderer+'-'+pointer,renderer,names,act,pointer,pose=False)
 def authority(self):
  c=self.context();p=self.page(c,'writer',seed_enabled=True);self.ready(p);peer=self.page(c,'peer');self.ready(peer,writer=False)
  a=self.snap(peer,'peer-denied-before');self.click(peer,'#evga-cov-claim');self.wait(peer,"()=>document.getElementById('evga-cov-status').textContent.includes('No exclusive lock')");z=self.snap(peer,'peer-denied-after');require(a['raw']==z['raw']and a['writes']==z['writes'],'peer denied')
  self.native_ray(p,'writer-select','desk',names_for(['face','B']),['face','B']);self.wait(peer,"()=>document.getElementById('evga-cov-face').value==='B'")
  a=self.snap(p,'aba-before');raw=a['raw'];other=state(raw);other.update(face='A',revision=other['revision']+1);peer.evaluate('([a,b])=>{__evgaQA.driverRaw(a);__evgaQA.driverRaw(b)}',[canonical(other),raw])
  self.wait(p,"()=>document.getElementById('evga-cov-status').textContent.includes('retired authority')");z=self.snap(p,'aba-after');require(z['raw']==raw and z['writes']==a['writes']and z['ledger']['claim']is True and z['ledger']['authority']=='Read only','native ABA retirement')
  self.wait(peer,"()=>!document.getElementById('evga-cov-claim').disabled");self.click(peer,'#evga-cov-claim');self.ready(peer);self.native_ray(peer,'exclusive-successor','desk',names_for(['mark']),['mark']);self.actions.append(dict(kind='authority',before=a['name'],after=z['name'],peer=self.snap(peer,'successor-final')['name']))
 def consent(self):
  p=self.page(self.context(),'consent',seed_enabled=True);self.ready(p);a=self.snap(p,'consent-start');s=state(a['raw']);s.update(revision=11,face='B',profile='rim',site='P37',counts={'A':{'even':1,'centre':2,'rim':0},'B':{'even':0,'centre':0,'rim':2}});raw=canonical(s).encode()
  self.file(p,'valid-cancel.json',raw);self.wait(p,"()=>document.getElementById('evga-cov-consent').open");self.click(p,'#evga-cov-reject');z=self.snap(p,'dialog-rejected');require(z['raw']==a['raw']and z['writes']==a['writes'],'dialog reject exact')
  cd,_=self.info(p);before=self.snap(p,'chooser-cancel-before');on=cd.send('Page.setInterceptFileChooserDialog',{'enabled':True,'cancel':True});self.click(p,'#evga-cov-file');self.wait(p,"()=>__evgaQA.evidence().events.some(x=>x.type==='cancel'&&x.id==='evga-cov-file'&&x.trusted&&x.ordinal>"+str(before['ordinal'])+")");off=cd.send('Page.setInterceptFileChooserDialog',{'enabled':False});after=self.snap(p,'chooser-cancel-after');self.actions.append(dict(kind='chooserCancel',before=before['name'],after=after['name'],enable=on,disable=off));require(before['raw']==after['raw']and before['writes']==after['writes'],'actual chooser cancel no write')
  for name,b in [('bad-utf8.json',bytes([255])),('bad-bom.json',bytes([239,187,191])+raw),('bad-report.json',b'{"schema":"bts.evg810.coverage-report.v1"}')]:
   z=self.file(p,name,b);require(not z['ledger']['modal']and z['raw']==a['raw']and z['writes']==a['writes'],'invalid file no modal/write')
  self.file(p,'valid-import.json',raw);self.wait(p,"()=>document.getElementById('evga-cov-consent').open");before=self.snap(p,'valid-modal');self.click(p,'#evga-cov-accept');after=self.snap(p,'valid-accepted');s['revision']=max(state(a['raw'])['revision']+1,s['revision']);require(after['raw']==canonical(s)and after['writes']==a['writes']+1,'exact imported revision')
  self.actions.append(dict(kind='consent',before=before['name'],after=after['name'],input='valid-import.json'));self.export(p,'#evga-cov-save','import-state');self.export(p,'#evga-cov-report','import-report');self.reload(p);require(self.snap(p,'import-reload')['raw']==after['raw'],'exact reload')
 def integrity(self):
  corrupt='wrong'+chr(0)+chr(0xd800)+chr(10);c=self.context();p=self.page(c,'bad-storage',seed=corrupt,seed_enabled=True);self.ready(p,writer=False);self.wait(p,"()=>document.getElementById('evga-cov-reading').textContent==='No verified fictional coverage record.'");a=self.snap(p,'corrupt-start')
  require(a['raw']==corrupt and a['ledger']['save'] is True and a['ledger']['report'] is True and a['ledger']['controls'] is True and a['writes']==0 and a['ledger']['modelHidden']and a['ledger']['chartHidden']and a['ledger']['records']==[],'exact corrupt raw held; no invented state')
  peer=self.page(c,'integrity-peer','/qa-peer.html');valid=canonical(dict(state(None),revision=2,face='A'));peer.evaluate('r=>__evgaQA.driverRaw(r)',valid)
  self.wait(p,"()=>!document.getElementById('evga-cov-claim').disabled");self.click(p,'#evga-cov-claim');self.ready(p);z=self.snap(p,'integrity-recovered');require(z['raw']==valid and z['writes']==0,'peer corrected, no invented write');self.export(p,'#evga-cov-save','recovered-state');peer.evaluate('r=>__evgaQA.driverRaw(r)',corrupt);self.wait(p,"()=>document.getElementById('evga-cov-reading').textContent.startsWith('Last verified snapshot, not current')");end=self.snap(p,'integrity-retired');require(end['ledger']['authority']=='Read only'and end['ledger']['chartNote']=='Last verified fictional maps only; current record unknown.'and end['writes']==z['writes'],'corrupt peer retirement')
 def gl(self):
  self.server.delay=True;p=self.page(self.context(),'gl',seed_enabled=True,wait='domcontentloaded');self.wait(p,"()=>__evgaQA.snapshot().graphics['evga-doc-model'].lost===false");require(self.server.pending.wait(8),'actual native GLB request still delayed');self.ready(p,doc=False)
  a=self.snap(p,'delayed-before-loss');require(a['documentary']['ready'] is None,'asset not loaded')
  self.gl_cycle(p,DOC,'delayed-documentary',restore_wait=False);self.server.release.set();self.server.delay=False;self.ready(p);a=self.snap(p,'delayed-ready');require(a['documentary']['ready']=='true','actual delayed asset recovered')
  self.gl_cycle(p,DESK,'ledger-live');self.gl_cycle(p,DOC,'documentary-live')
 def gl_cycle(self,p,id,name,restore_wait=True):
  a=self.snap(p,name+':before-loss');p.evaluate('id=>__evgaQA.gl(id,"lose")',id);p.wait_for_function('([id,ord])=>__evgaQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextlost"&&x.stage==="post-task"&&x.trusted&&x.defaultPrevented&&x.ordinal>ord)',arg=[id,a['ordinal']])
  h=self.snap(p,name+':held');require(h['graphics'][id]['lost'] is True,'genuine native context lost')
  if id==DESK:require(h['ledger']['authority']=='Read only' and h['ledger']['controls'] is True,'ledger authority held')
  else:require(h['documentary']['ready'] is None and h['documentary']['labelHidden'] is True,'documentary no current ready or projected label while lost')
  if id==DESK:
   l=p.locator('#evga-cov-reset');l.scroll_into_view_if_needed();bb=l.bounding_box();require(bb and not l.is_enabled(),'actual held ledger reset disabled');p.mouse.click(bb['x']+bb['width']/2,bb['y']+bb['height']/2)
  else:
   if restore_wait:
    self.part_path(p,h['documentary']['assetMode'],'125'if h['documentary']['part']!='125'else'118',name+'-held-part-path');require(self.snap(p,name+':held-passive-part')['documentary']['labelHidden'] is True,'native held part text cannot show stale projection')
   self.theme(p,'dark'if h['theme']=='light'else'light')
  held_action=self.snap(p,name+':held-action');require(held_action['graphics'][id]['draws']==h['graphics'][id]['draws']and held_action['raw']==h['raw']and held_action['writes']==h['writes'],'native held attempted action cannot draw/write')
  p.evaluate('id=>__evgaQA.gl(id,"restore")',id);p.wait_for_function('([id,ord])=>__evgaQA.evidence().events.some(x=>x.id===id&&x.type==="webglcontextrestored"&&x.stage==="post-task"&&x.trusted&&x.ordinal>ord)',arg=[id,h['ordinal']]);p.wait_for_timeout(160)
  if restore_wait:self.ready(p)
  z=self.snap(p,name+':after-restore');require(a['raw']==z['raw'] and a['writes']==z['writes'] and z['graphics'][id]['lost'] is False,'exact held raw/write and genuine restored context')
  self.actions.append(dict(kind='gl',canvas=id,name=name,before=a['name'],held=h['name'],heldAction=held_action['name'],after=z['name'],pendingAsset=not restore_wait))
 def lifecycle(self):
  c=self.context();p=self.page(c,'lifecycle',seed_enabled=True);self.ready(p);self.native_ray(p,'lifecycle-write','desk',names_for(['face','A']),['face','A']);peer=self.page(c,'lifecycle-peer');self.ready(peer,writer=False)
  p.evaluate('()=>__evgaQA.latePagehide()');a=self.snap(p,'life-armed');self.flush(p);p.goto(self.origin+'/qa-peer.html',wait_until='load');self.confirm_frame(p);self.wait(peer,"()=>!document.getElementById('evga-cov-claim').disabled");self.snap(peer,'life-peer-empty');self.click(peer,'#evga-cov-claim');self.ready(peer)
  self.native_ray(peer,'lifecycle-successor','desk',names_for(['mark']),['mark']);self.flush(p);self.arm_breakpoints(p);p.goto(self.origin+ROOT,wait_until='load');self.confirm_frame(p);self.ready(p,writer=False)
  self.actions.append(dict(kind='lifecycle',before=a['name'],after=self.snap(p,'life-returned')['name'],peer=self.snap(peer,'life-peer')['name']))
 def viewport(self):
  p=self.page(self.context(),'viewport',seed_enabled=True);self.ready(p);failures=[]
  for id in (DOC,DESK):
   self.pose(p,'documentary'if id==DOC else'desk','whole'if id==DOC else'overview')
   for name,css,want in [('collapsed',{'display':'none'},'dark'),('positive',{'display':'block','width':'242.4px','height':'300px'},'light'),('fractional',{'width':'242.8px','height':'300px'},'dark'),('subpixel',{'width':'.25px','height':'.25px'},'light'),('recovered',{'width':'270px','height':'300px'},'dark')]:
    tag='viewport-'+id+'-'+name;a=self.snap(p,tag+':before');p.evaluate('o=>__evgaQA.armLayout(o)',dict(canvas=id,target='themeToggle',event='click',css=css));self.theme(p,want);z=self.snap(p,tag+':after')
    self.actions.append(dict(kind='viewport',canvas=id,name=name,before=a['name'],after=z['name']))
    if name in ('collapsed','subpixel'):
     if id==DOC and (z['documentary']['labelHidden'] is not True or z['documentary']['ready'] is not None):failures.append('stale documentary frame/label '+name)
     if not(z['graphics'][id]['draws']==a['graphics'][id]['draws'] ):failures.append('actual invalid viewport native draw '+id+' '+name)
    else:
     expect=[270,300]if name=='recovered'else[242,300]
     if not(z['graphics'][id]['backing']==expect and z['graphics'][id]['badDraws']==a['graphics'][id]['badDraws'] ):failures.append('actual positive/fractional backing '+id+' '+name)
   p.evaluate('id=>__evgaQA.clearLayout(id)',id);self.theme(p,'light');self.snap(p,'viewport-return-'+id)
  require(not failures,'; '.join(failures))
 def focus(self):
  c=self.context(touch=True);p=self.page(c,'focus-source',seed_enabled=True);self.ready(p);peer=self.page(c,'focus-peer','/qa-peer.html');bc=self.b.new_browser_cdp_session()
  driver=pathlib.Path(os.environ['EVGA_FOCUS_DRIVER_ROOT']).resolve()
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
   activate('source',kind+'-armed');self.pose(p,'desk','cards');cam=self.camera(p,'desk');g=self.geometry_for(p,'desk');hit=locate(cam,g,names_for(['face','A']));a=self.snap(p,'focus-'+kind+'-before')
   self.native(p,kind,'down',hit['x'],hit['y']);activate('peer',kind+'-departed');mid=self.snap(p,'focus-'+kind+'-departed')
   require(not mid['focused'] or mid['hidden'],'genuine source focus departure')
   if kind=='mouse':
    self.wait(p,'()=>document.hidden===true');self.snap(p,'hidden-theme-before');p.evaluate("()=>__evgaQA.hiddenTheme('dark')");p.wait_for_timeout(100);self.snap(p,'hidden-theme-held')
   activate('source',kind+'-returned');
   if kind=='mouse':
    self.wait(p,'()=>document.hidden===false');p.wait_for_timeout(100);self.snap(p,'hidden-theme-returned')
   self.native(p,kind,'up',hit['x'],hit['y']);z=self.snap(p,'focus-'+kind+'-after')
   require(a['raw']==z['raw'] and a['writes']==z['writes'],'native focus gesture cannot append')
   self.actions.append(dict(kind='focus',pointer=kind,before=a['name'],departed=mid['name'],after=z['name'],camera=cam,geometry=g['id'],point=[hit['x'],hit['y']],hit=hit['hit'],afterCamera=self.camera(p,'desk'),targets=targets))
   self.native_ray(p,'focus-recovery-'+kind,'desk',names_for(['face','A']),['face','A'],kind)
 def scroll_receipt(self,p):
  return lossless(p,"()=>({root:[scrollX,scrollY],locals:[...document.querySelectorAll('.evga-scroll')].map(e=>[e.scrollLeft,e.scrollTop])})")
 def restore_scroll(self,p,v):
  p.evaluate("v=>{document.querySelectorAll('.evga-scroll').forEach((e,i)=>e.scrollTo({left:v.locals[i][0],top:v.locals[i][1],behavior:'instant'}));window.scrollTo({left:v.root[0],top:v.root[1],behavior:'instant'})}",v)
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
  return lossless(p,"""()=>{const e=document.getElementById('evga-doc-part-label'),v=document.getElementById('evga-doc-viewport'),canvas=document.getElementById('evga-doc-model'),check=document.getElementById('evga-doc-label-toggle'),s=getComputedStyle(e),rect=r=>[r.x,r.y,r.width,r.height],r=e.getBoundingClientRect(),nodes=[],members=[];const walker=document.createTreeWalker(e,NodeFilter.SHOW_TEXT);let n;while(n=walker.nextNode()){const i=nodes.length,own=n.parentElement,st=getComputedStyle(own),path=[];for(let q=own;q!==e;q=q.parentElement)path.unshift([...q.parentElement.children].indexOf(q));const owner={path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(own.getBoundingClientRect())};const line=document.createRange();line.selectNodeContents(n);nodes.push({node:i,text:n.data,...owner,lines:[...line.getClientRects()].map(rect)});for(let k=0;k<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(k)),j=k+c.length;if(!/\\s/u.test(c)){const range=document.createRange();range.setStart(n,k);range.setEnd(n,j);members.push({char:c,offset:k,end:j,node:i,rect:rect(range.getBoundingClientRect()),font:st.fontFamily,size:st.fontSize,weight:st.fontWeight,fontStyle:st.fontStyle,fontQuery:st.fontStyle+' '+st.fontWeight+' '+st.fontSize+' '+st.fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(st.fontStyle+' '+st.fontWeight+' '+st.fontSize+' '+st.fontFamily.split(',')[0].trim(),(st.textTransform==='uppercase'?c.toUpperCase():c)),color:st.color,transform:st.textTransform,letterSpacing:st.letterSpacing,opacity:st.opacity,owner})}k=j}}
   return {id:e.id,tag:e.tagName,rootTag:e.tagName,owner:e.isConnected&&e.ownerDocument===document&&e.parentElement===v&&canvas.parentElement===v,parent:v.id,canvas:canvas.id,documentToken:__evgaQA.evidence().documentToken,timeOrigin:performance.timeOrigin,offsetOwner:e.offsetParent===v,dataset:Object.fromEntries(['anchorX','anchorY','sourcePart','sourceAsset','shifted'].filter(k=>Object.hasOwn(e.dataset,k)).map(k=>[k,e.dataset[k]])),labelClient:[e.clientWidth,e.clientHeight],labelScroll:[e.scrollWidth,e.scrollHeight],rootFontSize:getComputedStyle(document.documentElement).fontSize,maxWidth:e.style.maxWidth,boxSizing:s.boxSizing,whiteSpace:s.whiteSpace,overflowWrap:s.overflowWrap,wordBreak:s.wordBreak,checked:check.checked,hidden:e.hidden,text:e.textContent,theme:document.documentElement.dataset.theme,rect:{x:r.x,y:r.y,width:r.width,height:r.height},viewport:rect(v.getBoundingClientRect()),client:[document.documentElement.clientWidth,innerHeight],left:e.style.left,top:e.style.top,display:s.display,visibility:s.visibility,position:s.position,pointerEvents:s.pointerEvents,zIndex:s.zIndex,transform:s.transform,background:s.backgroundColor,border:s.borderColor,opacity:s.opacity,style:{font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,fontStyle:s.fontStyle,color:s.color,transform:s.textTransform,letterSpacing:s.letterSpacing,opacity:s.opacity},fontQuery:s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily.split(',')[0].trim(),e.textContent),nodes,members,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style}))}}
  """)
 def title_platform_font(self,p,selector):
  require(selector=='h1.pageTitle','only exact source H1 native platform font')
  s,n=self.info(p);require(n.get('fontDomain',{}).get('blank',{}).get('url')=='about:blank','native early CSS domain already enabled')
  root=s.send('DOM.getDocument',{'depth':0})['root'];node=s.send('DOM.querySelector',{'nodeId':root['nodeId'],'selector':selector})['nodeId'];require(node>0,'exact current native H1 CDP node')
  desc=s.send('DOM.describeNode',{'nodeId':node,'depth':0})['node'];fonts=s.send('CSS.getPlatformFontsForNode',{'nodeId':node})['fonts'];frame=s.send('Page.getFrameTree')['frameTree']['frame']
  require(desc['nodeName']=='H1'and desc['localName']=='h1'and desc['nodeId']==node and desc['backendNodeId']>0,'exact native typed H1 font owner')
  selected=[v for v in fonts if v['isCustomFont']is False and v['glyphCount']>0];require(len(selected)==0,'this source H1 contains only pinned custom Futura characters');return {'selector':selector,'nativeNode':{'nodeId':node,'backendNodeId':desc['backendNodeId'],'nodeName':desc['nodeName'],'localName':desc['localName']},'fonts':fonts,'frame':{'id':frame['id'],'loaderId':frame['loaderId'],'url':frame['url']},'target':n['fontDomain']['target'],'fallback':None}
 def image(self,p,selector,name,kind='element'):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact screenshot locator');rect=self.center(p,l,name)
  if kind=='photo':p.wait_for_function('s=>{const e=document.querySelector(s);return e?.complete&&e.naturalWidth>0}',arg=selector,timeout=30000)
  camBefore=geoBefore=labelBefore=None
  if kind=='webgl':
   k='documentary'if selector=='#'+DOC else'desk';camBefore=self.camera(p,k);geoBefore=self.geometry_for(p,k)['id'];labelBefore=self.floating_label(p)if k=='documentary'else None
  nativeBefore=self.snap(p,name+':image-before');require(rect is not None,'visible native screenshot owner')
  x,y,w,h=map(rect.get,['x','y','width','height']);vp=p.viewport_size;require(x>=0 and y>=0 and x+w<=vp['width'] and y+h<=vp['height'],'native element screenshot wholly inside viewport '+name)
  clip=[max(0,math.floor(x)),max(0,math.floor(y)),min(vp['width'],math.ceil(x+w)),min(vp['height'],math.ceil(y+h))];screen=p.screenshot(animations='disabled');full=self.out/(name+'-viewport.png');full.write_bytes(screen)
  crop=Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip));buf=io.BytesIO();crop.save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(name+'.png');dest.write_bytes(raw)
  detail=l.evaluate("e=>({tag:e.tagName,id:e.id,connected:e.isConnected,ownerDocument:e.ownerDocument===document,parentTag:e.parentElement?.tagName,parentId:e.parentElement?.id,classes:[...e.classList],text:e.textContent,rect:{x:e.getBoundingClientRect().x,y:e.getBoundingClientRect().y,width:e.getBoundingClientRect().width,height:e.getBoundingClientRect().height},theme:document.documentElement.dataset.theme,style:{font:getComputedStyle(e).fontFamily,size:getComputedStyle(e).fontSize,weight:getComputedStyle(e).fontWeight,fontStyle:getComputedStyle(e).fontStyle,color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor,transform:getComputedStyle(e).textTransform,letterSpacing:getComputedStyle(e).letterSpacing,opacity:getComputedStyle(e).opacity},fontQuery:getComputedStyle(e).fontStyle+' '+getComputedStyle(e).fontWeight+' '+getComputedStyle(e).fontSize+' '+getComputedStyle(e).fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(getComputedStyle(e).fontStyle+' '+getComputedStyle(e).fontWeight+' '+getComputedStyle(e).fontSize+' '+getComputedStyle(e).fontFamily.split(',')[0].trim(),e.textContent),viewer:globalThis.BTSViewer?.color?.(),range:[...(()=>{const r=document.createRange();r.selectNodeContents(e);return r.getClientRects()})()].map(x=>[x.x,x.y,x.width,x.height])})")
  if kind=='webgl':
   k='documentary'if selector=='#'+DOC else'desk';detail['cameraBefore']=camBefore;detail['geometryBefore']=geoBefore;detail['camera']=self.camera(p,k);detail['geometry']=self.geometry_for(p,k)['id'];detail['floatingLabelBefore']=labelBefore;detail['floatingLabelAfter']=self.floating_label(p)if k=='documentary'else None

  if kind=='file':detail['input']=l.locator('input').evaluate('e=>({id:e.id,tag:e.tagName,type:e.type,rect:[e.getBoundingClientRect().x,e.getBoundingClientRect().y,e.getBoundingClientRect().width,e.getBoundingClientRect().height]})')
  if kind=='photo':detail['photo']=l.evaluate("e=>({src:e.currentSrc,complete:e.complete,width:e.naturalWidth,height:e.naturalHeight,owner:e.isConnected&&e.ownerDocument===document&&e.closest('article.evga0807')===document.querySelector('article.evga0807'),fit:getComputedStyle(e).objectFit,position:getComputedStyle(e).objectPosition,padding:getComputedStyle(e).padding,border:getComputedStyle(e).borderWidth})")
  if kind=='role':
   detail.update(l.evaluate("e=>{const w=document.createTreeWalker(e,NodeFilter.SHOW_TEXT),members=[],nodes=[];let n;const rect=x=>[x.x,x.y,x.width,x.height];while(n=w.nextNode()){const node=nodes.length,own=n.parentElement,s=getComputedStyle(own),path=[];for(let q=own;q!==e;q=q.parentElement)path.unshift([...q.parentElement.children].indexOf(q));const b=own.getBoundingClientRect();nodes.push({node,text:n.data,path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b),lines:[...(()=>{const a=document.createRange();a.selectNodeContents(n);return a.getClientRects()})()].map(rect)});for(let i=0;i<n.data.length;){const c=String.fromCodePoint(n.data.codePointAt(i)),j=i+c.length;if(!/\\s/u.test(c)){const r=document.createRange();r.setStart(n,i);r.setEnd(n,j);const a=r.getBoundingClientRect();members.push({char:c,offset:i,end:j,node,rect:rect(a),font:s.fontFamily,size:s.fontSize,weight:s.fontWeight,fontStyle:s.fontStyle,fontQuery:s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(s.fontStyle+' '+s.fontWeight+' '+s.fontSize+' '+s.fontFamily.split(',')[0].trim(),(s.textTransform==='uppercase'?c.toUpperCase():c)),color:s.color,transform:s.textTransform,letterSpacing:s.letterSpacing,opacity:s.opacity,owner:{path,tag:own.tagName,connected:own.isConnected,within:e.contains(own),rect:rect(b)}})}i=j}}return{members,nodes,fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style})),rootTag:e.tagName}}"))
  if kind=='role' and selector=='h1.pageTitle':detail['platformFont']=self.title_platform_font(p,selector)
  if kind=='chart':detail['chart']=lossless(p,'id=>__evgaQA.chartNative(id)',selector[1:])
  nativeAfter=self.snap(p,name+':image-after')
  self.restore_scroll(p,old);self.images.append(dict(name=name,selector=selector,kind=kind,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,detail=detail,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old,restoredScroll=self.scroll_receipt(p)));return detail
 def center_row(self,p,tr,name):
  tr.evaluate("e=>{const r=e.getBoundingClientRect();window.scrollTo({left:0,top:Math.max(0,Math.min(document.documentElement.scrollHeight-innerHeight,Math.round(scrollY+r.y+r.height/2-innerHeight/2))),behavior:'instant'})}");p.wait_for_timeout(60);b=tr.bounding_box();self.preassert.append(dict(name=name,page=self.info(p)[1]['id'],bbox=b,owner={'tag':'TR','client':[p.viewport_size['width'],p.viewport_size['height']]}));require(b and b['y']>=0 and b['y']+b['height']<=p.viewport_size['height'],'whole native table row visible')
 def table_metrics(self,l):
  return l.evaluate("e=>{const b=e.getBoundingClientRect(),s=getComputedStyle(e);return {rect:[b.x,b.y,b.width,b.height],client:[e.clientWidth,e.clientHeight],offset:[e.offsetWidth,e.offsetHeight],scroll:[e.scrollWidth,e.scrollHeight],clientInset:[e.clientLeft,e.clientTop],border:[s.borderLeftWidth,s.borderTopWidth,s.borderRightWidth,s.borderBottomWidth],transform:s.transform,direction:s.direction,overflow:[s.overflowX,s.overflowY],connected:e.isConnected,documentOwner:e.ownerDocument===document,tag:e.tagName}}")
 def table_physical(self,m,d):
  x,y,w,h=m['rect'];require(m['client']==d['client'] and m['scroll']==d['scroll'] and m['clientInset']==[0,0] and m['border']==['0px']*4 and m['transform']=='none' and m['direction']=='ltr' and m['overflow']==['auto','auto'] and m['tag']=='DIV'and m['connected']is True and m['documentOwner']is True,'exact native source untransformed borderless table scroll owner')
  require(m['offset']==[math.floor(w+.5),math.floor(h+.5)],'exact native CSSOM integer offset rounding from owner physical rectangle')
  gutter=[a-b for a,b in zip(m['offset'],m['client'])];require(all(type(v)is int and 0<=v<=32 for v in gutter),'exact finite native measured table scrollbar gutters')
  physical=[w-gutter[0],h-gutter[1]];require(all(v>0 for v in physical)and [math.floor(v+.5)for v in physical]==m['client'],'exact fractional table scrollport and rounded client dimensions')
  return [x,y,*physical]
 def table_tiles(self,p,name,selector):
  old=self.scroll_receipt(p);l=p.locator(selector);require(l.count()==1,'exact table scroll owner')
  dims=l.evaluate('e=>({client:[e.clientWidth,e.clientHeight],scroll:[e.scrollWidth,e.scrollHeight],rows:e.querySelectorAll("tr").length})')
  maximum=max(0,dims['scroll'][0]-dims['client'][0]);offsets=sorted(set([*range(0,maximum+1,max(1,dims['client'][0]-16)),maximum]))
  rows=list(range(dims['rows']));require(rows[0]==0,'actual table rows')
  for j,row in enumerate(rows):
   tr=l.locator('tr').nth(row);content=l.evaluate("(e,i)=>{const r=e.querySelectorAll('tr')[i].getBoundingClientRect(),b=e.getBoundingClientRect();return {top:r.y-b.y-e.clientTop+e.scrollTop,height:r.height,clientTop:e.clientTop}}",row);top=max(0,min(dims['scroll'][1]-dims['client'][1],math.floor(content['top']+content['height']/2-dims['client'][1]/2+.5)));l.evaluate('(e,y)=>e.scrollTo({left:0,top:y,behavior:"instant"})',top);p.wait_for_timeout(40);self.center_row(p,tr,name+'-'+str(row))
   for k,x in enumerate(offsets):
    l.evaluate('(e,v)=>e.scrollTo({left:v[0],top:v[1],behavior:"instant"})',[x,top]);p.wait_for_timeout(40)
    ownerBefore=self.table_metrics(l);physical=self.table_physical(ownerBefore,dims);rb=tr.bounding_box();vp=p.viewport_size;X,Y,W,H=physical
    clip=[max(0,math.floor(X)),max(0,math.floor(rb['y'])),min(vp['width'],math.ceil(X+W)),min(vp['height'],math.ceil(rb['y']+rb['height']))]
    require(clip[2]>clip[0] and clip[3]>clip[1] and rb['y']>=0 and rb['y']+rb['height']<=vp['height'] and rb['y']>=Y-.03125 and rb['y']+rb['height']<=Y+H+.03125 and content['clientTop']==ownerBefore['clientInset'][1],'actual whole source row inside exact fractional native scrollport and viewport')
    nativeBefore=self.snap(p,name+'-'+str(j)+'-'+str(k)+':image-before');screen=p.screenshot(animations='disabled');n=name+'-'+str(j)+'-'+str(k);full=self.out/(n+'-viewport.png');full.write_bytes(screen);buf=io.BytesIO();Image.open(io.BytesIO(screen)).convert('RGB').crop(tuple(clip)).save(buf,format='PNG');raw=buf.getvalue();dest=self.out/(n+'.png');dest.write_bytes(raw)
    receipt=l.evaluate("(e,row)=>{const r=x=>[x.x,x.y,x.width,x.height],tr=e.querySelectorAll('tr')[row];return {left:e.scrollLeft,top:e.scrollTop,rect:r(e.getBoundingClientRect()),ownerTag:e.tagName,ownerClass:e.className,ownerConnected:e.isConnected,ownerTable:e.querySelector('table > tbody')?.id,documentOwner:e.ownerDocument===document,rowRect:r(tr.getBoundingClientRect()),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight,style:f.style})),row:row,tag:tr.tagName,connected:tr.isConnected,within:e.contains(tr),selected:tr.dataset.selected??null,cells:[...tr.cells].map((c,cell)=>{const q=getComputedStyle(c),members=[],nodes=[],w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode()){const node=nodes.length,own=n.parentElement,st=getComputedStyle(own),path=[];for(let p=own;p!==c;p=p.parentElement)path.unshift([...p.parentElement.children].indexOf(p));const owner={path,tag:own.tagName,connected:own.isConnected,within:c.contains(own),rect:r(own.getBoundingClientRect())};const range=document.createRange();range.selectNodeContents(n);nodes.push({node,text:n.data,...owner,lines:[...range.getClientRects()].map(r)});for(let i=0;i<n.data.length;){const ch=String.fromCodePoint(n.data.codePointAt(i)),j=i+ch.length;if(!/\\s/u.test(ch)){const a=document.createRange();a.setStart(n,i);a.setEnd(n,j);members.push({char:ch,node,offset:i,end:j,rect:r(a.getBoundingClientRect()),font:st.fontFamily,size:st.fontSize,weight:st.fontWeight,fontStyle:st.fontStyle,fontQuery:st.fontStyle+' '+st.fontWeight+' '+st.fontSize+' '+st.fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(st.fontStyle+' '+st.fontWeight+' '+st.fontSize+' '+st.fontFamily.split(',')[0].trim(),(st.textTransform==='uppercase'?ch.toUpperCase():ch)),color:st.color,opacity:st.opacity,transform:st.textTransform,letterSpacing:st.letterSpacing,owner})}i=j}}return{cell,text:c.textContent,rect:r(c.getBoundingClientRect()),font:q.fontFamily,size:q.fontSize,weight:q.fontWeight,fontStyle:q.fontStyle,fontQuery:q.fontStyle+' '+q.fontWeight+' '+q.fontSize+' '+q.fontFamily.split(',')[0].trim(),fontReady:document.fonts.check(q.fontStyle+' '+q.fontWeight+' '+q.fontSize+' '+q.fontFamily.split(',')[0].trim(),c.textContent),color:q.color,background:q.backgroundColor,transform:q.textTransform,letterSpacing:q.letterSpacing,opacity:q.opacity,tag:c.tagName,paired:c.dataset.paired??null,nearest:c.dataset.nearest??null,nodes,members}})}}",row)
    ownerAfter=self.table_metrics(l);require(ownerBefore==ownerAfter and self.table_physical(ownerAfter,dims)==physical and receipt['rect']==ownerBefore['rect'],'same actual native source scrollport before/after compositor')
    nativeAfter=self.snap(p,n+':image-after')
    self.images.append(dict(name=n,selector=selector,kind='table',row=row,offset=x,verticalOffset=top,rowContent=content,actual=receipt,dimensions=dims,ownerMetricsBefore=ownerBefore,ownerMetricsAfter=ownerAfter,page=self.info(p)[1]['id'],file=dest.name,full=full.name,bytes=len(raw),sha256=SHA(raw),fullSha256=SHA(screen),clip=clip,nativeBefore=nativeBefore['name'],nativeAfter=nativeAfter['name'],originalScroll=old))
  self.restore_scroll(p,old)
  for r in self.images:
   if r['name'].startswith(name+'-') and r['kind']=='table':r['restoredScroll']=self.scroll_receipt(p)
 def census(self,p,name):
  value=lossless(p,"()=>{const rr=e=>{const b=e.getBoundingClientRect();return [b.x,b.y,b.width,b.height,b.right,b.bottom]},nodes=[...document.querySelectorAll('html,html *')],map=new Map(nodes.map((e,i)=>[e,i]));return {client:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyClient:document.body.clientWidth,bodyScroll:document.body.scrollWidth,scrollX,inner:innerWidth,theme:document.documentElement.dataset.theme,rows:nodes.map((e,i)=>{const s=getComputedStyle(e);return {i,parent:map.get(e.parentElement)??null,id:e.id,tag:e.tagName,inputType:e instanceof HTMLInputElement?e.type:null,cls:typeof e.className==='string'?e.className:'',display:s.display,visibility:s.visibility,overflowX:s.overflowX,connected:e.isConnected,rect:rr(e),client:e.clientWidth,scroll:e.scrollWidth}}),file:{input:rr(document.getElementById('evga-cov-file')),label:rr(document.getElementById('evga-cov-file').parentElement)}}}")
  snapshot=self.snap(p,name+':layout');value.update(name=name,page=self.info(p)[1]['id'],snapshot=snapshot['name']);self.layout.append(value);require(value['rootScroll']<=value['client'] and value['bodyScroll']<=value['bodyClient'] and value['scrollX']==0,'no actual root/body horizontal overflow')
  f=value['file'];a,b=f['input'],f['label'];require(a[0]>=b[0]-.5 and a[4]<=b[4]+.5 and a[1]>=b[1]-.5 and a[5]<=b[5]+.5,'native chooser contained by label')
 def visual(self,width=1440):
  p=self.page(self.context(width,844 if width<1000 else 1000),'visual',seed_enabled=True);self.ready(p)
  self.part_sweep(p,'direct',DIRECT_PARTS,'width-'+str(width));self.select(p,'#evga-doc-asset-mode','history');self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes('Installed Palace geometry loaded')");self.part_sweep(p,'history',HISTORY_PARTS,'width-'+str(width))
  self.select(p,'#evga-doc-asset-mode','direct');self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes('Original metric GLB loaded')")

  for theme in ('light','dark'):
   self.form(p,'visual-'+theme+'-reset','#evga-cov-reset',['reset']);self.theme(p,theme);self.census(p,theme+'-census');self.snap(p,theme+'-visual-state')
   for asset in ('direct','history'):
    if asset!=p.locator('#evga-doc-asset-mode').input_value():self.select(p,'#evga-doc-asset-mode',asset);self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes("+json.dumps('Installed Palace geometry loaded'if asset=='history'else'Original metric GLB loaded')+")")
    for view in ('whole','front','chamber','coupon','console','rack','rear'):
     chosen={'direct':{'whole':'0','front':'2','chamber':'129','coupon':'125','console':'63','rack':'43','rear':'0'},'history':{'whole':'119','front':'127','chamber':'120','coupon':'115','console':'113','rack':'162','rear':'138'}}[asset][view]
     if p.locator('#evga-doc-part').input_value()!=chosen:self.part_path(p,asset,chosen,'visual-'+theme+'-'+asset+'-'+view+'-part-path')
     if asset=='direct' and view=='coupon':self.preview(p,'lid',theme+'-visual-lid-open')
     self.pose(p,'documentary',view);name=theme+'-'+asset+'-'+view;detail=self.image(p,'#'+DOC,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
     if asset=='direct' and view=='coupon':self.preview(p,'lid',theme+'-visual-lid-close')
    if asset=='history':
     self.part_path(p,'history','194','visual-'+theme+'-history-top-header-front-part-path');self.pose(p,'documentary','front');name=theme+'-history-top-header-front';detail=self.image(p,'#'+DOC,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
   self.select(p,'#evga-doc-asset-mode','direct');self.wait(p,"()=>document.getElementById('evga-doc-asset').textContent.includes('Original metric GLB loaded')")
   for view in ('overview','cards'):
    self.pose(p,'desk',view);name=theme+'-desk-'+view;detail=self.image(p,'#'+DESK,name,'webgl');self.actions.append(dict(kind='visualCam',name=name,camera=detail['camera'],geometry=detail['geometry']))
   for tag in ('initial','centreA','rimB'):
    if tag=='centreA':
     self.form(p,'visual-'+theme+'-centre','#evga-cov-profile',['profile','centre'],'ArrowDown');self.form(p,'visual-'+theme+'-markA','#evga-cov-mark',['mark'])
    elif tag=='rimB':
     self.form(p,'visual-'+theme+'-faceB','#evga-cov-face',['face','B'],'ArrowDown');self.form(p,'visual-'+theme+'-rim','#evga-cov-profile',['profile','rim'],'ArrowDown');self.form(p,'visual-'+theme+'-markB','#evga-cov-mark',['mark'])
    for kind in ('map-A','map-B','zone-chart'):self.image(p,'#evga-cov-'+kind,theme+'-'+kind+'-'+tag,'chart')
   self.image(p,'.evga-io label:has(#evga-cov-file)',theme+'-file-control','file')
   for selector in ('h1.pageTitle','#evga-doc-asset','#evga-doc-part-info','#evga-cov-reading','#evga-cov-comparison','#evga-cov-selection','#evga-cov-chart-note','#evga-cov-authority','#evga-cov-status'):
    name=theme+'-role-'+selector.replace('#','').replace('.','-');detail=self.image(p,selector,name,'role');self.roles.append(dict(name=name,selector=selector,detail=detail))
   for photo in ('station.webp','chamber.webp'):self.image(p,'img[src="/equipment/08-07/'+photo+'"]',theme+'-photo-'+photo.split('.')[0],'photo')
   self.table_tiles(p,theme+'-table-0','.evga-scroll:has(#evga-cov-summary-table)');self.table_tiles(p,theme+'-table-1','.evga-scroll:has(#evga-cov-record-table)');self.snap(p,theme+'-visual-end')
 def execute(self):
  try:
   if self.a.case.startswith('narrow_'):self.visual(int(self.a.case.split('_')[1]))
   else:getattr(self,self.a.case)()
   require(not self.errors,'actual native pageerrors '+repr(self.errors))
  finally:
   self.server.release.set()
 def persist(self,error):
  for name,obj in [('status',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors)),('snapshots',self.snapshots),('actions',self.actions),('rays',self.rays),('geometry',self.geometry),('images',self.images),('roles',self.roles),('files',self.files),('downloads',self.downloads),('layout',self.layout),('preassert',self.preassert),('focus-controls',self.focus_controls),('transport',[{k:v for k,v in n.items() if k!='active'}for _,_,n in self.pages])]:dump(self.out/(name+'.json'),obj)
 def retain(self,error):
  self.terminalStartNs=time.monotonic_ns()
  with self.phase('checkpoint'):
   self.persist(error if error is not None else 'Native capture completed; terminal evidence collection pending')
  if error is not None:return error
  for p,s,n in self.pages:
   try:require(not n['paused']and n['activePauseOrdinal'] is None,'cannot collect terminal evidence while debugger paused');self.flush(p)
   except Exception as ex:n['flushError']=str(ex);error='Native terminal evidence collection failed: '+str(ex);break
  with self.phase('serialize'):
   dump(self.out/'snapshots.json',self.snapshots);dump(self.out/'transport.json',[{k:v for k,v in n.items()if k!='active'}for _,_,n in self.pages])
  return error
 def finish_retention(self,error):
  self.finalized=error is None and all(x['status']=='done'for x in self.phaseRows)
  self.journal();dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error=error if error is not None else None if self.finalized else 'Incomplete exact terminal retention',pageerrors=self.errors))
 def failure_cleanup(self):
  rows=[]
  for p,s,n in self.pages:
   token=n['activePauseOrdinal']
   if n['paused'] or token is not None:
    row=dict(page=n['id'],method='Debugger.resume',pauseOrdinal=token,attemptNs=time.monotonic_ns());rows.append(row);dump(self.out/'failure-cleanup.json',rows)
    try:
     row['result']=s.send('Debugger.resume');row['returnedNs']=time.monotonic_ns()
     if n['activePauseOrdinal']==token:n['activePauseOrdinal']=None;n['paused']=False
    except Exception as ex:row['error']=str(ex)
    dump(self.out/'failure-cleanup.json',rows)
   if n['paused'] or n['activePauseOrdinal'] is not None:continue
   row=dict(page=n['id'],method='Page.stopLoading',attemptNs=time.monotonic_ns());rows.append(row);dump(self.out/'failure-cleanup.json',rows)
   try:row['result']=s.send('Page.stopLoading');row['returnedNs']=time.monotonic_ns()
   except Exception as ex:row['error']=str(ex)
   dump(self.out/'failure-cleanup.json',rows)
 def pause_watchdog(self,n,record):
  def expired():
   error='Native physical debugger pause exceeded 45-second deadline; partial evidence retained without browser RPC'
   try:
    dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors));dump(self.out/'pause-timeout.json',dict(page=n['id'],pauseOrdinal=record['ordinal'],deadlineSeconds=45,forcedExit=True))
   finally:os._exit(1)
  timer=threading.Timer(45,expired);timer.daemon=True;timer.start();return timer
def selftest():
 import copy
 positive=negative=0
 def yes(v):
  nonlocal positive;require(v,'modeled native producer positive');positive+=1
 def no(f):
  nonlocal negative
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):negative+=1;return
  raise AssertionError('modeled native producer adversary accepted')
 # Exercise exact real streaming dump with integer CDP context IDs and
 # deep keys beyond the streaming frontier; preserve native raw strings.
 import tempfile
 with tempfile.TemporaryDirectory(prefix='evg-dump-')as td:
  p=pathlib.Path(td)/'transport.json';sample=[{'liveContexts':{3:{'id':3},4:{'id':4}},'documents':[{'evidence':{'events':[{'raw':'x\x00\ud800','nested':[{5:{'id':5}}]}]}}]}]
  dump(p,sample);actual=p.read_text('ascii')
  yes(actual==compact(sample)+'\n' and json.loads(actual,object_pairs_hook=exact_pairs)==json.loads(compact(sample)) and json.loads(actual)[0]['liveContexts']=={'3':{'id':3},'4':{'id':4}})
  for key in ({3:'native','3':'duplicate'},{True:'boolean'},{None:'null'},{3.5:'floating'}):
   for invalid in ([{'liveContexts':key}],[{'documents':[{'evidence':{'events':[{'nested':[{ 'more':key}]}]}}]}]):
    no(lambda invalid=invalid:dump(p,invalid))
    require(p.read_text('ascii')==actual,'atomic retention preserves last complete JSON on malformed object keys')
  q=pathlib.Path(td)/'geometry.json';dump(q,[{'deep':[{'key':{6:'six'}}]}]);yes(json.loads(q.read_text('ascii'))==[{'deep':[{'key':{'6':'six'}}]}])
  for filename in ('geometry.json','snapshots.json','status.json'):
   q=pathlib.Path(td)/filename;no(lambda q=q:dump(q,[{'arbitrary':[{'deep':{3:0,'3':1}}]}]))
 origin='http://127.0.0.1:4321';blank=dict(id='F',loaderId='BL',url='about:blank');doc=dict(id='F',loaderId='L',url=origin+ROOT)
 n=dict(frameCache=None,frameCacheOrdinal=None,framePending=False,frameEvents=[],contexts=[],liveContexts={},scripts=[],active={})
 navigation_receipt(n,'initialTree',dict(frameTree=dict(frame=blank)));yes(pristine_blank(n)==(blank,1))
 for bad in (None,dict(blank,loaderId='OTHER'),dict(blank,url='https://other.invalid'),dict(blank,parentId='FOREIGN')):
  q=copy.deepcopy(n);q['frameCache']=bad;no(lambda:pristine_blank(q))
 navigation_receipt(n,'Page.frameStartedLoading',dict(frameId='F'));navigation_receipt(n,'Page.frameNavigated',dict(frame=doc))
 ctx=dict(id=1,origin=origin,auxData=dict(isDefault=True,type='default',frameId='F'));navigation_receipt(n,'Runtime.executionContextCreated',dict(context=ctx))
 script=dict(scriptId='S',url=origin+'/_astro/dage.js',isModule=True,executionContextId=1,executionContextAuxData=ctx['auxData'],hash='h');n['scripts'].append(script);navigation_receipt(n,'Debugger.scriptParsed',script)
 n['active']['BP']=dict(file='/_astro/dage.js',line=5,column=10,call='r.render(scene,camera)')
 e=dict(callFrames=[dict(callFrameId='CF',location=dict(scriptId='S',lineNumber=5,columnNumber=11))],hitBreakpoints=['BP']);yes(physical_breakpoint(n,e,origin)[0]=='BP')
 for bad in [dict(e,hitBreakpoints=[]),dict(e,hitBreakpoints=['BP','OTHER']),dict(e,callFrames=[]),dict(e,callFrames=[dict(callFrameId='',location=e['callFrames'][0]['location'])]),dict(e,callFrames=[dict(callFrameId='CF',location=dict(scriptId='OTHER',lineNumber=5,columnNumber=11))]),dict(e,callFrames=[dict(callFrameId='CF',location=dict(scriptId='S',lineNumber=-1,columnNumber=11))]),dict(e,callFrames=[dict(callFrameId='CF',location=dict(scriptId='S',lineNumber=5,columnNumber=999))])]:no(lambda:physical_breakpoint(n,bad,origin))
 for key,value in [('framePending',True),('frameCache',blank),('frameCacheOrdinal',1),('liveContexts',{}),('scripts',[dict(script,executionContextId=99)]),('scripts',[dict(script,url=origin+'/_astro/foreign.js')])]:
  q=copy.deepcopy(n);q[key]=value;no(lambda:physical_breakpoint(q,e,origin))
 yes(len(DIRECT_PARTS)==24==len(set(DIRECT_PARTS)) and len(HISTORY_PARTS)==42==len(set(HISTORY_PARTS)) and len(SITES)==37)
 initial=state(None);yes(initial['site']=='P19' and initial['face']=='A' and initial['profile']=='even')
 for face in ('A','B'):
  for profile in ('even','centre','rim'):
   for id in SITES:
    s=transition(transition(transition(initial,['face',face]),['profile',profile]),['site',id]);yes(s['site']==id and s['face']==face and s['profile']==profile and s['revision']==3)
 bad=copy.deepcopy(initial);bad['counts']['A']['even']=4;no(lambda:transition(bad,['mark']))
 def mk():return dict(activePauseOrdinal=None,paused=False,pauseEvents=[],frameCacheOrdinal=3)
 def timer(*v):it=iter(v);return lambda:next(it)
 n=mk();clock=timer(10,20,30,40,50,60);a=begin_pause(n,e,clock);yes(validate_pause_entry(n,a))
 def send(_):
  b=begin_pause(n,e,clock);yes(validate_pause_entry(n,b));resume_pause(n,b,lambda _: {},clock);return {}
 resume_pause(n,a,send,clock);yes(n['activePauseOrdinal'] is None and not n['paused'] and a['resumedNs']>n['pauseEvents'][1]['resumedNs'])
 n=mk();clock=timer(10,20);a=begin_pause(n,e,clock);b=begin_pause(n,e,clock);no(lambda:validate_pause_entry(n,b))
 tester=QA.__new__(QA);tester.info=lambda p:(None,n);no(lambda:tester.idle(None));n['paused']=False;no(lambda:tester.idle(None));n['activePauseOrdinal']=None;yes(tester.idle(None)[1] is n)
 runtime=pathlib.Path(__file__).with_name('runtime.js').read_text();first=runtime.index(' function nativePosition(');last=runtime.index('\n q.geometry=',first);helper=runtime[first:last]
 code=helper+'''const a=new Float32Array(new ArrayBuffer(40),8,6);a.set([1,-0,0,-1,.25,2]);const n=nativePosition({array:a,itemSize:3,count:2});a.fill(7);const b=Buffer.from(n.receipt.base64,'base64');let rejected=0;for(const bad of [{array:new Float64Array(6),itemSize:3,count:2},{array:new Float32Array(6),itemSize:2,count:3},{array:new Float32Array(6),itemSize:3,count:1},{array:new Float32Array([Infinity,0,0]),itemSize:3,count:1}]){try{nativePosition(bad)}catch(e){rejected++}}console.log(JSON.stringify({position:n.vals,raw:n.receipt,words:Array.from({length:6},(_,i)=>b.readUInt32LE(i*4)),rejected}));'''
 native=json.loads(subprocess.check_output(['node','--input-type=module','-e',code],text=True));raw=struct.pack('<6I',0x3f800000,0x80000000,0,0xbf800000,0x3e800000,0x40000000)
 yes(native['position']==[1,0,0,-1,.25,2]and native['raw']==dict(encoding='f32le',count=6,bytes=24,base64=base64.b64encode(raw).decode())and native['words']==list(struct.unpack('<6I',raw))and native['rejected']==4);negative+=native['rejected']

 # Execute the actual producer's source asset select with a modeled
 # native locator and explicit asynchronous history commit. No real native
 # keyboard event is claimed by this isolated test.
 class AssetLocator:
  def __init__(self,old,mode):self.old=old;self.mode=mode;self.value=old;self.enabled=True;self.keys=[]
  def locator(self,s):require(s=='option','exact source options');return self
  def evaluate_all(self,_):return [dict(value=k,disabled=False,selected=k==self.value)for k in ('direct','history')]
  def input_value(self):return self.value
  def is_enabled(self):return self.enabled
  def focus(self):self.keys.append('focus')
  def press(self,k):
   self.keys.append(k)
   if k not in ('Home','End'):require(self.enabled,'no Tab while pending native source asset load');return
   self.target='direct'if k=='Home'else'history'
   if self.target=='history':self.enabled=False
   else:self.value=self.target
 def asset_model(target,mode='normal'):
  old='direct'if target=='history'else'history';l=AssetLocator(old,mode);qa=QA.__new__(QA);qa.actions=[]
  statuses={'direct':'3D asset loaded · Original metric GLB loaded. Original nominal direct model; only the legacy visual poses can be previewed.','history':'Installed Palace geometry loaded in its original metric coordinates. Part selection only.'}
  def snap(_,name):
   v=l.value;return dict(name=name,raw=None,writes=0,lease=1,documentary=dict(assetMode=v,assetDisabled=not l.enabled,ready='true'if l.enabled else None,asset=statuses[v],part=(DIRECT_PARTS if v=='direct'else HISTORY_PARTS)[0]))
  def wait(_,expr,timeout):
   require(timeout==30000 and json.dumps(target)in expr and json.dumps(statuses[target])in expr,'actual producer exact wait target/status')
   if mode=='no-commit':return
   l.value=l.target;l.enabled=True
  qa.snap=snap;qa.wait=wait
  class Page:
   def locator(self,s):require(s=='#evga-doc-asset-mode','actual exact selector');return l
  z=qa.select(Page(),'#evga-doc-asset-mode',target);return qa,z,l
 for target in ('direct','history'):
  qa,z,l=asset_model(target);yes(z['documentary']['assetMode']==target and l.keys==['focus','Home'if target=='direct'else'End','Tab']and qa.actions[0]['kind']=='assetSwitch')
 no(lambda:asset_model('history','no-commit'))
 tester=QA.__new__(QA);m=dict(rect=[25,321.03125,255,126.15625],client=[255,111],offset=[255,126],scroll=[768,111],clientInset=[0,0],border=['0px']*4,transform='none',direction='ltr',overflow=['auto','auto'],connected=True,documentOwner=True,tag='DIV');d=dict(client=m['client'],scroll=m['scroll']);yes(tester.table_physical(m,d)==[25,321.03125,255,111.15625])
 for bad in (dict(m,offset=[255,127]),dict(m,transform='scale(2)'),dict(m,clientInset=[0,1])):no(lambda bad=bad:tester.table_physical(bad,d))

 raw='x\x00\ud800\n';t=dict(documentToken='D',url=origin+ROOT,ordinal=100,timeOrigin=100.,raw=raw,rawUnits=[ord(c)for c in raw],writes=1,lease=1)
 seal={**t,'lengths':{k:1 if k=='writes'else 2 if k=='events'else 0 for k in TERMINAL_ARRAYS},'scalars':dict(documentToken='D',timeOrigin=100.,bootstrap={},initialTime=.1,seedApplied=True,initialRaw=raw,initialUnits=t['rawUnits'],stats={},refs=[])}
 yes(terminal_param(seal,t))
 wire=compact([{'raw':raw,'ordinal':2},{'raw':raw,'ordinal':3}]);v=dict(documentToken='D',ordinal=100,family='events',start=0,end=2,bytes=len(wire.encode()),nativeSha256=SHA(wire.encode()),wire=wire)
 yes(source_terminal_chunk(v,seal,'events',0,512)==(json.loads(wire),wire.encode()))
 for key,value in (('documentToken','alien'),('ordinal',101),('family','frames'),('start',1),('end',3),('bytes',0),('wire','[{"x":1,"x":2}]')):
  no(lambda key=key,value=value:source_terminal_chunk(dict(v,**{key:value}),seal,'events',0,512))
 for bad in (dict(seal,ordinal=101),dict(seal,raw='other'),dict(seal,lengths={}),dict(seal,lengths=dict(seal['lengths'],writes=2))):
  no(lambda bad=bad:terminal_param(bad,t))
 # Exact runtime seal/chunk code under an explicitly modeled source ledger.
 source=pathlib.Path(__file__).with_name('runtime.js').read_text()
 block=source[source.index(' const terminalArrays='):source.index(' globalThis.__evgaQA=q;')]
 js=r"""const documentToken='D',location={href:'http://127.0.0.1:1/source/'},timeOrigin=100,raw=()=>String.fromCharCode(120,0,55296),units=s=>Array.from({length:s.length},(_,i)=>s.charCodeAt(i)),writes=[],activeLease=null;let ord=1;
 const arrays=Object.fromEntries(['modals','fileReads','events','writes','frames','interventions','blobs','nativeHits','leaseEvents','bindEvents','captureCalls','captureObservations'].map(k=>[k,[]]));arrays.writes=writes;arrays.events=Array.from({length:520},(_,i)=>({value:i,s:raw()}));
 const q={evidence:()=>({documentToken,timeOrigin,bootstrap:{},initialTime:.1,seedApplied:true,initialRaw:raw(),initialUnits:units(raw()),stats:{},refs:[],...arrays}),snapshot:()=>({documentToken,url:location.href,ordinal:++ord,timeOrigin,raw:raw(),rawUnits:units(raw()),writes:writes.length,lease:activeLease})};
 """+block+r"""
 let p=0,n=0;const yes=x=>{if(!x)throw Error('modeled source runtime positive');p++};const no=async f=>{try{await f()}catch{n++;return}throw Error('modeled source runtime accepted invalid chunk')};
 const a=q.beginTerminal();yes(a.snapshot.ordinal===a.seal.ordinal&&a.seal.lengths.events===520);
 await no(()=>q.terminalChunk({family:'events',start:1,limit:512}));await no(()=>q.endTerminal());
 let c=await q.terminalChunk({family:'events',start:0,limit:512});yes(c.end===512&&c.nativeSha256.length===64&&JSON.parse(c.wire)[0].s===raw());
 await no(()=>q.terminalChunk({family:'events',start:0,limit:512}));c=await q.terminalChunk({family:'events',start:512,limit:512});yes(c.end===520);
 yes(JSON.stringify(await q.endTerminal())===JSON.stringify(a.seal));
 q.beginTerminal();await q.terminalChunk({family:'events',start:0,limit:512});await q.terminalChunk({family:'events',start:512,limit:512});arrays.events[0].value=999;await no(()=>q.endTerminal());
 console.log(JSON.stringify({positive:p,negative:n}));"""
 result=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],text=True))
 require(result=={'positive':4,'negative':4},'exact modeled actual runtime seal/chunk order and same-length mutation recheck')
 positive+=result['positive'];negative+=result['negative']
 print(json.dumps(dict(positive=positive,negative=negative)))
def main():
 if '--selftest' in __import__('sys').argv:selftest();return
 ap=argparse.ArgumentParser()
 for n in ('case','dist','out','chrome','sites','expected','revision'):ap.add_argument('--'+n,required=True)
 a=ap.parse_args();require(a.case in CASES,'known exact case');a.processStartNs=time.monotonic_ns()
 from functools import partial
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(pathlib.Path(a.dist).resolve())));server.delay=False;server.pending=threading.Event();server.release=threading.Event();threading.Thread(target=server.serve_forever,daemon=True).start()
 error=None;q=None;w=None;b=None
 try:
  w=sync_playwright().start();b=w.chromium.launch(executable_path=a.chrome,headless=False,ignore_default_args=FOCUS_IGNORED if a.case=='focus'else None,args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']);q=QA(a,b,server)
  try:q.execute()
  except Exception:error=traceback.format_exc();print(error)
  try:error=q.retain(error)
  except Exception as ex:
   error=error or 'Native terminal evidence collection failed: '+str(ex)
   if not any(x['kind']=='checkpoint'and x['status']=='done'for x in q.phaseRows):q.persist(error)
  try:
   with q.phase('cleanup'):
    if error is not None:q.failure_cleanup()
    b.close();w.stop();server.shutdown()
  except Exception as ex:error=error or 'Browser/driver/server cleanup failed: '+str(ex)
  q.finish_retention(error)
  if not q.finalized and error is None:error='Incomplete exact terminal retention'
 except Exception:
  if q is not None:q.finish_retention(error or traceback.format_exc())
  raise
 if error is not None:raise SystemExit(1)
if __name__=='__main__':main()
