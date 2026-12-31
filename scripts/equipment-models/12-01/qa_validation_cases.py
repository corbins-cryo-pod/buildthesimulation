"""Strict independent retained actual case, native ownership, geometry, source text and mathematical replay."""
import json,math,hashlib,types,base64
from PIL import Image
from qa_glyphs import glyph_proof
from qa_scroll import verify_scroll,spill,verify_alignment_scope,check_scope,scope_chain
from qa_geometry import run_geometry,pixel_support,replay_raw,assert_nodes,geometry_payload
SHA=lambda b:hashlib.sha256(b).hexdigest();read=lambda p:json.loads(p.read_text())
KEY='bts.12-01.inert-stereo-journal.v1';UNITS=[65,0,55296,66,56320,13,10];MARKER={'encoding':'UTF16LE-code-units','units':UNITS}
VIEWS=['whole','front','rear','side','top'];MACROS=['oculars','controls','ruler','focus']
REQUIRED={
 'normal':['native-absent-initial-ideal-grid',*['native-finite-zoom-'+str(i)for i in range(1,5)],'native-synthetic-select-refused-genuine-cycle','native-original-inert-center-pair','native-logged-reset','native-exact-reload-and-exclusive-authority'],
 'early':['early-native-preflight-exact-body-'+k for k in ['remove','clear-A','B-A']]+['early-benign-blank-native-peer-readonly','initial-exact-read-denial-before-source','initial-exact-accessor-denial-before-source'],
 'authority':['captured-B-A','captured-clear-A','healthy-deferred-theme-native-task','retired-native-theme-no-rearm','foreign-session-synthetic-inert'],
 'shared':['actual-original-shared-stale-before-getter'],
 'consent':['untrusted-buffer-inert',*['invalid-before-consent-'+str(i)for i in range(4)],'actual-trusted-file-affirm','actual-same-byte-valid-import-affirm','actual-stale-open-consent-withdraw','actual-deferred-file-stale','exact-UTF16-forensic-repair','actual-cap159-160-seal-reserve','actual-origin-quota-no-commit'],
 'gl':['synthetic-loss-inert-native-healthy','true-pre-event-and-native-loss-no-write','true-native-restored-withdrawn'],
 'visual':['matched-common-metric-'+t+'-'+a+'-'+v for t in ['light','dark']for a in ['direct','history']for v in VIEWS],
 'macros':['native-macro-'+t+'-'+a+'-'+v for t in ['light','dark']for a in ['direct','history']for v in MACROS],
 'pointer':['native-original-'+x for x in ['zoom','oculars','ruler','focus-passive','history-passive']]+['native-untrusted-canvas-and-document-inert','native-view-ABA-retired','native-resize-ABA-retired'],
 'pinch':['native-touch-'+x for x in ['single','compatible','pinch','pinch-ABA','document-or-root-terminal']],
 'wheel':['native-right-source-refusal','native-middle-source-refusal','native-got-release-lost-before-up','native-mixed-mask-ABA-retired','native-unheld-post-terminal-inert','genuine-wheel-Control-and-untrusted-refusal'],
 'narrow':[n for w in [320,390,768,1000]for t in ['light','dark']for n in [*['native-narrow-chart-'+str(w)+'-'+t+'-'+str(i)for i in range(5)],'native-narrow-footer-'+str(w)+'-'+t,'native-narrow-body-'+str(w)+'-'+t]]+['native-chart-owned-point-left','native-chart-owned-point-right','native-chart-synthetic-refused'],
 'integrity':['one-exact-direct-source-and-solver-Blob','same-length-poison-fail-closed'],
 'lifecycle':['native-pagehide-and-exact-reentry','native-pending-offer-pagehide-no-observed-delivery']}
NARROW_WIDTHS={'narrow_320':320,'narrow_390':390,'narrow_768':768,'narrow_1000':1000}
NARROW_ORIGINAL=tuple(REQUIRED.pop('narrow'))
for case,w in NARROW_WIDTHS.items():
 REQUIRED[case]=[n for t in ['light','dark']for n in [*['native-narrow-chart-'+str(w)+'-'+t+'-'+str(i)for i in range(5)],'native-narrow-footer-'+str(w)+'-'+t,'native-narrow-body-'+str(w)+'-'+t]]+(['native-chart-owned-point-left','native-chart-owned-point-right','native-chart-synthetic-refused']if w==390 else [])
assert sorted(n for c in NARROW_WIDTHS for n in REQUIRED[c])==sorted(NARROW_ORIGINAL) and len(set(NARROW_ORIGINAL))==len(NARROW_ORIGINAL)==59
EXPECTED_DOCUMENTS={k:{('page-'+str(i+1),1)for i in range(n)}for k,n in {'early':6,'authority':3,'shared':1,'consent':6,'gl':2,'visual':1,'macros':1,'pointer':1,'pinch':1,'wheel':1,'narrow_320':1,'narrow_390':1,'narrow_768':1,'narrow_1000':1,'integrity':2}.items()}
EXPECTED_DOCUMENTS['normal']={('page-1',1),('page-1',2)};EXPECTED_DOCUMENTS['lifecycle']={('page-1',1),('page-1',2),('page-1',3),('page-2',1),('page-2',2)}
def typed(a,b):
 if type(a)is not type(b):return False
 if type(a)is dict:return set(a)==set(b)and all(typed(a[k],b[k])for k in a)
 if type(a)is list:return len(a)==len(b)and all(typed(x,y)for x,y in zip(a,b))
 return a==b
def finite(x):return type(x)in(int,float)and math.isfinite(x)and x>=0
def integer(x):return type(x)is int and 0<=x<=9007199254740991
def neutral(a):
 d=a['dom'];assert d['authority']==d['graphics']=='false'and d['phase']=='unknown'and d['asset']is d['view']is None and d['dialog']is False and all(v=='—'for v in d['values'].values())
 for k in ['canvas','chart']:assert d[k]['hidden']is True and d[k]['display']=='none'and d[k]['aria']=='true'and d[k]['ready']is None
 assert all(x['disabled']is True for x in d['controls'])and not any(x['isCanvas']for x in d['owner'])and all(x['visible']is False and not x['children']for x in d['diagrams'])
def identity(a):return(a['url'],a['timeOrigin'],a['page'],a['document'])
def stable(a,b):assert identity(a)==identity(b)and a['raw']==b['raw']and typed(a['writes'],b['writes'])and a['dom']['authority']==b['dom']['authority']=='true' and a['dom']['graphics']==b['dom']['graphics']=='true'
def transition(a,b,action,value=None):
 assert identity(a)==identity(b)and a['dom']['authority']==b['dom']['authority']=='true'and a['dom']['graphics']==b['dom']['graphics']=='true'
 old=[]if a['raw'] is None else json.loads(a['raw'])['events'];r=json.loads(b['raw']);assert typed(r['events'],old+[{'action':action,'value':value}])and len(b['writes'])==len(a['writes'])+1 and typed(b['writes'][:len(a['writes'])],a['writes']) and b['writes'][-1]['raw']==b['raw']and b['writes'][-1]['error']is None
def actual_file(b,x):
 d=(b/x['file']).read_bytes();assert len(d)==x['bytes']and SHA(d)==x['sha256'];return d
def native_file(b,r):
 d=(b/r['input']).read_bytes();assert(len(d),SHA(d))==(r['bytes'],r['sha256']) and len(r['native'])==2 and len(r['app'])==1 and len(r['clicks'])==1
 a,z=r['native'];app=r['app'][0];e=r['clicks'][0];assert [a['type'],z['type']]==['input','change']and a['trusted']is z['trusted']is e['trusted']is True and a['sha256']==z['sha256']==app['sha256']==r['sha256']and a['bytes']==z['bytes']==app['bytes']==r['bytes']and a['fileIdentity']==z['fileIdentity']==app['fileIdentity'] and e['target']==e['id']=='v12-file' and e['targetIsOriginalAction']is e['ownerDocument']is e['currentWindow']is True and e['at']<=a['at']<=z['at']<=app['at']
 return d
def math_compare(a,b):
 if type(b)is dict:assert type(a)is dict and set(a)==set(b);[math_compare(a[k],v)for k,v in b.items()]
 elif type(b)is list:assert type(a)is list and len(a)==len(b);[math_compare(x,y)for x,y in zip(a,b)]
 elif type(b)is float:assert type(a)in(int,float)and math.isfinite(a)and abs(a-b)<=1e-8
 else:assert type(a)is type(b) and a==b
def diagnostic(b,a,r):
 d=json.loads(actual_file(b,r));assert d['authoritative']is False and d['sourceRuntimeOnly']is True;math_compare(d,replay_raw(a['raw'])['diagnostic'])
def audit_source(a):
 d=a['dom'];return {**{k:d[k]for k in ['authority','phase','graphics','status','values','asset','view','controls','card','dialog','theme']},'canvas':{k:d['canvas'][k]for k in ['hidden','aria','ready','bitmap']},'diagrams':[{k:x[k]for k in ['id','visible','viewBox','owner','children']}for x in d['diagrams']]}
