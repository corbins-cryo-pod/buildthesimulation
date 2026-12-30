#!/usr/bin/env python3
"""Independent evidence replay: exact files, native HTTP/Blob/body, canonical custody, visuals and ideal science."""
import argparse,base64,collections,csv,hashlib,io,json,math,os,pathlib,re,struct,urllib.parse
from PIL import Image
CASES=['normal','early','authority','shared','consent','gl','visual','pointer','narrow','integrity','lifecycle']
BRANCH='refs/heads/equipment/qa-10-13-neuropixels-native-order-hover-feecaba';ROUTE='/simulations/equipment/10-13/simulator/'
MODEL='/models/neuropixels-engineering/models/neuropixels-shank.glb';MODEL_SHA='cece4752789eef49aaab1cf4937417740678ea08d40744828283ae74beaa23ca'
POISON_SHA='d1a6f7290a52ad34904096d2ca7f77b388837eb1e99a78320c93e339ff1ac83a'
TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb'
SOLVER='/equipment/10-13/solver.mjs';SOLVER_SHA='8b5855f7d3ab2e650fb53662722ff21d7fb51f6354dbb4334a9b0110df00e5a3'
SOURCES={'/models/neuropixels-engineering/models/neuropixels-shank.glb': (886644, 'cece4752789eef49aaab1cf4937417740678ea08d40744828283ae74beaa23ca', 'model/gltf-binary'), '/models/neuropixels-engineering/models/neuropixels-reference-assembly.glb': (2025284, '13cb20be8d7f4fc36457a47d3977618754830deaa6f6ffb4a13f0fb7fff15421', 'model/gltf-binary'), '/simulations/crystal-palace/working-models/10-13.glb.gz': (1097036, 'b105526ef44f93c027ffd8a41638b1f933884a9a2c10fb45a2d4c2cc5851d7bf', 'application/gzip'), '/models/neuropixels-engineering/electrode-coordinates.csv': (33032, 'f542eff9378d0c3d1c929c5ba099e70dd64867e0113223d71f4b6581aabb1ad0', 'text/csv; charset=utf-8'), '/equipment/10-13/solver.mjs': (6454, '8b5855f7d3ab2e650fb53662722ff21d7fb51f6354dbb4334a9b0110df00e5a3', 'text/javascript; charset=utf-8'), '/equipment/10-13/example-fixture.json': (265, 'e2f78c59a4beadcff17215ee7f9492492bedc05b13dab51bb445495aa7f14933', 'application/json; charset=utf-8'), '/models/neuropixels-engineering/specification.json': (3414, '1a0813abf85377a644e31cdb35c7ac02b6dff0ad7b56972d7f9097f02d0fb20e', 'application/json; charset=utf-8')}
SOURCE_IMAGES={'b1ca40dda0a472d6ccc28cf5c6b4c97dbaebff3fea096b399a69f56107b0691a': 609761, '15eef0f8cbd6165bb509cd726eba32e6baf48c70f5f3eb2b62a79775059e4fd5': 9156, 'a54986a2bfd2cb584f57d76420485080d11573f727b05199064692c5f655c876': 753752, 'b980c3009da382b5369ff0a5ddd34d5bc50fb932a8036b10d785ca2a4d9ab63c': 79264}
SOURCE_IMAGE_COUNTS={'b1ca40dda0a472d6ccc28cf5c6b4c97dbaebff3fea096b399a69f56107b0691a': 2, '15eef0f8cbd6165bb509cd726eba32e6baf48c70f5f3eb2b62a79775059e4fd5': 2, 'a54986a2bfd2cb584f57d76420485080d11573f727b05199064692c5f655c876': 1, 'b980c3009da382b5369ff0a5ddd34d5bc50fb932a8036b10d785ca2a4d9ab63c': 1}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
KEY='bts.equipment.10-13.passive-custody.v1';UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
REQUIRED={'normal': ['actual-fixed-default-report', 'exact-default-reload', 'virtual-index-only-and-display-shift'], 'early': ['early-native-preflight-exact-body-remove', 'early-native-preflight-exact-body-clear-A', 'early-native-preflight-exact-body-B-A', 'early-benign-blank-native-peer-readonly', 'initial-exact-read-denial-before-source', 'initial-exact-accessor-denial-before-source'], 'authority': ['captured-B-A', 'captured-clear-A', 'healthy-deferred-theme-native-task', 'retired-native-theme-no-rearm', 'foreign-session-synthetic-inert'], 'shared': ['actual-original-shared-stale-before-getter'], 'consent': ['untrusted-buffer-inert', 'invalid-before-consent-0', 'invalid-before-consent-1', 'actual-trusted-file-affirm', 'actual-stale-open-consent-withdraw', 'actual-deferred-file-stale', 'exact-UTF16-forensic-repair', 'actual-cap127-128-seal-reserve', 'actual-origin-quota-no-commit'], 'gl': ['synthetic-loss-inert-native-healthy', 'true-pre-event-and-native-loss-no-write', 'true-native-restored-withdrawn'], 'visual': ['actual-fixed-light-shank-whole', 'actual-fixed-light-shank-side', 'actual-fixed-light-shank-site', 'actual-fixed-light-shank-tip', 'actual-fixed-light-assembly-whole', 'actual-fixed-light-assembly-side', 'actual-fixed-light-assembly-site', 'actual-fixed-light-history-whole', 'actual-fixed-dark-shank-whole', 'actual-fixed-dark-shank-side', 'actual-fixed-dark-shank-site', 'actual-fixed-dark-shank-tip', 'actual-fixed-dark-assembly-whole', 'actual-fixed-dark-assembly-side', 'actual-fixed-dark-assembly-site', 'actual-fixed-dark-history-whole'], 'pointer': ['native-original-site-click', 'synthetic-unknown-owner-inert', 'native-right-aux-inert', 'explicit-real-view-ABA-no-action', 'observed-real-layout-ABA-no-action', 'real-got-release-lost-before-up', 'native-touch-cancel-and-successor'], 'narrow': ['ordinary-320-light', 'ordinary-320-dark', 'ordinary-390-light', 'ordinary-390-dark', 'ordinary-768-light', 'ordinary-768-dark'], 'integrity': ['one-exact-direct-source-and-solver-Blob', 'same-length-poison-fail-closed'], 'lifecycle': ['native-pagehide-and-exact-reentry', 'native-pending-offer-pagehide-no-observed-delivery']}
def digest_file(root,row,key='path'):
 p=root/row[key];assert p.is_file()and not p.is_symlink()and SHA(p.read_bytes())==row['sha256'];return p

def verify_inventory(p,case,ext):
 m=read(p/'inventory.json');assert m['case']==case and m['external']==ext
 got={str(x.relative_to(p)):{'bytes':x.stat().st_size,'sha256':SHA(x.read_bytes())}for x in p.rglob('*')if x.is_file()and x!=p/'inventory.json'};assert got==m['files']and all(not x.is_symlink()for x in p.rglob('*'))
 assert read(p/'runner.json')['GITHUB_SHA']==ext['GITHUB_SHA'];assert read(p/'runner.json')['QA_CASE']==case
 return len(got)

