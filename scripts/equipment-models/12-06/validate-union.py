#!/usr/bin/env python3
"""Independent native artifact union; bounded software/documentary evidence only."""
import json, hashlib, pathlib, sys, re, math, collections, urllib.parse, argparse
from PIL import Image
P=pathlib.Path
BASE='/equipment-prototypes/12-06/current/'
CASES=('normal','geometry_direct','geometry_history','pointer','consent','authority','gl','lifecycle','integrity','narrow_320','narrow_390','narrow_768')
VIEWS=('whole','front','rear','side','top','stand','scanner','stage','desk','controls')
EXPECTED={
 'normal':'start xy-measured high t-quarter q-double xz xz-measured xz-zero blank-measured sealed reopened'.split(),
 'pointer':'mouse-cycle-before mouse-cycle pen-center-before pen-center touch-measure-before touch-measure negative-before synthetic-refused drag-no-action'.split(),
 'consent':'start stale-A-refused B-consent cancelled valid-consent imported malformed-refused reopened'.split(),
 'authority':'writer-start reader-start writer-measured peer-withdrawn reader-reopened successor-write'.split(),
 'gl':'start before-loss native-loss restored-still-hidden reopened'.split(),
 'lifecycle':'corrupt repair-consent repaired before-departure reopen-after-departure'.split(),
 'integrity':['poison-refused'],
 'geometry_direct':['direct-'+v for v in VIEWS]+['direct-alternate-matte'],
 'geometry_history':['history-'+v for v in VIEWS]+['history-alternate-matte','history-passive-before','history-passive-after'],
}
for case in CASES[-3:]:EXPECTED[case]=[theme+'-'+part for theme in ('initial-theme','alternate-theme') for part in ('top','chart','footer')]
def read(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def check(x,msg='failed'):assert x,msg
def num(x):return type(x) in (int,float) and math.isfinite(x)
def rgb(s):
 m=re.fullmatch(r'rgb\((\d+),\s*(\d+),\s*(\d+)\)',s);check(m,s);return tuple(map(int,m.groups()))
def inrect(b,x,y):return b['left']<=x<b['right'] and b['top']<=y<b['bottom']
def image(p,size=None):
 im=Image.open(p);im.load();check(im.format=='PNG' and (size is None or im.size==tuple(size)));return im.convert('RGB')
def exact_units(raw,units):
 if raw is None:check(units is None);return
 check(type(raw) is str and type(units) is list and all(type(x) is int and 0<=x<=65535 for x in units));b=raw.encode('utf-16le','surrogatepass');check(units==[int.from_bytes(b[i:i+2],'little') for i in range(0,len(b),2)])
def no_horizontal(inner,client,scroll,x,left):
 check(type(inner) is type(client) is type(scroll) is int and 0<client<=inner and scroll==client and num(x) and num(left) and x==left==0,(inner,client,scroll,x,left))
def exact_native_group(g):
 s=g['snapshot'];e=g['events'];check([x['i'] for x in e]==list(range(len(e))) and s['eventCount']<=len(e));check(all(num(x['at']) for x in e));check(s['viewport'][3]==1);exact_units(s['raw'],s['rawUnits'])
 for x in e:
  if x['type']=='native-write':exact_units(x['raw'],x['rawUnits'])
 if s['report'] is not None:
  check(s['scene'] and s['graphics'] and not s['chartHidden'] and not s['canvasHidden']);check(s['raw']==s['inspectionRaw']==s['scene']['raw']);check(s['authority']==s['scene']['authority'])
  check(s['backing'][0]==math.floor(s['host']['width']) and s['backing'][1]==math.floor(s['host']['height']))
  check(s['matte']=={'light':'#e8dfce','dark':'#302f2d'}[s['theme']]);check(s['raster']['rgba'])
 else:check(s['canvasHidden'] and s['chartHidden'] and s['scene'] is None and s['inspectionRaw'] is None and s['plaqueHidden'])
def text_proof(row,p):
 check(row['fonts']=='loaded' and row['connected'] and row['text'].strip() and row['chars'])
 expected='BTS Condensed' if row['selector']=='h1' else 'BTS Century' if row['selector'] in ('.head>p:not(.kicker)','#nlo-status','#nlo-chart dt','#scope-footer','#rights-footer') else 'BTS Gothic'
 check(row['font'].split(',')[0].replace('"','').replace("'",'').strip()==expected,(row['selector'],row['font']))
 check(float(row['size'].removesuffix('px'))>=13)
 im=image(p/row['png'],row['viewport']);fg=rgb(row['ink']);bg=rgb(row['background']);opacity=float(row.get('opacity',1));fg=tuple(b+(a-b)*opacity for a,b in zip(fg,bg));delta=[a-b for a,b in zip(fg,bg)];norm=sum(x*x for x in delta);check(norm>0)
 chars=row['chars'];check([(x['i'],x['ch']) for x in chars]==list(enumerate(row['text'])))
 chars=[x for x in chars if not x['ch'].isspace()];check(chars);count=0
 for c in chars:
  b=c['box'];check(all(num(b[k]) for k in ['left','right','top','bottom','width','height']) and b['height']>=9 and b['width']>0 and b['left']>=0 and b['right']<=im.width and b['top']>=0 and b['bottom']<=im.height,(row['selector'],c))
  ink=0
  for y in range(math.floor(b['top']),math.ceil(b['bottom'])):
   for x in range(math.floor(b['left']),math.ceil(b['right'])):
    if not inrect(b,x+.5,y+.5) or any(z is not c and inrect(z['box'],x+.5,y+.5) for z in chars):continue
    pixel=im.getpixel((x,y));w=sum((v-z)*d for v,z,d in zip(pixel,bg,delta))/norm
    if w>=.45:ink+=1
  check(ink>=2,(row['selector'],row['text'],c,ink));count+=1
 return count
def matte(g,p):
 s=g['snapshot'];im=image(p/g['png'],s['viewport'][:2]);b=s['canvas'];expected=tuple(bytes.fromhex(s['matte'][1:]));actual=[]
 for x,y in [(b['left']+12,b['top']+12),(b['right']-12,b['top']+12),(b['left']+12,b['bottom']-12),(b['right']-12,b['bottom']-12)]:
  if 1<=x<im.width-1 and 1<=y<im.height-1:actual.append(im.getpixel((int(x),int(y))))
 check(len(actual)>=2 and sum(v==expected for v in actual)>=2,(g['name'],expected,actual));return actual
def network(p,case,pub,groups):
 net=read(p/'network.json');cdp=read(p/'cdp.json');routes=read(p/'routes.json');check([x['i'] for x in net]==list(range(len(net))))
 check(len(routes)==(1 if case=='integrity' else 0))
 rq={x['i']:x for x in net if x['type']=='request'};rs=[x for x in net if x['type']=='response'];check(len({x['request'] for x in rs})==len(rs));check(all(x['type'] in ('request','response') for x in net))
 urls=collections.Counter();native=collections.Counter()
 # Every HTTP receipt must have exactly one observed native request and response at the same page and URL; neither a PW nor a synthetic route alone stands in.
 for x in rs:
  q=rq.get(x['request']);check(q and q['page']==x['page'] and q['url']==x['url'] and q['method']=='GET' and q['i']<x['i'])
  u=urllib.parse.urlparse(q['url'])
  if u.scheme=='blob':
   check(q['resource']=='script' and x['status']==200);continue
  check(u.scheme=='http' and u.hostname=='127.0.0.1' and x['status']==200,(case,q,x))
  path=u.path+'index.html' if u.path==BASE else u.path
  check(path in pub,(case,path));expected=pub[path];actual=(x.get('bytes'),x.get('sha256'))
  if case=='integrity' and path=='/equipment/12-06/lsm980-nlo-display.glb':
   check(routes[0]['actual']==expected['sha256'] and actual==(expected['bytes'],routes[0]['replacement']) and routes[0]['replacement']!=expected['sha256'])
  elif path.endswith('/OrbitControls.js') and actual!=(expected['bytes'],expected['sha256']):check(actual==(expected.get('bomlessBytes'),expected.get('bomlessSHA256')) and x.get('bomless') is True)
  else:check(actual==(expected['bytes'],expected['sha256']),(path,actual,expected))
  urls[(q['page'],q['url'])]+=1
 requests=[x for x in cdp if x['type']=='Network.requestWillBeSent'];responses=[x for x in cdp if x['type']=='Network.responseReceived']
 reqs={(x['page'],x['data']['requestId']):x['data'] for x in requests};check(len(reqs)==len(requests))
 for x in responses:
  d=x['data'];u=d['response']['url'];q=reqs.get((x['page'],d['requestId']));check(q and q['request']['url']==u)
  if not u.startswith('http://127.0.0.1:'):continue
  check(d['response']['status']==200);native[(x['page'],u)]+=1
 # Native favicon can be present only as a CDP Other request following a document loader.
 missing=native-urls;extra=urls-native;check(not extra,extra)
 for (page,url),count in missing.items():
  check(urllib.parse.urlparse(url).path=='/favicon.ico' and count<=len([x for x in requests if x['page']==page and x['data']['type']=='Document']),missing)
  candidates=[x['data'] for x in requests if x['page']==page and x['data']['request']['url']==url];check(len({x['loaderId'] for x in candidates})==len(candidates) and all(x['type']=='Other' for x in candidates))
 for i,q in rq.items():
  if q['url'].startswith('blob:'):continue
  check(sum(x['request']==i for x in rs)==1,q)
 docs=[x for x in requests if x['data']['type']=='Document' and urllib.parse.urlparse(x['data']['request']['url']).path==BASE]
 check(docs);blob=[x for x in cdp if x['type']=='verified-blob-module']
 if case=='integrity':check(not blob and len(docs)==1)
 else:
  check(len(blob)==len(docs),(case,len(blob),len(docs)))
  orig=pub['/equipment/12-06/stack.mjs'];contexts={(x['page'],x['data']['context']['id']):x['data']['context'] for x in cdp if x['type']=='Runtime.executionContextCreated'}
  # Context IDs can be reused after navigation; exact frame and source joins are checked for each parsed blob.
  for x in blob:
   d=x['data'];ctx=contexts.get((x['page'],d['executionContextId']));check(d['isModule'] is True and ctx and ctx['auxData']['isDefault'] is True and ctx['auxData']['type']=='default');check((x['bytes'],x['sha256'])==(orig['bytes'],orig['sha256']))
   check(any(y['page']==x['page'] and y['data']['frameId']==ctx['auxData']['frameId'] for y in docs))
 counts=collections.Counter(urllib.parse.urlparse(x['data']['request']['url']).path for x in docs);check(sum(counts.values())==len(docs))
 # Each exact source module, model, historical archive, and science data is fetched once per admitted document.
 core=[x for x in pub if x.startswith('/equipment/12-06/') or x.endswith('/12-06.glb.gz') or x.startswith(BASE) and x.endswith('.mjs')]
 for path in core:
  got=sum(n for (_,url),n in native.items() if urllib.parse.urlparse(url).path==path)
  if case=='integrity' and path.startswith('/equipment/12-06/') and not path.endswith('/lsm980-nlo-display.glb'):check(got==0)
  elif case=='integrity' and path.endswith('/12-06.glb.gz'):check(got==0)
  else:check(got==len(docs)+(1 if case=='lifecycle' and path=='/equipment/12-06/example-section.json' else 0),(case,path,got,len(docs)))
 return {'requests':len(rq),'responses':len(rs),'documents':len(docs),'verifiedBlobModules':len(blob)}
def action_owner(action,value,events,write):
 # Real source listeners require native trusted click or change, except the
 # original mesh action owned by a native pointerup. A write alone is not input.
 if action in ('cyclePlane',):spec=('pointerup','nlo-model',None)
 elif action=='plane':spec=('click','nlo-'+value.lower(),None)
 elif action in ('window','index','theoryExcitation','theoryTransmission'):spec=('change',{'window':'nlo-contrast','index':'nlo-slice','theoryExcitation':'nlo-excitation','theoryTransmission':'nlo-transmission'}[action],str(value))
 elif action in ('center','measure','seal','reset'):spec=('click','nlo-'+action,None)
 else:raise AssertionError(action)
 t,target,v=spec
 possible=[x for x in events if x['type']==t and x.get('target')==target and x.get('trusted') is True and (v is None or x.get('value')==v)]
 check(len(possible)==1 and possible[0]['i']<write['i'] and possible[0]['at']<=write['at'],(spec,possible,write))
 return possible[0]
def pointer_action_owner(events,write,kind):
 possible=[x for x in events if x['type']=='pointerup' and x.get('target')=='nlo-model' and x.get('trusted') is True and x.get('kind')==kind]
 check(len(possible)==1 and possible[0]['i']<write['i'] and possible[0]['at']<=write['at'])
 return possible[0]
def native_files(events,expected,receipts):
 owned=[x for x in events if x.get('target')=='nlo-file' and x['type'] in ('click','input','change')];check([x['type'] for x in owned]==['click','input','change']*len(expected));check(len(receipts)==len(expected))
 for i,((name,raw),receipt) in enumerate(zip(expected,receipts)):
  click,inp,change=owned[i*3:i*3+3];check(click['trusted'] is inp['trusted'] is change['trusted'] is True and click['i']<inp['i']<change['i'] and click['at']<=inp['at']<=change['at'])
  check(inp['files']==change['files'] and len(change['files'])==1);f=change['files'][0]
  check((f['name'],f['size'])==(name,len(raw)) and f=={k:receipt[k] for k in ('name','size','type','lastModified')} and receipt['sha256']==sha(raw))
def native_transitions(groups,case,seeds,model,p):
 by={g['name']:g for g in groups};m={g['name']:g for g in model['groups']}
 expected={
  'normal':{'xy-measured':('start','measure',None),'high':('xy-measured','window','high'),'t-quarter':('high','theoryTransmission',2),'q-double':('t-quarter','theoryExcitation',2),'xz':('q-double','plane','XZ'),'xz-measured':('xz','measure',None),'xz-zero':('xz-measured','index',0),'blank-measured':('xz-zero','measure',None),'sealed':('blank-measured','seal',None)},
  'pointer':{'mouse-cycle':('mouse-cycle-before','cyclePlane',None),'pen-center':('pen-center-before','center',None),'touch-measure':('touch-measure-before','measure',None)},
  'authority':{'writer-measured':('writer-start','measure',None),'successor-write':('reader-reopened','center',None)},
  'gl':{'before-loss':('start','measure',None)},
  'lifecycle':{'before-departure':('repaired','measure',None)}
 }.get(case,{})
 check({g['name']:g['transition'] for g in groups if 'transition' in g}=={name:{'before':a,'events':[[b,c]]} for name,(a,b,c) in expected.items()})
 for g in groups:
  if 'transition' not in g:continue
  before=by[g['transition']['before']];count=before['snapshot']['eventCount'];check(g['page']==before['page'] and g['events'][:count]==before['events'][:count]);events=g['events'][count:];writes=[x for x in events if x['type']=='native-write'];check(len(writes)==len(g['transition']['events']) and all('/current/app.mjs' in x['stack'] or '/current/session.mjs' in x['stack'] for x in writes),(case,g['name'],writes));check(writes[-1]['raw']==g['snapshot']['raw'])
  for (action,value),write in zip(g['transition']['events'],writes):
   if case=='pointer':pointer_action_owner(events,write,{'mouse-cycle':'mouse','pen-center':'pen','touch-measure':'touch'}[g['name']])
   else:action_owner(action,value,events,write)
 if case=='normal':
  check(by['xy-measured']['snapshot']['report']['original']['measurement']['voxelCount']==96);check(by['xz-measured']['snapshot']['report']['original']['measurement']['voxelCount']==72);check(by['blank-measured']['snapshot']['report']['original']['measurement']['present'] is False)
  check(by['t-quarter']['snapshot']['report']['theory']['normalizedResponse']=={'numerator':1,'denominator':16});check(by['q-double']['snapshot']['report']['theory']['normalizedResponse']=={'numerator':4,'denominator':16})
  check(m['high']['rasterSha']==m['t-quarter']['rasterSha']==m['q-double']['rasterSha']);check(by['sealed']['snapshot']['raw']==by['reopened']['snapshot']['raw'])
  check((p/'journal.json').read_bytes()==by['xz-measured']['snapshot']['raw'].encode());check(read(p/'diagnostic.json')==by['xz-measured']['snapshot']['report']);im=Image.open(p/'original-xz.png').convert('RGBA');check(im.size==(64,21) and sha(im.tobytes())==m['xz-measured']['rasterSha'])
 elif case=='pointer':
  for name,kind,node,action,view in [('mouse-cycle','mouse','Workstation_monitor_screen','cyclePlane','desk'),('pen-center','pen','Inert_stack_window','center','stage'),('touch-measure','touch','Workstation_stack_button','measure','controls')]:
   before=by[name+'-before'];g=by[name];check(before['target']['name']==node and before['target']['action']==action and before['snapshot']['scene']['asset']=='direct' and before['snapshot']['scene']['view']==view);target=before['geometry'][before['target']['query']];ev=g['events'][before['snapshot']['eventCount']:]
   down=[x for x in ev if x['type']=='pointerdown' and x['trusted'] and x['kind']==kind and x['target']=='nlo-model'];up=[x for x in ev if x['type']=='pointerup' and x['trusted'] and x['kind']==kind and x['target']=='nlo-model'];check(len(down)==len(up)==1 and down[0]['id']==up[0]['id'] and down[0]['buttons']==1 and up[0]['buttons']==0 and down[0]['primary'] is up[0]['primary'] is True)
   for e in [down[0],up[0]]:check(abs(e['x']-target['x'])<=1 and abs(e['y']-target['y'])<=1)
  check(by['negative-before']['snapshot']['raw']==by['synthetic-refused']['snapshot']['raw']==by['drag-no-action']['snapshot']['raw'])
  check(any(x['type']=='pointerdown' and not x['trusted'] and x['id']==777 for x in by['synthetic-refused']['events']));check(not any(x['type']=='native-write' for x in by['drag-no-action']['events'][by['negative-before']['snapshot']['eventCount']:]))
 elif case=='consent':
  check(all(by[n]['snapshot']['raw'] is None for n in ['start','stale-A-refused','B-consent','cancelled','valid-consent']))
  check(by['B-consent']['snapshot']['dialog'] and by['valid-consent']['snapshot']['dialog'] and not by['stale-A-refused']['snapshot']['dialog'])
  check(all(by[n]['snapshot']['raw']==seeds['seed2'] for n in ['imported','malformed-refused','reopened']))
  delayed=by['malformed-refused']['fileDelay'];expectedFiles=[('old-A.json',seeds['seed'].encode()),('new-B.json',seeds['seed2'].encode()),('accepted.json',seeds['seed2'].encode()),('malformed.json',b'\xef\xbb\xbf'+seeds['seed'].encode())]
  check([(x['name'],x['size'],x['sha256']) for x in delayed['receipts']]==[(name,len(raw),sha(raw)) for name,raw in expectedFiles]);check([x['name'] for x in delayed['releases']]==[x[0] for x in expectedFiles])
  check([x['name'] for x in by['stale-A-refused']['fileDelay']['releases']]==['old-A.json'] and [x['name'] for x in by['stale-A-refused']['fileDelay']['receipts']]==['old-A.json','new-B.json'])
  fixtures=p/'chooser-fixtures';check({f.name for f in fixtures.iterdir()}=={name for name,_ in expectedFiles});check(all((fixtures/name).read_bytes()==raw for name,raw in expectedFiles))
  events=by['malformed-refused']['events'];native_files(events,expectedFiles,delayed['receipts']);check([x['files'][0]['name'] for x in events if x['type']=='change' and x['trusted'] and x.get('files')]==['old-A.json','new-B.json','accepted.json','malformed.json']);check(sum(x['type']=='native-write' for x in events)==1)
  affirm=[x for x in events if x['type']=='click' and x['trusted'] is True and x['target']=='nlo-affirm'];cancel=[x for x in events if x['type']=='click' and x['trusted'] is True and x['target']=='nlo-cancel'];write=[x for x in events if x['type']=='native-write'];check(len(affirm)==len(cancel)==len(write)==1 and cancel[0]['i']<affirm[0]['i']<write[0]['i'] and affirm[0]['at']<=write[0]['at'] and write[0]['raw']==seeds['seed2'])
 elif case=='authority':
  check(by['writer-start']['snapshot']['authority'] and not by['reader-start']['snapshot']['authority'] and by['reader-start']['snapshot']['disabled']['nlo-measure'])
  check(by['peer-withdrawn']['snapshot']['raw']==by['writer-measured']['snapshot']['raw']==by['reader-reopened']['snapshot']['raw']);check(any(x['type']=='storage' and x['trusted'] and x['area']=='local' and x['key']==seeds['key'] and x['next']==by['writer-measured']['snapshot']['raw'] for x in by['peer-withdrawn']['events']))
  check(by['reader-reopened']['snapshot']['authority'] and not [x for x in by['peer-withdrawn']['events'] if x['type']=='native-write'])
 elif case=='gl':
  check(all(by[n]['snapshot']['raw']==by['before-loss']['snapshot']['raw'] for n in ['native-loss','restored-still-hidden','reopened']))
  for name,t in [('native-loss','webglcontextlost'),('restored-still-hidden','webglcontextrestored')]:check(any(x['type']==t and x['trusted'] and x['target']=='nlo-model' for x in by[name]['events']))
  check(all(by[n]['snapshot']['canvasHidden'] and not by[n]['snapshot']['authority'] for n in ['native-loss','restored-still-hidden']));check(not any(x['type']=='native-write' for x in by['restored-still-hidden']['events'][by['before-loss']['snapshot']['eventCount']:]))
 elif case=='lifecycle':
  corrupt=by['corrupt'];check(corrupt['snapshot']['phase']=='corrupt' and corrupt['snapshot']['canvasHidden'] and corrupt['snapshot']['raw']==seeds['corrupt'] and by['repair-consent']['snapshot']['dialog']);exact_units(seeds['corrupt'],corrupt['snapshot']['rawUnits'])
  injected=[x for x in corrupt['events'] if x['type']=='native-write'];check(len(injected)==1 and injected[0]['raw']==seeds['corrupt']);exact_units(seeds['corrupt'],injected[0]['rawUnits'])
  check((p/'forensic.bin').read_bytes().hex()==seeds['forensic'] and (p/'forensic.bin').read_bytes()==seeds['corrupt'].encode('utf-16le','surrogatepass'));check(by['repaired']['snapshot']['raw']==seeds['blank'])
  e=by['repaired']['events'][by['corrupt']['snapshot']['eventCount']:];repair=[x for x in e if x['type']=='click' and x['trusted'] is True and x['target']=='nlo-repair'];affirm=[x for x in e if x['type']=='click' and x['trusted'] is True and x['target']=='nlo-affirm'];writes=[x for x in e if x['type']=='native-write'];check(len(repair)==len(affirm)==len(writes)==1 and repair[0]['i']<affirm[0]['i']<writes[0]['i'] and affirm[0]['at']<=writes[0]['at'] and writes[0]['raw']==seeds['blank'])
  check(by['before-departure']['snapshot']['raw']==by['reopen-after-departure']['snapshot']['raw'])
  check(any(x['trusted'] and x['raw']==by['before-departure']['snapshot']['raw'] for x in read(p/'lifecycle.json')))
 elif case=='geometry_history':check(by['history-passive-before']['snapshot']['raw']==by['history-passive-after']['snapshot']['raw'] and not any(x['type']=='native-write' for x in by['history-passive-after']['events'][by['history-passive-before']['snapshot']['eventCount']:]))
 elif case=='integrity':check(by['poison-refused']['snapshot']['raw'] is None and not any(x['type']=='native-write' for x in by['poison-refused']['events']))
def survey_contract(case,groups,model):
 expected={}
 if case in ('geometry_direct','geometry_history'):
  asset=case.split('_')[1];expected={asset+'-'+view:(asset,view,None) for view in VIEWS};expected[asset+'-alternate-matte']=(asset,'whole',None)
  if asset=='history':expected['history-passive-before']=(asset,'controls',None)
 elif case=='pointer':
  expected={name:('direct',view,(node,action)) for name,view,node,action in [('mouse-cycle-before','desk','Workstation_monitor_screen','cyclePlane'),('pen-center-before','stage','Inert_stack_window','center'),('touch-measure-before','controls','Workstation_stack_button','measure'),('negative-before','controls','Workstation_stack_button','measure')]}
 seen=set();check(len(groups)==len(model['groups']))
 for g,m in zip(groups,model['groups']):
  e=expected.get(g['name'])
  if e is None:check('geometry' not in g and 'target' not in g and m.get('geometry') is None);continue
  check(g['name'] not in seen);seen.add(g['name']);asset,view,target=e;s=g['snapshot']['scene'];q=g.get('geometry');proof=m.get('geometry')
  check(s and (s['asset'],s['view'])==(asset,view) and type(q) is list and len(q)>=25 and proof and (proof['asset'],proof['view'])==(asset,view) and proof['queries']==len(q) and proof['hits']==sum(x['hit'] is not None for x in q))
  if target is None:check('target' not in g and proof['target'] is None)
  else:
   t=g.get('target');check(type(t) is dict and set(t)=={'query','name','action'} and type(t['query']) is int and 0<=t['query']<len(q) and (t['name'],t['action'])==target and proof['target']==t)
   h=q[t['query']]['hit'];check(h and (h['originalName'],h['action'])==target)
 check(seen==set(expected))
def narrow_expected(group):
 report=group['snapshot']['report'];o=report['original'];m=o['measurement'];check(o['mode']=='XY' and o['index']==7 and m['present'] and m['voxelCount']==96)
 # Exact source DOM role roster and original computed scientific state.
 return [
  ('h1',['ZEISS LSM 980 NLO']),
  ('.head>p:not(.kicker)',['Axio Examiner.Z1 upright fixed-stage stand, closed scan housing, original inert digital stack, and a separate normalized two-photon response comparison. No powered instrument components or acquired imagery.']),
  ('#nlo-status',['Bright digital inset measured. Exclusive virtual custody.']),
  ('#nlo-chart h2',['Original inert digital stack','Normalized two-photon response*']),
  ('#nlo-chart dt',['Fixture','Measurement revision','Native section grid','Bright-mask extent','Bright voxel count','Occupied edge bounds']),
  ('#nlo-chart dd',[o['fixture']['id'],str(o['viewRevision']),' × '.join(map(str,o['pixelResolution']))+' voxels · '+' × '.join(map(str,o['planeSpacingUm']))+' µm per voxel',' × '.join(map(str,m['extentUm']))+' µm',str(m['voxelCount']),', '.join(map(str,m['edgeBoundsUm']))+' µm']),
  ('#nlo-theory-response',['*1 / 1 = 1 relative response*']),
  ('.records button',['Download journal / forensic bytes','Download section diagnostic','Download unmarked original PNG','Seal journal','Repair readable corrupt record']),
  ('.records label',['Import exact journal']),
  ('#scope-footer',['* Inert documentary geometry, synthetic voxels, and a separate dimensionless theory only. No actual imaging, physical specimen, laser operation, fluorescence acquisition, biological depth measurement or calibrated optical performance. Historical installed geometry is passive.']),
  ('#rights-footer',['Original assets remain intact. Manufacturer documentation is linked only; the installed configuration is not established.'])
 ]
def narrow_contract(case,groups):
 if not case.startswith('narrow_'):
  check(not any('textLayout' in g for g in groups));return
 by={g['name']:g for g in groups};seen_png=set()
 for phase in ('initial-theme','alternate-theme'):
  footer=by[phase+'-footer'];theme=footer['snapshot']['theme'];check(theme in ('light','dark') and all(by[phase+'-'+p]['snapshot']['theme']==theme for p in ('top','chart','footer')))
  for part in ('top','chart','footer'):
   s=by[phase+'-'+part]['snapshot'];no_horizontal(s['viewport'][0],s['clientWidth'],s['viewport'][2],s['scroll'][0],s['rootScrollLeft'])
  expected=narrow_expected(footer);layout=footer.get('textLayout');check(type(layout) is list and len(layout)==sum(len(x[1]) for x in expected))
  i=0
  for si,(selector,texts) in enumerate(expected):
   for ordinal,value in enumerate(texts):
    row=layout[i];i+=1;png=f'{phase}-text-{si:02d}-{ordinal:02d}.png'
    check(row['selector']==row['nativeSelector']==selector and type(row['ordinal']) is type(row['nativeOrdinal']) is type(row['nativeCount']) is int and row['ordinal']==row['nativeOrdinal']==ordinal and row['nativeCount']==len(texts) and row['owner'] is True and row['text']==value and row['theme']==theme and row['viewport']==footer['snapshot']['viewport'][:2] and row['png']==png and png not in seen_png,(phase,selector,ordinal,row))
    no_horizontal(row['viewport'][0],row['clientWidth'],row['scrollWidth'],row['scrollX'],row['rootScrollLeft']);check(row['clientWidth']==footer['snapshot']['clientWidth'])
    check(0<=row['rect']['left']<=row['rect']['right']<=row['clientWidth'] and all(0<=c['box']['left']<=c['box']['right']<=row['clientWidth'] for c in row['chars']))
    seen_png.add(png)
 check(by['initial-theme-footer']['snapshot']['theme']!=by['alternate-theme-footer']['snapshot']['theme'])
 check({g['name'] for g in groups if 'textLayout' in g}=={'initial-theme-footer','alternate-theme-footer'})
def validate(root,case):
 p=root/('nlo-1206-'+case);check(p.is_dir());manifest=read(p/'inventory.json');files={str(x.relative_to(p)):x for x in p.rglob('*') if x.is_file() and x.name!='inventory.json'};check(set(files)==set(manifest));check(all(files[n].stat().st_size==v['bytes'] and sha(files[n].read_bytes())==v['sha256'] for n,v in manifest.items()))
 check(not (p/'failure-state.json').exists());d=read(p/'model-input.json');check(d['case']==case and [x['name'] for x in d['groups']]==EXPECTED[case]);check((p/'model22.json').read_bytes()==(p/'model24.json').read_bytes());check((p/'seeds22.json').read_bytes()==(p/'seeds24.json').read_bytes());model=read(p/'model22.json');check(model['case']==case and [x['name'] for x in model['groups']]==EXPECTED[case]);check(read(p/'errors.json')==[])
 survey_contract(case,d['groups'],model);narrow_contract(case,d['groups']);native_transitions(d['groups'],case,read(p/'seeds22.json'),model,p);transport=network(p,case,read(p/'published.json'),d['groups'])
 rows=0;glyphs=0;matte_checks=0;pngs=set()
 for g in d['groups']:
  exact_native_group(g)
  if 'png' in g:image(p/g['png'],g['snapshot']['viewport'][:2]);pngs.add(g['png'])
  if g['name'].endswith('-whole') or g['name'].endswith('-alternate-matte') or case.startswith('narrow_') and g['name'].endswith('-top'):
   matte(g,p);matte_checks+=1
  if 'textLayout' in g:
   check(case.startswith('narrow_'));layout=g['textLayout']
   for row in layout:glyphs+=text_proof(row,p);rows+=1;pngs.add(row['png'])
 if case.startswith('narrow_'):check(rows==52 and {g['snapshot']['theme'] for g in d['groups']}=={'light','dark'})
 if case.startswith('geometry_'):check({g['snapshot']['theme'] for g in d['groups']}=={'light','dark'})
 for receipt in read(p/'downloads.json'):check(receipt['name'] in files and receipt['sha256']==manifest[receipt['name']]['sha256'] and receipt['bytes']==manifest[receipt['name']]['bytes'])
 check(set(n for n in files if n.endswith('.png'))==pngs|{x['name'] for x in read(p/'downloads.json') if x['name'].endswith('.png')})
 prior=read(p/'prior-actual-run.json');check((prior['id'],prior['head_sha'],prior['head_branch'],prior['event'],prior['run_attempt'],prior['status'],prior['conclusion'])==(52957813438,'c5a02d6f4fdedafac7299649de3a08f5b7910513','equipment/qa-12-06-nlo-native-first','push',1,'completed','failure'))
 second=read(p/'prior-second-actual-run.json');check((second['id'],second['head_sha'],second['head_branch'],second['event'],second['run_attempt'],second['status'],second['conclusion'])==(52960394286,'97446d2a3632bb6f4a1d68532317c25da136183f','equipment/qa-12-06-nlo-publication-c5a02d','push',1,'completed','failure'))
 runner=read(p/'runner.json');check(runner['QA_CASE']==case and runner['GITHUB_RUN_ATTEMPT']=='1' and runner['GITHUB_REF']=='refs/heads/equipment/qa-12-06-native-evidence-97446d')
 check((p/'source22.log').read_text().count('fail 0')==1 and (p/'source24.log').read_text().count('fail 0')==1)
 return {'case':case,'groups':len(d['groups']),'pngs':len(pngs),'textRows':rows,'glyphs':glyphs,'matteChecks':matte_checks,'geometryQueries':sum(len(g.get('geometry',[])) for g in d['groups']),'runner':runner,'transport':transport}
def selftest():
 s={'report':{'x':1},'scene':{'raw':'exact','authority':True},'raw':'exact','rawUnits':[101,120,97,99,116],'inspectionRaw':'exact','graphics':True,'chartHidden':False,'canvasHidden':False,'plaqueHidden':True,'authority':True,'backing':[320,350],'host':{'width':320.4,'height':350.9},'matte':'#e8dfce','theme':'light','viewport':[320,844,320,1],'raster':{'rgba':'00'},'eventCount':1};g={'snapshot':s,'events':[{'i':0,'at':1,'type':'pageshow'}]};exact_native_group(g);tests=['valid native-shaped group']
 import copy
 for name,fn in [('false authority',lambda x:x['snapshot']['scene'].update(authority=False)),('foreign raw',lambda x:x['snapshot'].update(inspectionRaw='foreign')),('wrong matte',lambda x:x['snapshot'].update(matte='#000000')),('wrong backing',lambda x:x['snapshot'].update(backing=[319,350])),('counterfeit event identity',lambda x:x['events'][0].update(i=1)),('hidden active chart',lambda x:x['snapshot'].update(chartHidden=True))]:
  x=copy.deepcopy(g);fn(x)
  try:exact_native_group(x)
  except AssertionError:tests.append(name)
  else:raise AssertionError(name)
 def sample_surveys(asset):
  views=[(asset+'-'+v,v) for v in VIEWS]+[(asset+'-alternate-matte','whole')]
  if asset=='history':views.append(('history-passive-before','controls'))
  gs=[{'name':name,'snapshot':{'scene':{'asset':asset,'view':view}},'geometry':[{'hit':None} for _ in range(25)]} for name,view in views]
  ms={'groups':[{'name':name,'geometry':{'asset':asset,'view':view,'queries':25,'hits':0,'target':None}} for name,view in views]}
  return gs,ms
 def rejects(name,fn):
  try:fn()
  except (AssertionError,KeyError,TypeError,IndexError):tests.append(name)
  else:raise AssertionError(name)
 for asset in ('direct','history'):
  gs,ms=sample_surveys(asset);case='geometry_'+asset;survey_contract(case,gs,ms);tests.append(case+' exact roster positive')
  g=copy.deepcopy(gs);m=copy.deepcopy(ms)
  for x in g:del x['geometry']
  for x in m['groups']:x['geometry']=None
  rejects(case+' all geometry omitted in both models',lambda:survey_contract(case,g,m))
  rejects(case+' survey group absent',lambda:survey_contract(case,gs[:-1],{'groups':ms['groups'][:-1]}))
  g=copy.deepcopy(gs);g[0]['snapshot']['scene']['view']='foreign';rejects(case+' wrong asset/view',lambda:survey_contract(case,g,ms))
  g=copy.deepcopy(gs);g[0]['target']={};rejects(case+' false active target',lambda:survey_contract(case,g,ms))
 pointer_rows=[('mouse-cycle-before','desk','Workstation_monitor_screen','cyclePlane'),('pen-center-before','stage','Inert_stack_window','center'),('touch-measure-before','controls','Workstation_stack_button','measure'),('negative-before','controls','Workstation_stack_button','measure')]
 gs=[];ms={'groups':[]}
 for name,view,node,action in pointer_rows:
  t={'query':0,'name':node,'action':action};qs=[{'hit':{'originalName':node,'action':action}}]+[{'hit':None} for _ in range(24)]
  gs.append({'name':name,'snapshot':{'scene':{'asset':'direct','view':view}},'target':t,'geometry':qs});ms['groups'].append({'name':name,'geometry':{'asset':'direct','view':view,'queries':25,'hits':1,'target':t}})
 survey_contract('pointer',gs,ms);tests.append('pointer four target survey roster positive')
 rejects('negative survey absent',lambda:survey_contract('pointer',gs[:-1],{'groups':ms['groups'][:-1]}))
 g=copy.deepcopy(gs);g[0]['target']['name']='wrong';rejects('wrong pointer target',lambda:survey_contract('pointer',g,ms))
 g=copy.deepcopy(gs);g[0]['geometry'][0]['hit']=None;rejects('false pointer target hit',lambda:survey_contract('pointer',g,ms))
 def narrow_fixture():
  report={'original':{'mode':'XY','index':7,'fixture':{'id':'BTS-INERT-STACK-BLOCKS-01'},'viewRevision':1,'pixelResolution':[64,48],'planeSpacingUm':[2,2],'measurement':{'present':True,'voxelCount':96,'extentUm':[24,16],'edgeBoundsUm':[1,2,3,4]}}}
  groups=[]
  for phase,theme in [('initial-theme','light'),('alternate-theme','dark')]:
   for part in ['top','chart','footer']:
    g={'name':phase+'-'+part,'snapshot':{'report':report,'theme':theme,'viewport':[320,844,305,1],'clientWidth':305,'scroll':[0,0],'rootScrollLeft':0}};groups.append(g)
    if part=='footer':
     rows=[];g['textLayout']=rows
     for si,(selector,values) in enumerate(narrow_expected(g)):
      for i,value in enumerate(values):rows.append({'selector':selector,'nativeSelector':selector,'ordinal':i,'nativeOrdinal':i,'nativeCount':len(values),'owner':True,'text':value,'theme':theme,'viewport':[320,844],'clientWidth':305,'scrollWidth':305,'scrollX':0,'rootScrollLeft':0,'rect':{'left':0,'right':100},'chars':[{'box':{'left':0,'right':10}}],'png':f'{phase}-text-{si:02d}-{i:02d}.png'})
  return groups
 ev=[{'i':0,'at':1.0,'type':'change','target':'nlo-contrast','trusted':True,'value':'high'},{'i':1,'at':2.0,'type':'native-write'}];action_owner('window','high',ev,ev[-1]);tests.append('typed native change precedes actual write')
 for name,mutate in [('synthetic change',lambda x:x[0].update(trusted=False)),('wrong control',lambda x:x[0].update(target='nlo-slice')),('wrong typed value',lambda x:x[0].update(value='normal')),('late event',lambda x:x[0].update(i=2,at=3)),('missing change',lambda x:x.pop(0)),('duplicate change',lambda x:x.insert(0,copy.deepcopy(x[0])))]:
  e=copy.deepcopy(ev);mutate(e);rejects(name,lambda:action_owner('window','high',e,e[-1]))
 ev=[{'i':0,'at':1.0,'type':'pointerup','target':'nlo-model','trusted':True,'kind':'pen'},{'i':1,'at':2.0,'type':'native-write'}];pointer_action_owner(ev,ev[-1],'pen');tests.append('native pen source owner precedes actual write');rejects('wrong pointer modality',lambda:pointer_action_owner(ev,ev[-1],'mouse'))
 g=narrow_fixture();narrow_contract('narrow_320',g);tests.append('all 52 exact two-theme narrow roles positive')
 for name,fn in [('missing layout',lambda x:x[2].pop('textLayout')),('repeated single text row',lambda x:x[2].update(textLayout=[x[2]['textLayout'][0]]*26)),('wrong native ordinal',lambda x:x[2]['textLayout'][1].update(nativeOrdinal=9)),('false owner',lambda x:x[2]['textLayout'][1].update(owner=False)),('wrong text',lambda x:x[2]['textLayout'][1].update(text='other')),('wrong theme row',lambda x:x[2]['textLayout'][1].update(theme='dark')),('repeated PNG',lambda x:x[2]['textLayout'][1].update(png=x[2]['textLayout'][0]['png'])),('extra layout group',lambda x:x[1].update(textLayout=[])),('same both themes',lambda x:[y['snapshot'].update(theme='light') for y in x[3:]])]:
  g=narrow_fixture();fn(g);rejects(name,lambda:narrow_contract('narrow_320',g))
 # New modeled observer-bound gates: genuine vertical scrollbar, lone surrogates and file event ownership.
 for w in (320,390,768):
  no_horizontal(w,w-15,w-15,0,0);tests.append(str(w)+' native vertical scrollbar is not horizontal overflow')
 for label,args in [('true horizontal overflow',(320,305,320,0,0)),('horizontal scroll offset',(320,305,305,10,10)),('client larger than inner',(320,321,321,0,0)),('zero client width',(320,0,0,0,0)),('root scroll drift',(320,305,305,0,1)),('boolean client impostor',(320,True,1,0,0))]:
  rejects(label,lambda:no_horizontal(*args))
 exact_units('A\x00\ud800B',[65,0,55296,66]);tests.append('exact isolated UTF-16 forensic units')
 for label,raw,units in [('replacement unit refused','A\x00\ufffdB',[65,0,55296,66]),('counterfeit units refused','A\x00\ud800B',[65,0,65533,66]),('raw missing units refused','A',None),('null raw forged units',None,[])]:
  rejects(label,lambda:exact_units(raw,units))
 contents=[('A.json',b'a'),('B.json',b'b')];rs=[];events=[]
 for i,(name,b) in enumerate(contents):
  f={'name':name,'size':len(b),'type':'application/json','lastModified':i+1};rs.append({**f,'sha256':sha(b)})
  events.extend([{'i':3*i+j,'at':3*i+j,'type':kind,'target':'nlo-file','trusted':True,**({'files':[f]} if j else {})} for j,kind in enumerate(('click','input','change'))])
 native_files(events,contents,rs);tests.append('exact native file click/input/change owner plus bytes')
 for label,mut in [('synthetic input refused',lambda x:x[1].update(trusted=False)),('wrong element refused',lambda x:x[2].update(target='other')),('wrong native event identity refused',lambda x:x[2].update(i=0)),('foreign native file refused',lambda x:x[2]['files'][0].update(name='foreign')),('missing native change refused',lambda x:x.pop(2)),('extra native file event refused',lambda x:x.append(copy.deepcopy(x[1])))]:
  e=copy.deepcopy(events);mut(e);rejects(label,lambda:native_files(e,contents,rs))
 r=copy.deepcopy(rs);r[0]['sha256']='0'*64;rejects('wrong file readback SHA refused',lambda:native_files(events,contents,r))
 for label,fn in [('group true horizontal overflow',lambda x:x[0]['snapshot']['viewport'].__setitem__(2,320)),('row client mismatch',lambda x:x[2]['textLayout'][0].update(clientWidth=320,scrollWidth=320)),('row behind scrollbar',lambda x:x[2]['textLayout'][0]['chars'][0]['box'].update(right=310))]:
  g=narrow_fixture();fn(g);rejects(label,lambda:narrow_contract('narrow_320',g))
 print(json.dumps({'scope':'modeled only','tests':tests},indent=2))
def main():
 if sys.argv[1:]==['--selftest']:selftest();return
 a=argparse.ArgumentParser();a.add_argument('--root',required=True);a.add_argument('--out',required=True);args=a.parse_args();root=P(args.root);check({p.name for p in root.iterdir() if p.is_dir()}=={'nlo-1206-'+x for x in CASES})
 result=[validate(root,case) for case in CASES];check(len({x['runner']['GITHUB_RUN_ID'] for x in result})==1 and len({x['runner']['GITHUB_SHA'] for x in result})==1)
 P(args.out).write_text(json.dumps(result,indent=2)+'\n');print(json.dumps(result))
if __name__=='__main__':main()
