"""Strict independent native artifact verifier. Positive modeled fixtures are not actual evidence."""
import argparse,hashlib,json,math,pathlib,urllib.parse,re,functools
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/06-03/current/';KEY='bts.06-03.inert-mask-traveler.v1';CASES=('normal','authority','consent','gl','visual','narrow','integrity')
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(p.read_text())
def need(q,m):
 if not q:raise AssertionError(m)
def canon(x):return json.dumps(x,sort_keys=True,separators=(',',':'),ensure_ascii=False)
def state(raw):
 s={'phase':'empty','design':'staircase','filter':'ideal','threshold':50,'spacing':1,'carrier':'TRAY-A','layer':0,'point':'P-01','revision':0,'output':None}
 if raw is None:return s
 d=json.loads(raw);need(canon(d)==raw and set(d)=={'schema','station','model','events'} and d['schema']==KEY and d['station']=='06-03' and d['model']=='lx-detached-mask-1' and len(d['events'])<=128,'canonical journal')
 for i,e in enumerate(d['events'],1):
  need(set(e)=={'seq','action','payload'} and type(e['seq']) is int and e['seq']==i,'journal sequence');a,v=e['action'],e['payload'];phase=s['phase'];s['revision']=i
  if a=='point':need(v in ['P-01','P-02','P-03'],'point');s[a]=v
  elif a in ('design','filter','threshold','spacing','carrier'):
   options={'design':['staircase','aperture'],'filter':['ideal','neighbor'],'threshold':[25,50,75],'spacing':[1,2,3],'carrier':['TRAY-A','TRAY-B']};need(phase=='empty' and v in options[a] and type(v)==type(options[a][0]) and v!=s[a],'edit');s[a]=v
  else:
   need(v is None,'action payload')
   if a=='place':need(phase=='empty','place');s.update(phase='placed',layer=0,output=None)
   elif a=='begin':need(phase=='placed','begin');s['phase']='reviewing'
   elif a=='next':need(phase=='reviewing' and s['layer']<4,'next');s['layer']+=1;s['phase']='complete' if s['layer']==4 else 'reviewing'
   elif a=='pause':need(phase=='reviewing','pause');s['phase']='paused'
   elif a=='resume':need(phase=='paused','resume');s['phase']='reviewing'
   elif a=='release':need(phase=='complete','release');s['phase']='released';s['output']={k:s[k] for k in ('carrier','revision','design','filter','threshold','spacing')};s['output']['completed']=4
   elif a=='recover':need(phase not in ['empty','released'],'recover');s.update(phase='empty',layer=0,output=None)
   elif a=='clear':need(phase=='released','clear');s.update(phase='empty',layer=0,output=None)
   else:raise AssertionError('unknown action')
  need(i<128 or s['phase'] in ['empty','released'],'terminal reserve')
 return s
def occupancy(s):
 out=[]
 for z in range(4):
  board=[[0]*24 for _ in range(14)]
  def rect(x,y,w,h):
   for yy in range(y,y+h):
    for xx in range(x,x+w):board[yy][xx]=1
  if z<3:
   if s['design']=='staircase':
    w=2+z;g=1+z;rect(2,3,w,8);rect(2+w+g,3,w,8);rect(15,2+z,w,2);rect(15,4+z,w+2,2);rect(15,6+z,w+4,2)
   else:
    rect(3,2,16,10)
    for y in range(4,10):
     for x in range(8-z,13+z):board[y][x]=0
  n=0
  for y in range(14):
   for x in range(24):
    v=100*board[y][x] if s['filter']=='ideal' else 60*board[y][x]+10*sum(board[yy][xx] for xx,yy in ((x-1,y),(x+1,y),(x,y-1),(x,y+1)) if 0<=xx<24 and 0<=yy<14)
    n+=v>=s['threshold']
  out.append(n)
 return out
REQUIRED={ROOT+x for x in ('index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','station.css')}|{'/equipment/06-03/cellink-lumen-x-gen3.glb','/equipment/06-03/interactions.json','/equipment/06-03/solver.mjs','/simulations/crystal-palace/working-models/06-03.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/fonts/bodoni/BodoniMT-Compressed.ttf'}
LEGACY='/simulations/equipment/06-03/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
def exact_body(origin,r,v,body,q,server,legacy=False):
 url=urllib.parse.urlsplit(r['url']);path=url.path+'index.html' if url.path.endswith('/') else url.path
 need(r['url']==v['url'] and r['method']=='GET' and v['status']==200 and url.scheme==origin.scheme and url.netloc==origin.netloc and not url.fragment and path==body['path'] and (url.query in ('','viewer-theme=1') or legacy and (path,url.query) in (('/styles/theme.css','v=2'),('/scripts/theme.js','v=3'))),'actual URL/body ownership')
 need(r['loader']==v['loader'] and (v['frame'] is None or r['frame']==v['frame']),'actual request response frame/loader')
 exact=(body.get('bytes'),body.get('sha256'))==(q['bytes'],q['sha256'])
 bom=path==ORBIT and body.get('representation')=='decoded-text' and (body.get('bytes'),body.get('sha256'))==(38794,TEXT_SHA) and (q['bytes'],q['sha256'])==(38797,BOM_SHA) and (server['bytes'],server['sha256'])==(38797,BOM_SHA)
 need((exact or bom) and body.get('representation') in ('decoded-text','base64-bytes'),'exact actual body '+path)
 return path
