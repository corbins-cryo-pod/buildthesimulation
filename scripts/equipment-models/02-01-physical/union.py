#!/usr/bin/env python3
"""Independent focused MA6 native actual aggregate. Source and browser scope only."""
import argparse,collections,hashlib,json,math,pathlib,urllib.parse
from PIL import Image
CASES={'desktop':(1440,960),'narrow_320':(320,844),'narrow_390':(390,844),'narrow_768':(768,844)}
ENTRY='/equipment-prototypes/02-01/current/'
KEY='bts.instrument.02-01.cold-alignment.v1'
def need(q,m):
 if not q:raise AssertionError(m)
def read(p):return json.loads(p.read_text())
def sha(b):return hashlib.sha256(b).hexdigest()
def pair(a,b):return type(a)==type(b) and a==b
def near(a,b):
 if type(a)is bool or type(b)is bool:return pair(a,b)
 if isinstance(a,(float,int)) and isinstance(b,(float,int)):return math.isfinite(a) and math.isfinite(b)and (a==b if type(a)is type(b)is int else abs(a-b)<=1e-9)
 if isinstance(a,dict)and isinstance(b,dict):return a.keys()==b.keys()and all(near(a[k],b[k])for k in a)
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(near(x,y)for x,y in zip(a,b))
 return pair(a,b)
def positive_rect(r):
 return all(type(r[k]) in (int,float) and math.isfinite(r[k])for k in ('x','y','width','height','right','bottom'))and r['width']>0 and r['height']>0 and abs(r['x']+r['width']-r['right'])<1e-8 and abs(r['y']+r['height']-r['bottom'])<1e-8
def layout(q,v):
 l=q['layout'];c=l['canvas'];o=l['owner'];r=c['rect'];b=o['rect']
 need(l['viewport']==list(v)and l['devicePixelRatio']==1 and l['scroll'][0]==0 and 0<l['root'][0]<=v[0] and l['root'][1]<=l['root'][0] and l['body'][1]<=l['body'][0],'actual current source viewport without horizontal overflow')
 need(c['current']is True and c['tag']=='CANVAS' and c['id']=='model' and o['current']is True and o['id']=='viewport' and positive_rect(r)and positive_rect(b) and all([r['x']>=b['x']-.01,r['y']>=b['y']-.01,r['right']<=b['right']+.01,r['bottom']<=b['bottom']+.01]),'exact current native source canvas and viewport owner')
 need(c['client']==c['backing'] and all(type(x)is int and x>0 for x in c['backing'])and abs(c['client'][0]-r['width'])<=.5 and abs(c['client'][1]-r['height'])<=.5 and type(c['nativeLost'])is bool,'integer native source canvas backing equals CSS client size')
def lock(q,writer):
 rows=q['locks'];need(type(rows['held'])is list and type(rows['pending'])is list,'actual native Web Locks inventory')
 h=[x for x in rows['held']if x.get('name')==KEY];p=[x for x in rows['pending']if x.get('name')==KEY]
 need(not p and len(h)==int(writer) and (not writer or (h[0]['mode']=='exclusive'and isinstance(h[0]['clientId'],str)and len(h[0]['clientId'])>0)),'native exact exclusive source journal lock for current writer, none for retired source')
 return h[0]['clientId']if h else None
