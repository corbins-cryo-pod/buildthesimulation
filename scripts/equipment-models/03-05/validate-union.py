#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,pathlib,sys
from PIL import Image
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','knownArchive','scene','metrics','lastFrame','lastInput']
EXPECTED={
 'normal':['physical-placement','source-dummy-default','source-button-misaligned','passive-fixed_handle','passive-chamber_witness','physical-removal','tangent-source','exact-reload-export'],
 'ideal':['ideal-zero','ideal-hundred','ideal-double-no-dry-mutation','ideal-hold','ideal-stop','cap-safe-cleanup'],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':['malformed-import-before-consent','trusted-cancel-no-write','trusted-whole-import-exact','peer-before-affirmative-valid','damaged-exact-utf16-forensic','peer-before-affirmative-damaged','explicit-corrupt-repair'],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','hold','failed-hold','peer-restore','dry-transfer']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['body','guard','door','gauge','gauge-top','button','park']],
 'narrow':[f'native-charts-{t}-{w}' for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['savannah-s100.glb','solver.mjs'] for x in [f'digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='9a8a475e897435a7969c9b65cb51b70831d5bc3aa7501fdd05fa101ba963496d'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v in ['gauge','gauge-top','button','park'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
 for x in rows:
  demand(all(x['scene'][k]==r['scene'][k] for k in FIELDS) and x['raw']==r['raw'],'not common camera/raw');demand(x['backing']==[1600,1200] and x['client']==[1600,1200] and x['dpr']==1 and x['image']['size']==[1600,1200] and all(x['hits']) and all(q==int(q) for q in x['docRect']),'actual metric screenshot geometry');demand('boxNdc' in x and 'wholeBoxClipped' in x,'explicit bounds/clip')
 return len(rows),g['pairs']
def images(obj,path,found):
 if isinstance(obj,list):
  for v in obj:images(v,path,found)
 elif isinstance(obj,dict):
  if {'file','sha256','size'}<=obj.keys():
   f=(path/obj['file']).resolve();demand(f.is_relative_to(path.resolve()) and f.is_file(),'missing/unsafe image');demand(SHA(f.read_bytes())==obj['sha256'] and list(Image.open(f).size)==obj['size'],'image bytes/geometry mismatch');found.add(str(f))
  for v in obj.values():images(v,path,found)
def read(p):return json.loads(p.read_text())
def raw(x):return json.loads(x)
def validate(root,run,revision):
 seen=[];metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[]
 for case in EXPECTED:
  p=root/f'savannah-v2-{case}';demand(p.is_dir(),f'missing case {case}');rec=read(p/'runner.json');res=read(p/'browser/case-result.json');demand(rec['run']==run and rec['attempt']=='1' and rec['sha']==revision and rec['case']==case and rec['job']=='capture','wrong current-run provenance');demand(res['case']==case and res['revision']==revision and res['pass'] and res['rawSourceOnly'] is False and res['actualHardware'] is False and res['actualProcess'] is False,'not exact current standard dist pass');demand(rec['runnerName'] and 'trackingID' in rec,'runner receipt absent');worker_receipts.append(rec);seen.append(case)
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'actual native WebGL2 receipts')
  d=p/'browser';groups=read(d/'groups.json');g=check_groups(case,groups);demand(not read(d/'page-errors.json'),'page errors');images(groups,d,allimages);prov=read(d/'provenance.json');demand(prov['published']['scope']=='actual standard npm build dist, not raw public' and prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'] and all(v['sourceEqual'] for k,v in prov.items() if k!='published'),'not actual published source provenance');responses=read(d/'responses.json');base=res['url'].split('/equipment-prototypes/')[0];demand(all(x['url'].startswith(base+'/') for x in responses),'external request');demand(any(x.get('status')==200 and '/scripts/viewer-theme.js' in x['url'] for x in responses),'no actual shared viewer load');demand(any(x.get('status')==200 and '/vendor/three/three.module.js' in x['url'] for x in responses),'no actual published Three load')
  for n in ['equipment/03-05/savannah-s100.glb','equipment/03-05/solver.mjs','equipment/03-05/example-fit.json']:
   demand(any(x.get('status')==200 and '/'+n in x['url'] for x in responses),f'actual source response absent {n}')
  for runtime in ['node22','node24']:
   s=read(p/f'{runtime}-seeds.json');demand(s['canonicalSha256']==CANONICAL and SHA(s['canonical'].encode())==CANONICAL and len(json.loads(s['canonical'])['rows'])==12,'runtime canonical corpus');log=(p/f'{runtime}-tests.log').read_text();demand('# pass 57' in log and '# fail 0' in log,'dual source test result')
  a22=(p/'node22-seeds.json').read_bytes();a24=(p/'node24-seeds.json').read_bytes();demand(a22==a24,'dual exact seeds')
  if case=='normal':
   first=g['physical-placement'];last=g['physical-removal'];id1=first['audit']['metrics'];id2=last['audit']['metrics'];demand(id1['dummyUUID']==id2['dummyUUID'] and id1['meshes']==id2['meshes'] and id2['dummyLocal']==[.365,.747,-.032],'same source return');demand(any(b['timestamp']-a['timestamp']>=1000 for a,b in zip(first['frames'],first['frames'][1:])),'actual source RAF stall');demand(g['source-dummy-default']['audit']['diagnostic']['fit']['result']['marginMm']==1 and g['source-button-misaligned']['audit']['diagnostic']['fit']['result']['marginMm']==-4 and g['tangent-source']['audit']['diagnostic']['fit']['result']['marginMm']==0,'original fit cases');blob=(d/'downloads/default-original.json').read_bytes();demand(len(blob)==576 and SHA(blob)=='aeb354ecedec5e2858fd328ef3c6d04ce2910b784d9eb6dc1cd32fa1d9b51e12','exact archive');demand((d/'downloads/current-session.json').read_text()==g['exact-reload-export']['audit']['raw'],'exact reload/export');
   for name in ['physical-placement','source-dummy-default','source-button-misaligned','passive-fixed_handle','passive-chamber_witness','physical-removal']:demand(g[name]['ray']['actual']['input']['trusted'] and g[name]['ray']['actual']['event']['isTrusted'] and all(x['own'] for x in g[name]['ray']['samples']),'actual native source pointer')
  if case=='ideal':
   for n,added,total in [('ideal-zero',0,2400),('ideal-hundred',10000,12400),('ideal-double-no-dry-mutation',20000,22400)]:
    z=g[n]['audit']['diagnostic']['ideal'];demand(z['addedPm']==added and z['totalPm']==total and z['authoritative'] is False and z['actualFilmCreated'] is False,'separate ideal integer math')
   demand(len(raw(g['cap-safe-cleanup']['audit']['raw'])['journal'])==192 and g['cap-safe-cleanup']['audit']['checkpoint']['positioned'] is False,'cap cleanup')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'actual exact shared callback source');demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['before']['raw']==h['after']['raw'] and h['before']['writes']==h['after']['writes'],'healthy actual draw');demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual adversarial before-notification zero draw');z=s['after']['dom'];demand(z['visibility']=='hidden' and z['body']=='Unavailable' and z['fitChildren']==z['idealChildren']==0 and z['exportDisabled'],'immediate hidden DOM');demand(not g[EXPECTED[case][1]]['audit']['lease'] and not any(x['name']=='bts.instrument.03-05.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'released actual writer')
  if case=='authority':
   for n in EXPECTED[case][:42]:
    x=g[n]['first'];expected=True if n.endswith('-unknownSaved') else False if any(n.endswith('-'+k) for k in GETTERS[:6]) else None;demand(x['first']==expected and x['after']['writes']==x['writes'] and x['after']['storageEvents']==x['events'] and x['after']['dom']['visibility']=='hidden','first getter receipt')
  if case=='consent':demand((d/'downloads/damaged-original.utf16le.bin').read_bytes()==bytes([65,0,0,0,0,216,66,0,0,220,13,0,10,0]),'exact corrupt numeric UTF16LE');
  if case=='gl':
   for name in EXPECTED[case][1:]:
    row=g[name];demand(any(x['type']=='webglcontextlost' and x['isTrusted'] and x['nativeLost'] for x in row['lost']['events']) and any(x['type']=='webglcontextrestored' and x['isTrusted'] and x['nativeLost'] is False for x in row['end']['events']),'genuine native loss/restore')
  if case in ['broad','macros']:
   for row in groups:m,n=match(row);metrics+=m;pairs+=n
  if case=='narrow':
   for row in groups:
    q=row['metric'];demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1],'real narrow no overflow');demand(len(q['charts'])==2,'both charts');charts+=len(q['charts']);demand(all((x['width'] if x['transform'] else x['height'])>=9 for c in q['charts'].values() for x in c['texts']),'actual glyph ink')
  if case=='integrity':
   for n in ['savannah-s100.glb','solver.mjs']:
    d1=g['digest-refusal-'+n]['audit'];r=g['independent-icon-'+n]['receipt'];demand(d1['unknown'] and not d1['writes'] and not d1['writable'] and r['status']==200 and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','tamper/refusal and separate icon')
  summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('savannah-v2-*'))=={f'savannah-v2-{x}' for x in EXPECTED},'wrong case artifact union');demand((metrics,pairs,charts)==(35,22,16),'complete metric/pair/chart union');return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Runner Worker UUIDs must be independently verified from each job log; guest hostname/tracking receipt not considered physical isolation evidence','metrics':metrics,'pairs':pairs,'charts':charts,'uniquePngs':len(allimages),'scope':'Actual standalone standard build; no native Palace, physical Quest, actual ALD or calibration claim'}
def selftest():
 for case,names in EXPECTED.items():
  g=[{'group':n} for n in names];check_groups(case,g)
  for bad in [g[:-1],g+[g[0]],g[1:]+[g[0]]]:
   if bad==g:continue
   try:check_groups(case,bad)
   except AssertionError:pass
   else:raise AssertionError('incomplete/duplicate/reordered groups wrongly accepted')
 base={k:0 for k in FIELDS};base['position']=[0,0,0];row={'scene':base,'raw':'x','mode':'source','backing':[1600,1200],'client':[1600,1200],'dpr':1,'image':{'size':[1600,1200]},'hits':[True]*9,'docRect':[0,0,1600,1200],'boxNdc':{},'wholeBoxClipped':False};other={**row,'mode':'refined','scene':dict(base)};q={'group':'matched-light-gauge','rows':[row,other],'pairs':1};assert match(q)==(2,1);other['scene']['position']=[.01,0,0]
 try:match(q)
 except AssertionError:pass
 else:raise AssertionError('mismatched camera accepted')
 print('strict group absence/duplicate/order and nonmatching-camera negatives passed')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  result=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['cases','workerReceipts']},indent=2))
