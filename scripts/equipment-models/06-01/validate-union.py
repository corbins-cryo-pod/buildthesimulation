#!/usr/bin/env python3
"""Require all distinct actual standard-dist evidence cases. No partial-run union."""
import hashlib,json,pathlib,sys,os,collections,re
from PIL import Image
root=pathlib.Path(sys.argv[1]);cases={
 'normal':{'original-ruler-50-reverse-no-gt2-write','normal-export-reload',*[f'independent-rod-{n}' for n in range(1,6)]},
 'shared':{'actual-original-shared-stale-before-getter'},
 'authority':{'captured-B-to-A','captured-clear-to-A','foreign-session-synthetic-inert','initial-native-read-denial','actual-native-deferred-healthy-latest','actual-native-deferred-cancel-retired'},
 'consent':{'untrusted-buffer-no-app-read-modal-write','strict-invalid-before-consent-0','strict-invalid-before-consent-1','actual-file-affirm','actual-peer-drift-open-consent','actual-deferred-file-drift','exact-corrupt-UTF16LE-download-repair','real-terminal-reserve-cap127-128'},
 'gl':{'synthetic-GL-inert-actual-healthy-following-render',*[f'pre-event-and-trusted-native-loss-{n}' for n in ['hold','late-drift','quota']],*[f'native-restored-withdrawn-{n}' for n in ['hold','late-drift','quota']]},
 'visual':{'actual-native-static-source-refusal','source-proxy-envelope-actual-not-physical','actual-native-stage-data-geometry','native-same-carrier-return',*[f'actual-native-GT2_{n}' for n in ['Place','Begin','Next','Stop','Release','Recover']],*[f'native-fixed-perspective-{theme}-{v}' for theme in ['light','dark'] for v in ['whole','cabinet','fixture','geometry']],*[f'native-glyph-pixels-{theme}-{v}' for theme in ['light','dark'] for v in ['fixture','geometry']]},
 'narrow':{'narrow-light','narrow-dark','narrow-native-operation'},
 'integrity':{'one-verified-direct-immutable-GLB','same-length-poison-no-authority-or-write'},
 'lifecycle':{'native-pagehide-reentry-recovery','native-pending-offer-pagehide','actual-home-native-body-completion-before-reentry'}
}
summary={};sha=lambda b:hashlib.sha256(b).hexdigest()
units=[65,0,13,10,55296,55357,56832,56320,90];marker={'encoding':'UTF16LE-code-units','units':units}
# The original raw fixture remains a distinct typed exact nine-code-unit
# marker. A native V8 JSON parse diagnostic is a second semantic type only
# at the exact retained forensic DOM-status positions, never a raw value.
status_units=list(map(ord,'''Readable corrupt traveler: Unexpected token 'A', "'''))+units+list(map(ord,'''" is not valid JSON'''))
forensic_group='exact-corrupt-UTF16LE-download-repair'
def exact_marker(v,expected):
 return type(v)is dict and set(v)=={'encoding','units'} and type(v['encoding'])is str and v['encoding']=='UTF16LE-code-units' and type(v['units'])is list and all(type(x)is int and 0<=x<=65535 for x in v['units']) and v['units']==expected
def expected_status_paths(case,name,doc):
 if case!='consent':return set()
 sub=((),('callbacks',0,'before'),('callbacks',0,'after'))
 if name=='forensic-pre-repair.json':
  assert type(doc)is dict
  return {(k,*t,'dom','status') for k in ('before','afterDownload','preRepair') for t in sub}
 if name=='groups.json':
  assert type(doc)is list
  hit=[i for i,x in enumerate(doc) if type(x)is dict and x.get('group')==forensic_group]
  assert len(hit)==1
  i=hit[0]
  return {(i,k,*t,'dom','status') for k in ('afterDownload','preRepair') for t in sub}|{(i,'audit','callbacks',0,t,'dom','status') for t in ('before','after')}
 return set()
def at_path(doc,path):
 for k in path:doc=doc[k]
 return doc
