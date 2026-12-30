#!/usr/bin/env python3
"""Strict isolated actual union; all cases, native provenance, no visual exceptions."""
import collections,hashlib,json,math,os,pathlib,re,struct,sys,urllib.parse
from PIL import Image
root=pathlib.Path(sys.argv[1]);sha=lambda b:hashlib.sha256(b).hexdigest()
required={
 'normal':{'original-optics-micrometer-and-unchanged-new-journal','actual-matched-10-20-raster-report','same-journal-reload-and-captured-fields'},
 'early':{'early-native-body-gate-remove','early-native-body-gate-clear-A','early-native-body-gate-B-A','early-benign-blank-native-peer-readonly','initial-exact-station-read-denial'},
 'authority':{'healthy-deferred-theme-native-task','captured-B-A','captured-clear-A','retired-native-theme-no-rearm','foreign-session-synthetic-inert','actual-native-only-flush-last-inert-close'},
 'shared':{'actual-original-shared-stale-before-getter'},
 'consent':{'untrusted-buffer-inert','invalid-before-consent-0','invalid-before-consent-1','actual-trusted-file-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale','exact-UTF16-forensic-repair','actual-cap127-128-return-reserve','actual-origin-quota-no-commit'},
 'gl':{'synthetic-loss-inert-native-healthy','true-pre-event-and-native-loss-no-write','true-native-restored-withdrawn'},
 'visual':{'actual-static-source-camera-refusal','actual-native-source-transfer-0','actual-native-source-focus-1','actual-native-source-stage-3','actual-native-source-index-8','actual-native-source-transfer-10','native-source-index-focus-stage-metric','source-native-optical-and-motion','native-same-original-ruler-return',*[f'actual-original-ruler-label-scale-{theme}'for theme in ['light','dark']],*[f'actual-supplemental-native-wheel-{theme}'for theme in ['light','dark']],*[f'actual-fixed-metric-{theme}-{pose}'for theme in ['light','dark']for pose in ['whole','holder','turret','focus','stage','camera','tray']]},
 'narrow':{'narrow-light','narrow-dark','narrow-real-operation'},
 'integrity':{'one-exact-direct-source-and-solver-Blob','same-length-poison-fail-closed'},
 'lifecycle':{'native-pagehide-and-exact-reentry','native-pending-offer-pagehide-no-observed-delivery','actual-native-only-flush-first-before-departure'}
}
units=[65,0,13,10,55296,55357,56832,56320,90];marker={'encoding':'UTF16LE-code-units','units':units}
external={k:os.environ[k]for k in ['GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_SHA','GITHUB_REF']}
assert external['GITHUB_RUN_ATTEMPT']=='1'and external['GITHUB_REF']=='refs/heads/equipment/qa-07-03-ts2-native-macro-9e6ba9e'
MODEL='/equipment/07-03/microscope.glb';MODEL_SHA='5ce30cffdfffd88fbe3633ba137c4771399266bf3a80dfd6ce0dfcaedc612691';OPTICS='/equipment/07-03/optics.mjs';OPTICS_SHA='fdc39017b85962dfb3c6c9d6bcbae4f59a04b3c29a5d30824e5ee00a096f4478'
def transport(x):
 if isinstance(x,str):assert not any(0xD800<=ord(c)<=0xDFFF for c in x),'Malformed raw crossed browser driver'
 elif isinstance(x,list):
  for v in x:transport(v)
 elif isinstance(x,dict):
  if 'rawMalformed'in x:assert 'raw'in x and x['raw']is None and x['rawMalformed']==marker
  if x.get('encoding')=='UTF16LE-code-units':assert x==marker
  for v in x.values():transport(v)
def neutral(a):
 d=a['dom'];assert d['authority']=='false'and d['phase']=='unknown'and d['graphics']=='false'and not d['dialog']
 assert all(d[n]['hidden']and d[n]['display']=='none'and d[n]['aria']=='true'and d[n]['ready']is None for n in ['canvas','field','ten','twenty'])
 assert all(e['disabled']for e in d['controls'])and all(v=='—'for v in d['values'].values())and not any(x['isCanvas']for x in d['owner'])
def source_evidence(r,valid=True,blob=True):
 ss=r['sources'];assert len(ss)==2 and {x['path']for x in ss}=={MODEL,OPTICS}
 for x in ss:
  wanted=MODEL_SHA if x['path']==MODEL else OPTICS_SHA
  assert x['status']==200 and x['responseURL']==x['url'] and x['responseType']=='basic' and not x['responseRedirected'] and x['responseBodyUnused'] and x['bodyUnusedAtCall'] and x['bodyUsedAfterCall'] and x['bodyUsedResolved'] and x['bodyArgs']==0 and x['responseHeaders']['cache-control']=='no-store' and x['bodyCalls']==1 and x['sameOriginalResponse']and x['sameNativeBuffer']and x['delivered']and x['nativeResolved']
  assert x['nativeBytes']==(1712920 if x['path']==MODEL else 14631)and x['responseAt']<=x['bodyCalledAt']<=x['nativeResolvedAt']<=x['nativeHashAt']<=x['deliveredAt']
  assert len(x['appDigestCalls'])==1 and x['appDigestCalls'][0]['sameBuffer']and x['appDigestCalls'][0]['algorithm']=='SHA-256'and x['appDigestCalls'][0]['delivered']and x['appDigestCalls'][0]['at']>=x['deliveredAt']and x['appDigestHex']==x['nativeSHA256']
  if x['path']==OPTICS:assert x['responseHeaders']['content-type'].lower()=='text/javascript; charset=utf-8'
  assert (x['nativeSHA256']==wanted)==(valid or x['path']==OPTICS)
 blobs=[x for x in r['blobs']if x.get('sha256')==OPTICS_SHA and x['type']=='text/javascript']
 if blob:assert len(blobs)==1 and blobs[0]['bytes']==14631 and blobs[0]['revokedAt']is not None
 else:assert not blobs