def transport(p,pins,reader=load):
 need(set(pins)==REQUIRED|{LEGACY},'full exact resource pin roster')
 for name,v in pins.items():
  if name==LEGACY:continue
  s=pathlib.Path('public'+name).read_bytes();need((len(s),SHA(s))==(v['sourceBytes'],v['sourceSha256']),'exact checked-out source pin '+name)
 pages=reader(p/'transport.json');server=reader(p/'orbit-server.json');need(pages and server and server['status']==200 and server['bytes']==38797 and server['sha256']==BOM_SHA and server['bom']=='efbbbf','exact real raw BOM delivery')
 docs={};legacy=False;ready=0;total=0
 for page in pages:
  origin=urllib.parse.urlsplit(page['origin']);need(origin.scheme=='http' and origin.hostname=='127.0.0.1' and origin.port and not origin.path and not origin.query and not origin.fragment and server['url']==page['origin']+ORBIT,'exact loopback origin')
  observed={};requests=page['requests'];responses=page['responses'];finished=page['finished'];failures=page['failures']
  need(set(responses)<=set(requests) and set(finished)<=set(requests) and set(page['bodies'])<=set(responses) and set(page['serverBodies'])<=set(page['bodies']) and all(x['requestId'] in requests for x in failures),'exact native transport event accounting')
  owners={}
  for d in page['documents']:
   f=d['frame']
   for id in d['ids']:need(id not in owners,'duplicate native request document ownership');owners[id]=d
  need(set(owners)<=set(requests),'actual known request identities')
  icons={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
  # Exact source declarations only: Layout.astro contains Schola family,
  # Twentieth Century and Newston faces; title-typography.css declares Futura.
  # Bodoni is already in REQUIRED. All added paths remain legacy-only and are
  # checked against actual raw checked-out bytes and native response/finish.
  legacy_raw={'/equipment/06-03/original-front.svg','/equipment/06-03/original-work.svg','/fonts/futura/Futura-Book.ttf','/fonts/newston/Newston-Regular.ttf','/fonts/newston/Newston-Regular.otf','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/tex-gyre-schola/texgyreschola-italic.otf','/fonts/tex-gyre-schola/texgyreschola-bolditalic.otf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf'}
  for id,req in requests.items():
   u=urllib.parse.urlsplit(req['url'])
   if u.scheme in ('http','https'):
    need(u.scheme==origin.scheme and u.netloc==origin.netloc,'foreign native HTTP request forbidden')
    body=page['bodies'].get(id);named=u.path+'index.html' if u.path.endswith('/') else u.path
    d=owners.get(id);legacy_doc=d is not None and urllib.parse.urlsplit(d['frame']['url']).path=='/simulations/equipment/06-03/simulator/'
    # Implicit favicon can have no loader identity; every other HTTP request
    # must have a unique retained native document and complete body.
    need((d is not None or named in icons) and id in responses and id in finished and not any(x['requestId']==id for x in failures) and body is not None,'unaccounted native HTTP request '+named)
    if named in pins:q=pins[named]
    else:
     generated=legacy_doc and bool(re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',named))
     generated=generated or legacy_doc and named=='/search-index.json'
     need(named in icons or legacy_doc and named in legacy_raw or generated,'unrecognized native legacy/current resource '+named)
     q=page['serverBodies'].get(id);need(q and q['path']==named,'actual exact server file bytes '+named)
     if not generated:
      raw=pathlib.Path('public'+named).read_bytes();need(q['bytes']==len(raw) and q['sha256']==SHA(raw),'legacy/icon raw source pin '+named)
    path=exact_body(origin,req,responses[id],body,q,server,legacy_doc);observed[id]=path;total+=1
   elif u.scheme=='blob':
    need(req['url'].startswith('blob:'+page['origin']+'/'),'foreign native blob URL')
    owners_blob=[x for d in page['documents'] for x in d['evidence']['blobs'] if x['url']==req['url']]
    need(len(owners_blob)==1 and owners_blob[0]['size']==owners_blob[0]['bytes'] and re.fullmatch(r'[0-9a-f]{64}',owners_blob[0]['sha256']) and owners_blob[0]['revoked']>owners_blob[0]['ordinal'],'native source/download blob lifecycle')
    row=owners_blob[0];mime=row['mime'];need(mime in ('text/javascript','application/json','application/octet-stream','image/png'),'bounded native blob MIME')
    if mime=='text/javascript':need((row['bytes'],row['sha256'])==(pins['/equipment/06-03/solver.mjs']['bytes'],pins['/equipment/06-03/solver.mjs']['sha256']),'original source blob exact')
    elif mime in ('application/json','application/octet-stream'):
     need(any(x.is_file() and len(x.read_bytes())==row['bytes'] and SHA(x.read_bytes())==row['sha256'] for x in [p/'released-export.json',p/'released-report.json',p/'forensic.utf16le']),'native blob download receipt exact')
    else:need(id in owners and urllib.parse.urlsplit(owners[id]['frame']['url']).path=='/simulations/equipment/06-03/simulator/','legacy native image blob only')
    # Native module fetch completes; download navigation may report ERR_ABORTED.
    fail=[x for x in failures if x['requestId']==id];need(id in finished or mime in ('application/json','application/octet-stream') and len(fail)==1 and fail[0].get('errorText')=='net::ERR_ABORTED','accounted native Blob terminal')
   elif u.scheme=='data':
    need(req['url'].startswith('data:image/') and id in finished,'bounded native embedded image receipt')
   else:need(req['url']=='about:blank','foreign native non-HTTP request forbidden')
  need(set(observed)==set(page['bodies']) and all(i in observed for i in page['serverBodies']),'complete retained HTTP native body roster')
  need(page['documents'],'native document receipts')
  for d in page['documents']:
   f=d['frame'];url=urllib.parse.urlsplit(f['url']);identity=(page['id'],f['loaderId'])
   need(identity not in docs and url.scheme==origin.scheme and url.netloc==origin.netloc and not url.query and not url.fragment,'document identity')
   ids=[i for i,v in page['requests'].items() if v['loader']==f['loaderId'] and v['frame']==f['id']];need(d['ids']==ids,'exact native document request ids')
   paths={observed[i] for i in ids if i in observed};ev=d['evidence'];need(ev['snapshot']['url']==f['url'],'actual evidence URL/native frame');docs[identity]=ev
   if url.path=='/simulations/equipment/06-03/simulator/':need(LEGACY in paths,'exact native legacy');legacy=True;continue
   need(url.path==ROOT and ROOT+'index.html' in paths,'exact current native main document')
   for id in ids:
    req=page['requests'][id];u=urllib.parse.urlsplit(req['url'])
    if u.scheme in ('http','https'):
     named=u.path+'index.html' if u.path.endswith('/') else u.path
     need(id in observed and (named in icons or named in REQUIRED),'unaccounted current source HTTP request '+named)
   if ev['snapshot']['draws']<=0:continue
   need(REQUIRED<=paths,'per document complete native source '+str(REQUIRED-paths));ready+=1
   ctx={x['id']:x for x in d['contexts'] if x.get('auxData',{}).get('isDefault') is True and x.get('auxData',{}).get('frameId')==f['id'] and x['origin']==page['origin']}
   need(len(ctx)==1,'native default context')
   sol=pins['/equipment/06-03/solver.mjs'];parsed=[x for x in page['scripts'] if x.get('isModule') is True and x.get('bytes')==sol['bytes'] and x.get('sha256')==sol['sha256'] and x['executionContextId'] in ctx and x['url'].startswith('blob:'+page['origin']+'/')]
   need(len(parsed)==1,'exact original parsed module current frame')
   blobs=[x for x in ev['blobs'] if x['url']==parsed[0]['url'] and x['mime']=='text/javascript' and x['size']==x['bytes']==sol['bytes'] and x['sha256']==sol['sha256'] and x['revoked']>x['ordinal']];need(len(blobs)==1,'exact source blob creation/revocation in native current frame')
 need(ready>0,'no actual admitted document')
 return docs,pages,legacy,total
def png(p,r):
 f=p/r['file'];need(f.is_file() and SHA(f.read_bytes())==r['sha256'],'native PNG exact bytes');im=Image.open(f).convert('RGB');need(list(im.size)==r['bitmap'] and im.width>0 and im.height>0,'actual bitmap identity');return im
def same(a,b):return a['page']==b['page'] and a['loader']==b['loader'] and a['frame']==b['frame']
def document(docs,s):return docs[(s['page'],s['loader'])]
def delta(docs,a,b,action=None,payload=None,selector=None):
 need(same(a,b) and b['writes']==a['writes']+1 and b['raw']!=a['raw'],'actual one-write transition')
 q=document(docs,a);w=q['writes'][a['writes']];need(w['before']==a['raw'] and w['raw']==b['raw'] and a['ordinal']<w['ordinal']<=b['ordinal'],'actual native storage write raw/order')
 live=[l for l in q['leases'] if l['granted'] is True and l['name']==KEY and l['options']=={'mode':'exclusive','ifAvailable':True} and l['callback']<=a['ordinal'] and (l['released'] is None or l['released']>b['ordinal'])]
 need(len(live)==1 and w['modal'] is False,'actual exclusive live write lease and closed native modal')
 if action:
  need(a['authority']==b['authority']==w['authority']=='true' and a['modal'] is False and b['modal'] is False,'actual typed source write authority')
  before={'schema':KEY,'station':'06-03','model':'lx-detached-mask-1','events':[]} if a['raw'] is None else json.loads(a['raw'])
  after=json.loads(b['raw']);old=state(a['raw']);new=state(b['raw'])
  expected={**before,'events':before['events']+[{'seq':old['revision']+1,'action':action,'payload':payload}]}
  need(after==expected and b['raw']==canon(expected) and new['revision']==old['revision']+1,'exact canonical prior history and one typed journal event')
 else:
  # Explicit replacement only follows a native consent dialog. A readable
  # corrupt journal is repairable under the same granted lease although its
  # DOM authority indicator remains false until replacement is committed.
  need(a['modal'] is True and b['modal'] is False and b['authority']=='true' and a['authority']==w['authority'] and a['authority'] in ('true','false'),'actual consent replacement authority/modal state')
  try:state(a['raw']);valid=True
  except (AssertionError,ValueError,TypeError,KeyError):valid=False
  need((a['authority']=='true') is valid and any(m['type']=='close' and a['ordinal']<m['ordinal']<w['ordinal'] for m in q['modal']),'actual normal versus corrupt repair and native consent closure')
 if selector:need(any(e['trusted'] is True and a['ordinal']<e['ordinal']<w['ordinal'] and selector(e) for e in q['events']),'trusted source input before exact native write')
 return w
def check_geometry(p,images,rays,docs):
 a=load(p.parent/'geometry22.json');b=load(p.parent/'geometry24.json');need(a==b,'dual exact reciprocal geometry results')
 models=[x for x in images if x['kind']=='model'];need([x['name'] for x in a['images']]==[x['name'] for x in models] and [x['name'] for x in a['rays']]==[x['name'] for x in rays],'exact geometry image/action roster')
 cameras={}
 for r,g in zip(models,a['images']):
  im=png(p,r);s=r['scene'];q=r['snapshot'];ev=document(docs,q);need(g['asset']==s['asset'] and g['view']==s['view'] and g['raw']==q['raw']==s['raw'] and g['sourceCount']==(24 if s['asset']=='direct' else 40) and s['authority']==(q['authority']=='true') and q['ready']=='true' and q['draws']>0,'actual scene current source identity')
  need(r['theme'] in ('light','dark') and r['matte']['shared']==r['matte']['css']==('#e8dfce' if r['theme']=='light' else '#302f2d'),'actual selected theme')
  native=r['native'];a0,b0=native['before'],native['after'];need((native['page'],native['loader'],native['frame'])==(q['page'],q['loader'],q['frame']) and native['beforeScene']==native['afterScene']==s and native['beforeGeometry']==native['afterGeometry']=={k:v for k,v in r['geometry'].items() if k!='samples'} and a0['raw']==b0['raw']==q['raw'] and a0['authority']==b0['authority']==q['authority'] and a0['writes']==b0['writes']==q['writes'] and a0['ready']==b0['ready']==q['ready']=='true' and a0['url']==b0['url']==q['url']==ev['snapshot']['url'] and a0['ordinal']<=b0['ordinal']<=q['ordinal']<=ev['snapshot']['ordinal'] and a0['at']<=b0['at']<=q['at'],'actual screenshot current document/scene/ray geometry/authority before and after')
  matte=bytes.fromhex(r['matte']['shared'][1:]);c=r['matte']['clear'];need(c in ev['clears'] and c['ordinal']<=q['ordinal'] and max(abs(x-y/255) for x,y in zip(c['rgba'][:3],matte))<=2/255 and abs(c['rgba'][3]-1)<1e-6,'actual native clear color')
  samples=r['geometry']['samples'];need(len(samples)==len(g['samples'])==81,'exact reciprocal pixel grid')
  vp=r.get('nativeViewport');clip=None
  if vp:
   box=r['geometry']['canvas'];clip=[math.ceil(box['x']),math.ceil(box['y']),math.floor(box['x']+box['width']),math.floor(box['y']+box['height'])];need(vp['file']==f"model-viewport-{r['name']}-{vp['sha256']}.png" and vp['clip']==clip and vp['bitmap']==r['viewport'][:2] and 0<=clip[0]<clip[2]<=vp['bitmap'][0] and 0<=clip[1]<clip[3]<=vp['bitmap'][1],'exact narrow model native interior clip');comp=png(p,vp);need(im.size==(clip[2]-clip[0],clip[3]-clip[1]) and ImageChops.difference(comp.crop(clip),im).getbbox() is None,'exact narrow model viewport pixel crop')
  fg=bg=fh=bh=0
  for k,(v,h) in enumerate(zip(samples,g['samples'])):
   x=[.08,.185,.29,.395,.5,.605,.71,.815,.92][k%9];y=[.08,.185,.29,.395,.5,.605,.71,.815,.92][k//9];px=round(x*(im.width-1));py=round(y*(im.height-1))
   need(abs(v['px']-px)<=1 and abs(v['py']-py)<=1 and v['owner']=='lx-model' and list(im.getpixel((v['px'],v['py'])))==v['rgb'],'native exact PNG pixel')
   if clip:need(v['cx']==clip[0]+v['px']+.5 and v['cy']==clip[1]+v['py']+.5,'exact screen pixel for native ray')
   d=max(abs(x-y) for x,y in zip(v['rgb'],matte));need((h is None)==(v['hit'] is None),'actual reciprocal pixel owner')
   if h is not None:fh+=1;fg+=d>5
   else:bh+=1;bg+=d<=3
  need(fg>=2 and bg>=2 and fg>=fh*.65 and bg>=bh*.65,'actual model silhouette/clear witness')
  signature=(r['theme'],tuple(s['camera']),tuple(s['projection']),s['asset'])
  if r['sha256'] in cameras:need(cameras[r['sha256']]==signature,'reused unrelated image across differing metric views')
  cameras[r['sha256']]=signature
 for r,g in zip(rays,a['rays']):
  h=r['hit'];need(g['hit']['action']==h['action'] and g['hit']['source']==h['source'] and g['hit']['originalName']==h['originalName'],'independent ray ownership')
  action=h['action'];act='point' if action.startswith('point:') else action;payload=action.split(':',1)[1] if act=='point' else None
  w=delta(docs,r['before'],r['after'],act,payload)
  q=document(docs,r['before']);events=[e for e in q['events'] if e['trusted'] and e['id']=='lx-model' and e['type'] in ('pointerdown','pointerup') and e['pointerType']=='mouse' and e['raw']==r['before']['raw'] and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and r['before']['ordinal']<e['ordinal']<w['ordinal']]
  need(any(x['type']=='pointerdown' and x['buttons']==1 and any(y['type']=='pointerup' and y['buttons']==0 and y['pointerId']==x['pointerId'] and y['ordinal']>x['ordinal'] for y in events) for x in events),'actual native mouse pair reciprocal')
 return len(models),len(rays)
def roles_expected():
 return {
 'kicker':('.head .kicker','BTS Gothic',['BIOFABRICATION · 06-03 · DOCUMENTARY EXHIBIT']),
 'title':('.head h1','BTS Condensed',['CELLINK LUMEN X Gen 3']),
 'intro':('.head p:not(.kicker)','BTS Century',['A fixed, unpowered documentary enclosure and its original detached coordinate diagram, alongside a separate digital layer-mask and carrier demonstration. Inspect the more detailed historical closed model without inventing its interior.']),
 'section-title':('#source-title,#study-title','BTS Gothic',['Metric documentary geometry','Detached digital mask study']),
 'model-field':('#lx-field,#lx-feature,#lx-distance','BTS Century',[None,'Select a visible original surface or detached virtual control.','P-01 (3, 4) · 5 abstract diagram units']),
 'toolbar':('#lx-current > .toolbar button,.visual-grid .toolbar button','BTS Gothic',['Original source + teaching bench','Detailed historical cabinet','Whole assembly','Front','Rear','Side','Top','Cabinet','Original desk','Detached masks','Layer stack','P-01','P-02','P-03','Place tray','Begin review','Next layer','Pause','Resume','Release','Recover staged tray','Clear released tray']),
 'edit-label':('.edit-grid label','BTS Gothic',['Mask set','Digital score','Score threshold','Layer separation (sample units)','Virtual carrier']),
 'edit-select':('.edit-grid select','BTS Gothic',['Three layer staircase','Ideal binary','50','1','TRAY-A']),
 'data-label':('.data dt','BTS Century',['Phase','Journal revision','Carrier','Completed layers','Occupancy','Digital comparison','Dark control']),
 'data-value':('.data dd','BTS Gothic',['released','7','TRAY-A','4 / 4 · next display 4','0 occupied sample cells · 234 committed across layers','Exact binary footprint','All-dark control remains empty']),
 'caption':('.mask-grid figcaption','BTS Gothic',['Input binary mask','Predicted digital occupancy']),
 'chart-head':('#lx-chart thead th','BTS Century',['Layer','Mask cells','Solid cells','Added','Removed','Components','Empty gap / nominal gap','Footprint','Record']),
 'chart-cell':('#lx-rows td','BTS Century',[str(x) for row in [[1,56,56,0,0,3,'1/1','Exact','Committed'],[2,78,78,0,0,3,'2/2','Exact','Committed'],[3,100,100,0,0,3,'3/3','Exact','Committed'],['4 · dark control',0,0,0,0,0,'—','Exact','Committed']] for x in row]),
 'records-title':('.records h2','BTS Gothic',['Exact virtual journal']),
 'records-action':('.records button','BTS Gothic',['Download journal / forensic units','Download detached geometry report','Import parked / released journal','Repair readable damaged journal']),
 'records-description':('.records p','BTS Century',['One cooperative local writer. Stale or unreadable state withdraws the exhibit. An unfinished tray can be recovered explicitly; a released report survives reload. Historical cabinet inspection never mutates the journal.']),
 'reference-title':('.evidence h2','BTS Gothic',['Source boundaries']),
 'reference-text':('.evidence > p','BTS Century',['Manufacturer documents a layer-by-layer DLP system with 414 × 373 × 451 mm chassis, 35 µm nominal XY pixel pitch and 68 × 38 × 100 mm nominal build volume. These are product specifications, not a reproduction of an installed machine or measured fabrication performance. The nominal product geometry is separate from the teaching grid.','A public Gen 3 operator manual was not verified; the manufacturer brochure is linked as a brochure, not a manual. No actual operating parameters, instrument control, optical exposure, material or biological processing, sterility, cell viability or manufacturing outcome are modeled.','Original direct GLB · Historical installed GLB archive · Original interaction archive · Original readout and references.']),
 'reference-head':('.evidence th','BTS Century',['Documentary item','Source','Scope']),
 'reference-cell':('.evidence td','BTS Century',['Closed enclosure and display','Manufacturer Gen 3 brochure','Original/inferred exterior only; no powered hardware.','Nominal envelope, technology and build field','Manufacturer product page','Published nominal specifications.','Successive projected layer image principle','Manufacturer mechanism description','Conceptual relationship only, no exposure or photoink recipe.','Independent DLP literature','Published LUMEN X+ lattice study','Earlier generation, not Gen 3 specifications; evidence for the layerwise concept only.']),
 'footer':('footer p','BTS Century',['All new tray, mask, outline, sample cells and control keys are authored independent teaching geometry, not observed components of a LUMEN X. No native Palace or physical headset verification is claimed.'])}
FONT_PATHS={'BTS Gothic':'public/fonts/urw-base35/URWGothic-Demi.otf','BTS Century':'public/fonts/urw-base35/C059-Roman.otf','BTS Condensed':'public/fonts/bodoni/BodoniMT-Compressed.ttf'}
@functools.lru_cache(maxsize=2048)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);return im.crop(im.getbbox())
@functools.lru_cache(maxsize=16384)
def template_shape(font,text,size):
 refs=[font_ref(font,text,size,s) for s in [1,2,4]]
 return [(im.width,im.height,sum(v!=0 for v in im.getdata())/(im.width*im.height),{i for i,v in enumerate(im.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}) for im in refs]
def member_glyph_fit(im,box,text,font,size,target,bg):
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
 if best<.28 and text in ('.',',','-'):
  # A tiny punctuation stroke can coexist with adjacent anti-aliased stems
  # in the outward-rounded DOM Range. Identify its connected native core,
  # anchored to the member center and expected vertical band, and compare
  # against the same pinned font shape, never waive the glyph proof.
  W,H=region.size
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
    if abs(cx-W/2)>max(1,W*.35) or not ((.52<=cy<=.94) if text in ('.',',') else (.27<=cy<=.77)):continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:best=max(best,score)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back
def overview_verify(p,x,model,docs):
 initial=x['initial'];native=x['native'];q=model['snapshot'];ev=document(docs,native);before=native['before'];scene=model['scene']
 need((native['page'],native['loader'],native['frame'])==(q['page'],q['loader'],q['frame']) and native['scene']==scene and before['raw']==q['raw'] and before['authority']=='true' and before['writes']==0 and before['ordinal']<=q['ordinal'] and before['at']<=q['at'],'actual overview native source owner')
 r=initial['rect'];width,height,dpr=initial['viewport'];box=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])]
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']['connected'] is True and dpr==1 and 0<=box[0]<box[2]<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']=={'x':r['x'],'y':r['y'],'width':r['w'],'height':r['h']},'exact native overview invariant rectangle')
 out=png(p,x);need(out.size==(box[2]-box[0],box[3]-box[1]) and x['tiles'],'actual overview exact full extent')
 row=box[1];last=before
 for i,t in enumerate(x['tiles']):
  need(t['file']==f"overview-tile-{x['name']}-{i:02d}-{t['sha256']}.png" and t['bitmap']==[width,height],'native overview viewport identity')
  pre,post=t['before'],t['after'];a,b=t['beforeState'],t['afterState'];need(pre==post and all(pre[k]==initial[k] for k in initial if k!='scroll') and t['beforeScene']==t['afterScene']==scene and t['frame']==native['frame'] and t['loader']==native['loader'] and a['raw']==b['raw']==q['raw'] and a['authority']==b['authority']=='true' and a['writes']==b['writes']==0 and a['url']==b['url']==ev['snapshot']['url'] and last['ordinal']<=a['ordinal']<=b['ordinal']<=q['ordinal'] and last['at']<=a['at']<=b['at']<=q['at'],'actual native overview stable tile/layout/current custody')
  sx,sy=pre['scroll'];need(sx==0 and type(sy)is int and sy<=row<sy+height,'exact native overview scroll row')
  end=min(box[3],sy+height);clip=[box[0],row-sy,box[2],end-sy];dest=[0,row-box[1]]
  need(t['clip']==clip and t['dest']==dest and end>row,'exact non-overlapping native overview row coverage')
  im=png(p,t);want=im.crop(clip);got=out.crop((0,dest[1],out.width,dest[1]+want.height));need(ImageChops.difference(want,got).getbbox() is None,'exact actual viewport pixels compose full overview')
  row=end;last=b
 need(row==box[3],'native overview complete bottom extent')