def snapshot(q,e,v):
 a=q['audit'];phase=q['phase'];ex=e['phases'][phase]
 need(a['raw']==q['raw']==ex['raw'],'exact independent source canonical raw journal bytes')
 count=0 if q['raw']is None else len(json.loads(q['raw'])['events'])
 need(a['events']==count and a['state']==ex['state'] and near(a['metrics'],ex['metrics']) and a['names']==51 and a['modelError']=='' and a['flight']is False,'exact independently rebuilt current source geometry, state, body custody and 51 inherited bindings')
 need(a['metrics']['physical'] and a['metrics']['physical']['addedMeshes']>=300 and a['metrics']['physical']['triangles']>=100000,'current enhanced source, not historical-only model')
 layout(q,v);g=q['graphics'];need(type(g['ordinal'])is int and type(g['draws'])is int and g['draws']>0 and type(g['clears'])is int and g['clears']>0 and g['contexts']==1,'actual native source WebGL context and nonzero real draws')
 need(type(a['canWrite'])is bool and type(a['writer'])is bool and type(a['contextLost'])is bool and a['contextLost']is q['layout']['canvas']['nativeLost'],'same current source native loss state')
 expect=q['document']=='source-2'or phase!='hold'
 need(a['canWrite']is expect and (not expect or a['writer']is True),'source writer authority exact current document/phase')
 lock(q,expect);need(not a['corrupt'] and not a['fault'],'no source storage corruption or failure');
 for id,c in q['controls'].items():need(id in ('wafer','mask','drawer','holder','guard','resume')and c['tag']=='BUTTON'and type(c['disabled'])is bool and isinstance(c['text'],str)and c['text'],'current exact source custody control owner')
 need(len(q['controls'])==6 and (expect or all(c['disabled']for c in q['controls'].values())),'retired graphics source cannot operate custody controls')
 for kind in ('events','writes','calls'):
  rows=g[kind];need(all(type(z['ordinal'])is int and 0<z['ordinal']<g['ordinal'] and math.isfinite(z['at'])for z in rows) and all(x['ordinal']<y['ordinal']for x,y in zip(rows,rows[1:])),'native chronological receipt '+kind)
 need(len({z['ordinal']for k in ('events','writes','calls')for z in g[k]})==sum(len(g[k])for k in ('events','writes','calls')),'native ordinal not reused across source events/writes/graphics')
 return count
def native_between(x,z,kind):
 a=x['graphics'];b=z['graphics'];need(x['document']==z['document']and a['ordinal']<b['ordinal'] and b[kind][:len(a[kind])]==a[kind],'same document retained native receipt prefix')
 return [v for v in b[kind]if a['ordinal']<v['ordinal']<b['ordinal']]
def click_events(rows,target,tag):
 q=[r for r in rows if r['kind']=='click'and r['trusted']is True and r['tag']==tag and r['current']is True and r['front']is True and target(r)]
 need(len(q)==1,'one actual trusted current visible source control click')
 return q[0]
def one_write(x,z,delta):
 w=native_between(x,z,'writes');need(len(w)==delta and (delta==0 or w[0]['before']==x['raw']and w[0]['after']==z['raw']),'exact current source native localStorage write count/raw transition')
 if delta==0:need(x['raw']==z['raw'],'view-only source raw unchanged')
def source_event(q):
 return q['trusted']and ((q['kind']=='click'and q['tag']=='BUTTON'and(q['view']or q['theme']or q['target']in ('wafer','mask','drawer','holder','guard','resume','export-journal')))or(q['kind']in ('pointerdown','pointerup')and q['target']=='model'))