def console_category(x):
 t=x['text'].lower()
 if 'webgl' in t or 'swiftshader' in t or 'shader' in t or 'gpu' in t:return 'graphics-related message (not causal attribution)'
 if 'deprecated' in t or 'deprecation' in t:return 'deprecation'
 if 'failed to load resource' in t or 'net::err' in t or 'http status' in t:return 'network-related message'
 return 'other'
def cdp_positions(s):
 out=set()
 while s:
  out.update((v['url'],v['lineNumber'],v['columnNumber'])for v in s.get('callFrames',[])if v.get('url'));s=s.get('parent')
 return out
def stack_positions(s):
 return [(u,int(l)-1,int(c)-1)for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',s)]
def http_headers(request,response):
 assert request['redirectedFrom'] is None and response['headers']['cache-control'].strip().lower()=='no-store'
 assert not set(request['headers'])&{'if-none-match','if-modified-since','if-match','if-unmodified-since','if-range'}
def legacy_module_positions(e,base,site):
 init=e['initiator'];positions=cdp_positions(init.get('stack',{}))
 if init.get('url')and 'lineNumber'in init and 'columnNumber'in init:positions.add((init['url'],init['lineNumber'],init['columnNumber']))
 return sorted((u,l,c)for u,l,c in positions if u==base+site['path']and (site['lineStart'],site['columnStart'])<=(l,c)<(site['lineEnd'],site['columnEnd']))
def named_receipt(r,base,loc,network,requests,responses,fin,valid,browser):
 page,doc=r['page'],r['document'];named=[x for x in network[page].values()if x['document']==doc and x['start']['request']['url']in [base+MODEL,base+OPTICS]]
 main=[x for x in network[page].values()if x['document']==doc and x['start']['request']['url']==base+'/simulations/equipment/07-03/simulator/' and x['start']['type']=='Document']
 assert len(main)==1 and main[0]['start']['loaderId']==r['loaderId'] and main[0]['start']['frameId']==r['frameId']
 assert len(named)==len(r['matched'])==4 and len({x['native']['id']for x in r['matched']})==len(named) and {x['native']['id']for x in r['matched']}=={x['id']for x in named}
 assert sum(x['kind']=='direct-string-candidate'for x in r['matched'])==2 and {x['path']for x in r['matched']if x['kind']=='direct-string-candidate'}=={MODEL,OPTICS}
 assert sum(x['kind']=='legacy-Request-object'and x['path']==MODEL for x in r['matched'])==1 and sum(x['kind']=='legacy-native-optics-module'and x['path']==OPTICS for x in r['matched'])==1
 for x in r['matched']:
  y=network[page][x['native']['id']];assert y==x['native'] and y['page']==page and y['document']==doc and y['start']['loaderId']==r['loaderId']and y['start']['frameId']==r['frameId'] and not y.get('redirects') and not y.get('failed')and y['finished']['requestId']==y['id']
  assert x['source']['kind']==x['kind']and x['source']['url']==x['url']==base+x['path']
  module=x['kind']=='legacy-native-optics-module';pos=[v for v in stack_positions(x['source']['stack'])if v[0]!=base+'/simulations/equipment/07-03/simulator/']if not module else [];choices=[]
  if not module:assert pos
  if module:assert x['source']['site']==loc['legacyOptics'] and x['path']==OPTICS and 'optics.mjs'in x['source']['site']['importText'] and 'handoff.mjs'in x['source']['site']['companionImportText']
  for z in named:
   e=z['start']
   if e['request']['url']!=x['url']:continue
   if module:
    overlap=legacy_module_positions(e,base,loc['legacyOptics'])
    if e['type']=='Script'and overlap:choices.append((z['id'],overlap))
   else:
    overlap=set(pos)&cdp_positions(e['initiator'].get('stack',{}))
    if e['type']=='Fetch'and pos[0]in overlap and (x['kind']!='direct-string-candidate'or any(u==base+loc['path']for u,_,_ in overlap)):choices.append((z['id'],sorted(overlap)))
  assert len(choices)==1 and choices[0][0]==y['id']and [list(v)for v in choices[0][1]]==x['overlap']
  response=y['response']['response'];assert response['status']==200 and response['url']==x['url'] and y['response']['type']==y['start']['type'] and not response.get('fromDiskCache') and not response.get('fromServiceWorker')
  assert x['requestHeaders']=={k.lower():v for k,v in y['start']['request']['headers'].items()} and x['responseHeaders']=={k.lower():v for k,v in response['headers'].items()}
  assert not set(x['requestHeaders'])&{'if-none-match','if-modified-since','if-match','if-unmodified-since','if-range'} and x['responseHeaders']['cache-control'].strip().lower()=='no-store'
  if x['path']==OPTICS:assert x['responseHeaders']['content-type'].lower()=='text/javascript; charset=utf-8'
  f=browser/x['bodyFile'];assert f.stat().st_size==x['bytes'] and sha(f.read_bytes())==x['sha256'] and x['bodyFile']=='native-bodies/'+x['sha256']+'.bin'
  if x['path']==OPTICS:assert f.read_bytes().decode('utf-8','strict').encode('utf-8')==f.read_bytes()
  assert x['bytes']==(1712920 if x['path']==MODEL else 14631) and ((x['sha256']==(MODEL_SHA if x['path']==MODEL else OPTICS_SHA))==(valid or x['path']==OPTICS))
  if x['kind']=='direct-string-candidate':
   a=x['source'];assert a['nativeResolved']and a['sameOriginalResponse']and a['responseURL']==x['url'] and a['status']==200 and a['responseType']=='basic' and not a['responseRedirected'] and a['responseBodyUnused'] and a['bodyUnusedAtCall']and a['bodyUsedAfterCall']and a['bodyUsedResolved']and a['bodyArgs']==0 and a['bodyCalls']==1 and a['nativeSHA256']==x['sha256'] and a['responseHeaders']['cache-control']=='no-store'
 current=[x for x in requests if x['page']==page and x['document']==doc and x['url']in [base+MODEL,base+OPTICS]]
 assert {x['request']['id']for x in r['playwright']}=={x['id']for x in current} and len(current)==len(r['matched'])==len(r['playwright'])
 for q in r['playwright']:
  x,y=q['request'],q['response'];assert x in requests and y in responses and y['nativeFinished']==fin[x['id']] and y['page']==x['page']==page and y['document']==x['document']==doc and y['status']==200 and y['bodySHA256']and y['bodyBytes']>0
  http_headers(x,y);f=browser/y['bodyFile'];assert f.stat().st_size==y['bodyBytes'] and sha(f.read_bytes())==y['bodySHA256']
 assert sorted((x['url'],x['native']['start']['type'].lower(),x['bytes'],x['sha256'],x['bodyFile'])for x in r['matched'])==sorted((x['response']['url'],x['request']['type'],x['response']['bodyBytes'],x['response']['bodySHA256'],x['response']['bodyFile'])for x in r['playwright'])
 if r['held']:
  for a in [r['prebody'],r['beforePeer']]:
   x=next(v for v in a['sources']if v['path']==MODEL);assert x['waiting']and x['nativeResolved']and x['sameOriginalResponse']and x['nativeSHA256']==MODEL_SHA and not x['delivered']and x['appDigestCalls']==[] and a['leases']==[]and a['reads']==a['contexts']==a['draws']==0 and a['writes']==[]
 else:assert r['beforePeer'] is None
def source_backing_receipt(m,browser):
 raw=(browser/'native-bodies'/f'{MODEL_SHA}.bin').read_bytes();assert sha(raw)==MODEL_SHA and raw[:4]==b'glTF'
 n,kind=struct.unpack_from('<II',raw,12);assert kind==0x4e4f534a
 j=json.loads(raw[20:20+n]);nodes=j['nodes'];parent={c:i for i,x in enumerate(nodes)for c in x.get('children',[])}
 assert parent[148]==parent[149]==154 and nodes[154]['name']=='CameraSystem'
 for k,i,mesh,name,mat in [('glyph',148,124,'Head identification','White ink'),('backing',149,125,'Head rear label','Black anodized stage')]:
  x=m['sourceBacking'][k];assert nodes[i]['name']==name and nodes[i]['mesh']==mesh
  assert [j['materials'][v['material']]['name']for v in j['meshes'][mesh]['primitives']]==[mat]
  nm=name.replace(' ','_');assert x['sourceNode']==i and x['sourceMesh']==mesh and x['name']==nm and x['material']==mat and x['parentName']=='CameraSystem' and x['uuid']==m['labels'][nm]['uuid'] and x['parentUUID']==m['labels'][nm]['parentUUID']
 assert m['sourceBacking']['glyph']['uuid']!=m['sourceBacking']['backing']['uuid'] and m['sourceBacking']['glyph']['parentUUID']==m['sourceBacking']['backing']['parentUUID']
 return m['sourceBacking']
def native_only_receipt(x,case,requests,responses,fin,named,blob):
 reasons={'authority':'last-inert-close','lifecycle':'first-before-departure'};assert x['reason']==reasons[case]
 page,doc=x['page'],x['document'];rows=[r for r in requests if (r['page'],r['document'])==(page,doc)];ids={r['id']for r in rows};f=x['final'];assert ids and len(rows)==len(ids)and f['stableCompleteRounds']==2 and len(x['rounds'])>=2
 a,b=x['rounds'][-2:];assert a['before']==a['after']==b['before']==b['after']==f['snapshot'];s=f['snapshot'];assert not s['failed']and not s['pending']
 assert ids==set(s['requested'])==set(s['responseIDs'])==set(s['finishedIDs'])==set(a['bodyIDs'])==set(b['bodyIDs'])==set(f['bodyIDs'])
 assert a['task']['readyState']==b['task']['readyState']==f['task']['readyState']=='complete' and a['task']['resourceEntries']==b['task']['resourceEntries']==f['task']['resourceEntries'] and a['task']['url']==b['task']['url']==f['task']['url']and a['task']['at']<=b['task']['at']==f['task']['at']
 assert all(not q['before']['failed'] for q in x['rounds'])
 for r in rows:
  v=[q for q in responses if q['id']==r['id']];assert len(v)==1 and r['id']in fin and v[0]['nativeFinished']==fin[r['id']] and v[0]['status']==200 and v[0]['bodyBytes']>0 and v[0]['bodySHA256'] and 'bodyError'not in v[0] and r['redirectedFrom'] is None
 assert f['sourceReceipts']==[q['label']for q in named if (q['page'],q['document'])==(page,doc)] and f['sourceReceipts'] and f['blobReceipts']==sum((q['page'],q['document'])==(page,doc)for q in blob)==1
# Pinned original POSES.holder target and exact Three r182 target-clamp
# order, not the nominal vector alone. Vector3.divideScalar(length||1)
# multiplies by its reciprocal; clampLength then multiplies by clamped length.
# OrbitControls cursor is zero, minTargetRadius=0, maxTargetRadius=Infinity.
HOLDER_TARGET_NOMINAL=[-.035,.203,0]
def holder_target_effective():
 x,y,z=HOLDER_TARGET_NOMINAL
 r=math.sqrt(x*x+y*y+z*z)
 q=1/(r or 1)
 scale=max(0,min(math.inf,r))
 return [(v*q)*scale for v in (x,y,z)]
def wheel_receipt(q,fixed,loc):
 w=q['wheel'];m=q['metric'];a=fixed['metric'];before=w['before'];after=w['after'];c=m['camera'];cam=a['camera']
 assert w['declaredDeltaY']==-1200 and w['declaredScale']==.95**12 and w['baseline']['camera']==cam and w['baseline']['ruler']==a['ruler']and w['baseline']['pose']==a['pose']and w['observed']==[m]
 site=loc['zoomSite']['loc'];assert m['name']=='wheel' and m['location']['lineNumber']==site['line'] and site['column']<=m['location']['columnNumber']<site['column']+len(site['text'])
 assert w['nominalHolderTarget']==HOLDER_TARGET_NOMINAL and w['effectiveHolderTarget']==cam['target']==holder_target_effective() and cam['zoomSpeed']==1 and cam['zoomToCursor']is False and cam['zoom']==1 and cam['minDistance']==.055 and cam['maxDistance']==2.4
 events=w['events'];assert len(events)==1 and events[0]['type']=='wheel'and events[0]['trusted']and events[0]['id']==events[0]['target']=='mm-model'and events[0]['currentWindow']and events[0]['deltaMode']==events[0]['deltaX']==0 and events[0]['deltaY']==-1200 and not events[0]['ctrlKey']
 assert all(abs(events[0][k]-(w['baseline']['rect'][k]+w['baseline']['rect'][d]/2))<=1 for k,d in [('x','w'),('y','h')])
 expected=[t+(v-t)*(.95**12)for t,v in zip(cam['target'],cam['position'])];assert expected==w['expectedPosition']and max(abs(x-y)for x,y in zip(c['position'],expected))<1e-9
 assert max(abs(x-y)for x,y in zip(c['quaternion'],cam['quaternion']))<1e-12 and all(c[k]==cam[k]for k in ['target','projection','aspect','fov','zoom','zoomSpeed','zoomToCursor','minDistance','maxDistance'])
 assert all(m[k]==a[k]for k in ['bitmap','ruler','sourceBacking','bodyUUID','pose']) and m['dpr']==1 and not m['alternateVisible']
 assert before['dom']['authority']==after['dom']['authority']==q['after']['dom']['authority']=='true'and not after['dom']['canvas']['hidden']
 assert all(before[k]==after[k]==q['after'][k]for k in ['raw','writes','leases','sources'])and after['draws']>before['draws']
 assert q['restored']['camera']==cam and q['restored']['ruler']==a['ruler']and q['restored']['pose']==a['pose']
def label_receipt(z,name,browser):
 l=z['labels'][name];m=z['metric'];r=m['labels'][name];box=r['css'];rect=m['rect'];image=browser/z['image']['path'];file=browser/l['crop'];im=Image.open(image).convert('RGB');w,h=im.size;crop=Image.open(file).convert('RGB')
 assert l['sourceImage']==z['image']['path']and l['sourceImageSHA256']==sha(image.read_bytes())==z['image']['sha256'] and l['sha256']==sha(file.read_bytes()) and list(crop.size)==l['size']
 x0=max(0,math.floor(box['x']*w/rect['w'])-2);y0=max(0,math.floor(box['y']*h/rect['h'])-2);x1=min(w,math.ceil((box['x']+box['w'])*w/rect['w'])+2);y1=min(h,math.ceil((box['y']+box['h'])*h/rect['h'])+2)
 assert l['cropRect']==[x0,y0,x1,y1]and im.crop((x0,y0,x1,y1)).tobytes()==crop.tobytes() and l['projectedPixelHeight']==box['h']*h/rect['h'] and l['distinctCropColors']==len(set(crop.getdata()))
 assert l['actualNearestSamples']==r['samples'] and l['actualNearestSupport']==r['support']
 def check(items,samples,own):
  assert len(items)==len(samples)
  for a,v in zip(items,samples):
   assert a['sample']==v and v['distance']>0 and math.isfinite(v['distance']) and v['uuid'] in v['lineage']and box['x']<=v['x']<=box['x']+box['w']and box['y']<=v['y']<=box['y']+box['h']
   if own:assert v['uuid']==r['uuid']and v['name']==name
   else:
    assert v['uuid']!=r['uuid']and r['parentUUID']in v['lineage']
    if v['name'] in m['labels']:
     backing=source_backing_receipt(m,browser);assert name=='Head_identification' and r['uuid']==backing['glyph']['uuid']and v['name']==backing['backing']['name']and v['uuid']==backing['backing']['uuid']and v['material']==backing['backing']['material'] and r['parentUUID']==backing['backing']['parentUUID']
   if name=='Head_identification' and own:assert v['material']=='White ink'
   expected=[min(w-1,max(0,int(v['x']*w/rect['w']))),min(h-1,max(0,int(v['y']*h/rect['h'])))];assert a['pixel']==expected and list(im.getpixel(tuple(expected)))==a['rgb']
 check(l['correspondingPixels'],r['samples'],True);check(l['supportPixels'],r['support'],False)
 own={tuple(v['pixel']):v for v in l['correspondingPixels']};support={tuple(v['pixel']):v for v in l['supportPixels']if tuple(v['pixel'])not in own}
 pairs=[]
 for a in own.values():
  available=[v for v in support.values()if max(abs(a['pixel'][k]-v['pixel'][k])for k in (0,1))<=max(3,math.ceil(box['h']*h/rect['h']/2))]
  if available:
   b=min(available,key=lambda v:(sum((a['pixel'][k]-v['pixel'][k])**2 for k in (0,1)),v['pixel']))
   def lum(v):return (2126*v['rgb'][0]+7152*v['rgb'][1]+722*v['rgb'][2])/10000
   pairs.append({'glyph':a['pixel'],'support':b['pixel'],'contrast':abs(lum(a)-lum(b))})
 assert l['distinctGlyphPixels']==len(own)and l['distinctSupportPixels']==len(support)and l['contrastPairs']==pairs and l['contrastAtLeast24']==sum(x['contrast']>=24 for x in pairs)
 assert l['qualification']=='actual visible authored glyph mesh and nearby same-assembly support contrast, not text readability'
 return l['projectedPixelHeight']>=6 and len(own)>=2 and len(support)>=2 and l['contrastAtLeast24']>=2 and l['distinctCropColors']>2
summary={}
for case,req in required.items():
 p=root/('ts2-0703-'+case);browser=p/'browser'
 r=json.loads((browser/'result.json').read_text());assert r['case']==case and r['verified']and r['error']is None and r['visualFailures']==[],case
 runner=json.loads((p/'runner.json').read_text());assert runner['QA_CASE']==case and all(runner[k]==v for k,v in external.items())
 assert json.loads((browser/'browser.json').read_text())['revision']==external['GITHUB_SHA']
 i=json.loads((p/'inventory.json').read_text());assert i['case']==case and i['external']==external
 paths={str(x.relative_to(p))for x in p.rglob('*')if x.is_file()}-{'inventory.json'};assert paths==set(i['files'])
 for rel,v in i['files'].items():
  f=p/rel;assert not f.is_symlink()and f.stat().st_size==v['bytes']and sha(f.read_bytes())==v['sha256']
 for f in browser.rglob('*.json'):transport(json.loads(f.read_text()))
 groups=json.loads((browser/'groups.json').read_text());names=[g['group']for g in groups];assert len(names)==len(set(names))and names==r['groups'] and req|{'actual-native-requestfinished-and-body-outside-handler'}<=set(names),(case,req-set(names))
 gm={x['group']:x for x in groups}
 console=json.loads((browser/'console.json').read_text());assert dict(collections.Counter(x['type']for x in console))==r['consoleLevels'];assert not json.loads((browser/'page-errors.json').read_text())
 requests=json.loads((browser/'requests.json').read_text());responses=json.loads((browser/'responses.json').read_text());finished=json.loads((browser/'requestfinished.json').read_text());fail=json.loads((browser/'requestfailed.json').read_text());assert not fail
 assert len(requests)==r['requests']and len(responses)==r['responses']and len(finished)==r['finished']
 loc=json.loads((p/'actual-compiled-locator.json').read_text());base=next(x['url'].split('/simulations/')[0]for x in requests if '/simulations/equipment/07-03/simulator/'in x['url'])
 local=[x for x in requests if x['url'].startswith(base+'/')];res=[x for x in responses if x['url'].startswith(base+'/')];fin={x['id']:x for x in finished}
 assert len(local)==len(res)==len({x['id']for x in local})and {x['id']for x in local}=={x['id']for x in res}
 for x in res:
  assert x['status']==200 and x['nativeFinished']==fin[x['id']]and x['nativeFinished']['url']==x['url']and x['bodyBytes']>0 and 'bodyError'not in x
  assert x['sameDist']or case=='integrity'and x['url']==base+MODEL and x['bodyBytes']==1712920
 assert all(x['url'].startswith(base+'/')for x in requests if x['url'].startswith(('http://','https://')))
 assert gm['actual-native-requestfinished-and-body-outside-handler']['localRequests']==len(local)
 for source in [loc,loc['legacyOptics']]:assert any(x['url']==base+source['path']and x['bodySHA256']==source['sha256']and x['sameDist']for x in res)
 assert loc['legacyOptics']['path']!=loc['path'] or loc['legacyOptics']['sha256']==loc['sha256']
 utf8=json.loads((browser/'exact-utf8-mime-manifest.json').read_text());types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.json':'application/json','.md':'text/markdown'}
 assert utf8 and all(pathlib.PurePosixPath(k).suffix.lower()in types and v['contentType']==types[pathlib.PurePosixPath(k).suffix.lower()]+'; charset=utf-8' and re.fullmatch('[0-9a-f]{64}',v['sha256'])and v['bytes']>=0 for k,v in utf8.items())
 assert utf8[OPTICS.lstrip('/')]=={'bytes':14631,'sha256':OPTICS_SHA,'contentType':'text/javascript; charset=utf-8'}
 for g in groups:
  if g['group'].startswith('standard-http-'):
   path=g['path'].lstrip('/');path=path+'index.html'if g['path'].endswith('/')else path;v=utf8.get(path);assert g['utf8']==v
   if v:assert g['headers']['content-type'].lower()==v['contentType']and g['sha256']==v['sha256']and g['bytes']==v['bytes']
 for x in res:
  path=urllib.parse.unquote(urllib.parse.urlparse(x['url']).path).lstrip('/');path+=('index.html'if urllib.parse.urlparse(x['url']).path.endswith('/')else '')
  v=utf8.get(path);assert x.get('utf8')==v
  if v:assert x['headers']['content-type'].lower()==v['contentType']and x['bodySHA256']==v['sha256']and x['bodyBytes']==v['bytes']
 for req in local:http_headers(req,next(x for x in res if x['id']==req['id']))
 cls=json.loads((browser/'console-classification.json').read_text());assert cls['messages']==console and cls['byType']==r['consoleLevels'] and cls['categories']==[console_category(x)for x in console] and cls['byCategory']==dict(collections.Counter(cls['categories'])) and 'no warning-free claim'in cls['scope']
 network=json.loads((browser/'native-cdp-network.json').read_text());named=json.loads((browser/'named-source-native-receipts.json').read_text());assert named
 sourceDocs={(x['page'],x['document'])for x in local if x['url']==base+MODEL}
 assert {(x['page'],x['document'])for x in named}==sourceDocs
 for x in named:
  valid=not (case=='integrity'and any(v['path']==MODEL and v['sha256']!=MODEL_SHA for v in x['matched']))
  named_receipt(x,base,loc,network,requests,responses,fin,valid,browser)
 blob=json.loads((browser/'native-blob-receipts.json').read_text());download=json.loads((browser/'native-download-receipts.json').read_text())
 assert len({(x['page'],x['document'])for x in blob})==len(blob)
 assert sourceDocs<={(x['page'],x['document'])for x in blob}
 blobIDs=[]
 for b in blob:
  created=b['created'];assert len({x['url']for x in created})==len(created)
  mod=[x for x in created if x['type'] in ['text/javascript','application/javascript']]
  assert len(mod)<=1 and all(x['type']=='text/javascript' and x['origin']==base and x['url'].startswith('blob:'+base+'/') and x['sha256']==OPTICS_SHA and x['bytes']==x['size']==14631 and x['revokedAt'] is not None and x['revokedAt']>=x['at']for x in mod)
  assert all(x['origin']==base and x['url'].startswith('blob:'+base+'/') and x['bytes']==x['size'] and x['sha256'] for x in created)
  for x in b['requests']:
   req,resp,c=x['request'],x['response'],x['creation'];assert req in requests and resp in responses and c in created and req['page']==resp['page']==b['page'] and req['document']==resp['document']==b['document']and req['redirectedFrom'] is None and req['url']==resp['url']==c['url'] and resp['status']==200 and resp['nativeFinished']==fin[req['id']]and resp['bodyBytes']==c['bytes']and resp['bodySHA256']==c['sha256']and 'bodyError'not in resp
   assert (req['type']=='script')==(x['kind']=='solver-module') and ((c['type']=='text/javascript')==(x['kind']=='solver-module'));assert c['type']=='text/javascript' or c['type'].startswith('image/') or c['type']in ['application/octet-stream','application/json']
   f=browser/resp['bodyFile'];assert resp['bodyFile']=='native-bodies/'+resp['bodySHA256']+'.bin'and f.stat().st_size==resp['bodyBytes']and sha(f.read_bytes())==resp['bodySHA256'];blobIDs.append(req['id'])
  for x in mod:assert len([v for v in b['requests']if v['creation']==x and v['kind']=='solver-module'])==1
  for d in b['downloads']:
   assert d in download and d['page']==b['page']and d['document']==b['document']
   c=[x for x in created if x['url']==d['url']];assert len(c)==1 and c[0]['type']in ['application/octet-stream','application/json']and c[0]['sha256']==d['sha256']==sha((browser/d['file']).read_bytes()) and c[0]['bytes']==d['bytes']==(browser/d['file']).stat().st_size and c[0]['revokedAt'] is not None
 assert len(blobIDs)==len(set(blobIDs))and set(blobIDs)=={x['id']for x in requests if x['url'].startswith('blob:')} and len(download)==sum(len(x['downloads'])for x in blob)
 nativeOnly=json.loads((browser/'native-only-flush.json').read_text())
 if case in ['authority','lifecycle']:
  assert len(nativeOnly)==1;native_only_receipt(nativeOnly[0],case,requests,responses,fin,named,blob)
  assert gm['actual-native-only-flush-'+nativeOnly[0]['reason']]['receipt']==nativeOnly[0]
 else:assert nativeOnly==[]
 for src in json.loads((browser/'native-provenance.json').read_text()):
  source_evidence(src,valid=src['label']!='same-length-poison-direct',blob=src['label']!='same-length-poison-direct')
  assert (src['page'],src['document']) in sourceDocs
  b=next(x for x in blob if (x['page'],x['document'])==(src['page'],src['document']))
  for x in src['blobs']:
   if x.get('sha256')==OPTICS_SHA and x['type']=='text/javascript':assert len([v for v in b['requests']if v['kind']=='solver-module'and v['creation']==x])==1
 raws=json.loads((browser/'raws.json').read_text());assert len(raws)==r['raws']and raws
 if case=='early':
  for name in ['remove','clear-A','B-A']:
   x=gm['early-native-body-gate-'+name];m=next(v for v in x['before']['sources']if v['path']==MODEL)
   assert m['nativeResolved']and m['nativeSHA256']==MODEL_SHA and m['sameOriginalResponse']and m['waiting']and not m['delivered']and m['appDigestCalls']==[] and x['native']in named and x['native']['held'] and x['native']['label']=='early-held-'+name
   assert x['fontScope']=='native CSS/font readiness while exact source buffer held (not a source font await)' and x['fonts']['status']=='loaded'and x['fonts']['faces']and 'Twentieth Century'in x['fonts']['heading']and 'TeX Gyre Schola'in x['fonts']['body']
   for a in [x['before'],x['inert'],x['pending'],x['after']]:assert a['reads']==0 and a['writes']==[] and a['contexts']==0 and a['leases']==[] and a['draws']==0
   neutral(x['pending']);neutral(x['after']);assert x['lease']['acquired']and x['lease']['distinct']
   assert x['after']['raw']==x['peer']['rows'][-1]['rawAfter']
   source_evidence(x['after'],valid=True,blob=False)
   y=next(v for v in x['after']['sources']if v['path']==MODEL);assert y['releasedAt']>=y['nativeHashAt']and y['releasedAt']<=y['deliveredAt']<=y['appDigestCalls'][0]['at']
  blank=gm['early-benign-blank-native-peer-readonly'];assert blank['native']in named and blank['native']['held']and blank['native']['label']=='early-held-benign' and blank['fontScope']=='native CSS/font readiness while exact source buffer held (not a source font await)' and blank['fonts']['status']=='loaded'and blank['fonts']['faces']and 'Twentieth Century'in blank['fonts']['heading']and 'TeX Gyre Schola'in blank['fonts']['body'] and blank['peer']['distinct']and blank['peer']['acquired']and blank['before']['reads']==0 and blank['audit']['raw']is None and blank['audit']['dom']['authority']=='false'and blank['audit']['dom']['phase']=='tray'and not blank['audit']['writes']
  a=gm['initial-exact-station-read-denial']['audit'];neutral(a);assert a['reads']==1 and not a['writes']and not a['leases']
 elif case=='authority':
  for name in ['B-A','clear-A']:
   x=gm['captured-'+name];pre,mid,end=x['orderedEvent']
   assert [z['phase']for z in (pre,mid,end)]==['capture-before-source','capture-after-source','noncapture-after-theme']
   assert all(z['isTrusted']and z['eventPhase']==2 and z['currentTargetIsWindow']and z['targetIsWindow']and z['area']=='local'and z['raw']==pre['raw']and z['reads']==pre['reads']and z['writes']==0 and z['draws']==pre['draws']for z in (pre,mid,end))
   for z in (mid,end,x['final']):neutral(z)
   assert x['lease']['acquired']and x['lease']['distinct']and x['final']['reads']==len(x['final']['readTrace'])==pre['reads']and x['final']['draws']==pre['draws']and not x['final']['writes']
  x=gm['retired-native-theme-no-rearm'];a,b=x['before'],x['after'];neutral(b);assert a['raw']==b['raw']and a['reads']==b['reads']and a['draws']==b['draws']and a['writes']==b['writes']and a['timers']==b['timers']
  for row in x['pending']:assert row['cancel']and row['cancel']['sourceMatch']and row['deliveries']==0
  y=gm['healthy-deferred-theme-native-task'];assert y['before']['raw']==y['after']['raw']and not y['after']['writes'] and any(row['deliveries']==1 and row['after'] for row in y['timers'])
 elif case in ('shared','gl'):
  assert any(g.startswith('healthy-original-shared-')for g in names)
  x=gm['actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write'];b,a=x['callback']['before'],x['callback']['after'];assert x['callback']['error']is None and a['draws']==b['draws']and a['writes']==b['writes']and a['raw']==b['raw']and a['storageCount']==b['storageCount']
  neutral(a);assert len(set(map(tuple,x['pixels']['samplePixels'])))==1 and len(set(map(tuple,x['pixels']['priorPixels'])))>1
  if case=='gl':assert x['callback']['adversary']['actualLost']and a['nativeLoss']==b['nativeLoss']==0 and a['reads']==b['reads'] and x['quota']['next']=='QuotaExceededError';neutral(gm['true-native-restored-withdrawn']['audit'])
  else:assert a['reads']>b['reads']
 elif case=='consent':
  rct=json.loads((browser/'forensic-pre-repair.json').read_text())
  for n in ['before','afterDownload','preRepair']:
   a=rct[n];assert a['raw']is None and a['rawMalformed']==marker and a['units']==units and a['writes']==[]
  assert (browser/'downloads/forensic.utf16le').read_bytes()==b''.join(x.to_bytes(2,'little')for x in units)
  assert [x['name']for x in raws if x['kind']=='corrupt']==['corrupt-original','corrupt-after-download','corrupt-before-repair']
  for path in browser.glob('file-*.json'):
   a=json.loads(path.read_text());assert (browser/a['input']).stat().st_size==a['bytes'] and sha((browser/a['input']).read_bytes())==a['sha256']
   assert [x['type']for x in a['native']]==['input','change']and all(x['trusted']and x['sha256']==a['sha256']for x in a['native'])
   assert len(a['app'])==1 and a['app'][0]['fileIdentity']==a['native'][0]['fileIdentity']==a['native'][1]['fileIdentity']
 elif case=='visual':
  m=gm['source-native-optical-and-motion'];ret=gm['native-same-original-ruler-return'];assert m['seat']['uuid']==ret['returned']['uuid']==ret['final']['ruler']['uuid']
  metric=gm['native-source-index-focus-stage-metric']['receipt'];f0,f1,f2=(metric[k]for k in ['focusBaseline','focusPlus','focusRestored']);s0,sx,s1,sy,s2=(metric[k]for k in ['stageBaseline','stageXPlus','stageXRestored','stageYPlus','stageYRestored'])
  assert abs(f1['focus'][13]-f0['focus'][13]-.5e-6)<1e-12 and f0==f2
  assert abs(sx['carrier'][12]-s0['carrier'][12]+10e-6)<1e-12 and abs(sx['ruler'][12]-s0['ruler'][12]+10e-6)<1e-12 and s0==s1
  assert abs(sy['carrier'][14]-s1['carrier'][14]-10e-6)<1e-12 and abs(sy['ruler'][14]-s1['ruler'][14]-10e-6)<1e-12 and s1==s2
  o0,o1=metric['indexBefore'],metric['indexAfter'];assert o0['turret']!=o1['turret']and o0['ruler']==o1['ruler']
  for g in groups:
   if g['group'].startswith('actual-native-source-'):
    z=g['receipt'];assert len(z['actual'])==1 and [e['type']for e in z['event']]==['pointerdown','pointerup'] and all(e['trusted']for e in z['event']) and z['event'][0]['pointerId'] is not None and z['event'][0]['pointerId']==z['event'][1]['pointerId'] and z['actual'][0]['hit']['uuid']==z['planned']['uuid'] and z['actual'][0]['hit']['action']==z['planned']['action']
    if z['planned']['action']=='transfer':assert z['planned']['rulerHit']
   if g['group'].startswith('actual-fixed-metric-'):
    z=g['receipt'];assert z['metric']['ruler']['uuid']==m['seat']['uuid'] and not z['metric']['alternateVisible']
    source_backing_receipt(z['metric'],browser)
    for name in z['labels']:label_receipt(z,name,browser)
  for pose in ['whole','holder','turret','focus','stage','camera','tray']:
   light=gm['actual-fixed-metric-light-'+pose]['receipt'];dark=gm['actual-fixed-metric-dark-'+pose]['receipt']
   assert light['metric']['camera']==dark['metric']['camera']and light['metric']['ruler']==dark['metric']['ruler']and light['metric']['bitmap']==dark['metric']['bitmap']
   assert light['backdrop']['css']!=dark['backdrop']['css']
  macros=[]
  for theme in ['light','dark']:
   fixed=gm['actual-fixed-metric-'+theme+'-holder']['receipt']
   orig=gm['actual-original-ruler-label-scale-'+theme];assert orig['scope']=='original fixed view; not claimed readable; separate explicit zoom macro'
   for x,n in zip(orig['original'],['holder','tray']):
    z=gm['actual-fixed-metric-'+theme+'-'+n]['receipt'];l=z['labels'].get('StageMicrometer_identifier')
    assert x['pose']==n and x['projectedPixelHeight']==(l['projectedPixelHeight']if l else None)and x['originalQualified']==bool(l and label_receipt(z,'StageMicrometer_identifier',browser))
   head=gm['actual-fixed-metric-'+theme+'-camera']['receipt'];assert 'Head_identification'in head['labels']and label_receipt(head,'Head_identification',browser)
   q=gm['actual-supplemental-native-wheel-'+theme]['receipt'];wheel_receipt(q,fixed,loc);source_backing_receipt(q['metric'],browser)
   assert 'StageMicrometer_identifier'in q['labels']and label_receipt(q,'StageMicrometer_identifier',browser)
   for k in q['labels']:label_receipt(q,k,browser)
   macros.append(q['metric'])
  assert all(macros[0][k]==macros[1][k]for k in ['camera','ruler','bitmap','pose','sourceBacking'])
 elif case=='normal':
  a=gm['actual-matched-10-20-raster-report'];report=json.loads((browser/a['report']['file']).read_text());assert report['sameInputs']and report['authoredPitchUm']==10 and report['sourceGLB']==MODEL_SHA and report['sourceOptics']==OPTICS_SHA
  assert [x['sha256']for x in a['raster']]==[x['pixelSHA256']for x in report['measurements']]
  assert all(abs(x['metadata']['measurement']['pitchUm']-10)<=x['nominalOnePixelToleranceUm']for x in report['measurements'])
 elif case=='narrow':
  for mode in ['light','dark']:
   a=json.loads((browser/('narrow-'+mode+'-preassert.json')).read_text())
   for row in [a['audit'],a['afterScreenshot']]:
    d=row['dom']['scroll'];assert d['root']==d['client']and d['body']<=d['client']and d['x']==d['documentX']==0
 elif case=='lifecycle':
  a=gm['native-pagehide-and-exact-reentry']['events'];assert a['before']and a['after'];neutral(a['after'][-1]);assert a['after'][-1]['target']in ['Window','Document']and a['after'][-1]['trusted']
  b=gm['native-pending-offer-pagehide-no-observed-delivery'];assert b['successor']['acquired']and b['successor']['distinct']and not any(x['kind']=='delivery'for x in b['events']['lease'])
 assert (p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes() and sha((p/'node22-seeds.json').read_bytes())=='5c5f934bd52266dbee4410dc9a1c181ed58004fb60870d988bbad9338ccdf363'
 assert (p/'actual-node22.json').read_bytes()==(p/'actual-node24.json').read_bytes()
 for n in ['node22-tests.log','node24-tests.log']:
  t=(p/n).read_text();assert '# pass 42'in t and '# fail 0'in t
 imgs=json.loads((browser/'images.json').read_text());assert len(imgs)==r['images']
 for row in imgs:
  f=browser/row['path'];assert sha(f.read_bytes())==row['sha256']and list(Image.open(f).size)==row['size']
 summary[case]={'groups':len(groups),'raws':len(raws),'images':len(imgs),'localRequests':len(local),'inventorySHA256':sha((p/'inventory.json').read_bytes()),'postDualSHA256':sha((p/'actual-node22.json').read_bytes()),'consoleLevels':r['consoleLevels']}
assert len(list(root.glob('ts2-0703-*')))==len(required)
print(json.dumps({'verified':True,'external':external,'distinctCases':summary,'scope':'Actual software browser standard-dist; CDP geometry only; physical microscope/optical calibration/Palace XR/Quest not tested'},indent=2))
