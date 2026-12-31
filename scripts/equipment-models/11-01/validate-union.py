#!/usr/bin/env python3
"""Independent evidence replay: exact files, native HTTP/Blob/body, canonical custody, visuals and ideal science."""
import argparse,base64,collections,csv,hashlib,io,json,math,os,pathlib,re,struct,urllib.parse
from PIL import Image
CASES=['normal','early','authority','shared','consent','gl','visual','pointer','narrow','integrity','lifecycle']
BRANCH='refs/heads/equipment/qa-11-01-doric-ledd1-typography-6a1951d';ROUTE='/simulations/equipment/11-01/simulator/'
MODEL='/equipment/11-01/doric-ledd1.glb';MODEL_SHA='dab507c448e417c0cfb591fb0970a6fce10320866aad832dfa8baa852ab6a27a'
POISON_SHA='661c74fcbd46b2625f67a51127f4fb6bc8c5ca515ef0123d962882bf2ddd9ff3'
TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb'
FUTURA='/fonts/futura/Futura-Book.ttf';FUTURA_BYTES=64136;FUTURA_SHA='d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447'
SOLVER='/equipment/11-01/solver.mjs';SOLVER_SHA='b96b64b1f28a20e7663f31f5495e5bdb387cb8e870f27fdb4a2be9bb89b4ad79'
SOURCES={'/equipment/11-01/doric-ledd1.glb': (199756, 'dab507c448e417c0cfb591fb0970a6fce10320866aad832dfa8baa852ab6a27a', 'model/gltf-binary'), '/simulations/crystal-palace/working-models/11-01.glb.gz': (27638, '4d53cf741780ddafb6738fe23c0ac36772fc747a09c4cda20cdfbd552cf27b85', 'application/gzip'), '/equipment/11-01/solver.mjs': (2016, 'b96b64b1f28a20e7663f31f5495e5bdb387cb8e870f27fdb4a2be9bb89b4ad79', 'text/javascript; charset=utf-8'), '/equipment/11-01/count-cards.json': (395, 'c618f2da4b972a4ce99e209848fbfa6250f392d29a3c0512d57ab0c6ebe885cb', 'application/json; charset=utf-8'), '/equipment/11-01/example-reviews.json': (1993, '4c3c4f4b793114f6612cd8986ce8fe480c222de08e232bc7dfc5c2d6744b0728', 'application/json; charset=utf-8'), '/equipment/11-01/interaction.json': (673, '2537c40c42ef1ea3ce22476aadd11ca2268ec2e1d4001c58cfbc3e76dbdb39a5', 'application/json; charset=utf-8'), '/equipment/11-01/contract.json': (863, '96d6174bca69b657a288124562aebf387eaa903bc62db2d1de0217c6e3314d46', 'application/json; charset=utf-8'), '/equipment/11-01/verification.json': (2695, '7b8f7df0616badc119c4f44f9609214e24c078fbdfaf12f9678447c93fb42200', 'application/json; charset=utf-8'), '/equipment/11-01/asset-metrics.json': (78, 'c2d8c59c52b79acc7376cb80843e6b05dc33e8511dfc55f79e2ee5d8c0c99ce5', 'application/json; charset=utf-8')}
SOURCE_IMAGES={}
SOURCE_IMAGE_COUNTS={}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
KEY='bts.equipment.11-01.detached-card-custody.v1';UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
REQUIRED={'normal': ['actual-original-doubled-count-report', 'exact-original-count-reload', 'empty-mathematical-card-undefined-shares', 'native-select-and-logged-reset'], 'early': ['early-native-preflight-exact-body-remove', 'early-native-preflight-exact-body-clear-A', 'early-native-preflight-exact-body-B-A', 'early-benign-blank-native-peer-readonly', 'initial-exact-read-denial-before-source', 'initial-exact-accessor-denial-before-source'], 'authority': ['captured-B-A', 'captured-clear-A', 'healthy-deferred-theme-native-task', 'retired-native-theme-no-rearm', 'foreign-session-synthetic-inert'], 'shared': ['actual-original-shared-stale-before-getter'], 'consent': ['untrusted-buffer-inert', 'invalid-before-consent-0', 'invalid-before-consent-1', 'actual-trusted-file-affirm', 'actual-stale-open-consent-withdraw', 'actual-deferred-file-stale', 'exact-UTF16-forensic-repair', 'actual-cap127-128-seal-reserve', 'actual-origin-quota-no-commit'], 'gl': ['synthetic-loss-inert-native-healthy', 'true-pre-event-and-native-loss-no-write', 'true-native-restored-withdrawn'], 'visual': ['matched-original-source-light-direct-whole', 'matched-original-source-light-direct-front', 'matched-original-source-light-direct-rear', 'matched-original-source-light-direct-left', 'matched-original-source-light-direct-right', 'matched-original-source-light-direct-top', 'matched-original-source-light-direct-cabinet', 'matched-original-source-light-direct-card', 'matched-original-source-light-history-whole', 'matched-original-source-light-history-front', 'matched-original-source-light-history-rear', 'matched-original-source-light-history-left', 'matched-original-source-light-history-right', 'matched-original-source-light-history-top', 'matched-original-source-light-history-cabinet', 'matched-original-source-dark-direct-whole', 'matched-original-source-dark-direct-front', 'matched-original-source-dark-direct-rear', 'matched-original-source-dark-direct-left', 'matched-original-source-dark-direct-right', 'matched-original-source-dark-direct-top', 'matched-original-source-dark-direct-cabinet', 'matched-original-source-dark-direct-card', 'matched-original-source-dark-history-whole', 'matched-original-source-dark-history-front', 'matched-original-source-dark-history-rear', 'matched-original-source-dark-history-left', 'matched-original-source-dark-history-right', 'matched-original-source-dark-history-top', 'matched-original-source-dark-history-cabinet', 'native-detached-illustration-dark-card-0', 'native-detached-illustration-dark-card-1', 'native-detached-illustration-dark-card-2', 'native-detached-illustration-light-card-0', 'native-detached-illustration-light-card-1', 'native-detached-illustration-light-card-2'], 'pointer': ['native-single-touch-original-source', 'native-compatible-second-touch-no-projection', 'native-pinch-retired-no-write', 'native-exact-projection-ABA-retired', 'native-right-source-refusal', 'native-middle-source-refusal', 'native-mouse-pair-and-synthetic-owner-inert', 'native-got-release-lost-before-up', 'genuine-wheel-Control-and-untrusted-refusal', 'native-touch-canvas-leave-document-terminal', 'native-original-static-direct-refusal', 'native-original-static-history-refusal', 'native-mixed-mask-ABA-retired', 'native-unheld-post-terminal-inert'], 'narrow': ['ordinary-320-light', 'ordinary-320-dark', 'ordinary-390-light', 'ordinary-390-dark', 'ordinary-768-light', 'ordinary-768-dark', 'narrow-fixed-source-320-light', 'narrow-fixed-source-320-dark', 'narrow-fixed-source-390-light', 'narrow-fixed-source-390-dark', 'narrow-fixed-source-768-light', 'narrow-fixed-source-768-dark'], 'integrity': ['one-exact-direct-source-and-solver-Blob', 'same-length-poison-fail-closed'], 'lifecycle': ['native-pagehide-and-exact-reentry', 'native-pending-offer-pagehide-no-observed-delivery']}
def digest_file(root,row,key='path'):
 p=root/row[key];assert p.is_file()and not p.is_symlink()and SHA(p.read_bytes())==row['sha256'];return p

def verify_inventory(p,case,ext):
 m=read(p/'inventory.json');assert m['case']==case and m['external']==ext
 got={str(x.relative_to(p)):{'bytes':x.stat().st_size,'sha256':SHA(x.read_bytes())}for x in p.rglob('*')if x.is_file()and x!=p/'inventory.json'};assert got==m['files']and all(not x.is_symlink()for x in p.rglob('*'))
 assert read(p/'runner.json')['GITHUB_SHA']==ext['GITHUB_SHA'];assert read(p/'runner.json')['QA_CASE']==case
 return len(got)

def assert_neutral(a):
 d=a['dom'];assert d['authority']==d['graphics']=='false'and d['phase']=='unknown'and d['asset']is None and d['view']is None and not d['dialog']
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
 cb=[e['at']for e in events];assert all(valid(v)for v in cb)and all(v<=w for v,w in zip(cb,cb[1:]))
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
 assert req['page']==res['page']==fin['page']==binding['page']and req['document']==res['document']==fin['document']==binding['document']and req['url']==res['url']==fin['url']
 event=binding['playwrightNavigation'];nav=req['type']=='document';br=res['bodyRead'];assert br['sameNativeRequest']is True
 times=[req['owner']['observedAt'],req['at'],res['owner']['observedAt'],res['at'],fin['owner']['observedAt'],fin['at'],br['ownerBefore']['observedAt'],br['requestAt'],br['returnedAt'],br['ownerAfter']['observedAt']]
 assert all(type(v)in(int,float)and not isinstance(v,bool)and math.isfinite(v)and v>=0 for v in times)and all(v<=w for v,w in zip(times,times[1:]))
 assert event['pageSame']is event['parentNull']is True and type(event['frameIdentity'])is int and event['frameIdentity']>0
 for own,stage in [(req['owner'],'request'),(res['owner'],'response'),(fin['owner'],'finished'),(br['ownerBefore'],'metadata-before'),(br['ownerAfter'],'metadata-after')]:
  old=own['activeNavigation'];at=own['observedAt'];assert own['main']is own['parentNull']is own['pageSame']is True and own['navigation']is nav and type(own['frameIdentity'])is int and own['frameIdentity']==event['frameIdentity'] and own['frameName']==event['frameName']
  if nav:
   assert req['url']==binding['url']
   if old==event:assert stage!='request' and event['at']<=at and own['frameURL']==binding['url']
   else:assert old==previous and at<=event['at'] and own['frameURL']==(previous['url']if previous else'about:blank') and (previous is None or previous['frameIdentity']==event['frameIdentity'] and previous['at']<=at)
  else:assert old==event and own['frameURL']==binding['url']and event['at']<=at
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
def solver_import_site(start,origin,locator):
 original=locator['solverBlob'];site=original['importOperand'];expr=original['import'];binding=original['binding']
 assert type(binding)is str and binding and site['type']=='Identifier'and site['text']==binding
 assert all(type(v)is int and v>0 for v in [site['line'],site['endLine'],site['columnStart'],site['columnEnd'],expr['line'],expr['endLine'],expr['columnStart'],expr['columnEnd']]) and site['line']==site['endLine']==expr['line']==expr['endLine'] and expr['columnStart']<site['columnStart']<site['columnEnd']<expr['columnEnd']
 assert site['columnEnd']-site['columnStart']==len(binding) and expr['text'][site['columnStart']-expr['columnStart']:site['columnEnd']-expr['columnStart']]==binding
 owner=original['ownerFunction'];ownerName=owner['name'];ident=owner['identifier'];assert owner['type']=='FunctionDeclaration' and owner['async']is True and type(ownerName)is str and ownerName and ident['type']=='Identifier' and ident['text']==ownerName
 assert all(type(v)is int and v>0 for v in [owner['line'],owner['columnStart'],owner['endLine'],owner['columnEnd'],ident['line'],ident['columnStart'],ident['endLine'],ident['columnEnd']]) and ident['line']==ident['endLine'] and ident['columnEnd']-ident['columnStart']==len(ownerName)
 assert (owner['line'],owner['columnStart'])<(ident['line'],ident['columnStart'])<(ident['endLine'],ident['columnEnd'])<(site['line'],site['columnStart'])<(site['endLine'],site['columnEnd'])<(owner['endLine'],owner['columnEnd'])
 initiator=start['initiator'];assert initiator['type']=='script' and start['type']=='Script'
 stack=initiator['stack'];frames=stack['callFrames'];assert type(frames)is list and frames
 # The actual immediate native script stack must name the pinned compiled URL
 # and the exact original lexically bound URL operand Identifier start.
 # CDP positions are zero-based; observed Chrome reports operand, not keyword.
 f=frames[0];assert type(f['functionName'])is str and f['functionName'] and f['functionName']==ownerName;assert f['url']==origin+locator['path'] and type(f['lineNumber'])is type(f['columnNumber'])is int and (f['lineNumber'],f['columnNumber'])==(site['line']-1,site['columnStart']-1)
