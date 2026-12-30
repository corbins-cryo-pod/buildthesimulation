#!/usr/bin/env python3
"""Independent current-run union checks; no acceptance for missing or partial cases."""
import argparse,hashlib,json,math,pathlib,statistics,sys
from PIL import Image,ImageDraw
SHA=lambda b:hashlib.sha256(b).hexdigest()
GETTERS=['writable','leaseHeld','unknownSaved','corrupt','canRepair','busy','snapshot','checkpoint','diagnostic','sourceArchiveVerified','scene','metrics','lastInput','target','hit']
EXPECTED={
 'normal':['initial-documentary-and-abstract']+['passive-original-'+n for n in ['Bench_base','Vessel_seat','Glass_vessel_shell','Glass_lip_1','Handle_lift','Socket_WE','Socket_RE','Socket_CE']]+['exclusive-documentary-comparison']+[f'abstract-{x}-{p}-{i}' for i,(x,p) in enumerate([('length','4'),('area','2'),('factor','4'),('toggle-symbol','B'),('toggle-symbol','B')],1)]+['abstract-export-canonical-reload'],
 'math':[x for seed in ['initial','doubleLength','halfFactor','quarterArea','zeroDenominator','zeroNumerator','missingA','missingB','missingC','twoAbsent','mixedRatio','restoreSymbol','allAbsent','capacity'] for x in ['exact-canonical-'+seed]+(['exact-abstract-report-'+seed] if seed in ['mixedRatio','zeroDenominator','zeroNumerator'] else ['canonical-capacity-refusal'] if seed=='capacity' else [])],
 'pointer':['genuine-primary-'+k for k in ['mouse','touch','pen']]+['negative-pointer-'+k for k in ['right-button','mixed-buttons','drag-out-back','covered-target','synthetic-pair','lost-capture']],
 'shared':['published-healthy-native-shared-callback','published-stale-native-shared-callback'],
 'authority':[f'first-getter-{d}-{k}' for d in ['change','clear','denial'] for k in GETTERS]+['captured-roundtrip','captured-clear-key-null','captured-other-area']+[f'captured-accessor-denied-{k}' for k in ['roundtrip','clear','clear-then-restore']]+['denied-startup-no-default','trusted-export-denied','actual-native-growing-quota'],
 'consent':[f'valid-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['valid-native-cancel','valid-native-accept-exact','damaged-exact-utf16-forensic']+[f'damaged-refused-{k}' for k in ['untrusted-buffer','noncanonical-space','duplicate-schema','utf8-bom','malformed-utf8']]+['damaged-native-cancel','damaged-native-accept-exact']+[f'{s}-{k}' for s in ['valid','damaged'] for k in ['peer-notification-cancels','peer-before-native-affirmative']],
 'lifecycle':['synthetic-pagehide-inert','genuine-pagehide-established-writer','actual-native-lock-offered-delayed','genuine-pagehide-delayed-native-offer'],
 'early':[f'early-{stage}-{kind}' for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+['early-genuine-pagehide'],
 'startup':['startup-'+k for k in ['accessor-denied','raw-read-denied','source-silent-change','font-load-silent-change','font-ready-silent-change','source-read-denied','deferred-native-lease-drift','null-healthy-no-write']],
 'gl':['synthetic-gl-refused']+[f'native-gl-{k}' for k in ['healthy','peer-restore','read-denied-restore']],
 'broad':[f'matched-light-{v}' for v in ['whole','front','rear','side','top']]+['matched-dark-whole'],
 'macros':[f'matched-light-{v}' for v in ['exterior','vessel','handle','base']],
 'narrow':[f'{o}-charts-{t}-{w}' for o in ['initial','missingB','zeroDenominator','zeroNumerator','mixedRatio'] for t in ['light','dark'] for w in [390,430,1000,1440]],
 'integrity':[x for n in ['cell-fixture.glb','station.mjs'] for x in [f'same-length-digest-refusal-{n}',f'independent-icon-{n}']]
}
FIELDS=['zoom','left','right','top','bottom','position','target','projection','worldInverse','drawingBuffer']
CANONICAL='82618442e95402a682d938b08a67623b0b04b7f6d560a5d686d0b930bda1d791'
MODULE_SHA='4b6f7995dca73e46913191b19a4e8bb6656faf7b77db11b4e67e020294aff331'
MODULE_PATH='/equipment/09-12/station.mjs'
def demand(condition,message):
 if not condition:raise AssertionError(message)
def check_groups(case,groups):
 names=[g['group'] for g in groups];demand(names==EXPECTED[case],f'{case}: missing/duplicate/order/extra {names}');return {g['group']:g for g in groups}
def match(g):
 rows=g['rows'];v=g['group'].removeprefix('matched-').split('-',1)[1];modes=['source','refined'] if v in ['vessel','handle','base'] else ['source','prior','refined'];demand([r['mode'] for r in rows]==modes,'metric modes');demand(g['pairs']==len(rows)-1,'pair count');r=rows[-1]
 for x in rows:
  demand(all(x['scene'][k]==r['scene'][k] for k in FIELDS) and x['raw']==r['raw'],'not common camera/raw');demand(x['backing']==[1600,1200] and x['client']==[1600,1200] and x['dpr']==1 and x['image']['size']==[1600,1200] and all(x['hits']) and all(q==int(q) for q in x['docRect']),'actual metric screenshot geometry');demand('boxNdc' in x and 'wholeBoxClipped' in x,'explicit bounds/clip')
 return len(rows),g['pairs']
def check_source_projection(row,path):
 import struct,gzip
 a=row['scene'];mode=row['mode'];view=row['view'];proof=row['sourceExactProjection'];demand(read(path/'metric'/f"{row['theme']}-{view}-{mode}-exact-source-projection.json")==proof,'exact retained camera/source projection')
 history=mode=='prior';file='metric/actual-'+('historical.glb.gz' if history else 'original.glb');want=ROUTE_PINS['/simulations/crystal-palace/working-models/09-12.glb.gz' if history else '/equipment/09-12/cell-fixture.glb'];demand(proof['source']=={'file':file,'bytes':want[0],'sha256':want[1]} and proof['view']==view and proof['mode']==mode,'exact independently pinned comparator bytes')
 raw=(path/file).read_bytes();demand((len(raw),SHA(raw))==tuple(want),'exact raw source bytes');data=gzip.decompress(raw) if history else raw;demand(SHA(data)==proof['decodedSHA']==(GRAPH_SOURCE['installedDecoded'] if history else GRAPH_SOURCE['model']),'exact source GLB digest')
 views={'whole':([.24,.19,.32],[0,.052,0],.255),'front':([0,.052,.30],[0,.052,0],.215),'rear':([0,.052,-.30],[0,.052,0],.215),'side':([.30,.052,0],[0,.052,0],.215),'top':([0,.32,.000001],[0,.052,0],.215),'exterior':([.16,.135,.22],[0,.050,0],.20),'vessel':([.12,.098,.218],[0,.047,0],.115),'handle':([.08,.22,.11],[0,.091,.016],.105),'base':([0,.051,.25],[0,.015,0],.165)}
 pos,target,w=views[view]
 # Frozen pinned OrbitControls spherical update of exactly the original top
 # pose, independently reproduced against all three native top screenshots.
 # Do not apply a broad camera tolerance or any fit to other views.
 if view=='top':
  pos=[0,.32,9.99997851125115e-7];target=[0,.05199999999999999,0]
  matrix=[1,0,0,0,0,3.731335265322322e-06,.9999999999930386,0,0,-.9999999999930386,3.731335265322322e-06,0,0,-1.9402943378498938e-07,-.3200000000015037,1]
  demand(a['position']==pos and a['target']==target and a['worldInverse']==matrix,'exact pinned native top post-Orbit pose/matrix')
 demand(a['mode']==mode and a['view']==view and all(abs(x-y)<1e-12 for x,y in zip(a['position']+a['target'],pos+target)) and a['zoom']==1 and all(abs(x-y)<1e-12 for x,y in zip([a['left'],a['right'],a['bottom'],a['top']],[-w/2,w/2,-w*3/8,w*3/8])),'actual fixed authored camera, no fit')
 magic,ver,total,n,t=struct.unpack_from('<5I',data);demand((magic,ver,total,t)==(0x46546c67,2,len(data),0x4e4f534a),'exact GLB JSON chunk');j=json.loads(data[20:20+n]);bl,typ=struct.unpack_from('<2I',data,20+n);start=28+n;demand(typ==0x004e4942 and start+bl==len(data),'exact GLB binary chunk')
 # Independently apply hierarchical source TRS by quaternion-vector rotation.
 # For historical matrix-only quantized nodes apply original affine matrices.
 def transform(v,node):
  if 'matrix' in node:
   m=node['matrix'];return [m[r]*v[0]+m[r+4]*v[1]+m[r+8]*v[2]+m[r+12] for r in range(3)]
  t=node.get('translation',[0,0,0]);q=node.get('rotation',[0,0,0,1]);s=node.get('scale',[1,1,1]);u=[x*y for x,y in zip(v,s)];x,y,z,w=q
  cross=lambda a,b:[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]
  uv=cross(q[:3],u);uuv=cross(q[:3],uv);return [u[i]+2*(w*uv[i]+uuv[i])+t[i] for i in range(3)]
 roi={'vessel':['Glass_vessel_shell','Glass_lip_0','Glass_lip_1'],'handle':['Handle_lift'],'base':['Bench_base']}.get(view);demand(proof['roi']==roi and (not history or roi is None),'exact declared named regions')
 def project(v):
  p=v+[1]
  for m in [a['worldInverse'],a['projection']]:p=[sum(p[k]*m[k*4+i] for k in range(4)) for i in range(4)]
  return [p[i]/p[3] for i in range(3)]
 pts={};count=0
 def traverse(i,parents):
  nonlocal count
  n=j['nodes'][i];name=n.get('name','historical.node.'+str(i));chain=[n]+parents
  for p in j['meshes'][n['mesh']]['primitives'] if 'mesh' in n else []:
   ac=j['accessors'][p['attributes']['POSITION']];bv=j['bufferViews'][ac['bufferView']];fmt,size={5126:('f',4),5122:('h',2)}[ac['componentType']];demand(ac['type']=='VEC3' and bv['buffer']==0 and not ac.get('sparse') and ac.get('normalized',False)==(fmt=='h'),'exact supported source position accessor')
   count+=ac['count']
   if roi is not None and name not in roi:continue
   base=start+bv.get('byteOffset',0)+ac.get('byteOffset',0);stride=bv.get('byteStride',3*size)
   for k in range(ac['count']):
    v=list(struct.unpack_from('<'+fmt*3,data,base+k*stride));v=[max(-1,a/32767) for a in v] if fmt=='h' else v
    for nn in chain:v=transform(v,nn)
    if history:v=[v[0]+.060,v[1]-1.114,v[2]+.645]
    pts.setdefault(name,[]).append(project(v))
  for child in n.get('children',[]):traverse(child,chain)
 for i in j['scenes'][j.get('scene',0)]['nodes']:traverse(i,[])
 demand(count==(40020 if history else 8456),'all exact defined placed vertices');flat=[v for vs in pts.values() for v in vs];bound={'min':[min(v[k] for v in flat) for k in range(3)],'max':[max(v[k] for v in flat) for k in range(3)]};clipped=sum(any(abs(x)>=1 for x in v) for v in flat)
 demand(proof['counts']=={k:len(v) for k,v in pts.items()} and proof['count']==len(flat) and proof['clippedVertices']==clipped and all(abs(bound[k][i]-proof['bounds'][k][i])<1e-12 for k in ['min','max'] for i in range(3)) and all(math.isfinite(x) for v in flat for x in v) and (clipped>0 if history and view=='exterior' else clipped==0),'independent exact all/ROI source vertex projection, explicit historic exterior clipping retained, no source fit')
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
 e=[v for v in a['storageEvents'] if v['isTrusted'] and v['key']=='bts.instrument.09-12.current.v1' and v['newValue']==target]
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
 key='bts.instrument.09-12.current.v1';r=x['receipt'];a=x['actual'];rows=a['rows'];before=r['before'];seed=r['raw'];target=r['target'];expected=None if kind=='clear' else seed
 demand(r['kind']==kind and r['distinct'] and r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and before['dom']['visibility']=='visible' and before['dom']['panelChildren']>0 and before['dom']['networkChildren']>0,'actual controlled fresh accessor fault with healthy starting state')
 demand(r['afterPeer']=={'reads':before['reads'],'writes':before['writes'],'events':r['eventStart']} and r['finalRaw']==a['raw']==expected,'exact native separate peer before queued event')
 expected_events=[(key,seed,target),(key,target,seed)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,seed)] if kind=='clear-then-restore' else [])
 demand(r['readback']==([target,seed] if kind=='roundtrip' else [None,seed] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected_events and rows[0]['event']['before']['dom']['visibility']=='visible','exact trusted storage event order/readback')
 for v in rows:
  e=v['event'];b=e['before'];q=v['after'];z=q['dom'];cover=q['cover'];demand(v['sameTrusted'] and v['sameKey'] and e['isTrusted'] and e['local'] and not e['session'] and b['raw']==q['raw']==expected and b['reads']==q['reads']==before['reads'] and b['writes']==q['writes']==before['writes'] and b['draws']==q['draws'],'actual captured Storage event same dispatch, without read/write/draw')
  demand(z['visibility']=='hidden' and z['unknown'] and z['body']=='Unavailable' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and z['caseDisabled'] and 'External storage event' in z['authority'] and cover['display']!='none' and cover['visibility']=='visible' and cover['opacity']=='1' and q['centerOwner']=='scene-unavailable','actual immediate neutral DOM/canvas cover before getter')
 demand(a['reads']==before['reads'] and len(a['writes'])==before['writes']==0 and len(a['accessorFaults'])>=1 and all('/equipment-prototypes/09-12/current/app.mjs' not in z['stack'] for z in a['accessorFaults']) and not any(z['name']==key for z in a['releasedBeforeGetter']['held']),'native lease released before any own getter; no source global reacquisition')
 g=a['beforeFirstGetter'];demand(g['raw']==expected and g['reads']==before['reads'] and not g['writes'] and g['dom']['visibility']=='hidden','no intermediate own read/write before first inspection getter')
 p=a['pixelEvidence'];bg=rows[-1]['after']['cover']['background'];demand(bg.startswith('rgb(') and p['background']==list(map(int,bg[4:-1].split(', '))),'native computed opaque palette')
 imgs=x['images'];demand(len(imgs)==2 and imgs[0]['sha256']!=imgs[1]['sha256'],'actual differing viewport evidence')
 with Image.open(d/imgs[0]['file']) as im1,Image.open(d/imgs[1]['file']) as im2:
  im1=im1.convert('RGB');im2=im2.convert('RGB');demand(im1.size==im2.size,'same actual viewport size');rgb=tuple(p['background']);xy=[(int(im2.width*u/10),int(im2.height*v/10)) for u in [1,3,5,7,9] for v in [1,3,7,9]];samples=[{'xy':list(pt),'before':list(im1.getpixel(pt)),'after':list(im2.getpixel(pt))} for pt in xy];coverage=sum(px==rgb for px in im2.getdata())/(im2.width*im2.height);demand(samples==p['samples'] and all(v['after']==p['background'] for v in samples) and any(v['before']!=v['after'] for v in samples) and coverage==p['coverage'] and coverage>=.9,'independent actual hidden opaque cover pixels')
 neutral(x['audit']);demand(x['audit']['raw']==expected and not x['audit']['writes'],'actual first inspection after passive proof')
 q=x['reentry'];z=x['restored'];demand(q['documentId']!=r['documentId'] and q['accessorOK'] and not q['faults'] and q['raw']==z['raw']==expected and z['writable'] and z['lease'] and not z['writes'] and z['dom']['visibility']=='visible','actual separate native reentry restores correct state, zero writes')
def early_inert_stages(x,stage):
 r=x['peer'];rows=x['rows'];a=r['initial'];b=r['target'];key='bts.instrument.09-12.current.v1';cases=[('synthetic-current',key,a,b,False,True,False),('trusted-unrelated-local','qa-irrelevant',None,'independent-inert-local',True,True,False),('trusted-same-top-session',key,None,b,True,False,True)]
 demand(len(r['inertStages'])==len(rows)==3 and r['readback']==[a,b],'all three sequential native event stages and exact final peer readback')
 for i,(name,k,old,new,trust,local,session) in enumerate(cases):
  s=r['inertStages'][i];q=s['action'];obs=s['observed'];row=rows[i];e=row['event']
  demand(q['distinct'] and q['sameTop'] and q['documentId']==r['documentId'] and (q['name'],q['key'],q['old'],q['new'])==(name,k,old,new),'exact staged native peer documents and payload')
  demand(q['start']==i and q['nativeStart']==i and obs['rows']==rows[:i+1] and len(obs['events'])==i+1 and obs['events'][i]==e,'actual event captured before next independently staged event')
  demand(row['sameTrusted'] and row['sameKey'] and (e['key'],e['oldValue'],e['newValue'],e['isTrusted'],e['local'],e['session'])==(k,old,new,trust,local,session),'actual synthetic current or true unrelated local/session correct captured identity')
  if not trust:demand(q['dispatch'] is True and q['oldRead']==q['newRead']==a and q['capturedAfterAction']==i+1 and q['nativeAfterAction']==i+1,'actual synchronous synthetic event on current native area, no mutation')
  else:demand(q['dispatch'] is None and q['oldRead']==old and q['newRead']==new and q['capturedAfterAction']==i and q['nativeAfterAction']==i,'actual separate native peer storage write/readback before trusted event delivery')
  for v in [q['before'],q['afterAction'],e['before'],row['after'],obs['after']]:
   z=v['dom'];demand(v['raw']==a and v['reads']==q['before']['reads'] and v['reads']>0 and v['writes']==v['draws']==v['boot']['leaseRequests']==0 and not v['gl'] and not v['boot']['released'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'] and 'during initialization' not in z['authority'],'no early writer/read/render/withdrawal latch on benign event')
def early_receipt(x,stage,kind):
 r=x['peer'];rows=x['rows'];p=x['passive'];key='bts.instrument.09-12.current.v1';a=r['initial'];b=r['target'];final=None if kind=='clear' else a
 demand(r['distinct'] and r['before']['boot']['stage']==stage and r['before']['boot']['reached'] and not r['before']['boot']['released'] and r['before']['reads']>0 and r['before']['writes']==r['before']['draws']==r['before']['boot']['leaseRequests']==0 and not r['before']['gl'],'actual paused before session/renderer/lease and separate peer')
 demand(p['boot']['stage']==stage and p['boot']['returned'] and p['boot']['released'] and [v['kind'] for v in p['boot']['events']]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']==stage for v in p['boot']['events']) and p['boot']['events'][0]['at']<=p['boot']['events'][1]['at']<=p['boot']['events'][2]['at'],'actual native source/font promise and controlled release')
 if kind=='inert':
  early_inert_stages(x,stage)
 else:
  expected=[(key,a,b),(key,b,a)] if kind=='roundtrip' else [(None,None,None)]+([(key,None,a)] if kind=='clear-then-restore' else [])
  demand(r['nativeFault']['configured'] and r['nativeFault']['probe']['name']=='SecurityError' and r['readback']==([b,a] if kind=='roundtrip' else [None,a] if kind=='clear-then-restore' else [None]) and [(v['event']['key'],v['event']['oldValue'],v['event']['newValue']) for v in rows]==expected and all(v['sameTrusted'] and v['sameKey'] and v['event']['isTrusted'] and v['event']['local'] and not v['event']['session'] for v in rows),'actual exact captured local events despite denied fresh accessor')
 for v in rows:
  before=v['event']['before'];after=v['after'];z=after['dom'];demand(before['raw']==after['raw']==final and before['reads']==after['reads']==r['before']['reads'] and before['reads']>0 and before['writes']==after['writes']==before['draws']==after['draws']==after['boot']['leaseRequests']==0 and not after['gl'] and z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual same-event before getter hidden/no reads/writes/draws/lease')
  demand(('during initialization' not in z['authority']) if kind=='inert' else ('during initialization' in z['authority']),'correct early event classification')
 if kind=='inert':demand(p['boot']['leaseRequests']==1 and p['gl'] and p['raw']==a and x['audit']['writable'] and x['audit']['lease'] and not x['audit']['writes'],'benign actual startup can later acquire one native lease')
 else:
  demand(p['raw']==final and p['reads']==r['before']['reads'] and p['reads']>0 and p['draws']==p['boot']['leaseRequests']==0 and not p['writes'] and not p['gl'] and not any(v['name']==key for v in p['locks']['held']) and p['dom']['visibility']=='hidden' and p['dom']['panelChildren']==p['dom']['networkChildren']==0 and 'during initialization' in p['dom']['authority'] and not any('/equipment-prototypes/09-12/current/app.mjs' in v['stack'] for v in p['accessorFaults']),'actual post-release passive no late session/draw/lease/read/write and sticky hidden')
  neutral(x['audit']);q=x['reentry'];demand(x['audit']['raw']==final and not x['audit']['writes'] and q['documentId']!=r['documentId'] and q['accessorOK'] and q['audit']['raw']==final and q['audit']['lease'] and q['audit']['writable'] and not q['audit']['writes'],'actual new native document restores only current exact raw')
def early_cover(d,p):
 q=p['cover'];bg=q['background'];demand(bg.startswith('rgb(') and bg.endswith(')'),'native computed opaque cover RGB')
 rgb=tuple(map(int,bg[4:-1].split(', ')));demand(len(rgb)==3 and all(0<=v<=255 for v in rgb),'valid native RGB')
 f=(d/q['image']['file']).resolve();demand(f.is_relative_to(d.resolve()) and f.is_file() and SHA(f.read_bytes())==q['image']['sha256'],'exact retained native cover image bytes')
 with Image.open(f) as raw_image:
  im=raw_image.convert('RGB');demand(list(im.size)==q['image']['size'] and im.width>0 and im.height>0,'exact retained native cover dimensions')
  coverage=sum(v==rgb for v in im.getdata())/(im.width*im.height)
 demand(coverage==q['coverage'] and coverage>=.9 and q['raw']==p['raw'] and q['reads']==p['reads'] and q['reads']>0 and q['writes']==q['draws']==0 and q['opacity']=='1' and q['visibility']=='visible' and q['center']=='scene-unavailable','independently rederived actual native early opaque pixel fraction and no late read/write/draw before own getter')
def independent_source_body(boot,base,released,appExpected=0):
 r=boot['sourceBody'];x=r['response'];times=[x['fetchResolvedAt'],r['bodyCalledAt'],r['nativeResolvedAt'],r['qaDigestAt'],boot['events'][0]['at']]
 demand(r['seam']=='native original Response.arrayBuffer result held before application digest' and r['fetchCalls']==r['bodyCalls']==r['qaDigestCalls']==1 and r['sameResponse'] is True and r['argsLength']==0 and r['nativeArrayBuffer'] is True and r['bodyUsedAfter'] is True and r['originalResultHeld'] is True and r['bytes']==7095 and r['sha256']==MODULE_SHA,'native original exact ArrayBuffer identity/body proof, no clone/replay/extra digest')
 demand(x['url']==base+MODULE_PATH and x['type']=='basic' and x['status']==200 and x['ok'] is True and x['instance'] is True and x['bodyUsedBefore'] is False and x['redirected'] is False and x['contentType']=='text/javascript; charset=utf-8' and x['contentLength']=='7095' and x['contentEncoding'] is None and x['cacheControl']=='no-store' and all(math.isfinite(t) for t in times) and times==sorted(times),'exact actual original fetch Response/native body timing')
 demand(boot['stage']=='source' and boot['reached'] and boot['events'][0]['kind']=='native-promise-resolved' and boot['events'][0]['name']=='source','actual named source-body gate')
 if released:
  e=boot['events'];demand(boot['released'] and boot['returned'] and r['returnedSameObject'] is True and [v['kind'] for v in e]==['native-promise-resolved','controlled-release','native-result-returned'] and all(v['name']=='source' for v in e) and len(r['appDigests'])==appExpected,'same actual buffer returned after controlled release, one application source digest')
  if not appExpected:return
  z=r['appDigests'][0];ts=[e[0]['at'],e[1]['at'],e[2]['at'],r['returnedAt'],z['at']]
  demand(z['sameBuffer'] is True and z['algorithm']=='SHA-256' and z['released'] and z['returned'] and z['delivered'] and z['hash']==MODULE_SHA and z['resolvedAt']>=z['at'] and all(math.isfinite(t) for t in ts) and ts==sorted(ts),'genuine application digest of same native buffer only after return')
 else:demand(not boot['released'] and not boot['returned'] and r['returnedSameObject'] is False and r['appDigests']==[] and 'returnedAt' not in r,'native source result still withheld, no app source digest or continuation')

def early_network_gate(directory,base,responses,docs,groups,prov,aligned):
 events=read(directory/'early-request-lifecycle.json');demand(events and all(math.isfinite(x['at']) for x in events) and all(a['at']<=b['at'] for a,b in zip(events,events[1:])),'native lifecycle observer order')
 by={};identfields=['page','document','id','url','resourceType','method','mainNavigation','frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest']
 for e in events:
  ident={k:e[k] for k in identfields};rr=by.setdefault(e['id'],[]);demand(not rr or all(rr[0][k]==v for k,v in ident.items()),'native identity changed');rr.append(e)
 responseby={r['requestId']:r for r in responses};demand(len(responseby)==len(responses)==len(by),'one observed response per actual request; no omitted/fabricated ID')
 for k,rr in by.items():
  demand([e['event'] for e in rr]==['request','response','finished','metadata-read'],'actual request->response->finished->deferred metadata sequence, no failed or missing request')
  r=responseby[k];e=rr[0];demand(e['method']=='GET' and e['document']>=1 and r['page']==e['page'] and r['document']==e['document'] and r['url']==e['url'] and r['resourceType']==e['resourceType'] and rr[1]['status']==r['status']==200,'response tied to same native request ID')
  demand(rr[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']},'actual deferred metadata receipt equals full source provenance')
 # Independent expected body pins derived from original and actual transformed standard build.
 required={p:[prov['routes'][p]['bytes'],prov['routes'][p]['sha256']] for p in prov['mandatory']}
 demand(required[MODULE_PATH]==[7095,MODULE_SHA],'original exact native source module pin')
 seen=set();startup='startup-accessor-denied' in groups;stage_cases=[('source','startup-silent-change'),('font-load','startup-silent-change'),('font-ready','startup-silent-change'),('source','startup-read-denied')] if startup else [(stage,kind) for stage in ['source','font-load','font-ready'] for kind in ['roundtrip','clear','clear-then-restore','inert']]+[('source','genuine-pagehide')]
 for stage,kind in stage_cases:
  x=read(directory/f'early-{stage}-{kind}-network-before-peer.json');a=x['proof'];n=x['network'];key=(n['page'],n['document'])
  g=groups['startup-'+stage+'-'+kind.removeprefix('startup-') if startup else 'early-genuine-pagehide' if kind=='genuine-pagehide' else 'early-'+stage+'-'+kind]
  docid=g['before']['documentId'] if startup else g['receipt']['documentId'] if kind=='genuine-pagehide' else g['peer']['documentId']
  demand(x['stage']==stage and x['kind']==kind and key not in seen and n['document']==1 and a['documentId']==docid and any(d['documentId']==docid and d['page']==n['page'] for d in docs),'unique named actual pre-peer document');seen.add(key)
  b=a['boot'];demand(b['stage']==stage and b['reached'] and not b['released'] and not b['returned'] and a['reads']>0 and b['leaseRequests']==a['draws']==0 and not a['writes'] and not a['gl'] and a['raw']==aligned and a['origin']==base and a['dom']['visibility']=='hidden' and a['dom']['exportDisabled'] and [v['kind'] for v in b['events']]==['native-promise-resolved'],'actual native stage unreleased, no read/draw/write/lease, exact aligned raw')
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
   demand(rr['documentId']==docid and rr['distinct'] and rr['origin']==rr['ownOrigin']==base and rr['readback']==rr['raw']==aligned and rr['reads']==a['reads'] and rr['reads']>0 and rr['draws']==rr['boot']['leaseRequests']==0 and not rr['writes'] and not rr['gl'] and not rr['boot']['released'] and not rr['boot']['returned'],'genuine distinct same-origin peer exact readback before native events')
 demand(len(seen)==(4 if startup else 13),'every unique held-stage native gate receipt')
 # Each main document's actual network navigation, including the distinct sink.
 main=[e for e in events if e['event']=='request' and e['mainNavigation']]
 keys={(e['page'],e['document']) for e in main};demand(len(keys)==len(main)==len(docs)+(0 if startup else 1) and len([e for e in main if e['url']==base+'/qa-lifecycle-sink.html'])==(0 if startup else 1) and all(e['url'] in [base+'/equipment-prototypes/09-12/current/',base+'/qa-lifecycle-sink.html'] for e in main),'actual first/reload documents and one explicit navigation sink')
 demand(all((e['page'],e['document']) in keys for e in events),'no request attributed outside actual main-document lifecycle')


ROUTE_PINS={'/favicon.ico': [2630, '6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5'], '/fonts/bodoni/BodoniMT-Compressed.ttf': [80580, '0f1f746f293e547f8189783c49aee22a8b839698f7493b5915cc5b432c65d843'], '/fonts/urw-base35/C059-Roman.otf': [97476, 'e00cc7b88f0cf25ae43f0e48de39d0043fe042b55719a3ac32669ab3369542ec'], '/fonts/urw-base35/URWGothic-Demi.otf': [83580, '5b009410cf5231dcb1e45b155c1afedcfc63d82042fd8c414d0dd7705c9fbbae'], '/scripts/theme.js?v=3': [1801, 'fb8bd7a0862e98ba4463983569a948ea9961025adca6ca35637f52ad1495c0e9'], '/scripts/viewer-theme.js': [4093, 'abb9e96cb1ffbe06035a6673e2176f1f1af1baced1268e84f2eadeda25a7c4d6'], '/styles/viewer-theme.css': [1283, 'a1c3edce94e2d806dfccbf8642e7d375f9de6616e85cfecdbcc4ba22c6a10b61'], '/styles/technical-publication.css': [5799, 'c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79'], '/styles/theme.css': [1496, '8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b'], '/vendor/three/three.module.js': [631039, 'd835eab0b3bca3fdfd51e2ce7d06911f4a089b08db73cc3cd70fe5e3005a623f'], '/vendor/three/three.core.js': [1408569, '283be43b2229e15f46dac84cd19354ede5f06cac7ffb185e765cfcfb2c1eec90'], '/vendor/three/OrbitControls.js': [38797, '6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'], '/equipment/09-12/cell-fixture.glb': [39312, '47efa75b5616c0c075101e59ecbbb4f83288cde701d79c5749b4091620781a0b'], '/equipment/09-12/station.mjs': [7095, '4b6f7995dca73e46913191b19a4e8bb6656faf7b77db11b4e67e020294aff331'], '/equipment/09-12/example-boundary.json': [7527, '73a07a5e84d6a20636405eb15d49a27aa70f5c9945c80fd6f05486183a7db0d9'], '/equipment/09-12/vr-station.json': [2926, 'cb1113c4219b6733cb1f9181e644dff700ed637ab7e785fb00a44e03255a1549'], '/simulations/crystal-palace/working-models/09-12.glb.gz': [120023, 'e6e997302ad17145755963c4a407649a93962ba5f9bd6ba2f903bda2e4b7f126'], '/equipment-prototypes/09-12/current/app.mjs?viewer-theme=1': [32998, '5c598a5dd13927d0650eafd4f671235e0c6c224f2c13970a35aeffa4f9010485'], '/equipment-prototypes/09-12/current/rig.mjs': [8180, '44b8d41cdcd5859113da65e90567160ff659f4f0b05ead7fc20d09582b1498bf'], '/equipment-prototypes/09-12/current/session.mjs': [10179, '9691aae95461a536da8dbf47ddaf7d5b52a70d7b58a1d2daabff627cdbeab93b'], '/equipment-prototypes/09-12/current/state.mjs': [4901, '11b1785fb93d3269f195102b672593939b782c07368a6f7c19ea2c5ce44e524e'], '/equipment-prototypes/09-12/current/station.css': [6755, 'ba96440749b5666c0f5ae496314f52c838ebd8f1db74f35d727de4a379a18fbc'], '/equipment-prototypes/09-12/current/': [8492, 'acb27a6ff45a2b1bc978387627b56fdaca3c94d816cc744a5a79823b3d28d0b2']}
TAMPER_PINS={'/equipment/09-12/station.mjs': '237f95aad656bf1f91cbd94a82d6ec71422a7eedcfb0783797c8ea90337174cf', '/equipment/09-12/cell-fixture.glb': '9cb0a4dbe39de2394c93ad61f337b29843237ba21af86cebe6911a0c2fc771fa'}
MANDATORY=['/scripts/theme.js?v=3', '/scripts/viewer-theme.js', '/styles/viewer-theme.css', '/vendor/three/three.module.js', '/vendor/three/three.core.js', '/vendor/three/OrbitControls.js', '/equipment/09-12/cell-fixture.glb', '/equipment/09-12/station.mjs', '/equipment/09-12/example-boundary.json', '/equipment/09-12/vr-station.json', '/simulations/crystal-palace/working-models/09-12.glb.gz', '/equipment-prototypes/09-12/current/app.mjs?viewer-theme=1', '/equipment-prototypes/09-12/current/rig.mjs', '/equipment-prototypes/09-12/current/session.mjs', '/equipment-prototypes/09-12/current/state.mjs', '/equipment-prototypes/09-12/current/station.css', '/equipment-prototypes/09-12/current/']
NAMED_PATHS=[k for k in MANDATORY if k.startswith('/equipment/09-12/') or k.startswith('/simulations/crystal-palace/working-models/')]
TECH_PATH="/styles/technical-publication.css"
TECH_RAW=(5799,"c552dbbcd5712b1bcf949ae4e6cb06c2dc3813e8f9ceb1e7cfba8e427b331b79")
TECH_PREFIX=(1234,"9e3eb7b94e51fa5e241e5936f4048dc56ae938ac0ae31efbed3601076c4d1811")
TECH_SERVED=(7033,"11a34c4f76d4b1b9726edba7c938270fd41dc2d15823ad9cd62f6128ffee1cdb")
THEME_SHA="8790afb554a7eb6016605e5375d0730ab9727317db6def7bbb8bfc156a7ca27b"
PUBLISHER_SHA="98509eab56af7d71220d70b71e13c6cf2c751cd6fb7ed6f194359a316cf6b91b"
TRANSFORM={"/equipment-prototypes/09-12/current/","/vendor/three/three.module.js",TECH_PATH}
IDENTITIES=['sourceBodyUUID','historyBodyUUID','sourceNodes','sourceBox','historyBox']
# Independent exact typed route rules, not browser MIME inference or shared implementation.
ORBIT='/vendor/three/OrbitControls.js'
ORBIT_RAW=(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48')
ORBIT_DECODED=(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991')
CONDITIONAL_FIELDS={'if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range'}
def type_rule(path):
 if path in ['/equipment-prototypes/09-12/current/','/qa-lifecycle-sink.html']:return 'text/html; charset=utf-8',['document']
 if path in ['/equipment/09-12/station.mjs']:return 'text/javascript; charset=utf-8',['fetch']
 if path in ['/equipment/09-12/example-boundary.json','/equipment/09-12/vr-station.json']:return 'application/json; charset=utf-8',['fetch']
 if path=='/equipment/09-12/cell-fixture.glb':return 'model/gltf-binary',['fetch']
 if path=='/simulations/crystal-palace/working-models/09-12.glb.gz':return 'application/gzip',['fetch']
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
 h=r.get('requestHeaders');z0=r.get('responseHeaders');demand(h is not None and z0 is not None and not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z0 for k in ['content-encoding','content-range','location']) and r.get('contentRange') is None and z0.get('content-type')==mime and z0.get('content-length')==str(p['bytes']) and z0.get('cache-control')=='no-store','actual complete native request/response typed header proof')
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
def exact_retained(d,file,size,sha):
 p=(d/file).resolve();demand(p.is_relative_to(d.resolve()) and p.is_file(),'exact retained native body path');v=p.read_bytes();demand(len(v)==size and SHA(v)==sha,'actual retained native body exact bytes');return v
NATIVE_NETWORK={'Network.requestWillBeSent':'start','Network.responseReceived':'response','Network.loadingFinished':'finished','Network.loadingFailed':'failed','Network.requestServedFromCache':'cached','Network.requestWillBeSentExtraInfo':'requestExtraInfo','Network.responseReceivedExtraInfo':'responseExtraInfo'}
ENTRY='/equipment-prototypes/09-12/current/'
SINK='/qa-lifecycle-sink.html'
def reconstruct_native(raw,base,page,frame):
 # Independently replay raw duplicate-preserving observations. Raw identity
 # and order are never inferred from a lossy normalized final dictionary.
 local=[x for x in raw if x['page']==page];nav=[];groups={}
 for x in local:
  e=x['event'];v=x['record'];demand(e in NATIVE_NETWORK or e=='Page.frameNavigated','unknown native raw event')
  if e=='Page.frameNavigated':
   f=v['frame']
   if f['id']==frame and not f.get('parentId'):
    if f['url'] in [base+ENTRY,base+SINK]:nav.append(x)
    else:demand(f['url']=='about:blank' and not nav,'unexpected unregistered main document commit')
  else:demand(isinstance(v.get('requestId'),str),'native request id present');groups.setdefault(v['requestId'],[]).append(x)
 loads={};main={}
 for ordinal,x in enumerate(nav,1):
  f=x['record']['frame'];l=f['loaderId'];demand(l and l not in loads,'unique committed actual main-document loader');loads[l]=ordinal;main[str(ordinal)]={'document':ordinal,'commit':x}
 allrows={};named={}
 for rid,events in groups.items():
  by={}
  for x in events:
   k=NATIVE_NETWORK[x['event']];demand(k not in by,'duplicate native raw lifecycle event '+k);by[k]=x
  demand('start' in by,'missing original actual native start');e=by['start']['record'];doc=loads.get(e.get('loaderId'));r={'id':rid,'page':page,'document':doc,'start':e,'eventSequences':[x['sequence'] for x in events],'startSequence':by['start']['sequence']}
  for k,x in by.items():
   if k=='start':continue
   if k.endswith('ExtraInfo'):r[k]=[x['record']]
   else:r[k]=x['record'];r[k+'Sequence']=x['sequence']
  allrows[rid]=r
  if e['request']['url'] in [base+x for x in NAMED_PATHS]:named[rid]=r
  if e.get('type')=='Document' and doc is not None and e.get('frameId')==frame:
   demand('id' not in main[str(doc)],'more than one main Document start for committed loader');main[str(doc)].update(r)
 demand(all('id' in x for x in main.values()),'each observed main commit has original Document request')
 return {'mainFrame':frame,'document':len(main),'loaders':loads,'main':main,'rows':named,'allRows':allrows}
def native_complete(row,anchor):
 # Network.loadingFinished has actual requestId/time, no frame/loader fields.
 # Bind it to exact real start and real response's populated IDs.
 a=row['start'];b=row.get('response');c=row.get('finished');demand(b is not None and c is not None and not any(k in row for k in ['failed','cached']) and not a.get('redirectResponse') and not a.get('redirectHasExtraInfo'),'native exactly one complete unredirected noncached lifecycle')
 demand(a['requestId']==b['requestId']==c['requestId']==row['id'] and a['frameId']==b['frameId']==anchor['frameId'] and a['loaderId']==b['loaderId']==anchor['loaderId'] and a['documentURL']==anchor['url'] and a['type']==b['type'] and a['request']['method']=='GET' and b['response']['url']==a['request']['url'] and b['response']['status']==200 and not any(b['response'].get(k) for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache']),'actual native frame/loader/document/type/status and exact request and response identity')
 times=[a['timestamp'],b['timestamp'],c['timestamp']];demand(row['startSequence']<row['responseSequence']<row['finishedSequence'] and all(math.isfinite(t) for t in times),'actual native callback event sequence and finite clocks')
 if a['request']['url'].startswith('http://'):
  t=b['response']['timing'];q=t['requestTime'];send0,send1,hs,he=(t[k] for k in ['sendStart','sendEnd','receiveHeadersStart','receiveHeadersEnd'])
  demand(all(math.isfinite(v) for v in [q,send0,send1,hs,he]) and 0<=send0<=send1<=hs<=he and times[0]<=q<=q+hs/1000<=q+he/1000<=times[2] and q+he/1000<=times[1],'actual strict native HTTP transport timing distinct from response callback generation')
  demand(b['hasExtraInfo'] is True and len(row.get('requestExtraInfo',[]))==len(row.get('responseExtraInfo',[]))==1,'actual genuine native HTTP ExtraInfo, no interception sentinel')
 else:demand(times==sorted(times),'non-HTTP native lifecycle timestamp order')
 h={k.lower():str(v) for k,v in a['request']['headers'].items()};z={k.lower():str(v) for k,v in b['response']['headers'].items()};demand(not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z for k in ['content-encoding','content-range','location']),'actual native direct current docs no conditional/redirect')
 for x in row.get('requestExtraInfo',[]):demand(x['requestId']==row['id'] and not any(k.lower() in CONDITIONAL_FIELDS for k in x['headers']),'actual extra native direct request')
 for x in row.get('responseExtraInfo',[]):
  zz={k.lower():str(v) for k,v in x['headers'].items()};demand(x['requestId']==row['id'] and x['statusCode']==200 and not any(k in zz for k in ['content-encoding','content-range','location']) and all(zz.get(k)==z.get(k) for k in ['content-type','content-length','cache-control']),'actual extra native response headers agree')
 return h,z
def native_pw_frame(r,es):
 fields=['frameId','mainFrame','documentURL','previousDocumentURL','frameURLAtRequest','frameName','navigationRequest','mainNavigation']
 demand(r['mainFrame'] and r['fromServiceWorker'] is False and r['responseURL']==r['url'] and r['documentURL'] and r['frameId'] and len(es)==4,'actual native main frame and current document')
 for e in es:
  v=e['frameAtEvent'];demand(all(e[k]==r[k] for k in fields) and v['id']==r['frameId'] and v['sameRequestFrame'] and v['mainFrame'] and v['name']==r['frameName'],'actual same native Request.frame object identity at each stage')
 demand(es[0]['frameAtEvent']['url']==r['frameURLAtRequest'] and es[1]['responseURL']==r['url'] and es[1]['fromServiceWorker'] is False and es[2]['frameAtEvent']['url']==es[3]['frameAtEvent']['url']==r['documentURL'],'native exact frame URL on response and finish')
 if r['navigationRequest']:demand(r['mainNavigation'] and r['url']==r['documentURL'] and all(e['frameAtEvent']['url'] in [r['previousDocumentURL'],r['documentURL']] for e in es[:2]),'actual main navigation previous/new URL')
 else:demand(not r['mainNavigation'] and all(e['frameAtEvent']['url']==r['documentURL'] for e in es),'all subresources native current URL at every stage')
def full_native_document(d,base,r,raw,es,rs,prov,case,poisons,body_cache):
 import collections
 anchor=r['anchor'];frame=r['frameTree']['frameTree']['frame'];key=(r['page'],r['document']);prefix=r['cdpPrefix'];pwPrefix=r['pwPrefix']
 demand(0<prefix<=len(raw) and 0<pwPrefix<=len(es) and not frame.get('parentId') and anchor=={'frameId':frame['id'],'loaderId':frame['loaderId'],'url':frame['url']} and frame['url'] in [base+ENTRY,base+SINK] and r['actualPWFrameURL']==frame['url'],'actual Page.getFrameTree committed main current document witness')
 data=reconstruct_native(raw[:prefix],base,key[0],anchor['frameId']);m=data['main'][str(key[1])];demand(data['document']==key[1] and m==r['main'] and m['commit']['record']['frame']['loaderId']==anchor['loaderId'] and m['commit']['record']['frame']['url']==anchor['url'] and m['start']['type']=='Document' and m['startSequence']<m['commit']['sequence']<m['finishedSequence'],'actual raw Page.frameNavigated main Document commit matching current anchor')
 current={a['id']:a for a in data['allRows'].values() if a['document']==key[1]}
 pp=[x for x in es[:pwPrefix] if x['event']=='metadata-read' and (x['page'],x['document'])==key];ids=[x['id'] for x in pp];demand(len(ids)==len(set(ids)),'native PW unique complete metadata prior to stage')
 actual_ids=[x['id'] for x in es[:pwPrefix] if x['event']=='request' and (x['page'],x['document'])==key];demand(set(ids)==set(actual_ids) and len(ids)==len(actual_ids),'all actually observed current PW requests complete at exact stage')
 pw=[x for x in rs if x['requestId'] in ids];demand(len(pw)==len(ids) and all(x['frameId']==r['actualPWFrame'] and x['mainFrame'] and x['documentURL']==r['actualPWFrameURL'] and x['document']==key[1] and x['page']==key[0] for x in pw),'actual independent PW same document frame identity')
 demand(len([x for x in pw if x['navigationRequest']])==1 and next(x for x in pw if x['navigationRequest'])['url']==anchor['url'],'one actual PW Document in this stage')
 for x in pw:exact_retained(d,x['bodyFile'],x['bytes'],x['sha256'])
 def tuple_for(x):
  actual=(x['bytes'],x['sha256']);path=x['url'][len(base):]
  if path==ORBIT and actual==ORBIT_DECODED:actual=ORBIT_RAW
  return [x['url'],'GET',x['resourceType'],x['status'],*actual,x['contentType'],x['contentLength'],x['contentEncoding'],x['contentRange'],x['location'],x['cacheControl'],[x['conditional'][k] for k in ('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')]]
 designated=[x for x in poisons if (x['page'],x['document'])==key];demand(len(designated)==(1 if case=='integrity' else 0),'exact designated one local poison document')
 seen=set();paired=[]
 for v,optional in [(x,False) for x in r['pairs']]+[(x,True) for x in r['optionalCDPIcon']]:
  rid=v['requestId'];demand(rid in current and rid not in seen,'every individual actual CDP request once');seen.add(rid);n=current[rid];h,z=native_complete(n,anchor)
  demand((v['startSequence'],v['responseSequence'],v['finishedSequence'])==(n['startSequence'],n['responseSequence'],n['finishedSequence']),'exact retained raw lifecycle event sequence')
  b=v['actualBody'];cacheKey=(key[0],rid);demand(b['bodyFile']=='native-bodies/'+b['sha256']+'.bin' and n['finishedSequence']<=b['readAfterCdpPrefix']<=b['readCompletedCdpPrefix']<=prefix and math.isfinite(b['readCompletedAt']) and b['readCompletedAt']>=raw[n['finishedSequence']-1]['observedAt'] and type(b['base64Encoded']) is bool,'actual CDP native getResponseBody after actual finish and before this raw stage')
  demand(body_cache.setdefault(cacheKey,b)==b,'subsequent evidence reuses exact original observed CDP body');original=exact_retained(d,b['bodyFile'],b['bytes'],b['sha256'])
  st=n['start'];rr=n['response']['response'];u=st['request']['url'];path=u[len(base):];mime=z.get('content-type');kind=st['type'].lower();want={'url':u,'resourceType':kind,'status':rr['status'],'bytes':len(original),'sha256':SHA(original),'contentType':mime,'contentLength':z.get('content-length'),'contentEncoding':z.get('content-encoding'),'contentRange':z.get('content-range'),'location':z.get('location'),'cacheControl':z.get('cache-control'),'conditional':{k:h.get(k) for k in CONDITIONAL_FIELDS},'redirectedFrom':[],'redirectedTo':[],'requestHeaders':h,'responseHeaders':z}
  if path==ORBIT and (len(original),SHA(original))==ORBIT_DECODED:want['orbitRawCounterpart']=v['http'].get('orbitRawCounterpart')
  demand(v['http']==want,'independent raw CDP response and actual body exact typed receipt')
  if u.startswith(base+'/'):
   typed_receipt(base,path,want,prov,case=='integrity');demand(rr['mimeType'].lower()==mime.split(';')[0],'actual native declared typed response MIME')
   if path in NAMED_PATHS:
    expect=TAMPER_PINS[path] if designated and designated[0]['path']==path else ROUTE_PINS[path][1];demand(SHA(original)==expect,'exact desired source poison confined to designated current document')
  else:demand(u.startswith('blob:'+base+'/') and kind!='script','only same-origin actual non-executable export Blob')
  t=tuple_for(want);demand(v['typedTuple']==t,'independent raw typed native body tuple')
  if optional:demand(path=='/favicon.ico' and kind=='other' and st['initiator']['type']=='other' and mime=='image/x-icon' and (len(original),SHA(original))==tuple(ROUTE_PINS[path]) and not any(x['url']==u for x in pw),'only actually observed exact current native CDP-only automatic icon, no PW attribution')
  else:paired.append(v)
 demand(seen==set(current) and len(r['optionalCDPIcon'])<=1,'complete actual current CDP raw request coverage')
 j=lambda x:json.dumps(x,separators=(',',':'));wp=[tuple_for(x) for x in pw];cp=[x['typedTuple'] for x in paired];demand(collections.Counter(map(j,wp))==collections.Counter(map(j,cp)),'complete independent current-doc typed CDP/PW multiset, no arbitrary cross-namespace pairing')
 # Each class records *all* equivalent observed identities, not fictitious
 # per-ID equivalences when a tuple is indistinguishable.
 classes=[{'typedTuple':t,'cdpIDs':[x['requestId'] for x in paired if x['typedTuple']==t],'playwrightIDs':[x['requestId'] for x in pw if tuple_for(x)==t]} for t in sorted({j(x):x for x in wp}.values())];demand(r['typedClasses']==classes,'actual full native distinct identifier multiset')
 return data
def independent_document_roster(d,base,raw,receipts,cdp,es,rs,prov,case,poisons):
 demand([x['sequence'] for x in raw]==list(range(1,len(raw)+1)) and all(math.isfinite(x['observedAt']) for x in raw) and all(a['observedAt']<=b['observedAt'] for a,b in zip(raw,raw[1:])),'complete duplicate-preserving raw native event sequence')
 keys=[(r['page'],r['document'],r['label']) for r in receipts];demand(len(keys)==len(set(keys)),'unique actual native document-stage receipts')
 finals=[r for r in receipts if r['label'] in ['final','final-sink']];fkeys={(r['page'],r['document']) for r in finals};demand(fkeys=={(x['page'],x['document']) for x in rs} and len(fkeys)==len(finals) and {r['page'] for r in raw}==set(cdp),'all exact final native current document receipts')
 by={};cache={}
 for r in receipts:
  key=(r['page'],r['document'],r['label']);by[key]=full_native_document(d,base,r,raw,es,rs,prov,case,poisons,cache)
 for pid in set(cdp):
  ff=[r for r in finals if r['page']==pid];frames={r['anchor']['frameId'] for r in ff};demand(len(frames)==1,'one actual main frame object across page navigations');data=reconstruct_native(raw,base,pid,next(iter(frames)));demand(data==cdp[pid] and {str(r['document']) for r in ff}==set(data['main']),'independent raw final main commits and full original CDP roster')
  seen=set()
  for r in ff:
   ids={x['id'] for x in data['allRows'].values() if x['document']==r['document']};demand(ids=={x['requestId'] for x in r['pairs']+r['optionalCDPIcon']} and not ids&seen,'no omitted late native source or overlapping documents');seen|=ids
  demand(seen==set(data['allRows']),'no orphan/foreign CDP network event outside committed observed final document')
 summary={'documents':len(finals),'receipts':len(receipts),'rawEvents':len(raw),'optionalCDPIcons':sum(len(x['optionalCDPIcon']) for x in finals)}
 return by,summary
def native_receipt(d,base,receipt,prov,cdp,rs,case):
 import collections,re
 q=receipt['observed'];key=(receipt['page'],receipt['document']);demand(q['documentId']==receipt['documentId'],'distinct exact current document')
 net=cdp[key[0]];main=net['main'][str(key[1])];demand(receipt['main']==main and main['start']['type']=='Document' and main['start']['request']['url']==base+'/equipment-prototypes/09-12/current/' and receipt['loaderId']==main['start']['loaderId'] and receipt['frameId']==main['start']['frameId'] and net['loaders'][receipt['loaderId']]==key[1],'actual recorded main frame/loader/current document')
 originals={k:v for k,v in net['rows'].items() if v['document']==key[1]};pw=[r for r in rs if (r['page'],r['document'])==key and r['url'] in [base+x for x in NAMED_PATHS]]
 names=sorted(v['path'] for v in q['sources']);demand(names==receipt['namedPaths'] and names in [[],sorted(NAMED_PATHS)] and len(receipt['matched'])==len(originals)==len(pw)==len(names) and receipt['playwright']==pw and len(set(names))==len(names),'independently exact named per-document native multiset')
 def pos(st):return {(u,int(l)-1,int(c)-1) for u,l,c in re.findall(r'(https?://[^\s()]+?):(\d+):(\d+)',st)}
 def frames(st):
  out=set()
  while st:
   out.update((f['url'],f['lineNumber'],f['columnNumber']) for f in st.get('callFrames',[]) if f.get('url'));st=st.get('parent')
  return out
 def typed_pw(r):return [r['url'],'GET',r['resourceType'],r['status'],r['bytes'],r['sha256'],r['bodyFile'],r['contentType'],r['contentLength'],r['contentEncoding'],r['contentRange'],r['location'],r['cacheControl'],[r['conditional'][k] for k in ('if-match','if-none-match','if-modified-since','if-unmodified-since','if-range','range')]]
 used=set();tuples=[];sources={x['path']:x for x in q['sources']}
 for r in receipt['matched']:
  x=r['source'];n=r['native'];e=n['start'];resp=n['response']['response'];path=x['path'];pin=prov['routes'][path];mime=type_rule(path)[0]
  demand(sources[path]==x and n==originals[n['id']] and n['id'] not in used and n['page']==key[0] and n['document']==key[1] and e['loaderId']==receipt['loaderId'] and e['frameId']==receipt['frameId'] and e['request']['method']=='GET' and e['type']=='Fetch' and e['request']['url']==x['url']==base+path and not n.get('redirects') and not n.get('failed') and n['finished']['requestId']==n['response']['requestId']==e['requestId']==n['id'],'actual individual named source native frame/loader/fetch/no redirect or failure')
  used.add(n['id']);overlap={v for v in pos(x['stack']) if v[0]!=base+'/equipment-prototypes/09-12/current/'}&frames(e['initiator'].get('stack',{}));demand({tuple(v) for v in r['overlap']}==overlap and any(v[0]==base+'/equipment-prototypes/09-12/current/session.mjs' for v in overlap),'independent actual native JS initiating source stack')
  h={k.lower():str(v) for k,v in e['request']['headers'].items()};z={k.lower():str(v) for k,v in resp['headers'].items()};demand(r['requestHeaders']==h and r['responseHeaders']==z and not any(k in h for k in CONDITIONAL_FIELDS) and not any(k in z for k in ['content-encoding','content-range','location']) and z['content-type'].lower()==mime and z['content-length']==str(pin['bytes']) and z['cache-control']=='no-store' and resp['url']==base+path and resp['status']==200 and n['response']['type']=='Fetch' and resp['mimeType'].lower()==mime.split(';')[0] and not any(resp.get(k) for k in ['fromDiskCache','fromServiceWorker','fromPrefetchCache']),'actual native independent complete response metadata')
  for a in n.get('requestExtraInfo',[]):demand(a['requestId']==n['id'] and not any(k.lower() in CONDITIONAL_FIELDS for k in a['headers']),'native observed extra request headers')
  for a in n.get('responseExtraInfo',[]):demand(a['requestId']==n['id'] and a['statusCode']==200 and not any(k.lower() in ['content-encoding','content-range','location'] for k in a['headers']),'native observed extra response no hidden conditional')
  want=pin['sha256'];actual=x['sha256']
  demand(actual==want or case=='integrity' and actual==TAMPER_PINS.get(path),'exact source or specific poison hash')
  demand(r['bytes']==x['bytes']==pin['bytes'] and r['sha256']==actual and isinstance(r['cdpBodyBase64'],bool) and r['bodyFile']=='native-bodies/'+actual+'.bin','exact native body identity')
  exact_retained(d,r['bodyFile'],r['bytes'],actual)
  y=x['response'];demand(x['fetchCalls']==x['bodyCalls']==x['qaDigestCalls']==1 and x['sameResponse'] and x['argsLength']==0 and x['nativeArrayBuffer'] and x['bodyUsedAfter'] and y['instance'] and y['url']==base+path and y['status']==200 and y['type']=='basic' and y['ok'] and not y['redirected'] and not y['bodyUsedBefore'] and y['contentType']==mime and y['contentLength']==str(pin['bytes']) and y['contentEncoding'] is None and y['cacheControl']=='no-store','exact one actual original Response/arrayBuffer and separately observed native digest')
  t=[x['requestAt'],y['fetchResolvedAt'],x['bodyCalledAt'],x['nativeResolvedAt'],x['qaDigestAt']];demand(t==sorted(t) and all(math.isfinite(z) for z in t),'actual native ordered source lifecycle')
  if x['returnedSameObject']:demand(x['returnedAt']>=x['qaDigestAt'],'same actual native buffer returned')
  else:demand(receipt['held'] and path==MODULE_PATH and x['originalResultHeld'] and not x['appDigests'],'actual deliberately held original native source buffer')
  demand(len(x['appDigests'])<=1 and all(z['sameBuffer'] and z['delivered'] and z['algorithm']=='SHA-256' and z['hash']==actual and x['returnedAt']<=z['at']<=z['resolvedAt'] for z in x['appDigests']),'actual application digest only of exact delivered native buffer')
  t=[x['url'],'GET','fetch',200,r['bytes'],actual,r['bodyFile'],mime,str(pin['bytes']),None,None,None,'no-store',[None]*6];demand(r['typedTuple']==t,'independently reconstructed native typed CDP tuple');tuples.append(t)
 demand(used==set(originals),'all named native CDP IDs')
 for r in pw:
  typed_receipt(base,r['url'][len(base):],r,prov,case=='integrity');exact_retained(d,r['bodyFile'],r['bytes'],r['sha256'])
 pp=[typed_pw(r) for r in pw];k=lambda r:json.dumps(r,separators=(',',':'));demand(collections.Counter(map(k,tuples))==collections.Counter(map(k,pp)),'independent named PW/CDP exact typed receipt multiset')
 classes=[{'typedTuple':t,'cdpIDs':[r['native']['id'] for r in receipt['matched'] if r['typedTuple']==t],'playwrightIDs':[r['requestId'] for r in pw if typed_pw(r)==t]} for t in sorted(tuples)]
 demand(receipt['typedEquivalentClasses']==classes,'exact independently paired native transport identifiers')
def verify_server_fixtures(base,case,rows,poisons,rs,independent,sink):
 # Independently correlate actual original server stream with native HTTP
 # request/response ExtraInfo, current document and exact browser body bytes.
 def same_native(s,page,document,path):
  candidates=[x for x in rs if (x['page'],x['document'],x['url'])==(page,document,base+path)]
  demand(len(candidates)==1,'exact one real native browser request per fixture document');r=candidates[0]
  native=[v for v in independent[page]['allRows'].values() if v['document']==document and v['start']['request']['url']==base+path]
  demand(len(native)==1,'exact one real native CDP request per fixture document');n=native[0]
  extra={k.lower():str(v) for k,v in n['requestExtraInfo'][0]['headers'].items()}
  demand(s['requestHeaders']==extra and n['response']['hasExtraInfo'] is True and r['status']==s['status']==200 and r['sha256']==s['sha256'] and r['bytes']==s['bytes'] and r['contentType']==s['contentType'] and r['contentLength']==s['contentLength'] and r['cacheControl']==s['cacheControl'],'real native HTTP fixture request headers/body/status/direct stream exact')
 def stream(s):
  demand(s['method']=='GET' and s['status']==200 and s['cacheControl']=='no-store' and s['contentLength']==str(s['bytes']) and s['written']==s['bytes'] and s['finished'] is True and s['scope']=='actual loopback HTTP handler; no Playwright routing or published filesystem mutation' and not any(k in s['requestHeaders'] for k in CONDITIONAL_FIELDS),'actual exact complete local HTTP stream, no conditional or interception')
 if case=='integrity':
  demand(len(rows)==len(poisons)==2 and len({(s['page'],s['document'],s['path']) for s in rows})==2,'two unique designated actual origin streams')
  for t in poisons:
   s=t['serverReceipt'];stream(s);demand(s in rows and t['scope']=='separate explicit unmodified loopback HTTP origin before arming; not a product source request' and s['kind']=='one designated native HTTP poison' and (s['page'],s['document'],s['path'])==(t['page'],t['document'],t['path']) and s['sha256']==t['poisonSHA']==TAMPER_PINS[t['path']] and s['bytes']==t['poisonBytes'] and s['contentType']==type_rule(t['path'])[0] and s['requestHeaders'].get('referer')==base+ENTRY,'one actual designated stream original exact one-byte poison and same document')
   same_native(s,t['page'],t['document'],t['path'])
 elif case in ['early','lifecycle']:
  actual=[x for x in rs if x['url']==base+SINK];demand(len(rows)==len(actual) and len(rows)==(1 if case=='early' else 2),'exact genuine QA sink stream count')
  # Requests are sequential exact fixture navigations. Independently demand
  # the complete native matching request headers/body, without claiming ID equivalence.
  remaining=list(actual)
  for s in rows:
   stream(s);demand(s['path']==SINK and s['kind']=='exact QA-owned native HTTP navigation destination' and (s['bytes'],s['sha256'])==(len(sink),SHA(sink)) and s['contentType']==type_rule(SINK)[0] and 'page' not in s and 'document' not in s,'exact preserved synthetic sink bytes served by genuine HTTP')
   matches=[]
   for r in remaining:
    n=[v for v in independent[r['page']]['allRows'].values() if v['document']==r['document'] and v['start']['request']['url']==base+SINK]
    demand(len(n)==1,'one committed native sink request')
    if {k.lower():str(v) for k,v in n[0]['requestExtraInfo'][0]['headers'].items()}==s['requestHeaders']:matches.append(r)
   demand(bool(matches),'actual matching exact native sink header multiset');r=matches[0];same_native(s,r['page'],r['document'],SINK);remaining.remove(r)
  demand(not remaining,'all native sink streams accounted')
 else:demand(not rows,'no QA-owned HTTP response fixture in ordinary case')
def provenance(d,res,case):
 base=res['url'].split('/equipment-prototypes/')[0];prov=read(d/'provenance.json');routes=prov['routes'];rs=read(d/'responses.json');docs=read(d/'blob-provenance.json');es=read(d/'early-request-lifecycle.json');downloads=read(d/'download-receipts.json');actual=read(d/'verified-provenance.json');named=read(d/'named-source-native-receipts.json');cdp=read(d/'native-cdp-network.json');poisons=read(d/'tamper-origin.json');nativeDocs=read(d/'native-document-receipts.json');bodyReceipts=read(d/'native-cdp-body-receipts.json');demand(not read(d/'pw-frame-faults.json'),'actual native Request.frame unavailable or changed must fail, not inferred');rawCDP=[json.loads(v) for v in (d/'native-cdp-events.jsonl').read_text().splitlines()]
 demand(prov['published']['htmlSHA']!=prov['published']['htmlSourceSHA'] and prov['published']['vendorSHA']!=prov['published']['vendorSourceSHA'],'actual standard transformed not raw')
 for path,pin in ROUTE_PINS.items():
  v=routes[path];demand(v['sourceSHA']==pin[1] and (v['sourceEqual'] and (v['bytes'],v['sha256'])==tuple(pin) if path not in TRANSFORM else not v['sourceEqual'] and v['sha256']!=pin[1]),'exact independently pinned raw source '+path)
 demand(set(routes)==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'},'no arbitrary route allowance');independent_technical_css(d,prov)
 for path,v in routes.items():
  mime,types=type_rule(path);demand(v['contentType']==mime and v['resourceTypes']==types,'truthful exact typed registry')
 expected_sink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case=='early' else b'<p>Independent local QA destination</p>');demand((routes['/qa-lifecycle-sink.html']['bytes'],routes['/qa-lifecycle-sink.html']['sha256'])==(len(expected_sink),SHA(expected_sink)) and prov['tamper']==TAMPER_PINS and set(prov['mandatory'])==set(MANDATORY),'exact mandatory/poison/QA sink route registry')
 for obj in [rs,docs,es,downloads,named,cdp,poisons,nativeDocs,rawCDP,bodyReceipts]:scalar_tree(obj)
 by={};rr={}
 for e in es:by.setdefault(e['id'],[]).append(e)
 for r in rs:
  k=r['requestId'];demand(k not in rr,'duplicate HTTP response');rr[k]=r
 demand(set(rr)==set(by) and all(a['at']<=b['at'] for a,b in zip(es,es[1:])),'native exact request IDs/lifecycle')
 for k,seq in by.items():
  r=rr[k];f=seq[0];demand([e['event'] for e in seq]==['request','response','finished','metadata-read'] and f['method']=='GET' and all(e['url']==r['url'] and e['page']==r['page'] and e['document']==r['document'] and e['resourceType']==r['resourceType'] for e in seq) and seq[1]['status']==r['status']==200,'genuine native response, finished, body sequence')
  demand(seq[-1]['receipt']=={a:b for a,b in r.items() if a not in ['page','url','resourceType','requestId','document']} and not any(x in r for x in ['bodyError','headerError','failure']),'complete exact native body metadata')
  native_pw_frame(r,seq);exact_retained(d,r['bodyFile'],r['bytes'],r['sha256'])
  if r['url'].startswith(base+'/'):typed_receipt(base,r['url'][len(base):],r,prov,case=='integrity')
  else:demand(r['url'].startswith('blob:'+base+'/'),'foreign response')
 independent,roster=independent_document_roster(d,base,rawCDP,nativeDocs,cdp,es,rs,prov,case,poisons);demand(roster==read(d/'verified-native-document-roster.json'),'independent full original native document roster union')
 fixture_rows=read(d/'fixture-server-receipts.json');scalar_tree(fixture_rows);verify_server_fixtures(base,case,fixture_rows,poisons,rs,cdp,expected_sink)

 bodies={(r['page'],r['requestId']):{k:v for k,v in r.items() if k not in ['page','requestId']} for r in bodyReceipts};demand(len(bodies)==len(bodyReceipts),'each actual original native CDP body read once')
 allbody={}
 for r in nativeDocs:
  for b in r['pairs']+r['optionalCDPIcon']:demand(allbody.setdefault((r['page'],b['requestId']),b['actualBody'])==b['actualBody'],'exact observed body read same native identity across stages')
 demand(bodies==allbody,'every incrementally retained actual native body receipt independently bound to current stage')
 finals=[x for x in named if x['label']=='final'];demand(len(finals)==len(docs) and len({(x['page'],x['document'],x['label']) for x in named})==len(named),'all unique actual final and pre-peer named source receipts')
 for rec in named:
  key=(rec['page'],rec['document'],rec['label']);full=[v for v in nativeDocs if (v['page'],v['document'],v['label'])==key];demand(len(full)==1 and rec['nativeDocumentLabel']==full[0]['label'] and rec['cdpPrefix']==full[0]['cdpPrefix'] and rec['eventCount']==full[0]['pwPrefix'],'exact actual prepeer/final named source proof derived from lossless current raw prefix')
  native_receipt(d,base,rec,prov,{rec['page']:independent[key]},rs,case);n=rec['eventCount'];demand(0<n<=len(es),'actual named receipt event prefix');prefix=es[:n]
  for row in rec['playwright']:demand([e['event'] for e in prefix if e['id']==row['requestId']]==['request','response','finished','metadata-read'],'native named receipt observed full body before this exact stage')
  if rec['label'].startswith('before-peer'):
   demand(all(sum(e['event']=='metadata-read' and e['page']==rec['page'] and e['document']==rec['document'] and e['url']==base+path for e in prefix)==1 for path in MANDATORY),'all required actual static and named complete before peer')
 demand({(r['page'],r['document'],r['label']) for r in nativeDocs if r['label']!='final-sink'}=={(r['page'],r['document'],r['label']) for r in named},'all and only declared original source stages, no substituted final/prepeer')
 keys=set();objects={};used=set();matched=[];withheld=[];denied=[]
 for doc in docs:
  key=(doc['page'],doc['navigation']);demand(key not in keys and doc['origin']==base,'actual distinct current document');keys.add(key)
  here=[r for r in rs if (r['page'],r['document'])==key];demand(all(sum(r['url']==base+p for r in here)==1 for p in MANDATORY if p not in NAMED_PATHS),'mandatory actual static exact native routes')
  f=[r for r in finals if (r['page'],r['document'])==key];demand(len(f)==1 and f[0]['documentId']==doc['documentId'],'exact matched final current named source');f=f[0];o=f['observed'];demand(doc['sources']==o['sources'] and doc['boot']==o['boot'],'actual final same source receipt')
  paths=sorted(r['url'][len(base):] for r in here if r['url'] in [base+p for p in NAMED_PATHS])
  if not paths:
   demand(not doc['sources'] and not f['matched'] and (doc['startupAccessorFault'] or doc['denyRead'] and doc['readTrace'] and doc['readTrace'][0]['fault']) and o['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden','actual explicit initial read denial before any named source');denied.append(list(key))
  else:
   demand(paths==sorted(NAMED_PATHS)==f['namedPaths'] and len(f['matched'])==5,'all five exact named source requests')
   designation=[v for v in poisons if (v['page'],v['document'])==key];demand(len(designation)==int(case=='integrity'),'exact named source designation unique per native document')
   for x in doc['sources']:
    expected=TAMPER_PINS[x['path']] if designation and designation[0]['path']==x['path'] else ROUTE_PINS[x['path']][1];demand(x['sha256']==expected,'exact original or one designated source poison in each native current document')
    if case=='integrity':demand(o['raw']==doc['readTrace'][0]['raw'] and o['boot']['leaseRequests']==o['draws']==0 and not o['gl'] and not o['writes'] and o['dom']['visibility']=='hidden' and not o['dom']['modal'],'actual poison native current no mutation/lease/renderer')
    if len(x['appDigests'])!=1:
     demand(doc['boot']['stage']=='source' and x['path']==MODULE_PATH and x['originalResultHeld'] and not x['appDigests'] and doc['boot']['leaseRequests']==0 and o['dom']['visibility']=='hidden' and not o['gl'] and not o['writes'],'withheld actual source before original digest due retirement');withheld.append(list(key))
    else:demand(x['returnedSameObject'] and x['appDigests'][0]['hash']==x['sha256'],'original native source digest exact')
   matched.append({'page':key[0],'navigation':key[1],'documentId':doc['documentId'],'named':paths})
  for o in doc['objects']:
   demand(o['url'].startswith('blob:'+base+'/') and o['origin']==base and o['url'] not in objects and o['size']==o['observedBytes'] and o['revokedAt'] is not None and o['createdAt']<=o['revokedAt'] and '/equipment-prototypes/09-12/current/app.mjs' in o['stack'],'exact same-origin native creation/revoke');objects[o['url']]=(key,o)
   mime={'application/json':'.json','application/octet-stream':'.utf16le'};demand(o['type'] in mime,'only actual native export Blob, NEVER executable source');eligible=[i for i,r in enumerate(downloads) if i not in used and (r['page'],r['navigation'],r['bytes'],r['sha256'])==(*key,o['size'],o['sha256']) and r['name'].endswith(mime[o['type']])];demand(bool(eligible),'actual exact output pairing');used.add(eligible[0])
 for r in rs:
  if r['url'].startswith('blob:'):
   demand(r['url'] in objects,'unregistered native Blob');key,o=objects[r['url']];demand((r['page'],r['document'])==key and (r['bytes'],r['sha256'])==(o['size'],o['sha256']) and r['resourceType']!='script' and r['redirectedFrom']==r['redirectedTo']==[] and r['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and r['contentType']==o['type'] and r['contentEncoding'] is None and r['contentRange'] is None and r['contentLength'] in [None,str(o['size'])] and r['location'] is None,'actual bound non-executable export Blob')
  elif r['url']!=base+'/qa-lifecycle-sink.html':demand((r['page'],r['document']) in keys,'unattached actual native doc')
 demand(used==set(range(len(downloads))) and len(denied)==({'authority':1,'startup':2}.get(case,0)) and len(withheld)==({'early':4,'startup':2}.get(case,0)) and len(named)-len(finals)==({'early':13,'startup':5}.get(case,0)),'every actual download and exact expected denied/withheld/held source document counts')
 for r in downloads:exact_retained(d,r['file'],r['bytes'],r['sha256'])
 mains=[e for e in es if e['event']=='request' and e['mainNavigation']];demand({(x['page'],x['document']) for x in mains if x['url']==base+'/equipment-prototypes/09-12/current/'}==keys and len(mains)==len(keys)+sum(x['url']==base+'/qa-lifecycle-sink.html' for x in mains),'all actual native page current-document navigations')
 if case=='integrity':
  demand(len(docs)==2 and len(matched)==2 and not withheld and not denied and len(poisons)==2 and len({r['page'] for r in poisons})==2 and all(r['document']==1 for r in poisons) and len({(r['page'],r['document']) for r in poisons})==2 and {r['path'] for r in poisons}==set(TAMPER_PINS),'both actual exact native source poison cases')
  for t in poisons:
   path=t['path'];pin=ROUTE_PINS[path];a=exact_retained(d,t['originFile'],t['originalBytes'],t['originalSHA']);b=exact_retained(d,t['poisonFile'],t['poisonBytes'],t['poisonSHA']);h=t['headers'];demand((len(a),SHA(a))==tuple(pin) and b==bytes([a[0]^1])+a[1:] and len(b)==len(a) and SHA(b)==TAMPER_PINS[path] and t['url']==base+path and t['status']==200 and h['content-type']==type_rule(path)[0] and h['cache-control']=='no-store' and h['content-length']==str(len(a)) and not any(k in h for k in ['content-encoding','content-range','location']) and sum(r['url']==base+path and r['sha256']==SHA(b) and (r['page'],r['document'])==(t['page'],t['document']) for r in rs)==1,'actual independent original route response and exact one-byte poison, no source fallback')
 else:demand(not poisons,'no tamper in ordinary case')
 demand(actual['documents']==len(docs) and actual['matchedNamedSources']==matched and actual['withheldBeforeOriginalDigest']==withheld and actual['deniedBeforeSource']==denied and actual['actualNativeRequests']==len(rs),'independent exact provenance union')
 return base,prov,rs,docs
GRAPH_FLAGS={'virtualOnly':True,'abstractDimensionlessMath':True,'documentaryGeometryOnly':True,'linkedToDevice':False,'physicalProcess':False,'physicalControl':False,'physicalMeasurement':False,'calibration':False,'actualMaterial':False}
GRAPH_SOURCE={'model':ROUTE_PINS['/equipment/09-12/cell-fixture.glb'][1],'solver':MODULE_SHA,'archive':ROUTE_PINS['/equipment/09-12/example-boundary.json'][1],'interactions':ROUTE_PINS['/equipment/09-12/vr-station.json'][1],'installed':ROUTE_PINS['/simulations/crystal-palace/working-models/09-12.glb.gz'][1],'installedDecoded':'05775c6a86649c26f5f96edad63463ef980995352eb3e335d796f378cd7347fe'}
NODES=['A','B','C']
def canonical_graph(record):
 r=raw(record);demand(list(r)==['schema','deviceId','source','flags','journal','state'] and r['schema']=='bts.09-12.abstract-slab-journal.v1' and r['deviceId']=='09-12' and r['source']==GRAPH_SOURCE and r['flags']==GRAPH_FLAGS and type(r['journal']) is list and len(r['journal'])<=192,'exact canonical discrete documentary raw')
 s={'bodyId':'BTS-ABSTRACT-RATIO-ABC','phase':'idle','revision':0,'length':1,'area':1,'factor':1,'active':dict.fromkeys(NODES,True)}
 scales={'length':[0,1,2,4],'area':[1,2,4],'factor':[0,1,2,4]}
 for i,e in enumerate(r['journal'],1):
  demand(list(e)==['seq','type','payload'] and e['seq']==i,'exact chronology');t=e['type'];v=e['payload']
  if t=='toggle-symbol':demand(v in NODES,'abstract symbol only');s['active'][v]=not s['active'][v]
  else:demand(t in scales and isinstance(v,str) and v in [str(q) for q in scales[t]] and int(v)!=s[t],'abstract distinct input only');s[t]=int(v)
  s['revision']+=1
 envelope={'schema':'bts.09-12.abstract-slab-journal.v1','deviceId':'09-12','source':GRAPH_SOURCE,'flags':GRAPH_FLAGS,'journal':r['journal'],'state':s};demand(r==envelope and json.dumps(envelope,separators=(',',':'),ensure_ascii=False)==record,'exact canonical reassembled bytes')
 present=[k for k in NODES if s['active'][k]];missing=[k for k in NODES if not s['active'][k]];edges=[list(v) for v in [('A','B'),('B','C')] if all(k in present for k in v)];components={}
 for k in NODES:
  if not s['active'][k]:components[k]=None;continue
  seen={k};todo=[k]
  while todo:
   v=todo.pop()
   for a,b in edges:
    n=b if a==v else a if b==v else None
    if n and n not in seen:seen.add(n);todo.append(n)
  components[k]=sorted(seen)
 return s,{'present':present,'edges':edges,'components':components,'missing':missing,'complete':not missing}
def check_diagnostic(d,s,g):
 den=s['area']*s['factor'];v=math.gcd(s['length'],den);ratio=None if g['missing'] or den==0 else {'numerator':s['length']//v,'denominator':den//v};reason='missing-symbol' if g['missing'] else 'undefined-denominator' if den==0 else None
 demand(d=={'schema':'bts.09-12.abstract-ratio-report.v1','authoritative':False,'bodyId':s['bodyId'],'revision':s['revision'],'inputs':{k:s[k] for k in ['length','area','factor']},'graph':g,'ratio':ratio,'reason':reason,'flags':GRAPH_FLAGS},'independent exact dimensionless mathematical diagnostic only')
def exact_graph(a,expected=None):
 st,g=canonical_graph(a['raw']);check_diagnostic(a['diagnostic'],st,g);m=a['metrics']
 if expected is not None:demand(a['raw']==expected,'exact pinned portable seed raw')
 demand(m['sourceTransformStable'] and not m['physicalAction'] and m['sourceBodyVisible']==(m['mode']!='prior') and m['historyBodyVisible']==(m['mode']=='prior') and a['sourceArchiveVerified'] is True,'same stationary documentary source, no physical action')
 return st,g
def same_identity(a,b):
 demand(all(a['metrics'][k]==b[k] for k in IDENTITIES) and a['metrics']['sourceTransformStable'] and not a['metrics']['physicalAction'],'same exact source node/body identity and full stationary transforms')
def native_capture_activation(c,target,name,before):
 i=c['id'];d=c['down'];probe=c['moveProbe'];a=c['activated'];pair=a['pair'];down=d['event'];got=a['got'];move=a['move']
 demand(d['pending'] is True and down in pair and got in pair and move in pair and pair.index(down)<pair.index(got)<pair.index(move) and down['type']=='pointerdown' and got['type']=='gotpointercapture' and move['type']=='pointermove' and sum(v['type']=='pointerdown' for v in pair)==sum(v['type']=='gotpointercapture' for v in pair)==1 and all(v['trusted'] and v['primary'] and v['pointerType']=='mouse' and v['id']==i and v['targetCanvas'] and v['currentCanvas'] for v in [down,got,move]) and down['primary'] and down['buttons']==1 and down['own'] and move['buttons']==1 and move['own'],'actual trusted native down then established same-ID capture then tiny move, not pending only')
 demand(a['held'] and a['own'] and probe['own'] and 0<math.dist([target['x'],target['y']],[probe['x'],probe['y']])<=1 and 0<math.dist([down['x'],down['y']],[move['x'],move['y']])<=1 and all(h['sourceNode']==name and h['source'] and h['passive'] and not h['authored'] and h['action'] is None for h in [probe['hit'],a['hit']]),'actual same original source nearest/owner through genuine tiny movement')
 demand(all(a[k]==before[k] for k in ['raw','writes','last','status','inspection']) and not any(v['type'] in ['pointercancel','pointerleave','lostpointercapture','pointerup'] for v in pair),'actual no unrelated cancel or state/write/selection during capture acquisition')
def native_document_synthetic(q):
 name='Glass_lip_1';native_ray(q,name);native_capture_activation(q['capture'],q['target'],name,q['before']);c=q['capture'];r=q['documentSynthetic'];a=q['after'];b=q['before'];i=c['id'];pair=[e for e in a['pair'] if e['type'] in ['pointerdown','pointerup']]
 demand(r['before']==r['after'] and r['before']['held'] and r['before']['writable'] and r['before']['lease'] and not r['before']['unknown'] and r['before']['camera'] is not None and r['before']['raw']==b['raw'] and r['before']['writes']==b['writes'] and r['before']['last']==b['last'] and r['before']['status']==b['status'] and r['before']['inspection']==b['inspection'] and r['before']['metrics']==b['metrics'],'actual unchanged camera/capture/body/authority/raw/input across direct document-target synthetic events')
 demand([e['type'] for e in r['events']]==['pointermove','pointerup'] and [e['buttons'] for e in r['events']]==[1,0] and all(not e['isTrusted'] and e['id']==i and e['targetDocument'] and e['currentDocument'] and math.dist([e['x'],e['y']],[c['moveProbe']['x'],c['moveProbe']['y']])>4 for e in r['events']) and q['errorsBefore']==q['errorsAfter']==0,'actual distinctly untrusted same-active-ID ownerDocument events, no native error')
 demand(all(e['id']==i for e in pair) and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=1 and a['last']['sourceNode']==name and a['last']!=b['last'],'subsequent genuine up still makes correct distinct passive inspection')
def native_lost_authority(c,b,a,target):
 phases=['beforeDown','established','lostBeforeUp','afterUp'];labels=['before-down','established','lost-before-up','after-up'];rows=c['authority'];demand(set(rows)==set(phases),'four distinct native lock authority phases')
 anchor=rows[phases[0]];i=c['id'];pair=a['pair'];seq=[v for v in pair if v['type'] in ['pointerdown','gotpointercapture','lostpointercapture','pointerup']]
 for k,label in zip(phases,labels):
  q=rows[k];before=q['before'];locks=q['locks'];dom=before['dom']
  demand(q['phase']==label and isinstance(q['documentId'],str) and len(q['documentId'])==36 and q['documentId']==anchor['documentId'] and q['page']==anchor['page'] and q['document']==anchor['document']==1 and q['url']==anchor['url']==q['origin']+'/equipment-prototypes/09-12/current/' and q['origin']==anchor['origin'] and q['origin'].startswith('http://127.0.0.1:') and q['top'] is True and q['canvasConnected'] is True and q['lockManager'] is True and '[native code]' in q['nativeQuery'],'same exact actual current top document and unpatched native LockManager query')
  demand(q['writable'] is True and q['lease'] is True and q['unknown'] is False and q['metrics']==b['metrics'] and q['last']==b['last'] and q['own'] is True and q['hit']['sourceNode']=='Bench_base' and q['hit']['origin']=='original-documentary-source' and q['hit']['source'] is True and q['hit']['passive'] is True and q['hit']['authored'] is False and q['hit']['action'] is None,'current exact writer/lease/known/source ray and geometry at all native phases')
  demand(before==q['preQuery']==q['postQuery'] and q['preQueryReads']==q['postQueryReads'] and before['status']==b['status'] and before['inspection']==b['inspection'] and before['raw']==b['raw'] and before['writes']==b['writes'] and dom['visibility']=='visible' and dom['unknown'] is False and dom['authority']=='Exclusive writer lease' and dom['exportDisabled'] is False and dom['modal'] is False,'passive query and current authority DOM unchanged: no own write, input or underlying draw')
  demand(locks==anchor['locks'] and not locks['pending'] and len(locks['held'])==1 and locks['held'][0]['name']=='bts.instrument.09-12.current.v1' and locks['held'][0]['mode']=='exclusive' and isinstance(locks['held'][0]['clientId'],str) and bool(locks['held'][0]['clientId']),'exact same native exclusive lock name/client with zero pending')
  demand(q['pointerId']==(None if k=='beforeDown' else i) and q['capture'] is (None if k=='beforeDown' else k=='established'),'same actual capture identity at four phases')
 expected=[(v['x'],v['y']) for v in [target,c['activated']['move'],target,target]];demand(all((rows[k]['x'],rows[k]['y'])==xy for k,xy in zip(phases,expected)),'four actual native nearest source ray coordinates correspond to exact native down/move/return')
 ts=[rows[k]['at'] for k in phases];demand(all(math.isfinite(x) for x in ts) and ts[0]<=seq[0]['at']<=seq[1]['at']<=ts[1]<=seq[2]['at']<=ts[2]<=seq[3]['at']<=ts[3] and all(x<y for x,y in zip(ts,ts[1:])),'native four-phase authority chronological bracket around genuine input')
 cs=[rows[k]['before']['canvasEvents'] for k in phases];demand(all(x<y for x,y in zip(cs,cs[1:])) and cs[0]>=b['canvasEvents'] and cs[3]>=b['canvasEvents']+len(pair),'actual native input counters increase only across distinct genuine phases')
def native_lost_capture(r):
 c=r['extra'];target=r['target'];b=r['before'];a=r['after'];i=c['id'];native_capture_activation(c,target,'Bench_base',b);l=c['beforeUp'];pair=a['pair'];seq=[v for v in pair if v['type'] in ['pointerdown','gotpointercapture','lostpointercapture','pointerup']]
 demand([v['type'] for v in seq]==['pointerdown','gotpointercapture','lostpointercapture','pointerup'] and all(v['trusted'] and v['id']==i and v['targetCanvas'] and v['currentCanvas'] for v in seq) and seq[0]==c['down']['event'] and seq[1]==c['activated']['got'] and seq[2]==l['lost'] and seq[2] in l['pair'] and l['pair']==pair[:len(l['pair'])] and not any(v['type']=='pointerup' for v in l['pair']) and c['wasHeld'] and not c['heldAfterRelease'] and not l['held'],'actual established got then native release and observed trusted lost before actual native up, exact raw event chronology')
 demand(l['own'] and l['hit']['sourceNode']=='Bench_base' and l['hit']['source'] and l['hit']['passive'] and l['hit']['action'] is None and all(l[k]==b[k] for k in ['raw','writes','last','status','inspection']) and all(v['own'] and v['id']==i and math.dist([seq[0]['x'],seq[0]['y']],[v['x'],v['y']])<=1 for v in pair if v['type']=='pointermove' and v['buttons']==1) and not any(v['type'] in ['pointercancel','pointerleave'] for v in pair),'genuine tiny bounded movement; actual no unrelated drag/leave/cancel or selection')
 demand(b['last']['sourceNode']=='Glass_lip_1' and a['last']==b['last'] and a['metrics']==b['metrics'] and a['own'] and a['hit']['sourceNode']=='Bench_base' and a['hit']['source'] and a['hit']['passive'] and a['hit']['action'] is None,'prior distinct inspection remains unchanged after capture loss, same original nearest source and stationary geometry')
 native_lost_authority(c,b,a,target)
def native_ray(q,name,kind='mouse'):
 h=q['target'];a=q['after'];b=q['before'];pair=[e for e in a['pair'] if e['type'] in ['pointerdown','pointerup']];demand(len(h['samples'])==9 and abs(h['dx'])<=4 and abs(h['dy'])<=4 and all(z['own'] and z['hit']['action'] is None and z['hit']['source'] and not z['hit']['authored'] and z['hit']['passive'] and z['hit']['sourceNode']==name and z['hit']['origin']=='original-documentary-source' for z in h['samples']),'native robust nearest passive source rays')
 demand([x['type'] for x in pair]==['pointerdown','pointerup'] and all(x['trusted'] and x['primary'] and x['button']==0 and x['targetCanvas'] and x['currentCanvas'] and x['own'] and x['pointerType']==kind for x in pair) and [x['buttons'] for x in pair]==[1,0] and pair[0]['id']==pair[1]['id'] and math.dist([pair[0]['x'],pair[0]['y']],[pair[1]['x'],pair[1]['y']])<=4,'actual genuine primary pair, exact canvas source owner and native type')
 demand(a['own'] and a['hit']['sourceNode']==name and a['hit']['action'] is None and a['last']['type']=='inspect' and a['last']['sourceNode']==name and a['last']['action'] is None and a['last']['source'] and a['metrics']==b['metrics'] and a['raw']==b['raw'] and a['writes']==b['writes'] and a['inspection']==a['last']['name'] and a['status'].startswith('Trusted native pointer · passive surface:'),'actual passive documentary name no change or write')
def validate(root,run,revision):
 metrics=pairs=charts=0;allimages=set();summary={};worker_receipts=[];publication=None
 for case in EXPECTED:
  p=root/f'abstractcell-v5-{case}';demand(p.is_dir(),'missing actual case '+case);rec=read(p/'runner.json');res=read(p/'browser/case-result.json');d=p/'browser'
  demand((rec['run'],rec['attempt'],rec['sha'],rec['case'],rec['job'])==(run,'1',revision,case,'capture') and rec['runnerName'] and 'trackingID' in rec,'exact natural current-run hosted job receipt');worker_receipts.append(rec)
  demand(res['case']==case and res['revision']==revision and res['pass'] and not res['rawSourceOnly'] and not res['actualHardware'] and not res['actualProcess'] and not res['physicalQuest'],'actual standard-dist bounded case successful')
  if case!='integrity':demand(res['rendererReceipts'] and all('WebGL 2.0' in x['version'] and x['renderer'] for x in res['rendererReceipts']),'native actual WebGL2')
  local=read(p/'actual-http-selftest.json');rows=local['actualLoopbackHTTP'];demand(len(rows)==24 and {r['path'] for r in rows}==set(ROUTE_PINS)|{'/qa-lifecycle-sink.html'} and local['scope']=='actual local raw pinned source HTTP server test, no browser or production dist claim','actual separate raw HTTP typed server fixture')
  for r in rows:
   path=r['path'];mime,_=type_rule(path);want=ROUTE_PINS[path] if path in ROUTE_PINS else [len(b'<!doctype html><title>Local QA navigation destination</title>'),SHA(b'<!doctype html><title>Local QA navigation destination</title>')];demand((r['bytes'],r['sha256'])==tuple(want) and r['contentType']==mime and r['contentLength']==str(want[0]) and r['actualLocalHTTP'],'actual original direct local response typed exact bytes without browser')
  fixture_tests=local['nativeFixtureHTTP'];demand([x['case'] for x in fixture_tests]==['integrity','lifecycle','early'] and all(x['actualLocalHTTP'] for x in fixture_tests),'actual separate loopback server fixture test case roster')
  for ft in fixture_tests:
   streams=ft['streams'];case_id=ft['case'];demand(len(streams)==(1 if case_id=='early' else 2),'exact actual local fixture streams')
   for stream in streams:
    path=stream['path'];rawsink=b'<!doctype html><title>Local QA navigation destination</title>'+ (b'' if case_id=='early' else b'<p>Independent local QA destination</p>')
    want=(ROUTE_PINS[path][0],TAMPER_PINS[path]) if case_id=='integrity' else (len(rawsink),SHA(rawsink));demand((stream['bytes'],stream['sha256'])==want and stream['written']==want[0] and stream['finished'] is True and stream['contentLength']==str(want[0]) and stream['contentType']==type_rule(path)[0] and stream['status']==200 and stream['cacheControl']=='no-store' and stream['method']=='GET' and not any(k in stream['requestHeaders'] for k in CONDITIONAL_FIELDS),'actual local independently pinned fixture body/header/stream, not native browser')
   if case_id=='integrity':demand({x['path'] for x in streams}==set(TAMPER_PINS) and len({x['page'] for x in streams})==2 and all(x['document']==1 and x['kind']=='one designated native HTTP poison' for x in streams),'exact two separate local fixture designations')
   else:demand(all(x['path']==SINK and x['kind']=='exact QA-owned native HTTP navigation destination' for x in streams),'exact local fixture sink variant')
  o=local['orbitRaw'];demand((o['bytes'],o['sha256'])==ORBIT_RAW and o['leadingBytes']==[239,187,191] and o['contentType']=='text/javascript; charset=utf-8' and o['contentLength']==str(ORBIT_RAW[0]) and o['cacheControl']=='no-store' and o['contentEncoding'] is None and o['conditional']==dict.fromkeys(CONDITIONAL_FIELDS) and o['url']==o['requestedURL'] and o['url'].endswith(ORBIT) and o['location'] is None and o['status']==200,'actual separate raw original OrbitControls counterpart verified at fixture, not new browser evidence')
  groups=read(d/'groups.json');scalar_tree(groups);g=check_groups(case,groups);demand(res['groups']==EXPECTED[case] and not read(d/'page-errors.json'),'no actual page errors/missing groups');images(groups,d,allimages)
  base,prov,responses,docs=provenance(d,res,case);demand(publication is None or publication==prov['published'],'same exact standard build publisher evidence');publication=prov['published']
  console=read(d/'console.json');demand(not [x for x in console if x['type'] in ['error','warning'] and not(case=='integrity' and x['type']=='error' and 'digest mismatch' in x['text'].lower()) and not(case=='gl' and ('context lost' in x['text'].lower() or 'context restored' in x['text'].lower()) and 'delete' not in x['text'].lower())],'unexpected actual warning/error')
  for runtime in ['node22','node24']:
   z=read(p/f'{runtime}-seeds.json');rr=[json.loads(x) for x in z['canonical'].splitlines()];demand(z['canonicalSha256']==CANONICAL and SHA(z['canonical'].encode())==CANONICAL and len(z['canonical'].encode())==28004 and len(rr)==14 and z['records']=={r['name']:{'raw':r['raw'],'sha256':r['sha256']} for r in rr} and all(SHA(r['raw'].encode())==r['sha256'] for r in rr),'exact dual 14 portable canonical')
   log=(p/f'{runtime}-tests.log').read_text();demand('# tests 102' in log and '# pass 102' in log and '# fail 0' in log and 'each native response, body and digest boundary in exact verified helper retires before subsequent task' in log and 'actual passive-pointer pairing refuses wrong primary/button/mixed buttons/ownership/type/id/bounds and stale context' in log and 'public getters and final attached renderer cannot reveal internally owned pre-completion session' in log and 'exact pinned ownerDocument synthetic active-id move/up bypassed canvas-only gate' in log and 'actual import refusal remains explicit after exact refresh: damaged' in log and 'exact station-instance wrapped OrbitControls connect/disconnect and trusted native cancel' in log,'exact dual source tests')
  demand((p/'node22-seeds.json').read_bytes()==(p/'node24-seeds.json').read_bytes(),'dual exact full seeds')
  seeds=read(p/'node22-seeds.json')['records']
  if case=='normal':
   a=g['initial-documentary-and-abstract']['audit'];exact_graph(a,seeds['initial']['raw']);ident=a['metrics'];demand(not a['writes'],'initial untouched source')
   for name in ['Bench_base','Vessel_seat','Glass_vessel_shell','Glass_lip_1','Handle_lift','Socket_WE','Socket_RE','Socket_CE']:
    z=g['passive-original-'+name];native_ray(z['ray'],name);exact_graph(z['audit'],seeds['initial']['raw']);same_identity(z['audit'],ident);demand(not z['audit']['writes'],'passive no write')
   z=g['exclusive-documentary-comparison'];demand([v['metrics']['mode'] for v in z['rows']]==['source','prior','refined'],'actual three documentary comparators')
   for a in z['rows']:exact_graph(a,seeds['initial']['raw']);same_identity(a,ident);demand(not a['writes'] and a['dom']['caseDisabled']==(a['metrics']['mode']!='refined'),'exclusive comparative no mutation')
   before=seeds['initial']['raw']
   for i,(event,value) in enumerate([('length','4'),('area','2'),('factor','4'),('toggle-symbol','B'),('toggle-symbol','B')],1):
    z=g[f'abstract-{event}-{value}-{i}'];a=z['audit'];exact_graph(a);same_identity(a,ident);demand(z['before']==before and raw(a['raw'])['journal']==raw(before)['journal']+[{'seq':i,'type':event,'payload':value}] and len(a['writes'])==i and any(e['isTrusted'] and e['type']=='click' and e['act']==event for e in a['events']),'actual separate abstract input one journal event');before=a['raw']
   z=g['abstract-export-canonical-reload'];a=z['audit'];exact_graph(a,before);b=(d/'downloads/canonical.json').read_bytes();q=(d/'downloads/abstract-ratio.json').read_bytes();demand(b.decode()==a['raw'] and SHA(b)==z['rawSHA'] and SHA(q)==z['reportSHA'] and json.loads(q)==a['diagnostic'] and not a['writes'] and z['oldDocument']!=z['newDocument'],'actual exact raw reload separate dimensionless report')
  if case=='math':
   for seed in seeds:
    a=g['exact-canonical-'+seed]['audit'];exact_graph(a,seeds[seed]['raw']);demand(not a['writes'],'exact loaded fixture without mutation')
   for seed in ['mixedRatio','zeroDenominator','zeroNumerator']:
    x=g['exact-abstract-report-'+seed];a=x['audit'];exact_graph(a,seeds[seed]['raw']);b=(d/f'downloads/{seed}-abstract-report.json').read_bytes();demand(SHA(b)==x['reportSHA'] and json.loads(b)==a['diagnostic'] and not a['writes'],'actual independent distinct zero/null exact ratio report')
   x=g['canonical-capacity-refusal'];a=x['audit'];exact_graph(a,seeds['capacity']['raw']);demand(x['before']==a['raw'] and len(raw(a['raw'])['journal'])==192 and not a['writes'] and a['dom']['caseDisabled'],'actual capacity refuses inputs, no write')
  if case=='pointer':
   for kind in ['mouse','touch','pen']:native_ray(g['genuine-primary-'+kind]['ray'],'Bench_base',kind)
   for kind in ['right-button','mixed-buttons','drag-out-back','covered-target','synthetic-pair','lost-capture']:
    r=g['negative-pointer-'+kind]['receipt'];a=r['after'];b=r['before'];demand(a['raw']==b['raw'] and a['writes']==b['writes'] and a['last']==b['last'] and a['status']==b['status'] and a['inspection']==b['inspection'],'actual negative no input or mutation')
    pair=a['pair']
    if kind=='synthetic-pair':
     demand(any(x['type']=='pointerup' for x in pair) and all(not x['trusted'] and x['id']==123 for x in pair if x['type'] in ['pointerdown','pointerup']),'actual original malformed synthetic123 pair refused')
     native_document_synthetic(r['activeDocumentSynthetic']);demand(read(d/'active-document-synthetic-actual.json')==r['activeDocumentSynthetic'] and read(d/'pointer-negative-synthetic-pair.json')==r,'complete exact native and synthetic subreceipt retained')
    elif kind=='covered-target':demand(r['extra']['own'] and any(x['type']=='pointerup' and x['isTrusted'] and x['id']=='qa-pointer-cover' for x in a['events']) and not any(x['type']=='pointerdown' for x in pair),'actual native overlay not canvas')
    else:
     demand(any(x['type']=='pointerdown' and x['trusted'] for x in pair) and any(x['type']=='pointerup' and x['trusted'] for x in pair),'actual native negative pair')
     if kind=='right-button':demand(any(x['button']==2 for x in pair),'actual wrong button')
     if kind=='mixed-buttons':demand(any(x['buttons'] not in [0,1] for x in pair),'actual mixed buttons')
     if kind=='lost-capture':
      native_lost_capture(r);extra=r['extra'];anchor=extra['authority']['beforeDown'];own=[doc for doc in docs if doc['documentId']==anchor['documentId'] and doc['page']==anchor['page'] and doc['navigation']==anchor['document']];demand(len(own)==1 and anchor['page']=='page-4' and anchor['origin']==base and anchor['before']['raw']==seeds['mixedRatio']['raw'],'unique actual current native document and exact prior seed bound to authority receipt');pre={**extra,'authority':{k:v for k,v in extra['authority'].items() if k!='afterUp'}};demand(read(d/'pointer-lost-capture-before-up.json')==pre and read(d/'pointer-negative-lost-capture.json')==r,'exact pre-up and full actual lost-capture receipts retained')
      for q in extra['authority'].values():demand(read(d/('pointer-lost-authority-'+q['phase']+'.json'))==q,'exact independent per-phase actual native authority receipt retained')
     if kind=='drag-out-back':demand(any(x['type']=='pointermove' and math.dist([x['x'],x['y']],[r['target']['x'],r['target']['y']])>4 for x in pair),'actual drag no passive selection')
  if case=='shared':
   h=g[EXPECTED[case][0]]['row'];s=g[EXPECTED[case][1]]['row'];demand('renderer.render(...last)' in h['src'] and 'renderer.render(...last)' in s['src'],'exact actual publisher callback')
   demand(h['after']['draws']>h['before']['draws'] and h['after']['reads']==h['before']['reads']+1 and h['after']['raw']==h['before']['raw'] and h['after']['writes']==h['before']['writes'],'healthy native draw')
   demand(s['peer']['distinct'] and s['peer']['before']!=s['peer']['after'] and s['peer']['after']==s['before']['raw']==s['after']['raw'] and s['before']['draws']==s['after']['draws'] and s['after']['reads']==s['before']['reads']+1 and s['before']['writes']==s['after']['writes'] and s['before']['storageEvents']==s['after']['storageEvents'],'actual controlled stale shared callback no draw/read/write race')
   z=s['after']['dom'];demand(z['visibility']=='hidden' and z['panelChildren']==z['networkChildren']==0 and z['exportDisabled'],'immediate actual hidden before own getter');neutral(g[EXPECTED[case][1]]['audit']);demand(not any(x['name']=='bts.instrument.09-12.current.v1' for x in g[EXPECTED[case][1]]['locks']['held']),'actual released writer')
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
     z=f['refusalStatus'];changes=[x for x in f['events'] if x['type']=='change' and x['id']=='file-session'];demand(type(z['start']) is int and z['start']>=0 and len(changes)==1 and z['events'] and z['events'][-1]['text']==z['text'] and z['text'].startswith('Import refused:') and changes[0]['at']<=z['events'][-1]['at']<=z['at'] and all(math.isfinite(x['at']) for x in z['events']) and all(x['at']<=y['at'] for x,y in zip(z['events'],z['events'][1:])),'actual new MutationObserver refusal persists in DOM before public audit, after actual input/change')
     number=pathlib.Path(f['fixture']).name.split('-')[0];demand(read(d/'native-inputs'/('refusal-status-'+number+'.json'))==z,'exact independently retained actual explicit refusal receipt')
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
   stage=g['actual-native-lock-offered-delayed']['stage'];demand(stage['events'][0]['kind']=='native-offer-before-app' and stage['events'][0]['mode']=='exclusive' and not stage['writer'] and not stage['lease'] and any(x['name']=='bts.instrument.09-12.current.v1' for x in stage['locks']['held']),'actual issued native pending exclusive offer')
   for name in ['genuine-pagehide-established-writer','genuine-pagehide-delayed-native-offer']:
    x=g[name];r=x['receipt'];q=x['successor'];demand(r['trusted'] and r['current'] and r['target'] in ['window','document'] and r['unknown'] and not r['lease'] and not r['writable'] and not r['writes'] and r['dom']['visibility']=='hidden' and r['dom']['panelChildren']==r['dom']['networkChildren']==0,'genuine native page departure')
    demand(q['raw']==r['raw'] and q['offer']=={'name':'bts.instrument.09-12.current.v1','mode':'exclusive'} and not any(x['name']=='bts.instrument.09-12.current.v1' for x in q['after']['held']),'actual successor released lock and raw exact')
    late=q['lateAppEvents'];c=x['classification']
    if name.endswith('delayed-native-offer'):
     demand(late and late[0]==r['lockEvents'][0]==stage['events'][0] and all(v['raw']==r['raw'] and v['writes']==0 and v['name']=='bts.instrument.09-12.current.v1' and v['mode']=='exclusive' for v in late),'actual native offer receipt exact raw')
     if len(late)==1:demand(c=='native offer observed; old app callback delivery not observed; no cancellation claim','absent actual old callback observation must not be called canceled')
     else:demand([v['kind'] for v in late]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and late[0]['at']<=late[1]['at']<=late[2]['at'] and late[1]['pagehideObserved'] and late[2]['pagehideObserved'] and not late[-1]['writable'] and not late[-1]['lease'] and late[-1]['unknown'] and c=='actual old app callback delivery and return observed after trusted pagehide; successor proves native lock released','actual late delivery and return after pagehide plus successor release')
    else:demand(late is None and c=='not applicable; established writer','established writer not delayed native case')
  if case=='early':
   early_network_gate(d,base,responses,docs,g,prov,read(p/'node22-seeds.json')['records']['mixedRatio']['raw'])
   for stage in ['source','font-load','font-ready']:
    for kind in ['roundtrip','clear','clear-then-restore','inert']:
     x=g[f'early-{stage}-{kind}'];early_receipt(x,stage,kind)
     if stage=='source':
      independent_source_body(x['peer']['before']['boot'],base,False);independent_source_body(x['peer']['afterPeer']['boot'],base,False)
      for z in x['rows']:independent_source_body(z['event']['before']['boot'],base,False);independent_source_body(z['after']['boot'],base,False)
      if kind=='inert':
       for z in x['peer']['inertStages']:
        for t in [z['action']['before'],z['action']['afterAction'],z['observed']['after']]:independent_source_body(t['boot'],base,False)
      independent_source_body(x['passive']['boot'],base,True,int(kind=='inert'))
      own=next(z for z in docs if z['documentId']==x['peer']['documentId']);independent_source_body(own['boot'],base,True,int(kind=='inert'))
     demand(read(d/f'early-{stage}-{kind}-events.json')==x['rows'],'actual preassertion native event rows preserved')
     if kind=='inert':
      r=x['peer'];demand(read(d/f'early-{stage}-inert-stages.json')==r['inertStages'],'exact staged native action and observed records')
      for q in r['inertStages']:
       name=q['action']['name'];demand(read(d/f'early-{stage}-inert-{name}-action.json')==q['action'] and read(d/f'early-{stage}-inert-{name}-observed.json')==q['observed'],'exact native stage action/observation saved before assertion')
      allrows=read(d/f'early-{stage}-inert-all-before-assert.json');demand(allrows['rows']==x['rows'] and allrows['readback']==r['readback'],'native readback and all three prior rows')
     if kind!='inert':
      early_cover(d,x['passive'])
   x=g['early-genuine-pagehide'];r=x['receipt'];q=x['successor'];key='bts.instrument.09-12.current.v1';independent_source_body(r['boot'],base,False);own=next(z for z in docs if z['documentId']==r['documentId']);independent_source_body(own['boot'],base,False);demand(r['trusted'] and r['synthetic'] and r['target'] in ['window','document'] and r['current'] and r['raw']==q['raw'] and r['reads']>0 and r['draws']==r['boot']['leaseRequests']==0 and not r['writes'] and not r['gl'] and r['dom']['visibility']=='hidden' and 'Page departed' in r['dom']['authority'] and q['offer']=={'name':key,'mode':'exclusive'} and not any(v['name']==key for v in q['after']['held']) and 'not observed' in x['classification'],'actual native early departure and successor, no inferred cancellation')
  if case=='startup':
   early_network_gate(d,base,responses,docs,g,prov,seeds['mixedRatio']['raw'])
   for kind in ['accessor-denied','raw-read-denied']:
    x=g['startup-'+kind];q=x['passive'];neutral(x['audit']);demand(q['raw']==seeds['mixedRatio']['raw'] and not q['sources'] and q['reads']==(0 if kind=='accessor-denied' else 1) and q['boot']['leaseRequests']==q['draws']==0 and not q['writes'] and not q['gl'] and not any(x['name']=='bts.instrument.09-12.current.v1' for x in q['locks']['held']),'actual initial denied before named sources/lease')
    if kind=='accessor-denied':demand(q['startupAccessorFault']['configured'] and q['startupAccessorFault']['probe']['name']=='SecurityError','actual controlled native accessor fault')
    else:demand(len(q['readTrace'])==1 and q['readTrace'][0]['fault'],'actual initial denied read')
   for stage,kind in [('source','silent-change'),('font-load','silent-change'),('font-ready','silent-change'),('source','read-denied')]:
    x=g['startup-'+stage+'-'+kind];r=x['peer'];q=x['after'];neutral(x['audit']);t=seeds['missingB']['raw'] if kind=='silent-change' else seeds['mixedRatio']['raw'];k=r['before'];trace=q['readTrace'][k['trace']:]
    demand(k['events']==r['afterPeer']['events'] and k['reads']==r['afterPeer']['reads'] and k['writes']==r['afterPeer']['writes']==0 and r['afterPeer']['raw']==q['raw']==t and len(trace)==1 and trace[0]['events']==k['events'] and trace[0]['raw']==t and trace[0]['fault']==(kind=='read-denied') and q['reads']==k['reads']+1 and not q['writes'] and q['boot']['leaseRequests']==q['draws']==0 and not q['gl'] and not any(x['name']=='bts.instrument.09-12.current.v1' for x in q['locks']['held']) and q['dom']['visibility']=='hidden' and q['dom']['panelChildren']==q['dom']['networkChildren']==0 and q['dom']['exportDisabled'],'actual own post-await read before queued event, no adoption/reveal')
    if kind=='silent-change':demand(r['peer']['distinct'] and r['peer']['before']==seeds['mixedRatio']['raw'] and r['peer']['after']==t,'actual distinct peer readback')
    else:demand(r['peer'] is None,'actual controlled read denial, no peer')
    if stage=='source':independent_source_body(q['boot'],base,True)
   x=g['startup-deferred-native-lease-drift'];q=x['after'];r=x['peer'];b=x['before'];pr=x['peerReady'];demand(pr['connected'] and pr['distinct'] and pr['sameOrigin'] and pr['origin']==pr['ownOrigin']==base and pr['url']=='about:blank' and pr['raw']==b['raw']==r['before']['raw']==r['peer']['before']==seeds['mixedRatio']['raw'] and not pr['writes'] and pr['documentId']==b['documentId'] and pr['offer']==b['leaseEvents'] and len(pr['offer'])==1 and pr['offer'][0]['kind']=='native-offer-before-app' and pr['reads']==b['reads']==r['before']['reads']==r['afterPeer']['reads'] and math.isfinite(pr['at']) and pr['offer'][0]['at']<=pr['at']<=r['peer']['at'] and read(d/'startup-native-lease-peer-ready.json')==pr,'actual distinct same-origin peer document ready and exact prior raw before named native receipt/lease release, no own write')
   pre=x['preReceipt'];named=[v for v in read(d/'named-source-native-receipts.json') if v['label']=='before-peer-native-lease' and v['documentId']==pr['documentId']];demand(len(named)==1 and named[0]==pre and pre['namedPaths']==sorted(NAMED_PATHS) and pre['observed']['raw']==pr['raw'] and pre['observed']['reads']==pr['reads'] and pre['observed']['writes']==pr['writes'] and pre['observed']['draws']==0 and pre['observed']['gl'] and pre['observed']['boot']['leaseRequests']==1 and pre['observed']['dom']['visibility']=='hidden','actual full current named native source receipt retained after distinct peer ready and before real action/release')
   trace=q['readTrace'][r['before']['trace']:];neutral(x['audit']);demand(b['gl'] and b['draws']==0 and b['boot']['leaseRequests']==1 and b['dom']['visibility']=='hidden' and r['peer']['distinct'] and q['raw']==r['peer']['after']==seeds['missingB']['raw'] and trace and trace[0]['events']==r['before']['events'] and trace[0]['raw']==q['raw'] and not trace[0]['fault'] and [v['kind'] for v in q['leaseEvents']]==['native-offer-before-app','native-offer-delivered-to-app','app-callback-returned'] and not q['leaseEvents'][-1]['writable'] and not q['leaseEvents'][-1]['lease'] and q['leaseEvents'][-1]['unknown'] and not any(v['name']=='bts.instrument.09-12.current.v1' for v in q['locks']['held']) and not q['writes'] and not q['draws'],'actual delayed native offer cannot adopt drift')
   x=g['startup-null-healthy-no-write'];q=x['passive'];a=x['audit'];demand(q['raw'] is None and not q['writes'] and a['writable'] and a['lease'] and not a['unknown'] and a['diagnostic']['ratio']=={'numerator':1,'denominator':1},'actual absent initial raw stays absent')
  if case=='gl':
   z=g['synthetic-gl-refused'];demand(z['images'][0]['sha256']==z['images'][1]['sha256'] and z['audit']['writable'] and z['audit']['lease'] and not z['audit']['writes'],'actual synthetic GL no change')
   for name in EXPECTED[case][1:]:
    x=g[name];l=x['lost'];e=x['end'];demand(any(z['type']=='webglcontextlost' and z['isTrusted'] and z['nativeLost'] for z in l['events']) and any(z['type']=='webglcontextrestored' and z['isTrusted'] and z['nativeLost'] is False for z in e['events']),'actual native genuine GL loss and restore')
    demand(not l['writable'] and l['scene'] is None and l['metrics'] is None and l['dom']['visibility']=='hidden' and l['dom']['panelChildren']==l['dom']['networkChildren']==0 and l['raw']==x['receipt']['raw']==x['initial'] and not l['writes'] and not e['writes'] and l['checkpoint']=={'phase':'idle','revision':raw(x['initial'])['state']['revision']},'actual native loss no fake state/hold')
    if name=='native-gl-healthy':
     demand(e['raw']==x['initial'] and e['lease'] and e['writable'] and x['reentry'] is None,'same exact raw after native restore');exact_graph(e,seeds['mixedRatio']['raw']);same_identity(e,x['identity'])
     z=x['afterRestore'];native_ray(z['ray'],'Bench_base');exact_graph(z['passive'],e['raw']);same_identity(z['passive'],x['identity']);a=z['abstract'];exact_graph(a);same_identity(a,x['identity']);demand(z['before']==e['raw'] and raw(a['raw'])['journal']==raw(e['raw'])['journal']+[{'seq':len(raw(e['raw'])['journal'])+1,'type':'toggle-symbol','payload':'B'}] and len(a['writes'])==1 and a['diagnostic']['ratio'] is None,'actual passive restored source and separate abstract new event')
    else:
     demand(x['afterRestore'] is None,'denied or peer restore no action');target=x['initial'] if name=='native-gl-read-denied-restore' else x['peer']['after'];demand(e['raw']==target and (name!='native-gl-peer-restore' or x['peer']['distinct']),'exact raw after denied/peer restore');neutral(e);q=x['reentry'];a=q['audit'];demand(q['oldDocument']!=q['newDocument'] and a['raw']==target and a['lease'] and a['writable'] and not a['writes'] and a['dom']['visibility']=='visible','new native doc exact current raw')
  if case in ['broad','macros']:
   for group in groups:
    n,q=match(group);metrics+=n;pairs+=q
    for row in group['rows']:
     l,t,r,b=row['rect'];ol,ot,orr,ob=row['operator'];demand(0<=l<r<=row['viewport'][0] and 0<=t<b<=row['viewport'][1] and (r<=ol or orr<=l or b<=ot or ob<=t) and r-l==1600 and b-t==1200 and len(row['hits'])==9,'actual metric native no adjacent overlay')
     ss=row['scene'];m=row['metrics'];demand(ss['zoom']==1 and abs((ss['right']-ss['left'])/(ss['top']-ss['bottom'])-4/3)<1e-12 and m['sourceTransformStable'] and not m['physicalAction'],'fixed native view, stationary source')
     want={'source':(True,False),'prior':(False,True),'refined':(True,False)}[row['mode']];demand(tuple(m[k] for k in ['sourceBodyVisible','historyBodyVisible'])==want,'exclusive native original/historical documentary body')
     demand(all(abs(a-b)<1e-7 for a,b in zip(m['sourceBox']['min']+m['sourceBox']['max'],[-.07,-.004,-.06111043,.07,.098,.0595])) and all(abs(a-b)<1e-6 for a,b in zip(m['historyBox']['min']+m['historyBox']['max'],[-.070009,-.004,-.062868,.070009,.123262,.062985])),'exact separate original/rigid historical bounds, no fake equivalence')
     sh=row['nativeShading'];demand(sh['after']['draws']>sh['before']['draws'] and sh['before']['mode']==sh['after']['mode']==row['mode'] and sh['before']['view']==sh['after']['view']==row['view'] and sh['before']['raw']==sh['after']['raw']==row['raw'] and any(e['type']=='click' and e['isTrusted'] and e['view']==row['view'] for e in sh['after']['events'][sh['before']['eventStart']:]) and (sh['after']['flatDraws']==sh['before']['flatDraws'] if row['mode']=='prior' else sh['after']['flatDraws']>sh['before']['flatDraws'] and sh['after']['flatShaders']),'native missing-normal original derivative draws, historical supplied normals')
     check_source_projection(row,d)
   if case=='broad':demand(all(a['raw']==b['raw'] and a['image']['sha256']!=b['image']['sha256'] and a['cornersRGBA']!=b['cornersRGBA'] for a,b in zip(g['matched-light-whole']['rows'],g['matched-dark-whole']['rows'])),'actual matched same raw light/dark pixels')
  if case=='narrow':
   same={}
   for group in groups:
    q=group['metric'];seed,_,theme,w=group['group'].split('-');w=int(w);demand(q['root'][0]==q['root'][1] and q['body']<=q['root'][1] and q['scrollX']==0 and q['writes']==0 and q['viewportImage']['size']==q['viewport'] and q['viewport'][0]==w and q['theme']==theme and same.setdefault(seed,q['raw'])==q['raw']==seeds[seed]['raw'],'actual responsive no overflow and exact raw')
    st,dg=canonical_graph(q['raw']);check_diagnostic(q['state'],st,dg);demand(set(q['charts'])=={'panel-plot','network-plot'},'both actual native charts');charts+=2
    demand(q['table']==[[k,'Present' if st['active'][k] else 'Absent',', '.join(dg['components'][k]) if dg['components'][k] is not None else 'None'] for k in NODES],'actual exact abstract graph row labels')
    for id,c in q['charts'].items():
     text=c['texts'];l,t,r,b=c['rect'];demand(text and all('BTS Gothic' in x['family'] and x['height']>=9 and x['rect'][0]>=l-.01 and x['rect'][1]>=t-.01 and x['rect'][2]<=r+.01 and x['rect'][3]<=b+.01 for x in text),'actual native DOM text geometry not raster glyph ink')
     for i,x in enumerate(text):
      for y in text[i+1:]:
       a,b=x['rect'],y['rect'];demand(min(a[2],b[2])-max(a[0],b[0])<=.5 or min(a[3],b[3])-max(a[1],b[1])<=.5,'actual native text no overlap')
     W=int(c['viewBox'].split()[2]);positions={'A':[65,109],'B':[W/2,109],'C':[W-65,109]};width=r-l
     demand(W==(360 if width<=540 else 720) and c['presentation']==('compact' if width<=540 else 'intermediate' if width<=720 else 'wide'),'actual responsive native chart selection')
     if id=='panel-plot':
      demand([x['text'] for x in text]==['Abstract symbol graph*']+[v for k in NODES for v in [k,'Present' if st['active'][k] else 'Absent']]+['All symbols present' if dg['complete'] else 'Incomplete · no result'],'full native chart text')
      demand([x['id'] for x in c['links']]==['-'.join(v) for v in dg['edges']] and [(x['symbol'],x['present'],[float(x['cx']),float(x['cy'])]) for x in c['nodes']]==[(k,str(st['active'][k]).lower(),positions[k]) for k in NODES] and json.loads(c['data']['edges'])==dg['edges'] and json.loads(c['data']['components'])==dg['components'] and c['data']['complete']==str(dg['complete']).lower() and not c['rectangles'],'actual exact graph components/edges')
      for link in c['links']:
       i,j=link['id'].split('-');demand([float(link['x1']),float(link['y1'])]==positions[i] and [float(link['x2']),float(link['y2'])]==positions[j],'actual graph endpoint geometry')
     else:
      demand([x['text'] for x in text][:7]==['Dimensionless rectangle*','q = L / (a × s)','0','1','2','3','4'] and [x['text'] for x in text][-2].startswith('Exact ratio: ') and text[-1]['text']=='No physical units or mapping','actual native chart labels')
      demand(len(c['rectangles'])==1 and all(c['data'][k]==str(st[k]) for k in ['length','area','factor']) and json.loads(c['data']['ratio'])==q['state']['ratio'] and c['data']['reason']==str(q['state']['reason'] if q['state']['reason'] is not None else 'null') and not c['links'] and not c['nodes'],'actual exact detached mathematical rectangle and ratio')
      rr=c['rectangles'][0];ww=(W-96)*st['length']/4;hh=24*st['area'];cy=145
      if ww==0:demand(rr['kind']=='zero' and rr['tag']=='line' and [float(rr[k]) for k in ['x1','x2','y1','y2']]==[48,48,cy-hh/2,cy+hh/2],'exact zero-length line')
      else:demand(rr['kind']=='nonzero' and rr['tag']=='rect' and [float(rr[k]) for k in ['x','y','width','height']]==[48,cy-hh/2,ww,hh],'exact dimensionless rectangle')
  if case=='integrity':
   poisons=read(d/'tamper-origin.json');names=read(d/'named-source-native-receipts.json')
   for n in ['cell-fixture.glb','station.mjs']:
    z=g['same-length-digest-refusal-'+n];x=z['audit'];neutral(x);r=g['independent-icon-'+n]['receipt'];q=z['passive'];path='/equipment/09-12/'+n;key=(z['page'],z['document']);origin=[t for t in poisons if (t['page'],t['document'])==key];final=[t for t in names if (t['page'],t['document'],t['label'])==(*key,'final')]
    demand(len(origin)==len(final)==1 and origin[0]==z['origin'] and origin[0]['path']==z['designatedPath']==path and final[0]['documentId']==z['documentId']==q['documentId'] and q['sources']==final[0]['observed']['sources'] and q['raw']==x['raw']==seeds['mixedRatio']['raw'] and not q['writes'] and not x['writes'] and not q['gl'] and q['draws']==q['boot']['leaseRequests']==0 and not any(v['name']=='bts.instrument.09-12.current.v1' for v in q['locks']['held']) and not q['dom']['modal'] and x['checkpoint'] is None and x['sourceArchiveVerified'] is None,'actual designated poison same native current document, prior canonical exact no mutation/lease/renderer or abstract result')
    demand(sorted(v['path'] for v in q['sources'])==sorted(NAMED_PATHS) and all(v['sha256']==(TAMPER_PINS[path] if v['path']==path else ROUTE_PINS[v['path']][1]) for v in q['sources']),'one designated actual poisoned body and four original source bytes in each document')
    demand(r['status']==200 and r['cacheControl']=='no-store' and r['bytes']==2630 and r['sha256']=='6461bcbe5e68b0fa6fbe57572c68a18e7cd51f1afad248837e67e1cc7d56c4b5','independent icon server probe distinct from any actual automatic native browser icon')
  demand({str(x.resolve()) for x in d.rglob('*.png')}<={str(x) for x in allimages},'unreferenced actual PNG evidence');summary[case]={'groups':len(groups),'browser':res['browser'],'seconds':res['seconds'],'runner':rec,'provenance':prov['published']}
 demand(set(x.name for x in root.glob('abstractcell-v5-*'))=={'abstractcell-v5-'+x for x in EXPECTED},'current-run-only exact case union')
 demand((metrics,pairs,charts)==(27,17,80),'all exact fixed roster common metric rows and comparisons (six broad x2, exterior x2, three named macros x1), both native charts')
 return {'pass':True,'run':run,'revision':revision,'cases':summary,'workerReceipts':worker_receipts,'workerIdentity':'official allocated Worker UUID independently corroborated via job logs, no guest-hostname inference','metrics':metrics,'pairs':pairs,'charts':charts,'groups':sum(map(len,EXPECTED.values())),'uniquePngs':len(allimages),'scope':'actual standard built standalone documentary original and separate historical body, separate dimensionless abstract mathematics; no device mapping, real operation, experiment, physical measurement, calibration, native Palace, physical Quest or hardware'}
def provenance_selftest():
 # Synthetic validator fixture only; use actual frozen source raw bodies.
 import tempfile,copy
 base='http://127.0.0.1:12345';routes={k:{'sourceSHA':v[1],'sourceEqual':k not in TRANSFORM,'bytes':v[0],'sha256':v[1] if k not in TRANSFORM else SHA(k.encode())} for k,v in ROUTE_PINS.items()};routes[TECH_PATH]['bytes'],routes[TECH_PATH]['sha256']=TECH_SERVED
 sink=b'<!doctype html><title>Local QA navigation destination</title><p>Independent local QA destination</p>';routes['/qa-lifecycle-sink.html']={'bytes':len(sink),'sha256':SHA(sink),'sourceEqual':False}
 for path,v in routes.items():v['contentType'],v['resourceTypes']=type_rule(path)
 prov={'routes':routes,'tamper':TAMPER_PINS,'mandatory':MANDATORY,'published':{'htmlSHA':routes['/equipment-prototypes/09-12/current/']['sha256'],'htmlSourceSHA':ROUTE_PINS['/equipment-prototypes/09-12/current/'][1],'vendorSHA':routes['/vendor/three/three.module.js']['sha256'],'vendorSourceSHA':ROUTE_PINS['/vendor/three/three.module.js'][1]}}
 with tempfile.TemporaryDirectory() as root:
  d=pathlib.Path(root);proof=d/'technical-publisher-proof';proof.mkdir();raw=(pathlib.Path('public')/TECH_PATH[1:]).read_bytes();theme=pathlib.Path('public/styles/theme.css').read_bytes();prefix=independent_alias_prefix(theme);served=prefix+raw;ledger=json.dumps({TECH_PATH:TECH_SERVED[1]}).encode();receipt={}
  for key,name,b in [('raw','raw.css',raw),('theme','theme.css',theme),('prefix','alias-prefix.css',prefix),('expected','expected.css',served),('served','served.css',served),('ledger','technical-publication.json',ledger)]:
   (proof/name).write_bytes(b);receipt[key]={'file':'technical-publisher-proof/'+name,'bytes':len(b),'sha256':SHA(b)}
  receipt.update(path=TECH_PATH,postcssVersion='8.5.6',publisherSHA=PUBLISHER_SHA,scope='actual standard built served CSS and exact official alias prefix, not native browser request');(proof/'receipt.json').write_text(json.dumps(receipt));prov['published']['technicalCSS']=receipt;prov['published']['technicalPublicationSHA']=SHA(ledger);independent_technical_css(d,prov)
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
  f=proof/'technical-publication.json';original=f.read_bytes();bad=copy.deepcopy(prov);altered=json.dumps({TECH_PATH:TECH_RAW[1]}).encode();f.write_bytes(altered);r=bad['published']['technicalCSS'];r['ledger'].update(bytes=len(altered),sha256=SHA(altered));bad['published']['technicalPublicationSHA']=SHA(altered);(proof/'receipt.json').write_text(json.dumps(r))
  try:independent_technical_css(d,bad)
  except AssertionError:pass
  else:raise AssertionError('self-consistent wrong technical ledger accepted')
  f.write_bytes(original);(proof/'receipt.json').write_text(json.dumps(receipt))
  print('10 exact technical CSS byte/route/ledger negative variants refused (synthetic validator only).')
  # Five exact local source bodies, synthetic native events. No actual browser claim.
  pp=[];nn=[];xx=[];classes=[];main={'id':'doc','document':1,'start':{'type':'Document','request':{'url':base+'/equipment-prototypes/09-12/current/'},'loaderId':'loader','frameId':'frame'}};cdp={'page-1':{'main':{'1':main},'loaders':{'loader':1},'rows':{}}}
  for i,path in enumerate(sorted(NAMED_PATHS)):
   pin=routes[path];b=(pathlib.Path('public')/path[1:]).read_bytes();f='native-bodies/'+SHA(b)+'.bin';(d/f).parent.mkdir(exist_ok=True);(d/f).write_bytes(b);mime=pin['contentType'];u=base+path;src=base+'/equipment-prototypes/09-12/current/session.mjs';z={'content-type':mime,'content-length':str(len(b)),'cache-control':'no-store'};rid='cdp-'+str(i);pid='pw-'+str(i)
   pr={'requestId':pid,'page':'page-1','document':1,'url':u,'status':200,'resourceType':'fetch','cacheControl':'no-store','conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'location':None,'contentRange':None,'contentType':mime,'contentEncoding':None,'contentLength':str(len(b)),'bytes':len(b),'sha256':SHA(b),'bodyFile':f,'requestHeaders':{},'responseHeaders':z};pp.append(pr)
   n={'id':rid,'page':'page-1','document':1,'start':{'requestId':rid,'request':{'url':u,'method':'GET','headers':{}},'type':'Fetch','loaderId':'loader','frameId':'frame','initiator':{'stack':{'callFrames':[{'url':src,'lineNumber':8,'columnNumber':2}]}}},'response':{'requestId':rid,'type':'Fetch','response':{'status':200,'url':u,'mimeType':mime.split(';')[0],'headers':z}},'finished':{'requestId':rid}};cdp['page-1']['rows'][rid]=n
   x={'path':path,'url':u,'stack':'Error at '+src+':9:3','response':{'instance':True,'url':u,'status':200,'type':'basic','ok':True,'redirected':False,'bodyUsedBefore':False,'fetchResolvedAt':1,'contentType':mime,'contentLength':str(len(b)),'contentEncoding':None,'cacheControl':'no-store'},'fetchCalls':1,'bodyCalls':1,'qaDigestCalls':1,'sameResponse':True,'argsLength':0,'nativeArrayBuffer':True,'bodyUsedAfter':True,'bytes':len(b),'sha256':SHA(b),'requestAt':0,'bodyCalledAt':2,'nativeResolvedAt':3,'qaDigestAt':4,'returnedSameObject':True,'returnedAt':5,'appDigests':[{'sameBuffer':True,'delivered':True,'algorithm':'SHA-256','hash':SHA(b),'at':6,'resolvedAt':7}]};xx.append(x);t=[u,'GET','fetch',200,len(b),SHA(b),f,mime,str(len(b)),None,None,None,'no-store',[None]*6];nn.append({'native':n,'source':x,'overlap':[[src,8,2]],'bytes':len(b),'sha256':SHA(b),'bodyFile':f,'typedTuple':t,'cdpBodyBase64':path.endswith(('.glb','.gz')),'requestHeaders':{},'responseHeaders':z});classes.append({'typedTuple':t,'cdpIDs':[rid],'playwrightIDs':[pid]})
  rec={'page':'page-1','document':1,'documentId':'test-doc','label':'final','observed':{'documentId':'test-doc','sources':xx},'namedPaths':sorted(NAMED_PATHS),'loaderId':'loader','frameId':'frame','main':main,'held':False,'matched':nn,'playwright':pp,'typedEquivalentClasses':classes};native_receipt(d,base,rec,prov,cdp,pp,'normal')
  for kind in ['wrong-loader','wrong-frame','wrong-stack','wrong-resource-type','conditional','wrong-body','wrong-range','wrong-length','wrong-status','duplicate-CDP','missing-PW','extra-CDP','missing-finish','wrong-doc','wrong-body-file','wrong-app-hash','wrong-equivalent-id','wrong-native-buffer']:
   t=copy.deepcopy((rec,cdp,pp));r,c,ps=t;m=r['matched'][0];n=m['native'];x=m['source'];pr=ps[0]
   if kind=='wrong-loader':n['start']['loaderId']='foreign'
   if kind=='wrong-frame':n['start']['frameId']='foreign'
   if kind=='wrong-stack':n['start']['initiator']['stack']['callFrames'][0]['columnNumber']=99
   if kind=='wrong-resource-type':n['start']['type']='Script'
   if kind=='conditional':pr['requestHeaders']['range']='bytes=0-5'
   if kind=='wrong-body':m['sha256']='0'*64
   if kind=='wrong-range':n['response']['response']['headers']['content-range']='bytes 0-99/100'
   if kind=='wrong-length':n['response']['response']['headers']['content-length']='1'
   if kind=='wrong-status':n['response']['response']['status']=304
   if kind=='duplicate-CDP':r['matched'].append(m)
   if kind=='missing-PW':ps.pop()
   if kind=='extra-CDP':c['page-1']['rows']['extra']=copy.deepcopy(n)
   if kind=='missing-finish':n.pop('finished')
   if kind=='wrong-doc':n['document']=2
   if kind=='wrong-body-file':m['bodyFile']='native-bodies/absent'
   if kind=='wrong-app-hash':x['appDigests'][0]['hash']='f'*64
   if kind=='wrong-equivalent-id':r['typedEquivalentClasses'][0]['cdpIDs']=['foreign']
   if kind=='wrong-native-buffer':x['sameResponse']=False
   try:native_receipt(d,base,r,prov,c,ps,'normal')
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe native fixture accepted '+kind)
  print('18 independent named CDP/PW multiset/source/body/header/frame/stack/tamper negative fixtures refused (synthetic only).')
def typed_receipt_selftest():
 import copy
 base='http://127.0.0.1:12345';paths=[ORBIT,MODULE_PATH,'/equipment/09-12/cell-fixture.glb','/equipment-prototypes/09-12/current/',TECH_PATH];prov={'routes':{},'tamper':TAMPER_PINS}
 for path in paths:
  n,h=TECH_SERVED if path==TECH_PATH else ROUTE_PINS[path];mime,types=type_rule(path);prov['routes'][path]={'bytes':n,'sha256':h,'contentType':mime,'resourceTypes':types}
 def make(path):
  p=prov['routes'][path];return {'url':base+path,'status':200,'cacheControl':'no-store','contentType':p['contentType'],'contentEncoding':None,'contentLength':str(p['bytes']),'conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'location':None,'resourceType':p['resourceTypes'][0],'bytes':p['bytes'],'sha256':p['sha256'],'requestHeaders':{},'responseHeaders':{'content-type':p['contentType'],'content-length':str(p['bytes']),'cache-control':'no-store'},'contentRange':None}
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
def complete_native_lifecycle_selftest():
 # Synthetic replay only, actual frozen local source bytes; no actual browser.
 import copy,tempfile
 base='http://127.0.0.1:12345'
 with tempfile.TemporaryDirectory() as tmp:
  d=pathlib.Path(tmp);routes={k:{'bytes':v[0],'sha256':v[1],'sourceSHA':v[1],'sourceEqual':True,'contentType':type_rule(k)[0],'resourceTypes':type_rule(k)[1]} for k,v in ROUTE_PINS.items()}
  sink=b'<!doctype html><title>Local QA navigation destination</title>';routes[SINK]={'bytes':len(sink),'sha256':SHA(sink),'contentType':type_rule(SINK)[0],'resourceTypes':['document']}
  prov={'routes':routes,'tamper':TAMPER_PINS}
  def fixture(integrity=False,icon=True):
   cd=[];pw=[];rs=[];receipts=[];pois=[]
   pid='page-1';frame='mainF';pf='pw-actual-F';previous='about:blank'
   def emit(event,record):
    n=len(cd)+1;cd.append({'page':pid,'event':event,'sequence':n,'observedAt':float(n),'record':record});return n
   def document(ord,path,paths,designated=None):
    nonlocal previous
    loader='L'+str(ord);url=base+path;anchor={'frameId':frame,'loaderId':loader,'url':url};f={'id':frame,'loaderId':loader,'url':url};pairs=[];optional=[];classes=[]
    if designated:pois.append({'page':pid,'document':ord,'path':designated})
    for i,(route,kind,cdponly) in enumerate(paths):
     u=base+route;rid=pid+'-cd-'+str(ord)+'-'+str(i);prid=pid+'-pw-'+str(ord)+'-'+str(i);typ=kind[0].upper()+kind[1:];file=pathlib.Path('public')/(route.split('?',1)[0].lstrip('/')+('index.html' if route==ENTRY else ''));b=sink if route==SINK else file.read_bytes()
     if route==designated:b=bytes([b[0]^1])+b[1:]
     sha=SHA(b);bodyfile='native-bodies/'+sha+'.bin';(d/bodyfile).parent.mkdir(exist_ok=True);(d/bodyfile).write_bytes(b);mime=routes[route]['contentType'];h={};z={'content-type':mime,'content-length':str(len(b)),'cache-control':'no-store'}
     emit('Network.requestWillBeSentExtraInfo',{'requestId':rid,'headers':h});start=emit('Network.requestWillBeSent',{'requestId':rid,'request':{'url':u,'method':'GET','headers':h},'type':typ,'loaderId':loader,'frameId':frame,'documentURL':url,'timestamp':float(len(cd)+1),'initiator':{'type':'other' if cdponly else 'script'}})
     # Synthetic native transport chronology with an actual-style response
     # callback generated after network finish, but delivered in raw order.
     response=emit('Network.responseReceived',{'requestId':rid,'type':typ,'frameId':frame,'loaderId':loader,'timestamp':float(start)+1,'hasExtraInfo':True,'response':{'url':u,'status':200,'mimeType':mime.split(';')[0],'headers':z,'timing':{'requestTime':float(start)+.1,'sendStart':1.,'sendEnd':2.,'receiveHeadersStart':3.,'receiveHeadersEnd':4.}}})
     if route==path:emit('Page.frameNavigated',{'frame':f,'type':'Navigation'})
     emit('Network.responseReceivedExtraInfo',{'requestId':rid,'statusCode':200,'headers':z})
     finished=emit('Network.loadingFinished',{'requestId':rid,'timestamp':float(start)+.2,'encodedDataLength':len(b)})
     t=[u,'GET',kind,200,len(b),sha,mime,str(len(b)),None,None,None,'no-store',[None]*6]
     http={'url':u,'resourceType':kind,'status':200,'bytes':len(b),'sha256':sha,'contentType':mime,'contentLength':str(len(b)),'contentEncoding':None,'contentRange':None,'location':None,'cacheControl':'no-store','conditional':dict.fromkeys(CONDITIONAL_FIELDS),'redirectedFrom':[],'redirectedTo':[],'requestHeaders':h,'responseHeaders':z}
     pair={'requestId':rid,'startSequence':start,'responseSequence':response,'finishedSequence':finished,'typedTuple':t,'http':http,'actualBody':{'bytes':len(b),'sha256':sha,'bodyFile':bodyfile,'base64Encoded':kind in ['other','font'],'readAfterCdpPrefix':finished,'readCompletedCdpPrefix':finished,'readCompletedAt':float(finished)}}
     if cdponly:optional.append(pair);continue
     pairs.append(pair);classes.append({'typedTuple':t,'cdpIDs':[rid],'playwrightIDs':[prid]})
     nav=route==path;fields={'frameId':pf,'mainFrame':True,'documentURL':url,'previousDocumentURL':previous,'frameURLAtRequest':previous if nav else url,'frameName':'','navigationRequest':nav,'mainNavigation':nav};rr={**http,**fields,'page':pid,'document':ord,'requestId':prid,'bodyFile':bodyfile,'fromServiceWorker':False,'responseURL':u};rs.append(rr)
     for k,event in enumerate(['request','response','finished','metadata-read']):
      frameURL=previous if nav and k<2 else url;v={'page':pid,'document':ord,'id':prid,'url':u,'resourceType':kind,'method':'GET','event':event,'at':float(len(pw)+1),**fields,'frameAtEvent':{'id':pf,'sameRequestFrame':True,'mainFrame':True,'url':frameURL,'name':''}}
      if k==1:v.update(status=200,fromServiceWorker=False,responseURL=u)
      if k==3:v['receipt']={a:b for a,b in rr.items() if a not in ['page','url','resourceType','requestId','document']}
      pw.append(v)
    data=reconstruct_native(cd,base,pid,frame);main=data['main'][str(ord)];rec={'page':pid,'document':ord,'label':'final-sink' if path==SINK else 'final','anchor':anchor,'actualPWFrame':pf,'actualPWFrameURL':url,'frameTree':{'frameTree':{'frame':f}},'cdpPrefix':len(cd),'pwPrefix':len(pw),'main':main,'pairs':pairs,'optionalCDPIcon':optional,'typedClasses':sorted(classes,key=lambda x:x['typedTuple'])}
    receipts.append(rec);previous=url
   if integrity:
    for i,poison in enumerate(sorted(TAMPER_PINS),1):
     pid='page-'+str(i);frame='mainF-'+str(i);pf='pw-actual-F-'+str(i);previous='about:blank';document(1,ENTRY,[(ENTRY,'document',False)]+[(x,'fetch',False) for x in sorted(NAMED_PATHS)],poison)
   else:
    document(1,ENTRY,[(ENTRY,'document',False),('/scripts/theme.js?v=3','script',False),(MODULE_PATH,'fetch',False)]+([('/favicon.ico','other',True)] if icon else []));first=copy.deepcopy(receipts[0]);first['label']='before-peer-source-test';receipts.insert(0,first);document(2,SINK,[(SINK,'document',False)])
   network={f['page']:reconstruct_native(cd,base,f['page'],f['anchor']['frameId']) for f in receipts}
   return cd,receipts,network,pw,rs,pois
  def validate_fixture(x,case):
   cd,rr,nn,pw,rs,pois=x
   for r in rs:native_pw_frame(r,[v for v in pw if v['id']==r['requestId']])
   return independent_document_roster(d,base,cd,rr,nn,pw,rs,prov,case,pois)
  good=fixture();_,summary=validate_fixture(good,'normal');demand(summary['documents']==2 and summary['receipts']==3 and summary['optionalCDPIcons']==1,'synthetic current native complete first/second document and actual icon positive')
  _,summary=validate_fixture(fixture(icon=False),'normal');demand(summary['optionalCDPIcons']==0,'no icon evidence when no native request observed')
  poisonGood=fixture(integrity=True);validate_fixture(poisonGood,'integrity')
  def append_native(cd,record):
   v=copy.deepcopy(record);v['sequence']=len(cd)+1;v['observedAt']=float(len(cd)+1);cd.append(v)
  negatives=['duplicate-main-start','duplicate-response-206-then-200','duplicate-finish','duplicate-extra','missing-main-commit','wrong-main-commit-loader','wrong-response-frame','wrong-response-loader','wrong-documentURL','response-time-regression','transport-start-before-request','transport-headers-after-finish','transport-send-order','transport-headers-start-sentinel','transport-extra-false','transport-extra-absent','transport-missing-timing','cache-event','failed-event','redirect','missing-finish','missing-PW-frame','wrong-PW-currentURL','wrong-PW-response-frame','wrong-main-anchor','wrong-raw-prefix','wrong-body-prefix','extra-final-receipt','omitted-static-CDP','omitted-PW','forged-icon-body','wrong-icon-initiator','wrong-icon-type','unexpected-CDP-only','late-unassigned-native','wrong-class-ID','unknown-stage-source']
  for kind in negatives:
   x=copy.deepcopy(good);cd,rr,nn,pw,rs,pois=x
   mainStart=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Document');resp=next(v for v in cd if v['event']=='Network.responseReceived' and v['record']['type']=='Fetch');fin=next(v for v in cd if v['event']=='Network.loadingFinished' and v['record']['requestId']==resp['record']['requestId']);commit=next(v for v in cd if v['event']=='Page.frameNavigated');static=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Script');icon=next(v for v in cd if v['event']=='Network.requestWillBeSent' and v['record']['type']=='Other')
   if kind=='duplicate-main-start':append_native(cd,mainStart)
   if kind=='duplicate-response-206-then-200':old=copy.deepcopy(resp);resp['record']['response']['status']=206;append_native(cd,old)
   if kind=='duplicate-finish':append_native(cd,fin)
   if kind=='duplicate-extra':append_native(cd,next(v for v in cd if v['event']=='Network.responseReceivedExtraInfo'))
   if kind=='missing-main-commit':cd.remove(commit)
   if kind=='wrong-main-commit-loader':commit['record']['frame']['loaderId']='foreign'
   if kind=='wrong-response-frame':resp['record']['frameId']='foreign'
   if kind=='wrong-response-loader':resp['record']['loaderId']='foreign'
   if kind=='wrong-documentURL':static['record']['documentURL']=base+SINK
   if kind=='response-time-regression':resp['record']['timestamp']=-1
   if kind=='transport-start-before-request':resp['record']['response']['timing']['requestTime']=-1
   if kind=='transport-headers-after-finish':resp['record']['response']['timing']['receiveHeadersEnd']=1000000
   if kind=='transport-send-order':resp['record']['response']['timing']['sendEnd']=0
   if kind=='transport-headers-start-sentinel':resp['record']['response']['timing']['receiveHeadersStart']=-1
   if kind=='transport-extra-false':resp['record']['hasExtraInfo']=False
   if kind=='transport-extra-absent':cd.remove(next(v for v in cd if v['event']=='Network.responseReceivedExtraInfo' and v['record']['requestId']==resp['record']['requestId']))
   if kind=='transport-missing-timing':resp['record']['response'].pop('timing')
   if kind=='cache-event':append_native(cd,{'page':'page-1','event':'Network.requestServedFromCache','record':{'requestId':resp['record']['requestId']}})
   if kind=='failed-event':append_native(cd,{'page':'page-1','event':'Network.loadingFailed','record':{'requestId':resp['record']['requestId']}})
   if kind=='redirect':static['record']['redirectResponse']={'status':302}
   if kind=='missing-finish':cd.remove(fin)
   if kind=='missing-PW-frame':pw[1]['frameAtEvent']['sameRequestFrame']=False
   if kind=='wrong-PW-currentURL':next(v for v in pw if not v['navigationRequest'])['frameAtEvent']['url']=base+SINK
   if kind=='wrong-PW-response-frame':pw[1]['frameAtEvent']['id']='foreign'
   if kind=='wrong-main-anchor':rr[0]['anchor']['loaderId']='foreign'
   if kind=='wrong-raw-prefix':rr[0]['cdpPrefix']=resp['sequence']
   if kind=='wrong-body-prefix':rr[0]['pairs'][0]['actualBody']['readAfterCdpPrefix']=1
   if kind=='extra-final-receipt':rr.append(copy.deepcopy(rr[1]))
   if kind=='omitted-static-CDP':rr[0]['pairs']=[v for v in rr[0]['pairs'] if v['requestId']!=static['record']['requestId']]
   if kind=='omitted-PW':rs.pop(1)
   if kind=='forged-icon-body':rr[0]['optionalCDPIcon'][0]['actualBody']['sha256']='f'*64
   if kind=='wrong-icon-initiator':icon['record']['initiator']['type']='script'
   if kind=='wrong-icon-type':icon['record']['type']='Script'
   if kind=='unexpected-CDP-only':rr[0]['optionalCDPIcon'].append(rr[0]['pairs'].pop(1))
   if kind=='late-unassigned-native':
    new=copy.deepcopy(static);new['record']['requestId']='late-new';append_native(cd,new)
   if kind=='wrong-class-ID':rr[0]['typedClasses'][0]['playwrightIDs']=['invented']
   if kind=='unknown-stage-source':rr[0]['actualPWFrame']='foreign'
   try:validate_fixture(x,'normal')
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe complete native lifecycle accepted '+kind)
  # Explicit cross-document poison binding: same exact bytes do not grant a
  # case-wide waiver if assigned to the wrong actual native document.
  for kind in ['swapped-poison-designation','both-poisons-one-document','wrong-poison-document','removed-poison-designation','duplicate-poison-designation']:
   x=copy.deepcopy(poisonGood);po=x[-1]
   if kind=='swapped-poison-designation':po[0]['path'],po[1]['path']=po[1]['path'],po[0]['path']
   if kind=='both-poisons-one-document':po[1]['page']=po[0]['page'];po[1]['document']=po[0]['document']
   if kind=='wrong-poison-document':po[0]['document']=3
   if kind=='removed-poison-designation':po.pop()
   if kind=='duplicate-poison-designation':po.append(copy.deepcopy(po[0]))
   try:validate_fixture(x,'integrity')
   except (AssertionError,KeyError):pass
   else:raise AssertionError('unsafe cross-document poison binding accepted '+kind)
  print('37 complete raw lifecycle/current frame/document/prefix/icon/typed multiset/transport adversaries and 5 cross-document poison adversaries refused (synthetic only).')
def server_fixture_selftest():
 import copy
 base='http://127.0.0.1:12345';sink=b'<!doctype html><title>Local QA navigation destination</title>'
 def make(case):
  rows=[];po=[];rs=[];cd={}
  paths=sorted(TAMPER_PINS) if case=='integrity' else [SINK]*(1 if case=='early' else 2)
  for i,path in enumerate(paths,1):
   page='page-'+str(i);doc=1 if case=='integrity' else 2
   h={'referer':base+ENTRY,'host':'127.0.0.1:12345','sec-fetch-mode':'cors' if case=='integrity' else 'navigate'}
   n,sha=(ROUTE_PINS[path][0],TAMPER_PINS[path]) if case=='integrity' else (len(sink),SHA(sink))
   mime=type_rule(path)[0];r={'page':page,'document':doc,'url':base+path,'status':200,'bytes':n,'sha256':sha,'contentType':mime,'contentLength':str(n),'cacheControl':'no-store'};rs.append(r)
   o={'path':path,'kind':'one designated native HTTP poison' if case=='integrity' else 'exact QA-owned native HTTP navigation destination','method':'GET','requestHeaders':h,'status':200,'contentType':mime,'cacheControl':'no-store','contentLength':str(n),'bytes':n,'sha256':sha,'written':n,'finished':True,'scope':'actual loopback HTTP handler; no Playwright routing or published filesystem mutation'}
   if case=='integrity':
    o.update(page=page,document=doc);po.append({'page':page,'document':doc,'path':path,'poisonSHA':sha,'poisonBytes':n,'serverReceipt':o,'scope':'separate explicit unmodified loopback HTTP origin before arming; not a product source request'})
   rows.append(o);cd[page]={'allRows':{'native-'+str(i):{'document':doc,'start':{'request':{'url':base+path}},'requestExtraInfo':[{'headers':h}],'response':{'hasExtraInfo':True}}}}
  return rows,po,rs,cd
 for case in ['integrity','early','lifecycle']:verify_server_fixtures(base,case,*make(case),sink)
 verify_server_fixtures(base,'normal',[],[],[],{},sink)
 negatives=['partial-write','uncompleted','wrong-native-header','wrong-poison-body','wrong-designated-page','wrong-document','wrong-path','duplicate-receipt','extra-fixture','wrong-actual-native-hash','wrong-actual-native-extra','fake-interception','conditional','missing-native','wrong-scope','wrong-sink']
 for kind in negatives:
  case='early' if kind=='wrong-sink' else 'integrity';v=copy.deepcopy(make(case));rows,po,rs,cd=v;r=rows[0]
  if kind=='partial-write':r['written']-=1
  if kind=='uncompleted':r['finished']=False
  if kind=='wrong-native-header':r['requestHeaders']={'referer':base+'/other'}
  if kind=='wrong-poison-body':r['sha256']='0'*64
  if kind=='wrong-designated-page':r['page']='foreign'
  if kind=='wrong-document':r['document']=2
  if kind=='wrong-path':r['path']=rows[1]['path']
  if kind in ['duplicate-receipt','extra-fixture']:rows.append(copy.deepcopy(r))
  if kind=='wrong-actual-native-hash':rs[0]['sha256']='f'*64
  if kind=='wrong-actual-native-extra':next(iter(cd.values()))['allRows']['native-1']['response']['hasExtraInfo']=False
  if kind=='fake-interception':r['kind']='route.fulfill synthetic response'
  if kind=='conditional':r['requestHeaders']['range']='bytes=0-1'
  if kind=='missing-native':rs.pop(0)
  if kind=='wrong-scope':r['scope']='not actual HTTP'
  if kind=='wrong-sink':r['sha256']='f'*64
  try:verify_server_fixtures(base,case,*v,sink)
  except (AssertionError,KeyError):pass
  else:raise AssertionError('unsafe genuine native HTTP fixture accepted '+kind)
 print('16 exact synthetic server stream/current document/ExtraInfo/no-interception adversaries refused; both genuine-designated and both sink roster shapes accepted.')
def native_pointer_fixture_selftest():
 # Explicitly synthetic validator-only receipts, never native browser claims.
 import copy
 def hit(name):return {'sourceNode':name,'source':True,'passive':True,'authored':False,'action':None,'origin':'original-documentary-source'}
 def event(kind,x,y,buttons):return {'type':kind,'trusted':True,'id':1,'primary':True,'button':0 if kind in ['pointerdown','pointerup'] else -1,'buttons':buttons,'pointerType':'mouse','own':True,'targetCanvas':True,'currentCanvas':True,'x':x,'y':y,'at':{'pointerdown':2,'gotpointercapture':3,'pointermove':3.5,'lostpointercapture':5,'pointerup':7}.get(kind,8)}
 def target(name):return {'x':100.,'y':200.,'dx':0,'dy':0,'samples':[{'own':True,'hit':hit(name)} for _ in range(9)]}
 def activation(name,b):
  d=event('pointerdown',100,200,1);g=event('gotpointercapture',100.5,200,1);m=event('pointermove',100.5,200,1)
  return {'id':1,'down':{'pending':True,'event':d},'moveProbe':{'x':100.5,'y':200,'own':True,'hit':hit(name)},'activated':{'pair':[d,g,m],'got':g,'move':m,'held':True,'own':True,'hit':hit(name),**{k:b[k] for k in ['raw','writes','last','status','inspection']}}}
 before={'raw':'synthetic-raw','writes':[],'last':None,'status':'old','inspection':'old','metrics':{'sourceBodyUUID':'synthetic'}}
 n='Glass_lip_1';c=activation(n,before);snap={**before,'held':True,'writable':True,'lease':True,'unknown':False,'camera':{'position':[1,2,3]}}
 after={**before,'pair':c['activated']['pair']+[event('pointerup',100.5,200,0)],'last':{'type':'inspect','sourceNode':n,'source':True,'action':None,'name':'Glass lip'},'status':'Trusted native pointer · passive surface: Glass lip','inspection':'Glass lip','hit':hit(n),'own':True}
 doc={'target':target(n),'before':before,'after':after,'capture':c,'documentSynthetic':{'before':snap,'after':copy.deepcopy(snap),'events':[{'type':k,'isTrusted':False,'id':1,'buttons':v,'targetDocument':True,'currentDocument':True,'x':120.5,'y':220} for k,v in [('pointermove',1),('pointerup',0)]]},'errorsBefore':0,'errorsAfter':0}
 native_document_synthetic(doc)
 b={**before,'last':after['last'],'status':after['status'],'inspection':after['inspection']};n='Bench_base';c=activation(n,b);l=event('lostpointercapture',100,200,1);m=event('pointermove',100,200,1);pre=c['activated']['pair']+[l,m];c.update({'wasHeld':True,'heldAfterRelease':False,'beforeUp':{'pair':pre,'lost':l,'held':False,'own':True,'hit':hit(n),**{k:b[k] for k in ['raw','writes','last','status','inspection']}}});lost={'target':target(n),'before':b,'after':{**b,'pair':pre+[event('pointerup',100,200,0)],'own':True,'hit':hit(n)},'extra':c}
 b['canvasEvents']=10
 for phase,label,at,cs in [('beforeDown','before-down',1,10),('established','established',4,13),('lostBeforeUp','lost-before-up',6,15),('afterUp','after-up',8,16)]:
  snap={'raw':b['raw'],'writes':b['writes'],'draws':cs*2,'events':cs,'canvasEvents':cs,'status':b['status'],'inspection':b['inspection'],'dom':{'visibility':'visible','unknown':False,'authority':'Exclusive writer lease','exportDisabled':False,'modal':False}}
  c.setdefault('authority',{})[phase]={'phase':label,'page':'page-4','document':1,'x':100.5 if phase=='established' else 100,'y':200,'preQueryReads':40,'postQueryReads':40,'documentId':'12345678-1234-1234-1234-123456789abc','url':'http://127.0.0.1:8080/equipment-prototypes/09-12/current/','origin':'http://127.0.0.1:8080','top':True,'canvasConnected':True,'lockManager':True,'nativeQuery':'function query() { [native code] }','writable':True,'lease':True,'unknown':False,'metrics':b['metrics'],'last':b['last'],'hit':hit(n),'own':True,'pointerId':None if phase=='beforeDown' else 1,'capture':None if phase=='beforeDown' else phase=='established','before':copy.deepcopy(snap),'preQuery':copy.deepcopy(snap),'postQuery':copy.deepcopy(snap),'locks':{'held':[{'name':'bts.instrument.09-12.current.v1','mode':'exclusive','clientId':'native-client'}],'pending':[]},'at':at}
 native_lost_capture(lost)
 bad_doc=['missing-got','wrong-active-id','wrong-document','trusted-synthetic','camera-mutated','capture-dropped','error','wrong-next-passive','raw-mutated','large-genuine-move','wrong-nearest']
 for kind in bad_doc:
  q=copy.deepcopy(doc)
  if kind=='missing-got':q['capture']['activated']['got']={}
  if kind=='wrong-active-id':q['documentSynthetic']['events'][0]['id']=2
  if kind=='wrong-document':q['documentSynthetic']['events'][1]['targetDocument']=False
  if kind=='trusted-synthetic':q['documentSynthetic']['events'][1]['isTrusted']=True
  if kind=='camera-mutated':q['documentSynthetic']['after']['camera']['position'][0]=99
  if kind=='capture-dropped':q['documentSynthetic']['after']['held']=False
  if kind=='error':q['errorsAfter']=1
  if kind=='wrong-next-passive':q['after']['last']['sourceNode']='Bench_base'
  if kind=='raw-mutated':q['documentSynthetic']['after']['raw']='different'
  if kind=='large-genuine-move':q['capture']['moveProbe']['x']=104
  if kind=='wrong-nearest':q['capture']['activated']['hit']['sourceNode']='wrong'
  try:native_document_synthetic(q)
  except (AssertionError,KeyError,ValueError):pass
  else:raise AssertionError('unsafe synthetic document receipt accepted '+kind)
 bad_lost=['pending-only','wrong-capture-id','no-lost','lost-after-up','unowned-move','unrelated-leave','too-far','previous-selection-overwrite','last-mutated','wrong-before-up-prefix','still-held']
 for kind in bad_lost:
  q=copy.deepcopy(lost)
  if kind=='pending-only':q['extra']['activated']['got']={}
  if kind=='wrong-capture-id':q['extra']['id']=2
  if kind=='no-lost':q['after']['pair'].pop(3)
  if kind=='lost-after-up':q['after']['pair'][3],q['after']['pair'][-1]=q['after']['pair'][-1],q['after']['pair'][3]
  if kind=='unowned-move':q['after']['pair'][4]['own']=False
  if kind=='unrelated-leave':q['after']['pair'].append(event('pointerleave',100,200,1))
  if kind=='too-far':q['after']['pair'][4]['x']=104
  if kind=='previous-selection-overwrite':q['before']['last']={'sourceNode':'Bench_base'}
  if kind=='last-mutated':q['after']['last']={'sourceNode':'Bench_base'}
  if kind=='wrong-before-up-prefix':q['extra']['beforeUp']['pair']=[]
  if kind=='still-held':q['extra']['heldAfterRelease']=True
  try:native_lost_capture(q)
  except (AssertionError,KeyError,ValueError):pass
  else:raise AssertionError('unsafe native lost receipt accepted '+kind)
 bad_auth=['missing-phase','wrong-document','wrong-origin','wrong-client','wrong-lock-name','shared-lock','no-lock','pending-lock','wrong-lease','not-writable','unknown','hidden','wrong-authority','query-write','query-input','query-draw','raw-drift','wrong-source','wrong-pointer','wrong-time','wrong-top','fake-query','wrong-page','query-read','status-changed','wrong-ray-coordinate']
 for kind in bad_auth:
  q=copy.deepcopy(lost);rows=q['extra']['authority'];z=rows['lostBeforeUp']
  if kind=='missing-phase':del rows['established']
  if kind=='wrong-document':z['documentId']='abcdefgh-abcd-abcd-abcd-abcdefghijkl'
  if kind=='wrong-origin':z['origin']='http://127.0.0.1:9090'
  if kind=='wrong-client':z['locks']['held'][0]['clientId']='other'
  if kind=='wrong-lock-name':z['locks']['held'][0]['name']='other'
  if kind=='shared-lock':z['locks']['held'][0]['mode']='shared'
  if kind=='no-lock':z['locks']['held']=[]
  if kind=='pending-lock':z['locks']['pending']=[{'name':'other'}]
  if kind=='wrong-lease':z['lease']=False
  if kind=='not-writable':z['writable']=False
  if kind=='unknown':z['unknown']=True
  if kind=='hidden':
   for k in ['before','preQuery','postQuery']:z[k]['dom']['visibility']='hidden'
  if kind=='wrong-authority':
   for k in ['before','preQuery','postQuery']:z[k]['dom']['authority']='Another station tab owns the writer lease'
  if kind=='query-write':z['postQuery']['writes'].append('invalid')
  if kind=='query-input':z['postQuery']['canvasEvents']+=1
  if kind=='query-draw':z['postQuery']['draws']+=1
  if kind=='raw-drift':
   for k in ['before','preQuery','postQuery']:z[k]['raw']='other'
  if kind=='wrong-source':z['hit']['sourceNode']='other'
  if kind=='wrong-pointer':z['pointerId']=9
  if kind=='wrong-time':z['at']=9
  if kind=='wrong-top':z['top']=False
  if kind=='fake-query':z['nativeQuery']='function query(){}'
  if kind=='wrong-page':z['page']='page-1'
  if kind=='query-read':z['postQueryReads']+=1
  if kind=='status-changed':
   for k in ['before','preQuery','postQuery']:z[k]['status']='other'
  if kind=='wrong-ray-coordinate':z['x']=112
  try:native_lost_capture(q)
  except (AssertionError,KeyError,ValueError):pass
  else:raise AssertionError('unsafe passive native authority receipt accepted '+kind)
 print('48 independent synthetic active-document, established capture-loss, and four-phase authority adversarial fixtures refused, two exact synthetic positive shapes accepted; no browser claim.')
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
 provenance_selftest();typed_receipt_selftest();complete_native_lifecycle_selftest();server_fixture_selftest();native_pointer_fixture_selftest();print('Exact case order, missing/duplicate case groups and malformed-only UTF16 negative checks passed.')
if __name__=='__main__':
 a=argparse.ArgumentParser();a.add_argument('--selftest',action='store_true');a.add_argument('--root',type=pathlib.Path);a.add_argument('--run');a.add_argument('--revision');a.add_argument('--out',type=pathlib.Path);args=a.parse_args()
 if args.selftest:selftest()
 else:
  r=validate(args.root,args.run,args.revision);args.out.write_text(json.dumps(r,indent=2)+'\n');print(json.dumps({k:v for k,v in r.items() if k not in ['cases','workerReceipts']},indent=2))
