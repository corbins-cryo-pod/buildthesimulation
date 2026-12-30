"""Local pure/loopback QA harness verification, no browser or product operation."""
import argparse,base64,copy,hashlib,http.server,importlib.util,json,pathlib,struct,subprocess,tempfile,threading,sys,urllib.request,urllib.error
def load(filename,name):
 p=pathlib.Path(__file__).with_name(filename);spec=importlib.util.spec_from_file_location(name,p);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
C=load('browser-qa.py','capture');V=load('validate-union.py','independent')
def reject(fn):
 try:fn()
 except (AssertionError,KeyError,ValueError):return True
 raise AssertionError('adversarial false acceptance')
def sha(b):return hashlib.sha256(b).hexdigest()
def full_native_static(root):
 # Mocked CDP event emissions exercise the *actual capture handlers*. No
 # browser claim; actual bytes come from the exact approved source file.
 fixture=(root/'public/styles/theme.css').read_bytes();digest=sha(fixture);mime='text/css; charset=utf-8';origin='http://127.0.0.1:1';docURL=origin+C.ROUTE;url=origin+'/styles/theme.css'
 binding={'page':'page-1','document':1,'url':docURL,'frameId':'frame','loaderId':'loader','mainRequestId':'main','cdpNavigation':{'at':0},'playwrightNavigation':{'document':1,'url':docURL,'at':0,'parentNull':True,'ordinal':1},'plan':{'at':0}}
 requestHeaders={'host':'127.0.0.1:1','referer':docURL,'accept':'text/css,*/*;q=.1','sec-fetch-site':'same-origin','sec-fetch-mode':'no-cors','sec-fetch-dest':'style'};responseHeaders={'content-type':mime,'content-length':str(len(fixture)),'cache-control':'no-store'}
 typed=C.strict_headers(requestHeaders,responseHeaders,mime,len(fixture));assert typed==V.typed_values(requestHeaders,responseHeaders,mime,len(fixture))
 class CDP:
  def __init__(self):self.handlers={};self.reads=[]
  def on(self,name,fn):assert name not in self.handlers;self.handlers[name]=fn
  def emit(self,k,e):self.handlers[k](copy.deepcopy(e))
  def send(self,name,args=None):
   if name=='Network.getResponseBody':self.reads.append(args['requestId']);return {'base64Encoded':False,'body':fixture.decode()}
   return {}
 class Page:
  def __init__(self,c):self.context=type('Context',(),{'new_cdp_session':lambda self,p:c})()
 class Req:
  redirected_to=None
  def all_headers(self):return dict(requestHeaders)
 class Res:
  def __init__(self,r):self.request=r;self.reads=0
  def all_headers(self):return dict(responseHeaders)
  def body(self):self.reads+=1;return fixture
 with tempfile.TemporaryDirectory()as td:
  out=pathlib.Path(td);dist=out/'dist';f=dist/'styles/theme.css';f.parent.mkdir(parents=True);f.write_bytes(fixture);q=object.__new__(C.QA);q.out=out;q.dist=dist;q.base=origin;q.documents={'page-1':1};q.nativeExtra={};q.nativeRequestIndex={};q.nativeNetwork={};q.nativeSessions={};q.cdpNavigations={'page-1':[]};q.cdpOrphans=[];q.cdpCacheEvents=[];q.nativeBodyCache={};q.nativeBodyReads=[];q.ordinaryReceipts=[];q.faviconReceipts=[{'page':'page-1','document':1,'native':[]}];q.utf8_manifest={'styles/theme.css':{'bytes':len(fixture),'sha256':digest,'contentType':mime}};q.request_objects={};q.response_objects={};q.finished={};q.poisonDocuments=set();c=CDP();p=Page(c);C.QA.install_network(q,p,'page-1')
  assert 'Network.requestServedFromCache'in c.handlers
  def emit(rid,extraFirst=False):
   a={'requestId':rid,'timestamp':10.,'type':'Stylesheet','loaderId':'loader','frameId':'frame','documentURL':docURL,'request':{'url':url,'method':'GET','headers':requestHeaders},'initiator':{'type':'parser'}}
   rq={'requestId':rid,'headers':requestHeaders}
   rr={'requestId':rid,'timestamp':10.008,'type':'Stylesheet','loaderId':'loader','frameId':'frame','hasExtraInfo':True,'response':{'url':url,'status':200,'mimeType':'text/css','headers':responseHeaders,'timing':{'requestTime':10.,'receiveHeadersStart':1.,'receiveHeadersEnd':2.}}};ex={'requestId':rid,'statusCode':200,'headers':responseHeaders}
   if extraFirst:c.emit('Network.requestWillBeSentExtraInfo',rq)
   c.emit('Network.requestWillBeSent',a)
   if not extraFirst:c.emit('Network.requestWillBeSentExtraInfo',rq)
   c.emit('Network.responseReceived',rr);c.emit('Network.responseReceivedExtraInfo',ex);c.emit('Network.loadingFinished',{'requestId':rid,'timestamp':10.005});return a,rr
  a1,r1=emit('N1',True);a2,r2=emit('N2')
  assert q.nativeNetwork['page-1']['N1']['events'][0]['event']==a1 and q.nativeNetwork['page-1']['N1']['events'][1]['event']==r1
  import time
  owner={'main':True,'parentNull':True,'frameURL':docURL,'navigation':False,'activeNavigation':binding['playwrightNavigation']};reqs=[]
  for i in [2,1]:
   r={'id':i,'page':'page-1','document':1,'url':url,'method':'GET','type':'stylesheet','redirectedFrom':None,'owner':owner,'at':time.monotonic()};o=Req();z=Res(o);q.request_objects[i]=o;row={'id':i,'page':'page-1','document':1,'url':url,'status':200,'type':'stylesheet','owner':owner,'at':time.monotonic()};q.response_objects[i]=(z,row);q.finished[i]={'id':i,'page':'page-1','document':1,'url':url,'owner':owner,'at':time.monotonic()};reqs.append(r)
  cap=q.ordinary_document(p,binding,reqs,['N1','N2']);again=q.ordinary_document(p,binding,reqs,['N1','N2']);assert cap['typedEquivalentClasses']==again['typedEquivalentClasses'] and len(cap['typedEquivalentClasses'])==1 and c.reads==['N1','N2'] and all(z[0].reads==1 for z in q.response_objects.values())
  R={x['id']:x for x in reqs};S={i:x[1]for i,x in q.response_objects.items()};F=q.finished;native=q.nativeNetwork;bindings={('page-1',1):binding};extras=q.nativeExtra;reads={(x['page'],x['nativeID']):x for x in q.nativeBodyReads}
  q.save('exact-utf8-mime-manifest.json',q.utf8_manifest);q.save('native-cdp-cache-events.json',[])
  V.index_proof(out,native,extras,q.nativeRequestIndex)
  assert V.all_native_body_reads(out,native,bindings)==reads
  def verify():return V.ordinary_proof(out,R,S,F,native,bindings,extras,reads,set(),{},[],[])
  assert verify()==({('page-1','N1'),('page-1','N2')},{1,2});n=0
  # Independent retained artifact negatives deliberately change the corresponding
  # authoritative raw inputs as well as the receipt where appropriate.
  frozen=copy.deepcopy(q.ordinaryReceipts)
  def restore():q.save('native-ordinary-http-receipts.json',frozen)
  for mode in ['missing-native','duplicate-native','missing-pw','wrong-class','body-file','wrong-header']:
   bad=copy.deepcopy(frozen);z=bad[0];old=None
   if mode=='missing-native':z['native'].pop()
   if mode=='duplicate-native':z['native'].append(copy.deepcopy(z['native'][0]))
   if mode=='missing-pw':z['playwright'].pop()
   if mode=='wrong-class':z['typedEquivalentClasses'][0]['cdpIDs'][0]='fake'
   if mode=='body-file':z['native'][0]['bodyFile']='native-bodies/'+'0'*64+'.bin'
   if mode=='wrong-header':
    old=R[2]['headers']['referer'];R[2]['headers']['referer']=origin+'/wrong';z['playwright'][0]['request']['headers']['referer']=origin+'/wrong'
   q.save('native-ordinary-http-receipts.json',bad)
   try:verify()
   except (AssertionError,KeyError,ValueError,FileNotFoundError):n+=1
   else:raise AssertionError(mode)
   if old is not None:R[2]['headers']['referer']=old
   restore()
  for mode in ['duplicate-finish','wrong-loader','cache-flag','wrong-primary-type','wrong-status','same-size-body-tamper']:
   frozenN=copy.deepcopy(native['page-1']['N1']);bad=copy.deepcopy(frozen);r=native['page-1']['N1'];path=out/reads[('page-1','N1')]['bodyFile']
   if mode=='duplicate-finish':r['events'].append(copy.deepcopy(r['events'][-1]))
   if mode=='wrong-loader':r['response']['loaderId']='other'
   if mode=='cache-flag':r['response']['response']['fromDiskCache']=True
   if mode=='wrong-primary-type':r['response']['type']='Script'
   if mode=='wrong-status':r['response']['response']['status']=206
   if mode=='same-size-body-tamper':path.write_bytes(fixture[:-1]+bytes([fixture[-1]^1]))
   bad[0]['native'][0]['native']=copy.deepcopy(r);q.save('native-ordinary-http-receipts.json',bad);reject(verify);n+=1
   native['page-1']['N1']=frozenN;path.write_bytes(fixture);restore()
  c.emit('Network.loadingFinished',{'requestId':'noStart','timestamp':12.});assert q.cdpOrphans[-1]['event']['requestId']=='noStart'and q.cdpOrphans[-1]['kind']=='finished'
  c.emit('Network.requestServedFromCache',{'requestId':'N2'});assert q.cdpCacheEvents[-1]['event']['requestId']=='N2'and q.nativeNetwork['page-1']['N2']['events'][-1]['kind']=='cache';q.save('native-cdp-cache-events.json',q.cdpCacheEvents);reject(lambda:V.index_proof(out,native,extras,q.nativeRequestIndex));n+=1
  c.emit('Network.responseReceived',r1);c.emit('Network.loadingFinished',{'requestId':'N1','timestamp':10.006});r=native['page-1']['N1'];assert r['response']==r1 and r['finished']['timestamp']==10.005 and [e['kind']for e in r['events']]==['start','response','finished','response','finished'];reject(lambda:C.QA.native_lifecycle(r));n+=1
  # Exact auto-icon class: bool gesture either, not HTTP ExtraInfo false.
  icon=origin+'/favicon.ico';h={'referer':docURL,'sec-fetch-dest':'image','sec-fetch-mode':'no-cors','sec-fetch-site':'same-origin'}
  for gesture in [True,False]:
   auto={'page':'page-1','document':1,'start':{'type':'Other','initiator':{'type':'other'},'hasUserGesture':gesture,'request':{'method':'GET','url':icon,'headers':dict(h)},'documentURL':docURL,'frameId':'frame','loaderId':'loader'},'response':{'type':'Other','frameId':'frame','loaderId':'loader','hasExtraInfo':True,'response':{'url':icon,'status':200,'mimeType':'image/x-icon'}}}
   ext={'hasExtraInfo':True,'request':[{'event':{'headers':dict(h)}}],'response':[{'event':{'statusCode':200}}]}
   assert C.QA.auto_icon_class(auto,binding,ext)==V.auto_icon_proof(auto,binding,ext)
   for mode in ['wrong-type','initiator','gesture-int','gesture-missing','wrong-referer','missing-site','wrong-mode','wrong-dest','primary-contradiction','wrong-path','wrong-loader','wrong-current-doc','cache','extra-false','extra-duplicate']:
    a=copy.deepcopy(auto);e=copy.deepcopy(ext)
    if mode=='wrong-type':a['start']['type']='Image'
    if mode=='initiator':a['start']['initiator']['type']='parser'
    if mode=='gesture-int':a['start']['hasUserGesture']=1
    if mode=='gesture-missing':del a['start']['hasUserGesture']
    if mode=='wrong-referer':e['request'][0]['event']['headers']['referer']=origin+'/other'
    if mode=='missing-site':del e['request'][0]['event']['headers']['sec-fetch-site']
    if mode=='wrong-mode':e['request'][0]['event']['headers']['sec-fetch-mode']='cors'
    if mode=='wrong-dest':e['request'][0]['event']['headers']['sec-fetch-dest']='script'
    if mode=='primary-contradiction':a['start']['request']['headers']['referer']=origin+'/other'
    if mode=='wrong-path':a['start']['request']['url']=origin+'/unknown.ico'
    if mode=='wrong-loader':a['response']['loaderId']='other'
    if mode=='wrong-current-doc':a['start']['documentURL']=origin+'/other'
    if mode=='cache':a['cache']={'requestId':'x'}
    if mode=='extra-false':e['hasExtraInfo']=False
    if mode=='extra-duplicate':e['request'].append(copy.deepcopy(e['request'][0]))
    for f in [C.QA.auto_icon_class,V.auto_icon_proof]:reject(lambda:f(a,binding,e));n+=1
  return {'actualHandlerMockOrdinaryRows':2,'equivalentClassWithDuplicateIdenticalURLs':2,'nativeBodyCalls':c.reads,'PWBodyCalls':[x[0].reads for x in q.response_objects.values()],'autoGestureBooleans':[True,False],'negativeRefusals':n,'cacheAndOrphanRetained':True,'scope':'actual capture/validator functions with modeled CDP/PW event objects, exact source byte file; no browser'}
