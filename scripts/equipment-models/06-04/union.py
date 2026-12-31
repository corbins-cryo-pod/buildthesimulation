"""Independently verify complete native Form4 evidence; modeled selftests never count as native."""
import argparse,hashlib,json,math,pathlib,re,urllib.parse,functools,subprocess
from PIL import Image,ImageFont,ImageDraw,ImageChops
ROOT='/equipment-prototypes/06-04/current/';KEY='bts.instrument.06-04.current.v1';SCHEMA='bts.06-04.virtual-geometry-journal.v1';FIXTURE='PASSIVE-BOX-DISPLAY-A+BTS-F4-RECTANGULAR-COUPON-A'
LEGACY='/simulations/equipment/06-04/simulator/index.html';ORBIT='/vendor/three/OrbitControls.js';SOLVER='/equipment/06-04/solver.mjs';PEER='/qa-peer.html';PEER_BYTES=b'<!doctype html><meta charset="utf-8"><title>Form4 QA peer only</title><p>Independent native storage peer.</p>\n'
BRANCH='refs/heads/equipment/qa-06-04-form4-client-b2687b'
CASES=('normal','pointer','authority','consent','gl','lifecycle','integrity','visual','narrow_320','narrow_390','narrow_768')
BOM_SHA='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';TEXT_SHA='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
FLAGS={'synthetic':True,'physical':False,'manufacturing':False,'material':False,'calibrated':False,'biocompatible':False}
SHA=lambda b:hashlib.sha256(b).hexdigest()
load=lambda p:json.loads(pathlib.Path(p).read_text())
canon=lambda x:json.dumps(x,ensure_ascii=False,separators=(',',':'))
norm=lambda x:' '.join(x.split())
def need(q,m):
 if not q:raise AssertionError(m)