def validate_transport_document(doc,case,name):
 allowed=expected_status_paths(case,name,doc);seen=set()
 def visit(v,path):
  if isinstance(v,str):
   assert all(not 0xD800<=ord(c)<=0xDFFF for c in v),'Malformed raw reached Python/driver as a string'
  elif isinstance(v,list):
   for i,x in enumerate(v):visit(x,path+(i,))
  elif isinstance(v,dict):
   if 'rawMalformed' in v:assert 'raw'in v and v['raw'] is None and exact_marker(v['rawMalformed'],units)
   if v.get('encoding')=='UTF16LE-code-units':
    if not exact_marker(v,units):
     assert exact_marker(v,status_units) and path in allowed and path not in seen,(case,name,path)
     audit=at_path(doc,path[:-2]);dom=audit['dom'];historical='callbacks' in path
     assert audit['raw'] is None and exact_marker(audit['rawMalformed'],units)
     assert dom['status']==v and dom['authority']=='false' and dom['display']=='none' and dom['hidden'] is True and dom['aria']=='true'
     assert dom['phase']==('graphics-unavailable' if historical else 'corrupt')
     if historical:assert type(audit['writes']) is int and audit['writes']==0
     else:assert type(audit['writes']) is list and audit['writes']==[] and type(audit['units']) is list and all(type(x)is int for x in audit['units']) and audit['units']==units
     seen.add(path)
   for k,x in v.items():visit(x,path+(k,))
 visit(doc,())
 assert seen==allowed,(case,name,allowed-seen,seen-allowed)
 return len(seen)
def join_forensic(f,groups):
 q=[x for x in groups if type(x)is dict and x.get('group')==forensic_group]
 assert len(q)==1;c=q[0]
 assert f['afterDownload']==c['afterDownload'] and f['preRepair']==c['preRepair'] and f['download']==c['receipt']
 assert f['before']['callbacks'][0]==c['audit']['callbacks'][0]
