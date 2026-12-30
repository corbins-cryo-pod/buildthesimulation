"""Exact isolated standard production-dist cabinet documentary replay, source/authority/numerical evidence only."""
import argparse,base64,hashlib,json,math,pathlib,threading,traceback,time,collections
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from urllib.parse import urlsplit
from urllib.request import urlopen
from playwright.sync_api import sync_playwright
from PIL import Image,ImageFont
P=argparse.ArgumentParser()
for k in ['public','out','runtime22','runtime24']:P.add_argument('--'+k,type=pathlib.Path,required=True)
P.add_argument('--chrome',required=True);P.add_argument('--headful',action='store_true');args=P.parse_args();args.out.mkdir(parents=True,exist_ok=True)
CURRENT='/equipment-prototypes/07-01/current/';ENTRY=CURRENT+'index.html?evidence=1';KEY='bts.instrument.07-01.fixed-sash-replay.v1'
SOURCES={"geometry":["/equipment/07-01/cabinet.glb",1715436,"b015a56e1771f7e0d79582bd2a54daf69f5d97d29af79e1605f35c88e67d1c05"],"session":["/equipment/07-01/session.mjs",8582,"0c6c8f2b14048d9f93ea33b13b513472f290236d5318989ae79d41640173aec4"],"input":["/equipment/07-01/example-input.json",830,"773b690a62e6620eedbd321c42cfee94f619103b036d9521feeed9bd9dcb9637"],"archive":["/equipment/07-01/example-session.json",6382,"dd89d67beb5e24a9c35cc0f78a62b600bbd8ed75b809445587efb3efe56767f9"],"verification":["/equipment/07-01/verification.json",3976,"41a4f762546de1352ffa029432241a5564b260abcf7dbf129d90cc72911d03fe"],"geometryEvidence":["/equipment/07-01/geometry-verification.json",1836,"1a6a39b2a838acbb0e8ef3277f15e5188af1abe5a547f4de16a3a0d28a5c55e4"]}
STATION_TIMER_CALLBACK='()=>{if(themeTask!==task)return;themeTask=null;if(themeNotificationsRetired||departed||!scene||!grid||!graphicsOK()||ctrl?.view().session.unknown)return;setTheme()}'
PROGRAM=['app.mjs?viewer-theme=1','identity.mjs','state.mjs','controller.mjs','rig.mjs','labels.mjs','display.mjs','station.css']
FLAGS=['--no-sandbox','--disable-dev-shm-usage','--enable-webgl','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--force-device-scale-factor=1']
METRIC=['overall','front','rear','left','right'];MACROS=['panel','sash','deck','counter'];MAPS=['timeline-map','summary-map'];SOURCE_ROOT='Original Thermo Scientific 1305 cabinet 07-01'
CHART_NAMES={t+'-'+m for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['timeline','summary']}
CHART_VISUAL_NAMES={'actual native composed '+n+'.png' for n in CHART_NAMES}|{'actual source native chart backing and glyph ink '+n for n in CHART_NAMES}
FIXTURE_SHA='07e65b20997858c4b3bde94951eb7a6c37a4a24780ba7f14b3006da58e3fb54d'
FIXTURE_DATA=json.loads(args.runtime22.read_bytes());assert hashlib.sha256(args.runtime22.read_bytes()).hexdigest()==FIXTURE_SHA and args.runtime22.read_bytes()==args.runtime24.read_bytes()
FIXTURE={v['id']:v['raw'] for v in FIXTURE_DATA}
overrides={};poison={};server_requests=[]
class Handler(SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
 def end_headers(self):
  self.send_header('Cache-Control','no-store');super().end_headers()
 def do_GET(self):
  p=urlsplit(self.path).path;server_requests.append({'method':'GET','url':self.path})
  if p=='/qa-lifecycle-host':
   payload=b'<!doctype html><meta charset="utf-8"><title>Isolated lifecycle evidence host</title><script>window.receipts=[];addEventListener("message",e=>{if(e.origin===location.origin&&e.data?.qaCABINET0701===true)receipts.push(e.data)})</script>'
   self.send_response(200);self.send_header('Content-Type','text/html; charset=utf-8');self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  if p in poison:
   q=poison[p];q['count']+=1
   if q['count']>1:
    payload=q['modified'];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  if p in overrides:
   payload=overrides[p];self.send_response(200);self.send_header('Content-Type',self.guess_type(p));self.send_header('Content-Length',str(len(payload)));self.end_headers();self.wfile.write(payload);return
  super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(args.public.resolve())));threading.Thread(target=server.serve_forever,daemon=True).start();origin='http://127.0.0.1:'+str(server.server_port)
result={'scope':'actual isolated standard production dist; inert original documentary cabinet and fixed archived position/occupancy; no native Palace, biology or biosafety','checks':[],'requestStarts':[],'requestFinished':[],'requests':[],'requestFailures':[],'externalRequests':[],'errors':[],'warnings':[],'screens':[],'captureFailures':[],'rayHits':[],'rawRecords':[],'downloads':[],'serializationAnomalies':[],'labelChecks':[],'displayProofs':[],'waitingStage':'initial','physicalHeadset':False,'nativePalace':False,'hardwareConnected':False,'measured':False,'physicalOperation':False,'manufactured':False,'deviceConnection':False,'headfulRequested':args.headful,'requestedArguments':FLAGS,'materialComplete':False,'visualGatePassed':None,'visualChecks':[],'visualFailures':[]}
response_objects={};download_objects={}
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
 # source gate. Require positive same-document return receipts for all five
 # native verified digests, actual source retirement preceding the late
 # session digest, and no Blob creation/request at any point in those docs.
 # A destroyed document that never reports late execution is inconclusive,
 # not a manufactured cancellation or an observed passing continuation.
 session=SOURCES['session'];side_specs=[SOURCES[k] for k in ['input','archive','verification','geometryEvidence']]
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
   valid=events==want and q.get('duplicate') is False and q.get('requestURL')==q.get('responseURL')==origin+path and q.get('status')==200 and q.get('ok') is True and q.get('cacheControl')=='no-store' and q.get('contentLength')==str(size) and q.get('requestNoStore') is True and q.get('originalResponseIdentity') is True and q.get('originalNativePromiseReturned') is True and native(q.get('nativeFetchSource')) and source_stack(q.get('stack'),'fetchExact') and b.get('calls')==1 and b.get('argumentCount')==0 and b.get('sameOriginalResponse') is True and b.get('bodyUsed') is True and b.get('bufferType') is True and b.get('bytes')==size and b.get('originalNativePromiseReturned') is True and native(b.get('nativeBodySource')) and source_stack(b.get('stack'),'fetchExact') and e.get('calls')==d.get('calls')==1 and d.get('algorithm')=='SHA-256' and d.get('argumentCount')==2 and d.get('sameOriginalBuffer') is True and d.get('bytes')==size and d.get('receiverIsSubtle') is True and d.get('originalNativePromiseReturned') is True and native(d.get('nativeDigestSource')) and source_stack(d.get('stack'),'verifyBytes') and d.get('sha256')==digest and all(e.get(k)==d.get(k) for k in ['calls','algorithm','argumentCount','sameOriginalBuffer','bytes','receiverIsSubtle','nativeDigestSource','originalNativePromiseReturned','stack'])
   side.append({'path':path,'expectedBytes':size,'expectedSHA256':digest,'rows':rows,'allExact':valid,'digestReturnAtMs':d.get('atMs')})
  complete=positive_late and all(x['allExact'] for x in side)
  if departure and complete and replacement_valid:
   all_returns=[x['monotonicNs'] for x in session_rows if x['receipt'].get('kind')==expected[4]]+[r['monotonicNs'] for x in side for r in x['rows'] if r['receipt'].get('event')=='teaching-side-digest-return'];replacement_valid=len(all_returns)==5 and max(all_returns)<replacement[0]['monotonicNs']
  create=[x for x in document if x['receipt'].get('event') in ['blob-create','blob-hash','blob-revoke','blob-revoke-throw','blob-hash-error','blob-observer-error']]
  native_requests=[x for x in requests if x['pageId']==page_id and any(e.get('kind')=='request' and e.get('frame',{}).get('frameId')==frame_id and e.get('frame',{}).get('frameURL')==url for e in x['events'])]
  errors=[x for x in document if x['receipt'].get('event')=='teaching-side-observer-error']
  operands={'uniqueNativePageFrameDocument':bool(distinct_ids and chronology),'originalNamedNativeResponseFinishedAndExact':bool(body and original_body_gate_valid(body,session[0])),'actualSourceRetired':bool(retirement),'positiveLateSameOriginalDigest':bool(positive_late),'allFiveOriginalNativeDigestsExact':bool(complete),'genuineReplacementAfterObservedReturnOrSurvivingDocument':bool(replacement_valid),'noRetiredDocumentBlobCreationOrLifecycle':not create,'noRetiredFrameBlobRequest':not native_requests,'noSideObserverErrors':not errors}
  return {'case':label,'pageId':page_id,'frameId':frame_id,'documentId':doc_id,'sourceURL':url,'nativeOriginalBody':body,'documentInit':init,'documentRows':document,'sourceRetirement':native_ret,'retirementAtMs':ret_at,'sessionEvents':session_rows,'sideSources':side,'allFiveVerifiedAtMs':max([done['atMs']]+[x['digestReturnAtMs'] for x in side]) if complete else None,'sameFrameReplacement':replacement,'actualBlobCreationLifecycle':create,'actualNativeBlobRequests':native_requests,'observerErrors':errors,'operands':operands,'pass':all(operands.values()),'scope':'Observed positive original digest completion in retired document before no Blob request; no claim of execution after replacement.'}
 candidates=[]
 for kind in ['B','clear']:
  rows=[r for r in controlled if r.get('phase')=='teaching' and r.get('kind')==kind and not r.get('changedTheme')];candidates.append(actual_case('teaching-'+kind,only(rows),False))
 candidates.append(actual_case('before-teaching',only([r for r in lifecycle if r.get('kind')=='before-teaching']),True))
 retired_ids={(x['pageId'],x['documentId']) for x in candidates};healthy=[]
 for row in blob_diagnosis.get('allRequests',[]):
  c=row.get('matchedCreate') or {};a=c.get('receipt',{});rev=only(row.get('revocations',[]));z=rev.get('receipt',{});events=row.get('nativeRequest',{}).get('events',[])
  if row.get('originalTeachingSolverHashMatches') is True and row.get('createIdentityValid') is True and row.get('hashMatch') is True and (c.get('pageId'),a.get('documentId')) not in retired_ids and len(events)==3 and [x['kind'] for x in events]==['request','response','requestfinished'] and not row.get('sameURLFailures') and z.get('url')==a.get('url') and z.get('blobId')==a.get('blobId') and z.get('documentId')==a.get('documentId') and rev.get('pageId')==c.get('pageId') and z.get('index',0)>a.get('index',0) and z.get('receiverIsURL') is True and z.get('argumentCount')==1 and native(z.get('nativeFunction')) and source_stack(z.get('stack'),'loadTeaching'):
   healthy.append({'requestId':row['nativeRequest']['requestId'],'pageId':c['pageId'],'documentId':a['documentId'],'sourceSHA256':row['hashes'][0]['receipt']['sha256'],'create':c,'revoke':rev,'nativeEvents':events})
 return {'scope':'Strict observed all-five verified native source continuation in each actual retired document; genuine pagehide receipt is required, no inference after destroyed document; positive actual healthy original Blob import and exact revoke preserved.','cases':candidates,'healthyExactOriginalImports':healthy,'sideObserverErrors':[x for x in records if x['receipt'].get('event')=='teaching-side-observer-error'],'pass':len(candidates)==3 and len(retired_ids)==3 and all(x['pass'] for x in candidates) and bool(healthy) and not any(x['receipt'].get('event')=='teaching-side-observer-error' for x in records)}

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
 result['serverRequests']=server_requests;safe=evidence_value(result,'result');safe_index=evidence_value(browser_index,'runtime');safe['serializationAnomalies']=list(result['serializationAnomalies'])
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
def diag(page):return safe_eval(page,'()=>{const d=window.__cabinet0701Inspection?.();if(d?.authority?.session?.raw===String.fromCharCode(120,0,55296,13,10)){const a=d.authority,s=a.session;return {...d,authority:{...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:s.raw.length},(_,i)=>s.raw.charCodeAt(i))}}}}return d}')
def session_raw(page):
 raw=safe_eval(page,'k=>window.__qaPeek(k)',KEY)
 if raw is not None and not isinstance(raw,str):raise ValueError('Malformed exact sentinel cannot be treated as absent ordinary raw; use numeric forensic receipt')
 return raw
def counts(page):return safe_eval(page,'()=>({reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,events:window.__qaEvents})')
def snapshot(page):return diag(page)['authority']['session']['snapshot']
source_request_ids={};source_page_ids={};source_frame_ids={};source_request_records={};source_response_objects={}
blob_request_ids={};blob_request_records={}
BLOB_DIAGNOSTIC_PREFIX='__BTS0701_QA_BLOB__:'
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
def monitor(page):
 def response(r):
  result['requests'].append({'status':r.status,'url':r.url,'page':str(page.url),'method':r.request.method,'resourceType':r.request.resource_type,'cacheControl':r.headers.get('cache-control')})
  if r.url.startswith(origin+'/'):response_objects.setdefault((page,r.url),[]).append(r)
  observed_blob_request(page,r.request,'response',status=r.status,responseURL=r.url,contentType=r.headers.get('content-type'),contentLength=r.headers.get('content-length'),sameRequest=r.request in blob_request_ids)
  q=source_request_row(page,r.request)
  if q is not None:
   source_response_objects[r.request]=r;q['events'].append({'kind':'response','monotonicNs':time.monotonic_ns(),'status':r.status,'url':r.url,'cacheControl':r.headers.get('cache-control'),'contentLength':r.headers.get('content-length'),'frameURL':r.request.frame.url,'sameRequest':r.request in source_request_ids})
 def got_download(d):
  row={'url':d.url,'suggestedName':d.suggested_filename};result['downloads'].append(row);download_objects.setdefault(page,[]).append(row)
 def request_start(r):
  if r.url.startswith(('http://','https://')):
   result['requestStarts'].append({'url':r.url,'method':r.method,'resourceType':r.resource_type});
   if not r.url.startswith(origin+'/'):result['externalRequests'].append(r.url)
   source_request_row(page,r,True)
  observed_blob_request(page,r,'request')
 def request_finished(r):
  observed_blob_request(page,r,'requestfinished')
  if r.url.startswith(('http://','https://')):result['requestFinished'].append({'url':r.url,'method':r.method,'resourceType':r.resource_type})
  q=source_request_row(page,r)
  if q is not None:q['events'].append({'kind':'requestfinished','monotonicNs':time.monotonic_ns(),'frameURL':r.frame.url})
 def request_failed(r):
  observed_blob_request(page,r,'requestfailed',failure=r.failure)
  result['requestFailures'].append({'url':r.url,'failure':r.failure,'method':r.method,'resourceType':r.resource_type})
  q=source_request_row(page,r)
  if q is not None:q['events'].append({'kind':'requestfailed','monotonicNs':time.monotonic_ns(),'failure':r.failure,'frameURL':r.frame.url})
 page.on('download',got_download);page.on('response',response);page.on('request',request_start);page.on('requestfinished',request_finished)
 page.on('requestfailed',request_failed);page.on('pageerror',lambda e:result['errors'].append(str(e)));page.on('console',lambda e:observed_console(page,e));page.on('framenavigated',lambda fr:observed_frame_navigation(page,fr))