def align_audit(x,a,after=None):
 if x['alignment'] is None:return
 pre,post=x['alignment']['before'],x['alignment']['after'];doc=x['documentBefore']
 for z,at,k in [(pre,a,'before'),(post,after or a,'after')]:
  frame=at.get('frameCustody');assert typed(z['raw'],at['raw'])and typed(z.get('rawMalformed'),at.get('rawMalformed')) and typed(z['source'],audit_source(at))
  if 'url'in at:assert typed(at['url'],doc['url'])and typed(at['timeOrigin'],doc['timeOrigin'])and typed(at['page'],doc['page'])and typed(at['document'],doc['document'])
  else:assert frame and frame['documentURL']==doc['url']and typed(frame['timeOrigin'],doc['timeOrigin'])
  writes=at['writes'];assert typed(z['writes'],writes)if type(writes)is list else type(writes)is int and writes==len(z['writes'])
  if 'leases'in at:assert typed(z['leases'],at['leases'])
  clock=at.get('observedTime',at.get('at'));assert finite(clock)
  if k=='before':assert clock<=z['at'] and at['reads']<=z['reads'] and at['draws']<=z['draws']
  elif after is not None:assert z['at']<=clock and z['reads']<=at['reads'] and z['draws']<=at['draws']
  if z['source']['authority']=='true':
   assert frame and all(typed(frame[k],z['frame'][k])for k in ['documentURL','timeOrigin','sceneUUID','cameraUUID','sourceRoot','direct','history','asset','view','theme','authority','phase'])
   if frame['ordinal']==z['frame']['ordinal']:assert typed(frame,z['frame'])
   elif k=='before' or after is None:assert frame['ordinal']<z['frame']['ordinal'] and frame['returnedAt']<=z['frame']['startedAt']
   else:assert z['frame']['ordinal']<frame['ordinal'] and z['frame']['returnedAt']<=frame['startedAt']
  else:assert z['frame']is None and z['locks']['held']==[]
def image_verify(b,x,before=None,after=None):
 f=b/x['path'];v=b/x['viewportPath'];assert SHA(f.read_bytes())==x['sha256']and SHA(v.read_bytes())==x['viewportSHA'];im=Image.open(f);native=Image.open(v)
 im.load();native.load();assert im.format==native.format=='PNG'and typed(list(im.size),x['size'])and native.size==(x['viewport']['width'],x['viewport']['height'])and typed(x['viewport'],x['afterViewport'])and typed(x['documentBefore'],x['documentAfter'])
 if x['selector']:
  r=x['box'];w=x['viewport'];assert typed(r,x['postBox'])and set(r)=={'x','y','width','height'}and all(finite(z)for z in r.values())and r['width']>0 and r['height']>0 and r['x']+r['width']<=w['client']and r['y']+r['height']<=w['height']and w['dpr']==1 and w['scrollX']==0
  clip=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['width']),math.ceil(r['y']+r['height'])];assert typed(x['clip'],clip) and im.size==(clip[2]-clip[0],clip[3]-clip[1]) and im.convert('RGB').tobytes()==native.convert('RGB').crop(clip).tobytes()
 else:assert f.read_bytes()==v.read_bytes()and x['clip']is None
 if x['alignment']is not None:
  assert x['alignmentPath']=='scroll-alignments/'+x['path'].split('/')[-1].removesuffix('.png')+'.json'and x['viewportPath']==x['path'].removesuffix('.png')+'-viewport.png'
  verify_scroll(x['alignment'],x['selector'],x['initialBox'],x['initialViewport'],x['box'],x['viewport']);assert read(b/x['alignmentPath'])=={'receipt':x['alignment'],'owner':x['alignmentOwner']}and x['alignmentOwner']['page']==x['documentBefore']['page']and x['alignmentOwner']['document']==x['documentBefore']['document']and x['alignmentOwner']['hostBefore']<=x['alignmentOwner']['hostAfter'];verify_alignment_scope(x['alignment'],x['documentBefore'],x['alignmentOwner'],x['initialScope'],x['alignedScope'],x['finalScope'])
  assert before is not None,'Aligned screenshot must join independent retained case audit';align_audit(x,before,after)
 else:assert x['alignmentPath']is x['alignmentOwner']is None and typed(x['initialBox'],x['box'])and typed(x['initialViewport'],x['viewport'])and not spill(x['selector'],x['initialBox'],x['initialViewport'])
 assert typed(x['glyphBefore'],x['glyphAfter']);return im
def expected_images(G,case):
 # Exact case-owned image roster and external retained audit anchors, not self-declared image fields.
 expected={}
 def add(name,shot,before,after=None,explicit=False):
  path='images/'+name+'.png';assert shot['path']==path and shot['viewportPath']=='images/'+name+'-viewport.png' and typed(shot['anchor'],before if explicit else None)
  entry=(shot,before,after)
  if path in expected:assert typed(list(expected[path]),list(entry))
  else:expected[path]=entry
 def pixels(name,priorName,z,priorAudit):
  add(name,z['image'],z['audit']);add(priorName,z['prior'],priorAudit,explicit=True)
 if case=='early':
  for name in ['remove','clear-A','B-A']:
   z=G['early-native-preflight-exact-body-'+name];add('early-'+name,z['image'],z['after'],explicit=True)
 elif case=='authority':
  for name in ['B-A','clear-A']:
   z=G['captured-'+name];pixels(name+'-neutral',name+'-prior',z['pixels'],z['priorAudit'])
  z=G['retired-native-theme-no-rearm'];pixels('retired-theme-neutral','clear-A-prior',z['pixels'],G['captured-clear-A']['priorAudit'])
 elif case in ['shared','gl']:
  keys=[k for k in G if k.startswith('healthy-original-shared-')];assert len(keys)==(1 if case=='shared'else 2)
  z=G['actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write']
  pixels('shared-neutral'if case=='shared'else'GL-neutral','shared-prior'if case=='shared'else'GL-before',z['pixels'],G[keys[-1]]['callback']['after'])
 elif case=='consent':
  z=G['actual-stale-open-consent-withdraw'];pixels('consent-stale-neutral','consent-before',z['pixels'],z['priorAudit'])
 elif (case in ['visual','macros'] or case in NARROW_WIDTHS):
  for name in REQUIRED[case]:
   z=G[name]
   if 'pixels'in z and 'pre'in z:
    prefix='matched-common-metric-' if case=='visual'else 'native-macro-'if case=='macros'else'native-'
    assert name.startswith(prefix);add(name.removeprefix(prefix),z['shot'],z['before'],z['after'])
   elif name.startswith('native-narrow-chart-'):
    assert len(z['charts'])==2
    for c,side in zip(z['charts'],['left','right']):add('narrow-'+name.removeprefix('native-narrow-chart-')+'-'+side,c['shot'],z['before'],z['after'])
   elif name.startswith('native-narrow-footer-'):
    assert [x['selector']for x in z['footers']]==['#scope-footer','#rights-footer']
    for c in z['footers']:add(name.removeprefix('native-')+'-'+c['selector'][1:],c['shot'],z['before'],z['after'])
 return expected
def verify_image_roster(b,G,case,images):
 expected=expected_images(G,case);assert len(images)==len(expected)and len({x['path']for x in images})==len(images) and set(x['path']for x in images)==set(expected)
 aligned=set()
 for image in images:
  shot,before,after=expected[image['path']];assert typed(image,shot);image_verify(b,image,before,after)
  if image['alignment']is not None:aligned.add(image['alignmentPath'])
 assert aligned=={str(p.relative_to(b))for p in (b/'scroll-alignments').glob('*.json')}
 return len(images)
def neutral_pixels(b,z):
 im=image_verify(b,z['image'],z['audit']).convert('RGB');prior=image_verify(b,z['prior'],z['prior']['anchor']).convert('RGB');W,H=prior.size;assert [list(prior.getpixel((int(x*W),int(y*H))))for x in [.2,.35,.5,.65,.8]for y in [.2,.35,.5,.65,.8]]==z['priorPixels'];w,h=im.size;p=[list(im.getpixel((int(x*w),int(y*h))))for x in [.2,.35,.5,.65,.8]for y in [.2,.35,.5,.65,.8]]
 assert p==z['samplePixels']and len(set(map(tuple,p)))==1 and len(set(map(tuple,z['priorPixels'])))>1
