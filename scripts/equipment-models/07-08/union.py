import argparse,base64,hashlib,io,json,math,pathlib,re,sys,urllib.parse,zipfile
from collections import Counter
from PIL import Image
from ray import nearest,project,ray
import visual_roles as vr
import visual_capture as vc
CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
KEY='bts.equipment.07-08.record-ledger.v1';DOC='octo-model';DESK='macs-ledger-model'
PEER=b'<!doctype html><meta charset="utf-8"><title>Octo QA independent peer</title><p>Independent storage peer only.</p>\n'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text())
def canonical(s):return json.dumps(s,ensure_ascii=True,separators=(',',':'))
def state(raw):
 if raw is None:return dict(schema='bts.octo.fictional-record-ledger.v1',equipment='07-08',revision=0,fixture='complete',group='all',view='reported')
 s=json.loads(raw);need(list(s)==['schema','equipment','revision','fixture','group','view']and s['schema']=='bts.octo.fictional-record-ledger.v1'and s['equipment']=='07-08'and type(s['revision'])is int and 0<=s['revision']<=2**53-1 and s['fixture']in('complete','gaps','none')and s['group']in('all',*'ABCDEFGH')and s['view']in('reported','bounds')and canonical(s)==raw,'strict canonical state')
 return s
LABELS={'complete':['AABu','BAAB','uBBA','AAAB','BBuA','ABBA','AuAB','BBAA'],'gaps':['ABu','BA','uBAA','A','','BuB','AB','AAuB'],'none':['']*8}
def report(s):
 f=s['fixture'];by=[]
 def summarize(records,declared):
  a=sum(r['label']=='A'for r in records);b=sum(r['label']=='B'for r in records);u=sum(r['label']=='unclassified'for r in records);m=declared-len(records);need(a+b+u+m==declared and m>=0 and len({r['id']for r in records})==len(records),'independent exact conservation')
  return dict(declared=declared,recorded=len(records),A=a,B=b,unclassified=u,missing=m,unresolved=u+m,bounds={'A':[a,a+u+m],'B':[b,b+u+m]},records=records)
 for group,labels in zip('ABCDEFGH',LABELS[f]):
  records=[dict(id=f+'-'+group+'-'+str(i+1),source='fictional reported label',label='unclassified'if k=='u'else k)for i,k in enumerate(labels)]
  by.append(dict(group=group,**summarize(records,4)))
 all_records=[r for g in by for r in g['records']];total=summarize(all_records,32);focus=total if s['group']=='all'else summarize(next(g['records']for g in by if g['group']==s['group']),4)
 return dict(schema='bts.octo.fictional-record-report.v1',equipment='07-08',revision=s['revision'],fixture=f,parentId='FICTIONAL-'+f.upper(),focus=s['group'],readout=s['view'],reported=focus,byGroup=by,all=total,provenance='Fictional reported labels and arithmetic bounds only. No measured instrument, specimen, viability or yield data.',measured=False,prediction=False,calibrated=False,note='Arithmetic ranges independently assign unresolved labels to each category. They are not joint predictions or actual instrument results. Import the canonical state file, not this report.')
def equal_numeric(a,b,eps=2e-12):
 if type(a)is bool or type(b)is bool:return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=eps*max(1,abs(a),abs(b))
 if isinstance(a,list)and isinstance(b,list):return len(a)==len(b)and all(equal_numeric(x,y,eps)for x,y in zip(a,b))
 if isinstance(a,dict)and isinstance(b,dict):return set(a)==set(b)and all(equal_numeric(a[k],b[k],eps)for k in a)
 return a==b
def geom_check(actual,expected):
 rows=actual['meshes'];want=expected[actual['kind']];need(len(rows)==len(want)and len({m['uuid']for m in rows})==len(rows),'exact mesh roster')
 for m,w in zip(rows,want):
  need(m['visible']is True and m['name']==w['name'] and m['itemSize']==w['itemSize']==3 and m['side']==w['side']and m['index']==w['index'],'exact named source mesh/primitive/side')
  need(m['position']==w['position']and equal_numeric(m['matrix'],w['matrix'])and equal_numeric(m['inverse'],w['inverse']),'exact original/independent authored geometry and transformation '+m['name'])
  if actual['kind']=='documentary':need(m['material']==w['material'],'exact original documentary material '+m['name'])
  else:
   s=state(actual['raw']);name=m['name'];color='ffffff'
   if name=='Record desk slab':color='373631'
   elif name=='Inert desk support':color='807361'
   elif re.fullmatch(r'Ledger_group_[A-H]',name):color='e7b65e'if s['group']in('all',name[-1])else'd2c2a4'
   elif (q:=re.fullmatch(r'Record ([A-H])-([1-4])',name)):
    labels=LABELS[s['fixture']]['ABCDEFGH'.index(q[1])];index=int(q[2])-1;color={'A':'ae8251','B':'5c625f','u':'d5c7b0'}.get(labels[index]if index<len(labels)else'', '8e8a81')
   elif name.startswith('Ledger_fixture_'):color='d6ad6a'if s['fixture']==name.removeprefix('Ledger_fixture_')else'9c8060'
   elif name=='Ledger_group_all':color='d6ad6a'if s['group']=='all'else'9c8060'
   elif name.startswith('Ledger_view_'):color='d6ad6a'if s['view']==name.removeprefix('Ledger_view_')else'9c8060'
   need(m['material']==color,'exact authored fictional ledger displayed material '+name)
 return want
