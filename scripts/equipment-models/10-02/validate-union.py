#!/usr/bin/env python3
"""Independent evidence replay: exact files, native HTTP/Blob/body, canonical custody, visuals and ideal science."""
import argparse,base64,collections,csv,hashlib,io,json,math,os,pathlib,re,struct,urllib.parse
from PIL import Image
CASES=['normal','early','authority','shared','consent','gl','visual','pointer','narrow','integrity','lifecycle']
BRANCH='refs/heads/equipment/qa-10-02-digidata-live-source-capture-0ccc139';MODEL='/equipment/10-02/digidata-1550b.glb';SOLVER='/equipment/10-02/adc.mjs';ROUTE='/simulations/equipment/10-02/simulator/'
MODEL_SHA='2a81038a193f9124c35a0254f526cac42728baaf76d57bbd85a4b7b8c1015588';POISON_SHA='03925f459bf3266a173cfe7c91fbad68879726d504a12ba77401d3a05386c966';TECH_PATH='/styles/technical-publication.css';TECH_SHA='11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb';SOLVER_SHA='73ca0620eea55905ee539cdf764f7f88d1965ac140a725480c1704fad38e9114';KEY='bts.equipment.10-02.passive-custody.v1';UNITS=[65,0,13,10,55296,55357,56832,56320,90];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
MANIFEST='/equipment/10-02/xr-manifest.json';ARCHIVE='/equipment/10-02/multiclamp-input.json'
SOURCES={MODEL:(644092,MODEL_SHA,'model/gltf-binary'),SOLVER:(5133,SOLVER_SHA,'text/javascript; charset=utf-8'),MANIFEST:(3584,'375c58639acab5614ebba9b92b36bde8678528bca2ead9d077b3f823389e2f7a','application/json; charset=utf-8'),ARCHIVE:(4617,'29976a1ddf9ab740e8a5d95ed4f441ee0293601d9f455d3410cfc04a2a4ee4a5','application/json; charset=utf-8')}
SOURCE_IMAGES={'b99bc6be35bbeacfca1fd9240870d9734e3f046bedb15aaf37d6a43fab14761e':21068,'93089e238c3342bcee5c4837db14f3690d010ea5fcf81a70b02a7e082fee0921':24300}
def spec(path,valid=True):
 size,digest,mime=SOURCES[path];return size,(POISON_SHA if path==MODEL and not valid else digest),mime
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
REQUIRED={
 'normal':['original-legacy-ideal-exercise-no-new-custody','actual-original-ideal-ramp','actual-original-ideal-dual','actual-original-ideal-archive','blocked-power','blocked-usb','blocked-connected','blocked-dual-at-AI7','same-journal-reload-and-nominal-withholding'],
 'early':['early-native-preflight-exact-body-remove','early-native-preflight-exact-body-clear-A','early-native-preflight-exact-body-B-A','early-benign-blank-native-peer-readonly','initial-exact-read-denial-before-source','initial-exact-accessor-denial-before-source'],
 'authority':['captured-B-A','captured-clear-A','healthy-deferred-theme-native-task','retired-native-theme-no-rearm','foreign-session-synthetic-inert'],
 'shared':['actual-original-shared-stale-before-getter'],
 'consent':['untrusted-buffer-inert','invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale','exact-UTF16-forensic-repair','actual-cap127-128-park-reserve','actual-origin-quota-no-commit'],
 'gl':['synthetic-loss-inert-native-healthy','true-pre-event-and-native-loss-no-write','true-native-restored-withdrawn'],
 'visual':[*(f'actual-metric-{theme}-{pose}'for theme in ['light','dark']for pose in ['bench','front','inputs','rear','station']),'actual-dry-source-motion-restoration'],
 'pointer':['pointer-readonly-cdp-planning-detached','unpaused-unknown-synthetic-123-inert','unpaused-real-right-aux-no-commit','unpaused-trusted-stale-view-no-commit','unpaused-live-primary-synthetic-direct-doc-no-retirement','unpaused-real-lost-capture-no-commit','unpaused-native-touch-cancel-and-successor'],
 'narrow':[f'ordinary-narrow-{w}-{t}'for w in [320,360,390]for t in ['light','dark']],
 'integrity':['one-exact-direct-source-and-solver-Blob','same-length-poison-fail-closed'],
 'lifecycle':['native-pagehide-and-exact-reentry','native-pending-offer-pagehide-no-observed-delivery']}
def digest_file(root,row,key='path'):
 p=root/row[key];assert p.is_file()and not p.is_symlink()and SHA(p.read_bytes())==row['sha256'];return p
def verify_inventory(p,case,ext):
 m=read(p/'inventory.json');assert m['case']==case and m['external']==ext
 got={str(x.relative_to(p)):{'bytes':x.stat().st_size,'sha256':SHA(x.read_bytes())}for x in p.rglob('*')if x.is_file()and x!=p/'inventory.json'};assert got==m['files']and all(not x.is_symlink()for x in p.rglob('*'))
 assert read(p/'runner.json')['GITHUB_SHA']==ext['GITHUB_SHA'];assert read(p/'runner.json')['QA_CASE']==case
 return len(got)
def verify_minifier_artifact(p):
 # Independent retained-byte replay. The two specifically defined fixtures
 # must BOTH pass; neither provides an alternate accepted hash for the other.
 import tarfile
 d=p/'minifier';proof=read(p/'qa-static.json')['proof'];m=proof['minifier'];tar=d/'astro-5.17.1.tgz';raw=tar.read_bytes()
 astro={'url':'https://registry.npmjs.org/astro/-/astro-5.17.1.tgz','version':'5.17.1','bytes':628873,'sha256':'2d830e0a08a1a5279de187558ae7ed02ce10eeff50952263fbab07fa8bbcf3cc','sha512':'a03ded9714da5561aafd67dbaa4ea0c73551cfdf316bfad89697be814da35c93120f4d64eac1032f4d59953f26552601feb3209ef20e7e2410dc16cb74ddb7ec','sri':'sha512-oD3tlxTaVWGq/Wfbqk6gxzVRz98xa/rYlpe+gU2jXJMSD01k6sEDL01ZlT8mVSYB/rMgnvIOfiQQ3BbLdN237A=='}
 assert len(raw)==astro['bytes']and SHA(raw)==astro['sha256']and hashlib.sha512(raw).hexdigest()==astro['sha512']and 'sha512-'+base64.b64encode(hashlib.sha512(raw).digest()).decode()==astro['sri']and read(d/'astro-tar-receipt.json')==m['astroPackage']==astro
 ts={'artifact':'repository-tsconfig.json','bytes':109,'sha256':'b5b0a5b04a14cddd7713c5e1c82e86c79c17c2f86b170e26e9b170b3d5e01cd9','git':'8bf91d3bb997dfb0ea4a592b849545656f0fcebe'};raw=(d/ts['artifact']).read_bytes();assert len(raw)==ts['bytes']and SHA(raw)==ts['sha256']and hashlib.sha1(b'blob '+str(len(raw)).encode()+b'\0'+raw).hexdigest()==ts['git']
 configs={'package.json':(7616,'56bd2f405852be8fe78c2ac737a28f050e1378657e1f8c36e52320877854dadb'),'tsconfigs/base.json':(1618,'ebf359cd308507804b7bcf1cdd79a80928a12cbb3b1830f6f87eab16f7b88b8c'),'tsconfigs/strict.json':(260,'897756360c33c8dcdeae3b2741316e5eefe24e883f5988656bdef3089dc388d1')};receipts={}
 with tarfile.open(tar,'r:gz')as archive:
  for name,(n,h)in configs.items():
   member='package/'+name;names=[x for x in archive.getmembers()if x.name==member];assert len(names)==1 and names[0].isfile();body=archive.extractfile(names[0]).read();artifact='astro-'+name.replace('/','-');actual=(d/artifact).read_bytes();assert actual==body and len(actual)==n and SHA(actual)==h
   receipts[name]={'artifact':artifact,'tarMember':member,'bytes':n,'sha256':h}
 assert read(d/'config-receipt.json')=={'repository':ts,'astro':receipts}and m['configReceipts']==receipts
 assert m['version']=='0.25.12'and m['packageIntegrity']=='sha512-uqZMTLr/zR/ed4jIGnwSLkaHmPjOjJvnm6TVVitAa08SLS9Z0VM8wIRx7gWbJB5/J54YuIMInDquWyYvQLZkgw=='and m['binarySHA256']=='bab29b2ca7a9e89b67cf720b77b2d743f9f31f5cf0d5bd74ee8c8de30ced7014' and m['sourceSHA256']=='8ed8bcdfef1560d728edad04b6252a37f9f0e89aa048c6f2a3a95d83fbeeda23'
 direct=read(d/'direct-locator.stdout');assert direct==proof['exactUnminifiedLocator']and direct['sha256']==m['sourceSHA256']and (direct['rig'],direct['ray'],direct['camera'],direct['returnForm'])==('rig','ray','camera','direct')and direct['hitLoc']['text']=='rig.firstHit(ray)'and direct['view']['loc']['text']=='draw()'and not (d/'direct-locator.stderr').read_bytes()
 modes={'explicit-empty':(18103,'aa7c5f776929461f12dd9d517d367f403cfea0cdae591f9f6ceac070f67558af',['--tsconfig-raw={}'],'exactMinifiedLocator','locatorNegativeCases'),'repository-configured':(18113,'cb2723a2a06dc91c15c915b09507e9f65cff1311aac584c9ba9430c6cda6097d',[],'exactConfiguredLocator','configuredLocatorNegativeCases')}
 assert set(m['emissions'])==set(modes)and m['minifiedSHA256']==modes['explicit-empty'][1]and m['configuredSHA256']==modes['repository-configured'][1];oldDirect=None
 for mode,(n,h,flags,locatorKey,negativeKey)in modes.items():
  artifact=mode+'.js';body=(d/artifact).read_bytes();assert len(body)==n and SHA(body)==h
  expected={'mode':mode,'arguments':['src/lib/equipment/10-02/passive-client.mjs','--minify','--format=esm',*flags],'returnCode':0,'artifact':artifact,'bytes':n,'sha256':h,'expected':{'bytes':n,'sha256':h}}
  assert read(d/(mode+'.emission.json'))==m['emissions'][mode]==expected and (d/(mode+'.esbuild.stderr')).is_file()and (d/(mode+'.esbuild.stdout')).is_file()
  loc=read(d/(mode+'.locator.stdout'));assert loc==proof[locatorKey]and loc['sha256']==h and (loc['rig'],loc['ray'],loc['camera'],loc['rayCtor'],loc['returnForm'])==('R','t','V','M.Raycaster','returned-two-operand-sequence')and not (d/(mode+'.locator.stderr')).read_bytes()
  a,b=loc['raySetLoc'],loc['hitLoc'];assert a['line']==b['line']and a['column']<b['column']and b['text']=='R.firstHit(t)'and a['text'].startswith('t.setFromCamera(')and a['text'].endswith(',V)');line=body.decode().splitlines()[a['line']];assert line[a['column']:a['column']+len(a['text'])]==a['text']and line[b['column']:b['column']+len(b['text'])]==b['text']
  setcall,hit=a['text'],b['text'];pattern='return '+setcall+','+hit;src=body.decode();assert src.count(pattern)==1
  bad={'wrong-return-order':'return '+hit+','+setcall,'extra-firstHit':'return '+setcall+','+hit+','+hit,'extra-intervening-call':'return '+setcall+',Number(0),'+hit,'nested-sequence':'return '+setcall+',(0,'+hit+')','wrong-source-receiver':'return '+setcall+',otherRig.firstHit(t)','wrong-camera':'return '+setcall[:-2]+'otherCamera),'+hit,'wrong-ray':'return '+setcall+',R.firstHit(otherRay)','wrong-setFromCamera-receiver':'return otherRay'+setcall[1:]+','+hit,'duplicate-setFromCamera':'return '+setcall+','+setcall+','+hit}
  neg=proof[negativeKey];assert len(neg)==10 and [x['case']for x in neg]==[*bad,'direct-intervening-call']
  for row,(name,replacement)in zip(neg,bad.items()):assert set(row)=={'case','sha256','error'}and row['sha256']==SHA(src.replace(pattern,replacement).encode())and row['error'].startswith('Error:')
  assert neg[-1]=={'case':'direct-intervening-call','sha256':'a46d9d983dc30e553175433a139afb3c490b8f29496a3c52812de681b157da58','error':'Direct return must immediately follow exact setFromCamera statement'}
 return True
def assert_neutral(a):
 d=a['dom'];assert d['authority']==d['graphics']==d['motion']=='false'and d['phase']=='unknown'and d['profile']is None and not d['dialog']and d['chartChildren']==0 and not d['samples']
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
TEXT_RULES={'.html':('text/html; charset=utf-8',('document',)),'.js':('text/javascript; charset=utf-8',('script',)),'.mjs':('text/javascript; charset=utf-8',('script',)),'.css':('text/css; charset=utf-8',('stylesheet',)),'.json':('application/json; charset=utf-8',('fetch','xhr')),'.md':('text/markdown; charset=utf-8',('fetch','xhr')),'.webmanifest':('application/manifest+json; charset=utf-8',('manifest',))}
BINARY_RULES={'.glb.gz':('application/gzip',('fetch','xhr')),'.glb':('model/gltf-binary',('fetch',)),'.webp':('image/webp',('image',)),'.png':('image/png',('image',)),'.jpg':('image/jpeg',('image',)),'.jpeg':('image/jpeg',('image',)),'.svg':('image/svg+xml',('image',)),'.ico':('image/x-icon',('image','other')),'.otf':('font/otf',('font',)),'.ttf':('font/ttf',('font',)),'.woff':('font/woff',('font',)),'.woff2':('font/woff2',('font',)),'.wasm':('application/wasm',('fetch','xhr')),'.pdf':('application/pdf',('fetch','xhr'))}
def route_type(url,utf8):
 path=urllib.parse.unquote(urllib.parse.urlparse(url).path);lower=path.lower();suffix=pathlib.Path(lower).suffix
 if lower.endswith('/'):suffix='.html'
 if suffix in TEXT_RULES:
  mime,types=TEXT_RULES[suffix];assert utf8 and utf8['contentType']==mime
  return (mime,('fetch',))if path==SOLVER else(mime,types)
 if path==MODEL:assert utf8 is None;return 'model/gltf-binary',('fetch',)
 assert utf8 is None
 for ending,rule in BINARY_RULES.items():
  if lower.endswith(ending):return rule
 raise AssertionError(('unregistered exact response route',path))