def case_records(b,G,case,seed):
 A,B,C=[seed['records'][k]for k in ['finite-zoom-1','point','boundary']]
 if case=='normal':
  a=G['native-absent-initial-ideal-grid']['audit'];assert a['raw']is None and a['writes']==[]
  for i in range(1,5):
   z=G['native-finite-zoom-'+str(i)];c=z['audit'];transition(a,c,'select',i);assert actual_file(b,z['journal'])==c['raw'].encode();diagnostic(b,c,z['report']);a=c
  z=G['native-synthetic-select-refused-genuine-cycle'];assert z['before']['raw']==a['raw'];stable(z['before'],z['synthetic']);transition(z['synthetic'],z['audit'],'cycle');diagnostic(b,z['audit'],z['report'])
  a=z['audit'];z=G['native-original-inert-center-pair'];transition(a,z['center'],'center');transition(z['center'],z['audit'],'view');diagnostic(b,z['audit'],z['report']);a=z['audit'];z=G['native-logged-reset'];transition(a,z['audit'],'reset');assert actual_file(b,z['journal'])==z['audit']['raw'].encode()
  r=G['native-exact-reload-and-exclusive-authority'];assert r['before']['raw']==r['after']['raw']==z['audit']['raw']and not r['after']['writes']and r['after']['document']==r['before']['document']+1
 elif case=='early':
  for name,expected in [('remove',None),('clear-A',A),('B-A',A)]:
   z=G['early-native-preflight-exact-body-'+name];a,p,f=z['before'],z['pending'],z['after'];neutral(p);neutral(f);assert z['native']['mainReceipt']['completedAt']<=z['native']['completedAt']<=z['peerSetupStartedAt']<=z['peerStartedAt']<=z['peerFinishedAt']and a['raw']==A and p['raw']==f['raw']==expected and z['peer']['distinct']is True and z['peer']['rows'][-1]['rawAfter']==expected and z['lease']['distinct']is z['lease']['acquired']is True
   m=f['sources'][0];assert p['reads']==f['reads']==z['inert']['reads']and not p['writes']and not f['writes']and not f['leases']and f['contexts']==f['draws']==0 and m['sameNativeBuffer']is True and m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt']and not m['appDigestCalls']and 'appDigestHex'not in m and not f['blobs']
   assert any(e['isTrusted']is True and e['area']=='local'and e['key']in [KEY,None]for e in p['storageEvents']);assert typed(z['image']['anchor'],f);image_verify(b,z['image'],f)
   if z['image']['alignment']is not None:
    for scope in [z['image']['alignment']['before'],z['image']['alignment']['after']]:assert typed(scope['raw'],expected) and scope['reads']==f['reads'] and scope['draws']==0 and scope['writes']==scope['leases']==[] and scope['nativeLost']is None and scope['frame']is None and scope['source']['phase']=='unknown'and scope['locks']=={'held':[],'pending':[]}
  for mode in ['read','accessor']:
   z=G['initial-exact-'+mode+'-denial-before-source'];a=z['audit'];f=z['final'];neutral(a);neutral(f);assert a['raw']==f['raw']==A and not a['sources']and not f['sources']and not a['writes']and not a['leases']and a['attachment']=={'count':0,'contextCount':0}and a['contexts']==a['draws']==0 and z['native']['denied']is True and not z['native']['matched']and z['lease']['acquired']is True and a['reads']==f['reads']==(1 if mode=='read'else 0)
  z=G['early-benign-blank-native-peer-readonly'];assert z['native']['completedAt']<=z['peerSetupStartedAt']<=z['peerStartedAt']<=z['peerFinishedAt']and z['peer']['distinct']is z['peer']['acquired']is True and z['before']['raw']is z['audit']['raw']is None and z['audit']['dom']['authority']=='false'and not z['audit']['writes']
 elif case=='authority':
  for name in ['B-A','clear-A']:
   z=G['captured-'+name];rows=z['orderedEvent'];pre=rows[0];assert [e['phase']for e in rows]==['capture-before-source','capture-after-source','noncapture-after-theme']and all(e['isTrusted']is e['targetIsWindow']is e['currentTargetIsWindow']is True and e['eventPhase']==2 and e['area']=='local'and e['raw']==A and e['reads']==pre['reads']and e['draws']==pre['draws']and e['writes']==0 for e in rows)
   for e in rows[1:]:neutral(e)
   f=z['final'];neutral(f);assert f['raw']==A and f['reads']==pre['reads']and f['draws']==pre['draws']and not f['writes']and z['lease']['distinct']is z['lease']['acquired']is True;neutral_pixels(b,z['pixels']);assert typed(z['pixels']['prior']['anchor'],z['priorAudit']);assert z['pixels']['audit']['raw']==f['raw'] and z['pixels']['audit']['reads']==f['reads'] and z['pixels']['audit']['draws']==f['draws'] and identity(z['pixels']['audit'])==identity(f)
  z=G['retired-native-theme-no-rearm'];neutral(z['before']);neutral(z['after']);assert all(typed(z['before'][k],z['after'][k])for k in ['reads','draws','writes','raw','timers']);neutral_pixels(b,z['pixels']);assert identity(z['pixels']['audit'])==identity(z['after'])and z['pixels']['audit']['raw']==z['after']['raw']
  z=G['healthy-deferred-theme-native-task'];assert z['before']['raw']==z['after']['raw']and z['after']['dom']['authority']=='true'and any(t['deliveries']==1 and t['after']and t['error']is None for t in z['timers'])
  z=G['foreign-session-synthetic-inert']['audit'];assert z['raw']==A and not z['writes']and z['dom']['authority']=='true'
 elif case in ['shared','gl']:
  z=G['actual-original-shared-stale-before-getter'if case=='shared'else'true-pre-event-and-native-loss-no-write'];c=z['callback'];a,f=c['before'],c['after'];assert a['dom']['authority']=='true'and c['error']is None and a['draws']==f['draws']and a['writes']==f['writes']and a['storageCount']==f['storageCount']and a['raw']==f['raw'];neutral(f);neutral_pixels(b,z['pixels']);hs=[x['callback']['after']for k,x in G.items()if k.startswith('healthy-original-shared-')];assert hs and typed(z['pixels']['prior']['anchor'],hs[-1]);assert f['frameCustody'] and z['pixels']['audit']['raw']==f['raw']and z['pixels']['audit']['timeOrigin']==f['frameCustody']['timeOrigin']
  if case=='shared':assert f['reads']>a['reads']and c['adversary']['peer']['rows'][0]['rawAfter']==B;neutral(z['after'])
  else:
   assert a['reads']==f['reads']and a['nativeLoss']==f['nativeLoss']==0 and c['adversary']['actualLost']is True and z['quota']['next']=='QuotaExceededError';neutral(z['audit']);rest=G['true-native-restored-withdrawn']['audit'];neutral(rest);assert rest['dom']['contextLost']is False and rest['raw']==A and not rest['writes']and any(e['trusted']is True and e['type']=='webglcontextrestored'for e in rest['events'])
   sy=G['synthetic-loss-inert-native-healthy']['audit'];assert sy['raw']==A and not sy['writes']and sy['dom']['authority']=='true'and sy['dom']['contextLost']is False
 elif case=='consent':
  for i in range(4):
   z=G['invalid-before-consent-'+str(i)];native_file(b,z['file']);assert z['audit']['raw']==A and not z['audit']['writes']and z['audit']['dom']['dialog']is False
  z=G['actual-trusted-file-affirm'];assert native_file(b,z['file'])==B.encode()and z['audit']['raw']==B and len(z['audit']['writes'])==1 and any(e['trusted']is True and e['id']=='v12-affirm'for e in z['audit']['events'])
  z=G['actual-same-byte-valid-import-affirm'];assert native_file(b,z['file'])==B.encode()and z['before']['raw']==z['consent']['raw']==z['after']['raw']==B and z['consent']['dom']['dialog']is True and z['consent']['writes']==z['before']['writes']and len(z['after']['writes'])==len(z['before']['writes'])+1 and z['after']['dom']['dialog']is False
  for k in ['actual-stale-open-consent-withdraw','actual-deferred-file-stale']:
   z=G[k];assert native_file(b,z['file'])==B.encode();neutral(z['audit']);assert z['audit']['raw']==C and not z['audit']['writes']
   if k=='actual-stale-open-consent-withdraw':neutral_pixels(b,z['pixels']);assert typed(z['pixels']['prior']['anchor'],z['priorAudit']) and identity(z['pixels']['audit'])==identity(z['audit']) and z['pixels']['audit']['raw']==C
  f=read(b/'forensic-pre-repair.json');assert actual_file(b,f['exactDownload'])==b''.join(i.to_bytes(2,'little')for i in UNITS)
  for k in ['before','afterDownload','preRepair']:assert f[k]['raw']is None and f[k]['rawMalformed']==MARKER and f[k]['units']==UNITS and not f[k]['writes']
  z=G['exact-UTF16-forensic-repair']['audit'];assert z['raw']==seed['records']['blank']and len(z['writes'])==1;z=G['actual-cap159-160-seal-reserve']['audit'];assert z['raw']==seed['records']['terminal']and len(z['writes'])==1
  z=G['actual-origin-quota-no-commit'];assert z['quota']['next']=='QuotaExceededError'and z['audit']['raw']==A and z['audit']['writes'][-1]['error']=='QuotaExceededError'
  z=G['untrusted-buffer-inert']['audit'];assert z['raw']==A and not z['writes']and not any(x['trusted']for x in z['fileEvents']if x['name']=='synthetic.json')
 elif case=='integrity':
  z=G['same-length-poison-fail-closed'];a=z['audit'];neutral(a);assert z['held']['mainReceipt']['completedAt']<=z['held']['completedAt']<=z['releasedStartedAt']<=z['releasedFinishedAt']and a['raw']==A==G['one-exact-direct-source-and-solver-Blob']['audit']['raw']and not a['writes']and not a['leases']and a['contexts']==a['draws']==0 and a['attachment']=={'count':0,'contextCount':0}and z['lease']['distinct']is z['lease']['acquired']is True and not any(x['type']=='text/javascript'for x in z['evidence']['blobs'])
 elif case=='lifecycle':
  for k in ['native-pagehide-and-exact-reentry','native-pending-offer-pagehide-no-observed-delivery']:
   z=G[k];a=z['before'];x,y=z['events']['before'][-1],z['events']['after'][-1];assert x['trusted']is y['trusted']is x['currentWindow']is y['currentWindow']is True and x['target']==y['target'] in ['Window','Document']and x['targetTag']is y['targetTag']is None and x['ownerDocument']is y['ownerDocument']is False and (x['url'],x['timeOrigin'],x['raw'])==(y['url'],y['timeOrigin'],y['raw'])==(a['url'],a['timeOrigin'],a['raw'])and x['at']<=y['at']and not y['writes'];neutral(y)
   if 'audit'in z:assert z['audit']['raw']==a['raw']and z['audit']['document']==a['document']+2 and z['audit']['timeOrigin']>a['timeOrigin'] and not z['audit']['writes']
   else:assert z['successor']['distinct']is z['successor']['acquired']is True and not any(e['kind']=='delivery'for e in z['events']['lease'])