def assert_neutral(a):
 d=a['dom'];assert d['authority']==d['graphics']=='false'and d['phase']=='unknown'and d['asset']is None and d['view']is None and not d['dialog']and d['chartChildren']==0
 for k in ['canvas','chart']:assert d[k]['hidden']and d[k]['display']=='none'and d[k]['aria']=='true'and d[k]['ready']is None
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
def native_blob_proof(b,blob,requests,responses,nativeAll,bindings,downloads):
 ids=set();pwids=set();module_count=0;docset=set()
 for z in blob:
  dc=(z['page'],z['document']);binding=bindings[dc];assert z['binding']==binding and dc not in docset;docset.add(dc)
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
   if isModule:assert start['type']=='Script'and len(p)==1 and not d and item['kind']=='solver-module'and c['sha256']==SOLVER_SHA and c['bytes']==6454 and c['revokedAt']>=c['at'];moduleURLs.add(url);module_count+=1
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
 rows=read(b/'native-model-server.json');state=read(b/'native-model-server-terminal.json');assert state['case']==case and state['caseVerified']is True and state['redFinal']is False and state['active']==0 and state['count']==len(rows)and state['distBytes']==886644 and state['distSHA256']==MODEL_SHA and state['distUnchanged']is True and state['distError']is None
 assert [x['ordinal']for x in rows]==list(range(1,len(rows)+1))
 def original_phase(r):
  header_array(r['requestHeaderArray'],r['requestHeaders']);header_array(r['responseHeaderArray'],r['responseHeaders'])
  assert r['phase']in ['original','poison'];epoch=0 if r['phase']=='original'else 1;sha=MODEL_SHA if epoch==0 else POISON_SHA
  assert r['epoch']==epoch and r['accepted']is True and r['refusal']is None and r['error']is None and r['complete']is True and r['method']=='GET'and r['path']==MODEL and r['status']==200 and r['bodyBytes']==886644 and r['bodySHA256']==sha and r['distSHA256']==MODEL_SHA and all(type(r[k])in [int,float]and math.isfinite(r[k])and r[k]>=0 for k in ['startedAt','finishedAt'])and r['startedAt']<=r['finishedAt']
  typed=typed_values(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',886644);return typed
 types=[original_phase(r)for r in rows];groups=read(b/'groups.json');g=[x for x in groups if x['group']=='standard-http-'+MODEL];assert len(g)==1 and g[0]['modelReceipt']==rows[0]and rows[0]['phase']=='original'and g[0]['typed']==types[0]and g[0]['sha256']==rows[0]['bodySHA256']==MODEL_SHA and g[0]['bytes']==886644
 def key(phase,h,typed,sha):return (phase,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
 actual={};pwm={};pwdocs={};docids=collections.defaultdict(set)
 for z in receipts:
  dc=(z['page'],z['document'])
  for x in z['matched']:
   if x['path']!=MODEL:continue
   n=x['native'];nid=(z['page'],n['id']);assert n==nativeAll[z['page']][n['id']] and n['document']==z['document'];phase='original'if z['valid']else'poison';sha=MODEL_SHA if z['valid']else POISON_SHA;assert x['bytes']==886644 and x['sha256']==sha and x['extra']['hasExtraInfo']is True and len(x['extra']['request'])==1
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
 assert len(actual)==len(poison)==886644 and SHA(actual)==MODEL_SHA and actual[-1]==130 and poison==actual[:-1]+bytes([actual[-1]^1])and SHA(poison)==POISON_SHA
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
   elif path==MODEL:assert y['bodyBytes']==y['distBytes']==886644 and y['distSHA256']==MODEL_SHA and y['bodySHA256']==(POISON_SHA if poison else MODEL_SHA)and y['sameDist']is(not poison)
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
  n=0 if z['denied']else 7;assert len(z['matched'])==len(z['playwright'])==n;dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs)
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
  for m in modules:assert m['origin'].startswith('http://127.0.0.1:')and m['sha256']==SOLVER_SHA and m['bytes']==6454 and m['revokedAt']>=m['at'] and len([v for v in z['requests']if v['kind']=='solver-module'and v['creation']==m])==1
  for x in z['requests']:
   i=x['request']['id'];assert i not in ids and i in R and x['request']==R[i]and x['response']==S[i]and x['creation']==creat[x['request']['url']];ids.add(i);c=x['creation'];assert c['sha256']==S[i]['bodySHA256']and c['bytes']==S[i]['bodyBytes']
   assert (x['kind']=='solver-module')==(x['request']['type']=='script')and (c['type']=='text/javascript')==(x['kind']=='solver-module');headers(R[i],S[i],c['type'])
  for x in z['downloads']:
   assert x in downloads and x['url']in creat;c=creat[x['url']];assert c['sha256']==x['sha256']and c['bytes']==x['bytes']and c['revokedAt']is not None;f=b/x['file'];assert SHA(f.read_bytes())==x['sha256']and f.stat().st_size==x['bytes']
 assert ids=={x['id']for x in req if x['url'].startswith('blob:')}
 native_blob_proof(b,blob,R,S,nativeAll,bindings,downloads)
 # Independent raw donor GLB chunk extraction, not just matching named hashes.
 import gzip
 images={};counts=collections.Counter()
 for path,(size,digest,mime) in SOURCES.items():
  if not path.endswith(('.glb','.glb.gz')):continue
  original=(b/'native-bodies'/str(digest+'.bin')).read_bytes();assert len(original)==size and SHA(original)==digest
  if path.endswith('.gz'):original=gzip.decompress(original);assert SHA(original)=='68c0544b3eda00930b022f26eba4d1f4523190c677072806ac0b80f866c0236b'
  magic,version,total,n,jtype=struct.unpack_from('<IIIII',original);assert (magic,version,total,jtype)==(0x46546c67,2,len(original),0x4e4f534a)
  glb=json.loads(original[20:20+n]);blen,btype=struct.unpack_from('<II',original,20+n);assert btype==0x004e4942 and 28+n+blen==len(original)
  for img in glb['images']:
   assert img['mimeType']=='image/png';v=glb['bufferViews'][img['bufferView']];assert v['buffer']==0;start=28+n+v.get('byteOffset',0);raw=original[start:start+v['byteLength']];h=SHA(raw);images[h]=len(raw);counts[h]+=1;assert (b/'native-bodies'/str(h+'.bin')).read_bytes()==raw
 assert images==SOURCE_IMAGES and counts==collections.Counter(SOURCE_IMAGE_COUNTS)
 pre=read(b/'native-pre-action-blobs.json');expected={(z['page'],z['document'])for z in read(b/'native-provenance.json')if z['valid']};assert {(z['page'],z['document'])for z in pre}==expected and len(pre)==len(expected)
 for z in pre:
  f=next(x for x in blob if (x['page'],x['document'])==(z['page'],z['document']));old=z['blob'];assert old['binding']==f['binding'] and all(x in f['native']for x in old['native'])and all(x in f['requests']for x in old['requests'])and all(x in f['created']for x in old['created'])
  assert len(old['native'])==len(old['created'])==len(old['requests'])==7 and not old['downloads']and not z['audit']['writes']and all(max(e['at']for e in x['native']['events'])<=z['completedAt']for x in old['native'])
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
  dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs) and {x['path']for x in z['sources']}==set(SOURCES)and len(z['sources'])==7
  for a in z['sources']:
   assert a['sameOriginalResponse']and a['sameNativeBuffer']and a['nativeResolved']and a['delivered']and a['bodyCalls']==1 and a['bodyArgs']==0 and a['responseAt']<=a['bodyCalledAt']<=a['nativeResolvedAt']<=a['nativeHashAt']<=a['deliveredAt'] and a['appDigestHex']==a['nativeSHA256']and len(a['appDigestCalls'])==1 and a['appDigestCalls'][0]['sameBuffer']and a['appDigestCalls'][0]['algorithm']=='SHA-256'and a['appDigestCalls'][0]['delivered']and a['appDigestCalls'][0]['at']>=a['deliveredAt']
   size,want,mime=spec(a['path'],z['valid']);assert a['nativeSHA256']==want and a['nativeBytes']==size and any((r['page'],r['document'])==dc and any(x['kind']=='direct-string-candidate'and x['path']==a['path']and x['sha256']==want and x['typed']==typed_values({},a['responseHeaders'],mime,size)for x in r['matched'])for r in receipts)
  good=z['valid']
  modules=[m for m in z['blobs']if m['type']=='text/javascript'];assert len(modules)==(1 if good else 0)
  if good:
   m=modules[0];assert m['sha256']==SOLVER_SHA and m['bytes']==6454 and m['revokedAt']is not None and any((r['page'],r['document'])==dc and any(x['kind']=='solver-module'and x['creation']['url']==m['url']for x in r['requests'])for r in blob)
 assert sorted(x['file']for z in blob for x in z['downloads'])==sorted(x['file']for x in downloads)
 flush_roster(req,read(b/'native-only-flush.json'),read(b/'groups.json'),case,receipts,blob,nativeAll,reads,ordinaryNative)
 return len(R),len(receipts),len(ids)