def action(a,x,z,e):
 k=a['kind'];target=a['target'];rows=native_between(x,z,'events');calls=native_between(x,z,'calls')
 expected={'view':1,'theme':1,'button':1,'ray':2,'loss':0,'restore':0}[k]
 need(sum(bool(source_event(q))for q in rows)==expected,'exact consumed source current native control events within each named action')
 if k in ('view','theme','ray')or k=='button'and target!='resume':need(z['graphics']['draws']>x['graphics']['draws'],'actual current source view or same-object motion produces native draws')
 delta={'view':0,'theme':0,'ray':1,'button':1,'loss':1,'restore':0}[k];one_write(x,z,delta)
 if k=='view':
  click_events(rows,lambda q:q['view']==target,'BUTTON');need(z['audit']['view']==target and x['phase']==z['phase'],'actual source named camera action')
 if k=='theme':
  click_events(rows,lambda q:q['theme']==target,'BUTTON');need(z['audit']['dark']is(target=='dark')and z['layout']['theme']==target,'actual current light/dark source toggle')
 if k=='button':
  click_events(rows,lambda q:q['target']==target,'BUTTON');need(x['phase']!=z['phase'],'actual state-changing source button')
 if k=='ray':
  r=e['rays'][x['phase']];v=a['extra']['projection'];need(a['extra']['name']==r['name'] and a['extra']['view']==r['view']==x['audit']['view'] and target==r['action']==r['actualAction']==v['action']and v['hit']==r['hit'],'actual frontmost model source ray exactly independently reconstructed from same pose')
  p=v['xy'];c=x['layout']['canvas'];b=c['rect'];aspect=c['client'][0]/c['client'][1];ndc=r['coordinate'];ex=[b['x']+(ndc[0]/aspect+1)*b['width']/2,b['y']+(1-ndc[1])*b['height']/2]
  need(len(p)==2 and all(math.isfinite(t)and abs(t-u)<=1e-5 for t,u in zip(p,ex)),'same exact source camera projection to actual CSS canvas')
  q=[h for h in rows if h['kind']in ('pointerdown','pointerup')and h['target']=='model'and h['tag']=='CANVAS'and h['trusted']is True and h['current']is True and h['front']is True]
  need(len(q)==2 and [r['kind']for r in q]==['pointerdown','pointerup'] and q[0]['pointerId']==q[1]['pointerId']and all(r['primary']is True and r['pointerType']=='mouse' and r['button']==0 and abs(r['x']-p[0])<=1 and abs(r['y']-p[1])<=1 for r in q) and [r['buttons']for r in q]==[1,0] and z['audit']['lastHit']=={'mesh':r['hit'],'action':target},'one actual trusted current same-pointer source mesh click and native source handler receipt')
 if k in ('loss','restore'):
  name='webglcontextlost'if k=='loss'else'webglcontextrestored';cname='loseContext'if k=='loss'else'restoreContext';lost=k=='loss'
  need(len(calls)==1 and calls[0]['kind']==cname and calls[0]['context']==1 and calls[0]['nativeLost']is(not lost),'actual single current native context extension request')
  events=[h for h in rows if h['kind']==name];done=[h for h in rows if h['kind']==name+':complete']
  need(len(events)==len(done)==1 and calls[0]['ordinal']<events[0]['ordinal']<done[0]['ordinal'] and events[0]['trusted']is True and events[0]['target']=='model'and events[0]['current']is True and events[0]['nativeLost']is lost and done[0]['trusted']is done[0]['target']is done[0]['current']is True and done[0]['eventOrdinal']==events[0]['ordinal']and done[0]['phase']==0 and done[0]['nativeLost']is lost and done[0]['context']==1 and (not lost or done[0]['prevented']is True),'genuine same current source WebGL event, exact completion and accepted native loss')
  need(calls[0]['raw']==x['raw'] and done[0]['raw']==z['raw'] and z['audit']['contextLost']is lost and not z['audit']['canWrite'] and z['audit']['state']['hold'],'native graphics hold/restore maintains exact durable source safety and no authority')
  if not lost:need(z['graphics']['draws']>x['graphics']['draws'],'actual restored source graphics produces new native draws')
 else:need(not calls,'no unrelated native graphics intervention in named source action')
 return True
def transport_url(x,origin,pins):
 y=urllib.parse.urlsplit(x['url']);path=y.path+('?' + y.query if y.query else '')
 need(x['url']==origin+path and path in pins and x['method']=='GET'and x['status']==200,'actual exact query-specific current published native request')
 q=pins[path];raw=x['bytes']==q['bytes']and x['sha256']==q['sha256']
 alternate=q.get('browserDecoded')
 if path=='/vendor/three/OrbitControls.js':
  need(q['bytes']==38797 and q['sha256']=='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48' and alternate=={'type':'script','bytes':38794,'sha256':'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'} and x['type']=='script','exact independently pinned BOM-bearing raw vendor module and separately native decoded script')
  raw=raw or(x['bytes']==alternate['bytes']and x['sha256']==alternate['sha256'])
 else:need(alternate is None,'no generic native decoded body allowance')
 need(raw,'actual exact raw published body or sole independently verified native BOM-decoded vendor script')
 return path
def transport(d,e):
 origin=d['origin'];u=urllib.parse.urlsplit(origin);need(u.scheme=='http'and u.hostname=='127.0.0.1'and u.port and u.path=='','actual native local production source origin')
 pins={x['url']:x for x in e['transport']}
 need(len(pins)==len(e['transport'])and len(pins)==23,'independently derived exact current publication URL roster')
 req={q['url']for q in e['transport']if q['required']}
 for n in d['network']:
  need(not n['failed'],'no actual native source resource failures');a=collections.Counter(tuple(x)for x in n['requests']);b=collections.Counter((x['url'],x['method'],x['type'])for x in n['responses']);c=collections.Counter(tuple(x)for x in n['finished']);need(a==b==c and a,'complete current native request/response/finish roster')
  paths=set()
  for x in n['responses']:
   path=transport_url(x,origin,pins)
   paths.add(path)
  need(req<=paths,'complete actual source dependency and three original-body requests')
 need([n['document']for n in d['network']]==['source-1','source-2'],'both native current original/successor document request receipts')
def photo_rect(r,v):
 return positive_rect(r)and 0<=r['x']<r['right']<=v[0] and 0<=r['y']<r['bottom']<=v[1]