def units(raw):
 if raw is None:return None
 b=raw.encode('utf-16le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
def blank():
 return {'clearance':{'mode':'centered','revision':0,'reported':False},'slice':{'orientation':'flat','spacingUm':100,'placement':'center','elevation':'base','support':'none','index':0,'revision':0,'reported':False}}
DIM={'flat':(10000,8000,1000),'edge-x':(1000,8000,10000),'edge-y':(10000,1000,8000)}
OPTIONS={'orientation':list(DIM),'spacingUm':[25,50,100,200],'placement':['center','right-touch','right-outside'],'elevation':['base','raised'],'support':['none','touch','overlap','gap']}
def geometry(s):
 dx,dy,dz=DIM[s['orientation']];spacing=s['spacingUm'];z=0 if s['elevation']=='base' else 1000;x=0 if s['placement']=='center' else 100000-dx//2+(1000 if s['placement']=='right-outside' else 0)
 lo=(x-dx//2,-dy//2,z);hi=(x+dx//2,dy//2,z+dz)
 posts=s['support']!='none';top=0 if not posts else {'touch':z,'overlap':z+100,'gap':z-200}[s['support']];w=min(400,min(dx,dy)//8*2);n=math.ceil((z+dz)/spacing);mid2=(2*s['index']+1)*spacing
 part=2*z<=mid2<2*(z+dz);post=posts and 0<=mid2<2*top
 mi=(lo[0],lo[1],0 if posts else lo[2]);ma=(hi[0],hi[1],hi[2]);faces=[{'axis':a,'minusUm':v-m,'plusUm':M-u}for a,v,u,m,M in zip('XYZ',mi,ma,(-100000,-62500,0),(100000,62500,210000))]
 minimum=min(v[k]for v in faces for k in ['minusUm','plusUm']);gap=z-top
 rows=[]
 for i in range(n):
  m=(2*i+1)*spacing;pa=2*z<=m<2*(z+dz);po=posts and m<2*top
  rows.append([i,i*spacing,(i+1)*spacing,m,dx*dy if pa else 0,4*w*w if po else 0,int(pa),4 if po else 0])
 contacts=[]if not posts else [{'id':f'post-{i}','projectedAreaUm2':w*w,'signedGapUm':gap,'contactAreaUm2':w*w if gap==0 else 0,'overlapVolumeUm3':w*w*max(0,-gap),'state':'gap'if gap>0 else'face-touch'if gap==0 else'overlap'}for i in range(4)]
 return {'n':n,'part':part,'post':post,'faces':faces,'minimum':minimum,'status':'outside'if minimum<0 else'touching'if minimum==0 else'inside','rows':rows,'partOccupied':sum(r[6]for r in rows),'postOccupied':sum(r[7]>0 for r in rows),'contacts':contacts,'dimensions':(dx,dy,dz),'partArea':dx*dy if part else 0,'postArea':4*w*w if post else 0,'mid2':mid2}
def state(raw):
 s=blank()
 if raw is None:return {'schema':SCHEMA,'fixture':FIXTURE,'flags':FLAGS,'events':[],'checkpoint':s}
 d=json.loads(raw);need(canon(d)==raw and list(d)==['schema','fixture','flags','events','checkpoint'] and d['schema']==SCHEMA and d['fixture']==FIXTURE and d['flags']==FLAGS and list(d['flags'])==list(FLAGS) and len(raw.encode('utf-8'))<=131072 and len(d['events'])<=256,'exact canonical Form4 journal')
 modes=['centered','tangent','offset'];fields={'slice-orientation':'orientation','slice-spacing':'spacingUm','slice-placement':'placement','slice-elevation':'elevation','slice-support':'support','slice-index':'index'}
 for e in d['events']:
  need(list(e)==['type','payload'],'strict typed event keys');a,v=e['type'],e['payload'];cl=s['clearance'];sl=s['slice']
  if a=='clearance-select':need(v in modes,'known original mode');cl.update(mode=v,reported=False)
  elif a=='clearance-cycle':need(v is None,'exact original cycle payload');cl.update(mode=modes[(modes.index(cl['mode'])+1)%3],reported=False)
  elif a=='clearance-reset':need(v is None,'exact original reset payload');s['clearance']=blank()['clearance']
  elif a=='clearance-inspect':need(v is None,'exact original inspect payload');cl['revision']+=1;cl['reported']=True
  elif a=='slice-reset':need(v is None,'exact slice reset payload');s['slice']=blank()['slice']
  elif a=='slice-inspect':need(v is None,'exact slice inspect payload');sl['revision']+=1;sl['reported']=True
  elif a=='slice-next':need(v is None,'exact next payload');sl['index']=(sl['index']+1)%geometry(sl)['n'];sl['reported']=False
  elif a in fields:
   k=fields[a]
   if k=='index':need(type(v)is int and 0<=v<geometry(sl)['n'],'logical index')
   else:need(type(v)==type(OPTIONS[k][0]) and v in OPTIONS[k],'exact bounded geometric option');sl['index']=0
   sl[k]=v;sl['reported']=False
   if k=='elevation'and v=='base':sl['support']='none'
   need(sl['elevation']=='raised'or sl['support']=='none','no base posts')
  else:raise AssertionError('unknown source event')
 need(d['checkpoint']==s and list(d['checkpoint'])==list(s) and all(list(d['checkpoint'][k])==list(s[k])for k in s),'exact independent state checkpoint')
 return d
def fmt(n):
 return str(int(n))if n==int(n)else format(n,'.12g')
def expected_labels(raw):
 d=state(raw);cl=d['checkpoint']['clearance'];sl=d['checkpoint']['slice'];g=geometry(sl);x={'centered':0,'tangent':11,'offset':14}[cl['mode']]
 faces=[{'axis':a,'minusMm':v+z,'plusMm':v-z}for a,v,z in zip('XYZ',[11,12,16],[x,0,0])];minimum=min(f[k]for f in faces for k in ('minusMm','plusMm'));status='outside'if minimum<0 else'touching'if minimum==0 else'inside'
 return {'sequence':'Journal events '+str(len(d['events'])),'clearance-status':status.upper()+' · minimum '+str(minimum)+' mm','clearance-faces':'\n'.join(f"{f['axis']}: {f['minusMm']} mm / {f['plusMm']} mm"for f in faces),'clearance-revision':'Original detached report R'+str(cl['revision']) if cl['reported']else'No current clearance report','slice-index-label':f"{sl['index']+1} / {g['n']}",'envelope-limit':g['status'].upper()+' · minimum '+fmt(g['minimum']/1000)+' mm','envelope-faces':'\n'.join(f"{f['axis']}: {fmt(f['minusUm']/1000)} / {fmt(f['plusUm']/1000)} mm"for f in g['faces']),'occupied':f"{g['partOccupied']} part slices · {g['postOccupied']} support slices",'slice-mid':fmt(g['mid2']/2000)+' mm above nominal base','section-area':f"{fmt(g['partArea']/1e6)} mm² part · {fmt(g['postArea']/1e6)} mm² supports",'contacts':'\n'.join(f"{q['id']}: {q['state']} · gap {fmt(q['signedGapUm']/1000)} mm · overlap {fmt(q['overlapVolumeUm3']/1e9)} mm³"for q in g['contacts']) if g['contacts']else('Raised fixture without authored supports.'if sl['elevation']=='raised'else'Base fixture; no separate supports.'),'revision':'Synthetic geometric report R'+str(sl['revision']) if sl['reported']else'No current synthetic report'},d,g
PUB={ROOT+x for x in ['index.html','app.mjs','session.mjs','rig.mjs','pointer.mjs','original-model.mjs','slicing.mjs','station.css','model-manifest.json']}|{'/equipment/06-04/form4-static.glb','/equipment/06-04/solver.mjs','/equipment/06-04/front.webp','/equipment/06-04/detail.webp','/simulations/crystal-palace/working-models/06-04.glb.gz','/vendor/three/three.module.js','/vendor/three/three.core.js','/vendor/three/OrbitControls.js','/scripts/theme.js','/scripts/viewer-theme.js','/styles/theme.css','/styles/viewer-theme.css','/styles/technical-publication.css','/fonts/tex-gyre-schola/texgyreschola-regular.otf','/fonts/tex-gyre-schola/texgyreschola-bold.otf','/fonts/urw-base35/C059-Roman.otf','/fonts/urw-base35/URWGothic-Demi.otf','/fonts/bodoni/BodoniMT-Compressed.ttf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
REQUIRED=PUB-{ROOT+'model-manifest.json','/fonts/urw-base35/C059-Roman.otf','/favicon.ico','/favicon-16.png','/favicon-32.png'}
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/favicon-48.png','/favicon.svg','/apple-touch-icon.png','/site.webmanifest'}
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
    elif named in pins:w=pins[named]
    else:
     w=page['serverBodies'].get(i);need(w and w['path']==named,'exact retained server file')
     if named==PEER:need((w['bytes'],w['sha256'])==(len(PEER_BYTES),SHA(PEER_BYTES)),'exact QA peer only')
     else:
      generated=legacy and (re.fullmatch(r'/_astro/[A-Za-z0-9_.-]+[.](?:js|css|woff2?)',named) or named=='/search-index.json')
      allowed=generated or named in ICONS or legacy and named.startswith('/fonts/')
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
    need(LEGACY in paths and '/equipment/06-04/form4-static.glb'in paths and d['legacyReady']=='true','genuine legacy model route');legacy_count+=1;continue
   if u.path==PEER:need(PEER in paths and ev['snapshot']['draws']==0 and not ev['writes'],'explicit QA peer only');continue
   need(u.path==ROOT and ROOT+'index.html'in paths and all(x in PUB or x in ICONS for x in paths),'exact current source route only')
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
 need(q['url']==d['frame']['url']and q['ordinal']<=end['ordinal']and q['at']<=end['at']and q['rawUnits']==units(q['raw'])and q['writes']<=len(ev['writes']),'actual source snapshot/current raw UTF16/document')
 if q['phase']=='ready'and not q['hidden']:
  labels,d0,g=expected_labels(q['raw']);need(all(q['labels'][k]==v for k,v in labels.items()),'actual source live readout exact independent arithmetic '+q['name'])
  cl=d0['checkpoint']['clearance'];sl=d0['checkpoint']['slice'];expected={'clearance-select':cl['mode'],'slice-orientation':sl['orientation'],'slice-spacing':str(sl['spacingUm']),'slice-placement':sl['placement'],'slice-elevation':sl['elevation'],'slice-support':sl['support'],'slice-index':str(sl['index'])}
  need(q['values']==expected and q['exportDisabled']is False and q['dataHidden']is False,'native exact source control/current data state')
  for id in ('slice-report','csv','png'):need(q['controls'][id]is (not sl['reported']),'native report enablement')
  need(q['controls']['clearance-report']is(not cl['reported']),'native original report enablement')
  if q['authority']:
   need(q['authorityText']=='Exclusive virtual writer lease'and any(x['name']==KEY and x['granted']is True and x['options']=={'mode':'exclusive','ifAvailable':True}and x['callback']<=q['ordinal']and(x['released']is None or x['released']>q['ordinal'])for x in ev['leases']),'actual native writer lease identity')
  else:need(q['authorityText']=='Known read-only virtual record'and q['actionDisabled']and q['importDisabled']and q['newDisabled'],'native reader no mutation')
def delta(docs,a,b,typ=None,payload=None,selector=None):
 need(same(a,b)and a['authority']and b['authority']and b['writes']==a['writes']+1 and b['raw']!=a['raw'],'actual one-write source transition')
 ev=doc(docs,a)['evidence'];w=ev['writes'][a['writes']]
 need(w['before']==a['raw']and w['raw']==b['raw']==w['readback']and w['rawUnits']==units(b['raw'])and a['ordinal']<w['ordinal']<=b['ordinal']and w['authority']and ROOT+'app.mjs'in w['stack']and ROOT+'session.mjs'in w['stack'],'actual native write prior/raw/readback/owner stack')
 if typ is not None:
  old=state(a['raw']);new=state(b['raw']);need(new['events']==old['events']+[{'type':typ,'payload':payload}],'exact canonical event prefix + one typed action (no history rewrite)')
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
 actual=subprocess.check_output(['node','scripts/equipment-models/06-04/geometry.mjs',str(p)],text=True);need(a==b==json.loads(actual),'dual and independently rerun reciprocal native geometry')
 need([x['name']for x in a['images']]==[x['name']for x in images]and[x['name']for x in a['rays']]==[x['name']for x in rays],'exact native geometry image/owner roster')
 if case=='normal':expected=[('normal-direct','direct','whole',None,'light'),('normal-history','history','cabinet',seeds['normal']['raw'],'light'),('normal-build','build','build',seeds['normal']['raw'],'light'),('normal-coupon','coupon','coupon',seeds['normal']['raw'],'light')]
 elif case=='pointer':
  n=state(seeds['a']['raw']);r3=next(x for x in rays if x['name']=='touch-switch')['after']['raw'];expected=[('pointer-history','history','front',r3,'light')]
 elif case=='visual':expected=[(f'{t}-{a0}-{v}',a0,v,seeds['visual']['raw'],t)for t in ('light','dark')for a0,vs in [('direct',['whole','cabinet','front','rear','detached']),('history',['whole','cabinet','front','rear']),('build',['build']),('coupon',['coupon'])]for v in vs]
 elif case.startswith('narrow_'):expected=[(f"{case.split('_')[1]}-{t}-model",'coupon','coupon',seeds['visual']['raw'],t)for t in('light','dark')]
 else:expected=[]
 need([r['name']for r in images]==[x[0]for x in expected],'exact per-case actual model image roster')
 signatures={}
 for r,g,want in zip(images,a['images'],expected):
  expect_model(r,*want[1:]);im=png(p,r);s=r['scene'];q=r['snapshot'];d=doc(docs,q);ev=d['evidence'];before=r['before'];need(same(before,q) and r['native']=={k:q[k]for k in('page','loader','frame')}and s==r['afterScene']and r['geometry']==r['afterGeometry']and before['raw']==q['raw']==s['raw']and before['writes']==q['writes']and q['authority'] and q['phase']=='ready'and q['hidden']is False and q['draws']>0 and before['ordinal']<=q['ordinal'],'actual current renderer/source/readout/writer screenshot bracket')
  matte=('#e8dfce'if r['theme']=='light'else'#302f2d');need(r['matte']['shared']==r['matte']['css']==matte and r['matte']['clear']in ev['clears'] and r['matte']['clear']['ordinal']<=q['ordinal'],'actual native selected matte/clear')
  rgb=bytes.fromhex(matte[1:]);clr=r['matte']['clear']['rgba'];need(max(abs(x-y/255)for x,y in zip(clr[:3],rgb))<=2/255 and abs(clr[3]-1)<1e-6,'actual native GL clear color')
  need(g['asset']==s['asset']and g['view']==r['view']and g['theme']==r['theme']and g['raw']==q['raw']and g['sourceCount']==len(s['roster'])and len(g['samples'])==len(r['samples'])==81,'reciprocal native image role')
  fg=bg=fh=bh=0
  for v,h in zip(r['samples'],g['samples']):
   need(v['owner']=='f4-model'and list(im.getpixel((v['px'],v['py'])))==v['rgb']and (h is None)==(v['hit']is None),'actual compositor sample pixel and CPU owner')
   distance=max(abs(x-y)for x,y in zip(v['rgb'],rgb))
   if h is None:bh+=1;bg+=distance<=3
   else:fh+=1;fg+=distance>5
  need(fg>=2 and bg>=2 and fg>=fh*.60 and bg>=bh*.60,'actual native geometry silhouette and matte foreground/background proof')
  sig=(r['theme'],r['asset'],r['view'],tuple(s['camera']),tuple(s['projection']))
  if r['sha256']in signatures:need(signatures[r['sha256']]==sig,'unrelated duplicate native model image')
  signatures[r['sha256']]=sig
 want_rays=['normal-source-switch']if case=='normal'else['mouse-switch','pen-switch','touch-switch']if case=='pointer'else[]
 need([r['name']for r in rays]==want_rays,'exact native original switch action roster')
 for r,g in zip(rays,a['rays']):
  need(r['view']=='detached'and r['theme']=='light'and r['scene']['asset']==r['afterScene']['asset']=='direct'and g['hit']['node']==g['afterHit']['node']==45 and g['hit']['action']==g['afterHit']['action']=='clearance-cycle'and g['hit']['nativeUUID']==r['hit']['uuid']==r['afterHit']['uuid'],'native reciprocal actual source switch identity')
  a0,b0=r['before'],r['after'];w=delta(docs,a0,b0,'clearance-cycle',None);ev=doc(docs,a0)['evidence'];kind=r['kind'];need(kind==('mouse'if r['name']in('normal-source-switch','mouse-switch')else 'pen'if r['name']=='pen-switch'else'touch'),'exact native owner input kind')
  es=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['id']=='f4-model'and e['type']in('pointerdown','pointerup')and e['pointerType']==kind and e['raw']==a0['raw']and abs(e['x']-r['x'])<=1 and abs(e['y']-r['y'])<=1 and e['primary']is True)
  need(any(x['type']=='pointerdown'and x['buttons']==1 and x['button']==0 and any(y['type']=='pointerup'and y['buttons']==0 and y['button']==0 and y['pointerId']==x['pointerId']and y['ordinal']>x['ordinal']for y in es)for x in es),'genuine native same pointer down/up source owner')
  if r['name']=='normal-source-switch':
   bl=event_match(ev,a0,{**b0,'ordinal':w['ordinal']-1},lambda e:e['type']=='blur'and e['view']=='detached'and e['tag']=='BUTTON'and e['targetWindow']is False and e['raw']==a0['raw'])
   exact_descendant_blur(r['focus'],es,bl)
  need(b0['labels']['feature']=='Only active original virtual control: cycle independent teaching block position · detached_position_switch','actual native visible source selection')
 return len(images),len(rays)
FONT_PATHS={'BTS Century':'public/fonts/tex-gyre-schola/texgyreschola-regular.otf','BTS Gothic':'public/fonts/urw-base35/URWGothic-Demi.otf','BTS Headline':'public/fonts/bodoni/BodoniMT-Compressed.ttf'}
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

def verify_overview(p,x,model,docs,reader=png):
 initial=x['initial'];n=x['native'];q=model['snapshot'];ev=doc(docs,n)['evidence'];before=n['before'];after=n['after'];scene=model['scene']
 need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame']) and n['scene']==scene and before['raw']==after['raw']==q['raw'] and before['rawUnits']==after['rawUnits']==units(q['raw']) and before['authority'] and after['authority'] and before['writes']==after['writes']==q['writes']==0 and q['ordinal']<=before['ordinal']<=after['ordinal']<=ev['snapshot']['ordinal'],'actual overview native source owner')
 r=initial['rect'];width,height,dpr=initial['viewport'];box=[math.floor(r['x']),math.floor(r['y']),math.ceil(r['x']+r['w']),math.ceil(r['y']+r['h'])];client=initial['doc'][2]
 need(x['documentBox']==box and initial['viewport']==x['viewport'] and initial['theme']==x['theme'] and initial['text']==x['text'] and initial['owner']=={'tag':'SECTION','id':'data'if x['selector']=='#data'else'','connected':True} and dpr==1 and 0<=box[0]<box[2]<=client<=width and 0<=box[1]<box[3]<=initial['doc'][1] and x['elementBox']==r,'exact native overview invariant rectangle')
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
 width=int(case.split('_')[1]);expected=[(f'{width}-{t}-{name}',t,selector)for t in ('light','dark')for name,selector in [('data','#data'),('reference','.reference')]]
 need([(x['name'],x['theme'],x['selector'])for x in rows]==expected,'exact narrow native overview roster')
 for x in rows:
  need(x['file']=='overview-'+x['name']+'.png'and x['viewport']==[width,844,1],'exact overview file/native viewport')
  model=next(r for r in images if r['name']==f"{width}-{x['theme']}-model");verify_overview(p,x,model,docs)
 return len(rows)
def roles_verify(p,rows,images,docs,case,seeds):
 if not case.startswith('narrow_'):need(rows==[],'no unrelated text role rows');return 0
 need(len(rows)==192,'exact narrow native text role cardinality');width=int(case.split('_')[1]);manifest=load(pathlib.Path(__file__).with_name('roles.json'));keys=[(t,r['role'],i)for t in('light','dark')for r in manifest for i,_ in enumerate(r['texts'])]
 need(len(keys)==len(rows)==192 and [(x['mode'],x['role'],x['ordinal'])for x in rows]==keys,'complete exact native role roster and order')
 by={ (x['mode'],x['role'],x['ordinal']):x for x in rows };composed_cache={};signatures={}
 expected_dynamic,d0,g=expected_labels(seeds['visual']['raw'])
 for mode in('light','dark'):
  model=next(x for x in images if x['name']==f'{width}-{mode}-model');q=model['snapshot']
  paper=[245,241,230]if mode=='light'else[38,37,35];ink=[17,17,17]if mode=='light'else[238,229,213];muted=[81,72,62]if mode=='light'else[210,197,175]
  for spec in manifest:
   role,selector,font=spec['role'],spec['selector'],spec['font']
   for i,text in enumerate(spec['texts']):
    r=by[(mode,role,i)];expected=('Dark'if mode=='light'else'Light')if role=='theme'else text
    if role=='readout-value':need(norm(expected_dynamic[spec['ids'][i]])==expected,'QA roster independent dynamic state sanity')
    need(r['file']==f'role-{width}-{mode}-{role}-{i:02d}.png'and r['selector']==selector and r['text']==expected and r['font'].replace('"','').split(',')[0].strip()==font and r['size']>=12 and r['theme']==mode and r['viewport']==[width,844,1] and r['width']==width,'exact native role content and face '+role+' '+str(i))
    client=exact_client_width(r['scroll'],width)
    identity=r['identity'];selected=role=='asset'and i==3 or role=='theme'and mode=='dark';disabled=role=='view'and i!=6 or role=='records-button'and i==6
    need(identity['connected']is True and identity['ordinal']==i and identity['tag']==spec['tag']and identity['id']==(spec['ids'][i]or'')and identity['disabled']is disabled and(identity['selected']=='true')is selected,'actual exact role DOM owner and state')
    need(r['weight']==('600'if font=='BTS Gothic'else '400'),'exact actual font weight')
    n=r['native'];a,b=n['before'],n['after'];ev=doc(docs,n)['evidence'];need((n['page'],n['loader'],n['frame'])==(q['page'],q['loader'],q['frame'])and n['scene']==model['scene']and a['raw']==b['raw']==q['raw']==seeds['visual']['raw']and a['authority']and b['authority']and a['writes']==b['writes']==q['writes']==0 and a['phase']==b['phase']=='ready'and not a['hidden']and not b['hidden']and q['ordinal']<=a['ordinal']<=b['ordinal']<=ev['snapshot']['ordinal']and a['url']==b['url']==ev['snapshot']['url'],'actual role native document/source/writer/raw bracket')
    need(a['at']<=b['at']and a['at']>=q['at']and any(x['granted']is True and x['name']==KEY and x['callback']<=a['ordinal']and(x['released']is None or x['released']>b['ordinal'])for x in ev['leases']),'actual role native writer lease')
    rect=r['rect'];need(rect['w']>=r['size']*.5 and rect['h']>=r['size']*.5 and rect['x']>=-1 and rect['x']+rect['w']<=client+1,'native actual role bounds')
    full=r['composed'];need(full['file']==f"role-composed-{width}-{mode}-{full['sha256']}.png"and full['bitmap']==[width,844],'native full compositor file identity')
    if full['file']not in composed_cache:composed_cache.clear();composed_cache[full['file']]=png(p,full)
    frame=composed_cache[full['file']];bounds=[rect,*r['members']];clip=[max(0,math.floor(min(x['x']for x in bounds))),max(0,math.floor(min(x['y']for x in bounds))),min(width,math.ceil(max(x['x']+x['w']for x in bounds))),min(844,math.ceil(max(x['y']+x['h']for x in bounds)))]
    need(full['clip']==clip and clip[0]<clip[2]and clip[1]<clip[3],'native composed exact clipping')
    im=png(p,r);want=frame.crop(clip);need(im.size==want.size and ImageChops.difference(im,want).getbbox()is None,'actual native glyph crop equals composed screenshot')
    sig=(r['text'],mode,font,r['bitmap'][0],r['bitmap'][1])
    if r['sha256']in signatures:need(sig==signatures[r['sha256']],'unrelated repeated role PNG')
    signatures[r['sha256']]=sig
    target=muted if role in('kicker','small','caption','footer')else ink;bg=paper
    if selected:target=[17,17,17];bg=[188,164,127]
    need(r['paper']==paper and r['cssBackground']==bg,'native exact source background palette')
    if disabled:target=[round((a+b)/2)for a,b in zip(target,paper)]
    members=r['members'];need(members and ''.join(re.sub(r'\s+','',m['text'])for m in members)==re.sub(r'\s+','',expected),'exact native glyph member roster')
    previous={};core=0
    for m in members:
     need(max(abs(a-b)for a,b in zip(m['ink'],target))<=1 and m['owner']['contained']is True and isinstance(m['owner']['tag'],str)and m['owner']['rootTag']==identity['tag']and m['owner']['rootId']==identity['id']and m['owner']['roleOrdinal']==i,'native glyph owner/source ink')
     need(m['kind']==('native-select-band'if role=='select'else'native-range')and type(m['node'])is int and type(m['begin'])is int and type(m['end'])is int and m['begin']>=previous.get(m['node'],0)and m['end']-m['begin']==len(units(m['text'])),'exact native Range or native select band member offsets')
     previous[m['node']]=m['end'];need(m['w']>0 and m['h']>=r['size']*.5 and m['x']>=clip[0]-1 and m['y']>=clip[1]-1 and m['x']+m['w']<=clip[2]+1 and m['y']+m['h']<=clip[3]+1,'native member entirely in actual composed clip')
     box=[max(clip[0],math.floor(m['x'])),max(clip[1],math.floor(m['y'])),min(clip[2],math.ceil(m['x']+m['w'])),min(clip[3],math.ceil(m['y']+m['h']))]
     strict,_=ink_support(frame,box,m['text'],font,r['size'],target,bg);core+=strict
    need(core>0,'actual role strict glyph core support')
 return len(rows)
def verify_downloads(p,rows,sn,docs,case,seeds):
 expected={'normal':[('normal-journal.json','#download','06-04-geometry-journal.json'),('normal-clearance.json','#clearance-report','06-04-clearance-report.json'),('normal-slice.json','#slice-report','06-04-slice-report.json'),('normal.csv','#csv','06-04-synthetic-slices.csv'),('normal.png','#png','06-04-synthetic-layer.png')],'integrity':[('forensic.utf16le','#forensic','06-04-unvalidated-exact.utf16le')]}.get(case,[])
 need([(r['file'],r['selector'],r['suggested'])for r in rows]==expected,'complete exact native download roster')
 for r in rows:
  file=p/r['file'];b=file.read_bytes();need((len(b),SHA(b))==(r['bytes'],r['sha256']),'exact native download file bytes');a,z=named_bracket(r,sn,'download:'+r['file']);unchanged(docs,a,z,'native export no journal mutation');ev=doc(docs,a)['evidence']
  click=event_match(ev,a,z,lambda x:x['id']==r['selector'][1:]and x['type']=='click'and x['raw']==a['raw']);need(len(click)==1,'actual trusted native download action')
  blob=[x for x in ev['blobs']if x['size']==x['bytes']==r['bytes']and x['sha256']==r['sha256']and click[0]['ordinal']<x['ordinal']and x['revoked']>x['ordinal']];need(len(blob)==1,'actual export blob source and revocation')
  if r['file']=='forensic.utf16le':need(b==a['raw'].encode('utf-16le','surrogatepass')and a['rawUnits']==units(a['raw'])and a['phase']=='corrupt','exact forensic UTF16 native download');continue
  raw=seeds['normal']['raw'];need(a['raw']==raw and a['authority'],'current exact source report export');model=seeds['normal']['state'];g=geometry(state(raw)['checkpoint']['slice'])
  if r['file']=='normal-journal.json':need(b==raw.encode(),'actual canonical native journal export')
  elif r['file']=='normal-clearance.json':need(json.loads(b)==model['report']['clearance'],'exact original source report native JSON')
  elif r['file']=='normal-slice.json':
   j=json.loads(b);need(j==model['report']['slice'] and j['summary']['partOccupied']==g['partOccupied']and j['summary']['postOccupied']==g['postOccupied']and j['envelope']['faces']==g['faces']and j['contacts']==g['contacts'],'exact native synthetic report and independent geometry')
  elif r['file']=='normal.csv':
   header='index,lower_um,upper_um,midpoint_um_times2,part_area_um2,post_area_um2,part_count,post_count';need(b.decode()==header+'\n'+'\n'.join(','.join(str(x)for x in row)for row in g['rows'])+'\n','exact independent native CSV rows')
  else:
   im=Image.open(file).convert('RGBA');plot=r['plot'];need(im.size==(plot['width'],plot['height'])and SHA(im.tobytes())==plot['rgbaSha256'],'native PNG exact current canvas pixels')
   need(im.size==(660,360)and im.getpixel((330,192))==(100,141,124,255)and im.getpixel((3,3))==(231,223,207,255),'native independent part/background sample: actual source selected geometry plot')
def named_bracket(row,sn,prefix,before='before',after='after'):
 a,z=row[before],row[after]
 need(a==sn[prefix+':before'] and z==sn[prefix+':'+('selected' if after=='selected' else 'after')],'exact named canonical snapshot bracket '+prefix)
 return a,z
def verify_files(p,rows,docs,case,seeds,sn):
 names=['A.json','B.json','A2.json','B2.json','cancel-stale.json','bom.json','malformed.json','noncanonical.json','oversize.json','dialog-cancel.json','dialog-escape.json','identical.json']if case=='consent'else['repair.json']if case=='integrity'else[]
 need([r['name']for r in rows]==names,'complete exact native chooser input roster')
 bytes_expected={}
 if case=='consent':
  A=seeds['a']['raw'].encode();B=seeds['b']['raw'].encode();V=seeds['visual']['raw'].encode()
  bytes_expected=dict(zip(names,[A,B,A,V,A,b'\xef\xbb\xbf'+A,b'\xc3\x28',A+b' ',b' '*131073,A,A,V]))
 elif case=='integrity':bytes_expected={'repair.json':seeds['a']['raw'].encode()}
 records={}
 for r in rows:
  b=(p/r['name']).read_bytes();need(b==bytes_expected[r['name']]and(len(b),SHA(b))==(r['bytes'],r['sha256']),'native input exact actual file bytes')
  a,z=named_bracket(r,sn,'file:'+r['name'],after='selected');unchanged(docs,a,z,'native selection before explicit consent no source writes');ev=doc(docs,a)['evidence']
  changes=event_match(ev,a,z,lambda x:x['type']=='change'and x['id']=='import'and x['files']==[{'name':r['name'],'size':r['bytes']}])
  clicks=event_match(ev,a,z,lambda x:x['type']=='click'and x['id']=='import')
  need(len(changes)==len(clicks)==1 and clicks[0]['ordinal']<changes[0]['ordinal'],'actual trusted native chooser click/change/file')
  rr=[x for x in ev['files']if x['name']==r['name']]
  if r['oversize']:need(r['name']=='oversize.json'and not rr and not z['modal'],'native oversize selection refused before bytes');continue
  need(len(rr)==1,'exact actual native File.arrayBuffer call');q=rr[0]
  need(q['selection']=={'ordinal':changes[0]['ordinal'],'index':0,'name':r['name'],'size':r['bytes']}and q['bytes']==r['bytes']and q['sha256']==r['sha256']and q['size']==r['bytes']and changes[0]['ordinal']<q['ordinal']<q['nativeResolved']<=q['delivered']and q['defer']==r['defer'],'exact actual selected native File identity, bytes and ordinal/delivery')
  records[r['name']]=q
 return records
def consent_commit(docs,a,b,raw,identical=False):
 ev=doc(docs,a)['evidence'];need(same(a,b)and a['modal']and not b['modal']and b['raw']==raw,'actual native modal and terminal raw')
 if identical:unchanged(docs,a,b,'identical canonical explicit consent no write');w=None
 else:w=delta(docs,a,b)
 last=w['ordinal']if w else b['ordinal']+1
 click=event_match(ev,a,{**b,'ordinal':last-1},lambda x:x['id']=='affirm'and x['type']=='click'and x['modal']and x['raw']==a['raw']);need(len(click)==1,'native explicit confirmation before exact write or identical return')
 closes=[x for x in ev['modal']if x['type']=='close'and click[0]['ordinal']<x['ordinal']<last];need(len(closes)==1,'actual native modal closed before source write')
 return w
def exact_names(sn,expected):
 need(set(sn)==set(expected)and len(sn)==len(expected),'exact actual named snapshot roster')
def gl_retirement(a,w,b,p0,p1,ev,peer):
 need(w['phase']=='held' and w['authority']is False and w['nativeLost']is True and w['hidden']is True and w['dataHidden']is True and w['actionDisabled']is True and w['exportDisabled']is True and b['phase']=='held' and b['authority']is False and b['nativeLost']is False and b['hidden']is True and b['dataHidden']is True and b['actionDisabled']is True and b['exportDisabled']is True and w['raw']==b['raw']==p1['raw'] and p0['raw']==a['raw'] and same(a,w)and same(w,b)and same(p0,p1),'actual peer drift while graphics lost publishes terminal source authority')
 need(a['ordinal']<w['ordinal']<=b['ordinal'] and a['reads']==w['reads']==b['reads']and a['writes']==w['writes']==b['writes']and a['draws']==w['draws']==b['draws'],'retired held graphics no storage reads/writes or draws')
 events=[x for x in ev['storage']if a['ordinal']<x['ordinal']<=w['ordinal'] and x['key']==KEY]
 need(len(events)==1,'one actual trusted peer storage event while graphics held')
 e=events[0];need(e['trusted']is True and e['local']is True and e['oldValue']==a['raw'] and e['newValue']==e['current']==w['raw'],'actual peer storage exact old/new/current bytes')
 external=[x for x in peer['external']if p0['ordinal']<x['ordinal']<=p1['ordinal']]
 need(len(external)==1 and external[0]['before']==a['raw'] and external[0]['raw']==w['raw'],'actual exact external peer mutation')
 leases=[x for x in ev['leases']if x['name']==KEY and x['granted']is True]
 need(len(leases)==1 and leases[0]['callback']<=a['ordinal'] and e['ordinal']<leases[0]['released']<=w['ordinal'],'actual exclusive lease released after peer event and before observed held snapshot')
 return True
def lifecycle_receipt(action,ph,a,b,peer,docs):
 r=action['receipt'];arm=action['arm']
 need(arm['url']==a['url'] and arm['raw']==a['raw'] and arm['rawUnits']==a['rawUnits'] and arm['phase']=='ready' and arm['authority'] is True and arm['hidden'] is False and arm['actionDisabled'] is False and arm['writes']==a['writes'] and arm['ordinal']>a['ordinal'],'explicit late observer armed after admitted source ready')
 current=[x for x in ph if x['url']==a['url']]
 need(len(current)==2 and [x['stage']for x in current]==['before','after']and current[1]==r,'exact before/late-after native pagehide receipt')
 before,after=current
 for x in current:
  need(x['trusted'] is True and x['currentWindow'] is True and type(x['persisted'])is bool and type(x['targetWindow'])is bool and type(x['targetDocument'])is bool and x['targetWindow']!=x['targetDocument'] and x['eventPhase']in (1,2) and x['armOrdinal']==arm['ordinal'] and x['raw']==a['raw'] and x['rawUnits']==a['rawUnits'] and x['writes']==a['writes'],'genuine same Window pagehide owner and exact raw')
 need(before['eventId']==after['eventId']==before['ordinal'] and arm['ordinal']<before['ordinal']<after['ordinal'] and before['at']<=after['at'] and before['eventPhase']==after['eventPhase'] and before['targetWindow']==after['targetWindow'] and before['targetDocument']==after['targetDocument'] and before['persisted']==after['persisted'],'same native event exact before/late after order')
 need(before['phase']=='ready' and before['authority'] is True and before['hidden'] is False and after['phase']=='departed' and after['authority'] is False and after['hidden'] is True and after['dataHidden'] is True and after['actionDisabled'] is True,'source retired between same native event observers')
 def own(snapshot,needed):
  need(type(snapshot) is dict and set(snapshot)=={'held','pending'} and type(snapshot['held'])is list and type(snapshot['pending'])is list,'actual native lease query schema')
  owned=[x for x in snapshot['held']if x['name']==KEY];waiting=[x for x in snapshot['pending']if x['name']==KEY]
  need(len(owned)==needed and waiting==[],'actual native lease count and pending')
  if needed:
   x=owned[0];need(x['mode']=='exclusive'and type(x['clientId'])is str and x['clientId'],'native exclusive lease client');return x['clientId']
 initial=own(action['initialLease'],1);own(action['peerLease'],0);successor=own(action['successorLease'],1)
 # Chromium may reuse a LockManager clientId across navigation of one
 # native tab. Prove a fresh document-owned request and grant around the
 # intervening genuinely empty peer query, rather than inventing a new ID.
 need(a['page']==peer['page']==b['page'] and a['frame']==peer['frame']==b['frame'] and len({a['loader'],peer['loader'],b['loader']})==3,'one native tab/frame with three distinct document loaders')
 need(type(a['page'])is int and all(type(x['loader'])is str and x['loader'] and type(x['frame'])is str and x['frame'] for x in (a,peer,b)),'exact native tab/document identities')
 origin=urllib.parse.urlsplit(a['url']);need(a['url']==b['url'] and origin.path==ROOT and peer['url']==urllib.parse.urlunsplit((origin.scheme,origin.netloc,PEER,'','')),'source/peer/source exact same-tab navigation URLs')
 need(a['raw']==peer['raw']==b['raw'] and a['writes']==peer['writes']==b['writes']==0 and a['authority']is b['authority']is True and peer['authority']is False and a['phase']==b['phase']=='ready','exact old and fresh writer and intervening read-only peer')
 for q in (a,peer,b):
  d=doc(docs,q);f=d['frame'];need(f['loaderId']==q['loader'] and f['url']==q['url'],'actual current native document loader and URL')
  ev=d['evidence'];leases=[x for x in ev['leases']if x['name']==KEY]
  if q is peer:need(leases==[],'intervening actual peer did not obtain source lease')
  else:
   need(len(leases)==1,'one exact native request in each distinct source document')
   x=leases[0];need(x['granted']is True and x['options']=={'mode':'exclusive','ifAvailable':True} and type(x['requested'])is int and type(x['callback'])is int and 0<x['requested']<x['callback']<=q['ordinal'] and (x['released']is None or x['released']>q['ordinal']),'actual independent exclusive request and grant in current source document')
 # Distinct or reused client ID cannot substitute for any of the above.

 return True
def check_cases(p,case,d,docs,pages,seeds):
 snaps=load(p/'snapshots.json');sn={x['name']:x for x in snaps};need(len(sn)==len(snaps),'unique native case snapshot names')
 for q in snaps:compare_snapshot(docs,q)
 raws=load(p/'raws.json');r22=load(p.parent/'replay22.json');r24=load(p.parent/'replay24.json');need(r22==r24==json.loads(subprocess.check_output(['node','scripts/equipment-models/06-04/fixtures.mjs','--replay',str(p/'raws.json')],text=True)),'exact dual fresh canonical replay')
 expected_raw=[{k:q[k]for k in ['name','page','loader','raw']} for q in snaps if not(q['phase']=='corrupt' or q['name']in('forensic-before','download:forensic.utf16le:before','download:forensic.utf16le:after','repair:modal'))]
 # Every parseable actual snapshot is covered, excluding only explicit corrupt receipt state.
 need(raws==expected_raw and len(raws)==len(r22),'exact native canonical role roster')
 for x,r in zip(raws,r22):need({k:r[k]for k in x}==x and r['record']==state(x['raw']) and r['rawUTF16']==units(x['raw']),'independently replayed canonical checkpoint and raw UTF16')
 actions=load(p/'actions.json');rays=load(p/'rays.json');images=load(p/'images.json')
 for r in images:named_bracket(r,sn,'image:'+r['name'],after='snapshot')
 for r in rays+actions:
  if r['name']!='native-pagehide':named_bracket(r,sn,r['name'])
 files=verify_files(p,load(p/'files.json'),docs,case,seeds,sn);verify_downloads(p,load(p/'downloads.json'),sn,docs,case,seeds)
 names=[];page_labels=[q['label']for q in pages]
 expected_pages={'normal':['normal'],'pointer':['pointer'],'authority':['owner','reader','aba-owner','aba-reader'],'consent':['consent'],'gl':['gl','gl-peer'],'lifecycle':['lifecycle'],'integrity':['denied','poison','corrupt'],'visual':['visual']}.get(case,[case]);need(page_labels==expected_pages,'exact case native page roster')
 if case=='normal':
  need(sn['normal-initial']['raw']is None and sn['normal-initial']['writes']==0,'blank original native entry')
  events=seeds['normal']['record']['events'][1:];want=[('clearance-inspect1','clearance-inspect','clearance-inspect',None,None),('clearance-offset','clearance-select','clearance-select','offset','End'),('clearance-inspect2','clearance-inspect','clearance-inspect',None,None),('edge-x','slice-orientation','slice-orientation','edge-x','ArrowDown'),('spacing-200','slice-spacing','slice-spacing',200,'End'),('outside','slice-placement','slice-placement','right-outside','End'),('raised','slice-elevation','slice-elevation','raised','End'),('gap','slice-support','slice-support','gap','End'),('last-layer','slice-index','slice-index',54,'End'),('slice-inspect','slice-inspect','slice-inspect',None,None)]
  need([(a['name'],a['id'],a['type'],a['payload'],a['key'])for a in actions]==want and events==[{'type':x[2],'payload':x[3]}for x in want],'exact source native typed DOM action roster')
  for r in actions:
   sensor=lambda x:x['id']==r['id']and x['type']==('click'if r['key']is None else 'change')and(r['key']is None or x['value']==str(r['payload']))
   need(r['before']==sn[r['name']+':before']and r['after']==sn[r['name']+':after'],'native action snapshot identity');delta(docs,r['before'],r['after'],r['type'],r['payload'],sensor)
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw'] and sn['normal-reload']['writes']==0 and sn['normal-reload']['loader']!=sn['normal-final']['loader'],'exact native reload previous journal')
  names=['normal-initial','normal-final','normal-reload']+[f"{x['name']}:{s}"for x in actions+rays for s in('before','after')]+[f"image:{x['name']}:{s}"for x in images for s in('before','after')]+[f"download:{x['file']}:{s}"for x in load(p/'downloads.json')for s in('before','after')]
 elif case=='pointer':
  modes=['synthetic','drag','right-pan','wheel','chord'];need([r['name']for r in actions]==modes and all(r['kind']=='pointer-inert'for r in actions),'exact native inert pointer roster')
  for r in actions:
   a,b=r['before'],r['after'];unchanged(docs,a,b,'pointer inert exact raw');ev=doc(docs,a)['evidence'];xs=[x for x in ev['events']if a['ordinal']<x['ordinal']<=b['ordinal']and x['id']=='f4-model']
   m=r['name'];need(r['hit']['name']=='detached_position_switch / 0'and r['beforeScene']['asset']==r['afterScene']['asset']=='direct','actual pointer initial source view')
   if m=='synthetic':need(any(x['type']=='pointerdown'and x['trusted']is False for x in xs) and any(x['type']=='pointerup'and x['trusted']is False for x in xs),'explicit modeled synthetic rejection');need(r['beforeScene']['camera']==r['afterScene']['camera'] and r['beforeScene']['projection']==r['afterScene']['projection'],'synthetic no camera movement')
   elif m=='wheel':need(any(x['type']=='wheel'and x['trusted']is True for x in xs)and r['beforeScene']['projection']!=r['afterScene']['projection'],'genuine wheel no source mutation')
   elif m=='chord':need(any(x['trusted']is True and x['buttons']==3 for x in xs),'genuine held chord')
   else:need(any(x['type']=='pointerdown'and x['trusted']is True and x['buttons']==(1 if m=='drag'else 2)for x in xs)and any(x['type']=='pointermove'and x['trusted']is True and x['buttons']==(1 if m=='drag'else 2)for x in xs)and r['beforeScene']['camera']!=r['afterScene']['camera'],'actual drag/pan camera and no journal writes')
  names=[f"{x['name']}:{s}"for x in actions+rays for s in('before','after')]+[f"image:{x['name']}:{s}"for x in images for s in('before','after')]
 elif case=='authority':
  need(actions==[],'authority no extra actions');names=['owner-before','reader-before','owner-withdrawn','reader-withdrawn','successor','aba-owner-before','aba-peer-before','aba-owner-withdrawn','aba-peer-after']
  for a,b in[(sn['owner-before'],sn['reader-before']),(sn['aba-owner-before'],sn['aba-peer-before'])]:need(a['raw']==b['raw']==seeds['a']['raw']and a['authority']and not b['authority']and b['actionDisabled']and a['page']!=b['page'],'actual native exclusive writer reader')
  for label in ('owner-withdrawn','reader-withdrawn','aba-owner-withdrawn'):
   q=sn[label];ev=doc(docs,q)['evidence'];need(q['phase']=='held'and q['hidden']and q['dataHidden']and q['actionDisabled']and not q['writes'],'actual native storage-held withdrawal')
   if label!='reader-withdrawn':need(any(x['granted']is True and x['released'] is not None for x in ev['leases']),'actual native lock released on retirement')
  need(sn['owner-withdrawn']['raw']==sn['reader-withdrawn']['raw']==sn['successor']['raw']==seeds['b']['raw']and sn['successor']['authority']and not sn['successor']['writes'],'native successor exact peer raw and new lease')
  q=sn['aba-owner-withdrawn'];ev=doc(docs,q)['evidence'];need(q['raw']==seeds['a']['raw'] and any(x['trusted']and x['local']and x['key']==KEY and x['oldValue']==seeds['a']['raw']and x['newValue']==x['current']==seeds['b']['raw']and x.get('controlledRestore')==seeds['a']['raw']for x in ev['storage']),'native delivered B and controlled A restoration still withdraws')
  need(any(x['raw']==seeds['b']['raw']for x in doc(docs,sn['aba-peer-before'])['evidence']['external'])and any(x['raw']==seeds['a']['raw']for x in ev['external']),'explicit controlled peer and ABA restoration receipts')
 elif case=='consent':
  need(actions==[],'consent no separate actions')
  for a,b,name,raw in [('A.json','B.json','B-wins',seeds['b']['raw']),('A2.json','B2.json','B2-wins',seeds['visual']['raw'])]:
   old,new=files[a],files[b];need(old['ordinal']<new['ordinal']and new['delivered']<old['delivered']and (old['rejected']is (a=='A2.json'))and new['rejected']is False,'actual native chooser newest wins stale resolve/reject')
   x,y=sn[name+':modal'],sn[name+':affirmed'];ev=doc(docs,x)['evidence'];opens=[z for z in ev['modal']if z['type']=='open'and new['delivered']<z['ordinal']<old['delivered']];need(len(opens)==1,'actual newer file opened sole native proposal before stale arrival');consent_commit(docs,x,y,raw)
  a,b=sn['native-chooser-cancel:before'],sn['native-chooser-cancel:after'];unchanged(docs,a,b,'native chooser cancel stale completion inert');ev=doc(docs,a)['evidence'];cancels=event_match(ev,a,b,lambda x:x['id']=='import'and x['type']=='cancel')
  need(len(cancels)==1 and cancels[0]['ordinal']<files['cancel-stale.json']['delivered']and not b['modal'],'native chooser actual trusted cancel before stale arrival')
  for name in ['bom.json','malformed.json','noncanonical.json','oversize.json']:
   a,b=sn['file:'+name+':before'],sn['refused:'+name];unchanged(docs,a,b,'native invalid file exact no write');need(not b['modal'],'invalid file no proposal')
  for name,id,type in [('dialog-cancel','cancel','click'),('dialog-escape','consent','cancel')]:
   a,b=sn[name+':modal'],sn[name+':after'];unchanged(docs,a,b,'actual modal cancel no write');need(a['modal']and not b['modal']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']==id and x['type']==type))==1,'native modal explicit terminal')
  consent_commit(docs,sn['identical:modal'],sn['identical:affirmed'],seeds['visual']['raw'],True)
  names=[f"file:{x['name']}:{s}"for x in load(p/'files.json')for s in('before','selected')]+[f'deliver:{n}:{s}'for n in ['B.json','A.json','B2.json','A2.json','cancel-stale.json']for s in('before','after')]+[f'{n}:{s}'for n in['B-wins','B2-wins','identical']for s in('modal','affirmed')]+['native-chooser-cancel:before','native-chooser-cancel:after']+[f'refused:{n}'for n in['bom.json','malformed.json','noncanonical.json','oversize.json']]+[f'{n}:{s}'for n in['dialog-cancel','dialog-escape']for s in('modal','after')]
 elif case=='gl':
  need(actions==[],'GL no unrelated actions');names=['gl-before','gl-synthetic','gl-lost','gl-settled','gl-restored','gl-loss2','gl-peer-before','gl-peer-after','gl-withdrawn','gl-restored-held']
  a,b=sn['gl-before'],sn['gl-synthetic'];unchanged(docs,a,b,'synthetic GL event inert');need(not b['hidden']and not b['nativeLost']and any(x['type']=='webglcontextlost'and x['trusted']is False for x in doc(docs,a)['evidence']['events']if a['ordinal']<x['ordinal']<=b['ordinal']),'explicit synthetic GL rejection')
  for a,b in[(sn['gl-synthetic'],sn['gl-lost']),(sn['gl-restored'],sn['gl-loss2'])]:
   unchanged(docs,a,b,'native loss exact raw');need(b['nativeLost']and b['hidden']and b['dataHidden']and b['actionDisabled']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextlost'and x['id']=='f4-model'))==1,'genuine native GL loss')
  a,b=sn['gl-lost'],sn['gl-settled'];unchanged(docs,a,b,'held GL stable');need(a['draws']==b['draws']and a['reads']==b['reads'],'held context no draws or source reads')
  a,b=sn['gl-settled'],sn['gl-restored'];unchanged(docs,a,b,'native same raw restored',True);need(not b['nativeLost']and not b['hidden']and b['authority']and len(event_match(doc(docs,a)['evidence'],a,b,lambda x:x['type']=='webglcontextrestored'and x['id']=='f4-model'))==1,'genuine same raw restoration')
  a,b=sn['gl-loss2'],sn['gl-restored-held'];need(same(a,b)and a['writes']==b['writes']and a['draws']==b['draws']and b['raw']==seeds['b']['raw']and b['phase']=='held'and b['hidden']and not b['nativeLost'] and sn['gl-withdrawn']['phase']=='held','native lost peer drift permanently withdraws even after restore')
  need(any(x['type']=='webglcontextrestored'and x['trusted'] and x['id']=='f4-model'and sn['gl-withdrawn']['ordinal']<x['ordinal']<=b['ordinal']for x in doc(docs,b)['evidence']['events']),'genuine held-context native restoration')
  withdrawn=sn['gl-withdrawn'];peerBefore,peerAfter=sn['gl-peer-before'],sn['gl-peer-after'];ev=doc(docs,b)['evidence'];peer=doc(docs,peerAfter)['evidence']
  gl_retirement(a,withdrawn,b,peerBefore,peerAfter,ev,peer)

 elif case=='lifecycle':
  names=['lifecycle-before','lifecycle-peer','lifecycle-reopen'];need(len(actions)==1 and actions[0]['name']=='native-pagehide','exact native lifecycle receipt')
  a,b=sn['lifecycle-before'],sn['lifecycle-reopen'];need(actions[0]['before']==a and actions[0]['after']==b,'exact named native lifecycle brackets');receipt=actions[0]['receipt'];need(a['raw']==b['raw']==receipt['raw']==seeds['a']['raw']and a['authority']and b['authority']and not b['writes']and a['loader']!=b['loader']and receipt['trusted']and receipt['stage']=='after'and receipt['phase']=='departed'and receipt['hidden']and receipt['dataHidden']and receipt['actionDisabled'],'genuine native departure exact current raw and fresh successor lease')
  ph=pages[0]['pagehide'];lifecycle_receipt(actions[0],ph,a,b,sn['lifecycle-peer'],docs)
 elif case=='integrity':
  names=['storage-denied','poison-refused','forensic-before','download:forensic.utf16le:before','download:forensic.utf16le:after','file:repair.json:before','file:repair.json:selected','repair:modal','repair:affirmed','repair-recovered'];need(actions==[],'integrity no extra source actions')
  for k in('storage-denied','poison-refused'):
   a=sn[k];need(a['phase']=='held'and a['hidden']and a['dataHidden']and a['actionDisabled']and a['draws']==a['writes']==0,'exact native source failure hold '+k)
  need(doc(docs,sn['storage-denied'])['evidence']['denials'],'actual controlled storage read denial before any admission')
  a=sn['forensic-before'];need(a['phase']=='corrupt'and a['raw']=='readable damaged journal\u0000\ud800'and a['rawUnits']==units(a['raw'])and not a['forensicDisabled'],'exact readable damaged source record retained')
  exact_bridge(load(p/'utf16-bridge.json'),a)
  consent_commit(docs,sn['repair:modal'],sn['repair:affirmed'],seeds['a']['raw']);need(sn['repair-recovered']['phase']=='ready'and sn['repair-recovered']['raw']==seeds['a']['raw'],'explicit native repair ready')
 else:
  need([x['name']for x in actions]==['theme-light','theme-dark']and all(x['kind']=='theme'for x in actions),'exact native theme sequence')
  for t,r in zip(('light','dark'),actions):
   a,b=r['before'],r['after'];unchanged(docs,a,b,'theme style only no journal write');need(b['theme']==t and r['changed']is(a['theme']!=b['theme'])and (t!='dark'or a['theme']=='light'and r['changed']),'exact native theme transition flag and order')
   clicks=event_match(doc(docs,a)['evidence'],a,b,lambda x:x['id']=='theme'and x['type']=='click');need(len(clicks)==int(r['changed']),'actual native theme owned click iff changed')
  names=[f'theme-{t}:{s}'for t in('light','dark')for s in('before','after')]+[f"image:{x['name']}:{s}"for x in images for s in('before','after')]
 exact_names(sn,names)
 # Bind every fixed source capture to actual prior native asset/view clicks, not labels alone.
 for r in images+rays:
  a=r['before'];ev=doc(docs,a)['evidence'];asset=r['asset']if 'asset'in r else r['scene']['asset'];view=r['view']
  for field,value in [('asset',asset),('view',view)]:
   rows=[x for x in ev['events']if x['trusted']and x['type']=='click'and x[field]is not None and x['ordinal']<=a['ordinal']]
   need(rows and rows[-1][field]==value and rows[-1]['raw']==a['raw'],'exact actual native preset control owner '+field)
 return len(sn),len(actions)
def exact_bridge(receipt,snapshot):
 need({k:receipt[k]for k in ['page','loader','frame']}=={k:snapshot[k]for k in ['page','loader','frame']},'lossless native bridge same document')
 raw=snapshot['raw'];expected='readable damaged journal\u0000\ud800'
 need(raw==expected and snapshot['rawUnits']==units(expected),'native damaged raw exact UTF16 witness')
 encoded=receipt['encoded']
 need(isinstance(encoded,str) and encoded.isascii() and '\\ud800' in encoded.lower() and '\\u0000' in encoded.lower(),'native JSON string contains exact escaped isolated unit and NUL')
 need(json.loads(encoded)=={'raw':expected,'rawUnits':units(expected)},'native bridge independently decoded exact raw and UTF16')
FIRST_RED=(53001631246, 'e841bc7da653e3382c7d26031fb0735527526222', 'equipment/qa-06-04-form4-first-4d920b', 'push', 1, 'completed', 'failure')
SECOND_RED=(53004163882, 'ed44172bd75a0285c392b1ef2a1a8c7a5dd296ee', 'equipment/qa-06-04-form4-tap-e841bc', 'push', 1, 'completed', 'failure')
FIRST_JOB_ROWS=[('capture (authority)', 164109023244, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (consent)', 164109023305, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (gl)', 164109023080, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (integrity)', 164109023286, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (lifecycle)', 164109023472, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (narrow_320)', 164109023296, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (narrow_390)', 164109023380, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (narrow_768)', 164109023203, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (normal)', 164109023337, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (pointer)', 164109023385, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('capture (visual)', 164109023291, 'completed', 'failure', 'Exact Node 24 independent source and publisher evidence'), ('strict-union', 164114391929, 'completed', 'failure', 'Fail closed on any absent native evidence or invalid independent reciprocal')]
SECOND_JOB_ROWS=[('capture (authority)', 164117576570, 'completed', 'success', None), ('capture (consent)', 164117576573, 'completed', 'success', None), ('capture (gl)', 164117576702, 'completed', 'failure', 'Independent modeled adverse checks and genuine headful browser'), ('capture (integrity)', 164117576616, 'completed', 'success', None), ('capture (lifecycle)', 164117576342, 'completed', 'failure', 'Independent modeled adverse checks and genuine headful browser'), ('capture (narrow_320)', 164117576654, 'completed', 'success', None), ('capture (narrow_390)', 164117576758, 'completed', 'success', None), ('capture (narrow_768)', 164117576541, 'completed', 'success', None), ('capture (normal)', 164117576696, 'completed', 'failure', 'Exact Node 22 independent native geometry and raw replay'), ('capture (pointer)', 164117576904, 'completed', 'failure', 'Exact Node 22 independent native geometry and raw replay'), ('capture (visual)', 164117576843, 'completed', 'failure', 'Exact Node 22 independent native geometry and raw replay'), ('strict-union', 164125087065, 'completed', 'failure', 'Fail closed on any absent native evidence or invalid independent reciprocal')]
QA_MODS=['.github/workflows/equipment-06-04-form4-native-first.yml', 'scripts/equipment-models/06-04/browser.py', 'scripts/equipment-models/06-04/geometry.mjs', 'scripts/equipment-models/06-04/roles.json', 'scripts/equipment-models/06-04/runtime.js', 'scripts/equipment-models/06-04/union.py']
SOURCE_GL_MODS=['public/equipment-prototypes/06-04/current/app.mjs','tests/equipment-06-04-current.mjs']
THIRD_RED=(53008491217, 'b2687bcb725dc5f0733ffe615a60376c650fe532', 'equipment/qa-06-04-form4-lost-lease-ed4417', 'push', 1, 'completed', 'failure')
THIRD_JOB_ROWS=[('capture (authority)', 164132124925, 'completed', 'success', None), ('capture (consent)', 164132124534, 'completed', 'success', None), ('capture (gl)', 164132124621, 'completed', 'success', None), ('capture (integrity)', 164132124548, 'completed', 'success', None), ('capture (lifecycle)', 164132124603, 'completed', 'success', None), ('capture (narrow_320)', 164132124131, 'completed', 'success', None), ('capture (narrow_390)', 164132124460, 'completed', 'success', None), ('capture (narrow_768)', 164132124673, 'completed', 'success', None), ('capture (normal)', 164132124361, 'completed', 'success', None), ('capture (pointer)', 164132124637, 'completed', 'success', None), ('capture (visual)', 164132124405, 'completed', 'success', None), ('strict-union', 164138814860, 'completed', 'failure', 'Fail closed on any absent native evidence or invalid independent reciprocal')]
THIRD_ARTIFACTS=[('f4-0604-authority', 18347619173, 80449, 'sha256:b419b39553aa9ec17931075e2573ffc007200617916c3a393000b16712b2c5da'), ('f4-0604-consent', 18348665355, 129202, 'sha256:6bdfd0be6d9b24a869a90702e08c57be320caae0ef1bc09937fd3a9f3f2eb5d2'), ('f4-0604-gl', 18348520895, 65060, 'sha256:4dd1a59ddcc5e82290f8a28fdb0ee362514f0f472d6eaff4b739819b47da1276'), ('f4-0604-integrity', 18348930129, 70486, 'sha256:f98f5993c37addf61b82666e584067cc75de4f7b680b8a8b702178482015c933'), ('f4-0604-lifecycle', 18348461844, 59502, 'sha256:dc1092e456b6a4f84d7cf364e9dd46a2c62e8ae894e37dc99fb34f11ede57e21'), ('f4-0604-narrow_320', 18349060172, 14716659, 'sha256:c38af4ddb20a1d503ce4286534ffd2ffe98c58b88406388ccf848453b8f6e024'), ('f4-0604-narrow_390', 18348976154, 14886966, 'sha256:7f2e47d29511ce3f238fa5898cc978b1472e10487e48635ef38a00a521803c11'), ('f4-0604-narrow_768', 18347548945, 13806654, 'sha256:4af0a95cbcba277bd92952ccb353604282fb248e98161da101a502ce6aee8c5b'), ('f4-0604-normal', 18346754681, 290057, 'sha256:e763caee1b2ce9343ea3fe40a14a6086d2834e6730de89004f18b29f697bfc74'), ('f4-0604-pointer', 18348012679, 224128, 'sha256:44f35715895477483920e8b8f832e412e73c374808bba5383bb90d8a6d8ca9c7'), ('f4-0604-visual', 18348018719, 742816, 'sha256:3cd8cc3dcfda7f82e43f79ac2d24fbc1cd13313f9e37dfeb2b095b8dc800c86e'), ('f4-strict-union', 18347913987, 6016, 'sha256:62f4c87339297e976390dbcb1ea9f9051a4d026359ae668817bc32c10ce35a91')]
CLIENT_MODS=['.github/workflows/equipment-06-04-form4-native-first.yml', 'scripts/equipment-models/06-04/union.py']
def prior_run_guard(prior,jobs,second,secondjobs,third,thirdjobs,thirdartifacts):
 keys=('id','head_sha','head_branch','event','run_attempt','status','conclusion')
 for run,rowset,expected,expectedrows in [(prior,jobs,FIRST_RED,FIRST_JOB_ROWS),(second,secondjobs,SECOND_RED,SECOND_JOB_ROWS),(third,thirdjobs,THIRD_RED,THIRD_JOB_ROWS)]:
  need(tuple(run[k]for k in keys)==expected and rowset['total_count']==len(rowset['jobs'])==12,'exact retained terminal RED run and 12 jobs')
  rows=sorted((j['name'],j['id'],j['status'],j['conclusion'],next((x['name']for x in j['steps']if x['conclusion']=='failure'),None))for j in rowset['jobs'])
  need(rows==expectedrows,'exact prior native job outcome and first failed gate')
 need(thirdartifacts['total_count']==len(thirdartifacts['artifacts'])==12 and sorted((a['name'],a['id'],a['size_in_bytes'],a['digest'])for a in thirdartifacts['artifacts'])==THIRD_ARTIFACTS,'exact third actual retained 12 artifact identities/sizes/ZIP digests')
 return True
def lineage_guard(ln,head):
 need(ln['base']=='297db965b87f77216791451dea6f39d837d3f4d6'and ln['baseTree']=='a5c44951e5dce7673ced7994381c229e7c9ee720'and ln['oldSourceTree']=='bed3b32707cc04298cd703e8673c4688f5d731b8'and ln['sourceTree']=='4d920ba76d17a8a7da8f9eccf6b0d3a7f3c0ba53'and ln['previousQA']==FIRST_RED[1]and ln['previousQATree']=='21c1d3f1391d7fafc2ef81a6d410df11be6bf8b7'and ln['previousRun']==FIRST_RED[0]and ln['secondQA']==SECOND_RED[1]and ln['secondQATree']=='08a305e87065a4644e80664927de6da7ae1e061f'and ln['secondRun']==SECOND_RED[0]and ln['glSourceTree']=='9c07dfd2839bbb007231acadc5354a857eb4f821'and re.fullmatch('[0-9a-f]{40}',ln['glSource'])and ln['glSource']not in (head,ln['base'],ln['previousQA'],ln['secondQA'])and ln['thirdQA']==THIRD_RED[1] and ln['thirdQATree']=='8cedb9c3b739aeebf6d03c1caecde3057176d67d' and ln['thirdRun']==THIRD_RED[0] and ln['thirdQALeaves']==9607 and sorted(ln['clientMods'])==sorted(CLIENT_MODS)and ln['qa']==head and [ln[k]for k in ['baseLeaves','oldSourceLeaves','sourceLeaves','previousQALeaves','secondQALeaves','glSourceLeaves','qaLeaves']]==[9589,9600,9600,9607,9607,9607,9607]and ln['pins']==63 and sorted(ln['glSourceMods'])==sorted(SOURCE_GL_MODS)and sorted(ln['qaMods'])==sorted(QA_MODS),'exact retained source/QA lineage receipt')
 return True
def verify_inventory(folder,case,revision,run):
 m=load(folder/'artifact-inventory.json');q=load(folder/'runner.json');actual={}
 for p in folder.rglob('*'):
  if p.is_file()and p!=folder/'artifact-inventory.json':
   need(not p.is_symlink(),'artifact not linked');b=p.read_bytes();actual[p.relative_to(folder).as_posix()]={'bytes':len(b),'sha256':SHA(b)}
 need(m=={'runner':q,'files':actual}and q['QA_CASE']==case and q['GITHUB_RUN_ID']==run and q['GITHUB_RUN_ATTEMPT']=='1'and q['GITHUB_SHA']==revision and q['GITHUB_REF']==BRANCH and q['GITHUB_JOB']=='capture'and q['RUNNER_OS']=='Linux'and q['RUNNER_ARCH']=='X64'and q['RUNNER_NAME'],'exact natural official runner/case and complete artifact inventory')
 return len(actual)
def published_pins(actual,expected):
 need(actual==expected and set(actual)==PUB|{LEGACY},'fresh independent standard-dist published exact manifest')
def selftest(seeds):
 checks={'positive':[],'negative':[]}
 def pos(name,f):f();checks['positive'].append(name)
 def neg(name,f):
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError,UnicodeError):checks['negative'].append(name);return
  raise AssertionError('modeled invalid proof accepted '+name)
 for k,v in seeds.items():pos('exact independent canonical '+k,lambda v=v:need(state(v['raw'])==v['record']and units(v['raw'])==v['rawUTF16'],'seed exact independent replay'))
 pos('normal outside geometric arithmetic',lambda:need(expected_labels(seeds['normal']['raw'])[2]['minimum']==-1000 and len(expected_labels(seeds['normal']['raw'])[2]['rows'])==55,'normal exact'))
 pos('visual midpoint/contact arithmetic',lambda:need(expected_labels(seeds['visual']['raw'])[2]['contacts'][0]['overlapVolumeUm3']==16000000 and expected_labels(seeds['visual']['raw'])[2]['postOccupied']==11,'visual exact'))
 neg('noncanonical raw spacing',lambda:state(' '+seeds['a']['raw']))
 neg('same sequence rewritten checkpoint rejected',lambda:state(seeds['a']['raw'].replace('tangent','offset',1)))
 a={'page':0,'loader':'L','frame':'F','raw':None,'writes':0,'authority':True,'ordinal':2};b={**a,'raw':seeds['a']['raw'],'writes':1,'ordinal':6}
 w={'before':None,'raw':b['raw'],'readback':b['raw'],'rawUnits':units(b['raw']),'ordinal':5,'authority':True,'stack':ROOT+'app.mjs '+ROOT+'session.mjs'}
 d={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[w]}}}
 pos('modeled exact typed delta',lambda:delta(d,a,b,'clearance-select','tangent'))
 old=seeds['a']['raw'];changed=json.loads(seeds['b']['raw']);changed['events'].append({'type':'clearance-inspect','payload':None});changed['checkpoint']['clearance'].update(revision=1,reported=True);forged=canon(changed);aa={**a,'raw':old};bb={**b,'raw':forged};ww={**w,'before':old,'raw':forged,'readback':forged,'rawUnits':units(forged)};dd={(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[ww]}}}
 neg('rewritten valid prior event prefix rejected',lambda:delta(dd,aa,bb,'clearance-inspect',None))
 neg('missing native write owner stack rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'stack':'external'}]}}},a,b,'clearance-select','tangent'))
 raw='readable damaged journal\u0000\ud800';q={'page':0,'loader':'L','frame':'F','raw':raw,'rawUnits':units(raw)};witness={k:q[k]for k in ['page','loader','frame']};witness['encoded']=json.dumps({'raw':raw,'rawUnits':units(raw)},ensure_ascii=True,separators=(',',':'))
 pos('exact escaped native bridge isolated UTF16 and NUL',lambda:exact_bridge(witness,q))
 neg('lossy replacement bridge rejected',lambda:exact_bridge({**witness,'encoded':witness['encoded'].replace('\\ud800','\\ufffd')},q))
 neg('lost isolated UTF16 raw rejected',lambda:exact_bridge(witness,{**q,'raw':raw[:-1]+'\ufffd'}))
 neg('wrong native bridge document rejected',lambda:exact_bridge({**witness,'loader':'foreign'},q))
 bracket={'before':{'raw':'A','ordinal':1},'selected':{'raw':'A','ordinal':2}};sn={'file:x:before':bracket['before'],'file:x:selected':bracket['selected']}
 pos('exact named native file bracket',lambda:named_bracket(bracket,sn,'file:x',after='selected'))
 neg('file duplicate bracket tamper rejected',lambda:named_bracket({**bracket,'selected':{**bracket['selected'],'ordinal':3}},sn,'file:x',after='selected'))
 named={'download:x:before':bracket['before'],'download:x:after':bracket['selected']};row={'before':bracket['before'],'after':bracket['selected']}
 neg('download duplicate bracket tamper rejected',lambda:named_bracket({**row,'before':{**row['before'],'raw':'B'}},named,'download:x'))
 neg('model duplicate bracket tamper rejected',lambda:named_bracket({'before':row['before'],'snapshot':{**row['after'],'ordinal':3}},{'image:x:before':row['before'],'image:x:after':row['after']},'image:x',after='snapshot'))
 neg('ray duplicate bracket tamper rejected',lambda:named_bracket({**row,'after':{**row['after'],'page':99}},{'ray:x:before':row['before'],'ray:x:after':row['after']},'ray:x'))
 focus={'view':'detached','tag':'BUTTON'};es=[{'type':'pointerdown','pointerId':1,'ordinal':2},{'type':'pointerup','pointerId':1,'ordinal':4}];bl=[{'trusted':True,'targetWindow':False,'view':'detached','tag':'BUTTON','ordinal':3}]
 pos('exact modeled descendant focus and blur bracket',lambda:exact_descendant_blur(focus,es,bl))
 neg('true Window blur cannot pose as descendant',lambda:exact_descendant_blur(focus,es,[{**bl[0],'targetWindow':True}]))
 neg('blur after owner up rejected',lambda:exact_descendant_blur(focus,es,[{**bl[0],'ordinal':5}]))
 scroll={'client':305,'doc':305,'body':305,'bodyClient':305,'x':0};pos('exact modeled native scrollbar gutter',lambda:need(exact_client_width(scroll,320)==305,'client width'))
 neg('overflow hidden by innerWidth scrollbar gutter rejected',lambda:exact_client_width({**scroll,'doc':312},320))
 neg('native client width absent rejected',lambda:exact_client_width({k:v for k,v in scroll.items()if k!='client'},320))
 neg('native UTF16 mismatch rejected',lambda:delta({(0,'L'):{'frame':{'id':'F'},'evidence':{'writes':[{**w,'rawUnits':[]}]}}},a,b,'clearance-select','tangent'))
 row={'asset':'direct','view':'whole','theme':'light','scene':{'asset':'direct','raw':None},'snapshot':{'raw':None}}
 pos('exact modeled model role',lambda:expect_model(row,'direct','whole',None,'light'))
 neg('wrong view role rejected',lambda:expect_model(row,'direct','rear',None,'light'))
 neg('wrong asset role rejected',lambda:expect_model(row,'history','whole',None,'light'))
 neg('wrong raw role rejected',lambda:expect_model(row,'direct','whole',old,'light'))
 origin=urllib.parse.urlsplit('http://127.0.0.1:12345');rr={'url':'http://127.0.0.1:12345'+SOLVER,'method':'GET','loader':'L','frame':'F'};vv={**rr,'status':200};bb0={'path':SOLVER,'bytes':2,'sha256':'x','representation':'decoded-text'};pp={'bytes':2,'sha256':'x'};orb={'bytes':38797,'sha256':BOM_SHA}
 pos('modeled exact native URL body',lambda:need(exact_body(origin,rr,vv,bb0,pp,orb)==SOLVER,'exact'))
 neg('foreign HTTP host rejected',lambda:exact_body(origin,{**rr,'url':'https://example.com'+SOLVER},{**vv,'url':'https://example.com'+SOLVER},bb0,pp,orb))
 neg('native unrelated body URL rejected',lambda:exact_body(origin,{**rr,'url':'http://127.0.0.1:12345/unrelated'},{**vv,'url':'http://127.0.0.1:12345/unrelated'},bb0,pp,orb))
 neg('actual body hash mismatch rejected',lambda:exact_body(origin,rr,vv,{**bb0,'sha256':'bad'},pp,orb))
 neg('wrong native loader rejected',lambda:exact_body(origin,rr,{**vv,'loader':'foreign'},bb0,pp,orb))
 bg=[245,241,230];ink=[17,17,17];im=Image.new('RGB',(64,48),tuple(bg));f=ImageFont.truetype(FONT_PATHS['BTS Century'],24);ImageDraw.Draw(im).text((8,6),'O',font=f,fill=tuple(ink))
 pos('modeled pinned font glyph contrast and shape',lambda:ink_support(im,(0,0,64,48),'O','BTS Century',24,ink,bg))
 flat=Image.new('RGB',(64,48),tuple(ink));neg('flat target ink no glyph rejected',lambda:ink_support(flat,(0,0,64,48),'O','BTS Century',24,ink,bg))
 inner=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(inner).rectangle((12,10,34,33),fill=tuple(ink));neg('interior filled no glyph shape rejected',lambda:ink_support(inner,(0,0,64,48),'O','BTS Century',24,ink,bg))
 blank=Image.new('RGB',(64,48),tuple(bg));neg('blank glyph interior rejected',lambda:ink_support(blank,(0,0,64,48),'O','BTS Century',24,ink,bg))
 edge=Image.new('RGB',(64,48),tuple(bg));ImageDraw.Draw(edge).line((0,6,0,28),fill=tuple(ink),width=1);neg('neighbor fringe without central glyph core rejected',lambda:ink_support(edge,(0,0,64,48),'O','BTS Century',24,ink,bg))
 neg('missing exact narrow roles rejected',lambda:roles_verify(pathlib.Path('.'),[],[],{},'narrow_320',seeds))
 scrollDoc=[10,12,10,10,10];layout={'rect':{'x':1,'y':1,'w':5,'h':7},'scroll':[0,0],'viewport':[10,4,1],'doc':scrollDoc,'theme':'light','text':'dummy','owner':{'tag':'SECTION','id':'data','connected':True}}
 base={'page':0,'loader':'L','frame':'F','raw':None,'rawUnits':None,'authority':True,'writes':0,'ordinal':1,'at':1,'url':'http://127.0.0.1:1/'}
 model={'scene':{'x':0},'snapshot':base};docs={(0,'L'):{'frame':{'id':'F'},'evidence':{'snapshot':{**base,'ordinal':9,'at':9}}}}
 blob={};tiles=[]
 for i,sy,row,end in [(0,1,1,5),(1,5,5,8)]:
  name=f'overview-tile-demo-{i:02d}-{i}.png';im=Image.new('RGB',(10,4),(i*50,20,40));blob[name]=im
  pre={**layout,'scroll':[0,sy]};a={**base,'ordinal':2+i*2,'at':2+i*2};b={**a,'ordinal':3+i*2,'at':3+i*2}
  tiles.append({'file':name,'bitmap':[10,4],'sha256':str(i),'clip':[1,row-sy,6,end-sy],'dest':[0,row-1],'before':pre,'after':pre,'beforeScene':model['scene'],'afterScene':model['scene'],'beforeState':a,'afterState':b,'frame':'F','loader':'L'})
 out=Image.new('RGB',(5,7))
 for t in tiles:out.paste(blob[t['file']].crop(t['clip']),tuple(t['dest']))
 blob['overview-demo.png']=out
 overview={'file':'overview-demo.png','name':'demo','bitmap':[5,7],'initial':layout,'native':{'page':0,'loader':'L','frame':'F','before':base,'after':{**base,'ordinal':7,'at':7},'scene':model['scene']},'documentBox':[1,1,6,8],'viewport':[10,4,1],'theme':'light','text':layout['text'],'selector':'#data','elementBox':layout['rect'],'tiles':tiles}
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
  finally:blob['overview-demo.png']=out
 for k in ['gap','geometry','missing','source','pixels']:neg('native tile '+k+' tamper rejected',lambda k=k:malformed_tiles(k))
 def prior_fixture():
  keys=('id','head_sha','head_branch','event','run_attempt','status','conclusion')
  def jobs(rows):return {'total_count':12,'jobs':[{'name':n,'id':j,'status':s,'conclusion':c,'steps':[{'name':f,'conclusion':'failure'}]if f else []}for n,j,s,c,f in rows]}
  return dict(zip(keys,FIRST_RED)),jobs(FIRST_JOB_ROWS),dict(zip(keys,SECOND_RED)),jobs(SECOND_JOB_ROWS),dict(zip(keys,THIRD_RED)),jobs(THIRD_JOB_ROWS),{'total_count':12,'artifacts':[{'name':n,'id':i,'size_in_bytes':z,'digest':h}for n,i,z,h in THIRD_ARTIFACTS]}
 pos('exact first and second terminal RED job rosters retained',lambda:prior_run_guard(*prior_fixture()))
 def prior_bad(kind):
  a,b,c,d,e,f,g=prior_fixture()
  if kind=='run':c['head_sha']='0'*40
  elif kind=='job':d['jobs'][0]['id']=0
  elif kind=='step':d['jobs'][2]['steps'][0]['name']='wrong'
  elif kind=='count':b['total_count']=11
  elif kind=='third run':e['head_sha']='0'*40
  elif kind=='third job':f['jobs'][0]['conclusion']='failure'
  elif kind=='third artifact':g['artifacts'][0]['digest']='sha256:'+'0'*64
  elif kind=='third count':g['total_count']=11
  prior_run_guard(a,b,c,d,e,f,g)
 for kind in ('run','job','step','count','third run','third job','third artifact','third count'):neg('prior RED rejects '+kind,lambda k=kind:prior_bad(k))
 def departure_fixture():
  raw=seeds['a']['raw'];a={'url':'http://127.0.0.1:1'+ROOT,'raw':raw,'rawUnits':units(raw),'writes':0,'ordinal':6,'page':0,'loader':'L1','frame':'F','authority':True,'phase':'ready'}
  arm={**a,'ordinal':7,'phase':'ready','authority':True,'hidden':False,'actionDisabled':False}
  pre={**arm,'stage':'before','trusted':True,'currentWindow':True,'targetWindow':False,'targetDocument':True,'eventPhase':2,'persisted':False,'eventId':8,'armOrdinal':7,'ordinal':8,'at':1}
  post={**pre,'stage':'after','phase':'departed','authority':False,'hidden':True,'dataHidden':True,'actionDisabled':True,'ordinal':9,'at':2}
  def lease(c):return {'held':[]if c is None else[{'name':KEY,'mode':'exclusive','clientId':c}],'pending':[]}
  q={'receipt':post,'arm':arm,'initialLease':lease('a'),'peerLease':lease(None),'successorLease':lease('b')}
  fresh={**a,'loader':'L3'};peer={**a,'loader':'L2','url':'http://127.0.0.1:1'+PEER,'ordinal':0,'phase':None,'authority':False}
  def document(x,writer):
   return {'frame':{'id':x['frame'],'loaderId':x['loader'],'url':x['url']},'evidence':{'leases':[{'name':KEY,'options':{'mode':'exclusive','ifAvailable':True},'requested':2,'granted':True,'callback':4,'released':None}]if writer else[]}}
  docs={(0,'L1'):document(a,True),(0,'L2'):document(peer,False),(0,'L3'):document(fresh,True)}
  return q,[pre,post],a,fresh,peer,docs
 pos('modeled late native observer and distinct queried successor receipt',lambda:lifecycle_receipt(*departure_fixture()))
 def same_tab_successor():
  q,ph,a,b,peer,docs=departure_fixture();q['successorLease']=q['initialLease'];return lifecycle_receipt(q,ph,a,b,peer,docs)
 pos('modeled same-tab native clientId reuse with three distinct document-owned grants and empty peer',same_tab_successor)
 def lifecycle_bad(kind):
  q,ph,a,b,peer,docs=departure_fixture()
  if kind=='early':q['arm']['ordinal']=6
  elif kind=='source-not-retired':ph[1]['phase']='ready'
  elif kind=='untrusted':ph[1]['trusted']=False
  elif kind=='event':ph[1]['eventId']=999
  elif kind=='wrong-target':ph[1]['currentWindow']=False
  elif kind=='old-peer-lease':q['peerLease']=q['initialLease']
  elif kind=='same-successor-old-loader':q['successorLease']=q['initialLease'];b['loader']=a['loader']
  elif kind=='foreign-tab':b['page']=1
  elif kind=='foreign-frame':b['frame']='F2'
  elif kind=='peer-same-loader':peer['loader']=a['loader']
  elif kind=='missing-fresh-grant':docs[(0,'L3')]['evidence']['leases']=[]
  elif kind=='missing-old-grant':docs[(0,'L1')]['evidence']['leases']=[]
  elif kind=='peer-acquired-source':docs[(0,'L2')]['evidence']['leases']=docs[(0,'L1')]['evidence']['leases']
  elif kind=='successor-request-after-callback':docs[(0,'L3')]['evidence']['leases'][0]['requested']=5
  elif kind=='peer-pending':q['peerLease']['pending']=q['initialLease']['held']
  elif kind=='early-after':ph[1]['ordinal']=8
  lifecycle_receipt(q,ph,a,b,peer,docs)
 for kind in ('early','source-not-retired','untrusted','event','wrong-target','old-peer-lease','same-successor-old-loader','foreign-tab','foreign-frame','peer-same-loader','missing-fresh-grant','missing-old-grant','peer-acquired-source','successor-request-after-callback','peer-pending','early-after'):neg('late lifecycle rejects '+kind,lambda k=kind:lifecycle_bad(k))
 def gl_fixture():
  a={'page':0,'loader':'L','frame':'F','ordinal':12,'raw':'A','reads':21,'writes':0,'draws':180}
  w={**a,'ordinal':14,'raw':'B','phase':'held','authority':False,'nativeLost':True,'hidden':True,'dataHidden':True,'actionDisabled':True,'exportDisabled':True}
  b={**w,'ordinal':15,'nativeLost':False}
  p0={'page':1,'loader':'P','frame':'F2','ordinal':0,'raw':'A'};p1={**p0,'ordinal':1,'raw':'B'}
  ev={'storage':[{'ordinal':13,'key':KEY,'trusted':True,'local':True,'oldValue':'A','newValue':'B','current':'B'}],'leases':[{'name':KEY,'granted':True,'callback':6,'released':14}]};peer={'external':[{'ordinal':1,'before':'A','raw':'B'}]}
  return a,w,b,p0,p1,ev,peer
 pos('modeled native held retirement direct source status and exact lease release',lambda:gl_retirement(*gl_fixture()))
 def gl_bad(kind):
  a,w,b,p0,p1,ev,peer=gl_fixture()
  if kind=='stale phase':w['phase']='ready'
  elif kind=='stale authority':w['authority']=True
  elif kind=='source read':w['reads']+=1
  elif kind=='untrusted peer event':ev['storage'][0]['trusted']=False
  elif kind=='lost release':ev['leases'][0]['released']=15
  elif kind=='peer raw mismatch':peer['external'][0]['raw']='C'
  elif kind=='restored stale authority':b['authority']=True
  elif kind=='restored visible data':b['dataHidden']=False
  elif kind=='restored enabled actions':b['actionDisabled']=False
  elif kind=='restored enabled export':b['exportDisabled']=False
  gl_retirement(a,w,b,p0,p1,ev,peer)
 for kind in ('stale phase','stale authority','source read','untrusted peer event','lost release','peer raw mismatch','restored stale authority','restored visible data','restored enabled actions','restored enabled export'):neg('GL retirement rejects '+kind,lambda k=kind:gl_bad(k))
 print(json.dumps({'scope':'modeled independent verifier only','positive':checks['positive'],'negative':checks['negative']},ensure_ascii=False,separators=(',',':')))
def main():
 q=argparse.ArgumentParser();q.add_argument('--selftest',action='store_true');q.add_argument('--root',type=pathlib.Path);q.add_argument('--build',type=pathlib.Path);q.add_argument('--seeds',type=pathlib.Path,required=True);q.add_argument('--run');q.add_argument('--head');a=q.parse_args();seeds=load(a.seeds)
 if a.selftest:return selftest(seeds)
 need(a.root and a.build and a.run and re.fullmatch(r'[a-f0-9]{40}',a.head),'official aggregate arguments')
 expected=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-04/fixtures.mjs','--dist',str(a.build)],text=True))
 independent=json.loads(subprocess.check_output(['node','scripts/equipment-models/06-04/fixtures.mjs','--expected'],text=True))
 need(independent=={k:v for k,v in expected.items()if k!=LEGACY},'fresh independently rederived exact static publisher raw/served transforms')
 need(sorted(x.name for x in a.root.iterdir())==sorted('f4-0604-'+c for c in CASES),'complete exact natural native artifact case roster')
 fresh_static=json.loads(subprocess.check_output(['python','scripts/equipment-models/06-04/union.py','--selftest','--seeds',str(a.seeds)],text=True));result=[];lineages=[]
 for case in CASES:
  folder=a.root/('f4-0604-'+case);p=folder/'browser';n=verify_inventory(folder,case,a.head,a.run);pub=load(folder/'published22.json');need(pub==load(folder/'published24.json'),'dual published bytes');published_pins(pub,expected)
  need(load(folder/'node22-canonical.json')==load(folder/'node24-canonical.json')==seeds,'exact independent dual source canonical seeds')
  for name in ['fixture22.json','fixture24.json']:need(load(folder/name)=={'scope':'modeled exact source fixtures','canonical':6,'negative':5},'modeled fixture static receipt')
  for name in ['geo-static22.json','geo-static24.json']:need(load(folder/name)=={'scope':'modeled CPU source/ray evidence only','positive':4,'negative':23},'modeled fractional/integral geometry and adverse receipts')
  static=load(folder/'static-python.json');need(static==fresh_static and len(static['positive'])==21 and len(static['negative'])==67,'modeled adversary receipt')
  prior_run_guard(load(folder/'prior-natural-run.json'),load(folder/'prior-natural-jobs.json'),load(folder/'second-natural-run.json'),load(folder/'second-natural-jobs.json'),load(folder/'third-natural-run.json'),load(folder/'third-natural-jobs.json'),load(folder/'third-natural-artifacts.json'))
  ln=load(folder/'lineage.json');lineage_guard(ln,a.head);lineages.append(ln)
  for name in ['source22.tap','source24.tap']:
   lines=(folder/name).read_text().splitlines();need('# pass 52'in lines and '# fail 0'in lines,'exact source corrective dual TAP summary')
  status=load(p/'status.json');need(status['case']==case and status['revision']==a.head and status['browserType']=='native-headful'and status['error']is None and status['pageerrors']==[],'complete actual browser case success')
  docs,pages,t,labels=transport(p,pub,a.build,case);images=load(p/'images.json');rays=load(p/'rays.json')
  gi,ra=check_geometry(p,images,rays,docs,case,seeds);snap,act=check_cases(p,case,ln,docs,pages,seeds);roles=roles_verify(p,load(p/'roles.json'),images,docs,case,seeds);overviews=verify_overviews(p,load(p/'overviews.json'),images,docs,case)
  result.append({'case':case,'files':n,'nativeHTTP':t,'nativeDocuments':len(docs),'modelImages':gi,'sourceOwnedRays':ra,'snapshots':snap,'actions':act,'exactNativeRoles':roles,'nativeTiledOverviews':overviews})
 need(all(x==lineages[0]for x in lineages),'one exact candidate/run lineage union')
 print(json.dumps({'run':a.run,'head':a.head,'scope':'Actual standard-dist native headful Chromium software evidence only. No physical printer, manufacturing/material/implant qualification, headset or formal engineering acceptance.','cases':result},indent=2))
if __name__=='__main__':main()
