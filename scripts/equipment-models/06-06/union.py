"""Independently verify complete native NS LAB evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/06-06/current/';KEY='bts.06-06.independent-drawing-sheet-journal.v1';SCHEMA=KEY;FIXTURE='NSL-GEOMETRIC-PLATE-001+BTS-NSLAB-INDEPENDENT-LINE-TILE-001'
LEGACY='/simulations/equipment/06-06/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/06-06/solver.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>NS LAB QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-06-06-elmarco-native-third-783c41'
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'documentaryOnly':True,'independentAuthoredFixturesOnly':True,'physicalOperation':False,'manufacturing':False,'calibrated':False,'biological':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
SOURCES={'model':'24ace32da7e8a76df0805ff46c89eb815e9b6fd5bd5944901dc5184fb14ae2c0','history':'9bb33024db37a87c9adb708ae893d0294eb9d34143c1ca514e7a81bac1a35eca','solver':'e78a5c7c3bee54bef1a950b4a136b9c8df8e5cd195b271784e8a26b117899568','drawing':'78ea903c0b00b2d9acf1e6e534968c6f3d31804a62f436b255a4e979a258ecab','example':'f93b9ff53d92eb4fe8c2ffeb55b0ef7bd0e5891d39d50e3cf9e7e1a68d54eae2','interaction':'b841ba16d62bce0b8f139218e1d0dacee241a96e8d1ff44816aa92b3e2882c67'}
def blank():return {'sequence':0,'sealed':False,'view':0,'pair':'AB','count':16,'orientation':'balanced'}
def state(raw):
 s=blank();head={'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'sources':SOURCES}
 if raw is None:return {**head,'events':[],'checkpoint':s}
 d=json.loads(raw);need(canon(d)==raw and list(d)==list(head)+['events','checkpoint'] and all(d[k]==v and (not isinstance(v,dict) or list(d[k])==list(v))for k,v in head.items()) and len(units(raw))*2<=262144 and isinstance(d['events'],list) and len(d['events'])<=160,'exact source-bound canonical NS LAB journal')
 for i,e in enumerate(d['events']):
  need(list(e)==['action','value']and not s['sealed'] and (i<159 or e['action']=='seal'),'typed journal sequence, seal bound');a,v=e['action'],e['value']
  if a in ('next','reset','seal'):
   need(v is None,'null action payload')
   if a=='next':s['view']=1-s['view']
   elif a=='reset':s.update(view=0,pair='AB')
   else:s['sealed']=True
  elif a=='pair':need(v in ['AB','AC','BC'],'original pair');s['pair']=v
  elif a=='count':need(type(v)is int and v in [16,32,64],'synthetic count');s['count']=v
  elif a=='orientation':need(v in ['balanced','parallel','crossed','diagonal'],'synthetic orientation');s['orientation']=v
  else:raise AssertionError('unknown independent action')
  s['sequence']=i+1
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s),'exact independent checkpoint');return d
def independent_report(raw):
 d=state(raw);s=d['checkpoint'];points={'A':[16,20],'B':[48,44],'C':[48,20]}
 if s['view']:points={k:[80-y,x]for k,(x,y)in points.items()}
 A,B=(points[k]for k in s['pair']);delta=[b-a for a,b in zip(A,B)]
 count=s['count'];o=s['orientation'];hist=[0]*4;segments=[]
 for i in range(count):
  anchor=i*17%64;x=10+20*(anchor%8);y=10+20*(anchor//8);a=0 if o=='parallel' else (i%2)*2 if o=='crossed' else 1 if o=='diagonal' else i%4;dx,dy=[(1,0),(1,1),(0,1),(-1,1)][a];hist[a]+=1;segments.append({'id':i+1,'a':[x-4*dx,y-4*dy],'b':[x+4*dx,y+4*dy],'axis':a*45})
 C=hist[0]-hist[2];S=hist[1]-hist[3];r=math.hypot(C,S)/count
 return {'schema':'bts.06-06.independent-geometry-diagnostic.v1','authoritative':False,'fixture':FIXTURE,'sequence':s['sequence'],'original':{'schema':'bts.synthetic-drawing-review.v1','kind':'synthetic-digital-drawing-exhibit','drawingId':'NSL-GEOMETRIC-PLATE-001','revision':1,'provenance':'BuildTheSimulation original abstract drawing, unrelated to any device or specimen','viewId':'R90'if s['view']else'BASE','frame':{'widthPx':81,'heightPx':81,'pixelSizeMm':.25,'origin':'upper-left pixel center','+column':'right','+row':'down'},'pointsPx':points,'pair':s['pair'],'deltaPx':delta,'distanceMm':.25*math.hypot(*delta)},'sheet':{'schema':'bts.independent-line-tile.v1','fixture':'BTS-NSLAB-INDEPENDENT-LINE-TILE-001','scope':'Authored planar segment counts; unrelated to the cabinet or actual fibers','physicalClaim':False,'units':'dimensionless integer plotting coordinates','side':160,'count':count,'orientation':o,'histogram':[{'degrees':i*45,'count':v}for i,v in enumerate(hist)],'relativeCount':{'numerator':count,'denominator':16},'axialOrder':{'cos2Numerator':C,'sin2Numerator':S,'denominator':count,'magnitude':r},'segments':segments}}
def fmt(v):return str(int(v))if int(v)==v else format(v,'.7g')
def expected_labels(raw):
 s=state(raw)['checkpoint'];r=independent_report(raw);a,b=r['original'],r['sheet']
 return {'fixture':FIXTURE,'sequence':str(s['sequence'])+' / 160'+(' · sealed'if s['sealed']else''),'drawing-view':a['viewId'],'distance':fmt(a['distanceMm'])+' synthetic mm','delta':', '.join(str(x)for x in a['deltaPx'])+' drawing pixels','segment-count':str(b['count']),'relative-count':str(b['count'])+' / 16','histogram':' · '.join(str(x['degrees'])+'°: '+str(x['count'])for x in b['histogram']),'order':fmt(b['axialOrder']['magnitude'])}
PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','sheet.mjs','station.css','manifest.json']}|{'/equipment/06-06/ns-lab.glb','/equipment/06-06/front-quarter.webp','/equipment/06-06/front-elevation.webp','/equipment/06-06/solver.mjs','/equipment/06-06/drawing.json','/equipment/06-06/example-ruler.json','/equipment/06-06/interaction.json','/simulations/crystal-palace/working-models/06-06.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/futura/Futura-Book.ttf','/fonts/twentieth-century/Twentieth-Century-Bold.ttf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
LEGACY_IMAGES={'/equipment/06-06/front-quarter.webp':(75336,'f820e044b4a021dc06d0cf0460453646f1d2150d79f1364b1104f80f1bdd522d'),'/equipment/06-06/front-elevation.webp':(60608,'62a604385e0031ff1e345b8f0f3cd01461cae7862aa04f32833f0fa3b10b3b21')}
REQUIRED=(PUB-set(LEGACY_IMAGES))-{ROOT+'manifest.json','/favicon.ico','/favicon-16.png','/favicon-32.png'}
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
def legacy_photo_owner(named,r,v,d,legacy,pin):
 need(named in LEGACY_IMAGES and legacy is True and d is not None and urllib.parse.urlsplit(d['frame']['url']).path==LEGACY.removesuffix('index.html') and r['type']==v['type']=='Image' and (pin['bytes'],pin['sha256'])==LEGACY_IMAGES[named] and (pin['sourceBytes'],pin['sourceSha256'])==LEGACY_IMAGES[named],'exact legacy loader-owned retained documentary image only')
def exact_body(origin,r,v,body,w,orbit,legacy=False):
 u=urllib.parse.urlsplit(r['url']);p=u.path+'index.html'if u.path.endswith('/')else u.path
 need(r['url']==v['url']and r['method']=='GET'and v['status']==200 and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.fragment and p==body['path'] and (u.query in ('','viewer-theme=1')or legacy and (p,u.query)in (('/styles/theme.css','v=2'),('/scripts/theme.js','v=3'))),'native exact URL/body owner')
 need(r['loader']==v['loader']and(v['frame']is None or r['frame']==v['frame']),'native response frame/loader')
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
    observed[i]=exact_body(origin,r,resp[i],page['bodies'][i],w,orbit,legacy);total+=1
   elif u.scheme=='blob':
    need(r['url'].startswith('blob:'+page['origin']+'/'),'foreign native blob')
    bs=[x for d in page['documents']for x in d['evidence']['blobs']if x['url']==r['url']];need(len(bs)==1,'exact native Blob owner');b=bs[0]
    need(b['size']==b['bytes']and b['revoked']>b['ordinal'],'native Blob lifecycle')
    if b['mime']=='text/javascript':need((b['bytes'],b['sha256'])==(pins[SOLVER]['bytes'],pins[SOLVER]['sha256']),'verified solver blob')
    else:
     files=load(p/'downloads.json');need(b['mime']in('application/json','text/csv','image/png','application/octet-stream')and any(x['bytes']==b['bytes']and x['sha256']==b['sha256']for x in files),'native export blob exact download')
    failures=[x for x in fail if x['requestId']==i];need(i in fin or b['mime']!='text/javascript'and len(failures)==1 and failures[0].get('errorText')=='net::ERR_ABORTED','actual Blob terminal')
   elif u.scheme=='data':need(r['url'].startswith('data:image/')and i in fin and i in owners,'bounded native embedded image')
   else:need(r['url']=='about:blank','unaccounted native non-HTTP request')
  need(set(observed)==set(page['bodies']) and set(page['serverBodies'])<=set(observed),'complete retained actual HTTP body roster')
  for d in page['documents']:
   f=d['frame'];u=urllib.parse.urlsplit(f['url']);identity=(page['id'],f['loaderId']);ev=d['evidence'];paths={observed[i]for i in d['ids']if i in observed}
   need(identity not in docs and u.scheme==origin.scheme and u.netloc==origin.netloc and not u.query and not u.fragment and ev['snapshot']['url']==f['url'],'native document identity');docs[identity]=d
   if u.path==LEGACY.removesuffix('index.html'):
    need(LEGACY in paths and '/equipment/06-06/ns-lab.glb'in paths and set(LEGACY_IMAGES)<=paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
   if u.path==PEER:need(PEER in paths and ev['snapshot']['draws']==0 and not ev['writes'],'explicit QA peer only');continue
   need(u.path==ROOT and ROOT+'index.html'in paths and not(set(LEGACY_IMAGES)&paths) and all(x in PUB or x in ICONS for x in paths),'exact current source route only')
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
 need(q['url']==d['frame']['url']and q['ordinal']<=end['ordinal']and q['at']<=end['at']and q['rawUnits']==units(q['raw'])and q['writes']<=len(ev['writes']),'actual native current document and exact units')
 if q['phase'] in ('ready','sealed') and not q['hidden']:
  s=state(q['raw'])['checkpoint'];need(all(q['labels'][k]==v for k,v in expected_labels(q['raw']).items()),'exact native independently computed readout '+q['name'])
  need(q['values']=={'pair':s['pair'],'count':str(s['count']),'orientation':s['orientation']}and not q['dataHidden'],'exact browser source controls/state')
  need(q['phase']==('sealed'if s['sealed']else'ready'),'exact seal state')
  if q['authority']:
   need(q['authorityText']=='Exclusive virtual writer' and any(x['name']==KEY and x['granted']is True and x['options']=={'mode':'exclusive','ifAvailable':True}and x['callback']<=q['ordinal']and(x['released']is None or x['released']>q['ordinal'])for x in ev['leases']),'actual native exclusive writer')
  else:need(q['authorityText']=='Read-only virtual inspection'and q['actionDisabled']and q['importDisabled'],'native exclusive read-only viewer')
  if s['sealed']:need(q['actionDisabled'],'sealed source actions disabled')
  if not q['modal']:need(q['exportDisabled']is False,'native exact export available')
def delta(docs,a,b,typ=None,payload=None,selector=None):
 need(same(a,b)and a['authority']and b['authority']and b['writes']==a['writes']+1 and b['raw']!=a['raw'],'actual one-write source transition')
 ev=doc(docs,a)['evidence'];w=ev['writes'][a['writes']]
 need(w['before']==a['raw']and w['raw']==b['raw']==w['readback']and w['rawUnits']==units(b['raw'])and a['ordinal']<w['ordinal']<=b['ordinal']and w['authority']and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack'],'actual native write prior/raw/readback/owner stack')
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
 images=[x for x in images if x['kind']=='model'];actual=subprocess.check_output(['node','scripts/equipment-models/06-06/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and independently rerun reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact native geometry image/owner roster');initials=[r for r in load(p/'actions.json')if r.get('kind') in ('pointer-inert','focus-departure','synthetic-blur')];need([x['name']for x in a['initials']]==[x['name']for x in initials] and all(x['hit']['node']==1 and x['hit']['action']=='next' and x['hit']['nativeUUID']==r['hit']['uuid']for x,r in zip(a['initials'],initials)),'reciprocal exact native initial source geometry for all pointer/focus comparisons')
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
   need(v['owner']=='nslab-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor sample pixel and CPU owner')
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
  es=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['id']=='nslab-model'and e['type']in('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==a0['raw']and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary']is True)
  need(any(x['type']=='pointerdown'and x['buttons']==1 and x['button']==0 and any(y['type']=='pointerup'and y['buttons']==0 and y['button']==0 and y['pointerId']==x['pointerId']and y['ordinal']>x['ordinal']for y in es)for x in es),'genuine native same pointer down/up source owner')
  if r['name']=='normal-source-panel':
   bl=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='detached'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==a0['raw'])
   exact_descendant_blur(r['focus'],es,bl)
  need(b0['labels']['feature'].startswith('Only active original virtual action: rotate independent drawing'),'actual native visible source selection')
 return len(images),len(rays)
FONT_PATHS={'TeX Gyre Schola/400':'public/fonts/tex-gyre-schola/texgyreschola-regular.otf','TeX Gyre Schola/700':'public/fonts/tex-gyre-schola/texgyreschola-bold.otf','Twentieth Century/700':'public/fonts/twentieth-century/Twentieth-Century-Bold.ttf','Futura Book/400':'public/fonts/futura/Futura-Book.ttf'}
@functools.lru_cache(maxsize=2048)
def font_ref(font,text,size,scale):
 f=ImageFont.truetype(FONT_PATHS[font],max(12,round(size*scale)));r=f.getbbox(text);im=Image.new('L',(max(1,r[2]-r[0]+8),max(1,r[3]-r[1]+8)));ImageDraw.Draw(im).text((4-r[0],4-r[1]),text,font=f,fill=255);im=im.point(lambda v:255 if v>=112 else 0);b=im.getbbox();need(b,'pinned font glyph absent '+text);return im.crop(b)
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
 if best<.28 and text in ('.',',','-') or text=='·':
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
    if text=='·':
     # A genuine native middle-dot retains a centered, two-dimensional 2×2
     # support block at mean palette coverage .40. The exact same four
     # pixels must own the existing strong-channel core; neighboring ink
     # cannot supply it, and a centered one-dimensional stripe is no dot.
     owned_block=False
     for x,y in component:
      four=((x,y),(x+1,y),(x,y+1),(x+1,y+1))
      if not all(pt in component for pt in four):continue
      if abs(x+1-W/2)>max(.75,W*.20) or not .27<=(y+1)/H<=.77:continue
      owned=[cov[py*W+px]for px,py in four]
      if all(sum(a)/3>=.40 for a in owned) and any(max(a)>=.65 and sum(a)>=.6 for a in owned):
       owned_block=True;break
     if not owned_block:continue
    if w>max(3,2*rw0+1) or h>max(3,2*rh0+1) or w<max(1,rw0*.25) or h<max(1,rh0*.25) or len(component)<min(2,rw0*rh0):continue
    mm=Image.new('L',(w,h));mm.putdata([255 if (x+X,y+Y) in component else 0 for y in range(h) for x in range(w)])
    den=len(component)/(w*h);aa={i for i,v in enumerate(mm.resize((9,9),Image.Resampling.BOX).getdata()) if v>=72}
    for rw,rh,rd,bb in refs:
     a=(w/h)/(rw/rh);delta=abs(den-rd);score=len(aa&bb)/len(aa|bb) if aa and bb else 0
     if .28<=a<=3.6 and delta<=.34:componentBest=max(componentBest,score)
  best=componentBest if text=='·' else max(best,componentBest)
 if best<.28:return 'shape',best,md,ma
 return 'ok',best
def ink_support(im,box,text,font,size,target,bg):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg)[0]=='ok','actual native LCD glyph pinned fit/foreground/background '+text)
 return strict,back

def verify_overview(p,x,model,docs,reader=png):
 initial=x['initial'];n=x['native'];q=model['snapshot'];ev=doc(docs,n)['evidence'];before=n['before'];after=n['after'];scene=model['scene']
 need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==scene and before['raw']==after['raw']==q['raw'] and before['rawUnits']==after['rawUnits']==units(q['raw']) and before['authority'] and after['authority'] and before['writes']==after['writes']==q['writes']==0 and q['ordinal']<=before['ordinal']<=after['ordinal']<=ev['snapshot']['ordinal'],'actual overview native source owner')
 r=initial['rect'];width,height,dpr=initial['viewport'];box=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])];client=initial['doc'][2]
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'nslab-chart'if x['selector']=='#nslab-chart'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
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
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('chart','#nslab-chart'),('model','section[aria-labelledby="title-inspection"]'),('reference','main > section:last-of-type')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact narrow native overview roster')
 for x in rows:
  need(x['file']=='overview-'+x['name']+'.png'and x['viewport']==[width,844,1],'exact overview file/native viewport')
  model=next(r for r in images if r['name']==f"{width}-{x['theme']}-model");verify_overview(p,x,model,docs)
 return len(rows)
def charts_verify(p,rows,docs,case,seeds):
 rows=[r for r in rows if r['kind']=='chart']
 names=['normal-ruler','normal-sheet']if case=='normal'else [t+'-'+s for t in ('light','dark')for s in ('ruler','sheet')]if case=='visual'else [case.split('_')[1]+'-'+t+'-'+s for t in ('light','dark')for s in ('ruler','sheet')]if case.startswith('narrow_')else []
 need([r['name']for r in rows]==names,'complete actual native two-chart roster')
 for r in rows:
  a,b=r['before'],r['snapshot'];unchanged(docs,a,b,'native chart exact retained journal');need(r['native']=={k:b[k]for k in ('page','loader','frame')}and r['nativePlot']==r['afterPlot']and a['authority']and b['authority'],'native chart ownership/backing hash')
  raw=seeds['normal']['raw']if case=='normal'else seeds['visual']['raw'];need(a['raw']==b['raw']==raw,'exact chart source journal')
  expected=independent_report(raw);theme=r['theme'];paper=(245,241,230,255)if theme=='light'else(38,37,35,255);ink=(17,17,17,255)if theme=='light'else(238,229,213,255);rule=(41,39,32,255)if theme=='light'else(213,196,165,255);accent=(121,83,41,255)if theme=='light'else(213,185,134,255)
  im=png(p,r);bp=p/r['backingFile'];buf=bp.read_bytes();need(SHA(buf)==r['backingSHA256'],'actual native canvas PNG exact');back=Image.open(bp).convert('RGBA');native=r['nativePlot'];need(back.size==(native['width'],native['height'])and SHA(back.tobytes())==native['rgbaSha256'],'exact unscaled native canvas backing pixel receipt')
  if r['id']=='raster':
   need(back.size==(486,486)and back.getpixel((2,2))==paper and back.getpixel((80,456))==rule,'native original ruler backdrop/scale')
   points=expected['original']['pointsPx']
   for x,y in points.values():need(back.getpixel((6*x+3,6*y+3))==ink,'actual original mark center')
   first,second=(points[k]for k in expected['original']['pair']);x=3*(first[0]+second[0])+3;y=3*(first[1]+second[1])+3;need(back.getpixel((x,y))==accent,'actual selected original pair midpoint')
  else:
   need(r['id']=='tile'and back.size==(480,480)and back.getpixel((5,5))==paper,'actual independent native tile background')
   for l in expected['sheet']['segments']:
    x=3*(l['a'][0]+l['b'][0])//2;y=3*(l['a'][1]+l['b'][1])//2;need(back.getpixel((x,y))==accent,'actual authored segment center')
   grid=back.getpixel((60,8))[:3];avg=tuple(round((a+b)/2)for a,b in zip(rule[:3],paper[:3]));need(grid==rule[:3] or max(abs(a-b)for a,b in zip(grid,avg))<=1,'actual native fractional gridline coverage')
  need(im.width>100 and im.height>100 and abs(im.width/im.height-1)<.03 and im.getpixel((3,3))[:3]==paper[:3],'composed chart square and exact paper')
 return len(rows)
def exact_file_layout(layout,width,theme):
 need(layout['inputId']=='nslab-file' and layout['inputTag']=='INPUT' and layout['labelTag']=='LABEL' and layout['connected']is True and layout['belongs']is True and layout['owner']=={'id':'nslab-file','tag':'INPUT'},'exact actual native local file input and containing label owner')
 need(layout['minWidth']=='0px' and layout['maxWidth']=='100%' and layout['viewport']==[width,844,1] and layout['theme']==theme,'exact actual source CSS file input width correction')
 client=exact_client_width(layout['scroll'],width);i,q=layout['input'],layout['label']
 for x in (i,q):need(x['w']>0 and x['h']>0 and abs(x['right']-(x['x']+x['w']))<=1e-6 and abs(x['bottom']-(x['y']+x['h']))<=1e-6,'native actual DOMRect')
 need(i['x']>=q['x']-.5 and i['right']<=q['right']+.5 and i['x']>=-.5 and i['right']<=client+.5 and q['x']>=-.5 and q['right']<=client+.5 and i['w']<=q['w']+.5 and i['y']>=q['y']-.5 and i['bottom']<=q['bottom']+.5 and i['h']<=q['h']+.5 and i['y']>=-.5 and i['bottom']<=844+.5 and q['y']>=-.5 and q['bottom']<=844+.5,'actual native file input and label fully contained by real client/viewport; no horizontal or vertical clipping')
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
   if key=='source':need(expected=='Exact original closed cabinet and detached drawing stand.','exact direct role scope')
   if key=='lease-label':need(expected=='Exclusive virtual writer','exact native writer role')
   if key=='status':need(expected=='Independent drawing and mathematical sheet; no equipment operation. Exclusive virtual custody.','exact native status')
   if key=='field':need(expected==fmt(model['scene']['product']['fieldWidth']*1000)+' mm common viewport field · '+fmt(model['scene']['product']['fieldWidth']*1000/model['scene']['zoom'])+' mm current documentary field','exact native common metric field role')
  need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact source role content font size '+role+' '+str(i))
  id=spec['ids'][i]or'';identity=r['identity'];selected=role=='asset'and i==0 or role=='view'and i==0 or role=='theme'and mode=='dark';disabled=role=='record-action'and i==3
  need(identity['connected'] and identity['ordinal']==i and identity['tag']==spec['tag'] and identity['id']==id and identity['disabled']is disabled and (identity['selected']=='true')is selected,'exact native role DOM identity')
  expected_weight='700'if font=='Twentieth Century' or role=='nav'and i==0 or selected and role in ('asset','view','theme')else'600'if role=='readout-name'else'400'
  need(r['weight']==expected_weight,'actual own role CSS weight '+role)
  client=exact_client_width(r['scroll'],width);paper=[245,241,230]if mode=='light'else[38,37,35];ink=[17,17,17]if mode=='light'else[238,229,213];need(r['paper']==paper and r['cssBackground']==paper,'exact actual body/control paper')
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
   need(face==font and key in FONT_PATHS and any(f['family'].replace('"','')==face and f['weight']==pweight and f['status']=='loaded'for f in r['fonts']),'actual parsed loaded source-owned face, including pinned bold face')
   if m['link']:need(tuple(m['ink']) in ((0,0,238),(85,26,139),(158,158,255),(208,173,240)),'native default link ink (documentary exception to body palette)');target=m['ink']
   else:
    target=[math.floor(.65*x+.35*y+.5)for x,y in zip(ink,paper)]if disabled else ink;need(max(abs(a-b)for a,b in zip(m['ink'],target))<=1,'actual source ink palette')
   need(m['kind']==('native-select-band'if role=='fixture-select'else'native-range')and type(m['node'])is int and type(m['begin'])is int and type(m['end'])is int and m['begin']>=prev.get(m['node'],0)and m['end']-m['begin']==len(units(m['text'])),'native precise UTF16 range/selection offsets')
   prev[m['node']]=m['end'];need(m['w']>0 and m['h']>=r['size']*.5 and m['x']>=clip[0]-1 and m['y']>=clip[1]-1 and m['x']+m['w']<=clip[2]+1 and m['y']+m['h']<=clip[3]+1,'actual member complete source crop')
   box=[max(clip[0],math.floor(m['x'])),max(clip[1],math.floor(m['y'])),min(clip[2],math.ceil(m['x']+m['w'])),min(clip[3],math.ceil(m['y']+m['h']))]
   strict,_=ink_support(frame,box,m['text'],key,r['size'],target,paper);core+=strict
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
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#nslab-download','06-06-drawing-sheet-journal.json'),('normal-report.json','#nslab-report','06-06-independent-geometry-diagnostic.json')],'integrity':[('forensic.utf16le','#nslab-download','06-06-unvalidated-exact.utf16le')]}.get(case,[])
 need([(r['file'],r['selector'],r['suggested'])for r in rows]==expected,'exact native download roster')
 for r in rows:
  b=(p/r['file']).read_bytes();need((len(b),SHA(b))==(r['bytes'],r['sha256']),'download exact bytes');a,z=named_bracket(r,sn,'download:'+r['file']);unchanged(docs,a,z,'native export no mutation');ev=doc(docs,a)['evidence']
  click=event_match(ev,a,z,lambda x:x['id']==r['selector'][1:]and x['type']=='click'and x['raw']==a['raw']);need(len(click)==1,'trusted native export click')
  blobs=[x for x in ev['blobs']if x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click[0]['ordinal']<x['ordinal']and x['revoked']>x['ordinal']];need(len(blobs)==1,'exact actual export blob and revocation')
  if r['file']=='forensic.utf16le':need(b==a['raw'].encode('utf-16le','surrogatepass')and a['rawUnits']==units(a['raw'])and a['phase']=='corrupt','exact forensic UTF16 native bytes')
  elif r['file']=='normal-journal.json':need(a['raw']==seeds['normal']['raw'] and b==a['raw'].encode(),'exact sealed canonical native journal')
  else:need(a['raw']==seeds['normal']['raw']and json.loads(b)==independent_report(a['raw'])==seeds['normal']['report'],'independent exact native original/synthetic diagnostic')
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
  cl=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='nslab-file');ch=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='nslab-file');inp=event_match(ev,a,z,lambda x:x['type']=='input'and x['id']=='nslab-file')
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
  w=ev['writes'][a['writes']];need(w['before']==a['raw']and w['raw']==w['readback']==b['raw'] and w['rawUnits']==units(raw)and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack']and a['ordinal']<w['ordinal']<=b['ordinal'] and any(x['granted'] is True and x['callback']<=a['ordinal']and(x['released'] is None or x['released']>w['ordinal'])for x in ev['leases']),'exact actual repair with native exclusive lock despite corrupt UI')
 else:w=delta(docs,a,b)
 click=event_match(ev,a,{**b,'ordinal':w['ordinal']-1},lambda x:x['id']=='nslab-affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'actual trusted affirmative source control')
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
 need(root.is_absolute()and root.name=='nslab-focus-driver'and d=={'version':'1.57.0','root':str(root),'package':str(pkg),'node':str(pkg/'driver/node'),'cli':str(pkg/'driver/package/cli.js'),'compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]},'exact actual isolated driver resolution')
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
 x11=receipt['x11'];need(type(x11['windowId'])is int and x11['windowId']>0 and x11['focusedWindow']==x11['windowId'] and x11['command']=='xdotool windowfocus --sync' and x11['sourceTitle']=='Elmarco NS LAB · Equipment inspection' and x11['nativeTitle'].startswith(x11['sourceTitle']),'actual native X11 focused Chrome window, no DOM event synthesis')
 expected=[('initial','source')]+[(k+'-'+stage,n)for k in ('mouse','pen','touch')for stage,n in [('armed','source'),('departed','peer'),('returned','source')]]
 acts=receipt['activations'];need([(x['stage'],x['target'])for x in acts]==expected,'exact native browser target activation order')
 for x in acts:
  t=x['target'];need(x['targetId']==targets[t]['targetId']and x['command']=='Target.activateTarget'and x['result']=={},'actual exact Chromium native target activation');native=x['x11'];title='Elmarco NS LAB · Equipment inspection'if t=='source'else'NS LAB QA peer only';need(native['windowId']==native['focusedWindow']==x11['windowId']and native['tabTitle']==title and native['nativeTitle'].startswith(title),'actual native X11 window title follows selected Chromium tab')
  for name in ('source','peer'):
   w=x[name];active=name==t;need(w['focused'] is active and w['documentHidden'] is (not active) and w['visibility']==('visible'if active else'hidden') and type(w['ordinal'])is int,'actual genuine native focus/visibility state complementary')
 for k in ('mouse','pen','touch'):
  table={x['stage']:x for x in acts};a=sn['focus-'+k+':before'];m=sn['focus-'+k+':departed'];b=sn['focus-'+k+':after']
  need(table[k+'-armed']['source']['ordinal']<=a['ordinal']<table[k+'-departed']['source']['ordinal']<=m['ordinal']<=table[k+'-returned']['source']['ordinal']<=b['ordinal'],'exact native activation ordinal brackets')
def finite_number(v):return type(v)in (int,float) and math.isfinite(v)
def source_canvas(e):return e.get('canvasTarget') is True and e.get('id')=='nslab-model' and e.get('tag')=='CANVAS'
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
  if typ in ('click','input','change','cancel')and (x.get('asset') is not None or x.get('view')is not None or x.get('id')in ('nslab-next','nslab-reset','nslab-pair','nslab-count','nslab-orientation','nslab-seal','nslab-file','nslab-affirm','nslab-cancel','nslab-repair')):return True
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
 need(a['focused'] is True and a['visibility']=='visible' and m['focused'] is False and m['visibility']=='hidden' and b['focused'] is True and b['visibility']=='visible' and all(x['phase']=='ready'and x['authority']is True and not x['hidden']for x in (a,m,b)),'actual native source focus/hidden/return and unchanged writer snapshots')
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
 url=a['url'];path=urllib.parse.urlsplit(url)
 need(path.scheme=='http'and path.hostname=='127.0.0.1'and path.path==ROOT and not path.query and not path.fragment and armed['url']==r['url']==url,'exact same original native source document URL for arm/before/late departure')
 need(armed['phase']==a['phase']=='ready'and armed['authority'] is True and a['authority'] is True and armed['ordinal']<=a['ordinal'] and armed['at']<=a['at'] and armed['raw']==a['raw']==r['raw'] and armed['rawUnits']==a['rawUnits']==r['rawUnits']==units(a['raw']) and armed['writes']==a['writes']==r['writes'],'actual source-ready arm and lossless unchanged exact record/writes')
 def target(z):return z['currentWindow'] is True and type(z['targetWindow'])is bool and type(z['targetDocument'])is bool and z['targetWindow'] is not z['targetDocument'] and type(z['eventPhase'])is int and z['eventPhase'] in (1,2)
 early=[z for z in events if z['stage']=='before'and z['url']==url and z['trusted'] is True and z['phase']=='ready'and z['authority'] is True and z['raw']==a['raw'] and z['rawUnits']==a['rawUnits']and z['writes']==a['writes']and z['armedOrdinal']==armed['ordinal']and target(z)]
 need(len(early)==1 and r in events and r['stage']=='after' and r['trusted'] is True and target(r) and r['armedOrdinal']==armed['ordinal']and r['phase']=='unknown'and r['hidden'] and r['dataHidden'] and r['actionDisabled'] and not r['authority'],'actual early source-ready then late same-target source retirement')
 z=early[0];need(type(z['eventToken'])is int and z['eventToken']>=1 and type(r['eventToken'])is int and z['eventToken']==r['eventToken'] and z['targetWindow'] is r['targetWindow'] and z['targetDocument'] is r['targetDocument'] and z['eventPhase']==r['eventPhase'] and type(z['persisted'])is bool and z['persisted'] is r['persisted'] and a['ordinal']<=z['ordinal']<r['ordinal']and a['at']<=z['at']<=r['at'],'same genuine pagehide Event object WeakMap token, same exclusive target/capture phase, ordered exact source receipt')
def check_cases(p,case,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(len(sn)==len(snaps),'unique named native case snapshots')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-06/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
 expected_raw=[{k:q[k]for k in ('name','page','loader','raw')}for q in snaps if q['phase']!='corrupt']
 need(raws==expected_raw and len(raws)==len(r22),'exact actual canonical role roster')
 for x,r in zip(raws,r22):need({k:r[k]for k in x}==x and r['record']==state(x['raw'])and r['rawUTF16']==units(x['raw'])and r['report']==independent_report(x['raw']),'independent exact raw/checkpoint/math from native snapshots')
 actions=load(p/'actions.json');rays=load(p/'rays.json');images=load(p/'images.json')
 for r in images:named_bracket(r,sn,'image:'+r['name'],after='snapshot')
 for r in rays+actions:
  if r['name']!='native-pagehide':named_bracket(r,sn,r['name'])
 files=verify_files(p,load(p/'files.json'),docs,case,seeds,sn);verify_downloads(p,load(p/'downloads.json'),sn,docs,case,seeds)
 focus_control=load(p/'focus-controls.json');need(case=='focus' or focus_control is None,'no unrelated focus test instrumentation receipt');focus_classes=[];names=[];expected_pages={'normal':['normal'],'pointer':['pointer'],'focus':['focus','focus-peer'],'authority':['owner','reader','aba-owner','aba-reader'],'consent':['consent'],'gl':['gl'],'lifecycle':['lifecycle'],'integrity':['denied','poison','corrupt'],'visual':['visual']}.get(case,[case]);need([p['label']for p in pages]==expected_pages,'exact native case page roster')
 standard=[f"{r['name']}:{s}"for r in rays+actions if r['name']!='native-pagehide'for s in ('before','after')]+[f"image:{r['name']}:{s}"for r in images for s in ('before','after')]+[f"download:{r['file']}:{s}"for r in load(p/'downloads.json')for s in ('before','after')]
 if case=='normal':
  need(sn['normal-initial']['raw'] is None and sn['normal-initial']['writes']==0,'native legacy entry blank station')
  want=[('pair-BC','pair','pair','BC','End'),('count-64','count','count',64,'End'),('orientation-diagonal','orientation','orientation','diagonal','End'),('reset','reset','reset',None,None),('rotate','next','next',None,None),('seal','seal','seal',None,None)]
  need([(r['name'],r['id'],r['type'],r['payload'],r['key'])for r in actions]==want,'exact normal typed control roster')
  for r in actions:delta(docs,r['before'],r['after'],r['type'],r['payload'],lambda x:x['id']=='nslab-'+r['id']and x['type']==('click'if r['key'] is None else'change')and(r['key'] is None or x['value']==str(r['payload'])))
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'native sealed journal exact reopen');names=standard+['normal-initial','normal-final','normal-reload']
 elif case=='pointer':
  need([r['name']for r in actions]==['synthetic','drag','right-pan','wheel','chord'],'exact native inert pointer cases')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'native inert pointer exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='nslab-model'];m=r['name'];need(r['hit']['name']=='detached_drawing_panel / 0','actual original actionable panel initial ray')
   if m=='synthetic':need(any(x['type']=='pointerdown'and not x['trusted']for x in xs)and any(x['type']=='pointerup'and not x['trusted']for x in xs)and r['beforeScene']['camera']==r['afterScene']['camera'],'synthetic source and vendor camera inert')
   elif m=='wheel':need(any(x['type']=='wheel'and x['trusted']for x in xs)and r['beforeScene']['projection']!=r['afterScene']['projection'],'native zoom/no journal append')
   elif m=='chord':need(any(x['trusted']and x['buttons']==3 for x in xs),'actual native chord')
   else:need(any(x['type']=='pointermove'and x['trusted'] and x['buttons']==(1 if m=='drag'else 2)for x in xs)and r['beforeScene']['camera']!=r['afterScene']['camera'],'native held camera movement no source append')
  names=standard
 elif case=='focus':
  verify_focus_controls(focus_control,pages,sn);verify_focus_driver(p.parent,focus_control)
  need([r['name']for r in actions]==[p+'-'+k for k in ('mouse','pen','touch')for p in ('focus','synthetic-blur')],'exact native focus controls')
  isolated=0
  for r in actions:
   a,b=r['before'],r['after'];ev=doc(docs,a)['evidence'];k=r['pointerType'];need(r['hit']['name']=='detached_drawing_panel / 0','actual native original action ray')
   if r['kind']=='focus-departure':
    m=r['departed'];need(m==sn[r['name']+':departed'],'exact native focus departure snapshot');isolated_now=focus_evidence(ev,a,m,b,k,r['point'],r['beforeScene'],r['geometry']);isolated+=isolated_now;focus_classes.append({'pointerType':k,'classification':'isolated-same-owner-native-up'if isolated_now else'nonisolated-native-retirement-or-no-qualifying-up'})
   else:
    w=delta(docs,a,b,'next',None);xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<w['ordinal']];ds=[x for x in xs if x['type']=='pointerdown'and x['trusted']and x['id']=='nslab-model' and x['pointerType']==k];up=[x for x in xs if x['type']=='pointerup' and x['trusted'] and x['id']=='nslab-model' and x['pointerType']==k];bl=[x for x in xs if x['type']=='blur'and x['targetWindow']and not x['trusted']];need(len(ds)==len(up)==len(bl)==1 and ds[0]['pointerId']==up[0]['pointerId']and ds[0]['ordinal']<bl[0]['ordinal']<up[0]['ordinal'] and all(abs(x['x']-r['point'][0])<=1 and abs(x['y']-r['point'][1])<=1 for x in ds+up),'actual synthetic Window blur between exact same native owner down/up; legitimate write preserved')
  need(isolated>=1,'at least one genuine focus/hidden departure followed by same native owner up without intervening cancel; other native cancellations retained without isolation claim')
  names=standard+['focus-'+k+':departed'for k in ('mouse','pen','touch')]
 elif case=='authority':
  names=['owner-before','reader-before','owner-withdrawn','reader-withdrawn','successor','aba-owner-before','aba-peer-before','aba-owner-withdrawn','aba-peer-after'];need(not actions,'no unrelated actions')
  for aa,bb in [('owner-before','reader-before'),('aba-owner-before','aba-peer-before')]:
   a,b=sn[aa],sn[bb];need(a['raw']==b['raw']==seeds['a']['raw']and a['authority']and not b['authority']and b['actionDisabled']and a['page']!=b['page'],'actual native exclusive writer/reader')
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
  a,b=sn['native-chooser-cancel:before'],sn['native-chooser-cancel:after'];unchanged(docs,a,b,'native cancel stale input no mutation');ev=doc(docs,a)['evidence'];cs=event_match(ev,a,b,lambda x:x['id']=='nslab-file'and x['type']=='cancel');need(len(cs)==1 and cs[0]['ordinal']<files['cancel-stale.json']['delivered']and not b['modal'],'native file cancel exact before stale arrival')
  for name in ('bom.json','malformed.json','noncanonical.json','oversize.json'):
   a,b=sn['file:'+name+':before'],sn['refused:'+name];unchanged(docs,a,b,'invalid native file no mutation');need(not b['modal'],'invalid file no consent')
  for name,id,typ in [('dialog-cancel','nslab-cancel','click'),('dialog-escape','nslab-consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'native modal cancel no mutation');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==typ))==1,'actual modal cancel control')
  a,b=sn['identical:before'],sn['identical:after'];unchanged(docs,a,b,'identical canonical file native no mutation');need(not a['modal'] and not b['modal'] and a['raw']==seeds['visual']['raw'],'exact identical no consent')
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in ('before','selected')]+[f'deliver:{n}:{s}'for n in ('B.json','A.json','B2.json','A2.json','cancel-stale.json')for s in ('before','after')]+[f'{n}:{s}'for n in ('B-wins','B2-wins')for s in ('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after','identical:before','identical:after']+[f'refused:{n}'for n in ('bom.json','malformed.json','noncanonical.json','oversize.json')]+[f'{n}:{s}'for n in ('dialog-cancel','dialog-escape')for s in ('modal','after')]
 elif case=='gl':
  need(not actions,'GL case exact action roster');names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored-held','gl-reopen'];a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and not x['trusted']for x in doc(docs,b)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  a,b=sn['gl-synthetic'],sn['gl-lost'];unchanged(docs,a,b,'actual native context loss exact raw');need(b['nativeLost']and b['hidden']and b['dataHidden']and b['actionDisabled']and not b['authority'] and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='nslab-model'))==1,'actual native context loss')
  a,b=sn['gl-lost'],sn['gl-restored-held'];unchanged(docs,a,b,'same journal unchanged through native restore');need(a['draws']==b['draws'] and a['reads']==b['reads'] and b['hidden'] and not b['nativeLost'] and b['phase']=='unknown'and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextrestored'and x['id']=='nslab-model'))==1,'actual loss/restore withdrawn; no latent reads/draws')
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
 for r in [x for x in images if x['kind']=='model']+rays:
  a=r['before'];ev=doc(docs,a)['evidence'];asset=r['asset']if 'asset'in r else r['scene']['asset'];view=r['view']
  for field,value in [('asset',asset),('view',view)]:
   xs=[x for x in ev['events']if x['trusted']and x['type']=='click'and x[field] is not None and x['ordinal']<=a['ordinal']];need(xs and xs[-1][field]==value and xs[-1]['raw']==a['raw'],'exact actual native fixed source/view choice')
 return len(sn),len(actions),focus_classes
def first_event(row,revision):
 need(row=={'created':True,'forced':False,'deleted':False,'before':'0'*40,'after':revision,'ref':BRANCH} and row['created'] is True and row['forced'] is False and row['deleted'] is False,'exact unforced first natural branch creation event')
PRIOR_RUN={'id':53005364888,'status':'completed','conclusion':'failure','run_attempt':1,'event':'push','head_sha':'7a5d28a1c2ab8f4672eecead590fdc0f14172f96','head_branch':'equipment/qa-06-06-elmarco-first-4bb9f4'}
PRIOR_JOBS={"capture (authority)":[164121572899,"success"],"capture (consent)":[164121572728,"success"],"capture (focus)":[164121572341,"failure"],"capture (gl)":[164121572716,"success"],"capture (integrity)":[164121572806,"success"],"capture (lifecycle)":[164121572818,"failure"],"capture (narrow_320)":[164121572785,"success"],"capture (narrow_390)":[164121572891,"success"],"capture (narrow_768)":[164121572740,"success"],"capture (normal)":[164121572984,"success"],"capture (pointer)":[164121572765,"success"],"capture (visual)":[164121572845,"success"],"union":[164126415273,"failure"]}
PRIOR_ARTIFACTS={"nslab-0606-authority":[18345469132,160620],"nslab-0606-consent":[18347650365,220744],"nslab-0606-focus":[18346877937,121627],"nslab-0606-gl":[18346347342,139630],"nslab-0606-integrity":[18347157823,145295],"nslab-0606-lifecycle":[18346962665,125053],"nslab-0606-narrow_320":[18345084991,10937746],"nslab-0606-narrow_390":[18347366065,10348269],"nslab-0606-narrow_768":[18346497157,10420890],"nslab-0606-normal":[18345289581,384140],"nslab-0606-pointer":[18347226120,359057],"nslab-0606-strict-union":[18346398035,49137],"nslab-0606-visual":[18345953439,1464626]}
def prior_terminal(row):
 need(row=={'run':PRIOR_RUN,'jobs':PRIOR_JOBS,'artifacts':PRIOR_ARTIFACTS},'exact prior official terminal RED 10 capture green, focus/lifecycle/union failure and all 13 artifact IDs')
SECOND={'run': {'id': 53011822462, 'status': 'completed', 'conclusion': 'failure', 'run_attempt': 1, 'event': 'push', 'head_sha': '783c41930c52866fba8594fc7a09a1a42571d68f', 'head_branch': 'equipment/qa-06-06-elmarco-native-second-60ebbd'}, 'jobs': {'capture (gl)': [164143283110, 'success'], 'capture (narrow_320)': [164143283332, 'success'], 'capture (integrity)': [164143283454, 'success'], 'capture (narrow_390)': [164143283455, 'success'], 'capture (consent)': [164143283513, 'success'], 'capture (lifecycle)': [164143283515, 'success'], 'capture (visual)': [164143283527, 'success'], 'capture (normal)': [164143283539, 'success'], 'capture (focus)': [164143283562, 'failure'], 'capture (pointer)': [164143283577, 'success'], 'capture (authority)': [164143283649, 'success'], 'capture (narrow_768)': [164143283694, 'success'], 'union': [164147275704, 'failure']}, 'artifacts': {'nslab-0606-normal': [18350365664, 388363, 'sha256:6f032985da4d19c857777c785dbff35edf33653c61df07d59fcfb9d9b8b2a435'], 'nslab-0606-strict-union': [18350310651, 48962, 'sha256:78388d649086313f7258d5d88435f0ba5ea85790e9d37ff6ff5e14130fc79f72'], 'nslab-0606-gl': [18350275061, 143568, 'sha256:dd5b22d0cad5568e2ae61565424475a2110dc831e2737c942aec44156922f7d9'], 'nslab-0606-authority': [18350156121, 165168, 'sha256:2c958e24f26ef8e47637363e4ba5a275425c55d78575c40e21e5cadd223d8dc0'], 'nslab-0606-visual': [18349256840, 1464508, 'sha256:d75d8d0bc9f7f251497ead8247055742e6465b5b0af9fc1096a12625a6d625ff'], 'nslab-0606-focus': [18349137753, 122712, 'sha256:39068629de1ee406b29650bddf81dbfb4c7ce759e73bc311899a28d95c2ec272'], 'nslab-0606-narrow_390': [18349127699, 10606665, 'sha256:663a4a7161d854a4ca4bda77b3091d145a0dc6860f032aae97d22ca0176825a9'], 'nslab-0606-consent': [18349017273, 222180, 'sha256:9fd9e522abe9593448f5110af738d12493a4bd0728ce5a70291d3e8643a2303a'], 'nslab-0606-integrity': [18348927619, 148153, 'sha256:0f37f936af917e7993a68ab174d0a0e9e74277f54424ee9733f57ceabe2f9429'], 'nslab-0606-narrow_320': [18348919681, 10590630, 'sha256:fac8ad4d1f91de3d353fc1d1b564817e833ca44b80d3b1e7a859c95651923f3e'], 'nslab-0606-lifecycle': [18348159901, 142839, 'sha256:5641118da2c57effb1332ed3734bd5751bb73a527744dc963961f6d2330d0253'], 'nslab-0606-pointer': [18348159726, 361787, 'sha256:c977f5b8abd5c41034b67f297de6e53cd3ada63a44abe2abdcf2421532436a98'], 'nslab-0606-narrow_768': [18347824758, 10808015, 'sha256:579778dc8ea8a8570d2ad6e8571777a5499b18940be93f7619608815ccce6f6d']}}
def second_terminal(row):
 need(row==SECOND,"exact second terminal RED focus-only and union, all 13 official jobs and artifacts including SHA256")
def verify_inventory(folder,case,revision,run):
 first_event(load(folder/'first-natural-event.json'),revision);prior_terminal(load(folder/'prior-terminal.json'));second_terminal(load(folder/'second-terminal.json'))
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
 prior={'run':PRIOR_RUN,'jobs':PRIOR_JOBS,'artifacts':PRIOR_ARTIFACTS};pos('exact prior terminal official attempt modeled receipt',lambda:prior_terminal(prior))
 neg('prior official still nonterminal rejected',lambda:prior_terminal({**prior,'run':{**PRIOR_RUN,'status':'in_progress'}}));neg('prior different head rejected',lambda:prior_terminal({**prior,'run':{**PRIOR_RUN,'head_sha':'0'*40}}));neg('prior RED job presented green rejected',lambda:prior_terminal({**prior,'jobs':{**PRIOR_JOBS,'capture (focus)':[164121572341,'success']}}));neg('missing prior official artifact rejected',lambda:prior_terminal({**prior,'artifacts':{k:v for k,v in PRIOR_ARTIFACTS.items()if k!='nslab-0606-strict-union'}}))
 pos('exact second official terminal receipt',lambda:second_terminal(SECOND))
 for field,value in [('status','in_progress'),('head_sha','0'*40)]:
  neg('second prior terminal rejects '+field,lambda field=field,value=value:second_terminal({**SECOND,'run':{**SECOND['run'],field:value}}))
 neg('second prior focus RED altered',lambda:second_terminal({**SECOND,'jobs':{**SECOND['jobs'],'capture (focus)':[164143283562,'success']}}))
 neg('second prior artifact digest forged',lambda:second_terminal({**SECOND,'artifacts':{**SECOND['artifacts'],'nslab-0606-focus':[18349137753,122712,'sha256:'+'0'*64]}}))
 for k,r in seeds.items():pos('exact seed '+k,lambda r=r:need(state(r['raw'])==r['record']and independent_report(r['raw'])==r['report'],'canonical independent arithmetic'))
 raw=seeds['a']['raw'];neg('noncanonical whitespace',lambda:state(raw+' '));neg('source pin forged',lambda:state(raw.replace(SOURCES['model'],'0'*64)));neg('checkpoint forged',lambda:state(raw.replace('"pair":"AC"','"pair":"AB"')))
 neg('invalid action',lambda:state(raw.replace('"action":"pair"','"action":"process"')))
 neg('sealed checkpoint forged',lambda:state(seeds['normal']['raw'].replace('"sealed":true','"sealed":false')))
 saved='readable damaged journal\u0000\ud800';snap={'page':0,'loader':'L','frame':'F','raw':saved,'rawUnits':units(saved)};receipt={k:snap[k]for k in ('page','loader','frame')};receipt['encoded']=json.dumps({'raw':saved,'rawUnits':units(saved)},ensure_ascii=True)
 pos('lossless exact native UTF16 bridge',lambda:exact_bridge(receipt,snap));neg('lossy lone unit rejected',lambda:exact_bridge({**receipt,'encoded':receipt['encoded'].replace('\\ud800','\\ufffd')},snap));neg('wrong frame bridge',lambda:exact_bridge({**receipt,'frame':'X'},snap))
 a={'page':0,'loader':'L','frame':'F','raw':None,'ordinal':1,'writes':0,'authority':True};b={**a,'raw':raw,'ordinal':6,'writes':1};w={'before':None,'raw':raw,'readback':raw,'rawUnits':units(raw),'ordinal':5,'authority':True,'stack':ROOT+'app.mjs '+ROOT+'session.mjs'};doc0={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w]}}}
 pos('one owner exact canonical append',lambda:delta(doc0,a,b,'pair','AC'));neg('external stack rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'stack':'external'}]}}},a,b,'pair','AC'));neg('mismatched UTF16 write',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'rawUnits':[]}]}}},a,b,'pair','AC'))
 neg('rewritten action prefix',lambda:delta(doc0,a,b,'pair','BC'))
 before={**a,'ordinal':1,'phase':'ready','focused':True,'visibility':'visible','hidden':False};mid={**before,'ordinal':45,'focused':False,'visibility':'hidden'};after={**before,'ordinal':70};point=[10,10];witness={'rect':[0,0,20,20,20,20],'projection':[1,20,20]+[0]*32,'asset':'direct','view':'detached'}
 down={'raw':None,'type':'pointerdown','id':'nslab-model','tag':'CANVAS','canvasTarget':True,'pointOwner':True,'pointerType':'mouse','pointerId':7,'button':0,'buttons':1,'primary':True,'x':10,'y':10,'ordinal':10,'trusted':True,'renderCalls':4,'witness':witness}
 blur={'raw':None,'type':'blur','targetWindow':True,'ordinal':30,'trusted':True,'witness':witness};hidden={'raw':None,'type':'visibilitychange','targetDocument':True,'visibility':'hidden','documentHidden':True,'ordinal':40,'trusted':True,'witness':witness};up={**down,'type':'pointerup','buttons':0,'ordinal':60};events=[down,blur,hidden,up]
 beforeScene={'asset':'direct','product':{'view':'detached'},'rendererCanvas':True,'camera':[0]*16,'projection':[0]*16,'zoom':1,'backing':[20,20]};geometry={'canvas':{'x':0,'y':0,'width':20,'height':20}}
 def focus_test(es=events,kind='mouse',draws=[],storage=[]):return focus_evidence({'events':sorted(es,key=lambda x:x['ordinal']),'focusDraws':draws,'storage':storage},before,mid,after,kind,point,beforeScene,geometry)
 pos('modeled genuine Window plus hidden then exact same owner up',lambda:need(focus_test(),'isolated'))
 neg('descendant blur cannot pose as Window',lambda:focus_test([dict(x,targetWindow=False)if x['type']=='blur'else x for x in events]));neg('synthetic blur cannot pose as native',lambda:focus_test([dict(x,trusted=False)if x['type']=='blur'else x for x in events]))
 neg('visible change cannot pose as hidden',lambda:focus_test([dict(x,visibility='visible')if x['type']=='visibilitychange'else x for x in events]))
 neg('different owner up cannot prove isolated departure',lambda:need(focus_test([dict(x,pointerId=8)if x['type']=='pointerup'else x for x in events]),'isolated'))
 cancel={**down,'type':'pointercancel','ordinal':20};pos('modeled earlier cancel expressly not isolated',lambda:need(not focus_test(events+[cancel]),'not isolated'))
 def forged(event):return need(focus_test(events+[event]),'cannot falsely claim isolated departure')
 for name,event in [('foreign target same-owner cancellation',{**cancel,'id':'other','canvasTarget':False,'tag':'DIV'}),('foreign target same-owner movement',{**down,'type':'pointermove','id':None,'canvasTarget':False,'tag':'BODY','ordinal':20}),('unheld mouse hover',{**down,'type':'pointermove','buttons':0,'ordinal':20}),('mouse held wrong chord mask',{**down,'type':'pointermove','buttons':3,'ordinal':20}),('mouse movement >5 pixels',{**down,'type':'pointermove','x':30,'ordinal':20}),('nonfinite native movement coordinate',{**down,'type':'pointermove','x':None,'ordinal':20}),('same canvas wheel',{**down,'type':'wheel','ordinal':20}),('second foreign-ID source down',{**down,'pointerId':99,'ordinal':20}),('second same-ID source down',{**down,'ordinal':20}),('matching lost pointer capture',{**down,'type':'lostpointercapture','ordinal':20}),('prior invalid matching pointerup',{**up,'primary':False,'ordinal':20}),('trusted source view control',{**down,'type':'click','id':None,'canvasTarget':False,'tag':'BUTTON','view':'detached','ordinal':20}),('trusted source action control',{**down,'type':'click','id':'nslab-next','canvasTarget':False,'tag':'BUTTON','ordinal':20}),('changed viewport geometry',{**down,'type':'resize','ordinal':20,'witness':{**witness,'rect':[0,0,21,20,21,20]}})]:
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
 nativeScene={'asset':'direct','product':{'view':'detached'},'rendererCanvas':True,'camera':[1,0,0,0,0,1,0,0,0,0,1,0,-1.0199999999999998,1.07,1.5,1],'projection':[1.3668430335097002,0,0,0,0,2.857142857142857,0,0,0,0,-0.1000005000025,0,0,0,-1.0000100000500003,1],'zoom':1,'backing':[1296,620]}
 nativeGeometry={'canvas':{'x':64.5,'y':380.484375,'width':1296,'height':620}}
 nativePoint=[712.4999999999998,690.484375]
 nativeWitness={'rect':[64.5,380.484375,1360.5,1000.484375,1296,620],'projection':[1,1296,620]+['-0'if i==1 else v for i,v in enumerate(nativeScene['projection']+nativeScene['camera'])],'asset':'direct','view':'detached'}
 def exact_native_focus(w):
  rows=[{**x,'witness':w,**({'x':712.5,'y':690.484375}if x['type']in ('pointerdown','pointerup')else {})}for x in events]
  return focus_evidence({'events':rows,'focusDraws':[],'storage':[]},before,mid,after,'mouse',nativePoint,nativeScene,nativeGeometry)
 pos('retained exact native ray scene binds modeled focus down and up including signed zero',lambda:need(exact_native_focus(nativeWitness),'exact retained ray scene'))
 for name,idx,value in [('foreign camera translation',31,-.0199999999999998),('foreign projection',3,1.4668430335097002),('foreign zoom',0,1.1),('foreign backing width',1,1297),('foreign backing height',2,621)]:
  fake={**nativeWitness,'projection':[value if i==idx else x for i,x in enumerate(nativeWitness['projection'])]}
  neg('focus consistent foreign witness rejects '+name,lambda fake=fake:need(exact_native_focus(fake),'cannot isolate foreign scene'))
 neg('focus consistent foreign witness rejects displaced fractional canvas',lambda:need(exact_native_focus({**nativeWitness,'rect':[65.5,380.484375,1361.5,1000.484375,1296,620]}),'cannot isolate foreign rect'))
 neg('focus consistent foreign witness rejects replacing nonzero exact camera entry with signed zero',lambda:need(exact_native_focus({**nativeWitness,'projection':['-0'if i==31 else x for i,x in enumerate(nativeWitness['projection'])]}),'only normalize actual zero'))
 row={'before':a,'after':b};ss={'model:x:before':a,'model:x:after':b};pos('exact named snapshot bracket',lambda:named_bracket(row,ss,'model:x'));neg('forged snapshot bracket',lambda:named_bracket({**row,'after':{**b,'ordinal':8}},ss,'model:x'))
 origin=urllib.parse.urlsplit('http://127.0.0.1:12345');r={'url':'http://127.0.0.1:12345'+SOLVER,'method':'GET','loader':'L','frame':'F'};v={**r,'status':200};body={'path':SOLVER,'bytes':2,'sha256':'x','representation':'decoded-text'};pin={'bytes':2,'sha256':'x'};orb={'bytes':38797,'sha256':BOM_SHA}
 pos('exact native URL body modeled',lambda:need(exact_body(origin,r,v,body,pin,orb)==SOLVER,'exact'));neg('foreign HTTP host',lambda:exact_body(origin,{**r,'url':'https://example.com'+SOLVER},{**v,'url':'https://example.com'+SOLVER},body,pin,orb));neg('body mismatch',lambda:exact_body(origin,r,v,{**body,'sha256':'bad'},pin,orb));neg('loader mismatch',lambda:exact_body(origin,r,{**v,'loader':'X'},body,pin,orb))
 scroll={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0};pos('exact native scrollbar gutter domain',lambda:need(exact_client_width(scroll,320)==305,'real client'));neg('horizontal overflow hidden in gutter',lambda:exact_client_width({**scroll,'doc':312},320))
 bg=[245,241,230];ink=[17,17,17];im=Image.new('RGB',(64,48),tuple(bg));f=ImageFont.truetype(FONT_PATHS['TeX Gyre Schola/400'],24);ImageDraw.Draw(im).text((8,6),'O',font=f,fill=tuple(ink));pos('pinned modeled native-glyph shape positive',lambda:ink_support(im,(0,0,64,48),'O','TeX Gyre Schola/400',24,ink,bg))
 flat=Image.new('RGB',(64,48),tuple(ink));neg('flat target fill no glyph',lambda:ink_support(flat,(0,0,64,48),'O','TeX Gyre Schola/400',24,ink,bg))
 inner=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(inner).rectangle((12,10,34,33),fill=tuple(ink));neg('plain filled rectangle no glyph',lambda:ink_support(inner,(0,0,64,48),'O','TeX Gyre Schola/400',24,ink,bg))
 edge=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(edge).line((0,6,0,28),fill=tuple(ink),width=1);neg('neighbor fringe cannot prove glyph',lambda:ink_support(edge,(0,0,64,48),'O','TeX Gyre Schola/400',24,ink,bg))
 for name,font in [('title','Futura Book/400'),('heading','Twentieth Century/700'),('bold','TeX Gyre Schola/700')]:pos('exact bundled source font '+name,lambda font=font:need(font_ref(font,'A',24,1).width>0,'real pinned face'))
 neg('missing all text roles',lambda:roles_verify(pathlib.Path('.'),[],[],{},'narrow_320',seeds))
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'nslab-chart','connected':True}}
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
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#nslab-chart','elementBox':layout['rect'],'tiles':tiles}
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
 pos('centered source middle-dot with neighboring stroke',lambda:need(member_glyph_fit(dot,(0,0,7,19),'·','TeX Gyre Schola/400',20,ink,bg)[0]=='ok','true middle dot'))
 erased=dot.copy();ImageDraw.Draw(erased).rectangle((0,6,6,12),fill=tuple(bg));neg('erased middle-dot with adjacent stroke rejected',lambda:need(member_glyph_fit(erased,(0,0,7,19),'·','TeX Gyre Schola/400',20,ink,bg)[0]=='ok','dot'))
 adjacent=erased.copy();ImageDraw.Draw(adjacent).rectangle((5,8,6,10),fill=tuple(ink));neg('adjacent-only shifted dot rejected',lambda:need(member_glyph_fit(adjacent,(0,0,7,19),'·','TeX Gyre Schola/400',20,ink,bg)[0]=='ok','dot'))
 # Same native-shaped core must belong to the four centered support pixels.
 def dot_fixture(points,extra=None):
  im=Image.new('RGB',(7,19),tuple(bg))
  for x,y,v in points+([]if extra is None else[extra]):im.putpixel((x,y),tuple(round(b+v*(t-b))for b,t in zip(bg,ink)))
  return im
 def dot_pass(im):return member_glyph_fit(im,(0,0,7,19),'·','TeX Gyre Schola/400',20,ink,bg)[0]=='ok'
 block=[(2,9),(3,9),(2,10),(3,10)]
 pos('native-shaped centered 2x2 same-four middle-dot core',lambda:need(dot_pass(dot_fixture([(x,y,v)for (x,y),v in zip(block,[.42,.63,.82,.44])])),'true dot'))
 neg('centered one-by-two vertical stripe rejected',lambda:need(dot_pass(dot_fixture([(3,9,.90),(3,10,.90)])),'not a dot'))
 neg('centered two-by-one horizontal stripe rejected',lambda:need(dot_pass(dot_fixture([(2,9,.90),(3,9,.90)])),'not a dot'))
 neg('faint 0.32 block plus unrelated strong pixel rejected',lambda:need(dot_pass(dot_fixture([(x,y,.32)for x,y in block],(3,14,.90))),'not a dot'))
 neg('faint 0.42 block plus unrelated strong pixel rejected',lambda:need(dot_pass(dot_fixture([(x,y,.42)for x,y in block],(3,14,.90))),'same four must own strength'))
 neg('strong pixel in same component but outside qualifying 2x2 rejected',lambda:need(dot_pass(dot_fixture([(x,y,.42)for x,y in block],(3,11,.90))),'same four must own strength'))
 layout={'inputId':'nslab-file','inputTag':'INPUT','labelTag':'LABEL','connected':True,'belongs':True,'owner':{'id':'nslab-file','tag':'INPUT'},'minWidth':'0px','maxWidth':'100%','viewport':[320,844,1],'theme':'light','scroll':{'x':0,'doc':305,'body':305,'bodyClient':305,'client':305},'input':{'x':10,'y':20,'w':285,'h':40,'right':295,'bottom':60},'label':{'x':10,'y':10,'w':285,'h':50,'right':295,'bottom':60}}
 pos('modeled actual narrow file rect within label/client',lambda:exact_file_layout(layout,320,'light'))
 neg('original 337 versus 305 native overflow rejected',lambda:exact_file_layout({**layout,'scroll':{**layout['scroll'],'doc':337}},320,'light'))
 neg('input wider than parent label rejected',lambda:exact_file_layout({**layout,'input':{**layout['input'],'w':296,'right':306}},320,'light'))
 neg('unbounded native browser file input CSS rejected',lambda:exact_file_layout({**layout,'maxWidth':'none'},320,'light'))
 neg('actual input vertical off-label but onscreen rejected',lambda:exact_file_layout({**layout,'input':{**layout['input'],'y':65,'bottom':105}},320,'light'))
 neg('actual input y900 bottom940 outside viewport rejected',lambda:exact_file_layout({**layout,'input':{**layout['input'],'y':900,'bottom':940}},320,'light'))
 neg('actual input taller than label rejected',lambda:exact_file_layout({**layout,'input':{**layout['input'],'y':5,'h':60,'bottom':65}},320,'light'))
 neg('actual input and label clipped below viewport rejected',lambda:exact_file_layout({**layout,'label':{**layout['label'],'y':830,'bottom':880},'input':{**layout['input'],'y':840,'bottom':880}},320,'light'))
 # Exact two source images cannot be accepted by a current or unrelated loader.
 legacy_doc={'frame':{'url':'http://127.0.0.1:1'+LEGACY.removesuffix('index.html')}};native_img={'type':'Image'}
 for path,(n,h)in LEGACY_IMAGES.items():
  pin={'bytes':n,'sha256':h,'sourceBytes':n,'sourceSha256':h}
  pos('exact modeled retained legacy photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,legacy_doc,True,pin))
  neg('current page cannot claim legacy photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,{'frame':{'url':'http://127.0.0.1:1'+ROOT}},False,pin))
  neg('wrong response role for legacy photo '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,{'type':'Script'},legacy_doc,True,pin))
  neg('forged legacy photo raw hash '+path,lambda path=path,pin=pin:legacy_photo_owner(path,native_img,native_img,legacy_doc,True,{**pin,'sourceSha256':'0'*64}))
 neg('unrelated image path cannot claim legacy photo',lambda:legacy_photo_owner('/equipment/06-06/unrelated.png',native_img,native_img,legacy_doc,True,pin))
 # Retain the actual forensic LF delimiter and isolated UTF16 unit.
 native_bridge=json.dumps(receipt,ensure_ascii=True).encode()+bytes([10]);pos('exact bridge actual LF and UTF16 delimiter',lambda:need(forensic_json_receipt(native_bridge)==receipt,'exact bridge bytes'));neg('literal backslash-n delimiter rejected',lambda:forensic_json_receipt(native_bridge[:-1]+bytes([92,110])))
 old_literal='readable damaged journal'+chr(92)+'u0000'+chr(92)+'ud800';neg('old literal backslash-u seed rejected',lambda:exact_bridge({**receipt,'encoded':json.dumps({'raw':old_literal,'rawUnits':units(old_literal)},ensure_ascii=True)},snap))
 source_url='http://127.0.0.1:1'+ROOT;arm={'phase':'ready','authority':True,'raw':None,'rawUnits':None,'writes':0,'url':source_url,'ordinal':3,'at':0};before={**arm,'ordinal':4,'at':.5}
 early={'stage':'before','trusted':True,'raw':None,'rawUnits':None,'writes':0,'url':source_url,'phase':'ready','authority':True,'armedOrdinal':3,'eventToken':1,'eventPhase':2,'persisted':False,'currentWindow':True,'targetWindow':False,'targetDocument':True,'ordinal':5,'at':1}
 late={**early,'stage':'after','phase':'unknown','authority':False,'hidden':True,'dataHidden':True,'actionDisabled':True,'ordinal':6,'at':2}
 pos('exact late same-target capture after source boot',lambda:native_pagehide_order(arm,before,late,[early,late]))
 old_after={**early,'stage':'after','ordinal':5,'at':2};neg('old early after observer still ready rejected',lambda:native_pagehide_order(arm,before,old_after,[early,old_after]))
 neg('pagehide wrong current target rejected',lambda:native_pagehide_order(arm,before,{**late,'currentWindow':False},[early,{**late,'currentWindow':False}]))
 neg('pagehide observer armed before source ready rejected',lambda:native_pagehide_order({**arm,'phase':'loading'},before,late,[early,late]))
 for name,changes in [('forged peer URL',{'url':'http://127.0.0.1:1'+PEER}),('different event token',{'eventToken':2}),('dual native targets',{'targetWindow':True}),('mismatched exclusive target',{'targetWindow':True,'targetDocument':False}),('wrong current capture event phase',{'eventPhase':3}),('different capture phase',{'eventPhase':1}),('forged raw units',{'rawUnits':[0]}),('hidden write count change',{'writes':1}),('wrong exact stage',{'stage':'before'})]:
  forged={**late,**changes};neg('pagehide rejects '+name,lambda forged=forged:native_pagehide_order(arm,before,forged,[early,forged]))
 # Modeled CDP receipt adversaries exercise the same actual-focus checker.
 origin='http://127.0.0.1:1';pages=[{'origin':origin,'documents':[{'frame':{'url':origin+ROOT,'id':'S'}}]},{'origin':origin,'documents':[{'frame':{'url':origin+PEER,'id':'P'}}]}];targets={}
 for name,frame,url,tid in [('source','S',origin+ROOT,'a'*32),('peer','P',origin+PEER,'b'*32)]:
  targets[name]={'targetId':tid,'type':'page','url':url,'browserContextId':'same','windowId':7,'frameId':frame,'focusCommand':'Emulation.setFocusEmulationEnabled','focusParams':{'enabled':False},'focusResult':{}}
 def w(active,ordinal):return {'focused':active,'documentHidden':not active,'visibility':'visible'if active else'hidden','ordinal':ordinal}
 def act(stage,name,o):
  title='Elmarco NS LAB · Equipment inspection'if name=='source'else'NS LAB QA peer only'
  return {'stage':stage,'target':name,'targetId':targets[name]['targetId'],'command':'Target.activateTarget','result':{},'source':w(name=='source',o),'peer':w(name=='peer',o),'x11':{'windowId':11,'focusedWindow':11,'tabTitle':title,'nativeTitle':title+' - Chrome'}}
 acts=[act('initial','source',0)];sn={}
 for j,k in enumerate(('mouse','pen','touch')):
  i=10+j*10;acts.extend([act(k+'-armed','source',i),act(k+'-departed','peer',i+3),act(k+'-returned','source',i+5)]);sn['focus-'+k+':before']={'ordinal':i+1};sn['focus-'+k+':departed']={'ordinal':i+4};sn['focus-'+k+':after']={'ordinal':i+6}
 driver={'version':'1.57.0','root':'/tmp/nslab-focus-driver','package':'/tmp/nslab-focus-driver/playwright','node':'/tmp/nslab-focus-driver/playwright/driver/node','cli':'/tmp/nslab-focus-driver/playwright/driver/package/cli.js','compiledBytes':FOCUS_POST[0],'compiledSHA256':FOCUS_POST[1]}
 fc={'driver':driver,'targets':targets,'ignored':['--disable-background-timer-throttling','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding'],'presentBackgroundSuppressors':[],'activations':acts,'x11':{'windowId':11,'focusedWindow':11,'sourceTitle':'Elmarco NS LAB · Equipment inspection','nativeTitle':'Elmarco NS LAB · Equipment inspection - Chrome','command':'xdotool windowfocus --sync'}}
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
 print(json.dumps(out,separators=(',',':')))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official actual union args')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-06/fixtures.mjs','--dist',str(a.build)],text=True));independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-06/fixtures.mjs','--expected'],text=True));need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh exact publication transformation')
 need(sorted(x.name for x in a.root.iterdir())==sorted('nslab-0606-'+c for c in CASES),'exact complete official natural native case artifact roster')
 fresh=json.loads(subprocess.check_output(['python','scripts/equipment-models/06-06/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('nslab-0606-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);pub=load(folder/'published22.json');need(pub==load(folder/'published24.json')==expected,'dual and independently rebuilt exact raw/served publication')
  need(load(folder/'seeds22.json')==load(folder/'seeds24.json')==seeds,'dual exact independent canonical seeds')
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':7},'exact modeled fixture receipts')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':3,'negative':15},'exact modeled reciprocal geometry receipts')
  need(load(folder/'static-python.json')==fresh and fresh['positive'] and fresh['negative'],'modeled independent adversary receipt')
  for name in ['source22.log','source24.log']:
   s=(folder/name).read_text();need(re.search(r'(?:#|ℹ) tests 34\b',s) and re.search(r'(?:#|ℹ) pass 34\b',s) and re.search(r'(?:#|ℹ) fail 0\b',s),'exact all 34 source width-corrected original/current tests')
  ln=load(folder/'lineage.json');need(ln['base']=='297db965b87f77216791451dea6f39d837d3f4d6'and ln['baseTree']=='a5c44951e5dce7673ced7994381c229e7c9ee720'and ln['originalSourceTree']=='4bb9f4131cb2685e1136f4fe0549bbdf6c721957'and re.fullmatch(r'[a-f0-9]{40}',ln['originalSourceCommit'])and ln['priorActualCommit']==PRIOR_RUN['head_sha']and ln['priorActualTree']=='01e14a5a2c4c64b90804c318525cac9f7150a335'and ln['sourceTree']=='60ebbd06a6d67ae0751ed28c0df0e65f81ee381c'and re.fullmatch(r'[a-f0-9]{40}',ln['sourceCommit'])and ln['secondActualCommit']==SECOND['run']['head_sha'] and ln['secondActualTree']=='2ce1429b04a292c519c9ac9269beb4af1f8d2850' and len({ln['base'],ln['originalSourceCommit'],ln['priorActualCommit'],ln['sourceCommit'],ln['secondActualCommit'],a.head})==6 and ln['qa']==a.head and [ln[k]for k in ('baseLeaves','originalSourceLeaves','priorActualLeaves','sourceLeaves','secondActualLeaves','qaLeaves')]==[9589,9600,9607,9607,9607,9607]and ln['qaPaths']==sorted(['.github/workflows/equipment-06-06-elmarco-native-first.yml']+['scripts/equipment-models/06-06/'+p for p in ('browser.py','union.py')]),'exact original/source-width/QA-only ancestry and exact 3 modified QA paths');lineages.append(ln)
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual native case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json');gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act,focus_classes=check_cases(p,case,docs,pages,seeds);charts=charts_verify(p,images,docs,case,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);file_bounds=verify_file_bounds(p,load(p/'file-bounds.json'),images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'artifactFiles':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'nativeCharts':charts,'nativeNamedSnapshots':snap,'actions':act,'focusDepartureClasses':focus_classes,'nativeTextRoles':roles,'nativeFileGeometry':file_bounds,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact source+QA candidate union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual native headful standard-dist Chromium software evidence only; no equipment operation, manufacturing, biological, calibration, physical headset or formal engineering acceptance. Browser default link ink is separately identified.','cases':result},indent=2))
if __name__=='__main__':main()