def image_check(root,i,x,z):
 need(x['document']==z['document'] and x['phase']==z['phase']==i['phase']and x['audit']['view']==z['audit']['view']==i['view']and x['audit']['dark']is z['audit']['dark']is(i['theme']=='dark') and x['raw']==z['raw']and near(x['audit']['metrics'],z['audit']['metrics']),'exact named actual native source image before/after view, pose and theme')
 need(x['layout']['canvas']['rect']==z['layout']['canvas']['rect'],'actual image same current source viewport without screenshot resize')
 p=root/i['file'];need(p.parent.resolve()==root.resolve()and p.suffix=='.png' and p.name==i['theme']+'-'+i['phase']+'-'+i['view']+'.png','exact native screenshot name/ownership')
 b=p.read_bytes();need(sha(b)==i['sha256'],'exact native screenshot bytes');im=Image.open(p);need(im.format=='PNG' and list(im.size)==x['layout']['viewport'],'actual full native viewport screenshot');r=x['layout']['canvas']['rect'];need(photo_rect(r,im.size),'entire actual source fractional canvas rect inside native viewport before photo');box=(math.ceil(r['x']),math.ceil(r['y']),math.floor(r['right']),math.floor(r['bottom']));need(0<=box[0]<box[2]<=im.width and 0<=box[1]<box[3]<=im.height,'actual current model canvas crop wholly in image')
 im=im.crop(box).convert('RGB');hist=collections.Counter(im.getdata());dominant=hist.most_common(1)[0][0];contrast=sum(n for c,n in hist.items()if max(abs(c[j]-dominant[j])for j in range(3))>=20)
 need(len(hist)>=64 and contrast>=.02*im.width*im.height,'actual meaningful nonblank source canvas raster; not physical optical image')
 one_write(x,z,0)
 return dict(name=i['file'],sha256=i['sha256'],cropSHA256=sha(im.tobytes()),pixels=im.width*im.height,contrast=contrast)
def expected(case):
 initial=['overview','front','rear','left','underbench','controls','lamp','service','frontpanel','optics','rack']if case=='desktop'else['overview','underbench','controls']
 light=['drawer','stage','holder','guard','screen']if case=='desktop'else['stage','holder'];dark=['overview','rear','underbench','controls','stage','holder','guard','screen']if case=='desktop'else['overview','stage','holder']
 pics=[('light','initial',v)for v in initial]+[('light','guard',v)for v in light]+[('dark','guard',v)for v in dark]+[('light','recover-mask','rack')]
 acts=[('theme','light','initial','initial')]+[('view',v,'initial','initial')for v in initial]
 for a,b,v,t in [('initial','wafer','rack','wafer'),('wafer','mask','rack','mask'),('mask','drawer','drawer','drawer'),('drawer','holder','stage','holder'),('holder','guard','guard','guard')]:acts.extend([('view',v,a,a),('ray',t,a,b)])
 acts.extend([('view',v,'guard','guard')for v in light]+[('theme','dark','guard','guard')]+[('view',v,'guard','guard')for v in dark]+[('loss','model','guard','hold'),('restore','model','hold','hold'),('button','resume','hold','resume'),('button','guard','resume','open'),('button','drawer','open','withdraw'),('button','holder','withdraw','release'),('button','wafer','release','recover-wafer'),('button','mask','recover-wafer','recover-mask'),('view','rack','recover-mask','recover-mask')])
 return acts,pics
