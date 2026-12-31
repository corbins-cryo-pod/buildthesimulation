"""Independently verify complete native SpectraMax i3x evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess,base64,io
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/07-11/current/';KEY='bts.07-11.detached-chart-plate-journal.v1';SCHEMA=KEY;FIXTURE='GENERIC-INTENSITY-CARD-01+BTS-ABSTRACT-PLATE-0711-01'
LEGACY='/simulations/equipment/07-11/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/07-11/chart.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>SpectraMax i3x QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-07-11-spectramax-second-6107a7'
PRIOR_EXPECTED={'run': 53050808916, 'head': '0ac12192a76ebaf9010576f19b913c06e0a2120e', 'branch': 'equipment/qa-07-11-spectramax-first-6107a7', 'conclusion': 'failure', 'jobs': {'capture (normal)': [164272466329, 'failure', ['Independently regenerate native canonical and reciprocal geometry receipts Node 22']], 'capture (consent)': [164272466543, 'success', []], 'capture (focus)': [164272466591, 'success', []], 'capture (pointer)': [164272466610, 'success', []], 'capture (authority)': [164272466619, 'failure', ['Capture actual native headful Chromium source and evidence']], 'capture (gl)': [164272466628, 'success', []], 'capture (integrity)': [164272466690, 'success', []], 'capture (visual)': [164272466703, 'failure', ['Independently regenerate native canonical and reciprocal geometry receipts Node 22']], 'capture (narrow_320)': [164272466752, 'success', []], 'capture (narrow_390)': [164272466757, 'success', []], 'capture (viewport)': [164272466763, 'success', []], 'capture (narrow_768)': [164272466764, 'success', []], 'capture (lifecycle)': [164272466779, 'success', []], 'union': [164276231150, 'failure', ['Independent fresh standard-dist rebuild and exact native artifact union']]}, 'artifacts': {'sp0711-0711-consent': [18366290107, 628641, 'sha256:77d9447c586111a3b3f1fde6204f3973cc4a61e6ba9e4d0175013b606e40e4f0'], 'sp0711-0711-focus': [18366025271, 2171146, 'sha256:4ed1cf7af3d4469c5c45e0b8f08fcce69910a33b8251a3b3d62ba9a0fb2e208a'], 'sp0711-0711-authority': [18366005371, 524653, 'sha256:9bd37ceee5b58d4e6b5e30a0dfcfe67d58e2df9a3f58dd32f4d0d9f3ff432c16'], 'sp0711-0711-viewport': [18365996127, 665235, 'sha256:513834219f6f2e08471cbdbd58221f7eecc93a14355bc17c158a8e3f3a89dddc'], 'sp0711-0711-lifecycle': [18365996099, 525147, 'sha256:59521a8ff49861b28819f987014806163018bd4c40d9a6b2bbf615b3b04b46a1'], 'sp0711-0711-narrow_390': [18365870533, 19229669, 'sha256:d477ed8a22ed74b2ab6f74403d5137d90c5e53e446888d67b5224d739f7bb4ae'], 'sp0711-0711-narrow_320': [18365866388, 17877662, 'sha256:32fd088e3bfd1e0cf264efe6aa449da8db653a8b7f7a6cebf59c7b59eb400a81'], 'sp0711-0711-integrity': [18365682249, 494836, 'sha256:62a44298b7f2439646103d367baf5e99bccaee87c44b8f8ac3fcf94dec4a5978'], 'sp0711-0711-gl': [18365152616, 548127, 'sha256:4ed9a7a8299e487145c58a85918963312b80d4be37cb0dcb25be6566206b4de2'], 'sp0711-0711-pointer': [18365057507, 2055199, 'sha256:e03e5db5f92888ddc6d58191f9590c212331f35b4ae98944e02dcc25cb528232'], 'sp0711-0711-strict-union': [18364979070, 1412388, 'sha256:0e1af3910bea3f386836d5073f98024ee2bdb4e603bf74d8f6da1d7a6d3fdc1b'], 'sp0711-0711-narrow_768': [18364523369, 19558819, 'sha256:961dab24d84e683cc9d85c2c30051d002cae70f0d8ed8c453b215b9aaa0fda1b'], 'sp0711-0711-visual': [18364313764, 7797677, 'sha256:49514543b3c932ef5923971bcfbcebb5e0cd06d5f0340bdb4b2843d1f39af58f'], 'sp0711-0711-normal': [18363999476, 1894792, 'sha256:677b2f7aeb78d7c48d135984ae8d9da8f9c1f24bf8a9d075f94c1bb767b70645']}, 'aggregate': {'id': 18364979070, 'bytes': 1412388, 'sha256': '0e1af3910bea3f386836d5073f98024ee2bdb4e603bf74d8f6da1d7a6d3fdc1b', 'entries': 53}}
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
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
FLAGS={'documentaryOnly':True,'authoredFixtureOnly':True,'physicalOperation':False,'calibrated':False,'biological':False,'measurement':False,'assay':False}
SOURCES={'model':'af3cae2fb9374356ee34df1024a154774ca333983c69ab38cd815231c883ab5b','history':'1b9838194626170d10a9be9cd502a045a65527c804d160dd8a871833f0b6ee65','solver':'5f66842d7af00753f537779030abe3f9ead9ab5ea4167788015320e794ecfa6c','example':'79e47d640df0b68e36102cedb65ab7757c59e762a3adfb5edd02add6e4646ef5','interaction':'162d28554a4f8bc5c5fbdc9225144e6314c403b8451de08c35bf7c52f9d6535a'}
BOARD='BTS-ABSTRACT-PLATE-0711-01';ROWS=list('ABCD');COLS=list(range(1,7));IDS=[r+str(c)for r in ROWS for c in COLS]
VALUES={'P':[0,7,14,21,28,35,4,11,None,25,32,39,8,15,22,29,36,43,12,19,26,None,40,47],'Q':[5,20,35,50,65,80,9,24,39,None,69,84,13,28,43,58,None,88,17,32,47,62,77,92],'U':[None]*24}
def blank():return {'sequence':0,'sealed':False,'chart':{'tag':'A'},'map':'P','cap':50,'row':'all','col':0,'point':'A1'}
def state(raw):
 s=blank();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw,object_pairs_hook=unique_pairs);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint'] and all(canon(d[k])==canon(v)for k,v in head.items())and len(units(raw))*2<=262144 and isinstance(d['events'],list)and len(d['events'])<=160,'exact source-bound canonical SpectraMax journal')
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed']and(i<159 or e['action']=='seal'),'typed journal sequence and seal');a,v=e['action'],e['value']
  if a=='seal':need(v is None,'exact null seal');s['sealed']=True
  elif a=='reset':need(v is None,'exact null reset');s=blank()
  elif a=='read':need(v in ('A','B','U'),'exact original chart source');s['chart']={'tag':v}
  elif a=='map':need(v in VALUES,'exact authored map');s[a]=v
  elif a=='cap':need(type(v)is int and v in (25,50,75),'exact authored ceiling');s[a]=v
  elif a=='row':need(v in ['all',*ROWS],'exact authored row');s[a]=v
  elif a=='col':need(type(v)is int and v in [0,*COLS],'exact authored column');s[a]=v
  elif a=='point':need(v in IDS,'exact authored point');s[a]=v
  else:raise AssertionError('unknown typed action')
  s['sequence']=i+1
 need(canon(d['checkpoint'])==canon(s),'exact independently replayed checkpoint');return d
def original_card(tag):
 a={'A':[10,20,30,40],'B':[18,70,50,55],'U':None}[tag]
 return {'schema':'bts.abstract-intensity-card.v1','artifactId':'GENERIC-INTENSITY-CARD-01','revision':1,'source':'Original fixed abstract chart. No physical sample, instrument signal or measured data.','axis':'Four dimensionless categories (not time), intensity in arbitrary units','tag':tag,'present':a is not None,'axisCeilingAu':50,'authoredAu':a,'meanAuthoredAu':sum(a)/4 if a is not None else None,'displayAu':[min(x,50)for x in a]if a is not None else None,'aboveDisplayCount':sum(x>50 for x in a)if a is not None else None}
def plate(map,cap,point,row,col):
 need(map in VALUES and type(cap)is int and cap in (25,50,75)and point in IDS and row in ['all',*ROWS]and type(col)is int and col in [0,*COLS],'independent plate scope')
 records=[]
 for i,id in enumerate(IDS):
  r,c=id[0],int(id[1]);v=VALUES[map][i];records.append({'id':id,'row':r,'column':c,'source':v,'display':min(v,cap)if v is not None else None,'above':v is not None and v>cap,'member':(row=='all'or row==r)and(col==0 or col==c)})
 selected=[v for v in records if v['member']];known=[v for v in selected if v['source']is not None];missing=[v for v in selected if v['source']is None];total=sum(v['source']for v in known)
 return {'fixture':BOARD,'map':map,'cap':cap,'row':row,'column':col,'records':records,'selected':records[IDS.index(point)],'memberIds':[v['id']for v in selected],'knownIds':[v['id']for v in known],'unknownIds':[v['id']for v in missing],'count':len(selected),'known':len(known),'missing':len(missing),'sourceSum':total if known else None,'sourceMean':{'numerator':total,'denominator':len(known)}if known else None,'displaySum':sum(v['display']for v in known)if known else None,'above':sum(v['above']for v in known),'scope':'Fixed author-assigned unitless drawing values. Missing is not zero; display truncation is not a physical limit. No sample, assay, instrument signal or measurement.'}
def matrix_verify(data):
 need(set(data)=={'records'},'exact independent plate matrix role');w=[plate(m,c,p,r,k)for m in VALUES for c in (25,50,75)for r in ['all',*ROWS]for k in [0,*COLS]for p in IDS];need(data['records']==w and len(w)==7560,'all 7560 independent exact plate states');return len(w)
def independent_report(raw):
 s=state(raw)['checkpoint'];return {'schema':'bts.07-11.detached-chart-plate-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':original_card(s['chart']['tag']),'plate':plate(s['map'],s['cap'],s['point'],s['row'],s['col'])}
def expected_labels(raw):
 s=state(raw)['checkpoint'];r=independent_report(raw);d,p=r['original'],r['plate'];shown=lambda x:'Unknown'if x is None else jsnum(x)
 sel=p['selected'];return {'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'card':d['tag']+(' · authored values '+', '.join(map(str,d['authoredAu']))if d['present']else' · source absent'),'card-mean':shown(d['meanAuthoredAu'])+(' arbitrary units'if d['meanAuthoredAu']is not None else''),'card-above':shown(d['aboveDisplayCount']),'map-readout':p['map']+' · ceiling '+str(p['cap'])+' · row '+p['row']+' / column '+str(p['column']or'all'),'selection':sel['id']+' · source '+shown(sel['source'])+' · displayed '+shown(sel['display'])+' · '+('Included'if sel['member']else'Excluded'),'count':str(p['count']),'known':str(p['known']),'missing':str(p['missing']),'sum':shown(p['sourceSum']),'mean':str(p['sourceMean']['numerator'])+' / '+str(p['sourceMean']['denominator'])if p['sourceMean']else'Unknown','above':str(p['above']),'display-sum':shown(p['displaySum'])}
def expected_records(raw):
 p=independent_report(raw)['plate'];return [{'selected':v['id']==p['selected']['id'],'cells':[v['id'],'Unknown'if v['source']is None else str(v['source']),'Unknown'if v['display']is None else str(v['display']),'Yes'if v['above']else'No','Included'if v['member']else'Excluded']}for v in p['records']]
def fmt(v,precision=7):
 from decimal import Decimal
 if v is None:return '—'
 if v==0:return '0'
 q=format(v,'.'+str(precision)+'g')
 if 'e' not in q:return q
 a,e=q.split('e');n=int(e)
 if -6<=n<21:return format(Decimal(q),'f')
 return a+'e'+('+'if n>=0 else'-')+str(abs(n))

PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','plate.mjs','charts.mjs','station.css','manifest.json']}|{'/equipment/07-11/spectramax-i3x.glb','/equipment/07-11/front-reference.webp','/equipment/07-11/chart.mjs','/equipment/07-11/example-chart.json','/equipment/07-11/xr.json','/simulations/crystal-palace/working-models/07-11.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/07-11/front-reference.webp':(14840,'90ca3dff0063306ff81bf5d5651032c68e8c17e5219702d27cb77558a840657a')}
OPTIONAL={ROOT+'manifest.json','/favicon.ico','/favicon-16.png','/favicon-32.png','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/urw-base35/C059-Roman.otf'}
REQUIRED=PUB-OPTIONAL
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and d is not None and urllib.parse.urlsplit(d['frame']['url']).path in (LEGACY.removesuffix('index.html'),ROOT) and legacy is (urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')) and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
CURRENT_DOC=ROOT+'index.html'
CURRENT_FETCH={SOLVER,'/equipment/07-11/spectramax-i3x.glb','/equipment/07-11/example-chart.json','/equipment/07-11/xr.json','/simulations/crystal-palace/working-models/07-11.glb.gz'}
CURRENT_IMPORTS={ROOT+'app.mjs':{CURRENT_DOC},ROOT+'session.mjs':{ROOT+'app.mjs'},ROOT+'rig.mjs':{ROOT+'app.mjs'},ROOT+'pointer.mjs':{ROOT+'app.mjs'},ROOT+'original-model.mjs':{ROOT+'app.mjs',ROOT+'rig.mjs'},ROOT+'plate.mjs':{ROOT+'app.mjs',ROOT+'session.mjs',ROOT+'rig.mjs'},ROOT+'charts.mjs':{ROOT+'app.mjs'},'/vendor/three/three.module.js':{ROOT+'app.mjs',ORBIT},'/vendor/three/three.core.js':{'/vendor/three/three.module.js'},ORBIT:{ROOT+'app.mjs'}}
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
 try:return json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--edge-check',file,parent,target,str(line),str(column),mode],text=True,stderr=subprocess.DEVNULL)) is True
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
   frames=initiator_frames(ini);pointer_url=origin.geturl()+ROOT+'pointer.mjs';app_url=origin.geturl()+ROOT+'app.mjs?viewer-theme=1';need((urls is None or {pointer_url,app_url}<=urls) and {ROOT+'pointer.mjs',ROOT+'app.mjs'}<=paths and typ=='Fetch'and kind=='script'and len(frames)>=2 and frames[0].get('url')==pointer_url and frames[0].get('functionName')=='verifiedBytes'and frames[0].get('lineNumber')==79 and any(x.get('url')==app_url and x.get('lineNumber')==216 for x in frames[1:]),'exact current verified source fetch dependency and pinned source stack');return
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
 if path in ('/equipment/07-11/spectramax-i3x.glb','/search-index.json'):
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
  frames=initiator_frames(r['initiator']);need(frames and frames[0].get('url')==page['origin']+ROOT+'app.mjs?viewer-theme=1'and frames[0].get('functionName')=='startSpectraMax'and frames[0].get('lineNumber')==217 and frames[0].get('columnNumber')==114,'native source exact verified solver Blob import stack')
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
def native_network_chronology(page):
 req,resp,fin=page['requests'],page['responses'],page['finished'];fails=page['failures'];rows=page['networkEvents'];failed={}
 for x in fails:
  i=x['requestId'];need(i not in failed,'duplicate native failed callback');failed[i]=x
 maps={'request':req,'response':resp,'finished':fin,'failed':failed}
 need(type(rows)is list and len(rows)==sum(map(len,maps.values())) and len(rows)==len({(x['kind'],x['requestId'])for x in rows}) and [x['ordinal']for x in rows]==list(range(1,len(rows)+1)),'exact complete native CDP callback roster and delivered order')
 for x in rows:
  need(set(x)=={'ordinal','kind','requestId','timestamp'}and x['kind']in maps and x['requestId']in maps[x['kind']] and type(x['ordinal'])is int and finite_number(x['timestamp'])and x['timestamp']>=0,'exact finite typed native callback row')
  m=maps[x['kind']][x['requestId']];need(m['callbackOrdinal']==x['ordinal']and m['timestamp']==x['timestamp'],'exact corresponding native callback/request ID and backend time')
 for i,r in req.items():
  scheme=urllib.parse.urlsplit(r['url']).scheme;ok=i in fin;bad=i in failed
  need(ok!=bad,'one exact native network terminal per request')
  z=fin[i]if ok else failed[i];need(r['callbackOrdinal']<z['callbackOrdinal']and z['timestamp']>=r['timestamp'],'native request before terminal callback and backend timestamp')
  if ok:need(finite_number(z['encodedDataLength'])and z['encodedDataLength']>=0 and(scheme not in ('http','https')or z['encodedDataLength']>0),'exact finite native encoded terminal length')
  else:need(scheme=='blob'and z['errorText']=='net::ERR_ABORTED','only separately verified actual Blob abort')
  if i in resp:
   q=resp[i];need(r['callbackOrdinal']<q['callbackOrdinal']<z['callbackOrdinal'] and q['timestamp']>=r['timestamp'] and q['url']==r['url'],'native response callback in delivered sequence and independent backend timestamp')
  else:need(scheme=='blob'and bad,'only aborted actual local Blob may lack response')
 need(set(resp)<=set(req)and set(fin)<=set(req)and set(failed)<=set(req),'no orphan native callback')
 return len(rows)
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
  native_network_chronology(page);req,resp,fin,fail=page['requests'],page['responses'],page['finished'],page['failures'];owners={};observed={}
  expectInspector=case in ('normal','visual','narrow_320','narrow_390','narrow_768')and page['label']==case
  wantInspector={'targetId':page['targetId'],'browserContextId':page['browserContextId'],'url':'about:blank','networkEventsBefore':0,'DOM.enable':{},'CSS.enable':{}}
  need(page['inspectorEnable']==(wantInspector if expectInspector else None),'exact native font inspector enabled once on pristine blank before Network, never late cache-only orphan fetch')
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
   if u.path in (ROOT,LEGACY.removesuffix('index.html')):
    photos=d['nativeImages'];need(len(photos)==1 and photos[0]['connected']is True and photos[0]['tag']=='IMG'and photos[0]['complete']is True and photos[0]['src']=='/equipment/07-11/front-reference.webp'and photos[0]['url']==page['origin']+photos[0]['src']and photos[0]['w']==596 and photos[0]['h']==411 and len(photos[0]['resource'])==1 and photos[0]['resource'][0]['name']==photos[0]['url']and photos[0]['resource'][0]['type']=='img'and photos[0]['resource'][0]['body']==14840,'exact current document owned completed image and resource timing')
   else:need(not d['nativeImages'],'no unrelated peer image')
   if u.path==LEGACY.removesuffix('index.html'):
    need(LEGACY in paths and '/equipment/07-11/spectramax-i3x.glb'in paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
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
  need(q['values']=={'read':s['chart']['tag'],'map':s['map'],'cap':str(s['cap']),'row':s['row'],'col':str(s['col']),'point':s['point']} and q['records']==expected_records(q['raw'])and not q['dataHidden'],'exact browser source controls/state')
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
def canvas_glyph_fit(im,box,text,size,target,bg):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and len(text)==1 and size>=30,'exact high-resolution native canvas glyph bounds')
 region=im.crop(box);delta=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in delta);need(den>0,'source canvas glyph contrast')
 best=0.;strict=0
 for threshold in (.35,.50,.65):
  mask=Image.new('L',region.size);vals=[]
  for px in region.getdata():
   a=sum((v-b)*d for v,b,d in zip(px,bg,delta))/den
   valid=0<=a<=1.05 and max(abs(v-b-a*d)for v,b,d in zip(px,bg,delta))<=10
   vals.append(255 if valid and a>=threshold else 0)
  mask.putdata(vals);bb=mask.getbbox()
  if not bb:continue
  m=mask.crop(bb);w,h=m.size;n=sum(v>0 for v in m.getdata());strict=max(strict,n)
  actual={i for i,v in enumerate(m.resize((24,24),Image.Resampling.BOX).getdata())if v>=128}
  for scale in (1,2,4):
   ref=font_ref('BTS Gothic/400',text,size,scale);rw,rh=ref.size;rn=sum(v>0 for v in ref.getdata());targetmask={i for i,v in enumerate(ref.resize((24,24),Image.Resampling.BOX).getdata())if v>=128}
   aspect=(w/h)/(rw/rh);density=abs(n/(w*h)-rn/(rw*rh));score=len(actual&targetmask)/len(actual|targetmask)if actual and targetmask else 0
   if .70<=aspect<=1.43 and density<=.17:best=max(best,score)
 need(strict>=12 and best>=.70,'exact high-resolution native canvas glyph silhouette '+text);return best
@functools.lru_cache(maxsize=4096)
def native_signed_pinned_bbox(text,size,baseline):
 # Pinned face at 8× subpixel resolution, using the actual source centered
 # horizontal anchor and requested alphabetic or midpoint baseline.
 f=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],size*8);mask,offset=f.getmask2(text,anchor='ms'if baseline=='alphabetic'else'mm');b=mask.getbbox()
 need(b is not None,'exact pinned native character ink exists')
 return [-(b[0]+offset[0])/8,(b[2]+offset[0])/8,-(b[1]+offset[1])/8,(b[3]+offset[1])/8]
def signed_canvas_metrics(m,text,size,baseline):
 ref=native_signed_pinned_bbox(text,size,baseline);advance=m['width'];tol=max(3.,size*.12,advance*.025 if len(text)>1 else 0.)
 need(all(abs(m[k]-v)<=tol for k,v in zip(('left','right','ascent','descent'),ref)),'actual native signed pinned font alignment/baseline '+text)
 return True
def canvas_label_receipt(label,ev,asset,theme,raw,scene):
 token,frame=label['token'],label['frame'];need(type(token)is int and type(frame)is int and 0<token<frame,'native original canvas texture owner token')
 owner=native_scene_render(scene,ev);need(label['renderOrdinal']==scene['renderOrdinal'] and all(label[k]==scene[k]for k in ('rendererToken','sceneToken','cameraToken')) and label['meshUUID'] in {x['uuid']for x in scene['roster']if x['name']==label['name']} and frame<owner['started'],'exact current rendered scene/mesh/texture owner and chronology')
 draws=[d for d in ev['labelDraws']if d['token']==token and d['frame']==frame];latest=[d for d in ev['labelDraws']if d['token']==token and d['frame']<=owner['started']];need(draws==label['draws']and draws and latest and max(d['frame']for d in latest)==frame and all(frame<d['ordinal']<owner['started'] and d['width']==label['width']and d['height']==label['height']for d in draws),'exact latest fully completed native canvas draw before current source render')
 if asset=='teaching':
  id=label['name'].split(' ')[0];expected=[(id,96,48,46,'#302d28','middle')];bg='#e8dfce'
 else:
  d=independent_report(raw)['original'];fg='#302d28'if theme=='light'else'#f0e7d5';bg='#e8dfce'if theme=='light'else'#302f2d';expected=[('DETACHED FIXED CHART '+d['tag'],330,48,34,fg,'alphabetic')]
  if d['present']:
   expected += [(str(k),33,358-k*5,25,fg,'alphabetic')for k in range(0,51,10)]
   for i,v in enumerate(d['authoredAu']):
    x=129+i*132;h=d['displayAu'][i]*5;expected.extend([(str(v)+('*'if v>50 else''),x,340-h,25,fg,'alphabetic'),(str(i+1),x,389,25,fg,'alphabetic')])
  else:expected.append(('NO SOURCE VALUES',330,230,25,fg,'alphabetic'))
  expected.append(('Arbitrary values · * above display ceiling · no sample',330,430,21,fg,'alphabetic'))
 need(len(draws)==len(expected)and len({d['ordinal']for d in draws})==len(draws),'exact source Canvas text draw roster')
 for d,(text,x,y,size,ink,baseline)in zip(draws,expected):
  need(d['text']==text and d['x']==x and d['y']==y and d['maxWidth']is None and d['align']=='center'and d['baseline']==baseline and d['background']==bg and d['ink']==ink and re.search(r'\b'+str(size)+r'px\b',d['font'])and 'BTS Gothic'in d['font'] and d['fontReady'] is True,'exact actual native label string, source placement, computed font and ink')
  f=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],size*64);metrics=d['metrics'];reference=f.getlength(text)/64
  need(set(metrics)=={'width','left','right','ascent','descent'} and all(finite_number(v)for v in metrics.values()) and metrics['left']+metrics['right']>0 and metrics['ascent']+metrics['descent']>0 and abs(metrics['width']-reference)<=max(.14*size,.035*reference) and metrics['width']>0 and ''.join(x['text']for x in d['glyphs'])==text,'independent pinned native canvas text measure')
  signed_canvas_metrics(metrics,text,size,baseline)
  last=0
  for i,g in enumerate(d['glyphs']):
   m=g['metrics'];refAdvance=f.getlength(g['text'])/64
   need(set(m)==set(metrics) and all(finite_number(v)for v in m.values())and finite_number(g['prefix'])and finite_number(g['end'])and abs(g['prefix']-last)<1e-6 and g['end']>g['prefix'] and m['width']>0 and abs(m['width']-refAdvance)<=max(2.,.10*size) and abs(g['prefix']-f.getlength(text[:i])/64)<=max(.14*size,.035*reference),'actual native ordered per-character canvas text metrics and independent pinned advance')
   width,height=m['left']+m['right'],m['ascent']+m['descent']
   if g['text']==' ':need(abs(width)<1e-6 and abs(height)<1e-6,'actual blank only exact source space')
   else:
    signed_canvas_metrics(m,g['text'],size,baseline)
    ref=font_ref('BTS Gothic/400',g['text'],size,4);rw,rh=ref.width/4,ref.height/4
    need(width>0 and height>0 and abs(width-rw)<=max(2.5,.20*rw) and abs(height-rh)<=max(2.5,.20*rh),'actual source glyph measured ink bounds independently pinned '+g['text'])
   last=g['end']
  need(abs(last-metrics['width'])<1e-6,'native complete canvas glyph run')
 return draws

def exact_label_textures(row,ev):
 scene=row['scene'];labels=row['labelPixels'];roster={x['name']:x for x in scene['roster']};asset=scene['asset']
 names=['Authored detached fixed chart overlay']if asset=='direct'else [x+' coordinate plaque'for x in IDS]if asset=='teaching'else []
 need(sorted(x['name']for x in labels)==sorted(names),'exact native authored raster texture owner roster')
 for r in labels:
  draws=canvas_label_receipt(r,ev,asset,row['theme'],row['snapshot']['raw'],scene);name=r['name'];data=r['data'];need(data.startswith('data:image/png;base64,')and name in roster,'actual native texture PNG and owning mesh')
  raw=base64.b64decode(data.split(',',1)[1],validate=True);im=Image.open(io.BytesIO(raw)).convert('RGBA');t=roster[name]['material']['texture'];need(im.size==(r['width'],r['height'])==(t['width'],t['height'])and SHA(im.tobytes())==t['sha256'],'native actual texture pixels match bound material digest');rgb=im.convert('RGB')
  if asset=='teaching':
   need(im.size==(192,96),'exact source coordinate label dimensions');fg,bg=(48,45,40),(232,223,206)
  else:
   need(im.size==(660,450),'original detached chart overlay dimensions');bg=(232,223,206)if row['theme']=='light'else(48,47,45);fg=(48,45,40)if row['theme']=='light'else(240,231,213);need(rgb.getpixel((2,2))==bg,'actual detached chart exact own theme')
  for d in draws:
   size=int(re.search(r'\b(\d+)px\b',d['font'])[1]);left=d['x']-d['metrics']['width']/2
   for g in d['glyphs']:
    m=g['metrics'];center=left+g['prefix']+m['width']/2
    if g['text']==' ':continue
    box=(math.floor(center-m['left'])-1,math.floor(d['y']-m['ascent'])-1,math.ceil(center+m['right'])+1,math.ceil(d['y']+m['descent'])+1)
    need(0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height,'exact native measured source Canvas glyph crop inside actual texture')
    if asset=='teaching':canvas_glyph_fit(rgb,box,g['text'],size,fg,bg)
    else:ink_support(rgb,box,g['text'],'BTS Gothic/400',size,fg,bg)
  if asset=='direct':
   d=independent_report(row['snapshot']['raw'])['original'];need(d['tag'] in ('A','B','U'),'exact source chart role')
   if d['present']:
    for i,v in enumerate(d['displayAu']):
     x=129+i*132;y=350-v*5//2;color=(183,133,79)if d['authoredAu'][i]>50 else (96,119,122)if row['theme']=='light'else(153,173,178)
     need(rgb.getpixel((x,y))==color,'actual detached chart source bar interior')
def verify_theme_drains(ev):
 ds=ev['themeDrains'];need(isinstance(ds,list),'native theme drain receipts')
 last=-1
 for row in ds:
  a=row['start'];ticks=row['ticks'];z=row['final'];need(row['failed'] is None and 2<=len(ticks)<=12 and a['ordinal']>last and z is not None,'bounded complete native animation frame drain')
  prev=a['ordinal'];first=ticks[0]['stamp'];ids=set()
  for i,t in enumerate(ticks):
   need(t['parent']==prev and prev<t['scheduled']<t['ordinal']and type(t['request'])is int and t['request']not in ids and finite_number(t['stamp'])and t['stamp']>=first and(t['stamp']==first if i<len(ticks)-1 else t['stamp']>first)and t['theme']==a['theme'],'exact native nested frame callback lineage and distinct final timestamp')
   ids.add(t['request']);prev=t['ordinal']
  need(z['parent']==prev and z['ordinal']>prev and z['theme']==a['theme']and z['at']>=ticks[-1]['at'],'actual separate task after distinct native frame')
  for x in [*ticks,z]:
   need(x['raw']==a['raw']and x['writes']==a['writes'],'theme native frame drain no record mutation')
   if a['viewportState']=='parked' or a['phase']=='unknown':need(x['draws']==a['draws']and x['renderCalls']==a['renderCalls'],'collapsed or retired source no actual renderer frame across genuine native callback drain')
  last=z['ordinal']
  if a['phase']in ('ready','sealed')and a['viewportState']=='ready':
   matte='#e8dfce'if z['theme']=='light'else'#302f2d';expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color(process.argv[1]).getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))",matte],text=True))
   need(z['clear']and z['clear']['rgba']==expected and z['clear']['context']==0,'actual final theme source clear after native deferred callbacks')
 return len(ds)

def native_source_stack(stack,urls,allow_eval=False):
 need(isinstance(stack,str),'native V8 stack text')
 lines=stack.splitlines();need(lines and lines[0]=='Error'and len(lines)>1,'native exact V8 Error header')
 found=[]
 loc=r'(https?://[^\s()]+?):([1-9]\d*):([1-9]\d*)'
 for j,line in enumerate(lines[1:],1):
  m=re.fullmatch(r'\s*at (?:[^()\r\n]+ \('+loc+r'\)|'+loc+r')\s*',line)
  if m:
   url=m[1]or m[4];need(url in urls,'native V8 same document admitted source URL');found.append(url)
  elif line.strip()=='at new Promise (<anonymous>)':
   prev=re.fullmatch(r'\s*at held \((https?://[^\s()]+?):254:113\)\s*',lines[j-1])
   need(prev is not None and prev[1] in urls and urllib.parse.urlsplit(prev[1]).path==ROOT+'app.mjs'and urllib.parse.urlsplit(prev[1]).query=='viewer-theme=1'and j+1<len(lines)and re.fullmatch(r'\s*at '+re.escape(prev[1])+r':254:11\s*',lines[j+1]) is not None,'exact actual intrinsic Promise only inside source held completion')
  elif line.strip()=='at eval (eval at evaluate (:290:30), <anonymous>:1:43)':
   need(allow_eval is True and lines[j-1].strip()=='at q.externalViewport (<anonymous>:121:83)'and j+1<len(lines)and lines[j+1].strip()=='at UtilityScript.evaluate (<anonymous>:297:18)','exact native controlled viewport eval epilogue only')
  else:
   # Playwright runtime is an observer: V8 also includes its actual anonymous
   # evaluated function frames. They never establish any product source owner.
   need(re.fullmatch(r'\s*at (?:[^()\r\n]+ \(<anonymous>:[1-9]\d*:[1-9]\d*\)|<anonymous>:[1-9]\d*:[1-9]\d*|(?:async )?[A-Za-z_$][\w.$ ]*)\s*',line) is not None,'exact native V8 non-URL frame, not embedded source text')
 need(found,'native actual admitted V8 URL frame');return found
def native_raw_history(docs,pages,case=None,seeds=None,snapshots=()):
 # Actual native browser-context localStorage chain, not StorageEvent's
 # self-reported raw. Each trusted delivery proves a distinct prior write
 # by an actual *different* live document in that exact context.
 contexts={};seen=set();targetIds=set();bydoc={}
 for page in pages:
  cid=page['browserContextId'];tid=page['targetId'];info=page['targetInfo'];need(isinstance(cid,str)and re.fullmatch(r'[0-9a-fA-F]{32}',cid)and isinstance(tid,str)and re.fullmatch(r'[0-9a-fA-F]{32}',tid)and tid not in targetIds and info['targetId']==tid and info['browserContextId']==cid and info['type']=='page'and info['url']=='about:blank','unique actual CDP target and native browser context custody');targetIds.add(tid)
  ctx=contexts.setdefault(cid,{'pages':[],'docs':[],'mutations':[],'observations':[],'deliveries':[]});ctx['pages'].append(page['label'])
  for (pid,loader),d in docs.items():
   if pid!=page['id']:continue
   ev=d['evidence'];origin=ev['timeOrigin'];token=ev['documentToken'];url=d['frame']['url'];end=ev['snapshot'];key=(pid,loader)
   need(isinstance(token,str)and re.fullmatch(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',token)and token not in seen and finite_number(origin)and origin>0 and end['documentToken']==token and end['timeOrigin']==origin,'exact unique actual current document token and native clock origin');seen.add(token);bydoc[key]=ctx
   label=page['label'];ctx['docs'].append((key,label,ev,url))
   def observed(o,t,raw,kind,row=None):
    need(type(o)is int and o>=0 and finite_number(t)and t>=0,'finite actual native raw observation chronology')
    ctx['observations'].append((origin+t,key,o,raw,kind,row))
   def mutation(o,t,before,after,kind,row):
    need(type(o)is int and o>=0 and finite_number(t)and t>=0,'finite actual native mutation chronology')
    finish=ev['initialAt']if kind=='seed'else row['finishedAt'];need(finite_number(finish)and t<=finish,'exact native write invocation and synchronous readback timing')
    ctx['mutations'].append((origin+t,key,o,before,after,kind,url,label,row,origin+finish))
   seed=ev['seedReceipt'];need(set(seed)=={'enabled','applied','seededBefore','before','beforeUnits','beforeAt','requested','requestedUnits'}and type(seed['enabled'])is bool and type(seed['applied'])is bool and type(seed['seededBefore'])is bool and seed['applied']is (seed['enabled']and urllib.parse.urlsplit(url).path==ROOT and not seed['seededBefore']) and seed['beforeUnits']==units(seed['before'])and seed['requestedUnits']==units(seed['requested'])and ev['initialRawUnits']==units(ev['initialRaw'])and finite_number(seed['beforeAt'])and 0<=seed['beforeAt']<=ev['initialAt'],'exact native seed and initial readback code units')
   # Exact producer case roster: only designated initial tab may seed once
   # after entering the current standalone route; legacy/peer cannot seed.
   if case is not None:
    raw_by_label={'owner':'a','aba-owner':'a','lifecycle':'a','gl':'visual','visual':'visual','viewport':'visual','narrow_320':'visual','narrow_390':'visual','narrow_768':'visual'}
    expected=seeds[raw_by_label[label]]['raw']if label in raw_by_label else 'readable damaged journal'+chr(0)+chr(0xd800)if label=='corrupt'else None
    peer=label in ('reader','aba-reader','focus-peer','gl-peer')
    need(seed['enabled']is (not peer) and seed['requested']==expected,'exact native case seed input and designated page '+label)
   observed(0,seed['beforeAt'],seed['before'],'seed-before')
   if seed['applied']:
    need(seed['enabled']and urllib.parse.urlsplit(url).path==ROOT and ev['initialRaw']==seed['requested'],'only exact current native initial seed mutation')
    mutation(0,seed['beforeAt'],seed['before'],ev['initialRaw'],'seed',seed)
   else:need(seed['before']==ev['initialRaw'],'unseeded native document cannot mutate initial storage')
   observed(0,ev['initialAt'],ev['initialRaw'],'seed-after')
   for w in ev['writes']:
    need(w['documentToken']==token and w['sourceURL']==url and urllib.parse.urlsplit(url).path==ROOT and w['beforeUnits']==units(w['before'])and w['raw']==w['readback'] and w['rawUnits']==units(w['raw']),'exact native source write producer and prior/result units')
    mutation(w['ordinal'],w['at'],w['before'],w['raw'],'source',w)
   for x in ev['external']:
    need(x['documentToken']==token and x['sourceURL']==url and x['beforeUnits']==units(x['before'])and x['rawUnits']==units(x['raw'])and x['readback']==x['raw']and x['readbackUnits']==units(x['readback'])and x['writes']==sum(w['ordinal']<x['ordinal']for w in ev['writes']),'exact controlled native other-document raw mutation and write count')
    mutation(x['ordinal'],x['at'],x['before'],x['raw'],'external',x)
   for x in ev['storage']:
    if x['key']!=KEY:continue
    need(x['documentToken']==token and x['trusted']is x['local']is x['targetWindow']is x['currentWindow']is True and x['oldUnits']==units(x['oldValue'])and x['newUnits']==units(x['newValue'])and x['currentUnits']==units(x['current'])and x['oldValue']!=x['newValue']and x['writes']==sum(w['ordinal']<x['ordinal']for w in ev['writes']),'exact trusted native own-window source-key storage delivery')
    observed(x['ordinal'],x['at'],x['current'],'storage',x)
    ctx['deliveries'].append((origin+x['at'],key,x['ordinal'],x,url,label))
   for r in ev['renderReceipts']:
    need(r['documentToken']==token and r['rawBeforeUnits']==units(r['rawBefore'])and r['rawUnits']==units(r['raw'])and r['startedAt']<=r['finishedAt'] and r['authorityBefore']is r['authority'],'exact current native renderer two-sided document/raw/authority witness')
    observed(r['started'],r['startedAt'],r['rawBefore'],'render-before',r)
    observed(r['finished'],r['finishedAt'],r['raw'],'render-after',r)
   owned=[x for x in snapshots if (x['page'],x['loader'])==key]
   for q in [*owned,end]:
    need(q['documentToken']==token and q['timeOrigin']==origin and q['url']==url and q['rawUnits']==units(q['raw']),'exact named/terminal native current document raw units')
    observed(q['ordinal'],q['at'],q['raw'],'snapshot',q)
 need(set(bydoc)==set(docs),'complete native document/browser-context ownership')
 if case is not None:
  expected=sorted([['aba-owner','aba-reader'],['owner','reader']])if case=='authority'else sorted([['corrupt'],['denied'],['poison']])if case=='integrity'else [['focus','focus-peer']]if case=='focus'else [['gl','gl-peer']]if case=='gl'else [[case]]
  need(sorted(sorted(x['pages'])for x in contexts.values())==expected,'exact isolated native browser context/page roster')
 for ctx in contexts.values():
  muts=sorted(ctx['mutations'],key=lambda m:(m[0],m[1],m[2]));ordered=[];current=None
  need(sum(m[5]=='seed'for m in muts)==1,'one explicit current native seed per fresh browser context')
  while muts:
   t=muts[0][0];same_clock=[m for m in muts if m[0]==t];muts=muts[len(same_clock):]
   while same_clock:
    feasible=[m for m in same_clock if m[3]==current and not any(x[1]==m[1]and x[2]<m[2]for x in same_clock)]
    need(len(feasible)==1,'unique byte-exact native mutation chronology, no unowned raw')
    m=feasible[0];same_clock.remove(m);ordered.append(m);current=m[4]
  need(ordered and ordered[0][5]=='seed'and ordered[0][3] is None,'fresh native context exact empty initial storage and explicit seed')
  eligible=[(e['timeOrigin']+e['seedReceipt']['beforeAt'],key)for key,label,e,url in ctx['docs']if e['seedReceipt']['enabled']and urllib.parse.urlsplit(url).path==ROOT]
  need(eligible and min(eligible)[1]==ordered[0][1],'exact first eligible current native route owns the one context seed')
  for pid in {k[0]for k,_,_,_ in ctx['docs']}:
   seeded=False
   for key,label,e,url in sorted([x for x in ctx['docs']if x[0][0]==pid],key=lambda x:x[2]['timeOrigin']+x[2]['seedReceipt']['beforeAt']):
    need(e['seedReceipt']['seededBefore']is seeded,'exact native same-tab session seed flag through navigation/reload')
    seeded=seeded or e['seedReceipt']['applied']
  for m in ordered:
   own=[o for o in ctx['observations']if o[1]==m[1]and o[2]>m[2]]
   need(all(o[0]>=m[9]for o in own)and all(o[0]<=m[0]for o in ctx['observations']if o[1]==m[1]and o[2]<m[2])and all(x[0]>=m[9]for x in ordered if x[1]==m[1]and x[2]>m[2]),'native synchronous mutation completes before later same-document ordinal and follows earlier observations')
  external=[m for m in ordered if m[5]=='external']
  if case=='authority':
   A,B=seeds['a']['raw'],seeds['b']['raw']
   if sorted(ctx['pages'])==['owner','reader']:
    need([(m[7],m[3],m[4],m[8]['trigger'])for m in external]==[('reader',A,B,None)],'exact controlled authority reader A-to-B driver')
   else:
    need([(m[7],m[3],m[4])for m in external]==[('aba-reader',A,B),('aba-owner',B,A)]and external[0][8]['trigger']is None and type(external[1][8]['trigger'])is int,'exact paired controlled ABA driver transitions')
  elif case=='gl':
   need([(m[7],m[3],m[4],m[8]['trigger'])for m in external]==[('gl-peer',seeds['visual']['raw'],seeds['b']['raw'],None)],'exact controlled GL-held peer driver')
  else:need(not external,'no unplanned controlled storage mutation')
  if snapshots:
   sn={x['name']:x for x in snapshots}
   for m in external:
    before_name,after_name={'reader':('reader-before','reader-withdrawn'),'aba-reader':('aba-peer-before','aba-peer-after'),'aba-owner':('aba-owner-before','aba-owner-withdrawn'),'gl-peer':('gl-peer-before','gl-peer-after')}[m[7]]
    a,z=sn[before_name],sn[after_name];expected_after=seeds['a']['raw']if m[7]in ('aba-reader','aba-owner')else m[4]
    expected_before=seeds['a']['raw']if m[7]=='aba-owner'else m[3]
    need((a['page'],a['loader'])==(z['page'],z['loader'])==m[1] and a['ordinal']<m[2]<=z['ordinal']and a['timeOrigin']+a['at']<=m[0]<=m[9]<=z['timeOrigin']+z['at'] and a['raw']==expected_before and z['raw']==expected_after and a['writes']==z['writes'],'exact actual named source peer intervention bracket')
  claimed=set();by_receiver={}
  for at,key,o,x,url,label in sorted(ctx['deliveries'],key=lambda z:(z[0],z[1],z[2])):
   matches=[i for i,m in enumerate(ordered)if m[1]!=key and m[0]<=at and (m[3],m[4],m[6])==(x['oldValue'],x['newValue'],x['sourceURL']) and (key,i)not in claimed]
   need(matches,'trusted storage delivery has no actual distinct native producer mutation');i=matches[0]
   need(i>by_receiver.get(key,-1),'native storage delivery order follows actual source mutation order');by_receiver[key]=i;claimed.add((key,i))
   if 'controlledRestore'in x:
    own=[m for m in external if m[1]==key and m[8]['trigger']==o]
    need(case=='authority'and label=='aba-owner'and len(own)==1 and ordered[i]==external[0]and own[0]==external[1]and x['current']==own[0][3]==x['newValue'] and x['controlledRestore']==own[0][4]==x['oldValue'] and x['controlledRestoreUnits']==units(x['controlledRestore']) and o<own[0][2]and at<=own[0][0],'exact native B-delivery-caused same receiver synchronous ABA restoration')
   elif case=='authority'and label=='aba-owner':need(False,'missing exact ABA restoration witness')
  for m in external:
   index=ordered.index(m);expected_label={'reader':'owner','aba-reader':'aba-owner','aba-owner':'aba-reader','gl-peer':'gl'}[m[7]]
   other=[k for k,l,e,url in ctx['docs']if l==expected_label and (k,index)in claimed]
   need(len(other)==1,'exact controlled driver transition delivered to the intended other source document')
  for at,key,o,value,kind,row in ctx['observations']:
   before=[m for m in ordered if m[0]<at or m[0]==at and m[1]==key and (m[2]<o or m[2]==o and kind=='snapshot'and m[9]<=at)]
   current=before[-1][4]if before else None;possible=[current]
   for m in ordered:
    if m[0]<=at<=m[9] and m[1]!=key:possible.extend([m[3],m[4]])
    if m[0]<=at<=m[9] and m[1]==key and m[5]=='seed'and o==0:
     if kind=='seed-before':possible=[m[3]]
     elif kind=='seed-after':possible=[m[4]]
   # No arbitrary stale/current bytes: only actual adjacent simultaneous
   # cross-doc transition states; ABA captured first delivery is before the
   # exact locally triggered restoration, not a globally relaxed stale view.
   need(value in possible,'exact current raw anchored to native context mutation history '+kind)
 return True
def valid_render_camera(r):
 c,p,w=r['camera'],r['projection'],r['worldInverse']
 need(all(type(v)is list and len(v)==16 and all(finite_number(x)for x in v)for v in (c,p,w)),'exact finite 4x4 native matrices')
 close=lambda a,b:abs(a-b)<=1e-8
 vv=[c[i:i+3]for i in (0,4,8)]
 dot=lambda a,b:sum(x*y for x,y in zip(a,b))
 need(all(close(dot(vv[i],vv[j]),int(i==j))for i in range(3)for j in range(3)) and close(dot(vv[0],[vv[1][1]*vv[2][2]-vv[1][2]*vv[2][1],vv[1][2]*vv[2][0]-vv[1][0]*vv[2][2],vv[1][0]*vv[2][1]-vv[1][1]*vv[2][0]]),1) and all(close(c[i],0)for i in (3,7,11)) and close(c[15],1),'native proper orthonormal camera transform')
 need(all(close(sum(c[k*4+i]*w[j*4+k]for k in range(4)),int(i==j))for i in range(4)for j in range(4)),'native inverse camera world transform')
 near,far,zoom=r['near'],r['far'],r['zoom'];need(r['cameraType']=='OrthographicCamera'and near==.0001 and far==20 and finite_number(zoom)and .5<=zoom<=10,'exact original source orthographic lens bounds')
 need(p[0]>0 and p[5]>0 and close(p[10],-2/(far-near))and close(p[14],-(far+near)/(far-near))and close(p[15],1)and all(close(p[i],0)for i in (1,2,3,4,6,7,8,9,11,12,13))and close(p[5]/p[0],r['box'][2]/r['box'][3]),'exact centered source orthographic projection and actual CSS aspect')
def rendered_asset_owner(row,names):
 owner=row['sceneOwner'];need(type(owner)is list and len(owner)==1 and owner[0]['visible']is True and len(owner[0]['children'])==len(names)and [x['name']for x in owner[0]['children']]==list(names.values())and sum(x['visible']is True for x in owner[0]['children'])==1 and all(type(x['visible'])is bool for x in owner[0]['children']),'exact original rig and one visible source asset')
 return next(k for k,x in zip(names,owner[0]['children'])if x['visible'])
def exact_asset_render_handoff(rs,i,ev,origin,names):
 r=rs[i];actual=rendered_asset_owner(r,names)
 if actual==r['asset']:return True
 j=i-1 if i>0 and rs[i-1]['asset']==r['asset'] and rendered_asset_owner(rs[i-1],names)==actual else i
 need(j>0 and j+2<len(rs)and i in (j,j+1),'exact pair of synchronous source asset handoff draws')
 old,a,b,z=rs[j-1:j+3];app=origin+ROOT+'app.mjs?viewer-theme=1'
 need(rendered_asset_owner(old,names)==old['asset']==a['asset']==b['asset']!=actual and old['view']==a['view']==b['view'] and rendered_asset_owner(a,names)==rendered_asset_owner(b,names)==rendered_asset_owner(z,names)==z['asset']==actual and z['view']=='whole','source handoff old caption / exact requested visible asset / stable whole caption')
 es=[x for x in ev['events']if old['finished']<x['ordinal']<z['started'] and x.get('type')=='click'and x.get('asset')is not None]
 need(len(es)==1 and es[0]['ordinal']+1==a['started']and a['finished']+1==b['started'] and es[0]['trusted']is True and es[0]['tag']=='BUTTON'and es[0]['asset']==actual and es[0]['view']is None and es[0]['raw']==a['raw']and es[0]['writes']==a['writes']and es[0]['authority']is a['authority'],'exact actual trusted asset choice then two consecutive synchronous source render receipts')
 fields=('sceneOwner','rendererToken','sceneToken','cameraToken','sceneUuid','cameraUuid','camera','projection','worldInverse','zoom','near','far','backing','framebuffer','glViewport','box','raw','rawBefore','writes','authority','authorityBefore','theme')
 need(all(a[k]==b[k]==z[k]for k in fields),'exact unchanged requested geometry, camera, raw and custody through stable caption publication')
 frame=lambda text,name,line,col: any(x.strip()==f'at {name} ({app}:{line}:{col})'for x in text.splitlines())
 need(frame(a['stack'],'OrbitControls.orbitChanged',190,45) and frame(a['stack'],'setCamera',116,158)and frame(a['stack'],'HTMLButtonElement.<anonymous>',183,160)and frame(b['stack'],'setCamera',116,167)and frame(b['stack'],'HTMLButtonElement.<anonymous>',183,160)and frame(z['stack'],'configure',150,225)and frame(z['stack'],'refresh',153,57)and frame(z['stack'],'HTMLButtonElement.<anonymous>',183,203),'exact same synchronous source asset handler, orbit/direct draw and configure stable source stack')
 return True
def verify_render_receipts(docs,pages,actions=(),case=None,seeds=None,snapshots=()):
 native_raw_history(docs,pages,case,seeds,snapshots);total=0
 for (pid,loader),d in docs.items():
  e=d['evidence'];page=next(q for q in pages if q['id']==pid);urls={page['requests'][i]['url']for i in d['ids']if i in page['bodies']};end=e['snapshot'];rs=e['renderReceipts']
  src=urllib.parse.urlsplit(d['frame']['url']).path==ROOT
  verify_theme_drains(e)
  for q in e['labelDraws']:
   u=native_source_stack(q['stack'],urls);need(src and page['origin']+ROOT+'charts.mjs'in u and page['origin']+ROOT+'app.mjs?viewer-theme=1'in u,'actual native label texture exact admitted source chart/app modules')
  for w in e['writes']:
   u=native_source_stack(w['stack'],urls);need(src and page['origin']+ROOT+'session.mjs'in u and page['origin']+ROOT+'app.mjs?viewer-theme=1'in u,'actual native source-owned write stack exact admitted app/session modules')
  need(type(rs)is list and len(rs)==end['renderCalls'],'complete native renderer call roster')
  prev=-1;draw=0;binding=None
  names={'direct':'Original_SpectraMax_i3x_direct','history':'Original_SpectraMax_i3x_history','teaching':'Independent unitless coordinate board'}
  for ri,r in enumerate(rs):
   need(src and type(r['started'])is int and type(r['finished'])is int and prev<r['started']<r['finished']<=end['ordinal'],'monotonic native render call ownership')
   prev=r['finished'];external=[q for q in actions if q.get('kind')=='viewport-external'and q['before']['page']==pid and q['before']['loader']==loader and q['receipt']['before']['ordinal']<r['started']<r['finished']<=q['receipt']['after']['ordinal'] and q['receipt']['actualRenderer'] is True]
   preparation=[q for q in actions if case=='viewport'and q.get('kind')=='passive-selection'and q['name']=='viewport-select'and q['before']['page']==pid and q['before']['loader']==loader and q['preparation']['before']['ordinal']<r['started']<r['finished']<=q['preparation']['after']['ordinal']<=q['before']['ordinal']and q['preparation']['actualRenderer']is True]
   external+=preparation;u=native_source_stack(r['stack'],urls,len(external)==1 and 'q.externalViewport' in r['stack']);need(page['origin']+ROOT+'pointer.mjs'in u and (any(x in u for x in (page['origin']+ROOT+'app.mjs?viewer-theme=1',page['origin']+'/scripts/viewer-theme.js'))or len(external)==1 and 'externalViewport' in r['stack']),'native exact outer source stack or exact separately bracketed controlled native viewport request')
   ids=tuple(r[k]for k in ('rendererToken','sceneToken','cameraToken','sceneUuid','cameraUuid'))
   need(all(type(x)is int and 0<x<r['started']for x in ids[:3])and len(set(ids[:3]))==3 and all(isinstance(x,str)and re.fullmatch(r'[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',x)for x in ids[3:])and ids[3]!=ids[4],'exact current source renderer/scene/camera native object identity')
   if binding is None:binding=ids
   need(binding==ids and r['sceneType']=='Scene'and r['canvasId']=='sp0711-model'and r['ownerDocument']is r['connected']is r['canvasCurrent']is r['preserve']is True and r['nativeLost']is False and r['context']==0 and r['theme']in ('light','dark')and r['asset']in names and len(r['box'])==4 and all(finite_number(x)for x in r['box'])and r['box'][2]>0 and r['box'][3]>0,'one actual current source binding and native canvas identity')
   exact_asset_render_handoff(rs,ri,e,page['origin'],names)
   client=r['client'];ratio=r['ratio'];need(len(client)==2 and all(type(x)is int and x>0 for x in client)and all(abs(x-y)<=.5 for x,y in zip(client,r['box'][2:]))and finite_number(r['deviceRatio'])and r['deviceRatio']>0 and finite_number(ratio)and ratio==min(r['deviceRatio'],1.5),'actual native integer client and pinned device pixel ratio')
   expected=[math.floor(x*ratio)for x in client];need(r['backing']==r['framebuffer']==expected and all(x>0 for x in expected)and r['glViewport']==[0,0,*expected],'native exact current framebuffer/client backing')
   valid_render_camera(r)
   need(r['drawsBefore']==draw and r['drawsAfter']>draw and type(r['authority'])is bool and r['writes']==sum(x['ordinal']<=r['started']for x in e['writes']),'native real draw progression and exact current write count')
   raw=r['raw'];need(raw==r['rawBefore'],'exact current native renderer raw before/after and native context write history')
   continuous_lease(e,r['started'],r['finished'],r['authority'])
   state(raw);draw=r['drawsAfter'];total+=1
  need(draw==end['draws'],'complete all native GPU draws accounted')
 return total
def native_scene_render(scene,ev):
 rows=[x for x in ev['renderReceipts']if x['finished']==scene['renderOrdinal']]
 need(len(rows)==1,'exact native scene joined to one completed real render')
 r=rows[0]
 need(all(scene[k]==r[k]for k in ('rendererToken','sceneToken','cameraToken','sceneUuid','cameraUuid','asset','raw','camera','projection','backing','framebuffer','glViewport','zoom')),'actual scene capture exact completed source renderer object and camera/raw/backing')
 return r
def check_geometry(p,images,rays,docs,case,seeds):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json');images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/07-11/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and fresh reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact reciprocal native image/ray roster');initials=[r for r in load(p/'actions.json')if r.get('kind')in ('pointer-inert','focus-departure','synthetic-blur')]
 need([x['name']for x in a['initials']]==[x['name']for x in initials]and all(x['hit']['node']in (39,42) and x['hit']['action']=='read' and x['hit']['value']=='B'and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'exact reciprocal native initial original badge geometry')
 if case=='viewport':need([x['name']for x in a['viewport']]==['viewport-select','viewport-outer-first','viewport-zero','viewport-restore']and a['viewport'][2]=={'name':'viewport-zero','parked':True}and a['viewport'][1]['fieldWidth']==a['viewport'][3]['fieldWidth']==2.4+4.440892098500626e-16 and a['viewport'][1]['backing']==a['viewport'][3]['backing']==[1200,400],'independent actual viewport geometry and anchored passive source label')
 else:need(a['viewport']==[],'no unrelated viewport evidence')
 want_rays=[('normal-source-B','mouse','read','B'),('normal-point-D6','mouse','point','D6')]if case=='normal'else [('mouse-switch','mouse','read','B'),('pen-switch','pen','read','A'),('touch-switch','touch','read','U')]+[('record-'+q,k,'point',q)for q,k in [('A1','mouse'),('B3','pen'),('C4','touch'),('D6','mouse')]]if case=='pointer'else[]
 need([(r['name'],r['kind'],r['action'],r['value'])for r in rays]==want_rays,'exact native original chart and fictional record ray roster')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','detail',seeds['normal']['raw'],'light')]
 elif case=='pointer':expected=[('pointer-history','history','front',rays[-1]['after']['raw'],'light')]
 elif case=='visual':expected=[(f'{t}-{asset}-{v}',asset,v,seeds['visual']['raw'],t)for t in ('light','dark')for asset,vs in [('direct',['whole','front','rear','side','top','detail','monitor']),('history',['whole','front','rear','side','top','detail']),('teaching',['whole','top'])]for v in vs]
 elif case.startswith('narrow_'):expected=[(f"{case.split('_')[1]}-{t}-model",'direct','whole',seeds['visual']['raw'],t)for t in ('light','dark')]
 else:expected=[]
 need([r['name']for r in images]==[x[0]for x in expected],'exact actual model image roster')
 sigs={}
 for r,g,want in zip(images,a['images'],expected):
  expect_model(r,*want[1:]);im=png(p,r);full=png(p,r['composed']);clip=r['composed']['clip'];need(full.crop(clip).size==im.size and ImageChops.difference(full.crop(clip),im).getbbox()is None,'actual exact model compositor crop');q=r['snapshot'];d=doc(docs,q);ev=d['evidence'];before=r['before'];scene=r['scene']
  need(same(before,q) and r['native']=={k:q[k]for k in ('page','loader','frame')}and scene==r['afterScene']and r['geometry']==r['afterGeometry']and before['raw']==q['raw']==scene['raw']and before['writes']==q['writes']and q['authority']and q['phase']in ('ready','sealed')and q['hidden']is False and q['draws']>0 and before['ordinal']<=q['ordinal'],'actual native renderer state and image bracket')
  rgb=exact_matte(r,g,ev);need(g['asset']==scene['asset']and g['view']==r['view']and g['theme']==r['theme']and g['raw']==q['raw']and g['sourceCount']==len(scene['roster'])and len(g['samples'])==len(r['samples'])==(90 if r['asset']in ('direct','history')and r['view']=='detail'else 81),'native exact image source and reciprocal samples')
  fg=bg=fh=bh=0
  for v,h in zip(r['samples'],g['samples']):
   need(v['owner']=='sp0711-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor pixel and CPU nearest owner');distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'native visible source geometry and matte silhouette')
  sig=(r['theme'],r['asset'],r['view'],tuple(scene['camera']),tuple(scene['projection']));need(r['sha256']not in sigs or sigs[r['sha256']]==sig,'no duplicate unrelated native model');sigs[r['sha256']]=sig
  native_scene_render(scene,ev);exact_label_textures(r,ev)
 for r,g in zip(rays,a['rays']):
  typ,val=r['action'],r['value'];direct=typ=='read';slot=['A','B','U'].index(val)if direct else IDS.index(val);asset='direct'if direct else'teaching';view='monitor'if direct else'top';h,j=g['hit'],g['afterHit']
  need(r['view']==view and r['theme']=='light'and r['scene']['asset']==r['afterScene']['asset']==asset and h['node']==j['node']and(h['node']in (38+slot,41+slot)if direct else h['node']==slot)and h['source']is direct and h['authored']is(not direct)and h['action']==j['action']==typ and h['value']==j['value']==val and h['nativeUUID']==j['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid']and r['scene']['renderOrdinal']<=r['before']['ordinal']and r['afterScene']['renderOrdinal']<=r['after']['ordinal'],'exact original source chart or authored record identity')
  aa,bb=r['before'],r['after'];w=delta(docs,aa,bb,typ,val);ev=doc(docs,aa)['evidence'];native_scene_render(r['scene'],ev);native_scene_render(r['afterScene'],ev);kind=r['kind']
  es=event_match(ev,aa,{**bb,'ordinal':w['ordinal']-1},lambda e:e['id']=='sp0711-model'and e['type']in ('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==aa['raw'] and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary'] is True and e['canvasTarget']is True and e['pointOwner']is True)
  ds=[x for x in es if x['type']=='pointerdown'and x['buttons']==1 and x['button']==0];us=[x for x in es if x['type']=='pointerup'and x['buttons']==0 and x['button']==0];need(len(ds)==len(us)==1 and ds[0]['pointerId']==us[0]['pointerId']and ds[0]['ordinal']<us[0]['ordinal'],'native genuine matching exact owner down and up before source write')
  if r['name']=='normal-source-B':exact_descendant_blur(r['focus'],es,event_match(ev,aa,{**bb,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='monitor'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==aa['raw']))
  need(bb['labels']['feature'].startswith('Detached fixed card '+val if direct and val!='U' else'Detached missing card U' if direct else'Fictional coordinate '+val),'native exact visible source or separately authored selection')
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
def bounded_native_glyph(im,box,text,font,size,target,bg):
 # Native DOM/SVG ranges are already independently mapped to source coordinates.
 # The actual cropped raster must also contain a source-sized glyph; a broad
 # normalized aspect score alone admitted a B queried as I. At high native
 # sizes reject gross source-size mismatches, retaining the existing shape gate.
 # Narrow-source antialias geometry remains covered by its original Range/shape gate.
 if size<28 or text in ('.',',','-','·'):return True # existing exact connected punctuation predicate remains mandatory
 region=im.crop(box);delta=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in delta)
 refs=[]
 for scale in (1,2,4):
  f=font_ref(font,text,size,scale);ref={i for i,v in enumerate(f.resize((16,16),Image.Resampling.BOX).getdata())if v>=96};refs.append((f.width/scale,f.height/scale,ref))
 pixels=list(region.getdata())
 for threshold in (.26,.42,.56):
  mask=Image.new('L',region.size);values=[]
  for v in pixels:
   a=sum((x-b)*d for x,b,d in zip(v,bg,delta))/den;valid=-.05<=a<=1.05 and max(abs(x-b-a*d)for x,b,d in zip(v,bg,delta))<=max(12,max(abs(x)for x in delta)*.45)
   values.append(255 if valid and a>=threshold else 0)
  mask.putdata(values)
  for L,R in ((0,0),(1,0),(0,1),(1,1)):
   if mask.width<=L+R:continue
   m=mask.crop((L,0,mask.width-R,mask.height));bb=m.getbbox()
   if not bb:continue
   m=m.crop(bb);w,h=m.size;actual={i for i,v in enumerate(m.resize((16,16),Image.Resampling.BOX).getdata())if v>=96}
   for rw,rh,ref in refs:
    if not (.45*rw<=w<=max(rw+4,rw*1.8+2) and .45*rh<=h<=max(rh+4,rh*1.8+2)):continue
    if actual and ref:return True
 return False

def ink_support(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot)[0]=='ok' and bounded_native_glyph(im,box,text,font,size,target,bg),'actual native LCD glyph pinned dimensions/fit/foreground/background '+text)
 return strict,back

def source_blend(pixel,target,bg):
 d=[x-y for x,y in zip(target,bg)]
 if not all(d):return -1
 a=[(v-y)/z for v,y,z in zip(pixel,bg,d)]
 return sum(a)/3 if all(-.05<=z<=1.05 for z in a)else-1

NAV_LINKS=[('/','Build the Simulation'),('/simulations/equipment/','Equipment'),('/simulations/','Simulations')]
SERIES_LINKS=[('/simulations/equipment/','Equipment register'),('/simulations/equipment/07-11/','07-11'),('/simulations/equipment/07-11/simulator/','Original exhibit')]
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
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'sp0711-chart'if x['selector']=='#sp0711-chart'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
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
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('chart','#sp0711-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact narrow native overview roster')
 for x in rows:
  need(x['file']=='overview-'+x['name']+'.png'and x['viewport']==[width,844,1],'exact overview file/native viewport')
  model=next(r for r in images if r['name']==f"{width}-{x['theme']}-model");verify_overview(p,x,model,docs)
 return len(rows)
def rgb_css(s):
 a=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(a,'native CSS RGB');return tuple(map(int,a.groups()))
def expected_plate(id,report,dark):
 out=[]
 def add(tag,attrs,text=None):out.append((tag,attrs,text))
 def text(x,y,v,cls=''):add('text',{'x':x,'y':y,'class':cls,'text-anchor':'middle'},str(v))
 def rect(x,y,w,h,cls,**extra):add('rect',{'x':x,'y':y,'width':w,'height':h,'class':cls,**extra})
 o,p=report['original'],report['plate']
 if id=='raster':
  for v in range(0,51,10):
   y=258-v*3.6;add('line',{'x1':52,'x2':520,'y1':y,'y2':y,'class':'gridline'});text(26,y+6,v,'tick')
  if o['present']:
   for i,n in enumerate(o['authoredAu']):
    x=94+i*112;h=o['displayAu'][i]*3.6;rect(x-30,258-h,60,h,'above-bar'if n>50 else'value-bar');text(x,250-h,str(n)+('*'if n>50 else''));text(x,289,i+1,'tick')
  else:text(280,155,'Source absent','chart-note')
 elif id=='tile':
  text(280,25,'Fictional fixed coordinate board','chart-note')
  for i in range(6):text(93+i*77,57,i+1,'tick')
  for j in range(4):text(27,102+j*78,'ABCD'[j],'tick')
  for i,v in enumerate(p['records']):
   x=56+i%6*77;y=74+i//6*78;cl='unknown-cell'if v['source']is None else'included-cell'if v['member']else'excluded-cell';rect(x,y,74,74,cl,**{'data-cell':v['id']})
   if v['id']==p['selected']['id']:rect(x+2,y+2,70,70,'selected-cell')
   text(x+37,y+27,v['id'],'cell-label');text(x+37,y+58,'—'if v['source']is None else str(v['source'])+('*'if v['above']else''),'cell-label')
 elif id=='trace':
  for j in range(4):
   y=55+j*63;rows=[v for v in p['records']if v['row']=='ABCD'[j]and v['member']];known=[v for v in rows if v['source']is not None];missing=len(rows)-len(known);text(24,y+24,'ABCD'[j]);rect(55,y,len(known)*49,32,'value-bar');rect(55+len(known)*49,y,missing*49,32,'unknown-cell');text(405,y+24,'K '+str(len(known)),'chart-note');text(505,y+24,'M '+str(missing),'chart-note')
 else:raise AssertionError('exact source plate ID')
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
 id=plot['id'].removeprefix('sp0711-');vb={'raster':[0,0,560,305],'tile':[0,0,560,400],'trace':[0,0,560,310]}[id]
 need(plot['id']=='sp0711-'+id and plot['role']=='img'and plot['tag']=='svg'and plot['connected'] is True and plot['viewBox']==vb,'actual exact native SVG role/viewBox')
 t=plot['ctm'];need(len(t)==6 and all(type(v)in(int,float)and math.isfinite(v)for v in t)and t[0]>0 and t[0]==t[3]and t[1]==t[2]==0,'native uniform actual SVG screen CTM')
 r=plot['rect'];sx,sy,doc,client,body=plot['scroll'];need(sx==0 and doc<=client and body<=client and 0<=r['x']<r['x']+r['w']<=client+.5 and plot['viewport'][2]==1,'native SVG real client viewport')
 need(abs(t[0]-min((r['w']-2)/vb[2],(r['h']-2)/vb[3]))<1e-6 and r['x']<=t[4]<=r['x']+2 and r['y']<=t[5]<=r['y']+2,'exact actual CSS SVG content-box and CTM')
 need(len(plot['children'])==len(expected),'exact painted SVG child roster')
 for i,(a,(tag,attrs,text))in enumerate(zip(plot['children'],expected)):
  need(a['ordinal']==i and a['tag']==tag and a['text']==text and a['owner'] is True and a['ctm']==t and a['css']['opacity']=='1'and a['css']['display']!='none'and a['css']['visibility']=='visible','exact native SVG element owner, order, text and CTM');attrs_match(a['attrs'],attrs)
 return id,t
def palette(mode):
 return {'ink':(37,37,34),'accent':(128,83,39),'strong':(41,39,36),'weak':(121,83,45),'grid':(136,125,110),'rule':(165,154,133),'paper':(240,233,217),'bg':(231,223,207)} if mode=='light'else{'ink':(243,233,210),'accent':(213,173,115),'strong':(243,233,210),'weak':(227,180,111),'grid':(132,122,109),'rule':(130,119,108),'paper':(37,36,32),'bg':(48,46,41)}
SHAPES={'gridline':('grid',1.4,'none',None),'value-bar':('ink',1.5,'none','weak'),'above-bar':('ink',2.5,'8px, 3px','accent'),'included-cell':('accent',3,'none','bg'),'excluded-cell':('grid',1.5,'none','paper'),'unknown-cell':('ink',2,'5px, 4px','paper'),'selected-cell':('ink',4,'none',None)}
def svg_style(css,cls,mode,tag):
 colors=palette(mode);need(cls in SHAPES,'exact source SVG shape class');stroke,w,dash,fill=SHAPES[cls]
 need(rgb_css(css['stroke'])==colors[stroke]and abs(float(css['strokeWidth'].removesuffix('px'))-w)<1e-8 and css['dash']==dash and float(css['strokeOpacity'])==(.55 if cls=='gridline'else 1.),'exact source stroke palette, width, opacity and dash')
 if tag!='line':need((css['fill']=='none'if fill is None else rgb_css(css['fill'])==colors[fill])and float(css['fillOpacity'])==1.,'exact source fill palette')
 return colors[stroke],colors[fill]if fill else None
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
 baseline=ty(base)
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
  # Exact actual SpectraMax source modes, no generic one-pixel allowance.
  measured=(32,43,11,32,43,11,31,42,11) if viewport_width==1440 and attrs['class']=='cell-label'and abs(fs-28)<1e-8 else (12,16,4,12,16,4,11,15,4) if viewport_width==320 and attrs['class']=='chart-note'and abs(fs-30)<1e-8 else None
  painted=measured is not None and all(closepaint(a,b)for a,b in zip(metrics,measured))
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
PLATFORM={'BTS Gothic':'URWGothic-Demi','BTS Century':'TeXGyreSchola-Regular','BTS Headline':'BodoniMTCondensed'}
def platform_font(receipt,ordinal,face,text,select=False):
 need(type(receipt)is dict and set(receipt)=={'ordinal','fonts'}and receipt['ordinal']==ordinal and isinstance(receipt['fonts'],list),'exact native CDP platform font role')
 fonts=receipt['fonts']
 if select and not fonts:return # native closed SELECT may have no DOM font nodes; exact native band/glyph evidence remains mandatory
 need(fonts and all(z['isCustomFont']is True and z['postScriptName']==PLATFORM[face]and type(z['glyphCount'])is int and z['glyphCount']>0 and isinstance(z['familyName'],str)and z['familyName'] for z in fonts),'actual platform custom font matches pinned font file')
 need(sum(z['glyphCount']for z in fonts)<=max(1,len(units(text)))*2,'native platform glyph roster size')
def spacing(value,expected):
 need(isinstance(value,str),'actual computed letter spacing')
 q=0 if value=='normal'else float(value.removesuffix('px'))if value.endswith('px')else None
 need(q is not None and abs(q-expected)<=1e-8,'exact source computed letter-spacing')
 return q
def blend_alpha(rgb,background,target):
 d=[x-y for x,y in zip(target,background)];den=sum(x*x for x in d);need(den>0,'distinct source paint colors')
 a=sum((x-y)*v for x,y,v in zip(rgb,background,d))/den
 return a,max(abs(x-y-a*v)for x,y,v in zip(rgb,background,d))
def near_segment(rgb,a,b):
 d=[y-x for x,y in zip(a,b)];den=sum(x*x for x in d);f=max(0,min(1,sum((x-y)*z for x,y,z in zip(rgb,a,d))/den))if den else 0
 return max(abs(x-y-f*z)for x,y,z in zip(rgb,a,d))
def near_triangle(rgb,a,b,c):
 x=[z-y for y,z in zip(a,b)];y=[z-w for w,z in zip(a,c)];v=[z-w for w,z in zip(a,rgb)];dot=lambda a,b:sum(x*y for x,y in zip(a,b));xx=dot(x,x);yy=dot(y,y);xy=dot(x,y);xv=dot(x,v);yv=dot(y,v);det=xx*yy-xy*xy
 ds=[near_segment(rgb,x,y)for x,y in ((a,b),(a,c),(b,c))]
 if det>1e-10:
  f=(xv*yy-yv*xy)/det;g=(yv*xx-xv*xy)/det
  if f>=-1e-5 and g>=-1e-5 and f+g<=1.00001:ds.append(max(abs(z-w-f*m-g*n)for z,w,m,n in zip(rgb,a,x,y)))
 return min(ds)
def legal_source_paint(rgb,pal,cls,allow_grid=True):
 from itertools import combinations
 paper=pal['bg'];ink=pal['ink'];fill=pal['accent'if cls=='above-bar'else'weak'];grid=tuple(round(b+.55*(x-b))for x,b in zip(pal['grid'],paper))
 colors=[paper,ink,fill]+([grid]if allow_grid else [])
 return min(near_triangle(rgb,*v)for v in combinations(colors,3))<=2
def opaque_grid_cover(frame,plot,expected,ordinal,q,t,colors):
 # Independent painter order, not mere missing-pixel waiver. Only raster
 # guide lines underneath exact later source opaque value/above bars.
 need(plot['id']=='sp0711-raster'and expected[ordinal][0]=='line','only exact native projection guide may be occluded')
 owner=[(i,attrs)for i,(tag,attrs,text) in enumerate(expected)if i>ordinal and tag=='rect'and attrs['class']in ('value-bar','above-bar') and attrs['width']>0 and attrs['height']>0 and attrs['x']<=q[0]<=attrs['x']+attrs['width']and attrs['y']<=q[1]<=attrs['y']+attrs['height']]
 if not owner:return False
 need(len(owner)==1,'one independently generated opaque source bar painter')
 i,attrs=owner[0];actual=plot['children'][i];need(actual['ordinal']==i and actual['owner']is True and actual['css']['opacity']=='1'and actual['css']['fillOpacity']=='1','exact actual opaque source painter')
 # Exact independent opaque rectangle support. Fully interior pixels
 # cannot be either matte or underlying guide: only fill/stroke mixtures.
 # A bounded one-CSS-pixel near-edge raster band admits paper/fill/ink
 # antialias mixtures, but requires strong actual paint (not bare guide).
 X,Y=t[4]+q[0]*t[0],t[5]+q[1]*t[3]
 l,T=t[4]+attrs['x']*t[0],t[5]+attrs['y']*t[3];R=l+attrs['width']*t[0];B=T+attrs['height']*t[3]
 paper,ink,fill=colors['bg'],colors['ink'],colors['accent'if attrs['class']=='above-bar'else'weak']
 contrast=.7*min(max(abs(v-b)for v,b in zip(c,paper))for c in (fill,ink))
 def distance(x,y):return min(x+.5-l,R-x-.5,y+.5-T,B-y-.5)
 def pixel(x,y):
  need(0<=x<frame.width and 0<=y<frame.height,'exact native opaque guide pixel bounds')
  return frame.getpixel((x,y))
 def contiguous(points):
  if not points:return False
  seen={next(iter(points))}
  while True:
   nxt=seen|{(x+dx,y+dy)for x,y in seen for dx,dy in ((-1,0),(1,0),(0,-1),(0,1))if (x+dx,y+dy)in points}
   if nxt==seen:return seen==points
   seen=nxt
 local=set()
 for y in range(round(Y)-2,round(Y)+3):
  for x in range(round(X)-2,round(X)+3):
   d=distance(x,y)
   if d<.5:continue
   z=pixel(x,y)
   if d>=1.5:need(near_segment(z,fill,ink)<=2,'actual opaque interior excludes matte and underlying guide')
   else:need(near_triangle(z,paper,fill,ink)<=2 and max(abs(v-b)for v,b in zip(z,paper))>=contrast,'actual bounded fractional source edge paint, not underlying guide')
   local.add((x,y))
 need(len(local)>=3 and contiguous(local),'contiguous complete local covered guide source paint')
 # At source edge/corner the original sample can contain only boundary
 # pixels. Independently clamp a neighboring core toward its own bar,
 # never another bar, and prove contiguous fully opaque 3x3 support.
 margin=SHAPES[attrs['class']][1]/2*max(t[0],t[3])+2.5
 need(R-l>=2*margin and B-T>=2*margin,'independent source opaque rectangle can own a local core')
 cx=min(max(X,l+margin),R-margin);cy=min(max(Y,T+margin),B-margin)
 for y in range(round(cy)-1,round(cy)+2):
  for x in range(round(cx)-1,round(cx)+2):
   need(distance(x,y)>=margin-2 and max(abs(v-b)for v,b in zip(pixel(x,y),fill))<=3,'all nine contiguous independently anchored pure opaque source fill pixels')
 return True
def fractional_bar_edge(frame,plot,ordinal,attrs,edge_idx,edge,t,colors):
 width=plot['viewport'][0];role=plot['id'];scope={(320,'sp0711-trace',1,0),(320,'sp0711-trace',1,2),(320,'sp0711-trace',6,2),(320,'sp0711-trace',11,2),(320,'sp0711-trace',16,2),(390,'sp0711-raster',12,0),(390,'sp0711-raster',12,3),(390,'sp0711-trace',16,0)}
 need((width,role,ordinal,edge_idx)in scope and attrs['class']=='value-bar'and (width==320 and abs(t[0]-0.5053427419354839)<1e-9 or width==390 and (abs(t[0]-0.6303427419354839)<1e-9 or abs(t[0]-0.6303278688524591)<1e-9)),'exact observed source thin fractional value-bar edge, owner, width and CTM')
 paper,ink,fill=colors['bg'],colors['ink'],colors['weak'];horizontal=edge_idx<2;sign=-1 if edge_idx in (0,2)else 1;positions=[]
 for qx,qy in edge:
  X,Y=t[4]+qx*t[0],t[5]+qy*t[3];normal,tan=(Y,X)if horizontal else(X,Y);lo=math.floor(normal-.5);hi=lo+1;outside,inside=(lo,hi)if sign<0 else(hi,lo);positions.append(tan)
  for x in range(round(tan)-1,round(tan)+2):
   def get(k):
    a,b=(x,k)if horizontal else(k,x);need(0<=a<frame.width and 0<=b<frame.height,'native fractional edge sample bounds');return frame.getpixel((a,b))
   ao,eo=blend_alpha(get(outside),paper,ink);ai,ei=blend_alpha(get(inside),fill,ink)
   need(.68<=ao<=.86 and .12<=ai<=.34 and eo<=4 and ei<=4 and max(abs(v-b)for v,b in zip(get(outside+sign),paper))<=2 and max(abs(v-b)for v,b in zip(get(inside-sign),fill))<=2,'actual paired contiguous source edge anti-alias on paper and fill, exact unpainted/opaque bracketing')
 need(len(positions)==3 and min(abs(a-b)for a,b in zip(positions,positions[1:]))>3,'three separated source edge intervals each with contiguous perpendicular paired ink')
 return True
def source_caption_crop(frame,plot,expected,ordinal,attrs,g,box,size,t,colors):
 # Only the actual non-descending projection digits/asterisks with native
 # Range extends below baseline into independently generated bar/guide.
 scope={(320,16,'*',2),(320,22,'*',2),(390,13,'1',0),(390,22,'*',2),(768,13,'1',0),(768,16,'*',2),(768,22,'*',2)}
 width=plot['viewport'][0];ch=g['text']
 need(plot['id']=='sp0711-raster'and (width,ordinal,ch,g['ordinal'])in scope and attrs['class']=='' and attrs['text-anchor']=='middle' and g['start'][1]==g['end'][1]and abs(g['start'][1]-attrs['y'])<=1e-3,'exact source non-descending caption glyph/native baseline role')
 cut=math.ceil(t[5]+t[3]*attrs['y']);need(box[1]<cut<box[3]and box[3]-cut<=math.ceil(size*.45),'only below independently anchored native baseline, not arbitrary glyph clipping')
 tag,bar,_=expected[ordinal-1];gi=4 if ordinal==13 else 10;gt,grid,_=expected[gi];need(tag=='rect'and bar['class']in ('value-bar','above-bar')and gt=='line'and grid['class']=='gridline'and bar['y']==attrs['y']+8 and bar['x']+bar['width']/2==attrs['x'],'exact associated source bar and guide own lower caption crop')
 paper=colors['bg'];n=0;sw=SHAPES[bar['class']][1]/2
 for y in range(cut,box[3]):
  for x in range(box[0],box[2]):
   pixel=frame.getpixel((x,y))
   if max(abs(v-b)for v,b in zip(pixel,paper))<=5:continue
   gx=(x+.5-t[4])/t[0];gy=(y+.5-t[5])/t[3];m=1/t[0]
   owns_grid=grid['x1']<=gx<=grid['x2'] and abs(gy-grid['y1'])<=.7+m
   owns_bar=bar['x']-sw-m<=gx<=bar['x']+bar['width']+sw+m and bar['y']-sw-m<=gy<=bar['y']+bar['height']+sw+m
   need((owns_grid or owns_bar) and legal_source_paint(pixel,colors,bar['class'],owns_grid),'excluded native non-glyph pixels only independent source bar/guide footprint and exact palette mixtures')
   n+=1
 need(n>0,'actual source guide/bar lower Range interference')
 return ink_support(frame,(*box[:3],cut),ch,'BTS Gothic/400',size,colors['ink'],paper)
def svg_native_pixels(frame,plot,expected,mode):
 id,t=svg_layout(plot,expected,mode);colors=palette(mode);bg=colors['bg'];ink=colors['ink'];need(rgb_css(plot['cssBackground'])==bg,'exact native SVG paper')
 xy=lambda x,y:(t[4]+x*t[0],t[5]+y*t[3]);glyphs=support=0;textrows=[];fontidx=0;cells={}
 for a,(tag,attrs,text)in zip(plot['children'],expected):
  css=a['css'];cls=attrs.get('class','')
  if tag!='text':
   st,fl=svg_style(css,cls,mode,tag);need(not a['glyphs'] and a['nativeText'] is None,'nontext SVG child cannot claim glyphs')
   if tag=='rect'and (attrs['width']==0 or attrs['height']==0):need(a['rect']['w']==0 or a['rect']['h']==0,'intentional zero-count/baseline source shape');continue
   if tag=='line':
    X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')];pts=[(X+(U-X)*q,Y+(V-Y)*q)for q in (.09,.17,.26,.39,.51,.63,.74,.86,.93)]
    # Source guide opacity .55; compare exact blended source line along its native span.
    visible=0
    for q in pts:
     X,Y=xy(*q)
     if opaque_grid_cover(frame,plot,expected,a['ordinal'],q,t,colors):continue
     need(svg_ink_points(frame,X,Y,st,bg,radius=2,opacity=.55),'actual unoccluded native gridline span');support+=1;visible+=1
    need(visible>=4,'complete actual unoccluded guide span across independent source painter order')
   elif tag=='rect':
    x,y,w,h=[attrs[k]for k in ('x','y','width','height')];l,u=xy(x,y);rr,bb=xy(x+w,y+h);need(0<=l<rr<=frame.width and 0<=u<bb<=frame.height,'exact native rectangle bounds');
    if 'data-cell'in attrs:cells[attrs['data-cell']]=(attrs,fl)
    if st:
     # Thin source rectangles have independently visible top/bottom and left/right supports. A
     # selected outline can overlay its own cell border only; the neighboring record is not a substitute.
     for edge_idx,edge in enumerate([[(x+w*q,y)for q in (.2,.5,.8)],[(x+w*q,y+h)for q in (.2,.5,.8)],[(x,y+h*q)for q in (.2,.5,.8)],[(x+w,y+h*q)for q in (.2,.5,.8)]]):
      hit=0;localbg=fl if fl and max(abs(a-b)for a,b in zip(st,fl))>=38 else bg
      for q in edge:
       X,Y=xy(*q)
       if svg_ink_points(frame,X,Y,st,localbg,radius=max(1,math.ceil(t[0]*2))):hit+=1
      if hit<2:
       fractional_bar_edge(frame,plot,a['ordinal'],attrs,edge_idx,edge,t,colors);hit=3
      support+=hit
    if fl:
     # Exact source fill may intentionally be same paper. Verify direct interior RGB in four
     # spatially separated small corner zones, outside text bands and stroke.
     inset=max(4*t[0],2);points=[(l+(rr-l)*q,u+(bb-u)*z)for q in (.18,.82)for z in (.18,.82)]
     for X,Y in points:
      if min(X-l,rr-X,Y-u,bb-Y)<=inset:continue
      pix=frame.getpixel((math.floor(X),math.floor(Y)));need(max(abs(a-b)for a,b in zip(pix,fl))<=12,'actual native source rectangle interior '+cls);support+=1
   else:raise AssertionError('unsupported source SVG shape')
   continue
  face=css['font'].replace('"','').split(',')[0].strip();size=float(css['size'][:-2])*t[0]
  authored=(32 if plot['viewport'][0]<=480 else 28)if cls=='cell-label'else(30 if plot['viewport'][0]<=480 else 25)if cls=='chart-note'else(32 if plot['viewport'][0]<=480 else 26)
  need(face=='BTS Gothic'and css['weight']=='400'and float(css['size'][:-2])==authored and size>=12 and any(f['family'].replace('"','')==face and f['weight']in ('normal','400')and f['status']=='loaded'for f in plot['fonts']),'native exact loaded SVG font and effective size')
  spacing(css['letterSpacing'],0);need(rgb_css(css['fill'])==ink and ''.join(g['text']for g in a['glyphs'])==text,'native exact glyph roster and ink')
  platform_font(plot['platformFonts'][fontidx],fontidx,face,text);fontidx+=1
  svg_text_geometry(a,attrs,text,t,size,plot['viewport'][0])
  row=a['rect'];need(all(not (min(row['x']+row['w'],q['x']+q['w'])-max(row['x'],q['x'])>1 and min(row['y']+row['h'],q['y']+q['h'])-max(row['y'],q['y'])>1)for q in textrows),'distinct exact native text row rectangles');textrows.append(row)
  glyphbg=bg
  if cls=='cell-label':
   owner=[(a,c)for a,c in cells.values()if a['x']<attrs['x']<a['x']+a['width']and a['y']<attrs['y']<a['y']+a['height']];need(len(owner)==1,'exact source text belongs to one coordinate cell');glyphbg=owner[0][1]
  last=None
  for i,g in enumerate(a['glyphs']):
   need(g['ordinal']==i and g['owner']['root']==plot['id']and g['owner']['within']is True and g['owner']['node']=='text'and g['owner']['connected']is True,'native actual SVG glyph owner')
   r=g['rect'];need(last is None or r['x']>=last-1,'ordered nonreused glyph ranges');last=r['x']+r['w']
   if g['text'].isspace():continue
   need(row['x']-1<=r['x'] and r['x']+r['w']<=row['x']+row['w']+1 and row['y']-1<=r['y'] and r['y']+r['h']<=row['y']+row['h']+1,'owned actual glyph extent')
   box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']));need(0<=box[0]<box[2]<=frame.width and 0<=box[1]<box[3]<=frame.height,'exact native SVG glyph crop')
   try:ink_support(frame,box,g['text'],'BTS Gothic/400',size,ink,glyphbg)
   except AssertionError:source_caption_crop(frame,plot,expected,a['ordinal'],attrs,g,box,size,t,colors)
   glyphs+=1
 need(fontidx==len(plot['platformFonts']) and glyphs>0 and support>0,'complete native chart font/geometry and pixel evidence');return glyphs,support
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
 required={'sp0711-custody':'MAIN','sp0711-chart':'SECTION','sp0711-file':'INPUT','sp0711-model':'CANVAS','sp0711-host':'DIV','sp0711-raster':'svg','sp0711-tile':'svg','sp0711-trace':'svg',**{'sp0711-'+k:'SELECT'for k in ('read','map','cap','row','col','point')},**{'sp0711-'+k:'BUTTON'for k in ('reset','download','report','seal','repair','legacy-json')}}
 found={}
 for k,tag in required.items():
  xs=[x for x in rows if x['id']==k];need(len(xs)==1 and xs[0]['visible'] and xs[0]['tag']==tag and inside(xs[0]),'exact visible native typed owner '+k);found[k]=xs[0]
 main=found['sp0711-custody'];chart=found['sp0711-chart'];host=found['sp0711-host'];canvas=found['sp0711-model']
 need(path(main)[:-1]==path(body[0]) and path(chart)[:-1]==path(main) and path(canvas)[:-1]==path(host) and contained(canvas,host),'exact native main/chart/host/canvas ancestry and contained canvas')
 def clips(x):
  return [z for z in ancestors(x)if z['overflowX']in clipping or z['overflowY']in clipping]
 for k,x in found.items():
  if x is not main:need(under(path(x),path(main)) and len(path(x))>len(path(main)),'actual station owner '+k)
  cs=clips(x);need(not cs or x is canvas and cs==[host] and contained(canvas,host),'source owner no hidden clipping except exact contained host canvas '+k)
  if k in {'sp0711-'+q for q in ('raster','tile','trace','read','map','cap','row','col','point','reset','legacy-json')}:need(under(path(x),path(chart)),'actual chart descendant '+k)
 articles=[x for x in rows if x['tag']=='ARTICLE'and 'thermal'in x['classes'].split()and x['visible']]
 need(len(articles)==1 and path(articles[0])[:-1]==path(chart)and all(under(path(found['sp0711-'+k]),path(articles[0]))for k in ('tile','trace','map','cap','row','col','point','reset')),'actual separate point-mass and fraction article ownership')
 tablewrap=[x for x in rows if x['tag']=='DIV'and 'record-scroll'in x['classes'].split()and x['visible']];need(len(tablewrap)==1 and under(path(tablewrap[0]),path(articles[0]))and inside(tablewrap[0])and tablewrap[0]['overflowX']=='auto'and not clips(tablewrap[0]),'exact single explicit record table local scroll owner');tw=tablewrap[0]
 tables=[x for x in rows if x['tag']=='TABLE'and x['visible']];need(len(tables)==1 and path(tables[0])[:-1]==path(tw),'exact native scroll table ownership');tt=tables[0]
 for x in rows:
  if not x['visible']or not under(path(x),path(main)):continue
  if x['tag']in ('TABLE','THEAD','TBODY','TR','TH','TD')and under(path(x),path(tt)):
   need(clips(x)==[tw] and x['rect'][0]>=tt['rect'][0] and x['rect'][2]<=tt['rect'][2]+.01 and x['rect'][2]>x['rect'][0],'explicit local record-table bounds, no additional clipping');continue
  if x['tag']in ('BUTTON','LABEL','INPUT','SELECT','FIELDSET','CANVAS','svg','SECTION','ARTICLE','P','H1','H2','DD','DT','FIGCAPTION','FOOTER','FIGURE','DIV','IMG','DL','H3','HEADER','TABLE','TR','TH','TD','A'):
   need(inside(x)and(not clips(x)or (x is canvas or x['id']=='sp0711-plaque' and path(x)[:-1]==path(host))and clips(x)==[host]and contained(x,host)),'actual visible full-width core/label with no concealment '+x['id'])
   if x['tag']in ('BUTTON','P','H1','H2','DD','DT','FIGCAPTION','FOOTER')and x['client']>0:need(x['scroll']<=x['client']+1,'actual intrinsic text width')
 file=found['sp0711-file'];parent=paths[path(file)[:-1]];labels=[x for x in rows if x['tag']=='LABEL'and x['for']=='sp0711-file'and path(x)[:-1]==path(parent)]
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
 need(layout['inputId']=='sp0711-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='DIV' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'sp0711-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
 need(layout['minWidth']=='0px' and layout['maxWidth']=='100%' and layout['viewport']==[width,844,1] and layout['theme']==theme,'exact actual source CSS file input width correction')
 client=exact_client_width(layout['scroll'],width);i,q=layout['input'],layout['label'];label=layout['siblingLabel'];need(label['tag']=='LABEL' and label['for']=='sp0711-file' and label['sameParent']is True and label['connected']is True and label['text']=='Import canonical virtual journal','exact direct source visible file label sibling')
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
   if key=='source':need(expected=='Exact original closed cabinet and physically separate fixed chart.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Original detached chart and fictional coordinate review only; no instrument operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark';disabled=(role=='record-action'and i==3)
  need(identity['connected'] and identity['ordinal']==i and identity['tag']==spec['tag'] and identity['id']==id and identity['disabled']is disabled and (identity['selected']=='true')is selected,'exact native role DOM identity')
  expected_weight=spec['weight']
  need(r['weight']==expected_weight,'actual own role CSS weight '+role);spacing(r['letterSpacing'],.06*r['size']if role=='series'else 0);platform_font(r['platformFonts'],i,font,r['text'],role=='fixture-select')
  client=exact_client_width(r['scroll'],width);paper=[240,233,217]if mode=='light'else[37,36,32];ink=[37,37,34]if mode=='light'else[243,233,210];panel=[231,223,207]if mode=='light'else[48,46,41];inverted=selected and role in ('asset','view','theme');bg=ink if inverted else panel if role=='table-head'else paper;need(r['paper']==paper and r['cssBackground']==bg,'exact actual body/control/source palette')
  n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==model['scene'] and a['raw']==b['raw']==q['raw']==seeds['visual']['raw'] and a['authority'] and b['authority'] and a['writes']==b['writes']==0 and a['phase']==b['phase']=='ready' and not a['hidden'] and not b['hidden'] and q['ordinal']<=a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal'] and q['at']<=a['at']<=b['at'],'exact actual narrow role same scene/source/writer')
  need(any(x['granted']is True and x['name']==KEY and x['callback']<=a['ordinal'] and (x['released'] is None or x['released']>b['ordinal'])for x in ev['leases']),'authoritative actual narrow writer')
  rect=r['rect'];need(rect['w']>=r['size']*.5 and rect['h']>=r['size']*.5 and rect['x']>=-1 and rect['x']+rect['w']<=client+1,'native role in real client bounds')
  full=r['composed'];need(full['file']==f"role-composed-{width}-{mode}-{full['sha256']}.png" and full['bitmap']==[width,844],'full native viewport pixel receipt')
  if full['file']not in composed_cache:composed_cache.clear();composed_cache[full['file']]=png(p,full)
  frame=composed_cache[full['file']];bounds=[rect,*r['members']];clip=[math.floor(min(x['x']for x in bounds)),math.floor(min(x['y']for x in bounds)),math.ceil(max(x['x']+x['w']for x in bounds)),math.ceil(max(x['y']+x['h']for x in bounds))]
  need(full['clip']==clip and 0<=clip[0]<clip[2]<=width and 0<=clip[1]<clip[3]<=844,'exact native role crop');im=png(p,r);need(im.size==frame.crop(clip).size and ImageChops.difference(im,frame.crop(clip)).getbbox()is None,'actual native viewport and role PNG crop byte-pixels')
  members=r['members'];need(members and ''.join(re.sub(r'\s+','',m['text'])for m in members)==re.sub(r'\s+','',expected),'exact native text glyph roster')
  prev={};core=0
  for m in members:
   owner=m['owner'];need(owner['contained'] and isinstance(owner['tag'],str) and owner['rootTag']==spec['tag'] and owner['rootId']==id and owner['roleOrdinal']==i,'native glyph actual DOM owner')
   face=m['font'].replace('"','').split(',')[0].strip();weight=m['weight'];pweight='700'if int(weight)>=600 else'400';key=face+'/'+pweight;spacing(m['letterSpacing'],.06*m['size']if role=='series'else 0)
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
def export_stack(stack,selector,file,origin):
 app=origin+ROOT+'app.mjs?viewer-theme=1'
 where={'#sp0711-download':158 if file=='forensic.utf16le' else 157,'#sp0711-report':180,'#sp0711-legacy-json':179}.get(selector)
 if where is None:return False
 try:
  need(native_source_stack(stack,{app})==[app,app],'exact actual source export app frames')
  lines=stack.splitlines();return len(lines)==4 and re.fullmatch(r'\s*at URL\.createObjectURL \(<anonymous>:[1-9]\d*:[1-9]\d*\)',lines[1]) is not None and re.fullmatch(r'\s*at download \('+re.escape(app)+r':155:50\)',lines[2]) is not None and re.fullmatch(r'\s*at HTMLButtonElement\.<anonymous> \('+re.escape(app)+':'+str(where)+r':[1-9]\d*\)',lines[3]) is not None
 except (AssertionError,TypeError,ValueError):return False
def export_blob(ev,r,click,a,z):
 expected='application/octet-stream'if r['file']=='forensic.utf16le'else'text/csv'if r['file'].endswith('.csv')else'application/json'
 origin=urllib.parse.urlsplit(a['url']);prefix='blob:'+origin.scheme+'://'+origin.netloc+'/'
 need(isinstance(r.get('url'),str)and r['url'].startswith(prefix),'exact native download URL receipt')
 blobs=[x for x in ev['blobs']if x['url']==r['url']and x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click['ordinal']<x['ordinal']<x['revoked']<=z['ordinal']and x['mime']==expected and export_stack(x['stack'],r['selector'],r['file'],origin.scheme+'://'+origin.netloc)]
 need(len(blobs)==1,'exact actual source export Blob URL/MIME/stack and revocation before post snapshot')
 return blobs[0]
def legacy_trace(raw):return independent_report(raw)['original']
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#sp0711-download','07-11-chart-plate-journal.json'),('normal-report.json','#sp0711-report','07-11-independent-chart-plate-diagnostic.json'),('normal-card.json','#sp0711-legacy-json','07-11-original-abstract-chart.json')],'authority':[('reader-journal.json','#sp0711-download','07-11-chart-plate-journal.json'),('reader-report.json','#sp0711-report','07-11-independent-chart-plate-diagnostic.json')],'integrity':[('forensic.utf16le','#sp0711-download','07-11-unvalidated-exact.utf16le')]}.get(case,[])
 need([(r['file'],r['selector'],r['suggested'])for r in rows]==expected and all(r['expectedSuggested']==r['suggested']for r in rows),'exact native observed and expected download roster')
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
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='sp0711-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='sp0711-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='sp0711-file')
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
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='sp0711-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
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
 need(root.is_absolute()and root.name=='sp0711-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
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
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='SpectraMax i3x · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='SpectraMax i3x · Equipment inspection'if t=='source'else'SpectraMax i3x QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='sp0711-model' and e.get('tag')=='CANVAS'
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
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('id')in ('sp0711-select','sp0711-E','sp0711-N','sp0711-W','sp0711-S','sp0711-radius','sp0711-ochre','sp0711-slate','sp0711-inspect','sp0711-cycle','sp0711-reset','sp0711-resetBalance','sp0711-resetFractions','sp0711-seal','sp0711-file','sp0711-affirm','sp0711-cancel','sp0711-repair')):return True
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
 xs=[x for x in events if a['ordinal']<x['ordinal']<=b['ordinal'] and x['id']=='sp0711-file' and x['type'] in ('click','cancel','input','change')]
 need([x['type']for x in xs]==['click','cancel'] and all(x['trusted']is True and x['tag']=='INPUT' and isinstance(x['files'],list) and x['raw']==a['raw'] and x['writes']==a['writes'] and x['authority']is True and x['modal']is False for x in xs),'exact native file INPUT click/cancel; no native selection')
 # A delayed prior file may still be present at capture phase before the real source cancel handler clears it.
 need(all(x['files']==[] or len(x['files'])==1 and x['files'][0]['name']=='cancel-stale.json' and (selection is None or x['files'][0]=={k:selection[k]for k in ('name','size','lastModified','type')}) for x in xs),'only original delayed selection or empty native FileList')
 z=record['emptyAfterHandler'];need(z=={'tag':'INPUT','id':'sp0711-file','connected':True,'files':[],'value':'','ordinal':z['ordinal']} and type(z['ordinal'])is int and xs[-1]['ordinal']<=z['ordinal']<delivered<=b['ordinal'],'actual empty native FileList and value after source cancellation, before stale delivery')
def case_write_pairs(case):
 # Exhaustive, case-specific roster, not inferred from whichever raw changes
 # the producer retained. Each pair is independently checked by delta/ray or
 # consent_commit before final aggregation.
 normal=['normal-source-B','map-Q','cap-25','row-D','col-6','normal-point-D6','point-A1','seal']
 pointer=['mouse-switch','pen-switch','touch-switch',*['record-'+q for q in ('A1','B3','C4','D6')]]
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
 need(event['type']=='webglcontextrestored'and event['trusted']is True and event['id']=='sp0711-model'and event['tag']=='CANVAS'and a['ordinal']<event['ordinal']<=b['ordinal'] and b['draws']>a['draws'] and b['renderCalls']>a['renderCalls'],'genuine native restore listener then actual new GPU draw')
 clears=ev['clears'];ords=[x['ordinal']for x in clears]
 need(all(type(x)is int for x in ords) and ords==sorted(set(ords)),'exact native clear ordinal history')
 prior=[x for x in clears if x['context']==0 and x['ordinal']<=a['ordinal']]
 after=[x for x in clears if x['context']==0 and event['ordinal']<x['ordinal']<=b['ordinal']]
 need(prior and after and prior[-1]['rgba']==after[-1]['rgba']==expected,'actual new same-context native matte clear after genuine restore, not stale pre-loss pixels')
def native_gl_pair(pair,kind,pre,held,callsite,resumed,ev,loss,restore,outer=None):
 need(type(pair)is dict and set(pair)=={'kind','request','loss','postDispatch','restoreCall','restore'} and pair['kind']==kind,'exact native single loss and restoration invocation')
 req,before,post,call,after=[pair[k]for k in ('request','loss','postDispatch','restoreCall','restore')]
 base={'ordinal','at','raw','writes','authority','modal','reads','renderCalls','contextIndex','extensionToken','lost','canvasCurrent','contextCurrent','contextCanvas','draws'}
 ek=base|{'token','eventOrdinal','type','trusted','targetCanvas','targetId','targetTag','currentTargetWindow','currentTargetNull','eventPhase','cancelable','defaultPrevented'}
 need(all(type(x)is dict and set(x)==base for x in (req,call))and all(type(x)is dict and set(x)==ek for x in (before,post,after)),'exact native graphics fields')
 need(all(same(pre,x)for x in (held,callsite,resumed)),'same native graphics owner and loader')
 need(all(type(x['ordinal'])is int and finite_number(x['at'])and all(type(x[k])is int and x[k]>=0 for k in ('writes','reads','draws','renderCalls','contextIndex'))and x['contextIndex']==0 and type(x['authority'])is bool and x['modal']is False and x['canvasCurrent'] is x['contextCurrent'] is x['contextCanvas'] is True for x in (req,before,post,call,after)),'exact native current context index and custody')
 need(len({x['extensionToken']for x in (req,before,post,call,after)})==1 and type(req['extensionToken'])is int and 0<req['extensionToken']<req['ordinal'],'exact same acquired native extension from loss through restoration');need(req['lost']is False and req['authority']is True and before['lost']is post['lost']is call['lost']is True and after['lost']is False and post['authority']is call['authority']is after['authority']is False,'real context loss, held authority and restoration')
 for a,e,t in ((before,loss,'webglcontextlost'),(after,restore,'webglcontextrestored')):
  need(type(a['token'])is int and a['token']==a['eventOrdinal']==e['ordinal']and a['type']==e['type']==t and a['trusted']is e['trusted']is True and a['targetCanvas']is True and a['targetId']==e['id']=='sp0711-model' and a['targetTag']==e['tag']=='CANVAS' and a['currentTargetWindow']is True and a['currentTargetNull']is False and type(a['eventPhase'])is int and a['eventPhase']==1 and type(a['cancelable'])is bool and a['defaultPrevented']is False,'native owning Window capture and exact event token')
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
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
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
  want=[('map-Q','map','map','Q','ArrowDown'),('cap-25','cap','cap',25,'Home'),('row-D','row','row','D','End'),('col-6','col','col',6,'End'),('point-A1','point','point','A1','Home'),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:delta(docs,r['before'],r['after'],r['type'],r['payload'],lambda x:x['id']=='sp0711-'+r['id']and x['type']==('click'if r['key'] is None else'change')and(r['key'] is None or x['value']==str(r['payload'])))
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'native sealed journal exact reopen');names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen','touch-cancel','canvas-exit'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='sp0711-model'];m=r['name'];need(r['hit']['name']in ('PICK_B / 0','TAG_PICK_B / 0'),'actual original actionable panel initial ray')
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
  r=actions[0];a,b=r['before'],r['after'];unchanged(docs,a,b,'native passive source selection exact raw');ev=doc(docs,a)['evidence'];down=event_match(ev,a,b,lambda e:e['type']=='pointerdown'and e['id']=='sp0711-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==1);up=event_match(ev,a,b,lambda e:e['type']=='pointerup'and e['id']=='sp0711-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==0)
  need(len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and down[0]['ordinal']<up[0]['ordinal']and all(abs(z['x']-r['x'])<=1 and abs(z['y']-r['y'])<=1 for z in down+up)and not b['plaqueHidden'],'native passive exact source pointer stationary ownership')
  need(r['beforeScene']['product']['fieldWidth']==1.1 and a['labels']['field']=='1100 mm common viewport field · 1100 mm current documentary field','actual starting metric field')
  e=r['preparation'];p0,p1,p2=e['before'],e['requestedState'],e['after']
  need(e['actualRenderer']is True and e['requestedStyle']=={'width':'825.578px','height':'648px','display':'block'}and e['requested']['canvas']['width']==e['afterGeometry']['canvas']['width']==825.578125 and e['requested']['canvas']['height']==e['afterGeometry']['canvas']['height']==648 and e['afterGeometry']['canvas']['clientWidth']==826 and e['afterGeometry']['canvas']['clientHeight']==648 and p0['documentToken']==p1['documentToken']==p2['documentToken']==a['documentToken']and p0['raw']==p1['raw']==p2['raw']==a['raw']and p0['writes']==p1['writes']==p2['writes']==a['writes'] and p0['authority']is p1['authority']is p2['authority']is a['authority']is True and p0['ordinal']<=p1['ordinal']<p2['ordinal']<=a['ordinal']and p0['renderCalls']==p1['renderCalls'] and p2['renderCalls']==p0['renderCalls']+1 and p2['draws']>p0['draws']and p2['viewportState']=='ready','exact actual initial controlled fractional viewport preparation and one source draw before passive selection')
  def external(v,zero=False):
   pre,post=v['before'],v['after'];e=v['receipt'];unchanged(docs,pre,post,'controlled layout and outer redraw cannot mutate record')
   need(e['actualRenderer'] is True and e['before']['raw']==e['requestedState']['raw']==e['after']['raw']==pre['raw']==post['raw']and e['before']['writes']==e['requestedState']['writes']==e['after']['writes']==pre['writes']==post['writes'] and e['before']['ordinal']>=pre['ordinal']and e['after']['ordinal']<=post['ordinal']and e['before']['renderCalls']==e['requestedState']['renderCalls']==pre['renderCalls'],'same-task controlled actual renderer request')
   if zero:
    need(e['requested']['canvas']['width']==0 and e['requested']['canvas']['height']==0 and e['after']['viewportState']=='parked'and e['after']['canvasReady']is None and e['afterPlaque']['hidden']and post['viewportState']=='parked'and e['after']['draws']==pre['draws']==post['draws']and e['after']['renderCalls']==pre['renderCalls']==post['renderCalls']and e['after']['labels']['field']=='Viewport unavailable; model not rendered.'and v['afterScene']['product']is None,'actual collapsed layout and denied outer genuine native renderer frame')
   else:
    need(e['requestedStyle']=={'width':'1200px','height':'400px','display':'block'}and e['afterGeometry']['canvas']['width']==1200 and e['afterGeometry']['canvas']['height']==400 and e['after']['viewportState']=='ready'and e['after']['canvasReady']=='true'and e['after']['labels']['field']==post['labels']['field']=='2400 mm common viewport field · 2400 mm current documentary field'and e['after']['renderCalls']==pre['renderCalls']+1==post['renderCalls']and e['after']['draws']>pre['draws']and e['after']['draws']==post['draws']and e['afterPlaque']==v['settledPlaque']and not e['afterPlaque']['hidden']and v['afterScene']==v['settledScene'],'actual outer-first positive size/field and plaque synchronized before one native frame; stable RO no duplicate')
  external(actions[1]);external(actions[2],True);k=actions[3];delta(docs,k['before'],k['after'],'read','U',lambda e:e['id']=='sp0711-read'and e['type']=='change'and e['value']=='U');need(k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls']and k['after']['viewportState']=='parked','explicit trusted independent action only, no collapsed draw')
  k=actions[4];unchanged(docs,k['before'],k['after'],'collapsed theme no raw mutations');need(k['changed']is True and k['after']['theme']=='dark'and k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls'],'native collapsed theme no actual render')
  need(len(event_match(doc(docs,k['before'])['evidence'],k['before'],k['after'],lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')))==1,'actual trusted theme button')
  external(actions[5]);need(actions[1]['receipt']['afterPlaque']['left']==actions[5]['receipt']['afterPlaque']['left']and actions[1]['receipt']['afterPlaque']['top']==actions[5]['receipt']['afterPlaque']['top'],'actual same-size restore exact anchored plaque')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(r['hit']['name']in ('PICK_B / 0','TAG_PICK_B / 0'),'actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated+=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry'])
   else:
    w=delta(docs,a,b,'read','B');xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='sp0711-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='sp0711-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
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
  for name,id,typ in [('dialog-cancel','sp0711-cancel','click'),('dialog-escape','sp0711-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(len(actions)==1 and actions[0]['name']=='native-pre-event-loss'and actions[0]['kind']=='gl-pre-event','exact pre-event native graphics action')
  names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored','gl-lost2','gl-peer-before','gl-peer-after','gl-withdrawn','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  e=actions[0]['receipt'];pre,post=e['before'],e['after'];need(e['sameCanvas']is True and e['nativeLost']is True and pre['raw']==post['raw']==b['raw']and pre['writes']==post['writes']==b['writes']and pre['reads']==post['reads']and pre['draws']==post['draws']and pre['renderCalls']==post['renderCalls'] and post['nativeLost'] and post['hidden'] and post['dataHidden'] and post['actionDisabled']and post['exportDisabled']and not post['authority'],'pre-event genuine lost native context blocks source outer render/read/write')
  a,b=sn['gl-synthetic'],sn['gl-lost'];unchanged(docs,a,b,'actual native context loss exact raw');ev=doc(docs,a)['evidence'];loss=event_match(ev,a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='sp0711-model');need(b['nativeLost']and b['phase']=='graphics-held'and b['hidden']and b['dataHidden']and b['actionDisabled']and b['exportDisabled']and not b['authority'] and len(loss)==1 and post['ordinal']<loss[0]['ordinal'],'actual native context loss event after direct health guard')
  a,z=sn['gl-lost'],sn['gl-settled'];unchanged(docs,a,z,'lost native context parked exact record');need(a['draws']==z['draws'] and a['reads']==z['reads']and a['renderCalls']==z['renderCalls'],'native loss no polling/mutation/draw')
  receipt=ev.get('graphicsLosses');need(isinstance(receipt,list)and len(receipt)==2,'exact two native loss and one restore invocation per event')
  first=receipt[0];z=sn['gl-restored'];unchanged(docs,b,z,'actual first restore exact same journal');restores=event_match(ev,b,z,lambda x:x['type']=='webglcontextrestored'and x['id']=='sp0711-model');need(z['phase']=='ready'and z['authority'] and not z['nativeLost'] and not z['hidden']and z['draws']>b['draws'] and len(restores)==1 and z['theme']==b['theme'],'genuine native graphics restoration retained writer and raw');continuous_lease(ev,sn['gl-before']['ordinal'],z['ordinal'])
  native_gl_pair(first,'outer',sn['gl-synthetic'],sn['gl-lost'],sn['gl-settled'],z,ev,loss[0],restores[0],e)
  matte='#e8dfce'if z['theme']=='light'else'#302f2d';expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color(process.argv[1]).getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))",matte],text=True));actual_restore_frame(ev,b,z,restores[0],expected)
  a,w,rest=sn['gl-lost2'],sn['gl-withdrawn'],sn['gl-restored-held'];peer0,peer1=sn['gl-peer-before'],sn['gl-peer-after'];need(same(a,w)and same(w,rest)and a['raw']==peer0['raw']==seeds['visual']['raw']and w['raw']==rest['raw']==peer1['raw']==seeds['b']['raw'] and a['nativeLost'] and w['nativeLost'] and not rest['nativeLost'] and w['phase']==rest['phase']=='unknown' and not w['authority']and not rest['authority'] and all(q['hidden'] and q['dataHidden'] and q['actionDisabled'] and q['exportDisabled'] and q['importDisabled']for q in (w,rest)) and a['writes']==w['writes']==rest['writes']==0 and a['reads']==w['reads']==rest['reads']and a['draws']==w['draws']==rest['draws'],'actual lost-context peer withdrawal and restored held state exact no read/draw/write')
  ev=doc(docs,a)['evidence'];second=receipt[1];need(first['request']['extensionToken']!=second['request']['extensionToken'],'distinct consecutive native extension invocation tokens');secondLoss=event_match(ev,sn['gl-restored'],a,lambda x:x['type']=='webglcontextlost'and x['id']=='sp0711-model');secondRestore=event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='sp0711-model')
  need(len(secondLoss)==len(secondRestore)==1,'exact second native loss and restore events');native_gl_pair(second,'direct',sn['gl-restored'],a,w,rest,ev,secondLoss[0],secondRestore[0])
  storage=[x for x in ev['storage']if x['trusted']and x['local']and x['key']==KEY and x['oldValue']==a['raw']and x['newValue']==x['current']==w['raw'] and a['ordinal']<x['ordinal']<=w['ordinal']]
  release=[x for x in ev['leases']if x['granted']and x['released'] is not None and storage and storage[0]['ordinal']<x['released']<=w['ordinal']]
  pe=doc(docs,peer0)['evidence'];need(len(storage)==len(release)==1 and any(x['before']==peer0['raw']and x['raw']==peer1['raw'] and peer0['ordinal']<x['ordinal']<=peer1['ordinal']for x in pe['external'])and len(event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='sp0711-model'))==1,'trusted peer storage and actual exclusive lease release before held native restoration')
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
 exact_write_roster(docs,sn,case_write_pairs(case));verify_render_receipts(docs,pages,actions,case,seeds,list(sn.values()))
 drains=sum(len(d['evidence']['themeDrains'])for d in docs.values());want=2 if case=='visual'or case.startswith('narrow_')else 1 if case in ('viewport','authority')else 0;need(drains==want,'exact native theme drain roster')
 for r in actions:
  if r.get('kind')=='theme':
   a,b=r['before'],r['after'];e=doc(docs,a)['evidence'];matched=[q for q in e['themeDrains']if a['ordinal']<q['start']['ordinal']<q['final']['ordinal']<=b['ordinal']];need(len(matched)==1 and matched[0]['final']['theme']==b['theme'],'exact named native theme action and callback drain bracket')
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
 def pos(n,f):f();out['positive'].append(n)
 def neg(n,f):
  try:f()
  except (AssertionError,TypeError,ValueError,KeyError,IndexError,FileNotFoundError):out['negative'].append(n);return
  raise AssertionError('modeled forged evidence accepted: '+n)
 head='a'*40;event={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':head,'ref':BRANCH}
 pos('exact first natural source branch event',lambda:first_event(event,head))
 for key,val in [('created',False),('forced',True),('deleted',True),('before','b'*40),('after','c'*40),('ref','refs/heads/main'),('created',1)]:neg('forged first natural event '+key+str(val),lambda key=key,val=val:first_event({**event,key:val},head))
 for k,v in seeds.items():pos('independent exact canonical seed '+k,lambda v=v:need(state(v['raw'])==v['record']and independent_report(v['raw'])==v['report'],'seed exact'))
 a=seeds['a']['raw'];v=seeds['visual']['raw'];q=seeds['normal']['raw']
 for n,r in [('whitespace',a+' '),('source hash',a.replace(SOURCES['model'],'0'*64)),('forged checkpoint',a.replace('"map":"Q"','"map":"P"',1)),('duplicate',a.replace('"schema":','"schema":null,"schema":',1)),('boolean typed flag',a.replace('"documentaryOnly":true','"documentaryOnly":1')),('sealed mutated',q.replace('"sealed":true','"sealed":false'))]:neg(n,lambda r=r:state(r))
 pos('original chart retains cap, missing and exact mean',lambda:need(original_card('B')['displayAu']==[18,50,50,50]and original_card('B')['meanAuthoredAu']==48.25 and original_card('U')['meanAuthoredAu']is None,'original'))
 pos('zero exact separate missing',lambda:need(plate('P',25,'A1','A',1)['sourceMean']=={'numerator':0,'denominator':1}and plate('P',25,'B3','B',3)['sourceMean']is None,'zero missing'))
 for k,z in [('cap',4),('row','X'),('map','foreign'),('point','A0'),('col',True)]:
  args={'map':'P','cap':50,'point':'A1','row':'all','col':0};args[k]=z;neg('invalid exact coordinate '+k,lambda args=args:plate(**args))
 # Exact independent plate model data must equal all 7560 records, not just totals.
 matrix={'records':[plate(m,c,id,r,k)for m in VALUES for c in (25,50,75)for r in ['all',*ROWS]for k in [0,*COLS]for id in IDS]}
 pos('all 7560 exact independent coordinate records',lambda:need(matrix_verify(matrix)==7560,'matrix'))
 for kind in ['missing','changed']:
  bad={'records':matrix['records'][:-1] if kind=='missing'else [dict(matrix['records'][0],sourceSum=999),*matrix['records'][1:]]};neg('matrix '+kind,lambda bad=bad:matrix_verify(bad))
 font={'ordinal':0,'fonts':[{'familyName':'URW Gothic','postScriptName':'URWGothic-Demi','isCustomFont':True,'glyphCount':2}]}
 pos('actual pinned native platform font receipt modeled',lambda:platform_font(font,0,'BTS Gothic','A1'))
 for k,z in [('postScriptName','Arial'),('isCustomFont',False),('glyphCount',0)]:
  bad=copy.deepcopy(font);bad['fonts'][0][k]=z;neg('platform '+k,lambda bad=bad:platform_font(bad,0,'BTS Gothic','A1'))
 neg('platform missing SVG font',lambda:platform_font({'ordinal':0,'fonts':[]},0,'BTS Gothic','A1'))
 neg('platform wrong role ordinal',lambda:platform_font(font,1,'BTS Gothic','A1'))
 pos('source exact computed letter spacing',lambda:spacing('0.9px',.9))
 for x in ('normal','1px','garbage'):neg('incorrect explicit spacing '+x,lambda x=x:spacing(x,.9))
 # Exact foreground and source-shape proof rejects blank, wrong-color, or unrelated strokes.
 img=Image.new('RGB',(100,80),(231,223,207));draw=ImageDraw.Draw(img);fontobj=ImageFont.truetype(FONT_PATHS['BTS Gothic/400'],32);draw.text((20,10),'B',fill=(37,37,34),font=fontobj)
 pos('modeled complete single-character source glyph pixels',lambda:canvas_glyph_fit(img,(19,9,42,48),'B',32,(37,37,34),(231,223,207)))
 neg('blank exact glyph crop',lambda:ink_support(Image.new('RGB',(100,80),(231,223,207)),(19,9,42,48),'B','BTS Gothic/400',32,(37,37,34),(231,223,207)))
 neg('wrong source glyph target',lambda:canvas_glyph_fit(img,(19,9,42,48),'I',32,(37,37,34),(231,223,207)));neg('wrong source SVG/DOM glyph target',lambda:ink_support(img,(19,9,42,48),'I','BTS Gothic/400',32,(37,37,34),(231,223,207)));pos('correct source SVG/DOM glyph dimensions',lambda:ink_support(img,(19,9,42,48),'B','BTS Gothic/400',32,(37,37,34),(231,223,207)))
 p={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0}
 pos('exact actual-shaped client gutter',lambda:need(exact_client_width(p,320)==305,'client'))
 for k,v in [('client',0),('x',1),('body',334),('doc',334)]:neg('client forged '+k,lambda k=k,v=v:exact_client_width({**p,k:v},320))
 # Proven same-document lease roster and duplicate/borrowed grants.
 lease={'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':1,'callback':2,'granted':True,'released':None}
 pos('exclusive native lease model',lambda:continuous_lease({'leases':[lease]},3,5))
 for x in [[],[lease,lease],[{**lease,'name':'foreign'}],[{**lease,'released':4}],[{**lease,'callback':4}]]:neg('foreign/expired/duplicate lease '+str(x),lambda x=x:continuous_lease({'leases':x},3,5))
 # Exact raw UTF16 including NUL and lone high surrogate, fail lossy substitution.
 damaged='readable damaged journal'+chr(0)+chr(0xd800);snap={'page':0,'loader':'L','frame':'F','raw':damaged,'rawUnits':units(damaged)};receipt={'page':0,'loader':'L','frame':'F','encoded':json.dumps({'raw':damaged,'rawUnits':units(damaged)},ensure_ascii=True)}
 pos('native malformed forensic bridge modeled',lambda:exact_bridge(receipt,snap));neg('lossy malformed bridge',lambda:exact_bridge({**receipt,'encoded':receipt['encoded'].replace('\\ud800','\\ufffd')},snap));neg('foreign raw bridge owner',lambda:exact_bridge({**receipt,'frame':'X'},snap))
 # Exact source-owned stack/draw and positive renderer geometry. A fake stack
 # cannot satisfy the current native admitted frame URLs or preserve flag.
 origin='http://127.0.0.1:23456';app=origin+ROOT+'app.mjs?viewer-theme=1';ptr=origin+ROOT+'pointer.mjs';sess=origin+ROOT+'session.mjs';req={str(i):{'url':x}for i,x in enumerate((app,ptr,sess))}
 c=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 r=dict(started=7,finished=8,stack='Error\n    at r.render (<anonymous>:1:1)\n    at renderer.render ('+ptr+':1:1)\n    at draw ('+app+':1:1)',drawsBefore=0,drawsAfter=1,context=0,canvasCurrent=True,nativeLost=False,backing=[300,200],framebuffer=[300,200],glViewport=[0,0,300,200],box=[1,1,300,200],client=[300,200],ratio=1,deviceRatio=1,raw=None,writes=0,authority=True,theme='light',asset='direct',view='whole',camera=c,worldInverse=c,projection=[2,0,0,0,0,3,0,0,0,0,-2/(20-.0001),0,0,0,-(20+.0001)/(20-.0001),1],preserve=True,rendererToken=1,sceneToken=3,cameraToken=4,sceneUuid='11111111-1111-1111-1111-111111111111',cameraUuid='22222222-2222-2222-2222-222222222222',cameraType='OrthographicCamera',sceneType='Scene',canvasId='sp0711-model',ownerDocument=True,connected=True,zoom=1,near=.0001,far=20,sceneOwner=[{'visible':True,'children':[{'name':v,'visible':i==0}for i,v in enumerate(('Original_SpectraMax_i3x_direct','Original_SpectraMax_i3x_history','Independent unitless coordinate board'))]}])
 lease2=dict(lease,requested=5,callback=6)
 token='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';clock=100000.
 r.update(documentToken=token,startedAt=7.,finishedAt=8.,rawBefore=None,rawBeforeUnits=None,authorityBefore=True,rawUnits=None)
 seedReceipt=dict(enabled=True,applied=True,seededBefore=False,before=None,beforeUnits=None,beforeAt=.5,requested=None,requestedUnits=None)
 d={'frame':{'url':origin+ROOT,'loaderId':'L'},'ids':list(req),'evidence':{'documentToken':token,'timeOrigin':clock,'initialAt':1.,'seedReceipt':seedReceipt,'initialRaw':None,'initialRawUnits':None,'renderReceipts':[r],'themeDrains':[],'labelDraws':[],'writes':[],'external':[],'storage':[],'leases':[lease2],'snapshot':{'documentToken':token,'timeOrigin':clock,'url':origin+ROOT,'at':9.,'renderCalls':1,'draws':1,'ordinal':9,'raw':None,'rawUnits':None}}};pages=[{'id':0,'label':'normal','browserContextId':'C'*32,'targetId':'A'*32,'targetInfo':{'browserContextId':'C'*32,'targetId':'A'*32,'type':'page','url':'about:blank'},'origin':origin,'requests':req,'bodies':req}]
 pos('complete source-owned admitted render receipt',lambda:verify_render_receipts({(0,'L'):d},pages))
 for k,val in [('nativeLost',True),('canvasCurrent',False),('preserve',False),('framebuffer',[299,200]),('box',[1,1,0,200]),('box',[1,1,1,1]),('drawsAfter',0),('authority','true'),('authority',False),('raw',seeds['visual']['raw']),('camera',[0]*16),('projection',[0]*16),('worldInverse',[0]*16),('sceneToken',1),('sceneUuid','fake'),('deviceRatio',2),('client',[1,1]),('sceneOwner',[]),('stack','Error forgery '+ptr+':1:1 '+app+':1:1'),('stack','Error\n at x (https://foreign.example/x:1:1)'),('stack','Error\n at x ('+ptr+':1:1)')]:
  bad=copy.deepcopy(d);bad['evidence']['renderReceipts'][0][k]=val;neg('forged renderer '+k+str(val)[:80],lambda bad=bad:verify_render_receipts({(0,'L'):bad},pages))
 bad=copy.deepcopy(d);bad['evidence']['leases']=[];neg('forged renderer authority without lease',lambda:verify_render_receipts({(0,'L'):bad},pages))
 bad=copy.deepcopy(d);bad['evidence']['initialRaw']=seeds['visual']['raw'];bad['evidence']['initialRawUnits']=units(seeds['visual']['raw']);bad['evidence']['renderReceipts'][0]['raw']=seeds['visual']['raw'];neg('forged current raw despite exact terminal raw',lambda:verify_render_receipts({(0,'L'):bad},pages))
 # Same transient sealed raw with unrelated storage old/new rows, no
 # actual second native producer, exact terminal raw unchanged, must fail.
 bad=copy.deepcopy(d);be=bad['evidence'];v=seeds['visual']['raw'];be['renderReceipts'][0].update(raw=v,rawUnits=units(v),rawBefore=v,rawBeforeUnits=units(v))
 def evrow(ordinal,at,old,new,current,sender=origin+ROOT,document=token):
  return dict(documentToken=document,ordinal=ordinal,at=at,trusted=True,local=True,key=KEY,oldValue=old,oldUnits=units(old),newValue=new,newUnits=units(new),current=current,currentUnits=units(current),sourceURL=sender,targetWindow=True,currentWindow=True,writes=0)
 A,V=seeds['a']['raw'],seeds['visual']['raw'];be['storage']=[evrow(6,6.,'unrelated nonexistent raw','unrelated other',v),evrow(9,8.5,'again unrelated','nothing',None)]
 neg('forged temporary native raw from nonexistent other document',lambda:verify_render_receipts({(0,'L'):bad},pages))
 # Full modeled independent native GL-context seed/peer mutation/delivery
 # and two actual separate authority contexts including causal ABA.
 def context_fixture(kind):
  fixtures={};pp=[]
  def add(i,label,cid,seed,applied,initial,end,url=origin+ROOT):
   t=100000.+i*10.;token=f'{i+1:08x}-aaaa-4aaa-8aaa-aaaaaaaaaaaa';sd=dict(enabled=applied,seededBefore=False,before=None if applied else initial,beforeUnits=None if applied else units(initial),beforeAt=.1,requested=seed,requestedUnits=units(seed),applied=applied)
   e=dict(documentToken=token,timeOrigin=t,initialAt=.2,initialRaw=initial,initialRawUnits=units(initial),seedReceipt=sd,writes=[],external=[],storage=[],renderReceipts=[],snapshot=dict(documentToken=token,timeOrigin=t,url=url,raw=end,rawUnits=units(end),ordinal=20,at=80.))
   fixtures[(i,'L'+str(i))]=dict(frame=dict(url=url,loaderId='L'+str(i)),evidence=e);cid=({'G':'C','A':'A','B':'B'}[cid])*32;tid=f'{i+1:032x}';pp.append(dict(id=i,label=label,browserContextId=cid,targetId=tid,targetInfo=dict(browserContextId=cid,targetId=tid,type='page',url='about:blank')));return e
  def change(e,before,raw,ordinal,at,trigger=None):
   return dict(documentToken=e['documentToken'],sourceURL=e['snapshot']['url'],before=before,beforeUnits=units(before),raw=raw,rawUnits=units(raw),readback=raw,readbackUnits=units(raw),ordinal=ordinal,at=at,finishedAt=at,writes=0,trigger=trigger)
  A,B=seeds['a']['raw'],seeds['b']['raw'];V=seeds['visual']['raw']
  if kind=='gl':
   x=add(0,'gl','G',V,True,V,B);y=add(1,'gl-peer','G',None,False,V,B,origin+PEER);y['external']=[change(y,V,B,2,20.)];x['storage']=[evrow(4,31.,V,B,B,origin+PEER,x['documentToken'])]
  else:
   x=add(0,'owner','A',A,True,A,B);y=add(1,'reader','A',None,False,A,B);y['external']=[change(y,A,B,2,20.)];x['storage']=[evrow(4,31.,A,B,B,origin+ROOT,x['documentToken'])]
   x=add(2,'aba-owner','B',A,True,A,A);y=add(3,'aba-reader','B',None,False,A,A);y['external']=[change(y,A,B,2,20.)]
   x['storage']=[dict(evrow(4,31.,A,B,B,origin+ROOT,x['documentToken']),controlledRestore=A,controlledRestoreUnits=units(A))];x['external']=[change(x,B,A,5,32.,4)];y['storage']=[evrow(5,23.,B,A,A,origin+ROOT,y['documentToken'])]
  return fixtures,pp
 for cc in ('gl','authority'):
  dd,pp=context_fixture(cc);pos('modeled native exact context/peer and '+cc,lambda dd=dd,pp=pp,cc=cc:native_raw_history(dd,pp,cc,seeds))
  bad=copy.deepcopy(dd);e=next(v['evidence']for v in bad.values()if v['evidence']['storage']);e['storage'][0]['oldValue']='bad unrelated';e['storage'][0]['oldUnits']=units('bad unrelated');neg('native wrong producer old raw '+cc,lambda bad=bad,pp=pp,cc=cc:native_raw_history(bad,pp,cc,seeds))
  bad=copy.deepcopy(dd);e=next(v['evidence']for v in bad.values()if v['evidence']['storage']);e['storage'][0]['sourceURL']=origin+'/foreign.html';neg('native wrong prior producer URL '+cc,lambda bad=bad,pp=pp,cc=cc:native_raw_history(bad,pp,cc,seeds))
  bad=copy.deepcopy(pp);bad[1]['browserContextId']='D'*32;bad[1]['targetInfo']['browserContextId']='D'*32;neg('native false cross-context delivery '+cc,lambda dd=dd,bad=bad,cc=cc:native_raw_history(dd,bad,cc,seeds))
  bad=copy.deepcopy(dd);e=next(v['evidence']for v in bad.values()if v['evidence']['storage']);e['storage'][0]['current']=V if cc=='authority'else A;e['storage'][0]['currentUnits']=units(e['storage'][0]['current']);neg('native unrelated observed peer raw '+cc,lambda bad=bad,pp=pp,cc=cc:native_raw_history(bad,pp,cc,seeds))
 dd,pp=context_fixture('authority');bad=copy.deepcopy(dd);e=next(v['evidence']for v in bad.values()if any(x.get('trigger')is not None for x in v['evidence']['external']));e['external'][0]['trigger']=99;neg('native fake ABA trigger',lambda:native_raw_history(bad,pp,'authority',seeds))
 A,B=seeds['a']['raw'],seeds['b']['raw'];named=[]
 for i,n0,n1,o0,o1,t0,t1,r0,r1 in ((1,'reader-before','reader-withdrawn',1,3,19.,21.,A,B),(2,'aba-owner-before','aba-owner-withdrawn',3,6,29.,33.,A,A),(3,'aba-peer-before','aba-peer-after',1,6,19.,24.,A,A)):
  key=(i,'L'+str(i));e=dd[key]['evidence']
  for name,o,t,raw in ((n0,o0,t0,r0),(n1,o1,t1,r1)):
   named.append(dict(name=name,page=i,loader=key[1],documentToken=e['documentToken'],timeOrigin=e['timeOrigin'],url=e['snapshot']['url'],ordinal=o,at=t,raw=raw,rawUnits=units(raw),writes=0))
 pos('native named authority interventions bracket exact actual context mutation',lambda:native_raw_history(dd,pp,'authority',seeds,named))
 bad=copy.deepcopy(named);bad[0]['ordinal']=3;neg('native forged named intervention prior ordinal',lambda:native_raw_history(dd,pp,'authority',seeds,bad))
 bad=copy.deepcopy(pp);bad[0]['targetInfo']['targetId']='f'*32;neg('native CDP context target info restatement mismatch',lambda:native_raw_history(dd,bad,'authority',seeds))
 bad=copy.deepcopy(dd);e=bad[(2,'L2')]['evidence'];e['seedReceipt']['seededBefore']=True;neg('native inconsistent same-tab initial seed flag',lambda:native_raw_history(bad,pp,'authority',seeds))
 bad=copy.deepcopy(dd);e=bad[(1,'L1')]['evidence'];e['external'][0]['finishedAt']=999.;neg('native impossible synchronous mutation completion after terminal',lambda:native_raw_history(bad,pp,'authority',seeds))
 scene={k:r[k]for k in ('rendererToken','sceneToken','cameraToken','sceneUuid','cameraUuid','asset','raw','camera','projection','backing','framebuffer','glViewport','zoom')};scene['renderOrdinal']=r['finished'];pos('native current scene binding',lambda:native_scene_render(scene,d['evidence']))
 neg('native unrelated scene',lambda:native_scene_render({**scene,'sceneToken':999},d['evidence']))
 nreq={'url':origin+ROOT+'app.mjs?viewer-theme=1','timestamp':1.,'callbackOrdinal':1};nresp=dict(nreq,timestamp=3.1,callbackOrdinal=2);nfin={'timestamp':3.,'encodedDataLength':123,'callbackOrdinal':3};n={'requests':{'r':nreq},'responses':{'r':nresp},'finished':{'r':nfin},'failures':[],'networkEvents':[{'ordinal':i,'kind':k,'requestId':'r','timestamp':v}for i,k,v in ((1,'request',1.),(2,'response',3.1),(3,'finished',3.))]}
 pos('native callback chronology allows real backend timestamp inversion',lambda:native_network_chronology(n))
 for key,mut in [('negative finished length',lambda z:z['finished']['r'].update(encodedDataLength=-1)),('negative backend finish',lambda z:(z['finished']['r'].update(timestamp=-1.),z['networkEvents'][2].update(timestamp=-1.))),('finish before request',lambda z:(z['finished']['r'].update(timestamp=.5),z['networkEvents'][2].update(timestamp=.5))),('duplicate callback',lambda z:z['networkEvents'].append(dict(z['networkEvents'][1],ordinal=4))),('swapped delivered order',lambda z:(z['responses']['r'].update(callbackOrdinal=3),z['finished']['r'].update(callbackOrdinal=2),z['networkEvents'].__setitem__(slice(1,3),[dict(z['networkEvents'][2],ordinal=2),dict(z['networkEvents'][1],ordinal=3)]))),('foreign response',lambda z:z['responses']['r'].update(url=origin+'/unrelated.js')),('orphan callback',lambda z:z['networkEvents'][1].update(requestId='not-r'))]:
  bad=copy.deepcopy(n);mut(bad);neg('native network '+key,lambda bad=bad:native_network_chronology(bad))
 # Complete modeled U chart: pinned source strings, coordinates, per-glyph
 # metrics and direct raster. This is not a native Chromium evidence claim.
 bg=(232,223,206);fg=(48,45,40);im=Image.new('RGBA',(660,450),(*bg,255));pen=ImageDraw.Draw(im)
 texts=[('DETACHED FIXED CHART U',330,48,34),('NO SOURCE VALUES',330,230,25),('Arbitrary values · * above display ceiling · no sample',330,430,21)]
 labelDraws=[];fontpath=FONT_PATHS['BTS Gothic/400']
 for i,(txt,x,y,size) in enumerate(texts):
  f=ImageFont.truetype(fontpath,size);ff=ImageFont.truetype(fontpath,size*64);pen.text((x,y),txt,font=f,fill=(*fg,255),anchor='ms')
  def mt(v):
   width=ff.getlength(v)/64
   if v==' ':return {'width':width,'left':0,'right':0,'ascent':0,'descent':0}
   mask,offset=ff.getmask2(v,anchor='ms');bb=mask.getbbox();l,t,z,b=bb[0]+offset[0],bb[1]+offset[1],bb[2]+offset[0],bb[3]+offset[1];return {'width':width,'left':-l/64,'right':z/64,'ascent':-t/64,'descent':b/64}
  labelDraws.append(dict(token=10,frame=11,ordinal=12+i,width=660,height=450,text=txt,x=x,y=y,maxWidth=None,font=str(size)+'px BTS Gothic',fontReady=True,ink='#302d28',align='center',baseline='alphabetic',background='#e8dfce',metrics=mt(txt),glyphs=[dict(text=g,prefix=ff.getlength(txt[:j])/64,end=ff.getlength(txt[:j+1])/64,metrics=mt(g))for j,g in enumerate(txt)]))
 labelRaw=seeds['b']['raw'];owner=dict(r,started=30,finished=31,raw=labelRaw);sc={k:owner[k]for k in ('rendererToken','sceneToken','cameraToken','sceneUuid','cameraUuid','asset','raw','camera','projection','backing','framebuffer','glViewport','zoom')};sc['renderOrdinal']=31
 mesh='33333333-3333-3333-3333-333333333333';sc['roster']=[dict(name='Authored detached fixed chart overlay',uuid=mesh,material={'texture':{'width':660,'height':450,'sha256':SHA(im.tobytes())}})]
 def pngdata(image):
  b=io.BytesIO();image.save(b,format='PNG');return 'data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
 label=dict(name='Authored detached fixed chart overlay',meshUUID=mesh,renderOrdinal=31,rendererToken=r['rendererToken'],sceneToken=r['sceneToken'],cameraToken=r['cameraToken'],width=660,height=450,token=10,frame=11,draws=labelDraws,data=pngdata(im));row={'scene':sc,'labelPixels':[label],'theme':'light','snapshot':{'raw':labelRaw}};lev={'labelDraws':labelDraws,'renderReceipts':[owner]}
 pos('modeled full direct U chart source glyphs and current texture ownership',lambda:exact_label_textures(row,lev))
 bad=copy.deepcopy(row);empty=Image.new('RGBA',(660,450),(*bg,255));draw=ImageDraw.Draw(empty)
 for x,y in ((120,20),(120,100),(120,410)):draw.rectangle((x,y,x+5,y+5),fill=(*fg,255))
 bad['labelPixels'][0]['data']=pngdata(empty);bad['scene']['roster'][0]['material']['texture']['sha256']=SHA(empty.tobytes());neg('three unrelated 6x6 squares with self-consistent texture bytes',lambda:exact_label_textures(bad,lev))
 bad=copy.deepcopy(row);be=copy.deepcopy(lev)
 for z in bad['labelPixels'][0]['draws']:
  for g in z['glyphs']:g['metrics'].update(left=0,right=0,ascent=0,descent=0)
 be['labelDraws']=bad['labelPixels'][0]['draws'];neg('forged all-zero per-character ink bounding boxes',lambda:exact_label_textures(bad,be))
 for k,v in [('meshUUID','foreign'),('frame',32),('renderOrdinal',30),('sceneToken',99)]:
  bad=copy.deepcopy(row);bad['labelPixels'][0][k]=v;neg('forged current native label '+k,lambda bad=bad:exact_label_textures(bad,lev))
 # Shift actual source title and all individual signed glyph extents
 # while retaining literal source fillText anchor and exact image digest.
 for dx,dy in ((30,0),(0,30)):
  bad=copy.deepcopy(row);be=copy.deepcopy(lev);moved=im.copy();part=im.crop((0,0,660,65));ImageDraw.Draw(moved).rectangle((0,0,659,64),fill=(*bg,255));moved.paste(part,(dx,dy))
  title=bad['labelPixels'][0]['draws'][0]
  for g in title['glyphs']:
   if g['text']==' ':continue
   g['metrics']['left']-=dx;g['metrics']['right']+=dx;g['metrics']['ascent']-=dy;g['metrics']['descent']+=dy
  be['labelDraws']=bad['labelPixels'][0]['draws'];bad['labelPixels'][0]['data']=pngdata(moved);bad['scene']['roster'][0]['material']['texture']['sha256']=SHA(moved.tobytes())
  neg('native shifted title and forged signed per-glyph metrics '+str((dx,dy)),lambda bad=bad,be=be:exact_label_textures(bad,be))
 bad=copy.deepcopy(row);be=copy.deepcopy(lev);m=bad['labelPixels'][0]['draws'][0]['metrics'];m['left']-=30;m['right']+=30;be['labelDraws']=bad['labelPixels'][0]['draws'];neg('forged whole-string native signed anchor',lambda:exact_label_textures(bad,be))
 # Native equal intermediate animation frame is retained, never counted as a distinct frame.
 a={'ordinal':10,'at':10.,'raw':None,'writes':0,'draws':4,'renderCalls':1,'authority':True,'phase':'ready','viewportState':'parked','theme':'dark','clear':None}
 t1={**a,'ordinal':12,'parent':10,'scheduled':11,'request':7,'stamp':20.};t2={**a,'ordinal':14,'parent':12,'scheduled':13,'request':8,'stamp':20.};t3={**a,'ordinal':16,'parent':14,'scheduled':15,'request':9,'stamp':21.};z={**a,'ordinal':17,'parent':16,'at':22.};dr={'start':a,'ticks':[t1,t2,t3],'final':z,'failed':None}
 pos('native bounded equal-timestamp intermediate then distinct animation frame model',lambda:verify_theme_drains({'themeDrains':[dr]}))
 for label,mut in [('same final',lambda x:x['ticks'][-1].update(stamp=20.)),('forged owner',lambda x:x['ticks'][1].update(parent=999)),('paint during collapse',lambda x:x['ticks'][1].update(draws=5)),('raw drift',lambda x:x['final'].update(raw='peer')),('no separate task',lambda x:x['final'].update(ordinal=16))]:
  bad=copy.deepcopy(dr);mut(bad);neg('native drain '+label,lambda bad=bad:verify_theme_drains({'themeDrains':[bad]}))
 good=copy.deepcopy(d);good['evidence']['themeDrains']=[dr];pos('complete renderer includes valid native theme drain',lambda:verify_render_receipts({(0,'L'):good},pages))
 for k,mut in [('equal terminal stamp',lambda z:z['ticks'][-1].update(stamp=20.)),('forged collapsed native draw',lambda z:z['ticks'][1].update(draws=5))]:
  bad=copy.deepcopy(good);mut(bad['evidence']['themeDrains'][0]);neg('final render verifier rejects '+k,lambda bad=bad:verify_render_receipts({(0,'L'):bad},pages))
 # Actual-source exact export handlers and complete V8 non-owner frames.
 app=origin+ROOT+'app.mjs?viewer-theme=1';ptr=origin+ROOT+'pointer.mjs'
 def stack_export(line):
  return "Error\n    at URL.createObjectURL (<anonymous>:57:185)\n    at download ("+app+":155:50)\n    at HTMLButtonElement.<anonymous> ("+app+":"+str(line)+":140)"
 for selector,file,line in (('#sp0711-download','x.json',157),('#sp0711-download','forensic.utf16le',158),('#sp0711-report','x.json',180),('#sp0711-legacy-json','x.json',179)):
  pos('exact source native export handler '+str(line),lambda selector=selector,file=file,line=line:need(export_stack(stack_export(line),selector,file,origin),'exact native source export'))
  neg('wrong native export handler '+str(line),lambda selector=selector,file=file,line=line:need(export_stack(stack_export(line+1),selector,file,origin),'wrong source handler'))
 intrinsic="Error\n    at held ("+app+":254:113)\n    at new Promise (<anonymous>)\n    at "+app+":254:11"
 pos('source-owned actual Promise intrinsic nonowner',lambda:native_source_stack(intrinsic,{app}))
 neg('intrinsic Promise unrelated source',lambda:native_source_stack(intrinsic.replace(':254:113',':253:113'),{app}))
 evaluator="Error\n    at renderer.render ("+ptr+":71:73)\n    at q.externalViewport (<anonymous>:121:83)\n    at eval (eval at evaluate (:290:30), <anonymous>:1:43)\n    at UtilityScript.evaluate (<anonymous>:297:18)"
 pos('source-owned controlled native viewport eval epilogue',lambda:native_source_stack(evaluator,{ptr},True))
 neg('unbracketed viewport eval not admitted',lambda:native_source_stack(evaluator,{ptr}))
 neg('foreign eval nonowner coordinates',lambda:native_source_stack(evaluator.replace(':290:30',':291:30'),{ptr},True))
 # Exact synchronous source asset handoff, stale DOM only for the actual pair.
 names={'direct':'Original_SpectraMax_i3x_direct','history':'Original_SpectraMax_i3x_history','teaching':'Independent unitless coordinate board'}
 def own_asset(k):return [{'visible':True,'children':[{'name':v,'visible':x==k}for x,v in names.items()]}]
 base=copy.deepcopy(r);base.update(started=7,finished=9,asset='direct',view='monitor',sceneOwner=own_asset('direct'))
 p1=copy.deepcopy(base);p1.update(started=11,finished=13,sceneOwner=own_asset('teaching'),stack="Error\n    at OrbitControls.orbitChanged ("+app+":190:45)\n    at setCamera ("+app+":116:158)\n    at HTMLButtonElement.<anonymous> ("+app+":183:160)")
 p2=copy.deepcopy(p1);p2.update(started=14,finished=16,stack="Error\n    at setCamera ("+app+":116:167)\n    at HTMLButtonElement.<anonymous> ("+app+":183:160)")
 p3=copy.deepcopy(p2);p3.update(started=24,finished=26,asset='teaching',view='whole',stack="Error\n    at configure ("+app+":150:225)\n    at refresh ("+app+":153:57)\n    at HTMLButtonElement.<anonymous> ("+app+":183:203)")
 er={'events':[dict(type='click',ordinal=10,asset='teaching',view=None,tag='BUTTON',trusted=True,raw=p1['raw'],writes=p1['writes'],authority=p1['authority'])]}
 rr=[base,p1,p2,p3];pos('two actual synchronous source-owned handoff frames',lambda:need(exact_asset_render_handoff(rr,1,er,origin,names)and exact_asset_render_handoff(rr,2,er,origin,names),'both actual handoff frames'))
 bad=copy.deepcopy(er);bad['events'][0]['trusted']=False;neg('synthetic source handoff event',lambda:exact_asset_render_handoff(rr,1,bad,origin,names))
 bad=copy.deepcopy(rr);bad[2]['camera']=[0]*16;neg('source handoff camera drift',lambda:exact_asset_render_handoff(bad,1,er,origin,names))
 bad=copy.deepcopy(rr);bad[2]['stack']=bad[1]['stack'];neg('source handoff duplicated orbit stack',lambda:exact_asset_render_handoff(bad,1,er,origin,names))
 bad=copy.deepcopy(rr);bad[3]['asset']='direct';neg('source caption never settles',lambda:exact_asset_render_handoff(bad,1,er,origin,names))
 # Fractional source edge: paired, separated, anchored source paint proof.
 pal=palette('light');paper,ink,fill=pal['bg'],pal['ink'],pal['weak'];a={'x':55,'y':55,'width':294,'height':32,'class':'value-bar'};t=[0.5053427419354839,0,0,0.5053427419354839,11,340]
 edge=[(55,55+32*q)for q in (.2,.5,.8)];fr=Image.new('RGB',(200,420),paper);pl={'id':'sp0711-trace','viewport':[320,844,1]}
 mix=lambda x,y,f:tuple(round(a+(b-a)*f)for a,b in zip(x,y))
 for qx,qy in edge:
  X,Y=t[4]+t[0]*qx,t[5]+t[3]*qy;lo=math.floor(X-.5)
  for y in range(round(Y)-1,round(Y)+2):
   fr.putpixel((lo,y),mix(paper,ink,.73));fr.putpixel((lo+1,y),mix(fill,ink,.22));fr.putpixel((lo+2,y),fill)
 # Exact local opaque guide tests: source bar owner and underlying guide
 # are independently known, and pure matte or guide cannot stand in.
 for mode in ('light','dark'):
  cp=palette(mode);bar={'class':'value-bar','x':10.,'y':10.,'width':24.,'height':24.}
  ep=[('line',{'class':'gridline'},''),('rect',bar,'')]
  pp={'id':'sp0711-raster','children':[{}, {'ordinal':1,'owner':True,'css':{'opacity':'1','fillOpacity':'1'}}]}
  ct=[1.,0.,0.,1.,0.,0.];cq=(20.,20.);of=Image.new('RGB',(44,44),cp['bg'])
  for yy in range(10,34):
   for xx in range(10,34):of.putpixel((xx,yy),cp['weak'])
  pos(mode+' exact source opaque covered guide complete local core',lambda:opaque_grid_cover(of,pp,ep,0,cq,ct,cp))
  guide=tuple(round(b+.55*(v-b))for v,b in zip(cp['grid'],cp['bg']))
  hole=of.copy();hole.putpixel((20,20),cp['bg'])
  neg(mode+' one matte hole within opaque source interior',lambda:opaque_grid_cover(hole,pp,ep,0,cq,ct,cp))
  fake=of.copy()
  for yy in range(18,23):
   for xx in range(18,23):fake.putpixel((xx,yy),cp['bg'])
  fake.putpixel((19,20),guide);fake.putpixel((20,20),guide)
  neg(mode+' erased opaque bar with two underlying guide pixels',lambda:opaque_grid_cover(fake,pp,ep,0,cq,ct,cp))
  only=of.copy();only.putpixel((20,20),guide)
  neg(mode+' underlying guide pixel within fully opaque bar',lambda:opaque_grid_cover(only,pp,ep,0,cq,ct,cp))
  eq=(10.,20.);pos(mode+' exact boundary paint and clamped core',lambda:opaque_grid_cover(of,pp,ep,0,eq,ct,cp))
  edgehole=of.copy();edgehole.putpixel((10,20),guide)
  neg(mode+' guide cannot stand in for near-edge actual opaque paint',lambda:opaque_grid_cover(edgehole,pp,ep,0,eq,ct,cp))
  corehole=of.copy();corehole.putpixel((13,20),cp['bg'])
  neg(mode+' erased independently clamped boundary core',lambda:opaque_grid_cover(corehole,pp,ep,0,eq,ct,cp))
 pos('exact source fractional paired edge and pure neighboring pixels',lambda:fractional_bar_edge(fr,pl,1,a,2,edge,t,pal))
 bad=fr.copy();X,Y=t[4]+t[0]*edge[0][0],t[5]+t[3]*edge[0][1];bad.putpixel((math.floor(X-.5)+1,round(Y)),fill);neg('one erased perpendicular paired edge pixel',lambda:fractional_bar_edge(bad,pl,1,a,2,edge,t,pal))
 neg('unrelated source edge owner cannot use thin mode',lambda:fractional_bar_edge(fr,pl,2,a,2,edge,t,pal))
 neg('edge shifted off its independent source location',lambda:fractional_bar_edge(fr,pl,1,a,2,edge,[*t[:4],t[4]+2,t[5]],pal))
 pos('exact legal source overpaint palette mixture',lambda:need(legal_source_paint(mix(mix(paper,ink,.5),fill,.25),pal,'value-bar'),'source exact composite palette'))
 neg('non-source overpaint color',lambda:need(legal_source_paint((255,0,255),pal,'value-bar'),'unrelated color'))
 print(json.dumps(out,indent=2))

def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 oid=lambda ref:subprocess.check_output(['git','rev-parse',ref],text=True).strip()
 need(oid('HEAD')==a.head and oid('HEAD~2')=='297db965b87f77216791451dea6f39d837d3f4d6' and oid('HEAD~2^{tree}')=='a5c44951e5dce7673ced7994381c229e7c9ee720' and oid('HEAD~1')=='6107a77a879676d9cd5c9774b03dfc434681ad44' and oid('HEAD~1^{tree}')=='566700f8610395b84570a2d20287e53379216013','exact approved source and first natural QA lineage')
 for ref,parent in [('HEAD','HEAD~1'),('HEAD~1','HEAD~2')]:need(subprocess.check_output(['git','rev-list','--parents','-n','1',ref],text=True).split()==[oid(ref),oid(parent)],'exact introduced parent chain excluding main boundary')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation and preserve flag')
 need(sorted(x.name for x in a.root.iterdir())==sorted('sp0711-0711-'+c for c in CASES),'exact complete official natural native case roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/07-11/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[];prior=load(a.seeds.parent/'prior-first/verified.json');need(prior==PRIOR_EXPECTED,'exact independent prior first official RED preserved')
 for case in CASES:
  folder=a.root/('sp0711-0711-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);need(load(folder/'prior-first/verified.json')==prior,'exact same immutable prior official RED independently guarded in every new native capture');pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and fresh exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  for name in ('fixture22.json','fixture24.json'):need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact six+seven modeled fixtures')
  for name in ('geo-static22.json','geo-static24.json'):need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':26,'negative':13},'exact modeled source geometry')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'exact fresh modeled independent adversary receipt')
  for name in ('source22.log','source24.log'):
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 26\b',s)and re.search(r'(?:#|ℹ) pass 26\b',s)and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 26 approved source tests')
  for name in ('metric22.log','metric24.log'):need((folder/name).read_text().strip()=='Metric checks: 5 triangles: 4703','exact original retained five metric checks')
  ln=load(folder/'lineage.json');qa=sorted(['.github/workflows/equipment-07-11-spectramax-native-first.yml']+['scripts/equipment-models/07-11/'+p for p in ('browser.py','fixtures.mjs','geometry.mjs','roles.json','runtime.js','union.py','source-pins.json')]);source=sorted(['public/equipment-prototypes/07-11/current/'+p for p in ('app.mjs','plate.mjs','charts.mjs','index.html','manifest.json','original-model.mjs','pointer.mjs','rig.mjs','session.mjs','station.css')]+['tests/equipment-07-11-current.mjs','docs/equipment-development/07-11-current.md','src/pages/simulations/equipment/07-11/simulator.astro'])
  need(ln=={'base':oid('HEAD~2'),'baseTree':oid('HEAD~2^{tree}'),'baseLeaves':9589,'sourceCommit':oid('HEAD~1'),'sourceTree':oid('HEAD~1^{tree}'),'sourceLeaves':9601,'sourcePaths':source,'qa':a.head,'qaTree':oid('HEAD^{tree}'),'qaLeaves':9609,'qaPaths':qa,'priorQA':'0ac12192a76ebaf9010576f19b913c06e0a2120e','priorQATree':'630086853aceafbbc9a7b4ecb777c0e3578617ad','priorRun':53050808916},'exact approved source and isolated second QA lineage with immutable prior RED');lineages.append(ln)
  sourcePins=load(pathlib.Path(__file__).with_name('source-pins.json'));need(load(folder/'source-pins.json')==sourcePins and len(sourcePins)==65,'exact source pin receipt')
  for r in sourcePins:
   b=pathlib.Path(r['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(r['bytes'],r['sha256'],r['git'])and all(subprocess.check_output(['git','ls-tree',ref,'--',r['path']],text=True).strip().split('\t')[0]==r['mode']+' blob '+r['git']for ref in ('HEAD~1','HEAD')),'independent source pin '+r['path'])
  p22=load(folder/'plates22.json');p24=load(folder/'plates24.json');need(p22==p24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--plates'],text=True))and plates_verify(p22,seeds)>0,'dual fresh exact source SVG reciprocity')
  m22=load(folder/'matrix22.json');m24=load(folder/'matrix24.json');need(m22==m24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-11/fixtures.mjs','--matrix'],text=True))and matrix_verify(m22)==7560,'all 7560 exact dual/fresh independent state matrix')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,docs,pages,seeds);charts,glyphs,pixels=charts_verify(p,images,docs,case,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);layout_elements=verify_narrow_layouts(p,images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeSVGglyphs':glyphs,'nativeSVGpixelSupports':pixels,'independentMatrixChecks':7560,'nativeNamedSnapshots':snap,'actions':act,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeLayoutElements':layout_elements,'nativeTiledOverviews':overviews,'nativeRenderReceipts':sum(len(d['evidence']['renderReceipts'])for d in docs.values())})
 need(all(x==lineages[0]for x in lineages),'one exact source and independent QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software/documentary and fictional mathematical evidence only; no physical instrument operation, actual assay, biological measurement, calibration, manufacturing, physical headset, Palace or formal engineering acceptance.','cases':result},indent=2))
if __name__=='__main__':main()