def context(browser,viewport=None,deny_start=False,gate_lease=False,no_locks=False,source_gate=None,deny_accessor_start=False):
 c=browser.new_context(viewport=viewport or {'width':1600,'height':1200},device_scale_factor=1,color_scheme='light',accept_downloads=True)
 c.add_init_script("""(()=>{
 // Native debug-only observer transport has no awaited continuation and
 // carries no raw session text. Console error/warning gate is unchanged.
 const qaDocumentId=crypto.randomUUID(),qaTimeOrigin=performance.timeOrigin,qaDebug=console.debug;
 let qaBlobEventIndex=0;
 const blobObserve=(event,detail={})=>{try{const row={event,documentId:qaDocumentId,documentURL:location.href,documentOrigin:location.origin,frameName:window.name,topWindow:window.parent===window,timeOrigin:qaTimeOrigin,index:++qaBlobEventIndex,atMs:performance.now(),...detail};Reflect.apply(qaDebug,console,['__BTS0701_QA_BLOB__:'+JSON.stringify(row)]);return row}catch{return null}};
 blobObserve('document-init');
 const K='bts.instrument.07-01.fixed-sash-replay.v1',area=window.localStorage,origGet=Storage.prototype.getItem,origSet=Storage.prototype.setItem,origClear=Storage.prototype.clear;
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
 window.__qaOperatorEvents=[];window.__qaMotionActive=false;window.__qaMotionWitnesses=[];for(const type of ['pointerdown','pointerup','click','change','input'])document.addEventListener(type,e=>{if(['model','cursor','fixture','next','previous','recover','lease'].includes(e.target.id))window.__qaOperatorEvents.push({type,trusted:e.isTrusted,id:e.target.id,value:e.target.value??null,x:e.clientX??null,y:e.clientY??null,raw:safeRaw(origGet.call(area,K)),writes:window.__qaWrites})},true);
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
   observedRenderers.add(r);window.__qaAttachedRenderer=r;const actualRender=r.render.bind(r);r.render=(scene,camera)=>{const source=scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),witness=window.__qaTrackRenderWitness?{callbackId:window.__qaActiveThemeCallback,raw:safeRaw(origGet.call(area,K)),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden,boundIDs:['SashAssembly','Counterweight'].map(k=>source?.getObjectByName(k)?.uuid??null)}:null;const call=window.__qaTrackStorageChronology?chronology('underlying-render-enter',{raw:chronologyRaw(),stack:chronologyStack(),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden}):null;let completed=false;try{const result=actualRender(scene,camera);window.__qaActualFrame={scene,camera,sequence:++window.__qaRenderSequence};completed=true;if(witness){window.__qaRenderWitnesses.push({...witness,sequence:window.__qaRenderSequence});if(window.__qaRenderWitnesses.length>80)window.__qaRenderWitnesses.shift()}return result}finally{if(call!==null)chronology('underlying-render-exit',{call,completed,raw:chronologyRaw(),sceneUUID:scene.uuid,cameraUUID:camera.uuid,sourceUUID:source?.uuid??null,sourceVisible:!!source?.visible,canvasVisible:!r.domElement.hidden})}};
  }return r}})}
 });
 // Install an outer passive observer AFTER the actual corrected station
 // constructor has wrapped the attached renderer. It merely calls that
 // exact existing method once with the same receiver/arguments and records
 // the actual return/raw/read/write/visibility/inner sequence before/after.
 // It never calls render itself, never grants access, never resets state.
 window.__qaInstallStationBoundaryWitness=()=>{const r=window.__qaAttachedRenderer,f=window.__qaActualFrame,station=r?.render;if(!r||!f||r.domElement!==document.querySelector('#model')||typeof station!=='function')throw Error('Actual attached station renderer missing');const guardSource=Function.prototype.toString.call(station);
  if(!guardSource.includes('currentForDisplay()')||!guardSource.includes('attachedRender(s,c)')||!guardSource.includes('drawing||instance!==renderer'))throw Error('Actual station draw boundary missing');
  const capture=(s,c)=>{const src=s.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),last=window.__qaActualFrame;return {sequence:window.__qaRenderSequence,raw:safeRaw(origGet.call(area,K)),reads:window.__qaReads,writes:window.__qaWrites,sceneUUID:s.uuid,cameraUUID:c.uuid,sourceUUID:src?.uuid??null,sameScene:s===last?.scene,sameCamera:c===last?.camera,sourceVisible:!!src?.visible,canvasVisible:!r.domElement.hidden,labelsVisible:!document.querySelector('#labels').hidden,sliceVisible:!document.querySelector('#timeline-map').hidden,monitorVisible:!document.querySelector('#summary-map').hidden,boundIDs:['SashAssembly','Counterweight'].map(k=>src?.getObjectByName(k)?.uuid??null)}};
  r.render=function(s,c){if(!window.__qaTrackRenderWitness)return station.call(this,s,c);const w={callbackId:window.__qaActiveThemeCallback,receiverIsRenderer:this===r,before:capture(s,c),returned:null,thrown:null};try{const out=station.call(this,s,c);w.returned=out??null;return out}catch(err){w.thrown=String(err);throw err}finally{w.after=capture(s,c);window.__qaBoundaryWitnesses.push(w);if(window.__qaBoundaryWitnesses.length>80)window.__qaBoundaryWitnesses.shift()}};
  return {guardSource,actualThemeAttach:r.domElement.hasAttribute('data-bts-3d'),sceneUUID:f.scene.uuid,cameraUUID:f.camera.uuid,sourceUUID:f.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01')?.uuid??null,boundIDs:['SashAssembly','Counterweight'].map(k=>f.scene.getObjectByName(k)?.uuid??null),sequence:f.sequence}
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
 window.__qaCaptureStorageState=()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),q=id=>document.querySelector(id);return {raw:safeRaw(origGet.call(area,K)),reads:window.__qaReads,writes:window.__qaWrites,attempts:window.__qaAttempts,sequence:window.__qaRenderSequence,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasHidden:q('#model')?.hidden??null,labelsHidden:q('#labels')?.hidden??null,chartsHidden:!!q('#timeline-map')?.hidden&&!!q('#summary-map')?.hidden,authorityText:q('#authority')?.textContent??null,revisionText:q('#session-revision')?.textContent??null,reportDisabled:!!q('#report-json')?.disabled,summaryDisabled:!!q('#report-json')?.disabled,rawExportDisabled:!!q('#export-raw')?.disabled,leaseDisabled:!!q('#lease')?.disabled,externalRestoreCount:window.__qaExternalRestoreCount}};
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
 const nativeAdd=window.addEventListener.bind(window),lifePost=(kind,extra={})=>{const row={qaCABINET0701:true,kind,path:location.pathname,documentId:qaDocumentId,documentURL:location.href,atMs:performance.now(),timeOrigin:qaTimeOrigin,raw:safeRaw(origGet.call(area,K)),writes:window.__qaWrites,attempts:window.__qaAttempts,canvasHidden:document.querySelector('#model')?.hidden??null,labelsHidden:document.querySelector('#labels')?.hidden??null,timelineHidden:document.querySelector('#timeline-map')?.hidden??null,summaryHidden:document.querySelector('#summary-map')?.hidden??null,sourceStatus:document.querySelector('#source-status')?.textContent??null,authorityText:document.querySelector('#authority')?.textContent??null,...extra};window.__qaLifecycle.push(row);if(window.parent!==window)window.parent.postMessage(row,location.origin);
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
 window.addEventListener=function(type,fn,opts){const isSource=type==='storage'&&typeof fn==='function'&&fn.name==='handleStorage',registered=isSource?observedStorageListener(fn,opts):fn;const ret=nativeAdd(type,registered,opts);if(isSource)nativeAdd(type,passiveStorage);if(type==='pagehide'&&fn?.name==='handlePageHide'){window.__qaPagehideRegistered=true;nativeAdd(type,e=>{const native=e.isTrusted&&e.currentTarget===window&&(e.target===window||e.target===document);if(native)window.__qaDepartedObserved=true;const diagnostic=window.__cabinet0701Inspection?.();lifePost('pagehide-after-source',{trusted:e.isTrusted,currentTargetWindow:e.currentTarget===window,targetWindow:e.target===window,targetDocument:e.target===document,persisted:e.persisted,exactSourceGate:window.__qaExactSourceGateSnapshot?.()??null,ready:diagnostic?.ready??false,closed:diagnostic?.authority?.closed??null,writer:diagnostic?.authority?.writer??null,lease:diagnostic?.authority?.lease??null,unknown:diagnostic?.authority?.session?.unknown??null});if(native){for(const release of window.__qaLeaseCallbacks.splice(0))release();for(const release of window.__qaSourceGates.splice(0))release()}})}return ret};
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
 // teaching document, observe the four other exact source native promises
 // without replacing them or adding an awaited continuation to the source.
 // This lets the actual evidence prove all five original digests completed,
 // not only the deliberately delayed session buffer.
 const passiveTeaching=gatePath==='/equipment/07-01/session.mjs',teachingSidePaths=new Set(SOURCE_TEACHING_SIDE_TOKEN),sideResponses=new WeakMap(),sideBuffers=new WeakMap(),sideSeen=new Map();
 const sideObserve=(event,row,detail={})=>blobObserve(event,{sourcePath:row.path,...detail});
 const sideError=(phase,row,error)=>sideObserve('teaching-side-observer-error',row,{phase,error:String(error)});
 function observeTeachingFetch(pending,u,options,receiver){
  if(!passiveTeaching||u.origin!==location.origin||u.search||!teachingSidePaths.has(u.pathname))return;
  const row={path:u.pathname,fetchStack:chronologyStack(),bodyCalls:0,digestCalls:0};const duplicate=sideSeen.has(row.path);sideSeen.set(row.path,row);
  Promise.prototype.then.call(pending,r=>{try{sideResponses.set(r,row);sideObserve('teaching-side-fetch',row,{duplicate,requestURL:u.href,responseURL:r.url,status:r.status,ok:r.ok,cacheControl:r.headers.get('cache-control'),contentLength:r.headers.get('content-length'),requestNoStore:options?.cache==='no-store',nativeFetchSource:blobNativeSource(nativeFetch),originalNativePromiseReturned:true,originalResponseIdentity:true,receiverWindow:receiver===window,receiverUndefined:receiver===undefined,stack:row.fetchStack})}catch(err){sideError('fetch-fulfillment',row,err)}},err=>sideError('native-fetch-rejected',row,err))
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
   return Promise.prototype.then.call(pending,r=>{if(gateInfo)throw Error('Unexpected second named native source Response');gateInfo={path:u.pathname,requestedURL:u.href,responseURL:r.url,status:r.status,ok:r.ok,cacheControl:r.headers.get('cache-control'),requestNoStore:options?.cache==='no-store',responseIdentity:'exact native Response WeakMap',nativeFetchSource:Function.prototype.toString.call(nativeFetch),nativeBodySource:Function.prototype.toString.call(nativeBody),nativeDigestSource:Function.prototype.toString.call(nativeDigest),bodyCalls:0,appDigests:[],releaseRequested:false,released:false};gatedResponses.set(r,gateInfo);return r})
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
 })()""".replace("DENY_ACCESSOR_START_TOKEN","true" if deny_accessor_start else "false").replace("DENY_START_TOKEN","true" if deny_start else "false").replace("GATE_LEASE_TOKEN","true" if gate_lease else "false").replace("NO_LOCKS_TOKEN","true" if no_locks else "false").replace("SOURCE_GATE_TOKEN",json.dumps(source_gate)).replace("SOURCE_TEACHING_SIDE_TOKEN",json.dumps([SOURCES[k][0] for k in ["input","archive","verification","geometryEvidence"]])))
 return c
def page_new(c):p=c.new_page();monitor(p);return p
def close_context(c):
 for pp in c.pages:
  if not pp.is_closed():pp.wait_for_load_state('networkidle',timeout=15000)
 c.close()
def ready(p,writer=True):
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 safe_wait(p,'()=>window.__cabinet0701Inspection?.().ready===true && !!window.__cabinet0701Inspection().authority',timeout=45000)
 if writer:safe_wait(p,'()=>window.__cabinet0701Inspection().authority.writer===true',timeout=45000)
def click(p,sel):p.locator(sel).click(timeout=15000)
def action(p,sel,accepted=True):
 settle(p);before=session_raw(p);click(p,sel);settle(p);after=session_raw(p);ck('trusted accessible '+sel,(after!=before)==accepted);return after
def set_view(p,name):
 click(p,'[data-view="'+name+'"]');p.locator('#model').scroll_into_view_if_needed();safe_eval(p,'()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)))')
def retain(p,name):
 raw=session_raw(p);assert raw is not None;f=args.out/('operator-'+name+'.json');f.write_bytes(raw.encode());row={'name':name,'file':f.name,'sha256':sha(f.read_bytes()),'revision':json.loads(raw)['snapshot']['revision']};browser_index['operator'].append(row);result['rawRecords'].append(row);save();return raw,f.name