def native_blob_proof(b,blob,requests,responses,nativeAll,bindings,downloads,locator):
 ids=set();pwids=set();module_count=0;docset=set()
 for z in blob:
  dc=(z['page'],z['document']);binding=bindings[dc];assert z['binding']==binding and dc not in docset and z['localDocument']['url']==binding['url'];docset.add(dc)
  creat={x['url']:x for x in z['created']};assert len(creat)==len(z['created'])and all(x['origin']==binding['url'].split('/',3)[0]+'//'+binding['url'].split('/',3)[2]and x['url'].startswith('blob:'+x['origin']+'/')and x['size']==x['bytes']and x.get('sha256')for x in creat.values())
  assert len({c['blobID']for c in creat.values()})==len(creat)
  for c in creat.values():
   rev=c['revoke'];doc=z['localDocument'];times=[c['timeOrigin'],doc['observedTime'],c['at'],c['returnedAt'],c['hashAt'],c['revokedAt'],rev['at'],rev['returnedAt']];assert all(type(v)in(int,float)and math.isfinite(v)and v>=0 for v in times)and type(c['blobID'])is int and c['blobID']>0
   assert c['receiverSame']is c['argumentIsBlob']is rev['receiverSame']is rev['returnedUndefined']is True and type(c['arity'])is type(rev['arity'])is int and c['arity']==rev['arity']==1 and c['returnedURL']==rev['argument']==c['url']and c['documentURL']==rev['documentURL']==doc['url']==binding['url']and c['timeOrigin']==rev['timeOrigin']==doc['timeOrigin']and not c.get('duplicateRevoke')and not c.get('error')
   assert c['at']<=c['returnedAt']<=c['hashAt']<=doc['observedTime'] and c['returnedAt']<=rev['at']<=rev['returnedAt']==c['revokedAt']<=doc['observedTime'];assert c['origin']+locator['path'] in c['stack']and c['origin']+locator['path'] in rev['stack']
  assert len({d['url']for d in z['downloads']})==len(z['downloads'])and {u for u,c in creat.items()if c['type'] not in ['text/javascript','image/png']}=={d['url']for d in z['downloads']} and all(d in downloads and creat[d['url']]['type']in ['application/octet-stream','application/json','text/csv']for d in z['downloads'])
  for d in z['downloads']:
   raw=(b/d['file']).read_bytes();c=creat[d['url']];assert len(raw)==d['bytes']==c['bytes'] and SHA(raw)==d['sha256']==c['sha256'] and c['revokedAt']>=c['at']
  actual=[n for n in nativeAll[dc[0]].values()if n['document']==dc[1]and n['start']['request']['url'].startswith('blob:')];assert len(actual)==len(z['native'])
  local=set();moduleURLs=set();imageURLs=set()
  for item in z['native']:
   row=item['native'];key=(dc[0],row['id']);assert key not in ids and row in actual and row==nativeAll[dc[0]][row['id']];ids.add(key)
   start=row['start'];url=start['request']['url'];c=creat[url];assert c==item['creation'] and url not in local and start['request']['method']=='GET';local.add(url);native_current(row,binding);assert row['events'][0]['at']>=binding['cdpNavigation']['at']
   p=[x for x in z['requests']if x['request']['url']==url];d=[x for x in z['downloads']if x['url']==url];isModule=c['type']=='text/javascript'
   if isModule:assert start['type']=='Script'and len(p)==1 and not d and item['kind']=='solver-module'and c['sha256']==SOLVER_SHA and c['bytes']==2016 and c['revokedAt']>=c['at'];solver_blob_local(c,z['localDocument'],locator);solver_import_site(start,c['origin'],locator);moduleURLs.add(url);module_count+=1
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
 rows=read(b/'native-model-server.json');state=read(b/'native-model-server-terminal.json');assert state['case']==case and state['caseVerified']is True and state['redFinal']is False and state['active']==0 and state['count']==len(rows)and state['distBytes']==199756 and state['distSHA256']==MODEL_SHA and state['distUnchanged']is True and state['distError']is None
 assert [x['ordinal']for x in rows]==list(range(1,len(rows)+1))
 def original_phase(r):
  header_array(r['requestHeaderArray'],r['requestHeaders']);header_array(r['responseHeaderArray'],r['responseHeaders'])
  assert r['phase']in ['original','poison'];epoch=0 if r['phase']=='original'else 1;sha=MODEL_SHA if epoch==0 else POISON_SHA
  assert r['epoch']==epoch and r['accepted']is True and r['refusal']is None and r['error']is None and r['complete']is True and r['method']=='GET'and r['path']==MODEL and r['status']==200 and r['bodyBytes']==199756 and r['bodySHA256']==sha and r['distSHA256']==MODEL_SHA and all(type(r[k])in [int,float]and math.isfinite(r[k])and r[k]>=0 for k in ['startedAt','finishedAt'])and r['startedAt']<=r['finishedAt']
  typed=typed_values(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',199756);return typed
 types=[original_phase(r)for r in rows];groups=read(b/'groups.json');g=[x for x in groups if x['group']=='standard-http-'+MODEL];assert len(g)==1 and g[0]['modelReceipt']==rows[0]and rows[0]['phase']=='original'and g[0]['typed']==types[0]and g[0]['sha256']==rows[0]['bodySHA256']==MODEL_SHA and g[0]['bytes']==199756
 def key(phase,h,typed,sha):return (phase,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
 actual={};pwm={};pwdocs={};docids=collections.defaultdict(set)
 for z in receipts:
  dc=(z['page'],z['document'])
  for x in z['matched']:
   if x['path']!=MODEL:continue
   n=x['native'];nid=(z['page'],n['id']);assert n==nativeAll[z['page']][n['id']] and n['document']==z['document'];phase='original'if z['valid']else'poison';sha=MODEL_SHA if z['valid']else POISON_SHA;assert x['bytes']==199756 and x['sha256']==sha and x['extra']['hasExtraInfo']is True and len(x['extra']['request'])==1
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
 assert len(actual)==len(poison)==199756 and SHA(actual)==MODEL_SHA and actual[-1]==63 and poison==actual[:-1]+bytes([actual[-1]^1])and SHA(poison)==POISON_SHA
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
   elif path==FUTURA:assert urllib.parse.urlparse(x['url']).query=='' and x['type']=='font' and y['bodyBytes']==y['distBytes']==FUTURA_BYTES and y['bodySHA256']==y['distSHA256']==FUTURA_SHA and y['sameDist'] is True
   elif path==MODEL:assert y['bodyBytes']==y['distBytes']==199756 and y['distSHA256']==MODEL_SHA and y['bodySHA256']==(POISON_SHA if poison else MODEL_SHA)and y['sameDist']is(not poison)
   elif path in SOURCES:size,digest,mime=spec(path);assert y['bodyBytes']==y['distBytes']==size and y['bodySHA256']==y['distSHA256']==digest and y['sameDist']is True
   else:assert y['sameDist']is True and y['bodySHA256']==y['distSHA256']and y['bodyBytes']==y['distBytes']
  else:assert x['url'].startswith('blob:http://127.0.0.1:')
  assert y['bodyFile']=='native-bodies/'+y['bodySHA256']+'.bin' and SHA((b/y['bodyFile']).read_bytes())==y['bodySHA256']and (b/y['bodyFile']).stat().st_size==y['bodyBytes']
  br=y['bodyRead'];assert br['sameNativeRequest']is True and F[i]['at']<=br['requestAt']<=br['returnedAt']
  if x['url'].startswith('http'):
   assert y['distBodyFile']=='published-bodies/'+y['distSHA256']+'.bin';published=(b/y['distBodyFile']).read_bytes();actual=(b/y['bodyFile']).read_bytes();assert len(published)==y['distBytes']and SHA(published)==y['distSHA256']and (actual==published)is y['sameDist']
   if y['sameDist'] is False:assert poison;poison_exact(published,actual)
 receipts=read(b/'named-source-native-receipts.json');docs={(x['page'],x['document'])for x in req if x['url'].endswith(ROUTE) and x['type']=='document'};wantedDocs=expected_documents(case)-({('page-1',2),('page-2',2)}if case=='lifecycle'else set());assert docs==wantedDocs and {(x['page'],x['document'])for x in receipts}==docs
 if case=='narrow':
  fonts=[(x['page'],x['document'])for x in req if urllib.parse.urlparse(x['url']).path==FUTURA];assert len(fonts)==len(docs)==3 and set(fonts)==docs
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
  dc=(z['page'],z['document']);earlyRetired=case=='early' and dc in {('page-1',1),('page-2',1),('page-3',1)};n=0 if z['denied']else 1 if z['held']or earlyRetired or dc in poisonDocs else len(SOURCES);expectedPaths=list(SOURCES)[:n];assert len(z['matched'])==len(z['playwright'])==n and [x['path']for x in z['matched']]==expectedPaths;assert z['valid']is(dc not in poisonDocs)
  named=[x for x in req if (x['page'],x['document'])==dc and urllib.parse.urlparse(x['url']).path in expectedPaths];assert len(named)==n and len({x['request']['id']for x in z['playwright']})==n and {x['request']['id']for x in z['playwright']}=={x['id']for x in named}
  for x in z['playwright']:
   i=x['request']['id'];assert x['request']==R[i]and x['response']==S[i]and x['response']['nativeFinished']==F[i]
  base=next(x['url'][:-len(ROUTE)]for x in req if (x['page'],x['document'])==dc and x['url'].endswith(ROUTE)and x['type']=='document');cd=nativeAll[z['page']];current=[x for x in cd.values()if x['document']==z['document']]
  main=[x for x in current if x['start']['request']['url']==base+ROUTE and x['start']['type']=='Document'];sourceNamed=[x for x in current if x['start']['request']['url']in {base+p for p in expectedPaths}];assert len(main)==1 and len(sourceNamed)==n and main[0]['start']['loaderId']==z['loaderId']and main[0]['start']['frameId']==z['frameId']
  assert z['binding']==bindings[dc] and z['loaderId']==bindings[dc]['loaderId']and z['frameId']==bindings[dc]['frameId'] and z['mainReceipt']==mainReceipts[dc]and z['mainReceipt']['completedAt']<=z['completedAt'];observer=z['observerSnapshot'];sourceRows=observer['sources']+observer['legacyFetches'];assert len(sourceRows)==n and not observer['legacyFetches'] and [x['path']for x in observer['sources']]==expectedPaths and [x['source']for x in z['matched']]==sourceRows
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
  for m in modules:assert m['origin'].startswith('http://127.0.0.1:')and m['sha256']==SOLVER_SHA and m['bytes']==2016 and m['revokedAt']>=m['at'] and len([v for v in z['requests']if v['kind']=='solver-module'and v['creation']==m])==1
  for x in z['requests']:
   i=x['request']['id'];assert i not in ids and i in R and x['request']==R[i]and x['response']==S[i]and x['creation']==creat[x['request']['url']];ids.add(i);c=x['creation'];assert c['sha256']==S[i]['bodySHA256']and c['bytes']==S[i]['bodyBytes']
   assert (x['kind']=='solver-module')==(x['request']['type']=='script')and (c['type']=='text/javascript')==(x['kind']=='solver-module');headers(R[i],S[i],c['type'])
  for x in z['downloads']:
   assert x in downloads and x['url']in creat;c=creat[x['url']];assert c['sha256']==x['sha256']and c['bytes']==x['bytes']and c['revokedAt']is not None;f=b/x['file'];assert SHA(f.read_bytes())==x['sha256']and f.stat().st_size==x['bytes']
 assert ids=={x['id']for x in req if x['url'].startswith('blob:')}
 native_blob_proof(b,blob,R,S,nativeAll,bindings,downloads,read(root/'actual-compiled-locator.json'))
 # Independent raw donor GLB chunk extraction, not just matching named hashes.
 import gzip
 images={};counts=collections.Counter()
 for path,(size,digest,mime) in SOURCES.items():
  if not path.endswith(('.glb','.glb.gz')):continue
  original=(b/'native-bodies'/str(digest+'.bin')).read_bytes();assert len(original)==size and SHA(original)==digest
  if path.endswith('.gz'):original=gzip.decompress(original);assert SHA(original)=='aa01f7e57fffb82466884673e678d05b01ce15859c646473e1047a3f9a846868'
  magic,version,total,n,jtype=struct.unpack_from('<IIIII',original);assert (magic,version,total,jtype)==(0x46546c67,2,len(original),0x4e4f534a)
  glb=json.loads(original[20:20+n]);blen,btype=struct.unpack_from('<II',original,20+n);assert btype==0x004e4942 and 28+n+blen==len(original)
  for img in glb.get('images',[]):
   assert img['mimeType']=='image/png';v=glb['bufferViews'][img['bufferView']];assert v['buffer']==0;start=28+n+v.get('byteOffset',0);raw=original[start:start+v['byteLength']];h=SHA(raw);images[h]=len(raw);counts[h]+=1;assert (b/'native-bodies'/str(h+'.bin')).read_bytes()==raw
 assert images==SOURCE_IMAGES and counts==collections.Counter(SOURCE_IMAGE_COUNTS)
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
  dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs) and [x['path']for x in z['sources']]==(list(SOURCES)if z['valid']else [MODEL])
  for a in z['sources']:
   assert a['sameOriginalResponse']and a['sameNativeBuffer']and a['nativeResolved']and a['delivered']and a['bodyCalls']==1 and a['bodyArgs']==0 and a['responseAt']<=a['bodyCalledAt']<=a['nativeResolvedAt']<=a['nativeHashAt']<=a['deliveredAt'] and a['appDigestHex']==a['nativeSHA256']and len(a['appDigestCalls'])==1 and a['appDigestCalls'][0]['sameBuffer']and a['appDigestCalls'][0]['algorithm']=='SHA-256'and a['appDigestCalls'][0]['delivered']and a['appDigestCalls'][0]['at']>=a['deliveredAt']
   size,want,mime=spec(a['path'],z['valid']);assert a['nativeSHA256']==want and a['nativeBytes']==size and any((r['page'],r['document'])==dc and any(x['kind']=='direct-string-candidate'and x['path']==a['path']and x['sha256']==want and x['typed']==typed_values({},a['responseHeaders'],mime,size)for x in r['matched'])for r in receipts)
  good=z['valid']
  modules=[m for m in z['blobs']if m['type']=='text/javascript'];assert len(modules)==(1 if good else 0)
  if good:
   m=modules[0];solver_blob_local(m,z,read(root/'actual-compiled-locator.json'));assert m['sha256']==SOLVER_SHA and m['bytes']==2016 and m['revokedAt']is not None and any((r['page'],r['document'])==dc and any(x['kind']=='solver-module'and x['creation']['url']==m['url']for x in r['requests'])for r in blob)
 assert sorted(x['file']for z in blob for x in z['downloads'])==sorted(x['file']for x in downloads)
 flush_roster(req,read(b/'native-only-flush.json'),read(b/'groups.json'),case,receipts,blob,nativeAll,reads,ordinaryNative)
 return len(R),len(receipts),len(ids)
def expected_documents(case):
 roster={'normal':(2,),'early':(1,1,1,1,1,1),'authority':(1,1,1),'shared':(1,),'consent':(1,1,1,1,1,1),'gl':(1,1),'visual':(1,),'pointer':(1,),'narrow':(1,1,1),'integrity':(1,1),'lifecycle':(3,2)}[case]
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
 standards=[ROUTE,*SOURCES,'/scripts/viewer-theme.js',locator,'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment/11-01/passive-session.mjs','/equipment/11-01/top-front.webp','/equipment/11-01/front-quarter.webp'];assert {n for n in names if n.startswith('standard-http-')}=={'standard-http-'+p for p in standards}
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
 sourcePins={TECH_PATH:(7033,TECH_SHA),**{p:(v[0],v[1])for p,v in SOURCES.items()},**{'/scripts/viewer-theme.js': (4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'), '/equipment/11-01/top-front.webp': (57558, '10f26581f70f027e6f1d7096c464b2a0e245bfdf34899e447309cba9f16874b6'), '/equipment/11-01/front-quarter.webp': (39006, '74158b5d03870d463711c53c08d0c9b1d98f21cbfbd645b7d97d07298a88891c'), '/equipment/11-01/passive-session.mjs': (10221, '776767baa7d1be5b88a741d5fd8a9da32776664d70c39e6e05951f4e3d55badd')}}
 for path,(size,sha)in sourcePins.items():
  r=G['standard-http-'+path];assert r['path']==path and r['requestedURL']==r['url'] and urllib.parse.urlparse(r['url']).path==path and r['method']=='GET'and r['status']==200 and r['bytes']==size and r['sha256']==sha
  mime,_=route_type(r['url'],r['utf8']);assert r['typed']==typed_values(r['requestHeaders'],r['headers'],mime,size)
 return compiled_artifact_proof(root,b,G)

def compiled_artifact_proof(root,b,G):
 # Independently recover the exact retained *pre-browser* ordinary full build
 # module and route. No minifier-name prediction, alternate route or tolerance.
 from html.parser import HTMLParser
 class Scripts(HTMLParser):
  def __init__(self):super().__init__();self.rows=[]
  def handle_starttag(self,tag,attrs):
   if tag=='script' and any(k=='src'for k,v in attrs):assert len({k for k,v in attrs})==len(attrs);self.rows.append(dict(attrs))
 proof=root/'compiled-proof';rawLocator=(root/'actual-compiled-locator.json').read_bytes();locator=json.loads(rawLocator);path=locator['path']
 assert re.fullmatch(r'/_astro/simulator[.]astro_astro_type_script_index_0_lang[.][A-Za-z0-9_-]+[.]js',path) and path!='/_astro/simulator.astro_astro_type_script_index_0_lang.D6RlKA7t.js'
 module=(proof/path[1:]).read_bytes();entry=(proof/'entry.html').read_bytes();assert type(locator['bytes'])is int and locator['bytes']>0 and len(module)==locator['bytes'] and SHA(module)==locator['sha256']!='b856bb8c3b44dc190c4a28a1d549eeb97edf56d0bc844861ff57e9950c7b87bc' and module.decode('utf-8','strict').encode()==module
 assert {str(f.relative_to(proof))for f in proof.rglob('*')if f.is_file()}=={path[1:],'entry.html','receipt.json'}
 h=Scripts();h.feed(entry.decode('utf-8','strict'));matches=[x for x in h.rows if x['src']==path];assert len(matches)==1 and matches[0].get('type')=='module' and [x for x in h.rows if x['src'].startswith('/_astro/simulator.astro_astro_type_script_index_0_lang.')]==matches
 rederived=subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('locate-source.mjs')),str(proof),'--display'],timeout=90);assert rederived==rawLocator and locator['displayMatte']['renderer']==locator['receiver']
 external=read(root/'inventory.json')['external'];receipt=read(proof/'receipt.json');assert receipt=={'scope':'exact ordinary full standard build generated bytes retained before browser; not native response','head':external['GITHUB_SHA'],'sourceTree':'6a1951d3bc1e2ca329b22924e300a047f2b03b5b','appSHA':'9155fb97dd66ea121c3a1c3c5cbe34b2e78a5139077c58876eb2ad6695be29d1','cssSHA':'cf373866db02a762633804a78eff47709713b52104e871a472a1b17f212bff7d','locatorSHA':SHA(rawLocator),'publisherSHA':'390ef71db009f067d78d48935f5c2dbbf4b027dc3dacd00c16db50d463d22a29','lockSHA':'2538e603d9af13018f2e48653d3689fd18cdf7bb327745bb396aea00bc978f9d','module':{'path':path,'bytes':len(module),'sha256':SHA(module)},'entry':{'path':ROUTE,'bytes':len(entry),'sha256':SHA(entry)}}
 repo=pathlib.Path(__file__).resolve().parents[3]
 for key,source in [('appSHA','src/lib/equipment/11-01/passive-client.mjs'),('cssSHA','src/lib/equipment/11-01/passive.css'),('publisherSHA','scripts/viewer-publication.mjs'),('lockSHA','package-lock.json')]:assert SHA((repo/source).read_bytes())==receipt[key]
 for requested,raw in [(path,module),(ROUTE,entry)]:
  q=G['standard-http-'+requested];assert q['path']==requested and q['requestedURL']==q['url'] and urllib.parse.urlparse(q['url']).path==requested and not urllib.parse.urlparse(q['url']).query and q['method']=='GET'and q['status']==200 and q['bytes']==len(raw) and q['sha256']==SHA(raw)
  mime,_=route_type(q['url'],q['utf8']);assert q['utf8']=={'bytes':len(raw),'sha256':SHA(raw),'contentType':mime} and q['typed']==typed_values(q['requestHeaders'],q['headers'],mime,len(raw))
 req=read(b/'requests.json');responses={x['id']:x for x in read(b/'responses.json')};native=read(b/'native-cdp-body-reads.json')
 docRows=[x for x in req if x['type']=='document'and urllib.parse.urlparse(x['url']).path==ROUTE];docs={(x['page'],x['document']):x for x in docRows};assert docs and len(docs)==len(docRows)
 for dc,doc in docs.items():
  origin=doc['url'].removesuffix(ROUTE);assert doc['url']==origin+ROUTE
  for requested,raw,kind in [(ROUTE,entry,'document'),(path,module,'script')]:
   url=origin+requested;rows=[x for x in req if (x['page'],x['document'])==dc and x['url']==url];assert len(rows)==1 and rows[0]['type']==kind;x=rows[0];r=responses[x['id']]
   assert r['page']==dc[0] and r['document']==dc[1] and r['url']==url and r['status']==200 and r['type']==kind and r['sameDist']is True and r['bodyBytes']==r['distBytes']==len(raw) and r['bodySHA256']==r['distSHA256']==SHA(raw) and r['utf8']==G['standard-http-'+requested]['utf8'] and r['bodyFile']=='native-bodies/'+SHA(raw)+'.bin' and r['distBodyFile']=='published-bodies/'+SHA(raw)+'.bin' and (b/r['bodyFile']).read_bytes()==(b/r['distBodyFile']).read_bytes()==raw
   n=[x for x in native if (x['page'],x['document'])==dc and x['url']==url];assert len(n)==1 and n[0]['bytes']==len(raw) and n[0]['sha256']==SHA(raw) and n[0]['bodyFile']==r['bodyFile'] and (b/n[0]['bodyFile']).read_bytes()==raw
 # The existing complete native transport/current-document/body verifier
 # independently joins these exact bodies to actual request/response/finish,
 # native loader/frame and the immediate exact lexical solver import owner.
 assert all((x['page'],x['document'])in docs and x['url']==docs[(x['page'],x['document'])]['url'].removesuffix(ROUTE)+path for x in [*req,*native] if urllib.parse.urlparse(x['url']).path==path)
 return module,rawLocator

def join_compiled_identity(prior,current):
 assert type(current)is tuple and len(current)==2 and all(type(v)is bytes and v for v in current)
 if prior is not None:assert type(prior)is tuple and prior==current
 return current

def source_test_log(text):
 # Exact approved 39-test source. Require unique canonical TAP summaries,
 # plan and monotonically numbered successful top-level tests, no failed,
 # skipped or TODO outcomes. Older actual 38-test logs remain unadmitted.
 assert type(text)is str
 for label,expected in [('tests',39),('pass',39),('fail',0),('cancelled',0),('skipped',0),('todo',0)]:
  assert re.findall(r'^#\s*'+label+r'\b.*$',text,re.M)==['# '+label+' '+str(expected)]
 assert re.findall(r'^\d+\.\..*$',text,re.M)==['1..39']
 outcomes=re.findall(r'^(?:ok|not ok)\b.*$',text,re.M)
 assert len(outcomes)==39
 for i,line in enumerate(outcomes,1):
  assert re.fullmatch(r'ok '+str(i)+r' - \S.*',line) and not re.search(r'\s#\s*(?:SKIP|TODO)\b',line,re.I)
 assert outcomes[-1]=='ok 39 - Doric residual punctuation legibility changes only the three measured roles'
def raw_proof(p,b):
 raw=read(b/'raws.json');a=p/'actual-node22.json';z=p/'actual-node24.json';assert a.read_bytes()==z.read_bytes();v=read(a);assert len(v)==len(raw)>0
 for x,y in zip(raw,v):
  assert x['name']==y['name']and x['kind']==y['kind']
  if x['kind']=='corrupt':assert x['raw']is None and x['rawMalformed']==MARKER and y['marker']==MARKER and y['utf16SHA256']==SHA(b''.join(k.to_bytes(2,'little')for k in UNITS))
  else:
   assert x['raw']==y['raw']
   if y['raw']is not None:assert SHA(y['raw'].encode())==y['sha256']and base64.b64decode(y['utf16LE'])==y['raw'].encode('utf-16-le')and json.loads(y['raw'])['checkpoint']==y['state']
 seed=p/'node22-seeds.json';assert seed.read_bytes()==(p/'node24-seeds.json').read_bytes() and SHA(seed.read_bytes())=='c8d75f92c37a8bf1678c61130a5c6c12e3099aa6d776e7af02a069f7dd81a81d'
 for n in ['node22-tests.log','node24-tests.log']:
  source_test_log((p/n).read_text())
 return len(raw),read(seed)

def early(G,seed):
 A=seed['double']['raw'];B=seed['empty']['raw']
 for name,expected in [('remove',None),('clear-A',A),('B-A',A)]:
  w=G['early-native-preflight-exact-body-'+name];assert w['native']['mainReceipt']['completedAt']<=w['native']['completedAt']<=w['peerSetupStartedAt']<=w['peerStartedAt']<=w['peerFinishedAt'];a=w['before'];pending=w['pending'];final=w['after'];m=next(x for x in final['sources']if x['path']==MODEL);assert_neutral(pending);assert_neutral(final);assert a['raw']==A and w['peer']['distinct']and w['peer']['rows'][-1]['rawAfter']==expected and w['lease']['distinct']and w['lease']['acquired'] and pending['raw']==final['raw']==expected
  assert pending['reads']==final['reads']==w['inert']['reads']and not pending['writes']and not final['writes']and not final['leases']and final['contexts']==final['draws']==0 and m['sameNativeBuffer']and m['nativeSHA256']==MODEL_SHA and m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']and not m['appDigestCalls']and 'appDigestHex'not in m and not any(x['type']=='text/javascript'for x in final['blobs'])
  assert any(x['isTrusted']and x['area']=='local'and (x['key']==KEY or x['key']is None)for x in pending['storageEvents'])
 for how in ['read','accessor']:
  z=G['initial-exact-'+how+'-denial-before-source'];a=z['audit'];f=z['final'];assert_neutral(a);assert a['raw']==f['raw']==A and not a['sources']and not f['sources']and not a['writes']and not a['leases']and a['contexts']==a['draws']==0 and z['native']['denied']and len(z['native']['matched'])==0 and z['lease']['acquired']
  assert a['reads']==f['reads']==(1 if how=='read'else 0)
 r=G['early-benign-blank-native-peer-readonly'];assert r['native']['mainReceipt']['completedAt']<=r['native']['completedAt']<=r['peerSetupStartedAt']<=r['peerStartedAt']<=r['peerFinishedAt'];assert r['peer']['distinct']and r['peer']['acquired']and r['before']['raw']is None and r['audit']['raw']is None and r['audit']['dom']['authority']=='false'and not r['audit']['writes']

def authority(G,seed):
 A=seed['double']['raw']
 for name in ['B-A','clear-A']:
  g=G['captured-'+name];rows=g['orderedEvent'];pre=rows[0];assert [x['phase']for x in rows]==['capture-before-source','capture-after-source','noncapture-after-theme']
  assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in rows)
  for x in rows[1:]:assert_neutral(x)
  f=g['final'];assert_neutral(f);assert f['raw']==A and f['reads']==pre['reads']and f['draws']==pre['draws']and not f['writes']and g['lease']['distinct']and g['lease']['acquired'] and g['peer']['rows'][-1]['rawAfter']==A
 g=G['retired-native-theme-no-rearm'];assert_neutral(g['before']);assert_neutral(g['after']);assert all(g['before'][k]==g['after'][k]for k in ['reads','draws','writes','raw','timers'])
 g=G['healthy-deferred-theme-native-task'];assert g['before']['raw']==g['after']['raw']and g['after']['dom']['authority']=='true' and any(x['deliveries']==1 and x['after']and x['error']is None for x in g['timers'])