def auto_icon_real_server_static(root):
 # Real loopback HTTP icon body/headers; CDP event objects are modeled,
 # not actual browser evidence.
 import time
 with tempfile.TemporaryDirectory()as td:
  b=pathlib.Path(td);dist=b/'dist';dist.mkdir();manifest={};(b/'native-bodies').mkdir();(b/'favicon-proof').mkdir()
  for path,ref in C.FAVICONS.items():
   filename=path[1:];raw=(root/'public'/filename).read_bytes();assert len(raw)==ref['bytes']and sha(raw)==ref['sha256'];(dist/filename).write_bytes(raw)
   a='favicon-proof/raw-'+filename;z='favicon-proof/published-'+filename;(b/a).write_bytes(raw);(b/z).write_bytes(raw);manifest[path]={'raw':a,'published':z,'bytes':len(raw),'sha256':sha(raw)}
  class LocalHandler(C.Handler):
   def log_message(self,fmt,*args):print('HTTP icon fixture',fmt%args,file=sys.stderr)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *v,**kw:LocalHandler(*v,directory=str(dist),utf8_manifest={},**kw));server.favicon_receipts=[];server.favicon_lock=threading.Lock();server.favicon_active=0
  server.model=type('ModelPath',(),{'path':(dist/C.MODEL[1:]).resolve()})();threading.Thread(target=server.serve_forever,daemon=True).start()
  base='http://127.0.0.1:'+str(server.server_port);url=base+'/favicon.ico';docURL=base+C.ROUTE;ref=C.FAVICONS['/favicon.ico'];lo=time.monotonic()
  try:
   request=urllib.request.Request(url,headers={'Referer':docURL,'Sec-Fetch-Dest':'image','Sec-Fetch-Mode':'no-cors','Sec-Fetch-Site':'same-origin','Accept':'image/*'},method='GET')
   with urllib.request.build_opener(urllib.request.ProxyHandler({}),C.NoRedirect()).open(request,timeout=10)as rr:raw=rr.read();assert rr.status==200 and raw==(dist/'favicon.ico').read_bytes()
   until=time.monotonic()+2
   while server.favicon_active and time.monotonic()<until:time.sleep(.01)
   with server.favicon_lock:assert server.favicon_active==0 and len(server.favicon_receipts)==1;sr=copy.deepcopy(server.favicon_receipts[0])
  finally:server.shutdown();server.server_close()
  upper=time.monotonic();assert lo<=sr['startedAt']<=sr['finishedAt']<=upper and sha(raw)==ref['sha256']
  req=sr['requestHeaders'];res=sr['responseHeaders'];typed=C.strict_headers(req,res,ref['mime'],len(raw));d={'page':'page-1','document':1,'url':docURL,'frameId':'f','loaderId':'l','plan':{'at':lo},'cdpNavigation':{'at':lo}}
  a={'requestId':'icon','type':'Other','initiator':{'type':'other'},'hasUserGesture':False,'request':{'method':'GET','url':url,'headers':req},'documentURL':docURL,'frameId':'f','loaderId':'l','timestamp':10.};z={'requestId':'icon','type':'Other','frameId':'f','loaderId':'l','hasExtraInfo':True,'timestamp':10.008,'response':{'url':url,'status':200,'mimeType':ref['mime'],'headers':res,'timing':{'requestTime':10.,'receiveHeadersStart':1.,'receiveHeadersEnd':2.}}};end={'requestId':'icon','timestamp':10.005};n={'id':'icon','page':'page-1','document':1,'start':a,'response':z,'finished':end,'events':[{'kind':k,'event':x,'at':lo+i*.00001,'document':1}for i,(k,x)in enumerate([('start',a),('response',z),('finished',end)],1)]};C.QA.native_lifecycle(n)
  rawExtras={'page-1':{'icon':{'request':[{'event':{'requestId':'icon','headers':req},'document':1,'at':lo+.00001}],'response':[{'event':{'requestId':'icon','statusCode':200,'headers':res},'document':1,'at':lo+.00002}]}}};q=object.__new__(C.QA);q.nativeExtra=rawExtras;q.nativeNetwork={'page-1':{'icon':n}};q.out=b
  extra=C.QA.extra_proof(q,n,ref['mime'],len(raw),typed);classification=C.QA.auto_icon_class(n,d,extra);bodyFile='native-bodies/'+sha(raw)+'.bin';(b/bodyFile).write_bytes(raw)
  v={'native':n,'extra':extra,'autoClass':classification,'typed':typed,'path':'/favicon.ico','bytes':len(raw),'sha256':sha(raw),'bodyFile':bodyFile,'playwrightID':None,'scope':'native CDP-only actual body; no invented PW request','serverIndex':0,'serverTimeBounds':[lo,upper]}
  receipts=[{'page':'page-1','document':1,'binding':d,'native':[v]}]
  for key,val in [('favicon-source-published.json',manifest),('native-favicon-receipts.json',receipts),('native-favicon-server.json',[sr]),('native-favicon-server-terminal.json',{'active':0,'count':1}),('native-ordinary-http-receipts.json',[{'page':'page-1','document':1,'completedAt':upper}])]:q.save(key,val)
  def verify():return V.favicon_proof(b,{}, {}, q.nativeNetwork,{('page-1',1):d},rawExtras,b)
  assert verify()==({('page-1','icon')},{('page-1','icon')},set());neg=0
  for mode in ['duplicate-server','wrong-server-referer','wrong-index','wrong-time','wrong-server-body']:
   rows=copy.deepcopy([sr]);receipt=copy.deepcopy(receipts)
   if mode=='duplicate-server':rows.append(copy.deepcopy(sr))
   if mode=='wrong-server-referer':rows[0]['requestHeaders']['referer']=base+'/elsewhere'
   if mode=='wrong-index':receipt[0]['native'][0]['serverIndex']=1
   if mode=='wrong-time':receipt[0]['native'][0]['serverTimeBounds']=[lo+1,upper]
   if mode=='wrong-server-body':rows[0]['bodySHA256']='0'*64
   q.save('native-favicon-server.json',rows);q.save('native-favicon-server-terminal.json',{'active':0,'count':len(rows)});q.save('native-favicon-receipts.json',receipt);reject(verify);neg+=1
  return {'actualHTTP':True,'actualPinnedBytes':len(raw),'actualSHA256':sha(raw),'modeledCDPOnly':True,'negativeUniqueServerOwnerRefusals':neg,'noBrowserClaim':True}
