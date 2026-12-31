#!/usr/bin/env python3
"""Independent evidence replay: exact files, native HTTP/Blob/body, canonical custody, visuals and ideal science."""
import argparse,base64,collections,csv,hashlib,io,json,math,os,pathlib,re,struct,urllib.parse
from PIL import Image
CASES=['normal', 'early', 'authority', 'shared', 'consent', 'gl', 'visual', 'macros', 'pointer', 'pinch', 'wheel', 'narrow_320','narrow_390','narrow_768','narrow_1000', 'integrity', 'lifecycle']
BRANCH='refs/heads/equipment/qa-12-01-current-v7-retained-source-surveys';ROUTE='/equipment-prototypes/12-01/current/'
MODEL='/equipment/12-01/zeiss-discovery-v12.glb';MODEL_SHA='ddbe57602e80ed06cdc4cf10aeed7b3b31d2720810c7f79a9f7d40bdca7eff13'
POISON_SHA='538b6efa3a312f50eef4c4b406a85a295f6d5e8a89bd9f4dc614621211df8fce'
TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb'
SOLVER='/equipment/12-01/solver.mjs';SOLVER_SHA='ce6d4e45d96c62f89fc574f5267785177e38b15610a4c42daf87b61877bf5471'
SOURCES={'/equipment/12-01/zeiss-discovery-v12.glb': (328472, 'ddbe57602e80ed06cdc4cf10aeed7b3b31d2720810c7f79a9f7d40bdca7eff13', 'model/gltf-binary'), '/simulations/crystal-palace/working-models/12-01.glb.gz': (174899, '30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563', 'application/gzip'), '/equipment/12-01/solver.mjs': (2563, 'ce6d4e45d96c62f89fc574f5267785177e38b15610a4c42daf87b61877bf5471', 'text/javascript; charset=utf-8'), '/equipment/12-01/interactions.json': (1120, '44f2b7af715fc76ae5eeebd4e437503e37f508bb5a7e3d8343b8f543f4eb669f', 'application/json; charset=utf-8'), '/equipment/12-01/reference-plan.json': (977, 'c59221ab3f57b5ab25e68768645b50e2a40aed195515a1fc7288730e52d32fbe', 'application/json; charset=utf-8'), '/equipment/12-01/example-view.json': (1195, '22d47af3538aeb0a6b9ebe07b4df2961705c72c4ce6e788355dc66c9954b45ef', 'application/json; charset=utf-8'), '/equipment/12-01/verification.json': (1162, '5cf9008b0d0aeb4c49f8119898bd4390bb11ded3a734015d045a6591c207afa6', 'application/json; charset=utf-8')}
SOURCE_IMAGES={}
SOURCE_IMAGE_COUNTS={}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
KEY='bts.12-01.inert-stereo-journal.v1';UNITS=[65,0,55296,66,56320,13,10];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
from qa_validation_cases import REQUIRED, EXPECTED_DOCUMENTS, verify_case,image_verify,verify_image_roster,NARROW_WIDTHS,NARROW_ORIGINAL,native_file,typed,finite,integer
from qa_orbit import PATH as ORBIT,RAW_SIZE as ORBIT_SIZE,RAW_SHA as ORBIT_SHA,STRIPPED_SHA as ORBIT_STRIPPED,is_orbit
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

HOSTILE_MARKER_PATHS=frozenset({'native-inputs/bad-0.json','native-inputs/bad-1.json'})
def exact_hostile_marker_paths(b,G,case,seed):
 if case!='consent':
  assert all(not (b/p).exists() for p in HOSTILE_MARKER_PATHS)
  return set()
 A=seed['records']['finite-zoom-1'];B=seed['records']['point'].encode('utf-8')
 expected=[b'\xef\xbb\xbf'+B,b'\xc3\x28',b' '+B,b'{"schema":"wrong",'+B[1:]]
 # Exact original V5 pinned seed bytes; not read from a substituted fixture.
 assert (len(expected[0]),SHA(expected[0]))==(942,'d403f4f370ca59b7ee6b7ef7ffd9b207b255de5d46225bb123ad44447e336e7d')
 assert (len(expected[1]),SHA(expected[1]))==(2,'eddf68639913a3cb8331cdfe7f87559e0beccf2c289c0d90ac4d89b3204004f8')
 statuses=['Import refused: Use exact BOM-free canonical UTF-8 journal bytes',"Import refused: Failed to execute 'decode' on 'TextDecoder': The encoded data was not valid.",'Import refused: Journal must be canonical and replay exactly','Import refused: Journal must be canonical and replay exactly']
 ids=set();owner=None;seen=set()
 for i,raw in enumerate(expected):
  z=G['invalid-before-consent-'+str(i)];r=z['file'];a=z['audit'];name='bad-'+str(i)+'.json';rel='native-inputs/'+name;path=b/rel
  assert r['input']==rel and path.is_file() and not path.is_symlink() and path.read_bytes()==raw
  assert typed(r['bytes'],len(raw)) and r['sha256']==SHA(raw) and native_file(b,r)==raw
  native1,native2=r['native'];app=r['app'][0];click=r['clicks'][0]
  assert all(x['name']==name and typed(x['size'],len(raw)) for x in [native1,native2,app]) and app['deferred']is False
  fid=app['fileIdentity'];assert integer(fid) and fid not in ids and typed(native1['fileIdentity'],fid) and typed(native2['fileIdentity'],fid);ids.add(fid)
  assert all(any(typed(x,v)for v in a['fileEvents'])for x in [native1,native2]) and any(typed(app,v)for v in a['files']) and any(typed(click,v)for v in a['events'])
  assert click['action']=='file' and click['targetTag']=='INPUT' and click['nativeLost']is False and click['url']==a['url'] and typed(click['timeOrigin'],a['timeOrigin'])
  same=[a['url'],a['timeOrigin'],a['page'],a['document']];assert owner is None or typed(owner,same);owner=same
  assert all(finite(v)for v in [click['at'],native1['at'],native2['at'],app['at'],app['nativeResolvedAt'],a['observedTime']]) and click['at']<=native1['at']<=native2['at']<=app['at']<=app['nativeResolvedAt']<=a['observedTime']
  assert typed(a['raw'],A) and typed(a['writes'],[]) and a['dom']['dialog']is False and a['dom']['status']==statuses[i]
  if i in (0,1):seen.add(rel)
 assert seen==HOSTILE_MARKER_PATHS
 return seen