def normalized(v):return {k.lower():str(x)for k,x in v.items()}
def typed_values(req,res,mime,size,blob=False):
 assert all(k not in req for k in NO_REQUEST) and all(k not in res for k in ('content-encoding','content-range','location'))and res.get('content-type','').lower()==mime.lower()
 if blob:assert res.get('content-length') in (None,str(size))
 else:assert res.get('content-length')==str(size) and res.get('cache-control','').strip().lower()=='no-store'
 return {'mime':res['content-type'].lower(),'length':res.get('content-length'),'encoding':res.get('content-encoding'),'range':res.get('content-range'),'location':res.get('location'),'cacheControl':res.get('cache-control'),'conditional':{k:req.get(k)for k in NO_REQUEST}}
def headers(req,res,blob_type=None):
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
  path=x['path'];size,digest,mime=FAVICONS[path];assert x['status']==200 and x['method']=='GET'and x['complete']is True and x['error']is None and x['bodyBytes']==size and x['bodySHA256']==digest and x['startedAt']<=x['finishedAt'];typed=typed_values(x['requestHeaders'],x['responseHeaders'],mime,size);witnesses.append(key(path,x['requestHeaders'],typed,size,digest))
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
   if isModule:assert start['type']=='Script'and len(p)==1 and not d and item['kind']=='solver-module'and c['sha256']==SOLVER_SHA and c['bytes']==5133 and c['revokedAt']>=c['at'];moduleURLs.add(url);module_count+=1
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
  expectedCopies=(1+len(moduleURLs))if binding['url'].endswith(ROUTE)else 0
  assert collections.Counter(creat[u]['sha256']for u in imageURLs)==collections.Counter({k:expectedCopies for k in SOURCE_IMAGES if expectedCopies})
  assert z['downloadNetwork']==[{'url':d['url'],'nativeIDs':[x['native']['id']for x in z['native']if x['creation']['url']==d['url']],'kind':next((x['kind']for x in z['native']if x['creation']['url']==d['url']),'download-object-only-no-network-claim')}for d in z['downloads']]
 assert docset==set(bindings) and ids=={(pid,row['id'])for pid,rows in nativeAll.items()for row in rows.values()if row['start']['request']['url'].startswith('blob:')} and pwids=={i for i,r in requests.items()if r['url'].startswith('blob:')}
 return module_count
MODEL_REQ=('host','user-agent','accept','referer','origin','sec-fetch-site','sec-fetch-mode','sec-fetch-dest','accept-language','cache-control','pragma')
def model_server_proof(b,case,receipts,nativeAll,R,S,bindings):
 rows=read(b/'native-model-server.json');state=read(b/'native-model-server-terminal.json');assert state['case']==case and state['caseVerified']is True and state['redFinal']is False and state['active']==0 and state['count']==len(rows)and state['distBytes']==644092 and state['distSHA256']==MODEL_SHA and state['distUnchanged']is True and state['distError']is None
 assert [x['ordinal']for x in rows]==list(range(1,len(rows)+1))
 def original_phase(r):
  assert r['phase']in ['original','poison'];epoch=0 if r['phase']=='original'else 1;sha=MODEL_SHA if epoch==0 else POISON_SHA
  assert r['epoch']==epoch and r['accepted']is True and r['refusal']is None and r['error']is None and r['complete']is True and r['method']=='GET'and r['path']==MODEL and r['status']==200 and r['bodyBytes']==644092 and r['bodySHA256']==sha and r['distSHA256']==MODEL_SHA and all(type(r[k])in [int,float]and math.isfinite(r[k])and r[k]>=0 for k in ['startedAt','finishedAt'])and r['startedAt']<=r['finishedAt']
  typed=typed_values(r['requestHeaders'],r['responseHeaders'],'model/gltf-binary',644092);return typed
 types=[original_phase(r)for r in rows];groups=read(b/'groups.json');g=[x for x in groups if x['group']=='standard-http-'+MODEL];assert len(g)==1 and g[0]['modelReceipt']==rows[0]and rows[0]['phase']=='original'and g[0]['typed']==types[0]and g[0]['sha256']==rows[0]['bodySHA256']==MODEL_SHA and g[0]['bytes']==644092
 def key(phase,h,typed,sha):return (phase,tuple((k,h.get(k))for k in MODEL_REQ),tuple((k,json.dumps(v,sort_keys=True))for k,v in sorted(typed.items())),sha)
 actual={};pwm={};pwdocs={};docids=collections.defaultdict(set)
 for z in receipts:
  dc=(z['page'],z['document'])
  for x in z['matched']:
   if x['path']!=MODEL:continue
   n=x['native'];nid=(z['page'],n['id']);assert n==nativeAll[z['page']][n['id']] and n['document']==z['document'];phase='original'if z['valid']else'poison';sha=MODEL_SHA if z['valid']else POISON_SHA;assert x['bytes']==644092 and x['sha256']==sha and x['extra']['hasExtraInfo']is True and len(x['extra']['request'])==1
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
  assert len(rows)==5 and [r['phase']for r in rows]==['original']*3+['poison']*2 and state['phase']=='retired'and state['epoch']==2 and state['reservedPoison']==2 and state['complete']is True and len(state['transitions'])==2
  arm,end=state['transitions'];assert (arm['kind'],arm['from'],arm['to'],arm['epoch'],end['kind'],end['from'],end['to'],end['epoch'])==('arm','original','poison',1,'disarm','poison','retired',2)and arm['active']==end['active']==0 and arm['originalOrdinals']==[1,2,3]and end['poisonOrdinals']==[4,5]
  assert set(docids)=={('page-1',1),('page-2',1)}and all(len(v)==2 for v in docids.values())
  flush=read(b/'native-only-flush.json')
  for trans,page,valid in [(arm,'page-1',True),(end,'page-2',False)]:
   p=trans['proof'];assert p['page']==page and p['document']==1 and p['closed']is True and p['allPriorClosed']is True and p['closedAt']<=trans['at'] and p['transport']==transport('original'if valid else None)
   f=[x for x in flush if (x['page'],x['document'],x['phase'])==(page,1,'final')];assert len(f)==1 and f[0]['group']==p['finalGroup']and not f[0]['final']['snapshot']['pending']and not f[0]['final']['snapshot']['failed']and not f[0]['final']['snapshot']['faviconPending']and f[0]['final']['documentBinding']==bindings[(page,1)]
   r=[z for z in receipts if (z['page'],z['document'],z['held'],z['valid'])==(page,1,False,valid)];assert len(r)==1 and r[0]['label']==p['namedReceipt']and r[0]['completedAt']<=p['closedAt']and p['modelNativeIDs']==[x['native']['id']for x in r[0]['matched']if x['path']==MODEL]and set(p['modelNativeIDs'])==docids[(page,1)]
  assert max(max(r['finishedAt']for r in rows[:3]),arm['proof']['closedAt'])<=arm['at']<=nav['page-2'][0]['at']<=min(r['startedAt']for r in rows[3:]) and max(max(r['finishedAt']for r in rows[3:]),end['proof']['closedAt'])<=end['at']
  poison_exact((b/'native-bodies'/str(MODEL_SHA+'.bin')).read_bytes(),(b/'native-bodies'/str(POISON_SHA+'.bin')).read_bytes())
 else:
  assert state['phase']=='original'and state['epoch']==0 and state['reservedPoison']==0 and state['complete']is False and not state['transitions']and all(r['phase']=='original'for r in rows)
 return len(rows)
def poison_exact(actual,poison):
 assert len(actual)==len(poison)==644092 and SHA(actual)==MODEL_SHA and actual[-1]==1 and poison==actual[:-1]+bytes([actual[-1]^1])and SHA(poison)==POISON_SHA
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
   elif path==MODEL:assert y['bodyBytes']==y['distBytes']==644092 and y['distSHA256']==MODEL_SHA and y['bodySHA256']==(POISON_SHA if poison else MODEL_SHA)and y['sameDist']is(not poison)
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
  n=2 if z['denied']else 6;assert len(z['matched'])==len(z['playwright'])==n;dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs)
  named=[x for x in req if (x['page'],x['document'])==dc and x['url'].endswith(tuple(SOURCES))];assert len(named)==n and len({x['request']['id']for x in z['playwright']})==n and {x['request']['id']for x in z['playwright']}=={x['id']for x in named}
  for x in z['playwright']:
   i=x['request']['id'];assert x['request']==R[i]and x['response']==S[i]and x['response']['nativeFinished']==F[i]
  base=next(x['url'][:-len(ROUTE)]for x in req if (x['page'],x['document'])==dc and x['url'].endswith(ROUTE)and x['type']=='document');cd=nativeAll[z['page']];current=[x for x in cd.values()if x['document']==z['document']]
  main=[x for x in current if x['start']['request']['url']==base+ROUTE and x['start']['type']=='Document'];sourceNamed=[x for x in current if x['start']['request']['url']in {base+p for p in SOURCES}];assert len(main)==1 and len(sourceNamed)==n and main[0]['start']['loaderId']==z['loaderId']and main[0]['start']['frameId']==z['frameId']
  assert z['binding']==bindings[dc] and z['loaderId']==bindings[dc]['loaderId']and z['frameId']==bindings[dc]['frameId'] and z['mainReceipt']==mainReceipts[dc]and z['mainReceipt']['completedAt']<=z['completedAt'];observer=z['observerSnapshot'];sourceRows=observer['sources']+observer['legacyFetches'];assert len(sourceRows)==n and collections.Counter((x['path'],x['kind'])for x in observer['legacyFetches'])==collections.Counter([(MODEL,'legacy-Request-object'),(MANIFEST,'legacy-direct-string')]) and all(x['inputKind']==('Request' if x['path']==MODEL else 'string')and (x['path']!=MANIFEST or x['argsLength']==0)for x in observer['legacyFetches']) and {x['path']for x in observer['sources']}==(set()if z['denied']else set(SOURCES))and [x['source']for x in z['matched']]==sourceRows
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
  for m in modules:assert m['origin'].startswith('http://127.0.0.1:')and m['sha256']==SOLVER_SHA and m['bytes']==5133 and m['revokedAt']>=m['at'] and len([v for v in z['requests']if v['kind']=='solver-module'and v['creation']==m])==1
  for x in z['requests']:
   i=x['request']['id'];assert i not in ids and i in R and x['request']==R[i]and x['response']==S[i]and x['creation']==creat[x['request']['url']];ids.add(i);c=x['creation'];assert c['sha256']==S[i]['bodySHA256']and c['bytes']==S[i]['bodyBytes']
   assert (x['kind']=='solver-module')==(x['request']['type']=='script')and (c['type']=='text/javascript')==(x['kind']=='solver-module');headers(R[i],S[i],c['type'])
  for x in z['downloads']:
   assert x in downloads and x['url']in creat;c=creat[x['url']];assert c['sha256']==x['sha256']and c['bytes']==x['bytes']and c['revokedAt']is not None;f=b/x['file'];assert SHA(f.read_bytes())==x['sha256']and f.stat().st_size==x['bytes']
 assert ids=={x['id']for x in req if x['url'].startswith('blob:')}
 native_blob_proof(b,blob,R,S,nativeAll,bindings,downloads)
 # Independent raw donor GLB chunk extraction, not just matching named hashes.
 original=(b/'native-bodies'/str(MODEL_SHA+'.bin')).read_bytes();assert len(original)==644092 and SHA(original)==MODEL_SHA;magic,version,total,n,jtype=struct.unpack_from('<IIIII',original)
 assert magic==0x46546c67 and version==2 and total==len(original)and jtype==0x4e4f534a;glb=json.loads(original[20:20+n]);blen,btype=struct.unpack_from('<II',original,20+n);assert btype==0x004e4942 and 28+n+blen==len(original)
 images={}
 for img in glb['images']:
  assert img['mimeType']=='image/png';v=glb['bufferViews'][img['bufferView']];assert v['buffer']==0;start=28+n+v.get('byteOffset',0);raw=original[start:start+v['byteLength']];images[SHA(raw)]=len(raw);assert (b/'native-bodies'/str(SHA(raw)+'.bin')).read_bytes()==raw
 assert images==SOURCE_IMAGES
 pre=read(b/'native-pre-action-blobs.json');expected={(z['page'],z['document'])for z in read(b/'native-provenance.json')if z['valid']};assert {(z['page'],z['document'])for z in pre}==expected and len(pre)==len(expected)
 for z in pre:
  f=next(x for x in blob if (x['page'],x['document'])==(z['page'],z['document']));old=z['blob'];assert old['binding']==f['binding'] and all(x in f['native']for x in old['native'])and all(x in f['requests']for x in old['requests'])and all(x in f['created']for x in old['created'])
  assert len(old['native'])==len(old['created'])==len(old['requests'])==5 and not old['downloads']and not z['audit']['writes']and all(max(e['at']for e in x['native']['events'])<=z['completedAt']for x in old['native'])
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
  dc=(z['page'],z['document']);assert z['valid']is(dc not in poisonDocs) and {x['path']for x in z['sources']}==set(SOURCES)and len(z['sources'])==4
  for a in z['sources']:
   assert a['sameOriginalResponse']and a['sameNativeBuffer']and a['nativeResolved']and a['delivered']and a['bodyCalls']==1 and a['bodyArgs']==0 and a['responseAt']<=a['bodyCalledAt']<=a['nativeResolvedAt']<=a['nativeHashAt']<=a['deliveredAt'] and a['appDigestHex']==a['nativeSHA256']and len(a['appDigestCalls'])==1 and a['appDigestCalls'][0]['sameBuffer']and a['appDigestCalls'][0]['algorithm']=='SHA-256'and a['appDigestCalls'][0]['delivered']and a['appDigestCalls'][0]['at']>=a['deliveredAt']
   size,want,mime=spec(a['path'],z['valid']);assert a['nativeSHA256']==want and a['nativeBytes']==size and any((r['page'],r['document'])==dc and any(x['kind']=='direct-string-candidate'and x['path']==a['path']and x['sha256']==want and x['typed']==typed_values({},a['responseHeaders'],mime,size)for x in r['matched'])for r in receipts)
  good=z['valid']
  modules=[m for m in z['blobs']if m['type']=='text/javascript'];assert len(modules)==(1 if good else 0)
  if good:
   m=modules[0];assert m['sha256']==SOLVER_SHA and m['bytes']==5133 and m['revokedAt']is not None and any((r['page'],r['document'])==dc and any(x['kind']=='solver-module'and x['creation']['url']==m['url']for x in r['requests'])for r in blob)
 assert sorted(x['file']for z in blob for x in z['downloads'])==sorted(x['file']for x in downloads)
 flush_roster(req,read(b/'native-only-flush.json'),read(b/'groups.json'),case,receipts,blob,nativeAll,reads,ordinaryNative)
 return len(R),len(receipts),len(ids)
