#!/usr/bin/env python3
"""Independent evidence replay: exact files, native HTTP/Blob/body, canonical custody, visuals and ideal science."""
import argparse,base64,collections,csv,hashlib,io,json,math,os,pathlib,re,struct,urllib.parse,tempfile
from PIL import Image
CASES=['normal','early','authority','shared','consent','gl','visual','pointer','narrow','integrity','lifecycle']
BRANCH='refs/heads/equipment/qa-10-15-am2100-quota-growth-39ceb53';ROUTE='/simulations/equipment/10-15/simulator/'
MODEL='/equipment/10-15/am2100.glb';MODEL_SHA='6ed0d9fc785c101dd30cec226d9b09825c07d36e02fd8c30eddfa810e7c6c061'
POISON_SHA='4720eff42f17f22981f9302c0c9596c7b5ffecc009e7749425e9151955925ca6'
TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb'
SOLVER='/equipment/10-15/token-board.mjs';SOLVER_SHA='43e1593ae116b1248ef16ab1998b8e0c2f64432522bb1fdcafa9834f778301f7'
SOURCES={'/equipment/10-15/am2100.glb': (821876, '6ed0d9fc785c101dd30cec226d9b09825c07d36e02fd8c30eddfa810e7c6c061', 'model/gltf-binary'), '/simulations/crystal-palace/working-models/10-15.glb.gz': (228186, '5bf374314014152a65ccb23f17defe69235dfa3b1a50a4f22ab0e7c15292b91a', 'application/gzip'), '/equipment/10-15/token-board.mjs': (1756, '43e1593ae116b1248ef16ab1998b8e0c2f64432522bb1fdcafa9834f778301f7', 'text/javascript; charset=utf-8'), '/equipment/10-15/example-board.json': (580, 'ea162a57e547046d013df7564bc01b7e1cf3f5e99f832ae9ab0f2ac37886aa93', 'application/json; charset=utf-8'), '/equipment/10-15/vr.json': (1644, '8b06d15873fb114a515406408ce6732f2921773102e07df095c92eb4801327a9', 'application/json; charset=utf-8')}
SOURCE_IMAGES={}
SOURCE_IMAGE_COUNTS={}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
KEY='bts.equipment.10-15.passive-custody.v1';UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
REQUIRED={'normal': ['actual-original-round-dry-report', 'exact-original-round-reload', 'occupied-dry-slot-refusal', 'two-independent-fictional-shapes', 'original-board-return-and-logged-reset', 'wrong-fictional-shape-refusal'], 'early': ['early-native-preflight-exact-body-remove', 'early-native-preflight-exact-body-clear-A', 'early-native-preflight-exact-body-B-A', 'early-benign-blank-native-peer-readonly', 'initial-exact-read-denial-before-source', 'initial-exact-accessor-denial-before-source'], 'authority': ['captured-B-A', 'captured-clear-A', 'healthy-deferred-theme-native-task', 'retired-native-theme-no-rearm', 'foreign-session-synthetic-inert'], 'shared': ['actual-original-shared-stale-before-getter'], 'consent': ['untrusted-buffer-inert', 'invalid-before-consent-0', 'invalid-before-consent-1', 'actual-trusted-file-affirm', 'actual-stale-open-consent-withdraw', 'actual-deferred-file-stale', 'exact-UTF16-forensic-repair', 'actual-cap127-128-seal-reserve', 'actual-origin-quota-shrink-commit', 'actual-origin-quota-no-commit'], 'gl': ['synthetic-loss-inert-native-healthy', 'true-pre-event-and-native-loss-no-write', 'true-native-restored-withdrawn'], 'visual': ['matched-original-source-light-direct-whole', 'matched-original-source-light-direct-front', 'matched-original-source-light-direct-rear', 'matched-original-source-light-direct-side', 'matched-original-source-light-direct-front-left', 'matched-original-source-light-direct-front-right', 'matched-original-source-light-direct-board', 'matched-original-source-light-history-whole', 'matched-original-source-light-history-front', 'matched-original-source-light-history-rear', 'matched-original-source-light-history-side', 'matched-original-source-light-history-front-left', 'matched-original-source-light-history-front-right', 'matched-original-source-dark-direct-whole', 'matched-original-source-dark-direct-front', 'matched-original-source-dark-direct-rear', 'matched-original-source-dark-direct-side', 'matched-original-source-dark-direct-front-left', 'matched-original-source-dark-direct-front-right', 'matched-original-source-dark-direct-board', 'matched-original-source-dark-history-whole', 'matched-original-source-dark-history-front', 'matched-original-source-dark-history-rear', 'matched-original-source-dark-history-side', 'matched-original-source-dark-history-front-left', 'matched-original-source-dark-history-front-right', 'original-two-seated-dry-markers-dark', 'original-two-seated-dry-markers-light'], 'pointer': ['native-single-touch-original-source', 'native-compatible-second-touch-no-projection', 'native-pinch-retired-no-write', 'native-exact-projection-ABA-retired', 'native-right-source-refusal', 'native-middle-source-refusal', 'native-mouse-pair-and-synthetic-owner-inert', 'native-got-release-lost-before-up', 'genuine-wheel-Control-and-untrusted-refusal', 'native-touch-canvas-leave-document-terminal', 'native-original-static-direct-refusal', 'native-original-static-history-refusal'], 'narrow': ['ordinary-320-light', 'ordinary-320-dark', 'ordinary-390-light', 'ordinary-390-dark', 'ordinary-768-light', 'ordinary-768-dark'], 'integrity': ['one-exact-direct-source-and-solver-Blob', 'same-length-poison-fail-closed'], 'lifecycle': ['native-pagehide-and-exact-reentry', 'native-pending-offer-pagehide-no-observed-delivery']}
def digest_file(root,row,key='path'):
 p=root/row[key];assert p.is_file()and not p.is_symlink()and SHA(p.read_bytes())==row['sha256'];return p

def verify_inventory(p,case,ext):
 m=read(p/'inventory.json');assert m['case']==case and m['external']==ext
 got={str(x.relative_to(p)):{'bytes':x.stat().st_size,'sha256':SHA(x.read_bytes())}for x in p.rglob('*')if x.is_file()and x!=p/'inventory.json'};assert got==m['files']and all(not x.is_symlink()for x in p.rglob('*'))
 assert read(p/'runner.json')['GITHUB_SHA']==ext['GITHUB_SHA'];assert read(p/'runner.json')['QA_CASE']==case
 return len(got)

def assert_neutral(a):
 d=a['dom'];assert d['authority']==d['graphics']=='false'and d['phase']=='unknown'and d['asset']is None and d['view']is None and not d['dialog']
 for k in ['canvas']:assert d[k]['hidden']and d[k]['display']=='none'and d[k]['aria']=='true'and d[k]['ready']is None
 assert all(x['disabled']for x in d['controls'])and all(v=='—'for v in d['values'].values())and not any(x['isCanvas']for x in d['owner'])

def markers(x,path=()):
 if isinstance(x,dict):
  if 'encoding'in x and x['encoding']=='UTF16LE-code-units':assert x==MARKER and path and path[-1]in ['rawMalformed','marker','newValue','oldValue','raw'];return 1
  if 'rawMalformed'in x:assert x.get('raw')is None and x['rawMalformed']==MARKER
  return sum(markers(v,path+(k,))for k,v in x.items())
 if isinstance(x,list):return sum(markers(v,path+(i,))for i,v in enumerate(x))
 if isinstance(x,str):assert not any(0xd800<=ord(v)<=0xdfff for v in x),path
 return 0

# Independent route/type derivation; no import of capture helper or MIME inference.
NO_REQUEST=('if-none-match','if-modified-since','if-match','if-unmodified-since','if-range','range')
TEXT_RULES={'.html':('text/html; charset=utf-8',('document',)),'.js':('text/javascript; charset=utf-8',('script',)),'.mjs':('text/javascript; charset=utf-8',('script',)),'.css':('text/css; charset=utf-8',('stylesheet',)),'.json':('application/json; charset=utf-8',('fetch','xhr')),'.md':('text/markdown; charset=utf-8',('fetch','xhr')),'.webmanifest':('application/manifest+json; charset=utf-8',('manifest',)),'.csv':('text/csv; charset=utf-8',('fetch','xhr'))}
BINARY_RULES={'.glb.gz':('application/gzip',('fetch','xhr')),'.glb':('model/gltf-binary',('fetch',)),'.webp':('image/webp',('image',)),'.png':('image/png',('image',)),'.jpg':('image/jpeg',('image',)),'.jpeg':('image/jpeg',('image',)),'.svg':('image/svg+xml',('image',)),'.ico':('image/x-icon',('image','other')),'.otf':('font/otf',('font',)),'.ttf':('font/ttf',('font',)),'.woff':('font/woff',('font',)),'.woff2':('font/woff2',('font',)),'.wasm':('application/wasm',('fetch','xhr')),'.pdf':('application/pdf',('fetch','xhr'))}
def route_type(url,utf8):
 path=urllib.parse.unquote(urllib.parse.urlparse(url).path);lower=path.lower();suffix=pathlib.Path(lower).suffix
 if lower.endswith('/'):suffix='.html'
 if path in SOURCES:
  mime=SOURCES[path][2];assert ('; charset=' not in mime and utf8 is None)or ('; charset='in mime and utf8 and utf8['contentType']==mime)
  return mime,('fetch',)
 if suffix in TEXT_RULES:
  mime,types=TEXT_RULES[suffix];assert utf8 and utf8['contentType']==mime
  return (mime,('fetch',))if path==SOLVER else(mime,types)
 if path==MODEL:assert utf8 is None;return 'model/gltf-binary',('fetch',)
 assert utf8 is None
 for ending,rule in BINARY_RULES.items():
  if lower.endswith(ending):return rule
 raise AssertionError(('unregistered exact response route',path))
SELECTED_HEADERS={'host','user-agent','accept','referer','origin','sec-fetch-site','sec-fetch-mode','sec-fetch-dest','accept-language','cache-control','pragma','content-type','content-length','content-encoding','content-range','location'}|set(NO_REQUEST)
def normalized(v):
 out={}
 for k,x in v.items():
  assert type(k)is str and type(x)is str;n=k.lower()
  if n in SELECTED_HEADERS:assert n not in out and '\r'not in x and '\n'not in x
  out[n]=x if n not in out else out[n]+'\n'+x
 return out
def header_array(rows,flat):
 assert type(rows)is list;seen={}
 for x in rows:
  assert type(x)is dict and set(x)=={'name','value'}and type(x['name'])is str and type(x['value'])is str
  k=x['name'].lower();v=x['value']
  if k in SELECTED_HEADERS:assert k not in seen and '\n'not in v and '\r'not in v;seen[k]=v
 assert seen=={k:v for k,v in flat.items()if k in SELECTED_HEADERS}
def typed_values(req,res,mime,size,blob=False):
 assert all(k not in req for k in NO_REQUEST) and all(k not in res for k in ('content-encoding','content-range','location'))and res.get('content-type','').lower()==mime.lower()
 if blob:assert res.get('content-length') in (None,str(size))
 else:assert res.get('content-length')==str(size) and res.get('cache-control','').strip().lower()=='no-store'
 return {'mime':res['content-type'].lower(),'length':res.get('content-length'),'encoding':res.get('content-encoding'),'range':res.get('content-range'),'location':res.get('location'),'cacheControl':res.get('cache-control'),'conditional':{k:req.get(k)for k in NO_REQUEST}}
def headers(req,res,blob_type=None):
 header_array(req['headerArray'],req['headers']);header_array(res['headerArray'],res['headers'])
 assert req['method']=='GET'and req['url']==res['url']and req['type']==res['type']and res['status']==200 and req['redirectedFrom']is None and req['redirectedTo']is None and res['nativeFinished']['id']==req['id']and res['bodyBytes']>0 and 'bodyError'not in res
 if req['url'].startswith('http'):
  mime,types=route_type(req['url'],res.get('utf8'));assert req['type']in types and res['typed']==typed_values(req['headers'],res['headers'],mime,res['bodyBytes'])
  if res.get('utf8'):assert res['bodySHA256']==res['utf8']['sha256']and res['bodyBytes']==res['utf8']['bytes']
 else:
  assert req['url'].startswith('blob:http://127.0.0.1:')and blob_type is not None and res['typed']==typed_values(req['headers'],res['headers'],blob_type,res['bodyBytes'],True)
def stack_positions(s):return [(u,int(l)-1,int(c)-1)for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',s)]
def cdp_positions(s):
 out=set()
 while s:
  out.update((v['url'],v['lineNumber'],v['columnNumber'])for v in s.get('callFrames',[])if v.get('url'));s=s.get('parent')
 return out
def equivalence_key(url,method,typ,status,size,digest,file,typed):return (url,method,typ.lower(),status,size,digest,file,typed['mime'],typed['length'],typed['encoding'],typed['range'],typed['location'],typed['cacheControl'],tuple((k,typed['conditional'][k])for k in NO_REQUEST))
def equivalent_classes(matched,pw):
 n=[equivalence_key(x['url'],x['native']['start']['request']['method'],x['native']['start']['type'],x['native']['response']['response']['status'],x['bytes'],x['sha256'],x['bodyFile'],x['typed'])for x in matched];p=[equivalence_key(x['response']['url'],x['request']['method'],x['request']['type'],x['response']['status'],x['response']['bodyBytes'],x['response']['bodySHA256'],x['response']['bodyFile'],x['response']['typed'])for x in pw];assert collections.Counter(n)==collections.Counter(p)
 return json.loads(json.dumps([{'typedTuple':v,'cdpIDs':[x['native']['id']for x,k in zip(matched,n)if k==v],'playwrightIDs':[x['request']['id']for x,k in zip(pw,p)if k==v]}for v in sorted(set(n))]))
def match_native(source,named,base,locator):
 q=[v for v in stack_positions(source['stack'])if v[0]!=base+ROUTE];assert q;options=[]
 for native in named:
  a=native['start']
  if a['request']['url']!=source['url']or a['type']!='Fetch':continue
  same=set(q)&cdp_positions(a['initiator'].get('stack',{}))
  if q[0]in same and (source['kind']!='direct-string-candidate' or any(v[0]==base+locator for v in same)):options.append((native,sorted(same)))
 assert len(options)==1,(source['path'],len(options));return options[0][0],json.loads(json.dumps(options[0][1]))
FAVICONS={'/favicon.ico':(2630,'6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','image/x-icon'),'/favicon-32.png':(821,'c9c57e4132d54359b0b75fb550778c7d5218f1169bddf8ef9cb930d27b5b0b3e','image/png'),'/favicon-16.png':(438,'cbff309e6b2dfd6f36253d92c9f6725f94062ffadbe14dbfa51e032835ff0b58','image/png')}
FAV_REQ=('host','user-agent','accept','referer','sec-fetch-site','sec-fetch-mode','sec-fetch-dest')
def extra_proof(native,extras,mime,size,primary,blob=False,aborted=False):
 x=extras[native['page']].get(native['id'],{'request':[],'response':[]});a,b=x['request'],x['response'];z=native.get('response')
 assert len(a)<=1 and len(b)<=1 and all(v['event']['requestId']==native['id']and v['document']==native['document']for v in a+b)
 if z is None:
  assert blob and aborted and not b
  if a:assert all(k not in normalized(a[0]['event']['headers'])for k in NO_REQUEST)
  return {'request':a,'response':b,'hasExtraInfo':None,'typed':None,'scope':'actual aborted download without native response; any request ExtraInfo retained'}
 flag=z['hasExtraInfo'];assert type(flag)is bool and (flag or blob)
 if flag:
  assert len(a)==len(b)==1 and b[0]['event']['statusCode']==z['response']['status']==200
  typed=typed_values(normalized(a[0]['event']['headers']),normalized(b[0]['event']['headers']),mime,size,blob);assert typed==primary
 else:assert not a and not b;typed=None
 return {'request':a,'response':b,'hasExtraInfo':flag,'typed':typed,'scope':'native declared ExtraInfo; no inference of absent HTTP headers'}
def index_proof(b,native,extras,index):
 assert set(extras)==set(index)==set(native) and not read(b/'native-cdp-cache-events.json')
 for pid,rows in extras.items():
  for rid,extra in rows.items():
   assert rid in index[pid]and len(index[pid][rid])==1 and len(extra['request'])<=1 and len(extra['response'])<=1
   assert all(e['event']['requestId']==rid and e['document']==native[pid][rid]['document']for e in extra['request']+extra['response'])
 for pid,rows in index.items():
  assert set(rows)==set(native[pid])
  for rid,starts in rows.items():
   assert len(starts)==1 and starts[0]['event']['requestId']==rid
   a=starts[0]['event'];r=native[pid][rid]
   assert r['start']==a and r['document']==starts[0]['document'] and r['page']==pid and r['events'][0]=={'kind':'start',**starts[0]}and not r.get('cache')and not any(e['kind']=='cache'for e in r['events'])
def main_native_receipts(b,rmap,smap,nativeAll,bindings,extras):
 rows=read(b/'native-main-document-receipts.json');M={(x['page'],x['document']):x for x in rows};assert len(M)==len(rows)and set(M)==set(bindings)
 for dc,x in M.items():
  d=bindings[dc];n=nativeAll[dc[0]][d['mainRequestId']];assert x['native']==n and x['binding']==d;event_lifecycle(n,['start','response','finished']);native_current(n,d)
  pw=x['playwright'];i=pw['request']['id'];assert pw['request']==rmap[i]and pw['response']==smap[i]and (rmap[i]['page'],rmap[i]['document'])==dc and rmap[i]['type']=='document'and rmap[i]['url']==d['url']
  a=n['start'];z=n['response']['response'];assert z['url']==a['request']['url']==d['url']and z['status']==200 and z['mimeType']=='text/html'and a['request']['method']=='GET'and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
  typed=typed_values(normalized(a['request']['headers']),normalized(z['headers']),'text/html; charset=utf-8',x['bytes']);assert typed==x['typed']==smap[i]['typed'];assert x['extra']==extra_proof(n,extras,'text/html; charset=utf-8',x['bytes'],typed)
  raw=(b/x['bodyFile']).read_bytes();assert x['bodyFile']=='native-bodies/'+x['sha256']+'.bin'and x['bodyFile']==smap[i]['bodyFile']and SHA(raw)==x['sha256']==smap[i]['bodySHA256']==smap[i]['distSHA256']and len(raw)==x['bytes']==smap[i]['bodyBytes']and raw.decode('utf-8','strict').encode('utf-8')==raw
  assert max([e['at']for e in n['events']]+[e['at']for e in x['extra']['request']+x['extra']['response']]+[smap[i]['nativeFinished']['at']])<=x['completedAt']
 return M
def auto_icon_proof(n,binding,extra):
 a=n['start'];r=n['response'];z=r['response'];u=a['request']['url'];path=urllib.parse.urlparse(u).path;origin=binding['url'].split('/',3)[0]+'//'+binding['url'].split('/',3)[2]
 assert path in FAVICONS and u==origin+path and a['request']['method']=='GET'and z['url']==u and z['status']==200 and z['mimeType'].lower()==FAVICONS[path][2] and n['document']==binding['document']and n['page']==binding['page']and a['documentURL']==binding['url']and a['frameId']==r['frameId']==binding['frameId']and a['loaderId']==r['loaderId']==binding['loaderId']and r['type']==a['type']and r['hasExtraInfo']is True and not n.get('cache')and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
 assert extra['hasExtraInfo']is True and len(extra['request'])==len(extra['response'])==1
 h=normalized(extra['request'][0]['event']['headers']);primary=normalized(a['request']['headers']);expected={'referer':binding['url'],'sec-fetch-dest':'image','sec-fetch-mode':'no-cors','sec-fetch-site':'same-origin'}
 assert a['type']=='Other'and a['initiator']['type']=='other'and type(a['hasUserGesture'])is bool and extra['hasExtraInfo']is True and len(extra['request'])==len(extra['response'])==1
 assert all(h.get(k)==v and (k not in primary or primary[k]==v)for k,v in expected.items())
 return {'type':'Other','initiator':'other','hasUserGesture':a['hasUserGesture'],'requestHeaders':expected,'scope':'actual observed CDP-only auto icon; not inferred user gesture cause'}
def favicon_proof(b,R,S,nativeAll,bindings,extras,root):
 rows=read(b/'native-favicon-receipts.json');server=read(b/'native-favicon-server.json');assert read(b/'native-favicon-server-terminal.json')=={'active':0,'count':len(server)};docs={(x['page'],x['document'])for x in rows};assert len(docs)==len(rows)and docs==set(bindings)
 # Actual standard publication copy, separate from optional browser requests.
 manifest=read(root/'favicon-source-published.json');assert set(manifest)==set(FAVICONS)
 for path,(size,digest,mime) in FAVICONS.items():
  r=manifest[path];raw=(root/r['raw']).read_bytes();published=(root/r['published']).read_bytes();assert raw==published and len(raw)==r['bytes']==size and SHA(raw)==r['sha256']==digest
 def key(path,h,typed,size,digest):return (path,tuple((k,h.get(k))for k in FAV_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),size,digest)
 observed=[];nativeIDs=set();pwIDs=set();autoIDs=set();serverMatches=set();ordinary=read(b/'native-ordinary-http-receipts.json')
 for row in rows:
  dc=(row['page'],row['document']);d=bindings[dc];assert row['binding']==d and len({x['path']for x in row['native']})==len(row['native'])
  for x in row['native']:
   n=x['native'];nid=(dc[0],n['id']);assert nid not in nativeIDs and n==nativeAll[dc[0]][n['id']];nativeIDs.add(nid);native_current(n,d);event_lifecycle(n,['start','response','finished'])
   a=n['start'];z=n['response']['response'];path=x['path'];size,digest,mime=FAVICONS[path];base=d['url'].split('/',3)[0]+'//'+d['url'].split('/',3)[2];assert a['request']['url']==z['url']==base+path and a['type']in ['Image','Other']and a['request']['method']=='GET'and z['status']==200 and z['mimeType'].lower()==mime and not any(z.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])and n['events'][0]['at']>=d['cdpNavigation']['at']
   typed=typed_values(normalized(a['request']['headers']),normalized(z['headers']),mime,size);extra=extra_proof(n,extras,mime,size,typed);assert x['typed']==typed and x['extra']==extra
   body=(b/x['bodyFile']).read_bytes();assert x['bodyFile']=='native-bodies/'+digest+'.bin' and len(body)==size==x['bytes']and SHA(body)==digest==x['sha256'] and body==(root/manifest[path]['published']).read_bytes()
   p=[r for r in R.values()if (r['page'],r['document'])==dc and r['url']==base+path];assert len(p)<=1 and x['playwrightID']==(p[0]['id']if p else None)
   if p:
    assert x['autoClass'] is None and a['type']=='Image'and p[0]['type']=='image'
    i=p[0]['id'];assert i not in pwIDs and p[0]['type']==a['type'].lower()and S[i]['bodyFile']==x['bodyFile']and S[i]['typed']==typed and x['scope']=='native CDP+PW';pwIDs.add(i)
   else:
    assert x['scope']=='native CDP-only actual body; no invented PW request'and x['autoClass']==auto_icon_proof(n,d,extra);autoIDs.add(nid)
   k=key(path,normalized(extra['request'][0]['event']['headers']),typed,size,digest);observed.append(k)
   receipt=next(z for z in ordinary if (z['page'],z['document'])==dc);lo=d['plan']['at'];hi=receipt['completedAt'];assert x['serverTimeBounds']==[lo,hi]
   possible=[i for i,r in enumerate(server)if r['path']==path and lo<=r['startedAt']<=r['finishedAt']<=hi and key(path,r['requestHeaders'],typed_values(r['requestHeaders'],r['responseHeaders'],mime,size),r['bodyBytes'],r['bodySHA256'])==k]
   assert len(possible)==1 and x['serverIndex']==possible[0]and possible[0]not in serverMatches
   serverMatches.add(possible[0])
   if x['autoClass'] is not None:assert all(server[possible[0]]['requestHeaders'].get(name)==v for name,v in x['autoClass']['requestHeaders'].items())
 assert nativeIDs=={(pid,n['id'])for pid,rows in nativeAll.items()for n in rows.values()if urllib.parse.urlparse(n['start']['request']['url']).path.startswith('/favicon')}
 assert pwIDs=={i for i,r in R.items()if urllib.parse.urlparse(r['url']).path.startswith('/favicon')}
 witnesses=[]
 for x in server:
  header_array(x['requestHeaderArray'],x['requestHeaders']);header_array(x['responseHeaderArray'],x['responseHeaders']);path=x['path'];size,digest,mime=FAVICONS[path];assert x['status']==200 and x['method']=='GET'and x['complete']is True and x['error']is None and x['bodyBytes']==size and x['bodySHA256']==digest and x['startedAt']<=x['finishedAt'];typed=typed_values(x['requestHeaders'],x['responseHeaders'],mime,size);witnesses.append(key(path,x['requestHeaders'],typed,size,digest))
 assert collections.Counter(observed)==collections.Counter(witnesses)and serverMatches==set(range(len(server)))
 return nativeIDs,autoIDs,pwIDs