def verify_native_frames(b,G):
 paths={};frames={}
 def observed(f):
  k=(f['documentURL'],f['timeOrigin'],f['admitted']['ordinal']);assert k not in frames or typed(frames[k],f);frames[k]=f
 def walk(x):
  if isinstance(x,dict):
   if set(x)=={'file','replay'}and type(x['file'])is str and x['file'].startswith('geometry/'):
    p=x['file'];assert p not in paths or typed(paths[p],x['replay']);paths[p]=x['replay']
   if set(x)>={'frame','geometryBytes','currentRect','at','raw','draws'} and isinstance(x['frame'],dict):observed(x['frame'])
   if 'eventFrames'in x and 'events'in x and 'observedTime'in x:
    ids=set();prior=-1;identity_count=-1
    for e in x['events']:
     assert integer(e['nativeEventID'])and e['nativeEventID']not in ids and identity_count<e['nativeEventID'] and finite(e['at'])and finite(e['eventTime'])and e['eventTime']<=e['at']<=x['observedTime']and prior<=e['at'];ids.add(e['nativeEventID']);prior=e['at'];identity_count=e['nativeEventID']
     if e['frameID']is not None:
      assert integer(e['frameID']);z=x['eventFrames'][str(e['frameID'])];f=z['admitted'];assert f['ordinal']==e['frameID']and f['returnedAt']<=e['at']and z['documentURL']==e['url']and z['timeOrigin']==e['timeOrigin'];observed(z)
    for c in x['canvasEvents']:
     assert finite(x['observedTime'])and finite(c['at'])and finite(c['eventTime'])and c['eventTime']<=c['at']<=x['observedTime'] and typed(c['documentURL'],x['url']) and typed(c['timeOrigin'],x['timeOrigin'])
     matches=[e for e in x['events']if e['nativeEventID']==c['id']]
     if c['type']=='pointerleave'and not matches:continue # separate actually emitted canvas leave; global recorder may not emit it
     assert len(matches)==1;e=matches[0];assert c['type']==e['type']and c['trusted']is e['trusted']and c['pointerId']==e['pointerId']and c['pointerType']==e['pointerType']and c['primary']is e['primary']and c['button']==e['button']and c['buttons']==e['buttons']and c['eventTime']==e['eventTime']and c['frameID']==e['frameID']and e['at']<=c['at']<=x['observedTime']and c['documentURL']==e['url']and c['timeOrigin']==e['timeOrigin']
   for v in x.values():walk(v)
  elif isinstance(x,list):
   for v in x:walk(v)
 walk(list(G.values()));assert set(paths)=={str(p.relative_to(b))for p in (b/'geometry').glob('*.json')}
 assert {str(p.relative_to(b))for p in (b/'geometry-attempts').glob('*.json')}=={p.replace('geometry/','geometry-attempts/',1)for p in paths}
 for p,w in paths.items():
  r=read(b/p);assert typed(r['replay'],w);assert typed(run_geometry(r['request']),w);observed(r['request']['geometry']['frame'])
  import base64
  q=read(b/p.replace('geometry/','geometry-attempts/',1));g=r['request']['geometry'];a=q['audit'];f=g['frame']
  assert set(q)=={'audit','request','input','inputSHA256','status','returncode','stdoutBase64','stderrBase64'} and q['status']=='completed'and type(q['returncode'])is int and q['returncode']==0 and typed(q['request'],r['request']) and q['input']==geometry_payload(r['request'])and SHA(q['input'].encode())==q['inputSHA256'] and typed(json.loads(base64.b64decode(q['stdoutBase64'],validate=True)),w)
  base64.b64decode(q['stderrBase64'],validate=True)
  assert (a['url'],a['timeOrigin'])==(f['documentURL'],f['timeOrigin']) and typed(a['raw'],g['raw']) and len(a['writes'])==g['writes'] and a['draws']==g['draws'] and a['reads']==g['reads'] and a['dom']['authority']=='true' and a['dom']['graphics']=='true' and typed(a['frameCustody']['matte'],f['nativeMatte'])
  assert all(typed(a['frameCustody'][k],v)for k,v in {'sourceRoot':f['owner'],'cameraUUID':f['cameraUUID'],'sceneUUID':f['sceneUUID'],'ordinal':f['admitted']['ordinal']}.items())
  assert typed(a['dom']['asset'],r['request']['asset']) and typed(a['dom']['asset'],f['admitted']['asset']) and typed(a['dom']['view'],r['request']['view']) and typed(a['dom']['view'],f['admitted']['view']) and typed(a['dom']['theme'],f['admitted']['theme'])
 return len(paths)
def events(a,b):
 assert identity(a)==identity(b)and a['observedTime']<=b['observedTime']and a['hostObservedAt']<=b['hostObservedAt']and typed(b['events'][:len(a['events'])],a['events'])and typed(b['canvasEvents'][:len(a['canvasEvents'])],a['canvasEvents'])
 for k,v in a['eventFrames'].items():assert typed(v,b['eventFrames'][k])
 rows=b['events'][len(a['events']):];last=a['observedTime'];old=max([e['nativeEventID']for e in a['events']]or[0])
 for e in rows:assert type(e['trusted'])is bool and e['currentWindow']is True and e['timeOrigin']==a['timeOrigin']and e['url']==a['url']and integer(e['nativeEventID'])and e['nativeEventID']>old and finite(e['at'])and last<=e['at']<=b['observedTime'];last=e['at'];old=e['nativeEventID']
 return rows
def native_event(a,e,kind,modality,canvas=True):
 assert e['type']==kind and e['pointerType']==modality and e['trusted']is True and e['nativeLost']is False and integer(e['pointerId'])and type(e['primary'])is bool and type(e['buttons'])is type(e['button'])is int and integer(e['nativeEventID'])and e in a['events']and finite(e['at']) and all(type(e[k])in(int,float)and math.isfinite(e[k]) for k in ['x','y'])
 assert integer(e['frameID'])and a['eventFrames'][str(e['frameID'])]['admitted']['returnedAt']<=e['at']
 if canvas:
  assert e['target']=='v12-model'and e['targetTag']=='CANVAS'and e['targetIsCurrentCanvas']is e['targetIsCanvas']is e['ownerDocument']is True
  found=[x for x in a['canvasEvents']if x['id']==e['nativeEventID']];assert len(found)==1;c=found[0];assert c['targetCanvas']is c['currentCanvas']is c['owner']is c['trusted']is True and c['pointerId']==e['pointerId']and c['primary']is e['primary']and c['pointerType']==e['pointerType']and c['frameID']==e['frameID']and typed([c['x'],c['y']],[e['x'],e['y']]) and c['button']==e['button']and c['buttons']==e['buttons']and c['nativeLost']is False and finite(c['at'])and finite(a['observedTime'])and e['at']<=c['at']<=a['observedTime']
 else:assert e['targetDocument']is True or e['targetRoot']is True
def locks(owners):
 assert owners and all(z['sameCanvas']is z['ownerDocument']is z['connected']is z['pointOwned']is True and z['nativeLost']is False and z['canvasCount']==1 and z['canvasID']=='v12-model'and z['held']==owners[0]['held']and z['pending']==[]and z['dpr']==1 and z['url']==owners[0]['url']and z['timeOrigin']==owners[0]['timeOrigin']for z in owners)
 assert len(owners[0]['held'])==1 and all(x['name']==KEY and x['mode']=='exclusive' and type(x['clientId'])is str and x['clientId']for x in owners[0]['held'])
def same_source(a,b):
 assert a is not None and b is not None and set(a)>={'asset','node','primitive','uuid','source','authored','name','action','value'}and typed({k:a[k]for k in ('asset','node','primitive','uuid','source','authored','name','action','value')},{k:b[k]for k in ('asset','node','primitive','uuid','source','authored','name','action','value')})
 assert integer(a['node'])and integer(a['primitive'])and type(a['uuid'])is str and a['uuid']and a['source']is True and a['authored']is False and a['value']is None
def ray(g):return g['replay']['queries'][0]['hit']
def camera(g):return g['replay']['camera']
def projection(a,b):return typed(camera(a)['projection'],camera(b)['projection'])and camera(a)['zoom']==camera(b)['zoom']and a['replay']['bitmap']==b['replay']['bitmap']
def point(g):
 r=g['replay']['queries'];assert len(r)==1;return [r[0]['x'],r[0]['y']]
def exact_physical_roster(rows,wanted,pt,mod='mouse'):
 assert wanted and all(type(e['nativeEventID'])is int for e in wanted)
 real=[e for e in rows if e['trusted'] is True and e['type'] in ['pointerdown','pointermove','pointerup','pointercancel']]
 if real and real[0]['type']=='pointermove':
  h=real.pop(0);assert mod=='mouse'and h['buttons']==0 and h['button']==-1 and h['pointerType']==mod and h['primary']is True and h['targetIsCurrentCanvas']is True and typed([h['x'],h['y']],pt)and h['at']<=wanted[0]['at'] and h['pointerId']==wanted[0]['pointerId']
 assert typed(real,wanted)
 assert all(a['at']<=b['at']and a['nativeEventID']<b['nativeEventID']for a,b in zip(wanted,wanted[1:]))