def shared(G,case,seed):
 name='actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write';g=G[name];c=g['callback'];b,a=c['before'],c['after'];assert b['dom']['authority']=='true'and a['dom']['authority']=='false'and a['draws']==b['draws']and a['writes']==b['writes']and a['storageCount']==b['storageCount']and a['raw']==b['raw']and not a['dom']['canvas']['ready']and c['error']is None
 if case=='shared':assert a['reads']>b['reads'] and c['adversary']['peer']['rows'][0]['rawAfter']==seed['empty']['raw'];assert_neutral(g['after'])
 else:assert a['reads']==b['reads']and a['nativeLoss']==b['nativeLoss']==0 and c['adversary']['actualLost'] and g['quota']['next']=='QuotaExceededError';assert_neutral(g['audit']);assert_neutral(G['true-native-restored-withdrawn']['audit']);assert not G['true-native-restored-withdrawn']['audit']['dom']['contextLost']

def consent(b,G,seed):
 A,B,C=[seed[k]['raw']for k in ['double','empty','reciprocal']]
 for name in ['invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale']:
  g=G[name];r=g['file'];data=(b/r['input']).read_bytes();assert len(data)==r['bytes']and SHA(data)==r['sha256']and len(r['native'])==2 and len(r['app'])==1 and [x['type']for x in r['native']]==['input','change']and all(x['trusted']and x['sha256']==r['sha256']and x['bytes']==r['bytes']for x in r['native'])and r['native'][0]['fileIdentity']==r['native'][1]['fileIdentity']==r['app'][0]['fileIdentity'] and len(r['clicks'])==1 and r['clicks'][0]['trusted']
  if name=='actual-trusted-file-affirm':assert g['audit']['raw']==B and len(g['audit']['writes'])==1 and any(x['trusted']and x['id']=='doric-affirm'for x in g['audit']['events'])
  elif 'stale' in name:assert_neutral(g['audit']);assert g['audit']['raw']==C and not g['audit']['writes']
  else:assert g['audit']['raw']==A and not g['audit']['writes']and not g['audit']['dom']['dialog']
 f=read(b/'forensic-pre-repair.json');expected=b''.join(x.to_bytes(2,'little')for x in UNITS);assert (b/f['exactDownload']['file']).read_bytes()==expected
 for x in ['before','afterDownload','preRepair']:assert f[x]['raw']is None and f[x]['rawMalformed']==MARKER and f[x]['units']==UNITS and not f[x]['writes']
 assert G['exact-UTF16-forensic-repair']['audit']['raw']==seed['reference']['raw']and len(G['exact-UTF16-forensic-repair']['audit']['writes'])==1
 z=G['actual-cap127-128-seal-reserve']['audit'];assert z['raw']==seed['capSealed']['raw']and len(z['writes'])==1 and json.loads(z['raw'])['checkpoint']['sealed']is True
 z=G['actual-origin-quota-no-commit'];assert z['quota']['next']=='QuotaExceededError'and z['audit']['raw']==A and z['audit']['writes'][-1]['error']=='QuotaExceededError'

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
from qa_narrow import source_roster,actual_roster,fonts,file_proof,glyph,actual_coordinates,segment_coordinates,document_key

def number(x):return type(x)in (int,float) and math.isfinite(x) and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991

def image_replay(b,z):
 f=digest_file(b,z);encoded=Image.open(f);assert encoded.format=='PNG';im=encoded.convert('RGB');native=b/z['viewportPath'];assert native.is_file() and SHA(native.read_bytes())==z['viewportSHA'];encoded=Image.open(native);assert encoded.format=='PNG';full=encoded.convert('RGB');v=z['viewport'];assert z['afterViewport']==v and v['dpr']==1 and v['scrollX']==0 and full.size==(v['width'],v['height']) and list(im.size)==z['size']
 if z['selector']:
  a=z['box'];assert a==z['postBox'] and all(type(x)in(int,float)and math.isfinite(x)for x in a.values())and a['width']>0 and a['height']>0 and a['x']>=0 and a['y']>=0 and a['x']+a['width']<=v['client'] and a['y']+a['height']<=v['height'];clip=[math.floor(a['x']),math.floor(a['y']),math.ceil(a['x']+a['width']),math.ceil(a['y']+a['height'])];assert clip==z['clip'] and im.size==(clip[2]-clip[0],clip[3]-clip[1]) and im.size==(clip[2]-clip[0],clip[3]-clip[1]) and full.crop(tuple(clip)).tobytes()==im.tobytes()
 else:assert z['clip'] is z['box'] is z['postBox'] is None and full.size==im.size and full.tobytes()==im.tobytes()
 return full

def replay_geometry(b,r,a=None):
 path=b/r['input'];assert path.parent==b/'geometry' and SHA(path.read_bytes())==r['sha256'];rows=read(path);assert len(rows)==1;row=rows[0];audit=row['audit'];assert_document(b,audit)
 if a is not None:assert audit==a
 z=subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('qa-geometry-check.mjs')),str(path)],timeout=120);proof=json.loads(z);assert proof==[r['replay']];return row,proof[0]

def native_matte_proof(im,r,mode):
 assert mode in ('light','dark')
 corners=[list(im.getpixel((math.floor(r['x']+r['width']*x),math.floor(r['y']+r['height']*y))))for x,y in [(.025,.025),(.025,.975),(.975,.025),(.975,.975)]]
 bg=collections.Counter(map(tuple,corners)).most_common(1)[0];assert bg[1]>=2 and bg[0]==({'light':(232,223,206),'dark':(16,16,15)}[mode])
 return bg,corners
def pixel_proof(b,shot,pixels,geom,mode):
 im=image_replay(b,shot);assert shot['selector']=='#doric-model';r=shot['box'];assert [r['x'],r['y'],r['width'],r['height']]==[geom['rect'][k]for k in ['x','y','w','h']];bg,corners=native_matte_proof(im,r,mode);assert pixels['corners']==corners and pixels['background']==list(bg[0]);rows=[]
 for x in geom['support']:
  X,Y=math.floor(x['x']),math.floor(x['y']);rgb=list(im.getpixel((X,Y)));rows.append({**x,'pixel':[X,Y],'rgb':rgb,'contrast':max(abs(v-w)for v,w in zip(rgb,bg[0]))})
 assert pixels['samples']==rows and len(rows)>0 and pixels['positive']==sum(x['contrast']>=24 for x in rows)>=min(3,len(rows))

def camera_equal(a,b):return all(a[k]==b[k]for k in ['camera','rect','bitmap','owner','direct','history','scene','lease'])
def projection_equal(a,b):return a['camera']['projection']==b['camera']['projection'] and a['camera']['zoom']==b['camera']['zoom'] and a['bitmap']==b['bitmap']
def same_source(a,b):return all(a[k]==b[k]for k in ['asset','index','uuid','mesh','name','action','value'])

def scroll_scene(data):
 return {**{k:data[k] for k in ('sceneUUID','owner','anchor','groups','history','artwork')},'objects':[{k:o[k] for k in ('uuid','parent','matrix','world','effectiveVisible','geometry')}for o in data['objects']]}

def scroll_finite(x):
 return type(x) in (int,float) and math.isfinite(x)

def scroll_full(v):
 r=v['canvas']['rect']
 return r['x']>=0 and r['y']>=0 and r['x']+r['w']<=v['root'][0] and r['y']+r['h']<=v['viewport'][1]