def download(p,selector,name):
 with p.expect_download(timeout=15000) as d:click(p,selector)
 f=args.out/name;d.value.save_as(f);return f.read_bytes()
FORENSIC_UNITS=[120,0,55296,13,10]
FORENSIC_BYTES=bytes.fromhex('7800000000d80d000a00')
FORENSIC_SHA='e8433d464a8ca56235e740edb56a3d347879067db902ba8a76e4de67afb3c576'
def units_encoding(units):
 if not isinstance(units,list) or any(type(v) is not int or not 0<=v<=65535 for v in units):raise ValueError('Not exact UTF-16 code units')
 return b''.join(v.to_bytes(2,'little') for v in units)
def unit_observation(p,authority=False):
 # Numeric UTF-16 code units inside the browser, not driver string transport.
 obs=safe_eval(p,"""a=>{const measure=v=>v===null?null:{length:v.length,units:Array.from({length:v.length},(_,i)=>v.charCodeAt(i))};return {storage:measure(window.__qaPeek(a[0])),authority:a[1]?measure(window.__cabinet0701Inspection().authority.session.raw):undefined}}""",[KEY,authority])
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
 return safe_eval(p,"""()=>{const a=window.__cabinet0701Inspection().authority,s=a.session,raw=s.raw;if(raw!==String.fromCharCode(120,0,55296,13,10))throw Error('Malformed repair authority raw differs from exact code-unit sentinel');return {...a,session:{...s,raw:null,rawTransportOmittedForExactNumericWitness:true,forensicUnits:Array.from({length:raw.length},(_,i)=>raw.charCodeAt(i))}}}""")
def forensic_flags(p):
 return safe_eval(p,"""()=>{const a=window.__cabinet0701Inspection().authority,s=a.session;return {writer:a.writer,invalid:s.invalid,rawKnown:s.rawKnown,unknown:s.unknown,oversize:s.oversize}}""")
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
 safe_wait(p,'()=>document.querySelector("#model").getContext("webgl2").isContextLost()&&!window.__cabinet0701Inspection().authority.writer&&window.__qaGLEvents.some(e=>e.type==="webglcontextlost"&&e.trusted&&e.actualLost)',timeout=20000)
def restore(p,known=True):
 safe_eval(p,'()=>window.__qaLoss.restoreContext()')
 safe_wait(p,'()=>!document.querySelector("#model").getContext("webgl2").isContextLost()&&window.__qaGLEvents.some(e=>e.type==="webglcontextrestored"&&e.trusted&&!e.actualLost)',timeout=30000)
 if known:safe_wait(p,'()=>window.__cabinet0701Inspection().authority.healthy',timeout=15000)
 else:safe_wait(p,'()=>window.__cabinet0701Inspection().authority.session.unknown',timeout=15000)
def wait_writer(p):safe_wait(p,'()=>window.__cabinet0701Inspection().authority.writer',timeout=20000)
def wait_peer(p):safe_wait(p,'()=>window.__cabinet0701Inspection().authority.healthy&&!window.__cabinet0701Inspection().authority.waiting',timeout=20000)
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
 return safe_eval(p,"""async k=>{const f=window.__qaActualFrame,src=f?.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),q=id=>document.querySelector(id);return {drift:window.__qaThemeDrift,witnesses:window.__qaRenderWitnesses,boundary:window.__qaBoundaryWitnesses,callbacks:window.__qaThemeRAF,afterSequence:window.__qaRenderSequence,raw:window.__qaPeek(k),writes:window.__qaWrites,held:(await navigator.locks.query()).held.filter(x=>x.name===k).map(x=>x.name),passive:{sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:src?.uuid??null,sourceVisible:!!src?.visible,canvasVisible:!q('#model').hidden,labelsVisible:!q('#labels').hidden,sliceVisible:!q('#timeline-map').hidden,monitorVisible:!q('#summary-map').hidden,reportDisabled:q('#report-json').disabled,rawExportDisabled:q('#export-raw').disabled,rows:0,nodes:0,edits:0,theme:document.documentElement.dataset.theme}}}""",KEY)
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
def camera_vertices(p,k):
 return safe_eval(p,"""async name=>{const T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),c=f.camera,rows=[];s.updateMatrixWorld(true);c.updateMatrixWorld(true);let x=0,y=0,z=0,n=0;const v=new T.Vector3();const groups={sash:['Sash pull -284','Sash pull 284'],counter:['Counterweight'],deck:['Removable one-piece tray','SealedSample','SEALED-B archived copy of SealedSample'],panel:['WindowStatusIndicator','ReducedModeIndicator','LCD window']},visible=o=>{for(let q=o;q;q=q.parent)if(!q.visible)return false;return true};s.traverse(o=>{if(!o.isMesh||!visible(o))return;if(groups[name]){let found=false;for(let q=o;q;q=q.parent)if(groups[name].includes(q.name))found=true;if(!found)return}const b=o.geometry.attributes.position;rows.push({name:o.name,uuid:o.uuid,vertices:b.count});for(let i=0;i<b.count;i++){v.fromBufferAttribute(b,i).applyMatrix4(o.matrixWorld).project(c);x=Math.max(x,Math.abs(v.x));y=Math.max(y,Math.abs(v.y));z=Math.max(z,Math.abs(v.z));n++}});const el=document.querySelector('#model'),r=el.getBoundingClientRect(),owned=[];for(const a of [r.left+1,r.left+r.width/2,r.right-1])for(const b of [r.top+1,r.top+r.height/2,r.bottom-1])owned.push({x:a,y:b,owned:document.elementFromPoint(a,b)===el});return {x,y,z,n,rows,owned,sourceUUID:s.uuid,visible:s.visible,zoom:c.zoom,orthographic:c.isOrthographicCamera,width:(c.right-c.left)/c.zoom}}""",k)

def label_proof(p,name,required=()):
 d=diag(p);rows=safe_eval(p,"""()=>{const c=document.querySelector('#model').getBoundingClientRect();return [...document.querySelectorAll('#labels span:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return {kind:e.dataset.anchor,text:e.textContent,relative:{left:r.left-c.left,top:r.top-c.top,right:r.right-c.left,bottom:r.bottom-c.top},pointer:getComputedStyle(e).pointerEvents,font:parseFloat(getComputedStyle(e).fontSize)}})}""");L=d['labelLayout'];result['labelChecks'].append({'name':name,'native':rows,'layout':L});save()
 def overlaps(a,b):return a['left']<b['right'] and a['right']>b['left'] and a['top']<b['bottom'] and a['bottom']>b['top']
 ck('actual collision-aware source label layout '+name,L is not None and bool(rows) and all(x['pointer']=='none' and x['font']>=10 and x['kind'] in L['eligible'] and x['relative']['left']>=0 and x['relative']['top']>=0 and x['relative']['right']<=L['width']+.02 and x['relative']['bottom']<=L['height']+.02 for x in rows) and all(not overlaps(a['relative'],b['relative']) for i,a in enumerate(rows) for b in rows[i+1:]) and all(not overlaps(a['relative'],b) for a in rows for b in L['protectedRects']) and all(any(x['kind']==k for x in rows) for k in required))
 return rows

def metric(p,name,k,prepare=True):
 set_view(p,k);r=capture(p,name,prepare=prepare);v=camera_vertices(p,k);d=diag(p)
 scale={**{n:3.20 for n in METRIC},'panel':.62,'sash':1.6,'deck':1.42,'counter':1.6};bar={**{n:.25 for n in METRIC},'panel':.10,'sash':.20,'deck':.10,'counter':.20};w=scale[k];b=bar[k];r['actualVertices']=v;save()
 L=r['layout'];tokens=len(d['diagnostic']['report']['state']['presentSampleIds']);ck('actual common world width and genuine selected source vertex visibility '+name,v['visible'] and v['orthographic'] and v['zoom']==1 and v['width']==w and d['camera']['horizontalWidthM']==w and abs(L['barWidth']-b/w*L['canvas']['width'])<=1 and v['n']>0 and max(v['x'],v['y'],v['z'])<=1 and (k not in METRIC or v['n']==57683+438*tokens) and len(v['owned'])==9 and all(q['owned'] for q in v['owned']))
 required=['Sealed witness lid','SEALED-B witness lid'] if k=='deck' and tokens==2 else ['Counterweight plate'] if k=='counter' else []
 label_proof(p,name,required)
 return r

def ray_probe(p,kind,zoom=1):
 return safe_eval(p,"""async a0=>{const k=a0.kind,expectedZoom=a0.zoom,d=window.__cabinet0701Inspection(),a=d.targets[k]??null,T=await import('/vendor/three/three.module.js'),f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),c=document.querySelector('#model'),rect=c.getBoundingClientRect(),mesh=s?.getObjectByName(k),cam=f.camera,ray=new T.Raycaster(),v=new T.Vector3();if(!d.actual||d.actual.sourceUUID!==s?.uuid||!mesh?.isMesh||!s.visible||c.hidden||!cam.isOrthographicCamera||cam.zoom!==expectedZoom||!(mesh.geometry.attributes.position.array instanceof Float32Array))throw Error('Exact current visible source ray contract absent');
 const visible=o=>{for(let n=o;n;n=n.parent)if(!n.visible)return false;return true};if(!visible(mesh))throw Error('Requested actual source mesh hidden');
 const rows=[],matches=[],robust=[],seen=new Set(),sample=(x,y)=>{const owned=x>=rect.left&&x<rect.right&&y>=rect.top&&y<rect.bottom&&document.elementFromPoint(x,y)===c;if(!owned)return {x,y,owned,sourceName:null,uuid:null};ray.setFromCamera(new T.Vector2(2*(x-rect.left)/rect.width-1,1-2*(y-rect.top)/rect.height),cam);const h=ray.intersectObject(s,true).find(h=>visible(h.object));return {x,y,owned,sourceName:h?.object.name??null,uuid:h?.object.uuid??null,original:!!h?.object.userData.original,copy:!!h?.object.userData.sourceGeometryCopy,tokenId:h?.object.userData.tokenId??null,point:h?.point.toArray()??null}};
 const same=q=>q.owned&&q.sourceName===k&&q.uuid===mesh.uuid;const scan=(x,y)=>{const id=x+':'+y;if(seen.has(id))return;seen.add(id);const center=sample(x,y);rows.push(center);if(!same(center))return;const neighbors=[];for(const dx of [-.25,0,.25])for(const dy of [-.25,0,.25])neighbors.push({dx,dy,...sample(x+dx,y+dy)});const q={...center,neighbors};matches.push(q);if(neighbors.length===9&&neighbors.every(same))robust.push(q)};
 if(a)for(const dx of [0,-1,1,-2,2])for(const dy of [0,-1,1,-2,2])scan(Math.round(a.x)+dx,Math.round(a.y)+dy);
 let bounds=null;if(!robust.length){const vertices=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++){v.fromBufferAttribute(mesh.geometry.attributes.position,i).applyMatrix4(mesh.matrixWorld).project(cam);if(Number.isFinite(v.x+v.y+v.z)&&Math.abs(v.z)<=1)vertices.push({x:rect.left+(v.x+1)*rect.width/2,y:rect.top+(1-v.y)*rect.height/2})}
 bounds={left:Math.max(Math.ceil(rect.left),Math.ceil(Math.min(...vertices.map(q=>q.x)))),right:Math.min(Math.ceil(rect.right)-1,Math.floor(Math.max(...vertices.map(q=>q.x)))),top:Math.max(Math.ceil(rect.top),Math.ceil(Math.min(...vertices.map(q=>q.y)))),bottom:Math.min(Math.ceil(rect.bottom)-1,Math.floor(Math.max(...vertices.map(q=>q.y))))};const cells=(bounds.right-bounds.left+1)*(bounds.bottom-bounds.top+1);if(!vertices.length||bounds.right<bounds.left||bounds.bottom<bounds.top||cells>8192)throw Error('Bounded exact source projected candidate scan invalid');
 for(let x=bounds.left;x<=bounds.right;x++)for(let y=bounds.top;y<=bounds.bottom;y++)scan(x,y)}
 return {anchor:a,method:bounds?'actual-bounded-source-vertex-interior':'actual-source-anchor-interior',bounds,sourceUUID:s.uuid,meshUUID:mesh.uuid,meshVertices:mesh.geometry.attributes.position.count,sceneUUID:f.scene.uuid,cameraUUID:cam.uuid,camera:d.camera,scanned:rows.length,matched:matches.length,robust:robust.length,rows,matches,chosen:robust[0]??null}}""",{'kind':kind,'zoom':zoom})

def source_ray(p,kind,view,name,event=None):
 set_view(p,view);safe_locator_eval(p.locator('#model'),"e=>e.scrollIntoView({block:'center',behavior:'instant'})");settle(p);before=diag(p);raw=session_raw(p);n=counts(p)['writes'];probe=ray_probe(p,kind)
 row={'name':name,'kind':kind,'view':view,'probe':probe,'before':before,'rawBefore':raw,'writesBefore':n};result['rayHits'].append(row);save()
 ck('actual closest robust integer native source candidate '+name,probe and probe['chosen'] and 0<probe['robust']<=probe['matched']<=probe['scanned']<=8217 and probe['sourceUUID']==before['actual']['sourceUUID'] and probe['camera']==before['camera'])
 q=probe['chosen'];ck('actual 9 true nearest original/copy whole-scene native interior points '+name,q['owned'] and q['uuid']==probe['meshUUID'] and q['sourceName']==kind and (q['original'] or q['copy']) and len(q['neighbors'])==9 and {(v['dx'],v['dy']) for v in q['neighbors']}=={(x,y) for x in [-.25,0,.25] for y in [-.25,0,.25]} and all(v['owned'] and v['sourceName']==kind and v['uuid']==q['uuid'] for v in q['neighbors']))
 e0=safe_eval(p,'window.__qaOperatorEvents.length');p.mouse.click(q['x'],q['y']);settle(p);after=diag(p);events=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',e0);new=session_raw(p);row.update(after=after,events=events,rawAfter=new,writesAfter=counts(p)['writes']);save()
 hit=after['lastRay'];ck('trusted native mouse actual source hit/action '+name,hit is not None and hit['hit']['sourceName']==kind and hit['hit']['uuid']==q['uuid'] and hit['hit']['tokenId']==q['tokenId'] and hit['hit']['original']==q['original'] and hit['hit']['sourceGeometryCopy']==q['copy'] and any(e['type']=='pointerup' and e['trusted'] and e['id']=='model' and e['x']==q['x'] and e['y']==q['y'] for e in events) and hit['action']==event and hit['accepted']==(event is not None))
 ck('native source action exact journal/no-write distinction '+name,(new!=raw and row['writesAfter']==n+1 and json.loads(new)['events'][-1]==event) if event else new==raw and row['writesAfter']==n)
 if event:retain(p,name)
 return after

