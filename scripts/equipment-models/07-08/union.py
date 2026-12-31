import argparse,base64,hashlib,io,json,math,pathlib,re,sys,urllib.parse
from collections import Counter
from PIL import Image
from ray import nearest,project,ray
import visual_roles as vr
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
def image_checks(root,rows,case,snap,transport,geometry,expected_geometry):
 for r in rows:
  raw=(root/r['file']).read_bytes();screen=(root/r['full']).read_bytes();need(len(raw)==r['bytes']and SHA(raw)==r['sha256']and SHA(screen)==r['fullSha256'],'exact native PNG bytes')
  im=Image.open(io.BytesIO(raw)).convert('RGB');full=Image.open(io.BytesIO(screen)).convert('RGB');need(im.tobytes()==full.crop(tuple(r['clip'])).tobytes(),'exact actual native viewport crop')
  rr=r['actual']['rect']if r['kind']=='table'else [r['detail']['rect'][k]for k in ('x','y','width','height')];x,y,w,h=rr
  need(r['clip']==[max(0,math.floor(x)),max(0,math.floor(y)),min(full.width,math.ceil(x+w)),min(full.height,math.ceil(y+h))],'exact actual owner/viewport native crop')
  a,z=vr.image_bracket(r,snap,transport)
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
  elif r['kind']=='role':vr.role_check(im,r)
  elif r['kind']=='photo':vr.photo_check(full,r,a)
  elif r['kind']=='table':vr.table_check(im,r,a)
  elif r['kind']=='file':
   f=r['detail']['input'];q=f['rect'];need(f['id']=='macs-ledger-file'and f['tag']=='INPUT'and f['type']=='file'and f['connected']and f['parent']=='LABEL'and f['label']=='Import canonical state'and vr.contained(q,rr)and q[0]>=0 and q[1]>=0 and q[0]+q[2]<=full.width+.5 and q[1]+q[3]<=full.height+.5,'exact visible native file control inside typed label and viewport')
  else:raise AssertionError('unrecognized screenshot role')