def transport_selftest():
 import copy
 raw=copy.deepcopy(marker);status={'encoding':'UTF16LE-code-units','units':status_units.copy()}
 def historical():
  return dict(raw=None,rawMalformed=copy.deepcopy(raw),writes=0,dom=dict(status=copy.deepcopy(status),authority='false',display='none',hidden=True,aria='true',phase='graphics-unavailable'))
 def live():
  return dict(raw=None,rawMalformed=copy.deepcopy(raw),units=units.copy(),writes=[],dom=dict(status=copy.deepcopy(status),authority='false',display='none',hidden=True,aria='true',phase='corrupt'),callbacks=[dict(before=historical(),after=historical())])
 f={k:live() for k in ('before','afterDownload','preRepair')};f['download']={'modeled':True}
 g=[dict(group=forensic_group,receipt=copy.deepcopy(f['download']),afterDownload=copy.deepcopy(f['afterDownload']),preRepair=copy.deepcopy(f['preRepair']),audit=dict(raw='{}',dom={'status':'clean'},callbacks=copy.deepcopy(f['before']['callbacks'])))]
 def verify(a,b):
  assert validate_transport_document(a,'consent','forensic-pre-repair.json')==9
  assert validate_transport_document(b,'consent','groups.json')==8
  join_forensic(a,b)
 verify(f,g)
 assert validate_transport_document({'raw':None,'rawMalformed':raw},'consent','other.json')==0
 passed=['exact-nine-unit-raw-fixture','exact-seventeen-contextual-status-markers-and-linked-receipts']
 rejected=[]
 def test(label,mut):
  a,b=copy.deepcopy(f),copy.deepcopy(g);mut(a,b)
  try:verify(a,b)
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):rejected.append(label);return
  raise AssertionError('modeled transport forgery admitted: '+label)
 def stat(a):return a['before']['dom']['status']['units']
 test('wrong-status-prefix-code-unit',lambda a,b:stat(a).__setitem__(0,83))
 test('wrong-status-suffix-code-unit',lambda a,b:stat(a).__setitem__(-1,79))
 test('wrong-embedded-raw-code-unit',lambda a,b:stat(a).__setitem__(50,55297))
 test('boolean-instead-of-numeric-code-unit',lambda a,b:a['before']['rawMalformed']['units'].__setitem__(1,False))
 test('wrong-status-length',lambda a,b:stat(a).append(0))
 test('extra-marker-field',lambda a,b:a['before']['dom']['status'].__setitem__('extra',True))
 test('wrong-key',lambda a,b:a['before']['dom'].__setitem__('not_status',a['before']['dom'].pop('status')))
 test('missing-status-count',lambda a,b:a['before']['dom'].__setitem__('status','not retained'))
 test('extra-status-count',lambda a,b:a['before']['dom'].__setitem__('foreign',copy.deepcopy(status)))
 test('raw-marker-substituted-for-diagnostic',lambda a,b:a['before']['dom'].__setitem__('status',copy.deepcopy(raw)))
 test('diagnostic-marker-as-rawMalformed',lambda a,b:a['before'].__setitem__('rawMalformed',copy.deepcopy(status)))
 test('non-null-owning-raw',lambda a,b:a['before'].__setitem__('raw','{}'))
 test('wrong-owning-phase',lambda a,b:a['before']['dom'].__setitem__('phase','empty'))
 test('wrong-owning-authority',lambda a,b:a['before']['dom'].__setitem__('authority','true'))
 test('wrong-owning-display',lambda a,b:a['before']['dom'].__setitem__('display','block'))
 test('wrong-owning-write-count',lambda a,b:a['before']['callbacks'][0]['before'].__setitem__('writes',1))
 test('wrong-top-raw-units',lambda a,b:a['before']['units'].__setitem__(0,66))
 test('wrong-forensic-group-name',lambda a,b:b[0].__setitem__('group','foreign'))
 test('duplicate-forensic-group',lambda a,b:b.append(copy.deepcopy(b[0])))
 test('status-at-repaired-top',lambda a,b:b[0]['audit']['dom'].__setitem__('status',copy.deepcopy(status)))
 test('wrong-linkage-copy',lambda a,b:b[0]['receipt'].__setitem__('modeled',False))
 for label,case,name,doc in [('wrong-case','normal','forensic-pre-repair.json',f),('wrong-file','consent','other.json',f),('malformed-surrogate-string','consent','other.json',{'raw':chr(0xD800)})]:
  try:validate_transport_document(doc,case,name)
  except (AssertionError,KeyError,TypeError,ValueError,IndexError):rejected.append(label)
  else:raise AssertionError('modeled transport forgery admitted: '+label)
 return {'scope':'modeled exact transport classifier controls only; no browser evidence','passed':passed,'rejected':rejected}
if sys.argv[1:]==['--transport-selftest']:
 print(json.dumps(transport_selftest(),separators=(',',':')));sys.exit(0)