def scroll_snapshot(v):
 assert set(v)=={'url','timeOrigin','at','raw','writes','authority','phase','graphics','asset','view','theme','viewport','scroll','root','currentCanvas','canvas','camera','scene','lock','page','document','hostObservedAt'}
 assert type(v['url'])is str and v['url'] and all(number(v[k])for k in ('timeOrigin','at','hostObservedAt')) and type(v['page'])is str and re.fullmatch(r'page-[1-9][0-9]*',v['page']) and integer(v['document']) and v['document']>0
 assert v['raw'] is None or type(v['raw'])is str
 assert type(v['writes'])is list and v['authority']==v['graphics']=='true' and v['phase'] in ('ready','sealed') and v['asset']=='direct' and v['view']=='card' and v['theme']in ('light','dark')
 vw,vy=v['viewport'];sx,sy=v['scroll'];cw,sw,sh=v['root']
 assert all(integer(x) for x in (vw,vy,cw,sw,sh)) and 0<cw<=vw and vy>0 and sw==cw and sh>=vy
 assert type(sx)in(int,float) and sx==0 and number(sy) and sy<=sh-vy
 assert v['currentCanvas'] is True
 cv=v['canvas'];assert set(cv)=={'id','rect','hostRect','bitmap','dpr','owner','connected'} and cv['id']=='doric-model' and cv['owner']is cv['connected']is True and type(cv['dpr'])in(int,float)and cv['dpr']==1
 assert len(cv['bitmap'])==2 and all(integer(x)and x>0 for x in cv['bitmap'])
 for r in (cv['rect'],cv['hostRect']):assert set(r)=={'x','y','w','h'} and all(scroll_finite(x)for x in r.values()) and r['w']>0 and r['h']>0
 cam=v['camera'];assert cam['type']=='OrthographicCamera' and type(cam['uuid'])is str and cam['uuid'] and type(cam['zoom'])in(int,float)and cam['zoom']==1
 assert all(len(cam[k])==n and all(scroll_finite(x)for x in cam[k])for k,n in [('world',16),('projection',16),('position',3),('quaternion',4)])
 assert all(scroll_finite(cam[k])for k in ('left','right','top','bottom','near','far','zoom')) and cam['left']<cam['right'] and cam['bottom']<cam['top'] and 0<cam['near']<cam['far']
 scene=v['scene'];assert set(scene)=={'sceneUUID','owner','anchor','groups','history','artwork','objects'} and all(type(scene[k])is str and scene[k]for k in ('sceneUUID','owner','anchor','history','artwork')) and len(scene['groups'])==1 and type(scene['groups'][0])is str and scene['groups'][0]
 objects=scene['objects'];assert type(objects)is list and len(objects)>0
 ids=[o['uuid']for o in objects];assert len(ids)==len(set(ids)) and {scene['owner'],scene['anchor'],scene['history'],scene['artwork'],scene['groups'][0]}<=set(ids)
 for o in objects:
  assert set(o)=={'uuid','parent','matrix','world','effectiveVisible','geometry'} and type(o['uuid'])is str and o['uuid'] and (o['parent'] is None or type(o['parent'])is str) and (o['geometry'] is None or type(o['geometry'])is str) and type(o['effectiveVisible'])is bool
  assert all(len(o[k])==16 and all(scroll_finite(x)for x in o[k])for k in ('matrix','world'))
 lock=v['lock'];assert set(lock)=={'at','held','pending'} and number(lock['at']) and lock['at']<=v['at'] and lock['pending']==[] and type(lock['held'])is list and len(lock['held'])==1
 l=lock['held'][0];assert set(l)=={'name','mode','clientId'} and l['name']==KEY and l['mode']=='exclusive' and type(l['clientId'])is str and l['clientId']

def card_scroll_proof(scroll,row):
 assert set(scroll)=={'before','after'};a=scroll['before'];b=scroll['after'];scroll_snapshot(a);scroll_snapshot(b)
 assert all(a[k]==b[k]for k in ('url','timeOrigin','page','document','raw','writes','authority','phase','graphics','asset','view','theme','viewport','root','currentCanvas','camera','scene'))
 assert a['at']<=b['lock']['at']<=b['at'] and a['hostObservedAt']<=b['hostObservedAt'] and a['lock']['held']==b['lock']['held']
 assert all(a['canvas'][k]==b['canvas'][k]for k in ('id','bitmap','dpr','owner','connected'))
 for k in ('rect','hostRect'):
  ar=a['canvas'][k];br=b['canvas'][k];assert ar['w']==br['w'] and ar['h']==br['h']
  assert ar['x']+a['scroll'][0]==br['x']+b['scroll'][0] and ar['y']+a['scroll'][1]==br['y']+b['scroll'][1]
 assert scroll_full(b) and (scroll_full(a) or a['scroll'][1]!=b['scroll'][1])
 audit=row['audit'];f=row['frame'];d=f['data'];lease=row['lease']
 assert row['asset']==b['asset']=='direct' and row['view']==b['view']=='card' and row['fixed']is row['grid']is row['targets']is True
 assert all(audit[k]==b[k]for k in ('page','document','url','timeOrigin','raw','writes'))
 assert all(audit['dom'][k]==b[k]for k in ('authority','graphics','phase','asset','view','theme'))
 assert number(lease['at']) and number(audit['observedTime']) and b['at']<=lease['at']<=audit['observedTime'] and number(audit['hostObservedAt']) and b['hostObservedAt']<=audit['hostObservedAt']
 assert f['nativeLost'] is False and f['contextSame']is True and f['receiverSame']is True
 assert d['canvas']==b['canvas'] and d['camera']==b['camera'] and scroll_scene(d)==b['scene']
 assert lease['held']==b['lock']['held'] and lease['pending']==[]

def visual(b,G):
 count=0
 for name in REQUIRED['visual']:
  z=G[name];before,after=z['before'],z['after'];a,g=replay_geometry(b,z['pre'],before);c,h=replay_geometry(b,z['post'],after);assert a['fixed']is c['fixed']is True and camera_equal(g,h) and before['raw']==after['raw'] and before['writes']==after['writes']
  if name.startswith('matched-original-source-'):
   assert g['support']==h['support'] and before['raw']is None and not before['writes'];mode,asset,view=name.removeprefix('matched-original-source-').split('-');assert before['dom']['theme']==mode and g['asset']==asset and g['view']==view;assert g['vertexProof']['count']>0;assert after['dom']['theme']==mode;pixel_proof(b,z['image'],z['pixels'],g,mode)
  else:
   mode,_,idx=name.removeprefix('native-detached-illustration-').split('-');idx=int(idx);assert before['dom']['theme']==mode and (0 if before['raw']is None else json.loads(before['raw'])['checkpoint']['index'])==idx
   scroll=z['cardScroll'];card_scroll_proof(scroll,a);assert_document(b,scroll['before']);assert_document(b,scroll['after'])
   assert read(b/'geometry'/(mode+'-card-'+str(idx)+'-center-before-assert.json'))==scroll
   _,off=replay_geometry(b,z['off'],z['offBefore']);_,offPost=replay_geometry(b,z['offPost'],z['offAfter']);assert camera_equal(g,off)and camera_equal(off,offPost)and g['illustration']==off['illustration'];assert all(v['raw']==before['raw']and v['writes']==before['writes']for v in [after,z['offBefore'],z['offAfter']])
   counts=[[1,3,4],[2,6,8],[0,0,0]][idx];colors=[(225,193,122),(168,214,206),(245,178,155)];arts=[z['artOn'],z['artOff']]
   for i,art in enumerate(arts):
    path=digest_file(b,art);im=Image.open(path);assert im.format=='PNG'and im.size==(640,370)and art['size']==[640,370];im=im.convert('RGB');native=art['native'];geom=g if i==0 else off;assert native['visible']is(i==0)and geom['artwork']['visible']is(i==0)and native['uuid']==geom['artwork']['uuid']and native['textureUUID']==geom['artwork']['map']['uuid']and native['imageID']==geom['artwork']['map']['imageID']and native['raw']==before['raw']and art['index']==idx
    rows=[]
    for r,n in enumerate(counts):
     for j in range(8):
      xy=(218+31*j,144+62*r);rgb=im.getpixel(xy);assert rgb==(colors[r]if j<n else(33,72,84));rows.append({'row':r,'col':j,'xy':list(xy),'rgb':list(rgb)})
    assert rows==art['samples']
   assert arts[0]['sha256']==arts[1]['sha256']and arts[0]['samples']==arts[1]['samples']and arts[0]['native']['textureUUID']==arts[1]['native']['textureUUID']
   A=image_replay(b,z['on']);B=image_replay(b,z['offShot']);assert all(v['dom']['theme']==mode for v in [before,after,z['offBefore'],z['offAfter']]);native_matte_proof(A,z['on']['box'],mode);native_matte_proof(B,z['offShot']['box'],mode);rows=[]
   for v in g['illustration']:
    xy=(math.floor(v['x']),math.floor(v['y']));assert v['hit']['index']==1;rgb=A.getpixel(xy);rgb2=B.getpixel(xy);rows.append({**v,'pixel':list(xy),'on':list(rgb),'off':list(rgb2),'contrast':max(abs(a-b)for a,b in zip(rgb,rgb2))})
   assert rows==z['samples'] and len(rows)==24 and sum(x['contrast']>=24 for x in rows)>=3
  count+=1
 assert count==36;return count
def event_rows(a,b):
 assert (a['page'],a['document'],a['url'],a['timeOrigin'])==(b['page'],b['document'],b['url'],b['timeOrigin'])
 for k in ('timeOrigin','observedTime','hostObservedAt'):assert number(a[k]) and number(b[k]) and a[k]<=b[k]
 n=len(a['events']);assert b['events'][:n]==a['events'];new=b['events'][n:];clocks=[a['observedTime']]+[e['at']for e in new]+[b['observedTime']];assert all(number(x)for x in clocks)and clocks==sorted(clocks)
 assert all(number(e['eventTime']) and e['eventTime']<=e['at'] and (e['url'],e['timeOrigin'])==(b['url'],b['timeOrigin']) and type(e['trusted'])is bool and e['currentWindow']is True for e in new)
 return new
def terminal_rows(rows,a,id,sid,x,y):
 assert len(rows)==(2 if sid is not None else 1) and {e['pointerId']for e in rows}==({id,sid}if sid is not None else{id})
 for e in rows:
  pointer_event(e,'pointerup','touch',a,e['pointerId']);assert e['primary']is(e['pointerId']==id) and e['button']==e['buttons']==0
  if e['primary']:assert [e['x'],e['y']]==[x,y]
def keywheel(rows,a):
 assert [e['type']for e in rows]==['keydown','wheel','keyup']
 for e in rows:
  assert e['trusted'] is True and e['currentWindow'] is True and e['nativeLost'] is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and number(e['at']) and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime']
  if e['type']=='wheel':assert e['target']==e['id']=='doric-model' and e['targetTag']=='CANVAS' and e['targetIsCanvas']is e['targetIsCurrentCanvas']is e['ownerDocument']is True and e['ctrlKey'] is True and type(e['deltaY'])in(int,float) and e['deltaY']==-100 and type(e['deltaX'])in(int,float)and e['deltaX']==0 and type(e['deltaMode'])is int and e['deltaMode']==0
  else:assert e['key']=='Control' and ((e['target']=='Document'and e['ownerDocument']is False and e['targetTag']is None)or(e['ownerDocument']is True and type(e['targetTag'])is str))
def outside_native(e,a):
 assert e['type'] in ('pointermove','pointerup') and e['pointerType']=='touch'
 assert e['targetIsCurrentCanvas'] is e['targetIsCanvas'] is False
 m=e['outsideMeta'];assert set(m)=={'eventIsPointer','targetIsRoot','targetIsDocument','currentDocument','rootConnected','pathStartIsTarget','pathHasDocument','pathEndsWindow','bubbles','windowPhase','delivery'}
 for k in ('eventIsPointer','currentDocument','rootConnected','pathStartIsTarget','pathHasDocument','pathEndsWindow','bubbles'):assert m[k] is True
 root=m['targetIsRoot'];doc=m['targetIsDocument']
 assert type(root)is type(doc)is bool and root is not doc
 assert type(m['windowPhase'])is int and m['windowPhase']==1
 if root:assert e['target']==e['id']=='' and e['targetTag']=='HTML' and e['ownerDocument'] is True
 else:assert e['target']=='Document' and e['id'] is e['targetTag'] is None and e['ownerDocument'] is False
 d=m['delivery'];assert set(d)=={'sameEvent','currentTargetIsDocument','sameCurrentDocument','sameTarget','targetIsRoot','targetIsDocument','pathStartIsTarget','pathHasDocument','pathEndsWindow','trusted','type','pointerId','eventTime','phase','at'}
 for k in ('sameEvent','currentTargetIsDocument','sameCurrentDocument','sameTarget','pathStartIsTarget','pathHasDocument','pathEndsWindow','trusted'):assert d[k] is True
 assert d['targetIsRoot'] is root and d['targetIsDocument'] is doc and d['type']==e['type']
 assert integer(d['pointerId']) and d['pointerId']==e['pointerId'] and number(d['eventTime']) and d['eventTime']==e['eventTime']
 assert type(d['phase'])is int and d['phase']==(3 if root else 2)
 assert number(d['at']) and e['at']<=d['at']<=a['observedTime']

def pointer_event(e,k,mod,a,id=None,canvas=True):
 assert e['type']==k and e['trusted']is True and e['currentWindow']is True and e['nativeLost']is False and e['pointerType']==mod and integer(e['pointerId']) and (id is None or e['pointerId']==id) and number(e['at'])and number(e['eventTime']) and e['eventTime']<=e['at']<=a['observedTime'] and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and type(e['primary'])is bool and all(type(e[v])in(int,float)and math.isfinite(e[v])for v in ['x','y'])
 if canvas:assert e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is True and e['target']==e['id']=='doric-model' and e['targetTag']=='CANVAS'
 else:outside_native(e,a)
 if k in ['pointerdown','pointermove','pointerup','pointercancel']:assert type(e['button'])is int and type(e['buttons'])is int
 if k in ['gotpointercapture','lostpointercapture']:assert set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'}and all(v is True for v in e['captureMeta'].values())

def physical_phase(rows,a,expected,mod,id,hover=None,captures=()):
 physical=[e for e in rows if e['trusted'] is True and e['type'] in ('pointerdown','pointermove','pointerup','pointercancel')]
 assert physical==expected if hover is None else physical==expected or (len(physical)==len(expected)+1 and physical[1:]==expected and physical[0]['type']=='pointermove')
 if physical!=expected:
  h=physical[0];pointer_event(h,'pointermove',mod,a,id);assert h['primary'] is True and h['buttons']==0 and h['button']==-1 and [h['x'],h['y']]==list(hover)
 # Captures are actual separate observations, never selected as motion.
 seen=[]
 for e in rows:
  if e['trusted'] is True and e['type'] in ('gotpointercapture','lostpointercapture'):
   assert e['type'] in captures and e['type'] not in seen;seen.append(e['type']);pointer_event(e,e['type'],mod,a,id)
   assert set(e['captureMeta'])=={'eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'} and all(v is True for v in e['captureMeta'].values())
 return physical
def stationary_phase(rows,a,event,point,kind,mask,id,initial=False,captures=(),chord=False):
 pointer_event(event,kind,'mouse',a,id);assert event['primary'] is True and event['buttons']==mask and [event['x'],event['y']]==list(point)
 if kind in ('pointerdown','pointerup'):assert event['button']==0
 if chord and kind=='pointermove':assert mask in (3,1) and event['button']==2
 physical=physical_phase(rows,a,[event],'mouse',id,hover=point if initial else None,captures=captures)
 if chord:
  # Only this named native right-button press/release chord has no explicit
  # early capture release. Capture metadata is not a selected motion.
  for i,e in enumerate(rows):
   if e['trusted'] is True and e['type']=='gotpointercapture':assert kind=='pointermove' and mask==3 and i<rows.index(event) and e['at']<=event['at']
   if e['trusted'] is True and e['type']=='lostpointercapture':assert kind=='pointerup' and i>rows.index(event) and event['at']<=e['at']
 return physical