def native_select(p,selector,value,event,name):
 before=session_raw(p);n=counts(p)['writes'];e0=safe_eval(p,'window.__qaOperatorEvents.length');loc=p.locator(selector);loc.focus();values=safe_locator_eval_all(loc.locator('option'),'(a)=>a.map(x=>x.value)');idx=values.index(str(value));old=values.index(safe_input_value(loc));delta=idx-old
 ck('native selector reachable exact target '+name,delta!=0 and (abs(delta)==1 or idx in [0,len(values)-1]))
 loc.press('ArrowDown' if delta>0 else 'ArrowUp') if abs(delta)==1 else loc.press('End' if idx==len(values)-1 else 'Home')
 settle(p);events=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',e0);after=session_raw(p);result.setdefault('nativeSelects',[]).append({'name':name,'before':before,'after':after,'writesBefore':n,'writesAfter':counts(p)['writes'],'events':events});save()
 ck('actual trusted native selector '+name,safe_input_value(loc)==str(value) and after!=before and counts(p)['writes']==n+1 and json.loads(after)['events'][-1]==event and any(e['type']=='change' and e['trusted'] and e['value']==str(value) for e in events));retain(p,name)

def render_report(p,name):
 d=diag(p);s=d['authority']['session']['snapshot'];a=d['actual'];r=d['diagnostic']['report'];row={'name':name,'diagnostic':d,'raw':session_raw(p),'reads':counts(p)['reads'],'writes':counts(p)['writes']};result.setdefault('reportsObserved',[]).append(row);save()
 ck('actual fixed replay diagnostic and exact archived IDs '+name,d['ready'] and d['poseVisible'] and a['sourceDraws']==132 and a['sourceTriangles']==36121 and d['diagnostic']['fixtureId']==s['fixtureId'] and d['diagnostic']['cursorMs']==s['cursorMs'] and r['state']['timeS']==s['cursorMs']/1000 and d['diagnostic']['readRevision']==s['readRevision'] and all(d['diagnostic'][k] is False for k in ['physical','measured','sterilityAssessment','deviceConnection']) and all(a['tokens'][id]['visible']==(id in r['state']['presentSampleIds']) for id in ['SEALED-A','SEALED-B']) and not d['authority']['session']['unknown'] and d['maps']['visible'] and set(r['state']['presentSampleIds'])<=set(a['tokens']))
 ck('actual same source token geometry clone and distinct model identities '+name,a['tokens']['SEALED-A']['uuid']!=a['tokens']['SEALED-B']['uuid'] and [q['geometryUUID'] for q in a['tokens']['SEALED-A']['children']]==[q['geometryUUID'] for q in a['tokens']['SEALED-B']['children']] and all(q['sourceGeometryCopy'] for q in a['tokens']['SEALED-B']['children']) and all(a['tokens'][id]['position']==v for id,v in [('SEALED-A',[-.16,.105,.1]),('SEALED-B',[.16,.105,.1])]))
 return d

def compare_source(before,after,name):
 a,b=before['actual'],after['actual'];r=after['diagnostic']['report']['state'];delta=(r['sashMm']-203)/1000
 moving={v['uuid'] for v in a['sourceTransforms'] if v['name'] in ['Laminated transparent pane','Sash lower edge','Sash grip flange -284','Sash pull -284','Sash grip flange 284','Sash pull 284','Sash label','Sash mark','Counterweight plate']};tokens={q['uuid'] for q in a['tokens']['SEALED-A']['children']};static=lambda v:[o for o in v['sourceTransforms'] if o['uuid'] not in moving|tokens]
 same=all(a[x]==b[x] for x in ['sourceUUID','sashUID','weightUID','sashOrigin' if 'sashOrigin'in a else 'sourceNominalSashOrigin','weightOrigin','tokenOriginalPosition']) and all(a['tokens'][k]['uuid']==b['tokens'][k]['uuid'] and a['tokens'][k]['position']==b['tokens'][k]['position'] and [q['uuid'] for q in a['tokens'][k]['children']]==[q['uuid'] for q in b['tokens'][k]['children']] for k in a['tokens'])
 result.setdefault('sameSourceReceipts',[]).append({'name':name,'staticCount':len(static(a)),'same':same,'sashDelta':b['sashDeltaM'],'weightPosition':b['weightPosition'],'expectedDelta':delta,'before':a,'after':b});save()
 ck('actual original source same assembly, token UIDs, static matrices and authored sash/counterweight displacement '+name,same and static(a)==static(b) and abs(b['sashDeltaM'][1]-delta)<1e-10 and abs(b['sashDeltaM'][2]+math.tan(math.radians(10))*delta)<1e-10 and abs(b['weightPosition'][1]-b['weightOrigin'][1]+delta)<1e-10 and b['sashDeltaM'][0]==0)

def native_report(p,name):
 d=render_report(p,name);raw=session_raw(p);body=download(p,'#report-json',name+'-report.json');v=json.loads(body)
 row={'name':name,'file':name+'-report.json','sha256':sha(body),'rawSHA256':sha(raw.encode())};browser_index['reports'].append(row);save()
 ck('actual derived original report exact and canonical source provenance '+name,v['session']==raw and v['report']==d['diagnostic']['report'] and v['fixtureId']==d['diagnostic']['fixtureId'] and v['cursorMs']==d['diagnostic']['cursorMs'] and all(v[k] is False for k in ['physical','measured','sterilityAssessment','deviceConnection']) and v['source']['geometry']['sha256']==SOURCES['geometry'][2] and v['source']['session']['sha256']==SOURCES['session'][2])
 return v

def chart_capture(p,name,mid):
 row=capture(p,name+'.png',selector='#'+mid);d=diag(p);q=safe_eval(p,"""id=>{const c=document.getElementById(id);return {native:c.toDataURL('image/png'),frame:window.__qaMonitorFrames[id],client:[c.clientWidth,c.clientHeight],rect: c.getBoundingClientRect().toJSON()}}""",mid)
 png=base64.b64decode(q.pop('native').split(',',1)[1],validate=True);file=args.out/(name+'-native.png');file.write_bytes(png);f=q['frame'];proof=d['displayProof']['timeline' if mid=='timeline-map' else 'summary'];r=d['diagnostic']['report']
 with Image.open(file) as verify:verify.verify()
 with Image.open(file) as im:
  im=im.convert('RGB');W,H=im.size;text_rows=[]
  bg=tuple(int(f['background'].lstrip('#')[i:i+2],16) for i in (0,2,4))
  for item in f['texts']:
   mt=item['metrics'];bounds=[item['x']-mt['left'],item['y']-mt['ascent'],item['x']+mt['right'],item['y']+mt['descent']];sx=W/f['logical'][0];sy=H/f['logical'][1];b=[math.floor(bounds[0]*sx),math.floor(bounds[1]*sy),math.ceil(bounds[2]*sx),math.ceil(bounds[3]*sy)];crop=im.crop(b);ink=sum(1 for pix in crop.getdata() if sum(abs(pix[i]-bg[i]) for i in range(3))>=60);text_rows.append({'text':item['text'],'bounds':bounds,'nativeCrop':b,'inkPixels':ink,'cssGlyphHeight':(mt['ascent']+mt['descent'])*q['client'][1]/f['logical'][1],'font':item['font']})
  native={'file':file.name,'bytes':len(png),'sha256':sha(png),'width':W,'height':H,'format':'PNG','textRows':text_rows,'frame':f,'sourceProof':proof,'client':q['client'],'rect':q['rect'],'composedFile':row['file'],'raw':session_raw(p)}
 result['displayProofs'].append({'name':name,'map':mid,**native});save()
 def overlap_boxes(a,b):return a[0]<b[2] and a[2]>b[0] and a[1]<b[3] and a[3]>b[1]
 identity=f['backing']==[W,H] and f['matrix']==[2,0,0,2,0,0] and f['logical']==[proof['width'],proof['height']] and len(f['texts'])==len(proof['texts'])==(12 if mid=='timeline-map' else 13) and all(all(a[k]==b[k] for k in ['text','x','y','font','align']) for a,b in zip(f['texts'],proof['texts']))
 ck('actual source native chart backing and text identity '+name,identity)
 glyphs=all(t['cssGlyphHeight']>=9 and float(t['font'].split('px',1)[0])>=13 and t['inkPixels']>=5 and 0<=t['bounds'][0]<t['bounds'][2]<=f['logical'][0] and 0<=t['bounds'][1]<t['bounds'][3]<=f['logical'][1] for t in text_rows)
 spacing=all(not overlap_boxes(a['bounds'],b['bounds']) for i,a in enumerate(text_rows) for b in text_rows[i+1:])
 visual_ck('actual source native chart backing and glyph ink '+name,identity and glyphs and spacing)
 if mid=='timeline-map':
  expected=[(i,I['startS'],I['endS'],I['warning']) for i in range(3) for I in r['intervals'] if (I['warning'] if i==0 else ['SEALED-A','SEALED-B'][i-1] in I['presentSampleIds'])]
  ck('actual timeline native bars follow exact source intervals '+name,[(b['lane'],b['start'],b['end'],b['warning']) for b in proof['bars']]==expected and proof['cursorS']==r['state']['timeS'] and all(any(z['x']==b['x'] and z['y']==b['y'] and z['w']==b['width'] and z['h']==b['height'] for z in f['rects']) for b in proof['bars']))
 else:
  wanted=[r['summary']['warningDurationS']]+[next((x['warningDurationS'] for x in r['sampleHistory'] if x['sampleId']==id),0) for id in ['SEALED-A','SEALED-B']]
  ck('actual native summary bars use exact source durations '+name,[b['value'] for b in proof['bars']]==wanted and proof['summary']==r['summary'] and all(any(z['x']==b['x'] and z['y']==b['y'] and z['w']==b['width'] and z['h']==b['height'] for z in f['rects']) for b in proof['bars']))
 return native

def native_token_detail_zoom(p,name):
 # Existing fixed deck scale remains independently captured by metric().
 # Deliberately separate genuine user inspection zoom, no camera fit/resize.
 set_view(p,'deck');safe_locator_eval(p.locator('#model'),"e=>e.scrollIntoView({block:'center',inline:'nearest',behavior:'instant'})");settle(p)
 d=diag(p);l=layout(p);raw=session_raw(p);writes=counts(p)['writes'];view=d['camera'];predicted=safe_eval(p,"""async a=>{const T=await import('/vendor/three/three.module.js'),actual=window.__qaActualFrame.camera,target=new T.Vector3(...a.target),offset=actual.position.clone().sub(target),spherical=new T.Spherical().setFromVector3(offset);spherical.makeSafe();const expectedPosition=offset.setFromSpherical(spherical).add(target).toArray(),copy=new T.OrthographicCamera();copy.up.copy(actual.up);copy.position.fromArray(expectedPosition);copy.lookAt(target);return {zoom:1/Math.pow(.95,6),beforePosition:actual.position.toArray(),beforeQuaternion:actual.quaternion.toArray(),up:actual.up.toArray(),position:expectedPosition,quaternion:copy.quaternion.toArray(),target:target.toArray()}}""",view);safe_eval(p,'()=>{window.__qaTrackEntryWheel=true;window.__qaWheelEvents=[]}')
 x=math.floor(l['canvas']['x']+l['canvas']['width']/2);y=math.floor(l['canvas']['y']+l['canvas']['height']/2);owned=safe_eval(p,'a=>document.elementFromPoint(a[0],a[1])===document.querySelector("#model")',[x,y]);p.mouse.move(x,y);p.mouse.wheel(0,-600);settle(p)
 after=diag(p);L=layout(p);events=safe_eval(p,'()=>window.__qaWheelEvents');actualOrientation=safe_eval(p,'()=>({quaternion:window.__qaActualFrame.camera.quaternion.toArray(),up:window.__qaActualFrame.camera.up.toArray()})');row={'name':name,'scope':'Actual user orthographic detail zoom, not matched fixed deck metric','fixed':{'camera':view,'actual':d['actual'],'layout':l,'raw':raw,'writes':writes,'labelLayout':d['labelLayout']},'mouse':[x,y],'ownedBefore':owned,'predictedByPinnedOrbitControls':predicted,'actualAfterOrientation':actualOrientation,'events':events,'zoom':{'camera':after['camera'],'actual':after['actual'],'layout':L,'raw':session_raw(p),'writes':counts(p)['writes'],'labelLayout':after['labelLayout']},'rays':[]};result.setdefault('nativeTokenDetailZoom',[]).append(row);save()
 zoom=after['camera']['zoom'];ck('actual trusted model-owned native wheel minus600 only changes orthographic detail scale '+name,owned and len(events)==1 and events[0]['trusted'] and events[0]['targetOnModel'] and events[0]['focus'] and events[0]['deltaX']==0 and events[0]['deltaY']==-600 and events[0]['deltaMode']==0 and events[0]['x']==x and events[0]['y']==y and view['horizontalWidthM']==1.42 and view['zoom']==1 and view['view']==after['camera']['view']=='deck' and view['position']==predicted['beforePosition'] and predicted['up']==actualOrientation['up']==[0,1,0] and after['camera']['position']==predicted['position'] and actualOrientation['quaternion']==predicted['quaternion'] and view['target']==after['camera']['target']==predicted['target'] and after['camera']['orthographic'] and zoom==predicted['zoom']>1 and after['camera']['horizontalWidthM']==1.42/zoom and abs(L['barWidth']-.10/after['camera']['horizontalWidthM']*L['canvas']['width'])<=1 and l['canvas']==L['canvas'] and l['viewport']==L['viewport'] and l['focus']==L['focus']==True and l['scrollY']==L['scrollY'] and d['actual']==after['actual'] and after['authority']['writer'] and row['zoom']['raw']==raw and row['zoom']['writes']==writes)
 for kind in ['Sealed witness lid','SEALED-B witness lid']:
  probe=ray_probe(p,kind,zoom);cand=probe['chosen'];rayrow={'kind':kind,'probe':probe};row['rays'].append(rayrow);save()
  ck('actual native zoomed token detailed closest source and nine robust interior rays '+name+' '+kind,probe and cand and 0<probe['robust']<=probe['matched']<=probe['scanned']<=8217 and probe['sourceUUID']==d['actual']['sourceUUID'] and probe['camera']==after['camera'] and cand['owned'] and cand['uuid']==probe['meshUUID'] and cand['sourceName']==kind and (cand['original'] or cand['copy']) and len(cand['neighbors'])==9 and {(v['dx'],v['dy']) for v in cand['neighbors']}=={(a,b) for a in [-.25,0,.25] for b in [-.25,0,.25]} and all(v['owned'] and v['sourceName']==kind and v['uuid']==cand['uuid'] for v in cand['neighbors']))
  e0=safe_eval(p,'window.__qaOperatorEvents.length');p.mouse.click(cand['x'],cand['y']);settle(p);z=diag(p);ev=safe_eval(p,'n=>window.__qaOperatorEvents.slice(n)',e0);rayrow.update(events=ev,actualHit=z['lastRay'],cameraAfter=z['camera'],rawAfter=session_raw(p),writesAfter=counts(p)['writes']);save()
  hit=z['lastRay'];ck('actual native zoomed token inspection inert original surface '+name+' '+kind,hit is not None and hit['hit']['sourceName']==kind and hit['hit']['uuid']==cand['uuid'] and hit['hit']['tokenId']==cand['tokenId'] and hit['hit']['original']==cand['original'] and hit['hit']['sourceGeometryCopy']==cand['copy'] and hit['accepted'] is False and hit['action'] is None and any(q['type']=='pointerup' and q['trusted'] and q['id']=='model' and q['x']==cand['x'] and q['y']==cand['y'] for q in ev) and z['camera']==after['camera'] and z['actual']==after['actual'] and z['authority']['writer'] and rayrow['rawAfter']==raw and rayrow['writesAfter']==writes)
 return row