external={k:os.environ[k] for k in ['GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_SHA','GITHUB_REF']}
assert external['GITHUB_RUN_ATTEMPT']=='1' and external['GITHUB_REF']=='refs/heads/equipment/qa-06-01-gt2-diagnostic-transport-4aa2c9'
for k,required in cases.items():
 p=root/f'gt2-0601-{k}';r=json.loads((p/'browser/result.json').read_text());assert r['case']==k and r['verified'] is True and r['error'] is None,k
 runner=json.loads((p/'runner.json').read_text());assert runner['QA_CASE']==k and all(runner[n]==v for n,v in external.items()),(k,runner,external)
 browser=json.loads((p/'browser/browser.json').read_text());assert browser['revision']==external['GITHUB_SHA']
 inventory=json.loads((p/'inventory.json').read_text());assert inventory['case']==k and inventory['external']==external
 paths={str(x.relative_to(p)) for x in p.rglob('*') if x.is_file()}-{'inventory.json'}
 assert paths==set(inventory['files']), (k,paths^set(inventory['files']))
 for rel,v in inventory['files'].items():
  f=p/rel;assert not f.is_symlink() and f.is_file() and f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256'],(k,rel)
 assert json.loads((p/'transport-selftest.json').read_text())==transport_selftest()
 status_count=0
 for f in (p/'browser').rglob('*.json'):
  status_count+=validate_transport_document(json.loads(f.read_text()),k,str(f.relative_to(p/'browser')))
 assert status_count==(17 if k=='consent' else 0)
 if k=='consent':join_forensic(json.loads((p/'browser/forensic-pre-repair.json').read_text()),json.loads((p/'browser/groups.json').read_text()))
 console=json.loads((p/'browser/console.json').read_text());classification=json.loads((p/'browser/console-classification.json').read_text())
 assert classification['records']==console and classification['nativeLevels']==dict(collections.Counter(x['type'] for x in console))==r['consoleLevels']
 assert classification['pageErrors']==json.loads((p/'browser/page-errors.json').read_text())
 requests=json.loads((p/'browser/requests.json').read_text());responses=json.loads((p/'browser/responses.json').read_text());http=json.loads((p/'browser/local-http-status-preassert.json').read_text())
 assert re.fullmatch(r'http://127\.0\.0\.1:[0-9]+',http['base'])
 assert len(requests)==r['requests'] and len(responses)==r['responses']
 assert http['requests']==[x for x in requests if x['url'].startswith(http['base']+'/')] and http['responses']==[x for x in responses if x['url'].startswith(http['base']+'/')]
 ids=lambda rows:collections.Counter((x['requestID'],x['page'],x['url']) for x in rows)
 assert ids(http['requests'])==ids(http['responses']) and len(http['requests'])==len(http['responses'])==len(ids(http['requests']))
 assert all(x.get('status')==200 and x.get('requestID') is not None and 'bodyError' not in x and 'failure' not in x for x in http['responses'])
 raws=json.loads((p/'browser/raws.json').read_text())
 if k=='consent':
  malformed=[x for x in raws if x['kind']=='corrupt']
  assert [x['name'] for x in malformed]==['corrupt-original','corrupt-after-download','corrupt-before-repair'] and all(x['raw'] is None and x['rawMalformed']==marker for x in malformed)
  assert (p/'browser/downloads/forensic-corrupt.utf16le').read_bytes()==b''.join(x.to_bytes(2,'little') for x in units)
 else:assert not any(x['kind']=='corrupt' for x in raws)
 assert required<=set(r['groups']),(k,required-set(r['groups']))
 groups=json.loads((p/'browser/groups.json').read_text())
 if k=='authority':
  for kind in ['B-to-A','clear-to-A']:
   q=json.loads((p/'browser'/f'captured-{kind}-final-receipt.json').read_text());before=json.loads((p/'browser'/f'captured-{kind}-receipt.json').read_text())
   pre,mid,end=q['orderedEvent'];assert pre==q['beforeEvent']==before['beforeEvent']
   assert [x['phase'] for x in (pre,mid,end)]==['capture-before-source','capture-after-source','noncapture-after-theme']
   assert all(x['isTrusted'] and x['eventPhase']==2 and x['targetIsWindow'] and x['currentTargetIsWindow'] and x['area']=='local' and x['sequence']==pre['sequence'] and x['raw']==pre['raw'] and x['reads']==pre['reads'] and x['draws']==pre['draws'] and x['writes']==0 for x in (pre,mid,end))
   assert pre['dom']['authority']=='true' and all(x['dom']['authority']=='false' and x['dom']['display']=='none' and x['dom']['hidden'] and x['dom']['aria']=='true' for x in (mid,end))
   final=q['final'];trace=final['readTrace'];assert len(trace)==pre['reads']==final['reads'] and [t['ordinal'] for t in trace]==list(range(1,len(trace)+1))
   assert final['raw']==pre['raw'] and not final['writes'] and final['draws'].get('gt2-voxel-canvas',0)==pre['draws'] and q['lease']['distinct'] and q['lease']['acquired']
   assert any(before['sourceBundle'] in t['stack'] for t in trace)
  loc=json.loads((p/'actual-compiled-locator.json').read_text());source=loc['deferredTimer'];bundle=http['base']+source['path']
  assert source['path']==loc['path'] and 'setTimeout(' in source['schedule']['text'] and 'clearTimeout(' in source['cancel']['text']
  def native_site(stack,site):
   return any(int(line)==site['line'] and site['columnStart']<=int(col)<=site['columnEnd'] for line,col in re.findall(re.escape(bundle)+r':(\d+):(\d+)',stack))
  healthy=json.loads((p/'browser/healthy-deferred-theme-preassert.json').read_text());assert healthy['source']==source
  assert [x['wanted'] for x in healthy['observations']]==['dark','light','dark']
  colors={}
  for h in healthy['observations']:
   before,after,wanted=h['before'],h['after'],h['wanted'];rows=[x for x in h['timers'] if x['sourceMatch']]
   assert h['timers']==after['themeTimers'][len(before['themeTimers']):] and rows and not after['themeTimerOverflow']
   assert all(x['after'] is not None and x['deliveries']==1 and x['cancel'] is None and x['error'] is None and native_site(x['stack'],source['schedule']) for x in rows)
   t=rows[-1];assert t['delay']==0 and t['extraArgs']==0 and t['id'] is not None and t['callback'] and t['scheduled']['at']<=t['before']['at']<=t['after']['at']
   assert t['scheduled']['theme']==t['before']['theme']==t['after']['theme']==wanted and t['before']['authority']==t['after']['authority']=='true'
   assert t['after']['reads']>t['before']['reads'] and t['after']['writes']==t['before']['writes'] and before['raw']==after['raw'] and before['writes']==after['writes']
   assert after['dom']['authority']=='true' and after['dom']['display']!='none' and after['dom']['theme']==wanted and after['draws']['gt2-voxel-canvas']>before['draws']['gt2-voxel-canvas']
   assert any(e['type']=='click' and e['isTrusted'] and e['themeToggle'] and e['at']<=t['scheduled']['at'] for e in after['events'][len(before['events']):])
   colors[wanted]=h['backdrop']
  assert colors['light']['css']!=colors['dark']['css'] and len(colors['light']['pixels'])==len(colors['dark']['pixels']) and max(sum(a)-sum(b) for a,b in zip(colors['light']['pixels'],colors['dark']['pixels']))>=60
  retired=json.loads((p/'browser/retired-deferred-theme-preassert.json').read_text());assert retired['source']==source
  pre,mid,end=retired['orderedEvent'];assert pre==retired['oldEvent'] and pre['key'] is None
  assert retired['orderedEvent']==q['orderedEvent'] and retired['beforeRetiredToggle']==q['final']
  before,after=retired['beforeRetiredToggle'],retired['afterRetiredToggle']
  assert not before['themeTimerOverflow'] and not after['themeTimerOverflow'] and len(retired['pendingDuringClear'])==1
  t=retired['pendingDuringClear'][0];c=t['cancel']
  assert t in before['themeTimers'] and t['sourceMatch'] and native_site(t['stack'],source['schedule']) and c and c['sourceMatch'] and native_site(c['stack'],source['cancel'])
  assert t['delay']==0 and t['extraArgs']==0 and t['id'] is not None and t['callback'] and t['deliveries']==0 and t['before'] is None and t['after'] is None and t['error'] is None
  assert pre['at']<=t['scheduled']['at']<=c['at']<=mid['at']<=end['at'] and t['scheduled']['storageSequence']==c['storageSequence']==pre['sequence']
  assert t['scheduled']['theme']=='light' and t['scheduled']['authority']=='true' and t['scheduled']['reads']==c['reads']==pre['reads'] and t['scheduled']['writes']==c['writes']==0 and t['scheduled']['draws']==c['draws']==pre['draws']
  assert before['raw']==after['raw']==pre['raw'] and before['writes']==after['writes']==[] and before['reads']==after['reads']==pre['reads'] and before['readTrace']==after['readTrace']
  assert before['draws']['gt2-voxel-canvas']==after['draws']['gt2-voxel-canvas']==pre['draws'] and before['themeTimers']==after['themeTimers'] and retired['postRetireTimers']==[]
  assert before['dom']['theme']=='light' and after['dom']['theme']==retired['latestGlobalTheme']=='dark'
  assert after['dom']['authority']=='false' and after['dom']['display']=='none' and after['dom']['hidden'] and after['dom']['aria']=='true' and not any(x['isCanvas'] for x in after['dom']['owner'])
  assert any(e['type']=='click' and e['isTrusted'] and e['themeToggle'] for e in after['events'][len(before['events']):])
  pix=retired['pixels'];assert len(set(map(tuple,pix['samplePixels'])))==1 and len(set(map(tuple,pix['priorPixels'])))>1
 if k=='visual':
  for item in groups:
   if item['group'].startswith('actual-native-GT2_'):
    plan=item['planned'];actual=item['actual'];name=item['group'].removeprefix('actual-native-')
    assert len(plan['samples'])==9 and all(x['own'] and x['mapped']==name and x['isMesh'] and not x['nonphysicalMarker'] for x in plan['samples'])
    assert len(plan['nonphysical'])==3 and {x['name'] for x in plan['nonphysical']}=={'Computed lattice reference grid','Computed scan center lines','Exact input sample centers'}
    assert all(x['actualIntersections']==0 for x in plan['nonphysical']) and plan['lineThreshold']==plan['pointThreshold']==1
    assert actual['mapped']==name and actual['isMesh'] and not actual['nonphysicalMarker'] and item['event']['isTrusted']
   if item['group'].startswith('native-glyph-pixels-'):
    rct=item['receipt'];measure=rct['actualMeasurements'];source=rct['nativeSourceObservation']['labels']
    assert set(measure)==set(source)
    for n,m in measure.items():
     assert source[n]['paddedRaster'] is True and m['actualBrightGlyphSamples']>=8 and m['actualGlyphPixelHeight']>=8 and m['visibleSourceBackgroundSamples']>=8 and m['actualBrightGlyphSamples']*2>=m['visibleSourceGlyphSamples'] and m['medianContrast']>=35
 if k=='lifecycle':
  h=json.loads((p/'browser/home-native-body-completion-preassert.json').read_text());assert h['nativeLoadAndNetworkIdle'] and not h['waiting']
  assert len(h['requests'])==len(h['responses']) and {x['requestID'] for x in h['requests']}=={x['requestID'] for x in h['responses']}
  assert all(x['status']==200 and x['sameDist'] and x['sha256']==x['distSHA256'] and x['bytes']>0 for x in h['responses'])
  assert all(any('/_astro/'+n in x['url'] and x['type']=='script' for x in h['responses']) for n in ['hooks.module.','preact.module.','jsxRuntime.module.','preload-helper.'])
 assert (p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes()
 assert sha((p/'node22-seeds.json').read_bytes())=='674cd9de693114245cadd7841a02dba55323b044d69df34c2bd63c6ea41e1904'
 assert (p/'actual-node22.json').read_bytes()==(p/'actual-node24.json').read_bytes()
 for n in ['node22-tests.log','node24-tests.log']:
  t=(p/n).read_text();assert '# pass 31' in t and '# fail 0' in t,(k,n)
 images=json.loads((p/'browser/images.json').read_text());assert len(images)==r['images']
 for i in images:
  f=p/'browser'/i['path'];assert sha(f.read_bytes())==i['sha256'] and list(Image.open(f).size)==i['size'],(k,i)
 summary[k]={'groups':len(r['groups']),'raws':r['raws'],'images':len(images),'postDualSHA256':sha((p/'actual-node22.json').read_bytes()),'external':external,'inventorySHA256':sha((p/'inventory.json').read_bytes()),'consoleLevels':r['consoleLevels']}
assert len(list(root.glob('gt2-0601-*')))==len(cases)
print(json.dumps({'verified':True,'distinctCases':summary,'scope':'actual software standard-dist cases; independent visual/physical review separate'},indent=2))
