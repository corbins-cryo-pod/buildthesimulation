"""Exact isolated standard production-dist source-preserving documentary exterior and passive fixed mathematics. Evidence only."""
import argparse,base64,hashlib,json,math,os,pathlib,threading,traceback,time,collections
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image,ImageFont
from native_network_qa import NativeLedger,content_type as exact_mime,HOST_BODY as EXACT_HOST_BODY,request_path as exact_route,load_body as exact_native_body,held_preaction_proof,FONT_GATE_ID,FONT_GATE_PATH,FONT_GATE_SIZE,FONT_GATE_SHA,CONDITIONAL as FONT_GATE_CONDITIONAL,native_extra_complete
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/09-03/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.09-03.fixed-passive-archive.v1'
SOURCES={"geometry":["/equipment/09-03/keithley-2450.glb",668796,"ed3d7971ca1657ae31a1e9cd03dd6b4c5ef12d938eb6db9c2ed6826dd108beee"],"archive":["/equipment/09-03/example-result.json",3924,"abe719093f67c8766900b8c7e9bbf820a23fedaf50f513a464ce84297ba4e921"],"waveform":["/equipment/09-03/example-waveform.json",643,"e1288d927f9105f73e5ebd82aa825c3f1d8bce1d0d3add5fd5e1c8e748120c4e"],"reference":["/equipment/09-03/reference-cases.json",1625,"4adfcef37c0b758f3beb53387d05d13222df738f9ef7370bc26095eb7c7d1656"],"verification":["/equipment/09-03/verification.json",1708,"ae96c411afff23f27c45596d7b84620d2622b809689f4cdc0d3e1057bd8d4b28"],"interactions":["/equipment/09-03/interactions.json",2188,"4fa78ed4c86216bfcd272b1bb85aa6a6572a7907232d0abffd6a8a8fa6c00044"],"geometryEvidence":["/equipment/09-03/geometry-check.json",926,"5883761919eaef31abee62d42fb4739c60ad0b1f748ad7d43096bc11e379977e"],"session":["/equipment/09-03/solver.mjs",6074,"314c493c2092e5d79fa1ca3f0e2c08954b19ed6aa16fa99d54dca7c26a964f33"]}
STATION_TIMER_CALLBACK='()=>{if(themeTask!==task)return;themeTask=null;if(themeNotificationsRetired||departed||!scene||!grid||!graphicsOK()||ctrl?.view().session.unknown)return;setTheme()}'
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','display.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['overall','front','rear','left','right'];MACROS=['panel','controls'];MAPS=['timeline-map','summary-map'];SOURCE_ROOT='Original Keithley 2450 documentary exterior 09-03'
CHART_NAMES={t+'-'+m for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['timeline','summary']}
CHART_VISUAL_NAMES={'actual native composed '+n+'.png' for n in CHART_NAMES}|{'actual source native chart backing and glyph ink '+n for n in CHART_NAMES}
FIXTURE_SHA='4d7ca8c2ffef335dec1bec293f7617fb954f6bd4ea1b51fe127fb5d1f423779c'
FIXTURE_DATA=json.loads(args.runtime22.read_bytes());assert hashlib.sha256(args.runtime22.read_bytes()).hexdigest()==FIXTURE_SHA and args.runtime22.read_bytes()==args.runtime24.read_bytes()
FIXTURE={v['id']:v['raw'] for v in FIXTURE_DATA}
overrides={};poison={};server_requests=[]
class OriginalFontServerGate:
 # A single actual GET in the actual threaded loopback server. Before
 # any response headers, pin bytes from the same opened original file.
 # No route interception, synthetic Response, fetch, or other held URL.
 def __init__(self):
  self.lock=threading.Lock();self.event=threading.Event();self.active=False;self.armNs=None;self.claimCount=0;self.receipt=None;self.abortNs=None;self.disarmNs=None
 def arm(self):
  with self.lock:
   assert not self.active and self.armNs is None;self.active=True;self.armNs=time.monotonic_ns();return self.armNs
 def claim(self,handler,row):
  with self.lock:
   if not self.active or handler.path!=FONT_GATE_PATH:return None
   self.claimCount+=1
   if self.claimCount!=1:
    row['fontGateDuplicate']={'gateId':FONT_GATE_ID,'observedNs':time.monotonic_ns(),'claimCount':self.claimCount};return None
   q={'gateId':FONT_GATE_ID,'path':handler.path,'method':handler.command,'armNs':self.armNs,'claimNs':time.monotonic_ns(),'requestHeaders':[list(x)for x in handler.headers.raw_items()],'responseHeaders':[],'status':None,'headersSent':False,'writeComplete':False,'bodyBytesWritten':0,'aborted':False,'error':None}
   self.receipt=q;row['fontGateReceipt']=q;return q
 def snapshot(self):
  with self.lock:return json.loads(json.dumps({'active':self.active,'armNs':self.armNs,'claimCount':self.claimCount,'receipt':self.receipt,'abortNs':self.abortNs,'disarmNs':self.disarmNs},allow_nan=False))
 def server_rows_snapshot(self,rows):
  # Only the new threaded gate row is copied under its lock; ordinary
  # server traffic keeps its existing short receipt behavior.
  with self.lock:return [json.loads(json.dumps(q,allow_nan=False)) if 'fontGateReceipt'in q or 'fontGateDuplicate'in q else q for q in list(rows)]
 def release(self):
  with self.lock:
   q=self.receipt;assert self.active and self.claimCount==1 and q is not None and 'heldNs'in q and not q['headersSent'] and not q['responseHeaders'] and q['status'] is None and not q['writeComplete'] and not q['aborted'] and not self.event.is_set()
   q['releasedNs']=time.monotonic_ns();self.event.set();return q['releasedNs']
 def disarm(self):
  with self.lock:
   q=self.receipt;assert self.active and self.claimCount==1 and q is not None and q['writeComplete'] is True and q['headersSent'] is True and q['error'] is None and not q['aborted']
   self.active=False;self.disarmNs=time.monotonic_ns()
  return self.snapshot()
 def abort_pending(self):
  with self.lock:
   if self.active and self.disarmNs is None:
    self.abortNs=time.monotonic_ns();self.active=False
    if self.receipt is not None:self.receipt['aborted']=True
    self.event.set()
FONT_GATE=OriginalFontServerGate()
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def send_response(self,code,message=None):
  q=getattr(self,'font_receipt',None) or getattr(self,'favicon_receipt',None)
  if getattr(self,'font_receipt',None) is not None:
   with FONT_GATE.lock:q['status']=code
  elif q is not None:q['status']=code
  return super().send_response(code,message)
 def send_header(self,keyword,value):
  q=getattr(self,'font_receipt',None) or getattr(self,'favicon_receipt',None)
  if getattr(self,'font_receipt',None) is not None:
   with FONT_GATE.lock:q['responseHeaders'].append([keyword,value])
  elif q is not None:q['responseHeaders'].append([keyword,value])
  return super().send_header(keyword,value)
 def copyfile(self,source,outputfile):
  receipt=getattr(self,'favicon_receipt',None)
  if receipt is None:return super().copyfile(source,outputfile)
  # Same originally opened SimpleHTTP source and same native outgoing
  # stream. One actual read+write, no request, replacement or replay.
  b=source.read();receipt.update(bodyBytes=len(b),bodySHA256=hashlib.sha256(b).hexdigest())
  n=outputfile.write(b);receipt.update(bodyBytesWritten=n,writeComplete=n==len(b),completedNs=time.monotonic_ns())
  return None
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
  if getattr(self,'font_receipt',None) is not None:
   with FONT_GATE.lock:self.font_receipt.update(headersSent=True,headersSentNs=time.monotonic_ns())
 def guess_type(self,path):
  suffix=pathlib.Path(path).suffix.lower();return exact_mime('/typed'+suffix)
 def serve_original_font(self,receipt):
  # Real native 200 SimpleHTTP file response equivalent. The original
  # opened file remains open through the pre-headers hold and one body
  # stream write; no second file read or substitute payload.
  try:
   with FONT_GATE.lock:
    assert receipt is FONT_GATE.receipt and FONT_GATE.active and self.command=='GET' and self.path==FONT_GATE_PATH
    headers={k.lower():v for k,v in self.headers.items()};assert all(k not in headers for k in FONT_GATE_CONDITIONAL)
    candidate=pathlib.Path(self.translate_path(self.path));expected=pathlib.Path(self.directory)/FONT_GATE_PATH.lstrip('/')
    assert candidate.resolve()==expected.resolve() and candidate.is_file() and not candidate.is_symlink()
   with candidate.open('rb') as source:
    with FONT_GATE.lock:
     meta=os.fstat(source.fileno());body=source.read();digest=hashlib.sha256(body).hexdigest()
     assert len(body)==meta.st_size==FONT_GATE_SIZE and digest==FONT_GATE_SHA and not source.closed
     receipt.update(originalRelativePath=FONT_GATE_PATH.lstrip('/'),fileReadCount=1,bodyBytes=len(body),bodySHA256=digest,originalStreamOpenAtHold=True,heldNs=time.monotonic_ns())
    assert FONT_GATE.event.wait(120),'original font pre-headers server gate timeout'
    with FONT_GATE.lock:
     assert not receipt['aborted'] and FONT_GATE.active and 'releasedNs'in receipt and FONT_GATE.claimCount==1 and not source.closed
     receipt['originalStreamOpenAtRelease']=True
    self.send_response(200);self.send_header('Content-type',self.guess_type(FONT_GATE_PATH));self.send_header('Content-Length',str(meta.st_size));self.send_header('Last-Modified',self.date_time_string(meta.st_mtime));self.end_headers()
    with FONT_GATE.lock:receipt['writeStartedNs']=time.monotonic_ns()
    n=self.wfile.write(body)
    with FONT_GATE.lock:receipt.update(bodyBytesWritten=n,writeComplete=n==len(body),completedNs=time.monotonic_ns())
    assert n==len(body)
  except BaseException as exc:
   with FONT_GATE.lock:receipt['error']=repr(exc)
   raise
 def do_GET(self):
  p=urlsplit(self.path).path;row={'method':'GET','url':self.path};self.favicon_receipt=None;self.font_receipt=None
  if self.path=='/favicon.ico':
   self.favicon_receipt={'requestHeaders':[list(x) for x in self.headers.raw_items()],'responseHeaders':[],'startedNs':time.monotonic_ns(),'writeComplete':False};row['faviconReceipt']=self.favicon_receipt
  server_requests.append(row)
  self.font_receipt=FONT_GATE.claim(self,row)
  if self.font_receipt is not None:return self.serve_original_font(self.font_receipt)
  if p=='/qa-lifecycle-host':
   payload=EXACT_HOST_BODY
   self.send_response(200);self.send_header('Content-Type',exact_mime('/qa-lifecycle-host'));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  if p in poison:
   q=poison[p];q['count']+=1
   if q['count']>1:
    payload=q['modified'];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist; original documentary exterior and fixed passive mathematical archive; no native Palace, physical hardware, actual instrument use, wiring, calibration or measurement','checks':[],'requestStarts':[],'requestFinished':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'displayProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'hardwareConnected':False,'measured':False,'physicalOperation':False,'manufactured':False,'deviceConnection':False,'headfulRequested':args.headful,'requestedArguments':FLAGS,'materialComplete':False,'visualGatePassed':None,'visualChecks':[],'visualFailures':[]}
response_objects={};download_objects={};all_original_starts={}
browser_index={'fixtureSHA256':FIXTURE_SHA,'portable':[],'peers':[],'imports':[],'operator':[],'reports':[]}
def sha(data):return hashlib.sha256(data).hexdigest()
def strict_local_http(row):
 return row['url'].startswith(origin+'/') and row['status']==200 and row['cacheControl']=='no-store'
def blob_network_diagnosis(records,requests,failures,anomalies,frame_navigations):
 # Exact URL correlation, never infer a missing create/hash/departure or
 # classify a real failure as benign or exempt. Keep unmatched evidence.
 byurl={};bydoc={};observer_errors=[]
 for row in records:
  q=row['receipt'];bydoc.setdefault((row['pageId'],q['documentId']),[]).append(row)
  if q['event'] in ['blob-observer-error','blob-hash-error']:observer_errors.append(row)
  if isinstance(q.get('url'),str):byurl.setdefault(q['url'],[]).append(row)
 rows=[]
 for native in requests:
  u=native['url'];related=byurl.get(u,[]);creates=[x for x in related if x['receipt']['event']=='blob-create'];hashes=[x for x in related if x['receipt']['event']=='blob-hash'];revokes=[x for x in related if x['receipt']['event']=='blob-revoke'];starts=[x for x in native['events'] if x['kind']=='request'];terms=[x for x in native['events'] if x['kind'] in ['requestfinished','requestfailed']]
  match=None;document=[];same=False;hash_match=False;create_valid=False;doc_chronology=False;candidate_document=None
  if len(creates)==len(starts)==1:
   candidate=creates[0];c=candidate['receipt'];f=starts[0]['frame'];same=(candidate['pageId']==native['pageId'] and f['frameId'] is not None and f['frameURL']==c['documentURL'] and f['frameName']==c['frameName'] and f['isMainFrame'] is c['topWindow'])
   candidate_document=c['documentId'];document=bydoc.get((candidate['pageId'],c['documentId']),[])
   inits=[x['receipt'] for x in document if x['receipt']['event']=='document-init']
   doc_chronology=(len(inits)==1 and inits[0]['documentURL']==c['documentURL'] and inits[0]['frameName']==c['frameName'] and inits[0]['topWindow'] is c['topWindow'] and all(x['receipt']['timeOrigin']==c['timeOrigin'] for x in document) and all(x['receipt']['index']<y['receipt']['index'] and x['receipt']['atMs']<=y['receipt']['atMs'] for x,y in zip(document,document[1:])))
   if same:match=candidate
   create_valid=(same and doc_chronology and c['originalBlobIdentity'] is True and type(c['blobId']) is int and c['blobId']>0 and c['receiverIsURL'] is True and c['argumentCount']==1 and c['returnedType']=='string' and '[native code]' in c['nativeFunction'])
   if len(hashes)==1:
    hh=hashes[0];h=hh['receipt'];hash_match=(same and hh['pageId']==candidate['pageId'] and h['documentId']==c['documentId'] and h['blobId']==c['blobId'] and h['originalBlobIdentity'] is True and h['bodyBytes']==c['bytes'] and h['blobType']==c['blobType'] and isinstance(h['sha256'],str) and len(h['sha256'])==64 and all(z in '0123456789abcdef' for z in h['sha256']) and '[native code]' in h['nativeRead'] and '[native code]' in h['nativeDigest'])
  script=native['resourceType']=='script';actual_matching_failure=[x for x in failures if x['url']==u and x['method']==native['method'] and x['resourceType']==native['resourceType']];source_hash=None
  if match and hash_match and 'loadTeaching' in match['receipt']['stack'] and CURRENT+'identity.mjs' in match['receipt']['stack']:
   source_hash=(match['receipt']['blobType']=='text/javascript' and match['receipt']['bytes']==SOURCES['session'][1] and hashes[0]['receipt']['sha256']==SOURCES['session'][2])
  rows.append({'nativeRequest':native,'creations':creates,'hashes':hashes,'revocations':revokes,'matchedCreate':match,'exactURLUniqueCreate':len(creates)==1,'candidateDocumentIdFromExactURL':candidate_document,'uniqueExactPageFrameDocumentURLMatch':same,'documentChronologyValid':doc_chronology,'createIdentityValid':create_valid,'hashMatch':hash_match,'originalTeachingSolverHashMatches':source_hash,'documentLifecycle':[x for x in document if x['receipt']['event']=='lifecycle'],'frameNavigations':[x for x in frame_navigations if x['pageId']==native['pageId'] and len(starts)==1 and x['frameId']==starts[0]['frame']['frameId']],'sameURLFailures':actual_matching_failure,'terminalEvents':terms,'script':script})
 failure_rows=[{'failure':f,'exactRequestCandidates':[x for x in rows if x['nativeRequest']['url']==f['url'] and x['nativeRequest']['method']==f['method'] and x['nativeRequest']['resourceType']==f['resourceType'] and any(e['kind']=='requestfailed' and e.get('failure')==f['failure'] for e in x['terminalEvents'])]} for f in failures if f['url'].startswith('blob:')]
 scripts=[x for x in rows if x['script']]
 complete=bool(scripts) and not anomalies and not observer_errors and all(x['createIdentityValid'] and x['hashMatch'] and x['originalTeachingSolverHashMatches'] in [True,None] and [e['kind'] for e in x['nativeRequest']['events']]==['request','response','requestfinished'] and x['nativeRequest']['events'][1]['status']==200 and x['nativeRequest']['events'][1]['responseURL']==x['nativeRequest']['url'] and x['nativeRequest']['events'][1]['sameRequest'] is True for x in scripts)
 return {'scope':'Passive exact observed original Blob native lifecycle and request identity; missing evidence remains explicit, no failed request waiver','requestCount':len(rows),'scriptCount':len(scripts),'scriptCoverageCompleteForSuccessfulRun':complete,'allRequests':rows,'failedBlobRequests':failure_rows,'anomalies':anomalies,'observerErrors':observer_errors}

def retired_teaching_diagnosis(records,requests,frame_navigations,controlled,lifecycle,blob_diagnosis):
 # The three exact retired original teaching documents had a genuine named
 # source gate. Require positive same-document return receipts for all seven
 # native verified digests, actual source retirement preceding the late
 # session digest, and no Blob creation/request at any point in those docs.
 # A destroyed document that never reports late execution is inconclusive,
 # not a manufactured cancellation or an observed passing continuation.
 session=SOURCES['session'];side_specs=[SOURCES[k] for k in ['archive','waveform','reference','verification','interactions','geometryEvidence']]
 def only(items):return items[0] if len(items)==1 else {}
 def native(s):return isinstance(s,str) and '[native code]' in s
 def callsite(stack,fn):return isinstance(stack,str) and fn in stack and CURRENT+'identity.mjs' in stack
 def source_stack(stack,fn):return callsite(stack,fn) and 'loadTeaching' in stack
 def actual_case(label,row,departure):
  body=(row.get('originalBodyDeparture',{}).get('before',{}) if departure else row.get('originalBodyBeforeRelease',{}));request=body.get('request',{})
  page_id=request.get('pageId');frame_id=request.get('frameId');url=request.get('frameAtStart')
  life=(row.get('receipts',[]) if departure else row.get('originalBodyAfterRelease',{}).get('life',[]))
  gated=only([q for q in life if q.get('kind')=='exact-source-response-gated' and q.get('path')==session[0]]) # lifePost path is normally the exact source path
  if not gated:gated=only([q for q in life if q.get('kind')=='exact-source-response-gated' and q.get('exactSourceGate',{}).get('path')==session[0]])
  doc_id=gated.get('documentId');document=[x for x in records if x['pageId']==page_id and x['receipt'].get('documentId')==doc_id]
  docs=[x['receipt'] for x in document];init=only([x for x in docs if x.get('event')=='document-init'])
  nav=[x for x in frame_navigations if x['pageId']==page_id and x['frameId']==frame_id and x['frameURL']==url]
  initial_nav=only(nav);session_rows=[x for x in document if x['receipt'].get('event')=='lifecycle' and x['receipt'].get('sourcePath')==session[0]]
  names=[x['receipt'].get('kind') for x in session_rows];expected=['exact-source-response-gated','source-gate-release-requested','source-gate-released','source-app-digest-enter','source-app-digest-return']
  session_events=[x['receipt'] for x in session_rows];gate0=only([x for x in session_events if x['kind']==expected[0]]);release=only([x for x in session_events if x['kind']==expected[2]]);enter=only([x for x in session_events if x['kind']==expected[3]]);done=only([x for x in session_events if x['kind']==expected[4]])
  gate_initial=gate0.get('gate') or {};gate_released=release.get('gate') or {};d0=enter.get('digest') or {};d1=done.get('digest') or {}
  in_doc=lambda x:x.get('documentURL')==url and x.get('documentOrigin')==origin and x.get('timeOrigin')==init.get('timeOrigin') and x.get('frameName')==init.get('frameName') and x.get('topWindow') is init.get('topWindow')
  distinct_ids=type(page_id) is int and type(frame_id) is int and isinstance(doc_id,str) and bool(doc_id)
  chronology=bool(init and document and initial_nav) and init.get('index')==1 and init.get('topWindow') is (not departure) and initial_nav.get('isMainFrame') is (not departure) and init.get('frameName')==initial_nav.get('frameName') and all(in_doc(x) for x in docs) and all(x['index']<y['index'] and x['atMs']<=y['atMs'] for x,y in zip(docs,docs[1:])) and bool(session_rows) and initial_nav['monotonicNs']<=session_rows[0]['monotonicNs']
  if departure:
   native_ret=only([x for x in docs if x.get('event')=='lifecycle' and x.get('kind')=='pagehide-after-source' and x.get('trusted') is True]);ret_at=native_ret.get('atMs');native_old=only(row.get('native',[]));retirement=bool(native_ret and native_old) and native_ret.get('currentTargetWindow') is True and (native_ret.get('targetWindow') is True or native_ret.get('targetDocument') is True) and native_old.get('documentId')==doc_id and native_old.get('trusted') is True and native_old.get('canvasHidden') is True and native_old.get('labelsHidden') is True and native_old.get('timelineHidden') is True and native_old.get('summaryHidden') is True and native_ret.get('writes')==native_old.get('writes')==0 and native_ret.get('attempts')==native_old.get('attempts')==0
   replacement=[x for x in frame_navigations if x['pageId']==page_id and x['frameId']==frame_id and x['frameURL']==origin+'/qa-lifecycle-host?replacement=1']
   replacement_valid=len(replacement)==1 and bool(done) and replacement[0]['monotonicNs']>only([x for x in session_rows if x['receipt'].get('kind')==expected[4]]).get('monotonicNs',float('inf'))
  else:
   native_ret=only(row.get('chronologyDiagnosis',{}).get('matched',{}).get('source-storage-listener-exit',[]));ret_at=native_ret.get('timeMs');event=native_ret.get('event',{}).get('payload',{});state=native_ret.get('state',{});retirement=bool(native_ret) and row.get('chronologyDiagnosis',{}).get('complete') is True and event.get('trusted') is True and event.get('local') is True and state_withdrawn(state) and state.get('writes')==state.get('attempts')==0 and row.get('afterGateBeforeDiagnostic',{}).get('state',{}).get('raw')==state.get('raw')
   replacement=[];replacement_valid=True
  session_identity=names==expected and bool(gate_initial and gate_released and d0 and d1) and source_gate_body_valid(gate_initial,session[0]) and gate_released.get('bufferID')==gate_initial.get('bufferID') and gate_released.get('sha256')==session[2] and gate_released.get('released') is True and gate_released.get('appDigests')==[] and d0.get('returned') is False and d0.get('sha256') is None and d1.get('returned') is True and d1.get('sha256')==session[2] and {k:v for k,v in d0.items() if k not in ['returned','sha256']}=={k:v for k,v in d1.items() if k not in ['returned','sha256']} and d1.get('order')==1 and d1.get('algorithm')=='SHA-256' and d1.get('receiverIsSubtle') is True and d1.get('argumentCount')==2 and d1.get('sameOriginalBuffer') is True and d1.get('bytes')==session[1] and d1.get('afterRelease') is True and source_stack(d1.get('stack'),'verifyBytes')
  positive_late=session_identity and isinstance(ret_at,(int,float)) and gate0['atMs']<ret_at<release['atMs']<=enter['atMs']<=done['atMs']
  side=[]
  for path,size,digest in side_specs:
   rows=[x for x in document if x['receipt'].get('sourcePath')==path and x['receipt'].get('event','').startswith('teaching-side-')];ordered=[x['receipt'] for x in rows];events=[x.get('event') for x in ordered];want=['teaching-side-fetch','teaching-side-body','teaching-side-digest-enter','teaching-side-digest-return'];q,b,e,d=[only([x for x in ordered if x.get('event')==k]) for k in want]
   valid=events==want and q.get('duplicate') is False and q.get('requestURL')==q.get('responseURL')==origin+path and q.get('status')==200 and q.get('ok') is True and q.get('cacheControl')=='no-store' and q.get('contentLength')==str(size) and q.get('contentType')==exact_mime(path) and q.get('contentEncoding') is None and q.get('location') is None and q.get('responseRedirected') is False and q.get('responseType')=='basic' and q.get('requestNoStore') is True and q.get('originalResponseIdentity') is True and q.get('originalNativePromiseReturned') is True and native(q.get('nativeFetchSource')) and source_stack(q.get('stack'),'fetchExact') and b.get('calls')==1 and b.get('argumentCount')==0 and b.get('sameOriginalResponse') is True and b.get('bodyUsed') is True and b.get('bufferType') is True and b.get('bytes')==size and b.get('originalNativePromiseReturned') is True and native(b.get('nativeBodySource')) and source_stack(b.get('stack'),'fetchExact') and e.get('calls')==d.get('calls')==1 and d.get('algorithm')=='SHA-256' and d.get('argumentCount')==2 and d.get('sameOriginalBuffer') is True and d.get('bytes')==size and d.get('receiverIsSubtle') is True and d.get('originalNativePromiseReturned') is True and native(d.get('nativeDigestSource')) and source_stack(d.get('stack'),'verifyBytes') and d.get('sha256')==digest and all(e.get(k)==d.get(k) for k in ['calls','algorithm','argumentCount','sameOriginalBuffer','bytes','receiverIsSubtle','nativeDigestSource','originalNativePromiseReturned','stack'])
   side.append({'path':path,'expectedBytes':size,'expectedSHA256':digest,'rows':rows,'allExact':valid,'digestReturnAtMs':d.get('atMs')})
  complete=positive_late and all(x['allExact'] for x in side)
  if departure and complete and replacement_valid:
   all_returns=[x['monotonicNs'] for x in session_rows if x['receipt'].get('kind')==expected[4]]+[r['monotonicNs'] for x in side for r in x['rows'] if r['receipt'].get('event')=='teaching-side-digest-return'];replacement_valid=len(all_returns)==7 and max(all_returns)<replacement[0]['monotonicNs']
  create=[x for x in document if x['receipt'].get('event') in ['blob-create','blob-hash','blob-revoke','blob-revoke-throw','blob-hash-error','blob-observer-error']]
  native_requests=[x for x in requests if x['pageId']==page_id and any(e.get('kind')=='request' and e.get('frame',{}).get('frameId')==frame_id and e.get('frame',{}).get('frameURL')==url for e in x['events'])]
  errors=[x for x in document if x['receipt'].get('event')=='teaching-side-observer-error']
  operands={'uniqueNativePageFrameDocument':bool(distinct_ids and chronology),'originalNamedNativeResponseFinishedAndExact':bool(body and original_body_gate_valid(body,session[0])),'actualSourceRetired':bool(retirement),'positiveLateSameOriginalDigest':bool(positive_late),'allSevenOriginalNativeDigestsExact':bool(complete),'genuineReplacementAfterObservedReturnOrSurvivingDocument':bool(replacement_valid),'noRetiredDocumentBlobCreationOrLifecycle':not create,'noRetiredFrameBlobRequest':not native_requests,'noSideObserverErrors':not errors}
  return {'case':label,'pageId':page_id,'frameId':frame_id,'documentId':doc_id,'sourceURL':url,'nativeOriginalBody':body,'documentInit':init,'documentRows':document,'sourceRetirement':native_ret,'retirementAtMs':ret_at,'sessionEvents':session_rows,'sideSources':side,'allSevenVerifiedAtMs':max([done['atMs']]+[x['digestReturnAtMs'] for x in side]) if complete else None,'sameFrameReplacement':replacement,'actualBlobCreationLifecycle':create,'actualNativeBlobRequests':native_requests,'observerErrors':errors,'operands':operands,'pass':all(operands.values()),'scope':'Observed positive original digest completion in retired document before no Blob request; no claim of execution after replacement.'}
 candidates=[]
 for kind in ['B','clear']:
  rows=[r for r in controlled if r.get('phase')=='teaching' and r.get('kind')==kind and not r.get('changedTheme')];candidates.append(actual_case('teaching-'+kind,only(rows),False))
 candidates.append(actual_case('before-teaching',only([r for r in lifecycle if r.get('kind')=='before-teaching']),True))
 retired_ids={(x['pageId'],x['documentId']) for x in candidates};healthy=[]
 for row in blob_diagnosis.get('allRequests',[]):
  c=row.get('matchedCreate') or {};a=c.get('receipt',{});rev=only(row.get('revocations',[]));z=rev.get('receipt',{});events=row.get('nativeRequest',{}).get('events',[])
  if row.get('originalTeachingSolverHashMatches') is True and row.get('createIdentityValid') is True and row.get('hashMatch') is True and (c.get('pageId'),a.get('documentId')) not in retired_ids and len(events)==3 and [x['kind'] for x in events]==['request','response','requestfinished'] and not row.get('sameURLFailures') and z.get('url')==a.get('url') and z.get('blobId')==a.get('blobId') and z.get('documentId')==a.get('documentId') and rev.get('pageId')==c.get('pageId') and z.get('index',0)>a.get('index',0) and z.get('receiverIsURL') is True and z.get('argumentCount')==1 and native(z.get('nativeFunction')) and source_stack(z.get('stack'),'loadTeaching'):
   healthy.append({'requestId':row['nativeRequest']['requestId'],'pageId':c['pageId'],'documentId':a['documentId'],'sourceSHA256':row['hashes'][0]['receipt']['sha256'],'create':c,'revoke':rev,'nativeEvents':events})
 return {'scope':'Strict observed all-seven verified native source continuation in each actual retired document; genuine pagehide receipt is required, no inference after destroyed document; positive actual healthy original Blob import and exact revoke preserved.','cases':candidates,'healthyExactOriginalImports':healthy,'sideObserverErrors':[x for x in records if x['receipt'].get('event')=='teaching-side-observer-error'],'pass':len(candidates)==3 and len(retired_ids)==3 and all(x['pass'] for x in candidates) and bool(healthy) and not any(x['receipt'].get('event')=='teaching-side-observer-error' for x in records)}