def pointer_visual_static():
 # Synthetic native-shaped rows only, not browser evidence. Exercise the
 # actual capture planner, independent replay and actual action method order.
 import math,time
 G=load('qa_geometry.py','geometry_capture');rect={'x':178.5,'y':245.640625,'w':572.90625,'h':510}
 def hit(tag,x,y):
  if tag is None:return None
  n=int(tag[2:])if tag.startswith('AI')else None
  return {'source':tag,'action':'map'if n is not None else None,'value':n,'object':'fixed_hardware_4','faceIndex':4737,'meshUUID':'source-mesh','semantic':tag if n is not None else None,'distance':1.,'x':x,'y':y}
 def row(x,y,ndc,tag=None,fail=False,explicit=False):
  ns=[hit(tag if not(fail and i==4)else 'fixed_hardware',x+dx,y+dy)for i,(dx,dy)in enumerate([(0,0),(-1,0),(1,0),(0,-1),(0,1)])]
  q={'ndc':ndc,'hit':ns[0],'robust':tag is not None and tag.startswith('AI')and not fail,'neighbours':ns}
  if explicit:q.update(x=x,y=y)
  return q
 def base(view):
  q={'name':'view','location':{'scriptId':'8','lineNumber':0,'columnNumber':100},'url':'','hitBreakpoints':['br:1:0:100:http://127.0.0.1:1/_astro/passive.js'],'camera':view,'rect':dict(rect),'body':{'uuid':'same-source','scale':[1,1,1]},'parts':{},'membership':{'fixed':12528,'static':9752},'cross':[],'supplementCenter':None,'supplemental':[]}
  for n in [[-.15+i*.035,-.28+j*.035]for j in range(9)for i in range(19)]:
   x=math.floor(rect['x']+(n[0]+1)*rect['w']/2+.5);y=math.floor(rect['y']+(1-n[1])*rect['h']/2+.5);q['cross'].append(row(x,y,n))
  return q
 a,b=base('bench'),base('inputs');n=a['cross'][65]['ndc'];x=math.floor(rect['x']+(n[0]+1)*rect['w']/2+.5);y=math.floor(rect['y']+(1-n[1])*rect['h']/2+.5)
 a['cross'][65]=row(x,y,n,'AI4');b['cross'][65]=row(x,y,n,'AI6',True);strict,near=G.coarse_pointer_pair(a,b);assert strict is None and len(near)==1
 def expanded(old,tag):
  q=copy.deepcopy(old);q['supplementCenter']=[x,y]
  for v,w in [(x+i,y+j)for j in range(-4,5)for i in range(-4,5)]:
   n=[2*(v-rect['x'])/rect['w']-1,1-2*(w-rect['y'])/rect['h']];q['supplemental'].append(row(v,w,n,tag if (v,w)in [(x+1,y),(x+2,y)]else None,explicit=True))
  return q
 s={'center':[x,y],'radius':4,'anchor':list(near[0]),'bench':expanded(a,'AI4'),'inputs':expanded(b,'AI6')}
 # Capture internal tuples, JSON transport lists: check each respective form.
 cap=copy.deepcopy(s);cap['anchor']=near[0];pair=G.qualify_supplement(a,b,cap);assert pair and pair[0]['x']==x+1
 r={'originalBench':a,'other':b,'bench':copy.deepcopy(a),'supplement':s,'changedTarget':list(pair)};assert V.pointer_plan_receipt(r)==(x+1,y)
 strictR=copy.deepcopy(r);strictR['other']['cross'][65]=row(x,y,n,'AI6');strictR['supplement']=None;strictR['changedTarget']=[strictR['originalBench']['cross'][65],strictR['other']['cross'][65]];assert V.pointer_plan_receipt(strictR)==(x,y)
 pointerNeg=[]
 for label,mutate in {
  'omitted-original':lambda z:z['other']['cross'].pop(),
  'coarse-empty-no-supplement':lambda z:z.update(supplement=None),
  'wrong-radius':lambda z:z['supplement'].update(radius=5),
  'wrong-anchor':lambda z:z['supplement']['anchor'][0]['hit'].update(x=x+1),
  'wrong-center':lambda z:z['supplement'].update(center=[x+1,y]),
  'missing-candidate':lambda z:z['supplement']['inputs']['supplemental'].pop(),
  'wrong-camera':lambda z:z['supplement']['bench'].update(camera='moved'),
  'wrong-original-cross':lambda z:z['supplement']['bench']['cross'][0].update(robust=True),
  'forged-robust':lambda z:z['supplement']['inputs']['supplemental'][41]['neighbours'].__setitem__(4,None),
  'wrong-neighbor-ray':lambda z:z['supplement']['inputs']['supplemental'][41]['neighbours'][1].update(x=x+20),
  'wrong-source-membership':lambda z:z['supplement']['inputs']['supplemental'][41]['neighbours'][1].update(semantic='AI7'),
  'not-first-robust':lambda z:z.update(changedTarget=[z['supplement']['bench']['supplemental'][42],z['supplement']['inputs']['supplemental'][42]]),
  'supplement-with-coarse-pass':lambda z:z['other']['cross'].__setitem__(65,row(x,y,n,'AI6'))
 }.items():
  q=copy.deepcopy(r);mutate(q);reject(lambda:V.pointer_plan_receipt(q));pointerNeg.append(label)
 # Independently retained mouse/touch ledger joins: use a synthetic
 # source-shaped isolated fixture; explicitly reproduce the group-only
 # forged body/mesh adversary accepted by the old group-only planner.
 group=copy.deepcopy(r);touchView=base('inputs');touchView['body']['uuid']='distinct-touch-source';touchView['location']['scriptId']='9';planned=row(x,y,n,'AI4')['hit'];planned={**planned,'neighbours':row(x,y,n,'AI4')['neighbours']};touchView['plans']={'AI4':planned}
 touchGroup={'sourceView':touchView,'planned':planned};locator={'path':'/_astro/passive.js','view':{'loc':{'line':0,'column':100,'text':'D()'}},'hitLoc':{'line':1,'column':200,'text':'R.firstHit(t)'}}
 def pointer_ledger(label,rows,views,offset):
  page='page-1'if label=='mouse'else'page-2';reason='pre-pointer-geometry'if label=='mouse'else'pre-touch-geometry';name='actual-native-only-flush-preliminary-'+reason+'-'+page+'-document-1';url='http://127.0.0.1:1/simulations/equipment/10-02/simulator/';script=rows[0]['location']['scriptId']
  binding={'page':page,'document':1,'url':url,'plan':{'at':offset+1},'playwrightNavigation':{'at':offset+2,'parentNull':True},'cdpNavigation':{'at':offset+2},'loaderId':'loader-'+label,'frameId':'frame-'+label,'mainRequestId':'req-'+label}
  pre={'page':page,'document':1,'reason':reason,'phase':'preliminary','group':name,'ordinal':1,'final':{'documentBinding':binding}};final={'page':page,'document':1,'reason':'ordinary-completion','phase':'final','final':{'documentBinding':binding}}
  nativeURL='http://127.0.0.1:1'+locator['path'];ins=[]
  for i,(tag,req)in enumerate([('view',locator['view']['loc']),('hit',locator['hitLoc'])]):
   key='br:1:'+str(req['line'])+':'+str(req['column'])+':'+nativeURL;ins.append({'name':tag,'arguments':{'url':nativeURL,'lineNumber':req['line'],'columnNumber':req['column']},'requested':req,'response':{'breakpointId':key,'locations':[{'scriptId':script,'lineNumber':req['line'],'columnNumber':req['column']}]},'startedAt':offset+3+i*2,'completedAt':offset+4+i*2})
  rs=[{'rowIndex':i,'name':'view','startedAt':offset+7+i*3,'completedAt':offset+8+i*3,'result':{}}for i in range(len(rows))]
  vr=[{'view':v,'rowIndex':i,'rect':z['rect'],'raw':None,'observedAt':offset+9+i*3}for i,(v,z)in enumerate(zip(views,rows))]
  ledger={'label':label,'page':page,'document':1,'preflushGroup':name,'preflushOrdinal':1,'binding':binding,'installations':ins,'rows':copy.deepcopy(rows),'resumes':rs,'viewReceipts':vr,'failure':None,'recordedAt':offset+25}
  detach={'startedAt':offset+26,'completedAt':offset+27,'removed':[{'breakpointId':z['response']['breakpointId'],'result':{}}for z in ins],'disabled':{},'detached':True}
  ev={'ledger':'pointer-geometry-'+label+'.json','detach':'pointer-geometry-'+label+'-detach.json','page':page,'document':1,'preflushGroup':name}
  return ev,ledger,detach,pre,final
 group['geometryEvidence'],ml,md,mp,mf=pointer_ledger('mouse',[group['originalBench'],group['other'],group['supplement']['bench'],group['supplement']['inputs'],group['bench']],['bench','inputs','bench','inputs','bench'],10)
 touchGroup['geometryEvidence'],tl,td,tp,tf=pointer_ledger('touch',[touchView],['inputs'],100)
 groups={'pointer-readonly-cdp-planning-detached':group,'unpaused-native-touch-cancel-and-successor':touchGroup}
 fixtures={'actual-compiled-locator.json':locator,'native-only-flush.json':[mp,mf,tp,tf],'pointer-geometry-mouse.json':ml,'pointer-geometry-touch.json':tl,'pointer-geometry-mouse-detach.json':md,'pointer-geometry-touch-detach.json':td,'geometry-pauses.json':tl['rows'],'geometry-resumes.json':tl['resumes'],'pointer-supplement-planning.json':{'originalBench':group['originalBench'],'originalInputs':group['other'],'supplement':group['supplement']}}
 def check_join(fixtures,groups):
  with tempfile.TemporaryDirectory()as t:
   p=pathlib.Path(t)
   for name,data in fixtures.items():(p/name).write_text(json.dumps(data))
   return V.pointer_geometry_join(p,p,groups)
 assert check_join(fixtures,groups)
 forged=copy.deepcopy(groups);z=forged['pointer-readonly-cdp-planning-detached']
 for v in [z['originalBench'],z['other'],z['bench'],z['supplement']['bench'],z['supplement']['inputs']]:v['body']['uuid']='foreign-unobserved-body'
 for v in [z['supplement']['bench']['supplemental'][41],z['changedTarget'][0]]:
  v['hit']['meshUUID']='foreign-unobserved-mesh'
  for h in v['neighbours']:h['meshUUID']='foreign-unobserved-mesh'
 assert V.pointer_plan_receipt(z)==(x+1,y)
 reject(lambda:check_join(fixtures,forged));ledgerNeg=['old-group-only-foreign-body-and-mesh']
 for label,mutate in {
  'missing-first-ledger':lambda f,q:f.pop('pointer-geometry-mouse.json'),
  'wrong-current-document':lambda f,q:f['pointer-geometry-mouse.json'].update(document=2),
  'wrong-current-loader':lambda f,q:f['pointer-geometry-mouse.json']['binding'].update(loaderId='other'),
  'wrong-group-page':lambda f,q:q['pointer-readonly-cdp-planning-detached']['geometryEvidence'].update(page='page-2'),
  'missing-source-row':lambda f,q:f['pointer-geometry-mouse.json']['rows'].pop(),
  'duplicate-source-row':lambda f,q:f['pointer-geometry-mouse.json']['rows'].append(copy.deepcopy(f['pointer-geometry-mouse.json']['rows'][0])),
  'wrong-row-order':lambda f,q:f['pointer-geometry-mouse.json']['rows'].reverse(),
  'wrong-script-location':lambda f,q:f['pointer-geometry-mouse.json']['rows'][2]['location'].update(scriptId='foreign'),
  'wrong-resume-row':lambda f,q:f['pointer-geometry-mouse.json']['resumes'][2].update(rowIndex=1),
  'missing-resume':lambda f,q:f['pointer-geometry-mouse.json']['resumes'].pop(),
  'resume-after-retained-read':lambda f,q:f['pointer-geometry-mouse.json']['resumes'][2].update(completedAt=999),
  'nonblank-planning-raw':lambda f,q:f['pointer-geometry-mouse.json']['viewReceipts'][2].update(raw='foreign'),
  'detach-before-ledger':lambda f,q:f['pointer-geometry-mouse-detach.json'].update(startedAt=0),
  'touch-mouse-ledger-substitution':lambda f,q:f.update({'pointer-geometry-touch.json':copy.deepcopy(f['pointer-geometry-mouse.json'])}),
  'touch-global-row-substitution':lambda f,q:f.update({'geometry-pauses.json':copy.deepcopy(f['pointer-geometry-mouse.json']['rows'])}),
  'touch-group-plan-substitution':lambda f,q:q['unpaused-native-touch-cancel-and-successor']['planned'].update(meshUUID='foreign-touch'),
  'touch-wrong-view-order':lambda f,q:f['pointer-geometry-touch.json']['viewReceipts'][0].update(view='bench')
 }.items():
  f,q=json.loads(json.dumps(fixtures)),json.loads(json.dumps(groups));mutate(f,q)
  try:check_join(f,q)
  except (AssertionError,KeyError,ValueError,FileNotFoundError):ledgerNeg.append(label)
  else:raise AssertionError('pointer native ledger adversary accepted '+label)
 # Actual capture ledger methods, modeled only: pre-detach retention
 # occurs without any added CDP call, raw getter, render, view or input.
 def retain_model(label,ledger,pre):
  g=object.__new__(G.Geometry);pid=ledger['page'];binding=ledger['binding'];calls=[];saved={}
  class CDP:
   def send(self,name,params=None):calls.append(('cdp',name,params));assert name in ['Debugger.removeBreakpoint','Debugger.disable'];return {}
   def detach(self):calls.append(('detach',))
  class QA:
   def __init__(self):self.documents={pid:1};self.navigationPlans={pid:[binding['plan']]};self.pwNavigations={pid:[binding['playwrightNavigation']]};self.cdpNavigations={pid:[binding['cdpNavigation']]}
   def pid(self,p):assert p is g.p;return pid
   def save(self,name,data):calls.append(('save',name));saved[name]=copy.deepcopy(data)
  g.qa=QA();g.p=object();g.cdp=CDP();g.installations=ledger['installations'];g.rows=ledger['rows'];g.resumes=ledger['resumes'];g.viewReceipts=ledger['viewReceipts'];g.fail=None;g.breakpoints={x['response']['breakpointId']:x['name']for x in g.installations}
  ev=g.close_pointer_ledger(label,pre);assert calls==[('save',ev['ledger']),*[('cdp','Debugger.removeBreakpoint',{'breakpointId':k})for k in g.breakpoints],('cdp','Debugger.disable',None),('detach',),('save',ev['detach'])]
  assert saved[ev['ledger']]['rows']==ledger['rows']and saved[ev['ledger']]['resumes']==ledger['resumes']and saved[ev['ledger']]['viewReceipts']==ledger['viewReceipts']and saved[ev['ledger']]['recordedAt']<=saved[ev['detach']]['startedAt']<=saved[ev['detach']]['completedAt']
  return ev
 mouseEvidence=retain_model('mouse',ml,mp);touchEvidence=retain_model('touch',tl,tp);assert mouseEvidence!=touchEvidence and mouseEvidence['ledger']!=touchEvidence['ledger'] and mouseEvidence['detach']!=touchEvidence['detach']
 # Exercise actual capture action method with a modeled explicit down/up
 # ledger and debugger-resume receipt; absence cannot be synthesized.
 def event(kind,buttons):return {'type':kind,'id':'pc-model','target':'pc-model','currentWindow':True,'trusted':True,'primary':True,'pointerType':'mouse','button':0,'buttons':buttons,'pointerId':7,'x':20,'y':30,'at':1 if buttons else 2}
 def model(mode='ok',action=None):
  g=object.__new__(G.Geometry);g.rows=[];g.resumes=[];g.fail=None;ledger=[];writes=[];calls=[];stored={};raw=None;target={'x':20,'y':30,'source':'AI4'if action else 'fixed_hardware','action':action,'value':4 if action else None};plan={'body':{'uuid':'same-source'},'plans':{'X':target}}
  def audit(_):return copy.deepcopy({'raw':raw,'writes':writes,'events':ledger,'dom':{'motion':'false'}})
  def sourcehit():
   row={'name':'hit','bodyUUID':'same-source','hit':{'source':target['source'],'action':action,'value':target['value']}};i=len(g.rows);g.rows.append(row)
   now=time.monotonic()
   if mode!='no-resume':g.resumes.append({'rowIndex':i,'name':'hit','startedAt':now,'completedAt':time.monotonic(),'result':{}})
  class Mouse:
   def move(self,x,y):calls.append('move');assert (x,y)==(20,30)
   def down(self):calls.append('down');sourcehit();e=event('pointerdown',1);e['trusted']=mode!='untrusted-down';ledger.append(e)
   def up(self):
    nonlocal raw
    calls.append('up')
    if mode=='no-up':return
    e=event('pointerup',0);e['pointerId']=8 if mode=='wrong-id'else 7;ledger.append(e)
    if action:sourcehit();raw=json.dumps({'events':[{'action':action,'value':4}]});writes.append('one')
  class Page:
   mouse=Mouse()
   def wait_for_function(self,expr,arg=None,timeout=None):
    if 'pointerdown' in expr:calls.append('await-down');assert timeout==30000 and ledger[-1]['trusted']
    elif 'pointerup' in expr:calls.append('await-up');assert timeout==30000 and ledger[-1]['type']=='pointerup'and ledger[-1]['pointerId']==arg[-1]
    else:calls.append('await-action');assert action and timeout==90000 and raw
  g.p=Page();g.view=lambda name:plan;g.qa=type('QA',(),{'audit':staticmethod(audit),'save':staticmethod(lambda k,v:stored.update({k:copy.deepcopy(v)})),'record':staticmethod(lambda *a:None),'group':staticmethod(lambda *a,**k:None)})()
  return g,calls
 g,calls=model();receipt=G.Geometry.action(g,'front','X',None);assert calls==['move','down','await-down','up','await-up']and V.verify_visual_action_completion(receipt,g.rows,g.resumes)
 g,calls=model(action='map');r2=G.Geometry.action(g,'inputs','X','map',4);assert calls==['move','down','await-down','up','await-up','await-action']and V.verify_visual_action_completion(r2,g.rows,g.resumes)
 actionNeg=[]
 for mode in ['untrusted-down','no-resume','no-up','wrong-id']:
  g,calls=model(mode);reject(lambda:G.Geometry.action(g,'front','X',None));assert ('up'in calls)==(mode in ['no-up','wrong-id']);actionNeg.append(mode)
 replayNeg=[]
 for label,mutate in {'untrusted-up':lambda q:q['events'][1].update(trusted=False),'wrong-up-id':lambda q:q['events'][1].update(pointerId=8),'wrong-up-owner':lambda q:q['events'][1].update(target='Document'),'wrong-down-resume':lambda q:q['eventCompletion']['downResume'].update(result={'wrong':True}),'up-before-down-resume':lambda q:q['eventCompletion'].update(upSentAt=0),'missing-up-ledger':lambda q:q['after']['events'].pop(),'mid-write':lambda q:q['eventCompletion']['mid']['writes'].append('fake'),'after-motion':lambda q:q['after']['dom'].update(motion='true')}.items():
  q=copy.deepcopy(receipt);mutate(q);reject(lambda:V.verify_visual_action_completion(q,[receipt['actual'][0]],[receipt['eventCompletion']['downResume']]));replayNeg.append(label)
 text='M74 235 L123.83333333333333 235';assert V.exact_trace_points(text,2)==[('M','74','235'),('L','123.83333333333333','235')]
 traceNeg=[]
 for label,v,n in [('missing-space',text.replace(' L','L'),2),('double-space',text.replace(' L','  L'),2),('extra-tail',text+' ',2),('wrong-count',text,3),('junk',text+' Q1 1',2)]:
  reject(lambda:V.exact_trace_points(v,n));traceNeg.append(label)
 return {'scope':'modeled source-shaped rows and exact action ordering; not native browser','pointerAdversaries':pointerNeg,'actionAdversaries':actionNeg,'replayAdversaries':replayNeg,'SVGSeparatorAdversaries':traceNeg,'strictCoarsePositive':True,'boundedSupplementPositive':True,'staticAndActionOrderPositive':True,'nativeLedgerJoinPositive':True,'capturePreDetachLedgerPositive':True,'nativeLedgerAdversaries':ledgerNeg}