def expected_documents(case):
 roster={'normal':(2,),'early':(1,1,1,1,1,1),'authority':(1,1,1),'shared':(1,),'consent':(1,1,1,1,1,1),'gl':(1,1),'visual':(1,),'pointer':(1,1),'narrow':(1,1,1),'integrity':(1,1),'lifecycle':(3,2)}[case]
 return {(f'page-{i}',j)for i,n in enumerate(roster,1)for j in range(1,n+1)}
def flush_roster(req,receipts,groups,case,sources,blobs,native,reads,ordinaryNative):
 docs={(x['page'],x['document'])for x in req};assert docs==expected_documents(case)
 final=[(x['page'],x['document'])for x in receipts if x['phase']=='final'];assert len(final)==len(set(final))and set(final)==docs
 preliminary=[(x['page'],x['document'],x['reason'])for x in receipts if x['phase']=='preliminary'];assert preliminary=={'visual':[('page-1',1,'pre-geometry')],'pointer':[('page-1',1,'pre-pointer-geometry'),('page-2',1,'pre-touch-geometry')],'lifecycle':[('page-2',2,'pending-home-before-successor')]}.get(case,[])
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
 standards=[ROUTE,*SOURCES,'/scripts/viewer-theme.js',locator,'/technical-publication.json',TECH_PATH,'/viewer-theme-coverage.json','/equipment/10-02/passive-session.mjs','/equipment/10-02/example-output.json','/simulations/crystal-palace/working-models/10-02.glb.gz'];assert {n for n in names if n.startswith('standard-http-')}=={'standard-http-'+p for p in standards}
 dynamic=[(i,n)for i,n in enumerate(names)if n.startswith('healthy-original-shared-')];assert len(dynamic)=={'shared':1,'gl':2}.get(case,0)and all(n=='healthy-original-shared-'+str(i)for i,n in dynamic)
 rays=[n for n in names if n.startswith('actual-source-ray-')];expectedRays=['STATIC-0','signal_patch-0',*[f'AI{i}-{i+1}'for i in range(8)],'USB_B-9','power_switch-10','AI0-11','signal_patch-12'];assert rays==(['actual-source-ray-'+x for x in expectedRays]if case=='visual'else [])
 allowed=set(REQUIRED[case])|{'actual-native-requestfinished-and-body-outside-handler'}|{'standard-http-'+p for p in standards}|{n for _,n in dynamic}|set(rays)|{n for n in names if n.startswith('actual-native-only-flush-')};assert set(names)==allowed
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
 comparator={'front.webp':(19450,'0991a9c8d6b6326d04635a0108a0bb1ce329a23ae05919bc7989deb88c3507f3'),'rear.webp':(12788,'428474ce14ef96ac86a1432a823db7567bc67158aa20c94755657b5cf83b239d'),'oblique.webp':(26658,'fcfe0f4a32c092d5c94b33e1cd6ed5576d6468e1ad2521157986aef1a3a4a3d1'),'installed-historical.glb.gz':(212806,'d506e2f9105ca7c68a196e032ecd8a9715793051e87ccb156ddf5a416226bc19')}
 for f,(n,h) in comparator.items():
  raw=(root/'original-model-comparator'/f).read_bytes();assert len(raw)==n and SHA(raw)==h
  if f.endswith('.webp'):assert Image.open(io.BytesIO(raw)).format=='WEBP'
  else:
   import gzip
   glb=gzip.decompress(raw);assert glb[:4]==b'glTF'and SHA(glb)!=MODEL_SHA
 sourcePins={TECH_PATH:(7033,TECH_SHA),**{p:(v[0],v[1])for p,v in SOURCES.items()},'/scripts/viewer-theme.js':(4093,'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'),'/equipment/10-02/passive-session.mjs':(11658,'df30c9ef0111cbd3ecf9f7ac2410788ca45fe6be4de940b3c65caab94ffb69a9'),'/equipment/10-02/example-output.json':(7719,'42e653db1d546329d117d4a463d5cb5b8e480062f627bbae559413d6bf40d403'),'/simulations/crystal-palace/working-models/10-02.glb.gz':(212806,'d506e2f9105ca7c68a196e032ecd8a9715793051e87ccb156ddf5a416226bc19')}

 locator=read(root/'actual-compiled-locator.json');sourceDigests={p:h for h,p in (x.split(maxsplit=1)for x in (root/'standard-digests.txt').read_text().splitlines())};manifest=read(b/'exact-utf8-mime-manifest.json')
 for g in G.values():
  if not g['group'].startswith('standard-http-'):continue
  path=g['path'];url=g['url'];assert g['group']=='standard-http-'+path and url==g['requestedURL']and url.startswith('http://127.0.0.1:')and urllib.parse.urlparse(url).path==path and g['method']=='GET'and g['status']==200 and g['requestHeaders'].get('accept-encoding')=='identity';file=path.lstrip('/')+('index.html'if path.endswith('/')else'');assert g['utf8']==manifest.get(file);mime,_=route_type(url,g['utf8']);assert g['typed']==typed_values(g['requestHeaders'],g['headers'],mime,g['bytes'])
  if path in sourcePins:assert (g['bytes'],g['sha256'])==sourcePins[path]
  if path in ['/technical-publication.json','/viewer-theme-coverage.json']:raw=(root/path[1:]).read_bytes();assert len(raw)==g['bytes']and SHA(raw)==g['sha256']
  if path==locator['path']:assert g['sha256']==locator['sha256']
  if 'dist/'+file in sourceDigests:assert g['sha256']==sourceDigests['dist/'+file]
 return True
def raw_proof(p,b):
 raw=read(b/'raws.json');a=p/'actual-node22.json';z=p/'actual-node24.json';assert a.read_bytes()==z.read_bytes();v=read(a);assert len(v)==len(raw)>0
 for x,y in zip(raw,v):
  assert x['name']==y['name']and x['kind']==y['kind']
  if x['kind']=='corrupt':assert x['raw']is None and x['rawMalformed']==MARKER and y['marker']==MARKER and y['utf16SHA256']==SHA(b''.join(k.to_bytes(2,'little')for k in UNITS))
  else:
   assert x['raw']==y['raw']
   if y['raw']is not None:assert SHA(y['raw'].encode())==y['sha256']and base64.b64decode(y['utf16LE'])==y['raw'].encode('utf-16-le')and json.loads(y['raw'])['checkpoint']==y['state']
 seed=p/'node22-seeds.json';assert seed.read_bytes()==(p/'node24-seeds.json').read_bytes() and SHA(seed.read_bytes())=='64cab9894fe063f9518fd89b66fc8f9d2a027c159fcf000c31c6062df4548e59'
 for n in ['node22-tests.log','node24-tests.log']:
  t=(p/n).read_text();assert '\n# tests 48\n' in t and '\n# pass 48\n'in t and '\n# fail 0\n'in t
 for k in ['node22-nominal-runtime.json','node24-nominal-runtime.json']:assert set(read(p/k)['reports'])=={'ramp','dual','archive'}
 return len(raw),read(seed)
def rgb_css(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*[.\d]+)?\)',s);assert m;return tuple(map(int,m.groups()))
def chart(p,receipt):
 before=receipt['before'];assert before==receipt['after']and before['dpr']==1 and before['labels'];im=Image.open(digest_file(p,receipt['image'])).convert('RGB');w,h=im.size;assert list(im.size)==receipt['image']['size'];b=before['rect'];bg=rgb_css(before['background']);assert len(receipt['glyphs'])==len(before['labels'])
 for v,y in zip(before['labels'],receipt['glyphs']):
  assert y['label']==v and (v['font']==('12px'if v['cls']=='pc-tick'else'13px') and v['weight']=='700');z=v['rect'];coords=[math.floor((z['x']-b['x'])*w/b['w']),math.floor((z['y']-b['y'])*h/b['h']),math.ceil((z['x']+z['w']-b['x'])*w/b['w']),math.ceil((z['y']+z['h']-b['y'])*h/b['h'])];assert coords==y['cropRect']and 0<=coords[0]<coords[2]<=w and 0<=coords[1]<coords[3]<=h and y['inside']and z['h']>=8
  colors=list(im.crop(tuple(coords)).getdata());ink=rgb_css(v['fill']);n=sum(max(abs(k-l)for k,l in zip(c,ink))<=30 and max(abs(k-l)for k,l in zip(c,bg))>=24 for c in colors);assert n==y['exactInkPixels']and n>=2 and len(set(colors))==y['distinctColors']and y['distinctColors']>2
 for i,x in enumerate(before['labels']):
  for y in before['labels'][i+1:]:
   a,c=x['rect'],y['rect'];assert max(0,min(a['x']+a['w'],c['x']+c['w'])-max(a['x'],c['x']))*max(0,min(a['y']+a['h'],c['y']+c['h'])-max(a['y'],c['y']))==0
 return len(before['labels'])
def exact_trace_points(d,n):
 points=re.findall(r'([ML])([-+.0-9eE]+) ([-+.0-9eE]+)',d);assert len(points)==n and ' '.join(a+x+' '+y for a,x,y in points)==d
 return points
