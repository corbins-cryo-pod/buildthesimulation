#!/usr/bin/env python3
"""Require all distinct actual standard-dist evidence cases. No partial-run union."""
import hashlib,json,pathlib,sys,os,collections
from PIL import Image
root=pathlib.Path(sys.argv[1]);cases={
 'normal':{'original-ruler-50-reverse-no-gt2-write','normal-export-reload',*[f'independent-rod-{n}' for n in range(1,6)]},
 'shared':{'actual-original-shared-stale-before-getter'},
 'authority':{'captured-B-to-A','captured-clear-to-A','foreign-session-synthetic-inert','initial-native-read-denial'},
 'consent':{'untrusted-buffer-no-app-read-modal-write','strict-invalid-before-consent-0','strict-invalid-before-consent-1','actual-file-affirm','actual-peer-drift-open-consent','actual-deferred-file-drift','exact-corrupt-UTF16LE-download-repair','real-terminal-reserve-cap127-128'},
 'gl':{'synthetic-GL-inert-actual-healthy-following-render',*[f'pre-event-and-trusted-native-loss-{n}' for n in ['hold','late-drift','quota']],*[f'native-restored-withdrawn-{n}' for n in ['hold','late-drift','quota']]},
 'visual':{'actual-native-static-source-refusal','source-proxy-envelope-actual-not-physical','actual-native-stage-data-geometry','native-same-carrier-return',*[f'actual-native-GT2_{n}' for n in ['Place','Begin','Next','Stop','Release','Recover']],*[f'native-fixed-perspective-{theme}-{v}' for theme in ['light','dark'] for v in ['whole','cabinet','fixture','geometry']],*[f'native-glyph-pixels-{theme}-{v}' for theme in ['light','dark'] for v in ['fixture','geometry']]},
 'narrow':{'narrow-light','narrow-dark','narrow-native-operation'},
 'integrity':{'one-verified-direct-immutable-GLB','same-length-poison-no-authority-or-write'},
 'lifecycle':{'native-pagehide-reentry-recovery','native-pending-offer-pagehide','actual-home-native-body-completion-before-reentry'}
}
summary={};sha=lambda b:hashlib.sha256(b).hexdigest()
units=[65,0,13,10,55296,55357,56832,56320,90];marker={'encoding':'UTF16LE-code-units','units':units}
external={k:os.environ[k] for k in ['GITHUB_RUN_ID','GITHUB_RUN_ATTEMPT','GITHUB_SHA','GITHUB_REF']}
assert external['GITHUB_RUN_ATTEMPT']=='1' and external['GITHUB_REF']=='refs/heads/equipment/qa-06-01-gt2-postactual-434a901'
def validate_transport(v):
 if isinstance(v,str):
  assert all(not 0xD800<=ord(c)<=0xDFFF for c in v),'Malformed raw reached Python/driver as a string'
 elif isinstance(v,list):
  for x in v:validate_transport(x)
 elif isinstance(v,dict):
  if 'rawMalformed' in v:assert 'raw'in v and v['raw'] is None and v['rawMalformed']==marker
  if v.get('encoding')=='UTF16LE-code-units':assert v==marker
  for x in v.values():validate_transport(x)
for k,required in cases.items():
 p=root/f'gt2-0601-{k}';r=json.loads((p/'browser/result.json').read_text());assert r['case']==k and r['verified'] is True and r['error'] is None,k
 runner=json.loads((p/'runner.json').read_text());assert runner['QA_CASE']==k and all(runner[n]==v for n,v in external.items()),(k,runner,external)
 browser=json.loads((p/'browser/browser.json').read_text());assert browser['revision']==external['GITHUB_SHA']
 inventory=json.loads((p/'inventory.json').read_text());assert inventory['case']==k and inventory['external']==external
 paths={str(x.relative_to(p)) for x in p.rglob('*') if x.is_file()}-{'inventory.json'}
 assert paths==set(inventory['files']), (k,paths^set(inventory['files']))
 for rel,v in inventory['files'].items():
  f=p/rel;assert not f.is_symlink() and f.is_file() and f.stat().st_size==v['bytes'] and sha(f.read_bytes())==v['sha256'],(k,rel)
 for f in (p/'browser').rglob('*.json'):validate_transport(json.loads(f.read_text()))
 console=json.loads((p/'browser/console.json').read_text());classification=json.loads((p/'browser/console-classification.json').read_text())
 assert classification['records']==console and classification['nativeLevels']==dict(collections.Counter(x['type'] for x in console))==r['consoleLevels']
 assert classification['pageErrors']==json.loads((p/'browser/page-errors.json').read_text())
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
  t=(p/n).read_text();assert '# pass 29' in t and '# fail 0' in t,(k,n)
 images=json.loads((p/'browser/images.json').read_text());assert len(images)==r['images']
 for i in images:
  f=p/'browser'/i['path'];assert sha(f.read_bytes())==i['sha256'] and list(Image.open(f).size)==i['size'],(k,i)
 summary[k]={'groups':len(r['groups']),'raws':r['raws'],'images':len(images),'postDualSHA256':sha((p/'actual-node22.json').read_bytes()),'external':external,'inventorySHA256':sha((p/'inventory.json').read_bytes()),'consoleLevels':r['consoleLevels']}
assert len(list(root.glob('gt2-0601-*')))==len(cases)
print(json.dumps({'verified':True,'distinctCases':summary,'scope':'actual software standard-dist cases; independent visual/physical review separate'},indent=2))
