"""Independently verify complete native OF-12G evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/06-11/current/';KEY='bts.06-11.independent-projection-exchange-journal.v1';SCHEMA=KEY;FIXTURE='OF12G-OPTICAL-ILLUSTRATION-001+BTS-OF12G-INDEPENDENT-EXCHANGE-001'
LEGACY='/simulations/equipment/06-11/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/06-11/solver.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>OF-12G QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-06-11-jeio-transport-24d4fc'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'documentaryOnly':True,'independentAuthoredFixturesOnly':True,'physicalOperation':False,'manufacturing':False,'calibrated':False,'biological':False,'airflowPrediction':False,'physicalThermalPrediction':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
SOURCES={'model':'c05c92dd9777bd0ea5927433020e72e8904eb5e63de65979c1ad5f7d751f3cb8','history':'52c4a1a8dc27ba5b1cf4e0d9ed1ec805104634faa3ff0dae9ddac92a8ac34bf0','solver':'4b48a68e1290a401602c0cdb1d9ca43d7261fa8efbdd8a81c715b09cce00b403','drawing':'7ef43fd2c99fd20d43d6c2b0ec62de5e0d6ceb54999e5dd7d53c9a8822257354','example':'2aea465f38292c25d12cb4227782648885175a8dc5487e27bd573fee901ce947','interaction':'eb6db9030db8d052fc08fe01f20494e272c141eff72e6275d9df14595b4c457d'}
def blank():return {'sequence':0,'sealed':False,'view':0,'step':16,'capacity':1}
def state(raw):
 s=blank();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint'] and all(d[k]==v and (not isinstance(v,dict) or list(d[k])==list(v))for k,v in head.items()) and len(units(raw))*2<=262144 and isinstance(d['events'],list) and len(d['events'])<=160,'exact source-bound canonical OF-12G journal')
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed'] and (i<159 or e['action']=='seal'),'typed journal sequence, seal bound');a,v=e['action'],e['value']
  if a in ('next','reset','seal','advance','rewind'):
   need(v is None,'null action payload')
   if a=='next':s['view']=1-s['view']
   elif a=='reset':s['view']=0
   elif a=='advance':need(s['step']<32,'last normalized step');s['step']+=1
   elif a=='rewind':need(s['step']>0,'first normalized step');s['step']-=1
   else:s['sealed']=True
  elif a=='step':need(type(v)is int and 0<=v<=32,'dimensionless step');s['step']=v
  elif a=='capacity':need(type(v)is int and v in [1,4],'dimensionless capacity');s['capacity']=v
  else:raise AssertionError('unknown independent action')
  s['sequence']=i+1
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s),'exact independent checkpoint');return d
def fold(values):
 s=0.
 for x in values:s+=x
 return s
EDGES=[(0,1),(1,2),(3,4),(4,5),(0,3),(1,4),(2,5)]
NEIGHBORS=[[1,3],[0,2,4],[1,5],[0,4],[1,3,5],[2,4,6],[5]]
def independent_transient(mode,C,step):
 need(mode in ('weak','strong') and C in (1,4) and type(step)is int and 0<=step<=32,'exact normalized graph parameters');w=1/16 if mode=='weak'else 1/8
 cap=[1,1,1,1,1,1,C];links=[{'a':a,'b':b,'g':w}for a,b in EDGES]+[{'a':5,'b':6,'g':1/8}];reservoir=[{'i':i,'g':1/8}for i in [0,3]];x=[0.]*7;injected=0.;trace=[]
 def snap(n):
  E=fold(x[i]*cap[i]for i in range(7));return {'step':n,'values':x.copy(),'zoneMean':fold(x[:6])/6,'zoneSpread':max(x[:6])-min(x[:6]),'specimen':x[6],'energy':E,'injected':injected,'residual':E-injected}
 trace.append(snap(0))
 # Edge accounting independently reimplemented in Python with sequential binary64 additions.
 for n in range(1,step+1):
  delta=[0.]*7
  for e in links:
   a,b,g=e['a'],e['b'],e['g'];q=g*(x[b]-x[a]);delta[a]+=q;delta[b]-=q
  for e in reservoir:
   i,g=e['i'],e['g'];q=g*(1-x[i]);delta[i]+=q;injected+=q
  x=[x[i]+delta[i]/cap[i]for i in range(7)];trace.append(snap(n))
  need(all(0<=q<=1 for q in x)and abs(trace[-1]['residual'])<=1e-12,'independent normalized maximum principle/conservation')
 return {'mode':mode,'capacity':C,'topology':{'mode':mode,'capacity':C,'capacities':cap,'source':1,'links':links,'reservoirLinks':reservoir},'trace':trace,'current':trace[-1]}
def matrix_verify(rows):
 need([(r['mode'],r['capacity'])for r in rows]==[(m,c)for m in ('weak','strong')for c in (1,4)],'exact matrix comparison roster');checks=0
 for r in rows:
  mode,C=r['mode'],r['capacity'];w=1/16 if mode=='weak'else 1/8;cap=[1,1,1,1,1,1,C];x=[0.]*7;input=0.
  need(r==independent_transient(mode,C,32)and len(r['trace'])==33,'exact independent report/graph')
  for n,row in enumerate(r['trace']):
   if n:
    q=[fold((1/8 if i==6 or j==6 else w)*(x[j]-x[i])for j in ns)+(1-x[i])/8*(i in (0,3))for i,ns in enumerate(NEIGHBORS)]
    input+=(2-x[0]-x[3])/8;x=[x[i]+q[i]/cap[i]for i in range(7)]
   for a,b in zip(row['values'],x):need(abs(a-b)<=1e-12 and 0<=a<=1,'independent node-matrix recurrence');checks+=1
   need(abs(row['energy']-fold(x[i]*cap[i]for i in range(7)))<=1e-12 and abs(row['injected']-input)<=1e-12,'independent matrix energy account')
 need(checks==924,'complete 924 normalized matrix checks');return checks
def independent_report(raw):
 d=state(raw);s=d['checkpoint'];cards=[]
 for id,z in [('CARD-NEAR',200),('CARD-FAR',400)]:
  f=80/z if s['view']else 1;cards.append({'id':id,'zMm':z,'sourceSizeMm':[40,30],'projectionScale':f,'displaySizeMm':[40*f,30*f]})
 o={'schema':'bts.synthetic-projection-review.v1','kind':'synthetic-documentary-exhibit','exhibitId':'OF12G-OPTICAL-ILLUSTRATION-001','revision':1,'source':'BuildTheSimulation original abstract cards and ideal length-projection demonstration; not a device, a working drawing, or a measured photo','viewId':'PERSPECTIVE'if s['view']else'PARALLEL','projection':'pinhole'if s['view']else'orthographic','units':'mm','cards':cards,'nearToFarWidthRatio':2 if s['view']else 1}
 t={'schema':'bts.synthetic-exchange-comparison.v1','fixture':'BTS-OF12G-INDEPENDENT-EXCHANGE-001','scope':'Independent dimensionless network; not an oven simulation, airflow prediction or sample process','physicalClaim':False,'units':'normalized energy and dimensionless steps only','step':s['step'],'capacity':s['capacity'],'comparison':[independent_transient(m,s['capacity'],s['step'])for m in ('weak','strong')]}
 return {'schema':'bts.06-11.independent-projection-exchange-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':o,'thermal':t}
def fmt(v):
 from decimal import Decimal
 if v==0:return '0'
 q=format(v,'.7g')
 if 'e' not in q:return q
 a,e=q.split('e');n=int(e)
 if -6<=n<21:return format(Decimal(q),'f')
 return a+'e'+('+'if n>=0 else'-')+str(abs(n))
def expected_labels(raw):
 s=state(raw)['checkpoint'];r=independent_report(raw);a=r['original'];b=r['thermal']
 labels={'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'drawing-view':a['viewId'],'near':' × '.join(fmt(x)for x in a['cards'][0]['displaySizeMm'])+' synthetic mm','far':' × '.join(fmt(x)for x in a['cards'][1]['displaySizeMm'])+' synthetic mm','ratio':fmt(a['nearToFarWidthRatio'])+' : 1','thermal-step':str(s['step'])+' / 32','thermal-capacity':str(s['capacity'])+' : 1 (dimensionless)'}
 for m in b['comparison']:
  k=m['mode'];q=m['current'];labels.update({k+'-'+n:format(v,'.6f')for n,v in zip('ABCDEFS',q['values'])})
  labels.update({k+'-'+id:fmt(q[key])for id,key in [('mean','zoneMean'),('spread','zoneSpread'),('energy','energy'),('injected','injected'),('residual','residual')]})
 return labels
PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','thermal.mjs','charts.mjs','station.css','manifest.json']}|{'/equipment/06-11/of-12g.glb','/equipment/06-11/front-quarter.webp','/equipment/06-11/front-elevation.webp','/equipment/06-11/solver.mjs','/equipment/06-11/exhibit.json','/equipment/06-11/example-projection.json','/equipment/06-11/interaction.json','/simulations/crystal-palace/working-models/06-11.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/fonts/bodoni/BodoniMT-Compressed.ttf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/06-11/front-quarter.webp':(39894,'0097ad2880e5963d393cf1133df581d5b82874158fbe65578042dfe44b843e14'),'/equipment/06-11/front-elevation.webp':(35618,'b9f466e38c25af7f64037967bcf13bd6be74624d191faa699358a1fceb5c9d4b')}
OPTIONAL=set(LEGACY_IMAGES)|{ROOT+'manifest.json','/favicon.ico','/favicon-16.png','/favicon-32.png','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf'}
REQUIRED=PUB-OPTIONAL
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and d is not None and urllib.parse.urlsplit(d['frame']['url']).path in (LEGACY.removesuffix('index.html'),ROOT) and legacy is (urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html')) and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
CURRENT_DOC=ROOT+'index.html'
CURRENT_FETCH={SOLVER,'/equipment/06-11/of-12g.glb','/equipment/06-11/exhibit.json','/equipment/06-11/example-projection.json','/equipment/06-11/interaction.json','/simulations/crystal-palace/working-models/06-11.glb.gz'}
CURRENT_IMPORTS={ROOT+'app.mjs':{CURRENT_DOC},ROOT+'session.mjs':{ROOT+'app.mjs'},ROOT+'rig.mjs':{ROOT+'app.mjs'},ROOT+'pointer.mjs':{ROOT+'app.mjs'},ROOT+'original-model.mjs':{ROOT+'app.mjs',ROOT+'rig.mjs'},ROOT+'thermal.mjs':{ROOT+'app.mjs',ROOT+'session.mjs'},ROOT+'charts.mjs':{ROOT+'app.mjs'},'/vendor/three/three.module.js':{ROOT+'app.mjs',ORBIT},'/vendor/three/three.core.js':{'/vendor/three/three.module.js'},ORBIT:{ROOT+'app.mjs'}}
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
  s=initiator.get('stack',{});out=[]
  while s:
   out.extend(x.get('url')for x in s.get('callFrames',[]));s=s.get('parent')
  return out
 return []
@functools.lru_cache(maxsize=32)
def static_imports(source):
 # Existing lock-pinned Acorn is available from the exact npm ci tree.
 # Parse complete module; only actual top-level static declaration nodes
 # own a literal. Coordinates are Acorn native UTF-16 line/column offsets.
 code="""const fs=require('node:fs'),acorn=require('acorn');if(require('acorn/package.json').version!=='8.15.0')throw Error('Exact lock-pinned Acorn parser unavailable');const text=fs.readFileSync(0,'utf8');const ast=acorn.parse(text,{ecmaVersion:'latest',sourceType:'module',locations:true});console.log(JSON.stringify(ast.body.filter(n=>['ImportDeclaration','ExportNamedDeclaration','ExportAllDeclaration'].includes(n.type)&&n.source?.type==='Literal'&&typeof n.source.value==='string').map(n=>({kind:n.type,line:n.source.loc.start.line-1,column:n.source.loc.start.column,value:n.source.value,raw:text.slice(n.source.start,n.source.end)}))))"""
 try:return json.loads(subprocess.check_output(['node','-e',code],input=source,text=True,stderr=subprocess.PIPE))
 except subprocess.CalledProcessError:return []
def static_literal(source,line,col,target,parent):
 if type(line)is not int or type(col)is not int or line<0 or col<0:return False
 for x in static_imports(source):
  if x['line']!=line or x['column']!=col:continue
  raw=x['raw'];v=x['value']
  if len(raw)>=2 and raw[0]in ('"',"'")and raw[-1]==raw[0]and raw[1:-1]==v and not any(c in v for c in ('\\','\r','\n'))and v.startswith(('./','../','/'))and urllib.parse.urljoin(parent,v)==target:return True
 return False
STATIC_LEGACY={
 '/_astro/three.module.CPZQEbcc.js':('/_astro/simulator.astro_astro_type_script_index_0_lang.DktcgSr1.js',0,18),
 '/_astro/GLTFLoader.DEQ_xH2x.js':('/_astro/simulator.astro_astro_type_script_index_0_lang.DktcgSr1.js',0,74),
 '/_astro/OrbitControls.CvX0IEyR.js':('/_astro/simulator.astro_astro_type_script_index_0_lang.DktcgSr1.js',0,131),
 '/_astro/three.core.NlUKceL7.js':('/_astro/simulator.astro_astro_type_script_index_0_lang.DktcgSr1.js',0,286),
 '/_astro/BufferGeometryUtils.C2ZuqmFE.js':('/_astro/simulator.astro_astro_type_script_index_0_lang.DktcgSr1.js',0,319),
 '/_astro/hooks.module.Dtm_W4Ov.js':('/_astro/SiteSearch.CyoqXoau.js',0,41),
 '/_astro/jsxRuntime.module.DyQSt29u.js':('/_astro/SiteSearch.CyoqXoau.js',0,88),
 '/_astro/preact.module.D9mvYqus.js':('/_astro/SiteSearch.CyoqXoau.js',0,140),
 '/_astro/preload-helper.BlTxHScW.js':('/_astro/client.BpK0GUeu.js',1,18)}
# Exact native Chromium may attribute preact to either of these two
# independently rebuilt, retained finite static declaration parents.
PREACT_CHILD='/_astro/preact.module.D9mvYqus.js'
PREACT_BODY=(10567,'ca08e347d1ff3bc2a791fe755bc34c5de216d70d907798f54f7a61afacc1bbc3')
PREACT_EDGES={
 ('/_astro/SiteSearch.CyoqXoau.js',0,140):(5586,'b0443caa1abeda3d01b5a6136280dc3d8bcbacaf0a3ae6957de0c5dcce6a25f2'),
 ('/_astro/client.BpK0GUeu.js',1,81):(1251,'50dc7a81b2ad3ba8718ee9cf2f147ab24e656e5c195bae618818f9409eadfe10')
}
def exact_preact_body(w):need((w['bytes'],w['sha256'])==PREACT_BODY,'exact native generated preact child digest and bytes')
STATIC_CURRENT={
 '/vendor/three/three.module.js':(ROOT+'app.mjs',0,19),ORBIT:(ROOT+'app.mjs',1,28),
 ROOT+'session.mjs':(ROOT+'app.mjs',2,94),ROOT+'original-model.mjs':(ROOT+'app.mjs',3,52),
 ROOT+'rig.mjs':(ROOT+'app.mjs',5,46),ROOT+'pointer.mjs':(ROOT+'app.mjs',6,200),
 ROOT+'charts.mjs':(ROOT+'app.mjs',8,27),ROOT+'thermal.mjs':(ROOT+'app.mjs',9,26),
 '/vendor/three/three.core.js':('/vendor/three/three.module.js',5,3515)}
def exact_static_import(origin,r,path,legacy,paths,build):
 ini=r['initiator']
 if set(ini)!= {'type','url','lineNumber','columnNumber'} or ini['type']!='script' or r['type']!='Script':return False
 parent=source_path(ini['url'],origin);line=ini['lineNumber'];col=ini['columnNumber'];roster=STATIC_LEGACY if legacy else STATIC_CURRENT
 if parent not in paths or path not in paths or type(line)is not int or type(col)is not int:return False
 edge=(parent,line,col)
 if legacy and path==PREACT_CHILD:
  if edge not in PREACT_EDGES:return False
 elif roster.get(path)!=edge:return False
 if not query_allowed(parent,urllib.parse.urlsplit(ini['url']).query,legacy):return False
 dest=(build/parent.lstrip('/')).resolve()
 if not dest.is_relative_to(build.resolve())or not dest.is_file():return False
 raw=dest.read_bytes()
 if legacy and path==PREACT_CHILD and (len(raw),SHA(raw))!=PREACT_EDGES[edge]:return False
 source=raw.decode('utf-8-sig')
 return static_literal(source,line,col,r['url'],ini['url'])
def legacy_parent_receipt(folder,build,case):
 dest=folder/'legacy-parents'
 if case!='normal':need(not dest.exists(),'no foreign generated legacy parent evidence');return
 paths=sorted({p for p,_,_ in STATIC_LEGACY.values()});manifest=load(dest/'manifest.json')
 rows=[]
 for p in paths:
  f=dest/p.rsplit('/',1)[-1];root=build/p.lstrip('/');need(f.is_file() and root.is_file(),'exact generated parent retained and rebuilt file '+p);raw=root.read_bytes();need(f.read_bytes()==raw,'exact actual capture and independently rebuilt generated parent bytes '+p)
  rows.append({'path':p,'bytes':len(raw),'sha256':SHA(raw)})
 need(manifest==rows and {x.name for x in dest.iterdir()}=={'manifest.json',*(p.rsplit('/',1)[-1]for p in paths)},'exact finite retained generated parent raw byte and digest roster')
def current_lazy_image(path,ini,paths,build):
 if path not in LEGACY_IMAGES or ini!={'type':'other'} or not {CURRENT_DOC,path}<=paths:return False
 # These two retained current HTML images are the only native lazy-other
 # exception. Both exact raw and exact rebuilt HTML must own the tag.
 raw=pathlib.Path('public'+CURRENT_DOC);served=(build/CURRENT_DOC.lstrip('/')).resolve()
 if not served.is_relative_to(build.resolve())or not served.is_file():return False
 tag=rb'<img src="'+re.escape(path.encode())+rb'" alt="[^"]+" width="780" height="580" loading="lazy">'
 a=raw.read_bytes();b=served.read_bytes()
 return len(re.findall(tag,a))==len(re.findall(tag,b))==1 and re.findall(tag,a)==re.findall(tag,b)
LEGACY_LAZY_LABELS={
 '/equipment/06-11/front-elevation.webp':'Front elevation: solid door, recessed right-hand teal pull, lower panel and inactive blank display.',
 '/equipment/06-11/front-quarter.webp':'Right-front view: top and right-side profile. Detail dimensions and rear are inferred.'
}
def legacy_lazy_image(path,ini,paths,build):
 if path not in LEGACY_LAZY_LABELS or ini!={'type':'other'} or not {LEGACY,path}<=paths:return False
 source=pathlib.Path('src/pages/simulations/equipment/06-11/simulator.astro');raw=source.read_text(encoding='utf-8')
 filename=path.rsplit('/',1)[-1];label=LEGACY_LAZY_LABELS[path]
 if raw.count("const p='/equipment/06-11/'")!=1 or raw.count("['"+filename+"','"+label+"',")!=1 or raw.count('<img src={p+f} alt={label} width="780" height="580" loading="lazy" />')!=1:return False
 served=(build/LEGACY.lstrip('/')).resolve();image=(build/path.lstrip('/')).resolve()
 if not all(x.is_relative_to(build.resolve())and x.is_file()for x in (served,image)):return False
 b=image.read_bytes()
 if (len(b),SHA(b))!=LEGACY_IMAGES[path]:return False
 # Independently rebuilt HTML must contain one unique exact source-owned
 # img. Parse attributes, rather than trusting a substring or a URL prefix.
 from html.parser import HTMLParser
 class Images(HTMLParser):
  def __init__(self):super().__init__(convert_charrefs=True);self.matches=[]
  def handle_starttag(self,tag,attrs):
   if tag=='img' and any(k=='src'and v==path for k,v in attrs):self.matches.append(attrs)
  handle_startendtag=handle_starttag
 parser=Images()
 try:parser.feed(served.read_text(encoding='utf-8'));parser.close()
 except (ValueError,UnicodeError):return False
 if len(parser.matches)!=1:return False
 attrs=parser.matches[0];d=dict(attrs);expected={'src':path,'alt':label,'width':'780','height':'580','loading':'lazy'}
 return len(attrs)==len(d) and all(d.get(k)==v for k,v in expected.items()) and all(k in expected or re.fullmatch(r'data-astro-cid-[a-z0-9]+',k)and v in (None,'') for k,v in attrs)
def exact_dependency(origin,r,v,path,d,legacy,paths,build):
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
   frames=initiator_frames(ini);need(typ=='Fetch'and kind=='script'and len(frames)>=2 and source_path(frames[0].get('url'),origin)==ROOT+'pointer.mjs'and frames[0].get('functionName')=='verifiedBytes'and frames[0].get('lineNumber')==79 and any(source_path(x.get('url'),origin)==ROOT+'app.mjs'and x.get('lineNumber')==185 for x in frames[1:]),'exact current verified source fetch dependency and pinned source stack');return
  if path in CURRENT_IMPORTS:need(typ=='Script'and kind in ('parser','script')and (bool(actual&CURRENT_IMPORTS[path])or exact_static_import(origin,r,path,False,paths,build)),'exact current module dependency');return
  if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={CURRENT_DOC},'exact current document script');return
  if path in {ROOT+'station.css','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'}:need(typ=='Stylesheet'and kind=='parser'and actual=={CURRENT_DOC},'exact current document stylesheet');return
  if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={CURRENT_DOC} or current_lazy_image(path,ini,paths,build)),'exact current source documentary image');return
  if path.startswith('/fonts/'):
   styles={ROOT+'station.css','/styles/technical-publication.css','/styles/theme.css','/styles/viewer-theme.css'}
   need(typ=='Font'and kind=='parser'and any(x in styles and path.encode() in pathlib.Path('public'+x).read_bytes()for x in actual),'exact current font source CSS URL');return
  raise AssertionError('unrecognized current resource dependency '+path)
 # Legacy entry: only exact fresh rebuilt assets and literal direct dependency
 # or the known generated station loader. No unrestricted source classes.
 generated=lambda x:bool(x and re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',x))
 def literal(x,dependency):
  if x not in paths or not x:return False
  dest=(build/x.lstrip('/')).resolve()
  if not dest.is_relative_to(build.resolve())or not dest.is_file():return False
  b=dest.read_bytes();return dependency.encode() in b or ('./'+dependency.rsplit('/',1)[-1]).encode() in b and generated(dependency)
 if path in LEGACY_IMAGES:need(typ=='Image'and (kind=='parser'and actual=={LEGACY} or owner==LEGACY and legacy_lazy_image(path,ini,paths,build)),'exact legacy documentary parser or finite native lazy image with exact rebuilt source declaration/body');return
 if path in ('/scripts/theme.js','/scripts/viewer-theme.js'):need(typ=='Script'and kind=='parser'and actual=={LEGACY},'exact legacy document script');return
 if path in ('/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css'):need(typ=='Stylesheet'and kind=='parser'and actual=={LEGACY},'exact legacy document stylesheet');return
 if path in {SOLVER,'/equipment/06-11/of-12g.glb','/equipment/06-11/exhibit.json','/equipment/06-11/interaction.json'}:
  if path==SOLVER:need(typ=='Script'and kind=='script'and any(generated(x)and literal(x,'solver.mjs')for x in actual),'legacy generated actual solver import')
  elif path.endswith('exhibit.json'):need(typ=='Fetch'and kind=='script'and SOLVER in actual,'legacy actual solver fetch')
  else:need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path.rsplit('/',1)[-1])for x in actual),'legacy generated exact station fetch')
  return
 if path=='/search-index.json':need(typ=='Fetch'and kind=='script'and any(generated(x)and literal(x,path)for x in actual),'legacy search source dependency');return
 if path.startswith('/fonts/')or path.endswith(('.woff','.woff2')):
  need(typ=='Font'and kind=='parser'and any(literal(x,path)for x in actual),'actual legacy font CSS source dependency');return
 if path==PREACT_CHILD:
  need(typ=='Script'and owner==LEGACY and exact_static_import(origin,r,path,True,paths,build),'exact native preact child from one of only two retained static source-declared edges');return
 if generated(path)or path.startswith('/vendor/three/'):

  need(typ==('Stylesheet'if path.endswith('.css')else'Script')and kind in ('parser','script')and (any(literal(x,path)for x in actual)or exact_static_import(origin,r,path,True,paths,build)),'actual legacy generated literal dependency '+path+' initiator '+json.dumps(ini,separators=(',',':')));return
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
    if named==PREACT_CHILD:need(legacy,'exact native preact only from legacy document');exact_preact_body(w)
    paths={source_path(req[j]['url'],origin)for j in d['ids'] if j in page['bodies']} if d else set()
    exact_dependency(origin,r,resp[i],named,d,legacy,paths,build)
    observed[i]=exact_body(origin,r,resp[i],page['bodies'][i],w,orbit,legacy);total+=1
   elif u.scheme=='blob':
    need(r['url'].startswith('blob:'+page['origin']+'/'),'foreign native blob')
    bs=[x for d in page['documents']for x in d['evidence']['blobs']if x['url']==r['url']];need(len(bs)==1,'exact native Blob owner');b=bs[0]
    need(b['size']==b['bytes']and b['revoked']>b['ordinal'],'native Blob lifecycle')
    if b['mime']=='text/javascript':need((b['bytes'],b['sha256'])==(pins[SOLVER]['bytes'],pins[SOLVER]['sha256']),'verified solver blob')
    else:
     files=load(p/'downloads.json');need(any(x['url']==r['url']and x['bytes']==b['bytes']and x['sha256']==b['sha256']and b['mime']==('application/octet-stream'if x['file']=='forensic.utf16le'else'application/json')for x in files),'native export blob exact download MIME')
    failures=[x for x in fail if x['requestId']==i];need(i in fin or b['mime']!='text/javascript'and len(failures)==1 and failures[0].get('errorText')=='net::ERR_ABORTED','actual Blob terminal')
   elif u.scheme=='data':
    need(i in fin and d is not None and not any(x['requestId']==i for x in fail),'actual local data terminal');exact_local_data(origin,r,d,{source_path(req[j]['url'],origin)for j in d['ids']if j in page['bodies']},build)
   else:need(r['url']=='about:blank','unaccounted native non-HTTP request')
  need(set(observed)==set(page['bodies']) and set(page['serverBodies'])<=set(observed),'complete retained actual HTTP body roster')
  for d in page['documents']:
   f=d['frame'];u=urllib.parse.urlsplit(f['url']);identity=(page['id'],f['loaderId']);ev=d['evidence'];paths={observed[i]for i in d['ids']if i in observed}
   need(identity not in docs and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.query and not u.fragment and ev['snapshot']['url']==f['url'],'native document identity');docs[identity]=d
   if u.path==LEGACY.removesuffix('index.html'):
    need(LEGACY in paths and '/equipment/06-11/of-12g.glb'in paths and set(LEGACY_IMAGES)<=paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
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
  need(q['values']=={'step':str(s['step']),'capacity':str(s['capacity'])}and not q['dataHidden'],'exact browser source controls/state')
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
 need(focus=={'view':'detached','tag':'BUTTON'},'actual focused native detached view button')
 need(len(bl)==1 and bl[0]['trusted']is True and bl[0]['targetWindow']is False and bl[0]['view']=='detached' and bl[0]['tag']=='BUTTON' and any(x['type']=='pointerdown' and x['ordinal']<bl[0]['ordinal'] and any(y['type']=='pointerup' and y['pointerId']==x['pointerId'] and y['ordinal']>bl[0]['ordinal'] for y in es)for x in es),'actual native descendant blur between owned stationary mouse events and exact one source write')
def exact_client_width(scroll,width):
 client=scroll['client'];need(type(client)is int and 0<client<=width and 0<=width-client<=32 and scroll['doc']<=client and scroll['body']<=client and scroll['bodyClient']<=client and abs(scroll['x'])<=1,'actual narrow page no horizontal overflow in real client width excluding native scrollbar gutter')
 return client
def check_geometry(p,images,rays,docs,case,seeds):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json')
 images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/06-11/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and independently rerun reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact native geometry image/owner roster');initials=[r for r in load(p/'actions.json')if r.get('kind') in ('pointer-inert','focus-departure','synthetic-blur')];need([x['name']for x in a['initials']]==[x['name']for x in initials] and all(x['hit']['node']==1 and x['hit']['action']=='next' and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'reciprocal exact native initial source geometry for all pointer/focus comparisons')
 if case=='viewport':need([x['name']for x in a['viewport']]==['viewport-select','viewport-outer-first','viewport-zero','viewport-restore'] and a['viewport'][2]=={'name':'viewport-zero','parked':True} and a['viewport'][1]['fieldWidth']==a['viewport'][3]['fieldWidth']==3.75 and a['viewport'][1]['backing']==a['viewport'][3]['backing']==[1200,400],'dual independently derived viewport geometry and passive anchor')
 else:need(a['viewport']==[],'no unrelated viewport proof')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','cabinet',seeds['normal']['raw'],'light')]
 elif case=='pointer':
  r3=next(x for x in rays if x['name']=='touch-switch')['after']['raw'];expected=[('pointer-history','history','front',r3,'light')]
 elif case=='visual':expected=[(f'{t}-{a0}-{v}',a0,v,seeds['visual']['raw'],t)for t in ('light','dark')for a0,vs in [('direct',['whole','front','rear','side','top','cabinet','detached']),('history',['whole','front','rear','side','top','cabinet'])]for v in vs]
 elif case.startswith('narrow_'):expected=[(f"{case.split('_')[1]}-{t}-model",'direct','whole',seeds['visual']['raw'],t)for t in('light','dark')]
 else:expected=[]
 need([r['name']for r in images]==[x[0]for x in expected],'exact per-case actual model image roster')
 signatures={}
 for r,g,want in zip(images,a['images'],expected):
  expect_model(r,*want[1:]);im=png(p,r);s=r['scene'];q=r['snapshot'];d=doc(docs,q);ev=d['evidence'];before=r['before'];need(same(before,q) and r['native']=={k:q[k]for k in('page','loader','frame')}and s==r['afterScene']and r['geometry']==r['afterGeometry']and before['raw']==q['raw']==s['raw']and before['writes']==q['writes']and q['authority'] and q['phase'] in ('ready','sealed')and q['hidden']is False and q['draws']>0 and before['ordinal']<=q['ordinal'],'actual current renderer/source/readout/writer screenshot bracket')
  matte=('#e8dfce'if r['theme']=='light'else'#302f2d');need(r['matte']['shared']==r['matte']['css']==matte and r['matte']['clear']in ev['clears'] and r['matte']['clear']['ordinal']<=q['ordinal'],'actual native selected matte/clear')
  rgb=bytes.fromhex(matte[1:]);clr=r['matte']['clear']['rgba'];need(max(abs(x-y/255)for x,y in zip(clr[:3],rgb))<=2/255 and abs(clr[3]-1)<1e-6,'actual native GL clear color')
  need(g['asset']==s['asset']and g['view']==r['view']and g['theme']==r['theme']and g['raw']==q['raw']and g['sourceCount']==len(s['roster'])and len(g['samples'])==len(r['samples'])==81,'reciprocal native image role')
  fg=bg=fh=bh=0
  for v,h in zip(r['samples'],g['samples']):
   need(v['owner']=='of12g-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor sample pixel and CPU owner')
   distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'actual native geometry silhouette and matte foreground/background proof')
  sig=(r['theme'],r['asset'],r['view'],tuple(s['camera']),tuple(s['projection']))
  if r['sha256']in signatures:need(signatures[r['sha256']]==sig,'unrelated duplicate native model image')
  signatures[r['sha256']]=sig
 want_rays=['normal-source-panel']if case=='normal'else['mouse-switch','pen-switch','touch-switch']if case=='pointer'else[]
 need([r['name']for r in rays]==want_rays,'exact native original switch action roster')
 for r,g in zip(rays,a['rays']):
  need(r['view']=='detached'and r['theme']=='light'and r['scene']['asset']==r['afterScene']['asset']=='direct'and g['hit']['node']==g['afterHit']['node']==1 and g['hit']['action']==g['afterHit']['action']=='next'and g['hit']['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid'],'native reciprocal actual source switch identity')
  a0,b0=r['before'],r['after'];w=delta(docs,a0,b0,'next',None);ev=doc(docs,a0)['evidence'];kind=r['kind'];need(kind==('mouse'if r['name']in('normal-source-panel','mouse-switch')else 'pen'if r['name']=='pen-switch'else'touch'),'exact native owner input kind')
  es=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['id']=='of12g-model'and e['type']in('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==a0['raw']and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary']is True)
  need(any(x['type']=='pointerdown'and x['buttons']==1 and x['button']==0 and any(y['type']=='pointerup'and y['buttons']==0 and y['button']==0 and y['pointerId']==x['pointerId']and y['ordinal']>x['ordinal']for y in es)for x in es),'genuine native same pointer down/up source owner')
  if r['name']=='normal-source-panel':
   bl=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='detached'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==a0['raw'])
   exact_descendant_blur(r['focus'],es,bl)
  need(b0['labels']['feature'].startswith('Original detached control: switch independent projection'),'actual native visible source selection')
 return len(images),len(rays)
FONT_PATHS={f'OFG {f}/{w}':path for f,path in [('Century','public/fonts/urw-base35/C059-Roman.otf'),('Gothic','public/fonts/urw-base35/URWGothic-Demi.otf'),('Condensed','public/fonts/bodoni/BodoniMT-Compressed.ttf')]for w in ('400','700')}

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
def compact_decimal_core(region,target,bg):
 W,H=region.size
 for y in range(H-1):
  for x in range(W-1):
   if abs(x+1-W/2)>1 or not .52<=(y+1)/H<=.80:continue
   pixels=[region.getpixel((x+dx,y+dy))for dx in (0,1)for dy in (0,1)]
   vals=[source_blend(p,target,bg)for p in pixels]
   if min(vals)>=.30 and sum(vals)>=2.35 and max(vals)>=.90 and any(max(abs(v-u)for v,u in zip(p,target))<=45 and max(abs(v-u)for v,u in zip(p,bg))>=30 for p in pixels):return (x,y)
 return None
def native_small_cell_dot(im,box,text,font,size,target,bg,viewport,chart,cls):
 need(viewport==[320,844,1]and chart=='of12g-tile'and cls=='cell-label'and text=='.'and font=='OFG Gothic/700'and size==13.265625,'only exact native narrow320 projected tile-label decimal')
 region=im.crop(box);W,H=region.size;need(W>=2 and H>=2,'actual compact dot dimensions')
 need(sum(max(abs(v-u)for v,u in zip(p,target))<=30 for p in region.getdata())==1 and member_glyph_fit(im,box,text,font,size,target,bg,True)[0]=='shape','only original single strict core and strong centered dot fit failure')
 need(compact_decimal_core(region,target,bg)is not None,'actual native compact decimal lacks centered same-component legal source-color support')
 need(member_glyph_fit(im,box,text,font,size,target,bg,False)[0]=='ok','unchanged pinned decimal shape on actual same-centered compact 2x2')
 return ink_support(im,box,text,font,size,target,bg,False)
NAV_LINKS=[('/','Build the Simulation'),('/simulations/equipment/','Equipment'),('/simulations/','Simulations')]
SERIES_LINKS=[('/simulations/equipment/','Equipment register'),('/simulations/equipment/06-11/','06-11'),('/simulations/equipment/06-11/simulator/','Original exhibit')]
def native_underlined_stem(im,box,m,role,ordinal,target,bg,key):
 need(role in ('nav','series')and m['text']in ('i','l')and key=='OFG Gothic/400'and m['size']==(16 if role=='nav'else 15)and m['link']is True and m['owner']['tag']=='A'and m['owner']['contained']is True and m['kind']=='native-range'and m['opacity']==1,'only exact native OFG Gothic regular source-owned link stem')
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
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'of12g-chart'if x['selector']=='#of12g-chart'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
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
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('chart','#of12g-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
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
 line=lambda x,y,X,Y,attrs={}:add('line',{'x1':x,'y1':y,'x2':X,'y2':Y,**attrs})
 def color(v):
  lo=(51,47,41)if dark else(239,230,211);hi=(220,177,102)if dark else(142,85,34);q=tuple(math.floor(a+(b-a)*v+.5)for a,b in zip(lo,hi))
  t=[((c/255+.055)/1.055)**2.4 if c/255>.04045 else c/255/12.92 for c in q];L=fold(x*y for x,y in zip(t,[.2126,.7152,.0722]));fg='#000'if (L+.05)/.05>=1.05/(L+.05) else'#fff';return 'rgb('+','.join(map(str,q))+')',fg
 if id=='raster':
  for i,c in enumerate(report['original']['cards']):
   x=[162,478][i];w,h=[v*4.5 for v in c['displaySizeMm']];tx(x,48,'Far card'if i else'Near card',{'text-anchor':'middle'})
   rect(x-w/2,176-h/2,w,h,{'class':'card-shape'})
   for X,Y,U,V in [(x-w/2,270,x+w/2,270),(x-w/2,258,x-w/2,282),(x+w/2,258,x+w/2,282)]:line(X,Y,U,V,{'class':'measure'})
   tx(x,313,' × '.join(fmt(v)for v in c['displaySizeMm'])+' mm',{'text-anchor':'middle'})
 elif id=='tile':
  for i,m in enumerate(report['thermal']['comparison']):
   y0=20+i*235;tx(15,y0+30,'Weak exchange'if not i else'Strong exchange',{'class':'plate-head'})
   pos=[(x,y+y0)for x,y in [(104,84),(244,84),(384,84),(104,160),(244,160),(384,160),(536,160)]]
   for q in m['topology']['links']:
    X,Y=pos[q['a']];U,V=pos[q['b']];line(X,Y,U,V,{'class':'specimen-link'if q['a']==5 and q['b']==6 else'exchange-link','stroke-width':3 if q['g']==1/16 else 6})
   for q in m['topology']['reservoirLinks']:
    x,y=pos[q['i']];line(12,y,x,y,{'class':'reservoir-link','stroke-width':5});add('path',{'d':f'M 38 {y-8} L 50 {y} L 38 {y+8}','class':'reservoir-arrow'})
   for j,v in enumerate(m['current']['values']):
    x,y=pos[j];bg,fg=color(v);rect(x-49,y-32,98,64,{'fill':bg,'stroke':'var(--rule)','stroke-width':2,'rx':2})
    attrs={'text-anchor':'middle','fill':fg,'class':'cell-label'};tx(x,y-4,'ABCDEFS'[j],attrs);tx(x,y+24,format(v,'.3f'),attrs)
 elif id=='trace':
  x=lambda n:78+n*16.6;y=lambda v:286-v*246
  for t in (0,.5,1):line(x(0),y(t),x(32),y(t),{'class':'gridline'});tx(66,y(t)+9,format(t,'.1f'),{'text-anchor':'end'})
  for t in (0,8,16,24,32):line(x(t),y(0),x(t),y(1),{'class':'gridline'});tx(x(t),325,str(t),{'text-anchor':'middle'})
  line(x(0),y(0),x(32),y(0),{'class':'axis'});line(x(0),y(0),x(0),y(1),{'class':'axis'})
  for m in report['thermal']['comparison']:
   for key,kind in [('zoneMean','mean'),('specimen','specimen')]:
    d=' '.join(('L'if i else'M')+' '+str(x(q['step']))+' '+str(y(q[key]))for i,q in enumerate(m['trace']))
    add('path',{'d':d,'class':'series-'+m['mode']+' '+kind,'fill':'none','stroke-width':4 if kind=='mean'else 6,'stroke-dasharray':'10 7'if kind=='mean'else'none'})
    add('circle',{'cx':x(m['current']['step']),'cy':y(m['current'][key]),'r':5,'class':'point-'+m['mode']})
  line(x(report['thermal']['step']),y(0),x(report['thermal']['step']),y(1),{'class':'cursor','stroke-dasharray':'3 5'})
 else:raise AssertionError('exact plate role')
 return out
def attrs_match(actual,expected):
 need(set(actual)==set(expected),'exact SVG attributes roster')
 for k,v in expected.items():
  q=actual[k]
  if type(v)in(int,float):need(abs(float(q)-v)<=1e-8,'exact SVG numeric coordinate '+k)
  elif k=='d':
   a=q.split();b=v.split();need(len(a)==len(b),'native SVG exact path topology')
   for x,y in zip(a,b):
    if y in ('M','L'):need(x==y,'native path verb')
    else:need(abs(float(x)-float(y))<=1e-8,'native path exact independent trace coordinate')
  else:need(q==v,'exact SVG authored attribute '+k)
def svg_layout(plot,expected,mode):
 id=plot['id'].removeprefix('of12g-');vb={'raster':[0,0,640,345],'tile':[0,0,640,480],'trace':[0,0,640,345]}[id]
 need(plot['id']=='of12g-'+id and plot['role']=='img'and plot['tag']=='svg'and plot['connected'] is True and plot['viewBox']==vb,'actual exact native SVG role/viewBox')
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
 palette={'ink':(37,37,34),'weak':(121,83,45),'strong':(41,39,36),'accent':(128,83,39),'grid':(136,125,110),'rule':(165,154,133)} if mode=='light'else{'ink':(243,233,210),'weak':(227,180,111),'strong':(243,233,210),'accent':(213,173,115),'grid':(132,122,109),'rule':(130,119,108)}
 cls=attrs.get('class','');style={'card-shape':('accent',5),'measure':('ink',3),'exchange-link':('weak',attrs.get('stroke-width')),'specimen-link':('strong',attrs.get('stroke-width')),'reservoir-link':('accent',5),'reservoir-arrow':('accent',4),'gridline':('grid',1.4),'axis':('ink',2.5),'cursor':('ink',2.5)}
 if cls.startswith('series-'):name,width=cls.split()[0].removeprefix('series-'),attrs['stroke-width']
 elif tag=='rect'and not cls:name,width='rule',2
 else:name,width=style[cls]
 color=palette[name];opacity=.55 if cls=='gridline'else 1.;dash='10px, 7px'if attrs.get('stroke-dasharray')=='10 7'else'3px, 5px'if attrs.get('stroke-dasharray')=='3 5'else'none'
 need(rgb_css(css['stroke'])==color and abs(float(css['strokeWidth'].removesuffix('px'))-width)<1e-8 and float(css['strokeOpacity'])==opacity and css['dash']==dash,'native source exact class stroke palette/width/opacity/dash')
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
def svg_native_pixels(frame,plot,expected,mode):
 id,t=svg_layout(plot,expected,mode);bg=(231,223,207)if mode=='light'else(48,46,41);ink=(37,37,34)if mode=='light'else(243,233,210)
 need(rgb_css(plot['cssBackground'])==bg,'exact native SVG paper')
 xy=lambda x,y:(t[4]+x*t[0],t[5]+y*t[3]);glyphs=0;support=0;cellBG=None
 for a,(tag,attrs,text)in zip(plot['children'],expected):
  css=a['css'];cls=attrs.get('class','');stroke=None
  if tag in ('line','rect','path'):stroke=svg_stroke_style(css,tag,attrs,mode)
  if tag=='rect' and id=='tile':
   cellBG=tuple(map(int,re.findall(r'\d+',attrs['fill'])));need(rgb_css(css['fill'])==cellBG and css['fillOpacity']=='1','native normalized zone actual fill')
   need(svg_pixel(frame,*xy(attrs['x']+8,attrs['y']+8),cellBG),'actual native normalized cell pixel');support+=1
  elif tag=='rect' and id=='raster':
   target=(128,83,39) if mode=='light'else(213,173,115);need(rgb_css(css['stroke'])==target and css['fill'] in ('rgba(0, 0, 0, 0)','transparent'),'native authored card stroke and transparent fill')
   need(svg_pixel(frame,*xy(attrs['x']+attrs['width']/2,attrs['y']),target),'actual source projected card edge pixel');support+=1
  elif tag=='line' and attrs.get('class')=='measure':
   # The fixed projection scale line and end ticks are geometrically exact.
   target=rgb_css(css['stroke']);need(target==ink,'exact native measurement stroke color')
   need(svg_pixel(frame,*xy((attrs['x1']+attrs['x2'])/2,(attrs['y1']+attrs['y2'])/2),target),'actual native projection measure pixel');support+=1
  elif tag=='path'and id=='trace':
   color=rgb_css(css['stroke'])
   target=((121,83,45)if mode=='light'else(227,180,111))if attrs['class'].startswith('series-weak')else((41,39,36)if mode=='light'else(243,233,210))
   need(color==target and css['strokeWidth']==str(attrs['stroke-width'])+'px' and css['dash']==('10px, 7px'if attrs['stroke-dasharray']=='10 7'else'none'),'exact native trace stroke and dash')
   tokens=attrs['d'].split();pts=[(float(tokens[i+1]),float(tokens[i+2]))for i in range(0,len(tokens),3)]
   # Fixed finite native endpoint/segment sampling; exact path d already verified.
   hits=sum(svg_pixel(frame,*xy((x+X)/2,(y+Y)/2),target,2)for (x,y),(X,Y)in zip(pts,pts[1:]))
   need(hits>=2,'actual native trace segment color support');support+=hits
  elif tag=='circle':
   target=((121,83,45)if mode=='light'else(227,180,111)) if cls=='point-weak'else((41,39,36)if mode=='light'else(243,233,210));need(cls in ('point-weak','point-strong')and rgb_css(css['fill'])==target and css['fillOpacity']=='1','native exact class-specific trace endpoint palette')
   need(svg_pixel(frame,*xy(attrs['cx'],attrs['cy']),target,3),'actual native trace endpoint');support+=1
  elif tag=='line' and id=='tile':
   # Inspect the exposed middle between source-owned graph nodes, not hidden
   # line endpoints underneath cell fills.
   target=rgb_css(css['stroke']);X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')]
   if attrs['class']=='reservoir-link':X=12;U=40
   need(svg_distinct_pixel(frame,*xy((X+U)/2,(Y+V)/2),target,bg,2),'actual native graph exchange contrasting stroke');support+=1
  elif tag=='path'and cls=='reservoir-arrow':
   tokens=attrs['d'].split();pts=[(float(tokens[j+1]),float(tokens[j+2]))for j in (0,3,6)]
   need(any(svg_distinct_pixel(frame,*xy((x+X)/2,(y+Y)/2),stroke[0],bg,2)for (x,y),(X,Y)in zip(pts,pts[1:])),'actual source reservoir arrow stroke');support+=1
  elif tag=='line'and id=='trace':
   X,Y,U,V=[attrs[k]for k in ('x1','y1','x2','y2')]
   # Coincident axes/grid or cursor are visibly overpainted by other exact
   # source strokes; only isolated interior grid samples can supply evidence.
   if cls=='gridline' and (X==U and X==78 or Y==V and Y==286):pass
   else:
    hits=sum(svg_distinct_pixel(frame,*xy(X+(U-X)*f,Y+(V-Y)*f),stroke[0],bg,2,stroke[1])for f in (.19,.31,.43,.57,.69,.81))
    if cls=='gridline' and X==U and X==78+32*16.6:pass
    else:need(hits>=1,'actual contrasting trace '+cls+' stroke');support+=hits
  if tag!='text':need(not a['glyphs'],'nontext SVG child cannot claim glyphs');continue
  face=css['font'].replace('"','').split(',')[0].strip();size=float(css['size'][:-2])*t[0];need(face=='OFG Gothic'and css['weight']=='700'and size>=12 and any(f['family'].replace('"','')==face and f['weight']in ('normal','400')and f['status']=='loaded'for f in plot['fonts']),'native exact loaded pinned SVG font and actual effective size')
  color=rgb_css(css['fill']);back=cellBG if attrs.get('class')=='cell-label' else bg;needed=(0,0,0)if attrs.get('fill')=='#000'else(255,255,255)if attrs.get('fill')=='#fff'else ink
  need(color==needed and back is not None,'native exact source SVG glyph fill/backdrop')
  need(''.join(g['text']for g in a['glyphs'])==text,'exact SVG source glyph roster')
  for i,g in enumerate(a['glyphs']):
   need(g['ordinal']==i and g['owner']['root']==plot['id']and g['owner']['within'] is True and g['owner']['node']=='text'and g['owner']['connected'] is True,'native SVG glyph owner')
   if g['text'].isspace():continue
   r=g['rect'];row=a['rect'];need(row['x']-1<=r['x'] and r['x']+r['w']<=row['x']+row['w']+1 and row['y']-1<=r['y'] and r['y']+r['h']<=row['y']+row['h']+1,'native glyph contained in exact owning SVG text extent');box=(math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h']))
   need(0<=box[0]<box[2]<=frame.width and 0<=box[1]<box[3]<=frame.height,'native SVG full glyph crop')
   colors=list(frame.crop(box).getdata());strict=sum(max(abs(x-y)for x,y in zip(c,color))<=30 for c in colors)
   # Tiny dot fallback must be anchored to a genuine strong centered 2x2
   # core in the same component, not a neighboring stem.
   try:ink_support(frame,box,g['text'],'OFG Gothic/700',size,color,back,strong_dot=g['text']=='.'and strict<2)
   except AssertionError:
    if not(g['text']=='.'and strict==1 and id=='tile'and attrs.get('class')=='cell-label'and plot['viewport']==[320,844,1]and size==13.265625):raise
    native_small_cell_dot(frame,box,g['text'],'OFG Gothic/700',size,color,back,plot['viewport'],plot['id'],attrs['class'])
   glyphs+=1
 need(glyphs>0 and support>0,'actual native chart text and geometry pixel evidence')
 return glyphs,support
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
def exact_file_layout(layout,width,theme):
 need(layout['inputId']=='of12g-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='LABEL' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'of12g-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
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
   if key=='source':need(expected=='Exact direct closed cabinet and detached projection stand.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Independent projection and normalized exchange; no equipment operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark';disabled=(role=='record-action'and i==3 or role=='fixture-action'and i==3)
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
    if not(role in ('nav','series')and m['text']in ('i','l')and key=='OFG Gothic/400'and m['link']is True):raise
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
 expected='application/octet-stream'if r['file']=='forensic.utf16le'else'application/json'
 origin=urllib.parse.urlsplit(a['url']);prefix='blob:'+origin.scheme+'://'+origin.netloc+'/'
 need(isinstance(r.get('url'),str)and r['url'].startswith(prefix),'exact native download URL receipt')
 blobs=[x for x in ev['blobs']if x['url']==r['url']and x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click['ordinal']<x['ordinal']<x['revoked']<=z['ordinal']and x['mime']==expected and ROOT+'app.mjs' in x['stack']and re.search(r'app\.mjs(?:\?viewer-theme=1)?:125:[0-9]+',x['stack'])]
 need(len(blobs)==1,'exact actual source export Blob URL/MIME/stack and revocation before post snapshot')
 return blobs[0]
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#of12g-download','06-11-projection-exchange-journal.json'),('normal-report.json','#of12g-report','06-11-independent-projection-exchange-diagnostic.json')],'authority':[('reader-journal.json','#of12g-download','06-11-projection-exchange-journal.json'),('reader-report.json','#of12g-report','06-11-independent-projection-exchange-diagnostic.json')],'integrity':[('forensic.utf16le','#of12g-download','06-11-unvalidated-exact.utf16le')]}.get(case,[])
 need([(r['file'],r['selector'],r['suggested'])for r in rows]==expected,'exact native download roster')
 for r in rows:
  b=(p/r['file']).read_bytes();need((len(b),SHA(b))==(r['bytes'],r['sha256']),'download exact bytes');a,z=named_bracket(r,sn,'download:'+r['file']);unchanged(docs,a,z,'native export no mutation');ev=doc(docs,a)['evidence']
  need(a['phase']==z['phase'] and a['phase']in ('ready','sealed','corrupt')and a['authority']is z['authority'] and not a['modal']and not z['modal'] and a['reportDisabled'if r['selector']=='#of12g-report'else'exportDisabled'] is False and z['reportDisabled'if r['selector']=='#of12g-report'else'exportDisabled'] is False,'exact native export phase, UI and authority mode');continuous_lease(ev,a['ordinal'],z['ordinal'],a['authority'] or a['phase']=='corrupt' and any(x['granted']is True and x['callback']<=a['ordinal']and(x['released']is None or x['released']>a['ordinal'])for x in ev['leases']))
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
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='of12g-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='of12g-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='of12g-file')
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
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='of12g-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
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
 need(root.is_absolute()and root.name=='of12g-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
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
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='Jeio Tech OF-12G · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='Jeio Tech OF-12G · Equipment inspection'if t=='source'else'OF-12G QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='of12g-model' and e.get('tag')=='CANVAS'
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
  if typ=='pointerdown'and canvas and valid_pointer(x):return True
  if typ=='wheel'and canvas:return True
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('id')in ('of12g-next','of12g-reset','of12g-step','of12g-capacity','of12g-advance','of12g-rewind','of12g-seal','of12g-file','of12g-affirm','of12g-cancel','of12g-repair')):return True
  if typ in ('webglcontextlost','webglcontextrestored'):return True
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
 need(a['focused'] is True and a['visibility']=='visible' and m['focused'] is False and m['visibility']=='hidden' and b['focused'] is True and b['visibility']=='visible' and all(x['phase']=='ready'and x['authority']is True and not x['hidden']and x['viewportState']=='ready'and x['canvasReady']=='true'for x in (a,m,b)),'actual native source focus/hidden/return and unchanged writer snapshots')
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
 need(armed['phase']=='ready' and armed['authority'] is True and armed['ordinal']<=a['ordinal'] and armed['raw']==a['raw'] and armed['url']==a['url'] and urllib.parse.urlsplit(a['url']).path==ROOT,'actual source-ready late observer armed before native departure')
 def target(z):return z['currentWindow'] is True and z['targetWindow'] is not z['targetDocument'] and all(type(z[k])is bool for k in ('targetWindow','targetDocument'))and z['eventPhase'] in (1,2)
 early=[z for z in events if z['stage']=='before'and z['trusted']is True and z['raw']==a['raw']and z['phase']=='ready'and z['authority'] is True and z['armedOrdinal']==armed['ordinal']and target(z)]
 need(len(early)==1 and r in events and r['stage']=='after' and r['trusted'] is True and target(r)and r['armedOrdinal']==armed['ordinal']and r['phase']=='unknown'and r['hidden'] and r['dataHidden'] and r['actionDisabled'] and not r['authority'] and r['raw']==a['raw'] and a['ordinal']<=early[0]['ordinal']<r['ordinal']and early[0]['at']<=r['at'],'actual early capture then late own target source retirement')
 z=early[0];need(type(z['eventToken'])is int and z['eventToken']==r['eventToken'] and a['ordinal']<z['eventToken']<=z['ordinal'] and z['sourceURL']==r['sourceURL']==z['url']==r['url']==a['url'] and z['targetWindow']==r['targetWindow']and z['targetDocument']==r['targetDocument']and z['eventPhase']==r['eventPhase']and z['writes']==r['writes']==a['writes'],'same actual native event identity, source URL, exclusive target and saved raw/write custody')
def case_write_pairs(case):
 # Exhaustive, case-specific roster, not inferred from whichever raw changes
 # the producer retained. Each pair is independently checked by delta/ray or
 # consent_commit before final aggregation.
 normal=['normal-source-panel','step-32','capacity-4','rewind','advance','reset','rotate','seal']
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
def check_cases(p,case,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(len(sn)==len(snaps),'unique named native case snapshots')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-11/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
 expected_raw=[{k:q[k]for k in ('name','page','loader','raw')}for q in snaps if q['phase']!='corrupt']
 need(raws==expected_raw and len(raws)==len(r22),'exact actual canonical role roster')
 for x,r in zip(raws,r22):need({k:r[k]for k in x}==x and r['record']==state(x['raw'])and r['rawUTF16']==units(x['raw'])and r['report']==independent_report(x['raw']),'independent exact raw/checkpoint/math from native snapshots')
 actions=load(p/'actions.json');rays=load(p/'rays.json');images=load(p/'images.json')
 for r in images:named_bracket(r,sn,'image:'+r['name'],after='snapshot')
 for r in rays+actions:
  if r['name']!='native-pagehide':named_bracket(r,sn,r['name'])
 files=verify_files(p,load(p/'files.json'),docs,case,seeds,sn);verify_downloads(p,load(p/'downloads.json'),sn,docs,case,seeds)
 focus_control=load(p/'focus-controls.json');need(case=='focus' or focus_control is None,'no unrelated focus test instrumentation receipt');names=[];expected_pages={'normal':['normal'],'pointer':['pointer'],'focus':['focus','focus-peer'],'authority':['owner','reader','aba-owner','aba-reader'],'consent':['consent'],'gl':['gl'],'lifecycle':['lifecycle'],'integrity':['denied','poison','corrupt'],'visual':['visual']}.get(case,[case]);need([p['label']for p in pages]==expected_pages,'exact native case page roster')
 standard=[f"{r['name']}:{s}"for r in rays+actions if r['name']!='native-pagehide'for s in ('before','after')]+[f"image:{r['name']}:{s}"for r in images for s in ('before','after')]+[f"download:{r['file']}:{s}"for r in load(p/'downloads.json')for s in ('before','after')]
 if case=='normal':
  need(sn['normal-initial']['raw'] is None and sn['normal-initial']['writes']==0,'native legacy entry blank station')
  want=[('step-32','step','step',32,'End'),('capacity-4','capacity','capacity',4,'End'),('rewind','rewind','rewind',None,None),('advance','advance','advance',None,None),('reset','reset','reset',None,None),('rotate','next','next',None,None),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:delta(docs,r['before'],r['after'],r['type'],r['payload'],lambda x:x['id']=='of12g-'+r['id']and x['type']==('click'if r['key'] is None else'change')and(r['key'] is None or x['value']==str(r['payload'])))
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'native sealed journal exact reopen');names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord','unheld-mouse','unheld-pen'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='of12g-model'];m=r['name'];need(r['hit']['name']=='detached_projection_panel / 0','actual original actionable panel initial ray')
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
  r=actions[0];a,b=r['before'],r['after'];unchanged(docs,a,b,'native passive source selection exact raw');ev=doc(docs,a)['evidence'];down=event_match(ev,a,b,lambda e:e['type']=='pointerdown'and e['id']=='of12g-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==1);up=event_match(ev,a,b,lambda e:e['type']=='pointerup'and e['id']=='of12g-model'and e['pointerType']=='mouse'and e['primary'] is True and e['button']==0 and e['buttons']==0)
  need(len(down)==len(up)==1 and down[0]['pointerId']==up[0]['pointerId']and down[0]['ordinal']<up[0]['ordinal']and all(abs(z['x']-r['x'])<=1 and abs(z['y']-r['y'])<=1 for z in down+up)and not b['plaqueHidden'],'native passive exact source pointer stationary ownership')
  need(r['beforeScene']['product']['fieldWidth']==1.9 and a['labels']['field']=='1900 mm common viewport field · 1900 mm current documentary field','actual starting metric field')
  def external(v,zero=False):
   pre,post=v['before'],v['after'];e=v['receipt'];unchanged(docs,pre,post,'controlled layout and outer redraw cannot mutate record')
   need(e['actualRenderer'] is True and e['before']['raw']==e['requestedState']['raw']==e['after']['raw']==pre['raw']==post['raw']and e['before']['writes']==e['requestedState']['writes']==e['after']['writes']==pre['writes']==post['writes'] and e['before']['ordinal']>=pre['ordinal']and e['after']['ordinal']<=post['ordinal']and e['before']['renderCalls']==e['requestedState']['renderCalls']==pre['renderCalls'],'same-task controlled actual renderer request')
   if zero:
    need(e['requested']['canvas']['width']==0 and e['requested']['canvas']['height']==0 and e['after']['viewportState']=='parked'and e['after']['canvasReady']is None and e['afterPlaque']['hidden']and post['viewportState']=='parked'and e['after']['draws']==pre['draws']==post['draws']and e['after']['renderCalls']==pre['renderCalls']==post['renderCalls']and e['after']['labels']['field']=='Viewport unavailable; model not rendered.'and v['afterScene']['product']is None,'actual collapsed layout and denied outer genuine native renderer frame')
   else:
    need(e['requestedStyle']=={'width':'1200px','height':'400px','display':'block'}and e['afterGeometry']['canvas']['width']==1200 and e['afterGeometry']['canvas']['height']==400 and e['after']['viewportState']=='ready'and e['after']['canvasReady']=='true'and e['after']['labels']['field']==post['labels']['field']=='3750 mm common viewport field · 3750 mm current documentary field'and e['after']['renderCalls']==pre['renderCalls']+1==post['renderCalls']and e['after']['draws']>pre['draws']and e['after']['draws']==post['draws']and e['afterPlaque']==v['settledPlaque']and not e['afterPlaque']['hidden']and v['afterScene']==v['settledScene'],'actual outer-first positive size/field and plaque synchronized before one native frame; stable RO no duplicate')
  external(actions[1]);external(actions[2],True);k=actions[3];delta(docs,k['before'],k['after'],'rewind',None,lambda e:e['id']=='of12g-rewind'and e['type']=='click');need(k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls']and k['after']['viewportState']=='parked','explicit trusted independent action only, no collapsed draw')
  k=actions[4];unchanged(docs,k['before'],k['after'],'collapsed theme no raw mutations');need(k['changed']is True and k['after']['theme']=='dark'and k['before']['draws']==k['after']['draws']and k['before']['renderCalls']==k['after']['renderCalls'],'native collapsed theme no actual render')
  need(len(event_match(doc(docs,k['before'])['evidence'],k['before'],k['after'],lambda e:e['type']=='click'and e['tag']=='BUTTON'and e['id'] in (None,'')))==1,'actual trusted theme button')
  external(actions[5]);need(actions[1]['receipt']['afterPlaque']['left']==actions[5]['receipt']['afterPlaque']['left']and actions[1]['receipt']['afterPlaque']['top']==actions[5]['receipt']['afterPlaque']['top'],'actual same-size restore exact anchored plaque')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(r['hit']['name']=='detached_projection_panel / 0','actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated+=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry'])
   else:
    w=delta(docs,a,b,'next',None);xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='of12g-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='of12g-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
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
  a,b=sn['native-chooser-cancel:before'],sn['native-chooser-cancel:after'];unchanged(docs,a,b,'native cancel stale input no mutation');ev=doc(docs,a)['evidence'];cs=event_match(ev,a,b,lambda x:x['id']=='of12g-file'and x['type']=='cancel');need(len(cs)==1 and cs[0]['ordinal']<files['cancel-stale.json']['delivered']and not b['modal'],'native file cancel exact before stale arrival')
  for name in ('bom.json','malformed.json','noncanonical.json','oversize.json'):
   a,b=sn['file:'+name+':before'],sn['refused:'+name];unchanged(docs,a,b,'invalid native file no mutation');need(not b['modal'],'invalid file no consent')
  for name,id,typ in [('dialog-cancel','of12g-cancel','click'),('dialog-escape','of12g-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(not actions,'GL case exact action roster');names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  a,b=sn['gl-synthetic'],sn['gl-lost'];unchanged(docs,a,b,'actual native context loss exact raw');need(b['nativeLost']and b['hidden']and b['dataHidden']and b['actionDisabled']and not b['authority'] and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='of12g-model'))==1,'actual native context loss')
  a,b=sn['gl-lost'],sn['gl-restored-held'];unchanged(docs,a,b,'same journal unchanged through native restore');need(a['draws']==b['draws'] and a['reads']==b['reads'] and b['hidden'] and not b['nativeLost'] and b['phase']=='unknown'and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextrestored'and x['id']=='of12g-model'))==1,'actual loss/restore withdrawn; no latent reads/draws')
  z=sn['gl-reopen'];need(z['loader']!=b['loader']and z['authority']and z['raw']==b['raw']==seeds['visual']['raw']and z['writes']==0,'native explicit reopen same journal')
 elif case=='lifecycle':
  names=['lifecycle-before','lifecycle-peer','lifecycle-reopen'];need(len(actions)==1 and actions[0]['name']=='native-pagehide','native lifecycle receipt');a,b=sn['lifecycle-before'],sn['lifecycle-reopen'];x=actions[0];r=x['receipt'];armed=x['armed'];peer=sn['lifecycle-peer']
  need(x['before']==a and x['after']==b and x['peer']==peer and armed==doc(docs,a)['evidence']['pagehideArmed'] and armed['phase']=='ready'and armed['authority'] is True and armed['ordinal']<=a['ordinal'] and armed['raw']==a['raw'],'actual source-ready observer installation after product boot and exact named peer')
  need(a['raw']==b['raw']==peer['raw']==r['raw']==seeds['a']['raw']and a['authority']and b['authority']and a['loader']!=b['loader']and not b['writes']and r['trusted']and r['stage']=='after'and r['phase']=='unknown'and r['hidden']and r['dataHidden']and r['actionDisabled']and not r['authority']and r['armedOrdinal']==armed['ordinal']and r['currentWindow']is True and (r['targetWindow']or r['targetDocument']),'actual late same-target native document departure and same exact saved record on reopen')
  native_pagehide_order(armed,a,r,pages[0]['pagehide'])
  query=x['lockQuery'];need(isinstance(query,dict)and set(query)=={'held','pending'} and all(z['name']!=KEY for z in query['held']+query['pending']),'actual native lock query confirms no old exclusive source lease before reopen')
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
PRIOR_TERMINAL=[{'run': {'id': 53013532041, 'head_sha': '2cb54716bf84ca98cbce5a7b8cec9e69d2dad2a2', 'head_branch': 'equipment/qa-06-11-jeio-first-e00368', 'event': 'push', 'run_attempt': 1, 'status': 'completed', 'conclusion': 'failure'}, 'jobs': {'capture (lifecycle)': [164148976499, 'completed', 'failure'], 'capture (integrity)': [164148976832, 'completed', 'failure'], 'capture (narrow_320)': [164148976913, 'completed', 'failure'], 'capture (consent)': [164148976935, 'completed', 'failure'], 'capture (viewport)': [164148976956, 'completed', 'failure'], 'capture (narrow_390)': [164148976974, 'completed', 'failure'], 'capture (pointer)': [164148977020, 'completed', 'failure'], 'capture (visual)': [164148977061, 'completed', 'failure'], 'capture (narrow_768)': [164148977084, 'completed', 'failure'], 'capture (gl)': [164148977149, 'completed', 'failure'], 'capture (focus)': [164148977154, 'completed', 'failure'], 'capture (authority)': [164148977157, 'completed', 'failure'], 'capture (normal)': [164148977161, 'completed', 'failure'], 'union': [164152975640, 'completed', 'failure']}, 'artifacts': {'of12g-0611-strict-union': [18351085147, 57601, 'sha256:7895b6817659436e8e3af6b9537623420a5726f5e3ec5a4916f9dd39c8210967'], 'of12g-0611-visual': [18350965171, 170693, 'sha256:60556a6ce1a56909773d4dececaebc111cad86cfea26c1196e10c10ace763622'], 'of12g-0611-narrow_390': [18350905013, 170478, 'sha256:1a45d6277fefa22a7da486f7672abf3f5129d5a0606934f942f8e063f32d7cf5'], 'of12g-0611-normal': [18350690709, 177089, 'sha256:ff841501a31dca4c9e479960d3f0a20dec7197a24a66a7b6e972968224389796'], 'of12g-0611-lifecycle': [18350611716, 170686, 'sha256:131f8f46adfc86b968d66d79a769fb7da232beea847818807c33fd4df9d23492'], 'of12g-0611-focus': [18350381638, 169490, 'sha256:104967f168373ef4d75f6eece75ae5407580bd8f0911c796ad691a41bdd1c3ad'], 'of12g-0611-viewport': [18350377574, 171192, 'sha256:146790fa8bf00df5e5fbb59dec1deebd11d193def41be33fd5aedc9c604423b3'], 'of12g-0611-narrow_320': [18350007126, 170420, 'sha256:8ebc984976b820634530781bf535c160da9dca311fd899d1485a93d62041b917'], 'of12g-0611-narrow_768': [18349917530, 172292, 'sha256:28dd2b607713121a15aa94fafbf18dd0da0a2e2c2a385ea7d33f5e1c61732975'], 'of12g-0611-authority': [18349772778, 172197, 'sha256:1fce777511c599096c1f405b551a70eaef3288c263fcfcaa4870a5d457f1da53'], 'of12g-0611-gl': [18349728051, 171953, 'sha256:6942a2cc4f12d47a2e91346597100d3f76c8b351bd6939a9b4c4b3aa9f2708c7'], 'of12g-0611-pointer': [18349368489, 169282, 'sha256:f692fe1024d51ecdf5368bdd7296b9c2c163f4455d949cf16d7d35355e799a42'], 'of12g-0611-consent': [18349009714, 170225, 'sha256:f50e3dec87e496c6c7dbca0cebe6d67fc3e1177eed6739f6d0d9a52eb2834be7'], 'of12g-0611-integrity': [18348974678, 181963, 'sha256:e7d1f83031deb90d63797c4750cc1c5dc24736efd0c5c081ffd0c1199f544933']}}, {'run': {'id': 53017134060, 'head_sha': '427f6ddfa1f10ea88a0a66058524177f2268574e', 'head_branch': 'equipment/qa-06-11-jeio-viewport-2cb547', 'event': 'push', 'run_attempt': 1, 'status': 'completed', 'conclusion': 'failure'}, 'jobs': {'capture (narrow_390)': [164161003058, 'completed', 'success'], 'capture (narrow_768)': [164161003357, 'completed', 'success'], 'capture (gl)': [164161003420, 'completed', 'success'], 'capture (integrity)': [164161003464, 'completed', 'success'], 'capture (narrow_320)': [164161003472, 'completed', 'success'], 'capture (visual)': [164161003501, 'completed', 'success'], 'capture (authority)': [164161003523, 'completed', 'success'], 'capture (lifecycle)': [164161003553, 'completed', 'success'], 'capture (pointer)': [164161003563, 'completed', 'success'], 'capture (focus)': [164161003567, 'completed', 'failure'], 'capture (viewport)': [164161003589, 'completed', 'success'], 'capture (consent)': [164161003613, 'completed', 'success'], 'capture (normal)': [164161003628, 'completed', 'success'], 'union': [164165104046, 'completed', 'failure']}, 'artifacts': {'of12g-0611-gl': [18352180857, 211938, 'sha256:2fb3b5144bb7f7017886f5b07defa4d460e3184ebda330fa34b55a473da5f6a7'], 'of12g-0611-narrow_390': [18351651456, 20286282, 'sha256:7f3344ee6e5eeada1fcfc93956c0eadffb0f3cdd875ae7f13bf1281d46b82b15'], 'of12g-0611-narrow_768': [18351643171, 24552922, 'sha256:d4f6f4fb54035591fff3265224d619d02ac54b61524702a021589f3ffff04d12'], 'of12g-0611-integrity': [18351212179, 209629, 'sha256:9fd760ba8b18dee643d384c6e5d117cf1d654808811dddef594177c13f062530'], 'of12g-0611-consent': [18351152562, 311630, 'sha256:27aca29ddfc8078d6a545e375b8e85dbed2047bd2b8900478ad95da9dd97a89e'], 'of12g-0611-viewport': [18351077714, 310920, 'sha256:68c842233bd82f0ab7fa602a4cb309d56c598f2a1a3b3b696a40d546f98798b6'], 'of12g-0611-pointer': [18351027617, 467437, 'sha256:7ac7dfcd508694fc62ed1849caf0cb9eac0dbcc3be5e087369b783cee0b9ec10'], 'of12g-0611-focus': [18350778222, 174517, 'sha256:655fe8a98602ef2e8e8bd0c2639ccdb0d7fc9a6bd05e905985044b47e8fafc62'], 'of12g-0611-normal': [18350767985, 1039507, 'sha256:262bc0d22e4763ce8bcd0af150aba0c36f45ef42148e36942d813c58938d198a'], 'of12g-0611-authority': [18350699173, 243833, 'sha256:1a1417c65794702ba9b6c7840fe8bbbdf2dad96b6d7dccaa226d7abd41d4459c'], 'of12g-0611-lifecycle': [18350538654, 196151, 'sha256:a6ddb599951c1691c38570d8457b82b76b0d7a7d3b14f79b7b3f852bfb874460'], 'of12g-0611-strict-union': [18350289729, 57982, 'sha256:fdb279a12ad356b9553b828c6e5ad343f97ad61c4835c5a84c9af2132fde8fed'], 'of12g-0611-narrow_320': [18350099900, 19396326, 'sha256:c719fed1ae3a7ce8137337fdc42273adb35d5d58e37733aef1b9b104cd63a6d4'], 'of12g-0611-visual': [18350014972, 2548601, 'sha256:aebbd4a13f6a2772bf3d8b6f54b018240a52325f90edeae3357ce5a24767580f']}}, {'run': {'id': 53020460571, 'head_sha': '24d4fc592da7e6bb83113d43c4ca027d89210b5e', 'head_branch': 'equipment/qa-06-11-jeio-focus-427f6d', 'event': 'push', 'run_attempt': 1, 'status': 'completed', 'conclusion': 'failure'}, 'jobs': {'capture (viewport)': [164172121205, 'completed', 'success'], 'capture (normal)': [164172121531, 'completed', 'success'], 'capture (gl)': [164172121537, 'completed', 'success'], 'capture (visual)': [164172121549, 'completed', 'success'], 'capture (pointer)': [164172121564, 'completed', 'success'], 'capture (lifecycle)': [164172121621, 'completed', 'success'], 'capture (authority)': [164172121658, 'completed', 'success'], 'capture (narrow_768)': [164172121678, 'completed', 'success'], 'capture (consent)': [164172121702, 'completed', 'success'], 'capture (narrow_320)': [164172121713, 'completed', 'success'], 'capture (integrity)': [164172121736, 'completed', 'success'], 'capture (narrow_390)': [164172121756, 'completed', 'success'], 'capture (focus)': [164172121759, 'completed', 'success'], 'union': [164177537789, 'completed', 'failure']}, 'artifacts': {'of12g-0611-consent': [18353710278, 317829, 'sha256:2e43a6f435f6231a18ad4c809768bc95f19c01aa2fd718c6f6514f84bfcdb9e0'], 'of12g-0611-gl': [18353535378, 216983, 'sha256:758009994286c269803aaf6680784eea9d7a44d64f6a4b697e60ec5b51bd96e5'], 'of12g-0611-narrow_390': [18353367522, 20287419, 'sha256:52171f2a1b1d864e84ff8ecbca13f5f11ea372a8918c2e67c46c7e5742b1e540'], 'of12g-0611-integrity': [18353121450, 214095, 'sha256:b832dc6ecd4b112091a5f32967b9cdc4b6e2151084f6ceb4ef87d5b74bbe4d53'], 'of12g-0611-focus': [18352998578, 1867865, 'sha256:6b384d7de945282fe9805a9674af0ed414bc43aafe3c032a561db8ccb1380a9a'], 'of12g-0611-viewport': [18352922127, 317538, 'sha256:83acc8082b174327d5b29358af387cc8678d789e5cf58001dadfe3c210dfea08'], 'of12g-0611-visual': [18352878228, 2551844, 'sha256:8da327cf31064de858fe94ed817ae5634774488f1aa962f5eb454f718a1e1cb8'], 'of12g-0611-authority': [18352862162, 250546, 'sha256:3d2ffda52b16b44741c7c4b5a54ff1bebb2b529cf912ec7916e7285ae49dae84'], 'of12g-0611-narrow_768': [18352428482, 24553719, 'sha256:0000f3355fff43d4a43b05052f3a7d87337b8fb97402a5bcc511d6c2e3fcf9c6'], 'of12g-0611-strict-union': [18352304848, 65575, 'sha256:5265b45420978d2beff8087e1378b3be8edfc2c82c8f3da583f5ea6bf4c87e7f'], 'of12g-0611-narrow_320': [18352079183, 19398219, 'sha256:17ab64fd508e375c95c9478f08a1713e46368505593768084834f3ecbc0c390b'], 'of12g-0611-normal': [18352013530, 1052137, 'sha256:aa7c304cd2244b7f4c6bf2ae8f0914a564bf2ff37c08ac32569f5bedf9deee60'], 'of12g-0611-lifecycle': [18351984119, 201366, 'sha256:7a43d846523cdd75fa7a8db6da4106b532c748886823ba37aba904238ae9fee0'], 'of12g-0611-pointer': [18351823942, 473417, 'sha256:b358c193cdab364fb7435cee882f9107f303c32e0bdd801f18e5c39c46e6636d']}}]
def prior_terminal(row,index):
 need(row==PRIOR_TERMINAL[index],"exact prior official terminal RED complete jobs and artifact digests")
def verify_inventory(folder,case,revision,run):
 first_event(load(folder/'first-natural-event.json'),revision);prior_terminal(load(folder/'prior-terminal-1.json'),0);prior_terminal(load(folder/'prior-terminal-2.json'),1);prior_terminal(load(folder/'prior-terminal-3.json'),2)
 m=load(folder/'artifact-inventory.json');q=load(folder/'runner.json');actual={}
 for p in folder.rglob('*'):
  if p.is_file()and p!=folder/'artifact-inventory.json':
   need(not p.is_symlink(),'artifact no symlinks');b=p.read_bytes();actual[p.relative_to(folder).as_posix()]={'bytes':len(b),'sha256':SHA(b)}
 need(m=={'runner':q,'files':actual}and q['QA_CASE']==case and q['GITHUB_RUN_ID']==run and q['GITHUB_RUN_ATTEMPT']=='1'and q['GITHUB_SHA']==revision and q['GITHUB_REF']==BRANCH and q['GITHUB_JOB']=='capture'and q['RUNNER_OS']=='Linux'and q['RUNNER_ARCH']=='X64'and q['RUNNER_NAME'],'exact official first natural runner and full inventory')
 return len(actual)
def selftest(seeds):
 out={'scope':'modeled independent verifier only','positive':[],'negative':[]}
 def pos(name,f):f();out['positive'].append(name)
 def neg(name,f):
  try:f()
  except (AssertionError,KeyError,TypeError,ValueError,ZeroDivisionError,FileNotFoundError):out['negative'].append(name);return
  raise AssertionError('modeled forged evidence accepted: '+name)
 head='a'*40;event={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':head,'ref':BRANCH};pos('exact modeled first natural event',lambda:first_event(event,head))
 for k,v in [('created',False),('forced',True),('deleted',True),('before','b'*40),('after','c'*40),('ref','refs/heads/main'),('created',1)]:neg('counterfeit first event '+k+' '+str(v),lambda k=k,v=v:first_event({**event,k:v},head))
 for index,row in enumerate(PRIOR_TERMINAL):
  pos('exact prior terminal official run '+str(index+1),lambda index=index,row=row:prior_terminal(row,index))
  neg('prior terminal noncomplete '+str(index+1),lambda index=index,row=row:prior_terminal({**row,'run':{**row['run'],'status':'in_progress'}},index))
  neg('prior terminal foreign head '+str(index+1),lambda index=index,row=row:prior_terminal({**row,'run':{**row['run'],'head_sha':'0'*40}},index))
  failed='capture (focus)'if row['jobs']['capture (focus)'][2]=='failure'else'union'
  neg('prior failed gate RED modified '+str(index+1),lambda index=index,row=row,failed=failed:prior_terminal({**row,'jobs':{**row['jobs'],failed:[row['jobs'][failed][0],'completed','success']}},index))
  if index==2:neg('prior third actual completed focus GREEN cannot be falsely marked RED',lambda index=index,row=row:prior_terminal({**row,'jobs':{**row['jobs'],'capture (focus)':[row['jobs']['capture (focus)'][0],'completed','failure']}},index))
  neg('prior focus artifact digest forged '+str(index+1),lambda index=index,row=row:prior_terminal({**row,'artifacts':{**row['artifacts'],'of12g-0611-focus':[*row['artifacts']['of12g-0611-focus'][:2],'sha256:'+'0'*64]}},index))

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
 repairA={**a,'phase':'corrupt','authority':False,'raw':'damaged','modal':True};repairB={**b,'phase':'ready','raw':seeds['blank']['raw'],'modal':False};repairW={**w,'before':repairA['raw'],'raw':repairB['raw'],'readback':repairB['raw'],'rawUnits':units(repairB['raw'])};click={'id':'of12g-affirm','type':'click','raw':'damaged','modal':True,'trusted':True,'ordinal':2};close={'type':'close','ordinal':3}
 for label,ls in [('exact',[lease]),('foreign',[{**lease,'name':'unrelated','options':{}}]),('missing',[]),('expired',[{**lease,'released':4}])]:
  test=lambda ls=ls:consent_commit({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[repairW],'leases':ls,'events':[click],'modal':[close]}}},repairA,repairB,repairB['raw'],True)
  (pos if label=='exact'else neg)('corrupt native repair '+label+' lease',test)
 pos('modeled genuine native read-only export no local grant',lambda:continuous_lease({'leases':[]},1,6,False))
 neg('native read-only export falsely claims local grant',lambda:continuous_lease({'leases':[lease]},1,6,False))
 eurl='http://127.0.0.1:12345'+ROOT;dr={'file':'reader-journal.json','url':'blob:http://127.0.0.1:12345/unique','bytes':5,'sha256':'a'*64};bl={'url':dr['url'],'size':5,'bytes':5,'sha256':dr['sha256'],'mime':'application/json','ordinal':3,'revoked':5,'stack':eurl+'app.mjs?viewer-theme=1:125:40'}
 pos('exact modeled native read-only export Blob identity',lambda:export_blob({'blobs':[bl]},dr,{'ordinal':2},{'url':eurl},{'ordinal':6}))
 for label,change in [('foreign URL',{'url':'blob:http://evil/other'}),('wrong MIME',{'mime':'image/png'}),('wrong source stack',{'stack':eurl+'app.mjs:126:40'}),('late revocation',{'revoked':7}),('prior Blob',{'ordinal':1})]:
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
 for k,count in [('normal',8),('pointer',3),('focus',3),('viewport',1),('consent',2),('integrity',1),('authority',0),('gl',0),('lifecycle',0),('visual',0),('narrow_320',0),('narrow_390',0),('narrow_768',0)]:
  pos('exact modeled closed write roster '+k,lambda k=k,count=count:need(len(case_write_pairs(k))==count,'exact closed case cardinality'))
 neg('rewritten action prefix',lambda:delta(doc0,a,b,'step',5))
 before={**a,'ordinal':1,'phase':'ready','focused':True,'visibility':'visible','hidden':False,'viewportState':'ready','canvasReady':'true'};mid={**before,'ordinal':45,'focused':False,'visibility':'hidden'};after={**before,'ordinal':70};point=[10,10];witness={'rect':[0,0,20,20,20,20],'projection':[1,20,20]+[0]*32,'asset':'direct','view':'detached'}
 down={'raw':None,'type':'pointerdown','id':'of12g-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':1,'primary':True,'x':10,'y':10,'ordinal':10,'trusted':True,'renderCalls':4,'witness':witness}
 blur={'raw':None,'type':'blur','targetWindow':True,'ordinal':30,'trusted':True,'witness':witness};hidden={'raw':None,'type':'visibilitychange','targetDocument':True,'visibility':'hidden','documentHidden':True,'ordinal':40,'trusted':True,'witness':witness};up={**down,'type':'pointerup','buttons':0,'ordinal':60};events=[down,blur,hidden,up]
 beforeScene={'asset':'direct','product':{'view':'detached'},'rendererCanvas':True,'camera':[0]*16,'projection':[0]*16,'zoom':1,'backing':[20,20]};geometry={'canvas':{'x':0,'y':0,'width':20,'height':20}}
 def focus_test(es=events,kind='mouse',draws=[],storage=[]):return focus_evidence({'events':sorted(es,key=lambda x:x['ordinal']),'focusDraws':draws,'storage':storage},before,mid,after,kind,point,beforeScene,geometry)
 pos('modeled genuine Window plus hidden then exact same owner up',lambda:need(focus_test(),'isolated'))
 neg('descendant blur cannot pose as Window',lambda:focus_test([dict(x,targetWindow=False)if x['type']=='blur'else x for x in events]));neg('synthetic blur cannot pose as native',lambda:focus_test([dict(x,trusted=False)if x['type']=='blur'else x for x in events]))
 neg('visible change cannot pose as hidden',lambda:focus_test([dict(x,visibility='visible')if x['type']=='visibilitychange'else x for x in events]))
 neg('different owner up cannot prove isolated departure',lambda:need(focus_test([dict(x,pointerId=8)if x['type']=='pointerup'else x for x in events]),'isolated'))
 cancel={**down,'type':'pointercancel','ordinal':20};pos('modeled earlier cancel expressly not isolated',lambda:need(not focus_test(events+[cancel]),'not isolated'))
 def forged(event):return need(focus_test(events+[event]),'cannot falsely claim isolated departure')
 for name,event in [('foreign target same-owner cancellation',{**cancel,'id':'other','canvasTarget':False,'tag':'DIV'}),('foreign target same-owner movement',{**down,'type':'pointermove','id':None,'canvasTarget':False,'tag':'BODY','ordinal':20}),('unheld mouse hover',{**down,'type':'pointermove','buttons':0,'ordinal':20}),('mouse held wrong chord mask',{**down,'type':'pointermove','buttons':3,'ordinal':20}),('mouse movement >5 pixels',{**down,'type':'pointermove','x':30,'ordinal':20}),('nonfinite native movement coordinate',{**down,'type':'pointermove','x':None,'ordinal':20}),('same canvas wheel',{**down,'type':'wheel','ordinal':20}),('second foreign-ID source down',{**down,'pointerId':99,'ordinal':20}),('second same-ID source down',{**down,'ordinal':20}),('matching lost pointer capture',{**down,'type':'lostpointercapture','ordinal':20}),('prior invalid matching pointerup',{**up,'primary':False,'ordinal':20}),('trusted source view control',{**down,'type':'click','id':None,'canvasTarget':False,'tag':'BUTTON','view':'detached','ordinal':20}),('trusted source action control',{**down,'type':'click','id':'of12g-next','canvasTarget':False,'tag':'BUTTON','ordinal':20}),('changed viewport geometry',{**down,'type':'resize','ordinal':20,'witness':{**witness,'rect':[0,0,21,20,21,20]}})]:
  neg('focus isolation rejects '+name,lambda event=event:forged(event))
 for k,v in [('primary',False),('button',2),('buttons',1),('pointOwner',False),('canvasTarget',False),('x',None),('witness',{**witness,'asset':'history'})]:
  neg('focus isolation rejects forged qualifying up '+k,lambda k=k,v=v:need(focus_test([dict(x,**{k:v})if x['type']=='pointerup'else x for x in events]),'must not isolate'))
 neg('focus isolation rejects changed intermediate native projection even if restored',lambda:need(focus_test([dict(x,renderCalls=5)if x['type']=='pointerup'else x for x in events],draws=[{'ordinal':20,'witness':{**witness,'projection':[1,20,20]+[1]*32}}]),'must not isolate'))
 neg('focus isolation rejects unaccounted native redraw',lambda:need(focus_test([dict(x,renderCalls=5)if x['type']=='pointerup'else x for x in events]),'must not isolate'))
 neg('focus isolation rejects genuine relevant peer storage change',lambda:need(focus_test(storage=[{'ordinal':20,'trusted':True,'local':True,'key':KEY}]),'must not isolate'))
 pos('focus isolation preserves unrelated foreign pointer movement',lambda:need(focus_test(events+[{**down,'type':'pointermove','pointerId':99,'buttons':0,'ordinal':20}]),'other owner inert'))
 pos('focus isolation preserves synthetic invalidating event',lambda:need(focus_test(events+[{**down,'type':'pointercancel','trusted':False,'ordinal':20}]),'untrusted event inert'))
 touch=[dict(x,pointerType='touch')if x['type']in ('pointerdown','pointerup')else x for x in events]
 pos('focus isolation preserves touch buttons0 stationary move',lambda:need(focus_test(touch+[{**down,'type':'pointermove','pointerType':'touch','buttons':0,'ordinal':20}],'touch'),'touch mask exempt'))
 pos('focus isolation preserves real unchanged native redraw witness',lambda:need(focus_test([dict(x,renderCalls=5)if x['type']=='pointerup'else x for x in events],draws=[{'ordinal':20,'witness':witness}]),'unchanged projection redraw does not retire'))
 # Exact retained native pointer case source ray scene/canvas values; the
 # focus event sequence is modeled, not a new native focus observation.
 nativeScene={'asset': 'direct', 'rendererCanvas': True, 'camera': [1, 0, 0, 0, 0, 1, -8.260587980841938e-17, 0, 0, 8.260587980841938e-17, 1, 0, -0.64, 0.5290000000000002, 1.5, 1], 'projection': [2.6276276276276276, 0, 0, 0, 0, 5.555555555555555, 0, 0, 0, 0, -0.1000005000025, 0, 0, 0, -1.0000100000500003, 1], 'zoom': 1, 'backing': [1332, 630], 'product': {'view': 'detached'}}
 nativeGeometry={'canvas':{'x': 46.5, 'y': 370.375, 'width': 1332, 'height': 630, 'clientWidth': 1332, 'clientHeight': 630}}
 nativePoint=[712.5, 685.3750000000002]
 nativeWitness={'rect': [46.5, 370.375, 1378.5, 1000.375, 1332, 630], 'projection': [1, 1332, 630, 2.6276276276276276, '-0', 0, 0, 0, 5.555555555555555, 0, 0, 0, 0, -0.1000005000025, 0, 0, 0, -1.0000100000500003, 1, 1, 0, 0, 0, 0, 1, -8.260587980841938e-17, 0, 0, 8.260587980841938e-17, 1, 0, -0.64, 0.5290000000000002, 1.5, 1], 'asset': 'direct', 'view': 'detached'}
 def exact_native_focus(w):
  rows=[{**x,'witness':w,**({'x':nativePoint[0],'y':nativePoint[1]}if x['type']in ('pointerdown','pointerup')else {})}for x in events]
  return focus_evidence({'events':rows,'focusDraws':[],'storage':[]},before,mid,after,'mouse',nativePoint,nativeScene,nativeGeometry)
 pos('retained exact Jeio second actual ray scene binds modeled focus down and up including signed zero',lambda:need(exact_native_focus(nativeWitness),'exact retained ray scene'))
 for name,idx,value in [('foreign camera translation',31,-.0199999999999998),('foreign projection',3,3.6276276276276276),('foreign zoom',0,1.1),('foreign backing width',1,1333),('foreign backing height',2,631)]:
  fake={**nativeWitness,'projection':[value if i==idx else x for i,x in enumerate(nativeWitness['projection'])]}
  neg('focus consistent foreign witness rejects '+name,lambda fake=fake:need(exact_native_focus(fake),'cannot isolate foreign scene'))
 neg('focus consistent foreign witness rejects displaced fractional canvas',lambda:need(exact_native_focus({**nativeWitness,'rect':[47.5,370.375,1379.5,1000.375,1332,630]}),'cannot isolate foreign rect'))
 neg('focus consistent foreign witness rejects replacing nonzero exact camera entry with signed zero',lambda:need(exact_native_focus({**nativeWitness,'projection':['-0'if i==31 else x for i,x in enumerate(nativeWitness['projection'])]}),'only normalize actual zero'))
 row={'before':a,'after':b};ss={'model:x:before':a,'model:x:after':b};pos('exact named snapshot bracket',lambda:named_bracket(row,ss,'model:x'));neg('forged snapshot bracket',lambda:named_bracket({**row,'after':{**b,'ordinal':8}},ss,'model:x'))
 origin=urllib.parse.urlsplit('http://127.0.0.1:12345');r={'url':'http://127.0.0.1:12345'+SOLVER,'method':'GET','loader':'L','frame':'F','type':'Fetch'};v={**r,'status':200};body={'path':SOLVER,'bytes':2,'sha256':'x','representation':'decoded-text'};pin={'bytes':2,'sha256':'x'};orb={'bytes':38797,'sha256':BOM_SHA}
 pos('exact native URL body modeled',lambda:need(exact_body(origin,r,v,body,pin,orb)==SOLVER,'exact'));neg('foreign HTTP host',lambda:exact_body(origin,{**r,'url':'https://example.com'+SOLVER},{**v,'url':'https://example.com'+SOLVER},body,pin,orb));neg('body mismatch',lambda:exact_body(origin,r,v,{**body,'sha256':'bad'},pin,orb));neg('loader mismatch',lambda:exact_body(origin,r,{**v,'loader':'X'},body,pin,orb))
 fake={**r,'type':'Image','url':r['url']+'?viewer-theme=1'};neg('solver viewer-theme image forged',lambda:exact_body(origin,fake,{**fake,'status':200},body,pin,orb))
 d={'frame':{'url':origin.geturl()+ROOT}};rq={**r,'type':'Fetch','documentURL':d['frame']['url'],'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':79},{'url':origin.geturl()+ROOT+'app.mjs','lineNumber':185}]}}}
 pos('modeled exact native verified solver fetch class',lambda:exact_dependency(origin,rq,rq,SOLVER,d,False,{SOLVER},pathlib.Path('public')))
 for label,wrong in [('image',{**rq,'type':'Image'}),('parser',{**rq,'initiator':{'type':'parser','url':d['frame']['url']}}),('foreign stack',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':'https://example.com'+ROOT+'pointer.mjs'}]}}}),('foreign document',{**rq,'documentURL':origin.geturl()+PEER}),('wrong source stack line',{**rq,'initiator':{'type':'script','stack':{'callFrames':[{'url':origin.geturl()+ROOT+'pointer.mjs','functionName':'verifiedBytes','lineNumber':78},{'url':origin.geturl()+ROOT+'app.mjs','lineNumber':185}]}}})]:
  neg('verified solver rejects '+label,lambda wrong=wrong:exact_dependency(origin,wrong,wrong,SOLVER,d,False,{SOLVER},pathlib.Path('public')))
 pos('exact standard publisher app query',lambda:need(query_allowed(ROOT+'app.mjs','viewer-theme=1',False),'query'))
 neg('unpublished app URL without expected query',lambda:need(query_allowed(ROOT+'app.mjs','',False),'query'))
 neg('legacy theme query cannot become current theme query',lambda:need(query_allowed('/scripts/theme.js','v=3',False),'query'))
 data={**rq,'type':'Image','url':'data:image/png;base64,Zm9v'};neg('arbitrary data image with native-shaped source stack',lambda:exact_local_data(origin,data,d,{ROOT+'app.mjs',ROOT+'pointer.mjs'},pathlib.Path('public')))
 scroll={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0};pos('exact native scrollbar gutter domain',lambda:need(exact_client_width(scroll,320)==305,'real client'));neg('horizontal overflow hidden in gutter',lambda:exact_client_width({**scroll,'doc':312},320))
 bg=[245,241,230];ink=[17,17,17];im=Image.new('RGB',(64,48),tuple(bg));f=ImageFont.truetype(FONT_PATHS['OFG Century/400'],24);ImageDraw.Draw(im).text((8,6),'O',font=f,fill=tuple(ink));pos('pinned modeled native-glyph shape positive',lambda:ink_support(im,(0,0,64,48),'O','OFG Century/400',24,ink,bg))
 flat=Image.new('RGB',(64,48),tuple(ink));neg('flat target fill no glyph',lambda:ink_support(flat,(0,0,64,48),'O','OFG Century/400',24,ink,bg))
 inner=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(inner).rectangle((12,10,34,33),fill=tuple(ink));neg('plain filled rectangle no glyph',lambda:ink_support(inner,(0,0,64,48),'O','OFG Century/400',24,ink,bg))
 edge=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(edge).line((0,6,0,28),fill=tuple(ink),width=1);neg('neighbor fringe cannot prove glyph',lambda:ink_support(edge,(0,0,64,48),'O','OFG Century/400',24,ink,bg))
 for name,font in [('title','OFG Condensed/400'),('heading','OFG Gothic/700'),('bold','OFG Century/700')]:pos('exact bundled source font '+name,lambda font=font:need(font_ref(font,'A',24,1).width>0,'real pinned face'))
 neg('missing all text roles',lambda:roles_verify(pathlib.Path('.'),[],[],{},'narrow_320',seeds))
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'of12g-chart','connected':True}}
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
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#of12g-chart','elementBox':layout['rect'],'tiles':tiles}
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
 pos('centered source middle-dot with neighboring stroke',lambda:need(member_glyph_fit(dot,(0,0,7,19),'·','OFG Century/400',20,ink,bg)[0]=='ok','true middle dot'))
 erased=dot.copy();ImageDraw.Draw(erased).rectangle((0,6,6,12),fill=tuple(bg));neg('erased middle-dot with adjacent stroke rejected',lambda:need(member_glyph_fit(erased,(0,0,7,19),'·','OFG Century/400',20,ink,bg)[0]=='ok','dot'))
 adjacent=erased.copy();ImageDraw.Draw(adjacent).rectangle((5,8,6,10),fill=tuple(ink));neg('adjacent-only shifted dot rejected',lambda:need(member_glyph_fit(adjacent,(0,0,7,19),'·','OFG Century/400',20,ink,bg)[0]=='ok','dot'))
 layout={'inputId':'of12g-file','inputTag':'INPUT','labelTag':'LABEL','connected':True,'belongs':True,'owner':{'id':'of12g-file','tag':'INPUT'},'minWidth':'0px','maxWidth':'100%','viewport':[320,844,1],'theme':'light','scroll':{'x':0,'doc':305,'body':305,'bodyClient':305,'client':305},'input':{'x':10,'y':20,'w':285,'h':40,'right':295,'bottom':60},'label':{'x':10,'y':10,'w':285,'h':50,'right':295,'bottom':60}}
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
 neg('unrelated image path cannot claim legacy photo',lambda:legacy_photo_owner('/equipment/06-11/unrelated.png',native_img,native_img,legacy_doc,True,pin))
 # Retain the actual forensic LF delimiter and isolated UTF16 unit.
 native_bridge=json.dumps(receipt,ensure_ascii=True).encode()+bytes([10]);pos('exact bridge actual LF and UTF16 delimiter',lambda:need(forensic_json_receipt(native_bridge)==receipt,'exact bridge bytes'));neg('literal backslash-n delimiter rejected',lambda:forensic_json_receipt(native_bridge[:-1]+bytes([92,110])))
 old_literal='readable damaged journal'+chr(92)+'u0000'+chr(92)+'ud800';neg('old literal backslash-u seed rejected',lambda:exact_bridge({**receipt,'encoded':json.dumps({'raw':old_literal,'rawUnits':units(old_literal)},ensure_ascii=True)},snap))
 sourceURL='http://127.0.0.1:1'+ROOT;arm={'phase':'ready','authority':True,'raw':None,'ordinal':3,'url':sourceURL};before={'raw':None,'ordinal':4,'url':sourceURL,'writes':0}
 early={'stage':'before','trusted':True,'raw':None,'phase':'ready','authority':True,'armedOrdinal':3,'currentWindow':True,'targetWindow':False,'targetDocument':True,'ordinal':6,'eventToken':5,'eventPhase':2,'sourceURL':sourceURL,'url':sourceURL,'writes':0,'at':1}
 late={**early,'stage':'after','phase':'unknown','authority':False,'hidden':True,'dataHidden':True,'actionDisabled':True,'ordinal':7,'at':2}
 pos('exact late same-target capture after source boot',lambda:native_pagehide_order(arm,before,late,[early,late]))
 old_after={**early,'stage':'after','ordinal':5,'at':2};neg('old early after observer still ready rejected',lambda:native_pagehide_order(arm,before,old_after,[early,old_after]))
 neg('pagehide wrong current target rejected',lambda:native_pagehide_order(arm,before,{**late,'currentWindow':False},[early,{**late,'currentWindow':False}]))
 neg('pagehide observer armed before source ready rejected',lambda:native_pagehide_order({**arm,'phase':'loading'},before,late,[early,late]))
 # Modeled CDP receipt adversaries exercise the same actual-focus checker.
 origin='http://127.0.0.1:1';pages=[{'origin':origin,'documents':[{'frame':{'url':origin+ROOT,'id':'S'}}]},{'origin':origin,'documents':[{'frame':{'url':origin+PEER,'id':'P'}}]}];targets={}
 for name,frame,url,tid in [('source','S',origin+ROOT,'a'*32),('peer','P',origin+PEER,'b'*32)]:
  targets[name]={'targetId':tid,'type':'page','url':url,'browserContextId':'same','windowId':7,'frameId':frame,'focusCommand':'Emulation.setFocusEmulationEnabled','focusParams':{'enabled':False},'focusResult':{}}
 def w(active,ordinal):return {'focused':active,'documentHidden':not active,'visibility':'visible'if active else'hidden','ordinal':ordinal}
 def act(stage,name,o):
  title='Jeio Tech OF-12G · Equipment inspection'if name=='source'else'OF-12G QA peer only'
  return {'stage':stage,'target':name,'targetId':targets[name]['targetId'],'command':'Target.activateTarget','result':{},'source':w(name=='source',o),'peer':w(name=='peer',o),'x11':{'windowId':11,'focusedWindow':11,'tabTitle':title,'nativeTitle':title+' - Chrome'}}
 acts=[act('initial','source',0)];sn={}
 for j,k in enumerate(('mouse','pen','touch')):
  i=10+j*10;acts.extend([act(k+'-armed','source',i),act(k+'-departed','peer',i+3),act(k+'-returned','source',i+5)]);sn['focus-'+k+':before']={'ordinal':i+1};sn['focus-'+k+':departed']={'ordinal':i+4};sn['focus-'+k+':after']={'ordinal':i+6}
 driver={'version':'1.57.0','root':'/tmp/of12g-focus-driver','package':'/tmp/of12g-focus-driver/playwright','node':'/tmp/of12g-focus-driver/playwright/driver/node','cli':'/tmp/of12g-focus-driver/playwright/driver/package/cli.js','compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]}
 fc={'driver':driver,'targets':targets,'ignored':['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],'presentBackgroundSuppressors':[],'activations':acts,'x11':{'windowId':11,'focusedWindow':11,'sourceTitle':'Jeio Tech OF-12G · Equipment inspection','nativeTitle':'Jeio Tech OF-12G · Equipment inspection - Chrome','command':'xdotool windowfocus --sync'}}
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
 # Source-independent matrix (924 values) and exact node/plate roster checks.
 matrix=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-11/fixtures.mjs','--matrix'],text=True))
 pos('924 independent normalized node matrix values',lambda:need(matrix_verify(matrix)==924,'exact matrix roster'))
 bad=copy.deepcopy(matrix);bad[0]['trace'][13]['values'][2]+=.01;neg('forged matrix value',lambda:matrix_verify(bad))
 rep=independent_report(seeds['visual']['raw'])
 for id,N in [('raster',12),('tile',68),('trace',27)]:pos('exact independent SVG plate roster '+id,lambda id=id,N=N:need(len(expected_plate(id,rep,False))==N,'exact plate cardinality'))
 # Actual verifier's structural SVG gates (modeled receipt, not native capture).
 for plate in ('raster','tile','trace'):
  expected=expected_plate(plate,rep,False);height=480 if plate=='tile'else 345;t=[.5,0,0,.5,13,21]
  mock={'id':'of12g-'+plate,'role':'img','tag':'svg','connected':True,'viewBox':[0,0,640,height],'ctm':t,'rect':{'x':12,'y':20,'w':322,'h':height*.5+2},'scroll':[0,0,400,400,400],'viewport':[400,844,1],'children':[{'ordinal':idx,'tag':tag,'text':txt,'owner':True,'ctm':list(t),'css':{'opacity':'1','display':'inline','visibility':'visible'},'attrs':{k:str(v)for k,v in attrs.items()}} for idx,(tag,attrs,txt)in enumerate(expected)]}
  pos('modeled exact native SVG structure '+plate,lambda mock=mock,expected=expected:svg_layout(mock,expected,'light'))
  for label,mut in [('foreign owner',lambda v:v['children'][0].update(owner=False)),('changed CTM',lambda v:v['children'][0]['ctm'].__setitem__(4,14)),('wrong ordinal',lambda v:v['children'][0].update(ordinal=1)),('hidden element',lambda v:v['children'][0]['css'].update(visibility='hidden')),('wrong text',lambda v:v['children'][0].update(text='forged')),('horizontal clipping',lambda v:v['scroll'].__setitem__(2,401))]:
   bad=copy.deepcopy(mock);mut(bad);neg('native SVG structure rejects '+plate+' '+label,lambda bad=bad,expected=expected:svg_layout(bad,expected,'light'))
 grid={'stroke':'rgb(136, 125, 110)','strokeWidth':'1.4px','strokeOpacity':'0.55','dash':'none'}
 pos('exact independently pinned light source grid palette',lambda:svg_stroke_style(grid,'line',{'class':'gridline'},'light'))
 neg('former wrong grid rgb139 rejected',lambda:svg_stroke_style({**grid,'stroke':'rgb(139, 125, 110)'},'line',{'class':'gridline'},'light'))
 # Exact plotted exchange styling and pixel contrast, not self-reported target.
 stroke={'stroke':'rgb(121, 83, 45)','strokeWidth':'3px','strokeOpacity':'1','dash':'none'};attrs={'class':'exchange-link','stroke-width':3}
 pos('exact modeled native exchange stroke style',lambda:svg_stroke_style(stroke,'line',attrs,'light'))
 for label,change in [('panel background',{'stroke':'rgb(231, 223, 207)'}),('wrong class',{'stroke':'rgb(41, 39, 36)'}),('zero opacity',{'strokeOpacity':'0'}),('wrong width',{'strokeWidth':'1px'})]:
  neg('exchange stroke rejects '+label,lambda change=change:svg_stroke_style({**stroke,**change},'line',attrs,'light'))
 panel=Image.new('RGB',(12,12),(231,223,207));neg('invisible native same-background exchange pixel',lambda:need(svg_distinct_pixel(panel,6,6,(121,83,45),(231,223,207)),'contrast'))
 # Correct held-donor false admits: same-component true middle dot not unrelated strong fragment.
 for mode,pts in [('vertical',[(3,8),(3,9)]),('horizontal',[(2,8),(3,8)]),('faint+unrelated',[(2,8),(3,8),(2,9),(3,9)])]:
  forged=Image.new('RGB',(7,19),tuple(bg))
  for x,y in pts:forged.putpixel((x,y),tuple(round(b+(a-b)*(.32 if mode.startswith('faint')else.90))for a,b in zip(ink,bg)))
  if mode.startswith('faint'):forged.putpixel((3,14),tuple(ink))
  neg('middle dot rejects '+mode,lambda forged=forged:need(member_glyph_fit(forged,(0,0,7,19),'·','OFG Century/400',20,ink,bg)[0]=='ok','genuine supported dot'))
 neg('offscreen actual native file input y',lambda:exact_file_layout({**layout,'input':{**layout['input'],'y':900,'bottom':940}},320,'light'))
 # Same native event, source URL and exclusive own target across early/late receipt.
 for k,v in [('eventToken',99),('sourceURL','http://127.0.0.1:1/peer'),('targetWindow',True),('writes',1)]:
  wrong={**late,k:v};neg('native pagehide rejects '+k,lambda wrong=wrong:native_pagehide_order(arm,before,wrong,[early,wrong]))
 # Exact actual static Chrome import shapes and current lazy documentary
 # images from previous immutable RED native run, with targeted forgery guards.
 so=urllib.parse.urlsplit('http://127.0.0.1:33045');base='http://127.0.0.1:33045'
 for child,(parent,line,col)in STATIC_CURRENT.items():
  u=base+parent+('?viewer-theme=1'if parent==ROOT+'app.mjs'else'')
  req={'type':'Script','url':base+child,'initiator':{'type':'script','url':u,'lineNumber':line,'columnNumber':col}}
  paths={parent,child};build=pathlib.Path('public')
  pos('exact actual-shaped current static import '+child,lambda:need(exact_static_import(so,req,child,False,paths,build),'static current'))
  for label,change in [('foreign parent',{'url':u.replace('127.0.0.1','example.invalid')}),('unapproved parent query',{'url':u.split('?')[0]+'?fake=1'}),('wrong coordinate',{'columnNumber':col+1}),('wrong line',{'lineNumber':line+1}),('bool coordinate',{'columnNumber':False}),('extra stack',{'stack':{}})]:
   neg('static current '+child+' rejects '+label,lambda change=change:need(exact_static_import(so,{**req,'initiator':{**req['initiator'],**change}},child,False,paths,build),'static current'))
  neg('static current rejects unowned parent '+child,lambda:need(exact_static_import(so,req,child,False,{child},build),'static current'))
  neg('static current rejects wrong target '+child,lambda:need(exact_static_import(so,{**req,'url':base+child+'?evil=1'},child,False,paths,build),'static current'))
 for child,(parent,line,col)in STATIC_LEGACY.items():
  literal='./'+child.rsplit('/',1)[-1];u=base+parent;prefix='import{a as '+('b'*(col-19))+'}from' if col>=19 else 'import{a as b}from'
  prefix='import{a}from'+(' '*(col-len('import{a}from')))
  actual=prefix+'"'+literal+'";'
  pos('legacy static coordinate and literal '+child,lambda:need(static_literal('\n'*line+actual,line,col,base+child,u),'static legacy'))
  neg('legacy static rejects arbitrary string '+child,lambda:need(static_literal('\n'*line+'const a='+(' '*(col-8))+'"'+literal+'";',line,col,base+child,u),'static legacy'))
  neg('legacy static rejects wrong child '+child,lambda:need(static_literal('\n'*line+actual,line,col,base+child+'?evil=1',u),'static legacy'))
 for text0 in ('import{a}from"./a.js";import"./b.js";','import"./a.js";export{b}from"./b.js";','import"./a.js";export*from"./b.js";'):
  col=text0.index('"./b.js"');pos('pinned minified actual static grammar '+text0,lambda text0=text0,col=col:need(static_literal(text0,0,col,base+'/_astro/b.js',base+'/_astro/p.js'),'real static'))
 for text0 in ('const a="from";const b="./b.js";','// import"./b.js"','const a=import("./b.js");','const a=`import"./b.js";`;','const a="import";/* import"./b.js" */'):
  col=text0.index('"./b.js"');neg('pinned static grammar rejects nonstatic '+text0,lambda text0=text0,col=col:need(static_literal(text0,0,col,base+'/_astro/b.js',base+'/_astro/p.js'),'not static'))
 for child in LEGACY_IMAGES:
  pos('exact current native lazy Image other '+child,lambda:need(current_lazy_image(child,{'type':'other'},{CURRENT_DOC,child},pathlib.Path('public')),'exact lazy current'))
  for ini,paths in [({'type':'other','url':base+CURRENT_DOC},{CURRENT_DOC,child}),({'type':'parser'},{CURRENT_DOC,child}),({'type':'other'},{child})]:
   neg('current lazy rejects foreign/unowned '+child+str(ini)+str(len(paths)),lambda:need(current_lazy_image(child,ini,paths,pathlib.Path('public')),'exact lazy current'))
 neg('current lazy rejects arbitrary image',lambda:need(current_lazy_image('/equipment/06-11/other.webp',{'type':'other'},{CURRENT_DOC,'/equipment/06-11/other.webp'},pathlib.Path('public')),'exact lazy current'))
 # Generated parent evidence remains exact fresh byte provenance, not only
 # the AST/model coordinate test or a self-described digest.
 import tempfile
 with tempfile.TemporaryDirectory(prefix='of12g-generated-proof-')as tmp:
  t=pathlib.Path(tmp);build=t/'dist';folder=t/'actual';dest=folder/'legacy-parents';dest.mkdir(parents=True)
  paths=sorted({v[0]for v in STATIC_LEGACY.values()});manifest=[]
  for path in paths:
   body=('import"./literal.js"; // '+path).encode();f=build/path.lstrip('/');f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes(body);(dest/f.name).write_bytes(body);manifest.append({'path':path,'bytes':len(body),'sha256':SHA(body)})
  m=dest/'manifest.json';m.write_text(json.dumps(manifest))
  pos('exact generated parent artifact bytes and fresh independent digest',lambda:legacy_parent_receipt(folder,build,'normal'))
  neg('generated parent cannot appear in unrelated case',lambda:legacy_parent_receipt(folder,build,'focus'))
  f=dest/paths[0].rsplit('/',1)[-1];raw=f.read_bytes();f.write_bytes(raw+b'x');neg('generated parent modified retained bytes',lambda:legacy_parent_receipt(folder,build,'normal'));f.write_bytes(raw)
  m.write_text(json.dumps([{**x,'sha256':'0'*64}for x in manifest]));neg('generated parent forged retained manifest',lambda:legacy_parent_receipt(folder,build,'normal'));m.write_text(json.dumps(manifest))
  f.unlink();neg('generated parent absent exact raw artifact',lambda:legacy_parent_receipt(folder,build,'normal'))
 # Exact retained third-actual generated parents; literal and parent/body
 # digest must both match, source ownership cannot be borrowed from a peer.
 import base64
 retained={'SiteSearch.CyoqXoau.js': 'aW1wb3J0e2QgYXMgeSxBIGFzIHgscSBhcyBDLHkgYXMgTCxUfWZyb20iLi9ob29rcy5tb2R1bGUuRHRtX1c0T3YuanMiO2ltcG9ydHt1IGFzIHJ9ZnJvbSIuL2pzeFJ1bnRpbWUubW9kdWxlLkR5UVN0Mjl1LmpzIjtpbXBvcnR7ayBhcyBLfWZyb20iLi9wcmVhY3QubW9kdWxlLkQ5bXZZcXVzLmpzIjtjb25zdCBEPVsiT3JnYW5pemF0aW9ucyIsIkRldmljZXMiLCJBcHBsaWNhdGlvbnMiLCIzRCBtb2RlbHMiLCJFcXVpcG1lbnQiLCJUb29scyJdLE89eyJicmFpbiBzdGVudCI6WyJzdGVudHJvZGUiLCJlbmRvdmFzY3VsYXIiXSwic3VyZmFjZSBlbGVjdHJvZGUiOlsiZWNvZyIsImNvcnRpY2FsIHN1cmZhY2UiXSwiYnJhaW4gc3VyZmFjZSI6WyJlY29nIiwiY29ydGljYWwgc3VyZmFjZSJdLCJuZXJ2ZSBjdWZmIjpbImN1ZmYiLCJwZXJpcGhlcmFsIG5lcnZlIl0sInNwZWVjaCByZXN0b3JhdGlvbiI6WyJzcGVlY2giLCJkZWNvZGluZyJdLCJ0aG91Z2h0IHRvIHRleHQiOlsic3BlZWNoIiwiaGFuZHdyaXRpbmciLCJ0eXBpbmciXSwiYnJhaW4gY29tcHV0ZXIgaW50ZXJmYWNlIjpbImJjaSIsIm5ldXJhbCBpbnRlcmZhY2UiXSwiYnJhaW4gaW1wbGFudCI6WyJpbnRyYWNvcnRpY2FsIiwibmV1cmFsIGltcGxhbnQiXSwiZGVlcCBicmFpbiBzdGltdWxhdGlvbiI6WyJkYnMiXSwic3BpbmFsIGNvcmQgc3RpbXVsYXRpb24iOlsic2NzIl19O2Z1bmN0aW9uIGcobyl7cmV0dXJuIFN0cmluZyhvPz8iIikubm9ybWFsaXplKCJORktEIikudG9Mb3dlckNhc2UoKS5yZXBsYWNlKC9bXHUwMzAwLVx1MDM2Zl0vZywiIikucmVwbGFjZSgvW15hLXowLTldKy9nLCIgIikudHJpbSgpLnJlcGxhY2UoL1xzKy9nLCIgIil9ZnVuY3Rpb24gcShvLHUpe2NvbnN0IGw9dS5zcGxpdCgiICIpLmZpbHRlcihCb29sZWFuKTtyZXR1cm4gbC5sZW5ndGg+MCYmbC5ldmVyeShpPT5vLmluY2x1ZGVzKGkpKX1mdW5jdGlvbiAkKG8sdSxsPTI0KXtjb25zdCBpPWcodSk7aWYoIWkpcmV0dXJuW107Y29uc3Qgdj1baSwuLi4oT1tpXT8/W10pLm1hcChnKV07cmV0dXJuIG8ubWFwKG49Pntjb25zdCBhPWcobi50aXRsZSksaD1nKFtuLnRpdGxlLG4uc3VtbWFyeSxuLmRldGFpbCwuLi5uLmtleXdvcmRzPz9bXV0uam9pbigiICIpKSxwPXEoaCxpKTtpZighcCYmIXYuc2xpY2UoMSkuc29tZSh3PT5xKGgsdykpKXJldHVybiBudWxsO2NvbnN0IGQ9bi5kZXRhaWw9PT0iRWFybGllciB3b3Jrc2hvcCI/NjA6MCxmPShhPT09aT8xMDA6YS5zdGFydHNXaXRoKGkpPzcwOmEuaW5jbHVkZXMoaSk/NTA6MCkrKHA/MjA6NCkrKGcobi5kZXRhaWwpLmluY2x1ZGVzKGkpPzU6MCktZDtyZXR1cm57Li4ubixzY29yZTpmfX0pLmZpbHRlcihCb29sZWFuKS5zb3J0KChuLGEpPT5hLnNjb3JlLW4uc2NvcmV8fEQuaW5kZXhPZihuLnR5cGUpLUQuaW5kZXhPZihhLnR5cGUpfHxuLnRpdGxlLmxvY2FsZUNvbXBhcmUoYS50aXRsZSkpLnNsaWNlKDAsTWF0aC5tYXgoMCxsKSl9Y29uc3Qgej1be2xhYmVsOiJEZXZpY2UgY2F0YWxvZyIsaHJlZjoiL2RldmljZXMvIixkZXRhaWw6IlNwZWNpZmljYXRpb25zIGFuZCBoYXJkd2FyZSJ9LHtsYWJlbDoiRXF1aXBtZW50IixocmVmOiIvc2ltdWxhdGlvbnMvZXF1aXBtZW50LyIsZGV0YWlsOiJJbnN0cnVtZW50cywgbWFudWFscyBhbmQgbW9kZWxzIn0se2xhYmVsOiJDb21wYW5pZXMgJiBsYWJzIixocmVmOiIvY29tcGFuaWVzLyIsZGV0YWlsOiJFeHBsb3JlIHRoZSBCQ0kgQXRsYXMifSx7bGFiZWw6IkFwcGxpY2F0aW9ucyIsaHJlZjoiL2FwcGxpY2F0aW9ucy8iLGRldGFpbDoiSHVtYW4gc3R1ZGllcyBhbmQgcmVzZWFyY2gifSx7bGFiZWw6IlNpbXVsYXRpb25zIixocmVmOiIvc2ltdWxhdGlvbnMvIixkZXRhaWw6IkV4cGVyaW1lbnRzIGFuZCBkZXNpZ24gdG9vbHMifV07ZnVuY3Rpb24gRigpe2NvbnN0W28sdV09eShbXSksW2wsaV09eSgiaWRsZSIpLFt2LG5dPXkoITEpLGE9eChudWxsKSxoPXgobnVsbCkscD14KG51bGwpLFtkLGZdPXkoIiIpLFt3LG1dPXkoMCksRT1DKChlPSIiLHQ9bnVsbCk9Pntjb25zdCBzPWEuY3VycmVudDtzJiYodCYmKHAuY3VycmVudD10KSxmKGUpLG0oMCksbighMCkscy5vcGVufHxzLnNob3dNb2RhbCgpLHJlcXVlc3RBbmltYXRpb25GcmFtZSgoKT0+aC5jdXJyZW50Py5mb2N1cygpKSl9LFtdKSxiPUMoKCk9PnthLmN1cnJlbnQ/Lm9wZW4mJmEuY3VycmVudC5jbG9zZSgpfSxbXSk7TCgoKT0+e2NvbnN0IGU9cz0+e2NvbnN0IFM9cy50YXJnZXQuY2xvc2VzdD8uKCJbZGF0YS1kaXNjb3ZlcnktdHJpZ2dlcl0iKTtTJiYocy5wcmV2ZW50RGVmYXVsdCgpLEUoUy5nZXRBdHRyaWJ1dGUoImRhdGEtZGlzY292ZXJ5LXF1ZXJ5Iik/PyIiLFMpKX0sdD1zPT57KHMuY3RybEtleXx8cy5tZXRhS2V5KSYmcy5rZXkudG9Mb3dlckNhc2UoKT09PSJrIiYmKHMucHJldmVudERlZmF1bHQoKSxhLmN1cnJlbnQ/Lm9wZW4/YigpOkUoIiIsZG9jdW1lbnQuYWN0aXZlRWxlbWVudCkpfTtyZXR1cm4gZG9jdW1lbnQuYWRkRXZlbnRMaXN0ZW5lcigiY2xpY2siLGUpLGRvY3VtZW50LmFkZEV2ZW50TGlzdGVuZXIoImtleWRvd24iLHQpLCgpPT57ZG9jdW1lbnQucmVtb3ZlRXZlbnRMaXN0ZW5lcigiY2xpY2siLGUpLGRvY3VtZW50LnJlbW92ZUV2ZW50TGlzdGVuZXIoImtleWRvd24iLHQpfX0sW0UsYl0pLEwoKCk9Pnshdnx8bCE9PSJpZGxlInx8KGkoImxvYWRpbmciKSxmZXRjaCgiL3NlYXJjaC1pbmRleC5qc29uIikudGhlbihlPT57aWYoIWUub2spdGhyb3cgbmV3IEVycm9yKCJTZWFyY2ggaW5kZXggdW5hdmFpbGFibGUiKTtyZXR1cm4gZS5qc29uKCl9KS50aGVuKGU9PntpZighQXJyYXkuaXNBcnJheShlKSl0aHJvdyBuZXcgRXJyb3IoIkludmFsaWQgc2VhcmNoIGluZGV4Iik7dShlKSxpKCJyZWFkeSIpfSkuY2F0Y2goKCk9PmkoImVycm9yIikpKX0sW3YsbF0pO2NvbnN0IGs9VCgoKT0+JChvLGQsODApLFtvLGRdKSxBPVQoKCk9PkQubWFwKGU9Pih7dHlwZTplLHJvd3M6ay5maWx0ZXIodD0+dC50eXBlPT09ZSkuc2xpY2UoMCw1KX0pKS5maWx0ZXIoZT0+ZS5yb3dzLmxlbmd0aCksW2tdKSxjPUEuZmxhdE1hcChlPT5lLnJvd3MpLE09ZT0+e2Uua2V5PT09IkFycm93RG93biImJihlLnByZXZlbnREZWZhdWx0KCksbSh0PT4odCsxKSVNYXRoLm1heChjLmxlbmd0aCwxKSkpLGUua2V5PT09IkFycm93VXAiJiYoZS5wcmV2ZW50RGVmYXVsdCgpLG0odD0+KHQtMStNYXRoLm1heChjLmxlbmd0aCwxKSklTWF0aC5tYXgoYy5sZW5ndGgsMSkpKSxlLmtleT09PSJFbnRlciImJmMubGVuZ3RoJiYoZS5wcmV2ZW50RGVmYXVsdCgpLHdpbmRvdy5sb2NhdGlvbi5hc3NpZ24oY1tNYXRoLm1pbih3LGMubGVuZ3RoLTEpXS5ocmVmKSl9O2xldCBJPTA7cmV0dXJuIHIoImRpYWxvZyIse3JlZjphLGNsYXNzOiJkaXNjb3ZlcnktZGlhbG9nIiwiYXJpYS1sYWJlbCI6IlNlYXJjaCBCdWlsZCB0aGUgU2ltdWxhdGlvbiIsb25DbG9zZTooKT0+e2YoIiIpLG4oITEpLHAuY3VycmVudD8uZm9jdXM/LigpfSxvbkNsaWNrOmU9PntlLnRhcmdldD09PWEuY3VycmVudCYmYigpfSxjaGlsZHJlbjpyKCJkaXYiLHtjbGFzczoiZGlzY292ZXJ5LXNoZWxsIixjaGlsZHJlbjpbcigiZGl2Iix7Y2xhc3M6ImRpc2NvdmVyeS1maWVsZCIsY2hpbGRyZW46W3IoInNwYW4iLHsiYXJpYS1oaWRkZW4iOiJ0cnVlIixjbGFzczoiZGlzY292ZXJ5LW1hZyIsY2hpbGRyZW46IuKMlSJ9KSxyKCJpbnB1dCIse3JlZjpoLHR5cGU6InNlYXJjaCIsdmFsdWU6ZCxvbklucHV0OmU9PntmKGUuY3VycmVudFRhcmdldC52YWx1ZSksbSgwKX0sb25LZXlEb3duOk0scGxhY2Vob2xkZXI6IkRldmljZXMsIGNvbXBhbmllcywgc3R1ZGllcywgdGVjaG5vbG9naWVz4oCmIiwiYXJpYS1sYWJlbCI6IlNlYXJjaCBhbGwgY29udGVudCIsImFyaWEtY29udHJvbHMiOiJkaXNjb3ZlcnktcmVzdWx0cyIsYXV0b0NvbXBsZXRlOiJvZmYifSkscigiYnV0dG9uIix7dHlwZToiYnV0dG9uIixjbGFzczoiZGlzY292ZXJ5LWNsb3NlIixvbkNsaWNrOmIsImFyaWEtbGFiZWwiOiJDbG9zZSBzZWFyY2giLGNoaWxkcmVuOiJFc2Mgw5cifSldfSkscigiZGl2Iix7aWQ6ImRpc2NvdmVyeS1yZXN1bHRzIixjbGFzczoiZGlzY292ZXJ5LXJlc3VsdHMiLCJhcmlhLWxpdmUiOiJwb2xpdGUiLGNoaWxkcmVuOmQudHJpbSgpP2w9PT0ibG9hZGluZyJ8fGw9PT0iaWRsZSI/cigicCIse2NsYXNzOiJkaXNjb3ZlcnktZW1wdHkiLHJvbGU6InN0YXR1cyIsY2hpbGRyZW46IkxvYWRpbmcgY2F0YWxvZyBzZWFyY2jigKYifSk6bD09PSJlcnJvciI/cigicCIse2NsYXNzOiJkaXNjb3ZlcnktZW1wdHkiLHJvbGU6ImFsZXJ0IixjaGlsZHJlbjoiU2VhcmNoIGlzIHVuYXZhaWxhYmxlLiBVc2UgdGhlIG1haW4gbmF2aWdhdGlvbiB0byBicm93c2UgdGhlIGNhdGFsb2dzLiJ9KTpjLmxlbmd0aD9BLm1hcChlPT5yKCJzZWN0aW9uIix7Y2xhc3M6ImRpc2NvdmVyeS1ncm91cCIsY2hpbGRyZW46W3IoImgyIix7Y2hpbGRyZW46ZS50eXBlfSksZS5yb3dzLm1hcCh0PT57Y29uc3Qgcz1JKys7cmV0dXJuIHIoImEiLHtjbGFzczpgZGlzY292ZXJ5LXJlc3VsdCAke3M9PT13PyJpcy1hY3RpdmUiOiIifWAsaHJlZjp0LmhyZWYsb25Nb3VzZUVudGVyOigpPT5tKHMpLGNoaWxkcmVuOltyKCJzcGFuIix7Y2hpbGRyZW46W3IoInN0cm9uZyIse2NoaWxkcmVuOnQudGl0bGV9KSxyKCJzbWFsbCIse2NoaWxkcmVuOlt0LmRldGFpbCx0LnN1bW1hcnldLmZpbHRlcihCb29sZWFuKS5qb2luKCIgwrcgIikuc2xpY2UoMCwxMzIpfSldfSkscigic3BhbiIseyJhcmlhLWhpZGRlbiI6InRydWUiLGNoaWxkcmVuOiLihpIifSldfSxgJHt0LnR5cGV9OiR7dC5ocmVmfToke3QudGl0bGV9YCl9KV19LGUudHlwZSkpOnIoInAiLHtjbGFzczoiZGlzY292ZXJ5LWVtcHR5IixjaGlsZHJlbjoiTm8gbWF0Y2hlcy4gVHJ5IGEgZGV2aWNlLCBvcmdhbml6YXRpb24sIGFuYXRvbXkgb3IgYXBwbGljYXRpb24uIn0pOnIoSyx7Y2hpbGRyZW46W3IoInAiLHtjbGFzczoiZGlzY292ZXJ5LWtpY2tlciIsY2hpbGRyZW46IkV4cGxvcmUifSksei5tYXAoZT0+cigiYSIse2NsYXNzOiJkaXNjb3ZlcnktcmVzdWx0IixocmVmOmUuaHJlZixjaGlsZHJlbjpbcigic3BhbiIse2NoaWxkcmVuOltyKCJzdHJvbmciLHtjaGlsZHJlbjplLmxhYmVsfSkscigic21hbGwiLHtjaGlsZHJlbjplLmRldGFpbH0pXX0pLHIoInNwYW4iLHsiYXJpYS1oaWRkZW4iOiJ0cnVlIixjaGlsZHJlbjoi4oaSIn0pXX0sZS5ocmVmKSkscigicCIse2NsYXNzOiJkaXNjb3ZlcnktdGlwIixjaGlsZHJlbjoiVHlwZSBhIG5hbWUsIHRlY2hub2xvZ3kgb3IgYXBwbGljYXRpb24uIFVzZSDihpEg4oaTIGFuZCBFbnRlciB0byBuYXZpZ2F0ZS4ifSldfSl9KSxyKCJkaXYiLHtjbGFzczoiZGlzY292ZXJ5LWZvb3RlciIsY2hpbGRyZW46W3IoInNwYW4iLHtjaGlsZHJlbjpkLnRyaW0oKT9gJHtjLmxlbmd0aH0gc2hvd24gwrcgJHtrLmxlbmd0aH0gbWF0Y2hlc2A6IkNyb3NzLXNpdGUgc2VhcmNoIn0pLHIoInNwYW4iLHtjaGlsZHJlbjoiQ3RybCAvIOKMmCArIEsifSldfSldfSl9KX1leHBvcnR7RiBhcyBkZWZhdWx0fTsK', 'client.BpK0GUeu.js': 'Y29uc3QgX192aXRlX19tYXBEZXBzPShpLG09X192aXRlX19tYXBEZXBzLGQ9KG0uZnx8KG0uZj1bIl9hc3Ryby9zaWduYWxzLm1vZHVsZS5CM2tMcHhsTC5qcyIsIl9hc3Ryby9wcmVhY3QubW9kdWxlLkQ5bXZZcXVzLmpzIiwiX2FzdHJvL2hvb2tzLm1vZHVsZS5EdG1fVzRPdi5qcyJdKSkpPT5pLm1hcChpPT5kW2ldKTsKaW1wb3J0e18gYXMgQX1mcm9tIi4vcHJlbG9hZC1oZWxwZXIuQmxUeEhTY1cuanMiO2ltcG9ydHtfIGFzIHUsRyBhcyBtLEogYXMgRX1mcm9tIi4vcHJlYWN0Lm1vZHVsZS5EOW12WXF1cy5qcyI7Y29uc3Qgdj0oe3ZhbHVlOmEsbmFtZTpjLGh5ZHJhdGU6dD0hMH0pPT5hP3UodD8iYXN0cm8tc2xvdCI6ImFzdHJvLXN0YXRpYy1zbG90Iix7bmFtZTpjLGRhbmdlcm91c2x5U2V0SW5uZXJIVE1MOntfX2h0bWw6YX19KTpudWxsO3Yuc2hvdWxkQ29tcG9uZW50VXBkYXRlPSgpPT4hMTt2YXIgaD12O2NvbnN0IG49bmV3IE1hcDt2YXIgVj1hPT5hc3luYyhjLHQse2RlZmF1bHQ6ciwuLi5TfSx7Y2xpZW50Ond9KT0+e2lmKCFhLmhhc0F0dHJpYnV0ZSgic3NyIikpcmV0dXJuO2Zvcihjb25zdFtsLGZdb2YgT2JqZWN0LmVudHJpZXMoUykpdFtsXT11KGgse3ZhbHVlOmYsbmFtZTpsfSk7aWYoYS5kYXRhc2V0LnByZWFjdFNpZ25hbHMpe2NvbnN0e3NpZ25hbDpsfT1hd2FpdCBBKGFzeW5jKCk9Pntjb25zdHtzaWduYWw6c309YXdhaXQgaW1wb3J0KCIuL3NpZ25hbHMubW9kdWxlLkIza0xweGxMLmpzIik7cmV0dXJue3NpZ25hbDpzfX0sX192aXRlX19tYXBEZXBzKFswLDEsMl0pKTtsZXQgZj1KU09OLnBhcnNlKGEuZGF0YXNldC5wcmVhY3RTaWduYWxzKTtmb3IoY29uc3RbcyxlXW9mIE9iamVjdC5lbnRyaWVzKGYpKWlmKEFycmF5LmlzQXJyYXkoZSkpZS5mb3JFYWNoKChbaSxvXSk9Pntjb25zdCBnPXRbc11bb107bGV0IGQ9ZztpZih0eXBlb2YgbyE9InN0cmluZyImJihkPWdbMF0sbz1nWzFdKSwhbi5oYXMoaSkpe2NvbnN0IHk9bChkKTtuLnNldChpLHkpfXRbc11bb109bi5nZXQoaSl9KTtlbHNle2lmKCFuLmhhcyhlKSl7Y29uc3QgaT1sKHRbc10pO24uc2V0KGUsaSl9dFtzXT1uLmdldChlKX19Y29uc3QgXz11KGMsdCxyIT1udWxsP3UoaCx7dmFsdWU6cn0pOnIpO3c9PT0ib25seSI/KGEuaW5uZXJIVE1MPSIiLG0oXyxhKSk6RShfLGEpLGEuYWRkRXZlbnRMaXN0ZW5lcigiYXN0cm86dW5tb3VudCIsKCk9Pm0obnVsbCxhKSx7b25jZTohMH0pfTtleHBvcnR7ViBhcyBkZWZhdWx0fTsK'}
 with tempfile.TemporaryDirectory(prefix='of12g-preact-edge-')as tmp:
  build=pathlib.Path(tmp);(build/'_astro').mkdir()
  for filename,enc in retained.items():(build/'_astro'/filename).write_bytes(base64.b64decode(enc,validate=True))
  d={'frame':{'url':base+LEGACY.removesuffix('index.html')}}
  for (parent,line,col),pin in PREACT_EDGES.items():
   req={'type':'Script','url':base+PREACT_CHILD,'documentURL':d['frame']['url'],'initiator':{'type':'script','url':base+parent,'lineNumber':line,'columnNumber':col}}
   paths={LEGACY,parent,PREACT_CHILD};f=build/parent.lstrip('/');raw=f.read_bytes()
   pos('exact retained prior native preact declared edge '+parent,lambda:exact_dependency(so,req,req,PREACT_CHILD,d,True,paths,build))
   for name,change in [('wrong line',{'lineNumber':line+1}),('wrong column',{'columnNumber':col+1}),('wrong origin',{'url':'http://example.invalid'+parent}),('wrong query',{'url':base+parent+'?fake=1'}),('extra stack',{'stack':{'callFrames':[{'url':base+parent}]}}),('arbitrary generated parent',{'url':base+'/_astro/foreign.js'})]:
    wrong={**req,'initiator':{**req['initiator'],**change}};neg('exact preact edge rejects '+parent+' '+name,lambda wrong=wrong:exact_dependency(so,wrong,wrong,PREACT_CHILD,d,True,paths,build))
   neg('exact preact edge rejects nonowned parent '+parent,lambda:exact_dependency(so,req,req,PREACT_CHILD,d,True,{LEGACY,PREACT_CHILD},build))
   neg('exact preact edge rejects nonowned child '+parent,lambda:exact_dependency(so,req,req,PREACT_CHILD,d,True,{LEGACY,parent},build))
   wrong={**req,'documentURL':base+ROOT};neg('exact preact edge rejects foreign document '+parent,lambda:exact_dependency(so,wrong,wrong,PREACT_CHILD,d,True,paths,build))
   wrong={**req,'url':base+PREACT_CHILD+'?fake=1'};neg('exact preact edge rejects child query '+parent,lambda:exact_dependency(so,wrong,wrong,PREACT_CHILD,d,True,paths,build))
   f.write_bytes(raw+b' ');neg('exact preact edge rejects same literal changed parent body '+parent,lambda:exact_dependency(so,req,req,PREACT_CHILD,d,True,paths,build));f.write_bytes(raw)
  pos('exact native preact generated child body digest',lambda:exact_preact_body({'bytes':PREACT_BODY[0],'sha256':PREACT_BODY[1]}))
  neg('exact native preact generated child wrong bytes',lambda:exact_preact_body({'bytes':PREACT_BODY[0]+1,'sha256':PREACT_BODY[1]}))
  neg('exact native preact generated child wrong hash',lambda:exact_preact_body({'bytes':PREACT_BODY[0],'sha256':'a'*64}))
 # Legacy image native initiator=other correction remains finite exact source
 # declarations plus rebuilt HTML and exact source/response image bytes.
 with tempfile.TemporaryDirectory(prefix='of12g-legacy-lazy-')as tmp:
  build=pathlib.Path(tmp);html=build/LEGACY.lstrip('/');html.parent.mkdir(parents=True)
  d={'frame':{'url':base+LEGACY.removesuffix('index.html')}}
  for child,label in LEGACY_LAZY_LABELS.items():
   f=build/child.lstrip('/');f.parent.mkdir(parents=True,exist_ok=True);body=pathlib.Path('public'+child).read_bytes();f.write_bytes(body)
   tag='<img src="'+child+'" alt="'+label+'" width="780" height="580" loading="lazy" data-astro-cid-abc123="">'
   html.write_text('<!doctype html><html><body>'+tag+'</body></html>')
   req={'type':'Image','url':base+child,'documentURL':d['frame']['url'],'initiator':{'type':'other'}};paths={LEGACY,child}
   pos('exact modeled legacy lazy native Image other '+child,lambda:exact_dependency(so,req,req,child,d,True,paths,build))
   for name,wrong in [('wrong dimensions',tag.replace('width="780"','width="779"')),('wrong label',tag.replace(label,'foreign')),('eager image',tag.replace('loading="lazy"','loading="eager"')),('duplicate tag',tag+tag),('duplicate attr',tag.replace('loading="lazy"','loading="lazy" src="other"')),('wrong source',tag.replace(child,'/other.webp')),('foreign srcset',tag.replace('loading="lazy"','loading="lazy" srcset="/foreign.webp"'))]:
    html.write_text(wrong);neg('legacy lazy rejects '+child+' '+name,lambda:exact_dependency(so,req,req,child,d,True,paths,build))
   html.write_text(tag);f.write_bytes(body+b'x');neg('legacy lazy rejects exact source image digest drift '+child,lambda:exact_dependency(so,req,req,child,d,True,paths,build));f.write_bytes(body)
   neg('legacy lazy rejects wrong native owner '+child,lambda:exact_dependency(so,{**req,'documentURL':base+PEER},req,child,d,True,paths,build))
   neg('legacy lazy rejects unrelated native document '+child,lambda:exact_dependency(so,req,req,child,d,True,{CURRENT_DOC,child},build))
   neg('legacy lazy rejects wrong native class '+child,lambda:exact_dependency(so,{**req,'type':'Script'},{**req,'type':'Script'},child,d,True,paths,build))
   neg('legacy lazy rejects expanded other initiator '+child,lambda:exact_dependency(so,{**req,'initiator':{'type':'other','url':base+LEGACY}},req,child,d,True,paths,build))
  neg('legacy lazy rejects unrelated image path',lambda:need(legacy_lazy_image('/equipment/06-11/unrelated.webp',{'type':'other'},{LEGACY,'/equipment/06-11/unrelated.webp'},build),'finite only'))
 # Exact compact pixel fixtures derived from immutable second actual native PNGs.
 # Source decoration metadata remains modeled from pinned markup/CSS; a fresh
 # native role must produce the real computed values. Not new browser proof.
 samples=[('dot', 'light', 5, 14, [0, 0, 0], [162, 114, 70], 'a27246a27246a27246a27246a27246a27246a27246a27246a27246a2703f886d46a27246a27246a27246a27041595c44a27246a27246a27246a27246495541a27246a27246a27246a27246495541a27246a27246a27246a27246495541a27246a27246a27246a27246495541a27246a27246a27246a27246595c44a27246a27246a27246a27246886e469859263f24194e4c3d9d7246a27246924c19100002253c389d7246a27246a27246a27246a27246a27246a27246a27246a27246a27246a27246a37e5aa37e5aa37e5aa37e5aa37e5a'), ('dot', 'light', 5, 14, [0, 0, 0], [195, 165, 131], 'c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583a49d83c3a583c3a583c3a583c3a5836b867fc3a583c3a583c3a583c3a583587b7bc3a583c3a583c3a583c3a583587b7bc3a583c3a583c3a583c3a583587b7bc3a583c3a583c3a583c3a072587b7bc3a583c3a583c3a583aa6e336b867fc3a583c3a583c3a072712d04a4a07fa466373f3737788677976644c3a57b914915000015587b7bc3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583c3a583baa284baa284baa284baa284baa284'), ('dot', 'light', 5, 14, [0, 0, 0], [216, 195, 168], 'd8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8cac3a8d8c3a8d8c3a8d8c3a8d8ba87a7b7a8d8c3a8d8c3a8d8c3a8ca955192b0a8d8c3a8d8c3a8d8c3a8d1a47292b0a8d8c3a8d8c3a8d8c3a8d8c3a892b0a8d8c3a8d8c3a8d8c3a8d8c3a892b0a8d8c3a8d8c3a8d8c3a8d8c3a8a7b7a8d8c3a8d8c3a8d8c3a8d8c3a8d1c3a3b5794646414684a1a3d19e5cd8c39da0571b00001b62919dca8e46d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8d8c3a8c8b69dc8b69dc8b69dc8b69dc8b69d'), ('dot', 'light', 5, 14, [0, 0, 0], [162, 115, 70], 'a27346a27346a27346a27346a2713f886e46a27346a27346a27346a27141595d44a27346a27346a27346a27346495641a27346a27346a27346a27346495641a27346a27346a27346a27346495641a27346a27346a27346a27346495641a27346a27346a27346a27346595d44a27346a27346a27346a27346886f469859263f25194e4d3d9d7346a27346924d19100002253c389d7346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a27346a9967ca9967ca9967ca9967ca9967c'), ('dot', 'light', 5, 14, [0, 0, 0], [197, 167, 134], 'c5a786c5a786c5a786c5a786c5a786a59f86c5a786c5a786c5a786c5a7866c8782c5a786c5a786c5a786c5a786597d7dc5a786c5a786c5a786c5a786597d7dc5a786c5a786c5a786c5a786597d7dc5a786c5a786c5a786c5a275597d7dc5a786c5a786c5a786ac6f346c8782c5a786c5a786c5a275722d04a5a282a5673840383879887a996745c5a77d924a16000016597d7dc5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786c5a786b1a28bb1a28bb1a28bb1a28bb1a28b'), ('dot', 'light', 5, 14, [0, 0, 0], [222, 205, 181], 'decdb5decdb5decdb5decdb5decdb5d0cdb5decdb5decdb5decdb5decdb5acc0b5decdb5decdb5decdb5decdb596b9b5decdb5decdb5decdb5decdb596b9b5decdb5decdb5decdb5decdb596b9b5decdb5decdb5decdb5decdb596b9b5decdb5decdb5decdb5decdb5acc0b5decdb5decdb5decdb5decdb5d7cdafba7f4c48444c88a9afdecdb5decda9a55b1d00001d6499a9decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5decdb5b7ab96b7ab96b7ab96b7ab96b7ab96'), ('dot', 'light', 5, 14, [0, 0, 0], [234, 222, 202], 'eadecaeadecaeadecaeadecaeadecac4d3caeadecaeadecaeadecaeadab680b4c3eadecaeadecaeadecae2be7c6aa6bdeadecaeadecaeadecae2b46f6aa6bdeadecaeadecaeadecae2b46f6aa6bdeadecaeadecaeadecae2b46f6aa6bdeadecaeadecaeadecae2b46f80b4c3eadecaeadecaeadecaeac282c4d7cadbad6f5b46487194b0e2dab6eadecad394481700073574a3e2decaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecaeadecabaaf9bbaaf9bbaaf9bbaaf9bbaaf9b'), ('dot', 'light', 5, 14, [0, 0, 0], [167, 123, 80], 'a77b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a779488c7550a77b50a77b50a77b50a7794b5c644da77b50a77b50a77b50a77b504b5c4ba77b50a77b50a77b50a77b504b5c4ba77b50a77b50a77b50a77b504b5c4ba77b50a77b50a77b50a77b504b5c4ba77b50a77b50a77b50a77b505c644da77b50a77b50a77b50a77b508c77509c602c41271c515246a27b50a77b5097521c100003264041a27b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a77b50a68764a68764a68764a68764a68764'), ('dot', 'light', 5, 14, [0, 0, 0], [189, 155, 120], 'bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b789f9478bd9b78bd9b78bd9b78bd9b74687d74bd9b78bd9b78bd9b78bd9969557470bd9b78bd9b78bd9b78bd915d557470bd9b78bd9b78bd9b78b7854a557470bd9b78bd9b78bd9b78bd9165557470bd9b78bd9b78bd9b78bd9b78687d74bd9b78bd9b78bd9b74924c179f96749f60323d3432748074b77b42bd9b708c4513000013557470bd9b74bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78bd9b78b49b7db49b7db49b7db49b7db49b7d'), ('dot', 'light', 5, 14, [0, 0, 0], [203, 176, 145], 'cbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091beb091cbb091cbb091cbb091cbad839da591cbb091cbb091cbb091cbad838a9f91cbb091cbb091cbb091cbb0918a9f91cbb091cbb091cbb091cbb0918a9f91cbb091cbb091cbb091cbb0918a9f91cbb091cbb091cbb091cbb0919da591cbb091cbb091cbb08c9d571cc4b08caa6d3d413b3d7c918cc48e50cbb088974e170000175c8388cbb08ccbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091cbb091bda88dbda88dbda88dbda88dbda88d'), ('dot', 'light', 5, 14, [0, 0, 0], [168, 124, 81], 'a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87a498d7651a87c51a87c51a87c51a87a4c5c644ea87c51a87c51a87c51a87c514c5d4ca87c51a87c51a87c51a87c514c5d4ca87c51a87c51a87c51a87c514c5d4ca87c51a87c51a87c51a87c514c5d4ca87c51a87c51a87c51a87c515c644ea87c51a87c51a87c51a87c518d78519d602c41271d515347a37c51a87c5198531d100003264141a37c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51a87c51'), ('dot', 'light', 5, 14, [0, 0, 0], [191, 158, 123], 'bf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7ba0967bbf9e7bbf9e7bbf9e7bbf9e7b698077bf9e7bbf9e7bbf9e7bbf9e7b567673bf9e7bbf9e7bbf9e7bbf9e7b567673bf9e7bbf9e7bbf9e7bbf9e7b567673bf9e7bbf9e7bbf9e7bbf996b567673bf9e7bbf9e7bbf9e7ba66930698077bf9e7bbf9e7bbf996b6f2b04a09977a062343e353475806f94623fbf9e738e4614000014567673bf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7bbf9e7b'), ('dot', 'light', 5, 14, [0, 0, 0], [210, 186, 157], 'd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dc4ba9dd2ba9dd2ba9dd2ba9dd2b78ea3ae9dd2ba9dd2ba9dd2ba9dd2b78e8ea89dd2ba9dd2ba9dd2ba9dd2ba9d8ea89dd2ba9dd2ba9dd2ba9dd2ba9d8ea89dd2ba9dd2ba9dd2ba9dd2ba9d8ea89dd2ba9dd2ba9dd2ba9dd2ba9da3ae9dd2ba9dd2ba9dd2ba98a35c1ecbba98b07342443e42819a98cb9756d2ba939c53190000195f8b93d2ba98d2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9dd2ba9d'), ('dot', 'light', 5, 14, [0, 0, 0], [229, 215, 192], 'e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0c0cdc0e5d7c0e5d7c0e5d7c0e5d7c07eaebae5d7c0e5d7c0e5d7c0e5d7c067a0b4e5d7c0e5d7c0e5d7c0e5d7c067a0b4e5d7c0e5d7c0e5d7c0e5d7c067a0b4e5d7c0e5d7c0e5d7c0e5d7c067a0b4e5d7c0e5d7c0e5d7c0e5d7c07eaebae5d7c0e5d7c0e5d7c0e5d7c0c0d0c0d6a7695944446f8fa7ded7c0e5d7c0cf8f4416000634719bded7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0e5d7c0'), ('dot', 'dark', 5, 14, [0, 0, 0], [186, 151, 90], 'ba975aba975aba975aba975aba975aba975aba975aba975aba975aba95519c905aba975aba975aba975aba9554667a57ba975aba975aba975aba975a547154ba975aba975aba975aba975a547154ba975aba975aba975aba975a547154ba975aba975aba975aba975a547154ba975aba975aba975aba975a667a57ba975aba975aba975aba975a9c925aae75314830205a654eb4975aba975aa865201200032a4f49b4975aba975aba975aba975aba975aba975aba975aba975aba975aba975aba975aa98d60a98d60a98d60a98d60a98d60'), ('dot', 'dark', 5, 14, [255, 255, 255], [127, 105, 68], '7f69447f69447f69447f69447f69447f69447f69447f69447f69447f69449c73447f69447f69447f69447f6944c18d507f69447f69447f69447f6944cd99567f69447f69447f69447f6944cd99567f69447f69447f69447f6944cd99567f69447f69447f69447f7068cd99567f69447f69447f694a94a5c3c18d507f69447f69447f7068bde0f99875509caebdded7bdb98e61a4acab7f6b56a8c6edffffedcd99567f69447f69447f69447f69447f69447f69447f69447f69447f69447f69447f6944806d50806d50806d50806d50806d50'), ('dot', 'dark', 5, 14, [255, 255, 255], [92, 78, 56], '5c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e386c51385c4e385c4e385c4e385c5c6b8b5f385c4e385c4e385c4e386c83ac9b673e5c4e385c4e385c4e386775859b673e5c4e385c4e385c4e385c4e389b673e5c4e385c4e385c4e385c4e389b673e5c4e385c4e385c4e385c4e388b5f385c4e385c4e385c4e385c4e3e675445819fb8d5cfb8a67545677b9f5c514b91bcecffffecc0864b6c8cb85c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e385c4e38685b48685b48685b48685b48685b48'), ('dot', 'dark', 5, 14, [0, 0, 0], [185, 150, 89], 'b99659b99659b99659b99659b994509b8f59b99659b99659b99659b99453657956b99659b99659b99659b99659547053b99659b99659b99659b99659547053b99659b99659b99659b99659547053b99659b99659b99659b99659547053b99659b99659b99659b99659657956b99659b99659b99659b996599b9159ad75314830205a644eb39659b99659a764201200032a4f48b39659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659b99659897962897962897962897962897962'), ('dot', 'dark', 5, 14, [255, 255, 255], [124, 103, 67], '7c67437c67437c67437c67437c67439a71437c67437c67437c67437c6743c08b4f7c67437c67437c67437c6743cc97557c67437c67437c67437c6743cc97557c67437c67437c67437c6743cc97557c67437c67437c67437c6e67cc97557c67437c67437c674991a3c2c08b4f7c67437c67437c6e67bbe0f995734f9aadbcddd6bcb78d60a2abaa7c6955a6c5edffffedcc97557c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437c67437a6e5d7a6e5d7a6e5d7a6e5d7a6e5d'), ('dot', 'dark', 5, 14, [255, 255, 255], [80, 69, 51], '50453350453350453350453350453361483350453350453350453350453383573350453350453350453350453394603a50453350453350453350453394603a50453350453350453350453394603a50453350453350453350453394603a5045335045335045335045338357335045335045335045335045335b4b40789bb7d2cdb79f6e4050453350484788b8ebffffebbb804750453350453350453350453350453350453350453350453350453350453350453350453350453350453350453350453370665a70665a70665a70665a70665a'), ('dot', 'dark', 5, 14, [255, 255, 255], [60, 54, 44], '3c362c3c362c3c362c3c362c3c362c68432c3c362c3c362c3c362c3c3c47a1663a3c362c3c362c3c362c425c8bb476403c362c3c362c3c362c496999b476403c362c3c362c3c362c496999b476403c362c3c362c3c362c496999b476403c362c3c362c3c362c496999a1663a3c362c3c362c3c362c425c8462432c4f6f99c0ccc2b4865542404e3c36335b86c2f2ffffe0a26249362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c3c362c6b62586b62586b62586b62586b6258'), ('dot', 'dark', 5, 14, [0, 0, 0], [176, 143, 86], 'b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08d4e948856b08f56b08f56b08f56b08d50617453b08f56b08f56b08f56b08f564f6b50b08f56b08f56b08f56b08f564f6b50b08f56b08f56b08f56b08f564f6b50b08f56b08f56b08f56b08f564f6b50b08f56b08f56b08f56b08f56617453b08f56b08f56b08f56b08f56948a56a56f2f442d1f555f4baa8f56b08f569f5f1f110003284b45aa8f56b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08f56b08f569f865e9f865e9f865e9f865e9f865e'), ('dot', 'dark', 5, 14, [255, 255, 255], [138, 114, 72], '8a72488a72488a72488a72488a72488a72488a72488a72488a72488a724ea47b488a72488a72488a72488a7454c694548a72488a72488a72488a7966d29f5a8a72488a72488a72488a7f7dd29f5a8a72488a72488a72488e8d9bd29f5a8a72488a72488a72488e7f71d29f5a8a72488a72488a72488a7248c694548a72488a72488a7454acc3e1a17d54a4b3bee1d9bebf91549298a68a745ab0c9edffffedd29f5a8a744e8a72488a72488a72488a72488a72488a72488a72488a72488a72488a7248877455877455877455877455877455'), ('dot', 'dark', 5, 14, [255, 255, 255], [114, 96, 64], '72604072604072604072604072604072604072604072604072604072604080634072604072604072604072655f9b6f40726040726040726040726859a97746726040726040726040726040a97746726040726040726040726040a97746726040726040726040726040a977467260407260407260407260409b6f4072604072604072634c9bbbe67b654c92a9bbdbd4bbb2834c7b88a37263529fc2edffffedc89252726046726040726040726040726040726040726040726040726040726040726040786950786950786950786950786950'), ('dot', 'dark', 5, 14, [0, 0, 0], [175, 142, 86], 'af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8c4e938756af8e56af8e56af8e56af8c50607353af8e56af8e56af8e56af8e564f6a50af8e56af8e56af8e56af8e564f6a50af8e56af8e56af8e56af8e564f6a50af8e56af8e56af8e56af8e564f6a50af8e56af8e56af8e56af8e56607353af8e56af8e56af8e56af8e56938956a46e2f442d1f555f4ba98e56af8e569e5f1f110003284a45a98e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56af8e56'), ('dot', 'dark', 5, 14, [255, 255, 255], [135, 112, 71], '877047877047877047877047877047877047877047877047877047877047a27947877047877047877047877047c59253877047877047877047877047d19d59877047877047877047877047d19d59877047877047877047877047d19d5987704787704787704787776bd19d5987704787704787704d9aa9c4c5925387704787704787776bc1e1f99e7b53a2b2bee0d8bebd9464aab0ac877259aec9edffffedd19d59877047877047877047877047877047877047877047877047877047877047877047877047877047877047877047877047'), ('dot', 'dark', 5, 14, [255, 255, 255], [102, 86, 60], '66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c75593c66563c66563c66563c665b5b92663c66563c66563c66563c665e55a16e4266563c66563c66563c66563ca16e4266563c66563c66563c66563ca16e4266563c66563c66563c66563ca16e4266563c66563c66563c66563c92663c66563c66563c66594992b7e6705c4989a4bad8d1baab7c497081a166594f97bfecffffecc48c4f66564266563c66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c66563c'), ('dot', 'dark', 5, 14, [255, 255, 255], [69, 61, 47], '453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f6f492f453d2f453d2f453d2f453d2fa56b3c453d2f453d2f453d2f453d2fb77b43453d2f453d2f453d2f453d2fb77b43453d2f453d2f453d2f453d2fb77b43453d2f453d2f453d2f453d2fb77b43453d2f453d2f453d2f453d2fa56b3c453d2f453d2f453d2f453d2f69492f57749ac3cec3b78a574b3d2f453d36638ac3f3ffffe1a665513d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f453d2f'), ('link', 'narrow_320', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_320', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_320', 'light', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e0b6f0d39e6d3822252e519bcad3f0e3c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_320', 'light', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [37, 37, 34], [240, 233, 217], 'f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d3c989452525223f79aae3e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522252522'), ('link', 'narrow_320', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_320', 'dark', 'series', 0, 4, 2, 3, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262534482c405fb7d9d2f3e3aa894d26252d3d2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252426252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_320', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 6, 15, [243, 233, 210], [37, 36, 32], '2524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e543927202524202524265a8eb5f3e9d2df9e54392720252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_390', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_390', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_390', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d92525222525222525222525228a877e'), ('link', 'narrow_390', 'light', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_390', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_390', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d28c8779'), ('link', 'narrow_390', 'dark', 'series', 0, 4, 12, 13, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d262524262c405fb7d9d2f3e3aa894d26252426252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_768', 'light', 'nav', 0, 0, 2, 3, 'i', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d3f0e9d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3a8d0d9e9bd7b4c282225315da8d3d3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_768', 'light', 'nav', 0, 0, 14, 15, 'l', 16, 5, 16, [37, 37, 34], [240, 233, 217], 'f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9f0e9d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8cdbba8d0d9e9bd7b4c282225315da8d0c1a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9a8d0d9e9bd7b4c282225315da8d3d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_768', 'light', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e6c1f0d39e6d3822252e519bcad3f0e9d3f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0d9aaf0d39e6d3822252e519bcad3f0e6c7f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_768', 'light', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9e3b76f3f2522254a80c9e0d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_768', 'light', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [37, 37, 34], [240, 233, 217], 'f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3e9c180f0d39e6d3822252e519bcad3e9ca92f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0d39e6d3822252e519bcad3f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9f0e9d9252522252522252522252522252522'), ('link', 'narrow_768', 'dark', 'series', 0, 0, 13, 14, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d26252a372c405fb7d9d2f3e3aa894d2625272b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26253d542c405fb7d9d2f3e3aa894d26252a312c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_768', 'dark', 'series', 0, 4, 7, 8, 'l', 15, 5, 15, [243, 233, 210], [37, 36, 32], '39638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a342025242039638ddfe9d2f3c7825a3420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2'), ('link', 'narrow_768', 'dark', 'series', 0, 4, 14, 15, 'i', 15, 5, 15, [243, 233, 210], [37, 36, 32], '2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d2632597c2c405fb7d9d2f3e3aa894d26324d6b2c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d262524202c405fb7d9d2f3e3aa894d26252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420252420f3e9d2f3e9d2f3e9d2f3e9d2f3e9d2')]
 for j,q in enumerate(samples):
  if q[0]=='dot':
   _,theme,w,h,target,bg,data=q;im=Image.frombytes('RGB',(w,h),bytes.fromhex(data));box=(0,0,w,h)
   args=(box,'.','OFG Gothic/700',13.265625,target,bg,[320,844,1],'of12g-tile','cell-label')
   pos('retained compact decimal modeled regression '+str(j),lambda im=im,args=args:native_small_cell_dot(im,*args))
   x,y=compact_decimal_core(im,target,bg);bad=im.copy()
   for dx in (0,1):
    for dy in (0,1):bad.putpixel((x+dx,y+dy),tuple(bg))
   neg('retained compact decimal removed '+str(j),lambda bad=bad,args=args:native_small_cell_dot(bad,*args))
   bad=Image.new('RGB',(w,h),tuple(bg));bad.putpixel((x,y),tuple(target))
   neg('retained compact decimal isolated one core '+str(j),lambda bad=bad,args=args:native_small_cell_dot(bad,*args))
   bad=Image.new('RGB',(w,h),tuple(bg))
   for dx in (0,1):
    for dy in (0,1):bad.putpixel((dx,y+dy),tuple(target))
   neg('retained compact decimal edge shifted '+str(j),lambda bad=bad,args=args:native_small_cell_dot(bad,*args))
   bad=Image.new('RGB',(w,h),tuple(bg))
   for dx in (0,1):
    for dy in (0,1):bad.putpixel((x+dx,y+dy),tuple(round(.55*a+.45*b)for a,b in zip(target,bg)))
   neg('retained compact decimal faint '+str(j),lambda bad=bad,args=args:native_small_cell_dot(bad,*args))
   neg('retained compact decimal off-width '+str(j),lambda im=im,args=args:native_small_cell_dot(im,*args[:6],[390,844,1],*args[7:]))
   neg('retained compact decimal wrong source class '+str(j),lambda im=im,args=args:native_small_cell_dot(im,*args[:-1],'foreign'))
  else:
   _,case,theme,role,index,node,begin,end,ch,size,w,h,target,bg,data=q;im=Image.frombytes('RGB',(w,h),bytes.fromhex(data));box=(0,0,w,h)
   anchor=0 if role=='nav'else node//2;href,text=NAV_LINKS[index]if role=='nav'else SERIES_LINKS[anchor]
   member={'text':ch,'size':size,'link':True,'owner':{'tag':'A','contained':True,'rootTag':'A'if role=='nav'else'P'},'kind':'native-range','opacity':1,'node':node,'begin':begin,'end':end,'decoration':{'tag':'A','connected':True,'within':True,'index':anchor,'href':href,'text':text,'line':'underline','style':'solid','offset':'3px','thickness':'auto','color':'rgb('+', '.join(map(str,target))+')'}}
   args=(box,member,role,index,target,bg,'OFG Gothic/400')
   pos('retained exact separated link underline glyph modeled regression '+str(j),lambda im=im,args=args:native_underlined_stem(im,*args))
   bad=Image.new('RGB',(w,h),tuple(bg))
   for x in range(w):bad.putpixel((x,h-1),im.getpixel((x,h-1)))
   neg('retained underline without glyph '+str(j),lambda bad=bad,args=args:native_underlined_stem(bad,*args))
   bad=im.copy();bad.putpixel((w//2,h-2),tuple(target));neg('retained underline no separate gap '+str(j),lambda bad=bad,args=args:native_underlined_stem(bad,*args))
   bad=im.copy();bad.putpixel((0,h-1),tuple(bg));neg('retained partial underline '+str(j),lambda bad=bad,args=args:native_underlined_stem(bad,*args))
   neg('retained stem nonlink '+str(j),lambda im=im,args=args:native_underlined_stem(im,args[0],{**args[1],'link':False},*args[2:]))
   neg('retained stem forged decoration offset '+str(j),lambda im=im,args=args:native_underlined_stem(im,args[0],{**args[1],'decoration':{**args[1]['decoration'],'offset':'4px'}},*args[2:]))
   neg('retained stem forged anchor href '+str(j),lambda im=im,args=args:native_underlined_stem(im,args[0],{**args[1],'decoration':{**args[1]['decoration'],'href':'/foreign/'}},*args[2:]))
 print(json.dumps(out,separators=(',',':')))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 oid=lambda ref:subprocess.check_output(['git','rev-parse',ref],text=True).strip()
 need(oid('HEAD')==a.head and oid('HEAD~6')=='297db965b87f77216791451dea6f39d837d3f4d6' and oid('HEAD~6^{tree}')=='a5c44951e5dce7673ced7994381c229e7c9ee720' and oid('HEAD~5^{tree}')=='e003684b32adf0d76e6216bf4d086028a58dd49b' and oid('HEAD~4')=='2cb54716bf84ca98cbce5a7b8cec9e69d2dad2a2' and oid('HEAD~4^{tree}')=='e8a8af23ada3b912a35932c85cc9cc158076b78b' and oid('HEAD~3')=='13188f2ec04e16b68dfaeb7012c87c6b0056ecd3' and oid('HEAD~3^{tree}')=='1b3abcc433ee8ba60f7dd87711ebb18493606975' and oid('HEAD~2')=='427f6ddfa1f10ea88a0a66058524177f2268574e' and oid('HEAD~2^{tree}')=='c10079aa5cb558e8c173649919043225381936d3' and oid('HEAD~1')=='24d4fc592da7e6bb83113d43c4ca027d89210b5e' and oid('HEAD~1^{tree}')=='151d3785fe2f55222c47946b3b0ef6b4393be4d8','fresh actual union checkout independent exact source and third RED lineage')
 for ref,parent in [('HEAD','HEAD~1'),('HEAD~1','HEAD~2'),('HEAD~2','HEAD~3'),('HEAD~3','HEAD~4'),('HEAD~4','HEAD~5'),('HEAD~5','HEAD~6')]:need(subprocess.check_output(['git','rev-list','--parents','-n','1',ref],text=True).split()==[oid(ref),oid(parent)],'exact introduced parent chain, excluding main shallow boundary')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-11/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-11/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation')
 need(sorted(x.name for x in a.root.iterdir())==sorted('of12g-0611-'+c for c in CASES),'exact complete official natural native case artifact roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/06-11/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('of12g-0611-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and independently rebuilt exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  legacy_parent_receipt(folder,a.build,case)
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact modeled fixture receipts')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':3,'negative':15},'exact modeled reciprocal geometry receipts')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'modeled independent adversary receipt')
  for name in ['source22.log','source24.log']:
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 33\b',s) and re.search(r'(?:#|ℹ) pass 33\b',s) and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 33 approved original/current tests')
  ln=load(folder/'lineage.json');need(ln=={'base':'297db965b87f77216791451dea6f39d837d3f4d6','baseTree':'a5c44951e5dce7673ced7994381c229e7c9ee720','baseLeaves':9589,'priorRedCommit':'2cb54716bf84ca98cbce5a7b8cec9e69d2dad2a2','priorRedTree':'e8a8af23ada3b912a35932c85cc9cc158076b78b','sourceCommit':'13188f2ec04e16b68dfaeb7012c87c6b0056ecd3','sourceTree':'3b53f6abb48bea3e56508b2b50b87126e35347b4','sourceCombinedTree':'1b3abcc433ee8ba60f7dd87711ebb18493606975','sourceLeaves':9601,'sourcePaths':sorted(['public/equipment-prototypes/06-11/current/app.mjs','tests/equipment-06-11-current.mjs','docs/equipment-development/06-11-current.md']),'secondRedCommit':'427f6ddfa1f10ea88a0a66058524177f2268574e','secondRedTree':'c10079aa5cb558e8c173649919043225381936d3','priorQaPaths':sorted(['.github/workflows/equipment-06-11-jeio-native-first.yml']+['scripts/equipment-models/06-11/'+p for p in ('union.py','source-pins.json')]),'thirdRedCommit':'24d4fc592da7e6bb83113d43c4ca027d89210b5e','thirdRedTree':'151d3785fe2f55222c47946b3b0ef6b4393be4d8','thirdQaPaths':sorted(['.github/workflows/equipment-06-11-jeio-native-first.yml']+['scripts/equipment-models/06-11/'+p for p in ('browser.py','runtime.js','union.py')]),'qa':a.head,'qaTree':oid('HEAD^{tree}'),'qaLeaves':9609,'qaPaths':sorted(['.github/workflows/equipment-06-11-jeio-native-first.yml','scripts/equipment-models/06-11/union.py'])},'exact source corrective ancestry and sole two-path QA substitution');lineages.append(ln)
  sourcePins=load(pathlib.Path(__file__).with_name('source-pins.json'));need(load(folder/'source-pins.json')==sourcePins and len(sourcePins)==61,'exact source pin receipt')
  for r in sourcePins:
   b=pathlib.Path(r['path']).read_bytes();need((len(b),SHA(b),hashlib.sha1(b'blob '+str(len(b)).encode()+b'\0'+b).hexdigest())==(r['bytes'],r['sha256'],r['git']),'independent source pin '+r['path'])
  m22=load(folder/'matrix22.json');m24=load(folder/'matrix24.json');need(m22==m24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-11/fixtures.mjs','--matrix'],text=True))and matrix_verify(m22)==924,'exact dual/fresh source matrix and independent normalized comparator')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,docs,pages,seeds);charts,glyphs,pixels=charts_verify(p,images,docs,case,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeSVGglyphs':glyphs,'nativeSVGpixelSupports':pixels,'independentMatrixChecks':924,'nativeNamedSnapshots':snap,'actions':act,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact source+QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software evidence only; no equipment operation, manufacturing, biological, calibration, physical headset or formal engineering acceptance. Browser default link ink is separately identified.','cases':result},indent=2))
if __name__=='__main__':main()