def replay_normal(p,b,G,seed):
 nominal=read(p/'node22-nominal-runtime.json')['reports'];assert read(p/'node24-nominal-runtime.json')['reports']==nominal;q=0
 for profile in ['ramp','dual','archive']:
  g=G['actual-original-ideal-'+profile];a=read(b/g['report']['file']);assert a==g['actual']==g['originalNominal']==nominal[profile] and a['provenance']['source']=='10-02'and a['provenance']['type']=='simulated';cs=a['channels'];n=len(cs[0]['codes']);lsb=a['provenance']['lsbV'];assert lsb==20/65536
  for c in cs:assert len(c['codes'])==len(c['samples'])==len(c['overload'])==n and all(type(k)is int and -32768<=k<=32767 and v==k*lsb and o in [-1,0,1]for k,v,o in zip(c['codes'],c['samples'],c['overload']))
  if profile=='ramp':assert n==13 and cs[0]['codes'][0]==-32768 and cs[0]['codes'][-1]==32767 and cs[0]['overload'][0]==-1 and cs[0]['overload'][-1]==1
  if profile=='dual':assert n==9 and [c['terminal']for c in cs]==['AI6','AI7']and a['dtS']==.0005 and a['t0S']==2
  if profile=='archive':assert n==131 and a['sampleId']=='PATCH1U-CH1'and a['parentRevision']==1
  rows=list(csv.DictReader(io.StringIO((b/g['csv']['file']).read_text())));assert len(rows)==n
  for i,row in enumerate(rows):
   assert list(row)==['time_s']+[c['terminal']+suffix for c in cs for suffix in ['_V','_signed_code','_overload']]and float(row['time_s'])==a['t0S']+i*a['dtS']
   for c in cs:k=c['terminal'];assert (float(row[k+'_V']),int(row[k+'_signed_code']),int(row[k+'_overload']))==(c['samples'][i],c['codes'][i],c['overload'][i])
  assert len(g['replays'])==len(cs)
  for x,c in zip(g['replays'],cs):
   lines=(b/x['file']).read_text().splitlines();assert lines[:6]==['# sampleId: '+a['sampleId'],'# contactId: '+c['id'],'# revision: '+str(a['revision']),'# source: 10-02 Digidata '+c['terminal'],'# kind: simulated ADC trace replay','time_s,'+c['terminal']+'_V'];assert len(lines)==6+n
   for i,row in enumerate(lines[6:]):t,v=map(float,row.split(','));assert (t,v)==(a['t0S']+i*a['dtS'],c['samples'][i])
  cchart=g['chart']['before'];assert len(cchart['overloads'])==sum(o!=0 for c in cs for o in c['overload'])
  assert cchart['title']=='Ideal ADC input-referred voltage against elapsed milliseconds'
  w=max(220,min(700,math.floor(cchart['rect']['w'])));h=270 if w<420 else 300;left,right,bottom,top=74,w-28,205 if w<420 else 235,39;assert cchart['viewBox']==f'0 0 {w} {h}'
  vals=[v for c in cs for v in c['samples']];lo,hi=min(0,min(vals)),max(0,max(vals));lo,hi=(-1,1)if lo==hi else(lo,hi)
  xy=lambda i,v:(left+(0 if n==1 else i/(n-1))*(right-left),bottom-(v-lo)/(hi-lo)*(bottom-top))
  traces=[p for p in cchart['paths']if p['cls'].startswith('pc-trace ')];assert len(traces)==len(cs)
  overloads=[];k=0
  for j,(tr,c) in enumerate(zip(traces,cs)):
   assert tr['cls']==f'pc-trace pc-trace-{j}';points=exact_trace_points(tr['d'],n)
   for i,(op,x,y) in enumerate(points):
    assert op==('M'if i==0 else'L')and (float(x),float(y))==xy(i,c['samples'][i])
    if c['overload'][i]:overloads.append({'x':float(x)-2,'y':float(y)-2,'width':4,'height':4})
   for i in sorted({0,(n-1)//2,n-1}):
    text=g['samples'][k];k+=1;assert text.startswith(c['terminal']+' n='+str(i)+': ')and ('signed code '+str(c['codes'][i])+',')in text and text.endswith('in range'if c['overload'][i]==0 else' high overload'if c['overload'][i]>0 else' low overload')
  assert overloads==cchart['overloads'] and len(g['samples'])==k
  q+=chart(b,g['chart'])
 for k,last in [('power','blocked-power'),('usb','blocked-usb'),('connected','blocked-source'),('dual-at-AI7','blocked-map')]:
  z=G['blocked-'+k]['audit'];state=json.loads(z['raw'])['checkpoint'];assert state['last']==last and state['capture']is None and z['dom']['phase']=='blocked'and z['dom']['chart']['hidden']
 r=G['same-journal-reload-and-nominal-withholding'];assert r['before']['raw']==r['after']['raw'] and not r['after']['writes']and (b/r['export']['file']).read_bytes()==r['before']['raw'].encode('utf-16-le');return q
def early(G,seed):
 A=seed['records']['A']['raw'];B=seed['records']['B']['raw']
 for name,expected in [('remove',None),('clear-A',A),('B-A',A)]:
  w=G['early-native-preflight-exact-body-'+name];assert w['native']['mainReceipt']['completedAt']<=w['native']['completedAt']<=w['peerSetupStartedAt']<=w['peerStartedAt']<=w['peerFinishedAt'];a=w['before'];pending=w['pending'];final=w['after'];m=next(x for x in final['sources']if x['path']==MODEL);assert_neutral(pending);assert_neutral(final);assert a['raw']==A and w['peer']['distinct']and w['peer']['rows'][-1]['rawAfter']==expected and w['lease']['distinct']and w['lease']['acquired'] and pending['raw']==final['raw']==expected
  assert pending['reads']==final['reads']==w['inert']['reads']and not pending['writes']and not final['writes']and not final['leases']and final['contexts']==final['draws']==0 and m['sameNativeBuffer']and m['nativeSHA256']==MODEL_SHA and m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']and not m['appDigestCalls']and 'appDigestHex'not in m and not any(x['type']=='text/javascript'for x in final['blobs'])
  assert any(x['isTrusted']and x['area']=='local'and (x['key']==KEY or x['key']is None)for x in pending['storageEvents'])
 for how in ['read','accessor']:
  z=G['initial-exact-'+how+'-denial-before-source'];a=z['audit'];f=z['final'];assert_neutral(a);assert a['raw']==f['raw']==A and not a['sources']and not f['sources']and not a['writes']and not a['leases']and a['contexts']==a['draws']==0 and z['native']['denied']and len(z['native']['matched'])==2 and z['lease']['acquired']
  assert a['reads']==f['reads']==(1 if how=='read'else 0)
 r=G['early-benign-blank-native-peer-readonly'];assert r['native']['mainReceipt']['completedAt']<=r['native']['completedAt']<=r['peerSetupStartedAt']<=r['peerStartedAt']<=r['peerFinishedAt'];assert r['peer']['distinct']and r['peer']['acquired']and r['before']['raw']is None and r['audit']['raw']is None and r['audit']['dom']['authority']=='false'and not r['audit']['writes']
def authority(G,seed):
 A=seed['records']['A']['raw']
 for name in ['B-A','clear-A']:
  g=G['captured-'+name];rows=g['orderedEvent'];pre=rows[0];assert [x['phase']for x in rows]==['capture-before-source','capture-after-source','noncapture-after-theme']
  assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in rows)
  for x in rows[1:]:assert_neutral(x)
  f=g['final'];assert_neutral(f);assert f['raw']==A and f['reads']==pre['reads']and f['draws']==pre['draws']and not f['writes']and g['lease']['distinct']and g['lease']['acquired'] and g['peer']['rows'][-1]['rawAfter']==A
 g=G['retired-native-theme-no-rearm'];assert_neutral(g['before']);assert_neutral(g['after']);assert all(g['before'][k]==g['after'][k]for k in ['reads','draws','writes','raw','timers'])
 g=G['healthy-deferred-theme-native-task'];assert g['before']['raw']==g['after']['raw']and g['after']['dom']['authority']=='true' and any(x['deliveries']==1 and x['after']and x['error']is None for x in g['timers'])
def shared(G,case,seed):
 name='actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write';g=G[name];c=g['callback'];b,a=c['before'],c['after'];assert b['dom']['authority']=='true'and a['dom']['authority']=='false'and a['draws']==b['draws']and a['writes']==b['writes']and a['storageCount']==b['storageCount']and a['raw']==b['raw']and not a['dom']['canvas']['ready']and c['error']is None
 if case=='shared':assert a['reads']>b['reads'] and c['adversary']['peer']['rows'][0]['rawAfter']==seed['records']['B']['raw'];assert_neutral(g['after'])
 else:assert a['reads']==b['reads']and a['nativeLoss']==b['nativeLoss']==0 and c['adversary']['actualLost'] and g['quota']['next']=='QuotaExceededError';assert_neutral(g['audit']);assert_neutral(G['true-native-restored-withdrawn']['audit']);assert not G['true-native-restored-withdrawn']['audit']['dom']['contextLost']
def consent(b,G,seed):
 A,B,C=[seed['records'][k]['raw']for k in ['A','B','C']]
 for name in ['invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale']:
  g=G[name];r=g['file'];data=(b/r['input']).read_bytes();assert len(data)==r['bytes']and SHA(data)==r['sha256']and len(r['native'])==2 and len(r['app'])==1 and [x['type']for x in r['native']]==['input','change']and all(x['trusted']and x['sha256']==r['sha256']and x['bytes']==r['bytes']for x in r['native'])and r['native'][0]['fileIdentity']==r['native'][1]['fileIdentity']==r['app'][0]['fileIdentity'] and len(r['clicks'])==1 and r['clicks'][0]['trusted']
  if name=='actual-trusted-file-affirm':assert g['audit']['raw']==B and len(g['audit']['writes'])==1 and any(x['trusted']and x['id']=='pc-affirm'for x in g['audit']['events'])
  elif 'stale' in name:assert_neutral(g['audit']);assert g['audit']['raw']==C and not g['audit']['writes']
  else:assert g['audit']['raw']==A and not g['audit']['writes']and not g['audit']['dom']['dialog']
 f=read(b/'forensic-pre-repair.json');expected=b''.join(x.to_bytes(2,'little')for x in UNITS);assert (b/f['exactDownload']['file']).read_bytes()==expected
 for x in ['before','afterDownload','preRepair']:assert f[x]['raw']is None and f[x]['rawMalformed']==MARKER and f[x]['units']==UNITS and not f[x]['writes']
 assert G['exact-UTF16-forensic-repair']['audit']['raw']==seed['records']['blank']['raw']and len(G['exact-UTF16-forensic-repair']['audit']['writes'])==1
 z=G['actual-cap127-128-park-reserve']['audit'];assert z['raw']==seed['records']['cap128']['raw']and len(z['writes'])==1 and json.loads(z['raw'])['checkpoint']['last']=='parked'
 z=G['actual-origin-quota-no-commit'];assert z['quota']['next']=='QuotaExceededError'and z['audit']['raw']==A and z['audit']['writes'][-1]['error']=='QuotaExceededError'
def verify_visual_action_completion(r,pauses,resumeLedger):
 h=r['target']
 es=r['events'];assert [x['type']for x in es]==['pointerdown','pointerup']and type(es[0]['pointerId'])is int and es[0]['pointerId']==es[1]['pointerId']and all(x['trusted']and x['primary']and x['button']==0 and x['id']==x['target']=='pc-model'and x['currentWindow']and x['pointerType']=='mouse'and (x['x'],x['y'])==(h['x'],h['y'])for x in es)and [x['buttons']for x in es]==[1,0]and es[0]['at']<=es[1]['at']
 c=r['eventCompletion'];mid=c['mid'];start=len(r['before']['events']);end=len(mid['events']);assert start<end<=len(r['after']['events'])and r['after']['events'][:end]==mid['events']and mid['events'][:start]==r['before']['events']
 assert [e for e in mid['events'][start:]if e['id']=='pc-model'and e['type']in ['pointerdown','pointerup']]==[es[0]] and [e for e in r['after']['events'][end:]if e['id']=='pc-model'and e['type']in ['pointerdown','pointerup']]==[es[1]]
 assert c['downEvent']==es[0]and c['upEvent']==es[1]and c['downHit']==r['actual'][0] and mid['raw']==r['before']['raw']and mid['writes']==r['before']['writes']and mid['dom']['motion']=='false'
 rs=c['resumes'];assert len(rs)==len(r['actual'])and rs[0]==c['downResume']and all(type(x['rowIndex'])is int and 0<=x['rowIndex']<len(pauses)and x==resumeLedger[x['rowIndex']]and y==pauses[x['rowIndex']]and x['name']=='hit'for x,y in zip(rs,r['actual']))
 assert c['downSentAt']<=rs[0]['startedAt']<=rs[0]['completedAt']<=c['downObservedAt']<=c['upSentAt']<=c['upObservedAt']<=c['afterObservedAt']
 if h['action']:assert c['upSentAt']<=rs[1]['startedAt']<=rs[1]['completedAt']<=c['afterObservedAt']and len(r['after']['writes'])==len(r['before']['writes'])+1 and json.loads(r['after']['raw'])['events'][-1]=={'action':h['action'],'value':h['value']}
 else:assert r['after']['raw']==r['before']['raw']and r['after']['writes']==r['before']['writes']and r['after']['dom']['motion']=='false'
 return True
def visual(b,groups,G):
 views={}
 for theme in ['light','dark']:
  for name in ['bench','front','inputs','rear','station']:
   r=G['actual-metric-'+theme+'-'+name]['receipt'];v=r['view'];assert (r['pose'],r['theme'])==(name,theme) and v['camera']['fov']==35 and v['camera']['zoom']==1 and v['body']['scale']==[1,1,1]and v['dpr']==1 and len(v['originalChildren'])==46
   assert v['counts']==({'meshes':21,'triangles':13468}if name=='station'else{'meshes':17,'triangles':13160})
   assert v['membership']=={'fixed':12528,'static':9752,'counts':{**{'AI'+str(i):{'steel':184,'cream':96,'gold':64}for i in range(8)},'USB_B':{'steel':12,'black':12}}}
   assert all(abs((hi-lo)-want)<1e-6 for lo,hi,want in zip(v['fixedBounds']['lo'],v['fixedBounds']['hi'],[.483,.109,.363]))
   if name!='inputs':assert -1<=v['wholeNDC'][0]<=v['wholeNDC'][2]<=1 and -1<=v['wholeNDC'][1]<=v['wholeNDC'][3]<=1
   im=Image.open(digest_file(b,r['viewport'])).convert('RGB');cr=v['rect'];coords=[math.ceil(cr['x']),math.ceil(cr['y']),math.floor(cr['x']+cr['w']),math.floor(cr['y']+cr['h'])];assert coords==r['cropRect'];f=b/r['crop'];assert SHA(f.read_bytes())==r['cropSHA256']and Image.open(f).convert('RGB').tobytes()==im.crop(coords).tobytes()
   if name in ['front','rear']:assert any(x['side']==name and x['qualifies']for x in r['labels'])
   for lab in r['labels']:
    src=v['planes'][lab['side']];assert lab['sourceMesh']==src['mesh']and lab['sourceTexture']==src['textureUUID']and lab['imageSize']==src['imageSize']==([1688,344]if lab['side']=='front'else[1680,336])
    assert len(lab['nativePixels'])==len(src['samples']) and lab['qualifies'] is (len(lab['nativePixels'])>=8 and len({tuple(x['rgb'])for x in lab['nativePixels']})>=3)
    for x,y in zip(lab['nativePixels'],src['samples']):assert x['sample']==y and y['meshUUID']==lab['sourceMesh']['uuid']and y['material']==lab['side']and y['uv'] is not None and x['pixel']==[math.floor(y['x']),math.floor(y['y'])]and tuple(x['rgb'])==im.getpixel(tuple(x['pixel']))
   cim=im.crop(coords);assert r['backdropPixels']==[list(cim.getpixel((int(x*cim.width),int(y*cim.height))))for x in [.03,.97]for y in [.03,.97]];views[(theme,name)]=r
 for name in ['bench','front','inputs','rear','station']:
  a,c=(views[(theme,name)]for theme in ['light','dark']);assert a['cropSHA256']!=c['cropSHA256']and a['panelCSS']!=c['panelCSS']and max(sum(x)-sum(y)for x,y in zip(a['backdropPixels'],c['backdropPixels']))>=60 and all(a['view'][k]==c['view'][k]for k in ['camera','body','parts','wholeNDC'])
 rays=[x['receipt']for x in groups if x['group'].startswith('actual-source-ray-')];assert len(rays)==14
 pauses=read(b/'geometry-pauses.json');resumeLedger=read(b/'geometry-resumes.json');assert [x['rowIndex']for x in resumeLedger]==list(range(len(pauses)))and all(x['name']==y['name']and x['result']=={}and x['startedAt']<=x['completedAt']for x,y in zip(resumeLedger,pauses))
 for r in rays:
  h=r['target'];assert len(r['actual'])==(2 if h['action']else 1)and all(x['bodyUUID']==r['sourceView']['body']['uuid']and (x['hit']['source'],x['hit']['action'],x['hit']['value'])==(h['source'],h['action'],h['value'])for x in r['actual'])
  assert verify_visual_action_completion(r,pauses,resumeLedger)
 z=G['actual-dry-source-motion-restoration'];assert z['initial']['flexExact']and not z['park']['flexExact']and z['restored']['flexExact'] and abs(z['park']['parts']['steel']['position'][2]-z['initial']['parts']['steel']['position'][2]-.018)<1e-12
 assert len(z['maps'])==8 and all(x['parts']['patch']['position']==[(i%4)*.0207,-.027 if i>=4 else 0,0]and x['parts']['steel']['position'][2]==.018 for i,x in enumerate(z['maps']))
 assert not z['hostDisplay']['parts']['usb']['visible']and z['hostDisplay']['parts']['host']['visible']and z['hostDisplay']['counts']=={'meshes':20,'triangles':13268}
 assert all(abs(x-y)<1e-12 for x,y in zip(z['rockerAfter']['parts']['rocker']['quaternion'],[math.sin(-.06),0,0,math.cos(-.06)]))and z['rockerBefore']['parts']['rocker']['position']!=z['rockerAfter']['parts']['rocker']['position']
 return {'metricViews':len(views),'sourceRays':len(rays)}
def pointer_row_semantic(row):
 h=row['hit'];return (h['source'],h['action'],h['value'])if h and h['action']else None
def pointer_plan_receipt(z):
 a0,b0=z['originalBench'],z['other'];a1=z['bench'];s=z['supplement'];assert a0['rect']==b0['rect']==a1['rect']and a0['body']==b0['body']==a1['body']and all(a0[k]==a1[k]for k in ['camera','parts','membership','cross'])
 def rowproof(row,x,y,ndc):
  assert row['ndc']==ndc and len(row['neighbours'])==5 and row['neighbours'][0]==row['hit']
  key=pointer_row_semantic(row);assert row['robust'] is (key is not None and all(v and (v['source'],v['action'],v['value'])==key for v in row['neighbours']))
  for v,(u,w)in zip(row['neighbours'],[(0,0),(-1,0),(1,0),(0,-1),(0,1)]):
   if v is None:continue
   assert (v['x'],v['y'])==(x+u,y+w)and isinstance(v['object'],str)and isinstance(v['meshUUID'],str)and type(v['faceIndex'])is int and v['faceIndex']>=0 and math.isfinite(v['distance'])and v['distance']>=0
   if v['action']=='map':assert type(v['value'])is int and 0<=v['value']<=7 and v['semantic']==v['source']=='AI'+str(v['value'])
 def coarse(old):
  assert old['supplementCenter'] is None and old['supplemental']==[]and len(old['cross'])==171
  b=old['rect']
  for row,ndc in zip(old['cross'],[[-.15+i*.035,-.28+j*.035]for j in range(9)for i in range(19)]):
   x=math.floor(b['x']+(ndc[0]+1)*b['w']/2+.5);y=math.floor(b['y']+(1-ndc[1])*b['h']/2+.5);rowproof(row,x,y,ndc)
 for v in [a0,b0,a1]:coarse(v)
 near=[];strict=[]
 for a,c in zip(a0['cross'],b0['cross']):
  assert a['ndc']==c['ndc']
  if pointer_row_semantic(a)and pointer_row_semantic(c)and pointer_row_semantic(a)!=pointer_row_semantic(c):
   assert (a['hit']['x'],a['hit']['y'])==(c['hit']['x'],c['hit']['y']);near.append([a,c])
   if a['robust']and c['robust']:strict.append([a,c])
 if strict:assert s is None and z['changedTarget']==strict[0]
 else:
  assert near and s and s['anchor']==near[0]and s['radius']==4;cx,cy=s['center'];assert type(cx)is type(cy)is int and [cx,cy]==[near[0][0]['hit']['x'],near[0][0]['hit']['y']]
  va,vb=s['bench'],s['inputs']
  for old,v in [(a0,va),(b0,vb)]:
   assert all(old[k]==v[k]for k in ['camera','rect','body','parts','membership','cross'])and v['supplementCenter']==[cx,cy]and len(v['supplemental'])==81;b=v['rect']
   for row,(x,y)in zip(v['supplemental'],[(cx+i,cy+j)for j in range(-4,5)for i in range(-4,5)]):
    assert (row['x'],row['y'])==(x,y);ndc=[2*(x-b['x'])/b['w']-1,1-2*(y-b['y'])/b['h']];rowproof(row,x,y,ndc)
  candidates=[]
  for a,c in zip(va['supplemental'],vb['supplemental']):
   assert a['ndc']==c['ndc']and (a['x'],a['y'])==(c['x'],c['y'])
   if a['robust']and c['robust']and pointer_row_semantic(a)!=pointer_row_semantic(c):candidates.append([a,c])
  assert candidates and z['changedTarget']==candidates[0]
 a,c=z['changedTarget'];assert a['ndc']==c['ndc']and a['robust']and c['robust']and pointer_row_semantic(a)and pointer_row_semantic(c)and pointer_row_semantic(a)!=pointer_row_semantic(c)
 return a['hit']['x'],a['hit']['y']
def verify_pointer_native_ledger(ledger,detach,evidence,label,expectedRows,expectedViews,preflush,finalBinding,locator):
 page='page-1'if label=='mouse'else'page-2';assert label in ['mouse','touch'];reason='pre-pointer-geometry'if label=='mouse'else'pre-touch-geometry';group='actual-native-only-flush-preliminary-'+reason+'-'+page+'-document-1';expectedEvidence={'ledger':'pointer-geometry-'+label+'.json','detach':'pointer-geometry-'+label+'-detach.json','page':page,'document':1,'preflushGroup':group}
 assert evidence==expectedEvidence and ledger['label']==label and (ledger['page'],ledger['document'],ledger['preflushGroup'])==(page,1,group)
 assert (preflush['page'],preflush['document'],preflush['group'],preflush['reason'],preflush['phase'])==(page,1,group,reason,'preliminary')and ledger['preflushOrdinal']==preflush['ordinal']
 binding=preflush['final']['documentBinding'];assert binding==finalBinding==ledger['binding']and (binding['page'],binding['document'])==(page,1)and binding['url'].endswith(ROUTE)and binding['playwrightNavigation']['parentNull']is True
 # Actual existing current-document native receipt has already passed full
 # HTTP/lifecycle/body verification; bind existing debugger response/rows
 # to its actual retained compiled script path in this page only.
 origin=binding['url'].split('/',3)[0]+'//'+binding['url'].split('/',3)[2];url=origin+locator['path'];ins=ledger['installations'];assert [x['name']for x in ins]==['view','hit']
 for x,requested in zip(ins,[locator['view']['loc'],locator['hitLoc']]):
  assert x['requested']==requested and x['arguments']=={'url':url,'lineNumber':requested['line'],'columnNumber':requested['column']}and len(x['response']['locations'])==1 and x['response']['breakpointId'].endswith(':'+url)
  assert max(binding['playwrightNavigation']['at'],binding['cdpNavigation']['at'])<=x['startedAt']<=x['completedAt']
 assert ins[0]['completedAt']<=ins[1]['startedAt']and ins[0]['response']['breakpointId']!=ins[1]['response']['breakpointId']and ins[0]['response']['locations'][0]['scriptId']==ins[1]['response']['locations'][0]['scriptId']
 rows=ledger['rows'];resumes=ledger['resumes'];views=ledger['viewReceipts'];assert ledger['failure']is None and rows==expectedRows and len(rows)==len(resumes)==len(views)==len(expectedViews)and len(rows)in ([3,5]if label=='mouse'else[1])
 assert [r['name']for r in rows]==['view']*len(rows)and [v['view']for v in views]==expectedViews
 for i,(row,resume,v)in enumerate(zip(rows,resumes,views)):
  assert row['location']==ins[0]['response']['locations'][0]and row['hitBreakpoints']==[ins[0]['response']['breakpointId']]and row['url']in ['',url]and v['rowIndex']==resume['rowIndex']==i and resume['name']=='view'and resume['result']=={}
  assert v['rect']==row['rect']and v['raw']is None and (ins[1]['completedAt']if i==0 else views[i-1]['observedAt'])<=resume['startedAt']<=resume['completedAt']<=v['observedAt']
  assert row['body']['uuid']==rows[0]['body']['uuid']and row['body']['scale']==[1,1,1]and row['membership']['fixed']==12528 and row['membership']['static']==9752
 assert views[-1]['observedAt']<=ledger['recordedAt']<=detach['startedAt']<=detach['completedAt']and detach['detached']is True and detach['disabled']=={}and detach['removed']==[{'breakpointId':x['response']['breakpointId'],'result':{}}for x in ins]
 return True
def pointer_geometry_join(b,root,G):
 l=read(root/'actual-compiled-locator.json');f=read(b/'native-only-flush.json');mouse=G['pointer-readonly-cdp-planning-detached'];touch=G['unpaused-native-touch-cancel-and-successor'];s=mouse['supplement']
 def join(label,group,expectedRows,expectedViews):
  ev=group['geometryEvidence'];page='page-1'if label=='mouse'else'page-2';reason='pre-pointer-geometry'if label=='mouse'else'pre-touch-geometry'
  pre=[x for x in f if x['page']==page and x['document']==1 and x['reason']==reason and x['phase']=='preliminary'];final=[x for x in f if x['page']==page and x['document']==1 and x['phase']=='final'];assert len(pre)==len(final)==1
  # File names are fixed by the label (not arbitrary evidence paths).
  ledger=read(b/('pointer-geometry-'+label+'.json'));detach=read(b/('pointer-geometry-'+label+'-detach.json'));assert verify_pointer_native_ledger(ledger,detach,ev,label,expectedRows,expectedViews,pre[0],final[0]['final']['documentBinding'],l)
  return ledger,detach
 mr=[mouse['originalBench'],mouse['other']]+([s['bench'],s['inputs']]if s is not None else[])+[mouse['bench']];mv=['bench','inputs']+(['bench','inputs']if s is not None else[])+['bench']
 m,md=join('mouse',mouse,mr,mv);t,td=join('touch',touch,[touch['sourceView']],['inputs']);assert m['binding']!=t['binding']and m['rows'][0]['body']['uuid']!=t['rows'][0]['body']['uuid']and md['completedAt']<=t['binding']['plan']['at']<=t['installations'][0]['startedAt']
 assert t['rows']==read(b/'geometry-pauses.json')and t['resumes']==read(b/'geometry-resumes.json')
 if s is not None:assert read(b/'pointer-supplement-planning.json')=={'originalBench':mouse['originalBench'],'originalInputs':mouse['other'],'supplement':s}
 else:assert not (b/'pointer-supplement-planning.json').exists()
 plan=touch['planned'];assert plan==t['rows'][0]['plans']['AI4']and (plan['source'],plan['action'],plan['value'])==('AI4','map',4)and plan['semantic']=='AI4'and len(plan['neighbours'])==5
 for a,(dx,dy)in zip(plan['neighbours'],[(0,0),(-1,0),(1,0),(0,-1),(0,1)]):
  assert a and (a['source'],a['action'],a['value'])==('AI4','map',4)and a['semantic']=='AI4'and (a['x'],a['y'])==(plan['x']+dx,plan['y']+dy)and a['meshUUID'] and type(a['faceIndex'])is int
 return True
# Reconstruct actual nearest FRONT-side original triangle intersections from
# the retained native renderer's current matrices and exact pinned GLB bytes.
# No product ray/function or frozen plan is used as a substitute for a live ray.
IDENTITY=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
def typed_true(d,keys):
 return type(d)is dict and set(d)==set(keys)and all(d[k]is True for k in keys)
def finite_array(a,n):
 return type(a)is list and len(a)==n and all(type(x)in (int,float)and math.isfinite(x)for x in a)
def native_geometry_source(model,manifest):
 assert len(model)==644092 and SHA(model)==MODEL_SHA and len(manifest)==3584 and SHA(manifest)==SOURCES[MANIFEST][1]
 magic,version,total,n,jtype=struct.unpack_from('<IIIII',model);assert (magic,version,total,jtype)==(0x46546c67,2,len(model),0x4e4f534a)
 j=json.loads(model[20:20+n]);blen,btype=struct.unpack_from('<II',model,20+n);assert btype==0x004e4942 and 28+n+blen==len(model);binary=model[28+n:]
 def field(i,kind,component,width):
  a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];assert a['type']==kind and a['componentType']==component and 'sparse'not in a and v['buffer']==0 and 'byteStride'not in v
  off=v.get('byteOffset',0)+a.get('byteOffset',0);raw=binary[off:off+a['count']*width];assert len(raw)==a['count']*width
  return raw,a['count']
 meshes={}
 for node in j['nodes']:
  if 'mesh'not in node:continue
  assert all(k not in node for k in ['matrix','translation','rotation','scale'])
  for prim in j['meshes'][node['mesh']]['primitives']:
   m=j['materials'][prim['material']];assert m.get('doubleSided',False)is False and prim.get('mode',4)==4
   key=(node['name'],m['name']);assert key not in meshes
   pos,pn=field(prim['attributes']['POSITION'],'VEC3',5126,12);idx,ni=field(prim['indices'],'SCALAR',5123,2);assert ni%3==0
   points=list(struct.iter_unpack('<fff',pos));indices=list(struct.unpack('<'+'H'*ni,idx));assert max(indices)<pn
   meshes[key]={'pos':pos,'idx':idx,'points':points,'indices':indices,'pn':pn,'ni':ni}
 assert len(meshes)==21 and sum(x['ni']//3 for x in meshes.values())==13468
 return {'meshes':meshes,'nodes':[x['name']for x in j['nodes']],'ports':json.loads(manifest)['interactionNodes']}
def world_xyz(m,p,direction=False):
 return tuple(sum(m[4*j+i]*p[j]for j in range(3))+(0 if direction else m[12+i])for i in range(3))
def sub3(a,b):return tuple(x-y for x,y in zip(a,b))
def cross3(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def dot3(a,b):return sum(x*y for x,y in zip(a,b))
def nearest_native_geometry(frame,source,rect,point):
 c=frame['camera'];w,p=c['matrixWorld'],c['projection'];assert finite_array(w,16)and finite_array(p,16)and w[12:15]==c['position']and w[3]==w[7]==w[11]==0 and w[15]==1
 x,y,z,q=c['quaternion'];x2=x+x;y2=y+y;z2=z+z;xx=x*x2;xy=x*y2;xz=x*z2;yy=y*y2;yz=y*z2;zz=z*z2;wx=q*x2;wy=q*y2;wz=q*z2
 assert w==[1-(yy+zz),xy+wz,xz-wy,0,xy-wz,1-(xx+zz),yz+wx,0,xz+wy,yz-wx,1-(xx+yy),0,*c['position'],1]
 assert p[0]>0 and p[5]>0 and p[11]==-1 and p[15]==0 and all(p[i]==0 for i in [1,2,3,4,6,7,8,9,12,13,15])
 ndc=[2*(point[0]-rect['x'])/rect['w']-1,1-2*(point[1]-rect['y'])/rect['h']];assert all(-1<=t<=1 for t in ndc);o=tuple(w[12:15]);d=world_xyz(w,(ndc[0]/p[0],ndc[1]/p[5],-1),True);d=tuple(x/math.sqrt(dot3(d,d))for x in d)
 hits=[]
 for row in frame['meshes']:
  if not row['visible']:continue
  key=(row['sourceNode'],row['material']);src=source['meshes'][key];raw=src['points'];vertices=[world_xyz(row['world'],a)for a in raw];idx=src['indices']
  for i in range(0,len(idx),3):
   ids=idx[i:i+3];a,b,c=(vertices[j]for j in ids);e1,e2=sub3(b,a),sub3(c,a);h=cross3(d,e2);det=dot3(e1,h)
   if det<=0:continue # original GLB material FrontSide, no epsilon
   v=sub3(o,a);u=dot3(v,h)/det
   if u<0 or u>1:continue
   q=cross3(v,e1);vv=dot3(d,q)/det
   if vv<0 or u+vv>1:continue
   t=dot3(e2,q)/det
   if t<0:continue
   semantic=row['sourceNode'];action=value=None
   if semantic=='fixed_hardware':
    matches=[k for k,v in source['ports'].items()if k.startswith('AI')or k=='USB_B'if all(all(v['boundsM']['min'][j]-.00000055<=raw[a][j]<=v['boundsM']['max'][j]+.00000055 for j in range(3))for a in ids)]
    assert len(matches)<=1
    if matches:semantic=matches[0];action='usb'if semantic=='USB_B'else'map';value=None if action=='usb'else int(semantic[2:])
   elif semantic=='power_switch'and row['material']=='dark':action='power'
   elif semantic=='signal_patch'and row['material']=='steel':action='connected'
   hits.append({'distance':t,'source':semantic,'action':action,'value':value,'meshUUID':row['uuid'],'name':row['name'],'material':row['material'],'faceIndex':i//3})
 assert hits
 hits.sort(key=lambda h:h['distance']);first=hits[0];assert all((h['source'],h['action'],h['value'])==(first['source'],first['action'],first['value'])for h in hits if h['distance']==first['distance'])
 return {'point':point,'ndc':ndc,'origin':list(o),'direction':list(d),'nearest':first}
def verify_capture_geometry(n,a,bench,point,source):
 g=n['geometry'];assert g['error']is None and type(g['attached'])is int and g['attached']==1 and type(g['ordinal'])is int and g['ordinal']>0 and type(g['arity'])is int and g['arity']==2
 assert all(g[k]is True for k in ['receiverSame','canvasSame','ownerDocument','connected','contextSame'])and g['nativeLost']is False
 assert all(type(g[k])in (int,float)and math.isfinite(g[k])for k in ['startedAt','completedAt','at'])and g['startedAt']<=g['completedAt']<=g['at']<=n['at']
 assert all(type(g[k])is int for k in ['drawBefore','drawAfter','actualDraws'])and 0<=g['drawBefore']<g['drawAfter']==g['actualDraws']==a['draws']
 f=g['current'];assert json.dumps(f,sort_keys=True)==json.dumps(g['lastDraw'],sort_keys=True)and f['bodyUUID']==bench['body']['uuid']and f['bodyWorld']==bench['body']['world']==IDENTITY
 assert all(isinstance(f[k],str)and f[k]for k in ['sceneUUID','groupUUID','bodyUUID'])and len({f[k]for k in ['sceneUUID','groupUUID','bodyUUID']})==3
 assert [v['type']for v in f['sceneChildren']]==['HemisphereLight','DirectionalLight','DirectionalLight','Group']and f['sceneChildren'][-1]['uuid']==f['groupUUID']and len({v['uuid']for v in f['sceneChildren']})==4
 assert f['bodyChildren']==[{'name':v['name'],'uuid':v['uuid']}for v in bench['originalChildren']]and [v['name']for v in f['bodyChildren']]==source['nodes']and len({v['uuid']for v in f['bodyChildren']})==46
 c=f['camera'];assert isinstance(c['uuid'],str)and c['uuid'] and finite_array(c['position'],3)and finite_array(c['quaternion'],4)and all(type(c[k])in (int,float)and math.isfinite(c[k])for k in ['aspect','fov','zoom'])and c['aspect']==bench['camera']['aspect']and c['projection']==bench['camera']['projection']and c['fov']==bench['camera']['fov']==35 and c['zoom']==bench['camera']['zoom']==1
 # This actual QA lifecycle starts at the exact previously accepted virtual
 # connected, powered, USB-present AI4 state. Only its source patch translates.
 checkpoint=json.loads(a['raw'])['checkpoint'];assert checkpoint['power']is checkpoint['connected']is checkpoint['usb']is True and checkpoint['firstInput']==4
 mesh=f['meshes'];data=g['data'];assert len(mesh)==len(data)==21 and len({m['uuid']for m in mesh})==21 and len({m['geometryUUID']for m in mesh})==21 and len({(m['sourceNode'],m['material'])for m in mesh})==21
 assert {(m['sourceNode'],m['material'])for m in mesh}==set(source['meshes'])and [d['uuid']for d in data]==[m['uuid']for m in mesh] and f['sceneMeshes']==[m['uuid']for m in mesh]
 nodes={v['name']:v['uuid']for v in f['bodyChildren']}
 for m,d in zip(mesh,data):
  key=(m['sourceNode'],m['material']);src=source['meshes'][key];assert m['nodeUUID']==nodes[key[0]]and isinstance(m['name'],str)and m['name']and isinstance(m['uuid'],str)and m['uuid']and isinstance(m['geometryUUID'],str)and m['geometryUUID']
  assert type(m['side'])is int and m['side']==0 and m['visible']is(key[0]not in ['generic_host','usb_lead'])and m['positionCount']==src['pn']and m['indexCount']==src['ni']and m['positionType']=='Float32Array'and m['indexType']=='Uint16Array'and type(m['positionVersion'])is type(m['indexVersion'])is int
  assert base64.b64decode(d['position'],validate=True)==src['pos']and base64.b64decode(d['index'],validate=True)==src['idx']
  expected=IDENTITY.copy()
  if key[0]=='signal_patch':expected[13]=-.027
  assert all(finite_array(m[k],size)for k,size in [('world',16),('sourceNodeWorld',16),('sourceNodePosition',3),('localPosition',3),('localQuaternion',4),('localScale',3)])and m['world']==expected and m['sourceNodeWorld']==expected and m['sourceNodePosition']==expected[12:15]and m['localPosition']==(expected[12:15]if m['uuid']==m['nodeUUID']else[0,0,0])and m['localQuaternion']==[0,0,0,1]and m['localScale']==[1,1,1]
  for part in ['rocker','steel','flex']:
   if m['name']==bench['parts'][part]['name']:assert m['uuid']==bench['parts'][part]['uuid']
  if m['name']==bench['plans']['AI1']['object']:assert m['uuid']==bench['plans']['AI1']['meshUUID']
 ray=nearest_native_geometry(f,source,n['rect'],point);assert (ray['nearest']['source'],ray['nearest']['action'],ray['nearest']['value'])==('AI1','map',1)
 return ray
def verify_capture_lifecycle(receipt,accepted,bench,source):
 r=receipt;target=bench['plans']['AI1'];assert r['sourceView']==bench and r['target']==target and (target['source'],target['action'],target['value'])==('AI1','map',1)and target['semantic']=='AI1'
 x,y=target['x'],target['y'];pid=r['pointerId'];assert type(x)is type(y)is type(pid)is int and r['failure']is None and 'failureSnapshotError'not in r and len(target['neighbours'])==5
 for h,(dx,dy)in zip(target['neighbours'],[(0,0),(-1,0),(1,0),(0,-1),(0,1)]):assert h and (h['source'],h['action'],h['value'],h['semantic'])==('AI1','map',1,'AI1')and (h['x'],h['y'])==(x+dx,y+dy)and h['meshUUID']and type(h['faceIndex'])is int
 down=[x,y];pre=[x+1,y];post=[x+2,y];assert r['points']=={'down':down,'pre-release-move':pre,'post-release-move':post}and set(r['release'])=={'id','before','after','sameCurrentCanvas','ownerDocument','connected'}and type(r['release']['id'])is int and r['release']['id']==pid and r['release']['after']is False and all(r['release'][k]is True for k in ['before','sameCurrentCanvas','ownerDocument','connected'])
 phases=r['phases'];names=['before-down','down-issued','before-got-wait','got-observed','released','before-lost-wait','lost-observed','up-issued','up-observed'];assert [v['phase']for v in phases]==names
 pts=[down,down,pre,pre,pre,post,post,post,post];captures=[None,True,True,True,False,False,False,False,False]
 assert phases[0]['audit']['events'][:len(accepted['events'])]==accepted['events']
 for i,(z,point,cap)in enumerate(zip(phases,pts,captures)):
  a,n=z['audit'],z['native'];assert z['point']==point and all(type(z[k])in (int,float)and math.isfinite(z[k])for k in ['startedAt','completedAt'])and z['startedAt']<=z['completedAt'] and (i==0 or phases[i-1]['completedAt']<=z['startedAt'])
  assert all(a[k]==accepted[k]for k in ['raw','writes','sources','leases','contexts'])and len(a['writes'])==1 and a['dom']['authority']==a['dom']['graphics']=='true'and a['dom']['phase']=='ready'and a['dom']['motion']=='false'and a['dom']['contextLost']is False
  assert n['id']==(None if i==0 else pid)and [n['x'],n['y']]==point and n['canvasID']=='pc-model'and n['sameCanvas']is n['ownerDocument']is n['connected']is n['pointOwned']is True and n['canvasCount']==1 and n['rect']==bench['rect']and n['bitmap']==bench['bitmap']and n['dpr']==bench['dpr']and n['nativeLost']is False and n['capture']is cap
  assert len(n['held'])==1 and n['held'][0]['name']==KEY and n['held'][0]['mode']=='exclusive'and isinstance(n['held'][0]['clientId'],str)and n['held'][0]['clientId']and not n['pending']and n['held']==phases[0]['native']['held']and n['url']==phases[0]['native']['url']and n['url'].endswith(ROUTE)
  assert type(n['at'])in (int,float)and math.isfinite(n['at']) and (i==0 or phases[i-1]['native']['at']<=n['at'])
  ray=verify_capture_geometry(n,a,bench,point,source);assert json.dumps(z['sourceRay'],sort_keys=True)==json.dumps(ray,sort_keys=True)
  if i==0:assert ray['nearest']['meshUUID']==target['meshUUID']and ray['nearest']['faceIndex']==target['faceIndex']
  if i:
   previous=phases[i-1];old=previous['audit']['events'];assert a['events'][:len(old)]==old
   oldg=previous['native']['geometry'];g=n['geometry'];assert oldg['ordinal']<=g['ordinal'] and oldg['at']<=g['at'] and all(g['current'][k]==oldg['current'][k]for k in ['sceneUUID','sceneChildren','sceneMeshes','groupUUID','bodyUUID','bodyWorld','bodyChildren','meshes'])and g['current']['camera']['uuid']==oldg['current']['camera']['uuid']
   if g['current']['camera']!=oldg['current']['camera']:
    assert g['ordinal']>oldg['ordinal'] and g['completedAt']>oldg['completedAt']
    assert any(e['type']in ['pointerdown','pointermove','pointerup']and e['trusted']is e['primary']is e['currentWindow']is True and e['id']==e['target']=='pc-model'and type(e['pointerId'])is int and e['pointerId']==pid and oldg['at']<=e['at']<=g['completedAt']for e in a['events'][len(old):])
   if g['ordinal']==oldg['ordinal']:assert g['lastDraw']==oldg['lastDraw']and g['completedAt']==oldg['completedAt']
 a=r['attempts'];assert [z['name']for z in a]==['position-down','down','pre-release-move','release','post-release-move','up']and [z['point']for z in a]==[down,down,pre,pre,post,post]and all(type(z['at'])in (int,float)and math.isfinite(z['at'])for z in a)
 assert a[0]['at']<=phases[0]['startedAt']<=phases[0]['completedAt']<=a[1]['at']<=phases[1]['startedAt']<=phases[1]['completedAt']<=a[2]['at']<=phases[2]['startedAt']<=phases[2]['completedAt']<=phases[3]['startedAt']<=phases[3]['completedAt']<=a[3]['at']<=phases[4]['startedAt']<=phases[4]['completedAt']<=a[4]['at']<=phases[5]['startedAt']<=phases[5]['completedAt']<=phases[6]['startedAt']<=phases[6]['completedAt']<=a[5]['at']<=phases[7]['startedAt']<=phases[7]['completedAt']<=phases[8]['startedAt']
 # Independent typed capture metadata qualification does not assume
 # actual capture event coordinates or button values equal real moves.
 def common(e):return e['id']==e['target']=='pc-model'and e['currentWindow']is True and e['trusted']is True and e['primary']is True and e['pointerType']=='mouse'and type(e['pointerId'])is int and e['pointerId']==pid and e['nativeLost']is False
 def capture(e,kind):return e['type']==kind and common(e)and typed_true(e.get('captureMeta'),['eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected'])and all(type(e[k])is int for k in ['button','buttons'])and all(type(e[k])in (int,float)and math.isfinite(e[k])for k in ['x','y','at'])
 def motion(e,kind,pt):return e['type']==kind and common(e)and all(type(e[k])is int for k in ['button','buttons'])and all(type(e[k])in (int,float)and math.isfinite(e[k])for k in ['x','y','at'])and [e['x'],e['y']]==pt and e['button']==(-1 if kind=='pointermove'else 0)and e['buttons']==(0 if kind=='pointerup'else 1)
 events=[z['audit']['events']for z in phases];e0=events[1][len(events[0]):];e1=events[3][len(events[0]):];e2=events[6][len(events[3]):];e3=events[8][len(events[6]):]
 d=[e for e in e0 if motion(e,'pointerdown',down)];g=[e for e in e1 if capture(e,'gotpointercapture')];m1=[e for e in e1 if motion(e,'pointermove',pre)];l=[e for e in e2 if capture(e,'lostpointercapture')];m2=[e for e in e2 if motion(e,'pointermove',post)];u=[e for e in e3 if motion(e,'pointerup',post)]
 assert all(len(v)==1 for v in [d,g,m1,l,m2,u])and [r[k]for k in ['down','got','lost','up']]==[d[0],g[0],l[0],u[0]]
 assert d[0]['at']<=g[0]['at']<=l[0]['at']<=u[0]['at']and d[0]['at']<=m1[0]['at']<=m2[0]['at']<=u[0]['at'] and all(e['at']<=phases[i]['native']['at']for e,i in [(d[0],1),(g[0],3),(m1[0],3),(l[0],6),(m2[0],6),(u[0],8)])
 assert not any(e['type']=='pointerup'and e['pointerId']==pid for e in events[6][len(events[0]):])
 return True
def pointer(root,b,G):
 assert pointer_geometry_join(b,root,G)
 z=G['pointer-readonly-cdp-planning-detached'];x,y=pointer_plan_receipt(z)
 z=G['unpaused-unknown-synthetic-123-inert'];assert z['before']['raw']==z['after']['raw']and z['before']['writes']==z['after']['writes']and z['before']['draws']==z['after']['draws']and any(e['pointerId']==123 and not e['trusted']for e in z['after']['events'])
 z=G['unpaused-real-right-aux-no-commit'];assert z['after']['raw']is None and z['before']['writes']==z['after']['writes']and {e['button']for e in z['events']if e['trusted']and e['type']=='pointerdown'and e['id']=='pc-model'}=={1,2}
 z=G['unpaused-trusted-stale-view-no-commit'];assert z['after']['raw']is None and not z['after']['writes'];es=z['events'];downs=[(i,e)for i,e in enumerate(es)if e['type']=='pointerdown'and e['id']=='pc-model'];ups=[(i,e)for i,e in enumerate(es)if e['type']=='pointerup'and e['id']=='pc-model'];assert len(downs)==len(ups)==1;di,d=downs[0];ui,u=ups[0];assert di<ui and d['pointerId']==u['pointerId']and type(d['pointerId'])is int and all(e['trusted']and e['primary']and e['button']==0 and e['target']=='pc-model'and e['currentWindow']and e['pointerType']=='mouse'and (e['x'],e['y'])==(x,y)for e in [d,u])and [d['buttons'],u['buttons']]==[1,0]and d['at']<=u['at']and any(e['trusted']and e['view']=='inputs'and e['type']=='click'for e in es[di+1:ui])
 z=G['unpaused-live-primary-synthetic-direct-doc-no-retirement'];assert all(z['held'][k]==z['fake'][k]for k in ['raw','writes','reads','draws'])and len(z['accepted']['writes'])==1 and json.loads(z['accepted']['raw'])['events']==[{'action':'map','value':4}];assert any(e['target']=='Document'and not e['trusted']for e in z['fake']['events'])
 accepted=z['accepted'];z=G['unpaused-real-lost-capture-no-commit'];receipt=read(b/'pointer-capture-lifecycle.json');assert receipt==z['receipt']and z['held']==receipt['phases'][1]['audit']and z['after']==receipt['phases'][-1]['audit']and receipt['phases'][0]['native']['url']==read(b/'pointer-geometry-mouse.json')['binding']['url']and verify_capture_lifecycle(receipt,accepted,G['pointer-readonly-cdp-planning-detached']['bench'],native_geometry_source((b/'native-bodies'/str(MODEL_SHA+'.bin')).read_bytes(),(b/'native-bodies'/str(SOURCES[MANIFEST][1]+'.bin')).read_bytes()))
 z=G['unpaused-native-touch-cancel-and-successor'];assert z['before']['raw']is None and not z['before']['writes']and any(e['trusted']and e['type']=='pointercancel'and e['pointerType']=='touch'for e in z['before']['events'])and len(z['after']['writes'])==1 and json.loads(z['after']['raw'])['events']==[{'action':'map','value':4}]
 # Bind the already retained touch-page native pointer ledger to its own
 # exact source-planning point. No extra browser event or coordinate probe.
 tx,ty=z['planned']['x'],z['planned']['y'];before=z['before']['events'];after=z['after']['events'];assert after[:len(before)]==before
 def touch_rows(rows,kind):return [e for e in rows if e['trusted']and e['pointerType']=='touch'and e['id']==e['target']=='pc-model'and e['currentWindow']and e['type']==kind]
 first=touch_rows(before,'pointerdown');cancel=touch_rows(before,'pointercancel');assert len(first)==len(cancel)==1 and first[0]['pointerId']==cancel[0]['pointerId']and (first[0]['x'],first[0]['y'])==(tx,ty)and first[0]['at']<=cancel[0]['at']
 down=touch_rows(after[len(before):],'pointerdown');up=touch_rows(after[len(before):],'pointerup');assert len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and (down[0]['x'],down[0]['y'])==(up[0]['x'],up[0]['y'])==(tx,ty)and cancel[0]['at']<=down[0]['at']<=up[0]['at']
 return {'softwareNativePointerCases':7}
def descendant(path,parent):return isinstance(path,str)and isinstance(parent,str)and(path==parent or path.startswith(parent+'/'))
def token_identity(v,section):
 e=v['element'];assert isinstance(e['path'],str)and descendant(e['path'],section)and isinstance(e['tag'],str)and (e['id']is None or isinstance(e['id'],str));kind=v['kind'];assert kind in ['text','control','file']
 if kind=='text':
  assert all(type(v[k])is int and v[k]>=0 for k in ['nodeIndex','wordStart','fragment'])and isinstance(v['text'],str)and re.fullmatch(r'[^\s]+',v['text']) and isinstance(v['nodeText'],str) and type(v['wordLength'])is int;units=v['nodeText'].encode('utf-16-le');token=v['text'].encode('utf-16-le');assert len(token)==2*v['wordLength']and units[2*v['wordStart']:2*(v['wordStart']+v['wordLength'])]==token;key=e['path']+'#'+str(v['nodeIndex'])+':'+str(v['wordStart'])+':'+str(v['fragment'])
 else:
  assert all(v[k]is None for k in ['nodeIndex','wordStart','fragment','nodeText','wordLength'])and e['tag']==('INPUT'if kind=='file'else'BUTTON');key='control:'+e['path']
 assert key==v['key'];return {k:v[k]for k in ['key','text','kind','element','nodeIndex','wordStart','fragment','nodeText','wordLength']}
def clipping(cl,v,d,own):
 e=v['element'];assert cl['ownerPath']==e['path']and cl['includesOwn']is own;lo,hi=0,d['client'];top,bottom=0,d['height'];prev=e['path'];seen=set()
 for row in cl['rows']:
  path=row['path'];assert isinstance(path,str)and path not in seen and descendant(prev,path)and (own or path!=e['path']);seen.add(path);prev=path
  b=row['borderRect'];c=row['client'];assert c['left']>=0 and c['top']>=0 and c['width']>=0 and c['height']>=0 and row['rect']=={'x':b['x']+c['left'],'y':b['y']+c['top'],'w':c['width'],'h':c['height']}
  a=row['rect'];x=row['overflowX']in ['hidden','clip','scroll','auto'];y=row['overflowY']in ['hidden','clip','scroll','auto'];assert x or y
  if x:lo=max(lo,a['x']);hi=min(hi,a['x']+a['w'])
  if y:top=max(top,a['y']);bottom=min(bottom,a['y']+a['h'])
 assert (lo,hi,top,bottom)==(cl['lo'],cl['hi'],cl['top'],cl['bottom']);return lo,hi,top,bottom
def narrow_receipt_token(v,q):
 d=q['scroll'];r=v['rect'];assert r['w']>0 and r['h']>0 and all(math.isfinite(x)for x in r.values());token_identity(v,q['sectionPath']);kind=v['kind'];lo,hi,top,bottom=clipping(v['clip'],v,d,kind!='file')
 horizontal=r['x']>=lo and r['x']+r['w']<=hi;visible=r['y']>=max(64,top)and r['y']+r['h']<=min(d['height']-16,bottom);assert v['horizontal']is horizontal and v['visible']is visible
 query=horizontal and visible;owner=v['owner'];hit=owner['hit'];assert owner['queried']is query and owner['x']==r['x']+r['w']/2 and owner['y']==r['y']+r['h']/2
 if not query:assert hit=={'path':None,'tag':None,'id':None}
 inside=query and descendant(hit['path'],v['element']['path']);assert owner['insideElement']is inside
 if kind=='file':
  own=v['ownClip'];clipping(own,v,d,True);fc=v['fileClient'];assert 0<=fc['left']<=r['w']and 0<=fc['top']<=r['h']and 0<=fc['width']<=r['w']and 0<=fc['height']<=r['h'];assert all(row['client']==fc and row['borderRect']==r for row in own['rows']if row['path']==v['element']['path'])
  assert [x['fraction']for x in v['probes']]==[.2,.5,.8]
  for p in v['probes']:
   assert p['x']==r['x']+r['w']*p['fraction']and p['y']==owner['y']and p['queried']is query
   if not query:assert p['hit']=={'path':None,'tag':None,'id':None}
   assert p['owned']is(query and p['hit']==v['element'])
  owned=inside and all(x['owned']for x in v['probes'])
 else:assert v['ownClip']is None and v['fileClient']is None and not v['probes'];owned=inside
 assert v['owned']is owned;return horizontal,visible,owned
# Typed exceptions are only for authored punctuation and legally disabled
# controls. They are not an alternate criterion for ordinary enabled text.
def rgba_css(s):
 m=re.fullmatch(r'rgba?\((\d+),\s*(\d+),\s*(\d+)(?:,\s*([.\d]+))?\)',s);assert m,s
 r,g,b=map(int,m.groups()[:3]);a=float(m[4])if m[4]is not None else 1.;assert all(0<=x<=255 for x in (r,g,b))and 0<=a<=1
 return (r,g,b),a
def over_rgb(f,b,a):return tuple(math.floor(a*x+(1-a)*y+.5)for x,y in zip(f,b))
def luminance(rgb):
 c=[v/255 for v in rgb];return sum((x/12.92 if x<=.04045 else ((x+.055)/1.055)**2.4)*w for x,w in zip(c,[.2126,.7152,.0722]))
def visual_contrast(a,b):
 lo,hi=sorted((luminance(a),luminance(b)));return (hi+.05)/(lo+.05)
def replay_registered_text(v,a,ramp):
 e=v['element'];r=v['typedStyle'];assert v['kind']=='text' and r and v['wordLength']==len(v['text']) and v['fragment']==0 and v['nodeIndex']==0 and v['nodeText']==r['ownerText'] and v['nodeText'][v['wordStart']:v['wordStart']+v['wordLength']]==v['text'] and r['owner']==e
 d=a['dom'];assert a['raw']==ramp and d['authority']==d['graphics']=='true' and d['phase']=='acquired' and d['profile']=='ramp' and not d['dialog']
 state=json.loads(ramp)['checkpoint'];assert state['profile']=='ramp'and state['capture']['profile']=='ramp'and state['revision']==1 and state['acquisitions']==1
 if e['id'] in ['pc-replay-2','pc-repair']:
  assert e['tag']=='BUTTON' and v['nodeText']=={'pc-replay-2':'Second channel file replay','pc-repair':'Repair readable corrupt journal'}[e['id']] and r['buttonDisabled'] and r['matchDisabled'] and r['hasDisabled'] and any(x['id']==e['id'] and x['disabled'] for x in d['controls'])
  assert r['view']is r['action']is None and r['rail']is False
  return 'disabled-control'
 assert v['text'] in ['/','·']and v['wordLength']==1 and not r['buttonDisabled']and not r['matchDisabled']and not r['hasDisabled']
 tag=e['tag'];rid=e['id'];txt=v['nodeText']
 assert r['view']is r['action']is None and not r['rail'] and ((rid=='pc-revision' and tag=='DD' and txt=='1 / 128' and v['text']=='/')or (rid in ['pc-source','pc-result']and tag=='P' and txt==d['values'][rid[3:]] and v['text']=='·'))
 if rid=='pc-source':assert txt=='Original metric 1550B source · 46 named nodes, 13,468 triangles; dry plug movement and flex inferred.'
 if rid=='pc-result':assert txt=='CAL-RAMP-12 · source revision 0 · selected output revision 1 · 13 samples per channel · 2 overload flag(s).'
 return 'slash'if v['text']=='/'else'middle-dot'
def replay_typed_pixels(v,crop,mode,a,parallel):
 kind=replay_registered_text(v,a,parallel);style=v['typedStyle'];rows=style['stack'];assert len(rows)>=2 and rows[0]['path']=='HTML:-1'and rows[-1]['path']==v['element']['path'] and len({x['path']for x in rows})==len(rows)
 assert all(y['path'].rsplit('/',1)[0]==x['path']for x,y in zip(rows,rows[1:]))
 assert all(x['image']=='none'and x['filter']=='none'and x['backdrop']=='none'and x['blend']=='normal'and x['backgroundBlend']=='normal'and x['mask']=='none'for x in rows)
 for x in rows[:-1]:assert x['shadow']=='none'
 assert all(x['opacity']=='1'for x in rows[:-1]);own=rows[-1];assert own['opacity']=='1' and (own['shadow']=='none'if kind=='disabled-control'else own['shadow']=='rgb('+', '.join(map(str,rgb_css(v['color'])))+') 0.13px 0.1px 0.16px')
 ink,alpha=rgba_css(v['color']);assert alpha==1 and rgba_css(own['color'])==(ink,1.) and rgba_css(own['textFill'])==(ink,1.)
 expect_ink={'light':[(17,17,17),(107,80,53),(81,72,62)],'dark':[(238,229,213),(220,195,149),(185,170,147)]}[mode];assert ink in expect_ink
 # Actual solid browser backdrops composited root-to-owner. No inferred
 # raster background; modal native crop pixels must equal this independently.
 bg=None
 for row in rows[:-1]:
  col,u=rgba_css(row['background'])
  if bg is None:assert u==1;bg=col
  else:bg=over_rgb(col,bg,u)
 panel,u=rgba_css(own['background']);local=over_rgb(panel,bg,u)
 opacity=float(own['opacity']);effective_bg=over_rgb(local,bg,opacity);effective_ink=over_rgb(ink,bg,opacity)
 assert effective_bg==({'light':(245,241,230),'dark':(38,37,35)}[mode])
 if kind=='disabled-control':assert u==1 and panel==bg==effective_bg and ink==expect_ink[2] and visual_contrast(effective_ink,effective_bg)>=4.5
 else:assert visual_contrast(effective_ink,effective_bg)>=3
 w,h=crop.size;xs=[crop.getpixel((x,y)) for y in range(h) for x in range(w)];counts=collections.Counter(xs);background,count=max(counts.items(),key=lambda item:item[1])
 assert background==effective_bg and count>len(xs)/2
 sign=luminance(effective_ink)-luminance(effective_bg);assert sign!=0
 def strong(limit):
  return [(x,y) for y in range(h) for x in range(w) if (luminance(crop.getpixel((x,y)))-luminance(effective_bg))*sign>0 and visual_contrast(crop.getpixel((x,y)),effective_bg)>=limit]
 near=sum(max(abs(x-y)for x,y in zip(c,effective_ink))<=30 and (luminance(c)-luminance(effective_bg))*sign>0 and visual_contrast(c,effective_bg)>=2 for c in xs)
 high=strong(3);wide=strong(2);weak=strong(1.3)
 result={'kind':kind,'background':list(effective_bg),'effectiveForeground':list(effective_ink),'uncompositedForeground':list(ink),'parentBackdrop':list(bg),'ownerPanel':list(panel),'ownerOpacity':opacity,'backgroundPixels':count,'totalPixels':len(xs),'effectiveNearInk':near,'strong3':len(high),'directional2':len(wide),'directional1_3':len(weak)}
 if kind=='disabled-control':assert v['rect']['h']>=8 and near>=2 and len(high)>=2 and len(wide)>=2 and len(set(xs))>=2
 elif kind=='slash':
  assert 2<=w<=8 and 8<=h<=24 and len(wide)>=8 and high
  x=[p[0]for p in wide];y=[p[1]for p in wide];left,right,top,bottom=min(x),max(x),min(y),max(y);height=bottom-top+1
  upper=[p[0]for p in wide if p[1]<=top+(height-1)/3];lower=[p[0]for p in wide if p[1]>=bottom-(height-1)/3];slope=sum(upper)/len(upper)-sum(lower)/len(lower)
  assert 2<=right-left+1<=5 and 7<=height<=14 and slope>=1 and len(set(xs))>=3
  connected={wide[0]};remaining=set(wide)
  while True:
   add={p for p in remaining-connected if any(max(abs(p[0]-z[0]),abs(p[1]-z[1]))<=1 for z in connected)}
   if not add:break
   connected.update(add)
  assert connected==remaining
  result.update({'shapeBounds':[left,top,right,bottom],'topMinusBottomCentroidX':slope,'connectedDirectional2':len(connected)})
 else:
  assert 2<=w<=8 and 8<=h<=24 and high and len(weak)>=4
  x=[p[0]for p in weak];y=[p[1]for p in weak];left,right,top,bottom=min(x),max(x),min(y),max(y)
  assert 2<=right-left+1<=4 and 2<=bottom-top+1<=4 and .30<=top/h<=bottom/h<=.70 and len(set(xs))>=3
  remaining=set(weak);seen={weak[0]}
  while True:
   extra={p for p in remaining-seen if any(max(abs(p[0]-z[0]),abs(p[1]-z[1]))<=1 for z in seen)}
   if not extra:break
   seen.update(extra)
  assert seen==remaining
  result.update({'shapeBounds':[left,top,right,bottom],'connectedWeakPixels':len(seen)})
 return result

def narrow(b,G,seed):
 count=0
 for w in [320,360,390]:
  for t in ['light','dark']:
   z=G[f'ordinary-narrow-{w}-{t}']['receipt'];assert z['before']['raw']==z['after']['raw']==seed['records']['ramp']['raw'] and z['width']==w and z['theme']==t and not z['failures']and z['lease']['distinct']and not z['lease']['acquired']and z['before']['raw']==z['after']['raw']and z['before']['writes']==z['after']['writes']and z['before']['leases']==z['after']['leases']and z['after']['dom']['authority']=='true';count+=chart(b,z['chart'])
   base=z['baseline'];root=base['section'];plan=list(range(max(0,math.floor(root['y']+base['scroll']['y'])-80),math.ceil(root['y']+base['scroll']['y']+root['h']),600));assert plan==z['plan']and len(z['captures'])==len(plan);identities={v['key']:token_identity(v,base['sectionPath'])for v in base['tokens']};keys=set(identities);assert len(identities)==len(base['tokens']) and identities==z['baselineIdentity'] and keys==set(z['allKeys'])and keys;baselineStyles={v['key']:v['typedStyle']for v in base['tokens']}
   found=set();inkKeys=set();typedControls=set()
   for y,c in zip(plan,z['captures']):
    assert c['targetY']==y and len(c['stableSamples'])==len(c['stableSampleTimes'])==5 and all(a<b for a,b in zip(c['stableSampleTimes'],c['stableSampleTimes'][1:])) and c['stableSampleTimes'][-1]-c['stableSampleTimes'][0]>=.5 and c['stableSampleTimes'][-1]<=c['captureStarted']<=c['captureFinished'] and all(x==c['before']==c['after']for x in c['stableSamples']);im=Image.open(digest_file(b,c['image']));assert list(im.size)==[w,844]and c['image']['size']==[w,844]
    q=c['before'];d=q['scroll'];assert q['fonts']['status']=='loaded'and all(q['fonts'][k]for k in ['heading','body','label','panel','text']);assert q['dpr']==1 and d['inner']==w and d['root']==d['client']and d['body']<=d['client']and d['x']==d['documentX']==0 and d['y']==d['documentY']==min(y,max(0,d['documentHeight']-d['height'])) and q['sectionPath']==base['sectionPath'] and len(q['tokens'])==len(identities) and {v['key']:token_identity(v,q['sectionPath'])for v in q['tokens']}==identities and {v['key']:v['typedStyle']for v in q['tokens']}==baselineStyles
    for v in q['tokens']:
     horizontal,visible,owned=narrow_receipt_token(v,q);assert horizontal
     if visible and owned:found.add(v['key'])
    tokens={v['key']:v for v in q['tokens']};im=im.convert('RGB')
    for x in c['visiblePixelEvidence']:
     assert x['key']not in inkKeys and x['key']in tokens;v=tokens[x['key']];assert v['visible']and v['owned']and v['kind']==x['kind']and v['text']==x['text']
     r=v['rect'];coords=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])];assert coords==x['cropRect'];crop=im.crop(tuple(coords));pixels=list(crop.getdata());ink=rgb_css(v['color']);assert list(ink)==x['ink']and x['nearInk']==sum(max(abs(a-b)for a,b in zip(p,ink))<=30 for p in pixels)and x['contrastOther']==sum(max(abs(a-b)for a,b in zip(p,ink))>=24 for p in pixels)and x['colors']==len(set(pixels))and x['qualifies']
     if v['kind']=='file':assert x['colors']>=3 and len(v['probes'])==3 and all(q['owned']for q in v['probes'])and Image.open(digest_file(b,x['file'])).convert('RGB').tobytes()==crop.tobytes()
     else:
      assert v['kind']=='text'
      ordinary=r['h']>=8 and x['nearInk']>=1 and x['contrastOther']>=1 and x['colors']>=2
      if v['element']['id'] in ['pc-replay-2','pc-repair'] or (not ordinary and v['text'] in ['/','·']):
       assert 'typedError' not in x and replay_typed_pixels(v,crop,t,z['before'],seed['records']['ramp']['raw'])==x['typed']
       if x['typed']['kind']=='disabled-control':typedControls.add((v['element']['id'],v['wordStart'],v['text']))
      else:assert ordinary and 'typed' not in x and 'typedError' not in x
     inkKeys.add(x['key'])
   assert typedControls=={(name,pos,word)for name,items in {'pc-replay-2':[(0,'Second'),(7,'channel'),(15,'file'),(20,'replay')],'pc-repair':[(0,'Repair'),(7,'readable'),(16,'corrupt'),(24,'journal')]}.items()for pos,word in items}
   assert found==keys==set(z['covered']) and inkKeys==set(z['pixelEvidenceKeys'])=={v['key']for v in base['tokens']if v['kind']!='control'}
 return count

def main():
 ap=argparse.ArgumentParser();ap.add_argument('root',type=pathlib.Path);ap.add_argument('--run',required=True);ap.add_argument('--head',required=True);ap.add_argument('--ref',default=BRANCH);a=ap.parse_args();assert re.fullmatch('[0-9a-f]{40}',a.head)and a.ref==BRANCH and a.run.isdigit();external={'GITHUB_RUN_ID':a.run,'GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':a.head,'GITHUB_REF':a.ref};expected={f'digidata-1002-{c}'for c in CASES};assert {x.name for x in a.root.iterdir()if x.is_dir()}==expected
 result={};total=0
 for case in CASES:
  p=a.root/f'digidata-1002-{case}';b=p/'browser';inv=verify_inventory(p,case,external);assert verify_minifier_artifact(p);r=read(b/'result.json');assert r['case']==case and r['verified']is True and r['error']is None and not r['visualFailures']and not read(b/'visual-failures.json')
  groups=read(b/'groups.json');assert [x['group']for x in groups]==r['groups'];G=group_roster(groups,case,read(p/'actual-compiled-locator.json')['path']);direct_reference(p,b,G)
  n,receipts,blobs=body_proof(p,b,case);raw,seed=raw_proof(p,b);assert raw==r['raws']and n==r['requests']==r['responses']==r['finished']
  images=read(b/'images.json');assert len(images)==r['images'];assert len({x['path']for x in images})==len(images)
  for x in images:assert list(Image.open(digest_file(b,x)).size)==x['size']
  marker=sum(markers(read(f))for f in b.rglob('*.json')if f.name!='exact-utf8-mime-manifest.json');assert (marker>0)==(case=='consent')
  cls=read(b/'console-classification.json');con=read(b/'console.json');assert cls['messages']==con and cls['byType']==dict(collections.Counter(x['type']for x in con))and cls['byType']==r['consoleLevels']
  extra=None
  if case=='normal':extra=replay_normal(p,b,G,seed)
  elif case=='early':early(G,seed)
  elif case=='authority':authority(G,seed)
  elif case in ['shared','gl']:shared(G,case,seed)
  elif case=='consent':consent(b,G,seed)
  elif case=='visual':extra=visual(b,groups,G)
  elif case=='pointer':extra=pointer(p,b,G)
  elif case=='narrow':extra=narrow(b,G,seed)
  elif case=='integrity':z=G['same-length-poison-fail-closed'];assert z['held']['mainReceipt']['completedAt']<=z['held']['completedAt']<=z['releasedStartedAt']<=z['releasedFinishedAt'];assert_neutral(z['audit']);assert z['audit']['raw']==G['one-exact-direct-source-and-solver-Blob']['audit']['raw']==seed['records']['A']['raw'] and not z['audit']['sources'][0].get('nativeError') and not z['audit']['writes']and not z['audit']['leases']and z['audit']['contexts']==z['audit']['draws']==0 and z['lease']['distinct']and z['lease']['acquired'] and not z['evidence']['leases']and not any(x['type']=='text/javascript'for x in z['evidence']['blobs'])and len([x for x in z['evidence']['sources']if x['path']==MODEL and x['nativeSHA256']==POISON_SHA])==1
  elif case=='lifecycle':
   z=G['native-pagehide-and-exact-reentry'];before=z['events']['before'][-1];after=z['events']['after'][-1];assert before['trusted']and after['trusted']and before['currentWindow']and after['currentWindow']and before['target']in ['Window','Document']and after['target']==before['target'] and before['raw']==after['raw']==z['audit']['raw'];assert_neutral(after)
   z=G['native-pending-offer-pagehide-no-observed-delivery'];assert z['successor']['distinct']and z['successor']['acquired']and not any(x['kind']=='delivery'for x in z['events']['lease']);assert_neutral(z['events']['after'][-1])
  result[case]={'files':inv,'groups':len(groups),'raws':raw,'nativeRequests':n,'namedSourceReceipts':receipts,'blobRequests':blobs,'images':len(images),'malformedMarkers':marker,'consoleLevels':cls['byType'],'extra':extra};total+=raw
 print(json.dumps({'status':'actual bounded standalone standard-dist evidence verified','sourceScope':'exact frozen Digidata 10-02 legacy source; no hardware, native Palace, Quest, calibration or deployment claim','external':external,'caseCount':len(result),'raws':total,'cases':result},indent=2))
if __name__=='__main__':main()