def event_lifecycle(row,kinds):
 # Independent exact invariant: received callback chronology is distinct
 # from the native ResourceTiming transfer-clock chronology.
 events=row['events'];assert [e['kind']for e in events]==list(kinds)and not row.get('redirects')and not row['start'].get('redirectResponse')
 assert all(row[e['kind']]==e['event']and e['event']['requestId']==row['id']and e['document']==row['document']for e in events)
 def valid(x):return type(x)in (int,float)and math.isfinite(x)and x>=0
 cb=[e['at']for e in events];assert all(valid(v)for v in cb)and all(v<w for v,w in zip(cb,cb[1:]))
 first=events[0]['event']['timestamp'];end=events[-1]['event']['timestamp'];assert valid(first)and valid(end)and first<=end
 response=row.get('response');rs=response['timestamp']if response is not None else None
 if response is not None:assert valid(rs)and rs>=first
 protocol=urllib.parse.urlparse(row['start']['request']['url']).scheme;assert protocol in ['http','https','blob']
 t=response['response'].get('timing')if response is not None else None
 if t is not None:
  q=t['requestTime'];a=t['receiveHeadersStart'];b=t['receiveHeadersEnd'];assert all(valid(v)for v in [q,a,b])and a<=b
  hs=q+a/1000;he=q+b/1000;assert valid(hs)and valid(he)and first<=q<=hs<=he<=end and he<=rs
  result={'kind':'native HTTP ResourceTiming'if protocol!='blob'else'native Blob ResourceTiming','start':first,'responseEvent':rs,'terminal':end,'requestTime':q,'receiveHeadersStartMs':a,'receiveHeadersEndMs':b,'headerStart':hs,'headerEnd':he,'callbackAt':cb,'responseEventMinusTerminal':rs-end}
 else:
  assert protocol=='blob';result={'kind':'native Blob without ResourceTiming','start':first,'responseEvent':rs,'terminal':end,'requestTime':None,'receiveHeadersStartMs':None,'receiveHeadersEndMs':None,'headerStart':None,'headerEnd':None,'callbackAt':cb,'responseEventMinusTerminal':rs-end if rs is not None else None}
 assert row['clockProof']==result
 return result
def native_current(row,binding):
 a=row['start'];assert row['page']==binding['page'] and row['document']==binding['document'] and a['documentURL']==binding['url'] and a['frameId']==binding['frameId']and a['loaderId']==binding['loaderId']
 if 'response'in row:
  z=row['response'];assert z['frameId']==binding['frameId']and z['loaderId']==binding['loaderId']and z['type']==a['type']
def pw_current(req,res,fin,binding,previous):
 assert req['page']==res['page']==fin['page']==binding['page']and req['document']==res['document']==fin['document']==binding['document']and req['url']==res['url']==fin['url']and req['at']<=res['at']<=fin['at']
 event=binding['playwrightNavigation'];nav=req['type']=='document'
 for row,stage in [(req,'request'),(res,'response'),(fin,'finished')]:
  own=row['owner'];old=own['activeNavigation'];assert own['main']is True and own['parentNull']is True and own['navigation']is nav
  if nav:
   assert req['url']==binding['url']and (old==previous if stage=='request'else old in [previous,event])
   assert own['frameURL']==(old['url']if old else'about:blank')
  else:assert old==event and own['frameURL']==binding['url']
  if old:assert old['at']<=row['at']