def camera_check(c,kind):
 need(c['kind']==kind and c['rendererCanvas']==(DOC if kind=='documentary'else DESK)and c['nativeLost']is False,'exact actual renderer owner')
 b=c['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and b['width']>0 and b['height']>0 and equal_numeric(b['right'],b['x']+b['width'])and equal_numeric(b['bottom'],b['y']+b['height']),'exact native CSS rectangle')
 need(c['backing']==[math.floor(b['width']*c['pixelRatio']),math.floor(b['height']*c['pixelRatio'])]and all(type(v)is int and v>0 for v in c['backing'])and equal_numeric(c['aspect'],b['width']/b['height'])and c['zoom']>0,'native backing and fractional projection')
 near,far=(.001,4)if kind=='documentary'else(.01,8)
 f=1/math.tan(math.radians(c['fov'])/2)*c['zoom'];aspect=c['aspect'];p=[f/aspect,0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0]
 need(equal_numeric(c['projection'],p),'independent native perspective projection')
 A,B,C,E=p[0],p[5],p[10],p[14];inv=[1/A,0,0,0,0,1/B,0,0,0,0,0,1/E,0,0,-1,C/E];need(equal_numeric(c['inverse'],inv),'exact independent native inverse perspective')
 def mul(a,b):return [sum(a[k*4+i]*b[j*4+k]for k in range(4))for j in range(4)for i in range(4)]
 ident=[1 if i%5==0 else 0 for i in range(16)];need(equal_numeric(mul(c['projection'],c['inverse']),ident)and equal_numeric(mul(c['inverse'],c['projection']),ident),'both exact reciprocal projection products')
 m=c['matrix'];need(len(m)==16 and equal_numeric(m[12:15],c['position'])and equal_numeric([m[3],m[7],m[11],m[15]],[0,0,0,1]),'independent camera world pose')
 for i in range(3):
  for j in range(3):need(abs(sum(m[4*i+k]*m[4*j+k]for k in range(3))-(1 if i==j else 0))<1e-10,'native orthonormal camera basis')
 det=sum(m[i]*(m[4+(i+1)%3]*m[8+(i+2)%3]-m[4+(i+2)%3]*m[8+(i+1)%3])for i in range(3));need(abs(det-1)<1e-10,'right-handed actual camera basis')
 if kind=='documentary':need(c['fov']==39,'original documentary field of view')
 return True
def packet_evidence(a,transport):
 page=next(p for p in transport if p['id']==a['page']);docs=[d for d in page['documents']if d['frame']['loaderId']==a['loader']];need(len(docs)==1,'unique actual native packet document');doc=docs[0];need(a['frame']==doc['frame']['id']and a['url']==doc['frame']['url']and a['documentToken']==doc['evidence']['documentToken']and a['executionContext']==doc['terminal']['executionContext'],'same live source native frame/loader/default context/token packet');return doc['evidence']
def between(a,z,transport):
 need(a['page']==z['page']and a['frame']==z['frame']and a['loader']==z['loader']and a['executionContext']==z['executionContext']and a['documentToken']==z['documentToken']and a['ordinal']<z['ordinal'],'same live native document order')
 return [e for e in packet_evidence(a,transport)['events']if a['ordinal']<e['ordinal']<z['ordinal']]
def ptr(events,t,id,x,y,phase,cam=None):
 out=[]
 for e in events:
  if not (e.get('stage')=='early'and e.get('type')==phase and e.get('id')==id and e.get('tag')=='CANVAS'and e.get('trusted')is True and e.get('primary')is True and e.get('pointerType')==t and e.get('currentWindow')is True and e.get('phase')==1 and e.get('targetWindow')is False and e.get('targetDocument')is False and e.get('canvasCurrent')is True and e.get('canvasLost')is False and e.get('pointOwnsCanvas')is True and e.get('pointOwner')==id and type(e.get('context'))is int and type(e.get('pointerId'))is int and e['pointerId']>=0 and all(isinstance(e.get(k),(int,float))and math.isfinite(e[k])for k in ('x','y'))and abs(e['x']-x)<=1 and abs(e['y']-y)<=1 and e.get('button')==0 and e.get('buttons')==(1 if phase=='pointerdown'else 0)):continue
  if cam:
   if not isinstance(e.get('camera'),dict):continue
   actual=e['camera'];camera_check(actual,cam['kind'])
   if not all(equal_numeric(actual[k],cam[k])for k in ('scene','camera','matrix','projection','inverse','rect','backing','zoom','pixelRatio')):continue
  out.append(e)
 return out
def units(v):
 if v is None:return None
 b=v.encode('utf-16-le','surrogatepass');return [b[i]|b[i+1]<<8 for i in range(0,len(b),2)]
def verify_snap(s,case):
 l=s['ledger'];d=s['documentary']
 need(s['rawUnits']==units(s['raw']),'exact lossless native UTF-16 storage snapshot')
 if s['url'].endswith('/qa-peer.html'):
  need(not s['refs']and l['fixture'] is None and d['shape'] is None,'actual inert peer document only');return
 need(s['url'].endswith('/simulations/equipment/07-08/simulator/') and l['fixture'] is not None,'complete actual station snapshot, no missing fixture bypass')
 need(set(s['graphics'])=={DOC,DESK}and all(v['preserveBackdrop']is True and (v['context']is None or v['publisherTagged']is True)for v in s['graphics'].values()),'actual both source-owned published canvas preserve-backdrop declarations and native publisher tracking')
 try:v=state(s['raw'])
 except Exception:
  need(case=='integrity' and s['raw']=='wrong\x00\ud800\n' and l['authority']=='Read only'and l['save']and l['report']and l['controls'],'exact corrupt storage remains held');v=state(None)
 # Delayed GL boot may observe pre-render initial empty outputs only before
 # the desk is bound; all actual ready/claimed captures must have full rows.
 if 'desk' not in s['refs']:
  allowed={'delayed-before-loss','delayed-documentary:before-loss','delayed-documentary:held','delayed-documentary:held-action','delayed-documentary:after-restore'}
  need(case=='gl'and s['name']in allowed and not s['glbTiming']and not s['refs']and s['raw'] is None and s['writes']==0 and d['ready'] is None and l['authority']=='Read only'and l['controls'] is True and l['save'] is True and l['report'] is True and l['file'] is True,'only explicitly named true delayed initial asset/desk boot');return
 r=report(v);f=r['reported'];need((l['fixture'],l['group'],l['view'])==(v['fixture'],v['group'],v['view']),'actual selected source values')
 need(l['reading']==r['parentId']+' / '+v['group']+' · declared '+str(f['declared'])+' · reported '+str(f['recorded'])+' · class A '+str(f['A'])+' · class B '+str(f['B'])+' · unclassified '+str(f['unclassified'])+' · missing '+str(f['missing'])+' · revision '+str(v['revision']),'exact actual canonical reading')
 def rg(g,k):return '–'.join(map(str,g['bounds'][k]))if v['view']=='bounds'else'—'
 need(l['groups']==[[g['group'],str(g['declared']),str(g['recorded']),str(g['A']),str(g['B']),str(g['unclassified']),str(g['missing']),rg(g,'A'),rg(g,'B')]for g in r['byGroup']],'all native fixture group totals')
 need(l['records']==[[x['id'],x['label'],x['source'],r['parentId']]for x in f['records']],'all actual source record identities')
 want='Arithmetic bounds only: A '+rg(f,'A')+'; B '+rg(f,'B')+'. Each bound independently assigns every unresolved record to its category. Not a prediction.'if v['view']=='bounds'else'Reported label counts only. Explicit unclassified and missing source records are distinct.'
 need(l['bounds']==want,'actual uncertainty caption')
 if l['authority']=='Exclusive writer':need(l['controls']is False and l['save']is False and l['report']is False and l['file']is False and not l['modal'],'sole active writer control states')
 else:need(l['controls']is True and l['save']is True and l['report']is True and l['file']is True,'actual held/read-only controls')
 if d['shape']in('octagon','square','disk'):
  areas={'octagon':1152*math.sqrt(2),'square':1152,'disk':math.pi*24**2};a=areas[d['shape']]
  need(f'{a:.2f} mm²'in d['status'] and f'{100*a/(math.pi*24**2):.2f}%'in d['status'],'actual documentary shape arithmetic')
def rgb(s):
 x=re.fullmatch(r'rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,[^)]+)?\)',s);need(x,'actual RGB text color');return tuple(map(int,x.groups()))
def placement_check(p,rect,scroll,client):
 need(p['actual']==rect and p['after']==scroll and p['client']==client,'native placement joined to current owner viewport')
 a=p['initial'];x,y,w,h=[a[k]for k in ('x','y','width','height')];W,H=client
 need(0<=x and x+w<=W and 0<w and 0<h<=H,'initial source element fits viewport')
 delta=math.floor(y)if y<0 else math.ceil(y+h-H)if y+h>H else 0
 need(type(p['delta'])is int and p['delta']==delta and p['before']['locals']==p['after']['locals'] and p['before']['root'][0]==p['after']['root'][0] and p['after']['root'][1]-p['before']['root'][1]==delta,'exact integer root adjustment without local scroll')
 need(rect['x']==a['x']and rect['y']==a['y']-delta and rect['width']==w and rect['height']==h and 0<=rect['y'] and rect['y']+h<=H,'actual geometry preserved, full element containment')
 return True
def image_checks(root,rows,case,snap,transport,geometry,expected_geometry):
 for r in rows:
  raw=(root/r['file']).read_bytes();screen=(root/r['full']).read_bytes();need(len(raw)==r['bytes']and SHA(raw)==r['sha256']and SHA(screen)==r['fullSha256'],'exact native PNG bytes')
  im=Image.open(io.BytesIO(raw)).convert('RGB');full=Image.open(io.BytesIO(screen)).convert('RGB');need(im.tobytes()==full.crop(tuple(r['clip'])).tobytes(),'exact actual native viewport crop')
  rr=r['actual']['rect']if r['kind']=='table'else [r['detail']['rect'][k]for k in ('x','y','width','height')];x,y,w,h=rr
  need(r['clip']==[max(0,math.floor(x)),max(0,math.floor(y)),min(full.width,math.ceil(x+w)),min(full.height,math.ceil(y+h))],'exact actual owner/viewport native crop')
  a,z=vr.image_bracket(r,snap,transport)
  if r['kind']!='table':
   need(x>=0 and y>=0 and x+w<=a['client'][0]and y+h<=a['client'][1],'full source element inside actual client')
   placement_check(r['placement'],r['detail']['rect'],r['captureScroll'],a['client'])
  packet_evidence(a,transport);packet_evidence(z,transport)
  for c in r['beforeCameras'].values():camera_check(c,c['kind'])
  if r['kind']=='webgl':
   c=r['detail']['camera'];g=geometry[r['geometry']];need(g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader'],'actual same source native screenshot geometry document');vr.model_check(full,r,a,g,expected_geometry)
   view=r['name'].split('-')[-1];positions={'whole':[.30,.43,.90],'chart':[.355,.23,.414],'overview':[.67,.91,1.08],'records':[.02,1.05,.43]};need(equal_numeric(c['position'],positions[view]),'exact actual source preset camera position')
   if c['kind']=='desk':
    for X in (-.49,.49):
     for Y in (0,.089):
      for Z in (-.35,.35):
       px,py,pz=project(c,[X,Y,Z]);v=c['rect'];need(abs(2*(px-v['x'])/v['width']-1)<=.90000000001 and abs(1-2*(py-v['y'])/v['height'])<=.90000000001 and -1<=pz<=1,'native full desk preset corners')
    if c['aspect']>=2:need(c['fov']==42,'unchanged fitting desktop lens')
  elif r['kind']=='chart':vr.chart_check(full,r,a)
  elif r['kind']=='role':vr.role_check(im,r,font_root=root,full=full)
  elif r['kind']=='photo':vr.photo_check(full,r,a)
  elif r['kind']=='table':vr.table_check(im,r,a)
  elif r['kind']=='file':
   f=r['detail']['input'];q=f['rect'];need(f['id']=='macs-ledger-file'and f['tag']=='INPUT'and f['type']=='file'and f['connected']and f['parent']=='LABEL'and f['label']=='Import canonical state'and vr.contained(q,rr)and q[0]>=0 and q[1]>=0 and q[0]+q[2]<=full.width+.5 and q[1]+q[3]<=full.height+.5,'exact visible native file control inside typed label and viewport')
  else:raise AssertionError('unrecognized screenshot role')
def native_gpu_stack(stack,origin=None,admitted=None):
 need(isinstance(stack,str)and '/scripts/viewer-theme.js:65:'not in stack,'native publisher cached RAF cannot bypass source-owned renderer')
 lines=stack.splitlines();need(lines and lines[0]=='Error','actual native Error stack header')
 # V8 native frames have either an explicit function and parenthesized
 # source location, or a bare source location. Match full line and exact
 # same-origin admitted production chunk, never a substring in message text.
 loc=r'(http://127\.0\.0\.1:[1-9]\d*/_astro/[A-Za-z0-9_.-]+\.m?js):([1-9]\d*):([1-9]\d*)'
 found=[]
 for v in lines[1:]:
  m=re.fullmatch(r'\s*at (?:[^()\r\n]+ \('+loc+r'\)|'+loc+r')\s*',v)
  if m:
   url=m[1]or m[4];u=urllib.parse.urlsplit(url)
   if origin is not None and u.scheme+'://'+u.netloc!=origin:continue
   if admitted is not None and u.path not in admitted:continue
   found.append(url)
 need(found,'actual usable V8 stack frame in admitted native generated module')
 return True
def frame_check(e,matte,origin=None,admitted=None):
 frames=e['frames'];need(len({x['ordinal']for x in frames})==len(frames),'unique actual native GPU operation ordinals');counts={}
 for x in frames:
  id=x['id'];need(id in (DOC,DESK)and type(x['context'])is int and x['context']>0 and x['kind']in('clear','draw')and x['currentCanvas']is True,'exact current native canvas/context operation owner');c=counts.setdefault(id,dict(context=x['context'],clears=0,draws=0,badDraws=0,frame=0));need(c['context']==x['context'],'same native GL context across all frames')
  native_gpu_stack(x.get('stack'),origin,admitted)
  b=x['rect'];need(all(math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and math.isfinite(x['ratio'])and 0<x['ratio']<=1.6,'native finite GPU CSS dimensions and ratio');expected=[math.floor(b['width']*x['ratio']),math.floor(b['height']*x['ratio'])];need(x['expected']==expected and len(x['actual'])==2 and all(type(v)is int and v>=0 for v in x['actual']),'independent integer backing derivation')
  valid=b['width']>0 and b['height']>0 and all(v>0 for v in expected)and x['actual']==expected and not x['nativeLost'];need(x['valid']is valid,'actual independently derived GPU admission')
  if x['kind']=='clear':
   c['clears']+=1;c['frame']+=1;need(x['method']=='clear'and b['width']>0 and b['height']>0 and all(v>0 for v in expected)and all(v>0 for v in x['actual'])and x['nativeLost']is False,'no native zero/subpixel backing or lost clear')
   if not valid:need(x['sourceBound']is False and c['draws']==0 and isinstance(x['stack'],str)and '/_astro/'in x['stack'],'only positive native constructor allocation before first source binding')
  else:
   c['draws']+=1;c['badDraws']+=not valid;need(x['method']in('drawArrays','drawElements','drawArraysInstanced','drawElementsInstanced','drawRangeElements')and valid and x['sourceBound']is True and x['viewport']==[0,0,math.floor(b['width']*x['ratio']+.5),math.floor(b['height']*x['ratio']+.5)],'actual default framebuffer draw positive current CSS/floor backing/r182 rounded viewport');need(x['theme']in matte and equal_numeric(x['color'],matte[x['theme']],2e-7),'actual native clear color pinned r182 float32 matte')
  need(x['frame']==c['frame'],'exact ordered native clear/draw frame count')
 for id,c in counts.items():
  s=e['stats'][id];need(all(s[k]==c[k]for k in ('clears','draws','badDraws','frame'))and s['operations']>=s['clears']+s['draws'],'native GPU cumulative receipts match exact raw operations')
 return counts
ENTRY='/simulations/equipment/07-08/simulator/index.html'
ROUTE='/simulations/equipment/07-08/simulator/'
ICONS={'/favicon.ico','/favicon-16.png','/favicon-32.png','/apple-touch-icon.png','/site.webmanifest','/android-chrome-192.png','/android-chrome-512.png'}
def urlfile(url,origin):
 u=urllib.parse.urlsplit(url);need(u.scheme=='http' and u.netloc==urllib.parse.urlsplit(origin).netloc and not u.fragment and not u.username and not u.password and u.path.startswith('/')and '//'not in u.path and '%'not in u.path and '..'not in u.path.split('/'),'canonical exact local resource URL')
 exact=u.path+('?' +u.query if u.query else'')
 return (ENTRY if u.path==ROUTE else u.path),exact
def reachable(build,start):
 need(start in build,'exact emitted entry');seen=set();todo=[start]
 while todo:
  v=todo.pop()
  if v in seen:continue
  seen.add(v);refs=build[v].get('edges',[]);need(len({json.dumps(e,sort_keys=True)for e in refs})==len(refs)and all(e['parent']==v and e['path']in build and e['url'].split('?')[0]==e['path'] for e in refs),'exact syntactic emitted dependency edges');todo.extend(e['path']for e in refs)
 return seen
def check_resource(v,r,fin,a,b,origin,build,closure,pins):
 path,target=urlfile(v['url'],origin)
 need(path==a['path']==b['path']and v['url']==r['url']and v['method']=='GET'and r['status']==200 and not r.get('fromDiskCache')and not r.get('fromServiceWorker'),'exact same-origin native HTTP URL to actual body path')
 need(type(v.get('type'))is str and bool(v['type']) and v['type']==r.get('type'),'exact native request/response resource type')
 icon=path in ICONS and (v.get('initiator')or{}).get('type')=='other'
 need((v['loaderId']==r['loaderId']or icon and not(v['loaderId']and r['loaderId']))and (v['frameId']==r['frameId']or icon and not(v['frameId']and r['frameId']))and all(math.isfinite(x)for x in (v['timestamp'],r['timestamp'],fin['time']))and v['timestamp']<=r['timestamp'] and v['timestamp']<=fin['time'] and type(v.get('callbackOrdinal'))is int and type(r.get('callbackOrdinal'))is int and type(fin.get('callbackOrdinal'))is int and v['callbackOrdinal']<r['callbackOrdinal']<fin['callbackOrdinal'] and fin['bytes']>0,'exact native request/response/finish owner and chronology')
 need(a.get('error')is None and (a['path'],a['bytes'],a['sha256'])==(b['path'],b['bytes'],b['sha256']),'actual response bytes match server build file')
 expected={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else build.get(path)
 need(expected and (a['bytes'],a['sha256'])==(expected['bytes'],expected['sha256']),'exact independently rebuilt resource pin '+path)
 need(not expected.get('untrackedPublicSource'),'no untracked inherited public resource '+path)
 if expected.get('source'):
  src=expected['source'];need(src['path']in pins and all(src[k]==pins[src['path']][k]for k in ('git','sha256','bytes'))and src['sha256']==expected['sha256']and src['bytes']==expected['bytes'],'exact finite inherited raw public resource '+path)
 else:need(path in (ENTRY,'/qa-peer.html')or path.startswith('/_astro/')and path in closure,'exact source-reachable generated resource scope '+path)
 need(target in {e['url']for row in build.values()for e in row.get('edges',[])} or target in (ROUTE,'/qa-peer.html')or target in ICONS,'exact finite URL/query syntax edge')
 if path.endswith(('.glb','.webp','.png','.ico','.ttf','.otf','.woff','.woff2')):need(a.get('representation')=='base64','native binary HTTP body byte representation')
 return path,target
def initiator_frames(v):
 i=v.get('initiator')or{};out=[]
 if i.get('url'):out.append((i['url'],i.get('lineNumber'),i.get('columnNumber'),'direct',i.get('type')))
 def stack(s):
  if not s:return
  out.extend((x['url'],x.get('lineNumber'),x.get('columnNumber'),'stack',i.get('type'))for x in s.get('callFrames',[])if x.get('url'));stack(s.get('parent'))
 stack(i.get('stack'));return out
def edge_owner(v,path,target,doc,ids,req,build,origin):
 if target in (ROUTE,'/qa-peer.html'):
  need(v['type']=='Document' and v['url']==doc['frame']['url'],'exact actual document navigation request');return
 initiator=v.get('initiator')or{}
 if doc['frame']['url'].endswith('/qa-peer.html'):
  need(target=='/favicon.ico'and v['type'] in ('Image','Other')and initiator.get('type') in ('other','parser'),'finite default peer browser icon only');return
 def admitted(u):
  return any(req[j]['url']==u and req[j]['url']!=v['url'] and (req[j].get('timestamp',0)<=v.get('timestamp',0))for j in ids)
 def coord(e,line,col,call=False):
  # CDP reports the static module specifier or its quote-adjacent text.
  # Dynamic call frames must be inside the independently parsed call site.
  if type(line)is not int or type(col)is not int:return False
  a=(e.get('line'),e.get('column'))
  if not all(type(x)is int for x in a):return False
  if not call:return (line,col) in (a,(a[0],a[1]+1))
  start=tuple(e.get('callStart',a));end=tuple(e.get('callEnd',(a[0],a[1]+len(e['raw'])+2)))
  return start<=(line,col)<end
 def match(e,line,col,how,it,parent):
  kind=e['kind'];typ=v['type'];html=parent==ENTRY
  if kind=='html-script':return html and it=='parser'and how=='direct'and typ=='Script'
  if kind=='html-image':return html and it=='parser'and how=='direct'and typ=='Image'
  if kind.startswith('html-link:'):
   rel=kind.split(':',1)[1].split()
   return html and how=='direct'and it=='parser'and any((x=='stylesheet'and typ=='Stylesheet')or(x=='modulepreload'and typ=='Script')or(x=='preload'and typ=={'script':'Script','style':'Stylesheet','font':'Font','image':'Image','fetch':'Fetch'}.get(e.get('as')))or(x in ('icon','apple-touch-icon')and typ in ('Image','Other'))or(x=='manifest'and typ=='Manifest')for x in rel)
  if kind in ('html-island-component','html-island-renderer'):return html and it=='script'and how=='stack'and typ=='Script'and ((line,col)==(e.get('nativeLine'),e.get('nativeColumn'))if e.get('alias') is True else coord(e,line,col,True))
  if kind in ('esm-static','html-inline-esm-static'):return it=='script'and how=='direct'and typ=='Script'and coord(e,line,col)
  if kind in ('esm-dynamic','html-inline-esm-dynamic'):return it=='script'and how=='stack'and typ=='Script'and coord(e,line,col,True)
  if kind in ('explicit-loader','html-inline-explicit-loader','module-url','html-inline-module-url'):
   return it=='script'and how=='stack'and typ in ('Fetch','XHR','Image','Font')and coord(e,line,col,True) and (not target.split('?')[0].endswith('.glb')or typ in ('Fetch','XHR'))
  if kind in ('vite-deps','html-inline-vite-deps'):return it=='script'and how=='stack'and typ in ('Script','Stylesheet')and coord(e,line,col,True)
  if kind in ('css-url','html-style-url'):return it in ('parser','other')and how=='direct'and ((typ=='Font'and path.endswith(('.otf','.ttf','.woff','.woff2')))or(typ=='Image'and path.endswith(('.png','.webp','.jpg','.jpeg','.svg','.gif','.ico'))))and (kind!='html-style-url'or html)
  if kind=='css-import':return it=='parser'and how=='direct'and typ=='Stylesheet'
  if kind=='manifest-icon':return it in ('other','parser')and how=='direct'and typ=='Image'
  return False
 legal=[]
 for url,line,col,how,it in initiator_frames(v):
  try:parent,exact=urlfile(url,origin)
  except Exception:continue
  # Query aliases do not confer ownership. The document route is the only
  # pathname transformation; every other parent must be the exact admitted URL.
  if exact not in (ROUTE,parent)or not admitted(url):continue
  for e in build.get(parent,{}).get('edges',[]):
   if e['url']==target and match(e,line,col,how,it,parent):legal.append((parent,e))
 if not legal and target in ICONS and initiator.get('type')=='other'and v['type'] in ('Image','Other','Manifest'):
  icon=[e for e in build[ENTRY]['edges']if e['url']==target and e['kind'].startswith('html-link:')and any(x in e['kind'].split(':',1)[1].split()for x in ('icon','apple-touch-icon','manifest'))]
  if icon and any(req[j]['url']==doc['frame']['url']for j in ids):legal=[(ENTRY,e)for e in icon]
 if not legal and target in ('/equipment/07-08/reference-overview.webp','/equipment/07-08/reference-side.webp')and v['type']=='Image'and initiator=={'type':'other'} and doc['frame']['url']==origin+ROUTE:
  photo=[e for e in build[ENTRY]['edges']if e['url']==target and e['kind']=='html-image'and e['parent']==ENTRY];want={'/equipment/07-08/reference-overview.webp':'Original front three-quarter render of the orange enclosure and sloping yellow panel','/equipment/07-08/reference-side.webp':'Original rear-side render showing sealed enclosure form and opaque caps'}[target];need(len(photo)==1 and (photo[0]['tag'],photo[0]['alt'],photo[0]['width'],photo[0]['height'],photo[0]['loading'])==('img',want,'640','400','lazy')and any(req[j]['url']==doc['frame']['url'] and req[j]['type']=='Document'for j in ids),'exact finite lazy original documentary image owned by current source HTML declaration');legal=[(ENTRY,photo[0])]
 need(legal,'actual exact source-parent typed AST/HTML/CSS initiator edge '+v['url'])
def gl_event_pair(e,id,context,held_ordinal):
 loss=[x for x in e if x['type']=='webglcontextlost'and x['id']==id and x['trusted']];res=[x for x in e if x['type']=='webglcontextrestored'and x['id']==id and x['trusted']]
 need(len(loss)==len(res)==2 and [x['stage']for x in loss]==['early','post-task']and [x['stage']for x in res]==['early','post-task']and loss[0]['eventToken']==loss[1]['eventToken']and res[0]['eventToken']==res[1]['eventToken']and loss[0]['eventToken']!=res[0]['eventToken']and loss[1]['defaultPrevented']is True and loss[0]['ordinal']<loss[1]['ordinal']<held_ordinal<res[0]['ordinal']<res[1]['ordinal'],'genuine ordered native loss defaultPrevented followed by restoration')
 for x in loss+res:need(x['tag']=='CANVAS'and not x['targetWindow']and not x['targetDocument']and x['context']==context and x['canvasCurrent']is True and ((x['stage']=='early'and x['currentWindow']and x['phase']==1)or(x['stage']=='post-task'and not x['currentWindow']and x['phase']==0)),'genuine native same canvas/context event stage')
 need(loss[0]['time']<=loss[1]['time']<res[0]['time']<=res[1]['time'],'native same-event monotonic dispatch/task time')
 return loss,res
def native_context(c,frame,origin):
 need(c['auxData']['isDefault']is True and c['auxData']['frameId']==frame and c['origin']==origin and isinstance(c.get('uniqueId'),str)and c['uniqueId'],'exact actual native default frame execution context')
 return c['id']
def network_callback_roster(p,case):
 req,resp,fin=(p[k]for k in ('requests','responses','finished'));rows=p['networkEvents'];need(len(rows)==3*len(req)and len(rows)==len({(x['kind'],x['requestId'])for x in rows})and [x['ordinal']for x in rows]==list(range(1,len(rows)+1)),'exact native CDP callback delivery order and full roster, no duplicates or orphan events')
 for x in rows:
  need(type(x['ordinal'])is int and type(x['timestamp'])in(int,float)and math.isfinite(x['timestamp'])and x['kind']in('request','response','finished'),'actual typed finite CDP callback')
  m={'request':req,'response':resp,'finished':fin}[x['kind']];need(x['requestId']in m and m[x['requestId']]['callbackOrdinal']==x['ordinal']and m[x['requestId']]['time'if x['kind']=='finished'else'timestamp']==x['timestamp'],'actual exact callback-to-native request ID/timestamp projection')
 for k in req:need(req[k]['callbackOrdinal']<resp[k]['callbackOrdinal']<fin[k]['callbackOrdinal'],'actual callback request→response→finished order independent of backend timestamp')
 pre=p['cssPreenable']
 if case in ('visual','narrow_320','narrow_390','narrow_768'):
  need(p['label']=='visual'and pre is not None and pre['targetId']==p['targetId']and pre['commands']==['DOM.enable','CSS.enable']and pre['results']==[{},{}]and pre['networkBefore']==pre['networkAfter']==0 and pre['before']['url']==pre['after']['url']=='about:blank'and pre['before']['id']==pre['after']['id']and pre['before']['loaderId']==pre['after']['loaderId'],'actual pre-navigation CDP CSS domain activation bracket')
  need(any(x['type']=='Document'and x['frameId']==pre['after']['id']and x['loaderId']!=pre['after']['loaderId'] for x in req.values()),'actual distinct station document only after pristine CSS activation')
 else:need(pre is None,'no CSS domain command in nonvisual native case')
 return True
def transport_check(transport,build,sites,case,matte,pins):
 closure=reachable(build,ENTRY);count=0
 for p in transport:
  need(not p['redirects']and not p['failures']and not p['debugErrors']and not p.get('flushError'),'actual transport/debug no unaccounted errors')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'every actual HTTP request/response/finished/body/server receipt accounted');network_callback_roster(p,case)
  docs=p['documents'];allids=[i for d in docs for i in d['ids']];need(docs and len(allids)==len(set(allids))and set(req)==set(allids),'every actual native request joins exactly one document')
  need(len({d['frame']['loaderId']for d in docs})==len(docs),'unique actual native loader documents')
  for i,v in req.items():check_resource(v,resp[i],fin[i],body[i],server[i],p['origin'],build,closure,pins);count+=1
  defined={d['frame']['loaderId']:d for d in docs};source_docs=[d for d in docs if d['frame']['url'].endswith(ROUTE)]
  for d in docs:
   f=d['frame'];terminal=d['terminal'];ev=d['evidence'];need(terminal['loader']==f['loaderId']and terminal['frame']==f['id']and terminal['url']==f['url']and terminal['documentToken']==ev['documentToken'],'same exact terminal native document')
   contexts=[c for c in p['contexts']if c['id']==terminal['executionContext']and c.get('auxData',{}).get('frameId')==f['id']and c.get('auxData',{}).get('isDefault')];need(len(contexts)==1 and native_context(contexts[0],f['id'],p['origin'])==terminal['executionContext'],'terminal exact actual document context')
   for i in d['ids']:
    v=req[i];path,target=urlfile(v['url'],p['origin'])
    if path not in ICONS:need(v['loaderId']==f['loaderId']and v['frameId']==f['id']and v['documentURL']==f['url'],'actual native request belongs current source loader/frame/documentURL')
    else:need(v['frameId'] in (f['id'],None,'') and (v['documentURL'] in (f['url'],v['url'],p['origin']+ROUTE)or not v['documentURL']and (v.get('initiator')or{}).get('type')=='other'),'finite native UI icon owner')
    edge_owner(v,path,target,d,d['ids'],req,build,p['origin'])
   if d in source_docs:
    paths={body[i]['path']for i in d['ids']};need(ENTRY in paths and '/equipment/07-08/octo-documentary.glb'in paths and '/styles/theme.css'in paths and '/scripts/viewer-theme.js'in paths,'mandatory actual production route dependency closure')
    binds=[x for x in p['binds']if x['loader']==f['loaderId']];need(len(binds)==2 and {x['site']['kind']for x in binds}=={'documentary','desk'} and len({x['binding']['scene']for x in binds})==2 and len({x['binding']['camera']for x in binds})==2 and len({x['generation']for x in binds})==1,'actual separate source renderer bindings per document')
    for x in binds:need(x['binding'] in ev['bindEvents'],'exact actual source native binding receipt retained')
    hits=[x for x in p['nativeHits']if x['loader']==f['loaderId']];need(all(x['generation']==binds[0]['generation']for x in hits)and [x['binding']for x in hits]==ev['nativeHits'],'every actual source native Three ray call bound')
   else:need(not ev['refs']and not ev['nativeHits']and not ev['bindEvents'],'actual peer has no source geometry')
   frame_check(ev,matte,p['origin'],{body[i]['path']for i in d['ids']})
  need(len(p['binds'])==2*len(source_docs)and len(p['breakpoints'])==4*len(source_docs)and len({(x['generation'],x['result']['breakpointId'])for x in p['breakpoints']})==len(p['breakpoints']),'exact four actual native render and ray sites per source document')
  for x in p['binds']+p['nativeHits']:
   st=x['site'];d=defined[x['loader']];f=d['frame'];need(st in sites and x['frame']==f['id']and x['documentURL']==f['url']and x['context']in p['contexts']and native_context(x['context'],f['id'],p['origin'])==d['terminal']['executionContext']and x['binding']['documentToken']==d['terminal']['documentToken'],'exact source native scope frame/loader/context/token')
   need(x['script']in p['scripts']and x['script']['executionContextId']==x['context']['id']and x['script']['url']==p['origin']+st['file']and x['script']['isModule']is True and x['actualBytes']==st['bytes']and x['actualSha']==st['sha256']and build[st['file']]['sha256']==st['sha256'],'exact actual executed source compiled module identity')
   need(x['binding']['kind']==st['kind']and x['location']['lineNumber']==st['line']and st['column']<=x['location']['columnNumber']<=st['column']+len(st['call'])and any(b['result']['breakpointId']==x['breakpoint']and b['site']==st and b['generation']==x['generation']for b in p['breakpoints']),'actual native breakpoint callsite and owner')
 return count
def lease_live(e,token,ordinal):
 if type(token)is not int:return False
 seq=[x for x in e['leaseEvents']if x['token']==token and x['ordinal']<ordinal]
 return len([x for x in seq if x['stage']=='request'and x['name']==KEY and x['mode']=='exclusive'and x['ifAvailable']is True])==1 and len([x for x in seq if x['stage']=='callback'and x['granted']is True and x['name']==KEY and x['mode']=='exclusive'])==1 and not any(x['stage']in('callback-settled','callback-error','request-complete','request-error')for x in seq)
def raw_history(transport,snap,case):
 # Replay one origin-localStorage history per actual native browser context.
 # Local event ordinals prove same-document order; native performance.timeOrigin
 # plus event time independently order cross-document observations. A delayed
 # StorageEvent's old/new payload identifies a mutation, not the current bytes.
 contexts={};need(len({p.get('targetId')for p in transport})==len(transport),'unique actual native browser target roster')
 for p in transport:
  cid=p.get('browserContextId');need(isinstance(cid,str)and cid and isinstance(p.get('targetId'),str)and p['targetId'],'exact native browser context/target custody identity')
  q=contexts.setdefault(cid,{'docs':[],'changes':[],'observed':[],'storage':[],'sourceDocs':{}})
  for d in p['documents']:
   e=d['evidence'];t=d['terminal'];origin=e['timeOrigin'];need(math.isfinite(origin)and origin==t['timeOrigin'],'same actual document clock origin')
   token=(p['id'],d['frame']['loaderId']);url=d['frame']['url'];seed=e['seedReceipt'];need(seed['seedId']==p['label']and type(seed['enabled'])is bool and type(seed['applied'])is bool and math.isfinite(seed['beforeTime'])and 0<=seed['beforeTime']<=e['initialTime'],'exact native page initial storage seed receipt')
   need(seed['enabled']==(p['id']==0) and seed['requested']==('wrong\x00\ud800\n'if case=='integrity'and p['id']==0 else None),'only explicit first page initial seed case')
   q['docs'].append((token,origin+e['initialTime'],seed['applied']));q['sourceDocs'][token]=e
   def obs(row,raw_key='raw',ordinal=None,time=None,kind='snapshot'):
    o=row.get('ordinal',ordinal);at=row.get('time',time);need(type(o)is int and o>=0 and math.isfinite(at)and at>=0,'exact finite current raw observation chronology')
    q['observed'].append((origin+at,token,o,row[raw_key],kind))
   def change(row,kind,before,after):
    need(type(row['ordinal'])is int and math.isfinite(row['time'])and row['time']>=0,'exact finite raw mutation chronology')
    q['changes'].append((origin+row['time'],token,row['ordinal'],before,after,kind,url,origin+(row['startTime']if kind=='driver'else row['time'])))
   obs({'raw':seed['before']},ordinal=-1+1,time=seed['beforeTime'])
   if seed['applied']:
    need(seed['enabled']and e['initialRaw']==seed['requested'],'exact explicit initial seed bytes')
    q['changes'].append((origin+e['initialTime'],token,0,seed['before'],e['initialRaw'],'seed',url,origin+seed['beforeTime']))
   else:need(seed['before']==e['initialRaw'],'unseeded native document cannot mutate initial raw')
   obs({'raw':e['initialRaw']},ordinal=0,time=e['initialTime'])
   for w in e['writes']:change(w,'source',w['before'],w['after'])
   for x in e['interventions']:
    if x['kind']=='driverRaw':
     need(x['beforeUnits']==units(x['before'])and x['afterUnits']==units(x['after'])and x['writes']==sum(w['ordinal']<x['ordinal']for w in e['writes']) and x['documentToken']==e['documentToken'] and x['url']==url and x['method']=='setItem' and type(x['startTime'])in(int,float)and math.isfinite(x['startTime'])and e['initialTime']<=x['startTime']<=x['time'],'exact explicit native peer mutation call interval, same document, code units and source-write prefix')
     change(x,'driver',x['before'],x['after'])
    elif 'raw'in x:obs(x)
   for x in e['events']:
    obs(x,kind='event')
    if x['type']=='storage'and x.get('key')==KEY:
     need(x['trusted']is True and x['stage']=='early'and x['currentWindow']is True and x['storageLocal']is True and x['oldUnits']==units(x['oldValue'])and x['newUnits']==units(x['newValue'])and x['oldValue']!=x['newValue'],'actual trusted native localStorage transition event')
     q['storage'].append((origin+x['time'],token,x['ordinal'],x['oldValue'],x['newValue'],x['storageURL']))
   for group in ('leaseEvents','nativeHits','blobs','fileReads'):
    for x in e[group]:
     obs(x,kind=group)
     if group=='fileReads'and 'afterRaw'in x:obs({'raw':x['afterRaw']},ordinal=x['doneOrdinal'],time=x['doneTime'])
   own=[x for x in snap.values()if (x['page'],x['loader'])==token];need(t in own and all(x['documentToken']==e['documentToken']and x['timeOrigin']==origin for x in own),'actual named raw observations belong to exact native document')
   for x in own:obs(x)
 need(len(contexts)==1,'each actual case has one native browser context custody domain')
 for cid,q in contexts.items():
  need(len([x for x in q['docs']if x[2]])==1,'one explicit seed per actual browser context')
  mutations=sorted(q['changes'],key=lambda x:(x[0],x[1],x[2]))
  # Same-clock ties may occur because Chromium precision is finite. Preserve
  # local ordinal order and chain only through exact before/after bytes.
  ordered=[];current=None
  while mutations:
   at=mutations[0][0];same=[x for x in mutations if x[0]==at];mutations=mutations[len(same):]
   while same:
    viable=[x for x in same if x[3]==current and not any(y[1]==x[1]and y[2]<x[2]for y in same)]
    need(len(viable)==1,'exact unique raw mutation chain from initial native bytes')
    m=viable[0];same.remove(m);ordered.append(m);current=m[4]
  need(ordered and ordered[0][5]=='seed'and ordered[0][3] is None,'actual new browser context initially empty and explicit seed first')
  drivers=[m for m in ordered if m[5]=='driver']
  if case=='authority':
   need(len(drivers)==2 and all(m[1][0]==1 and m[6].endswith(ROUTE)for m in drivers)and drivers[0][4]==drivers[1][3]and drivers[0][3]==drivers[1][4],'exact two authorized ABA peer driver writes')
   a=state(drivers[0][3]);b=dict(a,group='D',revision=a['revision']+1);need(a['group']=='C'and drivers[0][4]==canonical(b),'exact authorized fictional B-to-A change')
  elif case=='integrity':
   need(len(drivers)==1 and drivers[0][1][0]==1 and drivers[0][6].endswith('/qa-peer.html')and drivers[0][3]=='wrong\x00\ud800\n'and drivers[0][4]==canonical(dict(state(None),revision=2,fixture='gaps')),'exact authorized corrupt-to-canonical peer recovery')
  else:need(not drivers,'no unplanned external driver raw mutation')
  # Chromium can expose C→D delivery on the old writer until the
  # exact paired D→C event is delivered. Admit only those concrete old
  # event and old lease settlement/complete observations, not a general
  # stale snapshot or arbitrary prior value.
  lag=set();earlyIntegrity=set()
  if case=='integrity':
   m=drivers[0];receiver=[];sourceURL=m[6].removesuffix('/qa-peer.html')+ROUTE
   need(not q['sourceDocs'][m[1]]['writes'],'authorized exact peer recovery never impersonates product writer')
   for token,e in q['sourceDocs'].items():
    if token[0]!=0:continue
    for x in e['events']:
     if x['type']=='storage'and x.get('key')==KEY:
      need(x['trusted']is True and x['stage']=='early'and x['currentWindow']is True and x.get('targetWindow')is True and x.get('targetDocument')is False and x.get('phase')==2 and x.get('documentToken')==e['documentToken'] and x.get('url')==sourceURL and type(x.get('eventToken'))is int and x['eventToken']>0 and x['storageLocal']is True and x['storageURL']==m[6] and (x['oldValue'],x['newValue'],x['raw'])==(m[3],m[4],m[4])and x['oldUnits']==units(m[3])and x['newUnits']==x['rawUnits']==units(m[4]) and x['writes']==0 and x['lease'] is None and not e['writes'],'exact single authorized integrity receiving source event, raw units, document and custody')
      at=e['timeOrigin']+x['time'];need(m[7]<=at,'native receive cannot predate measured peer setItem start');receiver.append((token,x['ordinal']))
      if at<m[0]:
       earlyIntegrity.add((token,x['ordinal']));lag.add((token,x['ordinal'],m[4],'event'))
   need(len(receiver)==1,'exact single native source receiver for authorized integrity recovery')
  if case=='authority':
   for token,e in q['sourceDocs'].items():
    if token[0]!=0:continue
    source_events=[x for x in e['events']if x['type']=='storage'and x.get('key')==KEY and (x['oldValue'],x['newValue'])in ((drivers[0][3],drivers[0][4]),(drivers[1][3],drivers[1][4]))]
    if len(source_events)!=2:continue
    first,last=source_events
    if not (first['oldValue']==last['newValue']==drivers[0][3] and first['newValue']==last['oldValue']==drivers[0][4] and first['ordinal']<last['ordinal'] and first['trusted']is True and last['trusted']is True and first['storageLocal']is True and last['storageLocal']is True and first['storageURL']==last['storageURL']==drivers[0][6] and first['oldUnits']==units(first['oldValue'])and first['newUnits']==units(first['newValue'])):continue
    if first['raw']!=drivers[0][4]:continue
    need(first['rawUnits']==units(first['raw'])and first['writes']==last['writes']and not any(first['ordinal']<w['ordinal']<last['ordinal']for w in e['writes']),'exact paired prior source storage visibility and zero product write')
    lease=first.get('lease');need(lease_live(e,lease,first['ordinal']),'old writer live before actual peer event')
    old=[x for x in e['leaseEvents']if x['token']==lease and x['stage']in('callback-settled','request-complete')and first['ordinal']<x['ordinal']<last['ordinal']]
    need([x['stage']for x in old]in ([],['callback-settled'],['callback-settled','request-complete'])and all(x['units']==units(x['raw'])and x['writes']==first['writes']and x['documentToken']==e['documentToken']for x in old),'exact old granted exclusive lease settled/completed before paired return event')
    lag.add((token,first['ordinal'],drivers[0][4],'event'))
    lag.update((token,x['ordinal'],drivers[0][4],'leaseEvents')for x in old if x['raw']==drivers[0][4])
  for at,token,o,value,kind in q['observed']:
   # Same document ordinal binds exact predecessor. At a cross-document
   # same-clock timestamp, only actual adjacent mutation states are feasible.
   before=[m for m in ordered if m[0]<at or m[0]==at and m[1]==token and m[2]<o]
   # Seed before/after observations share ordinal zero; allow seed after only
   # for its own explicit initial receipt at exact same-clock time.
   possible=[before[-1][4]if before else None]
   for m in ordered:
    if m[0]==at and (m[1]!=token or m[5]=='seed'and o==0):possible.extend([m[3],m[4]])
   need(value in possible or (token,o,value,kind)in lag,'exact current native raw observation from authorized mutation history or exact paired asynchronous delivery')
  claimed=set()
  for at,token,o,old,new,url in sorted(q['storage'],key=lambda x:(x[0],x[1],x[2])):
   matches=[i for i,m in enumerate(ordered)if m[1]!=token and (m[0]<=at or case=='integrity' and m[5]=='driver' and (token,o)in earlyIntegrity and m[7]<=at<m[0]) and (m[3],m[4],m[6])==(old,new,url)and (token,i)not in claimed]
   need(matches,'trusted storage payload has no actual other-document mutation')
   chosen=matches[0];need(not any(t==token and j>chosen for t,j in claimed),'native storage event order follows actual other-document mutations');claimed.add((token,chosen))
  # Each authorized driver change must reach the actual other source document;
  # delayed ABA events can both observe the restored latest raw, not event.new.
  for i,m in enumerate(ordered):
   if m[5]=='driver':need(any(t[0]==0 and j==i for t,j in claimed),'exact authorized driver transition received by actual source')
 return True
def verify_custody(transport,snap,accounted_writes,accounted_hits,sites,case):
 raw_history(transport,snap,case)
 expected_writes=set();expected_hits=set();write_site=next(x for x in sites if x['phase']=='write')
 for p in transport:
  for d in p['documents']:
   e=d['evidence'];t=d['terminal'];need(t['name']in snap and snap[t['name']]==t and t['writes']==len(e['writes']) and t['rawUnits']==units(t['raw'])and e['initialUnits']==units(e['initialRaw']),'exact terminal native document raw and complete write roster')
   need(all(x['rawUnits']==units(x['raw'])and x['writes']==sum(w['ordinal']<x['ordinal']for w in e['writes'])for x in e['events']),'every actual source native event raw/UTF16 and write-prefix')
   ev=e['leaseEvents'];need(len({x['ordinal']for x in ev})==len(ev)and ev==sorted(ev,key=lambda x:x['ordinal']),'ordered source native lease events')
   for token in {x['token']for x in ev}:
    q=[x for x in ev if x['token']==token];need(all(x['documentToken']==e['documentToken']and x['units']==units(x['raw'])and x['writes']==sum(w['ordinal']<x['ordinal']for w in e['writes'])for x in q),'actual native lock event owner and raw boundary')
    need(q[0]['stage']=='request'and q[0]['name']==KEY and q[0]['mode']=='exclusive'and q[0]['ifAvailable']is True,'actual requested exact exclusive native key')
    need(len(q)>=2 and q[1]['stage']=='callback'and (q[1]['granted']is True and q[1]['mode']=='exclusive'and q[1]['name']==KEY or q[1]['granted']is False and q[1]['name']is None and q[1]['mode']is None),'actual granted or denied native callback')
    need([x['stage']for x in q]in (['request','callback'],['request','callback','callback-settled'],['request','callback','callback-settled','request-complete']),'exact native lock callback/release lifecycle')
   # Every named actual snapshot/event/export/ray carries the exact active
   # native token at its own ordinal, not merely a terminal assertion.
   observed=[x for x in snap.values()if (x['page'],x['loader'])==(p['id'],d['frame']['loaderId'])]+e['events']+e['nativeHits']+e['blobs']+[x for x in e['interventions']if 'lease'in x]
   for x in observed:
    active=[token for token in {y['token']for y in ev}if lease_live(e,token,x['ordinal'])]
    need(len(active)<=1 and x['lease']==(active[0]if active else None),'exact current raw observer native active lease token')
   for x in e['interventions']:
    if x['kind']=='driverRaw':need(not any(lease_live(e,token,x['ordinal'])for token in {y['token']for y in ev}),'authorized external peer driver does not impersonate current source writer')
   for x in ev:need(x in p['leaseConsole'],'actual source lock event console receipt')
   for widx,w in enumerate(e['writes']):
    expected_writes.add((p['id'],d['frame']['loaderId'],widx));need(w['ok']is True and w['method']=='setItem'and w['argument']==w['after']and w['beforeUnits']==units(w['before'])and w['afterUnits']==units(w['after']),'exact actual source write byte/code-unit identity')
    before=state(w['before']);after=state(w['after']);need(after['revision']==before['revision']+1 and lease_live(e,w['lease'],w['ordinal']),'actual live exclusive source lease at exact typed write')
    target=p['origin']+write_site['file'];frames=re.findall(re.escape(target)+r':(\d+):(\d+)',w['stack']);need(frames,'actual source compiled write stack')
    need(any(write_site['functionStart']<=[int(line)-1,int(col)-1]<=write_site['functionEnd']for line,col in frames),'actual exact lexical source custody write owner')
   for h in e['nativeHits']:expected_hits.add((p['id'],d['frame']['loaderId'],h['ordinal']))
 need(expected_writes==accounted_writes and expected_hits==accounted_hits,'no extra/unbound actual source revision write or native Three action ray')
def focus_intervening(events,down,release,departure,hover):
 rows=[x for x in events if down['ordinal']<x['ordinal']<release['ordinal']and x['trusted']]
 # Native Chromium mouse focus retirement can produce one complete, ordered
 # canvas-to-document leave chain after true focus departure, either before
 # or after the genuine document-hidden notification. Only the exact
 # complete native orders observed on actual3/actual4 qualify.
 # This is not a blanket permission for off-canvas or held pointer actions.
 chain=[(DESK,'CANVAS'),('SECTION','SECTION'),('DIV','DIV'),('macs-record-desk','SECTION'),('octo0708','ARTICLE'),('MAIN','MAIN'),('BODY','BODY'),('HTML','HTML'),('document',None)]
 leaves=[x for x in rows if x['ordinal']>departure['ordinal'] and x['type']=='pointerleave' and x.get('pointerId')==down['pointerId']]
 ancestor=set()
 if any(x['id']!=DESK for x in leaves):
  need(down['pointerType']=='mouse' and len(leaves)==len(chain) and [(x['id'],x.get('tag'))for x in leaves]==chain,'exact postdeparture native same-pointer canvas ancestor leave chain')
  first=leaves[0]
  def hidden_event(x):
   return x['type']=='visibilitychange' and x.get('targetDocument')is True and x.get('targetWindow')is False and x.get('hidden')is True and x.get('focused')is False and x.get('currentWindow')is True and x.get('stage')=='early' and x.get('phase')==1 and x.get('documentToken')==departure.get('documentToken') and x.get('url')==departure.get('url')
  already=any(departure['ordinal']<=x['ordinal']<first['ordinal'] and hidden_event(x) for x in rows)
  deferred=not already and departure['type']=='blur' and departure.get('targetWindow')is True and departure.get('targetDocument')is False and departure.get('currentWindow')is True and departure.get('focused')is False and departure.get('hidden')is False and departure.get('stage')=='early' and departure.get('phase')==2 and first['ordinal']==departure['ordinal']+1 and any(x['ordinal']==leaves[-1]['ordinal']+1 and hidden_event(x)for x in rows)
  need(already or deferred,'actual complete native ancestor leave order: document hidden before the chain or genuine Window blur immediately followed by visible chain and next document hidden')
  need(all(type(x['ordinal'])is int and x['ordinal']==first['ordinal']+i and x.get('pointerType')=='mouse' and x.get('buttons')==0 and x.get('button')==-1 and x.get('primary')is True and x.get('stage')=='early' and x.get('phase')==1 and x.get('currentWindow')is True and x.get('targetWindow')is False and x.get('targetDocument')is (i==len(chain)-1) and x.get('canvasCurrent')is (True if i==0 else None) and x.get('hidden')is already and x.get('focused')is False and x.get('pointOwnsCanvas')is False and x.get('pointOwner')==first.get('pointOwner') and (x.get('x'),x.get('y'))==(first.get('x'),first.get('y')) and x.get('documentToken')==first.get('documentToken')==departure.get('documentToken') and x.get('url')==first.get('url')==departure.get('url') for i,x in enumerate(leaves)),'exact unheld same-document native ancestor leave ownership and order')
  ancestor={x['ordinal']for x in leaves}
 def blocked(x):
  k=x['type'];same=x.get('pointerId')==down['pointerId']
  if k in ('pointerdown','pointerup','click','change','input','storage','webglcontextlost','webglcontextrestored')or k=='wheel'and x['id']==DESK:return True
  if x['ordinal']<departure['ordinal']:
   return k in('pointercancel','pointerleave','lostpointercapture')and same or k=='pointermove'and same and (x['id']!=DESK or x.get('primary')is not True or math.hypot(x['x']-down['x'],x['y']-down['y'])>5 or down['pointerType']!='touch'and x.get('buttons')!=1)
  if k in('pointerleave','lostpointercapture')and same:return not(x['ordinal']in ancestor or x['id']==DESK and x.get('canvasCurrent')is True and x.get('buttons')==0)
  if k=='pointercancel'and same:return True
  if k=='pointermove':
   if x.get('buttons')==0 and x.get('pointerType') in ('mouse','pen')and x.get('primary')is True:return False
   return same or x.get('buttons',0)!=0
  return False
 need(not any(blocked(x)for x in rows),'no alternative source cancellation before genuine focus departure, no held competing action afterward')
 if down['pointerType'] in ('mouse','pen'):
  need(isinstance(hover,dict)and hover['id']=='macs-ledger-authority','exact intentional foreign unheld hover stimulus after actual focus return')
  matched=[x for x in rows if x['type']=='pointermove'and x['ordinal']>departure['ordinal']and x['id']==hover['id']and x.get('pointerType')=='mouse'and x.get('primary')is True and x.get('buttons')==0 and x.get('button')==-1 and abs(x['x']-hover['point'][0])<=1 and abs(x['y']-hover['point'][1])<=1]
  need(matched,'actual source window unheld native foreign hover at intended owner')
 else:need(hover is None,'no injected mouse hover for actual touch focus')
 return True
def viewport_custody(a,z,e):
 need((a['page'],a['frame'],a['loader'],a['executionContext'],a['documentToken'])==(z['page'],z['frame'],z['loader'],z['executionContext'],z['documentToken'])and a['ordinal']<z['ordinal'],'same actual source viewport document/context order')
 need(a['ledger']['authority']==z['ledger']['authority']=='Exclusive writer'and a['lease']==z['lease']and lease_live(e,a['lease'],a['ordinal'])and lease_live(e,z['lease'],z['ordinal'])and not any(a['ordinal']<v['ordinal']<z['ordinal']for v in e['leaseEvents']),'live unchanged exclusive lease through native viewport interval')
 own=lambda d:[v for v in d['locks']['held']if v['name']==KEY]
 aa,zz=own(a),own(z);need(len(aa)==len(zz)==1 and aa==zz and aa[0]['mode']=='exclusive'and aa[0].get('clientId'),'exact same single current native exclusive lock identity')
 need(a['raw']==z['raw']and a['writes']==z['writes'] and not any(a['ordinal']<v['ordinal']<z['ordinal']for v in e['writes']),'no source write in viewport interval')
 return True
def latest_viewport_camera(c,z,e,id,after):
 kind='documentary'if id==DOC else'desk';camera_check(c,kind)
 g=z['graphics'][id];bind=[v for v in e['bindEvents']if v['kind']==kind and v['canvas']==id and v['currentCanvas']is True and v['ordinal']<z['ordinal']]
 need(len(bind)==1 and c['documentToken']==bind[0]['documentToken']==z['documentToken']and c['theme']==z['theme']and (c['scene'],c['camera'],c['context'])==(bind[0]['scene'],bind[0]['camera'],bind[0]['context'])and c['context']==g['context']and c['rect']==g['rect']and c['backing']==g['backing'],'exact native source bound scene/camera/document/context and actual current backing')
 frames=[v for v in e['frames']if v['id']==id and v['ordinal']<z['ordinal']]
 draws=[v for v in frames if v['kind']=='draw'];need(draws and draws[-1]['ordinal']==c['renderOrdinal']and after<draws[-1]['ordinal'] and draws[-1]['context']==c['context']and draws[-1]['rect']==c['rect']and draws[-1]['actual']==c['backing']and draws[-1]['theme']==z['theme']and draws[-1]['valid']is True and draws[-1]['currentCanvas']is True and draws[-1]['sourceBound']is True,'exact latest actual native current source draw before named viewport snapshot')
 need(any(v['kind']=='clear'and after<v['ordinal']<draws[-1]['ordinal']and v['context']==draws[-1]['context']and v['frame']==draws[-1]['frame']and v['valid']is True and v['rect']==c['rect'] and v['theme']==z['theme']for v in frames),'actual paired latest positive native source clear')
 return True
def prior_receipt(root,fresh):
 def proof(path):
  d=pathlib.Path(path)/'prior-first';v=read(d/'verified.json');r=read(d/'run.json');j=read(d/'jobs.json');a=read(d/'artifacts.json');head='58aa11a7f64281930fe014bb681a839e31fbfd5b'
  need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(53040717298,head,'equipment/qa-07-08-octo-first-570f7a',1,'push','completed','failure'),'exact immutable prior official natural run status')
  need(j['total_count']==len(j['jobs'])==14 and a['total_count']==len(a['artifacts'])==14,'exact prior official terminal job/artifact roster')
  jobs={x['name']:x['id']for x in j['jobs']};artifacts={x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}
  need(len(jobs)==len(artifacts)==14 and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'],x['conclusion'])==(53040717298,head,1,'completed','failure')for x in j['jobs'])and all(x['workflow_run']['id']==53040717298 and x['workflow_run']['head_sha']==head and x['workflow_run']['head_branch']==r['head_branch']for x in a['artifacts']),'exact immutable prior official job/artifact ownership')
  for x in j['jobs']:
   ss={y['name']:y['conclusion']for y in x['steps']};gate='Fresh independent standard production build and actual syntax dependency graph'if x['name']=='strict-union'else'Node 24 and unchanged standard production build';skipped='Exact official natural jobs and independent union'if x['name']=='strict-union'else'Actual headful native Chromium case';need(ss[gate]=='failure'and ss[skipped]=='skipped','prior exact emitted scanner RED, native/aggregate skipped')
  need(v=={'run':53040717298,'head':head,'jobs':jobs,'artifacts':artifacts,'conclusion':'failure','nativeBrowserStarted':False},'exact prior retained verified identity summary')
  return v
 need(proof(root)==proof(fresh),'each capture matches independently guarded exact previous official terminal identities')
 return True
PRIOR_COMPILED_0708={'/_astro/OctoRecordDesk.astro_astro_type_script_index_0_lang.D3g4yKYW.js':(17790,'2969deef668fa2f2d9157a20a2800ec872c5832bfc60788debe74292fb2aac15'),'/_astro/simulator.astro_astro_type_script_index_0_lang.BVhY_ygr.js':(12037,'3ba8a10c0e2b952bb58f51676477f8d83280013826ad5ce740d554d9e932c303')}
PRIOR_SECOND_0708={'run': 53042663309, 'head': '4431ca6b0913cd3a0d0d3c38097bcdd82a861e8a', 'branch': 'equipment/qa-07-08-octo-second-58aa11', 'jobs': {'capture (gl)': [164245628026, 'success'], 'capture (consent)': [164245628277, 'success'], 'capture (lifecycle)': [164245628310, 'success'], 'capture (authority)': [164245628311, 'success'], 'capture (narrow_768)': [164245628359, 'failure'], 'capture (focus)': [164245628378, 'success'], 'capture (normal)': [164245628408, 'success'], 'capture (narrow_320)': [164245628442, 'success'], 'capture (pointer)': [164245628446, 'success'], 'capture (visual)': [164245628451, 'failure'], 'capture (viewport)': [164245628470, 'failure'], 'capture (integrity)': [164245628494, 'success'], 'capture (narrow_390)': [164245628510, 'success'], 'strict-union': [164247609562, 'failure']}, 'artifacts': {'octo-0708-authority': [18362585331, 209530, 'sha256:d07ed84d35d99864657fabddee26af0554182584db38141a36d8d28b33462ca0'], 'octo-0708-visual': [18362505421, 5970426, 'sha256:19f68c241b030875504e1a8b03a57e01e4663fea1b4756f6ac248555064ef9b7'], 'octo-0708-normal': [18362390774, 471725, 'sha256:09c0bee60fc6566ded5b681ddf11d7f58c8b7ece77238a0329fdb37e05796660'], 'octo-0708-consent': [18362355653, 188268, 'sha256:7057551e5a6e957cb1a386222fefd4d62996877686ea5eae549d036b7b3b03fc'], 'octo-0708-integrity': [18362212222, 154962, 'sha256:251421c7e4bcd0d5e45ce77af479689474758857ea6b3a947f49c92a69623ddd'], 'octo-0708-pointer': [18362151033, 272990, 'sha256:9cc660a14bafd318c9f0a63451d9c1cd066de29e3dd342d40474172c3776650e'], 'octo-0708-narrow_320': [18362112406, 6543918, 'sha256:f231419290fe3ab6e91667ee75cc515326ee42d3f553729e64679e9c08b2e4ac'], 'octo-0708-viewport': [18361847134, 164219, 'sha256:2287a69f97dc29b621d2b90323e93604d0d4f43b5c8877642fa0f1f676ed7d44'], 'octo-0708-focus': [18361786866, 244288, 'sha256:9ad4e680fc54fc99de273e0883e169bfbcd9c322a4405c465a0ec7e3d3becfaf'], 'octo-0708-narrow_390': [18361494300, 8473184, 'sha256:2ac45d04ae3112ea8505ce7db7bb70bb370f4fc695953e251a42b92c73f7f39c'], 'octo-0708-strict-union': [18361432892, 121412, 'sha256:fe1cd29cf2e68222dfef200cceae2ef1aac56a8522ca189fa703997ab3aafd62'], 'octo-0708-lifecycle': [18360974165, 213608, 'sha256:84d35e8d6a9fb990dd045ee5fe2e43f6b4f379a040b6e4357e132ed260c8bcf0'], 'octo-0708-narrow_768': [18360569799, 186658, 'sha256:a61a5aec8d043627d87e5074eba787b54d3611a9e30a85d4ef37094e277bc313'], 'octo-0708-gl': [18360279637, 149682, 'sha256:890d010ffd8e1b97dcf3fad0d015231ceac1598a803a7d080fa224deac9a5445']}}
def prior2_proof(root):
 d=pathlib.Path(root)/'prior-second';e=PRIOR_SECOND_0708;r=read(d/'run.json');j=read(d/'jobs.json');a=read(d/'artifacts.json')
 need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(e['run'],e['head'],e['branch'],1,'push','completed','failure'),'exact immutable second official terminal RED')
 need(j['total_count']==len(j['jobs'])==14 and {x['name']:[x['id'],x['conclusion']]for x in j['jobs']}==e['jobs']and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(e['run'],e['head'],1,'completed')for x in j['jobs']),'exact immutable second official job ownership')
 need(a['total_count']==len(a['artifacts'])==14 and {x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}==e['artifacts']and all(x['workflow_run']['id']==e['run']and x['workflow_run']['head_sha']==e['head']and x['workflow_run']['head_branch']==e['branch']for x in a['artifacts']),'exact prior second actual artifact roster/digests')
 need(read(d/'verified.json')==e,'exact independent terminal history summary')
 raw=(d/'actual2-union.zip').read_bytes();need((len(raw),SHA(raw))==(121412,'fe1cd29cf2e68222dfef200cceae2ef1aac56a8522ca189fa703997ab3aafd62'),'exact retained historical second official aggregate ZIP')
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  need(len(z.namelist())==21 and len(set(z.namelist()))==21 and z.testzip()is None,'exact historical second actual archive inventory/CRC')
  rows=json.loads(z.read('fresh/compiled/manifest.json'));sites=json.loads(z.read('fresh/scan.json'));files={r['name']:z.read('fresh/compiled/'+r['name'])for r in rows}
  compiled_check(rows,rows,files,files,sites,PRIOR_COMPILED_0708)
 return e
PRIOR_THIRD_0708={'run': 53045893310, 'head': 'd5bc307ec7a04385268bb53eec24403fa23b390d', 'branch': 'equipment/qa-07-08-octo-third-592935', 'jobs': {'capture (pointer)': [164256312231, 'success'], 'capture (viewport)': [164256312391, 'success'], 'capture (authority)': [164256312501, 'success'], 'capture (focus)': [164256312510, 'success'], 'capture (normal)': [164256312526, 'success'], 'capture (integrity)': [164256312533, 'success'], 'capture (narrow_768)': [164256312549, 'success'], 'capture (gl)': [164256312559, 'success'], 'capture (narrow_320)': [164256312659, 'success'], 'capture (visual)': [164256312682, 'success'], 'capture (lifecycle)': [164256312683, 'success'], 'capture (narrow_390)': [164256312687, 'success'], 'capture (consent)': [164256312725, 'success'], 'strict-union': [164258382980, 'failure']}, 'artifacts': {'octo-0708-integrity': [18363856082, 269225, 'sha256:e86709ddc38ec43b630a4d2d706472ed13c62d65204e605cb9d643dcdf33be70'], 'octo-0708-focus': [18363746332, 363282, 'sha256:cce342b5f6a4e8d0e2fcc8acea11fb31fe292170c58792edd9dd500272814434'], 'octo-0708-lifecycle': [18363611790, 331880, 'sha256:70db071d6d26d03e87409b131416fea2f1ddbad3207932d400eb5650c9c86edd'], 'octo-0708-consent': [18363421158, 305701, 'sha256:4789c87976bbf66f8f369b11ab2c746c0c9edb1af5f8b2e50d7abd63934db75f'], 'octo-0708-narrow_768': [18362832321, 7915496, 'sha256:5e5c88a1009bf81b976aacb4d05ef75ddd21bf731930dd510e064cddc448f001'], 'octo-0708-normal': [18362827939, 638502, 'sha256:2d3d064dcc358213c63408568ff77ff9444f48b6a9f866793557bdabd95d2cd5'], 'octo-0708-narrow_390': [18362779717, 8605902, 'sha256:3d216343e600a85ad9ebae0e80ad4b561fd5f9d609cbf66f9e8ca0e5bdbabe52'], 'octo-0708-narrow_320': [18362752483, 6676070, 'sha256:83f4d275ab53fadab7a2dcd166a48b027bf5028bc5f9fb0b22ba093b0b9775ff'], 'octo-0708-visual': [18362433875, 12013783, 'sha256:5cf66a4d7b8832e21ebaca01880f6c054f3232bfebcb4ba71c7adfe44d61f064'], 'octo-0708-strict-union': [18362204990, 233323, 'sha256:9867bf10dea8a44b1ca83b4c3f9b62958ec1d70f6df9eea16d78931d24c0251b'], 'octo-0708-pointer': [18362158800, 393445, 'sha256:f6582eb170ef08c12d4bda2cb5df3a227d6e935656913e9375853bfbc0570472'], 'octo-0708-authority': [18361889283, 331609, 'sha256:613342a3686019496e0b62ddf8ef3da19405596f96925065e44e31aa14c8fa02'], 'octo-0708-gl': [18361754795, 263779, 'sha256:ae3e244136c4edf185719de7366259f00fbcaa1212923c321ac24ef32c930cec'], 'octo-0708-viewport': [18361614800, 303070, 'sha256:6f614166e5daedde74cf5c40ea0c90bc1155da5d4d36d44fb28ee3f19403c7f5']}}
def prior3_proof(root):
 d=pathlib.Path(root)/'prior-third';e=PRIOR_THIRD_0708;r=read(d/'run.json');j=read(d/'jobs.json');a=read(d/'artifacts.json')
 need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(e['run'],e['head'],e['branch'],1,'push','completed','failure'),'exact immutable third official terminal RED')
 need(j['total_count']==len(j['jobs'])==14 and {x['name']:[x['id'],x['conclusion']]for x in j['jobs']}==e['jobs']and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(e['run'],e['head'],1,'completed')for x in j['jobs']),'exact immutable third official job ownership')
 need(a['total_count']==len(a['artifacts'])==14 and {x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}==e['artifacts']and all(x['workflow_run']['id']==e['run']and x['workflow_run']['head_sha']==e['head']and x['workflow_run']['head_branch']==e['branch']for x in a['artifacts']),'exact prior third artifact roster/digests')
 need(read(d/'verified.json')==e,'exact independent third terminal history summary');raw=(d/'actual3-union.zip').read_bytes();need((len(raw),SHA(raw))==(233323,'9867bf10dea8a44b1ca83b4c3f9b62958ec1d70f6df9eea16d78931d24c0251b'),'exact retained historical third official aggregate ZIP')
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  need(len(z.namelist())==26 and len(set(z.namelist()))==26 and z.testzip()is None,'exact historical third archive inventory/CRC');rows=json.loads(z.read('fresh/compiled/manifest.json'));sites=json.loads(z.read('fresh/scan.json'));files={r['name']:z.read('fresh/compiled/'+r['name'])for r in rows};compiled_check(rows,rows,files,files,sites)
 return e
