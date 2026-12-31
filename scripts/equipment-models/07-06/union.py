"""Independently verify complete native Eppendorf 5810 R evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess,base64,io
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/07-06/current/';KEY='bts.07-06.detached-statics-balance-fractions-journal.v1';SCHEMA=KEY;FIXTURE='STATICS-CARD-01+BTS-FOUR-POINT-MOMENT+TWO-TRAY-COUNTS-A'
LEGACY='/simulations/equipment/07-06/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/07-06/solver.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>Eppendorf 5810 R QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-07-06-eppendorf-actual3-d7ed02'
PRIOR_TERMINAL={'run': 53035412160, 'head': '24b7bea0d97e31319666175269be38a6a0f63984', 'branch': 'equipment/qa-07-06-eppendorf-first-8ed22f', 'status': 'completed', 'conclusion': 'failure', 'attempt': 1, 'event': 'push', 'jobs': [{'id': 164221729205, 'name': 'capture (focus)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729420, 'name': 'capture (lifecycle)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164221729426, 'name': 'capture (visual)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729502, 'name': 'capture (authority)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164221729503, 'name': 'capture (gl)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164221729534, 'name': 'capture (integrity)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164221729550, 'name': 'capture (normal)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729558, 'name': 'capture (pointer)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729615, 'name': 'capture (narrow_320)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729628, 'name': 'capture (narrow_390)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729663, 'name': 'capture (consent)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164221729713, 'name': 'capture (viewport)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164221729723, 'name': 'capture (narrow_768)', 'status': 'completed', 'conclusion': 'failure'}, {'id': 164225280285, 'name': 'union', 'status': 'completed', 'conclusion': 'failure'}], 'artifacts': [{'id': 18357609472, 'name': 'ep0706-0706-authority', 'size': 368704, 'digest': 'sha256:d62d90390cf8e48d8c55a81217385c101abda7559f247a69283324f2dfda63f3'}, {'id': 18357909068, 'name': 'ep0706-0706-viewport', 'size': 571853, 'digest': 'sha256:fe513e5f2af6c917b81dc885189c44e553aff53b13eea76c9e4577a7ce2c6224'}, {'id': 18357939775, 'name': 'ep0706-0706-focus', 'size': 1301839, 'digest': 'sha256:8f20af7a1b1271b8f29d19eff69d1a61e35fc7c968959d8641c6d45fad0de538'}, {'id': 18357939825, 'name': 'ep0706-0706-narrow_390', 'size': 24276422, 'digest': 'sha256:26c49e1fa9a6f81ee30885e60e99208e91a1f8b1dad59fce2887827cf57f66e7'}, {'id': 18357954542, 'name': 'ep0706-0706-visual', 'size': 5194496, 'digest': 'sha256:3d87a4d2af8b602cd8551e67d7da33df96eaa0a18e0b2d76ee9706c9abc85719'}, {'id': 18357969434, 'name': 'ep0706-0706-integrity', 'size': 333968, 'digest': 'sha256:6ac429935dc3055f1144a315bb062f108679a5c81208c2eab389afe3d36be0db'}, {'id': 18358487605, 'name': 'ep0706-0706-normal', 'size': 2062347, 'digest': 'sha256:020a22eddd1ceeaa6064d4fdd8ebbed9d761beeb53b77186083c124c0c58e266'}, {'id': 18358821888, 'name': 'ep0706-0706-narrow_320', 'size': 23558928, 'digest': 'sha256:f8a4a00a430a8c5b2f1b4d65833b08e565f3fd4a9fd7d1c05467f756cc254f2d'}, {'id': 18358867531, 'name': 'ep0706-0706-gl', 'size': 367448, 'digest': 'sha256:d6c226617f286de69453e7046cdbe041ec5989cfae7cef122a731dba638084a9'}, {'id': 18359027271, 'name': 'ep0706-0706-lifecycle', 'size': 328337, 'digest': 'sha256:3482faa971c2e920c9dcf27d1705dbd0b6edd644a389d5cb744d9a6e9bb3f88a'}, {'id': 18359161495, 'name': 'ep0706-0706-pointer', 'size': 832029, 'digest': 'sha256:a5fcd68eb0e9523d67005b679e74051c5190efa696bced8b0eade49bc941f26a'}, {'id': 18359202878, 'name': 'ep0706-0706-consent', 'size': 706414, 'digest': 'sha256:722a6e78d0850fd24eda2fa1fce9778558e21ef6fe4cbf42af172ef763c1d0d0'}, {'id': 18359885821, 'name': 'ep0706-0706-narrow_768', 'size': 24651445, 'digest': 'sha256:e41d76ea86eadb9f7b808cb26121cfad12cc91378e4c574a4b4248ee81c7787d'}, {'id': 18360065311, 'name': 'ep0706-0706-strict-union', 'size': 49606, 'digest': 'sha256:d8a60c7213b39fe0ed7a8fa20bd6b983a60dbf16297370d80006f260d9ad576f'}]}
PRIOR_TERMINAL2={'run': 53039680613, 'status': 'completed', 'conclusion': 'failure', 'jobs': [{'id': 164235805661, 'name': 'capture (authority)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235805996, 'name': 'capture (gl)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235805997, 'name': 'capture (focus)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806007, 'name': 'capture (pointer)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806011, 'name': 'capture (viewport)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806030, 'name': 'capture (narrow_320)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806039, 'name': 'capture (integrity)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806047, 'name': 'capture (narrow_390)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806048, 'name': 'capture (narrow_768)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806072, 'name': 'capture (consent)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806086, 'name': 'capture (normal)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806095, 'name': 'capture (lifecycle)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164235806171, 'name': 'capture (visual)', 'status': 'completed', 'conclusion': 'success'}, {'id': 164239616262, 'name': 'union', 'status': 'completed', 'conclusion': 'failure'}], 'artifacts': [{'id': 18360567247, 'name': 'ep0706-0706-authority', 'size': 368766, 'digest': 'sha256:d4387aee1e0f448608703f34ab31fb6990864be1b28157ca5a836473d8352770'}, {'id': 18360643773, 'name': 'ep0706-0706-pointer', 'size': 842487, 'digest': 'sha256:05ef28a16dbde25c125de0656a7d19bb0df660fc7774b312847d489ed22066cc'}, {'id': 18360683470, 'name': 'ep0706-0706-lifecycle', 'size': 328319, 'digest': 'sha256:a88155cdf32837ae4ff5afca8adebfffc56ac438998954aa412887f4e7c2a462'}, {'id': 18360713036, 'name': 'ep0706-0706-viewport', 'size': 577414, 'digest': 'sha256:3f0dc80baf748d9806d9816c2fcd8b5805179a8c0e1533303f018b9948017969'}, {'id': 18360786473, 'name': 'ep0706-0706-integrity', 'size': 336680, 'digest': 'sha256:ff50b47d3768803d4588f7fb7d3ebc8d9be9a4b9aa03362bec53393d22a83c26'}, {'id': 18360967610, 'name': 'ep0706-0706-gl', 'size': 368485, 'digest': 'sha256:d1a54093644c5b137ba9612aad20777b13f1b9ad609fc02d859b3317e363fbf8'}, {'id': 18361055917, 'name': 'ep0706-0706-consent', 'size': 707913, 'digest': 'sha256:b44385436d5fff93569eefc65cc47acf93bab8e227e8cedf358ded8eff407ffe'}, {'id': 18361141333, 'name': 'ep0706-0706-narrow_390', 'size': 24288447, 'digest': 'sha256:cf177c6de12c6dbd454082c6f6a3ea3b76448a3ae1687c9060ca9b5a0e950715'}, {'id': 18361195838, 'name': 'ep0706-0706-focus', 'size': 1790817, 'digest': 'sha256:3e9830a419f33a8f5fd2db8ac2f1a7148dc3c6f9e1e430f84eb5a2e165c712bb'}, {'id': 18361230948, 'name': 'ep0706-0706-visual', 'size': 5232271, 'digest': 'sha256:93e546887cb669830a01c82652053071323b2b8cea0ed572515465f6bbf66cef'}, {'id': 18361315751, 'name': 'ep0706-0706-narrow_768', 'size': 24671305, 'digest': 'sha256:02a1c8dc45955ab39db02fbdd134935261d1a0de2e77c3af7dd87a4c0305f01c'}, {'id': 18361336357, 'name': 'ep0706-0706-narrow_320', 'size': 23559884, 'digest': 'sha256:fc5af814bacf866f920e4bda66c457c741a695b33f2d6a08cb86ded6fb78af0b'}, {'id': 18361587215, 'name': 'ep0706-0706-strict-union', 'size': 743620, 'digest': 'sha256:3b7d707e4498887e2e864d3c9f13a763398c6571d93133f196dd423716e9b2f9'}, {'id': 18361685606, 'name': 'ep0706-0706-normal', 'size': 2082332, 'digest': 'sha256:03a8864b9541309b22aedba99713ca7146db92de624f339d6103ed03ae3cb661'}], 'head': 'd7ed02b37a8700924682e5408af3ec2256b6e5be', 'branch': 'equipment/qa-07-06-eppendorf-actual2-24b7be', 'attempt': 1, 'event': 'push'}
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'documentaryOnly':True,'independentAuthoredFixturesOnly':True,'physicalOperation':False,'manufacturing':False,'calibrated':False,'biological':False,'actualCentrifugation':False,'materialPrediction':False,'safetyAssertion':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
SOURCES={'model': 'f177f0e6cc871c7f369509c5a868e281469e3efe5c2a9759e2b40613b2ec85a2', 'history': 'a3ea84ac1a65070d01d2d773d82db8d0578cc8157b9846b9c8a576217ff4315a', 'solver': '7c5a3bfecfccfcecd572a906e9b04a8d5b8c7ecabf9970bbfb4ec828f2db21a2', 'example': 'a247b29c485b14bc8002af0935a34d8f0bfa5820b537fc811c590a11ff560190', 'interaction': '2610bfc56ed99bf56a40eb73e43a4295e4b58be0c75e7e228399800a48b81994'}
def jsnum(x):
 from decimal import Decimal
 if x==0:return '0'
 q=repr(x)
 if isinstance(x,int):return q
 if 'e' in q:
  a,e=q.split('e');n=int(e)
  if -6<=n<21:return format(Decimal(q),'f')
  return a.removesuffix('.0')+'e'+('+'if n>=0 else'-')+str(abs(n))
 return q.removesuffix('.0')
def canon(x):
 if x is None:return 'null'
 if type(x)is bool:return 'true'if x else'false'
 if type(x)in(int,float):need(math.isfinite(x),'finite exact number');return jsnum(x)
 if isinstance(x,str):return json.dumps(x,ensure_ascii=False,separators=(',',':'))
 if isinstance(x,list):return '['+','.join(canon(v)for v in x)+']'
 if isinstance(x,dict):return '{'+','.join(canon(k)+':'+canon(v)for k,v in x.items())+'}'
 raise AssertionError('invalid canonical value')
def unique_pairs(pairs):
 out={}
 for k,v in pairs:
  need(k not in out,'duplicate JSON field');out[k]=v
 return out
def static_drawing(mode):
 need(mode in ('zero','nonzero'),'exact original detached card')
 pts=[{'id':'L','xM':-.4,'forceDownN':6,'signedMomentNm':-.4*-6},{'id':'R','xM':.3,'forceDownN':8 if mode=='zero'else 7,'signedMomentNm':-.3*(8 if mode=='zero'else 7)}]
 net=sum(x['signedMomentNm']for x in pts);net=0 if abs(net)<1e-12 else net
 return {'points':pts,'netMomentNm':net,'classification':'zero-net'if net==0 else'counterclockwise-net'if net>0 else'clockwise-net'}
def static_report(mode,revision):
 return {'schema':'bts.detached-static-moment-inspection.v1','revision':revision,'drawingId':'STATICS-CARD-01','sourceRevision':'STATIC-STATICS-A','mode':mode,'axis':'X right; force downward; positive moment counterclockwise','positionsM':[-.4,.3],'units':{'length':'m','force':'N','moment':'N·m'},**static_drawing(mode),'provenance':'Authored planar static diagram only, unrelated to centrifuge hardware, loads, rotation, specimens or process result.'}
def blank():return {'sequence':0,'sealed':False,'original':{'mode':'zero','revision':0,'report':None},'masses':[2,2,2,2],'radius':2,'ochre':6,'slate':4}
def state(raw):
 s=blank();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw,object_pairs_hook=unique_pairs);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint'] and all(d[k]==v and (not isinstance(v,dict)or list(d[k])==list(v))for k,v in head.items()) and len(units(raw))*2<=262144 and isinstance(d['events'],list) and len(d['events'])<=160,'exact source-bound canonical Eppendorf journal')
 slots=['E','N','W','S']
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed'] and (i<159 or e['action']=='seal'),'typed journal sequence, seal bound');a,v=e['action'],e['value'];old=s['original']
  if a in ('cycle','inspect','reset','resetBalance','resetFractions','seal')or a in ['cycle'+q for q in slots]:
   need(v is None,'null action payload')
   if a=='cycle':old.update(mode='nonzero'if old['mode']=='zero'else'zero',report=None)
   elif a=='inspect':old['revision']+=1;old['report']=static_report(old['mode'],old['revision'])
   elif a=='reset':s['original']={'mode':'zero','revision':0,'report':None}
   elif a=='resetBalance':s.update(masses=[2,2,2,2],radius=2)
   elif a=='resetFractions':s.update(ochre=6,slate=4)
   elif a=='seal':s['sealed']=True
   else:j=slots.index(a[5:]);s['masses'][j]=(s['masses'][j]+1)%7
  elif a=='select':need(v in ('zero','nonzero'),'original static selection');old.update(mode=v,report=None)
  elif a in slots:need(type(v)is int and 0<=v<=6,'own bounded token count');s['masses'][slots.index(a)]=v
  elif a=='radius':need(type(v)is int and v in (1,2,3),'normalized radius');s['radius']=v
  elif a in ('ochre','slate'):need(type(v)is int and 0<=v<=(12 if a=='ochre'else 8),'bounded arbitrary allocation');s[a]=v
  else:raise AssertionError('unknown independent action')
  s['sequence']=i+1
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s),'exact independent checkpoint and original card');return d
def balance(masses,r):
 need(type(r)is int and r in (1,2,3)and isinstance(masses,list)and len(masses)==4 and all(type(m)is int and 0<=m<=6 for m in masses),'exact independent mass domain')
 slots=['E','N','W','S'];pos=[[r,0],[0,r],[-r,0],[0,-r]];p=[{'slot':s,'mass':m,'position':x,'moment':[m*v for v in x]}for s,m,x in zip(slots,masses,pos)]
 e,n,w,s=masses;v=[r*(e-w),r*(n-s)];total=sum(masses);sq=v[0]**2+v[1]**2
 need(v==[sum(q['moment'][i]for q in p)for i in (0,1)]and(sq==0)==(e==w and n==s),'independent exact vector')
 return {'radius':r,'points':p,'total':total,'vector':v,'normSquared':sq,'zeroVector':sq==0,'centroid':{'numerator':v,'denominator':total}if total else None}
def fractions(a,b):
 need(type(a)is int and type(b)is int and 0<=a<=12 and 0<=b<=8,'exact arbitrary allocation')
 def tray(i,x,y):return {'id':i,'ochre':x,'slate':y,'total':x+y,'ochreShare':{'numerator':x,'denominator':x+y}if x+y else None}
 p=[tray('A',a,b),tray('B',12-a,8-b)]
 return {'pool':{'ochre':12,'slate':8},'trays':p,'residual':{'ochre':12-sum(x['ochre']for x in p),'slate':8-sum(x['slate']for x in p),'total':20-sum(x['total']for x in p)}}
def matrix_verify(rows):
 need(set(rows)=={'balance','fractions'},'exact mathematical comparison groups');b=[balance([e,n,w,s],r)for r in (1,2,3)for e in range(7)for n in range(7)for w in range(7)for s in range(7)];f=[fractions(a,b)for a in range(13)for b in range(9)];need(rows['balance']==b and rows['fractions']==f,'complete independent point and fraction matrix 7203+117');return 7320
def independent_report(raw):
 s=state(raw)['checkpoint'];d=s['original']
 return {'schema':'bts.07-06.detached-statics-balance-fractions-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':{'mode':d['mode'],'revision':d['revision'],'drawing':static_drawing(d['mode']),'report':d['report']},'balance':balance(s['masses'],s['radius']),'fractions':fractions(s['ochre'],s['slate'])}
def fmt(v,precision=7):
 from decimal import Decimal
 if v is None:return '—'
 if v==0:return '0'
 q=format(v,'.'+str(precision)+'g')
 if 'e' not in q:return q
 a,e=q.split('e');n=int(e)
 if -6<=n<21:return format(Decimal(q),'f')
 return a+'e'+('+'if n>=0 else'-')+str(abs(n))
def expected_labels(raw):
 s=state(raw)['checkpoint'];r=independent_report(raw);d,b,f=r['original'],r['balance'],r['fractions']
 vector='('+', '.join(map(str,b['vector']))+')'
 def alloc(t):return str(t['ochre'])+' ochre + '+str(t['slate'])+' slate = '+str(t['total'])
 def share(t):return str(t['ochreShare']['numerator'])+' / '+str(t['ochreShare']['denominator'])if t['ochreShare']else'Undefined for empty tray'
 return {'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'card':'Equal opposing moments'if d['mode']=='zero'else'Unequal opposing moments','left-moment':fmt(d['drawing']['points'][0]['signedMomentNm'])+' N·m','right-moment':fmt(d['drawing']['points'][1]['signedMomentNm'])+' N·m','net-moment':fmt(d['drawing']['netMomentNm'])+' N·m','card-status':'Original inspection record '+str(d['revision']) if d['report']else'No current inspection record','radius-readout':str(b['radius']),'vector':vector,'norm-squared':str(b['normSquared']),'total':str(b['total']),'centroid':vector+' / '+str(b['total'])if b['total']else'Undefined for empty point set','tray-a':alloc(f['trays'][0]),'tray-b':alloc(f['trays'][1]),'fraction-a':share(f['trays'][0]),'fraction-b':share(f['trays'][1]),'residual':str(f['residual']['ochre'])+' ochre · '+str(f['residual']['slate'])+' slate · '+str(f['residual']['total'])+' total'}

PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','balance.mjs','charts.mjs','station.css','manifest.json']}|{'/equipment/07-06/eppendorf-5810r-static.glb','/equipment/07-06/front.webp','/equipment/07-06/detail.webp','/equipment/07-06/solver.mjs','/equipment/07-06/diagram-example.json','/equipment/07-06/xr-manifest.json','/simulations/crystal-palace/working-models/07-06.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/07-06/front.webp': (6506, '2efe5e6291eda1c349a6142a69e459dc38f41cfaac91bbe44a20921a42fb9f1d'), '/equipment/07-06/detail.webp': (7212, 'd0d645a8208b554681ddb0774a17f2165da1c20437f1e623ac6b595be91a8ded')}
OPTIONAL={ROOT+'manifest.json','/favicon.ico','/favicon-16.png','/favicon-32.png','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/urw-base35/C059-Roman.otf'}
REQUIRED=PUB-OPTIONAL
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and d is not None and urllib.parse.urlsplit(d['frame']['url']).path in (LEGACY.removesuffix('index.html'),ROOT) and legacy is (urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')) and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
CURRENT_DOC=ROOT+'index.html'
CURRENT_FETCH={SOLVER,'/equipment/07-06/eppendorf-5810r-static.glb','/equipment/07-06/diagram-example.json','/equipment/07-06/xr-manifest.json','/simulations/crystal-palace/working-models/07-06.glb.gz'}
CURRENT_IMPORTS={ROOT+'app.mjs':{CURRENT_DOC},ROOT+'session.mjs':{ROOT+'app.mjs'},ROOT+'rig.mjs':{ROOT+'app.mjs'},ROOT+'pointer.mjs':{ROOT+'app.mjs'},ROOT+'original-model.mjs':{ROOT+'app.mjs',ROOT+'rig.mjs'},ROOT+'balance.mjs':{ROOT+'app.mjs',ROOT+'session.mjs',ROOT+'rig.mjs'},ROOT+'charts.mjs':{ROOT+'app.mjs'},'/vendor/three/three.module.js':{ROOT+'app.mjs',ORBIT},'/vendor/three/three.core.js':{'/vendor/three/three.module.js'},ORBIT:{ROOT+'app.mjs'}}
def query_allowed(path,q,legacy):
 if legacy and path in ('/styles/theme.css','/scripts/theme.js'):return q==('v=2'if path.endswith('.css')else'v=3')
 if not legacy and path in (ROOT+'app.mjs','/scripts/theme.js'):return q=='viewer-theme=1'
 if not legacy and path=='/scripts/viewer-theme.js':return q in ('','viewer-theme=1')
 return q==''
def source_path(url,origin):
 if not isinstance(url,str):return None
 u=urllib.parse.urlsplit(url)
 if u.scheme!=origin.scheme or u.netloc!=origin.netloc or u.fragment:return None
 return u.path+'index.html' if u.path.endswith('/')else u.path
def initiator_frames(initiator):
 if not isinstance(initiator,dict)or initiator.get('type')!='script':return []
 stack=initiator.get('stack',{});frames=[]
 while stack:
  frames.extend(stack.get('callFrames',[]));stack=stack.get('parent')
 return frames
def initiator_urls(initiator):
 if not isinstance(initiator,dict):return []
 if initiator.get('type')=='parser':return [initiator.get('url')]
 if initiator.get('type')=='script':
  s=initiator.get('stack',{});out=[initiator.get('url')] if initiator.get('url') else []
  while s:
   out.extend(x.get('url')for x in s.get('callFrames',[]));s=s.get('parent')
  return out
 return []
@functools.lru_cache(maxsize=4096)
def ast_edge(file,parent,target,line,column,mode):
 if type(line)is not int or type(column)is not int or line<0 or column<0:return False
 try:return json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--edge-check',file,parent,target,str(line),str(column),mode],text=True,stderr=subprocess.DEVNULL)) is True
 except (subprocess.SubprocessError,ValueError):return False
def exact_parent(origin,url,paths,build,urls,legacy):
 parent=source_path(url,origin)
 if parent not in paths or not query_allowed(parent,urllib.parse.urlsplit(url).query,legacy) or urls is not None and url not in urls:return None
 f=(build/parent.lstrip('/')).resolve()
 return f if f.is_relative_to(build.resolve()) and f.is_file()else None
def direct_import(origin,ini,path,parents,build,target=None,urls=None,legacy=False):
 if not isinstance(ini,dict)or set(ini)!={'type','url','lineNumber','columnNumber'}or ini['type']!='script':return False
 f=exact_parent(origin,ini['url'],parents,build,urls,legacy)
 return bool(f and ast_edge(str(f),ini['url'],target or origin.geturl()+path,ini['lineNumber'],ini['columnNumber'],'static'))
def html_edge(origin,ini,owner,target,paths,build,urls,legacy):
 if ini.get('type')!='parser' or source_path(ini.get('url'),origin)!=owner:return False
 f=exact_parent(origin,ini['url'],paths,build,urls,legacy)
 return bool(f and ast_edge(str(f),ini['url'],target,ini.get('lineNumber'),ini.get('columnNumber'),'html'))
def dynamic_edge(origin,ini,target,paths,build,urls,legacy,mode='dynamic'):
 if ini.get('type')!='script':return False
 for x in initiator_frames(ini):
  url=x.get('url');f=exact_parent(origin,url,paths,build,urls,legacy)
  if f and ast_edge(str(f),url,target,x.get('lineNumber'),x.get('columnNumber'),mode):return True
 return False
def literal_document_image(owner,path,build):
 f=(build/owner.lstrip('/')).resolve()
 if not f.is_relative_to(build.resolve())or not f.is_file():return False
 return any(re.search(rb'\bsrc\s*=\s*["\']'+re.escape(path.encode())+rb'["\']',m)for m in re.findall(rb'<img\b[^>]*>',f.read_bytes(),re.I))
def exact_dependency(origin,r,v,path,d,legacy,paths,build,urls=None):
 need(r['type']==v['type'],'actual native request/response resource type')
 typ=r['type'];ini=r['initiator'];kind=ini.get('type');owner=source_path(d['frame']['url'],origin)if d else None
 actual={source_path(x,origin)for x in initiator_urls(ini)}-{None}
 if path in ICONS:
  # Explicit layout declarations and default browser favicon, not arbitrary
  # image paths added to a permissive icon-looking list.
  icons={CURRENT_DOC:{'/favicon.ico','/favicon-16.png'},LEGACY:{'/favicon.ico','/favicon-32.png','/favicon-16.png','/apple-touch-icon.png','/site.webmanifest'},PEER:{'/favicon.ico'},None:{'/favicon.ico','/favicon-16.png','/favicon-32.png'}}
  need(path in icons.get(owner,set())and typ in (('Manifest',)if path=='/site.webmanifest'else('Other','Image')) and kind in ('other','parser')and (not actual or actual=={owner}),'exact native browser icon/manifest class');return
 need(d and r['documentURL']==d['frame']['url'] and owner in (CURRENT_DOC,LEGACY,PEER),'actual native own document URL and loader')
 if path in (CURRENT_DOC,LEGACY,PEER):
  need(path==owner and typ=='Document'and kind=='other','actual own native main document');return
 need(owner!=PEER,'QA peer cannot own product dependencies')
 if not legacy:
  if path in CURRENT_FETCH:
   frames=initiator_frames(ini);pointer_url=origin.geturl()+ROOT+'pointer.mjs';app_url=origin.geturl()+ROOT+'app.mjs?viewer-theme=1';need((urls is None or {pointer_url,app_url}<=urls) and {ROOT+'pointer.mjs',ROOT+'app.mjs'}<=paths and typ=='Fetch'and kind=='script'and len(frames)>=2 and frames[0].get('url')==pointer_url and frames[0].get('functionName')=='verifiedBytes'and frames[0].get('lineNumber')==79 and any(x.get('url')==app_url and x.get('lineNumber')==218 for x in frames[1:]),'exact current verified source fetch dependency and pinned source stack');return
  if path in CURRENT_IMPORTS:
   parents=CURRENT_IMPORTS[path]&paths;need(typ=='Script' and (kind=='parser'and path==ROOT+'app.mjs'and actual=={CURRENT_DOC} and CURRENT_DOC in paths or kind=='script' and (urls is None or ini.get('url') in urls) and direct_import(origin,ini,path,parents,build,r['url'],urls,False)),'exact current module dependency, static parent and literal native line');return
  if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={CURRENT_DOC},'exact current document script');return
  if path in {ROOT+'station.css','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'}:need(typ=='Stylesheet'and kind=='parser'and actual=={CURRENT_DOC},'exact current document stylesheet');return
  if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={CURRENT_DOC} or kind=='other'and not actual) and literal_document_image(CURRENT_DOC,path,build),'exact finite current documentary image owner and source literal');return
  if path.startswith('/fonts/'):
   styles={ROOT+'station.css','/styles/technical-publication.css','/styles/theme.css','/styles/viewer-theme.css'}
   need(typ=='Font'and kind=='parser'and any(x in styles and path.encode() in pathlib.Path('public'+x).read_bytes()for x in actual),'exact current font source CSS URL');return
  raise AssertionError('unrecognized current resource dependency '+path)
 # Exact admitted native parent, Acorn declaration coordinate, HTML
 # parser source element or known finite dynamic stack call.
 if kind=='script' and urls is not None:actual={source_path(x,origin)for x in initiator_urls(ini)if x in urls}-{None}
 generated=lambda x:bool(x and re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',x))
 def font_literal():
  for url in initiator_urls(ini):
   f=exact_parent(origin,url,paths,build,urls,True)
   if f is not None and f.suffix=='.css' and any(re.search(rb'url\(\s*["\']?'+re.escape(path.encode())+rb'["\']?\s*\)',m)for m in re.findall(rb'@font-face\s*\{[^}]*\}',f.read_bytes())):return True
  return False
 def script_edge():
  parents={x for x in paths if generated(x)or x.startswith('/vendor/three/')or x==LEGACY}
  if kind=='parser':return html_edge(origin,ini,LEGACY,r['url'],paths,build,urls,True)
  if kind=='script'and 'url'in ini and 'stack'not in ini:return direct_import(origin,ini,path,parents,build,r['url'],urls,True)
  return dynamic_edge(origin,ini,r['url'],parents,build,urls,True)
 if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={LEGACY} or ini=={'type':'other'} and not actual) and literal_document_image(LEGACY,path,build),'exact finite lazy legacy documentary image owner and source literal');return
 if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and html_edge(origin,ini,LEGACY,r['url'],paths,build,urls,True),'exact legacy document script source element and coordinate');return
 if path in ('/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'):need(typ=='Stylesheet'and html_edge(origin,ini,LEGACY,r['url'],paths,build,urls,True),'exact legacy document stylesheet source element and coordinate');return
 if path==SOLVER:need(typ=='Script'and script_edge(),'legacy exact original solver import and native coordinate');return
 if path in ('/equipment/07-06/eppendorf-5810r-static.glb','/search-index.json'):
  need(typ=='Fetch'and kind=='script'and dynamic_edge(origin,ini,r['url'],{x for x in paths if generated(x)},build,urls,True),'legacy exact finite actual generated fetch source call and coordinate');return
 if path.startswith('/fonts/')or path.endswith(('.woff','.woff2')):
  need(typ=='Font'and kind=='parser'and font_literal(),'exact legacy native font CSS declaration owner');return
 if generated(path)or path.startswith('/vendor/three/'):
  need(typ==('Stylesheet'if path.endswith('.css')else'Script')and script_edge(),'actual legacy generated exact native AST or HTML dependency edge');return
 raise AssertionError('unrecognized legacy resource dependency '+path)
def exact_local_data(origin,r,d,paths,build,urls=None):
 need(d and r['type']=='Image'and r['url'].startswith('data:image/')and r['documentURL']==d['frame']['url'],'native local image exact frame role')
 legacy=source_path(d['frame']['url'],origin)==LEGACY
 need(dynamic_edge(origin,r['initiator'],r['url'],paths,build,urls,legacy,'image'),'exact same-document admitted parent native assignment of local image literal')
def native_blob_owner(page,d,r,pins,downloads):
 need(d is not None and r['method']=='GET' and r['loader']==d['frame']['loaderId']and r['frame']==d['frame']['id']and r['documentURL']==d['frame']['url'] and urllib.parse.urlsplit(d['frame']['url']).path==ROOT and r['url'].startswith('blob:'+page['origin']+'/'),'exact actual Blob native owning document, frame and loader')
 ev=d['evidence'];bs=[x for x in ev['blobs']if x['url']==r['url']];need(len(bs)==1 and sum(x['url']==r['url']for doc in page['documents']for x in doc['evidence']['blobs'])==1,'one exact Blob native document custody');b=bs[0]
 need(b['size']==b['bytes']and type(b['ordinal'])is int and type(b['revoked'])is int and b['revoked']>b['ordinal'],'exact native Blob lifecycle')
 if b['mime']=='text/javascript':
  contexts=[x for x in d['contexts']if x.get('auxData',{}).get('isDefault')is True and x.get('auxData',{}).get('frameId')==d['frame']['id']and x['origin']==page['origin']];need(len(contexts)==1,'actual default same-frame Blob context')
  parsed=[x for x in page['scripts']if x['url']==b['url']and x.get('isModule')is True and x['executionContextId']==contexts[0]['id'] and x.get('executionContextAuxData',{}).get('isDefault')is True and x.get('executionContextAuxData',{}).get('frameId')==d['frame']['id']and(x.get('bytes'),x.get('sha256'))==(pins[SOLVER]['bytes'],pins[SOLVER]['sha256'])]
  frames=initiator_frames(r['initiator']);need(frames and frames[0].get('url')==page['origin']+ROOT+'app.mjs?viewer-theme=1'and frames[0].get('functionName')=='startEppendorf'and frames[0].get('lineNumber')==219 and type(frames[0].get('columnNumber'))is int,'native source exact verified solver Blob import stack')
  need(r['type']=='Script'and len(parsed)==1 and(b['bytes'],b['sha256'])==(pins[SOLVER]['bytes'],pins[SOLVER]['sha256']),'exact native verified solver Blob and parsed module same current default document context')
 else:
  matches=[x for x in downloads if x['url']==r['url'] and x['before']['loader']==d['frame']['loaderId'] and x['before']['frame']==d['frame']['id']and x['before']['page']==page['id']and x['bytes']==b['bytes']and x['sha256']==b['sha256'] and b['mime']==('application/octet-stream'if x['file']=='forensic.utf16le'else'text/csv'if x['file'].endswith('.csv')else'application/json')]
  need(len(matches)==1,'actual native same-document download MIME and exact source Blob')
 return b
def exact_body(origin,r,v,body,w,orbit,legacy=False):
 u=urllib.parse.urlsplit(r['url']);p=u.path+'index.html'if u.path.endswith('/')else u.path
 need(r['url']==v['url']and r['method']=='GET'and v['status']==200 and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.fragment and p==body['path'] and query_allowed(p,u.query,legacy),'native exact URL/body owner')
 need(r['type']==v['type'] and r['loader']==v['loader']and(v['frame']is None or r['frame']==v['frame']),'native response role/frame/loader')
 exact=(body.get('bytes'),body.get('sha256'))==(w['bytes'],w['sha256'])
 bom=p==ORBIT and body.get('representation')=='decoded-text'and(body.get('bytes'),body.get('sha256'))==(38794,TEXT_SHA)and(w['bytes'],w['sha256'])==(38797,BOM_SHA)and(orbit['bytes'],orbit['sha256'])==(38797,BOM_SHA)
 need((exact or bom) and body.get('representation')in('decoded-text','base64-bytes'),'native exact source body '+p);return p
def transport(p,pins,build,case):
 need(set(pins)==PUB|{LEGACY},'exact full publication pin roster')
 for k,v in pins.items():
  if k==LEGACY:continue
  s=pathlib.Path('public'+k).read_bytes();need((len(s),SHA(s))==(v['sourceBytes'],v['sourceSha256']),'exact checked-out source pin '+k)
  if k in LEGACY_IMAGES:need((len(s),SHA(s))==LEGACY_IMAGES[k]==(v['bytes'],v['sha256']),'exact original legacy image source and built pin')
 expected=load(p/'status.json')['poisonReceipts'];poison=(case=='integrity')
 if poison:
  b=pathlib.Path('public'+SOLVER).read_bytes();bad=bytes([b[0]^1])+b[1:]
  need(expected==[{'path':SOLVER,'rawBytes':len(b),'rawSha256':SHA(b),'servedBytes':len(bad),'servedSha256':SHA(bad)}],'controlled poisoned actual source one-byte receipt')
 else:need(expected==[],'no uncontrolled poison')
 pages=load(p/'transport.json');orbit=load(p/'orbit-server.json');need(pages and orbit and orbit['status']==200 and(orbit['bytes'],orbit['sha256'],orbit['bom'])==(38797,BOM_SHA,'efbbbf'),'exact loopback raw BOM')
 docs={};total=ready=legacy_count=0;labels=[]
 for page in pages:
  labels.append(page['label']);origin=urllib.parse.urlsplit(page['origin']);need(origin.scheme=='http'and origin.hostname=='127.0.0.1'and origin.port and not origin.path and not origin.query and not origin.fragment and orbit['url']==page['origin']+ORBIT and not page['redirects'],'exact origin, no redirect')
  req,resp,fin,fail=page['requests'],page['responses'],page['finished'],page['failures'];owners={};observed={}
  need(set(resp)<=set(req)and set(fin)<=set(req)and set(page['bodies'])<=set(resp)and set(page['serverBodies'])<=set(page['bodies'])and all(x['requestId']in req for x in fail),'complete native network accounting')
  for d in page['documents']:
   f=d['frame'];need(d['ids']==[i for i,r in req.items()if r['loader']==f['loaderId']and r['frame']==f['id']],'exact frame request roster')
   for i in d['ids']:need(i not in owners,'duplicate document owner');owners[i]=d
  for i,r in req.items():
   u=urllib.parse.urlsplit(r['url']);named=u.path+'index.html'if u.path.endswith('/')else u.path;d=owners.get(i)
   if u.scheme in ('http','https'):
    need(u.scheme==origin.scheme and u.netloc==origin.netloc,'foreign native HTTP request forbidden')
    legacy=d is not None and urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')
    need((d is not None or named in ICONS)and i in resp and i in fin and not any(x['requestId']==i for x in fail)and i in page['bodies'],'unaccounted native HTTP request '+named)
    if page['label']=='poison'and named==SOLVER:
     need(poison and d is not None and urllib.parse.urlsplit(d['frame']['url']).path==ROOT,'controlled poison only actual current document')
     w={'bytes':expected[0]['servedBytes'],'sha256':expected[0]['servedSha256']}
    elif named in LEGACY_IMAGES:
     w=pins[named];legacy_photo_owner(named,r,resp[i],d,legacy,w)
    elif named in pins:w=pins[named]
    else:
     w=page['serverBodies'].get(i);need(w and w['path']==named,'exact retained server file')
     if named==PEER:need((w['bytes'],w['sha256'])==(len(PEER_BYTES),SHA(PEER_BYTES)),'exact QA peer only')
     else:
      generated=legacy and (re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',named) or named=='/search-index.json')
      allowed=generated or named in ICONS or legacy and (named.startswith('/fonts/') or named.startswith('/vendor/three/'))
      need(allowed,'unrecognized current/legacy HTTP resource '+named)
      dest=(build/named.lstrip('/')).resolve();need(dest.is_relative_to(build.resolve()) and dest.is_file(),'fresh standard-dist file')
      raw=dest.read_bytes();need((len(raw),SHA(raw))==(w['bytes'],w['sha256']),'independently rebuilt actual legacy generated bytes '+named)
    paths={source_path(req[j]['url'],origin)for j in d['ids'] if j in page['bodies']} if d else set()
    urls={req[j]['url'] for j in d['ids'] if j in page['bodies']} if d else set()
    try:exact_dependency(origin,r,resp[i],named,d,legacy,paths,build,urls)
    except AssertionError as error:
     if not legacy:raise
     # An unexplained first-run generated edge remains strict RED. Capture
     # its precise native URL, frame/loader, exact initiator and finite
     # expected dependency class with independently rebuilt parent bytes.
     expectedEdge=('exact legacy document parser source element'if r['initiator'].get('type')=='parser'else'exact lock-pinned static declaration source literal and coordinate'if r['initiator'].get('type')=='script'and 'url'in r['initiator']and 'stack'not in r['initiator']else'exact finite generated dynamic stack source call/literal and coordinate')
     raise AssertionError(str(error)+' | native legacy diagnostic '+json.dumps({'case':case,'path':named,'requestId':i,'request':r,'response':resp[i],'owner':d['frame']if d else None,'admittedURLs':sorted(urls),'expectedEdge':expectedEdge},sort_keys=True))from error
    observed[i]=exact_body(origin,r,resp[i],page['bodies'][i],w,orbit,legacy);total+=1
   elif u.scheme=='blob':
    b=native_blob_owner(page,d,r,pins,load(p/'downloads.json'))
    failures=[x for x in fail if x['requestId']==i];need(i in fin or b['mime']!='text/javascript'and len(failures)==1 and failures[0].get('errorText')=='net::ERR_ABORTED','actual Blob terminal')
   elif u.scheme=='data':
    need(i in fin and d is not None and not any(x['requestId']==i for x in fail),'actual local data terminal');exact_local_data(origin,r,d,{source_path(req[j]['url'],origin)for j in d['ids']if j in page['bodies']},build,{req[j]['url']for j in d['ids']if j in page['bodies']})
   else:need(r['url']=='about:blank','unaccounted native non-HTTP request')
  need(set(observed)==set(page['bodies']) and set(page['serverBodies'])<=set(observed),'complete retained actual HTTP body roster')
  for d in page['documents']:
   f=d['frame'];u=urllib.parse.urlsplit(f['url']);identity=(page['id'],f['loaderId']);ev=d['evidence'];paths={observed[i]for i in d['ids']if i in observed}
   need(identity not in docs and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.query and not u.fragment and ev['snapshot']['url']==f['url'],'native document identity');docs[identity]=d
   if u.path==LEGACY.removesuffix('index.html'):
    need(LEGACY in paths and '/equipment/07-06/eppendorf-5810r-static.glb'in paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
   if u.path==PEER:need(PEER in paths and ev['snapshot']['draws']==0 and not ev['writes'],'explicit QA peer only');continue
   need(u.path==ROOT and ROOT+'index.html'in paths  and all(x in PUB or x in ICONS for x in paths),'exact current source route only')
   if page['label']in('denied','poison'):need(ev['snapshot']['draws']==0 and not ev['writes'],'source hold before admitted native drawing');continue
   need(ev['snapshot']['draws']>0 and REQUIRED<=paths,'complete native current source transport '+str(REQUIRED-paths));ready+=1
   ctx={x['id']:x for x in d['contexts']if x.get('auxData',{}).get('isDefault')is True and x.get('auxData',{}).get('frameId')==f['id']and x['origin']==page['origin']};need(len(ctx)==1,'actual default context')
   par=[x for x in page['scripts']if x.get('isModule')is True and x.get('bytes')==pins[SOLVER]['bytes']and x.get('sha256')==pins[SOLVER]['sha256']and x['executionContextId']in ctx and x.get('executionContextAuxData',{}).get('isDefault')is True and x.get('executionContextAuxData',{}).get('frameId')==f['id'] and x['url'].startswith('blob:'+page['origin']+'/')]
   need(len(par)==1,'exact native parsed verified solver module');bs=[x for x in ev['blobs']if x['url']==par[0]['url']and x['mime']=='text/javascript'and(x['size'],x['bytes'],x['sha256'])==(pins[SOLVER]['bytes'],pins[SOLVER]['bytes'],pins[SOLVER]['sha256'])and x['revoked']>x['ordinal']];need(len(bs)==1,'native solver blob lifecycle')
 # Every native document was accounted for independently; actual role/case labels separately exact.
 need(ready>0 and legacy_count==int(case=='normal'),'actual admitted source/native legacy roster')
 return docs,pages,total,labels
def png(folder,row):
 file=folder/row['file'];b=file.read_bytes();need(SHA(b)==row['sha256'],'native exact PNG bytes');im=Image.open(file).convert('RGB');need(list(im.size)==row['bitmap']and im.width>0 and im.height>0,'native PNG size');return im
def doc(docs,row):
 k=(row['page'],row['loader']);d=docs[k];need(d['frame']['id']==row['frame'],'exact current native frame owner');return d
def same(a,b):return (a['page'],a['loader'],a['frame'])==(b['page'],b['loader'],b['frame'])
def event_match(ev,a,b,fn):
 return [x for x in ev['events']if x['trusted']is True and a['ordinal']<x['ordinal']<=b['ordinal']and fn(x)]
def compare_snapshot(docs,q):
 d=doc(docs,q);ev=d['evidence'];end=ev['snapshot']
 need(q['url']==d['frame']['url']and q['ordinal']<=end['ordinal']and q['at']<=end['at']and q['rawUnits']==units(q['raw'])and type(q['writes'])is int and q['writes']==sum(type(w['ordinal'])is int and w['ordinal']<=q['ordinal']for w in ev['writes']),'actual native current document and exact units')
 if q['phase'] in ('ready','sealed') and not q['hidden']:
  s=state(q['raw'])['checkpoint'];need(all(q['labels'][k]==v for k,v in expected_labels(q['raw']).items()),'exact native independently computed readout '+q['name'])
  need(q['values']=={'select':s['original']['mode'],**{k:str(v)for k,v in zip(('E','N','W','S'),s['masses'])},'radius':str(s['radius']),'ochre':str(s['ochre']),'slate':str(s['slate'])}and not q['dataHidden'],'exact browser source controls/state')
  need(q['phase']==('sealed'if s['sealed']else'ready'),'exact seal state')
  if q['authority']:
   need(q['authorityText']=='Exclusive virtual writer' and any(x['name']==KEY and x['granted']is True and x['options']=={'mode':'exclusive','ifAvailable':True}and x['callback']<=q['ordinal']and(x['released']is None or x['released']>q['ordinal'])for x in ev['leases']),'actual native exclusive writer')
  else:need(q['authorityText']=='Read-only virtual inspection'and q['actionDisabled']and q['importDisabled'],'native exclusive read-only viewer')
  if s['sealed']:need(q['actionDisabled'],'sealed source actions disabled')
  if not q['modal']:need(q['exportDisabled']is False,'native exact export available')
def continuous_lease(ev,start,end,required=True):
 need(type(start)is int and type(end)is int and start<=end,'native lease bracket ordering')
 active=[x for x in ev['leases']if x['granted']is True and x['callback']<=end and (x['released']is None or x['released']>start)]
 if not required:
  need(not active,'read-only native export has no local granted overlapping lease');return
 need(len(active)==1,'exactly one native granted overlapping exclusive lease')
 x=active[0];need(x['name']==KEY and x['options']=={'mode':'exclusive','ifAvailable':True}and x['options']['ifAvailable']is True and type(x['requested']) is int and type(x['callback']) is int and 0<=x['requested']<x['callback']<=start and (x['released']is None or x['released']>end),'exact continuous native source KEY exclusive lease')
 return x
def delta(docs,a,b,typ=None,payload=None,selector=None):
 need(same(a,b)and a['authority']and b['authority']and b['writes']==a['writes']+1 and b['raw']!=a['raw'],'actual one-write source transition')
 ev=doc(docs,a)['evidence'];w=ev['writes'][a['writes']]
 need(w['before']==a['raw']and w['raw']==b['raw']==w['readback']and w['rawUnits']==units(b['raw'])and a['ordinal']<w['ordinal']<=b['ordinal']and w['authority']and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack'],'actual native write prior/raw/readback/owner stack')
 continuous_lease(ev,a['ordinal'],b['ordinal'])
 if typ is not None:
  old=state(a['raw']);new=state(b['raw']);need(new['events']==old['events']+[{'action':typ,'value':payload}],'exact canonical event prefix + one typed action (no history rewrite)')
 if selector:need(event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:selector(x)and x['raw']==a['raw']),'genuine source control before native write')
 return w
def unchanged(docs,a,b,m,require_draw=False):
 need(same(a,b)and a['raw']==b['raw']and a['writes']==b['writes']and a['ordinal']<=b['ordinal'],m)
 if require_draw:need(b['draws']>a['draws'],m+' actual draw')
def expect_model(row,asset,view,raw,theme=None):
 need(row['asset']==row['scene']['asset']==asset and row['view']==view and row['snapshot']['raw']==row['scene']['raw']==raw and(theme is None or row['theme']==theme),'exact named native model role/source/raw/theme')
def exact_descendant_blur(focus,es,bl):
 need(focus=={'view':'monitor','tag':'BUTTON'},'actual focused native detached view button')
 need(len(bl)==1 and bl[0]['trusted']is True and bl[0]['targetWindow']is False and bl[0]['view']=='monitor' and bl[0]['tag']=='BUTTON' and any(x['type']=='pointerdown' and x['ordinal']<bl[0]['ordinal'] and any(y['type']=='pointerup' and y['pointerId']==x['pointerId'] and y['ordinal']>bl[0]['ordinal'] for y in es)for x in es),'actual native descendant blur between owned stationary mouse events and exact one source write')
def exact_client_width(scroll,width):
 client=scroll['client'];need(type(client)is int and 0<client<=width and 0<=width-client<=32 and scroll['doc']<=client and scroll['body']<=scroll['bodyClient']<=client and scroll['x']==0,'actual narrow page no horizontal overflow in real client width excluding native scrollbar gutter')
 return client
def exact_matte(r,g,ev):
 s=r['scene'];q=r['snapshot'];before=r['before'];matte=('#e8dfce'if r['theme']=='light'else'#302f2d');clr=r['matte']['clear']
 need(r['matte']['shared']==r['matte']['css']==matte and clr in ev['clears'] and clr==s['clear']and clr['context']==0 and clr['rgba']==g['expectedClear'] and clr['ordinal']<=s['renderOrdinal']<=q['ordinal'] and clr['ordinal']<=before['ordinal'],'exact pinned Three r182 float32 matte and native renderer context/ordinal')
 clears=ev['clears'];ords=[x['ordinal'] for x in clears];need(all(type(x)is int for x in ords) and ords==sorted(set(ords)) and [x for x in clears if x['context']==0 and x['ordinal']<=s['renderOrdinal']][-1:]==[clr],'latest same native context clear at admitted render ordinal');return bytes.fromhex(matte[1:])
def exact_label_textures(row):
 scene=row['scene'];labels=row['labelPixels'];roster={x['name']:x for x in scene['roster']};asset=scene['asset']
 names=['Authored original-card display overlay']if asset=='direct'else [x+' cardinal label'for x in ('E','N','W','S')]if asset=='teaching'else []
 need(sorted(x['name']for x in labels)==sorted(names),'exact native authored texture owner roster')
 for r in labels:
  name=r['name'];data=r['data'];need(data.startswith('data:image/png;base64,')and name in roster,'actual native texture PNG and owning raster')
  raw=base64.b64decode(data.split(',',1)[1],validate=True);im=Image.open(io.BytesIO(raw)).convert('RGBA');t=roster[name]['material']['texture'];need(im.size==(r['width'],r['height'])==(t['width'],t['height'])and SHA(im.tobytes())==t['sha256'],'native actual texture readback pixels match bound mesh digest')
  rgb=im.convert('RGB')
  if asset=='teaching':
   need(im.size==(128,96),'authored cardinal label exact raster dimensions');ink_support(rgb,(22,12,106,84),name[0],'BTS Gothic/400',60,(37,37,34),(231,223,207))
  else:
   need(im.size==(660,450),'original detached statics display overlay dimensions');bg=(231,223,207)if row['theme']=='light'else(41,39,36);fg=(37,37,34)if row['theme']=='light'else(243,233,210);need(rgb.getpixel((2,2))==bg,'actual detached monitor theme')
   # Texture is a separately authored source-card representation; exact text
   # and numeric geometry are independently verified on the actual SVG plate.
   for band in ((150,5,510,55),(0,80,660,285),(100,385,560,447)):
    crop=rgb.crop(band);need(sum(max(abs(x-y)for x,y in zip(v,fg))<=25 and max(abs(x-y)for x,y in zip(v,bg))>=40 for v in crop.getdata())>=24,'actual detached monitor content pixels')
def check_geometry(p,images,rays,docs,case,seeds):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json');images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/07-06/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and fresh reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact reciprocal native image/ray roster');initials=[r for r in load(p/'actions.json')if r.get('kind')in ('pointer-inert','focus-departure','synthetic-blur')]
 need([x['name']for x in a['initials']]==[x['name']for x in initials]and all(x['hit']['node']==43 and x['hit']['action']=='cycle'and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'exact reciprocal native initial original badge geometry')
 if case=='viewport':need([x['name']for x in a['viewport']]==['viewport-select','viewport-outer-first','viewport-zero','viewport-restore']and a['viewport'][2]=={'name':'viewport-zero','parked':True}and a['viewport'][1]['fieldWidth']==a['viewport'][3]['fieldWidth']==2.07 and a['viewport'][1]['backing']==a['viewport'][3]['backing']==[1200,400],'independent actual viewport geometry and anchored passive source label')
 else:need(a['viewport']==[],'no unrelated viewport evidence')
 want_rays=[('normal-source-cycle','mouse','cycle')]+[('normal-carrier-'+q,'mouse','cycle'+q)for q in ('E','N','W','S')]if case=='normal'else[('mouse-switch','mouse','cycle'),('pen-switch','pen','cycle'),('touch-switch','touch','cycle')]+[('carrier-'+q,k,'cycle'+q)for q,k in [('E','mouse'),('N','pen'),('W','touch'),('S','mouse')]]if case=='pointer'else[]
 need([(r['name'],r['kind'],r['action'])for r in rays]==want_rays,'exact native original and four authored action ray roster')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','detail',seeds['normal']['raw'],'light')]
 elif case=='pointer':expected=[('pointer-history','history','front',rays[-1]['after']['raw'],'light')]
 elif case=='visual':expected=[(f'{t}-{asset}-{v}',asset,v,seeds['visual']['raw'],t)for t in ('light','dark')for asset,vs in [('direct',['whole','front','rear','side','top','detail','monitor']),('history',['whole','front','rear','side','top','detail']),('teaching',['whole','top'])]for v in vs]
 elif case.startswith('narrow_'):expected=[(f"{case.split('_')[1]}-{t}-model",'direct','whole',seeds['visual']['raw'],t)for t in ('light','dark')]
 else:expected=[]
 need([r['name']for r in images]==[x[0]for x in expected],'exact actual model image roster')
 sigs={}
 for r,g,want in zip(images,a['images'],expected):
  expect_model(r,*want[1:]);im=png(p,r);q=r['snapshot'];d=doc(docs,q);ev=d['evidence'];before=r['before'];scene=r['scene']
  need(same(before,q) and r['native']=={k:q[k]for k in ('page','loader','frame')}and scene==r['afterScene']and r['geometry']==r['afterGeometry']and before['raw']==q['raw']==scene['raw']and before['writes']==q['writes']and q['authority']and q['phase']in ('ready','sealed')and q['hidden']is False and q['draws']>0 and before['ordinal']<=q['ordinal'],'actual native renderer state and image bracket')
  rgb=exact_matte(r,g,ev);need(g['asset']==scene['asset']and g['view']==r['view']and g['theme']==r['theme']and g['raw']==q['raw']and g['sourceCount']==len(scene['roster'])and len(g['samples'])==len(r['samples'])==(90 if r['asset']in ('direct','history')and r['view']=='detail'else 81),'native exact image source and reciprocal samples')
  fg=bg=fh=bh=0
  for v,h in zip(r['samples'],g['samples']):
   need(v['owner']=='ep0706-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor pixel and CPU nearest owner');distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'native visible source geometry and matte silhouette')
  sig=(r['theme'],r['asset'],r['view'],tuple(scene['camera']),tuple(scene['projection']));need(r['sha256']not in sigs or sigs[r['sha256']]==sig,'no duplicate unrelated native model');sigs[r['sha256']]=sig
  exact_label_textures(r)
 for r,g in zip(rays,a['rays']):
  typ=r['action'];slot=['cycleE','cycleN','cycleW','cycleS'].index(typ)if typ!='cycle'else None;asset='direct'if slot is None else'teaching';view='monitor'if slot is None else'top';h,j=g['hit'],g['afterHit']
  need(r['view']==view and r['theme']=='light' and r['scene']['asset']==r['afterScene']['asset']==asset and h['node']==j['node']==(43 if slot is None else slot)and h['source']is(slot is None)and h['authored']is(slot is not None)and h['action']==j['action']==typ and h['nativeUUID']==j['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid']and r['scene']['renderOrdinal']<=r['before']['ordinal'] and r['afterScene']['renderOrdinal']<=r['after']['ordinal'],'exact native original or separately authored action identity')
  aa,bb=r['before'],r['after'];w=delta(docs,aa,bb,typ,None);ev=doc(docs,aa)['evidence'];kind=r['kind']
  es=event_match(ev,aa,{**bb,'ordinal':w['ordinal']-1},lambda e:e['id']=='ep0706-model'and e['type']in ('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==aa['raw'] and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary'] is True and e['canvasTarget']is True and e['pointOwner']is True)
  ds=[x for x in es if x['type']=='pointerdown'and x['buttons']==1 and x['button']==0];us=[x for x in es if x['type']=='pointerup'and x['buttons']==0 and x['button']==0];need(len(ds)==len(us)==1 and ds[0]['pointerId']==us[0]['pointerId']and ds[0]['ordinal']<us[0]['ordinal'],'native genuine matching exact owner down and up before source write')
  if r['name']=='normal-source-cycle':exact_descendant_blur(r['focus'],es,event_match(ev,aa,{**bb,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='monitor'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==aa['raw']))
  need(bb['labels']['feature'].startswith('Original detached teaching badge'if slot is None else'Conceptual carrier '+typ[-1]),'native exact visible source or separately authored selection')
 return len(images),len(rays)
FONT_PATHS={f'BTS {f}/{w}':path for f,path in [('Century','public/fonts/tex-gyre-schola/texgyreschola-regular.otf'),('Gothic','public/fonts/urw-base35/URWGothic-Demi.otf'),('Headline','public/fonts/bodoni/BodoniMT-Compressed.ttf')]for w in ('400','700')}
FONT_PATHS['BTS Century/700']='public/fonts/tex-gyre-schola/texgyreschola-regular.otf'

@functools.lru_cache(maxsize=2048)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;region=im.crop(box);pix=list(region.getdata());d=[t-b for t,b in zip(target,bg)]
 cov=[];back=0;core=0
 for j,v in enumerate(pix):
  a=[(x-b)/c for x,b,c in zip(v,bg,d)]; valid=all(-.05<=z<=1.05 for z in a)
  back+=max(abs(x-b) for x,b in zip(v,bg))<=12
  core+=valid and max(a)>=.65 and sum(a)>=.6 and abs(j%region.width+.5-region.width/2)<=max(.5,region.width*.35)
  cov.append(tuple(a) if valid else (0,0,0))
 if not back or not core: return 'support',core,back
 # Fit all full outward Range and legal 1pix edge crop variants; use source
 # channel mean threshold for core silhouette (LCD neighboring fringes have one channel).
 refs=template_shape(font,text,size)
 best=0.;md=1.;ma=0.
 for threshold in [.26,.42,.56]:
  mask=Image.new('L',region.size);mask.putdata([255 if sum(a)/3>=threshold else 0 for a in cov])
  for ltrim,rtrim in [(0,0),(1,0),(0,1),(1,1)]:
   if mask.width-ltrim-rtrim<1:continue
   mm=mask.crop((ltrim,0,mask.width-rtrim,mask.height))
   b=mm.getbbox()
   if not b:continue
   mm=mm.crop(b);w,h=mm.size;den=sum(v!=0 for v in mm.getdata())/(w*h)
   if w*h<=8: # require native support and exact real tiny glyph context; aspect compared below
    pass
   aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
   for rw,rh,rd,bb in refs:
    a=(w/h)/(rw/rh);delta=abs(den-rd)
    score=len(aa&bb)/len(aa|bb) if aa and bb else 0
    if .28<=a<=3.6 and delta<=.34:
     best=max(best,score)
    md=min(md,delta);ma=max(ma,a)
 if (best<.28 and text in ('.',',','-')) or text=='·' or strong_dot:
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
  componentBest=0.
  rw0,rh0,_,_=refs[0]
  for threshold in (.26,.42,.56):
   pending={(j%W,j//W) for j,a in enumerate(cov) if sum(a)/3>=threshold}
   while pending:
    q=[pending.pop()];component=set(q)
    while q:
     x,y=q.pop()
     for pt in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
      if pt in pending:pending.remove(pt);component.add(pt);q.append(pt)
    X=min(x for x,y in component);Y=min(y for x,y in component);x2=max(x for x,y in component)+1;y2=max(y for x,y in component)+1;w=x2-X;h=y2-Y
    cx=(X+x2)/2;cy=(Y+y2)/2/H
    if abs(cx-W/2)>(max(.75,W*.20) if text=='·' else max(1,W*.35)) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    if text=='·' or strong_dot:
     band=(.27,.77)if text=='·'else(.52,.80);limit=max(.75,W*.20)if text=='·'else 1;minimum=.40 if text=='·'else.50
     if not any(abs(sx+1-W/2)<=limit and band[0]<=(sy+1)/H<=band[1] and all((sx+dx,sy+dy)in component and sum(cov[(sy+dy)*W+sx+dx])/3>=minimum for dx in (0,1)for dy in (0,1)) and any(max(cov[(sy+dy)*W+sx+dx])>=.65 and sum(cov[(sy+dy)*W+sx+dx])>=.6 for dx in (0,1) for dy in (0,1))for sx,sy in component):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' or strong_dot else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def source_blend(pixel,target,bg):
 d=[x-y for x,y in zip(target,bg)]
 if not all(d):return -1
 a=[(v-y)/z for v,y,z in zip(pixel,bg,d)]
 return sum(a)/3 if all(-.05<=z<=1.05 for z in a)else-1

NAV_LINKS=[('/','Build the Simulation'),('/simulations/equipment/','Equipment'),('/simulations/','Simulations')]
SERIES_LINKS=[('/simulations/equipment/','Equipment register'),('/simulations/equipment/07-06/','07-06'),('/simulations/equipment/07-06/simulator/','Original exhibit')]
def native_underlined_stem(im,box,m,role,ordinal,target,bg,key):
 need(role in ('nav','series')and m['text']in ('i','l')and key=='BTS Gothic/400'and m['size']==(16 if role=='nav'else 15)and m['link']is True and m['owner']['tag']=='A'and m['owner']['contained']is True and m['kind']=='native-range'and m['opacity']==1,'only exact native BTS Gothic regular source-owned link stem')
 d=m['decoration'];idx=d['index'];need(type(idx)is int and d['tag']=='A'and d['connected']is True and d['within']is True,'actual connected exact source link decoration owner')
 if role=='nav':
  need(type(ordinal)is int and 0<=ordinal<len(NAV_LINKS)and idx==0 and m['node']==0 and m['owner']['rootTag']=='A','exact source nav link owner');href,text=NAV_LINKS[ordinal]
 else:
  need(ordinal==0 and 0<=idx<len(SERIES_LINKS)and m['node']==2*idx and m['owner']['rootTag']=='P','exact source series link owner');href,text=SERIES_LINKS[idx]
 need(d['href']==href and d['text']==text and text[m['begin']:m['end']]==m['text'] and d['line']=='underline'and d['style']=='solid'and d['offset']=='3px'and d['thickness']=='auto'and rgb_css(d['color'])==tuple(target),'exact native source link text, range and computed underline')
 x0,y0,x1,y1=box;need(x1>x0 and y1-y0>=5,'native link glyph and bottom decoration domain')
 need(member_glyph_fit(im,box,m['text'],key,m['size'],target,bg)[0]=='shape','only original whole crop shape contaminated by separated underline')
 vals=[source_blend(im.getpixel((x,y1-1)),target,bg)for x in range(x0,x1)]
 need(min(vals)>=.49 and max(vals)>=.95,'one full-width actual bottom source-color underline row')
 need(all(max(abs(a-b)for a,b in zip(im.getpixel((x,y)),bg))<=12 for y in range(y1-4,y1-1)for x in range(x0,x1)),'exact preceding three complete paper rows separate underline from source glyph')
 # Remove exactly the isolated bottom decoration row; retain all original
 # glyph pixels and unchanged pinned silhouette/core test, not arbitrary padding.
 return ink_support(im,(x0,y0,x1,y1-1),m['text'],key,m['size'],target,bg)
def verify_overview(p,x,model,docs,reader=png):
 initial=x['initial'];n=x['native'];q=model['snapshot'];ev=doc(docs,n)['evidence'];before=n['before'];after=n['after'];scene=model['scene']
 need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==scene and before['raw']==after['raw']==q['raw'] and before['rawUnits']==after['rawUnits']==units(q['raw']) and before['authority'] and after['authority'] and before['writes']==after['writes']==q['writes']==0 and q['ordinal']<=before['ordinal']<=after['ordinal']<=ev['snapshot']['ordinal'],'actual overview native source owner')
 r=initial['rect'];width,height,dpr=initial['viewport'];box=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])];client=initial['doc'][2]
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'ep0706-chart'if x['selector']=='#ep0706-chart'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
 exact_client_width({'doc':initial['doc'][0],'body':initial['doc'][3],'client':client,'bodyClient':initial['doc'][4],'x':initial['scroll'][0]},width)
 out=reader(p,x);need(out.size==(box[2]-box[0],box[3]-box[1]) and x['tiles'],'actual overview exact full extent')
 row=box[1];last=before
 for i,t in enumerate(x['tiles']):
  need(t['file']==f"overview-tile-{x['name']}-{i:02d}-{t['sha256']}.png" and t['bitmap']==[width,height],'native overview viewport identity')
  pre,post=t['before'],t['after'];a,b=t['beforeState'],t['afterState']
  need(pre==post and all(pre[k]==initial[k] for k in initial if k!='scroll') and t['beforeScene']==t['afterScene']==scene and t['frame']==n['frame'] and t['loader']==n['loader'] and a['raw']==b['raw']==q['raw'] and a['rawUnits']==b['rawUnits']==units(q['raw']) and a['authority'] and b['authority'] and a['writes']==b['writes']==0 and a['url']==b['url']==ev['snapshot']['url'] and last['ordinal']<=a['ordinal']<=b['ordinal']<=after['ordinal'] and last['at']<=a['at']<=b['at']<=after['at'],'actual native overview stable tile/layout/current custody')
  sx,sy=pre['scroll'];need(sx==0 and type(sy)is int and sy<=row<sy+height,'exact native overview scroll row')
  end=min(box[3],sy+height);clip=[box[0],row-sy,box[2],end-sy];dest=[0,row-box[1]]
  need(t['clip']==clip and t['dest']==dest and end>row,'exact non-overlapping native overview row coverage')
  im=reader(p,t);want=im.crop(clip);got=out.crop((0,dest[1],out.width,dest[1]+want.height));need(ImageChops.difference(want,got).getbbox() is None,'exact actual viewport pixels compose full overview')
  row=end;last=b
 need(row==box[3],'native overview complete bottom extent')
def verify_overviews(p,rows,images,docs,case):
 if not case.startswith('narrow_'):need(rows==[],'no unrelated native overviews');return 0
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('chart','#ep0706-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact narrow native overview roster')
 for x in rows:
  need(x['file']=='overview-'+x['name']+'.png'and x['viewport']==[width,844,1],'exact overview file/native viewport')
  model=next(r for r in images if r['name']==f"{width}-{x['theme']}-model");verify_overview(p,x,model,docs)
 return len(rows)
def rgb_css(s):
 a=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(a,'native CSS RGB');return tuple(map(int,a.groups()))
def expected_plate(id,report,dark):
 out=[];add=lambda tag,attrs,text=None:out.append((tag,attrs,text))
 def text(x,y,v,anchor='start',cls=None):add('text',{'x':x,'y':y,'text-anchor':anchor,**({'class':cls}if cls else{})},str(v))
 def line(x,y,X,Y,cls='axis'):add('line',{'x1':x,'y1':y,'x2':X,'y2':Y,'class':cls})
 def circle(x,y,r,cls):add('circle',{'cx':x,'cy':y,'r':r,'class':cls})
 def rect(x,y,w,h,cls):add('rect',{'x':x,'y':y,'width':w,'height':h,'class':cls})
 def polygon(points,cls):add('polygon',{'points':' '.join(','.join(jsnum(v)for v in x)for x in points),'class':cls})
 if id=='raster':
  d=report['original']['drawing'];text(20,40,'Equal opposing moments'if report['original']['mode']=='zero'else'Unequal opposing moments');line(54,200,506,200);polygon([(280,200),(255,241),(305,241)],'structure')
  for p in d['points']:
   x=280+p['xM']*390;y=200-9*p['forceDownN'];line(x,y,x,191,'measure');polygon([(x,196),(x-9,181),(x+9,181)],'arrow-head');text(x,y-12,p['id']+' '+str(p['forceDownN'])+' N','middle');text(x,238,fmt(p['xM'],6)+' m','middle')
  text(280,279,'Moment sum: '+fmt(d['netMomentNm'],6)+' N·m','middle')
 elif id=='tile':
  b=report['balance'];text(20,39,'Four cardinal point masses')
  for r in (32,64,96):circle(185,220,r,'guide')
  line(185-3.4*32,220,185+3.4*32,220);line(185,220-3.4*32,185,220+3.4*32)
  for slot,x,y in [('E',326,228),('N',185,80),('W',44,228),('S',185,375)]:text(x,y,slot,'middle')
  for p in b['points']:
   x=185+p['position'][0]*32;y=220-p['position'][1]*32;circle(x,y,16+2*p['mass'],'mass-dot');text(x,y+10,p['mass'],'middle','cell-label')
  text(430,132,'Resultant','middle');circle(430,220,64,'guide');line(366,220,494,220,'guide');line(430,156,430,284,'guide')
  if b['zeroVector']:circle(430,220,8,'zero-dot')
  else:
   vx,vy=b['vector'];mag=math.hypot(vx,vy);dx,dy=vx/mag,-vy/mag;length=16+min(44,mag*2);x=430+dx*length;y=220+dy*length;line(430,220,x,y,'vector');polygon([(x,y),(x-dx*14-dy*7,y-dy*14+dx*7),(x-dx*14+dy*7,y-dy*14-dx*7)],'arrow-head')
  text(280,416,'Vector ('+', '.join(map(str,b['vector']))+') · total '+str(b['total']),'middle')
 elif id=='trace':
  f=report['fractions'];text(20,40,'Separate token accounting');text(20,78,'Fixed pool: 12 ochre + 8 slate')
  for i,a in enumerate(f['trays']):
   y=112+i*100;text(50,y,'Tray '+a['id']+': '+str(a['ochre'])+' ochre + '+str(a['slate'])+' slate');rect(50,y+13,460,30,'outline-bar')
   if a['ochre']:rect(50,y+13,460*a['ochre']/20,30,'ochre-bar')
   if a['slate']:rect(50+460*a['ochre']/20,y+13,460*a['slate']/20,30,'slate-bar')
  text(280,345,'Conservation residual: '+str(f['residual']['total']),'middle')
 else:raise AssertionError('exact plot role')
 return out
def path_tokens(d):
 pattern=r'[ML]|[-+]?(?:\d+\.?\d*|\.\d+)(?:[eE][-+]?\d+)?';need(not re.sub(pattern,'',d).strip(),'only actual authored SVG path verbs and numbers');return re.findall(pattern,d)
def plates_verify(data,seeds):
 need(set(data)=={'null','visual','normal'},'exact modeled source plate roles');checks=0
 for k,plates in data.items():
  need(set(plates)=={'raster','tile','trace'},'exact source three modeled plates')
  for id,rows in plates.items():
   expected=expected_plate(id,independent_report(seeds[k]['raw']),False);need(len(rows)==len(expected),'exact source chart child roster')
   for p,(tag,attrs,text)in zip(rows,expected):need(p['tag']==tag and p['textContent']==text,'exact source chart tag/text');attrs_match(p['attrs'],attrs);checks+=1
 return checks
def attrs_match(actual,expected):
 need(set(actual)==set(expected),'exact SVG attributes roster')
 for k,v in expected.items():
  q=actual[k]
  if type(v)in(int,float):need(abs(float(q)-v)<=1e-8,'exact SVG numeric coordinate '+k)
  elif k=='points':
   vals=lambda z:[float(w)for w in re.split(r'[, ]+',z.strip())];a,b=vals(q),vals(v);need(len(a)==len(b)and all(abs(x-y)<=1e-8 for x,y in zip(a,b)),'exact SVG polygon points')
  elif k=='d':
   a=path_tokens(q);b=path_tokens(v);need(len(a)==len(b),'native SVG exact path topology')
   for x,y in zip(a,b):
    if y in ('M','L'):need(x==y,'native path verb')
    else:need(abs(float(x)-float(y))<=1e-8,'native path exact independent trace coordinate')
  else:need(q==v,'exact SVG authored attribute '+k)
def svg_layout(plot,expected,mode):
 id=plot['id'].removeprefix('ep0706-');vb={'raster':[0,0,560,304],'tile':[0,0,560,442],'trace':[0,0,560,370]}[id]
 need(plot['id']=='ep0706-'+id and plot['role']=='img'and plot['tag']=='svg'and plot['connected'] is True and plot['viewBox']==vb,'actual exact native SVG role/viewBox')
 t=plot['ctm'];need(len(t)==6 and all(type(v)in(int,float)and math.isfinite(v)for v in t)and t[0]>0 and t[0]==t[3]and t[1]==t[2]==0,'native uniform actual SVG screen CTM')
 r=plot['rect'];sx,sy,doc,client,body=plot['scroll'];need(sx==0 and doc<=client and body<=client and 0<=r['x']<r['x']+r['w']<=client+.5 and plot['viewport'][2]==1,'native SVG real client viewport')
 need(abs(t[0]-min((r['w']-2)/vb[2],(r['h']-2)/vb[3]))<1e-6 and r['x']<=t[4]<=r['x']+2 and r['y']<=t[5]<=r['y']+2,'exact actual CSS SVG content-box and CTM')
 need(len(plot['children'])==len(expected),'exact painted SVG child roster')
 for i,(a,(tag,attrs,text))in enumerate(zip(plot['children'],expected)):
  need(a['ordinal']==i and a['tag']==tag and a['text']==text and a['owner'] is True and a['ctm']==t and a['css']['opacity']=='1'and a['css']['display']!='none'and a['css']['visibility']=='visible','exact native SVG element owner, order, text and CTM');attrs_match(a['attrs'],attrs)
 return id,t
def palette(mode):
 return {'ink':(37,37,34),'accent':(128,83,39),'strong':(41,39,36),'weak':(121,83,45),'grid':(136,125,110),'rule':(165,154,133),'paper':(240,233,217),'bg':(231,223,207)} if mode=='light'else{'ink':(243,233,210),'accent':(213,173,115),'strong':(243,233,210),'weak':(227,180,111),'grid':(132,122,109),'rule':(130,119,108),'paper':(37,36,32),'bg':(48,46,41)}
SHAPES={'axis':('ink',2.5,'none',None),'guide':('grid',1.5,'4px, 5px',None),'structure':('ink',1.5,'none','rule'),'measure':('ink',3,'none',None),'arrow-head':(None,None,None,'accent'),'mass-dot':('ink',2,'none','weak'),'vector':('accent',5,'none',None),'zero-dot':('ink',2,'none','accent'),'outline-bar':('ink',2,'none',None),'ochre-bar':(None,None,None,'weak'),'slate-bar':(None,None,None,'strong')}
def svg_style(css,cls,mode,tag):
 colors=palette(mode);need(cls in SHAPES,'known exact source SVG shape class');stroke,width,dash,fill=SHAPES[cls]
 if stroke:need(rgb_css(css['stroke'])==colors[stroke] and abs(float(css['strokeWidth'].removesuffix('px'))-width)<1e-8 and css['dash']==dash and float(css['strokeOpacity'])==1.,'exact source stroke palette, width, opacity and dash')
 else:need(css['stroke']=='none','source no stroke')
 # SVG line fill is a CSS defaults field but has no fill area.
 if tag!='line':need((css['fill']=='none'if fill is None else rgb_css(css['fill'])==colors[fill])and float(css['fillOpacity'])==1.,'exact source fill palette and opacity')
 return colors[stroke]if stroke else None,colors[fill]if fill else None
def svg_ink_points(frame,x,y,target,bg,radius=2,opacity=1.):
 ix,iy=round(x),round(y);need(0<=ix<frame.width and 0<=iy<frame.height,'actual visible exact stroke sample')
 need(max(abs(a-b)for a,b in zip(target,bg))>=38,'independent source foreground contrast');d=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in d);out=set()
 for Y in range(max(0,iy-radius),min(frame.height,iy+radius+1)):
  for X in range(max(0,ix-radius),min(frame.width,ix+radius+1)):
   q=frame.getpixel((X,Y));f=sum((a-b)*v for a,b,v in zip(q,bg,d))/den
   if .35*opacity<=f<=1.12 and max(abs(a-b-f*v)for a,b,v in zip(q,bg,d))<=24:out.add((X,Y))
 return out
def svg_distinct_pixel(frame,x,y,target,bg,radius=2,opacity=1.):return bool(svg_ink_points(frame,x,y,target,bg,radius,opacity))
def distributed_stroke(frame,pts,xy,st,bg,tag,cls,scale):
 # Drawn support must span the independent path, not its intersection with
 # one unrelated pixel. Preserve the existing per-pixel antialias limit.
 samples=[svg_ink_points(frame,*xy(x,y),st,bg,2)for x,y in pts];hits=sum(bool(q)for q in samples);allpixels=set().union(*samples)
 if tag=='circle':
  groups=[samples[i:i+8]for i in range(0,32,8)];occupied=sum(any(g)for g in groups)
  need(hits>=(8 if cls=='guide'else 17)and occupied>=(3 if cls=='guide'else 4)and len(allpixels)>= (6 if cls=='guide'else 9),'distributed native circle ink across source sectors')
 elif tag=='line':
  need(hits>= (3 if cls=='guide'else 5)and any(samples[:3])and any(samples[-3:])and len(allpixels)>=3,'distributed native line ink on source segment')
  if cls!='guide':
   centers=[xy(*q)for q in pts];length=math.dist(centers[0],centers[-1]);need(max((math.dist(a,b)for a in allpixels for b in allpixels),default=0)>=max(2,length*.55-2),'separated native solid stroke support')
 elif tag=='polygon':need(hits>=2 and len(allpixels)>=3,'distributed source polygon edge ink')
 elif tag=='rect':
  # Outlined allocation bars are subsequently overpainted inside; retain
  # visible support on both separated horizontal sides and source ends.
  need(hits>=4 and any(samples[i]for i in (0,2,4))and any(samples[i]for i in (1,3,5))and len(allpixels)>=4,'distributed outline-bar perimeter')
 else:raise AssertionError('unknown native stroke topology')
 return hits
def svg_text_geometry(a,attrs,text,t,size,viewport_width=None):
 # Pinned font advances provide an independent bound on native SVG text
 # placement. Both actual SVG geometry and actual DOM Range must agree.
 z=a['nativeText'];need(type(z)is dict and set(z)=={'bbox','length','anchor'} and z['anchor']==attrs['text-anchor'] and z['anchor']in ('start','middle'),'exact authored text-anchor and native SVG metrics')
 fs=size/t[0];f=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],round(fs*64));advance=lambda s:f.getlength(s)/64
 ref=advance(text);length=z['length'];need(finite_number(length)and length>0 and abs(length-ref)<=max(.08*fs,.018*ref),'native text length matches independently bundled glyph advances')
 left=attrs['x']-(length/2 if z['anchor']=='middle'else 0);base=attrs['y'];box=z['bbox'];row=a['rect']
 need(all(finite_number(box[k])for k in ('x','y','w','h'))and abs(box['x']-left)<=fs*.12 and abs(box['w']-length)<=fs*.2 and .6*fs<=box['h']<=1.45*fs and -.99*fs<=box['y']-base<=-.48*fs and 0<=box['y']+box['h']-base<=.45*fs,'native SVG bbox pinned to exact source anchor and baseline')
 tx=lambda x:t[4]+x*t[0];ty=lambda y:t[5]+y*t[3]
 screen={'x':tx(box['x']),'y':ty(box['y']),'w':box['w']*t[0],'h':box['h']*t[3]};need(all(abs(screen[k]-row[k])<=.25 for k in screen),'native transformed row BBox and actual rect exact')
 previous=None;used=set();paintedMode=None
 narrow=viewport_width==320 and abs(fs-28)<1e-9 and .50<=t[0]<=.51;baseline=ty(base)
 for i,g in enumerate(a['glyphs']):
  start,end,extent,rng,r=g['start'],g['end'],g['extent'],g['range'],g['rect'];need(len(start)==len(end)==2 and all(finite_number(v)for v in start+end)and all(finite_number(q[k])for q in (extent,rng,r)for k in ('x','y','w','h'))and finite_number(g['advance'])and g['rotation']==0,'exact finite native per-character shape positions')
  nativeAdv=end[0]-start[0];expectedAdv=advance(text[:i+1])-advance(text[:i]);expectedStart=left+advance(text[:i]);tol=max(.10*fs,.02*abs(expectedStart-left))
  need(abs(start[0]-expectedStart)<=tol and abs(start[1]-base)<1e-3 and abs(end[1]-base)<1e-3 and nativeAdv>0 and abs(nativeAdv-g['advance'])<.15 and abs(nativeAdv-expectedAdv)<=max(.12*fs,.04*abs(expectedAdv))and (previous is None or abs(start[0]-previous)<=fs*.13),'native character advance and start/end pinned to exact source anchor/baseline')
  previous=end[0];strict=abs(extent['y']-box['y'])<=.25 and abs(extent['h']-box['h'])<=.25
  # Chromium narrow 320, source 28px Gothic text paints exactly one CSS
  # pixel less above the same baseline/bottom in glyph extent than row BBox.
  # Require exact observed absolute metrics, not a generic +/-1px allowance.
  closepaint=lambda a,b:abs(a-b)<=1/64
  metrics=(baseline-row['y'],row['h'],row['y']+row['h']-baseline,baseline-screen['y'],screen['h'],screen['y']+screen['h']-baseline,baseline-ty(extent['y']),extent['h']*t[3],ty(extent['y']+extent['h'])-baseline)
  painted=narrow and all(closepaint(a,b)for a,b in zip(metrics,(11,15,4,11,15,4,10,14,4)))
  mode='strict'if strict else'painted'if painted else None
  need(mode is not None and (paintedMode is None or paintedMode==mode) and abs(extent['x']-start[0])<=fs*.11 and abs(extent['w']-nativeAdv)<=fs*.15,'native glyph extent and source row baseline consistency or exact narrow coherent painted mode')
  paintedMode=mode
  transformed={'x':tx(extent['x']),'y':ty(extent['y']),'w':extent['w']*t[0],'h':extent['h']*t[3]};need(all(abs(transformed[k]-r[k])<.25 for k in transformed)and all(abs(rng[k]-r[k])<=max(1.,size*.08)for k in r),'actual native DOM Range, extent and CTM share one glyph crop')
  if mode=='painted':
   need(all(closepaint(transformed[k],r[k])and closepaint(rng[k],r[k])for k in ('y','h')),'exact narrow painted glyph transformed extent and independent native Range Y/height')
  identity=tuple(round(r[k],4)for k in ('x','y','w','h'));need(identity not in used,'native glyph range never reused');used.add(identity)
 need(previous is not None and abs(previous-left-length)<=fs*.13,'native complete character run ends at authored anchor/length')
def distributed_fill(frame,tag,attrs,xy,scale,cls,target,bg):
 # Source geometry defines the exact admissible interior. Avoid stroke edges
 # and sample actual opaque interior pixels, not arbitrary nearby ink.
 need(cls in SHAPES and SHAPES[cls][3] is not None and finite_number(scale)and scale>0,'exact source filled shape')
 d=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in d);contrast=max(abs(v)for v in d)
 need(contrast>=25 and den>0,'independent source fill contrast')
 stroke=SHAPES[cls][1]or 0
 inset=max(.55,stroke*scale/2+.45)
 if tag=='circle':
  cx,cy=xy(attrs['cx'],attrs['cy']);r=attrs['r']*scale
  need(cls in ('mass-dot','zero-dot')and r>inset,'exact source filled circle')
  bounds=(cx-r,cy-r,cx+r,cy+r)
  inside=lambda x,y:math.hypot(x-cx,y-cy)<=r-inset
  group=lambda x,y:int(x>=cx)+2*int(y>=cy)
  minimum=.52 if cls=='mass-dot'else .72;connection=.18 if cls=='mass-dot'else .55;sector=.22 if cls=='mass-dot'else .48;groups=3 if cls=='mass-dot'else 4
 elif tag=='rect':
  x,y=xy(attrs['x'],attrs['y']);X,Y=xy(attrs['x']+attrs['width'],attrs['y']+attrs['height']);need(cls in ('ochre-bar','slate-bar')and X-x>inset*2 and Y-y>inset*2,'exact source filled allocation extent')
  bounds=(x,y,X,Y)
  inside=lambda a,b:x+inset<=a<=X-inset and y+inset<=b<=Y-inset
  group=lambda a,b:min(2,int(3*(a-x)/(X-x)))
  minimum=.78;connection=.56;sector=.48;groups=3
 elif tag=='polygon':
  v=[xy(*[float(q)for q in z.split(',')])for z in attrs['points'].split()]
  need(cls in ('structure','arrow-head')and len(v)==3,'exact source triangular fill')
  edges=list(zip(v,v[1:]+v[:1]));signed=sum(a*d-b*c for (a,b),(c,d)in edges);need(abs(signed)>0,'nondegenerate exact source triangle')
  direction=1 if signed>0 else-1
  def inside(x,y):
   return all(direction*((c-a)*(y-b)-(d-b)*(x-a))/math.hypot(c-a,d-b)>=inset for (a,b),(c,d) in edges)
  bounds=(min(x for x,y in v),min(y for x,y in v),max(x for x,y in v),max(y for x,y in v))
  # Barycentric sectors partition actual source triangle around the three
  # vertices. Tiny arrowheads still require a contiguous core of multiple pixels.
  group=lambda x,y:min(range(3),key=lambda i:(x-v[i][0])**2+(y-v[i][1])**2)
  minimum=.66;connection=.40;sector=.30;groups=2
 else:raise AssertionError('unknown source fill geometry')
 x,y,X,Y=bounds;need(0<=x<X<=frame.width and 0<=y<Y<=frame.height,'actual source fill extent within compositor bitmap')
 eligible=set();colored=set();sectors={};observed={}
 for j in range(math.floor(y),math.ceil(Y)):
  for i in range(math.floor(x),math.ceil(X)):
   if not inside(i+.5,j+.5):continue
   point=(i,j);eligible.add(point);g=group(i+.5,j+.5);sectors[g]=sectors.get(g,0)+1
   q=frame.getpixel(point);alpha=sum((c-b)*v for c,b,v in zip(q,bg,d))/den
   if max(abs(c-a)for c,a in zip(q,target))<=35 and .68<=alpha<=1.18 and max(abs(c-b-alpha*v)for c,b,v in zip(q,bg,d))<=24 and max(abs(c-b)for c,b in zip(q,bg))>=.5*contrast:
    colored.add(point);observed[g]=observed.get(g,0)+1
 n=len(eligible);count=len(colored);need(n>=4 and count>=max(4,math.ceil(minimum*n)),'actual source interior filled pixel area, not isolated or erased color')
 # Connected evidence is measured on the exact native pixel grid; four
 # adjacent directions prevent sparse isolated colored points from passing.
 unseen=set(colored);largest=0
 while unseen:
  stack=[unseen.pop()];size=0
  while stack:
   a,b=stack.pop();size+=1
   for q in ((a-1,b),(a+1,b),(a,b-1),(a,b+1)):
    if q in unseen:unseen.remove(q);stack.append(q)
  largest=max(largest,size)
 need(largest>=max(3,math.ceil(connection*n)),'actual contiguous source interior color block')
 occupied=sum(observed.get(k,0)>=max(1,math.ceil(v*sector))for k,v in sectors.items())
 need(len(sectors)>=groups and occupied>=groups,'distributed actual source interior color in separated shape sectors')
 return count
def svg_native_pixels(frame,plot,expected,mode):
 id,t=svg_layout(plot,expected,mode);colors=palette(mode);bg=colors['bg'];ink=colors['ink'];need(rgb_css(plot['cssBackground'])==bg,'exact native SVG paper')
 xy=lambda x,y:(t[4]+x*t[0],t[5]+y*t[3]);glyphs=support=0;textrows=[]
 for a,(tag,attrs,text)in zip(plot['children'],expected):
  css=a['css'];cls=attrs.get('class','')
  if tag!='text':
   st,fl=svg_style(css,cls,mode,tag);pts=[]
   if tag=='line':
    X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')];pts=[(X+(U-X)*q,Y+(V-Y)*q)for q in (.09,.17,.26,.39,.51,.63,.74,.86,.93)]
   elif tag=='circle':
    x,y,r=[attrs[k]for k in ('cx','cy','r')];pts=[(x+r*math.cos(i*math.pi/16),y+r*math.sin(i*math.pi/16))for i in range(32)]
   elif tag=='polygon':
    v=[[float(q)for q in z.split(',')]for z in attrs['points'].split()];pts=[((x+X)/2,(y+Y)/2)for (x,y),(X,Y)in zip(v,v[1:]+v[:1])]
   elif tag=='rect':
    x,y,w,h=[attrs[k]for k in ('x','y','width','height')];pts=[(x+w*q,y+z*h)for q in (.2,.5,.8)for z in (0,1)]+[(x+w*q,y+h*.5)for q in (0,1)]
   else:raise AssertionError('unknown SVG shape')
   if st:
    hits=distributed_stroke(frame,pts,xy,st,bg,tag,cls,t[0]);support+=hits
   if fl:
    support+=distributed_fill(frame,tag,attrs,xy,t[0],cls,fl,bg)
   need(not a['glyphs'] and a['nativeText'] is None,'nontext SVG child cannot claim glyphs');continue
  face=css['font'].replace('"','').split(',')[0].strip();size=float(css['size'][:-2])*t[0];authored=26 if cls=='cell-label'else 28 if plot['viewport'][0]<=480 else 26;target=colors['paper']if cls=='cell-label'else ink;glyphbg=colors['weak']if cls=='cell-label'else bg
  need(face=='BTS Gothic'and css['weight']=='400'and float(css['size'][:-2])==authored and size>=12 and any(f['family'].replace('"','')==face and f['weight']in ('normal','400')and f['status']=='loaded'for f in plot['fonts']),'native exact loaded source SVG face and actual effective size')
  need(rgb_css(css['fill'])==target and ''.join(g['text']for g in a['glyphs'])==text,'native source exact text fill and glyph roster')
  svg_text_geometry(a,attrs,text,t,size,plot['viewport'][0])
  row=a['rect'];need(all(not (min(row['x']+row['w'],q['x']+q['w'])-max(row['x'],q['x'])>1 and min(row['y']+row['h'],q['y']+q['h'])-max(row['y'],q['y'])>1)for q in textrows),'separate exact native text role boxes');textrows.append(row)
  last=None
  for i,g in enumerate(a['glyphs']):
   need(g['ordinal']==i and g['owner']['root']==plot['id']and g['owner']['within'] is True and g['owner']['node']=='text'and g['owner']['connected'] is True,'native SVG glyph exact owning row')
   r=g['rect'];need(last is None or r['x']>=last-1,'ordered non-reused native glyph extents');last=r['x']+r['w']
   if g['text'].isspace():continue
   need(row['x']-1<=r['x'] and r['x']+r['w']<=row['x']+row['w']+1 and row['y']-1<=r['y'] and r['y']+r['h']<=row['y']+row['h']+1,'native glyph owning extent')
   box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']));need(0<=box[0]<box[2]<=frame.width and 0<=box[1]<box[3]<=frame.height,'native SVG glyph crop')
   ink_support(frame,box,g['text'],'BTS Gothic/400',size,target,glyphbg);glyphs+=1
 need(glyphs>0 and support>0,'native chart text and geometry pixel evidence');return glyphs,support
def charts_verify(p,rows,docs,case,seeds):
 rows=[r for r in rows if r['kind']=='chart'];ids=['projection','network','trace']
 names=['normal-'+s for s in ids]if case=='normal'else [t+'-'+s for t in ('light','dark')for s in ids]if case=='visual'else [case.split('_')[1]+'-'+t+'-'+s for t in ('light','dark')for s in ids]if case.startswith('narrow_')else []
 need([r['name']for r in rows]==names,'complete actual native three-chart roster');glyphs=0;pixels=0
 for r in rows:
  a,b=r['before'],r['snapshot'];unchanged(docs,a,b,'native chart exact retained journal');need(r['native']=={k:b[k]for k in ('page','loader','frame')}and r['nativePlot']==r['afterPlot']and r['scene']==r['afterScene']and a['authority']and b['authority'],'actual native chart source renderer ownership')
  raw=seeds['normal']['raw']if case=='normal'else seeds['visual']['raw'];need(a['raw']==b['raw']==raw,'exact chart source journal');sr=r['scrollRestoration'];origin,rest=sr['origin'],sr['restored'];need(origin['scroll']==rest['scroll']and origin['state']['raw']==rest['state']['raw']==raw and origin['state']['writes']==rest['state']['writes']==a['writes']==b['writes']and origin['state']['ordinal']<=a['ordinal']<=b['ordinal']<=rest['state']['ordinal'],'actual stable source record across SVG scroll and exact restoration')
  q=r['nativePlot'];im=png(p,r);full=r['composed'];frame=png(p,full);rect=q['rect'];clip=[math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['x']+rect['w']),math.ceil(rect['y']+rect['h'])]
  need(full['clip']==clip and ImageChops.difference(frame.crop(clip),im).getbbox()is None,'exact native composed SVG pixel crop')
  expected=expected_plate(r['id'],independent_report(raw),r['theme']=='dark');g,n=svg_native_pixels(frame,q,expected,r['theme']);glyphs+=g;pixels+=n
 return len(rows),glyphs,pixels
def exact_narrow_layout(layout,width,theme):
 client=exact_client_width(layout['scroll'],width);need(layout['viewport']==[width,844,1]and layout['theme']==theme,'native narrow whole layout context')
 rows=layout['rows'];paths={}
 for x in rows:
  p=tuple(x['path']);q=x['rect'];need(p not in paths and all(type(i)is int and i>=0 for i in p) and len(q)==4 and all(type(v)in(int,float)and math.isfinite(v)for v in q) and q[0]<=q[2]and q[1]<=q[3] and type(x['client'])is int and type(x['scroll'])is int and x['client']>=0 and x['scroll']>=0 and x['connected']is True and type(x['visible'])is bool,'native complete typed layout census');paths[p]=x
 need(() in paths and paths[()]['tag']=='HTML' and paths[()]['client']==layout['scroll']['client'] and paths[()]['scroll']==layout['scroll']['doc'],'document root exact')
 body=[x for x in rows if x['tag']=='BODY'];need(len(body)==1 and tuple(body[0]['path'])==(1,) and (0,)in paths and paths[(0,)]['tag']=='HEAD' and body[0]['client']==layout['scroll']['bodyClient'] and body[0]['scroll']==layout['scroll']['body'],'body client exact')
 def path(x):return tuple(x['path'])
 def under(p,q):return len(p)>=len(q)and p[:len(q)]==q
 def inside(x):return 0<=x['rect'][0]<x['rect'][2]<=client
 def contained(x,y):
  a,b=x['rect'],y['rect'];return b[0]<=a[0]<a[2]<=b[2]and b[1]<=a[1]<a[3]<=b[3]
 clipping=('auto','scroll','hidden','clip')
 for p,x in paths.items():need(all(p[:n]in paths for n in range(len(p))),'native complete owner ancestry')
 for p in paths:
  # Native full light-DOM query includes every sibling (even hidden or display:contents).
  children=sorted(q[-1]for q in paths if len(q)==len(p)+1 and q[:-1]==p);need(children==list(range(len(children))),'native complete ordered sibling census')
 def ancestors(x):return [paths[path(x)[:n]]for n in range(len(path(x)))]
 required={'ep0706-custody':'MAIN','ep0706-chart':'SECTION','ep0706-file':'INPUT','ep0706-model':'CANVAS','ep0706-host':'DIV','ep0706-raster':'svg','ep0706-tile':'svg','ep0706-trace':'svg',**{'ep0706-'+k:'SELECT'for k in ('select','E','N','W','S','radius','ochre','slate')},**{'ep0706-'+k:'BUTTON'for k in ('cycle','inspect','reset','resetBalance','resetFractions','download','report','seal','repair','legacy-json')}}
 found={}
 for k,tag in required.items():
  xs=[x for x in rows if x['id']==k];need(len(xs)==1 and xs[0]['visible'] and xs[0]['tag']==tag and inside(xs[0]),'exact visible native typed owner '+k);found[k]=xs[0]
 main=found['ep0706-custody'];chart=found['ep0706-chart'];host=found['ep0706-host'];canvas=found['ep0706-model']
 need(path(main)[:-1]==path(body[0]) and path(chart)[:-1]==path(main) and path(canvas)[:-1]==path(host) and contained(canvas,host),'exact native main/chart/host/canvas ancestry and contained canvas')
 def clips(x):
  return [z for z in ancestors(x)if z['overflowX']in clipping or z['overflowY']in clipping]
 for k,x in found.items():
  if x is not main:need(under(path(x),path(main)) and len(path(x))>len(path(main)),'actual station owner '+k)
  cs=clips(x);need(not cs or x is canvas and cs==[host] and contained(canvas,host),'source owner no hidden clipping except exact contained host canvas '+k)
  if k in {'ep0706-'+q for q in ('raster','tile','trace','select','E','N','W','S','radius','ochre','slate','cycle','inspect','reset','resetBalance','resetFractions','legacy-json')}:need(under(path(x),path(chart)),'actual chart descendant '+k)
 articles=[x for x in rows if x['tag']=='ARTICLE'and 'thermal'in x['classes'].split()and x['visible']]
 need(len(articles)==2 and all(path(q)[:-1]==path(chart)for q in articles)and all(under(path(found['ep0706-'+k]),path(articles[0]))for k in ('tile','E','N','W','S','radius','resetBalance'))and all(under(path(found['ep0706-'+k]),path(articles[1]))for k in ('trace','ochre','slate','resetFractions')),'actual separate point-mass and fraction article ownership')
 for x in rows:
  if not x['visible']or not under(path(x),path(main)):continue
  if x['tag']in ('BUTTON','LABEL','INPUT','SELECT','FIELDSET','CANVAS','svg','SECTION','ARTICLE','P','H1','H2','DD','DT','FIGCAPTION','FOOTER','FIGURE','DIV','IMG','DL','H3','HEADER','TABLE','TR','TH','TD','A'):
   need(inside(x)and(not clips(x)or (x is canvas or x['id']=='ep0706-plaque' and path(x)[:-1]==path(host))and clips(x)==[host]and contained(x,host)),'actual visible full-width core/label with no concealment '+x['id'])
   if x['tag']in ('BUTTON','P','H1','H2','DD','DT','FIGCAPTION','FOOTER')and x['client']>0:need(x['scroll']<=x['client']+1,'actual intrinsic text width')
 file=found['ep0706-file'];parent=paths[path(file)[:-1]];labels=[x for x in rows if x['tag']=='LABEL'and x['for']=='ep0706-file'and path(x)[:-1]==path(parent)]
 need(parent['tag']=='DIV'and 'file-row'in parent['classes'].split()and file['type']=='file'and len(labels)==1 and labels[0]['visible'] and inside(parent)and contained(file,parent)and contained(labels[0],parent) and not clips(labels[0]),'actual file direct sibling label and contained input')
 return len(rows)
def verify_narrow_layouts(p,images,docs,case,seeds):
 if not case.startswith('narrow_'):need(not list(p.glob('narrow-layout-*.json')),'no unrelated narrow layout');return 0
 width=int(case.split('_')[1]);names=[f'narrow-layout-{width}-{t}'for t in ('light','dark')];need(sorted(x.stem for x in p.glob('narrow-layout-*.json'))==sorted(names),'exact native whole layout receipt roster');total=0
 for theme,name in zip(('light','dark'),names):
  r=load(p/(name+'.json'));model=next(x for x in images if x['name']==f'{width}-{theme}-model');n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];need(r['name']==name and r['layout']==r['afterLayout'] and n['scene']==n['afterScene']==model['scene'] and a['raw']==b['raw']==seeds['visual']['raw'] and a['authority'] and b['authority']and a['writes']==b['writes']==0 and a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal'],'actual narrow stable source layout bracket')
  im=png(p,r['image']);need(im.size==(width,844) and (p/r['image']['file']).stat().st_size==r['image']['bytes'],'exact narrow whole layout screenshot diagnostic');total+=exact_narrow_layout(r['layout'],width,theme)
 return total
def exact_file_layout(layout,width,theme):
 need(layout['inputId']=='ep0706-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='DIV' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'ep0706-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
 need(layout['minWidth']=='0px' and layout['maxWidth']=='100%' and layout['viewport']==[width,844,1] and layout['theme']==theme,'exact actual source CSS file input width correction')
 client=exact_client_width(layout['scroll'],width);i,q=layout['input'],layout['label'];label=layout['siblingLabel'];need(label['tag']=='LABEL' and label['for']=='ep0706-file' and label['sameParent']is True and label['connected']is True and label['text']=='Import canonical virtual journal','exact direct source visible file label sibling')
 z=label['rect'];need(q['x']<=z['x']<z['right']<=q['right'] and q['y']<=z['y']<z['bottom']<=q['bottom'] and abs(z['right']-z['x']-z['w'])<1e-6 and abs(z['bottom']-z['y']-z['h'])<1e-6,'actual file label complete XY within parent')
 for x in (i,q):need(x['w']>0 and x['h']>0 and abs(x['right']-(x['x']+x['w']))<=1e-6 and abs(x['bottom']-(x['y']+x['h']))<=1e-6,'native actual DOMRect')
 need(i['x']>=q['x']-.5 and i['right']<=q['right']+.5 and i['x']>=-.5 and i['right']<=client+.5 and q['x']>=-.5 and q['right']<=client+.5 and i['w']<=q['w']+.5 and i['y']>=q['y']-.5 and i['bottom']<=q['bottom']+.5 and i['y']>=-.5 and i['bottom']<=844.5 and q['y']>=-.5 and q['bottom']<=844.5 and i['h']<=q['h']+.5,'actual native file input and label contained by real client width; no horizontal clipping or overflow')
 return client
def verify_file_bounds(p,rows,images,docs,case,seeds):
 if not case.startswith('narrow_'):need(rows==[],'no unrelated narrow native file control receipts');return 0
 width=int(case.split('_')[1]);need([(x['width'],x['theme'])for x in rows]==[(width,'light'),(width,'dark')],'exact both-theme narrow native file control receipt')
 for r in rows:
  t=r['theme'];name=f'file-bounds-{width}-{t}';need(r['name']==name and r['layout']==r['afterLayout'],'exact native file layout across screenshot')
  l=r['layout'];exact_file_layout(l,width,t);n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];model=next(x for x in images if x['name']==f'{width}-{t}-model');q=model['snapshot']
  need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==n['afterScene']==model['scene'] and a['raw']==b['raw']==q['raw']==seeds['visual']['raw'] and a['authority'] and b['authority'] and a['writes']==b['writes']==q['writes']==0 and q['ordinal']<=a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal'],'actual narrow file control same exact native document/source/writer')
  full=r['full'];rect=l['label'];clip=[math.floor(rect['x']),math.floor(rect['y']),math.ceil(rect['right']),math.ceil(rect['bottom'])]
  need(full['file']==name+'-viewport.png' and full['bitmap']==[width,844] and full['clip']==clip and 0<=clip[0]<clip[2]<=width and 0<=clip[1]<clip[3]<=844 and r['file']==name+'.png','exact actual file label complete viewport crop')
  frame=png(p,full);crop=png(p,r);want=frame.crop(clip);need(crop.size==want.size and ImageChops.difference(crop,want).getbbox()is None,'actual native complete file label compositor pixel crop')
 return len(rows)
def roles_verify(p,rows,images,docs,case,seeds):
 if not case.startswith('narrow_'):need(rows==[],'no unrelated native roles');return 0
 width=int(case.split('_')[1]);manifest=load(pathlib.Path(__file__).with_name('roles.json'));keys=[(t,r['role'],i)for t in ('light','dark')for r in manifest for i,_ in enumerate(r['texts'])]
 need(len(rows)==len(keys)and [(r['mode'],r['role'],r['ordinal'])for r in rows]==keys,'exact native all role cardinality/order')
 specs={r['role']:r for r in manifest};composed_cache={};signatures={}
 for r in rows:
  mode,role,i=r['mode'],r['role'],r['ordinal'];spec=specs[role];selector,font=spec['selector'],spec['font'];model=next(x for x in images if x['name']==f'{width}-{mode}-model');q=model['snapshot'];expected=spec['texts'][i]
  if expected=='__theme__':expected='Dark'if mode=='light'else'Light'
  elif expected.startswith('__label:'):
   key=expected[8:-2];expected=norm(q['labels'][key]);labels=expected_labels(seeds['visual']['raw'])
   if key in labels:need(expected==labels[key],'independent narrow computed role label '+key)
   if key=='source':need(expected=='Exact original closed cabinet and separate statics monitor.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Independent original static card, point moments and token counts; no equipment operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark';disabled=(role=='record-action'and i==3)
  need(identity['connected'] and identity['ordinal']==i and identity['tag']==spec['tag'] and identity['id']==id and identity['disabled']is disabled and (identity['selected']=='true')is selected,'exact native role DOM identity')
  expected_weight=spec['weight']
  need(r['weight']==expected_weight,'actual own role CSS weight '+role)
  client=exact_client_width(r['scroll'],width);paper=[240,233,217]if mode=='light'else[37,36,32];ink=[37,37,34]if mode=='light'else[243,233,210];panel=[231,223,207]if mode=='light'else[48,46,41];inverted=selected and role in ('asset','view','theme');bg=ink if inverted else panel if role=='table-head'else paper;need(r['paper']==paper and r['cssBackground']==bg,'exact actual body/control/source palette')
  n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==model['scene'] and a['raw']==b['raw']==q['raw']==seeds['visual']['raw'] and a['authority'] and b['authority'] and a['writes']==b['writes']==0 and a['phase']==b['phase']=='ready' and not a['hidden'] and not b['hidden'] and q['ordinal']<=a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal'] and q['at']<=a['at']<=b['at'],'exact actual narrow role same scene/source/writer')
  need(any(x['granted']is True and x['name']==KEY and x['callback']<=a['ordinal'] and (x['released'] is None or x['released']>b['ordinal'])for x in ev['leases']),'authoritative actual narrow writer')
  rect=r['rect'];need(rect['w']>=r['size']*.5 and rect['h']>=r['size']*.5 and rect['x']>=-1 and rect['x']+rect['w']<=client+1,'native role in real client bounds')
  full=r['composed'];need(full['file']==f"role-composed-{width}-{mode}-{full['sha256']}.png" and full['bitmap']==[width,844],'full native viewport pixel receipt')
  if full['file']not in composed_cache:composed_cache.clear();composed_cache[full['file']]=png(p,full)
  frame=composed_cache[full['file']];bounds=[rect,*r['members']];clip=[max(0,math.floor(min(x['x']for x in bounds))),max(0,math.floor(min(x['y']for x in bounds))),min(width,math.ceil(max(x['x']+x['w']for x in bounds))),min(844,math.ceil(max(x['y']+x['h']for x in bounds)))]
  need(full['clip']==clip and clip[0]<clip[2]and clip[1]<clip[3],'exact native role crop');im=png(p,r);need(im.size==frame.crop(clip).size and ImageChops.difference(im,frame.crop(clip)).getbbox()is None,'actual native viewport and role PNG crop byte-pixels')
  members=r['members'];need(members and ''.join(re.sub(r'\s+','',m['text'])for m in members)==re.sub(r'\s+','',expected),'exact native text glyph roster')
  prev={};core=0
  for m in members:
   owner=m['owner'];need(owner['contained'] and isinstance(owner['tag'],str) and owner['rootTag']==spec['tag'] and owner['rootId']==id and owner['roleOrdinal']==i,'native glyph actual DOM owner')
   face=m['font'].replace('"','').split(',')[0].strip();weight=m['weight'];pweight='700'if int(weight)>=600 else'400';key=face+'/'+pweight
   need(face==font and key in FONT_PATHS and any(f['family'].replace('"','')==face and f['weight']in ('normal','400') and f['status']=='loaded'for f in r['fonts']),'actual parsed loaded source-owned face, including pinned bold face')
   expectedOpacity=.58 if disabled else 1.;need(abs(m['opacity']-expectedOpacity)<=1e-8,'actual source native member opacity')
   sourceInk=paper if inverted else ink;target=[math.floor(expectedOpacity*x+(1-expectedOpacity)*y+.5)for x,y in zip(sourceInk,bg)];need(max(abs(a-b)for a,b in zip(m['ink'],target))<=1,'actual source ink palette, including inherited link')
   need(m['kind']==('native-select-band'if role=='fixture-select'else'native-range')and type(m['node'])is int and type(m['begin'])is int and type(m['end'])is int and m['begin']>=prev.get(m['node'],0)and m['end']-m['begin']==len(units(m['text'])),'native precise UTF16 range/selection offsets')
   prev[m['node']]=m['end'];need(m['w']>0 and m['h']>=m['size']*.5 and m['x']>=clip[0]-1 and m['y']>=clip[1]-1 and m['x']+m['w']<=clip[2]+1 and m['y']+m['h']<=clip[3]+1,'actual member complete source crop')
   box=[max(clip[0],math.floor(m['x'])),max(clip[1],math.floor(m['y'])),min(clip[2],math.ceil(m['x']+m['w'])),min(clip[3],math.ceil(m['y']+m['h']))]
   try:strict,_=ink_support(frame,box,m['text'],key,m['size'],target,bg)
   except AssertionError:
    if not(role in ('nav','series')and m['text']in ('i','l')and key=='BTS Gothic/400'and m['link']is True):raise
    strict,_=native_underlined_stem(frame,box,m,role,i,target,bg,key)
   core+=strict
  need(core>0,'actual native role strict glyph foreground')
 return len(rows)
def named_bracket(row,sn,prefix,before='before',after='after'):
 a,z=row[before],row[after];need(a==sn[prefix+':before']and z==sn[prefix+':'+('selected'if after=='selected'else'after')],'exact named native bracket '+prefix);return a,z
def forensic_json_receipt(data):
 need(data.endswith(bytes([10])) and not data.endswith(bytes([92,110])),'actual forensic JSON receipt terminates with LF, never literal backslash-n')
 return json.loads(data)
def exact_bridge(receipt,snapshot):
 need({k:receipt[k]for k in ('page','loader','frame')}=={k:snapshot[k]for k in ('page','loader','frame')},'exact lossless bridge same document');raw='readable damaged journal\u0000\ud800';encoded=receipt['encoded']
 need(snapshot['raw']==raw and snapshot['rawUnits']==units(raw) and encoded.isascii() and '\\ud800' in encoded.lower() and '\\u0000' in encoded.lower()and json.loads(encoded)=={'raw':raw,'rawUnits':units(raw)},'exact native isolated UTF16 and NUL')
def export_blob(ev,r,click,a,z):
 expected='application/octet-stream'if r['file']=='forensic.utf16le'else'text/csv'if r['file'].endswith('.csv')else'application/json'
 origin=urllib.parse.urlsplit(a['url']);prefix='blob:'+origin.scheme+'://'+origin.netloc+'/'
 need(isinstance(r.get('url'),str)and r['url'].startswith(prefix),'exact native download URL receipt')
 blobs=[x for x in ev['blobs']if x['url']==r['url']and x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click['ordinal']<x['ordinal']<x['revoked']<=z['ordinal']and x['mime']==expected and ROOT+'app.mjs' in x['stack']and re.search(r'app\.mjs(?:\?viewer-theme=1)?:157:[0-9]+',x['stack'])]
 need(len(blobs)==1,'exact actual source export Blob URL/MIME/stack and revocation before post snapshot')
 return blobs[0]
def legacy_trace(raw):
 d=state(raw)['checkpoint']['original'];need(d['report'] is not None,'current original detached statics inspection');return d['report']
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#ep0706-download','07-06-statics-balance-fractions-journal.json'),('normal-report.json','#ep0706-report','07-06-independent-moment-and-fraction-diagnostic.json'),('normal-card.json','#ep0706-legacy-json','07-06-original-detached-statics.json')],'authority':[('reader-journal.json','#ep0706-download','07-06-statics-balance-fractions-journal.json'),('reader-report.json','#ep0706-report','07-06-independent-moment-and-fraction-diagnostic.json')],'integrity':[('forensic.utf16le','#ep0706-download','07-06-unvalidated-exact.utf16le')]}.get(case,[])
 need([(r['file'],r['selector'],r['suggested'])for r in rows]==expected,'exact native download roster')
 for r in rows:
  b=(p/r['file']).read_bytes();need((len(b),SHA(b))==(r['bytes'],r['sha256']),'download exact bytes');a,z=named_bracket(r,sn,'download:'+r['file']);unchanged(docs,a,z,'native export no mutation');ev=doc(docs,a)['evidence']
  need(a['phase']==z['phase'] and a['phase']in ('ready','sealed','corrupt')and a['authority']is z['authority'] and not a['modal']and not z['modal'] and a['controls'][r['selector'][1:]] is False and z['controls'][r['selector'][1:]] is False,'exact native export phase, UI and authority mode');continuous_lease(ev,a['ordinal'],z['ordinal'],a['authority'] or a['phase']=='corrupt' and any(x['granted']is True and x['callback']<=a['ordinal']and(x['released']is None or x['released']>a['ordinal'])for x in ev['leases']))
  click=event_match(ev,a,z,lambda x:x['id']==r['selector'][1:]and x['type']=='click'and x['raw']==a['raw']);need(len(click)==1,'trusted native export click')
  export_blob(ev,r,click[0],a,z)
  if r['file']=='forensic.utf16le':need(b==a['raw'].encode('utf-16le','surrogatepass')and a['rawUnits']==units(a['raw'])and a['phase']=='corrupt','exact forensic UTF16 native bytes')
  else:
   reader=r['file'].startswith('reader-');seed=seeds['a']if reader else seeds['normal']
   need(a['raw']==seed['raw']and a['authority'] is (not reader)and a['phase']==('ready'if reader else'sealed')and (not reader or a['authorityText']=='Read-only virtual inspection'and z['authorityText']==a['authorityText']and a['actionDisabled']and z['actionDisabled']),'exact owner or genuine read-only native export role')
   if r['file'].endswith('journal.json'):need(b==a['raw'].encode(),'exact canonical native journal')
   elif r['file']=='normal-card.json':need(json.loads(b)==legacy_trace(a['raw']),'exact original detached statics export')
   else:need(json.loads(b)==independent_report(a['raw'])==seed['report'],'independent exact native original/synthetic diagnostic')
def verify_files(p,rows,docs,case,seeds,sn):
 names=['A.json','B.json','A2.json','B2.json','cancel-stale.json','bom.json','malformed.json','noncanonical.json','oversize.json','dialog-cancel.json','dialog-escape.json','identical.json']if case=='consent'else []
 need([r['name']for r in rows]==names,'exact native local file chooser roster')
 expected={}
 if case=='consent':
  A=seeds['a']['raw'].encode();B=seeds['b']['raw'].encode();V=seeds['visual']['raw'].encode();expected=dict(zip(names,[A,B,A,V,A,b'\xef\xbb\xbf'+A,b'\xc3\x28',A+b' ',b' '*262145,A,A,V]))
 records={}
 for r in rows:
  path=pathlib.PurePosixPath(r['path']);need(path.is_absolute()and path.name==r['name']and path.parent.name=='browser'and type(r['mtimeMs'])is int and r['mtimeMs']>0,'actual local chosen pathname and mtime')
  b=(p/r['name']).read_bytes();need(b==expected[r['name']]and(len(b),SHA(b))==(r['bytes'],r['sha256']),'exact chosen file bytes')
  a,z=named_bracket(r,sn,'file:'+r['name'],after='selected');unchanged(docs,a,z,'native chooser selection before consent no source writes');ev=doc(docs,a)['evidence']
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='ep0706-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='ep0706-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='ep0706-file')
  need(len(cl)==len(ch)==len(inp)==1 and cl[0]['ordinal']<inp[0]['ordinal']<ch[0]['ordinal'] and cl[0]['at']<=inp[0]['at']<=ch[0]['at'],'actual trusted local chooser click/input/change sequence')
  files=ch[0]['files'];need(len(files)==1 and files==inp[0]['files'] and all(files[0][k]==v for k,v in {'name':r['name'],'size':r['bytes'],'lastModified':r['mtimeMs']}.items()),'actual selected File identity, path basename and timestamp')
  rr=[x for x in ev['files']if x['name']==r['name']]
  if r['oversize']:need(not rr and not z['modal'],'native oversize refused before read');continue
  need(len(rr)==1,'native actual file read once');q=rr[0]
  need(q['selection']=={'ordinal':ch[0]['ordinal'],'index':0,**files[0]} and q['bytes']==q['size']==r['bytes']and q['sha256']==r['sha256']and q['lastModified']==r['mtimeMs']and ch[0]['ordinal']<q['ordinal']<q['nativeResolved']<=q['delivered']and q['defer']==r['defer'],'native selected file identity/bytes/ordinal and deferred delivery')
  records[r['name']]=q
 return records
def consent_commit(docs,a,b,raw,repair=False):
 ev=doc(docs,a)['evidence'];need(same(a,b)and a['modal'] and not b['modal'] and b['raw']==raw,'actual native modal replacement')
 if repair:
  need(a['phase']=='corrupt'and b['phase']=='ready'and b['authority']and b['writes']==a['writes']+1,'explicit corrupt repair only')
  w=ev['writes'][a['writes']];need(w['before']==a['raw']and w['raw']==w['readback']==b['raw'] and w['rawUnits']==units(raw)and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack']and a['ordinal']<w['ordinal']<=b['ordinal']  ,'exact actual repair with native exclusive lock despite corrupt UI');continuous_lease(ev,a['ordinal'],b['ordinal'])
 else:w=delta(docs,a,b)
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='ep0706-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
 close=[x for x in ev['modal']if x['type']=='close'and click[0]['ordinal']<x['ordinal']<w['ordinal']];need(len(close)==1,'actual modal closed before exact write');return w
def exact_names(sn,expected):need(len(sn)==len(expected)and set(sn)==set(expected),'complete exact native named snapshot roster')
FOCUS_WHEEL=(45975252,'284ed5a706b7c389a06caa431b2f0ba9ac4130113c3a779767dda758c2497bb1')
FOCUS_MEMBER='playwright/driver/package/lib/server/chromium/crPage.js'
FOCUS_PRE=(46641,'71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28')
FOCUS_POST=(46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd')
FOCUS_OLD=b'promises.push(this._client.send("Emulation.setFocusEmulationEnabled", { enabled: true }));'
FOCUS_NEW=FOCUS_OLD.replace(b'true',b'false')
def verify_driver_identity(d):
 root=pathlib.PurePosixPath(d['root']);pkg=root/'playwright'
 need(root.is_absolute()and root.name=='ep0706-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
def verify_driver_bytes(pre,post,manifest,driver):
 verify_driver_identity(driver)
 need((len(pre),SHA(pre))==FOCUS_PRE and(len(post),SHA(post))==FOCUS_POST and pre.count(FOCUS_OLD)==1 and post==pre.replace(FOCUS_OLD,FOCUS_NEW),'exact pinned original and single-call patched compiled driver bytes')
 need(manifest=={'version':'1.57.0','root':driver['root'],'wheel':'playwright-1.57.0-py3-none-manylinux1_x86_64.whl','wheelBytes':FOCUS_WHEEL[0],'wheelSHA256':FOCUS_WHEEL[1],'member':FOCUS_MEMBER,'originalBytes':FOCUS_PRE[0],'originalSHA256':FOCUS_PRE[1],'patchedBytes':FOCUS_POST[0],'patchedSHA256':FOCUS_POST[1],'replacements':1},'exact focus-only wheel and patch manifest')
def protocol_rows(text):
 result=[]
 for line in text.splitlines():
  m=re.search(r'pw:protocol (SEND ►|◀ RECV)\s+',line)
  if not m:continue
  raw=line[m.end():]
  try:obj=json.JSONDecoder().raw_decode(raw)[0]
  except ValueError:
   need(not any(k in raw for k in ('Emulation.setFocusEmulationEnabled','Target.attachedToTarget','Target.attachToTarget','Target.attachToBrowserTarget','Target.setAutoAttach','Runtime.runIfWaitingForDebugger','Page.enable')),'malformed relevant native protocol frame')
   continue
  result.append(('send'if m[1]=='SEND ►'else'recv',obj))
 return result
def verify_focus_protocol(rows,targets):
 attached={};sent={};received={}
 for i,(direction,m)in enumerate(rows):
  if direction=='recv'and m.get('method')=='Target.attachedToTarget':
   p=m['params'];key=p['sessionId'];need(isinstance(key,str)and key and key not in attached,'unique native attachment event per session');attached[key]=(i,m)
  if type(m.get('id'))is not int:continue
  dst=sent if direction=='send'else received;need(m['id']not in dst,'unique native protocol command/response IDs');dst[m['id']]=(i,m)
 def ack(cid,i,m,result=None):
  need(cid in received,'actual native command acknowledgment');j,r=received[cid]
  need(j>i and r.get('sessionId')==m.get('sessionId')and 'error'not in r and isinstance(r.get('result'),dict)and(result is None or r['result']==result),'actual exact command response and chronology')
  return j,r['result']
 def commands(method,session=None):
  return [(cid,i,m)for cid,(i,m)in sent.items()if m.get('method')==method and (session is None or m.get('sessionId')==session)]
 # Root auto-attach is the precise Playwright native owner creation path.
 setup=[(cid,i,m)for cid,i,m in commands('Target.setAutoAttach')if not m.get('sessionId')]
 need(len(setup)==1 and setup[0][2].get('params')=={'autoAttach':True,'waitForDebuggerOnStart':True,'flatten':True},'actual root native auto-attach waits for debugger')
 setup_ack,_=ack(*setup[0],{})
 focus=commands('Emulation.setFocusEmulationEnabled')
 need(len(focus)==4,'exact two owning and two auxiliary focus commands')
 for cid,i,m in focus:
  s=m.get('sessionId');need(m.get('params')=={'enabled':False}and m['params']['enabled'] is False and s in attached and attached[s][0]<i,'actual attached target and no enabled:true focus emulation')
  ack(cid,i,m,{})
 for target in targets.values():
  matches=[(cid,i,m)for cid,i,m in focus if attached[m['sessionId']][1]['params']['targetInfo']['targetId']==target['targetId']]
  need(len(matches)==2 and len({m['sessionId']for _,_,m in matches})==2,'each exact page has distinct owning and auxiliary focus sessions')
  owners=[];auxiliaries=[]
  for cid,i,m in matches:
   s=m['sessionId'];ai,ev=attached[s];p=ev['params'];info=p['targetInfo']
   need(info.get('type')=='page'and info.get('browserContextId')==target['browserContextId'] and type(p.get('waitingForDebugger'))is bool,'native attached exact same page/context and debugger status')
   resumes=commands('Runtime.runIfWaitingForDebugger',s)
   if resumes:
    need(p['waitingForDebugger'] is True and not ev.get('sessionId')and setup_ack<ai,'native root auto-attached page waiting for debugger before owner commands')
    need(len(resumes)==1,'one initialization debugger resume')
    rc,ri,rm=resumes[0];ra,_=ack(rc,ri,rm,{})
    enables=commands('Page.enable',s);initial=[e for e in enables if e[1]<ri];later=[e for e in enables if e[1]>ri]
    need(len(initial)==1 and ai<initial[0][1]<i<ri,'one initial Page.enable before owning false before debugger resume')
    pa,_=ack(*initial[0],{});fa,_=ack(cid,i,m,{})
    need(all(e[1]>max(ra,pa,fa) for e in later),'ordinary later Page.enable only after completed owning initialization')
    for e in later:ack(*e,{})
    owners.append((s,ai,max(ra,pa,fa)))
   else:
    # The client browser CDP session is distinct from the root auto-attach
    # and from both page sessions. Manual attach may emit event before or
    # after response, but both must be observed before any focus command.
    parent=ev.get('sessionId');need(parent and parent!=s and p['waitingForDebugger'] is False,'actual explicit non-waiting auxiliary attachment from client browser session')
    attaches=[(ac,aj,am)for ac,aj,am in commands('Target.attachToTarget')if am.get('params',{}).get('targetId')==target['targetId']]
    need(len(attaches)==1,'one exact explicit auxiliary native attachment per page')
    ac,aj,am=attaches[0];rr,result=ack(ac,aj,am,{'sessionId':s})
    need(am.get('sessionId')==parent and am.get('params')=={'targetId':target['targetId'],'flatten':True} and am['params']['flatten'] is True and aj<ai<i and rr<i,'exact chronological explicit auxiliary command/event/response before false')
    browser_sessions=[]
    for bc,bj,bm in commands('Target.attachToBrowserTarget'):
     if bc in received and received[bc][1].get('result',{}).get('sessionId')==parent:
      ba,_=ack(bc,bj,bm,{'sessionId':parent})
      need(not bm.get('sessionId')and ba<aj,'actual root-created client browser session before auxiliary attach');browser_sessions.append(parent)
    need(len(browser_sessions)==1,'exact client browser target session')
    auxiliaries.append((s,ai,aj,parent))
  need(len(owners)==len(auxiliaries)==1 and owners[0][2]<auxiliaries[0][2] and len({owners[0][0],auxiliaries[0][0],auxiliaries[0][3]})==3,'one native owning initialization completed before exact independent auxiliary attach')
def verify_focus_driver(folder,receipt):
 verify_driver_bytes((folder/'focus-crPage-original.js').read_bytes(),(folder/'focus-crPage-patched.js').read_bytes(),load(folder/'focus-driver.json'),receipt['driver'])
 verify_focus_protocol(protocol_rows((folder/'browser.log').read_text(errors='strict')),receipt['targets'])
def verify_focus_controls(receipt,pages,sn):
 need(isinstance(receipt,dict) and set(receipt)=={'targets','ignored','presentBackgroundSuppressors','activations','x11','driver'},'actual Chromium activation and suppression receipt')
 verify_driver_identity(receipt['driver'])
 flags=['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
 need(receipt['ignored']==flags and receipt['presentBackgroundSuppressors']==[],'actual focus run no browser backgrounding suppression flags')
 targets=receipt['targets'];need(set(targets)=={'source','peer'},'actual two native targets')
 a,b=targets['source'],targets['peer'];need(a['targetId']!=b['targetId']and a['browserContextId'] and a['browserContextId']==b['browserContextId'] and type(a['windowId'])is int and a['windowId']==b['windowId'],'actual source and peer in one browser window/context')
 for name,t,page in [('source',a,pages[0]),('peer',b,pages[1])]:
  frame=page['documents'][0]['frame'];need(t['type']=='page' and t['url']==frame['url']==page['origin']+(ROOT if name=='source'else PEER) and t['frameId']==frame['id'] and re.fullmatch(r'[a-fA-F0-9]{32}',t['targetId']) and t['focusCommand']=='Emulation.setFocusEmulationEnabled' and t['focusParams']=={'enabled':False} and t['focusParams']['enabled'] is False and t['focusResult']=={},'actual native focus emulation removal from exact same page CDP target')
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='Eppendorf 5810 R · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='Eppendorf 5810 R · Equipment inspection'if t=='source'else'Eppendorf 5810 R QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='ep0706-model' and e.get('tag')=='CANVAS'
def valid_pointer(e):return type(e.get('pointerId'))is int and e['pointerId']>=0 and e.get('pointerType')in ('mouse','pen','touch')
def valid_focus_witness(w):
 if not isinstance(w,dict)or w.get('asset')!='direct'or w.get('view')!='monitor':return False
 rect=w.get('rect');p=w.get('projection')
 return isinstance(rect,list)and len(rect)==6 and all(finite_number(x)for x in rect)and rect[4]>=1 and rect[5]>=1 and abs(rect[2]-rect[0]-rect[4])<=1e-6 and abs(rect[3]-rect[1]-rect[5])<=1e-6 and isinstance(p,list)and len(p)==35 and all(finite_number(x)or x=='-0'for x in p)and finite_number(p[0])and p[0]>0 and all(type(x)is int and x>0 for x in p[1:3])
def native_owned_point(e):
 if not source_canvas(e)or not valid_pointer(e)or e.get('pointOwner')is not True or not finite_number(e.get('x'))or not finite_number(e.get('y'))or not valid_focus_witness(e.get('witness')):return False
 l,t,r,b,w,h=e['witness']['rect'];return l<=e['x']<=r and t<=e['y']<=b
def native_pointer_buttons(e,button,buttons):return type(e.get('button'))is int and e['button']==button and type(e.get('buttons'))is int and e['buttons']==buttons and e.get('primary')is True
def retired_between_focus(ev,events,d,up):
 # Product docGuard observes document-level same-owner events, not just
 # canvas events; canvas pointerdown/wheel and product controls retire too.
 def same_owner(e):return e.get('pointerId')==d['pointerId']and e.get('pointerType')==d['pointerType']
 interval=[x for x in events if d['ordinal']<x['ordinal']<up['ordinal']]
 for x in interval:
  typ=x['type'];owner=same_owner(x);canvas=source_canvas(x)
  if x['raw']!=d['raw']:return True
  if owner and typ in ('pointermove','pointerup','pointercancel')and not canvas:return True
  if owner and typ in ('pointercancel','lostpointercapture','pointerup'):return True
  if owner and typ=='pointermove':
   if d['pointerType']!='touch'and (type(x.get('buttons'))is not int or x['buttons']!=1):return True
   if not finite_number(x.get('x'))or not finite_number(x.get('y'))or math.hypot(x['x']-d['x'],x['y']-d['y'])>5:return True
  if typ=='pointerdown'and canvas:return True
  if typ=='wheel'and canvas:return True
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('id')in ('ep0706-select','ep0706-E','ep0706-N','ep0706-W','ep0706-S','ep0706-radius','ep0706-ochre','ep0706-slate','ep0706-inspect','ep0706-cycle','ep0706-reset','ep0706-resetBalance','ep0706-resetFractions','ep0706-seal','ep0706-file','ep0706-affirm','ep0706-cancel','ep0706-repair')):return True
  if typ in ('webglcontextlost','webglcontextrestored','resize','scroll'):return True
  if x.get('witness')is not None and x['witness']!=d['witness']:return True
  if typ in ('pointerdown','pointermove','pointerup','pointercancel','lostpointercapture','wheel','scroll','resize','focus','blur','visibilitychange')and not valid_focus_witness(x.get('witness')):return True
 if any(x['trusted']is True and x.get('local')is True and x['key']in (None,KEY)and d['ordinal']<x['ordinal']<up['ordinal']for x in ev.get('storage',[])):return True
 draws=ev.get('focusDraws')
 if not isinstance(draws,list)or type(d.get('renderCalls'))is not int or type(up.get('renderCalls'))is not int:return True
 observed=[x for x in draws if d['ordinal']<x['ordinal']<up['ordinal']]
 if len(observed)!=up['renderCalls']-d['renderCalls']or any(x['witness']!=d['witness']for x in observed):return True
 return False
def matches_native_focus_witness(w,scene,geometry):
 # check_geometry already independently reconstructed this exact beforeScene
 # from original GLB, source rig, fractional host and native closest ray.
 # Bind each event to that receipt, not just to another event's witness.
 if not valid_focus_witness(w):return False
 c=geometry['canvas'];rect=[c['x'],c['y'],c['x']+c['width'],c['y']+c['height'],c['width'],c['height']]
 camera=scene['camera'];projection=scene['projection'];backing=scene['backing'];zoom=scene['zoom']
 if not(len(camera)==len(projection)==16 and all(finite_number(x)for x in camera+projection)and len(backing)==2 and all(type(x)is int and x>0 for x in backing)and finite_number(zoom)and zoom>0 and scene['asset']=='direct'and scene['product']['view']=='monitor'and scene['rendererCanvas'] is True):return False
 # Native event recorder preserves signed zero; JSON beforeScene does not.
 # Only that exact representation of zero can normalize, nowhere else.
 pv=w['projection'];matrix=[0 if x=='-0'else x for x in pv[3:]]
 return w['asset']==scene['asset']and w['view']==scene['product']['view']and w['rect']==rect and pv[:3]==[zoom,*backing]and matrix==projection+camera
def focus_evidence(ev,a,m,b,kind,point,scene,geometry):
 need(same(a,m)and same(a,b)and a['raw']==m['raw']==b['raw']and a['writes']==m['writes']==b['writes'],'actual focus departure exact no write')
 need(a['focused'] is True and a['visibility']=='visible' and m['focused'] is False and m['visibility']=='hidden' and b['focused'] is True and b['visibility']=='visible' and all(x['phase']=='ready'and x['authority']is True and not x['hidden'] and x['viewportState']=='ready' and x['canvasReady']=='true' for x in (a,m,b)),'actual native source focus/hidden/return and unchanged writer snapshots')
 events=event_match(ev,a,b,lambda x:True);need(all(type(x['ordinal'])is int for x in events)and [x['ordinal']for x in events]==sorted(set(x['ordinal']for x in events)),'exact ordered native event witness ordinal')
 ds=[x for x in events if x['type']=='pointerdown'and x['pointerType']==kind and native_owned_point(x)and native_pointer_buttons(x,0,1)and (abs(x['x']-point[0])<=1 and abs(x['y']-point[1])<=1)]
 need(ds,'actual native original armed source owner');d=ds[0]
 need(matches_native_focus_witness(d['witness'],scene,geometry),'native focus down witness exact independently verified original ray scene/canvas')
 bl=[x for x in events if x['ordinal']<=m['ordinal']and x['type']=='blur'and x['targetWindow']is True];vs=[x for x in events if x['ordinal']<=m['ordinal']and x['type']=='visibilitychange'and x['targetDocument']is True and x['visibility']=='hidden'and x.get('documentHidden')is True]
 need(bl and vs and d['ordinal']<bl[0]['ordinal']<=m['ordinal'] and d['ordinal']<vs[0]['ordinal']<=m['ordinal'],'genuine actual Window blur and own document hidden after original owner down')
 ups=[x for x in events if x['type']=='pointerup'and x.get('pointerId')==d['pointerId']and x.get('pointerType')==kind and x['ordinal']>max(bl[0]['ordinal'],vs[0]['ordinal'])and native_owned_point(x)and native_pointer_buttons(x,0,0)]
 need(all(x['raw']==a['raw']for x in [d,*bl,*vs,*ups]),'actual native focus events exact unchanged raw')
 return any(matches_native_focus_witness(up['witness'],scene,geometry)and up['witness']==d['witness']and math.hypot(up['x']-d['x'],up['y']-d['y'])<=5 and (abs(up['x']-point[0])<=1 and abs(up['y']-point[1])<=1)and not retired_between_focus(ev,events,d,up)for up in ups)
def native_pagehide_order(armed,a,r,events):
 need(armed['phase']==a['phase']=='ready' and armed['authority'] is a['authority'] is True and armed['ordinal']<=a['ordinal'] and armed['raw']==a['raw']==r['raw'] and armed['rawUnits']==a['rawUnits']==r['rawUnits']==units(a['raw']) and armed['writes']==a['writes']==r['writes'] and armed['at']<=a['at'] and armed['url']==a['url']==r['url'] and urllib.parse.urlsplit(a['url']).path==ROOT and urllib.parse.urlsplit(a['url']).scheme=='http' and urllib.parse.urlsplit(a['url']).hostname=='127.0.0.1' and not urllib.parse.urlsplit(a['url']).query and not urllib.parse.urlsplit(a['url']).fragment,'actual source-ready late observer armed before native departure')
 def target(z):return z['currentWindow'] is True and z['targetWindow'] is not z['targetDocument'] and all(type(z[k])is bool for k in ('targetWindow','targetDocument'))and type(z['eventPhase'])is int and z['eventPhase'] in (1,2)
 early=[z for z in events if z['stage']=='before'and z['trusted']is True and z['raw']==a['raw']and z['rawUnits']==units(a['raw']) and z['url']==a['url'] and z['phase']=='ready'and z['authority'] is True and z['armedOrdinal']==armed['ordinal']and target(z)]
 need(len(early)==1 and r in events and r['stage']=='after' and r['trusted'] is True and target(r)and r['armedOrdinal']==armed['ordinal']and r['phase']=='unknown'and r['hidden'] and r['dataHidden'] and r['actionDisabled'] and r['exportDisabled'] and r['importDisabled'] and not r['authority'] and r['raw']==a['raw'] and r['rawUnits']==units(a['raw']) and a['ordinal']<=early[0]['ordinal']<r['ordinal']and a['at']<=early[0]['at']<=r['at'],'actual early capture then late own target source retirement')
 z=early[0];need(type(z['eventToken'])is int and z['eventToken']==r['eventToken'] and a['ordinal']<z['eventToken']<=z['ordinal'] and z['sourceURL']==r['sourceURL']==z['url']==r['url']==a['url'] and z['targetWindow']==r['targetWindow']and z['targetDocument']==r['targetDocument']and z['eventPhase']==r['eventPhase']and z['writes']==r['writes']==a['writes'] and type(z['persisted'])is bool and z['persisted'] is r['persisted'],'same actual native event identity, source URL, exclusive target and saved raw/write custody')
def native_cancel(record,a,b,events,delivered,selection=None):
 need(record['before']==a and record['after']==b and record['method']=='Page.setInterceptFileChooserDialog' and record['enable']=={'enabled':True,'cancel':True} and record['enable']['enabled'] is record['enable']['cancel'] is True and record['enableResult']=={} and record['disable']=={'enabled':False} and record['disable']['enabled']is False and record['disableResult']=={},'exact native chooser command custody')
 xs=[x for x in events if a['ordinal']<x['ordinal']<=b['ordinal'] and x['id']=='ep0706-file' and x['type'] in ('click','cancel','input','change')]
 need([x['type']for x in xs]==['click','cancel'] and all(x['trusted']is True and x['tag']=='INPUT' and isinstance(x['files'],list) and x['raw']==a['raw'] and x['writes']==a['writes'] and x['authority']is True and x['modal']is False for x in xs),'exact native file INPUT click/cancel; no native selection')
 # A delayed prior file may still be present at capture phase before the real source cancel handler clears it.
 need(all(x['files']==[] or len(x['files'])==1 and x['files'][0]['name']=='cancel-stale.json' and (selection is None or x['files'][0]=={k:selection[k]for k in ('name','size','lastModified','type')}) for x in xs),'only original delayed selection or empty native FileList')
 z=record['emptyAfterHandler'];need(z=={'tag':'INPUT','id':'ep0706-file','connected':True,'files':[],'value':'','ordinal':z['ordinal']} and type(z['ordinal'])is int and xs[-1]['ordinal']<=z['ordinal']<delivered<=b['ordinal'],'actual empty native FileList and value after source cancellation, before stale delivery')
def case_write_pairs(case):
 # Exhaustive, case-specific roster, not inferred from whichever raw changes
 # the producer retained. Each pair is independently checked by delta/ray or
 # consent_commit before final aggregation.
 normal=['select-unequal','normal-source-cycle','inspect-card','east-six','north-zero','west-zero','south-six','radius-three',*['normal-carrier-'+q for q in ('E','N','W','S')],'ochre-all','slate-zero','seal']
 pointer=['mouse-switch','pen-switch','touch-switch',*['carrier-'+q for q in ('E','N','W','S')]]
 focus=['synthetic-blur-'+k for k in ('mouse','pen','touch')]
 ordinary={'normal':normal,'pointer':pointer,'focus':focus,'viewport':['viewport-collapsed-action']}.get(case,[])
 consent={'consent':['B-wins','B2-wins'],'integrity':['repair']}.get(case,[])
 return [(x+':before',x+':after')for x in ordinary]+[(x+':modal',x+':affirmed')for x in consent]
def exact_write_roster(docs,sn,pairs):
 slots={k:{}for k in docs}
 for before,after in pairs:
  a,b=sn[before],sn[after];key=(a['page'],a['loader']);d=doc(docs,a)
  need(same(a,b)and urllib.parse.urlsplit(d['frame']['url']).path==ROOT and type(a['writes'])is int and b['writes']==a['writes']+1 and a['writes']not in slots[key],'one distinct expected source document/write slot')
  w=d['evidence']['writes'][a['writes']]
  need(a['ordinal']<w['ordinal']<=b['ordinal'] and w['before']==a['raw'] and w['raw']==w['readback']==b['raw'] and w['rawUnits']==units(b['raw']),'exact accounted named write bracket')
  slots[key][a['writes']]=w
 for key,d in docs.items():
  ev=d['evidence'];end=ev['snapshot'];ws=ev['writes'];accounted=slots[key]
  # Peer/legacy are deliberately nonwriting product roles; controlled external
  # peer writes remain in the separate external/storage receipts.
  source=urllib.parse.urlsplit(d['frame']['url']).path==ROOT
  need(source or not accounted,'peer/legacy cannot own source product writes')
  need(type(end['writes'])is int and end['writes']==len(ws)==len(accounted) and list(sorted(accounted))==list(range(len(ws))) and ws==[accounted[j]for j in range(len(ws))],'complete terminal native document write roster, no unaccounted early or late source write')
  ordinals=[w['ordinal']for w in ws];need(all(type(o)is int and 0<o<=end['ordinal']for o in ordinals)and ordinals==sorted(set(ordinals)),'exact monotonic native terminal write order')
  members=[q for q in sn.values()if(q['page'],q['loader'])==key]
  for q in members:need(q['writes']==sum(w['ordinal']<=q['ordinal']for w in ws),'exact accounted product write count at every named snapshot')
  if members:
   first=min(members,key=lambda q:(q['ordinal'],q['at']));last=max(members,key=lambda q:(q['ordinal'],q['at']))
   need(first['writes']==0 and last['writes']==end['writes'] and last['ordinal']<=end['ordinal'] and last['at']<=end['at'] and last['raw']==end['raw'] and end['rawUnits']==units(end['raw']),'first/terminal named snapshot complete write custody and exact final raw')
 return sum(len(w)for w in slots.values())
def actual_restore_frame(ev,a,b,event,expected):
 need(event['type']=='webglcontextrestored'and event['trusted']is True and event['id']=='ep0706-model'and event['tag']=='CANVAS'and a['ordinal']<event['ordinal']<=b['ordinal'] and b['draws']>a['draws'] and b['renderCalls']>a['renderCalls'],'genuine native restore listener then actual new GPU draw')
 clears=ev['clears'];ords=[x['ordinal']for x in clears]
 need(all(type(x)is int for x in ords) and ords==sorted(set(ords)),'exact native clear ordinal history')
 prior=[x for x in clears if x['context']==0 and x['ordinal']<=a['ordinal']]
 after=[x for x in clears if x['context']==0 and event['ordinal']<x['ordinal']<=b['ordinal']]
 need(prior and after and prior[-1]['rgba']==after[-1]['rgba']==expected,'actual new same-context native matte clear after genuine restore, not stale pre-loss pixels')
def native_gl_pair(pair,kind,pre,held,callsite,resumed,ev,loss,restore,outer=None):
 need(type(pair)is dict and set(pair)=={'kind','request','loss','postDispatch','restoreCall','restore'} and pair['kind']==kind,'exact native single loss and restoration invocation')
 req,before,post,call,after=[pair[k]for k in ('request','loss','postDispatch','restoreCall','restore')]
 base={'ordinal','at','raw','writes','authority','modal','reads','renderCalls','contextIndex','lost','canvasCurrent','contextCurrent','contextCanvas','draws'}
 ek=base|{'token','eventOrdinal','type','trusted','targetCanvas','targetId','targetTag','currentTargetWindow','currentTargetNull','eventPhase','cancelable','defaultPrevented'}
 need(all(type(x)is dict and set(x)==base for x in (req,call))and all(type(x)is dict and set(x)==ek for x in (before,post,after)),'exact native graphics fields')
 need(all(same(pre,x)for x in (held,callsite,resumed)),'same native graphics owner and loader')
 need(all(type(x['ordinal'])is int and finite_number(x['at'])and all(type(x[k])is int and x[k]>=0 for k in ('writes','reads','draws','renderCalls','contextIndex'))and x['contextIndex']==0 and type(x['authority'])is bool and x['modal']is False and x['canvasCurrent'] is x['contextCurrent'] is x['contextCanvas'] is True for x in (req,before,post,call,after)),'exact native current context index and custody')
 need(req['lost']is False and req['authority']is True and before['lost']is post['lost']is call['lost']is True and after['lost']is False and post['authority']is call['authority']is after['authority']is False,'real context loss, held authority and restoration')
 for a,e,t in ((before,loss,'webglcontextlost'),(after,restore,'webglcontextrestored')):
  need(type(a['token'])is int and a['token']==a['eventOrdinal']==e['ordinal']and a['type']==e['type']==t and a['trusted']is e['trusted']is True and a['targetCanvas']is True and a['targetId']==e['id']=='ep0706-model' and a['targetTag']==e['tag']=='CANVAS' and a['currentTargetWindow']is True and a['currentTargetNull']is False and type(a['eventPhase'])is int and a['eventPhase']==1 and type(a['cancelable'])is bool and a['defaultPrevented']is False,'native owning Window capture and exact event token')
  need(e['ordinal']<a['ordinal'] and e['at']<=a['at']and all(e[k]==a[k]for k in ('raw','writes','reads','draws','renderCalls','authority','modal'))and [z for z in ev['events']if z['ordinal']==e['ordinal']]==[e],'unique same captured native event custody')
 need(before['token']!=after['token'] and before['cancelable']is True and all(post[k]==before[k]for k in ('token','eventOrdinal','type','trusted','targetCanvas','targetId','targetTag','cancelable')) and type(post['eventPhase'])is int and post['eventPhase']==0 and post['currentTargetWindow']is False and post['currentTargetNull']is True and post['defaultPrevented']is True,'same actual cancelable loss Event after native dispatch fully completed')
 order=[pre['ordinal'],req['ordinal'],loss['ordinal'],before['ordinal'],post['ordinal'],held['ordinal'],callsite['ordinal'],call['ordinal'],restore['ordinal'],after['ordinal'],resumed['ordinal']]
 need(order[0]<order[1]<order[2]<order[3]<order[4]<=order[5]<=order[6]<order[7]<order[8]<order[9]<=order[10],'exact native request-loss-completion-held-invocation-restoration chronology')
 times=[pre['at'],req['at'],loss['at'],before['at'],post['at'],held['at'],callsite['at'],call['at'],restore['at'],after['at'],resumed['at']];need(all(finite_number(v)for v in times)and times==sorted(times),'monotonic same native document graphics time')
 for x in (req,before,post,held,callsite,call,after):
  need(all(x[k]==pre[k]for k in ('writes','reads','draws','renderCalls')),'no native read, write or draw through held restore event')
 need(all(x['raw']==pre['raw']for x in (req,before,post,held)) and all(x['raw']==callsite['raw']for x in (call,after,resumed)) and held['nativeLost']is callsite['nativeLost']is True and held['authority']is callsite['authority']is False and resumed['nativeLost']is False and resumed['writes']==pre['writes'],'exact staged prior and successor journal custody')
 need(not [w for w in ev['writes']if req['ordinal']<w['ordinal']<=after['ordinal']],'no product mutation during genuine restore')
 if outer is None:need(kind=='direct','exact second direct native context request')
 else:
  need(kind=='outer' and pre['ordinal']<=outer['before']['ordinal']<req['ordinal']<=outer['after']['ordinal']<loss['ordinal'] and pre['at']<=req['at']<=outer['after']['at']<=loss['at'] and before['authority']is False,'exact pre-dispatch outer renderer health-check chronology')
def check_cases(p,case,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(case=='consent' or load(p/'chooser-cancel.json') is None,'no unrelated native chooser cancel receipt');need(len(sn)==len(snaps),'unique named native case snapshots')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
 expected_raw=[{k:q[k]for k in ('name','page','loader','raw')}for q in snaps if q['phase']!='corrupt']
 need(raws==expected_raw and len(raws)==len(r22),'exact actual canonical role roster')
 for x,r in zip(raws,r22):need({k:r[k]for k in x}==x and r['record']==state(x['raw'])and r['rawUTF16']==units(x['raw'])and r['report']==independent_report(x['raw']),'independent exact raw/checkpoint/math from native snapshots')
 actions=load(p/'actions.json');rays=load(p/'rays.json');images=load(p/'images.json')
 for r in images:named_bracket(r,sn,'image:'+r['name'],after='snapshot')
 for r in rays+actions:
  if r['name'] not in ('native-pagehide','native-pre-event-loss'):named_bracket(r,sn,r['name'])
 files=verify_files(p,load(p/'files.json'),docs,case,seeds,sn);verify_downloads(p,load(p/'downloads.json'),sn,docs,case,seeds)
 focus_control=load(p/'focus-controls.json');need(case=='focus' or focus_control is None,'no unrelated focus test instrumentation receipt');names=[];expected_pages={'normal':['normal'],'pointer':['pointer'],'focus':['focus','focus-peer'],'authority':['owner','reader','aba-owner','aba-reader'],'consent':['consent'],'gl':['gl','gl-peer'],'lifecycle':['lifecycle'],'integrity':['denied','poison','corrupt'],'visual':['visual']}.get(case,[case]);need([p['label']for p in pages]==expected_pages,'exact native case page roster')
 standard=[f"{r['name']}:{s}"for r in rays+actions if r['name'] not in ('native-pagehide','native-pre-event-loss')for s in ('before','after')]+[f"image:{r['name']}:{s}"for r in images for s in ('before','after')]+[f"download:{r['file']}:{s}"for r in load(p/'downloads.json')for s in ('before','after')]
 if case=='normal':
  need(sn['normal-initial']['raw'] is None and sn['normal-initial']['writes']==0,'native legacy entry blank station')
  want=[('select-unequal','select','select','nonzero','End'),('inspect-card','inspect','inspect',None,None),('east-six','E','E',6,'End'),('north-zero','N','N',0,'Home'),('west-zero','W','W',0,'Home'),('south-six','S','S',6,'End'),('radius-three','radius','radius',3,'End'),('ochre-all','ochre','ochre',12,'End'),('slate-zero','slate','slate',0,'Home'),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:delta(docs,r['before'],r['after'],r['type'],r['payload'],lambda x:x['id']=='ep0706-'+r['id']and x['type']==('click'if r['key'] is None else'change')and(r['key'] is None or x['value']==str(r['payload'])))
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'native sealed journal exact reopen');names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen','touch-cancel','canvas-exit'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='ep0706-model'];m=r['name'];need(r['hit']['name']=='detached_statics_badge / 0','actual original actionable panel initial ray')
   if m=='synthetic':need(any(x['type']=='pointerdown'and not x['trusted']for x in xs)and any(x['type']=='pointerup'and not x['trusted']for x in xs)and r['beforeScene']['camera']==r['afterScene']['camera'],'synthetic source and vendor camera inert')
   elif m=='wheel':need(any(x['type']=='wheel'and x['trusted']for x in xs)and r['beforeScene']['projection']!=r['afterScene']['projection'],'native zoom/no journal append')
   elif m=='chord':need(any(x['trusted']and x['buttons']==3 for x in xs),'actual native chord')
   elif m.startswith('unheld-'):
    kind=m.split('-',1)[1];downs=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['primary']is True and x['button']==0 and x['buttons']==1 and x['pointerType']==kind];moves=[x for x in xs if x['type']=='pointermove'and x['trusted']and x['primary']is True and x['buttons']==0 and x['pointerType']==kind]
    need(len(downs)==1 and any(x['pointerId']==downs[0]['pointerId']and x['ordinal']>downs[0]['ordinal']for x in moves)and r['beforeScene']['camera']==r['afterScene']['camera']and r['beforeScene']['projection']==r['afterScene']['projection'],'native same-owner unheld pointer no vendor rotation or append')
   elif m=='touch-cancel':need(any(x['type']=='pointerdown'and x['trusted']and x['pointerType']=='touch'for x in xs) and any(x['type']=='pointercancel'and x['trusted']and x['pointerType']=='touch'for x in xs),'genuine native touch cancellation')
   elif m=='canvas-exit':need(any(x['type']=='pointerdown'and x['trusted']for x in xs)and any(x['type']=='pointerleave'and x['trusted']for x in xs),'genuine matching canvas departure no write')
   else:need(any(x['type']=='pointermove'and x['trusted'] and x['buttons']==(1 if m=='drag'else 2)for x in xs)and r['beforeScene']['camera']!=r['afterScene']['camera'],'native held camera movement no source append')
  names=standard
 elif case=='viewport':
  need([r['name']for r in actions]==['viewport-select','viewport-outer-first','viewport-zero','viewport-collapsed-action','viewport-collapsed-theme','viewport-restore'],'exact actual source viewport perturbation and controls')
  r=actions[0];a,b=r['before'],r['after'];unchanged(docs,a,b,'native passive source selection exact raw');ev=doc(docs,a)['evidence'];down=event_match(ev,a,b,lambda e:e['type']=='pointerdown'and e['id']=='ep0706-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==1);up=event_match(ev,a,b,lambda e:e['type']=='pointerup'and e['id']=='ep0706-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==0)
  need(len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and down[0]['ordinal']<up[0]['ordinal']and all(abs(z['x']-r['x'])<=1 and abs(z['y']-r['y'])<=1 for z in down+up)and not b['plaqueHidden'],'native passive exact source pointer stationary ownership')
  need(r['beforeScene']['product']['fieldWidth']==1.36 and a['labels']['field']=='1360 mm common viewport field · 1360 mm current documentary field','actual starting metric field')
  def external(v,zero=False):
   pre,post=v['before'],v['after'];e=v['receipt'];unchanged(docs,pre,post,'controlled layout and outer redraw cannot mutate record')
   need(e['actualRenderer'] is True and e['before']['raw']==e['requestedState']['raw']==e['after']['raw']==pre['raw']==post['raw']and e['before']['writes']==e['requestedState']['writes']==e['after']['writes']==pre['writes']==post['writes'] and e['before']['ordinal']>=pre['ordinal']and e['after']['ordinal']<=post['ordinal']and e['before']['renderCalls']==e['requestedState']['renderCalls']==pre['renderCalls'],'same-task controlled actual renderer request')
   if zero:
    need(e['requested']['canvas']['width']==0 and e['requested']['canvas']['height']==0 and e['after']['viewportState']=='parked'and e['after']['canvasReady']is None and e['afterPlaque']['hidden']and post['viewportState']=='parked'and e['after']['draws']==pre['draws']==post['draws']and e['after']['renderCalls']==pre['renderCalls']==post['renderCalls']and e['after']['labels']['field']=='Viewport unavailable; model not rendered.'and v['afterScene']['product']is None,'actual collapsed layout and denied outer genuine native renderer frame')
   else:
    need(e['requestedStyle']=={'width':'1200px','height':'400px','display':'block'}and e['afterGeometry']['canvas']['width']==1200 and e['afterGeometry']['canvas']['height']==400 and e['after']['viewportState']=='ready'and e['after']['canvasReady']=='true'and e['after']['labels']['field']==post['labels']['field']=='2070 mm common viewport field · 2070 mm current documentary field'and e['after']['renderCalls']==pre['renderCalls']+1==post['renderCalls']and e['after']['draws']>pre['draws']and e['after']['draws']==post['draws']and e['afterPlaque']==v['settledPlaque']and not e['afterPlaque']['hidden']and v['afterScene']==v['settledScene'],'actual outer-first positive size/field and plaque synchronized before one native frame; stable RO no duplicate')
  external(actions[1]);external(actions[2],True);k=actions[3];delta(docs,k['before'],k['after'],'cycle',None,lambda e:e['id']=='ep0706-cycle'and e['type']=='click');need(k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls']and k['after']['viewportState']=='parked','explicit trusted independent action only, no collapsed draw')
  k=actions[4];unchanged(docs,k['before'],k['after'],'collapsed theme no raw mutations');need(k['changed']is True and k['after']['theme']=='dark'and k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls'],'native collapsed theme no actual render')
  need(len(event_match(doc(docs,k['before'])['evidence'],k['before'],k['after'],lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')))==1,'actual trusted theme button')
  external(actions[5]);need(actions[1]['receipt']['afterPlaque']['left']==actions[5]['receipt']['afterPlaque']['left']and actions[1]['receipt']['afterPlaque']['top']==actions[5]['receipt']['afterPlaque']['top'],'actual same-size restore exact anchored plaque')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(r['hit']['name']=='detached_statics_badge / 0','actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated+=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry'])
   else:
    w=delta(docs,a,b,'cycle',None);xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='ep0706-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='ep0706-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
  need(isolated>=1,'at least one genuine focus/hidden departure followed by same native owner up without intervening cancel; other native cancellations retained without isolation claim')
  names=standard+['focus-'+k+':departed'for k in ('mouse','pen','touch')]
 elif case=='authority':
  names=standard+['owner-before','reader-before','owner-after-reader-export','owner-withdrawn','reader-withdrawn','successor','aba-owner-before','aba-peer-before','aba-owner-withdrawn','aba-peer-after'];need(not actions,'no unrelated actions')
  for aa,bb in [('owner-before','reader-before'),('aba-owner-before','aba-peer-before')]:
   a,b=sn[aa],sn[bb];need(a['raw']==b['raw']==seeds['a']['raw']and a['authority']and not b['authority']and b['actionDisabled']and a['page']!=b['page'],'actual native exclusive writer/reader')
  ownerBefore=sn['owner-before'];ownerAfter=sn['owner-after-reader-export'];unchanged(docs,ownerBefore,ownerAfter,'independent owner retained during reader-only export');continuous_lease(doc(docs,ownerBefore)['evidence'],ownerBefore['ordinal'],ownerAfter['ordinal']);need(ownerBefore['authority']and ownerAfter['authority'],'native owner retained throughout actual reader export')
  for k in ('owner-withdrawn','reader-withdrawn','aba-owner-withdrawn'):
   q=sn[k];ev=doc(docs,q)['evidence'];need(q['phase']=='unknown'and q['hidden']and q['dataHidden']and q['actionDisabled']and not q['writes'],'native exact source withdrawal')
   if k!='reader-withdrawn':need(any(x['granted']and x['released'] is not None for x in ev['leases']),'actual native exclusive lock release')
  need(sn['owner-withdrawn']['raw']==sn['reader-withdrawn']['raw']==sn['successor']['raw']==seeds['b']['raw']and sn['successor']['authority']and not sn['successor']['writes'],'native successor exact peer raw and new lease')
  q=sn['aba-owner-withdrawn'];ev=doc(docs,q)['evidence'];need(q['raw']==seeds['a']['raw']and any(x['trusted']and x['local']and x['key']==KEY and x['oldValue']==seeds['a']['raw']and x['newValue']==x['current']==seeds['b']['raw']and x.get('controlledRestore')==seeds['a']['raw']for x in ev['storage']),'actual native peer B event then explicit controlled receiver A restoration')
  need(any(x['raw']==seeds['b']['raw']for x in doc(docs,sn['aba-peer-before'])['evidence']['external'])and any(x['raw']==seeds['a']['raw']for x in ev['external']),'explicit external controlled writes separately retained')
 elif case=='consent':
  need(not actions,'no unrelated case actions')
  for aa,bb,name,raw in [('A.json','B.json','B-wins',seeds['b']['raw']),('A2.json','B2.json','B2-wins',seeds['visual']['raw'])]:
   old,new=files[aa],files[bb];need(old['ordinal']<new['ordinal']and new['delivered']<old['delivered']and old['rejected']is(aa=='A2.json')and new['rejected']is False,'actual native latest chooser dominates delayed resolution/rejection')
   a,b=sn[name+':modal'],sn[name+':affirmed'];ev=doc(docs,a)['evidence'];need(len([x for x in ev['modal']if x['type']=='open'and new['delivered']<x['ordinal']<old['delivered']])==1,'exact new native modal before stale resolution/rejection');consent_commit(docs,a,b,raw)
  a,b=sn['native-chooser-cancel:before'],sn['native-chooser-cancel:after'];unchanged(docs,a,b,'native cancel stale input no mutation');ev=doc(docs,a)['evidence'];native_cancel(load(p/'chooser-cancel.json'),a,b,ev['events'],files['cancel-stale.json']['delivered'],files['cancel-stale.json']['selection']);need(not b['modal'],'native file cancel exact before stale arrival')
  for name in ('bom.json','malformed.json','noncanonical.json','oversize.json'):
   a,b=sn['file:'+name+':before'],sn['refused:'+name];unchanged(docs,a,b,'invalid native file no mutation');need(not b['modal'],'invalid file no consent')
  for name,id,typ in [('dialog-cancel','ep0706-cancel','click'),('dialog-escape','ep0706-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(len(actions)==1 and actions[0]['name']=='native-pre-event-loss'and actions[0]['kind']=='gl-pre-event','exact pre-event native graphics action')
  names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored','gl-lost2','gl-peer-before','gl-peer-after','gl-withdrawn','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  e=actions[0]['receipt'];pre,post=e['before'],e['after'];need(e['sameCanvas']is True and e['nativeLost']is True and pre['raw']==post['raw']==b['raw']and pre['writes']==post['writes']==b['writes']and pre['reads']==post['reads']and pre['draws']==post['draws']and pre['renderCalls']==post['renderCalls'] and post['nativeLost'] and post['hidden'] and post['dataHidden'] and post['actionDisabled']and post['exportDisabled']and not post['authority'],'pre-event genuine lost native context blocks source outer render/read/write')
  a,b=sn['gl-synthetic'],sn['gl-lost'];unchanged(docs,a,b,'actual native context loss exact raw');ev=doc(docs,a)['evidence'];loss=event_match(ev,a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='ep0706-model');need(b['nativeLost']and b['phase']=='graphics-held'and b['hidden']and b['dataHidden']and b['actionDisabled']and b['exportDisabled']and not b['authority'] and len(loss)==1 and post['ordinal']<loss[0]['ordinal'],'actual native context loss event after direct health guard')
  a,z=sn['gl-lost'],sn['gl-settled'];unchanged(docs,a,z,'lost native context parked exact record');need(a['draws']==z['draws'] and a['reads']==z['reads']and a['renderCalls']==z['renderCalls'],'native loss no polling/mutation/draw')
  receipt=ev.get('graphicsLosses');need(isinstance(receipt,list)and len(receipt)==2,'exact two native loss and one restore invocation per event')
  first=receipt[0];z=sn['gl-restored'];unchanged(docs,b,z,'actual first restore exact same journal');restores=event_match(ev,b,z,lambda x:x['type']=='webglcontextrestored'and x['id']=='ep0706-model');need(z['phase']=='ready'and z['authority'] and not z['nativeLost'] and not z['hidden']and z['draws']>b['draws'] and len(restores)==1 and z['theme']==b['theme'],'genuine native graphics restoration retained writer and raw');continuous_lease(ev,sn['gl-before']['ordinal'],z['ordinal'])
  native_gl_pair(first,'outer',sn['gl-synthetic'],sn['gl-lost'],sn['gl-settled'],z,ev,loss[0],restores[0],e)
  matte='#e8dfce'if z['theme']=='light'else'#302f2d';expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color(process.argv[1]).getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))",matte],text=True));actual_restore_frame(ev,b,z,restores[0],expected)
  a,w,rest=sn['gl-lost2'],sn['gl-withdrawn'],sn['gl-restored-held'];peer0,peer1=sn['gl-peer-before'],sn['gl-peer-after'];need(same(a,w)and same(w,rest)and a['raw']==peer0['raw']==seeds['visual']['raw']and w['raw']==rest['raw']==peer1['raw']==seeds['b']['raw'] and a['nativeLost'] and w['nativeLost'] and not rest['nativeLost'] and w['phase']==rest['phase']=='unknown' and not w['authority']and not rest['authority'] and all(q['hidden'] and q['dataHidden'] and q['actionDisabled'] and q['exportDisabled'] and q['importDisabled']for q in (w,rest)) and a['writes']==w['writes']==rest['writes']==0 and a['reads']==w['reads']==rest['reads']and a['draws']==w['draws']==rest['draws'],'actual lost-context peer withdrawal and restored held state exact no read/draw/write')
  ev=doc(docs,a)['evidence'];second=receipt[1];secondLoss=event_match(ev,sn['gl-restored'],a,lambda x:x['type']=='webglcontextlost'and x['id']=='ep0706-model');secondRestore=event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='ep0706-model')
  need(len(secondLoss)==len(secondRestore)==1,'exact second native loss and restore events');native_gl_pair(second,'direct',sn['gl-restored'],a,w,rest,ev,secondLoss[0],secondRestore[0])
  storage=[x for x in ev['storage']if x['trusted']and x['local']and x['key']==KEY and x['oldValue']==a['raw']and x['newValue']==x['current']==w['raw'] and a['ordinal']<x['ordinal']<=w['ordinal']]
  release=[x for x in ev['leases']if x['granted']and x['released'] is not None and storage and storage[0]['ordinal']<x['released']<=w['ordinal']]
  pe=doc(docs,peer0)['evidence'];need(len(storage)==len(release)==1 and any(x['before']==peer0['raw']and x['raw']==peer1['raw'] and peer0['ordinal']<x['ordinal']<=peer1['ordinal']for x in pe['external'])and len(event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='ep0706-model'))==1,'trusted peer storage and actual exclusive lease release before held native restoration')
  z=sn['gl-reopen'];need(z['loader']!=rest['loader']and z['authority']and z['raw']==rest['raw'] and z['writes']==0,'explicit native reopen acquires peer record and fresh writer')
 elif case=='lifecycle':
  names=['lifecycle-before','lifecycle-peer','lifecycle-reopen'];need(len(actions)==1 and actions[0]['name']=='native-pagehide','native lifecycle receipt');a,b=sn['lifecycle-before'],sn['lifecycle-reopen'];x=actions[0];r=x['receipt'];armed=x['armed'];peer=sn['lifecycle-peer']
  need(x['before']==a and x['after']==b and x['peer']==peer and armed==doc(docs,a)['evidence']['pagehideArmed'] and armed['phase']=='ready'and armed['authority'] is True and armed['ordinal']<=a['ordinal'] and armed['raw']==a['raw'],'actual source-ready observer installation after product boot and exact named peer')
  need(a['raw']==b['raw']==peer['raw']==r['raw']==seeds['a']['raw']and a['authority']and b['authority']and a['loader']!=b['loader']and not b['writes']and r['trusted']and r['stage']=='after'and r['phase']=='unknown'and r['hidden']and r['dataHidden']and r['actionDisabled']and not r['authority']and r['armedOrdinal']==armed['ordinal']and r['currentWindow']is True and (r['targetWindow']or r['targetDocument']),'actual late same-target native document departure and same exact saved record on reopen')
  native_pagehide_order(armed,a,r,pages[0]['pagehide'])
  query=x['lockQuery'];need(isinstance(query,dict)and set(query)=={'held','pending'} and all(z['name']!=KEY for z in query['held']+query['pending']),'actual native lock query confirms no old exclusive source lease before reopen')
  need(a['page']==peer['page']==b['page'] and a['frame']==peer['frame']==b['frame']and len({a['loader'],peer['loader'],b['loader']})==3 and urllib.parse.urlsplit(peer['url']).path==PEER and not doc(docs,peer)['evidence']['leases'],'exact same native tab/frame with three distinct document loaders and peer no source lease')
  for q in (a,b):continuous_lease(doc(docs,q)['evidence'],q['ordinal'],q['ordinal'])
 elif case=='integrity':
  names=standard+['storage-denied','poison-refused','forensic-before','repair:modal','repair:affirmed','repair-recovered'];need(not actions,'integrity exact action roster')
  for k in ('storage-denied','poison-refused'):
   q=sn[k];need(q['phase']=='unknown'and q['hidden']and q['dataHidden']and q['actionDisabled']and q['draws']==q['writes']==0,'native exact startup fail closed')
  need(doc(docs,sn['storage-denied'])['evidence']['denials'],'controlled native storage read denial');a=sn['forensic-before'];bridge=p/'utf16-bridge.json';exact_bridge(forensic_json_receipt(bridge.read_bytes()),a);need(a['phase']=='corrupt'and not a['exportDisabled'],'exact corrupt raw forensic state');consent_commit(docs,sn['repair:modal'],sn['repair:affirmed'],seeds['blank']['raw'],True);need(sn['repair-recovered']['raw']==seeds['blank']['raw']and sn['repair-recovered']['authority'],'native explicit repair')
 else:
  need([r['name']for r in actions]==['theme-light','theme-dark'],'exact actual theme action roster')
  for t,r in zip(('light','dark'),actions):
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native theme no record mutation');need(b['theme']==t and r['changed']==(a['theme']!=t),'exact actual theme transition')
   if r['changed']:need(len(event_match(doc(docs,a)['evidence'],a,b,lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')and e['asset'] is None and e['view'] is None))==1,'native actual theme click')
  names=standard
 exact_names(sn,names)
 exact_write_roster(docs,sn,case_write_pairs(case))
 for r in [x for x in images if x['kind']=='model']+rays:
  a=r['before'];ev=doc(docs,a)['evidence'];asset=r['asset']if 'asset'in r else r['scene']['asset'];view=r['view']
  for field,value in [('asset',asset),('view',view)]:
   xs=[x for x in ev['events']if x['trusted']and x['type']=='click'and x[field] is not None and x['ordinal']<=a['ordinal']];need(xs and xs[-1][field]==value and xs[-1]['raw']==a['raw'],'exact actual native fixed source/view choice')
 return len(sn),len(actions)
def first_event(row,revision):
 need(row=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH} and row['created'] is True and row['forced'] is False and row['deleted'] is False,'exact unforced first natural branch creation event')
def verify_inventory(folder,case,revision,run):
 first_event(load(folder/'first-natural-event.json'),revision)
 m=load(folder/'artifact-inventory.json');q=load(folder/'runner.json');actual={}
 for p in folder.rglob('*'):
  if p.is_file()and p!=folder/'artifact-inventory.json':
   need(not p.is_symlink(),'artifact no symlinks');b=p.read_bytes();actual[p.relative_to(folder).as_posix()]={'bytes':len(b),'sha256':SHA(b)}
 need(m=={'runner':q,'files':actual}and q['QA_CASE']==case and q['GITHUB_RUN_ID']==run and q['GITHUB_RUN_ATTEMPT']=='1'and q['GITHUB_SHA']==revision and q['GITHUB_REF']==BRANCH and q['GITHUB_JOB']=='capture'and q['RUNNER_OS']=='Linux'and q['RUNNER_ARCH']=='X64'and q['RUNNER_NAME'],'exact official first natural runner and full inventory')
 return len(actual)
def selftest(seeds):
 import copy
 out={'scope':'modeled independent verifier only','positive':[],'negative':[]}
 def pos(name,f):f();out['positive'].append(name)
 def neg(name,f):
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError,ZeroDivisionError,FileNotFoundError):out['negative'].append(name);return
  raise AssertionError('modeled forged evidence accepted: '+name)
 head='a'*40;event={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':head,'ref':BRANCH};pos('exact modeled first natural event',lambda:first_event(event,head))
 for k,v in [('created',False),('forced',True),('deleted',True),('before','b'*40),('after','c'*40),('ref','refs/heads/main'),('created',1)]:neg('counterfeit first event '+k+' '+str(v),lambda k=k,v=v:first_event({**event,k:v},head))
 for k,r in seeds.items():pos('exact seed '+k,lambda r=r:need(state(r['raw'])==r['record']and independent_report(r['raw'])==r['report'],'canonical independent arithmetic'))
 raw=seeds['a']['raw'];neg('noncanonical whitespace',lambda:state(raw+' '));neg('source pin forged',lambda:state(raw.replace(SOURCES['model'],'0'*64)));neg('checkpoint forged',lambda:state(raw.replace('"masses":[4,2,2,2]','"masses":[5,2,2,2]')))
 neg('invalid action',lambda:state(raw.replace('"action":"E"','"action":"process"')))
 neg('sealed checkpoint forged',lambda:state(seeds['normal']['raw'].replace('"sealed":true','"sealed":false')))
 saved='readable damaged journal\u0000\ud800';snap={'page':0,'loader':'L','frame':'F','raw':saved,'rawUnits':units(saved)};receipt={k:snap[k]for k in ('page','loader','frame')};receipt['encoded']=json.dumps({'raw':saved,'rawUnits':units(saved)},ensure_ascii=True)
 pos('lossless exact native UTF16 bridge',lambda:exact_bridge(receipt,snap));neg('lossy lone unit rejected',lambda:exact_bridge({**receipt,'encoded':receipt['encoded'].replace('\\ud800','\\ufffd')},snap));neg('wrong frame bridge',lambda:exact_bridge({**receipt,'frame':'X'},snap))
 a={'page':0,'loader':'L','frame':'F','raw':None,'ordinal':1,'writes':0,'authority':True};b={**a,'raw':raw,'ordinal':6,'writes':1};w={'before':None,'raw':raw,'readback':raw,'rawUnits':units(raw),'ordinal':5,'authority':True,'stack':ROOT+'app.mjs '+ROOT+'session.mjs'};lease={'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':0,'callback':1,'granted':True,'released':None};doc0={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':[lease]}}}
 pos('one owner exact canonical append',lambda:delta(doc0,a,b,'E',4));neg('external stack rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'stack':'external'}]}}},a,b,'E',4));neg('mismatched UTF16 write',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'rawUnits':[]}]}}},a,b,'E',4))
 for label,ls in [('missing',[]),('foreign',[{**lease,'name':'unrelated'}]),('wrong options',[{**lease,'options':{}}]),('duplicate',[lease,lease]),('released mid-write',[{**lease,'released':5}])]:
  neg('canonical native append rejects '+label+' lease',lambda ls=ls:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':ls}}},a,b,'E',4))
 repairA={**a,'phase':'corrupt','authority':False,'raw':'damaged','modal':True};repairB={**b,'phase':'ready','raw':seeds['blank']['raw'],'modal':False};repairW={**w,'before':repairA['raw'],'raw':repairB['raw'],'readback':repairB['raw'],'rawUnits':units(repairB['raw'])};click={'id':'ep0706-affirm','type':'click','raw':'damaged','modal':True,'trusted':True,'ordinal':2};close={'type':'close','ordinal':3}
 for label,ls in [('exact',[lease]),('foreign',[{**lease,'name':'unrelated','options':{}}]),('missing',[]),('expired',[{**lease,'released':4}])]:
  test=lambda ls=ls:consent_commit({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[repairW],'leases':ls,'events':[click],'modal':[close]}}},repairA,repairB,repairB['raw'],True)
  (pos if label=='exact'else neg)('corrupt native repair '+label+' lease',test)
 pos('modeled genuine native read-only export no local grant',lambda:continuous_lease({'leases':[]},1,6,False))
 neg('native read-only export falsely claims local grant',lambda:continuous_lease({'leases':[lease]},1,6,False))
 eurl='http://127.0.0.1:12345'+ROOT;dr={'file':'reader-journal.json','url':'blob:http://127.0.0.1:12345/unique','bytes':5,'sha256':'a'*64};bl={'url':dr['url'],'size':5,'bytes':5,'sha256':dr['sha256'],'mime':'application/json','ordinal':3,'revoked':5,'stack':eurl+'app.mjs?viewer-theme=1:157:40'}
 pos('exact modeled native read-only export Blob identity',lambda:export_blob({'blobs':[bl]},dr,{'ordinal':2},{'url':eurl},{'ordinal':6}))
 for label,change in [('foreign URL',{'url':'blob:http://evil/other'}),('wrong MIME',{'mime':'image/png'}),('wrong source stack',{'stack':eurl+'app.mjs:140:40'}),('retired pre-correction exact stack',{'stack':eurl+'app.mjs?viewer-theme=1:140:40'}),('late revocation',{'revoked':7}),('prior Blob',{'ordinal':1})]:
  neg('native download rejects '+label,lambda change=change:export_blob({'blobs':[{**bl,**change}]},dr,{'ordinal':2},{'url':eurl},{'ordinal':6}))
 # Complete terminal roster: an extra source-owned write after the last
 # named snapshot must be rejected even when the original action was valid.
 writeA={**a,'at':1};writeB={**b,'at':6};end={**writeB,'ordinal':8,'at':8,'rawUnits':units(writeB['raw'])};frame={'id':'F','url':eurl}
 d0={(0,'L'):{'frame':frame,'evidence':{'writes':[w],'snapshot':end}}};n0={'approved:before':writeA,'approved:after':writeB};pairs=[('approved:before','approved:after')]
 pos('exact modeled terminal native write roster',lambda:exact_write_roster(d0,n0,pairs))
 late={**w,'ordinal':7,'before':raw,'raw':seeds['b']['raw'],'readback':seeds['b']['raw'],'rawUnits':units(seeds['b']['raw'])}
 neg('unbracketed otherwise native-shaped late source write rejected',lambda:exact_write_roster({(0,'L'):{'frame':frame,'evidence':{'writes':[w,late],'snapshot':{**end,'writes':2,'raw':late['raw'],'rawUnits':late['rawUnits']}}}},n0,pairs))
 neg('forged terminal snapshot write count rejected',lambda:exact_write_roster({(0,'L'):{'frame':frame,'evidence':{'writes':[w],'snapshot':{**end,'writes':2}}}},n0,pairs))
 neg('duplicate write bracket cannot account twice',lambda:exact_write_roster(d0,n0,pairs+pairs))
 neg('unaccounted product writer in native peer document rejected',lambda:exact_write_roster({**d0,(1,'P'):{'frame':{'id':'P','url':'http://127.0.0.1:12345'+PEER},'evidence':{'writes':[w],'snapshot':end}}},n0,pairs))
 for k,count in [('normal',15),('pointer',7),('focus',3),('viewport',1),('consent',2),('integrity',1),('authority',0),('gl',0),('lifecycle',0),('visual',0),('narrow_320',0),('narrow_390',0),('narrow_768',0)]:
  pos('exact modeled closed write roster '+k,lambda k=k,count=count:need(len(case_write_pairs(k))==count,'exact closed case cardinality'))
 neg('rewritten action prefix',lambda:delta(doc0,a,b,'E',5))
 focus_scene={'asset':'direct','product':{'view':'monitor'},'rendererCanvas':True,'camera':[0]*16,'projection':[0]*16,'backing':[200,100],'zoom':1}
 focus_geometry={'canvas':{'x':10,'y':20,'width':200,'height':100}};witness={'asset':'direct','view':'monitor','rect':[10,20,210,120,200,100],'projection':[1,200,100]+[0]*32};point=[30,40]
 base={**a,'raw':None,'writes':0,'phase':'ready','authority':True,'hidden':False,'viewportState':'ready','canvasReady':'true','focused':True,'visibility':'visible'}
 before={**base,'ordinal':1};before_focus=before;mid={**base,'ordinal':5,'focused':False,'visibility':'hidden'};after={**base,'ordinal':9}
 common={'raw':None,'trusted':True,'witness':witness,'renderCalls':0,'x':30,'y':40}
 events=[{**common,'type':'pointerdown','id':'ep0706-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':1,'primary':True,'ordinal':2},{**common,'type':'blur','targetWindow':True,'ordinal':4},{**common,'type':'visibilitychange','targetDocument':True,'visibility':'hidden','documentHidden':True,'ordinal':5},{**common,'type':'pointerup','id':'ep0706-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':0,'primary':True,'ordinal':8}]
 def focus(xs=events,ev=None,scene=focus_scene,geometry=focus_geometry):
  return focus_evidence({'events':sorted(xs,key=lambda z:z['ordinal']),'focusDraws':[],**(ev or {})},before_focus,mid,after,'mouse',point,scene,geometry)
 pos('modeled genuine Window plus hidden then same owner up',lambda:need(focus(),'isolated'))
 neg('descendant blur cannot pose as Window',lambda:focus([dict(x,targetWindow=False)if x['type']=='blur'else x for x in events]));neg('synthetic blur cannot pose as native',lambda:focus([dict(x,trusted=False)if x['type']=='blur'else x for x in events]))
 neg('visible change cannot pose as hidden',lambda:focus([dict(x,visibility='visible')if x['type']=='visibilitychange'else x for x in events]))
 neg('different owner up cannot prove isolated departure',lambda:need(focus([dict(x,pointerId=8)if x['type']=='pointerup'else x for x in events]),'isolated'))
 cancel={**events[0],'type':'pointercancel','ordinal':3};pos('modeled earlier cancel expressly not isolated',lambda:need(not focus(events+[cancel]),'not isolated'))
 for name,change in [('prior same owner nonprimary up',{'type':'pointerup','primary':False}),('same ID invalid second down',{'type':'pointerdown','primary':False}),('source view click',{'type':'click','view':'whole'}),('graphics loss',{'type':'webglcontextlost'}),('resize',{'type':'resize'}),('scroll',{'type':'scroll'})]:
  z={**events[0],**change,'ordinal':3};neg('focus retirement '+name,lambda z=z:need(focus(events+[z]),'not isolated'))
 for name,change in [('fake DIV',{'tag':'DIV'}),('unowned DOM point',{'pointOwner':False}),('foreign canvas',{'canvasTarget':False}),('wrong backing',{'witness':{**witness,'projection':[1,201,100]+[0]*32}}),('wrong pose',{'witness':{**witness,'projection':[1,200,100]+[1]+[0]*31}}),('wrong rect',{'witness':{**witness,'rect':[11,20,211,120,200,100]}})]:
  neg('focus exact initial ray rejects '+name,lambda change=change:need(focus([{**events[0],**change},*events[1:]]),'isolated'))
 neg('focus changed native draw witness rejects',lambda:need(focus([*events[:-1],{**events[-1],'renderCalls':1}],{'focusDraws':[{'ordinal':6,'witness':{**witness,'rect':[11,20,211,120,200,100]}}]}),'isolated'))
 neg('focus trusted storage event rejects',lambda:need(focus(ev={'storage':[{'trusted':True,'local':True,'key':KEY,'ordinal':6}]}),'isolated'))
 row={'before':a,'after':b};ss={'model:x:before':a,'model:x:after':b};pos('exact named snapshot bracket',lambda:named_bracket(row,ss,'model:x'));neg('forged snapshot bracket',lambda:named_bracket({**row,'after':{**b,'ordinal':8}},ss,'model:x'))
 origin=urllib.parse.urlsplit('http://127.0.0.1:12345');r={'url':'http://127.0.0.1:12345'+SOLVER,'method':'GET','loader':'L','frame':'F','type':'Fetch'};v={**r,'status':200};body={'path':SOLVER,'bytes':2,'sha256':'x','representation':'decoded-text'};pin={'bytes':2,'sha256':'x'};orb={'bytes':38797,'sha256':BOM_SHA}
 pos('exact native URL body modeled',lambda:need(exact_body(origin,r,v,body,pin,orb)==SOLVER,'exact'));neg('foreign HTTP host',lambda:exact_body(origin,{**r,'url':'https://example.com'+SOLVER},{**v,'url':'https://example.com'+SOLVER},body,pin,orb));neg('body mismatch',lambda:exact_body(origin,r,v,{**body,'sha256':'bad'},pin,orb));neg('loader mismatch',lambda:exact_body(origin,r,{**v,'loader':'X'},body,pin,orb))
 fake={**r,'type':'Image','url':r['url']+'?viewer-theme=1'};neg('solver viewer-theme image forged',lambda:exact_body(origin,fake,{**fake,'status':200},body,pin,orb))
 d={'frame':{'url':origin.geturl()+ROOT}};rq={**r,'type':'Fetch','documentURL':d['frame']['url'],'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':79},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':218}]}}}
 pos('modeled exact native verified solver fetch class',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 for label,wrong in [('image',{**rq,'type':'Image'}),('parser',{**rq,'initiator':{'type':'parser','url':d['frame']['url']}}),('foreign stack',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':'https://example.com'+ROOT+'pointer.mjs'}]}}}),('foreign document',{**rq,'documentURL':origin.geturl()+PEER}),('wrong source stack line',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':78},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':218}]}}})]:
  neg('verified solver rejects '+label,lambda wrong=wrong:exact_dependency(origin,wrong,wrong,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 for j,query in [(0,'?forged=1'),(1,'?foreign=1')]:
  bad=copy.deepcopy(rq);z=bad['initiator']['stack']['callFrames'][j];z['url']=z['url'].split('?')[0]+query
  neg('exact verified Fetch rejects forged native stack query '+str(j),lambda bad=bad:exact_dependency(origin,bad,bad,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 urls={origin.geturl()+ROOT+'pointer.mjs',origin.geturl()+ROOT+'app.mjs?viewer-theme=1'}
 pos('native current verified Fetch admitted actual owning URLs',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public'),urls))
 neg('native current verified Fetch cannot borrow another document parent URL',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public'),{next(iter(urls))}))
 bad=copy.deepcopy(rq);bad['initiator']['stack']['callFrames'][1]['lineNumber']=198;neg('retired exact pre-correction Fetch source line',lambda:exact_dependency(origin,bad,bad,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public'),urls))
 pos('exact standard publisher app query',lambda:need(query_allowed(ROOT+'app.mjs','viewer-theme=1',False),'query'))
 neg('unpublished app URL without expected query',lambda:need(query_allowed(ROOT+'app.mjs','',False),'query'))
 neg('legacy theme query cannot become current theme query',lambda:need(query_allowed('/scripts/theme.js','v=3',False),'query'))
 data={**rq,'type':'Image','url':'data:image/png;base64,Zm9v'};neg('arbitrary data image with native-shaped source stack',lambda:exact_local_data(origin,data,d,{ROOT+'app.mjs',ROOT+'pointer.mjs'},pathlib.Path('public')))
 scroll={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0};pos('exact native scrollbar gutter domain',lambda:need(exact_client_width(scroll,320)==305,'real client'));neg('horizontal overflow hidden in gutter',lambda:exact_client_width({**scroll,'doc':312},320))
 bg=[245,241,230];ink=[17,17,17];im=Image.new('RGB',(64,48),tuple(bg));f=ImageFont.truetype(FONT_PATHS['BTS Century/400'],24);ImageDraw.Draw(im).text((8,6),'O',font=f,fill=tuple(ink));pos('pinned modeled native-glyph shape positive',lambda:ink_support(im,(0,0,64,48),'O','BTS Century/400',24,ink,bg))
 flat=Image.new('RGB',(64,48),tuple(ink));neg('flat target fill no glyph',lambda:ink_support(flat,(0,0,64,48),'O','BTS Century/400',24,ink,bg))
 inner=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(inner).rectangle((12,10,34,33),fill=tuple(ink));neg('plain filled rectangle no glyph',lambda:ink_support(inner,(0,0,64,48),'O','BTS Century/400',24,ink,bg))
 edge=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(edge).line((0,6,0,28),fill=tuple(ink),width=1);neg('neighbor fringe cannot prove glyph',lambda:ink_support(edge,(0,0,64,48),'O','BTS Century/400',24,ink,bg))
 for name,font in [('title','BTS Headline/400'),('heading','BTS Gothic/700'),('bold','BTS Century/700')]:pos('exact bundled source font '+name,lambda font=font:need(font_ref(font,'A',24,1).width>0,'real pinned face'))
 neg('missing all text roles',lambda:roles_verify(pathlib.Path('.'),[],[],{},'narrow_320',seeds))
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'ep0706-chart','connected':True}}
 base={'page':0,'loader':'L','frame':'F','raw':None,'rawUnits':None,'authority':True,'writes':0,'ordinal':1,'at':1,'url':'http://127.0.0.1:1/'}
 model={'scene':{'x':0},'snapshot':base};docs={(0,'L'):{'frame':{'id':'F'},'evidence':{'snapshot':{**base,'ordinal':9,'at':9}}}}
 blob={};tiles=[]
 for i,sy,row,end in [(0,1,1,5),(1,5,5,8)]:
  name=f'overview-tile-demo-{i:02d}-{i}.png';im=Image.new('RGB',(10,4),(i*50,20,40));blob[name]=im
  pre={**layout,'scroll':[0,sy]};a={**base,'ordinal':2+i*2,'at':2+i*2};b={**a,'ordinal':3+i*2,'at':3+i*2}
  tiles.append({'file':name,'bitmap':[10,4],'sha256':str(i),'clip':[1,row-sy,6,end-sy],'dest':[0,row-1],'before':pre,'after':pre,'beforeScene':model['scene'],'afterScene':model['scene'],'beforeState':a,'afterState':b,'frame':'F','loader':'L'})
 overview_image=Image.new('RGB',(5,7))
 for t in tiles:overview_image.paste(blob[t['file']].crop(t['clip']),tuple(t['dest']))
 blob['overview-demo.png']=overview_image
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#ep0706-chart','elementBox':layout['rect'],'tiles':tiles}
 get=lambda p,r:blob[r['file']]
 pos('exact modeled native tile composition',lambda:verify_overview(None,overview,model,docs,get))
 import copy
 def malformed_tiles(kind):
  o=copy.deepcopy(overview)
  if kind=='gap':o['tiles'][1]['dest']=[0,5]
  elif kind=='geometry':o['tiles'][1]['after']['rect']['w']=4
  elif kind=='missing':o['tiles']=o['tiles'][:1]
  elif kind=='source':o['tiles'][1]['afterState']['raw']='foreign'
  elif kind=='pixels':blob['overview-demo.png']=Image.new('RGB',(5,7),(1,2,3))
  try:verify_overview(None,o,model,docs,get)
  finally:blob['overview-demo.png']=overview_image
 for k in ['gap','geometry','missing','source','pixels']:neg('native tile '+k+' tamper rejected',lambda k=k:malformed_tiles(k))
 # The source middle-dot needs a centered component, not an adjacent letter.
 dot=Image.new('RGB',(7,19),tuple(bg));ImageDraw.Draw(dot).rectangle((2,8,4,10),fill=tuple(ink));ImageDraw.Draw(dot).rectangle((5,17,6,18),fill=tuple(ink))
 pos('centered source middle-dot with neighboring stroke',lambda:need(member_glyph_fit(dot,(0,0,7,19),'·','BTS Century/400',20,ink,bg)[0]=='ok','true middle dot'))
 erased=dot.copy();ImageDraw.Draw(erased).rectangle((0,6,6,12),fill=tuple(bg));neg('erased middle-dot with adjacent stroke rejected',lambda:need(member_glyph_fit(erased,(0,0,7,19),'·','BTS Century/400',20,ink,bg)[0]=='ok','dot'))
 adjacent=erased.copy();ImageDraw.Draw(adjacent).rectangle((5,8,6,10),fill=tuple(ink));neg('adjacent-only shifted dot rejected',lambda:need(member_glyph_fit(adjacent,(0,0,7,19),'·','BTS Century/400',20,ink,bg)[0]=='ok','dot'))
 layout={'inputId':'ep0706-file','inputTag':'INPUT','labelTag':'DIV','siblingLabel':{'tag':'LABEL','for':'ep0706-file','sameParent':True,'connected':True,'text':'Import canonical virtual journal','rect':{'x':10,'y':10,'right':295,'bottom':20,'w':285,'h':10}},'connected':True,'belongs':True,'owner':{'id':'ep0706-file','tag':'INPUT'},'minWidth':'0px','maxWidth':'100%','viewport':[320,844,1],'theme':'light','scroll':{'x':0,'doc':305,'body':305,'bodyClient':305,'client':305},'input':{'x':10,'y':20,'w':285,'h':40,'right':295,'bottom':60},'label':{'x':10,'y':10,'w':285,'h':50,'right':295,'bottom':60}}
 pos('modeled actual narrow file rect within label/client',lambda:exact_file_layout(layout,320,'light'))
 neg('original 337 versus 305 native overflow rejected',lambda:exact_file_layout({**layout,'scroll':{**layout['scroll'],'doc':337}},320,'light'))
 neg('input wider than parent label rejected',lambda:exact_file_layout({**layout,'input':{**layout['input'],'w':296,'right':306}},320,'light'))
 neg('unbounded native browser file input CSS rejected',lambda:exact_file_layout({**layout,'maxWidth':'none'},320,'light'))
 # Exact two source images cannot be accepted by a current or unrelated loader.
 legacy_doc={'frame':{'url':'http://127.0.0.1:1'+LEGACY.removesuffix('index.html')}};native_img={'type':'Image'}
 for path,(n,h)in LEGACY_IMAGES.items():
  pin={'bytes':n,'sha256':h,'sourceBytes':n,'sourceSha256':h}
  pos('exact modeled retained legacy photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,legacy_doc,True,pin))
  pos('actual current documentary image role '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,{'frame':{'url':'http://127.0.0.1:1'+ROOT}},False,pin));neg('unrelated loader cannot claim documentary photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,{'frame':{'url':'http://127.0.0.1:1/foreign'}},False,pin))
  neg('wrong response role for legacy photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,{'type':'Script'},legacy_doc,True,pin))
  neg('forged legacy photo raw hash '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,legacy_doc,True,{**pin,'sourceSha256':'0'*64}))
 neg('unrelated image path cannot claim legacy photo',lambda:legacy_photo_owner('/equipment/07-06/unrelated.png',native_img,native_img,legacy_doc,True,pin))
 # Retain the actual forensic LF delimiter and isolated UTF16 unit.
 native_bridge=json.dumps(receipt,ensure_ascii=True).encode()+bytes([10]);pos('exact bridge actual LF and UTF16 delimiter',lambda:need(forensic_json_receipt(native_bridge)==receipt,'exact bridge bytes'));neg('literal backslash-n delimiter rejected',lambda:forensic_json_receipt(native_bridge[:-1]+bytes([92,110])))
 old_literal='readable damaged journal'+chr(92)+'u0000'+chr(92)+'ud800';neg('old literal backslash-u seed rejected',lambda:exact_bridge({**receipt,'encoded':json.dumps({'raw':old_literal,'rawUnits':units(old_literal)},ensure_ascii=True)},snap))
 sourceURL='http://127.0.0.1:1'+ROOT;arm={'phase':'ready','authority':True,'raw':None,'rawUnits':None,'writes':0,'at':0,'ordinal':3,'url':sourceURL};before={'raw':None,'rawUnits':None,'at':.5,'ordinal':4,'url':sourceURL,'writes':0,'phase':'ready','authority':True}
 early={'stage':'before','trusted':True,'raw':None,'rawUnits':None,'persisted':False,'phase':'ready','authority':True,'armedOrdinal':3,'currentWindow':True,'targetWindow':False,'targetDocument':True,'ordinal':6,'eventToken':5,'eventPhase':2,'sourceURL':sourceURL,'url':sourceURL,'writes':0,'at':1}
 late={**early,'stage':'after','phase':'unknown','authority':False,'hidden':True,'dataHidden':True,'actionDisabled':True,'exportDisabled':True,'importDisabled':True,'rawUnits':None,'ordinal':7,'at':2}
 pos('exact late same-target capture after source boot',lambda:native_pagehide_order(arm,before,late,[early,late]))
 old_after={**early,'stage':'after','ordinal':5,'at':2};neg('old early after observer still ready rejected',lambda:native_pagehide_order(arm,before,old_after,[early,old_after]))
 neg('pagehide wrong current target rejected',lambda:native_pagehide_order(arm,before,{**late,'currentWindow':False},[early,{**late,'currentWindow':False}]))
 neg('pagehide observer armed before source ready rejected',lambda:native_pagehide_order({**arm,'phase':'loading'},before,late,[early,late]))
 for name,aa,bb,ee,ll in [('arm raw units',{**arm,'rawUnits':[999]},before,early,late),('early raw units',arm,before,{**early,'rawUnits':[999]},late),('persisted mismatch',arm,before,early,{**late,'persisted':True}),('native time predates arm',{**arm,'at':100},{**before,'at':101},early,late)]:
  neg('native pagehide rejects '+name,lambda aa=aa,bb=bb,ee=ee,ll=ll:native_pagehide_order(aa,bb,ll,[ee,ll]))
 ca={'ordinal':1,'raw':'x','writes':2};cb={'ordinal':10,'raw':'x','writes':2};ce=[{'id':'ep0706-file','tag':'INPUT','type':'click','ordinal':2,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False},{'id':'ep0706-file','tag':'INPUT','type':'cancel','ordinal':3,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False}]
 cr={'before':ca,'after':cb,'method':'Page.setInterceptFileChooserDialog','enable':{'enabled':True,'cancel':True},'enableResult':{},'disable':{'enabled':False},'disableResult':{},'emptyAfterHandler':{'tag':'INPUT','id':'ep0706-file','connected':True,'files':[],'value':'','ordinal':4}}
 pos('modeled actual native chooser cancel empty source FileList before stale delivery',lambda:native_cancel(cr,ca,cb,ce,5))
 for name,change in [('wrong DOM tag',{'tag':'DIV'}),('nonempty foreign FileList',{'files':[{'name':'forged.json'}]}),('synthetic cancel',{'trusted':False})]:
  neg('native cancel rejects '+name,lambda change=change:native_cancel(cr,ca,cb,[ce[0],{**ce[1],**change}],5))
 for name,change in [('post-handler nonempty',{'files':['cancel-stale.json']}),('post-handler old value',{'value':'fakepath'}),('post-handler after stale arrival',{'ordinal':6})]:
  neg('native cancel rejects '+name,lambda change=change:native_cancel({**cr,'emptyAfterHandler':{**cr['emptyAfterHandler'],**change}},ca,cb,ce,5))
 neg('native chooser cancellation missing CDP cancel:true',lambda:native_cancel({**cr,'enable':{'enabled':True}},ca,cb,ce,5))
 # Modeled CDP receipt adversaries exercise the same actual-focus checker.
 origin='http://127.0.0.1:1';pages=[{'origin':origin,'documents':[{'frame':{'url':origin+ROOT,'id':'S'}}]},{'origin':origin,'documents':[{'frame':{'url':origin+PEER,'id':'P'}}]}];targets={}
 for name,frame,url,tid in [('source','S',origin+ROOT,'a'*32),('peer','P',origin+PEER,'b'*32)]:
  targets[name]={'targetId':tid,'type':'page','url':url,'browserContextId':'same','windowId':7,'frameId':frame,'focusCommand':'Emulation.setFocusEmulationEnabled','focusParams':{'enabled':False},'focusResult':{}}
 def w(active,ordinal):return {'focused':active,'documentHidden':not active,'visibility':'visible'if active else'hidden','ordinal':ordinal}
 def act(stage,name,o):
  title='Eppendorf 5810 R · Equipment inspection'if name=='source'else'Eppendorf 5810 R QA peer only'
  return {'stage':stage,'target':name,'targetId':targets[name]['targetId'],'command':'Target.activateTarget','result':{},'source':w(name=='source',o),'peer':w(name=='peer',o),'x11':{'windowId':11,'focusedWindow':11,'tabTitle':title,'nativeTitle':title+' - Chrome'}}
 acts=[act('initial','source',0)];sn={}
 for j,k in enumerate(('mouse','pen','touch')):
  i=10+j*10;acts.extend([act(k+'-armed','source',i),act(k+'-departed','peer',i+3),act(k+'-returned','source',i+5)]);sn['focus-'+k+':before']={'ordinal':i+1};sn['focus-'+k+':departed']={'ordinal':i+4};sn['focus-'+k+':after']={'ordinal':i+6}
 driver={'version':'1.57.0','root':'/tmp/ep0706-focus-driver','package':'/tmp/ep0706-focus-driver/playwright','node':'/tmp/ep0706-focus-driver/playwright/driver/node','cli':'/tmp/ep0706-focus-driver/playwright/driver/package/cli.js','compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]}
 fc={'driver':driver,'targets':targets,'ignored':['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],'presentBackgroundSuppressors':[],'activations':acts,'x11':{'windowId':11,'focusedWindow':11,'sourceTitle':'Eppendorf 5810 R · Equipment inspection','nativeTitle':'Eppendorf 5810 R · Equipment inspection - Chrome','command':'xdotool windowfocus --sync'}}
 pos('exact modeled real-CDP activation control receipt',lambda:verify_focus_controls(fc,pages,sn))
 for what,mut in [('emulated focus',lambda v:v['targets']['source']['focusParams'].update(enabled=True)),('suppressed backgrounding',lambda v:v['presentBackgroundSuppressors'].append('--disable-renderer-backgrounding')),('foreign native X window',lambda v:v['activations'][2]['x11'].update(focusedWindow=12)),('source falsely visible after peer activation',lambda v:v['activations'][2]['source'].update(visibility='visible',documentHidden=False)),('wrong CDP target',lambda v:v['activations'][2].update(targetId='c'*32)),('wrong source frame',lambda v:v['targets']['source'].update(frameId='X'))]:
  bad=copy.deepcopy(fc);mut(bad);neg('modeled focus receipt rejects '+what,lambda bad=bad:verify_focus_controls(bad,pages,sn))
 wrongTitle='CellScale Eppendorf 5810 R · Equipment inspection'
 bad=copy.deepcopy(fc);bad['x11'].update(sourceTitle=wrongTitle,nativeTitle=wrongTitle+' - Chrome');neg('retired copied title cannot substitute exact source window',lambda:verify_focus_controls(bad,pages,sn))
 bad=copy.deepcopy(fc);bad['activations'][0]['x11'].update(tabTitle=wrongTitle,nativeTitle=wrongTitle+' - Chrome');neg('retired copied title cannot substitute exact native activation',lambda:verify_focus_controls(bad,pages,sn))
 # Authentic modeled command schedule follows pinned native driver source:
 # root autoattach, owner async initialization, client browser target,
 # explicit aux attach event/response, then false and later Page.enable.
 rows=[];cid=0
 def packet(session,method,params=None,result=None):
  nonlocal cid
  cid+=1;m={'id':cid,'method':method};r={'id':cid,'result':{}if result is None else result}
  if session:m['sessionId']=r['sessionId']=session
  if params is not None:m['params']=params
  return ('send',m),('recv',r)
 def send(*a,**k):rows.extend(packet(*a,**k))
 def event(session,target,waiting,parent=None):
  m={'method':'Target.attachedToTarget','params':{'sessionId':session,'targetInfo':{'targetId':target['targetId'],'type':'page','browserContextId':target['browserContextId']},'waitingForDebugger':waiting}}
  if parent:m['sessionId']=parent
  return 'recv',m
 send(None,'Target.setAutoAttach',{'autoAttach':True,'waitForDebuggerOnStart':True,'flatten':True})
 parent='client-browser'
 send(None,'Target.attachToBrowserTarget',result={'sessionId':parent})
 for i,t in enumerate(targets.values()):
  own='owner'+str(i);aux='aux'+str(i)
  rows.append(event(own,t,True))
  page=packet(own,'Page.enable');false=packet(own,'Emulation.setFocusEmulationEnabled',{'enabled':False});resume=packet(own,'Runtime.runIfWaitingForDebugger')
  rows.extend([page[0],false[0],resume[0],page[1],false[1],resume[1]])
  pair=packet(parent,'Target.attachToTarget',{'targetId':t['targetId'],'flatten':True},{'sessionId':aux})
  rows.extend([pair[0],event(aux,t,False,parent),pair[1]]);send(aux,'Page.enable');send(aux,'Emulation.setFocusEmulationEnabled',{'enabled':False})
  send(own,'Page.enable');send(own,'Page.enable')
 protocol=lambda r:'\n'.join('2026-01-01T00:00:00.000Z pw:protocol '+('SEND ► 'if d=='send'else'◀ RECV ')+json.dumps(m)for d,m in r)
 pos('exact two owning and two auxiliary native focus disables and post-resume epilogues',lambda:verify_focus_protocol(protocol_rows(protocol(rows)),targets))
 pos('exact focus isolated driver package identity',lambda:verify_driver_identity(driver))
 neg('forged driver CLI location',lambda:verify_driver_identity({**driver,'cli':'/tmp/other/cli.js'}))
 neg('forged compiled driver hash',lambda:verify_driver_identity({**driver,'compiledSHA256':'0'*64}))
 def identify(r,d,method=None,session=None,attached=None,which=0):
  a=[i for i,(di,m)in enumerate(r)if di==d and(method is None or m.get('method')==method)and(session is None or m.get('sessionId')==session)and(attached is None or m.get('params',{}).get('sessionId')==attached)]
  return a[which]
 def own_false(r):return identify(r,'send','Emulation.setFocusEmulationEnabled','owner0')
 def response(r,index):
  cid=r[index][1]['id'];return next(i for i,(di,m)in enumerate(r)if di=='recv'and m.get('id')==cid)
 def own_event(r):return identify(r,'recv','Target.attachedToTarget',attached='owner0')
 def aux_event(r):return identify(r,'recv','Target.attachedToTarget',attached='aux0')
 def attach(r):return identify(r,'send','Target.attachToTarget','client-browser')
 def remove_pair(r,index):
  ri=response(r,index)
  for j in sorted((index,ri),reverse=True):del r[j]
 def reorder(r,index,after):r.insert(after,r.pop(index))
 def duplicate_initial(r):
  j=identify(r,'send','Page.enable','owner0');m=copy.deepcopy(r[j][1]);rr=copy.deepcopy(r[response(r,j)][1]);m['id']=rr['id']=99001;r[j:j]=[('send',m),('recv',rr)]
 def epilogue_bad_ack(r):
  j=identify(r,'send','Page.enable','owner0',which=1);r[response(r,j)][1]['sessionId']='aux0'
 def response_before_event(r):
  j=aux_event(r);k=response(r,attach(r));r[j],r[k]=r[k],r[j]
 good=copy.deepcopy(rows);response_before_event(good);pos('explicit auxiliary paired event and response in either native order before false',lambda:verify_focus_protocol(protocol_rows(protocol(good)),targets))
 for what,mut in [
  ('true',lambda r:r[own_false(r)][1]['params'].update(enabled=True)),
  ('missing owner disable',lambda r:remove_pair(r,own_false(r))),
  ('missing acknowledgment',lambda r:r.__delitem__(response(r,own_false(r)))),
  ('misbound target',lambda r:r[own_event(r)][1]['params']['targetInfo'].update(targetId='c'*32)),
  ('wrong response session',lambda r:r[response(r,own_false(r))][1].update(sessionId='aux0')),
  ('late owner disable',lambda r:reorder(r,own_false(r),identify(r,'send','Runtime.runIfWaitingForDebugger','owner0')+1)),
  ('future owning attachment',lambda r:reorder(r,own_event(r),response(r,own_false(r))+1)),
  ('future auxiliary attachment',lambda r:reorder(r,aux_event(r),identify(r,'send','Emulation.setFocusEmulationEnabled','aux0')+2)),
  ('no explicit auxiliary proof',lambda r:remove_pair(r,attach(r))),
  ('explicit auxiliary response after false',lambda r:reorder(r,response(r,attach(r)),identify(r,'send','Emulation.setFocusEmulationEnabled','aux0')+1)),
  ('explicit auxiliary wrong result session',lambda r:r[response(r,attach(r))][1]['result'].update(sessionId='forged')),
  ('explicit auxiliary wrong parent',lambda r:r[aux_event(r)][1].update(sessionId='foreign-parent')),
  ('explicit auxiliary not flattened',lambda r:r[attach(r)][1]['params'].update(flatten=False)),
  ('owner waiting false',lambda r:r[own_event(r)][1]['params'].update(waitingForDebugger=False)),
  ('missing owner waiting',lambda r:r[own_event(r)][1]['params'].pop('waitingForDebugger')),
  ('wrong attached type',lambda r:r[own_event(r)][1]['params']['targetInfo'].update(type='worker')),
  ('wrong attached context',lambda r:r[own_event(r)][1]['params']['targetInfo'].update(browserContextId='other')),
  ('missing client browser target proof',lambda r:remove_pair(r,identify(r,'send','Target.attachToBrowserTarget'))),
  ('duplicate pre-init Page.enable',duplicate_initial),
  ('late initial Page.enable',lambda r:reorder(r,identify(r,'send','Page.enable','owner0'),own_false(r)+1)),
  ('post-resume epilogue wrong response',epilogue_bad_ack),
  ('post-resume epilogue missing acknowledgment',lambda r:r.__delitem__(response(r,identify(r,'send','Page.enable','owner0',which=1)))),
  ('root autoattach wait false',lambda r:r[identify(r,'send','Target.setAutoAttach')][1]['params'].update(waitForDebuggerOnStart=False)),
  ('owner debugger resume acknowledgment absent',lambda r:r.__delitem__(response(r,identify(r,'send','Runtime.runIfWaitingForDebugger','owner0'))))
 ]:
  bad=copy.deepcopy(rows);mut(bad);neg('native owning focus protocol rejects '+what,lambda bad=bad:verify_focus_protocol(protocol_rows(protocol(bad)),targets))
 neg('malformed native focus protocol frame',lambda:protocol_rows('pw:protocol SEND ► {"method":"Emulation.setFocusEmulationEnabled"'))
 # Exact station-specific complete rational model and independently built source plates.
 matrix=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--matrix'],text=True))
 pos('all 7203 cardinal partial moments and 117 exact arbitrary allocations',lambda:need(matrix_verify(matrix)==7320,'complete exact matrix'))
 wrong=copy.deepcopy(matrix);wrong['balance'][0]['vector'][0]=1;neg('forged exact first moment',lambda:matrix_verify(wrong))
 wrong=copy.deepcopy(matrix);wrong['fractions'][-1]['residual']['total']=1;neg('forged exact fraction conservation',lambda:matrix_verify(wrong))
 wrong=copy.deepcopy(matrix);wrong['balance'].pop();neg('missing one valid coordinate domain',lambda:matrix_verify(wrong))
 plates=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--plates'],text=True))
 pos('all three exact source chart plates in three independent states',lambda:need(plates_verify(plates,seeds)>0,'complete chart'))
 wrong=copy.deepcopy(plates);wrong['null']['tile'][-1]['textContent']='false value';neg('wrong first moment SVG glyph identity',lambda:plates_verify(wrong,seeds))
 wrong=copy.deepcopy(plates);wrong['normal']['trace'].pop();neg('missing exact fraction SVG row',lambda:plates_verify(wrong,seeds))
 for theme in ('light','dark'):
  colors=palette(theme)
  for cls,(stroke,width,dash,fill) in SHAPES.items():
   css={'stroke':'none'if stroke is None else 'rgb('+', '.join(map(str,colors[stroke]))+')','strokeWidth':str(width)+'px','dash':dash,'strokeOpacity':'1','fill':'none'if fill is None else 'rgb('+', '.join(map(str,colors[fill]))+')','fillOpacity':'1'}
   pos('exact source station '+theme+' '+cls+' paint',lambda css=css,cls=cls,theme=theme:svg_style(css,cls,theme,'path'))
   if stroke:neg('source SVG '+theme+' '+cls+' wrong stroke palette',lambda css=css,cls=cls,theme=theme:svg_style({**css,'stroke':'rgb(0, 0, 0)'},cls,theme,'path'))
   if fill:neg('source SVG '+theme+' '+cls+' invisible fill',lambda css=css,cls=cls,theme=theme:svg_style({**css,'fillOpacity':'0'},cls,theme,'path'))
 # Same native Event identity through real completion and one restore call.
 doc0={'page':0,'loader':'L','frame':'F'};raw0=seeds['visual']['raw'];raw1=seeds['b']['raw']
 stamp=lambda o,raw=raw0,auth=False,lost=True:{**doc0,'ordinal':o,'at':o,'raw':raw,'writes':0,'reads':2,'draws':125,'renderCalls':8,'authority':auth,'nativeLost':lost}
 pre=stamp(1,auth=True,lost=False);held=stamp(8);callsite=stamp(9);resumed=stamp(15,lost=False)
 keys={'raw':raw0,'writes':0,'reads':2,'draws':125,'renderCalls':8,'authority':False,'modal':False,'contextIndex':0,'canvasCurrent':True,'contextCurrent':True,'contextCanvas':True,'lost':True}
 q=lambda o,**kw:{**keys,'ordinal':o,'at':o,**kw}
 loss={'ordinal':4,'at':4,'type':'webglcontextlost','trusted':True,'id':'ep0706-model','tag':'CANVAS',**{k:keys[k]for k in ('raw','writes','reads','draws','renderCalls','authority','modal')}}
 restore={**loss,'ordinal':12,'at':12,'type':'webglcontextrestored'}
 event=lambda e,o,**kw:q(o,token=e['ordinal'],eventOrdinal=e['ordinal'],type=e['type'],trusted=True,targetCanvas=True,targetId='ep0706-model',targetTag='CANVAS',currentTargetWindow=True,currentTargetNull=False,eventPhase=1,cancelable=e['type']=='webglcontextlost',defaultPrevented=False,**kw)
 pair={'kind':'outer','request':q(2,authority=True,lost=False),'loss':event(loss,5),'postDispatch':{**event(loss,7),'eventPhase':0,'currentTargetWindow':False,'currentTargetNull':True,'defaultPrevented':True},'restoreCall':q(11),'restore':event(restore,13,lost=False)}
 ev={'events':[loss,restore],'writes':[]};outer={'before':pre,'after':stamp(3)}
 verify=lambda pair=pair,ev=ev,site=callsite,res=resumed:native_gl_pair(pair,'outer',pre,held,site,res,ev,loss,restore,outer)
 pos('exact same native loss event completion and one restore invocation',verify)
 for stage,key,value in [('request','authority',False),('request','ordinal',4),('loss','token',99),('loss','targetTag','DIV'),('loss','targetCanvas',False),('loss','eventPhase',0),('postDispatch','eventOrdinal',99),('postDispatch','token',99),('postDispatch','currentTargetNull',False),('postDispatch','defaultPrevented',False),('postDispatch','eventPhase',1),('postDispatch','cancelable',False),('postDispatch','lost',False),('postDispatch','ordinal',10),('postDispatch','authority',True),('postDispatch','raw','wrong'),('postDispatch','reads',3),('postDispatch','writes',1),('postDispatch','draws',126),('postDispatch','renderCalls',9),('restoreCall','ordinal',8),('restoreCall','contextCurrent',False),('restoreCall','contextIndex',1),('restoreCall','canvasCurrent',False),('restoreCall','raw',raw1),('restore','token',4),('restore','lost',True),('restore','trusted',False)]:
  bad=copy.deepcopy(pair);bad[stage][key]=value;neg('native GL rejects forged '+stage+' '+key,lambda bad=bad:verify(bad))
 for bad in ({**pair,'restoreCall':None},{**pair,'restoreCall':[]},{**pair,'restoreCall2':pair['restoreCall']}):neg('no duplicate, absent or malformed native restore call '+str(type(bad['restoreCall'])),lambda bad=bad:verify(bad))
 neg('native event from foreign document',lambda:verify(site={**callsite,'loader':'forged'}))
 neg('native duplicate event token in same document',lambda:verify(ev={**ev,'events':[loss,loss,restore]}))
 # Second direct native loss holds old bytes until genuine peer changes them;
 # exact separate restore-call and capture carry new bytes, never a rewrite.
 peer=stamp(9,raw1);rr={**restore,'raw':raw1};r2=stamp(15,raw1,lost=False);p2={**pair,'kind':'direct','restoreCall':q(11,raw=raw1),'restore':{**pair['restore'],'raw':raw1}}
 pos('second actual GL event binds explicit successor raw stage',lambda:native_gl_pair(p2,'direct',pre,held,peer,r2,{'events':[loss,rr],'writes':[]},loss,rr))
 neg('second native GL rejects old raw invocation after peer withdrawal',lambda:native_gl_pair({**p2,'restoreCall':q(11)},'direct',pre,held,peer,r2,{'events':[loss,rr],'writes':[]},loss,rr))
 # Strict source anchor, baseline, exact native Range and pinned advances.
 f=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],26*64);txt='EE';length=f.getlength(txt)/64;left=326-length/2;base=228;attrs={'x':326,'y':base,'text-anchor':'middle'};box={'x':left,'y':base-20,'w':length,'h':26};glyphs=[]
 for i,ch in enumerate(txt):
  start=left+f.getlength(txt[:i])/64;end=left+f.getlength(txt[:i+1])/64;r={'x':start,'y':box['y'],'w':end-start,'h':box['h']}
  glyphs.append({'start':[start,base],'end':[end,base],'advance':end-start,'extent':r,'rect':r,'range':r,'rotation':0})
 native={'nativeText':{'bbox':box,'length':length,'anchor':'middle'},'rect':box,'glyphs':glyphs};ctm=[1,0,0,1,0,0]
 pos('independent pinned authored SVG baseline and exact native Range geometry',lambda:svg_text_geometry(native,attrs,txt,ctm,26))
 bad=copy.deepcopy(native)
 for obj in [bad['nativeText']['bbox'],*[g[k]for g in bad['glyphs']for k in ('extent','rect','range')]]:obj['x']+=82;obj['y']+=120
 for g in bad['glyphs']:
  for k in ('start','end'):g[k][0]+=82;g[k][1]+=120
 neg('relocated whole native SVG label and glyph ranges rejected',lambda:svg_text_geometry(bad,attrs,txt,ctm,26))
 for key,val in [('start',[999,228]),('end',[999,228]),('advance',999),('rotation',1),('range',{'x':0,'y':0,'w':20,'h':20})]:
  bad=copy.deepcopy(native);bad['glyphs'][0][key]=val;neg('forged native glyph '+key,lambda bad=bad:svg_text_geometry(bad,attrs,txt,ctm,26))
 bad=copy.deepcopy(native);bad['glyphs'][1]=bad['glyphs'][0];neg('reused same exact native glyph extent',lambda:svg_text_geometry(bad,attrs,txt,ctm,26))
 fg,bg=palette('light')['ink'],palette('light')['bg'];pts=[(76.2+(293.8-76.2)*q,220)for q in (.09,.17,.26,.39,.51,.63,.74,.86,.93)];xy=lambda x,y:(x,y)
 im=Image.new('RGB',(560,442),bg);ImageDraw.Draw(im).line((76,220,294,220),fill=fg,width=2)
 pos('distributed exact source axis stroke',lambda:distributed_stroke(im,pts,xy,fg,bg,'line','axis',1))
 lone=Image.new('RGB',im.size,bg);lone.putpixel((187,220),fg);neg('reviewer single pixel axis false accept rejected',lambda:distributed_stroke(lone,pts,xy,fg,bg,'line','axis',1))
 moved=Image.new('RGB',im.size,bg);ImageDraw.Draw(moved).line((76,240,294,240),fill=fg,width=2);neg('moved complete actual stroke rejected',lambda:distributed_stroke(moved,pts,xy,fg,bg,'line','axis',1))
 blank=Image.new('RGB',im.size,bg);neg('erased exact source axis rejected',lambda:distributed_stroke(blank,pts,xy,fg,bg,'line','axis',1))
 # The precise V2 fill false accept: correct circumference and a lone
 # weak-colored interior pixel, with no actual filled circle.
 circ={'cx':249,'cy':220,'r':20,'class':'mass-dot'}
 for theme in ('light','dark'):
  colors=palette(theme);paper=colors['bg']
  for scale in (1.,.50):
   xy=lambda x,y,scale=scale:(x*scale,y*scale);w,h=math.ceil(560*scale),math.ceil(442*scale)
   cx,cy=xy(249,220);r=20*scale;target=colors['weak'];ink=colors['ink'];circle=Image.new('RGB',(w,h),paper);dr=ImageDraw.Draw(circle);dr.ellipse((cx-r,cy-r,cx+r,cy+r),fill=target,outline=ink,width=max(1,round(2*scale)))
   # The source digit can occlude some of its own carrier fill.
   label=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],round(26*scale));dr.text((cx,cy+10*scale),'2',font=label,fill=colors['paper'],anchor='ms')
   pos('actual-shaped '+theme+' source mass-dot with central digit '+str(scale),lambda:distributed_fill(circle,'circle',circ,xy,scale,'mass-dot',target,paper))
   lone=Image.new('RGB',(w,h),paper);dr=ImageDraw.Draw(lone);dr.ellipse((cx-r,cy-r,cx+r,cy+r),outline=ink,width=max(1,round(2*scale)));lone.putpixel((round(cx+13*scale),round(cy+scale)),target)
   neg('V2 isolated exact weak fill pixel despite valid circumference '+theme+' '+str(scale),lambda:distributed_fill(lone,'circle',circ,xy,scale,'mass-dot',target,paper))
   blank=Image.new('RGB',(w,h),paper);neg('erased exact circle fill '+theme+' '+str(scale),lambda:distributed_fill(blank,'circle',circ,xy,scale,'mass-dot',target,paper))
   displaced=Image.new('RGB',(w,h),paper);ImageDraw.Draw(displaced).ellipse((cx+3*r,cy-r,cx+5*r,cy+r),fill=target);neg('displaced source circle fill '+theme+' '+str(scale),lambda:distributed_fill(displaced,'circle',circ,xy,scale,'mass-dot',target,paper))
   zero={'cx':430,'cy':220,'r':8,'class':'zero-dot'};z=Image.new('RGB',(w,h),paper);X,Y=xy(430,220);R=8*scale;ImageDraw.Draw(z).ellipse((X-R,Y-R,X+R,Y+R),fill=colors['accent'],outline=ink,width=max(1,round(2*scale)));pos('small native zero-dot contiguous fill '+theme+' '+str(scale),lambda:distributed_fill(z,'circle',zero,xy,scale,'zero-dot',colors['accent'],paper))
   for cls,x,col in [('ochre-bar',50,colors['weak']),('slate-bar',73,colors['strong'])]:
    rect={'x':x,'y':125,'width':23,'height':30,'class':cls};a,b=xy(x,125);c,d=xy(x+23,155);im=Image.new('RGB',(w,h),paper);ImageDraw.Draw(im).rectangle((a,b,c,d),fill=col)
    pos('minimum native allocation bar extent '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(im,'rect',rect,xy,scale,cls,col,paper))
    sparse=Image.new('RGB',(w,h),paper);sparse.putpixel((round((a+c)/2),round((b+d)/2)),col);neg('single native bar pixel '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(sparse,'rect',rect,xy,scale,cls,col,paper))
    stripes=Image.new('RGB',(w,h),paper);ImageDraw.Draw(stripes).rectangle((a,b,a+(c-a)*.33,d),fill=col);neg('one filled bar sector only '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(stripes,'rect',rect,xy,scale,cls,col,paper))
   for cls,points,col in [('arrow-head','124,196 115,181 133,181',colors['accent']),('structure','280,200 255,241 305,241',colors['rule'])]:
    polygon={'points':points,'class':cls};points2=[xy(*[float(q)for q in t.split(',')])for t in points.split()];im=Image.new('RGB',(w,h),paper);ImageDraw.Draw(im).polygon(points2,fill=col)
    pos('exact small native triangular interior '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(im,'polygon',polygon,xy,scale,cls,col,paper))
    lone=Image.new('RGB',(w,h),paper);lone.putpixel(tuple(round(sum(p[i]for p in points2)/3)for i in (0,1)),col);neg('single native centroid pixel '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(lone,'polygon',polygon,xy,scale,cls,col,paper))
    wrong=Image.new('RGB',(w,h),paper);ImageDraw.Draw(wrong).polygon(points2,fill=colors['ink'] if colors['ink']!=col else colors['weak']);neg('source triangle wrong exact palette '+theme+' '+cls+' '+str(scale),lambda:distributed_fill(wrong,'polygon',polygon,xy,scale,cls,col,paper))
 # Exercise the complete SVG verifier, including a correct native-shaped
 # source glyph and valid circle stroke. Only the exact interior is changed.
 ct=[1,0,0,1,1,1];colors=palette('light');paper=colors['bg'];weak=colors['weak'];ink=colors['ink'];color=lambda c:'rgb('+', '.join(map(str,c))+')'
 exp=[('circle',{'cx':249,'cy':220,'r':20,'class':'mass-dot'},None),('text',{'x':326,'y':228,'text-anchor':'middle'},'E')]
 css={'opacity':'1','display':'inline','visibility':'visible','fill':color(weak),'stroke':color(ink),'strokeWidth':'2px','dash':'none','strokeOpacity':'1','fillOpacity':'1'}
 geom={'ordinal':0,'tag':'circle','attrs':{k:str(v)for k,v in exp[0][1].items()},'text':None,'owner':True,'ctm':ct,'css':css,'glyphs':[],'nativeText':None}
 f=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],26*64);length=f.getlength('E')/64;left=326-length/2;box={'x':left,'y':208,'w':length,'h':26};screen={**box,'x':box['x']+1,'y':box['y']+1}
 char={'ordinal':0,'text':'E','rect':screen,'extent':box,'start':[left,228],'end':[left+length,228],'advance':length,'rotation':0,'range':screen,'owner':{'root':'ep0706-tile','tag':'text','within':True,'node':'text','connected':True}}
 label={'ordinal':1,'tag':'text','attrs':{k:str(v)for k,v in exp[1][1].items()},'text':'E','owner':True,'ctm':ct,'css':{**css,'fill':color(ink),'font':'BTS Gothic','size':'26px','weight':'400'},'glyphs':[char],'nativeText':{'bbox':box,'length':length,'anchor':'middle'},'rect':screen}
 plot={'id':'ep0706-tile','role':'img','tag':'svg','connected':True,'viewBox':[0,0,560,442],'ctm':ct,'rect':{'x':0,'y':0,'w':562,'h':444},'scroll':[0,0,1000,1000,1000],'viewport':[1000,800,1],'cssBackground':color(paper),'fonts':[{'family':'BTS Gothic','weight':'400','status':'loaded'}],'children':[geom,label]}
 def full_fill(filled):
  im=Image.new('RGB',(1000,800),paper);dr=ImageDraw.Draw(im);dr.ellipse((230,201,270,241),fill=weak if filled else None,outline=ink,width=2)
  if not filled:im.putpixel((262,221),weak)
  font=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],26);dr.text((327,229),'E',font=font,fill=ink,anchor='ms')
  return im
 pos('full exact native-shaped source circle and anchored E with valid interior',lambda:need(svg_native_pixels(full_fill(True),plot,exp,'light')[0]==1,'actual shaped full verifier'))
 neg('complete V2 false accept: valid circumference and E but isolated fill pixel',lambda:svg_native_pixels(full_fill(False),plot,exp,'light'))
 # Immutable retained first-actual 320 native row geometry. These exact
 # fixtures replay the prior actual receipt; they are not a new native run.
 paintedRows=[({'ordinal': 6, 'tag': 'text', 'attrs': {'text-anchor': 'middle', 'x': '326', 'y': '228'}, 'text': 'E', 'rect': {'x': 172.06585693359375, 'y': 414.060791015625, 'w': 7.3593597412109375, 'h': 15}, 'ctm': [0.5053379524886877, 0, 0, 0.5053379524886877, 11.005373303167408, 309.84375], 'css': {'fill': 'rgb(37, 37, 34)', 'stroke': 'none', 'strokeWidth': '1px', 'strokeOpacity': '1', 'fillOpacity': '1', 'dash': 'none', 'display': 'block', 'visibility': 'visible', 'font': '"BTS Gothic", sans-serif', 'size': '28px', 'weight': '400', 'opacity': '1'}, 'glyphs': [{'ordinal': 0, 'text': 'E', 'rect': {'x': 172.06585336594557, 'y': 415.060808480595, 'w': 7.3593747765837065, 'h': 13.999999501316779}, 'extent': {'x': 318.7183532714844, 'y': 208.21127319335938, 'w': 14.563273429870605, 'h': 27.70423126220703}, 'start': [318.7183532714844, 228], 'end': [333.2816467285156, 228], 'advance': 14.563273429870605, 'rotation': 0, 'range': {'x': 172.06585693359375, 'y': 415.060791015625, 'w': 7.359375, 'h': 14}, 'owner': {'root': 'ep0706-tile', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}], 'nativeText': {'bbox': {'x': 318.7183532714844, 'y': 206.23239135742188, 'w': 14.563273429870605, 'h': 29.68310546875}, 'length': 14.563273429870605, 'anchor': 'middle'}, 'owner': True}, [0.5053379524886877, 0, 0, 0.5053379524886877, 11.005373303167408, 309.84375]), ({'ordinal': 5, 'tag': 'text', 'attrs': {'text-anchor': 'middle', 'x': '124', 'y': '134'}, 'text': 'L 6 N', 'rect': {'x': 57.41612243652344, 'y': 402.1225280761719, 'w': 32.49999237060547, 'h': 15}, 'ctm': [0.5053453947368421, 0, 0, 0.5053453947368421, 11.003289473684207, 345.40625], 'css': {'fill': 'rgb(37, 37, 34)', 'stroke': 'none', 'strokeWidth': '1px', 'strokeOpacity': '1', 'fillOpacity': '1', 'dash': 'none', 'display': 'block', 'visibility': 'visible', 'font': '"BTS Gothic", sans-serif', 'size': '28px', 'weight': '400', 'opacity': '1'}, 'glyphs': [{'ordinal': 0, 'text': 'L', 'rect': {'x': 57.416120993463615, 'y': 403.122533588033, 'w': 6.218749942356034, 'h': 13.99999941493337}, 'extent': {'x': 91.84378051757812, 'y': 114.21155548095703, 'w': 12.305939674377441, 'h': 27.70382308959961}, 'start': [91.84378051757812, 134], 'end': [104.14971923828125, 134], 'advance': 12.305939674377441, 'rotation': 0, 'range': {'x': 57.41612243652344, 'y': 403.1225280761719, 'w': 6.218746185302734, 'h': 14}, 'owner': {'root': 'ep0706-raster', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}, {'ordinal': 1, 'text': ' ', 'rect': {'x': 63.619248051392404, 'y': 403.122533588033, 'w': 3.9687497609932194, 'h': 13.99999941493337}, 'extent': {'x': 104.11880493164062, 'y': 114.21155548095703, 'w': 7.853538990020752, 'h': 27.70382308959961}, 'start': [104.11880493164062, 134], 'end': [111.97234344482422, 134], 'advance': 7.85353946685791, 'rotation': 0, 'range': {'x': 63.61924743652344, 'y': 403.1225280761719, 'w': 3.96875, 'h': 14}, 'owner': {'root': 'ep0706-raster', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}, {'ordinal': 2, 'text': '6', 'rect': {'x': 67.57237131344645, 'y': 403.122533588033, 'w': 7.937499521986425, 'h': 13.99999941493337}, 'extent': {'x': 111.94142150878906, 'y': 114.21155548095703, 'w': 15.707077980041504, 'h': 27.70382308959961}, 'start': [111.94142150878906, 134], 'end': [127.64849853515625, 134], 'advance': 15.70707893371582, 'rotation': 0, 'range': {'x': 67.57237243652344, 'y': 403.1225280761719, 'w': 7.9375, 'h': 14}, 'owner': {'root': 'ep0706-raster', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}, {'ordinal': 3, 'text': ' ', 'rect': {'x': 75.49424795100563, 'y': 403.122533588033, 'w': 3.9687497609932194, 'h': 13.99999941493337}, 'extent': {'x': 127.61758422851562, 'y': 114.21155548095703, 'w': 7.853538990020752, 'h': 27.70382308959961}, 'start': [127.61758422851562, 134], 'end': [135.4711151123047, 134], 'advance': 7.85353946685791, 'rotation': 0, 'range': {'x': 75.49424743652344, 'y': 403.1225280761719, 'w': 3.9687423706054688, 'h': 14}, 'owner': {'root': 'ep0706-raster', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}, {'ordinal': 4, 'text': 'N', 'rect': {'x': 79.44737121305968, 'y': 403.122533588033, 'w': 10.4687494549312, 'h': 13.99999941493337}, 'extent': {'x': 135.44020080566406, 'y': 114.21155548095703, 'w': 20.716028213500977, 'h': 27.70382308959961}, 'start': [135.44020080566406, 134], 'end': [156.15623474121094, 134], 'advance': 20.716028213500977, 'rotation': 0, 'range': {'x': 79.44737243652344, 'y': 403.1225280761719, 'w': 10.46875, 'h': 14}, 'owner': {'root': 'ep0706-raster', 'tag': 'text', 'within': True, 'node': 'text', 'connected': True}}], 'nativeText': {'bbox': {'x': 91.84378051757812, 'y': 112.23271179199219, 'w': 64.31244659423828, 'h': 29.682668685913086}, 'length': 64.31244659423828, 'anchor': 'middle'}, 'owner': True}, [0.5053453947368421, 0, 0, 0.5053453947368421, 11.003289473684207, 345.40625])]
 for row,t in paintedRows:
  attrs={k:(float(v)if k in ('x','y')else v)for k,v in row['attrs'].items()};size=28*t[0]
  verify=lambda q=row,w=320,sz=size:svg_text_geometry(q,attrs,row['text'],t,sz,w)
  pos('exact first actual prior narrow painted row '+row['text'],verify)
  neg('painted fallback rejects non-320 viewport '+row['text'],lambda:verify(w=390))
  neg('painted fallback rejects different source font size '+row['text'],lambda:verify(sz=26*t[0]))
  bad=copy.deepcopy(row);bad['glyphs'][0]['extent']['y']+=.10;neg('painted fallback rejects wrong absolute baseline '+row['text'],lambda bad=bad:verify(bad))
  bad=copy.deepcopy(row);bad['glyphs'][0]['extent']['h']-=.10;neg('painted fallback rejects wrong absolute glyph height '+row['text'],lambda bad=bad:verify(bad))
  bad=copy.deepcopy(row);bad['rect']['h']+=.10;neg('painted fallback rejects wrong row bottom '+row['text'],lambda bad=bad:verify(bad))
  for target in ('bbox','rect','range'):
   for shift in (.10,.20,.24):
    bad=copy.deepcopy(row)
    part=bad['nativeText']['bbox']if target=='bbox'else bad['rect']if target=='rect'else bad['glyphs'][0]['range']
    # Shift the top down and shrink height while leaving the bottom fixed.
    d=shift/t[3]if target=='bbox'else shift
    part['y']+=d;part['h']-=d
    neg('painted fallback rejects absolute '+target+' top/height shift '+str(shift)+' '+row['text'],lambda bad=bad:verify(bad))
  for target in ('rect','range'):
   bad=copy.deepcopy(row);part=bad['glyphs'][0][target];part['y']+=.20;part['h']-=.20
   neg('painted fallback rejects independent glyph '+target+' top/height shift '+row['text'],lambda bad=bad:verify(bad))
  if len(row['glyphs'])>1:
   bad=copy.deepcopy(row);e=bad['glyphs'][0]['extent'];e['y']=bad['nativeText']['bbox']['y'];e['h']=bad['nativeText']['bbox']['h'];rr=bad['glyphs'][0]['rect'];rr['y']=t[5]+e['y']*t[3];rr['h']=e['h']*t[3];bad['glyphs'][0]['range']=rr.copy();neg('painted fallback rejects mixed per-character geometry mode',lambda bad=bad:verify(bad))
 # Actual parser source coordinates are exact, not a matching comment, other
 # string, wrong native line or a queryless-path alias across documents.
 import tempfile
 with tempfile.TemporaryDirectory()as td:
  build=pathlib.Path(td);(build/'_astro').mkdir();origin=urllib.parse.urlsplit('http://127.0.0.1:12345');o=origin.geturl();parent='/_astro/legacy.Exact.js';child='/_astro/chunk.Exact.js';src='import{n as a}from"./chunk.Exact.js";const other="./chunk.Exact.js";';(build/parent.lstrip('/')).write_text(src);doc={'frame':{'url':o+LEGACY.removesuffix('index.html')}};urls={o+parent,o+child}
  rq={'type':'Script','documentURL':doc['frame']['url'],'url':o+child,'initiator':{'type':'script','url':o+parent,'lineNumber':0,'columnNumber':src.index('"')}}
  pos('exact minified static import literal native coordinate',lambda:exact_dependency(origin,rq,rq,child,doc,True,{parent,child},build,urls))
  for k,v in [('lineNumber',999),('columnNumber',999),('columnNumber',src.rindex('"./')),('columnNumber',src.index('"')+1),('url',o+parent+'?forged=1')]:
   bad={**rq,'initiator':{**rq['initiator'],k:v}};neg('legacy exact native static import rejects '+k+' '+str(v),lambda bad=bad:exact_dependency(origin,bad,bad,child,doc,True,{parent,child},build,urls|{o+parent+'?forged=1'}))
  comment='/_astro/comment.Exact.js';(build/comment.lstrip('/')).write_text('/* ./chunk.Exact.js */');bad={**rq,'initiator':{'type':'script','url':o+comment,'lineNumber':0,'columnNumber':3}};neg('reviewer comment-only generated import false accept rejected',lambda:exact_dependency(origin,bad,bad,child,doc,True,{comment,child},build,{o+comment,o+child}))
  fetch='/_astro/load.Exact.js';model='/equipment/07-06/eppendorf-5810r-static.glb';code='async function init(){ await new GLTFLoader().loadAsync("'+model+'"); }';(build/fetch.lstrip('/')).write_text(code);dyn={'type':'Fetch','documentURL':doc['frame']['url'],'url':o+model,'initiator':{'type':'script','stack':{'callFrames':[{'url':o+fetch,'lineNumber':0,'columnNumber':code.index('loadAsync')}]}}}
  pos('native exact generated source GLTF dynamic literal call',lambda:exact_dependency(origin,dyn,dyn,model,doc,True,{fetch,model},build,{o+fetch,o+model}))
  bad=copy.deepcopy(dyn);bad['initiator']['stack']['callFrames'][0]['columnNumber']=2;neg('dynamic fetch outside exact source call',lambda:exact_dependency(origin,bad,bad,model,doc,True,{fetch,model},build,{o+fetch,o+model}))
  image='/_astro/img.Exact.js';data='data:image/png;base64,Zm9v';code='const q=new Image();q.src="'+data+'";';(build/image.lstrip('/')).write_text(code);r={'type':'Image','documentURL':doc['frame']['url'],'url':data,'initiator':{'type':'script','stack':{'callFrames':[{'url':o+image,'lineNumber':0,'columnNumber':code.index('src')}]}}}
  pos('exact admitted native local image literal assignment coordinate',lambda:exact_local_data(origin,r,doc,{image},build,{o+image}))
  bad=copy.deepcopy(r);bad['initiator']['stack']['callFrames'][0]['url']+='?forged=1';neg('reviewer forged native local data owner query rejected',lambda:exact_local_data(origin,bad,doc,{image},build,{o+image+'?forged=1'}))
  neg('same exact local image path but not this native document URL',lambda:exact_local_data(origin,r,doc,{image},build,{o+parent}))
  bad=copy.deepcopy(r);bad['initiator']['stack']['callFrames'][0]['columnNumber']=0;neg('native local image unrelated source coordinate rejected',lambda:exact_local_data(origin,bad,doc,{image},build,{o+image}))
  html=build/LEGACY.lstrip('/');html.parent.mkdir(parents=True,exist_ok=True);htmlsrc='<script type="module" src="'+child+'"></script>';html.write_text(htmlsrc);ru={**rq,'initiator':{'type':'parser','url':doc['frame']['url'],'lineNumber':0,'columnNumber':htmlsrc.index('>')}}
  pos('native legacy exact generated HTML script element',lambda:exact_dependency(origin,ru,ru,child,doc,True,{LEGACY,child},build,{doc['frame']['url'],o+child}))
  wrong={**ru,'initiator':{**ru['initiator'],'columnNumber':len(htmlsrc)-1}};neg('native parser position outside source script element rejected',lambda:exact_dependency(origin,wrong,wrong,child,doc,True,{LEGACY,child},build,{doc['frame']['url'],o+child}))
  # The actual second-run legacy renderer import has one exact local
  # binding and native identifier offset; no generic JS value inference.
  renderer='/_astro/client.BpK0GUeu.js';component='/_astro/SiteSearch.CyoqXoau.js';island='<astro-island component-url="'+component+'" component-export="default" renderer-url="'+renderer+'" client="load"></astro-island>'
  hydrator='<script>const f=async()=>{let n=this.getAttribute("renderer-url"),[h,{default:p}]=await Promise.all([import(this.getAttribute("component-url")),n?import(n):()=>()=>{}]),u=this.getAttribute("component-export")||"default"}</script>'
  good=hydrator+island
  def binder(htmlcode,target=renderer,pointShift=0,source=None):
   html.write_text(htmlcode);ast_edge.cache_clear();point=htmlcode.index('import(n)')+len('import(')+pointShift;row=htmlcode[:point].count('\n');col=point-(htmlcode.rfind('\n',0,point)+1)
   u=doc['frame']['url'];init={'type':'script','stack':{'callFrames':[{'url':source or u,'lineNumber':row,'columnNumber':col}]}}
   req=dict(type='Script',url=o+target,documentURL=u,initiator=init);exact_dependency(origin,req,req,target.split('?')[0],doc,True,{LEGACY,target.split('?')[0]},build,{u,o+target,source or u})
  pos('actual narrow local renderer identifier binding exact native coordinate',lambda:binder(good))
  for label,code in [('wrong binding attribute',good.replace('getAttribute("renderer-url")','getAttribute("component-url")',1)),('wrong this object',good.replace('this.getAttribute("renderer-url")','x.getAttribute("renderer-url")',1)),('wrong conditional test',good.replace('n?import(n)','x?import(n)')),('wrong Promise',good.replace('Promise.all','P.all')),('wrong first component',good.replace('getAttribute("component-url")','getAttribute("renderer-url")',1)),('wrong island renderer',good.replace(renderer,'/_astro/foreign.js')),('wrong island component',good.replace(component,'/_astro/foreign.js')),('wrong island export',good.replace('component-export="default"','component-export="other"')),('wrong island hydration',good.replace('client="load"','client="idle"')),('intervening declaration',good.replace(',[h,{default:p}]',',x=0,[h,{default:p}]')),('wrong destructuring',good.replace('{default:p}','{other:p}')),('nonempty no-op',good.replace('()=>()=>{}','()=>()=>{return 1}')),('duplicate source island',good+island),('comment-only island',hydrator+'<!--'+island+'-->')]:
   neg('renderer guarded AST '+label,lambda code=code:binder(code))
  for offset in (-1,1):neg('renderer source exact identifier offset '+str(offset),lambda offset=offset:binder(good,pointShift=offset))
  neg('renderer no query alias',lambda:binder(good,target=renderer+'?foreign=1'))
  neg('renderer no foreign route',lambda:binder(good,source=o+'/other/'))
 # Verified solver Blob as actual parsed same default source owner, not an
 # arbitrary page-wide record. No native HTTP is invented if no request.
 o='http://127.0.0.1:12345';url='blob:'+o+'/exact';d={'frame':{'id':'F','loaderId':'L','url':o+ROOT},'contexts':[{'id':7,'origin':o,'auxData':{'isDefault':True,'frameId':'F'}}],'evidence':{'blobs':[{'url':url,'mime':'text/javascript','size':90,'bytes':90,'sha256':'x','ordinal':1,'revoked':3}]}}
 p={'id':0,'origin':o,'documents':[d],'scripts':[{'url':url,'isModule':True,'executionContextId':7,'executionContextAuxData':{'isDefault':True,'frameId':'F'},'bytes':90,'sha256':'x'}]};r={'url':url,'type':'Script','method':'GET','loader':'L','frame':'F','documentURL':o+ROOT,'initiator':{'type':'script','stack':{'callFrames':[{'url':o+ROOT+'app.mjs?viewer-theme=1','functionName':'startEppendorf','lineNumber':219,'columnNumber':103}]}}};pin={SOLVER:{'bytes':90,'sha256':'x'}}
 pos('exact same native current document verified solver Blob context',lambda:native_blob_owner(p,d,r,pin,[]))
 for k,v in [('loader','OTHER'),('frame','X'),('documentURL',o+PEER),('type','Image')]:neg('native Blob foreign '+k,lambda k=k,v=v:native_blob_owner(p,d,{**r,k:v},pin,[]))
 neg('native Blob no exact owner',lambda:native_blob_owner(p,None,r,pin,[]))
 bad=copy.deepcopy(p);bad['scripts'][0]['executionContextAuxData']['isDefault']=False;neg('native Blob foreign isolated context',lambda:native_blob_owner(bad,bad['documents'][0],r,pin,[]))
 bad=copy.deepcopy(p);bad['documents'].append(copy.deepcopy(d));neg('native Blob borrowed or duplicated across documents',lambda:native_blob_owner(bad,bad['documents'][0],r,pin,[]))
 print(json.dumps(out,indent=2))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 oid=lambda ref:subprocess.check_output(['git','rev-parse',ref],text=True).strip()
 need(oid('HEAD')==a.head and oid('HEAD~4')=='297db965b87f77216791451dea6f39d837d3f4d6' and oid('HEAD~4^{tree}')=='a5c44951e5dce7673ced7994381c229e7c9ee720' and oid('HEAD~3^{tree}')=='8ed22fb22e6abb159c0533943f00e8e0126e4403' and oid('HEAD~2')=='24b7bea0d97e31319666175269be38a6a0f63984' and oid('HEAD~2^{tree}')=='3e16189cbc382115fadcd0fa0cbb6a23be807dfd' and oid('HEAD~1')=='d7ed02b37a8700924682e5408af3ec2256b6e5be' and oid('HEAD~1^{tree}')=='0bf0a839376f2d13aaa119efac58d5e0112804ec','exact approved source and immutable previous actual RED lineage')
 for ref,parent in [('HEAD','HEAD~1'),('HEAD~1','HEAD~2'),('HEAD~2','HEAD~3'),('HEAD~3','HEAD~4')]:need(subprocess.check_output(['git','rev-list','--parents','-n','1',ref],text=True).split()==[oid(ref),oid(parent)],'exact introduced parent chain, excluding main shallow boundary')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation')
 need(sorted(x.name for x in a.root.iterdir())==sorted('ep0706-0706-'+c for c in CASES),'exact complete official natural native case artifact roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/07-06/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('ep0706-0706-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);need(load(folder/'prior-terminal.json')==PRIOR_TERMINAL and load(folder/'prior-terminal2.json')==PRIOR_TERMINAL2,'exact immutable first official actual RED jobs and digest artifacts');pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and independently rebuilt exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact modeled fixture receipts')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':10,'negative':31},'exact modeled reciprocal geometry receipts')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'modeled independent adversary receipt')
  for name in ['source22.log','source24.log']:
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 34\b',s) and re.search(r'(?:#|ℹ) pass 34\b',s) and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 34 approved original/current tests')
  ln=load(folder/'lineage.json');qa=sorted(['.github/workflows/equipment-07-06-eppendorf-native-first.yml']+['scripts/equipment-models/07-06/'+p for p in ('browser.py','fixtures.mjs','geometry.mjs','roles.json','runtime.js','union.py','source-pins.json')]);source=sorted(['public/equipment-prototypes/07-06/current/'+p for p in ('app.mjs','balance.mjs','charts.mjs','index.html','manifest.json','original-model.mjs','pointer.mjs','rig.mjs','session.mjs','station.css')]+['tests/equipment-07-06-current.mjs','docs/equipment-development/07-06-eppendorf-current.md','src/pages/simulations/equipment/07-06/simulator.astro'])
  fixed=sorted(['.github/workflows/equipment-07-06-eppendorf-native-first.yml']+['scripts/equipment-models/07-06/'+x for x in ('browser.py','geometry.mjs','union.py')])
  fixed2=sorted(['.github/workflows/equipment-07-06-eppendorf-native-first.yml','scripts/equipment-models/07-06/fixtures.mjs','scripts/equipment-models/07-06/union.py'])
  need(ln=={'base':oid('HEAD~4'),'baseTree':oid('HEAD~4^{tree}'),'baseLeaves':9589,'sourceCommit':oid('HEAD~3'),'sourceTree':oid('HEAD~3^{tree}'),'sourceLeaves':9601,'sourcePaths':source,'priorRedCommit':oid('HEAD~2'),'priorRedTree':oid('HEAD~2^{tree}'),'priorRedLeaves':9609,'priorQaPaths':qa,'priorRed2Commit':oid('HEAD~1'),'priorRed2Tree':oid('HEAD~1^{tree}'),'priorRed2Leaves':9609,'priorQa2Paths':fixed,'qa':a.head,'qaTree':oid('HEAD^{tree}'),'qaLeaves':9609,'qaPaths':fixed2},'exact source, immutable first actual RED and four QA corrective paths');lineages.append(ln)
  sourcePins=load(pathlib.Path(__file__).with_name('source-pins.json'));need(load(folder/'source-pins.json')==sourcePins and len(sourcePins)==67,'exact source pin receipt')
  for r in sourcePins:
   b=pathlib.Path(r['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(r['bytes'],r['sha256'],r['git']) and all(subprocess.check_output(['git','ls-tree',ref,'--',r['path']],text=True).strip().split('\t')[0]==r['mode']+' blob '+r['git'] for ref in ('HEAD~3','HEAD~2','HEAD~1','HEAD')),'independent source pin '+r['path'])
  p22=load(folder/'plates22.json');p24=load(folder/'plates24.json');need(p22==p24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--plates'],text=True)) and plates_verify(p22,seeds)>0,'dual fresh exact source chart plate reciprocal');m22=load(folder/'matrix22.json');m24=load(folder/'matrix24.json');need(m22==m24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-06/fixtures.mjs','--matrix'],text=True))and matrix_verify(m22)==7320,'exact dual/fresh source matrix and independent normalized comparator')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,docs,pages,seeds);charts,glyphs,pixels=charts_verify(p,images,docs,case,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);layout_elements=verify_narrow_layouts(p,images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeSVGglyphs':glyphs,'nativeSVGpixelSupports':pixels,'independentMatrixChecks':7320,'nativeNamedSnapshots':snap,'actions':act,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeLayoutElements':layout_elements,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact source+QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software evidence only; no equipment operation, manufacturing, biological, calibration, physical headset or formal engineering acceptance. Browser default link ink is separately identified.','cases':result},indent=2))
if __name__=='__main__':main()