def source_point(g,source,pt):
 assert typed(point(g),pt);same_source(source,ray(g))
def owned_point(own,g,a,pt,id_=None):
 assert typed([own['x'],own['y']],pt)and typed(own['id'],id_) and own['url']==a['url'] and own['timeOrigin']==a['timeOrigin'];ng=own['geometry'];r=g['replay']
 assert ng['frame']['documentURL']==a['url']and ng['frame']['timeOrigin']==a['timeOrigin']and ng['raw']==a['raw']and ng['writes']==len(a['writes'])and ng['frame']['owner']==r['sourceRoot'] and ng['frame']['cameraUUID']==r['cameraUUID'] and ng['frame']['sceneUUID']==r['sceneUUID'] and ng['frame']['admitted']['ordinal']>=r['frame'] and ng['frame']['admitted']['authority']=='true' and ng['nativeLost']is False and own['at']>=a['observedTime']
def primary_stationary(a,e,typ,pt,id_,button,buttons):
 native_event(a,e,typ,'mouse');assert e['pointerId']==id_ and e['primary']is True and e['button']==button and e['buttons']==buttons and typed([e['x'],e['y']],pt)
def capture_roster(a,f,wanted,pt,mod='mouse'):
 rows=events(a,f);exact_physical_roster(rows,wanted,pt,mod)
 cap=[e for e in rows if e['trusted'] is True and e['type'] in ['gotpointercapture','lostpointercapture']]
 seen={}
 for e in cap:
  native_event(f,e,e['type'],mod);assert e['pointerId'] in {x['pointerId']for x in wanted} and e['captureMeta']['eventIsPointer']is e['captureMeta']['targetIsCanvas']is e['captureMeta']['sameCurrentCanvas']is e['captureMeta']['ownerDocument']is e['captureMeta']['connected']is True
  state=seen.setdefault(e['pointerId'],[]);state.append(e['type']);assert state in [['gotpointercapture'],['gotpointercapture','lostpointercapture']]
 assert all(x==['gotpointercapture','lostpointercapture']for x in seen.values())
 return rows
# The native producer performs these original grid surveys before each
# separately recorded target query. Require a one-to-one named group join,
# not an unreferenced-file exception or an inferred target from its filename.
SURVEY_ROSTER={
 'pointer':{'native-original-zoom':('zoom','direct','controls',10,'cycle'),'native-original-oculars':('oculars','direct','oculars',8,'view'),'native-original-ruler':('ruler','direct','ruler',12,'center'),'native-original-focus-passive':('focus-passive','direct','focus',6,None),'native-original-history-passive':('history-passive','history','whole',None,None),'native-untrusted-canvas-and-document-inert':('synthetic','direct','controls',10,'cycle'),'native-view-ABA-retired':('aba-view','direct','controls',10,'cycle'),'native-resize-ABA-retired':('aba-resize','direct','controls',10,'cycle')},
 'pinch':{**{'native-touch-'+n:(n,'direct','controls',10,'cycle')for n in ['single','compatible','pinch','pinch-ABA']},'native-touch-document-or-root-terminal':('touch-document','direct','controls',10,'cycle')},
 'wheel':{'native-right-source-refusal':('button-right','direct','controls',10,'cycle'),'native-middle-source-refusal':('button-middle','direct','controls',10,'cycle'),'native-got-release-lost-before-up':('lost','direct','controls',10,'cycle'),'native-mixed-mask-ABA-retired':('chord','direct','controls',10,'cycle'),'genuine-wheel-Control-and-untrusted-refusal':('wheel','direct','controls',10,'cycle')}}
assert sum(len(x)for x in SURVEY_ROSTER.values())==18 and all(set(x)<=set(REQUIRED[c])for c,x in SURVEY_ROSTER.items())