def verify_markers_for_case(b,G,case,seed):
 # Existing main strictly verifies inventory, original case native receipts,
 # body provenance and original consent before reaching this call.
 allowed=exact_hostile_marker_paths(b,G,case,seed);actually_skipped=set();count=0
 for f in sorted(b.rglob('*.json')):
  rel=f.relative_to(b).as_posix()
  if rel in allowed:
   assert f.is_file() and not f.is_symlink() and rel not in actually_skipped;actually_skipped.add(rel)
  elif rel=='exact-utf8-mime-manifest.json':
   read(f) # existing separate strict MIME manifest parse/body-proof unchanged
  else:
   count+=markers(read(f))
 assert actually_skipped==allowed and ((count>0)==(case=='consent'))
 return count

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
  mime,types=route_type(req['url'],res.get('utf8'));assert req['type']in types and res['typed']==typed_values(req['headers'],res['headers'],mime,ORBIT_SIZE if is_orbit(req['url'])else res['bodyBytes'])
  if res.get('utf8'):assert res['distSHA256']==res['utf8']['sha256']and res['distBytes']==res['utf8']['bytes']and (is_orbit(req['url'])or (res['bodySHA256'],res['bodyBytes'])==(res['utf8']['sha256'],res['utf8']['bytes']))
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
 assert primary.get('referer')==binding['url']and all(h.get(k)==v and (k not in primary or primary[k]==v)for k,v in expected.items())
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
 initiator=start['initiator'];assert initiator['type']=='script' and start['type']=='Script'
 stack=initiator['stack'];frames=stack['callFrames'];assert type(frames)is list and frames
 # The actual immediate native script stack must name the pinned compiled URL
 # and the exact original lexically bound URL operand Identifier start.
 # CDP positions are zero-based; observed Chrome reports operand, not keyword.
 owner=original['owner'];assert owner['name']=='startV12'and owner['type']=='FunctionDeclaration'and owner['async']is owner['exported']is True and locator['path']=='/equipment-prototypes/12-01/current/app.mjs?viewer-theme=1'and (site['line'],site['columnStart'])==(154,115)
 f=frames[0];assert type(f['functionName'])is str and f['functionName']==owner['name'] and f['url']==origin+locator['path'] and type(f['lineNumber'])is type(f['columnNumber'])is int and (f['lineNumber'],f['columnNumber'])==(site['line']-1,site['columnStart']-1)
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
   if isModule:assert start['type']=='Script'and len(p)==1 and not d and item['kind']=='solver-module'and c['sha256']==SOLVER_SHA and c['bytes']==2563 and c['revokedAt']>=c['at'];solver_blob_local(c,z['localDocument'],locator);solver_import_site(start,c['origin'],locator);moduleURLs.add(url);module_count+=1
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
 rows=read(b/'native-model-server.json');state=read(b/'native-model-server-terminal.json');assert state['case']==case and state['caseVerified']is True and state['redFinal']is False and state['active']==0 and state['count']==len(rows)and state['distBytes']==328472 and state['distSHA256']==MODEL_SHA and state['distUnchanged']is True and state['distError']is None
 assert [x['ordinal']for x in rows]==list(range(1,len(rows)+1))
 def original_phase(r):
  header_array(r['requestHeaderArray'],r['requestHeaders']);header_array(r['responseHeaderArray'],r['responseHeaders'])
  assert r['phase']in ['original','poison'];epoch=0 if r['phase']=='original'else 1;sha=MODEL_SHA if epoch==0 else POISON_SHA
  assert r['epoch']==epoch and r['accepted']is True and r['refusal']is None and r['error']is None and r['complete']is True and r['method']=='GET'and r['path']==MODEL and r['status']==200 and r['bodyBytes']==328472 and r['bodySHA256']==sha and r['distSHA256']==MODEL_SHA and all(type(r[k])in [int,float]and math.isfinite(r[k])and r[k]>=0 for k in ['startedAt','finishedAt'])and r['startedAt']<=r['finishedAt']
  typed=typed_values(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',328472);return typed
 types=[original_phase(r)for r in rows];groups=read(b/'groups.json');g=[x for x in groups if x['group']=='standard-http-'+MODEL];assert len(g)==1 and g[0]['modelReceipt']==rows[0]and rows[0]['phase']=='original'and g[0]['typed']==types[0]and g[0]['sha256']==rows[0]['bodySHA256']==MODEL_SHA and g[0]['bytes']==328472
 def key(phase,h,typed,sha):return (phase,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
 actual={};pwm={};pwdocs={};docids=collections.defaultdict(set)
 for z in receipts:
  dc=(z['page'],z['document'])
  for x in z['matched']:
   if x['path']!=MODEL:continue
   n=x['native'];nid=(z['page'],n['id']);assert n==nativeAll[z['page']][n['id']] and n['document']==z['document'];phase='original'if z['valid']else'poison';sha=MODEL_SHA if z['valid']else POISON_SHA;assert x['bytes']==328472 and x['sha256']==sha and x['extra']['hasExtraInfo']is True and len(x['extra']['request'])==1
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
 assert len(actual)==len(poison)==328472 and SHA(actual)==MODEL_SHA and actual[-1]==0 and poison==actual[:-1]+bytes([actual[-1]^1])and SHA(poison)==POISON_SHA
def all_native_body_reads(b,native,bindings):
 rows=read(b/'native-cdp-body-reads.json');ids={(x['page'],x['nativeID'])for x in rows}
 assert len(ids)==len(rows)and ids=={(pid,r['id'])for pid,rr in native.items()for r in rr.values()if 'finished'in r}
 for x in rows:
  r=native[x['page']][x['nativeID']];dc=(x['page'],x['document']);d=bindings[dc];native_current(r,d);event_lifecycle(r,['start','response','finished'])
  assert x['url']==r['start']['request']['url']and x['document']==r['document']and type(x['base64Encoded'])is bool and max(e['at']for e in r['events'])<=x['requestedAt']<=x['returnedAt']
  assert x['bodyFile']=='native-bodies/'+x['sha256']+'.bin';raw=(b/x['bodyFile']).read_bytes();assert len(raw)==x['bytes']and SHA(raw)==x['sha256'] and raw
 return {(x['page'],x['nativeID']):x for x in rows}
def orbit_actual(raw,published,declared):
 assert (len(published),SHA(published),published[:3])==(38797,ORBIT_SHA,bytes([239,187,191]))
 if (len(raw),SHA(raw))==(38797,ORBIT_SHA):assert raw==published and declared=='exact-native-raw'
 else:assert (len(raw),SHA(raw))==(38794,ORBIT_STRIPPED)and raw==published[3:]and declared=='exact-pinned-BOM-stripped-native-text'
 return True
def ordinary_tuple(url,method,typ,status,size,digest,file,typed,req):
 size,digest,file=(38797,ORBIT_SHA,'published-bodies/'+ORBIT_SHA+'.bin')if is_orbit(url)else(size,digest,file)
 return equivalence_key(url,method,typ,status,size,digest,file,typed)+(tuple((k,req.get(k))for k in MODEL_REQ),)
def ordinary_proof(b,R,S,F,native,bindings,extras,reads,autoIDs,mainRows,namedRows,blobRows):
 docs=set(bindings);rows=read(b/'native-ordinary-http-receipts.json');assert len(rows)==len(docs)and {(x['page'],x['document'])for x in rows}==docs
 mainIDs={(x['page'],x['native']['id'])for x in mainRows.values()};sourceIDs={(x['page'],v['native']['id'])for x in namedRows for v in x['matched']};blobIDs={(x['page'],v['native']['id'])for x in blobRows for v in x['native']};sourcePW={v['request']['id']for x in namedRows for v in x['playwright']};mainPW={x['playwright']['request']['id']for x in mainRows.values()};blobPW={v['request']['id']for x in blobRows for v in x['requests']};allIDs={(pid,r['id'])for pid,rr in native.items()for r in rr.values()};special=[mainIDs,sourceIDs,blobIDs,autoIDs];assert sum(map(len,special))==len(set.union(*special))
 expectedNative=allIDs-set.union(*special);specialPW=[mainPW,sourcePW,blobPW];assert sum(map(len,specialPW))==len(set.union(*specialPW));expectedPW=set(R)-set.union(*specialPW)
 ordinaryNative=set();ordinaryPW=set();orbitUsed=set();orbitServer=read(b/'native-orbit-server.json');assert read(b/'native-orbit-server-terminal.json')=={'active':0,'count':len(orbitServer)}
 for z in rows:
  dc=(z['page'],z['document']);d=bindings[dc];assert z['binding']==d and z['autoIconIDs']==sorted(i for p,i in autoIDs if p==dc[0]and native[p][i]['document']==dc[1]);nk=[];pk=[]
  actualNative={i for p,i in expectedNative if p==dc[0]and native[p][i]['document']==dc[1]};actualPW={i for i in expectedPW if (R[i]['page'],R[i]['document'])==dc}
  assert len(z['native'])==len(actualNative)and {x['native']['id']for x in z['native']}==actualNative and len(z['playwright'])==len(actualPW)and {x['request']['id']for x in z['playwright']}==actualPW
  for x in z['native']:
   r=x['native'];key=(dc[0],r['id']);assert key not in ordinaryNative and r==native[dc[0]][r['id']];ordinaryNative.add(key);event_lifecycle(r,['start','response','finished']);native_current(r,d)
   a=r['start'];rr=r['response']['response'];u=x['url'];assert u.startswith('http://127.0.0.1:')and a['request']['url']==rr['url']==u and r['events'][0]['at']>=d['cdpNavigation']['at']and a['request']['method']=='GET'and rr['status']==200 and not any(rr.get(k)for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache'])
   path=urllib.parse.unquote(urllib.parse.urlparse(u).path);utf=read(b/'exact-utf8-mime-manifest.json').get(path.lstrip('/'));assert x['utf8']==utf;mime,types=route_type(u,utf);assert a['type'].lower()in types and rr['mimeType'].lower()==mime.split(';')[0]
   h=normalized(a['request']['headers']);rh=normalized(rr['headers']);wireSize=ORBIT_SIZE if is_orbit(u)else x['bytes'];typed=typed_values(h,rh,mime,wireSize);extra=extra_proof(r,extras,mime,wireSize,typed);eh=normalized(extra['request'][0]['event']['headers'])
   assert x['requestHeaders']==h and x['responseHeaders']==rh and x['typed']==typed and x['extra']==extra and x['extraRequestHeaders']==eh and extra['hasExtraInfo']is True
   raw=(b/x['bodyFile']).read_bytes();published=(b/x['distBodyFile']).read_bytes();assert x['bodyFile']=='native-bodies/'+x['sha256']+'.bin' and len(raw)==x['bytes']and SHA(raw)==x['sha256']
   if is_orbit(u):
    assert x['distBodyFile']=='published-bodies/'+ORBIT_SHA+'.bin' and a['type']=='Script';orbit_actual(raw,published,x['wireRepresentation']);wire=x['wireReceipt'];matches=[q for q in orbitServer if d['plan']['at']<=q['startedAt']<=q['finishedAt']<=z['completedAt'] and q['path']==ORBIT and all(q['requestHeaders'].get(k)==eh.get(k)for k in MODEL_REQ)]
    assert len(matches)==1 and wire==matches[0] and wire['ordinal']not in orbitUsed and wire['complete']is True and wire['status']==200 and wire['method']=='GET'and wire['error']is None and wire['bodyBytes']==ORBIT_SIZE and wire['bodySHA256']==ORBIT_SHA and (b/wire['bodyFile']).read_bytes()==published and typed_values(wire['requestHeaders'],wire['responseHeaders'],mime,ORBIT_SIZE)==typed
    header_array(wire['requestHeaderArray'],wire['requestHeaders']);header_array(wire['responseHeaderArray'],wire['responseHeaders']);orbitUsed.add(wire['ordinal'])
   else:assert x['distBodyFile']=='published-bodies/'+x['sha256']+'.bin' and raw==published
   if utf:assert raw.decode('utf-8','strict').encode('utf-8')==raw and utf['sha256']==SHA(published)and utf['bytes']==len(published)
   v=reads[key];assert v['bodyFile']==x['bodyFile']and v['sha256']==x['sha256']and v['bytes']==x['bytes']and v['returnedAt']<=z['completedAt']
   nk.append(ordinary_tuple(u,a['request']['method'],a['type'],rr['status'],x['bytes'],x['sha256'],x['bodyFile'],typed,eh))
  for x in z['playwright']:
   r=x['request'];a=x['response'];i=r['id'];assert i not in ordinaryPW and r==R[i]and a==S[i]and a['nativeFinished']==F[i]and r['url'].startswith('http://127.0.0.1:')and (a['sameDist']or is_orbit(r['url'])and a.get('wireRepresentation')=='exact-pinned-BOM-stripped-native-text')and a['bodyRead']['returnedAt']<=z['completedAt'];ordinaryPW.add(i);headers(r,a);pw_current(r,a,F[i],d,bindings[(dc[0],dc[1]-1)]['playwrightNavigation']if dc[1]>1 else None)
   pk.append(ordinary_tuple(a['url'],r['method'],r['type'],a['status'],a['bodyBytes'],a['bodySHA256'],a['bodyFile'],a['typed'],r['headers']))
  assert collections.Counter(nk)==collections.Counter(pk)
  classes=[{'typedTuple':k,'cdpIDs':[x['native']['id']for x,v in zip(z['native'],nk)if k==v],'playwrightIDs':[x['request']['id']for x,v in zip(z['playwright'],pk)if k==v]}for k in sorted(set(nk),key=lambda v:json.dumps(v,sort_keys=True))]
  assert z['typedEquivalentClasses']==json.loads(json.dumps(classes))
 direct=[r for r in orbitServer if r['ordinal']not in orbitUsed];assert len(direct)==1;w=direct[0];assert w['complete']is True and w['status']==200 and w['path']==ORBIT and w['method']=='GET'and w['error']is None and w['bodyBytes']==ORBIT_SIZE and w['bodySHA256']==ORBIT_SHA and w['requestHeaders'].get('referer') is None and len((b/w['bodyFile']).read_bytes())==ORBIT_SIZE and SHA((b/w['bodyFile']).read_bytes())==ORBIT_SHA
 assert sorted(x['ordinal']for x in orbitServer)==list(range(1,len(orbitServer)+1))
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
   elif path==MODEL:assert y['bodyBytes']==y['distBytes']==328472 and y['distSHA256']==MODEL_SHA and y['bodySHA256']==(POISON_SHA if poison else MODEL_SHA)and y['sameDist']is(not poison)
   elif is_orbit(x['url']):assert y['distBytes']==ORBIT_SIZE and y['distSHA256']==ORBIT_SHA and y['wireRepresentation']in ['exact-native-raw','exact-pinned-BOM-stripped-native-text']
   elif path in SOURCES:size,digest,mime=spec(path);assert y['bodyBytes']==y['distBytes']==size and y['bodySHA256']==y['distSHA256']==digest and y['sameDist']is True
   else:assert y['sameDist']is True and y['bodySHA256']==y['distSHA256']and y['bodyBytes']==y['distBytes']
  else:assert x['url'].startswith('blob:http://127.0.0.1:')
  assert y['bodyFile']=='native-bodies/'+y['bodySHA256']+'.bin' and SHA((b/y['bodyFile']).read_bytes())==y['bodySHA256']and (b/y['bodyFile']).stat().st_size==y['bodyBytes']
  br=y['bodyRead'];assert br['sameNativeRequest']is True and F[i]['at']<=br['requestAt']<=br['returnedAt']
  if x['url'].startswith('http'):
   assert y['distBodyFile']=='published-bodies/'+y['distSHA256']+'.bin';published=(b/y['distBodyFile']).read_bytes();actual=(b/y['bodyFile']).read_bytes();assert len(published)==y['distBytes']and SHA(published)==y['distSHA256']and (actual==published)is y['sameDist']
   if is_orbit(x['url']):orbit_actual(actual,published,y['wireRepresentation']);assert y['sameDist']is(y['wireRepresentation']=='exact-native-raw')
   elif y['sameDist'] is False:assert poison;poison_exact(published,actual)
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
  for m in modules:assert m['origin'].startswith('http://127.0.0.1:')and m['sha256']==SOLVER_SHA and m['bytes']==2563 and m['revokedAt']>=m['at'] and len([v for v in z['requests']if v['kind']=='solver-module'and v['creation']==m])==1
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
  if path.endswith('.gz'):original=gzip.decompress(original);assert len(original)==890088 and SHA(original)=='3b40d943c02388b856d6a00909600b7cc505f641c457cf64b3e6d165d1edf651'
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
   m=modules[0];solver_blob_local(m,z,read(root/'actual-compiled-locator.json'));assert m['sha256']==SOLVER_SHA and m['bytes']==2563 and m['revokedAt']is not None and any((r['page'],r['document'])==dc and any(x['kind']=='solver-module'and x['creation']['url']==m['url']for x in r['requests'])for r in blob)
 assert sorted(x['file']for z in blob for x in z['downloads'])==sorted(x['file']for x in downloads)
 flush_roster(req,read(b/'native-only-flush.json'),read(b/'groups.json'),case,receipts,blob,nativeAll,reads,ordinaryNative)
 host_actions(b,case)
 return len(R),len(receipts),len(ids)
def flush_roster(req,receipts,groups,case,sources,blobs,native,reads,ordinaryNative):
 docs={(x['page'],x['document'])for x in req};final=[x for x in receipts if x['phase']=='final'];pre=[x for x in receipts if x['phase']=='preliminary'];assert len(final)==len(docs)and {(x['page'],x['document'])for x in final}==docs and [x['ordinal']for x in receipts]==list(range(1,len(receipts)+1))
 assert [(x['page'],x['document'],x['reason'])for x in pre]==([('page-2',2,'pending-home-before-successor')]if case=='lifecycle'else[])
 for z in receipts:
  dc=(z['page'],z['document']);f=z['final'];assert f and type(f['completedAt'])in(int,float)and math.isfinite(f['completedAt'])and f['completedAt']>=0 and f['stableCompleteRounds']==2 and len(z['rounds'])>=2
  s=f['snapshot'];assert not any(s[k]for k in ['pending','failed','faviconPending','nativePending','nativeFailures','nativeCache'])
  ids={x['id']for x in req if (x['page'],x['document'])==dc};seen=set(s['requested']);assert len(seen)==len(s['requested'])and seen==set(s['responseIDs'])==set(s['finishedIDs'])==set(f['bodyIDs'])and (seen==ids if z['phase']=='final'else seen<=ids)
  actual={r['id']for r in native[dc[0]].values()if r['document']==dc[1]};nids=set(s['nativeIDs']);assert len(nids)==len(s['nativeIDs'])and (nids==actual if z['phase']=='final'else nids<=actual)
  assert set(f['nativeBodyIDs'])=={i for i in nids if (dc[0],i)in reads}and len(f['nativeBodyIDs'])==len(set(f['nativeBodyIDs'])) and set(f['ordinaryIDs'])=={i for i in nids if (dc[0],i)in ordinaryNative}
  assert all(reads[(dc[0],i)]['returnedAt']<=f['completedAt']for i in f['nativeBodyIDs'])
  rounds=z['rounds'][-2:]
  for r in rounds:
   assert not r.get('pending')and r['before']==r['after']==s and r['documentBindingBefore']==r['documentBindingAfter']==f['documentBinding']and r['bodyIDs']==f['bodyIDs']and r['nativeBodyIDs']==f['nativeBodyIDs']and r['ordinaryIDs']==f['ordinaryIDs']and r['task']['readyState']=='complete'and r['task']['url']==f['documentBinding']['url']and r['task']['resourceEntries']==f['task']['resourceEntries']
   assert all(type(v['name'])is str and type(v['initiatorType'])is str and type(v['responseEnd'])in(int,float)and math.isfinite(v['responseEnd'])and v['responseEnd']>=0 for v in r['task']['resourceEntries'])
  assert f['sourceReceipts']==[x['label']for x in sources if (x['page'],x['document'])==dc]and f['blobReceipts']==sum((x['page'],x['document'])==dc for x in blobs)==1
  assert sum(g['group']==z['group']and g['receipt']==z for g in groups)==1
def host_actions(b,case):
 plans=read(b/'native-document-binding.json')['plans'];finals={(z['page'],z['document']):z for z in read(b/'native-only-flush.json')if z['phase']=='final'};rows=read(b/'native-host-actions.json');expect={(pid,z['document'])for pid,seq in plans.items()for z in seq[1:]};assert len(rows)==len(expect)and {(x['page'],x['currentDocument'])for x in rows}==expect
 for z in rows:
  pid,doc=z['page'],z['currentDocument'];assert type(doc)is int and z['previousDocument']==doc-1;prev=finals[(pid,doc-1)];f=prev['final'];plan=plans[pid][doc-1];current=finals[(pid,doc)]['final']['documentBinding']
  assert z['priorFlush']==prev['ordinal']and z['priorNativeIDs']==f['snapshot']['nativeIDs']and z['priorBodyIDs']==f['nativeBodyIDs']and z['url']==plan['url']==current['url']and z['reload']is plan['reload']and z['issuedAt']==plan['at']and all(type(v)in(int,float)and math.isfinite(v)and v>=0 for v in [f['completedAt'],z['issuedAt'],z['returnedAt']])and f['completedAt']<=z['issuedAt']<=z['returnedAt']<=finals[(pid,doc)]['final']['completedAt']
def expected_documents(case):
 return EXPECTED_DOCUMENTS[case]
def group_roster(groups,case,locator):
 names=[x['group']for x in groups];c=collections.Counter(names);assert len(names)==len(c)and all(c[x]==1 for x in REQUIRED[case])and c['actual-native-requestfinished-and-body-outside-handler']==1
 standards=[ROUTE,*SOURCES,'/scripts/viewer-theme.js',locator,'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment-prototypes/12-01/current/session.mjs','/equipment-prototypes/12-01/current/rig.mjs','/equipment-prototypes/12-01/current/pointer.mjs','/equipment-prototypes/12-01/current/diagrams.mjs','/equipment-prototypes/12-01/current/station.css','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js'];assert {n for n in names if n.startswith('standard-http-')}=={'standard-http-'+p for p in standards}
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
def direct_reference(p,b,G):
 locator=read(p/'actual-compiled-locator.json');assert locator['path']=='/equipment-prototypes/12-01/current/app.mjs?viewer-theme=1'and locator['sourcePath']=='/equipment-prototypes/12-01/current/app.mjs'and locator['bytes']==26444 and locator['sha256']=='f882d70885515b071a29e6bba631b15ce179fd00525dbe5f9676973d5f8ebdab'
 s=locator['solverBlob'];assert s['owner']=={'name':'startV12','type':'FunctionDeclaration','async':True,'exported':True,'location':{'line':11,'columnStart':23,'columnEnd':31,'endLine':11,'text':'startV12'}};assert s['binding']=='url'and s['import']=={'line':154,'columnStart':108,'columnEnd':119,'endLine':154,'text':'import(url)'}and s['importOperand']=={'line':154,'columnStart':115,'columnEnd':118,'endLine':154,'text':'url','type':'Identifier'}
 pins={x['path'].removeprefix('public/'):x for x in read(p/'frozen-source-pins.json')if x['path'].startswith('public/')}
 for name,g in G.items():
  if not name.startswith('standard-http-'):continue
  path=g['path'];u=urllib.parse.urlsplit(path);h=urllib.parse.urlsplit(g['url']);assert name=='standard-http-'+path and g['requestedURL']==g['url']and h.path==u.path and h.query==u.query and g['method']=='GET'and g['status']==200
  mime,_=route_type(g['url'],g['utf8']);assert g['typed']==typed_values(g['requestHeaders'],g['headers'],mime,g['bytes'])
  key=u.path.lstrip('/')+('index.html'if path.endswith('/')else'')
  if path==ROUTE:assert (g['bytes'],g['sha256'])==(6340,'7fe8fc4abf45133db437b9ca18c52b842758d8f2107d8035df2bbfbc7791bbfa')
  elif path=='/vendor/three/three.module.js':assert(g['bytes'],g['sha256'])==(631075,'5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79')
  elif key in pins and path!=TECH_PATH:assert(g['bytes'],g['sha256'])==(pins[key]['bytes'],pins[key]['sha256'])
  elif path==TECH_PATH:assert(g['bytes'],g['sha256'])==(7033,TECH_SHA)
  else:assert path in ['/technical-publication.json','/viewer-theme-coverage.json']and SHA((p/path.lstrip('/')).read_bytes())==g['sha256']
 technical_publisher(p)
 viewer=read(p/'static-viewer-proof.json');assert viewer['scope']=='actual standard dist exact pinned viewer publication document and vendor transforms; not a browser request' and viewer['app']=={'url':locator['path'],'bytes':26444,'sha256':locator['sha256']}
 wanted=[('equipment-prototypes/12-01/current/index.html',6192,'9a0c636a0710fc8bfc3dc98cf7eacf2c603d0f03fca139a5d41ba310da6aa952',6340,'7fe8fc4abf45133db437b9ca18c52b842758d8f2107d8035df2bbfbc7791bbfa',0),('vendor/three/three.module.js',631039,'d835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f',631075,'5808864a9b3b341b971e12018c2df30ffeb3ade38e78c3f34e9e6ee31a8eaa79',1)]
 assert len(viewer['rows'])==2;coverage=read(p/'viewer-theme-coverage.json')
 for z,w in zip(viewer['rows'],wanted):
  path,sz,sha,size,outsha,count=w;assert(z['path'],z['raw'],z['rawSHA'],z['served'],z['servedSHA'])==(path,sz,sha,size,outsha)
  raw=(p/z['files']['raw']).read_bytes();pub=(p/z['files']['served']).read_bytes();expected=(p/z['files']['expected']).read_bytes();assert len(raw)==sz and SHA(raw)==sha and len(pub)==size and SHA(pub)==outsha and pub==expected
  assert z['coverage']=={'file':path,'bundled':count}and [x for x in coverage['changed']if x['file']==path]==[z['coverage']]
  if path.endswith('.html'):
   want=raw.replace(b'<head>',b'<head><link rel="stylesheet" href="/styles/viewer-theme.css"><script src="/scripts/viewer-theme.js"></script>',1)
   for script in [b'/scripts/theme.js',b'/scripts/viewer-theme.js',b'./app.mjs']:
    if script==b'/scripts/viewer-theme.js':
     anchor=b'<script src="/scripts/viewer-theme.js"></script>';i=want.rfind(anchor);assert i>=0;want=want[:i]+anchor.replace(b'.js"',b'.js?viewer-theme=1"')+want[i+len(anchor):]
    else:want=want.replace(b'src="'+script+b'"',b'src="'+script+b'?viewer-theme=1"',1)
   assert pub==want
  else:
   insert=b';globalThis.BTSViewer?.attach(this);';assert len(insert)==36 and pub.count(insert)==1 and pub.replace(insert,b'',1)==raw
def raw_proof(p,b):
 raw=read(b/'raws.json');a=p/'actual-node22.json';z=p/'actual-node24.json';assert a.read_bytes()==z.read_bytes();v=read(a);assert len(v)==len(raw)>0 and len({x['name']for x in raw})==len(raw)
 for x,y in zip(raw,v):
  assert x['name']==y['name']and x['kind']==y['kind']
  if x['kind']=='corrupt':assert x['raw']is None and x['rawMalformed']==MARKER and y['marker']==MARKER and y['utf16SHA256']==SHA(b''.join(k.to_bytes(2,'little')for k in UNITS))
  else:
   assert x['raw']==y['raw']
   if y['raw']is not None:assert SHA(y['raw'].encode())==y['sha256']and base64.b64decode(y['utf16LE'])==y['raw'].encode('utf-16-le')and json.loads(y['raw'])['checkpoint']==y['state']
 seed=read(p/'node22-seeds.json');other=read(p/'node24-seeds.json');assert seed['records']==other['records']and len(seed['records'])==15
 original=p/'node22-portable.json';assert original.read_bytes()==(p/'node24-portable.json').read_bytes()and SHA(original.read_bytes())=='0eb5ae2843d802703700271c7632a676ce0649d95dcee03e05d08bd7525483df'and len(read(original)['records'])==14 and all(seed['records'][k]==v for k,v in read(original)['records'].items())
 for n in ['node22-tests.log','node24-tests.log']:
  for label,expected in [('tests',26),('pass',26),('fail',0)]:assert re.findall(r'^# '+label+r' (.*)$',(p/n).read_text(),re.M)==[str(expected)]
 return len(raw),seed
def verify_static(p,case):
 repo=pathlib.Path(__file__).resolve().parents[3];manifest=read(p/'frozen-source-pins.json');assert len(manifest)==52 and len({x['path']for x in manifest})==52
 for row in manifest:
  raw=(repo/row['path']).read_bytes();assert len(raw)==row['bytes']and SHA(raw)==row['sha256']and hashlib.sha1(('blob '+str(len(raw))+'\0').encode()+raw).hexdigest()==row['git']
 pins=(p/'pins.sha256').read_text().splitlines();assert len(pins)==len(set(pins))==70
 for line in pins:
  sha,path=line.split('  ',1);assert SHA((repo/path).read_bytes())==sha
 tree=read(p/'recursive-tree.json');assert tree['baseLeaves']==9589 and tree['productLeaves']==9600 and tree['qaLeaves']==9619 and tree['sourceInheritedExact']==9589 and tree['qaInheritedExact']==9600 and tree['qaPriorLeaves']==9619 and tree['qaPriorUnchanged']==9614 and len(tree['qaChanged'])==5 and tree['qaThirdActualLeaves']==9619 and tree['qaThirdActualUnchanged']==9613 and len(tree['qaThirdActualChanged'])==6 and tree['qaFirstActualLeaves']==9619 and tree['qaSecondActualUnchanged']==9609 and len(tree['qaSecondActualChanged'])==10
 assert set(row['path']for row in manifest)|{p for p in tree['qaAdds']if not p.startswith('.github/workflows/')}=={x.split('  ',1)[1]for x in pins}
 static=read(p/'qa-static-python.json');assert static['scope']=='modeled QA controls and genuine local HTTP fixture only; no actual Chrome'and static['allPassed']is True and static['negativeCount']==168 and len(static['checks'])==206
 if case=='normal':
  for n in ['qa-static22.json','qa-static24.json']:assert read(p/n)['scope']=='modeled original geometry and adversarial local QA only'and read(p/n)['allPassed']is True and len(read(p/n)['checks'])==48
  assert(p/'qa-static22.json').read_bytes()==(p/'qa-static24.json').read_bytes()
def verify_narrow_union(partitions):
 assert set(partitions)==set(NARROW_WIDTHS)
 names=[];totals={'nativeCharts':0,'nativeFooters':0,'nativeGeometryRecords':0,'nativeRawRows':0}
 for case in NARROW_WIDTHS:
  p=partitions[case];assert set(p)=={'names','extra','images','raws'} and type(p['names'])is list
  assert len(p['names'])==len(set(p['names'])) and set(p['names'])==set(REQUIRED[case]) and typed(p['images'],26)
  rawcount=12 if NARROW_WIDTHS[case]==390 else 10
  assert typed(p['raws'],rawcount)
  extra=p['extra'];assert typed(extra,{'nativeGeometryRecords':4,'metricViews':0,'nativeCharts':20,'nativeFooters':4,'nativeRawRows':rawcount})
  names.extend(p['names'])
  for k in totals:totals[k]+=extra[k]
 assert len(names)==len(set(names))==59 and set(names)==set(NARROW_ORIGINAL)
 assert totals=={'nativeCharts':80,'nativeFooters':16,'nativeGeometryRecords':16,'nativeRawRows':42}
 assert sum(n.startswith('native-narrow-chart-')for n in names)==40 and sum(n.startswith('native-narrow-footer-')for n in names)==8 and sum(n.startswith('native-narrow-body-')for n in names)==8
 assert {n for n in names if n.startswith('native-chart-')}=={'native-chart-owned-point-left','native-chart-owned-point-right','native-chart-synthetic-refused'}
 return {**totals,'semanticGroups':59,'nativeBodies':8,'nativeActionGroups':3,'shots':104}

def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);ap.add_argument('--ref',default=BRANCH);a=ap.parse_args();assert re.fullmatch('[0-9a-f]{40}',a.head)and a.ref==BRANCH and a.run.isdigit()
 external={'GITHUB_RUN_ID':a.run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':a.head,'GITHUB_REF':a.ref};expected={f'zeiss-v12-1201-{c}'for c in CASES};assert{x.name for x in a.root.iterdir()if x.is_dir()}==expected
 result={};partitions={}
 for case in CASES:
  p=a.root/f'zeiss-v12-1201-{case}';b=p/'browser';inv=verify_inventory(p,case,external);verify_static(p,case);r=read(b/'result.json');assert r['case']==case and r['verified']is True and r['error']is None and not r['visualFailures']and not read(b/'visual-failures.json');groups=read(b/'groups.json');assert [x['group']for x in groups]==r['groups'];G=group_roster(groups,case,read(p/'actual-compiled-locator.json')['path']);direct_reference(p,b,G)
  n,receipts,blobs=body_proof(p,b,case);raw,seed=raw_proof(p,b);assert raw==r['raws']and n==r['requests']==r['responses']==r['finished'];images=read(b/'images.json');assert len(images)==r['images']and len({x['path']for x in images})==len(images)
  verify_image_roster(b,G,case,images)
  cls=read(b/'console-classification.json');con=read(b/'console.json');assert cls['messages']==con and cls['byType']==dict(collections.Counter(x['type']for x in con))and cls['byType']==r['consoleLevels']
  extra=verify_case(b,G,case,seed);marker=verify_markers_for_case(b,G,case,seed);result[case]={'files':inv,'groups':len(groups),'raws':raw,'nativeRequests':n,'namedSourceReceipts':receipts,'blobRequests':blobs,'images':len(images),'malformedMarkers':marker,'consoleLevels':cls['byType'],'extra':extra}
  if case in NARROW_WIDTHS:
   assert typed(raw,extra['nativeRawRows'])
   partitions[case]={'names':[x['group']for x in groups if x['group']in REQUIRED[case]],'extra':extra,'images':len(images),'raws':raw}
 narrowCoverage=verify_narrow_union(partitions);assert len(result)==17
 print(json.dumps({'status':'actual bounded standalone original documentary geometry and separate finite inert ideal stereo diagram evidence verified','sourceScope':'no physical operation, acquired image, optics calibration, measurement, biological sample, native Palace, Quest, formal engineering or deployment claim','external':external,'caseCount':len(result),'cases':result,'narrowCoverage':narrowCoverage},indent=2))
if __name__=='__main__':main()