def frame_check(e,matte):
 frames=e['frames'];need(len({x['ordinal']for x in frames})==len(frames),'unique actual native GPU operation ordinals');counts={}
 for x in frames:
  id=x['id'];need(id in (DOC,DESK)and type(x['context'])is int and x['context']>0 and x['kind']in('clear','draw')and x['currentCanvas']is True,'exact current native canvas/context operation owner');c=counts.setdefault(id,dict(context=x['context'],clears=0,draws=0,badDraws=0,frame=0));need(c['context']==x['context'],'same native GL context across all frames')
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
 icon=path in ICONS and (v.get('initiator')or{}).get('type')=='other'
 need((v['loaderId']==r['loaderId']or icon and not(v['loaderId']and r['loaderId']))and (v['frameId']==r['frameId']or icon and not(v['frameId']and r['frameId']))and all(math.isfinite(x)for x in (v['timestamp'],r['timestamp'],fin['time']))and v['timestamp']<=r['timestamp']<=fin['time']and fin['bytes']>0,'exact native request/response/finish owner and chronology')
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
  if kind in ('html-island-component','html-island-renderer'):return html and it=='script'and how=='stack'and typ=='Script'and coord(e,line,col,True)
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
def transport_check(transport,build,sites,case,matte,pins):
 closure=reachable(build,ENTRY);count=0
 for p in transport:
  need(not p['redirects']and not p['failures']and not p['debugErrors']and not p.get('flushError'),'actual transport/debug no unaccounted errors')
  req,resp,fin,body,server=(p[k]for k in ('requests','responses','finished','bodies','serverBodies'));need(set(req)==set(resp)==set(fin)==set(body)==set(server),'every actual HTTP request/response/finished/body/server receipt accounted')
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
   frame_check(ev,matte)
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
  q=contexts.setdefault(cid,{'docs':[],'changes':[],'observed':[],'storage':[]})
  for d in p['documents']:
   e=d['evidence'];t=d['terminal'];origin=e['timeOrigin'];need(math.isfinite(origin)and origin==t['timeOrigin'],'same actual document clock origin')
   token=(p['id'],d['frame']['loaderId']);url=d['frame']['url'];seed=e['seedReceipt'];need(seed['seedId']==p['label']and type(seed['enabled'])is bool and type(seed['applied'])is bool and math.isfinite(seed['beforeTime'])and 0<=seed['beforeTime']<=e['initialTime'],'exact native page initial storage seed receipt')
   need(seed['enabled']==(p['id']==0) and seed['requested']==('wrong\\x00\\ud800\\n'if case=='integrity'and p['id']==0 else None),'only explicit first page initial seed case')
   q['docs'].append((token,origin+e['initialTime'],seed['applied']))
   def obs(row,raw_key='raw',ordinal=None,time=None):
    o=row.get('ordinal',ordinal);at=row.get('time',time);need(type(o)is int and o>=0 and math.isfinite(at)and at>=0,'exact finite current raw observation chronology')
    q['observed'].append((origin+at,token,o,row[raw_key]))
   def change(row,kind,before,after):
    need(type(row['ordinal'])is int and math.isfinite(row['time'])and row['time']>=0,'exact finite raw mutation chronology')
    q['changes'].append((origin+row['time'],token,row['ordinal'],before,after,kind,url))
   obs({'raw':seed['before']},ordinal=-1+1,time=seed['beforeTime'])
   if seed['applied']:
    need(seed['enabled']and e['initialRaw']==seed['requested'],'exact explicit initial seed bytes')
    q['changes'].append((origin+e['initialTime'],token,0,seed['before'],e['initialRaw'],'seed',url))
   else:need(seed['before']==e['initialRaw'],'unseeded native document cannot mutate initial raw')
   obs({'raw':e['initialRaw']},ordinal=0,time=e['initialTime'])
   for w in e['writes']:change(w,'source',w['before'],w['after'])
   for x in e['interventions']:
    if x['kind']=='driverRaw':
     need(x['beforeUnits']==units(x['before'])and x['afterUnits']==units(x['after'])and x['writes']==sum(w['ordinal']<x['ordinal']for w in e['writes']),'exact explicit native peer mutation code units and source-write prefix')
     change(x,'driver',x['before'],x['after'])
    elif 'raw'in x:obs(x)
   for x in e['events']:
    obs(x)
    if x['type']=='storage'and x.get('key')==KEY:
     need(x['trusted']is True and x['stage']=='early'and x['currentWindow']is True and x['storageLocal']is True and x['oldUnits']==units(x['oldValue'])and x['newUnits']==units(x['newValue'])and x['oldValue']!=x['newValue'],'actual trusted native localStorage transition event')
     q['storage'].append((origin+x['time'],token,x['ordinal'],x['oldValue'],x['newValue'],x['storageURL']))
   for group in ('leaseEvents','nativeHits','blobs','fileReads'):
    for x in e[group]:
     obs(x)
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
   need(len(drivers)==1 and drivers[0][1][0]==1 and drivers[0][6].endswith('/qa-peer.html')and drivers[0][3]=='wrong\\x00\\ud800\\n'and drivers[0][4]==canonical(dict(state(None),revision=2,fixture='gaps')),'exact authorized corrupt-to-canonical peer recovery')
  else:need(not drivers,'no unplanned external driver raw mutation')
  for at,token,o,value in q['observed']:
   # Same document ordinal binds exact predecessor. At a cross-document
   # same-clock timestamp, only actual adjacent mutation states are feasible.
   before=[m for m in ordered if m[0]<at or m[0]==at and m[1]==token and m[2]<o]
   # Seed before/after observations share ordinal zero; allow seed after only
   # for its own explicit initial receipt at exact same-clock time.
   possible=[before[-1][4]if before else None]
   for m in ordered:
    if m[0]==at and (m[1]!=token or m[5]=='seed'and o==0):possible.extend([m[3],m[4]])
   need(value in possible,'exact current native raw observation from authorized mutation history')
  claimed=set()
  for at,token,o,old,new,url in sorted(q['storage'],key=lambda x:(x[0],x[1],x[2])):
   matches=[i for i,m in enumerate(ordered)if m[1]!=token and m[0]<=at and (m[3],m[4],m[6])==(old,new,url)and (token,i)not in claimed]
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
def compiled_receipt(root,fresh,sites):
 a=pathlib.Path(root)/'compiled';b=pathlib.Path(fresh)/'compiled';rows=read(a/'manifest.json')
 def files(p):
  need(all(x.is_file()and not x.is_symlink()for x in p.iterdir()),'exact ordinary retained compiled evidence files')
  return {x.name:x.read_bytes()for x in p.iterdir()if x.name!='manifest.json'}
 return compiled_check(rows,read(b/'manifest.json'),files(a),files(b),sites,PRIOR_COMPILED_0708)
