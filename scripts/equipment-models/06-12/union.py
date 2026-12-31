"""Independently verify complete native MicroTester G2 evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/06-12/current/';KEY='bts.06-12.dry-spring-compliance-journal.v1';SCHEMA=KEY;FIXTURE='BTS-DRY-SPRING-01+BTS-DIMENSIONLESS-SERIES-COMPLIANCE-A'
LEGACY='/simulations/equipment/06-12/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/06-12/spring.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>MicroTester G2 QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-06-12-microtester-viewport-f24eae'
PRIOR_TERMINAL={'run': {'id': 53019884425, 'head_sha': 'f24eae28430f63ece0b60835efac4ae34e482809', 'head_branch': 'equipment/qa-06-12-microtester-first-8cfb41', 'event': 'push', 'run_attempt': 1, 'status': 'completed', 'conclusion': 'failure'}, 'jobs': {'capture (focus)': [164170196788, 'completed', 'success'], 'capture (authority)': [164170197056, 'completed', 'success'], 'capture (viewport)': [164170197060, 'completed', 'failure'], 'capture (normal)': [164170197099, 'completed', 'success'], 'capture (gl)': [164170197105, 'completed', 'success'], 'capture (narrow_320)': [164170197130, 'completed', 'success'], 'capture (lifecycle)': [164170197141, 'completed', 'success'], 'capture (narrow_768)': [164170197161, 'completed', 'success'], 'capture (narrow_390)': [164170197238, 'completed', 'success'], 'capture (pointer)': [164170197270, 'completed', 'success'], 'capture (visual)': [164170197281, 'completed', 'success'], 'capture (integrity)': [164170197323, 'completed', 'success'], 'capture (consent)': [164170197410, 'completed', 'success'], 'union': [164174217185, 'completed', 'failure']}, 'artifacts': {'mt0612-0612-focus': [18353475218, 1628775, 'sha256:b9cfddb422fa20a6e53c00e64300b37dedf5b833907e124a83002d2842b7f074'], 'mt0612-0612-lifecycle': [18353181648, 173861, 'sha256:c44b7afb5d450d55c579051eabaee52c0045199c53268a2e57fedb346ed1d7b6'], 'mt0612-0612-narrow_320': [18353066649, 23721340, 'sha256:d16ca19587f4a471d77e703a64608c7fb396a6a12f8b8e5f793833844297e99f'], 'mt0612-0612-visual': [18352972690, 5460492, 'sha256:fa84ad73545ffb7d8d7f26b7f11c505382920fb26d693bf88dd9f110d0b473c9'], 'mt0612-0612-consent': [18352881583, 1002312, 'sha256:6cadadf538e88588c826a38cd091c6b232cf26c659de56fb2604f1fcdb44f28f'], 'mt0612-0612-integrity': [18352861583, 179479, 'sha256:6855c132d768570554653c7e80d064d30c958c4bdff0267f1f1a2eb658903cd1'], 'mt0612-0612-gl': [18352389010, 281370, 'sha256:8344ad714ac20aef91d63035e66f117da077ab7a9776694b6dda23ddc0c1f202'], 'mt0612-0612-narrow_390': [18352349631, 25227388, 'sha256:46ab0e1dc3a39ebc8a30e0e3e21e233f6ef5db9b913c5af340c1c2b7f1c35c7e'], 'mt0612-0612-authority': [18352108734, 221428, 'sha256:94231de7d8a147d194880e49e9e87c52d10ae2f21a09887ad1ab06e75474dff3'], 'mt0612-0612-normal': [18352012857, 2066494, 'sha256:7000e571674048dfee381a943c356b9e4dd0f8b640df56150700ab650a108aac'], 'mt0612-0612-viewport': [18352002992, 617453, 'sha256:ad7dc38966a2486fca6171d380f9266a2edb51b9ecbf10a4c9df257ebc2fbf0e'], 'mt0612-0612-pointer': [18351463853, 1468316, 'sha256:d759325bcd8145af238314c8f2784a3fa53646dc096f7d072febbc66883771d8'], 'mt0612-0612-strict-union': [18351449754, 53728, 'sha256:cd86a4c70a94906cf3abca2645791ddc61569daf10dbf61c5f7c156ecbc5402e'], 'mt0612-0612-narrow_768': [18351084634, 28694556, 'sha256:a9aff84e3a1b9d4430b4c2a51100f90a08dddb70116038a14ee1337456cefb2e']}}
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'documentaryOnly':True,'independentAuthoredFixturesOnly':True,'physicalOperation':False,'manufacturing':False,'calibrated':False,'biological':False,'realForceMeasurement':False,'materialPrediction':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
SOURCES={'model':'80a2a7feff072e13b0ceb572bb0ebcd30d01fecc3fcc3b74371d3ce89603b0c9','history':'4ae329645f68f0604518721ef228be5ad927cf84d08ea39f36aa35db5fd582bc','solver':'032c155ed6dfefa3a0c7779bb59baadc62200f86732f0555df2968df475af1f5','example':'9fc355e69fa0e7625b18ca273c86dd7a50526c83040ec53a0319c2ee8a888d90','interaction':'d044843a7e11776049b623030558f72218c789d0c4ac3821557e6b01896b04dc'}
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
def point(travel,k):
 need(type(travel)is int and 0<=travel<=160 and k in (.02,.04,.08),'exact dry input')
 stroke=max(0,travel-25);ideal=stroke/(1/k+1/.16);over=ideal>5+1e-12
 displayed=None if over else math.floor(ideal/.01+.5)*.01
 return {'travelUm':travel,'contact':stroke>0,'totalCompressionUm':stroke,'idealMn':ideal,'displayedMn':displayed,'springCompressionUm':ideal/k,'beamDeflectionUm':ideal/.16,'reconstructedSpringUm':None if over else max(0,stroke-displayed/.16),'overload':over}
def run_trace(travel,k):
 end=point(travel,k);need(not end['overload'],'virtual overload')
 rows=[point(x,k)for x in range(0,travel,5)]+[end]
 def slope(x):
  chosen=[p for p in rows if p[x]>0 and p['displayedMn']>0]
  if len(chosen)<2:return None
  xx=xy=0.
  for p in chosen:xx+=p[x]*p[x];xy+=p[x]*p['displayedMn']
  return xy/xx
 return {'travelUm':travel,'springK':k,'rows':rows,'fits':{'effectiveMnPerUm':slope('totalCompressionUm'),'springMnPerUm':slope('reconstructedSpringUm')},'peakDisplayedMn':end['displayedMn']}
def dry_initial():return {'travelUm':100,'springK':.04,'showPreview':False,'result':None,'error':None}
def dry_checkpoint(d):return {**d,'preview':point(d['travelUm']if d['showPreview']else 0,d['springK'])}
def blank():return {'sequence':0,'sealed':False,'dry':dry_checkpoint(dry_initial()),'step':10,'ratio':4}
def state(raw):
 s=blank();dry=dry_initial();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw,object_pairs_hook=unique_pairs);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint'] and all(d[k]==v and (not isinstance(v,dict)or list(d[k])==list(v))for k,v in head.items()) and len(units(raw))*2<=262144 and isinstance(d['events'],list) and len(d['events'])<=160,'exact source-bound canonical MicroTester G2 journal')
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed'] and (i<159 or e['action']=='seal'),'typed journal sequence, seal bound');a,v=e['action'],e['value']
  if a in ('togglePreview','run','reset','seal','advance','rewind'):
   need(v is None,'null action payload')
   if a=='togglePreview':dry['showPreview']=not dry['showPreview'];dry['error']=None
   elif a=='reset':dry=dry_initial()
   elif a=='run':
    if point(dry['travelUm'],dry['springK'])['overload']:dry['error']='Virtual 5 mN ceiling exceeded. Choose less travel or a softer spring; no trace was recorded.';dry['result']=None
    else:dry['result']=run_trace(dry['travelUm'],dry['springK']);dry['error']=None;dry['showPreview']=True
   elif a=='advance':need(s['step']<20,'last normalized step');s['step']+=1
   elif a=='rewind':need(s['step']>0,'first normalized step');s['step']-=1
   else:s['sealed']=True
  elif a=='step':need(type(v)is int and 0<=v<=20,'dimensionless step');s['step']=v
  elif a=='ratio':need(type(v)in(int,float) and v in [.25,1,4,16],'dimensionless ratio');s['ratio']=v
  elif a=='travel':need(type(v)is int and 0<=v<=160,'fictitious travel');dry.update(travelUm=v,result=None,error=None)
  elif a=='stiffness':need(type(v)in(int,float) and v in [.02,.04,.08],'fictitious stiffness');dry.update(springK=v,result=None,error=None)
  else:raise AssertionError('unknown independent action')
  s['sequence']=i+1
 s['dry']=dry_checkpoint(dry)
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s),'exact independent dry and normalized checkpoint');return d
def comparison(ratio,step):
 need(type(ratio)in(int,float)and ratio in (.25,1,4,16)and type(step)is int and 0<=step<=20,'exact normalized parameters')
 rows=[]
 for i in range(21):
  u=i/20;beam=u/(1+ratio);spring=u-beam;f=spring;bf=ratio*beam
  need(abs(spring-u/(1+1/ratio))<1e-14 and abs(f-bf)<1e-14,'independent equal force')
  rows.append({'step':i,'total':u,'beam':beam,'spring':spring,'load':f,'beamLoad':bf,'balanceResidual':f-bf,'displacementResidual':u-(spring+beam),'apparentSlope':ratio/(1+ratio),'recoveredSlope':None if spring==0 else f/spring})
 return {'fixture':'BTS-DIMENSIONLESS-SERIES-COMPLIANCE-A','scope':'Independent ideal linear spring comparison; dimensionless, contact already established.','ratio':ratio,'step':step,'samples':rows,'current':rows[step]}
def matrix_verify(rows):
 need(rows==[comparison(r,20)for r in (.25,1,4,16)],'exact independent normalized comparison roster');return 84
def independent_report(raw):
 s=state(raw)['checkpoint'];return {'schema':'bts.06-12.dry-spring-compliance-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':s['dry'],'comparison':comparison(s['ratio'],s['step'])}
def fmt(v):
 from decimal import Decimal
 if v is None:return '—'
 if v==0:return '0'
 q=format(v,'.7g')
 if 'e' not in q:return q
 a,e=q.split('e');n=int(e)
 if -6<=n<21:return format(Decimal(q),'f')
 return a+'e'+('+'if n>=0 else'-')+str(abs(n))
def expected_labels(raw):
 s=state(raw)['checkpoint'];d=s['dry'];p=d['preview'];c=comparison(s['ratio'],s['step'])['current']
 return {'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'request-travel':str(d['travelUm'])+' µm','preview':('Preview'if d['showPreview']else'Home')+' · '+str(p['travelUm'])+' µm virtual travel · '+('contact'if p['contact']else'no load'),'force':'Virtual display ceiling exceeded'if p['overload']else fmt(p['displayedMn'])+' mN displayed','spring-compression':fmt(p['springCompressionUm'])+' µm','beam-deflection':fmt(p['beamDeflectionUm'])+' µm','apparent':fmt(d['result']['fits']['effectiveMnPerUm'])+' mN/µm'if d['result']else'Unavailable','recovered':fmt(d['result']['fits']['springMnPerUm'])+' mN/µm'if d['result']else'Unavailable','trace-status':d['error']or('Virtual trace · '+str(len(d['result']['rows']))+' points; peak '+fmt(d['result']['peakDisplayedMn'])+' mN'if d['result']else'No current trace'),'comparison-step':str(s['step'])+' / 20','comparison-ratio':fmt(s['ratio'])+' : 1','normalized-spring':fmt(c['spring']),'normalized-beam':fmt(c['beam']),'normalized-load':fmt(c['load']),'normalized-slope':fmt(c['apparentSlope']),'normalized-recovered':'Unavailable at zero stroke'if c['recoveredSlope']is None else fmt(c['recoveredSlope']),'balance':fmt(c['balanceResidual'])}

PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','compliance.mjs','charts.mjs','station.css','manifest.json']}|{'/equipment/06-12/microtester-g2.glb','/equipment/06-12/reference-overview.webp','/equipment/06-12/reference-detail.webp','/equipment/06-12/spring.mjs','/equipment/06-12/example-spring.json','/equipment/06-12/vr-station.json','/simulations/crystal-palace/working-models/06-12.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/06-12/reference-overview.webp': (21584, 'b22840d0881d2bae195f063ba806dfb7016c0f4f5b32dbf70a68eb14297ad8e4'), '/equipment/06-12/reference-detail.webp': (35652, '1303bd2391a8c9a0cec51e3d20f619d6db1efe45ec56cd90a92c020ddbd55242')}
OPTIONAL={ROOT+'manifest.json','/favicon.ico','/favicon-16.png','/favicon-32.png','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/urw-base35/C059-Roman.otf'}
REQUIRED=PUB-OPTIONAL
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and d is not None and urllib.parse.urlsplit(d['frame']['url']).path in (LEGACY.removesuffix('index.html'),ROOT) and legacy is (urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')) and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
CURRENT_DOC=ROOT+'index.html'
CURRENT_FETCH={SOLVER,'/equipment/06-12/microtester-g2.glb','/equipment/06-12/example-spring.json','/equipment/06-12/vr-station.json','/simulations/crystal-palace/working-models/06-12.glb.gz'}
CURRENT_IMPORTS={ROOT+'app.mjs':{CURRENT_DOC},ROOT+'session.mjs':{ROOT+'app.mjs'},ROOT+'rig.mjs':{ROOT+'app.mjs'},ROOT+'pointer.mjs':{ROOT+'app.mjs'},ROOT+'original-model.mjs':{ROOT+'app.mjs',ROOT+'rig.mjs'},ROOT+'compliance.mjs':{ROOT+'app.mjs',ROOT+'session.mjs'},ROOT+'charts.mjs':{ROOT+'app.mjs'},'/vendor/three/three.module.js':{ROOT+'app.mjs',ORBIT},'/vendor/three/three.core.js':{'/vendor/three/three.module.js'},ORBIT:{ROOT+'app.mjs'}}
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
def direct_import(origin,ini,path,parents,build):
 parent=source_path(ini.get('url'),origin);line=ini.get('lineNumber')
 if parent not in parents or type(line)is not int or line<0:return False
 u=urllib.parse.urlsplit(ini['url']);need(query_allowed(parent,u.query,parent==LEGACY),'exact static initiator URL query')
 dest=(build/parent.lstrip('/')).resolve()
 if not dest.is_relative_to(build.resolve())or not dest.is_file():return False
 text=dest.read_text(encoding='utf-8-sig')
 # Only a declared static import/export module specifier, not arbitrary
 # text occurrence, and CDP's zero-based line within that declaration.
 for m in re.finditer(r'(?m)^[ \t]*(?:import|export)\s+(?:[^;]*?\bfrom\s*)?([\"\'])([^\"\']+)\1',text):
  if source_path(urllib.parse.urljoin(ini['url'],m[2]),origin)==path and text.count('\n',0,m.start())<=line<=text.count('\n',0,m.end()):return True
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
   frames=initiator_frames(ini);pointer_url=origin.geturl()+ROOT+'pointer.mjs';app_url=origin.geturl()+ROOT+'app.mjs?viewer-theme=1';need((urls is None or {pointer_url,app_url}<=urls) and {ROOT+'pointer.mjs',ROOT+'app.mjs'}<=paths and typ=='Fetch'and kind=='script'and len(frames)>=2 and frames[0].get('url')==pointer_url and frames[0].get('functionName')=='verifiedBytes'and frames[0].get('lineNumber')==79 and any(x.get('url')==app_url and x.get('lineNumber')==203 for x in frames[1:]),'exact current verified source fetch dependency and pinned source stack');return
  if path in CURRENT_IMPORTS:
   parents=CURRENT_IMPORTS[path]&paths;need(typ=='Script' and (kind=='parser'and path==ROOT+'app.mjs'and actual=={CURRENT_DOC} and CURRENT_DOC in paths or kind=='script' and (urls is None or ini.get('url') in urls) and direct_import(origin,ini,path,parents,build)),'exact current module dependency, static parent and literal native line');return
  if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={CURRENT_DOC},'exact current document script');return
  if path in {ROOT+'station.css','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'}:need(typ=='Stylesheet'and kind=='parser'and actual=={CURRENT_DOC},'exact current document stylesheet');return
  if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={CURRENT_DOC} or kind=='other'and not actual) and literal_document_image(CURRENT_DOC,path,build),'exact finite current documentary image owner and source literal');return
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
 if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={LEGACY} or kind=='other'and not actual) and literal_document_image(LEGACY,path,build),'exact finite lazy legacy documentary image owner and source literal');return
 if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={LEGACY},'exact legacy document script');return
 if path in ('/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'):need(typ=='Stylesheet'and kind=='parser'and actual=={LEGACY},'exact legacy document stylesheet');return
 if path in {SOLVER,'/equipment/06-12/microtester-g2.glb'}:
  if path==SOLVER:need(typ=='Script'and kind=='script'and any(generated(x)and literal(x,'spring.mjs')for x in actual),'legacy generated actual solver import')
  elif path.endswith('exhibit.json'):need(typ=='Fetch'and kind=='script'and SOLVER in actual,'legacy actual solver fetch')
  else:need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path.rsplit('/',1)[-1])for x in actual),'legacy generated exact station fetch')
  return
 if path=='/search-index.json':need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path)for x in actual),'legacy search source dependency');return
 if path.startswith('/fonts/')or path.endswith(('.woff','.woff2')):
  need(typ=='Font'and kind=='parser'and any(literal(x,path)for x in actual),'actual legacy font CSS source dependency');return
 if generated(path)or path.startswith('/vendor/three/'):
  need(typ==('Stylesheet'if path.endswith('.css')else'Script')and kind in ('parser','script')and any(literal(x,path)for x in actual),'actual legacy generated literal dependency');return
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
    need(LEGACY in paths and '/equipment/06-12/microtester-g2.glb'in paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
   if u.path==PEER:need(PEER in paths and ev['snapshot']['draws']==0 and not ev['writes'],'explicit QA peer only');continue
   need(u.path==ROOT and ROOT+'index.html'in paths  and all(x in PUB or x in ICONS for x in paths),'exact current source route only')
   if page['label']in('denied','poison'):need(ev['snapshot']['draws']==0 and not ev['writes'],'source hold before admitted native drawing');continue
   need(ev['snapshot']['draws']>0 and REQUIRED<=paths,'complete native current source transport '+str(REQUIRED-paths));ready+=1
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
  need(q['values']=={'step':str(s['step']),'ratio':fmt(s['ratio']),'travel':str(s['dry']['travelUm']),'stiffness':fmt(s['dry']['springK'])}and not q['dataHidden'],'exact browser source controls/state')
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
 need(focus=={'view':'keys','tag':'BUTTON'},'actual focused native detached view button')
 need(len(bl)==1 and bl[0]['trusted']is True and bl[0]['targetWindow']is False and bl[0]['view']=='keys' and bl[0]['tag']=='BUTTON' and any(x['type']=='pointerdown' and x['ordinal']<bl[0]['ordinal'] and any(y['type']=='pointerup' and y['pointerId']==x['pointerId'] and y['ordinal']>bl[0]['ordinal'] for y in es)for x in es),'actual native descendant blur between owned stationary mouse events and exact one source write')
def exact_client_width(scroll,width):
 client=scroll['client'];need(type(client)is int and 0<client<=width and 0<=width-client<=32 and scroll['doc']<=client and scroll['body']<=scroll['bodyClient']<=client and scroll['x']==0,'actual narrow page no horizontal overflow in real client width excluding native scrollbar gutter')
 return client
def exact_matte(r,g,ev):
 s=r['scene'];q=r['snapshot'];before=r['before'];matte=('#e8dfce'if r['theme']=='light'else'#302f2d');clr=r['matte']['clear']
 need(r['matte']['shared']==r['matte']['css']==matte and clr in ev['clears'] and clr==s['clear']and clr['context']==0 and clr['rgba']==g['expectedClear'] and clr['ordinal']<=s['renderOrdinal']<=q['ordinal'] and clr['ordinal']<=before['ordinal'],'exact pinned Three r182 float32 matte and native renderer context/ordinal')
 clears=ev['clears'];ords=[x['ordinal'] for x in clears];need(all(type(x)is int for x in ords) and ords==sorted(set(ords)) and [x for x in clears if x['context']==0 and x['ordinal']<=s['renderOrdinal']][-1:]==[clr],'latest same native context clear at admitted render ordinal');return bytes.fromhex(matte[1:])
def check_geometry(p,images,rays,docs,case,seeds):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json')
 images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/06-12/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and independently rerun reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact native geometry image/owner roster');initials=[r for r in load(p/'actions.json')if r.get('kind') in ('pointer-inert','focus-departure','synthetic-blur')];need([x['name']for x in a['initials']]==[x['name']for x in initials] and all(x['hit']['node']==55 and x['hit']['action']=='togglePreview' and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'reciprocal exact native initial source geometry for all pointer/focus comparisons')
 if case=='viewport':need([x['name']for x in a['viewport']]==['viewport-select','viewport-outer-first','viewport-zero','viewport-restore'] and a['viewport'][2]=={'name':'viewport-zero','parked':True} and abs(a['viewport'][1]['fieldWidth']-1.14)<1e-12 and abs(a['viewport'][3]['fieldWidth']-1.14)<1e-12 and a['viewport'][1]['backing']==a['viewport'][3]['backing']==[1200,400],'dual independently derived viewport geometry and passive anchor')
 else:need(a['viewport']==[],'no unrelated viewport proof')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','detail',seeds['normal']['raw'],'light')]
 elif case=='pointer':
  r3=next(x for x in rays if x['name']=='touch-switch')['after']['raw'];expected=[('pointer-history','history','front',r3,'light')]
 elif case=='visual':expected=[(f'{t}-{a0}-{v}',a0,v,seeds['visual']['raw'],t)for t in ('light','dark')for a0,vs in [('direct',['whole','front','rear','side','top','detail','keys']),('history',['whole','front','rear','side','top','detail'])]for v in vs]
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
   need(v['owner']=='mt0612-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor sample pixel and CPU owner')
   distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'actual native geometry silhouette and matte foreground/background proof')
  sig=(r['theme'],r['asset'],r['view'],tuple(s['camera']),tuple(s['projection']))
  if r['sha256']in signatures:need(signatures[r['sha256']]==sig,'unrelated duplicate native model image')
  signatures[r['sha256']]=sig
 want_rays=['normal-source-preview','normal-source-run']if case=='normal'else['mouse-switch','pen-switch','touch-switch']if case=='pointer'else[]
 need([r['name']for r in rays]==want_rays,'exact native original switch action roster')
 for r,g in zip(rays,a['rays']):
  need(r['action']==('run'if r['name']in ('normal-source-run','pen-switch')else'togglePreview')and r['scene']['renderOrdinal']<=r['before']['ordinal'] and r['afterScene']['renderOrdinal']<=r['after']['ordinal'] and r['view']=='keys'and r['theme']=='light'and r['scene']['asset']==r['afterScene']['asset']=='direct'and g['hit']['node']==g['afterHit']['node']==(56 if r['action']=='run'else 55) and g['hit']['action']==g['afterHit']['action']==r['action']and g['hit']['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid'],'native reciprocal actual source switch identity')
  a0,b0=r['before'],r['after'];w=delta(docs,a0,b0,r['action'],None);ev=doc(docs,a0)['evidence'];kind=r['kind'];need(kind==('mouse'if r['name']in('normal-source-preview','normal-source-run','mouse-switch')else 'pen'if r['name']=='pen-switch'else'touch'),'exact native owner input kind')
  es=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['id']=='mt0612-model'and e['type']in('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==a0['raw']and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary']is True)
  need(any(x['type']=='pointerdown'and x['buttons']==1 and x['button']==0 and any(y['type']=='pointerup'and y['buttons']==0 and y['button']==0 and y['pointerId']==x['pointerId']and y['ordinal']>x['ordinal']for y in es)for x in es),'genuine native same pointer down/up source owner')
  if r['name']=='normal-source-preview':
   bl=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='keys'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==a0['raw'])
   exact_descendant_blur(r['focus'],es,bl)
  need(b0['labels']['feature'].startswith('Original detached green key: compute dry virtual trace' if r['action']=='run'else'Original detached gold key: toggle dry virtual preview'),'actual native visible source selection')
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
SERIES_LINKS=[('/simulations/equipment/','Equipment register'),('/simulations/equipment/06-12/','06-12'),('/simulations/equipment/06-12/simulator/','Original exhibit')]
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
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'mt0612-chart'if x['selector']=='#mt0612-chart'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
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
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('chart','#mt0612-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact narrow native overview roster')
 for x in rows:
  need(x['file']=='overview-'+x['name']+'.png'and x['viewport']==[width,844,1],'exact overview file/native viewport')
  model=next(r for r in images if r['name']==f"{width}-{x['theme']}-model");verify_overview(p,x,model,docs)
 return len(rows)
def rgb_css(s):
 a=re.fullmatch(r'rgb\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)\s*\)',s);need(a,'native CSS RGB');return tuple(map(int,a.groups()))
def expected_plate(id,report,dark):
 out=[];add=lambda tag,attrs,text=None:out.append((tag,attrs,text))
 tx=lambda x,y,text,attrs={}:add('text',{'x':x,'y':y,**attrs},str(text))
 rect=lambda x,y,w,h,attrs={}:add('rect',{'x':x,'y':y,'width':w,'height':h,**attrs})
 line=lambda x,y,X,Y,cls:add('line',{'x1':x,'y1':y,'x2':X,'y2':Y,'class':cls})
 path=lambda d,cls:add('path',{'d':d,'class':cls,'fill':'none'})
 def axis(maxX,maxY,xticks,yticks,xTitle,yTitle,y):
  x,w,h=65,535,255;X=lambda v:x+v/maxX*w;Y=lambda v:y+h-v/maxY*h
  for i in range(xticks+1):
   v=i*maxX/xticks;xx=X(v);line(xx,y,xx,y+h,'gridline');tx(xx,y+h+32,jsnum(round(v,3)),{'text-anchor':'middle','class':'tick'})
  for i in range(yticks+1):
   v=i*maxY/yticks;yy=Y(v);line(x,yy,x+w,yy,'gridline');tx(x-10,yy+8,jsnum(round(v,3)),{'text-anchor':'end','class':'tick'})
  line(x,y,x,y+h,'axis');line(x,y+h,x+w,y+h,'axis');tx(x+w/2,y+h+68,xTitle,{'text-anchor':'middle'});tx(x,y-20,yTitle)
  return X,Y
 def zig(x1,x2,y,cls):
  d=['M',x1,y]
  for i in range(1,14):d.extend(['L',x1+(x2-x1)*i/14,y+(13 if i%2 else -13)])
  d.extend(['L',x2,y]);path(' '.join(str(v)for v in d),cls)
 d=report['original'];p=d['preview']
 if id=='raster':
  x=88;spring=280-.55*p['springCompressionUm'];follower=spring+max(0,25-p['travelUm'])*.55;motor=524-.55*p['travelUm']
  rect(x-10,88,10,96,{'class':'structure'});zig(x,spring,136,'spring');rect(follower,105,10,62,{'class':'structure'});zig(follower+10,motor,136,'beam');rect(motor,88,12,96,{'class':'structure'})
  tx(166,55,'Dry spring',{'text-anchor':'middle'});tx(457,55,'Sensing beam',{'text-anchor':'middle'});tx(325,225,'Exaggerated motion diagram',{'text-anchor':'middle'})
  line(x,270,spring,270,'spring');line(spring+max(0,25-p['travelUm'])*.55,270,motor,270,'beam');tx(325,303,'Not a physical cross-section',{'text-anchor':'middle','class':'tick'})
 elif id=='tile':
  X,Y=axis(160,5,4,5,'Virtual travel (µm)','Virtual force (mN)',54)
  line(X(25),Y(0),X(25),Y(5),'guide');tx(X(25)+7,82,'Contact',{'class':'tick'})
  if not d['result']:tx(330,172,'Run to compute the dry trace',{'text-anchor':'middle'})
  else:
   rows=d['result']['rows'];path(' '.join(('M'if i==0 else'L')+str(X(p['travelUm']))+' '+str(Y(p['idealMn']))for i,p in enumerate(rows)),'ideal')
   for p in rows:add('circle',{'cx':X(p['travelUm']),'cy':Y(p['displayedMn']),'r':4,'class':'rounded'})
 elif id=='trace':
  X,Y=axis(1,1,4,4,'Normalized contact stroke','Normalized quantities',58);c=report['comparison']
  for key,cls in [('spring','spring'),('beam','beam')]:path(' '.join(('M'if i==0 else'L')+str(X(p['total']))+' '+str(Y(p[key]))for i,p in enumerate(c['samples'])),cls)
  q=c['current'];line(X(q['total']),Y(0),X(q['total']),Y(1),'guide')
  for k,cls in [('spring','spring-dot'),('beam','beam-dot')]:add('circle',{'cx':X(q['total']),'cy':Y(q[k]),'r':6,'class':cls})
 else:raise AssertionError('exact plate role')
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
  elif k=='d':
   a=path_tokens(q);b=path_tokens(v);need(len(a)==len(b),'native SVG exact path topology')
   for x,y in zip(a,b):
    if y in ('M','L'):need(x==y,'native path verb')
    else:need(abs(float(x)-float(y))<=1e-8,'native path exact independent trace coordinate')
  else:need(q==v,'exact SVG authored attribute '+k)
def svg_layout(plot,expected,mode):
 id=plot['id'].removeprefix('mt0612-');vb={'raster':[0,0,640,330],'tile':[0,0,640,395],'trace':[0,0,640,395]}[id]
 need(plot['id']=='mt0612-'+id and plot['role']=='img'and plot['tag']=='svg'and plot['connected'] is True and plot['viewBox']==vb,'actual exact native SVG role/viewBox')
 t=plot['ctm'];need(len(t)==6 and all(type(v)in(int,float)and math.isfinite(v)for v in t)and t[0]>0 and t[0]==t[3]and t[1]==t[2]==0,'native uniform actual SVG screen CTM')
 r=plot['rect'];sx,sy,doc,client,body=plot['scroll'];need(sx==0 and doc<=client and body<=client and 0<=r['x']<r['x']+r['w']<=client+.5 and plot['viewport'][2]==1,'native SVG real client viewport')
 need(abs(t[0]-min((r['w']-2)/vb[2],(r['h']-2)/vb[3]))<1e-6 and r['x']<=t[4]<=r['x']+2 and r['y']<=t[5]<=r['y']+2,'exact actual CSS SVG content-box and CTM')
 need(len(plot['children'])==len(expected),'exact painted SVG child roster')
 for i,(a,(tag,attrs,text))in enumerate(zip(plot['children'],expected)):
  need(a['ordinal']==i and a['tag']==tag and a['text']==text and a['owner'] is True and a['ctm']==t and a['css']['opacity']=='1'and a['css']['display']!='none'and a['css']['visibility']=='visible','exact native SVG element owner, order, text and CTM');attrs_match(a['attrs'],attrs)
 return id,t
def svg_pixel(frame,x,y,target,radius=2):
 ix,iy=round(x),round(y);need(0<=ix<frame.width and 0<=iy<frame.height,'actual visible SVG pixel coordinate')
 pixels=[frame.getpixel((a,b))for a in range(max(0,ix-radius),min(frame.width,ix+radius+1))for b in range(max(0,iy-radius),min(frame.height,iy+radius+1))]
 return sum(max(abs(a-b)for a,b in zip(q,target))<=35 for q in pixels)>0
def svg_stroke_style(css,tag,attrs,mode):
 palette={'ink':(37,37,34),'accent':(128,83,39),'strong':(41,39,36),'grid':(136,125,110),'rule':(165,154,133)} if mode=='light'else{'ink':(243,233,210),'accent':(213,173,115),'strong':(243,233,210),'grid':(132,122,109),'rule':(130,119,108)}
 cls=attrs.get('class','');style={'structure':('ink',1.5,'none'),'spring':('accent',4,'none'),'beam':('strong',4,'9px, 4px'),'ideal':('accent',3,'7px, 4px'),'guide':('rule',2,'5px, 5px'),'gridline':('grid',1.4,'none'),'axis':('ink',2.5,'none')}
 name,width,dash=style[cls];color=palette[name];opacity=.55 if cls=='gridline'else 1.
 need(rgb_css(css['stroke'])==color and abs(float(css['strokeWidth'].removesuffix('px'))-width)<1e-8 and float(css['strokeOpacity'])==opacity and css['dash']==dash,'native exact source stroke palette/width/opacity/dash')
 return color,opacity
def svg_distinct_pixel(frame,x,y,target,bg,radius=2,opacity=1.):
 ix,iy=round(x),round(y);need(0<=ix<frame.width and 0<=iy<frame.height,'actual visible exact stroke sample')
 need(max(abs(a-b)for a,b in zip(target,bg))>=38,'independent source foreground contrast')
 d=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in d)
 for Y in range(max(0,iy-radius),min(frame.height,iy+radius+1)):
  for X in range(max(0,ix-radius),min(frame.width,ix+radius+1)):
   q=frame.getpixel((X,Y));fraction=sum((a-b)*v for a,b,v in zip(q,bg,d))/den
   if fraction>=.35*opacity and fraction<=1.12 and max(abs(a-b-fraction*v)for a,b,v in zip(q,bg,d))<=24:return True
 return False
GRID_FALLBACK={
 ('mt0612-tile',16):(65,156,600,156),
 ('mt0612-trace',4):(332.5,58,332.5,313),
 ('mt0612-trace',14):(65,185.5,600,185.5)
}
GRID_FRACTIONS=(.13,.19,.31,.43,.57,.69,.81,.89)
def native_split_gridline(frame,plot,child,attrs,mode,target,bg):
 t=plot['ctm'];key=(plot['id'],child['ordinal']);coords=tuple(attrs[k]for k in ('x1','y1','x2','y2'))
 need(plot['viewport']==[320,844,1]and frame.size==(320,844) and plot['role']=='img'and plot['tag']=='svg'and plot['connected']is True and key in GRID_FALLBACK and coords==GRID_FALLBACK[key] and attrs.get('class')=='gridline' and child['tag']=='line'and child['owner']is True and child['ctm']==t and t[:5]==[.44216772151898737,0,0,.44216772151898737,11.006329113924053],'only exact native320 source-owned thin gridline and CTM')
 attrs_match(child['attrs'],attrs)
 c,o=svg_stroke_style(child['css'],'line',attrs,mode);need(c==target and o==.55 and bg==((231,223,207)if mode=='light'else(48,46,41)) and rgb_css(plot['cssBackground'])==bg,'exact source gridline and paper palette')
 X,Y,U,V=coords;horizontal=Y==V;need(horizontal or X==U,'exact perpendicular source gridline')
 d=[a-b for a,b in zip(target,bg)];den=sum(z*z for z in d);need(den>0 and max(abs(z)for z in d)>=38,'same original source contrast')
 def fraction(pixel):
  q=frame.getpixel(pixel);f=sum((a-b)*v for a,b,v in zip(q,bg,d))/den
  return f if 0<=f<=.35*o and max(abs(a-b-f*v)for a,b,v in zip(q,bg,d))<=2.5 else -1
 def paper(pixel):return max(abs(a-b)for a,b in zip(frame.getpixel(pixel),bg))<=2
 count=0
 for f0 in GRID_FRACTIONS:
  x=t[4]+(X+(U-X)*f0)*t[0];y=t[5]+(Y+(V-Y)*f0)*t[3]
  along=round(x if horizontal else y);perp=y if horizontal else x;i=math.floor(perp-.5)
  def pixel(a,b):return (a,b)if horizontal else(b,a)
  points=[pixel(a,b)for a in range(along-1,along+2)for b in range(i-1,i+3)]
  need(all(0<=p[0]<frame.width and 0<=p[1]<frame.height for p in points),'complete exact native gridline neighborhoods')
  # Two adjacent perpendicular source-blend pixels, same pair across three
  # consecutive along-line pixels, clear paper immediately on both sides.
  legal=True
  for a in range(along-1,along+2):
   pair=[fraction(pixel(a,b))for b in (i,i+1)]
   legal=legal and min(pair)>=.10 and sum(pair)>=.25 and paper(pixel(a,i-1))and paper(pixel(a,i+2))
  count+=legal
 need(count>=5,'continuous exact native two-pixel antialias gridline at five separated source samples')
 return count
def svg_native_pixels(frame,plot,expected,mode):
 id,t=svg_layout(plot,expected,mode);bg=(231,223,207)if mode=='light'else(48,46,41);ink=(37,37,34)if mode=='light'else(243,233,210);accent=(128,83,39)if mode=='light'else(213,173,115);strong=(41,39,36)if mode=='light'else(243,233,210);rule=(165,154,133)if mode=='light'else(130,119,108)
 need(rgb_css(plot['cssBackground'])==bg,'exact native SVG paper')
 xy=lambda x,y:(t[4]+x*t[0],t[5]+y*t[3]);glyphs=support=0
 for a,(tag,attrs,text)in zip(plot['children'],expected):
  css=a['css'];cls=attrs.get('class','')
  if tag in ('line','rect','path'):stroke=svg_stroke_style(css,tag,attrs,mode)
  if tag=='rect':
   need(rgb_css(css['fill'])==rule and css['fillOpacity']=='1','native actual source fixed structure fill')
   need(svg_pixel(frame,*xy(attrs['x']+attrs['width']/2,attrs['y']+10),rule,2),'actual source structure interior pixel');support+=1
  elif tag=='circle':
   target=accent if cls=='spring-dot' else strong;need(cls in ('rounded','spring-dot','beam-dot')and rgb_css(css['fill'])==target and css['fillOpacity']=='1','exact native circular endpoint fill')
   need(svg_pixel(frame,*xy(attrs['cx'],attrs['cy']),target,3),'actual native plotted point');support+=1
  elif tag=='path':
   tokens=path_tokens(attrs['d']);pts=[(float(tokens[i+1]),float(tokens[i+2]))for i in range(0,len(tokens),3)]
   hits=sum(svg_distinct_pixel(frame,*xy(x+(X-x)*f,y+(Y-y)*f),stroke[0],bg,2,stroke[1])for(x,y),(X,Y)in zip(pts,pts[1:])for f in (.28,.53,.76))
   need(hits>=3,'actual native authored path stroke support');support+=hits
  elif tag=='line':
   X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')]
   # Exact grid strokes coincident with axes have no separately observable pixel.
   coincident=cls=='gridline'and (X==U==65 or Y==V and Y in (309,313))
   if not coincident:
    hits=sum(svg_distinct_pixel(frame,*xy(X+(U-X)*f,Y+(V-Y)*f),stroke[0],bg,2,stroke[1])for f in (.13,.19,.31,.43,.57,.69,.81,.89))
    if hits==0 and cls=='gridline'and plot['viewport'][0]==320 and (plot['id'],a['ordinal'])in GRID_FALLBACK:hits=native_split_gridline(frame,plot,a,attrs,mode,stroke[0],bg)
    need(hits>=1,'actual contrasting '+cls+' stroke');support+=hits
  if tag!='text':need(not a['glyphs'],'nontext SVG child cannot claim glyphs');continue
  face=css['font'].replace('"','').split(',')[0].strip();size=float(css['size'][:-2])*t[0];authored=24 if cls=='tick'else 28 if plot['viewport'][0]<=480 else 26
  need(face=='BTS Gothic'and css['weight']=='400' and float(css['size'][:-2])==authored and size>=9 and any(f['family'].replace('"','')==face and f['weight']in ('normal','400')and f['status']=='loaded'for f in plot['fonts']),'native exact loaded source SVG font and actual effective size')
  color=rgb_css(css['fill']);need(color==ink,'native source exact SVG glyph fill');need(''.join(g['text']for g in a['glyphs'])==text,'exact SVG glyph roster')
  for i,g in enumerate(a['glyphs']):
   need(g['ordinal']==i and g['owner']['root']==plot['id']and g['owner']['within'] is True and g['owner']['node']=='text'and g['owner']['connected'] is True,'native SVG glyph owner')
   if g['text'].isspace():continue
   r=g['rect'];row=a['rect'];need(row['x']-1<=r['x'] and r['x']+r['w']<=row['x']+row['w']+1 and row['y']-1<=r['y'] and r['y']+r['h']<=row['y']+row['h']+1,'native glyph owning extent')
   box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']));need(0<=box[0]<box[2]<=frame.width and 0<=box[1]<box[3]<=frame.height,'native SVG full glyph crop')
   ink_support(frame,box,g['text'],'BTS Gothic/400',size,color,bg);glyphs+=1
 need(glyphs>0 and support>0,'native chart text and geometry pixel evidence');return glyphs,support
def charts_verify(p,rows,docs,case,seeds):
 rows=[r for r in rows if r['kind']=='chart'];ids=['projection','network','trace']
 names=['normal-'+s for s in ids]if case=='normal'else [t+'-'+s for t in ('light','dark')for s in ids]if case=='visual'else [case.split('_')[1]+'-'+t+'-'+s for t in ('light','dark')for s in ids]if case.startswith('narrow_')else []
 need([r['name']for r in rows]==names,'complete actual native three-chart roster');glyphs=0;pixels=0
 for r in rows:
  a,b=r['before'],r['snapshot'];unchanged(docs,a,b,'native chart exact retained journal');need(r['native']=={k:b[k]for k in ('page','loader','frame')}and r['nativePlot']==r['afterPlot']and r['scene']==r['afterScene']and a['authority']and b['authority'],'actual native chart source renderer ownership')
  raw=seeds['normal']['raw']if case=='normal'else seeds['visual']['raw'];need(a['raw']==b['raw']==raw,'exact chart source journal')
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
 required={'mt0612-custody':'MAIN','mt0612-chart':'SECTION','mt0612-file':'INPUT','mt0612-model':'CANVAS','mt0612-host':'DIV','mt0612-raster':'svg','mt0612-tile':'svg','mt0612-trace':'svg','mt0612-step':'SELECT','mt0612-ratio':'SELECT','mt0612-stiffness':'SELECT','mt0612-travel':'INPUT',**{'mt0612-'+k:'BUTTON' for k in ('advance','rewind','togglePreview','run','reset','download','report','seal','repair','legacy-json','legacy-csv')}}
 found={}
 for k,tag in required.items():
  xs=[x for x in rows if x['id']==k];need(len(xs)==1 and xs[0]['visible'] and xs[0]['tag']==tag and inside(xs[0]),'exact visible native typed owner '+k);found[k]=xs[0]
 main=found['mt0612-custody'];chart=found['mt0612-chart'];host=found['mt0612-host'];canvas=found['mt0612-model']
 need(path(main)[:-1]==path(body[0]) and path(chart)[:-1]==path(main) and path(canvas)[:-1]==path(host) and contained(canvas,host),'exact native main/chart/host/canvas ancestry and contained canvas')
 def clips(x):
  return [z for z in ancestors(x)if z['overflowX']in clipping or z['overflowY']in clipping]
 for k,x in found.items():
  if x is not main:need(under(path(x),path(main)) and len(path(x))>len(path(main)),'actual station owner '+k)
  cs=clips(x);need(not cs or x is canvas and cs==[host] and contained(canvas,host),'source owner no hidden clipping except exact contained host canvas '+k)
  if k in ('mt0612-raster','mt0612-tile','mt0612-trace','mt0612-step','mt0612-ratio','mt0612-stiffness','mt0612-travel','mt0612-advance','mt0612-rewind','mt0612-togglePreview','mt0612-run','mt0612-reset','mt0612-legacy-json','mt0612-legacy-csv'):need(under(path(x),path(chart)),'actual chart descendant '+k)
 articles=[x for x in rows if x['tag']=='ARTICLE'and 'thermal'in x['classes'].split()and x['visible']]
 need(len(articles)==1 and path(articles[0])[:-1]==path(chart) and all(under(path(found['mt0612-'+k]),path(articles[0]))for k in ('trace','step','ratio','advance','rewind')),'actual independent compliance article ownership')
 for x in rows:
  if not x['visible']or not under(path(x),path(main)):continue
  if x['tag']in ('BUTTON','LABEL','INPUT','SELECT','FIELDSET','CANVAS','svg','SECTION','ARTICLE','P','H1','H2','DD','DT','FIGCAPTION','FOOTER','FIGURE','DIV','IMG','DL','H3','HEADER','TABLE','TR','TH','TD','A'):
   need(inside(x)and(not clips(x)or (x is canvas or x['id']=='mt0612-plaque' and path(x)[:-1]==path(host))and clips(x)==[host]and contained(x,host)),'actual visible full-width core/label with no concealment '+x['id'])
   if x['tag']in ('BUTTON','P','H1','H2','DD','DT','FIGCAPTION','FOOTER')and x['client']>0:need(x['scroll']<=x['client']+1,'actual intrinsic text width')
 file=found['mt0612-file'];parent=paths[path(file)[:-1]];labels=[x for x in rows if x['tag']=='LABEL'and x['for']=='mt0612-file'and path(x)[:-1]==path(parent)]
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
 need(layout['inputId']=='mt0612-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='DIV' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'mt0612-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
 need(layout['minWidth']=='0px' and layout['maxWidth']=='100%' and layout['viewport']==[width,844,1] and layout['theme']==theme,'exact actual source CSS file input width correction')
 client=exact_client_width(layout['scroll'],width);i,q=layout['input'],layout['label'];label=layout['siblingLabel'];need(label['tag']=='LABEL' and label['for']=='mt0612-file' and label['sameParent']is True and label['connected']is True and label['text']=='Import canonical virtual journal','exact direct source visible file label sibling')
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
   if key=='source':need(expected=='Exact direct dry teaching fixture and detached keys.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Independent dry spring and independent series compliance; no equipment operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark';disabled=(role=='record-action'and i==3 or role=='fixture-action'and i==6)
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
 blobs=[x for x in ev['blobs']if x['url']==r['url']and x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click['ordinal']<x['ordinal']<x['revoked']<=z['ordinal']and x['mime']==expected and ROOT+'app.mjs' in x['stack']and re.search(r'app\.mjs(?:\?viewer-theme=1)?:140:[0-9]+',x['stack'])]
 need(len(blobs)==1,'exact actual source export Blob URL/MIME/stack and revocation before post snapshot')
 return blobs[0]
def legacy_trace(raw):
 d=state(raw)['checkpoint']['dry'];need(d['result']is not None,'current original trace result');fixture={'id':'BTS-DRY-SPRING-01','revision':'1','gapUm':25,'beamStiffnessMnPerUm':.16,'forceCeilingMn':5,'roundingStepMn':.01,'stepUm':5,'maxTravelUm':160}
 rec={'schema':'bts.microtester.dry-spring.v1','equipment':'06-12','kind':'simulated','fixture':fixture,'units':{'force':'mN','displacement':'µm','stiffness':'mN/µm'},'model':'massless quasistatic linear springs in series; dry and fictitious','result':d['result']}
 return rec
def legacy_csv(raw):
 r=legacy_trace(raw);keys=['travelUm','contact','displayedMn','idealMn','springCompressionUm','beamDeflectionUm','reconstructedSpringUm'];rows=['sample_id,revision,travel_um,in_contact,displayed_force_mN,ideal_force_mN,spring_compression_um,beam_deflection_um,reconstructed_spring_um']
 for p in r['result']['rows']:rows.append(','.join([r['fixture']['id'],r['fixture']['revision']]+[''if p[k]is None else canon(p[k])for k in keys]))
 return ('\n'.join(rows)+'\n').encode()
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#mt0612-download','06-12-dry-spring-compliance-journal.json'),('normal-report.json','#mt0612-report','06-12-independent-dry-spring-compliance-diagnostic.json'),('normal-trace.json','#mt0612-legacy-json','06-12-original-dry-trace.json'),('normal-trace.csv','#mt0612-legacy-csv','06-12-original-dry-trace.csv')],'authority':[('reader-journal.json','#mt0612-download','06-12-dry-spring-compliance-journal.json'),('reader-report.json','#mt0612-report','06-12-independent-dry-spring-compliance-diagnostic.json')],'integrity':[('forensic.utf16le','#mt0612-download','06-12-unvalidated-exact.utf16le')]}.get(case,[])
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
   elif r['file']=='normal-trace.json':need(json.loads(b)==legacy_trace(a['raw']),'exact original dry trace export')
   elif r['file']=='normal-trace.csv':need(b==legacy_csv(a['raw']),'exact original dry trace CSV bytes')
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
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='mt0612-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='mt0612-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='mt0612-file')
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
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='mt0612-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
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
 need(root.is_absolute()and root.name=='mt0612-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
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
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='CellScale MicroTester G2 · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='CellScale MicroTester G2 · Equipment inspection'if t=='source'else'MicroTester G2 QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='mt0612-model' and e.get('tag')=='CANVAS'
def valid_pointer(e):return type(e.get('pointerId'))is int and e['pointerId']>=0 and e.get('pointerType')in ('mouse','pen','touch')
def valid_focus_witness(w):
 if not isinstance(w,dict)or w.get('asset')!='direct'or w.get('view')!='keys':return False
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
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('id')in ('mt0612-step','mt0612-ratio','mt0612-travel','mt0612-stiffness','mt0612-advance','mt0612-rewind','mt0612-togglePreview','mt0612-run','mt0612-reset','mt0612-seal','mt0612-file','mt0612-affirm','mt0612-cancel','mt0612-repair')):return True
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
 if not(len(camera)==len(projection)==16 and all(finite_number(x)for x in camera+projection)and len(backing)==2 and all(type(x)is int and x>0 for x in backing)and finite_number(zoom)and zoom>0 and scene['asset']=='direct'and scene['product']['view']=='keys'and scene['rendererCanvas'] is True):return False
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
 xs=[x for x in events if a['ordinal']<x['ordinal']<=b['ordinal'] and x['id']=='mt0612-file' and x['type'] in ('click','cancel','input','change')]
 need([x['type']for x in xs]==['click','cancel'] and all(x['trusted']is True and x['tag']=='INPUT' and isinstance(x['files'],list) and x['raw']==a['raw'] and x['writes']==a['writes'] and x['authority']is True and x['modal']is False for x in xs),'exact native file INPUT click/cancel; no native selection')
 # A delayed prior file may still be present at capture phase before the real source cancel handler clears it.
 need(all(x['files']==[] or len(x['files'])==1 and x['files'][0]['name']=='cancel-stale.json' and (selection is None or x['files'][0]=={k:selection[k]for k in ('name','size','lastModified','type')}) for x in xs),'only original delayed selection or empty native FileList')
 z=record['emptyAfterHandler'];need(z=={'tag':'INPUT','id':'mt0612-file','connected':True,'files':[],'value':'','ordinal':z['ordinal']} and type(z['ordinal'])is int and xs[-1]['ordinal']<=z['ordinal']<delivered<=b['ordinal'],'actual empty native FileList and value after source cancellation, before stale delivery')
def case_write_pairs(case):
 # Exhaustive, case-specific roster, not inferred from whichever raw changes
 # the producer retained. Each pair is independently checked by delta/ray or
 # consent_commit before final aggregation.
 normal=['travel-zero','travel-limit','spring-stiff','run-overload','reset','normal-source-preview','normal-source-run','step-20','ratio-16','rewind','advance','seal']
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
def actual_restore_frame(ev,a,b,event,expected):
 need(event['type']=='webglcontextrestored'and event['trusted']is True and event['id']=='mt0612-model'and event['tag']=='CANVAS'and a['ordinal']<event['ordinal']<=b['ordinal'] and b['draws']>a['draws'] and b['renderCalls']>a['renderCalls'],'genuine native restore listener then actual new GPU draw')
 clears=ev['clears'];ords=[x['ordinal']for x in clears]
 need(all(type(x)is int for x in ords) and ords==sorted(set(ords)),'exact native clear ordinal history')
 prior=[x for x in clears if x['context']==0 and x['ordinal']<=a['ordinal']]
 after=[x for x in clears if x['context']==0 and event['ordinal']<x['ordinal']<=b['ordinal']]
 need(prior and after and prior[-1]['rgba']==after[-1]['rgba']==expected,'actual new same-context native matte clear after genuine restore, not stale pre-loss pixels')
def check_cases(p,case,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(case=='consent' or load(p/'chooser-cancel.json') is None,'no unrelated native chooser cancel receipt');need(len(sn)==len(snaps),'unique named native case snapshots')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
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
  want=[('travel-zero','travel','travel',0,'Home'),('travel-limit','travel','travel',160,'End'),('spring-stiff','stiffness','stiffness',.08,'End'),('run-overload','run','run',None,None),('reset','reset','reset',None,None),('step-20','step','step',20,'End'),('ratio-16','ratio','ratio',16,'End'),('rewind','rewind','rewind',None,None),('advance','advance','advance',None,None),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:delta(docs,r['before'],r['after'],r['type'],r['payload'],lambda x:x['id']=='mt0612-'+r['id']and x['type']==('click'if r['key'] is None else'change')and(r['key'] is None or x['value']==str(r['payload'])))
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'native sealed journal exact reopen');names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='mt0612-model'];m=r['name'];need(r['hit']['name']=='Preview_toggle_key / 0','actual original actionable panel initial ray')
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
  r=actions[0];a,b=r['before'],r['after'];unchanged(docs,a,b,'native passive source selection exact raw');ev=doc(docs,a)['evidence'];down=event_match(ev,a,b,lambda e:e['type']=='pointerdown'and e['id']=='mt0612-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==1);up=event_match(ev,a,b,lambda e:e['type']=='pointerup'and e['id']=='mt0612-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==0)
  need(len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and down[0]['ordinal']<up[0]['ordinal']and all(abs(z['x']-r['x'])<=1 and abs(z['y']-r['y'])<=1 for z in down+up)and not b['plaqueHidden'],'native passive exact source pointer stationary ownership')
  need(r['beforeScene']['product']['fieldWidth']==.78 and a['labels']['field']=='780 mm common viewport field · 780 mm current documentary field','actual starting metric field')
  def external(v,zero=False):
   pre,post=v['before'],v['after'];e=v['receipt'];unchanged(docs,pre,post,'controlled layout and outer redraw cannot mutate record')
   need(e['actualRenderer'] is True and e['before']['raw']==e['requestedState']['raw']==e['after']['raw']==pre['raw']==post['raw']and e['before']['writes']==e['requestedState']['writes']==e['after']['writes']==pre['writes']==post['writes'] and e['before']['ordinal']>=pre['ordinal']and e['after']['ordinal']<=post['ordinal']and e['before']['renderCalls']==e['requestedState']['renderCalls']==pre['renderCalls'],'same-task controlled actual renderer request')
   if zero:
    need(e['requested']['canvas']['width']==0 and e['requested']['canvas']['height']==0 and e['after']['viewportState']=='parked'and e['after']['canvasReady']is None and e['afterPlaque']['hidden']and post['viewportState']=='parked'and e['after']['draws']==pre['draws']==post['draws']and e['after']['renderCalls']==pre['renderCalls']==post['renderCalls']and e['after']['labels']['field']=='Viewport unavailable; model not rendered.'and v['afterScene']['product']is None,'actual collapsed layout and denied outer genuine native renderer frame')
   else:
    need(e['requestedStyle']=={'width':'1200px','height':'400px','display':'block'}and e['afterGeometry']['canvas']['width']==1200 and e['afterGeometry']['canvas']['height']==400 and e['after']['viewportState']=='ready'and e['after']['canvasReady']=='true'and e['after']['labels']['field']==post['labels']['field']=='1140 mm common viewport field · 1140 mm current documentary field'and e['after']['renderCalls']==pre['renderCalls']+1==post['renderCalls']and e['after']['draws']>pre['draws']and e['after']['draws']==post['draws']and e['afterPlaque']==v['settledPlaque']and not e['afterPlaque']['hidden']and v['afterScene']==v['settledScene'],'actual outer-first positive size/field and plaque synchronized before one native frame; stable RO no duplicate')
  external(actions[1]);external(actions[2],True);k=actions[3];delta(docs,k['before'],k['after'],'rewind',None,lambda e:e['id']=='mt0612-rewind'and e['type']=='click');need(k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls']and k['after']['viewportState']=='parked','explicit trusted independent action only, no collapsed draw')
  k=actions[4];unchanged(docs,k['before'],k['after'],'collapsed theme no raw mutations');need(k['changed']is True and k['after']['theme']=='dark'and k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls'],'native collapsed theme no actual render')
  need(len(event_match(doc(docs,k['before'])['evidence'],k['before'],k['after'],lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')))==1,'actual trusted theme button')
  external(actions[5]);need(actions[1]['receipt']['afterPlaque']['left']==actions[5]['receipt']['afterPlaque']['left']and actions[1]['receipt']['afterPlaque']['top']==actions[5]['receipt']['afterPlaque']['top'],'actual same-size restore exact anchored plaque')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(r['hit']['name']=='Preview_toggle_key / 0','actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated+=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry'])
   else:
    w=delta(docs,a,b,'togglePreview',None);xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='mt0612-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='mt0612-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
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
  for name,id,typ in [('dialog-cancel','mt0612-cancel','click'),('dialog-escape','mt0612-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(len(actions)==1 and actions[0]['name']=='native-pre-event-loss'and actions[0]['kind']=='gl-pre-event','exact pre-event native graphics action')
  names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored','gl-lost2','gl-peer-before','gl-peer-after','gl-withdrawn','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  e=actions[0]['receipt'];pre,post=e['before'],e['after'];need(e['sameCanvas']is True and e['nativeLost']is True and pre['raw']==post['raw']==b['raw']and pre['writes']==post['writes']==b['writes']and pre['reads']==post['reads']and pre['draws']==post['draws']and pre['renderCalls']==post['renderCalls'] and post['nativeLost'] and post['hidden'] and post['dataHidden'] and post['actionDisabled']and post['exportDisabled']and not post['authority'],'pre-event genuine lost native context blocks source outer render/read/write')
  a,b=sn['gl-synthetic'],sn['gl-lost'];unchanged(docs,a,b,'actual native context loss exact raw');ev=doc(docs,a)['evidence'];loss=event_match(ev,a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='mt0612-model');need(b['nativeLost']and b['phase']=='graphics-held'and b['hidden']and b['dataHidden']and b['actionDisabled']and b['exportDisabled']and not b['authority'] and len(loss)==1 and post['ordinal']<loss[0]['ordinal'],'actual native context loss event after direct health guard')
  a,z=sn['gl-lost'],sn['gl-settled'];unchanged(docs,a,z,'lost native context parked exact record');need(a['draws']==z['draws'] and a['reads']==z['reads']and a['renderCalls']==z['renderCalls'],'native loss no polling/mutation/draw')
  z=sn['gl-restored'];unchanged(docs,b,z,'actual first restore exact same journal');restores=event_match(ev,b,z,lambda x:x['type']=='webglcontextrestored'and x['id']=='mt0612-model');need(z['phase']=='ready'and z['authority'] and not z['nativeLost'] and not z['hidden']and z['draws']>b['draws'] and len(restores)==1 and z['theme']==b['theme'],'genuine native graphics restoration retained writer and raw');continuous_lease(ev,sn['gl-before']['ordinal'],z['ordinal'])
  matte='#e8dfce'if z['theme']=='light'else'#302f2d';expected=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color(process.argv[1]).getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))",matte],text=True));actual_restore_frame(ev,b,z,restores[0],expected)
  a,w,rest=sn['gl-lost2'],sn['gl-withdrawn'],sn['gl-restored-held'];peer0,peer1=sn['gl-peer-before'],sn['gl-peer-after'];need(same(a,w)and same(w,rest)and a['raw']==peer0['raw']==seeds['visual']['raw']and w['raw']==rest['raw']==peer1['raw']==seeds['b']['raw'] and a['nativeLost'] and w['nativeLost'] and not rest['nativeLost'] and w['phase']==rest['phase']=='unknown' and not w['authority']and not rest['authority'] and all(q['hidden'] and q['dataHidden'] and q['actionDisabled'] and q['exportDisabled'] and q['importDisabled']for q in (w,rest)) and a['writes']==w['writes']==rest['writes']==0 and a['reads']==w['reads']==rest['reads']and a['draws']==w['draws']==rest['draws'],'actual lost-context peer withdrawal and restored held state exact no read/draw/write')
  ev=doc(docs,a)['evidence'];storage=[x for x in ev['storage']if x['trusted']and x['local']and x['key']==KEY and x['oldValue']==a['raw']and x['newValue']==x['current']==w['raw'] and a['ordinal']<x['ordinal']<=w['ordinal']]
  release=[x for x in ev['leases']if x['granted']and x['released'] is not None and storage and storage[0]['ordinal']<x['released']<=w['ordinal']]
  pe=doc(docs,peer0)['evidence'];need(len(storage)==len(release)==1 and any(x['before']==peer0['raw']and x['raw']==peer1['raw'] and peer0['ordinal']<x['ordinal']<=peer1['ordinal']for x in pe['external'])and len(event_match(ev,w,rest,lambda x:x['type']=='webglcontextrestored'and x['id']=='mt0612-model'))==1,'trusted peer storage and actual exclusive lease release before held native restoration')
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
 raw=seeds['a']['raw'];neg('noncanonical whitespace',lambda:state(raw+' '));neg('source pin forged',lambda:state(raw.replace(SOURCES['model'],'0'*64)));neg('checkpoint forged',lambda:state(raw.replace('"step":4','"step":5')))
 neg('invalid action',lambda:state(raw.replace('"action":"step"','"action":"process"')))
 neg('sealed checkpoint forged',lambda:state(seeds['normal']['raw'].replace('"sealed":true','"sealed":false')))
 saved='readable damaged journal\u0000\ud800';snap={'page':0,'loader':'L','frame':'F','raw':saved,'rawUnits':units(saved)};receipt={k:snap[k]for k in ('page','loader','frame')};receipt['encoded']=json.dumps({'raw':saved,'rawUnits':units(saved)},ensure_ascii=True)
 pos('lossless exact native UTF16 bridge',lambda:exact_bridge(receipt,snap));neg('lossy lone unit rejected',lambda:exact_bridge({**receipt,'encoded':receipt['encoded'].replace('\\ud800','\\ufffd')},snap));neg('wrong frame bridge',lambda:exact_bridge({**receipt,'frame':'X'},snap))
 a={'page':0,'loader':'L','frame':'F','raw':None,'ordinal':1,'writes':0,'authority':True};b={**a,'raw':raw,'ordinal':6,'writes':1};w={'before':None,'raw':raw,'readback':raw,'rawUnits':units(raw),'ordinal':5,'authority':True,'stack':ROOT+'app.mjs '+ROOT+'session.mjs'};lease={'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':0,'callback':1,'granted':True,'released':None};doc0={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':[lease]}}}
 pos('one owner exact canonical append',lambda:delta(doc0,a,b,'step',4));neg('external stack rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'stack':'external'}]}}},a,b,'step',4));neg('mismatched UTF16 write',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'rawUnits':[]}]}}},a,b,'step',4))
 for label,ls in [('missing',[]),('foreign',[{**lease,'name':'unrelated'}]),('wrong options',[{**lease,'options':{}}]),('duplicate',[lease,lease]),('released mid-write',[{**lease,'released':5}])]:
  neg('canonical native append rejects '+label+' lease',lambda ls=ls:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w],'leases':ls}}},a,b,'step',4))
 repairA={**a,'phase':'corrupt','authority':False,'raw':'damaged','modal':True};repairB={**b,'phase':'ready','raw':seeds['blank']['raw'],'modal':False};repairW={**w,'before':repairA['raw'],'raw':repairB['raw'],'readback':repairB['raw'],'rawUnits':units(repairB['raw'])};click={'id':'mt0612-affirm','type':'click','raw':'damaged','modal':True,'trusted':True,'ordinal':2};close={'type':'close','ordinal':3}
 for label,ls in [('exact',[lease]),('foreign',[{**lease,'name':'unrelated','options':{}}]),('missing',[]),('expired',[{**lease,'released':4}])]:
  test=lambda ls=ls:consent_commit({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[repairW],'leases':ls,'events':[click],'modal':[close]}}},repairA,repairB,repairB['raw'],True)
  (pos if label=='exact'else neg)('corrupt native repair '+label+' lease',test)
 pos('modeled genuine native read-only export no local grant',lambda:continuous_lease({'leases':[]},1,6,False))
 neg('native read-only export falsely claims local grant',lambda:continuous_lease({'leases':[lease]},1,6,False))
 eurl='http://127.0.0.1:12345'+ROOT;dr={'file':'reader-journal.json','url':'blob:http://127.0.0.1:12345/unique','bytes':5,'sha256':'a'*64};bl={'url':dr['url'],'size':5,'bytes':5,'sha256':dr['sha256'],'mime':'application/json','ordinal':3,'revoked':5,'stack':eurl+'app.mjs?viewer-theme=1:140:40'}
 pos('exact modeled native read-only export Blob identity',lambda:export_blob({'blobs':[bl]},dr,{'ordinal':2},{'url':eurl},{'ordinal':6}))
 for label,change in [('foreign URL',{'url':'blob:http://evil/other'}),('wrong MIME',{'mime':'image/png'}),('wrong source stack',{'stack':eurl+'app.mjs:135:40'}),('retired pre-correction exact stack',{'stack':eurl+'app.mjs?viewer-theme=1:135:40'}),('late revocation',{'revoked':7}),('prior Blob',{'ordinal':1})]:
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
 for k,count in [('normal',12),('pointer',3),('focus',3),('viewport',1),('consent',2),('integrity',1),('authority',0),('gl',0),('lifecycle',0),('visual',0),('narrow_320',0),('narrow_390',0),('narrow_768',0)]:
  pos('exact modeled closed write roster '+k,lambda k=k,count=count:need(len(case_write_pairs(k))==count,'exact closed case cardinality'))
 neg('rewritten action prefix',lambda:delta(doc0,a,b,'step',5))
 focus_scene={'asset':'direct','product':{'view':'keys'},'rendererCanvas':True,'camera':[0]*16,'projection':[0]*16,'backing':[200,100],'zoom':1}
 focus_geometry={'canvas':{'x':10,'y':20,'width':200,'height':100}};witness={'asset':'direct','view':'keys','rect':[10,20,210,120,200,100],'projection':[1,200,100]+[0]*32};point=[30,40]
 base={**a,'raw':None,'writes':0,'phase':'ready','authority':True,'hidden':False,'viewportState':'ready','canvasReady':'true','focused':True,'visibility':'visible'}
 before={**base,'ordinal':1};before_focus=before;mid={**base,'ordinal':5,'focused':False,'visibility':'hidden'};after={**base,'ordinal':9}
 common={'raw':None,'trusted':True,'witness':witness,'renderCalls':0,'x':30,'y':40}
 events=[{**common,'type':'pointerdown','id':'mt0612-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':1,'primary':True,'ordinal':2},{**common,'type':'blur','targetWindow':True,'ordinal':4},{**common,'type':'visibilitychange','targetDocument':True,'visibility':'hidden','documentHidden':True,'ordinal':5},{**common,'type':'pointerup','id':'mt0612-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':0,'primary':True,'ordinal':8}]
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
 d={'frame':{'url':origin.geturl()+ROOT}};rq={**r,'type':'Fetch','documentURL':d['frame']['url'],'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':79},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':203}]}}}
 pos('modeled exact native verified solver fetch class',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER,ROOT+'pointer.mjs',ROOT+'app.mjs'},pathlib.Path('public')))
 for label,wrong in [('image',{**rq,'type':'Image'}),('parser',{**rq,'initiator':{'type':'parser','url':d['frame']['url']}}),('foreign stack',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':'https://example.com'+ROOT+'pointer.mjs'}]}}}),('foreign document',{**rq,'documentURL':origin.geturl()+PEER}),('wrong source stack line',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':78},{'url':origin.geturl()+ROOT+'app.mjs?viewer-theme=1','lineNumber':203}]}}})]:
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
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'mt0612-chart','connected':True}}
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
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#mt0612-chart','elementBox':layout['rect'],'tiles':tiles}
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
 layout={'inputId':'mt0612-file','inputTag':'INPUT','labelTag':'DIV','siblingLabel':{'tag':'LABEL','for':'mt0612-file','sameParent':True,'connected':True,'text':'Import canonical virtual journal','rect':{'x':10,'y':10,'right':295,'bottom':20,'w':285,'h':10}},'connected':True,'belongs':True,'owner':{'id':'mt0612-file','tag':'INPUT'},'minWidth':'0px','maxWidth':'100%','viewport':[320,844,1],'theme':'light','scroll':{'x':0,'doc':305,'body':305,'bodyClient':305,'client':305},'input':{'x':10,'y':20,'w':285,'h':40,'right':295,'bottom':60},'label':{'x':10,'y':10,'w':285,'h':50,'right':295,'bottom':60}}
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
 neg('unrelated image path cannot claim legacy photo',lambda:legacy_photo_owner('/equipment/06-12/unrelated.png',native_img,native_img,legacy_doc,True,pin))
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
 ca={'ordinal':1,'raw':'x','writes':2};cb={'ordinal':10,'raw':'x','writes':2};ce=[{'id':'mt0612-file','tag':'INPUT','type':'click','ordinal':2,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False},{'id':'mt0612-file','tag':'INPUT','type':'cancel','ordinal':3,'trusted':True,'files':[],'raw':'x','writes':2,'authority':True,'modal':False}]
 cr={'before':ca,'after':cb,'method':'Page.setInterceptFileChooserDialog','enable':{'enabled':True,'cancel':True},'enableResult':{},'disable':{'enabled':False},'disableResult':{},'emptyAfterHandler':{'tag':'INPUT','id':'mt0612-file','connected':True,'files':[],'value':'','ordinal':4}}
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
  title='CellScale MicroTester G2 · Equipment inspection'if name=='source'else'MicroTester G2 QA peer only'
  return {'stage':stage,'target':name,'targetId':targets[name]['targetId'],'command':'Target.activateTarget','result':{},'source':w(name=='source',o),'peer':w(name=='peer',o),'x11':{'windowId':11,'focusedWindow':11,'tabTitle':title,'nativeTitle':title+' - Chrome'}}
 acts=[act('initial','source',0)];sn={}
 for j,k in enumerate(('mouse','pen','touch')):
  i=10+j*10;acts.extend([act(k+'-armed','source',i),act(k+'-departed','peer',i+3),act(k+'-returned','source',i+5)]);sn['focus-'+k+':before']={'ordinal':i+1};sn['focus-'+k+':departed']={'ordinal':i+4};sn['focus-'+k+':after']={'ordinal':i+6}
 driver={'version':'1.57.0','root':'/tmp/mt0612-focus-driver','package':'/tmp/mt0612-focus-driver/playwright','node':'/tmp/mt0612-focus-driver/playwright/driver/node','cli':'/tmp/mt0612-focus-driver/playwright/driver/package/cli.js','compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]}
 fc={'driver':driver,'targets':targets,'ignored':['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],'presentBackgroundSuppressors':[],'activations':acts,'x11':{'windowId':11,'focusedWindow':11,'sourceTitle':'CellScale MicroTester G2 · Equipment inspection','nativeTitle':'CellScale MicroTester G2 · Equipment inspection - Chrome','command':'xdotool windowfocus --sync'}}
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
 # Source-independent matrix (84 samples) and exact node/plate roster checks.
 matrix=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--matrix'],text=True))
 pos('84 independent normalized series partition samples',lambda:need(matrix_verify(matrix)==84,'exact matrix roster'))
 bad=copy.deepcopy(matrix);bad[0]['samples'][13]['beam']+=.01;neg('forged matrix value',lambda:matrix_verify(bad))
 rep=independent_report(seeds['visual']['raw'])
 for id,N in [('raster',11),('tile',50),('trace',29)]:pos('exact independent SVG plate roster '+id,lambda id=id,N=N:need(len(expected_plate(id,rep,False))==N,'exact plate cardinality'))
 # Actual verifier's structural SVG gates (modeled receipt, not native capture).
 for plate in ('raster','tile','trace'):
  expected=expected_plate(plate,rep,False);height=330 if plate=='raster'else 395;t=[.5,0,0,.5,13,21]
  mock={'id':'mt0612-'+plate,'role':'img','tag':'svg','connected':True,'viewBox':[0,0,640,height],'ctm':t,'rect':{'x':12,'y':20,'w':322,'h':height*.5+2},'scroll':[0,0,400,400,400],'viewport':[400,844,1],'children':[{'ordinal':idx,'tag':tag,'text':txt,'owner':True,'ctm':list(t),'css':{'opacity':'1','display':'inline','visibility':'visible'},'attrs':{k:str(v)for k,v in attrs.items()}} for idx,(tag,attrs,txt)in enumerate(expected)]}
  pos('modeled exact native SVG structure '+plate,lambda mock=mock,expected=expected:svg_layout(mock,expected,'light'))
  for label,mut in [('foreign owner',lambda v:v['children'][0].update(owner=False)),('changed CTM',lambda v:v['children'][0]['ctm'].__setitem__(4,14)),('wrong ordinal',lambda v:v['children'][0].update(ordinal=1)),('hidden element',lambda v:v['children'][0]['css'].update(visibility='hidden')),('wrong text',lambda v:v['children'][0].update(text='forged')),('horizontal clipping',lambda v:v['scroll'].__setitem__(2,401))]:
   bad=copy.deepcopy(mock);mut(bad);neg('native SVG structure rejects '+plate+' '+label,lambda bad=bad,expected=expected:svg_layout(bad,expected,'light'))
 grid={'stroke':'rgb(136, 125, 110)','strokeWidth':'1.4px','strokeOpacity':'0.55','dash':'none'}
 pos('exact independently pinned light source grid palette',lambda:svg_stroke_style(grid,'line',{'class':'gridline'},'light'))
 neg('former wrong grid rgb139 rejected',lambda:svg_stroke_style({**grid,'stroke':'rgb(139, 125, 110)'},'line',{'class':'gridline'},'light'))
 # Exact plotted exchange styling and pixel contrast, not self-reported target.
 stroke={'stroke':'rgb(128, 83, 39)','strokeWidth':'4px','strokeOpacity':'1','dash':'none'};attrs={'class':'spring'}
 pos('exact modeled native exchange stroke style',lambda:svg_stroke_style(stroke,'line',attrs,'light'))
 for label,change in [('panel background',{'stroke':'rgb(231, 223, 207)'}),('wrong class',{'stroke':'rgb(41, 39, 36)'}),('zero opacity',{'strokeOpacity':'0'}),('wrong width',{'strokeWidth':'1px'})]:
  neg('exchange stroke rejects '+label,lambda change=change:svg_stroke_style({**stroke,**change},'line',attrs,'light'))
 panel=Image.new('RGB',(12,12),(231,223,207));neg('invisible native same-background exchange pixel',lambda:need(svg_distinct_pixel(panel,6,6,(128,83,39),(231,223,207)),'contrast'))
 # Correct held-donor false admits: same-component true middle dot not unrelated strong fragment.
 for mode,pts in [('vertical',[(3,8),(3,9)]),('horizontal',[(2,8),(3,8)]),('faint+unrelated',[(2,8),(3,8),(2,9),(3,9)])]:
  forged=Image.new('RGB',(7,19),tuple(bg))
  for x,y in pts:forged.putpixel((x,y),tuple(round(b+(a-b)*(.32 if mode.startswith('faint')else.90))for a,b in zip(ink,bg)))
  if mode.startswith('faint'):forged.putpixel((3,14),tuple(ink))
  neg('middle dot rejects '+mode,lambda forged=forged:need(member_glyph_fit(forged,(0,0,7,19),'·','BTS Century/400',20,ink,bg)[0]=='ok','genuine supported dot'))
 neg('wrong direct file label sibling',lambda:exact_file_layout({**layout,'siblingLabel':{**layout['siblingLabel'],'for':'other'}},320,'light'))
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
 source=ROOT+'app.mjs';line=next(i for i,x in enumerate(pathlib.Path('public'+source).read_text().splitlines())if "from './session.mjs'"in x)
 path=ROOT+'session.mjs';r={'type':'Script','documentURL':d['frame']['url'],'initiator':{'type':'script','url':origin.geturl()+source+'?viewer-theme=1','lineNumber':line}}
 pos('native static script initiator URL exact source import and line',lambda:exact_dependency(origin,r,r,path,d,False,{source,path},pathlib.Path('public')))
 for name,mut in [('wrong line',{'lineNumber':line+1}),('wrong parent',{'url':origin.geturl()+ROOT+'pointer.mjs'}),('foreign origin',{'url':'https://evil.test'+source}),('wrong parent query',{'url':origin.geturl()+source+'?other=1'})]:
  x={**r,'initiator':{**r['initiator'],**mut}};neg('static native import rejects '+name,lambda x=x:exact_dependency(origin,x,x,path,d,False,{source,path},pathlib.Path('public')))
 for path in LEGACY_IMAGES:
  v={'type':'Image','documentURL':d['frame']['url'],'initiator':{'type':'other'}}
  pos('finite current documentary image native other exact owner/literal '+path,lambda path=path:exact_dependency(origin,v,v,path,d,False,{CURRENT_DOC,path},pathlib.Path('public')))
  neg('documentary image wrong owner '+path,lambda path=path:exact_dependency(origin,{**v,'documentURL':origin.geturl()+PEER},v,path,d,False,{CURRENT_DOC,path},pathlib.Path('public')))
 # Original dry trace and independent CSV bytes match retained canonical source example.
 raw=seeds['normal']['raw'];pos('original exact dry trace JSON',lambda:need(legacy_trace(raw)==load(pathlib.Path('public/equipment/06-12/example-spring.json')),'legacy exact'))
 pos('original exact dry trace CSV',lambda:need(legacy_csv(raw)==pathlib.Path('public/equipment/06-12/example-spring.csv').read_bytes(),'legacy exact CSV'))
 neg('duplicate checkpoint JSON key rejected',lambda:state(seeds['a']['raw'].replace('"sequence":1','"sequence":1,"sequence":1')))
 # Actual layout bounds capture every visible control/graph independent of screenshot crop.
 rr=[]
 def node(path,tag,id='',classes='',rect=[10,20,295,70],overflow='visible',**extra):
  z={'path':path,'tag':tag,'id':id,'classes':classes,'for':None,'type':None,'visible':True,'rect':list(rect),'client':int(rect[2]-rect[0]),'scroll':int(rect[2]-rect[0]),'overflowX':overflow,'overflowY':overflow,'connected':True,**extra};rr.append(z);return z
 node([],'HTML',rect=[0,0,305,1000]);node([0],'HEAD',rect=[0,0,0,0],visible=False);node([1],'BODY',rect=[0,0,305,1000]);node([1,0],'MAIN','mt0612-custody',rect=[1,0,305,1000]);node([1,0,0],'DIV','mt0612-host',overflow='hidden');node([1,0,0,0],'CANVAS','mt0612-model');node([1,0,1],'SECTION','mt0612-chart');node([1,0,1,0],'ARTICLE',classes='thermal')
 for j,(k,t) in enumerate([('trace','svg'),('step','SELECT'),('ratio','SELECT'),('advance','BUTTON'),('rewind','BUTTON')]):node([1,0,1,0,j],t,'mt0612-'+k)
 for j,(k,t) in enumerate([('raster','svg'),('tile','svg'),('stiffness','SELECT'),('travel','INPUT'),('togglePreview','BUTTON'),('run','BUTTON'),('reset','BUTTON'),('legacy-json','BUTTON'),('legacy-csv','BUTTON')],1):node([1,0,1,j],t,'mt0612-'+k)
 for j,k in enumerate(('download','report','seal','repair'),2):node([1,0,j],'BUTTON','mt0612-'+k)
 node([1,0,6],'DIV',classes='file-row');node([1,0,6,0],'LABEL',**{'for':'mt0612-file'});node([1,0,6,1],'INPUT','mt0612-file',type='file')
 whole={'viewport':[320,844,1],'scroll':{'x':0,'doc':305,'body':305,'client':305,'bodyClient':305},'theme':'light','rows':rr}
 def byid(v,k):return next(x for x in v['rows']if x['id']=='mt0612-'+k)
 pos('modeled exact native per-element typed ancestry and real client bounds',lambda:exact_narrow_layout(whole,320,'light'))
 for what,mut in [('foreign element x',lambda x:byid(x,'file')['rect'].__setitem__(0,-4)),('gutter overflow',lambda x:byid(x,'model')['rect'].__setitem__(2,310)),('missing chart',lambda x:x['rows'].remove(byid(x,'chart'))),('body intrinsic overflow',lambda x:x['scroll'].update(body=304,bodyClient=300)),('horizontal scroll',lambda x:x['scroll'].update(x=1)),('fake file DIV',lambda x:byid(x,'file').update(tag='DIV')),('fake chart DIV',lambda x:byid(x,'raster').update(tag='DIV')),('fake canvas DIV',lambda x:byid(x,'model').update(tag='DIV')),('hidden clipping chart',lambda x:byid(x,'chart').update(overflowX='hidden')),('file ancestor concealed',lambda x:next(y for y in x['rows']if y['classes']=='file-row').update(overflowX='hidden')),('wrong direct label for',lambda x:next(y for y in x['rows']if y['tag']=='LABEL').update(**{'for':'foreign'})),('file outside ancestor vertically',lambda x:byid(x,'file')['rect'].__setitem__(3,90)),('model outside exact host vertically',lambda x:byid(x,'model')['rect'].__setitem__(3,90))]:
  bad=copy.deepcopy(whole);mut(bad);neg('native layout rejects '+what,lambda bad=bad:exact_narrow_layout(bad,320,'light'))
 # Exact source matte reciprocal: modeled pinned Three float32 transform from actual vendor.
 clear=json.loads(subprocess.check_output(['node','--input-type=module','-e',"import * as T from './public/vendor/three/three.module.js';const c=new T.Color('#e8dfce').getRGB({r:0,g:0,b:0},T.SRGBColorSpace);console.log(JSON.stringify([Math.fround(c.r),Math.fround(c.g),Math.fround(c.b),1]))"],text=True));cl={'context':0,'ordinal':3,'rgba':clear};g={'expectedClear':clear};r={'theme':'light','matte':{'shared':'#e8dfce','css':'#e8dfce','clear':cl},'scene':{'clear':cl,'renderOrdinal':4},'snapshot':{'ordinal':6},'before':{'ordinal':5}}
 pos('modeled exact Three float32 renderer/clear ordinal',lambda:exact_matte(r,g,{'clears':[cl]}))
 for what,changed in [('wrong context',{**cl,'context':1}),('wrong clear float',{**cl,'rgba':[232/255,223/255,206/255,1]}),('future clear',{**cl,'ordinal':7})]:
  bad={**r,'matte':{**r['matte'],'clear':changed},'scene':{**r['scene'],'clear':changed}};neg('native clear rejects '+what,lambda bad=bad,changed=changed:exact_matte(bad,g,{'clears':[changed]}))
 neg('stale correct native clear superseded by later wrong clear before actual render',lambda:exact_matte(r,g,{'clears':[cl,{'context':0,'ordinal':4,'rgba':[0,0,0,1]}]}))
 neg('duplicate native clear ordinal rejected',lambda:exact_matte(r,g,{'clears':[cl,cl]}))
 plates=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--plates'],text=True))
 pos('exact modeled source chart DOM against independent geometry/math',lambda:need(plates_verify(plates,seeds)>0,'complete source plates'))
 bad=copy.deepcopy(plates);bad['visual']['tile'][-1]['attrs']['cy']='99';neg('native source rounded display point forged',lambda:plates_verify(bad,seeds))
 bad=copy.deepcopy(plates);bad['visual']['trace'][-3]['attrs']['x1']='99';neg('native source normalized selected stroke forged',lambda:plates_verify(bad,seeds))
 neg('foreign SVG path command cannot disappear during tokenization',lambda:path_tokens('M 0 0 Z L 1 1'))
 # Native restoration must produce a new actual color clear and draw after
 # the original genuine restore capture. Former ready-but-no-draw stays RED.
 aa={'ordinal':7,'draws':171,'renderCalls':3};bb={'ordinal':15,'draws':228,'renderCalls':4};ee={'type':'webglcontextrestored','trusted':True,'id':'mt0612-model','tag':'CANVAS','ordinal':11};cc={'clears':[{'context':0,'ordinal':7,'rgba':clear},{'context':0,'ordinal':13,'rgba':clear}]}
 pos('modeled actual genuine native restore followed by new persistent GPU draw and matte clear',lambda:actual_restore_frame(cc,aa,bb,ee,clear))
 for label,change in [('old draw count',{'draws':171}),('old render call count',{'renderCalls':3})]:neg('native first restore rejects '+label,lambda change=change:actual_restore_frame(cc,aa,{**bb,**change},ee,clear))
 for label,change in [('missing post-event clear',cc['clears'][:1]),('wrong context',[cc['clears'][0],{**cc['clears'][1],'context':1}]),('wrong matte',[cc['clears'][0],{**cc['clears'][1],'rgba':[0,0,0,1]}]),('stale prior clear',[cc['clears'][0],{**cc['clears'][1],'ordinal':10}])]:neg('native first restore rejects '+label,lambda change=change:actual_restore_frame({'clears':change},aa,bb,ee,clear))
 neg('native first restore rejects synthetic event',lambda:actual_restore_frame(cc,aa,bb,{**ee,'trusted':False},clear))
 # Exact retained first-native pixel crops, modeled only; new source-owned
 # native decoration metadata and new full native image remain mandatory.
 glyphs=[('narrow_320', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e0b6f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_320', 'light', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [37, 37, 34], [240, 233, 217], 'f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522252522'), ('narrow_320', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_320', 'dark', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262534482c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252426252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_320', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [243, 233, 210], [37, 36, 32], '2524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e54392720252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_390', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d92525222525222525222525228a877e'), ('narrow_390', 'light', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_390', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_390', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d28c8779'), ('narrow_390', 'dark', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252426252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'nav', 0, 0, 14, 15, 'l', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8cdbba8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'light', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3e9c180f0d39e6d3822252e519bcad3e9ca92f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('narrow_768', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('narrow_768', 'dark', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2632597c2c405fb7d9d2f3e3aa894d26324d6b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2')]
 for j,(case0,theme,role,ordinal,node,begin,end,ch,size,W,H,target,bg,hx) in enumerate(glyphs):
  im=Image.frombytes('RGB',(W,H),bytes.fromhex(hx));idx=0 if role=='nav'else node//2
  href,text=(NAV_LINKS[ordinal]if role=='nav'else SERIES_LINKS[idx]);m={'text':ch,'size':size,'link':True,'owner':{'tag':'A','contained':True,'rootTag':'A'if role=='nav'else'P'},'kind':'native-range','opacity':1,'node':node,'begin':begin,'end':end,'decoration':{'tag':'A','connected':True,'within':True,'index':idx,'href':href,'text':text,'line':'underline','style':'solid','offset':'3px','thickness':'auto','color':'rgb('+', '.join(map(str,target))+')'}}
  arg=((0,0,W,H),m,role,ordinal,target,bg,'BTS Gothic/400')
  pos('retained exact isolated native underline shape '+str(j),lambda im=im,arg=arg:native_underlined_stem(im,*arg))
  bad=im.copy();bad.paste(tuple(bg),(0,0,W,H-1));neg('retained underline alone rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  bad=im.copy();bad.putpixel((W//2,H-2),tuple(target));neg('native underline no paper gap rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  bad=im.copy();bad.putpixel((0,H-1),tuple(bg));neg('partial underline rejects '+str(j),lambda bad=bad,arg=arg:native_underlined_stem(bad,*arg))
  for name,changed in [('nonlink',{**m,'link':False}),('foreign href',{**m,'decoration':{**m['decoration'],'href':'/foreign/'}}),('wrong underline offset',{**m,'decoration':{**m['decoration'],'offset':'4px'}})]:
   neg('native stem rejects '+name+' '+str(j),lambda changed=changed,im=im,arg=arg:native_underlined_stem(im,arg[0],changed,*arg[2:]))
 grids=[('mt0612-tile', 'light', 16, {'x1': 65, 'y1': 156.0, 'x2': 600, 'y2': 156.0, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.8125], [231, 223, 207], [136, 125, 110], [([70.4999960443038, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([84.6935799050633, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([113.08074762658228, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([141.46791534810126, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([174.58627768987344, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([202.9734454113924, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([231.3606131329114, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([250.2853916139241, 403.79066455696204], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf')]), ('mt0612-trace', 'light', 4, {'x1': 332.5, 'y1': 58, 'x2': 332.5, 'y2': 313, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.859375], [231, 223, 207], [136, 125, 110], [([158.02709651898738, 375.1629628164557], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 381.9281289556962], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 395.4584612341772], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 408.9887935126582], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 424.7741811708861], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 438.3045134493671], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 451.8348457278481], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf'), ([158.02709651898738, 460.85506724683546], 'e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfdad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2dad2c2e7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcfe7dfcf')]), ('mt0612-trace', 'light', 14, {'x1': 65, 'y1': 185.5, 'x2': 600, 'y2': 185.5, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.859375], [231, 223, 207], [136, 125, 110], [([70.4999960443038, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([84.6935799050633, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([113.08074762658228, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([141.46791534810126, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([174.58627768987344, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([202.9734454113924, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([231.3606131329114, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf'), ([250.2853916139241, 416.8814873417722], 'e7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcfe7dfcfdad2c2dad2c2e7dfcfe7dfcf')]), ('mt0612-tile', 'dark', 16, {'x1': 65, 'y1': 156.0, 'x2': 600, 'y2': 156.0, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.8125], [48, 46, 41], [132, 122, 109], [([70.4999960443038, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([84.6935799050633, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([113.08074762658228, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([141.46791534810126, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([174.58627768987344, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([202.9734454113924, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([231.3606131329114, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([250.2853916139241, 403.79066455696204], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29')]), ('mt0612-trace', 'dark', 4, {'x1': 332.5, 'y1': 58, 'x2': 332.5, 'y2': 313, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.859375], [48, 46, 41], [132, 122, 109], [([158.02709651898738, 375.1629628164557], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 381.9281289556962], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 395.4584612341772], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 408.9887935126582], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 424.7741811708861], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 438.3045134493671], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 451.8348457278481], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29'), ([158.02709651898738, 460.85506724683546], '302e29302e29302e29302e29302e293c38323c38323c38323c38323c38323c38323c38323c38323c38323c3832302e29302e29302e29302e29302e29302e29302e29302e29302e29302e29')]), ('mt0612-trace', 'dark', 14, {'x1': 65, 'y1': 185.5, 'x2': 600, 'y2': 185.5, 'class': 'gridline'}, [0.44216772151898737, 0, 0, 0.44216772151898737, 11.006329113924053, 334.859375], [48, 46, 41], [132, 122, 109], [([70.4999960443038, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([84.6935799050633, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([113.08074762658228, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([141.46791534810126, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([174.58627768987344, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([202.9734454113924, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([231.3606131329114, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29'), ([250.2853916139241, 416.8814873417722], '302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29302e293c38323c3832302e29302e29')])]
 for j,(id,mode,ordinal,attrs,t,bg,target,patches)in enumerate(grids):
  bg=tuple(bg);target=tuple(target);plot={'id':id,'viewport':[320,844,1],'role':'img','tag':'svg','connected':True,'ctm':t,'cssBackground':'rgb('+', '.join(map(str,bg))+')'};child={'ordinal':ordinal,'tag':'line','owner':True,'ctm':t,'attrs':{k:str(v)for k,v in attrs.items()},'css':{'stroke':'rgb('+', '.join(map(str,target))+')','strokeWidth':'1.4px','strokeOpacity':'0.55','dash':'none'}}
  im=Image.new('RGB',(320,844),bg)
  for (x,y),hx in patches:
   patch=Image.frombytes('RGB',(5,5),bytes.fromhex(hx)).transpose(Image.Transpose.TRANSPOSE);im.paste(patch,(round(x)-2,round(y)-2))
  pos('exact retained six narrow320 split gridline pixel samples '+str(j),lambda im=im,plot=plot,child=child,attrs=attrs,mode=mode,target=target,bg=bg:native_split_gridline(im,plot,child,attrs,mode,target,bg))
  blank=Image.new('RGB',im.size,bg);neg('erased split gridline '+str(j),lambda blank=blank: native_split_gridline(blank,plot,child,attrs,mode,target,bg))
  horizontal=attrs['y1']==attrs['y2'];bad=im.copy()
  for (x,y),_ in patches:
   along=round(x if horizontal else y);perp=y if horizontal else x;i=math.floor(perp-.5)
   for a in range(along-1,along+2):bad.putpixel((a,i)if horizontal else(i,a),bg)
  neg('single perpendicular row rejects '+str(j),lambda bad=bad:native_split_gridline(bad,plot,child,attrs,mode,target,bg))
  bad=Image.new('RGB',im.size,bg)
  for (x,y),hx in patches:
   patch=Image.frombytes('RGB',(5,5),bytes.fromhex(hx)).transpose(Image.Transpose.TRANSPOSE);bad.paste(patch,(round(x)-2+(0 if horizontal else 2),round(y)-2+(2 if horizontal else 0)))
  neg('shifted split gridline rejects '+str(j),lambda bad=bad:native_split_gridline(bad,plot,child,attrs,mode,target,bg))
  for name,wrong in [('other class',{**attrs,'class':'axis'}),('other source coordinate',{**attrs,'x1':attrs['x1']+1})]:
   neg('split gridline rejects '+name+' '+str(j),lambda wrong=wrong:native_split_gridline(im,plot,child,wrong,mode,target,bg))
  neg('split gridline rejects other ordinal '+str(j),lambda:native_split_gridline(im,plot,{**child,'ordinal':99},attrs,mode,target,bg))
  neg('split gridline rejects foreign owner '+str(j),lambda:native_split_gridline(im,plot,{**child,'owner':False},attrs,mode,target,bg))
  neg('split gridline rejects non320 viewport '+str(j),lambda:native_split_gridline(im,{**plot,'viewport':[390,844,1]},child,attrs,mode,target,bg))
 print(json.dumps(out,separators=(',',':')))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 oid=lambda ref:subprocess.check_output(['git','rev-parse',ref],text=True).strip()
 need(oid('HEAD')==a.head and oid('HEAD~4')=='297db965b87f77216791451dea6f39d837d3f4d6' and oid('HEAD~4^{tree}')=='a5c44951e5dce7673ced7994381c229e7c9ee720' and oid('HEAD~3')=='dc2fb17a20d93884e0e92c41d0b81d1e74555b6f' and oid('HEAD~3^{tree}')=='8cfb41e0d778738748f69ee6cadf5fac94030e71' and oid('HEAD~2')=='f24eae28430f63ece0b60835efac4ae34e482809' and oid('HEAD~2^{tree}')=='35bab4ef504043e7551ac5dc1007ad0e3e6e05ad' and oid('HEAD~1^{tree}')=='1f0be2aaa83efa1a7fe450d52f0359f3fd97c2d9','fresh actual union independent exact source, immutable first RED and corrected source')
 for ref,parent in [('HEAD','HEAD~1'),('HEAD~1','HEAD~2'),('HEAD~2','HEAD~3'),('HEAD~3','HEAD~4')]:need(subprocess.check_output(['git','rev-list','--parents','-n','1',ref],text=True).split()==[oid(ref),oid(parent)],'exact introduced parent chain, excluding main shallow boundary')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation')
 need(sorted(x.name for x in a.root.iterdir())==sorted('mt0612-0612-'+c for c in CASES),'exact complete official natural native case artifact roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/06-12/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('mt0612-0612-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);need(load(folder/'prior-terminal.json')==PRIOR_TERMINAL,'exact immutable prior terminal RED official run, 14 jobs and 14 digest receipts');pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and independently rebuilt exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact modeled fixture receipts')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':5,'negative':19},'exact modeled reciprocal geometry receipts')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'modeled independent adversary receipt')
  for name in ['source22.log','source24.log']:
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 34\b',s) and re.search(r'(?:#|ℹ) pass 34\b',s) and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 34 approved original/current tests')
  ln=load(folder/'lineage.json');qa=sorted(['.github/workflows/equipment-06-12-microtester-native-first.yml']+['scripts/equipment-models/06-12/'+p for p in ('browser.py','fixtures.mjs','geometry.mjs','roles.json','runtime.js','union.py','source-pins.json')]);sourceFix=sorted(['docs/equipment-development/06-12-microtester-current.md','public/equipment-prototypes/06-12/current/app.mjs','tests/equipment-06-12-current.mjs']);fixed=sorted(['.github/workflows/equipment-06-12-microtester-native-first.yml']+['scripts/equipment-models/06-12/'+p for p in ('browser.py','geometry.mjs','source-pins.json','union.py')])
  need(ln=={'base':oid('HEAD~4'),'baseTree':oid('HEAD~4^{tree}'),'baseLeaves':9589,'sourceCommit':oid('HEAD~3'),'sourceTree':oid('HEAD~3^{tree}'),'sourceLeaves':9601,'priorRedCommit':oid('HEAD~2'),'priorRedTree':oid('HEAD~2^{tree}'),'priorRedLeaves':9609,'priorQaPaths':qa,'sourceCorrectedCommit':oid('HEAD~1'),'sourceCorrectedTree':oid('HEAD~1^{tree}'),'sourceCorrectedPureTree':'16831e4eaa4ef22075add9f90b1e2f3ec0b3a70e','sourceCorrectedLeaves':9609,'sourceCorrectedPaths':sourceFix,'qa':a.head,'qaTree':oid('HEAD^{tree}'),'qaLeaves':9609,'qaPaths':fixed},'exact source, immutable first RED, separate source and five-path QA corrective ancestry');lineages.append(ln)
  sourcePins=load(pathlib.Path(__file__).with_name('source-pins.json'));need(load(folder/'source-pins.json')==sourcePins and len(sourcePins)==64,'exact source pin receipt')
  for r in sourcePins:
   b=pathlib.Path(r['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(r['bytes'],r['sha256'],r['git']) and all(subprocess.check_output(['git','ls-tree',ref,'--',r['path']],text=True).strip().split('\t')[0]==r['mode']+' blob '+r['git'] for ref in ('HEAD~1','HEAD')),'independent source pin '+r['path'])
  p22=load(folder/'plates22.json');p24=load(folder/'plates24.json');need(p22==p24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--plates'],text=True)) and plates_verify(p22,seeds)>0,'dual fresh exact source chart plate reciprocal');m22=load(folder/'matrix22.json');m24=load(folder/'matrix24.json');need(m22==m24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-12/fixtures.mjs','--matrix'],text=True))and matrix_verify(m22)==84,'exact dual/fresh source matrix and independent normalized comparator')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,docs,pages,seeds);charts,glyphs,pixels=charts_verify(p,images,docs,case,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);layout_elements=verify_narrow_layouts(p,images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeSVGglyphs':glyphs,'nativeSVGpixelSupports':pixels,'independentMatrixChecks':84,'nativeNamedSnapshots':snap,'actions':act,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeLayoutElements':layout_elements,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact source+QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software evidence only; no equipment operation, manufacturing, biological, calibration, physical headset or formal engineering acceptance. Browser default link ink is separately identified.','cases':result},indent=2))
if __name__=='__main__':main()