def post_terminal_hover(rows,a,event,point,id,terminalRows):
 pointer_event(event,'pointermove','mouse',a,id);assert event['primary'] is True and event['button']==-1 and event['buttons']==0 and [event['x'],event['y']]==[point[0]+1,point[1]]
 # The immediately preceding real terminal may have ordinary implicit loss
 # observed there or just before the next hover. Do not invent either event.
 prior=[e for e in terminalRows if e['trusted'] is True and e['type']=='lostpointercapture'];assert len(prior)<=1
 physical=physical_phase(rows,a,[event],'mouse',id,captures=() if prior else ('lostpointercapture',))
 for i,e in enumerate(rows):
  if e['trusted'] is True and e['type']=='lostpointercapture':assert i<rows.index(event) and e['at']<=event['at']
 return physical

def exclusive(owner,a,row,id,x,y):
 assert owner['id']==id and owner['x']==x and owner['y']==y and owner['canvasID']=='doric-model' and owner['sameCanvas']is owner['ownerDocument']is owner['connected']is owner['pointOwned']is True and owner['canvasCount']==1 and owner['nativeLost']is False and owner['dpr']==1 and number(owner['at'])and (owner['url'],owner['timeOrigin'])==(a['url'],a['timeOrigin']);assert len(owner['held'])==1 and not owner['pending'];lock=owner['held'][0];assert lock['name']==KEY and lock['mode']=='exclusive'and type(lock['clientId'])is str and lock['clientId'];assert row['lease']['held']==owner['held'] and not row['lease']['pending'];assert owner['geometry']['ordinal']==row['frame']['ordinal'] and owner['geometry']['drawAfter']==row['frame']['drawAfter'] and owner['geometry']['data']==row['frame']['data'];return lock

def pointer(b,G):
 assert read(b/'native-software-touch-capability.json')=={'maxTouchPoints':5,'dpr':1}
 for name,second,pinch,aba in [('native-single-touch-original-source',False,False,False),('native-compatible-second-touch-no-projection',True,False,False),('native-pinch-retired-no-write',True,True,False),('native-exact-projection-ABA-retired',True,True,True)]:
  z=G[name];a=z['before'];r,g=replay_geometry(b,z['initial'],a);orig=z['source'];assert g['hits'][0]['hit']==orig or same_source(g['hits'][0]['hit'],orig);assert orig['index']==1 and orig['action']=='next'and orig['value']is None;x,y=r['points'][0];expect=['primary']+(['secondary']if second else[])+(['pinch']if pinch else[])+(['restored-projection']if aba else[]);assert [s['stage']for s in z['steps']]==expect;cur=a;cg=g;cf=r;lock=None;sid=None
  for step in z['steps']:
   after=step['audit'];row,geom=replay_geometry(b,step['frame'],after);events=event_rows(cur,after);events=[e for e in events if e['trusted']is True and e['type']in ['pointerdown','pointermove','pointerup','pointercancel']];assert len(events)==1;event=events[0];assert after['raw']==a['raw']and after['writes']==a['writes']and same_source(geom['hits'][0]['hit'],orig)
   if step['stage']=='primary':pointer_event(event,'pointerdown','touch',after);id=event['pointerId'];assert event['primary']is True and event['button']==0 and event['buttons']==1 and [event['x'],event['y']]==[x,y];lock=exclusive(step['owner'],after,row,id,x,y)
   elif step['stage']=='secondary':pointer_event(event,'pointerdown','touch',after);sid=event['pointerId'];assert sid!=id and event['primary']is False and [event['x'],event['y']]==[x+35,y+25]and after['reads']==cur['reads']and projection_equal(geom,cg)and step['event']==event
   else:pointer_event(event,'pointermove','touch',after,sid);assert step['event']==event and event['buttons']==1 and [event['x'],event['y']]==([x+37,y+26]if step['stage']=='pinch'else[x+35,y+25]);assert row['frame']['ordinal']==cf['frame']['ordinal']+1 and (not projection_equal(geom,g) if step['stage']=='pinch'else projection_equal(geom,g));assert geom['camera']['zoom']>1 if step['stage']=='pinch'else geom['camera']['zoom']==1
   assert exclusive(step['owner'],after,row,id,x,y)==lock;cur=after;cg=geom;cf=row
  d=z['terminal'];row,geom=replay_geometry(b,z['terminalFrame'],d);events=[e for e in event_rows(cur,d)if e['trusted']is True and e['type']in ['pointerdown','pointermove','pointerup','pointercancel']];assert events==z['terminalEvents']and len(events)==(2 if second else 1) and {e['pointerId']for e in events}==({id,sid}if second else {id});assert all(e['type']=='pointerup'and type(e['buttons'])is int and type(e['button'])is int and e['buttons']==e['button']==0 for e in events);terminal_rows(events,d,id,sid,x,y);assert all([e['x'],e['y']]==[x+(37 if pinch and not aba else 35),y+(26 if pinch and not aba else 25)] for e in events if e['pointerId']==sid);assert all(e['primary'] is (e['pointerId']==id)for e in events);[pointer_event(e,'pointerup','touch',d,e['pointerId'])for e in events];assert all(a['at']<=b['at']for a,b in zip(events,events[1:]));primary=next(e for e in events if e['pointerId']==id);pointer_event(primary,'pointerup','touch',d,id);assert primary['primary']is True and [primary['x'],primary['y']]==[x,y];assert exclusive(z['terminalOwner'],d,row,id,x,y)==lock and z['terminalOwner']['capture']is False
  if pinch:assert d['raw']==a['raw']and d['writes']==a['writes']and d['reads']==cur['reads']and row['frame']['ordinal']==cf['frame']['ordinal']
  else:old=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(d['raw'])['events']==old+[{'action':'next','value':None}]and len(d['writes'])==len(a['writes'])+1
 for name,code in [('native-right-source-refusal',2),('native-middle-source-refusal',1)]:
  v=G[name];events=[e for e in event_rows(v['before'],v['after'])if e['trusted']is True and e['type']in ['pointerdown','pointerup']];assert events==v['events'] and len(events)==2 and [e['button']for e in events]==[code,code]and v['before']['raw']==v['after']['raw']and v['before']['writes']==v['after']['writes'];pointer_event(events[0],'pointerdown','mouse',v['after']);pointer_event(events[1],'pointerup','mouse',v['after'],events[0]['pointerId']);assert events[0]['primary']is events[1]['primary']is True and events[0]['buttons']==(2 if code==2 else 4) and events[1]['buttons']==0
 v=G['native-mouse-pair-and-synthetic-owner-inert'];u0,ug=replay_geometry(b,v['unknownInitial'],v['unknownBefore']);u1,uh=replay_geometry(b,v['unknownFrame'],v['unknown']);assert camera_equal(ug,uh)and v['unknownBefore']['raw']==v['unknown']['raw']and v['unknownBefore']['writes']==v['unknown']['writes']and v['unknownBefore']['reads']==v['unknown']['reads'];assert [e['pointerId']for e in event_rows(v['unknownBefore'],v['unknown'])if e['trusted']is False and e['type']in ['pointerdown','pointerup']]==[123,123];a=v['before'];r,g=replay_geometry(b,v['initial'],a);d,h=replay_geometry(b,v['downFrame'],v['down']);m,j=replay_geometry(b,v['syntheticFrame'],v['synthetic']);t,k=replay_geometry(b,v['terminalFrame'],v['terminal']);pd,up=v['downEvent'],v['terminalEvent'];id=pd['pointerId'];assert pd in event_rows(a,v['down']) and up in event_rows(v['synthetic'],v['terminal']);pointer_event(pd,'pointerdown','mouse',v['down']);pointer_event(up,'pointerup','mouse',v['terminal'],id);assert pd['primary']is up['primary']is True and pd['button']==up['button']==up['buttons']==0 and pd['buttons']==1 and [pd['x'],pd['y']]==[up['x'],up['y']] and camera_equal(h,j) and v['down']['reads']==v['synthetic']['reads'] and v['down']['writes']==v['synthetic']['writes'] and v['down']['raw']==v['synthetic']['raw'];assert [e['type']for e in event_rows(v['down'],v['synthetic'])if e['trusted']is False and e['target']=='Document']==['pointermove','pointerup'];assert exclusive(v['owner'],v['down'],d,id,pd['x'],pd['y']);old=[]if a['raw']is None else json.loads(a['raw'])['events'];assert json.loads(v['terminal']['raw'])['events']==old+[{'action':'next','value':None}]and len(v['terminal']['writes'])==len(a['writes'])+1
 z=G['native-got-release-lost-before-up'];a=z['before'];hits=[replay_geometry(b,z[k],z[v]) for k,v in [('downFrame','down'),('gotFrame','got'),('lostFrame','lost'),('terminalFrame','terminal')]];assert all(same_source(g['hits'][0]['hit'],z['source'])for _,g in hits[:3]);down,got,lost,up=z['downEvent'],z['gotEvent'],z['lostEvent'],z['up'];id=down['pointerId'];pointer_event(down,'pointerdown','mouse',z['down']);pointer_event(got,'gotpointercapture','mouse',z['got'],id);pointer_event(lost,'lostpointercapture','mouse',z['lost'],id);pointer_event(up,'pointerup','mouse',z['terminal'],id);assert down['at']<=got['at']<=z['got']['observedTime']<=z['release']['at']<=lost['at']<=up['at']and z['release']['before']is True and z['release']['after']is False and z['leaseHeld']['capture']is True and z['leaseAfter']['capture']is False;assert a['raw']==z['terminal']['raw']and a['writes']==z['terminal']['writes']
 for aa,bb,key,k in [(a,z['down'],'downEvent','pointerdown'),(z['down'],z['got'],'gotEvent','gotpointercapture'),(z['got'],z['lost'],'lostEvent','lostpointercapture'),(z['lost'],z['terminal'],'up','pointerup')]:assert sum(e==z[key] for e in event_rows(aa,bb)if e['type']==k)==1
 x,y=hits[0][0]['points'][0];assert hits[1][0]['points'][0]==[x+1,y]and hits[2][0]['points'][0]==hits[3][0]['points'][0]==[x+2,y];stationary_phase(event_rows(a,z['down']),z['down'],down,[x,y],'pointerdown',1,id,True)
 for aa,bb,xx,cap in [(z['down'],z['got'],x+1,'gotpointercapture'),(z['got'],z['lost'],x+2,'lostpointercapture')]:
  rows=event_rows(aa,bb);moves=[e for e in rows if e['trusted']is True and e['type']=='pointermove'];assert len(moves)==1;stationary_phase(rows,bb,moves[0],[xx,y],'pointermove',1,id,False,(cap,))
 stationary_phase(event_rows(z['lost'],z['terminal']),z['terminal'],up,[x+2,y],'pointerup',0,id)
 for key,audit,(row,g) in zip(['leaseBefore','leaseHeld','leaseAfter'],[z['down'],z['got'],z['lost']],hits):assert exclusive(z[key],audit,row,id,z[key]['x'],z[key]['y'])==z['leaseBefore']['held'][0]
 z=G['genuine-wheel-Control-and-untrusted-refusal'];r,g=replay_geometry(b,z['initial'],z['before']);s,h=replay_geometry(b,z['syntheticFrame'],z['synthetic']);t,k=replay_geometry(b,z['final'],z['after']);assert camera_equal(g,h)and not projection_equal(g,k)and z['synthetic']['reads']==z['before']['reads'];assert [e['type']for e in event_rows(z['before'],z['synthetic'])if e['trusted']is False and e['type']in ['wheel','keydown','keyup']]==['wheel','keydown','keyup'];events=[e for e in event_rows(z['synthetic'],z['after'])if e['trusted']is True and e['type']in ['keydown','wheel','keyup']];keywheel(events,z['after']);assert events==z['events']and [e['type']for e in events]==['keydown','wheel','keyup']and events[0]['key']==events[2]['key']=='Control'and events[1]['targetIsCurrentCanvas']is True and events[1]['ctrlKey']is True and events[1]['deltaY']==-100;assert z['before']['raw']==z['after']['raw'] and z['before']['writes']==z['after']['writes']
 z=G['native-touch-canvas-leave-document-terminal'];r,g=replay_geometry(b,z['source'],z['before']);a,h=replay_geometry(b,z['downFrame'],z['down']);c,j=replay_geometry(b,z['gotFrame'],z['got'])
 id=z['downEvent']['pointerId'];pd=z['downEvent'];ge=z['gotEvent'];le=z['lostEvent'];move=z['outsideMove'];up=z['terminalEvent'];rel=z['release'];tl=z['terminalLease']
 pointer_event(pd,'pointerdown','touch',z['down'],id);pointer_event(ge,'gotpointercapture','touch',z['got'],id);pointer_event(le,'lostpointercapture','touch',z['lost'],id)
 pointer_event(move,'pointermove','touch',z['lost'],id,False);pointer_event(up,'pointerup','touch',z['terminal'],id,False)
 assert pd['at']<=ge['at']<=z['got']['observedTime']<=rel['at']<=le['at']<=move['at']<=up['at'] and rel['id']==id and rel['before'] is True and rel['after'] is False and number(rel['at'])
 assert all(sum(e==z[k]for e in event_rows(u,v))==1 for u,v,k in [(z['before'],z['down'],'downEvent'),(z['down'],z['got'],'gotEvent'),(z['got'],z['lost'],'lostEvent'),(z['got'],z['lost'],'outsideMove'),(z['lost'],z['terminal'],'terminalEvent')])
 x,y=r['points'][0];assert a['points'][0]==[x,y] and c['points'][0]==[x+1,y] and [pd['x'],pd['y']]==[x,y] and pd['primary'] is True and pd['buttons']==1 and pd['button']==0
 orig=g['hits'][0]['hit'];assert orig and orig['index']==1 and orig['action']=='next' and same_source(h['hits'][0]['hit'],orig) and same_source(j['hits'][0]['hit'],orig)
 physical_phase(event_rows(z['before'],z['down']),z['down'],[pd],'touch',id)
 rows=event_rows(z['down'],z['got']);moves=[e for e in rows if e['trusted'] is True and e['type']=='pointermove'];assert len(moves)==1;pointer_event(moves[0],'pointermove','touch',z['got'],id);assert moves[0]['primary'] is True and moves[0]['buttons']==1 and [moves[0]['x'],moves[0]['y']]==[x+1,y] and rows.index(ge)<rows.index(moves[0]);physical_phase(rows,z['got'],moves,'touch',id,captures=('gotpointercapture',))
 rowsLost=event_rows(z['got'],z['lost']);moves=[e for e in rowsLost if e['trusted'] is True and e['type']=='pointermove'];assert moves==[move] and rowsLost.index(le)<rowsLost.index(move) and move['primary'] is True and move['button']==-1 and move['buttons']==1 and [move['x'],move['y']]==z['outside']==[-8,y];physical_phase(rowsLost,z['lost'],[move],'touch',id,captures=('lostpointercapture',))
 physical_phase(event_rows(z['lost'],z['terminal']),z['terminal'],[up],'touch',id);assert [up['x'],up['y']]==z['outside'] and up['primary'] is True and up['buttons']==up['button']==0
 assert all(v['raw']==z['before']['raw'] and v['writes']==z['before']['writes'] and v['dom']['authority']=='true' and v['dom']['graphics']=='true' for v in (z['before'],z['down'],z['got'],z['lost'],z['terminal']))
 lock0=exclusive(z['leaseBefore'],z['down'],a,id,x,y);lock1=exclusive(z['leaseHeld'],z['got'],c,id,x+1,y);assert lock0==lock1 and z['leaseHeld']['capture'] is True
 assert tl['held']==[lock0] and tl['pending']==[] and (tl['url'],tl['timeOrigin'])==(z['terminal']['url'],z['terminal']['timeOrigin']) and number(tl['at']) and up['outsideMeta']['delivery']['at']<=tl['at']<=z['terminal']['observedTime']
 saved=read(b/'native-outside-evidence-before-assert.json')
 assert saved=={'before':z['before'],'source':z['source'],'down':z['down'],'downFrame':z['downFrame'],'downEvent':pd,'got':z['got'],'gotFrame':z['gotFrame'],'gotEvent':ge,'leaseBefore':z['leaseBefore'],'leaseHeld':z['leaseHeld'],'release':rel,'lost':z['lost'],'lostRows':[le],'outsideMoveRows':[move],'terminal':z['terminal'],'terminalRows':[up],'outside':z['outside'],'terminalLease':tl}

 for asset in ['direct','history']:
  z=G['native-original-static-'+asset+'-refusal'];a,g=replay_geometry(b,z['source'],z['before']);c,h=replay_geometry(b,z['terminalFrame'],z['terminal']);hit=g['hits'][0]['hit'];assert hit and hit['asset']==asset and hit['action']is None and same_source(h['hits'][0]['hit'],hit);assert z['downEvent'] in event_rows(z['before'],z['down']) and z['terminalEvent'] in event_rows(z['down'],z['terminal']);pointer_event(z['downEvent'],'pointerdown','mouse',z['down']);pointer_event(z['terminalEvent'],'pointerup','mouse',z['terminal'],z['downEvent']['pointerId']);assert z['terminal']['dom']['values']['feature'].startswith(hit['name']+' · original ')and z['before']['raw']==z['terminal']['raw']and z['before']['writes']==z['terminal']['writes']
 z=G['native-mixed-mask-ABA-retired'];before=z['before'];initial,g=replay_geometry(b,z['initial'],before);point=initial['points'][0];last=before;mid=z['primaryEvent']['pointerId'];assert integer(mid);assert g['hits'][0]['hit']==z['source'];oldRow=None
 for stage,eventName,frameName,kind,mask in [('primary','primaryEvent','primaryFrame','pointerdown',1),('three','threeEvent','threeFrame','pointermove',3),('one','oneEvent','oneFrame','pointermove',1),('terminal','terminalEvent','terminalFrame','pointerup',0)]:
  curr=z[stage];event=z[eventName];row,geom=replay_geometry(b,z[frameName],curr);assert row['points'][0]==point;stationary_phase(event_rows(last,curr),curr,event,point,kind,mask,mid,stage=='primary',{'primary':(),'three':('gotpointercapture',),'one':(),'terminal':('lostpointercapture',)}[stage],chord=True);assert [event['x'],event['y']]==row['points'][0]and same_source(geom['hits'][0]['hit'],z['source'])and camera_equal(g,geom);assert curr['raw']==before['raw']and curr['writes']==before['writes']
  if stage=='primary':assert exclusive(z['owner'],curr,row,mid,event['x'],event['y'])
  else:assert curr['reads']==last['reads']and curr['draws']==last['draws']and event['at']>=oldRow['at']
  last=curr;oldRow=event
 chordGroup=z;z=G['native-unheld-post-terminal-inert'];e=z['event'];assert z['before']==last;post_terminal_hover(event_rows(last,z['after']),z['after'],e,point,mid,event_rows(chordGroup['one'],last));assert all(z['before'][k]==z['after'][k]for k in ['raw','writes','reads','draws'])
 return 14