def verify(root,case,revision,fresh=None):
 root=pathlib.Path(root);b=root/'browser';status=read(b/'status.json');need(status=={'case':case,'revision':revision,'error':None,'pageerrors':[]},'official native capture status '+case)
 expected=read(root/'expected24.json');other=read(root/'expected22.json');need(equal_numeric(expected,other),'independent dual runtime expected geometry/canonical fixtures');need(expected['source']['three']=='182'and expected['source']['modelBytes']==36728,'pinned three and source model')
 captured=read(root/'built-index.json');sites=read(root/'scan.json');build=read(pathlib.Path(fresh)/'built-index.json')if fresh else captured
 need(fresh is not None and sites==read(pathlib.Path(fresh)/'scan.json')and captured==build and (root/'expected24.json').read_bytes()==(pathlib.Path(fresh)/'expected24.json').read_bytes()and(root/'expected22.json').read_bytes()==(pathlib.Path(fresh)/'expected22.json').read_bytes(),'exact independently rebuilt production resource/AST/geometry receipts');need(len(sites)==5 and {x['kind']+'-'+x['phase']for x in sites}=={'desk-render','desk-ray','desk-write','documentary-render','documentary-ray'},'exact native render/ray and source write compiled sites')
 prior_receipt(root,pathlib.Path(fresh).parent)
 compiled_receipt(root,fresh,sites)
 minifier=read(root/'minifier-fixture.json');need(minifier==read(pathlib.Path(fresh)/'minifier-fixture.json')and minifier['version']=='0.25.12'and [(x['type'],x['raw'],x['decoded'])for x in minifier['rows']]==[('UnaryExpression','!0',True),('UnaryExpression','!1',False)],'exact independent lock-pinned actual minifier fixture syntax')
 sourcepins=read(root/'source-pins.json');need(sourcepins==read(pathlib.Path(__file__).with_name('source-pins.json'))==read(pathlib.Path(fresh)/'source-pins.json') and len(sourcepins)==73,'exact candidate source pin roster retained');pins={x['path']:x for x in sourcepins}
 lineage=read(root/'lineage.json');need(lineage['base']=='297db965b87f77216791451dea6f39d837d3f4d6'and lineage['sourceTree']=='570f7a996beeb6ec0e3f0b447533a577c67d0a91'and lineage['qa']==revision and lineage['priorQA']=='58aa11a7f64281930fe014bb681a839e31fbfd5b' and lineage['priorQATree']=='f9319489e4c0a7742ee9f7fd22a6226f156653b2','exact reviewed source, preserved first natural QA RED, and native actual successor lineage');native=read(root/'first-natural-event.json');need(native['created']is True and native['forced']is False and native['deleted']is False and native['before']=='0'*40 and native['after']==revision,'exact actual first natural event')
 for v in ('22','24'):need('# pass 39'in (root/('source'+v+'.tap')).read_text()and'# fail 0'in (root/('source'+v+'.tap')).read_text()and '11/11 checks passed'in (root/('original'+v+'.log')).read_text(),'exact dual source39 and original11')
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
    # Exclude alternative cancellation paths before genuine departure.
    intervening=[x for x in e if dn[0]['ordinal']<x['ordinal']<up[0]['ordinal']and x['trusted']]
    need(not any(x['type']in('pointerdown','pointerup')or x['type']in('pointercancel','pointerleave','lostpointercapture')and x.get('pointerId')==dn[0]['pointerId']or x['type']=='pointermove'and x.get('pointerId')==dn[0]['pointerId']and (x['id']!=DESK or x.get('primary')is not True or math.hypot(x['x']-dn[0]['x'],x['y']-dn[0]['y'])>5 or t!='touch'and x.get('buttons')!=1)or x['type']=='wheel'and x['id']==DESK or x['type']in('click','change','input','storage','webglcontextlost','webglcontextrestored') for x in intervening),'no alternative trusted cancellation before or after isolated focus departure')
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
   a,z=snap[q['before']],snap[q['after']];e=packet_evidence(a,transport);iv=[x for x in e['interventions']if a['ordinal']<x['ordinal']<z['ordinal']and x['kind']=='nativeEventLayout'];need(len(iv)==1 and iv[0]['canvas']==DOC and iv[0]['target']=='themeToggle'and any(x['eventToken']==iv[0]['eventToken']and x['trusted']and x['type']=='click'and x['id']=='themeToggle'for x in e['events']),'native trusted layout change before source theme handler')
   iv=iv[0];arms=[x for x in e['interventions']if x['kind']=='armLayout'and x['ordinal']==iv['armOrdinal']];evt=[x for x in e['events']if x['eventToken']==iv['eventToken']and x['stage']=='early'];need(len(arms)==len(evt)==1 and a['ordinal']<arms[0]['ordinal']<evt[0]['ordinal']<iv['ordinal']<z['ordinal']and arms[0]['css']==iv['css']and evt[0]['tag']=='BUTTON'and evt[0]['id']=='themeToggle'and evt[0]['currentWindow']and evt[0]['phase']==1 and iv['theme']==a['theme']and z['theme']!=a['theme']and iv['raw']==a['raw']==z['raw']and iv['writes']==a['writes']==z['writes'],'exact armed trusted source layout event and unchanged raw custody')
   for k in ('width','height'):need(iv['before'][k]==a['graphics'][DOC]['rect'][k]and iv['after'][k]==z['graphics'][DOC]['rect'][k],'actual intervening native canvas CSS dimension receipt')
   ops=[x for x in e['frames']if x['id']==DOC and iv['ordinal']<x['ordinal']<z['ordinal']]
   if q['name']=='collapsed':need(iv['css']=={'display':'none'}and iv['after']['width']==iv['after']['height']==0 and z['documentary']['ready']is None and z['graphics'][DOC]['draws']==a['graphics'][DOC]['draws']and not ops,'native published wrapper cannot clear/draw zero canvas')
   else:
    width=242.4 if q['name']=='positive'else 242.8;need(abs(iv['after']['width']-width)<=1/64 and iv['after']['height']==300 and z['documentary']['ready']=='true'and z['graphics'][DOC]['backing']==[242,300]and z['graphics'][DOC]['badDraws']==a['graphics'][DOC]['badDraws']and any(x['kind']=='clear'for x in ops)and any(x['kind']=='draw'for x in ops)and all(x['valid']and x['actual']==[242,300]for x in ops),'exact actual fractional positive native source clear/draw and backing')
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
  need(ak=={'viewport':3}and {x['name']for x in actions}=={'collapsed','positive','fractional'},'complete actual viewport');a,z=snap['viewport-collapsed:before'],snap['viewport-return'];e=packet_evidence(a,transport);clear=[x for x in e['interventions']if x['kind']=='clearLayout'];need(len(clear)==1 and clear[0]['ordinal']<z['ordinal']and z['documentary']['ready']=='true'and z['theme']=='light'and z['raw']==a['raw']and z['writes']==a['writes']and all(z['graphics'][DOC]['rect'][k]==a['graphics'][DOC]['rect'][k]for k in ('width','height'))and z['graphics'][DOC]['backing']==a['graphics'][DOC]['backing'],'exact actual original layout restored and valid redraw')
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
 rect={'x':10,'y':20,'width':242.8,'height':300,'right':252.8,'bottom':320};matte={'light':[.9,.8,.7,1]};op=dict(ordinal=1,id=DOC,context=1,kind='draw',method='drawElements',frame=0,rect=rect,ratio=1,expected=[242,300],actual=[242,300],nativeLost=False,valid=True,color=matte['light'],viewport=[0,0,243,300],theme='light',sourceBound=True,currentCanvas=True);ev=dict(frames=[op],stats={DOC:dict(clears=0,draws=1,badDraws=0,frame=0,operations=1)});pos(frame_check(ev,matte)[DOC]['draws']==1,'exact fractional CSS floor backing and rounded native r182 viewport')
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
 clear=dict(op,kind='clear',method='clear',frame=1,sourceBound=False,actual=[300,150],valid=False,stack='at http://127.0.0.1:9/_astro/three.js:1:22');setup=dict(frames=[clear],stats={DOC:dict(clears=1,draws=0,badDraws=0,frame=1,operations=1)});pos(frame_check(setup,matte)[DOC]['clears']==1,'positive native setup clear distinct from admitted draw')
 for fields in ({'nativeLost':True},{'rect':dict(rect,width=0,height=0,right=10,bottom=20),'expected':[0,0]},{'sourceBound':True},{'currentCanvas':False}):
  q=copy.deepcopy(setup);q['frames'][0].update(fields);neg(lambda q=q:frame_check(q,matte),'reviewer invalid lost/zero/current render clear')
 f=1/math.tan(math.radians(39)/2);aspect=242.8/300;n=.001;far=4;C=-(far+n)/(far-n);E=-2*far*n/(far-n);cam=dict(kind='documentary',rendererCanvas=DOC,nativeLost=False,rect=rect,backing=[242,300],pixelRatio=1,aspect=aspect,fov=39,zoom=1,projection=[f/aspect,0,0,0,0,f,0,0,0,0,C,-1,0,0,E,0],inverse=[aspect/f,0,0,0,0,1/f,0,0,0,0,0,1/E,0,0,-1,C/E],matrix=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1],position=[0,0,1],scene='scene',camera='camera')
 pos(camera_check(cam,'documentary'),'actual source reciprocal perspective modeled contract')
 for field,value in [('backing',[243,300]),('aspect',1),('zoom',2),('position',[0,0,2]),('nativeLost',True),('rendererCanvas',DESK),('inverse',[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]),('matrix',[-1,0,0,0,0,1,0,0,0,0,1,0,0,0,1,1])]:
  q=copy.deepcopy(cam);q[field]=value;neg(lambda q=q:camera_check(q,'documentary'),'camera '+field)
 event=dict(stage='early',type='pointerdown',id=DOC,tag='CANVAS',trusted=True,primary=True,pointerType='mouse',currentWindow=True,phase=1,targetWindow=False,targetDocument=False,canvasCurrent=True,canvasLost=False,pointOwnsCanvas=True,pointOwner=DOC,context=1,pointerId=3,button=0,buttons=1,x=100,y=120,camera=cam);pos(ptr([event],'mouse',DOC,100,120,'pointerdown',cam)==[event],'typed actual pointer witness')
 for field,value in [('tag','DIV'),('phase',0),('pointerId','3'),('context',None),('canvasCurrent',False),('canvasLost',True),('pointOwner','foreign'),('primary',False),('trusted',False),('buttons',0)]:
  q=copy.deepcopy(event);q[field]=value;neg(lambda q=q:need(ptr([q],'mouse',DOC,100,120,'pointerdown',cam),'forbidden native pointer'),'pointer '+field)
 # Exact native generated-body URL and source parent graph.
 origin='http://127.0.0.1:4000';path='/_astro/owned.js';url=origin+path;raw=b'export const value=1;';receipt=dict(path=path,bytes=len(raw),sha256=SHA(raw),representation='UTF8');request=dict(url=url,method='GET',loaderId='loader',frameId='frame',timestamp=1,type='Script',documentURL=origin+ROUTE,initiator={'type':'parser','url':origin+ROUTE});response=dict(url=url,status=200,loaderId='loader',frameId='frame',timestamp=2);finished={'bytes':len(raw)+100,'time':3};edge=dict(parent=ENTRY,path=path,url=path,kind='html-script');build={ENTRY:dict(edges=[edge]),path:dict(bytes=len(raw),sha256=SHA(raw),edges=[])};closure=reachable(build,ENTRY);pos(closure=={ENTRY,path},'actual syntax dependency graph')
 check_resource(request,response,finished,receipt,receipt,origin,build,closure,{});positive+=1
 for target,field,value in [('request','method','POST'),('response','status',404),('response','frameId','wrong'),('finished','time',.1),('body','sha256','0'*64),('server','bytes',2),('built','sha256','f'*64)]:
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
  e=dict(documentToken=token,timeOrigin=1000,initialTime=start,seedReceipt=seedReceipt,initialRaw=raw,writes=list(writes),interventions=list(drivers),events=list(events),leaseEvents=[],nativeHits=[],blobs=[],fileReads=[])
  p=dict(id=pid,label=label,browserContextId='native-context',targetId='target'+str(pid),documents=[dict(frame=dict(loaderId=key,url=url),terminal=t,evidence=e)])
  return p,t
 def mutation(before,after,ordinal,time,kind=None):
  w=dict(before=before,after=after,ordinal=ordinal,time=time,beforeUnits=units(before),afterUnits=units(after),writes=0)
  if kind:w['kind']=kind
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
 # Exact separate integrity peer uses the actual noncanonical UTF-16 seed
 # (NUL plus lone high surrogate) and the one authorized recovery mutation.
 corrupt='wrong\\x00\\ud800\\n';recovered=canonical(dict(state(None),revision=2,fixture='gaps'))
 e=[dict(storage(corrupt,recovered,recovered,1,8),storageURL=origin+'/qa-peer.html')]
 p0,t0=rh_doc(0,'bad-storage',corrupt,1,10,recovered,True,events=e);p0['documents'][0]['evidence']['seedReceipt'].update(requested=corrupt,before=None)
 p1,t1=rh_doc(1,'integrity-peer',corrupt,4,10,recovered,drivers=[mutation(corrupt,recovered,1,6,'driverRaw')]);p1['documents'][0]['frame']['url']=origin+'/qa-peer.html'
 ss={t0['name']:t0,t1['name']:t1};pos(raw_history([p0,p1],ss,'integrity'),'exact lossless corrupt seed and actual peer corrected current raw')
 q=copy.deepcopy([p0,p1]);q[1]['documents'][0]['evidence']['interventions'][0]['afterUnits']=[];neg(lambda:raw_history(q,ss,'integrity'),'forged peer UTF16 raw')
 q=copy.deepcopy([p0,p1]);q[0]['documents'][0]['evidence']['seedReceipt']['requested']='wrong';neg(lambda:raw_history(q,ss,'integrity'),'forged lossless seed')
 # Finite HTML/CSS role-specific parent relationships.
 q=dict(request,type='Image');neg(lambda:edge_owner(q,path,path,doc,['root','x'],req,build,origin),'HTML script cannot own Image')
 css='/_astro/owned.css';font='/fonts/owned.woff2';cu=origin+css;fu=origin+font
 cssedge=dict(parent=css,path=font,url=font,raw=font,kind='css-url',line=1,column=0)
 cq=dict(url=fu,type='Font',timestamp=3,initiator={'type':'parser','url':cu});cr={'root':dict(url=origin+ROUTE,timestamp=1),'css':dict(url=cu,timestamp=2),'font':cq};cb={css:dict(edges=[cssedge]),font:dict(edges=[])}
 edge_owner(cq,font,font,doc,list(cr),cr,cb,origin);positive+=1
 neg(lambda:edge_owner(dict(cq,type='Image'),font,font,doc,list(cr),cr,cb,origin),'CSS font edge cannot own Image')
 neg(lambda:edge_owner(dict(cq,initiator=dict(cq['initiator'],url=cu+'?alias=1')),font,font,doc,list(cr),cr,cb,origin),'CSS parent query alias')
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