def expected_documents(case):
 roster={'normal':(2,),'early':(1,1,1,1,1,1),'authority':(1,1,1),'shared':(1,),'consent':(1,1,1,1,1,1),'gl':(1,1),'visual':(1,),'pointer':(1,1),'narrow':(1,1,1),'integrity':(1,1),'lifecycle':(3,2)}[case]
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
 standards=[ROUTE,*SOURCES,'/scripts/viewer-theme.js',locator,'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment/10-13/passive-session.mjs','/equipment/10-13/example-summary.json'];assert {n for n in names if n.startswith('standard-http-')}=={'standard-http-'+p for p in standards}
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
 sourcePins={TECH_PATH:(7033,TECH_SHA),**{p:(v[0],v[1])for p,v in SOURCES.items()},'/scripts/viewer-theme.js':(4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'),'/equipment/10-13/passive-session.mjs':(11747, '7492bbe92f57e9d76fbbeb793a6e82d6d465b2ae329c31f6c1cd39669b499535'),'/equipment/10-13/example-summary.json':(1433, '2c7953e1b612762a2d80f6ada9375713751cf5ae9c94d44f6ab5f1c406a09dcd'),}
def source_test_log(text):
 # Exact unique TAP summaries from the current approved 34-test source; do
 # not let a stale, duplicate, Boolean or fractional count stand in.
 for label,expected in [('tests',34),('pass',34),('fail',0)]:
  assert re.findall(r'^# '+label+r' (.*)$',text,re.M)==[str(expected)]
def raw_proof(p,b):
 raw=read(b/'raws.json');a=p/'actual-node22.json';z=p/'actual-node24.json';assert a.read_bytes()==z.read_bytes();v=read(a);assert len(v)==len(raw)>0
 for x,y in zip(raw,v):
  assert x['name']==y['name']and x['kind']==y['kind']
  if x['kind']=='corrupt':assert x['raw']is None and x['rawMalformed']==MARKER and y['marker']==MARKER and y['utf16SHA256']==SHA(b''.join(k.to_bytes(2,'little')for k in UNITS))
  else:
   assert x['raw']==y['raw']
   if y['raw']is not None:assert SHA(y['raw'].encode())==y['sha256']and base64.b64decode(y['utf16LE'])==y['raw'].encode('utf-16-le')and json.loads(y['raw'])['checkpoint']==y['state']
 seed=p/'node22-seeds.json';assert seed.read_bytes()==(p/'node24-seeds.json').read_bytes() and SHA(seed.read_bytes())=='208c1edd302388d5c0e7bf2a0e4aebec74e1b8e308c95cd1ac965df605734589'
 for n in ['node22-tests.log','node24-tests.log']:
  source_test_log((p/n).read_text())
 for k in ['node22-nominal-runtime.json','node24-nominal-runtime.json']:assert set(read(p/k)['reports'])=={'defaultReplay','highReplay','repeat','sealed'}
 return len(raw),read(seed)

def early(G,seed):
 A=seed['records']['site0']['raw'];B=seed['records']['site959']['raw']
 for name,expected in [('remove',None),('clear-A',A),('B-A',A)]:
  w=G['early-native-preflight-exact-body-'+name];assert w['native']['mainReceipt']['completedAt']<=w['native']['completedAt']<=w['peerSetupStartedAt']<=w['peerStartedAt']<=w['peerFinishedAt'];a=w['before'];pending=w['pending'];final=w['after'];m=next(x for x in final['sources']if x['path']==MODEL);assert_neutral(pending);assert_neutral(final);assert a['raw']==A and w['peer']['distinct']and w['peer']['rows'][-1]['rawAfter']==expected and w['lease']['distinct']and w['lease']['acquired'] and pending['raw']==final['raw']==expected
  assert pending['reads']==final['reads']==w['inert']['reads']and not pending['writes']and not final['writes']and not final['leases']and final['contexts']==final['draws']==0 and m['sameNativeBuffer']and m['nativeSHA256']==MODEL_SHA and m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']and not m['appDigestCalls']and 'appDigestHex'not in m and not any(x['type']=='text/javascript'for x in final['blobs'])
  assert any(x['isTrusted']and x['area']=='local'and (x['key']==KEY or x['key']is None)for x in pending['storageEvents'])
 for how in ['read','accessor']:
  z=G['initial-exact-'+how+'-denial-before-source'];a=z['audit'];f=z['final'];assert_neutral(a);assert a['raw']==f['raw']==A and not a['sources']and not f['sources']and not a['writes']and not a['leases']and a['contexts']==a['draws']==0 and z['native']['denied']and len(z['native']['matched'])==0 and z['lease']['acquired']
  assert a['reads']==f['reads']==(1 if how=='read'else 0)
 r=G['early-benign-blank-native-peer-readonly'];assert r['native']['mainReceipt']['completedAt']<=r['native']['completedAt']<=r['peerSetupStartedAt']<=r['peerStartedAt']<=r['peerFinishedAt'];assert r['peer']['distinct']and r['peer']['acquired']and r['before']['raw']is None and r['audit']['raw']is None and r['audit']['dom']['authority']=='false'and not r['audit']['writes']

def authority(G,seed):
 A=seed['records']['site0']['raw']
 for name in ['B-A','clear-A']:
  g=G['captured-'+name];rows=g['orderedEvent'];pre=rows[0];assert [x['phase']for x in rows]==['capture-before-source','capture-after-source','noncapture-after-theme']
  assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in rows)
  for x in rows[1:]:assert_neutral(x)
  f=g['final'];assert_neutral(f);assert f['raw']==A and f['reads']==pre['reads']and f['draws']==pre['draws']and not f['writes']and g['lease']['distinct']and g['lease']['acquired'] and g['peer']['rows'][-1]['rawAfter']==A
 g=G['retired-native-theme-no-rearm'];assert_neutral(g['before']);assert_neutral(g['after']);assert all(g['before'][k]==g['after'][k]for k in ['reads','draws','writes','raw','timers'])
 g=G['healthy-deferred-theme-native-task'];assert g['before']['raw']==g['after']['raw']and g['after']['dom']['authority']=='true' and any(x['deliveries']==1 and x['after']and x['error']is None for x in g['timers'])

def shared(G,case,seed):
 name='actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write';g=G[name];c=g['callback'];b,a=c['before'],c['after'];assert b['dom']['authority']=='true'and a['dom']['authority']=='false'and a['draws']==b['draws']and a['writes']==b['writes']and a['storageCount']==b['storageCount']and a['raw']==b['raw']and not a['dom']['canvas']['ready']and c['error']is None
 if case=='shared':assert a['reads']>b['reads'] and c['adversary']['peer']['rows'][0]['rawAfter']==seed['records']['site959']['raw'];assert_neutral(g['after'])
 else:assert a['reads']==b['reads']and a['nativeLoss']==b['nativeLoss']==0 and c['adversary']['actualLost'] and g['quota']['next']=='QuotaExceededError';assert_neutral(g['audit']);assert_neutral(G['true-native-restored-withdrawn']['audit']);assert not G['true-native-restored-withdrawn']['audit']['dom']['contextLost']

def consent(b,G,seed):
 A,B,C=[seed['records'][k]['raw']for k in ['site0','site959','bank1']]
 for name in ['invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale']:
  g=G[name];r=g['file'];data=(b/r['input']).read_bytes();assert len(data)==r['bytes']and SHA(data)==r['sha256']and len(r['native'])==2 and len(r['app'])==1 and [x['type']for x in r['native']]==['input','change']and all(x['trusted']and x['sha256']==r['sha256']and x['bytes']==r['bytes']for x in r['native'])and r['native'][0]['fileIdentity']==r['native'][1]['fileIdentity']==r['app'][0]['fileIdentity'] and len(r['clicks'])==1 and r['clicks'][0]['trusted']
  if name=='actual-trusted-file-affirm':assert g['audit']['raw']==B and len(g['audit']['writes'])==1 and any(x['trusted']and x['id']=='nc-affirm'for x in g['audit']['events'])
  elif 'stale' in name:assert_neutral(g['audit']);assert g['audit']['raw']==C and not g['audit']['writes']
  else:assert g['audit']['raw']==A and not g['audit']['writes']and not g['audit']['dom']['dialog']
 f=read(b/'forensic-pre-repair.json');expected=b''.join(x.to_bytes(2,'little')for x in UNITS);assert (b/f['exactDownload']['file']).read_bytes()==expected
 for x in ['before','afterDownload','preRepair']:assert f[x]['raw']is None and f[x]['rawMalformed']==MARKER and f[x]['units']==UNITS and not f[x]['writes']
 assert G['exact-UTF16-forensic-repair']['audit']['raw']==seed['records']['blank']['raw']and len(G['exact-UTF16-forensic-repair']['audit']['writes'])==1
 z=G['actual-cap127-128-seal-reserve']['audit'];assert z['raw']==seed['records']['cap128']['raw']and len(z['writes'])==1 and json.loads(z['raw'])['checkpoint']['sealed']is True
 z=G['actual-origin-quota-no-commit'];assert z['quota']['next']=='QuotaExceededError'and z['audit']['raw']==A and z['audit']['writes'][-1]['error']=='QuotaExceededError'

def assert_document(b,a):
 pre=read(b/'native-pre-action-blobs.json')
 candidates=[x for x in pre if (x['page'],x['document'])==(a['page'],a['document'])]
 assert len(candidates)==1;z=candidates[0]['audit']
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(z['page'],z['document'],z['url'],z['timeOrigin']) and (a['url'],a['timeOrigin'])==(candidates[0]['blob']['binding']['url'],z['timeOrigin'])
def native_clock(v):return type(v)in(int,float)and math.isfinite(v)and v>=0
def native_count(v):return type(v)is int and 0<=v<=9007199254740991
def same_retained_draw(a,b):
 keys=['ordinal','drawBefore','drawAfter','currentDraws','startedAt','endedAt','lastDraw','nativeMatte'];assert json.dumps([a[k]for k in keys],sort_keys=True)==json.dumps([b[k]for k in keys],sort_keys=True)
def frame_clock(g,a=None):
 counts=[g[k]for k in ('ordinal','drawBefore','drawAfter','currentDraws')];assert all(native_count(v)for v in counts)
 assert 0<counts[0]<=counts[2] and counts[1]<counts[2]==counts[3]
 times=[g[k]for k in ('startedAt','endedAt','at')];assert all(native_clock(v)for v in times) and times==sorted(times)
 if a is not None:assert native_count(a['draws']) and a['draws']==counts[3] and native_clock(a['timeOrigin'])
def replay_geometry(b,r):

 import subprocess
 f=digest_file(b,r);exe=pathlib.Path(__file__).with_name('qa-geometry-check.mjs');x=subprocess.run(['node',str(exe),str(f)],cwd=exe.parents[3],capture_output=True,text=True,timeout=90);assert x.returncode==0,x.stderr
 z=json.loads(x.stdout);assert z==r['proof'];a=r['audit'];ctx=z['context'];state=json.loads(a['raw'])['checkpoint']if a['raw'] is not None else {'bank':0,'channel':7,'yShiftUm':0}
 manifest=read(f);assert ctx['fixed']is(manifest['field'] is not None);assert_document(b,a);assert ctx['site']==state['bank']*384+state['channel'] and ctx['shift']==state['yShiftUm'] and ctx['view']==a['dom']['view']
 assert a['dom']['asset']==z['asset']and a['dom']['graphics']=='true'and a['dom']['authority']=='true';frame_clock(manifest['geometry'],a);assert native_count(z['ordinal']) and native_count(r['proof']['ordinal']) and z['ordinal']==r['proof']['ordinal']==manifest['geometry']['ordinal'];return z
def actual_crop(b,z):
 f=digest_file(b,z['view']);g=digest_file(b,z['crop']);im=Image.open(f).convert('RGB');crop=Image.open(g).convert('RGB');box=tuple(z['box']);assert im.size==(z['viewport']['width'],z['viewport']['height'])and z['viewport']['dpr']==1 and crop.size==tuple(z['crop']['size'])and im.crop(box).tobytes()==crop.tobytes()
 return crop
def spatial_replay(im,box,f,view,bg):
 v=f['visual'];assert f['context']['fixed']is f['context']['visual']is True and v and v['samplePoints']==[r['point']for r in v['rays']];support=[]
 for ray in v['rays']:
  hit=ray['nearest'];x,y=ray['point'];ix,iy=math.floor(x)-box[0],math.floor(y)-box[1]
  if hit is None or view=='site'and hit['siteId']!=f['context']['site']:continue
  assert (x%1,y%1)==(.5,.5) and 0<=ix<im.width and 0<=iy<im.height
  rgb=im.getpixel((ix,iy))
  if max(abs(a-b)for a,b in zip(rgb,bg))>=24:support.append({'point':[x,y],'nearest':hit,'pixel':list(rgb)})
 assert len({tuple(x['point'])for x in support})==len(support)>=8
 return support
def native_matte_replay(frame,mode,bg):
 m=frame['nativeMatte'];rgba=m['rgba'];expected={'light':[232,223,206],'dark':[26,25,23]}[mode]
 assert frame['contextSame']is True and frame['nativeLost']is False and m['sameContext']is True and m['method']in ('drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements')
 frame_clock(frame);assert native_count(m['drawOrdinal']) and m['drawOrdinal']==frame['drawBefore']+1<=frame['drawAfter']
 clock=[frame['startedAt'],m['at'],frame['endedAt'],frame['at']];assert all(native_clock(v)for v in clock) and clock==sorted(clock)
 assert len(rgba)==4 and all(type(v)in(int,float)and math.isfinite(v)and 0<=v<=1 for v in rgba) and rgba[3]==1
 assert [math.floor(v*255+.5)for v in rgba[:3]]==expected==list(bg)
 return m
def latest_visual_replay(pre,post,before,latest,after):
 frame_clock(pre,before['audit']);frame_clock(post,after)
 assert json.dumps(latest['audit'],sort_keys=True)==json.dumps(after,sort_keys=True) and after['dom']['authority']==after['dom']['graphics']=='true'
 assert tuple(before['audit'][k]for k in ('page','document','url','timeOrigin'))==tuple(after[k]for k in ('page','document','url','timeOrigin'))
 assert post['data']==pre['data'] and post['data']['camera']==before['proof']['camera'] and post['data']['canvas']['rect']==before['proof']['canvas']['rect']
 for f,r in [(pre,before),(post,latest)]:
  a=r['audit']['dom'];c=a['canvas'];v=f['data']['canvas'];p0=r['proof'];assert a['asset']==p0['asset'] and a['view']==p0['context']['view'] and a['graphics']==a['authority']=='true'
  assert c['hidden']is False and c['aria']is None and c['ready']=='true' and c['display']=='block' and c['visibility']=='visible' and v['owner']is v['connected']is True
  assert c['rect']==v['rect'] and c['bitmap']==v['bitmap'] and all(native_count(x)and x>0 for x in c['bitmap'])
 assert before['audit']['dom']['phase']==after['dom']['phase'] and before['audit']['dom']['theme']==after['dom']['theme']
 assert all(frame['lastDraw'][k]==frame['data'][k]for frame in (pre,post)for k in ('sceneUUID','owner','anchor','groups','history','ring','objects','camera'))
 assert native_count(before['proof']['ordinal']) and native_count(latest['proof']['ordinal']) and before['proof']['ordinal']==pre['ordinal'] and latest['proof']['ordinal']==post['ordinal']
 assert {k:v for k,v in before['proof'].items()if k!='ordinal'}=={k:v for k,v in latest['proof'].items()if k!='ordinal'} and pre['at']<=post['at']
 if pre['ordinal']==post['ordinal']:
  same_retained_draw(pre,post)
  kind='same retained actual admitted draw'
 else:
  assert post['ordinal']==pre['ordinal']+1 and post['drawBefore']==pre['drawAfter'] and pre['at']<=post['startedAt']
  kind='one contiguous subsequently retained actual admitted draw'
 return {'kind':kind,'beforeOrdinal':pre['ordinal'],'postOrdinal':post['ordinal'],'beforeDrawAfter':pre['drawAfter'],'postDrawBefore':post['drawBefore'],'postDrawAfter':post['drawAfter'],'outerAfterDraws':after['draws']}
def visual(b,G):
 counts=[];compare={};background={};stableIdentity=None;document=None
 for k in REQUIRED['visual']:
  z=G[k];_,_,mode,asset,view=k.split('-');assert (z['mode'],z['asset'],z['view'])==(mode,asset,view);fields={('shank','whole'):.0135,('shank','side'):.0135,('shank','site'):.00014,('shank','tip'):.00062,('assembly','whole'):.092,('assembly','side'):.092,('assembly','site'):.00014,('history','whole'):.42};assert z['field']==fields[(asset,view)];f=replay_geometry(b,z['geometry']);im=actual_crop(b,z['image']);bg,n=collections.Counter(im.getdata()).most_common(1)[0];ink=sum(c for p,c in collections.Counter(im.getdata()).items()if max(abs(x-y)for x,y in zip(p,bg))>=24)
  assert list(bg)==z['background']and n==z['backgroundCount']and ink==z['sourceInk24']and len(set(im.getdata()))==z['uniqueColors']>2 and ink>=8
  assert z['owner']is True and z['geometry']['audit']['raw']==z['after']['raw']is None and z['after']['writes']==z['geometry']['audit']['writes']==[] and z['after']['dom']['theme']==z['mode'] and f['field']==z['field']
  pre=read(digest_file(b,z['geometry']))['geometry'];post=read(b/z['postNative']);latest=z['postFrame'];latestProof=replay_geometry(b,latest)
  full=read(digest_file(b,latest));assert json.dumps(full['geometry'],sort_keys=True)==json.dumps(post,sort_keys=True)
  original=read(digest_file(b,z['geometry']));assert {k:v for k,v in full.items()if k!='geometry'}=={k:v for k,v in original.items()if k!='geometry'}
  assert latestProof==latest['proof'];assert z['postCustody']==latest_visual_replay(pre,post,z['geometry'],latest,z['after'])
  assert z['nativeMatte']=={'before':native_matte_replay(pre,mode,bg),'after':native_matte_replay(post,mode,bg)}
  d=pre['data'];a=z['geometry']['audit'];doc=(a['url'],a['timeOrigin']);assert doc==(z['after']['url'],z['after']['timeOrigin'])
  identity={k:d[k]for k in ['sceneUUID','owner','anchor','groups','history','ring','meshArrays','instances']}
  identity['objects']=[{k:x[k]for k in ['uuid','name','type','parent','children','matrix','matrix64','world','matrixAutoUpdate','siteId','sourceMesh','geometry','material','materialName','materialRecord','side','count']}for x in d['objects']]
  if stableIdentity is None:stableIdentity=identity;document=doc
  else:assert identity==stableIdentity and doc==document
  # Independently recompute native spatial contrast at exact true source
  # pixel-centre rays; global colour specks cannot satisfy the source proof.
  support=spatial_replay(im,z['image']['box'],f,z['view'],bg);assert z['spatial']==support

  rect=f['canvas']['rect'];assert z['image']['box']==[math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['x']+rect['w']),math.ceil(rect['y']+rect['h'])]
  c=(z['asset'],z['view']);camera={k:v for k,v in f['camera'].items()if k!='uuid'}
  if c in compare:assert compare[c]==camera
  else:compare[c]=camera
  if z['view'] in ['whole','side']:assert f['projection'] and all(abs(x)<1 for x in f['projection']['minNDC']+f['projection']['maxNDC'])
  if z['view']=='site':assert len(f['rays'])==5 and all(x['nearest']['siteId']==7 and x['nearest']['sourceUUID']==f['planned']['sourceUUID']for x in f['rays'])
  if z['asset']=='history':
   r=z['historyStatic'];assert r['ray']in f['rays'] and r['ray']['nearest']['siteId']is None and not r['after']['writes'] and r['after']['raw'] is None
   trusted_pair(r['down'],r['up'],r['after']['events'],'mouse');assert [r['down']['x'],r['down']['y']]==r['ray']['point']
  if 'backdrop'in z:
   corners=[list(im.getpixel((int(im.width*x),int(im.height*y))))for x in [.03,.97]for y in [.03,.97]];assert corners==z['backdrop']['corners'];background[z['mode']]=z['backdrop']
  counts.append({'group':k,'sourceVertices':f['projection']['vertices']if f['projection']else None,'ink':ink,'camera':camera})
 assert len(compare)==8 and set(background)=={'light','dark'} and background['light']['css']!=background['dark']['css'] and max(sum(x)-sum(y)for x,y in zip(background['light']['corners'],background['dark']['corners']))>=60
 return counts