def label_off_pair(p,name,detail=False):
 zoomed=native_token_detail_zoom(p,name) if detail else None
 if not detail:set_view(p,'deck')
 on=capture(p,name+'-labels-on.png');d=diag(p);labels_on=label_proof(p,name+'-on',['Sealed witness lid','SEALED-B witness lid'])
 click(p,'#show-labels');settle(p);off=capture(p,name+'-labels-off.png');after=diag(p)
 row={'name':name,'on':on['file'],'off':off['file'],'before':d['actual'],'after':after['actual'],'nativeLabels':labels_on,'regions':d['labelLayout']['protectedRects'],'crops':[],'offLabelLayout':after['labelLayout'],'scope':'actual changed-scale user token detail' if detail else 'actual original fixed deck metric','onCamera':on['cameraAfter'],'offCamera':off['cameraAfter'],'onRaw':on['rawAfter'],'offRaw':off['rawAfter'],'onWrites':on['writesAfter'],'offWrites':off['writesAfter'],'onScaleBarCSS':on['layout']['barWidth'],'offScaleBarCSS':off['layout']['barWidth']}
 with Image.open(args.out/on['file']) as a,Image.open(args.out/off['file']) as b:
  for i,q in enumerate(row['regions']):
   c=on['layout']['canvas'];box=[math.floor(c['x']+q['left']),math.floor(c['y']+q['top']),math.ceil(c['x']+q['right']),math.ceil(c['y']+q['bottom'])];pair=[]
   for tag,img in [('on',a),('off',b)]:
    crop=img.convert('RGB').crop(box);f=args.out/(name+'-'+str(i)+'-'+tag+'-native-feature.png');crop.save(f);pair.append({'file':f.name,'width':crop.width,'height':crop.height,'distinctColors':len(crop.getcolors(crop.width*crop.height)),'sha256':sha(f.read_bytes())})
   row['crops'].append(pair)
 result.setdefault('featureLabelPairs',[]).append(row);save();ck('actual paired label-on/off native visible same token feature and no model/state mutation '+name,len(row['regions'])==2 and all(q['width']>5 and q['height']>5 and q['distinctColors']>8 for pair in row['crops'] for q in pair) and row['before']==row['after'] and on['rawAfter']==off['rawAfter'] and on['cameraAfter']==off['cameraAfter'] and after['labelLayout'] is None)
 click(p,'#show-labels');settle(p)
 if detail:
  ck('actual zoomed feature pair camera and metric bar unchanged at explicit inspection scale '+name,row['onCamera']==row['offCamera']==zoomed['zoom']['camera'] and row['onScaleBarCSS']==row['offScaleBarCSS'] and abs(row['onScaleBarCSS']-.10/row['onCamera']['horizontalWidthM']*on['layout']['canvas']['width'])<=1 and row['offLabelLayout'] is None and row['onRaw']==row['offRaw']==zoomed['fixed']['raw'] and row['onWrites']==row['offWrites']==zoomed['fixed']['writes'])
  set_view(p,'deck');restored=diag(p);rl=layout(p);zoomed['restored']={'camera':restored['camera'],'actual':restored['actual'],'layout':rl,'raw':session_raw(p),'writes':counts(p)['writes'],'labelLayout':restored['labelLayout']};save()
  ck('actual explicit trusted return to original fixed 1.42m deck metric and same exact source '+name,restored['camera']==zoomed['fixed']['camera'] and restored['actual']==zoomed['fixed']['actual'] and restored['authority']['writer'] and abs(rl['barWidth']-.10/1.42*rl['canvas']['width'])<=1 and zoomed['restored']['raw']==zoomed['fixed']['raw'] and zoomed['restored']['writes']==zoomed['fixed']['writes'])

def source_materials(p):
 glb=(args.public/'equipment/07-01/cabinet.glb').read_bytes();g=json.loads(glb[20:20+int.from_bytes(glb[12:16],'little')]);actual=safe_eval(p,"""()=>{const f=window.__qaActualFrame,s=f.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01'),meshes=[];s.traverse(o=>{if(o.isMesh&&o.userData.original){const m=o.material;meshes.push({name:o.name,material:m.name,color:m.color.toArray(),opacity:m.opacity,metalness:m.metalness,roughness:m.roughness,side:m.side,transparent:m.transparent,depthWrite:m.depthWrite,emissive:m.emissive.toArray(),emissiveIntensity:m.emissiveIntensity,texture:!!m.map})}});return {meshes,lights:f.scene.children.filter(o=>o.isLight).map(o=>({type:o.type,intensity:o.intensity,color:o.color.toArray()}))}}""")
 expected=[]
 for node in g['nodes']:
  if 'mesh' not in node:continue
  m=g['materials'][g['meshes'][node['mesh']]['primitives'][0]['material']];q=m['pbrMetallicRoughness'];expected.append({'name':node['name'],'material':m['name'],'color':q['baseColorFactor'][:3],'opacity':q['baseColorFactor'][3],'metalness':q.get('metallicFactor',1),'roughness':q.get('roughnessFactor',1),'side':2 if m.get('doubleSided') else 0,'transparent':m.get('alphaMode')=='BLEND','depthWrite':m.get('alphaMode')!='BLEND','emissive':m.get('emissiveFactor',[0,0,0]),'emissiveIntensity':m.get('extensions',{}).get('KHR_materials_emissive_strength',{}).get('emissiveStrength',1),'texture':False})
 byname={x['name']:x for x in expected};eq=[]
 for x in actual['meshes']:
  want=byname[x['name']]
  if x['name'] in ['WindowStatusIndicator','ReducedModeIndicator']:eq.append({k:v for k,v in x.items() if k not in ['color','emissive','emissiveIntensity']}=={k:v for k,v in want.items() if k not in ['color','emissive','emissiveIntensity']} and x['emissive']==x['color'])
  else:eq.append(x==want)
 result['actualOriginalMaterials']={'expected':expected,'actual':actual,'perMeshExact':eq};save()
 ck('actual original 132 source mesh materials including transparent glass, source indicators modeled separately, three original visual lights',len(actual['meshes'])==len(expected)==132 and len(set(x['name'] for x in actual['meshes']))==132 and all(eq) and len(set(x['material'] for x in expected))==22 and [x['type'] for x in actual['lights']]==['HemisphereLight','DirectionalLight','DirectionalLight'] and all(x['intensity']>0 for x in actual['lights']))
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
 return SOURCES[key],1 if key=='session' else 2
def source_gate_body_valid(q,path,released=False):
 spec,n=source_gate_spec(path);digests=q['appDigests'];good=(q['path']==path and q['requestedURL']==q['responseURL']==origin+path and q['status']==200 and q['ok'] is True and q['cacheControl']=='no-store' and q['requestNoStore'] is True and q['responseIdentity']=='exact native Response WeakMap' and all('[native code]' in q[k] for k in ['nativeFetchSource','nativeBodySource','nativeDigestSource']) and q['bodyCalls']==1 and q['bodyReceiverSame'] is True and q['bodyArgumentCount']==0 and 'fetchExact' in q['bodyStack'] and CURRENT+'identity.mjs' in q['bodyStack'] and q['bufferID']=='native-original-arraybuffer-1' and q['bufferType'] is True and q['bytes']==spec[1] and q['bodyUsed'] is True and q['nativeBodyFulfilled'] is True and q['sha256']==spec[2] and q['releaseRequested'] is released and q['released'] is released)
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
 resp=source_response_objects[req];bytes_=resp.body();spec,n=source_gate_spec(path);row={'request':json.loads(json.dumps(net)),'sameActualRequest':resp.request is req,'nativeResponseBytes':len(bytes_),'nativeResponseSHA256':sha(bytes_),'nativeResponseURL':resp.url,'nativeResponseStatus':resp.status,'bodyGate':body,'expectedPostReleaseAppDigests':n};result.setdefault('originalBodyGateReceipts',[]).append(row);save()
 return row
def original_body_gate_valid(row,path):
 spec,n=source_gate_spec(path);r=row['request'];events=r['events']
 return type(r['requestId']) is int and type(r['pageId']) is int and type(r['frameId']) is int and r['requestURL']==origin+path and r['requestMethod']=='GET' and r['resourceType']=='fetch' and '/equipment-prototypes/07-01/current/index.html' in r['frameAtStart'] and [q['kind'] for q in events]==['request','response','requestfinished'] and events[0]['monotonicNs']<=events[1]['monotonicNs']<=events[2]['monotonicNs'] and events[1]['status']==200 and events[1]['url']==origin+path and events[1]['cacheControl']=='no-store' and events[1]['contentLength']==str(spec[1]) and events[1]['sameRequest'] is True and row['sameActualRequest'] is True and row['nativeResponseBytes']==spec[1] and row['nativeResponseSHA256']==spec[2] and row['nativeResponseURL']==origin+path and row['nativeResponseStatus']==200 and row['bodyGate']['held']==1 and row['expectedPostReleaseAppDigests']==n and source_gate_body_valid(row['bodyGate']['receipt'],path)