def admitted_render_seam_static(root):
 # Exercise EXACT extracted wrapper with a modeled original attach and
 # renderer. Receiver/argument/return/throw/order and error behavior only.
 runtime=(root/'scripts/equipment-models/10-02/qa-runtime.js').read_text();start=runtime.index(' function observeAttachedGeometry(api)');end=runtime.index(' if(captureGeometry&&',start);seam=runtime[start:end]
 js="""const assert=require('node:assert/strict');let liveGeometry=null,geometryOrdinal=0,geometryError=null,geometryAttached=0;const q={draws:0};let order=[],fault=false,expectedScene={},expectedCamera={},ret={},err=new Error('same throw'),output={};const geometryFrame=(r,s,c)=>{order.push('passive snapshot');assert.equal(r,renderer);assert.equal(s,expectedScene);assert.equal(c,expectedCamera);if(fault)throw Error('observer only');return output};
 const renderer={domElement:{id:'pc-model'},render:null},other={domElement:{id:'else'},render(){}},nativeOther=other.render;
 const native=function(...a){order.push('native render');assert.equal(this,renderer);assert.deepEqual(a,[expectedScene,expectedCamera]);if(this.throwNow)throw err;q.draws++;return ret};
 const api=Object.freeze({attach:function(...a){order.push('shared original attach');assert.equal(this,wrapped);if(a[0]===renderer)renderer.render=native;return a[0]}});"""+seam+"""
 const wrapped=observeAttachedGeometry(api);assert.equal(wrapped.attach(other),other);assert.equal(other.render,nativeOther);assert.equal(wrapped.attach(renderer),renderer);assert.equal(geometryAttached,1);assert.deepEqual(order,['shared original attach','shared original attach']);order=[];
 assert.equal(renderer.render(expectedScene,expectedCamera),ret);assert.deepEqual(order,['native render','passive snapshot']);assert.equal(liveGeometry.frame,output);assert.equal(liveGeometry.renderer,renderer);assert.equal(liveGeometry.scene,expectedScene);assert.equal(liveGeometry.camera,expectedCamera);assert.equal(liveGeometry.receiverSame,true);assert.equal(liveGeometry.arity,2);assert.equal(liveGeometry.ordinal,1);assert.equal(q.draws,1);
 order=[];renderer.throwNow=true;assert.throws(()=>renderer.render(expectedScene,expectedCamera),e=>e===err);assert.deepEqual(order,['native render']);assert.equal(liveGeometry.ordinal,1);assert.equal(q.draws,1);
 order=[];renderer.throwNow=false;fault=true;assert.equal(renderer.render(expectedScene,expectedCamera),ret);assert.deepEqual(order,['native render','passive snapshot']);assert.equal(q.draws,2);assert.equal(liveGeometry,null);assert.match(geometryError,/observer only/);console.log('pass original attach/receiver/args/result/throw/draw-order/observer-only fault');
 """
 p=subprocess.run(['node','-e',js],capture_output=True,text=True,check=True);assert p.stdout.strip()=='pass original attach/receiver/args/result/throw/draw-order/observer-only fault';return {'scope':'Exact extracted observer seam, modeled original callbacks, no native browser claim','result':p.stdout.strip()}