def role_verify(p,roles,images,docs):
 expected=roles_expected();by={(x['width'],x['mode'],x['role'],x['ordinal']):x for x in roles};need(len(by)==len(roles)==6*sum(len(v[2]) for v in expected.values()),'complete actual narrow role roster')
 signatures={};actual_composed={}
 for width in (390,768,1024):
  for mode in ('light','dark'):
   model=next(x for x in images if x['name']==f'{width}-{mode}-model');s=model['scene'];field=2/s['projection'][0]*1000
   for role,(selector,font,texts) in expected.items():
    for i,text in enumerate(texts):
     r=by[(width,mode,role,i)];expected_text=text if text is not None else f'{field:.1f} mm documentary viewport · {field:.1f} mm current field; detached cells unitless'
     need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png' and r['selector']==selector and r['text']==expected_text and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['scroll']['doc']<=width+1 and r['scroll']['body']<=width+1,'exact native role content/font/viewport '+role)
     native=r['native'];before,after=native['before'],native['after'];q=model['snapshot'];ev=document(docs,native)
     need((native['page'],native['loader'],native['frame'])==(q['page'],q['loader'],q['frame']) and native['scene']==s and before['raw']==after['raw']==q['raw'] and before['authority']==after['authority']=='true' and before['writes']==after['writes']==q['writes']==0 and before['phase']==after['phase']=='released' and before['ready']==after['ready']=='true' and q['ordinal']<=before['ordinal']<=after['ordinal']<=ev['snapshot']['ordinal'] and before['url']==after['url']==ev['snapshot']['url'],'native role current document/scene/raw custody bracket')
     identity=r['identity'];tags={'kicker':'P','title':'H1','intro':'P','section-title':'H2','model-field':'P','toolbar':'BUTTON','edit-label':'LABEL','edit-select':'SELECT','data-label':'DT','data-value':'DD','caption':'FIGCAPTION','chart-head':'TH','chart-cell':'TD','records-title':'H2','records-action':'BUTTON','records-description':'P','reference-title':'H2','reference-text':'P','reference-head':'TH','reference-cell':'TD','footer':'P'}
     ids={'section-title':['source-title','study-title'],'model-field':['lx-field','lx-feature','lx-distance'],'data-value':['lx-phase','lx-revision','lx-carrier','lx-layer','lx-footprint','lx-agreement','lx-dark'],'records-action':['lx-export','lx-report','lx-import','lx-repair']}
     need(identity['connected'] is True and identity['ordinal']==i and identity['tag']==tags[role] and identity['id']==(ids[role][i] if role in ids else ''),'actual exact role DOM owner identity')
     need(before['at']<=after['at'] and before['at']>=q['at'] and any(x['granted'] is True and x['name']==KEY and x['options']=={'mode':'exclusive','ifAvailable':True} and x['callback']<=before['ordinal'] and (x['released'] is None or x['released']>after['ordinal']) for x in ev['leases']),'actual role native current writer lease')
     rect=r['rect'];need(rect['w']>=r['size']*.5 and rect['h']>=r['size']*.5 and (r['table'] is not None or (rect['x']>=-1 and rect['x']+rect['w']<=width+1)),'actual role geometry')
     full=r['composed'];need(full['file']==f"role-composed-{width}-{mode}-{full['sha256']}.png" and full['bitmap']==[width,844],'exact native full compositor identity')
     if full['file'] not in actual_composed:actual_composed.clear();actual_composed[full['file']]=png(p,full)
     compositor=actual_composed[full['file']];need(full['sha256']==SHA((p/full['file']).read_bytes()),'native full compositor digest')
     clip=[max(0,math.floor(rect['x'])),max(0,math.floor(rect['y'])),min(width,math.ceil(rect['x']+rect['w'])),min(844,math.ceil(rect['y']+rect['h']))]
     if r['table']:
      t=r['table'];clip=[max(clip[0],math.floor(t['x'])),max(clip[1],math.floor(t['y'])),min(clip[2],math.ceil(t['x']+t['w'])),min(clip[3],math.ceil(t['y']+t['h']))]
     need(full['clip']==clip and clip[0]<clip[2] and clip[1]<clip[3],'native actual clipping geometry')
     im=png(p,r);want=compositor.crop(clip);need(im.size==want.size and ImageChops.difference(im,want).getbbox() is None,'role PNG exact native composed crop')
     signature=(r['text'],mode,font,r['bitmap'][0],r['bitmap'][1])
     if r['sha256'] in signatures:need(signature==signatures[r['sha256']],'unrelated reused role PNG')
     signatures[r['sha256']]=signature
     paper=[240,233,217] if mode=='light' else [37,36,32];ink=[37,37,34] if mode=='light' else [243,233,210]
     selected=role=='toolbar' and i in (0,10,11);disabled=(role=='toolbar' and 14<=i<=20) or role=='edit-select' or role=='records-action' and i==3
     need(identity['disabled'] is disabled and (identity['selected']=='true') is selected,'actual role selected and disabled source state')
     target=paper if selected else ink;bg=ink if selected else paper
     if disabled:target=[round(.52*a+.48*b) for a,b in zip(target,paper)]
     members=r['members'];need(members and ''.join(re.sub(r'\s+','',m['text']) for m in members)==re.sub(r'\s+','',expected_text),'exact native character/member roster')
     previous={};core=0
     for m in members:
      need(max(abs(a-b) for a,b in zip(m['ink'],target))<=1 and m['owner']['contained'] is True and isinstance(m['owner']['tag'],str) and m['owner']['rootTag']==identity['tag'] and m['owner']['rootId']==identity['id'] and m['owner']['roleOrdinal']==i,'native role member owner and source palette')
      need(m['kind']==('native-select-band' if role=='edit-select' else 'native-range') and type(m['node']) is int and type(m['begin']) is int and type(m['end']) is int and m['begin']>=previous.get(m['node'],0) and m['end']-m['begin']==len(m['text'].encode('utf-16le'))//2,'native member offset continuity')
      previous[m['node']]=m['end'];need(m['w']>0 and m['h']>=r['size']*.5 and m['x']>=clip[0]-1 and m['x']+m['w']<=clip[2]+1,'native member horizontally within actual composed clip')
      if m['y']<clip[1]-1 or m['y']+m['h']>clip[3]+1:
       need(role=='title' and m['y']+m['h']/2>=clip[1] and m['y']+m['h']/2<clip[3] and 0<=math.floor(m['y'])<math.ceil(m['y']+m['h'])<=844,'native title line-height overhang only')
       outside=[compositor.getpixel((xx,yy)) for yy in range(math.floor(m['y']),math.ceil(m['y']+m['h'])) if not clip[1]<=yy<clip[3] for xx in range(max(0,math.floor(m['x'])),min(width,math.ceil(m['x']+m['w'])))]
       need(outside and all(max(abs(a-b) for a,b in zip(pixel,bg))<=12 for pixel in outside),'actual title overhang contains background only; no clipped glyph ink')
      box=[max(clip[0],math.floor(m['x'])),max(clip[1],math.floor(m['y'])),min(clip[2],math.ceil(m['x']+m['w'])),min(clip[3],math.ceil(m['y']+m['h']))]
      strict,_=ink_support(compositor,box,m['text'],font,r['size'],target,bg);core+=strict
     need(core>0,'actual role retains original strict 45-color core support')
def model_role(r,asset,view,raw):
 need(r['kind']=='model' and r['scene']['asset']==asset and r['scene']['view']==view and r['scene']['raw']==r['snapshot']['raw']==raw,'exact expected native named model role/raw')
def published_pins(first,expected):
 need(set(expected)==REQUIRED and {k:v for k,v in first.items() if k!=LEGACY}==expected and set(first)==REQUIRED|{LEGACY},'independent rederived served transformations exact')
def verify_inventory(folder,case,revision,run):
 m=load(folder/'artifact-inventory.json');q=load(folder/'runner.json')
 actual={}
 for p in folder.rglob('*'):
  if p.is_file() and p!=folder/'artifact-inventory.json':
   path=p.relative_to(folder).as_posix();need(not p.is_symlink(),'artifact no linked files');b=p.read_bytes();actual[path]={'bytes':len(b),'sha256':SHA(b)}
 need(m=={'runner':q,'files':actual} and q['QA_CASE']==case and q['GITHUB_RUN_ID']==run and q['GITHUB_RUN_ATTEMPT']=='1' and q['GITHUB_SHA']==revision and q['GITHUB_REF']=='refs/heads/equipment/qa-06-03-lumenx-native-tile-4efe70' and q['GITHUB_JOB']=='capture' and q['RUNNER_OS']=='Linux' and q['RUNNER_ARCH']=='X64' and q['RUNNER_NAME'],'official exact runner/case/complete artifact file roster')
 prior=load(folder/'prior-actual-run.json');jobs=load(folder/'prior-actual-jobs.json');need(prior['id']==52996376975 and prior['head_sha']=='4efe70383621f4642750a974641ceca2f7ab84ad' and prior['head_branch']=='equipment/qa-06-03-lumenx-first-6bb137' and prior['event']=='push' and prior['run_attempt']==1 and prior['status']=='completed' and prior['conclusion']=='failure' and jobs['total_count']==len(jobs['jobs'])==8 and {j['name'] for j in jobs['jobs'] if j['conclusion']=='success'}=={f'capture ({c})' for c in CASES} and {j['name'] for j in jobs['jobs'] if j['conclusion']=='failure'}=={'aggregate'},'exact official actual RED predecessor and seven positive capture jobs')
 return len(actual)
def verify_case(folder,case,revision):
 p=folder/'browser';status=load(p/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'actual capture status')
 seeds=load(folder/'node22-seeds.json');need(seeds==load(folder/'node24-seeds.json'),'exact dual seeds')
 docs,pages,legacy,bodies=transport(p,load(folder/'dist-pins.json'))
 snaps=load(p/'snapshots.json');raws=load(p/'raws.json');r=load(folder/'replay22.json');need(r==load(folder/'replay24.json') and len(r)==len(raws) and len(r)>0,'actual raw replay roster')
 for x,y in zip(raws,r):need(x['name']==y['name'] and x['raw']==y['raw'] and state(x['raw'])==y['state'] and occupancy(y['state'])==[q['occupied'] for q in y['report']['geometry']['layers']],'independent actual raw arithmetic')
 for s in snaps:need((s['page'],s['loader']) in docs and s['ordinal']<=docs[(s['page'],s['loader'])]['snapshot']['ordinal'],'native snapshot ownership')
 def one(n):
  a=[x for x in snaps if x['name']==n];need(len(a)==1,'missing/duplicate specific actual stage '+n);return a[0]
 def pair(n):return one(n+':before'),one(n+':after')
 def terminal(q):return q['authority']=='false' and q['phase']=='unknown' and q['hidden'] is True and q['ready'] is None and q['controlsDisabled'] is True
 def lease(q,want):return any(l['granted'] is want and l['name']==KEY and l['options']=={'mode':'exclusive','ifAvailable':True} for l in document(docs,q)['leases'])
 def local(q,old,new):return [x for x in document(docs,q)['storage'] if x['trusted'] is True and x['local'] is True and x['key']==KEY and x['oldValue']==old and x['newValue']==new]
 def events(q):return document(docs,q)['events']
 def raw(k):return seeds[k]['raw']
 images=load(p/'images.json');rays=load(p/'rays.json');roles=load(p/'roles.json');need(len({x['file'] for x in images})==len(images) and all(x['file']==x['name']+'.png' for x in images),'exact named native screenshot roster')
 need({x.name for x in p.glob('*.png')}==({x['file'] for x in images+roles}|{x['composed']['file'] for x in roles}|{t['file'] for x in images for t in x.get('tiles',[])}|{x['nativeViewport']['file'] for x in images if 'nativeViewport' in x}) and len({x['file'] for x in images+roles})==len(images)+len(roles),'exact complete native screenshot inventory')
 for x in images:png(p,x)
 models,nr=check_geometry(p,images,rays,docs)
 if case=='normal':
  expectedViews=[('initial-direct','direct','whole'),('original-desk','direct','desk'),('history-whole','history','whole'),('history-front','history','front'),('history-rear','history','rear'),('released-stack','direct','stack')]
  need([(x['name'],x['scene']['asset'],x['scene']['view']) for x in images]==expectedViews and models==6 and not roles,'exact normal ordered model PNG view roster')
  im=images;need(len(rays)==15,'exact normal ray roster before binding');need(im[0]['scene']['raw'] is None and im[0]['snapshot']['writes']==0 and im[1]['scene']['raw']==rays[2]['after']['raw'] and all(x['scene']['raw']==im[1]['scene']['raw'] for x in im[2:5]) and im[5]['scene']['raw']==one('released')['raw'] and all(same(im[0]['snapshot'],x['snapshot']) for x in im) and all(im[i]['snapshot']['ordinal']<=im[i+1]['snapshot']['ordinal'] for i in range(5)),'exact ordered normal source view/raw custody')
  for x,(_,asset,view) in zip(images,expectedViews):model_role(x,asset,view,x['scene']['raw'])
  wanted=['point-P01','point-P02','point-P03','place','begin','next1','pause','resume','next2','next3','next4','release','clear','place2','recover'];need([x['name'] for x in rays]==wanted and legacy,'native current route plus all 15 ordered 3D source actions')
  for i,x in enumerate(rays):
   action=x['hit']['action'];expected='point:P-0'+str(i+1) if i<3 else re.sub(r'\d+$','',wanted[i]);need(action==expected and x['hit']['source']==(i<3),'exact expected actual action owner')
  a,b=one('history-before'),one('history-after');need(a['raw']==b['raw'] and a['writes']==b['writes'] and all(x['scene']['asset']=='history' and x['snapshot']['actionControlsDisabled'] is True for x in images if x['name'].startswith('history-')),'passive historical scene raw stable')
  a,b=one('released'),one('reloaded');s=state(a['raw']);need(s['phase']=='released' and s['point']=='P-03' and occupancy(s)==[56,78,100,0] and a['raw']==b['raw'] and not same(a,b) and b['authority']=='true' and lease(b,True),'released exact native reload/lease')
  need((p/'released-export.json').read_text()==a['raw'],'actual exact downloaded journal');report=load(p/'released-report.json');need(report['state']==s and report['canonicalInput']==a['raw'] and report['geometry']['occupiedCommitted']==234 and [x['occupied'] for x in report['geometry']['layers']]==[56,78,100,0],'actual native exact report')
  need(any(e['trusted'] and e['id']=='lx-export' and e['type']=='click' for e in events(a)) and any(e['trusted'] and e['id']=='lx-report' and e['type']=='click' for e in events(a)),'native export/report gestures')
  need(any(x['trusted'] and x['raw']==a['raw'] for page in pages for x in page['pagehide']),'actual trusted pagehide custody')
 elif case=='authority':
  need(not images and not rays and not roles,'authority exact no image scope')
  a,b,c,d=one('owner-before'),one('peer-before'),one('owner-withdrawn'),one('successor')
  need(a['authority']=='true' and b['authority']=='false' and a['raw']==b['raw']==raw('a') and a['page']!=b['page'] and lease(a,True) and lease(b,False),'real initial lease owner and reader')
  need(same(a,c) and terminal(c) and c['raw']==raw('b') and c['writes']==a['writes'] and any(x['current']==raw('b') for x in local(c,raw('a'),raw('b'))),'actual native peer transition')
  need(any(x['before']==raw('a') and x['raw']==raw('b') for x in document(docs,b)['external']),'actual external peer write')
  need(any(l['granted'] and l['released'] is not None for l in document(docs,c)['leases']) and d['authority']=='true' and d['raw']==raw('b') and d['page']==c['page'] and not same(c,d) and lease(d,True),'actual released native lease successor')
  a,b,c=one('aba-owner-before'),one('aba-peer-before'),one('aba-withdrawn');need(a['raw']==b['raw']==c['raw']==raw('a') and a['authority']=='true' and b['authority']=='false' and terminal(c) and same(a,c) and c['writes']==a['writes'],'actual equal-byte ABA withdrawal')
  ev=local(c,raw('a'),raw('b'));need(any(x['current']==raw('b') and x.get('controlledRestore')==raw('a') for x in ev) and any(x['before']==raw('b') and x['raw']==raw('a') for x in document(docs,c)['external']) and any(x['before']==raw('a') and x['raw']==raw('b') for x in document(docs,b)['external']),'actual genuine two native actors and controlled restore')
 elif case=='consent':
  need(not images and not rays and not roles,'consent exact no image scope')
  a=one('B-wins:modal');q=document(docs,a);files={x['name']:x for x in q['files']};expected={'A.json':raw('a').encode(),'B.json':raw('b').encode(),'A2.json':raw('a').encode(),'B2.json':raw('released').encode(),'cancel-stale.json':raw('a').encode(),'BOM.json':b'\xef\xbb\xbf'+raw('a').encode()}
  need(set(files)==set(expected) and len(q['files'])==6,'exact actual file identities')
  for n,v in expected.items():
   f=files[n];need((p/n).read_bytes()==v and f['size']==f['bytes']==len(v) and f['sha256']==SHA(v) and f['selection']==[{'name':n,'size':len(v),'same':True}] and f['ordinal']<f['nativeResolved']<f['delivered'],'actual native file byte and identity')
   for typ in ('input','change'):need(any(e['type']==typ and e['trusted'] and e['id']=='lx-file' and e['files']==[{'name':n,'size':len(v)}] and e['ordinal']<f['ordinal'] for e in q['events']),'trusted native file event '+n)
  for old,new,label,wanted,reject in [('A.json','B.json','B-wins',raw('b'),False),('A2.json','B2.json','B2-wins',raw('released'),True)]:
   a,b=one(label+':modal'),one(label+':affirmed');f,g=files[old],files[new];need(f['ordinal']<g['ordinal']<g['delivered']<f['delivered']<=a['ordinal'] and f['rejected'] is reject and g['rejected'] is False and a['modal'] is True and b['modal'] is False and b['raw']==wanted,'actual chooser order and current modal')
   stale=one('deliver:'+old+':after');prior=one('deliver:'+old+':before')
   need(same(prior,stale) and same(stale,a) and prior['ordinal']<f['delivered']<=stale['ordinal']<=a['ordinal'] and prior['at']<stale['at']<a['at'] and prior['raw']==stale['raw']==a['raw'] and prior['writes']==stale['writes']==a['writes'] and prior['modal'] is stale['modal'] is a['modal'] is True,'exact stale native delivery observed before later affirmative modal snapshot')
   w=delta(docs,a,b,selector=lambda e:e['type']=='click' and e['id']=='lx-affirm');need(any(m['type']=='open'  and g['delivered']<m['ordinal']<f['delivered'] and m['raw']==a['raw'] for m in q['modal']) and any(m['type']=='close' and a['ordinal']<m['ordinal']<w['ordinal'] for m in q['modal']),'exact native consent open/close timing')
  c=one('cancel-retired');f=files['cancel-stale.json'];need(c['raw']==raw('released') and c['writes']==2 and not c['modal'] and any(e['trusted'] and e['type']=='cancel' and e['id']=='lx-file' and f['ordinal']<e['ordinal']<f['delivered'] for e in q['events']),'genuine native chooser cancel retires delayed read')
  d=one('bom-refused');need(d['raw']==c['raw'] and d['writes']==c['writes'] and not d['modal'] and d['status'].startswith('Import refused:') and len([m for m in q['modal'] if m['type']=='open'])==2 and len(q['writes'])==2,'actual BOM refused without mode/write')
 elif case=='gl':
  need(len(images)==models==1 and images[0]['name']=='gl-before' and images[0]['scene']['asset']=='direct' and images[0]['scene']['view']=='whole' and images[0]['scene']['raw']==raw('released') and not rays and not roles,'exact GL actual image')
  a,b,c,d=(one(x) for x in ('gl-before','gl-lost','gl-settled','gl-reopened'));need(a['raw']==b['raw']==c['raw']==d['raw']==raw('released') and a['contextCount']==b['contextCount']==c['contextCount']==d['contextCount']==1 and a['nativeLost'] is False and b['nativeLost'] is True and terminal(b) and terminal(c) and a['writes']==b['writes']==c['writes']==0 and b['draws']==c['draws'] and a['draws']>0 and d['draws']>0 and d['nativeLost'] is False and d['authority']=='true' and not same(c,d) and lease(d,True),'actual GL terminal, preserved raw and new native graphics')
  need(any(e['trusted'] and e['type']=='webglcontextlost' and e['id']=='lx-model' and a['ordinal']<e['ordinal']<=b['ordinal'] for e in events(b)) and any(x['trusted'] and x['raw']==c['raw'] for page in pages for x in page['pagehide']),'actual native context loss and pagehide')
 elif case=='visual':
  wanted={f'{t}-{a}-{v}' for t in ('light','dark') for a,vs in [('direct',('whole','front','rear','side','top','case','desk','mask','stack')),('history',('whole','front','rear','side','top','case'))] for v in vs}
  need(len(images)==models==30 and {x['name'] for x in images}==wanted and not rays and not roles,'exact 30 native view roster')
  for x in images:need(x['name']==f"{x['theme']}-{x['scene']['asset']}-{x['scene']['view']}" and x['scene']['raw']==raw('released') and x['snapshot']['writes']==0,'native visual theme/view/raw ownership')
 elif case=='narrow':
  need(len(images)==42 and models==6 and {x['name'] for x in images}=={f'{w}-{t}-{v}' for w in (390,768,1024) for t in ('light','dark') for v in ('model','chart','header','controls','records','references','footer')},'exact native narrow overview roster')
  overview={}
  selectors={'model':'#lx-model','chart':'#lx-chart','header':'.head','controls':'.visual-grid > section:nth-child(2)','records':'.records','references':'.evidence','footer':'footer'}
  firstText={'chart':'Input binary mask','header':'CELLINK LUMEN X Gen 3','controls':'Detached digital mask study','records':'Exact virtual journal','references':'Source boundaries','footer':'All new tray, mask'}
  for x in images:
   w,t,k=x['name'].split('-');need(x['viewport']==[int(w),844,1] and x['theme']==t and x['selector']==selectors[k] and abs(x['elementBox']['width']-x['bitmap'][0])<=2 and abs(x['elementBox']['height']-x['bitmap'][1])<=2,'actual narrow overview viewport/theme/element')
   need(x['kind']==('model' if k=='model' else 'text-overview'),'exact named narrow model role')
   if k!='model':
    need(firstText[k] in x['text'] and x['sha256'] not in overview,'unique actual overview source text/image');overview[x['sha256']]=x['name'];overview_verify(p,x,next(m for m in images if m['name']==f'{w}-{t}-model'),docs)
  for x in images:
   if x['kind']=='model':model_role(x,'direct','stack',raw('released'));need('nativeViewport' in x and x['scene']['asset']=='direct' and x['scene']['view']=='stack' and x['scene']['raw']==raw('released') and x['snapshot']['raw']==raw('released') and x['snapshot']['authority']=='true' and x['snapshot']['writes']==0,'exact native narrow current view/raw/lease')
  role_verify(p,roles,images,docs)
 elif case=='integrity':
  need(len(images)==models==1 and images[0]['name']=='alternate-stack' and images[0]['scene']['asset']=='direct' and images[0]['scene']['view']=='stack' and images[0]['scene']['raw']==raw('alternate') and not rays and not roles,'exact alternate actual image')
  a=one('denied');need(terminal(a) and a['draws']==0 and a['writes']==0 and a['exportDisabled'] and document(docs,a)['denials'],'actual storage denial no false empty')
  a,b=one('forensic-before'),one('forensic-after');need(a['raw']==b['raw']=='readable damaged journal' and a['repairDisabled'] and a['reportDisabled'] and not b['repairDisabled'] and a['writes']==b['writes']==0 and (p/'forensic.utf16le').read_bytes()==a['raw'].encode('utf-16le'),'actual forensic export exact')
  need(any(e['trusted'] and e['id']=='lx-export' and e['type']=='click' and a['ordinal']<e['ordinal']<=b['ordinal'] for e in events(a)),'genuine forensic export click')
  a,b=one('repair:modal'),one('repair:affirmed');need(a['modal'] and b['raw']==raw('a') and a['raw']=='readable damaged journal','actual repair modal/raw');delta(docs,a,b,selector=lambda e:e['type']=='click' and e['id']=='lx-affirm')
  f=document(docs,a)['files'];need(len(f)==1 and f[0]['name']=='repair.json' and f[0]['sha256']==SHA(raw('a').encode()) and f[0]['selection'][0]['same'],'actual repair File identity')
  a=one('paused-reload');need(a['raw']==raw('paused') and a['resumeDisabled'] and not a['recoverDisabled'],'explicit staged recovery controls')
  c,d=pair('recover');delta(docs,c,d,'recover',None,lambda e:e['action']=='recover' and e['type']=='click');need(state(d['raw'])['phase']=='empty','actual explicit recover')
  a,b=one('synthetic-before'),one('synthetic-after');need(a['raw']==b['raw'] and a['writes']==b['writes']==0 and any(not e['trusted'] and e['action']=='place' and a['ordinal']<e['ordinal']<=b['ordinal'] for e in events(a)),'actual synthetic refusal')
  for k,v in [('design','aperture'),('filter','neighbor'),('threshold','75'),('spacing','2'),('spacing','3'),('carrier','TRAY-B')]:
   a,b=pair('edit:'+k+':'+v);delta(docs,a,b,k,int(v) if v.isdigit() else v,lambda e:e['type']=='change' and e['tag']=='SELECT' and e['edit']==k and e['value']==v)
  a=one('alternate-released');need(a['raw']==raw('alternate') and occupancy(state(a['raw']))[-1]==0 and a['writes']==13,'exact native full alternate workflow')
  ordered=[q for q in snaps if same(q,a) and re.fullmatch(r'(place|begin|next|release):(before|after)',q['name'])]
  names=['place','begin','next','next','next','next','release'];need(len(ordered)==14,'all actual alternate action stages')
  for i,k in enumerate(names):
   c,d=ordered[2*i:2*i+2];need(c['name']==k+':before' and d['name']==k+':after','exact alternate ordered state stages');delta(docs,c,d,k,None,lambda e:e['type']=='click' and e['action']==k)
 return {'case':case,'nativeBodies':bodies,'modelPNGs':models,'rays':nr,'roles':len(roles),'snapshots':len(snaps),'nativeDocuments':len(docs)}
def main():
 p=argparse.ArgumentParser();p.add_argument('evidence',nargs='?');p.add_argument('--revision');p.add_argument('--expected-pins');p.add_argument('--run');p.add_argument('--selftest');a=p.parse_args()
 if a.selftest:
  seeds=load(pathlib.Path(a.selftest));need(set(seeds)=={'blank','a','b','paused','released','alternate'},'fixture roster')
  for v in seeds.values():need(state(v['raw'])==v['state'] and occupancy(v['state'])==[x['occupied'] for x in v['report']['geometry']['layers']],'independent modeled state and occupancy')
  bad=['{}','null',seeds['a']['raw']+' ',seeds['a']['raw'].replace('P-02','P-04'),seeds['a']['raw'].replace('"seq":1','"seq":2'),seeds['a']['raw'].replace('06-03','06-02'),seeds['a']['raw'].replace('"payload":"P-02"','"payload":null'),seeds['released']['raw'].replace('"action":"place"','"action":"next"')]
  for x in bad:
   try:state(x)
   except (AssertionError,ValueError,TypeError,KeyError):continue
   raise AssertionError('modeled malformed record accepted')
  origin=urllib.parse.urlsplit('http://127.0.0.1:1234');r={'url':'http://127.0.0.1:1234'+ORBIT,'method':'GET','loader':'L','frame':'F'};v={'url':r['url'],'status':200,'loader':'L','frame':'F'};pin={'bytes':38797,'sha256':BOM_SHA};body={'path':ORBIT,'bytes':38794,'sha256':TEXT_SHA,'representation':'decoded-text'}
  need(exact_body(origin,r,v,body,pin,pin)==ORBIT and exact_body(origin,r,v,{**body,**pin},pin,pin)==ORBIT,'modeled exact raw/text positives')
  bad_transport=[({**r,'url':'http://127.0.0.1:1234/unrelated'},{**v,'url':'http://127.0.0.1:1234/unrelated'},body,pin), (r,v,{**body,'representation':'base64-bytes'},pin),(r,v,{**body,'sha256':'0'*64},pin),(r,{**v,'loader':'other'},body,pin),(r,v,body,{'bytes':38797,'sha256':'0'*64}),(r,v,{**body,'bytes':38793},pin)]
  for rr,vv,bb,qq in bad_transport:
   try:exact_body(origin,rr,vv,bb,qq,pin)
   except AssertionError:continue
   raise AssertionError('modeled invalid native transport accepted')
  # Modeled source journal append and the exact rewritten-history adversary.
  before=seeds['a']['raw'];original=json.loads(before);good=canon({**original,'events':original['events']+[{'seq':2,'action':'point','payload':'P-01'}]});forged=json.loads(good);forged['events'][0]['payload']='P-03';forged=canon(forged)
  a0={'page':0,'loader':'L','frame':'F','raw':before,'writes':0,'ordinal':1,'authority':'true','modal':False}
  live={'granted':True,'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'callback':1,'released':None}
  def modeled_delta(raw,authority='true',leases=None,modal=False):
   a={**a0,'authority':authority};b0={**a,'raw':raw,'writes':1,'ordinal':3};doc={(0,'L'):{'writes':[{'before':before,'raw':raw,'ordinal':2,'authority':authority,'modal':modal}],'events':[],'leases':[live] if leases is None else leases}};return delta(doc,a,b0,'point','P-01')
  modeled_delta(good)
  try:modeled_delta(forged)
  except AssertionError:pass
  else:raise AssertionError('modeled rewritten prior history accepted')
  for args in [(good,'false'),(good,'true',[]),(good,'true',[{**live,'released':2}]),(good,'true',[{**live,'callback':2}]),(good,'true',[live],True)]:
   try:modeled_delta(*args)
   except AssertionError:continue
   raise AssertionError('modeled unauthorized typed write accepted')
  for auth in ('true','false'):
   start={**a0,'authority':auth,'modal':True,'raw':before if auth=='true' else 'readable damaged journal','ordinal':0};end={**start,'authority':'true','modal':False,'raw':good,'writes':1,'ordinal':3};repairlease={**live,'callback':0};doc={(0,'L'):{'writes':[{'before':start['raw'],'raw':good,'ordinal':2,'authority':auth,'modal':False}],'events':[],'leases':[repairlease],'modal':[{'type':'close','ordinal':1}]}}
   delta(doc,start,end)
   for badstart,badend,badlease in [(start,end,[]),({**start,'modal':False},end,[repairlease]),(start,{**end,'authority':'false'},[repairlease])]:
    doc[(0,'L')]['leases']=badlease
    try:delta(doc,badstart,badend)
    except AssertionError:continue
    raise AssertionError('modeled unauthorized consent replacement accepted')
  # Modeled font fixtures, not native browser evidence. Native role gate also
  # requires actual composed PNG, Range member and current document receipts.
  glyphs=['A','I','.', 'fi'];bg=[240,233,217];fg=[37,37,34]
  for text in glyphs:
   f=ImageFont.truetype(FONT_PATHS['BTS Century'],20);im=Image.new('RGB',(64,36),tuple(bg));ImageDraw.Draw(im).text((5,4),text,font=f,fill=tuple(fg));bbox=f.getbbox(text);ink_support(im,(max(0,5+bbox[0]-2),0,min(64,5+bbox[2]+2),36),text,'BTS Century',20,fg,bg)
  for text in ['.','·']:
   f=ImageFont.truetype(FONT_PATHS['BTS Century'],15);im=Image.new('RGB',(22,22),tuple(bg));ImageDraw.Draw(im).text((3,1),text,font=f,fill=tuple(fg));bbox=f.getbbox(text);ink_support(im,(max(0,3+bbox[0]-2),0,min(22,3+bbox[2]+2),22),text,'BTS Century',15,fg,bg)
  invalid=[Image.new('RGB',(64,36),tuple(fg)),Image.new('RGB',(64,36),tuple(bg))]
  edge=Image.new('RGB',(64,36),tuple(bg));ImageDraw.Draw(edge).text((1,4),'I',font=ImageFont.truetype(FONT_PATHS['BTS Century'],20),fill=tuple(fg));invalid.append(edge);invalid.append(Image.new('RGB',(64,36),tuple(bg)))
  ImageDraw.Draw(invalid[1]).rectangle((8,7,24,26),fill=tuple(fg))
  for im in invalid:
   try:ink_support(im,(0,0,64,36),'A','BTS Century',20,fg,bg)
   except AssertionError:continue
   raise AssertionError('modeled nonglyph filled rectangle accepted')
  # Positive native-shaped receipt with all known HTTP bodies and exact source
  # module Blob identity; modeled negative variants exercise actual transport,
  # not a mock that bypasses the production verification predicate.
  import copy
  origin='http://127.0.0.1:1234';pins={}
  for path in REQUIRED:
   b=pathlib.Path('public'+path).read_bytes();pins[path]={'bytes':len(b),'sha256':SHA(b),'sourceBytes':len(b),'sourceSha256':SHA(b)}
  pins[LEGACY]={'bytes':1,'sha256':SHA(b'x')}
  requests={};responses={};bodies={};finished={}
  for i,path in enumerate(sorted(REQUIRED)):
   k=str(i);u=origin+(ROOT if path==ROOT+'index.html' else path);requests[k]={'url':u,'method':'GET','loader':'L','frame':'F'};responses[k]={'url':u,'status':200,'loader':'L','frame':'F'};bodies[k]={'path':path,'representation':'base64-bytes','bytes':pins[path]['bytes'],'sha256':pins[path]['sha256']};finished[k]={'encodedDataLength':pins[path]['bytes'],'timestamp':1}
  sol=pins['/equipment/06-03/solver.mjs'];blob='blob:'+origin+'/solver';server={'url':origin+ORBIT,'status':200,'bytes':38797,'sha256':BOM_SHA,'bom':'efbbbf'}
  page={'id':0,'origin':origin,'requests':requests,'responses':responses,'bodies':bodies,'finished':finished,'failures':[],'serverBodies':{},'documents':[{'frame':{'url':origin+ROOT,'loaderId':'L','id':'F'},'ids':list(requests),'contexts':[{'id':1,'origin':origin,'auxData':{'isDefault':True,'frameId':'F'}}],'evidence':{'snapshot':{'url':origin+ROOT,'draws':1},'blobs':[{'url':blob,'mime':'text/javascript','size':sol['bytes'],'bytes':sol['bytes'],'sha256':sol['sha256'],'ordinal':1,'revoked':2}]}}],'scripts':[{'isModule':True,'bytes':sol['bytes'],'sha256':sol['sha256'],'executionContextId':1,'url':blob}]}
  def native_probe(value):return transport(pathlib.Path('modeled'),pins,reader=lambda p:[value] if p.name=='transport.json' else server)
  need(native_probe(page)[3]==len(REQUIRED),'positive modeled native roster')
  tests=[]
  # Full transport positive for both source-pinned Schola faces actually
  # present in local source review scope. The exact Layout and main tree pin
  # also enumerate the remaining finite legacy-only face URLs above.
  def legacy_font(value,path,body,owner='legacy'):
   i='font-'+path;u=origin+path;loader,frame=('LL','LF') if owner=='legacy' else ('L','F')
   value['requests'][i]={'url':u,'method':'GET','loader':loader,'frame':frame};value['responses'][i]={'url':u,'status':200,'loader':loader,'frame':frame};value['finished'][i]={'encodedDataLength':len(body),'timestamp':1}
   value['bodies'][i]={'path':path,'representation':'base64-bytes','bytes':len(body),'sha256':SHA(body)};value['serverBodies'][i]={'path':path,'bytes':len(body),'sha256':SHA(body)}
   next(d for d in value['documents'] if d['frame']['loaderId']==loader)['ids'].append(i)
  old=copy.deepcopy(page);u=origin+'/simulations/equipment/06-03/simulator/'
  old['requests']['legacy']={'url':u,'method':'GET','loader':'LL','frame':'LF'};old['responses']['legacy']={'url':u,'status':200,'loader':'LL','frame':'LF'};old['finished']['legacy']={'encodedDataLength':1,'timestamp':1};old['bodies']['legacy']={'path':LEGACY,'representation':'base64-bytes','bytes':1,'sha256':SHA(b'x')};old['documents'].append({'frame':{'url':u,'loaderId':'LL','id':'LF'},'ids':['legacy'],'contexts':[],'evidence':{'snapshot':{'url':u,'draws':0},'blobs':[]}})
  for style in ('regular','bold'):
   path='/fonts/tex-gyre-schola/texgyreschola-'+style+'.otf';data=pathlib.Path('public'+path).read_bytes()
   good=copy.deepcopy(old);legacy_font(good,path,data);proof=native_probe(good);need(proof[2] and proof[3]==len(REQUIRED)+2,'modeled exact Schola legacy font source delivery')
   wrong=copy.deepcopy(old);legacy_font(wrong,path,data+b'x');tests.append(wrong)
   wrong=copy.deepcopy(old);legacy_font(wrong,path,data,'current');tests.append(wrong)
  wrong=copy.deepcopy(old);legacy_font(wrong,'/fonts/tex-gyre-schola/unrecognized.otf',b'other');tests.append(wrong)
  for url in ['https://example.invalid/unrelated',origin+'/unrelated']:
   x=copy.deepcopy(page);x['requests']['extra']={'url':url,'method':'GET','loader':'L','frame':'F'};x['responses']['extra']={'url':url,'status':200,'loader':'L','frame':'F'};x['finished']['extra']={'encodedDataLength':1,'timestamp':1};x['documents'][0]['ids'].append('extra');tests.append(x)
  x=copy.deepcopy(page);x['finished'].pop('0');tests.append(x)
  x=copy.deepcopy(page);x['bodies'].pop('0');tests.append(x)
  x=copy.deepcopy(page);x['documents'][0]['evidence']['blobs'][0]['sha256']='0'*64;tests.append(x)
  for value in tests:
   try:native_probe(value)
   except AssertionError:continue
   raise AssertionError('modeled incomplete, wrong or foreign native transport accepted')
  model={'kind':'model','scene':{'asset':'direct','view':'stack','raw':seeds['released']['raw']},'snapshot':{'raw':seeds['released']['raw']}};model_role(model,'direct','stack',seeds['released']['raw'])
  for field,value in [('asset','history'),('view','rear'),('raw',None)]:
   x=copy.deepcopy(model);x['scene'][field]=value
   try:model_role(x,'direct','stack',seeds['released']['raw'])
   except AssertionError:continue
   raise AssertionError('modeled wrong native model role accepted')
  expected={k:v for k,v in pins.items() if k!=LEGACY};published_pins(pins,expected)
  for key in (ROOT+'index.html','/vendor/three/three.module.js','/styles/technical-publication.css'):
   x=copy.deepcopy(pins);x[key]['sha256']='0'*64
   try:published_pins(x,expected)
   except AssertionError:continue
   raise AssertionError('modeled self-supplied transformed pin accepted')
  # Synthetic tiled viewport compositing checks. No actual browser claim:
  # exercise the exact tile geometry, order, native source brackets and pixel
  # equality while substituting only in-memory PNG decoding.
  from unittest.mock import patch
  rect={'x':1,'y':1,'w':5,'h':7};layout={'rect':rect,'scroll':[0,1],'viewport':[10,4,1],'doc':[10,12],'theme':'light','text':'Detached digital mask study','owner':{'tag':'SECTION','id':'','connected':True}}
  snap={'page':0,'loader':'L','frame':'F','raw':seeds['released']['raw'],'authority':'true','writes':0,'ordinal':1,'at':1,'url':'current'}
  model={'snapshot':{**snap,'ordinal':8,'at':8},'scene':{'asset':'direct','view':'stack'}};scene=model['scene'];data={}
  def tile(i,sy,row,end):
   x=Image.new('RGB',(10,4))
   for y in range(4):
    for k in range(10):x.putpixel((k,y),(k,sy+y,1))
   h=str(i);name=f'overview-tile-demo-{i:02d}-{h}.png';data[name]=x
   state={**snap,'ordinal':i+2,'at':i+2};l={**layout,'scroll':[0,sy]}
   return {'file':name,'sha256':h,'bitmap':[10,4],'clip':[1,row-sy,6,end-sy],'dest':[0,row-1],'before':l,'after':l,'beforeScene':scene,'afterScene':scene,'beforeState':state,'afterState':state,'frame':'F','loader':'L'}
  tiles=[tile(0,1,1,5),tile(1,5,5,8)];out=Image.new('RGB',(5,7))
  for t in tiles:out.paste(data[t['file']].crop(t['clip']),tuple(t['dest']))
  data['demo.png']=out
  overview={'file':'demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':snap,'scene':scene},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'elementBox':{'x':1,'y':1,'width':5,'height':7},'tiles':tiles}
  def run_overview(x):
   with patch(__name__+'.png',side_effect=lambda p,r:data[r['file']]):overview_verify(None,x,model,{(0,'L'):{'snapshot':{'url':'current'}}})
  run_overview(overview)
  for kind in ('gap','geometry','pixel'):
   wrong=copy.deepcopy(overview)
   if kind=='gap':wrong['tiles'][1]['dest']=[0,5]
   elif kind=='geometry':wrong['tiles'][1]['after']['rect']['w']=4
   else:data['demo.png']=out.copy();data['demo.png'].putpixel((0,0),(255,255,255))
   try:run_overview(wrong)
   except AssertionError:continue
   raise AssertionError('modeled corrupt native overview tile accepted')
  print(json.dumps({'scope':'modeled independent source arithmetic/transport/append/glyph support/role/publication/viewport tiling only','positive':len(seeds)+2+1+len(glyphs)+2+3+2+2+1,'negative':len(bad)+len(bad_transport)+1+len(invalid)+len(tests)+6+11+3,'narrowRoleNodes':sum(len(v[2]) for v in roles_expected().values())}));return
 need(a.evidence and a.revision and a.expected_pins and a.run,'actual evidence requires revision/official run and independent published-source expectation');root=pathlib.Path(a.evidence);first=load(root/('lumenx-0603-'+CASES[0])/'dist-pins.json');expected=load(pathlib.Path(a.expected_pins));published_pins(first,expected);out=[]
 for case in CASES:
  folder=root/('lumenx-0603-'+case);n=verify_inventory(folder,case,a.revision,a.run);need(load(folder/'dist-pins.json')==first,'exact cross-case publication pins');out.append({**verify_case(folder,case,a.revision),'inventoryFiles':n})
 print(json.dumps({'revision':a.revision,'cases':out,'scope':'bounded documentary and inert software teaching only','physical':False,'formalAcceptance':False},indent=2))
if __name__=='__main__':main()