def exact_controlled_storage_case(browser,phase,kind,font_gate=False,changed_theme=False):
 gate={'teaching':SOURCES['session'][0],'geometry':SOURCES['geometry'][0]}.get(phase);pending=phase=='pending';c=context(browser,gate_lease=pending,source_gate=gate)
 peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');A=FIXTURE['original-2000'];B=FIXTURE['original-14000'];safe_eval(peer,'x=>window.__qaExternalSet(x[0],x[1])',[KEY,A])
 if changed_theme:safe_eval(peer,"()=>window.__qaExternalSet('bts_theme','dark')")
 p=page_new(c);font_routes=[];case=phase+'-'+kind+('-changed-theme' if changed_theme else '')
 font='/fonts/tex-gyre-schola/texgyreschola-bold.otf'
 if font_gate:p.route(origin+font,lambda route:font_routes.append(route))
 p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
 if gate:
  safe_wait(p,'()=>window.__qaSourceGates.length===1',timeout=45000);body_receipt=original_body_gate_receipt(p,p,p.main_frame,gate);ck('actual exact original native body and RequestFinished before controlled peer gate '+case,original_body_gate_valid(body_receipt,gate))
 else:safe_wait(p,'()=>window.__qaLeaseCallbacks.length===1',timeout=45000)
 if changed_theme:
  safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p)
 if font_gate:
  safe_wait(p,"()=>document.fonts.status==='loading'",timeout=15000);ck('actual original font HTTP request genuinely gated while first native lock pending',len(font_routes)==1 and font_routes[0].request.url==origin+font)
 baseline=storage_passive(p);ck('actual source/lock pending gate '+case,baseline['state']['raw']==A and baseline['state']['writes']==0 and ((baseline['state']['reads']==0 and baseline['state']['canvasHidden'] and baseline['sourceGates']==1 and not baseline['held']) if gate else baseline['pendingOffers']==1 and baseline['held']==[KEY] and baseline['state']['sourceVisible']))
 safe_eval(p,'a=>{window.__qaStorageChronology=[];window.__qaTrackStorageChronology=true;window.__qaStationThemeTimers=[];window.__qaStationThemeNotices=[];window.__qaStationThemeAttributes=[];window.__qaTrackStationThemeTimer=true;window.__qaObserveStationThemeAttributes();window.__qaABAControl=a}',{'A':A,'B':B,'kind':kind})
 if kind=='clear':safe_eval(peer,'()=>window.__qaExternalClear()')
 else:safe_eval(peer,'x=>window.__qaExternalSet(x[0],x[1])',[KEY,B])
 safe_wait(p,'()=>window.__qaABAProof.length===1&&window.__qaStorageAfter.length>=1',timeout=15000)
 immediate=storage_passive(p);proof=immediate['aba'][0];after=next(x for x in immediate['after'] if x['key']==(None if kind=='clear' else KEY) and x['newRaw']==(None if kind=='clear' else B));payload=proof['payloadBefore']
 row={'phase':phase,'kind':kind,'actualFontGate':font_gate,'changedTheme':changed_theme,'before':baseline,'immediate':immediate,'matchingAfter':after};(result.setdefault('changedThemeControlledNativeStorage',[]) if changed_theme else result.setdefault('controlledNativeStorage',[])).append(row);save()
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
  font_routes[0].continue_();safe_eval(p,'async()=>{await document.fonts.ready;return true}');settle(p);source_bytes(p,font,(args.public/font.lstrip('/')).read_bytes())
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
  safe_wait(fr,"()=>window.__cabinet0701Inspection?.()?.authority?.writer===true",timeout=45000);fr.locator('#next').click();safe_wait(fr,"k=>window.__qaPeek(k)!==null",arg=KEY)
  safe_eval(fr,"""()=>{window.dispatchEvent(new PageTransitionEvent('pagehide'));document.querySelector('#model').dispatchEvent(new PageTransitionEvent('pagehide',{bubbles:true}))}""")
  ck('actual synthetic pagehide and wrong-source-target events inert',diag(fr)['authority']['writer'] and diag(fr)['poseVisible'] and counts(fr)['writes']==1)
 safe_eval(fr,'async()=>{await document.fonts.ready;return true}')
 before={'raw':session_raw(fr),'writes':counts(fr)['writes'],'diagnostic':diag(fr),'receipts':safe_eval(host,'receipts')};safe_eval(host,"()=>{document.querySelector('#station').src='/qa-lifecycle-host?replacement=1'}")
 safe_wait(host,"()=>receipts.some(r=>r.kind==='pagehide-after-source'&&r.trusted)",timeout=20000);safe_wait(host,"()=>document.querySelector('#station').contentWindow.location.pathname==='/qa-lifecycle-host'",timeout=20000)
 safe_wait(host,"async k=>!(await navigator.locks.query()).held.some(q=>q.name===k)",arg=KEY,timeout=20000);receipts=safe_eval(host,'receipts');native=[r for r in receipts if r['kind']=='pagehide-after-source' and r['trusted']];final=safe_eval(host,"k=>window.__qaPeek(k)",KEY);row={'kind':kind,'before':before,'receipts':receipts,'native':native,'afterRaw':final,'lateCallbackObserved':any(r['kind']=='late-lock-callback-enter' for r in receipts)};result.setdefault('lifecycleEvidence',[]).append(row);save()
 ck('actual genuine native pagehide source withdrawal '+kind,len(native)==1 and native[0]['currentTargetWindow'] and (native[0]['targetWindow'] or native[0]['targetDocument']) and native[0]['canvasHidden'] and native[0]['labelsHidden'] and native[0]['timelineHidden'] and native[0]['summaryHidden'] and native[0]['raw']==before['raw']==final and native[0]['writes']==before['writes'] and native[0]['writer'] in [False,None] and native[0]['lease'] in [False,None] and (native[0]['closed'] is None if source_gate else native[0]['closed'] is True))
 if source_gate:
  releases=[q for q in receipts if q['kind']=='source-gate-release-requested'];observed=[q for q in receipts if q['kind'].startswith('source-app-digest-')];row['originalBodyDeparture']={'before':body_receipt,'releaseRequests':releases,'observedBeforeReplacementContinuations':observed,'destroyedDocumentContinuation':'not observed after replacement'};save()
  ck('actual genuine pagehide before original buffer delivery with zero app digest and exactly one existing release '+kind,len(native)==len(releases)==1 and source_gate_body_valid(native[0]['exactSourceGate'],source_gate) and receipts.index(native[0])<receipts.index(releases[0]) and releases[0]['exactSourceGate']['releaseRequested'] is True and releases[0]['exactSourceGate']['released'] is False and releases[0]['exactSourceGate']['appDigests']==[] and releases[0]['exactSourceGate']['bufferID']==native[0]['exactSourceGate']['bufferID'])
 if kind=='pending':
  callbacks=[r for r in receipts if r['kind'].startswith('late-lock-callback')]
  ck('actual late native offered lock callback entered and returned without adoption or write',len(callbacks)==2 and [r['kind'] for r in callbacks]==['late-lock-callback-enter','late-lock-callback-return'] and all(r['raw']==before['raw'] and r['writes']==before['writes'] for r in callbacks))
 close_context(c)

def actual_natural_peer_and_foreign(browser):
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');A=session_raw(p);peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');B=FIXTURE['original-14000']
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
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');base=session_raw(p);synthetic_file_negative(p,FIXTURE['original-14000'].encode())
 for name,body in [('fatal-utf8',b'\xff\xfe\x00'),('utf8-bom',b'\xef\xbb\xbf'+FIXTURE['original-14000'].encode()),('forged-source',(FIXTURE['original-14000'].replace(SOURCES['geometry'][2],'0'*64)).encode()),('derived-report-instead',json.dumps({'schema':'bts.07-01.fixed-replay-report.v1','session':FIXTURE['original-14000']}).encode())]:
  row=file_attempt(p,name,body,'valid native',expected=False);ck('actual strict malformed or noncanonical file refused '+name,row['after']['raw']==row['before']['raw']==base and row['after']['writes']==row['before']['writes'] and row['after']['authority']['writer'] and not row['after']['consent'] and row['after']['authority']['session']['snapshot']==row['before']['authority']['session']['snapshot'])
 # Stale real local-file selection after exact raw drift; actual native event
 # happens before own diagnostic getter, source must refuse CAS.
 stale=FIXTURE['original-22000'];row=file_attempt(p,'stale-after-consent',FIXTURE['original-30000'].encode(),'stale native',drift=stale)
 ck('actual stale trusted file consent refuses exact peer/current replacement before diagnostic',row['preselection']['raw']==stale and row['postPassive']['raw']==stale and row['postPassive']['writes']==row['before']['writes'] and row['after']['raw']==stale and row['after']['authority']['session']['unknown'] and row['after']['authority']['session']['snapshot'] is None and unknown(p));unlock(p);close_context(c)
 c=context(browser);seed=page_new(c);seed.goto(origin+'/qa-lifecycle-host');safe_eval(seed,"a=>window.__qaExternalSet(a[0],String.fromCharCode(...a[1]))",[KEY,FORENSIC_UNITS]);p=page_new(c);ready(p);flags=forensic_flags(p);obs=unit_observation(p,authority=True);row={'before':obs,'flags':flags,'writes':counts(p)['writes']};result['actualForensic']=row;save()
 ck('actual malformed known invalid exact numeric storage and authority before any driver string transport',exact_forensic(obs,authority=True) and flags['invalid'] and flags['rawKnown'] and not flags['unknown'] and flags['writer'] and row['writes']==0 and p.locator('#model').is_hidden() and p.locator('#report-json').is_disabled() and p.locator('#replace-confirm').is_disabled())
 body=download(p,'#export-forensic','known-invalid-exact-utf16le.bin');after=unit_observation(p,authority=True);row['forensicExport']={'sha256':sha(body),'hex':body.hex(),'after':after,'writes':counts(p)['writes']};save();ck('actual exact UTF16LE forensic export NUL lone-surrogate CRLF and unchanged raw',body==FORENSIC_BYTES and exact_forensic(after,authority=True) and counts(p)['writes']==0 and not p.locator('#replace-confirm').is_disabled())
 import_bytes(p,'known-invalid-repair',FIXTURE['original-14000'].encode());retain(p,'known-invalid-repaired');close_context(c)
 c=context(browser);seed=page_new(c);seed.goto(origin+'/qa-lifecycle-host');oversize='x'*256001;safe_eval(seed,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,oversize]);p=page_new(c);ready(p);flags=forensic_flags(p)
 body=download(p,'#export-forensic','oversize-exact-utf16le.bin');row={'flags':flags,'bytes':len(body),'sha256':sha(body),'writes':counts(p)['writes'],'rawLength':safe_eval(p,'k=>window.__qaPeek(k).length',KEY)};result['oversizeForensic']=row;save()
 ck('actual oversize known invalid forensic exact and no repair/scene/write',flags['oversize'] and flags['invalid'] and flags['writer'] and row['rawLength']==256001 and body==oversize.encode('utf-16le') and row['writes']==0 and p.locator('#replace-confirm').is_disabled() and p.locator('#model').is_hidden());close_context(c)

def actual_storage_faults(browser):
 c=context(browser,deny_accessor_start=True);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000);safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=45000);p.wait_for_load_state('networkidle',timeout=15000);d=diag(p);row={'diagnostic':d,'passive':storage_passive(p)};result['initialAccessorFault']=row;save();ck('actual initial local Storage accessor denied before source await, no controller/no raw/read/write',d['authority'] is None and not d['ready'] and not d['poseVisible'] and row['passive']['state']['reads']==0 and row['passive']['state']['writes']==0 and row['passive']['held']==[] and state_withdrawn(row['passive']['state']) and all((p,origin+v[0]) not in response_objects for v in SOURCES.values()));close_context(c)
 c=context(browser,deny_start=True);p=page_new(c);ready(p,False);d=diag(p);ck('actual initially denied captured Storage read fails closed',d['authority']['session']['unknown'] and unknown(p) and counts(p)['writes']==0);close_context(c)
 c=context(browser,no_locks=True);p=page_new(c);ready(p,False);safe_wait(p,"()=>window.__cabinet0701Inspection().authority.healthy",timeout=15000);d=diag(p);ck('actual no native Web Locks read-only no authority',d['authority']['locksSupported'] is False and d['authority']['writer'] is False and p.locator('#next').is_disabled() and session_raw(p) is None and counts(p)['writes']==0);close_context(c)
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');base=session_raw(p);safe_eval(p,'()=>window.__qaQuota=true');n=counts(p)['writes'];click(p,'#next');settle(p);d=diag(p);row={'prior':base,'actual':d,'raw':session_raw(p),'counts':counts(p)};result['actualQuota']=row;save();ck('actual quota write refusal retains exact prior known raw without active writer or projection',row['raw']==base and row['counts']['writes']==n and not d['authority']['writer'] and d['authority']['session']['raw']==base and not d['poseVisible'])
 peer=page_new(c);peer.goto(origin+'/qa-lifecycle-host');safe_eval(peer,'()=>window.__qaExternalClear()');safe_wait(p,'()=>window.__qaStorageAfter.some(e=>e.key===null)',timeout=15000);ck('actual later native clear makes prior quota record sticky unknown',unknown(p) and session_raw(p) is None and counts(p)['writes']==n);close_context(c)
 for mode in ['read-denied','same-tab-drift']:
  c=context(browser);p=page_new(c);ready(p);action(p,'#next');prior=session_raw(p);n=counts(p)['writes'];p.locator('#export-raw').scroll_into_view_if_needed();settle(p);box=p.locator('#export-raw').bounding_box();assert box
  if mode=='read-denied':safe_eval(p,'()=>window.__qaDenyRead=true');expected=prior
  else:expected=FIXTURE['original-14000'];safe_eval(p,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,expected])
  nd=len(download_objects.get(p,[]));p.mouse.click(box['x']+box['width']/2,box['y']+box['height']/2);safe_wait(p,"()=>document.querySelector('#authority').textContent.includes('Fault')",timeout=15000);unlock(p);row={'mode':mode,'raw':session_raw(p),'passive':storage_passive(p),'downloadsBefore':nd,'downloadsAfter':len(download_objects.get(p,[]))};result.setdefault('guardedExport',[]).append(row);save();ck('actual guarded current export refuses before cached download '+mode,state_withdrawn(row['passive']['state']) and row['raw']==expected and row['passive']['state']['writes']==n and row['downloadsBefore']==row['downloadsAfter'] and unknown(p));close_context(c)