PRIOR_FOURTH_0708={"run":53049767561,"head":"c490d5d7fc57236e6bd81ff76b5329699673918a","branch":"equipment/qa-07-08-octo-fourth-917c3d","jobs":{"capture (lifecycle)":[164269005044,"success"],"capture (pointer)":[164269005307,"success"],"capture (viewport)":[164269005335,"success"],"capture (authority)":[164269005345,"success"],"capture (gl)":[164269005348,"success"],"capture (focus)":[164269005353,"success"],"capture (narrow_390)":[164269005355,"success"],"capture (normal)":[164269005363,"success"],"capture (narrow_320)":[164269005432,"success"],"capture (integrity)":[164269005454,"success"],"capture (visual)":[164269005470,"success"],"capture (consent)":[164269005480,"success"],"capture (narrow_768)":[164269005531,"success"],"strict-union":[164271049198,"failure"]},"artifacts":{"octo-0708-strict-union":[18365970316,468740,"sha256:a9e284281026939e4e0b290341f8214b885ba62a906d3dfb156a04a06b1ed0e7"],"octo-0708-gl":[18365680519,499660,"sha256:246a4ca81edba1f12b19a01238c9fc28d159ab8ce8b61a4674650f70626724f1"],"octo-0708-narrow_390":[18365600914,9446676,"sha256:312dbef0ba64c8f3d465c061011ae26bc5765965e7f20c71bdf0ea8a17ea2da3"],"octo-0708-consent":[18365515391,544809,"sha256:d32a756ef936a6303dabccb67a8e8fcecaeda8af86b2ba454f5284261a417a87"],"octo-0708-viewport":[18365495508,540128,"sha256:9cba32693f55f063395047cfc5063d88c3ae44496cd69f959303ab8f1fb988f7"],"octo-0708-lifecycle":[18365380616,570984,"sha256:6f0cb1552a3d51dd6de78935c86f97bc0bab90c704cccc37b14b3f418abfbb55"],"octo-0708-narrow_320":[18365285761,7516514,"sha256:80c5171d3984c4d9656c00d7097d0607aab17df913602465fbb7e13c433da01c"],"octo-0708-narrow_768":[18365041164,8757159,"sha256:69c447f1f890b5e60c68f2e0a494d1903396221b9762e74cc203963912c5c17e"],"octo-0708-pointer":[18364732206,630324,"sha256:f664224f01215f6a99362842dd80bf3166faf4de61570645a01e362bc5fb4118"],"octo-0708-focus":[18364512350,594375,"sha256:bba14ed7465187cfe6989ff3a9e4455326d0b0224b9b7b41f794500aac9c34cc"],"octo-0708-authority":[18364303170,569106,"sha256:99d94c1d33b732607114a81ad6b083f20e68e9b8f485f35b888dec63c051f6a7"],"octo-0708-integrity":[18363884118,506530,"sha256:fce457e9a7f88541b0a51def0ad81ebb671c0e75decc1b868f15644fd5bea661"],"octo-0708-normal":[18363658761,874894,"sha256:56f9ab488b54c339215d2de6bebb0078237c243e6ccd40b0e6bd656ac5727e03"],"octo-0708-visual":[18363414458,12853639,"sha256:d06f51abeb18b950d589f79151fd93d7ec3d43eb983a8fb23dbfacd5508ba887"]}}
def prior4_proof(root):
 d=pathlib.Path(root)/'prior-fourth';e=PRIOR_FOURTH_0708;r=read(d/'run.json');j=read(d/'jobs.json');a=read(d/'artifacts.json')
 need((r['id'],r['head_sha'],r['head_branch'],r['run_attempt'],r['event'],r['status'],r['conclusion'])==(e['run'],e['head'],e['branch'],1,'push','completed','failure'),'exact immutable fourth official terminal RED')
 need(j['total_count']==len(j['jobs'])==14 and {x['name']:[x['id'],x['conclusion']]for x in j['jobs']}==e['jobs']and all((x['run_id'],x['head_sha'],x['run_attempt'],x['status'])==(e['run'],e['head'],1,'completed')for x in j['jobs']),'exact immutable fourth official job ownership')
 need(a['total_count']==len(a['artifacts'])==14 and {x['name']:[x['id'],x['size_in_bytes'],x['digest']]for x in a['artifacts']}==e['artifacts']and all(x['workflow_run']['id']==e['run']and x['workflow_run']['head_sha']==e['head']and x['workflow_run']['head_branch']==e['branch']for x in a['artifacts']),'exact prior fourth artifact roster/digests')
 for x in j['jobs']:
  steps={s['name']:s['conclusion']for s in x['steps']};gate='Exact official natural jobs and independent union'if x['name']=='strict-union'else'Actual headful native Chromium case';need(steps[gate]==e['jobs'][x['name']][1],'exact fourth native capture/strict aggregate terminal gate')
 need(read(d/'verified.json')==e,'exact independent fourth terminal history summary');raw=(d/'actual4-union.zip').read_bytes();need((len(raw),SHA(raw))==(468740,'a9e284281026939e4e0b290341f8214b885ba62a906d3dfb156a04a06b1ed0e7'),'exact retained historical fourth official aggregate ZIP')
 with zipfile.ZipFile(io.BytesIO(raw))as z:
  need(len(z.namelist())==35 and len(set(z.namelist()))==35 and z.testzip()is None,'exact historical fourth archive inventory/CRC');rows=json.loads(z.read('fresh/compiled/manifest.json'));sites=json.loads(z.read('fresh/scan.json'));files={r['name']:z.read('fresh/compiled/'+r['name'])for r in rows};compiled_check(rows,rows,files,files,sites)
 return e