def trusted_event(e,kind,modality,events):
 assert events.count(e)==1 and e['id']==e['target']=='nc-model'and e['targetIsCurrentCanvas']is e['targetIsCanvas']is True and e['nativeLost']is False and e['type']==kind and e['trusted']is True and e['primary']is True and e['currentWindow']is True and e['pointerType']==modality and type(e['pointerId'])is int and e['targetTag']=='CANVAS' and e['ownerDocument']is True and isinstance(e['url'],str) and all(native_clock(e[k])for k in ['at','timeOrigin']) and all(type(e[k])in (int,float)and math.isfinite(e[k])for k in ['x','y'])
def gesture_roster(before,after,expected,modality):
 assert (before['page'],before['document'],before['url'],before['timeOrigin'])==(after['page'],after['document'],after['url'],after['timeOrigin'])
 n=len(before['events']);assert after['events'][:n]==before['events']
 rows=[e for e in after['events'][n:]if e['trusted']is True and e['id']=='nc-model' and e['type']in ['pointerdown','pointerup','pointercancel']]
 assert rows==expected
 for e in rows:
  trusted_event(e,e['type'],modality,after['events']);assert (e['url'],e['timeOrigin'])==(after['url'],after['timeOrigin'])
 return rows
def trusted_pair(d,u,events,modality):
 trusted_event(d,'pointerdown',modality,events);trusted_event(u,'pointerup',modality,events);assert (d['url'],d['timeOrigin'])==(u['url'],u['timeOrigin']) and d['pointerId']==u['pointerId']and d['at']<=u['at'] and type(d['button'])is type(d['buttons'])is type(u['button'])is type(u['buttons'])is int and d['button']==u['button']==0 and d['buttons']==1 and u['buttons']==0
def exclusive_client(p):
 assert len(p['held'])==1 and not p['pending']
 x=p['held'][0];assert x['name']==KEY and x['mode']=='exclusive'and type(x['clientId'])is str and x['clientId'];return x['clientId']
def pointer_probe(b,z,site=7):
 f=replay_geometry(b,z['geometry']);p=z['probe'];a=z['audit'];native=read(digest_file(b,z['nativeProbe']));other=read(digest_file(b,z['geometry']))['geometry']
 frame_clock(native,a);frame_clock(other,a);same_retained_draw(native,other);assert native_clock(p['at']) and native_clock(p['timeOrigin']);assert native['ordinal']==other['ordinal'] and native['data']==other['data'] and native['currentDraws']==other['currentDraws']==a['draws'] and native['endedAt']<=native['at']<=p['at']<=other['at']
 assert p['sameCanvas']is p['pointOwned']is p['ownerDocument']is p['connected']is True and p['nativeLost']is False and p['canvasCount']==1 and p['canvasID']=='nc-model' and len(p['held'])==1 and p['held'][0]['name']==KEY and p['held'][0]['mode']=='exclusive' and isinstance(p['held'][0]['clientId'],str) and len(p['held'][0]['clientId'])>0 and not p['pending'] and (p['url'],p['timeOrigin'])==(a['url'],a['timeOrigin'])==(z['geometry']['audit']['url'],z['geometry']['audit']['timeOrigin']) and a['raw']==z['geometry']['audit']['raw'] and a['writes']==z['geometry']['audit']['writes']
 assert p['rect']==f['canvas']['rect'] and p['bitmap']==f['canvas']['bitmap']and p['dpr']==1 and f['rays'][0]['point']==[p['x'],p['y']]and f['rays'][0]['nearest']['siteId']==site
 return f['rays'][0]['nearest']['sourceUUID'],exclusive_client(p)
def asset_receipt(e,kind,asset,a):
 assert e['type']==kind and e['asset']==asset and e['view']is None and e['targetTag']=='BUTTON' and e['targetIsOriginalAsset']is True and e['trusted']is e['ownerDocument']is e['currentWindow']is True and e['nativeLost']is False
 assert e['target']==e['id']=='' and e['targetIsCurrentCanvas']is e['targetIsCanvas']is False and e['action']is None and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and all(native_clock(v)for v in [e['at'],e['timeOrigin'],a['timeOrigin']])
 assert e['key']==('Enter' if kind=='keydown' else None) and a['events'].count(e)==1
def asset_preset(z,asset,view,field):
 assert z['asset']==asset and z['context']['view']==view and z['context']['fixed']is True and z['field']==field and z['context']['site']==7 and z['context']['shift']==0
 if asset=='assembly':assert (view,field)==('whole',.092) and z['nominalPose']['eye']==[.039,.051,.115] and z['nominalPose']['height']==.092 and z['projection'] is not None and all(abs(x)<1 for x in z['projection']['minNDC']+z['projection']['maxNDC'])
 else:assert (asset,view,field)==('shank','site',.00014) and z['planned']['site']==7 and len(z['rays'])==5 and all(r['nearest'] and r['nearest']['siteId']==7 and r['nearest']['sourceUUID']==z['planned']['sourceUUID']for r in z['rays'])