def original_geometry_observer_static(root):
 # Actual pinned Three GLTFLoader/rig and exact extracted read-only snapshot
 # in a CPU-only fixture. Native browser draw/authority are NOT claimed.
 runtime=(root/'scripts/equipment-models/10-02/qa-runtime.js').read_text();start=runtime.index(' const geometryFrame=');end=runtime.index(' function observeAttachedGeometry',start)
 js="""import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {buildPassiveRig,displayFractions} from './src/lib/equipment/10-02/passive-rig.mjs';import {parseRaw,appendRaw} from './public/equipment/10-02/passive-session.mjs';import {readFileSync} from 'node:fs';import assert from 'node:assert/strict';
 globalThis.self??=globalThis;globalThis.ProgressEvent??=class ProgressEvent{};globalThis.createImageBitmap=async blob=>{const a=new Uint8Array(await blob.arrayBuffer()),d=new DataView(a.buffer);assert.deepEqual([...a.slice(0,8)],[137,80,78,71,13,10,26,10]);return{width:d.getUint32(16),height:d.getUint32(20),close(){}}};
 const bytes=readFileSync('public/equipment/10-02/digidata-1550b.glb'),manifest=JSON.parse(readFileSync('public/equipment/10-02/xr-manifest.json'));const donor=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene,rig=buildPassiveRig(donor,manifest),raw=appendRaw(null,{action:'map',value:4}),state=parseRaw(raw).state;rig.pose(state,displayFractions(state),null);
 const scene=new T.Scene();scene.add(new T.HemisphereLight(),new T.DirectionalLight(),new T.DirectionalLight(),rig.root);const c=new T.PerspectiveCamera(35,572.90625/510,.003,5);c.position.set(.45000000000000007,.33,1.0500000000000003);c.quaternion.set(-.11543575572736198,.19966490843749918,.023694077943995036,.9727523329751936);scene.updateMatrixWorld(true);c.updateMatrixWorld(true);c.updateProjectionMatrix();const canvas={},renderer={domElement:canvas},$=()=>canvas;"""+runtime[start:end]+"""
 const z=geometryBytes(renderer,scene,c);const exact=JSON.stringify(z);assert.equal(JSON.stringify(geometryBytes(renderer,scene,c)),exact);const rect={x:178.5,y:245.640625,w:572.90625,h:510};const ray=new T.Raycaster(),hits=[];for(const pt of [[516,525],[517,525],[518,525]]){ray.setFromCamera({x:2*(pt[0]-rect.x)/rect.w-1,y:1-2*(pt[1]-rect.y)/rect.h},c);const a=rig.firstHit(ray);assert.equal(a.source,'AI1');const nearest=ray.intersectObject(rig.root,true).find(h=>{for(let n=h.object;n;n=n.parent)if(!n.visible)return false;return true});hits.push({point:pt,hit:a,meshUUID:nearest.object.uuid})}
 console.log(JSON.stringify({geometry:z,rect,hits,raw,parts:Object.fromEntries(['rocker','steel','flex'].map(k=>[k,{name:rig.source[k].name,uuid:rig.source[k].uuid}]))}));
 """
 p=subprocess.run(['node','--input-type=module','-e',js],cwd=root,capture_output=True,text=True,check=True);q=json.loads(p.stdout);frame=q['geometry']['frame'];data=q['geometry']['data'];source=V.native_geometry_source((root/'public'/V.MODEL[1:]).read_bytes(),(root/'public'/V.MANIFEST[1:]).read_bytes());hit=q['hits'][0];bench={'body':{'uuid':frame['bodyUUID'],'world':frame['bodyWorld']},'originalChildren':frame['bodyChildren'],'camera':frame['camera'],'parts':q['parts'],'plans':{'AI1':{'object':hit['hit']['object'],'meshUUID':hit['meshUUID']}}};g={'error':None,'attached':1,'ordinal':1,'startedAt':0,'completedAt':1,'drawBefore':0,'drawAfter':1,'actualDraws':1,'receiverSame':True,'arity':2,'lastDraw':frame,'current':frame,'data':data,'at':2,'canvasSame':True,'ownerDocument':True,'connected':True,'contextSame':True,'nativeLost':False}
 for v in q['hits']:
  x=V.verify_capture_geometry({'geometry':g,'at':2,'rect':q['rect']},{'draws':1,'raw':q['raw']},bench,v['point'],source);h=x['nearest'];assert (h['source'],h['action'],h['value'],h['faceIndex'],h['meshUUID'])==(v['hit']['source'],v['hit']['action'],v['hit']['value'],v['hit']['faceIndex'],v['meshUUID'])
 return {'scope':'Exact extracted read-only snapshot and original pinned Three-r182 GLTFLoader/rig in local CPU fixture; no actual rendered native draw','meshCount':len(frame['meshes']),'checkedPointFaces':[{'point':v['point'],'source':v['hit']['source'],'face':v['hit']['faceIndex']}for v in q['hits']]}
