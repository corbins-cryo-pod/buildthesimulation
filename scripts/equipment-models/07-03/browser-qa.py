#!/usr/bin/env python3
"""Real standard-dist software-browser evidence; no product hook or physical claim."""
import argparse,base64,collections,hashlib,http.server,json,os,pathlib,re,sys,threading,time,traceback,urllib.parse,urllib.request
from playwright.sync_api import sync_playwright,expect
from PIL import Image
from qa_geometry import visual_case
KEY='bts.equipment.07-03.micrometer.v1'
ROUTE='/simulations/equipment/07-03/simulator/'
MODEL='/equipment/07-03/microscope.glb';MODEL_SHA='5ce30cffdfffd88fbe3633ba137c4771399266bf3a80dfd6ce0dfcaedc612691'
OPTICS='/equipment/07-03/optics.mjs';OPTICS_SHA='fdc39017b85962dfb3c6c9d6bcbae4f59a04b3c29a5d30824e5ee00a096f4478'
VIEWER='/scripts/viewer-theme.js';CASES=['normal','early','authority','shared','consent','gl','visual','narrow','integrity','lifecycle']
UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest()
ACT=lambda a,v=None:'[data-mm-action="'+a+'"]'+('' if v is None else '[data-mm-value="'+str(v)+'"]')
def console_category(x):
 t=x['text'].lower()
 if 'webgl' in t or 'swiftshader' in t or 'shader' in t or 'gpu' in t:return 'graphics-related message (not causal attribution)'
 if 'deprecated' in t or 'deprecation' in t:return 'deprecation'
 if 'failed to load resource' in t or 'net::err' in t or 'http status' in t:return 'network-related message'
 return 'other'