def compiled_check(rows,other,actual,fresh,sites,required=None):
 need(rows==other and len(rows)==2,'exact independently retained emitted station chunk roster')
 expected={q['file']:(q['bytes'],q['sha256'])for q in sites};need(len(expected)==2 and set(expected)=={r['file']for r in rows},'exact retained compiled chunks own all source sites')
 if required is not None:need(expected==required,'unchanged actual emitted source bytes match prior official first-run scanner SHA receipts')
 need(set(actual)=={r['name']for r in rows}==set(fresh),'exact compiled raw file inventory')
 for r in rows:
  need(r['file']=='/_astro/'+r['name'] and '/'not in r['name']and '..'not in r['name'],'exact flat emitted source chunk filename')
  raw=actual[r['name']];need(raw==fresh[r['name']]and (len(raw),SHA(raw))==(r['bytes'],r['sha256'])==expected[r['file']],'actual retained complete emitted bytes match fresh independent build')
  declared=[{k:v for k,v in q.items()if k not in ('bytes','sha256')}for q in sites if q['file']==r['file']]
  need(r['accepted']==declared and len([x for x in r['accepted']if x['phase']=='ray'])==1,'exact emitted accepted source site roster')
  q=next(x for x in r['accepted']if x['phase']=='ray');hits=[x for x in r['candidates']if x['line']==q['line']and x['column']==q['column']and x['call']==q['call']and x['recognized'] is q['recursive']and x['ownerArgument']==q['owners']]
  need(len(hits)==1 and hits[0]['parent']=='CallExpression'and hits[0]['functionBytes']==q['functionBytes']and hits[0]['functionSha256']==q['functionSha256'],'exact actual retained AST ray call and parent ownership diagnostic')
 return True
