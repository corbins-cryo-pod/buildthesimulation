"""Exact evidence-only local native typed transport and independent proof replay.
No source render, source getter, application response replacement, browser retry,
or new navigation. Native bodies are captured before each actual document retires.
"""
import argparse,base64,collections,hashlib,json,math,pathlib,time
from urllib.parse import urlsplit
CURRENT='/equipment-prototypes/10-07/current/'
ENTRY=CURRENT+'index.html?evidence=1'
HOST='/qa-lifecycle-host'
HOST_BODY=b'<!doctype html><meta charset="utf-8"><title>Isolated lifecycle evidence host</title><script>window.receipts=[];addEventListener("message",e=>{if(e.origin===location.origin&&e.data?.qaMP2851007===true)receipts.push(e.data)})</script>'
CONDITIONAL=('range','if-match','if-none-match','if-modified-since','if-unmodified-since','if-range')
MIME={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json; charset=utf-8','.glb':'model/gltf-binary','.gz':'application/gzip','.svg':'image/svg+xml','.webp':'image/webp','.ttf':'font/ttf','.otf':'font/otf','.ico':'image/x-icon'}
SOURCES={'geometry': ('/equipment/10-07/sutter-mp285.glb', 156712, '5b97fa1faac27716a7cf899b40cead94b734ed5b9876d1e6867e91e7cd28d1b7', '48dc89808613d397133a83995e016cdf5722c0976042065d1d77675ade40d371'), 'session': ('/equipment/10-07/solver.mjs', 2324, '87260478dbd76a6e3feffad6477fd2265e1398a905a183912d1e4508bd7cb9bc', '4e574519780231b1742af4ebff15daaa68367ab14840cc92fabd997579884930'), 'archive': ('/equipment/10-07/example-pose.json', 941, '55c05d88a41834ba5ad1332623dffef56854ab2fe175a16e0a76a49e8700c616', '5108aa0ab383518a894aa7555d15a564edeff2a3419d4e796d82a4fa3aba5180'), 'reference': ('/equipment/10-07/reference-plan.json', 1476, '476e938e7c21b6d07f88e54974b83f4db88b1836c4ee2a0ba257523142511675', '807a1ab4c116b8c050716c130442a98ae999aee388b146503645638867226b4a'), 'verification': ('/equipment/10-07/verification.json', 1844, 'fdd3f3a9688d19202f25e8b3b620b1cea4408d38ccfd1e7a4af7ece97a7eb52c', '9a9ffba46f465976cccaa3fb4f0bcec200cc4e44e12e704b6658a0daa160d4d2'), 'interactions': ('/equipment/10-07/interactions.json', 1936, 'a0c012e8b9eadc1b35871c3e29b83bd204e05b9df7b77e2b7a28baef8dd8ea40', 'b1375df440935e2b606addee973e86a4abd3886b4ec861d88baf5cd98c58d520'), 'history': ('/simulations/crystal-palace/working-models/10-07.glb.gz', 294301, '7301452c3f78df75bf7b929c6cc5a1edab56678e9dd9e92db911cd4241da146a', '2d22252c7e566cf9bcd41816f65fec5adebe42ed82904af1248442ada1bd9701')}
SECOND_SOLVER_SHA='51acd256a8f262a2d3ab2d99dd7e1c8517daa2235121d52af2208d03096e9aff'
FONT_GATE_ID='pending-clear-original-Schola700'
FONT_GATE_PATH='/fonts/tex-gyre-schola/texgyreschola-bold.otf'
FONT_GATE_SIZE=208840
FONT_GATE_SHA='d15c819163f73e502c3b57e077e23a39d41215e80d8432daada6e1cf009713bb'
FAVICON='/favicon.ico'
FAVICON_FETCH_METADATA={'sec-fetch-dest':'image','sec-fetch-mode':'no-cors','sec-fetch-site':'same-origin'}
FAVICON_SIZE=2630
FAVICON_SHA='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'
ORBIT_STRIPPED_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
ALLOWED={ENTRY,HOST,HOST+'?replacement=1',CURRENT+'app.mjs?viewer-theme=1',*[CURRENT+k for k in ['identity.mjs','state.mjs','controller.mjs','rig.mjs','history.mjs','pointer.mjs','labels.mjs','display.mjs','station.css']],*[s[0] for s in SOURCES.values()],'/vendor/three/three.module.js','/vendor/three/three.core.js',ORBIT,'/scripts/theme.js?viewer-theme=1','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/equipment/10-07/original-front.svg','/equipment/10-07/original-work.svg','/favicon.ico'}
SHA=lambda b:hashlib.sha256(b).hexdigest()
def write_json(p,v):p.write_text(json.dumps(v,indent=2,allow_nan=False,ensure_ascii=True)+'\n')
def lower_headers(h):return {str(k).lower():str(v) for k,v in h.items()}
# Check actual selected raw fields before normalization can erase a
# duplicate case alias or coerce a non-string. Other transport headers retain
# their previous handling; no blanket unrelated-header restriction.
RESPONSE_SELECTED=('content-type','content-length','cache-control','location','content-encoding','content-range')
REQUEST_SELECTED=CONDITIONAL+('referer',)+RESPONSE_SELECTED
def selected_headers(raw,selected):
 assert type(raw)is dict
 for name in selected:
  vals=[v for k,v in raw.items()if type(k)is str and k.lower()==name]
  assert len(vals)<=1 and all(type(v)is str for v in vals),(name,vals)
 return lower_headers(raw)
def selected_header_list(raw,selected,normalized):
 assert type(raw)is list
 for name in selected:
  vals=[q['value']for q in raw if type(q['name'])is str and q['name'].lower()==name]
  assert len(vals)<=1 and all(type(v)is str for v in vals) and vals==([normalized[name]]if name in normalized else []),(name,vals,normalized.get(name))
def verify_pw_header_evidence(q):
 req=q['request'];res=q['response'];initial=selected_headers(q['requestRawAtStart'],REQUEST_SELECTED)
 assert all(k not in initial for k in CONDITIONAL)
 assert selected_headers(req['headersRaw'],REQUEST_SELECTED)==req['headers']
 assert selected_headers(res['headersRaw'],RESPONSE_SELECTED)==res['headers']
 assert selected_headers(res['headersAtResponseRaw'],RESPONSE_SELECTED)==res['headersAtResponse']
 selected_header_list(req['headerList'],REQUEST_SELECTED,req['headers'])
 selected_header_list(res['headerList'],RESPONSE_SELECTED,res['headers'])
 assert all(initial[k]==req['headers'][k]for k in REQUEST_SELECTED if k in initial and k in req['headers'])
 return True

def unique_native_header(raw,name):
 # Inspect selected raw CDP fields before case-folded normalization can
 # collapse conflicting or identical aliases. Never coerce a field value.
 assert type(raw)is dict and type(name)is str and name==name.lower()
 values=[v for k,v in raw.items() if type(k)is str and k.lower()==name]
 assert len(values)==1 and type(values[0])is str,(name,values)
 return values[0]
def request_path(origin,url):
 assert url.startswith(origin+'/') and not url.startswith(origin+'//'),url
 p=urlsplit(url);assert p.scheme=='http' and not p.fragment and p.username is None and p.password is None
 path=p.path+('?' +p.query if p.query else '');assert path in ALLOWED,path;return p.path,path
def content_type(path):
 if path==HOST:return MIME['.html']
 suffix=pathlib.PurePosixPath(path).suffix;assert suffix in MIME,path;return MIME[suffix]
def typed_headers(req,res,length,expected,blob=False):
 assert req['method']=='GET' and req['postData'] is None and req['redirectedFrom'] is None and req['redirectedTo'] is None
 assert res['status']==200 and not res['fromServiceWorker'] and res['url']==req['url']
 h=req['headers'];z=res['headers'];assert all(k not in h for k in CONDITIONAL)
 if 'headerList'in req:
  assert all(sum(q['name'].lower()==k for q in req['headerList'])==0 for k in CONDITIONAL)
 if 'headerList'in res:
  for k in ('content-type','content-length','cache-control','content-encoding','location','content-range'):
   vals=[q['value'] for q in res['headerList'] if q['name'].lower()==k];assert vals==([z[k]] if k in z else []),(k,vals,z.get(k))
 assert all(k not in z for k in ('location','content-encoding','content-range'))
 assert z.get('content-type')==expected and z.get('content-length')==str(length)
 if not blob:assert z.get('cache-control')=='no-store'
def xor(b,index):
 x=bytearray(b);x[index]^=1;return bytes(x)
def expected_route_bytes(origin,url,original,native):
 path,complete=request_path(origin,url)
 if path==ORBIT and native!=original:
  assert len(original)==38797 and SHA(original)==ORBIT_RAW_SHA and original[:3]==b'\xef\xbb\xbf'
  assert len(native)==38794 and SHA(native)==ORBIT_STRIPPED_SHA and native==original[3:]
  return 'exact-prior-identical-OrbitControls-native-BOM-only'
 assert original==native,(path,SHA(original),SHA(native))
 return 'exact'
def stack_frames(stack):
 rows=[]
 while stack:
  rows.extend(stack.get('callFrames',[]));stack=stack.get('parent')
 return rows
def native_extra_complete(row):
 if 'response'not in row:return False
 flag=row['response'].get('hasExtraInfo')
 return type(flag)is bool and (('requestExtra'in row and 'responseExtra'in row) if flag else ('requestExtra'not in row and 'responseExtra'not in row))
def native_timing_proof(q,origin,capture_ns=None):
 # Native responseReceived timestamp is event metadata, not the time
 # when the HTTP response headers completed. Keep independently ordered
 # observer callbacks and actual ResourceTiming transport inequalities.
 # Chrome 158 sibling archival cases demonstrated responseEvent > finish.
 s=q['start'];r=q['response'];f=q['finished'];z=r['response'];u=s['request']['url']
 assert q['id']==s['requestId']==r['requestId']==f['requestId'] and r['type']==s['type'] and z['url']==u
 st,rt,ft=s['timestamp'],r['timestamp'],f['timestamp'];obs=[q['startObservedNs'],q['responseObservedNs'],q['finishedObservedNs']]
 def finite_nonnegative(v):return type(v) in (int,float) and math.isfinite(v) and v>=0
 assert all(finite_nonnegative(v)for v in [st,rt,ft]) and st<=rt and st<=ft
 assert all(type(v)is int and v>=0 for v in obs) and obs[0]<=obs[1]<=obs[2]
 if capture_ns is not None:assert type(capture_ns)is int and obs[2]<=capture_ns
 out={'start':st,'responseEvent':rt,'finished':ft,'observerNs':obs,'responseEventAfterFinish':rt>ft}
 if u.startswith(('http://','https://')):
  assert u.startswith(origin+'/') and not u.startswith(origin+'//');pu=urlsplit(u);assert pu.scheme=='http' and not pu.fragment and pu.username is None and pu.password is None
  tm=z['timing'];assert type(tm)is dict
  t0,h0,h1=tm['requestTime'],tm['receiveHeadersStart'],tm['receiveHeadersEnd']
  assert all(finite_nonnegative(v)for v in [t0,h0,h1])
  hs=t0+h0/1000;he=t0+h1/1000
  assert all(finite_nonnegative(v)for v in [hs,he]) and st<=t0<=hs<=he<=ft and he<=rt,(u,st,t0,hs,he,ft,rt)
  return {**out,'kind':'actual-native-HTTP-ResourceTiming','requestTime':t0,'receiveHeadersStartMs':h0,'receiveHeadersEndMs':h1,'headerStart':hs,'headerEnd':he}
 # This branch supplies no invented transport timing. The final typed
 # validator additionally requires exact original Script Blob body,
 # current frame/loader and same actual creation/revocation provenance.
 assert u.startswith('blob:'+origin+'/') and s['type']=='Script' and 'timing'not in z,(u,s['type'],z.get('timing'))
 return {**out,'kind':'actual-native-Script-Blob-timing-absent','nativeResourceTimingAbsent':True}
def native_source_stack(start,origin,path):
 frames=stack_frames(start.get('initiator',{}).get('stack',{}));assert start.get('initiator',{}).get('type')=='script'
 wanted=[('fetchExact',origin+CURRENT+'identity.mjs')]
 wanted.append(('loadOriginal',origin+CURRENT+'rig.mjs') if path==SOURCES['geometry'][0] else ('loadHistorical',origin+CURRENT+'history.mjs') if path==SOURCES['history'][0] else ('loadTeaching',origin+CURRENT+'identity.mjs'))
 for n,u in wanted:assert any(z.get('functionName')==n and z.get('url')==u and type(z.get('lineNumber')) is int and type(z.get('columnNumber')) is int for z in frames),(path,n,frames)
 return wanted
def retain_bytes(root,b):
 digest=SHA(b);p=root/'native-bodies'/(digest+'.bin');p.parent.mkdir(parents=True,exist_ok=True)
 if p.exists():assert p.read_bytes()==b
 else:p.write_bytes(b)
 return {'bodyFile':str(p.relative_to(root)),'bytes':len(b),'sha256':digest}
def load_body(root,q):
 p=root/q['bodyFile'];assert p.parent==root/'native-bodies' and p.name==q['sha256']+'.bin' and not p.is_symlink()
 b=p.read_bytes();assert len(b)==q['bytes'] and SHA(b)==q['sha256'];return b

class NativeLedger:
 def __init__(self,root,origin,page_id,frame_info):
  self.root=root;self.origin=origin;self.page_id=page_id;self.frame_info=frame_info;self.pages={};self.pw={};self.objects={};self.requests={};self.responses={};self.request_frames={};self.request_parents={};self.doc_frames={};self.doc_parents={};self.docs={};self.current={};self.committed={};self.pw_navigations=[];self.cdp={};self.cdp_frames=[];self.sessions={};self.cdp_pending_extras={};self.cdp_excluded={};self.final_docs={};self.errors=[];self.flushes=[];self.downloads=[];self.poisons=[];self.preactions=[];self.actionMarks=[]
 def passive(self,kind,fn,*args):
  try:return fn(*args)
  except Exception as e:
   p=args[0];event=args[1] if len(args)>1 else None
   self.errors.append({'page':self.page_id(p),'observer':kind,'url':getattr(event,'url',None),'error':repr(e)})
   return None
 def attach(self,p):
  pid=self.page_id(p);assert pid not in self.pages;self.pages[pid]=p
  c=p.context.new_cdp_session(p);self.sessions[pid]=c;self.cdp[pid]={};self.cdp_pending_extras[pid]={};self.cdp_excluded[pid]={}
  def safe(fn):
   def observed(e):
    try:fn(e)
    except Exception as exc:self.errors.append({'page':pid,'nativeObserver':fn.__name__,'error':str(exc),'event':e})
   return observed
  def started(e):
   i=e['requestId'];url=e['request']['url'];rows=self.cdp[pid];excluded=self.cdp_excluded[pid]
   if i in rows or i in excluded:
    (rows if i in rows else excluded)[i].setdefault('redirects',[]).append(e);return
   target=rows if url.startswith(('http://','https://','blob:')) else excluded
   target[i]={'id':i,'page':pid,'start':e,'startObservedNs':time.monotonic_ns(),**self.cdp_pending_extras[pid].pop(i,{})}
  def phase(e,key):
   rows=self.cdp[pid];i=e['requestId'];excluded=self.cdp_excluded[pid]
   row=rows.get(i) if i in rows else excluded.get(i)
   if row is None:row=self.cdp_pending_extras[pid].setdefault(i,{})
   if key in row:row.setdefault('duplicatePhases',[]).append({'kind':key,'event':e})
   else:row[key]=e;row[key+'ObservedNs']=time.monotonic_ns()
  def frame(e):self.cdp_frames.append({'page':pid,'event':e,'observerNs':time.monotonic_ns()})
  c.on('Network.requestWillBeSent',safe(started));c.on('Network.responseReceived',safe(lambda e:phase(e,'response')));c.on('Network.loadingFinished',safe(lambda e:phase(e,'finished')));c.on('Network.loadingFailed',safe(lambda e:phase(e,'failed')));c.on('Network.requestWillBeSentExtraInfo',safe(lambda e:phase(e,'requestExtra')));c.on('Network.responseReceivedExtraInfo',safe(lambda e:phase(e,'responseExtra')));c.on('Network.requestServedFromCache',safe(lambda e:phase(e,'servedFromCache')));c.on('Page.frameNavigated',safe(frame));c.send('Network.enable',{'maxTotalBufferSize':80_000_000,'maxResourceBufferSize':8_000_000});c.send('Page.enable')
 @staticmethod
 def doc_key(doc):
  return None if doc is None else [doc['page'],doc['frameId'],doc['ordinal']]
 def frame_owner(self,p,fr):
  # Native Playwright cached Frame properties only, not a product getter,
  # source request, extra render, or renderer/authority operation.
  f=self.frame_info(p,fr);parent=fr.parent_frame;parentid=None if parent is None else self.frame_info(p,parent)['frameId'];pid=self.page_id(p)
  return f,parent,{'sameActualPage':self.pages.get(pid) is p and fr.page is p,'attached':not fr.is_detached(),'parentFrameId':parentid}
 def pw_phase(self,p,r,i,phase,resp=None):
  fr=r.frame;f,parent,own=self.frame_owner(p,fr);pid=self.page_id(p);key=(pid,f['frameId']);current=self.current.get(key);committed=self.committed.get(key)
  return {'phase':phase,'observedNs':time.monotonic_ns(),'frame':f,'page':pid,'requestURL':r.url,'requestType':r.resource_type,'isNavigationRequest':r.is_navigation_request(),'sameActualRequest':self.requests.get(i) is r,'sameActualFrame':self.request_frames.get(i) is fr,'sameActualParent':i in self.request_parents and self.request_parents[i] is parent,'sameDocumentFrame':current is not None and self.doc_frames.get(tuple(self.doc_key(current))) is fr,'sameDocumentParent':current is not None and tuple(self.doc_key(current)) in self.doc_parents and self.doc_parents[tuple(self.doc_key(current))] is parent,'sameActualResponse':None if resp is None else self.responses.get(i) is resp and resp.request is r and resp.url==r.url,'responseURL':None if resp is None else resp.url,'currentDocument':self.doc_key(current),'committedDocument':self.doc_key(committed),**own}
 def frame_nav(self,p,fr):
  f,parent,own=self.frame_owner(p,fr);pid=self.page_id(p);key=(pid,f['frameId']);doc=self.current.get(key);previous=self.committed.get(key)
  commit=doc is not None and doc['url']==f['frameURL']
  row={'frame':f,'page':pid,'observerNs':time.monotonic_ns(),'currentDocument':self.doc_key(doc),'previousCommittedDocument':self.doc_key(previous),'committedDocument':self.doc_key(doc) if commit else None,'sameActualDocumentFrame':None if not commit else self.doc_frames.get(tuple(self.doc_key(doc))) is fr,'sameActualDocumentParent':None if not commit else tuple(self.doc_key(doc)) in self.doc_parents and self.doc_parents[tuple(self.doc_key(doc))] is parent,**own}
  self.pw_navigations.append(row)
  if commit:
   assert row['sameActualDocumentFrame'] and row['sameActualDocumentParent'] and row['sameActualPage'] and row['attached'] and not doc['commits']
   # The original navigation-start Frame snapshot is immutable. Only
   # the genuine native commit on the same stored Frame may establish
   # its committed name (Chromium initially reports blank for an iframe).
   verified_commit_frame(doc,row)
   doc['frameName']=f['frameName'];doc['commits'].append(row);self.committed[key]=doc
  else:assert f['frameURL'] in ('','about:blank') and previous is None,('unbound or unexpected actual native frame navigation',row)
 def start(self,p,r):
  if not r.url.startswith(('http://','https://','blob:')):return
  assert r not in self.objects
  pid=self.page_id(p);i=len(self.pw)+1;fr=r.frame;f,parent,own=self.frame_owner(p,fr);key=(pid,f['frameId']);previous=self.committed.get(key);nav=r.is_navigation_request()
  assert not nav or r.resource_type=='document' and r.url.startswith(('http://','https://'))
  if nav:
   ordinal=1+sum(x['page']==pid and x['frameId']==f['frameId'] for x in self.docs.values());doc={'page':pid,'frameId':f['frameId'],'ordinal':ordinal,'url':r.url,'frameName':f['frameName'],'mainFrame':f['isMainFrame'],'parentFrameId':own['parentFrameId'],'navigationRequestId':i,'navigationStartFrame':f,'previousCommittedDocument':self.doc_key(previous),'commits':[]};dk=(pid,f['frameId'],ordinal);assert dk not in self.docs;self.docs[dk]=doc;self.current[key]=doc;self.doc_frames[dk]=fr;self.doc_parents[dk]=parent
  else:doc=self.current.get(key)
  self.objects[r]=i;self.requests[i]=r;self.request_frames[i]=fr;self.request_parents[i]=parent
  phase=self.pw_phase(p,r,i,'request')
  self.pw[i]={'id':i,'page':pid,'frameAtStart':f,'document':self.doc_key(doc),'url':r.url,'type':r.resource_type,'isNavigationRequest':nav,'startNs':phase['observedNs'],'ownershipAtStart':phase,'requestRawAtStart':dict(r.headers),'response':None,'finished':None,'failed':None}
 def response(self,p,r):
  if not r.url.startswith(('http://','https://','blob:')):return
  req=r.request;i=self.objects[req];row=self.pw[i];assert row['response'] is None and i not in self.responses;self.responses[i]=r;phase=self.pw_phase(p,req,i,'response',r)
  raw=dict(r.headers);row['response']={'id':i,'url':r.url,'status':r.status,'headersAtResponseRaw':raw,'headersAtResponse':selected_headers(raw,RESPONSE_SELECTED),'atNs':phase['observedNs'],'fromServiceWorker':r.from_service_worker,'ownership':phase}
 def finish(self,p,r):
  if r not in self.objects:return
  i=self.objects[r];row=self.pw[i];assert row['finished'] is None;phase=self.pw_phase(p,r,i,'requestfinished',self.responses.get(i));row['finished']={'id':i,'url':r.url,'atNs':phase['observedNs'],'ownership':phase}
 def fail(self,p,r):
  if r not in self.objects:return
  i=self.objects[r];assert self.pw[i]['failed'] is None;phase=self.pw_phase(p,r,i,'requestfailed',self.responses.get(i));self.pw[i]['failed']={'id':i,'url':r.url,'failure':r.failure,'atNs':phase['observedNs'],'ownership':phase}
 def retain_poison(self,p,key,index,original,modified,role,refetch=None):
  pid=self.page_id(p);self.poisons.append({'page':pid,'key':key,'index':index,'role':role,'original':retain_bytes(self.root,original),'modified':retain_bytes(self.root,modified),'actualIndependentRefetch':None if refetch is None else retain_bytes(self.root,refetch)})
 def retain_download(self,p,d,artifact,body):
  self.downloads.append({'page':self.page_id(p),'url':d.url,'suggestedFilename':d.suggested_filename,'artifact':artifact,'body':retain_bytes(self.root,body)})
 def pw_body(self,i):
  row=self.pw[i]
  if 'body' in row or 'bodyError' in row:return
  try:
   r=self.requests[i];res=self.responses[i];p=self.pages[row['page']]
   assert row['finished'] and row['response'] and row['failed'] is None
   def redirect(x):return None if x is None else {'id':self.objects.get(x),'url':x.url}
   row['metadataOwnershipBefore']=self.pw_phase(p,r,i,'deferred-metadata-before',res)
   raw_req=dict(r.all_headers());raw_res=dict(res.all_headers());row['request']={'id':i,'url':r.url,'method':r.method,'postData':r.post_data,'headersRaw':raw_req,'headers':selected_headers(raw_req,REQUEST_SELECTED),'headerList':r.headers_array(),'redirectedFrom':redirect(r.redirected_from),'redirectedTo':redirect(r.redirected_to)}
   row['response']['headersRaw']=raw_res;row['response']['headers']=selected_headers(raw_res,RESPONSE_SELECTED);row['response']['headerList']=res.headers_array();assert verify_pw_header_evidence(row);row['body']=retain_bytes(self.root,res.body());row['metadataOwnershipAfter']=self.pw_phase(p,r,i,'deferred-metadata-after',res)
  except Exception as e:row['bodyError']=str(e)
 def cdp_body(self,pid,i,row):
  if 'body' in row or 'bodyError' in row:return
  try:
   assert 'response' in row and 'finished' in row and 'failed' not in row and not row.get('redirects')
   body=self.sessions[pid].send('Network.getResponseBody',{'requestId':i});assert type(body['base64Encoded']) is bool
   raw=base64.b64decode(body['body'],validate=True) if body['base64Encoded'] else body['body'].encode('utf-8','strict')
   row['body']=dict(retain_bytes(self.root,raw),base64Encoded=body['base64Encoded'])
  except Exception as e:row['bodyError']=str(e)
 def cdp_named(self,row):
  u=row['start']['request']['url'];return u in {self.origin+x[0] for x in SOURCES.values()} or u.startswith('blob:'+self.origin+'/') and row['start'].get('type')=='Script'
 def actual_native_frame(self,p,frame,tree):
  actual,parent,own=self.frame_owner(p,frame);pid=self.page_id(p);d=self.committed.get((pid,actual['frameId']))
  assert d is not None and self.current.get((pid,actual['frameId'])) is d and actual==owned_frame(d)
  k=tuple(self.doc_key(d));assert self.doc_frames[k] is frame and self.doc_parents[k] is parent and own['sameActualPage'] is True and own['attached'] is True and own['parentFrameId']==d['parentFrameId']
  native=observed_cdp_commit(d,self.docs,self.cdp[pid],self.cdp_frames)
  matches=[q for q in frame_tree_rows(tree)if q['id']==native['id'] and q['loaderId']==native['loaderId']]
  assert len(matches)==1 and native_frame_signature(matches[0])==native_frame_signature(native),(actual,native,matches)
  return actual,matches[0]
 def preflight_held(self,p,req,resp,frame,path):
  # Only this genuine existing current-document native request may complete.
  # Browser native application Response/Promise/body remains held unchanged.
  pid=self.page_id(p);i=self.objects[req];row=self.pw[i];u=self.origin+path
  assert self.requests[i] is req and self.responses[i] is resp and resp.request is req and req.frame is frame and row['url']==u
  assert row['document'] is not None and row['finished'] is not None and row['failed'] is None
  doc=self.docs[tuple(row['document'])];assert doc['url']==self.origin+ENTRY and doc['page']==pid
  deadline=time.monotonic()+15
  while True:
   tree=self.sessions[pid].send('Page.getFrameTree');f,native=self.actual_native_frame(p,frame,tree)
   assert doc['frameId']==f['frameId'] and doc['url']==f['frameURL']
   matching=[(n,r)for n,r in self.cdp[pid].items()if r['start']['request']['url']==u and r['start'].get('frameId')==native['id'] and r['start'].get('loaderId')==native['loaderId']]
   assert len(matching)<=1,matching
   if matching and 'response'in matching[0][1] and 'finished'in matching[0][1] and native_extra_complete(matching[0][1]):break
   assert time.monotonic()<deadline,('named current-document CDP native completion missing',pid,path,matching)
   time.sleep(.01)
  cid,cd=matching[0];self.pw_body(i);self.cdp_body(pid,cid,cd)
  tree=self.sessions[pid].send('Page.getFrameTree');f,now=self.actual_native_frame(p,frame,tree);assert now['id']==native['id'] and now['loaderId']==native['loaderId']
  docs=[(n,r)for n,r in self.cdp[pid].items()if r['start'].get('type')=='Document' and r['start']['request']['url']==doc['url'] and r['start'].get('frameId')==now['id'] and r['start'].get('loaderId')==now['loaderId']]
  assert len(docs)==1,docs
  did,nav=docs[0];proof={'page':pid,'path':path,'url':u,'document':list(row['document']),'documentRecord':doc,'currentPWFrame':f,'nativeFrame':now,'frameTree':tree,'pwRequest':row,'cdpRequest':cd,'cdpDocumentRequest':nav,'sameExistingPWRequest':self.requests[i] is req,'sameExistingPWResponse':self.responses[i] is resp and resp.request is req,'sameExistingPWFrame':req.frame is frame,'captureNs':time.monotonic_ns(),'cdpDocumentRequestId':did,'cdpRequestId':cid,'pwRequestId':i}
  proof=json.loads(json.dumps(proof));assert not any(q['document']==proof['document'] and q['path']==path for q in self.preactions);self.preactions.append(proof);self.save()
  held_preaction_proof(self.root,self.origin,proof)
  return proof
 def mark_preaction(self,proof,kind):
  assert proof in self.preactions and not any(q['document']==proof['document'] and q['path']==proof['path'] for q in self.actionMarks)
  q={'page':proof['page'],'document':proof['document'],'path':proof['path'],'kind':kind,'pwRequestId':proof['pwRequestId'],'cdpRequestId':proof['cdpRequestId'],'proofCapturedNs':proof['captureNs'],'actionMarkedNs':time.monotonic_ns()};assert q['actionMarkedNs']>=q['proofCapturedNs'];self.actionMarks.append(q);self.save();return q
 def finish_action_mark(self,q,issued,returned):
  assert q in self.actionMarks and 'actionIssuedNs'not in q and q['proofCapturedNs']<=q['actionMarkedNs']<=issued<=returned
  q.update(actionIssuedNs=issued,actionReturnedNs=returned);self.save()
 def flush(self,p,retiring=None):
  pid=self.page_id(p)
  # Exact current documents, not historical/other-frame requests. The
  # retiring iframe is isolated from unrelated page pending requests.
  if retiring is None:p.wait_for_load_state('networkidle',timeout=15000)
  candidates=[(k,d) for k,d in self.docs.items() if d['page']==pid and k not in self.final_docs]
  if retiring is not None:
   rf=self.frame_info(p,retiring);candidates=[(k,d) for k,d in candidates if d['frameId']==rf['frameId'] and d['url']==rf['frameURL']];assert len(candidates)==1
   f,native=self.actual_native_frame(p,retiring,self.sessions[pid].send('Page.getFrameTree'))
   target_key=candidates[0][0];scope={'mode':'exact-retiring-document-native-only','document':list(target_key),'nativeFrameId':native['id'],'nativeLoaderId':native['loaderId'],'nativeDocumentURL':native['url']}
  else:scope={'mode':'ordinary-page-final-native'}
  assert candidates,'No extra final native document closure allowed'
  def owners(tree):
   rows=frame_tree_rows(tree);out={}
   for k,d in candidates:
    try:
     actual,q=self.actual_native_frame(p,self.doc_frames[k],tree);assert actual==owned_frame(d)
    except Exception:
     write_json(self.root/('failed-native-frame-tree-page-'+str(pid)+'.json'),{'document':d,'frameTree':tree,'pwNavigations':self.pw_navigations,'cdpFrames':self.cdp_frames})
     self.save();raise
    out[k]=(q['id'],q['loaderId'])
   assert len(set(out.values()))==len(out);return out
  first_tree=self.sessions[pid].send('Page.getFrameTree');owner=owners(first_tree)
  def snapshot():
   pw=[i for i,r in self.pw.items() if r['page']==pid and r['document'] is not None and tuple(r['document']) in owner]
   cd=[i for i,r in self.cdp[pid].items() if (r['start'].get('frameId'),r['start'].get('loaderId')) in owner.values()]
   return {'pw':pw,'pwResponses':[i for i in pw if self.pw[i]['response'] is not None],'pwFinished':[i for i in pw if self.pw[i]['finished'] is not None],'pwFailed':[i for i in pw if self.pw[i]['failed'] is not None],'cdpAll':cd,'cdpNamed':[i for i in cd if self.cdp_named(self.cdp[pid][i])],'cdpResponses':[i for i in cd if 'response'in self.cdp[pid][i]],'cdpFinished':[i for i in cd if 'finished'in self.cdp[pid][i]],'cdpExtrasComplete':[i for i in cd if native_extra_complete(self.cdp[pid][i])],'cdpFailed':[i for i in cd if 'failed'in self.cdp[pid][i]]}
  def complete(q):return q['pw']==q['pwResponses']==q['pwFinished'] and not q['pwFailed'] and q['cdpAll']==q['cdpResponses']==q['cdpFinished']==q['cdpExtrasComplete'] and not q['cdpFailed']
  deadline=time.monotonic()+15;wait_rows=[]
  while True:
   frame_tree=self.sessions[pid].send('Page.getFrameTree');assert owners(frame_tree)==owner;before=snapshot()
   if retiring is not None:
    f,actual=self.actual_native_frame(p,retiring,frame_tree);assert actual['id']==native['id'] and actual['loaderId']==native['loaderId']
   wait_rows.append({'observedNs':time.monotonic_ns(),'snapshot':before})
   if complete(before):break
   if before['pwFailed'] or before['cdpFailed'] or time.monotonic()>=deadline:
    self.flushes.append({'page':pid,'scope':scope,'incomplete':True,'waitRows':wait_rows,'documents':[]});self.save();raise AssertionError(('exact scoped current document native request completion unresolved',scope,before))
   time.sleep(.01)
  for i in before['pw']:self.pw_body(i)
  for i in before['cdpAll']:self.cdp_body(pid,i,self.cdp[pid][i])
  frame_tree=self.sessions[pid].send('Page.getFrameTree');assert owners(frame_tree)==owner;after=snapshot()
  receipt={'page':pid,'scope':scope,'retiringFrame':None if retiring is None else self.frame_info(p,retiring),'waitRows':wait_rows,'before':before,'after':after,'frameTree':frame_tree,'bodyIds':[i for i in after['pw'] if 'body'in self.pw[i]],'cdpBodyIds':[i for i in after['cdpAll'] if 'body'in self.cdp[pid][i]],'documents':[]}
  self.flushes.append(receipt)
  for k,d in candidates:
   assert k not in self.final_docs
   ids=[i for i,r in self.pw.items() if r['document']==list(k)];native_ids=[i for i in after['cdpAll'] if (self.cdp[pid][i]['start'].get('frameId'),self.cdp[pid][i]['start'].get('loaderId'))==owner[k]]
   receipt['documents'].append({'key':list(k),'pwIds':ids,'cdpIds':native_ids});self.final_docs[k]={'flush':len(self.flushes),'pwIds':ids,'cdpIds':native_ids}
  self.save()
  assert before==after and complete(before) and before['pw']==receipt['bodyIds'] and before['cdpAll']==receipt['cdpBodyIds'],receipt
 def save(self):
  write_json(self.root/'native-network-ledger.json',{'origin':self.origin,'pw':list(self.pw.values()),'documents':list(self.docs.values()),'pwNavigations':self.pw_navigations,'cdp':self.cdp,'cdpFrames':self.cdp_frames,'observerErrors':self.errors,'pendingCDPExtraEvents':self.cdp_pending_extras,'excludedCDPRequests':self.cdp_excluded,'flushes':self.flushes,'finalDocuments':[{'key':list(k),**v} for k,v in self.final_docs.items()],'downloads':self.downloads,'poisons':self.poisons,'preactions':self.preactions,'actionMarks':self.actionMarks})

def frame_tree_rows(t):
 def walk(n):
  yield n['frame']
  for x in n.get('childFrames',[]):yield from walk(x)
 return list(walk(t['frameTree']))
def doc_key(d):return [d['page'],d['frameId'],d['ordinal']]
def owned_frame(d,url=None):
 return {'frameId':d['frameId'],'frameName':d['frameName'],'frameURL':d['url'] if url is None else url,'isMainFrame':d['mainFrame']}
def verified_commit_frame(d,v):
 # Start/precommit evidence is never rewritten. Permit only the first
 # native commit of the two exact named iframe fixtures, verified in the
 # original harness; never allow a rename of an existing document.
 k=doc_key(d);old=d['navigationStartFrame'];f=v['frame']
 assert old=={'frameId':d['frameId'],'frameName':old['frameName'],'frameURL':old['frameURL'],'isMainFrame':d['mainFrame']}
 assert f=={'frameId':d['frameId'],'frameName':f['frameName'],'frameURL':d['url'],'isMainFrame':d['mainFrame']}
 assert v['page']==d['page'] and v['currentDocument']==v['committedDocument']==k and v['previousCommittedDocument']==d['previousCommittedDocument'] and v['parentFrameId']==d['parentFrameId'] and all(v[x]is True for x in ['sameActualDocumentFrame','sameActualDocumentParent','sameActualPage','attached'])
 assert (d['parentFrameId']is None) is d['mainFrame'] and type(v['observerNs']) is int
 if old['frameName']!=f['frameName']:
  target=urlsplit(d['url']);path=target.path+('?' +target.query if target.query else '')
  assert not d['mainFrame'] and d['parentFrameId']!=d['frameId'] and d['ordinal']==1 and d['previousCommittedDocument'] is None and old['frameURL'] in ('','about:blank') and old['frameName']=='' and target.scheme=='http' and not target.fragment and (path,f['frameName']) in [(HOST,'same-session'),(ENTRY,'station')],('unexpected native Frame rename',old,f)
 return f

def verify_commit(d):
 assert len(d['commits'])==1;v=d['commits'][0]
 assert verified_commit_frame(d,v)==owned_frame(d)
 return v

def native_frame_signature(f):
 return (f['id'],f['loaderId'],f['url'],f.get('name',''),f.get('parentId'))

def parent_document_at_commit(d,pwdocs):
 if d['parentFrameId'] is None:return None
 t=verify_commit(d)['observerNs']
 matches=[p for p in pwdocs.values()if p['page']==d['page'] and p['frameId']==d['parentFrameId'] and p['commits'] and verify_commit(p)['observerNs']<=t]
 assert matches and d['parentFrameId']!=d['frameId']
 times=[verify_commit(p)['observerNs'] for p in matches];assert len(set(times))==len(times)
 return max(matches,key=lambda p:verify_commit(p)['observerNs'])

def observed_cdp_commit(d,pwdocs,rows,events):
 # Native event, Document request and live frame tree must agree on the
 # same committed loader/Frame/parent, not merely URL/name resemblance.
 verify_commit(d);parent=parent_document_at_commit(d,pwdocs)
 parent_id=None if parent is None else observed_cdp_commit(parent,pwdocs,rows,events)['id']
 matches=[]
 for e in events:
  if e['page']!=d['page']:continue
  f=e['event']['frame']
  if f['url']!=d['url'] or f.get('name','')!=d['frameName'] or f.get('parentId')!=parent_id:continue
  for i,r in rows.items():
   start=r['start']
   if start.get('type')=='Document' and start['request']['url']==d['url'] and start.get('frameId')==f['id'] and start.get('loaderId')==f['loaderId']:
    assert r['id']==i==start['requestId'] and r['page']==d['page'] and not r.get('redirects') and 'failed'not in r
    assert f['id'] and f['loaderId'] and r['startObservedNs']<=e['observerNs']
    matches.append(f)
 assert len(matches)==1,(doc_key(d),matches)
 return matches[0]
def verify_pw_ownership(q,d,pwdocs=None):
 # Observed navigation commit is the boundary. Only its own Document
 # network response/finish may legitimately see the exact old URL before
 # commit. Never allow a subresource to borrow a pending/stale owner.
 k=doc_key(d);commit=verify_commit(d);nav=q['isNavigationRequest'];assert type(nav)is bool and nav is (q['type']=='document' and q['id']==d['navigationRequestId'])
 assert q['document']==k and q['page']==d['page'] and q['frameAtStart']==q['ownershipAtStart']['frame']
 if nav:
  previous=d['previousCommittedDocument'];old=d['navigationStartFrame'];assert old==q['frameAtStart'] and q['url']==d['url'] and q['startNs']<commit['observerNs']
  if previous is None:assert d['ordinal']==1 and old['frameURL'] in ('','about:blank')
  else:
   assert pwdocs is not None and previous==[d['page'],d['frameId'],d['ordinal']-1] and tuple(previous) in pwdocs;pd=pwdocs[tuple(previous)]
   assert old==owned_frame(pd) and pd['parentFrameId']==d['parentFrameId'] and verify_commit(pd)['observerNs']<=q['startNs'] and pd['url']!=d['url']
 else:previous=None;old=None
 phases=[('request',q['ownershipAtStart'],q['startNs']),('response',q['response']['ownership'],q['response']['atNs']),('requestfinished',q['finished']['ownership'],q['finished']['atNs']),('deferred-metadata-before',q['metadataOwnershipBefore'],q['metadataOwnershipBefore']['observedNs']),('deferred-metadata-after',q['metadataOwnershipAfter'],q['metadataOwnershipAfter']['observedNs'])]
 times=[v for _,_,v in phases];assert all(type(v)is int for v in times) and times==sorted(times)
 for label,a,t in phases:
  assert a['phase']==label and a['observedNs']==t and a['page']==d['page'] and a['requestURL']==q['url'] and a['requestType']==q['type'] and a['isNavigationRequest'] is nav and a['currentDocument']==k and a['parentFrameId']==d['parentFrameId']
  assert all(a[x]is True for x in ['sameActualRequest','sameActualFrame','sameActualParent','sameDocumentFrame','sameDocumentParent','sameActualPage','attached'])
  if label=='request':assert a['sameActualResponse'] is None and a['responseURL'] is None
  else:assert a['sameActualResponse'] is True and a['responseURL']==q['url']
  if nav and t<commit['observerNs']:
   assert label in ('request','response','requestfinished') and a['committedDocument']==previous and a['frame']==old
  else:assert t>=commit['observerNs'] and a['committedDocument']==k and a['frame']==owned_frame(d)
 return {'document':k,'requestId':q['id'],'nativeCommitNs':commit['observerNs'],'navigation':nav,'phases':[{'phase':name,'observedNs':v,'frameURL':a['frame']['frameURL'],'frameName':a['frame']['frameName'],'currentDocument':a['currentDocument'],'committedDocument':a['committedDocument']}for name,a,v in phases]}
def verify_pw_commit_map(pwdocs,pw,ledger):
 commits={k:verify_commit(d)for k,d in pwdocs.items()}
 for k,d in pwdocs.items():
  if d['parentFrameId'] is not None:
   assert d['parentFrameId']!=d['frameId'] and any(pd['page']==d['page'] and pd['frameId']==d['parentFrameId'] and commits[pk]['observerNs']<=commits[k]['observerNs'] for pk,pd in pwdocs.items()),('unbound native parent frame',d)
 navs=ledger['pwNavigations'];assert [r['observerNs'] for r in navs]==sorted(r['observerNs']for r in navs)
 seen=[];initial=set()
 for r in navs:
  assert r['sameActualPage'] is True and r['attached'] is True and (r['parentFrameId'] is None) is r['frame']['isMainFrame']
  if r['committedDocument'] is None:
   key=(r['page'],r['frame']['frameId']);assert r['frame']['frameURL'] in ('','about:blank') and r['previousCommittedDocument'] is None and r['sameActualDocumentFrame'] is None and r['sameActualDocumentParent'] is None and key not in initial;initial.add(key)
   first=[d for d in pwdocs.values()if (d['page'],d['frameId'])==key and d['ordinal']==1];assert len(first)==1 and r['observerNs']<commits[tuple(doc_key(first[0]))]['observerNs'] and r['currentDocument'] in (None,doc_key(first[0]))
  else:
   k=tuple(r['committedDocument']);assert commits[k]==r and k not in seen;seen.append(k)
 assert set(seen)==set(commits) and len(seen)==len(commits)
 out=[verify_pw_ownership(q,pwdocs[tuple(q['document'])],pwdocs)for q in pw.values()];assert len({q['requestId']for q in out})==len(pw)
 return out

def held_preaction_proof(root,origin,p):
 path=p['path'];spec=[v for v in SOURCES.values()if v[0]==path];assert len(spec)==1
 _,size,expected_sha,_=spec[0];assert path in [SOURCES['session'][0],SOURCES['geometry'][0],SOURCES['history'][0]]
 d=p['documentRecord'];f=p['currentPWFrame'];n=p['nativeFrame'];pw=p['pwRequest'];cd=p['cdpRequest'];nav=p['cdpDocumentRequest'];url=origin+path
 assert p['url']==url and p['page']==d['page']==pw['page']==cd['page']==nav['page'] and p['document']==pw['document']==[d['page'],d['frameId'],d['ordinal']]
 assert d['url']==f['frameURL']==n['url']==origin+ENTRY and d['frameId']==f['frameId'] and d['frameName']==f['frameName']==n.get('name','') and d['mainFrame'] is f['isMainFrame'] is (not bool(n.get('parentId')))
 assert n in frame_tree_rows(p['frameTree']) and all(p[k]is True for k in ['sameExistingPWRequest','sameExistingPWResponse','sameExistingPWFrame'])
 assert p['pwRequestId']==pw['id']==pw['request']['id']==pw['response']['id']==pw['finished']['id'] and pw['url']==pw['finished']['url']==url and pw['type']=='fetch' and pw['frameAtStart']==f and pw['failed'] is None and 'bodyError'not in pw and pw['startNs']<=pw['response']['atNs']<=pw['finished']['atNs']<=p['captureNs']
 verify_pw_ownership(pw,d);assert pw['metadataOwnershipAfter']['observedNs']<=p['captureNs']
 assert verify_pw_header_evidence(pw) and isinstance(pw['request']['headerList'],list) and isinstance(pw['response']['headerList'],list) and pw['response']['headersAtResponse'].get('content-type')==pw['response']['headers'].get('content-type')
 typed_headers(pw['request'],pw['response'],size,content_type(path));a=load_body(root,pw['body']);assert len(a)==size and SHA(a)==expected_sha
 s=cd['start'];r=cd['response'];z=r['response'];e=cd['finished'];assert p['cdpRequestId']==cd['id']==s['requestId']==r['requestId']==e['requestId'] and native_extra_complete(cd) and not cd.get('redirects') and 'failed'not in cd and not cd.get('duplicatePhases') and 'bodyError'not in cd
 assert s['documentURL']==d['url'] and s['frameId']==r['frameId']==n['id'] and s['loaderId']==r['loaderId']==n['loaderId'] and s['type']==r['type']=='Fetch' and s['request']['url']==z['url']==url and not z.get('fromDiskCache',False) and not z.get('fromPrefetchCache',False) and 'servedFromCache'not in cd
 timing=native_timing_proof(cd,origin,p['captureNs']);assert timing['kind']=='actual-native-HTTP-ResourceTiming'
 nh={'url':url,'method':s['request']['method'],'postData':s['request'].get('postData'),'headers':selected_headers(s['request']['headers'],REQUEST_SELECTED),'redirectedFrom':None,'redirectedTo':None};nr={'url':z['url'],'status':z['status'],'headers':selected_headers(z['headers'],RESPONSE_SELECTED),'fromServiceWorker':z.get('fromServiceWorker',False)}
 typed_headers(nh,nr,size,content_type(path));assert z['mimeType']==content_type(path).split(';')[0];native_source_stack(s,origin,path);b=load_body(root,cd['body']);assert b==a
 for k in ['content-type','content-length','cache-control','location','content-encoding','content-range']:assert pw['response']['headers'].get(k)==nr['headers'].get(k)
 if 'requestExtra'in cd:assert cd['requestExtra']['requestId']==cd['id'] and cd['requestExtraObservedNs']<=p['captureNs'] and all(k not in selected_headers(cd['requestExtra']['headers'],REQUEST_SELECTED) for k in CONDITIONAL)
 if 'responseExtra'in cd:assert cd['responseExtra']['requestId']==cd['id'] and cd['responseExtraObservedNs']<=p['captureNs'] and cd['responseExtra']['statusCode']==200 and all(selected_headers(cd['responseExtra']['headers'],RESPONSE_SELECTED).get(k)==nr['headers'].get(k)for k in ['content-type','content-length','cache-control','location','content-encoding','content-range'])
 v=nav['start'];assert p['cdpDocumentRequestId']==nav['id']==v['requestId'] and v['type']=='Document' and v['frameId']==n['id'] and v['loaderId']==n['loaderId'] and v['request']['url']==d['url'] and nav['startObservedNs']<=cd['startObservedNs'] and 'failed'not in nav and not nav.get('redirects')
 return {'pwRequestId':pw['id'],'cdpRequestId':cd['id'],'exactBytes':size,'sha256':expected_sha,'frameId':n['id'],'loaderId':n['loaderId'],'capturedBeforeActionNs':p['captureNs'],'nativeTiming':timing}

def route_original(published,path):
 if path==HOST:return HOST_BODY
 p=published/path.lstrip('/');assert p.is_file() and not p.is_symlink(),p
 return p.read_bytes()
def source_variants(root,published,ledger,result):
 poison=ledger['poisons'];assert len(poison)==8
 first={};second=None
 for q in poison:
  k=q['key'];path,n,original_hash,mutated_hash=SOURCES[k];raw=route_original(published,path);assert len(raw)==n and SHA(raw)==original_hash and load_body(root,q['original'])==raw
  i=q['index'];expected=xor(raw,i);actual=load_body(root,q['modified']);assert actual==expected and len(actual)==n and actual!=raw
  if q['role']=='first-XOR3':
   assert i==3 and k not in first and SHA(actual)==mutated_hash and q['actualIndependentRefetch'] is not None and load_body(root,q['actualIndependentRefetch'])==actual;first[k]=q
  else:
   assert q['role']=='second-XOR4-not-delivered' and i==4 and k=='session' and second is None and SHA(actual)==SECOND_SOLVER_SHA and q['actualIndependentRefetch'] is None;second=q
 assert set(first)==set(SOURCES) and second is not None
 rr=result['sourceNegatives'];assert len(rr)==7 and len({x['source'] for x in rr})==7
 for row in rr:
  k=row['source'];q=first[k];path,n,original_hash,modified=SOURCES[k];assert row['nativePageId']==q['page'] and row['expectedOriginalSHA']==original_hash and row['mutationSHA']==row['actualBodySHA']==row['actualRefetchSHA']==modified
 positive=result['singleVerifiedFetch'];assert positive['nativePageId']==second['page'] and positive['actualSolverRequests']==1 and positive['secondResponseWouldHaveSHA']==SECOND_SOLVER_SHA
 assert len({q['page'] for q in poison})==8
 return first,second

def current_doc_groups(ledger):
 docs=ledger['documents'];assert len(docs)>0
 def key(d):return (d['page'],d['frameId'],d['ordinal'])
 pwdocs={key(d):d for d in docs};assert len(pwdocs)==len(docs)
 fixed=lambda d:(d['page'],d['url'],d['frameName'],d['mainFrame'])
 assert len({fixed(d) for d in docs})==len(docs),'Duplicate fixed current-document group'
 origin=ledger['origin'];pw={q['id']:q for q in ledger['pw']};assert len(pw)==len(ledger['pw'])
 final={tuple(q['key']):q for q in ledger['finalDocuments']};assert len(final)==len(ledger['finalDocuments'])==len(docs) and set(final)==set(pwdocs)
 assert all(f['documents'] and not f.get('incomplete') for f in ledger['flushes'])
 flush_rows=[(tuple(q['key']),i+1,q['pwIds'],q['cdpIds']) for i,f in enumerate(ledger['flushes']) for q in f['documents']]
 assert len(flush_rows)==len(final) and len({k for k,_,_,_ in flush_rows})==len(final) and set(k for k,_,_,_ in flush_rows)==set(final)
 for k,i,ids,native_ids in flush_rows:assert final[k]['flush']==i and final[k]['pwIds']==ids and final[k]['cdpIds']==native_ids
 cd_docs={}
 for page,rows in ledger['cdp'].items():
  pid=int(page)
  for i,r in rows.items():
   s=r['start'];assert r['id']==i and r['page']==pid
   if s.get('type')!='Document' or not s['request']['url'].startswith(origin+'/'):continue
   url=s['request']['url'];fr=s['frameId'];loader=s['loaderId'];assert isinstance(loader,str) and bool(loader) and not r.get('redirects') and not r.get('duplicatePhases') and 'failed'not in r and 'response'in r and 'finished'in r
   resp=r['response'];assert resp['requestId']==i and resp['loaderId']==loader and resp['frameId']==fr and resp['type']=='Document' and resp['response']['url']==url and resp['response']['status']==200 and r['finished']['requestId']==i
   frames=[q['event']['frame'] for q in ledger['cdpFrames'] if q['page']==pid and q['event']['frame']['id']==fr and q['event']['frame']['loaderId']==loader and q['event']['frame']['url']==url]
   assert len(frames)==1,(pid,fr,loader,url,frames)
   f=frames[0];dk=(pid,url,f.get('name',''),not bool(f.get('parentId')));assert dk not in cd_docs,dk
   cd_docs[dk]={'page':pid,'url':url,'frameName':f.get('name',''),'mainFrame':not bool(f.get('parentId')),'frameId':fr,'loaderId':loader,'parentNativeFrameId':f.get('parentId'),'navigationRequestId':i}
 assert set(cd_docs)=={fixed(d)for d in docs},(set(cd_docs),{fixed(d)for d in docs})
 for dk,d in pwdocs.items():
  verify_commit(d);cd=cd_docs[fixed(d)]
  exact_observed=observed_cdp_commit(d,pwdocs,ledger['cdp'][str(d['page'])],ledger['cdpFrames'])
  assert native_frame_signature(exact_observed)==(cd['frameId'],cd['loaderId'],cd['url'],cd['frameName'],cd['parentNativeFrameId'])
  n=pw[d['navigationRequestId']];assert n['document']==list(dk) and n['type']=='document' and n['url']==d['url']
  ids=[q['id'] for q in pw.values() if q['document']==list(dk)];assert ids==final[dk]['pwIds']
  f=ledger['flushes'][final[dk]['flush']-1];rr=[q for q in f['documents'] if tuple(q['key'])==dk];assert len(rr)==1 and rr[0]['pwIds']==ids and f['page']==d['page'] and set(ids)<=set(f['bodyIds'])
  assert f['before']==f['after'] and f['bodyIds']==f['after']['pw']==f['after']['pwResponses']==f['after']['pwFinished'] and not f['after']['pwFailed']
  assert f['cdpBodyIds']==f['after']['cdpAll']==f['after']['cdpResponses']==f['after']['cdpFinished']==f['after']['cdpExtrasComplete'] and not f['after']['cdpFailed'] and set(f['after']['cdpNamed'])<=set(f['after']['cdpAll'])
  if f.get('scope',{}).get('mode')=='exact-retiring-document-native-only':
   assert len(f['documents'])==1 and f['scope']['document']==list(dk) and f['before']['pw']==ids and f['retiringFrame']['frameURL']==d['url']
   assert f['scope']['nativeFrameId']==cd_docs[fixed(d)]['frameId'] and f['scope']['nativeLoaderId']==cd_docs[fixed(d)]['loaderId'] and f['scope']['nativeDocumentURL']==d['url']
  # The source document was closed using its own exact native frame tree,
  # not merely an aggregate page-level receipt.
  cd=cd_docs[fixed(d)]
  def walk(t):
   yield t['frame']
   for z in t.get('childFrames',[]):yield from walk(z)
  hits=[q for q in walk(f['frameTree']['frameTree']) if q.get('id')==cd['frameId'] and q.get('loaderId')==cd['loaderId']]
  assert len(hits)==1 and native_frame_signature(hits[0])==native_frame_signature(exact_observed),(d,cd,f['frameTree'])
 # No native HTTP/Blob request may be orphaned, multiply attributed,
 # or appended outside its exact current-document body closure.
 actual_native={(int(page),i)for page,rows in ledger['cdp'].items()for i in rows}
 seen_native=[]
 for dk,d in pwdocs.items():
  cd=cd_docs[fixed(d)];ids=[i for i,q in ledger['cdp'][str(d['page'])].items()if q['start'].get('frameId')==cd['frameId'] and q['start'].get('loaderId')==cd['loaderId']]
  assert ids==final[dk]['cdpIds'] and len(ids)==len(set(ids));seen_native.extend((d['page'],i)for i in ids)
  f=ledger['flushes'][final[dk]['flush']-1];assert set(ids)<=set(f['cdpBodyIds'])
 assert len(seen_native)==len(set(seen_native))==len(actual_native) and set(seen_native)==actual_native
 for page,rows in ledger['cdp'].items():
  assert not ledger['pendingCDPExtraEvents'][page],('unbound native CDP phase',page,ledger['pendingCDPExtraEvents'][page])
  excluded=ledger['excludedCDPRequests'][page];assert not set(excluded)&set(rows)
  for i,q in excluded.items():
   assert q['id']==q['start']['requestId']==i and q['page']==int(page) and q['start']['request']['url'].startswith(('data:','about:blank')) and not q.get('redirects')
 assert set(ledger['pendingCDPExtraEvents'])==set(ledger['excludedCDPRequests'])==set(ledger['cdp'])
 for f in ledger['flushes']:
  pw_expected=[i for i,q in pw.items() if any(q['document']==r['key'] for r in f['documents'])]
  native_expected=[i for i in ledger['cdp'][str(f['page'])] if any(i in r['cdpIds']for r in f['documents'])]
  assert f['bodyIds']==pw_expected and f['cdpBodyIds']==native_expected
 return pwdocs,cd_docs,final,pw

def expected_named_roster(result,page,doc):
 all_paths={x[0] for x in SOURCES.values()};teaching=all_paths-{SOURCES['geometry'][0],SOURCES['history'][0]};geometry=all_paths-{SOURCES['history'][0]}
 stage_paths={'teaching':teaching,'geometry':geometry,'history':all_paths,'pending':all_paths,'established':all_paths}
 roles=[]
 for r in result['sourceNegatives']:
  if r['nativePageId']==page:roles.append(('negative-'+r['source'],stage_paths.get(r['source'],teaching)))
 for k in ['initialAccessorFault','initialCapturedReadFault']:
  if result[k]['nativePageId']==page:roles.append((k,set()))
 for r in result['silentStartup']:
  if r['nativePageId']==page:roles.append(('silent-'+r['phase']+'-'+r['mode'],stage_paths[r['phase']]))
 for r in result['controlledNativeStorage']+result['changedThemeControlledNativeStorage']:
  if r['nativePageId']==page:roles.append(('captured-'+r['phase']+'-'+r['kind'],stage_paths[r['phase']]))
 for r in result['lifecycleEvidence']:
  if r['nativePageId']==page and doc['frameName']=='station':roles.append(('lifecycle-'+r['kind'],stage_paths[r['kind'].removeprefix('before-')]))
 assert len(roles)<=1,(page,roles)
 return roles[0] if roles else ('complete-original-source',all_paths)

def verify_preactions(root,origin,ledger,result,pwdocs,cd_docs,pw):
 # Exact case roster independent of owner-supplied count. Before action each
 # named held source had both native typed body witnesses, one current doc,
 # zero app digest/delivery. Later results cannot retrospectively satisfy it.
 expected={}
 for phase in ['teaching','geometry','history']:
  for kind in ['B','clear']:
   rows=[r for r in result['controlledNativeStorage'] if r['phase']==phase and r['kind']==kind];assert len(rows)==1;row=rows[0]
   expected['captured-'+phase+'-'+kind]=(row,row['originalBodyBeforeRelease'],row['originalBodyAfterRelease']['life'])
  for mode in ['drift','deny']:
   rows=[r for r in result['silentStartup'] if r['phase']==phase and r['mode']==mode];assert len(rows)==1;row=rows[0]
   expected['silent-'+phase+'-'+mode]=(row,row['body'],row['released']['life'])
  kind='before-'+phase;rows=[r for r in result['lifecycleEvidence'] if r['kind']==kind];assert len(rows)==1;row=rows[0]
  expected['lifecycle-'+kind]=(row,row['originalBodyDeparture']['before'],row['receipts'])
 assert len(expected)==len(ledger['preactions'])==len(ledger['actionMarks'])==len(result['originalBodyGateReceipts'])==15
 key=lambda q:(tuple(q['document']),q['path']);proofs={key(q):q for q in ledger['preactions']};marks={q['kind']:q for q in ledger['actionMarks']}
 assert len(proofs)==len(marks)==15 and set(marks)==set(expected) and len({key(q)for q in marks.values()})==15 and {key(q)for q in marks.values()}==set(proofs)
 assert len({key(r['nativePreAction'])for r in result['originalBodyGateReceipts']})==15
 fixed=lambda d:(d['page'],d['url'],d['frameName'],d['mainFrame']);out=[]
 for name,(row,body,life) in expected.items():
  mark=marks[name];p=proofs[key(mark)];calc=held_preaction_proof(root,origin,p);dk=tuple(p['document']);d=pwdocs[dk];cd=cd_docs[fixed(d)]
  assert row['nativePageId']==mark['page']==p['page']==d['page'] and body['nativePreAction']==p and body['nativeActionMark']==mark and sum(q==body for q in result['originalBodyGateReceipts'])==1
  assert mark['pwRequestId']==p['pwRequestId']==calc['pwRequestId'] and mark['cdpRequestId']==p['cdpRequestId']==calc['cdpRequestId'] and mark['proofCapturedNs']==p['captureNs']==calc['capturedBeforeActionNs']
  assert type(row['nativeActionObservedNs']) is int and p['captureNs']<=mark['actionMarkedNs']<=mark['actionIssuedNs']<=mark['actionReturnedNs']<=row['nativeActionObservedNs']
  assert p['documentRecord']==d and p['pwRequest']==pw[p['pwRequestId']] and cd['frameId']==calc['frameId'] and cd['loaderId']==calc['loaderId'] and cd['navigationRequestId']==p['cdpDocumentRequestId']
  cdrows=ledger['cdp'][str(d['page'])]
  for stored,actual in [(p['cdpRequest'],cdrows[p['cdpRequestId']]),(p['cdpDocumentRequest'],cdrows[p['cdpDocumentRequestId']])]:
   assert all(actual.get(k)==v for k,v in stored.items()),('post-action native row differs from its exact pre-action receipt',name)
  held=body['bodyGate'];assert body['bodyGateAfterNativePreAction']==held and held['held']==1 and held['receipt']['appDigests']==[] and not held['receipt']['released'] and not held['receipt']['releaseRequested']
  q=held['receipt'];assert q['path']==p['path'] and q['sha256']==calc['sha256'] and q['bytes']==calc['exactBytes'] and q['requestedURL']==q['responseURL']==origin+p['path'] and q['contentType']==content_type(p['path']) and q['contentLength']==str(calc['exactBytes']) and q['status']==200 and q['responseType']=='basic' and q['responseRedirected'] is False and q['contentEncoding'] is None and q['location'] is None and q['cacheControl']=='no-store'
  assert body['nativeResponseSHA256']==calc['sha256'] and body['nativeResponseBytes']==calc['exactBytes'] and body['nativeResponseURL']==p['url'] and body['sameActualRequest'] and body['request']['pageId']==p['page'] and body['request']['frameId']==d['frameId']
  gated=[x for x in life if x['kind']=='exact-source-response-gated' and x['path']==p['path']];assert len(gated)==1;docid=gated[0]['documentId'];assert gated[0]['documentURL']==d['url']
  docs=[x for x in result['blobDocumentReceipts'] if x['pageId']==p['page'] and x['receipt']['documentId']==docid]
  actual_gate=[x for x in docs if x['receipt'].get('kind')=='exact-source-response-gated' and x['receipt'].get('sourcePath')==p['path']]
  release=[x for x in docs if x['receipt'].get('kind')=='source-gate-release-requested' and x['receipt'].get('sourcePath')==p['path']]
  assert len(actual_gate)==len(release)==1 and actual_gate[0]['monotonicNs']<=p['captureNs']<=mark['actionIssuedNs']<=release[0]['monotonicNs']
  if name.startswith('lifecycle-'):
   phd=[x for x in docs if x['receipt'].get('kind')=='pagehide-after-source' and x['receipt'].get('trusted') is True]
   assert len(phd)==1 and mark['actionIssuedNs']<=phd[0]['monotonicNs']<=release[0]['monotonicNs'] and phd[0]['receipt']['currentTargetWindow'] is True and (phd[0]['receipt']['targetWindow'] is True or phd[0]['receipt']['targetDocument'] is True)
  else:assert mark['actionReturnedNs']<=row['nativeActionObservedNs']<=release[0]['monotonicNs']
  out.append({'case':name,'page':p['page'],'document':p['document'],'path':p['path'],'typedProof':calc,'actionMark':mark,'nativeActionObservedNs':row['nativeActionObservedNs'],'nativeGateReceiptNs':actual_gate[0]['monotonicNs'],'nativeReleaseRequestedNs':release[0]['monotonicNs']})
 return out

def native_typed_current(q,i,pid,cd_docs,origin):
 s=q['start'];u=s['request']['url']
 assert q['id']==i and s['requestId']==i and q['page']==pid and 'response'in q and 'finished'in q and 'failed'not in q and 'servedFromCache'not in q and not q.get('redirects') and not q.get('duplicatePhases') and 'bodyError'not in q
 v=q['response'];t=v['response'];e=q['finished']
 assert native_extra_complete(q) and not s.get('redirectResponse') and not s.get('redirectHasExtraInfo',False) and v['requestId']==e['requestId']==i and v['loaderId']==s['loaderId'] and v['frameId']==s['frameId'] and v['type']==s['type'] and t['url']==u and not t.get('fromDiskCache',False) and not t.get('fromServiceWorker',False) and not t.get('fromPrefetchCache',False)
 matches=[d for d in cd_docs.values() if d['page']==pid and d['frameId']==s['frameId'] and d['loaderId']==s['loaderId'] and d['url']==s['documentURL']]
 assert len(matches)==1,(i,s,matches);d=matches[0]
 req={'url':u,'method':s['request']['method'],'postData':s['request'].get('postData'),'headers':selected_headers(s['request']['headers'],REQUEST_SELECTED),'redirectedFrom':None,'redirectedTo':None}
 res={'url':t['url'],'status':t['status'],'headers':selected_headers(t['headers'],RESPONSE_SELECTED),'fromServiceWorker':t.get('fromServiceWorker',False)}
 if 'requestExtra'in q:
  extra=q['requestExtra'];assert extra['requestId']==i and all(k not in selected_headers(extra['headers'],REQUEST_SELECTED) for k in CONDITIONAL)
 if 'responseExtra'in q:
  extra=q['responseExtra'];hh=selected_headers(extra['headers'],RESPONSE_SELECTED);assert extra['requestId']==i and extra['statusCode']==200 and all(hh.get(k)==res['headers'].get(k) for k in ['content-type','content-length','cache-control','location','content-encoding','content-range'])
 if u.startswith(('http://','https://')):request_path(origin,u)
 else:assert u.startswith('blob:'+origin+'/')
 timing=native_timing_proof(q,origin)
 return s,t,d,req,res,timing

def favicon_server_proof(result,published,origin,native_icons):
 # Actual server copyfile receipts: no invented PW event, no follow-up
 # browser fetch, no assumed response based solely on source hash.
 published_icon=route_original(published,FAVICON);assert len(published_icon)==FAVICON_SIZE and SHA(published_icon)==FAVICON_SHA
 rows=[q for q in result['serverRequests'] if q['url']==FAVICON];assert len(rows)==len(native_icons)
 server=collections.Counter();native=collections.Counter()
 for q in rows:
  x=q['faviconReceipt'];headers=lower_headers(dict(x['responseHeaders']));request_headers=lower_headers(dict(x['requestHeaders']))
  assert q['method']=='GET' and x['status']==200 and x['bodyBytesWritten']==x['bodyBytes']==FAVICON_SIZE and x['bodySHA256']==FAVICON_SHA and x['writeComplete'] is True and x['startedNs']<=x['completedNs']
  assert len(x['responseHeaders'])==len(headers) and len(x['requestHeaders'])==len(request_headers)
  rr={'method':'GET','url':origin+FAVICON,'postData':None,'headers':request_headers,'redirectedFrom':None,'redirectedTo':None};zz={'url':origin+FAVICON,'status':x['status'],'headers':headers,'fromServiceWorker':False}
  typed_headers(rr,zz,FAVICON_SIZE,content_type(FAVICON))
  fetch_metadata={k:request_headers.get(k) for k in FAVICON_FETCH_METADATA};assert fetch_metadata==FAVICON_FETCH_METADATA
  server[(request_headers.get('referer'),tuple(fetch_metadata.items()),headers['content-type'],headers['content-length'],headers['cache-control'],x['bodySHA256'])]+=1
 for x in native_icons:
  assert x['extraReferer']==x['referer']==x['documentURL'] and x['fetchMetadata']==FAVICON_FETCH_METADATA
  native[(x['referer'],tuple((k,x['fetchMetadata'][k]) for k in FAVICON_FETCH_METADATA),x['contentType'],x['contentLength'],x['cacheControl'],x['sha256'])]+=1
 assert server==native,(server-native,native-server)
 return len(rows)

def verify_full_union(pw_all,cdp_all,icon_candidates,published,result,origin,native_icons):
 # Multiset comparison only, no invented PW/CDP identity for identical
 # requests. The sole permitted native-only class is actually observed
 # browser auto favicon with exact native typed provenance and server bytes.
 assert not pw_all-cdp_all,(pw_all-cdp_all)
 excess=cdp_all-pw_all;optional=[]
 for key,count in excess.items():
  rows=icon_candidates.get(key,[])
  assert count==1 and len(rows)==1 and cdp_all[key]==1 and pw_all[key]==0,(key,count,rows)
  x=rows[0];assert x['resourceType']=='Other' and x['initiatorType']=='other' and type(x['hasUserGesture']) is bool and x['extraReferer']==x['referer']==x['documentURL'] and x['fetchMetadata']==FAVICON_FETCH_METADATA and x['url']==origin+FAVICON and x['mainFrame'] is True and x['referer']==x['documentURL'] and x['sha256']==FAVICON_SHA and x['bytes']==FAVICON_SIZE
  optional.append(x)
 assert len({(x['page'],x['documentURL'],x['nativeFrameId'],x['nativeLoaderId']) for x in optional})==len(optional)
 assert favicon_server_proof(result,published,origin,native_icons)==len(native_icons)
 return optional

def verify_original_font_gate(root,published,origin,ledger,result,pwdocs,cd_docs,pw):
 # One pre-headers real HTTP server hold is bound to one actual browser
 # font request in the one old pending-lock/clear test. The final native
 # body and timing must be the SAME request, not a later independent fetch.
 cases=[q for q in result['controlledNativeStorage'] if q['actualFontGate']];assert len(cases)==1
 row=cases[0];assert row['phase']=='pending' and row['kind']=='clear' and not row['changedTheme'];g=row['fontServerGate'];u=origin+FONT_GATE_PATH
 assert g['gateId']==FONT_GATE_ID and result['fontGateProspectiveReceipt']=={k:g[k]for k in result['fontGateProspectiveReceipt']} and g['peerHostURL']==origin+HOST
 peer=pwdocs[tuple(g['peerDocument'])];pcommit=verify_commit(peer);assert peer['page']==g['peerPageId'] and peer['url']==g['peerHostURL'] and pcommit['observerNs']==g['peerNativeCommitNs']<=g['armNs']<=g['stationNavigationIssuedNs']
 x=g['beforePeer'];y=g['beforeRelease'];z=g['completed'];assert x['label']=='font-pending-before-peer' and y['label']=='font-pending-before-release'
 assert x['pageId']==y['pageId']==z['pageId']==row['nativePageId']!=g['peerPageId'] and x['document']==y['document']==z['document'] and x['pwRequestId']==y['pwRequestId']==z['pwRequestId'] and x['cdpRequestId']==y['cdpRequestId']==z['cdpRequestId']
 d=pwdocs[tuple(x['document'])];assert d['url']==origin+ENTRY and d['mainFrame'] is True and d['page']==x['pageId'];nf=cd_docs[(d['page'],d['url'],d['frameName'],d['mainFrame'])];commit=verify_commit(d)['observerNs'];assert g['stationNavigationIssuedNs']<=pw[d['navigationRequestId']]['startNs']<commit
 req=pw[x['pwRequestId']];cd=ledger['cdp'][str(d['page'])][x['cdpRequestId']]
 assert req['url']==u and req['type']=='font' and req['document']==x['document'] and req['isNavigationRequest'] is False and cd['start']['request']['url']==u and cd['start']['type']=='Font' and cd['start']['frameId']==nf['frameId'] and cd['start']['loaderId']==nf['loaderId']
 assert sum(q['page']==d['page'] and q['url']==u for q in pw.values())==1 and sum(q['start']['request']['url']==u and q['start'].get('frameId')==nf['frameId'] and q['start'].get('loaderId')==nf['loaderId'] for q in ledger['cdp'][str(d['page'])].values())==1
 def faces(v,status):
  matched=[f for f in v['faces']if f['family']=='Schola' and f['weight']=='700'];assert v['status']==status and len(matched)==1 and matched[0]['status']==('loading'if status=='loading'else 'loaded')
 for p in (x,y,z):
  n=p['nativeFrame'];assert n in frame_tree_rows(p['frameTree']) and n['id']==nf['frameId'] and n['loaderId']==nf['loaderId'] and n['url']==d['url'] and p['captureNs']>=commit
 for p in (x,y):
  faces(p['fontObservation'],'loading');a=p['ownership'];early=p['pwRequest'];native=p['cdpRequest'];gs=p['server'];sr=gs['receipt']
  assert gs['active'] is True and gs['claimCount']==1 and gs['abortNs'] is None and gs['disarmNs'] is None and gs['armNs']==g['armNs'] and sr['gateId']==FONT_GATE_ID and sr['path']==FONT_GATE_PATH and sr['method']=='GET'
  assert sr['status'] is None and sr['responseHeaders']==[] and sr['headersSent'] is False and sr['writeComplete'] is False and sr['bodyBytesWritten']==0 and sr['error'] is None and sr['aborted'] is False and 'releasedNs'not in sr and sr['bodyBytes']==FONT_GATE_SIZE and sr['bodySHA256']==FONT_GATE_SHA and sr['fileReadCount']==1 and sr['originalStreamOpenAtHold'] is True
  assert g['armNs']<=g['stationNavigationIssuedNs']<=sr['claimNs']<=sr['heldNs']<=p['captureNs'] and commit<=req['startNs']<=a['observedNs']<=p['captureNs'] and cd['startObservedNs']<=p['captureNs']
  assert a['phase']==p['label'] and a['frame']==owned_frame(d) and a['page']==d['page'] and a['requestURL']==u and a['requestType']=='font' and a['isNavigationRequest'] is False and a['currentDocument']==a['committedDocument']==x['document'] and a['parentFrameId']==d['parentFrameId'] and a['sameActualResponse'] is None and a['responseURL'] is None
  assert all(a[k]is True for k in ['sameActualRequest','sameActualFrame','sameActualParent','sameDocumentFrame','sameDocumentParent','sameActualPage','attached'])
  assert early['response'] is early['finished'] is early['failed'] is None and all(early[k]==req[k]for k in ['id','page','frameAtStart','document','url','type','isNavigationRequest','startNs','ownershipAtStart'])
  assert not any(k in native for k in ['response','finished','failed','body','servedFromCache','redirects','duplicatePhases']) and all(cd.get(k)==v for k,v in native.items())
 assert x['server']==y['server']
 assert x['captureNs']<=g['peerIssuedNs']<=g['peerReturnedNs']<=row['nativeActionObservedNs']<=g['lateLeaseObservedNs']<=y['captureNs']<=g['releasedNs']<=z['captureNs']
 assert row['before']['pendingOffers']==1 and row['before']['held']==['bts.instrument.10-07.inert-coordinate-archive.v1'] and row['before']['state']['sourceVisible'] and row['before']['state']['writes']==0
 old=row['sameThemeReceipt'];assert old['before']==old['after']=='light' and old['timers']==[] and old['interval']['readDelta']==old['interval']['sequenceDelta']==0 and old['interval']['fontBefore']==old['interval']['fontAfter']=='loading' and any(q['attribute']=='data-theme' and q['oldValue']==q['latest']=='light' and q['targetRoot'] for q in old['attributes'])
 A=row['before']['state']['raw'];assert isinstance(A,str) and row['chronologyDiagnosis']['complete'] is True
 immediate=row['immediate'];assert len(immediate['aba'])==1;restore=immediate['aba'][0];observed=row['matchingAfter'];payload=restore['payloadBefore']
 assert restore['restored'] is True and restore['error'] is None and payload==restore['payloadAfter']==observed['payload'] and payload['trusted'] is payload['local'] is payload['currentTargetWindow'] is True and payload['key'] is payload['newRaw'] is None and restore['before']['raw'] is None and restore['after']['raw']==observed['actualRaw']==A and restore['before']['externalRestoreCount']==0 and restore['after']['externalRestoreCount']==1
 assert any(q['trusted'] and q['local'] and q['key']=='bts.instrument.10-07.inert-coordinate-archive.v1' and q['newRaw']==A for q in row['peerActualRestoreEvent'])
 late=g['lateLeaseBeforeRelease'];after=observed['state'];callbacks=[q for q in late['life']if q['kind']in ['late-lock-callback-enter','late-lock-callback-return']];assert not late['held'] and [q['kind']for q in callbacks]==['late-lock-callback-enter','late-lock-callback-return'] and all(late['state'][k]==after[k]for k in ['reads','writes','attempts','sequence']) and late['state']['writes']==late['state']['attempts']==0 and not late['state']['sourceVisible'] and late['state']['canvasHidden'] and late['state']['labelsHidden'] and late['state']['chartsHidden'] and late['state']['reportDisabled'] and late['state']['rawExportDisabled'] and late['state']['leaseDisabled'] and 'Fault'in late['state']['authorityText'] and late['state']['revisionText']=='—' and late['state']['raw']==A
 offers=[q for q in late['life']if q['kind']in ['native-lock-offered','late-lock-callback-enter','late-lock-callback-return']]
 assert [q['kind']for q in offers]==['native-lock-offered','late-lock-callback-enter','late-lock-callback-return'] and len({q['documentId']for q in offers})==1 and all(q['qaMP2851007'] is True and q['documentURL']==d['url'] and q['raw']==A and q['writes']==q['attempts']==0 for q in offers) and offers[0]['atMs']<=offers[1]['atMs']<=offers[2]['atMs'] and all(q['canvasHidden'] and q['labelsHidden'] and q['timelineHidden'] and q['summaryHidden'] for q in callbacks)
 faces(z['fontObservation'],'loaded');assert z['sameActualResponse'] is True and z['pwRequest']==req and all(cd.get(k)==v for k,v in z['cdpRequest'].items()) and z['bodySHA256']==FONT_GATE_SHA and z['bodyBytes']==FONT_GATE_SIZE
 expected=route_original(published,FONT_GATE_PATH);assert len(expected)==FONT_GATE_SIZE and SHA(expected)==FONT_GATE_SHA and load_body(root,req['body'])==load_body(root,cd['body'])==expected
 gs=z['server'];sr=gs['receipt'];assert gs['active'] is False and gs['claimCount']==1 and gs['abortNs'] is None and gs['armNs']==g['armNs'] and sr['releasedNs']==g['releasedNs'] and sr['status']==200 and sr['headersSent'] is True and sr['writeComplete'] is True and sr['bodyBytesWritten']==sr['bodyBytes']==FONT_GATE_SIZE and sr['bodySHA256']==FONT_GATE_SHA and sr['fileReadCount']==1 and sr['originalStreamOpenAtHold'] is sr['originalStreamOpenAtRelease'] is True and sr['error'] is None and sr['aborted'] is False and sr['originalRelativePath']==FONT_GATE_PATH.lstrip('/')
 assert sr['heldNs']<=x['captureNs']<=y['captureNs']<=sr['releasedNs']<=sr['headersSentNs']<=sr['writeStartedNs']<=sr['completedNs']<=gs['disarmNs']<=z['captureNs']<=g['refetchIssuedNs']<=g['refetchReturnedNs']
 assert sr['releasedNs']<=req['response']['atNs']<=req['finished']['atNs']<=z['captureNs'] and sr['releasedNs']<=cd['responseObservedNs']<=cd['finishedObservedNs']<=z['captureNs']
 servers=[q for q in result['serverRequests']if 'fontGateReceipt'in q];assert len(servers)==1 and servers[0]['url']==FONT_GATE_PATH and servers[0]['method']=='GET' and servers[0]['fontGateReceipt']==sr and not any('fontGateDuplicate'in q for q in result['serverRequests'])
 rh=lower_headers(dict(sr['requestHeaders']));h=lower_headers(dict(sr['responseHeaders']));assert len(rh)==len(sr['requestHeaders']) and len(h)==len(sr['responseHeaders'])
 typed_headers({'url':u,'method':'GET','postData':None,'headers':rh,'redirectedFrom':None,'redirectedTo':None},{'url':u,'status':sr['status'],'headers':h,'fromServiceWorker':False},FONT_GATE_SIZE,content_type(FONT_GATE_PATH))
 s,t,doc,native_req,native_res,timing=native_typed_current(cd,x['cdpRequestId'],d['page'],cd_docs,origin);assert timing['kind']=='actual-native-HTTP-ResourceTiming' and doc==nf
 for name in ['content-type','content-length','cache-control','content-encoding','location','content-range']:assert h.get(name)==req['response']['headers'].get(name)==native_res['headers'].get(name)
 actual_native_headers=selected_headers(cd['requestExtra']['headers'],REQUEST_SELECTED) if 'requestExtra'in cd else native_req['headers'];assert rh.get('referer')==req['request']['headers'].get('referer')==actual_native_headers.get('referer') and ('referer'not in native_req['headers'] or native_req['headers']['referer']==rh.get('referer'))
 ref=g['independentRefetch'];assert ref['url']==ref['refetchURL']==u and ref['status']==ref['refetchStatus']==200 and ref['actualCacheControl']==ref['refetchCacheControl']=='no-store' and ref['browserBytes']==FONT_GATE_SIZE and ref['browserSHA256']==ref['refetchSHA256']==ref['diskSHA256']==FONT_GATE_SHA and any(q==ref for q in result['resourceIdentity'])
 return {'gateId':FONT_GATE_ID,'pageId':d['page'],'document':x['document'],'pwRequestId':x['pwRequestId'],'cdpRequestId':x['cdpRequestId'],'actualOriginalBytes':FONT_GATE_SIZE,'actualOriginalSHA256':FONT_GATE_SHA,'serverArmNs':g['armNs'],'beforePeerNs':x['captureNs'],'peerIssuedNs':g['peerIssuedNs'],'peerObservedNs':row['nativeActionObservedNs'],'beforeReleaseNs':y['captureNs'],'releasedNs':g['releasedNs'],'headersSentNs':sr['headersSentNs'],'bodyCompletedNs':sr['completedNs'],'disarmNs':gs['disarmNs'],'nativeTiming':timing,'sameNativeBodyAndSeparateRefetch':True,'noRouteInterception':True}

def validate(root,published,ledger,result):
 assert not ledger['observerErrors'];first,second=source_variants(root,published,ledger,result)
 origin=ledger['origin'];pwdocs,cd_docs,final,pw=current_doc_groups(ledger);pw_ownership=verify_pw_commit_map(pwdocs,pw,ledger);verified_preactions=verify_preactions(root,origin,ledger,result,pwdocs,cd_docs,pw);fixed=lambda d:(d['page'],d['url'],d['frameName'],d['mainFrame'])
 # Match actual native Blob creator and observer-only original Blob bytes,
 # never a guessed download or synthetic page response.
 creators={};hashes={};revokes={}
 for q in result['blobDocumentReceipts']:
  p=q['receipt'];u=p.get('url')
  if p['event'] not in ['blob-create','blob-hash','blob-revoke']:continue
  target={'blob-create':creators,'blob-hash':hashes,'blob-revoke':revokes}[p['event']]
  assert u.startswith('blob:'+origin+'/') and u not in target;target[u]=q
 def blob_expected(u,page):
  a=creators[u];b=hashes[u];x=a['receipt'];y=b['receipt'];assert a['pageId']==b['pageId']==page and x['documentId']==y['documentId'] and x['blobId']==y['blobId'] and x['originalBlobIdentity'] and y['originalBlobIdentity'] and x['bytes']==y['bodyBytes'] and x['blobType']==y['blobType'] and x['receiverIsURL'] and x['argumentCount']==1
  return x,y
 def original_for(page,path):
  raw=route_original(published,path)
  for k,q in first.items():
   if q['page']==page and SOURCES[k][0]==path:return load_body(root,q['modified'])
  return raw
 def tuple_row(doc,url,kind,method,body,headers):
  return (doc['page'],doc['url'],doc['frameName'],doc['mainFrame'],url,kind,method,len(body),SHA(body),headers.get('content-type'),headers.get('content-length'),headers.get('cache-control'),headers.get('content-encoding'),headers.get('location'))
 native_timing_receipts=[];pw_all=collections.Counter();cdp_all=collections.Counter();icon_candidates=collections.defaultdict(list);native_icons=[];pw_named=collections.Counter();cdp_named=collections.Counter();pw_docs_paths=collections.defaultdict(list);native_by_doc=collections.defaultdict(list);pw_blob=set();cdp_blob=set();transforms=[]
 for i,q in pw.items():
  assert q['id']==i and q['document'] is not None and tuple(q['document']) in pwdocs and q['failed'] is None and q['finished']['id']==q['response']['id']==q['request']['id']==i and q['startNs']<=q['response']['atNs']<=q['finished']['atNs']
  d=pwdocs[tuple(q['document'])];assert q['page']==d['page'] and q['frameAtStart']['frameId']==d['frameId'] and q['finished']['url']==q['request']['url']==q['response']['url']==q['url'] and 'bodyError'not in q
  assert verify_pw_header_evidence(q);r=q['request'];t=q['response'];b=load_body(root,q['body']);u=q['url']
  for x in ['content-type','content-length','cache-control','content-encoding','location','content-range']:assert t['headersAtResponse'].get(x)==t['headers'].get(x)
  if u.startswith('blob:'):
   a,h=blob_expected(u,d['page']);assert a['documentURL']==d['url'] and a['frameName']==d['frameName'] and a['topWindow'] is d['mainFrame'] and h['sha256']==SHA(b) and h['bodyBytes']==len(b);typed_headers(r,t,len(b),a['blobType'],True);assert u not in pw_blob;pw_blob.add(u);pw_all[tuple_row(d,u,q['type'],r['method'],b,t['headers'])]+=1
   if q['type']=='script':
    assert a['blobType']=='text/javascript' and SHA(b)==SOURCES['session'][2] and len(b)==SOURCES['session'][1] and u in revokes and revokes[u]['receipt']['blobId']==a['blobId'] and revokes[u]['receipt']['documentId']==a['documentId']
    pw_named[tuple_row(d,u,q['type'],r['method'],b,t['headers'])]+=1
  else:
   path,_=request_path(origin,u);original=original_for(d['page'],path);expected=content_type(path);typed_headers(r,t,len(original),expected)
   transform=expected_route_bytes(origin,u,original,b)
   if transform!='exact':transforms.append({'observer':'PW','id':i,'url':u,'bodySHA256':SHA(b),'rawSHA256':SHA(original),'representation':transform})
   pw_all[tuple_row(d,u,q['type'],r['method'],original,t['headers'])]+=1
   if path in {x[0]for x in SOURCES.values()}:
    assert q['type']=='fetch' and q['frameAtStart']['frameURL']==d['url'] and d['url']==origin+ENTRY
    pw_named[tuple_row(d,u,q['type'],r['method'],b,t['headers'])]+=1;pw_docs_paths[fixed(d)].append(path)
 # Every retained HTTP(S)/Blob CDP request, including ordinary
 # document/script/module/style/font/image/Other, has exact raw native
 # lifecycle, current owner, type, headers and retained bytes. No skip.
 for page,rows in ledger['cdp'].items():
  pid=int(page)
  for i,q in rows.items():
   s,t,d,req,res,timing=native_typed_current(q,i,pid,cd_docs,origin);u=s['request']['url'];typ=s['type'].lower();named=u in {origin+x[0]for x in SOURCES.values()};is_blob=u.startswith('blob:');b=load_body(root,q['body'])
   if is_blob:
    a,h=blob_expected(u,pid);assert a['documentURL']==d['url'] and a['frameName']==d['frameName'] and a['topWindow'] is d['mainFrame'] and SHA(b)==h['sha256'] and len(b)==h['bodyBytes'];typed_headers(req,res,len(b),a['blobType'],True)
    assert t['mimeType']==a['blobType'].split(';')[0];canonical=b
    if s['type']=='Script':
     assert d['url']==origin+ENTRY and a['blobType']=='text/javascript' and SHA(b)==SOURCES['session'][2] and len(b)==SOURCES['session'][1] and u not in cdp_blob and u in revokes and revokes[u]['receipt']['blobId']==a['blobId'] and revokes[u]['receipt']['documentId']==a['documentId'];cdp_blob.add(u)
     cdp_named[tuple_row(d,u,typ,req['method'],b,res['headers'])]+=1
   else:
    path,_=request_path(origin,u);original=original_for(pid,path);mime=content_type(path)
    typed_headers(req,res,len(original),mime);assert t['mimeType']==mime.split(';')[0]
    transform=expected_route_bytes(origin,u,original,b);canonical=original
    if transform!='exact':transforms.append({'observer':'CDP','page':pid,'id':i,'url':u,'bodySHA256':SHA(b),'rawSHA256':SHA(original),'representation':transform})
    if named:
     assert d['url']==origin+ENTRY and s['type']=='Fetch' and b==original;native_source_stack(s,origin,path);native_by_doc[fixed(d)].append(path)
     cdp_named[tuple_row(d,u,typ,req['method'],b,res['headers'])]+=1
    if path==FAVICON:
     assert u==origin+FAVICON and len(b)==FAVICON_SIZE and SHA(b)==FAVICON_SHA and b==original
     # The raw native gesture flag is observed Boolean metadata, not a
     # criterion for the browser's image transfer cause. No fabricated PW
     # event and no broader HTTP exception. Require actual ExtraInfo image
     # fetch provenance and same committed document in both native records.
     assert q['response']['hasExtraInfo'] is True and q['requestExtra']['requestId']==i
     raw_start=s['request']['headers'];raw_extra=q['requestExtra']['headers']
     start_referer=unique_native_header(raw_start,'referer');extra_referer=unique_native_header(raw_extra,'referer')
     fetch_metadata={k:unique_native_header(raw_extra,k) for k in FAVICON_FETCH_METADATA}
     assert fetch_metadata==FAVICON_FETCH_METADATA and extra_referer==start_referer==req['headers'].get('referer')==d['url']
     row={'page':pid,'nativeRequestId':i,'nativeFrameId':d['frameId'],'nativeLoaderId':d['loaderId'],'documentURL':d['url'],'mainFrame':d['mainFrame'],'resourceType':s['type'],'initiatorType':s.get('initiator',{}).get('type'),'hasUserGesture':s['hasUserGesture'],'url':u,'referer':req['headers'].get('referer'),'extraReferer':extra_referer,'fetchMetadata':fetch_metadata,'status':res['status'],'contentType':res['headers']['content-type'],'contentLength':res['headers']['content-length'],'cacheControl':res['headers']['cache-control'],'sha256':SHA(b),'bytes':len(b)}
     native_icons.append(row);icon_candidates[tuple_row(d,u,typ,req['method'],canonical,res['headers'])].append(row)
   native_timing_receipts.append({'page':pid,'nativeRequestId':i,'url':u,'documentURL':d['url'],'nativeFrameId':d['frameId'],'nativeLoaderId':d['loaderId'],'timing':timing})
   cdp_all[tuple_row(d,u,typ,req['method'],canonical,res['headers'])]+=1
 optional_icons=verify_full_union(pw_all,cdp_all,icon_candidates,published,result,origin,native_icons)
 assert sum(pw_all.values())==len(pw) and sum(cdp_all.values())==len(native_timing_receipts)==sum(len(rows)for rows in ledger['cdp'].values()) and sum(cdp_all.values())==sum(pw_all.values())+len(optional_icons)
 assert pw_named==cdp_named,(pw_named-cdp_named,cdp_named-pw_named)
 groups=[];station_docs=[d for d in pwdocs.values() if d['url']==origin+ENTRY];assert station_docs and len({fixed(d) for d in station_docs})==len(station_docs)
 for d in station_docs:
  k=fixed(d);role,expected=expected_named_roster(result,d['page'],d);pwactual=pw_docs_paths[k];cdactual=native_by_doc[k];assert collections.Counter(pwactual)==collections.Counter(cdactual)==collections.Counter(expected),(role,k,pwactual,cdactual,expected)
  scripts=[u for u in cdp_blob if creators[u]['pageId']==d['page'] and creators[u]['receipt']['documentURL']==d['url'] and creators[u]['receipt']['frameName']==d['frameName'] and creators[u]['receipt']['topWindow'] is d['mainFrame']]
  want_blob=not(role.startswith('negative-') and role not in ['negative-geometry','negative-history'] or role.startswith('initial') or role.startswith('silent-teaching') or role.startswith('captured-teaching') or role=='lifecycle-before-teaching')
  assert len(scripts)==int(want_blob),(role,k,scripts)
  cd=cd_docs[k];finalrow=final[(d['page'],d['frameId'],d['ordinal'])];native_ids=[i for i,r in ledger['cdp'][str(d['page'])].items() if r['start'].get('frameId')==cd['frameId'] and r['start'].get('loaderId')==cd['loaderId'] and (r['start']['request']['url'] in {origin+x[0]for x in SOURCES.values()} or r['start']['request']['url'] in scripts)]
  assert set(native_ids)<=set(ledger['flushes'][finalrow['flush']-1]['cdpBodyIds'])
  groups.append({'page':d['page'],'frame':d['frameId'],'ordinal':d['ordinal'],'url':d['url'],'frameName':d['frameName'],'role':role,'namedPaths':sorted(expected),'cdpLoaderId':cd['loaderId'],'cdpFrameId':cd['frameId'],'cdpRequestIds':native_ids,'pwRequestIds':finalrow['pwIds'],'verifiedBlobURLs':scripts,'flush':finalrow['flush']})
 # Explicit no second response to original verified executable; exact possible
 # bytes retained and independently recomputed, not expected SHA alone.
 assert collections.Counter(pw_docs_paths[k].count(SOURCES['session'][0]) for k in pw_docs_paths if k[0]==second['page'])==collections.Counter([1])
 # Actual native browser downloads and their saved artifact bytes bind to the
 # same original Blob object/hash. No invented HTTP request for downloads.
 got_downloads=ledger['downloads'];assert len(got_downloads)==len(result['downloads']);assert len({x['url']for x in got_downloads})==len(got_downloads)
 assert collections.Counter((q['url'],q['suggestedFilename']) for q in got_downloads)==collections.Counter((q['url'],q['suggestedName']) for q in result['downloads'])
 for q in got_downloads:
  u=q['url'];a,h=blob_expected(u,q['page']);b=load_body(root,q['body']);assert pathlib.PurePosixPath(q['artifact']).name==q['artifact'] and (root/q['artifact']).read_bytes()==b and len(b)==h['bodyBytes'] and SHA(b)==h['sha256']
 # Actual material ledger contains no unknown network receipts.
 assert len(ledger['pw'])==len(pw) and len(final)==len(pwdocs) and all(q['before']==q['after'] for q in ledger['flushes'])
 original_starts=collections.Counter((q['url'],q['method'],q['resourceType'])for q in result['requestStarts'])
 original_finishes=collections.Counter((q['url'],q['method'],q['resourceType'])for q in result['requestFinished'])
 actual_http=collections.Counter((q['url'],q['request']['method'],q['type'])for q in pw.values()if q['url'].startswith(('http://','https://')))
 original_responses=collections.Counter((q['url'],q['method'],q['resourceType'],q['status'],q['cacheControl']) for q in result['requests'] if q['url'].startswith(('http://','https://')))
 actual_responses=collections.Counter((q['url'],q['request']['method'],q['type'],q['response']['status'],q['response']['headers'].get('cache-control')) for q in pw.values() if q['url'].startswith(('http://','https://')))
 assert original_starts==original_finishes==actual_http and original_responses==actual_responses and not result['requestFailures'] and not result['httpFailures'] and not result['externalRequests']
 assert collections.Counter((q['url'],q['type']) for q in pw.values() if q['url'].startswith('blob:'))==collections.Counter((q['url'],q['resourceType']) for q in result['blobNativeRequests'])
 font_gate=verify_original_font_gate(root,published,origin,ledger,result,pwdocs,cd_docs,pw)
 return {'status':'green','scope':'Independent full native typed PW/CDP every actual HTTP/Blob request and exact named original source/Blob script subset, actual optional browser-only pinned icon separately; no inferred request identity or physical hardware claim','pwRequests':len(pw),'currentDocuments':len(pwdocs),'namedSourceDocuments':len(groups),'namedTupleCount':sum(pw_named.values()),'namedGroups':groups,'nativeBlobScriptCount':len(cdp_blob),'downloads':len(got_downloads),'knownExactOrbitRepresentations':transforms,'sevenExactPoisonNegatives':sorted(first),'secondPoisonNeverDelivered':True,'fullNativeRequestClosure':True,'fullNativeTypedUnion':True,'strictNativeTimingSemanticProof':True,'verifiedOriginalFontServerGate':font_gate,'nativeTimingReceipts':native_timing_receipts,'fullPWCurrentFramePhaseOwnership':True,'verifiedPWFrameOwnership':pw_ownership,'cdpRequests':sum(cdp_all.values()),'fullTypedPWCount':sum(pw_all.values()),'fullTypedCDPCount':sum(cdp_all.values()),'fullTypedPWMultiset':[{'tuple':list(k),'count':n}for k,n in sorted(pw_all.items(),key=lambda v:repr(v[0]))],'fullTypedCDPMultiset':[{'tuple':list(k),'count':n}for k,n in sorted(cdp_all.items(),key=lambda v:repr(v[0]))],'allCurrentDocumentClosures':[{'document':list(k),'pwIds':v['pwIds'],'cdpIds':v['cdpIds'],'flush':v['flush']}for k,v in final.items()],'excludedNonNetworkStarts':sum(len(q)for q in ledger['excludedCDPRequests'].values()),'nativeOnlyActualPinnedFavicon':optional_icons,'allNativeFaviconCount':len(native_icons),'verifiedPreActionHeldSourceReceipts':verified_preactions,'exactFinalDocumentBijection':True}

def main():
 ap=argparse.ArgumentParser();ap.add_argument('--browser',type=pathlib.Path,required=True);ap.add_argument('--published',type=pathlib.Path,required=True);ap.add_argument('--out',type=pathlib.Path,required=True);args=ap.parse_args()
 ledger=json.loads((args.browser/'native-network-ledger.json').read_bytes());r=json.loads((args.browser/'result.json').read_bytes())
 try:proof=validate(args.browser,args.published,ledger,r);write_json(args.out,proof);print('Independent native typed transport and current-document exact named-body union passed:',proof['pwRequests'],proof['namedTupleCount'])
 except Exception as e:
  write_json(args.out,{'status':'red','error':repr(e)});raise
if __name__=='__main__':main()
