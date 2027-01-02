import argparse,base64,hashlib,http.server,io,json,math,os,pathlib,re,subprocess,threading,time,traceback,urllib.parse
from playwright.sync_api import sync_playwright
from PIL import Image
ROOT='/simulations/equipment/06-08/review/'
DOC='flowez-physical-doc-canvas'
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
def source_digest_filter(runtime,pins):
 # Exact current source oracle lengths are independently verified before
 # checking the capture runtime admission table. Prevent a copied donor
 # length filter from silently omitting all genuine source digest calls.
 expected=sorted([pins['direct']['bytes'],pins['history']['bytes'],pins['history']['rawBytes']])
 need(len(set(expected))==3 and all(type(n)is int and n>0 for n in expected),'exact original compressed/decoded/direct source pin lengths')
 rows=re.findall(rb'const SOURCE_DIGEST_BYTES=Object\.freeze\(\[([0-9]+(?:,[0-9]+)*)\]\);',runtime)
 need(len(rows)==1 and [int(x)for x in rows[0].split(b',')]==expected and runtime.count(b'SOURCE_DIGEST_BYTES.includes(n)')==1,'exact current runtime digest admission lengths match source oracle pins')
 return expected
def source_plaque_filter(runtime,labels):
 expected=sorted({(q['width'],q['height'])for q in labels})
 need(len(labels)==5 and len(expected)==5 and all(type(x)is int and x>0 for q in expected for x in q),'exact five native source labels and five unique dimension roster')
 rows=re.findall(rb'const SOURCE_PLAQUE_SIZES=Object\.freeze\((\[\s*\[[0-9,]+\](?:,\[[0-9,]+\])*\s*\])\);',runtime)
 need(len(rows)==1 and sorted(map(tuple,json.loads(rows[0])))==expected and runtime.count(b'SOURCE_PLAQUE_SIZES.some(')==4,'exact native current source paint/digest admission, independent source label sizes')
 return expected
def source_bitmap_filter(runtime,embedded):
 expected=sorted(e['bytes']for e in embedded);need(len(expected)==len(set(expected))==3 and all(type(x)is int and x>0 for x in expected),'exact three unique immutable original PNG raw byte lengths')
 rows=re.findall(rb'const SOURCE_BITMAP_BYTES=Object\.freeze\(\[([0-9]+(?:,[0-9]+)*)\]\);',runtime)
 need(len(rows)==1 and [int(x)for x in rows[0].split(b',')]==expected and runtime.count(b'SOURCE_BITMAP_BYTES.includes(v.size)')==1,'exact native original Bitmap input size admission from independent source')
 return expected
