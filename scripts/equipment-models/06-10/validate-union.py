#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,math,pathlib,statistics,sys
from PIL import Image,ImageDraw
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','knownArchive','scene','metrics','lastInput','target','hit']
EXPECTED={
 'normal':['source-aligned']+['source-native-'+x for x in ['diagonal','right','aligned']]+['source-button-'+x for x in ['right','diagonal','aligned']]+[f'passive-witness-{i}' for i in range(1,6)]+['exact-footprint-reload-export'],
 'math':['abstract-selected-no-receipt','abstract-evaluate-aligned']+[f'abstract-{k}-{c}' for c in ['partial','touch','disjoint'] for k in ['case','evaluate']]+['abstract-exact-reload','abstract-clear','abstract-capacity-no-mutation'],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['captured-roundtrip','captured-clear-key-null','captured-other-area']+[f'captured-accessor-denied-{k}' for k in ['roundtrip','clear','clear-then-restore']]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':[f'valid-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['valid-native-cancel','valid-native-accept-exact','damaged-exact-utf16-forensic']+[f'damaged-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['damaged-native-cancel','damaged-native-accept-exact']+[f'{s}-{k}' for s in ['valid','damaged'] for k in ['peer-notification-cancels','peer-before-native-affirmative']],
 'lifecycle':['synthetic-pagehide-inert','genuine-pagehide-established-writer','actual-native-lock-offered-delayed','genuine-pagehide-delayed-native-offer'],
 'early':[f'early-{stage}-{kind}' for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+['early-genuine-pagehide'],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','peer-restore','read-denied-restore']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['furniture','front-furniture','rear-furniture','footprint','abstract','abstract-top','relief','ports']],
 'narrow':[f'{o}-charts-{t}-{w}' for o in ['aligned','partial','touch','disjoint'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['dry-table.glb','plan-view.mjs'] for x in [f'same-length-digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='6fc2f8fc09afcecf1c2b8af5d76015262422daf5ccb2a23c432a33937b42c09d'
MODULE_SHA='2512a3bc721cb31bb9fa14a6e9afd7906d61f7fb4597c7cd320d96a85bed2b85'
TAMPER_SHA='b43e83fc3dff952b3d20600e99e1400f3f63520bcac8a9894ef43e82128d42be'
MODULE_PATH='/equipment/06-10/plan-view.mjs'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v=='footprint' else ['refined'] if v in ['abstract','abstract-top','relief','ports'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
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
def independent_blob_gate(base,responses,documents,integrity,withheld=()):
 # Independently correlate actual source response-body receipt and exact native
 # module Blob lifecycle. No blanket URL scheme exemption, no external origin.
 http={i:r for i,r in enumerate(responses) if r['url']==base+MODULE_PATH}
 demand(http and all(r['status']==200 and 'sha256' in r and 'bodyError' not in r for r in http.values()),'missing actual panel HTTP body')
 objects={};seen_docs=set()
 for d in documents:
  demand(d['origin']==base and d['documentId'] not in seen_docs,'wrong or duplicate actual document');seen_docs.add(d['documentId'])
  for o in d['objects']:
   if o['type']!='text/javascript':continue
   u=o['url'];demand(u.startswith('blob:'+base+'/') and o['origin']==base and u not in objects and o['size']==o['observedBytes']==1301 and o['sha256']==MODULE_SHA and o['revokedAt'] is not None and o['createdAt']<=o['revokedAt'] and '/equipment-prototypes/06-10/current/app.mjs' in o['stack'],'wrong actual panel Blob lifecycle');objects[u]=(d,o)
 used=set();matched=[]
 for i,r in enumerate(responses):
  u=r['url']
  if u.startswith(base+'/'):
   demand(r.get('status')==200 and 'failure' not in r and 'headerError' not in r and r.get('cacheControl')=='no-store' and set(r.get('conditional',{}))=={'if-modified-since','if-none-match'},'actual local HTTP error/request failure/missing no-store/native-header receipt: '+u)
   continue
  demand(u.startswith('blob:'+base+'/') and u in objects and r.get('status')==200 and r.get('resourceType')=='script','external/unexpected/unmatched Blob response');d,o=objects[u];demand(u not in used and d['page']==r['page'],'duplicate or foreign-page panel Blob')
  candidates=[j for j,h in http.items() if j<i and h['page']==r['page'] and (h['bytes'],h['sha256'])==(1301,MODULE_SHA) and j not in {m['httpIndex'] for m in matched}];demand(candidates,'no exact preceding native source HTTP body');j=candidates[-1];used.add(u);matched.append({'blobURL':u,'page':r['page'],'documentId':d['documentId'],'httpIndex':j,'blobIndex':i,'http':http[j],'blob':o,'response':r})
 demand(used==set(objects),'unobserved source Blob')
 if integrity:demand(not objects and len(http)==len(documents)==2 and sorted((r['bytes'],r['sha256']) for r in http.values())==sorted([(1301,MODULE_SHA),(1301,TAMPER_SHA)]),'exact expected tamper-body/no module execution')
 else:
  missing={d['documentId'] for d in documents if not any(o['type']=='text/javascript' for o in d['objects'])};demand(missing==set(withheld),'unapproved missing module provenance');demand(all(d['boot']['stage']=='source' and d['boot']['reached'] and d['boot']['leaseRequests']==0 for d in documents if d['documentId'] in missing),'withheld source document provenance');demand(len(matched)+len(withheld)==len(http)==len(documents) and all((r['bytes'],r['sha256'])==(1301,MODULE_SHA) for r in http.values()),'actual one verified source per document')
 return matched

def independent_http(base,responses,documents,integrity):
 pins={MODULE_PATH:(1301,MODULE_SHA),'/equipment/06-10/dry-table.glb':(380128,'87715bae30dec47144575121574d0a0fda57abba3d7695bf6e2e77765db9dea4'),'/equipment/06-10/example-footprint.json':(394,'e42371994acae2ea04428e235f7d1b9c8c8355ae6d77a250d74cc97d138ed384'),'/equipment/06-10/vr.json':(768,'a08b242f5dcad0e7ca126b5e2c1f2b0f2b0f316c701ab60489a9c093dd99b2ed'),'/simulations/crystal-palace/working-models/06-10.glb.gz':(49832,'f1171b6f1baa52a05f74acd7b25fc9a934230d3c3aabbf27835be1fdcb9a2816')}
 tamper={MODULE_PATH:(1301,TAMPER_SHA),'/equipment/06-10/dry-table.glb':(380128,'f1e20fb8f452e08f663ef53e3cf21556847773e149dba7c7298bf2bbc52130b7')}
 result={}
 for path,pin in pins.items():
  rows=[r for r in responses if r['url']==base+path];demand(len(rows)==len(documents) and all(r.get('status')==200 and 'bodyError' not in r and 'sha256' in r for r in rows),'exact actual HTTP receipt missing '+path)
  expected=sorted([pin,tamper[path]]) if integrity and path in tamper else [pin]*len(documents);demand(sorted((r['bytes'],r['sha256']) for r in rows)==expected,'wrong actual source HTTP content '+path);result[path]=rows
 return result
DAMAGED_UNITS=[65,0,55296,66,56320,13,10]
def raw_field(obj,key='raw'):
 k=key+'MalformedUTF16'
 if k not in obj:return obj[key]
 z=obj[k];demand(obj[key] is None and isinstance(z,dict) and set(z)=={'encoding','units'} and z['encoding']=='malformed UTF-16 code units' and isinstance(z['units'],list) and all(type(v) is int and 0<=v<=65535 for v in z['units']),'malformed-only numeric UTF-16 marker required')
 try:b''.join(v.to_bytes(2,'little') for v in z['units']).decode('utf-16-le','strict')
 except UnicodeDecodeError:pass
 else:raise AssertionError('valid UTF-16 must remain normal scalar string, not malformed marker')
 return {'raw':None,'rawMalformedUTF16':z}
def scalar_tree(v):
 # Independent audit of every retained group output including nested
 # storage-event/peer/chooser receipts. No unpaired scalar in JSON.
 if isinstance(v,str):demand(all(not 0xd800<=ord(x)<=0xdfff for x in v),'unsafe malformed scalar crossed driver')
 elif isinstance(v,list):
  for x in v:scalar_tree(x)
 elif isinstance(v,dict):
  for k,x in v.items():
   scalar_tree(k)
   if k.endswith('MalformedUTF16'):
    raw_field(v,k.removesuffix('MalformedUTF16'))
   scalar_tree(x)
def damaged(value,units=DAMAGED_UNITS):
 demand(value=={'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':units}},'exact malformed original code units, before driver transport')
def check_damaged_event(a,target):
 e=[v for v in a['storageEvents'] if v['isTrusted'] and v['key']=='bts.instrument.06-10.current.v1' and v['newValue']==target]
 demand(len(e)==1,'actual one trusted damaged-record peer transition');damaged(raw_field(e[0],'oldValue'))
def independent_published_http(base,responses,documents,prov):
 pins={'/equipment-prototypes/06-10/current/':(prov['published']['htmlBytes'],prov['published']['htmlSHA']),'/vendor/three/three.module.js':(prov['published']['vendorBytes'],prov['published']['vendorSHA']),'/scripts/viewer-theme.js':(prov['scripts/viewer-theme.js']['bytes'],prov['scripts/viewer-theme.js']['sha256'])}
 result={}
 for path,pin in pins.items():
  rows=[r for r in responses if r['url']==base+path]
  demand(len(rows)==len(documents) and all(r.get('status')==200 and r.get('cacheControl')=='no-store' and 'failure' not in r and 'headerError' not in r and 'bodyError' not in r and (r.get('bytes'),r.get('sha256'))==pin for r in rows),'actual exact built HTTP byte proof '+path)
  demand(sorted(x['page'] for x in rows)==sorted(x['page'] for x in documents),'actual native document/page provenance '+path);result[path]=rows
 return result
def file_receipt(d,g,native):
 x=g['file'];p=(d/x['fixture']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'missing exact native fixture bytes');b=p.read_bytes()
 demand(len(b)==x['expectedBytes'] and SHA(b)==x['expectedSHA'] and raw_field(x,'beforeRaw')==raw_field(x,'afterRaw'),'expected exact chosen bytes/raw')
 fs=x['files'];demand(len(fs)>=2 and {e['type'] for e in fs}=={'input','change'} and all(e['isTrusted'] is native and e['sha256']==SHA(b) and e['bytes']==e['size']==len(b) for e in fs),'actual selected File bytes and trust')
 es=[e for e in x['events'] if e['id']=='file-session' and e['type'] in ['input','change']];demand({e['type'] for e in es}=={'input','change'} and all(e['isTrusted'] is native for e in es),'native/untrusted choice events');demand(any(e['type']=='click' and e['id'] in ['import-session','repair-session'] and e['isTrusted'] for e in x['events']),'actual trusted chooser opening')
 demand((x['mode']=='native local filesystem path chooser' and all(f['name']==p.name for f in fs)) if native else x['mode']=='explicit synthetic payload-buffer negative','wrong actual chooser mode')
 return b
def neutral(a):
 d=a['dom'];demand(a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None and d['visibility']=='hidden' and d['unknown'] and d['body']=='Unavailable' and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled'] and d['caseText']=='Case unavailable','unknown saved state leaked or retained authority')
def captured_accessor(d,x,kind):
 key='bts.instrument.06-10.current.v1';r=x['receipt'];a=x['actual'];rows=a['rows'];before=r['before'];seed=r['raw'];target=r['target'];expected=None if kind=='clear' else seed
 demand(r['kind']==kind and r['distinct'] and r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and before['dom']['visibility']=='visible' and before['dom']['panelChildren']>0 and before['dom']['networkChildren']>0,'actual controlled fresh accessor fault with healthy starting state')
 demand(r['afterPeer']=={'reads':before['reads'],'writes':before['writes'],'events':r['eventStart']} and r['finalRaw']==a['raw']==expected,'exact native separate peer before queued event')
 expected_events=[(key,seed,target),(key,target,seed)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,seed)] if kind=='clear-then-restore' else [])
 demand(r['readback']==([target,seed] if kind=='roundtrip' else [None,seed] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected_events and rows[0]['event']['before']['dom']['visibility']=='visible','exact trusted storage event order/readback')
 for v in rows:
  e=v['event'];b=e['before'];q=v['after'];z=q['dom'];cover=q['cover'];demand(v['sameTrusted'] and v['sameKey'] and e['isTrusted'] and e['local'] and not e['session'] and b['raw']==q['raw']==expected and b['reads']==q['reads']==before['reads'] and b['writes']==q['writes']==before['writes'] and b['draws']==q['draws'],'actual captured Storage event same dispatch, without read/write/draw')
  demand(z['visibility']=='hidden' and z['unknown'] and z['body']=='Unavailable' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and z['caseDisabled'] and z['caseText']=='Case unavailable' and 'External storage event' in z['authority'] and cover['display']!='none' and cover['visibility']=='visible' and cover['opacity']=='1' and q['centerOwner']=='scene-unavailable','actual immediate neutral DOM/canvas cover before getter')
 demand(a['reads']==before['reads'] and len(a['writes'])==before['writes']==0 and len(a['accessorFaults'])>=1 and all('/equipment-prototypes/06-10/current/app.mjs' not in z['stack'] for z in a['accessorFaults']) and not any(z['name']==key for z in a['releasedBeforeGetter']['held']),'native lease released before any own getter; no source global reacquisition')
 g=a['beforeFirstGetter'];demand(g['raw']==expected and g['reads']==before['reads'] and not g['writes'] and g['dom']['visibility']=='hidden','no intermediate own read/write before first inspection getter')
 p=a['pixelEvidence'];bg=rows[-1]['after']['cover']['background'];demand(bg.startswith('rgb(') and p['background']==list(map(int,bg[4:-1].split(', '))),'native computed opaque palette')
 imgs=x['images'];demand(len(imgs)==2 and imgs[0]['sha256']!=imgs[1]['sha256'],'actual differing viewport evidence')
 with Image.open(d/imgs[0]['file']) as im1,Image.open(d/imgs[1]['file']) as im2:
  im1=im1.convert('RGB');im2=im2.convert('RGB');demand(im1.size==im2.size,'same actual viewport size');rgb=tuple(p['background']);xy=[(int(im2.width*u/10),int(im2.height*v/10)) for u in [1,3,5,7,9] for v in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(im1.getpixel(pt)),'after':list(im2.getpixel(pt))} for pt in xy];coverage=sum(px==rgb for px in im2.getdata())/(im2.width*im2.height);demand(samples==p['samples'] and all(v['after']==p['background'] for v in samples) and any(v['before']!=v['after'] for v in samples) and coverage==p['coverage'] and coverage>=.9,'independent actual hidden opaque cover pixels')
 neutral(x['audit']);demand(x['audit']['raw']==expected and not x['audit']['writes'],'actual first inspection after passive proof')
 q=x['reentry'];z=x['restored'];demand(q['documentId']!=r['documentId'] and q['accessorOK'] and not q['faults'] and q['raw']==z['raw']==expected and z['writable'] and z['lease'] and not z['writes'] and z['dom']['visibility']=='visible','actual separate native reentry restores correct state, zero writes')
def native_ray(g,source,name,action,value=None,event=None):
 r=g['ray'];a=r['actual'];event=event or action;demand(len(r['samples'])==9 and all(x['own'] and x['hit']['action']==action and (x['hit']['source'] and x['hit']['name']==name if source else x['hit']['authored'] and x['hit']['name'].startswith(name)) for x in r['samples']),'not robust real nearest ray')
 demand(a['own'] and [e for e in a['events'] if e['type']=='pointerup']==[a['event']] and a['event']['isTrusted'] and a['event']['id']=='instrument' and a['hit']['action']==action and a['input']['type']==event and a['input']['p']==value and a['input']['origin'].startswith('Trusted native pointer'),'actual native event/typed action missing')
 if source:demand(a['hit']['source'] and a['hit']['value'] is None and a['hit']['name']==name,'wrong original detached source target')
 else:demand(a['hit']['authored'] and not a['hit']['source'] and a['hit']['name'].startswith(name),'misrepresented authored control')
 before=raw(r['beforeRaw']);after=raw(a['raw']);n=len(before['journal']);demand(len(after['journal'])==n+1 and after['journal'][:n]==before['journal'] and after['journal'][n]=={'seq':n+1,'type':event,'payload':value},'actual one exact durable action sequence')
def passive_ray(ray,a,name,origin):
 actual=ray['actual'];h=actual['hit'];before=ray['hit'];event=actual['event'];ups=[e for e in actual['events'] if e['type']=='pointerup']
 demand(ray['own'] and actual['own'] and event['isTrusted'] and event['id']=='instrument' and ups==[event] and before['name']==h['name']==name and before['origin']==h['origin']==origin and all(x['action'] is None and not x['source'] and not x['authored'] for x in [before,h]) and actual['raw']==ray['beforeRaw']==a['raw'] and actual['writes']==ray['beforeWrites']==a['writes'],'actual exact visible passive nearest surface, one trusted native pointer and no durable mutation')
 l,t,r,b=ray['rect'];w,h=ray['viewport'];demand(l<=ray['x']<r and t<=ray['y']<b and l<=event['x']<r and t<=event['y']<b and 0<=event['x']<w and 0<=event['y']<h and ray['scene']['view'] in ['front-furniture','footprint','abstract-top','ports'],'actual same visible viewer coordinate ownership')
def exact_footprint(a,pose):
 d=a['diagnostic']['sourcePanel']['result'];m=a['metrics'];b,margin,fit,yaw={'aligned':([120,50],[8,60],True,0),'diagonal':([126,112],[2,-2],False,-math.atan2(.6,.8)),'right':([50,120],[78,-10],False,-math.pi/2)}[pose]
 demand(d['schema']=='bts.06-10.offline-footprint.v1' and d['pose']==pose and d['tile']==[120,50] and d['frame']==[128,110] and d['bounds']==b and d['totalMargin']==margin and d['fits'] is fit and d['deviceConnection'] is False,'exact original static footprint, not physical clearance')
 demand(abs(m['tokenYawRad']-yaw)<1e-12 and all(abs(x-y)<1e-7 for x,y in zip(m['tokenBox']['size'],[b[0]*.002,.013,b[1]*.002])) and all(m['tokenBox']['min'][i]-1e-7<=m['tokenVertexBox']['min'][i]<=m['tokenVertexBox']['max'][i]<=m['tokenBox']['max'][i]+1e-7 for i in range(3)),'actual same original token pose and distinct conservative/vertex boxes')
 demand(m['sourceBox']==m['priorBox'] and m['boardBox']['max'][0]<m['sourceBox']['min'][0]<m['sourceBox']['max'][0]<m['standBox']['min'][0],'exact rigid furniture datum and separately detached witnesses')
def exact_network(a,case):
 d=a['diagnostic']['evaluated'];demand(d and d['request']['caseId']==d['result']['caseId']==case and d['result']['authoritative'] is False,'exact abstract request and explicitly nonauthoritative result')
 r=d['result'];dx={'aligned':0,'partial':6,'touch':12,'disjoint':18}[case];w=max(0,12-dx);edge=[['A','A*'],['B','B*']] if w else []
 demand(r['offsetX']==dx and r['master']=={'length':100,'width':28,'height':8,'volume':100*28*8} and r['negative']=={'length':100,'width':28,'depth':8,'volume':100*28*8} and r['equalIdealDimensions'] and r['units']=='fictional diagram units','independent exact complementary rectangle volume and fictional dimensions')
 demand(r['graph']=={'nodes':['A','B','A*','B*'],'edges':edge,'bothOverlaps':bool(w)},'positive overlap only, boundary zero no edge')
 for k,center,p in zip('AB',[-35,35],r['ports']):
  lo,hi=center-6,center+6
  demand(p=={'id':k,'baseBounds':[lo,-6,hi,6],'overlayBounds':[lo+dx,-6,hi+dx,6],'overlapWidth':max(0,min(hi,hi+dx)-max(lo,lo+dx)),'overlapArea':w*12,'connected':w>0},'independent square intersection')
 demand(len(r['ports'])==2 and all(r['flags'][k] is False for k in ['actualEquipmentControl','actualProcess','actualCasting','actualBonding','actualMaterial','actualFluid','physicalMeasurement','biologicalSample','chemicalProcess','calibrated','qualifiedProcess']),'no process, material, fluid or measurement claim')
 m=a['metrics'];demand(m['overlapVisible']=={'A':bool(w),'B':bool(w)} and abs(m['overlayOffsetM']-dx*.003)<1e-12 and all(abs(x-y)<1e-7 for x,y in zip(m['reliefBox']['size'],[.3,.024,.084])) and abs(m['negativeBox']['max'][1]-m['recessFloorBox']['max'][1]-.024)<1e-7,'actual complementary solid/recess and fixed overlay position')
 for k in 'AB':demand(abs(m['overlapBox'][k]['size'][0]-w*.003)<1e-7 and abs(m['overlapBox'][k]['size'][2]-.036)<1e-7 if w else m['overlapBox'][k] is None,'actual same overlap rectangle or absent zero')
 exact_footprint(a,'aligned')
def early_inert_stages(x,stage):
 r=x['peer'];rows=x['rows'];a=r['initial'];b=r['target'];key='bts.instrument.06-10.current.v1';cases=[('synthetic-current',key,a,b,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',key,None,b,True,False,True)]
 demand(len(r['inertStages'])==len(rows)==3 and r['readback']==[a,b],'all three sequential native event stages and exact final peer readback')
 for i,(name,k,old,new,trust,local,session) in enumerate(cases):
  s=r['inertStages'][i];q=s['action'];obs=s['observed'];row=rows[i];e=row['event']
  demand(q['distinct'] and q['sameTop'] and q['documentId']==r['documentId'] and (q['name'],q['key'],q['old'],q['new'])==(name,k,old,new),'exact staged native peer documents and payload')
  demand(q['start']==i and q['nativeStart']==i and obs['rows']==rows[:i+1] and len(obs['events'])==i+1 and obs['events'][i]==e,'actual event captured before next independently staged event')
  demand(row['sameTrusted'] and row['sameKey'] and (e['key'],e['oldValue'],e['newValue'],e['isTrusted'],e['local'],e['session'])==(k,old,new,trust,local,session),'actual synthetic current or true unrelated local/session correct captured identity')
  if not trust:demand(q['dispatch'] is True and q['oldRead']==q['newRead']==a and q['capturedAfterAction']==i+1 and q['nativeAfterAction']==i+1,'actual synchronous synthetic event on current native area, no mutation')
  else:demand(q['dispatch'] is None and q['oldRead']==old and q['newRead']==new and q['capturedAfterAction']==i and q['nativeAfterAction']==i,'actual separate native peer storage write/readback before trusted event delivery')
  for v in [q['before'],q['afterAction'],e['before'],row['after'],obs['after']]:
   z=v['dom'];demand(v['raw']==a and v['reads']==v['writes']==v['draws']==v['boot']['leaseRequests']==0 and not v['gl'] and not v['boot']['released'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and 'during initialization' not in z['authority'],'no early writer/read/render/withdrawal latch on benign event')
def early_receipt(x,stage,kind):
 r=x['peer'];rows=x['rows'];p=x['passive'];key='bts.instrument.06-10.current.v1';a=r['initial'];b=r['target'];final=None if kind=='clear' else a
 demand(r['distinct'] and r['before']['boot']['stage']==stage and r['before']['boot']['reached'] and not r['before']['boot']['released'] and r['before']['reads']==r['before']['writes']==r['before']['draws']==r['before']['boot']['leaseRequests']==0 and not r['before']['gl'],'actual paused before session/renderer/lease and separate peer')
 demand(p['boot']['stage']==stage and p['boot']['returned'] and p['boot']['released'] and [v['kind'] for v in p['boot']['events']]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']==stage for v in p['boot']['events']) and p['boot']['events'][0]['at']<=p['boot']['events'][1]['at']<=p['boot']['events'][2]['at'],'actual native source/font promise and controlled release')
 if kind=='inert':
  early_inert_stages(x,stage)
 else:
  expected=[(key,a,b),(key,b,a)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,a)] if kind=='clear-then-restore' else [])
  demand(r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and r['readback']==([b,a] if kind=='roundtrip' else [None,a] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected and all(v['sameTrusted'] and v['sameKey'] and v['event']['isTrusted'] and v['event']['local'] and not v['event']['session'] for v in rows),'actual exact captured local events despite denied fresh accessor')
 for v in rows:
  before=v['event']['before'];after=v['after'];z=after['dom'];demand(before['raw']==after['raw']==final and before['reads']==after['reads']==before['writes']==after['writes']==before['draws']==after['draws']==after['boot']['leaseRequests']==0 and not after['gl'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual same-event before getter hidden/no reads/writes/draws/lease')
  demand(('during initialization' not in z['authority']) if kind=='inert' else ('during initialization' in z['authority']),'correct early event classification')
 if kind=='inert':demand(p['boot']['leaseRequests']==1 and p['gl'] and p['raw']==a and x['audit']['writable'] and x['audit']['lease'] and not x['audit']['writes'],'benign actual startup can later acquire one native lease')
 else:
  demand(p['raw']==final and p['reads']==p['draws']==p['boot']['leaseRequests']==0 and not p['writes'] and not p['gl'] and not any(v['name']==key for v in p['locks']['held']) and p['dom']['visibility']=='hidden' and p['dom']['panelChildren']==p['dom']['networkChildren']==0 and 'during initialization' in p['dom']['authority'] and not any('/equipment-prototypes/06-10/current/app.mjs' in v['stack'] for v in p['accessorFaults']),'actual post-release passive no late session/draw/lease/read/write and sticky hidden')
  neutral(x['audit']);q=x['reentry'];demand(x['audit']['raw']==final and not x['audit']['writes'] and q['documentId']!=r['documentId'] and q['accessorOK'] and q['audit']['raw']==final and q['audit']['lease'] and q['audit']['writable'] and not q['audit']['writes'],'actual new native document restores only current exact raw')
def early_cover(d,p):
 q=p['cover'];bg=q['background'];demand(bg.startswith('rgb(') and bg.endswith(')'),'native computed opaque cover RGB')
 rgb=tuple(map(int,bg[4:-1].split(', ')));demand(len(rgb)==3 and all(0<=v<=255 for v in rgb),'valid native RGB')
 f=(d/q['image']['file']).resolve();demand(f.is_relative_to(d.resolve()) and f.is_file() and SHA(f.read_bytes())==q['image']['sha256'],'exact retained native cover image bytes')
 with Image.open(f) as raw_image:
  im=raw_image.convert('RGB');demand(list(im.size)==q['image']['size'] and im.width>0 and im.height>0,'exact retained native cover dimensions')
  coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height)
 demand(coverage==q['coverage'] and coverage>=.9 and q['raw']==p['raw'] and q['reads']==q['writes']==q['draws']==0 and q['opacity']=='1' and q['visibility']=='visible' and q['center']=='scene-unavailable','independently rederived actual native early opaque pixel fraction and no late read/write/draw before own getter')
def native_legend_proof(d,metric):
 q=metric['nativeLegendProof'];s=metric['scene'];demand(q['scene']==s and q['rect']==metric['rect'] and q['before']==q['after'] and q['before']['raw']==metric['raw'],'actual unchanged camera/raw/write state during native legend proof')
 names=[('positive legend',-1.635),('negative legend',-1.145)];demand([x['name'] for x in q['labels']]==[v[0] for v in names],'both actual label proofs')
 M,W=s['projection'],s['worldInverse'];mul=lambda m,v:[sum(m[j*4+i]*v[j] for j in range(4)) for i in range(4)]
 l,t,r,b=q['rect'];width=r-l;height=b-t;demand(width==1600 and height==1200,'actual common backing and CSS dimensions')
 def point(x,w):
  demand(all(abs(a-b)<1e-10 for a,b in zip(x['world'],w)),'canonical exact label plane point')
  z=mul(M,mul(W,[*w,1]));nd=[z[i]/z[3] for i in range(3)];pix=[(nd[0]+1)*800,(1-nd[1])*600]
  demand(all(abs(a-b)<1e-7 for a,b in zip(nd,x['ndc'])) and all(abs(a-b)<1e-6 for a,b in zip(pix,x['pixel'])) and all(abs(a)<1 for a in nd),'actual independent same-camera projection fully inside frame')
 im=Image.open(d/metric['image']['file']).convert('RGB')
 for (name,cx),x in zip(names,q['labels']):
  label=next(v for v in s['labels'] if v['name']==name);threshold=9 if metric['view']=='abstract' else 12
  demand(x['label']==label and label['visible'] and label['inkHeightCSS']>=threshold and all(abs(v)<1 for v in label['ndc']) and x['center']==[cx,.8766,-.062],'actual glyph and exact source plane')
  for v,(a,b) in zip(x['corners'],[(-.17,-.02),(.17,-.02),(.17,.02),(-.17,.02)]):point(v,[cx+a,.8766,-.062-b])
  demand(len(x['corners'])==4 and len(x['samples'])==9,'exact corner count and nine actual native rays')
  for v,(a,b) in zip(x['samples'],[(a,b) for a in [-.12,0,.12] for b in [-.015,0,.015]]):
   w=[cx+a,.8766,-.062-b];point(v,w);h=v['hit'];demand(v['owned'] and abs(v['x']-(l+v['pixel'][0]))<.001 and abs(v['y']-(t+v['pixel'][1]))<.001 and h and h['name']==name and h['origin']=='authored-abstract-label' and h['action'] is None and not h['source'] and not h['authored'] and all(abs(a-b)<1e-6 for a,b in zip(h['worldPoint'],w)),'actual visible first native own passive label ray, not intervening solid')
  corners=[v['pixel'] for v in x['corners']];rect=[math.floor(min(v[0] for v in corners))-2,math.floor(min(v[1] for v in corners))-2,math.ceil(max(v[0] for v in corners))+2,math.ceil(max(v[1] for v in corners))+2];c=x['raster']
  demand(c['rect']==rect and 0<=rect[0]<rect[2]<=1600 and 0<=rect[1]<rect[3]<=1200,'exact projected native crop rectangle')
  crop=im.crop(tuple(rect));f=(d/c['file']).resolve();demand(f.is_relative_to(d.resolve()) and f.name.endswith('-'+name.replace(' ','-')+'-native-crop.png') and f.is_file() and SHA(f.read_bytes())==c['sha256'],'exact named native crop file/digest');actual=Image.open(f).convert('RGB');demand(actual.size==crop.size and crop.tobytes()==actual.tobytes() and list(actual.size)==c['size'],'actual unscaled crop pixels match original full native metric')
  mask=Image.new('1',crop.size);ImageDraw.Draw(mask).polygon([(v[0]-rect[0],v[1]-rect[1]) for v in corners],fill=1);values=[.2126*r+.7152*g+.0722*b for (r,g,b),m in zip(crop.getdata(),mask.getdata()) if m]
  demand(values and len(values)==c['pixels'] and min(values)==c['minLuma'] and max(values)==c['maxLuma'] and min(values)<max(values),'actual native descriptive contrast pixels, manual text inspection remains')
def independent_source_body(boot,base,released):
 r=boot['sourceBody'];x=r['response'];times=[x['fetchResolvedAt'],r['bodyCalledAt'],r['nativeResolvedAt'],r['qaDigestAt'],boot['events'][0]['at']]
 demand(r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['nativeArrayBuffer'] is True and r['bodyUsedAfter'] is True and r['originalResultHeld'] is True and r['bytes']==1301 and r['sha256']==MODULE_SHA,'native original exact ArrayBuffer identity/body proof, no clone/replay/extra digest')
 demand(x['url']==base+MODULE_PATH and x['type']=='basic' and x['status']==200 and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and all(math.isfinite(t) for t in times) and times==sorted(times),'exact actual original fetch Response/native body timing')
 demand(boot['stage']=='source' and boot['reached'] and boot['events'][0]['kind']=='native-promise-resolved' and boot['events'][0]['name']=='source','actual named source-body gate')
 if released:
  e=boot['events'];demand(boot['released'] and boot['returned'] and r['returnedSameObject'] is True and [v['kind'] for v in e]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']=='source' for v in e) and len(r['appDigests'])==1,'same actual buffer returned after controlled release, one application source digest')
  z=r['appDigests'][0];ts=[e[0]['at'],e[1]['at'],e[2]['at'],r['returnedAt'],z['at']]
  demand(z['sameBuffer'] is True and z['algorithm']=='SHA-256' and z['released'] and z['returned'] and all(math.isfinite(t) for t in ts) and ts==sorted(ts),'genuine application digest of same native buffer only after return')
 else:demand(not boot['released'] and not boot['returned'] and r['returnedSameObject'] is False and r['appDigests']==[] and 'returnedAt' not in r,'native source result still withheld, no app source digest or continuation')

def early_network_gate(directory,base,responses,docs,groups,prov,aligned):
 events=read(directory/'early-request-lifecycle.json');demand(events and all(math.isfinite(x['at']) for x in events) and all(a['at']<=b['at'] for a,b in zip(events,events[1:])),'native lifecycle observer order')
 by={};identfields=['page','document','id','url','resourceType','method','mainNavigation']
 for e in events:
  ident={k:e[k] for k in identfields};rr=by.setdefault(e['id'],[]);demand(not rr or all(rr[0][k]==v for k,v in ident.items()),'native identity changed');rr.append(e)
 responseby={r['requestId']:r for r in responses};demand(len(responseby)==len(responses)==len(by),'one observed response per actual request; no omitted/fabricated ID')
 for k,rr in by.items():
  demand([e['event'] for e in rr]==['request','response','finished','metadata-read'],'actual request->response->finished->deferred metadata sequence, no failed or missing request')
  r=responseby[k];e=rr[0];demand(e['method']=='GET' and e['document']>=1 and r['page']==e['page'] and r['document']==e['document'] and r['url']==e['url'] and r['resourceType']==e['resourceType'] and rr[1]['status']==r['status']==200,'response tied to same native request ID')
  demand(rr[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']},'actual deferred metadata receipt equals full source provenance')
 # Independent expected body pins derived from original and actual transformed standard build.
 z=prov['published'];required={'/equipment-prototypes/06-10/current/':[z['htmlBytes'],z['htmlSHA']],'/vendor/three/three.module.js':[z['vendorBytes'],z['vendorSHA']]}
 for n in ['scripts/viewer-theme.js','equipment/06-10/dry-table.glb','equipment/06-10/plan-view.mjs','equipment/06-10/example-footprint.json','equipment/06-10/vr.json','simulations/crystal-palace/working-models/06-10.glb.gz']:
  required['/'+n]=[prov[n]['bytes'],prov[n]['sha256']]
 demand(required[MODULE_PATH]==[1301,MODULE_SHA],'original exact native panel pin')
 seen=set();stage_cases=[(stage,kind) for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+[('source','genuine-pagehide')]
 for stage,kind in stage_cases:
  x=read(directory/f'early-{stage}-{kind}-network-before-peer.json');a=x['proof'];n=x['network'];key=(n['page'],n['document'])
  g=groups['early-genuine-pagehide' if kind=='genuine-pagehide' else 'early-'+stage+'-'+kind]
  docid=g['receipt']['documentId'] if kind=='genuine-pagehide' else g['peer']['documentId']
  demand(x['stage']==stage and x['kind']==kind and key not in seen and n['document']==1 and a['documentId']==docid and any(d['documentId']==docid and d['page']==n['page'] for d in docs),'unique named actual pre-peer document');seen.add(key)
  b=a['boot'];demand(b['stage']==stage and b['reached'] and not b['released'] and not b['returned'] and b['leaseRequests']==a['reads']==a['draws']==0 and not a['writes'] and not a['gl'] and a['raw']==aligned and a['origin']==base and a['dom']['visibility']=='hidden' and a['dom']['exportDisabled'] and [v['kind'] for v in b['events']]==['native-promise-resolved'],'actual native stage unreleased, no read/draw/write/lease, exact aligned raw')
  if stage=='source':independent_source_body(b,base,False);demand(a['sourceObjects']==0,'no application panel Blob before exact source digest/release')
  demand(0<n['eventCount']<=len(events),'valid actual lifecycle prefix')
  prefix=[e for e in events[:n['eventCount']] if (e['page'],e['document'])==key];started={e['id']:e for e in prefix if e['event']=='request'};end={e['id']:e for e in prefix if e['event'] in ['finished','failed']};metadata={e['id']:e for e in prefix if e['event']=='metadata-read'}
  snapshot={v['identity']['id']:v for v in n['requests']}
  demand(len(snapshot)==len(n['requests']) and set(snapshot)==set(started) and n['pending']==[k for k in started if k not in end],'actual pending identity set retained at held native gate')
  for k,v in snapshot.items():
   demand(v['identity']=={a:started[k][a] for a in identfields} and v['ended']==(end[k]['event'] if k in end else None) and v['complete']==(k in metadata),'actual snapshot identity/finish state tied to prefix')
   if k in metadata:demand(v['row']==responseby[k],'actual deferred metadata row preserved')
  pre=read(directory/f'early-{stage}-{kind}-network-before-body.json');pn=pre['network']
  demand(pre['proof']==a and (pn['page'],pn['document'])==key and 0<pn['eventCount']<=n['eventCount'],'same held native stage before/after deferred body observation')
  pe=[e for e in events[:pn['eventCount']] if (e['page'],e['document'])==key];ps={e['id'] for e in pe if e['event']=='request'};pf={e['id'] for e in pe if e['event']=='finished'};pm={e['id'] for e in pe if e['event']=='metadata-read'}
  demand(not pm and len(pn['requests'])==len(ps) and {v['identity']['id'] for v in pn['requests']}==ps and set(pn['pending'])==ps-pf and all(v['complete'] is False and v['ended']==('finished' if v['identity']['id'] in pf else None) for v in pn['requests']),'pre-body actual finished and pending IDs; no metadata read in native callbacks')
  demand(x['required']==required and set(x['matched'])==set(required),'all required exact native source/published paths')
  for path,pin in required.items():
   want=[k for k,v in started.items() if v['url']==base+path]
   demand(len(want)==1 and x['matched'][path]==want and want[0] in metadata and want[0] in pf and want[0] not in pm,'exact one named native request finished before deferred actual body read before peer')
   r=responseby[want[0]];demand([r.get('bytes'),r.get('sha256')]==pin and r.get('cacheControl')=='no-store' and not r.get('bodyError') and not r.get('headerError'),'exact actual pre-peer response bytes/hash/headers')
  if kind!='genuine-pagehide':
   rr=read(directory/f'early-{stage}-{kind}-network-peer-ready.json')
   if stage=='source':independent_source_body(rr['boot'],base,False)
   demand(rr['documentId']==docid and rr['distinct'] and rr['origin']==rr['ownOrigin']==base and rr['readback']==rr['raw']==aligned and rr['reads']==rr['draws']==rr['boot']['leaseRequests']==0 and not rr['writes'] and not rr['gl'] and not rr['boot']['released'] and not rr['boot']['returned'],'genuine distinct same-origin peer exact readback before native events')
 demand(len(seen)==13,'all 13 held-stage actual native gate receipts')
 # Each main document's actual network navigation, including the distinct sink.
 main=[e for e in events if e['event']=='request' and e['mainNavigation']]
 keys={(e['page'],e['document']) for e in main};demand(len(keys)==len(main)==len(docs)+1 and len([e for e in main if e['url']==base+'/qa-lifecycle-sink.html'])==1 and all(e['url'] in [base+'/equipment-prototypes/06-10/current/',base+'/qa-lifecycle-sink.html'] for e in main),'actual first/reload documents and one explicit navigation sink')
 demand(all((e['page'],e['document']) in keys for e in events),'no request attributed outside actual main-document lifecycle')

def validate(root,run,revision):
 metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[]
 for case in EXPECTED:
  p=root/f'pdms-v5-{case}';demand(p.is_dir(),f'missing case {case}');rec=read(p/'runner.json');res=read(p/'browser/case-result.json')
  demand(rec['run']==run and rec['attempt']=='1' and rec['sha']==revision and rec['case']==case and rec['job']=='capture','wrong current-run case provenance')
  demand(res['case']==case and res['revision']==revision and res['pass'] and res['rawSourceOnly'] is False and res['actualHardware'] is False and res['actualProcess'] is False and res['physicalQuest'] is False,'not exact standard-dist current pass')
  demand(rec['runnerName'] and 'trackingID' in rec,'runner receipt absent');worker_receipts.append(rec)
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'actual renderer receipts')
  d=p/'browser';groups=read(d/'groups.json');scalar_tree(groups);g=check_groups(case,groups);demand(not read(d/'page-errors.json'),'actual page errors');images(groups,d,allimages)
  prov=read(d/'provenance.json');demand(prov['published']['scope']=='actual standard npm build dist, not raw public' and prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'] and all(v['sourceEqual'] for k,v in prov.items() if k!='published'),'not actual standard build source provenance')
  responses=read(d/'responses.json');base=res['url'].split('/equipment-prototypes/')[0];docs=read(d/'blob-provenance.json');withheld=[g['early-source-'+k]['peer']['documentId'] for k in ['roundtrip','clear','clear-then-restore']]+[g['early-genuine-pagehide']['receipt']['documentId']] if case=='early' else [];actual=independent_blob_gate(base,responses,docs,case=='integrity',withheld);claimed=read(d/'verified-panel-provenance.json');demand(claimed['origin']==base and claimed['matchedPanelBlobs']==actual and set(claimed['withheldBeforeModule'])==set(withheld),'independent verified source Blob mismatch')
  demand(independent_http(base,responses,docs,case=='integrity')==read(d/'verified-source-http.json'),'actual HTTP source receipt mismatch');demand(independent_published_http(base,responses,docs,prov)==read(d/'verified-published-http.json'),'actual published exact body/headers proof mismatch')
  demand(any(x.get('status')==200 and '/scripts/viewer-theme.js' in x['url'] for x in responses) and any(x.get('status')==200 and '/vendor/three/three.module.js' in x['url'] for x in responses),'actual standard shared publication not loaded')
  console=read(d/'console.json');demand(not [x for x in console if x['type'] in ['error','warning'] and not(case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not(case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())],'unexpected browser warning/error')
  for runtime in ['node22','node24']:
   z=read(p/f'{runtime}-seeds.json');demand(z['canonicalSha256']==CANONICAL and SHA(z['canonical'].encode())==CANONICAL and len(z['canonical'].encode())==30055 and len(json.loads(z['canonical']))==14 and len(z['records'])==14 and z['records']==json.loads(z['canonical']),'exact dual canonical corpus and capacity record')
   log=(p/f'{runtime}-tests.log').read_text();demand('# pass 74' in log and '# fail 0' in log and 'actual native File byte handler rejects UTF-8 BOM' in log and 'genuine departure before delayed native-style lock callback' in log and 'final renderer instance wrapper extracted' in log and 'actual captured local Storage event withdraws before getter' in log and 'storage event after native-style callback acquisition' in log and 'actual pending boot rejects captured transition' in log and 'actual-shaped relief label correction' in log,'exact corrected dual source tests')
  demand((p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes(),'dual exact full seeds')
  if case=='normal':
   a=g['source-aligned']['audit'];m=a['metrics'];demand(not a['knownArchive'] and m['standVisible'] and m['boardVisible'] and m['priorFurnitureVisible'] and not m['sourceFurnitureVisible'],'original footprint separate and one historic empty bench');exact_footprint(a,'aligned')
   for pose in ['diagonal','right','aligned']:
    v=g['source-native-'+pose];native_ray(v,True,'Offline_footprint_token','next');b=v['audit'];exact_footprint(b,pose);demand(all(m[k]==b['metrics'][k] for k in ['boardUUID','bodyUUID','masterUUID','negativeUUID','overlayUUID','tokenUUID','overlapUUIDs']),'same native original token and separate board')
    live=(d/'downloads'/f'live-{pose}.json').read_bytes();r=v['archive'];demand(json.loads(live)==b['diagnostic']['sourcePanel']['result'] and len(live)==r['liveBytes'] and SHA(live)==r['liveSHA'] and r['available']==b['knownArchive'] and r['disabled'] is not r['available'],'actual live original export separate from frozen archive')
    if r['available']:
     archive=(d/'downloads'/f'archived-{pose}.json').read_bytes();demand(pose=='diagonal' and archive==live+b'\n' and len(archive)==r['bytes']==394 and SHA(archive)==r['sha']=='e42371994acae2ea04428e235f7d1b9c8c8355ae6d77a250d74cc97d138ed384','exact archived source bytes if and only if verified live output')
    else:demand(SHA(live+b'\n')!='e42371994acae2ea04428e235f7d1b9c8c8355ae6d77a250d74cc97d138ed384','archive refusal exact native runtime distinction')
   for pose in ['right','diagonal','aligned']:
    x=g['source-button-'+pose];b=x['audit'];exact_footprint(b,pose);demand(raw(b['raw'])['journal'][:-1]==raw(x['before'])['journal'] and raw(b['raw'])['journal'][-1]['type']=='pose' and raw(b['raw'])['journal'][-1]['payload']==pose and b['lastInput']['origin']=='Trusted operator button','actual exact native discrete pose')
   for i,(name,origin) in enumerate([('Browser batch · Muted parchment ivory unopened decorative facias','historical-dry-furniture'),('Offline_projection_frame_side','source'),('abstract rectangular raised relief','authored-abstract-fixture'),('exact recess floor','authored-abstract-fixture'),('abstract registration diagram','authored-abstract-fixture')],1):
    n=f'passive-witness-{i}';x=g[n];ray=x['ray'];pre=read(d/'rays'/f'{n}-pre.json');post=read(d/'rays'/f'{n}-actual.json');demand(pre=={k:v for k,v in ray.items() if k!='actual'} and post=={'ray':ray,'audit':x['audit']},'retained exact pre/post native nearest/raw/write evidence');passive_ray(ray,x['audit'],name,origin)
   b=g['exact-footprint-reload-export']['audit'];exact_footprint(b,'diagonal');demand((d/'downloads/footprint-session.json').read_text()==b['raw'] and not b['writes'],'exact source portable reload')
  if case=='math':
   selected=g['abstract-selected-no-receipt']['audit'];demand(selected['checkpoint']['receipt'] is None and selected['metrics']['overlapVisible']=={'A':False,'B':False},'selected math no receipt')
   for k in ['aligned','partial','touch','disjoint']:
    if k!='aligned':
     v=g['abstract-case-'+k];native_ray(v,False,'CASE','next-case',k,'case');demand(v['audit']['checkpoint']['receipt'] is None and v['audit']['metrics']['overlapVisible']=={'A':False,'B':False},'case clears previous result')
    v=g['abstract-evaluate-'+k];native_ray(v,False,'EVALUATE','evaluate');a=v['audit'];exact_network(a,k);demand(all(a['metrics'][i]==selected['metrics'][i] for i in ['boardUUID','bodyUUID','masterUUID','negativeUUID','overlayUUID','tokenUUID','overlapUUIDs']),'same actual modeled abstract fixture');b=(d/'downloads'/f'{k}-geometry.json').read_bytes();z=json.loads(b);demand(SHA(b)==v['sha'] and z['geometry']==a['diagnostic']['evaluated']['result'] and z['authoritative'] is False and z['sourceRequest']==a['diagnostic']['evaluated']['request'],'exact separate nonauthoritative abstract geometry diagnostic')
   v=g['abstract-exact-reload']['audit'];exact_network(v,'disjoint');demand((d/'downloads/disjoint-session.json').read_text()==v['raw'] and not v['writes'],'exact canonical journal restored')
   v=g['abstract-clear'];native_ray(v,False,'CLEAR','clear');demand(v['audit']['checkpoint']['receipt'] is None and v['audit']['metrics']['overlapVisible']=={'A':False,'B':False},'clear only mathematical receipt');cap=g['abstract-capacity-no-mutation']['audit'];demand(len(raw(cap['raw'])['journal'])==192 and not cap['writes'],'exact cap refusal, no write')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'exact actual publisher callback')
   demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['after']['raw']==h['before']['raw'] and h['after']['writes']==h['before']['writes'],'healthy native draw')
   demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual controlled stale shared callback no draw/read/write race')
   z=s['after']['dom'];demand(z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual hidden before own getter');neutral(g[EXPECTED[case][1]]['audit']);demand(not any(x['name']=='bts.instrument.06-10.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'actual released writer')
   p=g[EXPECTED[case][1]]['passive'];rgb=tuple(map(int,p['cover']['background'][4:-1].split(', ')));im=Image.open(d/p['image']['file']).convert('RGB');coverage=sum(x==rgb for x in im.getdata())/(im.width*im.height);demand(coverage==p['coverage'] and coverage>=.9 and p['reads']==s['after']['reads'] and p['writes']==s['after']['writes'] and p['draws']==s['after']['draws'] and p['raw']==s['after']['raw'] and p['center']=='scene-unavailable' and p['cover']['visibility']=='visible' and p['cover']['opacity']=='1','actual stale shared opaque cover before any own getter')
  if case=='authority':
   for n in EXPECTED[case][:45]:
    x=g[n]['first'];expected=True if n.endswith('-unknownSaved') else False if any(n.endswith('-'+k) for k in GETTERS[:6]) else None
    demand(x['first']==expected and x['after']['writes']==x['writes'] and x['after']['storageEvents']==x['events'] and x['after']['dom']['visibility']=='hidden' and x['after']['dom']['panelChildren']==x['after']['dom']['networkChildren']==0,'actual nominated first getter before native notification')
    neutral(g[n]['audit'])
   x=g['captured-roundtrip'];event=x['audit']['storageEvents'][x['peer']['events']:];v=x['peer']['readback'];demand(len(event)>=2 and [(e['oldValue'],e['newValue']) for e in event[:2]]==[(v[1],v[0]),(v[0],v[1])] and all(e['isTrusted'] and e['local'] for e in event[:2]) and x['audit']['raw']==v[1],'captured actual B→A event with exact final raw');neutral(x['audit'])
   x=g['captured-clear-key-null'];demand(any(e['isTrusted'] and e['local'] and e['key'] is None for e in x['audit']['storageEvents']) and x['audit']['raw'] is None,'actual trusted key-null clear');neutral(x['audit'])
   x=g['captured-other-area'];demand(any(e['isTrusted'] and e['session'] and not e['local'] for e in x['audit']['storageEvents']) and x['audit']['writable'] and x['audit']['lease'],'actual wrong storage area inert')
   for kind in ['roundtrip','clear','clear-then-restore']:captured_accessor(d,g['captured-accessor-denied-'+kind],kind)
   neutral(g['denied-startup-no-default']['audit']);neutral(g['trusted-export-denied']['audit'])
   x=g['actual-native-growing-quota'];demand(x['quota']['observedNativeQuota'] and not x['audit']['writable'] and x['audit']['writes'][-1]['fault'] is False,'actual native quota, not injected fault')
  if case=='consent':
   b=(d/'downloads/damaged-original.utf16le.bin').read_bytes();x=g['damaged-exact-utf16-forensic'];demand(b==b''.join(v.to_bytes(2,'little') for v in DAMAGED_UNITS) and len(b)==14 and x['units']==DAMAGED_UNITS and SHA(b)==x['sha'],'exact original damaged UTF16LE');damaged(raw_field(x['audit']))
   for name,x in g.items():
    if name=='damaged-exact-utf16-forensic':continue
    data=file_receipt(d,x,'untrusted-buffer' not in name);f=x['file'];a=x['audit']
    if name.startswith('damaged-'):
     damaged(raw_field(f,'beforeRaw'));damaged(raw_field(f,'afterRaw'))
     if '-refused-' in name or 'native-cancel' in name:damaged(raw_field(a))
    else:demand(isinstance(raw_field(f,'beforeRaw'),str) and isinstance(raw_field(f,'afterRaw'),str),'valid canonical raw string unchanged')
    if '-refused-' in name:
     demand(raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore']==f['writesAfter'] and f['modalsBefore']==f['modalsAfter'] and not a['dom']['modal'],'actual refusal before consent/write')
     if name.endswith('duplicate-schema'):demand(data.startswith(b'{"schema":"shadow","schema":'),'actual duplicate-schema bytes')
     if name.endswith('utf8-bom'):demand(data[:3]==b'\xef\xbb\xbf','actual BOM bytes')
     if name.endswith('malformed-utf8'):
      try:data.decode('utf-8','strict')
      except UnicodeDecodeError:pass
      else:raise AssertionError('invalid UTF8 fixture not invalid')
    elif 'native-cancel' in name:demand(f['modalBeforeDecision']['open'] and raw_field(a)==raw_field(f,'beforeRaw') and len(a['writes'])==f['writesBefore'] and any(e['type']=='click' and e['id']=='consent-cancel' and e['isTrusted'] for e in a['events']),'actual canceled no mutation')
    elif 'native-accept-exact' in name:demand(f['modalBeforeDecision']['open'] and a['raw'].encode()==data and len(a['writes'])==f['writesBefore']+1 and a['writable'] and any(e['type']=='click' and e['id']=='consent-accept' and e['isTrusted'] for e in a['events']),'actual trusted exact canonical replace')
    elif 'peer-notification-cancels' in name:
     demand(x['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'] and not a['dom']['modal'] and raw_field(x['peer'],'before')==raw_field(f,'beforeRaw'),'actual peer closes modal without affirmative');neutral(a)
     if name.startswith('damaged-'):damaged(raw_field(x['peer'],'before'));check_damaged_event(a,x['peer']['after'])
    elif 'peer-before-native-affirmative' in name:
     demand(x['peer']['event']['isTrusted'] and x['peer']['modal'] and x['peer']['peer']['distinct'] and a['raw']==x['peer']['after'] and not a['writes'] and raw_field(x['peer'],'before')==raw_field(x['peer']['peer'],'before')==raw_field(f,'beforeRaw'),'actual peer before genuine affirmative no overwrite');neutral(a)
     if name.startswith('damaged-'):damaged(raw_field(x['peer'],'before'));damaged(raw_field(x['peer']['peer'],'before'));check_damaged_event(a,x['peer']['after'])
  if case=='lifecycle':
   z=g['synthetic-pagehide-inert'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and any(e['type']=='pagehide' and not e['isTrusted'] for e in z['audit']['events']),'actual synthetic healthy inert')
   stage=g['actual-native-lock-offered-delayed']['stage'];demand(stage['events'][0]['kind']=='native-offer-before-app' and stage['events'][0]['mode']=='exclusive' and not stage['writer'] and not stage['lease'] and any(x['name']=='bts.instrument.06-10.current.v1' for x in stage['locks']['held']),'actual issued native pending exclusive offer')
   for name in ['genuine-pagehide-established-writer','genuine-pagehide-delayed-native-offer']:
    x=g[name];r=x['receipt'];q=x['successor'];demand(r['trusted'] and r['current'] and r['target'] in ['window','document'] and r['unknown'] and not r['lease'] and not r['writable'] and not r['writes'] and r['dom']['visibility']=='hidden' and r['dom']['panelChildren']==r['dom']['networkChildren']==0,'genuine native page departure')
    demand(q['raw']==r['raw'] and q['offer']=={'name':'bts.instrument.06-10.current.v1','mode':'exclusive'} and not any(x['name']=='bts.instrument.06-10.current.v1' for x in q['after']['held']),'actual successor released lock and raw exact')
    late=q['lateAppEvents'];c=x['classification']
    if name.endswith('delayed-native-offer'):
     demand(late and late[0]==r['lockEvents'][0]==stage['events'][0] and all(v['raw']==r['raw'] and v['writes']==0 and v['name']=='bts.instrument.06-10.current.v1' and v['mode']=='exclusive' for v in late),'actual native offer receipt exact raw')
     if len(late)==1:demand(c=='native offer observed; old app callback delivery not observed; no cancellation claim','absent actual old callback observation must not be called canceled')
     else:demand([v['kind'] for v in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[-1]['writable'] and not late[-1]['lease'] and late[-1]['unknown'] and c=='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released','actual late delivery and return after pagehide plus successor release')
    else:demand(late is None and c=='not applicable; established writer','established writer not delayed native case')
  if case=='early':
   early_network_gate(d,base,responses,docs,g,prov,read(p/'node22-seeds.json')['records']['aligned']['raw'])
   for stage in ['source','font-load','font-ready']:
    for kind in ['roundtrip','clear','clear-then-restore','inert']:
     x=g[f'early-{stage}-{kind}'];early_receipt(x,stage,kind)
     if stage=='source':
      independent_source_body(x['peer']['before']['boot'],base,False);independent_source_body(x['peer']['afterPeer']['boot'],base,False)
      for z in x['rows']:independent_source_body(z['event']['before']['boot'],base,False);independent_source_body(z['after']['boot'],base,False)
      if kind=='inert':
       for z in x['peer']['inertStages']:
        for t in [z['action']['before'],z['action']['afterAction'],z['observed']['after']]:independent_source_body(t['boot'],base,False)
      independent_source_body(x['passive']['boot'],base,True)
      own=next(z for z in docs if z['documentId']==x['peer']['documentId']);independent_source_body(own['boot'],base,True)
     demand(read(d/f'early-{stage}-{kind}-events.json')==x['rows'],'actual preassertion native event rows preserved')
     if kind=='inert':
      r=x['peer'];demand(read(d/f'early-{stage}-inert-stages.json')==r['inertStages'],'exact staged native action and observed records')
      for q in r['inertStages']:
       name=q['action']['name'];demand(read(d/f'early-{stage}-inert-{name}-action.json')==q['action'] and read(d/f'early-{stage}-inert-{name}-observed.json')==q['observed'],'exact native stage action/observation saved before assertion')
      allrows=read(d/f'early-{stage}-inert-all-before-assert.json');demand(allrows['rows']==x['rows'] and allrows['readback']==r['readback'],'native readback and all three prior rows')
     if kind!='inert':
      early_cover(d,x['passive'])
   x=g['early-genuine-pagehide'];r=x['receipt'];q=x['successor'];key='bts.instrument.06-10.current.v1';independent_source_body(r['boot'],base,False);own=next(z for z in docs if z['documentId']==r['documentId']);independent_source_body(own['boot'],base,False);demand(r['trusted'] and r['synthetic'] and r['target'] in ['window','document'] and r['current'] and r['raw']==q['raw'] and r['reads']==r['draws']==r['boot']['leaseRequests']==0 and not r['writes'] and not r['gl'] and r['dom']['visibility']=='hidden' and 'Page departed' in r['dom']['authority'] and q['offer']=={'name':key,'mode':'exclusive'} and not any(v['name']==key for v in q['after']['held']) and 'not observed' in x['classification'],'actual native early departure and successor, no inferred cancellation')
  if case=='gl':
   z=g['synthetic-gl-refused'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and not z['audit']['writes'],'synthetic GL healthy unchanged raster')
   for name in EXPECTED[case][1:]:
    x=g[name];l=x['lost'];e=x['end'];demand(any(z['type']=='webglcontextlost' and z['isTrusted'] and z['nativeLost'] for z in l['events']) and any(z['type']=='webglcontextrestored' and z['isTrusted'] and z['nativeLost'] is False for z in e['events']),'actual genuine GL loss/restore');demand(not l['writable'] and l['scene'] is None and l['metrics'] is None and l['dom']['visibility']=='hidden' and l['dom']['panelChildren']==l['dom']['networkChildren']==0 and l['raw']==x['receipt']['raw']==x['initial'] and not l['writes'] and not e['writes'] and l['checkpoint']['receipt']['caseId']=='aligned','actual rendering withdrawal without fake hold/saved process')
    if name=='native-gl-healthy':demand(e['raw']==x['initial'] and all(e['metrics'][k]==x['identity'][k] for k in ['boardUUID','bodyUUID','masterUUID','negativeUUID','overlayUUID','tokenUUID','overlapUUIDs']) and e['lease'] and e['writable'] and x['reentry'] is None,'same real modeled board after actual restore');exact_network(e,'aligned')
    else:
     target=x['initial'] if name=='native-gl-read-denied-restore' else x['peer']['after'];demand(e['raw']==target and (name!='native-gl-peer-restore' or x['peer']['distinct']),'exact raw after denied/peer restore');neutral(e);q=x['reentry'];a=q['audit'];demand(q['oldDocument']!=q['newDocument'] and a['raw']==target and a['lease'] and a['writable'] and not a['writes'] and a['dom']['visibility']=='visible','new native document recovers exact current raw')
  if case in ['broad','macros']:
   for group in groups:
    n,q=match(group);metrics+=n;pairs+=q
    for row in group['rows']:
     l,t,r,b=row['rect'];ol,ot,orr,ob=row['operator'];demand(0<=l<r<=row['viewport'][0] and 0<=t<b<=row['viewport'][1] and (r<=ol or orr<=l or b<=ot or ob<=t) and r-l==1600 and b-t==1200 and len(row['hits'])==9,'native metric actual viewport/no adjacent overlay')
     sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'],'actual native drawing absent')
     demand(sh['after']['flatDraws']==sh['before']['flatDraws'] and not sh['after']['flatShaders'],'supplied source normals, no unexpected derivative substitute')
     if row['view'] in ['whole','front','rear','side','top']:demand(not row['wholeBoxClipped'],'conservative actual whole-scene bounds clipped')
     names={'abstract':'external teaching plaque','abstract-top':'equal dimensions legend','relief':'positive legend','ports':'port condition legend','footprint':'footprint legend'}
     if row['mode']=='refined' and row['view'] in names:
      label=next(x for x in row['scene']['labels'] if x['name']==names[row['view']]);demand(label['visible'] and all(abs(q)<1 for q in label['ndc']) and label['inkHeightCSS']>=12,'actual macro glyph projection evidence')
     if row['mode']=='refined' and row['view'] in ['abstract','abstract-top','relief']:
      native_legend_proof(d,row);demand(read(d/'metric'/f"{row['theme']}-{row['view']}-{row['mode']}-native-label-rays.json")==row['nativeLegendProof'],'exact actual native label ray/crop receipt')
     if row['view']=='top' and row['theme']=='light':
      pixels=row['litFurniturePixels'];M=row['scene']['projection'];W=row['scene']['worldInverse'];mul=lambda m,v:[sum(m[j*4+i]*v[j] for j in range(4)) for i in range(4)]
      im=Image.open(d/row['image']['file']).convert('RGB');bg=row['cornersRGBA'][0][:3];world=[[-.45,.9144,0],[0,.9144,0],[.45,.9144,0]];demand([x['world'] for x in pixels['patches']]==world,'fixed source face patch world points')
      for point,x in zip(world,pixels['patches']):
       z=mul(M,mul(W,[*point,1]));cx=round((z[0]/z[3]+1)*800);cy=round((1-z[1]/z[3])*600);rect=[cx-3,cy-3,cx+4,cy+4];demand(x['rect']==rect and 0<=rect[0]<rect[2]<=1600 and 0<=rect[1]<rect[3]<=1200,'independent actual native pixel projection')
       src=list(im.crop(tuple(rect)).getdata());luma=[.2126*r+.7152*g+.0722*b for r,g,b in src];rgb=[statistics.median(v[k] for v in src) for k in range(3)];dif=sum(abs(a-b) for a,b in zip(rgb,bg));demand(len(src)==x['count']==49 and statistics.median(luma)==x['medianLuma'] and rgb==x['medianRGB'] and sum(v>25 for v in luma)/len(luma)==x['nonBlackFraction'] and dif==x['backgroundDifference'] and x['medianLuma']>=32 and x['nonBlackFraction']>=.95 and dif>=15,'actual native lit empty furniture pixels differ from background')
   if case=='broad':
    pairsrows=list(zip(g['matched-light-whole']['rows'],g['matched-dark-whole']['rows']));demand(all(a['raw']==b['raw'] and a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] for a,b in pairsrows),'actual same raw light/dark raster')
  if case=='narrow':
   previous={}
   for row in groups:
    q=row['metric'];caseid,_,theme,width=row['group'].split('-');w=int(width);dx={'aligned':0,'partial':6,'touch':12,'disjoint':18}[caseid];overlap=max(0,12-dx);pose='diagonal' if caseid=='partial' else 'aligned';bound,margin,fit=([126,112],[2,-2],False) if pose=='diagonal' else ([120,50],[8,60],True)
    demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['viewportImage']['size']==q['viewport'] and q['viewport'][0]==w and q['theme']==theme and q['writes']==0,'actual native responsive no overflow and no writes');demand(previous.setdefault(caseid,q['raw'])==q['raw'],'exact same raw across themes/resize')
    demand(len(q['charts'])==2,'both actual charts');charts+=2;r=q['state']['evaluated']['result'];source=q['state']['sourcePanel']['result'];demand(r['caseId']==caseid and r['authoritative'] is False and source['pose']==pose and source['bounds']==bound and source['totalMargin']==margin and source['fits'] is fit,'exact separate original source and geometry')
    for name,c in q['charts'].items():
     text=c['texts'];l,t,rgt,b=c['rect'];demand(text and all('BTS Gothic' in x['family'] and x['height']>=9 and x['rect'][0]>=l-.01 and x['rect'][2]<=rgt+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in text),'actual chart label bounds/font')
     for i,x in enumerate(text):
      for y in text[i+1:]:
       a,b=x['rect'],y['rect'];demand(min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,'actual chart text intersection')
     if name=='panel-plot':
      signed=lambda v:('+' if v>0 else '')+str(v);demand(c['data']=={'presentation':c['presentation'],'pose':pose,'bounds':','.join(map(str,bound)),'margin':','.join(map(str,margin)),'fits':str(fit).lower()} and [x['text'] for x in text]==['Detached footprint · '+pose,'Bounds '+' × '.join(map(str,bound))+' units · '+('fits' if fit else 'overhang'),'Total margin X '+signed(margin[0])+' / Y '+signed(margin[1])+' units'] and [[float(x['w']),float(x['h'])] for x in c['primitives']]==[[192,165],[180,75],[u*1.5 for u in bound]],'exact native original drawing and geometry')
     else:demand(c['data']=={'presentation':c['presentation'],'case':caseid,'evaluated':'true','edges':str(2 if overlap else 0)} and c['ports']==[{'id':k,'area':str(12*overlap)} for k in 'AB'] and [x['text'] for x in text]==[{'aligned':'Coincident outlines','partial':'Partial overlap','touch':'Boundary touch','disjoint':'Disjoint outlines'}[caseid]+' · geometry*']+[k+' · overlap '+str(12*overlap)+' u²' for k in 'AB']+[str(2 if overlap else 0)+' positive-area edges','Evaluated illustration · no process'],'exact conceptual area and graph, zero boundary not connected')
    demand(q['table']==[[k,str(overlap),str(12*overlap),'Positive overlap' if overlap else 'No edge'] for k in 'AB'] and q['drop']==str(dx)+' u*','exact visible abstract overlap/units')
  if case=='integrity':
   for n in ['dry-table.glb','plan-view.mjs']:
    x=g['same-length-digest-refusal-'+n]['audit'];neutral(x);r=g['independent-icon-'+n]['receipt'];demand(not x['writes'] and r['status']==200 and r['cacheControl']=='no-store' and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','same-length tamper refusal, separate HTTP icon')
  demand({str(x.resolve()) for x in d.rglob('*.png')}<={str(x) for x in allimages},'unreferenced actual PNG evidence');summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('pdms-v5-*'))=={f'pdms-v5-{x}' for x in EXPECTED},'wrong current-run artifact union')
 demand((metrics,pairs,charts)==(33,19,64) and sum(len(EXPECTED[x]) for x in EXPECTED)==170,'complete matched metric/pair/chart and group union')
 return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Runner Worker UUIDs independently verified from job log; guest hostname not physical isolation','metrics':metrics,'pairs':pairs,'charts':charts,'uniquePngs':len(allimages),'scope':'Actual standalone standard build, exact empty dry furniture/original detached footprint and separate abstract geometric witnesses only; no physical Quest, native Palace, material or process'}

def early_network_selftest():
 # Synthetic negative validator fixture only, never an actual native result.
 import copy,tempfile
 base='http://127.0.0.1:9000';paths=['scripts/viewer-theme.js','equipment/06-10/dry-table.glb','equipment/06-10/plan-view.mjs','equipment/06-10/example-footprint.json','equipment/06-10/vr.json','simulations/crystal-palace/working-models/06-10.glb.gz']
 prov={'published':{'htmlBytes':1,'htmlSHA':'a','vendorBytes':2,'vendorSHA':'b'},**{n:{'bytes':3,'sha256':'c'} for n in paths}};prov['equipment/06-10/plan-view.mjs']={'bytes':1301,'sha256':MODULE_SHA}
 pins={'/equipment-prototypes/06-10/current/':[1,'a'],'/vendor/three/three.module.js':[2,'b'],**{'/'+n:[prov[n]['bytes'],prov[n]['sha256']] for n in paths}}
 events=[];responses=[];docs=[];g={};files={};cases=[(s,k) for s in ['source','font-load','font-ready'] for k in ['roundtrip','clear','clear-then-restore','inert']]+[('source','genuine-pagehide')]
 def request(page,doc,n,path,pin,nav):
  id=f'{page}/request-{n}';i={'page':page,'document':doc,'id':id,'url':base+path,'resourceType':'document' if nav else 'fetch','method':'GET','mainNavigation':nav}
  row={'page':page,'document':doc,'requestId':id,'url':i['url'],'resourceType':i['resourceType'],'status':200,'cacheControl':'no-store','bytes':pin[0],'sha256':pin[1]};responses.append(row)
  meta={k:v for k,v in row.items() if k not in ['page','url','resourceType','requestId','document']}
  for event,extra in [('request',{}),('response',{'status':200}),('finished',{})]:events.append({**i,'event':event,'at':len(events),**extra})
  return {'identity':i,'ended':'finished','complete':True,'row':row}
 def metadata(rows):
  for v in rows:
   meta={k:a for k,a in v['row'].items() if k not in ['page','url','resourceType','requestId','document']}
   events.append({**v['identity'],'event':'metadata-read','at':len(events),'receipt':meta})
 for j,(stage,kind) in enumerate(cases,1):
  page='page-'+str(j);docid='doc-'+str(j);docs.append({'page':page,'documentId':docid});g['early-genuine-pagehide' if kind=='genuine-pagehide' else 'early-'+stage+'-'+kind]={'receipt' if kind=='genuine-pagehide' else 'peer':{'documentId':docid}}
  rows=[request(page,1,n,path,pin,n==1) for n,(path,pin) in enumerate(pins.items(),1)]
  b={'stage':stage,'reached':True,'released':False,'returned':False,'leaseRequests':0,'events':[{'kind':'native-promise-resolved'}]}
  if stage=='source':
   b['events'][0].update(name='source',at=5)
   b['sourceBody']={'seam':'native original Response.arrayBuffer result held before application digest','fetchCalls':1,'bodyCalls':1,'qaDigestCalls':1,'appDigests':[],'originalResultHeld':True,'returnedSameObject':False,'sameResponse':True,'argsLength':0,'bodyCalledAt':2,'nativeResolvedAt':3,'bodyUsedAfter':True,'nativeArrayBuffer':True,'bytes':1301,'sha256':MODULE_SHA,'qaDigestAt':4,'response':{'url':base+MODULE_PATH,'status':200,'type':'basic','ok':True,'instance':True,'bodyUsedBefore':False,'fetchResolvedAt':1}}
  a={'sourceObjects':0,'documentId':docid,'boot':b,'raw':'A','origin':base,'reads':0,'draws':0,'writes':[],'gl':False,'dom':{'visibility':'hidden','exportDisabled':True}}
  files[f'early-{stage}-{kind}-network-before-body.json']={'proof':a,'network':{'page':page,'document':1,'eventCount':len(events),'requests':[{**v,'complete':False,'row':{k:a for k,a in v['row'].items() if k not in ['bytes','sha256','cacheControl']}} for v in rows],'pending':[]}}
  metadata(rows)
  files[f'early-{stage}-{kind}-network-before-peer.json']={'stage':stage,'kind':kind,'proof':a,'network':{'page':page,'document':1,'eventCount':len(events),'requests':rows,'pending':[]},'required':pins,'matched':{path:[row['identity']['id']] for path,row in zip(pins,rows)}}
  if kind!='genuine-pagehide':files[f'early-{stage}-{kind}-network-peer-ready.json']={**a,'distinct':True,'readback':'A','ownOrigin':base}
 metadata([request('page-13',2,9,'/qa-lifecycle-sink.html',[4,'d'],True)]);files['early-request-lifecycle.json']=events
 with tempfile.TemporaryDirectory() as td:
  td=pathlib.Path(td)
  def run(f,r):
   for n,v in f.items():(td/n).write_text(json.dumps(v))
   early_network_gate(td,base,r,docs,g,prov,'A')
  run(files,responses)
  for kind in ['missing-finished','wrong-request-id','wrong-body','wrong-pending','wrong-peer','released','wrong-status','wrong-document','missing-stage','missing-required','metadata-before-finished','wrong-lifecycle-order','orphan-response','forged-prebody-complete','cloned-buffer','body-used-before','wrong-source-response','repeat-fetch','repeat-native-read','wrong-native-hash','pre-release-digest','premature-return','pre-source-blob']:
   f=copy.deepcopy(files);r=copy.deepcopy(responses);e=f['early-request-lifecycle.json'];q=f['early-source-roundtrip-network-before-peer.json']
   if kind=='missing-finished':e.pop(2)
   if kind=='wrong-request-id':e[1]['id']='unseen'
   if kind=='wrong-body':r[3]['sha256']='wrong'
   if kind=='wrong-pending':q['network']['pending']=['phantom']
   if kind=='wrong-peer':f['early-source-roundtrip-network-peer-ready.json']['origin']='http://foreign'
   if kind=='released':q['proof']['boot']['released']=True
   if kind=='wrong-status':r[1]['status']=304
   if kind=='wrong-document':r[1]['document']=2
   if kind=='missing-stage':q['network']['eventCount']=0
   if kind=='missing-required':q['matched'].pop(MODULE_PATH)
   if kind=='metadata-before-finished':e[2]['event'],e[3]['event']=e[3]['event'],e[2]['event']
   if kind=='wrong-lifecycle-order':e[1]['at']=-1
   if kind=='orphan-response':r.pop()
   if kind=='forged-prebody-complete':f['early-source-roundtrip-network-before-body.json']['network']['requests'][0]['complete']=True
   body=q['proof']['boot']['sourceBody']
   if kind=='cloned-buffer':body['sameResponse']=False
   if kind=='body-used-before':body['response']['bodyUsedBefore']=True
   if kind=='wrong-source-response':body['response']['url']=base+'/different'
   if kind=='repeat-fetch':body['fetchCalls']=2
   if kind=='repeat-native-read':body['bodyCalls']=2
   if kind=='wrong-native-hash':body['sha256']='wrong'
   if kind=='pre-release-digest':body['appDigests']=[{'sameBuffer':True,'released':False}]
   if kind=='premature-return':body['returnedSameObject']=True
   if kind=='pre-source-blob':q['proof']['sourceObjects']=1
   try:run(f,r)
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe early lifecycle receipt accepted '+kind)
 # Separate post-release identity/timing negatives, not native observation.
 hold=copy.deepcopy(files['early-source-roundtrip-network-before-peer.json']['proof']['boot']);hold['released']=hold['returned']=True;hold['events'] += [{'kind':'controlled-release','name':'source','at':6},{'kind':'native-result-returned','name':'source','at':7}];h=hold['sourceBody'];h['returnedSameObject']=True;h['returnedAt']=8;h['appDigests']=[{'sameBuffer':True,'algorithm':'SHA-256','at':9,'released':True,'returned':True}]
 independent_source_body(hold,base,True)
 for name in ['substituted','early-digest','two-app-digests','wrong-algorithm','old-timestamp']:
  b=copy.deepcopy(hold);r=b['sourceBody'];a=r['appDigests'][0]
  if name=='substituted':r['returnedSameObject']=False
  if name=='early-digest':a['released']=False
  if name=='two-app-digests':r['appDigests'].append(a)
  if name=='wrong-algorithm':a['algorithm']='SHA-1'
  if name=='old-timestamp':a['at']=6
  try:independent_source_body(b,base,True)
  except AssertionError:pass
  else:raise AssertionError('unsafe actual native source-return witness '+name)
 print('strict held native required response/body, pending, peer, ordered lifecycle and exact source-buffer gate 28 negative fixtures passed')

def selftest():
 early_network_selftest()
 for case,names in EXPECTED.items():
  g=[{'group':n} for n in names];check_groups(case,g)
  for bad in [g[:-1],g+[g[0]],g[1:]+[g[0]]]:
   if bad==g:continue
   try:check_groups(case,bad)
   except AssertionError:pass
   else:raise AssertionError('incomplete/duplicate/reordered groups wrongly accepted')
 base={k:0 for k in FIELDS};base['position']=[0,0,0];row={'scene':base,'raw':'x','mode':'source','backing':[1600,1200],'client':[1600,1200],'dpr':1,'image':{'size':[1600,1200]},'hits':[True]*9,'docRect':[0,0,1600,1200],'boxNdc':{},'wholeBoxClipped':False};other={**row,'mode':'refined','scene':dict(base)};q={'group':'matched-light-footprint','rows':[row,other],'pairs':1};assert match(q)==(2,1);other['scene']['position']=[.01,0,0]
 try:match(q)
 except AssertionError:pass
 else:raise AssertionError('mismatched camera accepted')
 import copy
 local='http://127.0.0.1:8123';u='blob:'+local+'/1234';h={'url':local+MODULE_PATH,'page':'p1','status':200,'bytes':1301,'sha256':MODULE_SHA,'cacheControl':'no-store','conditional':{'if-modified-since':None,'if-none-match':None}};rr={'url':u,'page':'p1','status':200,'resourceType':'script'};obj={'url':u,'type':'text/javascript','size':1301,'observedBytes':1301,'sha256':MODULE_SHA,'origin':local,'createdAt':1,'revokedAt':2,'stack':'/equipment-prototypes/06-10/current/app.mjs?viewer-theme=1'};doc={'documentId':'doc1','origin':local,'page':'p1','objects':[obj]};assert len(independent_blob_gate(local,[h,rr],[doc],False))==1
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
 # Same-origin prefix is never enough. Only an actual HTTP 200 response
 # can pass the normal-local gate, including unrelated requested assets.
 good={'url':local+'/style.css','status':200,'page':'p1','resourceType':'stylesheet','cacheControl':'no-store','conditional':{'if-modified-since':None,'if-none-match':None}}
 assert len(independent_blob_gate(local,[h,good,rr],[doc],False))==1
 for row in [{**good,'url':local+'/missing.js','status':404},{'url':local+'/failed.js','page':'p1','failure':'net::ERR_FAILED'},{**good,'status':304},{**good,'status':200,'failure':'net::ERR_FAILED'},{'url':local+'/no-status','page':'p1'},{**good,'cacheControl':None},{**good,'cacheControl':'max-age=3600'},{**good,'conditional':{}},{**good,'headerError':'missing native headers'}]:
  try:independent_blob_gate(local,[h,row,rr],[doc],False)
  except AssertionError:pass
  else:raise AssertionError('unsafe local HTTP provenance accepted')
 # Exact built body and native no-store header receipts cannot be replaced
 # by the source raw bytes, cached status or a different page.
 pub={'published':{'htmlBytes':100,'htmlSHA':'a'*64,'vendorBytes':631075,'vendorSHA':'b'*64},'scripts/viewer-theme.js':{'bytes':4093,'sha256':'c'*64}}
 pins=[('/equipment-prototypes/06-10/current/',100,'a'*64),('/vendor/three/three.module.js',631075,'b'*64),('/scripts/viewer-theme.js',4093,'c'*64)]
 served=[{'url':local+path,'page':'p1','status':200,'cacheControl':'no-store','bytes':n,'sha256':digest} for path,n,digest in pins]
 assert len(independent_published_http(local,served,[doc],pub))==3
 for z in [served[1:],served+[served[0]],[served[0],{**served[1],'status':304},served[2]],[served[0],{**served[1],'sha256':'0'*64},served[2]],[served[0],{**served[1],'bytes':631039},served[2]],[served[0],{**served[1],'page':'other'},served[2]],[served[0],{**served[1],'cacheControl':'max-age=3600'},served[2]],[served[0],{**served[1],'bodyError':'no actual native body'},served[2]]]:
  try:independent_published_http(local,z,[doc],pub)
  except AssertionError:pass
  else:raise AssertionError('wrong actual published provenance accepted')
 # Verified HTTP without Blob is permitted only for independently nominated
 # early-source document, not arbitrary skip/exemption.
 held={**doc,'objects':[],'boot':{'stage':'source','reached':True,'leaseRequests':0}}
 assert independent_blob_gate(local,[h],[held],False,['doc1'])==[]
 for x,ids in [({**held,'boot':{'stage':'font-load','reached':True,'leaseRequests':0}},['doc1']),(held,[]),({**held,'boot':{'stage':'source','reached':True,'leaseRequests':1}},['doc1'])]:
  try:independent_blob_gate(local,[h],[x],False,ids)
  except AssertionError:pass
  else:raise AssertionError('unsafe early module omission accepted')
 # Independent exact native HTTP gate must refuse wrong digest and duplicates.
 local='http://127.0.0.1:8123';pins={MODULE_PATH:(1301,MODULE_SHA),'/equipment/06-10/dry-table.glb':(380128,'87715bae30dec47144575121574d0a0fda57abba3d7695bf6e2e77765db9dea4'),'/equipment/06-10/example-footprint.json':(394,'e42371994acae2ea04428e235f7d1b9c8c8355ae6d77a250d74cc97d138ed384'),'/equipment/06-10/vr.json':(768,'a08b242f5dcad0e7ca126b5e2c1f2b0f2b0f316c701ab60489a9c093dd99b2ed'),'/simulations/crystal-palace/working-models/06-10.glb.gz':(49832,'f1171b6f1baa52a05f74acd7b25fc9a934230d3c3aabbf27835be1fdcb9a2816')}
 rows=[{'url':local+p,'status':200,'bytes':v[0],'sha256':v[1]} for p,v in pins.items()];assert len(independent_http(local,rows,[{}],False))==5
 for changed in [rows[1:],rows+[rows[0]],[{**rows[0],'sha256':'0'*64}]+rows[1:]]:
  try:independent_http(local,changed,[{}],False)
  except AssertionError:pass
  else:raise AssertionError('unsafe actual HTTP receipt accepted')
 # Self-test only: deliberately fabricated receipt/image fixtures exercise the
 # independent validator, not actual browser evidence. Actual captures required.
 import tempfile
 with tempfile.TemporaryDirectory() as temp:
  td=pathlib.Path(temp);key='bts.instrument.06-10.current.v1';bg=(234,223,201);other=(1,2,3)
  Image.new('RGB',(100,100),other).save(td/'before.png');Image.new('RGB',(100,100),bg).save(td/'after.png');imgs=[{'file':f,'sha256':SHA((td/f).read_bytes()),'size':[100,100]} for f in ['before.png','after.png']]
  vis={'visibility':'visible','panelChildren':2,'networkChildren':2};hid={'visibility':'hidden','unknown':True,'body':'Unavailable','panelChildren':0,'networkChildren':0,'exportDisabled':True,'caseDisabled':True,'caseText':'Case unavailable','authority':'External storage event; saved custody unknown; reload required'};before={'raw':'A','reads':2,'writes':0,'draws':9,'dom':vis};after={**before,'dom':hid,'cover':{'background':'rgb(234, 223, 201)','display':'grid','visibility':'visible','opacity':'1'},'centerOwner':'scene-unavailable'}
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
   if kind=='source-reacquire':a['accessorFaults']=[{'stack':'/equipment-prototypes/06-10/current/app.mjs'}]
   if kind=='wrong-pixels':a['pixelEvidence']['samples'][0]['after']=[0,0,0]
   if kind=='no-reentry':v['reentry']['documentId']='old'
   if kind=='missing-event':a['rows'].pop()
   try:captured_accessor(td,v,'roundtrip')
   except AssertionError:pass
   else:raise AssertionError('unsafe fabricated accessor receipt accepted '+kind)
 # Synthetic validator fixture only: the exact visible overlay is not the buried face.
 h={'name':'original detached drawing display','origin':'source-panel-overlay','action':None,'source':False,'authored':False};event={'type':'pointerup','isTrusted':True,'id':'instrument','x':10,'y':10};q={'own':True,'x':10,'y':10,'rect':[0,0,100,100],'viewport':[100,100],'scene':{'view':'footprint'},'hit':h,'beforeRaw':'A','beforeWrites':[{'raw':'A'}],'actual':{'own':True,'event':event,'events':[event],'hit':h,'raw':'A','writes':[{'raw':'A'}]}};a={'raw':'A','writes':[{'raw':'A'}]};passive_ray(q,a,h['name'],h['origin'])
 for kind in ['buried-face','wrong-origin','active','untrusted','wrong-own','write','raw','duplicate']:
  z=copy.deepcopy(q)
  if kind=='buried-face':z['actual']['hit']['name']='Plaque_face'
  if kind=='wrong-origin':z['actual']['hit']['origin']='source'
  if kind=='active':z['actual']['hit']['action']='cycle'
  if kind=='untrusted':z['actual']['event']['isTrusted']=False
  if kind=='wrong-own':z['actual']['own']=False
  if kind=='write':z['actual']['writes'].append({'raw':'B'})
  if kind=='raw':z['actual']['raw']='B'
  if kind=='duplicate':z['actual']['events'].append(z['actual']['event'])
  try:passive_ray(z,a,h['name'],h['origin'])
  except AssertionError:pass
  else:raise AssertionError('unsafe passive native fixture accepted '+kind)
 # Actual independent math validator adversarial test: source-like receipt only.
 seeds=pathlib.Path(__file__).parent/'qa-seeds.mjs'
 flags={k:False for k in ['actualEquipmentControl','actualProcess','actualCasting','actualBonding','actualMaterial','actualFluid','physicalMeasurement','biologicalSample','chemicalProcess','calibrated','qualifiedProcess']}
 for case,dx in [('aligned',0),('partial',6),('touch',12),('disjoint',18)]:
  w=max(0,12-dx);r={'caseId':case,'authoritative':False,'offsetX':dx,'master':{'length':100,'width':28,'height':8,'volume':22400},'negative':{'length':100,'width':28,'depth':8,'volume':22400},'equalIdealDimensions':True,'units':'fictional diagram units','graph':{'nodes':['A','B','A*','B*'],'edges':[['A','A*'],['B','B*']] if w else [],'bothOverlaps':bool(w)},'ports':[{'id':k,'baseBounds':[c-6,-6,c+6,6],'overlayBounds':[c-6+dx,-6,c+6+dx,6],'overlapWidth':w,'overlapArea':12*w,'connected':bool(w)} for k,c in zip('AB',[-35,35])],'flags':flags}
  q={'diagnostic':{'evaluated':{'request':{'caseId':case},'result':r},'sourcePanel':{'result':{'schema':'bts.06-10.offline-footprint.v1','pose':'aligned','tile':[120,50],'frame':[128,110],'bounds':[120,50],'totalMargin':[8,60],'fits':True,'deviceConnection':False}}},'metrics':{'tokenYawRad':0,'tokenBox':{'size':[.24,.013,.1],'min':[0,0,0],'max':[.24,.013,.1]},'tokenVertexBox':{'min':[0,0,0],'max':[.24,.013,.1]},'sourceBox':{'min':[0,0,0],'max':[1,1,1]},'priorBox':{'min':[0,0,0],'max':[1,1,1]},'boardBox':{'max':[-1,0,0]},'standBox':{'min':[2,0,0]},'overlapVisible':{'A':bool(w),'B':bool(w)},'overlayOffsetM':dx*.003,'reliefBox':{'size':[.3,.024,.084]},'negativeBox':{'max':[0,.875,0]},'recessFloorBox':{'max':[0,.851,0]},'overlapBox':{k:{'size':[w*.003,0,.036]} if w else None for k in 'AB'}}}
  exact_network(q,case)
  for kind in ['authoritative','wrong-area','wrong-edge','wrong-volume','wrong-geometry','actual-fluid','source-replaced']:
   y=copy.deepcopy(q);z=y['diagnostic']['evaluated']['result']
   if kind=='authoritative':z['authoritative']=True
   if kind=='wrong-area':z['ports'][0]['overlapArea']+=1
   if kind=='wrong-edge':z['graph']['edges'].append(['A','B*'])
   if kind=='wrong-volume':z['negative']['volume']+=1
   if kind=='wrong-geometry':y['metrics']['overlapVisible']['A']=not y['metrics']['overlapVisible']['A']
   if kind=='actual-fluid':z['flags']['actualFluid']=True
   if kind=='source-replaced':y['diagnostic']['sourcePanel']['result']['pose']='right'
   try:exact_network(y,case)
   except AssertionError:pass
   else:raise AssertionError('wrong geometry/claim accepted '+kind)
 m={'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':DAMAGED_UNITS}}
 damaged(raw_field(m));scalar_tree({'native':m,'events':[{'oldValue':None,'oldValueMalformedUTF16':m['rawMalformedUTF16'],'newValue':'valid'}]});demand(raw_field({'raw':'valid'})=='valid' and raw_field({'raw':None}) is None,'normal raw scalar/null unaffected')
 for v in [{'raw':None},{'raw':'�','rawMalformedUTF16':m['rawMalformedUTF16']},{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':[65,0,65533,66,65533,13,10]}},{'raw':None,'rawMalformedUTF16':{'encoding':'corrupt','units':DAMAGED_UNITS}},{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':DAMAGED_UNITS[:-1]}},{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':[65,0,55296,66,56320,13,True]}}]:
  try:damaged(raw_field(v))
  except AssertionError:pass
  else:raise AssertionError('malformed fidelity incorrectly accepted')
 for v in [{'raw':chr(0xd800)},{'events':[{'oldValue':chr(0xdc00)}]},{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':[0xd83d,0xde00]}}]:
  try:scalar_tree(v)
  except AssertionError:pass
  else:raise AssertionError('scalar/marker fidelity incorrectly accepted')
 # Actual PIL pixel recomputation uses deliberately created selftest-only PNG.
 with tempfile.TemporaryDirectory() as temp:
  td=pathlib.Path(temp);img=td/'cover.png';Image.new('RGB',(20,20),(234,223,201)).save(img)
  cover={'raw':'A','cover':{'raw':'A','background':'rgb(234, 223, 201)','coverage':1.0,'image':{'file':img.name,'sha256':SHA(img.read_bytes()),'size':[20,20]},'reads':0,'writes':0,'draws':0,'opacity':'1','visibility':'visible','center':'scene-unavailable'}}
  early_cover(td,cover)
  for k in ['wrong-pixels','wrong-reported-fraction','wrong-hash','wrong-center','wrong-opacity','wrong-raw','late-read','late-write','late-draw']:
   v=copy.deepcopy(cover);z=v['cover']
   if k=='wrong-pixels':Image.new('RGB',(20,20),(10,20,30)).save(img);z['image']['sha256']=SHA(img.read_bytes())
   elif k=='wrong-reported-fraction':z['coverage']=.95
   elif k=='wrong-hash':z['image']['sha256']='0'*64
   elif k=='wrong-center':z['center']='instrument'
   elif k=='wrong-opacity':z['opacity']='.5'
   elif k=='wrong-raw':z['raw']='B'
   else:z[k.removeprefix('late-')+'s']=1
   try:early_cover(td,v)
   except AssertionError:pass
   else:raise AssertionError('unsafe early native cover accepted '+k)
   if k=='wrong-pixels':Image.new('RGB',(20,20),(234,223,201)).save(img);cover['cover']['image']['sha256']=SHA(img.read_bytes())
 # Deliberately artificial validator receipt, not actual browser evidence.
 a='A';b='B';stage='source';key='bts.instrument.06-10.current.v1';dom={'visibility':'hidden','panelChildren':0,'networkChildren':0,'exportDisabled':True,'authority':'Storage changed during initialization; reload required','unknown':True,'body':'Unavailable','caseDisabled':True,'caseText':'Case unavailable'}
 boot={'stage':stage,'reached':True,'released':False,'returned':False,'leaseRequests':0,'events':[{'kind':'native-promise-resolved','name':stage,'at':1}]};before={'raw':a,'reads':0,'writes':0,'draws':0,'gl':False,'boot':boot,'dom':dom}
 pboot={**boot,'released':True,'returned':True,'events':boot['events']+[{'kind':'controlled-release','name':stage,'at':2},{'kind':'native-result-returned','name':stage,'at':3}]}
 q={'peer':{'distinct':True,'initial':a,'target':b,'before':before,'nativeFault':{'configured':True,'probe':{'name':'SecurityError'}},'readback':[b,a],'documentId':'old'},'rows':[{'sameTrusted':True,'sameKey':True,'event':{'key':key,'oldValue':o,'newValue':n,'isTrusted':True,'local':True,'session':False,'before':before},'after':before} for o,n in [(a,b),(b,a)]],'passive':{**before,'boot':pboot,'writes':[],'locks':{'held':[]},'accessorFaults':[{'stack':'qa fixture'}]},'audit':{'raw':a,'writes':[],'unknown':True,'writable':False,'lease':False,'metrics':None,'scene':None,'diagnostic':None,'dom':dom},'reentry':{'documentId':'new','accessorOK':True,'audit':{'raw':a,'lease':True,'writable':True,'writes':[]}}}
 early_receipt(q,stage,'roundtrip')
 for k in ['untrusted','late-read','late-draw','late-lease','late-renderer','stale-visible','not-released','same-document','wrong-event','source-accessor']:
  z=copy.deepcopy(q);p=z['passive']
  if k=='untrusted':z['rows'][0]['event']['isTrusted']=False
  if k=='late-read':p['reads']=1
  if k=='late-draw':p['draws']=1
  if k=='late-lease':p['boot']['leaseRequests']=1
  if k=='late-renderer':p['gl']=True
  if k=='stale-visible':p['dom']['visibility']='visible'
  if k=='not-released':p['boot']['returned']=False
  if k=='same-document':z['reentry']['documentId']='old'
  if k=='wrong-event':z['rows'][0]['event']['newValue']='C'
  if k=='source-accessor':p['accessorFaults'].append({'stack':'/equipment-prototypes/06-10/current/app.mjs'})
  try:early_receipt(z,stage,'roundtrip')
  except AssertionError:pass
  else:raise AssertionError('unsafe early native receipt accepted '+k)
 # Artificial staged receipt for the independent validator only. No claim
 # actual browser evidence here. Each real stage has a separate native receipt.
 stage='source';a='A';b='B';key='bts.instrument.06-10.current.v1';dom={'visibility':'hidden','panelChildren':0,'networkChildren':0,'exportDisabled':True,'authority':'Loading verified source…'}
 before={'raw':a,'reads':0,'writes':0,'draws':0,'gl':False,'boot':{'released':False,'leaseRequests':0},'dom':dom};rows=[];events=[];stages=[]
 for i,(name,k,old,new,trust,local,sess) in enumerate([('synthetic-current',key,a,b,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',key,None,b,True,False,True)]):
  e={'key':k,'oldValue':old,'newValue':new,'isTrusted':trust,'local':local,'session':sess,'before':before};row={'sameTrusted':True,'sameKey':True,'event':e,'after':before};rows.append(row);events.append(e)
  q={'name':name,'key':k,'old':old,'new':new,'distinct':True,'sameTop':True,'documentId':'pdoc','start':i,'nativeStart':i,'dispatch':None if trust else True,'oldRead':old if trust else a,'newRead':new if trust else a,'capturedAfterAction':i if trust else i+1,'nativeAfterAction':i if trust else i+1,'before':before,'afterAction':before}
  stages.append({'action':q,'observed':{'rows':list(rows),'events':list(events),'after':before}})
 x={'peer':{'initial':a,'target':b,'readback':[a,b],'documentId':'pdoc','inertStages':stages},'rows':rows};early_inert_stages(x,stage)
 for kind in ['wrong-synthetic-trust','wrong-native-area','wrong-readback','wrong-stage-order','wrong-document','early-release','early-read','early-write','wrong-event-payload','missing-observed']:
  z=copy.deepcopy(x);q=z['peer']['inertStages'];r=z['rows']
  if kind=='wrong-synthetic-trust':r[0]['event']['isTrusted']=True
  if kind=='wrong-native-area':r[2]['event']['session']=False
  if kind=='wrong-readback':q[1]['action']['newRead']='wrong'
  if kind=='wrong-stage-order':q[2]['action']['start']=1
  if kind=='wrong-document':q[1]['action']['documentId']='other'
  if kind=='early-release':q[1]['action']['afterAction']['boot']['released']=True
  if kind=='early-read':q[1]['action']['before']['reads']=1
  if kind=='early-write':q[1]['action']['before']['writes']=1
  if kind=='wrong-event-payload':r[1]['event']['newValue']='wrong'
  if kind=='missing-observed':q[1]['observed']['rows'].pop()
  try:early_inert_stages(z,stage)
  except AssertionError:pass
  else:raise AssertionError('unsafe staged early event receipt '+kind)
 # Deliberately artificial matrix/raster fixture for independent label
 # validator. Actual native browser rays and actual PNG still required.
 with tempfile.TemporaryDirectory() as temp:
  td=pathlib.Path(temp);im=Image.new('RGB',(1600,1200),(240,230,210));paint=ImageDraw.Draw(im)
  M=[.5,0,0,0, 0,1,0,0, 0,0,.5,0, 0,0,0,1];W=[1,0,0,0, 0,0,1,0, 0,1,0,0, 0,0,0,1];s={'projection':M,'worldInverse':W,'labels':[]};labels=[]
  def point(cx,x,y):
   w=[cx+x,.8766,-.062-y];nd=[w[0]*.5,w[2],w[1]*.5];pix=[(nd[0]+1)*800,(1-nd[1])*600];return {'world':w,'ndc':nd,'pixel':pix,'x':pix[0],'y':pix[1]}
  for name,cx in [('positive legend',-1.635),('negative legend',-1.145)]:
   corners=[point(cx,a,b) for a,b in [(-.17,-.02),(.17,-.02),(.17,.02),(-.17,.02)]];samples=[]
   for a in [-.12,0,.12]:
    for b in [-.015,0,.015]:
     v=point(cx,a,b);samples.append({**v,'owned':True,'hit':{'name':name,'origin':'authored-abstract-label','action':None,'source':False,'authored':False,'worldPoint':v['world']}})
   label={'name':name,'visible':True,'inkHeightCSS':14.5,'ndc':point(cx,0,0)['ndc']};s['labels'].append(label)
   xy=[v['pixel'] for v in corners];rect=[math.floor(min(v[0] for v in xy))-2,math.floor(min(v[1] for v in xy))-2,math.ceil(max(v[0] for v in xy))+2,math.ceil(max(v[1] for v in xy))+2]
   paint.rectangle([rect[0]+20,rect[1]+15,rect[2]-20,rect[1]+20],fill=(40,40,40) if name=='positive legend' else (55,35,35));labels.append({'name':name,'center':[cx,.8766,-.062],'corners':corners,'samples':samples,'label':label,'raster':{'rect':rect}})
  im.save(td/'full.png')
  for x in labels:
   rect=x['raster']['rect'];crop=im.crop(tuple(rect));f=td/('fixture-'+x['name'].replace(' ','-')+'-native-crop.png');crop.save(f);xy=[v['pixel'] for v in x['corners']];mask=Image.new('1',crop.size);ImageDraw.Draw(mask).polygon([(a[0]-rect[0],a[1]-rect[1]) for a in xy],fill=1);values=[.2126*r+.7152*g+.0722*b for (r,g,b),m in zip(crop.getdata(),mask.getdata()) if m]
   x['raster'].update(file=f.name,size=list(crop.size),sha256=SHA(f.read_bytes()),pixels=len(values),minLuma=min(values),maxLuma=max(values))
  proof={'scene':s,'rect':[0,0,1600,1200],'before':{'raw':'A','writes':0},'after':{'raw':'A','writes':0},'labels':labels};metric={'scene':s,'rect':proof['rect'],'raw':'A','view':'relief','image':{'file':'full.png'},'nativeLegendProof':proof};native_legend_proof(td,metric)
  for kind in ['occluded','wrong-origin','active-label','unowned','missing-ray','wrong-world','wrong-projection','below-threshold','raw-mutation','wrong-crop']:
   z=copy.deepcopy(metric);p=z['nativeLegendProof'];x=p['labels'][0];h=x['samples'][0]['hit']
   if kind=='occluded':h['name']='abstract rectangular raised relief'
   if kind=='wrong-origin':h['origin']='source'
   if kind=='active-label':h['action']='next'
   if kind=='unowned':x['samples'][0]['owned']=False
   if kind=='missing-ray':x['samples'].pop()
   if kind=='wrong-world':x['samples'][0]['world'][0]+=.01
   if kind=='wrong-projection':x['samples'][0]['ndc'][0]+=.01
   if kind=='below-threshold':x['label']['inkHeightCSS']=11.65
   if kind=='raw-mutation':p['after']['raw']='B'
   if kind=='wrong-crop':x['raster']['file']=p['labels'][1]['raster']['file']
   try:native_legend_proof(td,z)
   except AssertionError:pass
   else:raise AssertionError('unsafe native label proof accepted '+kind)
 print('strict missing/duplicate/order/nonmatching camera, source provenance, native authority and mathematical geometry adversarial validator selftest passed')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  result=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(result,indent=2)+'\n');print(json.dumps({k:v for k,v in result.items() if k not in ['cases','workerReceipts']},indent=2))