def action_event(a,action,value):
 assert json.loads(a['raw'])['events'][-1]=={'action':action,'value':value};tag='SELECT'if action=='select'else'BUTTON';kind='change'if tag=='SELECT'else'click';name='card'if action=='select'else action;c=[e for e in a['events']if e['type']==kind and e['action']==name and e['id']==e['target']=='doric-'+name and e['targetIsOriginalAction']is True and e['trusted']is True and e['targetTag']==tag and e['ownerDocument']is e['currentWindow']is True and e['nativeLost']is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin']) and (value is None or e['value']==str(value))];assert c and a['writes'] and number(c[-1]['at'])and number(a['writes'][-1]['at'])and c[-1]['at']<=a['writes'][-1]['at']
def normal(b,G,seed):
 z=G['actual-original-doubled-count-report'];a=z['audit'];assert z['before']['raw']is None and a['raw']==seed['double']['raw']and len(a['writes'])==1;action_event(a,'next',None)
 for k in ['report','journal']:assert digest_file(b,z[k],key='file').stat().st_size==z[k]['bytes']
 assert read(b/z['report']['file'])==seed['double']['originalReport']and (b/z['journal']['file']).read_bytes()==a['raw'].encode('utf-16-le');z=G['exact-original-count-reload'];assert z['before']['raw']==z['after']['raw']==a['raw']and not z['after']['writes']
 z=G['empty-mathematical-card-undefined-shares'];assert z['before']['raw']==z['synthetic']['raw']and z['before']['writes']==z['synthetic']['writes'];assert any(e['id']=='doric-card'and e['type']=='change'and e['trusted']is False for e in event_rows(z['before'],z['synthetic']));assert z['audit']['raw']==seed['empty']['raw'];action_event(z['audit'],'next',None);assert read(digest_file(b,z['report'],key='file'))==seed['empty']['originalReport'];assert all(v['share']is None for v in seed['empty']['originalReport']['marks'])
 z=G['native-select-and-logged-reset'];action_event(z['reference'],'select',0);action_event(z['empty'],'select',2);action_event(z['reset'],'reset',None);assert [json.loads(z[k]['raw'])['checkpoint']['index']for k in ['reference','empty','reset']]==[0,2,0];return 2

def clip_row(row,v):
 c=row['clip'];assert c['includesOwn'] is (row['kind']=='text');lo,hi,top,bottom=0,v['client'],0,v['innerHeight']
 for x in c['rows']:
  r=x['rect'];k=x['client'];a=x['border'];assert r=={'x':a['x']+k['left'],'y':a['y']+k['top'],'w':k['width'],'h':k['height']};assert all(type(i)in(int,float)and math.isfinite(i)for i in r.values())
  if x['overflowX']in ['hidden','clip','scroll','auto']:lo=max(lo,r['x']);hi=min(hi,r['x']+r['w'])
  if x['overflowY']in ['hidden','clip','scroll','auto']:top=max(top,r['y']);bottom=min(bottom,r['y']+r['h'])
 assert (lo,hi,top,bottom)==(c['lo'],c['hi'],c['top'],c['bottom']);a=row['rect'];assert a['w']>0 and a['h']>0;h=a['x']>=lo and a['x']+a['w']<=hi;vs=a['y']>=max(64,top)and a['y']+a['h']<=min(v['innerHeight']-16,bottom);assert row['horizontal'] is h and row['visible'] is vs
 if h and vs:
  hit=row['owner'];owned=hit is not None and (hit==row['element']or hit['path'].startswith(row['element']['path']+'/'));assert row['owned']is owned
 if row['kind']=='control':
  assert len(row['probes'])==3 and row['ownClip']['includesOwn'] is True and row['clip']['includesOwn'] is False
  for fraction,p in zip([.2,.5,.8],row['probes']):assert p['fraction']==fraction and p['x']==a['x']+a['w']*fraction and p['y']==a['y']+a['h']/2 and (not p['owned']or p['owner']==row['element']or p['owner']['path'].startswith(row['element']['path']+'/'))

def replay_glyph(row,im):
 px=list(im.convert('RGB').getdata());assert px;fg=tuple(map(int,re.fullmatch(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)',row['color']).groups()));bg,n=collections.Counter(px).most_common(1)[0];op=math.prod(float(z['opacity'])for z in row['opacityChain']);assert 0<=op<=1;eff=tuple(round(v*op+w*(1-op))for v,w in zip(fg,bg));lum=lambda c:sum((v/255/12.92 if v/255<=.04045 else ((v/255+.055)/1.055)**2.4)*k for v,k in zip(c,[.2126,.7152,.0722]));cont=lambda a,b:(max(lum(a),lum(b))+.05)/(min(lum(a),lum(b))+.05);direction=lum(eff)-lum(bg);s=[i for i,x in enumerate(px)if direction*(lum(x)-lum(bg))>0 and cont(x,bg)>=2];near=[i for i in s if max(abs(v-w)for v,w in zip(px[i],eff))<=30];assert (len(set(px))>=3 and max(len(near),len(s))>=2 and all(v['owned']is True for v in row['probes']))if row['kind']=='control'else len(near)>=2 and len(s)>=2 and cont(eff,bg)>=2
 return {'background':list(bg),'foreground':list(fg),'effective':list(eff),'opacity':op,'backgroundCount':n,'nearInk':len(near),'contrast2':len(s),'unique':len(set(px)),'nearPositions':near,'contrastPositions':s}

def narrow(b,G,seed):
 count=0;from qa_narrow import source_roster
 refs=read(b/'native-main-document-receipts.json');routeDocs=[z for z in refs if z['binding']['url'].endswith(ROUTE)];assert len(routeDocs)==3;sourceBytes=(b/routeDocs[0]['bodyFile']).read_bytes();assert all((b/z['bodyFile']).read_bytes()==sourceBytes for z in routeDocs);source=read(b/'narrow/source-roster.json');expected=source_roster(sourceBytes);assert source['bytes']==len(sourceBytes)and source['sha256']==SHA(sourceBytes) and source['expected']==json.loads(json.dumps(expected))
 for W in [320,390,768]:
  for mode in ['light','dark']:
   name=f'{W}-{mode}';m=G['narrow-fixed-source-'+name];a,g=replay_geometry(b,m['pre'],m['before']);c,h=replay_geometry(b,m['post'],m['after']);assert g['view']=='whole' and g['asset']=='direct' and a['fixed']is c['fixed']is True and camera_equal(g,h) and g['support']==h['support']and g['lease']==h['lease'] and m['before']['raw']==m['after']['raw']==seed['double']['raw']and m['before']['writes']==m['after']['writes']==[];assert m['before']['dom']['theme']==m['after']['dom']['theme']==mode;pixel_proof(b,m['image'],m['pixels'],g,mode);assert m['image']['viewport']['width']==W and m['image']['viewport']['height']==844
   group=G['ordinary-'+name];z=read(b/group['coverage']);assert z['width']==W and z['mode']==mode and not z['failures']and group['failureCount']==0 and z['lease']['distinct']is True and z['lease']['acquired']is False;first=z['first'];roster=actual_roster(first,expected);assert roster==z['roster'];fonts(first)
   v=actual_coordinates(first,0,0);assert first['document']=={'url':z['firstAudit']['url'],'timeOrigin':z['firstAudit']['timeOrigin']};sec=first['section'];start=max(0,math.floor(sec['absoluteY']-90));end=max(start,math.ceil(sec['absoluteY']+sec['h']-v['innerHeight']+40));vertical=list(range(start,end+1,480))
   if vertical[-1]!=end:vertical.append(end)
   assert vertical==z['vertical'];plan=[]
   for y in vertical:
    retained=read(b/'narrow'/f'{name}-vertical-{y}-settled.json');base=retained[-1]['value'];assert len(retained)>=5 and actual_roster(base,expected)==roster and all(t['left']==0 for t in base['tables']);actual_coordinates(base,y,0);assert base['document']==first['document'];visible=[t for t in base['tables']if t['rect']['y']<844 and t['rect']['y']+t['rect']['h']>0];mx=max([max(0,t['scrollWidth']-t['clientWidth'])for t in visible]+[0]);step=max(1,min([t['clientWidth']-16 for t in visible]+[W-16]));xx=list(range(0,mx+1,step))
    if xx[-1]!=mx:xx.append(mx)
    plan.extend({'y':y,'tableX':x,'visibleTables':[t['element']['path']for t in visible]}for x in xx)
   assert plan==z['plan'] and len(plan)==len(z['segments']);assert_document(b,z['firstAudit']);assert z['firstAudit']['raw']==seed['double']['raw']==group['raw'];assert z['firstAudit']['dom']['theme']==mode
   images=[]
   for i,seg in enumerate(z['segments']):
    p=plan[i];assert seg['askedY']==p['y']and seg['askedTableX']==p['tableX']and seg['before']==seg['after']and actual_roster(seg['before'],expected)==roster and seg['raw']==group['raw']and not seg['writes'];fonts(seg['before']);view=segment_coordinates(seg,z['firstAudit'],p['y'],p['tableX']);assert_document(b,seg['audit']);assert view['inner']==W and view['root']==view['client']and view['body']<=view['client']and view['scrollX']==view['documentX']==0 and view['dpr']==1
    assert all(t['left']==min(p['tableX'],max(0,t['scrollWidth']-t['clientWidth']))and t['top']==0 for t in seg['before']['tables'])
    settle=read(b/'narrow'/f'{name}-{i:02d}-settled.json');assert len(settle)>=5 and settle[-1]['value']==seg['before']and all(number(u['at'])for u in settle)and all(x['at']<=y['at']for x,y in zip(settle,settle[1:]));suffix=[]
    for u in reversed(settle):
     if u['value']!=seg['before']:break
     suffix.append(u)
    assert len(suffix)>=5 and suffix[0]['at']-suffix[-1]['at']>=500
    for row in seg['before']['tokens']:
     clip_row(row,view)
     if not row['horizontal']:assert any(c['element']['path']in {t['element']['path']for t in seg['before']['tables']}for c in row['clip']['rows'])
    images.append(image_replay(b,seg['image']))
   assert set(z['qualified'])==set(roster)and group['qualified']==len(roster);fileKey=file_proof(first);assert fileKey in z['qualified'] and z['qualified'][fileKey]['row']['owned'] is True
   for key,q in z['qualified'].items():
    i=q['segment'];assert integer(i)and i<len(images);rows=[r for r in z['segments'][i]['before']['tokens']if r['key']==key];assert len(rows)==1 and q['row']==rows[0];row=rows[0];assert row['horizontal']is row['visible']is row['owned']is True;rr=row['rect'];box=[math.floor(rr['x']),math.floor(rr['y']),math.ceil(rr['x']+rr['w']),math.ceil(rr['y']+rr['h'])];assert q['box']==box;encoded=Image.open(digest_file(b,q,key='crop'));assert encoded.format=='PNG'and encoded.size==(box[2]-box[0],box[3]-box[1])and q['size']==list(encoded.size);crop=encoded.convert('RGB');assert crop.tobytes()==images[i].crop(tuple(box)).tobytes()and q['glyph']==replay_glyph(row,crop)
   physicalBySegment={};ink=z['distinctInk'];assert set(ink)=={k for k,q in z['qualified'].items()if q['row']['kind']=='text'};seen=set()
   for key,pixels in ink.items():
    q=z['qualified'][key];row=q['row'];x,y,X,Y=q['box'];w=X-x;sx=row['logicalAbsolute']['x']-row['rect']['x'];sy=row['logicalAbsolute']['y']-row['rect']['y'];assert sx==int(sx)and sy==int(sy);actual={(x+i%w+int(sx),y+i//w+int(sy))for i in q['glyph']['nearPositions']};assert len(pixels)==2 and all(type(p)is list and len(p)==2 and all(type(v)is int for v in p)for p in pixels);pair=set(map(tuple,pixels));assert len(pair)==2 and pair<=actual and not pair&seen;seen.update(pair);physical={(p[0]-int(sx),p[1]-int(sy))for p in pair};same=physicalBySegment.setdefault(q['segment'],set());assert not same&physical;same.update(physical)
   count+=len(roster)
 return count

def verify_static(p,case):
 py=p/'qa-static-python.json';assert SHA(py.read_bytes())=='66d8639c9220866bbe9e60a7464b9a2177425de28701f659273165f37c27c272';z=read(py);assert z=={'scope': 'local typed and actual loopback QA controls only; no browser or physical claim', 'cases': [{'name': 'capture-typed-exact', 'passed': True}, {'name': 'capture-selected-array-exact', 'passed': True}, {'name': 'capture-content-encoding', 'rejected': True}, {'name': 'capture-content-range', 'rejected': True}, {'name': 'capture-location', 'rejected': True}, {'name': 'capture-content-length', 'rejected': True}, {'name': 'capture-content-type', 'rejected': True}, {'name': 'capture-range', 'rejected': True}, {'name': 'capture-if-none-match', 'rejected': True}, {'name': 'capture-if-modified-since', 'rejected': True}, {'name': 'capture-if-match', 'rejected': True}, {'name': 'capture-if-unmodified-since', 'rejected': True}, {'name': 'capture-if-range', 'rejected': True}, {'name': 'capture-duplicate-case', 'rejected': True}, {'name': 'capture-integer-header', 'rejected': True}, {'name': 'capture-raw-duplicate-array', 'rejected': True}, {'name': 'capture-raw-mismatch-array', 'rejected': True}, {'name': 'union-typed-exact', 'passed': True}, {'name': 'union-selected-array-exact', 'passed': True}, {'name': 'union-content-encoding', 'rejected': True}, {'name': 'union-content-range', 'rejected': True}, {'name': 'union-location', 'rejected': True}, {'name': 'union-content-length', 'rejected': True}, {'name': 'union-content-type', 'rejected': True}, {'name': 'union-range', 'rejected': True}, {'name': 'union-if-none-match', 'rejected': True}, {'name': 'union-if-modified-since', 'rejected': True}, {'name': 'union-if-match', 'rejected': True}, {'name': 'union-if-unmodified-since', 'rejected': True}, {'name': 'union-if-range', 'rejected': True}, {'name': 'union-duplicate-case', 'rejected': True}, {'name': 'union-integer-header', 'rejected': True}, {'name': 'union-raw-duplicate-array', 'rejected': True}, {'name': 'union-raw-mismatch-array', 'rejected': True}, {'name': 'nine exact named native MIME types', 'passed': True}, {'name': 'genuine local HTTP originals and exact single poison transmission, modeled receipt arm only; immutable file', 'passed': True}, {'name': 'modeled actual-shaped distinct callback/transfer clocks', 'passed': True}, {'name': 'response-header-after-transfer', 'rejected': True}, {'name': 'exact timer locator static fixture and wrong duplicate/delay reject', 'passed': True}, {'name': 'exact poison bytes pinned independently', 'passed': True}, {'name': 'alternate same-length poison rejected', 'rejected': True}, {'name': 'native callback Boolean clock', 'rejected': True}, {'name': 'native callback out of order', 'rejected': True}, {'name': 'native response missing HTTP timing', 'rejected': True}, {'name': 'native duplicate response', 'rejected': True}, {'name': 'native wrong finish doc', 'rejected': True}, {'name': 'actual-shaped native main frame precommit and current metadata', 'passed': True}, {'name': 'wrong-phase-clock-type', 'rejected': True}, {'name': 'wrong-phase-clock-order', 'rejected': True}, {'name': 'wrong-frame-object', 'rejected': True}, {'name': 'wrong-frame-boolean-id', 'rejected': True}, {'name': 'wrong-frame-page', 'rejected': True}, {'name': 'wrong-frame-parent', 'rejected': True}, {'name': 'wrong-final-frame-url', 'rejected': True}, {'name': 'wrong-current-commit', 'rejected': True}, {'name': 'wrong-frame-name', 'rejected': True}, {'name': 'wrong-native-request-identity', 'rejected': True}, {'name': 'modeled exact original solver Blob callsite and native return', 'passed': True}, {'name': 'wrong-blob-doc', 'rejected': True}, {'name': 'wrong-blob-time-origin', 'rejected': True}, {'name': 'wrong-blob-host', 'rejected': True}, {'name': 'wrong-blob-arity-bool', 'rejected': True}, {'name': 'wrong-blob-brand', 'rejected': True}, {'name': 'wrong-blob-receiver', 'rejected': True}, {'name': 'wrong-blob-stack', 'rejected': True}, {'name': 'wrong-blob-return', 'rejected': True}, {'name': 'wrong-blob-hash-clock', 'rejected': True}, {'name': 'duplicate-blob-revoke', 'rejected': True}, {'name': 'wrong-blob-revoke-receiver', 'rejected': True}, {'name': 'wrong-blob-revoke-arg', 'rejected': True}, {'name': 'wrong-blob-revoke-return', 'rejected': True}, {'name': 'wrong-blob-revoke-site', 'rejected': True}, {'name': 'exact modeled native terminal canvas', 'passed': True}, {'name': 'exact modeled native terminal Document', 'passed': True}, {'name': 'wrong-terminal-pointerId', 'rejected': True}, {'name': 'wrong-terminal-button', 'rejected': True}, {'name': 'wrong-terminal-buttons', 'rejected': True}, {'name': 'wrong-terminal-primary', 'rejected': True}, {'name': 'wrong-terminal-nativeLost', 'rejected': True}, {'name': 'wrong-terminal-at', 'rejected': True}, {'name': 'wrong-terminal-target', 'rejected': True}, {'name': 'wrong-terminal-targetTag', 'rejected': True}, {'name': 'wrong-terminal-ownerDocument', 'rejected': True}, {'name': 'wrong-terminal-timeOrigin', 'rejected': True}, {'name': 'wrong-terminal-x', 'rejected': True}, {'name': 'wrong-terminal-currentWindow', 'rejected': True}, {'name': 'wrong-terminal-trusted', 'rejected': True}, {'name': 'modeled exact distinct source range identities', 'passed': True}, {'name': 'same-native-range-all-spans', 'rejected': True}, {'name': 'duplicate-node-identity', 'rejected': True}, {'name': 'wrong-text-span', 'rejected': True}, {'name': 'missing-native-range', 'rejected': True}, {'name': 'foreign-text-owner', 'rejected': True}, {'name': 'modeled two distinct native pixel pairs', 'passed': True}, {'name': 'same-ink-cannot-prove-different-text-ranges', 'rejected': True}, {'name': 'same-native-viewport-pixels-cannot-prove-distinct-logical-ranges', 'rejected': True}, {'name': 'exact stationary source mouse chord four native-shaped phases', 'passed': True}, {'name': 'stationary-chord-extra-pointercancel', 'rejected': True}, {'name': 'stationary-chord-extra-pointerdown', 'rejected': True}, {'name': 'stationary-chord-extra-pointerup', 'rejected': True}, {'name': 'stationary-same-source-310-330-310-retired-by-drag-not-chord', 'rejected': True}, {'name': 'separately typed native-shaped initial stationary hover', 'passed': True}, {'name': 'exact compiled bound native-shaped script import start', 'passed': True}, {'name': 'wrong-original-solver-native-import-other', 'rejected': True}, {'name': 'wrong-original-solver-native-import-foreign', 'rejected': True}, {'name': 'wrong-original-solver-native-import-wrong-column', 'rejected': True}, {'name': 'wrong-original-solver-native-import-boolean-line', 'rejected': True}, {'name': 'wrong-original-solver-native-import-missing-stack', 'rejected': True}, {'name': 'wrong-original-solver-native-import-empty-frames', 'rejected': True}, {'name': 'exact native-shaped clamped root and contained-table scroll', 'passed': True}, {'name': 'exact native-shaped unscrolled root and table', 'passed': True}, {'name': 'forged-logical-y600', 'rejected': True}, {'name': 'forged-absolute', 'rejected': True}, {'name': 'unrelated-table-ancestor', 'rejected': True}, {'name': 'forged-table-offset', 'rejected': True}, {'name': 'forged-whole-line', 'rejected': True}, {'name': 'wrong-measured-clamp', 'rejected': True}, {'name': 'wrong-screenshot-scroll', 'rejected': True}, {'name': 'wrong-screenshot-page', 'rejected': True}, {'name': 'wrong-screenshot-time-origin', 'rejected': True}, {'name': 'wrong-read-document', 'rejected': True}, {'name': 'stationary-right-transition-wrong-changed-button--1', 'rejected': True}, {'name': 'stationary-right-transition-wrong-changed-button-0', 'rejected': True}, {'name': 'stationary-right-transition-wrong-changed-button-1', 'rejected': True}, {'name': 'stationary-right-transition-wrong-changed-button-5', 'rejected': True}, {'name': 'stationary-right-transition-wrong-changed-button-True', 'rejected': True}, {'name': 'stationary-initial-hover-wrong-changed-button-0', 'rejected': True}, {'name': 'stationary-initial-hover-wrong-changed-button-1', 'rejected': True}, {'name': 'stationary-initial-hover-wrong-changed-button-2', 'rejected': True}, {'name': 'stationary-initial-hover-wrong-changed-button-5', 'rejected': True}, {'name': 'stationary-initial-hover-wrong-changed-button-True', 'rejected': True}, {'name': 'stationary-chord-genuine-shaped-got-before-motion-loss-after-terminal', 'passed': True}, {'name': 'stationary-chord-genuine-shaped-tied-clock-order', 'passed': True}, {'name': 'stationary-chord-wrong-capture-got-order', 'rejected': True}, {'name': 'stationary-chord-wrong-capture-got-clock', 'rejected': True}, {'name': 'stationary-chord-wrong-capture-lost-order', 'rejected': True}, {'name': 'stationary-chord-wrong-capture-lost-clock', 'rejected': True}, {'name': 'stationary-chord-wrong-capture-foreign-id', 'rejected': True}, {'name': 'adjacent-real-shaped-one-unheld-hover', 'passed': True}, {'name': 'adjacent-real-shaped-implicit-loss-already-in-terminal', 'passed': True}, {'name': 'adjacent-real-shaped-late-observed-implicit-loss-before-hover', 'passed': True}, {'name': 'adjacent-hover-implicit-loss-after-hover', 'rejected': True}, {'name': 'adjacent-hover-duplicate-terminal-loss', 'rejected': True}, {'name': 'adjacent-hover-extra-physical-pointerdown', 'rejected': True}, {'name': 'adjacent-hover-extra-physical-pointerup', 'rejected': True}, {'name': 'adjacent-hover-extra-physical-pointercancel', 'rejected': True}, {'name': 'adjacent-hover-extra-physical-pointermove', 'rejected': True}, {'name': 'adjacent-hover-wrong-x', 'rejected': True}, {'name': 'adjacent-hover-wrong-y', 'rejected': True}, {'name': 'adjacent-hover-wrong-pointerId', 'rejected': True}, {'name': 'adjacent-hover-wrong-primary', 'rejected': True}, {'name': 'adjacent-hover-wrong-button', 'rejected': True}, {'name': 'adjacent-hover-wrong-buttons', 'rejected': True}, {'name': 'exact actual-derived original bound operand start model', 'passed': True}, {'name': 'original-bound-operand-not-keyword-or-adjacent-4229', 'rejected': True}, {'name': 'original-bound-operand-not-keyword-or-adjacent-4235', 'rejected': True}, {'name': 'original-bound-operand-not-keyword-or-adjacent-4237', 'rejected': True}, {'name': 'original-bound-operand-not-keyword-or-adjacent-4238', 'rejected': True}, {'name': 'original-bound-operand-wrong-binding', 'rejected': True}, {'name': 'original-bound-operand-wrong-operand-text', 'rejected': True}, {'name': 'original-bound-operand-wrong-operand-type', 'rejected': True}, {'name': 'original-bound-operand-wrong-operand-range', 'rejected': True}, {'name': 'original-bound-operand-wrong-expression-text', 'rejected': True}, {'name': 'original-bound-operand-foreign-first-correct-deeper', 'rejected': True}, {'name': 'original-bound-operand-foreign-stack', 'rejected': True}, {'name': 'original-bound-operand-other', 'rejected': True}, {'name': 'original-bound-operand-boolean-column', 'rejected': True}, {'name': 'original-bound-operand-wrong-immediate-owner-foreign', 'rejected': True}, {'name': 'original-bound-operand-wrong-immediate-owner-', 'rejected': True}, {'name': 'original-bound-operand-wrong-immediate-owner-None', 'rejected': True}, {'name': 'original-bound-operand-wrong-immediate-owner-True', 'rejected': True}, {'name': 'original-bound-operand-missing-owner-name', 'rejected': True}, {'name': 'original-bound-operand-foreign-immediate-correct-deeper-owner', 'rejected': True}, {'name': 'original-bound-operand-non-async-owner', 'rejected': True}, {'name': 'original-bound-operand-anonymous-owner', 'rejected': True}, {'name': 'original-bound-operand-foreign-derived-owner', 'rejected': True}, {'name': 'original-bound-operand-non-declaration-owner', 'rejected': True}, {'name': 'original-bound-operand-non-identifier-owner', 'rejected': True}, {'name': 'original-bound-operand-owner-identifier-outside-function', 'rejected': True}, {'name': 'original-bound-operand-operand-outside-owner-end', 'rejected': True}, {'name': 'pointer-scroll-helper-is-global-projected-center-is-local', 'passed': True}, {'name': 'previous-local-center-shadow-rejected', 'rejected': True}, {'name': 'modeled-dark-exact-correct-matte-and-original-three-supports', 'passed': True}, {'name': 'modeled-light-exact-original-matte-and-original-three-supports', 'passed': True}, {'name': 'previous-dark-native-matte-rejected', 'rejected': True}, {'name': 'one-channel-different-dark-matte-rejected', 'rejected': True}, {'name': 'dark-matte-is-not-light', 'rejected': True}, {'name': 'still-require-three-native-contrast-supports', 'rejected': True}, {'name': 'modeled-source-title-and-native-file-320', 'passed': True}, {'name': 'modeled-source-title-and-native-file-390', 'passed': True}, {'name': 'modeled-source-title-and-native-file-768', 'passed': True}, {'name': 'fallback-wrong', 'rejected': True}, {'name': 'fallback-variable-instead-of-match', 'rejected': True}, {'name': 'title-wrong-family', 'rejected': True}, {'name': 'title-wrong-font-size', 'rejected': True}, {'name': 'title-futura-in-h3', 'rejected': True}, {'name': 'title-face-unloaded', 'rejected': True}, {'name': 'title-face-missing', 'rejected': True}, {'name': 'title-face-check-false', 'rejected': True}, {'name': 'root-old-overflow', 'rejected': True}, {'name': 'file-hidden-overflow', 'rejected': True}, {'name': 'file-ancestor-width-overflow', 'rejected': True}, {'name': 'file-foreign-ancestor', 'rejected': True}, {'name': 'file-intrinsic-width-old', 'rejected': True}, {'name': 'file-not-border-box', 'rejected': True}, {'name': 'file-no-min-width', 'rejected': True}, {'name': 'file-no-label-min-width', 'rejected': True}, {'name': 'file-hidden-at-root', 'rejected': True}, {'name': 'file-fake-table-clip', 'rejected': True}, {'name': 'file-type-changed', 'rejected': True}, {'name': 'file-mime-changed', 'rejected': True}, {'name': 'exact-existing-futura-font-and-title-css-native-read-syntax', 'passed': True}, {'name': 'current-display-locator-exact-modeled-if-and-native-apply', 'passed': True}, {'name': 'current-approved-source-pinned-minifier-modeled-exact-seam-owner-operand', 'passed': True}, {'name': 'current-display-locator-old-no-matte', 'rejected': True}, {'name': 'current-display-locator-foreign-receiver', 'rejected': True}, {'name': 'current-display-locator-changed-argument-count', 'rejected': True}, {'name': 'current-display-locator-wrong-original-dark', 'rejected': True}, {'name': 'current-display-locator-wrong-current-dark', 'rejected': True}, {'name': 'current-display-locator-missing-root-mode', 'rejected': True}, {'name': 'current-display-locator-wrong-root-mode', 'rejected': True}, {'name': 'current-display-locator-wrong-original-setter', 'rejected': True}, {'name': 'current-display-locator-wrong-native-receiver', 'rejected': True}, {'name': 'current-display-locator-wrong-native-args', 'rejected': True}, {'name': 'current-display-locator-extra-draw', 'rejected': True}, {'name': 'current-display-locator-renderer-rebind', 'rejected': True}, {'name': 'current-display-locator-original-clear-rebind', 'rejected': True}, {'name': 'current-display-locator-foreign-lexical-block', 'rejected': True}, {'name': 'modeled-complete-build-module-route-and-native-current-document-body-join', 'passed': True}, {'name': 'current-compiled-proof-forged-rederived-location', 'rejected': True}, {'name': 'current-compiled-proof-wrong-route-module-type', 'rejected': True}, {'name': 'current-compiled-proof-missing-current-pw-module', 'rejected': True}, {'name': 'current-compiled-proof-missing-current-cdp-module', 'rejected': True}, {'name': 'current-compiled-proof-duplicate-current-cdp-module', 'rejected': True}, {'name': 'current-compiled-proof-foreign-current-cdp-doc', 'rejected': True}, {'name': 'current-compiled-proof-native-module-body-altered', 'rejected': True}, {'name': 'current-compiled-proof-native-entry-body-altered', 'rejected': True}, {'name': 'current-compiled-proof-forged-refetch-utf8-digest', 'rejected': True}, {'name': 'current-compiled-proof-forged-native-utf8-digest', 'rejected': True}, {'name': 'current-compiled-proof-duplicate-current-source-document', 'rejected': True}, {'name': 'current-compiled-proof-extra-foreign-native-module', 'rejected': True}, {'name': 'current-compiled-proof-pre-browser-built-module-altered', 'rejected': True}, {'name': 'current-compiled-proof-independent-refetch-module-altered', 'rejected': True}, {'name': 'current-compiled-proof-foreign-native-module-url', 'rejected': True}, {'name': 'current-compiled-proof-missing-native-current-entry', 'rejected': True}, {'name': 'current-build-union-different-module-bytes', 'rejected': True}, {'name': 'current-build-union-different-locator-bytes', 'rejected': True}, {'name': 'residual-native-file-label-coherent-self-declared-comic-sans', 'rejected': True}, {'name': 'residual-native-file-label-declared-same-fallback-but-source-variable-not-empty', 'rejected': True}, {'name': 'residual-native-file-label-file-control-wrong-inherited-body-family', 'rejected': True}, {'name': 'residual-native-file-label-all-one-self-equal-chain-widths', 'rejected': True}, {'name': 'residual-native-file-label-root-width-detached-from-viewport', 'rejected': True}, {'name': 'residual-native-file-label-body-scroll-detached-from-viewport', 'rejected': True}, {'name': 'residual-native-file-label-label-rect-detached-from-file', 'rejected': True}, {'name': 'residual-native-file-label-station-rect-detached-from-known-region', 'rejected': True}, {'name': 'residual-native-file-label-measured-fractional-label-client-width-wrong', 'rejected': True}, {'name': 'residual-native-file-label-measured-label-offset-width-wrong', 'rejected': True}, {'name': 'residual-native-file-label-false-ancestor-border-width', 'rejected': True}, {'name': 'residual-native-file-label-forged-ancestor-rect-too-narrow', 'rejected': True}, {'name': 'residual-native-file-label-file-input-client-left-mismatch', 'rejected': True}, {'name': 'residual-native-file-label-file-token-actual-client-width-mismatch', 'rejected': True}, {'name': 'residual-native-file-label-file-own-clip-actual-region-mismatch', 'rejected': True}, {'name': 'residual-native-file-label-ancestor-unmodeled-transform', 'rejected': True}, {'name': 'residual-native-file-label-ancestor-vertical-hidden-clipping', 'rejected': True}, {'name': 'residual-native-file-label-ancestor-source-tag-mismatch', 'rejected': True}, {'name': 'residual-native-file-label-ancestor-token-own-chain-mismatch', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-block-original-clear-rebind', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-block-renderer-rebind', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-if-original-clear-rebind', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-destructured-outer-renderer', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-destructured-outer-clear', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-for-of-outer-renderer', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-for-in-outer-clear', 'rejected': True}, {'name': 'residual-same-outer-binding-captured-arrow-outer-renderer', 'rejected': True}, {'name': 'residual-same-outer-binding-captured-arrow-outer-clear', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-outer-update', 'rejected': True}, {'name': 'residual-same-outer-binding-nested-same-bound-native-setter-replacement', 'rejected': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-shadow-renderer', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-shadow-clear', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-function-parameter-shadow', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-catch-parameter-shadow', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-for-lexical-shadow', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-destructuring-shadow', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-same-named-capture-in-shadow', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-same-named-renderer-setter', 'passed': True}, {'name': 'residual-genuine-lexical-shadow-unrelated-class-static-var-shadow', 'passed': True}, {'name': 'setter-same-outer-computed-literal-assignment', 'rejected': True}, {'name': 'setter-same-outer-computed-escaped-literal-assignment', 'rejected': True}, {'name': 'setter-same-outer-computed-static-template-assignment', 'rejected': True}, {'name': 'setter-same-outer-dot-compound-assignment', 'rejected': True}, {'name': 'setter-same-outer-computed-compound-assignment', 'rejected': True}, {'name': 'setter-same-outer-dot-postfix-update', 'rejected': True}, {'name': 'setter-same-outer-computed-prefix-update', 'rejected': True}, {'name': 'setter-same-outer-dot-delete', 'rejected': True}, {'name': 'setter-same-outer-computed-delete', 'rejected': True}, {'name': 'setter-same-outer-computed-static-template-delete', 'rejected': True}, {'name': 'setter-same-outer-destructured-array-member', 'rejected': True}, {'name': 'setter-same-outer-destructured-object-member', 'rejected': True}, {'name': 'setter-same-outer-loop-member-for-in', 'rejected': True}, {'name': 'setter-same-outer-loop-member-for-of', 'rejected': True}, {'name': 'setter-same-outer-after-seam-before-attach', 'rejected': True}, {'name': 'setter-unrelated-or-nonwrite-computed-literal-shadow', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-computed-update-shadow', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-computed-delete-shadow', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-dot-update-delete-shadow', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-computed-static-template-shadow', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-different-member-same-receiver', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-different-receiver-exact-member', 'passed': True}, {'name': 'setter-unrelated-or-nonwrite-computed-read-not-write', 'passed': True}, {'name': 'outside-root-exact-modeled-terminal', 'passed': True}, {'name': 'outside-root-exact-modeled-move', 'passed': True}, {'name': 'outside-document-exact-modeled-move', 'passed': True}, {'name': 'card-scroll-measured-offscreen-to-full-modeled', 'passed': True}, {'name': 'card-scroll-no-op-full-modeled', 'passed': True}, {'name': 'outside-missing-native-identity', 'rejected': True}, {'name': 'outside-both-target-identities', 'rejected': True}, {'name': 'outside-root-identity-not-boolean', 'rejected': True}, {'name': 'outside-wrong-document-phase', 'rejected': True}, {'name': 'outside-wrong-document-currentTarget', 'rejected': True}, {'name': 'outside-wrong-event-object', 'rejected': True}, {'name': 'outside-wrong-current-document', 'rejected': True}, {'name': 'outside-wrong-bubble-pointer-id', 'rejected': True}, {'name': 'outside-wrong-bubble-eventTime', 'rejected': True}, {'name': 'outside-bubble-after-observed', 'rejected': True}, {'name': 'outside-wrong-composed-path', 'rejected': True}, {'name': 'outside-wrong-root-owner', 'rejected': True}, {'name': 'outside-missing-bubble', 'rejected': True}, {'name': 'outside-wrong-root-target-tag', 'rejected': True}, {'name': 'card-scroll-raw-changed', 'rejected': True}, {'name': 'card-scroll-writes-changed', 'rejected': True}, {'name': 'card-scroll-camera-changed', 'rejected': True}, {'name': 'card-scroll-source-owner-changed', 'rejected': True}, {'name': 'card-scroll-absolute-position-changed', 'rejected': True}, {'name': 'card-scroll-still-offscreen', 'rejected': True}, {'name': 'card-scroll-viewport-changed', 'rejected': True}, {'name': 'card-scroll-foreign-document', 'rejected': True}, {'name': 'card-scroll-frame-rect-mismatch', 'rejected': True}, {'name': 'card-scroll-negative-scroll', 'rejected': True}, {'name': 'card-scroll-lease-changed', 'rejected': True}]+[{'name': 'residual-source-receipt-previous-source-tree', 'rejected': True}, {'name': 'residual-source-receipt-previous-css-sha', 'rejected': True}, {'name': 'source-log-exact-approved-39-sequence', 'passed': True}, {'name': 'source-log-stale-37', 'rejected': True}, {'name': 'source-log-prior-actual-shaped-38', 'rejected': True}, {'name': 'source-log-missing-tests', 'rejected': True}, {'name': 'source-log-missing-pass', 'rejected': True}, {'name': 'source-log-missing-fail', 'rejected': True}, {'name': 'source-log-duplicate-tests', 'rejected': True}, {'name': 'source-log-duplicate-pass', 'rejected': True}, {'name': 'source-log-duplicate-fail', 'rejected': True}, {'name': 'source-log-duplicate-both', 'rejected': True}, {'name': 'source-log-malformed-duplicate', 'rejected': True}, {'name': 'source-log-fractional-tests', 'rejected': True}, {'name': 'source-log-boolean-pass', 'rejected': True}, {'name': 'source-log-nonzero-fail', 'rejected': True}, {'name': 'source-log-malformed-tests', 'rejected': True}, {'name': 'source-log-missing-plan', 'rejected': True}, {'name': 'source-log-duplicate-plan', 'rejected': True}, {'name': 'source-log-missing-outcome', 'rejected': True}, {'name': 'source-log-duplicate-outcome', 'rejected': True}, {'name': 'source-log-wrong-ordinal', 'rejected': True}, {'name': 'source-log-leading-zero-ordinal', 'rejected': True}, {'name': 'source-log-malformed-outcome', 'rejected': True}, {'name': 'source-log-failed-outcome', 'rejected': True}, {'name': 'source-log-skip-outcome', 'rejected': True}, {'name': 'source-log-skip-summary', 'rejected': True}, {'name': 'source-log-todo-summary', 'rejected': True}, {'name': 'source-log-cancelled-summary', 'rejected': True}, {'name': 'source-log-foreign-final-source-test', 'rejected': True}]}
 if case!='normal':return
 a=p/'qa-static22.json';b=p/'qa-static24.json';assert a.read_bytes()==b.read_bytes() and SHA(a.read_bytes())=='09d55bc27028277bf8b78a21a80e02f6acc198be26fd896a6b60851b4d299147';assert read(a)=={'scope': 'local CPU modeled original geometry and adverse evidence only', 'cases': [{'name': 'exact-modeled-original-source-fields', 'accepted': True, 'result': [{'asset': 'direct', 'view': 'whole', 'support': 31, 'sourceNodes': 23, 'objects': 28, 'projected': []}, {'asset': 'history', 'view': 'front', 'support': 28, 'sourceNodes': 23, 'objects': 28, 'projected': []}, {'asset': 'direct', 'view': 'card', 'support': 136, 'sourceNodes': 23, 'objects': 28, 'projected': [[1, 1]]}, {'asset': 'direct', 'view': 'card', 'support': 136, 'sourceNodes': 23, 'objects': 28, 'projected': [[1, 1]]}, {'asset': 'direct', 'view': 'left', 'support': 35, 'sourceNodes': 23, 'objects': 28, 'projected': []}, {'asset': 'history', 'view': 'right', 'support': 21, 'sourceNodes': 23, 'objects': 28, 'projected': []}]}, {'name': 'foreign-current-owner', 'accepted': False, 'result': None}, {'name': 'root-scale-change', 'accepted': False, 'result': None}, {'name': 'same-field-shifted-view', 'accepted': False, 'result': None}, {'name': 'actual-unknown-normal-bytes', 'accepted': False, 'result': None}, {'name': 'historical-raw-matrix-byte', 'accepted': False, 'result': None}, {'name': 'stale-admitted-draw', 'accepted': False, 'result': None}, {'name': 'bool-draw-counter', 'accepted': False, 'result': None}, {'name': 'negative-clock', 'accepted': False, 'result': None}, {'name': 'wrong-backing', 'accepted': False, 'result': None}, {'name': 'wrong-asset', 'accepted': False, 'result': None}, {'name': 'foreign-point', 'accepted': False, 'result': None}, {'name': 'no-writer', 'accepted': False, 'result': None}, {'name': 'wrong-source-material', 'accepted': False, 'result': None}, {'name': 'artwork-source-alias', 'accepted': False, 'result': None}, {'name': 'wrong-native-authority-literal', 'accepted': False, 'result': None}, {'name': 'wrong-native-owner-flag', 'accepted': False, 'result': None}, {'name': 'wrong-native-lease-clock', 'accepted': False, 'result': None}, {'name': 'missing-native-lease', 'accepted': False, 'result': None}, {'name': 'wrong-original-frame-host', 'accepted': False, 'result': None}]}
def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);ap.add_argument('--ref',default=BRANCH);a=ap.parse_args();assert re.fullmatch('[0-9a-f]{40}',a.head)and a.ref==BRANCH and a.run.isdigit();external={'GITHUB_RUN_ID':a.run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':a.head,'GITHUB_REF':a.ref};expected={f'doric-ledd1-1101-{c}'for c in CASES};assert {x.name for x in a.root.iterdir()if x.is_dir()}==expected
 assert subprocess.check_output(['git','rev-parse','HEAD'],text=True).strip()==a.head and subprocess.check_output(['git','rev-parse','HEAD~1^{tree}'],text=True).strip()=='6a1951d3bc1e2ca329b22924e300a047f2b03b5b'
 result={};compiledIdentity=None
 for case in CASES:
  p=a.root/f'doric-ledd1-1101-{case}';b=p/'browser';inv=verify_inventory(p,case,external);verify_static(p,case);r=read(b/'result.json');assert r['case']==case and r['verified']is True and r['error']is None and not r['visualFailures']and not read(b/'visual-failures.json');groups=read(b/'groups.json');assert [x['group']for x in groups]==r['groups'];G=group_roster(groups,case,read(p/'actual-compiled-locator.json')['path']);observedCompiled=direct_reference(p,b,G)
  compiledIdentity=join_compiled_identity(compiledIdentity,observedCompiled)
  n,receipts,blobs=body_proof(p,b,case);raw,seed=raw_proof(p,b);assert raw==r['raws']and n==r['requests']==r['responses']==r['finished'];images=read(b/'images.json');assert len(images)==r['images']and len({x['path']for x in images})==len(images)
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
   z=G['same-length-poison-fail-closed'];assert z['held']['mainReceipt']['completedAt']<=z['held']['completedAt']<=z['releasedStartedAt']<=z['releasedFinishedAt'];assert_neutral(z['audit']);assert z['audit']['raw']==G['one-exact-direct-source-and-solver-Blob']['audit']['raw']==seed['double']['raw']and not z['audit']['writes']and not z['audit']['leases']and z['audit']['contexts']==z['audit']['draws']==0 and z['audit']['attachment']=={'count':0,'contextCount':0}and z['lease']['distinct']and z['lease']['acquired']and not z['evidence']['leases']and not any(x['type']=='text/javascript'for x in z['evidence']['blobs'])
  elif case=='lifecycle':
   z=G['native-pagehide-and-exact-reentry'];before,after=reentry_pagehide(b,z);assert_neutral(after);z=G['native-pending-offer-pagehide-no-observed-delivery'];assert_document(b,z['before']);assert z['successor']['distinct']and z['successor']['acquired']and not any(x['kind']=='delivery'for x in z['events']['lease']);before,after=pagehide_pair(z['events'],z['before']['raw'],z['before']);assert_neutral(after)
  result[case]={'files':inv,'groups':len(groups),'raws':raw,'nativeRequests':n,'namedSourceReceipts':receipts,'blobRequests':blobs,'images':len(images),'malformedMarkers':marker,'consoleLevels':cls['byType'],'extra':extra}
 print(json.dumps({'status':'actual bounded standalone original documentary geometry and detached original unitless count-card evidence verified','sourceScope':'no actual hardware control, connection, output, calibration, measurement, biology, native Palace, Quest or deployment claim','external':external,'caseCount':len(result),'cases':result},indent=2))
if __name__=='__main__':main()