def source_bitmap_inputs(embedded,bitmaps,document):
 need(type(bitmaps)is list and len(bitmaps)==len(embedded)==3 and [b['id']for b in bitmaps]==list(range(1,4)),'exact native original bitmap roster')
 for e in embedded:
  a=[b for b in bitmaps if b['rawSHA256']==e['sha256']]
  need(len(a)==1 and a[0]['bytes']==e['bytes']and a[0]['type']==e['mimeType']=='image/png' and a[0]['url']==document and [a[0]['width'],a[0]['height']]==[e['width'],e['height']] and a[0]['argCount']==2 and a[0]['options']=={'premultiplyAlpha':'none','colorSpaceConversion':'none'},'exact native original ImageBitmap source bytes/current document')
 return True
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
  allSites=json.load(open(a.sites));self.sites=[q for q in allSites if q['phase']in ('render','ray')];need(len(self.sites)==2 and {q['phase']for q in self.sites}=={'render','ray'},'exact two source-only compiled lexical sites')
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
     getter='()=>({'+','.join(k+':'+f(k) for k in ('active','model','asset','view','pose','motion','selected','anchor','roots','lastFrame','serial','generation','labelOn'))+',target:'+f('orbit')+'.target})'
     expr='globalThis.__flowezPhysicalQA.bind('+','.join([f('renderer'),f('scene'),f('camera'),getter])+')'
    else:expr='globalThis.__flowezPhysicalQA.nativeHit('+','.join([site['ray'],site['active'],site['model'],site['event'],site['witness']])+')'
    result=s.send('Debugger.evaluateOnCallFrame',{'callFrameId':frame['callFrameId'],'expression':'JSON.stringify('+expr+')','returnByValue':True,'silent':True});
    if 'exceptionDetails'in result:record['evaluationException']=result['exceptionDetails']
    need('exceptionDetails'not in result and result['result'].get('type')=='string'and type(result['result'].get('value'))is str,'exact native current lexical grant')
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
 def ready(self,asset,pose=None):
  p=self.p;p.wait_for_function("""a=>{const q=globalThis.__flowezPhysicalQA;if(!q)return false;try{const s=q.snapshot(),x=s.source;return x?.asset===a.asset&&!x.moving&&s.controls.asset.value===a.asset&&!s.controls.asset.disabled&&s.controls.status==((a.asset==='physical'?'Photo-informed dry Fluigent Flow EZ reconstruction · Dial '+(x.pose.dial?'turned':'neutral')+' · Dial '+(x.pose.press?'pressed':'released')+' · Caps '+['left','right','upper'].map(k=>k+' '+(x.pose[k]?'pressed':'released')).join(', ')+'. Unpowered; no process or acquired measurement.':(a.asset==='direct'?'Exact original metric Fluigent Flow EZ':'Exact historical Crystal Palace reference')+' · Source geometry shown unchanged and passive.'))&&!s.graphics?.nativeLost&&s.graphics?.draws>0&&s.graphics?.bad===0&&(!a.pose||Object.entries(a.pose).every(([k,v])=>Math.abs(x.pose[k]-v)<1e-10||x.pose[k]===v))}catch{return false}}""",arg=dict(asset=asset,pose=pose),timeout=60000)
  p.evaluate('()=>document.fonts.ready.then(()=>true)');need(not self.transport['debugErrors']and len(self.transport['binds'])==1,'actual source renderer lexical grant')
 def snap(self,name):
  need(not self.transport['paused']and all(q['name']!=name for q in self.snapshots),'unique actual current source checkpoint');q=lossless(self.p,'()=>__flowezPhysicalQA.snapshot()');n=self.transport;f=n['frameCache'];c=[x for x in n['liveContexts'].values()if x.get('auxData',{}).get('isDefault')and x['auxData'].get('frameId')==f['id']]
  need(len(c)==1 and q['url']==f['url'],'exact actual current default source context');q.update(name=name,frame=f['id'],loader=f['loaderId'],executionContext=c[0]['id']);self.snapshots.append(q);return q
 def geom(self,name):
  need(all(q['name']!=name for q in self.geometry),'unique current geometry checkpoint');q=lossless(self.p,'()=>__flowezPhysicalQA.geometry()');q['name']=name;self.geometry.append(q);return q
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
  p=self.p;button=p.locator('#flowez-physical-doc-views button[data-view="'+name+'"]');need(button.is_visible()and button.is_enabled(),'actual current source named view')
  a,z,row=self.brack('view',tag,lambda:button.click(),dict(target=name));need(z['source']['view']==name,'actual source named camera after native button')
 def reset(self,tag):
  p=self.p;b=p.locator('#flowez-physical-doc-reset');need(b.is_visible()and b.is_enabled(),'actual current source Reset view button')
  a,z,row=self.brack('reset',tag,lambda:b.click(),dict(target='overview'));need(z['source']['view']=='overview','actual source Reset view committed same named overview')
 def asset(self,target,name):
  l=self.p.locator('#flowez-physical-doc-asset');old=l.input_value();need(old!=target,'distinct actual source asset')
  ix=['physical','direct','history'].index(target);prev=['physical','direct','history'].index(old);key='Home'if ix==0 else'End'if ix==2 else'ArrowDown'if prev==0 else'ArrowUp'
  def f():l.focus();l.press(key);self.ready(target)
  a,z,row=self.brack('asset',name,f,dict(target=target,key=key),True);need(z['source']['asset']==target and z['controls']['asset']['value']==target and not z['controls']['asset']['disabled'],'actual committed current distinct source asset')
 def scroll_canvas(self):
  p=self.p;p.evaluate("()=>document.getElementById('flowez-physical-doc-canvas').scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");p.wait_for_timeout(100)
  r=p.locator('#'+DOC).bounding_box();need(r is not None and r['x']>=0 and r['y']>=0 and r['x']+r['width']<=self.width and r['y']+r['height']<=self.height,'actual centered current canvas complete CSS rectangle')
 def image(self,name):
  p=self.p;self.scroll_canvas();a=self.snap(name+':before');g=self.geom(name+':geometry')
  r=a['camera']['rect'];clip=[math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom'])];need(0<=clip[0]<clip[2]<=self.width and 0<=clip[1]<clip[3]<=self.height,'exact whole actual source model screenshot')
  full=name+'-viewport.png';model=name+'-model.png';data=p.screenshot(type='png',animations='allow');(self.out/full).write_bytes(data)
  with Image.open(io.BytesIO(data))as im:need(im.size==(self.width,self.height),'actual viewport screenshot');im.crop(tuple(clip)).save(self.out/model)
  z=self.snap(name+':after');need(a['camera']==z['camera'] and a['source']==z['source'] and a['writes']==z['writes'] and a['layout']['label']==z['layout']['label'],'stable actual source/camera/label/native draw image bracket')
  m=(self.out/model).read_bytes();self.images.append(dict(name=name,before=a['name'],after=z['name'],geometry=g['name'],full=full,model=model,clip=clip,fullBytes=len(data),fullSha=SHA(data),modelBytes=len(m),modelSha=SHA(m)))
 def button(self,control,name):
  p=self.p;b=p.locator('#flowez-physical-doc-'+control);need(b.is_enabled(),'actual admitted source physical control')
  x=self.snap(name+':before');b.click();p.wait_for_timeout(({'dial':1450,'press':1450,'left':1450,'right':1450,'upper':1450}[control]));self.ready('physical');z=self.snap(name+':after');self.actions.append(dict(kind='button',name=name,before=x['name'],after=z['name'],control=control,geometry=self.geom(name+':geometry')['name']))
 def click_owner(self,owner,view,name,mesh,action=None,keep=False):
  if not keep:self.view(view,name+'-view')
  self.scroll_canvas();x=self.snap(name+':before');g=self.geom(name+':pre-geometry');c=x['camera'];r=c['rect'];s=x['source'];need(s['asset']=='physical','actual current Fluigent Flow EZ physical source')
  req=dict(asset='physical',pose=s['pose'],view=view,camera=c,width=r['width'],height=r['height'],name=mesh,owner=owner,action=action)
  loc=oracle(['--locate'],req);need(loc and loc['hit'],'exact independent current source locator')
  px0=round(r['x']+loc['x']);py0=round(r['y']+loc['y']);rr=None
  for dx,dy in [(0,0),(1,0),(-1,0),(0,1),(0,-1),(2,0),(-2,0),(0,2),(0,-2)]:
   px,py=px0+dx,py0+dy
   rr=oracle(['--ray'],dict(asset='physical',pose=s['pose'],view=view,camera=c,width=r['width'],height=r['height'],x=px-r['x'],y=py-r['y']))
   h=rr.get('hit')
   if h and h['name']==mesh and h['owner']==owner and h['effectiveAction']==action:break
  need(rr and rr['hit'] and rr['hit']['name']==mesh and rr['hit']['owner']==owner and rr['hit']['effectiveAction']==action,'actual independent exact nearest source owner and action')
  self.p.mouse.click(px,py);
  if action:self.p.wait_for_timeout(({'dial':1450,'press':1450,'left':1450,'right':1450,'upper':1450}[action]))
  self.ready('physical');z=self.snap(name+':after');need(z['source']['selected']==mesh and z['source']['active']==s['active'] and not self.transport['debugErrors'],'actual trusted physical source selected exact owner')
  self.actions.append(dict(kind='ray',name=name,before=x['name'],after=z['name'],target=owner,mesh=mesh,action=action,point=[px,py],locator=loc,independentRay=rr,preGeometry=g['name'],geometry=self.geom(name+':after-geometry')['name']))
 def camera_input(self,kind,name,vertical=False):
  self.scroll_canvas();x=self.snap(name+':before');r=x['camera']['rect'];px=round(r['x']+r['width']*.48);py=round(r['y']+r['height']*.48);m=self.p.mouse;m.move(px,py)
  if kind=='wheel':m.wheel(0,-160);motion=dict(point=[px,py],delta=[0,-160])
  else:
   end=[px,py-round(r['height']*(22.8104/360))]if vertical else[px+32,py+20];m.down();m.move(*end,steps=5);m.up();motion=dict(point=[px,py],end=end,steps=5)
  self.p.wait_for_timeout(100);z=self.snap(name+':after');need((x['camera']['matrix']!=z['camera']['matrix']or x['camera']['projection']!=z['camera']['projection'])and x['source']['active']==z['source']['active'],'actual native orthographic orbit or wheel camera change');self.actions.append(dict(kind=kind,name=name,before=x['name'],after=z['name'],**motion))
 def zero(self):
  p=self.p;self.scroll_canvas();x=self.snap('zero:before');style=x['layout']['canvas']['inline']['attribute']
  p.locator('#'+DOC).evaluate("(c)=>{c.style.setProperty('height','0px','important')}")
  p.wait_for_function("()=>{const q=__flowezPhysicalQA.snapshot();return q.layout.canvas.rect.height===0&&q.controls.asset.disabled&&q.controls.status.includes('unavailable')}",timeout=15000)
  y=self.snap('zero:held');p.locator('#'+DOC).evaluate("(c,s)=>{if(s===null)c.removeAttribute('style');else c.setAttribute('style',s)}",style)
  self.ready('physical');self.scroll_canvas();z=self.snap('zero:after');need(z['layout']['canvas']['inline']['attribute']==style and y['graphics']['draws']==x['graphics']['draws'] and z['graphics']['draws']>y['graphics']['draws'],'actual zero-sized source holds draw and preserves style custody')
  self.actions.append(dict(kind='zero',name='zero',before=x['name'],held=y['name'],after=z['name'],originalStyle=style))
 def gl(self):
  p=self.p;self.scroll_canvas();x=self.snap('gl-loss:before');g=lossless(p,'()=>__flowezPhysicalQA.gl("lose")')
  p.wait_for_function("""()=>{const s=__flowezPhysicalQA.snapshot();return s.graphics.nativeLost&&s.controls.status.includes('Native graphics lost')}""",timeout=15000)
  p.wait_for_function("""async()=>{const q=await __flowezPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextlost'&&e.stage==='post-task'&&e.trusted&&e.defaultPrevented&&e.phase===0)}""",timeout=15000)
  z=self.snap('gl-loss:after');self.actions.append(dict(kind='glLose',name='gl-loss',before=x['name'],after=z['name'],result=g,geometry=self.geom('gl-held:geometry')['name']))
  x=self.snap('gl-restore:before');g=lossless(p,'()=>__flowezPhysicalQA.gl("restore")');self.ready('physical')
  p.wait_for_function("""async()=>{const q=await __flowezPhysicalQA.evidence();return q.events.some(e=>e.type==='webglcontextrestored'&&e.stage==='post-task'&&e.trusted&&e.phase===0)}""",timeout=15000)
  z=self.snap('gl-restore:after');self.actions.append(dict(kind='glRestore',name='gl-restore',before=x['name'],after=z['name'],result=g,geometry=self.geom('gl-restored:geometry')['name']))
 def labels(self,target,name):
  b=self.p.locator('#flowez-physical-doc-labels');need(b.is_enabled()and b.is_checked() is not target,'actual distinct current source label checkbox')
  x,z,row=self.brack('labels',name,lambda:b.click(),dict(target=target));need(z['source']['labelOn']is target and z['controls']['labels']['checked']is target and z['source']['selected']==x['source']['selected']and z['source']['pose']==x['source']['pose'],'actual native same-source label preference without changing selected physical mesh')
 def focus_retire(self):
  # Actual native trusted window blur/visibility cycle while a dry source
  # pointer is held. No synthetic DOM event or application state write.
  p=self.p;self.scroll_canvas()
  # Playwright may enable focus emulation for each page. Disable it on the
  # actual native target so tab activation produces real visibility/blur.
  self.s.send('Emulation.setFocusEmulationEnabled',{'enabled':False})
  p.bring_to_front();need(p.evaluate('()=>!document.hidden&&document.hasFocus()') is True,'actual source browser tab focused before native pointer hold')
  x=self.snap('focus-retire:before');g=self.geom('focus-retire:pre-geometry')
  c=x['camera'];r=c['rect'];src=x['source'];name='Same retained dry blue cap left'
  req=dict(asset='physical',pose=src['pose'],view=src['view'],camera=c,width=r['width'],height=r['height'],name=name,owner='caps',action='left')
  loc=oracle(['--locate'],req);need(loc and loc['hit'],'exact actual source cap locator before native focus retirement')
  px,py=round(r['x']+loc['x']),round(r['y']+loc['y']);q=oracle(['--ray'],dict(asset='physical',pose=src['pose'],view=src['view'],camera=c,width=r['width'],height=r['height'],x=px-r['x'],y=py-r['y']))
  need(q['hit']['name']==name and q['hit']['effectiveAction']=='left','actual independent source active cap at native held pointer')
  p.mouse.move(px,py);p.mouse.down()
  peer=p.context.new_page();peerSession=p.context.new_cdp_session(peer);activation=self.browser.new_browser_cdp_session()
  sourceTarget=self.s.send('Target.getTargetInfo')['targetInfo']['targetId'];peerTarget=peerSession.send('Target.getTargetInfo')['targetInfo']['targetId'];need(sourceTarget!=peerTarget,'distinct real native source and peer tabs')
  def await_stage(stage):
   deadline=time.monotonic()+18
   while time.monotonic()<deadline:
    # page.evaluate waits for the async evidence Promise to resolve; a
    # Promise object itself is never interpreted as focus evidence.
    v=p.evaluate("""async start=>{const n=await globalThis.__flowezPhysicalQA.evidence();return {hidden:document.hidden,focus:document.hasFocus(),events:n.events.filter(e=>e.ordinal>start),frames:n.frames.filter(f=>f.ordinal>start)}}""",x['ordinal'])
    if focus_retire_stage(v,stage,x['ordinal'],[px,py],src,c):return
    p.wait_for_timeout(100)
   raise AssertionError('actual trusted native focus retirement '+stage+' observation missing')
  try:
   peerSession.send('Emulation.setFocusEmulationEnabled',{'enabled':False})
   activation.send('Target.activateTarget',{'targetId':peerTarget});peer.bring_to_front()
   await_stage('hidden')
   activation.send('Target.activateTarget',{'targetId':sourceTarget});p.bring_to_front()
   await_stage('restored')
   self.ready('physical',src['pose']);p.mouse.up()
  finally:
   peerSession.detach();peer.close();activation.detach()
  self.ready('physical',src['pose']);z=self.snap('focus-retire:after');need(z['source']['pose']==src['pose'] and z['source']['selected']==src['selected'] and z['camera']['matrix']==c['matrix'],'actual stale held pointer cannot select or move cap across native focus retirement')
  self.actions.append(dict(kind='focusRetire',name='focus-retire',before=x['name'],after=z['name'],point=[px,py],mesh=name,locator=loc,independentRay=q,preGeometry=g['name'],geometry=self.geom('focus-retire:geometry')['name']))
 def physical(self):
  zero=dict(dial=0,press=0,left=0,right=0,upper=0)
  dial=dict(zero,dial=1);pressed=dict(dial,press=1);left=dict(pressed,left=1);right=dict(left,right=1);upper=dict(right,upper=1)
  self.view('overview','light-overview');self.image('light-physical-overview')
  self.view('instrument','light-instrument');self.image('light-physical-instrument')
  self.click_owner('display','controls','passive-display','Fixed dark smoked display insert face')
  if self.a.case=='desktop':self.labels(False,'labels-off');self.labels(True,'labels-on');self.focus_retire()
  self.image('light-physical-controls')
  self.click_owner('dial','dial','native-dial-turn','Same retained blank pale circular dial face','dial');self.ready('physical',dial);self.image('light-physical-dial')
  self.button('press','light-dial-press');self.ready('physical',pressed);self.image('light-physical-dial-pressed')
  self.click_owner('caps','controls','native-left-press','Same retained dry blue cap left','left');self.ready('physical',left);self.image('light-physical-left')
  self.click_owner('caps','controls','native-right-press','Same retained dry blue cap right','right',True);self.ready('physical',right);self.image('light-physical-right')
  self.click_owner('caps','controls','native-upper-press','Same retained dry upper square cap face','upper',True);self.ready('physical',upper);self.image('light-physical-upper')
  for control,name,pose in [('upper','light-upper-release',right),('right','light-right-release',left),('left','light-left-release',pressed),('press','light-dial-release',dial),('dial','light-dial-return',zero)]:self.button(control,name);self.ready('physical',pose)
  self.click_owner('interfaces','dock','passive-dock','Fixed lower dock metallic aperture sleeve 1');self.image('light-physical-dock')
  self.click_owner('interfaces','upperSide','passive-upperSide','Fixed photographed passive molded latch relief');self.image('light-physical-upperSide')
  self.click_owner('ends','top','passive-top','Fixed upper circular source metal mounting ring');self.image('light-physical-top')
  for view in ('rightSide','leftSide','rearDetail'):self.view(view,'light-'+view+'-view');self.image('light-physical-'+view)
  if self.a.case=='desktop':
   self.view('overview','orbit-overview');self.camera_input('wheel','native-wheel');self.camera_input('drag','native-drag');self.reset('restore-overview')
  self.asset('direct','original-direct');self.view('overview','direct-overview');self.image('light-original-direct')
  self.view('front','direct-front');self.image('light-original-direct-front')
  self.asset('history','original-history');self.view('overview','history-overview');self.image('light-original-history')
  self.view('front','history-front');self.image('light-original-history-front')
  self.asset('physical','first-return-physical');self.asset('direct','revisit-direct');self.asset('history','revisit-history')
  self.asset('physical','return-physical');self.theme('dark','site-dark');self.view('overview','dark-overview');self.image('dark-physical-overview')
  self.view('instrument','dark-instrument');self.image('dark-physical-instrument')
  self.click_owner('display','controls','dark-passive-display','Fixed dark smoked display insert face');self.image('dark-physical-controls')
  self.view('dial','dark-dial-view');self.button('dial','dark-dial-turn');self.ready('physical',dial);self.image('dark-physical-dial')
  self.button('press','dark-dial-press');self.ready('physical',pressed);self.image('dark-physical-dial-pressed')
  self.view('controls','dark-controls-view')
  for control,name,pose in [('left','dark-left-press',left),('right','dark-right-press',right),('upper','dark-upper-press',upper)]:self.button(control,name);self.ready('physical',pose);self.image('dark-physical-'+control)
  for control,name,pose in [('upper','dark-upper-release',right),('right','dark-right-release',left),('left','dark-left-release',pressed),('press','dark-dial-release',dial),('dial','dark-dial-return',zero)]:self.button(control,name);self.ready('physical',pose)
  self.view('dock','dark-dock-view');self.image('dark-physical-dock')
  self.view('rearDetail','dark-rear-view');self.image('dark-physical-rearDetail');self.reset('terminal-view')
  if self.a.case=='desktop':self.zero();self.gl()
 def flush(self):
  self.confirm_frame();p=self.p;s=self.s;n=self.transport;p.wait_for_timeout(150);self.native=lossless(p,'()=>__flowezPhysicalQA.evidence()')
  native_raf_capture(self.native,self.actions);native_gesture_capture(self.native,self.actions,self.snapshots)
  need(len(self.native['arms'])==len(self.native['raySetups'])==len(self.native['hits'])==sum(a['kind']=='ray' for a in self.actions) and not self.native['staleRayArms'],'exact native setup and intersect release receipts')
  f=n['frame'];need(len(self.native['digests'])==3 and sorted(x['bytes']for x in self.native['digests'])==source_digest_filter((HERE/'runtime.js').read_bytes(),self.expected['pins']) and all(x.get('algorithm')=='SHA-256'and 'sha256'in x for x in self.native['digests']),'exact three actual original source byte digest calls')
  need(not n['paused']and not n['debugErrors']and not self.errors and not n['failures']and not n['redirects'],'exact completed native source transport no errors')
  source_plaque_filter((HERE/'runtime.js').read_bytes(),self.expected['states']['physical']['labels']);embedded=self.expected['source']['embedded'];blobs=self.native['blobs'];need(len(embedded)==len(blobs)==3,'exact three embedded source texture Blob objects')
  pngs=source_png_blobs(embedded,blobs,f['url']);source_bitmap_filter((HERE/'runtime.js').read_bytes(),embedded);source_bitmap_inputs(embedded,self.native['bitmaps'],f['url'])
  need(set(n['requests'])==set(n['responses'])==set(n['finished']),'all actual source native request response finish IDs')
  for i,r in n['requests'].items():
   res=n['responses'][i];u=urllib.parse.urlsplit(r['url']);need(r['method']=='GET'and res['status']==200 and r['loaderId']==f['loaderId']and r['frameId']==f['id'],'exact same native current source document request/response')
   if r['url'] in pngs:
    e=pngs[r['url']];path='source-embedded-png-'+e['sha256'];expected=base64.b64decode(e['base64'])
   else:
    need(u.scheme+'://'+u.netloc==self.origin and not u.fragment,'exact native current source local URL')
    path=u.path+'index.html'if u.path.endswith('/')else u.path;dst=(pathlib.Path(self.a.dist).resolve()/path.lstrip('/')).resolve();need(dst.is_relative_to(pathlib.Path(self.a.dist).resolve())and dst.is_file(),'actual exact built source path');expected=dst.read_bytes()
   n['serverBodies'][i]=dict(path=path,bytes=len(expected),sha256=SHA(expected))
   v=s.send('Network.getResponseBody',{'requestId':i});body=base64.b64decode(v['body'])if v['base64Encoded']else v['body'].encode('utf8');n['bodies'][i]=dict(path=path,bytes=len(body),sha256=SHA(body),representation='base64'if v['base64Encoded']else'UTF8');need(body==expected,'exact actual native current resource bytes '+path)
   if r['url']not in pngs:
    out=self.out/'published'/path.lstrip('/');out.parent.mkdir(parents=True,exist_ok=True)
    if out.exists():need(out.read_bytes()==body,'exact duplicate native source body')
    else:out.write_bytes(body)
  for bp in list(n['active']):need(s.send('Debugger.removeBreakpoint',{'breakpointId':bp})=={},'exact current native lexical breakpoint retirement');n['active'].pop(bp)
  need(not n['active']and n['activePauseOrdinal']is None and not n['paused'],'terminal native source debugger idle')
 def persist(self,error):
  if error and self.p and self.native is None and not self.transport['paused']:
   try:self.native=lossless(self.p,'()=>__flowezPhysicalQA.evidence()')
   except Exception:pass
  n={k:v for k,v in self.transport.items()if k!='active'}
  dump(self.out/'capture.json',dict(schema='bts.flowez.physical-native-capture.v1',case=self.a.case,revision=self.a.revision,viewport=[self.width,self.height],origin=self.origin,snapshots=self.snapshots,geometry=self.geometry,actions=self.actions,images=self.images,native=self.native,transport=n))
  dump(self.out/'status.json',dict(case=self.a.case,revision=self.a.revision,error=error,pageerrors=self.errors))
 def execute(self):
  self.setup();self.physical();self.snap('terminal:before');self.flush();need(not self.errors,'no native current source page error')
def native_raf_capture(N,actions):
 r,c=N['rafRequests'],N['rafCallbacks'];f=N['frames']
 count=sum(a['kind']=='button' or a['kind']=='ray'and a['action']is not None for a in actions)
 need(count>0 and N['rafObserverErrors']==[] and len(r)==len(c)>=5*count and [q['token']for q in r]==[q['token']for q in c] and len({q['token']for q in r})==len(r),'complete actual source native RAF request/callback rows')
 need(len({q['motionToken']for q in r})==count and all(q['error']is None and q['context']==1 and q['afterOrdinal']>q['ordinal'] for q in c),'exact actual source dry-motion lease callbacks')
 need(all(any(t['raf'] is not None and t['raf']['token']==q['token'] and t['source']['moving'] and q['ordinal']<t['ordinal']<q['afterOrdinal'] for t in f)for q in c),'actual native source callback produced current moving renderer draw')
 return True
def native_gesture_event(e,N):
 # Each admitted producer pointer event is independently bound to the
 # actual last completed source renderer, not the eventual gesture end
 # matrix. A wheel changes projection and a drag changes intermediate
 # world matrices, so endpoint equality here would reject genuine input.
 fs=[f for f in N['frames']if f['afterOrdinal']<e['ordinal']]
 need(fs and len(N['binds'])==1,'actual gesture event has unique latest completed current source renderer');f=fs[-1];g=N['binds'][0];v=e['cameraLease'];r=e['canvasRect'];fr=f['rect'];sf=f['source'];es=e['source']
 need(e['id']==DOC and e['tag']=='CANVAS' and e['trusted']is e['targetCurrent']is e['pointOwnsCanvas']is True and e['pointOwner']==DOC and e['hidden']is False and e['context']==f['context']==g['context']==1 and e['nativeLost']is f['nativeLost']is f['nativeLostAfter']is False and f['currentCanvas']is True and 'error'not in f,'actual current live native source gesture canvas/renderer')
 need(v['scene']==f['scene']==g['scene'] and v['camera']==f['camera']==g['camera'] and v['renderOrdinal']==f['ordinal'] and v['matrix']==f['cameraMatrix']==f['optics']['matrix'] and v['projection']==f['projection']==f['optics']['projection'] and v['inverse']==f['optics']['inverse'],'actual gesture event exact source camera identity and prior completed optics')
 need(e['draws']==f['after']['draws'] and e['clears']==f['after']['clears'] and e['backing']==f['backingAfter'] and e['pixelRatio']==f['pixelRatio']==1,'actual source gesture event exact completed native draw counters and backing')
 need(all(r[k]==fr[k]for k in ('width','height'))and all(abs(r[k]+v['scroll'][i]-fr[k]-f['scroll'][i])<=1e-8 for i,k in enumerate(('x','y'))) and e['backing']==[math.floor(r[k])for k in ('width','height')],'actual gesture current canvas exact same geometry or native document scroll translation')
 lease=dict(x=fr['x'],y=fr['y'],width=fr['width'],height=fr['height'],ratio=f['pixelRatio'],w=f['backingAfter'][0],h=f['backingAfter'][1])
 need(es['lastFrame']==lease and all(es[k]==sf[k]for k in ('asset','view','active','physical','ownerMap','roots','parts','pose','displayPose','moving','motion','serial','generation','target','labelOn','selected','anchor')),'actual source gesture event retains latest successfully presented exact current source state')
 return f
def native_gesture_capture(N,actions,snapshots):
 S={q['name']:q for q in snapshots}
 for a in actions:
  k=a['kind']
  if k not in ('focusRetire','wheel','drag'):continue
  x,z=S[a['before']],S[a['after']];rows=[q for q in N['events']if x['ordinal']<q['ordinal']<z['ordinal'] and q['id']==DOC]
  if k=='wheel':
   er=[e for e in rows if e['type']=='wheel'and e['stage']in ('early','bubble')]
   need(len(er)==2 and [e['stage']for e in er]==['early','bubble']and er[0]['token']==er[1]['token']and er[0]['phase']==1 and er[1]['phase']==3,'actual native wheel early and same completed bubble')
  else:
   er=[e for e in rows if e['stage']=='early'and e['type']in (('pointerdown','pointerup') if k=='focusRetire'else('pointerdown','pointermove','pointerup')) and (e['type']!='pointermove'or e['buttons']==1)]
   need(len(er)>=2 and (len(er)==2 if k=='focusRetire'else len(er)>=5)and er[0]['type']=='pointerdown'and er[-1]['type']=='pointerup'and all(e['type']=='pointermove'for e in er[1:-1]) and all(e['pointerId']==er[0]['pointerId']and e['pointerType']=='mouse'and e['primary']is True for e in er),'actual native same held current source gesture pointer')
  ff=[native_gesture_event(e,N)for e in er]
  need(all(a0['ordinal']<=b0['ordinal']for a0,b0 in zip(ff,ff[1:]))and ff[0]['ordinal']>=x['camera']['renderOrdinal']and ff[-1]['ordinal']<=z['camera']['renderOrdinal'],'actual completed native gesture event frames ordered inside exact source checkpoints')
  if k=='wheel':need(ff[0]['ordinal']<ff[1]['ordinal']and ff[1]['ordinal']==z['camera']['renderOrdinal'] and ff[1]['projection']==z['camera']['projection'],'actual native wheel rendered current changed projection before bubble')
  if k=='drag':need(ff[0]['ordinal']<ff[-1]['ordinal'] and len({f['ordinal']for f in ff})>=3 and ff[-1]['cameraMatrix']==z['camera']['matrix'],'actual native drag distinct current intermediate camera frames and terminal world matrix')
  if k=='focusRetire':need(ff[0]['ordinal']<ff[-1]['ordinal']and ff[0]['cameraMatrix']==ff[-1]['cameraMatrix']==z['camera']['matrix'],'actual native focus retired held gesture, genuine restored current frame without camera movement')
 return True
def source_png_blobs(embedded,blobs,document):
 need(len(embedded)==len(blobs)==3,'exact three embedded source texture Blob objects')
 pngs={}
 for e in embedded:
  need(e['mimeType']=='image/png','exact canonical original source MIME')
  m=[b for b in blobs if b['sha256']==e['sha256'] and b['size']==e['bytes'] and b['type']==e['mimeType'] and b['base64']==e['base64'] and b['documentURL']==document];need(len(m)==1,'exact native original image Blob body');pngs[m[0]['blobURL']]=e
 need(len(pngs)==3 and len({b['blobURL']for b in blobs})==3,'exact unique native same-document PNG Blob URLs');return pngs

def focus_retire_stage(observation,stage,start,point,source,camera):
 # Native observations, not Promise truthiness or synthetic DOM focus.
 if stage not in ('hidden','restored'):return False
 events=observation['events'];rows=[v for v in events if v['ordinal']>start and v['stage']=='early'and v['trusted']is True]
 downs=[v for v in rows if v['type']=='pointerdown'and v['id']==DOC and v['targetCurrent']is True and v['pointOwnsCanvas']is True and v['pointOwner']==DOC and v['primary']is True and v['pointerType']=='mouse'and v['button']==0 and v['buttons']==1 and [v['x'],v['y']]==point]
 if len(downs)!=1:return False
 down=downs[0];blurs=[v for v in rows if v['type']=='blur'and v['targetWindow']is True and v['ordinal']>down['ordinal']]
 hidden=[v for v in rows if v['type']=='visibilitychange'and v['targetDocument']is True and v['hidden']is True and v['ordinal']>down['ordinal']]
 if not blurs or not hidden:return False
 if any(v['type']=='pointerup'and v['id']==DOC and v['ordinal']>down['ordinal']for v in rows):return False
 if stage=='hidden':return observation['hidden']is True and observation['focus']is False
 visible=[v for v in rows if v['type']=='visibilitychange'and v['targetDocument']is True and v['hidden']is False and v['ordinal']>hidden[-1]['ordinal'] and v['ordinal']>blurs[0]['ordinal']]
 if not visible or observation['hidden']is not False or observation['focus']is not True:return False
 frames=[f for f in observation['frames']if f['ordinal']>visible[-1]['ordinal'] and f['afterOrdinal']>f['ordinal'] and f.get('error')is None and f['currentCanvas']is True and f['nativeLost']is f['nativeLostAfter']is False and f['canvas']==DOC and f['scene']==camera['scene']and f['camera']==camera['camera']and f['context']==camera['context']==1 and f['before']['bad']==f['after']['bad']==0 and f['after']['draws']>f['before']['draws']and f['after']['clears']>f['before']['clears']]
 if not frames:return False
 f=frames[-1];return f['ordinal']>camera['renderOrdinal'] and f['cameraMatrix']==camera['matrix'] and f['projection']==camera['projection'] and f['optics']['inverse']==camera['inverse'] and f['backingAfter']==camera['backing'] and all(f['source'][k]==source[k]for k in ('asset','view','active','physical','roots','ownerMap','parts','pose','displayPose','moving','motion','serial','generation','selected','anchor','target','labelOn'))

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
 E=oracle([]);pins=E['pins'];expected=source_digest_filter(runtime,pins);yes(expected==sorted([pins['direct']['bytes'],pins['history']['bytes'],pins['history']['rawBytes']]))
 no(lambda:source_digest_filter(runtime.replace(b'37489,100016,107988',b'62189,91160,158168'),pins))
 no(lambda:source_digest_filter(runtime.replace(b'37489,100016,107988',b'37489,100016'),pins))
 no(lambda:source_digest_filter(runtime.replace(b'SOURCE_DIGEST_BYTES.includes(n)',b'tr.includes(n)'),pins))
 labels=E['states']['physical']['labels'];yes(source_plaque_filter(runtime,labels)==sorted({(q['width'],q['height'])for q in labels}))
 no(lambda:source_plaque_filter(runtime.replace(b'[[143,64],[432,90],[608,240],[624,77],[832,122]]',b'[[528,264],[538,250],[708,84]]'),labels))
 no(lambda:source_plaque_filter(runtime.replace(b'[[143,64],[432,90],[608,240],[624,77],[832,122]]',b'[[143,64],[432,90],[608,240],[624,77]]'),labels))
 no(lambda:source_plaque_filter(runtime.replace(b'SOURCE_PLAQUE_SIZES.some(',b'foreign.some(',1),labels))


 embedded=E['source']['embedded'];blobs=[dict(sha256=e['sha256'],size=e['bytes'],type=e['mimeType'],base64=e['base64'],documentURL=origin+ROOT,blobURL='blob:'+origin+'/'+str(i))for i,e in enumerate(embedded)]
 yes(len(source_png_blobs(embedded,blobs,origin+ROOT))==3)
 for i,k,v in [(0,'type','image/jpeg'),(1,'size',0),(0,'base64','bad'),(1,'documentURL','https://foreign.invalid'),(1,'blobURL',blobs[0]['blobURL'])]:
  q=copy.deepcopy(blobs);q[i][k]=v;no(lambda q=q:source_png_blobs(embedded,q,origin+ROOT))
 no(lambda:source_png_blobs(embedded,blobs[:-1],origin+ROOT))
 yes(source_bitmap_filter(runtime,embedded)==sorted(e['bytes']for e in embedded))
 no(lambda:source_bitmap_filter(runtime.replace(b'4364,5176,6212',b'4364,5176,1'),embedded))
 no(lambda:source_bitmap_filter(runtime.replace(b'SOURCE_BITMAP_BYTES.includes(v.size)',b'foreign.includes(v.size)'),embedded))
 bitmaps=[dict(id=i+1,rawSHA256=e['sha256'],bytes=e['bytes'],type=e['mimeType'],url=origin+ROOT,width=e['width'],height=e['height'],argCount=2,options={'premultiplyAlpha':'none','colorSpaceConversion':'none'})for i,e in enumerate(embedded)]
 yes(source_bitmap_inputs(embedded,bitmaps,origin+ROOT))
 for k,v in [('rawSHA256',embedded[1]['sha256']),('bytes',0),('type','image/jpeg'),('url','foreign'),('width',400),('options',{}),('id',2)]:
  q=copy.deepcopy(bitmaps);q[0][k]=v;no(lambda q=q:source_bitmap_inputs(embedded,q,origin+ROOT))

 rr=[dict(token=i,motionToken=1)for i in range(1,6)];cc=[dict(token=i,motionToken=1,error=None,context=1,ordinal=i*10,afterOrdinal=i*10+9)for i in range(1,6)];ff=[dict(raf=dict(token=i),source=dict(moving=True),ordinal=i*10+1)for i in range(1,6)];nn=dict(rafRequests=rr,rafCallbacks=cc,rafObserverErrors=[],frames=ff);acts=[dict(kind='button')]
 yes(native_raf_capture(nn,acts))
 for field,value in [('rafRequests',rr[:-1]),('rafCallbacks',cc[:-1]),('rafObserverErrors',['foreign']),('frames',ff[:-1])]:
  no(lambda field=field,value=value:native_raf_capture(dict(nn,**{field:value}),acts))
 # Native source gesture lease modeled independent evidence only, never
 # substituted for current official actual events. Foreign native lease,
 # context loss, counters/size and missing/spoofed row must reject.
 rr=dict(x=26,y=193,width=323,height=458,right=349,bottom=651);lease=dict(x=26,y=193,width=323,height=458,ratio=1,w=323,h=458);source=dict(asset='physical',view='overview',active='physical-uuid',physical='physical-uuid',ownerMap=99,roots={},parts={},pose=dict(dial=0,press=0,left=0,right=0,upper=0),displayPose=dict(dial=0,press=0,left=0,right=0,upper=0),moving=False,motion=None,serial=1,generation=0,target=[0,0,0],labelOn=True,selected=None,anchor=None,lastFrame=lease)
 optics=[1 if i%5==0 else 0 for i in range(16)];frame=dict(ordinal=10,afterOrdinal=11,source=source,scene='scene',camera='camera',context=1,nativeLost=False,nativeLostAfter=False,currentCanvas=True,rect=rr,pixelRatio=1,backingAfter=[323,458],scroll=[0,0],cameraMatrix=optics,projection=optics,optics=dict(matrix=optics,projection=optics,inverse=optics),after=dict(draws=5,clears=2))
 bn=dict(frames=[frame],binds=[dict(scene='scene',camera='camera',context=1)])
 pe=dict(ordinal=12,id=DOC,tag='CANVAS',source=source,trusted=True,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,hidden=False,context=1,nativeLost=False,draws=5,clears=2,backing=[323,458],pixelRatio=1,canvasRect=rr,cameraLease=dict(scene='scene',camera='camera',renderOrdinal=10,matrix=optics,projection=optics,inverse=optics,scroll=[0,0]))
 yes(native_gesture_event(pe,bn) is frame)
 for field,value in [('context',99),('nativeLost',True),('draws',999),('clears',99),('backing',[1,1]),('pixelRatio',2),('pointOwnsCanvas',False),('pointOwner','foreign'),('cameraLease',dict(pe['cameraLease'],camera='foreign')),('cameraLease',dict(pe['cameraLease'],scene='foreign')),('cameraLease',dict(pe['cameraLease'],renderOrdinal=999)),('cameraLease',dict(pe['cameraLease'],matrix=[0]*16)),('source',dict(source,lastFrame=None)),('source',dict(source,ownerMap=93))]:no(lambda field=field,value=value:native_gesture_event(dict(pe,**{field:value}),bn))
 no(lambda:native_gesture_event(pe,dict(bn,frames=[dict(frame,error='failed renderer')])))
 no(lambda:native_gesture_event(pe,dict(bn,frames=[dict(frame,afterOrdinal=13)])))
 no(lambda:native_gesture_event(pe,dict(bn,frames=[dict(frame,nativeLostAfter=True)])))
 # Complete trusted native focus/visibility and restored current draw,
 # independent source authority (modeled, not a fake browser run).
 src0={k:'source-'+k for k in ('asset','view','active','physical','roots','ownerMap','parts','pose','displayPose','moving','motion','serial','generation','selected','anchor','target','labelOn')};c0=dict(scene='s',camera='c',context=1,renderOrdinal=2,matrix=[1],projection=[2],inverse=[3],backing=[323,458])
 e=dict(ordinal=4,stage='early',trusted=True,type='pointerdown',id=DOC,targetCurrent=True,pointOwnsCanvas=True,pointOwner=DOC,primary=True,pointerType='mouse',button=0,buttons=1,x=100,y=300)
 blur=dict(ordinal=5,stage='early',trusted=True,type='blur',targetWindow=True)
 hide=dict(ordinal=6,stage='early',trusted=True,type='visibilitychange',targetDocument=True,hidden=True);vis=dict(hide,ordinal=8,hidden=False)
 f=dict(ordinal=10,afterOrdinal=11,currentCanvas=True,nativeLost=False,nativeLostAfter=False,canvas=DOC,scene='s',camera='c',context=1,before={'draws':2,'clears':2,'bad':0},after={'draws':3,'clears':3,'bad':0},source=src0,cameraMatrix=[1],projection=[2],optics={'inverse':[3]},backingAfter=[323,458])
 h=dict(hidden=True,focus=False,events=[e,blur,hide],frames=[]);v=dict(hidden=False,focus=True,events=[e,blur,hide,vis],frames=[f])
 yes(focus_retire_stage(h,'hidden',3,[100,300],src0,c0));yes(focus_retire_stage(v,'restored',3,[100,300],src0,c0))
 for forged,stage in ((dict(h,events=[e,dict(blur,targetWindow=False),hide]),'hidden'),(dict(h,events=[e,blur]),'hidden'),(dict(h,hidden=False),'hidden'),(dict(v,events=[e,blur,hide]),'restored'),(dict(v,frames=[]),'restored'),(dict(v,frames=[dict(f,ordinal=7,afterOrdinal=7.5)]),'restored'),(dict(v,frames=[dict(f,source=dict(src0,active='foreign'))]),'restored'),(dict(v,events=[e,blur,hide,vis,dict(e,type='pointerup',ordinal=9)]),'restored')):
  no(lambda forged=forged,stage=stage:need(focus_retire_stage(forged,stage,3,[100,300],src0,c0),'actual true focus native evidence required'))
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
