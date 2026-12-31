"""Independently verify complete native Incucyte S3 evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess,base64
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/07-05/current/';KEY='bts.07-05.independent-mask-review-journal.v1';SCHEMA=KEY;FIXTURE='BTS-STATIC-GRAPHIC-01+S3-ABSTRACT-FOUR-WELL-MASKS-001'
LEGACY='/simulations/equipment/07-05/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/07-05/graphic.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>Incucyte S3 QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-07-05-incucyte-fourth-8c3daf'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'documentaryOnly':True,'independentAuthoredFixturesOnly':True,'physicalOperation':False,'acquiredImagery':False,'biological':False,'calibrated':False,'growthPrediction':False,'segmentationAlgorithm':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
SOURCES={'model':'7ac928dea1a14e5464c05aedf3fb3d273353fd46446bc49e585109b91d07432b','history':'ba3af9c8f130f15b519146a4bb46cd3db265bf6ee873e2a1a4c59a8721070c89','solver':'dd1d5a62dea36249ad1d7746e8c0cd2d1ce0f668141d773daa18afac277e7e76','masks':'87b2defac6b09e5cee2a006480030a750c831c9239d2a4e958efb741ef86786a','example':'c36c9c1fb0446bc376c4d499fb0558ee22b7dd6f0f908c93784ec8b735703db8','interaction':'96660c8250ecdfaa80c947fda4c2fb79e09642c57e2a0fb2d5562c4c2ea128a9'}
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
WELLS=['W1','W2','W3','W4'];GROUPS=['all',*WELLS];POLICIES=['provided','withhold-W4']
COUNTS=[[16,28,0,42],[24,20,8,None],[32,0,16,48],[40,36,None,56],[None,48,32,64],[24,40,40,None],[16,24,48,16]]
def blank():return {'sequence':0,'sealed':False,'region':'A','frame':0,'well':'all','policy':'provided'}
def state(raw):
 s=blank();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw,object_pairs_hook=unique_pairs);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint']and all(d[k]==v and (not isinstance(v,dict)or list(d[k])==list(v))for k,v in head.items())and len(units(raw))*2<=262144 and isinstance(d['events'],list)and len(d['events'])<=160,'exact source-bound canonical journal')
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed']and(i<159 or e['action']=='seal'),'typed journal sequence');a,v=e['action'],e['value']
  if a in ('reset','seal','advance','rewind'):
   need(v is None,'null action payload')
   if a=='reset':s=blank()
   elif a=='seal':s['sealed']=True
   elif a=='advance':need(s['frame']<6,'last authored frame');s['frame']+=1
   elif a=='rewind':need(s['frame']>0,'first authored frame');s['frame']-=1
  elif a=='frame':need(type(v)is int and 0<=v<=6,'authored frame');s['frame']=v
  elif a=='well':need(v in GROUPS,'well selection');s['well']=v
  elif a=='policy':need(v in POLICIES,'missing policy');s['policy']=v
  elif a=='review':need(v in ('A','B','U'),'original graphic region');s['region']=v
  else:raise AssertionError('unknown action')
  s['sequence']=i+1
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s),'exact independent checkpoint');return d
def summary(frame,selection,policy):
 need(type(frame)is int and 0<=frame<=6 and selection in GROUPS and policy in POLICIES,'exact authored mask selector')
 rows=[]
 for i,w in enumerate(WELLS):
  k=None if policy=='withhold-W4'and w=='W4'else COUNTS[frame][i];m=None if k is None else [int((13*j+11*frame+17*i)%64<k)for j in range(64)]
  if m is not None:need(sum(m)==k,'exact independent occupied cells')
  rows.append({'well':w,'selected':selection in ('all',w),'mask':m,'known':m is not None,'marked':k,'pixels':64,'fraction':None if k is None else k/64})
 q=[w for w in rows if w['selected']];known=[w for w in q if w['known']];total=len(q)*64;observed=len(known)*64;marked=sum(w['marked']for w in known)
 return {'frame':frame,'selection':selection,'policy':policy,'wells':rows,'total':total,'observed':observed,'unobserved':total-observed,'marked':marked if observed else None,'occupied':marked/observed if observed else None,'coverage':observed/total,'lower':marked/total,'upper':(marked+total-observed)/total,'complete':observed==total}
def series(selection,policy):
 keys=['frame','occupied','coverage','lower','upper','observed','total','marked'];return [{k:r[k]for k in keys}for r in (summary(i,selection,policy)for i in range(7))]
def matrix_verify(rows):
 need(rows==[{'policy':p,'selection':w,'frames':[summary(i,w,p)for i in range(7)],'series':series(w,p)}for p in POLICIES for w in GROUPS],'exact independent 70 authored frame/selection/policy combinations');return 70
def independent_report(raw):
 s=state(raw)['checkpoint'];region=s['region'];rect={'A':[2,4,18,20],'B':[22,4,38,20],'U':[6,6,16,14]}[region];n=(rect[2]-rect[0])*(rect[3]-rect[1]);k={'A':48,'B':0,'U':None}[region]
 orig={'schema':'bts.static-graphic-review.v1','sampleId':'BTS-STATIC-GRAPHIC-01','revision':1,'sourceType':'Immutable author-designed nonbiological printed graphic and supplied region masks; not acquired imagery.','coordinateFrame':'Zero-based [x0,y0,x1,y1), image pixels from top left, +Y down.','dimensionsPx':[40,24],'pitchMm':.25,'region':region,'regionBoundsPx':rect,'regionPixels':n,'maskStatus':'absent'if k is None else'present','markedPixels':k,'markedFraction':None if k is None else k/n,'markedAreaMm2':None if k is None else k*.25**2}
 return {'schema':'bts.07-05.independent-mask-review-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':orig,'graphic':{'width':40,'height':24,'ink':[int(5<=x<13 and 8<=y<14)for y in range(24)for x in range(40)]},'current':summary(s['frame'],s['well'],s['policy']),'series':series(s['well'],s['policy'])}
def fmt(v):
 if v is None:return '—'
 return format(v,'.7g')
def fixed(v,d):
 from decimal import Decimal,ROUND_HALF_UP
 return format(Decimal.from_float(v).quantize(Decimal(1).scaleb(-d),rounding=ROUND_HALF_UP),'f')
def pct(v):return 'Unknown'if v is None else fixed(v*100,2)+'%'
def expected_labels(raw):
 s=state(raw)['checkpoint'];r=independent_report(raw);o=r['original'];c=r['current']
 return {'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'region':o['region'],'region-status':'Reference mask present'if o['maskStatus']=='present'else'Reference mask absent','region-marked':'Unknown'if o['markedPixels']is None else str(o['markedPixels'])+' / '+str(o['regionPixels']),'region-fraction':pct(o['markedFraction']),'region-area':'Unknown'if o['markedAreaMm2']is None else fmt(o['markedAreaMm2'])+' synthetic mm²','frame-label':str(s['frame'])+' / 6','selection':s['well'],'policy-label':'Provided masks'if s['policy']=='provided'else'W4 additionally withheld','mask-observed':str(c['observed'])+' / '+str(c['total'])+' abstract units','mask-marked':'Unknown'if c['marked']is None else str(c['marked']),'mask-fraction':pct(c['occupied']),'mask-coverage':pct(c['coverage']),'mask-range':pct(c['lower'])+' – '+pct(c['upper'])}
PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','masks.mjs','charts.mjs','station.css','manifest.json']}|{'/equipment/07-05/incucyte-s3.glb','/equipment/07-05/front-reference.webp','/equipment/07-05/graphic.mjs','/equipment/07-05/example-review.json','/equipment/07-05/xr.json','/simulations/crystal-palace/working-models/07-05.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/07-05/front-reference.webp':(12516,'6e28957fd86b9c4218e107a67070d0fc44f6c41f41dd6149494168c51dc61e7f')}
OPTIONAL=set(LEGACY_IMAGES)|{ROOT+'manifest.json','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/favicon.ico','/favicon-16.png','/favicon-32.png','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/urw-base35/C059-Roman.otf'}
REQUIRED=PUB-OPTIONAL
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and d is not None and urllib.parse.urlsplit(d['frame']['url']).path in (LEGACY.removesuffix('index.html'),ROOT) and legacy is (urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')) and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
CURRENT_DOC=ROOT+'index.html'
CURRENT_FETCH={ROOT+'masks.mjs',SOLVER,'/equipment/07-05/incucyte-s3.glb','/equipment/07-05/example-review.json','/equipment/07-05/xr.json','/simulations/crystal-palace/working-models/07-05.glb.gz'}
CURRENT_IMPORTS={ROOT+'app.mjs':{CURRENT_DOC},ROOT+'session.mjs':{ROOT+'app.mjs'},ROOT+'rig.mjs':{ROOT+'app.mjs'},ROOT+'pointer.mjs':{ROOT+'app.mjs'},ROOT+'original-model.mjs':{ROOT+'app.mjs',ROOT+'rig.mjs'},ROOT+'masks.mjs':{ROOT+'app.mjs',ROOT+'session.mjs'},ROOT+'charts.mjs':{ROOT+'app.mjs'},'/vendor/three/three.module.js':{ROOT+'app.mjs',ORBIT},'/vendor/three/three.core.js':{'/vendor/three/three.module.js'},ORBIT:{ROOT+'app.mjs'}}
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
def direct_import(origin,ini,path,parents,build,target=None):
 if not isinstance(ini,dict)or set(ini)!={'type','url','lineNumber','columnNumber'}or ini['type']!='script' or type(ini['lineNumber'])is not int or type(ini['columnNumber'])is not int:return False
 source=source_path(ini['url'],origin)
 if source not in parents or source is None:return False
 f=(build/source.lstrip('/')).resolve()
 if not f.is_relative_to(build.resolve())or not f.is_file():return False
 if not query_allowed(source,urllib.parse.urlsplit(ini['url']).query,source.startswith('/_astro/')):return False
 t=target or origin.geturl()+path
 try:return json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--import-check',str(f),ini['url'],t,str(ini['lineNumber']),str(ini['columnNumber'])],text=True,stderr=subprocess.DEVNULL)) is True
 except (subprocess.SubprocessError,ValueError):return False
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
  if path in CURRENT_FETCH and typ=='Fetch':
   frames=initiator_frames(ini);pointer_url=origin.geturl()+ROOT+'pointer.mjs';app_url=origin.geturl()+ROOT+'app.mjs?viewer-theme=1';need((urls is None or {pointer_url,app_url}<=urls) and {ROOT+'pointer.mjs',ROOT+'app.mjs'}<=paths and typ=='Fetch'and kind=='script'and len(frames)>=2 and frames[0].get('url')==pointer_url and frames[0].get('functionName')=='verifiedBytes'and frames[0].get('lineNumber')==79 and any(x.get('url')==app_url and x.get('lineNumber')==194 for x in frames[1:]),'exact current verified source fetch dependency and pinned source stack');return
  if path in CURRENT_IMPORTS:
   parents=CURRENT_IMPORTS[path]&paths;need(typ=='Script' and (kind=='parser'and path==ROOT+'app.mjs'and actual=={CURRENT_DOC} and CURRENT_DOC in paths or kind=='script' and (urls is None or ini.get('url') in urls) and direct_import(origin,ini,path,parents,build,r['url'])),'exact current module dependency, static parent and literal native line');return
  if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={CURRENT_DOC},'exact current document script');return
  if path in {ROOT+'station.css','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'}:need(typ=='Stylesheet'and kind=='parser'and actual=={CURRENT_DOC},'exact current document stylesheet');return
  if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={CURRENT_DOC} or ini=={'type':'other'} and not actual) and literal_document_image(CURRENT_DOC,path,build),'exact finite current documentary image owner and source literal');return
  if path.startswith('/fonts/'):
   styles={ROOT+'station.css','/styles/technical-publication.css','/styles/theme.css','/styles/viewer-theme.css'}
   need(typ=='Font'and kind=='parser'and any(x in styles and path.encode() in pathlib.Path('public'+x).read_bytes()for x in actual),'exact current font source CSS URL');return
  raise AssertionError('unrecognized current resource dependency '+path)
 # Legacy script parent must be an exact admitted URL of this native document, not merely its query-stripped path.
 if kind=='script' and urls is not None:actual={source_path(x,origin)for x in initiator_urls(ini)if x in urls}-{None}
 # Legacy entry: only exact fresh rebuilt assets and literal direct dependency
 # or the known generated station loader. No unrestricted source classes.
 generated=lambda x:bool(x and re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',x))
 def literal(x,dependency):
  if x not in paths or not x:return False
  dest=(build/x.lstrip('/')).resolve()
  if not dest.is_relative_to(build.resolve())or not dest.is_file():return False
  b=dest.read_bytes();return dependency.encode() in b or ('./'+dependency.rsplit('/',1)[-1]).encode() in b and generated(dependency)
 if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={LEGACY} or ini=={'type':'other'} and not actual) and literal_document_image(LEGACY,path,build),'exact finite lazy legacy documentary image owner and source literal');return
 if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={LEGACY},'exact legacy document script');return
 if path in ('/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'):need(typ=='Stylesheet'and kind=='parser'and actual=={LEGACY},'exact legacy document stylesheet');return
 if path in {SOLVER,'/equipment/07-05/incucyte-s3.glb'}:
  if path==SOLVER:need(typ=='Script'and kind=='script'and any((generated(x)or x==LEGACY)and literal(x,'graphic.mjs')for x in actual),'legacy original actual graphic import')
  elif path.endswith('exhibit.json'):need(typ=='Fetch'and kind=='script'and SOLVER in actual,'legacy actual solver fetch')
  else:need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path.rsplit('/',1)[-1])for x in actual),'legacy generated exact station fetch')
  return
 if path=='/search-index.json':need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path)for x in actual),'legacy search source dependency');return
 if path.startswith('/fonts/')or path.endswith(('.woff','.woff2')):
  need(typ=='Font'and kind=='parser'and any(literal(x,path)for x in actual),'actual legacy font CSS source dependency');return
 if generated(path)or path.startswith('/vendor/three/'):
  need(typ==('Stylesheet'if path.endswith('.css')else'Script')and kind in ('parser','script')and (direct_import(origin,ini,path,{x for x in paths if generated(x)or x.startswith('/vendor/three/')},build,r['url']) and (urls is None or ini.get('url')in urls) if kind=='script'and 'url'in ini and 'stack'not in ini else any(literal(x,path)for x in actual)),'actual legacy generated literal dependency');return
 raise AssertionError('unrecognized legacy resource dependency '+path)
def exact_local_data(origin,r,d,paths,build):
 need(d and r['type']=='Image'and r['url'].startswith('data:image/')and r['documentURL']==d['frame']['url'],'native local image exact frame role')
 # A finite literal from the exact already admitted source body, and exact
 # native initiator stack; never infer local data from an arbitrary prefix.
 ini=r['initiator'];need(ini.get('type')=='script','native local image stack')
 owners={source_path(x,origin)for x in initiator_urls(ini)}-{None}
 matches=[]
 for x in owners&paths:
  dest=(build/x.lstrip('/')).resolve()
  if dest.is_relative_to(build.resolve())and dest.is_file()and any(q+r["url"].encode()+q in dest.read_bytes()for q in (bytes([34]),bytes([39]),bytes([96]))):matches.append(x)
 need(len(matches)==1,'exact single source-owned finite local image literal and stack')
def exact_body(origin,r,v,body,w,orbit,legacy=False):
 u=urllib.parse.urlsplit(r['url']);p=u.path+'index.html'if u.path.endswith('/')else u.path
 need(r['url']==v['url']and r['method']=='GET'and v['status']==200 and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.fragment and p==body['path'] and query_allowed(p,u.query,legacy),'native exact URL/body owner')
 need(r['type']==v['type'] and r['loader']==v['loader']and(v['frame']is None or r['frame']==v['frame']),'native response role/frame/loader')
 exact=(body.get('bytes'),body.get('sha256'))==(w['bytes'],w['sha256'])
 bom=p==ORBIT and body.get('representation')=='decoded-text'and(body.get('bytes'),body.get('sha256'))==(38794,TEXT_SHA)and(w['bytes'],w['sha256'])==(38797,BOM_SHA)and(orbit['bytes'],orbit['sha256'])==(38797,BOM_SHA)
 need((exact or bom) and body.get('representation')in('decoded-text','base64-bytes'),'native exact source body '+p);return p
def held_reference(page,d,named,pin,case):
 # Source-owned lazy image, actual native resource timeline and exact current
 # document body; no synthetic fetch, later document or missing response body.
 ref=d['reference']
 required=case=='integrity' and page['label']in ('denied','poison')
 if not required:need(ref is None,'lazy held-source proof only in exact integrity documents');return
 path='/equipment/07-05/front-reference.webp';f=d['frame'];url=page['origin']+path
 need(type(ref)is dict and set(ref)=={'frame','loader','url','before','after','beforeOwner','afterOwner','timing'} and (ref['frame'],ref['loader'],ref['url'])==(f['id'],f['loaderId'],f['url']) and f['url']==page['origin']+ROOT,'exact current native lazy reference document')
 name={'denied':'storage-denied','poison':'poison-refused'}[page['label']]
 need(named['name']==name and (named['page'],named['frame'],named['loader'],named['url'])==(page['id'],f['id'],f['loaderId'],f['url']),'exact named held-source input snapshot')
 fields=('url','raw','rawUnits','writes','draws','phase','authority','hidden','dataHidden','actionDisabled','exportDisabled','importDisabled')
 core={k:named[k]for k in fields};need(named['phase']=='unknown'and named['authority']is False and named['hidden']is named['dataHidden']is named['actionDisabled']is named['exportDisabled']is named['importDisabled']is True and named['draws']==named['writes']==0,'actual fail-closed model before lazy documentary image')
 checks=d['flushChecks'];need(type(checks)is list and len(checks)==2,'initial and final repeated same-document HTTP flush checks')
 http=[i for i in d['ids']if urllib.parse.urlsplit(page['requests'][i]['url']).scheme in ('http','https')]
 for c in checks:
  need(type(c)is dict and set(c)=={'ids','httpIds','snapshot'} and c['ids']==d['ids']and c['httpIds']==http and all(i in page['responses'] and i in page['finished']and i in page['bodies'] and 'error'not in page['bodies'][i]for i in http),'both native current-document flushes possess complete unchanged actual HTTP identity and bodies')
 timeline=[named,ref['before'],ref['after'],checks[0]['snapshot'],d['evidence']['snapshot'],checks[1]['snapshot']]
 need(all({k:q[k]for k in fields}==core and type(q['ordinal'])is int and type(q['at'])in(int,float)and math.isfinite(q['at']) and q['ordinal']>=0 and q['at']>=0 for q in timeline)and all([q[k]for q in timeline]==sorted(q[k]for q in timeline)for k in ('ordinal','at')),'exact held-source raw/writes/draws and current owner chronology before both native HTTP flushes')
 base={'tag':'IMG','connected':True,'owner':True,'unique':True,'src':path,'resolved':url,'loading':'lazy','alt':'Original retained reference-based closed microscope, controller and detached chart reader render','width':'595','height':'410','parent':'FIGURE','caption':'Retained browser rendering, not a photograph or internal view.','visible':True}
 for o in (ref['beforeOwner'],ref['afterOwner']):
  need(type(o)is dict and set(o)==set(base)|{'currentSrc','complete','natural','rect','viewport'} and all(o[k]==v and (type(v)is not bool or o[k]is v)for k,v in base.items()),'exact native source-owned lazy IMG markup/owner, not foreign reference')
  need(type(o['complete'])is bool and o['currentSrc']in ('',url)and o['natural']in ([0,0],[596,410])and all(type(v)is int for v in o['natural']) and len(o['rect'])==4 and all(type(v)in(int,float)and math.isfinite(v)for v in o['rect']) and o['rect'][0]<o['rect'][2]and o['rect'][1]<o['rect'][3]and len(o['viewport'])==2 and all(type(v)is int and v>0 for v in o['viewport']),'actual native finite documentary image state')
 after=ref['afterOwner'];x,y,x2,y2=after['rect'];w,h=after['viewport']
 need(after['complete']is True and after['currentSrc']==url and after['natural']==[596,410] and max(0,x)<min(w,x2)and max(0,y)<min(h,y2),'actual current image decoded and scrolled into native viewport')
 t=ref['timing'];keys=('startTime','requestStart','responseStart','responseEnd')
 need(type(t)is dict and set(t)=={'name','entryType','initiatorType','startTime','requestStart','responseStart','responseEnd','decodedBodySize','encodedBodySize','transferSize'}and t['name']==url and t['entryType']=='resource'and t['initiatorType']=='img'and all(type(t[k])in(int,float)and math.isfinite(t[k])and t[k]>=0 for k in keys)and [t[k]for k in keys]==sorted(t[k]for k in keys)and t['responseEnd']<=ref['after']['at'] and t['decodedBodySize']==t['encodedBodySize']==12516 and type(t['decodedBodySize'])is type(t['encodedBodySize'])is type(t['transferSize'])is int and t['transferSize']>=12516,'genuine exact native IMG resource timing before complete owner and flush')
 ids=[i for i,r in page['requests'].items()if r['url']==url]
 need(len(ids)==1 and ids[0]in d['ids'],'one actual exact current documentary image request')
 i=ids[0];r,v,b,z=(page[k][i]for k in ('requests','responses','bodies','finished'))
 need(r['method']=='GET'and r['type']==v['type']=='Image'and r['documentURL']==f['url']and r['loader']==v['loader']==f['loaderId']and r['frame']==f['id']and v['frame']in (None,f['id'])and v['url']==url and v['status']==200 and r['initiator'].get('type')in ('parser','other')and not any(e['requestId']==i for e in page['failures']) and type(z['timestamp'])in(int,float)and math.isfinite(z['timestamp'])and z['timestamp']>0 and type(z['encodedDataLength'])in(int,float)and z['encodedDataLength']>=12516,'actual native current-loader source IMG response and finished receipt')
 need((pin['sourceBytes'],pin['sourceSha256'])==(pin['bytes'],pin['sha256'])==LEGACY_IMAGES[path] and b=={'path':path,'bytes':pin['bytes'],'sha256':pin['sha256'],'representation':'base64-bytes'},'exact same native image response body, no different document borrowing')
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
    exact_dependency(origin,r,resp[i],named,d,legacy,paths,build,{req[j]['url'] for j in d['ids'] if j in page['bodies']} if d else set())
    observed[i]=exact_body(origin,r,resp[i],page['bodies'][i],w,orbit,legacy);total+=1
   elif u.scheme=='blob':
    need(r['url'].startswith('blob:'+page['origin']+'/'),'foreign native blob')
    bs=[x for d in page['documents']for x in d['evidence']['blobs']if x['url']==r['url']];need(len(bs)==1,'exact native Blob owner');b=bs[0]
    need(b['size']==b['bytes']and b['revoked']>b['ordinal'],'native Blob lifecycle')
    if b['mime']=='text/javascript':need((b['bytes'],b['sha256'])==(pins[SOLVER]['bytes'],pins[SOLVER]['sha256']),'verified solver blob')
    else:
     files=load(p/'downloads.json');need(any(x['url']==r['url']and x['bytes']==b['bytes']and x['sha256']==b['sha256']and b['mime']==('application/octet-stream'if x['file']=='forensic.utf16le'else'text/csv'if x['file'].endswith('.csv')else'application/json')for x in files),'native export blob exact download MIME')
    failures=[x for x in fail if x['requestId']==i];need(i in fin or b['mime']!='text/javascript'and len(failures)==1 and failures[0].get('errorText')=='net::ERR_ABORTED','actual Blob terminal')
   elif u.scheme=='data':
    need(i in fin and d is not None and not any(x['requestId']==i for x in fail),'actual local data terminal');exact_local_data(origin,r,d,{source_path(req[j]['url'],origin)for j in d['ids']if j in page['bodies']},build)
   else:need(r['url']=='about:blank','unaccounted native non-HTTP request')
  need(set(observed)==set(page['bodies']) and set(page['serverBodies'])<=set(observed),'complete retained actual HTTP body roster')
  for d in page['documents']:
   f=d['frame'];u=urllib.parse.urlsplit(f['url']);identity=(page['id'],f['loaderId']);ev=d['evidence'];paths={observed[i]for i in d['ids']if i in observed}
   need(identity not in docs and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.query and not u.fragment and ev['snapshot']['url']==f['url'],'native document identity');docs[identity]=d
   if u.path==LEGACY.removesuffix('index.html'):
    need(d['reference'] is None,'no held current lazy evidence on legacy document')
    need(LEGACY in paths and '/equipment/07-05/incucyte-s3.glb'in paths and set(LEGACY_IMAGES)<=paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
   if u.path==PEER:need(d['reference'] is None,'no held current lazy evidence on peer');need(PEER in paths and ev['snapshot']['draws']==0 and not ev['writes'],'explicit QA peer only');continue
   need(u.path==ROOT and ROOT+'index.html'in paths  and all(x in PUB or x in ICONS for x in paths),'exact current source route only')
   named=next((x for x in load(p/'snapshots.json')if x['name']=={'denied':'storage-denied','poison':'poison-refused'}.get(page['label'])),None) if page['label'] in ('denied','poison')else None
   held_reference(page,d,named,pins['/equipment/07-05/front-reference.webp'],case)
   if page['label']in('denied','poison'):need(ev['snapshot']['draws']==0 and not ev['writes'],'source hold before admitted native drawing');continue
   need(ev['snapshot']['draws']>0 and REQUIRED<=paths,'complete native current source transport '+str(REQUIRED-paths));ready+=1
   own=[(observed[i],req[i]['type'])for i in d['ids']if i in observed];need(all(own.count((k,'Fetch'))==1 for k in CURRENT_FETCH) and all(own.count((k,'Script'))==1 for k in CURRENT_IMPORTS),'actual exact separate once-per-document verified fetch and static source module roster')
   ctx={x['id']:x for x in d['contexts']if x.get('auxData',{}).get('isDefault')is True and x.get('auxData',{}).get('frameId')==f['id']and x['origin']==page['origin']};need(len(ctx)==1,'actual default context')
   par=[x for x in page['scripts']if x.get('isModule')is True and x.get('bytes')==pins[SOLVER]['bytes']and x.get('sha256')==pins[SOLVER]['sha256']and x['executionContextId']in ctx and x['url'].startswith('blob:'+page['origin']+'/')]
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
  need(q['values']=={'frame':str(s['frame']),'well':s['well'],'policy':s['policy']}and not q['dataHidden'],'exact browser source controls/state')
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
 need(w['before']==a['raw']and w['raw']==b['raw']==w['readback']and w['rawUnits']==units(b['raw'])and a['ordinal']<w['ordinal']<=b['ordinal']and w['authority'] and not w['modal']and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack'],'actual native write prior/raw/readback/owner stack')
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
 need(focus=={'view':'detached','tag':'BUTTON'},'actual focused native detached view button')
 need(len(bl)==1 and bl[0]['trusted']is True and bl[0]['targetWindow']is False and bl[0]['view']=='detached' and bl[0]['tag']=='BUTTON' and any(x['type']=='pointerdown' and x['ordinal']<bl[0]['ordinal'] and any(y['type']=='pointerup' and y['pointerId']==x['pointerId'] and y['ordinal']>bl[0]['ordinal'] for y in es)for x in es),'actual native descendant blur between owned stationary mouse events and exact one source write')
def exact_client_width(scroll,width):
 client=scroll['client'];need(type(client)is int and 0<client<=width and 0<=width-client<=32 and scroll['doc']<=client and scroll['body']<=scroll['bodyClient']<=client and scroll['x']==0,'actual narrow page no horizontal overflow in real client width excluding native scrollbar gutter')
 return client
def exact_matte(r,g,ev):
 s=r['scene'];q=r['snapshot'];before=r['before'];matte=('#e8dfce'if r['theme']=='light'else'#302f2d');clr=r['matte']['clear']
 need(r['matte']['shared']==r['matte']['css']==matte and clr in ev['clears'] and clr==s['clear']and clr['context']==0 and clr['rgba']==g['expectedClear'] and clr['ordinal']<=s['renderOrdinal']<=q['ordinal'] and clr['ordinal']<=before['ordinal'],'exact pinned Three r182 float32 matte and native renderer context/ordinal')
 clears=ev['clears'];ords=[x['ordinal'] for x in clears];need(all(type(x)is int for x in ords) and ords==sorted(set(ords)) and [x for x in clears if x['context']==0 and x['ordinal']<=s['renderOrdinal']][-1:]==[clr],'latest same native context clear at admitted render ordinal');return bytes.fromhex(matte[1:])
def check_geometry(p,images,rays,docs,case,seeds):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json')
 images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/07-05/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and independently rerun reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact native geometry image/owner roster');initials=[r for r in load(p/'actions.json')if r.get('kind') in ('pointer-inert','focus-departure','synthetic-blur')];need([x['name']for x in a['initials']]==[x['name']for x in initials] and all(x['hit']['node']in(78,85) and x['hit']['action']=='review'and x['hit']['value']=='B' and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'reciprocal exact native initial source geometry for all pointer/focus comparisons')
 if case=='viewport':need([x['name']for x in a['viewport']]==['viewport-select','viewport-outer-first','viewport-zero','viewport-restore'] and a['viewport'][2]=={'name':'viewport-zero','parked':True} and abs(a['viewport'][1]['fieldWidth']-2.58)<1e-12 and abs(a['viewport'][3]['fieldWidth']-2.58)<1e-12 and a['viewport'][1]['backing']==a['viewport'][3]['backing']==[1200,400],'dual independently derived viewport geometry and passive anchor')
 else:need(a['viewport']==[],'no unrelated viewport proof')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','whole',seeds['normal']['raw'],'light')]
 elif case=='pointer':
  r3=next(x for x in rays if x['name']=='touch-switch')['after']['raw'];expected=[('pointer-history','history','front',r3,'light')]
 elif case=='visual':expected=[(f'{t}-{a0}-{v}',a0,v,seeds['visual']['raw'],t)for t in ('light','dark')for a0,vs in [('direct',['whole','front','rear','side','top','microscope','controller','detached']),('history',['whole','front','rear','side','top'])]for v in vs]
 elif case.startswith('narrow_'):expected=[(f"{case.split('_')[1]}-{t}-model",'direct','whole',seeds['visual']['raw'],t)for t in('light','dark')]
 else:expected=[]
 need([r['name']for r in images]==[x[0]for x in expected],'exact per-case actual model image roster')
 signatures={}
 for r,g,want in zip(images,a['images'],expected):
  expect_model(r,*want[1:]);im=png(p,r);s=r['scene'];q=r['snapshot'];d=doc(docs,q);ev=d['evidence'];before=r['before'];need(same(before,q) and r['native']=={k:q[k]for k in('page','loader','frame')}and s==r['afterScene']and r['geometry']==r['afterGeometry']and before['raw']==q['raw']==s['raw']and before['writes']==q['writes']and q['authority'] and q['phase'] in ('ready','sealed')and q['hidden']is False and q['draws']>0 and before['ordinal']<=q['ordinal'],'actual current renderer/source/readout/writer screenshot bracket')
  rgb=exact_matte(r,g,ev)
  need(g['asset']==s['asset']and g['view']==r['view']and g['theme']==r['theme']and g['raw']==q['raw']and g['sourceCount']==len(s['roster'])and len(g['samples'])==len(r['samples'])==81,'reciprocal native image role')
  fg=bg=fh=bh=0
  for v,h in zip(r['samples'],g['samples']):
   need(v['owner']=='s3mask-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor sample pixel and CPU owner')
   distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'actual native geometry silhouette and matte foreground/background proof')
  sig=(r['theme'],r['asset'],r['view'],tuple(s['camera']),tuple(s['projection']))
  if r['sha256']in signatures:need(signatures[r['sha256']]==sig,'unrelated duplicate native model image')
  signatures[r['sha256']]=sig
 want_rays=['normal-source-A','normal-source-B','normal-source-U']if case=='normal'else['mouse-switch','pen-switch','touch-switch']if case=='pointer'else[]
 need([r['name']for r in rays]==want_rays,'exact native detached original review key roster')
 for i,(r,g)in enumerate(zip(rays,a['rays'])):
  value=['A','B','U'][i];need(r['action']==value and r['scene']['renderOrdinal']<=r['before']['ordinal'] and r['afterScene']['renderOrdinal']<=r['after']['ordinal'] and r['view']=='detached' and r['theme']=='light'and r['scene']['asset']==r['afterScene']['asset']=='direct'and g['hit']['node']==g['afterHit']['node'] and g['hit']['node']in(77+i,84+i)and g['hit']['action']==g['afterHit']['action']=='review'and g['hit']['value']==g['afterHit']['value']==value and g['hit']['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid'],'actual reciprocal original detached source action')
  a0,b0=r['before'],r['after'];w=delta(docs,a0,b0,'review',value);ev=doc(docs,a0)['evidence'];kind=r['kind'];need(kind==('mouse'if case=='normal'else['mouse','pen','touch'][i]),'exact native pointer kind')
  es=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['id']=='s3mask-model' and e['tag']=='CANVAS' and e['canvasTarget'] is True and e['pointOwner'] is True and e['type']in('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==a0['raw']and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary'] is True)
  need(any(x['type']=='pointerdown'and x['buttons']==1 and x['button']==0 and any(y['type']=='pointerup'and y['buttons']==0 and y['button']==0 and y['pointerId']==x['pointerId']and y['ordinal']>x['ordinal']for y in es)for x in es),'genuine actual same-owner pointer down/up')
  if r['name']=='normal-source-A':
   bl=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='detached'and e['tag']=='BUTTON'and e['targetWindow'] is False and e['raw']==a0['raw']);exact_descendant_blur(r['focus'],es,bl)
  need(b0['labels']['feature'].startswith('Detached original graphic review '+value),'actual source selection label')
 return len(images),len(rays)
FONT_PATHS={f'S3 {f}/{w}':path for f,path in [('Century','public/fonts/urw-base35/C059-Roman.otf'),('Gothic','public/fonts/urw-base35/URWGothic-Demi.otf'),('Condensed','public/fonts/bodoni/BodoniMT-Compressed.ttf')]for w in ('400','700')}
FONT_PATHS['S3 Century/700']='public/fonts/urw-base35/C059-Roman.otf'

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
SERIES_LINKS=[('/simulations/equipment/','Equipment register'),('/simulations/equipment/07-05/','07-05'),('/simulations/equipment/07-05/simulator/','Original exhibit')]
def native_underlined_stem(im,box,m,role,ordinal,target,bg,key):
 need(role in ('nav','series')and m['text']in ('i','l')and key=='S3 Gothic/400'and m['size']==(16 if role=='nav'else 15)and m['link']is True and m['owner']['tag']=='A'and m['owner']['contained']is True and m['kind']=='native-range'and m['opacity']==1,'only exact native S3 Gothic regular source-owned link stem')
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
 need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==scene and before['raw']==after['raw']==q['raw'] and before['rawUnits']==after['rawUnits']==units(q['raw']) and before['authority'] and after['authority'] and before['writes']==after['writes']==q['writes'] and q['ordinal']<=before['ordinal']<=after['ordinal']<=ev['snapshot']['ordinal'],'actual overview native source owner')
 r=initial['rect'];width,height,dpr=initial['viewport'];box=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])];client=initial['doc'][2]
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':('CANVAS'if x['selector']=='#s3mask-raster'else'svg'if x['selector']in('#s3mask-tile','#s3mask-trace')else'SECTION'),'id':x['selector'][1:]if x['selector'].startswith('#')else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
 exact_client_width({'doc':initial['doc'][0],'body':initial['doc'][3],'client':client,'bodyClient':initial['doc'][4],'x':initial['scroll'][0]},width)
 out=reader(p,x);need(out.size==(box[2]-box[0],box[3]-box[1]) and x['tiles'],'actual overview exact full extent')
 row=box[1];last=before
 for i,t in enumerate(x['tiles']):
  need(t['file']==f"overview-tile-{x['name']}-{i:02d}-{t['sha256']}.png" and t['bitmap']==[width,height],'native overview viewport identity')
  pre,post=t['before'],t['after'];a,b=t['beforeState'],t['afterState']
  need(pre==post and all(pre[k]==initial[k] for k in initial if k!='scroll') and t['beforeScene']==t['afterScene']==scene and t['frame']==n['frame'] and t['loader']==n['loader'] and a['raw']==b['raw']==q['raw'] and a['rawUnits']==b['rawUnits']==units(q['raw']) and a['authority'] and b['authority'] and a['writes']==b['writes']==q['writes'] and a['url']==b['url']==ev['snapshot']['url'] and last['ordinal']<=a['ordinal']<=b['ordinal']<=after['ordinal'] and last['at']<=a['at']<=b['at']<=after['at'],'actual native overview stable tile/layout/current custody')
  sx,sy=pre['scroll'];need(sx==0 and type(sy)is int and sy<=row<sy+height,'exact native overview scroll row')
  end=min(box[3],sy+height);clip=[box[0],row-sy,box[2],end-sy];dest=[0,row-box[1]]
  need(t['clip']==clip and t['dest']==dest and end>row,'exact non-overlapping native overview row coverage')
  im=reader(p,t);want=im.crop(clip);got=out.crop((0,dest[1],out.width,dest[1]+want.height));need(ImageChops.difference(want,got).getbbox() is None,'exact actual viewport pixels compose full overview')
  row=end;last=b
 need(row==box[3],'native overview complete bottom extent')
def verify_overviews(p,rows,images,docs,case):
 charts=[r for r in images if r['kind']=='chart'];expected=[('plot-'+r['name'],r['theme'],'#s3mask-'+r['id'])for r in charts]
 if case.startswith('narrow_'):
  width=int(case.split('_')[1]);expected=[]
  for theme in ('light','dark'):
   expected += [('plot-'+r['name'],theme,'#s3mask-'+r['id'])for r in charts if r['theme']==theme]
   expected += [(f'{width}-{theme}-{name}',theme,sel)for name,sel in [('chart','#s3mask-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact native full chart and narrow overview roster')
 for x in rows:
  models=[r for r in images if r['kind']=='model'and r['theme']==x['theme']];need(models,'actual overview model scene');model=models[-1]
  need(x['file']=='overview-'+x['name']+'.png','exact native overview filename');verify_overview(p,x,model,docs)
 return len(rows)
def rgb_css(s):
 a=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(a,'native CSS RGB');return tuple(map(int,a.groups()))
def expected_plate(id,r,narrow):
 out=[]
 def e(tag,a,text=None):out.append((tag,a,text))
 def rect(x,y,w,h,fill,**a):e('rect',{'x':x,'y':y,'width':w,'height':h,'fill':fill,**a})
 def tx(x,y,text,a=None):
  a=dict(a or {});st=a.get('font-size')
  if st:a['style']=f'font-size: {st}px;'
  e('text',{'x':x,'y':y,**a},str(text))
 def ln(x,y,X,Y,**a):e('line',{'x1':x,'y1':y,'x2':X,'y2':Y,**a})
 if id=='tile':
  for i,w in enumerate(r['current']['wells']):
   x=15 if narrow else 23+i%2*311;y=20+(i if narrow else i//2)*244
   rect(x,y,290,230,'var(--paper)',stroke='var(--accent)'if w['selected']else'var(--rule)',**{'stroke-width':4 if w['selected']else 2});tx(x+12,y+31,w['well']+(' · selected'if w['selected']else''))
   for k in range(64):
    A=x+16+k%8*20;B=y+43+k//8*20
    rect(A,B,19,19,'var(--accent)'if w['mask']is not None and w['mask'][k]==1 else'var(--panel)',stroke='var(--rule)',**{'stroke-width':.65})
    if not w['known']:ln(A+3,B+3,A+16,B+16,stroke='var(--rule)',**{'stroke-width':1.2})
   tx(x+184,y+75,'known'if w['known']else'absent',{'font-size':21});tx(x+184,y+112,str(w['marked'])+'/64'if w['known']else'—/64',{'font-size':21});tx(x+184,y+148,fixed(100*w['fraction'],1)+'%'if w['known']else'unknown',{'font-size':20})
 elif id=='trace':
  left,dx=(72,36)if narrow else(95,80);right=left+6*dx;xx=lambda f:left+f*dx;yy=lambda v:340-v*250
  for v in (0,.25,.5,.75,1):ln(left,yy(v),right,yy(v),**{'class':'gridline'});tx(left-12,yy(v)+8,str(int(v*100))+'%',{'text-anchor':'end','font-size':20})
  for a in r['series']:
   x=xx(a['frame']);ln(x,90,x,340,**{'class':'gridline'});tx(x,371,a['frame'],{'text-anchor':'middle','font-size':20});ln(x,yy(a['lower']),x,yy(a['upper']),stroke='var(--accent)',**{'stroke-width':6,'stroke-opacity':.55});ln(x-7,yy(a['lower']),x+7,yy(a['lower']),stroke='var(--accent)',**{'stroke-width':2});ln(x-7,yy(a['upper']),x+7,yy(a['upper']),stroke='var(--accent)',**{'stroke-width':2})
  for a,b in zip(r['series'],r['series'][1:]):
   ln(xx(a['frame']),yy(a['coverage']),xx(b['frame']),yy(b['coverage']),stroke='var(--ink)',**{'stroke-width':3,'stroke-dasharray':'8 5'})
   if a['occupied']is not None and b['occupied']is not None:ln(xx(a['frame']),yy(a['occupied']),xx(b['frame']),yy(b['occupied']),stroke='var(--accent)',**{'stroke-width':3})
  for a in r['series']:
   rect(xx(a['frame'])-5,yy(a['coverage'])-5,10,10,'var(--ink)')
   if a['occupied']is not None:e('circle',{'cx':xx(a['frame']),'cy':yy(a['occupied']),'r':6,'fill':'var(--accent)'})
  x=xx(r['current']['frame']);ln(x,80,x,349,stroke='var(--ink)',**{'stroke-width':2})
  if narrow:tx(160,32,'Authored frame index',{'text-anchor':'middle','font-size':21});tx(160,56,'Not elapsed time',{'text-anchor':'middle','font-size':20})
  else:tx(335,51,'Authored frame index; not elapsed time',{'text-anchor':'middle','font-size':21})
 else:raise AssertionError('unknown artificial SVG')
 return out
def attrs_match(actual,expected):
 need(set(actual)==set(expected),'exact source SVG attribute roster')
 for k,v in expected.items():
  q=actual[k]
  if type(v)in(int,float):need(abs(float(q)-v)<1e-8,'exact source SVG number '+k)
  else:need(q==v,'exact source SVG attribute '+k)
def source_raster_palette(theme):
 return {'paper':(240,233,217),'panel':(231,223,207),'ink':(37,37,34),'mark':(128,83,39),'grid':(201,189,168)}if theme=='light'else{'paper':(37,36,32),'panel':(48,46,41),'ink':(243,233,210),'mark':(213,173,115),'grid':(101,93,80)}
def raster_base(report,palette,x,y):
 i=(x-64)//12;j=(y-45)//12
 return palette['mark'if report['graphic']['ink'][j*40+i]else'panel']if 0<=i<40 and 0<=j<24 else palette['paper']
def blend_alpha(pixel,base,fg,tolerance=6):
 d=[a-b for a,b in zip(fg,base)];den=sum(x*x for x in d);need(den>0,'source palette contrast')
 alpha=sum((v-b)*x for v,b,x in zip(pixel,base,d))/den
 return alpha if max(abs(v-b-alpha*x)for v,b,x in zip(pixel,base,d))<=tolerance else-1
def raster_region(report):
 x,y,X,Y=report['original']['regionBoundsPx'];return 64+12*x,45+12*y,64+12*X,45+12*Y
def region_samples(report):
 x,y,X,Y=raster_region(report);w=X-x;h=Y-y;solid=report['original']['maskStatus']=='present';out=[]
 for edge,(start,delta,length,offset)in enumerate([((x,y),(1,0),w,0),((X,y),(0,1),h,w),((X,Y),(-1,0),w,w+h),((x,Y),(0,-1),h,2*w+h)]):
  for i in range(3,length-3):
   d=i+.5;phase=(offset+d)%14
   if solid:marked=True
   elif 2<=phase<=7:marked=True
   elif 10.5<=phase<=12.5:marked=False
   else:continue # source dash butt edges deliberately exclude antialias transitions
   sx=start[0]+delta[0]*d;sy=start[1]+delta[1]*d
   # Two central pixels straddle the exact integer-coordinate source edge.
   pts=[(math.floor(sx),int(sy)-1),(math.floor(sx),int(sy))]if delta[0]else[(int(sx)-1,math.floor(sy)),(int(sx),math.floor(sy))]
   out.append({'edge':edge,'marked':marked,'center':(sx,sy),'pixels':pts})
 return out
def grid_samples(report,palette):
 x,y,X,Y=raster_region(report)
 def covered(a,b):
  return ((abs(a-x)<=3 or abs(a-X)<=3)and y-3<=b<=Y+3)or((abs(b-y)<=3 or abs(b-Y)<=3)and x-3<=a<=X+3)
 out=[]
 for kind,n,other in [('vertical',41,24),('horizontal',25,40)]:
  for i in range(n):
   for j in range(other):
    xx,yy=(64+12*i,45+12*j+6)if kind=='vertical'else(64+12*j+6,45+12*i)
    if covered(xx,yy):continue
    pts=[(xx-1,yy),(xx,yy)]if kind=='vertical'else[(xx,yy-1),(xx,yy)]
    # Source sequential fillRect followed by strokeRect at exact pixel boundary:
    # first interior neighbor receives two fractional edge strokes; second
    # receives one after its fill. Exterior edges receive one only.
    expected=[.399375 if 0<i<n-1 else .225,.225]
    out.append({'kind':kind,'index':i,'center':(xx,yy),'pixels':pts,'bases':[raster_base(report,palette,*p)for p in pts],'alpha':expected})
 return out
@functools.lru_cache(maxsize=32)
def canvas_font():
 return ImageFont.truetype(FONT_PATHS['S3 Gothic/400'],28)
def canvas_font_metrics(text):
 f=canvas_font();width=f.getlength(text);l,t,r,b=f.getbbox(text,anchor='ls');m=f.getmask(text).getbbox()
 if not m:return {'width':width,'left':0,'right':0,'ascent':0,'descent':0}
 return {'width':width,'left':-(l+m[0]),'right':l+m[2],'ascent':-(t+m[1]),'descent':t+m[3]}
def text_metrics(actual,expected,widthtol=.35,inktol=1.5):
 need(set(actual)==set(expected) and all(type(actual[k])in(int,float)and math.isfinite(actual[k])for k in actual),'finite actual native font metrics domain')
 for k,v in expected.items():need(abs(actual[k]-v)<=(widthtol if k=='width'else inktol),'actual native pinned font advance/ink extent '+k)
def source_gap_grid_alpha(p):
 # Independent exact area coverage of the original row-major fillRect /
 # 0.45px mitered strokeRect sequence, including transverse corners. Each
 # later own-cell fill erases earlier strokes on this pixel; remaining
 # strokes share the pinned grid color and compose by 1-product(1-alpha).
 x,y=p;i=(x-64)//12;j=(y-45)//12;total=0.
 def area(a,b,c,d):return max(0,min(x+1,c)-max(x,a))*max(0,min(y+1,d)-max(y,b))
 for J in range(max(0,j-1),min(24,j+2)):
  for I in range(max(0,i-1),min(40,i+2)):
   X,Y=64+12*I,45+12*J;h=.225
   if I==i and J==j:total=0.
   alpha=area(X-h,Y-h,X+12+h,Y+12+h)-area(X+h,Y+h,X+12-h,Y+12-h)
   total=1-(1-total)*(1-alpha)
 return total
def gap_grid_valid(report,sample,p,actual):
 expected=source_gap_grid_alpha(p)
 if expected>=.22 and max(.09,expected-.13)<=actual<=expected+.14:return True
 # Actual first light Chromium backing: the row-major strokeRect upper-edge
 # corner AA combines only a single edge at the first pixel, and two edges
 # at the preceding cell's last pixel. This is not a color or dash waiver.
 x,y=p;xm=(x-64)%12;ym=(y-45)%12
 if report['original']['region']!='U' or report['original']['maskStatus']!='absent' or sample['marked'] is not False or p not in sample['pixels'] or not (64<=x<544 and 45<=y<333) or ym!=0 or xm not in (0,11):return False
 alt=.225 if xm==0 else .399375;ideal=.399375 if xm==0 else .534515625
 return abs(expected-ideal)<=.00001 and abs(actual-alt)<=.04
def raster_geometry_verify(im,report,palette):
 samples=grid_samples(report,palette)
 for s in samples:
  for p,base,want in zip(s['pixels'],s['bases'],s['alpha']):
   alpha=blend_alpha(im.getpixel(p),base,palette['grid'])
   # Rasterizer edge coverage may quantize the independently predicted
   # fractional alpha; remain bound to the exact two source positions and
   # source palette, never treat an erased/shifted line as background.
   need(max(.09,want-.13)<=alpha<=want+.14,'actual source grid exact boundary position and coverage')
 edges=region_samples(report);counts={}
 for s in edges:
  marked=s['marked'];hits=[max(abs(v-b)for v,b in zip(im.getpixel(p),palette['ink']))<=12 for p in s['pixels']]
  need(all(hits)if marked else not any(hits),'actual original exact region solid/dashed perimeter, supplied vs absent mask')
  if not marked:
   for p in s['pixels']:
    actual=blend_alpha(im.getpixel(p),raster_base(report,palette,*p),palette['grid']);need(gap_grid_valid(report,s,p,actual),'actual dash gap retains exact source sequential fractional grid/base palette, including only verified U upper-corner AA')
  k=(s['edge'],marked);counts[k]=counts.get(k,0)+1
 need(all(counts.get((i,True),0)>=8 and (report['original']['maskStatus']=='present'or counts.get((i,False),0)>=4)for i in range(4)),'complete actual four-edge original region stroke and dash gap support')
 return len(samples)*2+len(edges)*2
def raster_verify(im,q,report,theme):
 need(q['id']=='s3mask-raster'and q['tag']=='CANVAS'and q['connected'] is True and q['backing']==[608,400]and im.size==(608,400)and q['font'].replace('"','')=='28px S3 Gothic, sans-serif'and any(f['family'].replace('"','')=='S3 Gothic'and f['status']=='loaded'for f in q['fonts']),'actual native exact source raster backing font')
 palette=source_raster_palette(theme);paper,panel,ink,mark=(palette[k]for k in ('paper','panel','ink','mark'))
 for i,v in enumerate(report['graphic']['ink']):
  x=64+(i%40)*12+6;y=45+(i//40)*12+6;need(im.getpixel((x,y))==(mark if v else panel),'exact native original marked/blank grid backing cell')
 geometry=raster_geometry_verify(im,report,palette)
 need(all(im.getpixel((x,376))==ink for x in range(64,112)),'exact original 4px synthetic millimeter scale')
 o=report['original'];labels=[('Original printed graphic',64,32),('Region '+o['region']+(' · mask absent'if o['maskStatus']=='absent'else''),64,357),('1 mm / 4 px',122,389),('Origin at upper left',341,389)]
 need([(a['text'],a['x'],a['y'])for a in q['labels']]==labels,'exact original raster native glyph label roster')
 glyphs=0;seen=set()
 for l in q['labels']:
  text_metrics(l['metrics'],canvas_font_metrics(l['text']),.5,1.5)
  need(''.join(g['ch']for g in l['glyphs'])==l['text'],'exact native raster per-character roster')
  prev=-1
  for i,g in enumerate(l['glyphs']):
   ch=g['ch'];prefix=canvas_font().getlength(l['text'][:i]);need(g['ordinal']==i and type(g['prefix'])in(int,float) and math.isfinite(g['prefix'])and abs(g['prefix']-prefix)<=.5 and g['prefix']>prev,'actual unique native label prefix advance and order');prev=g['prefix']
   text_metrics(g['metrics'],canvas_font_metrics(ch));m=g['metrics'];need(g['advance']==m['width'] and g['advance']>0,'actual native individual glyph advance')
   x,y=l['x']+g['prefix'],l['y'];box=g['box'];expected=[x-m['left'],y-m['ascent'],x+m['right'],y+m['descent']]
   need(len(box)==4 and all(type(v)in(int,float)and math.isfinite(v)for v in box)and all(abs(x-y)<=1e-8 for x,y in zip(box,expected)),'actual native per-label glyph box exact baseline/prefix/ink metrics')
   if ch.isspace():continue
   x,y,X,Y=box;need(0<=x<X<=608 and 0<=y<Y<=400 and tuple(box)not in seen,'actual distinct complete source raster glyph crop');seen.add(tuple(box))
   # Native Canvas glyph tight bounds lack background edges. Expand one pixel
   # into the source paper, never across the independent plotted grid.
   crop=[max(0,math.floor(x)-1),max(0,math.floor(y)-1),min(608,math.ceil(X)+1),min(400,math.ceil(Y)+1)]
   ink_support(im,crop,ch,'S3 Gothic/400',28,ink,paper);glyphs+=1
 return glyphs,960+geometry
def raster_compositor_geometry(frame,q,report,theme,documentBox):
 palette=source_raster_palette(theme);bw,bh=q['rect']['w']-2,q['rect']['h']-2;X0=q['rect']['x']-documentBox[0]+1;Y0=q['rect']['y']-documentBox[1]+1
 def coord(x,y):return X0+x*bw/608,Y0+y*bh/400
 def nearest(x,y):return math.floor(x),math.floor(y)
 def get(p):return frame.getpixel(p)
 def candidates(x,y,rad=1):
  ix,iy=nearest(x,y);return [(a,b)for a in range(max(0,ix-rad),min(frame.width,ix+rad+1))for b in range(max(0,iy-rad),min(frame.height,iy+rad+1))]
 edge_counts={}
 for r in region_samples(report):
  x,y=coord(*r['center']);p=nearest(x,y);bases={raster_base(report,palette,*s)for s in r['pixels']}|{palette['grid']}
  # One exact transformed midpoint per source dash/gap. A marked source
  # sample can use its two perpendicular CSS pixels; a gap requires a
  # non-ink native midpoint rather than a neighboring painted dash.
  perpendicular=((p[0],p[1]-1),(p[0],p[1]),(p[0],p[1]+1))if r['edge']in(0,2)else((p[0]-1,p[1]),(p[0],p[1]),(p[0]+1,p[1]))
  if r['marked']:
   valid=any(0<=P[0]<frame.width and 0<=P[1]<frame.height and any(.32<=blend_alpha(get(P),base,palette['ink'],18)<=1.1 for base in bases)for P in perpendicular)
  else:
   valid=0<=p[0]<frame.width and 0<=p[1]<frame.height and (any(max(abs(a-b)for a,b in zip(get(p),base))<=8 for base in bases)or any(-.05<=blend_alpha(get(p),base,grid,8)<=1.05 for base in bases for grid in bases if base!=grid))
  k=(r['edge'],r['marked']);edge_counts.setdefault(k,{})[p]=edge_counts.get(k,{}).get(p,False)or valid
 for e in range(4):
  good=edge_counts[(e,True)];need(len(good)>=5 and sum(good.values())>=.80*len(good),'actual native CSS compositor complete original perimeter edge')
  if report['original']['maskStatus']=='absent':
   gap=edge_counts[(e,False)];need(len(gap)>=2 and sum(gap.values())>=max(2,.5*len(gap)),'actual native CSS comparator absent-mask dash gaps distinct from solid')
 # Every interior source grid line must survive at distinct same-base cell
 # neighborhoods. Avoid confusing a marked/panel boundary with a grid stroke.
 by={}
 for r in grid_samples(report,palette):
  n=41 if r['kind']=='vertical'else 25
  if not 0<r['index']<n-1 or r['bases'][0]!=r['bases'][1]:continue
  x,y=coord(*r['center']);p=nearest(x,y);base=r['bases'][0]
  pts=[(p[0]-1,p[1]),p,(p[0]+1,p[1])]if r['kind']=='vertical'else[(p[0],p[1]-1),p,(p[0],p[1]+1)]
  ok=any(0<=P[0]<frame.width and 0<=P[1]<frame.height and .07<=blend_alpha(get(P),base,palette['grid'],7)<=.85 for P in pts)
  if ok:by.setdefault((r['kind'],r['index']),set()).add(p)
 need(all(len(by.get((k,i),set()))>=2 for k,n in [('vertical',40),('horizontal',24)]for i in range(1,n)),'actual CSS compositor every interior source grid line at two separated same-base points')
 # Explicit outer grid rectangle: the known paper-to-cell transition at
 # the source 40 × 24 boundary, independently from the region outline.
 for edge in range(4):
  good=0
  for j in (range(28,39,2) if edge==2 else range(2,20,3)):
   if edge==0:inner=(64+12*j+6,48);outer=(inner[0],41)
   elif edge==1:inner=(541,45+12*j+6);outer=(548,inner[1])
   elif edge==2:inner=(64+12*j+6,330);outer=(inner[0],337)
   else:inner=(67,45+12*j+6);outer=(60,inner[1])
   a,b=nearest(*coord(*inner)),nearest(*coord(*outer));base=raster_base(report,palette,*inner)
   good+=all(0<=P[0]<frame.width and 0<=P[1]<frame.height for P in (a,b))and max(abs(x-y)for x,y in zip(get(a),base))<=8 and max(abs(x-y)for x,y in zip(get(b),palette['paper']))<=8
  need(good>=3,'actual css source outer grid bounds on all four edges')
 return sum(sum(v.values())for v in edge_counts.values())+sum(len(v)for v in by.values())
def gridline_fully_overdrawn(attrs,later):
 X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')]
 for tag,a,_ in later:
  if tag!='line' or 'stroke'not in a or a.get('stroke-dasharray')or float(a.get('stroke-width',0))<1.4:continue
  x,y,u,v=[a[k]for k in ('x1','y1','x2','y2')]
  if X==U==x==u and min(y,v)<=min(Y,V) and max(y,v)>=max(Y,V):return True
  if Y==V==y==v and min(x,u)<=min(X,U) and max(x,u)>=max(X,U):return True
 return False
def split_source_gridline(frame,plot,child,attrs,mode,box,c,bg):
 need(attrs.get('class')=='gridline'and child['owner']is True and plot['role']=='img' and plot['tag']=='svg'and child['css']['strokeOpacity']=='0.55'and plot['ctm'][0]*1.4<=1.5 and plot['viewport'][0]<=390,'only exact narrow source fractional gridline split')
 X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')];horizontal=Y==V;need(horizontal or X==U,'source perpendicular gridline');t=plot['ctm'];xy=lambda x,y:(t[4]+x*t[0]-box[0],t[5]+y*t[3]-box[1]);count=0
 for f in (.13,.19,.31,.43,.57,.69,.81,.89):
  x,y=xy(X+(U-X)*f,Y+(V-Y)*f);along=math.floor(x if horizontal else y);perp=y if horizontal else x;i=math.floor(perp-.5)
  def point(a,b):return(a,b)if horizontal else(b,a)
  P=[point(a,b)for a in range(along-1,along+2)for b in range(i-1,i+3)]
  if not all(0<=p[0]<frame.width and 0<=p[1]<frame.height for p in P):continue
  legal=True
  for a in range(along-1,along+2):
   blend=[blend_alpha(frame.getpixel(point(a,b)),bg,c,8)for b in (i,i+1)]
   legal=legal and min(blend)>=.07 and sum(blend)>=.21 and all(max(abs(v-z)for v,z in zip(frame.getpixel(point(a,b)),bg))<=10 for b in (i-1,i+2))
  count+=legal
 need(count>=4,'actual exact native split gridline contrast, continuous isolated pair');return count
def svg_text_geometry(a,attrs,t,i,seenGlyphs,csssize,plotId):
 text=a['text']
 need(''.join(g['text']for g in a['glyphs'])==text and type(a['textLength'])in(int,float) and a['textLength']>0,'exact native plot glyph roster and native text length')
 pinned=ImageFont.truetype(FONT_PATHS['S3 Gothic/700'],round(csssize)).getlength(text);need(abs(a['textLength']-pinned)<=1,'actual native pinned SVG text advance')
 row=a['rect'];anchor=attrs.get('text-anchor','start');left=t[4]+(attrs['x']-a['textLength']*(.5 if anchor=='middle'else 1 if anchor=='end'else 0))*t[0];baseline=t[5]+attrs['y']*t[3];prior=None
 # The exact pinned face has hhea ascent/descent 739/261 per 1000 units.
 # Chromium SVG glyph-em boxes are quantized in viewport CSS pixels, not
 # actual ink bounds. The donor 06-12 same face recorded 2,151 row/member
 # boxes with max top/bottom residual 1.142375/.474532 CSS px. Retain an
 # explicit 1.25px bound, independent of the producer's own row/crops.
 up,down=ImageFont.truetype(FONT_PATHS['S3 Gothic/700'],1000).getmetrics();need((up,down)==(739,261),'exact pinned Gothic font vertical metrics');scale=csssize*t[3]/1000;top=baseline-up*scale;bottom=baseline+down*scale
 def anchored(q):
  need(all(type(q[k])in(int,float)and math.isfinite(q[k])for k in ('x','y','w','h'))and q['w']>=0 and q['h']>0 and abs(q['y']-top)<=1.25 and abs(q['y']+q['h']-bottom)<=1.25,'actual native SVG row/glyph vertical extent anchored to pinned font and source baseline')
 anchored(row);right=left+a['textLength']*t[0];need(abs(row['x']-left)<=1.25 and abs(row['x']+row['w']-right)<=1.25,'actual native SVG owning row spans exact independently pinned source advance')
 out=[]
 for j,g in enumerate(a['glyphs']):
  need(g['ordinal']==j and g['owner']=={'root':plotId,'node':'text','connected':True,'within':True,'rowOrdinal':i},'exact native glyph owning row DOM identity')
  st,en=g['start'],g['end'];need(len(st)==len(en)==2 and all(type(v)in(int,float)and math.isfinite(v)for v in st+en)and abs(st[1]-baseline)<=.75 and abs(en[1]-baseline)<=.75 and en[0]>=st[0] and (abs(st[0]-left)<=.75 if prior is None else st[0]>=prior-1),'actual native same-baseline ordered source text advance');prior=en[0]
  q=g['rect'];anchored(q);need(row['x']-1<=q['x'] and q['x']+q['w']<=row['x']+row['w']+1 and row['y']-1<=q['y'] and q['y']+q['h']<=row['y']+row['h']+1,'actual SVG glyph contained by its own native text row')
  if g['text'].isspace():continue
  key=(q['x'],q['y'],q['w'],q['h']);need(key not in seenGlyphs and en[0]>st[0] and q['x']>=st[0]-2 and q['x']+q['w']<=en[0]+2,'actual unique source glyph crop and coordinate extent, never reuse foreign character');seenGlyphs.add(key);out.append(g)
 need(prior is not None and abs(prior-right)<=1.25,'actual terminal source SVG character advance matches complete native text length')
 return out
def svg_native_pixels(frame,plot,expected,mode,box,narrow):
 id=plot['id'].removeprefix('s3mask-');vb=([0,0,320,1000]if narrow else[0,0,640,510])if id=='tile'else([0,0,320,396]if narrow else[0,0,640,396]);need(plot['id']=='s3mask-'+id and plot['role']=='img' and plot['tag']=='svg'and plot['connected'] is True and plot['viewBox']==vb,'exact responsive native SVG role/viewBox')
 t=plot['ctm'];r=plot['rect'];need(len(t)==6 and t[0]>0 and t[0]==t[3] and t[1]==t[2]==0 and abs(t[0]-min((r['w']-2)/vb[2],(r['h']-2)/vb[3]))<1e-6 and r['x']<=t[4]<=r['x']+2 and r['y']<=t[5]<=r['y']+2,'exact native SVG uniform CSS/viewBox CTM')
 need(len(plot['children'])==len(expected),'exact SVG child roster');bg=(231,223,207)if mode=='light'else(48,46,41);paper=(240,233,217)if mode=='light'else(37,36,32);ink=(37,37,34)if mode=='light'else(243,233,210);accent=(128,83,39)if mode=='light'else(213,173,115);rule=(165,154,133)if mode=='light'else(130,119,108);grid=(136,125,110)if mode=='light'else(132,122,109);colors={'var(--paper)':paper,'var(--panel)':bg,'var(--ink)':ink,'var(--accent)':accent,'var(--rule)':rule}
 need(rgb_css(plot['cssBackground'])==bg,'actual source panel theme')
 xy=lambda x,y:(t[4]+x*t[0]-box[0],t[5]+y*t[3]-box[1]);glyphs=support=0;seenGlyphs=set()
 for i,(a,(tag,attrs,text))in enumerate(zip(plot['children'],expected)):
  need(a['ordinal']==i and a['tag']==tag and a['text']==text and a['owner'] is True and a['ctm']==t and a['css']['opacity']=='1'and a['css']['display']!='none'and a['css']['visibility']=='visible','exact native SVG owner/order/text/CTM');attrs_match(a['attrs'],attrs);css=a['css']
  if tag=='rect':
   c=colors[attrs['fill']];need(rgb_css(css['fill'])==c and css['fillOpacity']=='1','exact source cell/point fill')
   if 'stroke'in attrs:need(rgb_css(css['stroke'])==colors[attrs['stroke']] and abs(float(css['strokeWidth'].removesuffix('px'))-attrs['stroke-width'])<1e-8 and float(css['strokeOpacity'])==1,'actual exact source cell outline')
   if attrs['width']==19:
    x,y=xy(attrs['x']+14,attrs['y']+5);need(svg_pixel(frame,x,y,c,1),'native artificial known/missing cell source fill');support+=1
   elif attrs['width']==10:
    need(svg_pixel(frame,*xy(attrs['x']+5,attrs['y']+5),c,2),'native source coverage endpoint');support+=1
  elif tag=='circle':
   c=colors[attrs['fill']];need(rgb_css(css['fill'])==c and css['fillOpacity']=='1' and svg_pixel(frame,*xy(attrs['cx'],attrs['cy']),c,2),'native observed occupancy endpoint');support+=1
  elif tag=='line':
   c=grid if attrs.get('class')=='gridline'else colors[attrs['stroke']];opacity=.55 if attrs.get('class')=='gridline'else float(attrs.get('stroke-opacity',1));width=1.4 if attrs.get('class')=='gridline'else float(attrs['stroke-width'])
   need(rgb_css(css['stroke'])==c and abs(float(css['strokeWidth'].removesuffix('px'))-width)<1e-8 and abs(float(css['strokeOpacity'])-opacity)<1e-8,'actual exact source SVG stroke/color/opacity')
   need(css['dash']==('8px, 5px'if attrs.get('stroke-dasharray')else'none'),'actual native exact coverage dash or solid source stroke')
   X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')]
   if X!=U or Y!=V:
    hits=sum(stroke_pixel(frame,*xy(X+(U-X)*f,Y+(V-Y)*f),c,bg,2,opacity)for f in (.11,.19,.27,.37,.49,.59,.71,.83,.91));support+=hits
    # Gridlines and confidence-range bars may be overdrawn by later exact
    # lines, points or cursor; all noncoincident hatch marks must be visible.
    if attrs.get('class')=='gridline':
     if not gridline_fully_overdrawn(attrs,expected[i+1:]):
      if hits<2 and plot['viewport'][0]<=390 and t[0]*1.4<=1.5:hits+=split_source_gridline(frame,plot,a,attrs,mode,box,c,bg)
      need(hits>=2,'actual independently visible native source gridline (no general exemption)')
    else:need(hits>0,'actual native contrasting source hatch or nonzero trace stroke')
  if tag=='text':
   face=css['font'].replace('"','').split(',')[0].strip();csssize=float(css['size'][:-2]);need(csssize==attrs.get('font-size',32 if plot['viewport'][0]<=480 else 28),'exact responsive source SVG authored glyph size');size=csssize*t[0]
   need(face=='S3 Gothic'and css['weight']=='700'and size>=9 and rgb_css(css['fill'])==ink and any(f['family'].replace('"','')==face and f['status']=='loaded'for f in plot['fonts']),'actual native loaded source glyph palette, weight and size')
   for g in svg_text_geometry(a,attrs,t,i,seenGlyphs,csssize,plot['id']):
    q=g['rect'];b=[math.floor(q['x']-box[0]),math.floor(q['y']-box[1]),math.ceil(q['x']+q['w']-box[0]),math.ceil(q['y']+q['h']-box[1])]
    need(0<=b[0]<b[2]<=frame.width and 0<=b[1]<b[3]<=frame.height,'actual complete source glyph extent (narrow 100% never clipping)')
    ink_support(frame,b,g['text'],'S3 Gothic/700',size,ink,paper if id=='tile'else bg);glyphs+=1
 need(glyphs>0 and support>0,'native source chart text and contrasting geometry');return glyphs,support
def stroke_pixel(frame,x,y,target,bg,radius,opacity):
 ix,iy=round(x),round(y);need(0<=ix<frame.width and 0<=iy<frame.height,'actual stroke within composed screenshot');d=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in d);need(den>100,'source stroke contrasting panel')
 for X in range(max(0,ix-radius),min(frame.width,ix+radius+1)):
  for Y in range(max(0,iy-radius),min(frame.height,iy+radius+1)):
   q=frame.getpixel((X,Y));alpha=sum((a-b)*v for a,b,v in zip(q,bg,d))/den
   if alpha>=max(.12,.24*opacity) and alpha<=1.05 and max(abs(a-b-alpha*v)for a,b,v in zip(q,bg,d))<=15:return True
 return False
def svg_pixel(frame,x,y,target,radius=2):
 ix,iy=round(x),round(y);need(0<=ix<frame.width and 0<=iy<frame.height,'actual source pixel in composed crop')
 return any(max(abs(a-b)for a,b in zip(frame.getpixel((X,Y)),target))<=35 for X in range(max(0,ix-radius),min(frame.width,ix+radius+1))for Y in range(max(0,iy-radius),min(frame.height,iy+radius+1)))
def chart_scroll_verify(r,ov):
 q=r['plotScroll'];need(set(q)=={'initial','tiled','restored'}and q['initial']==q['restored'],'exact integer original plot scroll restored before strict native plot reread')
 a,b=q['initial'],q['tiled'];need(set(a)==set(b)=={'scroll','viewport','doc'}and a['viewport']==b['viewport']==ov['initial']['viewport']and a['doc']==b['doc']==ov['initial']['doc'],'exact unchanged native plot document layout across tiling and restore')
 for v in (a,b):
  z=v['scroll'];need(type(z)is list and len(z)==2 and all(type(x)is int for x in z)and z[0]==0 and 0<=z[1]<=max(0,v['doc'][1]-v['viewport'][1]),'actual scrollbar-native integer plot position')
 need(a['scroll']==ov['initial']['scroll'] and b['scroll']==ov['tiles'][-1]['after']['scroll'],'native original and last tiled scroll join exact overview')
 if r['id']!='raster':need(r['nativePlot']['scroll']==r['afterPlot']['scroll']==a['scroll']+[a['doc'][0],a['doc'][2],a['doc'][3]],'actual SVG native plot receipt at same original scroll')
def charts_verify(p,rows,docs,case,seeds,overviews):
 rows=[r for r in rows if r['kind']=='chart'];ids=['projection','network','trace'];names=['normal-'+s for s in ids]if case=='normal'else[t+'-'+s for t in ('light','dark')for s in ids]if case=='visual'else[case.split('_')[1]+'-'+t+'-'+s for t in ('light','dark')for s in ids]if case.startswith('narrow_')else[]
 need([r['name']for r in rows]==names,'complete native chart roster');glyphs=pixels=0;ovs={o['name']:o for o in overviews}
 for r in rows:
  a,b=r['before'],r['snapshot'];unchanged(docs,a,b,'native chart exact retained journal');need(r['native']=={k:b[k]for k in ('page','loader','frame')}and r['nativePlot']==r['afterPlot']and r['scene']==r['afterScene']and a['authority']and b['authority'],'actual native chart source renderer ownership')
  raw=seeds['normal']['raw']if case=='normal'else seeds['visual']['raw'];need(a['raw']==b['raw']==raw,'exact chart source journal')
  q=r['nativePlot'];ov=ovs[r['overview']];need(ov['name']=='plot-'+r['name']and ov['file']==r['file']and ov['sha256']==r['sha256']and ov['native']['scene']==r['scene'] and ov['selector']=='#s3mask-'+r['id'] and ov['documentBox']==[math.floor(q['rect']['x']),math.floor(q['rect']['y']),math.ceil(q['rect']['x']+q['rect']['w']),math.ceil(q['rect']['y']+q['rect']['h'])],'native exact complete composed plot owner/box')
  chart_scroll_verify(r,ov)
  frame=png(p,r);report=independent_report(raw)
  if r['id']=='raster':
   backing=png(p,r['backing']);g,n=raster_verify(backing,q,report,r['theme']);need(frame.width>100 and frame.height>100,'actual native original raster compositor')
   need(q['border']==['1px']*4 and (q['rect']['w']-2)*28/608>=13,'exact native source raster CSS border and readable narrow backing glyph scale')
   bw,bh=q['rect']['w']-2,q['rect']['h']-2;X0=q['rect']['x']-ov['documentBox'][0]+1;Y0=q['rect']['y']-ov['documentBox'][1]+1;ink=(37,37,34)if r['theme']=='light'else(243,233,210);paper=(240,233,217)if r['theme']=='light'else(37,36,32)
   for l in q['labels']:
    for glyph in l['glyphs']:
     if glyph['ch'].isspace():continue
     x,y,X,Y=glyph['box'];pts=[(a,b)for a in range(max(0,math.floor(x)),min(608,math.ceil(X)))for b in range(max(0,math.floor(y)),min(400,math.ceil(Y)))if max(abs(c-d)for c,d in zip(backing.getpixel((a,b)),ink))<=45]
     need(pts and any(stroke_pixel(frame,X0+(a+.5)*bw/608,Y0+(b+.5)*bh/400,ink,paper,1,1)for a,b in pts),'actual contrasting original raster glyph survives real CSS compositor '+glyph['ch'])
   # Center each original grid cell in the actual CSS image; backing proof is
   # exact and CSS compositing may filter adjacent boundaries.
   for i,v in enumerate(report['graphic']['ink']):
    x=64+(i%40)*12+6;y=45+(i//40)*12+6;xx=X0+x*bw/608;yy=Y0+y*bh/400
    need(svg_pixel(frame,xx,yy,backing.getpixel((x,y)),1),'native original grid cell visible in actual CSS compositor')
   n+=raster_compositor_geometry(frame,q,report,r['theme'],ov['documentBox'])
  else:
   narrow=q['rect']['w']<430;g,n=svg_native_pixels(frame,q,expected_plate(r['id'],report,narrow),r['theme'],ov['documentBox'],narrow)
  glyphs+=g;pixels+=n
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
 required={'s3mask-custody':'MAIN','s3mask-chart':'SECTION','s3mask-file':'INPUT','s3mask-model':'CANVAS','s3mask-host':'DIV','s3mask-raster':'CANVAS','s3mask-tile':'svg','s3mask-trace':'svg','s3mask-frame':'SELECT','s3mask-well':'SELECT','s3mask-policy':'SELECT',**{'s3mask-'+k:'BUTTON' for k in ('advance','rewind','reset','download','report','seal','repair')}}
 found={}
 for k,tag in required.items():
  xs=[x for x in rows if x['id']==k];need(len(xs)==1 and xs[0]['visible'] and xs[0]['tag']==tag and inside(xs[0]),'exact visible native typed owner '+k);found[k]=xs[0]
 main=found['s3mask-custody'];chart=found['s3mask-chart'];host=found['s3mask-host'];canvas=found['s3mask-model']
 need(path(main)[:-1]==path(body[0]) and path(chart)[:-1]==path(main) and path(canvas)[:-1]==path(host) and contained(canvas,host),'exact native main/chart/host/canvas ancestry and contained canvas')
 def clips(x):
  return [z for z in ancestors(x)if z['overflowX']in clipping or z['overflowY']in clipping]
 for k,x in found.items():
  if x is not main:need(under(path(x),path(main)) and len(path(x))>len(path(main)),'actual station owner '+k)
  cs=clips(x);need(not cs or x is canvas and cs==[host] and contained(canvas,host),'source owner no hidden clipping except exact contained host canvas '+k)
  if k in ('s3mask-raster','s3mask-tile','s3mask-trace','s3mask-frame','s3mask-well','s3mask-policy','s3mask-advance','s3mask-rewind','s3mask-reset'):need(under(path(x),path(chart)),'actual chart descendant '+k)
 articles=[x for x in rows if x['tag']=='ARTICLE'and 'thermal'in x['classes'].split()and x['visible']]
 need(len(articles)==1 and path(articles[0])[:-1]==path(chart) and all(under(path(found['s3mask-'+k]),path(articles[0]))for k in ('trace','frame','well','policy','advance','rewind')),'actual independent artificial mask article ownership')
 for x in rows:
  if not x['visible']or not under(path(x),path(main)):continue
  if x['tag']in ('BUTTON','LABEL','INPUT','SELECT','FIELDSET','CANVAS','svg','SECTION','ARTICLE','P','H1','H2','DD','DT','FIGCAPTION','FOOTER','FIGURE','DIV','IMG','DL','H3','HEADER','TABLE','TR','TH','TD','A'):
   need(inside(x)and(not clips(x)or (x is canvas or x['id']=='s3mask-plaque' and path(x)[:-1]==path(host))and clips(x)==[host]and contained(x,host)),'actual visible full-width core/label with no concealment '+x['id'])
   if x['tag']in ('BUTTON','P','H1','H2','DD','DT','FIGCAPTION','FOOTER')and x['client']>0:need(x['scroll']<=x['client']+1,'actual intrinsic text width')
 file=found['s3mask-file'];parent=paths[path(file)[:-1]]
 need(parent['tag']=='LABEL'and 'file-box'in parent['classes'].split()and file['type']=='file'and parent['visible']and inside(parent)and contained(file,parent)and not clips(parent),'actual source enclosing typed file label and contained input')
 return len(rows)
def verify_narrow_layouts(p,images,docs,case,seeds):
 if not case.startswith('narrow_'):need(not list(p.glob('narrow-layout-*.json')),'no unrelated narrow layout');return 0
 width=int(case.split('_')[1]);names=[f'narrow-layout-{width}-{t}'for t in ('light','dark')];need(sorted(x.stem for x in p.glob('narrow-layout-*.json'))==sorted(names),'exact native whole layout receipt roster');total=0
 for theme,name in zip(('light','dark'),names):
  r=load(p/(name+'.json'));model=next(x for x in images if x['name']==f'{width}-{theme}-model');n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];need(r['name']==name and r['layout']==r['afterLayout'] and n['scene']==n['afterScene']==model['scene'] and a['raw']==b['raw']==seeds['visual']['raw'] and a['authority'] and b['authority']and a['writes']==b['writes']==0 and a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal'],'actual narrow stable source layout bracket')
  im=png(p,r['image']);need(im.size==(width,844) and (p/r['image']['file']).stat().st_size==r['image']['bytes'],'exact narrow whole layout screenshot diagnostic');total+=exact_narrow_layout(r['layout'],width,theme)
 return total
def exact_file_layout(layout,width,theme):
 need(layout['inputId']=='s3mask-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='LABEL' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'s3mask-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
 need(layout['minWidth']=='0px' and layout['maxWidth']=='100%' and layout['viewport']==[width,844,1] and layout['theme']==theme,'exact actual source CSS file input width correction')
 client=exact_client_width(layout['scroll'],width);i,q=layout['input'],layout['label']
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
   if key=='source':need(expected=='Exact direct closed microscope, blank controller and separate printed graphic reader.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Independent printed graphic and authored masks; no acquisition, biology or equipment operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark' or role=='region'and i==2;disabled=(role=='record-action'and id=='s3mask-repair')
  need(identity['connected'] and identity['ordinal']==i and identity['tag']==spec['tag'] and identity['id']==id and identity['disabled']is disabled and (identity['selected']=='true')is selected,'exact native role DOM identity')
  expected_weight=spec['weight']
  need(r['weight']==expected_weight,'actual own role CSS weight '+role)
  client=exact_client_width(r['scroll'],width);paper=[240,233,217]if mode=='light'else[37,36,32];ink=[37,37,34]if mode=='light'else[243,233,210];panel=[231,223,207]if mode=='light'else[48,46,41];inverted=selected and role in ('asset','view','theme','region');bg=ink if inverted else panel if role=='table-head'else paper;need(r['paper']==paper and r['cssBackground']==bg,'exact actual body/control/source palette')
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
    if not(role in ('nav','series')and m['text']in('i','l')and key=='S3 Gothic/400'and m['link']is True):raise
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
 blobs=[x for x in ev['blobs']if x['url']==r['url']and x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click['ordinal']<x['ordinal']<x['revoked']<=z['ordinal']and x['mime']==expected and ROOT+'app.mjs' in x['stack']and re.search(r'app\.mjs(?:\?viewer-theme=1)?:133:[0-9]+',x['stack'])]
 need(len(blobs)==1,'exact actual source export Blob URL/MIME/stack and revocation before post snapshot')
 return blobs[0]
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#s3mask-download','07-05-graphic-mask-journal.json'),('normal-report.json','#s3mask-report','07-05-independent-graphic-mask-diagnostic.json')],'authority':[('reader-journal.json','#s3mask-download','07-05-graphic-mask-journal.json'),('reader-report.json','#s3mask-report','07-05-independent-graphic-mask-diagnostic.json')],'integrity':[('forensic.utf16le','#s3mask-download','07-05-unvalidated-exact.utf16le')]}.get(case,[])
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
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='s3mask-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='s3mask-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='s3mask-file')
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
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='s3mask-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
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
 need(root.is_absolute()and root.name=='s3mask-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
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
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='Sartorius Incucyte S3 · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='Sartorius Incucyte S3 · Equipment inspection'if t=='source'else'Incucyte S3 QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='s3mask-model' and e.get('tag')=='CANVAS'
def valid_pointer(e):return type(e.get('pointerId'))is int and e['pointerId']>=0 and e.get('pointerType')in ('mouse','pen','touch')
def valid_focus_witness(w):
 if not isinstance(w,dict)or w.get('asset')!='direct'or w.get('view')!='detached':return False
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
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('region')is not None or x.get('id')in ('s3mask-frame','s3mask-well','s3mask-policy','s3mask-advance','s3mask-rewind','s3mask-reset','s3mask-seal','s3mask-file','s3mask-affirm','s3mask-cancel','s3mask-repair')):return True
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
 if not(len(camera)==len(projection)==16 and all(finite_number(x)for x in camera+projection)and len(backing)==2 and all(type(x)is int and x>0 for x in backing)and finite_number(zoom)and zoom>0 and scene['asset']=='direct'and scene['product']['view']=='detached'and scene['rendererCanvas'] is True):return False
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
 xs=[x for x in events if a['ordinal']<x['ordinal']<=b['ordinal'] and x['id']=='s3mask-file' and x['type'] in ('click','cancel','input','change')]
 need([x['type']for x in xs]==['click','cancel'] and all(x['trusted']is True and x['tag']=='INPUT' and isinstance(x['files'],list) and x['raw']==a['raw'] and x['writes']==a['writes'] and x['authority']is True and x['modal']is False for x in xs),'exact native file INPUT click/cancel; no native selection')
 # A delayed prior file may still be present at capture phase before the real source cancel handler clears it.
 need(all(x['files']==[] or len(x['files'])==1 and x['files'][0]['name']=='cancel-stale.json' and (selection is None or x['files'][0]=={k:selection[k]for k in ('name','size','lastModified','type')}) for x in xs),'only original delayed selection or empty native FileList')
 z=record['emptyAfterHandler'];need(z=={'tag':'INPUT','id':'s3mask-file','connected':True,'files':[],'value':'','ordinal':z['ordinal']} and type(z['ordinal'])is int and xs[-1]['ordinal']<=z['ordinal']<delivered<=b['ordinal'],'actual empty native FileList and value after source cancellation, before stale delivery')
def case_write_pairs(case):
 # Exhaustive, case-specific roster, not inferred from whichever raw changes
 # the producer retained. Each pair is independently checked by delta/ray or
 # consent_commit before final aggregation.
 normal=['frame-6','well-W4','policy-withhold','normal-source-A','normal-source-B','normal-source-U','rewind','advance','seal']
 pointer=['mouse-switch','pen-switch','touch-switch']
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
def viewport_paint(p,s=None,current=False,trace=False):
 need(set(p)=={'state','chartWidths','cssPalette','sharedPalette','rendererPalette','rendererCanvas'} and p['rendererCanvas'] is True and type(p['chartWidths'])is list and len(p['chartWidths'])==2 and all(type(x)is int and (x>=0 if trace else x>0)for x in p['chartWidths']),'actual current native renderer and two chart layout widths')
 a=p['state'];keys=('raw','writes','draws','renderCalls','ordinal','authority','viewportState','canvasReady','theme','nativeLost')
 need(all(k in a for k in keys)and a['nativeLost'] is False and type(a['ordinal'])is int and type(a['renderCalls'])is int and type(a['draws'])is int,'exact live native renderer paint state')
 if s is not None:need(all(a[k]==s[k]for k in keys),'actual native paint witness joined to exact source snapshot')
 matte={'light':'#e8dfce','dark':'#302f2d'}[a['theme']]
 need(p['cssPalette']==p['sharedPalette']==matte and (re.fullmatch(r'#[0-9a-f]{6}',p['rendererPalette']) if trace else p['rendererPalette'] in ('#e8dfce','#302f2d')),'actual computed and shared palette, real renderer clear color')
 if current:need(p['rendererPalette']==matte,'actual native renderer clear palette fully applied')
 return a
def parked_theme_drain(rows,before,after):
 # Retain the whole bounded native callback chain, including callbacks with
 # the same browser-provided timestamp. Only a strictly later timestamp
 # closes the second-frame witness; the following timer is a separate task.
 need(type(rows)is list and 4<=len(rows)<=14 and all(type(r)is dict and set(r)=={'stage','stamp','index','requestId','parent','scheduledAt','paint'}for r in rows),'exact bounded native parked callback roster')
 need([r['stage']for r in rows]==['start','raf1']+['raf-equal']*(len(rows)-4)+['raf2','task']and all(type(r['index'])is int and r['index']==i for i,r in enumerate(rows)),'exact complete native callback order, no skipped equal frame or late callback')
 need(all(rows[0][k]is None for k in ('stamp','requestId','parent','scheduledAt'))and rows[-1]['stamp']is None,'exact start and separate native task timestamp domains')
 stamps=[r['stamp']for r in rows[1:-1]];need(all(type(x)in(int,float)and math.isfinite(x)and x>=0 for x in stamps)and all(x==stamps[0]for x in stamps[:-1])and stamps[-1]>stamps[0],'two distinct native frame timestamps, first later frame only')
 ids=[r['requestId']for r in rows[1:-1]];need(all(type(x)is int and x>0 for x in ids)and len(ids)==len(set(ids))and type(rows[-1]['requestId'])is int and rows[-1]['requestId']>0,'exact unique native animation request IDs and separate task handle')
 prior=before['at'];priorOrdinal=before['ordinal'];widths=rows[0]['paint']['chartWidths'];started=rows[0]['paint']['state']['at'];darkApplied=False
 need(type(started)in(int,float)and math.isfinite(started)and started>=0,'exact native parked drain start time')
 for i,r in enumerate(rows):
  a=viewport_paint(r['paint'],current=i>=len(rows)-2)
  need(type(a['at'])in(int,float)and math.isfinite(a['at'])and prior<=a['at']<=after['at']and 0<=a['at']-started<=2500 and priorOrdinal<=a['ordinal']<=after['ordinal']and a['raw']==before['raw']==after['raw'] and a['writes']==before['writes']==after['writes'] and a['draws']==before['draws']==after['draws'] and a['renderCalls']==before['renderCalls']==after['renderCalls'] and a['authority'] is True and a['theme']=='dark'and a['viewportState']=='parked'and a['canvasReady']is None and r['paint']['chartWidths']==widths,'parked native theme bounded callbacks drain with no draw, custody or chart width change')
  if i>0:
   parent=None if i==1 else rows[i-1]['requestId'];need(r['parent']==parent and (r['parent']is None if i==1 else type(r['parent'])is int) and type(r['scheduledAt'])in(int,float)and math.isfinite(r['scheduledAt'])and prior<=r['scheduledAt']<=a['at'],'native nested callback or separate task exact parent request and scheduled chronology')
  if r['stamp'] is not None:need(r['stamp']<=a['at'],'native frame timestamp no later than its callback witness')
  palette=r['paint']['rendererPalette'];need(not darkApplied or palette=='#302f2d','native renderer applied theme does not regress during parked drain');darkApplied=darkApplied or palette=='#302f2d'
  prior=a['at'];priorOrdinal=a['ordinal']
 final=viewport_paint(rows[-1]['paint'],current=True);need(all(final[k]==after[k]for k in ('raw','writes','draws','renderCalls','authority','viewportState','canvasReady','theme','nativeLost')),'settled parked paint and following snapshot exact stable source state')
def viewport_render_roster(ev):
 rows=ev['viewportRenderEvidence'];need(type(rows)is list and [r['call']for r in rows]==list(range(1,ev['snapshot']['renderCalls']+1)),'exact every actual underlying renderer call roster')
 for r in rows:
  a,b=viewport_paint(r['before'],trace=True),viewport_paint(r['after'],trace=True)
  need(r['start']==a['ordinal']<=r['end']==b['ordinal'] and a['renderCalls']+1==b['renderCalls']==r['call'] and a['draws']<=b['draws'] and r['drawDelta']==b['draws']-a['draws'] and a['raw']==b['raw'] and a['writes']==b['writes'],'actual exact render stack and draw interval')
  need(type(r['stack'])is str and ROOT+'pointer.mjs' in r['stack'],'actual source outer render admission stack')
  need(r['clear']==[c for c in ev['clears']if r['start']<c['ordinal']<=r['end']],'actual native clear receipts within renderer call')
 return rows
def viewport_external_paint(v,rows,zero=False):
 pre,post=v['before'],v['after'];e=v['receipt']
 for key,st in [('paintBefore','before'),('paintRequested','requestedState'),('paintAfter','after')]:viewport_paint(e[key],e[st])
 q=viewport_paint(v['settledPaint'],current=not zero);need(q['ordinal']>=post['ordinal'] and q['at']>=post['at']and all(q[k]==post[k]for k in ('raw','writes','draws','renderCalls','authority','viewportState','canvasReady','theme','nativeLost')),'settled native paint and immediately prior snapshot exact source state')
 need(e['paintAfter']['chartWidths']==v['settledPaint']['chartWidths'],'same final chart widths at synchronous and settled layout')
 calls=[x for x in rows if pre['renderCalls']<x['call']<=post['renderCalls']]
 if zero:need(not calls,'collapsed source admits no underlying render')
 else:
  need(len(calls)==1 and calls[0]['call']==e['after']['renderCalls']==post['renderCalls'] and calls[0]['drawDelta']==post['draws']-pre['draws']>0 and calls[0]['before']['chartWidths']==calls[0]['after']['chartWidths']==v['settledPaint']['chartWidths'] and calls[0]['clear'] and calls[0]['clear'][-1]==v['afterScene']['clear'],'one exact admitted native frame with stable chart widths, native clear and no redundant frame')
def check_cases(p,case,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(case=='consent' or load(p/'chooser-cancel.json') is None,'no unrelated native chooser cancel receipt');need(len(sn)==len(snaps),'unique named native case snapshots')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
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
  want=[('frame-6','frame','frame',6,'End'),('well-W4','well','well','W4','End'),('policy-withhold','policy','policy','withhold-W4','End'),('rewind','rewind','rewind',None,None),('advance','advance','advance',None,None),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:
   a,b=r['before'],r['after'];id='s3mask-'+r['id'];k=r['type'];v=r['payload'];ev=doc(docs,a)['evidence'];w=delta(docs,a,b,k,v)
   xs=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']==id and x['raw']==a['raw']and x['type']==('change'if r['key'] else'click'))
   need(len(xs)==1 and xs[0]['tag']==('SELECT'if r['key']else'BUTTON'),'actual native typed control')
   if r['key']:need(xs[0]['value']==str(v) and b['values'][k]==str(v) and a['values'][k]!=str(v),'exact changed native visible select value')
  q=sn['normal-final'];z=sn['normal-reload'];need(q['raw']==z['raw']==seeds['normal']['raw'] and q['phase']==z['phase']=='sealed'and z['authority']and z['writes']==0 and z['loader']!=q['loader'],'actual sealed record exact explicit reload')
  names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='s3mask-model'];m=r['name'];need(re.fullmatch(r'(?:MARK_)?REVIEW_B / 0',r['hit']['name']),'actual original actionable panel initial ray')
   if m=='synthetic':need(any(x['type']=='pointerdown'and not x['trusted']for x in xs)and any(x['type']=='pointerup'and not x['trusted']for x in xs)and r['beforeScene']['camera']==r['afterScene']['camera'],'synthetic source and vendor camera inert')
   elif m=='wheel':need(any(x['type']=='wheel'and x['trusted']for x in xs)and r['beforeScene']['projection']!=r['afterScene']['projection'],'native zoom/no journal append')
   elif m=='chord':need(any(x['trusted']and x['buttons']==3 for x in xs),'actual native chord')
   elif m.startswith('unheld-'):
    kind=m.split('-',1)[1];downs=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['primary']is True and x['button']==0 and x['buttons']==1 and x['pointerType']==kind];moves=[x for x in xs if x['type']=='pointermove'and x['trusted']and x['primary']is True and x['buttons']==0 and x['pointerType']==kind]
    need(len(downs)==1 and any(x['pointerId']==downs[0]['pointerId']and x['ordinal']>downs[0]['ordinal']for x in moves)and r['beforeScene']['camera']==r['afterScene']['camera']and r['beforeScene']['projection']==r['afterScene']['projection'],'native same-owner unheld pointer no vendor rotation or append')
   else:need(any(x['type']=='pointermove'and x['trusted'] and x['buttons']==(1 if m=='drag'else 2)for x in xs)and r['beforeScene']['camera']!=r['afterScene']['camera'],'native held camera movement no source append')
  names=standard
 elif case=='viewport':
  need([r['name']for r in actions]==['viewport-select','viewport-outer-first','viewport-zero','viewport-collapsed-action','viewport-collapsed-theme','viewport-restore'],'exact actual source viewport perturbation and controls')
  r=actions[0];a,b=r['before'],r['after'];unchanged(docs,a,b,'native passive source selection exact raw');ev=doc(docs,a)['evidence'];down=event_match(ev,a,b,lambda e:e['type']=='pointerdown'and e['id']=='s3mask-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==1);up=event_match(ev,a,b,lambda e:e['type']=='pointerup'and e['id']=='s3mask-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==0)
  need(len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and down[0]['ordinal']<up[0]['ordinal']and all(abs(z['x']-r['x'])<=1 and abs(z['y']-r['y'])<=1 for z in down+up)and not b['plaqueHidden'],'native passive exact source pointer stationary ownership')
  need(r['beforeScene']['product']['fieldWidth']==1.64 and a['labels']['field']=='1640 mm common viewport field · 1640 mm current documentary field','actual starting metric field')
  renderRows=viewport_render_roster(ev)
  def external(v,zero=False):
   viewport_external_paint(v,renderRows,zero)
   pre,post=v['before'],v['after'];e=v['receipt'];unchanged(docs,pre,post,'controlled layout and outer redraw cannot mutate record')
   need(e['actualRenderer'] is True and e['before']['raw']==e['requestedState']['raw']==e['after']['raw']==pre['raw']==post['raw']and e['before']['writes']==e['requestedState']['writes']==e['after']['writes']==pre['writes']==post['writes'] and e['before']['ordinal']>=pre['ordinal']and e['after']['ordinal']<=post['ordinal']and e['before']['renderCalls']==e['requestedState']['renderCalls']==pre['renderCalls'],'same-task controlled actual renderer request')
   if zero:
    need(e['requested']['canvas']['width']==0 and e['requested']['canvas']['height']==0 and e['after']['viewportState']=='parked'and e['after']['canvasReady']is None and e['afterPlaque']['hidden']and post['viewportState']=='parked'and e['after']['draws']==pre['draws']==post['draws']and e['after']['renderCalls']==pre['renderCalls']==post['renderCalls']and e['after']['labels']['field']=='Viewport unavailable; model not rendered.'and v['afterScene']['product']is None,'actual collapsed layout and denied outer genuine native renderer frame')
   else:
    need(e['requestedStyle']=={'width':'1200px','height':'400px','display':'block'}and e['afterGeometry']['canvas']['width']==1200 and e['afterGeometry']['canvas']['height']==400 and e['after']['viewportState']=='ready'and e['after']['canvasReady']=='true'and e['after']['labels']['field']==post['labels']['field']=='2580 mm common viewport field · 2580 mm current documentary field'and e['after']['renderCalls']==pre['renderCalls']+1==post['renderCalls']and e['after']['draws']>pre['draws']and e['after']['draws']==post['draws']and e['afterPlaque']==v['settledPlaque']and not e['afterPlaque']['hidden']and v['afterScene']==v['settledScene'],'actual outer-first positive size/field and plaque synchronized before one native frame; stable RO no duplicate')
  external(actions[1]);external(actions[2],True);k=actions[3];delta(docs,k['before'],k['after'],'rewind',None,lambda e:e['id']=='s3mask-rewind'and e['type']=='click');need(k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls']and k['after']['viewportState']=='parked','explicit trusted independent action only, no collapsed draw')
  k=actions[4];unchanged(docs,k['before'],k['after'],'collapsed theme no raw mutations');need(k['changed']is True and k['after']['theme']=='dark'and k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls'],'native collapsed theme no actual render')
  need(len(event_match(doc(docs,k['before'])['evidence'],k['before'],k['after'],lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')))==1,'actual trusted theme button')
  parked_theme_drain(k['drain'],k['before'],k['after'])
  external(actions[5]);need(actions[1]['receipt']['afterPlaque']['left']==actions[5]['receipt']['afterPlaque']['left']and actions[1]['receipt']['afterPlaque']['top']==actions[5]['receipt']['afterPlaque']['top'],'actual same-size restore exact anchored plaque')
  final=ev['snapshot'];settled=actions[5]['after'];need(final['renderCalls']==settled['renderCalls'] and final['draws']==settled['draws']and final['raw']==settled['raw']and final['writes']==settled['writes'],'actual no later redundant render or write after settled viewport restore')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(re.fullmatch(r'(?:MARK_)?REVIEW_B / 0',r['hit']['name']),'actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated+=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry'])
   else:
    w=delta(docs,a,b,'review','B');xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='s3mask-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='s3mask-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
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
  for name,id,typ in [('dialog-cancel','s3mask-cancel','click'),('dialog-escape','s3mask-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(len(actions)==1 and actions[0]['name']=='native-pre-event-loss'and actions[0]['kind']=='gl-pre-event','exact native pre-event context action')
  names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-peer-before','gl-peer-after','gl-withdrawn','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic graphics event inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'synthetic native context refusal')
  e=actions[0]['receipt'];pre,post=e['before'],e['after'];need(e['sameCanvas'] is True and e['nativeLost'] is True and pre['raw']==post['raw']==b['raw'] and pre['writes']==post['writes']==b['writes'] and pre['reads']==post['reads']and pre['draws']==post['draws']and pre['renderCalls']==post['renderCalls']and post['nativeLost'] and post['hidden']and post['dataHidden']and post['actionDisabled']and post['exportDisabled']and not post['authority'],'actual pre-event native lost flag blocks source read/draw/write and withdraws')
  q=sn['gl-lost'];z=sn['gl-settled'];unchanged(docs,b,q,'actual native loss exact raw');unchanged(docs,q,z,'actual sticky settled loss');ev=doc(docs,q)['evidence'];loss=event_match(ev,b,q,lambda x:x['type']=='webglcontextlost'and x['id']=='s3mask-model')
  need(q['phase']==z['phase']=='unknown' and q['nativeLost']and q['hidden']and q['dataHidden']and q['actionDisabled']and q['exportDisabled']and not q['authority']and len(loss)==1 and post['ordinal']<loss[0]['ordinal']and z['draws']==q['draws'] and z['reads']==q['reads']and z['writes']==q['writes'],'actual native context event after sticky withdrawal; no polling or draw')
  need(any(x['name']==KEY and x['granted']is True and x['released']is not None and x['released']<=z['ordinal']for x in ev['leases']),'actual native writer released on sticky loss')
  peer0,peer1=sn['gl-peer-before'],sn['gl-peer-after'];w,rest=sn['gl-withdrawn'],sn['gl-restored-held'];need(peer0['raw']==q['raw']==seeds['visual']['raw'] and peer1['raw']==w['raw']==rest['raw']==seeds['b']['raw'] and w['nativeLost'] and not rest['nativeLost'] and all(x['phase']=='unknown' and not x['authority'] and x['hidden']and x['dataHidden']and x['actionDisabled']and x['exportDisabled']and x['importDisabled'] and x['draws']==q['draws']and x['writes']==0 and x['reads']==q['reads']for x in (w,rest)),'actual lost source peer drift then exact sticky restoration no source mutation')
  pe=doc(docs,peer0)['evidence'];need(any(x['before']==peer0['raw']and x['raw']==peer1['raw']and peer0['ordinal']<x['ordinal']<=peer1['ordinal']for x in pe['external']) and len(event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='s3mask-model'))==1,'actual peer write and actual native restore event')
  z=sn['gl-reopen'];need(z['loader']!=rest['loader']and z['authority']and z['raw']==rest['raw']and z['writes']==0,'explicit new native source writer after sticky loss')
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
PRIOR_TERMINAL=json.loads(base64.b64decode('W3sicnVuIjp7ImlkIjo1MzAyODg4MzI4MiwiaGVhZF9zaGEiOiI0MzgxZjFiMDMzYmY2NmZiMGMyMmFjYTEwNTgxMTJjMDQwYjI0MGUzIiwiaGVhZF9icmFuY2giOiJlcXVpcG1lbnQvcWEtMDctMDUtaW5jdWN5dGUtZmlyc3QtZjdhOWQ2IiwiZXZlbnQiOiJwdXNoIiwicnVuX2F0dGVtcHQiOjEsInN0YXR1cyI6ImNvbXBsZXRlZCIsImNvbmNsdXNpb24iOiJmYWlsdXJlIn0sImpvYnMiOnsiY2FwdHVyZSAobGlmZWN5Y2xlKSI6WzE2NDIwMDEwMDExMSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlICh2aXN1YWwpIjpbMTY0MjAwMTAwMzcyLCJjb21wbGV0ZWQiLCJmYWlsdXJlIl0sImNhcHR1cmUgKGdsKSI6WzE2NDIwMDEwMDM4NywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChjb25zZW50KSI6WzE2NDIwMDEwMDQyNiwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChpbnRlZ3JpdHkpIjpbMTY0MjAwMTAwNDU0LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHBvaW50ZXIpIjpbMTY0MjAwMTAwNDkzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGF1dGhvcml0eSkiOlsxNjQyMDAxMDA1MjIsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAodmlld3BvcnQpIjpbMTY0MjAwMTAwNTI3LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zMjApIjpbMTY0MjAwMTAwNTMzLCJjb21wbGV0ZWQiLCJmYWlsdXJlIl0sImNhcHR1cmUgKG5vcm1hbCkiOlsxNjQyMDAxMDA1NTUsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAobmFycm93XzM5MCkiOlsxNjQyMDAxMDA2MjMsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAobmFycm93Xzc2OCkiOlsxNjQyMDAxMDA2MzAsImNvbXBsZXRlZCIsImZhaWx1cmUiXSwiY2FwdHVyZSAoZm9jdXMpIjpbMTY0MjAwMTAwODYzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sInVuaW9uIjpbMTY0MjA0MDkxMDE2LCJjb21wbGV0ZWQiLCJmYWlsdXJlIl19LCJhcnRpZmFjdHMiOnsiczNtYXNrLTA3MDUtaW50ZWdyaXR5IjpbMTgzNTcxODUxNTEsMTY0NzgyLCJzaGEyNTY6MWNlNWQyMjI2NzUwM2JkNGZjYjQwY2Q2ZDdiOWJlNGRhYWRhMGFiMTJiODc3NmFhYTI0NTk4ZTFhYmFiYzNkNiJdLCJzM21hc2stMDcwNS1nbCI6WzE4MzU3MTUwMzIxLDE2OTMxMiwic2hhMjU2OjEyNGRhMDkwYzFhZWI2NmM3NDQ4NzlmNWViNmU0ZGRiZWRmODNkN2Y3YjI2N2FmMDMwZGRkNjFhMDFiMTQwMTQiXSwiczNtYXNrLTA3MDUtY29uc2VudCI6WzE4MzU3MTEwNDM2LDI0NjAwMSwic2hhMjU2OjQwMjA5ZWFmNzkzNzRjMTkwNzZkNGI0OWYwNmFiODAxOWUyN2U2M2YxOTRmMTEwZTg5M2RjN2E5MTNhOTk1YmMiXSwiczNtYXNrLTA3MDUtbmFycm93Xzc2OCI6WzE4MzU2Nzk1ODAwLDc3ODQ4OCwic2hhMjU2OjMxMzYyYjcwNGE1OTgwZTA1ZTFmNmNkMWE3N2IzOWVkNTk2Njg2NjRjMjg5N2E5NDIxYTgyNGM0M2NjMmU0NDIiXSwiczNtYXNrLTA3MDUtbmFycm93XzM5MCI6WzE4MzU2NzQ2MTI3LDcyMzQ1OCwic2hhMjU2OmQxZTgyMzFhZDJmNWVmMzQyN2I2ODEzYjM0YTJlNGE1MmMxYjFjOGU2NjA3MzVkOTc5NmMwMWRkZTE4MzhhNmYiXSwiczNtYXNrLTA3MDUtbmFycm93XzMyMCI6WzE4MzU2NDA2NTA5LDcxNTQ0MCwic2hhMjU2OjE3NDYyZDgwODkxNDcyN2FjYjIwMjNmZjNlZDk2NWIyNmNhOTk2M2NjODhjY2RjMWI2ZTRhNjgwNWIwM2QxNGMiXSwiczNtYXNrLTA3MDUtbm9ybWFsIjpbMTgzNTYzMjY3OTQsMTMwOTk5Niwic2hhMjU2Ojk5ZDBlYmY2YTY1YzYwNjZjYzBlMjA2ZTAyNzk4ZDkzY2M4NmJhYzdhZDY2YWM1OGY3MWVkMDBlYmFkYTg3ZDYiXSwiczNtYXNrLTA3MDUtcG9pbnRlciI6WzE4MzU2MjY3MzEyLDYyMjE4OSwic2hhMjU2OjRmN2M4YzRjZmEzNjI1YjdmNTYwMDFjNzVlNTNmZjQ5ZWNmZWI4YzZiNjcyNGU2YjdlYzYzNGNjOGY3ODczZTYiXSwiczNtYXNrLTA3MDUtbGlmZWN5Y2xlIjpbMTgzNTYxMzgzMDUsMTU4NTQwLCJzaGEyNTY6ZmU4ODcyMmVkM2IzZTNlMDAwOTM2Yjc0Y2RiNDRiOGI0ODZjNGIxM2E3Y2U1ZDEzNjM4ODc3NTQ2NTE4Y2YyMyJdLCJzM21hc2stMDcwNS1zdHJpY3QtdW5pb24iOlsxODM1NjAwNDcyMiw0ODMwNiwic2hhMjU2OjkwNDYyZjM0NTg0ZWMxNDk5MWU0MjU2ZmVjMjYxOTAzYjg2YWU5ZmQyZmNhZTFkYjUxMzA3YTExYmNkZDk2MTEiXSwiczNtYXNrLTA3MDUtYXV0aG9yaXR5IjpbMTgzNTU4MTk2ODAsMjAwOTY2LCJzaGEyNTY6YWVjMmI1YTMyYzFkYWNlMmRkMWZmYjYzNzhlOGRlNWQ5NzYxZmVhY2JmNGI5ZTkwMmIzNjQxYWRkZGY4Y2Q4ZSJdLCJzM21hc2stMDcwNS1mb2N1cyI6WzE4MzU1NjYzODE2LDE2NDE3NzUsInNoYTI1NjoxYTgyNjNhY2I4MGMyNWY2ZjUxZDIyNWU4NTNkYTgxMWMwMGQ4MzQzZjNmYTlmOTFlMWFmMzA4ZDhlNzhhNzgxIl0sInMzbWFzay0wNzA1LXZpc3VhbCI6WzE4MzU1Mjc4ODM2LDIwMjk4MjAsInNoYTI1NjphZjkzN2I2ZjhiZmJiNDc2NjY0MTRhODkwOGEzNjdlMTNmMzZiZDU3ZTI2Nzc2NGIzYjM1MDU5ODIzZWQ3NjcwIl0sInMzbWFzay0wNzA1LXZpZXdwb3J0IjpbMTgzNTUwNjQzNjYsMzMxMTM1LCJzaGEyNTY6Zjg4ZTI2ZTQzZGQ3NjY0MjAyZjI4ZjJkZDZkNDYyMWY3OTFhYTg1YjcxZDY2NDY2MmViYjYxM2E1ZGEwY2E5NCJdfX0seyJydW4iOnsiaWQiOjUzMDMyODU4ODM1LCJoZWFkX3NoYSI6ImIwOGIwZTUwM2RjZTAyMzM0MWM2ZTcyYTA3OGMxNzYwODdjOTUzYTIiLCJoZWFkX2JyYW5jaCI6ImVxdWlwbWVudC9xYS0wNy0wNS1pbmN1Y3l0ZS1zZWNvbmQtNDM4MWYxIiwiZXZlbnQiOiJwdXNoIiwicnVuX2F0dGVtcHQiOjEsInN0YXR1cyI6ImNvbXBsZXRlZCIsImNvbmNsdXNpb24iOiJmYWlsdXJlIn0sImpvYnMiOnsiY2FwdHVyZSAoZm9jdXMpIjpbMTY0MjEzMzAxNDY2LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGNvbnNlbnQpIjpbMTY0MjEzMzAxNjUyLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGF1dGhvcml0eSkiOlsxNjQyMTMzMDE3MTYsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobm9ybWFsKSI6WzE2NDIxMzMwMTczMCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfMzIwKSI6WzE2NDIxMzMwMTc0OSwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChpbnRlZ3JpdHkpIjpbMTY0MjEzMzAxNzg4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd183NjgpIjpbMTY0MjEzMzAxODA0LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHZpc3VhbCkiOlsxNjQyMTMzMDE4MjAsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAocG9pbnRlcikiOlsxNjQyMTMzMDE4MjcsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobmFycm93XzM5MCkiOlsxNjQyMTMzMDE4MzQsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobGlmZWN5Y2xlKSI6WzE2NDIxMzMwMTg3NiwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChnbCkiOlsxNjQyMTMzMDE5MDQsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAodmlld3BvcnQpIjpbMTY0MjEzMzAxOTA5LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sInVuaW9uIjpbMTY0MjE2OTcxNzU2LCJjb21wbGV0ZWQiLCJmYWlsdXJlIl19LCJhcnRpZmFjdHMiOnsiczNtYXNrLTA3MDUtdmlld3BvcnQiOlsxODM1ODc3NTIyOCwzODE0MjUsInNoYTI1Njo5Yzc2Y2YyY2Y2NGZiM2QyMTc5MjYzNDZiZmY4OWQ5NTVjYWMwYjUyOGYxZjMzMTIwOTA0ZjcwMzcwNTBiYjVmIl0sInMzbWFzay0wNzA1LWF1dGhvcml0eSI6WzE4MzU4Njk1MzczLDIwMzkzOSwic2hhMjU2OjcyNTFlNWZkMzhkM2U4OGUxZGFmYmQ2ODYzYmQ4MWJmODBkOTVmNjU3Mzg3ZWFlODhiNDkwZDg1OTViZjQwMjIiXSwiczNtYXNrLTA3MDUtcG9pbnRlciI6WzE4MzU4NjU1NDM2LDYyNDQxMSwic2hhMjU2OjcxZjMwMDJjNWIyMjFlZDI1NzI4NjJjZTFjZmI3YmMzNTNhYjRhYTNlZmQxYmNhMDg3NmQ4NDcyYWExMDU2MmYiXSwiczNtYXNrLTA3MDUtaW50ZWdyaXR5IjpbMTgzNTg1MTEzNDQsMTY3MTA1LCJzaGEyNTY6YjljODI0NDNkZTM5MDJiZjQ5MDNlN2Q3ZDI5NTYxODU0MmQ0YTJlZmNlN2Q2MDMyODJhMmZjM2U4NzVhYWVkMyJdLCJzM21hc2stMDcwNS1uYXJyb3dfNzY4IjpbMTgzNTgzODU4NTgsMTk1MTExMDUsInNoYTI1NjoyYWI0NThjY2EyZmFlY2U3MjY3NTA0OWI2NDU3YTM2OWEyMjJhOGY2OTE2NWVlYzA5ODI4NDdhMDQ2MTFkYWM2Il0sInMzbWFzay0wNzA1LXZpc3VhbCI6WzE4MzU4MzYxMDQxLDUxMDczMTMsInNoYTI1NjpkYTYzMWM3NmMyOGRlZjc4NDc5YmY4NjgwODg5MTcwYzhlZmI3ZDk4NTBmNDBiMWRjNzgwYzczNjNiZjM3ZTdhIl0sInMzbWFzay0wNzA1LW5hcnJvd18zMjAiOlsxODM1ODIyMjA3MCwxNzczOTkxMiwic2hhMjU2OmNjNjlkMjA1NTEwNDk5MzQ1ZjJjYzgzMWQ1ZTI5YjYxMDUwZWNjNmRlM2E2NWNlNTE4OTFlMjQ3ZDM5YzAwMDEiXSwiczNtYXNrLTA3MDUtbmFycm93XzM5MCI6WzE4MzU3OTg3MzQ0LDE4MzUyNTc1LCJzaGEyNTY6ZTU4M2FjYWM3YTZjODc1OTYwMmM3ZDY3NDA4NWMxMjM5NWQ1YWJjZWRhYTg0ZWEzMTE5OGUyNTVjOTgwODdlMyJdLCJzM21hc2stMDcwNS1mb2N1cyI6WzE4MzU3OTA3MDA3LDE2NDI3NjQsInNoYTI1NjoxYjZlMDZlMmQ3Y2Y2MmRlYzdjNWU5MGQ1ZGU3YzU4OWM4M2MwOTAzZjY4NjllNWE2NzBjMzRiNDExNWYzMDQ0Il0sInMzbWFzay0wNzA1LWNvbnNlbnQiOlsxODM1NzgzODg2MywyNDk0MzcsInNoYTI1Njo3MWZjNWVlNzc1Mjk3ZmJkOTFhYzE3NTRlZDZiNzkwYTEwNjJlYzg0NDZhOTIxMmM4YTU1Nzc0NWE0MDI2MmZiIl0sInMzbWFzay0wNzA1LW5vcm1hbCI6WzE4MzU3NDg0Nzg3LDE5MDA3MzksInNoYTI1Njo3MzI1MzUxNGY2ZmU4MjdhZmVmODYzZjlmMjlmYTQzY2Q0ZDk5NjMwNGYwZjMyZTc2YWZjZDNmN2Q2NGFiY2MxIl0sInMzbWFzay0wNzA1LWdsIjpbMTgzNTc0MjgzNDMsMTcwMTA3LCJzaGEyNTY6MjZmMTFjY2ZmNGM3MmRjYzM4YTQ2MTIwZWU4ZDNjZTRiZWUxYzRjYWQxYWMzZWQ1OGUxNzkwMDI0YTg2MTRkYyJdLCJzM21hc2stMDcwNS1zdHJpY3QtdW5pb24iOlsxODM1NzQwOTMxOCw0OTgwOSwic2hhMjU2OmQ4OWY0NjU4ODc1Zjk3ZWY5ODRkNTU0NzU5YjQ2OWFiNTA5MGNlMjBkZjIxOWViYzdlYWYxM2RjYjNmNGM0MTMiXSwiczNtYXNrLTA3MDUtbGlmZWN5Y2xlIjpbMTgzNTY2OTQzNzgsMTYxNTgyLCJzaGEyNTY6MzhjNzcwMGVmMjc1NDUwYWQzNmYzMTk1YThhYzc4MzNkOTBhNWViODQ1M2NiZDQ1ZDIzNjBkN2Q3ZGViNDNiYSJdfX0seyJydW4iOnsiaWQiOjUzMDM2NjgwMTcyLCJoZWFkX3NoYSI6IjhjM2RhZjMzNjExYjY5NmJjZjkyMmI4N2U4Yjc2MDRkOTc5NGEwMzEiLCJoZWFkX2JyYW5jaCI6ImVxdWlwbWVudC9xYS0wNy0wNS1pbmN1Y3l0ZS10aGlyZC1iMDhiMGUiLCJldmVudCI6InB1c2giLCJydW5fYXR0ZW1wdCI6MSwic3RhdHVzIjoiY29tcGxldGVkIiwiY29uY2x1c2lvbiI6ImZhaWx1cmUifSwiam9icyI6eyJjYXB0dXJlIChub3JtYWwpIjpbMTY0MjI1OTI3NDQ4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGludGVncml0eSkiOlsxNjQyMjU5Mjc3MjksImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoZm9jdXMpIjpbMTY0MjI1OTI3NzQwLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKGxpZmVjeWNsZSkiOlsxNjQyMjU5Mjc3NjMsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoYXV0aG9yaXR5KSI6WzE2NDIyNTkyNzc5NCwiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChuYXJyb3dfMzIwKSI6WzE2NDIyNTkyNzgxMywiY29tcGxldGVkIiwic3VjY2VzcyJdLCJjYXB0dXJlIChnbCkiOlsxNjQyMjU5Mjc4MjgsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAoY29uc2VudCkiOlsxNjQyMjU5Mjc4MzMsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAodmlld3BvcnQpIjpbMTY0MjI1OTI3ODQzLCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKG5hcnJvd18zOTApIjpbMTY0MjI1OTI3ODU4LCJjb21wbGV0ZWQiLCJzdWNjZXNzIl0sImNhcHR1cmUgKHZpc3VhbCkiOlsxNjQyMjU5Mjc4NjMsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAocG9pbnRlcikiOlsxNjQyMjU5Mjc4ODUsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwiY2FwdHVyZSAobmFycm93Xzc2OCkiOlsxNjQyMjU5Mjc5NDYsImNvbXBsZXRlZCIsInN1Y2Nlc3MiXSwidW5pb24iOlsxNjQyMjk1OTgzMzAsImNvbXBsZXRlZCIsImZhaWx1cmUiXX0sImFydGlmYWN0cyI6eyJzM21hc2stMDcwNS1uYXJyb3dfMzkwIjpbMTgzNTk5MTI0NTAsMTgzNTYwNTMsInNoYTI1Njo5YjFmZjg2ODU5MzMxYThjYjZhNzA0ZjUyMDE1OTlhM2QwNzFiMGI0MzNiNTA4MTcyODQzZDVjOGExZWZiYTU1Il0sInMzbWFzay0wNzA1LXZpZXdwb3J0IjpbMTgzNTk4MjYwMjIsMzgyOTI4LCJzaGEyNTY6MGNlYTdmYWQzODNjZjI2NGQ2YjIwMGYyNTFiMWIzZjA0ZDQyNTU4ZDI0YTBmNTEwYjI5MzExMmNmYjA3OWM0MiJdLCJzM21hc2stMDcwNS1jb25zZW50IjpbMTgzNTk3MjY0MDgsMjQ5NTM3LCJzaGEyNTY6MzJjMDAxNmFhNTFlZDExOTc0YWNkNWI2N2I1YjRlNWY1MjM4ZjYxZTc5ODAyY2M1MjhjNzNlOTU5ZWQwZjg3MyJdLCJzM21hc2stMDcwNS12aXN1YWwiOlsxODM1OTU4NzQ5NSw1MTEyMjQxLCJzaGEyNTY6MjRiOTJiNmJmYjAxNzliZjY2OGFlMzcyN2NhOGY1M2M0NTA3NjE1OTZhYTNjMzg3ZTA0MmEzZDQ2MmU4NmZiYiJdLCJzM21hc2stMDcwNS1pbnRlZ3JpdHkiOlsxODM1OTM4MzkzNCwxNzM4NTcsInNoYTI1NjoyN2YzMjEwOGYwNDA0MmVkMGM3YzcwM2Q3MDE3NzZkYjRiZjRhMTE1YzM3NDBkMzQzOTY1ZDZhOThmODRkZGQzIl0sInMzbWFzay0wNzA1LXBvaW50ZXIiOlsxODM1OTMwOTM5Myw2MjgyMTUsInNoYTI1NjoxNTA0NTQ2MWYxMjdhMTdiODlkM2UzNWE5OTRmMzk5Mjc1M2QyMjRlODNhMTFiNmY5NTFhZjZjMGEzMjczMWQ3Il0sInMzbWFzay0wNzA1LWF1dGhvcml0eSI6WzE4MzU5MjA4MjIxLDIxNTQxMCwic2hhMjU2OjIyMWQ3OWE2ZDg0NzYyYzNhMDQ0NDI0YWI2NDg4MTdiNGIzNDNhMTIwNzhmYzNiYmM4ZjdmZDAxZTFmMGEyMjciXSwiczNtYXNrLTA3MDUtbm9ybWFsIjpbMTgzNTkxMDMzNTUsMTkwOTk3Miwic2hhMjU2OmQwNjNjZmVhMGU5MjlkNzJlMzUwYWY5ZTJhMzc4OTYzYTcxOGVlNjgyNjRjMmQwYjkyZDljNTlmYjRjZjRiY2UiXSwiczNtYXNrLTA3MDUtbGlmZWN5Y2xlIjpbMTgzNTkwNzgwNDUsMTcwMDEzLCJzaGEyNTY6ZmM1YWM4NTVkNTk0ODMxYzNiNTg1NmE4NWZhNGI5NTA4MmU2ZTI0MTIwNjdiZTc2NGJiOTM1ZjJjNGQyMTZmYiJdLCJzM21hc2stMDcwNS1uYXJyb3dfMzIwIjpbMTgzNTkwNDI4MDgsMTc3NDM3MzMsInNoYTI1Njo2N2RjNWZkYWJlMmYxYTliZTFlZjRkMGVmZWIzMmUyOTI2ZjhmZTc5NjhkZTliYWQ4NjdlNGQ4YmM3ZTk3NjZkIl0sInMzbWFzay0wNzA1LXN0cmljdC11bmlvbiI6WzE4MzU5MDI0MTUxLDQ5MzAyLCJzaGEyNTY6NTg5ZmMzM2UzNzYxM2YyMjUyYWEzMWY0YzJhZjc3ZTU0MDc5MGVjZGUzYzMzNmQ4ZmZlYjQ4ZjhmNDBlMjNmYyJdLCJzM21hc2stMDcwNS1uYXJyb3dfNzY4IjpbMTgzNTg4ODg2NzYsMTk1MTMyNDQsInNoYTI1NjpmZDYxM2VkYzZiOGVhYTQ1ZDNhMjEyY2Y4ZjZjOWE2ZjgwNTQyNDBlZWI0ZDU1NDE2ZmRkMTBiM2EzMmQ5NjM4Il0sInMzbWFzay0wNzA1LWdsIjpbMTgzNTg3OTg4NzAsMTc2NTg0LCJzaGEyNTY6Nzc0ZTNkM2VmNTJlNzE3OTE4M2JjNjU4MGM1MDBiNjRhZDU4ODU2ODk0MmFjNDk2MzIwNmIzYWQ2NDYwNDA4YSJdLCJzM21hc2stMDcwNS1mb2N1cyI6WzE4MzU4MjY0MTkzLDE2NTE4MjMsInNoYTI1Njo1ZTRlNzQzOTRhMzY5NmFkZDgzYTg3NDAzZGU1OGQ5NWJmOTdhYzI1NDNjYjhiMTA1NzNhZjJhNDIwYjA5ZTI0Il19fV0='))
def prior_terminal(row):
 need(row==PRIOR_TERMINAL,'exact three prior official terminal RED runs, all42 job and42 artifact digests')
def first_event(row,revision):
 need(row=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH} and row['created'] is True and row['forced'] is False and row['deleted'] is False,'exact unforced first natural branch creation event')
def verify_inventory(folder,case,revision,run):
 first_event(load(folder/'first-natural-event.json'),revision);prior_terminal(load(folder/'prior-terminal.json'))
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
 pos('exact all three prior 42 terminal RED jobs, 42 artifact digests',lambda:prior_terminal(PRIOR_TERMINAL))
 for j in (0,1,2):
  for k in ('run','jobs','artifacts'):
   v=copy.deepcopy(PRIOR_TERMINAL);v[j][k]={};neg('prior official immutable '+str(j)+k,lambda v=v:prior_terminal(v))
 neg('prior RED partial history omitted',lambda:prior_terminal(PRIOR_TERMINAL[:2]))
 # Closed-source documentary image native owner + native response/finish and
 # stable repeated same-loader flush; all are necessary, not network guesses.
 refpath='/equipment/07-05/front-reference.webp';origin='http://127.0.0.1:12345';url=origin+refpath;docurl=origin+ROOT;pin={'sourceBytes':12516,'sourceSha256':LEGACY_IMAGES[refpath][1],'bytes':12516,'sha256':LEGACY_IMAGES[refpath][1]}
 held={'url':docurl,'raw':None,'rawUnits':None,'writes':0,'draws':0,'phase':'unknown','authority':False,'hidden':True,'dataHidden':True,'actionDisabled':True,'exportDisabled':True,'importDisabled':True,'ordinal':1,'at':10}
 named={**held,'name':'storage-denied','page':0,'frame':'A','loader':'L'}
 owner={'tag':'IMG','connected':True,'owner':True,'unique':True,'src':refpath,'resolved':url,'loading':'lazy','alt':'Original retained reference-based closed microscope, controller and detached chart reader render','width':'595','height':'410','parent':'FIGURE','caption':'Retained browser rendering, not a photograph or internal view.','visible':True,'currentSrc':'','complete':False,'natural':[0,0],'rect':[10,2000,605,2410],'viewport':[1440,1000]}
 ready={**owner,'currentSrc':url,'complete':True,'natural':[596,410],'rect':[10,200,605,610]};times={'name':url,'entryType':'resource','initiatorType':'img','startTime':12,'requestStart':13,'responseStart':14,'responseEnd':18,'decodedBodySize':12516,'encodedBodySize':12516,'transferSize':12816}
 ref={'frame':'A','loader':'L','url':docurl,'before':held,'after':{**held,'at':20},'beforeOwner':owner,'afterOwner':ready,'timing':times}
 ids=['doc','img'];check=lambda at:{'ids':ids,'httpIds':ids,'snapshot':{**held,'at':at}}
 d={'frame':{'id':'A','loaderId':'L','url':docurl},'ids':ids,'reference':ref,'flushChecks':[check(25),check(30)],'evidence':{'snapshot':{**held,'at':26}}}
 page={'id':0,'label':'denied','origin':origin,'requests':{'doc':{'url':docurl},'img':{'url':url,'method':'GET','type':'Image','documentURL':docurl,'loader':'L','frame':'A','initiator':{'type':'other'}}},'responses':{'doc':{},'img':{'url':url,'type':'Image','loader':'L','frame':'A','status':200}},'bodies':{'doc':{},'img':{'path':refpath,'bytes':12516,'sha256':pin['sha256'],'representation':'base64-bytes'}},'finished':{'doc':{},'img':{'timestamp':123.4,'encodedDataLength':12731}},'failures':[]}
 pos('held documentary reference exact real current IMG, timing, response and repeated flush',lambda:held_reference(page,d,named,pin,'integrity'))
 p2=copy.deepcopy(page);p2['label']='poison';n2={**named,'name':'poison-refused'};p2['requests']['img']['initiator']={'type':'parser'};pos('held poison documentary reference exact parser-native current IMG',lambda:held_reference(p2,d,n2,pin,'integrity'))
 for key,val in [('frame','foreign'),('loader','foreign'),('url',docurl+'?foreign'),('reference',None)]:
  q=copy.deepcopy(d)
  if key=='reference':q[key]=val
  else:q['reference'][key]=val
  neg('lazy document identity '+key,lambda q=q:held_reference(page,q,named,pin,'integrity'))
 for key,val in [('tag','DIV'),('owner',False),('connected',False),('unique',False),('src',refpath+'?wrong'),('alt','wrong'),('parent','DIV'),('caption','wrong'),('loading','eager'),('width','596'),('natural',[595,410]),('complete',False),('currentSrc',url+'?other'),('rect',[10,2000,605,2410]),('visible',False)]:
  q=copy.deepcopy(d);q['reference']['afterOwner'][key]=val;neg('lazy native owner '+key,lambda q=q:held_reference(page,q,named,pin,'integrity'))
 for key,val in [('name',url+'?other'),('initiatorType','fetch'),('entryType','navigation'),('startTime',19),('responseEnd',21),('decodedBodySize',12515),('encodedBodySize',0),('transferSize',0)]:
  q=copy.deepcopy(d);q['reference']['timing'][key]=val;neg('lazy current native timing '+key,lambda q=q:held_reference(page,q,named,pin,'integrity'))
 for key,val in [('raw','other'),('writes',1),('draws',1),('authority',True),('phase','ready'),('at',31)]:
  q=copy.deepcopy(d);q['reference']['after'][key]=val;neg('lazy held source state '+key,lambda q=q:held_reference(page,q,named,pin,'integrity'))
 for key in ('requests','responses','bodies','finished'):
  p2=copy.deepcopy(page);del p2[key]['img'];neg('lazy unretained native '+key,lambda p2=p2:held_reference(p2,d,named,pin,'integrity'))
 for key,val in [('loader','foreign'),('frame','foreign'),('documentURL',docurl+'other'),('url',url+'?wrong'),('type','Fetch'),('initiator',{'type':'script'})]:
  p2=copy.deepcopy(page);p2['requests']['img'][key]=val;neg('lazy exact native current ancestry '+key,lambda p2=p2:held_reference(p2,d,named,pin,'integrity'))
 for key,val in [('bytes',12515),('sha256','0'*64),('representation','decoded-text')]:
  p2=copy.deepcopy(page);p2['bodies']['img'][key]=val;neg('lazy exact response body '+key,lambda p2=p2:held_reference(p2,d,named,pin,'integrity'))
 for k in ('ids','httpIds'):
  q=copy.deepcopy(d);q['flushChecks'][1][k]=['doc'];neg('lazy repeated current flush drops '+k,lambda q=q:held_reference(page,q,named,pin,'integrity'))
 q=copy.deepcopy(d);q['flushChecks']=q['flushChecks'][:1];neg('lazy final repeated native flush absent',lambda:held_reference(page,q,named,pin,'integrity'))
 q=copy.deepcopy(d);q['flushChecks'][1]['snapshot']['at']=19;neg('lazy repeated native flush before complete',lambda:held_reference(page,q,named,pin,'integrity'))
 p2=copy.deepcopy(page);p2['requests']['late']={**p2['requests']['img']};neg('lazy extra native duplicate request cannot borrow original',lambda:held_reference(p2,d,named,pin,'integrity'))
 neg('lazy special evidence on unrelated case',lambda:held_reference(page,d,named,pin,'normal'))
 # Same actual integer scroll before and after re-reading plot. Native tiled
 # overview changed the viewport row between them; all other layout is exact.
 scr={'scroll':[0,2066],'viewport':[1440,1000,1],'doc':[1425,6000,1425,1425,1425]};tileScr={**scr,'scroll':[0,2543]}
 r={'id':'tile','plotScroll':{'initial':scr,'tiled':tileScr,'restored':copy.deepcopy(scr)},'nativePlot':{'scroll':[0,2066,1425,1425,1425]},'afterPlot':{'scroll':[0,2066,1425,1425,1425]}}
 ov={'initial':scr,'tiles':[{'after':tileScr}]};pos('exact native plot restored original integer scroll after tiled viewport',lambda:chart_scroll_verify(r,ov))
 for key,changed in [('restored',tileScr),('tiled',scr),('initial',{**scr,'scroll':[0,2066.5]}),('restored',{**scr,'doc':[1425,5999,1425,1425,1425]})]:
  q=copy.deepcopy(r);q['plotScroll'][key]=changed;neg('native plot scroll rejects '+key+str(changed['scroll']),lambda q=q:chart_scroll_verify(q,ov))
 q=copy.deepcopy(r);q['nativePlot']['scroll'][1]=2543;neg('native SVG raw object wrong viewport scroll',lambda:chart_scroll_verify(q,ov))
 # Actual deferred theme drain, source current native context read-only paint;
 # test deliberately allows old applied palette only in initial parked steps.
 def st(ordinal,at,theme='dark',calls=10,draws=860,park=True):
  return {'raw':seeds['visual']['raw'],'writes':1,'draws':draws,'renderCalls':calls,'ordinal':ordinal,'at':at,'authority':True,'viewportState':'parked'if park else'ready','canvasReady':None if park else'true','theme':theme,'nativeLost':False}
 def paint(a,current=True,widths=[657,657]):
  matte='#302f2d'if a['theme']=='dark'else'#e8dfce';return{'state':copy.deepcopy(a),'chartWidths':list(widths),'cssPalette':matte,'sharedPalette':matte,'rendererPalette':matte if current else'#e8dfce','rendererCanvas':True}
 aa,bb=st(40,100,theme='light'),st(44,151)
 def drow(stage,stamp,index,requestId,parent,scheduledAt,witness):return{'stage':stage,'stamp':stamp,'index':index,'requestId':requestId,'parent':parent,'scheduledAt':scheduledAt,'paint':witness}
 dr=[drow('start',None,0,None,None,None,paint(st(41,105),False)),drow('raf1',120,1,21,None,105,paint(st(42,122))),drow('raf2',137,2,22,21,122,paint(st(43,138))),drow('task',None,3,91,22,138,paint(st(44,150)))]
 pos('native parked theme two distinct callbacks and separate task, no actual render',lambda:parked_theme_drain(dr,aa,bb))
 sameDr=copy.deepcopy(dr);sameDr.insert(2,drow('raf-equal',120,2,23,21,122,paint(st(42,129))))
 sameDr[3].update(index=3,parent=23,scheduledAt=129);sameDr[4].update(index=4)
 pos('same timestamp native intermediary retained then strictly later distinct callback and separate task',lambda:parked_theme_drain(sameDr,aa,bb))
 # Native callback timestamp may be earlier than its schedule due the browser
 # reporting a shared frame timestamp; actual scheduled time and callback
 # time remain independently monotonic. Include maximum bounded roster.
 maxDr=[copy.deepcopy(dr[0]),copy.deepcopy(dr[1])]
 for j in range(2,12):maxDr.append(drow('raf-equal',120,j,100+j,maxDr[-1]['requestId'],maxDr[-1]['paint']['state']['at'],paint(st(42,122+j))))
 maxDr.append(drow('raf2',137,12,180,maxDr[-1]['requestId'],maxDr[-1]['paint']['state']['at'],paint(st(43,138))))
 maxDr.append(drow('task',None,13,91,180,138,paint(st(44,150))))
 pos('maximum twelve native nested callbacks, ten retained equal frame callbacks then distinct and task',lambda:parked_theme_drain(maxDr,aa,bb))
 for label,mut in [('missing frame',lambda x:x.pop(1)),('same animation frames',lambda x:x[2].update(stamp=120)),('future timestamp',lambda x:x[1].update(stamp=140)),('stale applied palette',lambda x:x[-1]['paint'].update(rendererPalette='#e8dfce')),('fake native renderer',lambda x:x[-1]['paint'].update(rendererCanvas=False)),('changed raw',lambda x:x[2]['paint']['state'].update(raw=None)),('source write',lambda x:x[2]['paint']['state'].update(writes=2)),('extra raw draw',lambda x:x[2]['paint']['state'].update(draws=861)),('extra render',lambda x:x[2]['paint']['state'].update(renderCalls=11)),('unparked',lambda x:x[2]['paint']['state'].update(viewportState='ready')),('chart width drift',lambda x:x[2]['paint'].update(chartWidths=[658,657])),('wrong callback index',lambda x:x[2].update(index=4)),('duplicated request id',lambda x:x[2].update(requestId=21)),('wrong parent',lambda x:x[2].update(parent=999)),('wrong task parent',lambda x:x[-1].update(parent=21)),('native time before scheduling',lambda x:x[2].update(scheduledAt=149)),('native schedule prior to parent',lambda x:x[2].update(scheduledAt=121)),('false native request id',lambda x:x[1].update(requestId=True)),('missing task handle',lambda x:x[-1].update(requestId=None)),('task before actual callback',lambda x:x[-1].update(scheduledAt=121)),('native timeout',lambda x:x[-1].update(stage='timeout')),('native limit',lambda x:x[-1].update(stage='limit')),('renderer regress after dark',lambda x:x[2]['paint'].update(rendererPalette='#e8dfce'))]:
  q=copy.deepcopy(dr);mut(q);neg('parked theme drain rejects '+label,lambda q=q:parked_theme_drain(q,aa,bb))
 for label,mut in [('equal timestamp regressed',lambda x:x[2].update(stamp=119)),('distinct timestamp skipped by producer',lambda x:x[2].update(stamp=131)),('equal intermediary omitted',lambda x:x.pop(2)),('intermediary changed source raw',lambda x:x[2]['paint']['state'].update(raw=None)),('intermediary draw',lambda x:x[2]['paint']['state'].update(draws=861)),('intermediary native palette regressed',lambda x:x[2]['paint'].update(rendererPalette='#e8dfce')),('intermediary native callback at before parent',lambda x:x[2]['paint']['state'].update(at=121)),('intermediary missing schedule provenance',lambda x:x[2].pop('scheduledAt'))]:
  q=copy.deepcopy(sameDr);mut(q);neg('parked native equal callback rejects '+label,lambda q=q:parked_theme_drain(q,aa,bb))
 q=copy.deepcopy(maxDr);q.insert(-2,copy.deepcopy(q[-3]));neg('parked native callback cap cannot be bypassed',lambda:parked_theme_drain(q,aa,bb))
 q=copy.deepcopy(dr);late=copy.deepcopy(bb);late['at']=3000;q[-1]['paint']['state']['at']=2999;neg('parked native wall-time bound cannot be bypassed',lambda:parked_theme_drain(q,aa,late))
 # Each admitted source renderer wrapper call is cross-joined to actual clear
 # ordinal, native stack, chart widths and exact call/draw interval.
 pre=st(44,151,calls=0,draws=0);post=st(47,156,calls=1,draws=86,park=False);clear={'context':0,'ordinal':46,'rgba':[.18824100494384766,.184319406747818,.17647621035575867,1]}
 rr={'call':1,'start':44,'end':47,'stack':'Error at renderer.render (http://127.0.0.1'+ROOT+'pointer.mjs:70:9)','before':paint(pre),'after':paint(post),'clear':[clear],'drawDelta':86}
 ev={'snapshot':post,'viewportRenderEvidence':[rr],'clears':[clear]};pos('one exact native renderer stack and clear/draw interval',lambda:viewport_render_roster(ev))
 for label,mut in [('foreign stack',lambda x:x['viewportRenderEvidence'][0].update(stack='foreign')),('wrong call ordinal',lambda x:x['viewportRenderEvidence'][0].update(call=2)),('wrong increment',lambda x:x['viewportRenderEvidence'][0].update(drawDelta=0)),('wrong clear',lambda x:x['viewportRenderEvidence'][0].update(clear=[])),('duplicate frame',lambda x:x['viewportRenderEvidence'].append(copy.deepcopy(rr))),('wrong context',lambda x:x['viewportRenderEvidence'][0]['before'].update(rendererCanvas=False))]:
  q=copy.deepcopy(ev);mut(q);neg('native renderer trace rejects '+label,lambda q=q:viewport_render_roster(q))
 # Same-task positive layout native paint with one exact underlying render.
 # The later settled observation may have a later event ordinal but no state delta.
 v={'before':pre,'after':post,'receipt':{'before':pre,'requestedState':pre,'after':post,'paintBefore':paint(pre),'paintRequested':paint(pre),'paintAfter':paint(post)},'settledPaint':paint({**post,'at':158,'ordinal':48}),'afterScene':{'clear':clear}}
 pos('actual one admitted viewport frame and independent settled paint',lambda:viewport_external_paint(v,[rr]))
 for label,mut in [('changed settled chart width',lambda x:x['settledPaint'].update(chartWidths=[658,657])),('changed settled draws',lambda x:x['settledPaint']['state'].update(draws=87)),('wrong native renderer clear',lambda x:x['afterScene'].update(clear={})),('source state mismatch',lambda x:x['receipt']['paintRequested']['state'].update(raw=None)),('wrong settled palette',lambda x:x['settledPaint'].update(rendererPalette='#e8dfce'))]:
  q=copy.deepcopy(v);mut(q);neg('actual viewport paint rejects '+label,lambda q=q:viewport_external_paint(q,[rr]))
 neg('actual viewport external paint rejects missing admitted frame',lambda:viewport_external_paint(v,[]))
 raw=seeds['a']['raw'];neg('noncanonical whitespace',lambda:state(raw+' '));neg('source pin forged',lambda:state(raw.replace(SOURCES['model'],'0'*64)));neg('checkpoint forged',lambda:state(raw.replace('"frame":4','"frame":5')))
 neg('invalid action',lambda:state(raw.replace('"action":"frame"','"action":"process"')))
 neg('sealed checkpoint forged',lambda:state(seeds['normal']['raw'].replace('"sealed":true','"sealed":false')))
 saved='readable damaged journal\u0000\ud800';snap={'page':0,'loader':'L','frame':'F','raw':saved,'rawUnits':units(saved)};receipt={k:snap[k]for k in ('page','loader','frame')};receipt['encoded']=json.dumps({'raw':saved,'rawUnits':units(saved)},ensure_ascii=True)
 pos('lossless exact native UTF16 bridge',lambda:exact_bridge(receipt,snap));neg('lossy lone unit rejected',lambda:exact_bridge({**receipt,'encoded':receipt['encoded'].replace('\\ud800','\\ufffd')},snap));neg('wrong frame bridge',lambda:exact_bridge({**receipt,'frame':'X'},snap))
 a={'page':0,'loader':'L','frame':'F','raw':None,'ordinal':1,'writes':0,'authority':True};b={**a,'raw':raw,'ordinal':6,'writes':1};w={'before':None,'raw':raw,'readback':raw,'rawUnits':units(raw),'ordinal':5,'authority':True,'modal':False,'stack':ROOT+'app.mjs '+ROOT+'session.mjs'};lease={'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':0,'callback':1,'granted':True,'released':None};doc0={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':[lease]}}}
 pos('one owner exact canonical append',lambda:delta(doc0,a,b,'frame',4));neg('external stack rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'stack':'external'}]}}},a,b,'frame',4));neg('mismatched UTF16 write',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'rawUnits':[]}]}}},a,b,'frame',4))
 for label,ls in [('missing',[]),('foreign',[{**lease,'name':'unrelated'}]),('wrong options',[{**lease,'options':{}}]),('duplicate',[lease,lease]),('released mid-write',[{**lease,'released':5}])]:
  neg('canonical native append rejects '+label+' lease',lambda ls=ls:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':ls}}},a,b,'frame',4))
 repairA={**a,'phase':'corrupt','authority':False,'raw':'damaged','modal':True};repairB={**b,'phase':'ready','raw':seeds['blank']['raw'],'modal':False};repairW={**w,'before':repairA['raw'],'raw':repairB['raw'],'readback':repairB['raw'],'rawUnits':units(repairB['raw'])};click={'id':'s3mask-affirm','type':'click','raw':'damaged','modal':True,'trusted':True,'ordinal':2};close={'type':'close','ordinal':3}
 for label,ls in [('exact',[lease]),('foreign',[{**lease,'name':'unrelated','options':{}}]),('missing',[]),('expired',[{**lease,'released':4}])]:
  test=lambda ls=ls:consent_commit({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[repairW],'leases':ls,'events':[click],'modal':[close]}}},repairA,repairB,repairB['raw'],True)
  (pos if label=='exact'else neg)('corrupt native repair '+label+' lease',test)
 pos('modeled genuine native read-only export no local grant',lambda:continuous_lease({'leases':[]},1,6,False))
 neg('native read-only export falsely claims local grant',lambda:continuous_lease({'leases':[lease]},1,6,False))
 eurl='http://127.0.0.1:12345'+ROOT;dr={'file':'reader-journal.json','url':'blob:http://127.0.0.1:12345/unique','bytes':5,'sha256':'a'*64};bl={'url':dr['url'],'size':5,'bytes':5,'sha256':dr['sha256'],'mime':'application/json','ordinal':3,'revoked':5,'stack':eurl+'app.mjs?viewer-theme=1:133:40'}
 pos('exact modeled native read-only export Blob identity',lambda:export_blob({'blobs':[bl]},dr,{'ordinal':2},{'url':eurl},{'ordinal':6}))
 for label,change in [('foreign URL',{'url':'blob:http://evil/other'}),('wrong MIME',{'mime':'image/png'}),('wrong source stack',{'stack':eurl+'app.mjs:134:40'}),('late revocation',{'revoked':7}),('prior Blob',{'ordinal':1})]:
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
 for k,count in [('normal',9),('pointer',3),('focus',3),('viewport',1),('consent',2),('integrity',1),('authority',0),('gl',0),('lifecycle',0),('visual',0),('narrow_320',0),('narrow_390',0),('narrow_768',0)]:
  pos('exact modeled closed write roster '+k,lambda k=k,count=count:need(len(case_write_pairs(k))==count,'exact closed case cardinality'))
 neg('rewritten action prefix',lambda:delta(doc0,a,b,'frame',5))
 focus_scene={'asset':'direct','product':{'view':'detached'},'rendererCanvas':True,'camera':[0]*16,'projection':[0]*16,'backing':[200,100],'zoom':1}
 focus_geometry={'canvas':{'x':10,'y':20,'width':200,'height':100}};witness={'asset':'direct','view':'detached','rect':[10,20,210,120,200,100],'projection':[1,200,100]+[0]*32};point=[30,40]
 base={**a,'raw':None,'writes':0,'phase':'ready','authority':True,'hidden':False,'viewportState':'ready','canvasReady':'true','focused':True,'visibility':'visible'}
 before={**base,'ordinal':1};before_focus=before;mid={**base,'ordinal':5,'focused':False,'visibility':'hidden'};after={**base,'ordinal':9}
 common={'raw':None,'trusted':True,'witness':witness,'renderCalls':0,'x':30,'y':40}
 events=[{**common,'type':'pointerdown','id':'s3mask-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':1,'primary':True,'ordinal':2},{**common,'type':'blur','targetWindow':True,'ordinal':4},{**common,'type':'visibilitychange','targetDocument':True,'visibility':'hidden','documentHidden':True,'ordinal':5},{**common,'type':'pointerup','id':'s3mask-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':0,'primary':True,'ordinal':8}]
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
 d={'frame':{'url':origin.geturl()+ROOT}};rq={**r,'type':'Fetch','documentURL':d['frame']['url'],'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':79},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':194}]}}}
 pos('modeled exact native verified solver fetch class',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 for label,wrong in [('image',{**rq,'type':'Image'}),('parser',{**rq,'initiator':{'type':'parser','url':d['frame']['url']}}),('foreign stack',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':'https://example.com'+ROOT+'pointer.mjs'}]}}}),('foreign document',{**rq,'documentURL':origin.geturl()+PEER}),('wrong source stack line',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':78},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':194}]}}})]:
  neg('verified solver rejects '+label,lambda wrong=wrong:exact_dependency(origin,wrong,wrong,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 for j,query in [(0,'?forged=1'),(1,'?foreign=1')]:
  bad=copy.deepcopy(rq);z=bad['initiator']['stack']['callFrames'][j];z['url']=z['url'].split('?')[0]+query
  neg('exact verified Fetch rejects forged native stack query '+str(j),lambda bad=bad:exact_dependency(origin,bad,bad,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 urls={origin.geturl()+ROOT+'pointer.mjs',origin.geturl()+ROOT+'app.mjs?viewer-theme=1'}
 pos('native current verified Fetch admitted actual owning URLs',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public'),urls))
 neg('native current verified Fetch cannot borrow another document parent URL',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public'),{next(iter(urls))}))
 pos('exact standard publisher app query',lambda:need(query_allowed(ROOT+'app.mjs','viewer-theme=1',False),'query'))
 neg('unpublished app URL without expected query',lambda:need(query_allowed(ROOT+'app.mjs','',False),'query'))
 neg('legacy theme query cannot become current theme query',lambda:need(query_allowed('/scripts/theme.js','v=3',False),'query'))
 data={**rq,'type':'Image','url':'data:image/png;base64,Zm9v'};neg('arbitrary data image with native-shaped source stack',lambda:exact_local_data(origin,data,d,{ROOT+'app.mjs',ROOT+'pointer.mjs'},pathlib.Path('public')))
 scroll={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0};pos('exact native scrollbar gutter domain',lambda:need(exact_client_width(scroll,320)==305,'real client'));neg('horizontal overflow hidden in gutter',lambda:exact_client_width({**scroll,'doc':312},320))
 bg=[245,241,230];ink=[17,17,17];im=Image.new('RGB',(64,48),tuple(bg));f=ImageFont.truetype(FONT_PATHS['S3 Century/400'],24);ImageDraw.Draw(im).text((8,6),'O',font=f,fill=tuple(ink));pos('pinned modeled native-glyph shape positive',lambda:ink_support(im,(0,0,64,48),'O','S3 Century/400',24,ink,bg))
 flat=Image.new('RGB',(64,48),tuple(ink));neg('flat target fill no glyph',lambda:ink_support(flat,(0,0,64,48),'O','S3 Century/400',24,ink,bg))
 inner=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(inner).rectangle((12,10,34,33),fill=tuple(ink));neg('plain filled rectangle no glyph',lambda:ink_support(inner,(0,0,64,48),'O','S3 Century/400',24,ink,bg))
 edge=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(edge).line((0,6,0,28),fill=tuple(ink),width=1);neg('neighbor fringe cannot prove glyph',lambda:ink_support(edge,(0,0,64,48),'O','S3 Century/400',24,ink,bg))
 for name,font in [('title','S3 Condensed/400'),('heading','S3 Gothic/700'),('bold','S3 Century/700')]:pos('exact bundled source font '+name,lambda font=font:need(font_ref(font,'A',24,1).width>0,'real pinned face'))
 neg('missing all text roles',lambda:roles_verify(pathlib.Path('.'),[],[],{},'narrow_320',seeds))
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'s3mask-chart','connected':True}}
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
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#s3mask-chart','elementBox':layout['rect'],'tiles':tiles}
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
 pos('centered source middle-dot with neighboring stroke',lambda:need(member_glyph_fit(dot,(0,0,7,19),'·','S3 Century/400',20,ink,bg)[0]=='ok','true middle dot'))
 erased=dot.copy();ImageDraw.Draw(erased).rectangle((0,6,6,12),fill=tuple(bg));neg('erased middle-dot with adjacent stroke rejected',lambda:need(member_glyph_fit(erased,(0,0,7,19),'·','S3 Century/400',20,ink,bg)[0]=='ok','dot'))
 adjacent=erased.copy();ImageDraw.Draw(adjacent).rectangle((5,8,6,10),fill=tuple(ink));neg('adjacent-only shifted dot rejected',lambda:need(member_glyph_fit(adjacent,(0,0,7,19),'·','S3 Century/400',20,ink,bg)[0]=='ok','dot'))
 layout={'inputId':'s3mask-file','inputTag':'INPUT','labelTag':'LABEL','siblingLabel':{'tag':'LABEL','for':'s3mask-file','sameParent':True,'connected':True,'text':'Import canonical virtual journal','rect':{'x':10,'y':10,'right':295,'bottom':20,'w':285,'h':10}},'connected':True,'belongs':True,'owner':{'id':'s3mask-file','tag':'INPUT'},'minWidth':'0px','maxWidth':'100%','viewport':[320,844,1],'theme':'light','scroll':{'x':0,'doc':305,'body':305,'bodyClient':305,'client':305},'input':{'x':10,'y':20,'w':285,'h':40,'right':295,'bottom':60},'label':{'x':10,'y':10,'w':285,'h':50,'right':295,'bottom':60}}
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
 neg('unrelated image path cannot claim legacy photo',lambda:legacy_photo_owner('/equipment/07-05/unrelated.png',native_img,native_img,legacy_doc,True,pin))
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
 ca={'ordinal':1,'raw':'x','writes':2};cb={'ordinal':10,'raw':'x','writes':2};ce=[{'id':'s3mask-file','tag':'INPUT','type':'click','ordinal':2,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False},{'id':'s3mask-file','tag':'INPUT','type':'cancel','ordinal':3,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False}]
 cr={'before':ca,'after':cb,'method':'Page.setInterceptFileChooserDialog','enable':{'enabled':True,'cancel':True},'enableResult':{},'disable':{'enabled':False},'disableResult':{},'emptyAfterHandler':{'tag':'INPUT','id':'s3mask-file','connected':True,'files':[],'value':'','ordinal':4}}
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
  title='Sartorius Incucyte S3 · Equipment inspection'if name=='source'else'Incucyte S3 QA peer only'
  return {'stage':stage,'target':name,'targetId':targets[name]['targetId'],'command':'Target.activateTarget','result':{},'source':w(name=='source',o),'peer':w(name=='peer',o),'x11':{'windowId':11,'focusedWindow':11,'tabTitle':title,'nativeTitle':title+' - Chrome'}}
 acts=[act('initial','source',0)];sn={}
 for j,k in enumerate(('mouse','pen','touch')):
  i=10+j*10;acts.extend([act(k+'-armed','source',i),act(k+'-departed','peer',i+3),act(k+'-returned','source',i+5)]);sn['focus-'+k+':before']={'ordinal':i+1};sn['focus-'+k+':departed']={'ordinal':i+4};sn['focus-'+k+':after']={'ordinal':i+6}
 driver={'version':'1.57.0','root':'/tmp/s3mask-focus-driver','package':'/tmp/s3mask-focus-driver/playwright','node':'/tmp/s3mask-focus-driver/playwright/driver/node','cli':'/tmp/s3mask-focus-driver/playwright/driver/package/cli.js','compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]}
 fc={'driver':driver,'targets':targets,'ignored':['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],'presentBackgroundSuppressors':[],'activations':acts,'x11':{'windowId':11,'focusedWindow':11,'sourceTitle':'Sartorius Incucyte S3 · Equipment inspection','nativeTitle':'Sartorius Incucyte S3 · Equipment inspection - Chrome','command':'xdotool windowfocus --sync'}}
 pos('exact modeled real-CDP activation control receipt',lambda:verify_focus_controls(fc,pages,sn))
 for what,mut in [('emulated focus',lambda v:v['targets']['source']['focusParams'].update(enabled=True)),('suppressed backgrounding',lambda v:v['presentBackgroundSuppressors'].append('--disable-renderer-backgrounding')),('foreign native X window',lambda v:v['activations'][2]['x11'].update(focusedWindow=12)),('source falsely visible after peer activation',lambda v:v['activations'][2]['source'].update(visibility='visible',documentHidden=False)),('wrong CDP target',lambda v:v['activations'][2].update(targetId='c'*32)),('wrong source frame',lambda v:v['targets']['source'].update(frameId='X'))]:
  bad=copy.deepcopy(fc);mut(bad);neg('modeled focus receipt rejects '+what,lambda bad=bad:verify_focus_controls(bad,pages,sn))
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
 # Independently derive every authored mask, observed denominator, and gap.
 matrix=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--matrix'],text=True))
 pos('70 independent authored mask combinations',lambda:need(matrix_verify(matrix)==70,'matrix'))
 bad=copy.deepcopy(matrix);bad[0]['frames'][0]['wells'][0]['mask'][0]^=1;neg('forged artificial source cell',lambda:matrix_verify(bad))
 bad=copy.deepcopy(matrix);bad[0]['frames'][1]['coverage']=1;neg('forged complete coverage with absent well',lambda:matrix_verify(bad))
 r=independent_report(seeds['normal']['raw']);pos('all selected masks withheld, no observed denominator',lambda:need(r['current']['marked']is None and r['current']['occupied']is None and r['current']['coverage']==0 and r['current']['lower']==0 and r['current']['upper']==1,'withheld'))
 for narrow in (False,True):
  for name in ('tile','trace'):
   plate=expected_plate(name,r,narrow);pos('independent authored geometry '+name+str(narrow),lambda plate=plate:need(len(plate)>20 and len([q for q in plate if q[0]=='text'])>5,'source topology'))
   q=next(x for x in plate if x[0]=='rect');native={k:str(v)for k,v in q[1].items()};pos('source chart exact typed SVG attrs '+name+str(narrow),lambda native=native,q=q:attrs_match(native,q[1]))
   neg('forged source chart SVG attrs '+name+str(narrow),lambda native=native,q=q:attrs_match({**native,'x':'999'},q[1]))
  trace=expected_plate('trace',r,narrow);pos('no fabricated occupancy dots or bridges when withheld '+str(narrow),lambda trace=trace:need(not any(q[0]=='circle'for q in trace)and len([q for q in trace if q[0]=='line'and 'stroke-dasharray'in q[1]])==6,'coverage only'))
 # Correct held-donor false admits: same-component true middle dot not unrelated strong fragment.
 for mode,pts in [('vertical',[(3,8),(3,9)]),('horizontal',[(2,8),(3,8)]),('faint+unrelated',[(2,8),(3,8),(2,9),(3,9)])]:
  forged=Image.new('RGB',(7,19),tuple(bg))
  for x,y in pts:forged.putpixel((x,y),tuple(round(b+(a-b)*(.32 if mode.startswith('faint')else.90))for a,b in zip(ink,bg)))
  if mode.startswith('faint'):forged.putpixel((3,14),tuple(ink))
  neg('middle dot rejects '+mode,lambda forged=forged:need(member_glyph_fit(forged,(0,0,7,19),'·','S3 Century/400',20,ink,bg)[0]=='ok','genuine supported dot'))
 neg('wrong enclosing file label tag',lambda:exact_file_layout({**layout,'labelTag':'DIV'},320,'light'))
 neg('offscreen actual native file input y',lambda:exact_file_layout({**layout,'input':{**layout['input'],'y':900,'bottom':940}},320,'light'))
 # Same native event, source URL and exclusive own target across early/late receipt.
 for k,v in [('eventToken',99),('sourceURL','http://127.0.0.1:1/peer'),('targetWindow',True),('writes',1)]:
  wrong={**late,k:v};neg('native pagehide rejects '+k,lambda wrong=wrong:native_pagehide_order(arm,before,wrong,[early,wrong]))
 # Other genuine source-retiring input must not be counted as isolated focus.
 d=events[0];u=events[-1]
 for item in [{**d,'type':'pointercancel','id':'foreign','ordinal':2.5},{**d,'type':'pointermove','buttons':0,'ordinal':2.5},{**d,'type':'pointermove','id':'foreign','ordinal':2.5},{**d,'type':'wheel','ordinal':2.5},{**d,'pointerId':99,'ordinal':2.5}]:
  neg('other native source gesture retirement '+item['type']+str(item.get('id'))+str(item.get('buttons'))+str(item.get('pointerId')),lambda item=item:need(focus(events+[{**item,'ordinal':3}]),'not isolated'))
 # Independent exact current module initiator URL and literal/line proof.
 origin=urllib.parse.urlsplit('http://127.0.0.1:12345');d={'frame':{'url':origin.geturl()+ROOT}}
 source=ROOT+'app.mjs';lines=pathlib.Path('public'+source).read_text().splitlines();line=next(i for i,x in enumerate(lines)if "from './session.mjs'"in x);col=lines[line].index("'./session.mjs'")
 path=ROOT+'session.mjs';r={'type':'Script','url':origin.geturl()+path,'documentURL':d['frame']['url'],'initiator':{'type':'script','url':origin.geturl()+source+'?viewer-theme=1','lineNumber':line,'columnNumber':col}}
 pos('native static script exact Acorn source literal and coordinate',lambda:exact_dependency(origin,r,r,path,d,False,{source,path},pathlib.Path('public')))
 for name,mut in [('wrong line',{'lineNumber':line+1}),('wrong column',{'columnNumber':col+1}),('wrong parent',{'url':origin.geturl()+ROOT+'pointer.mjs'}),('foreign origin',{'url':'https://evil.test'+source}),('wrong parent query',{'url':origin.geturl()+source+'?other=1'})]:
  x={**r,'initiator':{**r['initiator'],**mut}};neg('static native import rejects '+name,lambda x=x:exact_dependency(origin,x,x,path,d,False,{source,path},pathlib.Path('public')))
 for path in LEGACY_IMAGES:
  v={'type':'Image','documentURL':d['frame']['url'],'initiator':{'type':'other'}}
  pos('finite current documentary image native other exact owner/literal '+path,lambda path=path:exact_dependency(origin,v,v,path,d,False,{CURRENT_DOC,path},pathlib.Path('public')))
  neg('documentary image wrong owner '+path,lambda path=path:exact_dependency(origin,{**v,'documentURL':origin.geturl()+PEER},v,path,d,False,{CURRENT_DOC,path},pathlib.Path('public')))
 # A minified legacy import must bind the AST source coordinate, never
 # any broad matching literal in a comment, second string or dynamic call.
 import tempfile
 with tempfile.TemporaryDirectory() as td:
  build=pathlib.Path(td);(build/'_astro').mkdir();parent='/_astro/legacy.Exact.js';child='/_astro/chunk.Exact.js';src='import{n as a}from"./chunk.Exact.js";const z="./chunk.Exact.js";';(build/parent.lstrip('/')).write_text(src)
  o=urllib.parse.urlsplit('http://127.0.0.1:12345');doc0={'frame':{'url':o.geturl()+LEGACY.removesuffix('index.html')}};rq={'url':o.geturl()+child,'documentURL':doc0['frame']['url'],'type':'Script','initiator':{'type':'script','url':o.geturl()+parent,'lineNumber':0,'columnNumber':src.index('"')}}
  pos('legacy minified exact Acorn static import AST',lambda:exact_dependency(o,rq,rq,child,doc0,True,{parent,child},build,{o.geturl()+parent,o.geturl()+child}))
  for col in (src.rindex('"./'),src.index('"')+1):
   bad={**rq,'initiator':{**rq['initiator'],'columnNumber':col}};neg('legacy minified exact AST rejects unrelated literal column '+str(col),lambda bad=bad:exact_dependency(o,bad,bad,child,doc0,True,{parent,child},build,{o.geturl()+parent,o.geturl()+child}))
 # Independent modeled sequential source raster rendering. This paints
 # every grid stroke in original draw order, region path, exact captions and
 # scale, not merely the cells that the verifier later samples.
 def modeled_raster(rr,mode='light',outline=True,grid=True,wrong_style=False,shift=0):
  pal=source_raster_palette(mode);im=Image.new('RGB',(608,400),pal['paper']);draw=ImageDraw.Draw(im);font=canvas_font()
  def mix(p,c,a):im.putpixel(p,tuple(round(v+(w-v)*a)for v,w in zip(im.getpixel(p),c)))
  for j,v in enumerate(rr['graphic']['ink']):
   x,y=64+j%40*12,45+j//40*12;draw.rectangle((x,y,x+11,y+11),fill=pal['mark'if v else'panel'])
   if grid:
    for yy in range(y,y+12):
     for xx in (x-1,x,x+11,x+12):mix((xx,yy),pal['grid'],.225)
    for xx in range(x,x+12):
     for yy in (y-1,y,y+11,y+12):mix((xx,yy),pal['grid'],.225)
  if outline:
   x,y,X,Y=raster_region(rr);x+=shift;X+=shift;w=X-x;h=Y-y;solid=(rr['original']['maskStatus']=='present')!=wrong_style
   for start,delta,length,offset in [((x,y),(1,0),w,0),((X,y),(0,1),h,w),((X,Y),(-1,0),w,w+h),((x,Y),(0,-1),h,2*w+h)]:
    for k in range(length):
     d=k+.5
     if not solid and (offset+d)%14>=9:continue
     a,b=start[0]+delta[0]*d,start[1]+delta[1]*d
     for P in ([(math.floor(a),int(b)-1),(math.floor(a),int(b))]if delta[0]else[(int(a)-1,math.floor(b)),(int(a),math.floor(b))]):im.putpixel(P,pal['ink'])
  draw.rectangle((64,375,111,377),fill=pal['ink']);labels=[]
  o=rr['original']
  for text,x,y in [('Original printed graphic',64,32),('Region '+o['region']+(' · mask absent'if o['maskStatus']=='absent'else''),64,357),('1 mm / 4 px',122,389),('Origin at upper left',341,389)]:
   draw.text((x,y),text,font=font,fill=pal['ink'],anchor='ls');gg=[]
   for i,ch in enumerate(text):
    m=canvas_font_metrics(ch);prefix=font.getlength(text[:i]);gg.append({'ch':ch,'ordinal':i,'prefix':prefix,'metrics':m,'box':[x+prefix-m['left'],y-m['ascent'],x+prefix+m['right'],y+m['descent']],'advance':m['width']})
   labels.append({'text':text,'x':x,'y':y,'metrics':canvas_font_metrics(text),'glyphs':gg})
  q={'id':'s3mask-raster','tag':'CANVAS','connected':True,'backing':[608,400],'font':'28px "S3 Gothic", sans-serif','fonts':[{'family':'S3 Gothic','status':'loaded'}],'labels':labels,'rect':{'x':0,'y':0,'w':285,'h':188},'border':['1px']*4}
  return im,q
 rr=independent_report(seeds['visual']['raw']);im,rq=modeled_raster(rr)
 pos('modeled exact source dashed outline, every grid boundary and raster glyph',lambda:raster_verify(im,rq,rr,'light'))
 # Source U native Chromium upper-corner alternatives; model both palettes,
 # preserving original strict ideal branch and all other edge/grid classes.
 for mode in ('light','dark'):
  pal=source_raster_palette(mode);native,q0=modeled_raster(rr,mode);points=[]
  for gap in region_samples(rr):
   if gap['marked']:continue
   for pp in gap['pixels']:
    xx,yy=pp;xm=(xx-64)%12;ym=(yy-45)%12
    if ym==0 and xm in (0,11) and abs(source_gap_grid_alpha(pp)-(.399375 if xm==0 else .534515625))<.00001:
     points.append((gap,pp));base=raster_base(rr,pal,*pp);alpha=.225 if xm==0 else .399375;native.putpixel(pp,tuple(round(v+(w-v)*alpha)for v,w in zip(base,pal['grid'])))
  need(points,'exact U upper-corner source scope')
  pos('modeled native exact U upper corner alternatives '+mode,lambda native=native,q0=q0,rr=rr,mode=mode:raster_verify(native,q0,rr,mode))
  for label,pixel in [('erased',None),('foreign palette',(255,0,255)),('faint',(1,1,1))]:
   bad=native.copy();gap,pp=points[0];base=raster_base(rr,pal,*pp);bad.putpixel(pp,base if pixel is None else pixel)
   neg('native corner alternative rejects '+mode+' '+label,lambda bad=bad,q0=q0,rr=rr,mode=mode:raster_verify(bad,q0,rr,mode))
  gap,pp=points[0];alt=.225 if (pp[0]-64)%12==0 else .399375
  neg('corner alternative rejects wrong original region '+mode,lambda:need(gap_grid_valid({'original':{**rr['original'],'region':'B'}},gap,pp,alt),'scope'))

 for mode in ('light','dark'):
  for name,rep in [('present',independent_report(None)),('absent',rr)]:
   im0,q0=modeled_raster(rep,mode);pos('modeled original '+mode+' '+name+' exact grid and perimeter',lambda im0=im0,q0=q0,rep=rep,mode=mode:raster_verify(im0,q0,rep,mode))
   if name=='absent':
    for style in ('magenta','erased grid'):
     wrong=im0.copy();pal=source_raster_palette(mode)
     for gap in region_samples(rep):
      if not gap['marked']:
       for p in gap['pixels']:wrong.putpixel(p,(255,0,255)if style=='magenta'else raster_base(rep,pal,*p))
     neg('actual dashed outline gaps reject '+mode+' '+style,lambda wrong=wrong,q0=q0,rep=rep,mode=mode:raster_verify(wrong,q0,rep,mode))
   for label,kwargs in [('removed outline',{'outline':False}),('removed grid',{'grid':False}),('shifted exact outline',{'shift':5}),('wrong solid/dash style',{'wrong_style':True})]:
    bad,qbad=modeled_raster(rep,mode,**kwargs);neg('raster '+mode+' '+name+' rejects '+label,lambda bad=bad,qbad=qbad,rep=rep,mode=mode:raster_verify(bad,qbad,rep,mode))
 bad=im.copy();bad.putpixel((64+5*12+6,45+8*12+6),(231,223,207));neg('one missing originally marked raster cell',lambda:raster_verify(bad,rq,rr,'light'))
 bad=im.copy();ImageDraw.Draw(bad).rectangle((0,0,607,40),fill=(240,233,217));neg('blank source raster title',lambda:raster_verify(bad,rq,rr,'light'))
 neg('foreign native raster font rejected',lambda:raster_verify(im,{**rq,'font':'28px Arial'},rr,'light'))
 reused=copy.deepcopy(rq);seen={}
 for l in reused['labels']:
  for g in l['glyphs']:
   if not g['ch'].isspace():
    if g['ch']in seen:g['box']=seen[g['ch']]
    else:seen[g['ch']]=g['box']
    g['advance']=1
 neg('reused same-char glyph crop and fabricated unit advances rejected',lambda:raster_verify(im,reused,rr,'light'))
 for key,value in [('prefix',0),('advance',1),('box',[64,11,80,38]),('ordinal',99)]:
  bad=copy.deepcopy(rq);bad['labels'][1]['glyphs'][2][key]=value;neg('raster exact native glyph '+key+' refused',lambda bad=bad:raster_verify(im,bad,rr,'light'))
 # Narrow renderer composition uses finite CSS scaling. This is a modeled
 # bilinear source comparison, not new native evidence.
 def composite(im):
  frame=Image.new('RGB',(285,188),(240,233,217));frame.paste(im.resize((283,186),Image.Resampling.BILINEAR),(1,1));return frame
 pos('modeled complete CSS source grid and absent region perimeter',lambda:raster_compositor_geometry(composite(im),rq,rr,'light',[0,0,285,188]))
 for mode in ('light','dark'):
  for rep in (independent_report(None),rr):
   raw,q=modeled_raster(rep,mode);paper=source_raster_palette(mode)['paper']
   for w in (283,353,606):
    h=round(w*400/608);q1={**q,'rect':{'x':0,'y':0,'w':w+2,'h':h+2}};f=Image.new('RGB',(w+2,h+2),paper);f.paste(raw.resize((w,h),Image.Resampling.BILINEAR),(1,1))
    pos('modeled exact CSS perimeter/grid '+mode+' '+rep['original']['maskStatus']+' width'+str(w),lambda f=f,q1=q1,rep=rep,mode=mode:raster_compositor_geometry(f,q1,rep,mode,[0,0,*f.size]))

 for label,kwargs in [('removed compositor outline',{'outline':False}),('removed compositor grid',{'grid':False}),('wrong compositor dash style',{'wrong_style':True})]:
  bad,_=modeled_raster(rr,**kwargs);neg(label,lambda bad=bad:raster_compositor_geometry(composite(bad),rq,rr,'light',[0,0,285,188]))
 panel=Image.new('RGB',(12,12),(231,223,207));neg('invisible native same-background trace stroke',lambda:need(stroke_pixel(panel,6,6,(128,83,39),(231,223,207),1,1),'contrast'))
 ImageDraw.Draw(panel).line((0,6,11,6),fill=(128,83,39),width=1);pos('native-shaped contrasting trace stroke',lambda:need(stroke_pixel(panel,6,6,(128,83,39),(231,223,207),1,1),'contrast'))
 # Exact separate MicroTester native pixel crops, modeled only; new source-owned
 # native decoration metadata and new full native image remain mandatory.
 glyphs=[('narrow_320', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e0b6f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [37, 37, 34], [240, 233, 217], 'f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522252522'), ('narrow_320', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_320', 'dark', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262534482c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252426252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_320', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [243, 233, 210], [37, 36, 32], '2524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e54392720252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_390', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d92525222525222525222525228a877e'), ('narrow_390', 'light', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_390', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d28c8779'), ('narrow_390', 'dark', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252426252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'nav', 0, 0, 14, 15, 'l', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8cdbba8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3e9c180f0d39e6d3822252e519bcad3e9ca92f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'dark', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2632597c2c405fb7d9d2f3e3aa894d26324d6b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2')]
 for j,(case0,theme,role,ordinal,node,begin,end,ch,size,W,H,target,bg,hx) in enumerate(glyphs):
  im=Image.frombytes('RGB',(W,H),bytes.fromhex(hx));idx=0 if role=='nav'else node//2
  href,text=(NAV_LINKS[ordinal]if role=='nav'else SERIES_LINKS[idx]);m={'text':ch,'size':size,'link':True,'owner':{'tag':'A','contained':True,'rootTag':'A'if role=='nav'else'P'},'kind':'native-range','opacity':1,'node':node,'begin':begin,'end':end,'decoration':{'tag':'A','connected':True,'within':True,'index':idx,'href':href,'text':text,'line':'underline','style':'solid','offset':'3px','thickness':'auto','color':'rgb('+', '.join(map(str,target))+')'}}
  arg=((0,0,W,H),m,role,ordinal,target,bg,'S3 Gothic/400')
  pos('donor actual pixels modeled source link underline shape '+str(j),lambda im=im,arg=arg:native_underlined_stem(im,*arg))
  bad=im.copy();bad.paste(tuple(bg),(0,0,W,H-1));neg('retained underline alone rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  bad=im.copy();bad.putpixel((W//2,H-2),tuple(target));neg('native underline no paper gap rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  bad=im.copy();bad.putpixel((0,H-1),tuple(bg));neg('partial underline rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  for name,changed in [('nonlink',{**m,'link':False}),('foreign href',{**m,'decoration':{**m['decoration'],'href':'/foreign/'}}),('wrong underline offset',{**m,'decoration':{**m['decoration'],'offset':'4px'}})]:
   neg('native stem rejects '+name+' '+str(j),lambda changed=changed,im=im,arg=arg:native_underlined_stem(im,arg[0],changed,*arg[2:]))
 # Model exact SVG source tick text geometry against the pinned Gothic
 # advance, retaining native per-row identity and actual own glyph boxes.
 text='100%';face=ImageFont.truetype(FONT_PATHS['S3 Gothic/700'],20);width=face.getlength(text);attrs={'x':60,'y':98,'text-anchor':'end','font-size':20};t=[1,0,0,1,1,1];left=61-width;baseline=99
 gg=[]
 for i,ch in enumerate(text):
  st=left+face.getlength(text[:i]);en=left+face.getlength(text[:i+1]);gg.append({'ordinal':i,'text':ch,'start':[st,baseline],'end':[en,baseline],'rect':{'x':st,'y':baseline-20*.739,'w':en-st,'h':20},'owner':{'root':'s3mask-trace','node':'text','connected':True,'within':True,'rowOrdinal':1}})
 row={'text':text,'textLength':width,'rect':{'x':left,'y':baseline-20*.739,'w':width,'h':20},'glyphs':gg}
 pos('exact native modeled owning SVG narrow 100% text row',lambda:svg_text_geometry(row,attrs,t,1,set(),20,'s3mask-trace'))
 for label,change in [('outside row',{'rect':{**gg[1]['rect'],'x':100}}),('reused matching char',{'rect':gg[2]['rect']}),('wrong owner row',{'owner':{**gg[1]['owner'],'rowOrdinal':9}}),('foreign baseline',{'start':[gg[1]['start'][0],200]}),('out-of-order advance',{'start':gg[0]['start']}),('wrong ordinal',{'ordinal':9})]:
  bad=copy.deepcopy(row);bad['glyphs'][1].update(change);neg('native SVG unique glyph rejects '+label,lambda bad=bad:svg_text_geometry(bad,attrs,t,1,set(),20,'s3mask-trace'))
 seen={tuple(gg[0]['rect'][k]for k in ('x','y','w','h'))};neg('same SVG glyph rectangle previously used by foreign row',lambda:svg_text_geometry(row,attrs,t,1,set(seen),20,'s3mask-trace'))
 for shift in (-100,100,2.0):
  bad=copy.deepcopy(row);bad['rect']['y']+=shift
  for g in bad['glyphs']:g['rect']['y']+=shift
  neg('co-shifted all native SVG row and glyph crops with stale source baseline '+str(shift),lambda bad=bad:svg_text_geometry(bad,attrs,t,1,set(),20,'s3mask-trace'))
 # Repeated identical tile labels must bind their distinct native source
 # baselines rather than accepting the complete other row's ink geometry.
 moved=copy.deepcopy(row);moved['rect']['y']+=244
 for g in moved['glyphs']:g['rect']['y']+=244;g['start'][1]+=244;g['end'][1]+=244
 attrs2={**attrs,'y':attrs['y']+244};pos('distinct repeated source label at later tile baseline',lambda:svg_text_geometry(moved,attrs2,t,1,set(),20,'s3mask-trace'))
 neg('foreign repeated label full native row and glyph baseline',lambda:svg_text_geometry(moved,attrs,t,1,set(),20,'s3mask-trace'))
 widened=copy.deepcopy(row);widened['rect']['x']-=30;widened['rect']['w']+=60;neg('forged broad SVG owning row span',lambda:svg_text_geometry(widened,attrs,t,1,set(),20,'s3mask-trace'))
 shortened=copy.deepcopy(row);shortened['glyphs'][-1]['end'][0]-=4;shortened['glyphs'][-1]['rect']['w']-=4;neg('wrong terminal source SVG advance',lambda:svg_text_geometry(shortened,attrs,t,1,set(),20,'s3mask-trace'))
 grid={'x1':72,'y1':90,'x2':72,'y2':340,'class':'gridline'};cover=('line',{'x1':72,'y1':80,'x2':72,'y2':349,'stroke':'var(--ink)','stroke-width':2},None)
 pos('exact later collinear source cursor can fully overdraw one gridline',lambda:need(gridline_fully_overdrawn(grid,[cover]),'exact overlap'))
 for name,change in [('parallel',{'x1':73,'x2':73}),('partial',{'y2':200}),('dashed',{'stroke-dasharray':'8 5'}),('thin',{'stroke-width':1})]:
  neg('unproven SVG grid exception '+name,lambda change=change:need(gridline_fully_overdrawn(grid,[('line',{**cover[1],**change},None)]),'not fully overdrawn'))
 # Actual fractional two-pixel source gridline evidence in a modeled
 # narrow CSS viewport; blank, shifted or wrong-owner are rejected.
 attrs={'x1':72,'y1':152.5,'x2':288,'y2':152.5,'class':'gridline'};t=[.88,0,0,.88,1,1];plot={'role':'img','tag':'svg','ctm':t,'viewport':[320,844,1]};child={'owner':True,'css':{'strokeOpacity':'0.55'}};panel=(231,223,207);grid=(136,125,110)
 im=Image.new('RGB',(320,396),panel);perp=t[5]+152.5*t[3];i=math.floor(perp-.5);color=tuple(round(a+.2*(b-a))for a,b in zip(panel,grid))
 ImageDraw.Draw(im).rectangle((60,i,260,i+1),fill=color)
 pos('modeled exact continuous split-pixel source gridline',lambda:split_source_gridline(im,plot,child,attrs,'light',[0,0,320,396],grid,panel))
 blank=Image.new('RGB',im.size,panel);neg('erased native split gridline',lambda:split_source_gridline(blank,plot,child,attrs,'light',[0,0,320,396],grid,panel))
 bad=Image.new('RGB',im.size,panel);ImageDraw.Draw(bad).rectangle((60,i+1,260,i+2),fill=color);neg('shifted native split gridline',lambda:split_source_gridline(bad,plot,child,attrs,'light',[0,0,320,396],grid,panel))
 neg('foreign native split gridline owner',lambda:split_source_gridline(im,plot,{**child,'owner':False},attrs,'light',[0,0,320,396],grid,panel))
 pos('exact original static graphic example',lambda:need(independent_report(None)['original']==load(pathlib.Path('public/equipment/07-05/example-review.json')),'exact original'))
 neg('duplicate checkpoint JSON key rejected',lambda:state(seeds['a']['raw'].replace('"sequence":1','"sequence":1,"sequence":1')))
 # Actual layout bounds capture every visible control/graph independent of screenshot crop.
 rr=[]
 def node(path,tag,id='',classes='',rect=[10,20,295,70],overflow='visible',**extra):
  z={'path':path,'tag':tag,'id':id,'classes':classes,'for':None,'type':None,'visible':True,'rect':list(rect),'client':int(rect[2]-rect[0]),'scroll':int(rect[2]-rect[0]),'overflowX':overflow,'overflowY':overflow,'connected':True,**extra};rr.append(z);return z
 node([],'HTML',rect=[0,0,305,1000]);node([0],'HEAD',rect=[0,0,0,0],visible=False);node([1],'BODY',rect=[0,0,305,1000]);node([1,0],'MAIN','s3mask-custody',rect=[1,0,305,1000]);node([1,0,0],'DIV','s3mask-host',overflow='hidden');node([1,0,0,0],'CANVAS','s3mask-model');node([1,0,1],'SECTION','s3mask-chart');node([1,0,1,0],'ARTICLE',classes='thermal')
 for j,(k,t) in enumerate([('trace','svg'),('frame','SELECT'),('well','SELECT'),('policy','SELECT'),('advance','BUTTON'),('rewind','BUTTON')]):node([1,0,1,0,j],t,'s3mask-'+k)
 for j,(k,t) in enumerate([('raster','CANVAS'),('tile','svg'),('reset','BUTTON')],1):node([1,0,1,j],t,'s3mask-'+k)
 for j,k in enumerate(('download','report','seal','repair'),2):node([1,0,j],'BUTTON','s3mask-'+k)
 node([1,0,6],'LABEL',classes='file-box');node([1,0,6,0],'INPUT','s3mask-file',type='file')
 whole={'viewport':[320,844,1],'scroll':{'x':0,'doc':305,'body':305,'client':305,'bodyClient':305},'theme':'light','rows':rr}
 def byid(v,k):return next(x for x in v['rows']if x['id']=='s3mask-'+k)
 pos('modeled exact native per-element typed ancestry and real client bounds',lambda:exact_narrow_layout(whole,320,'light'))
 for what,mut in [('foreign element x',lambda x:byid(x,'file')['rect'].__setitem__(0,-4)),('gutter overflow',lambda x:byid(x,'model')['rect'].__setitem__(2,310)),('missing chart',lambda x:x['rows'].remove(byid(x,'chart'))),('body intrinsic overflow',lambda x:x['scroll'].update(body=304,bodyClient=300)),('horizontal scroll',lambda x:x['scroll'].update(x=1)),('fake file DIV',lambda x:byid(x,'file').update(tag='DIV')),('fake chart DIV',lambda x:byid(x,'raster').update(tag='DIV')),('fake canvas DIV',lambda x:byid(x,'model').update(tag='DIV')),('hidden clipping chart',lambda x:byid(x,'chart').update(overflowX='hidden')),('file ancestor concealed',lambda x:next(y for y in x['rows']if y['classes']=='file-box').update(overflowX='hidden')),('wrong enclosing label tag',lambda x:next(y for y in x['rows']if y['tag']=='LABEL').update(tag='DIV')),('file outside ancestor vertically',lambda x:byid(x,'file')['rect'].__setitem__(3,90)),('model outside exact host vertically',lambda x:byid(x,'model')['rect'].__setitem__(3,90))]:
  bad=copy.deepcopy(whole);mut(bad);neg('native layout rejects '+what,lambda bad=bad:exact_narrow_layout(bad,320,'light'))
 # Exact source matte reciprocal: modeled pinned Three float32 transform from actual vendor.
 clear=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color('#e8dfce').getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))"],text=True));cl={'context':0,'ordinal':3,'rgba':clear};g={'expectedClear':clear};r={'theme':'light','matte':{'shared':'#e8dfce','css':'#e8dfce','clear':cl},'scene':{'clear':cl,'renderOrdinal':4},'snapshot':{'ordinal':6},'before':{'ordinal':5}}
 pos('modeled exact Three float32 renderer/clear ordinal',lambda:exact_matte(r,g,{'clears':[cl]}))
 for what,changed in [('wrong context',{**cl,'context':1}),('wrong clear float',{**cl,'rgba':[232/255,223/255,206/255,1]}),('future clear',{**cl,'ordinal':7})]:
  bad={**r,'matte':{**r['matte'],'clear':changed},'scene':{**r['scene'],'clear':changed}};neg('native clear rejects '+what,lambda bad=bad,changed=changed:exact_matte(bad,g,{'clears':[changed]}))
 neg('stale correct native clear superseded by later wrong clear before actual render',lambda:exact_matte(r,g,{'clears':[cl,{'context':0,'ordinal':4,'rgba':[0,0,0,1]}]}))
 neg('duplicate native clear ordinal rejected',lambda:exact_matte(r,g,{'clears':[cl,cl]}))
 print(json.dumps(out,separators=(',',':')))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 oid=lambda ref:subprocess.check_output(['git','rev-parse',ref],text=True).strip()
 need(oid('HEAD')==a.head and oid('HEAD~5')=='297db965b87f77216791451dea6f39d837d3f4d6' and oid('HEAD~5^{tree}')=='a5c44951e5dce7673ced7994381c229e7c9ee720' and oid('HEAD~4')=='a19014e4888116106ac405d0cb29db2edfca3e1d' and oid('HEAD~4^{tree}')=='f7a9d6152965f0f927ac396a2d797bb2582f5d1c'and oid('HEAD~3')=='4381f1b033bf66fb0c22aca1058112c040b240e3'and oid('HEAD~3^{tree}')=='eb12a6f19780c0904c66ee7b827299a6c0033ef9'and oid('HEAD~2')=='b08b0e503dce023341c6e72a078c176087c953a2'and oid('HEAD~2^{tree}')=='4f0ef4ea6c7b75c3c8af5ac6f0671c4cf988c1df'and oid('HEAD~1')=='8c3daf33611b696bcf922b87e8b7604d9794a031'and oid('HEAD~1^{tree}')=='46a2038611271b7f9c078fa0f26a65405b3d8df5','fresh actual union checkout independent exact source and three prior actual lineages')
 for ref,parent in [('HEAD','HEAD~1'),('HEAD~1','HEAD~2'),('HEAD~2','HEAD~3'),('HEAD~3','HEAD~4'),('HEAD~4','HEAD~5')]:need(subprocess.check_output(['git','rev-list','--parents','-n','1',ref],text=True).split()==[oid(ref),oid(parent)],'exact introduced parent chain, excluding main shallow boundary')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation')
 need(sorted(x.name for x in a.root.iterdir())==sorted('s3mask-0705-'+c for c in CASES),'exact complete official natural native case artifact roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/07-05/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('s3mask-0705-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and independently rebuilt exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact modeled fixture receipts')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':4,'negative':18},'exact modeled reciprocal geometry receipts')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'modeled independent adversary receipt')
  for name in ['source22.log','source24.log']:
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 33\b',s) and re.search(r'(?:#|ℹ) pass 33\b',s) and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 33 approved original/current tests')
  ln=load(folder/'lineage.json');need(ln['base']=='297db965b87f77216791451dea6f39d837d3f4d6'and ln['baseTree']=='a5c44951e5dce7673ced7994381c229e7c9ee720'and ln['sourceTree']=='f7a9d6152965f0f927ac396a2d797bb2582f5d1c'and ln['sourceCommit']=='a19014e4888116106ac405d0cb29db2edfca3e1d'and ln['firstActual']=='4381f1b033bf66fb0c22aca1058112c040b240e3'and ln['firstActualTree']=='eb12a6f19780c0904c66ee7b827299a6c0033ef9'and ln['secondActual']=='b08b0e503dce023341c6e72a078c176087c953a2'and ln['secondActualTree']=='4f0ef4ea6c7b75c3c8af5ac6f0671c4cf988c1df'and ln['secondQaPaths']==sorted(['.github/workflows/equipment-07-05-incucyte-native-first.yml']+['scripts/equipment-models/07-05/'+p for p in ('browser.py','runtime.js','union.py')])and ln['thirdActual']=='8c3daf33611b696bcf922b87e8b7604d9794a031'and ln['thirdActualTree']=='46a2038611271b7f9c078fa0f26a65405b3d8df5'and ln['thirdQaPaths']==sorted(['.github/workflows/equipment-07-05-incucyte-native-first.yml']+['scripts/equipment-models/07-05/'+p for p in ('browser.py','union.py')])and ln['qa']==a.head and ln['qaTree']==oid('HEAD^{tree}') and [ln[k]for k in ('baseLeaves','sourceLeaves','firstActualLeaves','secondActualLeaves','thirdActualLeaves','qaLeaves')]==[9589,9601,9609,9609,9609,9609]and ln['firstQaPaths']==sorted(['.github/workflows/equipment-07-05-incucyte-native-first.yml']+['scripts/equipment-models/07-05/'+p for p in ('browser.py','fixtures.mjs','geometry.mjs','roles.json','runtime.js','union.py','source-pins.json')])and ln['qaPaths']==sorted(['.github/workflows/equipment-07-05-incucyte-native-first.yml']+['scripts/equipment-models/07-05/'+p for p in ('browser.py','runtime.js','union.py')]),'exact source and sole four-path QA successor ancestry');lineages.append(ln)
  sourcePins=load(pathlib.Path(__file__).with_name('source-pins.json'));need(load(folder/'source-pins.json')==sourcePins and len(sourcePins)==58,'exact source pin receipt')
  for r in sourcePins:
   b=pathlib.Path(r['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(r['bytes'],r['sha256'],r['git']),'independent source pin '+r['path'])
  m22=load(folder/'matrix22.json');m24=load(folder/'matrix24.json');need(m22==m24==json.loads(subprocess.check_output(['node','scripts/equipment-models/07-05/fixtures.mjs','--matrix'],text=True))and matrix_verify(m22)==70,'exact dual/fresh source matrix and independent mask comparator')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success');need(load(p/'plot-diagnostics.json')==[],'no unretained or mismatched actual plot producer diagnostics')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,docs,pages,seeds);charts,glyphs,pixels=charts_verify(p,images,docs,case,seeds,load(p/'overviews.json'));roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);layout_elements=verify_narrow_layouts(p,images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeSVGglyphs':glyphs,'nativeSVGpixelSupports':pixels,'independentMatrixChecks':70,'nativeNamedSnapshots':snap,'actions':act,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeLayoutElements':layout_elements,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact source+QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software evidence only; no equipment operation, manufacturing, biological, calibration, physical headset or formal engineering acceptance. Browser default link ink is separately identified.','cases':result},indent=2))
if __name__=='__main__':main()
