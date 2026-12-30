#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,math,pathlib,statistics,sys
from PIL import Image,ImageDraw
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','knownArchive','scene','metrics','lastInput','target','hit']
EXPECTED={
 'normal':['initial-inert-graph']+['native-original-'+n for n in ['select-B','select-A','mark-A','select-carrier-B','select-carrier-A','complete-A']]+['passive-original-LCD','passive-authored-passive-legend','exclusive-comparator-and-no-mutation','native-original-mark-B','native-original-complete-B','graph-export-canonical-reload'],
 'math':[x for seed in ['initial','selectedB','pendingA','pendingB','completeA','completeB','crossAB','crossBA','twoCorrect','twoCross','cancelA','cancelB','capacityPending','capacityTerminal'] for x in ['exact-canonical-'+seed]+({'completeA':['exact-default-archive-gate'],'capacityPending':['actual-pending-recovery-reserve'],'capacityTerminal':['canonical-capacity-refusal']}.get(seed,[]))],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['captured-roundtrip','captured-clear-key-null','captured-other-area']+[f'captured-accessor-denied-{k}' for k in ['roundtrip','clear','clear-then-restore']]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':[f'valid-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['valid-native-cancel','valid-native-accept-exact','damaged-exact-utf16-forensic']+[f'damaged-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['damaged-native-cancel','damaged-native-accept-exact']+[f'{s}-{k}' for s in ['valid','damaged'] for k in ['peer-notification-cancels','peer-before-native-affirmative']],
 'lifecycle':['synthetic-pagehide-inert','genuine-pagehide-established-writer','actual-native-lock-offered-delayed','genuine-pagehide-delayed-native-offer'],
 'early':[f'early-{stage}-{kind}' for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+['early-genuine-pagehide'],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','peer-restore','read-denied-restore']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['exterior','console','tool','coupon','coupon-front']],
 'narrow':[f'{o}-charts-{t}-{w}' for o in ['initial','pendingA','completeA','crossAB','twoCorrect'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['west-bond-7700e.glb','interconnect.mjs'] for x in [f'same-length-digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='8be84223c27e9680c35cc6d89675a1ea645aebca103f794d1675fcf703b597ef'
MODULE_SHA='3d8a475da647e7100e2134f00caad086d610daaaf2a41d2234e35865d9e3f10e'
MODULE_PATH='/equipment/08-01/interconnect.mjs'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v in ['console','tool','coupon','coupon-front'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
 for x in rows:
  demand(all(x['scene'][k]==r['scene'][k] for k in FIELDS) and x['raw']==r['raw'],'not common camera/raw');demand(x['backing']==[1600,1200] and x['client']==[1600,1200] and x['dpr']==1 and x['image']['size']==[1600,1200] and all(x['hits']) and all(q==int(q) for q in x['docRect']),'actual metric screenshot geometry');demand('boxNdc' in x and 'wholeBoxClipped' in x,'explicit bounds/clip')
 return len(rows),g['pairs']
def check_coupon_projection(row,path):
 import struct
 a=row['scene'];mode=row['mode'];view=row['view'];proof=row['couponExactProjection'];demand(read(path/'metric'/f"{row['theme']}-{view}-{mode}-exact-coupon-projection.json")==proof,'retained exact actual source coupon projection')
 demand(proof['view']==view and proof['mode']==mode and proof['source']['file']=='metric/coupon-exact-built-source.glb' and proof['source']['bytes']==438204 and proof['source']['sha256']=='9eadc2131e82f1c15427dceade04026cfe8ab2e59f877eed9ce212d651aeb048','pinned exact built original coupon source')
 data=(path/proof['source']['file']).read_bytes();demand(len(data)==438204 and SHA(data)==proof['source']['sha256'],'exact retained model bytes')
 pose=[.073,.098,.1405,.072,.0895,.1362,-.0045,.0045,-.003375,.003375] if view=='coupon' else [.072,.095,.147,.072,.0895,.1362,-.006,.006,-.0045,.0045]
 demand(a['view']==view and a['mode']==mode and mode in ['source','refined'] and row['metrics']['sourceBodyVisible'] and a['zoom']==1 and all(abs(x-y)<1e-12 for x,y in zip(a['position']+a['target']+[a['left'],a['right'],a['bottom'],a['top']],pose)),'actual exact fixed source pad macro/whole coupon, no fit')
 magic,version,total,jlen,jtype=struct.unpack_from('<5I',data);demand((magic,version,total,jtype)==(0x46546c67,2,len(data),0x4e4f534a),'exact GLB header')
 j=json.loads(data[20:20+jlen]);blen,btype=struct.unpack_from('<2I',data,20+jlen);start=28+jlen;demand(btype==0x004e4942 and start+blen==len(data),'exact GLB bin');look={x['name']:x for x in j['nodes']}
 names=['D_A','D_B','C_A','C_B'] if view=='coupon' else ['Carrier_coupon','Die','D_A','D_B','C_A','C_B'];points={}
 for name in names:
  n=look[name];demand(j['nodes'].index(n) in j['scenes'][j.get('scene',0)]['nodes'] and not any(k in n for k in ['children','rotation','scale','matrix']),'exact source translation-only coupon node')
  world=[]
  for p in j['meshes'][n['mesh']]['primitives']:
   x=j['accessors'][p['attributes']['POSITION']];v=j['bufferViews'][x['bufferView']];demand(x['componentType']==5126 and x['type']=='VEC3' and v['buffer']==0 and not x.get('normalized') and not x.get('sparse'),'exact source original Float32 positions')
   for k in range(x['count']):
    off=start+v.get('byteOffset',0)+x.get('byteOffset',0)+k*v.get('byteStride',12);world.append([struct.unpack_from('<f',data,off+i*4)[0]+n['translation'][i] for i in range(3)])
  points[name]=world
 def project(p):
  v=p+[1];v=[sum(v[k]*a['worldInverse'][k*4+i] for k in range(4)) for i in range(4)];clip=[sum(v[k]*a['projection'][k*4+i] for k in range(4)) for i in range(4)];return [clip[i]/clip[3] for i in range(3)]
 rows={name:list(map(project,vs)) for name,vs in points.items()};flat=[v for vs in rows.values() for v in vs];bound={'min':[min(v[i] for v in flat) for i in range(3)],'max':[max(v[i] for v in flat) for i in range(3)]}
 demand(proof['ndc']==rows and proof['bounds']==bound and proof['count']==len(flat) and all(math.isfinite(x) and abs(x)<1 for v in flat for x in v),'independently every exact targeted original source pad/whole inert coupon vertex contained by actual native camera')
def images(obj,path,found):
 if isinstance(obj,list):
  for v in obj:images(v,path,found)
 elif isinstance(obj,dict):
  if {'file','sha256','size'}<=obj.keys():
   f=(path/obj['file']).resolve();demand(f.is_relative_to(path.resolve()) and f.is_file(),'missing/unsafe image');demand(SHA(f.read_bytes())==obj['sha256'] and list(Image.open(f).size)==obj['size'],'image bytes/geometry mismatch');found.add(str(f))
  for v in obj.values():images(v,path,found)
def read(p):return json.loads(p.read_text())
def raw(x):return json.loads(x)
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
 e=[v for v in a['storageEvents'] if v['isTrusted'] and v['key']=='bts.instrument.08-01.current.v1' and v['newValue']==target]
 demand(len(e)==1,'actual one trusted damaged-record peer transition');damaged(raw_field(e[0],'oldValue'))
def file_receipt(d,g,native):
 x=g['file'];p=(d/x['fixture']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'missing exact native fixture bytes');b=p.read_bytes()
 demand(len(b)==x['expectedBytes'] and SHA(b)==x['expectedSHA'] and raw_field(x,'beforeRaw')==raw_field(x,'afterRaw'),'expected exact chosen bytes/raw')
 fs=x['files'];demand(len(fs)>=2 and {e['type'] for e in fs}=={'input','change'} and all(e['isTrusted'] is native and e['sha256']==SHA(b) and e['bytes']==e['size']==len(b) for e in fs),'actual selected File bytes and trust')
 es=[e for e in x['events'] if e['id']=='file-session' and e['type'] in ['input','change']];demand({e['type'] for e in es}=={'input','change'} and all(e['isTrusted'] is native for e in es),'native/untrusted choice events');demand(any(e['type']=='click' and e['id'] in ['import-session','repair-session'] and e['isTrusted'] for e in x['events']),'actual trusted chooser opening')
 demand((x['mode']=='native local filesystem path chooser' and all(f['name']==p.name for f in fs)) if native else x['mode']=='explicit synthetic payload-buffer negative','wrong actual chooser mode')
 return b
def neutral(a):
 d=a['dom'];demand(a['unknown'] and not a['writable'] and not a['lease'] and a['metrics'] is None and a['scene'] is None and a['diagnostic'] is None and d['visibility']=='hidden' and d['unknown'] and d['body']=='Unavailable' and d['panelChildren']==d['networkChildren']==0 and d['exportDisabled'] and d['caseDisabled'],'unknown saved state leaked or retained authority')
def captured_accessor(d,x,kind):
 key='bts.instrument.08-01.current.v1';r=x['receipt'];a=x['actual'];rows=a['rows'];before=r['before'];seed=r['raw'];target=r['target'];expected=None if kind=='clear' else seed
 demand(r['kind']==kind and r['distinct'] and r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and before['dom']['visibility']=='visible' and before['dom']['panelChildren']>0 and before['dom']['networkChildren']>0,'actual controlled fresh accessor fault with healthy starting state')
 demand(r['afterPeer']=={'reads':before['reads'],'writes':before['writes'],'events':r['eventStart']} and r['finalRaw']==a['raw']==expected,'exact native separate peer before queued event')
 expected_events=[(key,seed,target),(key,target,seed)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,seed)] if kind=='clear-then-restore' else [])
 demand(r['readback']==([target,seed] if kind=='roundtrip' else [None,seed] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected_events and rows[0]['event']['before']['dom']['visibility']=='visible','exact trusted storage event order/readback')
 for v in rows:
  e=v['event'];b=e['before'];q=v['after'];z=q['dom'];cover=q['cover'];demand(v['sameTrusted'] and v['sameKey'] and e['isTrusted'] and e['local'] and not e['session'] and b['raw']==q['raw']==expected and b['reads']==q['reads']==before['reads'] and b['writes']==q['writes']==before['writes'] and b['draws']==q['draws'],'actual captured Storage event same dispatch, without read/write/draw')
  demand(z['visibility']=='hidden' and z['unknown'] and z['body']=='Unavailable' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and z['caseDisabled'] and 'External storage event' in z['authority'] and cover['display']!='none' and cover['visibility']=='visible' and cover['opacity']=='1' and q['centerOwner']=='scene-unavailable','actual immediate neutral DOM/canvas cover before getter')
 demand(a['reads']==before['reads'] and len(a['writes'])==before['writes']==0 and len(a['accessorFaults'])>=1 and all('/equipment-prototypes/08-01/current/app.mjs' not in z['stack'] for z in a['accessorFaults']) and not any(z['name']==key for z in a['releasedBeforeGetter']['held']),'native lease released before any own getter; no source global reacquisition')
 g=a['beforeFirstGetter'];demand(g['raw']==expected and g['reads']==before['reads'] and not g['writes'] and g['dom']['visibility']=='hidden','no intermediate own read/write before first inspection getter')
 p=a['pixelEvidence'];bg=rows[-1]['after']['cover']['background'];demand(bg.startswith('rgb(') and p['background']==list(map(int,bg[4:-1].split(', '))),'native computed opaque palette')
 imgs=x['images'];demand(len(imgs)==2 and imgs[0]['sha256']!=imgs[1]['sha256'],'actual differing viewport evidence')
 with Image.open(d/imgs[0]['file']) as im1,Image.open(d/imgs[1]['file']) as im2:
  im1=im1.convert('RGB');im2=im2.convert('RGB');demand(im1.size==im2.size,'same actual viewport size');rgb=tuple(p['background']);xy=[(int(im2.width*u/10),int(im2.height*v/10)) for u in [1,3,5,7,9] for v in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(im1.getpixel(pt)),'after':list(im2.getpixel(pt))} for pt in xy];coverage=sum(px==rgb for px in im2.getdata())/(im2.width*im2.height);demand(samples==p['samples'] and all(v['after']==p['background'] for v in samples) and any(v['before']!=v['after'] for v in samples) and coverage==p['coverage'] and coverage>=.9,'independent actual hidden opaque cover pixels')
 neutral(x['audit']);demand(x['audit']['raw']==expected and not x['audit']['writes'],'actual first inspection after passive proof')
 q=x['reentry'];z=x['restored'];demand(q['documentId']!=r['documentId'] and q['accessorOK'] and not q['faults'] and q['raw']==z['raw']==expected and z['writable'] and z['lease'] and not z['writes'] and z['dom']['visibility']=='visible','actual separate native reentry restores correct state, zero writes')
def early_inert_stages(x,stage):
 r=x['peer'];rows=x['rows'];a=r['initial'];b=r['target'];key='bts.instrument.08-01.current.v1';cases=[('synthetic-current',key,a,b,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',key,None,b,True,False,True)]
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
 r=x['peer'];rows=x['rows'];p=x['passive'];key='bts.instrument.08-01.current.v1';a=r['initial'];b=r['target'];final=None if kind=='clear' else a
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
  demand(p['raw']==final and p['reads']==p['draws']==p['boot']['leaseRequests']==0 and not p['writes'] and not p['gl'] and not any(v['name']==key for v in p['locks']['held']) and p['dom']['visibility']=='hidden' and p['dom']['panelChildren']==p['dom']['networkChildren']==0 and 'during initialization' in p['dom']['authority'] and not any('/equipment-prototypes/08-01/current/app.mjs' in v['stack'] for v in p['accessorFaults']),'actual post-release passive no late session/draw/lease/read/write and sticky hidden')
  neutral(x['audit']);q=x['reentry'];demand(x['audit']['raw']==final and not x['audit']['writes'] and q['documentId']!=r['documentId'] and q['accessorOK'] and q['audit']['raw']==final and q['audit']['lease'] and q['audit']['writable'] and not q['audit']['writes'],'actual new native document restores only current exact raw')
def early_cover(d,p):
 q=p['cover'];bg=q['background'];demand(bg.startswith('rgb(') and bg.endswith(')'),'native computed opaque cover RGB')
 rgb=tuple(map(int,bg[4:-1].split(', ')));demand(len(rgb)==3 and all(0<=v<=255 for v in rgb),'valid native RGB')
 f=(d/q['image']['file']).resolve();demand(f.is_relative_to(d.resolve()) and f.is_file() and SHA(f.read_bytes())==q['image']['sha256'],'exact retained native cover image bytes')
 with Image.open(f) as raw_image:
  im=raw_image.convert('RGB');demand(list(im.size)==q['image']['size'] and im.width>0 and im.height>0,'exact retained native cover dimensions')
  coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height)
 demand(coverage==q['coverage'] and coverage>=.9 and q['raw']==p['raw'] and q['reads']==q['writes']==q['draws']==0 and q['opacity']=='1' and q['visibility']=='visible' and q['center']=='scene-unavailable','independently rederived actual native early opaque pixel fraction and no late read/write/draw before own getter')
def independent_source_body(boot,base,released):
 r=boot['sourceBody'];x=r['response'];times=[x['fetchResolvedAt'],r['bodyCalledAt'],r['nativeResolvedAt'],r['qaDigestAt'],boot['events'][0]['at']]
 demand(r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['nativeArrayBuffer'] is True and r['bodyUsedAfter'] is True and r['originalResultHeld'] is True and r['bytes']==3836 and r['sha256']==MODULE_SHA,'native original exact ArrayBuffer identity/body proof, no clone/replay/extra digest')
 demand(x['url']==base+MODULE_PATH and x['type']=='basic' and x['status']==200 and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and x['redirected'] is False and x['contentType']=='text/javascript; charset=utf-8' and x['contentLength']=='3836' and x['contentEncoding'] is None and x['cacheControl']=='no-store' and all(math.isfinite(t) for t in times) and times==sorted(times),'exact actual original fetch Response/native body timing')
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
 required={p:[prov['routes'][p]['bytes'],prov['routes'][p]['sha256']] for p in prov['mandatory']}
 demand(required[MODULE_PATH]==[3836,MODULE_SHA],'original exact native source module pin')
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
   r=responseby[want[0]];demand([prov['routes'][path]['bytes'],prov['routes'][path]['sha256']]==pin and snapshot[want[0]]['row']==r,'exact pre-peer independently pinned response');typed_receipt(base,path,r,prov)
  if kind!='genuine-pagehide':
   rr=read(directory/f'early-{stage}-{kind}-network-peer-ready.json')
   if stage=='source':independent_source_body(rr['boot'],base,False)
   demand(rr['documentId']==docid and rr['distinct'] and rr['origin']==rr['ownOrigin']==base and rr['readback']==rr['raw']==aligned and rr['reads']==rr['draws']==rr['boot']['leaseRequests']==0 and not rr['writes'] and not rr['gl'] and not rr['boot']['released'] and not rr['boot']['returned'],'genuine distinct same-origin peer exact readback before native events')
 demand(len(seen)==13,'all 13 held-stage actual native gate receipts')
 # Each main document's actual network navigation, including the distinct sink.
 main=[e for e in events if e['event']=='request' and e['mainNavigation']]
 keys={(e['page'],e['document']) for e in main};demand(len(keys)==len(main)==len(docs)+1 and len([e for e in main if e['url']==base+'/qa-lifecycle-sink.html'])==1 and all(e['url'] in [base+'/equipment-prototypes/08-01/current/',base+'/qa-lifecycle-sink.html'] for e in main),'actual first/reload documents and one explicit navigation sink')
 demand(all((e['page'],e['document']) in keys for e in events),'no request attributed outside actual main-document lifecycle')


ROUTE_PINS={'/favicon.ico': [2630, '6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'], '/fonts/bodoni/BodoniMT-Compressed.ttf': [80580, '0f1f746f293e547f8189783c49aee22a8b839698f7493b5915cc5b432c65d843'], '/fonts/urw-base35/C059-Roman.otf': [97476, 'e00cc7b88f0cf25ae43f0e48de39d0043fe042b55719a3ac32669ab3369542ec'], '/fonts/urw-base35/URWGothic-Demi.otf': [83580, '5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae'], '/scripts/theme.js?v=3': [1801, 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9'], '/scripts/viewer-theme.js': [4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'], '/styles/viewer-theme.css': [1283, 'a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61'], '/styles/technical-publication.css': [5799, 'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79'], '/styles/theme.css': [1496, '8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'], '/vendor/three/three.module.js': [631039, 'd835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f'], '/vendor/three/three.core.js': [1408569, '283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90'], '/vendor/three/OrbitControls.js': [38797, '6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'], '/equipment/08-01/west-bond-7700e.glb': [438204, '9eadc2131e82f1c15427dceade04026cfe8ab2e59f877eed9ce212d651aeb048'], '/equipment/08-01/interconnect.mjs': [3836, '3d8a475da647e7100e2134f00caad086d610daaaf2a41d2234e35865d9e3f10e'], '/equipment/08-01/example-assembly.json': [5424, 'abc54bb5d19ee9b012be57fda2eeae0abfc01af3c54ad8b6ccb4f12a2c5a36cd'], '/equipment/08-01/vr.json': [1530, 'd21238161e8a6a2ebbf844161bd84d21a9928c50ce0489b5a9c5d53c4af0115e'], '/simulations/crystal-palace/working-models/08-01.glb.gz': [232700, '6fc1d517fda1c9aecb3dfb2b0e8d010ecfe46c37af177ee8fe759b842c746bb7'], '/equipment-prototypes/08-01/current/app.mjs?viewer-theme=1': [28441, 'a1005d6a2a220da7d7738b19fb7470aee6da50e58d7f9116df812b7f433680bf'], '/equipment-prototypes/08-01/current/rig.mjs': [12448, 'd6e73178b690fe4f2173d472de0ab4e320b18fa62e0441561b89e20ffd1baebf'], '/equipment-prototypes/08-01/current/session.mjs': [10114, '97e9b4cc654560281be6d14edf47b6b611fef47fe8c136bbd2de33e5a57a02e0'], '/equipment-prototypes/08-01/current/state.mjs': [7147, '7611f87b1687cce2e65098401dec122145f30d20dc8691dd10d582c59174d6c2'], '/equipment-prototypes/08-01/current/station.css': [6390, '50c69520754690f415f4a60400a741e1be15d1f28ac391200027af7fbaebf9a3'], '/equipment-prototypes/08-01/current/': [8626, 'f5506d7e22222089207061bd2852b3def14f189ed1d5cf52985be350bf9e1c2f']}
TAMPER_PINS={'/equipment/08-01/interconnect.mjs': 'f644a3138a1f9c88fd76d8ba1cee318318fe0007c9b6660082e1617f11811c81', '/equipment/08-01/west-bond-7700e.glb': 'df99a0fcd9ff75e7fb593b7c3d09d46422fea9c0abd8f7e877fac2e3927af0a7'}
MANDATORY=['/scripts/theme.js?v=3', '/scripts/viewer-theme.js', '/styles/viewer-theme.css', '/vendor/three/three.module.js', '/vendor/three/three.core.js', '/vendor/three/OrbitControls.js', '/equipment/08-01/west-bond-7700e.glb', '/equipment/08-01/interconnect.mjs', '/equipment/08-01/example-assembly.json', '/equipment/08-01/vr.json', '/simulations/crystal-palace/working-models/08-01.glb.gz', '/equipment-prototypes/08-01/current/app.mjs?viewer-theme=1', '/equipment-prototypes/08-01/current/rig.mjs', '/equipment-prototypes/08-01/current/session.mjs', '/equipment-prototypes/08-01/current/state.mjs', '/equipment-prototypes/08-01/current/station.css', '/equipment-prototypes/08-01/current/']
TECH_PATH="/styles/technical-publication.css"
TECH_RAW=(5799,"c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79")
TECH_PREFIX=(1234,"9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811")
TECH_SERVED=(7033,"11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb")
THEME_SHA="8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b"
PUBLISHER_SHA="98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b"
TRANSFORM={"/equipment-prototypes/08-01/current/","/vendor/three/three.module.js",TECH_PATH}
IDENTITIES=['bodyId','sourceBodyUUID','historyBodyUUID','couponUUID','headUUID','sourcePadUUIDs']
# Independent exact typed route rules, not browser MIME inference or shared implementation.
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW=(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
ORBIT_DECODED=(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')
CONDITIONAL_FIELDS={'if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range'}
def type_rule(path):
 if path in ['/equipment-prototypes/08-01/current/','/qa-lifecycle-sink.html']:return 'text/html; charset=utf-8',['document']
 if path in ['/equipment/08-01/interconnect.mjs']:return 'text/javascript; charset=utf-8',['fetch']
 if path in ['/equipment/08-01/example-assembly.json','/equipment/08-01/vr.json']:return 'application/json; charset=utf-8',['fetch']
 if path=='/equipment/08-01/west-bond-7700e.glb':return 'model/gltf-binary',['fetch']
 if path=='/simulations/crystal-palace/working-models/08-01.glb.gz':return 'application/gzip',['fetch']
 if path=='/favicon.ico':return 'image/x-icon',['other','image']
 demand(path in ROUTE_PINS,'no inferred unregistered route type')
 raw=path.split('?')[0]
 if raw.endswith('.otf'):return 'font/otf',['font']
 if raw.endswith('.ttf'):return 'font/ttf',['font']
 if raw.endswith('.css'):return 'text/css; charset=utf-8',['stylesheet']
 demand(raw.endswith(('.js','.mjs')),'unknown exact route type');return 'text/javascript; charset=utf-8',['script']
def typed_receipt(base,path,r,prov,integrity=False):
 routes=prov['routes'];demand(path in routes,'unknown actual direct path');p=routes[path];mime,types=type_rule(path)
 demand(p['contentType']==mime and p['resourceTypes']==types and (r['url'],r['status'],r['contentType'],r['contentEncoding'],r['contentLength'],r['cacheControl'])==(base+path,200,mime,None,str(p['bytes']),'no-store') and r['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and r['redirectedFrom']==r['redirectedTo']==[] and r['location'] is None and r['resourceType'] in types and 'bodyError' not in r and 'headerError' not in r,'actual typed same-origin direct HTTP native headers/status/no cache, conditional or redirects, fixed resource type')
 actual=(r['bytes'],r['sha256']);want=(p['bytes'],p['sha256'])
 if actual==want or integrity and path in TAMPER_PINS and actual==(p['bytes'],TAMPER_PINS[path]):
  demand('orbitRawCounterpart' not in r,'unexpected alternate proof on exact direct body');return
 demand(path==ORBIT and actual==ORBIT_DECODED and want==ORBIT_RAW,'only exact historical OrbitControls browser representation permitted')
 z=r.get('orbitRawCounterpart');demand(z is not None,'BOM-stripped body requires independent raw original counterpart')
 demand(z['url']==z['requestedURL']==base+ORBIT and z['status']==200 and z['contentType']==mime and z['contentEncoding'] is None and z['contentLength']==str(ORBIT_RAW[0]) and z['cacheControl']=='no-store' and z['location'] is None and z['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and (z['bytes'],z['sha256'])==ORBIT_RAW and z['leadingBytes']==[239,187,191] and z['scope']=='independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes','actual separately labeled original raw HTTP BOM counterpart with exact bytes and no redirect')

def independent_alias_prefix(theme):
 # Only the exact pinned static theme is allowed. Reconstruct its two source
 # rule bodies independently of the browser harness's PostCSS AST path.
 demand(SHA(theme)==THEME_SHA,'exact pinned source theme required')
 text=theme.decode('utf-8','strict');rules=[]
 for selector in [':root','html[data-theme="dark"]']:
  anchor=selector+' {';demand(text.count(anchor)==1,'one exact root rule')
  body=text.split(anchor,1)[1].split(chr(10)+'}',1)[0];lines=[v for v in body.splitlines() if v.startswith('  --')]
  demand(len(lines)==(24 if selector==':root' else 7) and all(v.endswith(';') and ': ' in v for v in lines),'fixed exact custom-property rows')
  vals=[v.replace('  --','  --bts-site-',1).replace('var(--','var(--bts-site-') for v in lines]
  rules.append(anchor+chr(10)+chr(10).join(vals)+chr(10)+'}')
 result=(chr(10).join(rules)+chr(10)).encode('utf-8');demand((len(result),SHA(result))==TECH_PREFIX,'exact independently reconstructed alias prefix')
 return result
def independent_technical_css(d,prov):
 p=prov['published']['technicalCSS'];root=(d/'technical-publisher-proof').resolve()
 demand(p['path']==TECH_PATH and p['postcssVersion']=='8.5.6' and p['publisherSHA']==PUBLISHER_SHA and p['scope']=='actual standard built served CSS and exact official alias prefix, not native browser request','exact publisher scope')
 demand(read(root/'receipt.json')==p,'exact retained pre-Chrome technical CSS receipt')
 names={'raw':'raw.css','theme':'theme.css','prefix':'alias-prefix.css','expected':'expected.css','served':'served.css','ledger':'technical-publication.json'};b={}
 for key,name in names.items():
  r=p[key];f=(d/r['file']).resolve();demand(f==root/name and f.is_file(),'exact retained publisher file path')
  x=f.read_bytes();demand(len(x)==r['bytes'] and SHA(x)==r['sha256'] and x.decode('utf-8','strict').encode('utf-8')==x,'strict exact retained publication byte/hash/UTF8');b[key]=x
 demand((len(b['raw']),SHA(b['raw']))==TECH_RAW and (len(b['prefix']),SHA(b['prefix']))==TECH_PREFIX and (len(b['expected']),SHA(b['expected']))==TECH_SERVED and (len(b['served']),SHA(b['served']))==TECH_SERVED,'exact one known transformed CSS identity')
 demand(b['prefix']==independent_alias_prefix(b['theme']) and b['expected']==b['prefix']+b['raw']==b['served'],'exact complete independently recomputed alias + original = actual served bytes')
 ledger=json.loads(b['ledger']);demand(ledger.get(TECH_PATH)==TECH_SERVED[1] and SHA(b['ledger'])==prov['published']['technicalPublicationSHA'],'actual full standard publisher ledger byte hash and exact CSS entry')
 q=prov['routes'][TECH_PATH];demand(q['sourceSHA']==TECH_RAW[1] and (q['bytes'],q['sha256'])==TECH_SERVED and not q['sourceEqual'],'exact typed optional transformed path, not arbitrary inequality')
def provenance(d,res,case):
 base=res['url'].split('/equipment-prototypes/')[0];prov=read(d/'provenance.json');routes=prov['routes'];rs=read(d/'responses.json');docs=read(d/'blob-provenance.json');es=read(d/'early-request-lifecycle.json');downloads=read(d/'download-receipts.json');actual=read(d/'verified-provenance.json')
 demand(prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'],'actual transformed not raw')
 for path,pin in ROUTE_PINS.items():
  v=routes[path];demand(v['sourceSHA']==pin[1] and (v['sourceEqual'] and (v['bytes'],v['sha256'])==tuple(pin) if path not in TRANSFORM else not v['sourceEqual'] and v['sha256']!=pin[1]),'exact independently pinned raw source '+path)
 demand(set(routes)==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'},'no arbitrary route allowance')
 independent_technical_css(d,prov)
 for path,v in routes.items():
  mime,types=type_rule(path);demand(v['contentType']==mime and v['resourceTypes']==types,'truthful exact typed registry')
 expected_sink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case=='early' else b'<p>Independent local QA destination</p>');demand((routes['/qa-lifecycle-sink.html']['bytes'],routes['/qa-lifecycle-sink.html']['sha256'])==(len(expected_sink),SHA(expected_sink)),'exact QA sink bytes')
 demand(prov['tamper']==TAMPER_PINS and set(prov['mandatory'])==set(MANDATORY),'exact source and mandatory route registry')
 scalar_tree(rs);scalar_tree(docs);scalar_tree(es);scalar_tree(downloads)
 by={};rr={}
 for e in es:by.setdefault(e['id'],[]).append(e)
 for r in rs:
  k=r['requestId'];demand(k not in rr,'duplicate HTTP response');rr[k]=r
 demand(set(rr)==set(by) and all(a['at']<=b['at'] for a,b in zip(es,es[1:])),'native exact request IDs/lifecycle')
 for k,seq in by.items():
  r=rr[k];f=seq[0];demand([e['event'] for e in seq]==['request','response','finished','metadata-read'] and f['method']=='GET' and all(e['url']==r['url'] and e['page']==r['page'] and e['document']==r['document'] and e['resourceType']==r['resourceType'] for e in seq) and seq[1]['status']==r['status']==200,'genuine native response, finished, body sequence')
  demand(seq[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']} and not any(x in r for x in ['bodyError','headerError','failure']),'complete exact native body metadata')
  if r['url'].startswith(base+'/'):
   typed_receipt(base,r['url'][len(base):],r,prov,case=='integrity')
  else:demand(r['url'].startswith('blob:'+base+'/'),'foreign or unregistered response')
 keys=set();objects={};used=set();matched=[];withheld=[]
 for doc in docs:
  key=(doc['page'],doc['navigation']);demand(key not in keys and doc['origin']==base,'actual distinct current document');keys.add(key)
  here=[r for r in rs if (r['page'],r['document'])==key];demand(all(sum(r['url']==base+p for r in here)==1 for p in MANDATORY),'missing exact original/shared/current source route in document');http=next(r for r in here if r['url']==base+MODULE_PATH)
  mods=[x for x in doc['objects'] if x['type']=='text/javascript']
  for o in doc['objects']:
   demand(o['url'].startswith('blob:'+base+'/') and o['origin']==base and o['url'] not in objects and o['size']==o['observedBytes'] and o['revokedAt'] is not None and o['createdAt']<=o['revokedAt'] and '/equipment-prototypes/08-01/current/app.mjs' in o['stack'],'exact same-origin creation/revocation')
   objects[o['url']]=(key,o)
   if o['type']=='text/javascript':demand(o['sha256']==MODULE_SHA and o['size']==3836,'source Blob exact known bytes')
   else:
    mime={'application/json':'.json','application/octet-stream':'.utf16le','image/png':'.png'};demand(o['type'] in mime,'legitimate export MIME only');eligible=[i for i,r in enumerate(downloads) if i not in used and (r['page'],r['navigation'],r['bytes'],r['sha256'])==(*key,o['size'],o['sha256']) and r['name'].endswith(mime[o['type']])];demand(bool(eligible),'unmatched download Blob actual file');used.add(eligible[0])
  if mods:
   demand(case!='integrity' and len(mods)==1 and (http['bytes'],http['sha256'])==(3836,MODULE_SHA),'verified source exact before Blob');o=mods[0];m=[r for r in here if r['url']==o['url']];demand(len(m)==1 and m[0]['resourceType']=='script' and (m[0]['bytes'],m[0]['sha256'])==(3836,MODULE_SHA) and rs.index(http)<rs.index(m[0]),'actual native same document source module response body');matched.append({'page':key[0],'navigation':key[1],'documentId':doc['documentId'],'source':http,'object':o,'module':m[0]})
  else:
   demand(case=='integrity' or doc['boot']['stage']=='source' and doc['boot']['reached'] and doc['boot']['leaseRequests']==0,'unexpected missing actual source module');withheld.append(list(key))
 for r in rs:
  if r['url'].startswith('blob:'):
   demand(r['url'] in objects,'unregistered Blob response');key,o=objects[r['url']];demand((r['page'],r['document'])==key and (r['bytes'],r['sha256'])==(o['size'],o['sha256']) and r['redirectedFrom']==r['redirectedTo']==[] and r['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and r['contentType']==o['type'] and r['contentEncoding'] is None and r['contentLength'] in [None,str(o['size'])] and r['location'] is None,'actual Blob response body/current doc/observed typed native headers')
  elif r['url']!=base+'/qa-lifecycle-sink.html':demand((r['page'],r['document']) in keys,'unattached native station document')
 demand(used==set(range(len(downloads))),'unmatched actual output file')
 for r in downloads:
  p=(d/r['file']).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file() and p.stat().st_size==r['bytes'] and SHA(p.read_bytes())==r['sha256'],'retained exact actual output file')
 if case=='integrity':demand(len(docs)==2 and not matched and all(sum(r['url']==base+p and r['sha256']==v for r in rs)==1 for p,v in TAMPER_PINS.items()),'exact both tamper responses')
 demand(actual['documents']==len(docs) and actual['matchedModuleBlobs']==matched and actual['withheldBeforeModule']==withheld and actual['actualNativeRequests']==len(rs),'independent exact provenance union')
 return base,prov,rs,docs
GRAPH_FLAGS={'virtualOnly': True, 'inertCoupon': True, 'abstractGraph': True, 'actualEquipmentControl': False, 'actualElectricalContinuity': False, 'actualBond': False, 'actualFabrication': False, 'actualCalibration': False, 'physicalContact': False, 'physicalMeasurement': False, 'physicalStrength': False}
GRAPH_SOURCE={'model': '9eadc2131e82f1c15427dceade04026cfe8ab2e59f877eed9ce212d651aeb048', 'solver': '3d8a475da647e7100e2134f00caad086d610daaaf2a41d2234e35865d9e3f10e', 'archive': 'abc54bb5d19ee9b012be57fda2eeae0abfc01af3c54ad8b6ccb4f12a2c5a36cd', 'interactions': 'd21238161e8a6a2ebbf844161bd84d21a9928c50ce0489b5a9c5d53c4af0115e', 'installed': '6fc1d517fda1c9aecb3dfb2b0e8d010ecfe46c37af177ee8fe759b842c746bb7', 'installedDecoded': '53f5935bcd0375f195e01e3055b94ba803167e96c543a1343056581cdcc9262b'}
PADS=['D_A','D_B','C_A','C_B']
def canonical_graph(record):
 r=raw(record);demand(list(r)==['schema','deviceId','source','flags','journal','state'] and r['schema']=='bts.08-01.inert-graph-journal.v1' and r['deviceId']=='08-01' and r['source']==GRAPH_SOURCE and r['flags']==GRAPH_FLAGS and type(r['journal']) is list and len(r['journal'])<=192 and json.dumps(r,separators=(',',':'),ensure_ascii=False)==record,'exact canonical discrete original-source raw')
 s={'bodyId':'BTS-COUPON-2NET-01','selected':'D_A','pending':None,'links':[],'phase':'idle','revision':1}
 for i,e in enumerate(r['journal'],1):
  demand(list(e)==['seq','type','payload'] and e['seq']==i,'exact one chronological graph event');p=e['payload'];t=e['type']
  if t=='select':
   demand(p in PADS and p!=s['selected'],'exact distinct source selection');s['selected']=p
  elif t=='cancel':
   demand(p is None and s['pending'] is not None,'actual pending endpoint recovery');s['pending']=None;s['phase']='idle'
  elif t=='record':
   k=s['selected'];demand(p is None and k.startswith('C_' if s['pending'] else 'D_') and not any(k in (w['start'],w['end']) for w in s['links']),'exact source ordering/one use and no real event')
   if s['pending']:
    s['links'].append({'id':'WIRE-'+str(len(s['links'])+1),'start':s['pending'],'end':k});s['pending']=None;s['phase']='idle';s['revision']+=1;s['selected']='D_B' if k[-1]=='A' else 'D_A'
   else:s['pending']=k;s['phase']='pending';s['selected']='C_'+k[-1]
  else:raise AssertionError('unrecognized physical/other action')
  demand(s['phase']=='idle' or i<192,'pending event always retains recovery reserve')
 demand(s==r['state'] and json.dumps({'schema':'bts.08-01.inert-graph-journal.v1','deviceId':'08-01','source':GRAPH_SOURCE,'flags':GRAPH_FLAGS,'journal':r['journal'],'state':s},separators=(',',':'),ensure_ascii=False)==record,'exact canonical reassembled bytes, no runtime-derived/changed authoritative journal state')
 edges=[[v['start'],v['end']] for v in s['links']];components={}
 for k in PADS:
  seen={k};todo=[k]
  while todo:
   v=todo.pop()
   for a,b in edges:
    n=b if a==v else a if b==v else None
    if n and n not in seen:seen.add(n);todo.append(n)
  components[k]=sorted(seen)
 return s,{'edges':edges,'components':components,'crossNetLinks':[v['id'] for v in s['links'] if v['start'][-1]!=v['end'][-1]]}
def check_diagnostic(d,s,g):
 demand(d['schema']=='bts.08-01.inert-link-numerical-diagnostic.v1' and d['authoritative'] is False and d['flags']==GRAPH_FLAGS and d['source']==GRAPH_SOURCE and d['bodyId']==s['bodyId'] and d['selected']==s['selected'] and d['pending']==s['pending'] and d['revision']==s['revision'] and d['graph']==g,'separate nonauthoritative mathematical diagnostic')
 q=d['originalNumerical'];demand(q['schema']=='bts.bond-assembly.v1' and q['source']=='simulated' and q['instrumentId']=='08-01' and q['sampleId']==s['bodyId'] and q['revision']==s['revision'] and q['graph']=={'edges':g['edges'],'components':g['components']} and q['shorts']==g['crossNetLinks'] and len(q['wires'])==len(s['links']),'original source discrete graph exact')
 coords={'D_A':[-.45,.805,0],'D_B':[.45,.805,0],'C_A':[-.45,.456,2.4],'C_B':[.45,.456,2.4]}
 for link,w in zip(s['links'],q['wires']):
  demand(w['id']==link['id'] and w['ball']['padId']==link['start'] and w['stitch']['padId']==link['end'] and w['ball']['xyzMm']==coords[link['start']] and w['stitch']['xyzMm']==coords[link['end']] and w['crossNet']==(link['start'][-1]!=link['end'][-1]),'original nominal fixed endpoint IDs and order')
  # Floating numerical diagnostic only: retain exact native output and do not
  # grant byte-archive authority unless entire bytes match the pinned archive.
  v=w['centerlineMm'];c=w['controlMm'];demand(len(v)==33 and len(c)==4 and v[0]==c[0]==w['ball']['xyzMm'] and v[-1]==c[-1]==w['stitch']['xyzMm'] and all(math.isfinite(x) for p in v+c for x in p) and math.isfinite(w['lengthMm']) and w['lengthMm']>0,'original current mathematical path output, not physical measurement')
  a,b=coords[link['start']],coords[link['end']];top=max(a[1],b[1])+.35;expected_controls=[a,[a[0],top,a[2]+(b[2]-a[2])*.12],[b[0],top,b[2]-(b[2]-a[2])*.24],b];demand(c==expected_controls and w['diameterMm']==.0254 and w['ball']['net']==link['start'][-1] and w['stitch']['net']==link['end'][-1],'fixed original fictional centerline inputs, no operation parameter');expect=[[(1-i/32)**3*c[0][k]+3*(1-i/32)**2*(i/32)*c[1][k]+3*(1-i/32)*(i/32)**2*c[2][k]+(i/32)**3*c[3][k] for k in range(3)] for i in range(33)]
  demand(all(abs(a-b)<1e-12 for x,y in zip(v,expect) for a,b in zip(x,y)) and abs(sum(math.dist(v[i],v[i-1]) for i in range(1,33))-w['lengthMm'])<1e-12,'non-authoritative diagnostic cubic and nominal length arithmetic only, not canonical/archived-byte tolerance')
def exact_graph(a,expected=None):
 st,g=canonical_graph(a['raw']);d=a['diagnostic'];m=a['metrics'];check_diagnostic(d,st,g)
 if expected is not None:demand(a['raw']==expected,'exact pinned portable seed raw')
 demand(m['bodyId']==st['bodyId'] and m['selected']==st['selected'] and m['pending']==st['pending'] and m['links']==st['links'],'single same inert source identity and exact current graph')
 if m['mode']=='refined':
  demand(m['sourceBodyVisible'] and not m['historyBodyVisible'] and m['refinedVisible'] and m['headLocal'][1]==m['headRest'][1] and m['dryVerticalGapM']>.0051 and all(v['visible']==(k in [x+'-'+y for x,y in g['edges']]) for k,v in m['pathVisibility'].items()) and all(v==(k==st['pending']) for k,v in m['pendingVisibility'].items()),'actual fixed rest-height geometric indication and static abstract path visibility only')
 return st,g
def same_identity(a,b):
 demand(all(a['metrics'][k]==b[k] for k in IDENTITIES) and {k:v['uuid'] for k,v in a['metrics']['pathVisibility'].items()}=={k:v['uuid'] for k,v in b['pathVisibility'].items()},'same original coupon, source head and four preallocated graph path identities')
def native_ray(x,name,action,value,source):
 q=x['ray'];a=q['actual'];r=q['beforeRaw'];seq=len(raw(r)['journal']);demand(len(q['samples'])==9 and abs(q['dx'])<=4 and abs(q['dy'])<=4 and all(z['own'] and z['hit']['action']==action and z['hit']['source'] is source and z['hit']['authored'] is not source and (z['hit']['name']==name if source else z['hit']['name'].startswith(name)) for z in q['samples']),'native nearest robust source/authored ray')
 demand(a['event']['isTrusted'] and a['event']['id']=='instrument' and a['own'] and a['hit']['source'] is source and a['hit']['authored'] is not source and (a['hit']['name']==name if source else a['hit']['name'].startswith(name)) and len([e for e in a['events'] if e['type']=='pointerup'])==1 and a['hit']['action']==action and a['input']['type']==action and a['input']['origin'].startswith('Trusted native pointer'),'actual one trusted nearest action')
 demand(raw(a['raw'])['journal'][:-1]==raw(r)['journal'] and raw(a['raw'])['journal'][-1]=={'seq':seq+1,'type':action,'payload':value} and x['audit']['raw']==a['raw'],'single canonical actual event')
def validate(root,run,revision):
 metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[];publication=None
 for case in EXPECTED:
  p=root/f'westbond-v1-{case}';demand(p.is_dir(),'missing actual case '+case);rec=read(p/'runner.json');res=read(p/'browser/case-result.json');d=p/'browser'
  demand((rec['run'],rec['attempt'],rec['sha'],rec['case'],rec['job'])==(run,'1',revision,case,'capture') and rec['runnerName'] and 'trackingID' in rec,'exact natural current-run hosted job receipt');worker_receipts.append(rec)
  demand(res['case']==case and res['revision']==revision and res['pass'] and not res['rawSourceOnly'] and not res['actualHardware'] and not res['actualProcess'] and not res['physicalQuest'],'actual standard-dist bounded case successful')
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'native actual WebGL2')
  local=read(p/'actual-http-selftest.json');rows=local['actualLoopbackHTTP'];demand(len(rows)==24 and {r['path'] for r in rows}==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'} and local['scope']=='actual local raw pinned source HTTP server test, no browser or production dist claim','actual separate raw HTTP typed server fixture')
  for r in rows:
   path=r['path'];mime,_=type_rule(path);want=ROUTE_PINS[path] if path in ROUTE_PINS else [len(b'<!doctype html><title>Local QA navigation destination</title>'),SHA(b'<!doctype html><title>Local QA navigation destination</title>')];demand((r['bytes'],r['sha256'])==tuple(want) and r['contentType']==mime and r['contentLength']==str(want[0]) and r['actualLocalHTTP'],'actual original direct local response typed exact bytes without browser')
  o=local['orbitRaw'];demand((o['bytes'],o['sha256'])==ORBIT_RAW and o['leadingBytes']==[239,187,191] and o['contentType']=='text/javascript; charset=utf-8' and o['contentLength']==str(ORBIT_RAW[0]) and o['cacheControl']=='no-store' and o['contentEncoding'] is None and o['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and o['url']==o['requestedURL'] and o['url'].endswith(ORBIT) and o['location'] is None and o['status']==200,'actual separate raw original OrbitControls counterpart verified at fixture, not new browser evidence')
  groups=read(d/'groups.json');scalar_tree(groups);g=check_groups(case,groups);demand(res['groups']==EXPECTED[case] and not read(d/'page-errors.json'),'no actual page errors/missing groups');images(groups,d,allimages)
  base,prov,responses,docs=provenance(d,res,case);demand(publication is None or publication==prov['published'],'same exact standard build publisher evidence');publication=prov['published']
  console=read(d/'console.json');demand(not [x for x in console if x['type'] in ['error','warning'] and not(case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not(case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())],'unexpected actual warning/error')
  for runtime in ['node22','node24']:
   z=read(p/f'{runtime}-seeds.json');rr=[json.loads(x) for x in z['canonical'].splitlines()];demand(z['canonicalSha256']==CANONICAL and SHA(z['canonical'].encode())==CANONICAL and len(z['canonical'].encode())==38489 and len(rr)==14 and z['records']=={r['name']:{'raw':r['raw'],'sha256':r['sha256']} for r in rr} and all(SHA(r['raw'].encode())==r['sha256'] for r in rr),'exact dual 14 portable canonical')
   log=(p/f'{runtime}-tests.log').read_text();demand('# tests 64' in log and '# pass 64' in log and '# fail 0' in log and 'actual pending boot rejects captured transition' in log and 'exact true original nearest native-shaped source controls' in log and 'actual attached renderer guard' in log and 'common whole-coupon view contains every original coupon and pad vertex' in log,'exact dual source tests')
  demand((p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes(),'dual exact full seeds')
  seeds=read(p/'node22-seeds.json')['records']
  if case=='normal':
   a=g['initial-inert-graph']['audit'];exact_graph(a,seeds['initial']['raw']);ident=a['metrics'];demand(not a['knownArchive'] and not a['writes'],'original initial inert graph')
   for name,event,value,label in [('D_B','select','D_B','select-B'),('D_A','select','D_A','select-A'),('Manipulator_ball','record',None,'mark-A'),('C_B','select','C_B','select-carrier-B'),('C_A','select','C_A','select-carrier-A'),('Manipulator_ball','record',None,'complete-A'),('Manipulator_ball','record',None,'mark-B'),('Manipulator_ball','record',None,'complete-B')]:
    z=g['native-original-'+label];native_ray(z,name,event,value,True);exact_graph(z['audit']);same_identity(z['audit'],ident)
   a=g['native-original-complete-A']['audit'];demand(a['diagnostic']['graph']=={'edges':[['D_A','C_A']],'components':{'D_A':['C_A','D_A'],'D_B':['D_B'],'C_A':['C_A','D_A'],'C_B':['C_B']},'crossNetLinks':[]},'actual A-only modeled link, independent B singleton')
   for key,name in [('original-LCD','LCD_7700E'),('authored-passive-legend','source case identification')]:
    x=g['passive-'+key];q=x['ray'];e=q['actual'];demand(q['own'] and e['own'] and e['event']['isTrusted'] and e['hit']['name']==q['hit']['name']==name and e['hit']['action'] is None and not e['hit']['source'] and not e['hit']['authored'] and q['beforeRaw']==e['raw']==x['audit']['raw'] and e['writes']==q['beforeWrites']==x['audit']['writes'],'actual passive original LCD/explicit legend nearest/no mutation')
   x=g['exclusive-comparator-and-no-mutation'];rows=x['rows'];demand([a['metrics']['mode'] for a in rows]==['source','prior','refined'] and all(a['raw']==rows[0]['raw'] for a in rows) and [(a['metrics']['sourceBodyVisible'],a['metrics']['historyBodyVisible'],a['metrics']['refinedVisible']) for a in rows]==[(True,False,False),(False,True,False),(True,False,True)],'exclusive original/historical/refined modes and raw unchanged');demand(rows[0]['metrics']['headLocal']==rows[0]['metrics']['headRest'] and rows[1]['metrics']['headLocal'] is None,'source unmodified rest; historical comparator no original active head')
   for a in rows:same_identity(a,ident)
   a=g['native-original-complete-B']['audit'];st,dg=exact_graph(a);demand(dg['edges']==[['D_A','C_A'],['D_B','C_B']] and not dg['crossNetLinks'],'actual ordered two independent graph links')
   x=g['graph-export-canonical-reload'];a=x['audit'];b=(d/'downloads/canonical.json').read_bytes();q=(d/'downloads/inert-graph.json').read_bytes();z=json.loads(q);exact_graph(a);demand(b.decode()==a['raw'] and SHA(b)==x['rawSHA'] and SHA(q)==x['reportSHA'] and not a['writes'] and z==a['diagnostic'] and z['authoritative'] is False and x['documentChanged'],'actual exact raw reload and separate nonauthoritative report')
  if case=='math':
   for seed in seeds:
    a=g['exact-canonical-'+seed]['audit'];exact_graph(a,seeds[seed]['raw']);demand(not a['writes'],'exact imported fixture without mutation')
   x=g['exact-default-archive-gate'];a=x['audit'];exact_graph(a,seeds['completeA']['raw']);b=(d/'downloads/runtime-original-numerical.json').read_bytes();rep=(d/'downloads/default-current-diagnostic.json').read_bytes()
   demand(len(b)==x['currentNumericalBytes'] and SHA(b)==x['currentNumericalSHA'] and json.loads(b)==a['diagnostic']['originalNumerical'] and SHA(rep)==x['reportSHA'] and json.loads(rep)==a['diagnostic'],'exact native JS diagnostic serialization separate from actual exported report')
   available=len(b)==5424 and SHA(b)==ROUTE_PINS['/equipment/08-01/example-assembly.json'][1];arc=d/'downloads/exact-original-fixture.json';demand(x['archiveAvailable'] is available and a['knownArchive'] is available and x['archiveDisabled'] is (not available),'exact archive available or fail closed, not tolerance')
   if available:demand(arc.is_file() and arc.read_bytes()==b and x['archiveSHA']==SHA(b),'actual exact original archived bytes')
   else:demand(not arc.exists() and x['archiveSHA'] is None,'original archive mismatch never masquerades as valid download')
   x=g['actual-pending-recovery-reserve'];a=x['audit'];exact_graph(a,seeds['capacityTerminal']['raw']);demand(x['before']==seeds['capacityPending']['raw'] and len(a['writes'])==1 and len(raw(a['raw'])['journal'])==192 and raw(a['raw'])['journal'][-1]=={'seq':192,'type':'cancel','payload':None},'actual terminal reserve recovered one exact event; no contact')
   a=g['canonical-capacity-refusal']['audit'];exact_graph(a,seeds['capacityTerminal']['raw']);demand(len(raw(a['raw'])['journal'])==192 and not a['writes'],'capacity refuses ordinary mutation')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'exact actual publisher callback')
   demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['after']['raw']==h['before']['raw'] and h['after']['writes']==h['before']['writes'],'healthy native draw')
   demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual controlled stale shared callback no draw/read/write race')
   z=s['after']['dom'];demand(z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual hidden before own getter');neutral(g[EXPECTED[case][1]]['audit']);demand(not any(x['name']=='bts.instrument.08-01.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'actual released writer')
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
   x=g['actual-native-growing-quota'];demand(x['quota']['observedNativeQuota'] and not x['audit']['writable'] and len(x['audit']['writes'])==1 and x['audit']['writes'][-1]['fault'] is False and x['audit']['raw']==seeds['initial']['raw'],'actual native quota, not injected fault')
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
   stage=g['actual-native-lock-offered-delayed']['stage'];demand(stage['events'][0]['kind']=='native-offer-before-app' and stage['events'][0]['mode']=='exclusive' and not stage['writer'] and not stage['lease'] and any(x['name']=='bts.instrument.08-01.current.v1' for x in stage['locks']['held']),'actual issued native pending exclusive offer')
   for name in ['genuine-pagehide-established-writer','genuine-pagehide-delayed-native-offer']:
    x=g[name];r=x['receipt'];q=x['successor'];demand(r['trusted'] and r['current'] and r['target'] in ['window','document'] and r['unknown'] and not r['lease'] and not r['writable'] and not r['writes'] and r['dom']['visibility']=='hidden' and r['dom']['panelChildren']==r['dom']['networkChildren']==0,'genuine native page departure')
    demand(q['raw']==r['raw'] and q['offer']=={'name':'bts.instrument.08-01.current.v1','mode':'exclusive'} and not any(x['name']=='bts.instrument.08-01.current.v1' for x in q['after']['held']),'actual successor released lock and raw exact')
    late=q['lateAppEvents'];c=x['classification']
    if name.endswith('delayed-native-offer'):
     demand(late and late[0]==r['lockEvents'][0]==stage['events'][0] and all(v['raw']==r['raw'] and v['writes']==0 and v['name']=='bts.instrument.08-01.current.v1' and v['mode']=='exclusive' for v in late),'actual native offer receipt exact raw')
     if len(late)==1:demand(c=='native offer observed; old app callback delivery not observed; no cancellation claim','absent actual old callback observation must not be called canceled')
     else:demand([v['kind'] for v in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[-1]['writable'] and not late[-1]['lease'] and late[-1]['unknown'] and c=='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released','actual late delivery and return after pagehide plus successor release')
    else:demand(late is None and c=='not applicable; established writer','established writer not delayed native case')
  if case=='early':
   early_network_gate(d,base,responses,docs,g,prov,read(p/'node22-seeds.json')['records']['completeA']['raw'])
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
   x=g['early-genuine-pagehide'];r=x['receipt'];q=x['successor'];key='bts.instrument.08-01.current.v1';independent_source_body(r['boot'],base,False);own=next(z for z in docs if z['documentId']==r['documentId']);independent_source_body(own['boot'],base,False);demand(r['trusted'] and r['synthetic'] and r['target'] in ['window','document'] and r['current'] and r['raw']==q['raw'] and r['reads']==r['draws']==r['boot']['leaseRequests']==0 and not r['writes'] and not r['gl'] and r['dom']['visibility']=='hidden' and 'Page departed' in r['dom']['authority'] and q['offer']=={'name':key,'mode':'exclusive'} and not any(v['name']==key for v in q['after']['held']) and 'not observed' in x['classification'],'actual native early departure and successor, no inferred cancellation')
  if case=='gl':
   z=g['synthetic-gl-refused'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and not z['audit']['writes'],'synthetic GL healthy unchanged inert scene')
   for name in EXPECTED[case][1:]:
    x=g[name];l=x['lost'];e=x['end'];demand(any(z['type']=='webglcontextlost' and z['isTrusted'] and z['nativeLost'] for z in l['events']) and any(z['type']=='webglcontextrestored' and z['isTrusted'] and z['nativeLost'] is False for z in e['events']),'actual genuine GL loss/restore');demand(not l['writable'] and l['scene'] is None and l['metrics'] is None and l['dom']['visibility']=='hidden' and l['dom']['panelChildren']==l['dom']['networkChildren']==0 and l['raw']==x['receipt']['raw']==x['initial'] and not l['writes'] and not e['writes'] and l['checkpoint']=={'phase':'idle','pending':None},'actual rendering withdrawal without fake hold/saved process')
    if name=='native-gl-healthy':
     demand(e['raw']==x['initial'] and e['lease'] and e['writable'] and x['reentry'] is None,'same original inert source after actual restore');exact_graph(e,seeds['completeA']['raw']);same_identity(e,x['identity'])
     z=x['afterRestore'];pending=z['pending'];rec=z['recovered'];native_ray({'ray':z['ray'],'audit':pending},'Manipulator_ball','record',None,True);exact_graph(pending);exact_graph(rec);same_identity(pending,x['identity']);same_identity(rec,x['identity']);demand(pending['checkpoint']=={'phase':'pending','pending':'D_B'} and rec['checkpoint']=={'phase':'idle','pending':None} and len(pending['writes'])==1 and len(rec['writes'])==2 and z['cancelBefore']==pending['raw'] and raw(rec['raw'])['journal'][:-1]==raw(pending['raw'])['journal'] and raw(rec['raw'])['journal'][-1]['type']=='cancel','native post-restore same original source and explicit abstract pending recovery without physical motion')
    else:
     demand(x['afterRestore'] is None,'denied or peer restore cannot perform graph action');target=x['initial'] if name=='native-gl-read-denied-restore' else x['peer']['after'];demand(e['raw']==target and (name!='native-gl-peer-restore' or x['peer']['distinct']),'exact raw after denied/peer restore');neutral(e);q=x['reentry'];a=q['audit'];demand(q['oldDocument']!=q['newDocument'] and a['raw']==target and a['lease'] and a['writable'] and not a['writes'] and a['dom']['visibility']=='visible','new native document recovers exact current raw')
  if case in ['broad','macros']:
   for group in groups:
    n,q=match(group);metrics+=n;pairs+=q
    for row in group['rows']:
     l,t,r,b=row['rect'];ol,ot,orr,ob=row['operator'];demand(0<=l<r<=row['viewport'][0] and 0<=t<b<=row['viewport'][1] and (r<=ol or orr<=l or b<=ot or ob<=t) and r-l==1600 and b-t==1200 and len(row['hits'])==9,'actual metric native viewport/no overlay')
     s=row['scene'];m=row['metrics'];demand(s['zoom']==1 and abs((s['right']-s['left'])/(s['top']-s['bottom'])-4/3)<1e-12,'common orthographic projection')
     want={'source':(True,False,False),'prior':(False,True,False),'refined':(True,False,True)}[row['mode']];demand(tuple(m[k] for k in ['sourceBodyVisible','historyBodyVisible','refinedVisible'])==want,'exclusive actual original/historical/refined body')
     demand(all(abs(a-b)<1e-7 for a,b in zip(m['sourceBox']['size'],[.465000009,.358500004,.453999996])) and all(abs(a-b)<1e-7 for a,b in zip(m['historyBox']['min']+m['historyBox']['max'],[-.304300003,0,-.246160007,.305400014,.381002136,.293800010])),'distinct exact original and rigid translated historical authored model envelopes, no scale/fit or equivalence')
     sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'] and sh['after']['flatDraws']==sh['before']['flatDraws'] and not sh['after']['flatShaders'],'actual original supplied-normal draw, no fabricated flat shader')
     if row['view'] in ['whole','front','rear','side','top']:demand(not row['wholeBoxClipped'],'whole conservative bounds clip')
     if row['view'] in ['coupon','coupon-front']:check_coupon_projection(row,d)
     if row['mode']=='refined' and row['view'] in ['console','coupon']:
      p=row['nativeLegendProof'];demand(read(d/'metric'/f"{row['theme']}-{row['view']}-{row['mode']}-native-label-rays.json")==p and p['scene']==s and p['before']==p['after'] and p['before']['raw']==row['raw'],'actual matched native label evidence')
      want={'console':['source case identification','passive facade legend'],'coupon':['pad legend D_A','pad legend D_B','pad legend C_A','pad legend C_B']}[row['view']];demand([x['name'] for x in p['labels']]==want,'all required actual labels')
      im=Image.open(d/row['image']['file']).convert('RGB')
      for x in p['labels']:
       lab=x['label'];demand(lab['visible'] and lab['inkHeightCSS']>=12 and all(abs(v)<1 for v in lab['ndc']) and len(x['samples'])==9 and all(v['owned'] and v['hit']['name']==x['name'] and v['hit']['origin']=='authored-passive-label' and not v['hit']['source'] and not v['hit']['authored'] and v['hit']['action'] is None for v in x['samples']),'actual full visible native label/ray')
       r=x['raster'];cr=r['rect'];demand(len(x['corners'])==4 and all(abs(v)<1 for c in x['corners'] for v in c['ndc']) and 0<=cr[0]<cr[2]<=1600 and 0<=cr[1]<cr[3]<=1200,'all native label corners and exact crop contained');crop=im.crop(tuple(cr));native=Image.open(d/r['file']).convert('RGB');demand(crop.size==native.size and crop.tobytes()==native.tobytes(),'unscaled actual PNG crop exact')
       mask=Image.new('1',crop.size);ImageDraw.Draw(mask).polygon([(v['pixel'][0]-cr[0],v['pixel'][1]-cr[1]) for v in x['corners']],fill=1);luma=[.2126*a+.7152*b+.0722*c for (a,b,c),v in zip(crop.getdata(),mask.getdata()) if v];demand(len(luma)==r['pixels'] and min(luma)==r['minLuma']<r['maxLuma']==max(luma),'actual native screenshot polygon luminance not glyph measurement')
   if case=='broad':demand(all(a['raw']==b['raw'] and a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] for a,b in zip(g['matched-light-whole']['rows'],g['matched-dark-whole']['rows'])),'actual same raw light/dark pixels')
  if case=='narrow':
   same={}
   for group in groups:
    q=group['metric'];seed,_,theme,w=group['group'].split('-');w=int(w)
    demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['scrollX']==0 and q['writes']==0 and q['viewportImage']['size']==q['viewport'] and q['viewport'][0]==w and q['theme']==theme and same.setdefault(seed,q['raw'])==q['raw']==seeds[seed]['raw'],'actual responsive no overflow and exact canonical raw')
    st,dg=canonical_graph(q['raw']);check_diagnostic(q['state'],st,dg);demand(len(q['charts'])==2,'both actual native charts');charts+=2
    demand(q['table']==[[k,k[-1],', '.join(dg['components'][k]),'Pending' if st['pending']==k else 'Linked' if any(k in v for v in dg['edges']) else 'Unlinked'] for k in PADS],'actual source graph table every exact component')
    for id,c in q['charts'].items():
     text=c['texts'];l,t,r,b=c['rect'];demand(text and all('BTS Gothic' in x['family'] and x['height']>=9 and x['rect'][0]>=l-.01 and x['rect'][2]<=r+.01 and x['rect'][1]>=t-.01 and x['rect'][3]<=b+.01 for x in text),'actual native visible chart glyph geometry')
     for i,x in enumerate(text):
      for y in text[i+1:]:
       a,b=x['rect'],y['rect'];demand(min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,'actual native text overlap')
     W=int(c['viewBox'].split()[2]);positions={'D_A':[75,91],'D_B':[75,160],'C_A':[W-75,91],'C_B':[W-75,160]}
     if id=='panel-plot':
      demand([x['text'] for x in text]==['Inert two-net graph*','Die','Carrier','D_A','D_B','C_A','C_B',('Pending abstract endpoint*' if st['pending'] else 'Cross-net graph · not measured' if dg['crossNetLinks'] else 'Connectivity graph · not measured')],'actual source graph chart complete named identities and status')
      demand([x['id'] for x in c['links']]==[v['id'] for v in st['links']] and [(x['start'],x['end']) for x in c['links']]==[tuple(v) for v in dg['edges']] and json.loads(c['data']['edges'])==dg['edges'] and json.loads(c['data']['components'])==dg['components'] and json.loads(c['data']['crossNet'])==dg['crossNetLinks'],'actual exact graph links, components and cross-net warning')
      for x in c['links']:demand([int(x['x1']),int(x['y1'])]==positions[x['start']] and [int(x['x2']),int(x['y2'])]==positions[x['end']],'native exact graph link endpoint geometry')
      demand([(x['pad'],x['selected'],x['pending'],[int(x['cx']),int(x['cy'])]) for x in c['nodes']]==[(k,str(k==st['selected']).lower(),str(k==st['pending']).lower(),positions[k]) for k in PADS],'actual four native source pad nodes/selected/pending')
     else:
      wires=q['state']['originalNumerical']['wires'];demand([x['text'] for x in text]==['Original idealized link paths*','Same net','Cross net','0.00','0.35','0.70','1.05','1.40','0.0','0.6','1.2','1.8','2.4','Z / Y nominal geometry (mm)*'],'actual nominal-only full source path chart labels')
      demand([x['id'] for x in c['paths']]==[v['id'] for v in wires] and [(x['kind'],x['pad']) for x in c['endpoints']]==[(k,v[q]['padId']) for v in wires for k,q in [('start','ball'),('end','stitch')]],'actual original numerical path/abstract endpoints')
      px=lambda z:50+(W-20-50)*(z+.15)/2.70;py=lambda y:242-(242-63)*y/1.4
      for x,v in zip(c['paths'],wires):
       pts=[[float(k) for k in p.split(',')] for p in x['points'].split()];demand(len(pts)==33 and all(abs(a-b)<1e-7 for xy,p in zip(pts,v['centerlineMm']) for a,b in zip(xy,[px(p[2]),py(p[1])])),'actual chart geometry is current native nominal source diagnostic, not measured')
  if case=='integrity':
   for n in ['west-bond-7700e.glb','interconnect.mjs']:
    x=g['same-length-digest-refusal-'+n]['audit'];neutral(x);r=g['independent-icon-'+n]['receipt'];demand(not x['writes'] and r['status']==200 and r['cacheControl']=='no-store' and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','actual separate tamper refusal and icon probe')
  demand({str(x.resolve()) for x in d.rglob('*.png')}<={str(x) for x in allimages},'unreferenced actual PNG evidence');summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('westbond-v1-*'))=={'westbond-v1-'+x for x in EXPECTED},'current-run-only exact case union')
 demand((metrics,pairs,charts)==(29,18,80),'all required common metrics and comparisons and both native charts')
 return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Worker UUID independently corroborated via job logs, no guest-hostname inference','metrics':metrics,'pairs':pairs,'charts':charts,'groups':sum(map(len,EXPECTED.values())),'uniquePngs':len(allimages),'scope':'actual standard built standalone documentary original and separate historical body, inert abstract graph only; no real operation, bonding, contact, fabrication, continuity measurement, calibration, native Palace, physical Quest or hardware'}
def provenance_selftest():
 # Synthetic validator fixture, not actual browser evidence. It exercises
 # exact current-document/lifecycle/source/Blob/transport denial conditions.
 import tempfile,copy
 base='http://127.0.0.1:12345';routes={k:{'sourceSHA':v[1],'sourceEqual':k not in TRANSFORM,'bytes':v[0],'sha256':v[1] if k not in TRANSFORM else SHA(k.encode())} for k,v in ROUTE_PINS.items()}
 routes[TECH_PATH]['bytes'],routes[TECH_PATH]['sha256']=TECH_SERVED
 sink=b'<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>';routes['/qa-lifecycle-sink.html']={'bytes':len(sink),'sha256':SHA(sink),'sourceEqual':False}
 for path,v in routes.items():v['contentType'],v['resourceTypes']=type_rule(path)
 prov={'routes':routes,'tamper':TAMPER_PINS,'mandatory':MANDATORY,'published':{'htmlSHA':routes['/equipment-prototypes/08-01/current/']['sha256'],'htmlSourceSHA':ROUTE_PINS['/equipment-prototypes/08-01/current/'][1],'vendorSHA':routes['/vendor/three/three.module.js']['sha256'],'vendorSourceSHA':ROUTE_PINS['/vendor/three/three.module.js'][1]}}
 docs=[{'page':'page-1','navigation':1,'origin':base,'documentId':'synthetic-fixture','boot':{'stage':None},'objects':[{'url':'blob:'+base+'/module','origin':base,'size':3836,'observedBytes':3836,'sha256':MODULE_SHA,'type':'text/javascript','revokedAt':2,'createdAt':1,'stack':'/equipment-prototypes/08-01/current/app.mjs'}]}]
 events=[];rs=[]
 for i,path in enumerate(MANDATORY+['blob:'+base+'/module']):
  k='r'+str(i);url=path if path.startswith('blob:') else base+path;p={'bytes':3836,'sha256':MODULE_SHA} if path.startswith('blob:') else routes[path]
  mime,types=('text/javascript',['script']) if path.startswith('blob:') else type_rule(path);r={'requestId':k,'page':'page-1','document':1,'url':url,'resourceType':types[0],'status':200,'cacheControl':'no-store','conditional':dict.fromkeys(CONDITIONAL_FIELDS),'contentType':mime,'contentEncoding':None,'contentLength':str(p['bytes']),'location':None,'redirectedFrom':[],'redirectedTo':[],'bytes':p['bytes'],'sha256':p['sha256']};rs.append(r)
  ident={'id':k,'page':'page-1','document':1,'url':url,'resourceType':r['resourceType'],'method':'GET','mainNavigation':False}
  for j,event in enumerate(['request','response','finished','metadata-read']):
   row={**ident,'event':event,'at':i*4+j}
   if event=='response':row['status']=200
   if event=='metadata-read':row['receipt']={k:v for k,v in r.items() if k not in ['page','url','resourceType','requestId','document']}
   events.append(row)
 match={'page':'page-1','navigation':1,'documentId':'synthetic-fixture','source':next(r for r in rs if r['url']==base+MODULE_PATH),'object':docs[0]['objects'][0],'module':rs[-1]}
 files={'provenance.json':prov,'responses.json':rs,'blob-provenance.json':docs,'early-request-lifecycle.json':events,'download-receipts.json':[],'verified-provenance.json':{'documents':1,'matchedModuleBlobs':[match],'withheldBeforeModule':[],'actualNativeRequests':len(rs)}}
 with tempfile.TemporaryDirectory() as root:
  d=pathlib.Path(root)
  proof=d/'technical-publisher-proof';proof.mkdir()
  raw=pathlib.Path('public/styles/technical-publication.css').read_bytes();theme=pathlib.Path('public/styles/theme.css').read_bytes();prefix=independent_alias_prefix(theme);served=prefix+raw;ledger=json.dumps({TECH_PATH:TECH_SERVED[1]}).encode()
  receipt={}
  for key,name,b in [('raw','raw.css',raw),('theme','theme.css',theme),('prefix','alias-prefix.css',prefix),('expected','expected.css',served),('served','served.css',served),('ledger','technical-publication.json',ledger)]:
   (proof/name).write_bytes(b);receipt[key]={'file':'technical-publisher-proof/'+name,'bytes':len(b),'sha256':SHA(b)}
  receipt.update(path=TECH_PATH,postcssVersion='8.5.6',publisherSHA=PUBLISHER_SHA,scope='actual standard built served CSS and exact official alias prefix, not native browser request');(proof/'receipt.json').write_text(json.dumps(receipt))
  prov['published']['technicalCSS']=receipt;prov['published']['technicalPublicationSHA']=SHA(ledger)
  def w(q):
   for k,v in q.items():(d/k).write_text(json.dumps(v))
  w(files);provenance(d,{'url':base+'/equipment-prototypes/08-01/current/'},'normal')
  for kind in ['wrong-status','missing-finish','duplicate-response','wrong-body','wrong-document','conditional','foreign-blob','no-revoke','unexpected-route','wrong-module-hash','missing-required','unexpected-download','duplicate-doc']:
   q=copy.deepcopy(files);r=q['responses.json'];e=q['early-request-lifecycle.json'];b=q['blob-provenance.json']
   if kind=='wrong-status':r[0]['status']=304
   if kind=='missing-finish':e.pop(2)
   if kind=='duplicate-response':r.append(r[0])
   if kind=='wrong-body':r[0]['sha256']='a'*64
   if kind=='wrong-document':r[-1]['document']=2
   if kind=='conditional':r[0]['conditional']['if-none-match']='some-tag'
   if kind=='foreign-blob':b[0]['objects'][0]['url']='blob:https://foreign.example/module'
   if kind=='no-revoke':b[0]['objects'][0]['revokedAt']=None
   if kind=='unexpected-route':q['provenance.json']['routes']['/surprise']={'bytes':0,'sha256':SHA(b'')}
   if kind=='wrong-module-hash':b[0]['objects'][0]['sha256']='f'*64
   if kind=='missing-required':q['provenance.json']['mandatory'].pop()
   if kind=='unexpected-download':q['download-receipts.json'].append({'file':'ghost','bytes':0,'sha256':SHA(b'')})
   if kind=='duplicate-doc':b.append(b[0])
   w(q)
   try:provenance(d,{'url':base+'/equipment-prototypes/08-01/current/'},'normal')
   except AssertionError:pass
   else:raise AssertionError('unsafe validator provenance fixture accepted: '+kind)
  w(files);independent_technical_css(d,prov)
  for name in ['raw.css','theme.css','alias-prefix.css','expected.css','served.css','technical-publication.json']:
   f=proof/name;before=f.read_bytes();f.write_bytes(before+b'x')
   try:independent_technical_css(d,prov)
   except (AssertionError,UnicodeDecodeError,ValueError):pass
   else:raise AssertionError('changed technical byte proof accepted '+name)
   f.write_bytes(before)
  for field,value in [('bytes',5799),('sha256',TECH_RAW[1]),('sourceEqual',True)]:
   bad=copy.deepcopy(prov);bad['routes'][TECH_PATH][field]=value
   try:independent_technical_css(d,bad)
   except AssertionError:pass
   else:raise AssertionError('raw or wrong served stylesheet accepted')
  # Even self-consistent altered ledger bytes/hash/receipt must be rejected
  # if the exact one technical CSS entry is different.
  f=proof/'technical-publication.json';original=f.read_bytes();bad=copy.deepcopy(prov);altered=json.dumps({TECH_PATH:TECH_RAW[1]}).encode();f.write_bytes(altered);r=bad['published']['technicalCSS'];r['ledger'].update(bytes=len(altered),sha256=SHA(altered));bad['published']['technicalPublicationSHA']=SHA(altered);(proof/'receipt.json').write_text(json.dumps(r))
  try:independent_technical_css(d,bad)
  except AssertionError:pass
  else:raise AssertionError('self-consistent wrong technical ledger accepted')
  f.write_bytes(original);(proof/'receipt.json').write_text(json.dumps(receipt))
 print('10 exact technical CSS byte/route/ledger negative variants refused (synthetic validator fixtures only).')
 print('13 negative exact current native provenance fixture variants refused (synthetic validator selftest only).')
def typed_receipt_selftest():
 import copy
 base='http://127.0.0.1:12345';paths=[ORBIT,MODULE_PATH,'/equipment/08-01/west-bond-7700e.glb','/equipment-prototypes/08-01/current/',TECH_PATH];prov={'routes':{},'tamper':TAMPER_PINS}
 for path in paths:
  n,h=TECH_SERVED if path==TECH_PATH else ROUTE_PINS[path];mime,types=type_rule(path);prov['routes'][path]={'bytes':n,'sha256':h,'contentType':mime,'resourceTypes':types}
 def make(path):
  p=prov['routes'][path];return {'url':base+path,'status':200,'cacheControl':'no-store','contentType':p['contentType'],'contentEncoding':None,'contentLength':str(p['bytes']),'conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'location':None,'resourceType':p['resourceTypes'][0],'bytes':p['bytes'],'sha256':p['sha256']}
 for path in paths:typed_receipt(base,path,make(path),prov)
 x=make(ORBIT);x.update(bytes=ORBIT_DECODED[0],sha256=ORBIT_DECODED[1]);z={'url':base+ORBIT,'requestedURL':base+ORBIT,'status':200,'contentType':'text/javascript; charset=utf-8','contentLength':str(ORBIT_RAW[0]),'contentEncoding':None,'cacheControl':'no-store','location':None,'conditional':dict.fromkeys(CONDITIONAL_FIELDS),'bytes':ORBIT_RAW[0],'sha256':ORBIT_RAW[1],'leadingBytes':[239,187,191],'scope':'independent direct same-loopback server HTTP raw byte request; not product fetch, browser auto request or substituted module bytes'};x['orbitRawCounterpart']=z;typed_receipt(base,ORBIT,x,prov)
 negatives=[]
 r=make(TECH_PATH);r.update(bytes=TECH_RAW[0],sha256=TECH_RAW[1],contentLength=str(TECH_RAW[0]));negatives.append((TECH_PATH,r))
 for k,v in [('status',304),('contentType','text/javascript'),('contentType','text/javascript; charset=latin-1'),('contentEncoding','gzip'),('contentLength','2490'),('resourceType','script'),('redirectedFrom',[base+'/old']),('redirectedTo',[base+'/other']),('location',base+'/other'),('cacheControl','max-age=1')]:
  r=make(MODULE_PATH);r[k]=v;negatives.append((MODULE_PATH,r))
 for k in CONDITIONAL_FIELDS:
  r=make(MODULE_PATH);r['conditional'][k]='adversarial';negatives.append((MODULE_PATH,r))
 r=copy.deepcopy(x);r.pop('orbitRawCounterpart');negatives.append((ORBIT,r))
 for k,v in [('leadingBytes',[0,0,0]),('url',base+'/arbitrary'),('contentLength','38794'),('sha256','0'*64),('status',302),('contentEncoding','gzip'),('location',base+'/other')]:
  r=copy.deepcopy(x);r['orbitRawCounterpart'][k]=v;negatives.append((ORBIT,r))
 r=make(MODULE_PATH);r.update(bytes=ORBIT_DECODED[0],sha256=ORBIT_DECODED[1],orbitRawCounterpart=z);negatives.append((MODULE_PATH,r))
 for path,r in negatives:
  for prepeer in [True,False]:
   try:typed_receipt(base,path,r,prov,False)
   except AssertionError:pass
   else:raise AssertionError('unsafe typed/conditional/redirect/BOM variant accepted')
 print(str(len(negatives))+' focused typed native prepeer/final negative fixtures refused; exact direct and exact paired Orbit BOM fixture accepted (synthetic only).')
def selftest():
 import copy
 for case,groups in EXPECTED.items():
  valid=[{'group':n} for n in groups];check_groups(case,valid)
  for bad in [valid[:-1],valid+[valid[0]],list(reversed(valid))]:
   if bad==valid:continue
   try:check_groups(case,bad)
   except AssertionError:pass
   else:raise AssertionError('incomplete/duplicate/out of order group accepted')
 for bad in [{'raw':None,'rawMalformedUTF16':{'encoding':'malformed UTF-16 code units','units':[65]}},{'raw':'\ud800'}]:
  try:scalar_tree(bad)
  except AssertionError:pass
  else:raise AssertionError('malformed transport adversary accepted')
 provenance_selftest();typed_receipt_selftest();print('Exact case order, missing/duplicate case groups and malformed-only UTF16 negative checks passed.')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  r=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ['cases','workerReceipts']},indent=2))