def retained_graph(root,fresh,build):
 paths=(ENTRY,'/_astro/client.BpK0GUeu.js','/_astro/preload-helper.BlTxHScW.js');expected={x:(build[x]['bytes'],build[x]['sha256'])for x in paths}
 def read_graph(r):
  d=pathlib.Path(r)/'graph-raw';rows=read(d/'manifest.json');need(rows=={x:list(v)for x,v in expected.items()},'exact finite independently built HTML/renderer/preload graph raw manifest')
  out={}
  for path in paths:
   b=(d/path.lstrip('/')).read_bytes();need((len(b),SHA(b))==expected[path],'actual exact emitted graph parent raw '+path);out[path]=b
  return out
 need(read_graph(root)==read_graph(fresh),'capture and independent fresh graph parent raw bytes exact')
 return True
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';rows=read(a/'manifest.json')
 def files(p):
  need(all(x.is_file()and not x.is_symlink()for x in p.iterdir()),'exact ordinary retained compiled evidence files')
  return {x.name:x.read_bytes()for x in p.iterdir()if x.name!='manifest.json'}
 return compiled_check(rows,read(b/'manifest.json'),files(a),files(b),sites)
def verify(root,case,revision,fresh=None):
 root=pathlib.Path(root);b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native capture status '+case)
 expected=read(root/'expected24.json');other=read(root/'expected22.json');need(equal_numeric(expected,other),'independent dual runtime expected geometry/canonical fixtures');need(expected['source']['three']=='182'and expected['source']['modelBytes']==36728,'pinned three and source model')
 captured=read(root/'built-index.json');sites=read(root/'scan.json');build=read(pathlib.Path(fresh)/'built-index.json')if fresh else captured
 need(fresh is not None and sites==read(pathlib.Path(fresh)/'scan.json')and captured==build and (root/'expected24.json').read_bytes()==(pathlib.Path(fresh)/'expected24.json').read_bytes()and(root/'expected22.json').read_bytes()==(pathlib.Path(fresh)/'expected22.json').read_bytes(),'exact independently rebuilt production resource/AST/geometry receipts');need(len(sites)==5 and {x['kind']+'-'+x['phase']for x in sites}=={'desk-render','desk-ray','desk-write','documentary-render','documentary-ray'},'exact native render/ray and source write compiled sites')
 prior_receipt(root,pathlib.Path(fresh).parent);need(prior2_proof(root)==prior2_proof(pathlib.Path(fresh).parent),'each capture and independent aggregate preserve exact second immutable prior RED');need(prior3_proof(root)==prior3_proof(pathlib.Path(fresh).parent),'exact third immutable prior RED');need(prior4_proof(root)==prior4_proof(pathlib.Path(fresh).parent),'exact fourth immutable prior RED')
 compiled_receipt(root,fresh,sites);retained_graph(root,fresh,build)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(pathlib.Path(fresh)/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)],'exact independent lock-pinned actual minifier fixture syntax')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(pathlib.Path(fresh)/'source-pins.json') and len(sourcepins)==75,'exact candidate source pin roster retained');pins={x['path']:x for x in sourcepins}
 lineage=read(root/'lineage.json');need(lineage['base']=='297db965b87f77216791451dea6f39d837d3f4d6'and lineage['sourceTree']=='eafb4fc63fc5daa3f8e311bad91978121ff02ec9'and lineage['sourceCommit']=='917c3d3aba4c8baaae797a855e7c3bec4961f5de'and lineage['qa']==revision and lineage['priorQA']=='58aa11a7f64281930fe014bb681a839e31fbfd5b' and lineage['priorQA2']=='4431ca6b0913cd3a0d0d3c38097bcdd82a861e8a' and lineage['priorQA3']=='d5bc307ec7a04385268bb53eec24403fa23b390d' and lineage['priorQA4']=='c490d5d7fc57236e6bd81ff76b5329699673918a','exact reviewed source, preserved first natural QA RED, and native actual successor lineage');native=read(root/'first-natural-event.json');need(native['created']is True and native['forced']is False and native['deleted']is False and native['before']=='0'*40 and native['after']==revision and native['ref']=='refs/heads/equipment/qa-07-08-octo-fifth-917c3d','exact actual first natural event')
 for v in ('22','24'):need('# pass 47'in (root/('source'+v+'.tap')).read_text()and'# fail 0'in (root/('source'+v+'.tap')).read_text()and '11/11 checks passed'in (root/('original'+v+'.log')).read_text(),'exact dual source47 and original11')
 transport=read(b/'transport.json');count=transport_check(transport,build,sites,case,expected['matte'],pins)
 ss=read(b/'snapshots.json');snap={x['name']:x for x in ss};need(len(ss)==len(snap)>0,'unique actual source snapshots')
 for x in ss:
  verify_snap(x,case);ev=packet_evidence(x,transport)
  for id,d in x['graphics'].items():
   frames=[q for q in ev['frames']if q['id']==id and q['ordinal']<x['ordinal']]
   need(d.get('draws',0)==sum(q['kind']=='draw'for q in frames)and d.get('clears',0)==sum(q['kind']=='clear'for q in frames)and d.get('badDraws',0)==sum(q['kind']=='draw'and not q['valid']for q in frames),'exact source snapshot native draw-prefix receipt')
   if frames:need(all(q['context']==d['context']for q in frames),'same actual claimed renderer context identity')
  need(x['rawUnits']==units(x['raw'])and x['writes']<=len(ev['writes']) and x['writes']==sum(w['ordinal']<x['ordinal']for w in ev['writes']),'exact native snapshot UTF16 and source write prefix')
  if x['ledger']['authority']=='Exclusive writer':need(type(x['lease'])is int,'actual source active lease token')
  if x['ledger']['authority']=='Exclusive writer':need(len([q for q in x['locks']['held']if q['name']==KEY and q['mode']=='exclusive'])==1,'actual native exclusive lock receipt')
 gs=read(b/'geometry.json');need([q['id']for q in gs]==list(range(len(gs))),'actual unique geometry identities')
 accounted_writes=set();accounted_hits=set()
 for g in gs:geom_check(g,expected['geometry'])
 rays=read(b/'rays.json');actions=read(b/'actions.json')
 for q in rays:
  a,z=snap[q['before']],snap[q['after']];cam=q['camera'];g=gs[q['geometry']];need(g['kind']==q['kind']and g['page']==a['page']and g['frame']==a['frame']and g['loader']==a['loader']and g['scene']==cam['scene'],'native scene geometry same source page and document')
  camera_check(cam,q['kind']);h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'independent reciprocal actual ray geometry')
  owner=expected['geometry'][q['kind']][h['mesh']]['owner'];need(owner==q['action'],'exact nearest source owner, not action name guess')
  id=cam['rendererCanvas'];ev=between(a,z,transport);downs=ptr(ev,q['pointer'],id,*q['point'],'pointerdown',cam);ups=ptr(ev,q['pointer'],id,*q['point'],'pointerup',cam)
  need(len(downs)==len(ups)==1 and downs[0]['pointerId']==ups[0]['pointerId']and downs[0]['context']==ups[0]['context']and downs[0]['ordinal']<ups[0]['ordinal'],'exact current native primary source gesture')
  doc=packet_evidence(a,transport);hits=[x for x in doc['nativeHits']if a['ordinal']<x['ordinal']<z['ordinal']];need(len(hits)==1,'one actual source native Three ray callback in gesture');native=hits[0];actual=native['hit'];o,v=ray(cam,*q['point']);need(native['eventToken']==ups[0]['eventToken']and native['eventOrdinal']==ups[0]['ordinal']and native['ordinal']>ups[0]['ordinal']and native['kind']==q['kind']and native['canvas']==id and native['context']==ups[0]['context']and native['raw']==a['raw']and native['rawUnits']==units(a['raw'])and native['writes']==a['writes']and all(equal_numeric(native['camera'][k],cam[k])for k in ('scene','camera','matrix','projection','inverse','rect','backing','zoom','pixelRatio'))and equal_numeric(native['origin'],o,1e-8)and equal_numeric(native['direction'],v,1e-8),'actual native current source Three ray identity and independent projection')
  need(actual and (actual['uuid'],actual['name'],actual['primitive'],actual['owner'])==(h['uuid'],h['name'],h['primitive'],owner)and equal_numeric(actual['distance'],h['distance'],1e-7)and equal_numeric(actual['world'],h['world'],1e-7),'actual native closest primitive and owner agree with independent CPU ray');accounted_hits.add((a['page'],a['loader'],native['ordinal']))
  if q['kind']=='desk':
   s=state(a['raw'])
   if owner:
    s[owner[0]]=owner[1];s['revision']+=1;need(z['raw']==canonical(s)and z['writes']==a['writes']+1,'one actual typed desk revision');w=doc['writes'][a['writes']];need(native['ordinal']<w['ordinal']<z['ordinal']and w['before']==a['raw']and w['after']==z['raw']and w['lease']==native['lease']==a['lease'],'one source-owned write after exact native ray');accounted_writes.add((a['page'],a['loader'],a['writes']))
   else:need(z['raw']==a['raw']and z['writes']==a['writes'],'passive desk')
  else:
   need(a['raw']==z['raw']and a['writes']==z['writes'],'documentary never writes record ledger')
   if owner=='cycle':need(z['documentary']['shape']==['octagon','square','disk'][(['octagon','square','disk'].index(a['documentary']['shape'])+1)%3] and z['documentary']['overlay']==a['documentary']['overlay'],'actual cycle only')
   elif owner=='overlay':need(z['documentary']['overlay']!=a['documentary']['overlay']and z['documentary']['shape']==a['documentary']['shape'],'actual overlay only')
   else:need(z['documentary']['shape']==a['documentary']['shape']and z['documentary']['overlay']==a['documentary']['overlay'],'passive documentary')
 for q in actions:
  k=q['kind']
  if k in ('drag','touchCancel','focus'):
   a,z=snap[q['before']],snap[q['after']];need(a['raw']==z['raw']and a['writes']==z['writes'],'native nonaction cannot write')
   g=gs[q['geometry']];cam=q['camera'];camera_check(cam,'desk');h=nearest(cam,g,*q['point']);need(h and equal_numeric(h,q['hit']),'exact nonaction source ray');e=between(a,z,transport);t=q.get('pointer','touch'if k=='touchCancel'else'mouse');dn=ptr(e,t,DESK,*q['point'],'pointerdown',cam);need(len(dn)==1,'actual nonaction native down')
   if k=='drag':
    mv=[x for x in e if x['type']=='pointermove'and x['id']==DESK and x['trusted']and x.get('pointerId')==dn[0]['pointerId']and x.get('buttons')==1];need(len(mv)>=5 and math.hypot(mv[-1]['x']-dn[0]['x'],mv[-1]['y']-dn[0]['y'])>5 and q['afterCamera']['matrix']!=cam['matrix'],'actual held native drag and camera movement')
   elif k=='touchCancel':need(any(x['type']=='pointercancel'and x['trusted']and x.get('pointerId')==dn[0]['pointerId']and x.get('pointerType')=='touch'for x in e),'genuine native touchcancel')
   else:
    up=ptr(e,t,DESK,*q['point'],'pointerup',cam);need(len(up)==1 and up[0]['pointerId']==dn[0]['pointerId'],'actual same-owner postdeparture matching release')
    departure=[x for x in e if dn[0]['ordinal']<x['ordinal']<up[0]['ordinal'] and x['trusted']and ((x['type']=='blur'and x['targetWindow']and not x['targetDocument'])or(x['type']=='visibilitychange'and x['targetDocument']and not x['targetWindow']and x['hidden']))]
    mid=snap[q['departed']];need(departure and all(equal_numeric(q['afterCamera'][k],cam[k])for k in ('scene','camera','matrix','projection','inverse','rect','backing','zoom'))and mid['ordinal']>departure[0]['ordinal']and mid['raw']==a['raw']==z['raw']and mid['writes']==a['writes']==z['writes']and a['lease']==mid['lease']==z['lease']and a['locks']['held']==mid['locks']['held']==z['locks']['held'],'genuine isolated native focus departure and stable source projection/raw/lease')
    focus_intervening(e,dn[0],up[0],departure[0],q['hover'])
   need(not any(a['ordinal']<h['ordinal']<z['ordinal']for h in packet_evidence(a,transport)['nativeHits']),'no actual source ray callback during native cancelled gesture')
  elif k=='gl':
   a,h,z=(snap[q[x]]for x in ('before','held','after'));heldaction=snap[q['heldAction']];id=q['canvas'];need(a['raw']==h['raw']==heldaction['raw']==z['raw']and a['writes']==h['writes']==heldaction['writes']==z['writes']and h['graphics'][id]['lost']is True and heldaction['graphics'][id]['lost']is True and z['graphics'][id]['lost']is False and a['graphics'][id]['context']==h['graphics'][id]['context']==z['graphics'][id]['context'],'actual native context and preserved bytes')
   e=between(a,z,transport);loss,res=gl_event_pair(e,id,a['graphics'][id]['context'],h['ordinal'])
   iv=[x for x in packet_evidence(a,transport)['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeGL'and x['id']==id];need([x['action']for x in iv]==['lose','restore']and type(iv[0]['extensionToken'])is int and iv[0]['extensionToken']==iv[1]['extensionToken']and all(x['context']==a['graphics'][id]['context']and x['currentCanvas']is True and (x['nativeContextSame']is True or q['pendingAsset']and x['bound']is False and x['nativeContextSame']is None)and x['raw']==a['raw']and x['units']==units(a['raw'])and x['writes']==a['writes']and x['draws']==h['graphics'][id]['draws']for x in iv),'exact single native extension loss and restore invocation on same owner/raw/draw custody')
   need(iv[0]['before']is False and iv[0]['after']is True and iv[1]['before']is True and iv[0]['ordinal']<loss[0]['ordinal']<loss[1]['ordinal']<=h['ordinal']<=heldaction['ordinal']<iv[1]['ordinal']<res[0]['ordinal']<res[1]['ordinal']<=z['ordinal']and iv[0]['time']<=loss[0]['time']<=loss[1]['time']<iv[1]['time']<=res[0]['time']<=res[1]['time'],'exact actual GL invocation/event/held/restore chronology')
   need(not any(x['id']==id and iv[0]['ordinal']<x['ordinal']<res[1]['ordinal']for x in packet_evidence(a,transport)['frames']),'no actual native default framebuffer clear or draw during held GL interval')
   need(h['graphics'][id]['draws']==a['graphics'][id]['draws']==heldaction['graphics'][id]['draws'],'no real native draw during held attempted action')
   if id==DESK:need(heldaction['ledger']['controls']is True and heldaction['ledger']['authority']=='Read only'and z['ledger']['authority']=='Exclusive writer'and a['lease']==heldaction['lease']==z['lease']and a['locks']['held']==heldaction['locks']['held']==z['locks']['held'],'actual disabled held source action and exact writer restored')
   else:need(heldaction['documentary']['ready']is None and heldaction['documentary']['shape']!=h['documentary']['shape'],'actual separate shape arithmetic works while native documentary draw held')
   if q['pendingAsset']:need(z['documentary']['ready']is None and z['graphics'][id]['draws']==0 and not a['glbTiming']and not z['glbTiming']and snap['delayed-ready']['glbTiming'][0]['responseEnd']>res[-1]['time'],'actual GLTF response delayed until genuine restore')
   else:need(z['graphics'][id]['draws']>h['graphics'][id]['draws']and z['graphics'][id]['clears']>h['graphics'][id]['clears'],'actual restored native clear and draw')
  elif k=='viewport':
   a,z=snap[q['before']],snap[q['after']];e=packet_evidence(a,transport);packet_evidence(z,transport);viewport_custody(a,z,e);iv=[x for x in e['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout'];need(len(iv)==1 and iv[0]['canvas']==q['canvas'] and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in e['events']),'native trusted layout change before source theme handler')
   id=q['canvas'];need(id in (DOC,DESK),'exact source viewport canvas domain');iv=iv[0];arms=[x for x in e['interventions']if x['kind']=='armLayout'and x['ordinal']==iv['armOrdinal']];evt=[x for x in e['events']if x['eventToken']==iv['eventToken']and x['stage']=='early'];need(len(arms)==len(evt)==1 and a['ordinal']<arms[0]['ordinal']<evt[0]['ordinal']<iv['ordinal']<z['ordinal']and arms[0]['css']==iv['css']and evt[0]['tag']=='BUTTON'and evt[0]['id']=='themeToggle'and evt[0]['currentWindow']and evt[0]['phase']==1 and iv['theme']==a['theme']and z['theme']!=a['theme']and iv['raw']==a['raw']==z['raw']and iv['writes']==a['writes']==z['writes'],'exact armed trusted source layout event and unchanged raw custody')
   for k in ('width','height'):need(iv['before'][k]==a['graphics'][id]['rect'][k]and iv['after'][k]==z['graphics'][id]['rect'][k],'actual intervening native canvas CSS dimension receipt')
   ops=[x for x in e['frames']if x['id']==id and iv['ordinal']<x['ordinal']<z['ordinal']]
   need(z['graphics'][id]['preserveBackdrop']is True and a['graphics'][id]['context']==z['graphics'][id]['context']and a['graphics'][id]['badDraws']==z['graphics'][id]['badDraws']==0,'actual current same native preserved source renderer and zero bad draw')
   if q['name'] in ('collapsed','subpixel'):
    if q['name']=='collapsed':need(iv['css']=={'display':'none'}and iv['after']['width']==iv['after']['height']==0,'native full collapsed source rect')
    else:need(iv['css']=={'width':'.4px','height':'.4px'}and all(0<iv['after'][k]<1 for k in ('width','height')),'native positive subpixel zero backing layout')
    need((id!=DOC or z['documentary']['ready']is None)and z['graphics'][id]['draws']==a['graphics'][id]['draws']and z['graphics'][id]['clears']==a['graphics'][id]['clears']and not ops,'native published wrapper cannot clear/draw invalid source canvas')
   else:
    width=242.8 if q['name']=='fractional'else 242.4;need(abs(iv['after']['width']-width)<=1/64 and iv['after']['height']==300 and (id!=DOC or z['documentary']['ready']=='true')and z['graphics'][id]['backing']==[242,300]and any(x['kind']=='clear'for x in ops)and any(x['kind']=='draw'for x in ops)and all(x['valid']and x['actual']==[242,300]for x in ops),'exact actual fractional positive native source clear/draw and backing')
    c=q['camera'];kind='documentary'if id==DOC else'desk';latest_viewport_camera(c,z,e,id,iv['ordinal'])
    if id==DESK:
     for X in(-.49,.49):
      for Y in(0,.089):
       for Z in(-.35,.35):
        v=project(c,[X,Y,Z]);box=c['rect'];need(v is not None and abs(2*(v[0]-box['x'])/box['width']-1)<=.90000001 and abs(1-2*(v[1]-box['y'])/box['height'])<=.90000001,'actual positive desk source viewport fitted full geometry')

  elif k=='chooserCancel':
   a,z=snap[q['before']],snap[q['after']];need(a['raw']==z['raw']and a['writes']==z['writes']and any(x['type']=='cancel'and x['trusted']and x['id']=='macs-ledger-file'and x['tag']=='INPUT'and x['fileCurrent']is True and x['fileType']=='file'and x['currentWindow']and x['phase']==1 and not x.get('files')for x in between(a,z,transport))and not any(a['ordinal']<x['ordinal']<z['ordinal']for x in packet_evidence(a,transport)['fileReads']),'native chooser cancellation event')
  elif k=='consent':
   a,z=snap[q['before']],snap[q['after']];need(a['ledger']['modal']and not z['ledger']['modal']and z['writes']==a['writes']+1,'native explicit consent');w=packet_evidence(a,transport)['writes'][a['writes']];need(a['ordinal']<w['ordinal']<z['ordinal']and w['before']==a['raw']and w['after']==z['raw']and w['lease']==a['lease']==z['lease'],'exact single actual affirmative source write');accounted_writes.add((a['page'],a['loader'],a['writes']))
   need(any(x['type']=='click'and x['trusted']and x['id']=='macs-ledger-accept'for x in between(a,z,transport)),'native affirmative consent action');imported=state((b/q['input']).read_text());imported['revision']=state(a['raw'])['revision']+1;need(z['raw']==canonical(imported),'exact actual import preserves offered fields with next source revision')
  elif k=='authority':
   a,z=snap[q['before']],snap[q['after']];need(a['raw']==z['raw']and a['writes']==z['writes']and z['ledger']['claim']and z['ledger']['authority']=='Read only'and snap[q['peer']]['ledger']['authority']=='Exclusive writer','native exclusive successor')
   prior=[x for x in a['locks']['held']if x['name']==KEY];successor=[x for x in snap[q['peer']]['locks']['held']if x['name']==KEY];need(len(prior)==len(successor)==1 and prior[0]['clientId']!=successor[0]['clientId'],'actual distinct exclusive native lock successor')
   e=between(a,z,transport);storage=[x for x in e if x['type']=='storage'and x['trusted']and x.get('storageLocal')and x.get('key')==KEY];need(len(storage)==2 and storage[0]['oldValue']==a['raw']and storage[0]['newValue']==storage[1]['oldValue']and storage[1]['newValue']==a['raw']and storage[0]['ordinal']<storage[1]['ordinal'],'actual exact same-owner native B-to-A storage events')
   lease=packet_evidence(a,transport);need(any(x['token']==a['lease']and x['stage']=='callback-settled' and x['ordinal']>storage[0]['ordinal']for x in lease['leaseEvents'])and any(x['token']==a['lease']and x['stage']=='request-complete'for x in lease['leaseEvents'])and z['lease']is None,'actual retired native writer callback release and completed request')
  elif k=='lifecycle':
   a,z,peer=(snap[q[x]]for x in ('before','after','peer'));p=next(p for p in transport if p['id']==a['page']);hits=[x for x in p['pagehide']if x['early']['url']==a['url'] and x['early']['ordinal']>a['ordinal']];need(len(hits)==1,'actual same document pagehide witness')
   e,l=hits[0]['early'],hits[0]['late'];need(e['eventToken']==l['eventToken']and e['trusted']and l['trusted']and e['url']==l['url']==a['url']and e['currentWindow']and l['currentWindow']and e['targetWindow']!=e['targetDocument']and l['targetWindow']==e['targetWindow']and l['targetDocument']==e['targetDocument']and e['ordinal']<l['ordinal']and e['raw']==l['raw']==a['raw']and e['writes']==l['writes']==a['writes'],'genuine early/late source pagehide conservation')
   need(l['authority']=='Read only'and peer['ledger']['authority']=='Exclusive writer'and z['ledger']['authority']=='Read only'and z['raw']==peer['raw']and e['documentToken']==l['documentToken']==a['documentToken']and a['rawUnits']==e['rawUnits']==l['rawUnits'],'actual successor and returned custody')
   old=[x for x in a['locks']['held']if x['name']==KEY];new=[x for x in peer['locks']['held']if x['name']==KEY];need(len(old)==len(new)==1 and old[0]['clientId']!=new[0]['clientId']and z['locks']['held']==peer['locks']['held']and a['executionContext']in p['destroyedContexts'],'actual old default context retired and distinct native lock successor')
   released=[x for x in p['leaseConsole']if x['documentToken']==a['documentToken']and x['token']==a['lease']and x['stage'] in ('callback-settled','request-complete')];need(released and all(x['ordinal']>e['ordinal']and x['raw']==a['raw']and x['writes']==a['writes']for x in released),'actual pagehide source lease release console receipt')
  elif k=='part':
   p=next(x for x in expected['parts']if x['id']==q['id']);a=snap[q['snapshot']];need(a['documentary']['part']==p['id']and a['documentary']['partInfo']==p['label']+' · '+p['note'],'exact actual named original part label');camera_check(q['camera'],'documentary');positions={'whole':[.30,.43,.90],'front':[-.063,.30,.60],'side':[-.70,.37,-.21],'top':[.22,.55,.48],'chart':[.355,.23,.414]};need(equal_numeric(q['camera']['position'],positions[p['view']]),'exact named original part preset camera')
  elif k=='visualCam':camera_check(q['camera'],q['camera']['kind']);need(gs[q['geometry']]['scene']==q['camera']['scene'],'same actual model geometry')
  else:raise AssertionError('unknown action '+k)
 verify_custody(transport,snap,accounted_writes,accounted_hits,sites,case)
 files=read(b/'files.json');downloads=read(b/'downloads.json')
 accounted_files=set();accounted_blobs=set()
 for f in files:
  raw=(b/f['file']).read_bytes();need((len(raw),SHA(raw))==(f['bytes'],f['sha256'])and f['actualChooser'],'exact native input file bytes')
  a,z=snap[f['before']],snap[f['after']];ev=between(a,z,transport)
  selected=[];need(pathlib.Path(f['sourcePath']).name==f['name'],'exact source native file path basename')
  for t in ('input','change'):
   hits=[x for x in ev if x['trusted']and x['id']=='macs-ledger-file'and x['tag']=='INPUT'and x['fileCurrent']is True and x['fileType']=='file'and x['currentWindow']and x['phase']==1 and x['type']==t and len(x.get('files',[]))==1 and x['files'][0]['name']==f['name']and x['files'][0]['size']==f['bytes']and abs(x['files'][0]['lastModified']-f['mtimeNs']//1000000)<=1];need(len(hits)==1,'exact native file input/change current owner, filename, bytes and timestamp');selected.append(hits[0])
  need(selected[0]['ordinal']<selected[1]['ordinal']and selected[0]['eventToken']!=selected[1]['eventToken']and selected[0]['files'][0]==selected[1]['files'][0],'same actual native selected File object across input/change')
  token=selected[1]['files'][0]['token'];reads=[x for x in packet_evidence(a,transport)['fileReads']if selected[1]['ordinal']<x['ordinal']<z['ordinal']and x['token']==token];need(len(reads)==1,'one actual current File.arrayBuffer native read');q=reads[0];need(q['name']==f['name']and q['size']==len(raw)and q['lastModified']==selected[1]['files'][0]['lastModified']and q['ordinal']<q['doneOrdinal']<z['ordinal']and base64.b64decode(q['base64'],validate=True)==raw and q['raw']==q['afterRaw']==a['raw']and q['rawUnits']==units(a['raw'])and q['writes']==q['afterWrites']==a['writes'],'exact actual native File bytes and no write during read');accounted_files.add((a['page'],a['loader'],q['ordinal']))
  need(a['raw']==z['raw']and a['writes']==z['writes'],'file selection cannot write before consent')
 for f in downloads:
  raw=(b/f['file']).read_bytes();need((len(raw),SHA(raw))==(f['bytes'],f['sha256']),'actual native download bytes')
  a,z=snap[f['before']],snap[f['after']];need(a['raw']==z['raw']and a['writes']==z['writes'],'export no ledger change');blobs=[x for x in packet_evidence(a,transport)['blobs']if a['ordinal']<x['ordinal']<z['ordinal']and x['url']==f['url']];need(len(blobs)==1 and blobs[0]['size']==len(raw)and base64.b64decode(blobs[0]['base64'],validate=True)==raw and blobs[0]['documentToken']==a['documentToken']and blobs[0]['raw']==a['raw']and blobs[0]['rawUnits']==units(a['raw'])and blobs[0]['writes']==a['writes']and any(x['type']=='click'and x['trusted']and x['id']==f['selector'].lstrip('#')and x['ordinal']<blobs[0]['ordinal']for x in between(a,z,transport)),'actual native Blob URL/bytes/current source action custody');accounted_blobs.add((a['page'],a['loader'],blobs[0]['ordinal']))
  if f['selector']=='#macs-ledger-save':need(raw.decode()==(a['raw']or canonical(state(None)))and f['suggested']=='octo-fictional-records-'+str(state(a['raw'])['revision'])+'.json','exact canonical state download')
  elif f['selector']=='#macs-ledger-report':need(raw.decode()==json.dumps(report(state(a['raw'])),ensure_ascii=False,indent=2)+'\n'and f['suggested']=='octo-fictional-report-'+str(state(a['raw'])['revision'])+'.json','exact independent report download')
  else:need(f['selector']=='#json'and f['suggested']=='octo-detached-shape.json'and any(equal_numeric(json.loads(raw),x)for x in expected['shapes']),'actual inert shape export')
 need(accounted_files=={(p['id'],d['frame']['loaderId'],x['ordinal'])for p in transport for d in p['documents']for x in d['evidence']['fileReads']}and accounted_blobs=={(p['id'],d['frame']['loaderId'],x['ordinal'])for p in transport for d in p['documents']for x in d['evidence']['blobs']},'no extra unbound native file read or Blob export')
 images=read(b/'images.json');layout=read(b/'layout.json');image_checks(b,images,case,snap,transport,gs,expected['geometry']);vr.layout_checks(layout,case)
 for row in layout:vr.census_bracket(row,snap)
 raynames={x['name']for x in rays};ak=Counter(x['kind']for x in actions)
 if case=='normal':need(raynames=={'doc-cycle','doc-overlay','doc-passive','desk-passive',*['desk-group-'+x for x in 'ABCDEFGH'],*['desk-fixture-'+x for x in ('complete','gaps','none')],*['desk-view-'+x for x in ('all','reported','bounds')]}and len(downloads)==3 and {x['id']for x in actions if x['kind']=='part'}=={x['id']for x in expected['parts']}and snap['label-hidden']['documentary']['label']=='false','complete 14 named desk actions, original keys and source part labels')
 elif case=='pointer':need(raynames=={*['pointer-desk-'+x for x in ('mouse','pen','touch')],*['pointer-doc-'+x for x in ('mouse','pen','touch')],'touch-recovery'}and ak=={'drag':1,'touchCancel':1},'complete native typed pointer roster')
 elif case=='focus':
  controls=read(b/'focus-controls.json');need(ak=={'focus':3}and len(controls)==9 and len(rays)==3,'complete native focus departure/recovery roster')
  for i,t in enumerate(('mouse','pen','touch')):
   a,bf,z=controls[3*i:3*i+3];need([x['stage']for x in (a,bf,z)]==[t+'-armed',t+'-departed',t+'-returned']and [x['target']for x in (a,bf,z)]==['source','peer','source']and a['targetId']==z['targetId']!=bf['targetId']and all(x['window']==x['focused']and x['window'].isdigit()and x['nativeTitle']for x in (a,bf,z))and a['source']['focused']and z['source']['focused']and bf['peer']['focused']and (bf['source']['hidden']or not bf['source']['focused']),'actual native X11 target activation and Chrome source return evidence')
  driver=read(root/'focus-driver.json');need(driver['originalSHA256']=='71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28'and driver['patchedSHA256']=='13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd','exact focus-only driver')
 elif case=='authority':need(ak=={'authority':1}and raynames=={'writer-group','exclusive-successor'},'complete authority')
 elif case=='consent':
  need(ak=={'chooserCancel':1,'consent':1}and len(files)==5 and len(downloads)==2 and snap['import-reload']['raw']==snap['valid-accepted']['raw'],'complete consent and reload')
  a,z=snap['valid-cancel.json:after'],snap['dialog-rejected'];need(a['ledger']['modal']and not z['ledger']['modal']and a['raw']==z['raw']and a['writes']==z['writes']and any(x['trusted']and x['id']=='macs-ledger-reject'and x['type']=='click'for x in between(a,z,transport)),'actual native dialog rejection')
  for name in ('bad-utf8.json','bad-bom.json','bad-report.json'):
   a,z=snap[name+':before'],snap[name+':after'];need(not z['ledger']['modal']and 'Import refused:'in z['ledger']['status']and a['raw']==z['raw']and a['writes']==z['writes'],'actual invalid exact file refused')
 elif case=='gl':need(ak=={'gl':3}and {x['name']for x in actions}=={'delayed-documentary','ledger-live','documentary-live'},'complete native GL cases')
 elif case=='lifecycle':need(ak=={'lifecycle':1}and raynames=={'lifecycle-write','lifecycle-successor'},'complete lifecycle')
 elif case=='integrity':
  a,z=snap['corrupt-start'],snap['integrity-recovered'];need(a['raw']=='wrong\x00\ud800\n'and a['writes']==z['writes']==0 and len(downloads)==1 and any(x['type']=='storage'and x['trusted']and x.get('storageLocal')and x.get('key')==KEY and x.get('oldValue')==a['raw']and x.get('newValue')==z['raw']for x in between(a,z,transport)),'exact lossless corrupted raw and actual trusted peer recovery')
 elif case=='viewport':
  need(ak=={'viewport':10}and {(x['canvas'],x['name'])for x in actions}=={(id,k)for id in(DOC,DESK)for k in('collapsed','positive','fractional','subpixel','recovered')},'complete both actual source canvas viewport sequences')
  for id in(DOC,DESK):
   a,z=snap['viewport-'+id+'-initial'],snap['viewport-'+id+'-return'];e=packet_evidence(a,transport);packet_evidence(z,transport);viewport_custody(a,z,e);clear=[x for x in e['interventions']if x['kind']=='clearLayout'and x['id']==id and a['ordinal']<x['ordinal']<z['ordinal']]
   need(len(clear)==1 and (id!=DOC or z['documentary']['ready']=='true')and z['theme']==a['theme']and z['raw']==a['raw']and z['writes']==a['writes']and all(z['graphics'][id]['rect'][k]==a['graphics'][id]['rect'][k]for k in ('width','height'))and z['graphics'][id]['backing']==a['graphics'][id]['backing']and z['graphics'][id]['badDraws']==0,'exact actual original layout restored and valid redraw')
   ops=[x for x in e['frames']if x['id']==id and clear[0]['ordinal']<x['ordinal']<z['ordinal']];need(any(x['kind']=='clear'for x in ops)and any(x['kind']=='draw'for x in ops)and all(x['valid']is True and x['context']==z['graphics'][id]['context']and x['actual']==z['graphics'][id]['backing']and x['rect']['width']==z['graphics'][id]['rect']['width']and x['rect']['height']==z['graphics'][id]['rect']['height']for x in ops),'actual new valid clear/draw after restoring source layout')

 else:
  roles=read(b/'roles.json');need(len(layout)==2 and ak=={'visualCam':8}and len(roles)==12 and len([r for r in images if r['kind']=='chart'])==2 and len([r for r in images if r['kind']=='webgl'])==8 and len([r for r in images if r['kind']=='table'])>=12 and len([r for r in images if r['kind']=='file'])==2 and len([r for r in images if r['kind']=='photo'])==4,'complete light/dark native visual/layout/tile roster')
  vr.role_roster(roles,images,layout,snap)
  for theme in ('light','dark'):
   for i in range(2):
    table=[x for x in images if x['kind']=='table' and x['name'].startswith(theme+'-table-'+str(i)+'-')];need(table,'actual native table tile roster');d=table[0]['dimensions'];offsets=sorted(set([0,math.floor(max(0,d['scroll'][0]-d['client'][0])/2),max(0,d['scroll'][0]-d['client'][0])]));rows=sorted(set([0,d['rows']//2,d['rows']-1]));need({(x['row'],x['offset'])for x in table}=={(row,offset)for row in rows for offset in offsets}and len(table)==len(rows)*len(offsets)and all(x['dimensions']==d for x in table),'complete exact native tile grid')
 return dict(case=case,requests=count,snapshots=len(ss),geometry=len(gs),rays=len(rays),actions=len(actions),images=len(images),files=len(files),downloads=len(downloads),glyphs=sum(len(x['detail'].get('members',[]))for x in images if x['kind']=='role'))
def inventory(root):
 d=read(root/'artifact-inventory.json');actual={p.relative_to(root).as_posix():{'bytes':p.stat().st_size,'sha256':SHA(p.read_bytes())}for p in root.rglob('*')if p.is_file()and p.name!='artifact-inventory.json'};need(actual==d['files'],'exact retained archive member identity');return d['runner']
def selftest():
 import copy
 positive=negative=0
 def pos(q,m):
  nonlocal positive
  need(q,m);positive+=1
 def neg(fn,m):
  nonlocal negative
  try:fn()
  except (AssertionError,ValueError,TypeError,KeyError,IndexError):negative+=1;return
  raise AssertionError('accepted adversary '+m)
 a=state(None);r=report(a);pos(r['all']['declared']==32 and r['all']['missing']==0,'independent complete ledger');pos(report(dict(a,fixture='none'))['all']['missing']==32,'independent empty ledger')
 for s in ['{}',canonical(dict(a,revision=True)),canonical(dict(a,fixture='other')),canonical(a)+'\\n']:neg(lambda s=s:state(s),'canonical')
 neg(lambda:verify_snap({'url':'http://127.0.0.1:9'+ROUTE,'raw':'not even canonical','rawUnits':units('not even canonical'),'ledger':{'fixture':None},'documentary':{},'refs':[]},'normal'),'reviewer malformed raw/fixture null bypass')
 rect={'x':10,'y':20,'width':242.8,'height':300,'right':252.8,'bottom':320};matte={'light':[.9,.8,.7,1]};op=dict(ordinal=1,id=DOC,context=1,kind='draw',method='drawElements',frame=0,rect=rect,ratio=1,expected=[242,300],actual=[242,300],nativeLost=False,valid=True,color=matte['light'],viewport=[0,0,243,300],theme='light',sourceBound=True,currentCanvas=True,stack='Error\n    at sourceDraw (http://127.0.0.1:9/_astro/actual.js:1:1)');ev=dict(frames=[op],stats={DOC:dict(clears=0,draws=1,badDraws=0,frame=0,operations=1)});pos(frame_check(ev,matte)[DOC]['draws']==1,'exact fractional CSS floor backing and rounded native r182 viewport')
 pos(native_gpu_stack(op['stack'],'http://127.0.0.1:9',{'/_astro/actual.js'}),'actual native syntactically valid and admitted source-generated stack')
 for v in ('','foreign text','Error\njust a string /_astro/actual.js:1:1','Error\n    at nonsense (/_astro/actual.js:1:1)','Error\n    at sourceDraw (https://foreign.invalid/_astro/actual.js:1:1)','Error\n    at sourceDraw (http://127.0.0.1:9/_astro/actual.js:0:1)','Error\n    at sourceDraw (http://127.0.0.1:9/_astro/unadmitted.js:1:1)','Error\n    at sourceDraw (http://127.0.0.1:8/_astro/actual.js:1:1)','Error\n    at sourceDraw (http://127.0.0.1:9/_astro/actual.js:1:1) forged suffix'):
  neg(lambda v=v:native_gpu_stack(v,'http://127.0.0.1:9',{'/_astro/actual.js'}),'unusable, forged or foreign generated stack '+v)
 for v in ('','arbitrary non-native text'):
  bad=copy.deepcopy(ev);bad['frames'][0]['stack']=v;neg(lambda bad=bad:frame_check(bad,matte),'complete frame check rejects unusable stack')
 for field,value in [('actual',[600,400]),('expected',[243,300]),('viewport',[0,0,242,300]),('nativeLost',True),('valid',False),('color',[0,0,0,1]),('context',None),('frame',4),('sourceBound',False),('currentCanvas',False)]:
  q=copy.deepcopy(ev);q['frames'][0][field]=value;neg(lambda q=q:frame_check(q,matte),'GPU '+field)
 # Positive CSS alone cannot admit a floor-zero native backing or viewport.
 for ww,hh in ((.25,.25),(.25,300),(242.8,.25)):
  q=copy.deepcopy(ev);x=q['frames'][0];x.update(rect=dict(rect,width=ww,height=hh,right=10+ww,bottom=20+hh),expected=[math.floor(ww),math.floor(hh)],actual=[math.floor(ww),math.floor(hh)],viewport=[0,0,math.floor(ww+.5),math.floor(hh+.5)])
  neg(lambda q=q:frame_check(q,matte),'reviewer positive subpixel CSS zero backing draw')
 q=copy.deepcopy(ev);q['frames'][0].update(kind='clear',method='clear',frame=1,sourceBound=False,actual=[0,0],expected=[0,0],valid=False,rect=dict(rect,width=.25,height=.25,right=10.25,bottom=20.25));q['stats'][DOC].update(clears=1,draws=0,frame=1)
 neg(lambda:frame_check(q,matte),'reviewer zero backing constructor clear')
 q=copy.deepcopy(ev);q['stats'][DOC]['draws']=0;neg(lambda:frame_check(q,matte),'GPU forged counter')
 q=copy.deepcopy(ev);q['frames'].append(dict(q['frames'][0],ordinal=2,context=9));q['stats'][DOC]['draws']=2;q['stats'][DOC]['operations']=2;neg(lambda:frame_check(q,matte),'GPU substituted context')
 q=copy.deepcopy(ev);q['frames'].append(q['frames'][0]);neg(lambda:frame_check(q,matte),'GPU duplicate ordinal')
 clear=dict(op,kind='clear',method='clear',frame=1,sourceBound=False,actual=[300,150],valid=False,stack='Error\n    at http://127.0.0.1:9/_astro/three.js:1:22');setup=dict(frames=[clear],stats={DOC:dict(clears=1,draws=0,badDraws=0,frame=1,operations=1)});pos(frame_check(setup,matte)[DOC]['clears']==1,'positive native setup clear distinct from admitted draw')
 for fields in ({'nativeLost':True},{'rect':dict(rect,width=0,height=0,right=10,bottom=20),'expected':[0,0]},{'sourceBound':True},{'currentCanvas':False}):
  q=copy.deepcopy(setup);q['frames'][0].update(fields);neg(lambda q=q:frame_check(q,matte),'reviewer invalid lost/zero/current render clear')
 f=1/math.tan(math.radians(39)/2);aspect=242.8/300;n=.001;far=4;C=-(far+n)/(far-n);E=-2*far*n/(far-n);cam=dict(kind='documentary',rendererCanvas=DOC,nativeLost=False,rect=rect,backing=[242,300],pixelRatio=1,aspect=aspect,fov=39,zoom=1,projection=[f/aspect,0,0,0,0,f,0,0,0,0,C,-1,0,0,E,0],inverse=[aspect/f,0,0,0,0,1/f,0,0,0,0,0,1/E,0,0,-1,C/E],matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1],position=[0,0,1],scene='scene',camera='camera')
 pos(camera_check(cam,'documentary'),'actual source reciprocal perspective modeled contract')
 for field,value in [('backing',[243,300]),('aspect',1),('zoom',2),('position',[0,0,2]),('nativeLost',True),('rendererCanvas',DESK),('inverse',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),('matrix',[-1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1])]:
  q=copy.deepcopy(cam);q[field]=value;neg(lambda q=q:camera_check(q,'documentary'),'camera '+field)
 # Positive viewport evidence must belong to latest real source draw,
 # not a stale clear/draw or forged native bind/context/lease relationship.
 vcam=dict(cam,documentToken='doc',theme='light',context=1,renderOrdinal=7)
 before=dict(page=0,frame='frame',loader='loader',executionContext=4,documentToken='doc',ordinal=3,ledger={'authority':'Exclusive writer'},lease=1,raw=None,writes=0,locks={'held':[{'name':KEY,'mode':'exclusive','clientId':'client'}]})
 after=dict(before,ordinal=8,theme='light',graphics={DOC:dict(context=1,rect=rect,backing=[242,300])})
 proof=dict(bindEvents=[dict(kind='documentary',canvas=DOC,currentCanvas=True,ordinal=1,documentToken='doc',scene=cam['scene'],camera=cam['camera'],context=1)],frames=[dict(op,ordinal=4,kind='clear',method='clear',frame=1),dict(op,ordinal=5,frame=1),dict(op,ordinal=6,kind='clear',method='clear',frame=2),dict(op,ordinal=7,frame=2)],leaseEvents=[dict(token=1,stage='request',name=KEY,mode='exclusive',ifAvailable=True,ordinal=1),dict(token=1,stage='callback',name=KEY,mode='exclusive',granted=True,ordinal=2)],writes=[])
 pos(viewport_custody(before,after,proof)and latest_viewport_camera(vcam,after,proof,DOC,3),'exact positive viewport latest native draw and unchanged exclusive lease')
 for field,val in [('renderOrdinal',6),('renderOrdinal',5),('scene','foreign scene'),('camera','foreign camera'),('documentToken','foreign'),('context',2),('theme','dark')]:
  bad=dict(vcam,**{field:val});neg(lambda bad=bad:latest_viewport_camera(bad,after,proof,DOC,3),'viewport stale/foreign camera receipt '+field)
 bad=copy.deepcopy(proof);bad['frames'].pop(2);neg(lambda:latest_viewport_camera(vcam,after,bad,DOC,3),'latest source draw missing paired native clear')
 bad=copy.deepcopy(proof);bad['frames'][-1]['rect']=dict(rect,x=11);neg(lambda:latest_viewport_camera(vcam,after,bad,DOC,3),'latest source draw wrong current CSS rect')
 bad=copy.deepcopy(proof);bad['leaseEvents'].append(dict(token=1,stage='callback-settled',ordinal=6));neg(lambda:viewport_custody(before,after,bad),'native viewport released writer lease')
 bad=copy.deepcopy(after);bad['locks']['held']=[];neg(lambda:viewport_custody(before,bad,proof),'native viewport missing exclusive lock')
 bad=copy.deepcopy(after);bad['ledger']['authority']='Read only';neg(lambda:viewport_custody(before,bad,proof),'native viewport false source writer caption')
 bad=copy.deepcopy(after);bad['locks']['held'][0]['clientId']='foreign';neg(lambda:viewport_custody(before,bad,proof),'native viewport foreign exclusive lock client')
 bad=copy.deepcopy(proof);bad['writes']=[dict(ordinal=5)];neg(lambda:viewport_custody(before,after,bad),'native viewport unexpected source write')
 event=dict(stage='early',type='pointerdown',id=DOC,tag='CANVAS',trusted=True,primary=True,pointerType='mouse',currentWindow=True,phase=1,targetWindow=False,targetDocument=False,canvasCurrent=True,canvasLost=False,pointOwnsCanvas=True,pointOwner=DOC,context=1,pointerId=3,button=0,buttons=1,x=100,y=120,camera=cam);pos(ptr([event],'mouse',DOC,100,120,'pointerdown',cam)==[event],'typed actual pointer witness')
 for field,value in [('tag','DIV'),('phase',0),('pointerId','3'),('context',None),('canvasCurrent',False),('canvasLost',True),('pointOwner','foreign'),('primary',False),('trusted',False),('buttons',0)]:
  q=copy.deepcopy(event);q[field]=value;neg(lambda q=q:need(ptr([q],'mouse',DOC,100,120,'pointerdown',cam),'forbidden native pointer'),'pointer '+field)
 # Exact native generated-body URL and source parent graph.
 origin='http://127.0.0.1:4000';path='/_astro/owned.js';url=origin+path;raw=b'export const value=1;';receipt=dict(path=path,bytes=len(raw),sha256=SHA(raw),representation='UTF8');request=dict(url=url,method='GET',loaderId='loader',frameId='frame',timestamp=1,callbackOrdinal=1,type='Script',documentURL=origin+ROUTE,initiator={'type':'parser','url':origin+ROUTE});response=dict(url=url,status=200,loaderId='loader',frameId='frame',timestamp=2,callbackOrdinal=2,type='Script');finished={'bytes':len(raw)+100,'time':3,'callbackOrdinal':3};edge=dict(parent=ENTRY,path=path,url=path,kind='html-script');build={ENTRY:dict(edges=[edge]),path:dict(bytes=len(raw),sha256=SHA(raw),edges=[])};closure=reachable(build,ENTRY);pos(closure=={ENTRY,path},'actual syntax dependency graph')
 check_resource(request,response,finished,receipt,receipt,origin,build,closure,{});positive+=1
 pos(check_resource(request,dict(response,timestamp=3.1),dict(finished,time=3),receipt,receipt,origin,build,closure,{})is not False,'native response dispatch timestamp can be later than backend finish with callback order')
 p=dict(requests={'id':request},responses={'id':dict(response,timestamp=3.1)},finished={'id':finished},networkEvents=[dict(ordinal=1,kind='request',requestId='id',timestamp=1),dict(ordinal=2,kind='response',requestId='id',timestamp=3.1),dict(ordinal=3,kind='finished',requestId='id',timestamp=3)],cssPreenable=None)
 pos(network_callback_roster(p,'normal'),'exact modeled CDP callback delivery order independent native timestamp')
 for index,field,val in [(1,'ordinal',3),(1,'requestId','wrong'),(1,'timestamp',2),(2,'kind','response')]:
  bad=copy.deepcopy(p);bad['networkEvents'][index][field]=val;neg(lambda bad=bad:network_callback_roster(bad,'normal'),'unaccounted/foreign native CDP callback '+field)
 bad=copy.deepcopy(p);bad['networkEvents'].pop();neg(lambda:network_callback_roster(bad,'normal'),'missing native CDP callback')
 for key,value in [('callbackOrdinal',3),('timestamp',.1)]:
  bad=dict(response,**{key:value});neg(lambda bad=bad:check_resource(request,bad,finished,receipt,receipt,origin,build,closure,{}),'invalid native response event order/before request')
 for target,field,value in [('request','method','POST'),('response','status',404),('response','frameId','wrong'),('response','type','Image'),('response','type',None),('finished','time',.1),('body','sha256','0'*64),('server','bytes',2),('built','sha256','f'*64)]:
  q,w,e,c,v,x=map(copy.deepcopy,[request,response,finished,receipt,receipt,build]);m={'request':q,'response':w,'finished':e,'body':c,'server':v,'built':x[path]}[target];m[field]=value;neg(lambda:check_resource(q,w,e,c,v,origin,x,closure,{}),'transport '+target+' '+field)
 q=copy.deepcopy(request);w=copy.deepcopy(response);q['url']=w['url']=origin+'/unrelated?forged=1';neg(lambda:check_resource(q,w,finished,receipt,receipt,origin,build,closure,{}),'reviewer URL/body path mismatch')
 q=copy.deepcopy(request);w=copy.deepcopy(response);q['url']=w['url']=url+'?forged=1';neg(lambda:check_resource(q,w,finished,receipt,receipt,origin,build,closure,{}),'arbitrary resource query')
 neg(lambda:check_resource(request,response,finished,receipt,receipt,origin,build,set(),{}),'unreachable generated byte body')
 doc={'frame':{'url':origin+ROUTE}};req={'root':{'url':origin+ROUTE},'x':request};edge_owner(request,path,path,doc,['root','x'],req,build,origin);positive+=1
 q=copy.deepcopy(request);q['initiator']={'type':'script','stack':{'callFrames':[{'url':origin+'/_astro/unrelated.js'}]}};neg(lambda:edge_owner(q,path,path,doc,['root','x'],req,build,origin),'wrong actual initiator despite global reachability')
 # Exact admitted parent, typed static specifier coordinate and dynamic call site.
 parent='/_astro/parent.js';child='/_astro/child.js';purl=origin+parent;curl=origin+child
 ed=dict(parent=parent,path=child,url=child,raw='./child.js',kind='esm-static',line=1,column=7,callStart=[1,0],callEnd=[1,20]);bd={**build,parent:dict(edges=[ed]),child:dict(edges=[])}
 rq=dict(url=curl,type='Script',timestamp=3,initiator={'type':'script','url':purl,'lineNumber':1,'columnNumber':7});rr={'root':dict(url=origin+ROUTE,timestamp=1),'p':dict(url=purl,timestamp=2),'x':rq}
 edge_owner(rq,child,child,doc,list(rr),rr,bd,origin);positive+=1
 for mutation in ({'type':'Image'},{'initiator':dict(rq['initiator'],url=purl+'?forged=1')},{'initiator':dict(rq['initiator'],lineNumber=999,columnNumber=999)},{'initiator':dict(rq['initiator'],columnNumber=6)},{'initiator':{'type':'parser','url':purl,'lineNumber':1,'columnNumber':7}}):
  q=dict(rq,**mutation);neg(lambda q=q:edge_owner(q,child,child,doc,list(rr),rr,bd,origin),'reviewer exact static parent/class/coordinate')
 d=copy.deepcopy(bd);d[parent]['edges'][0].update(kind='esm-dynamic');rq2=dict(rq,initiator={'type':'script','stack':{'callFrames':[{'url':purl,'lineNumber':1,'columnNumber':9}]}});edge_owner(rq2,child,child,doc,list(rr),rr,d,origin);positive+=1
 for q in (dict(rq2,type='Image'),dict(rq2,initiator={'type':'script','stack':{'callFrames':[{'url':purl+'?forged=1','lineNumber':1,'columnNumber':9}]}}),dict(rq2,initiator={'type':'script','stack':{'callFrames':[{'url':purl,'lineNumber':1,'columnNumber':20}]}})):
  neg(lambda q=q:edge_owner(q,child,child,doc,list(rr),rr,d,origin),'exact dynamic stack call region')
 # Native storage replay from actual first seed through typed own writes,
 # chronological cross-document observations, and delayed ABA payloads.
 raw0=None;raw1=canonical(dict(state(None),revision=1,group='C'));raw2=canonical(dict(state(None),revision=2,group='D'))
 def rh_doc(pid,label,raw,start,end,terminal_raw,seed=False,writes=(),drivers=(),events=()):
  key='loader'+str(pid);url=origin+ROUTE;token='token'+str(pid);seedReceipt=dict(enabled=pid==0,seedId=label,requested=None,applied=seed,before=raw,beforeTime=start)
  t=dict(name='terminal'+str(pid),page=pid,loader=key,documentToken=token,timeOrigin=1000,time=end,ordinal=99,raw=terminal_raw)
  e=dict(documentToken=token,timeOrigin=1000,initialTime=start,seedReceipt=seedReceipt,initialRaw=raw,writes=list(writes),interventions=[dict(x,documentToken=token,url=url,method='setItem')for x in drivers],events=list(events),leaseEvents=[],nativeHits=[],blobs=[],fileReads=[])
  p=dict(id=pid,label=label,browserContextId='native-context',targetId='target'+str(pid),documents=[dict(frame=dict(loaderId=key,url=url),terminal=t,evidence=e)])
  return p,t
 def mutation(before,after,ordinal,time,kind=None):
  w=dict(before=before,after=after,ordinal=ordinal,time=time,beforeUnits=units(before),afterUnits=units(after),writes=0)
  if kind:w['kind']=kind;w['startTime']=time
  return w
 def storage(old,new,current,ordinal,time):
  return dict(type='storage',key=KEY,trusted=True,stage='early',currentWindow=True,storageLocal=True,oldValue=old,newValue=new,oldUnits=units(old),newUnits=units(new),storageURL=origin+ROUTE,raw=current,ordinal=ordinal,time=time)
 p0,t0=rh_doc(0,'writer',raw0,1,10,raw1,True,[mutation(raw0,raw1,1,3)]);pos(raw_history([p0],{t0['name']:t0},'normal'),'actual own typed-source mutation history')
 q=copy.deepcopy(p0);q['documents'][0]['terminal']['raw']=canonical(dict(state(None),revision=7,fixture='none'));neg(lambda:raw_history([q],{'terminal0':q['documents'][0]['terminal']},'normal'),'reviewer arbitrary terminal raw from actual history')
 q=copy.deepcopy(p0);q['documents'][0]['evidence']['writes']=[];neg(lambda:raw_history([q],{'terminal0':q['documents'][0]['terminal']},'normal'),'reviewer arbitrary canonical terminal with zero writes/events')
 q=copy.deepcopy(p0);f=dict(t0,name='forged-snapshot',time=2,ordinal=0,raw=raw1);neg(lambda:raw_history([q],{t0['name']:t0,f['name']:f},'normal'),'named snapshot raw before actual source write')
 q=copy.deepcopy(p0);q['documents'][0]['evidence']['events']=[dict(type='click',raw=raw1,ordinal=0,time=2)];neg(lambda:raw_history([q],{t0['name']:t0},'normal'),'native event raw before actual source write')
 e=[storage(raw1,raw2,raw1,2,7),storage(raw2,raw1,raw1,3,8)];p0,t0=rh_doc(0,'writer',raw0,1,10,raw1,True,[mutation(raw0,raw1,1,3)],events=e)
 p1,t1=rh_doc(1,'peer',raw1,4,10,raw1,drivers=[mutation(raw1,raw2,1,5,'driverRaw'),mutation(raw2,raw1,2,6,'driverRaw')])
 ps=[p0,p1];ss={t0['name']:t0,t1['name']:t1};pos(raw_history(ps,ss,'authority'),'exact authorized peer B-to-A, current raw is restored at both delayed native events')
 for which,sub,field,value in [(0,'events','storageURL',origin+'/forged'),(0,'events','newValue',raw1),(0,'events','trusted',False),(1,'interventions','after',canonical(dict(state(None),revision=8))),(1,'interventions','before',None)]:
  q=copy.deepcopy(ps);q[which]['documents'][0]['evidence'][sub][0][field]=value;neg(lambda q=q:raw_history(q,ss,'authority'),'forged peer mutation/event '+field)
 q=copy.deepcopy(ps);q[0]['documents'][0]['evidence']['events']=[];neg(lambda:raw_history(q,ss,'authority'),'missing native peer storage transition')
 neg(lambda:raw_history(ps,ss,'normal'),'unplanned external driver mutations')
 # Exact modeled prior actual: C→D delivery and old writer settlement
 # still see D before paired D→C delivery; arbitrary named observation
 # or retained D after the paired second event must remain rejected.
 live=copy.deepcopy(ps);e=live[0]['documents'][0]['evidence'];first,last=e['events'];first.update(raw=raw2,rawUnits=units(raw2),lease=1,writes=1);last.update(rawUnits=units(raw1),writes=1,ordinal=6,time=9)
 e['leaseEvents']=[dict(token=1,stage='request',name=KEY,mode='exclusive',ifAvailable=True,ordinal=0,time=1,raw=raw0,units=units(raw0),writes=0,documentToken=e['documentToken']),dict(token=1,stage='callback',name=KEY,mode='exclusive',granted=True,ordinal=1,time=2,raw=raw0,units=units(raw0),writes=0,documentToken=e['documentToken']),dict(token=1,stage='callback-settled',ordinal=4,time=7.5,raw=raw2,units=units(raw2),writes=1,documentToken=e['documentToken']),dict(token=1,stage='request-complete',ordinal=5,time=8,raw=raw2,units=units(raw2),writes=1,documentToken=e['documentToken'])]
 pos(raw_history(live,ss,'authority'),'actual paired asynchronous C→D and old lease settlement prior to D→C delivery')
 bad=copy.deepcopy(live);bad[0]['documents'][0]['evidence']['leaseEvents'][-1]['ordinal']=7;bad[0]['documents'][0]['evidence']['leaseEvents'][-1]['time']=9.5;neg(lambda:raw_history(bad,ss,'authority'),'stale D after paired return rejected')
 bad=copy.deepcopy(live);bad[0]['documents'][0]['evidence']['leaseEvents'][-1]['token']=9;neg(lambda:raw_history(bad,ss,'authority'),'transient D on foreign lock token rejected')
 fake=dict(t0,name='fake-transient',ordinal=4,time=7.5,raw=raw2);neg(lambda:raw_history(live,{**ss,'fake-transient':fake},'authority'),'arbitrary snapshot D not actual event or old lease callback')
 bad=copy.deepcopy(live);bad[0]['documents'][0]['evidence']['events'][0]['rawUnits']=[];neg(lambda:raw_history(bad,ss,'authority'),'forged transient source UTF16 rejected')
 # Actual source focus sequence admits passive matching leave and unheld
 # foreign hover only after genuine focus departure and before original up.
 dn=dict(ordinal=1,type='pointerdown',pointerId=1,pointerType='mouse',x=441,y=717);up=dict(ordinal=5,type='pointerup');dep=dict(ordinal=2,type='blur',trusted=True,targetWindow=True,id='window')
 leave=dict(type='pointerleave',ordinal=3,trusted=True,pointerId=1,id=DESK,canvasCurrent=True,buttons=0);hover=dict(type='pointermove',ordinal=4,trusted=True,id='macs-ledger-authority',pointerId=1,pointerType='mouse',buttons=0,button=-1,primary=True,x=790,y=503)
 stim=dict(id='macs-ledger-authority',point=[790,503]);pos(focus_intervening([dep,leave,hover],dn,up,dep,stim),'actual postdeparture passive leave and foreign unheld hover')
 bad=dict(hover,buttons=1);neg(lambda:focus_intervening([dep,leave,bad],dn,up,dep,stim),'held foreign pointer after departure rejected')
 bad=dict(leave,ordinal=1.5);neg(lambda:focus_intervening([dep,bad,hover],dn,up,dep,stim),'alternative leave before native departure rejected')
 neg(lambda:focus_intervening([dep,leave],dn,up,dep,stim),'missing actual native intentional hover')
 # Complete former actual mouse hidden leave chain, and narrowly rejected mutations.
 dep=dict(dep,documentToken='source-doc',url=origin+ROUTE,targetDocument=False,currentWindow=True,focused=False,hidden=False,stage='early',phase=2);hidden=dict(ordinal=3,type='visibilitychange',trusted=True,targetDocument=True,targetWindow=False,hidden=True,focused=False,currentWindow=True,stage='early',phase=1,documentToken='source-doc',url=origin+ROUTE)
 ids=[(DESK,'CANVAS'),('SECTION','SECTION'),('DIV','DIV'),('macs-record-desk','SECTION'),('octo0708','ARTICLE'),('MAIN','MAIN'),('BODY','BODY'),('HTML','HTML'),('document',None)]
 chain=[dict(type='pointerleave',ordinal=4+i,trusted=True,pointerId=1,pointerType='mouse',id=id,tag=tag,buttons=0,button=-1,primary=True,stage='early',phase=1,currentWindow=True,targetWindow=False,targetDocument=i==8,canvasCurrent=True if i==0 else None,hidden=True,focused=False,pointOwnsCanvas=False,pointOwner='LABEL',x=790,y=590,documentToken='source-doc',url=origin+ROUTE)for i,(id,tag)in enumerate(ids)]
 full=[dep,hidden,*chain,dict(hover,ordinal=13)];up=dict(up,ordinal=14)
 pos(focus_intervening(full,dn,up,dep,stim),'complete native unheld mouse ancestor chain after actual departure')
 for j,field,value in [(4,'id','unrelated'),(2,'buttons',1),(3,'pointerId',2),(4,'ordinal',9),(3,'primary',False),(4,'pointerType','pen'),(4,'phase',2),(4,'documentToken','foreign'),(4,'url',origin+'/foreign'),(4,'x',791),(4,'hidden',False),(4,'trusted',False),(4,'canvasCurrent',True),(4,'targetDocument',True)]:
  bad=copy.deepcopy(full);bad[j+2][field]=value;neg(lambda bad=bad:focus_intervening(bad,dn,up,dep,stim),'forged native ancestor leave '+field)
 bad=copy.deepcopy(full);bad.pop(1);neg(lambda:focus_intervening(bad,dn,up,dep,stim),'no native hidden document before ancestor chain')
 bad=copy.deepcopy(full);bad.pop(4);neg(lambda:focus_intervening(bad,dn,up,dep,stim),'incomplete native ancestor chain')
 bad=copy.deepcopy(full);bad[2]['ordinal']=1.5;neg(lambda:focus_intervening(bad,dn,up,dep,stim),'native ancestor chain begins before departure')

 # Exact actual4 deferred document-hidden notification; complete unheld
 # leave chain remains visible only between true Window blur and next hide.
 deferred=[dep,*[dict(q,ordinal=3+i,hidden=False)for i,q in enumerate(chain)],dict(hidden,ordinal=12),dict(hover,ordinal=13)]
 pos(focus_intervening(deferred,dn,up,dep,stim),'actual true Window blur then complete visible unheld ancestor leave then immediately genuine native document-hidden')
 for j,field,value in [(0,'targetWindow',False),(0,'targetDocument',True),(0,'focused',True),(0,'hidden',True),(0,'phase',1),(1,'ordinal',4),(1,'hidden',True),(4,'hidden',True),(4,'buttons',1),(4,'pointerId',2),(4,'trusted',False),(4,'documentToken','foreign'),(10,'ordinal',12.5),(10,'trusted',False),(10,'targetDocument',False),(10,'targetWindow',True),(10,'currentWindow',False),(10,'focused',True),(10,'phase',2),(10,'hidden',False),(10,'documentToken','foreign'),(10,'url',origin+'/foreign')]:
  bad=copy.deepcopy(deferred);bad[j][field]=value;neg(lambda bad=bad:focus_intervening(bad,dn,up,bad[0],stim),'forged delayed native focus/complete ancestor chain '+field)
 for j in (4,10):
  bad=copy.deepcopy(deferred);bad.pop(j);neg(lambda bad=bad:focus_intervening(bad,dn,up,bad[0],stim),'partial deferred ancestor or missing native hidden notification')
 # Exact separate integrity peer uses the actual noncanonical UTF-16 seed
 # (NUL plus lone high surrogate) and the one authorized recovery mutation.
 corrupt='wrong\x00\ud800\n';recovered=canonical(dict(state(None),revision=2,fixture='gaps'))
 e=[dict(storage(corrupt,recovered,recovered,1,8),storageURL=origin+'/qa-peer.html',eventToken=1,targetWindow=True,targetDocument=False,phase=2,documentToken='token0',url=origin+ROUTE,rawUnits=units(recovered),writes=0,lease=None)]
 p0,t0=rh_doc(0,'bad-storage',corrupt,1,10,recovered,True,events=e);p0['documents'][0]['evidence']['seedReceipt'].update(requested=corrupt,before=None)
 p1,t1=rh_doc(1,'integrity-peer',corrupt,4,10,recovered,drivers=[mutation(corrupt,recovered,1,6,'driverRaw')]);p1['documents'][0]['frame']['url']=origin+'/qa-peer.html';p1['documents'][0]['evidence']['interventions'][0]['url']=origin+'/qa-peer.html'
 ss={t0['name']:t0,t1['name']:t1};pos(raw_history([p0,p1],ss,'integrity'),'exact lossless corrupt seed and actual peer corrected current raw')
 q=copy.deepcopy([p0,p1]);q[1]['documents'][0]['evidence']['interventions'][0]['afterUnits']=[];neg(lambda:raw_history(q,ss,'integrity'),'forged peer UTF16 raw')
 q=copy.deepcopy([p0,p1]);q[0]['documents'][0]['evidence']['seedReceipt']['requested']='wrong';neg(lambda:raw_history(q,ss,'integrity'),'forged lossless seed')
 # Actual4 integrity receiver may dispatch during the one synchronous
 # peer setItem; exact pre-call and completion timestamps bind this interval.
 overlap=copy.deepcopy([p0,p1]);dr=overlap[1]['documents'][0]['evidence']['interventions'][0];dr.update(startTime=6,time=9)
 pos(raw_history(overlap,ss,'integrity'),'exact authorized native integrity event during measured peer storage call')
 for fld,val in [('startTime',8.1),('startTime',math.nan),('startTime',10),('documentToken','foreign'),('url',origin+'/wrong'),('method','removeItem')]:
  bad=copy.deepcopy(overlap);bad[1]['documents'][0]['evidence']['interventions'][0][fld]=val;neg(lambda bad=bad:raw_history(bad,ss,'integrity'),'invalid measured native integrity producer '+fld)
 for fld,val in [('targetWindow',False),('targetDocument',True),('phase',1),('eventToken',None),('documentToken','foreign'),('rawUnits',[]),('storageURL',origin+'/wrong'),('raw',corrupt),('writes',1),('lease',1)]:
  bad=copy.deepcopy(overlap);bad[0]['documents'][0]['evidence']['events'][0][fld]=val;neg(lambda bad=bad:raw_history(bad,ss,'integrity'),'forged in-call native integrity receiving event '+fld)
 bad=copy.deepcopy(overlap);f=dict(t0,name='forged-in-call-snapshot',time=8,ordinal=2,raw=recovered);neg(lambda:raw_history(bad,{**ss,f['name']:f},'integrity'),'arbitrary early snapshot cannot use scoped actual in-call storage event exception')
 # Finite HTML/CSS role-specific parent relationships.
 q=dict(request,type='Image');neg(lambda:edge_owner(q,path,path,doc,['root','x'],req,build,origin),'HTML script cannot own Image')
 css='/_astro/owned.css';font='/fonts/owned.woff2';cu=origin+css;fu=origin+font
 cssedge=dict(parent=css,path=font,url=font,raw=font,kind='css-url',line=1,column=0)
 cq=dict(url=fu,type='Font',timestamp=3,initiator={'type':'parser','url':cu});cr={'root':dict(url=origin+ROUTE,timestamp=1),'css':dict(url=cu,timestamp=2),'font':cq};cb={css:dict(edges=[cssedge]),font:dict(edges=[])}
 edge_owner(cq,font,font,doc,list(cr),cr,cb,origin);positive+=1
 neg(lambda:edge_owner(dict(cq,type='Image'),font,font,doc,list(cr),cr,cb,origin),'CSS font edge cannot own Image')
 neg(lambda:edge_owner(dict(cq,initiator=dict(cq['initiator'],url=cu+'?alias=1')),font,font,doc,list(cr),cr,cb,origin),'CSS parent query alias')
 photo='/equipment/07-08/reference-overview.webp';pp=dict(parent=ENTRY,path=photo,url=photo,kind='html-image',tag='img',alt='Original front three-quarter render of the orange enclosure and sloping yellow panel',width='640',height='400',loading='lazy')
 pr=dict(type='Image',url=origin+photo,initiator={'type':'other'},timestamp=2);rr={'root':dict(url=origin+ROUTE,type='Document',timestamp=1),'img':pr};pb={ENTRY:dict(edges=[pp]),photo:dict(edges=[])};edge_owner(pr,photo,photo,doc,list(rr),rr,pb,origin);positive+=1
 for key,val in [('tag','source'),('loading','eager'),('width','100'),('alt','unrelated')]:
  bad=copy.deepcopy(pb);bad[ENTRY]['edges'][0][key]=val;neg(lambda bad=bad:edge_owner(pr,photo,photo,doc,list(rr),rr,bad,origin),'unrelated lazy documentary image source attribute')
 alias='/_astro/client.BpK0GUeu.js';ae=dict(parent=ENTRY,path=alias,url=alias,kind='html-island-renderer',alias=True,nativeLine=2,nativeColumn=4520,line=2,column=5020,callStart=[2,4513],callEnd=[2,4522])
 ar=dict(type='Script',url=origin+alias,timestamp=2,initiator=dict(type='script',stack={'callFrames':[dict(url=origin+ROUTE,lineNumber=2,columnNumber=4520)]}));rb={'root':dict(url=origin+ROUTE,timestamp=1),'alias':ar};ab={ENTRY:dict(edges=[ae]),alias:dict(edges=[])};edge_owner(ar,alias,alias,doc,list(rb),rb,ab,origin);positive+=1
 bad=copy.deepcopy(ar);bad['initiator']['stack']['callFrames'][0]['columnNumber']=4519;neg(lambda:edge_owner(bad,alias,alias,doc,list(rb),rb,ab,origin),'renderer alias exact native Identifier source coordinate')
 # Independent complete emitted byte/AST receipt fixtures, not native actual.
 raws={'d.js':b'documentary source','l.js':b'desk source'};rs=[];ss=[]
 for name,kind,rec in [('d.js','documentary',True),('l.js','desk',False)]:
  site=dict(file='/_astro/'+name,phase='ray',kind=kind,line=0,column=7,call='r.intersectObject(m,!0)'if rec else'r.intersectObjects(m,!1)',owners='owners',recursive=rec,functionBytes=23,functionSha256='f'*64)
  row=dict(file=site['file'],name=name,bytes=len(raws[name]),sha256=SHA(raws[name]),accepted=[site],candidates=[dict(line=0,column=7,call=site['call'],recognized=rec,ownerArgument='owners',parent='CallExpression',functionBytes=23,functionSha256='f'*64)])
  rs.append(row);ss.append(dict(site,bytes=row['bytes'],sha256=row['sha256']))
 pos(compiled_check(rs,copy.deepcopy(rs),raws,dict(raws),ss,{q['file']:(q['bytes'],q['sha256'])for q in ss}),'exact complete emitted bytes and reviewed AST site receipt')
 neg(lambda:compiled_check(rs,copy.deepcopy(rs),raws,dict(raws),ss,PRIOR_COMPILED_0708),'native successor cannot substitute different prior emitted source SHA')
 for kind in ('missing','extra','changed','wrongAST','wrongOwner','wrongSHA','wrongCoordinate','wrongFreshManifest'):
  r=copy.deepcopy(rs);other=copy.deepcopy(rs);a=dict(raws);f=dict(raws)
  if kind=='missing':a.pop('d.js')
  elif kind=='extra':a['extra.js']=b'other'
  elif kind=='changed':a['d.js']=b'changed'
  elif kind=='wrongAST':r[0]['candidates'][0]['recognized']=False;other=copy.deepcopy(r)
  elif kind=='wrongOwner':r[0]['candidates'][0]['ownerArgument']='foreign';other=copy.deepcopy(r)
  elif kind=='wrongSHA':r[0]['sha256']='0'*64;other=copy.deepcopy(r)
  elif kind=='wrongCoordinate':r[0]['candidates'][0]['column']=999;other=copy.deepcopy(r)
  else:other[0]['name']='other.js'
  neg(lambda r=r,other=other,a=a,f=f:compiled_check(r,other,a,f,ss),'compiled source '+kind)
 # Exact native prior fractional scroll evidence; no crop tolerance.
 for W,H,x,y,w,h in [(1425,1000,87.09375,532.328125,627.109375,467.984375),(753,844,39.59375,341.515625,673.8125,502.84375)]:
  r=dict(x=x,y=y,width=w,height=h);actual=dict(r,y=y-1);old={'root':[0,210],'locals':[[0,0]]};new={'root':[0,211],'locals':[[0,0]]};p=dict(initial=r,actual=actual,delta=1,before=old,after=new,client=[W,H])
  pos(vc.scroll_adjust(r,[W,H])==1 and placement_check(p,actual,new,[W,H]),'exact prior native fractional scroll reposition only')
  bad=copy.deepcopy(p);bad['actual']=r;bad['delta']=0;bad['after']=old;neg(lambda bad=bad:placement_check(bad,r,old,[W,H]),'retained prior clipped fractional owner cannot pass')
  bad=copy.deepcopy(p);bad['actual']['height']-=1;neg(lambda bad=bad:placement_check(bad,bad['actual'],new,[W,H]),'cannot fake smaller native source geometry')
  bad=copy.deepcopy(p);bad['after']['locals']=[[1,0]];neg(lambda bad=bad:placement_check(bad,actual,bad['after'],[W,H]),'native local scroll cannot substitute root adjustment')
 bad=copy.deepcopy(ev);bad['frames'][0]['stack']='Error at http://127.0.0.1:1/scripts/viewer-theme.js:65:92';neg(lambda:frame_check(bad,matte),'source-owned cached publisher RAF native draw prohibited even with positive dimensions')
 # Genuine postdispatch event order and context identity, exact reviewer case.
 def glrow(t,stage,token,ordinal):return dict(type=t,stage=stage,eventToken=token,ordinal=ordinal,time=ordinal,tag='CANVAS',id=DOC,trusted=True,context=1,canvasCurrent=True,targetWindow=False,targetDocument=False,currentWindow=stage=='early',phase=1 if stage=='early'else 0,defaultPrevented=t=='webglcontextlost'and stage=='post-task')
 rows=[glrow('webglcontextlost','early',1,10),glrow('webglcontextlost','post-task',1,11),glrow('webglcontextrestored','early',2,15),glrow('webglcontextrestored','post-task',2,16)];gl_event_pair(rows,DOC,1,12);positive+=1
 for index,field,value in [(1,'eventToken',9),(1,'defaultPrevented',False),(0,'trusted',False),(2,'context',2),(2,'targetWindow',True),(3,'phase',2),(2,'ordinal',11),(0,'ordinal',20),(3,'ordinal',2),(3,'canvasCurrent',False)]:
  q=copy.deepcopy(rows);q[index][field]=value;neg(lambda q=q:gl_event_pair(q,DOC,1,12),'native GL '+field)
 lease={'leaseEvents':[dict(token=1,ordinal=1,stage='request',name=KEY,mode='exclusive',ifAvailable=True),dict(token=1,ordinal=2,stage='callback',name=KEY,mode='exclusive',granted=True)]};pos(lease_live(lease,1,3),'actual exclusive source token')
 for q in [dict(leaseEvents=lease['leaseEvents']+[dict(token=1,ordinal=3,stage='callback-settled')]),dict(leaseEvents=[dict(lease['leaseEvents'][0],mode='shared'),lease['leaseEvents'][1]]),dict(leaseEvents=lease['leaseEvents'][1:])]:neg(lambda q=q:need(lease_live(q,1,4),'forged lease'), 'native lease')
 vs=vr.selftest();print(json.dumps({'positive':positive+vs['positive'],'negative':negative+vs['negative'],'core':{'positive':positive,'negative':negative},'visual':vs}))
def main():
 ap=argparse.ArgumentParser();ap.add_argument('--selftest',action='store_true');ap.add_argument('--input');ap.add_argument('--fresh');ap.add_argument('--jobs');ap.add_argument('--revision');ap.add_argument('--run');a=ap.parse_args()
 if a.selftest:selftest();return
 root=pathlib.Path(a.input);jobs=read(a.jobs)['jobs'];need(len(jobs)==14,'exact 13 capture jobs + strict union');official={j['name']:j for j in jobs};rows=[];common=None
 for case in CASES:
  job=official['capture ('+case+')'];need(job['conclusion']=='success'and str(job['run_id'])==a.run and job['head_sha']==a.revision and job['run_attempt']==1,'official natural capture GREEN '+case)
  d=root/('octo-0708-'+case);runner=inventory(d);need(runner['QA_CASE']==case and runner['GITHUB_RUN_ID']==a.run and runner['GITHUB_SHA']==a.revision and runner['GITHUB_RUN_ATTEMPT']=='1','exact official artifact runner identity')
  rows.append(verify(d,case,a.revision,a.fresh));built=read(d/'built-index.json');sites=read(d/'scan.json');critical={x:built[x]for x in ['/simulations/equipment/07-08/simulator/index.html','/equipment/07-08/octo-documentary.glb',*[q['file']for q in sites]]};identity={'scan':sites,'critical':critical,'expected':SHA((d/'expected24.json').read_bytes()),'sourcePins':SHA((d/'source-pins.json').read_bytes())}
  if common is None:common=identity
  else:need(identity==common,'exact unchanged compiled route and model across all native case runners')
 need(len(rows)==13,'all exact native case receipts');print(json.dumps({'revision':a.revision,'run':a.run,'rows':rows},indent=2))
if __name__=='__main__':main()