def asset_step(b,step,asset,view,field,g,prior,raw,writes,client):
 z=replay_geometry(b,step['frame']);a=step['frame']['audit'];p=step['probe'];old=g['before']['audit'];end=g['after'];e=step['event'];key=step['keyEvent']
 assert step['asset']==z['asset']==a['dom']['asset']==asset and a['dom']['view']==view
 asset_preset(z,asset,view,field)
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(old['page'],old['document'],old['url'],old['timeOrigin'])==(end['page'],end['document'],end['url'],end['timeOrigin'])
 assert a['dom']['authority']==a['dom']['graphics']=='true' and a['raw']==raw and a['writes']==writes and a['events'][:len(prior['events'])]==prior['events'] and end['events'][:len(a['events'])]==a['events']
 for evt,kind in [(key,'keydown'),(e,'click')]:asset_receipt(evt,kind,asset,a);asset_receipt(evt,kind,asset,end)
 assert all(native_clock(v)for v in [g['down']['at'],key['at'],e['at'],g['up']['at'],p['at'],p['timeOrigin']]) and g['down']['at']<=key['at']<=e['at']<=g['up']['at']
 original=read(digest_file(b,step['nativeProbe']));current=read(digest_file(b,step['frame']))['geometry']
 frame_clock(original,a);frame_clock(current,a);same_retained_draw(original,current);assert original['ordinal']==current['ordinal']==z['ordinal'] and original['data']==current['data'] and original['currentDraws']==current['currentDraws']==a['draws'] and original['endedAt']<=original['at']<=p['at']<=current['at']
 assert e['at']<=original['startedAt']<=original['endedAt']<=p['at']<=g['up']['at']
 assert p['sameCanvas']is p['pointOwned']is p['ownerDocument']is p['connected']is True and p['nativeLost']is False and p['canvasCount']==1 and p['canvasID']=='nc-model' and p['dpr']==1 and exclusive_client(p)==client and type(p['id'])is int and p['id']==g['down']['pointerId'] and p['capture']is True and all(type(v)in(int,float)and math.isfinite(v)for v in [p['x'],p['y']]) and [p['x'],p['y']]==[g['down']['x'],g['down']['y']] and (p['url'],p['timeOrigin'])==(a['url'],a['timeOrigin']) and p['rect']==z['canvas']['rect'] and p['bitmap']==z['canvas']['bitmap']
 return z,a,current
def asset_action_roster(g):
 expected=[e for s in g['steps']for e in (s['keyEvent'],s['event'])]
 after=g['after']['events'];start=len(g['before']['audit']['events'])
 observed=[e for e in after[start:]if e['trusted']is True and e['type']in ('keydown','click') and (e.get('asset')is not None or e.get('view')is not None)]
 assert observed==expected and [e['asset']for e in observed]==['assembly','assembly','shank','shank'] and [e['type']for e in observed]==['keydown','click','keydown','click']
def asset_aba(b,g,raw,writes,source):
 assert [x['asset']for x in g['steps']]==['assembly','shank'];asset_action_roster(g)
 first,prior,one=asset_step(b,g['steps'][0],'assembly','whole',.092,g,g['before']['audit'],raw,writes,source[1])
 last,_,two=asset_step(b,g['steps'][1],'shank','site',.00014,g,prior,raw,writes,source[1])
 assert first['ordinal']<last['ordinal'] and first['camera']!=last['camera'] and first['asset']!=last['asset'] and first['source']==last['source'] and last['planned']['sourceUUID']==source[0]
 before=read(digest_file(b,g['before']['geometry']))['geometry'];restored=read(digest_file(b,g['restored']['geometry']))['geometry']
 for k in ['sceneUUID','owner','anchor','groups','history','ring','meshArrays','instances']:
  assert before['data'][k]==one['data'][k]==two['data'][k]==restored['data'][k]
 assert last['camera']==g['restored']['geometry']['proof']['camera'] and last['source']==g['restored']['geometry']['proof']['source'] and g['restored']['probe']['id']==g['down']['pointerId']
 assert g['restored']['audit']['raw']==raw and g['restored']['audit']['writes']==writes and g['after']['raw']==raw and g['after']['writes']==writes
def pointer(b,G):
 z=G['native-original-site-click'];plan=replay_geometry(b,z['plan']);assert plan['context']['fixed']is True and plan['context']['view']=='site'and plan['field']==.00014;source=pointer_probe(b,z['held']);a=z['audit'];trusted_pair(z['down'],z['up'],a['events'],'mouse');assert source[0]==plan['planned']['sourceUUID'] and z['held']['probe']['id']==z['down']['pointerId'] and [z['down']['x'],z['down']['y']]==plan['planned']['centre'] and len(a['writes'])==1 and json.loads(a['raw'])['events']==[{'action':'site','value':7}]
 assert pointer_probe(b,z['before'])==source;gesture_roster(z['before']['audit'],a,[z['down'],z['up']],'mouse')
 assert [z['held']['probe']['x'],z['held']['probe']['y']]==[z['down']['x'],z['down']['y']]==[z['up']['x'],z['up']['y']]
 assert a['writes'][0]['error'] is None and a['writes'][0]['raw']==a['raw'] and a['writes'][0]['at']>=z['up']['at']
 assert all(z['syntheticBefore'][k]==z['syntheticAfter'][k]for k in ['raw','reads','draws','writes']);raw=a['raw'];writes=a['writes'];g=G['synthetic-unknown-owner-inert'];assert all(g['before'][k]==g['after'][k]for k in ['raw','reads','draws','writes']) and g['after']['raw']==raw
 g=G['native-right-aux-inert'];assert pointer_probe(b,g['before'])==source and g['after']['raw']==raw and g['after']['writes']==writes and [(e['type'],e['button'])for e in g['events']]==[('pointerdown',2),('pointerup',2),('pointerdown',1),('pointerup',1)] and all(e['trusted']is True and e['id']=='nc-model'and e in g['after']['events']for e in g['events'])
 gesture_roster(g['before']['audit'],g['after'],g['events'],'mouse')
 assert all(type(e['button'])is type(e['buttons'])is int and [e['x'],e['y']]==[g['before']['probe']['x'],g['before']['probe']['y']]for e in g['events'])
 for k in ['explicit-real-view-ABA-no-action','observed-real-layout-ABA-no-action']:
  g=G[k];before=pointer_probe(b,g['before']);after=pointer_probe(b,g['restored']);assert before==after==source;trusted_pair(g['down'],g['up'],g['after']['events'],'mouse');gesture_roster(g['before']['audit'],g['after'],[g['down'],g['up']],'mouse');assert g['after']['raw']==g['before']['audit']['raw']==raw and g['after']['writes']==writes
  if k.startswith('observed'):
   mid=replay_geometry(b,g['intermediate']);assert mid['canvas']['bitmap']!=g['before']['probe']['bitmap'] or mid['canvas']['rect']!=g['before']['probe']['rect'];assert mid['camera']!=g['before']['geometry']['proof']['camera'];assert g['intermediate']['audit']['raw']==raw and g['intermediate']['audit']['writes']==writes
   old=g['before']['audit'];ma=g['intermediate']['audit'];end=g['restored']['audit'];assert mid['canvas']['bitmap']!=g['before']['probe']['bitmap'] and g['restored']['probe']['bitmap']==g['before']['probe']['bitmap']
   assert g['viewportPlan']['intermediate']==[1100,g['viewportPlan']['initial'][1]] and g['viewportPlan']['initial'][0]!=1100
   for prior,current,wh in [(old,ma,g['viewportPlan']['intermediate']),(ma,end,g['viewportPlan']['initial'])]:
    p0=prior['viewportEvents'];c0=current['viewportEvents'];assert c0[:len(p0)]==p0;valid=[e for e in c0[len(p0):]if e['type']=='resize'and e['inner']==wh and e['trusted']is e['targetIsWindow']is e['currentIsWindow']is True and (e['url'],e['timeOrigin'])==(g['down']['url'],g['down']['timeOrigin'])];assert valid and all(g['down']['at']<=e['at']<=g['up']['at'] for e in valid)

  else:
   asset_aba(b,g,raw,writes,source)
 g=G['real-got-release-lost-before-up'];phases=[g[k]for k in ['initial','down','moving','lostPhase']];assert all(pointer_probe(b,q)==source for q in phases)
 trusted_pair(g['downEvent'],g['up'],g['after']['events'],'mouse')
 gesture_roster(g['initial']['audit'],g['after'],[g['downEvent'],g['up']],'mouse')
 for phase in phases:assert phase['audit']['raw']==raw and phase['audit']['writes']==writes
 assert g['down']['probe']['id']==g['moving']['probe']['id']==g['lostPhase']['probe']['id']==g['downEvent']['pointerId']
 for k,t in [('got','gotpointercapture'),('lost','lostpointercapture')]:
  e=g[k];trusted_event(e,t,'mouse',g['after']['events']);assert set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'} and all(v is True for v in e['captureMeta'].values())
 for move,phase in [('move1','moving'),('move2','lostPhase')]:
  e=g[move];trusted_event(e,'pointermove','mouse',g['after']['events']);p=g[phase]['probe'];assert [e['x'],e['y']]==[p['x'],p['y']] and type(e['button'])is type(e['buttons'])is int and e['buttons']==1 and e['pointerId']==g['downEvent']['pointerId'] and (e['url'],e['timeOrigin'])==(p['url'],p['timeOrigin'])
 assert g['move1']['at']>=g['got']['at'] and g['move1']['at']<=g['release']['at'] and g['move2']['at']>=g['lost']['at'] and g['move2']['at']<=g['up']['at'] and [g['moving']['probe']['x'],g['moving']['probe']['y']]!=[g['lostPhase']['probe']['x'],g['lostPhase']['probe']['y']]
 assert g['got']['pointerId']==g['lost']['pointerId']==g['up']['pointerId'] and g['got']['at']<=g['release']['at']<=g['lost']['at']<=g['up']['at'] and g['release']['before']is True and g['release']['after']is False and g['moving']['probe']['capture']is True and g['lostPhase']['probe']['capture']is False and g['after']['raw']==raw and g['after']['writes']==writes
 g=G['native-touch-cancel-and-successor'];plan=replay_geometry(b,g['plan']);assert plan['context']['fixed']is True and plan['context']['view']=='site'and plan['field']==.00014;owner=pointer_probe(b,g['before']);assert all(pointer_probe(b,g[k])==owner for k in ['held','successorHeld']) and owner[0]==plan['planned']['sourceUUID']
 trusted_event(g['down'],'pointerdown','touch',g['afterCancel']['events']);trusted_event(g['cancel'],'pointercancel','touch',g['afterCancel']['events']);assert g['cancel']['pointerId']==g['down']['pointerId'] and g['afterCancel']['raw']is None and not g['afterCancel']['writes']
 gesture_roster(g['before']['audit'],g['afterCancel'],[g['down'],g['cancel']],'touch')
 gesture_roster(g['afterCancel'],g['audit'],[g['successorDown'],g['up']],'touch')
 assert g['held']['probe']['id']==g['down']['pointerId'] and g['successorHeld']['probe']['id']==g['successorDown']['pointerId']
 for e,k in [(g['down'],'held'),(g['successorDown'],'successorHeld'),(g['up'],'successorHeld')]:assert [e['x'],e['y']]==[g[k]['probe']['x'],g[k]['probe']['y']]
 trusted_pair(g['successorDown'],g['up'],g['audit']['events'],'touch');assert g['audit']['raw']==raw and len(g['audit']['writes'])==1
 return {'nativeMouseSource':source[0],'nativeTouchSource':owner[0],'sourceSite':7,'trueGotLost':True}