TEXT_TYPES={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.md':'text/markdown'}
def exact_utf8_manifest(root):
 # Override only exact built regular files whose bytes round-trip strict UTF-8.
 # Binary, failed-decoding and unknown MIME remain unchanged.
 root=pathlib.Path(root).resolve();out={}
 for f in root.rglob('*'):
  if not f.is_file() or f.is_symlink() or f.suffix.lower()not in TEXT_TYPES:continue
  b=f.read_bytes()
  try:s=b.decode('utf-8','strict')
  except UnicodeDecodeError:continue
  assert s.encode('utf-8')==b
  out[str(f.relative_to(root))]={'bytes':len(b),'sha256':SHA(b),'contentType':TEXT_TYPES[f.suffix.lower()]+'; charset=utf-8'}
 return out
def legacy_module_positions(e,base,site):
 init=e['initiator'];positions=set();s=init.get('stack',{})
 while s:
  positions.update((v['url'],v['lineNumber'],v['columnNumber'])for v in s.get('callFrames',[])if v.get('url'));s=s.get('parent')
 if init.get('url') and 'lineNumber'in init and 'columnNumber'in init:positions.add((init['url'],init['lineNumber'],init['columnNumber']))
 return sorted((u,l,c)for u,l,c in positions if u==base+site['path'] and (site['lineStart'],site['columnStart'])<=(l,c)<(site['lineEnd'],site['columnEnd']))
class Handler(http.server.SimpleHTTPRequestHandler):
 def __init__(self,*args,directory=None,utf8_manifest=None,**kwargs):
  self.utf8_manifest=utf8_manifest or {};self.utf8_root=pathlib.Path(directory).resolve();super().__init__(*args,directory=directory,**kwargs)
 def guess_type(self,path):
  f=pathlib.Path(path).resolve();rel=str(f.relative_to(self.utf8_root))if f.is_relative_to(self.utf8_root)else None
  return self.utf8_manifest[rel]['contentType']if rel in self.utf8_manifest else super().guess_type(path)
 def log_message(self,fmt,*args):print('HTTP',fmt%args,flush=True)
 def end_headers(self):self.send_header('Cache-Control','no-store');super().end_headers()
class QA:
 def __init__(self,browser,base,out,seeds,dist,locator,case,utf8_manifest):
  self.browser,self.base,self.out,self.seeds,self.dist,self.locator,self.case=browser,base,out,seeds,dist,locator,case;self.utf8_manifest=utf8_manifest
  self.documents={};self.nativeNetwork={};self.nativeSessions={};self.nativeReceipts=[];self.blobReceipts=[];self.nativeOnlyReceipts=[];self.downloads=[];self.blobDocuments={};self.request_objects={};self.groups=[];self.raws=[];self.responses=[];self.requests=[];self.request_ids={};self.response_objects={};self.finished={};self.failures=[];self.console=[];self.errors=[];self.contexts=[];self.pages=[];self.images=[];self.provenance=[];self.no_fit=[];self.visual_failures=[];self.pauses=[]
  self.runtime=pathlib.Path(__file__).with_name('qa-runtime.js').read_text();out.mkdir(parents=True,exist_ok=True)
 def save(self,name,data):
  p=self.out/name;p.parent.mkdir(parents=True,exist_ok=True);p.write_text(json.dumps(data,ensure_ascii=True,indent=2)+'\n');return data
 def group(self,name,**data):
  self.groups.append({'group':name,**data});self.save('groups.json',self.groups);print('GROUP',name,flush=True)
 def seed(self,name):return None if name is None else self.seeds['records'][name]['raw']
 def record(self,name,raw,kind='canonical'):
  if kind=='corrupt':assert raw==MARKER;row={'name':name,'kind':kind,'raw':None,'rawMalformed':raw}
  else:assert raw is None or isinstance(raw,str);row={'name':name,'kind':'canonical','raw':raw}
  self.raws.append(row);self.save('raws.json',self.raws)
 def request(self,r,pid):
  i=len(self.requests)+1;self.request_ids[r]=i;self.request_objects[i]=r;self.requests.append({'id':i,'page':pid,'document':self.documents[pid],'url':r.url,'method':r.method,'type':r.resource_type,'redirectedFrom':r.redirected_from.url if r.redirected_from else None,'at':time.monotonic()})
 def response(self,r,pid):
  i=self.request_ids.get(r.request);row={'id':i,'page':pid,'document':next((x['document']for x in self.requests if x['id']==i),None),'url':r.url,'status':r.status,'type':r.request.resource_type,'at':time.monotonic()};self.responses.append(row);self.response_objects[i]=(r,row)
 def requestfinished(self,r,pid):
  i=self.request_ids.get(r);self.finished[i]={'id':i,'page':pid,'document':next((x['document']for x in self.requests if x['id']==i),None),'url':r.url,'at':time.monotonic()}
 def requestfailed(self,r,pid):
  self.failures.append({'id':self.request_ids.get(r),'page':pid,'url':r.url,'failure':r.failure,'at':time.monotonic()})
 def http_reference(self,path):
  with urllib.request.urlopen(self.base+path,timeout=30) as r:b=r.read();code=r.status;headers={k.lower():v for k,v in r.headers.items()}
  f=self.dist/path.lstrip('/');f=f/'index.html' if f.is_dir() else f
  assert code==200 and b==f.read_bytes()
  rel=str(f.relative_to(self.dist));utf8=self.utf8_manifest.get(rel)
  if utf8:assert headers['content-type'].lower()==utf8['contentType']and SHA(b)==utf8['sha256']and len(b)==utf8['bytes'] and b.decode('utf-8','strict').encode('utf-8')==b
  self.group('standard-http-'+path,path=path,status=code,bytes=len(b),sha256=SHA(b),headers=headers,utf8=utf8)
 def open(self,seed='A',size=(1440,1000),units=None,boot=False,delay=False,tamper=False,existing=None,deny=False):
  if existing is None:
   ctx=self.browser.new_context(viewport={'width':size[0],'height':size[1]},device_scale_factor=1,color_scheme='light',accept_downloads=True)
   self.contexts.append(ctx)
   ctx.add_init_script(script='('+self.runtime+')('+json.dumps({'key':KEY,'seed':self.seed(seed),'units':units,'bootGate':boot,'delayLease':delay,'traceStorage':self.case in ('authority','early'),'timerSite':self.locator['timerSite'],'denyStartup':deny})+')')
  else:ctx=existing
  p=ctx.new_page();pid='page-'+str(len(self.pages)+1);self.pages.append((p,pid));self.documents[pid]=0;self.install_network(p,pid);p.on('request',lambda r:self.request(r,pid));p.on('response',lambda r:self.response(r,pid));p.on('requestfinished',lambda r:self.requestfinished(r,pid));p.on('requestfailed',lambda r:self.requestfailed(r,pid))
  p.on('console',lambda m:self.console.append({'page':pid,'type':m.type,'text':m.text,'location':m.location}))
  p.on('pageerror',lambda e:self.errors.append({'page':pid,'error':str(e)}))
  if tamper:
   def alter(r):
    res=r.fetch();b=res.body();assert len(b)==1712920
    headers={k:v for k,v in res.headers.items() if k.lower() not in ['content-length','content-encoding']}
    r.fulfill(status=res.status,headers=headers,body=b[:-1]+bytes([b[-1]^1]))
   p.route('**'+MODEL,alter)
  self.navigate(p,ROUTE);return p
 def pid(self,p):return next(pid for page,pid in self.pages if page==p)
 def navigate(self,p,path,reload=False):
  pid=self.pid(p);self.documents[pid]+=1
  if reload:p.reload(wait_until='domcontentloaded')
  else:p.goto(self.base+path,wait_until='domcontentloaded')
 def install_network(self,p,pid):
  c=p.context.new_cdp_session(p);self.nativeSessions[pid]=c;rows=self.nativeNetwork.setdefault(pid,{})
  c.send('Network.enable',{'maxTotalBufferSize':40_000_000,'maxResourceBufferSize':8_000_000})
  def started(e):
   i=e['requestId'];url=e['request']['url'];old=rows.get(i)
   if old is not None or url in [self.base+MODEL,self.base+OPTICS,self.base+ROUTE]:
    if old is not None:old.setdefault('redirects',[]).append(e);return
    rows[i]={'id':i,'page':pid,'document':self.documents[pid],'start':e}
  def update(e,key):
   if e['requestId'] in rows:rows[e['requestId']][key]=e
  c.on('Network.requestWillBeSent',started);c.on('Network.responseReceived',lambda e:update(e,'response'));c.on('Network.loadingFinished',lambda e:update(e,'finished'));c.on('Network.loadingFailed',lambda e:update(e,'failed'))
 def retain_named_body(self,actual):
  digest=SHA(actual);f=self.out/'native-bodies'/str(digest+'.bin');f.parent.mkdir(parents=True,exist_ok=True)
  if f.exists():assert f.read_bytes()==actual
  else:f.write_bytes(actual)
  return str(f.relative_to(self.out))
 def body_receipt(self,r):
  response,row=self.response_objects[r['id']]
  if 'bodySHA256' not in row and 'bodyError' not in row:
   try:
    original=self.request_objects[r['id']];r['headers']={k.lower():v for k,v in original.all_headers().items()};row['headers']={k.lower():v for k,v in response.all_headers().items()}
    actual=response.body();url=urllib.parse.urlparse(row['url'])
    if url.scheme=='blob':
     row.update(bodyBytes=len(actual),bodySHA256=SHA(actual),nativeFinished=self.finished[r['id']],bodyFile=self.retain_named_body(actual))
    else:
     name=urllib.parse.unquote(url.path).lstrip('/');f=self.dist/name;f=f/'index.html' if f.is_dir() else f;expected=f.read_bytes()
     row.update(bodyBytes=len(actual),bodySHA256=SHA(actual),distSHA256=SHA(expected),sameDist=actual==expected,nativeFinished=self.finished[r['id']])
     if url.path in [MODEL,OPTICS]:row['bodyFile']=self.retain_named_body(actual)
     utf8=self.utf8_manifest.get(str(f.relative_to(self.dist)));row['utf8']=utf8
     if utf8:assert row['headers']['content-type'].lower()==utf8['contentType'] and row['bodySHA256']==utf8['sha256'] and row['bodyBytes']==utf8['bytes'] and actual.decode('utf-8','strict').encode('utf-8')==actual
   except Exception as e:row['bodyError']=str(e)
  return row
 def check_local(self,r,row):
  assert row['status']==200 and row.get('nativeFinished') and row.get('bodyBytes',0)>0 and 'bodyError' not in row
  assert row.get('sameDist') or self.case=='integrity' and row['url']==self.base+MODEL and row['bodyBytes']==1712920,row
  assert r['redirectedFrom'] is None and not any(x in r['headers'] for x in ['if-none-match','if-modified-since','if-match','if-unmodified-since','if-range'])
  assert 'no-store' in row['headers']['cache-control'].lower().split(',') or row['headers']['cache-control'].strip().lower()=='no-store'
  if row.get('utf8'):assert row['headers']['content-type'].lower()==row['utf8']['contentType'] and row['bodySHA256']==row['utf8']['sha256'] and row['bodyBytes']==row['utf8']['bytes']
 @staticmethod
 def stack_positions(s):
  return [(u,int(l)-1,int(c)-1)for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',s)]
 @staticmethod
 def cdp_positions(s):
  out=set()
  while s:
   out.update((v['url'],v['lineNumber'],v['columnNumber'])for v in s.get('callFrames',[]) if v.get('url'));s=s.get('parent')
  return out
 def named_source_http(self,p,a,label,held=False,valid=True):
  pid=self.pid(p);doc=self.documents[pid];qrows=a['sources']+a.get('legacyFetches',[]);urls={self.base+MODEL,self.base+OPTICS}
  # Pin this document's actual CDP main loader and every current matching native
  # Playwright request/Response/finished; do not confuse prior pages or reloads.
  deadline=time.monotonic()+10
  while True:
   native=[x for x in self.nativeNetwork[pid].values() if x['document']==doc];main=[x for x in native if x['start']['request']['url']==self.base+ROUTE and x['start']['type']=='Document'];named=[x for x in native if x['start']['request']['url'] in urls]
   requests=[x for x in self.requests if x['page']==pid and x['document']==doc and x['url'] in urls]
   # Exact legacy Request-object descriptor may appear after the gate starts; it
   # is not used to return or change the underlying fetch promise.
   observed=self.audit(p);qrows=observed['sources']+observed.get('legacyFetches',[])
   if len(main)==1 and len(named)==len(requests)==4 and len(qrows)==3 and len(observed['sources'])==2 and all(x.get('nativeSHA256')for x in observed['sources']) and all('response'in x and 'finished'in x for x in named) and all(x['id']in self.finished and x['id']in self.response_objects for x in requests):break
   if time.monotonic()>=deadline:raise AssertionError(('current-document exact named native body incomplete',pid,doc,main,named,requests,qrows))
   p.wait_for_timeout(20)
  assert len([x for x in qrows if x['kind']=='direct-string-candidate'])==2
  assert sum(x['path']==MODEL and x['kind']=='legacy-Request-object'for x in qrows)==1
  qrows=qrows+[{'kind':'legacy-native-optics-module','path':OPTICS,'url':self.base+OPTICS,'site':self.locator['legacyOptics']}]
  assert len(qrows)==4
  assert len(main)==1 and main[0]['start']['loaderId'];loader=main[0]['start']['loaderId'];frame=main[0]['start']['frameId'];matched=[];used=set()
  # Exact executing call-site frames, excluding the QA wrapper by requiring a
  # native URL shared with Error.stack from the actual named fetch invocation.
  for x in qrows:
   positions=[v for v in self.stack_positions(x['stack'])if v[0]!=self.base+ROUTE]if x['kind']!='legacy-native-optics-module'else [];options=[]
   if x['kind']!='legacy-native-optics-module':assert positions
   for y in named:
    e=y['start']
    if e['request']['url']!=x['url']:continue
    if x['kind']=='legacy-native-optics-module':
     same=legacy_module_positions(e,self.base,x['site'])
     if e['type']=='Script' and same:options.append((y,same))
    else:
     same=set(positions)&self.cdp_positions(e['initiator'].get('stack',{}))
     if e['type']=='Fetch' and positions[0] in same and (x['kind']!='direct-string-candidate' or any(u==self.base+self.locator['path'] for u,_,_ in same)):options.append((y,sorted(same)))
   assert len(options)==1,(x,options,named)
   y,overlap=options[0];assert y['id'] not in used and y['start']['loaderId']==loader and y['start']['frameId']==frame;used.add(y['id']);assert not y.get('redirects') and not y.get('failed')
   resp=y['response']['response'];assert resp['status']==200 and resp['url']==x['url'] and y['response']['type']==y['start']['type'] and not resp.get('fromDiskCache') and not resp.get('fromServiceWorker')
   h={k.lower():v for k,v in y['start']['request']['headers'].items()};rh={k.lower():v for k,v in resp['headers'].items()};assert not any(k in h for k in ['if-none-match','if-modified-since','if-match','if-unmodified-since','if-range']) and rh['cache-control'].strip().lower()=='no-store'
   if x['path']==OPTICS:assert rh['content-type'].lower()=='text/javascript; charset=utf-8'
   b=self.nativeSessions[pid].send('Network.getResponseBody',{'requestId':y['id']});raw=base64.b64decode(b['body'])if b['base64Encoded']else b['body'].encode('utf-8');sha=SHA(raw)
   wanted=MODEL_SHA if x['path']==MODEL else OPTICS_SHA;assert len(raw)==(1712920 if x['path']==MODEL else 14631) and ((sha==wanted)==(valid or x['path']==OPTICS))
   if x['kind']=='direct-string-candidate':assert sha==x['nativeSHA256'] and resp['url']==x['responseURL']
   if x['path']==OPTICS:assert raw.decode('utf-8','strict').encode('utf-8')==raw
   matched.append({'kind':x['kind'],'path':x['path'],'url':x['url'],'source':x,'native':y,'overlap':overlap,'bytes':len(raw),'sha256':sha,'bodyFile':self.retain_named_body(raw),'requestHeaders':h,'responseHeaders':rh})
  assert used=={x['id']for x in named}
  pw=[]
  for req in requests:
   row=self.body_receipt(req);self.check_local(req,row);pw.append({'request':dict(req),'response':dict(row)})
  assert sorted((x['url'],x['native']['start']['type'].lower(),x['bytes'],x['sha256'],x['bodyFile'])for x in matched)==sorted((x['response']['url'],x['request']['type'],x['response']['bodyBytes'],x['response']['bodySHA256'],x['response']['bodyFile'])for x in pw)
  final=self.audit(p)
  if held:
   mm=next(i for i in final['sources']if i['path']==MODEL);assert mm['nativeResolved'] and mm['waiting'] and not mm['delivered'] and not mm['appDigestCalls'] and not final['leases'] and final['contexts']==final['reads']==final['draws']==0 and not final['writes']
  r={'label':label,'page':pid,'document':doc,'loaderId':loader,'frameId':frame,'held':held,'prebody':a,'beforePeer':final if held else None,'matched':matched,'playwright':pw}
  self.nativeReceipts.append(r);self.save('named-source-native-receipts.json',self.nativeReceipts);return r
 def audit(self,p):
  # Numeric code units replace malformed strings before the driver is invoked.
  return p.evaluate("""()=>{const q=window.__mmQA;return q.safe({raw:q.raw(),units:q.units(),reads:q.reads,writes:q.writes,readTrace:q.readTrace,accessorFaults:q.accessorFaults,draws:q.draws,clears:q.clears,contexts:q.contexts,dom:q.dom(),events:q.events,storageEvents:q.storageEvents,storageTail:q.storageTail,storageAfter:q.storageAfter,tailInstalled:q.tailInstalled,callbacks:q.callbacks,files:q.files,fileEvents:q.fileEvents,blobs:q.blobs,sources:q.sources,legacyFetches:q.legacyFetches,leases:q.leases,timers:q.timers,timerOverflow:q.timerOverflow})}""")
 def raw(self,p):
  a=p.evaluate('()=>window.__mmQA.safe({raw:window.__mmQA.raw()})');assert 'rawMalformed' not in a;return a['raw']
 def source_evidence(self,p,label,valid=True):
  r=p.evaluate('async()=>window.__mmQA.evidence()');r['page']=self.pid(p);r['document']=self.documents[r['page']];self.provenance.append({'label':label,**r});self.save('native-provenance.json',self.provenance)
  sources=r['sources'];assert len(sources)==2 and {x['path'] for x in sources}=={MODEL,OPTICS}
  for x in sources:
   expected=MODEL_SHA if x['path']==MODEL else OPTICS_SHA;assert x['status']==200 and x['responseURL']==self.base+x['path'] and x['responseType']=='basic' and not x['responseRedirected'] and x['responseBodyUnused'] and x['bodyUnusedAtCall'] and x['bodyUsedAfterCall'] and x['bodyUsedResolved'] and x['bodyArgs']==0 and x['responseHeaders']['cache-control']=='no-store' and x['bodyCalls']==1 and x['responseId']==x['id'] and x['sameOriginalResponse'] and self.base+self.locator['path'] in x['stack'] and x['nativeResolved'] and x['delivered'] and x['sameNativeBuffer']
   assert x['responseAt']<=x['bodyCalledAt']<=x['nativeResolvedAt']<=x['nativeHashAt']<=x['deliveredAt']
   assert len(x['appDigestCalls'])==1 and x['appDigestCalls'][0]['sameBuffer'] and x['appDigestCalls'][0]['algorithm']=='SHA-256' and x['appDigestCalls'][0]['delivered'] and x['appDigestCalls'][0]['at']>=x['deliveredAt']
   if x['path']==OPTICS:assert x['responseHeaders']['content-type'].lower()=='text/javascript; charset=utf-8'
   assert x['appDigestHex']==x['nativeSHA256'] and x['nativeBytes']==(1712920 if x['path']==MODEL else 14631)
   assert (x['nativeSHA256']==expected)==(valid or x['path']==OPTICS)
  if valid:
   solver=[x for x in r['blobs'] if x.get('sha256')==OPTICS_SHA and x['type']=='text/javascript']
   assert len(solver)==1 and solver[0]['bytes']==14631 and solver[0]['revokedAt'] is not None
  pid=self.pid(p);doc=self.documents[pid]
  if not any(x['page']==pid and x['document']==doc and not x['held'] for x in self.nativeReceipts):r['namedHTTP']=self.named_source_http(p,self.audit(p),label,valid=valid)
  return r
 def ready(self,p,authority=True):
  p.wait_for_function("""v=>{const q=window.__mmQA,d=q.dom();return d&&d.authority===String(v)&&d.graphics==='true'&&['tray','holder'].includes(d.phase)&&d.canvas.ready==='true'&&q.contexts===1&&q.draws>0}""",arg=authority,timeout=120000)
  a=self.audit(p);self.source_evidence(p,'ready-'+str(len(self.provenance)));return a
 def flush(self,p,boot_blocked=False,strict=True,native_only=None):
  # Native requestfinished and exact original Response.body outside response handlers.
  # Never invoke networkidle while native arrayBuffer delivery is intentionally held.
  assert not boot_blocked,'No flush/networkidle during intentional actual source gate'
  pid=next(pid for page,pid in self.pages if page==p)
  if native_only is not None:
   assert strict and (self.case,native_only) in [('authority','last-inert-close'),('lifecycle','first-before-departure')]
   return self.flush_native_only(p,pid,native_only)
  if not p.is_closed():
   p.wait_for_load_state('load',timeout=60000);p.wait_for_load_state('networkidle',timeout=60000)
  deadline=time.monotonic()+25
  while True:
   requested=[r for r in self.requests if r['page']==pid and r['url'].startswith(self.base+'/')]
   pending=[r for r in requested if r['id'] not in self.finished and not any(f['id']==r['id'] for f in self.failures)]
   if not pending or time.monotonic()>=deadline or p.is_closed():break
   p.wait_for_timeout(50)
  for r in requested:
   if r['id'] in self.finished and r['id'] in self.response_objects:self.body_receipt(r)
  if not p.is_closed():
   self.blob_document(p)
   a=self.audit(p);doc=self.documents[pid]
   if a['sources'] and not any(x['page']==pid and x['document']==doc for x in self.nativeReceipts):
    self.named_source_http(p,a,'final-current-document',valid=not (self.case=='integrity'and any(x['path']==MODEL and x['nativeSHA256']!=MODEL_SHA for x in a['sources'])))
  self.save('native-http-progress.json',{'requests':self.requests,'responses':self.responses,'requestfinished':list(self.finished.values()),'requestfailed':self.failures,'unresolved':pending})
  if strict:
   assert not pending and not any(f['page']==pid for f in self.failures)
   for r in requested:
    assert r['id'] in self.finished and r['id'] in self.response_objects
    self.check_local(r,self.response_objects[r['id']][1])
 def flush_native_only(self,p,pid,reason):
  # Exactly two previously observed complete-native/global-idle false-red
  # contexts. No global idle inference, arbitrary grace sleep or hidden timeout.
  # The original load gate, 25-second pending-request bound, exact bodies,
  # native module and Blob receipts are retained, with explicit late arrivals.
  assert not p.is_closed();doc=self.documents[pid];p.wait_for_load_state('load',timeout=60000)
  receipt={'reason':reason,'page':pid,'document':doc,'rounds':[],'final':None}
  self.nativeOnlyReceipts.append(receipt);self.save('native-only-flush.json',self.nativeOnlyReceipts)
  deadline=time.monotonic()+25;previous=None
  def snapshot():
   requested=[r for r in self.requests if r['page']==pid and r['document']==doc]
   ids=[r['id']for r in requested];failed=[f for f in self.failures if f['page']==pid]
   responses=[x for x in self.responses if x['id'] in ids];finished=[x for x in self.finished.values()if x['id']in ids]
   return {'requested':ids,'responseIDs':[x['id']for x in responses],'finishedIDs':[x['id']for x in finished],'failed':failed,'pending':[i for i in ids if i not in self.finished or i not in self.response_objects]}
  while True:
   assert not p.is_closed() and self.documents[pid]==doc
   before=snapshot();assert before['requested'] and not before['failed']
   if before['pending']:
    receipt['rounds'].append({'before':before,'pending':True});self.save('native-only-flush.json',self.nativeOnlyReceipts)
    assert time.monotonic()<deadline,('native current document pending',before)
    p.wait_for_timeout(50);previous=None;continue
   requested=[r for r in self.requests if r['page']==pid and r['document']==doc]
   assert all(r['url'].startswith(self.base+'/')or r['url'].startswith('blob:'+self.base+'/')for r in requested)
   for r in requested:
    row=self.body_receipt(r)
    assert row['status']==200 and row['nativeFinished']==self.finished[r['id']] and row['bodyBytes']>0 and 'bodyError'not in row and r['redirectedFrom'] is None
    if r['url'].startswith(self.base+'/'):self.check_local(r,row)
   # Existing exact source-body/script and Blob proof, not a substitute.
   self.blob_document(p);a=self.audit(p)
   if a['sources'] and not any(x['page']==pid and x['document']==doc for x in self.nativeReceipts):
    self.named_source_http(p,a,'final-current-document')
   # Actual ordinary event-loop task (MessageChannel); not a timer/grace delay
   # or networkidle. Read the current resource timing record without requesting
   # any extra resource or triggering a render.
   task=p.evaluate("""()=>new Promise(resolve=>{const c=new MessageChannel();c.port1.onmessage=()=>{c.port1.close();c.port2.close();resolve({readyState:document.readyState,url:location.href,at:performance.now(),resourceEntries:performance.getEntriesByType('resource').map(e=>({name:e.name,initiatorType:e.initiatorType,responseEnd:e.responseEnd}))})};c.port2.postMessage(null)})""")
   end=snapshot();assert not end['failed']and task['readyState']=='complete'
   row={'before':before,'after':end,'task':task,'bodyIDs':[r['id']for r in requested if self.response_objects[r['id']][1].get('bodySHA256')]}
   receipt['rounds'].append(row);self.save('native-only-flush.json',self.nativeOnlyReceipts)
   complete=before==end and not end['pending']and len(set(end['requested']))==len(end['requested']) and sorted(end['requested'])==sorted(end['responseIDs'])==sorted(end['finishedIDs'])==sorted(row['bodyIDs'])
   signature=(end,task['resourceEntries'],row['bodyIDs'])
   if complete and previous==signature:
    receipt['final']={'snapshot':end,'task':task,'bodyIDs':row['bodyIDs'],'stableCompleteRounds':2,'sourceReceipts':[x['label']for x in self.nativeReceipts if (x['page'],x['document'])==(pid,doc)],'blobReceipts':sum((x['page'],x['document'])==(pid,doc)for x in self.blobReceipts)}
    assert receipt['final']['sourceReceipts'] and receipt['final']['blobReceipts']==1
    self.save('native-only-flush.json',self.nativeOnlyReceipts);self.group('actual-native-only-flush-'+reason,receipt=receipt);return
   previous=signature if complete else None
   assert time.monotonic()<deadline,('native current document never stabilized',receipt)
 def blob_document(self,p):
  pid=self.pid(p);doc=self.documents[pid];q=p.evaluate('async()=>window.__mmQA.evidence()');blobs=q['blobs'];self.blobDocuments[(pid,doc)]=blobs
  assert len({x['url']for x in blobs})==len(blobs)
  mod=[x for x in blobs if x['type']in ['text/javascript','application/javascript']]
  assert all(x['origin']==self.base and x['url'].startswith('blob:'+self.base+'/') and x.get('sha256') and x['bytes']==x['size'] for x in blobs)
  assert len(mod)<=1 and all(x['type']=='text/javascript' and x['sha256']==OPTICS_SHA and x['bytes']==14631 and x['revokedAt'] is not None and x['revokedAt']>=x['at'] for x in mod)
  req=[x for x in self.requests if x['page']==pid and x['document']==doc and x['url'].startswith('blob:')];rows=[]
  for r in req:
   b=[x for x in blobs if x['url']==r['url']];assert len(b)==1 and r['redirectedFrom'] is None
   b=b[0];assert r['id'] in self.finished and r['id'] in self.response_objects,('unobserved native Blob completion',r)
   row=self.body_receipt(r);assert row['status']==200 and row['nativeFinished']==self.finished[r['id']]and row['bodyBytes']==b['bytes']and row['bodySHA256']==b['sha256'] and 'bodyError'not in row
   if b['type']=='text/javascript':assert r['type']=='script'
   else:assert b['type'].startswith('image/') or b['type'] in ['application/octet-stream','application/json'];assert r['type']!='script'
   rows.append({'request':dict(r),'response':dict(row),'creation':b,'kind':'solver-module' if b['type']=='text/javascript'else ('source-image' if b['type'].startswith('image/')else 'download')})
  for b in mod:assert len([x for x in rows if x['creation']['url']==b['url']and x['kind']=='solver-module'])==1
  downloads=[x for x in self.downloads if (x['page'],x['document'])==(pid,doc)]
  for x in downloads:
   b=[b for b in blobs if b['url']==x['url']];assert len(b)==1 and b[0]['type'] in ['application/octet-stream','application/json'] and b[0]['sha256']==x['sha256']and b[0]['bytes']==x['bytes']and b[0]['revokedAt'] is not None
  receipt={'page':pid,'document':doc,'created':blobs,'requests':rows,'downloads':downloads}
  self.blobReceipts=[x for x in self.blobReceipts if (x['page'],x['document'])!=(pid,doc)]+[receipt];self.save('native-blob-receipts.json',self.blobReceipts)
 def close(self,p,native_only=None):
  self.flush(p,native_only=native_only);p.context.close()
 def add_peer(self,p):
  p.evaluate('()=>window.__mmQA.addPeer()');p.wait_for_function("()=>document.querySelector('#qa-mm-peer')?.contentDocument!==null")
 def lease(self,p):
  self.add_peer(p);return p.evaluate('()=>window.__mmQA.leaseProbe()')
 def neutral(self,a):
  d=a['dom'];assert d and d['phase']=='unknown' and d['authority']=='false' and d['graphics']=='false' and not d['dialog']
  assert all(d[c]['hidden'] and d[c]['display']=='none' and d[c]['aria']=='true' and d[c]['ready'] is None for c in ['canvas','field','ten','twenty'])
  assert all(x['disabled'] for x in d['controls']) and all(v=='—' for v in d['values'].values()) and not any(x['isCanvas'] for x in d['owner'])
 def shot(self,p,name,selector=None,full=False):
  f=self.out/'images'/(name+'.png');f.parent.mkdir(parents=True,exist_ok=True)
  if selector:p.locator(selector).screenshot(path=str(f),animations='disabled',timeout=90000)
  else:p.screenshot(path=str(f),full_page=full,animations='disabled',timeout=90000)
  z={'path':str(f.relative_to(self.out)),'sha256':SHA(f.read_bytes()),'size':list(Image.open(f).size)};self.images.append(z);self.save('images.json',self.images);return z
 def pixels(self,shot):
  im=Image.open(self.out/shot['path']).convert('RGB');w,h=im.size;return [list(im.getpixel((int(x*w),int(y*h)))) for x in [.2,.35,.5,.65,.8] for y in [.2,.35,.5,.65,.8]]
 def neutral_pixels(self,p,name,prior):
  self.neutral(self.audit(p));shot=self.shot(p,name,'#mm-custody .mm-camera');r={'image':shot,'samplePixels':self.pixels(shot),'priorPixels':self.pixels(prior)}
  self.save(name+'-pixels.json',r);assert len(set(map(tuple,r['samplePixels'])))==1 and len(set(map(tuple,r['priorPixels'])))>1 and shot['sha256']!=prior['sha256'];return r
 def theme(self,p):
  old=p.evaluate('document.documentElement.dataset.theme');p.locator('[data-theme-toggle]').first.click();p.wait_for_function('(v)=>document.documentElement.dataset.theme!==v',arg=old);return p.evaluate('document.documentElement.dataset.theme')
 def backdrop(self,p,shot):
  im=Image.open(self.out/shot['path']).convert('RGB');w,h=im.size
  return {'css':p.evaluate("getComputedStyle(document.documentElement).getPropertyValue('--viewer-bg').trim()"),'pixels':[list(im.getpixel((int(x*w),int(y*h))))for x in [.03,.10,.90,.97]for y in [.03,.06]]}
 def palette_compare(self,l,d):
  assert l['css']!=d['css'];delta=[sum(a)-sum(b)for a,b in zip(l['pixels'],d['pixels'])];assert max(delta)>=60,(l,d);return delta
 def click(self,p,sel):
  el=p.locator(sel);expect(el).to_be_enabled(timeout=90000);el.click()
 def trusted_action(self,p,action,value=None):
  old=self.raw(p);n=0 if old is None else len(json.loads(old)['events'])
  start=self.audit(p)['events'];self.click(p,ACT(action,value))
  p.wait_for_function("([n,a,v])=>{const r=window.__mmQA.raw();return r!==null&&JSON.parse(r).events[n]?.action===a&&JSON.parse(r).events[n]?.value===v}",arg=[n,action,value],timeout=90000)
  if action in ('seat','return'):p.wait_for_function("a=>document.getElementById('mm-location').textContent===(a==='seat'?'Seated on source holder':'Parked on inert tray')",arg=action,timeout=90000)
  a=self.audit(p);assert len(json.loads(a['raw'])['events'])==n+1 and any(x['trusted'] and x['type']=='click' and x['action']==action and (value is None or x['value']==str(value)) for x in a['events'][len(start):])
  self.record(action+'-'+str(n+1),a['raw']);return a
 def download(self,p,sel,name):
  n=p.evaluate('window.__mmQA.blobs.length')
  with p.expect_download(timeout=90000) as d:self.click(p,sel)
  f=self.out/'downloads'/name;f.parent.mkdir(parents=True,exist_ok=True);d.value.save_as(str(f));b=f.read_bytes()
  p.wait_for_function("n=>window.__mmQA.blobs.slice(n).some(x=>x.revokedAt!==null&&x.sha256)",arg=n,timeout=10000)
  receipt={'file':str(f.relative_to(self.out)),'suggested':d.value.suggested_filename,'url':d.value.url,'bytes':len(b),'sha256':SHA(b),'page':self.pid(p),'document':self.documents[self.pid(p)]};self.downloads.append(receipt);self.save('native-download-receipts.json',self.downloads);return receipt,b
 def actual_raster(self,p,id):
  return p.evaluate("""async id=>{const c=document.getElementById(id),b=c.getContext('2d').getImageData(0,0,c.width,c.height).data,h=await crypto.subtle.digest('SHA-256',b);return {id,bytes:b.length,width:c.width,height:c.height,sha256:[...new Uint8Array(h)].map(v=>v.toString(16).padStart(2,'0')).join(''),display:getComputedStyle(c).display}}""",id)
 def normal(self):
  p=self.open(seed=None);a=self.ready(p);assert a['raw'] is None and not a['writes'];self.add_peer(p);assert not self.lease(p)['acquired']
  self.click(p,'#ts-acquire');expect(p.locator('#ts-pitch')).to_contain_text('10');assert self.raw(p) is None
  self.group('original-optics-micrometer-and-unchanged-new-journal',status=p.locator('#ts-pitch').inner_text(),audit=self.audit(p))
  self.trusted_action(p,'seat');self.trusted_action(p,'capture');self.trusted_action(p,'index');a=self.trusted_action(p,'capture')
  assert a['raw']==self.seed('matched') and a['dom']['values']['pitch10'].startswith('10.001878 µm') and a['dom']['values']['pitch20'].startswith('10.000000 µm')
  actual=[self.actual_raster(p,'mm-ten'),self.actual_raster(p,'mm-twenty')];expected=self.seeds['records']['matched']['frames']
  self.save('actual-raster-before-assert.json',{'actual':actual,'expected':expected,'audit':a})
  assert all(x['sha256']==y['pixelSHA256'] and x['width']==384 and x['height']==256 and x['bytes']==393216 for x,y in zip(actual,expected))
  report,bytes_=self.download(p,'#mm-report','nominal-report.json');r=json.loads(bytes_);assert r['schema']=='bts.ts2.virtual-micrometer-report.v1' and r['sourceGLB']==MODEL_SHA and r['sourceOptics']==OPTICS_SHA and r['sameInputs'] and r['authoredPitchUm']==10
  assert [x['pixelSHA256'] for x in r['measurements']]==[x['sha256']for x in actual] and [x['metadata']for x in r['measurements']]==[x['metadata']for x in expected]
  export,b=self.download(p,'#mm-download','matched.utf16le');assert b==base64.b64decode(self.seeds['records']['matched']['utf16LE'])
  self.group('actual-matched-10-20-raster-report',audit=a,raster=actual,report=report,export=export,image10=self.shot(p,'normal10','#mm-ten'),image20=self.shot(p,'normal20','#mm-twenty'))
  a=self.trusted_action(p,'return');raw=a['raw'];self.flush(p);self.navigate(p,ROUTE,reload=True);b=self.ready(p);assert b['raw']==raw and not b['writes'] and b['dom']['phase']=='tray'
  assert [self.actual_raster(p,'mm-ten')['sha256'],self.actual_raster(p,'mm-twenty')['sha256']]==[x['sha256']for x in actual]
  self.record('normal-reload',raw);self.group('same-journal-reload-and-captured-fields',before=a,after=b,source=self.source_evidence(p,'normal-reload'));self.close(p)
 def early(self):
  for name,ops,expected in [('remove',[{'raw':None}],None),('clear-A',[{'clear':True},{'raw':self.seed('A')}],self.seed('A')),('B-A',[{'raw':self.seed('B')},{'raw':self.seed('A')}],self.seed('A'))]:
   p=self.open(boot=True)
   p.wait_for_function("()=>window.__mmQA.sources.some(x=>x.path.endsWith('/microscope.glb')&&x.nativeResolved&&x.nativeSHA256&&x.waiting&&!x.delivered)",timeout=90000)
   p.evaluate("async()=>{await document.fonts.ready;return true}")
   a=self.audit(p);m=next(x for x in a['sources']if x['path']==MODEL)
   assert m['nativeResolved'] and m['nativeSHA256']==MODEL_SHA and m['nativeBytes']==1712920 and m['bodyCalls']==1 and m['sameOriginalResponse'] and not m['appDigestCalls'] and not m['delivered'] and not a['leases'] and a['contexts']==0 and a['reads']==0 and not a['writes']
   fonts=p.evaluate("""()=>({status:document.fonts.status,faces:[...document.fonts].map(x=>({family:x.family,status:x.status})),heading:getComputedStyle(document.querySelector('#mm-custody h2')).fontFamily,body:getComputedStyle(document.body).fontFamily,bts:document.documentElement.dataset.btsTechnical??null})""")
   assert fonts['status']=='loaded'
   native=self.named_source_http(p,a,'early-held-'+name,held=True);still=native['beforePeer']
   self.add_peer(p);p.evaluate('()=>window.__mmQA.installTail()')
   p.evaluate("""({key,b})=>{window.__mmQA.peerOps([{key:'qa-unrelated',raw:'other'},{area:'session',raw:b}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}""",{'key':KEY,'b':self.seed('B')})
   p.wait_for_function("()=>window.__mmQA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__mmQA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
   inert=self.audit(p);assert inert['dom']['phase']=='loading' and inert['reads']==0 and not inert['writes'] and inert['contexts']==0
   peer=p.evaluate('ops=>window.__mmQA.safe(window.__mmQA.peerOps(ops))',ops);assert peer['distinct'] and peer['rows'][-1]['rawAfter']==expected
   p.wait_for_function("()=>window.__mmQA.dom().phase==='unknown'&&window.__mmQA.storageTail.some(x=>x.isTrusted&&x.area==='local'&&(x.key===null||x.key==='bts.equipment.07-03.micrometer.v1'))")
   pending=self.audit(p);self.neutral(pending);assert pending['raw']==expected and pending['reads']==0 and not pending['writes'] and pending['contexts']==0 and not pending['leases']
   m=next(x for x in pending['sources']if x['path']==MODEL);assert m['waiting'] and not m['delivered'] and not m['appDigestCalls']
   lease=self.lease(p);assert lease['acquired'] and lease['distinct']
   # The original Response.arrayBuffer already completed. Release that exact native buffer only now.
   p.evaluate('()=>window.__mmQA.bootRelease()')
   p.wait_for_function("()=>window.__mmQA.sources.length===2&&window.__mmQA.sources.every(x=>x.delivered&&x.appDigestHex)",timeout=90000)
   p.evaluate("()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))")
   final=self.audit(p);self.neutral(final);assert final['raw']==expected and final['reads']==0 and not final['writes'] and final['contexts']==0 and not final['leases'] and final['draws']==0
   m=next(x for x in final['sources']if x['path']==MODEL);assert m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']<=m['appDigestCalls'][0]['at'] and m['sameNativeBuffer'] and m['appDigestHex']==MODEL_SHA
   # No original app candidate solver Blob or parser continuation after early terminal. Legacy original exercise is separate.
   assert not any(x.get('sha256')==OPTICS_SHA and x['type']=='text/javascript' for x in final['blobs'])
   self.record('early-'+name,expected);self.group('early-native-body-gate-'+name,fonts=fonts,fontScope='native CSS/font readiness while exact source buffer held (not a source font await)',native=native,before=a,inert=inert,pending=pending,peer=peer,lease=lease,after=final,image=self.shot(p,'early-'+name,'#mm-custody .mm-camera'));self.close(p)
  # Genuine native lock held by a distinct peer while source body is held;
  # benign no-event first read may admit a blank read-only view, not a writer.
  p=self.open(seed=None,boot=True);p.wait_for_function("()=>window.__mmQA.sources.some(x=>x.path.endsWith('/microscope.glb')&&x.nativeHashAt&&x.waiting&&!x.delivered)")
  p.evaluate('async()=>{await document.fonts.ready;return true}')
  fonts=p.evaluate("()=>({status:document.fonts.status,faces:[...document.fonts].map(x=>({family:x.family,status:x.status})),heading:getComputedStyle(document.querySelector('#mm-custody h2')).fontFamily,body:getComputedStyle(document.body).fontFamily})")
  assert fonts['status']=='loaded'
  native=self.named_source_http(p,self.audit(p),'early-held-benign',held=True)
  self.add_peer(p);peer=p.evaluate('()=>window.__mmQA.holdPeerLease()');assert peer['distinct'] and peer['acquired']
  before=self.audit(p);assert before['raw'] is None and before['reads']==0 and not before['writes'] and not before['leases']and before['contexts']==0
  p.evaluate('()=>window.__mmQA.bootRelease()');self.ready(p,False);p.wait_for_function("()=>window.__mmQA.leases.some(x=>x.kind==='native-offer'&&x.name===null)");a=self.audit(p);assert a['raw'] is None and a['dom']['phase']=='tray'and not a['writes'] and any(x['kind']=='native-offer'and x['name'] is None for x in a['leases'])
  p.evaluate('()=>window.__mmQA.peerLeaseRelease()');self.record('early-blank-readonly',None);self.group('early-benign-blank-native-peer-readonly',peer=peer,before=before,audit=a,native=native,fonts=fonts,fontScope='native CSS/font readiness while exact source buffer held (not a source font await)');self.close(p)
  p=self.open(deny=True);p.wait_for_function("()=>window.__mmQA.dom()?.phase==='unknown'",timeout=120000);a=self.audit(p);self.neutral(a)
  assert a['raw']==self.seed('A') and a['reads']==1 and len(a['readTrace'])==1 and not a['writes']and not a['leases']and self.lease(p)['acquired'];self.record('initial-denied-A',a['raw']);self.group('initial-exact-station-read-denial',audit=a);self.close(p)
 def healthy_shared(self,p):
  n=p.evaluate('window.__mmQA.callbacks.length');self.theme(p)
  p.wait_for_function("n=>window.__mmQA.callbacks.slice(n).some(x=>x.after.draws>x.before.draws)",arg=n,timeout=90000)
  rows=p.evaluate('n=>window.__mmQA.safe(window.__mmQA.callbacks.slice(n))',n);a=next(x for x in rows if x['after']['draws']>x['before']['draws'])
  assert a['error'] is None and a['after']['raw']==a['before']['raw'] and a['after']['writes']==a['before']['writes']
  self.group('healthy-original-shared-'+str(len(self.groups)),callback=a);return a['ordinal']
 def arm_shared(self,p,ordinal,peer=None,loss=False):
  n=p.evaluate('window.__mmQA.callbacks.length');p.evaluate("([ordinal,peer,loss])=>{const q=window.__mmQA;q.arm={ordinal,themeNumber:q.themeNumber+1,peer,loss}}",[ordinal,peer,loss]);self.theme(p)
  p.wait_for_function("n=>window.__mmQA.callbacks.slice(n).some(x=>x.adversary!==null)",arg=n,timeout=90000)
  a=p.evaluate("n=>window.__mmQA.safe(window.__mmQA.callbacks.slice(n).find(x=>x.adversary!==null))",n);self.save('armed-'+str(len(self.groups))+'.json',a);return a
 def shared_refusal(self,x,loss=False):
  b,a=x['before'],x['after'];assert b['dom']['authority']=='true' and not b['dom']['canvas']['hidden'] and b['dom']['canvas']['display']!='none'
  assert x['error'] is None and a['draws']==b['draws'] and a['writes']==b['writes'] and a['raw']==b['raw'] and a['storageCount']==b['storageCount']
  assert a['dom']['authority']=='false' and a['dom']['canvas']['hidden'] and a['dom']['canvas']['display']=='none';assert (a['reads']==b['reads'] if loss else a['reads']>b['reads'])
  if loss:assert x['adversary']['actualLost'] and a['nativeLoss']==b['nativeLoss']==0
 def shared(self):
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);p.locator('#mm-model').scroll_into_view_if_needed();prior=self.shot(p,'shared-prior','#mm-custody .mm-camera')
  B=self.seed('B');a=self.arm_shared(p,ordinal,[{'raw':B}]);self.shared_refusal(a);assert a['adversary']['peer']['rows'][0]['rawAfter']==B
  after=self.audit(p);self.neutral(after);assert after['raw']==B and self.lease(p)['acquired'];self.record('shared-B',after['raw'])
  self.group('actual-original-shared-stale-before-getter',callback=a,after=after,pixels=self.neutral_pixels(p,'shared-neutral',prior));self.close(p)
 def authority(self):
  A,B=self.seed('A'),self.seed('B')
  for name,ops in [('B-A',[{'raw':B},{'raw':A}]),('clear-A',[{'clear':True},{'raw':A}])]:
   p=self.open();self.ready(p);self.add_peer(p)
   if name=='clear-A':
    n=len(self.audit(p)['timers']);old=self.audit(p);assert old['dom']['theme']=='light'
    assert self.theme(p)=='dark';p.wait_for_function("n=>window.__mmQA.timers.slice(n).some(x=>x.deliveries===1&&x.after)",arg=n,timeout=90000)
    new=self.audit(p);rows=new['timers'][n:];assert new['raw']==old['raw'] and not new['writes'] and new['dom']['authority']=='true' and rows and all(x['error'] is None for x in rows)
    self.group('healthy-deferred-theme-native-task',before=old,after=new,timers=rows)
   p.locator('#mm-model').scroll_into_view_if_needed();prior=self.shot(p,name+'-prior','#mm-custody .mm-camera');p.evaluate('()=>window.__mmQA.installTail()')
   denial=p.evaluate('()=>window.__mmQA.denyFresh()');assert denial['name']=='SecurityError'
   peer=p.evaluate('ops=>window.__mmQA.safe(window.__mmQA.peerOps(ops))',ops)
   p.wait_for_function("()=>window.__mmQA.dom().phase==='unknown'&&window.__mmQA.storageTail.some(x=>x.phase==='noncapture-after-theme'&&x.isTrusted)")
   after=self.audit(p);pre=next(e for e in after['storageEvents']if e['isTrusted']and e['area']=='local'and(e['key'] is None if name=='clear-A' else e['newValue']==B))
   same=[pre]+[x for x in after['storageTail']if x['sequence']==pre['sequence']]
   lease=self.lease(p);pixels=self.neutral_pixels(p,name+'-neutral',prior);final=self.audit(p)
   data={'peer':peer,'denial':denial,'orderedEvent':same,'after':after,'final':final,'lease':lease,'pixels':pixels};self.save('authority-'+name+'-preassert.json',data)
   assert peer['distinct'] and peer['rows'][-1]['rawAfter']==A and [x['phase']for x in same]==['capture-before-source','capture-after-source','noncapture-after-theme']
   assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['eventPhase']==2 and x['area']=='local' and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in same)
   for x in same[1:]:self.neutral({'dom':x['dom']})
   assert final['raw']==A and not final['writes'] and final['reads']==pre['reads'] and final['draws']==pre['draws'] and lease['acquired'] and lease['distinct']
   assert len(final['readTrace'])==pre['reads'] and not final['timerOverflow']
   if name=='clear-A':
    pending=[x for x in final['timers']if x['scheduled']['sequence']==pre['sequence']]
    # Actual listener scheduling order is observed, not assumed. If an
    # observer queued before capture, that exact native task must be canceled.
    assert all(x['cancel'] and x['cancel']['sourceMatch'] and x['deliveries']==0 and x['scheduled']['at']<=x['cancel']['at']<=same[1]['at']for x in pending)
    n=len(final['timers']);assert self.theme(p)=='dark';p.evaluate("()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))");retiredPixels=self.neutral_pixels(p,'retired-theme-neutral',prior);r=self.audit(p);self.neutral(r)
    assert len(r['timers'])==n
    assert r['reads']==final['reads'] and r['draws']==final['draws'] and r['writes']==final['writes'] and r['raw']==A
    self.group('retired-native-theme-no-rearm',pending=pending,before=final,after=r,pixels=retiredPixels)
   self.record('authority-'+name,A);self.group('captured-'+name,**data);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate("({key,b})=>{window.__mmQA.peerOps([{area:'session',raw:b},{key:'qa-unrelated',raw:'other'}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}",{'key':KEY,'b':B})
  p.wait_for_function("()=>window.__mmQA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__mmQA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes']==a['writes'] and not self.lease(p)['acquired'];self.group('foreign-session-synthetic-inert',audit=b);self.close(p,native_only='last-inert-close')
 def file(self,p,data,name,wait_app=True):
  f=self.out/'native-inputs'/name;f.parent.mkdir(parents=True,exist_ok=True)
  with f.open('xb') as stream:stream.write(data)
  assert f.read_bytes()==data;start=self.audit(p)
  with p.expect_file_chooser(timeout=30000) as fc:self.click(p,'#mm-file')
  fc.value.set_files(str(f.resolve()))
  p.wait_for_function("n=>['input','change'].every(t=>window.__mmQA.fileEvents.some(x=>x.name===n&&x.type===t&&x.sha256))&&window.__mmQA.files.some(x=>x.name===n&&x.sha256)",arg=name,timeout=90000)
  a=self.audit(p);native=[x for x in a['fileEvents']if x['name']==name];app=[x for x in a['files'][len(start['files']):]if x['name']==name]
  receipt={'input':str(f.relative_to(self.out)),'bytes':len(data),'sha256':SHA(data),'native':native,'app':app,'clicks':[x for x in a['events'][len(start['events']):]if x['id']=='mm-file'and x['type']=='click']}
  self.save('file-'+name+'.json',receipt)
  assert len(native)==2 and [x['type']for x in native]==['input','change']and all(x['trusted']and x['sha256']==SHA(data)and x['bytes']==len(data)for x in native) and len(app)==1 and app[0]['sha256']==SHA(data)
  assert native[0]['fileIdentity']==native[1]['fileIdentity']==app[0]['fileIdentity']
  assert len(receipt['clicks'])==1 and receipt['clicks'][0]['trusted'] and receipt['clicks'][0]['at']<=native[0]['at']<=native[1]['at']<=app[0]['at']
  return receipt
 def consent(self):
  A,B,C=map(self.seed,['A','B','C']);data=base64.b64decode(self.seeds['records']['B']['utf16LE'])
  p=self.open();a=self.ready(p);p.locator('#mm-file').set_input_files({'name':'synthetic.utf16le','mimeType':'application/octet-stream','buffer':data})
  p.wait_for_function("()=>window.__mmQA.fileEvents.filter(x=>x.name==='synthetic.utf16le').length===2")
  b=self.audit(p);assert not any(x['trusted']for x in b['fileEvents']if x['name']=='synthetic.utf16le') and len(b['files'])==len(a['files']) and not b['dom']['dialog'] and b['raw']==A and b['writes']==a['writes'];self.group('untrusted-buffer-inert',audit=b)
  for i,z in enumerate([b'\xff\xfe'+data,data+b'\x00']):
   r=self.file(p,z,'bad-'+str(i)+'.utf16le');p.wait_for_function("()=>document.getElementById('mm-status').textContent.includes('Import refused')")
   b=self.audit(p);assert b['raw']==A and not b['writes'] and not b['dom']['dialog'];self.group('invalid-before-consent-'+str(i),file=r,audit=b)
  r=self.file(p,data,'valid-B.utf16le');expect(p.locator('#mm-consent')).to_be_visible();self.click(p,'#mm-affirm')
  p.wait_for_function('r=>window.__mmQA.raw()===r',arg=B);b=self.audit(p);assert len(b['writes'])==1 and any(x['trusted']and x['id']=='mm-affirm'for x in b['events']);self.record('imported-B',B);self.group('actual-trusted-file-affirm',file=r,audit=b);self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);prior=self.shot(p,'consent-before','#mm-custody .mm-camera');r=self.file(p,data,'stale-open.utf16le');expect(p.locator('#mm-consent')).to_be_visible()
  peer=p.evaluate('v=>window.__mmQA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__mmQA.dom().phase==='unknown'&&!document.getElementById('mm-consent').open");b=self.audit(p);self.neutral(b);assert peer['rows'][-1]['rawAfter']==C and b['raw']==C and not b['writes']and self.lease(p)['acquired'];self.record('consent-peer-C',C);self.group('actual-stale-open-consent-withdraw',file=r,peer=peer,audit=b,pixels=self.neutral_pixels(p,'consent-stale-neutral',prior));self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);p.evaluate('()=>window.__mmQA.deferFile=true');r=self.file(p,data,'deferred-B.utf16le');p.wait_for_function('()=>window.__mmQA.fileGate!==null')
  peer=p.evaluate('v=>window.__mmQA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__mmQA.dom().phase==='unknown'");p.evaluate('()=>window.__mmQA.fileGate()');p.evaluate('()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))')
  b=self.audit(p);self.neutral(b);assert b['raw']==C and not b['writes'] and not b['dom']['dialog']and self.lease(p)['acquired'];self.record('deferred-C',C);self.group('actual-deferred-file-stale',file=r,peer=peer,audit=b);self.close(p)
  p=self.open(seed=None,units=UNITS);p.wait_for_function("()=>window.__mmQA.dom()?.phase==='corrupt'&&document.getElementById('mm-download').disabled===false",timeout=120000)
  self.source_evidence(p,'readable-corrupt-source');before=self.audit(p);assert before['raw'] is None and before['rawMalformed']==MARKER and before['units']==UNITS and not before['writes']
  export,z=self.download(p,'#mm-download','forensic.utf16le');assert z==b''.join(x.to_bytes(2,'little')for x in UNITS);after=self.audit(p);assert after['rawMalformed']==MARKER and after['units']==UNITS and not after['writes']
  expect(p.locator('#mm-repair')).to_be_enabled();pre=self.audit(p);assert pre['rawMalformed']==MARKER and pre['units']==UNITS and not pre['writes']
  for k,a in [('corrupt-original',before),('corrupt-after-download',after),('corrupt-before-repair',pre)]:self.record(k,a['rawMalformed'],'corrupt')
  self.save('forensic-pre-repair.json',{'before':before,'afterDownload':after,'preRepair':pre,'exactDownload':export})
  self.click(p,'#mm-repair');expect(p.locator('#mm-consent')).to_be_visible();self.click(p,'#mm-affirm');p.wait_for_function('r=>window.__mmQA.raw()===r',arg=self.seed('blank'))
  b=self.ready(p);assert len(b['writes'])==1 and b['raw']==self.seed('blank');self.record('explicit-repair',b['raw']);self.group('exact-UTF16-forensic-repair',export=export,audit=b);self.close(p)
  p=self.open(seed='cap127');a=self.ready(p);assert a['raw']==self.seed('cap127');expect(p.locator(ACT('capture'))).to_be_disabled();b=self.trusted_action(p,'return');assert b['raw']==self.seed('cap128')and len(b['writes'])==1;expect(p.locator(ACT('seat'))).to_be_disabled();self.group('actual-cap127-128-return-reserve',audit=b);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);quota=p.evaluate('()=>window.__mmQA.fullQuota()');assert quota['next']=='QuotaExceededError';self.click(p,ACT('index'));p.wait_for_function("()=>document.getElementById('mm-status').textContent.includes('Storage write refused')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes'][-1]['error']=='QuotaExceededError';self.record('quota-prior-A',b['raw']);self.group('actual-origin-quota-no-commit',quota=quota,audit=b);self.close(p)
 def gl(self):
  p=self.open();a=self.ready(p);p.evaluate("""()=>{const c=document.getElementById('mm-model');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}""");self.healthy_shared(p);b=self.audit(p);assert b['raw']==a['raw'] and b['writes']==a['writes'] and b['dom']['authority']=='true'and b['dom']['contextLost'] is False;self.group('synthetic-loss-inert-native-healthy',audit=b);self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);quota=p.evaluate('()=>window.__mmQA.fullQuota()');assert quota['next']=='QuotaExceededError';p.locator('#mm-model').scroll_into_view_if_needed();prior=self.shot(p,'GL-before','#mm-custody .mm-camera');x=self.arm_shared(p,ordinal,loss=True);self.shared_refusal(x,True)
  p.wait_for_function("()=>window.__mmQA.events.some(e=>e.type==='webglcontextlost'&&e.id==='mm-model'&&e.trusted)",timeout=90000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes'] and self.lease(p)['acquired'];self.record('native-loss-A',a['raw']);self.group('true-pre-event-and-native-loss-no-write',quota=quota,callback=x,audit=a,pixels=self.neutral_pixels(p,'GL-neutral',prior))
  p.evaluate('()=>window.__mmQA.lossExtension.restoreContext()');p.wait_for_function("()=>window.__mmQA.events.some(e=>e.type==='webglcontextrestored'&&e.id==='mm-model'&&e.trusted)",timeout=90000)
  b=self.audit(p);self.neutral(b);assert b['raw']==a['raw'] and not b['writes'] and b['dom']['contextLost']is False and self.lease(p)['acquired'];self.group('true-native-restored-withdrawn',audit=b);self.close(p)
 def visual(self):visual_case(self)
 def narrow(self):
  p=self.open(seed=None,size=(390,844));a=self.ready(p)
  for mode in ['light','dark']:
   if p.evaluate('document.documentElement.dataset.theme')!=mode:
    draws=self.audit(p)['draws'];self.theme(p);p.wait_for_function('n=>window.__mmQA.draws>n',arg=draws)
   p.locator('#mm-model').scroll_into_view_if_needed();b=self.audit(p);d=b['dom']['scroll'];img=self.shot(p,'narrow-'+mode,'#mm-custody',full=False)
   after=self.audit(p);self.save('narrow-'+mode+'-preassert.json',{'audit':b,'afterScreenshot':after,'image':img})
   for moment,m in [('before',d),('after',after['dom']['scroll'])]:
    if not (m['root']==m['client'] and m['body']<=m['client'] and m['x']==m['documentX']==0):self.visual_failures.append({'theme':mode,'reason':'narrow native horizontal overflow','moment':moment,'scroll':m})
   self.group('narrow-'+mode,audit=b,image=img)
  self.trusted_action(p,'seat');self.trusted_action(p,'capture');self.trusted_action(p,'index');a=self.trusted_action(p,'capture');assert a['raw']==self.seed('matched')
  self.group('narrow-real-operation',audit=a,image=self.shot(p,'narrow-matched','#mm-custody'))
  self.close(p)
 def integrity(self):
  p=self.open();a=self.ready(p);r=self.source_evidence(p,'exact-direct-native-source');assert a['raw']==self.seed('A');self.record('integrity-valid',a['raw']);self.group('one-exact-direct-source-and-solver-Blob',evidence=r,audit=a);self.close(p)
  p=self.open(tamper=True);p.wait_for_function("()=>window.__mmQA.dom()?.phase==='unknown'&&document.getElementById('mm-status').textContent.includes('hash mismatch')",timeout=120000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes']and a['contexts']==0 and not a['leases']and self.lease(p)['acquired']
  p.wait_for_function("()=>window.__mmQA.sources.every(x=>x.appDigestHex)",timeout=60000);r=self.source_evidence(p,'same-length-poison-direct',valid=False);assert not any(x.get('sha256')==OPTICS_SHA and x['type']=='text/javascript' for x in r['blobs'])
  self.record('integrity-negative-A',a['raw']);self.group('same-length-poison-fail-closed',audit=a,evidence=r);self.close(p)
 def lifecycle(self):
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate('()=>window.__mmQA.installTail()');self.flush(p,native_only='first-before-departure');self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-mm-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-mm-pagehide-tail')||'[]')})")
  assert receipt['before'] and receipt['after'];before,after=receipt['before'][-1],receipt['after'][-1]
  assert before['trusted'] and after['trusted']and before['currentWindow']and after['currentWindow']and before['target']in ['Window','Document']and after['target']==before['target'] and before['raw']==after['raw']==a['raw']and not after['writes'];self.neutral(after)
  self.flush(p);self.navigate(p,ROUTE);b=self.ready(p);assert b['raw']==a['raw'] and not b['writes'];self.record('pagehide-reentry',b['raw']);self.group('native-pagehide-and-exact-reentry',events=receipt,audit=b);self.close(p)
  p=self.open(delay=True);p.wait_for_function("()=>window.__mmQA.leases.some(x=>x.kind==='native-offer'&&x.name!==null)&&window.__mmQA.leaseRelease!==null",timeout=120000)
  a=self.ready(p,False);p.evaluate('()=>window.__mmQA.installTail()');self.flush(p);assert not any(x['kind']=='delivery'for x in a['leases']);self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-mm-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-mm-pagehide-tail')||'[]'),lease:JSON.parse(sessionStorage.getItem('qa-mm-leases')||'[]')})")
  assert receipt['after'] and receipt['after'][-1]['trusted']and not any(x['kind']=='delivery'for x in receipt['lease']);self.neutral(receipt['after'][-1])
  self.flush(p);successor=self.lease(p);assert successor['distinct']and successor['acquired'];self.record('pending-offer-raw',a['raw']);self.group('native-pending-offer-pagehide-no-observed-delivery',before=a,events=receipt,successor=successor);self.close(p)
 def finish(self,ok,error):
  for p,pid in self.pages:
   if not p.is_closed():
    try:self.save(pid+'-partial.json',self.audit(p));p.screenshot(path=str(self.out/(pid+'-partial.png')),timeout=10000)
    except Exception as e:self.save(pid+'-partial-error.json',str(e))
  self.save('requests.json',self.requests);self.save('responses.json',self.responses);self.save('requestfinished.json',list(self.finished.values()));self.save('requestfailed.json',self.failures);self.save('console.json',self.console);self.save('page-errors.json',self.errors);self.save('named-source-native-receipts.json',self.nativeReceipts);self.save('native-blob-receipts.json',self.blobReceipts);self.save('native-only-flush.json',self.nativeOnlyReceipts);self.save('native-download-receipts.json',self.downloads);self.save('native-cdp-network.json',self.nativeNetwork);self.save('console-classification.json',{'scope':'Retained native console messages by exact level and text; no warning-free claim','byType':dict(collections.Counter(x['type']for x in self.console)),'byCategory':dict(collections.Counter(console_category(x)for x in self.console)),'categories':[console_category(x)for x in self.console],'messages':self.console})
  for k,v in [('groups',self.groups),('raws',self.raws),('images',self.images),('native-provenance',self.provenance),('visual-failures',self.visual_failures),('geometry-pauses',self.pauses)]:self.save(k+'.json',v)
  levels=dict(collections.Counter(x['type'] for x in self.console));self.save('result.json',{'case':self.case,'verified':ok,'error':error,'groups':[g['group']for g in self.groups],'raws':len(self.raws),'images':len(self.images),'requests':len(self.requests),'responses':len(self.responses),'finished':len(self.finished),'consoleLevels':levels,'visualFailures':self.visual_failures,'scope':'actual headful software standard-dist; CDP geometry-only in visual case; no physical calibration'})
 def final_http(self):
  assert not self.errors and not self.failures
  local=[r for r in self.requests if r['url'].startswith(self.base+'/')];responses=[r for r in self.responses if r['url'].startswith(self.base+'/')]
  assert local and len(local)==len(responses) and {x['id']for x in local}=={x['id']for x in responses} and len({x['id']for x in local})==len(local)
  assert all(x['status']==200 and x.get('nativeFinished') and x.get('bodyBytes',0)>0 and 'bodyError'not in x and (x['sameDist']or self.case=='integrity'and x['url']==self.base+MODEL and x['bodyBytes']==1712920)for x in responses)
  assert all(x['url'].startswith(self.base+'/')for x in self.requests if x['url'].startswith(('http://','https://')))
  for x in local:self.check_local(x,self.response_objects[x['id']][1])
  blobIDs={x['request']['id']for b in self.blobReceipts for x in b['requests']};assert blobIDs=={x['id']for x in self.requests if x['url'].startswith('blob:')}
  assert all(c['page'] in self.documents and isinstance(c['text'],str) for c in self.console)
  for x in self.nativeOnlyReceipts:
   final=x['final'];ids={r['id']for r in self.requests if (r['page'],r['document'])==(x['page'],x['document'])};assert final and ids==set(final['snapshot']['requested'])==set(final['snapshot']['responseIDs'])==set(final['snapshot']['finishedIDs'])==set(final['bodyIDs'])
  for path in [ROUTE,self.locator['path'],self.locator['legacyOptics']['path']]:assert any(x['url']==self.base+path and x['sameDist']for x in responses),path
  self.group('actual-native-requestfinished-and-body-outside-handler',localRequests=len(local),localResponses=len(responses))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--case',choices=CASES,required=True);ap.add_argument('--dist',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);ap.add_argument('--chrome',required=True);ap.add_argument('--seeds',type=pathlib.Path,required=True);ap.add_argument('--locator',type=pathlib.Path,required=True);ap.add_argument('--revision',required=True);a=ap.parse_args()
 dist=a.dist.resolve();out=a.out.resolve();out.mkdir(parents=True,exist_ok=True);utf8=exact_utf8_manifest(dist);(out/'exact-utf8-mime-manifest.json').write_text(json.dumps(utf8,indent=2)+'\n');handler=lambda *v,**kw:Handler(*v,directory=str(dist),utf8_manifest=utf8,**kw)
 server=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);threading.Thread(target=server.serve_forever,daemon=True).start();base=f'http://127.0.0.1:{server.server_port}'
 with sync_playwright()as pw:
  flags=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-angle=swiftshader','--enable-unsafe-swiftshader'];browser=pw.chromium.launch(executable_path=a.chrome,headless=False,args=flags)
  q=QA(browser,base,out,json.loads(a.seeds.read_text()),dist,json.loads(a.locator.read_text()),a.case,utf8);ok=False;error=None
  try:
   cdp=browser.new_browser_cdp_session();q.save('browser.json',{'revision':a.revision,'actualVersion':cdp.send('Browser.getVersion'),'gpu':cdp.send('SystemInfo.getInfo'),'flags':flags})
   for path in dict.fromkeys([ROUTE,MODEL,OPTICS,VIEWER,q.locator['path'],q.locator['legacyOptics']['path'],'/technical-publication.json','/viewer-theme-coverage.json','/equipment/07-03/handoff.mjs','/equipment/07-03/png-metadata.mjs','/simulations/crystal-palace/working-models/07-03.glb.gz']):q.http_reference(path)
   getattr(q,a.case)();q.final_http();assert q.raws and not q.visual_failures;ok=True
  except Exception:error=traceback.format_exc();print(error,flush=True)
  finally:q.finish(ok,error);browser.close();server.shutdown()
 if not ok:raise SystemExit(1)
if __name__=='__main__':main()