def verify(root,e,case,revision):
 d=read(root/'receipt.json');v=CASES[case];need(d['schema']=='ma6-physical-capture/1'and d['case']==case and d['revision']==revision and d['viewport']==list(v)and d['physicalHardware']is d['physicalHeadset']is False and not d['errors'],'actual current focused software-only capture identity')
 need(read(root/'published-source-manifest.json')==e['publicationManifest'],'captured actual built publication exact independent source/publisher manifest')
 transport(d,e);S={q['name']:q for q in d['snapshots']};need(len(S)==len(d['snapshots']) and S and next(iter(S))=='initial' and list(S)[-1]=='terminal','exact unique native snapshots and terminal')
 writers={}
 for q in S.values():
  snapshot(q,e,v)
  if q['audit']['canWrite']:
   client=lock(q,True);writers.setdefault(q['document'],set()).add(client)
 need(set(writers)=={'source-1','source-2'}and all(len(x)==1 for x in writers.values())and writers['source-1'].isdisjoint(writers['source-2']),'native actual distinct source and successor exclusive writer clients')
 for x,z in zip(S.values(),list(S.values())[1:]):
  if x['document']==z['document']:
   need(x['graphics']['ordinal']<z['graphics']['ordinal']and x['graphics']['draws']<=z['graphics']['draws'],'actual same document complete native snapshot chronology')
   for k in ('events','writes','calls'):native_between(x,z,k)
  else:need(x['name']=='restore:after'and z['name']=='successor' and x['document']=='source-1'and z['document']=='source-2'and x['raw']==z['raw']and not x['audit']['canWrite']and z['audit']['canWrite'],'actual original retired context and same held canonical bytes acquired by native successor')
 need(S['initial']['phase']=='initial'and S['initial']['raw']is None and S['terminal']['phase']=='recover-mask','actual source initial/terminal custody')
 acts,pics=expected(case);A=d['actions'];I=d['images'];need([(a['kind'],a['target'],S[a['before']]['phase'],S[a['after']]['phase'])for a in A]==acts,'complete ordered source physical actions')
 need([(i['theme'],i['phase'],i['view'])for i in I]==pics,'complete ordered actual physical model view photo roster')
 used=['initial','successor','terminal'];order={k:i for i,k in enumerate(S)}
 last=-1
 admitted={'source-1':set(),'source-2':set()}
 for a in A:
  x=S[a['before']];z=S[a['after']];need(order[x['name']]>last and order[z['name']]==order[x['name']]+1,'strict source action bracket order');last=order[z['name']];action(a,x,z,e);used.extend([x['name'],z['name']])
  for q in native_between(x,z,'events'):
   if source_event(q):
    admitted[x['document']].add(q['ordinal'])
 for i in I:need(order[i['after']]==order[i['before']]+1,'actual photo bracket');used.extend([i['before'],i['after']])
 need(len(used)==len(set(used))and set(used)==set(S),'exact full native named snapshot consumption, no orphan')
 rows=[image_check(root,i,S[i['before']],S[i['after']])for i in I]
 need(len({q['cropSHA256']for q in rows})>=len(rows)-1,'different named source viewpoints actual raster')
 lost=S['loss:after'];res=S['restore:before'];need(lost['raw']==res['raw'] and lost['layout']['canvas']['nativeLost']is res['layout']['canvas']['nativeLost']is True and lost['graphics']['draws']==res['graphics']['draws'],'held native graphics source no draw drift before restoration')
 before=S[I[-1]['after']];terminal=S['terminal'];export=click_events(native_between(before,terminal,'events'),lambda q:q['target']=='export-journal','BUTTON');admitted['source-2'].add(export['ordinal']);one_write(before,terminal,0);need((root/'recovered-journal.json').read_bytes()==terminal['raw'].encode(),'exact actual native downloaded terminal journal bytes')
 for name,x in [('source-1',S['restore:after']),('source-2',terminal)]:
  actual={q['ordinal']for q in x['graphics']['events']if source_event(q)}
  need(actual==admitted[name],'complete native current source control event roster; no unbracketed source click')
  expectedWrites=6
  need(len(x['graphics']['writes'])==expectedWrites and len(x['graphics']['calls'])==(2 if name=='source-1'else 0),'exact full native write and graphics intervention roster')
 return dict(case=case,snapshots=len(S),actions=len(A),images=rows,requests=sum(len(x['requests'])for x in d['network']),rays=5,terminalRawSHA256=sha(terminal['raw'].encode()))