def pix_rgb(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m and (m[4]is None or float(m[4])==1);return tuple(map(int,m.groups()[:3]))
def pix_lum(c):return sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]))
def pix_cont(a,b):
 lo,hi=sorted((pix_lum(a),pix_lum(b)));return (hi+.05)/(lo+.05)
PERIOD_PATH='HTML:-1/BODY:1/MAIN:0/SECTION:5/P:4'
PERIOD_KEY=PERIOD_PATH+'#8:0:0'
def exact_period_replay(row,crop,native,box,pixels,fg,bg):
 # Independent proof from exact native text roster, original source and pixel centers.
 ident={'path':PERIOD_PATH,'id':None,'tag':'P'};assert row['key']==PERIOD_KEY and row['element']==row['owner']==ident and (row['text'],row['kind'],row['nodeIndex'],row['wordStart'])==('.','text',8,0) and type(row['nodeIndex'])is type(row['wordStart'])is int
 assert row['horizontal']is row['visible']is row['owned']is True and row['disabled']is False and (row['font'],row['fontSize'],row['opacity'])==('Arial, sans-serif','14.08px','1')
 r=row['rect'];assert (r['w'],r['h'])==(3.5625,16) and native['tokens'].count(row)==1 and native['viewport']['dpr']==1 and native['section']['rootPath']==PERIOD_PATH.rsplit('/',1)[0]
 src,_=exact_source_text();foot=[x for x in src if x[0] in ('/P:4','/P:4/A:3')];assert foot[-2:]==[('/P:4/A:3',None,'Original package provenance'),('/P:4',None,'.')]
 last={'element':ident,'nodeIndex':8,'text':'.','spans':[{'text':'.','start':0,'end':1,'keys':[PERIOD_KEY]}]};rows=native['nodes'];assert rows[-1]==last and rows.count(last)==1
 prev=rows[-2];assert prev['element']=={'path':PERIOD_PATH+'/A:3','id':None,'tag':'A'} and prev['nodeIndex']==0 and prev['text']=='Original package provenance'
 assert list(box)==[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])] and crop.width==box[2]-box[0] in (4,5) and crop.height==box[3]-box[1]==17 and pix_cont(fg,bg)>=3
 linkRows=[t for t in native['tokens']if t['element']==prev['element']];assert [(t['text'],t['nodeIndex'],t['wordStart'],t['kind'],t['key'])for t in linkRows]==[(w,0,i,'text',PERIOD_PATH+'/A:3#0:'+str(i)+':0')for w,i in [('Original',0),('package',9),('provenance',17)]]
 links=[t['rect']for t in linkRows];points=[];direction=pix_lum(fg)-pix_lum(bg)
 for j,p in enumerate(pixels):
  x,y=j%crop.width,j//crop.width;X,Y=box[0]+x+.5,box[1]+y+.5
  if not(r['x']<=X<r['x']+r['w'] and r['y']<=Y<r['y']+r['h']):continue
  if any(t['x']<=X<t['x']+t['w'] and t['y']<=Y<t['y']+t['h']for t in links):continue
  c=pix_cont(p,bg)
  if c>=2 and direction*(pix_lum(p)-pix_lum(bg))>0:points.append({'pixel':[x,y],'point':[X,Y],'contrast':c})
 assert len(points)>=4;xs,ys=zip(*(p['pixel']for p in points));x0,x1,y0,y1=min(xs),max(xs),min(ys),max(ys)
 assert x1-x0+1 in (2,3) and y1-y0==1 and len(points)==2*(x1-x0+1) and all(r['y']+.625*r['h']<=p['point'][1]<r['y']+.875*r['h']for p in points)
 strongest=max(p['contrast']for p in points);assert strongest>=8
 return {'kind':'exact terminal original footer period','bounds':[x0,y0,x1,y1],'interiorSupport':points,'strongest':strongest}
def period_owners(receipt,owners):
 pts=[v['point']for v in receipt['terminalPeriod']['interiorSupport']]
 assert len(owners)==len(pts) and all(o=={'point':xy,'path':PERIOD_PATH,'owned':True,'tag':'P'} and o['owned']is True and all(type(v)in(int,float)and math.isfinite(v)for v in o['point'])for o,xy in zip(owners,pts))
