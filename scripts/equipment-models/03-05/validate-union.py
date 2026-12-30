#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,pathlib,statistics,sys
from PIL import Image
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','knownArchive','scene','metrics','lastFrame','lastInput']
EXPECTED={
 'normal':['physical-placement','source-dummy-default','source-button-misaligned','passive-fixed_handle','passive-chamber_witness','physical-removal','tangent-source','exact-reload-export'],
 'ideal':['ideal-zero','ideal-hundred','ideal-double-no-dry-mutation','ideal-hold','ideal-stop','cap-safe-cleanup'],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':['untrusted-buffer-negative','malformed-import-before-consent','trusted-cancel-no-write','trusted-whole-import-exact','peer-before-affirmative-valid','damaged-exact-utf16-forensic','peer-before-affirmative-damaged','explicit-corrupt-repair'],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','hold','failed-hold','peer-restore','dry-transfer']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['body','guard','door','gauge','gauge-top','button','park']],
 'narrow':[f'{p}-charts-{t}-{w}' for p in ['native','longest'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['savannah-s100.glb','solver.mjs'] for x in [f'digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='9a8a475e897435a7969c9b65cb51b70831d5bc3aa7501fdd05fa101ba963496d'
SOLVER_SHA='18971b5cf3504f2199346e6e9183601ae1b8e82f261d4a8d24cf6d3e7ce1fd2c'
TAMPER_SHA='795123ced4dceb017365b2febe093b636fa5b7d641ce57ba9ef83cb292f6876d'
SOLVER_PATH='/equipment/03-05/solver.mjs'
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
def independent_blob_gate(base,responses,documents,integrity):
 # Independently correlate actual source response-body receipt and exact native
 # module Blob lifecycle. No blanket URL scheme exemption, no external origin.
 http={i:r for i,r in enumerate(responses) if r['url']==base+SOLVER_PATH}
 demand(http and all(r['status']==200 and 'sha256' in r and 'bodyError' not in r for r in http.values()),'missing actual solver HTTP body')
 objects={};seen_docs=set()
 for d in documents:
  demand(d['origin']==base and d['documentId'] not in seen_docs,'wrong or duplicate actual document');seen_docs.add(d['documentId'])
  for o in d['objects']:
   if o['type']!='text/javascript':continue
   u=o['url'];demand(u.startswith('blob:'+base+'/') and o['origin']==base and u not in objects and o['size']==o['observedBytes']==2054 and o['sha256']==SOLVER_SHA and o['revokedAt'] is not None and o['createdAt']<=o['revokedAt'] and '/equipment-prototypes/03-05/current/app.mjs' in o['stack'],'wrong actual solver Blob lifecycle');objects[u]=(d,o)
 used=set();matched=[]
 for i,r in enumerate(responses):
  u=r['url']
  if u.startswith(base+'/'):continue
  demand(u.startswith('blob:'+base+'/') and u in objects and r.get('status')==200 and r.get('resourceType')=='script','external/unexpected/unmatched Blob response');d,o=objects[u];demand(u not in used and d['page']==r['page'],'duplicate or foreign-page solver Blob')
  candidates=[j for j,h in http.items() if j<i and h['page']==r['page'] and (h['bytes'],h['sha256'])==(2054,SOLVER_SHA) and j not in {m['httpIndex'] for m in matched}];demand(candidates,'no exact preceding native source HTTP body');j=candidates[-1];used.add(u);matched.append({'blobURL':u,'page':r['page'],'documentId':d['documentId'],'httpIndex':j,'blobIndex':i,'http':http[j],'blob':o,'response':r})
 demand(used==set(objects),'unobserved source Blob')
 if integrity:demand(not objects and len(http)==len(documents)==2 and sorted((r['bytes'],r['sha256']) for r in http.values())==[(2054,SOLVER_SHA),(2064,TAMPER_SHA)],'exact expected tamper-body/no module execution')
 else:demand(len(matched)==len(http)==len(documents) and all((r['bytes'],r['sha256'])==(2054,SOLVER_SHA) for r in http.values()),'actual one verified source per document')
 return matched

def file_receipt(d,g,native):
 x=g['file'];p=(d/x['fixture']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'missing exact native fixture bytes');b=p.read_bytes();f=x['file'];demand(len(b)==x['expectedBytes']==f['bytes']==f['size'] and SHA(b)==x['expectedSHA']==f['sha256'] and x['beforeRaw']==x['afterRaw'],'exact chosen bytes/current raw');es=[e for e in x['events'] if e['id']=='file-session' and e['type'] in ['input','change']];demand({e['type'] for e in es}=={'input','change'} and all(e['isTrusted'] is native for e in es),'native/untrusted negative event proof');demand(any(e['type']=='click' and e['id'] in ['import-btn','repair-btn'] and e['isTrusted'] for e in x['events']),'actual trusted chooser opening');demand((x['mode']=='native local filesystem path chooser' and f['name']==p.name) if native else x['mode']=='explicit synthetic payload-buffer negative','wrong actual chooser fixture mode')


def validate(root,run,revision):
 seen=[];metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[]
 for case in EXPECTED:
  p=root/f'savannah-v4-{case}';demand(p.is_dir(),f'missing case {case}');rec=read(p/'runner.json');res=read(p/'browser/case-result.json');demand(rec['run']==run and rec['attempt']=='1' and rec['sha']==revision and rec['case']==case and rec['job']=='capture','wrong current-run provenance');demand(res['case']==case and res['revision']==revision and res['pass'] and res['rawSourceOnly'] is False and res['actualHardware'] is False and res['actualProcess'] is False,'not exact current standard dist pass');demand(rec['runnerName'] and 'trackingID' in rec,'runner receipt absent');worker_receipts.append(rec);seen.append(case)
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'actual native WebGL2 receipts')
  d=p/'browser';groups=read(d/'groups.json');g=check_groups(case,groups);demand(not read(d/'page-errors.json'),'page errors');images(groups,d,allimages);prov=read(d/'provenance.json');demand(prov['published']['scope']=='actual standard npm build dist, not raw public' and prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'] and all(v['sourceEqual'] for k,v in prov.items() if k!='published'),'not actual published source provenance');responses=read(d/'responses.json');base=res['url'].split('/equipment-prototypes/')[0];documents=read(d/'blob-provenance.json');actual=independent_blob_gate(base,responses,documents,case=='integrity');claimed=read(d/'verified-solver-provenance.json');demand(claimed['origin']==base and claimed['matchedSolverBlobs']==actual,'independent actual Blob receipt mismatch');demand(any(x.get('status')==200 and '/scripts/viewer-theme.js' in x['url'] for x in responses),'no actual shared viewer load');demand(any(x.get('status')==200 and '/vendor/three/three.module.js' in x['url'] for x in responses),'no actual published Three load')
  for n in ['equipment/03-05/savannah-s100.glb','equipment/03-05/solver.mjs','equipment/03-05/example-fit.json']:
   demand(any(x.get('status')==200 and '/'+n in x['url'] for x in responses),f'actual source response absent {n}')
  for runtime in ['node22','node24']:
   s=read(p/f'{runtime}-seeds.json');demand(s['canonicalSha256']==CANONICAL and SHA(s['canonical'].encode())==CANONICAL and len(json.loads(s['canonical'])['rows'])==12,'runtime canonical corpus');log=(p/f'{runtime}-tests.log').read_text();demand('# pass 62' in log and '# fail 0' in log and 'historical missing NORMAL uses exact flat-shading' in log and 'separate ideal-only gutter preserves exact valid longest tick' in log and 'retained actual V3 radial collision reproduced' in log,'dual corrected source test result');demand(s['records']['longest']['diagnostic']['ideal']['totalPm']==39999999 and s['records']['longest']['diagnostic']['ideal']['addedPm']==39996000,'exact longest source seed')
  a22=(p/'node22-seeds.json').read_bytes();a24=(p/'node24-seeds.json').read_bytes();demand(a22==a24,'dual exact seeds')
  if case=='normal':
   first=g['physical-placement'];last=g['physical-removal'];id1=first['audit']['metrics'];id2=last['audit']['metrics'];demand(id1['dummyUUID']==id2['dummyUUID'] and id1['meshes']==id2['meshes'] and id2['dummyLocal']==[.365,.747,-.032],'same source return');demand(any(b['timestamp']-a['timestamp']>=1000 for a,b in zip(first['frames'],first['frames'][1:])),'actual source RAF stall');demand(g['source-dummy-default']['audit']['diagnostic']['fit']['result']['marginMm']==1 and g['source-button-misaligned']['audit']['diagnostic']['fit']['result']['marginMm']==-4 and g['tangent-source']['audit']['diagnostic']['fit']['result']['marginMm']==0,'original fit cases');blob=(d/'downloads/default-original.json').read_bytes();demand(len(blob)==576 and SHA(blob)=='aeb354ecedec5e2858fd328ef3c6d04ce2910b784d9eb6dc1cd32fa1d9b51e12','exact archive');demand((d/'downloads/current-session.json').read_text()==g['exact-reload-export']['audit']['raw'],'exact reload/export');
   for name in ['physical-placement','source-dummy-default','source-button-misaligned','passive-fixed_handle','passive-chamber_witness','physical-removal']:demand(g[name]['ray']['actual']['input']['trusted'] and g[name]['ray']['actual']['event']['isTrusted'] and all(x['own'] for x in g[name]['ray']['samples']),'actual native source pointer')
  if case=='ideal':
   for n,added,total in [('ideal-zero',0,2400),('ideal-hundred',10000,12400),('ideal-double-no-dry-mutation',20000,22400)]:
    z=g[n]['audit']['diagnostic']['ideal'];demand(z['addedPm']==added and z['totalPm']==total and z['authoritative'] is False and z['actualFilmCreated'] is False,'separate ideal integer math')
   demand(len(raw(g['cap-safe-cleanup']['audit']['raw'])['journal'])==192 and g['cap-safe-cleanup']['audit']['checkpoint']['positioned'] is False,'cap cleanup')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'actual exact shared callback source');demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['before']['raw']==h['after']['raw'] and h['before']['writes']==h['after']['writes'],'healthy actual draw');demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual adversarial before-notification zero draw');z=s['after']['dom'];demand(z['visibility']=='hidden' and z['body']=='Unavailable' and z['fitChildren']==z['idealChildren']==0 and z['exportDisabled'] and z['placeText']=='Dry placement unavailable' and z['placeDisabled'],'immediate hidden DOM');demand(not g[EXPECTED[case][1]]['audit']['lease'] and not any(x['name']=='bts.instrument.03-05.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'released actual writer')
  if case=='authority':
   for n in EXPECTED[case][:42]:
    x=g[n]['first'];expected=True if n.endswith('-unknownSaved') else False if any(n.endswith('-'+k) for k in GETTERS[:6]) else None;demand(x['first']==expected and x['after']['writes']==x['writes'] and x['after']['storageEvents']==x['events'] and x['after']['dom']['visibility']=='hidden' and x['after']['dom']['placeText']=='Dry placement unavailable' and x['after']['dom']['placeDisabled'],'first getter receipt')
  if case=='consent':
   demand((d/'downloads/damaged-original.utf16le.bin').read_bytes()==bytes([65,0,0,0,0,216,66,0,0,220,13,0,10,0]),'exact corrupt numeric UTF16LE')
   for name in EXPECTED[case]:
    if name!='damaged-exact-utf16-forensic':file_receipt(d,g[name],name!='untrusted-buffer-negative')
   z=g['untrusted-buffer-negative'];demand(not z['audit']['writes'] and z['audit']['raw']==z['file']['beforeRaw'],'untrusted chooser no mutation')
  if case=='gl':
   for name in EXPECTED[case][1:]:
    row=g[name];demand(any(x['type']=='webglcontextlost' and x['isTrusted'] and x['nativeLost'] for x in row['lost']['events']) and any(x['type']=='webglcontextrestored' and x['isTrusted'] and x['nativeLost'] is False for x in row['end']['events']),'genuine native loss/restore')
  if case in ['broad','macros']:
   for group in groups:
    m,n=match(group);metrics+=m;pairs+=n
    for row in group['rows']:
     sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'],'actual native draw missing')
     if row['mode']=='prior' or row['mode']=='refined' and row['view'] not in ['gauge','gauge-top','button','park']:
      demand(sh['after']['flatDraws']>sh['before']['flatDraws'] and any(x['define'] and x['derivatives'] for x in sh['after']['flatShaders']),'actual derivative flat-shading program draw missing')
   if case=='broad':
    prior=next(x for x in g['matched-light-front']['rows'] if x['mode']=='prior');pixels=prior['historicalFacePixels'];demand(pixels['priorActualPNG_SHA256']=='2f568e9a2fb064adfacba0c7dee6ef571ae955a61649b483378aa8fee8187dc9','wrong old actual black baseline');im=Image.open(d/prior['image']['file']).convert('RGB');expected_rects=[[482,482,519,519],[582,682,619,719],[532,932,569,969]];demand([x['rect'] for x in pixels['patches']]==expected_rects,'changed fixed same-camera historical pixel patches')
    for x in pixels['patches']:
     src=list(im.crop(tuple(x['rect'])).getdata());luma=[.2126*r+.7152*g+.0722*b for r,g,b in src];demand(len(src)==x['count']==1369 and statistics.median(luma)==x['medianLuma'] and [statistics.median(v[k] for v in src) for k in range(3)]==x['medianRGB'] and sum(v>25 for v in luma)/len(luma)==x['nonBlackFraction'] and x['priorExactV2MedianRGB']==[0,0,0] and x['medianLuma']>=32 and x['nonBlackFraction']>=.95,'actual corrected historical cabinet raster evidence missing')
  if case=='narrow':
   for row in groups:
    q=row['metric'];demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['viewportImage']['size']==q['viewport'],'real narrow no overflow/full viewport');demand(len(q['charts'])==2,'both charts');charts+=len(q['charts']);demand(all((x['width'] if x['transform'] else x['height'])>=9 for c in q['charts'].values() for x in c['texts']),'actual glyph dimensions')
    longest=row['group'].startswith('longest-');added,total=(39996000,39999999) if longest else (16851,17406);demand(q['fixture']==('longest' if longest else 'both') and q['state']['ideal']['addedPm']==added and q['state']['ideal']['totalPm']==total and q['state']['ideal']['authoritative'] is False,'exact ideal chart science')
    for name,c in q['charts'].items():
     text=c['texts'];l,t,r,b=c['rect'];demand(text and all(x['rect'][0]>=l-.01 and x['rect'][2]<=r+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in text),'actual chart label bounds')
     for i,x in enumerate(text):
      for y in text[i+1:]:
       a,b=x['rect'],y['rect'];demand(min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,'actual chart label overlap')
     if name=='ideal-plot':demand(c['added']==str(added) and c['total']==str(total) and c['trace'] and (not longest or any(x['text']=='9999.9998' for x in text)),'exact longest valid native chart tick')
     else:demand(c['ref']=='56' and c['dummy']=='100' and json.loads(c['config'])['offsetXmm']==3,'unchanged fit chart data')
  if case=='integrity':
   for n in ['savannah-s100.glb','solver.mjs']:
    d1=g['digest-refusal-'+n]['audit'];r=g['independent-icon-'+n]['receipt'];demand(d1['unknown'] and not d1['writes'] and not d1['writable'] and r['status']==200 and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','tamper/refusal and separate icon')
  summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('savannah-v4-*'))=={f'savannah-v4-{x}' for x in EXPECTED},'wrong case artifact union');demand((metrics,pairs,charts)==(35,22,32),'complete metric/pair/chart union');return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Runner Worker UUIDs must be independently verified from each job log; guest hostname/tracking receipt not considered physical isolation evidence','metrics':metrics,'pairs':pairs,'charts':charts,'uniquePngs':len(allimages),'scope':'Actual standalone standard build; no native Palace, physical Quest, actual ALD or calibration claim'}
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
 import copy
 local='http://127.0.0.1:8123';u='blob:'+local+'/1234';h={'url':local+SOLVER_PATH,'page':'p1','status':200,'bytes':2054,'sha256':SOLVER_SHA};rr={'url':u,'page':'p1','status':200,'resourceType':'script'};obj={'url':u,'type':'text/javascript','size':2054,'observedBytes':2054,'sha256':SOLVER_SHA,'origin':local,'createdAt':1,'revokedAt':2,'stack':'/equipment-prototypes/03-05/current/app.mjs?viewer-theme=1'};doc={'documentId':'doc1','origin':local,'page':'p1','objects':[obj]};assert len(independent_blob_gate(local,[h,rr],[doc],False))==1
 for kind in ['foreign','arbitrary','digest','no-revoke','wrong-page','no-http','duplicate','unobserved','wrong-type']:
  res,docs=copy.deepcopy(([h,rr],[doc]));
  if kind=='foreign':res[1]['url']='blob:http://127.0.0.1:8124/1234'
  if kind=='arbitrary':res[1]['url']='blob:'+local+'/unknown'
  if kind=='digest':docs[0]['objects'][0]['sha256']='0'*64
  if kind=='no-revoke':docs[0]['objects'][0]['revokedAt']=None
  if kind=='wrong-page':res[1]['page']='p2'
  if kind=='no-http':res.pop(0)
  if kind=='duplicate':res.append(res[1])
  if kind=='unobserved':res.pop(1)
  if kind=='wrong-type':res[1]['resourceType']='image'
  try:independent_blob_gate(local,res,docs,False)
  except AssertionError:pass
  else:raise AssertionError('unsafe Blob provenance accepted '+kind)
 print('strict missing/duplicate/order/nonmatching-camera and nine unsafe native Blob provenance negatives passed')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  result=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['cases','workerReceipts']},indent=2))