def selftest():
 pos=neg=0
 def ok(f):
  nonlocal pos;need(f(),'positive modeled helper');pos+=1
 def no(f):
  nonlocal neg
  try:
   if f():raise RuntimeError('accepted malformed candidate')
  except (AssertionError,KeyError,TypeError,ValueError):neg+=1;return
  neg+=1
 r=dict(x=0,y=0,width=100,height=100,right=100,bottom=100)
 ok(lambda:positive_rect(r));no(lambda:positive_rect(dict(r,width=0)));no(lambda:positive_rect(dict(r,right=99)));no(lambda:positive_rect(dict(r,height=float('nan'))))
 ok(lambda:near({'m':[1.0,2.0],'n':True},{'m':[1.0000000001,2.0],'n':True}));no(lambda:near([1,True],[1,1]));no(lambda:near([1.0],[1.01]));no(lambda:near({'a':1},{'b':1}))
 q={'locks':{'held':[{'name':KEY,'mode':'exclusive','clientId':'native-client'}],'pending':[]}}
 ok(lambda:lock(q,True)=='native-client');no(lambda:lock(q,False));no(lambda:lock({'locks':{'held':[{'name':KEY,'mode':'shared','clientId':'x'}],'pending':[]}},True))
 e=dict(kind='click',trusted=True,tag='BUTTON',current=True,front=True,target='wafer');ok(lambda:click_events([e],lambda x:x['target']=='wafer','BUTTON')==e)
 for k in ('trusted','current','front'):no(lambda k=k:click_events([dict(e,**{k:False})],lambda x:x['target']=='wafer','BUTTON'))
 no(lambda:click_events([e,e],lambda x:x['target']=='wafer','BUTTON'));no(lambda:click_events([e],lambda x:x['target']=='mask','BUTTON'))
 ok(lambda:len(expected('desktop')[1])==25);ok(lambda:len(expected('narrow_320')[1])==9)
 origin='http://127.0.0.1:32100';url=ENTRY+'app.mjs?viewer-theme=1';pins={url:{'bytes':4,'sha256':'abcd'}}
 x=dict(url=origin+url,method='GET',status=200,bytes=4,sha256='abcd')
 ok(lambda:transport_url(x,origin,pins)==url)
 for altered in (origin+ENTRY+'app.mjs',origin+url+'&foreign=1',origin+ENTRY+'app.mjs?viewer-theme=2','http://127.0.0.1:32101'+url,origin+url+'#foreign'):
  no(lambda altered=altered:transport_url(dict(x,url=altered),origin,pins))
 no(lambda:transport_url(dict(x,sha256='raw-hash'),origin,pins))
 # Exact retained second actual native browser decoded vendor bytes.
 orbit='/vendor/three/OrbitControls.js';rawsha='6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48';decodedsha='a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'
 pin={'bytes':38797,'sha256':rawsha,'browserDecoded':{'type':'script','bytes':38794,'sha256':decodedsha}}
 pins={orbit:pin,'/foreign.js':{'bytes':100,'sha256':'foreign'}}
 actual={'url':origin+orbit,'status':200,'method':'GET','type':'script','bytes':38794,'sha256':decodedsha}
 ok(lambda:transport_url(actual,origin,pins)==orbit)
 ok(lambda:transport_url(dict(actual,bytes=38797,sha256=rawsha),origin,pins)==orbit)
 for forged in (dict(actual,type='fetch'),dict(actual,url=origin+orbit+'?x=1'),dict(actual,url=origin+'/foreign.js'),dict(actual,bytes=38793),dict(actual,sha256=rawsha),dict(actual,bytes=38797)):
  no(lambda forged=forged:transport_url(forged,origin,pins))
 no(lambda:transport_url(dict(actual,url=origin+'/foreign.js'),origin,{**pins,'/foreign.js':{**pin}}))
 no(lambda:transport_url(actual,origin,{orbit:{**pin,'browserDecoded':{**pin['browserDecoded'],'bytes':38793}}}))
 # Retained genuine 320 first-photo fractional bottom and independent
 # prospective centered coordinates. No screenshot was captured at old rect.
 old=dict(x=13.796875,y=516.015625,width=292.40625,height=328,right=306.203125,bottom=844.015625)
 centered=dict(old,y=258.015625,bottom=586.015625)
 ok(lambda:photo_rect(centered,[320,844]))
 no(lambda:photo_rect(old,[320,844]))
 no(lambda:photo_rect(dict(centered,x=-.015625,right=292.390625),[320,844]))
 no(lambda:photo_rect(dict(centered,x=27.609375,right=320.015625),[320,844]))
 no(lambda:photo_rect(dict(centered,y=-.015625,bottom=327.984375),[320,844]))
 return dict(positive=pos,negative=neg)
if __name__=='__main__':
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--root',type=pathlib.Path);p.add_argument('--oracle',type=pathlib.Path);p.add_argument('--revision');a=p.parse_args()
 if a.selftest:print(json.dumps(selftest()))
 else:
  need(a.root and a.oracle and a.revision,'root/oracle/revision required');e=read(a.oracle);need(e['schema']=='ma6-physical-oracle/1','independently rebuilt source oracle')
  print(json.dumps(dict(schema='ma6-physical-union/1',revision=a.revision,physicalHardware=False,physicalHeadset=False,cases=[verify(a.root/('ma6-physical-'+c),e,c,a.revision)for c in CASES])))