def glyph_replay(row,crop,receipt,native=None,box=None):
 pixels=list(crop.getdata());fg=pix_rgb(row['color']);bg,n=collections.Counter(pixels).most_common(1)[0];d=pix_lum(fg)-pix_lum(bg)
 near=sum(max(abs(x-y)for x,y in zip(p,fg))<=30 and d*(pix_lum(p)-pix_lum(bg))>0 and pix_cont(p,bg)>=2 for p in pixels)
 support=[(i%crop.width,i//crop.width)for i,p in enumerate(pixels)if d*(pix_lum(p)-pix_lum(bg))>0 and pix_cont(p,bg)>=2]
 proof={'background':list(bg),'foreground':list(fg),'backgroundCount':n,'nearInk':near,'contrast2':len(support),'unique':len(set(pixels))}
 if row['kind']=='control':assert all(x['owned']is True for x in row['probes']) and len(set(pixels))>=3 and max(near,len(support))>=2
 elif row.get('key')==PERIOD_KEY:proof['terminalPeriod']=exact_period_replay(row,crop,native,box,pixels,fg,bg)
 elif row['text']in ['·','/']:
  assert row['nodeIndex']is not None and row['wordStart']is not None and 2<=crop.width<=12 and 8<=crop.height<=28 and support and len(set(pixels))>=2 and pix_cont(fg,bg)>=3
  X,Y=zip(*support);w,h=max(X)-min(X)+1,max(Y)-min(Y)+1;assert (1<=w<=5 and 1<=h<=5 if row['text']=='·'else 1<=w<=7 and h>=4);proof['bounds']=[min(X),min(Y),max(X),max(Y)]
 else:assert row['rect']['h']>=8 and near>=2 and len(support)>=2 and len(set(pixels))>=2
 assert receipt==proof
def crop_exact(b,shot,box,path,sha):
 im=Image.open(digest_file(b,shot)).convert('RGB');f=b/path;assert SHA(f.read_bytes())==sha;crop=Image.open(f).convert('RGB');assert im.crop(box).tobytes()==crop.tobytes();return crop
def exact_source_text():
 from html.parser import HTMLParser
 src=pathlib.Path(__file__).resolve().parents[3]/'src/pages/simulations/equipment/10-13/simulator.astro'
 raw=src.read_bytes();assert SHA(raw)=='940ffe9e9161077da48655a72c3d2602e1f8a9cf56e5d16e9b20387a42068f8f'
 exact=raw.decode().split('<section id="nc-custody"',1)[1].split('\n<details id="nc-original"',1)[0]
 class Parser(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.stack=[];self.text=[];self.controls={}
  def tag(self,tag,attrs,void=False):
   attrs=dict(attrs);parent=self.stack[-1] if self.stack else None;path=(parent['path']+'/'+tag.upper()+':'+str(parent['kids']))if parent else ''
   if parent:parent['kids']+=1
   omit=(parent and parent['omit'])or tag in ('svg','dialog','select')or 'hidden'in attrs
   row={'path':path,'tag':tag,'id':attrs.get('id'),'omit':bool(omit),'kids':0}
   if tag in ('button','input','select')and not (parent and parent['omit']):self.controls[path]=(tag.upper(),attrs.get('id'))
   if not void:self.stack.append(row)
  def handle_starttag(self,tag,attrs):self.tag(tag,attrs,tag in ('input','img','br','hr','meta','link','area','source','wbr','col','embed','param','track','base'))
  def handle_startendtag(self,tag,attrs):self.tag(tag,attrs,True)
  def handle_endtag(self,tag):assert self.stack and self.stack[-1]['tag']==tag;self.stack.pop()
  def handle_data(self,data):
   if self.stack and not self.stack[-1]['omit']and data.strip():
    node=self.stack[-1];self.text.append((node['path'],node['id'],data))
 p=Parser();p.feed('<section id="nc-custody"'+exact);assert not p.stack;return p.text,p.controls
def native_text_roster(a,audit):
 root=a['section']['rootPath'];assert isinstance(root,str)and re.search(r'(?:^|/)SECTION:[0-9]+$',root)
 tokens={t['key']:t for t in a['tokens']};assert len(tokens)==len(a['tokens'])
 def suffix(path):assert path==root or path.startswith(root+'/');return path[len(root):]
 src,controls=exact_source_text();expected=collections.defaultdict(list);actual=collections.defaultdict(list)
 vals=audit['dom']['values'];dynamic={'nc-'+k:v for k,v in vals.items()};dynamic['nc-status']=audit['dom']['status']
 for path,ident,data in src:
  if ident in dynamic:data=dynamic[ident]
  expected[path].extend(re.findall(r'\S+',data))
 covered=set();nodeids=set()
 for n in a['nodes']:
  path=n['element']['path'];key=(path,n['nodeIndex']);assert key not in nodeids and type(n['nodeIndex'])is int;nodeids.add(key)
  words=list(re.finditer(r'\S+',n['text']));assert len(words)==len(n['spans'])>0
  for w,sp in zip(words,n['spans']):
   # JS native Range offsets are UTF-16 code units, not Python Unicode scalars.
   start=len(n['text'][:w.start()].encode('utf-16-le'))//2;end=len(n['text'][:w.end()].encode('utf-16-le'))//2
   assert (sp['text'],sp['start'],sp['end'])==(w[0],start,end) and sp['keys'] and len(sp['keys'])==len(set(sp['keys']))
   actual[suffix(path)].append(w[0])
   for i,k in enumerate(sp['keys']):
    assert k==f"{path}#{n['nodeIndex']}:{start}:{i}" and k not in covered;covered.add(k);t=tokens[k]
    assert t['kind']=='text'and t['element']==n['element'] and t['text']==w[0] and t['nodeIndex']==n['nodeIndex'] and t['wordStart']==start and t['rect']['w']>0 and t['rect']['h']>0
 assert dict(expected)==dict(actual) and 'Commercial' in next(v for v in actual.values()if v[:2]==['Commercial','Neuropixels'])
 assert covered=={k for k,t in tokens.items()if t['kind']=='text'}
 actualControls={}
 for k,t in tokens.items():
  if t['kind']=='control':
   e=t['element'];path=suffix(e['path']);assert k=='control:'+e['path'] and path not in actualControls and [p['fraction']for p in t['probes']]==[.2,.5,.8]
   actualControls[path]=(e['tag'],e['id'])
   ident=e['id']
   if ident=='nc-bank':assert t['value']=='0' and t['selected']=='Group 0 · sites 0–383'
   if ident=='nc-channel':assert t['value']=='7'
   if ident=='nc-shift':assert t['value']=='0'
   if ident=='nc-file':assert t['value']==''
   assert t['disabled']is(ident=='nc-repair')
 assert actualControls==controls
 return len(covered)
def narrow(b,G,seed,nominal):
 count=0
 for k in REQUIRED['narrow']:
  g=G[k];z=read(b/g['coverage']);assert z['width']==g['width']and z['mode']==g['mode'] and not z['failures'] and not g['failureCount'] and z['lease']['distinct']is True and z['lease']['acquired']is False
  first=z['first'];assert_document(b,z['firstAudit']);assert native_text_roster(first,z['firstAudit'])>100;v=first['viewport'];s=first['section'];start=max(0,math.floor(s['absoluteY']-90));end=max(start,math.ceil(s['absoluteY']+s['h']-v['innerHeight']+40));plan=list(range(start,end+1,480))
  if plan[-1]!=end:plan.append(end)
  assert z['plan']==plan and len(plan)==len(z['segments']) and first['legacyClosed']is True and first['fonts']['status']=='loaded' and 'TeX Gyre Schola'in first['fonts']['body'] and 'Twentieth Century'in first['fonts']['heading']
  def roster(a):return {x['key']:{k:x[k]for k in ['element','text','kind','nodeIndex','wordStart','absolute']}for x in a['tokens']}
  assert len(first['tokens'])==len(z['roster']) and roster(first)==z['roster'] and set(z['qualified'])==set(z['roster'])
  for i,r in enumerate(z['segments']):
   a=r['before'];assert native_text_roster(a,z['firstAudit'])>100;v=a['viewport'];assert r['askedY']==plan[i] and a==r['after'] and roster(a)==z['roster'] and r['raw']==g['raw']==seed['records']['defaultReplay']['raw'] and not r['writes'] and v['root']==v['client'] and v['body']<=v['client'] and v['scrollX']==v['documentX']==0 and v['dpr']==1
   for token in a['tokens']:
    x=token['rect'];c=token['clip'];lo=0;hi=v['client'];top=0;bottom=v['innerHeight'];assert c['includesOwn']is(token['kind']=='text')
    last=token['element']['path']+('/'if token['kind']=='text'else'')
    for row in c['rows']:
     path=row['element']['path'];assert last==path+'/'or last.startswith(path+'/');last=path
     y=row['border'];v0=row['client'];rect={'x':y['x']+v0['left'],'y':y['y']+v0['top'],'w':v0['width'],'h':v0['height']};assert rect==row['rect']
     if row['overflowX']in ['hidden','clip','scroll','auto']:lo=max(lo,rect['x']);hi=min(hi,rect['x']+rect['w'])
     if row['overflowY']in ['hidden','clip','scroll','auto']:top=max(top,rect['y']);bottom=min(bottom,rect['y']+rect['h'])
    assert [c['lo'],c['hi'],c['top'],c['bottom']]==[lo,hi,top,bottom] and x['x']>=lo and x['x']+x['w']<=hi and token['horizontal']is True
   name=f"{z['width']}-{z['mode']}-{i:02d}";settled=read(b/'narrow'/f'{name}-settled.json');tail=[]
   for q in reversed(settled):
    if q['value']!=a:break
    tail.append(q)
   assert len(tail)>=5 and tail[0]['at']-tail[-1]['at']>=500 and all(type(x['at'])in (int,float) and math.isfinite(x['at'])for x in settled) and all(x['at']<y['at']for x,y in zip(settled,settled[1:]))
  for key,r in z['qualified'].items():
   seg=z['segments'][r['segment']];row=r['row'];assert row in seg['before']['tokens'] and row['key']==key and row['horizontal']is row['visible']is row['owned']is True
   x=row['rect'];owner=row['owner'];assert owner is not None and (owner['path']==row['element']['path']or owner['path'].startswith(row['element']['path']+'/'))
   for v in row['probes']:
    assert v['x']==x['x']+x['w']*v['fraction'] and v['y']==x['y']+x['h']/2 and v['owned']is True and v['owner'] is not None and (v['owner']['path']==row['element']['path']or v['owner']['path'].startswith(row['element']['path']+'/'))
   assert r['box']==[math.floor(x['x']),math.floor(x['y']),math.ceil(x['x']+x['w']),math.ceil(x['y']+x['h'])]
   crop=crop_exact(b,seg['image'],r['box'],r['crop'],r['sha256']);glyph_replay(row,crop,r['glyph'],seg['before'],r['box'])
   if key==PERIOD_KEY:
    period_owners(r['glyph'],r['periodOwners'])
   else:assert 'terminalPeriod'not in r['glyph'] and 'periodOwners'not in r
   count+=1
  c=z['chart'];assert c['before']==c['after'] and len(c['rows'])==len(c['before']['labels'])==8 and c['raw']==g['raw']
  for i,(q,row) in enumerate(zip(c['rows'],c['before']['labels'])):
   assert q['row']==row and row['index']==i and row['tag']=='text' and any(e['owned']is True and e['rootOwned']is True and e['labelIndex']==i and e['tag']=='text' for e in q['owners'])
   x=row['rect'];box=[math.floor(x['x']),math.floor(x['y']),math.ceil(x['x']+x['w']),math.ceil(x['y']+x['h'])]
   assert q['box']==box and 0<=box[0]<box[2]<=z['width'] and 64<=box[1]<box[3]<=844
   crop=crop_exact(b,c['shot'],box,q['crop'],q['sha256']);glyph_replay(row,crop,q['glyph'])
   bg=tuple(q['glyph']['background']);direction=pix_lum(pix_rgb(row['color']))-pix_lum(bg)
   pts=[(j%crop.width+box[0],j//crop.width+box[1])for j,v in enumerate(crop.getdata())if direction*(pix_lum(v)-pix_lum(bg))>0 and pix_cont(v,bg)>=2]
   assert [(e['x'],e['y'])for e in q['owners']]==pts[:32] and all(e['rootOwned']is True for e in q['owners'])
  chart=c['before'];exact_chart_source_labels(chart);exact_chart_source_labels(c['after']);volts0=[x*1e6 for x in nominal['reports']['defaultReplay']['trace']['voltageV']];lo0=min(0,*volts0);hi0=max(0,*volts0)
  fmt=lambda x:format(x,'.4g') if x else '0'
  assert [r['text']for r in chart['labels']]==[fmt(lo0),fmt((lo0+hi0)/2),fmt(hi0),'0','0.5','1','Synthetic µV','Synthetic time (s)']
  w,h=map(int,chart['viewBox'].split()[2:]);assert w==max(220,min(700,math.floor(chart['rect']['w'])))and h==(270 if w<420 else 300)
  pts=[(float(x),float(y))for _,x,y in re.findall(r'([ML])([^ ]+) ([^ ]+)',chart['path'])];assert len(pts)==1001
  volts=[x*1e6 for x in nominal['reports']['defaultReplay']['trace']['voltageV']];lo=min(0,*volts);hi=max(0,*volts);assert hi>lo
  for i,((x,y),v)in enumerate(zip(pts,volts)):assert abs(x-(72+i*.001*(w-29-72)))<=1e-10 and abs(y-((h-66)-(v-lo)/(hi-lo)*(h-66-40)))<=1e-9
 return count
def exact_chart_source_labels(chart):
 assert chart['title']=='Original fixed synthetic depth-gradient and common-tone trace'
 assert chart['description']=='Synthetic voltage in microvolts versus time in seconds. Not biological or measured data.'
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
  assert_document(b,audit);assert audit['dom']['authority']=='true' and audit['dom']['graphics']=='true' and audit['dom']['phase']in ['ready','replayed','sealed'] and audit['contexts']==1 and audit['draws']>0
  record=next(x for x in pre if (x['page'],x['document'])==(audit['page'],audit['document']))
  source=record['audit'];blob=record['blob'];binding=blob['binding']
  assert (binding['page'],binding['document'],binding['url'])==(audit['page'],audit['document'],audit['url']) and source['raw']==audit['raw'] and not source['writes'] and source['dom']['authority']=='true' and source['dom']['graphics']=='true'
  assert len(blob['created'])==len(blob['native'])==len(blob['requests'])==7 and not blob['downloads']
 return pagehide_pair(z['events'],c['raw'],a)
def action_event(a,action,value):
 events=json.loads(a['raw'])['events'];assert events[-1]=={'action':action,'value':value}
 tag={'bank':'SELECT','channel':'INPUT','shift':'INPUT','run':'BUTTON','seal':'BUTTON'}[action];kind='click'if tag=='BUTTON'else'change'
 candidates=[e for e in a['events']if e['type']==kind and e['action']==action and e['id']==e['target']=='nc-'+action and e['targetIsOriginalAction']is True and e['trusted']is True and e['targetTag']==tag and e['ownerDocument']is True and e['currentWindow']is True and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and (value is None or e['value']==str(value))]
 assert candidates and candidates[-1]['at']<=a['writes'][-1]['at'] if a['writes'] else False
def normal(b,G,seed,nominal):
 z=G['actual-fixed-default-report'];a=z['audit'];assert a['raw']==seed['records']['defaultReplay']['raw'] and len(a['writes'])==1;action_event(a,'run',None)
 for k in ['report','csv','journal']:assert digest_file(b,z[k],key='file').stat().st_size==z[k]['bytes']
 report=read(b/z['report']['file']);want=nominal['reports']['defaultReplay'];assert report['selected']==want['selected'] and report['bankAt0']==want['bankAt0'] and report['trace']['timeS']==want['trace']['timeS'] and len(report['trace']['voltageV'])==1001
 assert all(abs(x-y)<=1e-12*max(abs(y),1e-6)for x,y in zip(report['trace']['voltageV'],want['trace']['voltageV']))
 raw=(b/z['csv']['file']).read_text().splitlines();rows=list(csv.DictReader(raw[3:]));assert len(rows)==1001 and all(float(e['time_s'])==report['trace']['timeS'][i] and float(e['voltage_V'])==report['trace']['voltageV'][i] and int(e['asset_site_id'])==7 and int(e['virtual_bank'])==0 and int(e['virtual_channel'])==7 for i,e in enumerate(rows))
 assert (b/z['journal']['file']).read_bytes()==a['raw'].encode('utf-16-le')
 g=G['exact-default-reload'];assert g['before']['raw']==g['after']['raw']==a['raw'] and not g['after']['writes']
 g=G['virtual-index-only-and-display-shift'];action_event(g['bank'],'bank',1);action_event(g['shifted'],'shift',2000);action_event(g['audit'],'run',None);v=read(digest_file(b,g['report'],key='file'));assert v['selected']['siteId']==391 and v['selected']['worldUm'][1]-v['selected']['yUm']==2000 and len(v['trace']['timeS'])==1001 and len(g['audit']['writes'])==3
 return 1001
# Original exact 33 source controls retained in order, followed by the nine
# already approved and actually emitted native-clock/current-draw controls.
STATIC_GEOMETRY_NAMES=['shank-whole', 'shank-side', 'shank-site', 'shank-tip', 'assembly-whole', 'assembly-side', 'assembly-site', 'history-whole', 'visual-shape-shank-whole', 'visual-shape-shank-side', 'visual-shape-shank-site', 'visual-shape-shank-tip', 'visual-shape-assembly-whole', 'visual-shape-assembly-side', 'visual-shape-assembly-site', 'visual-shape-history-whole', 'subpixel-side-no-source-centre', 'no-current-draw', 'wrong-canvas-owner', 'wrong-last-camera', 'wrong-original-instance', 'wrong-historical-signed-matrix', 'wrong-source-identity', 'wrong-material', 'wrong-source-array', 'wrong-match-parent', 'wrong-field', 'shifted-fixed-camera', 'scaled-root', 'wrong-normal-array', 'wrong-texture-coordinate-array', 'split-original-material-identity', 'collapsed-original-texture-identity', 'native-zero-clock-ties-valid', 'native-negative-ordered-clocks', 'native-bool-fractional-counters', 'native-negative-draw-before', 'native-bool-admitted-ordinal', 'native-fractional-admitted-ordinal', 'native-negative-sample-clock', 'native-bool-sample-ordinal', 'native-post-unobserved-draw-gap']
STATIC_GEOMETRY_POSITIVE=set(STATIC_GEOMETRY_NAMES[:16])|{'native-zero-clock-ties-valid'}
STATIC_SEAM_FLAGS=('originalReturnPreserved','originalThrowPreserved','observerThrowRetiredReceiptOnly','noDrawNoObservation','nativeMatteModeledFirstDrawOnly','foreignContextNoSample','originalDrawReturned')
def static_geometry_roster(m,folder,n):
 assert m['runtime']==('v22.15.0'if n==22 else'v24.24.0')and m['three']=='182'
 assert m['pagehide']==[{'target':k,'ownerDocument':False,'targetTag':None,'currentWindow':True,'trusted':True,'retained':True}for k in ['Document','Window']]
 seam=m['seam'];assert type(seam['originalCalls'])is int and seam['originalCalls']==4 and type(seam['observationCalls'])is int and seam['observationCalls']==2 and all(seam[k]is True for k in STATIC_SEAM_FLAGS)
 a=m['rows'];assert [x['name']for x in a]==STATIC_GEOMETRY_NAMES and len(a)==42 and len(STATIC_GEOMETRY_POSITIVE)==17
 assert {x.name for x in folder.iterdir()}=={name+'.json'for name in STATIC_GEOMETRY_NAMES}
 for x in a:
  f=folder/(x['name']+'.json');assert f.is_file()and not f.is_symlink()and SHA(f.read_bytes())==x['fixtureSHA256']
  if x['name']in STATIC_GEOMETRY_POSITIVE:assert x.get('verified')is True and 'rejected'not in x and 'reason'not in x
  else:assert x.get('rejected')is True and 'verified'not in x and 'AssertionError [ERR_ASSERTION]'in x['reason']
 assert a[7]['sourceVertices']==a[15]['sourceVertices']==48949 and all(type(x['nativeShapedSourceRays'])is int and x['nativeShapedSourceRays']>=8 for x in a[8:16])
def verify_static(p,case):
 x=read(p/'qa-static-python.json');rows=x['rows'];assert len({r['name']for r in rows})==len(rows) and all((r.get('passed')is True) != (r.get('rejected')is True)for r in rows)
 assert any(r['name'].startswith('genuine local HTTP originals')and r['passed']is True for r in rows)
 for n in [22,24]:
  if case!='normal':assert not (p/f'qa-static{n}.json').exists();continue
  static_geometry_roster(read(p/f'qa-static{n}.json'),p/f'geometry-model{n}',n)
def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);ap.add_argument('--ref',default=BRANCH);a=ap.parse_args();assert re.fullmatch('[0-9a-f]{40}',a.head)and a.ref==BRANCH and a.run.isdigit()
 external={'GITHUB_RUN_ID':a.run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':a.head,'GITHUB_REF':a.ref};expected={f'neuropixels-1013-{c}'for c in CASES};assert {x.name for x in a.root.iterdir()if x.is_dir()}==expected
 result={}
 for case in CASES:
  p=a.root/f'neuropixels-1013-{case}';b=p/'browser';inv=verify_inventory(p,case,external);verify_static(p,case);r=read(b/'result.json');assert r['case']==case and r['verified']is True and r['error']is None and not r['visualFailures']and not read(b/'visual-failures.json')
  groups=read(b/'groups.json');assert [x['group']for x in groups]==r['groups'];G=group_roster(groups,case,read(p/'actual-compiled-locator.json')['path']);direct_reference(p,b,G)
  n,receipts,blobs=body_proof(p,b,case);raw,seed=raw_proof(p,b);assert raw==r['raws']and n==r['requests']==r['responses']==r['finished']
  nominal=p/'node22-nominal-runtime.json';assert nominal.read_bytes()==(p/'node24-nominal-runtime.json').read_bytes()and SHA(nominal.read_bytes())=='8cff43b253d4693f9f069b79f59c99de755d49e2c7c26d77ffae5803dc94c5a9';nominal=read(nominal)
  images=read(b/'images.json');assert len(images)==r['images'] and len({x['path']for x in images})==len(images)
  for x in images:assert list(Image.open(digest_file(b,x)).size)==x['size']
  marker=sum(markers(read(f))for f in b.rglob('*.json')if f.name!='exact-utf8-mime-manifest.json');assert (marker>0)==(case=='consent')
  cls=read(b/'console-classification.json');con=read(b/'console.json');assert cls['messages']==con and cls['byType']==dict(collections.Counter(x['type']for x in con))and cls['byType']==r['consoleLevels']
  extra=None
  if case=='normal':extra=normal(b,G,seed,nominal)
  elif case=='early':early(G,seed)
  elif case=='authority':authority(G,seed)
  elif case in ['shared','gl']:shared(G,case,seed)
  elif case=='consent':consent(b,G,seed)
  elif case=='visual':extra=visual(b,G)
  elif case=='pointer':extra=pointer(b,G)
  elif case=='narrow':extra=narrow(b,G,seed,nominal)
  elif case=='integrity':
   z=G['same-length-poison-fail-closed'];assert z['held']['mainReceipt']['completedAt']<=z['held']['completedAt']<=z['releasedStartedAt']<=z['releasedFinishedAt'];assert_neutral(z['audit'])
   assert z['audit']['raw']==G['one-exact-direct-source-and-solver-Blob']['audit']['raw']==seed['records']['site0']['raw'] and not z['audit']['writes']and not z['audit']['leases']and z['audit']['contexts']==z['audit']['draws']==0 and z['lease']['distinct']and z['lease']['acquired'] and not z['evidence']['leases']and not any(x['type']=='text/javascript'for x in z['evidence']['blobs'])and len([x for x in z['evidence']['sources']if x['path']==MODEL and x['nativeSHA256']==POISON_SHA])==1
  elif case=='lifecycle':
   z=G['native-pagehide-and-exact-reentry'];before,after=reentry_pagehide(b,z);assert_neutral(after)
   z=G['native-pending-offer-pagehide-no-observed-delivery'];assert z['successor']['distinct']and z['successor']['acquired']and not any(x['kind']=='delivery'for x in z['events']['lease']);before,after=pagehide_pair(z['events'],z['before']['raw'],z['before']);assert_neutral(after)
  result[case]={'files':inv,'groups':len(groups),'raws':raw,'nativeRequests':n,'namedSourceReceipts':receipts,'blobRequests':blobs,'images':len(images),'malformedMarkers':marker,'consoleLevels':cls['byType'],'extra':extra}
 print(json.dumps({'status':'actual bounded standalone standard-dist evidence verified','sourceScope':'exact original Neuropixels 1.0 source geometry and inert mathematical archive; no hardware, physical operation, tissue, routing, recording/stimulation, native Palace, Quest, calibration or deployment claim','external':external,'caseCount':len(result),'cases':result},indent=2))
if __name__=='__main__':main()