def actual_graphics(browser):
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');raw=session_raw(p);n=counts(p)['writes'];base=diag(p)
 safe_eval(p,"""()=>{const c=document.querySelector('#model');c.dispatchEvent(new WebGLContextEvent('webglcontextlost',{cancelable:true,bubbles:true}));c.dispatchEvent(new WebGLContextEvent('webglcontextrestored',{bubbles:true}))}""");settle(p);row={'events':safe_eval(p,'window.__qaGLEvents'),'before':base,'after':diag(p),'raw':session_raw(p),'counts':counts(p)};result['syntheticGL']=row;save();ck('synthetic graphics events actual healthy native context no source write or lease mutation',row['raw']==raw and row['counts']['writes']==n and row['after']['authority']['writer'] and row['after']['poseVisible'] and any(e['type']=='webglcontextlost' and not e['trusted'] and not e['actualLost'] for e in row['events']))
 lose(p);unlock(p);held=session_raw(p);d=diag(p);ck('actual native context loss writes one exact held event and hides scene',json.loads(held)['events'][-1]=={'type':'lost'} and json.loads(held)['snapshot']['hold'] and counts(p)['writes']==n+1 and not d['poseVisible'] and not d['authority']['writer']);retain(p,'real-graphics-held')
 restore(p);ck('real native restored context requires explicit writer/recover, exact hold unchanged',session_raw(p)==held and not diag(p)['authority']['writer'] and diag(p)['authority']['blockedAfterLoss']);click(p,'#lease');wait_writer(p);ck('restored held state no implicit replay or raw write',session_raw(p)==held and p.locator('#next').is_disabled());action(p,'#recover');retain(p,'real-graphics-recovered');close_context(c)
 c=context(browser);p=page_new(c);ready(p);import_bytes(p,'cap-ready',cap_raw().encode());n=counts(p)['writes'];ck('actual original exact cap reserve before native loss',snapshot(p)['revision']==158 and p.locator('#next').is_disabled());lose(p);unlock(p);ck('actual exact cap held r159 native loss one write',session_raw(p)==cap_raw(True) and counts(p)['writes']==n+1);retain(p,'cap-held');restore(p);click(p,'#lease');wait_writer(p);action(p,'#recover');ck('actual cap terminal r160 exact portable record after real recover',session_raw(p)==FIXTURE['cap-terminal'] and counts(p)['writes']==n+2 and p.locator('#next').is_disabled() and p.locator('#recover').is_disabled());retain(p,'cap-terminal-native');close_context(c)
 c=context(browser);p=page_new(c);ready(p);action(p,'#next');lose(p);unlock(p);B=FIXTURE['original-14000'];n=counts(p)['writes'];safe_eval(p,'a=>window.__qaExternalSet(a[0],a[1])',[KEY,B]);restore(p,known=False);ck('actual prior-loss owner raw drift before restored context refuses adoption and writer',unknown(p) and session_raw(p)==B and counts(p)['writes']==n);close_context(c)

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
 c=context(browser);owner=page_new(c);ready(owner);import_bytes(owner,'external-theme-baseline',FIXTURE['original-14000'].encode());raw=session_raw(owner)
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
 c=context(browser);p=page_new(c);ready(p);import_bytes(p,'theme-baseline',FIXTURE['original-14000'].encode());oldraw=session_raw(p);oldw=counts(p)['writes'];p.locator('#theme').scroll_into_view_if_needed();settle(p);ident=safe_eval(p,'window.__qaInstallStationBoundaryWitness()');theme={'identity':ident,'healthy':[]};result['actualSharedTheme']=theme;save()
 ck('actual established attached renderer and preceding exact source scene identity',ident['actualThemeAttach'] and ident['sceneUUID'] and ident['cameraUUID'] and ident['sourceUUID'] and ident['sequence']>0 and all(ident['boundIDs']))
 for expected_theme in ['dark','light']:
  reset_theme_witness(p);click(p,'#theme');wait_actual_theme_callback(p);obs=theme_observation(p);pairs=healthy_theme_pairs(obs,ident,oldraw,oldw);theme['healthy'].append({'expected':expected_theme,'actual':obs,'pairs':pairs});save()
  ck('actual healthy original shared deferred callback one native draw '+expected_theme,bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['raw']==oldraw and obs['writes']==oldw and obs['held']==[KEY] and obs['passive']['theme']==expected_theme and obs['passive']['sourceVisible'] and obs['passive']['canvasVisible'] and exact_attached_source(obs['passive'],ident))
 reset_theme_witness(p);B=FIXTURE['original-22000'];safe_eval(p,"""a=>{window.addEventListener('bts:viewer-theme',()=>queueMicrotask(()=>{const f=window.__qaActualFrame,s=f?.scene.getObjectByName('Original Thermo Scientific 1305 cabinet 07-01');window.__qaExternalSet(a[0],a[1]);window.__qaThemeDrift={sequence:window.__qaRenderSequence,sceneUUID:f?.scene?.uuid??null,cameraUUID:f?.camera?.uuid??null,sourceUUID:s?.uuid??null,sourceVisible:!!s?.visible,canvasVisible:!document.querySelector('#model').hidden,raw:window.__qaPeek(a[0]),theme:document.documentElement.dataset.theme}}),{once:true})}""",[KEY,B]);click(p,'#theme');safe_wait(p,'()=>!!window.__qaThemeDrift');wait_actual_theme_callback(p);obs=theme_observation(p);pairs=stale_theme_pairs(obs,ident,B,oldw);theme['beforeGetter']={'actual':obs,'pairs':pairs};save()
 ck('actual original scheduled callback executed after exact raw drift with no underlying draw otherwise inconclusive',bool(pairs) and len(pairs)==len(obs['callbacks']) and obs['drift']['raw']==B and obs['drift']['sourceVisible'] and obs['drift']['canvasVisible'] and exact_attached_source(obs['drift'],ident) and obs['afterSequence']==obs['drift']['sequence'] and not [x for x in obs['witnesses'] if x['sequence']>obs['drift']['sequence']] and obs['writes']==oldw)
 unlock(p);before_getter=theme_observation(p);theme['afterLeaseBeforeGetter']=before_getter;save();passive=before_getter['passive'];ck('actual stale shared theme boundary withdrew source/labels/charts and lease before own getter',before_getter['held']==[] and before_getter['raw']==B and before_getter['writes']==oldw and exact_attached_source(passive,ident) and not any(passive[k] for k in ['sourceVisible','canvasVisible','labelsVisible','sliceVisible','monitorVisible']) and passive['reportDisabled'] and passive['rawExportDisabled']);ck('actual later getter sticky unknown no adoption',unknown(p));close_context(c)