def capture_lifecycle_static(root):
 # Model the actual QA method with exact pinned original source vertices,
 # native-shaped events and a fixed prior measured camera; not new browser evidence.
 G=load('qa_geometry.py','capture_lifecycle_geometry');rect={'x':178.5,'y':245.640625,'w':572.90625,'h':510};pid=7;x,y=516,525
 source=V.native_geometry_source((root/'public'/V.MODEL[1:]).read_bytes(),(root/'public'/V.MANIFEST[1:]).read_bytes());I=V.IDENTITY.copy()
 camera={'uuid':'model-camera','position':[.45000000000000007,.33,1.0500000000000003],'quaternion':[-.11543575572736198,.19966490843749918,.023694077943995036,.9727523329751936],'matrixWorld':[.9191450300180579,0,-.39391929857916763,0,-.092193878390869,.9722263539400734,-.21511904957869438,0,.3829787234042553,.2340425531914893,.8936170212765958,0,.45000000000000007,.33,1.0500000000000003,1],'projection':[2.823347361292076,0,0,0,0,3.1715948023632126,0,0,0,0,-1.0012007204322595,-1,0,0,-.006003602161296778,0],'aspect':1.123345588235294,'fov':35,'zoom':1}
 frame={'sceneUUID':'model-scene','groupUUID':'model-group','bodyUUID':'model-body','bodyWorld':I,'bodyChildren':[{'name':n,'uuid':'node-'+n}for n in source['nodes']],'camera':camera,'meshes':[]};data=[]
 for i,((node,material),src)in enumerate(source['meshes'].items()):
  world=I.copy()
  if node=='signal_patch':world[13]=-.027
  name=node+'-'+material;m={'sourceNode':node,'nodeUUID':'node-'+node,'name':name,'uuid':'mesh-'+str(i),'geometryUUID':'geometry-'+str(i),'material':material,'side':0,'world':world,'sourceNodeWorld':world,'sourceNodePosition':world[12:15],'localPosition':[0,0,0],'localQuaternion':[0,0,0,1],'localScale':[1,1,1],'visible':node not in ['generic_host','usb_lead'],'positionVersion':0,'indexVersion':0,'positionCount':src['pn'],'indexCount':src['ni'],'positionType':'Float32Array','indexType':'Uint16Array'};frame['meshes'].append(m);data.append({'uuid':m['uuid'],'position':base64.b64encode(src['pos']).decode(),'index':base64.b64encode(src['idx']).decode()})
 frame['sceneChildren']=[{'uuid':'model-light-'+str(i),'type':v}for i,v in enumerate(['HemisphereLight','DirectionalLight','DirectionalLight'])]+[{'uuid':frame['groupUUID'],'type':'Group'}];frame['sceneMeshes']=[v['uuid']for v in frame['meshes']]
 def hit(dx,dy):
  p=[x+dx,y+dy];a=V.nearest_native_geometry(frame,source,rect,p)['nearest'];assert (a['source'],a['action'],a['value'])==('AI1','map',1);return {**a,'semantic':'AI1','object':a['name'],'x':p[0],'y':p[1]}
 target={**hit(0,0),'neighbours':[hit(dx,dy)for dx,dy in [(0,0),(-1,0),(1,0),(0,-1),(0,1)]]}
 parts={name:{'name':node+'-'+mat,'uuid':next(v['uuid']for v in frame['meshes']if v['name']==node+'-'+mat)}for name,node,mat in [('rocker','power_switch','dark'),('steel','signal_patch','steel'),('flex','signal_patch','black')]}
 bench={'rect':rect,'bitmap':[572,510],'dpr':1,'plans':{'AI1':target},'body':{'uuid':frame['bodyUUID'],'world':I},'originalChildren':frame['bodyChildren'],'parts':parts,'camera':camera}
 raw=json.dumps({'checkpoint':{'power':True,'usb':True,'connected':True,'firstInput':4}})

 def model(mode='ok'):
  events=[];calls=[];saved={};button=False;captured=False;position=[x,y];now=0;live=copy.deepcopy(frame);ordinal=1;drawTime=0
  base={'raw':raw,'writes':[{'raw':raw}],'draws':1,'sources':[{'id':1,'nativeSHA256':'fixed-source'}],'leases':[{'kind':'delivery'}],'contexts':1,'dom':{'authority':'true','graphics':'true','phase':'ready','motion':'false','contextLost':False}}
  def audit(_):return copy.deepcopy({**base,'events':events})
  def event(kind,xy,buttonCode,buttons,capture=False):
   nonlocal now
   now+=1;e={'type':kind,'id':'pc-model','target':'pc-model','currentWindow':True,'trusted':True,'primary':True,'pointerType':'mouse','pointerId':pid,'nativeLost':False,'x':xy[0],'y':xy[1],'at':now,'button':buttonCode,'buttons':buttons}
   if capture:e['captureMeta']={'eventIsPointer':True,'targetIsCanvas':True,'sameCurrentCanvas':True,'sameProbeCanvas':True,'ownerDocument':True,'connected':True}
   events.append(e)
  class Mouse:
   def move(self,a,b):
    nonlocal position,ordinal,drawTime
    position=[a,b];calls.append(('move',a,b))
    if button and a==x+1 and mode!='missing-got':event('gotpointercapture',[-17,-18],-1,0,True)
    if button and a==x+2 and mode!='missing-lost':event('lostpointercapture',[9,13],-1,0,True)
    event('pointermove',position,-1,1 if button else 0)
    if button and a==x+1 and mode in ['camera-shift','changed-target']:
     # Source-backed modeled input-driven camera change, not browser evidence.
     delta=.00002 if mode=='camera-shift'else .0207;live['camera']['position'][0]+=delta;live['camera']['matrixWorld'][12]+=delta;ordinal+=1;drawTime=now;base['draws']=ordinal
   def down(self):
    nonlocal button,captured
    calls.append(('down',));button=True;captured=True;event('pointerdown',position,0,1)
   def up(self):
    nonlocal button
    calls.append(('up',));button=False;event('pointerup',position,0,0)
  class Loc:
   def evaluate(self,expr,id):
    nonlocal captured
    assert id==pid and 'releasePointerCapture' in expr and captured;calls.append(('release',));captured=False;return {'id':pid,'before':True,'after':False,'sameCurrentCanvas':True,'ownerDocument':True,'connected':True}
  class Page:
   mouse=Mouse()
   def locator(self,sel):assert sel=='#pc-model';return Loc()
   def evaluate(self,expr,args):
    assert expr=='a=>window.__pcQA.captureProbe(a)';return {'url':'http://127.0.0.1:1/simulations/equipment/10-02/simulator/','id':args['id'],'x':args['x'],'y':args['y'],'canvasID':'pc-model','sameCanvas':True,'ownerDocument':True,'connected':True,'pointOwned':True,'canvasCount':1,'rect':rect,'dpr':1,'bitmap':bench['bitmap'],'nativeLost':False,'capture':None if args['id'] is None else captured,'held':[{'name':V.KEY,'mode':'exclusive','clientId':'changed'if mode=='lock-shift'and button else'actual-model-client'}],'pending':[],'at':now,'geometry':{'error':None,'attached':1,'ordinal':ordinal,'startedAt':drawTime,'completedAt':drawTime,'drawBefore':ordinal-1,'drawAfter':ordinal,'actualDraws':ordinal,'receiverSame':True,'arity':2,'lastDraw':copy.deepcopy(live),'current':copy.deepcopy(live),'data':copy.deepcopy(data),'at':now,'canvasSame':True,'ownerDocument':True,'connected':True,'contextSame':True,'nativeLost':False}}
   def wait_for_function(self,expr,arg,timeout):
    assert timeout==30000
    if len(arg)==5:
     n,id,kind,a,b=arg;calls.append(('wait',kind));assert any(G.capture_native_event(e,kind,id)for e in events[n:])and any(G.capture_motion_event(e,'pointermove',id,[a,b])for e in events[n:])
    else:
     n,id,a,b=arg;calls.append(('wait','up'));assert any(G.capture_motion_event(e,'pointerup',id,[a,b])for e in events[n:])
  qa=type('QA',(),{'audit':staticmethod(audit),'save':staticmethod(lambda k,v:saved.update({k:copy.deepcopy(v)}))})();return qa,Page(),audit(None),calls,saved
 qa,p,accepted,calls,saved=model();held,after,r=G.capture_lifecycle_case(qa,p,bench,accepted,source);assert V.verify_capture_lifecycle(r,accepted,bench,source)and [r['got']['x'],r['got']['y']]!=r['points']['pre-release-move']and r['got']['buttons']!=1 and r['lost']['buttons']!=1
 assert calls==[('move',x,y),('down',),('move',x+1,y),('wait','gotpointercapture'),('release',),('move',x+2,y),('wait','lostpointercapture'),('up',),('wait','up')]and saved['pointer-capture-lifecycle.json']==r
 qa,p,a,c,records=model('camera-shift');_,_,moving=G.capture_lifecycle_case(qa,p,bench,a,source);assert V.verify_capture_lifecycle(moving,a,bench,source)and moving['phases'][2]['native']['geometry']['current']['camera']!=moving['phases'][1]['native']['geometry']['current']['camera']
 fail=[]
 for mode in ['missing-got','missing-lost','lock-shift','changed-target']:
  qa,p,a,c,records=model(mode);reject(lambda:G.capture_lifecycle_case(qa,p,bench,a,source));proof=records['pointer-capture-lifecycle.json'];assert proof['failure']and proof['phases'][-1]['phase']=='failure';assert (('release',)in c)==(mode=='missing-lost')
  assert ('up',)not in c;fail.append(mode)
 def mutate_event(q,kind,field,value):
  for phase in q['phases']:
   for e in phase['audit']['events']:
    if e['type']==kind:e[field]=copy.deepcopy(value)
  q['got'if kind=='gotpointercapture'else'lost'][field]=copy.deepcopy(value)
 adversaries={
 'wrong-source':lambda q:q['target'].update(source='AI2'),
 'oversized-motion':lambda q:q['points'].update({'post-release-move':[x+6,y]}),
 'missing-got-phase':lambda q:q['phases'].pop(3),
 'missing-lost-phase':lambda q:q['phases'].pop(6),
 'wrong-got-id':lambda q:mutate_event(q,'gotpointercapture','pointerId',pid+1),
 'untrusted-got':lambda q:mutate_event(q,'gotpointercapture','trusted',False),
 'wrong-lost-owner':lambda q:mutate_event(q,'lostpointercapture','target','foreign'),
 'wrong-lost-canvas':lambda q:mutate_event(q,'lostpointercapture','captureMeta',{}),
 'nonfinite-native-metadata':lambda q:mutate_event(q,'gotpointercapture','x',float('nan')),
 'wrong-native-button-type':lambda q:mutate_event(q,'lostpointercapture','button','0'),
 'numeric-true-release-metadata':lambda q:q['release'].update(before=1),
 'numeric-true-capture-metadata':lambda q:mutate_event(q,'gotpointercapture','captureMeta',{k:1 for k in q['got']['captureMeta']}),
 'boolean-motion-button':lambda q:[e.update(button=False)for z in q['phases']for e in z['audit']['events']if e['type']=='pointerdown'],
 'boolean-motion-buttons':lambda q:[e.update(buttons=True)for z in q['phases']for e in z['audit']['events']if e['type']=='pointermove'and e['buttons']==1],
 'missing-live-geometry':lambda q:q['phases'][3]['native'].pop('geometry'),
 'missing-actual-render':lambda q:q['phases'][3]['native']['geometry'].update(drawBefore=1),
 'foreign-render-owner':lambda q:q['phases'][3]['native']['geometry'].update(receiverSame=1),
 'changed-live-camera-without-matrix':lambda q:q['phases'][3]['native']['geometry']['current']['camera']['position'].__setitem__(0,9),
 'changed-rendered-source-matrix':lambda q:[q['phases'][3]['native']['geometry'][k]['meshes'][0]['world'].__setitem__(12,.2)for k in ['lastDraw','current']],
 'changed-rendered-projection':lambda q:[q['phases'][3]['native']['geometry'][k]['camera']['projection'].__setitem__(0,9)for k in ['lastDraw','current']],
 'changed-rendered-geometry-bytes':lambda q:q['phases'][3]['native']['geometry']['data'][0].update(position='AAAA'),
 'changed-rendered-source-identity':lambda q:[q['phases'][3]['native']['geometry'][k].update(bodyUUID='wrong')for k in ['lastDraw','current']],
 'changed-derived-ray':lambda q:q['phases'][3]['sourceRay']['nearest'].update(source='AI2'),
 'missing-derived-ray':lambda q:q['phases'][3].pop('sourceRay'),
 'stale-render-phase':lambda q:q['phases'][3]['native']['geometry'].update(ordinal=0),
 'changed-valid-camera-stale-draw':lambda q:[q['phases'][3]['native']['geometry'][k]['camera']['matrixWorld'].__setitem__(12,.4501)for k in ['lastDraw','current']],
 'foreign-scene-solid':lambda q:[q['phases'][3]['native']['geometry'][k]['sceneMeshes'].append('unregistered-occluder')for k in ['lastDraw','current']],
 'foreign-mesh-owner':lambda q:[q['phases'][3]['native']['geometry'][k]['meshes'][0].update(nodeUUID='wrong')for k in ['lastDraw','current']],
 'release-before-got':lambda q:q['attempts'][3].update(at=0),
 'lost-after-up':lambda q:mutate_event(q,'lostpointercapture','at',999999),
 'missing-held-lock':lambda q:q['phases'][3]['native'].update(held=[]),
 'changed-writer-client':lambda q:q['phases'][3]['native']['held'][0].update(clientId='foreign'),
 'foreign-owner-point':lambda q:q['phases'][2]['native'].update(pointOwned=False),
 'unexpected-capture':lambda q:q['phases'][6]['native'].update(capture=True),
 'raw-changed':lambda q:q['phases'][5]['audit'].update(raw='changed'),
 'write-attempt':lambda q:q['phases'][4]['audit']['writes'].append({'raw':'wrong'}),
 'authority-withdrawn':lambda q:q['phases'][4]['audit']['dom'].update(authority='false'),
 'failed-phase-not-pass':lambda q:q.update(failure='timeout')
 }
 negatives=[]
 for name,change in adversaries.items():
  q=json.loads(json.dumps(r));change(q);reject(lambda:V.verify_capture_lifecycle(q,accepted,bench,source));negatives.append(name)
 return {'scope':'Modeled native-shaped event/lock/capture fixtures only, not browser or product operation','gotLostMetadataSeparateFromMotion':True,'actualCaptureMethodOrderModelPositive':True,'genuineInputChangedCameraSameSourceModelPositive':True,'captureFailurePreservationModel':fail,'independentAdversarialRefusals':negatives}