def doc_binding_proof(path,req,res,fin,nativeAll,case):
 proof=read(path/'native-document-binding.json');assert not proof['cdpOrphans']and not proof['pwRequestDuplicates']and proof['pwFinishEvents']==fin and len(fin)==len(req)==len({x['id']for x in fin}) and {x['id']for x in fin}=={x['id']for x in req}
 docs=expected_documents(case);P=proof['plans'];W=proof['pwNavigations'];C=proof['cdpNavigations'];pages={page for page,_ in docs}
 assert set(P)==set(W)==set(C)==set(nativeAll)==pages
 finals=[z['final']['documentBinding']for z in read(path/'native-only-flush.json')if z['phase']=='final'];B={(z['page'],z['document']):z for z in finals};assert len(B)==len(finals)and set(B)==docs
 for pid in pages:
  rows=nativeAll[pid];count=len([d for p,d in docs if p==pid]);assert len(P[pid])==len(W[pid])==len(C[pid])==count
  assert [x['document']for x in P[pid]]==[x['ordinal']for x in W[pid]]==[x['ordinal']for x in C[pid]]==list(range(1,count+1))
  assert len({x['event']['frame']['loaderId']for x in C[pid]})==count and len({x['event']['frame']['id']for x in C[pid]})==1
  for i in range(count):
   dc=(pid,i+1);binding=B[dc];plan,nav,cdp=P[pid][i],W[pid][i],C[pid][i];frame=cdp['event']['frame'];active=binding['frameTree'];url=plan['url'];assert url.endswith(ROUTE) or (case=='lifecycle'and dc in [('page-1',2),('page-2',2)]and urllib.parse.urlparse(url).path=='/')
   assert (nav['document'],cdp['document'])==(i+1,i+1)and nav['url']==frame['url']==active['url']==binding['url']==url and nav['parentNull']is True and not frame.get('parentId')and not active.get('parentId')
   assert frame['id']==active['id']==binding['frameId']and frame['loaderId']==active['loaderId']==binding['loaderId'] and binding['plan']==plan and binding['playwrightNavigation']==nav and binding['cdpNavigation']==cdp
   assert plan['at']<=nav['at'] and plan['at']<=cdp['at'] and (i==0 or max(W[pid][i-1]['at'],C[pid][i-1]['at'])<plan['at'])
   assert plan['reload']is(case=='normal'and dc==('page-1',2))
   current=[r for r in req if (r['page'],r['document'])==dc];rmain=[r for r in current if r['type']=='document'];assert len(rmain)==1 and rmain[0]['url']==url and rmain[0]['at']>=plan['at']
   for r in current:pw_current(r,res[r['id']],next(x for x in fin if x['id']==r['id']),binding,W[pid][i-1]if i else None)
   n=[v for v in rows.values()if v['document']==i+1 and v['start']['type']=='Document'and v['start']['request']['url']==url];assert len(n)==1 and n[0]['id']==binding['mainRequestId'];n=n[0];event_lifecycle(n,('start','response','finished'));native_current(n,binding)
   rr=n['response']['response'];a=n['start'];assert a['request']['url']==rr['url']==url and a['request']['method']=='GET'and rr['status']==200 and not any(rr.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
   assert rr['mimeType']=='text/html'and typed_values(normalized(a['request']['headers']),normalized(rr['headers']),'text/html; charset=utf-8',res[rmain[0]['id']]['bodyBytes'])==res[rmain[0]['id']]['typed']
   assert n['events'][0]['at']>=plan['at']
  assert all(row['id']==key and (pid,row['document'])in docs for key,row in rows.items())
 for z in read(path/'native-only-flush.json'):
  b=z['final']['documentBinding'];full=B[(z['page'],z['document'])];assert b==full and z['final']['task']['url']==full['url'] and all(r.get('documentBindingBefore')==r.get('documentBindingAfter')==full for r in z['rounds']if not r.get('pending'))
 return B
def solver_blob_local(c,doc,locator):
 assert c['documentURL']==doc['url'] and c['timeOrigin']==doc['timeOrigin']
 origin=re.match(r'^https?://[^/]+',doc['url']).group(0);assert c['origin']==origin and c['url'].startswith('blob:'+origin+'/')
 vals=[doc['timeOrigin'],doc['observedTime'],c['at'],c['returnedAt'],c['hashAt'],c['revokedAt']];assert all(type(v)in(int,float)and math.isfinite(v)and v>=0 for v in vals)
 assert c['at']<=c['returnedAt']<=c['hashAt']<=doc['observedTime'] and c['returnedAt']<=c['revokedAt']<=doc['observedTime'] and c['receiverSame']is c['argumentIsBlob']is True and type(c['arity'])is int and c['arity']==1 and c['returnedURL']==c['url'] and not c.get('duplicateRevoke') and not c.get('error')
 rev=c['revoke'];assert rev['receiverSame']is rev['returnedUndefined']is True and type(rev['arity'])is int and rev['arity']==1 and rev['argument']==c['url'] and rev['documentURL']==doc['url'] and rev['timeOrigin']==doc['timeOrigin'];assert all(type(v)in(int,float)and math.isfinite(v)and v>=0 for v in [rev['at'],rev['returnedAt']])and c['returnedAt']<=rev['at']<=rev['returnedAt']==c['revokedAt']
 for stack,site in [(c['stack'],locator['solverBlob']['create']),(rev['stack'],locator['solverBlob']['revoke'])]:
  assert type(stack)is str;locations=re.findall(re.escape(origin+locator['path'])+r':(\d+):(\d+)',stack);assert any(int(line)==site['line'] and site['columnStart']<=int(col)<site['columnEnd']for line,col in locations)
def native_blob_proof(b,blob,requests,responses,nativeAll,bindings,downloads,locator):
 ids=set();pwids=set();module_count=0;docset=set()
 for z in blob:
  dc=(z['page'],z['document']);binding=bindings[dc];assert z['binding']==binding and dc not in docset and z['localDocument']['url']==binding['url'];docset.add(dc)
  creat={x['url']:x for x in z['created']};assert len(creat)==len(z['created'])and all(x['origin']==binding['url'].split('/',3)[0]+'//'+binding['url'].split('/',3)[2]and x['url'].startswith('blob:'+x['origin']+'/')and x['size']==x['bytes']and x.get('sha256')for x in creat.values())
  assert len({d['url']for d in z['downloads']})==len(z['downloads'])and {u for u,c in creat.items()if c['type'] not in ['text/javascript','image/png']}=={d['url']for d in z['downloads']} and all(d in downloads and creat[d['url']]['type']in ['application/octet-stream','application/json','text/csv']for d in z['downloads'])
  for d in z['downloads']:
   raw=(b/d['file']).read_bytes();c=creat[d['url']];assert len(raw)==d['bytes']==c['bytes'] and SHA(raw)==d['sha256']==c['sha256'] and c['revokedAt']>=c['at']
  actual=[n for n in nativeAll[dc[0]].values()if n['document']==dc[1]and n['start']['request']['url'].startswith('blob:')];assert len(actual)==len(z['native'])
  local=set();moduleURLs=set();imageURLs=set()
  for item in z['native']:
   row=item['native'];key=(dc[0],row['id']);assert key not in ids and row in actual and row==nativeAll[dc[0]][row['id']];ids.add(key)
   start=row['start'];url=start['request']['url'];c=creat[url];assert c==item['creation'] and url not in local and start['request']['method']=='GET';local.add(url);native_current(row,binding);assert row['events'][0]['at']>=binding['cdpNavigation']['at']
   p=[x for x in z['requests']if x['request']['url']==url];d=[x for x in z['downloads']if x['url']==url];isModule=c['type']=='text/javascript'
   if isModule:assert start['type']=='Script'and len(p)==1 and not d and item['kind']=='solver-module'and c['sha256']==SOLVER_SHA and c['bytes']==1756 and c['revokedAt']>=c['at'];solver_blob_local(c,z['localDocument'],locator);moduleURLs.add(url);module_count+=1
   elif c['type']=='image/png':assert start['type']in ['Fetch','Image']and len(p)==1 and not d and item['kind']=='source-image' and c['sha256'] in SOURCE_IMAGES and c['bytes']==SOURCE_IMAGES[c['sha256']] and c['revokedAt']>=c['at'];imageURLs.add(url)
   else:assert start['type']!='Script' and len(d)==1 and len(p)<=1
   if 'failed'in row:
    assert not isModule and not p and len(d)==1 and d[0]in downloads and item['download']==d[0]and item['kind']=='native-download-aborted'and item['playwrightID']is None and c['type']in ['application/octet-stream','application/json','text/csv']and start['type']in ['Document','Other']and row['failed']['errorText']=='net::ERR_ABORTED'and row['failed'].get('canceled')is True
    event_lifecycle(row,['start','response','failed']if 'response'in row else['start','failed']);assert all(k not in normalized(start['request']['headers'])for k in NO_REQUEST)
    if 'response'in row:
     rr=row['response']['response'];assert rr['url']==url and rr['status']==200 and rr['mimeType'].lower()==c['type'].split(';')[0]and item['typed']==typed_values(normalized(start['request']['headers']),normalized(rr['headers']),c['type'],c['bytes'],True)
    else:assert item['typed']is None
    continue
   event_lifecycle(row,['start','response','finished']);rr=row['response']['response'];assert rr['url']==url and rr['status']==200 and rr['mimeType'].lower()==c['type'].split(';')[0]and not any(rr.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
   typed=typed_values(normalized(start['request']['headers']),normalized(rr['headers']),c['type'],c['bytes'],True);assert item['typed']==typed and item['bodyFile']=='native-bodies/'+c['sha256']+'.bin'
   raw=(b/item['bodyFile']).read_bytes();assert len(raw)==c['bytes']and SHA(raw)==c['sha256']
   if p:
    assert len(p)==1;i=p[0]['request']['id'];assert i not in pwids and i==item['playwrightID'] and requests[i]==p[0]['request']and responses[i]==p[0]['response']and start['type'].lower()==requests[i]['type']and responses[i]['bodyFile']==item['bodyFile']and responses[i]['typed']==typed;pwids.add(i)
   else:assert len(d)==1 and item['playwrightID']is None and d[0]in downloads and (b/d[0]['file']).read_bytes()==raw
   assert item['download']==(d[0]if d else None)
   assert item['kind']==('solver-module'if isModule else('source-image'if c['type'].startswith('image/')else'completed-download'))
  assert {u for u,x in creat.items()if x['type']in ['text/javascript','application/javascript']}==moduleURLs
  assert {u for u,c in creat.items()if c['type']=='image/png'}==imageURLs
  assert collections.Counter(creat[u]['sha256']for u in imageURLs)==collections.Counter(SOURCE_IMAGE_COUNTS if moduleURLs else {})
  assert z['downloadNetwork']==[{'url':d['url'],'nativeIDs':[x['native']['id']for x in z['native']if x['creation']['url']==d['url']],'kind':next((x['kind']for x in z['native']if x['creation']['url']==d['url']),'download-object-only-no-network-claim')}for d in z['downloads']]
 assert docset==set(bindings) and ids=={(pid,row['id'])for pid,rows in nativeAll.items()for row in rows.values()if row['start']['request']['url'].startswith('blob:')} and pwids=={i for i,r in requests.items()if r['url'].startswith('blob:')}
 return module_count
MODEL_REQ=('host','user-agent','accept','referer','origin','sec-fetch-site','sec-fetch-mode','sec-fetch-dest','accept-language','cache-control','pragma')
def model_server_proof(b,case,receipts,nativeAll,R,S,bindings):
 rows=read(b/'native-model-server.json');state=read(b/'native-model-server-terminal.json');assert state['case']==case and state['caseVerified']is True and state['redFinal']is False and state['active']==0 and state['count']==len(rows)and state['distBytes']==821876 and state['distSHA256']==MODEL_SHA and state['distUnchanged']is True and state['distError']is None
 assert [x['ordinal']for x in rows]==list(range(1,len(rows)+1))
 def original_phase(r):
  header_array(r['requestHeaderArray'],r['requestHeaders']);header_array(r['responseHeaderArray'],r['responseHeaders'])
  assert r['phase']in ['original','poison'];epoch=0 if r['phase']=='original'else 1;sha=MODEL_SHA if epoch==0 else POISON_SHA
  assert r['epoch']==epoch and r['accepted']is True and r['refusal']is None and r['error']is None and r['complete']is True and r['method']=='GET'and r['path']==MODEL and r['status']==200 and r['bodyBytes']==821876 and r['bodySHA256']==sha and r['distSHA256']==MODEL_SHA and all(type(r[k])in [int,float]and math.isfinite(r[k])and r[k]>=0 for k in ['startedAt','finishedAt'])and r['startedAt']<=r['finishedAt']
  typed=typed_values(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',821876);return typed
 types=[original_phase(r)for r in rows];groups=read(b/'groups.json');g=[x for x in groups if x['group']=='standard-http-'+MODEL];assert len(g)==1 and g[0]['modelReceipt']==rows[0]and rows[0]['phase']=='original'and g[0]['typed']==types[0]and g[0]['sha256']==rows[0]['bodySHA256']==MODEL_SHA and g[0]['bytes']==821876
 def key(phase,h,typed,sha):return (phase,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
 actual={};pwm={};pwdocs={};docids=collections.defaultdict(set)
 for z in receipts:
  dc=(z['page'],z['document'])
  for x in z['matched']:
   if x['path']!=MODEL:continue
   n=x['native'];nid=(z['page'],n['id']);assert n==nativeAll[z['page']][n['id']] and n['document']==z['document'];phase='original'if z['valid']else'poison';sha=MODEL_SHA if z['valid']else POISON_SHA;assert x['bytes']==821876 and x['sha256']==sha and x['extra']['hasExtraInfo']is True and len(x['extra']['request'])==1
   v=key(phase,normalized(x['extra']['request'][0]['event']['headers']),x['typed'],sha)
   if nid in actual:assert actual[nid]==v
   else:actual[nid]=v
   docids[dc].add(n['id'])
  for x in z['playwright']:
   r=x['request'];a=x['response']
   if urllib.parse.urlparse(r['url']).path!=MODEL:continue
   i=r['id'];phase='original'if z['valid']else'poison';assert r==R[i]and a==S[i];v=key(phase,r['headers'],a['typed'],a['bodySHA256'])
   if i in pwm:assert pwm[i]==v and pwdocs[i]==dc
   else:pwm[i]=v;pwdocs[i]=dc
 assert set(actual)=={(pid,r['id'])for pid,rr in nativeAll.items()if rr for r in rr.values()if urllib.parse.urlparse(r['start']['request']['url']).path==MODEL}
 assert set(pwm)=={i for i,r in R.items()if urllib.parse.urlparse(r['url']).path==MODEL}
 assert len(rows)==1+len(actual)==1+len(pwm) and collections.Counter(actual.values())==collections.Counter(pwm.values())==collections.Counter(key(r['phase'],r['requestHeaders'],t,r['bodySHA256'])for r,t in zip(rows[1:],types[1:]))
 def transport(phase=None):
  ns={k:v for k,v in actual.items()if phase is None or v[0]==phase};ps={k:v for k,v in pwm.items()if phase is None or v[0]==phase};selected=[(r,t)for r,t in zip(rows[1:],types[1:])if phase is None or r['phase']==phase]
  expected=collections.Counter(key(r['phase'],r['requestHeaders'],t,r['bodySHA256'])for r,t in selected);assert expected==collections.Counter(ns.values())==collections.Counter(ps.values())
  return json.loads(json.dumps({'serverOrdinals':[1]+[r['ordinal']for r,t in selected],'nativeIDs':sorted([list(k)for k in ns]),'playwrightIDs':sorted(ps),'classes':[{'tuple':k,'count':v}for k,v in sorted(expected.items(),key=lambda x:json.dumps(x[0]))]}))
 # The existing PW↔CDP source equivalence classes must also cover every
 # native model Request/Response/Finish, not only server cardinality.
 assert sum(len(ids)for ids in docids.values())==len([r for r in R.values()if urllib.parse.urlparse(r['url']).path==MODEL])
 nav=read(b/'native-document-binding.json')['plans'];assert rows[0]['finishedAt']<=min(plans[0]['at']for plans in nav.values())
 if case=='integrity':
  assert len(rows)==3 and [r['phase']for r in rows]==['original']*2+['poison'] and state['phase']=='retired'and state['epoch']==2 and state['reservedPoison']==1 and state['complete']is True and len(state['transitions'])==2
  arm,end=state['transitions'];assert (arm['kind'],arm['from'],arm['to'],arm['epoch'],end['kind'],end['from'],end['to'],end['epoch'])==('arm','original','poison',1,'disarm','poison','retired',2)and arm['active']==end['active']==0 and arm['originalOrdinals']==[1,2]and end['poisonOrdinals']==[3]
  assert set(docids)=={('page-1',1),('page-2',1)}and all(len(v)==1 for v in docids.values())
  flush=read(b/'native-only-flush.json')
  for trans,page,valid in [(arm,'page-1',True),(end,'page-2',False)]:
   p=trans['proof'];assert p['page']==page and p['document']==1 and p['closed']is True and p['allPriorClosed']is True and p['closedAt']<=trans['at'] and p['transport']==transport('original'if valid else None)
   f=[x for x in flush if (x['page'],x['document'],x['phase'])==(page,1,'final')];assert len(f)==1 and f[0]['group']==p['finalGroup']and not f[0]['final']['snapshot']['pending']and not f[0]['final']['snapshot']['failed']and not f[0]['final']['snapshot']['faviconPending']and f[0]['final']['documentBinding']==bindings[(page,1)]
   r=[z for z in receipts if (z['page'],z['document'],z['held'],z['valid'])==(page,1,False,valid)];assert len(r)==1 and r[0]['label']==p['namedReceipt']and r[0]['completedAt']<=p['closedAt']and p['modelNativeIDs']==[x['native']['id']for x in r[0]['matched']if x['path']==MODEL]and set(p['modelNativeIDs'])==docids[(page,1)]
  assert max(max(r['finishedAt']for r in rows[:2]),arm['proof']['closedAt'])<=arm['at']<=nav['page-2'][0]['at']<=min(r['startedAt']for r in rows[2:]) and max(max(r['finishedAt']for r in rows[2:]),end['proof']['closedAt'])<=end['at']
  poison_exact((b/'native-bodies'/str(MODEL_SHA+'.bin')).read_bytes(),(b/'native-bodies'/str(POISON_SHA+'.bin')).read_bytes())
 else:
  assert state['phase']=='original'and state['epoch']==0 and state['reservedPoison']==0 and state['complete']is False and not state['transitions']and all(r['phase']=='original'for r in rows)
 return len(rows)
def poison_exact(actual,poison):
 assert len(actual)==len(poison)==821876 and SHA(actual)==MODEL_SHA and actual[-1]==62 and poison==actual[:-1]+bytes([actual[-1]^1])and SHA(poison)==POISON_SHA
def all_native_body_reads(b,native,bindings):
 rows=read(b/'native-cdp-body-reads.json');ids={(x['page'],x['nativeID'])for x in rows}
 assert len(ids)==len(rows)and ids=={(pid,r['id'])for pid,rr in native.items()for r in rr.values()if 'finished'in r}
 for x in rows:
  r=native[x['page']][x['nativeID']];dc=(x['page'],x['document']);d=bindings[dc];native_current(r,d);event_lifecycle(r,['start','response','finished'])
  assert x['url']==r['start']['request']['url']and x['document']==r['document']and type(x['base64Encoded'])is bool and max(e['at']for e in r['events'])<=x['requestedAt']<=x['returnedAt']
  assert x['bodyFile']=='native-bodies/'+x['sha256']+'.bin';raw=(b/x['bodyFile']).read_bytes();assert len(raw)==x['bytes']and SHA(raw)==x['sha256'] and raw
 return {(x['page'],x['nativeID']):x for x in rows}
def ordinary_tuple(url,method,typ,status,size,digest,file,typed,req):
 return equivalence_key(url,method,typ,status,size,digest,file,typed)+(tuple((k,req.get(k))for k in MODEL_REQ),)
def ordinary_proof(b,R,S,F,native,bindings,extras,reads,autoIDs,mainRows,namedRows,blobRows):
 docs=set(bindings);rows=read(b/'native-ordinary-http-receipts.json');assert len(rows)==len(docs)and {(x['page'],x['document'])for x in rows}==docs
 mainIDs={(x['page'],x['native']['id'])for x in mainRows.values()};sourceIDs={(x['page'],v['native']['id'])for x in namedRows for v in x['matched']};blobIDs={(x['page'],v['native']['id'])for x in blobRows for v in x['native']};sourcePW={v['request']['id']for x in namedRows for v in x['playwright']};mainPW={x['playwright']['request']['id']for x in mainRows.values()};blobPW={v['request']['id']for x in blobRows for v in x['requests']};allIDs={(pid,r['id'])for pid,rr in native.items()for r in rr.values()};special=[mainIDs,sourceIDs,blobIDs,autoIDs];assert sum(map(len,special))==len(set.union(*special))
 expectedNative=allIDs-set.union(*special);specialPW=[mainPW,sourcePW,blobPW];assert sum(map(len,specialPW))==len(set.union(*specialPW));expectedPW=set(R)-set.union(*specialPW)
 ordinaryNative=set();ordinaryPW=set()
 for z in rows:
  dc=(z['page'],z['document']);d=bindings[dc];assert z['binding']==d and z['autoIconIDs']==sorted(i for p,i in autoIDs if p==dc[0]and native[p][i]['document']==dc[1]);nk=[];pk=[]
  actualNative={i for p,i in expectedNative if p==dc[0]and native[p][i]['document']==dc[1]};actualPW={i for i in expectedPW if (R[i]['page'],R[i]['document'])==dc}
  assert len(z['native'])==len(actualNative)and {x['native']['id']for x in z['native']}==actualNative and len(z['playwright'])==len(actualPW)and {x['request']['id']for x in z['playwright']}==actualPW
  for x in z['native']:
   r=x['native'];key=(dc[0],r['id']);assert key not in ordinaryNative and r==native[dc[0]][r['id']];ordinaryNative.add(key);event_lifecycle(r,['start','response','finished']);native_current(r,d)
   a=r['start'];rr=r['response']['response'];u=x['url'];assert u.startswith('http://127.0.0.1:')and a['request']['url']==rr['url']==u and r['events'][0]['at']>=d['cdpNavigation']['at']and a['request']['method']=='GET'and rr['status']==200 and not any(rr.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
   path=urllib.parse.unquote(urllib.parse.urlparse(u).path);utf=read(b/'exact-utf8-mime-manifest.json').get(path.lstrip('/'));assert x['utf8']==utf;mime,types=route_type(u,utf);assert a['type'].lower()in types and rr['mimeType'].lower()==mime.split(';')[0]
   h=normalized(a['request']['headers']);rh=normalized(rr['headers']);typed=typed_values(h,rh,mime,x['bytes']);extra=extra_proof(r,extras,mime,x['bytes'],typed);eh=normalized(extra['request'][0]['event']['headers'])
   assert x['requestHeaders']==h and x['responseHeaders']==rh and x['typed']==typed and x['extra']==extra and x['extraRequestHeaders']==eh and extra['hasExtraInfo']is True
   raw=(b/x['bodyFile']).read_bytes();published=(b/x['distBodyFile']).read_bytes();assert x['bodyFile']=='native-bodies/'+x['sha256']+'.bin'and x['distBodyFile']=='published-bodies/'+x['sha256']+'.bin'and raw==published and len(raw)==x['bytes']and SHA(raw)==x['sha256']
   if utf:assert raw.decode('utf-8','strict').encode('utf-8')==raw and utf['sha256']==x['sha256']and utf['bytes']==x['bytes']
   v=reads[key];assert v['bodyFile']==x['bodyFile']and v['sha256']==x['sha256']and v['bytes']==x['bytes']and v['returnedAt']<=z['completedAt']
   nk.append(ordinary_tuple(u,a['request']['method'],a['type'],rr['status'],x['bytes'],x['sha256'],x['bodyFile'],typed,eh))
  for x in z['playwright']:
   r=x['request'];a=x['response'];i=r['id'];assert i not in ordinaryPW and r==R[i]and a==S[i]and a['nativeFinished']==F[i]and r['url'].startswith('http://127.0.0.1:')and a['sameDist']and a['bodyRead']['returnedAt']<=z['completedAt'];ordinaryPW.add(i);headers(r,a);pw_current(r,a,F[i],d,bindings[(dc[0],dc[1]-1)]['playwrightNavigation']if dc[1]>1 else None)
   pk.append(ordinary_tuple(a['url'],r['method'],r['type'],a['status'],a['bodyBytes'],a['bodySHA256'],a['bodyFile'],a['typed'],r['headers']))
  assert collections.Counter(nk)==collections.Counter(pk)
  classes=[{'typedTuple':k,'cdpIDs':[x['native']['id']for x,v in zip(z['native'],nk)if k==v],'playwrightIDs':[x['request']['id']for x,v in zip(z['playwright'],pk)if k==v]}for k in sorted(set(nk),key=lambda v:json.dumps(v,sort_keys=True))]
  assert z['typedEquivalentClasses']==json.loads(json.dumps(classes))
 assert ordinaryNative==expectedNative and ordinaryPW==expectedPW
 assert len(ordinaryNative)==len(ordinaryPW)
 return ordinaryNative,ordinaryPW
def exact_empty_source_materials(path,glb):
 # These two immutable original authoring assets have no image or texture
 # declarations, not an optional generic image-roster exemption.
 expected={MODEL:12,'/simulations/crystal-palace/working-models/10-15.glb.gz':10}
 assert path in expected and type(glb)is dict and 'images' not in glb and 'textures' not in glb
 materials=glb['materials'];assert type(materials)is list and len(materials)==expected[path]
 def inspect(v):
  if type(v)is dict:
   assert all('texture' not in k.lower()for k in v)
   for x in v.values():inspect(x)
  elif type(v)is list:
   for x in v:inspect(x)
 for m in materials:assert type(m)is dict;inspect(m)
 return {}
def exact_original_source_glb(path,raw):
 import gzip
 size,digest,_=SOURCES[path];assert len(raw)==size and SHA(raw)==digest
 if path=='/simulations/crystal-palace/working-models/10-15.glb.gz':
  original=gzip.decompress(raw);assert len(original)==2046728 and SHA(original)=='b6057b8a872576dde7826cc075551e8a71255279e83d1bf84b2a61495ef3a3dc'
 else:
  assert path==MODEL;original=raw
 magic,version,total,n,jtype=struct.unpack_from('<IIIII',original);assert (magic,version,total,jtype)==(0x46546c67,2,len(original),0x4e4f534a)
 glb=json.loads(original[20:20+n]);blen,btype=struct.unpack_from('<II',original,20+n);assert btype==0x004e4942 and 28+n+blen==len(original)
 return exact_empty_source_materials(path,glb)

def body_proof(root,b,case):
 req=read(b/'requests.json');res=read(b/'responses.json');fin=read(b/'requestfinished.json');assert not read(b/'requestfailed.json')and not read(b/'page-errors.json')
 R={x['id']:x for x in req};S={x['id']:x for x in res};F={x['id']:x for x in fin};assert len(R)==len(req)==len(S)==len(res)==len(F)==len(fin)and set(R)==set(S)==set(F)
 routes=read(b/'exact-utf8-mime-manifest.json');poisonDocs={('page-2',1)}if case=='integrity'else set();assert read(b/'result.json')['poisonDocuments']==[list(v)for v in sorted(poisonDocs)];nativeAll=read(b/'native-cdp-network.json');locator=read(root/'actual-compiled-locator.json')['path'];bindings=doc_binding_proof(b,req,S,fin,nativeAll,case);extras=read(b/'native-cdp-extra.json');index=read(b/'native-cdp-request-index.json');index_proof(b,nativeAll,extras,index);mainReceipts=main_native_receipts(b,R,S,nativeAll,bindings,extras)
 for i,x in R.items():
  y=S[i];assert x['url']==y['url']and x['page']==y['page']==F[i]['page']and x['document']==y['document']==F[i]['document']and y['nativeFinished']==F[i]
  if x['url'].startswith('http'):
   assert x['url'].startswith('http://127.0.0.1:');path=urllib.parse.unquote(urllib.parse.urlparse(x['url']).path);file=path.lstrip('/')+('index.html'if path.endswith('/')else'');assert y.get('utf8')==routes.get(file);headers(x,y)
   poison=(x['page'],x['document'])in poisonDocs and path==MODEL
   if path==TECH_PATH:assert y['bodyBytes']==y['distBytes']==7033 and y['bodySHA256']==y['distSHA256']==TECH_SHA and y['sameDist']is True
   elif path==MODEL:assert y['bodyBytes']==y['distBytes']==821876 and y['distSHA256']==MODEL_SHA and y['bodySHA256']==(POISON_SHA if poison else MODEL_SHA)and y['sameDist']is(not poison)
   elif path in SOURCES:size,digest,mime=spec(path);assert y['bodyBytes']==y['distBytes']==size and y['bodySHA256']==y['distSHA256']==digest and y['sameDist']is True
   else:assert y['sameDist']is True and y['bodySHA256']==y['distSHA256']and y['bodyBytes']==y['distBytes']
  else:assert x['url'].startswith('blob:http://127.0.0.1:')
  assert y['bodyFile']=='native-bodies/'+y['bodySHA256']+'.bin' and SHA((b/y['bodyFile']).read_bytes())==y['bodySHA256']and (b/y['bodyFile']).stat().st_size==y['bodyBytes']
  br=y['bodyRead'];assert br['sameNativeRequest']is True and F[i]['at']<=br['requestAt']<=br['returnedAt']
  if x['url'].startswith('http'):
   assert y['distBodyFile']=='published-bodies/'+y['distSHA256']+'.bin';published=(b/y['distBodyFile']).read_bytes();actual=(b/y['bodyFile']).read_bytes();assert len(published)==y['distBytes']and SHA(published)==y['distSHA256']and (actual==published)is y['sameDist']
   if y['sameDist'] is False:assert poison;poison_exact(published,actual)
 receipts=read(b/'named-source-native-receipts.json');docs={(x['page'],x['document'])for x in req if x['url'].endswith(ROUTE) and x['type']=='document'};wantedDocs=expected_documents(case)-({('page-1',2),('page-2',2)}if case=='lifecycle'else set());assert docs==wantedDocs and {(x['page'],x['document'])for x in receipts}==docs
 for dc in docs:
  z=[x for x in receipts if (x['page'],x['document'])==dc];m=[(x['held'],x['denied'],x['valid'])for x in z]
  if case=='early':expected=[(True,False,True),(False,False,True)]if dc in {('page-1',1),('page-2',1),('page-3',1)}else[(True,False,True),(False,False,True)]if dc==('page-4',1)else[(False,True,True)] if dc in {('page-5',1),('page-6',1)}else None
  elif dc in poisonDocs:expected=[(True,False,False),(False,False,False)]
  else:expected=[(False,False,True)]
  assert m==expected,(case,dc,m,expected)
 for z in receipts:
  if z['held']:
   groups=read(b/'groups.json');label=z['label'];expected='same-length-poison-fail-closed'if label=='poison-held-native'else'early-benign-blank-native-peer-readonly'if label=='early-held-benign'else'early-native-preflight-exact-body-'+label.removeprefix('early-held-')
   g=[x for x in groups if x['group']==expected];assert len(g)==1 and g[0]['held'if label=='poison-held-native'else'native']==z
   assert z['completedAt']<=g[0]['releasedStartedAt'if label=='poison-held-native'else'peerSetupStartedAt']
  n=0 if z['denied']else len(SOURCES);assert len(z['matched'])==len(z['playwright'])==n;dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs)
  named=[x for x in req if (x['page'],x['document'])==dc and x['url'].endswith(tuple(SOURCES))];assert len(named)==n and len({x['request']['id']for x in z['playwright']})==n and {x['request']['id']for x in z['playwright']}=={x['id']for x in named}
  for x in z['playwright']:
   i=x['request']['id'];assert x['request']==R[i]and x['response']==S[i]and x['response']['nativeFinished']==F[i]
  base=next(x['url'][:-len(ROUTE)]for x in req if (x['page'],x['document'])==dc and x['url'].endswith(ROUTE)and x['type']=='document');cd=nativeAll[z['page']];current=[x for x in cd.values()if x['document']==z['document']]
  main=[x for x in current if x['start']['request']['url']==base+ROUTE and x['start']['type']=='Document'];sourceNamed=[x for x in current if x['start']['request']['url']in {base+p for p in SOURCES}];assert len(main)==1 and len(sourceNamed)==n and main[0]['start']['loaderId']==z['loaderId']and main[0]['start']['frameId']==z['frameId']
  assert z['binding']==bindings[dc] and z['loaderId']==bindings[dc]['loaderId']and z['frameId']==bindings[dc]['frameId'] and z['mainReceipt']==mainReceipts[dc]and z['mainReceipt']['completedAt']<=z['completedAt'];observer=z['observerSnapshot'];sourceRows=observer['sources']+observer['legacyFetches'];assert len(sourceRows)==n and not observer['legacyFetches'] and {x['path']for x in observer['sources']}==(set()if z['denied']else set(SOURCES))and [x['source']for x in z['matched']]==sourceRows
  used=set()
  for w,src in zip(z['matched'],sourceRows):
   native,overlap=match_native(src,sourceNamed,base,locator);assert native==w['native']==cd[native['id']]and native['id']not in used and w['overlap']==overlap;used.add(native['id']);assert w['kind']==src['kind']and w['path']==src['path']and w['url']==src['url']==base+w['path']
   event_lifecycle(native,['start','response','finished']);native_current(native,bindings[dc]);assert native['events'][0]['at']>=bindings[dc]['cdpNavigation']['at'];start=native['start'];rr=native['response']['response'];assert native['document']==z['document']and start['loaderId']==z['loaderId']and start['frameId']==z['frameId']and 'finished'in native and not native.get('failed')and not native.get('redirects')and start['request']['method']=='GET'and start['request']['url']==rr['url']==w['url']and start['type']==native['response']['type']=='Fetch'and rr['status']==200 and not rr.get('fromDiskCache')and not rr.get('fromServiceWorker')and not rr.get('fromPrefetchCache')
   assert w['bodyFile']=='native-bodies/'+w['sha256']+'.bin';raw=(b/w['bodyFile']).read_bytes();size,want,mime=spec(w['path'],z['valid']);assert SHA(raw)==w['sha256']==want and len(raw)==w['bytes']==size and rr['mimeType'].lower()==mime.split(';')[0]
   h=normalized(start['request']['headers']);rh=normalized(rr['headers']);assert w['requestHeaders']==h and w['responseHeaders']==rh and w['typed']==typed_values(h,rh,mime,size) and w['extra']==extra_proof(native,extras,mime,size,w['typed'])
   if src['kind']=='direct-string-candidate':assert src['inputKind']=='string'and src['fetchOptions']=={'credentials':'same-origin','cache':'no-store'}and src['nativeSHA256']==want and src['nativeBytes']==size and src['sameOriginalResponse']and src['responseBodyUnused']and src['bodyUnusedAtCall']and src['bodyUsedAfterCall']and src['bodyUsedResolved']and src['bodyArgs']==0 and src['bodyCalls']==1 and src['responseURL']==w['url']and src['status']==200 and not src['responseRedirected']and src['responseType']=='basic'and typed_values({},src['responseHeaders'],mime,size)==w['typed']
  assert used=={x['id']for x in sourceNamed} and z['typedEquivalentClasses']==equivalent_classes(z['matched'],z['playwright'])
  if z['held']:
   assert all(max([e['at']for e in x['native']['events']]+[e['at']for e in x['extra']['request']+x['extra']['response']])<=z['completedAt']for x in z['matched'])
   a=z['beforePeer'];m=next(i for i in a['sources']if i['path']==MODEL);assert m['nativeResolved']and m['waiting']and not m['delivered']and not m['appDigestCalls']and a['reads']>0 and a['contexts']==a['draws']==0 and not a['writes']and not a['leases']
 blob=read(b/'native-blob-receipts.json');ids=set();downloads=read(b/'native-download-receipts.json');assert len({(x['page'],x['document'])for x in blob})==len(blob)
 for z in blob:
  creat={x['url']:x for x in z['created']};assert len(creat)==len(z['created']);modules=[x for x in creat.values()if x['type']=='text/javascript'];assert len(modules)<=1
  for m in modules:assert m['origin'].startswith('http://127.0.0.1:')and m['sha256']==SOLVER_SHA and m['bytes']==1756 and m['revokedAt']>=m['at'] and len([v for v in z['requests']if v['kind']=='solver-module'and v['creation']==m])==1
  for x in z['requests']:
   i=x['request']['id'];assert i not in ids and i in R and x['request']==R[i]and x['response']==S[i]and x['creation']==creat[x['request']['url']];ids.add(i);c=x['creation'];assert c['sha256']==S[i]['bodySHA256']and c['bytes']==S[i]['bodyBytes']
   assert (x['kind']=='solver-module')==(x['request']['type']=='script')and (c['type']=='text/javascript')==(x['kind']=='solver-module');headers(R[i],S[i],c['type'])
  for x in z['downloads']:
   assert x in downloads and x['url']in creat;c=creat[x['url']];assert c['sha256']==x['sha256']and c['bytes']==x['bytes']and c['revokedAt']is not None;f=b/x['file'];assert SHA(f.read_bytes())==x['sha256']and f.stat().st_size==x['bytes']
 assert ids=={x['id']for x in req if x['url'].startswith('blob:')}
 native_blob_proof(b,blob,R,S,nativeAll,bindings,downloads,read(root/'actual-compiled-locator.json'))
 # Independent original direct/historical GLB raw exact bytes and exact
 # source-specific absent images/textures and material texture reference roster.
 images={};counts=collections.Counter();checked=set()
 for path,(size,digest,mime) in SOURCES.items():
  if not path.endswith(('.glb','.glb.gz')):continue
  original=(b/'native-bodies'/str(digest+'.bin')).read_bytes();assert exact_original_source_glb(path,original)=={};checked.add(path)
 assert checked=={MODEL,'/simulations/crystal-palace/working-models/10-15.glb.gz'} and images==SOURCE_IMAGES=={} and counts==collections.Counter(SOURCE_IMAGE_COUNTS)==collections.Counter()
 pre=read(b/'native-pre-action-blobs.json');expected={(z['page'],z['document'])for z in read(b/'native-provenance.json')if z['valid']};assert {(z['page'],z['document'])for z in pre}==expected and len(pre)==len(expected)
 for z in pre:
  f=next(x for x in blob if (x['page'],x['document'])==(z['page'],z['document']));old=z['blob'];assert old['localDocument']['url']==f['localDocument']['url']==z['audit']['url'] and old['localDocument']['timeOrigin']==f['localDocument']['timeOrigin']==z['audit']['timeOrigin'] and old['localDocument']['observedTime']<=z['audit']['observedTime']<=f['localDocument']['observedTime'];assert old['binding']==f['binding'] and all(x in f['native']for x in old['native'])and all(x in f['requests']for x in old['requests'])and all(x in f['created']for x in old['created'])
  assert len(old['native'])==len(old['created'])==len(old['requests'])==1 and not old['downloads']and not z['audit']['writes']and all(max(e['at']for e in x['native']['events'])<=z['completedAt']for x in old['native'])
 for z in blob:
  for x in z['native']:assert x['extra']==extra_proof(x['native'],extras,x['creation']['type'],x['creation']['bytes'],x['typed'],True,x['kind']=='native-download-aborted')
 faviconIDs,autoIDs,iconPW=favicon_proof(b,R,S,nativeAll,bindings,extras,root)
 reads=all_native_body_reads(b,nativeAll,bindings)
 def cross_body(n,body,completed=None):
  x=reads[(n['page'],n['id'])];assert x['bodyFile']==body['bodyFile'] and (completed is None or x['returnedAt']<=completed)
 for x in mainReceipts.values():cross_body(x['native'],x,x['completedAt'])
 for z in receipts:
  for x in z['matched']:cross_body(x['native'],x,z['completedAt'])
 for z in blob:
  for x in z['native']:
   if 'finished'in x['native']:cross_body(x['native'],x)
 for z in read(b/'native-favicon-receipts.json'):
  for x in z['native']:cross_body(x['native'],x,x['serverTimeBounds'][1])
 ordinaryNative,ordinaryPW=ordinary_proof(b,R,S,F,nativeAll,bindings,extras,reads,autoIDs,mainReceipts,receipts,blob);assert iconPW<=ordinaryPW
 summary=[g for g in read(b/'groups.json')if g['group']=='actual-native-requestfinished-and-body-outside-handler'];assert len(summary)==1 and summary[0]=={'group':'actual-native-requestfinished-and-body-outside-handler','localRequests':sum(x['url'].startswith('http')for x in R.values()),'localResponses':sum(x['url'].startswith('http')for x in S.values()),'ordinaryNative':len(ordinaryNative),'ordinaryPW':len(ordinaryPW),'autoIcons':len(autoIDs),'nativeAll':sum(len(x)for x in nativeAll.values()),'nativeBodies':len(reads)}
 for receipt in read(b/'native-only-flush.json'):
  dc=(receipt['page'],receipt['document']);ids={n['id']for n in nativeAll[dc[0]].values()if n['document']==dc[1]and (dc[0],n['id'])in faviconIDs};snap=receipt['final']['snapshot'];seen=snap['faviconIDs'];assert len(seen)==len(set(seen))and not snap['faviconPending']and(set(seen)==ids if receipt['phase']=='final'else set(seen)<=ids)
 assert {(page,n['id'])for page,rows in nativeAll.items()for n in rows.values()if not n['start']['request']['url'].startswith('blob:')}=={(z['page'],x['native']['id'])for z in receipts for x in z['matched']}|{(z['page'],z['mainRequestId'])for z in bindings.values()}|autoIDs|ordinaryNative
 model_server_proof(b,case,receipts,nativeAll,R,S,bindings)
 if case=='integrity':poison_exact((b/'native-bodies'/str(MODEL_SHA+'.bin')).read_bytes(),(b/'native-bodies'/str(POISON_SHA+'.bin')).read_bytes())
 provenance=read(b/'native-provenance.json');assert provenance
 for z in provenance:
  dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs) and {x['path']for x in z['sources']}==set(SOURCES)and len(z['sources'])==len(SOURCES)
  for a in z['sources']:
   assert a['sameOriginalResponse']and a['sameNativeBuffer']and a['nativeResolved']and a['delivered']and a['bodyCalls']==1 and a['bodyArgs']==0 and a['responseAt']<=a['bodyCalledAt']<=a['nativeResolvedAt']<=a['nativeHashAt']<=a['deliveredAt'] and a['appDigestHex']==a['nativeSHA256']and len(a['appDigestCalls'])==1 and a['appDigestCalls'][0]['sameBuffer']and a['appDigestCalls'][0]['algorithm']=='SHA-256'and a['appDigestCalls'][0]['delivered']and a['appDigestCalls'][0]['at']>=a['deliveredAt']
   size,want,mime=spec(a['path'],z['valid']);assert a['nativeSHA256']==want and a['nativeBytes']==size and any((r['page'],r['document'])==dc and any(x['kind']=='direct-string-candidate'and x['path']==a['path']and x['sha256']==want and x['typed']==typed_values({},a['responseHeaders'],mime,size)for x in r['matched'])for r in receipts)
  good=z['valid']
  modules=[m for m in z['blobs']if m['type']=='text/javascript'];assert len(modules)==(1 if good else 0)
  if good:
   m=modules[0];solver_blob_local(m,z,read(root/'actual-compiled-locator.json'));assert m['sha256']==SOLVER_SHA and m['bytes']==1756 and m['revokedAt']is not None and any((r['page'],r['document'])==dc and any(x['kind']=='solver-module'and x['creation']['url']==m['url']for x in r['requests'])for r in blob)
 assert sorted(x['file']for z in blob for x in z['downloads'])==sorted(x['file']for x in downloads)
 flush_roster(req,read(b/'native-only-flush.json'),read(b/'groups.json'),case,receipts,blob,nativeAll,reads,ordinaryNative)
 return len(R),len(receipts),len(ids)
def expected_documents(case):
 roster={'normal':(2,),'early':(1,1,1,1,1,1),'authority':(1,1,1),'shared':(1,),'consent':(1,1,1,1,1,1,1),'gl':(1,1),'visual':(1,),'pointer':(1,),'narrow':(1,1,1),'integrity':(1,1),'lifecycle':(3,2)}[case]
 return {(f'page-{i}',j)for i,n in enumerate(roster,1)for j in range(1,n+1)}
def flush_roster(req,receipts,groups,case,sources,blobs,native,reads,ordinaryNative):
 docs={(x['page'],x['document'])for x in req};assert docs==expected_documents(case)
 final=[(x['page'],x['document'])for x in receipts if x['phase']=='final'];assert len(final)==len(set(final))and set(final)==docs
 preliminary=[(x['page'],x['document'],x['reason'])for x in receipts if x['phase']=='preliminary'];assert preliminary=={'lifecycle':[('page-2',2,'pending-home-before-successor')]}.get(case,[])
 assert [x['ordinal']for x in receipts]==list(range(1,len(receipts)+1));names=[];seenFinal=set()
 for z in receipts:
  dc=(z['page'],z['document']);assert dc in docs and dc not in seenFinal and z['phase']in ['preliminary','final'];f=z['final'];assert f['stableCompleteRounds']==2 and len(z['rounds'])>=2
  if z['phase']=='final':
   reason='first-before-departure'if case=='lifecycle'and dc==('page-1',1)else'last-inert-close'if case=='authority'and dc==('page-3',1)else'ordinary-completion';assert z['reason']==reason;seenFinal.add(dc)
  name='actual-native-only-flush-'+z['phase']+'-'+z['reason']+'-'+z['page']+'-document-'+str(z['document']);assert z['group']==name;names.append(name)
  assert len([g for g in groups if g['group']==name and g['receipt']==z])==1
  last=z['rounds'][-2:];assert all(x['before']==x['after']==f['snapshot']and x['task']['readyState']=='complete'and x['bodyIDs']==f['bodyIDs']and x['nativeBodyIDs']==f['nativeBodyIDs']and x['ordinaryIDs']==f['ordinaryIDs']for x in last)and last[0]['task']['at']<last[1]['task']['at']
  assert last[0]['task']['resourceEntries']==last[1]['task']['resourceEntries'];d={x['id']for x in req if (x['page'],x['document'])==dc};ids=set(f['snapshot']['requested']);assert ids==set(f['snapshot']['responseIDs'])==set(f['snapshot']['finishedIDs'])==set(f['bodyIDs'])and not f['snapshot']['pending']and not f['snapshot']['failed']and not f['snapshot'].get('faviconPending')and not f['snapshot']['nativePending']and not f['snapshot']['nativeFailures']and not f['snapshot']['nativeCache']and (ids==d if z['phase']=='final'else ids<=d)
  assert len(f['snapshot']['requested'])==len(ids) and f['task']==last[-1]['task']and f['blobReceipts']==1 and len([x for x in blobs if (x['page'],x['document'])==dc])==1
  observedNative=set(f['snapshot']['nativeIDs']);allNative={r['id']for r in native[dc[0]].values()if r['document']==dc[1]};allBody={i for p,i in reads if p==dc[0]and reads[(p,i)]['document']==dc[1]};allOrd={i for p,i in ordinaryNative if p==dc[0]and native[p][i]['document']==dc[1]}
  assert len(observedNative)==len(f['snapshot']['nativeIDs']) and (observedNative==allNative if z['phase']=='final'else observedNative<=allNative)and set(f['nativeBodyIDs'])==observedNative&allBody and set(f['ordinaryIDs'])==observedNative&allOrd
  if z['phase']=='final':assert f['sourceReceipts']==[x['label']for x in sources if (x['page'],x['document'])==dc]
 assert len(names)==len(set(names))and {a['group']for a in groups if a['group'].startswith('actual-native-only-flush-')}==set(names)
 return len(final)
def group_roster(groups,case,locator):
 names=[x['group']for x in groups];c=collections.Counter(names);assert len(names)==len(c)and all(c[x]==1 for x in REQUIRED[case])and c['actual-native-requestfinished-and-body-outside-handler']==1
 standards=[ROUTE,*SOURCES,'/scripts/viewer-theme.js',locator,'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment/10-15/passive-session.mjs','/equipment/10-15/board.webp','/equipment/10-15/station.webp'];assert {n for n in names if n.startswith('standard-http-')}=={'standard-http-'+p for p in standards}
 dynamic=[(i,n)for i,n in enumerate(names)if n.startswith('healthy-original-shared-')];assert len(dynamic)=={'shared':1,'gl':2}.get(case,0)and all(n=='healthy-original-shared-'+str(i)for i,n in dynamic)
 allowed=set(REQUIRED[case])|{'actual-native-requestfinished-and-body-outside-handler'}|{'standard-http-'+p for p in standards}|{n for _,n in dynamic}|{n for n in names if n.startswith('actual-native-only-flush-')};assert set(names)==allowed
 return {x['group']:x for x in groups}

def technical_publisher(root):
 q=root/'technical-css-proof';raw=(q/'raw.css').read_bytes();theme=(q/'theme.css').read_bytes();prefix=(q/'alias-prefix.css').read_bytes();served=(q/'served.css').read_bytes();expected=(q/'expected.css').read_bytes();receipt=read(q/'receipt.json');ledger=(root/'technical-publication.json').read_bytes()
 assert (len(raw),SHA(raw))==(5799,'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79') and (len(theme),SHA(theme))==(1496,'8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b')
 text=theme.decode('utf-8','strict');rules=[]
 for selector,count in [(':root',24),('html[data-theme="dark"]',7)]:
  anchor=selector+' {';assert text.count(anchor)==1;body=text.split(anchor,1)[1].split(chr(10)+'}',1)[0];lines=[v for v in body.splitlines()if v.startswith('  --')];assert len(lines)==count and all(v.endswith(';')and ': 'in v for v in lines);vals=[v.replace('  --','  --bts-site-',1).replace('var(--','var(--bts-site-')for v in lines];rules.append(anchor+chr(10)+chr(10).join(vals)+chr(10)+'}')
 computed=(chr(10).join(rules)+chr(10)).encode('utf-8');assert computed==prefix and (len(prefix),SHA(prefix))==(1234,'9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811')and prefix+raw==expected==served and (len(served),SHA(served))==(7033,TECH_SHA)and json.loads(ledger)[TECH_PATH]==TECH_SHA
 assert receipt=={'scope':'actual standard build served alias CSS, independent raw source prefix, not native browser request','publisherSHA':'98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b','viewerPublisherSHA':'390ef71db009f067d78d48935f5c2dbbf4b027dc3dacd00c16db50d463d22a29','rawSHA':SHA(raw),'themeSHA':SHA(theme),'prefixSHA':SHA(prefix),'servedSHA':SHA(served),'ledgerSHA':SHA(ledger)}
 return True

def direct_reference(root,b,G):
 technical_publisher(root)
 sourcePins={TECH_PATH:(7033,TECH_SHA),**{p:(v[0],v[1])for p,v in SOURCES.items()},**{'/scripts/viewer-theme.js': (4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'), '/equipment/10-15/board.webp': (7832, '2b776d7c6d505813f4217a1fc3f44c0da4c8badf0035f89ffa20d80338bd785b'), '/equipment/10-15/station.webp': (7408, '2389dcdad4a86ead2eb27bd9550c40437a41bc9e73b956d41bce0fb6e1d6aa4b'), '/equipment/10-15/passive-session.mjs': (10008, '65e3d5b00750a5b19cc046eacf1151a88807051766fbf9ee99e2c5f6a9964959')}}
 for path,(size,sha)in sourcePins.items():
  r=G['standard-http-'+path];assert r['path']==path and r['requestedURL']==r['url'] and urllib.parse.urlparse(r['url']).path==path and r['method']=='GET'and r['status']==200 and r['bytes']==size and r['sha256']==sha
  mime,_=route_type(r['url'],r['utf8']);assert r['typed']==typed_values(r['requestHeaders'],r['headers'],mime,size)
 locator=read(root/'actual-compiled-locator.json');r=G['standard-http-'+locator['path']];assert r['sha256']==locator['sha256']and r['bytes']==locator['bytes'] and r['status']==200
 # Reparse exact native emitted JS body from the independently verified HTTP roster.
 body=b/'native-bodies'/(locator['sha256']+'.bin');assert body.is_file() and len(body.read_bytes())==locator['bytes'] and SHA(body.read_bytes())==locator['sha256']
 with tempfile.TemporaryDirectory()as td:
  target=pathlib.Path(td)/locator['path'].lstrip('/');assert target.parent==pathlib.Path(td)/'_astro' and target.suffix=='.js';target.parent.mkdir();target.write_bytes(body.read_bytes())
  replay=json.loads(subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('locate-source.mjs')),td],timeout=30));assert replay==locator

def source_test_log(text):
 # Exact unique TAP summaries from the current approved 25-test source; do
 # not let a stale, duplicate, Boolean or fractional count stand in.
 for label,expected in [('tests',25),('pass',25),('fail',0)]:
  assert re.findall(r'^# '+label+r' (.*)$',text,re.M)==[str(expected)]
def raw_proof(p,b):
 raw=read(b/'raws.json');a=p/'actual-node22.json';z=p/'actual-node24.json';assert a.read_bytes()==z.read_bytes();v=read(a);assert len(v)==len(raw)>0
 for x,y in zip(raw,v):
  assert x['name']==y['name']and x['kind']==y['kind']
  if x['kind']=='corrupt':assert x['raw']is None and x['rawMalformed']==MARKER and y['marker']==MARKER and y['utf16SHA256']==SHA(b''.join(k.to_bytes(2,'little')for k in UNITS))
  else:
   assert x['raw']==y['raw']
   if y['raw']is not None:assert SHA(y['raw'].encode())==y['sha256']and base64.b64decode(y['utf16LE'])==y['raw'].encode('utf-16-le')and json.loads(y['raw'])['checkpoint']==y['state']
 seed=p/'node22-seeds.json';assert seed.read_bytes()==(p/'node24-seeds.json').read_bytes() and SHA(seed.read_bytes())=='ee7ceaf6dccacfa61f47caa65643eb494d73022222ddf1fb95dd1c7541225e6a'
 for n in ['node22-tests.log','node24-tests.log']:
  source_test_log((p/n).read_text())
 return len(raw),read(seed)

def early(G,seed):
 A=seed['fixtures']['round']['raw'];B=seed['fixtures']['both']['raw']
 for name,expected in [('remove',None),('clear-A',A),('B-A',A)]:
  w=G['early-native-preflight-exact-body-'+name];assert w['native']['mainReceipt']['completedAt']<=w['native']['completedAt']<=w['peerSetupStartedAt']<=w['peerStartedAt']<=w['peerFinishedAt'];a=w['before'];pending=w['pending'];final=w['after'];m=next(x for x in final['sources']if x['path']==MODEL);assert_neutral(pending);assert_neutral(final);assert a['raw']==A and w['peer']['distinct']and w['peer']['rows'][-1]['rawAfter']==expected and w['lease']['distinct']and w['lease']['acquired'] and pending['raw']==final['raw']==expected
  assert pending['reads']==final['reads']==w['inert']['reads']and not pending['writes']and not final['writes']and not final['leases']and final['contexts']==final['draws']==0 and m['sameNativeBuffer']and m['nativeSHA256']==MODEL_SHA and m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']and not m['appDigestCalls']and 'appDigestHex'not in m and not any(x['type']=='text/javascript'for x in final['blobs'])
  assert any(x['isTrusted']and x['area']=='local'and (x['key']==KEY or x['key']is None)for x in pending['storageEvents'])
 for how in ['read','accessor']:
  z=G['initial-exact-'+how+'-denial-before-source'];a=z['audit'];f=z['final'];assert_neutral(a);assert a['raw']==f['raw']==A and not a['sources']and not f['sources']and not a['writes']and not a['leases']and a['contexts']==a['draws']==0 and z['native']['denied']and len(z['native']['matched'])==0 and z['lease']['acquired']
  assert a['reads']==f['reads']==(1 if how=='read'else 0)
 r=G['early-benign-blank-native-peer-readonly'];assert r['native']['mainReceipt']['completedAt']<=r['native']['completedAt']<=r['peerSetupStartedAt']<=r['peerStartedAt']<=r['peerFinishedAt'];assert r['peer']['distinct']and r['peer']['acquired']and r['before']['raw']is None and r['audit']['raw']is None and r['audit']['dom']['authority']=='false'and not r['audit']['writes']

def authority(G,seed):
 A=seed['fixtures']['round']['raw']
 for name in ['B-A','clear-A']:
  g=G['captured-'+name];rows=g['orderedEvent'];pre=rows[0];assert [x['phase']for x in rows]==['capture-before-source','capture-after-source','noncapture-after-theme']
  assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in rows)
  for x in rows[1:]:assert_neutral(x)
  f=g['final'];assert_neutral(f);assert f['raw']==A and f['reads']==pre['reads']and f['draws']==pre['draws']and not f['writes']and g['lease']['distinct']and g['lease']['acquired'] and g['peer']['rows'][-1]['rawAfter']==A
 g=G['retired-native-theme-no-rearm'];assert_neutral(g['before']);assert_neutral(g['after']);assert all(g['before'][k]==g['after'][k]for k in ['reads','draws','writes','raw','timers'])
 g=G['healthy-deferred-theme-native-task'];assert g['before']['raw']==g['after']['raw']and g['after']['dom']['authority']=='true' and any(x['deliveries']==1 and x['after']and x['error']is None for x in g['timers'])

def shared(G,case,seed):
 name='actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write';g=G[name];c=g['callback'];b,a=c['before'],c['after'];assert b['dom']['authority']=='true'and a['dom']['authority']=='false'and a['draws']==b['draws']and a['writes']==b['writes']and a['storageCount']==b['storageCount']and a['raw']==b['raw']and not a['dom']['canvas']['ready']and c['error']is None
 if case=='shared':assert a['reads']>b['reads'] and c['adversary']['peer']['rows'][0]['rawAfter']==seed['fixtures']['both']['raw'];assert_neutral(g['after'])
 else:assert a['reads']==b['reads']and a['nativeLoss']==b['nativeLoss']==0 and c['adversary']['actualLost'] and g['quota']['next']=='QuotaExceededError';assert_neutral(g['audit']);assert_neutral(G['true-native-restored-withdrawn']['audit']);assert not G['true-native-restored-withdrawn']['audit']['dom']['contextLost']

def consent(b,G,seed):
 A,B,C=[seed['fixtures'][k]['raw']for k in ['round','both','square']]
 for name in ['invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale']:
  g=G[name];r=g['file'];data=(b/r['input']).read_bytes();assert len(data)==r['bytes']and SHA(data)==r['sha256']and len(r['native'])==2 and len(r['app'])==1 and [x['type']for x in r['native']]==['input','change']and all(x['trusted']and x['sha256']==r['sha256']and x['bytes']==r['bytes']for x in r['native'])and r['native'][0]['fileIdentity']==r['native'][1]['fileIdentity']==r['app'][0]['fileIdentity'] and len(r['clicks'])==1 and r['clicks'][0]['trusted']
  if name=='actual-trusted-file-affirm':assert g['audit']['raw']==B and len(g['audit']['writes'])==1 and any(x['trusted']and x['id']=='am-affirm'for x in g['audit']['events'])
  elif 'stale' in name:assert_neutral(g['audit']);assert g['audit']['raw']==C and not g['audit']['writes']
  else:assert g['audit']['raw']==A and not g['audit']['writes']and not g['audit']['dom']['dialog']
 f=read(b/'forensic-pre-repair.json');expected=b''.join(x.to_bytes(2,'little')for x in UNITS);assert (b/f['exactDownload']['file']).read_bytes()==expected
 for x in ['before','afterDownload','preRepair']:assert f[x]['raw']is None and f[x]['rawMalformed']==MARKER and f[x]['units']==UNITS and not f[x]['writes']
 assert G['exact-UTF16-forensic-repair']['audit']['raw']==seed['fixtures']['blank']['raw']and len(G['exact-UTF16-forensic-repair']['audit']['writes'])==1
 z=G['actual-cap127-128-seal-reserve']['audit'];assert z['raw']==seed['fixtures']['cap']['raw']and len(z['writes'])==1 and json.loads(z['raw'])['checkpoint']['sealed']is True
 for action,key in [('reset','actual-origin-quota-shrink-commit'),('remove','actual-origin-quota-no-commit')]:
  z=G[key];assert quota_replay(z,A,action);prefix='quota-'+action
  assert read(b/(prefix+'-fill.json'))=={k:z[k]for k in ['initial','quota','fillHostBefore','fillHostAfter']} and read(b/(prefix+'-preaction.json'))=={k:z[k]for k in ['initial','quota','fillHostBefore','fillHostAfter','before','beforeNative']}
  assert read(b/(prefix+'-immediate.json'))=={k:v for k,v in z.items()if k not in ['group','afterNative']} and read(b/(prefix+'-complete.json'))=={k:v for k,v in z.items()if k!='group'}
  for a in [z['initial'],z['before'],z['audit']]:assert_document(b,a)
  dc=(z['before']['page'],z['before']['document']);pre=[v for v in read(b/'native-pre-action-blobs.json')if (v['page'],v['document'])==dc];assert len(pre)==1;pre=pre[0];r=pre['audit'];n=pre['hostNative']
  prior=n['receipt'];assert type(r['document'])is int and all(type(r['attachment'][k])is int and r['attachment'][k]==1 for k in ['count','contextCount']) and all(type(prior['attachment'][k])is int and prior['attachment'][k]==1 for k in ['count','contextCount']) and prior['attachment']['rendererCanvas']is prior['attachment']['contextCanvas']is True and all(number(v)for v in [r['timeOrigin'],r['observedTime'],r['hostObservedAt'],prior['at'],prior['timeOrigin']]) and (r['url'],r['timeOrigin'])==(prior['url'],prior['timeOrigin'])==(z['initial']['url'],z['initial']['timeOrigin']) and r['observedTime']<=prior['at']<=z['initial']['observedTime'] and all(r['dom']['values'][k]==x for k,x in {'round':'R-TEAL','square':'Empty','revision':'2','sequence':'1 / 128','lease-label':'Exclusive virtual writer'}.items())
  assert r['raw']==A and not r['writes'] and r['sources']==z['initial']['sources'] and r['leases']==z['initial']['leases'] and n['receipt']['locks']==z['beforeNative']['receipt']['locks'] and pre['completedAt']<=n['hostBefore']<=n['hostAfter']<=z['initial']['hostObservedAt']
  assert len([v for v in read(b/'named-source-native-receipts.json')if (v['page'],v['document'])==dc and v['valid']is True and v['held']is False and v['denied']is False])==1
 r=[v for v in read(b/'raws.json')if v['name'].startswith('quota-')];assert r==[{'name':'quota-reset-committed','kind':'canonical','raw':G['actual-origin-quota-shrink-commit']['audit']['raw']},{'name':'quota-prior-A','kind':'canonical','raw':A},{'name':'quota-remove-attempt-not-committed','kind':'canonical','raw':G['actual-origin-quota-no-commit']['audit']['writes'][0]['raw']}]
 assert G['actual-origin-quota-shrink-commit']['audit']['timeOrigin']!=G['actual-origin-quota-no-commit']['audit']['timeOrigin']

def quota_native_replay(q,A,initial,before):
 assert set(q)=={'maxChars','actualChars','last','next','raw','native'} and type(q['maxChars'])is type(q['actualChars'])is int and 0<q['maxChars']==q['actualChars']<12000000 and q['raw']==A and q['last']==q['next']=='QuotaExceededError'
 n=q['native'];peer=n['peer'];u=urllib.parse.urlsplit(initial['url']);origin=u.scheme+'://'+u.netloc
 assert set(n)=={'url','timeOrigin','startedAt','peer','rows','readback','stationRead','finishedAt'} and (n['url'],n['timeOrigin'])==(initial['url'],initial['timeOrigin'])
 literal={'iframeID':'qa-am-peer','iframeTag':'IFRAME','iframeSrc':'about:blank','peerURL':'about:blank','parentOrigin':origin,'peerOrigin':origin,'setNative':'function setItem() { [native code] }','getNative':'function getItem() { [native code] }'};flags=['iframeConnected','iframeOwner','iframeContentWindow','iframeContentDocument','distinctWindow','distinctDocument','parentWindow','peerDocumentWindow','storageDistinct','storageOwnPrototype','setOwnMethod','getOwnMethod']
 assert set(peer)==set(literal)|set(flags)|{'peerTimeOrigin'} and all(peer[k]==v for k,v in literal.items()) and all(peer[k]is True for k in flags)
 assert all(number(x)for x in [initial['timeOrigin'],n['timeOrigin'],initial['observedTime'],before['observedTime'],peer['peerTimeOrigin'],n['startedAt'],n['finishedAt']]) and initial['timeOrigin']<=peer['peerTimeOrigin'] and initial['observedTime']<=n['startedAt']<=n['finishedAt']<=before['observedTime']
 # Independently bind peer's native epoch to the already observed
 # parent document epoch plus its earliest fill timestamp, without tolerance.
 upper=initial['timeOrigin']+n['startedAt'];assert number(upper) and peer['peerTimeOrigin']<=upper
 lo,hi=0,12000000;prior=n['startedAt'];last=None;rows=n['rows'];assert type(rows)is list and len(rows)>=3
 for i,r in enumerate(rows,1):
  assert set(r)=={'ordinal','phase','key','chars','at','finishedAt','error','returnedUndefined'} and type(r['ordinal'])is type(r['chars'])is int and (r['ordinal'],r['key'])==(i,'qa-am-padding') and number(r['at'])and number(r['finishedAt'])and prior<=r['at']<=r['finishedAt'];prior=r['finishedAt']
  if i<len(rows)-1:
   assert r['phase']=='search'and lo<hi and r['chars']==(lo+hi+1)//2
   if r['error'] is None:assert r['returnedUndefined']is True;lo=r['chars']
   else:assert r['error']=='QuotaExceededError'and r['returnedUndefined']is None;last=r['error'];hi=r['chars']-1
  elif i==len(rows)-1:assert lo==hi==q['maxChars'] and last==q['last'] and (r['phase'],r['chars'],r['error'])==('final',lo,None) and r['returnedUndefined']is True
  else:assert (r['phase'],r['chars'],r['error'])==('plus-one',lo+1,q['next']) and r['returnedUndefined']is None
 x,y=n['readback'],n['stationRead'];assert set(x)=={'key','at','finishedAt','chars','exactQ'}and x['key']=='qa-am-padding'and type(x['chars'])is int and x['chars']==lo and x['exactQ']is True and set(y)=={'key','at','finishedAt','raw'}and y['key']==KEY and y['raw']==A
 assert all(number(t)for t in [x['at'],x['finishedAt'],y['at'],y['finishedAt']]) and prior<=x['at']<=x['finishedAt']<=y['at']<=y['finishedAt']<=n['finishedAt']
 return True

def quota_replay(z,A,action):
 # Independent exact original A and canonical dry transition.  A storage
 # setter attempt is not an acknowledged write when its native call throws.
 assert action in ('reset','remove') and (len(A.encode('utf-16-le'))//2,SHA(A.encode()))==(804,'729e80acff5da7b318711090f009b3eaf80ff91faac748210dae53db26ed7d01')
 shrink=action=='reset';q=z['quota'];initial=z['initial'];p=z['before'];a=z['audit'];doc=(('page-6'if shrink else'page-7'),1,p['url'],p['timeOrigin'])
 assert quota_native_replay(q,A,initial,p)
 for v in (initial,p,a):
  assert type(v['document'])is int and all(type(v['attachment'][k])is int for k in ['count','contextCount']) and (v['page'],v['document'],v['url'],v['timeOrigin'])==doc and all(number(v[k])for k in ['timeOrigin','observedTime','hostObservedAt']) and type(v['reads'])is type(v['draws'])is int and v['reads']>=0 and v['draws']>0
  d=v['dom'];assert d['authority']==d['graphics']=='true' and d['phase']=='ready' and d['asset']=='direct' and d['view']=='whole' and d['dialog']is d['contextLost']is False and v['attachment']=={'count':1,'contextCount':1}
  assert len(v['sources'])==len(SOURCES) and {x['path']for x in v['sources']}==set(SOURCES) and all(x['nativeSHA256']==x['appDigestHex']==SOURCES[x['path']][1]and x['delivered']is True for x in v['sources'])
  assert v['leases']==initial['leases'] and any(x['kind']=='delivery'and x['name']==KEY for x in v['leases']) and not any(x['kind']=='returned'for x in v['leases'])
 assert initial['raw']==p['raw']==A and not initial['writes'] and not p['writes'] and initial['sources']==p['sources']==a['sources'] and initial['blobs']==p['blobs']==a['blobs']
 native=[z['beforeNative'],z['afterNative']]
 for v,n in zip([p,a],native):
  r=n['receipt'];assert (r['url'],r['timeOrigin'])==doc[2:] and r['nativeLost']is False and all(type(r['attachment'][k])is int for k in ['count','contextCount']) and r['attachment']['rendererCanvas']is r['attachment']['contextCanvas']is True and r['attachment']=={'count':1,'contextCount':1,'rendererCanvas':True,'contextCanvas':True}
  cv=r['canvas'];assert cv['id']=='am-model'and cv['connected']is cv['ownerDocument']is True and cv['bitmap']==v['dom']['canvas']['bitmap']
  h=r['locks']['held'];assert len(h)==1 and not r['locks']['pending'] and h[0]['name']==KEY and h[0]['mode']=='exclusive'and type(h[0]['clientId'])is str and h[0]['clientId']
  assert all(number(x)for x in [n['hostBefore'],n['hostAfter'],r['at'],r['timeOrigin']]) and v['hostObservedAt']<=n['hostBefore']<=n['hostAfter'] and v['observedTime']<=r['at']
 n,m=native;assert n['receipt']['locks']==m['receipt']['locks'];assert all(number(z[k])for k in ['fillHostBefore','fillHostAfter','actionHostBefore','actionHostAfter'])
 assert initial['hostObservedAt']<=z['fillHostBefore']<=z['fillHostAfter']<=p['hostObservedAt']<=n['hostBefore']<=n['hostAfter']<=z['actionHostBefore']<=z['actionHostAfter']<=a['hostObservedAt']<=m['hostBefore']<=m['hostAfter']
 assert a['events'][:len(p['events'])]==p['events'];events=[e for e in a['events'][len(p['events']):]if e['type']=='click'and e['trusted']is True];assert len(events)==1;event=events[0]
 assert (event['target'],event['id'],event['targetTag'],event['action'],event['url'],event['timeOrigin'])==('am-'+action,'am-'+action,'BUTTON',action,*doc[2:]) and event['targetConnected']is event['targetIsOriginalAction']is event['ownerDocument']is event['currentWindow']is True and event['nativeLost']is False
 assert len(a['writes'])==1;w=a['writes'][0];assert set(w)=={'raw','at','error'}
 target=w['raw'];assert (len(target.encode('utf-16-le'))//2,SHA(target.encode()))==((764,'a9d46a3148e1ce3119ec7a88ef5c040cfc66989c2b731234fb4850d3dc9db08f')if shrink else(903,'1ad1e4294ca2bcf1bf973543faa5b9bf0aca235557b48bc1423aff46fdfced7e'))
 assert json.loads(target)['events']==json.loads(A)['events']+[{'action':action,'value':None}] and number(event['at']) and number(event['timeOrigin']) and number(w['at']) and initial['observedTime']<=q['native']['startedAt']<=q['native']['finishedAt']<=p['observedTime']<=n['receipt']['at']<=event['at']<=w['at']<=a['observedTime']<=m['receipt']['at'] and initial['reads']<=p['reads']<=a['reads'] and initial['draws']<=p['draws']<=a['draws']
 assert all(v['dom']['values'][k]==x for v in [initial,p] for k,x in {'round':'R-TEAL','square':'Empty','revision':'2','sequence':'1 / 128','lease-label':'Exclusive virtual writer'}.items()) and a['dom']['values']['lease-label']=='Exclusive virtual writer'
 if shrink:assert w['error']is None and a['raw']==target and a['dom']['values']['round']==a['dom']['values']['square']=='Empty' and a['dom']['values']['revision']=='1' and a['dom']['values']['sequence']=='2 / 128' and a['dom']['status']=='Dry board only: Original empty board restored in journal.'
 else:assert w['error']=='QuotaExceededError' and a['raw']==A and a['dom']['values']==p['dom']['values'] and a['dom']['status']=='Storage write refused; prior bytes retained.'
 return True

def assert_document(b,a):
 pre=read(b/'native-pre-action-blobs.json')
 candidates=[x for x in pre if (x['page'],x['document'])==(a['page'],a['document'])]
 assert len(candidates)==1;z=candidates[0]['audit']
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(z['page'],z['document'],z['url'],z['timeOrigin']) and (a['url'],a['timeOrigin'])==(candidates[0]['blob']['binding']['url'],z['timeOrigin'])
def pagehide_pair(receipt,raw,prior=None):
 assert receipt['before'] and receipt['after'];before,after=receipt['before'][-1],receipt['after'][-1]
 for e in [before,after]:
  assert e['trusted']is True and e['currentWindow']is True and e['target']in ['Window','Document'] and e['targetTag']is None and e['ownerDocument']is False
 assert before['target']==after['target'] and before['url']==after['url'] and urllib.parse.urlparse(before['url']).path==ROUTE and before['timeOrigin']==after['timeOrigin'] and type(before['timeOrigin'])in (int,float) and math.isfinite(before['timeOrigin']) and before['at']<=after['at'] and before['raw']==after['raw']==raw and not after['writes']
 if prior is not None:assert (before['url'],before['timeOrigin'],raw)==(prior['url'],prior['timeOrigin'],prior['raw'])
 return before,after
def reentry_pagehide(b,z):
 # Join the already-read departing owner audit and actual reentry audit to
 # their individually verified, current native source/Blob pre-action records.
 # The intermediate ordinary home navigation is separately replayed by the
 # existing whole-document native transport proof; no extra browser read.
 a,c=z['before'],z['audit']
 assert a['page']==c['page'] and a['url']==c['url'] and urllib.parse.urlparse(a['url']).path==ROUTE and type(a['document'])is type(c['document'])is int and c['document']==a['document']+2
 assert type(a['timeOrigin'])in (int,float) and type(c['timeOrigin'])in (int,float) and math.isfinite(a['timeOrigin']) and math.isfinite(c['timeOrigin']) and c['timeOrigin']>a['timeOrigin']
 assert a['raw']==c['raw'] and not a['writes'] and not c['writes']
 pre=read(b/'native-pre-action-blobs.json')
 for audit in [a,c]:
  assert_document(b,audit);assert audit['dom']['authority']=='true' and audit['dom']['graphics']=='true' and audit['dom']['phase']in ['ready','sealed'] and audit['contexts']==1 and audit['draws']>0
  record=next(x for x in pre if (x['page'],x['document'])==(audit['page'],audit['document']))
  source=record['audit'];blob=record['blob'];binding=blob['binding']
  assert (binding['page'],binding['document'],binding['url'])==(audit['page'],audit['document'],audit['url']) and source['raw']==audit['raw'] and not source['writes'] and source['dom']['authority']=='true' and source['dom']['graphics']=='true'
  assert len(blob['created'])==len(blob['native'])==len(blob['requests'])==1 and not blob['downloads']
 return pagehide_pair(z['events'],c['raw'],a)

# Actual native screenshots, independent original geometry replay and typed
# phase evidence. No visual/source result follows merely from a group name.
import subprocess
from qa_narrow import source_roster,actual_roster,fonts,glyph

def number(x):return type(x)in (int,float) and math.isfinite(x) and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991

def alignment_clock(x):return type(x)in(int,float)and math.isfinite(x)and x>=0
def alignment_typed(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(alignment_typed(a[k],b[k])for k in a)
 if type(a)is list:return len(a)==len(b)and all(alignment_typed(x,y)for x,y in zip(a,b))
 return a==b
def host_spill(selector,box,v):
 if selector!='#am-host' or box is None:return False
 assert type(box)is dict and set(box)=={'x','y','width','height'} and type(v)is dict and set(v)=={'width','height','client','dpr','scrollX','scrollY'}
 return all(alignment_clock(x)for x in [*box.values(),*v.values()]) and v['dpr']==1 and v['scrollX']==0 and 0<v['client']<=v['width'] and 0<box['width'] and 0<box['height']<=v['height'] and box['x']+box['width']<=v['client'] and 0<box['y']+box['height']-v['height']<=1
def verify_native_host_scroll_result(action):
 o=action['returnObservation'];assert type(o)is dict and set(o)=={'type','sameRealmPrototype','instanceOf','intrinsicThen','brandAccepted','outcome','fulfilledAt','fulfilled'} and o['type']=='object' and o['sameRealmPrototype']is o['instanceOf']is o['brandAccepted']is True and o['intrinsicThen']=='function then() { [native code] }'and o['outcome']=='fulfilled'
 assert alignment_typed(o['fulfilled'],{'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True})
 assert alignment_clock(o['fulfilledAt'])and action['issuedAt']<=action['returnedAt']<=o['fulfilledAt']<=action['settledAt']
 return True
def verify_host_alignment(q,initial_box,initial_view,box,view):
 assert type(q)is dict and set(q)=={'before','action','after'}
 b,e,a=q['before'],q['action'],q['after'];fields={'url','timeOrigin','top','box','viewport','owner','raw','writes','reads','draws','leases','locks','nativeLost','source','at'}
 assert all(type(v)is dict and set(v)in (fields,fields|{'rawMalformed'})for v in [b,a])
 for v in [b,a]:
  source=v['source'];assert type(source)is dict and set(source)=={'authority','phase','graphics','status','values','asset','view','token','slot','controls','dialog','theme','canvas','sources'} and type(source['values'])is dict and type(source['controls'])is list and type(source['sources'])is list and type(source['dialog'])is bool and source['authority']in ['true','false'] and source['graphics']in ['true','false'] and type(source['phase'])is str and type(source['status'])is str and source['theme']in ['light','dark']
  canvas=source['canvas'];assert type(canvas)is dict and set(canvas)=={'hidden','aria','ready','display','visibility','bitmap'} and type(canvas['hidden'])is bool and type(canvas['bitmap'])is list and len(canvas['bitmap'])==2 and all(type(i)is int and i>=0 for i in canvas['bitmap'])
  if 'rawMalformed'in v:assert v['raw']is None and v['rawMalformed']==MARKER
  else:assert v['raw']is None or type(v['raw'])is str
 assert host_spill('#am-host',initial_box,initial_view) and alignment_typed(b['box'],initial_box)and alignment_typed(b['viewport'],initial_view)and alignment_typed(a['box'],box)and alignment_typed(a['viewport'],view)
 assert type(e)is dict and set(e)=={'documentId','url','top','from','requested','to','nativeFunction','returnObservation','issuedAt','returnedAt','settledAt','events'}
 assert b['top']is a['top']is e['top']is True and (b['timeOrigin'],b['url'])==(a['timeOrigin'],a['url'])==(e['documentId'],e['url']) and all(alignment_clock(x)for x in [b['timeOrigin'],a['timeOrigin'],e['documentId'],b['at'],e['issuedAt'],e['returnedAt'],e['settledAt'],a['at']])and b['at']<=e['issuedAt']<=e['returnedAt']<=e['settledAt']<=a['at']
 owner={'id':'am-host','tag':'DIV','sameHost':True,'ownerDocument':True,'connected':True,'sameCanvas':True,'canvasOwner':True,'canvasConnected':True,'canvasChild':True,'sameStation':True,'stationOwner':True,'stationConnected':True,'stationContains':True,'rootScrollOwner':True}
 assert alignment_typed(b['owner'],owner)and alignment_typed(a['owner'],owner)
 assert all(alignment_typed(b.get(k),a.get(k))for k in ['raw','rawMalformed','writes','leases','locks','nativeLost','source']) and 'raw'in b and 'raw'in a and type(b['writes'])is list and type(b['leases'])is list and (b['nativeLost']is None or type(b['nativeLost'])is bool)
 assert b['source']['authority']in ['true','false'] and type(b['locks'])is dict and set(b['locks'])=={'held','pending'}
 for bucket in ['held','pending']:
  assert type(b['locks'][bucket])is list and all(type(v)is dict and set(v)=={'name','mode','clientId'}and v['name']=='bts.equipment.10-15.passive-custody.v1'and v['mode']=='exclusive'and type(v['clientId'])is str and v['clientId']for v in b['locks'][bucket])
 if b['source']['authority']=='true':assert len(b['locks']['held'])==1
 assert all(type(x[k])is int and x[k]>=0 for x in [a,b]for k in ['reads','draws'])and b['reads']<=a['reads']and b['draws']<=a['draws']
 assert e['nativeFunction']=='function scrollTo() { [native code] }' and alignment_typed(e['from'],[initial_view['scrollX'],initial_view['scrollY']])and alignment_typed(e['requested'],[initial_view['scrollX'],initial_view['scrollY']+1])and alignment_typed(e['to'],e['requested'])and alignment_typed(e['to'],[view['scrollX'],view['scrollY']])
 assert verify_native_host_scroll_result(e);events=e['events'];assert type(events)is list and len(events)==1;n=events[0];assert set(n)=={'isTrusted','targetDocument','targetWindow','currentWindow','documentId','scroll','at'} and n['isTrusted']is n['targetDocument']is n['currentWindow']is True and n['targetWindow']is False and n['documentId']==e['documentId']and alignment_clock(n['documentId'])and alignment_typed(n['scroll'],e['to'])and alignment_clock(n['at'])and e['issuedAt']<=n['at']<=e['settledAt']
 assert alignment_typed(view,{**initial_view,'scrollY':initial_view['scrollY']+1})and alignment_typed(box,{**initial_box,'y':initial_box['y']-1})
 assert box['x']>=0 and box['y']>=0 and box['x']+box['width']<=view['client'] and box['y']+box['height']<=view['height']
 return True


def host_source_projection(a):
 d=a['dom'];keys=['authority','phase','graphics','status','values','asset','view','token','slot','controls','dialog','theme']
 return {**{k:d[k]for k in keys},'canvas':{k:d['canvas'][k]for k in ['hidden','aria','ready','display','visibility','bitmap']},'sources':[{k:s.get(k)for k in ['path','nativeSHA256','appDigestHex','nativeResolved','delivered']}for s in a['sources']]}

def host_expected_phase(case,name):
 if case=='early' and name in ['early-remove','early-clear-A','early-B-A']:return 'early-neutral'
 if (case,name) in [('shared','shared-prior'),('authority','B-A-prior'),('authority','clear-A-prior'),('consent','consent-before'),('gl','GL-before')]:return 'healthy'
 if (case,name) in [('shared','shared-neutral'),('authority','B-A-neutral'),('authority','clear-A-neutral'),('authority','retired-theme-neutral'),('consent','consent-stale-neutral'),('gl','GL-neutral')]:return 'neutral'
 raise AssertionError(('Unknown original host image',case,name))

def verify_host_context(q,own,anchor,receipts,case,name,ready=None):
 # Separate actual original case audit and passive native lock/attachment
 # query before the existing alignment. No app getter, draw or geometry claim.
 h=own['context'];a=h['audit'];n=h['native'];b=q['before'];p=host_expected_phase(case,name)
 assert set(h)=={'case','image','phase','audit','native','nativeHostBefore','nativeHostAfter'} and (h['case'],h['image'],h['phase'])==(case,name,p)
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(anchor['page'],anchor['document'],anchor['url'],anchor['timeOrigin'])==(own['page'],own['document'],b['url'],b['timeOrigin']) and (n['url'],n['timeOrigin'])==(a['url'],a['timeOrigin'])
 assert all(alignment_clock(x)for x in [a['observedTime'],anchor['observedTime'],a['hostObservedAt'],anchor['hostObservedAt'],h['nativeHostBefore'],h['nativeHostAfter'],own['hostBefore'],own['hostAfter'],n['at']])and a['observedTime']<=n['at']<=b['at'] and a['hostObservedAt']<=h['nativeHostBefore']<=h['nativeHostAfter']<=own['hostBefore']<=own['hostAfter']
 assert all(alignment_typed(a.get(k),b.get(k))and alignment_typed(a.get(k),anchor.get(k))for k in ['raw','rawMalformed','writes']) and 'raw'in a and 'raw'in anchor
 assert alignment_typed(a['leases'],b['leases']) and alignment_typed(a['attachment'],anchor['attachment'])
 # Retain an actual earlier or later terminal audit without requiring reads
 # or genuine RAF draw counts to remain fixed across the native scroll.
 earlier,later=(anchor,a)if (anchor['observedTime'],anchor['hostObservedAt'])<=(a['observedTime'],a['hostObservedAt'])else(a,anchor)
 assert earlier['hostObservedAt']<=later['hostObservedAt'] and earlier['reads']<=later['reads'] and earlier['draws']<=later['draws'] and alignment_typed(earlier['leases'],later['leases'][:len(earlier['leases'])])
 assert all(type(a[k])is int and a[k]>=0 and a[k]<=b[k]for k in ['reads','draws'])
 projected=host_source_projection(a);other=host_source_projection(anchor)
 assert alignment_typed(projected,b['source'])and alignment_typed({k:v for k,v in projected.items()if k!='theme'},{k:v for k,v in other.items()if k!='theme'})
 assert set(n)=={'url','timeOrigin','at','locks','attachment','viewport','canvas','nativeLost'} and alignment_typed(n['locks'],b['locks'])and alignment_typed(n['viewport'],b['viewport']) and alignment_typed(n['nativeLost'],b['nativeLost']) and alignment_typed(a['dom']['contextLost'],b['nativeLost'])
 att=n['attachment'];count=0 if p=='early-neutral'else 1
 assert alignment_typed(a['attachment'],{'count':count,'contextCount':count}) and a['contexts']==count and alignment_typed(att,{'count':count,'contextCount':count,'rendererCanvas':True if count else None,'contextCanvas':True if count else None})
 cv=n['canvas'];assert set(cv)=={'id','connected','ownerDocument','rect','bitmap'} and cv['id']=='am-model' and cv['connected']is cv['ownerDocument']is True and alignment_typed(cv['bitmap'],projected['canvas']['bitmap'])
 assert set(cv['rect'])=={'x','y','width','height'} and all(alignment_clock(x)for x in cv['rect'].values()) and not n['locks']['pending']
 controls=projected['controls'];assert len(controls)==21 and len({(v['id'],v['asset'],v['view'])for v in controls})==21
 assert [v['asset']for v in controls[:2]]==['direct','history']and [v['view']for v in controls[2:9]]==['whole','front','rear','side','front-left','front-right','board'] and [v['id']for v in controls[9:]]==['am-'+k for k in ['token','slot','place','remove','reset','report','download','seal','file','repair','affirm','cancel']]
 assert all(type(v['disabled'])is bool for v in controls)
 src=projected['sources'];assert len(src)==5 and {v['path']for v in src}==set(SOURCES)
 for x in src:
  path=x['path'];expected=SOURCES[path][1];assert x['nativeSHA256']==expected and x['nativeResolved']is x['delivered']is True and x['appDigestHex']==(None if p=='early-neutral'and path==MODEL else expected)
 assert receipts and all((r['page'],r['document'],r['observerSnapshot']['url'],r['observerSnapshot']['timeOrigin'])==(a['page'],a['document'],a['url'],a['timeOrigin']) and r['binding']['url']==a['url'] and alignment_clock(r['binding']['cdpNavigation']['at']) and r['binding']['cdpNavigation']['at']<=own['hostBefore'] for r in receipts)
 assert any(r['held']is(p=='early-neutral') and r['valid']is True and r['denied']is False and {x['path']for x in r['matched']}==set(SOURCES) and all(x['sha256']==SOURCES[x['path']][1]for x in r['matched'])and r['completedAt']<=h['nativeHostBefore']for r in receipts)
 if p=='healthy':
  assert ready is not None and alignment_typed(ready['audit'],anchor) and (ready['page'],ready['document'])==(a['page'],a['document']);native=ready['hostNative'];assert set(native)=={'receipt','hostBefore','hostAfter'} and all(alignment_clock(x)for x in [native['hostBefore'],native['hostAfter'],native['receipt']['at']])and anchor['hostObservedAt']<=native['hostBefore']<=native['hostAfter']<=h['nativeHostBefore'] and anchor['observedTime']<=native['receipt']['at']<=n['at'] and (native['receipt']['url'],native['receipt']['timeOrigin'])==(a['url'],a['timeOrigin']) and alignment_typed(native['receipt']['locks'],n['locks'])and alignment_typed(native['receipt']['attachment'],n['attachment'])
  assert any(not r['held'] and alignment_typed(r['observerSnapshot']['raw'],anchor['raw']) and alignment_typed(r['observerSnapshot']['writes'],anchor['writes']) and alignment_typed({k:v for k,v in host_source_projection(r['observerSnapshot']).items()if k!='theme'},{k:v for k,v in other.items()if k!='theme'})for r in receipts)
  assert projected['authority']==projected['graphics']=='true' and projected['phase']=='ready' and projected['asset']=='direct'and projected['view']=='whole' and not projected['dialog'] and projected['canvas']['hidden']is False and projected['canvas']['ready']=='true' and projected['canvas']['display']!='none' and projected['canvas']['visibility']=='visible'
  assert cv['rect']==b['box'] and b['nativeLost']is False and a['draws']>0 and len(n['locks']['held'])==1 and any(v['kind']=='delivery'and v['name']==KEY for v in a['leases'])and not any(v['kind']=='returned'for v in a['leases'])
 else:
  assert projected['authority']==projected['graphics']=='false' and projected['phase']=='unknown' and projected['asset']is projected['view']is None and not projected['dialog'] and projected['canvas']['hidden']is True and projected['canvas']['ready']is None and projected['canvas']['display']=='none'and projected['canvas']['aria']=='true'and all(v['disabled']for v in controls)and all(v=='—'for v in projected['values'].values())
  assert not n['locks']['held'] and cv['rect']=={'x':0,'y':0,'width':0,'height':0}
  if p=='early-neutral':assert a['draws']==0 and not a['leases'] and b['nativeLost']is None
  else:assert a['draws']>0 and a['leases'] and a['leases'][-1]['kind']=='returned' and b['nativeLost']is(case=='gl')
 return True

def image_replay(b,z):
 f=digest_file(b,z);encoded=Image.open(f);assert encoded.format=='PNG';im=encoded.convert('RGB');native=b/z['viewportPath'];assert native.is_file() and SHA(native.read_bytes())==z['viewportSHA'];encoded=Image.open(native);assert encoded.format=='PNG';full=encoded.convert('RGB');v=z['viewport'];assert z['afterViewport']==v and v['dpr']==1 and v['scrollX']==0 and full.size==(v['width'],v['height']) and list(im.size)==z['size']
 initial_box=z['initialBox'];initial_view=z['initialViewport']
 if host_spill(z['selector'],initial_box,initial_view):
  path=b/z['alignmentPath'];own=z['alignmentOwner'];assert type(own)is dict and set(own)=={'page','document','hostBefore','hostAfter','context'}and type(own['page'])is str and re.fullmatch(r'page-[1-9][0-9]*',own['page']) and integer(own['document'])and own['document']>0 and alignment_clock(own['hostBefore'])and alignment_clock(own['hostAfter'])and own['hostBefore']<=own['hostAfter']
  assert z['selector']=='#am-host'and path==b/'host-alignments'/(pathlib.Path(z['path']).stem+'.json')and read(path)=={'receipt':z['alignment'],'owner':own};assert verify_host_alignment(z['alignment'],initial_box,initial_view,z['box'],v)
  case=read(b/'result.json')['case'];name=pathlib.Path(z['path']).stem;phase=host_expected_phase(case,name);a=z['alignment']['before'];receipts=[r for r in read(b/'named-source-native-receipts.json')if (r['page'],r['document'])==(own['page'],own['document'])]
  group_rows=read(b/'groups.json');G={r['group']:r for r in group_rows};assert len(G)==len(group_rows);ready=None
  if phase=='healthy':
   rows=[r for r in read(b/'native-pre-action-blobs.json')if (r['page'],r['document'])==(own['page'],own['document'])];assert len(rows)==1;ready=rows[0];anchor=ready['audit'];assert_document(b,anchor);assert a['at']>=anchor['observedTime']
   group,key={('shared','shared-prior'):('actual-original-shared-stale-before-getter','after'),('authority','B-A-prior'):('captured-B-A','after'),('authority','clear-A-prior'):('captured-clear-A','after'),('consent','consent-before'):('actual-stale-open-consent-withdraw','audit'),('gl','GL-before'):('true-pre-event-and-native-loss-no-write','audit')}[(case,name)];terminal=G[group][key];assert alignment_typed(G[group]['pixels']['priorImage'],z) and (terminal['page'],terminal['document'],terminal['url'],terminal['timeOrigin'])==(own['page'],own['document'],a['url'],a['timeOrigin'])and terminal['observedTime']>=z['alignment']['after']['at'] and terminal['hostObservedAt']>=own['hostAfter']
  elif phase=='early-neutral':
   g=G['early-native-preflight-exact-body-'+name.removeprefix('early-')];anchor=g['after'];assert alignment_typed(anchor,own['context']['audit'])and alignment_typed(g['image'],z)
  else:
   group,key={('shared','shared-neutral'):('actual-original-shared-stale-before-getter','after'),('authority','B-A-neutral'):('captured-B-A','after'),('authority','clear-A-neutral'):('captured-clear-A','after'),('authority','retired-theme-neutral'):('retired-native-theme-no-rearm','after'),('consent','consent-stale-neutral'):('actual-stale-open-consent-withdraw','audit'),('gl','GL-neutral'):('true-pre-event-and-native-loss-no-write','audit')}[(case,name)];anchor=G[group][key];assert alignment_typed(G[group]['pixels']['image'],z)
  assert verify_host_context(z['alignment'],own,anchor,receipts,case,name,ready)
 else:assert z['alignment']is z['alignmentPath']is z['alignmentOwner']is None and alignment_typed(initial_box,z['box'])and alignment_typed(initial_view,v)
 if z['selector']:
  a=z['box'];assert a==z['postBox'] and all(type(x)in(int,float)and math.isfinite(x)for x in a.values())and a['width']>0 and a['height']>0 and a['x']>=0 and a['y']>=0 and a['x']+a['width']<=v['client'] and a['y']+a['height']<=v['height'];clip=[math.floor(a['x']),math.floor(a['y']),math.ceil(a['x']+a['width']),math.ceil(a['y']+a['height'])];assert clip==z['clip'] and im.size==(clip[2]-clip[0],clip[3]-clip[1]) and full.crop(tuple(clip)).tobytes()==im.tobytes()
 else:assert z['clip'] is z['box'] is z['postBox'] is None and full.size==im.size and full.tobytes()==im.tobytes()
 return full

def replay_geometry(b,r,a=None):
 path=b/r['input'];assert path.parent==b/'geometry' and SHA(path.read_bytes())==r['sha256'];rows=read(path);assert len(rows)==1;row=rows[0];audit=row['audit'];assert_document(b,audit)
 if a is not None:assert audit==a
 assert number(audit['observedTime'])and number(audit['hostObservedAt'])and number(row['frame']['at'])and row['frame']['at']<=audit['observedTime']
 z=subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('qa-geometry-check.mjs')),str(path)],timeout=120);proof=json.loads(z);assert proof==[r['replay']];return row,proof[0]

def pixel_proof(b,shot,pixels,geom):
 im=image_replay(b,shot);assert shot['selector']=='#am-model';r=shot['box'];assert [r['x'],r['y'],r['width'],r['height']]==[geom['rect'][k]for k in ['x','y','w','h']];corners=[list(im.getpixel((math.floor(r['x']+r['width']*x),math.floor(r['y']+r['height']*y))))for x,y in [(.025,.025),(.025,.975),(.975,.025),(.975,.975)]];bg=collections.Counter(map(tuple,corners)).most_common(1)[0];assert bg[1]>=2 and pixels['corners']==corners and pixels['background']==list(bg[0]);rows=[]
 for x in geom['support']:
  X,Y=math.floor(x['x']),math.floor(x['y']);rgb=list(im.getpixel((X,Y)));rows.append({**x,'pixel':[X,Y],'rgb':rgb,'contrast':max(abs(v-w)for v,w in zip(rgb,bg[0]))})
 assert pixels['samples']==rows and len(rows)>0 and pixels['positive']==sum(x['contrast']>=24 for x in rows)>=min(3,len(rows))

def camera_equal(a,b):return all(a[k]==b[k]for k in ['camera','rect','bitmap','owner','direct','history','scene'])
def projection_equal(a,b):return a['camera']['projection']==b['camera']['projection'] and a['camera']['zoom']==b['camera']['zoom'] and a['bitmap']==b['bitmap']
def same_source(a,b):return all(a[k]==b[k]for k in ['asset','index','uuid','mesh','name','action','value'])
def primary_source(row,geometry,x,y,original):
 points=row['points'];assert type(points)is list and len(points)==1 and type(points[0])is list and len(points[0])==2 and all(type(v)in(int,float)and math.isfinite(v)for v in [x,y,*points[0]]) and points==[[x,y]]
 hits=geometry['hits'];assert type(hits)is list and len(hits)==1;ray=hits[0];assert all(type(ray[k])in(int,float)and math.isfinite(ray[k])for k in ['x','y']) and [ray['x'],ray['y']]==[x,y] and ray['hit'] is not None and same_source(ray['hit'],original)

def visual(b,G):
 count=0;raw=None
 for name in REQUIRED['visual']:
  z=G[name];before,after=z['before'],z['after'];a,g=replay_geometry(b,z['pre'],before);c,h=replay_geometry(b,z['post'],after);assert a['fixed']is c['fixed']is True and camera_equal(g,h)and g['support']==h['support'] and before['raw']==after['raw'] and before['writes']==after['writes'];pixel_proof(b,z['image'],z['pixels'],g);count+=1
  if name.startswith('matched-original-source-'):assert before['raw'] is None and not before['writes'];mode,asset,*view=name.removeprefix('matched-original-source-').split('-');assert before['dom']['theme']==mode and g['asset']==asset and g['view']=='-'.join(view)
  else:
   assert name in ['original-two-seated-dry-markers-dark','original-two-seated-dry-markers-light'] and before['dom']['theme']==name.rsplit('-',1)[1] and json.loads(before['raw'])['checkpoint']['board']['placed']=={'round':'R-TEAL','square':'S-AMBER'};assert all(x['hit'] and x['hit']['index']==x['index']for x in g['projected']if x['index']in [89,90]);raw=before['raw']
 assert count==28 and raw is not None;return count

def event_rows(a,b):
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(b['page'],b['document'],b['url'],b['timeOrigin'])
 for k in ('timeOrigin','observedTime','hostObservedAt'):assert number(a[k]) and number(b[k]) and a[k]<=b[k]
 old=a['events'];assert [e['at']for e in old]==sorted(e['at']for e in old) and all(number(e['at'])and number(e['eventTime'])and e['eventTime']<=e['at']<=a['observedTime']and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin'])and type(e['trusted'])is bool and e['currentWindow']is True for e in old);n=len(old);assert b['events'][:n]==a['events'];new=b['events'][n:];clocks=[a['observedTime']]+[e['at']for e in new]+[b['observedTime']];assert all(number(x)for x in clocks)and clocks==sorted(clocks)
 assert all(number(e['eventTime']) and e['eventTime']<=e['at'] and (e['url'],e['timeOrigin'])==(b['url'],b['timeOrigin']) and type(e['trusted'])is bool and e['currentWindow']is True for e in new)
 return new
def terminal_rows(rows,a,id,sid,x,y,secondary=None):
 assert len(rows)==(2 if sid is not None else 1) and {e['pointerId']for e in rows}==({id,sid}if sid is not None else{id})
 for e in rows:
  pointer_event(e,'pointerup','touch',a,e['pointerId']);assert e['primary']is(e['pointerId']==id) and e['button']==e['buttons']==0
  if e['primary']:assert [e['x'],e['y']]==[x,y]
  else:assert secondary is not None and [e['x'],e['y']]==secondary
def keywheel(rows,a):
 assert [e['type']for e in rows]==['keydown','wheel','keyup']
 for e in rows:
  assert e['trusted'] is True and e['currentWindow'] is True and e['nativeLost'] is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and number(e['at']) and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime']
  if e['type']=='wheel':assert e['target']==e['id']=='am-model' and e['targetTag']=='CANVAS' and e['targetIsCanvas']is e['targetIsCurrentCanvas']is e['ownerDocument']is True and e['ctrlKey'] is True and type(e['deltaY'])in(int,float) and e['deltaY']==-100 and type(e['deltaX'])in(int,float)and e['deltaX']==0 and type(e['deltaMode'])is int and e['deltaMode']==0
  else:assert e['key']=='Control' and ((e['target']=='Document'and e['ownerDocument']is False and e['targetTag']is None)or(e['ownerDocument']is True and type(e['targetTag'])is str))
def pointer_event(e,k,mod,a,id=None,canvas=True):
 assert e['type']==k and e['trusted']is True and e['currentWindow']is True and e['nativeLost']is False and e['pointerType']==mod and integer(e['pointerId']) and (id is None or e['pointerId']==id) and number(e['at'])and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime'] and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and type(e['primary'])is bool and all(type(e[v])in(int,float)and math.isfinite(e[v])for v in ['x','y'])
 if canvas:assert e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is True and e['target']==e['id']=='am-model' and e['targetTag']=='CANVAS'
 else:
  assert e['targetIsCurrentCanvas']is e['targetIsCanvas']is False
  assert (e['targetIsCurrentDocument']is True and e['targetIsCurrentRoot']is False and e['target']=='Document' and e['id']is None and e['targetTag']is None and e['ownerDocument']is False)or(e['targetIsCurrentDocument']is False and e['targetIsCurrentRoot']is e['targetConnected']is e['ownerDocument']is True and e['target']==e['id']=='' and e['targetTag']=='HTML')
 if k in ['pointerdown','pointermove','pointerup','pointercancel']:assert type(e['button'])is int and type(e['buttons'])is int
 if k in ['gotpointercapture','lostpointercapture']:assert set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'}and all(v is True for v in e['captureMeta'].values())

def outside_terminal(z):
 a,b,c,d,f=(z[k]for k in ['before','down','got','lost','terminal']);down,lost,up=(z[k]for k in ['downEvent','lostEvent','terminalEvent']);id=down['pointerId'];point=z['outside'];assert type(point)is list and point==[-8,down['y']] and type(point[0])is int
 transitions=[e for e in event_rows(c,d)if e['trusted']is True and e['type']=='pointermove'];assert transitions==z['outsideMoves'] and len(transitions)==1;move=transitions[0]
 pointer_event(move,'pointermove','touch',d,id,False);pointer_event(up,'pointerup','touch',f,id,False)
 assert move['primary']is up['primary']is True and move['button']==-1 and move['buttons']==1 and up['button']==up['buttons']==0 and [move['x'],move['y']]==[up['x'],up['y']]==point and all(e['action']is e['asset']is e['view']is None and e['targetIsOriginalAction']is e['targetIsOriginalAsset']is False for e in [move,up])
 assert (move['targetIsCurrentDocument'],move['targetIsCurrentRoot'])==(up['targetIsCurrentDocument'],up['targetIsCurrentRoot']) and lost['at']<=move['at']<=d['observedTime']<=up['at']
 assert [e for e in event_rows(d,f)if e['trusted']is True and e['type']=='pointerup']==[up] and all(x['raw']==a['raw'] and x['writes']==a['writes']and x['dom']['authority']=='true'for x in [a,b,c,d,f])

 # Exact original actual native per-phase physical roster, including capture
 # transitions. Compatibility mousedown/up/click remains separately retained.
 physicalKinds={'pointerdown','pointerup','pointermove','pointercancel','gotpointercapture','lostpointercapture'}
 phases=[[e for e in event_rows(i,j)if e['trusted']is True and e['type']in physicalKinds]for i,j in [(a,b),(b,c),(c,d),(d,f)]]
 got=z['gotEvent'];assert len(phases[1])==2;held=phases[1][1]
 assert phases==[[down],[got,held],[lost,move],[up]]
 pointer_event(down,'pointerdown','touch',b,id);pointer_event(got,'gotpointercapture','touch',c,id);pointer_event(held,'pointermove','touch',c,id);pointer_event(lost,'lostpointercapture','touch',d,id)
 assert down['primary']is got['primary']is held['primary']is lost['primary']is True and down['button']==0 and down['buttons']==1 and held['button']==-1 and held['buttons']==1 and [held['x'],held['y']]==[down['x']+1,down['y']]

def exclusive(owner,a,row,id,x,y):
 assert owner['id']==id and owner['x']==x and owner['y']==y and owner['canvasID']=='am-model' and owner['sameCanvas']is owner['ownerDocument']is owner['connected']is owner['pointOwned']is True and owner['canvasCount']==1 and owner['nativeLost']is False and owner['dpr']==1 and number(owner['at'])and a['observedTime']<=owner['at'] and number(owner['hostObservedAt'])and a['hostObservedAt']<=owner['hostObservedAt'] and type(owner['capture'])is bool and number(owner['geometry']['at'])and owner['geometry']['at']<=owner['at'] and (owner['url'],owner['timeOrigin'])==(a['url'],a['timeOrigin']);assert len(owner['held'])==1 and not owner['pending'];lock=owner['held'][0];assert lock['name']==KEY and lock['mode']=='exclusive'and type(lock['clientId'])is str and lock['clientId'];assert owner['geometry']['ordinal']==row['frame']['ordinal'] and owner['geometry']['drawAfter']==row['frame']['drawAfter'] and owner['geometry']['data']==row['frame']['data'];return lock

def pointer(b,G):
 assert read(b/'native-software-touch-capability.json')=={'maxTouchPoints':5,'dpr':1}
 for name,second,pinch,aba in [('native-single-touch-original-source',False,False,False),('native-compatible-second-touch-no-projection',True,False,False),('native-pinch-retired-no-write',True,True,False),('native-exact-projection-ABA-retired',True,True,True)]:
  z=G[name];a=z['before'];r,g=replay_geometry(b,z['initial'],a);orig=z['source'];assert g['hits'][0]['hit']==orig or same_source(g['hits'][0]['hit'],orig);assert orig['index']==89 and orig['action']=='token'and orig['value']=='round';x,y=r['points'][0];primary_source(r,g,x,y,orig);expect=['primary']+(['secondary']if second else[])+(['pinch']if pinch else[])+(['restored-projection']if aba else[]);assert [s['stage']for s in z['steps']]==expect;cur=a;cg=g;cf=r;lock=None;sid=None
  for step in z['steps']:
   after=step['audit'];row,geom=replay_geometry(b,step['frame'],after);primary_source(row,geom,x,y,orig);events=event_rows(cur,after);events=[e for e in events if e['trusted']is True and e['type']in ['pointerdown','pointermove','pointerup','pointercancel']];assert len(events)==1;event=events[0];assert after['raw']==a['raw']and after['writes']==a['writes']and same_source(geom['hits'][0]['hit'],orig)
   if step['stage']=='primary':pointer_event(event,'pointerdown','touch',after);id=event['pointerId'];assert event['primary']is True and event['button']==0 and event['buttons']==1 and [event['x'],event['y']]==[x,y];lock=exclusive(step['owner'],after,row,id,x,y)
   elif step['stage']=='secondary':pointer_event(event,'pointerdown','touch',after);sid=event['pointerId'];assert sid!=id and event['primary']is False and [event['x'],event['y']]==[x+35,y+25]and after['reads']==cur['reads']and projection_equal(geom,cg)and step['event']==event
   else:pointer_event(event,'pointermove','touch',after,sid);assert step['event']==event and event['buttons']==1 and [event['x'],event['y']]==([x+37,y+26]if step['stage']=='pinch'else[x+35,y+25]);assert row['frame']['ordinal']==cf['frame']['ordinal']+1 and (not projection_equal(geom,g) if step['stage']=='pinch'else projection_equal(geom,g));assert geom['camera']['zoom']>1 if step['stage']=='pinch'else geom['camera']['zoom']==1
   assert exclusive(step['owner'],after,row,id,x,y)==lock;cur=after;cg=geom;cf=row
  d=z['terminal'];row,geom=replay_geometry(b,z['terminalFrame'],d);primary_source(row,geom,x,y,orig);events=[e for e in event_rows(cur,d)if e['trusted']is True and e['type']in ['pointerdown','pointermove','pointerup','pointercancel']];assert events==z['terminalEvents']and len(events)==(2 if second else 1) and {e['pointerId']for e in events}==({id,sid}if second else {id});assert all(e['type']=='pointerup'and type(e['buttons'])is int and type(e['button'])is int and e['buttons']==e['button']==0 for e in events);terminal_rows(events,d,id,sid,x,y,[z['steps'][-1]['event'][k]for k in ['x','y']]if second else None);primary=next(e for e in events if e['pointerId']==id);pointer_event(primary,'pointerup','touch',d,id);assert primary['primary']is True and [primary['x'],primary['y']]==[x,y];assert exclusive(z['terminalOwner'],d,row,id,x,y)==lock and z['terminalOwner']['capture']is False
  if pinch:assert d['raw']==a['raw']and d['writes']==a['writes']and d['reads']==cur['reads']and row['frame']['ordinal']==cf['frame']['ordinal']
  else:old=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(d['raw'])['events']==old+[{'action':'token','value':'round'}]and len(d['writes'])==len(a['writes'])+1
 for name,code in [('native-right-source-refusal',2),('native-middle-source-refusal',1)]:
  v=G[name];_,initial=replay_geometry(b,v['initial'],v['before']);_,terminal=replay_geometry(b,v['terminalFrame'],v['after']);assert same_source(initial['hits'][0]['hit'],v['source']) and same_source(terminal['hits'][0]['hit'],v['source']);events=[e for e in event_rows(v['before'],v['after'])if e['trusted']is True and e['type']in ['pointerdown','pointerup']];assert events==v['events'] and len(events)==2 and [e['button']for e in events]==[code,code]and v['before']['raw']==v['after']['raw']and v['before']['writes']==v['after']['writes'];pointer_event(events[0],'pointerdown','mouse',v['after']);pointer_event(events[1],'pointerup','mouse',v['after'],events[0]['pointerId']);assert events[0]['primary']is events[1]['primary']is True and events[0]['buttons']==(2 if code==2 else 4) and events[1]['buttons']==0
 v=G['native-mouse-pair-and-synthetic-owner-inert'];u0,ug=replay_geometry(b,v['unknownInitial'],v['unknownBefore']);u1,uh=replay_geometry(b,v['unknownFrame'],v['unknown']);assert camera_equal(ug,uh)and v['unknownBefore']['raw']==v['unknown']['raw']and v['unknownBefore']['writes']==v['unknown']['writes']and v['unknownBefore']['reads']==v['unknown']['reads'];assert [e['pointerId']for e in event_rows(v['unknownBefore'],v['unknown'])if e['trusted']is False and e['type']in ['pointerdown','pointerup']]==[123,123];a=v['before'];r,g=replay_geometry(b,v['initial'],a);d,h=replay_geometry(b,v['downFrame'],v['down']);m,j=replay_geometry(b,v['syntheticFrame'],v['synthetic']);t,k=replay_geometry(b,v['terminalFrame'],v['terminal']);pd,up=v['downEvent'],v['terminalEvent'];id=pd['pointerId'];assert pd in event_rows(a,v['down']) and up in event_rows(v['synthetic'],v['terminal']);pointer_event(pd,'pointerdown','mouse',v['down']);pointer_event(up,'pointerup','mouse',v['terminal'],id);assert pd['primary']is up['primary']is True and pd['button']==up['button']==up['buttons']==0 and pd['buttons']==1 and [pd['x'],pd['y']]==[up['x'],up['y']] and camera_equal(h,j) and v['down']['reads']==v['synthetic']['reads'] and v['down']['writes']==v['synthetic']['writes'] and v['down']['raw']==v['synthetic']['raw'];assert [e['type']for e in event_rows(v['down'],v['synthetic'])if e['trusted']is False and e['target']=='Document']==['pointermove','pointerup'];assert exclusive(v['owner'],v['down'],d,id,pd['x'],pd['y']);old=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(v['terminal']['raw'])['events']==old+[{'action':'token','value':'round'}]and len(v['terminal']['writes'])==len(a['writes'])+1
 z=G['native-got-release-lost-before-up'];a=z['before'];hits=[replay_geometry(b,z[k],z[v]) for k,v in [('downFrame','down'),('gotFrame','got'),('lostFrame','lost'),('terminalFrame','terminal')]];assert all(same_source(g['hits'][0]['hit'],z['source'])for _,g in hits[:3]);down,got,lost,up=z['downEvent'],z['gotEvent'],z['lostEvent'],z['up'];id=down['pointerId'];pointer_event(down,'pointerdown','mouse',z['down']);pointer_event(got,'gotpointercapture','mouse',z['got'],id);pointer_event(lost,'lostpointercapture','mouse',z['lost'],id);pointer_event(up,'pointerup','mouse',z['terminal'],id);assert down['primary']is got['primary']is lost['primary']is up['primary']is True and number(z['release']['at']) and number(z['release']['hostObservedAt']) and (z['release']['url'],z['release']['timeOrigin'])==(z['got']['url'],z['got']['timeOrigin']) and z['got']['hostObservedAt']<=z['leaseHeld']['hostObservedAt']<=z['release']['hostObservedAt']<=z['lost']['hostObservedAt'];assert down['at']<=got['at']<=z['got']['observedTime']<=z['release']['at']<=lost['at']<=up['at']and z['release']['before']is True and z['release']['after']is False and z['leaseHeld']['capture']is True and z['leaseAfter']['capture']is False;assert a['raw']==z['terminal']['raw']and a['writes']==z['terminal']['writes']
 for aa,bb,key,k in [(a,z['down'],'downEvent','pointerdown'),(z['down'],z['got'],'gotEvent','gotpointercapture'),(z['got'],z['lost'],'lostEvent','lostpointercapture'),(z['lost'],z['terminal'],'up','pointerup')]:assert sum(e==z[key] for e in event_rows(aa,bb)if e['type']==k)==1
 for key,audit,(row,g) in zip(['leaseBefore','leaseHeld','leaseAfter'],[z['down'],z['got'],z['lost']],hits):assert exclusive(z[key],audit,row,id,z[key]['x'],z[key]['y'])==z['leaseBefore']['held'][0]
 z=G['genuine-wheel-Control-and-untrusted-refusal'];r,g=replay_geometry(b,z['initial'],z['before']);s,h=replay_geometry(b,z['syntheticFrame'],z['synthetic']);t,k=replay_geometry(b,z['final'],z['after']);assert camera_equal(g,h)and not projection_equal(g,k)and z['synthetic']['reads']==z['before']['reads'];assert [e['type']for e in event_rows(z['before'],z['synthetic'])if e['trusted']is False and e['type']in ['wheel','keydown','keyup']]==['wheel','keydown','keyup'];events=[e for e in event_rows(z['synthetic'],z['after'])if e['trusted']is True and e['type']in ['keydown','wheel','keyup']];keywheel(events,z['after']);assert events==z['events']and [e['type']for e in events]==['keydown','wheel','keyup']and events[0]['key']==events[2]['key']=='Control'and events[1]['targetIsCurrentCanvas']is True and events[1]['ctrlKey']is True and events[1]['deltaY']==-100;assert z['before']['raw']==z['after']['raw'] and z['before']['writes']==z['after']['writes']
 z=G['native-touch-canvas-leave-document-terminal'];assert read(b/'native-outside-touch-phase-actual.json')=={k:v for k,v in z.items()if k!='group'};outside_terminal(z);r,g=replay_geometry(b,z['source'],z['before']);a,h=replay_geometry(b,z['downFrame'],z['down']);c,j=replay_geometry(b,z['gotFrame'],z['got']);d,l=replay_geometry(b,z['lostFrame'],z['lost']);f,t=replay_geometry(b,z['terminalFrame'],z['terminal']);assert d['points']==f['points']==[] and g['owner']==h['owner']==j['owner']==l['owner']==t['owner'] and g['direct']==h['direct']==j['direct']==l['direct']==t['direct'];id=z['downEvent']['pointerId'];assert same_source(g['hits'][0]['hit'],h['hits'][0]['hit'])and same_source(g['hits'][0]['hit'],j['hits'][0]['hit']);assert exclusive(z['leaseBefore'],z['down'],a,id,z['leaseBefore']['x'],z['leaseBefore']['y'])==exclusive(z['leaseHeld'],z['got'],c,id,z['leaseHeld']['x'],z['leaseHeld']['y']);pointer_event(z['downEvent'],'pointerdown','touch',z['down']);pointer_event(z['gotEvent'],'gotpointercapture','touch',z['got'],id);pointer_event(z['lostEvent'],'lostpointercapture','touch',z['lost'],id);pointer_event(z['terminalEvent'],'pointerup','touch',z['terminal'],id,False);assert z['leaseHeld']['capture']is True and integer(z['release']['id'])and z['release']['id']==id;assert z['downEvent']['primary']is z['gotEvent']['primary']is z['lostEvent']['primary']is z['terminalEvent']['primary']is True and number(z['release']['at']) and number(z['release']['hostObservedAt']) and (z['release']['url'],z['release']['timeOrigin'])==(z['got']['url'],z['got']['timeOrigin']) and z['got']['hostObservedAt']<=z['leaseHeld']['hostObservedAt']<=z['release']['hostObservedAt']<=z['lost']['hostObservedAt'];assert z['downEvent']['at']<=z['gotEvent']['at']<=z['got']['observedTime']<=z['release']['at']<=z['lostEvent']['at']<=z['terminalEvent']['at']and z['release']['before']is True and z['release']['after']is False and z['before']['raw']==z['terminal']['raw']and z['before']['writes']==z['terminal']['writes'];assert all(sum(e==z[k]for e in event_rows(u,v))==1 for u,v,k in [(z['before'],z['down'],'downEvent'),(z['down'],z['got'],'gotEvent'),(z['got'],z['lost'],'lostEvent'),(z['lost'],z['terminal'],'terminalEvent')]);
 for asset in ['direct','history']:
  z=G['native-original-static-'+asset+'-refusal'];a,g=replay_geometry(b,z['source'],z['before']);_,down=replay_geometry(b,z['downFrame'],z['down']);c,h=replay_geometry(b,z['terminalFrame'],z['terminal']);hit=g['hits'][0]['hit'];assert hit and hit['asset']==asset and hit['action']is None and same_source(h['hits'][0]['hit'],hit) and same_source(down['hits'][0]['hit'],hit);assert z['downEvent'] in event_rows(z['before'],z['down']) and z['terminalEvent'] in event_rows(z['down'],z['terminal']);pointer_event(z['downEvent'],'pointerdown','mouse',z['down']);pointer_event(z['terminalEvent'],'pointerup','mouse',z['terminal'],z['downEvent']['pointerId']);pd=z['downEvent'];up=z['terminalEvent'];assert pd['primary']is up['primary']is True and pd['button']==up['button']==up['buttons']==0 and pd['buttons']==1 and [pd['x'],pd['y']]==[up['x'],up['y']]==a['points'][0];assert z['terminal']['dom']['values']['feature'].startswith(hit['name']+' · original ')and z['before']['raw']==z['terminal']['raw']and z['before']['writes']==z['terminal']['writes']
 return 12

def action_event(a,action,value):
 assert json.loads(a['raw'])['events'][-1]=={'action':action,'value':value};tag='SELECT'if action in ['token','slot']else'BUTTON';kind='change'if tag=='SELECT'else'click';c=[e for e in a['events']if e['type']==kind and e['action']==action and e['id']==e['target']=='am-'+action and e['targetIsOriginalAction']is True and e['trusted']is True and e['targetTag']==tag and e['ownerDocument']is e['currentWindow']is True and e['nativeLost']is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and (value is None or e['value']==value)];assert c and a['writes'] and number(c[-1]['at'])and number(a['writes'][-1]['at'])and c[-1]['at']<=a['writes'][-1]['at']
def normal(b,G,seed):
 v=seed['fixtures'];z=G['actual-original-round-dry-report'];a=z['audit'];assert z['before']['raw']is None and a['raw']==v['round']['raw']and len(a['writes'])==1;action_event(a,'place',None)
 for k in ['report','journal']:assert digest_file(b,z[k],key='file').stat().st_size==z[k]['bytes']
 assert read(b/z['report']['file'])==v['round']['report']and (b/z['journal']['file']).read_bytes()==a['raw'].encode('utf-16-le');z=G['exact-original-round-reload'];assert z['before']['raw']==z['after']['raw']==a['raw'] and not z['after']['writes'];z=G['occupied-dry-slot-refusal'];assert z['before']['raw']==z['after']['raw']and z['before']['writes']==z['after']['writes']and 'already' in z['after']['dom']['status']
 z=G['two-independent-fictional-shapes'];action_event(z['token'],'token','square');action_event(z['slot'],'slot','square');action_event(z['audit'],'place',None);assert z['audit']['raw']==v['both']['raw']and read(digest_file(b,z['report'],key='file'))==v['both']['report'];z=G['original-board-return-and-logged-reset'];action_event(z['removed'],'remove',None);action_event(z['reset'],'reset',None);assert z['removed']['raw']==v['remove']['raw']and z['reset']['raw']==v['reset']['raw'];z=G['wrong-fictional-shape-refusal'];assert z['before']['raw']==z['after']['raw']and z['before']['writes']==z['after']['writes']and 'mismatch'in z['after']['dom']['status'];return 2

def clip_row(row,v):
 c=row['clip'];assert c['includesOwn'] is (row['kind']=='text');lo,hi,top,bottom=0,v['client'],0,v['innerHeight']
 for x in c['rows']:
  r=x['rect'];k=x['client'];a=x['border'];assert r=={'x':a['x']+k['left'],'y':a['y']+k['top'],'w':k['width'],'h':k['height']};assert all(type(i)in(int,float)and math.isfinite(i)for i in r.values())
  if x['overflowX']in ['hidden','clip','scroll','auto']:lo=max(lo,r['x']);hi=min(hi,r['x']+r['w'])
  if x['overflowY']in ['hidden','clip','scroll','auto']:top=max(top,r['y']);bottom=min(bottom,r['y']+r['h'])
 assert (lo,hi,top,bottom)==(c['lo'],c['hi'],c['top'],c['bottom']);a=row['rect'];assert a['w']>0 and a['h']>0 and row['absolute']=={'x':a['x']+v['scrollX'],'y':a['y']+v['scrollY'],'w':a['w'],'h':a['h']};h=a['x']>=lo and a['x']+a['w']<=hi;vs=a['y']>=max(64,top)and a['y']+a['h']<=min(v['innerHeight']-16,bottom);assert row['horizontal'] is h and row['visible'] is vs
 if h and vs:
  hit=row['owner'];owned=hit is not None and (hit==row['element']or hit['path'].startswith(row['element']['path']+'/'));assert row['owned']is owned
 if row['kind']=='control':
  assert len(row['probes'])==3 and row['ownClip']['includesOwn'] is True and row['clip']['includesOwn'] is False
  for fraction,p in zip([.2,.5,.8],row['probes']):assert p['fraction']==fraction and p['x']==a['x']+a['w']*fraction and p['y']==a['y']+a['h']/2 and (not p['owned']or p['owner']==row['element']or p['owner']['path'].startswith(row['element']['path']+'/'))

def replay_glyph(row,im):
 px=list(im.convert('RGB').getdata());assert px;fg=tuple(map(int,re.fullmatch(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)',row['color']).groups()));bg,n=collections.Counter(px).most_common(1)[0];op=math.prod(float(z['opacity'])for z in row['opacityChain']);assert 0<=op<=1;eff=tuple(round(v*op+w*(1-op))for v,w in zip(fg,bg));lum=lambda c:sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]));cont=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05);direction=lum(eff)-lum(bg);s=[i for i,x in enumerate(px)if direction*(lum(x)-lum(bg))>0 and cont(x,bg)>=2];near=[i for i in s if max(abs(v-w)for v,w in zip(px[i],eff))<=30];assert (len(set(px))>=3 and max(len(near),len(s))>=2 and all(v['owned']is True for v in row['probes']))if row['kind']=='control'else len(near)>=2 and len(s)>=2 and cont(eff,bg)>=2
 return {'background':list(bg),'foreground':list(fg),'effective':list(eff),'opacity':op,'backgroundCount':n,'nearInk':len(near),'contrast2':len(s),'unique':len(set(px)),'nearPositions':near,'contrastPositions':s}

def verify_distinct_ink(qualified,ink):
 assert set(ink)=={k for k,q in qualified.items()if q['row']['kind']=='text'};seen=set()
 for key,pixels in ink.items():
  q=qualified[key];row=q['row'];x,y,X,Y=q['box'];w=X-x;sx=row['absolute']['x']-row['rect']['x'];sy=row['absolute']['y']-row['rect']['y'];assert sx==int(sx)and sy==int(sy);owners=q['inkOwners'];assert [r['index']for r in owners]==q['glyph']['nearPositions'];actual=set();
  for r in owners:
   i=r['index'];assert type(i)is int and r['x']==x+i%w+.5 and r['y']==y+i//w+.5;own=r['owner'];expected=(own==row['element']['path']or type(own)is str and own.startswith(row['element']['path']+'/'));assert r['owned']is expected
   if expected:actual.add((x+i%w+int(sx),y+i//w+int(sy)))
  assert len(pixels)==2 and all(type(p)is list and len(p)==2 and all(type(v)is int for v in p)for p in pixels);pair=set(map(tuple,pixels));assert len(pair)==2 and pair<=actual and not pair&seen;seen.update(pair)

def narrow(b,G,seed):
 count=0
 for W in [320,390,768]:
  for mode in ['light','dark']:
   name=f'{W}-{mode}';group=G['ordinary-'+name];z=read(b/group['coverage']);assert z['width']==W and z['mode']==mode and not z['failures']and group['failureCount']==0 and z['lease']['distinct']is True and z['lease']['acquired']is False;first=z['first'];roster=actual_roster(first);assert roster==z['roster'];fonts(first);v=first['viewport'];sec=first['section'];start=max(0,math.floor(sec['absoluteY']-90));end=max(start,math.ceil(sec['absoluteY']+sec['h']-v['innerHeight']+40));plan=list(range(start,end+1,480));
   if plan[-1]!=end:plan.append(end)
   assert plan==z['plan'] and len(plan)==len(z['segments']);assert_document(b,z['firstAudit']);assert z['firstAudit']['raw']==seed['fixtures']['round']['raw']==group['raw'];assert z['firstAudit']['dom']['theme']==mode
   images=[]
   for i,seg in enumerate(z['segments']):
    assert seg['askedY']==plan[i]and seg['before']==seg['after']==seg['postInk'] and actual_roster(seg['before'])==roster and seg['raw']==group['raw']and not seg['writes'];fonts(seg['before']);view=seg['before']['viewport'];assert view['inner']==W and view['root']==view['client']and view['body']<=view['client']and view['scrollX']==view['documentX']==0 and view['dpr']==1
    settle=read(b/'narrow'/f'{name}-{i:02d}-settled.json');assert len(settle)>=5 and settle[-1]['value']==seg['before'] and all(number(u['at'])for u in settle)and all(x['at']<=y['at']for x,y in zip(settle,settle[1:]));same=[u for u in reversed(settle)if u['value']==seg['before']];suffix=[]
    for u in reversed(settle):
     if u['value']!=seg['before']:break
     suffix.append(u)
    assert len(suffix)>=5 and suffix[0]['at']-suffix[-1]['at']>=500
    for row in seg['before']['tokens']:clip_row(row,view);assert row['horizontal']is True
    images.append(image_replay(b,seg['image']))
   assert set(z['qualified'])==set(roster)and group['qualified']==len(roster)
   for key,q in z['qualified'].items():
    i=q['segment'];assert integer(i)and i<len(images);rows=[r for r in z['segments'][i]['before']['tokens']if r['key']==key];assert len(rows)==1 and q['row']==rows[0];row=rows[0];assert row['horizontal']is row['visible']is row['owned']is True;rr=row['rect'];box=[math.floor(rr['x']),math.floor(rr['y']),math.ceil(rr['x']+rr['w']),math.ceil(rr['y']+rr['h'])];assert q['box']==box;encoded=Image.open(digest_file(b,q,key='crop'));assert encoded.format=='PNG' and encoded.size==(box[2]-box[0],box[3]-box[1]);crop=encoded.convert('RGB');assert crop.tobytes()==images[i].crop(tuple(box)).tobytes() and q['glyph']==replay_glyph(row,crop)
   verify_distinct_ink(z['qualified'],z['distinctInk'])
   count+=len(roster)
 return count

def verify_static(p,case):
 py=read(p/'qa-static-python.json');assert py['scope']=='local typed and actual loopback QA controls only; no browser or physical claim';expected=[('capture-typed-exact', 'passed'), ('capture-selected-array-exact', 'passed'), ('capture-content-encoding', 'rejected'), ('capture-content-range', 'rejected'), ('capture-location', 'rejected'), ('capture-content-length', 'rejected'), ('capture-content-type', 'rejected'), ('capture-range', 'rejected'), ('capture-if-none-match', 'rejected'), ('capture-if-modified-since', 'rejected'), ('capture-if-match', 'rejected'), ('capture-if-unmodified-since', 'rejected'), ('capture-if-range', 'rejected'), ('capture-duplicate-case', 'rejected'), ('capture-integer-header', 'rejected'), ('capture-raw-duplicate-array', 'rejected'), ('capture-raw-mismatch-array', 'rejected'), ('union-typed-exact', 'passed'), ('union-selected-array-exact', 'passed'), ('union-content-encoding', 'rejected'), ('union-content-range', 'rejected'), ('union-location', 'rejected'), ('union-content-length', 'rejected'), ('union-content-type', 'rejected'), ('union-range', 'rejected'), ('union-if-none-match', 'rejected'), ('union-if-modified-since', 'rejected'), ('union-if-match', 'rejected'), ('union-if-unmodified-since', 'rejected'), ('union-if-range', 'rejected'), ('union-duplicate-case', 'rejected'), ('union-integer-header', 'rejected'), ('union-raw-duplicate-array', 'rejected'), ('union-raw-mismatch-array', 'rejected'), ('five exact named native MIME types', 'passed'), ('genuine local HTTP originals and exact single poison transmission, modeled receipt arm only; immutable file', 'passed'), ('modeled actual-shaped distinct callback/transfer clocks', 'passed'), ('response-header-after-transfer', 'rejected'), ('exact timer locator static fixture and wrong duplicate/delay reject', 'passed'), ('all eleven defined native producers and independent named consumers', 'passed'), ('exact original source text roster all 69 authored/current dry spans', 'passed'), ('empty self-declared native text', 'rejected'), ('wrong exact source text', 'rejected'), ('missing nonspace original node', 'rejected'), ('foreign span token', 'rejected'), ('exact modeled native terminal canvas', 'passed'), ('exact modeled native terminal Document', 'passed'), ('typed actual-shaped owner geometry_capture pointerId True', 'rejected'), ('typed actual-shaped owner union pointerId True', 'rejected'), ('typed actual-shaped owner geometry_capture button False', 'rejected'), ('typed actual-shaped owner union button False', 'rejected'), ('typed actual-shaped owner geometry_capture buttons False', 'rejected'), ('typed actual-shaped owner union buttons False', 'rejected'), ('typed actual-shaped owner geometry_capture at -1', 'rejected'), ('typed actual-shaped owner union at -1', 'rejected'), ('typed actual-shaped owner geometry_capture nativeLost True', 'rejected'), ('typed actual-shaped owner union nativeLost True', 'rejected'), ('typed actual-shaped owner geometry_capture nativeLost None', 'rejected'), ('typed actual-shaped owner union nativeLost None', 'rejected'), ('typed actual-shaped owner geometry_capture target Document', 'rejected'), ('typed actual-shaped owner union target Document', 'rejected'), ('typed actual-shaped owner geometry_capture targetTag BUTTON', 'rejected'), ('typed actual-shaped owner union targetTag BUTTON', 'rejected'), ('typed actual-shaped owner geometry_capture timeOrigin 999999', 'rejected'), ('typed actual-shaped owner union timeOrigin 999999', 'rejected'), ('typed actual-shaped owner geometry_capture ownerDocument False', 'rejected'), ('typed actual-shaped owner union ownerDocument False', 'rejected'), ('typed actual-shaped owner geometry_capture primary 1', 'rejected'), ('typed actual-shaped owner union primary 1', 'rejected'), ('exact modeled source action place', 'passed'), ('native original action contradiction place target', 'rejected'), ('native original action contradiction place nativeLost', 'rejected'), ('native original action contradiction place targetIsOriginalAction', 'rejected'), ('exact modeled source action token', 'passed'), ('native original action contradiction token target', 'rejected'), ('native original action contradiction token nativeLost', 'rejected'), ('native original action contradiction token targetIsOriginalAction', 'rejected'), ('exact modeled source action slot', 'passed'), ('native original action contradiction slot target', 'rejected'), ('native original action contradiction slot nativeLost', 'rejected'), ('native original action contradiction slot targetIsOriginalAction', 'rejected'), ('exact modeled source action seal', 'passed'), ('native original action contradiction seal target', 'rejected'), ('native original action contradiction seal nativeLost', 'rejected'), ('native original action contradiction seal targetIsOriginalAction', 'rejected'), ('modeled exact pagehide Document', 'passed'), ('modeled exact pagehide Window', 'passed'), ('forged departing native pagehide timeOrigin', 'rejected'), ('forged departing native pagehide ownerDocument', 'rejected'), ('forged departing native pagehide trusted', 'rejected'), ('forged departing native pagehide target', 'rejected'), ('exact projection witness geometry_capture', 'passed'), ('different projection witness geometry_capture zoom', 'passed'), ('different projection witness geometry_capture projection', 'passed'), ('exact projection witness union', 'passed'), ('different projection witness union zoom', 'passed'), ('different projection witness union projection', 'passed'), ('modeled exact native current frame loader and typed ExtraInfo', 'passed'), ('wrong-extra-status', 'rejected'), ('extra-Range', 'rejected'), ('duplicate-extra-response', 'rejected'), ('wrong-extra-document', 'rejected'), ('wrong-response-loader', 'rejected'), ('wrong-document-url', 'rejected'), ('duplicate-response-capture', 'rejected'), ('duplicate-response-__main__', 'rejected'), ('duplicate-finished-capture', 'rejected'), ('duplicate-finished-__main__', 'rejected'), ('cache-native-event-capture', 'rejected'), ('cache-native-event-__main__', 'rejected'), ('wrong-native-document-capture', 'rejected'), ('wrong-native-document-__main__', 'rejected'), ('genuine local forbidden source HEAD/query/range/conditional no exact donor change', 'passed'), ('independent exact modeled spatial original-source pixels', 'passed'), ('unrelated global dark speck cannot prove original source region', 'rejected'), ('exact native observation phase geometry_capture', 'passed'), ('future-event geometry_capture', 'rejected'), ('negative-event geometry_capture', 'rejected'), ('bool-event geometry_capture', 'rejected'), ('host phase reverse geometry_capture', 'rejected'), ('exact native observation phase union', 'passed'), ('future-event union', 'rejected'), ('negative-event union', 'rejected'), ('bool-event union', 'rejected'), ('host phase reverse union', 'rejected'), ('typed two-source terminal geometry_capture', 'passed'), ('foreign future contradictory secondary terminal geometry_capture', 'rejected'), ('typed two-source terminal union', 'passed'), ('foreign future contradictory secondary terminal union', 'rejected'), ('all 504 modeled exact words controls reuse one rectangle', 'rejected'), ('subpixel alias maps same exact native raster region', 'rejected'), ('original text node wrong original source tag identity', 'rejected'), ('original native word offsets geometrically reversed on same line', 'rejected'), ('genuine adjacent support shares some pixels but has two each', 'passed'), ('identical two actual qualifying pixels reused across text', 'rejected'), ('true native encoded PNG exact derived clip dimensions', 'passed'), ('same flattened pixels but reshaped native PNG16x4 not8x8', 'rejected'), ('same native pixels wrong encoded format BMP', 'rejected'), ('exact current native Blob source callsite fixture capture', 'passed'), ('native Blob contradiction capture at', 'rejected'), ('native Blob contradiction capture revokedAt', 'rejected'), ('native Blob contradiction capture stack', 'rejected'), ('native Blob contradiction capture timeOrigin', 'rejected'), ('native Blob contradiction capture documentURL', 'rejected'), ('native Blob contradiction capture receiverSame', 'rejected'), ('native Blob contradiction capture arity', 'rejected'), ('native revoke contradiction capture stack', 'rejected'), ('native revoke contradiction capture argument', 'rejected'), ('native revoke contradiction capture at', 'rejected'), ('native revoke contradiction capture receiverSame', 'rejected'), ('native revoke contradiction capture returnedUndefined', 'rejected'), ('exact current native Blob source callsite fixture union', 'passed'), ('native Blob contradiction union at', 'rejected'), ('native Blob contradiction union revokedAt', 'rejected'), ('native Blob contradiction union stack', 'rejected'), ('native Blob contradiction union timeOrigin', 'rejected'), ('native Blob contradiction union documentURL', 'rejected'), ('native Blob contradiction union receiverSame', 'rejected'), ('native Blob contradiction union arity', 'rejected'), ('native revoke contradiction union stack', 'rejected'), ('native revoke contradiction union argument', 'rejected'), ('native revoke contradiction union at', 'rejected'), ('native revoke contradiction union receiverSame', 'rejected'), ('native revoke contradiction union returnedUndefined', 'rejected'), ('independent exact native owned unique ink fixture', 'passed'), ('independent ink contradiction reuse', 'rejected'), ('independent ink contradiction foreign', 'rejected'), ('independent ink contradiction outside', 'rejected'), ('extracted Blob observer preserves native receiver args return and throw', 'passed'), ('exact four-touch primary stationary source join modeled valid', 'passed'), ('exact four-touch primary source contradiction held-point', 'rejected'), ('exact four-touch primary source contradiction held-ray', 'rejected'), ('exact four-touch primary source contradiction extra-held', 'rejected'), ('exact four-touch primary source contradiction terminal-point', 'rejected'), ('exact four-touch primary source contradiction terminal-hit', 'rejected'), ('exact four-touch primary source contradiction terminal-ray', 'rejected'), ('exact four-touch primary source contradiction terminal-missing', 'rejected'), ('capture existing original primary point and terminal ray modeled valid', 'passed'), ('capture primary source contradiction held-point', 'rejected'), ('capture primary source contradiction ray', 'rejected'), ('capture primary source contradiction terminal-hit', 'rejected'), ('capture primary source contradiction missing', 'rejected'), ('exact original direct and historical native-shaped source pins absent images textures', 'passed'), ('exact no authored source image roster contradiction image-field', 'rejected'), ('exact no authored source image roster contradiction texture-field', 'rejected'), ('exact no authored source image roster contradiction nested-material-tex', 'rejected'), ('exact no authored source image roster contradiction other-material-tex', 'rejected'), ('exact no authored source image roster contradiction wrong-count', 'rejected'), ('exact preserved gzip and corrected historical decoded original SHA', 'passed'), ('same length historical compressed source tamper strict refusal', 'rejected'), ('exact modeled outside native root HTML geometry_capture', 'passed'), ('exact modeled outside native genuine Document geometry_capture', 'passed'), ('outside root typed contradiction geometry_capture targetIsCurrentRoot False', 'rejected'), ('outside root typed contradiction geometry_capture targetIsCurrentRoot 1', 'rejected'), ('outside root typed contradiction geometry_capture targetIsCurrentDocument True', 'rejected'), ('outside root typed contradiction geometry_capture targetConnected False', 'rejected'), ('outside root typed contradiction geometry_capture targetTag DIV', 'rejected'), ('outside root typed contradiction geometry_capture target foreign', 'rejected'), ('outside root typed contradiction geometry_capture id foreign', 'rejected'), ('outside root typed contradiction geometry_capture ownerDocument False', 'rejected'), ('outside root typed contradiction geometry_capture primary False', 'rejected'), ('outside root typed contradiction geometry_capture pointerId 8', 'rejected'), ('outside root typed contradiction geometry_capture pointerType mouse', 'rejected'), ('outside root typed contradiction geometry_capture x -7', 'rejected'), ('outside root typed contradiction geometry_capture y 288', 'rejected'), ('outside root typed contradiction geometry_capture button False', 'rejected'), ('outside root typed contradiction geometry_capture buttons False', 'rejected'), ('outside root typed contradiction geometry_capture nativeLost True', 'rejected'), ('outside root typed contradiction geometry_capture action token', 'rejected'), ('outside root typed contradiction geometry_capture at 900000', 'rejected'), ('exact modeled outside native root HTML union', 'passed'), ('exact modeled outside native genuine Document union', 'passed'), ('outside root typed contradiction union targetIsCurrentRoot False', 'rejected'), ('outside root typed contradiction union targetIsCurrentRoot 1', 'rejected'), ('outside root typed contradiction union targetIsCurrentDocument True', 'rejected'), ('outside root typed contradiction union targetConnected False', 'rejected'), ('outside root typed contradiction union targetTag DIV', 'rejected'), ('outside root typed contradiction union target foreign', 'rejected'), ('outside root typed contradiction union id foreign', 'rejected'), ('outside root typed contradiction union ownerDocument False', 'rejected'), ('outside root typed contradiction union primary False', 'rejected'), ('outside root typed contradiction union pointerId 8', 'rejected'), ('outside root typed contradiction union pointerType mouse', 'rejected'), ('outside root typed contradiction union x -7', 'rejected'), ('outside root typed contradiction union y 288', 'rejected'), ('outside root typed contradiction union button False', 'rejected'), ('outside root typed contradiction union buttons False', 'rejected'), ('outside root typed contradiction union nativeLost True', 'rejected'), ('outside root typed contradiction union action token', 'rejected'), ('outside root typed contradiction union at 900000', 'rejected'), ('outside exact phase additional trusted physical geometry_capture pointercancel', 'rejected'), ('outside exact phase additional trusted physical geometry_capture pointerdown', 'rejected'), ('outside exact phase additional trusted physical geometry_capture pointermove', 'rejected'), ('outside exact phase additional trusted physical geometry_capture pointerup', 'rejected'), ('outside exact phase additional trusted physical geometry_capture gotpointercapture', 'rejected'), ('outside exact phase additional trusted physical geometry_capture lostpointercapture', 'rejected'), ('outside exact phase separately retained compatibility geometry_capture', 'passed'), ('outside exact phase additional trusted physical union pointercancel', 'rejected'), ('outside exact phase additional trusted physical union pointerdown', 'rejected'), ('outside exact phase additional trusted physical union pointermove', 'rejected'), ('outside exact phase additional trusted physical union pointerup', 'rejected'), ('outside exact phase additional trusted physical union gotpointercapture', 'rejected'), ('outside exact phase additional trusted physical union lostpointercapture', 'rejected'), ('outside exact phase separately retained compatibility union', 'passed'), ('exact modeled original host one-pixel native scroll Promise capture', 'passed'), ('exact modeled original host no-writer neutral scroll capture', 'passed'), ('one-pixel host aligned native receipt contradiction capture wrong-native-method', 'rejected'), ('one-pixel host aligned native receipt contradiction capture direct-return', 'rejected'), ('one-pixel host aligned native receipt contradiction capture foreign-promise-prototype', 'rejected'), ('one-pixel host aligned native receipt contradiction capture brand-failure', 'rejected'), ('one-pixel host aligned native receipt contradiction capture forged-then', 'rejected'), ('one-pixel host aligned native receipt contradiction capture interrupted', 'rejected'), ('one-pixel host aligned native receipt contradiction capture fake-bool', 'rejected'), ('one-pixel host aligned native receipt contradiction capture extra-own-key', 'rejected'), ('one-pixel host aligned native receipt contradiction capture accessor-result', 'rejected'), ('one-pixel host aligned native receipt contradiction capture late-fulfillment', 'rejected'), ('one-pixel host aligned native receipt contradiction capture foreign-doc', 'rejected'), ('one-pixel host aligned native receipt contradiction capture fake-window-event', 'rejected'), ('one-pixel host aligned native receipt contradiction capture synthetic-scroll', 'rejected'), ('one-pixel host aligned native receipt contradiction capture duplicate-scroll', 'rejected'), ('one-pixel host aligned native receipt contradiction capture wrong-one-pixel', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-owner', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-raw', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-lease', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-source', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-write', 'rejected'), ('one-pixel host aligned native receipt contradiction capture changed-layout', 'rejected'), ('exact modeled original host one-pixel native scroll Promise union', 'passed'), ('exact modeled original host no-writer neutral scroll union', 'passed'), ('one-pixel host aligned native receipt contradiction union wrong-native-method', 'rejected'), ('one-pixel host aligned native receipt contradiction union direct-return', 'rejected'), ('one-pixel host aligned native receipt contradiction union foreign-promise-prototype', 'rejected'), ('one-pixel host aligned native receipt contradiction union brand-failure', 'rejected'), ('one-pixel host aligned native receipt contradiction union forged-then', 'rejected'), ('one-pixel host aligned native receipt contradiction union interrupted', 'rejected'), ('one-pixel host aligned native receipt contradiction union fake-bool', 'rejected'), ('one-pixel host aligned native receipt contradiction union extra-own-key', 'rejected'), ('one-pixel host aligned native receipt contradiction union accessor-result', 'rejected'), ('one-pixel host aligned native receipt contradiction union late-fulfillment', 'rejected'), ('one-pixel host aligned native receipt contradiction union foreign-doc', 'rejected'), ('one-pixel host aligned native receipt contradiction union fake-window-event', 'rejected'), ('one-pixel host aligned native receipt contradiction union synthetic-scroll', 'rejected'), ('one-pixel host aligned native receipt contradiction union duplicate-scroll', 'rejected'), ('one-pixel host aligned native receipt contradiction union wrong-one-pixel', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-owner', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-raw', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-lease', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-source', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-write', 'rejected'), ('one-pixel host aligned native receipt contradiction union changed-layout', 'rejected'), ('sole original host one-pixel bottom excess scope no other selector or larger spill', 'passed'), ('original case-bound host context capture healthy', 'passed'), ('original case-bound host context capture neutral', 'passed'), ('original case-bound host context capture early-neutral', 'passed'), ('original host case-context contradiction capture coherent-foreign-raw', 'rejected'), ('original host case-context contradiction capture coherent-foreign-client', 'rejected'), ('original host case-context contradiction capture empty-source-controls', 'rejected'), ('original host case-context contradiction capture foreign-attachment', 'rejected'), ('original host case-context contradiction capture wrong-case', 'rejected'), ('original host case-context contradiction capture wrong-current-doc', 'rejected'), ('original host case-context contradiction capture wrong-native-viewport', 'rejected'), ('early native host cannot invent attachment capture', 'rejected'), ('neutral native host cannot retain active lease capture', 'rejected'), ('original case-bound host context union healthy', 'passed'), ('original case-bound host context union neutral', 'passed'), ('original case-bound host context union early-neutral', 'passed'), ('original host case-context contradiction union coherent-foreign-raw', 'rejected'), ('original host case-context contradiction union coherent-foreign-client', 'rejected'), ('original host case-context contradiction union empty-source-controls', 'rejected'), ('original host case-context contradiction union foreign-attachment', 'rejected'), ('original host case-context contradiction union wrong-case', 'rejected'), ('original host case-context contradiction union wrong-current-doc', 'rejected'), ('original host case-context contradiction union wrong-native-viewport', 'rejected'), ('early native host cannot invent attachment union', 'rejected'), ('neutral native host cannot retain active lease union', 'rejected'), ('actual encoded modeled exact host native alignment and crop receipt', 'passed'), ('measured host spill cannot omit native alignment receipt', 'rejected'), ('native host alignment cannot borrow wrong current source document', 'rejected'), ('host alignment must follow actual current native navigation host clock', 'rejected'), ('host alignment receipt cannot be reused by another image name', 'rejected'), ('full modeled host image coherent foreign raw cannot replace native case context', 'rejected'), ('full modeled host image coherent foreign client cannot replace native preaction client', 'rejected'), ('exact scoped native scroll method continuation static syntax', 'passed'), ('exact authored whole shot local PNG path old pinned PW MIME refusal new path early', 'passed'), ('exact authored whole shot local PNG path old pinned PW MIME refusal new path authority', 'passed'), ('exact authored whole shot local PNG path old pinned PW MIME refusal new path shared', 'passed'), ('exact authored whole shot local PNG path old pinned PW MIME refusal new path consent', 'passed'), ('exact authored whole shot local PNG path old pinned PW MIME refusal new path gl', 'passed'), ('exact authored original no-spill PNG path both versions unchanged', 'passed'), ('original exact codec and modeled full-capacity storage shrinking reset commit versus growing remove no commit', 'passed'), ('exact modeled quota capture reset', 'passed'), ('quota capture reset boolean-max', 'rejected'), ('quota capture reset capacity-not-equal', 'rejected'), ('quota capture reset no-plus-one-error', 'rejected'), ('quota capture reset no-last-error', 'rejected'), ('quota capture reset foreign-fill-raw', 'rejected'), ('quota capture reset wrong-fresh-page', 'rejected'), ('quota capture reset foreign-lease', 'rejected'), ('quota capture reset missing-writer', 'rejected'), ('quota capture reset wrong-native-owner', 'rejected'), ('quota capture reset foreign-source', 'rejected'), ('quota capture reset foreign-doc', 'rejected'), ('quota capture reset wrong-click', 'rejected'), ('quota capture reset synthetic-click', 'rejected'), ('quota capture reset write-clock-before-click', 'rejected'), ('quota capture reset boolean-clock', 'rejected'), ('quota capture reset wrong-original-setter-raw', 'rejected'), ('quota capture reset wrong-setter-error', 'rejected'), ('quota capture reset wrong-final-raw', 'rejected'), ('quota capture reset wrong-dom-sequence', 'rejected'), ('quota capture reset wrong-status', 'rejected'), ('exact modeled quota capture remove', 'passed'), ('quota capture remove boolean-max', 'rejected'), ('quota capture remove capacity-not-equal', 'rejected'), ('quota capture remove no-plus-one-error', 'rejected'), ('quota capture remove no-last-error', 'rejected'), ('quota capture remove foreign-fill-raw', 'rejected'), ('quota capture remove wrong-fresh-page', 'rejected'), ('quota capture remove foreign-lease', 'rejected'), ('quota capture remove missing-writer', 'rejected'), ('quota capture remove wrong-native-owner', 'rejected'), ('quota capture remove foreign-source', 'rejected'), ('quota capture remove foreign-doc', 'rejected'), ('quota capture remove wrong-click', 'rejected'), ('quota capture remove synthetic-click', 'rejected'), ('quota capture remove write-clock-before-click', 'rejected'), ('quota capture remove boolean-clock', 'rejected'), ('quota capture remove wrong-original-setter-raw', 'rejected'), ('quota capture remove wrong-setter-error', 'rejected'), ('quota capture remove wrong-final-raw', 'rejected'), ('quota capture remove wrong-dom-sequence', 'rejected'), ('quota capture remove wrong-status', 'rejected'), ('exact modeled quota union reset', 'passed'), ('quota union reset boolean-max', 'rejected'), ('quota union reset capacity-not-equal', 'rejected'), ('quota union reset no-plus-one-error', 'rejected'), ('quota union reset no-last-error', 'rejected'), ('quota union reset foreign-fill-raw', 'rejected'), ('quota union reset wrong-fresh-page', 'rejected'), ('quota union reset foreign-lease', 'rejected'), ('quota union reset missing-writer', 'rejected'), ('quota union reset wrong-native-owner', 'rejected'), ('quota union reset foreign-source', 'rejected'), ('quota union reset foreign-doc', 'rejected'), ('quota union reset wrong-click', 'rejected'), ('quota union reset synthetic-click', 'rejected'), ('quota union reset write-clock-before-click', 'rejected'), ('quota union reset boolean-clock', 'rejected'), ('quota union reset wrong-original-setter-raw', 'rejected'), ('quota union reset wrong-setter-error', 'rejected'), ('quota union reset wrong-final-raw', 'rejected'), ('quota union reset wrong-dom-sequence', 'rejected'), ('quota union reset wrong-status', 'rejected'), ('exact modeled quota union remove', 'passed'), ('quota union remove boolean-max', 'rejected'), ('quota union remove capacity-not-equal', 'rejected'), ('quota union remove no-plus-one-error', 'rejected'), ('quota union remove no-last-error', 'rejected'), ('quota union remove foreign-fill-raw', 'rejected'), ('quota union remove wrong-fresh-page', 'rejected'), ('quota union remove foreign-lease', 'rejected'), ('quota union remove missing-writer', 'rejected'), ('quota union remove wrong-native-owner', 'rejected'), ('quota union remove foreign-source', 'rejected'), ('quota union remove foreign-doc', 'rejected'), ('quota union remove wrong-click', 'rejected'), ('quota union remove synthetic-click', 'rejected'), ('quota union remove write-clock-before-click', 'rejected'), ('quota union remove boolean-clock', 'rejected'), ('quota union remove wrong-original-setter-raw', 'rejected'), ('quota union remove wrong-setter-error', 'rejected'), ('quota union remove wrong-final-raw', 'rejected'), ('quota union remove wrong-dom-sequence', 'rejected'), ('quota union remove wrong-status', 'rejected'), ('authored QA quota helper modeled identical original native-call count and old GL result shape with observed receipt', 'passed'), ('residual quota capture reset exact modeled current peer and typed clock custody', 'passed'), ('residual quota capture reset foreign-origin', 'rejected'), ('residual quota capture reset wrong-frame-owner', 'rejected'), ('residual quota capture reset numeric-distinct-window', 'rejected'), ('residual quota capture reset foreign-content-window', 'rejected'), ('residual quota capture reset foreign-content-document', 'rejected'), ('residual quota capture reset same-peer-doc', 'rejected'), ('residual quota capture reset foreign-peer-url', 'rejected'), ('residual quota capture reset wrong-storage-receiver', 'rejected'), ('residual quota capture reset same-storage-receiver', 'rejected'), ('residual quota capture reset non-native-setter', 'rejected'), ('residual quota capture reset foreign-current-fill-doc', 'rejected'), ('residual quota capture reset negative-fill-clock', 'rejected'), ('residual quota capture reset fill-after-audit', 'rejected'), ('residual quota capture reset bool-peer-clock', 'rejected'), ('residual quota capture reset search-count-contradiction', 'rejected'), ('residual quota capture reset search-ordinal-bool', 'rejected'), ('residual quota capture reset search-native-error', 'rejected'), ('residual quota capture reset final-set-not-undefined', 'rejected'), ('residual quota capture reset extra-write-not-refused', 'rejected'), ('residual quota capture reset plus-one-length-wrong', 'rejected'), ('residual quota capture reset wrong-pad-pattern', 'rejected'), ('residual quota capture reset wrong-pad-length', 'rejected'), ('residual quota capture reset out-of-order-read', 'rejected'), ('residual quota capture reset wrong-station-raw', 'rejected'), ('residual quota capture reset wrong-station-key', 'rejected'), ('residual quota capture reset initial-observed-future', 'rejected'), ('residual quota capture reset initial-observed-bool', 'rejected'), ('residual quota capture reset native-attachment-bool-count', 'rejected'), ('residual quota capture reset native-attachment-numeric-true', 'rejected'), ('residual quota capture reset initial-revision', 'rejected'), ('residual quota capture reset before-revision', 'rejected'), ('residual quota capture reset after-revision', 'rejected'), ('residual quota capture reset wrong-exclusive-caption', 'rejected'), ('residual quota capture reset coherent-bool-doc', 'rejected'), ('residual quota capture reset coherent-bool-attachment', 'rejected'), ('residual quota capture reset coherent-wrong-revision', 'rejected'), ('residual quota capture reset extra-search-write', 'rejected'), ('residual quota capture remove exact modeled current peer and typed clock custody', 'passed'), ('residual quota capture remove foreign-origin', 'rejected'), ('residual quota capture remove wrong-frame-owner', 'rejected'), ('residual quota capture remove numeric-distinct-window', 'rejected'), ('residual quota capture remove foreign-content-window', 'rejected'), ('residual quota capture remove foreign-content-document', 'rejected'), ('residual quota capture remove same-peer-doc', 'rejected'), ('residual quota capture remove foreign-peer-url', 'rejected'), ('residual quota capture remove wrong-storage-receiver', 'rejected'), ('residual quota capture remove same-storage-receiver', 'rejected'), ('residual quota capture remove non-native-setter', 'rejected'), ('residual quota capture remove foreign-current-fill-doc', 'rejected'), ('residual quota capture remove negative-fill-clock', 'rejected'), ('residual quota capture remove fill-after-audit', 'rejected'), ('residual quota capture remove bool-peer-clock', 'rejected'), ('residual quota capture remove search-count-contradiction', 'rejected'), ('residual quota capture remove search-ordinal-bool', 'rejected'), ('residual quota capture remove search-native-error', 'rejected'), ('residual quota capture remove final-set-not-undefined', 'rejected'), ('residual quota capture remove extra-write-not-refused', 'rejected'), ('residual quota capture remove plus-one-length-wrong', 'rejected'), ('residual quota capture remove wrong-pad-pattern', 'rejected'), ('residual quota capture remove wrong-pad-length', 'rejected'), ('residual quota capture remove out-of-order-read', 'rejected'), ('residual quota capture remove wrong-station-raw', 'rejected'), ('residual quota capture remove wrong-station-key', 'rejected'), ('residual quota capture remove initial-observed-future', 'rejected'), ('residual quota capture remove initial-observed-bool', 'rejected'), ('residual quota capture remove native-attachment-bool-count', 'rejected'), ('residual quota capture remove native-attachment-numeric-true', 'rejected'), ('residual quota capture remove initial-revision', 'rejected'), ('residual quota capture remove before-revision', 'rejected'), ('residual quota capture remove after-revision', 'rejected'), ('residual quota capture remove wrong-exclusive-caption', 'rejected'), ('residual quota capture remove coherent-bool-doc', 'rejected'), ('residual quota capture remove coherent-bool-attachment', 'rejected'), ('residual quota capture remove coherent-wrong-revision', 'rejected'), ('residual quota capture remove extra-search-write', 'rejected'), ('residual quota union reset exact modeled current peer and typed clock custody', 'passed'), ('residual quota union reset foreign-origin', 'rejected'), ('residual quota union reset wrong-frame-owner', 'rejected'), ('residual quota union reset numeric-distinct-window', 'rejected'), ('residual quota union reset foreign-content-window', 'rejected'), ('residual quota union reset foreign-content-document', 'rejected'), ('residual quota union reset same-peer-doc', 'rejected'), ('residual quota union reset foreign-peer-url', 'rejected'), ('residual quota union reset wrong-storage-receiver', 'rejected'), ('residual quota union reset same-storage-receiver', 'rejected'), ('residual quota union reset non-native-setter', 'rejected'), ('residual quota union reset foreign-current-fill-doc', 'rejected'), ('residual quota union reset negative-fill-clock', 'rejected'), ('residual quota union reset fill-after-audit', 'rejected'), ('residual quota union reset bool-peer-clock', 'rejected'), ('residual quota union reset search-count-contradiction', 'rejected'), ('residual quota union reset search-ordinal-bool', 'rejected'), ('residual quota union reset search-native-error', 'rejected'), ('residual quota union reset final-set-not-undefined', 'rejected'), ('residual quota union reset extra-write-not-refused', 'rejected'), ('residual quota union reset plus-one-length-wrong', 'rejected'), ('residual quota union reset wrong-pad-pattern', 'rejected'), ('residual quota union reset wrong-pad-length', 'rejected'), ('residual quota union reset out-of-order-read', 'rejected'), ('residual quota union reset wrong-station-raw', 'rejected'), ('residual quota union reset wrong-station-key', 'rejected'), ('residual quota union reset initial-observed-future', 'rejected'), ('residual quota union reset initial-observed-bool', 'rejected'), ('residual quota union reset native-attachment-bool-count', 'rejected'), ('residual quota union reset native-attachment-numeric-true', 'rejected'), ('residual quota union reset initial-revision', 'rejected'), ('residual quota union reset before-revision', 'rejected'), ('residual quota union reset after-revision', 'rejected'), ('residual quota union reset wrong-exclusive-caption', 'rejected'), ('residual quota union reset coherent-bool-doc', 'rejected'), ('residual quota union reset coherent-bool-attachment', 'rejected'), ('residual quota union reset coherent-wrong-revision', 'rejected'), ('residual quota union reset extra-search-write', 'rejected'), ('residual quota union remove exact modeled current peer and typed clock custody', 'passed'), ('residual quota union remove foreign-origin', 'rejected'), ('residual quota union remove wrong-frame-owner', 'rejected'), ('residual quota union remove numeric-distinct-window', 'rejected'), ('residual quota union remove foreign-content-window', 'rejected'), ('residual quota union remove foreign-content-document', 'rejected'), ('residual quota union remove same-peer-doc', 'rejected'), ('residual quota union remove foreign-peer-url', 'rejected'), ('residual quota union remove wrong-storage-receiver', 'rejected'), ('residual quota union remove same-storage-receiver', 'rejected'), ('residual quota union remove non-native-setter', 'rejected'), ('residual quota union remove foreign-current-fill-doc', 'rejected'), ('residual quota union remove negative-fill-clock', 'rejected'), ('residual quota union remove fill-after-audit', 'rejected'), ('residual quota union remove bool-peer-clock', 'rejected'), ('residual quota union remove search-count-contradiction', 'rejected'), ('residual quota union remove search-ordinal-bool', 'rejected'), ('residual quota union remove search-native-error', 'rejected'), ('residual quota union remove final-set-not-undefined', 'rejected'), ('residual quota union remove extra-write-not-refused', 'rejected'), ('residual quota union remove plus-one-length-wrong', 'rejected'), ('residual quota union remove wrong-pad-pattern', 'rejected'), ('residual quota union remove wrong-pad-length', 'rejected'), ('residual quota union remove out-of-order-read', 'rejected'), ('residual quota union remove wrong-station-raw', 'rejected'), ('residual quota union remove wrong-station-key', 'rejected'), ('residual quota union remove initial-observed-future', 'rejected'), ('residual quota union remove initial-observed-bool', 'rejected'), ('residual quota union remove native-attachment-bool-count', 'rejected'), ('residual quota union remove native-attachment-numeric-true', 'rejected'), ('residual quota union remove initial-revision', 'rejected'), ('residual quota union remove before-revision', 'rejected'), ('residual quota union remove after-revision', 'rejected'), ('residual quota union remove wrong-exclusive-caption', 'rejected'), ('residual quota union remove coherent-bool-doc', 'rejected'), ('residual quota union remove coherent-bool-attachment', 'rejected'), ('residual quota union remove coherent-wrong-revision', 'rejected'), ('residual quota union remove extra-search-write', 'rejected'), ('quota peer epoch capture reset parent-epoch-equal', 'passed'), ('quota peer epoch capture reset fill-start-epoch-equal', 'passed'), ('quota peer epoch capture reset future-1e12', 'rejected'), ('quota peer epoch capture reset adjacent-above-fill-start', 'rejected'), ('quota peer epoch capture remove parent-epoch-equal', 'passed'), ('quota peer epoch capture remove fill-start-epoch-equal', 'passed'), ('quota peer epoch capture remove future-1e12', 'rejected'), ('quota peer epoch capture remove adjacent-above-fill-start', 'rejected'), ('quota peer epoch union reset parent-epoch-equal', 'passed'), ('quota peer epoch union reset fill-start-epoch-equal', 'passed'), ('quota peer epoch union reset future-1e12', 'rejected'), ('quota peer epoch union reset adjacent-above-fill-start', 'rejected'), ('quota peer epoch union remove parent-epoch-equal', 'passed'), ('quota peer epoch union remove fill-start-epoch-equal', 'passed'), ('quota peer epoch union remove future-1e12', 'rejected'), ('quota peer epoch union remove adjacent-above-fill-start', 'rejected')];assert len(py['cases'])==len(expected) and len({x['name']for x in py['cases']})==len(expected) and all(x=={'name':name,outcome:True}for x,(name,outcome)in zip(py['cases'],expected))
 if case!='normal':return
 a=read(p/'qa-static22.json');b=read(p/'qa-static24.json');assert a['scope']==b['scope']=='local CPU modeled original geometry and adverse evidence only' and a==b;names=['exact-modeled-original-source-fields','foreign-current-owner','root-scale-change','same-field-shifted-view','actual-unknown-normal-bytes','historical-raw-matrix-byte','stale-admitted-draw','bool-draw-counter','negative-clock','wrong-backing','wrong-asset','foreign-point','no-writer','wrong-source-material'];assert [r['name']for r in a['cases']]==names and [r['accepted']for r in a['cases']]==[True]+[False]*13

def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);ap.add_argument('--ref',default=BRANCH);a=ap.parse_args();assert re.fullmatch('[0-9a-f]{40}',a.head)and a.ref==BRANCH and a.run.isdigit();external={'GITHUB_RUN_ID':a.run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':a.head,'GITHUB_REF':a.ref};expected={f'am2100-1015-{c}'for c in CASES};assert {x.name for x in a.root.iterdir()if x.is_dir()}==expected
 result={}
 for case in CASES:
  p=a.root/f'am2100-1015-{case}';b=p/'browser';inv=verify_inventory(p,case,external);verify_static(p,case);r=read(b/'result.json');assert r['case']==case and r['verified']is True and r['error']is None and not r['visualFailures']and not read(b/'visual-failures.json');groups=read(b/'groups.json');assert [x['group']for x in groups]==r['groups'];G=group_roster(groups,case,read(p/'actual-compiled-locator.json')['path']);direct_reference(p,b,G)
  n,receipts,blobs=body_proof(p,b,case);raw,seed=raw_proof(p,b);assert raw==r['raws']and n==r['requests']==r['responses']==r['finished'];images=read(b/'images.json');assert len(images)==r['images']and len({x['path']for x in images})==len(images);assert {str(p.relative_to(b))for p in (b/'host-alignments').glob('*.json')}=={x['alignmentPath']for x in images if x['alignmentPath'] is not None}
  for x in images:image_replay(b,x)
  marker=sum(markers(read(f))for f in b.rglob('*.json')if f.name!='exact-utf8-mime-manifest.json');assert (marker>0)==(case=='consent');cls=read(b/'console-classification.json');con=read(b/'console.json');assert cls['messages']==con and cls['byType']==dict(collections.Counter(x['type']for x in con))and cls['byType']==r['consoleLevels'];extra=None
  if case=='normal':extra=normal(b,G,seed)
  elif case=='early':early(G,seed);assert all(G['initial-exact-'+k+'-denial-before-source']['audit']['attachment']=={'count':0,'contextCount':0}for k in ['read','accessor'])
  elif case=='authority':authority(G,seed)
  elif case in ['shared','gl']:shared(G,case,seed)
  elif case=='consent':consent(b,G,seed)
  elif case=='visual':extra=visual(b,G)
  elif case=='pointer':extra=pointer(b,G)
  elif case=='narrow':extra=narrow(b,G,seed)
  elif case=='integrity':
   z=G['same-length-poison-fail-closed'];assert z['held']['mainReceipt']['completedAt']<=z['held']['completedAt']<=z['releasedStartedAt']<=z['releasedFinishedAt'];assert_neutral(z['audit']);assert z['audit']['raw']==G['one-exact-direct-source-and-solver-Blob']['audit']['raw']==seed['fixtures']['round']['raw']and not z['audit']['writes']and not z['audit']['leases']and z['audit']['contexts']==z['audit']['draws']==0 and z['audit']['attachment']=={'count':0,'contextCount':0}and z['lease']['distinct']and z['lease']['acquired']and not z['evidence']['leases']and not any(x['type']=='text/javascript'for x in z['evidence']['blobs'])
  elif case=='lifecycle':
   z=G['native-pagehide-and-exact-reentry'];before,after=reentry_pagehide(b,z);assert_neutral(after);z=G['native-pending-offer-pagehide-no-observed-delivery'];assert_document(b,z['before']);assert z['successor']['distinct']and z['successor']['acquired']and not any(x['kind']=='delivery'for x in z['events']['lease']);before,after=pagehide_pair(z['events'],z['before']['raw'],z['before']);assert_neutral(after)
  result[case]={'files':inv,'groups':len(groups),'raws':raw,'nativeRequests':n,'namedSourceReceipts':receipts,'blobRequests':blobs,'images':len(images),'malformedMarkers':marker,'consoleLevels':cls['byType'],'extra':extra}
 print(json.dumps({'status':'actual bounded standalone original documentary geometry and fictional dry-state evidence verified','sourceScope':'no actual hardware control, connection, output, calibration, measurement, biology, native Palace, Quest or deployment claim','external':external,'caseCount':len(result),'cases':result},indent=2))
if __name__=='__main__':main()