def evidence_value(value,location='root'):
 if value is None or isinstance(value,(bool,int)):return value
 if isinstance(value,str):
  try:value.encode('utf-8','strict');return value
  except UnicodeEncodeError:marker={'path':location,'unexpectedNonScalarDriverStringCodePoints':[ord(c) for c in value]}
  if marker not in result['serializationAnomalies']:result['serializationAnomalies'].append(marker)
  return marker
 if isinstance(value,float):
  if math.isfinite(value):return value
  marker={'path':location,'observedNonfinite':repr(value)}
 elif isinstance(value,list):return [evidence_value(x,location+'.'+str(i)) for i,x in enumerate(value)]
 elif isinstance(value,dict) and all(isinstance(k,str) for k in value):
  try:
   for k in value:k.encode('utf-8','strict')
  except UnicodeEncodeError:
   marker={'path':location,'unexpectedNonScalarDriverKeyCodePoints':[ord(c) for c in k]}
  else:return {k:evidence_value(v,location+'.'+k) for k,v in value.items()}
 else:marker={'path':location,'unexpectedType':type(value).__name__}
 if marker not in result['serializationAnomalies']:result['serializationAnomalies'].append(marker)
 return marker
def save():
 result['serverRequests']=FONT_GATE.server_rows_snapshot(server_requests);safe=evidence_value(result,'result');safe_index=evidence_value(browser_index,'runtime');safe['serializationAnomalies']=list(result['serializationAnomalies'])
 (args.out/'result.json').write_text(json.dumps(safe,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
 (args.out/'runtime-browser.json').write_text(json.dumps(safe_index,indent=2,ensure_ascii=True,allow_nan=False)+'\n')
def ck(name,value):
 result['checks'].append({'name':name,'pass':bool(value)});save();print(('PASS ' if value else 'FAIL ')+name,flush=True);assert value,name
def visual_ck(name,value):
 # Only these 16 explicitly named, nonmutating chart visibility and actual
 # glyph checks may be deferred. No source/authority/capture exception is
 # caught here, and the result is RED unless the final independent gate has
 # zero exact failures after both material replay validators.
 assert name in CHART_VISUAL_NAMES and not any(q['name']==name for q in result['visualChecks']) and isinstance(value,bool),name
 row={'name':name,'pass':value,'deferredVisual':True};result['checks'].append(row);result['visualChecks'].append(row)
 if not value:result['visualFailures'].append(name)
 save();print(('PASS ' if value else 'FAIL DEFERRED CHART VISUAL HOLD ')+name,flush=True)
def stage(name):result['waitingStage']=name;save();print('START '+name,flush=True)
# Every arbitrary browser-driver result is guarded in the page before
# crossing the driver; only the explicitly named known malformed sentinel
# gets a numeric representation. Unexpected unpaired UTF-16 is refused.
# Ordinary scalar strings, null, numbers and structural data stay exact.
QA_RESULT_GUARD="""
const __qaExactSentinel=String.fromCharCode(120,0,55296,13,10);
function __qaAssertScalar(value){
 for(let i=0;i<value.length;i++){const u=value.charCodeAt(i);
  if(u>=0xd800&&u<=0xdbff){const v=value.charCodeAt(i+1);if(!(v>=0xdc00&&v<=0xdfff))throw Error('Unexpected malformed UTF-16 in QA result before driver transport');i++}
  else if(u>=0xdc00&&u<=0xdfff)throw Error('Unexpected malformed UTF-16 in QA result before driver transport');
 }
}
function __qaEncode(value,active=new WeakSet()){
 if(typeof value==='string'){
  if(value===__qaExactSentinel)return {raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:value.length},(_,i)=>value.charCodeAt(i))};
  __qaAssertScalar(value);return value
 }
 if(value===null||value===undefined||typeof value==='boolean'||typeof value==='number')return value;
 if(typeof value!=='object')throw Error('Unexpected unsupported QA result before driver transport');
 if(active.has(value))throw Error('Unexpected cyclic QA result before driver transport');
 active.add(value);try{
  if(Array.isArray(value)){
   const ds=Object.getOwnPropertyDescriptors(value),keys=Reflect.ownKeys(ds);
   if(keys.length!==value.length+1||!Object.hasOwn(ds.length??{},'value'))throw Error('Unexpected non-dense QA result array before driver transport');
   const out=[];let changed=false;for(let i=0;i<value.length;i++){const d=ds[String(i)];if(!d||!Object.hasOwn(d,'value'))throw Error('Unexpected accessor or hole QA array before driver transport');const x=__qaEncode(d.value,active);out.push(x);changed||=!Object.is(x,d.value)}
   return changed?out:value
  }
  const proto=Object.getPrototypeOf(value);if(proto!==Object.prototype&&proto!==null)throw Error('Unexpected non-plain QA result before driver transport');
  const ds=Object.getOwnPropertyDescriptors(value),rows=[];let changed=false;
  for(const k of Object.keys(value)){__qaAssertScalar(k);if(!Object.hasOwn(ds[k],'value'))throw Error('Unexpected accessor QA result before driver transport');const a=ds[k].value,b=__qaEncode(a,active);rows.push([k,b]);changed||=!Object.is(a,b)}
  return changed?Object.fromEntries(rows):value
 }finally{active.delete(value)}
}
"""
_NO_ARG=object()
def wrapped_result(expression,wait=False):
 suffix="if(__qaReturn!==undefined&&__qaReturn!==null&&typeof __qaReturn!=='boolean')throw Error('QA wait predicate must return Boolean');return __qaReturn===true;" if wait else "return __qaEncode(__qaReturn);"
 # Keep immediate native observations and their encoding in one JS stack.
 # Only an actual Promise result needs one continuation before transport.
 return "(...__qaArgs)=>{"+QA_RESULT_GUARD+"const __qaCandidate=("+expression+");const __qaReturn=typeof __qaCandidate==='function'?__qaCandidate(...__qaArgs):__qaCandidate;const __qaFinish=(__qaReturn)=>{"+suffix+"};return __qaReturn instanceof Promise?Promise.prototype.then.call(__qaReturn,__qaFinish):__qaFinish(__qaReturn);}"
def safe_eval(target,expression,arg=_NO_ARG):
 code=wrapped_result(expression)
 return target.evaluate(code) if arg is _NO_ARG else target.evaluate(code,arg)
def safe_locator_eval(target,expression,arg=_NO_ARG):
 code=wrapped_result(expression)
 return target.evaluate(code) if arg is _NO_ARG else target.evaluate(code,arg)
def safe_locator_eval_all(target,expression,arg=_NO_ARG):
 code=wrapped_result(expression)
 return target.evaluate_all(code) if arg is _NO_ARG else target.evaluate_all(code,arg)
def safe_wait(target,expression,**kwargs):
 # Wait handles are never materialized as browser values. Return only Boolean
 # predicates from the native browser, not arbitrary raw data or objects.
 return target.wait_for_function(wrapped_result(expression,wait=True),**kwargs)
def require_text(value):
 if value is not None and not isinstance(value,str):raise ValueError('Unexpected malformed native text result; exact forensic-only path required')
 return value
def safe_text(target):return require_text(safe_locator_eval(target,'e=>e.textContent'))
def safe_inner_text(target):return require_text(safe_locator_eval(target,'e=>e.innerText'))
def safe_input_value(target):return require_text(safe_locator_eval(target,'e=>e.value'))
def diag(page):return safe_eval(page,'()=>{const d=window.__keithley0903Inspection?.();if(d?.authority?.session?.raw===String.fromCharCode(120,0,55296,13,10)){const a=d.authority,s=a.session;return {...d,authority:{...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:s.raw.length},(_,i)=>s.raw.charCodeAt(i))}}}}return d}')
def session_raw(page):
 raw=safe_eval(page,'k=>window.__qaPeek(k)',KEY)
 if raw is not None and not isinstance(raw,str):raise ValueError('Malformed exact sentinel cannot be treated as absent ordinary raw; use numeric forensic receipt')
 return raw
def counts(page):return safe_eval(page,'()=>({reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,events:window.__qaEvents})')
def snapshot(page):return diag(page)['authority']['session']['snapshot']
source_request_ids={};source_page_ids={};source_frame_ids={};source_request_records={};source_response_objects={}
blob_request_ids={};blob_request_records={}
BLOB_DIAGNOSTIC_PREFIX='__BTS0903_QA_BLOB__:'
def actual_page_id(page):
 if page not in source_page_ids:source_page_ids[page]=len(source_page_ids)+1
 return source_page_ids[page]
def actual_frame_info(page,frame):
 if frame not in source_frame_ids:source_frame_ids[frame]=len(source_frame_ids)+1
 return {'frameId':source_frame_ids[frame],'frameName':frame.name,'frameURL':frame.url,'isMainFrame':frame is page.main_frame}
def request_frame_info(page,r):
 # Blob service-worker requests may not expose a Frame. Preserve actual
 # absence/errors rather than attach a guessed page/frame/document owner.
 try:return actual_frame_info(page,r.frame)
 except Exception as e:return {'frameId':None,'frameName':None,'frameURL':None,'isMainFrame':None,'frameUnverified':str(e)}
def observed_blob_request(page,r,kind,**extra):
 if not r.url.startswith('blob:'):return
 page_id=actual_page_id(page);frame=request_frame_info(page,r);event={'kind':kind,'monotonicNs':time.monotonic_ns(),'pageURL':page.url,'frame':frame,**extra}
 if kind=='request':
  if r in blob_request_ids:result.setdefault('blobDiagnosticAnomalies',[]).append({'kind':'duplicate native request','url':r.url,'pageId':page_id,'event':event});return
  rid=len(blob_request_ids)+1;blob_request_ids[r]=rid;row={'requestId':rid,'pageId':page_id,'url':r.url,'method':r.method,'resourceType':r.resource_type,'events':[event]};blob_request_records[r]=row;result.setdefault('blobNativeRequests',[]).append(row);return
 if r not in blob_request_ids:
  result.setdefault('blobDiagnosticAnomalies',[]).append({'kind':'unmatched native request phase','url':r.url,'pageId':page_id,'event':event});return
 row=blob_request_records[r];row['events'].append(event)
def observed_console(page,e):
 if e.type in ('error','warning'):
  result['warnings'].append({'type':e.type,'text':e.text,'location':e.location});return
 if e.type!='debug' or not e.text.startswith(BLOB_DIAGNOSTIC_PREFIX):return
 try:
  row=json.loads(e.text[len(BLOB_DIAGNOSTIC_PREFIX):])
  if not isinstance(row,dict) or not isinstance(row.get('documentId'),str):raise ValueError('Malformed Blob observer envelope')
  result.setdefault('blobDocumentReceipts',[]).append({'pageId':actual_page_id(page),'observedPageURL':page.url,'monotonicNs':time.monotonic_ns(),'consoleLocation':e.location,'receipt':row})
 except Exception as err:result.setdefault('blobDiagnosticAnomalies',[]).append({'kind':'native console receipt decode failed','pageId':actual_page_id(page),'era':e.type,'text':e.text,'error':str(err)})
def observed_frame_navigation(page,frame):
 result.setdefault('blobFrameNavigations',[]).append({'pageId':actual_page_id(page),'pageURL':page.url,'monotonicNs':time.monotonic_ns(),**actual_frame_info(page,frame)})

def source_request_row(page,r,create=False):
 if not (r.resource_type=='fetch' and r.url in [origin+SOURCES['session'][0],origin+SOURCES['geometry'][0]]):return None
 if create:
  assert r not in source_request_ids
  rid=len(source_request_ids)+1;source_request_ids[r]=rid
  if page not in source_page_ids:source_page_ids[page]=len(source_page_ids)+1
  frame=r.frame
  if frame not in source_frame_ids:source_frame_ids[frame]=len(source_frame_ids)+1
  row={'requestId':rid,'pageId':source_page_ids[page],'frameId':source_frame_ids[frame],'requestURL':r.url,'requestMethod':r.method,'resourceType':r.resource_type,'frameAtStart':frame.url,'pageAtStart':page.url,'events':[{'kind':'request','monotonicNs':time.monotonic_ns()}]}
  source_request_records[r]=row;result.setdefault('sourceRequestChronology',[]).append(row);return row
 assert r in source_request_ids,'Unpaired actual named source fetch event'
 return source_request_records[r]
NATIVE=NativeLedger(args.out,origin,actual_page_id,actual_frame_info)
def monitor(page):
 NATIVE.attach(page)
 def response(r):
  NATIVE.passive('response',NATIVE.response,page,r)
  result['requests'].append({'status':r.status,'url':r.url,'page':str(page.url),'method':r.request.method,'resourceType':r.request.resource_type,'cacheControl':r.headers.get('cache-control')})
  if r.url.startswith(origin+'/'):response_objects.setdefault((page,r.url),[]).append(r)
  observed_blob_request(page,r.request,'response',status=r.status,responseURL=r.url,contentType=r.headers.get('content-type'),contentLength=r.headers.get('content-length'),sameRequest=r.request in blob_request_ids)
  q=source_request_row(page,r.request)
  if q is not None:
   source_response_objects[r.request]=r;q['events'].append({'kind':'response','monotonicNs':time.monotonic_ns(),'status':r.status,'url':r.url,'cacheControl':r.headers.get('cache-control'),'contentLength':r.headers.get('content-length'),'frameURL':r.request.frame.url,'sameRequest':r.request in source_request_ids})
 def got_download(d):
  row={'url':d.url,'suggestedName':d.suggested_filename};result['downloads'].append(row);download_objects.setdefault(page,[]).append(row)
 def request_start(r):
  NATIVE.passive('start',NATIVE.start,page,r)
  if r.url.startswith(('http://','https://')):
   result['requestStarts'].append({'url':r.url,'method':r.method,'resourceType':r.resource_type});
   if r.url in {origin+v[0] for v in SOURCES.values()}:all_original_starts.setdefault(page,[]).append({'url':r.url,'method':r.method,'resourceType':r.resource_type,'page':page.url,'frameURL':r.frame.url})
   if not r.url.startswith(origin+'/'):result['externalRequests'].append(r.url)
   source_request_row(page,r,True)
  observed_blob_request(page,r,'request')
 def request_finished(r):
  NATIVE.passive('finish',NATIVE.finish,page,r)
  observed_blob_request(page,r,'requestfinished')
  if r.url.startswith(('http://','https://')):result['requestFinished'].append({'url':r.url,'method':r.method,'resourceType':r.resource_type})
  q=source_request_row(page,r)
  if q is not None:q['events'].append({'kind':'requestfinished','monotonicNs':time.monotonic_ns(),'frameURL':r.frame.url})
 def request_failed(r):
  NATIVE.passive('fail',NATIVE.fail,page,r)
  observed_blob_request(page,r,'requestfailed',failure=r.failure)
  result['requestFailures'].append({'url':r.url,'failure':r.failure,'method':r.method,'resourceType':r.resource_type})
  q=source_request_row(page,r)
  if q is not None:q['events'].append({'kind':'requestfailed','monotonicNs':time.monotonic_ns(),'failure':r.failure,'frameURL':r.frame.url})
 page.on('download',got_download);page.on('response',response);page.on('request',request_start);page.on('requestfinished',request_finished)
 page.on('requestfailed',request_failed);page.on('pageerror',lambda e:result['errors'].append(str(e)));page.on('console',lambda e:observed_console(page,e));page.on('framenavigated',lambda fr:(NATIVE.passive('frame-nav',NATIVE.frame_nav,page,fr),observed_frame_navigation(page,fr)))
def context(browser,viewport=None,deny_start=False,gate_lease=False,no_locks=False,source_gate=None,deny_accessor_start=False,touch=False):
 c=browser.new_context(has_touch=touch,viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 // Native debug-only observer transport has no awaited continuation and
 // carries no raw session text. Console error/warning gate is unchanged.
 const qaDocumentId=crypto.randomUUID(),qaTimeOrigin=performance.timeOrigin,qaDebug=console.debug;
 let qaBlobEventIndex=0;
 const blobObserve=(event,detail={})=>{try{const row={event,documentId:qaDocumentId,documentURL:location.href,documentOrigin:location.origin,frameName:window.name,topWindow:window.parent===window,timeOrigin:qaTimeOrigin,index:++qaBlobEventIndex,atMs:performance.now(),...detail};Reflect.apply(qaDebug,console,['__BTS0903_QA_BLOB__:'+JSON.stringify(row)]);return row}catch{return null}};
 blobObserve('document-init');
 const K='bts.instrument.09-03.fixed-passive-archive.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
 const safeRaw=raw=>raw===String.fromCharCode(120,0,55296,13,10)?{raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}:raw;
 // Passive chronology is armed only for the existing controlled native
 // storage cases. Native QA peeks bypass the counted original source read;
 // no product diagnostic/getter, extra render, queued task or microtask.
 window.__qaTrackStorageChronology=false;window.__qaStorageChronology=[];let storageChronologyIndex=0;
 const chronology=(kind,detail={})=>{if(!window.__qaTrackStorageChronology)return null;const row={index:++storageChronologyIndex,kind,timeMs:performance.now(),theme:document.documentElement?.dataset.theme??null,fontStatus:document.fonts?.status??null,reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,sequence:window.__qaRenderSequence,...detail};window.__qaStorageChronology.push(row);return row.index};
 const chronologyRaw=()=>{try{return safeRaw(origGet.call(area,K))}catch(err){return {nativePeekUnavailable:true,error:String(err)}}};
 const chronologyStack=()=>new Error('Passive QA native call site').stack??null;
 window.__qaReads=0;window.__qaWrites=0;window.__qaAttempts=0;window.__qaEvents=[];window.__qaQuota=false;window.__qaDenyRead=DENY_START_TOKEN;
 window.__qaPeek=k=>origGet.call(area,k);window.__qaExternalSet=(k,v)=>origSet.call(area,k,v);window.__qaExternalClear=()=>origClear.call(area);
 Storage.prototype.getItem=function(k){if(this===area&&k===K){window.__qaReads++;if(!window.__qaTrackStorageChronology){if(window.__qaDenyRead)throw Error('test-only read denial');return origGet.call(this,k)}
  const call=chronology('native-source-get-enter',{key:k,stack:chronologyStack()});try{if(window.__qaDenyRead)throw Error('test-only read denial');const value=origGet.call(this,k);chronology('native-source-get-return',{call,raw:safeRaw(value)});return value}catch(err){chronology('native-source-get-throw',{call,error:String(err)});throw err}
 }return origGet.call(this,k)};
 Storage.prototype.setItem=function(k,v){if(this===area&&k===K){window.__qaAttempts++;if(window.__qaQuota)throw new DOMException('test-only quota','QuotaExceededError');const ret=origSet.call(this,k,v);window.__qaWrites++;return ret}return origSet.call(this,k,v)};
 window.__qaSuppressStorage=false;window.__qaGLEvents=[];window.__qaBlobModules=[];
 window.__qaOperatorEvents=[];window.__qaMotionActive=false;window.__qaMotionWitnesses=[];for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','change','input'])document.addEventListener(type,e=>{if(['model','cursor','fixture','next','previous','case-next','recover','lease'].includes(e.target.id))window.__qaOperatorEvents.push({type,trusted:e.isTrusted,id:e.target.id,value:e.target.value??null,x:e.clientX??null,y:e.clientY??null,pointerType:e.pointerType??null,pointerId:e.pointerId??null,primary:e.isPrimary??null,button:e.button??null,buttons:e.buttons??null,targetCanvas:e.target===document.querySelector('#model'),canvasOwned:typeof e.clientX==='number'&&typeof e.clientY==='number'&&document.elementFromPoint(e.clientX,e.clientY)===document.querySelector('#model'),raw:safeRaw(origGet.call(area,K)),writes:window.__qaWrites})},true);
 // Observe an existing real wheel event, never synthesize, prevent or
 // redirect scrolling. Only the explicit narrow ordinary-entry witness uses it.
 window.__qaWheelEvents=[];window.addEventListener('wheel',e=>{if(window.__qaTrackEntryWheel)window.__qaWheelEvents.push({trusted:e.isTrusted,deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,x:e.clientX,y:e.clientY,target:e.target?.tagName??null,targetOnModel:!!e.target?.closest?.('#model'),scrollX,scrollY,focus:document.body.dataset.modelFocus==='true',raw:safeRaw(origGet.call(area,K)),writes:window.__qaWrites})},{capture:true,passive:true});
 // Passive pre-handler evidence: actual browser File bytes, trusted event
 // identity, current raw and write count. Independent File.arrayBuffer reads
 // cannot create a source event, set a value or change session authority.
 window.__qaImportEvents=[];window.__qaConsentEvents=[];
 const eventRaw=()=>{const raw=origGet.call(area,K);return raw===String.fromCharCode(120,0,55296,13,10)?{raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}:{raw}};
 for(const type of ['input','change','cancel'])document.addEventListener(type,e=>{if(e.target.id==='replace-confirm')window.__qaConsentEvents.push({type,trusted:e.isTrusted,checked:e.target.checked,...eventRaw(),writes:window.__qaWrites});if(e.target.id!=='import-file')return;
 const files=[...(e.target.files??[])],row={type,trusted:e.isTrusted,...eventRaw(),writes:window.__qaWrites,confirmed:document.querySelector('#replace-confirm').checked,files:files.map(f=>({name:f.name,size:f.size,type:f.type,sha256:null,error:null}))};window.__qaImportEvents.push(row);
 files.forEach((f,i)=>f.arrayBuffer().then(b=>crypto.subtle.digest('SHA-256',b)).then(b=>row.files[i].sha256=Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join(''),err=>row.files[i].error=String(err)));
 },true);
 let viewer;const observedRenderers=new WeakSet();window.__qaActualFrame=null;window.__qaRenderSequence=0;window.__qaTrackRenderWitness=false;window.__qaRenderWitnesses=[];window.__qaThemeRAF=[];window.__qaAttachedRenderer=null;window.__qaBoundaryWitnesses=[];window.__qaThemeCallbackID=0;window.__qaActiveThemeCallback=null;
 Object.defineProperty(window,'BTSViewer',{configurable:true,get:()=>viewer,set(value){if(!value?.attach){viewer=value;return}
  viewer=Object.freeze({...value,attach(renderer){const r=value.attach(renderer);if(r.domElement?.id==='model'&&!observedRenderers.has(r)){
   observedRenderers.add(r);window.__qaAttachedRenderer=r;const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const source=scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),witness=window.__qaTrackRenderWitness?{callbackId:window.__qaActiveThemeCallback,raw:safeRaw(origGet.call(area,K)),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden,boundIDs:['rotary_encoder','output_key'].map(k=>source?.getObjectByName(k)?.uuid??null)}:null;const call=window.__qaTrackStorageChronology?chronology('underlying-render-enter',{raw:chronologyRaw(),stack:chronologyStack(),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden}):null;let completed=false;try{const result=actualRender(scene,camera);window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};completed=true;if(witness){window.__qaRenderWitnesses.push({...witness,sequence:window.__qaRenderSequence});if(window.__qaRenderWitnesses.length>80)window.__qaRenderWitnesses.shift()}return result}finally{if(call!==null)chronology('underlying-render-exit',{call,completed,raw:chronologyRaw(),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden})}};
  }return r}})}
 });
 // Install an outer passive observer AFTER the actual corrected station
 // constructor has wrapped the attached renderer. It merely calls that
 // exact existing method once with the same receiver/arguments and records
 // the actual return/raw/read/write/visibility/inner sequence before/after.
 // It never calls render itself, never grants access, never resets state.
 window.__qaInstallStationBoundaryWitness=()=>{const r=window.__qaAttachedRenderer,f=window.__qaActualFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#model')||typeof station!=='function')throw Error('Actual attached station renderer missing');const guardSource=Function.prototype.toString.call(station);
  if(!guardSource.includes('currentForDisplay()')||!guardSource.includes('attachedRender(s,c)')||!guardSource.includes('drawing||instance!==renderer'))throw Error('Actual station draw boundary missing');
  const capture=(s,c)=>{const src=s.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),last=window.__qaActualFrame;return {sequence:window.__qaRenderSequence,raw:safeRaw(origGet.call(area,K)),reads:window.__qaReads,writes:window.__qaWrites,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:src?.uuid??null,sameScene:s===last?.scene,sameCamera:c===last?.camera,sourceVisible:!!src?.visible,canvasVisible:!r.domElement.hidden,labelsVisible:!document.querySelector('#labels').hidden,sliceVisible:!document.querySelector('#timeline-map').hidden,monitorVisible:!document.querySelector('#summary-map').hidden,boundIDs:['rotary_encoder','output_key'].map(k=>src?.getObjectByName(k)?.uuid??null)}};
  r.render=function(s,c){if(!window.__qaTrackRenderWitness)return station.call(this,s,c);const w={callbackId:window.__qaActiveThemeCallback,receiverIsRenderer:this===r,before:capture(s,c),returned:null,thrown:null};try{const out=station.call(this,s,c);w.returned=out??null;return out}catch(err){w.thrown=String(err);throw err}finally{w.after=capture(s,c);window.__qaBoundaryWitnesses.push(w);if(window.__qaBoundaryWitnesses.length>80)window.__qaBoundaryWitnesses.shift()}};
  return {guardSource,actualThemeAttach:r.domElement.hasAttribute('data-bts-3d'),sceneUUID:f.scene.uuid,cameraUUID:f.camera.uuid,sourceUUID:f.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03')?.uuid??null,boundIDs:['rotary_encoder','output_key'].map(k=>f.scene.getObjectByName(k)?.uuid??null),sequence:f.sequence}
 };
 // Passive actual monitor canvas draw calls, TextMetrics and source stroke paths.
 const C=CanvasRenderingContext2D.prototype,nativeRect=C.fillRect,nativeText=C.fillText,nativeArc=C.arc,nativeBegin=C.beginPath,nativeMove=C.moveTo,nativeLine=C.lineTo,nativeStroke=C.stroke,nativeFill=C.fill;
 window.__qaMonitorFrames={};window.__qaMonitorSeq=0;
 const monitors=['timeline-map','summary-map'],paths=new WeakMap(),canvasId=c=>monitors.includes(c.id)?c.id:null,frame=ctx=>window.__qaMonitorFrames[canvasId(ctx.canvas)];window.__qaMonitorCanvas=null;
 C.fillRect=function(x,y,w,h){const id=canvasId(this.canvas);if(monitors.includes(id)){const m=this.getTransform();if(x===0&&y===0&&w*m.a===this.canvas.width&&h*m.d===this.canvas.height)window.__qaMonitorFrames[id]={sequence:++window.__qaMonitorSeq,backing:[this.canvas.width,this.canvas.height],logical:[w,h],matrix:[m.a,m.b,m.c,m.d,m.e,m.f],background:this.fillStyle,texts:[],rects:[],arcs:[],strokes:[],fills:[]};const f=frame(this);if(f)f.rects.push({x,y,w,h,color:this.fillStyle,alpha:this.globalAlpha})}return nativeRect.apply(this,arguments)};
 C.fillText=function(t,x,y){const f=frame(this);if(f){const m=this.measureText(t);f.texts.push({text:String(t),x,y,font:this.font,align:this.textAlign,baseline:this.textBaseline,ink:this.fillStyle,metrics:{width:m.width,left:m.actualBoundingBoxLeft,right:m.actualBoundingBoxRight,ascent:m.actualBoundingBoxAscent,descent:m.actualBoundingBoxDescent}})}return nativeText.apply(this,arguments)};
 const nativeClose=C.closePath;C.closePath=function(){if(frame(this))paths.get(this)?.push({type:'close'});return nativeClose.apply(this,arguments)};
 C.beginPath=function(){if(frame(this))paths.set(this,[]);return nativeBegin.apply(this,arguments)};
 C.moveTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'move',x,y});return nativeMove.apply(this,arguments)};
 C.lineTo=function(x,y){if(frame(this))paths.get(this)?.push({type:'line',x,y});return nativeLine.apply(this,arguments)};
 C.arc=function(x,y,r,start,end){const f=frame(this);if(f){const a={type:'arc',x,y,r,start,end};f.arcs.push(a);paths.get(this)?.push(a)}return nativeArc.apply(this,arguments)};
 C.stroke=function(){const f=frame(this);if(f)f.strokes.push({color:this.strokeStyle,width:this.lineWidth,path:[...(paths.get(this)??[])]});return nativeStroke.apply(this,arguments)};
 C.fill=function(){const f=frame(this);if(f)f.fills.push({color:this.fillStyle,path:[...(paths.get(this)??[])]});return nativeFill.apply(this,arguments)};
 // Passive storage receipts plus one explicitly controlled external native
 // restoration in the receiving document, armed only for its named QA case.
 // The genuine peer-delivered trusted StorageEvent remains untouched.
 window.__qaABAControl=null;window.__qaABAProof=[];window.__qaExternalRestoreCount=0;
 window.__qaCaptureStorageState=()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),q=id=>document.querySelector(id);return {raw:safeRaw(origGet.call(area,K)),reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,sequence:window.__qaRenderSequence,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasHidden:q('#model')?.hidden??null,labelsHidden:q('#labels')?.hidden??null,chartsHidden:!!q('#timeline-map')?.hidden&&!!q('#summary-map')?.hidden,authorityText:q('#authority')?.textContent??null,revisionText:q('#session-revision')?.textContent??null,reportDisabled:!!q('#report-json')?.disabled,summaryDisabled:!!q('#report-json')?.disabled,rawExportDisabled:!!q('#export-raw')?.disabled,leaseDisabled:!!q('#lease')?.disabled,externalRestoreCount:window.__qaExternalRestoreCount}};
 const capturedPayload=e=>({key:e.key,oldRaw:safeRaw(e.oldValue),newRaw:safeRaw(e.newValue),trusted:e.isTrusted,local:e.storageArea===area,currentTargetWindow:e.currentTarget===window,url:e.url});
 const chronologyEvent=(e,receiver)=>({payload:capturedPayload(e),eventPhase:e.eventPhase,targetWindow:e.target===window,targetDocument:e.target===document,receiverWindow:receiver===window,bubbles:e.bubbles,cancelable:e.cancelable});
 window.addEventListener('storage',e=>{
  const relevant=e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null),suppressed=relevant&&window.__qaSuppressStorage,beforeRaw=origGet.call(area,K),cfg=window.__qaABAControl;
  if(cfg&&relevant&&!suppressed&&((cfg.kind==='clear'&&e.key===null&&e.newValue===null)||(cfg.kind==='B'&&e.key===K&&e.oldValue===cfg.A&&e.newValue===cfg.B))){window.__qaABAControl=null;const proof={mode:'controlled receiving-document external original Storage.setItem before unmodified source listener',payloadBefore:capturedPayload(e),before:window.__qaCaptureStorageState(),restored:false,error:null};chronology('qa-capture-before-restore',{event:chronologyEvent(e,e.currentTarget),state:proof.before});try{if(beforeRaw!==(cfg.kind==='clear'?null:cfg.B))throw Error('Controlled native event live raw not expected');origSet.call(area,K,cfg.A);window.__qaExternalRestoreCount++;proof.restored=true}catch(err){proof.error=String(err)}proof.payloadAfter=capturedPayload(e);proof.after=window.__qaCaptureStorageState();window.__qaABAProof.push(proof);chronology('qa-capture-after-restore',{event:chronologyEvent(e,e.currentTarget),state:proof.after,restored:proof.restored})}
  window.__qaEvents.push({key:e.key,clear:e.newValue===null,trusted:e.isTrusted,local:e.storageArea===area,other:e.storageArea!==area,length:e.newValue?.length??null,newRaw:safeRaw(e.newValue),oldRaw:safeRaw(e.oldValue),actualRawBefore:safeRaw(beforeRaw),actualRaw:safeRaw(origGet.call(area,K)),suppressed});
  if(suppressed)e.stopImmediatePropagation()
 },true);
 for(const type of ['webglcontextlost','webglcontextrestored'])document.addEventListener(type,e=>{if(e.target.id==='model')window.__qaGLEvents.push({type,trusted:e.isTrusted,actualLost:e.target.getContext('webgl2').isContextLost()})},true);
 // Exact existing native URL calls, same receiver, argument list, return
 // and native order. Track original Blob identity by WeakMap and actual
 // returned URL; asynchronous source-byte hash observer is not awaited by
 // product, uses original native Blob read/digest, and also supplies the
 // original earlier __qaBlobModules hash receipt without duplicate read.
 const nativeCreate=URL.createObjectURL,nativeRevoke=URL.revokeObjectURL,nativeBlobRead=Blob.prototype.arrayBuffer,nativeBlobDigest=SubtleCrypto.prototype.digest,blobIDs=new WeakMap(),blobURLs=new Map();let blobIdentityIndex=0;
 const blobNativeSource=fn=>Function.prototype.toString.call(fn);
 URL.createObjectURL=function(...args){const u=Reflect.apply(nativeCreate,this,args);try{const blob=args[0],isBlob=blob instanceof Blob;let id=null;if(blob&&(typeof blob==='object'||typeof blob==='function')){if(!blobIDs.has(blob))blobIDs.set(blob,++blobIdentityIndex);id=blobIDs.get(blob)}
  const meta={url:u,blobId:id,originalBlobIdentity:isBlob&&blobIDs.get(blob)===id,blobType:isBlob?blob.type:null,bytes:isBlob?blob.size:null,receiverIsURL:this===URL,argumentCount:args.length,nativeFunction:blobNativeSource(nativeCreate),returnedType:typeof u,stack:chronologyStack()},event={url:u,size:meta.bytes,type:meta.blobType};
  blobURLs.set(u,meta);if(isBlob&&blob.type==='text/javascript')window.__qaBlobModules.push(event);
  blobObserve('blob-create',meta);
  if(isBlob){const read=Reflect.apply(nativeBlobRead,blob,[]);Promise.prototype.then.call(read,buffer=>{const size=buffer.byteLength;return Promise.prototype.then.call(Reflect.apply(nativeBlobDigest,crypto.subtle,['SHA-256',buffer]),digest=>{event.sha256=Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');blobObserve('blob-hash',{url:u,blobId:id,originalBlobIdentity:blobIDs.get(blob)===id,bodyBytes:size,sha256:event.sha256,blobType:blob.type,nativeRead:blobNativeSource(nativeBlobRead),nativeDigest:blobNativeSource(nativeBlobDigest)})})}).catch(err=>blobObserve('blob-hash-error',{url:u,blobId:id,error:String(err)}))}
  }catch(err){blobObserve('blob-observer-error',{url:u,phase:'create/hash observation setup',error:String(err)})}
  return u
 };
 URL.revokeObjectURL=function(...args){const u=args[0];let ret;try{ret=Reflect.apply(nativeRevoke,this,args)}catch(err){blobObserve('blob-revoke-throw',{url:typeof u==='string'?u:null,error:String(err),stack:chronologyStack()});throw err}
  try{const known=typeof u==='string'?blobURLs.get(u):null,x=window.__qaBlobModules.find(q=>q.url===u);if(x)x.revoked=true;blobObserve('blob-revoke',{url:typeof u==='string'?u:null,blobId:known?.blobId??null,receiverIsURL:this===URL,argumentCount:args.length,nativeFunction:blobNativeSource(nativeRevoke),returnedType:typeof ret,stack:chronologyStack()})}catch(err){blobObserve('blob-observer-error',{url:typeof u==='string'?u:null,phase:'revoke observation',error:String(err)})}
  return ret
 };
 if(NO_LOCKS_TOKEN)Object.defineProperty(navigator,'locks',{configurable:true,value:undefined});window.__qaGateLease=GATE_LEASE_TOKEN;window.__qaLeaseCallbacks=[];window.__qaReportPendingLock=false;const lockRequest=LockManager.prototype.request;
 LockManager.prototype.request=function(name,opts,fn){return lockRequest.call(this,name,opts,async lock=>{if(name===K&&lock&&window.__qaGateLease){lifePost('native-lock-offered');await new Promise(resolve=>window.__qaLeaseCallbacks.push(resolve));lifePost('late-lock-callback-enter')}try{return await fn(lock)}finally{if(name===K&&lock&&(window.__qaDepartedObserved||window.__qaReportPendingLock))lifePost('late-lock-callback-return')}})};
 // Actual native dispatch and the original source callback remain intact.
 // Only the source's named listener receives a same-stack transparent
 // registration wrapper; no source invocation outside real dispatch and no
 // extra async boundary, and retain the existing separate passive witness.
 window.__qaStorageAfter=[];window.__qaLifecycle=[];window.__qaDepartedObserved=false;
 const nativeAdd=window.addEventListener.bind(window),lifePost=(kind,extra={})=>{const row={qaKEITHLEY0903:true,kind,path:location.pathname,documentId:qaDocumentId,documentURL:location.href,atMs:performance.now(),timeOrigin:qaTimeOrigin,raw:safeRaw(origGet.call(area,K)),writes:window.__qaWrites,attempts:window.__qaAttempts,canvasHidden:document.querySelector('#model')?.hidden??null,labelsHidden:document.querySelector('#labels')?.hidden??null,timelineHidden:document.querySelector('#timeline-map')?.hidden??null,summaryHidden:document.querySelector('#summary-map')?.hidden??null,sourceStatus:document.querySelector('#source-status')?.textContent??null,authorityText:document.querySelector('#authority')?.textContent??null,...extra};window.__qaLifecycle.push(row);if(window.parent!==window)window.parent.postMessage(row,location.origin);
  if(['exact-source-response-gated','source-gate-release-requested','source-gate-released','source-app-digest-enter','source-app-digest-return','pagehide-after-source'].includes(kind))blobObserve('lifecycle',{kind,sourcePath:extra.path??null,gate:extra.exactSourceGate??null,digest:extra.digest??null,trusted:extra.trusted??null,targetWindow:extra.targetWindow??null,targetDocument:extra.targetDocument??null,currentTargetWindow:extra.currentTargetWindow??null,ready:extra.ready??null,closed:extra.closed??null,sourceAuthority:row.authorityText,writes:row.writes,attempts:row.attempts});
  return row};
 const passiveStorage=e=>{if(e.isTrusted&&e.storageArea===area&&(e.key===K||e.key===null)){const q=window.__qaCaptureStorageState();window.__qaStorageAfter.push({key:e.key,newRaw:safeRaw(e.newValue),oldRaw:safeRaw(e.oldValue),actualRaw:q.raw,writes:q.writes,canvasHidden:q.canvasHidden,chartsHidden:q.chartsHidden,authorityText:q.authorityText,payload:capturedPayload(e),state:q});chronology('passive-after-source-listener',{event:chronologyEvent(e,e.currentTarget),state:q})}};
 const nativeRemove=window.removeEventListener.bind(window),storageListenerWrappers=new WeakMap();
 const captureFlag=opts=>typeof opts==='boolean'?opts:!!opts?.capture;
 function observedStorageListener(fn,opts){const phase=captureFlag(opts);let byPhase=storageListenerWrappers.get(fn);if(!byPhase){byPhase=new Map();storageListenerWrappers.set(fn,byPhase)}if(byPhase.has(phase))return byPhase.get(phase);
  const observed=function(...args){if(!window.__qaTrackStorageChronology)return Reflect.apply(fn,this,args);const e=args[0],call=chronology('source-storage-listener-enter',{event:chronologyEvent(e,this),state:window.__qaCaptureStorageState(),originalName:fn.name,originalSource:Function.prototype.toString.call(fn),registrationCapture:phase});try{const returned=Reflect.apply(fn,this,args);chronology('source-storage-listener-exit',{call,event:chronologyEvent(e,this),state:window.__qaCaptureStorageState(),returnType:typeof returned,thrown:null});return returned}catch(err){chronology('source-storage-listener-exit',{call,event:chronologyEvent(e,this),state:window.__qaCaptureStorageState(),returnType:null,thrown:String(err)});throw err}};
  byPhase.set(phase,observed);return observed
 }
 window.removeEventListener=function(type,fn,opts){const byPhase=type==='storage'&&typeof fn==='function'?storageListenerWrappers.get(fn):null,registered=byPhase?.get(captureFlag(opts))??fn;return nativeRemove(type,registered,opts)};
 window.addEventListener=function(type,fn,opts){const isSource=type==='storage'&&typeof fn==='function'&&fn.name==='handleStorage',registered=isSource?observedStorageListener(fn,opts):fn;const ret=nativeAdd(type,registered,opts);if(isSource)nativeAdd(type,passiveStorage);if(type==='pagehide'&&fn?.name==='handlePageHide'){window.__qaPagehideRegistered=true;nativeAdd(type,e=>{const native=e.isTrusted&&e.currentTarget===window&&(e.target===window||e.target===document);if(native)window.__qaDepartedObserved=true;const diagnostic=window.__keithley0903Inspection?.();lifePost('pagehide-after-source',{trusted:e.isTrusted,currentTargetWindow:e.currentTarget===window,targetWindow:e.target===window,targetDocument:e.target===document,persisted:e.persisted,exactSourceGate:window.__qaExactSourceGateSnapshot?.()??null,ready:diagnostic?.ready??false,closed:diagnostic?.authority?.closed??null,writer:diagnostic?.authority?.writer??null,lease:diagnostic?.authority?.lease??null,unknown:diagnostic?.authority?.session?.unknown??null});if(native){for(const release of window.__qaLeaseCallbacks.splice(0))release();for(const release of window.__qaSourceGates.splice(0))release()}})}return ret};
 // Only the exact native Response from the one named original source fetch
 // is marked. Return that same Response to the source. Hold the original
 // native arrayBuffer result AFTER body completion, before fetchExact can
 // receive/digest it. No clone, replacement Response, duplicate fetch or
 // byte substitution; separate QA digest calls original native method.
 window.__qaSourceGates=[];const gatePath=SOURCE_GATE_TOKEN,nativeFetch=window.fetch,nativeBody=Response.prototype.arrayBuffer,nativeDigest=SubtleCrypto.prototype.digest;
 const gatedResponses=new WeakMap(),gatedBuffers=new WeakMap();let gateInfo=null;
 const snapshotGate=()=>gateInfo?{...gateInfo,appDigests:gateInfo.appDigests.map(q=>({...q}))}:null;window.__qaExactSourceGateSnapshot=snapshotGate;
 const hexDigest=b=>Array.from(new Uint8Array(b),v=>v.toString(16).padStart(2,'0')).join('');
 // For the two surviving teaching-storage gates and genuine departing
 // teaching document, observe the six other exact source native promises
 // without replacing them or adding an awaited continuation to the source.
 // This lets the actual evidence prove all seven original digests completed,
 // not only the deliberately delayed session buffer.
 const passiveTeaching=gatePath==='/equipment/09-03/solver.mjs',teachingSidePaths=new Set(SOURCE_TEACHING_SIDE_TOKEN),sideResponses=new WeakMap(),sideBuffers=new WeakMap(),sideSeen=new Map();
 const sideObserve=(event,row,detail={})=>blobObserve(event,{sourcePath:row.path,...detail});
 const sideError=(phase,row,error)=>sideObserve('teaching-side-observer-error',row,{phase,error:String(error)});
 function observeTeachingFetch(pending,u,options,receiver){
  if(!passiveTeaching||u.origin!==location.origin||u.search||!teachingSidePaths.has(u.pathname))return;
  const row={path:u.pathname,fetchStack:chronologyStack(),bodyCalls:0,digestCalls:0};const duplicate=sideSeen.has(row.path);sideSeen.set(row.path,row);
  Promise.prototype.then.call(pending,r=>{try{sideResponses.set(r,row);sideObserve('teaching-side-fetch',row,{duplicate,requestURL:u.href,responseURL:r.url,status:r.status,ok:r.ok,cacheControl:r.headers.get('cache-control'),contentLength:r.headers.get('content-length'),contentType:r.headers.get('content-type'),contentEncoding:r.headers.get('content-encoding'),location:r.headers.get('location'),responseRedirected:r.redirected,responseType:r.type,requestNoStore:options?.cache==='no-store',nativeFetchSource:blobNativeSource(nativeFetch),originalNativePromiseReturned:true,originalResponseIdentity:true,receiverWindow:receiver===window,receiverUndefined:receiver===undefined,stack:row.fetchStack})}catch(err){sideError('fetch-fulfillment',row,err)}},err=>sideError('native-fetch-rejected',row,err))
 }
 function observeTeachingBody(response,args,row){
  row.bodyCalls++;const stack=chronologyStack(),pending=Reflect.apply(nativeBody,response,args);
  Promise.prototype.then.call(pending,buffer=>{try{sideBuffers.set(buffer,row);sideObserve('teaching-side-body',row,{calls:row.bodyCalls,argumentCount:args.length,sameOriginalResponse:sideResponses.get(response)===row,bodyUsed:response.bodyUsed,bufferType:buffer instanceof ArrayBuffer,bytes:buffer.byteLength,nativeBodySource:blobNativeSource(nativeBody),originalNativePromiseReturned:true,stack})}catch(err){sideError('body-fulfillment',row,err)}},err=>sideError('native-body-rejected',row,err));return pending
 }
 function observeTeachingDigest(receiver,args,row){
  row.digestCalls++;const stack=chronologyStack(),d={calls:row.digestCalls,algorithm:args[0],argumentCount:args.length,sameOriginalBuffer:sideBuffers.get(args[1])===row,bytes:args[1].byteLength,receiverIsSubtle:receiver===crypto.subtle,nativeDigestSource:blobNativeSource(nativeDigest),originalNativePromiseReturned:true,stack},pending=Reflect.apply(nativeDigest,receiver,args);
  sideObserve('teaching-side-digest-enter',row,d);
  Promise.prototype.then.call(pending,output=>{try{sideObserve('teaching-side-digest-return',row,{...d,sha256:hexDigest(output)})}catch(err){sideError('digest-fulfillment',row,err)}},err=>sideError('native-digest-rejected',row,err));return pending
 }
 if(gatePath){
  window.fetch=function(input,options){const u=new URL(typeof input==='string'?input:input.url,location.href),pending=Reflect.apply(nativeFetch,this,arguments);if(u.origin!==location.origin||u.pathname!==gatePath||u.search){observeTeachingFetch(pending,u,options,this);return pending;}
   return Promise.prototype.then.call(pending,r=>{if(gateInfo)throw Error('Unexpected second named native source Response');gateInfo={path:u.pathname,requestedURL:u.href,responseURL:r.url,status:r.status,ok:r.ok,cacheControl:r.headers.get('cache-control'),contentLength:r.headers.get('content-length'),contentType:r.headers.get('content-type'),contentEncoding:r.headers.get('content-encoding'),location:r.headers.get('location'),responseRedirected:r.redirected,responseType:r.type,requestNoStore:options?.cache==='no-store',responseIdentity:'exact native Response WeakMap',nativeFetchSource:Function.prototype.toString.call(nativeFetch),nativeBodySource:Function.prototype.toString.call(nativeBody),nativeDigestSource:Function.prototype.toString.call(nativeDigest),bodyCalls:0,appDigests:[],releaseRequested:false,released:false};gatedResponses.set(r,gateInfo);return r})
  };
  Response.prototype.arrayBuffer=function(...args){const q=gatedResponses.get(this);if(!q){const side=sideResponses.get(this);return side?observeTeachingBody(this,args,side):Reflect.apply(nativeBody,this,args)};q.bodyCalls++;q.bodyReceiverSame=gatedResponses.get(this)===q;q.bodyArgumentCount=args.length;q.bodyStack=chronologyStack();if(q.bodyCalls!==1)throw Error('Unexpected second native Response.arrayBuffer call');const output=Reflect.apply(nativeBody,this,args),response=this;
   return Promise.prototype.then.call(output,async buffer=>{q.bufferID='native-original-arraybuffer-1';q.bufferType=buffer instanceof ArrayBuffer;q.bytes=buffer.byteLength;q.bodyUsed=response.bodyUsed;q.nativeBodyFulfilled=true;gatedBuffers.set(buffer,q);q.sha256=hexDigest(await Reflect.apply(nativeDigest,crypto.subtle,['SHA-256',buffer]));
    await new Promise(resolve=>{window.__qaSourceGates.push(()=>{q.releaseRequested=true;lifePost('source-gate-release-requested',{path:q.path,exactSourceGate:snapshotGate()});resolve()});lifePost('exact-source-response-gated',{path:q.path,status:q.status,exactSourceGate:snapshotGate()})});q.released=true;lifePost('source-gate-released',{path:q.path,exactSourceGate:snapshotGate()});return buffer
   })
  };
  SubtleCrypto.prototype.digest=function(algorithm,buffer){const q=gatedBuffers.get(buffer);if(!q){const side=sideBuffers.get(buffer);return side?observeTeachingDigest(this,arguments,side):Reflect.apply(nativeDigest,this,arguments)};const d={order:q.appDigests.length+1,algorithm,receiverIsSubtle:this===crypto.subtle,argumentCount:arguments.length,sameOriginalBuffer:gatedBuffers.get(buffer)===q,bytes:buffer.byteLength,afterRelease:q.released,stack:chronologyStack(),returned:false,sha256:null};q.appDigests.push(d);lifePost('source-app-digest-enter',{path:q.path,digest:{...d}});const pending=Reflect.apply(nativeDigest,this,arguments);return Promise.prototype.then.call(pending,result=>{d.returned=true;d.sha256=hexDigest(result);lifePost('source-app-digest-return',{path:q.path,digest:{...d}});return result})
  }
 }
 const nativeRAF=window.requestAnimationFrame.bind(window);
 window.requestAnimationFrame=fn=>{const source=Function.prototype.toString.call(fn);
 const theme=window.__qaTrackRenderWitness&&source.includes('renderer.render(...last)')&&source.includes('canvas.isConnected')&&source.includes('getScissorTest'),w=theme?{id:++window.__qaThemeCallbackID,source,scheduledSequence:window.__qaRenderSequence,ran:false}:null;if(w)window.__qaThemeRAF.push(w);
 return nativeRAF(ts=>{const previous=window.__qaActiveThemeCallback;if(w){w.sequenceBefore=window.__qaRenderSequence;w.rawBefore=safeRaw(origGet.call(area,K));w.ran=true;window.__qaActiveThemeCallback=w.id}try{return fn(ts)}finally{if(w){w.sequenceAfter=window.__qaRenderSequence;w.rawAfter=safeRaw(origGet.call(area,K));window.__qaActiveThemeCallback=previous}}})};
 // Observe only the exact existing station native timer. No other callback
 // is wrapped; this records the same native task, never adds a task or
 // invokes the product getter/render itself.
 window.__qaTrackStationThemeTimer=false;window.__qaStationThemeTimers=[];window.__qaStationThemeNotices=[];window.__qaStationThemeAttributes=[];
 let qaThemeObserver=null;
 window.__qaObserveStationThemeAttributes=()=>{if(qaThemeObserver)return;qaThemeObserver=new MutationObserver(records=>{if(window.__qaTrackStationThemeTimer)for(const r of records)window.__qaStationThemeAttributes.push({attribute:r.attributeName,oldValue:r.oldValue,latest:document.documentElement.dataset.theme??null,targetRoot:r.target===document.documentElement,at:performance.now()})});qaThemeObserver.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme'],attributeOldValue:true})};
 const nativeTimeout=window.setTimeout,nativeClearTimeout=window.clearTimeout,stationTimers=new Map();
 const timerState=()=>{const q=window.__qaCaptureStorageState(),f=window.__qaActualFrame,m=window.__qaMonitorFrames;
  return {...q,theme:document.documentElement.dataset.theme??null,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,modelBackground:f?.scene?.background?.isColor?'#'+f.scene.background.getHexString():null,chartBackgrounds:['timeline-map','summary-map'].map(k=>m[k]?.background??null),chartSequences:['timeline-map','summary-map'].map(k=>m[k]?.sequence??null),chartSequence:window.__qaMonitorSeq}};
 for(const type of ['bts:themechange','bts:viewer-theme'])nativeAdd(type,e=>{if(window.__qaTrackStationThemeTimer)window.__qaStationThemeNotices.push({type:e.type,theme:document.documentElement.dataset.theme,at:performance.now(),trusted:e.isTrusted})});
 window.setTimeout=function(fn,delay,...args){
  const src=typeof fn==='function'?Function.prototype.toString.call(fn):'';
  if(!window.__qaTrackStationThemeTimer||src!=='()=>{if(themeTask!==task)return;themeTask=null;if(themeNotificationsRetired||departed||!scene||!grid||!graphicsOK()||ctrl?.view().session.unknown)return;setTheme()}')return Reflect.apply(nativeTimeout,this,arguments);
  const row={source:src,delay,at:performance.now(),scheduled:timerState(),ran:false,cancelled:false,completed:false,registrationStack:chronologyStack(),registrationReceiverWindow:this===window,registrationArgumentCount:arguments.length,nativeScheduleSource:Function.prototype.toString.call(nativeTimeout)};window.__qaStationThemeTimers.push(row);
  const id=Reflect.apply(nativeTimeout,this,[function(...fargs){row.ran=true;row.runAt=performance.now();row.callbackReceiverWindow=this===window;row.callbackArgumentCount=fargs.length;row.before=timerState();stationTimers.delete(id);chronology('station-theme-timer-enter',{timerID:id,state:row.before});try{return Reflect.apply(fn,this,fargs)}finally{row.completed=true;row.after=timerState();row.endAt=performance.now();chronology('station-theme-timer-exit',{timerID:id,state:row.after})}},delay,...args]);row.timerID=id;stationTimers.set(id,row);chronology('station-theme-timer-scheduled',{timerID:id,state:row.scheduled,source:src});return id
 };
 window.clearTimeout=function(id){const row=stationTimers.get(id);if(row){row.cancelled=true;row.cancelAt=performance.now();row.cancel=timerState();row.cancelStack=chronologyStack();row.cancelReceiverWindow=this===window;row.cancelArgumentCount=arguments.length;row.nativeCancelSource=Function.prototype.toString.call(nativeClearTimeout);stationTimers.delete(id);chronology('station-theme-timer-cancelled',{timerID:id,state:row.cancel})}return Reflect.apply(nativeClearTimeout,this,arguments)};
 if(DENY_ACCESSOR_START_TOKEN)Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('QA initial global storage accessor denial')}});
 })()""".replace("DENY_ACCESSOR_START_TOKEN","true" if deny_accessor_start else "false").replace("DENY_START_TOKEN","true" if deny_start else "false").replace("GATE_LEASE_TOKEN","true" if gate_lease else "false").replace("NO_LOCKS_TOKEN","true" if no_locks else "false").replace("SOURCE_GATE_TOKEN",json.dumps(source_gate)).replace("SOURCE_TEACHING_SIDE_TOKEN",json.dumps([SOURCES[k][0] for k in ["archive","waveform","reference","verification","interactions","geometryEvidence"]])))
 return c
def page_new(c):p=c.new_page();monitor(p);return p
def close_page(p):
 if not p.is_closed():
  NATIVE.flush(p);p.close()
def close_context(c):
 for pp in c.pages:
  if not pp.is_closed():NATIVE.flush(pp)
 c.close()
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 safe_wait(p,'()=>window.__keithley0903Inspection?.().ready===true && !!window.__keithley0903Inspection().authority',timeout=45000)
 if writer:safe_wait(p,'()=>window.__keithley0903Inspection().authority.writer===true',timeout=45000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True):
 settle(p);before=session_raw(p);click(p,sel);settle(p);after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
def set_view(p,name):
 click(p,'[data-view="'+name+'"]');p.locator('#model').scroll_into_view_if_needed();safe_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def retain(p,name):
 raw=session_raw(p);assert raw is not None;f=args.out/('operator-'+name+'.json');f.write_bytes(raw.encode());row={'name':name,'file':f.name,'sha256':sha(f.read_bytes()),'revision':json.loads(raw)['snapshot']['revision']};browser_index['operator'].append(row);result['rawRecords'].append(row);save();return raw,f.name
def download(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);body=f.read_bytes();NATIVE.retain_download(p,d.value,f.name,body);return body
FORENSIC_UNITS=[120,0,55296,13,10]
FORENSIC_BYTES=bytes.fromhex('7800000000d80d000a00')
FORENSIC_SHA='e8433d464a8ca56235e740edb56a3d347879067db902ba8a76e4de67afb3c576'
def units_encoding(units):
 if not isinstance(units,list) or any(type(v) is not int or not 0<=v<=65535 for v in units):raise ValueError('Not exact UTF-16 code units')
 return b''.join(v.to_bytes(2,'little') for v in units)
def unit_observation(p,authority=False):
 # Numeric UTF-16 code units inside the browser, not driver string transport.
 obs=safe_eval(p,"""a=>{const measure=v=>v===null?null:{length:v.length,units:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))};return {storage:measure(window.__qaPeek(a[0])),authority:a[1]?measure(window.__keithley0903Inspection().authority.session.raw):undefined}}""",[KEY,authority])
 for k in ['storage','authority']:
  if obs.get(k) is not None:
   v=obs[k];binary=units_encoding(v['units']);v['byteLength']=len(binary);v['hex']=binary.hex();v['sha256']=sha(binary)
 return obs
def exact_forensic(obs,authority=False):
 expected={'length':5,'units':FORENSIC_UNITS,'byteLength':10,'hex':FORENSIC_BYTES.hex(),'sha256':FORENSIC_SHA}
 def same(v):
  return isinstance(v,dict) and type(v.get('length')) is int and type(v.get('byteLength')) is int and v==expected and units_encoding(v['units'])==FORENSIC_BYTES
 return same(obs.get('storage')) and (not authority or same(obs.get('authority')))
def transport_diagnostic(p):
 return {'policy':'Malformed sentinel observed only as numeric UTF-16 units before any driver transport; no raw string requested.'}
def forensic_authority(p):
 # Sanitize the actual exact malformed raw in the page, before any driver
 # transport. Preserve all other authority/session fields and a numeric
 # raw witness; an unexpected raw is a hard QA failure, not hidden.
 return safe_eval(p,"""()=>{const a=window.__keithley0903Inspection().authority,s=a.session,raw=s.raw;if(raw!==String.fromCharCode(120,0,55296,13,10))throw Error('Malformed repair authority raw differs from exact code-unit sentinel');return {...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}}}""")
def forensic_flags(p):
 return safe_eval(p,"""()=>{const a=window.__keithley0903Inspection().authority,s=a.session;return {writer:a.writer,invalid:s.invalid,rawKnown:s.rawKnown,unknown:s.unknown,oversize:s.oversize}}""")
def file_checkpoint(p,live=True,forensic=False):
 numeric=unit_observation(p,authority=live) if forensic else None
 malformed=forensic and exact_forensic(numeric)
 # Do not require even a successful Python raw-string transport for this
 # exact malformed fixture. Store separate diagnostic code points/bytes.
 raw=None if malformed else session_raw(p)
 row={'raw':raw,'writes':counts(p)['writes'],'consent':p.locator('#replace-confirm').is_checked(),'consentDisabled':p.locator('#replace-confirm').is_disabled(),'chooseDisabled':p.locator('#choose-import').is_disabled(),'status':safe_text(p.locator('#action-status')),'eventCount':safe_eval(p,'window.__qaImportEvents.length'),'consentEvents':safe_eval(p,'window.__qaConsentEvents.length')}
 # Never call the authority/projection diagnostic between an external
 # raw drift and the pending actual native file event.
 if live:row['authority']=forensic_authority(p) if malformed else diag(p)['authority']
 if forensic:row['numericRaw']=numeric
 if malformed:row['rawTransportOmittedForExactNumericWitness']=True;row['transportDiagnostic']=transport_diagnostic(p)
 return row
def file_raw_match(row,event,prior,expected):
 # Only the explicitly named malformed repair uses code units. The browser
 # must have actually observed exactly that five-unit invalid raw. All
 # ordinary canonical raw strings retain exact prior event equality.
 if not row['forensicRepair']:return event==dict(expected,raw=prior['raw'])
 return exact_forensic(prior['numericRaw']) and event.get('forensicUnits')==FORENSIC_UNITS and units_encoding(event['forensicUnits'])==FORENSIC_BYTES and event==dict(expected,raw=None,rawTransportOmittedForExactNumericWitness=True,forensicUnits=FORENSIC_UNITS)
def file_event_proof(row,trusted):
 prior=row['preselection'];events=row['events'];want={'name':row['filename'],'size':row['size'],'type':'application/json','sha256':row['sha256'],'error':None}
 return len(events)==2 and all(file_raw_match(row,e,prior,{'type':type,'trusted':trusted,'writes':prior['writes'],'confirmed':True,'files':[want]}) for type,e in zip(['input','change'],events))
def file_attempt(p,name,body,mode,expected=True,drift=None,target_raw=None):
 forensic=name=='known-invalid-repair';before=file_checkpoint(p,forensic=forensic);filename=name+'.json';f=args.out/'uploads'/filename;f.parent.mkdir(exist_ok=True);f.write_bytes(body);assert f.read_bytes()==body
 row={'mode':mode,'filename':filename,'file':str(f.relative_to(args.out)),'size':len(body),'sha256':sha(body),'before':before,'forensicRepair':forensic};result.setdefault('nativeImportEvidence',[]).append(row);save()
 if forensic:ck('actual malformed repair starts from exact current authority and storage units',exact_forensic(before['numericRaw'],authority=True) and before['authority']['session']['invalid'] and before['authority']['session']['rawKnown'] and not before['authority']['session']['unknown'] and before['authority']['session']['raw'] is None and before['authority']['session']['rawTransportOmittedForExactNumericWitness'] is True and before['authority']['session']['forensicUnits']==FORENSIC_UNITS and before['authority']['writer'] and before['writes']==0)
 try:
  checkbox=p.locator('#replace-confirm')
  # The refused synthetic file can leave DOM checked, though consent was
  # cancelled. Obtain a fresh actual operator change, never assign checked.
  if checkbox.is_checked():checkbox.uncheck(timeout=15000)
  checkbox.check(timeout=15000)
  row['consented']=file_checkpoint(p,False,forensic=forensic)
  row['consentChanges']=safe_eval(p,'n=>window.__qaConsentEvents.slice(n)',before['consentEvents']);save()
  expected_flags=([False] if before['consent'] else [])+[True]
  expected_changes=[{'type':kind,'trusted':True,'checked':value,'writes':before['writes']} for value in expected_flags for kind in ['input','change']]
  same_consent=len(row['consentChanges'])==len(expected_changes) and all(file_raw_match(row,e,before,x) for e,x in zip(row['consentChanges'],expected_changes))
  same_raw=exact_forensic(row['consented']['numericRaw']) if forensic else row['consented']['raw']==before['raw']
  ck('actual trusted fresh file confirmation '+name,same_consent and row['consented']['consent'] and not row['consented']['chooseDisabled'] and same_raw and row['consented']['writes']==before['writes'])
  with p.expect_file_chooser(timeout=15000) as chooser:click(p,'#choose-import')
  if drift is not None:safe_eval(p,'x=>window.__qaExternalSet(x[0],x[1])',[KEY,drift])
  row['preselection']=file_checkpoint(p,False,forensic=forensic);save()
  if mode=='synthetic negative':
   # The old exact buffer route invokes injected synthetic input/change.
   # Deliberately run that old API as a negative, never a positive.
   chooser.value.set_files({'name':filename,'mimeType':'application/json','buffer':body})
  else:
   # Existing on-disk fixture via local-path Chromium CDP file chooser.
   # Trust is not assumed: both real event objects and bytes must match.
   chooser.value.set_files(str(f.resolve()))
  safe_wait(p,'n=>{const e=window.__qaImportEvents.slice(n);return e.length>=2&&e.every(x=>x.files.every(f=>f.sha256||f.error))}',arg=before['eventCount'],timeout=15000)
  row['events']=safe_eval(p,'n=>window.__qaImportEvents.slice(n)',before['eventCount']);save()
  ck('actual file input/change trust and exact File bytes '+name,file_event_proof(row,mode!='synthetic negative'))
  if mode=='valid native' and expected:safe_wait(p,'a=>window.__qaPeek(a[0])===a[1]&&!document.querySelector("#replace-confirm").checked&&document.querySelector("#action-status").textContent==="Exact validated virtual session restored."',arg=[KEY,target_raw if target_raw is not None else body.decode()],timeout=25000)
  elif mode=='stale native':
   # Observe product completion through passive DOM before a live diagnostic
   # could itself revoke the stale authority. No allow-list/timeout waiver.
   safe_wait(p,'old=>!document.querySelector("#replace-confirm").checked&&document.querySelector("#action-status").textContent!==old&&document.querySelector("#action-status").textContent!=="Exact validated virtual session restored."',arg=row['preselection']['status'],timeout=15000)
  elif mode=='valid native':safe_wait(p,'()=>!document.querySelector("#replace-confirm").checked',timeout=15000)
 finally:
  row['events']=safe_eval(p,'n=>window.__qaImportEvents.slice(n)',before['eventCount'])
  row['postPassive']=file_checkpoint(p,False,forensic=forensic);save()
  row['after']=file_checkpoint(p,forensic=forensic);save()
 return row
def import_bytes(p,name,body,expected=True,target_raw=None):
 row=file_attempt(p,name,body,'valid native',expected=expected,target_raw=target_raw);b=row['before'];a=row['after'];target=target_raw if target_raw is not None else body.decode()
 ck('trusted actual session archive selection '+name,(a['raw']==target) if expected else a['raw']==b['raw'])
 if expected:ck('actual native import exact one canonical write and live projection '+name,a['writes']==b['writes']+1 and a['authority']['session']['raw']==target and a['authority']['session']['snapshot']==json.loads(target)['snapshot'] and a['authority']['writer'] and not a['consent'] and a['status']=='Exact validated virtual session restored.')
 if name=='known-invalid-repair' and expected:
  e=body.decode().encode('utf-16le','surrogatepass');units=[int.from_bytes(e[i:i+2],'little') for i in range(0,len(e),2)];want={'length':len(units),'units':units,'byteLength':len(e),'hex':e.hex(),'sha256':sha(e)}
  ck('actual explicit repair replaces malformed raw with exact valid storage and authority code units',a['numericRaw']['storage']==a['numericRaw']['authority']==want and a['raw']==body.decode() and a['writes']==b['writes']+1)
 return a['raw']
def synthetic_file_negative(p,body):
 row=file_attempt(p,'synthetic-empty',body,'synthetic negative');b=row['before'];a=row['after']
 ck('actual original synthetic file payload refuses canonical write',a['raw']==b['raw'] and a['writes']==b['writes'] and a['authority']['session']['snapshot']==b['authority']['session']['snapshot'] and a['authority']['writer'] and row['preselection']['raw']==b['raw'] and row['preselection']['writes']==b['writes'])
def unknown(p):
 d=diag(p);return d['authority']['session']['unknown'] and not d['authority']['writer'] and d['authority']['session']['raw'] is None and d['authority']['session']['snapshot'] is None and not d['poseVisible'] and d['actual'] is None and not d['maps']['visible'] and all(p.locator('#'+k).is_hidden() for k in ['model','timeline-map','summary-map','labels']) and all(p.locator('#'+k).is_disabled() for k in ['report-json','export-raw','export-forensic','lease']) and d['lastRay'] is None and d['lastAction'] is None and d['displayProof'] is None
def unlock(p):safe_wait(p,'async k=>!(await navigator.locks.query()).held.some(x=>x.name===k)',arg=KEY,timeout=15000)
def lose(p):
 safe_eval(p,"""()=>{const gl=document.querySelector('#model').getContext('webgl2'),e=gl.getExtension('WEBGL_lose_context');if(!e)throw Error('Actual loss extension missing');window.__qaLoss=e;e.loseContext()}""")
 safe_wait(p,'()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__keithley0903Inspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 safe_eval(p,'()=>window.__qaLoss.restoreContext()')
 safe_wait(p,'()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:safe_wait(p,'()=>window.__keithley0903Inspection().authority.healthy',timeout=15000)
 else:safe_wait(p,'()=>window.__keithley0903Inspection().authority.session.unknown',timeout=15000)
def wait_writer(p):safe_wait(p,'()=>window.__keithley0903Inspection().authority.writer',timeout=20000)
def wait_peer(p):safe_wait(p,'()=>window.__keithley0903Inspection().authority.healthy&&!window.__keithley0903Inspection().authority.waiting',timeout=20000)
def source_bytes(page,url,expected):
 parsed=urlsplit(url);assert url.startswith('/') and not url.startswith('//') and not parsed.scheme and not parsed.netloc
 responses=response_objects.get((page,origin+url),[]);assert responses,'Required exact response absent: '+url
 resp=responses[-1];body=resp.body()
 with urlopen(origin+url) as r:refetch=r.read();status=r.status;refetch_url=r.geturl();refetch_cache=r.headers.get('Cache-Control')
 disk=(args.public/urlsplit(url).path.lstrip('/')).read_bytes()
 row={'url':resp.url,'status':resp.status,'refetchStatus':status,'refetchURL':refetch_url,'actualCacheControl':resp.headers.get('cache-control'),'refetchCacheControl':refetch_cache,'browserBytes':len(body),'browserSHA256':sha(body),'refetchSHA256':sha(refetch),'diskSHA256':sha(disk)}
 result.setdefault('resourceIdentity',[]).append(row);save();ck('actual browser/refetch/disk resource exact '+url,resp.status==200 and status==200 and resp.url==refetch_url==origin+url and resp.headers.get('cache-control')==refetch_cache=='no-store' and body==refetch==disk==expected)
 return body
def exact_attached_source(x,ident):
 return x['sceneUUID']==ident['sceneUUID'] and x['cameraUUID']==ident['cameraUUID'] and x['sourceUUID']==ident['sourceUUID']
def reset_theme_witness(p):
 safe_eval(p,'()=>{window.__qaTrackRenderWitness=true;window.__qaRenderWitnesses=[];window.__qaBoundaryWitnesses=[];window.__qaThemeRAF=[];window.__qaThemeDrift=null}')
def wait_actual_theme_callback(p):
 safe_wait(p,'()=>window.__qaThemeRAF.some(w=>w.ran&&Number.isInteger(w.sequenceAfter))',timeout=15000)
 safe_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def theme_observation(p):
 # No own product getter; the actual browser wrapper, native callback and
 # real scene/canvas/DOM observations are evidence before diagnosis.
 return safe_eval(p,"""async k=>{const f=window.__qaActualFrame,src=f?.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),q=id=>document.querySelector(id);return {drift:window.__qaThemeDrift,witnesses:window.__qaRenderWitnesses,boundary:window.__qaBoundaryWitnesses,callbacks:window.__qaThemeRAF,afterSequence:window.__qaRenderSequence,raw:window.__qaPeek(k),writes:window.__qaWrites,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),passive:{sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:src?.uuid??null,sourceVisible:!!src?.visible,canvasVisible:!q('#model').hidden,labelsVisible:!q('#labels').hidden,sliceVisible:!q('#timeline-map').hidden,monitorVisible:!q('#summary-map').hidden,reportDisabled:q('#report-json').disabled,rawExportDisabled:q('#export-raw').disabled,rows:0,nodes:0,edits:0,theme:document.documentElement.dataset.theme}}}""",KEY)
def callback_exact_source(cb):
 return cb['ran'] and isinstance(cb['id'],int) and cb['id']>0 and all(fragment in cb['source'] for fragment in ['renderer.render(...last)','canvas.isConnected','getScissorTest'])
def healthy_theme_pairs(obs,ident,raw,writes):
 pairs=[]
 for cb in obs['callbacks']:
  if not callback_exact_source(cb) or cb['rawBefore']!=raw or cb['rawAfter']!=raw or cb['sequenceAfter']!=cb['sequenceBefore']+1:continue
  bounds=[b for b in obs['boundary'] if b['callbackId']==cb['id']]
  actual=[v for v in obs['witnesses'] if v['callbackId']==cb['id']]
  if len(bounds)!=1 or len(actual)!=1:continue
  b=bounds[0];v=actual[0];x=b['before'];y=b['after']
  if b['receiverIsRenderer'] and b['returned'] is True and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and v['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sourceVisible'] and z['canvasVisible'] and z['boundIDs']==ident['boundIDs'] for z in [x,y,v]) and x['sameScene'] and x['sameCamera'] and y['sameScene'] and y['sameCamera'] and x['writes']==y['writes']==writes and y['reads']==x['reads']+1:pairs.append({'callback':cb,'boundary':b,'underlying':v})
 return pairs
def stale_theme_pairs(obs,ident,raw,writes):
 pairs=[];drift=obs['drift']
 for cb in obs['callbacks']:
  if not callback_exact_source(cb) or cb['scheduledSequence']>drift['sequence'] or cb['sequenceBefore']<drift['sequence'] or cb['sequenceAfter']!=cb['sequenceBefore'] or cb['rawBefore']!=raw or cb['rawAfter']!=raw:continue
  bounds=[b for b in obs['boundary'] if b['callbackId']==cb['id']]
  actual=[v for v in obs['witnesses'] if v['callbackId']==cb['id']]
  if len(bounds)!=1 or actual:continue
  b=bounds[0];x=b['before'];y=b['after']
  if b['receiverIsRenderer'] and b['returned'] is False and b['thrown'] is None and x['sequence']==cb['sequenceBefore'] and y['sequence']==cb['sequenceAfter'] and all(exact_attached_source(z,ident) and z['raw']==raw and z['sameScene'] and z['sameCamera'] and z['writes']==writes for z in [x,y]) and x['sourceVisible'] and x['canvasVisible'] and x['boundIDs']==ident['boundIDs'] and y['reads']==x['reads']+1 and not any(y[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']):pairs.append({'callback':cb,'boundary':b})
 return pairs

def settle(p):
 safe_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def rect_full(r,v):
 return r['x']>=0 and r['y']>=0 and r['x']+r['width']<=v[0] and r['y']+r['height']<=v[1]
def layout(p,selector='#model'):
 return safe_eval(p,"""sel=>{const r=document.querySelector(sel).getBoundingClientRect(),c=document.querySelector('#model').getBoundingClientRect(),b=document.querySelector('#metric-bar i').getBoundingClientRect();return {rootWidth:document.documentElement.clientWidth,rootScroll:document.documentElement.scrollWidth,bodyScroll:document.body.scrollWidth,scrollX,scrollY,dpr:devicePixelRatio,viewport:[innerWidth,innerHeight],focus:document.body.dataset.modelFocus==='true',rect:{x:r.x,y:r.y,width:r.width,height:r.height},canvas:{x:c.x,y:c.y,width:c.width,height:c.height},barWidth:b.width}}""",selector)
def capture(p,name,selector='#model',prepare=True,full=True):
 row={'file':name,'selector':selector,'before':layout(p,selector),'cameraBefore':diag(p)['camera'],'rawBefore':session_raw(p),'writesBefore':counts(p)['writes']}
 try:
  if prepare:safe_locator_eval(p.locator(selector),"e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})")
  safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p);row['layout']=layout(p,selector);row['cameraAfter']=diag(p)['camera'];row['rawAfter']=session_raw(p);row['writesAfter']=counts(p)['writes']
  path=args.out/name;p.screenshot(path=str(path),timeout=20000,animations='disabled')
  with Image.open(path) as integrity:integrity.verify()
  with Image.open(path) as im:
   row.update(format=im.format,width=im.width,height=im.height,sha256=sha(path.read_bytes()))
   if full:
    r=row['layout']['rect'];crop=im.crop((math.ceil(r['x']),math.ceil(r['y']),math.floor(r['x']+r['width']),math.floor(r['y']+r['height']))).convert('RGB')
    colors=crop.getcolors(crop.width*crop.height);row['composedCrop']={'width':crop.width,'height':crop.height,'distinctColors':len(colors),'mostFrequent':max(n for n,_ in colors),'pixels':crop.width*crop.height}
  result['screens'].append(row);save()
  L=row['layout'];immutable=row['format']=='PNG' and [row['width'],row['height']]==L['viewport'] and L['dpr']==1 and L['rootWidth']==L['rootScroll'] and L['bodyScroll']<=L['rootWidth'] and L['scrollX']==0 and row['cameraBefore']==row['cameraAfter'] and row['rawBefore']==row['rawAfter'] and row['writesBefore']==row['writesAfter']
  visibility=(not full or rect_full(L['rect'],L['viewport']) and row['composedCrop']['distinctColors']>12 and row['composedCrop']['mostFrequent']<row['composedCrop']['pixels']*.995)
  if name.removesuffix('.png') in CHART_NAMES:
   assert full and selector in ['#timeline-map','#summary-map'] and name.removesuffix('.png').endswith('-'+selector[1:].removesuffix('-map'))
   ck('actual chart composed PNG viewport and immutable capture '+name,immutable)
   visual_ck('actual native composed '+name,immutable and visibility)
  else:ck('actual native composed '+name,immutable and visibility)
  return row
 except Exception as e:result['captureFailures'].append({'file':name,'error':str(e),'partial':row});save();raise
def storage_passive(p):
 return safe_eval(p,"""async k=>({state:window.__qaCaptureStorageState(),events:window.__qaEvents,after:window.__qaStorageAfter,aba:window.__qaABAProof,life:window.__qaLifecycle,chronology:window.__qaStorageChronology.slice(),chronologyArmed:window.__qaTrackStorageChronology,stationThemeTimers:window.__qaStationThemeTimers,stationThemeNotices:window.__qaStationThemeNotices,stationThemeAttributes:window.__qaStationThemeAttributes,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),sourceGates:window.__qaSourceGates.length,pendingOffers:window.__qaLeaseCallbacks.length})""",KEY)

def state_withdrawn(q):
 return q['canvasHidden'] and q['labelsHidden'] and q['chartsHidden'] and not q['sourceVisible'] and q['reportDisabled'] and q['rawExportDisabled'] and q['leaseDisabled'] and 'Fault' in q['authorityText'] and q['revisionText']=='—'

def controlled_storage_chronology(row):
 # Reconstruct exact observed intervals without deciding that any interleaved
 # read/draw is acceptable. The existing strict zero compound still gates.
 immediate=row['immediate'];trace=immediate['chronology'];proof=immediate['aba'][0];after=row['matchingAfter'];payload=after['payload']
 report={'phase':row['phase'],'kind':row['kind'],'fontGate':row['actualFontGate'],'count':len(trace),'operands':{},'matched':{},'intervals':{},'complete':False}
 checks=report['operands'];matched=report['matched'];names=['qa-capture-before-restore','qa-capture-after-restore','source-storage-listener-enter','source-storage-listener-exit','passive-after-source-listener']
 checks['armed']=immediate['chronologyArmed'] is True
 checks['ordered']=bool(trace) and all(type(q['index']) is int and isinstance(q['timeMs'],(int,float)) and math.isfinite(q['timeMs']) and (q['theme'] is None or isinstance(q['theme'],str)) and q['fontStatus'] in ['loading','loaded',None] for q in trace) and all(a['index']<b['index'] and a['timeMs']<=b['timeMs'] for a,b in zip(trace,trace[1:]))
 for name in names:matched[name]=[q for q in trace if q['kind']==name and q.get('event',{}).get('payload')==payload]
 checks['oneNativeEvent']=all(len(matched[name])==1 for name in names)
 if not checks['oneNativeEvent']:return report
 before,restored,enter,exit,passive=[matched[name][0] for name in names]
 checks['nativeListenerOrder']=before['index']<restored['index']<enter['index']<exit['index']<passive['index']
 checks['exactPayloadAndTarget']=all(q['event']['payload']==payload and q['event']['receiverWindow'] is True and q['event']['targetWindow'] is True and q['event']['payload']['trusted'] is True and q['event']['payload']['local'] is True and q['event']['payload']['currentTargetWindow'] is True and q['event']['eventPhase']==before['event']['eventPhase'] for q in [before,restored,enter,exit,passive])
 checks['exactExistingSnapshots']=before['state']==proof['before'] and restored['state']==proof['after'] and passive['state']==after['state'] and restored['restored'] is True
 checks['realSourceReturn']=enter['originalName']=='handleStorage' and enter['registrationCapture'] is False and 'ctrl.observeStorage(e)' in enter['originalSource'] and 'localStorageEvent(e,capturedStorageArea)' in enter['originalSource'] and exit['call']==enter['index'] and exit['returnType']=='undefined' and exit['thrown'] is None
 sourceGets=[q for q in trace if q['kind']=='native-source-get-enter'];getReturns=[q for q in trace if q['kind'] in ['native-source-get-return','native-source-get-throw']];draws=[q for q in trace if q['kind']=='underlying-render-enter'];drawReturns=[q for q in trace if q['kind']=='underlying-render-exit']
 checks['readPairs']=len(getReturns)==len(sourceGets) and all(q['key']==KEY and isinstance(q['stack'],str) and bool(q['stack']) and sum(z.get('call')==q['index'] and z['index']>q['index'] for z in getReturns)==1 for q in sourceGets)
 checks['drawPairs']=len(drawReturns)==len(draws) and all(isinstance(q['stack'],str) and bool(q['stack']) and sum(z.get('call')==q['index'] and z['index']>q['index'] and z['sceneUUID']==q['sceneUUID'] and z['cameraUUID']==q['cameraUUID'] and z['sourceUUID']==q['sourceUUID'] for z in drawReturns)==1 for q in draws)
 def between(lo,hi):
  gets=[q for q in sourceGets if lo['index']<q['index']<hi['index']]
  actualDraws=[q for q in drawReturns if lo['index']<q['index']<hi['index'] and q['completed'] is True]
  return {'startIndex':lo['index'],'endIndex':hi['index'],'readDelta':hi['state']['reads']-lo['state']['reads'],'sequenceDelta':hi['state']['sequence']-lo['state']['sequence'],'getEntries':gets,'getResults':[q for q in getReturns if any(q['call']==g['index'] for g in gets)],'drawEntries':[q for q in draws if any(z['call']==q['index'] for z in actualDraws)],'drawResults':actualDraws,'themeBefore':lo['theme'],'themeAfter':hi['theme'],'fontBefore':lo['fontStatus'],'fontAfter':hi['fontStatus']}
 report['intervals']={'fullOriginal':between(before,passive),'afterRestoreBeforeHandler':between(restored,enter),'withinSourceHandler':between(enter,exit),'afterHandlerBeforePassive':between(exit,passive)}
 checks['allObservedDeltasAccounted']=all(v['readDelta']==len(v['getEntries']) and v['sequenceDelta']==len(v['drawResults']) for v in report['intervals'].values())
 report['complete']=all(checks.values());return report

def source_gate_spec(path):
 key='session' if path==SOURCES['session'][0] else 'geometry' if path==SOURCES['geometry'][0] else None
 assert key is not None
 return SOURCES[key],1
def source_gate_body_valid(q,path,released=False):
 spec,n=source_gate_spec(path);digests=q['appDigests'];good=(q['path']==path and q['requestedURL']==q['responseURL']==origin+path and q['status']==200 and q['ok'] is True and q['cacheControl']=='no-store' and q['contentLength']==str(spec[1]) and q['contentType']==exact_mime(path) and q['contentEncoding'] is None and q['location'] is None and q['responseRedirected'] is False and q['responseType']=='basic' and q['requestNoStore'] is True and q['responseIdentity']=='exact native Response WeakMap' and all('[native code]' in q[k] for k in ['nativeFetchSource','nativeBodySource','nativeDigestSource']) and q['bodyCalls']==1 and q['bodyReceiverSame'] is True and q['bodyArgumentCount']==0 and 'fetchExact' in q['bodyStack'] and CURRENT+'identity.mjs' in q['bodyStack'] and q['bufferID']=='native-original-arraybuffer-1' and q['bufferType'] is True and q['bytes']==spec[1] and q['bodyUsed'] is True and q['nativeBodyFulfilled'] is True and q['sha256']==spec[2] and q['releaseRequested'] is released and q['released'] is released)
 if not released:return good and digests==[]
 return good and len(digests)==n and all(d['order']==i+1 and d['algorithm']=='SHA-256' and d['receiverIsSubtle'] is True and d['argumentCount']==2 and d['sameOriginalBuffer'] is True and d['bytes']==spec[1] and d['afterRelease'] is True and d['returned'] is True and d['sha256']==spec[2] and 'verifyBytes' in d['stack'] and CURRENT+'identity.mjs' in d['stack'] and ('fetchExact' in d['stack'] if i==0 else 'decodeOriginal' in d['stack']) for i,d in enumerate(digests))
def original_body_gate_receipt(page,target,frame,path):
 # Exact Playwright Request object and original Frame; wait for the real
 # requestfinished event (not a sleep or status-only inference), then
 # independently inspect the actual response body once via the driver.
 matches=[(r,q) for r,q in source_request_records.items() if q['pageId']==source_page_ids[page] and q['requestURL']==origin+path and r.frame is frame];assert len(matches)==1,[(q['requestId'],q['frameId']) for _,q in matches]
 req,net=matches[0]
 if not any(e['kind']=='requestfinished' for e in net['events']):page.wait_for_event('requestfinished',predicate=lambda r:r is req,timeout=15000)
 body=safe_eval(target,'()=>({held:window.__qaSourceGates.length,receipt:window.__qaExactSourceGateSnapshot()})')
 resp=source_response_objects[req];proof=NATIVE.preflight_held(page,req,resp,frame,path);bytes_=exact_native_body(args.out,proof['pwRequest']['body']);after=safe_eval(target,'()=>({held:window.__qaSourceGates.length,receipt:window.__qaExactSourceGateSnapshot()})');spec,n=source_gate_spec(path);row={'request':json.loads(json.dumps(net)),'sameActualRequest':resp.request is req,'nativeResponseBytes':len(bytes_),'nativeResponseSHA256':sha(bytes_),'nativeResponseURL':resp.url,'nativeResponseStatus':resp.status,'bodyGate':body,'bodyGateAfterNativePreAction':after,'nativePreAction':proof,'expectedPostReleaseAppDigests':n};result.setdefault('originalBodyGateReceipts',[]).append(row);save()
 return row
def original_body_gate_valid(row,path):
 spec,n=source_gate_spec(path);r=row['request'];events=r['events']
 return type(r['requestId']) is int and type(r['pageId']) is int and type(r['frameId']) is int and r['requestURL']==origin+path and r['requestMethod']=='GET' and r['resourceType']=='fetch' and '/equipment-prototypes/09-03/current/index.html' in r['frameAtStart'] and [q['kind'] for q in events]==['request','response','requestfinished'] and events[0]['monotonicNs']<=events[1]['monotonicNs']<=events[2]['monotonicNs'] and events[1]['status']==200 and events[1]['url']==origin+path and events[1]['cacheControl']=='no-store' and events[1]['contentLength']==str(spec[1]) and events[1]['sameRequest'] is True and row['sameActualRequest'] is True and row['nativeResponseBytes']==spec[1] and row['nativeResponseSHA256']==spec[2] and row['nativeResponseURL']==origin+path and row['nativeResponseStatus']==200 and row['bodyGate']['held']==1 and row['bodyGateAfterNativePreAction']==row['bodyGate'] and row['expectedPostReleaseAppDigests']==n and source_gate_body_valid(row['bodyGate']['receipt'],path) and held_preaction_proof(args.out,origin,row['nativePreAction'])['sha256']==spec[2] and row['nativePreAction']['page']==r['pageId'] and row['nativePreAction']['currentPWFrame']['frameId']==r['frameId']
def font_loading_observation(p):
 return safe_eval(p,"()=>({status:document.fonts.status,faces:Array.from(document.fonts).map(f=>({family:f.family,weight:f.weight,status:f.status}))})")
def font_face_state(v,status):
 faces=[f for f in v['faces']if f['family']=='Schola' and f['weight']=='700'];return v['status']==status and len(faces)==1 and faces[0]['status']==('loading'if status=='loading'else 'loaded')
def pending_font_gate_receipt(p,label):
 # Targeted native observation only; no networkidle, source getter, image,
 # response-body read, route interception or other request substitution.
 pid=actual_page_id(p);deadline=time.monotonic()+15;u=origin+FONT_GATE_PATH
 while True:
  tree=NATIVE.sessions[pid].send('Page.getFrameTree');f,native=NATIVE.actual_native_frame(p,p.main_frame,tree);g=FONT_GATE.snapshot()
  matches=[(i,q)for i,q in NATIVE.pw.items()if q['page']==pid and q['url']==u]
  cd=[(i,q)for i,q in NATIVE.cdp[pid].items()if q['start']['request']['url']==u and q['start'].get('frameId')==native['id'] and q['start'].get('loaderId')==native['loaderId']]
  assert len(matches)<=1 and len(cd)<=1
  if len(matches)==len(cd)==1 and g['receipt'] is not None and 'heldNs'in g['receipt']:break
  assert time.monotonic()<deadline,('exact original native font GET not held',pid,g,matches,cd)
  time.sleep(.01)
 i,q=matches[0];cid,c=cd[0];r=NATIVE.requests[i];receipt=g['receipt']
 assert g['active'] and g['claimCount']==1 and g['abortNs'] is None and g['disarmNs'] is None and receipt['status'] is None and receipt['responseHeaders']==[] and not receipt['headersSent'] and receipt['bodyBytesWritten']==0 and not receipt['writeComplete'] and not receipt['aborted'] and receipt['error'] is None and 'releasedNs'not in receipt and receipt['bodyBytes']==FONT_GATE_SIZE and receipt['bodySHA256']==FONT_GATE_SHA and receipt['fileReadCount']==1 and receipt['originalStreamOpenAtHold']
 assert q['type']=='font' and q['response'] is q['finished'] is q['failed'] is None and r.frame is p.main_frame and c['start']['type']=='Font' and not any(k in c for k in ['response','finished','failed','body','servedFromCache','redirects','duplicatePhases'])
 phase=NATIVE.pw_phase(p,r,i,label);assert all(phase[k]is True for k in ['sameActualRequest','sameActualFrame','sameActualParent','sameDocumentFrame','sameDocumentParent','sameActualPage','attached']) and phase['frame']==f and phase['currentDocument']==phase['committedDocument']==q['document']
 fonts=font_loading_observation(p);assert font_face_state(fonts,'loading')
 assert q['response'] is q['finished'] is q['failed'] is None and not any(k in c for k in ['response','finished','failed']) and FONT_GATE.snapshot()==g
 return json.loads(json.dumps({'label':label,'captureNs':time.monotonic_ns(),'pageId':pid,'pwRequestId':i,'cdpRequestId':cid,'document':q['document'],'nativeFrame':native,'frameTree':tree,'ownership':phase,'pwRequest':q,'cdpRequest':c,'fontObservation':fonts,'server':g},allow_nan=False))
def complete_font_gate_receipt(p,before):
 # The original server has now been explicitly released. Wait only for
 # this exact already-observed native request and complete typed receipt.
 pid=before['pageId'];i=before['pwRequestId'];cid=before['cdpRequestId'];r=NATIVE.requests[i];q=NATIVE.pw[i];cd=NATIVE.cdp[pid][cid];deadline=time.monotonic()+15;u=origin+FONT_GATE_PATH
 while True:
  tree=NATIVE.sessions[pid].send('Page.getFrameTree');f,native=NATIVE.actual_native_frame(p,p.main_frame,tree);g=FONT_GATE.snapshot()
  assert native['id']==before['nativeFrame']['id'] and native['loaderId']==before['nativeFrame']['loaderId'] and q['failed'] is None and 'failed'not in cd
  if q['response'] is not None and q['finished'] is not None and 'response'in cd and 'finished'in cd and native_extra_complete(cd) and g['receipt']['writeComplete']:break
  assert time.monotonic()<deadline,('original font native completion missing',pid,q,cd,g)
  time.sleep(.01)
 NATIVE.pw_body(i);NATIVE.cdp_body(pid,cid,cd);resp=NATIVE.responses[i]
 assert resp.request is r and r.frame is p.main_frame and resp.url==r.url==u and len(response_objects.get((p,u),[]))==1 and response_objects[(p,u)][0]is resp
 a=exact_native_body(args.out,q['body']);b=exact_native_body(args.out,cd['body']);assert a==b and len(a)==FONT_GATE_SIZE and sha(a)==FONT_GATE_SHA
 fonts=font_loading_observation(p);assert font_face_state(fonts,'loaded')
 after=FONT_GATE.disarm()
 return json.loads(json.dumps({'captureNs':time.monotonic_ns(),'pageId':pid,'pwRequestId':i,'cdpRequestId':cid,'document':q['document'],'nativeFrame':native,'frameTree':tree,'sameActualResponse':resp.request is r,'pwRequest':q,'cdpRequest':cd,'fontObservation':fonts,'server':after,'bodySHA256':sha(a),'bodyBytes':len(a)},allow_nan=False))
def exact_controlled_storage_case(browser,phase,kind,font_gate=False,changed_theme=False):
 gate={'teaching':SOURCES['session'][0],'geometry':SOURCES['geometry'][0]}.get(phase);pending=phase=='pending';c=context(browser,gate_lease=pending,source_gate=gate)
 peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');A=FIXTURE['register-free-1'];B=FIXTURE['reverse-10'];safe_eval(peer,'x=>window.__qaExternalSet(x[0],x[1])',[KEY,A])
 if changed_theme:safe_eval(peer,"()=>window.__qaExternalSet('bts_theme','dark')")
 p=page_new(c);case=phase+'-'+kind+('-changed-theme' if changed_theme else '')
 font=FONT_GATE_PATH;font_arm=None;font_before=None;font_nav_start=None
 if font_gate:
  assert phase=='pending' and kind=='clear' and not changed_theme and peer.url==origin+'/qa-lifecycle-host'
  peer_pid=actual_page_id(peer);peer_frame=actual_frame_info(peer,peer.main_frame);peer_doc=NATIVE.committed[(peer_pid,peer_frame['frameId'])];assert peer_doc['url']==peer.url and len(peer_doc['commits'])==1
  font_arm=FONT_GATE.arm();font_nav_start=time.monotonic_ns()
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 if gate:
  safe_wait(p,'()=>window.__qaSourceGates.length===1',timeout=45000);body_receipt=original_body_gate_receipt(p,p,p.main_frame,gate);ck('actual exact original native body and RequestFinished before controlled peer gate '+case,original_body_gate_valid(body_receipt,gate))
 else:safe_wait(p,'()=>window.__qaLeaseCallbacks.length===1',timeout=45000)
 if changed_theme:
  safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p)
 if font_gate:
  safe_wait(p,"()=>document.fonts.status==='loading'",timeout=15000);font_before=pending_font_gate_receipt(p,'font-pending-before-peer');result['fontGateProspectiveReceipt']={'gateId':FONT_GATE_ID,'peerHostURL':peer.url,'peerPageId':peer_pid,'peerDocument':NATIVE.doc_key(peer_doc),'peerNativeCommitNs':peer_doc['commits'][0]['observerNs'],'stationNavigationIssuedNs':font_nav_start,'armNs':font_arm,'beforePeer':font_before};save();ck('actual original font HTTP request genuinely gated while first native lock pending',font_before['server']['armNs']==font_arm and font_arm<=font_nav_start<=font_before['captureNs'] and font_face_state(font_before['fontObservation'],'loading'))
 baseline=storage_passive(p);ck('actual source/lock pending gate '+case,baseline['state']['raw']==A and baseline['state']['writes']==0 and ((baseline['state']['reads']==(1 if phase=='teaching' else 4) and baseline['state']['canvasHidden'] and baseline['sourceGates']==1 and not baseline['held']) if gate else baseline['pendingOffers']==1 and baseline['held']==[KEY] and baseline['state']['sourceVisible']))
 safe_eval(p,'a=>{window.__qaStorageChronology=[];window.__qaTrackStorageChronology=true;window.__qaStationThemeTimers=[];window.__qaStationThemeNotices=[];window.__qaStationThemeAttributes=[];window.__qaTrackStationThemeTimer=true;window.__qaObserveStationThemeAttributes();window.__qaABAControl=a}',{'A':A,'B':B,'kind':kind})
 mark=None
 if gate:mark=NATIVE.mark_preaction(body_receipt['nativePreAction'],'captured-'+phase+'-'+kind);body_receipt['nativeActionMark']=mark
 issued=time.monotonic_ns()
 if kind=='clear':safe_eval(peer,'()=>window.__qaExternalClear()')
 else:safe_eval(peer,'x=>window.__qaExternalSet(x[0],x[1])',[KEY,B])
 returned=time.monotonic_ns()
 if mark is not None:NATIVE.finish_action_mark(mark,issued,returned);save()
 safe_wait(p,'()=>window.__qaABAProof.length===1&&window.__qaStorageAfter.length>=1',timeout=15000)
 immediate=storage_passive(p);proof=immediate['aba'][0];after=next(x for x in immediate['after'] if x['key']==(None if kind=='clear' else KEY) and x['newRaw']==(None if kind=='clear' else B));payload=proof['payloadBefore']
 row={'nativePageId':actual_page_id(p),'nativeActionObservedNs':time.monotonic_ns(),'phase':phase,'kind':kind,'actualFontGate':font_gate,'changedTheme':changed_theme,'before':baseline,'immediate':immediate,'matchingAfter':after};(result.setdefault('changedThemeControlledNativeStorage',[]) if changed_theme else result.setdefault('controlledNativeStorage',[])).append(row);save()
 if font_gate:row['fontServerGate']={**result['fontGateProspectiveReceipt'],'peerIssuedNs':issued,'peerReturnedNs':returned}
 row['chronologyDiagnosis']=controlled_storage_chronology(row);
 if gate:row['originalBodyBeforeRelease']=body_receipt
 save()
 ck('actual controlled genuine trusted own-area transition and native receiving restore before unchanged handler '+case,proof['restored'] and proof['error'] is None and proof['payloadBefore']==proof['payloadAfter']==after['payload'] and payload['trusted'] and payload['local'] and payload['currentTargetWindow'] and payload['newRaw']==(None if kind=='clear' else B) and payload['key']==(None if kind=='clear' else KEY) and proof['before']['raw']==(None if kind=='clear' else B) and proof['after']['raw']==A and after['actualRaw']==A and proof['before']['externalRestoreCount']==0 and proof['after']['externalRestoreCount']==1)
 ck('actual native storage listener chronology exact and complete '+case,row['chronologyDiagnosis']['complete'])
 if font_gate:
  # Same effective light mode; preserve genuine historical delayed font and
  # exact zero native receiver interval, no missing/vacuous timer witness.
  q=row['chronologyDiagnosis']['intervals']['fullOriginal'];observed=immediate['stationThemeTimers']
  row['sameThemeReceipt']={'before':q['themeBefore'],'after':q['themeAfter'],'timers':observed,'notices':immediate['stationThemeNotices'],'attributes':immediate['stationThemeAttributes'],'interval':q};save()
  ck('actual pending clear same effective light native receiver no station timer/read/draw',q['themeBefore']==q['themeAfter']=='light' and observed==[] and q['readDelta']==q['sequenceDelta']==0 and any(x['attribute']=='data-theme' and x['oldValue']==x['latest']=='light' and x['targetRoot'] for x in immediate['stationThemeAttributes']))
 if changed_theme:
  trace=immediate['chronology'];proofs=row['chronologyDiagnosis']['matched'];timers=immediate['stationThemeTimers'];scheduled=[x for x in trace if x['kind']=='station-theme-timer-scheduled'];cancelled=[x for x in trace if x['kind']=='station-theme-timer-cancelled'];run=[x for x in trace if x['kind']=='station-theme-timer-enter'];notices=immediate['stationThemeNotices'];r={'timers':timers,'scheduled':scheduled,'cancelled':cancelled,'run':run,'notices':notices,'attributes':immediate['stationThemeAttributes'],'actualTrace':trace};row['changedThemeReceipt']=r;save()
  ck('actual changed effective mode genuine clear scheduled one original native station timer before source handler and cancelled inside it without run',changed_clear_timer_valid(r,proofs,A))
 ck('actual original station pre-getter withdrew source and no own read/write/draw/adoption '+case,state_withdrawn(after['state']) and after['state']['reads']==proof['before']['reads']==proof['after']['reads'] and after['state']['writes']==proof['before']['writes']==proof['after']['writes']==0 and after['state']['attempts']==proof['before']['attempts']==proof['after']['attempts']==0 and after['state']['sequence']==proof['before']['sequence']==proof['after']['sequence'] and immediate['state']['raw']==A)
 # Restore was *external QA receiving document*, not source mutation or a
 # fabricated event. Native peer observes real restored A afterwards.
 safe_wait(peer,'a=>window.__qaEvents.some(e=>e.trusted&&e.local&&e.key===a[0]&&e.newRaw===a[1])',arg=[KEY,A],timeout=15000)
 row['peerActualRestoreEvent']=safe_eval(peer,'window.__qaEvents');save()
 if gate:
  safe_eval(p,'()=>{for(const fn of window.__qaSourceGates.splice(0))fn()}')
  safe_wait(p,'()=>window.__qaLifecycle.some(x=>x.kind==="source-gate-released")',timeout=15000);spec,n=source_gate_spec(gate);safe_wait(p,'n=>window.__qaExactSourceGateSnapshot().appDigests.filter(d=>d.returned).length===n',arg=n,timeout=15000);p.wait_for_load_state('networkidle',timeout=15000)
  released=safe_eval(p,'()=>({receipt:window.__qaExactSourceGateSnapshot(),life:window.__qaLifecycle})');row['originalBodyAfterRelease']=released;save()
  ck('actual surviving original buffer same-identity app digest count and exact bytes after release '+case,source_gate_body_valid(released['receipt'],gate,True) and [x['kind'] for x in released['life'] if x['kind'] in ['exact-source-response-gated','source-gate-release-requested','source-gate-released','source-app-digest-enter','source-app-digest-return']]==['exact-source-response-gated','source-gate-release-requested','source-gate-released']+['source-app-digest-enter','source-app-digest-return']*n)
 else:
  safe_eval(p,'()=>{window.__qaReportPendingLock=true;for(const fn of window.__qaLeaseCallbacks.splice(0))fn()}')
  safe_wait(p,'()=>window.__qaLifecycle.some(x=>x.kind==="late-lock-callback-enter")&&window.__qaLifecycle.some(x=>x.kind==="late-lock-callback-return")',timeout=15000);unlock(p)
 if font_gate:
  late=storage_passive(p);late_seen=time.monotonic_ns();font_pending=pending_font_gate_receipt(p,'font-pending-before-release');fg=row['fontServerGate'];fg['lateLeaseBeforeRelease']=late;fg['lateLeaseObservedNs']=late_seen;fg['beforeRelease']=font_pending;save()
  ck('actual late native offered lock callback returned/unlocked while same original font GET remains pre-headers pending',font_pending['pwRequestId']==font_before['pwRequestId'] and font_pending['cdpRequestId']==font_before['cdpRequestId'] and font_pending['document']==font_before['document'] and font_face_state(font_pending['fontObservation'],'loading') and not late['held'] and any(x['kind']=='late-lock-callback-enter' for x in late['life']) and any(x['kind']=='late-lock-callback-return' for x in late['life']) and state_withdrawn(late['state']) and all(late['state'][k]==after['state'][k] for k in ['reads','writes','attempts','sequence']))
  fg['releasedNs']=FONT_GATE.release();save()
  safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p);fg['completed']=complete_font_gate_receipt(p,font_pending);save()
  fg['refetchIssuedNs']=time.monotonic_ns();b=source_bytes(p,font,(args.public/font.lstrip('/')).read_bytes());fg['refetchReturnedNs']=time.monotonic_ns();fg['independentRefetch']=result['resourceIdentity'][-1];save();ck('actual one original font native response/body completion after explicit release, document.fonts ready and separate independent exact refetch',fg['completed']['sameActualResponse'] and fg['completed']['bodySHA256']==FONT_GATE_SHA and fg['completed']['bodyBytes']==FONT_GATE_SIZE and b==exact_native_body(args.out,fg['completed']['pwRequest']['body']) and fg['completed']['server']['claimCount']==1 and not fg['completed']['server']['active'] and font_face_state(fg['completed']['fontObservation'],'loaded'))
 final_passive=storage_passive(p);row['afterGateBeforeDiagnostic']=final_passive;save()
 if changed_theme:
  ck('actual cancelled original station timer remains never run after late native lock callback and exact source withdrawal',final_passive['stationThemeTimers']==immediate['stationThemeTimers'] and len(final_passive['stationThemeTimers'])==1 and final_passive['stationThemeTimers'][0]['cancelled'] and not final_passive['stationThemeTimers'][0]['ran'] and final_passive['state']['raw']==A)
 ck('actual no late source publication/native lock adoption or cached draw '+case,state_withdrawn(final_passive['state']) and final_passive['held']==[] and final_passive['state']['raw']==A and final_passive['state']['reads']==after['state']['reads'] and final_passive['state']['writes']==0 and final_passive['state']['attempts']==0 and final_passive['state']['sequence']==after['state']['sequence'])
 d=diag(p);row['laterDiagnostic']=d;save();ck('actual later inspection still unknown/no controller '+case,(not d['ready'] and d['authority'] is None and not d['poseVisible']) if gate else unknown(p));close_context(c)

def lifecycle_case(browser,kind):
 source_gate={'before-teaching':SOURCES['session'][0],'before-geometry':SOURCES['geometry'][0]}.get(kind)
 c=context(browser,gate_lease=kind=='pending',source_gate=source_gate);host=page_new(c);host.goto(origin+'/qa-lifecycle-host');safe_eval(host,"u=>{const f=document.createElement('iframe');f.name='station';f.id='station';f.style.cssText='width:1440px;height:1000px';f.src=u;document.body.append(f)}",origin+ENTRY);safe_wait(host,"()=>!!document.querySelector('#station').contentWindow.__qaPagehideRegistered",timeout=45000);fr=host.frame(name='station');assert fr
 if source_gate:
  safe_wait(host,"()=>receipts.some(r=>r.kind==='exact-source-response-gated')",timeout=45000);safe_wait(fr,"()=>window.__qaSourceGates.length===1",timeout=15000);body_receipt=original_body_gate_receipt(host,fr,fr,source_gate);ck('actual exact original native body and RequestFinished before genuine pagehide '+kind,original_body_gate_valid(body_receipt,source_gate))
 elif kind=='pending':safe_wait(host,"()=>receipts.some(r=>r.kind==='native-lock-offered')",timeout=45000);safe_wait(fr,"()=>window.__qaLeaseCallbacks.length===1",timeout=15000)
 else:
  safe_wait(fr,"()=>window.__keithley0903Inspection?.()?.authority?.writer===true",timeout=45000);fr.locator('#next').click();safe_wait(fr,"k=>window.__qaPeek(k)!==null",arg=KEY)
  safe_eval(fr,"""()=>{window.dispatchEvent(new PageTransitionEvent('pagehide'));document.querySelector('#model').dispatchEvent(new PageTransitionEvent('pagehide',{bubbles:true}))}""")
  ck('actual synthetic pagehide and wrong-source-target events inert',diag(fr)['authority']['writer'] and diag(fr)['poseVisible'] and counts(fr)['writes']==1)
 safe_eval(fr,'async()=>{await document.fonts.ready;return true}')
 before={'raw':session_raw(fr),'writes':counts(fr)['writes'],'diagnostic':diag(fr),'receipts':safe_eval(host,'receipts')};NATIVE.flush(host,retiring=fr);mark=None
 if source_gate:
  ck('actual original native body still held after targeted retiring-document-only completion '+kind,safe_eval(fr,'()=>({held:window.__qaSourceGates.length,receipt:window.__qaExactSourceGateSnapshot()})')==body_receipt['bodyGate']);mark=NATIVE.mark_preaction(body_receipt['nativePreAction'],'lifecycle-'+kind);body_receipt['nativeActionMark']=mark
 issued=time.monotonic_ns();safe_eval(host,"()=>{document.querySelector('#station').src='/qa-lifecycle-host?replacement=1'}");returned=time.monotonic_ns()
 if mark is not None:NATIVE.finish_action_mark(mark,issued,returned);save()
 safe_wait(host,"()=>receipts.some(r=>r.kind==='pagehide-after-source'&&r.trusted)",timeout=20000);safe_wait(host,"()=>document.querySelector('#station').contentWindow.location.pathname==='/qa-lifecycle-host'",timeout=20000)
 safe_wait(host,"async k=>!(await navigator.locks.query()).held.some(q=>q.name===k)",arg=KEY,timeout=20000);receipts=safe_eval(host,'receipts');native=[r for r in receipts if r['kind']=='pagehide-after-source' and r['trusted']];final=safe_eval(host,"k=>window.__qaPeek(k)",KEY);row={'nativePageId':actual_page_id(host),'nativeActionObservedNs':time.monotonic_ns(),'kind':kind,'before':before,'receipts':receipts,'native':native,'afterRaw':final,'lateCallbackObserved':any(r['kind']=='late-lock-callback-enter' for r in receipts)};result.setdefault('lifecycleEvidence',[]).append(row);save()
 ck('actual genuine native pagehide source withdrawal '+kind,len(native)==1 and native[0]['currentTargetWindow'] and (native[0]['targetWindow'] or native[0]['targetDocument']) and native[0]['canvasHidden'] and native[0]['labelsHidden'] and native[0]['timelineHidden'] and native[0]['summaryHidden'] and native[0]['raw']==before['raw']==final and native[0]['writes']==before['writes'] and native[0]['writer'] in [False,None] and native[0]['lease'] in [False,None] and (native[0]['closed'] is None if source_gate else native[0]['closed'] is True))
 if source_gate:
  releases=[q for q in receipts if q['kind']=='source-gate-release-requested'];observed=[q for q in receipts if q['kind'].startswith('source-app-digest-')];row['originalBodyDeparture']={'before':body_receipt,'releaseRequests':releases,'observedBeforeReplacementContinuations':observed,'destroyedDocumentContinuation':'not observed after replacement'};save()
  ck('actual genuine pagehide before original buffer delivery with zero app digest and exactly one existing release '+kind,len(native)==len(releases)==1 and source_gate_body_valid(native[0]['exactSourceGate'],source_gate) and receipts.index(native[0])<receipts.index(releases[0]) and releases[0]['exactSourceGate']['releaseRequested'] is True and releases[0]['exactSourceGate']['released'] is False and releases[0]['exactSourceGate']['appDigests']==[] and releases[0]['exactSourceGate']['bufferID']==native[0]['exactSourceGate']['bufferID'])
 if kind=='pending':
  callbacks=[r for r in receipts if r['kind'].startswith('late-lock-callback')]
  ck('actual late native offered lock callback entered and returned without adoption or write',len(callbacks)==2 and [r['kind'] for r in callbacks]==['late-lock-callback-enter','late-lock-callback-return'] and all(r['raw']==before['raw'] and r['writes']==before['writes'] for r in callbacks))
 close_context(c)

def actual_natural_peer_and_foreign(browser):
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');A=session_raw(p);peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');B=FIXTURE['reverse-10']
 safe_eval(p,"()=>{const f=document.createElement('iframe');f.name='same-session';f.src='/qa-lifecycle-host';document.body.append(f)}");safe_wait(p,"()=>!!document.querySelector('iframe[name=same-session]').contentWindow.__qaPeek");fr=p.frame(name='same-session');assert fr
 safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p);before=storage_passive(p);safe_eval(fr,"x=>sessionStorage.setItem(x[0],x[1])",[KEY,B]);safe_wait(p,"a=>window.__qaEvents.some(e=>e.trusted&&!e.local&&e.key===a)",arg=KEY);safe_eval(peer,"()=>localStorage.setItem('qa-irrelevant','side')");safe_wait(p,"()=>window.__qaEvents.some(e=>e.trusted&&e.key==='qa-irrelevant')");safe_eval(p,"k=>window.dispatchEvent(new StorageEvent('storage',{key:k,newValue:null,storageArea:localStorage}))",KEY);settle(p)
 inert=storage_passive(p);result['naturalAndForeign']={'before':before,'inert':inert};save();ck('genuine sessionStorage and irrelevant local plus synthetic own-area inert',inert['state']['raw']==A and inert['state']['writes']==before['state']['writes'] and inert['state']['reads']==before['state']['reads'] and inert['held']==[KEY] and inert['state']['sourceVisible'] and any(e['trusted'] and not e['local'] and e['key']==KEY for e in inert['events']) and any(not e['trusted'] and e['local'] and e['key']==KEY for e in inert['events']))
 safe_eval(p,"()=>{Object.defineProperty(window,'localStorage',{configurable:true,get(){throw Error('QA later global accessor denial')}});return true}")
 safe_eval(peer,"x=>{window.__qaExternalSet(x[0],x[1]);window.__qaExternalSet(x[0],x[2])}",[KEY,B,A]);safe_wait(p,"a=>window.__qaStorageAfter.filter(e=>e.key===a).length>=2",arg=KEY,timeout=15000);unlock(p)
 after=storage_passive(p);result['naturalAndForeign']['after']=after;save();events=[e for e in after['after'] if e['key']==KEY];ck('actual natural two trusted peer B then A both delivered despite later global accessor denied, no assumption of race timing',len(events)==2 and [e['newRaw'] for e in events]==[B,A] and all(e['payload']['trusted'] and e['payload']['local'] and state_withdrawn(e['state']) for e in events) and after['state']['raw']==A and after['state']['writes']==before['state']['writes'] and after['held']==[])
 ck('actual natural first differing captured B revokes before reread even if global getter denies',events[0]['state']['reads']==inert['state']['reads'] and events[0]['state']['sequence']==inert['state']['sequence'] and unknown(p));close_context(c)
def cap_raw(held=False):
 v=json.loads(FIXTURE['cap-terminal']);n=159 if held else 158;v['events']=v['events'][:n];v['snapshot']['revision']=n;v['snapshot']['hold']=held
 return json.dumps(v,separators=(',',':'),ensure_ascii=False)

def actual_file_authority_cases(browser):
 # Trusted native file operation; exact current storage/bytes and explicit consent.
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');base=session_raw(p);synthetic_file_negative(p,FIXTURE['reverse-10'].encode())
 for name,body in [('fatal-utf8',b'\xff\xfe\x00'),('utf8-bom',b'\xef\xbb\xbf'+FIXTURE['reverse-10'].encode()),('forged-source',(FIXTURE['reverse-10'].replace(SOURCES['geometry'][2],'0'*64)).encode()),('derived-report-instead',json.dumps({'schema':'bts.09-03.fixed-passive-report.v1','session':FIXTURE['reverse-10']}).encode())]:
  row=file_attempt(p,name,body,'valid native',expected=False);ck('actual strict malformed or noncanonical file refused '+name,row['after']['raw']==row['before']['raw']==base and row['after']['writes']==row['before']['writes'] and row['after']['authority']['writer'] and not row['after']['consent'] and row['after']['authority']['session']['snapshot']==row['before']['authority']['session']['snapshot'])
 # Stale real local-file selection after exact raw drift; actual native event
 # happens before own diagnostic getter, source must refuse CAS.
 stale=FIXTURE['local-10'];row=file_attempt(p,'stale-after-consent',FIXTURE['remote-10'].encode(),'stale native',drift=stale)
 ck('actual stale trusted file consent refuses exact peer/current replacement before diagnostic',row['preselection']['raw']==stale and row['postPassive']['raw']==stale and row['postPassive']['writes']==row['before']['writes'] and row['after']['raw']==stale and row['after']['authority']['session']['unknown'] and row['after']['authority']['session']['snapshot'] is None and unknown(p));unlock(p);close_context(c)
 c=context(browser);seed=page_new(c);seed.goto(origin+'/qa-lifecycle-host');safe_eval(seed,"a=>window.__qaExternalSet(a[0],String.fromCharCode(...a[1]))",[KEY,FORENSIC_UNITS]);p=page_new(c);ready(p);flags=forensic_flags(p);obs=unit_observation(p,authority=True);row={'before':obs,'flags':flags,'writes':counts(p)['writes']};result['actualForensic']=row;save()
 ck('actual malformed known invalid exact numeric storage and authority before any driver string transport',exact_forensic(obs,authority=True) and flags['invalid'] and flags['rawKnown'] and not flags['unknown'] and flags['writer'] and row['writes']==0 and p.locator('#model').is_hidden() and p.locator('#report-json').is_disabled() and p.locator('#replace-confirm').is_disabled())
 body=download(p,'#export-forensic','known-invalid-exact-utf16le.bin');after=unit_observation(p,authority=True);row['forensicExport']={'sha256':sha(body),'hex':body.hex(),'after':after,'writes':counts(p)['writes']};save();ck('actual exact UTF16LE forensic export NUL lone-surrogate CRLF and unchanged raw',body==FORENSIC_BYTES and exact_forensic(after,authority=True) and counts(p)['writes']==0 and not p.locator('#replace-confirm').is_disabled())
 import_bytes(p,'known-invalid-repair',FIXTURE['reverse-10'].encode());retain(p,'known-invalid-repaired');close_context(c)
 c=context(browser);seed=page_new(c);seed.goto(origin+'/qa-lifecycle-host');oversize='x'*256001;safe_eval(seed,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,oversize]);p=page_new(c);ready(p);flags=forensic_flags(p)
 body=download(p,'#export-forensic','oversize-exact-utf16le.bin');row={'flags':flags,'bytes':len(body),'sha256':sha(body),'writes':counts(p)['writes'],'rawLength':safe_eval(p,'k=>window.__qaPeek(k).length',KEY)};result['oversizeForensic']=row;save()
 ck('actual oversize known invalid forensic exact and no repair/scene/write',flags['oversize'] and flags['invalid'] and flags['writer'] and row['rawLength']==256001 and body==oversize.encode('utf-16le') and row['writes']==0 and p.locator('#replace-confirm').is_disabled() and p.locator('#model').is_hidden());close_context(c)

def actual_storage_faults(browser):
 c=context(browser,deny_accessor_start=True);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=45000);p.wait_for_load_state('networkidle',timeout=15000);d=diag(p);row={'nativePageId':actual_page_id(p),'diagnostic':d,'passive':storage_passive(p)};result['initialAccessorFault']=row;save();ck('actual initial local Storage accessor denied before source await, no controller/no raw/read/write',d['authority'] is None and not d['ready'] and not d['poseVisible'] and row['passive']['state']['reads']==0 and row['passive']['state']['writes']==0 and row['passive']['held']==[] and state_withdrawn(row['passive']['state']) and not all_original_starts.get(p,[]) and not safe_eval(p,'window.__qaBlobModules') and all((p,origin+v[0]) not in response_objects for v in SOURCES.values()));close_context(c)
 c=context(browser,deny_start=True);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=45000);p.wait_for_load_state('networkidle',timeout=15000);d=diag(p);proof=storage_passive(p);modules=safe_eval(p,'window.__qaBlobModules');row={'nativePageId':actual_page_id(p),'diagnostic':d,'passive':proof,'modules':modules,'sourceRequests':all_original_starts.get(p,[])};result['initialCapturedReadFault']=row;save();ck('actual initial exact captured Storage getItem denied before any original source request or Blob, no controller/raw/write',d['authority'] is None and not d['ready'] and not d['poseVisible'] and proof['state']['reads']==1 and proof['state']['writes']==proof['state']['attempts']==0 and proof['held']==[] and not modules and not row['sourceRequests'] and state_withdrawn(proof['state']));close_context(c)
 c=context(browser,no_locks=True);p=page_new(c);ready(p,False);safe_wait(p,"()=>window.__keithley0903Inspection().authority.healthy",timeout=15000);d=diag(p);ck('actual no native Web Locks read-only no authority',d['authority']['locksSupported'] is False and d['authority']['writer'] is False and p.locator('#next').is_disabled() and session_raw(p) is None and counts(p)['writes']==0);close_context(c)
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');base=session_raw(p);safe_eval(p,'()=>window.__qaQuota=true');n=counts(p)['writes'];click(p,'#next');settle(p);d=diag(p);row={'prior':base,'actual':d,'raw':session_raw(p),'counts':counts(p)};result['actualQuota']=row;save();ck('actual quota write refusal retains exact prior known raw without active writer or projection',row['raw']==base and row['counts']['writes']==n and not d['authority']['writer'] and d['authority']['session']['raw']==base and not d['poseVisible'])
 peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');safe_eval(peer,'()=>window.__qaExternalClear()');safe_wait(p,'()=>window.__qaStorageAfter.some(e=>e.key===null)',timeout=15000);ck('actual later native clear makes prior quota record sticky unknown',unknown(p) and session_raw(p) is None and counts(p)['writes']==n);close_context(c)
 for mode in ['read-denied','same-tab-drift']:
  c=context(browser);p=page_new(c);ready(p);action(p,'#next');prior=session_raw(p);n=counts(p)['writes'];p.locator('#export-raw').scroll_into_view_if_needed();settle(p);box=p.locator('#export-raw').bounding_box();assert box
  if mode=='read-denied':safe_eval(p,'()=>window.__qaDenyRead=true');expected=prior
  else:expected=FIXTURE['reverse-10'];safe_eval(p,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,expected])
  nd=len(download_objects.get(p,[]));p.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2);safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=15000);unlock(p);row={'mode':mode,'raw':session_raw(p),'passive':storage_passive(p),'downloadsBefore':nd,'downloadsAfter':len(download_objects.get(p,[]))};result.setdefault('guardedExport',[]).append(row);save();ck('actual guarded current export refuses before cached download '+mode,state_withdrawn(row['passive']['state']) and row['raw']==expected and row['passive']['state']['writes']==n and row['downloadsBefore']==row['downloadsAfter'] and unknown(p));close_context(c)

def actual_graphics(browser):
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');raw=session_raw(p);n=counts(p)['writes'];base=diag(p)
 safe_eval(p,"""()=>{const c=document.querySelector('#model');c.dispatchEvent(new WebGLContextEvent('webglcontextlost',{cancelable:true,bubbles:true}));c.dispatchEvent(new WebGLContextEvent('webglcontextrestored',{bubbles:true}))}""");settle(p);row={'events':safe_eval(p,'window.__qaGLEvents'),'before':base,'after':diag(p),'raw':session_raw(p),'counts':counts(p)};result['syntheticGL']=row;save();ck('synthetic graphics events actual healthy native context no source write or lease mutation',row['raw']==raw and row['counts']['writes']==n and row['after']['authority']['writer'] and row['after']['poseVisible'] and any(e['type']=='webglcontextlost' and not e['trusted'] and not e['actualLost'] for e in row['events']))
 lose(p);unlock(p);held=session_raw(p);d=diag(p);ck('actual native context loss writes one exact held event and hides scene',json.loads(held)['events'][-1]=={'type':'lost'} and json.loads(held)['snapshot']['hold'] and counts(p)['writes']==n+1 and not d['poseVisible'] and not d['authority']['writer']);retain(p,'real-graphics-held')
 restore(p);ck('real native restored context requires explicit writer/recover, exact hold unchanged',session_raw(p)==held and not diag(p)['authority']['writer'] and diag(p)['authority']['blockedAfterLoss']);click(p,'#lease');wait_writer(p);ck('restored held state no implicit replay or raw write',session_raw(p)==held and p.locator('#next').is_disabled());action(p,'#recover');retain(p,'real-graphics-recovered');close_context(c)
 c=context(browser);p=page_new(c);ready(p);import_bytes(p,'cap-ready',cap_raw().encode());n=counts(p)['writes'];ck('actual original exact cap reserve before native loss',snapshot(p)['revision']==158 and p.locator('#next').is_disabled());lose(p);unlock(p);ck('actual exact cap held r159 native loss one write',session_raw(p)==cap_raw(True) and counts(p)['writes']==n+1);retain(p,'cap-held');restore(p);click(p,'#lease');wait_writer(p);action(p,'#recover');ck('actual cap terminal r160 exact portable record after real recover',session_raw(p)==FIXTURE['cap-terminal'] and counts(p)['writes']==n+2 and p.locator('#next').is_disabled() and p.locator('#recover').is_disabled());retain(p,'cap-terminal-native');close_context(c)
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');lose(p);unlock(p);B=FIXTURE['reverse-10'];n=counts(p)['writes'];safe_eval(p,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,B]);restore(p,known=False);ck('actual prior-loss owner raw drift before restored context refuses adoption and writer',unknown(p) and session_raw(p)==B and counts(p)['writes']==n);close_context(c)

def original_station_timer(row):
 return type(row['timerID']) is int and row['timerID']>0 and row['delay']==0 and isinstance(row['at'],(int,float)) and row['source']==STATION_TIMER_CALLBACK and row['registrationReceiverWindow'] is True and row['registrationArgumentCount']==2 and '[native code]' in row['nativeScheduleSource'] and 'queueThemeUpdate' in row['registrationStack'] and CURRENT+'app.mjs?viewer-theme=1' in row['registrationStack']

def changed_clear_timer_valid(row,proofs,A):
 timers=row['timers'];scheduled=row['scheduled'];cancelled=row['cancelled'];run=row['run'];notices=row['notices']
 if not (len(timers)==len(scheduled)==len(cancelled)==1 and not run):return False
 t=timers[0];start=scheduled[0];stop=cancelled[0];before=proofs['qa-capture-before-restore'][0];enter=proofs['source-storage-listener-enter'][0];exit=proofs['source-storage-listener-exit'][0]
 return any(x['attribute']=='data-theme' and x['oldValue']=='dark' and x['latest']=='light' and x['targetRoot'] for x in row['attributes']) and original_station_timer(t) and t['source']==start['source'] and t['timerID']==start['timerID']==stop['timerID'] and t['scheduled']==start['state'] and t['cancel']==stop['state'] and t['cancelled'] is True and t['ran'] is False and t['completed'] is False and t['at']<=t['cancelAt'] and t['cancelReceiverWindow'] is True and t['cancelArgumentCount']==1 and '[native code]' in t['nativeCancelSource'] and 'cancelThemeTask' in t['cancelStack'] and CURRENT+'app.mjs?viewer-theme=1' in t['cancelStack'] and before['theme']=='dark' and enter['theme']==exit['theme']=='light' and before['index']<start['index']<enter['index']<stop['index']<exit['index'] and t['scheduled']['theme']==t['cancel']['theme']=='light' and t['scheduled']['raw']==t['cancel']['raw']==A and t['scheduled']['reads']==t['cancel']['reads']==before['state']['reads'] and t['scheduled']['sequence']==t['cancel']['sequence']==before['state']['sequence'] and t['scheduled']['writes']==t['cancel']['writes']==0 and t['scheduled']['attempts']==t['cancel']['attempts']==0 and {'bts:themechange','bts:viewer-theme'}<={q['type'] for q in notices if q['theme']=='light'}

def healthy_external_station_timer_valid(row,raw,expected,role):
 timers=row['actual']['stationThemeTimers'];notices=row['actual']['stationThemeNotices'];events=row['actual']['events'];initial=row['before']['state'];final=row['actual']['state']
 if len(timers)!=1:return False
 t=timers[0]
 if not (original_station_timer(t) and t['ran'] is True and t['completed'] is True and t['cancelled'] is False and t['callbackReceiverWindow'] is True and t['callbackArgumentCount']==0):return False
 a=t['before'];b=t['after'];scheduled=t['scheduled'];bg={'light':'#e5dcc8','dark':'#302d28'}[expected];chart={'light':'#e9dcc4','dark':'#25231f'}[expected]
 ids=['sceneUUID','cameraUUID','sourceUUID']
 return (any(x['attribute']=='data-theme' and x['oldValue']==('dark' if expected=='light' else 'light') and x['latest']==expected and x['targetRoot'] for x in row['actual']['stationThemeAttributes']) and len([q for q in events if q['key']=='bts_theme' and q['trusted'] and q['local'] and q['newRaw']==expected and q['oldRaw']==('dark' if expected=='light' else 'light')])==1 and
  {'bts:themechange','bts:viewer-theme'}<={q['type'] for q in notices if q['theme']==expected} and t['at']<=t['runAt']<=t['endAt'] and
  all(q['raw']==raw and q['writes']==initial['writes'] and q['attempts']==initial['attempts'] and q['sourceVisible'] and not q['canvasHidden'] for q in [scheduled,a,b,final]) and
  all(scheduled[k]==a[k]==b[k] and bool(b[k]) for k in ids) and final['sourceUUID']==initial['sourceUUID']==b['sourceUUID'] and
  scheduled['theme']==a['theme']==b['theme']==expected and b['modelBackground']==bg and b['chartBackgrounds']==[chart,chart] and
  b['reads']==a['reads']+3 and b['sequence']==a['sequence']+1 and b['chartSequence']==a['chartSequence']+2 and
  all(type(v) is int for v in b['chartSequences']) and min(b['chartSequences'])>a['chartSequence'] and
  row['actual']['held']==[KEY] and ('Exclusive writer' in final['authorityText'] if role=='writer' else 'Inspection only' in final['authorityText']))

def actual_external_station_theme(browser):
 c=context(browser);owner=page_new(c);ready(owner);import_bytes(owner,'external-theme-baseline',FIXTURE['reverse-10'].encode());raw=session_raw(owner)
 reader=page_new(c);ready(reader,False);wait_peer(reader);driver=page_new(c);driver.goto(origin+'/qa-lifecycle-host')
 for p in [owner,reader]:safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p)
 # Seed actual existing light preference without a mode change, then clear
 # only the passive observation array. Real peer writes a different theme on
 # each round; native receiver StorageEvent is neither fabricated nor called.
 safe_eval(driver,"()=>window.__qaExternalSet('bts_theme','light')")
 for p in [owner,reader]:safe_wait(p,"()=>window.__qaEvents.some(x=>x.key==='bts_theme'&&x.trusted&&x.local&&x.newRaw==='light')");settle(p)
 result['actualExternalStationTheme']=[]
 for expected in ['dark','light']:
  before=[]
  for p in [owner,reader]:
   before.append(storage_passive(p));safe_eval(p,'()=>{window.__qaEvents=[];window.__qaTrackStationThemeTimer=true;window.__qaStationThemeTimers=[];window.__qaStationThemeNotices=[];window.__qaStationThemeAttributes=[];window.__qaObserveStationThemeAttributes()}')
  safe_eval(driver,"mode=>window.__qaExternalSet('bts_theme',mode)",expected)
  for p,role,initial in zip([owner,reader],['writer','reader'],before):
   safe_wait(p,'()=>window.__qaStationThemeTimers.some(x=>x.completed)',timeout=15000);settle(p);a=storage_passive(p);row={'expected':expected,'role':role,'before':initial,'actual':a};result['actualExternalStationTheme'].append(row);save()
   ck('actual genuine peer theme notification exactly one original native station task and source/plots latest verified '+role+'-'+expected,healthy_external_station_timer_valid(row,raw,expected,role))
 close_context(c)

def theme_actual(browser):
 c=context(browser);p=page_new(c);ready(p);import_bytes(p,'theme-baseline',FIXTURE['reverse-10'].encode());oldraw=session_raw(p);oldw=counts(p)['writes'];p.locator('#theme').scroll_into_view_if_needed();settle(p);ident=safe_eval(p,'window.__qaInstallStationBoundaryWitness()');theme={'identity':ident,'healthy':[]};result['actualSharedTheme']=theme;save()
 ck('actual established attached renderer and preceding exact source scene identity',ident['actualThemeAttach'] and ident['sceneUUID'] and ident['cameraUUID'] and ident['sourceUUID'] and ident['sequence']>0 and all(ident['boundIDs']))
 for expected_theme in ['dark','light']:
  reset_theme_witness(p);click(p,'#theme');wait_actual_theme_callback(p);obs=theme_observation(p);pairs=healthy_theme_pairs(obs,ident,oldraw,oldw);theme['healthy'].append({'expected':expected_theme,'actual':obs,'pairs':pairs});save()
  ck('actual healthy original shared deferred callback one native draw '+expected_theme,bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['raw']==oldraw and obs['writes']==oldw and obs['held']==[KEY] and obs['passive']['theme']==expected_theme and obs['passive']['sourceVisible'] and obs['passive']['canvasVisible'] and exact_attached_source(obs['passive'],ident))
 reset_theme_witness(p);B=FIXTURE['local-10'];safe_eval(p,"""a=>{window.addEventListener('bts:viewer-theme',()=>queueMicrotask(()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03');window.__qaExternalSet(a[0],a[1]);window.__qaThemeDrift={sequence:window.__qaRenderSequence,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasVisible:!document.querySelector('#model').hidden,raw:window.__qaPeek(a[0]),theme:document.documentElement.dataset.theme}}),{once:true})}""",[KEY,B]);click(p,'#theme');safe_wait(p,'()=>!!window.__qaThemeDrift');wait_actual_theme_callback(p);obs=theme_observation(p);pairs=stale_theme_pairs(obs,ident,B,oldw);theme['beforeGetter']={'actual':obs,'pairs':pairs};save()
 ck('actual original scheduled callback executed after exact raw drift with no underlying draw otherwise inconclusive',bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['drift']['raw']==B and obs['drift']['sourceVisible'] and obs['drift']['canvasVisible'] and exact_attached_source(obs['drift'],ident) and obs['afterSequence']==obs['drift']['sequence'] and not [x for x in obs['witnesses'] if x['sequence']>obs['drift']['sequence']] and obs['writes']==oldw)
 unlock(p);before_getter=theme_observation(p);theme['afterLeaseBeforeGetter']=before_getter;save();passive=before_getter['passive'];ck('actual stale shared theme boundary withdrew source/labels/charts and lease before own getter',before_getter['held']==[] and before_getter['raw']==B and before_getter['writes']==oldw and exact_attached_source(passive,ident) and not any(passive[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']) and passive['reportDisabled'] and passive['rawExportDisabled']);ck('actual later getter sticky unknown no adoption',unknown(p));close_context(c)

# Dedicated native source and passive fixed archive acceptance checks.
EXTERIOR=['chassis','front_legend','lcd','lcd_art','rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode','rear_panel']
OMITTED=['coupon','force_hi_lead','force_lo_lead','sense_hi_lead','sense_lo_lead']
FIXTURE_IDS=['register-free','register-limited','reverse','local','remote','current-limited-voltage','disconnected','invalid']
GROUPS={'panel':['front_legend','lcd','lcd_art','rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode'],'controls':['rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode']}
WORLD={**{k:.70 for k in METRIC},'panel':.32,'controls':.18}
BARS={**{k:.10 for k in METRIC},'panel':.05,'controls':.02}
ORIGINAL_GLB=(args.public/SOURCES['geometry'][0].lstrip('/')).read_bytes();GLTF=json.loads(ORIGINAL_GLB[20:20+int.from_bytes(ORIGINAL_GLB[12:16],'little')]);VERTEX_COUNTS={n['name']:sum(GLTF['accessors'][p['attributes']['POSITION']]['count'] for p in GLTF['meshes'][n['mesh']]['primitives']) for n in GLTF['nodes']}
assert sum(VERTEX_COUNTS[k] for k in EXTERIOR)==40064

def camera_vertices(p,k):
 return safe_eval(p,"""async name=>{const T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),c=f.camera,rows=[];s.updateMatrixWorld(true);c.updateMatrixWorld(true);let x=0,y=0,z=0,n=0;const v=new T.Vector3(),groups={panel:['front_legend','lcd','lcd_art','rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode'],controls:['rotary_encoder','output_key','jack_sense_hi','jack_force_hi','jack_sense_lo','jack_force_lo','jack_earth','sense_mode']},visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};s.traverse(o=>{if(!o.isMesh||!visible(o)||groups[name]&&!groups[name].includes(o.userData.sourceName))return;const a=o.geometry.attributes.position;rows.push({name:o.name,group:o.userData.sourceName,uuid:o.uuid,vertices:a.count,quantized:a.isInterleavedBufferAttribute&&a.data.array instanceof Int16Array&&a.normalized&&a.data.stride===4&&o.geometry.attributes.normal.data.array instanceof Int8Array&&o.geometry.attributes.normal.normalized&&o.geometry.index.array instanceof Uint16Array});for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(o.matrixWorld).project(c);x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y));z=Math.max(z,Math.abs(v.z));n++}});const el=document.querySelector('#model'),r=el.getBoundingClientRect(),owned=[];for(const a of [r.left+1,r.left+r.width/2,r.right-1])for(const b of [r.top+1,r.top+r.height/2,r.bottom-1])owned.push({x:a,y:b,owned:document.elementFromPoint(a,b)===el});return {x,y,z,n,rows,owned,sourceUUID:s.uuid,visible:s.visible,zoom:c.zoom,orthographic:c.isOrthographicCamera,width:(c.right-c.left)/c.zoom}}""",k)

def label_proof(p,name):
 d=diag(p);rows=safe_eval(p,"""()=>{const c=document.querySelector('#model').getBoundingClientRect();return [...document.querySelectorAll('#labels span:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return {kind:e.dataset.anchor,text:e.textContent,relative:{left:r.left-c.left,top:r.top-c.top,right:r.right-c.left,bottom:r.bottom-c.top},pointer:getComputedStyle(e).pointerEvents,font:parseFloat(getComputedStyle(e).fontSize)}})}""");L=d['labelLayout'];result['labelChecks'].append({'name':name,'native':rows,'layout':L});save()
 def overlap(a,b):return a['left']<b['right'] and a['right']>b['left'] and a['top']<b['bottom'] and a['bottom']>b['top']
 ck('actual collision-aware original source labels '+name,L is not None and bool(rows) and len({x['kind'] for x in rows})==len(rows) and all(x['pointer']=='none' and x['font']>=10 and x['kind'] in L['eligible'] and x['relative']['left']>=0 and x['relative']['top']>=0 and x['relative']['right']<=L['width']+.02 and x['relative']['bottom']<=L['height']+.02 for x in rows) and all(not overlap(a['relative'],b['relative']) for i,a in enumerate(rows) for b in rows[i+1:]) and all(not overlap(a['relative'],b) for a in rows for b in L['protectedRects']))
 return rows
def metric(p,name,k):
 set_view(p,k);row=capture(p,name);v=camera_vertices(p,k);d=diag(p);L=row['layout'];row['actualVertices']=v;save()
 expected=sum(VERTEX_COUNTS[n] for n in GROUPS.get(k,EXTERIOR))
 ck('actual strict common metric and every relevant original source vertex '+name,v['sourceUUID']==d['actual']['sourceUUID'] and v['visible'] and v['orthographic'] and v['zoom']==1 and v['width']==WORLD[k]==d['camera']['horizontalWidthM'] and abs(L['barWidth']-BARS[k]/WORLD[k]*L['canvas']['width'])<=1 and v['n']==expected and max(v['x'],v['y'],v['z'])<=1 and all(a['quantized'] for a in v['rows']) and len(v['owned'])==9 and all(q['owned'] for q in v['owned']))
 palette=safe_eval(p,"""()=>({mode:document.documentElement.dataset.theme,model:window.__qaActualFrame.scene.background.getHexString(),css:getComputedStyle(document.documentElement).getPropertyValue('--model').trim(),bodyFont:getComputedStyle(document.body).fontFamily,titleFont:getComputedStyle(document.querySelector('h1')).fontFamily,fonts:[document.fonts.check('16px Schola'),document.fonts.check('16px Century'),document.fonts.check('40px Bodoni')]})""");row['palette']=palette;save();ck('actual current light/dark charcoal tan source palette and loaded declared typography '+name,palette['model']==('302d28' if palette['mode']=='dark' else 'e5dcc8') and palette['css']=='#'+palette['model'] and 'Schola' in palette['bodyFont'] and 'Bodoni' in palette['titleFont'] and all(palette['fonts']))
 label_proof(p,name);return row
def source_materials(p):
 actual=safe_eval(p,"""()=>{const f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),meshes=[];s.traverse(o=>{if(o.isMesh&&o.userData.original){const m=o.material,a=o.geometry.attributes.position,b=o.geometry.attributes.normal;meshes.push({name:o.name,group:o.userData.sourceName,primitive:o.userData.sourcePrimitive,material:m.name,color:m.color.toArray(),opacity:m.opacity,metalness:m.metalness,roughness:m.roughness,side:m.side,transparent:m.transparent,depthWrite:m.depthWrite,emissive:m.emissive.toArray(),texture:!!m.map,vertices:a.count,triangles:o.geometry.index.count/3,quantized:a.isInterleavedBufferAttribute&&a.data.array instanceof Int16Array&&a.normalized&&b.data.array instanceof Int8Array&&b.normalized&&o.geometry.index.array instanceof Uint16Array})}});return {meshes,lights:f.scene.children.filter(o=>o.isLight).map(o=>({type:o.type,intensity:o.intensity,color:o.color.toArray()}))}}""")
 expect=[]
 for node in GLTF['nodes']:
  for i,prim in enumerate(GLTF['meshes'][node['mesh']]['primitives']):
   m=GLTF['materials'][prim['material']];q=m['pbrMetallicRoughness'];expect.append({'name':node['name']+' · '+str(i),'group':node['name'],'primitive':i,'material':m['name'],'color':q['baseColorFactor'][:3],'opacity':q['baseColorFactor'][3],'metalness':q.get('metallicFactor',1),'roughness':q.get('roughnessFactor',1),'side':2 if m.get('doubleSided') else 0,'transparent':m.get('alphaMode')=='BLEND','depthWrite':m.get('alphaMode')!='BLEND','emissive':m.get('emissiveFactor',[0,0,0]),'texture':False,'vertices':GLTF['accessors'][prim['attributes']['POSITION']]['count'],'triangles':GLTF['accessors'][prim['indices']]['count']//3,'quantized':True})
 row={'expected':expect,'actual':actual};result['actualOriginalMaterials']=row;save();ck('actual 55 original exact quantized primitive/material receipts, no added geometry',actual['meshes']==expect and len(expect)==55 and sum(q['triangles'] for q in expect)==23939 and len({q['material'] for q in expect})==20 and [q['type'] for q in actual['lights']]==['HemisphereLight','DirectionalLight','DirectionalLight'] and all(q['intensity']>0 for q in actual['lights']))
def ray_probe(p,kind):
 return safe_eval(p,"""async k=>{const d=window.__keithley0903Inspection(),a=d.targets[k]??null,T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Keithley 2450 documentary exterior 09-03'),c=document.querySelector('#model'),rect=c.getBoundingClientRect(),group=s?.getObjectByName(k),cam=f.camera,ray=new T.Raycaster(),v=new T.Vector3();if(!d.actual||d.actual.sourceUUID!==s?.uuid||!group?.isGroup||!s.visible||c.hidden||!cam.isOrthographicCamera||cam.zoom!==1||!group.children.every(m=>m.geometry.attributes.position.data.array instanceof Int16Array&&m.geometry.attributes.position.normalized))throw Error('Current exact original quantized source ray contract absent');
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};if(!visible(group))throw Error('Requested actual original group hidden');const rows=[],matches=[],robust=[],seen=new Set(),sample=(x,y)=>{const owned=x>=rect.left&&x<rect.right&&y>=rect.top&&y<rect.bottom&&document.elementFromPoint(x,y)===c;if(!owned)return {x,y,owned,sourceName:null,uuid:null};ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),cam);const h=ray.intersectObject(s,true).find(h=>visible(h.object)),o=h?.object;return {x,y,owned,sourceName:o?.userData.sourceName??null,uuid:o?.uuid??null,groupUUID:o?.parent?.uuid??null,primitive:o?.userData.sourcePrimitive??null,original:!!o?.userData.original,point:h?.point.toArray()??null}};
 const same=(q,m)=>q.owned&&q.original&&q.sourceName===k&&q.groupUUID===group.uuid&&q.uuid===m;const scan=(x,y)=>{const id=x+':'+y;if(seen.has(id))return;seen.add(id);const center=sample(x,y);rows.push(center);if(!same(center,center.uuid))return;const neighbors=[];for(const dx of [-.25,0,.25])for(const dy of [-.25,0,.25])neighbors.push({dx,dy,...sample(x+dx,y+dy)});const q={...center,neighbors};matches.push(q);if(neighbors.length===9&&neighbors.every(v=>same(v,center.uuid)))robust.push(q)};
 if(a)for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1,1,-2,2])scan(Math.round(a.x)+dx,Math.round(a.y)+dy);
 const vertices=[];for(const mesh of group.children)for(let i=0;i<mesh.geometry.attributes.position.count;i++){v.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld).project(cam);if(Number.isFinite(v.x+v.y+v.z)&&Math.abs(v.z)<=1)vertices.push({x:rect.left+(v.x+1)*rect.width/2,y:rect.top+(1-v.y)*rect.height/2})}if(!vertices.length)throw Error('No actual quantized projected vertices');const bounds={left:Math.min(...vertices.map(q=>q.x)),right:Math.max(...vertices.map(q=>q.x)),top:Math.min(...vertices.map(q=>q.y)),bottom:Math.max(...vertices.map(q=>q.y))};
 let method='actual-source-anchor-interior';if(!robust.length){method='actual-bounded-source-vertex-interior';const x0=Math.max(Math.ceil(rect.left),Math.ceil(bounds.left)),x1=Math.min(Math.ceil(rect.right)-1,Math.floor(bounds.right)),y0=Math.max(Math.ceil(rect.top),Math.ceil(bounds.top)),y1=Math.min(Math.ceil(rect.bottom)-1,Math.floor(bounds.bottom)),cells=(x1-x0+1)*(y1-y0+1);if(x0>x1||y0>y1||cells>8192)throw Error('Bounded exact original projected scan invalid');for(let x=x0;x<=x1;x++)for(let y=y0;y<=y1;y++)scan(x,y)}
 return {anchor:a,method,bounds,sourceUUID:s.uuid,groupUUID:group.uuid,meshUUIDs:group.children.map(o=>o.uuid),groupVertices:vertices.length,sceneUUID:f.scene.uuid,cameraUUID:cam.uuid,camera:d.camera,scanned:rows.length,matched:matches.length,robust:robust.length,rows,matches,chosen:robust[0]??null}}""",kind)
def ray_valid(probe,kind,before):
 q=probe.get('chosen');return bool(q and 0<probe['robust']<=probe['matched']<=probe['scanned']<=8217 and probe['sourceUUID']==before['actual']['sourceUUID'] and probe['camera']==before['camera'] and probe['groupVertices']==VERTEX_COUNTS[kind] and q['owned'] and q['original'] and q['sourceName']==kind and q['groupUUID']==probe['groupUUID'] and q['uuid'] in probe['meshUUIDs'] and len(q['neighbors'])==9 and {(r['dx'],r['dy']) for r in q['neighbors']}=={(a,b) for a in [-.25,0,.25] for b in [-.25,0,.25]} and all(r['owned'] and r['sourceName']==kind and r['groupUUID']==q['groupUUID'] and r['uuid']==q['uuid'] and r['original'] for r in q['neighbors']))
def native_pointer_pairs(events,q,kind):
 down=[e for e in events if e['type']=='pointerdown'];up=[e for e in events if e['type']=='pointerup']
 return len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId'] and all(e['trusted'] and e['primary'] and e['pointerType']==kind and e['button']==0 and e['targetCanvas'] and e['canvasOwned'] and e['x']==q['x'] and e['y']==q['y'] for e in down+up) and down[0]['buttons']==1 and up[0]['buttons']==0
def native_source_pointer(browser_context,p,q,kind):
 if kind=='mouse':p.mouse.click(q['x'],q['y'])
 elif kind=='touch':p.touchscreen.tap(q['x'],q['y'])
 elif kind=='pen':
  cdp=browser_context.new_cdp_session(p)
  try:
   base={'x':q['x'],'y':q['y'],'button':'left','pointerType':'pen','clickCount':1};cdp.send('Input.dispatchMouseEvent',{**base,'type':'mousePressed','buttons':1});cdp.send('Input.dispatchMouseEvent',{**base,'type':'mouseReleased','buttons':0})
  finally:cdp.detach()
 else:raise AssertionError(kind)
def source_ray(p,kind,view,name,event=None,pointer='mouse'):
 set_view(p,view);safe_locator_eval(p.locator('#model'),"e=>e.scrollIntoView({block:'center',behavior:'instant'})");settle(p);before=diag(p);raw=session_raw(p);n=counts(p)['writes'];probe=ray_probe(p,kind)
 row={'name':name,'kind':kind,'view':view,'pointerType':pointer,'probe':probe,'before':before,'rawBefore':raw,'writesBefore':n};result['rayHits'].append(row);save()
 ck('actual nine robust DOM-owned integer source interior rays '+name,ray_valid(probe,kind,before));q=probe['chosen'];e0=safe_eval(p,'window.__qaOperatorEvents.length');native_source_pointer(p.context,p,q,pointer);settle(p);after=diag(p);events=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',e0);new=session_raw(p);row.update(after=after,events=events,rawAfter=new,writesAfter=counts(p)['writes']);save()
 h=after['lastRay'];ck('actual trusted same primary left canvas pointer and original nearest source identity '+name,native_pointer_pairs(events,q,pointer) and h is not None and h['hit']['sourceName']==kind and h['hit']['uuid']==q['uuid'] and h['hit']['sourceNodeUUID']==q['groupUUID'] and h['hit']['sourcePrimitive']==q['primitive'] and h['hit']['original'] is True and h['action']==event and h['accepted']==(event is not None) and after['actual']==before['actual'])
 ck('native source archive selection exact journal or inert refusal '+name,(new!=raw and row['writesAfter']==n+1 and json.loads(new)['events'][-1]==event) if event else new==raw and row['writesAfter']==n)
 if event:retain(p,name)
 return after
def native_select(p,selector,value,event,name):
 before=session_raw(p);n=counts(p)['writes'];e0=safe_eval(p,'window.__qaOperatorEvents.length');loc=p.locator(selector);loc.focus();values=safe_locator_eval_all(loc.locator('option'),'(a)=>a.map(x=>x.value)');idx=values.index(str(value));old=values.index(safe_input_value(loc));delta=idx-old
 ck('native selector reachable exact target '+name,delta!=0 and (abs(delta)==1 or idx in [0,len(values)-1]))
 loc.press('ArrowDown' if delta>0 else 'ArrowUp') if abs(delta)==1 else loc.press('End' if idx==len(values)-1 else 'Home')
 settle(p);events=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',e0);after=session_raw(p);result.setdefault('nativeSelects',[]).append({'name':name,'before':before,'after':after,'writesBefore':n,'writesAfter':counts(p)['writes'],'events':events});save()
 ck('actual trusted native selector '+name,safe_input_value(loc)==str(value) and after!=before and counts(p)['writes']==n+1 and json.loads(after)['events'][-1]==event and any(e['type']=='change' and e['trusted'] and e['value']==str(value) for e in events));retain(p,name)
def pointer_negative_cases(browser):
 c=context(browser,touch=True);p=page_new(c);ready(p);action(p,'#next');retain(p,'pointer-initial');set_view(p,'controls');safe_locator_eval(p.locator('#model'),"e=>e.scrollIntoView({block:'center',behavior:'instant'})");settle(p)
 before=diag(p);probe=ray_probe(p,'output_key');ck('negative pointer target independently current reachable exact source',ray_valid(probe,'output_key',before));q=probe['chosen'];x,y=q['x'],q['y'];cdp=c.new_cdp_session(p)
 result['pointerNegatives']=[]
 def touch_event(kind,points):cdp.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})
 def pen_event(kind,button,buttons):cdp.send('Input.dispatchMouseEvent',{'type':kind,'x':x,'y':y,'button':button,'buttons':buttons,'clickCount':1,'pointerType':'pen'})
 def run(name,send,criterion):
  old=session_raw(p);n=counts(p)['writes'];start=safe_eval(p,'window.__qaOperatorEvents.length');prior=diag(p);send();settle(p);after=diag(p);events=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',start);row={'name':name,'before':prior,'after':after,'rawBefore':old,'rawAfter':session_raw(p),'writesBefore':n,'writesAfter':counts(p)['writes'],'events':events};result['pointerNegatives'].append(row);save();ck('actual pointer negative no source activation '+name,criterion(events) and row['rawAfter']==old and row['writesAfter']==n and after['lastRay']==prior['lastRay'] and after['actual']==prior['actual'] and after['authority']['writer'])
 def single(button):p.mouse.click(x,y,button=button)
 def chord():p.mouse.move(x,y);p.mouse.down(button='left');p.mouse.down(button='right');p.mouse.up(button='right');p.mouse.up(button='left')
 def touch_two():
  a={'x':x,'y':y,'id':11};b={'x':x+2,'y':y+2,'id':12};touch_event('touchStart',[a]);touch_event('touchStart',[a,b]);touch_event('touchEnd',[])
 try:
  run('mouse-right',lambda:single('right'),lambda e:any(z['trusted'] and z['type']=='pointerdown' and z['button']==2 for z in e) and any(z['trusted'] and z['type']=='pointerup' and z['button']==2 for z in e))
  run('mouse-middle',lambda:single('middle'),lambda e:any(z['trusted'] and z['type']=='pointerdown' and z['button']==1 for z in e) and any(z['trusted'] and z['type']=='pointerup' and z['button']==1 for z in e))
  run('native-mouse-chord',chord,lambda e:any(z['trusted'] and z['buttons']==3 for z in e) and any(z['trusted'] and z['type']=='pointerup' and z['buttons']==0 for z in e))
  run('pen-auxiliary',lambda:(pen_event('mousePressed','right',2),pen_event('mouseReleased','right',0)),lambda e:any(z['trusted'] and z['pointerType']=='pen' and z['button']==2 for z in e))
  run('native-nonprimary-second-touch',touch_two,lambda e:len({z['pointerId'] for z in e if z['trusted'] and z['pointerType']=='touch' and z['type']=='pointerdown'})==2 and any(z['trusted'] and z['pointerType']=='touch' and z['primary'] is False for z in e))
  run('native-touch-cancel',lambda:(touch_event('touchStart',[{'x':x,'y':y,'id':13}]),touch_event('touchCancel',[])),lambda e:any(z['trusted'] and z['type']=='pointercancel' and z['pointerType']=='touch' for z in e))

  # Overlay is a QA-only external obstruction, never a source target or CSS
  # modification to the original model; genuine capture release must refuse.
  def overlay_release():
   p.mouse.move(x,y);p.mouse.down();safe_eval(p,"""v=>{const e=document.createElement('div');e.id='qa-pointer-obstruction';e.style.cssText='position:fixed;z-index:2147483647;pointer-events:auto;width:8px;height:8px;left:'+(v[0]-4)+'px;top:'+(v[1]-4)+'px';document.body.append(e)}""",[x,y])
   try:p.mouse.up()
   finally:safe_eval(p,"()=>document.querySelector('#qa-pointer-obstruction').remove()")
  run('native-canvas-capture-release-obstructed',overlay_release,lambda e:any(z['trusted'] and z['type']=='pointerdown' and z['canvasOwned'] for z in e) and any(z['trusted'] and z['type']=='pointerup' and not z['canvasOwned'] for z in e))
 finally:cdp.detach()
 # Actual positive after all negatives on same source. This is not hardware.
 source_ray(p,'output_key','controls','native-mouse-after-negatives',{'type':'next'});source_ray(p,'output_key','controls','native-touch-after-negatives',{'type':'next'},'touch');source_ray(p,'output_key','controls','native-pen-after-negatives',{'type':'next'},'pen');close_context(c)
def render_report(p,name):
 d=diag(p);s=d['authority']['session']['snapshot'];a=d['actual'];r=d['diagnostic'];row={'name':name,'diagnostic':d,'raw':session_raw(p),'reads':counts(p)['reads'],'writes':counts(p)['writes']};result.setdefault('reportsObserved',[]).append(row);save()
 ck('actual fixed archive exact snapshot and original documentary exterior '+name,d['ready'] and d['poseVisible'] and a['sourceNodes']==18 and a['sourceDraws']==55 and a['sourceTriangles']==23939 and a['exteriorDraws']==46 and a['exteriorTriangles']==21939 and [x['name'] for x in a['nodes']]==EXTERIOR+OMITTED and all(x['visible']==(x['name'] in EXTERIOR) for x in a['nodes']) and [x['name'] for x in a['excludedOriginalAccessories']]==OMITTED and not any(x['visible'] for x in a['excludedOriginalAccessories']) and all(r[k]==s[k] for k in ['fixtureId','point','readRevision']) and all(r[k] is False for k in ['physical','measured','deviceConnection','calibration']) and not d['authority']['session']['unknown'] and d['maps']['visible'])
 ck('actual fixed mathematical numerical/refusal identity '+name,r['refused']==(s['fixtureId'] in FIXTURE_IDS[-2:]) and ((r['p'] is None and r['originalDiagnostic'] is None and d['displayProof']['timeline']['points']==[] and d['displayProof']['summary']['bars']==[]) if r['refused'] else r['originalDiagnostic']['origin']=='simulated' and r['originalDiagnostic']['configuration']['noise'] is False and len(r['originalDiagnostic']['points'])==11 and r['p']==r['originalDiagnostic']['points'][s['point']] and d['displayProof']['timeline']['domain']=={'voltageV':[-1,1],'currentmA':[-1,1]} and d['displayProof']['summary']['domain']==[-1,1]))
 return d
def native_report(p,name):
 d=render_report(p,name);raw=session_raw(p);body=download(p,'#report-json',name+'-report.json');v=json.loads(body);row={'name':name,'file':name+'-report.json','sha256':sha(body),'rawSHA256':sha(raw.encode())};browser_index['reports'].append(row);save();ck('actual original derived report separate exact canonical raw '+name,v['session']==raw and all(v[k]==d['diagnostic'][k] for k in d['diagnostic']) and v['source']['geometry']['sha256']==SOURCES['geometry'][2] and v['source']['solver']['sha256']==SOURCES['session'][2]);return v
def chart_capture(p,name,mid):
 row=capture(p,name+'.png',selector='#'+mid);d=diag(p);q=safe_eval(p,"""id=>{const c=document.getElementById(id);return {native:c.toDataURL('image/png'),frame:window.__qaMonitorFrames[id],client:[c.clientWidth,c.clientHeight],rect:c.getBoundingClientRect().toJSON()}}""",mid)
 png=base64.b64decode(q.pop('native').split(',',1)[1],validate=True);file=args.out/(name+'-native.png');file.write_bytes(png);f=q['frame'];proof=d['displayProof']['timeline' if mid=='timeline-map' else 'summary'];r=d['diagnostic']
 with Image.open(file) as check:check.verify()
 with Image.open(file) as im:
  im=im.convert('RGB');W,H=im.size;text_rows=[];bg=tuple(int(f['background'].lstrip('#')[i:i+2],16) for i in (0,2,4))
  for item in f['texts']:
   mt=item['metrics'];bounds=[item['x']-mt['left'],item['y']-mt['ascent'],item['x']+mt['right'],item['y']+mt['descent']];sx=W/f['logical'][0];sy=H/f['logical'][1];b=[math.floor(bounds[0]*sx),math.floor(bounds[1]*sy),math.ceil(bounds[2]*sx),math.ceil(bounds[3]*sy)];crop=im.crop(b);ink=sum(1 for pix in crop.getdata() if sum(abs(pix[i]-bg[i]) for i in range(3))>=60);text_rows.append({'text':item['text'],'bounds':bounds,'nativeCrop':b,'inkPixels':ink,'cssGlyphHeight':(mt['ascent']+mt['descent'])*q['client'][1]/f['logical'][1],'font':item['font']})
 native={'name':name,'map':mid,'file':file.name,'bytes':len(png),'sha256':sha(png),'width':W,'height':H,'format':'PNG','textRows':text_rows,'frame':f,'sourceProof':proof,'client':q['client'],'rect':q['rect'],'composedFile':row['file'],'raw':session_raw(p),'diagnostic':r};result['displayProofs'].append(native);save()
 expected_text=4 if r['refused'] else 16 if mid=='timeline-map' else 12
 identity=f['backing']==[W,H] and f['matrix']==[2,0,0,2,0,0] and f['logical']==[proof['width'],proof['height']] and len(f['texts'])==len(proof['texts'])==expected_text and all(all(a[k]==b[k] for k in ['text','x','y','font','align']) for a,b in zip(f['texts'],proof['texts']))
 ck('actual source native chart backing and text identity '+name,identity)
 glyphs=all(t['cssGlyphHeight']>=9 and float(t['font'].split('px',1)[0])>=14 and t['inkPixels']>=5 and 0<=t['bounds'][0]<t['bounds'][2]<=f['logical'][0] and 0<=t['bounds'][1]<t['bounds'][3]<=f['logical'][1] for t in text_rows)
 spacing=all(not (a['bounds'][0]<b['bounds'][2] and a['bounds'][2]>b['bounds'][0] and a['bounds'][1]<b['bounds'][3] and a['bounds'][3]>b['bounds'][1]) for i,a in enumerate(text_rows) for b in text_rows[i+1:])
 if name in CHART_NAMES:visual_ck('actual source native chart backing and glyph ink '+name,identity and glyphs and spacing)
 else:ck('actual refusal native chart glyph ink '+name,identity and glyphs and spacing)
 if r['refused']:ck('actual fixed refusal no invented samples or numerical marks '+name,proof['refused'] and proof['domain'] is None and proof.get('points',proof.get('bars'))==[] and f['arcs']==[] and len(f['rects'])==1 and not f['strokes'])
 elif mid=='timeline-map':
  pts=proof['points'];want=r['originalDiagnostic']['points'];ck('actual signed common archive points, limit colors, native selected ring and preserved original rows '+name,[(p['k'],p['dutV'],p['currentA'],p['compliance']) for p in pts]==[(p['k'],p['dutV'],p['currentA'],p['compliance']) for p in want] and proof['domain']=={'voltageV':[-1,1],'currentmA':[-1,1]} and proof['selected']==pts[r['point']] and len(f['arcs'])==12 and [(q['x'],q['y'],q['r']) for q in f['arcs']]==[(p['x'],p['y'],3) for p in pts]+[(proof['selected']['x'],proof['selected']['y'],6)] and len(f['fills'])==12 and all(f['fills'][i]['color']==(('#e3a08a' if d['theme']=='dark' else '#a84c38') if p['compliance'] else ('#b6d3d0' if d['theme']=='dark' else '#315b61')) for i,p in enumerate(pts)))
 else:
  want=[r['p'][k] for k in ['dutV','terminalV','sensedV']];bars=proof['bars'];ck('actual native signed three ideal voltage fields exact, zero/negative not fabricated '+name,proof['domain']==[-1,1] and [q['value'] for q in bars]==want and proof['currentA']==r['p']['currentA'] and proof['compliance']==r['p']['compliance'] and all(any(z['x']==b['x'] and z['y']==b['y'] and z['w']==b['width'] and z['h']==b['height'] for z in f['rects']) for b in bars if b['width']>0))
 return native
def label_pair(p,name):
 set_view(p,'controls');on=capture(p,name+'-labels-on.png');d=diag(p);rows=label_proof(p,name+'-on');probes={kind:ray_probe(p,kind) for kind in ['rotary_encoder','output_key']};ck('actual labeled original control feature ray evidence '+name,all(ray_valid(q,k,d) for k,q in probes.items()))
 click(p,'#show-labels');settle(p);off=capture(p,name+'-labels-off.png');after=diag(p);row={'name':name,'on':on['file'],'off':off['file'],'before':d['actual'],'after':after['actual'],'cameraBefore':on['cameraAfter'],'cameraAfter':off['cameraAfter'],'labelRows':rows,'offLayout':after['labelLayout'],'checks':[],'probes':probes,'rawBefore':on['rawAfter'],'rawAfter':off['rawAfter'],'writesBefore':on['writesAfter'],'writesAfter':off['writesAfter']}
 with Image.open(args.out/on['file']) as a,Image.open(args.out/off['file']) as b:
  for kind,q in probes.items():
   z=q['bounds'];box=[math.floor(z['left']),math.floor(z['top']),math.ceil(z['right']),math.ceil(z['bottom'])];pair=[]
   for tag,img in [('on',a),('off',b)]:
    crop=img.convert('RGB').crop(box);f=args.out/(name+'-'+kind+'-'+tag+'-native-feature.png');crop.save(f);pair.append({'file':f.name,'width':crop.width,'height':crop.height,'distinctColors':len(crop.getcolors(crop.width*crop.height)),'sha256':sha(f.read_bytes())})
   row['checks'].append({'kind':kind,'box':box,'pair':pair})
 result.setdefault('featureLabelPairs',[]).append(row);save();ck('actual source same controls native feature pixels labels on/off, no geometry/raw/camera writes '+name,all(q['width']>5 and q['height']>5 and q['distinctColors']>8 for z in row['checks'] for q in z['pair']) and row['before']==row['after'] and row['cameraBefore']==row['cameraAfter'] and row['rawBefore']==row['rawAfter'] and row['writesBefore']==row['writesAfter'] and row['offLayout'] is None)
 click(p,'#show-labels');settle(p)

def actual_silent_startup_drift(browser,phase,mode):
 gate=SOURCES['session' if phase=='teaching' else 'geometry'][0];c=context(browser,source_gate=gate);seed=page_new(c);seed.goto(origin+'/qa-lifecycle-host');A=FIXTURE['register-free-1'];B=FIXTURE['reverse-10'];safe_eval(seed,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,A])
 p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);safe_wait(p,'()=>window.__qaSourceGates.length===1',timeout=45000);body=original_body_gate_receipt(p,p,p.main_frame,gate);before=storage_passive(p);initial=1 if phase=='teaching' else 4;initial_blobs=safe_eval(p,'window.__qaBlobModules');ck('actual original native body held after exact response finished and startup raw bound '+phase+'-'+mode,original_body_gate_valid(body,gate) and before['state']['raw']==A and before['state']['reads']==initial and before['state']['writes']==0 and before['held']==[] and before['state']['canvasHidden'] and len(initial_blobs)==(0 if phase=='teaching' else 1))
 # Native original same-document external write produces no receiving
 # StorageEvent. Separate denial only changes QA Storage getItem adapter.
 mark=NATIVE.mark_preaction(body['nativePreAction'],'silent-'+phase+'-'+mode);body['nativeActionMark']=mark;issued=time.monotonic_ns()
 if mode=='drift':safe_eval(p,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,B])
 else:safe_eval(p,'()=>window.__qaDenyRead=true')
 returned=time.monotonic_ns();NATIVE.finish_action_mark(mark,issued,returned);save()
 changed=storage_passive(p);changed_observed_ns=time.monotonic_ns();ck('actual silent native raw change or read-denial armed without product getter '+phase+'-'+mode,changed['state']['raw']==(B if mode=='drift' else A) and changed['state']['reads']==initial and changed['state']['writes']==0 and changed['state']['sequence']==0 and not any(q['local'] and q['trusted'] and q['key']==KEY for q in changed['events']))
 safe_eval(p,'()=>{for(const fn of window.__qaSourceGates.splice(0))fn()}');safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=45000);p.wait_for_load_state('networkidle',timeout=15000)
 final=storage_passive(p);released=safe_eval(p,'()=>({receipt:window.__qaExactSourceGateSnapshot(),life:window.__qaLifecycle,modules:window.__qaBlobModules})');d=diag(p);row={'nativePageId':actual_page_id(p),'nativeActionObservedNs':changed_observed_ns,'phase':phase,'mode':mode,'before':before,'changed':changed,'body':body,'released':released,'finalBeforeGetter':final,'afterGetter':d,'requestedOriginalSources':all_original_starts.get(p,[])};result.setdefault('silentStartup',[]).append(row);save()
 own_paths=[q['url'] for q in row['requestedOriginalSources']];wanted=[origin+v[0] for k,v in SOURCES.items() if phase=='geometry' or k!='geometry']
 ck('actual silent startup raw drift/denial after exact held digest refuses further source and bound controller '+phase+'-'+mode,source_gate_body_valid(released['receipt'],gate,True) and collections.Counter(own_paths)==collections.Counter(wanted) and final['state']['reads']==initial+1 and final['state']['writes']==final['state']['attempts']==final['state']['sequence']==0 and state_withdrawn(final['state']) and final['held']==[] and final['state']['raw']==(B if mode=='drift' else A) and d['authority'] is None and not d['ready'] and not d['poseVisible'] and len(released['modules'])==(0 if phase=='teaching' else 1) and (phase=='teaching' or released['modules'][0]['sha256']==SOURCES['session'][2] and released['modules'][0]['revoked']))
 if phase=='teaching':
  # Independent actual same-document source-specific passive receipt, all
  # side bodies/digests complete before no new original source/Blob.
  doc=next(q['documentId'] for q in released['life'] if q['kind']=='exact-source-response-gated');native_rows=[q for q in result.get('blobDocumentReceipts',[]) if q['pageId']==source_page_ids[p] and q['receipt']['documentId']==doc];evidence=[]
  for k,v in SOURCES.items():
   if k in ['session','geometry']:continue
   path,size,digest=v;rr=[q['receipt'] for q in native_rows if q['receipt'].get('sourcePath')==path and q['receipt']['event'].startswith('teaching-side-')];names=[q['event'] for q in rr];passed=False
   if names==['teaching-side-fetch','teaching-side-body','teaching-side-digest-enter','teaching-side-digest-return']:
    f,b,e,h=rr;passed=f['requestURL']==f['responseURL']==origin+path and f['status']==200 and f['cacheControl']=='no-store' and f['contentType']==exact_mime(path) and f['contentLength']==str(size) and f['contentEncoding'] is None and f['location'] is None and f['responseRedirected'] is False and f['responseType']=='basic' and f['requestNoStore'] and f['originalResponseIdentity'] and b['sameOriginalResponse'] and b['bodyUsed'] and b['bytes']==size and b['calls']==1 and e['sameOriginalBuffer'] and h['sameOriginalBuffer'] and h['sha256']==digest and h['bytes']==size and e['calls']==h['calls']==1 and all(q['originalNativePromiseReturned'] for q in rr)
   evidence.append({'path':path,'rows':rr,'pass':passed})
  row['exactOtherTeachingBodies']=evidence;row['sameDocumentBlobEvents']=[q for q in native_rows if q['receipt']['event'].startswith('blob-')];save();ck('actual silent retirement all six side native exact original digests and no same-document Blob '+mode,len(evidence)==6 and all(q['pass'] for q in evidence) and not row['sameDocumentBlobEvents'])
 close_context(c)
def actual_sources_and_entry(browser):
 for key,(url,n,digest) in SOURCES.items():
  b=(args.public/url.lstrip('/')).read_bytes();ck('actual built original source pin '+key,len(b)==n and sha(b)==digest)
  x=bytearray(b);x[3]^=1;modified=bytes(x);overrides[url]=modified;c=context(browser);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
  safe_wait(p,'()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=45000);d=diag(p);resp=response_objects[(p,origin+url)][-1];body=resp.body()
  with urlopen(origin+url) as rr:refetch=rr.read();status=rr.status;refetch_url=rr.geturl();refetch_cache=rr.headers.get('Cache-Control')
  NATIVE.retain_poison(p,key,3,b,modified,'first-XOR3',refetch);row={'nativePageId':actual_page_id(p),'source':key,'url':url,'expectedOriginalSHA':digest,'mutationSHA':sha(modified),'actualBodySHA':sha(body),'actualRefetchSHA':sha(refetch),'browserStatus':resp.status,'refetchStatus':status,'refetchURL':refetch_url,'browserCache':resp.headers.get('cache-control'),'refetchCache':refetch_cache,'sourceStatus':safe_text(p.locator('#source-status')),'actual':d,'writes':counts(p)['writes'],'raw':session_raw(p),'leaseHeld':safe_eval(p,"async k=>(await navigator.locks.query()).held.some(x=>x.name===k)",KEY)};result.setdefault('sourceNegatives',[]).append(row);save()
  ck('actual same-length original source negative no lease/write '+key,len(modified)==n and sha(modified)!=digest and resp.status==status==200 and resp.url==refetch_url==origin+url and resp.headers.get('cache-control')==refetch_cache=='no-store' and body==refetch==modified and not d['ready'] and d['authority'] is None and not d['poseVisible'] and d['actual'] is None and row['writes']==0 and row['raw'] is None and not row['leaseHeld'] and p.locator('#next').is_disabled() and p.locator('#model').is_hidden())
  close_context(c);del overrides[url]
 solver_url=SOURCES['session'][0];original=(args.public/solver_url.lstrip('/')).read_bytes();x=bytearray(original);x[4]^=1;poison[solver_url]={'count':0,'modified':bytes(x)};c=context(browser);p=page_new(c);ready(p);ck('one actual verified solver fetch, never second unverified executable source fetch',poison[solver_url]['count']==1);NATIVE.retain_poison(p,'session',4,original,poison[solver_url]['modified'],'second-XOR4-not-delivered');result['singleVerifiedFetch']={'nativePageId':actual_page_id(p),'actualSolverRequests':poison[solver_url]['count'],'secondResponseWouldHaveSHA':sha(poison[solver_url]['modified'])};del poison[solver_url];save()
 ck('actual known empty replay no automatic source write',session_raw(p) is None and counts(p)['writes']==0 and snapshot(p)['revision']==0)
 safe_eval(p,'async()=>{await document.fonts.ready;return true}');p.wait_for_load_state('networkidle',timeout=15000);settle(p)
 source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
 for key,(url,n,digest) in SOURCES.items():source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
 for m in PROGRAM:source_bytes(p,CURRENT+m,(args.public/urlsplit(CURRENT+m).path.lstrip('/')).read_bytes())
 for url in ['/vendor/three/three.module.js','/vendor/three/three.core.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/styles/viewer-theme.css','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/equipment/09-03/rear.webp']:
  source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
 orbit='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+orbit)][-1];body=resp.body();disk=(args.public/orbit.lstrip('/')).read_bytes()
 with urlopen(origin+orbit) as rr:refetch=rr.read();status=rr.status;orbit_final=rr.geturl();orbit_cache=rr.headers.get('Cache-Control')
 inpage=safe_eval(p,"""async u=>{const r=await fetch(u,{cache:'no-store'}),b=await r.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);return {url:r.url,status:r.status,size:b.byteLength,sha:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join(''),bom:Array.from(new Uint8Array(b,0,3))}}""",origin+orbit)
 result['orbitTransport']={'actualBrowserBodySHA':sha(body),'bodyBytes':len(body),'actualRefetchSHA':sha(refetch),'diskSHA':sha(disk),'actualInpage':inpage,'bodyStatus':resp.status,'refetchStatus':status,'refetchURL':orbit_final,'bodyCache':resp.headers.get('cache-control'),'refetchCache':orbit_cache};save()
 ck('exact OrbitControls BOM-only known CDP transport normalization',resp.status==status==200 and resp.url==orbit_final==origin+orbit and resp.headers.get('cache-control')==orbit_cache=='no-store' and disk==refetch and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and body==disk[3:] and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and inpage=={'url':origin+orbit,'status':200,'size':len(disk),'sha':sha(disk),'bom':[239,187,191]})
 safe_wait(p,'()=>window.__qaBlobModules.some(x=>x.sha256&&x.revoked)',timeout=15000);blob=safe_eval(p,'window.__qaBlobModules');result['verifiedOriginalSolverBlob']=blob;save();ck('actual verified original executable mathematical module exact Blob and revoked',len(blob)==1 and blob[0]['size']==SOURCES['session'][1] and blob[0]['sha256']==SOURCES['session'][2] and blob[0]['type']=='text/javascript' and blob[0]['url'].startswith('blob:'+origin+'/') and len(blob[0]['url'])>len('blob:'+origin+'/') and blob[0]['revoked'])
 renderer=safe_eval(p,"""()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),vendor:gl.getParameter(x.UNMASKED_VENDOR_WEBGL),renderer:gl.getParameter(x.UNMASKED_RENDERER_WEBGL),lost:gl.isContextLost(),attached:c.hasAttribute('data-bts-3d'),dpr:devicePixelRatio}}""");result['actualRenderer']=renderer;save();ck('actual headful Chrome software WebGL2 and original shared theme attach',args.headful and renderer['attached'] and not renderer['lost'] and 'WebGL 2' in renderer['version'] and 'SwiftShader' in renderer['renderer'] and renderer['dpr']==1)
 source_materials(p);d=render_report(p,'initial');full=json.loads((args.public/SOURCES['archive'][0].lstrip('/')).read_bytes());ck('actual source full archived ideal report and explicit no real operation or hardware connection',d['diagnostic']['originalDiagnostic']==full and all(x in safe_inner_text(p.locator('main')) for x in ['NO HARDWARE CONNECTION','This is not an instrument operating interface','All terminals and the rear panel are inert.','One complete original result is archived in the repository.','The other five numerical examples are re-evaluated','The curve shown is not a measured sweep.']))
 return c,p
def desktop_cases(c,p):
 capture(p,'ordinary-desktop-light.png');click(p,'#focus');settle(p)
 for k in METRIC+MACROS:metric(p,'metric-light-'+k+'.png',k)
 click(p,'#focus');settle(p)
 for kind,view in [('rear_panel','rear'),('lcd','panel'),('jack_sense_hi','controls'),('jack_force_hi','controls'),('jack_sense_lo','controls'),('jack_force_lo','controls'),('jack_earth','controls'),('sense_mode','controls')]:source_ray(p,kind,view,'inert-'+kind)
 d=source_ray(p,'output_key','controls','source-key-first-point',{'type':'next'});ck('actual original key selected fixed point index1 only',snapshot(p)['point']==1 and d['diagnostic']['fixtureId']=='register-free')
 d=source_ray(p,'rotary_encoder','controls','source-encoder-next-archive',{'type':'caseNext'});ck('actual original encoder next fixed archive, no output',snapshot(p)['point']==0 and d['diagnostic']['fixtureId']=='register-limited')
 native_select(p,'#cursor',10,{'type':'seek','point':10},'native-limited-end');v=native_report(p,'limited');ck('actual original ideal limited reference fixed value and flag',[v['p']['dutV'],v['p']['currentA'],v['p']['compliance']]==[.5,.0005,True])
 native_select(p,'#fixture','reverse',{'type':'fixture','id':'reverse'},'native-reverse');native_select(p,'#cursor',10,{'type':'seek','point':10},'native-reverse-end');v=native_report(p,'reverse');ck('actual original ideal signed opposite archive value and flag',[v['p']['dutV'],v['p']['currentA'],v['p']['compliance']]==[-.5,-.0005,True]);retain(p,'reverse-final');raw=session_raw(p);exact=download(p,'#export-raw','actual-original-operator-session.json');ck('actual native exact canonical session export bytes',exact==raw.encode())
 chart_capture(p,'desktop-light-timeline','timeline-map');chart_capture(p,'desktop-light-summary','summary-map');label_pair(p,'desktop-light-control-pair')
 click(p,'#theme');click(p,'#focus');settle(p)
 for k in METRIC+MACROS:metric(p,'metric-dark-'+k+'.png',k)
 click(p,'#focus');chart_capture(p,'desktop-dark-timeline','timeline-map');chart_capture(p,'desktop-dark-summary','summary-map');label_pair(p,'desktop-dark-control-pair');ck('actual light/dark identical original archive',session_raw(p)==raw)
 native_select(p,'#fixture','local',{'type':'fixture','id':'local'},'native-local');native_select(p,'#cursor',10,{'type':'seek','point':10},'native-local-end');v=native_report(p,'local');ck('actual original mathematical apparent ideal fields without actual circuitry',[v['p'][k] for k in ['dutV','terminalV','sensedV']]+[v['originalDiagnostic']['apparentOhm']]==[.1,.11,.11,110])
 native_select(p,'#fixture','remote',{'type':'fixture','id':'remote'},'native-remote');native_select(p,'#cursor',10,{'type':'seek','point':10},'native-remote-end');v=native_report(p,'remote');ck('actual original mathematical intrinsic ideal fields without real circuitry',[v['p'][k] for k in ['dutV','terminalV','sensedV']]+[v['originalDiagnostic']['apparentOhm']]==[.1,.11,.1,100])
 import_bytes(p,'fixed-refusal-disconnected',FIXTURE['disconnected-0'].encode());v=native_report(p,'disconnected');ck('actual original fixed unavailable case refuses data, no invented reading',v['refused'] and v['p'] is None and p.locator('#next').is_disabled() and p.locator('#cursor').is_disabled() and safe_text(p.locator('#ideal-current'))=='—');chart_capture(p,'refusal-dark-timeline','timeline-map');chart_capture(p,'refusal-dark-summary','summary-map')
 native_select(p,'#fixture','invalid',{'type':'fixture','id':'invalid'},'native-invalid-refusal');v=native_report(p,'invalid');ck('actual original fixed invalid case refuses data',v['refused'] and v['originalDiagnostic'] is None);close_context(c)
def portable_cases(browser):
 # Each distinct case starts with a new real context. Every one of 71
 # exact local-file import/export/report is exercised; the final point of
 # each finite case plus refusal/combined/held/cap has new peer and reload.
 groups=[[k for k in FIXTURE if k.startswith(case+'-')] for case in FIXTURE_IDS]+[['combined'],['held'],['cap-terminal']]
 assert sum(len(g) for g in groups)==71 and all(groups)
 for group in groups:
  c=context(browser);p=page_new(c);ready(p)
  for key in group:
   expected=FIXTURE[key];import_bytes(p,'portable-'+key,expected.encode());d=render_report(p,'portable-'+key);ck('actual exact Node-sourced fixed case and point '+key,d['authority']['session']['snapshot']==json.loads(expected)['snapshot'] and session_raw(p)==expected)
   rb=download(p,'#export-raw','portable-'+key+'.json');ck('actual native Node-sourced archive roundtrip '+key,rb==expected.encode());browser_index['portable'].append({'name':key,'raw':rb.decode(),'sha256':sha(rb)});browser_index['imports'].append({'name':key,'raw':expected,'sha256':sha(expected.encode())});native_report(p,'portable-'+key);save()
  key=group[-1];expected=FIXTURE[key];peer=page_new(c);ready(peer,False);wait_peer(peer);ck('actual benign no-event peer exact raw/lease exclusion '+key,session_raw(peer)==expected and not diag(peer)['authority']['writer'] and diag(peer)['poseVisible'] and counts(peer)['writes']==0);browser_index['peers'].append({'name':key+'-peer','raw':session_raw(peer),'sha256':sha(expected.encode())});save()
  p.wait_for_load_state('networkidle',timeout=15000);close_page(p);unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual successor exclusive lease and exact bound raw unchanged '+key,session_raw(peer)==expected and counts(peer)['writes']==0);peer.wait_for_load_state('networkidle',timeout=15000);close_page(peer);reloaded=page_new(c);ready(reloaded);ck('actual independent reload canonical exact '+key,session_raw(reloaded)==expected and diag(reloaded)['authority']['session']['raw']==expected and counts(reloaded)['writes']==0);browser_index['peers'].append({'name':key+'-reload','raw':session_raw(reloaded),'sha256':sha(expected.encode())});save();close_context(c)
def narrow_cases(browser):
 c=context(browser,{'width':390,'height':844});p=page_new(c);ready(p);import_bytes(p,'narrow-archive',FIXTURE['reverse-10'].encode());n=counts(p)['writes'];raw=session_raw(p)
 for theme in ['light','dark']:
  if theme=='dark':click(p,'#theme')
  set_view(p,'overall');safe_eval(p,'window.scrollTo(0,0)');settle(p);capture(p,'narrow-top-'+theme+'.png',prepare=False,full=False)
  before=layout(p);camera=diag(p)['camera'];safe_eval(p,'()=>{window.__qaTrackEntryWheel=true;window.__qaWheelEvents=[]}');p.mouse.move(4,400);p.mouse.wheel(0,300);settle(p);safe_wait(p,'()=>scrollY>0',timeout=15000)
  wheel=safe_eval(p,'window.__qaWheelEvents');after=layout(p);result.setdefault('narrowWheel',[]).append({'theme':theme,'before':before,'after':after,'events':wheel,'cameraBefore':camera,'cameraAfter':diag(p)['camera']});save();ck('actual trusted ordinary page gutter scroll without source zoom '+theme,bool(wheel) and all(e['trusted'] and not e['targetOnModel'] and not e['focus'] and e['x']<before['canvas']['x'] for e in wheel) and after['scrollY']>0 and diag(p)['camera']==camera and session_raw(p)==raw and counts(p)['writes']==n)
  rr=capture(p,'narrow-ordinary-'+theme+'.png',prepare=True);ck('actual ordinary narrow strictly full canvas at unchanged source metric '+theme,not rr['layout']['focus'] and rr['layout']['scrollY']>0 and rr['cameraAfter']['horizontalWidthM']==.70 and rr['cameraAfter']['zoom']==1)
  click(p,'#focus');settle(p)
  for k in ['overall','panel','controls']:metric(p,'narrow-focus-'+theme+'-'+k+'.png',k)
  label_pair(p,'narrow-'+theme+'-control-pair');click(p,'#focus');settle(p);chart_capture(p,'narrow-'+theme+'-timeline','timeline-map');chart_capture(p,'narrow-'+theme+'-summary','summary-map');ck('actual narrow both themes immutable archive and geometry presentation '+theme,session_raw(p)==raw and counts(p)['writes']==n)
 close_context(c)
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS);result['browser']=browser.version;browser_index['browser']=browser.version;save()
  stage('eight exact original same-length browser negatives and positive publisher/source receipts');c,p=actual_sources_and_entry(browser)
  stage('actual metric original exterior signed passive examples, inert terminals and native pointer selection');desktop_cases(c,p);pointer_negative_cases(browser)
  stage('actual all 71 exact portable histories and 11 genuine independent exclusive peers/reloads');portable_cases(browser)
  stage('actual real file consent/forensic raw preservation/source reserve/storage faults and real GL');actual_file_authority_cases(browser);actual_storage_faults(browser);actual_graphics(browser)
  stage('actual original native held body startup guard, sticky trusted own-area event and real lifecycle')
  for phase in ['teaching','geometry']:
   for mode in ['drift','deny']:actual_silent_startup_drift(browser,phase,mode)
  for phase in ['teaching','geometry','pending']:
   for kind in ['B','clear']:exact_controlled_storage_case(browser,phase,kind,font_gate=(phase=='pending' and kind=='clear'))
  exact_controlled_storage_case(browser,'pending','clear',changed_theme=True);actual_natural_peer_and_foreign(browser)
  for k in ['before-teaching','before-geometry','pending','established']:lifecycle_case(browser,k)
  stage('actual narrow ordinary and metric source views, native signed graph labels in both themes');narrow_cases(browser)
  stage('actual positive original deferred shared theme callback and before-getter stale refusal');actual_external_station_theme(browser);theme_actual(browser)
  stage('exact complete receipt inventory and strict no failed native requests')
  browser_index['actualRaws']=[{'raw':x['raw'],'sha256':x['sha256']} for k in ['portable','peers','imports'] for x in browser_index[k]]+[{'raw':(args.out/x['file']).read_text(),'sha256':x['sha256']} for x in browser_index['operator']]
  ck('actual all 71 portable imports/roundtrips and 22 independent exact peer/reloads and operator histories',len(browser_index['portable'])==len(browser_index['imports'])==71 and len(browser_index['peers'])==22 and len(browser_index['operator'])>=16 and len(browser_index['reports'])==77)
  required=['ordinary-desktop-light.png']+['metric-'+t+'-'+k+'.png' for t in ['light','dark'] for k in METRIC+MACROS]+['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','ordinary']]+['narrow-focus-'+t+'-'+k+'.png' for t in ['light','dark'] for k in ['overall','panel','controls']]+[t+'-'+m+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark','refusal-dark'] for m in ['timeline','summary']]+[t+'-control-pair-labels-'+v+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for v in ['on','off']]
  ck('all mandatory actual composed screenshots, ten native charts and four original control feature label pairs retained',len(result['screens'])==len(required) and len({x['file'] for x in result['screens']})==len(required) and {x['file'] for x in result['screens']}==set(required) and len(result['displayProofs'])==10 and len(result.get('featureLabelPairs',[]))==4 and not result['captureFailures'] and all((args.out/q['file']).is_file() and sha((args.out/q['file']).read_bytes())==q['sha256'] for q in result['screens']+result['displayProofs']+[q for row in result['featureLabelPairs'] for z in row['checks'] for q in z['pair']]))
  result['blobNetworkDiagnosis']=blob_network_diagnosis(result.get('blobDocumentReceipts',[]),result.get('blobNativeRequests',[]),result['requestFailures'],result.get('blobDiagnosticAnomalies',[]),result.get('blobFrameNavigations',[]));save()
  result['retiredTeachingDiagnosis']=retired_teaching_diagnosis(result.get('blobDocumentReceipts',[]),result.get('blobNativeRequests',[]),result.get('blobFrameNavigations',[]),result.get('controlledNativeStorage',[]),result.get('lifecycleEvidence',[]),result['blobNetworkDiagnosis']);save()
  result['httpFailures']=[x for x in result['requests'] if x['url'].startswith(('http://','https://')) and not strict_local_http(x)];start_counts=collections.Counter((x['url'],x['method']) for x in result['requestStarts']);finished_counts=collections.Counter((x['url'],x['method']) for x in result['requestFinished']);response_counts=collections.Counter((x['url'],x['method']) for x in result['requests'] if x['url'].startswith(('http://','https://')));result['networkSummary']={'started':sum(start_counts.values()),'finished':sum(finished_counts.values()),'responses':sum(response_counts.values()),'unmatchedStarted':[{'url':k[0],'method':k[1],'count':n} for k,n in (start_counts-finished_counts).items()],'unmatchedResponse':[{'url':k[0],'method':k[1],'count':n} for k,n in (start_counts-response_counts).items()]};save()
  ck('actual all HTTP(S) local request exact status/completion, no failed request or console warning/error',not result['errors'] and not result['warnings'] and not result['requestFailures'] and not result['externalRequests'] and not result['httpFailures'] and start_counts==finished_counts==response_counts)
  ck('all exactly sixteen allowlisted chart visual checks observed once and no deferred nonvisual failures',len(result['visualChecks'])==len(CHART_VISUAL_NAMES) and {q['name'] for q in result['visualChecks']}==CHART_VISUAL_NAMES and all(sum(q['name']==n for q in result['checks'])==1 for n in CHART_VISUAL_NAMES) and result['visualFailures']==[q['name'] for q in result['visualChecks'] if q['pass'] is False] and all(q['pass'] is True or q in result['visualChecks'] for q in result['checks']))
  ck('actual passive original Blob script request identity exact originating document coverage','scriptCoverageCompleteForSuccessfulRun' in result['blobNetworkDiagnosis'] and result['blobNetworkDiagnosis']['scriptCoverageCompleteForSuccessfulRun'])
  ck('actual all seven exact original verified native teaching digests each retired source document no late Blob, genuine healthy import/revoke',result['retiredTeachingDiagnosis']['pass'])
  NATIVE.save();ck('actual native typed request ledger complete before separate independent union',not NATIVE.errors and len(NATIVE.docs)==len(NATIVE.final_docs) and len(NATIVE.preactions)==len(NATIVE.actionMarks)==10 and all(q['before']==q['after'] for q in NATIVE.flushes));ck('strict finite typed evidence serialization',not result['serializationAnomalies']);browser.close();result['materialComplete']=True;result['visualGatePassed']=not result['visualFailures'];stage('complete');save()
  print('MATERIAL COMPLETE; '+('ALL CHART VISUAL CHECKS PASS' if result['visualGatePassed'] else 'DEFERRED CHART VISUAL HOLD: '+', '.join(result['visualFailures'])),flush=True)
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 FONT_GATE.abort_pending();save();NATIVE.save();overrides.clear();poison.clear();server.shutdown()