def main():
 a=argparse.ArgumentParser();a.add_argument('--source',type=pathlib.Path,required=True);a.add_argument('--minifier-evidence',type=pathlib.Path,required=True);a.add_argument('--astro-tar',type=pathlib.Path,required=True);args=a.parse_args();root=args.source.resolve();proof={'pointerVisualCorrection':pointer_visual_static(),'captureLifecycleCorrection':capture_lifecycle_static(root),'admittedRenderSeam':admitted_render_seam_static(root),'exactOriginalGeometryObserver':original_geometry_observer_static(root)}
 # Every named source path, exact bytes, typed MIME independently matched.
 for path,(n,h,mime) in C.SOURCES.items():
  raw=(root/'public'/path[1:]).read_bytes();assert len(raw)==n and sha(raw)==h and V.SOURCES[path]==(n,h,mime)
  utf=None if path==C.MODEL else {'contentType':mime,'bytes':n,'sha256':h}
  assert C.typed_rule('http://127.0.0.1:1'+path,utf)==V.route_type('http://127.0.0.1:1'+path,utf)
 proof['exactSourceFiles']=len(C.SOURCES)
 model=(root/'public'/C.MODEL[1:]).read_bytes();poison=model[:-1]+bytes([model[-1]^1]);V.poison_exact(model,poison)
 reject(lambda:V.poison_exact(model,model));reject(lambda:V.poison_exact(model,bytes([model[0]^1])+model[1:]))
 j=json.loads(model[20:20+struct.unpack_from('<I',model,12)[0]]);off=28+struct.unpack_from('<I',model,12)[0];ims={}
 for img in j['images']:
  v=j['bufferViews'][img['bufferView']];x=off+v.get('byteOffset',0);b=model[x:x+v['byteLength']];ims[sha(b)]=len(b);assert poison[x:x+v['byteLength']]==b
 assert ims==C.SOURCE_IMAGES==V.SOURCE_IMAGES;proof['exactEmbeddedImageBytes']=ims
 req={};res={'content-type':'model/gltf-binary','content-length':str(len(model)),'cache-control':'no-store'}
 assert C.strict_headers(req,res,'model/gltf-binary',len(model))==V.typed_values(req,res,'model/gltf-binary',len(model))
 bad=0
 for r,s in [({'range':'bytes=1-5'},res),(req,{**res,'location':'http://bad'}),(req,{**res,'content-encoding':'gzip'}),(req,{**res,'content-length':'5'}),(req,{**res,'content-range':'bytes 1-5/644092'}),(req,{**res,'content-type':'text/plain'}),(req,{**res,'cache-control':'max-age=100'})]:
  for f in [C.strict_headers,V.typed_values]:reject(lambda:f(r,s,'model/gltf-binary',len(model)));bad+=1
 # Same-domain CDP callback order is different from transfer-clock order.
 binding={'page':'page-1','document':1,'url':'http://127.0.0.1:1'+C.ROUTE,'frameId':'frame','loaderId':'loader'}
 def native(blob=False):
  url=('blob:http://127.0.0.1:1/identifier' if blob else 'http://127.0.0.1:1'+C.MODEL)
  st={'requestId':'request','timestamp':1.,'request':{'url':url},'type':'Fetch','documentURL':binding['url'],'frameId':'frame','loaderId':'loader'}
  rr={'requestId':'request','timestamp':1.008,'type':'Fetch','frameId':'frame','loaderId':'loader','hasExtraInfo':not blob,'response':{'status':200,'headers':res,'url':url}}
  if not blob:rr['response']['timing']={'requestTime':1.,'receiveHeadersStart':1.,'receiveHeadersEnd':2.}
  fin={'requestId':'request','timestamp':1.005}
  row={'id':'request','page':'page-1','document':1,'start':st,'response':rr,'finished':fin,'events':[{'kind':k,'event':v,'at':10.+i,'document':1}for i,(k,v)in enumerate([('start',st),('response',rr),('finished',fin)])]}
  return row
 for blob in [False,True]:
  row=native(blob);x=C.QA.native_lifecycle(row);assert V.event_lifecycle(row,['start','response','finished'])==x;C.QA.native_owner(row,binding);V.native_current(row,binding)
  for mutation in ['duplicate','wrong-doc','wrong-loader','wrong-frame','early-terminal','negative-callback','wrong-id']:
   r=copy.deepcopy(row)
   if mutation=='duplicate':r['events'].insert(2,copy.deepcopy(r['events'][1]))
   if mutation=='wrong-doc':r['events'][1]['document']=2
   if mutation=='wrong-loader':r['response']['loaderId']='other'
   if mutation=='wrong-frame':r['response']['frameId']='other'
   if mutation=='early-terminal':r['finished']['timestamp']=.9
   if mutation=='negative-callback':r['events'][2]['at']=9
   if mutation=='wrong-id':r['response']['requestId']='other'
   for f in [lambda: (C.QA.native_lifecycle(r),C.QA.native_owner(r,binding)),lambda:(V.event_lifecycle(r,['start','response','finished']),V.native_current(r,binding))]:reject(f);bad+=1
  if not blob:
   for field,val in [('receiveHeadersEnd',9.),('receiveHeadersStart',-1.),('requestTime',.9)]:
    r=copy.deepcopy(row);r['response']['response']['timing'][field]=val
    for f in [lambda:C.QA.native_lifecycle(r),lambda:V.event_lifecycle(r,['start','response','finished'])]:reject(f);bad+=1
 row=native();typed=C.strict_headers(req,res,'model/gltf-binary',len(model));extras={'page-1':{'request':{'request':[{'event':{'requestId':'request','headers':{}},'document':1,'at':10.1}],'response':[{'event':{'requestId':'request','statusCode':200,'headers':res},'document':1,'at':11.1}]}}};c=type('Capture',(),{})();c.nativeExtra=extras
 assert C.QA.extra_proof(c,row,'model/gltf-binary',len(model),typed)==V.extra_proof(row,extras,'model/gltf-binary',len(model),typed)
 for mutation in ('duplicate','wrongStatus','range','encoding'):
  badExtra=copy.deepcopy(extras);x=badExtra['page-1']['request']
  if mutation=='duplicate':x['response'].append(copy.deepcopy(x['response'][0]))
  if mutation=='wrongStatus':x['response'][0]['event']['statusCode']=206
  if mutation=='range':x['request'][0]['event']['headers']['range']='bytes=1-5'
  if mutation=='encoding':x['response'][0]['event']['headers']['content-encoding']='gzip'
  c.nativeExtra=badExtra;reject(lambda:C.QA.extra_proof(c,row,'model/gltf-binary',len(model),typed));reject(lambda:V.extra_proof(row,badExtra,'model/gltf-binary',len(model),typed));bad+=2
 proof['adversarialTypedClockOwnerRefusals']=bad
 proof['fullNativeOrdinaryAndAutoProof']=full_native_static(root)
 proof['actualIconServerModeledNativeClosure']=auto_icon_real_server_static(root)
 # Actual local HTTP streaming of exact donor and exact same-size poison.
 # Epoch setup below is explicitly pure fixture-state setup, not an actual
 # browser arm receipt or a substitute for the real browser evidence.
 with tempfile.TemporaryDirectory()as td:
  out=pathlib.Path(td);f=out/C.MODEL[1:];f.parent.mkdir(parents=True);f.write_bytes(model)
  class LocalHandler(C.Handler):
   def log_message(self,fmt,*args):print('HTTP fixture',fmt%args,file=sys.stderr)
  handler=lambda *v,**kw:LocalHandler(*v,directory=str(out),utf8_manifest={},**kw)
  srv=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);srv.model=C.ModelFixture(out,'integrity');t=threading.Thread(target=srv.serve_forever,daemon=True);t.start();base='http://127.0.0.1:'+str(srv.server_port)
  try:
   op=urllib.request.build_opener(urllib.request.ProxyHandler({}),C.NoRedirect())
   def get(path=C.MODEL,headers=None,method='GET'):
    with op.open(urllib.request.Request(base+path,headers=headers or {},method=method),timeout=5)as resp:return resp.status,resp.read(),C.normalized(resp.headers)
   n,data,h=get();assert n==200 and data==model and C.strict_headers({},h,'model/gltf-binary',len(data))
   srv.model.idle();assert srv.model.rows[0]['bodySHA256']==C.MODEL_SHA
   with srv.model.cv:srv.model.phase='poison';srv.model.epoch=1
   for _ in range(2):n,data,h=get();assert n==200 and data==poison and C.strict_headers({},h,'model/gltf-binary',len(data))
   for path,h,method in [(C.MODEL,{},'GET'),(C.MODEL+'?x=1',{},'GET'),(C.MODEL,{'Range':'bytes=0-1'},'GET'),(C.MODEL,{},'HEAD')]:
    try:get(path,h,method);raise AssertionError('must refuse')
    except urllib.error.HTTPError as e:assert e.code in (400,405,409)
   srv.model.idle();assert f.read_bytes()==model and srv.model.reservedPoison==2 and srv.model.active==0;proof['realLoopbackFixture']={'ordinary':1,'poison':2,'negative':4,'distUnchanged':True}
  finally:srv.shutdown();srv.server_close()
 # Exact package-lock minifier probes, not a standard site build. Two
 # separately pinned transforms: explicit empty tsconfig and the exact
 # inherited repository/Astro configuration. No fallback or alternate hash.
 import base64,tarfile
 evidence=args.minifier_evidence.resolve();evidence.mkdir(parents=True,exist_ok=True)
 lock=json.loads((root/'package-lock.json').read_text())['packages'];expectedSRI='sha512-uqZMTLr/zR/ed4jIGnwSLkaHmPjOjJvnm6TVVitAa08SLS9Z0VM8wIRx7gWbJB5/J54YuIMInDquWyYvQLZkgw=='
 astroSRI='sha512-oD3tlxTaVWGq/Wfbqk6gxzVRz98xa/rYlpe+gU2jXJMSD01k6sEDL01ZlT8mVSYB/rMgnvIOfiQQ3BbLdN237A=='
 astroURL='https://registry.npmjs.org/astro/-/astro-5.17.1.tgz'
 assert lock['node_modules/esbuild']['version']=='0.25.12'and lock['node_modules/@esbuild/linux-x64']['version']=='0.25.12'and lock['node_modules/@esbuild/linux-x64']['integrity']==expectedSRI and lock['node_modules/@esbuild/linux-x64']['resolved']=='https://registry.npmjs.org/@esbuild/linux-x64/-/linux-x64-0.25.12.tgz'
 assert all(lock['node_modules/astro'][k]==v for k,v in {'version':'5.17.1','resolved':astroURL,'integrity':astroSRI}.items())
 binary=root/'node_modules/@esbuild/linux-x64/bin/esbuild';binarySHA=sha(binary.read_bytes());assert binarySHA=='bab29b2ca7a9e89b67cf720b77b2d743f9f31f5cf0d5bd74ee8c8de30ced7014' and subprocess.check_output([str(binary),'--version'],text=True).strip()=='0.25.12'
 tarbytes=args.astro_tar.read_bytes();tarReceipt={'url':astroURL,'version':'5.17.1','bytes':len(tarbytes),'sha256':sha(tarbytes),'sha512':hashlib.sha512(tarbytes).hexdigest(),'sri':'sha512-'+base64.b64encode(hashlib.sha512(tarbytes).digest()).decode('ascii')}
 (evidence/'astro-tar-receipt.json').write_text(json.dumps(tarReceipt,indent=2)+'\n')
 assert tarReceipt=={'url':astroURL,'version':'5.17.1','bytes':628873,'sha256':'2d830e0a08a1a5279de187558ae7ed02ce10eeff50952263fbab07fa8bbcf3cc','sha512':'a03ded9714da5561aafd67dbaa4ea0c73551cfdf316bfad89697be814da35c93120f4d64eac1032f4d59953f26552601feb3209ef20e7e2410dc16cb74ddb7ec','sri':astroSRI}
 assert args.astro_tar.resolve()==evidence/'astro-5.17.1.tgz'
 tsconfig=(root/'tsconfig.json').read_bytes();(evidence/'repository-tsconfig.json').write_bytes(tsconfig)
 assert len(tsconfig)==109 and sha(tsconfig)=='b5b0a5b04a14cddd7713c5e1c82e86c79c17c2f86b170e26e9b170b3d5e01cd9' and hashlib.sha1(b'blob '+str(len(tsconfig)).encode()+b'\0'+tsconfig).hexdigest()=='8bf91d3bb997dfb0ea4a592b849545656f0fcebe'
 expectedConfigs={'package.json':(7616,'56bd2f405852be8fe78c2ac737a28f050e1378657e1f8c36e52320877854dadb'),'tsconfigs/base.json':(1618,'ebf359cd308507804b7bcf1cdd79a80928a12cbb3b1830f6f87eab16f7b88b8c'),'tsconfigs/strict.json':(260,'897756360c33c8dcdeae3b2741316e5eefe24e883f5988656bdef3089dc388d1')}
 configReceipts={}
 with tarfile.open(args.astro_tar,'r:gz')as tar:
  for name,(size,digest) in expectedConfigs.items():
   members=[x for x in tar.getmembers()if x.name=='package/'+name];assert len(members)==1 and members[0].isfile()
   raw=tar.extractfile(members[0]).read();installed=(root/'node_modules/astro'/name).read_bytes();outname='astro-'+name.replace('/','-');(evidence/outname).write_bytes(installed)
   assert raw==installed and len(installed)==size and sha(installed)==digest
   configReceipts[name]={'artifact':outname,'tarMember':'package/'+name,'bytes':size,'sha256':digest}
 (evidence/'config-receipt.json').write_text(json.dumps({'repository':{'artifact':'repository-tsconfig.json','bytes':len(tsconfig),'sha256':sha(tsconfig),'git':'8bf91d3bb997dfb0ea4a592b849545656f0fcebe'},'astro':configReceipts},indent=2)+'\n')
 with tempfile.TemporaryDirectory()as td:
  out=pathlib.Path(td);(out/'_astro').mkdir();source=root/'src/lib/equipment/10-02/passive-client.mjs';f=out/'_astro/passive.js';locator=pathlib.Path(__file__).with_name('locate-source.mjs')
  original=source.read_bytes();assert sha(original)=='8ed8bcdfef1560d728edad04b6252a37f9f0e89aa048c6f2a3a95d83fbeeda23';f.write_bytes(original)
  invoke=lambda:subprocess.run(['node',str(locator),str(out)],cwd=root,text=True,capture_output=True)
  r=invoke();(evidence/'direct-locator.stdout').write_text(r.stdout);(evidence/'direct-locator.stderr').write_text(r.stderr);assert r.returncode==0,r.stderr;direct=json.loads(r.stdout);assert direct['sha256']==sha(original)and direct['rig']=='rig'and direct['ray']=='ray'and direct['camera']=='camera'and direct['hitLoc']['text']=='rig.firstHit(ray)'and direct['view']['loc']['text']=='draw()'and direct['returnForm']=='direct'
  modes={'explicit-empty':({'bytes':18103,'sha256':'aa7c5f776929461f12dd9d517d367f403cfea0cdae591f9f6ceac070f67558af'},['--tsconfig-raw={}']),'repository-configured':({'bytes':18113,'sha256':'cb2723a2a06dc91c15c915b09507e9f65cff1311aac584c9ba9430c6cda6097d'},[])}
  emitted={};receipts={}
  for mode,(expected,options)in modes.items():
   # Preserve the original emitted bytes before any expected SHA/AST gate.
   artifact=evidence/(mode+'.js');cmd=[str(binary),'src/lib/equipment/10-02/passive-client.mjs','--minify','--format=esm',*options,'--outfile='+str(artifact)]
   proc=subprocess.run(cmd,cwd=root,text=True,capture_output=True);(evidence/(mode+'.esbuild.stdout')).write_text(proc.stdout);(evidence/(mode+'.esbuild.stderr')).write_text(proc.stderr)
   payload=artifact.read_bytes()if artifact.is_file()else None
   receipt={'mode':mode,'arguments':['src/lib/equipment/10-02/passive-client.mjs','--minify','--format=esm',*options],'returnCode':proc.returncode,'artifact':artifact.name,'bytes':len(payload)if payload is not None else None,'sha256':sha(payload)if payload is not None else None,'expected':expected}
   receipts[mode]=receipt;emitted[mode]=payload;(evidence/(mode+'.emission.json')).write_text(json.dumps(receipt,indent=2)+'\n')
  for mode,(expected,options)in modes.items():
   assert receipts[mode]['returnCode']==0 and {k:receipts[mode][k]for k in ['bytes','sha256']}==expected,receipts[mode]
  assert emitted['explicit-empty']!=emitted['repository-configured']
  locators={};negativeByMode={}
  for mode,minified in emitted.items():
   f.write_bytes(minified);r=invoke();(evidence/(mode+'.locator.stdout')).write_text(r.stdout);(evidence/(mode+'.locator.stderr')).write_text(r.stderr);assert r.returncode==0,r.stderr;small=json.loads(r.stdout)
   assert small['sha256']==sha(minified)and (small['rig'],small['ray'],small['camera'],small['rayCtor'])==('R','t','V','M.Raycaster')and small['returnForm']=='returned-two-operand-sequence'and small['raySetLoc']['line']==small['hitLoc']['line']and small['raySetLoc']['column']<small['hitLoc']['column']
   setcall,hit=small['raySetLoc']['text'],small['hitLoc']['text'];exact='return '+setcall+','+hit;sm=minified.decode();assert sm.count(exact)==1
   wrongs={'wrong-return-order':'return '+hit+','+setcall,'extra-firstHit':'return '+setcall+','+hit+','+hit,'extra-intervening-call':'return '+setcall+',Number(0),'+hit,'nested-sequence':'return '+setcall+',(0,'+hit+')','wrong-source-receiver':'return '+setcall+',otherRig.firstHit(t)','wrong-camera':'return '+setcall[:-2]+'otherCamera),'+hit,'wrong-ray':'return '+setcall+',R.firstHit(otherRay)','wrong-setFromCamera-receiver':'return otherRay'+setcall[1:]+','+hit,'duplicate-setFromCamera':'return '+setcall+','+setcall+','+hit}
   negatives=[]
   for name,val in wrongs.items():
    changed=sm.replace(exact,val);assert changed!=sm;f.write_text(changed);r=invoke();assert r.returncode!=0 and 'Error:'in r.stderr and not r.stdout;negatives.append({'case':name,'sha256':sha(changed.encode()),'error':next(x.strip()for x in r.stderr.splitlines()if x.startswith('Error:'))})
   negativeByMode[mode]=negatives;locators[mode]=small
  orig=original.decode();needle='  return rig.firstHit(ray);';assert orig.count(needle)==1;changed=orig.replace(needle,'  Number(0);\n'+needle);f.write_text(changed);r=invoke();assert r.returncode!=0 and 'Direct return must immediately follow exact setFromCamera statement'in r.stderr;directNegative={'case':'direct-intervening-call','sha256':sha(changed.encode()),'error':'Direct return must immediately follow exact setFromCamera statement'}
  proof['exactUnminifiedLocator']=direct;proof['exactMinifiedLocator']=locators['explicit-empty'];proof['exactConfiguredLocator']=locators['repository-configured']
  proof['minifier']={'version':'0.25.12','packageIntegrity':expectedSRI,'binarySHA256':binarySHA,'sourceSHA256':sha(original),'minifiedSHA256':sha(emitted['explicit-empty']),'configuredSHA256':sha(emitted['repository-configured']),'scope':'two exact original source esbuild transforms only, not compiled Astro output','emissions':receipts,'astroPackage':tarReceipt,'configReceipts':configReceipts}
  proof['locatorNegativeCases']=negativeByMode['explicit-empty']+[directNegative];proof['configuredLocatorNegativeCases']=negativeByMode['repository-configured']+[directNegative]
 print(json.dumps({'scope':'pure adversarial and genuine local HTTP fixture only, no browser or physical operation','proof':proof},indent=2))
if __name__=='__main__':main()
