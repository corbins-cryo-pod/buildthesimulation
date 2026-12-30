#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,pathlib,statistics,sys
from PIL import Image
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','knownArchive','scene','metrics','lastFrame','lastInput','target','hit']
EXPECTED={
 'normal':['source-native-left-original-exact','source-native-right','passive-front','passive-rear','passive-ruler','exact-ruler-reload-export'],
 'replay':['native-authored-AB-ordered-low-frame','native-authored-ack','native-authored-order','native-authored-BA-ordered','exact-completed-reload','native-preview-hold','native-preview-stop','cap-recovery-exact'],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['captured-roundtrip','captured-clear-key-null','captured-other-area']+[f'captured-accessor-denied-{k}' for k in ['roundtrip','clear','clear-then-restore']]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':[f'valid-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','utf8-bom','malformed-utf8']]+['valid-native-cancel','valid-native-accept-exact','damaged-exact-utf16-forensic']+[f'damaged-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','utf8-bom','malformed-utf8']]+['damaged-native-cancel','damaged-native-accept-exact']+[f'{s}-{k}' for s in ['valid','damaged'] for k in ['peer-notification-cancels','peer-before-native-affirmative']],
 'lifecycle':['synthetic-pagehide-inert','genuine-pagehide-established-writer','actual-native-lock-offered-delayed','genuine-pagehide-delayed-native-offer'],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','hold','failed-hold','peer-restore']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['cabinet','fascia','ruler','tray','tray-top','crossing']],
 'narrow':[f'{o}-charts-{t}-{w}' for o in ['AB','BA'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['bio-x6-gen3.glb','ruler.mjs'] for x in [f'same-length-digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='409ce9a4f07a255f99e035540930047faf718f21f1bf8c8f8fb401b3ad635e4c'
SOLVER_SHA='28f2fbaae7f88f9c1423f900409aaa6612d2212612453a398bdc57d473ea6fe5'
TAMPER_SHA='dacd743411515f7b7ab74b4641019988ef37cd72237414802d64a82dccd924c4'
SOLVER_PATH='/equipment/06-02/ruler.mjs'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v=='ruler' else ['refined'] if v in ['tray','tray-top','crossing'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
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
   u=o['url'];demand(u.startswith('blob:'+base+'/') and o['origin']==base and u not in objects and o['size']==o['observedBytes']==975 and o['sha256']==SOLVER_SHA and o['revokedAt'] is not None and o['createdAt']<=o['revokedAt'] and '/equipment-prototypes/06-02/current/app.mjs' in o['stack'],'wrong actual solver Blob lifecycle');objects[u]=(d,o)
 used=set();matched=[]
 for i,r in enumerate(responses):
  u=r['url']
  if u.startswith(base+'/'):continue
  demand(u.startswith('blob:'+base+'/') and u in objects and r.get('status')==200 and r.get('resourceType')=='script','external/unexpected/unmatched Blob response');d,o=objects[u];demand(u not in used and d['page']==r['page'],'duplicate or foreign-page solver Blob')
  candidates=[j for j,h in http.items() if j<i and h['page']==r['page'] and (h['bytes'],h['sha256'])==(975,SOLVER_SHA) and j not in {m['httpIndex'] for m in matched}];demand(candidates,'no exact preceding native source HTTP body');j=candidates[-1];used.add(u);matched.append({'blobURL':u,'page':r['page'],'documentId':d['documentId'],'httpIndex':j,'blobIndex':i,'http':http[j],'blob':o,'response':r})
 demand(used==set(objects),'unobserved source Blob')
 if integrity:demand(not objects and len(http)==len(documents)==2 and sorted((r['bytes'],r['sha256']) for r in http.values())==sorted([(975,SOLVER_SHA),(975,TAMPER_SHA)]),'exact expected tamper-body/no module execution')
 else:demand(len(matched)==len(http)==len(documents) and all((r['bytes'],r['sha256'])==(975,SOLVER_SHA) for r in http.values()),'actual one verified source per document')
 return matched

def independent_http(base,responses,documents,integrity):
 pins={SOLVER_PATH:(975,SOLVER_SHA),'/equipment/06-02/bio-x6-gen3.glb':(198552,'e17666bd00d5b2880ea9c87561cde6fdb7b79a3d0a81d63756d7b85eda9a33c7'),'/equipment/06-02/example-ruler.json':(412,'5e9ce9463be1ba9f1b2c884ed736723cd1fc9d00d30f56f7bd3ea1dfd785a5b4'),'/equipment/06-02/xr.json':(1933,'d8bb080b8575625ed82261f96ad418748f3bc3f9193cf31d58b1668900677ef8'),'/simulations/crystal-palace/working-models/06-02.glb.gz':(30753,'653ba91b1c94ee6a09959e2663b42085418a7f516d6b94f1219bda9ed7894266')}
 tamper={SOLVER_PATH:(975,TAMPER_SHA),'/equipment/06-02/bio-x6-gen3.glb':(198552,'07366b63331624c0335160f5607a93f3826f7ab0c08957c993d005366734bb6d')}
 result={}
 for path,pin in pins.items():
  rows=[r for r in responses if r['url']==base+path];demand(len(rows)==len(documents) and all(r.get('status')==200 and 'bodyError' not in r and 'sha256' in r for r in rows),'exact actual HTTP receipt missing '+path)
  expected=sorted([pin,tamper[path]]) if integrity and path in tamper else [pin]*len(documents);demand(sorted((r['bytes'],r['sha256']) for r in rows)==expected,'wrong actual source HTTP content '+path);result[path]=rows
 return result
def file_receipt(d,g,native):
 x=g['file'];p=(d/x['fixture']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'missing exact native fixture bytes');b=p.read_bytes()
 demand(len(b)==x['expectedBytes'] and SHA(b)==x['expectedSHA'] and x['beforeRaw']==x['afterRaw'],'expected exact chosen bytes/raw')
 fs=x['files'];demand(len(fs)>=2 and {e['type'] for e in fs}=={'input','change'} and all(e['isTrusted'] is native and e['sha256']==SHA(b) and e['bytes']==e['size']==len(b) for e in fs),'actual selected File bytes and trust')
 es=[e for e in x['events'] if e['id']=='file-session' and e['type'] in ['input','change']];demand({e['type'] for e in es}=={'input','change'} and all(e['isTrusted'] is native for e in es),'native/untrusted choice events');demand(any(e['type']=='click' and e['id'] in ['import-session','repair-session'] and e['isTrusted'] for e in x['events']),'actual trusted chooser opening')
 demand((x['mode']=='native local filesystem path chooser' and all(f['name']==p.name for f in fs)) if native else x['mode']=='explicit synthetic payload-buffer negative','wrong actual chooser mode')
 return b
def neutral(a):
 d=a['dom'];demand(a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None and d['visibility']=='hidden' and d['unknown'] and d['body']=='Unavailable' and d['rulerChildren']==d['geometryChildren']==0 and d['exportDisabled'] and d['orderDisabled'] and d['orderText']=='Order unavailable','unknown saved state leaked or retained authority')
def captured_accessor(d,x,kind):
 key='bts.instrument.06-02.current.v1';r=x['receipt'];a=x['actual'];rows=a['rows'];before=r['before'];seed=r['raw'];target=r['target'];expected=None if kind=='clear' else seed
 demand(r['kind']==kind and r['distinct'] and r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and before['dom']['visibility']=='visible' and before['dom']['rulerChildren']>0 and before['dom']['geometryChildren']>0,'actual controlled fresh accessor fault with healthy starting state')
 demand(r['afterPeer']=={'reads':before['reads'],'writes':before['writes'],'events':r['eventStart']} and r['finalRaw']==a['raw']==expected,'exact native separate peer before queued event')
 expected_events=[(key,seed,target),(key,target,seed)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,seed)] if kind=='clear-then-restore' else [])
 demand(r['readback']==([target,seed] if kind=='roundtrip' else [None,seed] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected_events and rows[0]['event']['before']['dom']['visibility']=='visible','exact trusted storage event order/readback')
 for v in rows:
  e=v['event'];b=e['before'];q=v['after'];z=q['dom'];cover=q['cover'];demand(v['sameTrusted'] and v['sameKey'] and e['isTrusted'] and e['local'] and not e['session'] and b['raw']==q['raw']==expected and b['reads']==q['reads']==before['reads'] and b['writes']==q['writes']==before['writes'] and b['draws']==q['draws'],'actual captured Storage event same dispatch, without read/write/draw')
  demand(z['visibility']=='hidden' and z['unknown'] and z['body']=='Unavailable' and z['rulerChildren']==z['geometryChildren']==0 and z['exportDisabled'] and z['orderDisabled'] and z['orderText']=='Order unavailable' and 'External storage event' in z['authority'] and cover['display']!='none' and cover['visibility']=='visible' and cover['opacity']=='1' and q['centerOwner']=='scene-unavailable','actual immediate neutral DOM/canvas cover before getter')
 demand(a['reads']==before['reads'] and len(a['writes'])==before['writes']==0 and len(a['accessorFaults'])>=1 and all('/equipment-prototypes/06-02/current/app.mjs' not in z['stack'] for z in a['accessorFaults']) and not any(z['name']==key for z in a['releasedBeforeGetter']['held']),'native lease released before any own getter; no source global reacquisition')
 g=a['beforeFirstGetter'];demand(g['raw']==expected and g['reads']==before['reads'] and not g['writes'] and g['dom']['visibility']=='hidden','no intermediate own read/write before first inspection getter')
 p=a['pixelEvidence'];bg=rows[-1]['after']['cover']['background'];demand(bg.startswith('rgb(') and p['background']==list(map(int,bg[4:-1].split(', '))),'native computed opaque palette')
 imgs=x['images'];demand(len(imgs)==2 and imgs[0]['sha256']!=imgs[1]['sha256'],'actual differing viewport evidence')
 with Image.open(d/imgs[0]['file']) as im1,Image.open(d/imgs[1]['file']) as im2:
  im1=im1.convert('RGB');im2=im2.convert('RGB');demand(im1.size==im2.size,'same actual viewport size');rgb=tuple(p['background']);xy=[(int(im2.width*u/10),int(im2.height*v/10)) for u in [1,3,5,7,9] for v in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(im1.getpixel(pt)),'after':list(im2.getpixel(pt))} for pt in xy];coverage=sum(px==rgb for px in im2.getdata())/(im2.width*im2.height);demand(samples==p['samples'] and all(v['after']==p['background'] for v in samples) and any(v['before']!=v['after'] for v in samples) and coverage==p['coverage'] and coverage>=.9,'independent actual hidden opaque cover pixels')
 neutral(x['audit']);demand(x['audit']['raw']==expected and not x['audit']['writes'],'actual first inspection after passive proof')
 q=x['reentry'];z=x['restored'];demand(q['documentId']!=r['documentId'] and q['accessorOK'] and not q['faults'] and q['raw']==z['raw']==expected and z['writable'] and z['lease'] and not z['writes'] and z['dom']['visibility']=='visible','actual separate native reentry restores correct state, zero writes')
def native_ray(g,source,action,value=None):
 r=g['ray'];a=r['actual'];demand(len(r['samples'])==9 and all(x['own'] and x['hit']['action']==action and (x['hit']['source'] if source else x['hit']['authored']) for x in r['samples']),'not robust real nearest ray')
 demand(a['own'] and a['event']['isTrusted'] and a['event']['id']=='instrument' and a['hit']['action']==action and a['input']['type']==action and a['input']['origin'].startswith('Trusted native pointer'),'actual native event/typed action missing')
 if source:demand(a['hit']['source'] and a['hit']['value']==value and a['hit']['name']=='CARD_'+('LEFT' if value=='L' else 'RIGHT'),'wrong original ruler source target')
 else:demand(a['hit']['authored'] and not a['hit']['source'],'misrepresented authored control')
 before=raw(r['beforeRaw']);after=raw(a['raw']);n=len(before['journal']);demand(after['journal'][:n]==before['journal'] and after['journal'][n]['seq']==n+1 and after['journal'][n]['type']==action,'actual exact durable action sequence')
def exact_geometry(a,order):
 x=a['diagnostic']['completed'];demand(x and x['result']['authoritative'] is False and x['result']['order']==order and x['request']['order']==order,'no exact inert request/result')
 rows=x['result']['rows'];demand([r['id'] for r in rows]==list(order) and [r['baseUm'] for r in rows]==[0,rows[0]['heightUm']] and rows[1]['topUm']==1800,'ordered authored layers')
 by={r['id']:r for r in rows};demand([(by[k]['lengthUm'],by[k]['areaUm2'],by[k]['volumeUm3']) for k in 'AB']==[(30000,2000000,60000000000),(24000,1200000,28800000000)],'exact area length arithmetic')
 demand(x['result']['crossing']['bottom']==order[0] and x['result']['crossing']['top']==order[1] and x['result']['crossing']['sharedBoundaryYUm']==rows[0]['topUm'],'exact crossing order')
 demand(all(x['result']['flags'][k] is False for k in ['actualFabrication','actualMachineControl','actualMaterial','biologicalCells','bioink','processParameters','deviceToolpath','physicalMeasurement','calibrated','qualifiedProcess']),'unauthorized process claim')
 b=a['metrics']['lineBox'];demand(abs(b[order[0]]['max'][1]-b[order[1]]['min'][1])<1e-7 and all(abs(x-y)<1e-7 for k,w in [('A',[.03,.001,.002]),('B',[.0015,.0008,.024])] for x,y in zip(b[k]['size'],w)),'actual nominal token geometry')
def frame_order(g,stall=False):
 rows=g['frames'];demand(rows,'missing actual native frame records');frames=[r['frame'] for r in rows];demand(all(a['actualRaf']==a['frame']['timestamp'] for a in rows) and all(b['timestamp']>a['timestamp'] and b['progress']>=a['progress'] for a,b in zip(frames,frames[1:])),'actual monotonic source RAF')
 ids={(f['epoch'],f['seq'],f['trayUUID'],f['bodyId']) for f in frames};demand(len(ids)==1 and frames[0]['trayUUID']==g['audit']['metrics']['trayUUID'],'same current epoch/body')
 idx=[next(i for i,f in enumerate(frames) if (f['segment'],f['progress'],f['terminalFrame'])==stage) for stage in [(0,0,False),(0,1,True),(1,1,False),(1,2,True)]];demand(idx==sorted(set(idx)),'missing ordered intermediate and terminal actual frames')
 if stall:demand(any(b['actualRaf']-a['actualRaf']>=1000 for a,b in zip(rows,rows[1:])),'actual observed low-frame timestamp gap')
def validate(root,run,revision):
 metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[]
 for case in EXPECTED:
  p=root/f'biox6-v3-{case}';demand(p.is_dir(),f'missing case {case}');rec=read(p/'runner.json');res=read(p/'browser/case-result.json')
  demand(rec['run']==run and rec['attempt']=='1' and rec['sha']==revision and rec['case']==case and rec['job']=='capture','wrong current-run case provenance')
  demand(res['case']==case and res['revision']==revision and res['pass'] and res['rawSourceOnly'] is False and res['actualHardware'] is False and res['actualProcess'] is False and res['physicalQuest'] is False,'not exact standard-dist current pass')
  demand(rec['runnerName'] and 'trackingID' in rec,'runner receipt absent');worker_receipts.append(rec)
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'actual renderer receipts')
  d=p/'browser';groups=read(d/'groups.json');g=check_groups(case,groups);demand(not read(d/'page-errors.json'),'actual page errors');images(groups,d,allimages)
  prov=read(d/'provenance.json');demand(prov['published']['scope']=='actual standard npm build dist, not raw public' and prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'] and all(v['sourceEqual'] for k,v in prov.items() if k!='published'),'not actual standard build source provenance')
  responses=read(d/'responses.json');base=res['url'].split('/equipment-prototypes/')[0];docs=read(d/'blob-provenance.json');actual=independent_blob_gate(base,responses,docs,case=='integrity');claimed=read(d/'verified-solver-provenance.json');demand(claimed['origin']==base and claimed['matchedSolverBlobs']==actual,'independent verified source Blob mismatch')
  demand(independent_http(base,responses,docs,case=='integrity')==read(d/'verified-source-http.json'),'actual HTTP source receipt mismatch')
  demand(any(x.get('status')==200 and '/scripts/viewer-theme.js' in x['url'] for x in responses) and any(x.get('status')==200 and '/vendor/three/three.module.js' in x['url'] for x in responses),'actual standard shared publication not loaded')
  console=read(d/'console.json');demand(not [x for x in console if x['type'] in ['error','warning'] and not(case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not(case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())],'unexpected browser warning/error')
  for runtime in ['node22','node24']:
   z=read(p/f'{runtime}-seeds.json');demand(z['canonicalSha256']==CANONICAL and SHA(z['canonical'].encode())==CANONICAL and len(z['canonical'].encode())==58709 and len(json.loads(z['canonical']))==13 and len(z['records'])==14,'exact dual canonical corpus and capacity record')
   log=(p/f'{runtime}-tests.log').read_text();demand('# pass 68' in log and '# fail 0' in log and 'actual native File byte handler rejects UTF-8 BOM' in log and 'genuine departure before delayed native-style lock callback' in log and 'final renderer instance wrapper extracted' in log and 'actual captured local Storage event withdraws before getter' in log and 'storage event after native-style callback acquisition' in log,'exact corrected dual source tests')
  demand((p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes(),'dual exact full seeds')
  if case=='normal':
   native_ray(g[EXPECTED[case][0]],True,'read','L');native_ray(g[EXPECTED[case][1]],True,'read','R')
   a=g[EXPECTED[case][0]]['audit'];b=g[EXPECTED[case][1]]['audit'];demand(a['diagnostic']['sourceRuler']['result']['coordinateMm']==-8 and b['diagnostic']['sourceRuler']['result']['coordinateMm']==10 and a['knownArchive'] and not b['knownArchive'],'exact original finite source marks')
   blob=(d/'downloads/original-ruler.json').read_bytes();demand(len(blob)==412 and SHA(blob)=='5e9ce9463be1ba9f1b2c884ed736723cd1fc9d00d30f56f7bd3ea1dfd785a5b4','exact original ruler archive bytes')
   demand((d/'downloads/ruler-session.json').read_text()==g['exact-ruler-reload-export']['audit']['raw'],'exact ruler portable reload')
   for n in ['passive-front','passive-rear','passive-ruler']:demand(g[n]['ray']['own'] and not g[n]['ray']['hit']['action'],'actual passive nearest')
  if case=='replay':
   u=g['native-authored-AB-ordered-low-frame'];v=g['native-authored-BA-ordered'];native_ray(u,False,'start');native_ray(v,False,'start');native_ray(g['native-authored-ack'],False,'ack');native_ray(g['native-authored-order'],False,'order')
   frame_order(u,True);frame_order(v);exact_geometry(u['audit'],'AB');exact_geometry(v['audit'],'BA')
   for k in ['trayUUID','bodyUUID','markerUUID','lineUUIDs','rulerUUID','sourceKeyUUIDs']:demand(u['audit']['metrics'][k]==v['audit']['metrics'][k],'actual same modeled fixture')
   demand((d/'downloads/BA-canonical-session.json').read_text()==g['exact-completed-reload']['audit']['raw'] and read(d/'downloads/BA-inert-geometry.json')['geometry']==v['audit']['diagnostic']['completed']['result'],'exact geometric result/canonical archives separate')
   for name in ['native-preview-hold','native-preview-stop']:demand(g[name]['audit']['checkpoint']['receipt'] is None,'false material receipt')
   cap=g['cap-recovery-exact']['audit'];demand(len(raw(cap['raw'])['journal'])==192 and cap['checkpoint']['phase']=='idle','exact cap recovery')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'exact actual publisher callback')
   demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['after']['raw']==h['before']['raw'] and h['after']['writes']==h['before']['writes'],'healthy native draw')
   demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual controlled stale shared callback no draw/read/write race')
   z=s['after']['dom'];demand(z['visibility']=='hidden' and z['rulerChildren']==z['geometryChildren']==0 and z['exportDisabled'],'immediate actual hidden before own getter');neutral(g[EXPECTED[case][1]]['audit']);demand(not any(x['name']=='bts.instrument.06-02.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'actual released writer')
  if case=='authority':
   for n in EXPECTED[case][:48]:
    x=g[n]['first'];expected=True if n.endswith('-unknownSaved') else False if any(n.endswith('-'+k) for k in GETTERS[:6]) else None
    demand(x['first']==expected and x['after']['writes']==x['writes'] and x['after']['storageEvents']==x['events'] and x['after']['dom']['visibility']=='hidden' and x['after']['dom']['rulerChildren']==x['after']['dom']['geometryChildren']==0,'actual nominated first getter before native notification')
    neutral(g[n]['audit'])
   x=g['captured-roundtrip'];event=x['audit']['storageEvents'][x['peer']['events']:];v=x['peer']['readback'];demand(len(event)>=2 and [(e['oldValue'],e['newValue']) for e in event[:2]]==[(v[1],v[0]),(v[0],v[1])] and all(e['isTrusted'] and e['local'] for e in event[:2]) and x['audit']['raw']==v[1],'captured actual B→A event with exact final raw');neutral(x['audit'])
   x=g['captured-clear-key-null'];demand(any(e['isTrusted'] and e['local'] and e['key'] is None for e in x['audit']['storageEvents']) and x['audit']['raw'] is None,'actual trusted key-null clear');neutral(x['audit'])
   x=g['captured-other-area'];demand(any(e['isTrusted'] and e['session'] and not e['local'] for e in x['audit']['storageEvents']) and x['audit']['writable'] and x['audit']['lease'],'actual wrong storage area inert')
   for kind in ['roundtrip','clear','clear-then-restore']:captured_accessor(d,g['captured-accessor-denied-'+kind],kind)
   neutral(g['denied-startup-no-default']['audit']);neutral(g['trusted-export-denied']['audit'])
   x=g['actual-native-growing-quota'];demand(x['quota']['observedNativeQuota'] and not x['audit']['writable'] and x['audit']['writes'][-1]['fault'] is False,'actual native quota, not injected fault')
  if case=='consent':
   b=(d/'downloads/damaged-original.utf16le.bin').read_bytes();demand(b==bytes([65,0,0,0,0,216,66,0,0,220,13,0,10,0]),'exact original damaged UTF16LE')
   for name,x in g.items():
    if name=='damaged-exact-utf16-forensic':continue
    data=file_receipt(d,x,'untrusted-buffer' not in name);f=x['file'];a=x['audit']
    if '-refused-' in name:
     demand(a['raw']==f['beforeRaw'] and len(a['writes'])==f['writesBefore']==f['writesAfter'] and f['modalsBefore']==f['modalsAfter'] and not a['dom']['modal'],'actual refusal before consent/write')
     if name.endswith('utf8-bom'):demand(data[:3]==b'\xef\xbb\xbf','actual BOM bytes')
     if name.endswith('malformed-utf8'):
      try:data.decode('utf-8','strict')
      except UnicodeDecodeError:pass
      else:raise AssertionError('invalid UTF8 fixture not invalid')
    elif 'native-cancel' in name:demand(f['modalBeforeDecision']['open'] and a['raw']==f['beforeRaw'] and len(a['writes'])==f['writesBefore'] and any(e['type']=='click' and e['id']=='consent-cancel' and e['isTrusted'] for e in a['events']),'actual canceled no mutation')
    elif 'native-accept-exact' in name:demand(f['modalBeforeDecision']['open'] and a['raw'].encode()==data and len(a['writes'])==f['writesBefore']+1 and a['writable'] and any(e['type']=='click' and e['id']=='consent-accept' and e['isTrusted'] for e in a['events']),'actual trusted exact canonical replace')
    elif 'peer-notification-cancels' in name:demand(x['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'] and not a['dom']['modal'],'actual peer closes modal without affirmative');neutral(a)
    elif 'peer-before-native-affirmative' in name:demand(x['peer']['event']['isTrusted'] and x['peer']['modal'] and x['peer']['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'],'actual peer before genuine affirmative no overwrite');neutral(a)
  if case=='lifecycle':
   z=g['synthetic-pagehide-inert'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and any(e['type']=='pagehide' and not e['isTrusted'] for e in z['audit']['events']),'actual synthetic healthy inert')
   stage=g['actual-native-lock-offered-delayed']['stage'];demand(stage['events'][0]['kind']=='native-offer-before-app' and stage['events'][0]['mode']=='exclusive' and not stage['writer'] and not stage['lease'] and any(x['name']=='bts.instrument.06-02.current.v1' for x in stage['locks']['held']),'actual issued native pending exclusive offer')
   for name in ['genuine-pagehide-established-writer','genuine-pagehide-delayed-native-offer']:
    x=g[name];r=x['receipt'];q=x['successor'];demand(r['trusted'] and r['current'] and r['target'] in ['window','document'] and r['unknown'] and not r['lease'] and not r['writable'] and not r['writes'] and r['dom']['visibility']=='hidden' and r['dom']['rulerChildren']==r['dom']['geometryChildren']==0,'genuine native page departure')
    demand(q['raw']==r['raw'] and q['offer']=={'name':'bts.instrument.06-02.current.v1','mode':'exclusive'} and not any(x['name']=='bts.instrument.06-02.current.v1' for x in q['after']['held']),'actual successor released lock and raw exact')
    late=q['lateAppEvents'];c=x['classification']
    if name.endswith('delayed-native-offer'):
     demand(late and late[0]==r['lockEvents'][0]==stage['events'][0] and all(v['raw']==r['raw'] and v['writes']==0 and v['name']=='bts.instrument.06-02.current.v1' and v['mode']=='exclusive' for v in late),'actual native offer receipt exact raw')
     if len(late)==1:demand(c=='native offer observed; old app callback delivery not observed; no cancellation claim','absent actual old callback observation must not be called canceled')
     else:demand([v['kind'] for v in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[-1]['writable'] and not late[-1]['lease'] and late[-1]['unknown'] and c=='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released','actual late delivery and return after pagehide plus successor release')
    else:demand(late is None and c=='not applicable; established writer','established writer not delayed native case')
  if case=='gl':
   z=g['synthetic-gl-refused'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'],'synthetic GL healthy unchanged raster')
   for name in EXPECTED[case][1:]:
    x=g[name];l=x['lost'];e=x['end'];demand(any(z['type']=='webglcontextlost' and z['isTrusted'] and z['nativeLost'] for z in l['events']) and any(z['type']=='webglcontextrestored' and z['isTrusted'] and z['nativeLost'] is False for z in e['events']),'actual genuine GL loss/restore');demand(not l['writable'] and l['scene'] is None and l['metrics'] is None and l['dom']['visibility']=='hidden','actual lost rendering withdrawn')
    if name=='native-gl-hold':demand(raw(l['raw'])['state']['phase']=='held' and len(raw(l['raw'])['journal'])==len(raw(x['initial'])['journal'])+1 and e['raw']==l['raw'],'native durable hold exact')
    if name=='native-gl-failed-hold':demand(l['raw']==x['initial']==e['raw'] and l['writes'][-1]['fault'] and not e['writable'] and e['checkpoint']['receipt'] is None,'actual failed durable hold retains prior exact raw')
    if name=='native-gl-peer-restore':demand(x['peer']['distinct'] and e['raw']==x['peer']['after'],'actual peer before restoration');neutral(e)
    if name in ['native-gl-hold','native-gl-healthy']:demand(all(e['metrics'][k]==x['identity'][k] for k in ['trayUUID','bodyUUID','lineUUIDs','rulerUUID','sourceKeyUUIDs']) and e['lease'] and e['writable'],'same real modeled body after native restore')
  if case in ['broad','macros']:
   for group in groups:
    n,q=match(group);metrics+=n;pairs+=q
    for row in group['rows']:
     l,t,r,b=row['rect'];ol,ot,orr,ob=row['operator'];demand(0<=l<r<=row['viewport'][0] and 0<=t<b<=row['viewport'][1] and (r<=ol or orr<=l or b<=ot or ob<=t) and r-l==1600 and b-t==1200 and len(row['hits'])==9,'native metric actual viewport/no adjacent overlay')
     sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'],'actual native drawing absent')
     if row['mode']=='prior' or row['mode']=='refined' and row['view'] not in ['ruler','tray','tray-top','crossing']:demand(sh['after']['flatDraws']>sh['before']['flatDraws'] and any(q['define'] and q['derivatives'] for q in sh['after']['flatShaders']),'native actual lit derivative flat-normal draws absent')
     if row['mode']=='refined' and row['view'] in ['tray','tray-top','crossing']:
      labelname={'tray':'external educational plaque','tray-top':'plate orientation','crossing':'token A'}[row['view']];label=next(x for x in row['scene']['labels'] if x['name']==labelname);demand(label['visible'] and all(abs(q)<1 for q in label['ndc']) and label['inkHeightCSS']>=12,'actual macro glyph evidence')
   if case=='broad':
    pairsrows=list(zip(g['matched-light-whole']['rows'],g['matched-dark-whole']['rows']));demand(all(a['raw']==b['raw'] and a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] for a,b in pairsrows),'actual same raw light/dark raster')
    prior=next(x for x in g['matched-light-front']['rows'] if x['mode']=='prior');pixels=prior['historicalFacePixels'];im=Image.open(d/prior['image']['file']).convert('RGB');demand([x['rect'] for x in pixels['patches']]==[[482,482,519,519],[582,632,619,669],[682,532,719,569]],'exact fixed historical raster patches')
    for x in pixels['patches']:
     src=list(im.crop(tuple(x['rect'])).get_flattened_data());luma=[.2126*r+.7152*g+.0722*b for r,g,b in src];demand(len(src)==x['count']==1369 and statistics.median(luma)==x['medianLuma'] and [statistics.median(v[k] for v in src) for k in range(3)]==x['medianRGB'] and sum(v>25 for v in luma)/len(luma)==x['nonBlackFraction'] and x['medianLuma']>=32 and x['nonBlackFraction']>=.95,'actual nonblack historical cabinet patch')
  if case=='narrow':
   for row in groups:
    q=row['metric'];order=row['group'][:2];mark='L' if order=='AB' else 'R';demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['viewportImage']['size']==q['viewport'],'actual responsive no overflow/full native viewport')
    demand(len(q['charts'])==2,'both actual charts');charts+=2;demand(q['state']['completed']['result']['order']==order and q['state']['completed']['result']['authoritative'] is False and q['state']['sourceRuler']['result']['selected']==mark,'exact chart order/ruler data')
    for name,c in q['charts'].items():
     text=c['texts'];l,t,r,b=c['rect'];demand(text and all('BTS Gothic' in x['family'] and x['height']>=9 and x['rect'][0]>=l-.01 and x['rect'][2]<=r+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in text),'actual chart label bounds/font')
     for i,x in enumerate(text):
      for y in text[i+1:]:
       a,b=x['rect'],y['rect'];demand(min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,'actual chart text intersection')
     if name=='ruler-plot':demand(c['mark']==mark and c['coordinate']==('-8' if mark=='L' else '10') and [x['text'] for x in text]==['Signed coordinate (mm)','-12','-8','-4','0','4','8','12','L','R','+X right'],'unchanged source ruler signed ticks')
     else:demand(c['order']==order and c['top']==order[1] and c['completed']=='true' and [x['id'] for x in c['tokens']]==list(order) and {x['id']:x['width'] for x in c['tokens']}=={'A':'2000','B':'1500'},'actual exact inert order/nominal token values')
  if case=='integrity':
   for n in ['bio-x6-gen3.glb','ruler.mjs']:
    x=g['same-length-digest-refusal-'+n]['audit'];neutral(x);r=g['independent-icon-'+n]['receipt'];demand(not x['writes'] and r['status']==200 and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','same-length tamper refusal, separate HTTP icon')
  demand({str(x.resolve()) for x in d.rglob('*.png')}<={str(x) for x in allimages},'unreferenced actual PNG evidence');summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('biox6-v3-*'))=={f'biox6-v3-{x}' for x in EXPECTED},'wrong current-run artifact union')
 demand((metrics,pairs,charts)==(29,17,32) and sum(len(EXPECTED[x]) for x in EXPECTED)==131,'complete matched metric/pair/chart and group union')
 return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Runner Worker UUIDs independently verified from job log; guest hostname not physical isolation','metrics':metrics,'pairs':pairs,'charts':charts,'uniquePngs':len(allimages),'scope':'Actual standalone standard build, documentary closed exterior and separate mathematical inert witnesses only; no physical Quest, native Palace, cells, material or actual process'}

def selftest():
 for case,names in EXPECTED.items():
  g=[{'group':n} for n in names];check_groups(case,g)
  for bad in [g[:-1],g+[g[0]],g[1:]+[g[0]]]:
   if bad==g:continue
   try:check_groups(case,bad)
   except AssertionError:pass
   else:raise AssertionError('incomplete/duplicate/reordered groups wrongly accepted')
 base={k:0 for k in FIELDS};base['position']=[0,0,0];row={'scene':base,'raw':'x','mode':'source','backing':[1600,1200],'client':[1600,1200],'dpr':1,'image':{'size':[1600,1200]},'hits':[True]*9,'docRect':[0,0,1600,1200],'boxNdc':{},'wholeBoxClipped':False};other={**row,'mode':'refined','scene':dict(base)};q={'group':'matched-light-ruler','rows':[row,other],'pairs':1};assert match(q)==(2,1);other['scene']['position']=[.01,0,0]
 try:match(q)
 except AssertionError:pass
 else:raise AssertionError('mismatched camera accepted')
 import copy
 local='http://127.0.0.1:8123';u='blob:'+local+'/1234';h={'url':local+SOLVER_PATH,'page':'p1','status':200,'bytes':975,'sha256':SOLVER_SHA};rr={'url':u,'page':'p1','status':200,'resourceType':'script'};obj={'url':u,'type':'text/javascript','size':975,'observedBytes':975,'sha256':SOLVER_SHA,'origin':local,'createdAt':1,'revokedAt':2,'stack':'/equipment-prototypes/06-02/current/app.mjs?viewer-theme=1'};doc={'documentId':'doc1','origin':local,'page':'p1','objects':[obj]};assert len(independent_blob_gate(local,[h,rr],[doc],False))==1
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
 # Independent exact native HTTP gate must refuse wrong digest and duplicates.
 local='http://127.0.0.1:8123';pins={SOLVER_PATH:(975,SOLVER_SHA),'/equipment/06-02/bio-x6-gen3.glb':(198552,'e17666bd00d5b2880ea9c87561cde6fdb7b79a3d0a81d63756d7b85eda9a33c7'),'/equipment/06-02/example-ruler.json':(412,'5e9ce9463be1ba9f1b2c884ed736723cd1fc9d00d30f56f7bd3ea1dfd785a5b4'),'/equipment/06-02/xr.json':(1933,'d8bb080b8575625ed82261f96ad418748f3bc3f9193cf31d58b1668900677ef8'),'/simulations/crystal-palace/working-models/06-02.glb.gz':(30753,'653ba91b1c94ee6a09959e2663b42085418a7f516d6b94f1219bda9ed7894266')}
 rows=[{'url':local+p,'status':200,'bytes':v[0],'sha256':v[1]} for p,v in pins.items()];assert len(independent_http(local,rows,[{}],False))==5
 for changed in [rows[1:],rows+[rows[0]],[{**rows[0],'sha256':'0'*64}]+rows[1:]]:
  try:independent_http(local,changed,[{}],False)
  except AssertionError:pass
  else:raise AssertionError('unsafe actual HTTP receipt accepted')
 # Self-test only: deliberately fabricated receipt/image fixtures exercise the
 # independent validator, not actual browser evidence. Actual captures required.
 import tempfile
 with tempfile.TemporaryDirectory() as temp:
  td=pathlib.Path(temp);key='bts.instrument.06-02.current.v1';bg=(234,223,201);other=(1,2,3)
  Image.new('RGB',(100,100),other).save(td/'before.png');Image.new('RGB',(100,100),bg).save(td/'after.png');imgs=[{'file':f,'sha256':SHA((td/f).read_bytes()),'size':[100,100]} for f in ['before.png','after.png']]
  vis={'visibility':'visible','rulerChildren':2,'geometryChildren':2};hid={'visibility':'hidden','unknown':True,'body':'Unavailable','rulerChildren':0,'geometryChildren':0,'exportDisabled':True,'orderDisabled':True,'orderText':'Order unavailable','authority':'External storage event; saved custody unknown; reload required'};before={'raw':'A','reads':2,'writes':0,'draws':9,'dom':vis};after={**before,'dom':hid,'cover':{'background':'rgb(234, 223, 201)','display':'grid','visibility':'visible','opacity':'1'},'centerOwner':'scene-unavailable'}
  rows=[{'sameTrusted':True,'sameKey':True,'event':{'key':key,'oldValue':o,'newValue':n,'isTrusted':True,'local':True,'session':False,'before':b},'after':after} for o,n,b in [('A','B',before),('B','A',after)]]
  q={'receipt':{'kind':'roundtrip','distinct':True,'nativeFault':{'configured':True,'probe':{'name':'SecurityError'}},'before':before,'afterPeer':{'reads':2,'writes':0,'events':0},'eventStart':0,'raw':'A','target':'B','finalRaw':'A','readback':['B','A'],'documentId':'old'},'actual':{'rows':rows,'raw':'A','reads':2,'writes':[],'accessorFaults':[{'stack':'probe'}],'releasedBeforeGetter':{'held':[]},'beforeFirstGetter':{'raw':'A','reads':2,'writes':[],'dom':hid},'pixelEvidence':{'background':list(bg),'coverage':1,'samples':[{'xy':[x*10,y*10],'before':list(other),'after':list(bg)} for x in [1,3,5,7,9] for y in [1,3,7,9]]}},'audit':{'raw':'A','writes':[],'unknown':True,'writable':False,'lease':False,'metrics':None,'scene':None,'diagnostic':None,'dom':hid},'reentry':{'documentId':'new','accessorOK':True,'faults':[],'raw':'A'},'restored':{'raw':'A','writes':[],'writable':True,'lease':True,'dom':vis},'images':imgs}
  captured_accessor(td,q,'roundtrip')
  for kind in ['untrusted','wrong-area','stale-visible','own-read','own-write','retained-lock','source-reacquire','wrong-pixels','no-reentry','missing-event']:
   v=copy.deepcopy(q);a=v['actual']
   if kind=='untrusted':a['rows'][0]['event']['isTrusted']=False
   if kind=='wrong-area':a['rows'][0]['event']['local']=False
   if kind=='stale-visible':a['rows'][0]['after']['dom']['visibility']='visible'
   if kind=='own-read':a['beforeFirstGetter']['reads']=3
   if kind=='own-write':a['writes']=[{'raw':'A'}]
   if kind=='retained-lock':a['releasedBeforeGetter']['held']=[{'name':key}]
   if kind=='source-reacquire':a['accessorFaults']=[{'stack':'/equipment-prototypes/06-02/current/app.mjs'}]
   if kind=='wrong-pixels':a['pixelEvidence']['samples'][0]['after']=[0,0,0]
   if kind=='no-reentry':v['reentry']['documentId']='old'
   if kind=='missing-event':a['rows'].pop()
   try:captured_accessor(td,v,'roundtrip')
   except AssertionError:pass
   else:raise AssertionError('unsafe fabricated accessor receipt accepted '+kind)
 print('strict missing/duplicate/order/nonmatching-camera, nine unsafe Blob, three actual source HTTP provenance and ten captured accessor validator negatives passed')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  result=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['cases','workerReceipts']},indent=2))