try:
 with sync_playwright() as play:
  browser=play.chromium.launch(executable_path=args.chrome,headless=not args.headful,args=FLAGS);result['browser']=browser.version;browser_index['browser']=browser.version;save()
  stage('six exact original same-length browser negatives before authority')
  for key,(url,n,digest) in SOURCES.items():
   b=(args.public/url.lstrip('/')).read_bytes();ck('actual built original source pin '+key,len(b)==n and sha(b)==digest)
   x=bytearray(b);x[3]^=1;modified=bytes(x);overrides[url]=modified;c=context(browser);p=page_new(c);p.goto(origin+ENTRY,wait_until='domcontentloaded',timeout=60000)
   safe_wait(p,'()=>document.querySelector("#source-status").textContent.includes("digest mismatch")',timeout=45000)
   d=diag(p);resp=response_objects[(p,origin+url)][-1];body=resp.body()
   with urlopen(origin+url) as rr:refetch=rr.read();status=rr.status;refetch_url=rr.geturl();refetch_cache=rr.headers.get('Cache-Control')
   row={'source':key,'url':url,'expectedOriginalSHA':digest,'mutationSHA':sha(modified),'actualBodySHA':sha(body),'actualRefetchSHA':sha(refetch),'browserStatus':resp.status,'refetchStatus':status,'refetchURL':refetch_url,'browserCache':resp.headers.get('cache-control'),'refetchCache':refetch_cache,'sourceStatus':safe_text(p.locator('#source-status')),'actual':d,'writes':counts(p)['writes'],'raw':session_raw(p),'leaseHeld':safe_eval(p,"async k=>(await navigator.locks.query()).held.some(x=>x.name===k)",KEY)};result.setdefault('sourceNegatives',[]).append(row);save()
   ck('actual same-length original source negative no lease/write '+key,len(modified)==n and sha(modified)!=digest and resp.status==status==200 and resp.url==refetch_url==origin+url and resp.headers.get('cache-control')==refetch_cache=='no-store' and body==refetch==modified and not d['ready'] and d['authority'] is None and not d['poseVisible'] and d['actual'] is None and row['writes']==0 and row['raw'] is None and not row['leaseHeld'] and p.locator('#next').is_disabled() and p.locator('#model').is_hidden())
   p.wait_for_load_state('networkidle',timeout=15000);close_context(c);del overrides[url]
  stage('actual transformed source positive and exact verified executable Blob')
  solver_url=SOURCES['session'][0];original=(args.public/solver_url.lstrip('/')).read_bytes();x=bytearray(original);x[4]^=1;poison[solver_url]={'count':0,'modified':bytes(x)};c=context(browser);p=page_new(c);ready(p);ck('one actual verified solver fetch, never second unverified executable source fetch',poison[solver_url]['count']==1);result['singleVerifiedFetch']={'actualSolverRequests':poison[solver_url]['count'],'secondResponseWouldHaveSHA':sha(poison[solver_url]['modified'])};del poison[solver_url];save()
  ck('actual known empty replay no automatic source write',session_raw(p) is None and counts(p)['writes']==0 and snapshot(p)['revision']==0)
  safe_eval(p,'async()=>{await document.fonts.ready;return true}');p.wait_for_load_state('networkidle',timeout=15000);settle(p)
  source_bytes(p,ENTRY,(args.public/CURRENT.lstrip('/')/'index.html').read_bytes())
  for key,(url,n,digest) in SOURCES.items():source_bytes(p,url,(args.public/url.lstrip('/')).read_bytes())
  for m in PROGRAM:
   url=CURRENT+m;source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  for url in ['/vendor/three/three.module.js','/vendor/three/three.core.js','/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/styles/viewer-theme.css','/equipment/07-01/model-front.webp','/equipment/07-01/model-panel.webp','/equipment/07-01/model-workspace.webp','/equipment/07-01/model-rear.webp','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf']:
   source_bytes(p,url,(args.public/urlsplit(url).path.lstrip('/')).read_bytes())
  orbit='/vendor/three/OrbitControls.js';resp=response_objects[(p,origin+orbit)][-1];body=resp.body();disk=(args.public/orbit.lstrip('/')).read_bytes()
  with urlopen(origin+orbit) as rr:refetch=rr.read();status=rr.status;orbit_final=rr.geturl();orbit_cache=rr.headers.get('Cache-Control')
  inpage=safe_eval(p,"""async u=>{const r=await fetch(u,{cache:'no-store'}),b=await r.arrayBuffer(),h=await crypto.subtle.digest('SHA-256',b);return {url:r.url,status:r.status,size:b.byteLength,sha:Array.from(new Uint8Array(h),v=>v.toString(16).padStart(2,'0')).join(''),bom:Array.from(new Uint8Array(b,0,3))}}""",origin+orbit)
  result['orbitTransport']={'actualBrowserBodySHA':sha(body),'bodyBytes':len(body),'actualRefetchSHA':sha(refetch),'diskSHA':sha(disk),'actualInpage':inpage,'bodyStatus':resp.status,'refetchStatus':status,'refetchURL':orbit_final,'bodyCache':resp.headers.get('cache-control'),'refetchCache':orbit_cache};save()
  ck('exact OrbitControls BOM-only known CDP transport normalization',resp.status==status==200 and resp.url==orbit_final==origin+orbit and resp.headers.get('cache-control')==orbit_cache=='no-store' and disk==refetch and len(disk)==38797 and sha(disk)=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and disk[:3]==b'\xef\xbb\xbf' and body==disk[3:] and len(body)==38794 and sha(body)=='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991' and inpage=={'url':origin+orbit,'status':200,'size':len(disk),'sha':sha(disk),'bom':[239,187,191]})
  safe_wait(p,'()=>window.__qaBlobModules.some(x=>x.sha256&&x.revoked)',timeout=15000);blob=safe_eval(p,'window.__qaBlobModules');result['verifiedOriginalSolverBlob']=blob;save();ck('actual verified original executable event-model module Blob exact and revoked',len(blob)==1 and blob[0]['size']==SOURCES['session'][1] and blob[0]['sha256']==SOURCES['session'][2] and blob[0]['type']=='text/javascript' and blob[0]['url'].startswith('blob:'+origin+'/') and len(blob[0]['url'])>len('blob:'+origin+'/') and blob[0]['revoked'])
  renderer=safe_eval(p,"""()=>{const c=document.querySelector('#model'),gl=c.getContext('webgl2'),x=gl.getExtension('WEBGL_debug_renderer_info');return {version:gl.getParameter(gl.VERSION),vendor:gl.getParameter(x.UNMASKED_VENDOR_WEBGL),renderer:gl.getParameter(x.UNMASKED_RENDERER_WEBGL),lost:gl.isContextLost(),attached:c.hasAttribute('data-bts-3d'),dpr:devicePixelRatio}}""");result['actualRenderer']=renderer;save();ck('actual genuine headful Chrome software WebGL2 renderer and shared theme attach',args.headful and renderer['attached'] and not renderer['lost'] and 'WebGL 2' in renderer['version'] and 'SwiftShader' in renderer['renderer'] and renderer['dpr']==1)
  source_materials(p);base=render_report(p,'initial');ck('actual user-visible no device/biological operation or biosafety qualification, only synthetic archive',all(x in safe_inner_text(p.locator('main')) for x in ['NO DEVICE CONNECTION','No live cabinet operation, biological handling, airflow, sterility, safety or certification is represented.','No position flag does not establish safety, containment or sterility.','Frame transitions are not procedure animations or guidance.']) and base['diagnostic']['report']['state']['presentSampleIds']==[])
  stage('actual original source fixed common metric views and genuine archived frame navigation')
  capture(p,'ordinary-desktop-light.png');click(p,'#focus');settle(p)
  for k in METRIC+MACROS:metric(p,'metric-light-'+k+'.png',k)
  click(p,'#focus');settle(p)
  for name,view in [('Manufacturer badge','overall'),('LCD window','panel'),('WindowStatusIndicator','panel'),('Counterweight plate','counter'),('Laminated transparent pane','front')]:
   d=source_ray(p,name,view,'inert-'+name);compare_source(base,d,name)
  d=source_ray(p,'Sash pull 284','sash','right-prior-to-2',{'type':'next'});compare_source(base,d,'archived2');ck('actual source right pull selects original archived frame 2 and A only',snapshot(p)['cursorMs']==2000 and d['diagnostic']['report']['state']['presentSampleIds']==['SEALED-A'])
  d=source_ray(p,'Sash pull 284','sash','right-to-9999',{'type':'next'});ck('actual source exact pre-event flag false',snapshot(p)['cursorMs']==9999 and not d['diagnostic']['report']['state']['warning'])
  d=source_ray(p,'Sash pull 284','sash','right-to-10000',{'type':'next'});compare_source(base,d,'archived10');ck('actual same sash and weight show fixed event position flag, no physical safety assertion',snapshot(p)['cursorMs']==10000 and d['diagnostic']['report']['state']['warning'])
  d=source_ray(p,'Sash pull -284','sash','left-to-9999',{'type':'previous'});ck('actual source left pull archived back only',snapshot(p)['cursorMs']==9999 and not d['diagnostic']['report']['state']['warning'])
  native_select(p,'#cursor','10000',{'type':'seek','ms':10000},'native-cursor10');native_select(p,'#cursor','14000',{'type':'seek','ms':14000},'native-cursor14');d=render_report(p,'archived14');compare_source(base,d,'archived14')
  ck('actual both independently identified original archived geometry copies visible at exact source frame',d['diagnostic']['report']['state']['presentSampleIds']==['SEALED-A','SEALED-B'])
  for name in ['Sealed witness lid','SEALED-B witness lid']:source_ray(p,name,'deck','passive-token-'+name)
  label_off_pair(p,'desktop-light-token-pair')
  native_select(p,'#cursor','15123',{'type':'seek','ms':15123},'native-cursor15123');d=render_report(p,'archived15123');ck('actual half-open millisecond prefix source intersections exact',[x['warningDurationS'] for x in d['diagnostic']['report']['sampleHistory']]==[5.123,1.123])
  for t in [19000,21999,22000,26000,30000]:
   action(p,'#next');d=render_report(p,'operator-'+str(t));compare_source(base,d,'archived-'+str(t));retain(p,'operator-'+str(t));ck('actual exact selected authored cursor '+str(t),snapshot(p)['cursorMs']==t)
   if t in [21999,22000]:ck('actual source original event boundary exact '+str(t),d['diagnostic']['report']['state']['warning']==(t==21999))
  full=json.loads((args.public/SOURCES['archive'][0].lstrip('/')).read_bytes());ck('actual full original archived report exact, 12/9/8/17',d['diagnostic']['report']==full and full['summary']=={'warningDurationS':12,'sampleWarningSeconds':17,'affectedSampleIds':['SEALED-A','SEALED-B']} and [x['warningDurationS'] for x in full['sampleHistory']]==[9,8])
  chart_capture(p,'desktop-light-timeline','timeline-map');chart_capture(p,'desktop-light-summary','summary-map');native_report(p,'full-original');raw=session_raw(p);exact=download(p,'#export-raw','actual-original-operator-session.json');ck('actual native exact canonical session export bytes',exact==raw.encode());retain(p,'original-final-export')
  click(p,'#theme');click(p,'#focus');settle(p)
  for k in ['overall','panel','sash','counter']:metric(p,'metric-dark-'+k+'.png',k)
  click(p,'#focus');chart_capture(p,'desktop-dark-timeline','timeline-map');chart_capture(p,'desktop-dark-summary','summary-map');ck('actual light/dark change does not alter source replay',session_raw(p)==raw)
  native_select(p,'#fixture','no-excursion-comparator',{'type':'fixture','id':'no-excursion-comparator'},'native-comparator');native_select(p,'#cursor','30000',{'type':'seek','ms':30000},'native-comparator-final');v=native_report(p,'full-comparator');ck('actual exact finite mathematical no-excursion comparator zero flag duration',v['report']['summary']=={'warningDurationS':0,'sampleWarningSeconds':0,'affectedSampleIds':[]});retain(p,'comparator-final-export')
  p.wait_for_load_state('networkidle',timeout=15000);close_context(c)
  stage('historical original separate source page unchanged new station journal absent')
  hc=context(browser);hp=page_new(hc);historical='/simulations/equipment/07-01/simulator/';res=hp.goto(origin+historical,wait_until='domcontentloaded',timeout=60000);assert res and res.status==200
  safe_wait(hp,"()=>document.querySelector('#cab-3d-status')?.textContent.includes('3D cabinet')",timeout=45000);safe_eval(hp,'async()=>{await document.fonts.ready;return true}');hp.wait_for_load_state('networkidle',timeout=15000)
  source_bytes(hp,SOURCES['geometry'][0],(args.public/SOURCES['geometry'][0].lstrip('/')).read_bytes());source_bytes(hp,SOURCES['session'][0],(args.public/SOURCES['session'][0].lstrip('/')).read_bytes());click(hp,'#cab-finish');histbody=download(hp,'#cab-export','historical-original-report.json');histpath=args.out/'historical-original-reader.png';safe_locator_eval(hp.locator('#cab-canvas'),"e=>e.scrollIntoView({block:'center',behavior:'instant'})");hp.screenshot(path=str(histpath),animations='disabled',timeout=20000)
  histdisk=(args.public/historical.strip('/')/'index.html').read_bytes();result['historicalReader']={'url':res.url,'status':res.status,'bodySHA':sha(res.body()),'diskSHA':sha(histdisk),'report':json.loads(histbody),'pngSHA':sha(histpath.read_bytes()),'actualRenderStatus':safe_text(hp.locator('#cab-3d-status')),'newJournal':session_raw(hp),'writes':counts(hp)['writes']};save()
  ck('actual historical independent existing reader exact original archived report and no new journal/source writes',res.url==origin+historical and res.headers.get('cache-control')=='no-store' and res.body()==histdisk and json.loads(histbody)==full and session_raw(hp) is None and counts(hp)['writes']==0);close_context(hc)
  stage('actual 25 exact portable histories via native files and real exclusive peer/reload')
  for key,expected in FIXTURE.items():
   cc=context(browser);pp=page_new(cc);ready(pp);import_bytes(pp,'portable-'+key,expected.encode());d=render_report(pp,'portable-'+key)
   ck('actual exact Node-sourced stored cursor and fixture '+key,d['authority']['session']['snapshot']==json.loads(expected)['snapshot'] and session_raw(pp)==expected)
   rb=download(pp,'#export-raw','portable-'+key+'.json');ck('actual native Node-sourced archive roundtrip '+key,rb==expected.encode());browser_index['portable'].append({'name':key,'raw':rb.decode(),'sha256':sha(rb)});browser_index['imports'].append({'name':key,'raw':expected,'sha256':sha(expected.encode())})
   report=download(pp,'#report-json','portable-'+key+'-report.json');browser_index['reports'].append({'name':'portable-'+key,'file':'portable-'+key+'-report.json','sha256':sha(report),'rawSHA256':sha(expected.encode())});ck('actual portable derived report and current raw exact '+key,json.loads(report)['session']==expected and json.loads(report)['report']==d['diagnostic']['report']);save()
   peer=page_new(cc);ready(peer,False);wait_peer(peer);ck('actual benign no-event peer exact raw/lease exclusion '+key,session_raw(peer)==expected and not diag(peer)['authority']['writer'] and diag(peer)['poseVisible'] and counts(peer)['writes']==0);browser_index['peers'].append({'name':key+'-peer','raw':session_raw(peer),'sha256':sha(expected.encode())});save()
   pp.wait_for_load_state('networkidle',timeout=15000);pp.close();unlock(peer);click(peer,'#lease');wait_writer(peer);ck('actual successor exclusive lease and exact bound raw unchanged '+key,session_raw(peer)==expected and counts(peer)['writes']==0);peer.wait_for_load_state('networkidle',timeout=15000);peer.close();reloaded=page_new(cc);ready(reloaded);ck('actual independent reload canonical exact '+key,session_raw(reloaded)==expected and diag(reloaded)['authority']['session']['raw']==expected and counts(reloaded)['writes']==0);browser_index['peers'].append({'name':key+'-reload','raw':session_raw(reloaded),'sha256':sha(expected.encode())});save();reloaded.wait_for_load_state('networkidle',timeout=15000);close_context(cc)
  stage('actual local file consent, malformed transport, original source reserve and live authority')
  actual_file_authority_cases(browser);actual_storage_faults(browser);actual_graphics(browser)
  stage('actual native early source, pending lock, delayed original font, real trusted storage and pagehide cases')
  for phase in ['teaching','geometry','pending']:
   for kind in ['B','clear']:exact_controlled_storage_case(browser,phase,kind,font_gate=(phase=='pending' and kind=='clear'))
  exact_controlled_storage_case(browser,'pending','clear',changed_theme=True)
  actual_natural_peer_and_foreign(browser)
  for k in ['before-teaching','before-geometry','pending','established']:lifecycle_case(browser,k)
  stage('actual narrow ordinary and fixed metric source in both themes, actual token label feature pairs and chart readability')
  cc=context(browser,{'width':390,'height':844});pp=page_new(cc);ready(pp);import_bytes(pp,'narrow-archive-both',FIXTURE['original-14000'].encode());n=counts(pp)['writes'];raw=session_raw(pp)
  for theme in ['light','dark']:
   if theme=='dark':click(pp,'#theme')
   set_view(pp,'overall');safe_eval(pp,'window.scrollTo(0,0)');settle(pp);capture(pp,'narrow-top-'+theme+'.png',prepare=False,full=False)
   before=layout(pp);camera=diag(pp)['camera'];safe_eval(pp,'()=>{window.__qaTrackEntryWheel=true;window.__qaWheelEvents=[]}')
   pp.mouse.move(4,400);pp.mouse.wheel(0,300);settle(pp);safe_wait(pp,'()=>scrollY>0',timeout=15000)
   wheel=safe_eval(pp,'window.__qaWheelEvents');after=layout(pp);result.setdefault('narrowWheel',[]).append({'theme':theme,'before':before,'after':after,'events':wheel,'cameraBefore':camera,'cameraAfter':diag(pp)['camera']});save();ck('actual trusted ordinary page gutter scroll without source zoom '+theme,bool(wheel) and all(e['trusted'] and not e['targetOnModel'] and not e['focus'] and e['x']<before['canvas']['x'] for e in wheel) and after['scrollY']>0 and diag(pp)['camera']==camera and session_raw(pp)==raw and counts(pp)['writes']==n)
   # Center for a strictly full viewport receipt, separately labeled screenshot preparation.
   rr=capture(pp,'narrow-ordinary-'+theme+'.png',prepare=True);ck('actual ordinary narrow strictly full canvas at unchanged source metric '+theme,not rr['layout']['focus'] and rr['layout']['scrollY']>0 and rr['cameraAfter']['horizontalWidthM']==3.20 and rr['cameraAfter']['zoom']==1)
   click(pp,'#focus');settle(pp)
   for k in ['overall','sash','deck']:metric(pp,'narrow-focus-'+theme+'-'+k+'.png',k)
   label_off_pair(pp,'narrow-'+theme+'-token-pair',detail=True);click(pp,'#focus');settle(pp)
   # Explicit actual native imports, not a hidden test-only cursor mutation.
   import_bytes(pp,'narrow-'+theme+'-complete',FIXTURE['original-30000'].encode());chart_capture(pp,'narrow-'+theme+'-timeline','timeline-map');chart_capture(pp,'narrow-'+theme+'-summary','summary-map')
   import_bytes(pp,'narrow-'+theme+'-restored',raw.encode());n+=2;ck('actual narrow exact source restored after explicit real archive imports '+theme,session_raw(pp)==raw and counts(pp)['writes']==n)
  close_context(cc)
  stage('positive actual native shared theme callback stale drift before own getter')
  actual_external_station_theme(browser)
  theme_actual(browser)
  stage('exact receipt inventory, strict complete request/diagnostic gate')
  browser_index['actualRaws']=[{'raw':x['raw'],'sha256':x['sha256']} for k in ['portable','peers','imports'] for x in browser_index[k]]+[{'raw':(args.out/x['file']).read_text(),'sha256':x['sha256']} for x in browser_index['operator']]
  ck('actual all 25 portable imports/roundtrips, 50 independent exact peer/reloads, and all operator histories',len(browser_index['portable'])==len(browser_index['imports'])==25 and len(browser_index['peers'])==50 and len(browser_index['operator'])>=16 and len(browser_index['reports'])==27 and len(browser_index['actualRaws'])>=116)
  required=['ordinary-desktop-light.png']+['metric-light-'+k+'.png' for k in METRIC+MACROS]+['metric-dark-'+k+'.png' for k in ['overall','panel','sash','counter']]+['narrow-'+x+'-'+t+'.png' for t in ['light','dark'] for x in ['top','ordinary']]+['narrow-focus-'+t+'-'+k+'.png' for t in ['light','dark'] for k in ['overall','sash','deck']]+[t+'-'+m+'.png' for t in ['desktop-light','desktop-dark','narrow-light','narrow-dark'] for m in ['timeline','summary']]+[pair+'-labels-'+v+'.png' for pair in ['desktop-light-token-pair','narrow-light-token-pair','narrow-dark-token-pair'] for v in ['on','off']]
  ck('all mandatory native composed screenshots, eight native charts and three actual feature label pairs retained',len(result['screens'])==len(required) and len({x['file'] for x in result['screens']})==len(required) and {x['file'] for x in result['screens']}==set(required) and len(result['displayProofs'])==8 and len(result.get('featureLabelPairs',[]))==3 and not result['captureFailures'] and all((args.out/q['file']).is_file() and sha((args.out/q['file']).read_bytes())==q['sha256'] for q in result['screens']+result['displayProofs']))
  result['blobNetworkDiagnosis']=blob_network_diagnosis(result.get('blobDocumentReceipts',[]),result.get('blobNativeRequests',[]),result['requestFailures'],result.get('blobDiagnosticAnomalies',[]),result.get('blobFrameNavigations',[]));save()
  result['retiredTeachingDiagnosis']=retired_teaching_diagnosis(result.get('blobDocumentReceipts',[]),result.get('blobNativeRequests',[]),result.get('blobFrameNavigations',[]),result.get('controlledNativeStorage',[]),result.get('lifecycleEvidence',[]),result['blobNetworkDiagnosis']);save()
  result['httpFailures']=[x for x in result['requests'] if x['url'].startswith(('http://','https://')) and not strict_local_http(x)];start_counts=collections.Counter((x['url'],x['method']) for x in result['requestStarts']);finished_counts=collections.Counter((x['url'],x['method']) for x in result['requestFinished']);response_counts=collections.Counter((x['url'],x['method']) for x in result['requests'] if x['url'].startswith(('http://','https://')));result['networkSummary']={'started':sum(start_counts.values()),'finished':sum(finished_counts.values()),'responses':sum(response_counts.values()),'unmatchedStarted':[{'url':k[0],'method':k[1],'count':n} for k,n in (start_counts-finished_counts).items()],'unmatchedResponse':[{'url':k[0],'method':k[1],'count':n} for k,n in (start_counts-response_counts).items()]};save()
  ck('actual all HTTP(S) local request statuses and completions, no failed request or browser console warning/error',not result['errors'] and not result['warnings'] and not result['requestFailures'] and not result['externalRequests'] and not result['httpFailures'] and not (start_counts-finished_counts) and not (start_counts-response_counts))
  ck('all exactly sixteen allowlisted chart visual checks observed once and no deferred nonvisual failures',len(result['visualChecks'])==len(CHART_VISUAL_NAMES) and {q['name'] for q in result['visualChecks']}==CHART_VISUAL_NAMES and all(sum(q['name']==n for q in result['checks'])==1 for n in CHART_VISUAL_NAMES) and result['visualFailures']==[q['name'] for q in result['visualChecks'] if q['pass'] is False] and all(q['pass'] is True or q in result['visualChecks'] for q in result['checks']))
  ck('actual passive original Blob script request identity and exact originating document coverage for successful zero-failure run',result['blobNetworkDiagnosis']['scriptCoverageCompleteForSuccessfulRun'])
  ck('actual all five original verified native teaching digests in each retired source document and no late Blob creation/request, genuine healthy import and revoke retained',result['retiredTeachingDiagnosis']['pass'])
  ck('strict finite typed evidence serialization',not result['serializationAnomalies']);browser.close();result['materialComplete']=True;result['visualGatePassed']=not result['visualFailures'];stage('complete');save()
  print('MATERIAL COMPLETE; '+('ALL CHART VISUAL CHECKS PASS' if result['visualGatePassed'] else 'DEFERRED CHART VISUAL HOLD: '+', '.join(result['visualFailures'])),flush=True)
except Exception as e:
 result['failure']={'type':type(e).__name__,'error':str(e),'traceback':traceback.format_exc()};save();raise
finally:
 overrides.clear();poison.clear();server.shutdown()