def survey_pair(z,plan,s,t,sa,ta):
 prefix,asset,view,node,action=plan
 assert set(z['survey'])==set(z['initial'])=={'file','replay'}
 assert z['survey']['file']=='geometry/'+prefix+'-survey.json' and z['initial']['file']=='geometry/'+prefix+'-target.json'
 assert typed(z['survey']['replay'],s['replay'])and typed(z['initial']['replay'],t['replay'])
 # The original attempt audits must be the exact retained group observations,
 # not a reconstructed raw or a separately reissued native sample.
 a,f=z['surveyAudit'],z['before'];assert typed(a,sa['audit'])and typed(f,ta['audit'])and typed(sa['request'],s['request'])and typed(ta['request'],t['request'])
 stable(a,f);assert not events(a,f) and typed(a['leases'],f['leases'])
 sg,tg=s['request'],t['request'];sr,tr=s['replay'],t['replay']
 assert set(sg)==set(tg)=={'geometry','asset','view','isFixed','queries','grid','target'}
 assert sg['grid']is True and typed(sg['queries'],[])and typed(sg['target'],node)and tg['grid']is False and tg['target']is None
 assert sg['isFixed']is tg['isFixed']is sr['isFixed']is tr['isFixed']is True
 assert all(typed(sg[k],v)and typed(tg[k],v)and typed(sr[k],v)and typed(tr[k],v)for k,v in [('asset',asset),('view',view)])
 assert len(sr['samples'])==441 and not sr['queries'] and not tr['samples'] and not tr['targets']
 if node is None:
  assert asset=='history' and not sr['targets'];passive=[r for r in sr['samples']if r['hit']and r['hit']['action']is None];assert passive
  selected=passive[len(passive)//2];pt=[round(selected[k])for k in ('x','y')]
 else:
  assert len(sr['targets'])>0;selected=sr['targets'][0];pt=[selected[k]for k in ('x','y')];assert typed(selected['hit']['node'],node)
 assert all(integer(v)for v in pt) and typed(tg['queries'],[pt])and typed(point(z['initial']),pt)
 target=ray(z['initial']);same_source(selected['hit'],target);assert typed(target,z['source'])and typed(target['action'],action)
 if node is not None:assert typed(selected['hit'],target)
 # Same native canvas/source camera/layout across the survey and query.
 # A later admitted frame is permitted only with all exact same state and
 # camera fields; no current raw/lease/source changes or cross-page reuse.
 assert all(typed(sr[k],tr[k])for k in ('sourceRoot','sceneUUID','cameraUUID','camera','rect','bitmap'))
 assert integer(sr['frame'])and integer(tr['frame'])and 0<sr['frame']<=tr['frame']
 own=z['owner'];locks([own]);owned_point(own,z['initial'],f,pt)
 assert typed(own['rect'],tr['rect'])and typed(own['bitmap'],tr['bitmap'])
 g,h,o=sg['geometry'],tg['geometry'],own['geometry'];gf,hf,of=g['frame'],h['frame'],o['frame']
 assert all(typed(gf[k],hf[k])and typed(hf[k],of[k])for k in ('documentURL','timeOrigin'))
 assert all(typed(gf[k],hf[k])and typed(hf[k],of[k])for k in ('owner','sceneUUID','cameraUUID','direct','anchor','history','camera','nativeMatte'))
 assert gf['admitted']['ordinal']==sr['frame'] and hf['admitted']['ordinal']==tr['frame'] and integer(of['admitted']['ordinal'])and of['admitted']['ordinal']>=tr['frame']
 for au,geo in [(a,g),(f,h)]:
  fr=geo['frame'];ad=fr['admitted'];assert au['dom']['phase']==ad['phase']=='ready'and au['dom']['asset']==ad['asset']==asset and au['dom']['view']==ad['view']==view and au['dom']['theme']==ad['theme']
  assert au['dom']['authority']==ad['authority']=='true'and au['dom']['graphics']=='true'and ad['raw']==au['raw']==geo['raw'] and typed(geo['writes'],len(au['writes'])) and typed(geo['reads'],au['reads'])and typed(geo['draws'],au['draws'])
  assert typed(au['frameCustody']['sourceRoot'],fr['owner'])and typed(au['frameCustody']['ordinal'],ad['ordinal'])and typed(geo['bitmap'],tr['bitmap'])and typed(geo['currentRect'],tr['rect'])
  assert geo['nativeLost']is False and geo['contextSame']is True
 assert of['admitted']['phase']=='ready'and of['admitted']['asset']==asset and of['admitted']['view']==view and of['admitted']['theme']==f['dom']['theme'] and of['admitted']['raw']==o['raw']==f['raw'] and of['admitted']['authority']=='true'and o['nativeLost']is False and o['contextSame']is True and typed(o['currentRect'],tr['rect'])and typed(o['bitmap'],tr['bitmap'])
 clocks=[a['observedTime'],g['at'],f['observedTime'],h['at'],o['at'],own['at']];assert all(finite(v)for v in clocks)and clocks==sorted(clocks)
 return pt

def verify_survey_pairs(b,G,case):
 plans=SURVEY_ROSTER[case];assert {n for n,z in G.items()if 'survey'in z or 'surveyAudit'in z}==set(plans)
 used=set()
 for n,plan in plans.items():
  z=G[n];prefix=plan[0];paths=['geometry/'+prefix+'-survey.json','geometry/'+prefix+'-target.json']
  assert all(p not in used for p in paths);used.update(paths)
  files=[b/p for p in paths];attempts=[b/p.replace('geometry/','geometry-attempts/',1)for p in paths]
  assert all(p.is_file()and not p.is_symlink()for p in files+attempts)
  survey_pair(z,plan,*[read(p)for p in files+attempts])
 assert len(used)==2*len(plans)
 return len(plans)

def verify_pointer(b,G,case):
 surveys=verify_survey_pairs(b,G,case)
 cnt=verify_native_frames(b,G)
 assert surveys==len(SURVEY_ROSTER[case]) and cnt=={'pointer':38,'pinch':26,'wheel':25}[case]
 for n in REQUIRED[case]:
  z=G[n];a=z['before'];f=z['after'];rows=events(a,f)
  if n.startswith('native-original-'):
   d=z['downEvent'];u=z['upEvent'];native_event(z['down'],d,'pointerdown','mouse');native_event(f,u,'pointerup','mouse');assert d['pointerId']==u['pointerId']and d['primary']is u['primary']is True and d['button']==0 and d['buttons']==1 and u['button']==u['buttons']==0 and [d['x'],d['y']]==[u['x'],u['y']]
   assert [e['type']for e in rows if e['trusted']and e['type']in ['pointerdown','pointerup','pointercancel']]==['pointerdown','pointerup']
   source=z['source'];[same_source(source,ray(z[k]))for k in ['initial','downFrame','final']];locks([z['owner'],z['held']])
   assert d['frameID']==z['initial']['replay']['frame'] and d['frameID']<=z['downFrame']['replay']['frame']<=u['frameID']<=z['final']['replay']['frame']
   k=n.removeprefix('native-original-');node,action={'zoom':(10,'cycle'),'oculars':(8,'view'),'ruler':(12,'center'),'focus-passive':(6,None),'history-passive':(None,None)}[k];assert source['action']==action and (node is None or source['node']==node)
   if action:transition(a,f,action)
   else:stable(a,f)
  elif n=='native-untrusted-canvas-and-document-inert':
   same_source(z['source'],ray(z['initial']));stable(a,z['canvas']);stable(z['down'],z['document']);assert typed(camera(z['initial']),camera(z['canvasFrame']))and typed(camera(z['downFrame']),camera(z['documentFrame']))and z['canvas']['reads']==a['reads']and z['canvas']['draws']==a['draws']and z['document']['reads']==z['down']['reads']and z['document']['draws']==z['down']['draws']
   assert [e['type']for e in events(a,z['canvas'])if e['trusted']is False and e['targetIsCurrentCanvas']is True]==['pointerdown','pointerup'];doc=[e for e in events(z['down'],z['document'])if e['trusted']is False and e['targetDocument']is True];assert [e['type']for e in doc]==['pointermove','pointerup']and all(e['pointerId']==z['downEvent']['pointerId']for e in doc)
   native_event(z['down'],z['downEvent'],'pointerdown','mouse');locks([z['owner'],z['held']]);transition(a,f,'cycle')
  elif n in ['native-view-ABA-retired','native-resize-ABA-retired']:
   for k in ['down','intermediate','returned']:stable(a,z[k])
   stable(a,f);pt=point(z['initial']);source=z['source'];d=z['downEvent'];u=z['upEvent']
   for k in ['initial','downFrame','returnedFrame','final']:source_point(z[k],source,pt)
   primary_stationary(z['down'],d,'pointerdown',pt,d['pointerId'],0,1);primary_stationary(f,u,'pointerup',pt,d['pointerId'],0,0);capture_roster(a,f,[d,u],pt)
   assert d['frameID']==z['initial']['replay']['frame'] and u['frameID']==z['returnedFrame']['replay']['frame'] and d['frameID']<=z['downFrame']['replay']['frame']<z['intermediateFrame']['replay']['frame']<z['returnedFrame']['replay']['frame']<=z['final']['replay']['frame']
   owners=[z['owner'],z['held'],z['returnedOwner'],z['terminalOwner']];locks(owners)
   for own,g,au,pid in zip(owners,[z['initial'],z['downFrame'],z['returnedFrame'],z['final']],[a,z['down'],z['returned'],f],[None,d['pointerId'],d['pointerId'],d['pointerId']]):owned_point(own,g,au,pt,pid)
   assert projection(z['initial'],z['returnedFrame'])and not projection(z['initial'],z['intermediateFrame'])
   if 'view-'in n:
    clicks=[e for e in rows if e['trusted']and e['type']=='click'and e['targetTag']=='BUTTON'and e['view']is not None];assert [e['view']for e in clicks]==['whole','controls']and all(e['ownerDocument'] is True for e in clicks)
    assert d['at']<=clicks[0]['at']<=z['intermediate']['observedTime']<=clicks[1]['at']<=z['returned']['observedTime']<=u['at']
    tail=[e for e in rows if e['trusted']and e['type']=='click'and e['view'] is None];assert len(tail)<=1 and all(e['targetIsCurrentCanvas']is True and u['at']<=e['at'] and typed([e['x'],e['y']],pt)for e in tail)
   else:
    assert z['initial']['replay']['bitmap']!=z['intermediateFrame']['replay']['bitmap'] and z['initial']['replay']['bitmap']==z['returnedFrame']['replay']['bitmap']
    for prior,after in [(z['down'],z['intermediate']),(z['intermediate'],z['returned'])]:
     rr=after['viewportEvents'][len(prior['viewportEvents']):];assert rr and all(e['trusted']is e['targetIsWindow']is e['currentIsWindow']is True and e['url']==a['url']and e['timeOrigin']==a['timeOrigin'] and prior['observedTime']<=e['at']<=after['observedTime']for e in rr)
  elif n in ['native-touch-single','native-touch-compatible','native-touch-pinch','native-touch-pinch-ABA']:
   steps=z['steps'];wanted={'native-touch-single':['primary'],'native-touch-compatible':['primary','secondary'],'native-touch-pinch':['primary','secondary','pinch'],'native-touch-pinch-ABA':['primary','secondary','pinch','restored-projection']}[n];assert [x['stage']for x in steps]==wanted;locks([z['owner'],*[x['owner']for x in steps],z['terminalOwner']])
   pt=point(z['initial']);source=z['source'];d=steps[0]['event'];native_event(steps[0]['audit'],d,'pointerdown','touch');assert d['primary']is True and d['buttons']==1 and d['button']==0 and typed([d['x'],d['y']],pt) and d['frameID']==z['initial']['replay']['frame'];owned_point(z['owner'],z['initial'],a,pt)
   if len(steps)>1:
    second=steps[1]['event'];native_event(steps[1]['audit'],second,'pointerdown','touch');assert second['primary']is False and second['pointerId']!=d['pointerId']and projection(steps[0]['geometry'],steps[1]['geometry'])and typed([second['x'],second['y']],[pt[0]+35,pt[1]+25])and second['button']==0 and second['buttons']==1
   for i,x in enumerate(steps):
    stable(a,x['audit']);source_point(x['geometry'],source,pt);owned_point(x['owner'],x['geometry'],x['audit'],pt,d['pointerId']);e=x['event'];assert e['frameID']==(z['initial'] if i==0 else steps[i-1]['geometry'])['replay']['frame']
    if i>=2:assert e['pointerId']==second['pointerId'] and e['primary']is False and e['button']==-1 and e['buttons']==1 and typed([e['x'],e['y']],[pt[0]+(37 if i==2 else 35),pt[1]+(26 if i==2 else 25)])
   if 'pinch'in n:
    assert not projection(z['initial'],steps[2]['geometry'])and camera(steps[2]['geometry'])['zoom']>1;native_event(steps[2]['audit'],steps[2]['event'],'pointermove','touch')
    if n.endswith('ABA'):assert projection(z['initial'],steps[3]['geometry']);native_event(steps[3]['audit'],steps[3]['event'],'pointermove','touch')
    stable(a,f);assert f['reads']==steps[-1]['audit']['reads']
   else:transition(a,f,'cycle')
   ups=z['terminalEvents'];assert len(ups)==(1 if len(steps)==1 else 2)and {x['pointerId']for x in ups}==({d['pointerId']}if len(steps)==1 else{d['pointerId'],second['pointerId']})
   for e in ups:native_event(f,e,'pointerup','touch');assert e['primary']is(e['pointerId']==d['pointerId'])and e['button']==e['buttons']==0
   capture_roster(a,f,[*[x['event']for x in steps],*ups],pt,'touch');assert z['terminalOwner']['capture']is False;owned_point(z['terminalOwner'],z['final'],f,pt,d['pointerId']);source_point(z['final'],source,pt)
   for e in ups:assert typed([e['x'],e['y']],pt if e['primary'] else [pt[0]+(37 if len(steps)==3 else 35),pt[1]+(26 if len(steps)==3 else 25)])
  elif n in ['native-got-release-lost-before-up','native-touch-document-or-root-terminal']:
   mod='touch'if n.startswith('native-touch')else'mouse';d=z['downEvent'];g=z['gotEvent'];l=z['lostEvent'];u=z.get('upEvent')or z['terminalEvent'];native_event(z['down'],d,'pointerdown',mod);native_event(z['got'],g,'gotpointercapture',mod);native_event(z['lost'],l,'lostpointercapture',mod);native_event(f,u,'pointerup',mod,mod=='mouse')
   assert d['pointerId']==g['pointerId']==l['pointerId']==u['pointerId']==z['release']['id']and z['release']['before']is True and z['release']['after']is False and g['at']<=z['release']['at']<=l['at']<=u['at']and u['button']==u['buttons']==0 and z['held']['capture']is True
   pt=point(z['initial']);source=z['source'];assert d['primary']is True and d['button']==0 and d['buttons']==1 and typed([d['x'],d['y']],pt) and u['primary']is True;source_point(z['initial'],source,pt);source_point(z['downFrame'],source,pt);source_point(z['gotFrame'],source,[pt[0]+1,pt[1]])
   ph=[e for e in rows if e['trusted']is True and e['type'] in ['pointermove','pointerdown','pointerup','pointercancel']];moves=[e for e in ph if e['type']=='pointermove'and e['buttons']==1];assert len(moves)==2;exact_physical_roster(rows,[d,*moves,u],pt,mod);assert typed([moves[0]['x'],moves[0]['y']],[pt[0]+1,pt[1]]) and all(e['pointerId']==d['pointerId']and e['primary']is True and e['button']==-1 for e in moves)
   if mod=='mouse':
    assert typed([moves[1]['x'],moves[1]['y']],pt) and typed([u['x'],u['y']],pt);source_point(z['lostFrame'],source,pt);source_point(z['final'],source,pt);locks([z['owner'],z['held0'],z['held'],z['lostOwner'],z['terminalOwner']]);assert z['lostOwner']['capture']is z['terminalOwner']['capture']is False
   else:
    assert typed([moves[1]['x'],moves[1]['y']],[-8,pt[1]]) and typed([u['x'],u['y']],[-8,pt[1]]);locks([z['owner'],z['held0'],z['held'],z['terminalOwner']]);assert z['terminalOwner']['capture']is False
   stable(a,f)
  elif n in ['native-right-source-refusal','native-middle-source-refusal']:
   d=z['downEvent'];u=z['upEvent'];native_event(z['down'],d,'pointerdown','mouse');native_event(f,u,'pointerup','mouse');button,mask=(2,2)if 'right'in n else(1,4);assert d['button']==u['button']==button and d['buttons']==mask and u['buttons']==0 and d['pointerId']==u['pointerId'];stable(a,f)
  elif n=='native-mixed-mask-ABA-retired':
   d=z['downEvent'];u=z['upEvent'];pt=point(z['initial']);source=z['source'];primary_stationary(z['down'],d,'pointerdown',pt,d['pointerId'],0,1);assert [x['mask']for x in z['stages']]==[3,1]
   owners=[z['owner'],z['held'],*[x['owner']for x in z['stages']],z['terminalOwner']];locks(owners)
   chain=[(a,z['initial']),(z['down'],z['downFrame']),*[(x['audit'],x['geometry'])for x in z['stages']],(f,z['final'])]
   for i,(au,g)in enumerate(chain):
    stable(a,au);source_point(g,source,pt);assert typed(camera(z['initial']),camera(g));owned_point(owners[i],g,au,pt,None if i==0 else d['pointerId'])
    if i>=2:assert au['reads']==chain[i-1][0]['reads']and au['draws']==chain[i-1][0]['draws']
   for x in z['stages']:primary_stationary(x['audit'],x['event'],'pointermove',pt,d['pointerId'],2,x['mask'])
   primary_stationary(f,u,'pointerup',pt,d['pointerId'],0,0);capture_roster(a,f,[d,*[x['event']for x in z['stages']],u],pt)
   assert d['frameID']==z['initial']['replay']['frame'] and all(e['frameID']==chain[i][1]['replay']['frame']for i,e in enumerate([d,*[x['event']for x in z['stages']],u]))
  elif n=='native-unheld-post-terminal-inert':native_event(f,z['event'],'pointermove','mouse');assert z['event']['buttons']==0 and a['reads']==f['reads']and a['draws']==f['draws'];stable(a,f)
  elif n=='genuine-wheel-Control-and-untrusted-refusal':
   stable(a,z['synthetic']);stable(a,f);assert a['reads']==z['synthetic']['reads']and a['draws']==z['synthetic']['draws']and typed(camera(z['initial']),camera(z['syntheticFrame']))and not projection(z['initial'],z['final'])
   e=z['events'];assert [x['type']for x in e]==['keydown','wheel','keyup']and all(x['trusted']is True and x['currentWindow']is True and x['nativeLost']is False for x in e)and e[0]['key']==e[2]['key']=='Control'and e[1]['targetIsCurrentCanvas']is True and e[1]['ctrlKey']is True and e[1]['deltaY']==-100
  else:raise AssertionError(n)
 return {'nativeGeometryRecords':cnt}
def verify_narrow_identity(G,case):
 w=NARROW_WIDTHS[case];owner=None
 for name in REQUIRED[case]:
  z=G[name]
  if name.startswith('native-narrow-chart-'):
   _,_,_,width,theme,index=name.split('-');assert typed(z['width'],w) and int(width)==w and typed(z['theme'],theme) and typed(z['index'],int(index))
   shots=[x['shot']for x in z['charts']]
  elif name.startswith('native-narrow-footer-'):
   _,_,_,width,theme=name.split('-');assert int(width)==w;shots=[x['shot']for x in z['footers']]
  elif name.startswith('native-narrow-body-'):
   _,_,_,width,theme=name.split('-');assert int(width)==w;shots=[z['shot']]
  else:
   assert w==390 and name in ('native-chart-owned-point-left','native-chart-owned-point-right','native-chart-synthetic-refused');theme='dark';shots=[]
  a,f=z['before'],z['after'];assert identity(a)==identity(f) and (a['page'],a['document'])==('page-1',1)
  assert owner is None or typed(list(owner),list(identity(a)));owner=identity(a)
  for u in [a,f]:
   d=u['dom'];sc=d['scroll'];assert typed(sc['inner'],w) and typed(d['theme'],theme)
  if name.startswith('native-narrow-chart-'):
   sc=a['dom']['scroll'];assert sc['root']==sc['client'] and sc['body']<=sc['client'] and sc['x']==sc['documentX']==0
  for shot in shots:
   assert typed(shot['viewport']['width'],w) and typed(shot['afterViewport']['width'],w)
   for k in ['documentBefore','documentAfter']:
    v=shot[k];assert typed([v['url'],v['timeOrigin'],v['page'],v['document']],list(owner))
 assert owner is not None

def narrow_raw_ledger(G,case,raws,actions):
 w=NARROW_WIDTHS[case]
 assert type(raws)is list and type(actions)is dict and set(actions)==set(range(1,10)) and all(type(k)is int for k in actions)
 def group(kind,theme,index=None):
  return G['native-narrow-'+kind+'-'+str(w)+'-'+theme+(''if index is None else '-'+str(index))]
 start=group('chart','light',0)['before'];owner=identity(start);assert (start['page'],start['document'])==('page-1',1) and start['raw']is None and typed(start['writes'],[])
 frameKeys=('sourceRoot','cameraUUID','sceneUUID','direct','history')
 root=[start['frameCustody'][k]for k in frameKeys]
 assert all(type(k)is str and k for k in root) and len(set(root))==len(root)==5
 expected=[]
 def audit(a,theme,index,allow_pre_theme=False):
  d=a['dom'];f=a['frameCustody']
  assert typed(list(identity(a)),list(owner)) and typed(a['document'],1) and a['page']=='page-1'
  assert typed(d['scroll']['inner'],w) and d['authority']==d['graphics']=='true' and d['phase']=='ready' and d['asset']=='direct' and d['view']=='whole' and d['theme']==theme and typed(d['card'],str(index))
  assert type(f)is dict and typed([f[k]for k in frameKeys],root) and f['documentURL']==a['url'] and typed(f['timeOrigin'],a['timeOrigin']) and f['authority']=='true' and f['phase']=='ready' and f['asset']=='direct' and f['view']=='whole'
  assert f['theme']in (['light','dark']if allow_pre_theme else [theme])
  assert integer(f['ordinal']) and f['ordinal']>0 and typed(f['writes'],len(a['writes'])) and typed(f['drawAfter'],a['draws']) and integer(f['reads']) and f['reads']<=a['reads']
  assert finite(f['startedAt']) and finite(f['returnedAt']) and finite(a['observedTime']) and finite(a['hostObservedAt']) and f['startedAt']<=f['returnedAt']<=a['observedTime']
  assert type(a['writes'])is list
 def same(a,b):
  # Original stable raw/write and source authority; monotone actual observed
  # audits and immutable global/canvas/event frame prefixes, no fake time.
  stable(a,b);events(a,b)
 def row(name,a):return {'name':name,'kind':'canonical','raw':a['raw']}
 def same_group(name,z,prev,theme,index):
  a,f=z['before'],z['after'];audit(a,theme,index);audit(f,theme,index);same(prev,a);same(a,f)
  return f
 def native_control(n,prev,nextgroup,theme,index,oldindex,action,value):
  r=actions[n];assert type(r)is dict and set(r)=={'before','after','action','value'} and typed(r['action'],action) and typed(r['value'],value)
  a,f=r['before'],r['after'];audit(a,theme,oldindex,allow_pre_theme=(n==5));audit(f,theme,index)
  same(prev,a);transition(a,f,action,value)
  trail=events(a,f);label='card'if action=='select'else 'cycle'
  valid=[e for e in trail if e['trusted']is True and e['action']==label and e['id']==e['target']=='v12-'+label and e['targetIsOriginalAction']is True and e['targetTag']==('SELECT'if action=='select'else'BUTTON') and e['ownerDocument']is e['currentWindow']is True and e['nativeLost']is False and e['type']==('change'if action=='select'else'click') and (typed(e['value'],str(value)) if action=='select' else typed(e['value'],''))]
  assert len(valid)==1 and integer(valid[0]['nativeEventID']) and finite(valid[0]['eventTime']) and valid[0]['eventTime']<=valid[0]['at']
  e=valid[0];last=f['writes'][-1];assert typed(last['raw'],f['raw']) and last['error']is None and finite(last['at']) and a['observedTime']<=e['at']<=last['at']<=f['observedTime']
  # Bind both the raw action and current epoch to its actual chart group;
  # use real original raw bytes, not independently normalized/reconstructed.
  c=nextgroup['before'];audit(c,theme,index);same(f,c)
  expected.append(row('page-1-doc-1-'+action+'-'+str(n),c));return c
 prev=start
 for theme in ['light','dark']:
  if theme=='dark':
   z=group('chart','dark',0);prev=native_control(5,prev,z,'dark',0,4,'cycle',None)
  for index in range(5):
   z=group('chart',theme,index)
   if index:
    n=index if theme=='light'else index+5
    prev=native_control(n,prev,z,theme,index,index-1,'select',index)
   # For n1..9 prev is literally chart-before; do not call events
   # with equal snapshot if unnecessary (same prefix allowed).
   prev=same_group('chart',z,prev,theme,index)
  for kind in ['footer','body']:
   z=group(kind,theme);prev=same_group(kind,z,prev,theme,4)
 if w==390:
  for side in ['left','right']:
   z=G['native-chart-owned-point-'+side];a,f=z['before'],z['after'];audit(a,'dark',4);audit(f,'dark',4);same(prev,a);transition(a,f,'point',z['point'])
   trail=events(a,f);pairs=[e for e in trail if e['trusted']is True and e['type']in ['pointerdown','pointerup']]
   assert len(pairs)==2 and typed(pairs,z['events']) and [e['type']for e in pairs]==['pointerdown','pointerup']
   d,u=pairs;assert all(e['targetChart']==side and e['ownerDocument']is e['currentWindow']is True and e['nativeLost']is False and str(e['targetTag']).lower()=='svg' and e['pointerType']=='mouse' and e['primary']is True and integer(e['pointerId']) for e in pairs)
   assert typed(d['pointerId'],u['pointerId']) and typed([d['buttons'],u['buttons']],[1,0]) and typed([d['x'],d['y']],[u['x'],u['y']]) and all(finite(e['eventTime'])and e['eventTime']<=e['at']for e in pairs)
   r=z['rect'];assert typed(z['point'],[math.floor((u['x']-r['x'])*480/r['width']+.5),math.floor((u['y']-r['y'])*320/r['height']+.5)])
   last=f['writes'][-1];assert typed(last['raw'],f['raw']) and last['error']is None and finite(last['at']) and u['at']<=last['at']<=f['observedTime']
   expected.append(row('native-chart-point-'+side,f));prev=f
  z=G['native-chart-synthetic-refused'];a,f=z['before'],z['after'];audit(a,'dark',4);audit(f,'dark',4);same(prev,a);same(a,f)
  trail=events(a,f);assert typed(trail,z['events']) and [e['type']for e in trail if e['trusted']is False and e['targetChart']=='left']==['pointerdown','pointerup'] and not any(e['trusted']is True and e['type']in ['pointerdown','pointerup']for e in trail)
  assert a['reads']==f['reads'] and a['draws']==f['draws'];prev=f
 expected.append(row('narrow-final-'+str(w),prev))
 assert len(expected)==(12 if w==390 else 10) and len({x['name']for x in expected})==len(expected)
 assert all(type(x['raw'])is str and x['raw'] for x in expected) and typed(raws,expected)
 # Existing dual canonical replay verifies every exact row; these strictly
 # pair them to real current native group/receipt and complete final raw.
 assert len(json.loads(prev['raw'])['events'])==(11 if w==390 else 9) and len(prev['writes'])==(11 if w==390 else 9)
 return len(expected)

def verify_narrow_raws(b,G,case):
 want={f'native-action-page-1-doc-1-{n}.json'for n in range(1,10)}
 assert {p.name for p in b.glob('native-action-*.json')}==want
 actions={n:read(b/f'native-action-page-1-doc-1-{n}.json')for n in range(1,10)}
 rows=read(b/'raws.json')
 count=narrow_raw_ledger(G,case,rows,actions)
 return count,actions

def verify_case(b,G,case,seed):
 if case in ['pointer','pinch','wheel']:return verify_pointer(b,G,case)
 if (case in ['visual','macros'] or case in NARROW_WIDTHS):
  nativeRawRows=None
  if case in NARROW_WIDTHS:
   nativeRawRows,actionReceipts=verify_narrow_raws(b,G,case)
   cnt=verify_native_frames(b,{**G,'native-narrow-raw-action-receipts':list(actionReceipts.values())})
  else:cnt=verify_native_frames(b,G)
  metrics=[];charts=footers=0
  for name in REQUIRED[case]:
   z=G[name]
   if 'pixels'in z and 'pre'in z:
    stable(z['before'],z['after']);
    for au,k in [(z['before'],'pre'),(z['after'],'post')]:
     g=read(b/z[k]['file'])['request']['geometry']['frame'];f=au['frameCustody'];assert f['ordinal']==g['admitted']['ordinal']and f['sourceRoot']==g['owner']and f['cameraUUID']==g['cameraUUID']and f['sceneUUID']==g['sceneUUID']and f['theme']==g['admitted']['theme']==au['dom']['theme']and typed(f['matte'],g['nativeMatte'])
    assert typed(camera(z['pre']),camera(z['post']))and typed(z['pre']['replay']['samples'],z['post']['replay']['samples']);image_verify(b,z['shot'],z['before'],z['after']);assert typed(pixel_support(types.SimpleNamespace(out=b),z['shot'],z['post'],z['pixels']['target']),z['pixels'])
    if case in ['visual','macros']:
     m=z['alignment'];assert m['native']['bitmap']==z['shot']['size']==[1600,1200]and m['native']['hits']==[True]*9 and m['native']['dpr']==1 and all(integer(x)for x in m['native']['document']);assert abs(m['translation']['dx'])<=.5 and abs(m['translation']['dy'])<=.5;metrics.append(name)
   elif name.startswith('native-narrow-chart'):
    a,f=z['before'],z['after'];stable(a,f);assert a['reads']==f['reads']and a['draws']==f['draws'];expected=replay_raw(a['raw']);assert typed(expected,z['reference'])and expected['state']['index']==z['index']and len(z['charts'])==2
    for i,c in enumerate(z['charts']):
     actual=a['dom']['diagrams'][i];assert actual['viewBox']=='0 0 480 320'and actual['visible']is actual['owner']is True;assert_nodes(actual['children'],expected['diagrams'][i]);names=[x['text']for x in expected['diagrams'][i]if x['name']=='text'];assert c['names']==names;image_verify(b,c['shot'],a,f);assert typed(glyph_proof(c['shot']['glyphBefore'],c['shot'],b/c['shot']['viewportPath'],names),c['glyphs']);charts+=1
   elif name.startswith('native-narrow-footer'):
    stable(z['before'],z['after']);assert z['before']['reads']==z['after']['reads']and z['before']['draws']==z['after']['draws']and [x['selector']for x in z['footers']]==['#scope-footer','#rights-footer']
    for c in z['footers']:image_verify(b,c['shot'],z['before'],z['after']);assert typed(glyph_proof(c['shot']['glyphBefore'],c['shot'],b/c['shot']['viewportPath']),c['glyphs']);footers+=1
   elif name.startswith('native-chart-owned-point'):
    a,f=z['before'],z['after'];transition(a,f,'point',z['point']);d,u=z['events'];assert [x['type']for x in [d,u]]==['pointerdown','pointerup']and all(x['trusted']is True and x['targetChart']==name.rsplit('-',1)[-1]and x['ownerDocument']is True and x['primary']is True for x in [d,u])and d['pointerId']==u['pointerId']and d['buttons']==1 and u['buttons']==0
    r=z['rect'];assert z['point']==[math.floor((u['x']-r['x'])*480/r['width']+.5),math.floor((u['y']-r['y'])*320/r['height']+.5)]
   elif name=='native-chart-synthetic-refused':stable(z['before'],z['after']);assert z['before']['reads']==z['after']['reads']and z['before']['draws']==z['after']['draws']
   else:raise AssertionError(name)
  if case=='visual':
   for theme in ['light','dark']:
    for view in VIEWS:
     d=G['matched-common-metric-'+theme+'-direct-'+view]['post'];h=G['matched-common-metric-'+theme+'-history-'+view]['post'];assert projection(d,h)and max(abs(a-b)for a,b in zip(camera(d)['world'],camera(h)['world']))<=1e-12
  if case in NARROW_WIDTHS:assert charts==20 and footers==4 and cnt==4 and len(REQUIRED[case])==(17 if NARROW_WIDTHS[case]==390 else 14)
  if case in NARROW_WIDTHS:verify_narrow_identity(G,case)
  result={'nativeGeometryRecords':cnt,'metricViews':len(metrics),'nativeCharts':charts,'nativeFooters':footers}
  if case in NARROW_WIDTHS:result['nativeRawRows']=nativeRawRows
  return result
 case_records(b,G,case,seed);return None
