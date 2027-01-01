"""Independent actual native evidence for a fictional dry record exhibit."""
import argparse,base64,hashlib,io,json,math,pathlib,re,sys,urllib.parse,subprocess
from collections import Counter
from PIL import Image,ImageFont,ImageDraw
from ray import nearest,ray,poster_points
ROOT='/equipment-prototypes/07-13/current/';ENTRY=ROOT+'index.html';KEY='bts.07-13.dry-fictional-inventory.v1';BRANCH='refs/heads/equipment/qa-07-13-worthington-fifth-f1f7b2';DOC='ls0713-model';CASES=('normal','pointer','focus','authority','consent','gl','lifecycle','integrity','viewport','visual','narrow_320','narrow_390','narrow_768')
PEER=b'<!doctype html><meta charset="utf-8"><title>Worthington QA peer only</title><p>Independent fictional storage peer.</p>\n'
SHA=lambda b:hashlib.sha256(b).hexdigest()
def need(x,m):
 if not x:raise AssertionError(m)
def read(p):return json.loads(pathlib.Path(p).read_text())
def units(s):
 if s is None:return None
 b=s.encode('utf-16-le','surrogatepass');return [int.from_bytes(b[i:i+2],'little')for i in range(0,len(b),2)]
def canon(x):return json.dumps(x,separators=(',',':'),ensure_ascii=True)
IDS=['V%02d'%i for i in range(1,25)];TRAYS=['T1','T2','T3','T4'];BATCHES=['B-A','B-B','B-C','B-D'];SLOTS=[t+'-'+r+str(c)for t in TRAYS for r in 'ABC'for c in range(1,5)]
VIALS=[dict(id=v,batch=BATCHES[i%4],initial=SLOTS[(i//6)*12+i%6])for i,v in enumerate(IDS)]
FLAGS={'documentaryExterior':True,'fictionalDryIndex':True,'physicalOperation':False,'calibrated':False,'biological':False,'cryogen':False,'installedInterior':False}
SOURCES={'external':{'path':'/equipment/07-13/worthington-ls6000-static.glb','sha256':'f9a6ab3a0ebf48b8493baaf44d13e4c2def9bee8c3fc9374a48ccc51cfc09ddd'},'poster':{'path':'/equipment/07-13/solver.mjs','sha256':'b107621354646a7ee4f5e427e5135cc51201bd20a16d44bd3ba590c0a1370913'}}
def replay(es):
 need(type(es)is list and len(es)<=256,'exact fictional journal event roster');pos={v['id']:v['initial']for v in VIALS};selected='V01';slot=VIALS[0]['initial'];pending=None;sealed=False
 for i,e in enumerate(es):
  need(type(e)is dict and list(e)==['action','value']and not sealed,'exact admissible typed journal');a,v=e['action'],e['value'];need(i<255 or a=='seal','journal terminal bound')
  if a=='select':
   need(v in IDS and (not pending or pending['id']==v),'exact immutable selection');selected=v;slot=pos[v]if pos[v]is not None else pending['origin']
  elif a=='slot':
   need(v in SLOTS,'exact fictional slot');slot=v;found=[id for id in IDS if pos[id]==v]
   if found and not pending:selected=found[0]
  elif a=='retrieve':
   need(v is None and pending is None and pos[selected]is not None,'one actual fictional checkout');pending=dict(id=selected,origin=pos[selected]);slot=pending['origin'];pos[selected]=None
  elif a in ('place','return'):
   need(pending and (v in SLOTS if a=='place'else v is None),'exact pending placement/return');target=v if a=='place'else pending['origin'];need(target not in pos.values(),'no occupied slot overwrite');pos[pending['id']]=target;selected=pending['id'];slot=target;pending=None
  elif a=='seal':need(v is None and pending is None,'no checked out sealed inventory');sealed=True
  else:need(False,'unknown source event')
  stored=[x for x in pos.values()if x is not None];need(len(stored)+bool(pending)==24 and len(set(stored))==len(stored),'exact conserved immutable records')
 return dict(sequence=len(es),sealed=sealed,selected=selected,slot=slot,pending=pending,positions=pos)
def encode(es):return canon(dict(schema=KEY,fixture='DRY-INDEX-24',flags=FLAGS,sources=SOURCES,events=es,checkpoint=replay(es)))
def state(raw):
 if raw is None:return replay([]),[]
 x=json.loads(raw);need(type(x)is dict and 'events'in x and raw==encode(x['events']),'exact canonical independently replayed journal');return replay(x['events']),x['events']
def report(raw):
 s,es=state(raw);records=[dict(v,location=s['positions'][v['id']],status='checked-out'if s['positions'][v['id']]is None else'indexed')for v in VIALS];stored=sum(x['location']is not None for x in records);trays=[dict(tray=t,occupied=sum(x['location']is not None and x['location'].startswith(t+'-')for x in records),capacity=12)for t in TRAYS];batches=[dict(batch=b,total=sum(x['batch']==b for x in records),indexed=sum(x['batch']==b and x['status']=='indexed'for x in records),checkedOut=sum(x['batch']==b and x['status']=='checked-out'for x in records))for b in BATCHES]
 return dict(schema='bts.07-13.dry-fictional-inventory-report.v1',authoritative=False,fixture='DRY-INDEX-24',flags=FLAGS,sequence=s['sequence'],sealed=s['sealed'],stored=stored,checkedOut=int(bool(s['pending'])),capacity=48,vacant=48-stored,selected=s['selected'],selectedSlot=s['slot'],pending=s['pending'],records=records,trays=trays,batches=batches)
def equal(a,b,t=2e-9):
 if isinstance(a,bool)or isinstance(b,bool):return a is b
 if isinstance(a,(int,float))and isinstance(b,(int,float)):return math.isfinite(a)and math.isfinite(b)and abs(a-b)<=t*max(1,abs(a),abs(b))
 if type(a)!=type(b):return False
 if isinstance(a,list):return len(a)==len(b)and all(equal(x,y,t)for x,y in zip(a,b))
 if isinstance(a,dict):return a.keys()==b.keys()and all(equal(a[k],b[k],t)for k in a)
 return a==b
def source_path(u,origin):
 x=urllib.parse.urlsplit(u);o=urllib.parse.urlsplit(origin);need(x.scheme==o.scheme and x.netloc==o.netloc and not x.fragment and not x.username and not x.password and urllib.parse.unquote(x.path)==x.path and '..'not in x.path.split('/')and '\\'not in x.path,'exact native same-origin resource');return (x.path+'index.html'if x.path.endswith('/')else x.path,x.path+('?' +x.query if x.query else''))
def stack_site(stack,site,origin,query=''):
 need(type(stack)is str and stack.splitlines()[0]=='Error','actual native V8 stack header')
 loc=re.escape(origin+site['path']+query)+r':([1-9]\d*):([1-9]\d*)';matches=[]
 for line in stack.splitlines()[1:]:
  m=re.fullmatch(r'\s*at (?:[^()\r\n]+ \('+loc+r'\)|'+loc+r')\s*',line)
  if m:matches.append((int(m[1]or m[3]),int(m[2]or m[4])))
 need(any(l==site['line']+1 and site['column']+1<=c<=site['endColumn']+1 for l,c in matches),'exact native compiled source callsite');return True
def native_initiators(i):
 rows=[];st=i.get('stack')
 while st:rows.extend(st.get('callFrames',[]));st=st.get('parent')
 if i.get('url'):rows.append(dict(url=i['url'],lineNumber=i.get('lineNumber'),columnNumber=i.get('columnNumber')))
 return rows
def edge_owner(r,path,url,origin,docurl,live,pub):
 graph=pub['files'];i=r['initiator'];frames=native_initiators(i);kind=i.get('type');typ=r['type']
 if path in (ENTRY,'/qa-peer.html'):need(typ=='Document'and r['url']==docurl and url in live.get(path,set()),'exact current document native owner');return
 if path in ('/favicon.ico','/favicon-16.png','/favicon-32.png')and typ in ('Image','Other')and kind=='other'and not frames:
  dp,du=source_path(docurl,origin);need(dp in live and du in live[dp]and url==path,'exact current browser icon owner');return
 candidates=[e for parent,w in graph.items()for e in w['edges']if e['parent']==parent and e['path']==path and e['url']==url]
 def parent_loaded(e,f):
  try:p,u=source_path(f.get('url',''),origin)
  except AssertionError:return False
  return p==e['parent']and u in live.get(p,set())
 if path in ('/equipment/07-13/worthington-ls6000-static.glb','/equipment/07-13/solver.mjs'):
  site=next(s for s in pub['sites']if s['kind']=='fetch');need(typ=='Fetch'and kind=='script'and url==path and any(parent_loaded({'parent':site['path']},f)and f.get('lineNumber')==site['line']and site['column']<=f.get('columnNumber',-1)<=site['endColumn']for f in frames),'exact actual pinned verifiedBytes source fetch current module and coordinate');return
 for e in candidates:
  rel=e['kind'];parent=e['parent']
  if rel=='css-url'and typ=='Font'and kind=='other'and not frames and live.get(parent)and path.startswith('/fonts/'):return
  if rel=='image'and typ=='Image'and kind=='other'and not frames and parent==ENTRY and ROOT in live.get(ENTRY,set()):return
  for f in frames:
   if not parent_loaded(e,f):continue
   if rel in ('esm-static','esm-dynamic')and typ=='Script'and kind=='script'and f.get('lineNumber')==e['line']and e['column']<=f.get('columnNumber',-1)<=e['endColumn']:return
   if rel in ('script','modulepreload')and typ=='Script'and kind in ('parser','script'):return
   if rel=='stylesheet'and typ=='Stylesheet'and kind in ('parser','script'):return
   if rel=='image'and typ=='Image'and kind in ('parser','script','other'):return
   if rel=='css-url'and typ=='Font'and kind in ('parser','script','other'):return
   if rel=='icon'and typ in ('Image','Other')and kind in ('parser','other'):return
 need(False,'native request owner not exact independently rebuilt source edge '+url)
def transport_body(path,urlq,r,body,want):
 need(want and body['path']==path and body['representation']in ('base64','UTF8'),'exact native body representation owner '+path)
 if (body['bytes'],body['sha256'])==(want['bytes'],want['sha256']):return True
 # CDP UTF8 decoding consumes the single pinned BOM of this original
 # vendor script. Never strip arbitrary resource bytes or weaken raw pins.
 need(path==urlq=='/vendor/three/OrbitControls.js' and r['type']=='Script'and body['representation']=='UTF8'and (want['bytes'],want['sha256'],want['sourceBytes'],want['sourceSha256'])==(38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48',38797,'6b8f8278099ee184d09dbfdb639304a8510cc00a548be9050536f68db0101f48'),'only exact original UTF8 BOM vendor Script representation')
 raw=pathlib.Path('public'+path).read_bytes();need((len(raw),SHA(raw))==(want['bytes'],want['sha256'])and raw[:3]==b'\xef\xbb\xbf'and raw[3:6]!=b'\xef\xbb\xbf'and raw[3:].decode('utf-8').encode()==raw[3:]and (body['bytes'],body['sha256'])==(len(raw)-3,SHA(raw[3:]))==(38794,'a5844d3cda630c78ea4f6c55ee11a0bd2172ba9a79cafec6e3fa35ccb3157991'),'exact one original BOM decoded by current native CDP UTF8 text')
 return True
def lexical_wire(wire,binding):
 def unique_pairs(pairs):
  out={}
  for k,v in pairs:
   need(k not in out,'actual JSON.stringify cannot emit duplicate object members');out[k]=v
  return out
 def impossible_constant(v):need(False,'actual JSON.stringify cannot emit a non-JSON numeric constant')
 need(type(wire)is str and type(binding)is dict and json.loads(wire,object_pairs_hook=unique_pairs,parse_constant=impossible_constant)==binding,'actual lossless native lexical JSON representation')
 # The JSON string crossing CDP must preserve every retained UTF16 companion
 # field, including the forensic lone surrogate; no replacement character.
 def check(v):
  if type(v)is dict:
   for k,val in v.items():
    if k.endswith('Units') and k[:-5] in v:need(val==units(v[k[:-5]]),'native lexical string exact UTF16 code units')
    check(val)
  elif type(v)is list:
   for x in v:check(x)
 check(binding);return True
def physical_pause_proof(x,st,origin):
 # Top-frame CDP location and instrumentation payload are independent native
 # witnesses; parsed identity alone does not establish live source ownership.
 loc=x['location'];need(type(loc)is dict and set(loc)=={'scriptId','lineNumber','columnNumber'} and type(loc['scriptId'])is str and bool(loc['scriptId']) and all(type(loc[k])is int and loc[k]>=0 for k in ('lineNumber','columnNumber')),'actual typed nonnegative native top-frame pause location')
 sid=loc['scriptId'];need(type(x['frameEventOrdinal'])is int and x['frameEventOrdinal']==st['ordinal'] and st['root'] is not None and not st['pending'] and sid in st['scripts'],'native paused callback current committed cached root and observed parsed top script')
 sc,si=st['scripts'][sid];cid=sc['executionContextId'];need(cid in st['live'],'actual paused top script owns a still-live native context')
 ctx,ci=st['live'][cid];aux=ctx['auxData'];f=st['root']
 need(st['ordinal']<ci<si and ctx['origin']==origin and f['url'] in (origin+ROOT,origin+'/qa-peer.html') and sc['executionContextAuxData']==aux and aux['frameId']==f['id'] and (aux['isDefault'] is True and aux.get('type')=='default' or aux['isDefault'] is False and aux.get('type')=='isolated'),'actual current committed root default or isolated native context owns parsed paused top script')
 if x['reason']=='instrumentation':
  data=x['data'];need(type(data)is dict and set(data)=={'scriptId','url'} and type(data['scriptId'])is str and type(data['url'])is str and data['scriptId']==sid and data['url']==sc['url'] and x['hitBreakpoints']==[],'actual instrumentation payload matches native top script/location and parsed URL without lexical hits')
 return sc,si

def active_pause_proof(ps):
 # CDP event callbacks may re-enter during a pending earlier resume command.
 # Rebuild newest callback ownership, not response-stack ownership.
 events=sorted([(x[k],kind,x)for x in ps for k,kind in (('observedNs',0),('resumedNs',1))],key=lambda v:(v[0],v[1]))
 need(len({t for t,_,_ in events})==len(events),'exact distinct native pause and resume-return callback observations')
 active=None
 for _,kind,x in events:
  if kind==0:
   need((x['previousActivePauseOrdinal'] is None or type(x['previousActivePauseOrdinal'])is int)and x['previousActivePauseOrdinal']==active,'actual native pause callback observes exact earlier still-active ordinal');active=x['ordinal']
  else:
   if active==x['ordinal']:active=None
   need((x['activePauseOrdinalAfterResume'] is None or type(x['activePauseOrdinalAfterResume'])is int)and x['activePauseOrdinalAfterResume']==active and x['pausedAfterResume'] is (active is not None),'actual native resume response retires only own current callback, preserving newer active callback')
 need(active is None,'actual terminal native pause ownership fully retired')
 return True

def unpaused_query_proof(ps,call,returned):
 # An earlier resume response may be pending after a nested newer pause
 # has resumed. Rebuild the newest token at the actual query invocation
 # and after its response instead of conflating response-stack lifetime
 # with an active native pause.
 need(type(call)is int and type(returned)is int and 0<call<returned,'typed actual Page tree query invocation and receipt chronology')
 timeline=sorted([(x[k],kind,x)for x in ps for k,kind in (('observedNs',0),('resumedNs',1))],key=lambda v:(v[0],v[1]))
 need(not any(t in (call,returned)for t,_,_ in timeline),'distinct Page tree query clocks and physical callback observations')
 def active_at(clock):
  active=None
  for t,kind,x in timeline:
   if t>=clock:break
   if kind==0:active=x['ordinal']
   elif active==x['ordinal']:active=None
  return active
 need(active_at(call)is None and active_at(returned)is None,'actual Page tree query invocation and response observed without current active debugger pause token')
 return True

def navigation_proof(p,pub,appURL):
 # Rebuild native cache from original CDP callback receipts, not a paused Page query.
 origin=p['origin'];rows=p['frameEvents'];need(isinstance(rows,list)and rows and [v['ordinal']for v in rows]==list(range(1,len(rows)+1))and all(type(v['ordinal'])is int and type(v['observedNs'])is int and v['observedNs']>0 and set(v)=={'kind','ordinal','observedNs','params'} for v in rows)and all(a['observedNs']<b['observedNs']for a,b in zip(rows,rows[1:])),'exact ordered native frame/context/script callbacks')
 root=None;rootOrdinal=None;pending=False;initial=None;live={};scripts={};commits=[];confirms=[];history=[]
 def identity(f):return (f['id'],f['loaderId'],f['url'])
 def frame_valid(f):
  need(type(f)is dict and all(type(f.get(k))is str and f[k]for k in ('id','loaderId','url')),'typed actual CDP frame identity')
  return f
 def frame_tree(params):return frame_valid(params['frameTree']['frame'])
 allowed={'initialTree','Page.frameNavigated','Page.frameStartedLoading','Page.frameDetached','Page.navigatedWithinDocument','Runtime.executionContextCreated','Runtime.executionContextDestroyed','Runtime.executionContextsCleared','Debugger.scriptParsed','unpausedTreeConfirm'}
 for row in rows:
  k=row['kind'];v=row['params'];i=row['ordinal'];need(k in allowed and type(v)is dict,'complete known native frame cache event kinds')
  if k in ('initialTree','Page.frameNavigated'):
   f=frame_tree(v)if k=='initialTree'else frame_valid(v['frame'])
   if k=='initialTree':
    need(initial is None and 'parentId'not in f and f['url']=='about:blank'and not commits and not live and not scripts,'exact one pristine native root tree before source debugger/navigation');initial=dict(f)
    if root is not None:need(identity(root)==identity(f),'pristine native initial tree matches any earlier top-frame callback')
    else:root=dict(f);rootOrdinal=i;pending=False
   elif 'parentId'not in f:
    if initial is None:need(f['url']=='about:blank'and not commits,'only pristine native root event before initial tree')
    else:
     need(f['id']==initial['id'] and f['url']in (origin+ROOT,origin+'/qa-peer.html')and f['loaderId']!=initial['loaderId']and f['loaderId']not in {x['params']['frame']['loaderId']for x in commits},'exact unique actual top source/peer navigation loader')
     commits.append(row)
    root=dict(f);rootOrdinal=i;pending=False
  elif k in ('Page.frameStartedLoading','Page.frameDetached','Page.navigatedWithinDocument'):
   need(type(v.get('frameId'))is str and v['frameId'],'typed native frame callback identity')
   if root is not None and v['frameId']==root['id']:
    if k=='Page.frameStartedLoading':pending=True
    elif k=='Page.frameDetached':root=None;rootOrdinal=None;pending=True
    else:
     need(type(v.get('url'))is str and bool(v['url']),'actual same-document native frame URL')
     root=dict(root,url=v['url']);rootOrdinal=i
  elif k=='Runtime.executionContextCreated':
   ctx=v['context'];cid=ctx['id'];aux=ctx['auxData'];need(type(cid)is int and cid>0 and cid not in live and type(ctx['origin'])is str and type(aux.get('isDefault'))is bool and type(aux.get('frameId'))is str and bool(aux['frameId']),'exact unique current native execution context created');live[cid]=(ctx,i)
  elif k=='Runtime.executionContextDestroyed':
   cid=v['executionContextId'];need(type(cid)is int and cid>0,'typed native execution context retirement');live.pop(cid,None)
  elif k=='Runtime.executionContextsCleared':need(v=={},'actual whole native execution-context clearing');live.clear()
  elif k=='Debugger.scriptParsed':
   need(all(x in v for x in ('scriptId','url','isModule','executionContextId','executionContextAuxData','hash'))and type(v['scriptId'])is str and bool(v['scriptId'])and v['scriptId']not in scripts and type(v['url'])is str and type(v['executionContextId'])is int and type(v['hash'])is str and bool(v['hash']),'exact native parsed script identity')
   scripts[v['scriptId']]=(v,i)
  else:
   need(set(v)=={'tree','frameEventOrdinal','queryCallNs'} and type(v['queryCallNs'])is int and initial is not None and root is not None and not pending and type(v['frameEventOrdinal'])is int and v['frameEventOrdinal']==rootOrdinal and rows[rootOrdinal-1]['kind']=='Page.frameNavigated'and identity(frame_tree(v['tree']))==identity(root),'unpaused exact native frame tree independently corroborates cached top navigation')
   confirms.append(row)
  history.append(dict(root=None if root is None else dict(root),ordinal=rootOrdinal,pending=pending,live=dict(live),scripts=dict(scripts)))
 need(initial is not None and root is not None and not pending and p['frameCache']==root and p['frameCacheOrdinal']==rootOrdinal and p['framePending'] is False and p['paused'] is False and p['activePauseOrdinal'] is None and p['instrumentation'] is None and p['live']=={str(k):v[0]for k,v in live.items()} and [v['params']for v in rows if v['kind']=='Debugger.scriptParsed']==p['scripts'],'exact terminal native cache, live contexts, and complete script receipt roster')
 ds=p['documents'];bs=p['bootstraps'];need(len(commits)==len(confirms)==len(ds)==len(bs),'exact one native top commit and unpaused tree corroboration for every source or peer document')
 for event,confirm,d,b in zip(commits,confirms,ds,bs):
  f=event['params']['frame'];v=confirm['params'];need(d['frame']==f and b['frame']==f['id']and b['loader']==f['loaderId'] and type(b['frameEventOrdinal'])is int and type(b['treeConfirmOrdinal'])is int and b['frameEventOrdinal']==event['ordinal']==v['frameEventOrdinal']and b['treeConfirmOrdinal']==confirm['ordinal'] and event['ordinal']<confirm['ordinal'],'actual bootstrap/current document bound to native commit and after-unpaused tree receipt')
  st=history[confirm['ordinal']-1];ctxs=[x for x in st['live'].values()if x[0]['auxData']['isDefault']is True and x[0]['auxData']['frameId']==f['id']]
  need(len(ctxs)==1 and ctxs[0][0]==b['context'] and event['ordinal']<ctxs[0][1]<confirm['ordinal'],'actual unique source or peer default context created after native commit and before unpaused tree')
 ps=p['pauseEvents'];need(isinstance(ps,list)and [x['ordinal']for x in ps]==list(range(1,len(ps)+1))and all(type(x['ordinal'])is int and type(x['observedNs'])is int and type(x['resumeCallNs'])is int and type(x['resumedNs'])is int and 0<x['observedNs']<x['resumeCallNs']<=x['resumedNs'] and x['resume']=={} and 'resumeError'not in x and x['reason']in ('instrumentation','other') and type(x['hitBreakpoints'])is list for x in ps)and all(a['resumeCallNs']<b['observedNs']for a,b in zip(ps,ps[1:])),'actual complete chronological native pause/resume callback responses')
 need(active_pause_proof(ps),'exact complete native callback active-token ledger')
 for v in confirms:
  c=v['params']['queryCallNs'];need(rows[v['params']['frameEventOrdinal']-1]['observedNs']<c<v['observedNs'],'actual post-commit native Page tree query invocation precedes retained response')
  need(unpaused_query_proof(ps,c,v['observedNs']),'actual current physical debugger token idle at Page query invocation and response')
 def current_before(clock):
  ix=max([v['ordinal']for v in rows if v['observedNs']<=clock],default=0);need(ix>0,'actual native cache exists before pause');return history[ix-1]
 sourcePauses=[];allInstrumentation=[]
 for x in ps:
  st=current_before(x['observedNs']);sc,si=physical_pause_proof(x,st,origin)
  f=st['root'];cid=sc['executionContextId'];ci=st['live'][cid][1];need((x['frame'],x['loader'],x['url'])==(f['id'],f['loaderId'],f['url']) and type(x['executionContextId'])is int and x['executionContextId']==cid and type(x['contextEventOrdinal'])is int and x['contextEventOrdinal']==ci and type(x['scriptEventOrdinal'])is int and x['scriptEventOrdinal']==si,'actual physical pause producer cache identity exactly corroborated by independent native replay')
  if x['reason']=='instrumentation':allInstrumentation.append((x,st,sc,si))
  if sc['url']==origin+appURL:sourcePauses.append((x,st,sc,si))
  else:need(x['reason']=='instrumentation'and not x['hitBreakpoints'],'unrelated native instrumentation pause resumed without any source lexical hit')
 timeline=p['debugTimeline'];need([x['ordinal']for x in timeline]==list(range(1,len(timeline)+1))and all(type(x['ordinal'])is int and x['kind']in ('arm','instrumentation','pause')for x in timeline),'exact native script debugger timeline')
 source=[x for x in timeline if x['kind']!='arm'];need(len(source)==len(sourcePauses),'actual source instrumentation/lexical timeline exhaustively joins physical pause/resume callbacks')
 receipts=[v for k in ('bindings','hits','fileScopes','modalScopes','acceptScopes')for v in p[k]];need(len(receipts)==sum(v['kind']=='pause'for v in source) and sorted(v['debugOrdinal']for v in receipts)==sorted(v['ordinal']for v in source if v['kind']=='pause'),'complete actual source lexical receipt roster in physical native timeline');activeArm=None
 physicalByOrdinal={r['ordinal']:rec for r,rec in zip(source,sourcePauses)}
 sourceDoc={d['frame']['loaderId']:d for d in ds if d['frame']['url']==origin+ROOT};intervals={}
 for r in timeline:
  if r['kind']=='arm':
   prev=r['previousFrame'];ni=prev['navigationOrdinal'];need(type(ni)is int and 1<=ni<=len(rows),'bounded previous native frame arm event');old=history[ni-1]
   need(old['root'] is not None and not old['pending'] and type(prev['frameEventOrdinal'])is int and prev['frameEventOrdinal']==old['ordinal']and (prev['id'],prev['loaderId'],prev['url'])==identity(old['root']),'actual cached prior frame/loader at instrumentation arm')
   need(type(r['armedNs'])is int and r['armedNs']>rows[ni-1]['observedNs'] and type(r['breakpointId'])is str and bool(r['breakpointId']) and r['armResponse']=={'breakpointId':r['breakpointId']},'actual successful native instrumentation arm response and monotonic receipt after prior cached frame')
   activeArm=r;continue
  ph,st,sc,si=physicalByOrdinal[r['ordinal']];fi,ci,xi=(r[k]for k in ('frameEventOrdinal','contextEventOrdinal','scriptEventOrdinal'));need(all(type(k)is int for k in (fi,ci,xi))and 0<fi<ci<xi<=len(rows)and xi==si and fi==st['ordinal']==ph['frameEventOrdinal']and not st['pending']and rows[fi-1]['kind']=='Page.frameNavigated'and st['root']==rows[fi-1]['params']['frame'],'current exact actual committed source frame/context/script chronology at paused callback')
  f=st['root'];ctxs=[v for v in st['live'].values()if v[0]['auxData']['isDefault']is True and v[0]['auxData']['frameId']==f['id']];need(len(ctxs)==1,'exact one live default source context at actual paused callback');ctx,cj=ctxs[0]
  want=pub['files'][ROOT+'app.mjs'];need(cj==ci and rows[ci-1]['kind']=='Runtime.executionContextCreated'and rows[ci-1]['params']['context']==ctx and ctx['origin']==origin and sc['executionContextId']==ctx['id']and sc['executionContextAuxData']==ctx['auxData']and sc['isModule']is True and sc['url']==origin+appURL and sc['hash']==want['sha256']and f['loaderId']in sourceDoc and sourceDoc[f['loaderId']]['frame']==f,'exact current native source parsed script hash and default context joined committed source document')
  need(activeArm is not None and activeArm['previousFrame']['navigationOrdinal']<fi and activeArm['previousFrame']['id']==f['id']and activeArm['previousFrame']['loaderId']!=f['loaderId']and r['frame']==f['id']and r['loader']==f['loaderId'],'exact native same root and new loader after current instrumentation arm')
  if r['kind']=='instrumentation':
   loader=f['loaderId'];need(loader not in intervals and activeArm['armedNs']<rows[fi-1]['observedNs']<ph['observedNs'] and type(r['disarmedNs'])is int and ph['observedNs']<r['disarmedNs']<ph['resumeCallNs'] and r['disarmResponse']=={},'actual successful native source instrumentation removal response while terminal app callback remains paused')
   intervals[loader]=(activeArm,ph,r)
   need(r['breakpointId']==activeArm['breakpointId']and r['reason']==ph['reason']=='instrumentation'and r['nativeData']==ph['data']and r['script']==sc and r['context']==ctx and r['url']==f['url']and (r['bytes'],r['sha256'])==(want['bytes'],want['sha256']),'actual native source arm joined exact physical instrumentation callback and rebuilt bytes')
  else:
   need(f['loaderId'] in intervals and intervals[f['loaderId']][0] is activeArm and intervals[f['loaderId']][1]['resumeCallNs']<ph['observedNs'],'actual source lexical pause only after current terminal app instrumentation removal and resume')
   hits=[q for q in receipts if q['debugOrdinal']==r['ordinal']];need(len(hits)==1 and r['reason']==ph['reason']=='other' and ph['hitBreakpoints']==[r['breakpointId']]and r['scriptId']==sc['scriptId'] and r['location']==ph['location'],'actual physical native lexical breakpoint callback bound to source timeline')
   v=hits[0];need(all(v[k]==r[k]for k in ('frameEventOrdinal','contextEventOrdinal','scriptEventOrdinal','frame','loader','breakpointId','location'))and v['script']==sc and v['context']==ctx and v['url']==f['url'] and (v['bytes'],v['sha256'])==(want['bytes'],want['sha256']),'same current native lexical receipt and exact cached frame/context/script event identity')
 arms=[r for r in timeline if r['kind']=='arm'];ins=[r for r in timeline if r['kind']=='instrumentation'];need(len(arms)==len(ins)==len(sourceDoc) and {x['loader']for x in ins}==set(sourceDoc) and (p['armFrame']==arms[-1]['previousFrame']if arms else p['armFrame'] is None),'complete native arm/source document roster and final cached prior frame')
 # No physical beforeScriptExecution callback may escape its exact source arm.
 # The one terminal app callback closes that arm; repeated genuine utility
 # scripts beforehand remain legal, but no peer or post-removal pause does.
 need(set(intervals)==set(sourceDoc),'exact current native source instrumentation lifetime per committed source loader')
 for x,st,sc,si in allInstrumentation:
  f=st['root'];loader=f['loaderId'];need(f['url']==origin+ROOT and loader in intervals,'actual instrumentation never belongs to unarmed peer or non-source document')
  ar,terminal,ir=intervals[loader];need(ar['previousFrame']['navigationOrdinal']<st['ordinal'] and ar['armedNs']<rows[st['ordinal']-1]['observedNs']<x['observedNs'] and (x is terminal if sc['url']==origin+appURL else x['resumeCallNs']<terminal['observedNs']),'all actual physical instrumentation pauses while exact current source arm is live, ending at its one terminal app')
 return True


def debugger_proof(p,d,e,pub,appURL):
 f=d['frame'];url=f['url'];rows=p['debugTimeline'];need([x['ordinal']for x in rows]==list(range(1,len(rows)+1)),'exact native ordered Debugger event receipt roster')
 receipts=[v for k in ('bindings','hits','fileScopes','modalScopes','acceptScopes') for v in p[k]if v['loader']==f['loaderId']]
 ins=[v for v in rows if v['kind']=='instrumentation'and v['loader']==f['loaderId']]
 if not url.endswith(ROOT):need(not receipts and not ins,'peer never owns native source lexical scope');return True
 need(len(ins)==1,'one actual before-script-execution native source arm per current document');i=ins[0];sc=i['script'];ctx=i['context'];want=pub['files'][ROOT+'app.mjs']
 need(i['reason']=='instrumentation'and i['frame']==f['id']and i['url']==url and sc in p['scripts']and sc['isModule']is True and sc['url']==p['origin']+appURL and ctx in d['contexts']and sc['executionContextId']==ctx['id'] and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==f['id']and ctx['origin']==p['origin'] and (i['bytes'],i['sha256'])==(want['bytes'],want['sha256']),'actual source script-ID arm exact built bytes and current native default context')
 if i['nativeData'] is not None:need(i['nativeData'].get('scriptId',sc['scriptId'])==sc['scriptId'],'actual instrumentation native script identity')
 # CDP's beforeScriptExecution breakpoint identifier names the instrumentation
 # kind, not its lifetime. A remove/set cycle can legally reuse it on reload.
 # In the source timeline the current terminal app instrumentation immediately
 # follows its own arm (ordinary utility callbacks are physical-pause rows).
 n=i['ordinal'];need(type(n)is int and 2<=n<=len(rows) and rows[n-1] is i,'actual current source instrumentation timeline position')
 arm=rows[n-2];prev=arm.get('previousFrame',{});need(arm['kind']=='arm' and arm['ordinal']==n-1 and arm['breakpointId']==i['breakpointId'] and prev.get('id')==f['id'] and type(prev.get('loaderId'))is str and bool(prev['loaderId']) and prev['loaderId']!=f['loaderId'] and type(prev.get('navigationOrdinal'))is int and type(i['frameEventOrdinal'])is int and 0<prev['navigationOrdinal']<i['frameEventOrdinal'],'actual immediately preceding instrumentation arm belongs to current new loader, even when CDP reuses the native kind identifier')
 expected=[v for v in pub['sites']if v['kind']in ('bind','ray','fileRead','modalShow','acceptReplace')];locations=i['locations'];need([v['site']for v in locations]==expected and len({v['breakpointId']for v in locations})==len(expected),'exact executable lexical script-specific arm roster')
 for v in locations:
  s=v['site'];xs=[q for q in v['possible']if q['scriptId']==sc['scriptId']and q['lineNumber']==s['line']and s['column']<=q['columnNumber']<=s['endColumn']]
  need(xs and v['selected']==min(xs,key=lambda q:q['columnNumber'])and v['actualLocation']=={k:v['selected'][k]for k in ('scriptId','lineNumber','columnNumber')},'actual exact executable source breakpoint native coordinates')
 by={v['breakpointId']:v for v in locations};ps=[v for v in rows if v['kind']=='pause'and v['loader']==f['loaderId']]
 need(len(ps)==len(receipts)and sorted([v['ordinal']for v in ps])==sorted([v['debugOrdinal']for v in receipts]),'exact no extra or unbound source native pause')
 for v in receipts:
  b=by.get(v['breakpointId']);need(b and v['site']==b['site']and v['script']==sc and v['context']==ctx and v['location']==b['actualLocation']and v['debugOrdinal']>i['ordinal'],'exact native paused lexical ownership on armed script, location and context')
  hit=[q for q in ps if q['ordinal']==v['debugOrdinal']];need(len(hit)==1 and hit[0]['breakpointId']==v['breakpointId']and hit[0]['scriptId']==sc['scriptId']and hit[0]['frame']==f['id']and hit[0]['location']==v['location']and hit[0]['reason']=='other','exact actual native Debugger pause event and source receipt')
  lexical_wire(v['bindingJSON'],v['binding'])
 bind=[v for v in receipts if v['site']['kind']=='bind'];need(len(bind)==1 and len(e['bindings'])==1 and bind[0]['binding']==e['bindings'][0] and all(x['kind']=='clear'and x['source']is None for x in e['frames']if x['ordinal']<bind[0]['binding']['ordinal']),'actual one native lexical renderer binding after constructor allocation and before first source draw')
 return True
def transport(pages,pub,downloads):
 need(len({p['targetId']for p in pages})==len(pages),'unique actual native CDP targets');total=0;docs={};app=ROOT+'app.mjs';appURL=next(x['url']for x in pub['files'][ENTRY]['edges']if x['path']==app and x['kind']=='script')
 for p in pages:
  origin=p['origin'];need(re.fullmatch(r'http://127\.0\.0\.1:\d+',origin)and not p['redirects']and not p['failures']and not p['debugErrors']and not p.get('flushError'),'native transport no errors/redirects')
  req,res,fin=p['requests'],p['responses'],p['finished'];need(set(req)==set(res)==set(fin)==set(p['bodies']),'complete native resource requests/responses/finishes/bodies')
  events=[]
  for id,r in req.items():
   v,z=res[id],fin[id];need(type(r['type'])is str and r['type']==v['type']and r['url']==v['url']and r['loader']==v['loader']and r['frame']==v['frame']and r['method']=='GET'and v['status']==200 and r['ordinal']<v['ordinal']<z['ordinal']and all(type(x)is int for x in (r['ordinal'],v['ordinal'],z['ordinal']))and all(type(x)in(int,float)and math.isfinite(x)for x in (r['time'],v['time'],z['time']))and r['time']<=v['time']and r['time']<=z['time'],'actual native response resource type and exact callback order independent backend stamp')
   for k,row in (('request',r),('response',v),('finish',z)):events.append(dict(kind=k,id=id,ordinal=row['ordinal'],time=row['time']))
  need(sorted(events,key=lambda x:x['ordinal'])==p['network']and [x['ordinal']for x in p['network']]==list(range(1,len(events)+1)),'complete ordered CDP native callbacks')
  seen=set()
  for d in p['documents']:
   f=d['frame'];e=d['evidence'];t=d['terminal'];key=(p['id'],f['loaderId']);url=f['url'];need(key not in docs and url in (origin+ROOT,origin+'/qa-peer.html')and t['documentToken']==e['documentToken'] and t['frame']==f['id']and t['loader']==f['loaderId'],'actual current owning document')
   docs[key]=(p,d,e);need(not seen.intersection(d['ids'])and len(set(d['ids']))==len(d['ids']),'exact nonduplicated document request receipts');seen.update(d['ids']);live={};moduleBodies={}
   for id in d['ids']:
    r=req[id];v=res[id];body=p['bodies'][id]
    if r['url'].startswith('blob:'+origin+'/'):
     want=pub['files']['/equipment/07-13/solver.mjs'];ctx={v['id']:v for v in d['contexts']};bl=[b for b in e['blobs']if b['url']==r['url']]
     need(url==origin+ROOT and r['loader']==v['loader']==f['loaderId']and r['frame']==v['frame']==f['id']and r['documentURL']==url and r['type']==v['type']=='Script'and len(bl)==1,'exact same native source document/loader/frame solver Blob Script ownership')
     bb=bl[0];need(bb['documentToken']==e['documentToken']and bb['mime']=='text/javascript'and (bb['size'],bb['bytes'],bb['sha256'])==(want['bytes'],want['bytes'],want['sha256']) and bb['revoked'],'exact pinned original source solver Blob bytes');stack_site(bb['stack'],next(s for s in pub['sites']if s['kind']=='solverBlob'),origin,'?'+urllib.parse.urlsplit(appURL).query);stack_site(bb['revoked']['stack'],next(s for s in pub['sites']if s['kind']=='solverRevoke'),origin,'?'+urllib.parse.urlsplit(appURL).query)
     parsed=[s for s in p['scripts']if s.get('isModule')is True and s['url']==r['url'] and s['executionContextId']in ctx and ctx[s['executionContextId']]['auxData']['isDefault'] is True and ctx[s['executionContextId']]['auxData']['frameId']==f['id'] and (s.get('bytes'),s.get('sha256'))==(want['bytes'],want['sha256'])]
     site=next(s for s in pub['sites']if s['kind']=='solverImport');need(r['initiator']['type']=='script'and any(v.get('url')==origin+appURL and v.get('lineNumber')==site['line'] and site['column']<=v.get('columnNumber',-1)<=site['endColumn'] for v in native_initiators(r['initiator'])),'exact native original source solver dynamic import owner');need(len(parsed)==1 and ((body.get('bytes'),body.get('sha256'))==(want['bytes'],want['sha256']) or 'error'in body),'only exact independent native solver module with actual CDP source body');continue
    path,urlq=source_path(r['url'],origin);want={'bytes':len(PEER),'sha256':SHA(PEER)}if path=='/qa-peer.html'else pub['files'].get(path);transport_body(path,urlq,r,body,want);need((r['loader']==f['loaderId']and r['frame']==f['id']and r['documentURL']==f['url'])or path in('/favicon.ico','/favicon-16.png','/favicon-32.png')and r['documentURL']in(f['url'],''),'exact native owning current loader/frame');live.setdefault(path,set()).add(urlq)
    if r['type']=='Script':moduleBodies.setdefault(r['url'],[]).append((body['bytes'],body['sha256']))
   for id in d['ids']:
    r=req[id]
    if not r['url'].startswith('blob:'):
     path,urlq=source_path(r['url'],origin);edge_owner(r,path,urlq,origin,url,live,pub)
   need(any(req[id]['url']==url and req[id]['type']=='Document'for id in d['ids']),'current native document receipt mandatory')
   if url.endswith(ROOT):
    need(all(x in live for x in (ENTRY,app,ROOT+'session.mjs',ROOT+'rig.mjs','/equipment/07-13/worthington-ls6000-static.glb','/equipment/07-13/solver.mjs')),'actual exact source modules and original donor/solver')
    # Exact dynamically imported original poster solver Blob source.
    contexts={x['id']:x for x in d['contexts']};solver=pub['files']['/equipment/07-13/solver.mjs'];matches=[s for s in p['scripts']if s['executionContextId']in contexts and s['url'].startswith('blob:'+origin+'/') and s.get('isModule')is True and (s.get('bytes'),s.get('sha256'))==(solver['bytes'],solver['sha256'])]
    need(len(matches)==1,'exact native verified original solver Blob module');s=matches[0];bl=[b for b in e['blobs']if b['url']==s['url'] and (b['bytes'],b['sha256'])==(solver['bytes'],solver['sha256'])];need(len(bl)==1 and bl[0]['revoked'] is not None and bl[0]['mime']=='text/javascript' and bl[0]['size']==solver['bytes'] and contexts[s['executionContextId']]['auxData']['isDefault'] is True and contexts[s['executionContextId']]['auxData']['frameId']==f['id'],'actual current source solver Blob body, native context and revoke')
    stack_site(bl[0]['stack'],next(s for s in pub['sites']if s['kind']=='solverBlob'),origin,'?'+urllib.parse.urlsplit(appURL).query);stack_site(bl[0]['revoked']['stack'],next(s for s in pub['sites']if s['kind']=='solverRevoke'),origin,'?'+urllib.parse.urlsplit(appURL).query)
   else:need(not e['bindings']and not e['writes']and not e['leases']and not e['blobs']and not e['fileScopes']and not e['modalScopes']and not e['acceptScopes'],'independent peer never owns source renderer/writer/Blob')
   for rec in p['bindings']+p['hits']+p['fileScopes']+p['modalScopes']+p['acceptScopes']:
    if rec['loader']!=f['loaderId']:continue
    site=rec['site'];want=pub['files'][app];loc=rec['location'];sc=rec['script'];ctx=rec['context'];need(site in pub['sites']and rec['frame']==f['id']and rec['url']==url and sc['url']==origin+appURL and sc['isModule']is True and sc['executionContextId']==ctx['id']and ctx['origin']==origin and ctx['auxData']['frameId']==f['id']and ctx['auxData']['isDefault']is True and moduleBodies.get(sc['url'])==[(want['bytes'],want['sha256'])]and (rec['bytes'],rec['sha256'])==(want['bytes'],want['sha256'])and loc['lineNumber']==site['line']and site['column']<=loc['columnNumber']<=site['endColumn'],'actual same-document exact native source module callsite and body')
   total+=len(d['ids'])
  need(seen==set(req),'no unaccounted actual native requests')
 return total,docs,appURL
def lease_at(e,ordinal):
 active=set();prior=0;time=-1;tokens={};prefix=None
 for x in e['leases']:
  need(type(x['ordinal'])is int and x['ordinal']>prior and x['documentToken']==e['documentToken']and type(x['time'])in(int,float)and math.isfinite(x['time'])and x['time']>=time,'actual ordered source native lock receipt');prior=x['ordinal'];time=x['time']
  if prefix is None and x['ordinal']>=ordinal:prefix=next(iter(active),None)if active else False
  t=x['token'];stage=x['stage'];need(type(t)is int and t>0,'exact positive native lock token')
  if stage=='request':need(t==len(tokens)+1 and x['name']==KEY and x['mode']=='exclusive'and x['ifAvailable'] is True,'actual strictly sequential native exclusive request');tokens[t]='request'
  elif stage=='callback':
   need(tokens.get(t)=='request'and type(x['granted'])is bool,'native exact one callback per requested token')
   if x['granted']:need(x['name']==KEY and x['mode']=='exclusive'and not active,'single native exclusive grant');active.add(t)
   else:need(x['name'] is None and x['mode'] is None,'native unavailable exclusive lock has no lock identity')
   tokens[t]='granted'if x['granted'] else'denied'
  elif stage=='settled':need(tokens.get(t)in('granted','denied'),'actual one native settlement after callback');active.discard(t);tokens[t]='settled'
  elif stage=='complete':need(tokens.get(t)=='settled','actual complete only after one native settlement');tokens[t]='complete'
  elif stage=='failed':need(tokens.get(t)in('request','settled'),'actual native request rejection or callback rejection');active.discard(t);tokens[t]='failed'
  else:need(False,'unknown native lock stage')
  need(x['lease']==(next(iter(active),None)if active else None),'exact current native lease observation after lifecycle stage')
 need(len(active)<=1,'actual exclusive token')
 if prefix is not None:return None if prefix is False else prefix
 return next(iter(active),None)
def raw_history(docs,snaps,case):
 groups={}
 for key,(p,d,e) in docs.items():groups.setdefault(p['browserContextId'],[]).append((key,p,d,e))
 for group in groups.values():
  initials=[];changes=[];observed=[];emap={}
  for key,p,d,e in group:
   emap[key]=e;to=e['timeOrigin'];need(e['initialUnits']==units(e['initialRaw'])and e['beforeSeedUnits']==units(e['beforeSeed']),'actual seed/current exact UTF16')
   if e['seedApplied']:initials.append(e['initialRaw']);need(e['beforeSeed'] is None,'new context seed starts empty')
   observed.append((to+e['initialTime'],key,0,e['initialRaw']))
   for m in e['writes']+e['drivers']:
    need(m['documentToken']==e['documentToken']and m['url']==d['frame']['url']and m['beforeUnits']==units(m['before'])and m['afterUnits']==units(m['after'])and m['startTime']<=m['time'] and all(math.isfinite(m[v])for v in('startTime','time')),'exact native mutation causal clock and bytes');changes.append((to+m['startTime'],to+m['time'],key,m['ordinal'],m['before'],m['after'],m['url'],m in e['drivers']))
   def obs(v,kind=None):
    need(kind=='leases'or v['lease']==lease_at(e,v['ordinal']),'actual current native observation lease ordinal');need(v['rawUnits']==units(v['raw'])and v['documentToken']==e['documentToken']and v['writes']==sum(w['ordinal']<v['ordinal']for w in e['writes'])and type(v['ordinal'])is int and math.isfinite(v['time']),'actual source observation own exact typed write-prefix and UTF16');observed.append((to+v['time'],key,v['ordinal'],v['raw']))
   for kind in ('events','frames','bindings','cameras','nativeHits','leases','files','blobs','modals','glEvents','glCalls','fileScopes','modalScopes','acceptScopes'):
    for v in e[kind]:
     obs(v,kind)
     if kind=='files'and 'resolved'in v:obs(v['resolved'])
     if kind=='blobs'and v['revoked']is not None:obs(v['revoked'])
   for q in snaps:
    if (q['page'],q['loader'])==key:obs(q)
  need(len(initials)==1,'exact one explicit source seed per actual isolated context');changes.sort(key=lambda x:(x[0],x[1],x[2],x[3]));values=[initials[0]];prior={}
  for start,end,key,o,b,a,url,driver in changes:
   need(b==values[-1]and o>prior.get(key,0),'exact chronological native mutation chain and own ordinal');prior[key]=o;values.append(a)
  drivers=[m for m in changes if m[-1]]
  if case=='authority':need(len(drivers)==2 and drivers[0][4]==drivers[1][5]and drivers[0][5]==drivers[1][4]and drivers[0][6].endswith('/qa-peer.html')and drivers[1][6]==drivers[0][6],'exact authorized external peer ABA')
  else:need(not drivers,'no unrelated external mutation')
  delivered={}
  for key,p,d,e in group:
   rows=[];idx=0;tokens=set();lastToken=0;lastOrdinal=0;lastTime=-1
   for x in e['events']:
    if x['type']!='storage'or x.get('key')!=KEY:continue
    need(x['trusted']is True and x['storageLocal']is True and x['targetWindow']is True and x['targetDocument']is False and x['currentWindow']is True and x['phase']==2 and x['stage']=='early'and x['oldUnits']==units(x['oldValue'])and x['newUnits']==units(x['newValue'])and type(x['token'])is int and x['token']>lastToken and x['token']not in tokens and type(x['ordinal'])is int and x['ordinal']>lastOrdinal and type(x['time'])in(int,float)and math.isfinite(x['time'])and x['time']>=lastTime,'actual trusted ordered unique positive native current Window StorageEvent');tokens.add(x['token']);lastToken=x['token'];lastOrdinal=x['ordinal'];lastTime=x['time']
    at=e['timeOrigin']+x['time'];matches=[j for j,m in enumerate(changes,1)if j>idx and m[2]!=key and m[0]<=at and (m[4],m[5],m[6])==(x['oldValue'],x['newValue'],x['storageURL'])]
    need(matches,'exact native peer event causal mutation');idx=matches[0];rows.append((x['ordinal'],idx))
   delivered[key]=rows
  for at,key,o,value in observed:
   lo=0;hi=len(changes)
   for j,m in enumerate(changes,1):
    start,end,owner,ordinal,b,a,url,is_driver=m
    if owner==key:
     if ordinal<o:lo=max(lo,j)
     else:hi=min(hi,j-1)
    elif end<at:
     if not any(idx==j and delivery>o for delivery,idx in delivered[key]):lo=max(lo,j)
    elif start>at:hi=min(hi,j-1)
   for delivery,j in delivered[key]:
    if delivery<=o:lo=max(lo,j)
   need(lo<=hi and value in values[lo:hi+1],'actual raw from own ordinal/native peer causal interval')
 return True
def check_snap(s,e):
 need(s['rawUnits']==units(s['raw'])and s['writes']==sum(w['ordinal']<s['ordinal']for w in e['writes'])and s['lease']==lease_at(e,s['ordinal']),'exact actual snapshot raw/write/native lease')
 if not s['url'].endswith(ROOT):return
 if s['phase']in ('ready','sealed'):
  r=report(s['raw']);st,es=state(s['raw']);v=r['records'][IDS.index(st['selected'])]
  labels={'identity':v['id']+' · '+v['batch']+' · '+(v['location']or'checked out'),'selected-slot':st['slot'],'checked-out':st['pending']['id']+' from '+st['pending']['origin']if st['pending']else'None','counts':str(r['stored'])+' indexed · '+str(r['checkedOut'])+' checked out · '+str(r['vacant'])+' vacant / '+str(r['capacity'])+' fictional coordinates','revision':str(st['sequence'])+' / 256'+(' · sealed'if st['sealed']else'')}
  need(all(s['labels'][k]==x for k,x in labels.items()),'exact independently replayed native inventory labels')
  need(s['records']==[[x['id'],x['batch'],x['initial'],x['location']or'Checked out',x['status']]for x in r['records']]and s['trays']==[[x['tray'],str(x['occupied']),str(x['capacity']-x['occupied']),str(x['capacity'])]for x in r['trays']]and s['batches']==[[x['batch'],str(x['total']),str(x['indexed']),str(x['checkedOut'])]for x in r['batches']],'exact native ordered current inventory rows')
  k=int(s['values']['replay']);need(0<=k<=len(es),'actual native replay prefix');prefix=report(encode(es[:k]));expectedTitle='Exclusive fictional inventory writer'if s['authority']else'Read-only fictional inspection';pending=prefix['pending'];need(s['authorityText']==s['labels']['authority']==expectedTitle and s['labels']['replay-summary']=='Read-only prefix '+str(k)+' / '+str(len(es))+' · '+str(prefix['stored'])+' indexed · '+str(prefix['checkedOut'])+' checked out · '+(pending['id']+' from '+pending['origin'] if pending else'none checked out'),'exact actual independent native writer and replay captions');need(s['replayRecords']==[[x['id'],x['batch'],x['location']or'Checked out']for x in prefix['records']]and s['journal']==[[str(i+1),x['action'],x['value']if x['value']is not None else'—']for i,x in enumerate(es[:k])],'actual independent canonical native replay prefix')
  expectedAuthority=s['lease'] is not None and s['viewport']=='ready'and s['canvas']['ready']=='true'and s['canvas']['visible'] and s['canvas']['lost'] is False;need(s['authority'] is expectedAuthority,'actual independent source ready/parked authority from current live native lease and positive context')
  if s['authority']:need(len([v for v in s['locks']['held']if v['name']==KEY and v['mode']=='exclusive'])==1,'actual live exclusive native writer')
 elif s['phase']in ('retired','corrupt','graphics-held'):
  need(s['dataHidden']is True and s['canvas']['visible']is False and s['canvas']['ready'] is None,'no stale native authoritative source display')
  want={'retired':'Retired · no current writer','graphics-held':'Graphics held · no current writes','corrupt':'Exclusive fictional inventory writer'if s['authority']else'Read-only fictional inspection'}[s['phase']];need(s['authorityText']==s['labels']['authority']==want,'exact independent native unavailable authority caption')
  if s['phase']!='corrupt':need(not s['authority'],'retired/held source no writer actions')
def camera_check(c):
 b=c['rect'];need(all(type(b[k])in(int,float)and math.isfinite(b[k])for k in ('x','y','width','height','right','bottom'))and min(b['width'],b['height'])>0 and equal(c['aspect'],b['width']/b['height'])and c['backing']==[math.floor(b['width']*c['ratio']),math.floor(b['height']*c['ratio'])]and min(c['backing'])>0,'actual source camera CSS/backing')
 need(c['near']==.006 and c['far']==20 and c['fov']==41 and c['zoom']>0,'exact source perspective bounds');f=c['zoom']/math.tan(math.radians(c['fov'])/2);near,far=c['near'],c['far'];p=[f/c['aspect'],0,0,0,0,f,0,0,0,0,-(far+near)/(far-near),-1,0,0,-2*far*near/(far-near),0];need(equal(c['projection'],p),'independent native projection')
 inv=c['inverse'];need(len(inv)==16 and all(abs(sum(p[k*4+i]*inv[j*4+k]for k in range(4))-(1 if i==j else 0))<2e-9 for i in range(4)for j in range(4)),'exact inverse source projection');m=c['matrix'];need(len(m)==16 and equal(m[12:15],c['position'])and equal([m[3],m[7],m[11],m[15]],[0,0,0,1]),'native camera matrix');need(all(abs(sum(m[4*i+k]*m[4*j+k]for k in range(3))-(1 if i==j else 0))<2e-9 for i in range(3)for j in range(3)),'orthonormal native camera basis')
def matte(theme):
 import struct
 rgb=(48,47,45)if theme=='dark'else(232,223,206)
 def srgb(x):
  y=x/255;linear=y*.0773993808 if y<.04045 else (y*.9478672986+.0521327014)**2.4
  return struct.unpack('<f',struct.pack('<f',linear*12.92 if linear<.0031308 else 1.055*linear**.41666-.055))[0]
 return [srgb(x)for x in rgb]+[1]
def frames_check(p,d,e,pub,appURL):
 bs=[v for v in p['bindings']if v['loader']==d['frame']['loaderId']];need(len(bs)==len(e['bindings'])<=1 and all(v['binding']==x for v,x in zip(bs,e['bindings'])),'exact independent native source render scope binding')
 prior=0;time=-1;clear=None;drawn=False
 site=next(x for x in pub['sites']if x['kind']=='render')
 for f in e['frames']:
  need(f['ordinal']>prior and f['time']>=time and f['currentCanvas']is True and f['preserve']is True and f['lost']is False,'native frame exact owned positive, monotonically ordered source context');prior=f['ordinal'];time=f['time'];b=f['rect']
  if f['source'] is None:
   need(len(bs)==1 and not drawn and f['kind']=='clear'and f['method']=='clear'and min(f['backing'])>0,'only actual native allocation before lexical source binding')
   x=e['bindings'][0];need(type(x['ordinal'])is int and type(f['ordinal'])is int and f['ordinal']<x['ordinal'] and all(type(v)in(int,float)and math.isfinite(v)for v in (f['time'],x['time']))and f['time']<x['time']and type(x['context'])is int and x['context']>0 and f['context']==x['context'] and x['canvas']==DOC,'unbound allocation strictly before exact current-context lexical bind')
   query=urllib.parse.urlsplit(appURL).query and '?'+urllib.parse.urlsplit(appURL).query
   try:stack_site(f['stack'],site,p['origin'],query);sourceRender=True
   except AssertionError:sourceRender=False
   vendor=re.escape(p['origin']+'/vendor/three/three.module.js')+r'(?:(?:\?[^:()\r\n ]+))?:[1-9]\d*:[1-9]\d*'
   need(not sourceRender and f['stack'].splitlines()[0]=='Error'and any(re.fullmatch(r'\s*at (?:[^()\r\n]+ \('+vendor+r'\)|'+vendor+r')\s*',line)for line in f['stack'].splitlines()[1:]),'actual vendor allocation stack not a source renderer call');continue
  need(len(bs)==1,'actual bound source frame');x=e['bindings'][0];v=f['source'];need(x['ordinal']<f['ordinal']and x['time']<=f['time']and v['scene']==x['scene']and v['camera']==x['camera']and v['context']==x['context']==f['context']and v['current']is True,'exact bound native scene/camera/context')
  stack_site(f['stack'],site,p['origin'],urllib.parse.urlsplit(appURL).query and '?'+urllib.parse.urlsplit(appURL).query)
  need(min(b['width'],b['height'])>0 and f['backing']==[math.floor(b['width']*v['ratio']),math.floor(b['height']*v['ratio'])]and min(f['backing'])>0 and f['viewport']==[0,0,math.floor(b['width']*v['ratio']+.5),math.floor(b['height']*v['ratio']+.5)]and equal(v['aspect'],b['width']/b['height']),'exact fractional CSS/native positive backing; no invalid GL frame')
  need(f['color']==matte(f['theme'])and f['lease']==lease_at(e,f['ordinal']),'native pinned matte and own active lease')
  pair=tuple(f[k]for k in ('frame','source','rect','scroll','backing','raw','writes','lease','theme'))
  if f['kind']=='clear':need(f['method']=='clear','real native clear');clear=pair
  else:need(f['kind']=='draw'and f['method']in ('drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','drawRangeElements')and pair==clear,'actual native draw follows exact source clear and custody');drawn=True
 for w in e['writes']:need(w['lease'] is not None and w['lease']==lease_at(e,w['ordinal'])and w['argument']==w['after'],'typed own exclusive source write');stack_site(w['stack'],next(s for s in pub['sites']if s['kind']=='write'),p['origin']);state(w['after'])
def camera_frame(c,e):
 camera_check(c);need(sum(x==c for x in e['cameras'])==1,'actual retained native camera observation');frames=[f for f in e['frames']if f['kind']=='draw'and f['ordinal']<c['ordinal']];need(frames and frames[-1]['ordinal']==c['latestDraw'],'exact actual latest source draw');f=frames[-1];v=f['source'];need(v['scene']==c['scene']and v['camera']==c['camera']and v['context']==c['context']and equal(v['matrix'],c['matrix'])and equal(v['projection'],c['projection'])and f['backing']==c['backing']and f['raw']==c['raw'] and f['writes']==c['writes'] and f['lease']==c['lease'] and equal([f['rect']['width'],f['rect']['height']],[c['rect']['width'],c['rect']['height']]),'actual native current scene camera projection and backing')
def position_proof(a,b):
 import struct
 p=a['positionF32'];need(type(p)is dict and set(p)=={'encoding','count','bytes','base64','sha256'}and p['encoding']=='f32le'and type(p['count'])is int and p['count']==len(a['position'])==3*b['positionCount']and p['count']>0 and type(p['base64'])is str,'exact native packed Float32 position word roster')
 raw=base64.b64decode(p['base64'],validate=True);need(base64.b64encode(raw).decode()==p['base64']and type(p['bytes'])is int and len(raw)==p['bytes']==4*p['count']and SHA(raw)==p['sha256']==b['positionSha256'],'exact original native Float32 position bytes independently reconstructed including signed zero')
 values=struct.unpack('<'+str(p['count'])+'f',raw)
 need(all(type(v)in(int,float)and math.isfinite(v)and math.isfinite(w)and v==w for v,w in zip(a['position'],values)),'exact canonical JSON numeric projection of every independently verified native Float32 word')
 return True

def scene_check(g,x,e):
 import struct
 need((g['id'],g['view'],g['asset'],g['raw'])==(x['id'],x['view'],x['asset'],x['raw'])and len(g['meshes'])==len(x['meshes']),'exact independent source geometry roster');camera_frame(g['camera'],e)
 def digest(a,fmt):return SHA(struct.pack('<'+str(len(a))+fmt,*a))if a is not None else None
 for a,b in zip(g['meshes'],x['meshes']):
  need(all(a[k]==b[k]for k in ('name','parent','owner','visible','side','color','material'))and equal(a['matrix'],b['matrix'])and equal(a['inverse'],b['inverse'])and position_proof(a,b)and digest(a['normal'],'f')==b['normalSha256']and digest(a['uv'],'f')==b['uvSha256']and digest(a['index'],'H'if a['index'] is None or max(a['index'],default=0)<65536 else'I')==b['indexSha256'],'exact independently reconstructed mesh, attribute bytes, transform and source ownership')
def verify_ray(r,g,snaps,docs):
 a,z=snaps[r['before']],snaps[r['after']];p,d,e=docs[(a['page'],a['loader'])];c=g['camera'];camera_frame(c,e);need(c['raw']==a['raw']and c['writes']==a['writes']and c['lease']==a['lease']and a['ordinal']<c['ordinal']<z['ordinal'],'actual current native camera custody before source action')
 h=nearest(c,g,*r['point']);need(h and equal(h,r['hit'])and (g['meshes'][h['mesh']]['owner']['action'],g['meshes'][h['mesh']]['owner']['value'])==(r['action'],r['value']),'independent reciprocal projected source ray and exact action owner')
 events=[x for x in e['events']if a['ordinal']<x['ordinal']<z['ordinal']and x['trusted']and x['stage']=='early'and x['canvasCurrent']and x.get('pointerType')==r['pointer']];dn=[x for x in events if x['type']=='pointerdown'];up=[x for x in events if x['type']=='pointerup'];need(len(dn)==len(up)==1 and dn[0]['pointerId']==up[0]['pointerId']and dn[0]['primary']and up[0]['primary']and dn[0]['ordinal']<up[0]['ordinal']and up[0]['button']==0 and (r['pointer']=='touch'or up[0]['buttons']==0)and all(abs(x[k]-v)<=1 for x in (dn[0],up[0])for k,v in zip(('x','y'),r['point'])),'actual complete native owning pointer gesture')
 n=[x for x in e['nativeHits']if x['eventToken']==up[0]['token']];need(len(n)==1,'actual native source ray call at matching release');n=n[0];need(n['eventOrdinal']==up[0]['ordinal']and n['raw']==a['raw']and n['writes']==a['writes']and n['lease']==a['lease']and up[0]['ordinal']<n['ordinal']<z['ordinal'] and n['hit'] is not None,'actual matching source release ray/current custody');camera_frame(n['camera'],e);need(equal(n['camera']['matrix'],c['matrix'])and equal(n['camera']['projection'],c['projection']),'actual exact same source camera gesture')
 o,di=ray(c,*r['point']);nh=n['hit'];need(equal(n['origin'],o)and equal(n['direction'],di)and (nh['uuid'],nh['name'],nh['primitive'])==(h['uuid'],h['name'],h['primitive'])and equal(nh['world'],h['world'])and equal(nh['distance'],h['distance'])and nh['owner']==g['meshes'][h['mesh']]['owner'],'actual vendor nearest hit and independent triangle/ray')
 need(len([x for x in p['hits']if x['loader']==a['loader']and x['binding']==n])==1,'actual independent native lexical source ray receipt')
 if r['action']in ('slot','select'):write_delta(a,z,e,r['action'],r['value'])
 else:need(a['raw']==z['raw']and a['writes']==z['writes'],'passive original ray no fictional writes')
def write_delta(a,z,e,action,value):
 es=state(a['raw'])[1]+[{'action':action,'value':value}];w=[x for x in e['writes']if a['ordinal']<x['ordinal']<z['ordinal']];need(len(w)==1 and z['raw']==encode(es)and w[0]['before']==a['raw']and w[0]['after']==z['raw']and z['writes']==a['writes']+1 and a['lease']==z['lease']==w[0]['lease']and a['authority']and z['authority'],'exact admitted current native virtual journal append')

import functools
FONT_PATHS={}
for face,path1,path2 in [('BTS Century','tex-gyre-schola/texgyreschola-regular.otf','tex-gyre-schola/texgyreschola-regular.otf'),('TeX Gyre Schola','tex-gyre-schola/texgyreschola-regular.otf','tex-gyre-schola/texgyreschola-bold.otf'),('BTS Gothic','urw-base35/URWGothic-Demi.otf','urw-base35/URWGothic-Demi.otf'),('BTS Headline','bodoni/BodoniMT-Compressed.ttf','bodoni/BodoniMT-Compressed.ttf'),('Futura','futura/Futura-Book.ttf','futura/Futura-Book.ttf'),('Twentieth Century','twentieth-century/Twentieth-Century-Bold.ttf','twentieth-century/Twentieth-Century-Bold.ttf')]:
 FONT_PATHS[face+'/400']='public/fonts/'+path1;FONT_PATHS[face+'/700']='public/fonts/'+path2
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
def bounded_native_glyph(im,box,text,font,size,target,bg):
 # Native DOM/SVG ranges are already independently mapped to source coordinates.
 # The actual cropped raster must also contain a source-sized glyph; a broad
 # normalized aspect score alone admitted a B queried as I. At high native
 # sizes reject gross source-size mismatches, retaining the existing shape gate.
 # Narrow-source antialias geometry remains covered by its original Range/shape gate.
 if size<28 or text in ('.',',','-','·'):return True # existing exact connected punctuation predicate remains mandatory
 region=im.crop(box);delta=[a-b for a,b in zip(target,bg)];den=sum(v*v for v in delta)
 refs=[]
 for scale in (1,2,4):
  f=font_ref(font,text,size,scale);ref={i for i,v in enumerate(f.resize((16,16),Image.Resampling.BOX).getdata())if v>=96};refs.append((f.width/scale,f.height/scale,ref))
 pixels=list(region.getdata())
 for threshold in (.26,.42,.56):
  mask=Image.new('L',region.size);values=[]
  for v in pixels:
   a=sum((x-b)*d for x,b,d in zip(v,bg,delta))/den;valid=-.05<=a<=1.05 and max(abs(x-b-a*d)for x,b,d in zip(v,bg,delta))<=max(12,max(abs(x)for x in delta)*.45)
   values.append(255 if valid and a>=threshold else 0)
  mask.putdata(values)
  for L,R in ((0,0),(1,0),(0,1),(1,1)):
   if mask.width<=L+R:continue
   m=mask.crop((L,0,mask.width-R,mask.height));bb=m.getbbox()
   if not bb:continue
   m=m.crop(bb);w,h=m.size;actual={i for i,v in enumerate(m.resize((16,16),Image.Resampling.BOX).getdata())if v>=96}
   for rw,rh,ref in refs:
    if not (.45*rw<=w<=max(rw+4,rw*1.8+2) and .45*rh<=h<=max(rh+4,rh*1.8+2)):continue
    if actual and ref:return True
 return False

def ink_support(im,box,text,font,size,target,bg,strong_dot=False):
 x0,y0,x1,y1=box;need(0<=x0<x1<=im.width and 0<=y0<y1<=im.height and max(abs(a-b) for a,b in zip(target,bg))>=40,'actual glyph crop and contrast')
 pixels=list(im.crop(box).getdata());distance=lambda a,b:max(abs(x-y) for x,y in zip(a,b));strict=sum(distance(v,target)<=45 and distance(v,bg)>=30 for v in pixels);back=sum(distance(v,bg)<=12 for v in pixels)
 need(back>0 and strict<len(pixels)*.94 and member_glyph_fit(im,box,text,font,size,target,bg,strong_dot)[0]=='ok' and bounded_native_glyph(im,box,text,font,size,target,bg),'actual native LCD glyph pinned dimensions/fit/foreground/background '+text)
 return strict,back


def event_between(e,a,z,kind,id=None):
 return [x for x in e['events']if a['ordinal']<x['ordinal']<z['ordinal']and x['stage']=='early'and x['trusted'] is True and x['type']==kind and (id is None or x['id']==id)]
def nochange(a,z):need((a['raw'],a['writes'])==(z['raw'],z['writes']),'no incidental fictional journal mutation')
def prove_file(row,folder,sn,docs,pub):
 a,z=sn[row['before']],sn[row['selected']];p,d,e=docs[(a['page'],a['loader'])];nochange(a,z);raw=(folder/row['file']).read_bytes();need((len(raw),SHA(raw))==(row['bytes'],row['sha256'])and pathlib.Path(row['path']).name==row['file'] and pathlib.Path(row['path']).is_absolute(),'actual retained chooser file identity')
 sel=event_between(e,a,z,'change','ls0713-file');clk=event_between(e,a,z,'click','ls0713-file');need(len(clk)==len(sel)==1 and sel[0]['tag']=='INPUT' and len(sel[0]['files'])==1 and clk[0]['ordinal']<sel[0]['ordinal'],'exact native chooser input/change ownership')
 f=sel[0]['files'][0];need((f['name'],f['size'],f['lastModified'],f['index'])==(row['file'],row['bytes'],row['mtime'],0),'actual native File named identity size mtime')
 reads=[x for x in e['files']if a['ordinal']<x['ordinal']<z['ordinal']];need(len(reads)==1,'one actual native file read');r=reads[0];v=r['resolved'];need(r['selection']==dict(token=sel[0]['token'],ordinal=sel[0]['ordinal'],index=0)and (r['name'],r['size'],r['lastModified'])==(f['name'],f['size'],f['lastModified'])and (v['bytes'],v['sha256'])==(len(raw),SHA(raw)) and sel[0]['ordinal']<r['ordinal']<v['ordinal']<z['ordinal'],'exact trusted native file resolved bytes and chronology')
 need(a['documentToken']==z['documentToken']==e['documentToken'] and a['authority'] and z['authority'] and a['lease'] is not None and a['lease']==z['lease']==r['lease']==v['lease']==lease_at(e,r['ordinal'])==lease_at(e,v['ordinal']) and r['raw']==v['raw']==a['raw'] and r['writes']==v['writes']==a['writes'],'actual source native file resolves same current writer lease and raw generation')
 stack_site(r['stack'],next(s for s in pub['sites']if s['kind']=='fileRead'),p['origin'],'?viewer-theme=1')
 scopes=[x for x in e['fileScopes']if a['ordinal']<x['ordinal']<z['ordinal']];need(len(scopes)==1,'actual source lexical admitted file generation');sc=scopes[0];need(sc['ordinal']<r['ordinal'] and sc['selection']==r['selection'] and all(sc[k]==r[k]for k in ('name','size','lastModified','raw','writes','lease','documentToken'))and type(sc['epoch']) is int and sc['epoch']>0 and sc['epoch']==sc['fileEpoch'] and sc['custody']['raw']==a['raw'] and sc['custody']['known'] and sc['custody']['authority'] and type(sc['custody']['epoch'])is int and sc['custody']['epoch']>=0 and len([v for v in p['fileScopes']if v['loader']==a['loader'] and v['binding']==sc])==1,'exact source lexical native file custody epoch')
 modals=[x for x in e['modalScopes']if a['ordinal']<x['ordinal']<z['ordinal']];shows=[x for x in e['modals']if a['ordinal']<x['ordinal']<z['ordinal'] and x['method']=='showModal']
 need(len(modals)==len(shows)==int(z['modal']),'actual explicit native consent modal only for validated file')
 if z['modal']:
  m,sh=modals[0],shows[0];need(sc['epoch']==m['epoch']==m['fileEpoch'] and m['custody']==sc['custody'] and m['raw']==sc['raw']and m['lease']==sc['lease'] and m['writes']==sc['writes'] and m['pendingUnits']==units(m['pendingRaw']) and m['pendingRaw'].encode()==raw and m['repair'] is (not sc['custody']['valid']) and m['modalOwner']=='ls0713-consent'and v['ordinal']<m['ordinal']<sh['ordinal']<sh['afterOrdinal']<z['ordinal'] and sh['before']is False and sh['after']is True and sh['lease']==m['lease'] and sh['raw']==m['raw'] and len([r for r in p['modalScopes']if r['loader']==a['loader'] and r['binding']==m])==1,'actual same-generation native source consent and current pending raw')
  stack_site(sh['stack'],next(s for s in pub['sites']if s['kind']=='modalShow'),p['origin'],'?viewer-theme=1')
 return raw
def prove_download(row,folder,sn,docs,pub):
 a,z=sn[row['before']],sn[row['after']];p,d,e=docs[(a['page'],a['loader'])];nochange(a,z);raw=(folder/row['file']).read_bytes();need((len(raw),SHA(raw))==(row['bytes'],row['sha256']),'actual named retained download bytes')
 matches=[x for x in e['blobs']if x['url']==row['url']];need(len(matches)==1,'one exact native source-created download Blob');b=matches[0];need((b['bytes'],b['sha256'])==(len(raw),SHA(raw))and b['revoked'] and a['ordinal']<b['ordinal']<b['revoked']['ordinal']<z['ordinal'] and b['raw']==a['raw'] and b['writes']==a['writes'],'actual exact native Blob download lifecycle')
 selector={'journal.json':'#ls0713-save','report.json':'#ls0713-report','forensic.utf16le':'#ls0713-save','artwork.json':'#ls0713-poster-save'}[row['name']];need(row['selector']==selector,'exact source export control identity');click=event_between(e,a,z,'click',selector.removeprefix('#'));need(len(click)==1 and click[0]['tag']=='BUTTON' and click[0]['ordinal']<b['ordinal'] and click[0]['raw']==a['raw'] and click[0]['writes']==a['writes'],'actual source-owned export click')
 need(a['documentToken']==z['documentToken']==b['documentToken']==b['revoked']['documentToken']==e['documentToken'] and a['url']==z['url']==d['frame']['url'] and b['size']==b['bytes']==len(raw) and b['mime']==('application/octet-stream'if row['name']=='forensic.utf16le'else'application/json') and b['rawUnits']==units(a['raw']) and b['revoked']['raw']==a['raw'] and b['revoked']['writes']==a['writes'] and not a['modal']and not z['modal'],'exact actual same-document export Blob MIME/size/current raw and native revocation')
 stack_site(b['stack'],next(s for s in pub['sites']if s['kind']=='exportBlob'),p['origin'],'?viewer-theme=1');stack_site(b['revoked']['stack'],min([s for s in pub['sites']if s['kind']=='exportRevoke'],key=lambda s:s['column']),p['origin'],'?viewer-theme=1')
 if row['name']!='artwork.json':need(a['authority'] and z['authority'] and a['lease'] is not None and a['lease']==z['lease']==b['lease']==b['revoked']['lease']==lease_at(e,b['ordinal'])==lease_at(e,b['revoked']['ordinal']),'actual native owned live writer export; read-only cannot save custody/report/forensic')
 else:need(a['phase']in('ready','sealed')and z['phase']in('ready','sealed') and a['lease']==z['lease']==b['lease']==b['revoked']['lease']==lease_at(e,b['ordinal']),'actual independent artwork may be read-only, never a journal write')
 if row['name']=='journal.json':need(row['suggested']=='07-13-dry-inventory.json'and raw==a['raw'].encode(),'exact canonical source journal')
 elif row['name']=='report.json':need(row['suggested']=='07-13-dry-inventory-report.json'and json.loads(raw)==report(a['raw'])and raw.decode()==json.dumps(report(a['raw']),indent=2,ensure_ascii=False)+'\n','exact independent informational report')
 elif row['name']=='forensic.utf16le':need(row['suggested']=='07-13-forensic.utf16le'and raw==a['raw'].encode('utf-16-le','surrogatepass'),'exact native forensic UTF16LE')
 else:
  need(row['name']=='artwork.json'and row['suggested']=='07-13-original-artwork.json','exact separate original artwork')
  data=json.loads(raw);need(data==pub['artwork'][a['values']['poster-mode']],'exact independent original arithmetic only')
def rect_crop(box,im):
 x,y,w,h=box;need(all(type(v)in(int,float)and math.isfinite(v)for v in box)and min(w,h)>0,'finite positive native role bounds');c=(math.floor(x),math.floor(y),math.ceil(x+w),math.ceil(y+h));need(0<=c[0]<c[2]<=im.width and 0<=c[1]<c[3]<=im.height,'whole native range inside actual screenshot');return c
def rgb(s):
 q=re.fullmatch(r'rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)',s);need(q,'actual opaque computed native RGB');return tuple(map(int,q.groups()))
def role_expected(a,sel):
 reportNow=report(a['raw']);s,es=state(a['raw']);item=reportNow['records'][IDS.index(s['selected'])]
 if sel=='h1':return 'Worthington LS6000'
 if sel=='#ls0713-identity':return item['id']+' · '+item['batch']+' · '+(item['location'] or'checked out')
 if sel=='#ls0713-counts':return str(reportNow['stored'])+' indexed · '+str(reportNow['checkedOut'])+' checked out · '+str(reportNow['vacant'])+' vacant / '+str(reportNow['capacity'])+' fictional coordinates'
 if sel=='#ls0713-authority':return 'Exclusive fictional inventory writer'if a['authority']else'Read-only fictional inspection'
 if sel=='#ls0713-replay-summary':
  k=int(a['values']['replay']);need(0<=k<=len(es),'exact current native historical prefix');v=report(encode(es[:k]));p=v['pending'];return 'Read-only prefix '+str(k)+' / '+str(len(es))+' · '+str(v['stored'])+' indexed · '+str(v['checkedOut'])+' checked out · '+(p['id']+' from '+p['origin']if p else'none checked out')
 need(False,'unknown role source')
def h1_g_descender(im,clip,d,v,key,size,ink,paper):
 need(d['text']=='Worthington LS6000'and d['tag']=='H1'and v['offset']==7 and v['char']=='g'and key=='BTS Headline/400'and abs(float(d['lineHeight'].removesuffix('px'))-.98*size)<=.02,'only exact compressed source title g descender may extend below owner')
 box=rect_crop(v['rect'],im);x0,y0,x1,y1=box
 f=ImageFont.truetype(FONT_PATHS[key],round(size*4));asc,desc=f.getmetrics();bb=f.getbbox('g',anchor='ls');baseline=v['rect'][1]+asc/4;expectedTop=baseline+bb[1]/4;expectedBottom=baseline+bb[3]/4
 delta=[a-b for a,b in zip(ink,paper)];core=set();extra=[]
 for y in range(y0,y1):
  for x in range(x0,x1):
   px=im.getpixel((x,y));vals=[(p-b)/c for p,b,c in zip(px,paper,delta)];valid=all(-.05<=a<=1.05 for a in vals)
   if valid and sum(vals)/3>=.26:core.add((x,y))
   if not(clip[0]<=x<clip[2] and clip[1]<=y<clip[3])and max(abs(a-b)for a,b in zip(px,paper))>12:
    need(clip[0]<=x<clip[2]and y>=clip[3]and y+.5<=expectedBottom+1.25 and valid,'actual source-colored title descender only below native owner and within pinned baseline extent');extra.append((x,y))
 need(core and extra and abs(min(y for x,y in core)-expectedTop)<=1.25 and abs(max(y for x,y in core)+1-expectedBottom)<=1.25,'actual whole pinned title descender ink reaches independent top and bottom')
 below={p for p in core if p[1]>=clip[3]};need(len(below)>=3,'actual title descender retains at least three source ink pixels below owner')
 walk=set(core);todo=[p for p in core if p[1]<clip[3]];walk.difference_update(todo)
 while todo:
  x,y=todo.pop()
  for q in ((x+1,y),(x-1,y),(x,y+1),(x,y-1)):
   if q in walk:walk.remove(q);todo.append(q)
 need(len(below-walk)>=3,'actual title descender connected across native owner boundary')
 ink_support(im,box,'g',key,size,ink,paper)
 return True

def role_layout(d,sel,a,im,clip):
 tags={'h1':'H1','#ls0713-identity':'DD','#ls0713-counts':'DD','#ls0713-authority':'STRONG','#ls0713-replay-summary':'P'}
 parents={'h1':[('H1',''),('HEADER','')],'#ls0713-identity':[('DD','ls0713-identity'),('DL',''),('DIV',''),('DIV',''),('SECTION','ls0713-inventory')],'#ls0713-counts':[('DD','ls0713-counts'),('DL',''),('DIV',''),('DIV',''),('SECTION','ls0713-inventory')],'#ls0713-authority':[('STRONG','ls0713-authority'),('DIV','')],'#ls0713-replay-summary':[('P','ls0713-replay-summary'),('SECTION','ls0713-inventory')]}
 want=role_expected(a,sel);need(d['tag']==tags[sel]and d['connected'] is True and d['text']==want and (sel=='h1' and d['id']=='' or '#'+d['id']==sel)and [(v['tag'],v['id'])for v in d['ancestry']]==parents[sel]+[('MAIN','ls0713'),('BODY',''),('HTML','')],'exact source native role text, semantic owner and ancestry')
 need(type(d['nodeId'])is int and d['nodeId']>0 and d['visibility']=='visible'and d['display']!='none'and d['style']=='normal'and d['transform']=='none' and d['viewport'][2]==1 and d['viewport'][1]==im.height and d['viewport'][0]==im.width,'actual native role CDP owner and readable viewport')
 family='BTS Headline'if sel=='h1'else'BTS Century';weight='400'if sel in ('h1','#ls0713-replay-summary')else'700'if sel=='#ls0713-authority'else'600';face=d['font'].split(',')[0].strip().strip('"').strip("'");size=float(d['size'].removesuffix('px'));expectedSize=min(82,max(48,.07*d['viewport'][0]))if sel=='h1'else 17
 ink=(243,233,210)if a['theme']=='dark'else(37,37,34);paper=(37,36,32)if a['theme']=='dark'else(240,233,217)
 need(face==family and d['weight']==weight and abs(size-expectedSize)<.02 and rgb(d['color'])==ink and rgb(d['bg'])==paper,'exact station source typography and computed theme palette')
 key=family+'/'+('700'if int(weight)>=600 else'400');font=FONT_PATHS[key];ps=subprocess.check_output(['fc-scan','--format','%{postscriptname}',font],text=True,stderr=subprocess.DEVNULL);fonts=d['platformFonts'];need(len(fonts)==1 and fonts[0]['postScriptName']==ps and fonts[0]['isCustomFont']is True and fonts[0]['glyphCount']>0,'actual loaded exact native source bundled face')
 need(list(rect_crop(d['rect'],im))==clip,'actual native role owner exact compositor crop');x,y,w,h=d['rect'];quads=d['nativeQuads'];node=d['nativeNode'];need(quads and all(len(q)==8 and all(math.isfinite(v)for v in q)for q in quads)and node['nodeId']==d['nodeId']and node['nodeName']==d['tag'] and dict(zip(node.get('attributes',[])[::2],node.get('attributes',[])[1::2])).get('id','')==d['id'] and type(node['backendNodeId'])is int and node['backendNodeId']>0 and equal([min(q[i]for q in quads for i in (0,2,4,6)),min(q[i]for q in quads for i in (1,3,5,7)),max(q[i]for q in quads for i in (0,2,4,6)),max(q[i]for q in quads for i in (1,3,5,7))],[x,y,x+w,y+h],2e-5),'native independent CDP source owner quads exactly bound to role rect');nodes=d['nodes'];need(len(nodes)==1 and nodes[0]['text']==want and nodes[0]['node']==0 and nodes[0]['owner'] is True and nodes[0]['tag']==d['tag']and nodes[0]['rect']==d['rect'],'exact direct native text-node ownership inside role')
 owner=nodes[0];lines=owner['lines'];need(lines and all(a1>=x-.03125 and a1+c1<=x+w+.03125 and b1>=y-(size*.12 if sel=='h1'else .03125) and b1+d1<=y+h+(size*.12 if sel=='h1'else .03125) and c1>0 and d1>0 for a1,b1,c1,d1 in lines),'native text line boxes anchored inside source owner')
 # The compressed source H1 specifies .98 line-height; the native line box
 # may have a small vertical metric overhang; its ink remains whole in the
 # actual composed screenshot. Other roles require exact owner containment.
 m=d['members'];expect=[(j,ch)for j,ch in enumerate(want)if not ch.isspace()];need([(v['offset'],v['char'])for v in m]==expect,'exact native source non-whitespace Range membership')
 used=set();last=None
 for v in m:
  bx,by,bw,bh=v['rect'];need(v['node']==0 and v['end']==v['offset']+1 and v['font']==d['font']and v['weight']==weight and v['size']==d['size']and v['color']==d['color']and v['transform']==d['transform']and any(bx>=l[0]-.03125 and by>=l[1]-.03125 and bx+bw<=l[0]+l[2]+.03125 and by+bh<=l[1]+l[3]+.03125 for l in lines),'exact same native face and member Range inside anchored native subline')
  box=rect_crop(v['rect'],im);need(box not in used and (last is None or by>last[1]+.5 or abs(by-last[1])<=.5 and bx>=last[0]-.03125),'unique native ordered source glyph location');used.add(box);last=[bx,by]
  paperOnly=all(clip[0]<=xx<clip[2]and clip[1]<=yy<clip[3]or max(abs(a-b)for a,b in zip(im.getpixel((xx,yy)),paper))<=12 for yy in range(box[1],box[3])for xx in range(box[0],box[2]))
  if paperOnly:ink_support(im,box,v['char'],key,size,ink,paper)
  else:need(sel=='h1'and h1_g_descender(im,clip,d,v,key,size,ink,paper),'only exact source H1 g descender can have actual ink overhang beyond owner')
 return len(m)
def role_proof(r,folder,sn,docs):
 a,z=sn[r['before']],sn[r['after']];nochange(a,z);need(a['documentToken']==z['documentToken']and a['theme']==z['theme'] and r['detail']==r['detailAfter'],'exact same native role and custody before/after')
 b=(folder/r['file']).read_bytes();im=Image.open(io.BytesIO(b)).convert('RGB');need(SHA(b)==r['sha256']and im.size[0]>=r['client'][0]and im.size[1]==r['client'][1],'actual native full role screenshot');return role_layout(r['detail'],r['selector'],a,im,r['clip'])
TEXTURE_FONTS=('bold 34px sans-serif','bold 24px sans-serif','bold 19px sans-serif','19px sans-serif')
PROBE='ABCDEFGHIJKLMNOPQRSTUVWXYZ 0123456789 - ·'
@functools.lru_cache(maxsize=16)
def native_font_file(postscript,family):
 rows=subprocess.check_output(['fc-list','-f','%{file}\\t%{family}\\t%{postscriptname}\\t%{index}\\n'],text=True,stderr=subprocess.DEVNULL).splitlines();found=[]
 for row in rows:
  path,families,ps,index=row.split('\t')
  if ps!=postscript or family not in families.split(','):continue
  p=pathlib.Path(path).resolve()
  if p.is_file()and any(p.is_relative_to(pathlib.Path(x))for x in ('/usr/share/fonts','/usr/local/share/fonts')):
   b=p.read_bytes();found.append(dict(path=str(p),family=families,postscript=ps,index=int(index),sha256=SHA(b),bytes=len(b)))
 need(found and len({(x['sha256'],x['index'])for x in found})==1,'fresh independent exact native platform face file')
 return sorted(found,key=lambda x:x['path'])[0]
@functools.lru_cache(maxsize=32)
def typographic_middle(path,index):
 # Parse only the independently selected exact SFNT face's documented
 # typographic ascender/descender and units-per-em. No provider fallback.
 import struct
 b=pathlib.Path(path).read_bytes();start=0
 if b[:4]==b'ttcf':
  count=struct.unpack_from('>I',b,8)[0];need(type(index)is int and 0<=index<count,'exact font collection face');start=struct.unpack_from('>I',b,12+index*4)[0]
 else:need(index==0,'exact single SFNT font face')
 need(b[start:start+4]in(b'\x00\x01\x00\x00',b'OTTO',b'true'),'exact selected SFNT source face')
 n=struct.unpack_from('>H',b,start+4)[0];tables={}
 for i in range(n):
  tag,_,off,length=struct.unpack_from('>4sIII',b,start+12+16*i);need(off+length<=len(b),'exact source SFNT table bounds');tables[tag]=(off,length)
 h,hl=tables[b'head'];o,ol=tables[b'OS/2'];need(hl>=20 and ol>=72,'exact selected native typeface OS/2 and head table')
 units=struct.unpack_from('>H',b,h+18)[0];asc,desc=struct.unpack_from('>hh',b,o+68);need(units>0 and asc>0 and desc<=0 and asc+desc>0,'finite positive native typographic em middle')
 return (asc+desc)/(2*units)
def ink_middle_shift(f,scale):return f.size*typographic_middle(str(f.path),f.index)/scale
def signed_ink_metrics(f,text,anchor,scale=4):
 # Native middle baseline is the typographic em midpoint, not Pillow's
 # middle of its full face box. Evaluate actual signed alphabetic ink and
 # apply the independently pinned em baseline translation.
 advance=f.getlength(text)/scale;mid=ink_middle_shift(f,scale)if anchor[1]=='m'else 0
 if text.isspace():
  x=advance/2 if anchor[0]=='m'else 0
  return dict(width=advance,left=x,right=-x,ascent=-mid,descent=mid)
 mask,offset=f.getmask2(text,anchor=anchor[0]+'s');box=mask.getbbox()
 need(box is not None,'independent pinned platform face ink exists '+repr(text))
 l,t,r,b=(box[0]+offset[0],box[1]+offset[1],box[2]+offset[0],box[3]+offset[1])
 return dict(width=advance,left=-l/scale,right=r/scale,ascent=-t/scale-mid,descent=b/scale+mid)
def probe_member_metric(m,ch,f):
 expected=signed_ink_metrics(f,ch,'ls');up,down=(v/4 for v in f.getmetrics());expected.update(fontAscent=up,fontDescent=down)
 def near(v,w,t):return type(v)in(int,float)and math.isfinite(v)and abs(v-w)<=t
 need(set(m)==set(expected)and all(near(m[k],w,0 if ch.isspace()and k in ('left','right','ascent','descent')else 1.5 if k in ('fontAscent','fontDescent')else max(1.25,abs(w)*.035))for k,w in expected.items()),'actual signed native probe per-member platform font metrics '+repr(ch))
 return expected
def font_probe_paint(r,im,a,z,font,index):
 p=r['paint'];css=r['css'];size=css.split()[-2];weight='700'if css.startswith('bold')else'400'
 need(r['removed']is True and r['before']==a['name']and r['snapshot']==z['name']and a['ordinal']<z['ordinal']and all(a[k]==z[k]for k in ('page','loader','frame','executionContext','documentToken','raw','rawUnits','writes','lease','phase','view','authority','theme','client','scroll','canvas','modal','controls','labels','values','records','trays','batches','journal','replayRecords')),'actually removed fixed font probe leaves source custody, viewport and current render unchanged')
 need(p['tag']=='SPAN'and p['id']=='ls0713-native-font-probe'and p['parent']=='BODY'and p['connected']is True and p['owner']is True and p['text']==PROBE and p['position']=='fixed'and p['display']=='block'and p['visibility']=='visible'and p['opacity']=='1'and p['color']=='rgb(40, 38, 33)'and p['bg']=='rgb(232, 223, 206)'and p['font']=='sans-serif'and p['weight']==weight and p['size']==size and p['style']=='normal'and p['padding']=='4px','actual exact painted source generic font probe CSS and DOM owner')
 n=r['nativeNode'];attrs=n['attributes'];need(n['nodeId']==r['nodeId']and n['nodeName']=='SPAN'and type(n['backendNodeId'])is int and n['backendNodeId']>0 and len(attrs)%2==0 and dict(zip(attrs[::2],attrs[1::2])).get('id')=='ls0713-native-font-probe'and r['nativeFonts']==[r['native']],'actual source-owned native CDP node and exact font response')
 x,y,w,h=p['rect'];client=p['viewport'];need(client==a['client']+[1]and im.height==client[1]and im.width>=client[0]and x==y==8 and w>8 and h>8 and x+w<=client[0]-8 and y+h<=client[1]-8,'actual fixed painted probe fully inside native viewport')
 paper=(232,223,206);ink=(40,38,33);bounds=[x,y,x+w,y+h]
 def inside(q):return len(q)==4 and all(type(v)in(int,float)and math.isfinite(v)for v in q)and q[2]>0 and q[3]>0 and q[0]>=x and q[1]>=y and q[0]+q[2]<=x+w and q[1]+q[3]<=y+h
 lines=p['lines'];need(lines and all(inside(q)for q in lines)and all(abs(l[0]-(x+4))<=.0625 for l in lines)and all(a0[1]+a0[3]<=b0[1]+.0625 for a0,b0 in zip(lines,lines[1:])),'actual ordered native painted text lines inside fixed source probe')
 members=p['members'];need([(v['offset'],v['char'])for v in members]==list(enumerate(PROBE)),'exact whole painted native probe text membership')
 size=int(size.removesuffix('px'));f=ImageFont.truetype(font,4*size,index=index);up,down=(v/4 for v in f.getmetrics())
 need(p['letterSpacing']=='normal'and p['wordSpacing']=='0px'and p['direction']=='ltr'and p['fontKerning']=='auto','exact native probe generic canvas-compatible text layout')
 def near(v,w,t):return type(v)in(int,float)and math.isfinite(v)and abs(v-w)<=t
 seen=set();last=None;usedLines=set();lineMembers={}
 for v in members:
  ch=v['char'];q=v['rect'];m=v['metrics'];expected=probe_member_metric(m,ch,f);advance=expected['width']
  # Wrapped ASCII spaces may be collapsed to a native zero-width Range at
  # the end of the owning line. All other members must have positive width.
  need(len(q)==4 and all(type(t)in(int,float)and math.isfinite(t)for t in q)and q[2]>=0 and q[3]>0 and x<=q[0]<=x+w and y<=q[1]and q[0]+q[2]<=x+w+.0625 and q[1]+q[3]<=y+h+.0625,'actual finite source-owned native Range')
  owner=[j for j,l in enumerate(lines)if abs(q[1]-l[1])<=.0625 and abs(q[3]-l[3])<=.0625 and q[0]>=l[0]-.0625 and q[0]+q[2]<=l[0]+l[2]+.0625]
  need(len(owner)==1,'actual unique native ordered probe line owner');j=owner[0];l=lines[j];usedLines.add(j)
  need(abs(q[3]-m['fontAscent']-m['fontDescent'])<=1.25,'actual source native Range font vertical metrics')
  if last is None or last[0]!=j:
   need(last is None or j==last[0]+1,'actual monotonically ordered native probe rows');need(abs(q[0]-l[0])<=.0625,'actual first member aligns owning native row start')
  else:need(abs(q[0]-last[1])<=.0625,'actual contiguous ordered native probe member advances')
  last=(j,q[0]+q[2]);lineMembers.setdefault(j,[]).append(v)
  if ch.isspace() and q[2]==0:continue
  need(q[2]>0 and near(q[2],advance,max(1.5,advance*.05))and near(q[2],m['width'],max(1.5,advance*.05)),'actual native Range width agrees independently measured platform face '+repr(ch))
  if ch.isspace():continue
  need(tuple(q)not in seen,'unique painted native character Range');seen.add(tuple(q))
  baseline=q[1]+m['fontAscent'];box=(max(math.floor(x),math.floor(q[0]-m['left']-1)),max(math.floor(y),math.floor(baseline-m['ascent']-1)),min(math.ceil(x+w),math.ceil(q[0]+m['right']+1)),min(math.ceil(y+h),math.ceil(baseline+m['descent']+1)))
  dom_probe_glyph(im,box,ch,font,index,size,1,ink,paper)
 need(usedLines==set(range(len(lines))),'actual every native probe line is occupied')
 for j,row in lineMembers.items():
  l=lines[j];need(abs(row[-1]['rect'][0]+row[-1]['rect'][2]-l[0]-l[2])<=.0625,'actual painted native probe row closes on its exact Range')
  visible=''.join(v['char']for v in row if v['rect'][2]>0);need(abs(l[2]-f.getlength(visible)/4)<=max(2,len(visible)*.12),'actual complete native platform row advance')
 return True
def texture_font_roster(rows,folder,sn,docs,case):
 want=bool(case=='visual'or case.startswith('narrow_'));need(len(rows)==(4 if want else 0),'exact native generic source canvas platform face roster')
 result={}
 for css,r in zip(TEXTURE_FONTS,rows):
  a=sn[r['snapshot']];n=r['native'];m=r['font'];d=r['style'];need(r['css']==css and r['page']==a['page'] and r['loader']==a['loader']and r['documentToken']==a['documentToken']and r['frame']==a['frame'] and r['executionContext']==a['executionContext'] and type(r['nodeId'])is int and r['nodeId']>0 and n['isCustomFont'] is False and type(n['glyphCount'])is int and n['glyphCount']>0 and d==dict(font='sans-serif',weight='700'if css.startswith('bold')else'400',size=css.split()[-2],style='normal',text=PROBE),'actual same-document native CDP measured generic sans platform font probe')
  expected=native_font_file(n['postScriptName'],n['familyName']);need(m==expected and r['file']=='native-font-'+m['sha256']+'.bin','fresh independent exact platform face identity')
  p=folder/r['file'];need((p.stat().st_size,SHA(p.read_bytes()))==(m['bytes'],m['sha256']),'exact retained actual native font file bytes');q=folder/r['probeFile'];need(SHA(q.read_bytes())==r['probeSHA256'],'exact retained visible native font probe screenshot');font_probe_paint(r,Image.open(q).convert('RGB'),sn[r['before']],a,str(p),m['index']);result[css]=(str(p),m['index'])
 return result
@functools.lru_cache(maxsize=8192)
def reference_glyph(font,index,size,char,scaleX):
 f=ImageFont.truetype(font,4*size,index=index);bbox=f.getbbox(char);m=Image.new('L',(max(1,bbox[2]-bbox[0]+8),max(1,bbox[3]-bbox[1]+8)));ImageDraw.Draw(m).text((4-bbox[0],4-bbox[1]),char,font=f,fill=255);m=m.point(lambda v:255 if v>=112 else 0);need(m.getbbox(),'independent actual platform font character exists');m=m.crop(m.getbbox());mask={i for i,v in enumerate(m.resize((24,24),Image.Resampling.BOX).getdata())if v>=96};return (m.width*scaleX/4,m.height/4,sum(v!=0 for v in m.getdata())/(m.width*m.height),mask)
def canvas_glyph(p,box,char,font,index,size,scaleX,ink,paper):
 x0,y0,x1,y1=box;need(0<=x0<x1<=p.width and 0<=y0<y1<=p.height,'actual native canvas per-member source bounds')
 region=p.crop(box);d=[a-b for a,b in zip(ink,paper)];den=sum(v*v for v in d);need(den>1000,'actual native source canvas contrast')
 pix=list(region.getdata());bg=sum(max(abs(a-b)for a,b in zip(v,paper))<=4 for v in pix);need(bg>=2,'actual native source glyph background')
 rw,rh,refden,ref=reference_glyph(font,index,size,char,round(scaleX,6));best=0;support=0
 for threshold in(.35,.50,.65):
  vals=[]
  for px in pix:
   a=sum((v-b)*q for v,b,q in zip(px,paper,d))/den;valid=-.03<=a<=1.03 and max(abs(v-b-a*q)for v,b,q in zip(px,paper,d))<=10
   vals.append(255 if valid and a>=threshold else 0)
  mask=Image.new('L',region.size);mask.putdata(vals)
  # The exact native glyph bbox is outward-rounded with a one-pixel
  # halo; adjacent character fringes may touch that halo. Only trim up to
  # that halo plus the single rounding pixel at the horizontal edges.
  for L,R in ((0,0),(1,0),(0,1),(1,1),(2,0),(0,2),(2,1),(1,2),(2,2)):
   if mask.width<=L+R:continue
   mm=mask.crop((L,0,mask.width-R,mask.height));bb=mm.getbbox()
   if not bb:continue
   m=mm.crop(bb);w,h=m.size;n=sum(v!=0 for v in m.getdata());support=max(support,n)
   if not(.65*rw<=w<=max(1.45*rw,rw+2)and .65*rh<=h<=max(1.45*rh,rh+2)and abs(n/(w*h)-refden)<=.19):continue
   actual={i for i,v in enumerate(m.resize((24,24),Image.Resampling.BOX).getdata())if v>=96};score=len(actual&ref)/len(actual|ref)if actual and ref else 0
   best=max(best,score)
 need(support>=4 and best>=.68,'actual independent source-owned native platform glyph shape '+char)
def lcd_probe_glyph(p,box,char,font,index,size,scaleX,ink,paper):
 x0,y0,x1,y1=box;need(0<=x0<x1<=p.width and 0<=y0<y1<=p.height,'actual native canvas per-member source bounds')
 region=p.crop(box);d=[a-b for a,b in zip(ink,paper)];den=sum(v*v for v in d);need(den>1000,'actual native source canvas contrast')
 pix=list(region.getdata());bg=sum(max(abs(a-b)for a,b in zip(v,paper))<=4 for v in pix);need(bg>=2,'actual native source glyph background')
 chromatic=sum(max(c)-min(c)>=.18 for px in pix for c in [[(v-b)/q for v,b,q in zip(px,paper,d)]] if all(-.03<=a<=1.03 for a in c));need(chromatic>=3,'actual native DOM LCD source-colored subpixel coverage')
 rw,rh,refden,ref=reference_glyph(font,index,size,char,round(scaleX,6));best=0;support=0
 for threshold in(.35,.50,.65):
  vals=[]
  for px in pix:
   channels=[(v-b)/q for v,b,q in zip(px,paper,d)];valid=all(-.03<=c<=1.03 for c in channels)
   vals.extend(255 if valid and c>=threshold else 0 for c in channels)
  mask=Image.new('L',(3*region.width,region.height));mask.putdata(vals)
  # The exact native glyph bbox is outward-rounded with a one-pixel
  # halo; adjacent character fringes may touch that halo. Only trim up to
  # that halo plus the single rounding pixel at the horizontal edges.
  for L,R in ((0,0),(1,0),(0,1),(1,1),(2,0),(0,2),(2,1),(1,2),(2,2)):
   L*=3;R*=3
   if mask.width<=L+R:continue
   mm=mask.crop((L,0,mask.width-R,mask.height));bb=mm.getbbox()
   if not bb:continue
   m=mm.crop(bb);w,h=m.size;n=sum(v!=0 for v in m.getdata());support=max(support,n)
   if not(.65*rw<=w/3<=max(1.45*rw,rw+2)and .65*rh<=h<=max(1.45*rh,rh+2)and abs(n/(w*h)-refden)<=.19):continue
   actual={i for i,v in enumerate(m.resize((24,24),Image.Resampling.BOX).getdata())if v>=96};score=len(actual&ref)/len(actual|ref)if actual and ref else 0
   best=max(best,score)
 need(support>=4 and best>=.68,'actual independent source-owned native DOM LCD platform glyph shape '+char)
def dom_probe_glyph(p,box,char,font,index,size,scaleX,ink,paper):
 # Canvas gray-mask gate is not weakened. Only the exact fixed native DOM
 # probe may use full ordered RGB subpixel coverage when gray collinearity fails.
 try:return canvas_glyph(p,box,char,font,index,size,scaleX,ink,paper)
 except AssertionError:return lcd_probe_glyph(p,box,char,font,index,size,scaleX,ink,paper)
def text_metrics(v,fonts):
 font,index=fonts[v['font']];size=int(v['font'].split()[-2].removesuffix('px'));f=ImageFont.truetype(font,4*size,index=index);text=v['text'];prefix=v['prefix'];members=v['members'];m=v['metrics']
 need(len(prefix)==len(text)+1 and prefix[0]==0 and len(members)==len(text) and all(type(q)in(int,float)and math.isfinite(q)for q in prefix) and all(a<b for a,b in zip(prefix,prefix[1:]))and equal(m['width'],prefix[-1]),'actual positive finite source native canvas prefix and member metrics')
 for i,q in enumerate(prefix):need(abs(q-f.getlength(text[:i])/4)<=max(1.5,q*.025),'exact independently retained platform face native prefix advances')
 anchor=('m'if v['align']=='center'else'l')+('m'if v['baseline']=='middle'else's')
 def metrics(q,st):
  ref=signed_ink_metrics(f,st,anchor)
  need(all(type(q[k])in(int,float)and math.isfinite(q[k])and abs(q[k]-r)<=max(2.5,abs(r)*.035)for k,r in ref.items()),'actual native source signed per-glyph platform face metrics '+st)
 metrics(m,text)
 for q,ch in zip(members,text):
  need(q['char']==ch,'exact actual native source member identity')
  if ch.isspace():
   need(type(q['width'])in(int,float)and math.isfinite(q['width'])and q['width']>0 and abs(q['width']-f.getlength(ch)/4)<=2.5 and all(type(q[k])in(int,float)and math.isfinite(q[k])for k in ('left','right','ascent','descent'))and abs(q['left']+q['right'])<=1e-9 and abs(q['ascent']+q['descent'])<=1e-9,'actual native whitespace advance and exactly zero ink extent')
   xx=q['width']/2 if anchor[0]=='m'else 0;mid=ink_middle_shift(f,4)if anchor[1]=='m'else 0
   need(abs(q['left']-xx)<=1e-9 and abs(q['right']+xx)<=1e-9 and (abs(q['ascent']+mid)<=1.25 and abs(q['descent']-mid)<=1.25 if anchor[1]=='m'else q['ascent']==q['descent']==0),'actual whitespace signed zero-extent anchor follows source Canvas alignment and pinned typographic em')
  else:metrics(q,ch)
 return font,index,size
def canvas_text(p,v,fonts,ink,paper):
 font,index,size=text_metrics(v,fonts);text=v['text'];prefix=v['prefix'];members=v['members'];m=v['metrics'];scale=min(1,v['max']/prefix[-1])if v['max']is not None else 1;origin=v['x']-prefix[-1]*scale/2 if v['align']=='center'else v['x'];need(prefix[-1]>0 and scale>0,'actual exact native text drawing scale')
 for i,q in enumerate(members):
  ch=q['char']
  if ch.isspace():continue
  start=origin+prefix[i]*scale;center=start+q['width']*scale/2 if v['align']=='center'else start
  x0=max(0,math.floor(center-q['left']*scale-1));x1=min(p.width,math.ceil(center+q['right']*scale+1));y0=max(0,math.floor(v['y']-q['ascent']-1));y1=min(p.height,math.ceil(v['y']+q['descent']+1))
  need(x1>x0 and y1>y0,'actual native source glyph bounds')
  canvas_glyph(p,(x0,y0,x1,y1),ch,font,index,size,scale,ink,paper)
def source_text_box(v,fonts,p):
 # Independently reconstruct the whole ink envelope from the exact retained
 # platform font. Native width is separately proven by text_metrics, and
 # actual max-width compression is applied horizontally, not vertically.
 font,index,size=text_metrics(v,fonts);f=ImageFont.truetype(font,4*size,index=index)
 anchor=('m'if v['align']=='center'else'l')+('m'if v['baseline']=='middle'else's')
 b=f.getbbox(v['text'],anchor=anchor);scale=min(1,v['max']/v['prefix'][-1])if v['max']is not None else 1
 x,y=v['x'],v['y'];halo=3 # existing native/pinned signed metric maximum 2.5px plus outward pixel rounding
 box=(math.floor(x+b[0]*scale/4-halo),math.floor(y+b[1]/4-halo),math.ceil(x+b[2]*scale/4+halo),math.ceil(y+b[3]/4+halo))
 need(0<=box[0]<box[2]<=p.width and 0<=box[1]<box[3]<=p.height,'exact independently bounded whole-text source envelope')
 return box
def source_text_palette(pixel,ink,paper):
 # Same common-scalar antialias test as the existing per-glyph verifier.
 # Independent channel intervals alone would admit false hue combinations.
 delta=[a-b for a,b in zip(ink,paper)];den=sum(q*q for q in delta);need(den>1000,'exact source text contrast')
 alpha=sum((v-b)*q for v,b,q in zip(pixel,paper,delta))/den
 return -.03<=alpha<=1.03 and max(abs(v-b-alpha*q)for v,b,q in zip(pixel,paper,delta))<=10
def label_raster_palette(p,v,fonts,ink,paper):
 need(p.mode=='RGB' and p.size==(256,96),'exact native label texture backing and RGB')
 x0,y0,x1,y1=source_text_box(v,fonts,p);pixels=p.load()
 for y in range(p.height):
  for x in range(p.width):
   pix=pixels[x,y];inside=x0<=x<x1 and y0<=y<y1
   need(source_text_palette(pix,ink,paper)if inside else pix==paper,'exact whole source label paper/ink palette and untouched outside text envelope '+str((x,y)))
 return True
def label_shape(p,t,label,fonts):
 rows=[v for v in t['draws']if v['text']==label];need(len(rows)==1 and len(t['draws'])==1,'one actual source label fillText')
 v=rows[0];need(v['font']=='bold 34px sans-serif'and v['ink']=='#282621'and v['align']=='center'and v['baseline']=='middle'and (v['x'],v['y'],v['max'])==(128,48,244),'actual exact source label drawing font/placement/prefix metrics')
 need(any(re.fullmatch(r'\s*at labelCanvas \(http://127\.0\.0\.1:\d+/equipment-prototypes/07-13/current/app\.mjs\?viewer-theme=1:58:\d+\)\s*',line)for line in v['stack'].splitlines()),'exact actual source-owned labelCanvas stack')
 canvas_text(p,v,fonts,(40,38,33),(232,223,206));label_raster_palette(p,v,fonts,(40,38,33),(232,223,206))
def poster_proof(p,t,fonts,theme,mode,pub):
 # The rendered original arithmetic illustration is a separate exact
 # document; it makes no assertion about any cryogenic vessel or sample.
 need(mode=='separate','exact native visual fixture uses original separate poster mode')
 q=pub['artwork'][mode];paper=(48,47,45)if theme=='dark'else(232,223,206);ink=(240,231,213)if theme=='dark'else(48,45,40);colors=[(179,147,101),(139,153,145),(156,122,97)];want=[('Separated poster tiles',16,28,'bold 24px sans-serif',paper)];rects=[]
 for i,row in enumerate(q['tiles']):
  a,b=row['min'];c,d=row['max'];x0,y0,x1,y1=119+a*4,376-d*4,119+c*4,376-b*4;rects.append((x0,y0,x1,y1,colors[i]));want.append((row['id'],x0+7,y0+24,'bold 19px sans-serif',colors[i]))
 want.append(('Independent original artwork · millimeters only',16,432,'19px sans-serif',paper));rows=t['draws'];need(len(rows)==len(want) and p.size==(660,446),'exact source original native title, 3 tile IDs, footer and backing')
 boxes=[]
 for v,(text,x,y,css,bg) in zip(rows,want):
  need((v['text'],v['x'],v['y'],v['font'],v['align'],v['baseline'],v['max'])==(text,x,y,css,'start','alphabetic',None) and v['ink']=='#'+''.join(f'{z:02x}'for z in ink) and any(re.fullmatch(r'\s*at drawPoster \(http://127\.0\.0\.1:\d+/equipment-prototypes/07-13/current/app\.mjs\?viewer-theme=1:(61|62|63):\d+\)\s*',line)for line in v['stack'].splitlines()),'exact actual source original poster text owner')
  canvas_text(p,v,fonts,ink,bg);box=source_text_box(v,fonts,p)
  owners=[q for q in rects if q[4]==bg];need(not owners and bg==paper or len(owners)==1 and owners[0][0]+2<=box[0] and owners[0][1]+2<=box[1] and box[2]<=owners[0][2]-2 and box[3]<=owners[0][3]-2,'exact independent source poster text background owner, not stroke/adjacent tile')
  need(not any(max(box[0],a)<min(box[2],c)and max(box[1],b)<min(box[3],d)for a,b,c,d,_ in boxes),'nonoverlapping independent original poster text envelopes')
  boxes.append((*box,bg))
 # Verify complete distributed non-text native pixels of the source-owned
 # board and all rectangles against independent exact ideal source placement.
 board=(119,76,519,376);counts={c:0 for c in [paper,*colors,ink]};pix=p.load()
 for y in range(p.height):
  for x in range(p.width):
   text_background=[bg for a,b,c,d,bg in boxes if a<=x<c and b<=y<d]
   if text_background:
    need(len(text_background)==1 and source_text_palette(pix[x,y],ink,text_background[0]),'exact original poster text-excluded source paper/tile palette '+str((x,y)));continue
   color=paper;edge=False;px=x+.5;py=y+.5
   for a,b,c,d,col in [(board[0],board[1],board[2],board[3],None),*rects]:
    if a+2<=px<=c-2 and b+2<=py<=d-2 and col is not None:color=col
    if (abs(px-a)<=1 or abs(px-c)<=1) and b+2<=py<=d-2 or (abs(py-b)<=1 or abs(py-d)<=1) and a+2<=px<=c-2:color=ink
    elif (a-2<=px<=c+2 and (abs(py-b)<=2 or abs(py-d)<=2))or (b-2<=py<=d+2 and(abs(px-a)<=2 or abs(px-c)<=2)):edge=True
   if edge:continue
   need(pix[x,y]==color,'actual source original arithmetic rectangle/paper/stroke pixels at '+str((x,y)));counts[color]+=1
 need(counts[ink]>1000 and counts[paper]>10000 and all(counts[c]>1500 for c in colors),'actual distributed original board and three source tile fills/strokes')
 return paper,ink,colors
def model_proof(r,folder,sn,docs,scenes,fonts,pub):
 a,z=sn[r['before']],sn[r['after']];nochange(a,z);_,_,e=docs[(a['page'],a['loader'])];g,h=scenes[r['geometry']],scenes[r['geometryAfter']];c=g['camera'];need(a['documentToken']==z['documentToken']==g['documentToken']==h['documentToken']and g['view']==h['view']==a['view']==z['view']==r['view'] and g['raw']==h['raw']==a['raw'] and a['theme']==z['theme'] and g['meshes']==h['meshes'] and a['canvas']['latestDraw']==c['latestDraw']==h['camera']['latestDraw']==z['canvas']['latestDraw'] and a['ordinal']<c['ordinal']<h['camera']['ordinal']<z['ordinal'] and r['sameTextures'],'exact stationary native screenshot model/current camera and no intervening draw')
 need(all(c[k]==h['camera'][k]for k in ('matrix','projection','rect','backing','scene','camera','context','raw','writes','lease')),'exact native screenshot pre/post camera')
 b=(folder/r['file']).read_bytes();im=Image.open(io.BytesIO(b)).convert('RGB');q=r['rect'];need(SHA(b)==r['sha256'] and list(rect_crop([q['x'],q['y'],q['width'],q['height']],im))==r['clip']and all(equal(q[k],c['rect'][k])for k in ('x','y','width','height')),'actual composed native image canvas exact clip')
 matteRGB=(48,47,45)if a['theme']=='dark'else(232,223,206);fg=bg=fh=bh=0
 need(len(r['points'])==49,'exact native distributed source canvas ownership samples')
 # Every sample location is determined by actual native source canvas extent;
 # reciprocal CPU meshes independently decide foreground, not pixel color.
 for iy in range(1,8):
  for ix in range(1,8):
   x=math.floor(q['x']+q['width']*ix/8);y=math.floor(q['y']+q['height']*iy/8);owner=r['points'][(iy-1)*7+ix-1];need(owner==dict(x=x,y=y,id=DOC,tag='CANVAS',owner=True),'actual owned native source canvas at exact reciprocal pixel');rgbv=im.getpixel((x,y));hit=nearest(c,g,x+.5,y+.5);dist=max(abs(u-v)for u,v in zip(rgbv,matteRGB))
   if hit is None:bh+=1;bg+=dist<=3
   else:fh+=1;fg+=dist>5
 need(fh>=2 and bh>=2 and fg>=max(2,fh*.60)and bg>=max(2,bh*.80),'actual distributed source silhouette and exact theme matte')
 tex=r['textures'];expected=[m for m in g['meshes']if m['visible']and (m['name'].startswith('Fictional label ')or m['name']=='Independent original poster rendering')];need([x['uuid']for x in tex]==[m['uuid']for m in expected],'exact all native active source texture labels')
 for t,m in zip(tex,expected):
  need(t['name']==m['name']and t['png'].startswith('data:image/png;base64,')and t['draws'] and all(v in e['labelDraws'] and v['token']==t['frame']['token'] and v['frame']==t['frame']['frame'] for v in t['draws']),'native source label texture identity');p=Image.open(io.BytesIO(base64.b64decode(t['png'].split(',',1)[1]))).convert('RGB');need(p.size==(t['width'],t['height']),'native exact texture backing')
  if m['name'].startswith('Fictional label '):
   label=m['name'].removeprefix('Fictional label ');need(p.size==(256,96)and any(x.get('text')==label for x in t['draws']),'actual source fictional label glyph string');label_shape(p,t,label,fonts)
   core={(x,y)for y in range(p.height)for x in range(p.width)if max(abs(a-b)for a,b in zip(p.getpixel((x,y)),(40,38,33)))<=40};need(len(core)>=20 and len({x for x,y in core})>=max(4,len(label)*3) and len({y for x,y in core})>=8 and all(4<=x<=252 and 10<=y<=86 for x,y in core),'actual distributed native label ink, not blank/isolated samples')
  else:
   paper,ink,colors=poster_proof(p,t,fonts,a['theme'],a['values']['poster-mode'],pub)
   if r['view']=='poster':
    pts=poster_points(c,g);native=r['posterOwners'];need(len(pts)==len(native)>=20 and all(v==dict(x=q['x'],y=q['y'],id=DOC,tag='CANVAS',owner=True)for q,v in zip(pts,native)),'actual native compositor points belong to exact source poster plane')
    flat=matched=0;regions=set()
    for q in pts:
     tx=min(p.width-1,max(0,math.floor(q['uv'][0]*p.width)));ty=min(p.height-1,max(0,math.floor((1-q['uv'][1])*p.height)));color=p.getpixel((tx,ty))
     if color not in [paper,*colors]or not all(p.getpixel((x,y))==color for x in range(max(0,tx-4),min(p.width,tx+5))for y in range(max(0,ty-4),min(p.height,ty+5))):continue
     flat+=1;actual=im.getpixel((q['x'],q['y']))
     if max(abs(a1-b1)for a1,b1 in zip(actual,color))<=5:matched+=1;regions.add(color)
    need(flat>=12 and matched>=max(12,math.ceil(flat*.80)) and paper in regions and len(regions)>=3,'actual visible original source poster reciprocal native UV, source colors and distributed compositor support')
 return len(tex)
def replay_range_layout(v,par,section):
 x,y,w,h=v['rect'];X,Y,W,H=par['rect']
 need(v['id']=='ls0713-replay'and v['tag']=='INPUT'and par['tag']=='LABEL'and section['id']=='ls0713-inventory'and section['tag']=='SECTION'and abs(x-X)<=.03125 and abs(w-W)<=.03125 and y>=Y-.03125 and y+h<=Y+H+.03125 and par['scroll']==par['client']and section['scroll']==section['client'],'actual source corrected replay range stays exactly within its own label, zero label/inventory horizontal overflow')
 return True

def layout_proof(row,sn,case):
 a,z=sn[row['before']],sn[row['after']];nochange(a,z);l=row['layout'];need(a['documentToken']==z['documentToken'] and a['theme']==z['theme'] and l['client']==a['client']==z['client'] and l['docScroll']==l['client'][0] and l['bodyScroll']<=l['client'][0] and l['scroll'][0]==0,'actual native narrow viewport no horizontal overflow')
 rows=l['rows'];d={tuple(x['path']):x for x in rows};need(len(d)==len(rows) and d[()]['tag']=='HTML' and all(v['connected'] and (not k or k[:-1]in d)for k,v in d.items()),'complete native typed connected layout ancestry')
 required={'ls0713':'MAIN','ls0713-model':'CANVAS','ls0713-host':'DIV','ls0713-inventory':'SECTION','ls0713-select':'SELECT','ls0713-slot':'SELECT','ls0713-file':'INPUT','ls0713-save':'BUTTON','ls0713-report':'BUTTON','ls0713-replay':'INPUT','ls0713-poster-plot':'CANVAS'}
 for id,tag in required.items():
  rs=[(k,v)for k,v in d.items()if v['id']==id];need(len(rs)==1 and rs[0][1]['tag']==tag,'exact live typed native core '+id);k,v=rs[0];x,y,w,h=v['rect'];need(v['display']!='none' and v['visibility']=='visible'and min(w,h)>0 and x>=-.5 and x+w<=l['client'][0]+.5 and v['scroll']<=v['client']+1,'actual unmasked core within client '+id)
  if id=='ls0713-replay':
   par=d[k[:-1]];sec=[u for j,u in d.items()if k[:len(j)]==j and u['id']=='ls0713-inventory'];need(len(sec)==1,'actual replay range belongs to one inventory section');replay_range_layout(v,par,sec[0])
  if id=='ls0713-file':
   par=d[k[:-1]];X,Y,W,H=par['rect'];need(par['tag']=='LABEL' and x>=X-.5 and y>=Y-.5 and x+w<=X+W+.5 and y+h<=Y+H+.5,'actual file input within owning native label')
 for k,v in d.items():
  x,y,w,h=v['rect'];need(all(math.isfinite(q)for q in v['rect']),'finite native layout geometry')
  if v['display']=='none'or v['visibility']!='visible'or min(w,h)<=0:continue
  if x<-.5 or x+w>l['client'][0]+.5 or v['scroll']>v['client']+1:
   parents=[d[k[:i]]for i in range(len(k),0,-1)];need(any('scroll'in p['classes'].split()and p['overflowX']in ('auto','scroll')and p['rect'][0]>=-.5 and p['rect'][0]+p['rect'][2]<=l['client'][0]+.5 for p in parents),'only source-owned local scroll table may exceed viewport '+v['tag']+' '+v['id'])
 return len(rows)

def case_proof(case,sn,docs,rays,actions,files,downloads,scenes,folder,seeds,pub):
 expected={'normal':['passive-vessel','artwork-switch','select-V02','slot-T2C4'],'pointer':['pointer-mouse','pointer-pen','pointer-touch'],'focus':['focus-recovery-mouse','focus-recovery-pen','focus-recovery-touch'],'gl':['gl-recovery']}.get(case,[])
 need([r['name']for r in rays]==expected,'exact native case ray roster')
 consumed=set()
 for r in rays:
  a,z=sn[r['before']],sn[r['after']]
  if r['action']in ('slot','select'):consumed.add((a['page'],a['loader'],z['writes']))
 for x in actions:
  a,z=sn[x['before']],sn[x['after']];_,_,e=docs[(a['page'],a['loader'])]
  if x['kind']=='write':
   need(len(event_between(e,a,z,'click',x['id']))==1,'actual native owned button commit');write_delta(a,z,e,x['action'],x['value']);consumed.add((a['page'],a['loader'],z['writes']));continue
  nochange(a,z);gg=scenes[x['geometry']];hh=scenes[x['geometryAfter']];c=gg['camera'];u=hh['camera'];point=x['point'];hit=nearest(c,gg,*point);need(hit and gg['meshes'][hit['mesh']]['owner']['action']=='slot' and gg['meshes'][hit['mesh']]['owner']['value']=='T3-C4','exact initial native owned fictional coordinate')
  es=[v for v in e['events']if a['ordinal']<v['ordinal']<z['ordinal']and v['trusted']and v['stage']=='early'];dn=[v for v in es if v['type']=='pointerdown'and v['canvasCurrent']and v.get('pointerType')==x['pointer']];need(len(dn)==1 and dn[0]['primary']and all(abs(dn[0][k]-v)<=1 for k,v in zip(('x','y'),point)),'actual owned pointer down');down=dn[0];after=[v for v in es if v['ordinal']>down['ordinal']]
  if x['kind']=='drag':
   mv=[v for v in after if v['type']=='pointermove'and v.get('pointerId')==down['pointerId']and v.get('buttons')==1];need(len(mv)>=5 and any(math.hypot(v['x']-down['x'],v['y']-down['y'])>5 for v in mv)and c['matrix']!=u['matrix'],'actual source-owned drag moves native camera without journal')
  elif x['kind']=='unheld':need(any(v['type']=='pointermove'and v.get('pointerId')==down['pointerId']and v.get('buttons')==0 for v in after),'actual unheld pen retirement')
  elif x['kind']=='cancel':need(any(v['type']=='pointercancel'and v.get('pointerId')==down['pointerId'] for v in after),'actual native touch cancellation')
  elif x['kind']=='focus':
   mid=sn[x['departed']];need(a['documentToken']==mid['documentToken']==z['documentToken']and a['focused'] and a['visibility']=='visible'and (not mid['focused']or mid['visibility']=='hidden')and z['focused'] and z['visibility']=='visible','actual source native focus departure and return')
   depart=[v for v in after if v['ordinal']<mid['ordinal'] and v['currentWindow']and (v['type']=='blur'and v['targetWindow']and not v['targetDocument']and not v['focused']or v['type']=='visibilitychange'and v['targetDocument']and not v['targetWindow']and v['hidden'])]
   need(depart,'actual trusted genuine Window/Document departure not descendant');first=depart[0];up=[v for v in after if v['ordinal']>first['ordinal']and v['type']=='pointerup'and v['canvasCurrent']and v.get('pointerId')==down['pointerId']];need(len(up)==1 and up[0]['primary']and up[0]['button']==0 and (x['pointer']=='touch'or up[0]['buttons']==0)and all(abs(up[0][k]-v)<=1 for k,v in zip(('x','y'),point))and c['matrix']==u['matrix']and c['projection']==u['projection'],'actual same native owning target release after real departure')
   for v in after:
    if v['ordinal']>=first['ordinal']:break
    if v['type']=='pointerdown'and v.get('pointerId')!=down['pointerId'] or v['type'] in ('pointercancel','pointerleave','lostpointercapture','wheel')and v['canvasCurrent'] or v.get('pointerId')==down['pointerId']and v['type']=='pointermove'and (not v['canvasCurrent']or x['pointer']!='touch'and v['buttons']!=1 or math.hypot(v['x']-down['x'],v['y']-down['y'])>5):need(False,'native focus trial already retired before real departure')
   need(not any(v['eventToken']==up[0]['token']for v in e['nativeHits']),'no actual source action from retired gesture')
 if case=='normal':
  need(sn['normal-final']['raw']==sn['normal-reload']['raw']==seeds['normal']['raw']and sn['normal-final']['authority']and sn['normal-reload']['authority']and sn['normal-reload']['documentToken']!=sn['normal-final']['documentToken'] and sn['replay-zero']['values']['replay']=='0' and sn['replay-latest']['values']['replay']=='7','actual native journal replay and reload')
  nochange(sn['replay-before'],sn['replay-zero']);nochange(sn['replay-zero'],sn['replay-latest'])
  need([x['action']for x in actions]==['retrieve','place','retrieve','return','seal'],'exact source controls roster')
 elif case=='authority':
  a,r,z=sn['owner-before'],sn['reader-before'],sn['successor'];need(a['authority']and not r['authority']and z['authority']and z['page']!=a['page'] and a['raw']==r['raw']==z['raw']==seeds['a']['raw']and all(sn[n]['phase']=='retired'and not sn[n]['authority']for n in ('owner-retired','reader-retired')),'actual retired owner and reader no stale authority, fresh exclusive native successor')
 elif case in ('consent','integrity'):
  names=['bom.json','malformed.json','noncanonical.json','cancel.json','accept.json']if case=='consent'else['repair.json'];need([r['name']for r in files]==names,'exact native file chooser case roster');data={r['name']:prove_file(r,folder,sn,docs,pub)for r in files}
  old=seeds['a']['raw'] if case=='consent' else 'wrong'+chr(0)+chr(0xd800)+'\n';new=seeds['b']['raw']if case=='consent'else seeds['blank']['raw'];r=files[-1];a=sn[r['selected']];z=sn['consent-accepted'if case=='consent'else'repair-recovered'];_,_,e=docs[(a['page'],a['loader'])];need(a['modal']and a['raw']==old and z['raw']==new and z['authority']and not z['modal'] and data[r['name']]==new.encode(),'actual exact explicit validated native replacement');w=[v for v in e['writes']if a['ordinal']<v['ordinal']<z['ordinal']];click=event_between(e,a,z,'click','ls0713-accept');closed=[v for v in e['modals']if v['method']=='close'and a['ordinal']<v['ordinal']<z['ordinal']];need(len(w)==len(click)==len(closed)==1 and w[0]['before']==old and w[0]['after']==new and a['lease'] is not None and a['lease']==z['lease']==w[0]['lease']==closed[0]['lease']==lease_at(e,w[0]['ordinal']) and click[0]['ordinal']<closed[0]['ordinal']<closed[0]['afterOrdinal']<w[0]['ordinal'] and closed[0]['before'] is True and closed[0]['after'] is False,'actual source exact same native consent owner closes before one custody write');stack_site(closed[0]['stack'],next(s for s in pub['sites']if s['kind']=='modalClose'),docs[(a['page'],a['loader'])][0]['origin'],'?viewer-theme=1')
  p=docs[(a['page'],a['loader'])][0];s1=[v for v in e['acceptScopes']if a['ordinal']<v['ordinal']<z['ordinal']];prior=[v for v in e['modalScopes']if v['ordinal']<a['ordinal']];need(len(s1)==1 and prior,'actual native accepted source lexical pending record');s1=s1[0];m=prior[-1];need(s1['fileEpoch']==m['fileEpoch']+1 and s1['custody']==m['custody'] and s1['pendingRaw']==m['pendingRaw']==new and s1['pendingUnits']==units(new)and s1['repair']==m['repair']==(case=='integrity')and s1['raw']==m['raw']==old and s1['lease']==m['lease']==a['lease']and s1['writes']==m['writes']==a['writes']and s1['forensicUnits']==units(s1['forensic']) and (case!='integrity'or s1['forensic']==old)and closed[0]['afterOrdinal']<s1['ordinal']<w[0]['ordinal'] and len([v for v in p['acceptScopes']if v['loader']==a['loader']and v['binding']==s1])==1,'exact native same pending generation and explicit consent/repair lexical ownership')
  need(not any(m['ordinal']<v['ordinal']<s1['ordinal'] and v['trusted'] and v['stage']=='early'and v['id']=='ls0713-file'and v['type']in('click','change','cancel')for v in e['events']),'no intervening native chooser event invalidates pending generation');consumed.add((a['page'],a['loader'],z['writes']))
  if case=='consent':
   for r1 in files[:3]:need(not sn[r1['selected']]['modal'],'malformed exact native file no consent')
   a1=sn[files[3]['selected']];zz=sn['cancelled'];need(a1['modal']and not zz['modal'] and len(event_between(e,a1,zz,'click','ls0713-cancel'))==1,'native requested cancel');nochange(a1,zz)
   aa,bb=sn['chooser-cancel-before'],sn['chooser-cancel-after'];nochange(aa,bb);need(len(event_between(e,aa,bb,'cancel','ls0713-file'))==1 and not bb['modal'],'actual native empty chooser cancel')
  else:need(sn['corrupt-before']['raw']==old and sn['corrupt-before']['rawUnits'][-3:]==[0,55296,10],'exact native corrupt code units')
 elif case=='gl':
  a,h,z=sn['gl-before'],sn['gl-held'],sn['gl-restored'];nochange(a,h);nochange(h,z);_,_,e=docs[(a['page'],a['loader'])];calls=e['glCalls'];need([x['action']for x in calls]==['lose','restore']and calls[0]['extensionToken']==calls[1]['extensionToken']and calls[0]['context']==calls[1]['context']==a['canvas']['context']==h['canvas']['context']==z['canvas']['context']and calls[0]['before']is False and calls[1]['before']is True,'actual native same-context cached loss extension epoch')
  pairs=[]
  for typ in ('webglcontextlost','webglcontextrestored'):
   es=[v for v in e['glEvents']if v['type']==typ];need(len(es)==2 and es[0]['stage']=='early'and es[1]['stage']=='post-task'and es[0]['token']==es[1]['token']and es[0]['trusted']and es[1]['trusted']and es[0]['canvasCurrent']and es[1]['canvasCurrent']and es[0]['currentWindow']and es[1]['phase']==0 and es[0]['context']==es[1]['context']==calls[0]['context'] and es[1]['lost'] is (typ=='webglcontextlost')and (typ!='webglcontextlost'or es[1]['defaultPrevented']),'actual native same GL Event postdispatch')
   pairs.append(es)
  need(a['ordinal']<calls[0]['ordinal']<pairs[0][0]['ordinal']<pairs[0][1]['ordinal']<h['ordinal']<calls[1]['ordinal']<pairs[1][0]['ordinal']<pairs[1][1]['ordinal']<z['ordinal'] and h['canvas']['latestDraw']==a['canvas']['latestDraw'] and not h['authority']and h['phase']=='graphics-held'and z['authority']and z['canvas']['latestDraw']>h['ordinal'] and not any(pairs[0][0]['ordinal']<x['ordinal']<pairs[1][0]['ordinal']for x in e['frames']),'actual genuine held no source frame and current restored draw')
 elif case=='lifecycle':
  a,z=sn['lifecycle-before'],sn['lifecycle-reopened'];p,_,e=docs[(a['page'],a['loader'])];need(a['raw']==z['raw']==seeds['a']['raw']and a['authority']and z['authority']and a['documentToken']!=z['documentToken'] and not any(x['name']==KEY for x in sn['lifecycle-peer']['locks']['held']),'actual source page departure lease release and fresh successor')
  events=[v for v in p['pagehide']if v['event']['documentToken']==a['documentToken']];need(len(events)==2,'actual early and late same native pagehide');x,y=(r['event']for r in events);need(x['token']==y['token'] and x['url']==y['url']==a['url'] and x['ordinal']<y['ordinal'] and x['stage']=='early'and y['stage']=='late' and all(v['trusted'] and v['currentWindow'] and v['targetWindow']!=v['targetDocument']and v['persisted'] is False for v in (x,y))and events[1]['state']['phase']=='retired'and not events[1]['state']['authority'],'actual native exact same departure event and source retirement')
 elif case=='viewport':
  a=sn['viewport-start'];_,_,e=docs[(a['page'],a['loader'])];need(len(e['layoutChanges'])==4,'exact native viewport transitions')
  for name,chg in zip(('collapse','subpixel','fractional','recover'),e['layoutChanges']):
   z=sn['viewport-'+name];nochange(a,z);need(chg['before']['ordinal']<chg['after']['ordinal']<z['ordinal'],'actual native layout interval')
   if name in ('collapse','subpixel'):need(z['viewport']=='parked'and not z['canvas']['visible'] and z['canvas']['ready'] is None and not any(chg['after']['ordinal']<v['ordinal']<z['ordinal']for v in e['frames']),'zero/subpixel native parked, no draw')
   else:need(z['viewport']=='ready'and z['canvas']['visible'] and z['canvas']['ready']=='true'and min(z['canvas']['backing'])>0,'actual positive native recovered viewport')
 expectedDownloads=['journal.json','report.json','artwork.json']if case=='normal'else['forensic.utf16le']if case=='integrity'else[]
 need([r['name']for r in downloads]==expectedDownloads,'exact case native export roster')
 for r in downloads:prove_download(r,folder,sn,docs,pub)
 allwrites={(key[0],key[1],i+1)for key,(_,_,e)in docs.items()for i,w in enumerate(e['writes'])};need(allwrites==consumed,'no unbound native product journal write')
 need(sum(len(e['nativeHits'])for _,_,e in docs.values())==len(rays),'no unbound native source ray');need(sum(len(e['fileScopes'])for _,_,e in docs.values())==sum(len(e['files'])for _,_,e in docs.values())==len(files) and sum(len(e['modalScopes'])for _,_,e in docs.values())==(2 if case=='consent'else 1 if case=='integrity'else 0) and sum(len(e['acceptScopes'])for _,_,e in docs.values())==(1 if case in ('consent','integrity')else 0),'exact complete native file generation / consent scope roster')
 return len(allwrites)

BASE='297db965b87f77216791451dea6f39d837d3f4d6';BASE_TREE='a5c44951e5dce7673ced7994381c229e7c9ee720';OLD_SOURCE='f1f7b2ca28b78064049f372c6c94dfd222dd3951';OLD_SOURCE_TREE='054379838f17365f65677c4e13f8757d318008ba';SOURCE='32df76fd5444e38fb349798008411a8d01e1ae2c';SOURCE_TREE='347e9c343ecfa67e66f3227183dac9ea7e0e5341'
OLD_RUN=53061856657;OLD_HEAD='3c70734ee29974990dfcdd3d55aff3cb7e0e03af';OLD_TREE='dc2b23a0893183b6860ab65acd19e3c1dba1ad79';OLD_BRANCH='equipment/qa-07-13-worthington-first-f1f7b2'
OLD_JOBS=[[164308531725, 'capture (narrow_768)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308531906, 'capture (viewport)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308531973, 'capture (authority)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308531981, 'capture (gl)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308531993, 'capture (consent)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532003, 'capture (focus)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532008, 'capture (normal)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532009, 'capture (narrow_390)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532023, 'capture (integrity)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532030, 'capture (narrow_320)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532045, 'capture (lifecycle)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532050, 'capture (pointer)', 'Capture actual native headful Chromium source ownership and case evidence'], [164308532065, 'capture (visual)', 'Capture actual native headful Chromium source ownership and case evidence'], [164311687708, 'union', 'Independently fresh standard-dist rebuild and native strict union']]
OLD_ARTIFACTS=[[18368509992, 'ls0713-0713-authority', 122737, 'sha256:8695d38eb5080729c60036665dacba0fe909683dc637bce86ed48e227d22805a'], [18368879864, 'ls0713-0713-focus', 1076920, 'sha256:86ebfa1cee32107acdef38af5ff5a97c1f8675ba73f56e087cead86aeb07d071'], [18368924831, 'ls0713-0713-normal', 120885, 'sha256:3c47c391412add185c9556f2482faf64ed2e934652cd0a8e3884032d971fa529'], [18369258928, 'ls0713-0713-viewport', 121123, 'sha256:aa7d9438a4c0c35e2a324089a8c9ac09d984d18c08f257ef0408c9e33ce3022c'], [18369413063, 'ls0713-0713-visual', 121652, 'sha256:d539e14cc78af38c57d62e9bfcffec5e8bdb4985affd266917af1ba3071844f3'], [18369458486, 'ls0713-0713-pointer', 120704, 'sha256:906668b1d1076e24765e22fa447e31641202077960fb9a72e12b63293231c467'], [18369603950, 'ls0713-0713-strict-union', 61772, 'sha256:b8dd71bf8668ff1e984c7aac9280df82e040abe12fb09a385bebddfdcad6adc9'], [18369908541, 'ls0713-0713-integrity', 120769, 'sha256:e1785d13df653aba6cfc4abb4d7875c714635082813d7a7547eb28d4b8ea85be'], [18369923531, 'ls0713-0713-gl', 122687, 'sha256:b36b8217af973d9060add8d66cc3a68951e5f9748bc920b27a70026f9d99b914'], [18369969097, 'ls0713-0713-consent', 122360, 'sha256:2c0d955f5bc515fba584b149c2fc29b4de3a410bf3435b792c292ad63f12512b'], [18370307270, 'ls0713-0713-narrow_768', 121085, 'sha256:3f9887e2b652e13a7e97d3a311099676f0733d22e3b7b159fe7b5256256177ff'], [18370455398, 'ls0713-0713-narrow_390', 121321, 'sha256:c37e7f439c9e84a9bffc96eafd4be01a5c7a319285ee0a0201a2d812899138b5'], [18370685233, 'ls0713-0713-lifecycle', 122354, 'sha256:c04c9ca4571515b723c025933259bfd25d402f70c48e400d1083a8faba4e2566'], [18370790133, 'ls0713-0713-narrow_320', 121726, 'sha256:b58608fcf2ff00356444c18ed0669541a461fa890c1afd32e12eed5ad07a782d']]
def prior_metadata(run,jobs,artifacts):
 need(run['id']==OLD_RUN and run['head_sha']==OLD_HEAD and run['head_branch']==OLD_BRANCH and run['event']=='push'and run['run_attempt']==1 and run['status']=='completed'and run['conclusion']=='failure','exact independently official first natural terminal RED')
 js=jobs['jobs'];need(jobs['total_count']==len(js)==14 and all(v['run_id']==OLD_RUN and v['head_sha']==OLD_HEAD and v['run_attempt']==1 and v['status']=='completed'and v['conclusion']=='failure'for v in js),'all 14 precise prior official jobs immutable RED')
 got=[]
 for v in js:
  failed=[x for x in v['steps']if x['conclusion']=='failure'];need(len(failed)==1 and failed[0]['status']=='completed','precise prior native or aggregate failure step');got.append([v['id'],v['name'],failed[0]['name']])
 need(sorted(got)==OLD_JOBS,'exact prior official failed step and job roster')
 ar=artifacts['artifacts'];need(artifacts['total_count']==len(ar)==14 and sorted([[x['id'],x['name'],x['size_in_bytes'],x['digest']]for x in ar])==OLD_ARTIFACTS,'all 14 exact prior owned native archives')
 return True
# Exact old official published graph and independently approved source V3
# differ in just one published raw CSS byte identity; source docs/test are
# not published. Reconstruct the historical projection only from the fresh
# new graph after validating its complete exact independently derived hash.
HISTORIC_PUB_SHA='adfba4dc203c3dc2d4418e2fc75447861b6fdf1baeacc5747ccfe00257236918'
HISTORIC_PUB12_SHA='be2707781b434ebe53e67d6658570bde3fd999b6fc4d4390e18b342312bcd0b2'
CURRENT_PUB_SHA='cb72c3f4b10fc213d855f82a3eb36ea473e509eb1031bd312a8f0154737ab2af'
HISTORIC_PINS_SHA='2bfc747b1377c250dca377e9a8e636e2a133336bae45c4e1909890888f5fa912'
CURRENT_PINS_SHA='1d40c4b2227b687729bb411fc0807df2ffd200c63fcaf458dbcd692a17da1983'
FIXTURE_SHA='f6ade4f31581a36a5ef1cb66df28bb45ca982784248430f21d9d9710077bf751'
CSS_PATH=ROOT+'station.css'
OLD_CSS=dict(bytes=4031,sourceBytes=4031,sha256='06bec48cd038b18e7384d4bd0036331b7235802b59553a0ea904b0578ce682fd',sourceSha256='06bec48cd038b18e7384d4bd0036331b7235802b59553a0ea904b0578ce682fd')
NEW_CSS=dict(bytes=4062,sourceBytes=4062,sha256='a317a15fbb69ce8992f8a15d68de39ef48b1beae61fef03852fb039e108a879f',sourceSha256='a317a15fbb69ce8992f8a15d68de39ef48b1beae61fef03852fb039e108a879f')
OLD_PIN_DELTA={
 'docs/equipment-development/07-13-current.md':dict(bytes=5900,sha256='18b16f9f7cd348bbdf37250bc4205f4314a4141c273b41b412a83b81fe0cbcf7',git='466d1de7ad3e14740ea29450a1dc3318e812f560'),
 'public/equipment-prototypes/07-13/current/station.css':dict(bytes=4031,sha256='06bec48cd038b18e7384d4bd0036331b7235802b59553a0ea904b0578ce682fd',git='367e239a8b96a22d0d78505c99e4f554cedb0e42'),
 'tests/equipment-07-13-current.mjs':dict(bytes=18302,sha256='c108a27793bcb0830356c0441c81cf96254c893f44e53caf89976855ae378a10',git='47e3620b33dc6a38e7b04f4c27b9f77a586f24de')}
NEW_PIN_DELTA={
 'docs/equipment-development/07-13-current.md':dict(bytes=7211,sha256='5171d84916fe78adb641b456a9ba7b6c0a0b2bb3730a81fccb47cfc07bdae351',git='6cd57cd64740e65a9a5fd8e93def714457aa827e'),
 'public/equipment-prototypes/07-13/current/station.css':dict(bytes=4062,sha256='a317a15fbb69ce8992f8a15d68de39ef48b1beae61fef03852fb039e108a879f',git='813a7e0995542c72b6e7ba97d2e3e1413ff36241'),
 'tests/equipment-07-13-current.mjs':dict(bytes=20271,sha256='8671ac7050da40947dce50a080e129d59b5e18a4d96e058d18c15a3a3518ba66',git='8af9a95411a86da117a32f56134ec90b901a6c00')}
def stable_sha(v):return SHA(json.dumps(v,sort_keys=True,separators=(',',':'),ensure_ascii=True).encode())
def historical_inputs(pub,seeds,pins=None):
 import copy
 if pins is None:pins=read('scripts/equipment-models/07-13/source-pins.json')
 need(stable_sha(pub)==CURRENT_PUB_SHA and stable_sha(seeds)==FIXTURE_SHA and stable_sha(pins)==CURRENT_PINS_SHA,'exact new independently published V3 graph/unchanged scientific seeds and approved raw pins before historical projection')
 need(all(pub['files'][CSS_PATH][k]==v for k,v in NEW_CSS.items()),'exact approved new replay range CSS byte identity')
 oldpub=copy.deepcopy(pub);oldpub['files'][CSS_PATH].update(OLD_CSS)
 oldpins=copy.deepcopy(pins);seen=set()
 for v in oldpins:
  path=v['path']
  if path in NEW_PIN_DELTA:
   need(path not in seen and all(v[k]==w for k,w in NEW_PIN_DELTA[path].items()),'exact sole V3 raw source correction pin '+path);seen.add(path);v.update(OLD_PIN_DELTA[path])
 need(seen==set(NEW_PIN_DELTA)and stable_sha(oldpub)==HISTORIC_PUB_SHA and stable_sha(oldpins)==HISTORIC_PINS_SHA,'exact independently reconstructed old publication and raw source roster, not substituted new CSS')
 return oldpub,seeds,oldpins
def historical_compare(rd,pub,seeds,early=False):
 oldpub,oldseeds,oldpins=historical_inputs(pub,seeds)
 if early:
  oldpub=prior_published(oldpub);need(stable_sha(oldpub)==HISTORIC_PUB12_SHA,'exact earlier QA-only binder descriptor projection')
 need(rd('published.json')==oldpub and rd('seeds.json')==oldseeds and rd('source-pins.json')==oldpins,'exact preserved historical V2 publication and raw pins, not new source bytes')
 return True
def prior_published(pub):
 # The one additional native lexical binder descriptor is QA-only; the
 # complete previous published source graph and all source bytes are unchanged.
 return dict(pub,sites=[v for v in pub['sites']if v['kind']!='bind'])
def prior_history(folder,pub,seeds):
 import zipfile
 p=pathlib.Path(folder);prior_metadata(read(p/'run.json'),read(p/'jobs.json'),read(p/'artifacts.json'));z=p/'strict.zip';b=z.read_bytes()
 need((len(b),SHA(b))==(61772,'b8dd71bf8668ff1e984c7aac9280df82e040abe12fb09a385bebddfdcad6adc9'),'exact immutable first official failed union archive raw')
 with zipfile.ZipFile(z) as q:
  need(sorted(q.namelist())==sorted(('first-natural-event.json','jobs.json','build.log','lineage.json','published.json','runner.json','seeds.json','source-pins.json','union.json'))and q.testzip()is None,'exact prior official union 9 CRC inventory')
  rd=lambda f:json.loads(q.read(f));l=rd('lineage.json')
  need(rd('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD_HEAD,ref='refs/heads/'+OLD_BRANCH)and (l['base'],l['baseTree'],l['baseLeaves'],l['sourceCommit'],l['sourceTree'],l['sourceLeaves'],l['qa'],l['qaTree'],l['qaLeaves'])==(BASE,BASE_TREE,9589,OLD_SOURCE,OLD_SOURCE_TREE,9599,OLD_HEAD,OLD_TREE,9608),'prior RED first natural exact approved source, tree and historical QA')
  rr=rd('runner.json');need(rr['GITHUB_RUN_ID']==str(OLD_RUN)and rr['GITHUB_RUN_ATTEMPT']=='1'and rr['GITHUB_SHA']==OLD_HEAD and rr['GITHUB_REF']=='refs/heads/'+OLD_BRANCH and rr['GITHUB_JOB']=='union','exact prior independent union runner')
  historical_compare(rd,pub,seeds,True)
  need(q.read('union.json').decode().rstrip().endswith('AssertionError: all exact native capture official jobs GREEN'),'exact prior terminal strict union refusal, not overridden')
 return True
OLD2_RUN=53063987778;OLD2_HEAD='2834ab7665d10d9ee608ac7dd9dcbc11b65bafcb';OLD2_TREE='a890063cf3301237b87b64e4b17dc7228141515e';OLD2_BRANCH='equipment/qa-07-13-worthington-second-f1f7b2'
OLD2_JOBS=[[164315478279, 'capture (gl)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478490, 'capture (narrow_320)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478539, 'capture (narrow_390)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478575, 'capture (integrity)', 'success', []], [164315478582, 'capture (visual)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478592, 'capture (narrow_768)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478607, 'capture (focus)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478617, 'capture (consent)', 'success', []], [164315478653, 'capture (lifecycle)', 'success', []], [164315478707, 'capture (authority)', 'success', []], [164315478744, 'capture (pointer)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315478857, 'capture (normal)', 'failure', ['Capture actual native headful Chromium source ownership and case evidence']], [164315479063, 'capture (viewport)', 'success', []], [164318415535, 'union', 'failure', ['Independently fresh standard-dist rebuild and native strict union']]]
OLD2_ARTIFACTS=[[18369649712, 'ls0713-0713-pointer', 142067, 'sha256:dab4d98d83aa94e3ab47c2b6960817e226c1528fe7341ffb1cee5d7b6ed37327'], [18370049644, 'ls0713-0713-consent', 285709, 'sha256:be8fe582ed66375ba5a87e99736adfe62f540ee240802553db85d64ce896cf95'], [18370278359, 'ls0713-0713-gl', 240304, 'sha256:736e001dc303e7ce1646e5fa2d03f3fd40487519c4466d1cb61474900e963e3c'], [18370639397, 'ls0713-0713-normal', 139341, 'sha256:79531c260f6acc70bd53d9a1d3a5782f8a5f85f11b4e2aabcfe11c95fe0da8f2'], [18370768374, 'ls0713-0713-narrow_320', 442810, 'sha256:21b3482fc9734169e3971a77db2c85a21f8147cd53de952c008142b1af735b0f'], [18370808152, 'ls0713-0713-narrow_390', 443165, 'sha256:ebee9a0db52cb4a6ebe8ec556af94bbc6de71581be62b2eea6609af24588b94b'], [18370821770, 'ls0713-0713-visual', 169776, 'sha256:cd67bb84c00628cc7e34f136b30b86207e5dc53eca9d3e9c1e1a29e0cc73aa07'], [18370952859, 'ls0713-0713-focus', 1204519, 'sha256:50de51a9e262df72318086df76971f4fe1fe30d8b7abd15d949e9e77461b26ce'], [18371036474, 'ls0713-0713-authority', 287611, 'sha256:85a46003b2ace13095f12ee00e047cee1145a2af22099a7caa3cf7cdc781f3b9'], [18371046305, 'ls0713-0713-lifecycle', 225873, 'sha256:1a7b1d81840f89574ca5c844b526dd8397a9c370c467a2d369c434ae122c4abf'], [18371501391, 'ls0713-0713-strict-union', 129426, 'sha256:c10187a06f955925cb3f88e3bb91d2a4715d62f23697c458c98a589979322e67'], [18371591040, 'ls0713-0713-viewport', 387188, 'sha256:4871b007c102c17505ced0cf0bfee853ca2b6cf0e1823bc14d2eb448536e3f6f'], [18371695817, 'ls0713-0713-narrow_768', 448833, 'sha256:8e6a5ca68378cbb73ca1ae876711f58733200ed1390cad1ff9e4b2b16c259b7b'], [18371815051, 'ls0713-0713-integrity', 155142, 'sha256:c288d03c657006f79c9015c564930cf4aa0c92dbe3f2d3029cd217b6417ac75c']]
def prior2_metadata(run,jobs,artifacts):
 need(run['id']==OLD2_RUN and run['head_sha']==OLD2_HEAD and run['head_branch']==OLD2_BRANCH and run['event']=='push'and run['run_attempt']==1 and run['status']=='completed'and run['conclusion']=='failure','exact second natural terminal RED')
 js=jobs['jobs'];need(jobs['total_count']==len(js)==14 and all(v['run_id']==OLD2_RUN and v['head_sha']==OLD2_HEAD and v['run_attempt']==1 and v['status']=='completed'and v['conclusion']in ('failure','success')for v in js),'all 14 precise second terminal official jobs')
 got=[]
 for v in js:
  failed=[x for x in v['steps']if x['conclusion']=='failure'];need(all(x['status']=='completed'for x in failed),'exact terminal failed native step');got.append([v['id'],v['name'],v['conclusion'],[x['name']for x in failed]])
 need(sorted(got)==OLD2_JOBS,'exact second official 5 GREEN and 9 RED job/failed-step roster')
 ar=artifacts['artifacts'];need(artifacts['total_count']==len(ar)==14 and sorted([[x['id'],x['name'],x['size_in_bytes'],x['digest']]for x in ar])==OLD2_ARTIFACTS,'all 14 exact second historical native archive metadata')
 return True
def prior2_history(folder,pub,seeds):
 import zipfile
 p=pathlib.Path(folder);prior2_metadata(read(p/'run.json'),read(p/'jobs.json'),read(p/'artifacts.json'));z=p/'strict.zip';b=z.read_bytes()
 need((len(b),SHA(b))==(129426,'c10187a06f955925cb3f88e3bb91d2a4715d62f23697c458c98a589979322e67'),'exact immutable second terminal failed union archive raw')
 with zipfile.ZipFile(z) as q:
  names=('first-natural-event.json','jobs.json','build.log','lineage.json','published.json','runner.json','seeds.json','source-pins.json','union.json','prior/run.json','prior/jobs.json','prior/artifacts.json','prior/strict.zip')
  need(sorted(q.namelist())==sorted(names)and q.testzip()is None,'exact second official union 13 CRC inventory')
  rd=lambda f:json.loads(q.read(f));l=rd('lineage.json')
  need(rd('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD2_HEAD,ref='refs/heads/'+OLD2_BRANCH)and (l['base'],l['baseTree'],l['baseLeaves'],l['sourceCommit'],l['sourceTree'],l['sourceLeaves'],l['qa'],l['qaTree'],l['qaLeaves'])==(BASE,BASE_TREE,9589,OLD_SOURCE,OLD_SOURCE_TREE,9599,OLD2_HEAD,OLD2_TREE,9608),'second RED exact prior source boundary and natural historical QA')
  rr=rd('runner.json');need(rr['GITHUB_RUN_ID']==str(OLD2_RUN)and rr['GITHUB_RUN_ATTEMPT']=='1'and rr['GITHUB_SHA']==OLD2_HEAD and rr['GITHUB_REF']=='refs/heads/'+OLD2_BRANCH and rr['GITHUB_JOB']=='union','exact second prior independent union runner')
  historical_compare(rd,pub,seeds,True)
  prior_metadata(rd('prior/run.json'),rd('prior/jobs.json'),rd('prior/artifacts.json'));old=q.read('prior/strict.zip');need((len(old),SHA(old))==(61772,'b8dd71bf8668ff1e984c7aac9280df82e040abe12fb09a385bebddfdcad6adc9'),'second prior preserves exact first raw failed union')
  need(q.read('union.json').decode().rstrip().endswith('AssertionError: all exact native capture official jobs GREEN'),'exact prior second terminal strict union refusal, not overridden')
 return True
OLD3_RUN=53068470809;OLD3_HEAD='2195c5a43f62123ed16c7b29eee2c12370723b33';OLD3_TREE='b9938fedc392ef600968915ae2ee615e2b1773a2';OLD3_BRANCH='equipment/qa-07-13-worthington-third-f1f7b2'
OLD3_JOBS=[[164330134468, 'capture (gl)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134728, 'capture (narrow_390)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134730, 'capture (viewport)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134744, 'capture (normal)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134762, 'capture (lifecycle)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134783, 'capture (integrity)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134862, 'capture (consent)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134877, 'capture (authority)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134898, 'capture (pointer)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134903, 'capture (focus)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134910, 'capture (visual)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134921, 'capture (narrow_768)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164330134932, 'capture (narrow_320)', 'cancelled', ['Capture actual native headful Chromium source ownership and case evidence']], [164352780188, 'union', 'failure', ['Independently fresh standard-dist rebuild and native strict union']]]
OLD3_ARTIFACTS=[[18374179627, 'ls0713-0713-focus', 158531, 'sha256:e93dd7376b013ee828ebb0a92dc7e0415b864f484f5cafb635b9ec730a811abf'], [18374408676, 'ls0713-0713-narrow_390', 114441, 'sha256:c610d090a0d194f42fcbe624d9cb1de77718e55e2bf766a35468adc3a8251fb2'], [18374942675, 'ls0713-0713-narrow_768', 113339, 'sha256:98c0f8061b6566668d24bb1948575e479d41f69d8e358b7bfb1dc97da7977ed2'], [18375083508, 'ls0713-0713-viewport', 114927, 'sha256:8897c26607adeab2167b7b5696dbb7ba7aaf2ed80779e29a0731dca6e09b4bd6'], [18375143969, 'ls0713-0713-gl', 115053, 'sha256:cc2f0a1dead6921b2d0e4916f30e006755fb59319bc355032e66b44957a14ea3'], [18375366635, 'ls0713-0713-integrity', 115331, 'sha256:591ef5924f234dd2804440291ef8f4e594b4bb256101ac80bf6eb7abf3e23fe2'], [18375386881, 'ls0713-0713-lifecycle', 114612, 'sha256:8850a81795d22e3f47c9377099db3c58f2f5a24815be4ade2eadaa6047eb1233'], [18375401924, 'ls0713-0713-pointer', 114601, 'sha256:5c8511d556e9063fad0c0b4f91134cb59cdf45cee3360cb40fdb66d869edf5da'], [18375441368, 'ls0713-0713-consent', 114593, 'sha256:8316c6e8dea3a3ab5ded20b519713aedfb6eba86e8b7c92d97d556d79652560a'], [18375656720, 'ls0713-0713-narrow_320', 113328, 'sha256:79de42a8a68546d56db3b5d221ccada0532b30544cacb5f6ac193f5f7640bd45'], [18375747236, 'ls0713-0713-normal', 113931, 'sha256:3bdba7a3fe331fdc072be9a9118c032cf9f03433ee59c7ea35a16a5a28bb6577'], [18375802101, 'ls0713-0713-visual', 114972, 'sha256:2a22964a6edd6a447661e27eabdc24e31fba7fe1d8c58f407774db00d7e3f591'], [18375996324, 'ls0713-0713-authority', 115257, 'sha256:3ffd1e50917bae5e19993090a4d76edacb1e5581f37ef7448785dc90ce04bc12'], [18376072271, 'ls0713-0713-strict-union', 265498, 'sha256:ec26bd6605890aea19cd2e92e386923e61b84818addc75dd421b2750df31b521']]
def prior3_capture_jobs(jobs,terminal):
 js=jobs['jobs'];need(jobs['total_count']==len(js)==14 and all(v['run_id']==OLD3_RUN and v['head_sha']==OLD3_HEAD and v['run_attempt']==1 for v in js),'exact third official attempt job identities')
 got=[]
 for v in js:
  if v['name']=='union' and not terminal:
   need(v['id']==164352780188 and v['status']=='in_progress'and v['conclusion'] is None,'exact third historical fresh union in progress at artifact snapshot');continue
  conclusion='cancelled'if v['name'].startswith('capture (')else'failure'
  need(v['status']=='completed'and v['conclusion']==conclusion,'third native capture cancelled or aggregate terminal RED, never accepted')
  failed=[x for x in v['steps']if x['conclusion'] in ('cancelled','failure')]
  need(len(failed)==1 and failed[0]['status']=='completed' and failed[0]['conclusion']==conclusion,'precise third official native cancellation or strict failed step')
  got.append([v['id'],v['name'],v['conclusion'],[failed[0]['name']]])
 expected=OLD3_JOBS if terminal else[v for v in OLD3_JOBS if v[1]!='union']
 need(sorted(got)==expected,'exact third independently official native cancellation terminal job roster')
 return True
def prior3_metadata(run,jobs,artifacts):
 need(run['id']==OLD3_RUN and run['head_sha']==OLD3_HEAD and run['head_branch']==OLD3_BRANCH and run['event']=='push' and run['run_attempt']==1 and run['status']=='completed'and run['conclusion']=='cancelled','exact third official first natural terminal cancelled run')
 prior3_capture_jobs(jobs,True)
 ar=artifacts['artifacts'];need(artifacts['total_count']==len(ar)==14 and sorted([[v['id'],v['name'],v['size_in_bytes'],v['digest']]for v in ar])==OLD3_ARTIFACTS,'exact 14 third official cancelled/failed native archive identities')
 return True
def prior3_history(folder,pub,seeds):
 import zipfile
 p=pathlib.Path(folder);prior3_metadata(read(p/'run.json'),read(p/'jobs.json'),read(p/'artifacts.json'));z=p/'strict.zip';b=z.read_bytes()
 need((len(b),SHA(b))==(265498,'ec26bd6605890aea19cd2e92e386923e61b84818addc75dd421b2750df31b521'),'exact immutable third terminal cancelled/failure strict union archive raw')
 with zipfile.ZipFile(z) as q:
  names=('first-natural-event.json','jobs.json','build.log','lineage.json','published.json','runner.json','seeds.json','source-pins.json','union.json','prior/run.json','prior/jobs.json','prior/artifacts.json','prior/strict.zip','prior2/run.json','prior2/jobs.json','prior2/artifacts.json','prior2/strict.zip')
  need(sorted(q.namelist())==sorted(names) and q.testzip()is None,'exact third native cancelled official 17 CRC strict evidence entries')
  rd=lambda f:json.loads(q.read(f));l=rd('lineage.json')
  need(rd('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD3_HEAD,ref='refs/heads/'+OLD3_BRANCH) and (l['base'],l['baseTree'],l['baseLeaves'],l['sourceCommit'],l['sourceTree'],l['sourceLeaves'],l['qa'],l['qaTree'],l['qaLeaves'])==(BASE,BASE_TREE,9589,OLD_SOURCE,OLD_SOURCE_TREE,9599,OLD3_HEAD,OLD3_TREE,9608),'exact third cancelled historical source boundary and natural isolated QA')
  rr=rd('runner.json');need(rr['GITHUB_RUN_ID']==str(OLD3_RUN)and rr['GITHUB_RUN_ATTEMPT']=='1'and rr['GITHUB_SHA']==OLD3_HEAD and rr['GITHUB_REF']=='refs/heads/'+OLD3_BRANCH and rr['GITHUB_JOB']=='union','exact third native independent union runner')
  historical_compare(rd,pub,seeds)
  prior3_capture_jobs(rd('jobs.json'),False)
  prior_metadata(rd('prior/run.json'),rd('prior/jobs.json'),rd('prior/artifacts.json'));prior2_metadata(rd('prior2/run.json'),rd('prior2/jobs.json'),rd('prior2/artifacts.json'))
  one,two=q.read('prior/strict.zip'),q.read('prior2/strict.zip');need((len(one),SHA(one),len(two),SHA(two))==(61772,'b8dd71bf8668ff1e984c7aac9280df82e040abe12fb09a385bebddfdcad6adc9',129426,'c10187a06f955925cb3f88e3bb91d2a4715d62f23697c458c98a589979322e67'),'third strict cancelled archive preserves exact both prior failed strict raw histories')
  need(q.read('union.json').decode().rstrip().endswith('AssertionError: all exact native capture official jobs GREEN'),'third strict correctly refused cancelled native captures, not accepted')
 return True

OLD4_RUN=53079607926;OLD4_HEAD='5e72b27e3cbce9cd3137e991ac633bf3070c0a2e';OLD4_TREE='a63a4a80ef637dc9eab9f315a39e3f987e40b5d3';OLD4_BRANCH='equipment/qa-07-13-worthington-fourth-f1f7b2'
OLD4_JOBS=[[164365943652, 'capture (consent)', 'success', []], [164365943862, 'capture (viewport)', 'success', []], [164365943936, 'capture (normal)', 'success', []], [164365943968, 'capture (integrity)', 'success', []], [164365943977, 'capture (lifecycle)', 'success', []], [164365943990, 'capture (visual)', 'success', []], [164365944015, 'capture (authority)', 'success', []], [164365944034, 'capture (pointer)', 'success', []], [164365944037, 'capture (focus)', 'success', []], [164365944049, 'capture (narrow_390)', 'success', []], [164365944068, 'capture (narrow_320)', 'success', []], [164365944100, 'capture (narrow_768)', 'success', []], [164365944301, 'capture (gl)', 'success', []], [164368858315, 'union', 'failure', ['Independently fresh standard-dist rebuild and native strict union']]]
OLD4_ARTIFACTS=[[18376623814, 'ls0713-0713-consent', 586555, 'sha256:10663b41a621a974fe319b1e27e34283a652ca20d71022d1e79d68bdea752292'], [18377008690, 'ls0713-0713-focus', 3096891, 'sha256:1c042ec50209587fa28a722c88ef87f6f0dbed4d98ed3476c3fa0285df5c958b'], [18377029824, 'ls0713-0713-narrow_320', 3518798, 'sha256:93521085042a127a494f3ccb498baec2bb0d2e5664042b0a27757c5fb34b5b3d'], [18377147291, 'ls0713-0713-pointer', 1984844, 'sha256:d5a73c3aadf81ae19acf2a58f90d27b574497ae34c3813b48ad805429f44b938'], [18377368411, 'ls0713-0713-narrow_768', 4316208, 'sha256:eec1ee238510396ebe96dac3ef332e892dc035ffc5d8db8aa8270166a85ba5be'], [18377422399, 'ls0713-0713-narrow_390', 3709683, 'sha256:c4d7e721b2eec8b33bf91da80f8f58d95016b9cc11c74388add82e4baa60d8ea'], [18377712559, 'ls0713-0713-authority', 595043, 'sha256:b39a2cfc3a3884c443073a7f49869cf6e365f5bf9a281fbb4fd4c4d135004829'], [18377718609, 'ls0713-0713-strict-union', 536594, 'sha256:5ee7eb9f7733ee9acdd62ca30cb7fb841bd08c74bcf94477f12c53bbfa30fff8'], [18378110530, 'ls0713-0713-visual', 6737581, 'sha256:ec54efb0253e07acadd110a3003d4f08b523403fec2ce9136a3085a44ef08a90'], [18378126168, 'ls0713-0713-lifecycle', 515745, 'sha256:6a209fc6ee1d78cbbf6b293aa51b191e2ce852cc190201bfc3090e4aa3ab0f79'], [18378140661, 'ls0713-0713-gl', 692832, 'sha256:6b52847fe65759f725a83b5575102522e6ced7e416d0311ce95cf0417fa016b5'], [18378245678, 'ls0713-0713-viewport', 679677, 'sha256:feeac0158b30f07ec3479ed269f24f870e6c07f72f7be077dc8ba1114cdf7ff9'], [18378270875, 'ls0713-0713-normal', 1546761, 'sha256:b90ea716de6ce08a0aa0e9720f2ba168253cefd71e1577faa5aac1ec7eb23c93'], [18378345094, 'ls0713-0713-integrity', 437484, 'sha256:a403161662edbf8ed760ea5ad9c1ccfe1ade61e86a8e5ed99746e183b21f1414']]
def prior4_capture_jobs(jobs,terminal):
 js=jobs['jobs'];need(jobs['total_count']==len(js)==14 and all(v['run_id']==OLD4_RUN and v['head_sha']==OLD4_HEAD and v['run_attempt']==1 for v in js),'exact fourth official attempt job identities')
 got=[]
 for v in js:
  if v['name']=='union'and not terminal:
   need(v['id']==164368858315 and v['status']=='in_progress'and v['conclusion'] is None,'exact fourth historical fresh union in progress at artifact snapshot');continue
  conclusion='success'if v['name'].startswith('capture (')else'failure'
  need(v['status']=='completed'and v['conclusion']==conclusion,'fourth native capture GREEN and aggregate terminal RED, never accepted')
  failed=[x for x in v['steps']if x['conclusion'] in ('cancelled','failure')];need(all(x['status']=='completed'and x['conclusion']=='failure' for x in failed),'precise fourth official failed step')
  got.append([v['id'],v['name'],v['conclusion'],[x['name']for x in failed]])
 expected=OLD4_JOBS if terminal else[v for v in OLD4_JOBS if v[1]!='union'];need(sorted(got)==expected,'exact fourth independently official native terminal job roster')
 return True
def prior4_metadata(run,jobs,artifacts):
 need(run['id']==OLD4_RUN and run['head_sha']==OLD4_HEAD and run['head_branch']==OLD4_BRANCH and run['event']=='push'and run['run_attempt']==1 and run['status']=='completed'and run['conclusion']=='failure','exact fourth official first natural terminal RED run')
 prior4_capture_jobs(jobs,True)
 ar=artifacts['artifacts'];need(artifacts['total_count']==len(ar)==14 and sorted([[v['id'],v['name'],v['size_in_bytes'],v['digest']]for v in ar])==OLD4_ARTIFACTS,'exact fourteen fourth official native capture/RED archive identities')
 return True
def prior4_history(folder,pub,seeds):
 import zipfile
 p=pathlib.Path(folder);prior4_metadata(read(p/'run.json'),read(p/'jobs.json'),read(p/'artifacts.json'));z=p/'strict.zip';b=z.read_bytes()
 need((len(b),SHA(b))==(536594,'5ee7eb9f7733ee9acdd62ca30cb7fb841bd08c74bcf94477f12c53bbfa30fff8'),'exact immutable fourth terminal failed strict union archive raw')
 with zipfile.ZipFile(z) as q:
  names=['first-natural-event.json','jobs.json','build.log','lineage.json','published.json','runner.json','seeds.json','source-pins.json','union.json']+[f'{k}/{v}'for k in ('prior','prior2','prior3')for v in ('run.json','jobs.json','artifacts.json','strict.zip')]
  need(sorted(q.namelist())==sorted(names) and q.testzip()is None,'exact fourth native RED official 21 CRC strict evidence entries')
  rd=lambda f:json.loads(q.read(f));l=rd('lineage.json')
  need(rd('first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=OLD4_HEAD,ref='refs/heads/'+OLD4_BRANCH) and (l['base'],l['baseTree'],l['baseLeaves'],l['sourceCommit'],l['sourceTree'],l['sourceLeaves'],l['qa'],l['qaTree'],l['qaLeaves'])==(BASE,BASE_TREE,9589,OLD_SOURCE,OLD_SOURCE_TREE,9599,OLD4_HEAD,OLD4_TREE,9608),'exact fourth RED historical source boundary and natural isolated QA')
  rr=rd('runner.json');need(rr['GITHUB_RUN_ID']==str(OLD4_RUN)and rr['GITHUB_RUN_ATTEMPT']=='1'and rr['GITHUB_SHA']==OLD4_HEAD and rr['GITHUB_REF']=='refs/heads/'+OLD4_BRANCH and rr['GITHUB_JOB']=='union','exact fourth native independent union runner')
  historical_compare(rd,pub,seeds)
  prior4_capture_jobs(rd('jobs.json'),False)
  prior_metadata(rd('prior/run.json'),rd('prior/jobs.json'),rd('prior/artifacts.json'));prior2_metadata(rd('prior2/run.json'),rd('prior2/jobs.json'),rd('prior2/artifacts.json'));prior3_metadata(rd('prior3/run.json'),rd('prior3/jobs.json'),rd('prior3/artifacts.json'))
  for k,n,h in (('prior',61772,'b8dd71bf8668ff1e984c7aac9280df82e040abe12fb09a385bebddfdcad6adc9'),('prior2',129426,'c10187a06f955925cb3f88e3bb91d2a4715d62f23697c458c98a589979322e67'),('prior3',265498,'ec26bd6605890aea19cd2e92e386923e61b84818addc75dd421b2750df31b521')):
   old=q.read(k+'/strict.zip');need((len(old),SHA(old))==(n,h),'fourth strict archive preserves exact prior terminal raw history '+k)
  need(q.read('union.json').decode().rstrip().endswith('AssertionError: actual complete chronological native pause/resume callback responses'),'fourth strict actual exact failed native resume chronology, not accepted')
 return True

def bootstrap_proof(pages):
 from browser import bootstrap_script
 runtime=pathlib.Path(__file__).with_name('runtime.js').read_text()
 for p in pages:
  c=p['bootstrapConfig'];need(type(c['seedEnabled'])is bool and (c['seed']is None or type(c['seed'])is str),'exact typed pre-navigation seed configuration')
  script=bootstrap_script(runtime,c['seed'],c['seedEnabled']).encode();need((c['scriptBytes'],c['scriptSHA256'])==(len(script),SHA(script)),'exact actual installed bootstrap expression')
  bs=p['bootstraps'];ds=p['documents'];need(len(bs)==len(ds)and len({b['loader']for b in bs})==len(ds),'exact bootstrap marker per real native document and loader')
  for b,d in zip(bs,ds):
   f=d['frame'];e=d['evidence'];t=d['terminal'];m=b['marker'];ctx=b['context']
   need(b['loader']==f['loaderId']and b['frame']==f['id']and ctx in d['contexts']and ctx['id']==t['executionContext']and ctx['auxData']['isDefault']is True and ctx['auxData']['frameId']==f['id']and ctx['origin']==p['origin'],'actual pre-source bootstrap and terminal current native default context')
   need(m==e['bootstrap']and m['url']==f['url']==t['url']and m['documentToken']==e['documentToken']==t['documentToken']and m['timeOrigin']==e['timeOrigin']==t['timeOrigin']and type(m['ordinal'])is int and m['ordinal']==1 and m['readyState']=='loading'and m['sourceRootAbsent']is True and m['sourceCanvasAbsent']is True,'actual synchronous bootstrap before source HTML DOM in current native document')
   need(m['seedEnabled']is c['seedEnabled']and m['seed']==c['seed']and m['seedUnits']==units(c['seed'])and m['seedApplied']is e['seedApplied']and m['raw']==e['initialRaw']and m['rawUnits']==e['initialUnits']==units(e['initialRaw'])and m['writes']==0 and m['lease'] is None and e['beforeSeedTime']<=e['initialTime']<=m['time']<=t['time'] and all(type(v)is not bool and math.isfinite(v)for v in (m['time'],m['timeOrigin'])),'actual precise pre-source bootstrap raw and UTF16 before any source custody')
   if m['seedApplied']:need(c['seedEnabled']is True and m['url']==p['origin']+ROOT and m['raw']==c['seed'],'owned first source document applied exact seed')
   else:need(e['beforeSeed']==m['raw'],'unseeded current document preserves exact existing raw')
   for k in ('events','frames','bindings','cameras','nativeHits','leases','files','blobs','modals','glEvents','glCalls','fileScopes','modalScopes','acceptScopes','writes','drivers'):
    for x in e[k]:need(type(x['ordinal'])is int and x['ordinal']>m['ordinal']and x.get('startTime',x['time'])>=m['time'],'all native observations and source binding strictly follow synchronous bootstrap')
   need(t['ordinal']>m['ordinal'],'native terminal follows bootstrap')
 return True
def bootstrap_fixture():
 from browser import bootstrap_script
 runtime=pathlib.Path(__file__).with_name('runtime.js').read_text()
 marker='wrong'+chr(0)+chr(0xd800)+'\n'
 strings=[bootstrap_script(runtime,s,True)for s in (None,marker)]
 # Reverse only the exact V12 native typed-position evidence block, recovering
 # the independently frozen previous QA runtime byte-for-byte before deriving
 # the earlier malformed wrapper. The positive script uses actual V12 bytes.
 need((len(runtime.encode()),SHA(runtime.encode()))==(20802,'c323520391ae3c559392ec94ab515f1cd2be50930fdce8534c4764e96891e10a'),'exact current V12 native runtime before historical reconstruction')
 begin=' function capturePositionF32(attr){\n';end=' q.hit=(ray,rig,view)=>'
 need(runtime.count(begin)==1 and runtime.count(end)==1 and runtime.index(begin)<runtime.index(end),'exact scoped new native typed-position block')
 v11=runtime[:runtime.index(begin)]+" q.geometry=()=>{const view=root().dataset.view,a=active(view);refs.scene.updateMatrixWorld(true);const c=q.camera();return {view,asset:a.which,raw:raw(),documentToken,camera:c,meshes:a.meshes.map(m=>{const g=m.geometry,attr=n=>g.attributes[n]?Array.from(g.attributes[n].array):null;return {name:m.name,parent:m.parent.name,uuid:m.uuid,owner:a.owners.get(m),visible:m.visible,matrix:m.matrixWorld.elements.slice(),inverse:m.matrixWorld.clone().invert().elements.slice(),position:attr('position'),normal:attr('normal'),uv:attr('uv'),index:g.index?Array.from(g.index.array):null,itemSize:g.attributes.position.itemSize,side:m.material.side,color:m.material.color.getHexString(),material:m.material.name??''}})}};\n"+runtime[runtime.index(end):]
 need((len(v11.encode()),SHA(v11.encode()))==(19591,'dba312023f2e2ecf14d0addd5448e83bacf153fc4f330113688b1e3cf79952ed'),'exact independently frozen prior V11 native QA runtime')
 # Reconstitute and hash the precise immutable V3 runtime bytes and former
 # page.add_init_script wrapper, not a similar malformed string.
 old_runtime=re.sub(r'^ const bootstrap=.*\n','',v11,flags=re.M).replace('q.evidence=()=>({documentToken,timeOrigin,bootstrap,','q.evidence=()=>({documentToken,timeOrigin,');old_runtime=old_runtime[:-2]+'};\n'
 need((len(old_runtime.encode()),SHA(old_runtime.encode()))==(19269,'baed9e89b97bbd64b6d6ec2eb7de4da19f9ca0156d2949c13d48d31076dde569'),'exact prior official malformed bootstrap runtime raw')
 malformed='('+old_runtime+')('+json.dumps({'key':KEY,'seed':marker,'seedEnabled':True})+')'
 js=r"""const vm=require('node:vm'),assert=require('node:assert/strict'),fs=require('node:fs');const q=JSON.parse(fs.readFileSync(0,'utf8'));for(const [i,script] of q.scripts.entries()){class Storage{constructor(){this.map=new Map} getItem(k){return this.map.get(k)??null} setItem(k,v){this.map.set(k,String(v))} removeItem(k){this.map.delete(k)}}class File{arrayBuffer(){}}class HTMLDialogElement{showModal(){}close(){}}class HTMLCanvasElement{getContext(){}}class CanvasRenderingContext2D{fillRect(){}fillText(){}}const window={localStorage:new Storage,sessionStorage:new Storage,addEventListener(){}},context={window,top:window,location:{origin:'http://127.0.0.1:8765',pathname:'/equipment-prototypes/07-13/current/',href:'http://127.0.0.1:8765/equipment-prototypes/07-13/current/'},document:{getElementById(){return null},readyState:'loading'},performance:{timeOrigin:1,now:()=>0},crypto:{randomUUID:()=> 'native-model'},Storage,File,HTMLDialogElement,HTMLCanvasElement,CanvasRenderingContext2D,URL,Blob,navigator:{},setTimeout};vm.runInNewContext(script,context);const e=window.__lsQA.evidence(),m=e.bootstrap;assert.equal(m.ordinal,1);assert.equal(m.readyState,'loading');assert.equal(m.sourceRootAbsent,true);assert.equal(m.sourceCanvasAbsent,true);assert.equal(m.raw,i?q.marker:null);assert.equal(m.seedApplied,true);assert.deepEqual(Array.from(m.rawUnits??[]),i?[119,114,111,110,103,0,55296,10]:[]);assert.equal(e.events.length,0);assert.equal(e.bindings.length,0);assert.equal(e.writes.length,0);assert.equal(e.leases.length,0)}assert.throws(()=>new vm.Script(q.malformed),SyntaxError);"""
 subprocess.run(['node','-e',js],input=json.dumps(dict(scripts=strings,marker=marker,malformed=malformed),ensure_ascii=True),text=True,check=True)
 return True
def font_domain_proof(pages,case):
 wanted=case=='visual'or case.startswith('narrow_')
 for p in pages:
  q=p.get('fontDomains')
  root=[d for d in p['documents']if d['frame']['url']==p['origin']+ROOT]
  if wanted and root:
   init=[v for v in p['frameEvents']if v['kind']=='initialTree'];need(len(init)==1 and type(q)is dict and type(q['initialTreeOrdinal'])is int and q['initialTreeOrdinal']==init[0]['ordinal'] and (q['blankFrame'],q['blankLoader'],q['blankURL'])==tuple(init[0]['params']['frameTree']['frame'][k]for k in ('id','loaderId','url')),'actual pristine native initial frame tree joins exact pre-navigation font domains')
   need(type(q)is dict and list(q)==['targetId','blankURL','blankFrame','blankLoader','initialTreeOrdinal','beforeNetwork','commands','afterNetwork','navigationURL']and q['targetId']==p['targetId']and q['blankURL']=='about:blank'and q['blankFrame']==root[0]['frame']['id']and type(q['blankLoader'])is str and bool(q['blankLoader'])and q['blankLoader']!=root[0]['frame']['loaderId']and q['beforeNetwork']==q['afterNetwork']==0 and q['commands']==[{'method':'DOM.enable','result':{}},{'method':'CSS.enable','result':{}}]and q['navigationURL']==root[0]['frame']['url'],'actual native font domains enabled exactly once on initial about:blank target before source navigation')
  else:need(q is None,'no late/foreign font domain enable receipt')
 return True
def verify(folder,case,pub,seeds,head,run,lineage):
 need(prior3_history(folder/'prior3',pub,seeds) and read(folder/'prior3-verified.json')=={'prior3':'exact cancelled history','run':OLD3_RUN},'exact capture-time third cancelled historical guard')
 need(prior4_history(folder/'prior4',pub,seeds)and read(folder/'prior4-verified.json')=={'prior4':'exact failed history','run':OLD4_RUN},'exact capture-time fourth RED historical guard')
 wd=read(folder/'native-watchdog.json');need(wd==dict(case=case,revision=head,outerLimitSeconds=1200,killAfterSeconds=15,exitCode=0,success=True) and type(wd['exitCode'])is int and wd['success'] is True,'exact successful bounded native process watchdog receipt')
 b=folder/'browser';need(not any((b/name).exists()for name in ('failure-cleanup.json','terminal-timeout.json'))and not list(b.glob('*.partial-*')),'successful native capture has no failed or incomplete teardown evidence');s=read(b/'status.json');need(s==dict(case=case,revision=head,error=None,pageerrors=[]),'actual native successful browser case')
 runner=read(folder/'runner.json');need(runner['QA_CASE']==case and runner['GITHUB_SHA']==head and runner['GITHUB_RUN_ID']==str(run) and runner['GITHUB_RUN_ATTEMPT']=='1' and runner['GITHUB_REF']==BRANCH and runner['GITHUB_JOB']=='capture' and runner['RUNNER_OS']=='Linux','actual exact natural runner case')
 need(read(folder/'first-natural-event.json')==dict(created=True,forced=False,deleted=False,before='0'*40,after=head,ref=BRANCH),'exact first natural branch creation')
 historical_inputs(pub,seeds)
 need(read(folder/'lineage.json')==lineage and read(folder/'source-pins.json')==read('scripts/equipment-models/07-13/source-pins.json'),'exact approved source and all inherited pins')
 need(read(folder/'published22.json')==read(folder/'published24.json')==pub and read(folder/'seeds22.json')==read(folder/'seeds24.json')==seeds,'fresh exact dual-runtime published source and fixture')
 for v in ('22','24'):
  log=(folder/('source'+v+'.log')).read_text();need('# tests 28'in log and '# pass 28'in log and '# fail 0'in log,'exact approved source tests both runtimes')
  need(read(folder/('fixture'+v+'.json'))==dict(positive=5,negative=5) and read(folder/('geometry-static'+v+'.json'))['positive']==5,'exact modeled QA fixtures')
 manifest=read(folder/'inventory.json');actual=[dict(path=str(p.relative_to(folder)),bytes=p.stat().st_size,sha256=SHA(p.read_bytes()))for p in sorted(folder.rglob('*'))if p.is_file()and p.name!='inventory.json'];need(manifest==actual,'complete exact actual raw evidence inventory')
 pages=read(b/'transport.json');snaps=read(b/'snapshots.json');sn={v['name']:v for v in snaps};need(len(sn)==len(snaps),'unique named actual snapshots');scenes=read(b/'scenes.json');rays=read(b/'rays.json');actions=read(b/'actions.json');files=read(b/'files.json');downloads=read(b/'downloads.json')
 bootstrap_proof(pages);font_domain_proof(pages,case);n,docs,appURL=transport(pages,pub,downloads);raw_history(docs,snaps,case)
 for p in pages:navigation_proof(p,pub,appURL)
 for key,(p,d,e)in docs.items():
  for s in snaps:
   if (s['page'],s['loader'])==key:check_snap(s,e)
  need(d['terminal']==sn[d['terminal']['name']],'exact terminal current native document receipt')
  debugger_proof(p,d,e,pub,appURL)
  if d['frame']['url'].endswith(ROOT):frames_check(p,d,e,pub,appURL)
 # Independent rebuilt source geometry, not just dual capture-job receipts.
 fresh=json.loads(subprocess.check_output(['node','scripts/equipment-models/07-13/geometry.mjs',str(b/'scenes.json')],text=True));need(read(folder/'geometry22.json')==read(folder/'geometry24.json')==fresh and len(fresh)==len(scenes),'exact independent native reciprocal source mesh roster')
 for g,x in zip(scenes,fresh):
  need(g['id'] in range(len(scenes))and scenes[g['id']]==g,'exact native scene id');_,_,e=docs[(g['page'],g['loader'])];scene_check(g,x,e)
 for r in rays:verify_ray(r,scenes[r['geometry']],sn,docs)
 writes=case_proof(case,sn,docs,rays,actions,files,downloads,scenes,b,seeds,pub)
 images=read(b/'images.json');roles=read(b/'roles.json');layouts=read(b/'layouts.json')
 wantImages=[f'{t}-{v}'for t in ('light','dark')for v in ('whole','vessel','poster','desk-top')]if case=='visual'else [f'{t}-{v}'for t in ('light','dark')for v in ('desk-top','vessel')]if case.startswith('narrow_')else[]
 wantRoles=[f'{t}-role-{v}'for t in ('light','dark')for v in ('h1','ls0713-identity','ls0713-counts','ls0713-authority')+(('ls0713-replay-summary',)if case=='visual'else())]if wantImages else[]
 need([r['name']for r in images]==wantImages and [r['name']for r in roles]==wantRoles and len(layouts)==(2 if case.startswith('narrow_')else 0),'exact native image role layout coverage')
 fonts=texture_font_roster(read(b/'native-fonts.json'),b,sn,docs,case);textures=sum(model_proof(r,b,sn,docs,scenes,fonts,pub)for r in images);glyphs=sum(role_proof(r,b,sn,docs)for r in roles);lay=sum(layout_proof(r,sn,case)for r in layouts)
 if case=='focus':
  controls=read(b/'focus-controls.json');need([x['stage']for x in controls]==[k+'-'+s for k in ('mouse','pen','touch')for s in ('arm','depart','return')],'exact native focus driver activation roster')
  for x in controls:need(type(x['window'])is str and x['window'].isdigit()and x['target']in ('source','peer') and x['targetId'] in {p['targetId']for p in pages} and x[x['target']]['focused'] and not x[x['target']]['hidden'],'actual active source/peer native X11 window')
  a=(folder/'focus-crPage-original.js').read_bytes();z=(folder/'focus-crPage-patched.js').read_bytes();need((len(a),SHA(a),len(z),SHA(z))==(46641,'71aab16b0912f23cb9aa3095b8072bfc6fbd6e47e4e13a7be3684b796aa1cd28',46642,'13b187fcf0558fb182751ada23d5864f5ba1daba7a7b5b585cfd7a7b974c63cd'),'exact reviewed Playwright native-focus only driver')
 return dict(case=case,requests=n,documents=len(docs),snapshots=len(sn),scenes=len(scenes),rays=len(rays),writes=writes,images=len(images),glyphs=glyphs,textureLabels=textures,layoutRows=lay)
def navigation_fixture(documents=2,peer=False,initialEvent=False):
 # Modeled CDP event receipts with chronological real-shaped callback fields.
 # No prior cancelled case is retrospectively promoted to a native success.
 origin='http://127.0.0.1:43210';appURL=ROOT+'app.mjs?viewer-theme=1';app=origin+appURL;digest='a'*64;pub={'files':{ROOT+'app.mjs':{'bytes':23191,'sha256':digest}}};f0=dict(id='F',loaderId='B',url='about:blank');frames=[];pauses=[];timeline=[];binds=[];ds=[];boot=[];scripts=[];live={};root=f0;fo=None;clock=100
 def tick():
  nonlocal clock
  clock+=10;return clock
 def event(kind,params):
  v=dict(kind=kind,ordinal=len(frames)+1,observedNs=tick(),params=params);frames.append(v);return v['ordinal']
 if initialEvent:fo=event('Page.frameNavigated',{'frame':f0})
 it=event('initialTree',{'frameTree':{'frame':f0}})
 if fo is None:fo=it
 def context(cid,site,default=True):
  c=dict(id=cid,origin=site,auxData=dict(isDefault=default,type='default'if default else'isolated',frameId='F'));live[str(cid)]=c;return c,event('Runtime.executionContextCreated',{'context':c})
 context(1,'://')
 def parsed(id,url,ctx,hash0='b'*64,isModule=True):
  sc=dict(scriptId=id,url=url,isModule=isModule,executionContextId=ctx['id'],executionContextAuxData=ctx['auxData'],hash=hash0);scripts.append(sc);return sc,event('Debugger.scriptParsed',sc)
 def physical(reason,sc,loc,bps,frameOrd):
  x=dict(ordinal=len(pauses)+1,observedNs=tick(),reason=reason,data={'scriptId':sc['scriptId'],'url':sc['url']}if reason=='instrumentation'else None,hitBreakpoints=bps,location=loc,frameEventOrdinal=frameOrd,resume={},resumeCallNs=clock+5,resumedNs=tick(),previousActivePauseOrdinal=None,activePauseOrdinalAfterResume=None,pausedAfterResume=False,frame=root['id'],loader=root['loaderId'],url=root['url'],executionContextId=sc['executionContextId'],contextEventOrdinal=next(v['ordinal']for v in frames if v['kind']=='Runtime.executionContextCreated' and v['params']['context']['id']==sc['executionContextId']),scriptEventOrdinal=next(v['ordinal']for v in frames if v['kind']=='Debugger.scriptParsed'and v['params']['scriptId']==sc['scriptId']));pauses.append(x);return x
 arm=None
 for j in range(documents):
  source=not peer
  if source:
   arm=dict(id=root['id'],loaderId=root['loaderId'],url=root['url'],frameEventOrdinal=fo,navigationOrdinal=len(frames))
   timeline.append(dict(kind='arm',ordinal=len(timeline)+1,breakpointId='8:beforeScriptExecution',previousFrame=arm,armedNs=clock+1,armResponse={'breakpointId':'8:beforeScriptExecution'}))
  event('Page.frameStartedLoading',dict(frameId='F'));event('Runtime.executionContextsCleared',{});live.clear()
  root=dict(id='F',loaderId='L'+str(j),url=origin+(ROOT if source else'/qa-peer.html'));fo=event('Page.frameNavigated',{'frame':root,'type':'Navigation'})
  ctx,ci=context(3+j*2,origin);isolated,_=context(4+j*2,origin,False)
  ds.append(dict(frame=root))
  if source:
   unrelated,ui=parsed('init'+str(j),'',isolated,isModule=False);physical('instrumentation',unrelated,dict(scriptId=unrelated['scriptId'],lineNumber=0,columnNumber=0),[],fo)
   sc,si=parsed('app'+str(j),app,ctx,digest);nav=dict(frameEventOrdinal=fo,contextEventOrdinal=ci,scriptEventOrdinal=si)
   loc=dict(scriptId=sc['scriptId'],lineNumber=159,columnNumber=0);ph=physical('instrumentation',sc,loc,[],fo)
   timeline.append(dict(kind='instrumentation',ordinal=len(timeline)+1,breakpointId='8:beforeScriptExecution',reason='instrumentation',nativeData=ph['data'],script=sc,context=ctx,frame='F',loader=root['loaderId'],url=root['url'],bytes=23191,sha256=digest,disarmedNs=ph['observedNs']+1,disarmResponse={},**nav))
   bp='bind:'+str(j);loc=dict(scriptId=sc['scriptId'],lineNumber=138,columnNumber=10);physical('other',sc,loc,[bp],fo)
   r=dict(kind='pause',ordinal=len(timeline)+1,breakpointId=bp,scriptId=sc['scriptId'],loader=root['loaderId'],frame='F',location=loc,reason='other',**nav);timeline.append(r)
   binds.append(dict(debugOrdinal=r['ordinal'],breakpointId=bp,script=sc,context=ctx,frame='F',loader=root['loaderId'],url=root['url'],location=loc,bytes=23191,sha256=digest,**nav))
  confirm=event('unpausedTreeConfirm',dict(tree={'frameTree':{'frame':root}},frameEventOrdinal=fo,queryCallNs=clock+5));boot.append(dict(frame='F',loader=root['loaderId'],context=ctx,frameEventOrdinal=fo,treeConfirmOrdinal=confirm))
 p=dict(origin=origin,frameEvents=frames,frameCache=root,frameCacheOrdinal=fo,framePending=False,paused=False,activePauseOrdinal=None,instrumentation=None,live=live,scripts=scripts,documents=ds,bootstraps=boot,pauseEvents=pauses,debugTimeline=timeline,bindings=binds,hits=[],fileScopes=[],modalScopes=[],acceptScopes=[],armFrame=arm)
 return p,pub,appURL


def selftest(seeds):
 bootstrap_fixture();pos=2;neg=1
 def ok(v):
  nonlocal pos
  need(v,'positive modeled independent verifier fixture');pos+=1
 def no(f):
  nonlocal neg
  try:f()
  except (AssertionError,ValueError,KeyError,TypeError):neg+=1;return
  raise AssertionError('modeled forged receipt accepted')
 for x in seeds.values():ok(report(x['raw'])==x['report'] and state(x['raw'])[0]==x['state'])
 no(lambda:encode([dict(action='retrieve',value=None),dict(action='retrieve',value=None)]));no(lambda:encode([dict(action='place',value='T1-A1')]));no(lambda:encode([dict(action='select',value='foreign')]));no(lambda:state(seeds['a']['raw']+' '));no(lambda:state(seeds['a']['raw'].replace('V03','V99')));ok(units('wrong'+chr(0)+chr(0xd800)+'\n')[-3:]==[0,55296,10])
 site=dict(path='/a.mjs',line=2,column=5,endColumn=15);origin='http://127.0.0.1:1234';ok(stack_site('Error\n    at f (http://127.0.0.1:1234/a.mjs:3:9)',site,origin));no(lambda:stack_site('Error\n comment http://127.0.0.1:1234/a.mjs:3:9',site,origin));no(lambda:stack_site('Error\n    at f (http://127.0.0.1:1234/a.mjs:9:9)',site,origin))
 ok(source_path(origin+ROOT,origin)==(ENTRY,ROOT));no(lambda:source_path(origin+'/../a',origin));no(lambda:source_path('https://evil.example/a',origin))
 # Native raw Float32 position includes negative zero which canonical JSON
 # serializes as zero. Preserve source hash and exact numeric projection.
 import struct,copy
 raw=struct.pack('<3f',-0.,.125,2.);encoded=base64.b64encode(raw).decode();pos0=dict(position=[0,.125,2],positionF32=dict(encoding='f32le',count=3,bytes=12,base64=encoded,sha256=SHA(raw)));exp0=dict(positionCount=1,positionSha256=SHA(raw))
 ok(position_proof(pos0,exp0))
 raw2=struct.pack('<3f',0.,.125,2.)
 for fields in ({'base64':base64.b64encode(raw2).decode(),'sha256':SHA(raw2)},{'bytes':11},{'count':2},{'encoding':'other'},{'base64':encoded+'='},{'sha256':'0'*64}):
  bad=copy.deepcopy(pos0);bad['positionF32'].update(fields);no(lambda bad=bad:position_proof(bad,exp0))
 for val in (True,.12500001,-.125):
  bad=copy.deepcopy(pos0);bad['position'][1]=val;no(lambda bad=bad:position_proof(bad,exp0))
 # Exact historical native glyph crops, source gates exercised as regression
 # samples only; next real browser still must supply same-document native font.
 retained_visual=json.loads(r'{"lcd": {"png": "iVBORw0KGgoAAAANSUhEUgAAAAkAAAAZCAIAAABsJZPcAAAANUlEQVR4nGN8cf8cAw7AwsDAwPD6cF32hEMfYWKizh2TsiyEGJhwaWJgGJUblaOaHCOe9AkAoywMXaAmHYQAAAAASUVORK5CYII=", "char": "I", "size": 34, "scaleX": 1, "ink": [40, 38, 33], "paper": [232, 223, 206], "ps": "LiberationSans-Bold", "family": "Liberation Sans"}, "desc": {"png": "iVBORw0KGgoAAAANSUhEUgAAAB0AAABhCAIAAAClET3iAAAGG0lEQVR4nO3YaVATVxwA8H+Q0SQQICRQQG7kJhzaVm1FcTjEcggKInhhobYoRisUEGprW6222o7VehQGtHhVRTkUUCm2SgstSkWugBwGUEggCWdwoSP0w6abZHMIQWc60/w/vff2vd++vOw7dgn93CZ4BaHxKlC1q3bVrtpVu2pX7apdtat21a7a/d+4La2PYz7Y6ekTGv3ejnpWEwAQXvj+1s3h1jU0cbk92tpaDna2DvZzcBWqH9ZtS9iNIAiaJRKJOefTNZWINXWskxnZ96qqceUL589LTWIavWYIAOz2TmaiGAUABEGKbpYq7G9W9oUT6dkAYG1pHrd541wPxtjoWFV17bGTp7s5XH2q3tf7PnZzdd71yZc8ft+SRfO/O5aJtY1cHSLf3X/w6NX8IhTNzjwya9Ys7NLg0FDE+jgejw8A0etXX8krunwunaZPXRUZ09HZhdZJS2bK+d/SM8+gKADEb3lXEgUAHQolNjoSTZ8+c8md4UzTpwJAVMRKtNB0trG/71L8+LaxOzJOnceyLk4Osje2t7PB0mXlf3Z1c0yMjVaFBMyxsapvaPLz8SISifj+ZmSdlcySySRZV5+qJ5m9cCkPTbgxnKIiQuk0KuCeXx6/75c7v8tCyiPv2s2RkWe4Qik3t6D4+fPxqboIglzNL1TmllfcmyqKRuX9amVuSxtbNZfH71PoDg4OS06bKYVAoNgdFg6rhgKAoK9/YmJCgTssVNmdmJjgC/rluxoa01ozNTVnyHf19HSn4+rqUOS76DRXLbS0yAQCQb5LIBB0KBSZJpMKS3MzXInUmDo62Krmurk6K3OXeC5QzfWSaSjlLl38lgqosZGhhztDmUun0/x9l74Qkp4BEBMdJVsH/8xu3xpDJBKxLI8nkG3Dbu/E0na2NsEBfi926XRarMT971U9kG1zp6wCSycnbMU9YfJdANi4Ljx8ZSCaPnI8C9sN0aipY+UWFKPp3Skfuro4ygqg5FyyZ++hwhulaHpdZNiKQD9tLXJZeeW3R9LRZS8tmRkStFxuWznuxZyC3ILi1jY2iUQ0oOtTqVQ2u2NgcAirYGBAe2Oee/T61VYW5opQKXdgcGjbzlRWY8s7/t5rwkIcHcTnpZo61tjY3xRtLSMjQ9w6oCjE+/zR45msxpaUxPhVIQG4SooGUUmI/rc2dkf+9ZskElEWVS1ELov1CADMTGe/FFTsog/To+bWltbHL8UVja9wRLQJbXp/Z+Byb8+3F5iZmpiZmkzXNTcTjQCCIDm5hTm5+HOGoqDTadaW5jbWFhvWhtNp+li5aBysrSxU6xePx6+8/+DCpbyojVse1jbg3dfnutnZ2ihoO6no6x+IjUt4UF0r5QLAvj3Jhob06dAAcPTEKbxraWGWcy4jNFjhlJ9M1NazfiuvBNx6RiIRU5OYpUWXUxLjJzlfZePXuxUgOY+xmDlTs7a+cWBwyMOd8dXetBkzNIaHhUNDQqFQOD6Brzw+/rybw62uabheVIKW9PT2ynFZjc2pn+5/8rTbz3vJvs9S0EIdCgWMlfVxRaB/SJB/bFwCAHB7eIAbhztlFRtimU+edjvYz8HQSYYbwyl8ZRAA8Ph8KbfwRmnirs/R9IEv0qaEouHi7ADoj8NcvqDv0OETaDo0ePlsEyMVXD1dXQCg02liN+vHn7Bzqq/3YhVQAOBwuQDg7Ggvdv/6d56AxFox1bhf9RAAfL09xa7k8iiQPiFPMvr6B0pu33VzdZbqL/pyjgarqVkFd8/egwQCIS2ZiWZFrtfihViNizkFo2NjU0IPHPq+/I+q5ISt2CYtcjdtWIMtOm2P2785fHKSIru9c3N80pW8wh3xsZJ7o3iff9Tcuv2jT9EPAAAQERYcu2mtnq6OEjE962xJ6V0ymZSaxFzm4yV5VepcIhSOHPvh9PXikmfPEAAgkYhhoYFuDCcrSwtzM5OnXRweX9DTy+PxBDV1DT/fLgOAZT5ezC0xsgusnHPU6Oho8a3b+ddu1TU0Kuqshztj0cI3gwJ8qQredpR9N0IQpIvT09vL43B7+QIBmUTW1dUxoOu7ONlLnmWn7E4n/tvf5WTjH9XoRFWDDXTzAAAAAElFTkSuQmCC", "clip": [0, 0, 29, 90], "d": {"text": "Worthington LS6000", "tag": "H1", "lineHeight": "80.36px"}, "v": {"node": 0, "offset": 7, "end": 8, "char": "g", "rect": [0.515625, 0.78125, 28.3125, 96], "font": "\"BTS Headline\", serif", "weight": "400", "size": "82px", "color": "rgb(37, 37, 34)", "transform": "none"}, "size": 82.0, "ink": [37, 37, 34], "paper": [240, 233, 217]}}')
 lcd=retained_visual['lcd'];q=Image.open(io.BytesIO(base64.b64decode(lcd['png']))).convert('RGB');font=native_font_file(lcd['ps'],lcd['family']);box=(0,0,*q.size);args=(box,lcd['char'],font['path'],font['index'],lcd['size'],lcd['scaleX'],lcd['ink'],lcd['paper'])
 lcd_probe_glyph(q,*args);pos+=1
 for mode in ('erased','single','foreign'):
  bad=Image.new('RGB',q.size,tuple(lcd['paper']))
  if mode=='single':bad.putpixel((q.width//2,q.height//2),tuple(lcd['ink']))
  elif mode=='foreign':
   for y in range(q.height):
    for x in range(q.width):
     if max(abs(a-b)for a,b in zip(q.getpixel((x,y)),lcd['paper']))>4:bad.putpixel((x,y),(0,255,255))
  no(lambda bad=bad:lcd_probe_glyph(bad,*args))
 dc=retained_visual['desc'];q=Image.open(io.BytesIO(base64.b64decode(dc['png']))).convert('RGB');args=(dc['clip'],dc['d'],dc['v'],'BTS Headline/400',dc['size'],dc['ink'],dc['paper']);ok(h1_g_descender(q,*args))
 for mode in ('erased','single','foreign'):
  bad=q.copy()
  for y in range(dc['clip'][3],q.height):
   for x in range(q.width):
    if mode=='foreign'and max(abs(a-b)for a,b in zip(q.getpixel((x,y)),dc['paper']))>12:bad.putpixel((x,y),(0,255,255))
    elif mode!='foreign':bad.putpixel((x,y),tuple(dc['paper']))
  if mode=='single':bad.putpixel((2,dc['clip'][3]),tuple(dc['ink']))
  no(lambda bad=bad:h1_g_descender(bad,*args))
 no(lambda:h1_g_descender(q,dc['clip'],dc['d'],dict(dc['v'],offset=8),'BTS Headline/400',dc['size'],dc['ink'],dc['paper']))
 # Source V3 narrow range: model exact historical 2px UA margin counterexample
 # and corrected label-aligned range without inventing new actual screenshots.
 v=dict(id='ls0713-replay',tag='INPUT',rect=[12,2396.34375,281,30.78125]);par=dict(tag='LABEL',rect=[12,2365.703125,281,63.421875],client=281,scroll=281);sec=dict(id='ls0713-inventory',tag='SECTION',client=281,scroll=281)
 ok(replay_range_layout(v,par,sec));no(lambda:replay_range_layout(dict(v,rect=[14,*v['rect'][1:]]),dict(par,scroll=283),dict(sec,scroll=283)));no(lambda:replay_range_layout(v,dict(par,scroll=283),sec));no(lambda:replay_range_layout(v,par,dict(sec,scroll=283)))
 # Genuine pinned raster and explicit erased, wrong-glyph and displaced-component negatives.
 face='BTS Century/400';font=ImageFont.truetype(FONT_PATHS[face],36);im=Image.new('RGB',(50,52),(240,233,217));ImageDraw.Draw(im).text((8,0),'W',font=font,fill=(37,37,34));ink=(37,37,34);paper=(240,233,217);ink_support(im,(0,0,50,52),'W',face,36,ink,paper);pos+=1
 no(lambda:ink_support(Image.new('RGB',im.size,paper),(0,0,50,52),'W',face,36,ink,paper))
 no(lambda:rect_crop([-1,0,5,10],im));no(lambda:rect_crop([0,0,0,10],im))
 # Exact real owner/graph fixtures and explicit adversaries. This is modeled,
 # not a substitute for the first native run.
 source='/equipment-prototypes/07-13/current/app.mjs';child='/equipment-prototypes/07-13/current/rig.mjs';edge=dict(parent=source,path=child,url=child,kind='esm-static',line=4,column=10,endColumn=20)
 graph={'files':{source:{'edges':[edge]},child:{'edges':[]}},'sites':[]};req={'type':'Script','initiator':{'type':'script','url':origin+source+'?viewer-theme=1','lineNumber':4,'columnNumber':12}};live={source:{source+'?viewer-theme=1'},child:{child}}
 edge_owner(req,child,child,origin,origin+ROOT,live,graph);pos+=1
 for x in [{**req,'type':'Image'},{**req,'initiator':{**req['initiator'],'columnNumber':99}},{**req,'initiator':{**req['initiator'],'url':origin+source+'?foreign=1'}}]:no(lambda x=x:edge_owner(x,child,child,origin,origin+ROOT,live,graph))
 no(lambda:edge_owner(req,child,child,origin,origin+ROOT,{child:{child}},graph))
 lock=dict(documentToken='d',leases=[dict(ordinal=1,time=1,documentToken='d',token=1,stage='request',name=KEY,mode='exclusive',ifAvailable=True,lease=None),dict(ordinal=2,time=2,documentToken='d',token=1,stage='callback',name=KEY,mode='exclusive',granted=True,lease=1),dict(ordinal=3,time=3,documentToken='d',token=1,stage='settled',lease=None)])
 ok(lease_at(lock,3)==1 and lease_at(lock,4)is None);no(lambda:lease_at({**lock,'documentToken':'foreign'},4))
 no(lambda:lease_at({**lock,'leases':[lock['leases'][1]]},4))
 no(lambda:nochange(dict(raw=None,writes=0),dict(raw=seeds['a']['raw'],writes=0)))
 no(lambda:nochange(dict(raw=None,writes=0),dict(raw=None,writes=1)))
 # Exact r182 native default-framebuffer expected value is not a linear color.
 ok(matte('light')!=matte('dark') and matte('light')[3]==matte('dark')[3]==1)
 no(lambda:source_path(origin+'/a%2fb',origin));no(lambda:source_path(origin+'/a#x',origin))
 no(lambda:rgb('rgba(1,2,3,.5)'))
 import copy
 bad=copy.deepcopy(lock)
 for v in bad['leases']:v['token']=-1
 no(lambda:lease_at(bad,4))
 bad=copy.deepcopy(lock);bad['leases'].append(dict(lock['leases'][1],ordinal=4,time=4));no(lambda:lease_at(bad,5))
 bad=copy.deepcopy(lock);bad['leases'][2]['stage']='complete';no(lambda:lease_at(bad,5))
 bad=copy.deepcopy(lock);bad['leases'][1]['lease']=None;no(lambda:lease_at(bad,5))
 # Exact prior ACTUAL2 signed source text receipts, only a modeled
 # regression here. The original run lacked same-document native font bytes.
 # The next native run still must prove exact same-document selected font.
 retained=json.loads(r'{"bold 19px sans-serif":{"font":"bold 19px sans-serif","text":"ART-A","align":"start","baseline":"alphabetic","prefix":[0,13.72119140625,27.4423828125,39.04833984375,44.3271484375,58.04833984375],"members":[{"char":"A","width":13.72119140625,"left":0,"right":14,"ascent":13,"descent":0},{"char":"R","width":13.72119140625,"left":-1,"right":14,"ascent":13,"descent":0},{"char":"T","width":11.60595703125,"left":0,"right":12,"ascent":13,"descent":0},{"char":"-","width":6.3271484375,"left":0,"right":6,"ascent":7,"descent":-4},{"char":"A","width":13.72119140625,"left":0,"right":14,"ascent":13,"descent":0}],"metrics":{"width":58.04833984375,"left":0,"right":58.3271484375,"ascent":13,"descent":0}},"19px sans-serif":{"font":"19px sans-serif","text":"Independent original artwork \u00b7 millimeters only","align":"start","baseline":"alphabetic","prefix":[0,5.27880859375,15.845703125,26.41259765625,36.9794921875,47.54638671875,58.11328125,68.68017578125,79.2470703125,89.81396484375,100.380859375,105.65966796875,110.9384765625,121.50537109375,127.83251953125,132.0537109375,142.62060546875,146.841796875,157.40869140625,167.9755859375,172.19677734375,177.4755859375,188.04248046875,194.36962890625,199.6484375,213.36962890625,223.9365234375,230.263671875,239.763671875,245.04248046875,251.36962890625,256.6484375,272.4755859375,276.69677734375,280.91796875,285.13916015625,289.3603515625,305.1875,315.75439453125,321.033203125,331.60009765625,337.92724609375,347.42724609375,352.7060546875,363.27294921875,373.83984375,378.06103515625,387.56103515625],"members":[{"char":"I","width":5.27880859375,"left":-1,"right":4,"ascent":13,"descent":0},{"char":"n","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":0},{"char":"d","width":10.56689453125,"left":0,"right":10,"ascent":13,"descent":0},{"char":"e","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"p","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":4},{"char":"e","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"n","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":0},{"char":"d","width":10.56689453125,"left":0,"right":10,"ascent":13,"descent":0},{"char":"e","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"n","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":0},{"char":"t","width":5.27880859375,"left":0,"right":6,"ascent":12,"descent":0},{"char":" ","width":5.27880859375,"left":0,"right":0,"ascent":0,"descent":0},{"char":"o","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"r","width":6.3271484375,"left":-1,"right":7,"ascent":11,"descent":0},{"char":"i","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"g","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":4},{"char":"i","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"n","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":0},{"char":"a","width":10.56689453125,"left":0,"right":11,"ascent":10,"descent":0},{"char":"l","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":" ","width":5.27880859375,"left":0,"right":0,"ascent":0,"descent":0},{"char":"a","width":10.56689453125,"left":0,"right":11,"ascent":10,"descent":0},{"char":"r","width":6.3271484375,"left":-1,"right":7,"ascent":11,"descent":0},{"char":"t","width":5.27880859375,"left":0,"right":6,"ascent":12,"descent":0},{"char":"w","width":13.72119140625,"left":1,"right":14,"ascent":10,"descent":0},{"char":"o","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"r","width":6.3271484375,"left":-1,"right":7,"ascent":11,"descent":0},{"char":"k","width":9.5,"left":-1,"right":10,"ascent":13,"descent":0},{"char":" ","width":5.27880859375,"left":0,"right":0,"ascent":0,"descent":0},{"char":"\u00b7","width":6.3271484375,"left":-2,"right":5,"ascent":6,"descent":-4},{"char":" ","width":5.27880859375,"left":0,"right":0,"ascent":0,"descent":0},{"char":"m","width":15.8271484375,"left":-1,"right":15,"ascent":10,"descent":0},{"char":"i","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"l","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"l","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"i","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"m","width":15.8271484375,"left":-1,"right":15,"ascent":10,"descent":0},{"char":"e","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"t","width":5.27880859375,"left":0,"right":6,"ascent":12,"descent":0},{"char":"e","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"r","width":6.3271484375,"left":-1,"right":7,"ascent":11,"descent":0},{"char":"s","width":9.5,"left":0,"right":9,"ascent":10,"descent":0},{"char":" ","width":5.27880859375,"left":0,"right":0,"ascent":0,"descent":0},{"char":"o","width":10.56689453125,"left":0,"right":10,"ascent":10,"descent":0},{"char":"n","width":10.56689453125,"left":-1,"right":10,"ascent":10,"descent":0},{"char":"l","width":4.22119140625,"left":-1,"right":3,"ascent":13,"descent":0},{"char":"y","width":9.5,"left":0,"right":10,"ascent":10,"descent":4}],"metrics":{"width":387.56103515625,"left":-1,"right":388.06103515625,"ascent":13,"descent":4}}}')
 for css,q in retained.items():
  ps='LiberationSans-Bold'if css.startswith('bold')else'LiberationSans'
  native=native_font_file(ps,'Liberation Sans');font=native['path'];index=native['index'];fonts={css:(font,index)}
  ok(text_metrics(q,fonts)==(font,index,19))
  ch='-'if css.startswith('bold')else '·';i=next(i for i,v in enumerate(q['members'])if v['char']==ch);actual=q['members'][i]
  need(actual['descent']==-4,'exact prior native negative high punctuation descent')
  f=ImageFont.truetype(font,76,index=index);up,down=(v/4 for v in f.getmetrics());m={k:actual[k]for k in ('width','left','right','ascent','descent')};m.update(fontAscent=up,fontDescent=down)
  ok(probe_member_metric(m,ch,f)['descent']<0)
  forged=copy.deepcopy(q);forged['members'][i]['descent']=0;no(lambda forged=forged,fonts=fonts:text_metrics(forged,fonts))
  no(lambda m=m,ch=ch,f=f:probe_member_metric(dict(m,descent=0),ch,f))
  if css=='19px sans-serif':
   forged=copy.deepcopy(q);sp=next(x for x in forged['members']if x['char'].isspace());sp['right']=1;no(lambda:text_metrics(forged,fonts))
 # Exact prior native centered/middle zero-extent space and lettering.
 retained_center=json.loads(r'{"font":"bold 34px sans-serif","text":"T1  DRY INDEX","align":"center","baseline":"middle","prefix":[0,20.7685546875,39.677734375,49.1240234375,58.5703125,83.1240234375,107.677734375,129.09375,138.5400390625,147.986328125,172.5400390625,197.09375,219.771484375,242.44921875],"members":[{"char":"T","width":20.7685546875,"left":10.38427734375,"right":10.61572265625,"ascent":13.625,"descent":9.375},{"char":"1","width":18.9091796875,"left":7.45458984375,"right":8.54541015625,"ascent":13.625,"descent":9.375},{"char":" ","width":9.4462890625,"left":4.72314453125,"right":-4.72314453125,"ascent":-9.375,"descent":9.375},{"char":" ","width":9.4462890625,"left":4.72314453125,"right":-4.72314453125,"ascent":-9.375,"descent":9.375},{"char":"D","width":24.5537109375,"left":10.27685546875,"right":11.72314453125,"ascent":13.625,"descent":9.375},{"char":"R","width":24.5537109375,"left":10.27685546875,"right":11.72314453125,"ascent":13.625,"descent":9.375},{"char":"Y","width":22.677734375,"left":11.3388671875,"right":11.6611328125,"ascent":13.625,"descent":9.375},{"char":" ","width":9.4462890625,"left":4.72314453125,"right":-4.72314453125,"ascent":-9.375,"descent":9.375},{"char":"I","width":9.4462890625,"left":2.72314453125,"right":3.27685546875,"ascent":13.625,"descent":9.375},{"char":"N","width":24.5537109375,"left":10.27685546875,"right":10.72314453125,"ascent":13.625,"descent":9.375},{"char":"D","width":24.5537109375,"left":10.27685546875,"right":11.72314453125,"ascent":13.625,"descent":9.375},{"char":"E","width":22.677734375,"left":9.3388671875,"right":10.6611328125,"ascent":13.625,"descent":9.375},{"char":"X","width":22.677734375,"left":11.3388671875,"right":11.6611328125,"ascent":13.625,"descent":9.375}],"metrics":{"width":242.44921875,"left":121.224609375,"right":121.546875,"ascent":13.625,"descent":9.375}}');native=native_font_file('LiberationSans-Bold','Liberation Sans');font=native['path'];index=native['index'];fonts={'bold 34px sans-serif':(font,index)}
 ok(text_metrics(retained_center,fonts)==(font,index,34))
 i=next(i for i,v in enumerate(retained_center['members'])if v['char']==' ')
 for fields in ({'left':0,'right':0},{'ascent':0,'descent':0},{'right':0},{'descent':0}):
  forged=copy.deepcopy(retained_center);forged['members'][i].update(fields);no(lambda forged=forged:text_metrics(forged,fonts))
 # Actual reference raster test fixture; not Chromium evidence.
 def mock_draw(text,x,y,css,align,baseline,maxwidth,ink,p,fonts):
  path,index=fonts[css];size=int(css.split()[-2].removesuffix('px'));f=ImageFont.truetype(path,size,index=index);anchor=('m'if align=='center'else'l')+('m'if baseline=='middle'else's')
  def measure(ch):
   return signed_ink_metrics(f,ch,anchor,scale=1)
  ImageDraw.Draw(p).text((x,y+(ink_middle_shift(f,1)if baseline=='middle'else 0)),text,font=f,fill=ink,anchor=anchor[0]+'s')
  return dict(text=text,x=x,y=y,font=css,align=align,baseline=baseline,max=maxwidth,ink='#'+''.join(f'{c:02x}'for c in ink),stack='Error\n    at labelCanvas (http://127.0.0.1:1234/equipment-prototypes/07-13/current/app.mjs?viewer-theme=1:58:100)',prefix=[f.getlength(text[:i])for i in range(len(text)+1)],members=[dict(char=c,**measure(c))for c in text],metrics=measure(text))
 fs={css:(FONT_PATHS['BTS Gothic/400'],0)for css in TEXTURE_FONTS};paper=(232,223,206);ink=(40,38,33);mat=Image.new('RGB',(256,96),paper);v=mock_draw('V01',128,48,TEXTURE_FONTS[0],'center','middle',244,ink,mat,fs);t={'draws':[v]}
 label_shape(mat,t,'V01',fs);pos+=1
 bars=Image.new('RGB',(256,96),paper);draw=ImageDraw.Draw(bars)
 for x in (102,122,142):draw.rectangle((x,38,x+5,57),fill=ink)
 no(lambda:label_shape(bars,t,'V01',fs));no(lambda:label_shape(Image.new('RGB',(256,96),paper),t,'V01',fs))
 wrong=Image.new('RGB',(256,96),paper);mock_draw('III',128,48,TEXTURE_FONTS[0],'center','middle',244,ink,wrong,fs);no(lambda:label_shape(wrong,t,'V01',fs))
 shifted=Image.new('RGB',(256,96),paper);shifted.paste(mat,(40,10));no(lambda:label_shape(shifted,t,'V01',fs))
 foreign=Image.new('RGB',(256,96),(255,0,255));foreign.paste(mat.crop((75,20,181,76)),(75,20));no(lambda:label_shape(foreign,t,'V01',fs))
 # Genuine central glyphs with one foreign pixel outside the independent whole-text envelope.
 far=mat.copy();far.putpixel((2,2),(232,222,206));no(lambda:label_shape(far,t,'V01',fs))
 bx=source_text_box(v,fs,mat);inside=next((x,y)for y in range(bx[1],bx[3])for x in range(bx[0],bx[2])if mat.getpixel((x,y))==paper)
 alien=mat.copy();alien.putpixel(inside,(232,38,206));no(lambda:label_shape(alien,t,'V01',fs))
 antialias=mat.copy();antialias.putpixel(inside,tuple(round((a+b)/2)for a,b in zip(ink,paper)));label_shape(antialias,t,'V01',fs);pos+=1
 blankframe=dict(id='F',url='http://127.0.0.1:1234'+ROOT,loaderId='L');page=dict(targetId='T',origin='http://127.0.0.1:1234',documents=[dict(frame=blankframe)],frameEvents=[dict(kind='initialTree',ordinal=1,params=dict(frameTree=dict(frame=dict(id='F',url='about:blank',loaderId='B'))))],fontDomains=dict(targetId='T',blankURL='about:blank',blankFrame='F',blankLoader='B',initialTreeOrdinal=1,beforeNetwork=0,commands=[dict(method='DOM.enable',result={}),dict(method='CSS.enable',result={})],afterNetwork=0,navigationURL=blankframe['url']))
 ok(font_domain_proof([page],'visual'));ok(font_domain_proof([dict(page,fontDomains=None)],'normal'))
 for k,z in [('blankURL',blankframe['url']),('blankLoader','L'),('initialTreeOrdinal',2),('beforeNetwork',1),('afterNetwork',1),('targetId','foreign'),('commands',[dict(method='CSS.enable',result={})]),('navigationURL','foreign')]:
  q=copy.deepcopy(page);q['fontDomains'][k]=z;no(lambda q=q:font_domain_proof([q],'narrow_320'))
 q=copy.deepcopy(page);q['fontDomains']['blankLoader']='forged-foreign';no(lambda:font_domain_proof([q],'visual'))
 no(lambda:font_domain_proof([page],'normal'));no(lambda:font_domain_proof([dict(page,fontDomains=None)],'visual'))
 pu={'artwork':{'separate':{'tiles':[dict(id='ART-A',min=[10,10],max=[40,30]),dict(id='ART-B',min=[50,15],max=[75,35]),dict(id='ART-C',min=[15,40],max=[35,65])]}}};ip=(48,45,40);colors=[(179,147,101),(139,153,145),(156,122,97)];poster=Image.new('RGB',(660,446),paper);draw=ImageDraw.Draw(poster)
 def stroke(a,b,c,d):
  draw.rectangle((a-1,b-1,c,b),fill=ip);draw.rectangle((a-1,d-1,c,d),fill=ip);draw.rectangle((a-1,b,a,d),fill=ip);draw.rectangle((c-1,b,c,d),fill=ip)
 stroke(119,76,519,376)
 dr=[mock_draw('Separated poster tiles',16,28,TEXTURE_FONTS[1],'start','alphabetic',None,ip,poster,fs)]
 for j,tile in enumerate(pu['artwork']['separate']['tiles']):
  a,b=tile['min'];c,d=tile['max'];x0,y0,x1,y1=119+a*4,376-d*4,119+c*4,376-b*4;draw.rectangle((x0,y0,x1-1,y1-1),fill=colors[j]);stroke(x0,y0,x1,y1);dr.append(mock_draw(tile['id'],x0+7,y0+24,TEXTURE_FONTS[2],'start','alphabetic',None,ip,poster,fs))
 dr.append(mock_draw('Independent original artwork · millimeters only',16,432,TEXTURE_FONTS[3],'start','alphabetic',None,ip,poster,fs))
 for i,v in enumerate(dr):v['stack']='Error\n    at drawPoster (http://127.0.0.1:1234/equipment-prototypes/07-13/current/app.mjs?viewer-theme=1:'+str(61 if i==0 else 63 if i==4 else 62)+':100)'
 poster_proof(poster,{'draws':dr},fs,'light','separate',pu);pos+=1
 no(lambda:poster_proof(Image.new('RGB',(660,446),paper),{'draws':dr},fs,'light','separate',pu))
 altered=poster.copy();ImageDraw.Draw(altered).rectangle((160,260,270,310),fill=paper);no(lambda:poster_proof(altered,{'draws':dr},fs,'light','separate',pu))
 altered2=poster.copy();ImageDraw.Draw(altered2).rectangle((400,270,416,286),fill=(255,0,255));no(lambda:poster_proof(altered2,{'draws':dr},fs,'light','separate',pu))
 for i,v in enumerate(dr):
  bg=paper if i in(0,4)else colors[i-1];a,b,c,d=source_text_box(v,fs,poster)
  gap=next((x,y)for y in range(b,d)for x in range(a,c)if poster.getpixel((x,y))==bg)
  bad=poster.copy();bad.putpixel(gap,(255,0,255));no(lambda bad=bad:poster_proof(bad,{'draws':dr},fs,'light','separate',pu))
 # Exact prior portable custody and foreign Blob counterexamples.
 class InMemory:
  def __init__(self,raw):self.raw=raw
  def __truediv__(self,path):return self
  def read_bytes(self):return self.raw
 origin='http://127.0.0.1:1234';url=origin+ROOT;raw=seeds['a']['raw'];doc='d';a=dict(raw=raw,rawUnits=units(raw),writes=0,authority=True,lease=1,documentToken=doc,url=url,modal=False,page=0,loader='L',ordinal=5,phase='ready')
 z=dict(a,ordinal=10);snap={'a':a,'z':z};lk=lock['leases'][:2];db=dict(frame=dict(url=url));site1=dict(path=ROOT+'app.mjs',line=96,column=153,endColumn=175,kind='exportBlob');site2=dict(path=ROOT+'app.mjs',line=96,column=375,endColumn=399,kind='exportRevoke')
 def stack(site):return 'Error\n    at source ('+origin+site['path']+'?viewer-theme=1:'+str(site['line']+1)+':'+str(site['column']+1)+')'
 b=dict(url='blob:'+origin+'/owned',bytes=len(raw.encode()),size=len(raw.encode()),sha256=SHA(raw.encode()),mime='application/json',documentToken=doc,ordinal=7,raw=raw,rawUnits=units(raw),writes=0,lease=1,stack=stack(site1),revoked=dict(documentToken=doc,ordinal=8,raw=raw,writes=0,lease=1,stack=stack(site2)))
 clk=dict(ordinal=6,type='click',stage='early',trusted=True,id='ls0713-save',tag='BUTTON',raw=raw,writes=0);ev=dict(documentToken=doc,leases=lk,events=[clk],blobs=[b]);pp=dict(origin=origin);dc={(0,'L'):(pp,db,ev)};dl=dict(before='a',after='z',file='journal.json',name='journal.json',url=b['url'],suggested='07-13-dry-inventory.json',selector='#ls0713-save',bytes=b['bytes'],sha256=b['sha256'])
 prove_download(dl,InMemory(raw.encode()),snap,dc,dict(sites=[site1,site2]));pos+=1
 for mut in (lambda x:x['blobs'][0].update(mime='text/plain'),lambda x:x['blobs'][0].update(stack='Error\n    at f (http://127.0.0.1:1234/foreign.mjs:1:1)'),lambda x:x['blobs'][0].update(lease=None),lambda x:x['blobs'][0]['revoked'].update(lease=None)):
  ee=copy.deepcopy(ev);mut(ee);no(lambda ee=ee:prove_download(dl,InMemory(raw.encode()),snap,{(0,'L'):(pp,db,ee)},dict(sites=[site1,site2])))
 ro={'a':dict(a,authority=False,lease=None),'z':dict(z,authority=False,lease=None)};no(lambda:prove_download(dl,InMemory(raw.encode()),ro,dc,dict(sites=[site1,site2])))
 # Native chooser same current source generation: modeled malformed bytes
 # create no modal; foreign raw, lease and source epoch are independently rejected.
 malformed=b'\xc3\x28';site3=dict(path=ROOT+'app.mjs',line=120,column=77,endColumn=92,kind='fileRead');meta=dict(name='invalid.json',size=len(malformed),lastModified=999,type='application/json',index=0);sel=dict(token=3,ordinal=7,index=0)
 zf=dict(a,ordinal=12);fsnap={'a':a,'z':zf};fileRow=dict(before='a',selected='z',name='invalid.json',file='invalid.json',path='/tmp/invalid.json',bytes=len(malformed),sha256=SHA(malformed),mtime=999)
 fileScope=dict(documentToken=doc,ordinal=8,name='invalid.json',size=len(malformed),lastModified=999,selection=sel,epoch=2,fileEpoch=2,raw=raw,rawUnits=units(raw),writes=0,lease=1,custody=dict(raw=raw,known=True,valid=True,authority=True,epoch=0))
 fileRead=dict(documentToken=doc,ordinal=9,name='invalid.json',size=len(malformed),lastModified=999,selection=sel,raw=raw,rawUnits=units(raw),writes=0,lease=1,stack=stack(site3),resolved=dict(documentToken=doc,ordinal=10,raw=raw,rawUnits=units(raw),writes=0,lease=1,bytes=len(malformed),sha256=SHA(malformed)))
 fe=dict(documentToken=doc,leases=lk,events=[dict(clk,id='ls0713-file',tag='INPUT'),dict(clk,ordinal=7,type='change',id='ls0713-file',tag='INPUT',token=3,files=[meta])],files=[fileRead],fileScopes=[fileScope],modalScopes=[],modals=[])
 fp=dict(origin=origin,fileScopes=[dict(loader='L',binding=fileScope)],modalScopes=[]);fdocs={(0,'L'):(fp,db,fe)}
 prove_file(fileRow,InMemory(malformed),fsnap,fdocs,dict(sites=[site3]));pos+=1
 for mut in (lambda e:e['files'][0]['resolved'].update(raw='foreign'),lambda e:e['files'][0].update(lease=None),lambda e:e['fileScopes'][0].update(fileEpoch=3),lambda e:e['fileScopes'][0]['custody'].update(authority=False)):
  ee=copy.deepcopy(fe);mut(ee);no(lambda ee=ee:prove_file(fileRow,InMemory(malformed),fsnap,{(0,'L'):(fp,db,ee)},dict(sites=[site3])))
 no(lambda:prove_file(fileRow,InMemory(malformed),{k:dict(v,authority=False,lease=None)for k,v in fsnap.items()},fdocs,dict(sites=[site3])))
 # Actual-shaped independent peer/current native transport with forged Blob
 # Image and foreign frame must not bypass loader/source policy.
 peer=origin+'/qa-peer.html';fr=dict(loaderId='L',id='F',url=peer);ev0=dict(documentToken=doc,bindings=[],writes=[],leases=[],blobs=[],fileScopes=[],modalScopes=[],acceptScopes=[])
 def rq(u,typ,ordinal,loader='L',frame='F'):
  return dict(url=u,method='GET',loader=loader,frame=frame,type=typ,initiator=dict(type='other'),documentURL=peer,time=ordinal,ordinal=ordinal)
 def rs(r):return dict(url=r['url'],status=200,loader=r['loader'],frame=r['frame'],type=r['type'],time=r['time']+1,ordinal=r['ordinal']+1)
 r0=rq(peer,'Document',1);r1=rq('blob:'+origin+'/foreign','Image',4,'FOREIGN_LOADER','FOREIGN_FRAME');tr=dict(targetId='T',id=0,origin=origin,redirects=[],failures=[],debugErrors=[],requests={'0':r0},responses={'0':rs(r0)},finished={'0':dict(time=3,ordinal=3)},bodies={'0':dict(path='/qa-peer.html',bytes=len(PEER),sha256=SHA(PEER),representation='UTF8')},network=[dict(kind=k,id='0',ordinal=i,time=i)for i,k in enumerate(('request','response','finish'),1)],documents=[dict(frame=fr,ids=['0'],contexts=[],terminal=dict(documentToken=doc,frame='F',loader='L'),evidence=ev0)],scripts=[],bindings=[],hits=[],fileScopes=[],modalScopes=[],acceptScopes=[]);pubx=dict(files={ENTRY:{'edges':[dict(path=ROOT+'app.mjs',kind='script',url=ROOT+'app.mjs?viewer-theme=1')]},'/equipment/07-13/solver.mjs':dict(bytes=3,sha256=SHA(b'abc'))},sites=[])
 ok(transport([tr],pubx,[])[0]==1)
 bad=copy.deepcopy(tr);bad['requests']['1']=r1;bad['responses']['1']=rs(r1);bad['finished']['1']=dict(ordinal=6,time=6);bad['bodies']['1']=dict(bytes=3,sha256=SHA(b'abc'));bad['network'] +=[dict(kind=k,id='1',ordinal=i,time=i)for i,k in enumerate(('request','response','finish'),4)];bad['documents'][0]['ids'].append('1');bad['documents'][0]['evidence']['blobs']=[dict(url=r1['url'],bytes=3,sha256=SHA(b'abc'))];no(lambda:transport([bad],pubx,[]))
 # Exact modeled source and peer storage chronology; negative/repeated
 # source-native Event token rejected, while real delivery can be delayed.
 keys=('events','frames','bindings','cameras','nativeHits','leases','files','blobs','modals','glEvents','glCalls','fileScopes','modalScopes','acceptScopes')
 base={k:[]for k in keys}
 es=dict(base,documentToken='s',timeOrigin=0,initialRaw=None,initialUnits=None,beforeSeed=None,beforeSeedUnits=None,seedApplied=True,initialTime=0,drivers=[],writes=[dict(documentToken='s',url=url,ordinal=1,startTime=2,time=3,before=None,beforeUnits=None,after=raw,afterUnits=units(raw))])
 st=dict(documentToken='p',raw=raw,rawUnits=units(raw),writes=0,lease=None,ordinal=1,time=4,type='storage',key=KEY,stage='early',trusted=True,storageLocal=True,targetWindow=True,targetDocument=False,currentWindow=True,phase=2,oldValue=None,oldUnits=None,newValue=raw,newUnits=units(raw),token=1,storageURL=url)
 ep=dict(base,documentToken='p',timeOrigin=0,initialRaw=None,initialUnits=None,beforeSeed=None,beforeSeedUnits=None,seedApplied=False,initialTime=1,drivers=[],writes=[],events=[st]);p0=dict(browserContextId='B');rd={(0,'S'):(p0,dict(frame=dict(url=url)),es),(1,'P'):(p0,dict(frame=dict(url=peer)),ep)}
 ok(raw_history(rd,[],'normal'))
 for token in (-100,0,None):
  e2=copy.deepcopy(ep);e2['events'][0]['token']=token;no(lambda e2=e2:raw_history({**rd,(1,'P'):(p0,dict(frame=dict(url=peer)),e2)},[],'normal'))
 # Exact independent authority caption from current journal, not source
 # self-reported labels. The prior reviewer displaced genuine W must fail.
 aa=dict(a,labels=dict(authority='W'),values=dict(replay='0'),theme='light')
 ok(role_expected(aa,'#ls0713-authority')=='Exclusive fictional inventory writer')
 blank=Image.new('RGB',(150,160),(240,233,217));d=dict(tag='STRONG',id='ls0713-authority',connected=True,text='W',ancestry=[dict(tag='STRONG',id='ls0713-authority'),dict(tag='DIV',id=''),dict(tag='MAIN',id='ls0713'),dict(tag='BODY',id=''),dict(tag='HTML',id='')],rect=[0,0,20,20]);no(lambda:role_layout(d,'#ls0713-authority',aa,blank,[0,0,20,20]))
 # Exact source role owner modeled positive, then same real authority
 # glyph pixels and independently correct caption moved outside owner.
 text0=role_expected(aa,'#ls0713-authority');font=FONT_PATHS['BTS Century/400'];f=ImageFont.truetype(font,17);ps=subprocess.check_output(['fc-scan','--format','%{postscriptname}',font],text=True,stderr=subprocess.DEVNULL);ink=(37,37,34);paper=(240,233,217);realRole=Image.new('RGB',(660,140),paper);draw=ImageDraw.Draw(realRole);x=12;members=[]
 for i,ch in enumerate(text0):
  width=math.ceil(f.getlength(ch))+4
  if not ch.isspace():
   draw.text((x+2,32),ch,font=f,fill=ink,anchor='ls');members.append(dict(node=0,offset=i,end=i+1,char=ch,rect=[x,12,width,25],font='BTS Century, serif',weight='700',size='17px',color='rgb(37, 37, 34)',transform='none'))
  x+=width
 own=[12,12,x-12,25];d0=dict(tag='STRONG',id='ls0713-authority',connected=True,text=text0,rect=own,font='BTS Century, serif',weight='700',size='17px',color='rgb(37, 37, 34)',bg='rgb(240, 233, 217)',style='normal',lineHeight='24.65px',transform='none',display='inline',visibility='visible',viewport=[660,140,1],ancestry=d['ancestry'],nodes=[dict(node=0,text=text0,owner=True,tag='STRONG',rect=own,lines=[own])],members=members,platformFonts=[dict(postScriptName=ps,isCustomFont=True,glyphCount=len(text0))],nodeId=3,nativeQuads=[[12,12,x,12,x,37,12,37]],nativeNode=dict(nodeId=3,nodeName='STRONG',backendNodeId=4,attributes=['id','ls0713-authority']))
 role_layout(d0,'#ls0713-authority',aa,realRole,[12,12,x,37]);pos+=1
 d1=copy.deepcopy(d0);d1['nodes'][0]['lines']=[[12,82,x-12,25]]
 for v in d1['members']:v['rect'][1]+=70
 moved=Image.new('RGB',realRole.size,paper);moved.paste(realRole,(0,70));no(lambda:role_layout(d1,'#ls0713-authority',aa,moved,[12,12,x,37]))
 d2=copy.deepcopy(d0);d2['nativeQuads']=[[12,82,x,82,x,107,12,107]];no(lambda:role_layout(d2,'#ls0713-authority',aa,realRole,[12,12,x,37]))
 d3=copy.deepcopy(d0);d3['bg']='rgb(255, 255, 255)';no(lambda:role_layout(d3,'#ls0713-authority',aa,realRole,[12,12,x,37]))
 # Exact pre-source marker with explicit current context and typed order.
 from browser import bootstrap_script
 rr=pathlib.Path(__file__).with_name('runtime.js').read_text();script=bootstrap_script(rr,raw,True).encode()
 marker=dict(documentToken='startup',timeOrigin=10,ordinal=1,time=2,url=url,readyState='loading',sourceRootAbsent=True,sourceCanvasAbsent=True,raw=raw,rawUnits=units(raw),writes=0,lease=None,seedApplied=True,seedEnabled=True,seed=raw,seedUnits=units(raw))
 ctx=dict(id=7,origin=origin,auxData=dict(isDefault=True,frameId='F'));frame=dict(id='F',loaderId='L',url=url)
 evidence={k:[]for k in ('events','frames','bindings','cameras','nativeHits','leases','files','blobs','modals','glEvents','glCalls','fileScopes','modalScopes','acceptScopes','writes','drivers')}
 evidence.update(documentToken='startup',timeOrigin=10,bootstrap=marker,seedApplied=True,initialRaw=raw,initialUnits=units(raw),beforeSeed=None,beforeSeedTime=0,initialTime=1)
 evidence['bindings']=[dict(ordinal=2,time=3)]
 terminal=dict(documentToken='startup',timeOrigin=10,ordinal=3,time=4,url=url,executionContext=7)
 p0=dict(origin=origin,bootstrapConfig=dict(seed=raw,seedEnabled=True,scriptSHA256=SHA(script),scriptBytes=len(script)),bootstraps=[dict(frame='F',loader='L',context=ctx,marker=copy.deepcopy(marker))],documents=[dict(frame=frame,contexts=[ctx],evidence=evidence,terminal=terminal)])
 ok(bootstrap_proof([p0]))
 for name,value in [('ordinal',0),('ordinal',True),('time',0),('readyState','complete'),('sourceRootAbsent',False),('sourceCanvasAbsent',False),('rawUnits',[0]),('seedEnabled',False),('seed',None),('documentToken','foreign'),('url',peer),('writes',1),('lease',1)]:
  bad=copy.deepcopy(p0);bad['bootstraps'][0]['marker'][name]=value;bad['documents'][0]['evidence']['bootstrap'][name]=value;no(lambda bad=bad:bootstrap_proof([bad]))
 for key,value in [('frame','foreign'),('loader','foreign')]:
  bad=copy.deepcopy(p0);bad['bootstraps'][0][key]=value;no(lambda bad=bad:bootstrap_proof([bad]))
 bad=copy.deepcopy(p0);bad['bootstraps']=[];no(lambda:bootstrap_proof([bad]))
 bad=copy.deepcopy(p0);bad['bootstrapConfig']['scriptSHA256']='0'*64;no(lambda:bootstrap_proof([bad]))
 bad=copy.deepcopy(p0);bad['documents'][0]['evidence']['bindings'][0]['ordinal']=1;no(lambda:bootstrap_proof([bad]))
 bad=copy.deepcopy(p0);bad['documents'][0]['evidence']['bindings'][0]['time']=1;no(lambda:bootstrap_proof([bad]))
 bad=copy.deepcopy(p0);bad['bootstraps'][0]['context']['auxData']['isDefault']=False;no(lambda:bootstrap_proof([bad]))
 # Official history fixture validates shapes and immutable exact job/artifact roster.
 run0=dict(id=OLD_RUN,head_sha=OLD_HEAD,head_branch=OLD_BRANCH,event='push',run_attempt=1,status='completed',conclusion='failure')
 jobs0=dict(total_count=14,jobs=[dict(id=id,name=name,steps=[dict(name=step,status='completed',conclusion='failure')],run_id=OLD_RUN,head_sha=OLD_HEAD,run_attempt=1,status='completed',conclusion='failure')for id,name,step in OLD_JOBS])
 art0=dict(total_count=14,artifacts=[dict(id=id,name=name,size_in_bytes=size,digest=digest)for id,name,size,digest in OLD_ARTIFACTS])
 ok(prior_metadata(run0,jobs0,art0))
 for k,v in [('head_sha','foreign'),('head_branch',BRANCH),('run_attempt',2),('conclusion','success')]:
  no(lambda k=k,v=v:prior_metadata(dict(run0,**{k:v}),jobs0,art0))
 bad=copy.deepcopy(jobs0);bad['jobs'][0]['conclusion']='success';no(lambda:prior_metadata(run0,bad,art0))
 bad=copy.deepcopy(jobs0);bad['jobs'][-1]['steps'][0]['name']='foreign';no(lambda:prior_metadata(run0,bad,art0))
 bad=copy.deepcopy(art0);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior_metadata(run0,jobs0,bad))
 bad=copy.deepcopy(art0);bad['artifacts'][-1]['id']+=1;no(lambda:prior_metadata(run0,jobs0,bad))
 # Exact original native CDP BOM representation and scoped negative resources.
 orbit='/vendor/three/OrbitControls.js';rawOrbit=pathlib.Path('public'+orbit).read_bytes();ow=dict(bytes=len(rawOrbit),sha256=SHA(rawOrbit),sourceBytes=len(rawOrbit),sourceSha256=SHA(rawOrbit));ob=dict(path=orbit,bytes=len(rawOrbit)-3,sha256=SHA(rawOrbit[3:]),representation='UTF8');rr=dict(type='Script')
 ok(transport_body(orbit,orbit,rr,ob,ow))
 for x in (dict(ob,representation='base64'),dict(ob,sha256='0'*64),dict(ob,bytes=ob['bytes']+1)):no(lambda x=x:transport_body(orbit,orbit,rr,x,ow))
 no(lambda:transport_body(orbit,orbit+'?foreign',rr,ob,ow));no(lambda:transport_body(orbit,orbit,dict(type='Image'),ob,ow));no(lambda:transport_body('/foreign.js','/foreign.js',rr,dict(ob,path='/foreign.js'),ow))
 # Lossless native lexical string (including unpaired surrogate) and actual
 # replacement-character failure. Runtime/CDP receipt comparison still mandatory.
 wrong='wrong'+chr(0)+chr(0xd800)+'\n';bw=dict(raw=wrong,rawUnits=units(wrong),forensic=wrong,forensicUnits=units(wrong),custody=dict(raw=wrong))
 ok(lexical_wire(canon(bw),bw))
 bad=copy.deepcopy(bw);bad['raw']=bad['raw'].replace(chr(0xd800),chr(0xfffd));no(lambda:lexical_wire(canon(bad),bad))
 no(lambda:lexical_wire(canon(bad),bw));no(lambda:lexical_wire(bw,bw))
 no(lambda:lexical_wire('{"raw":"foreign",'+canon(bw)[1:],bw))
 no(lambda:lexical_wire(canon(bw).replace('"custody":{','"custody":{"raw":"foreign",'),bw))
 no(lambda:lexical_wire('{"a":NaN}',{'a':float('nan')}))
 # Typed modeled native script-ID instrument arm, exact executable coordinate,
 # before first real draw and lexical JSON. Never reinterpret an unbound draw.
 sourceSite=dict(kind='bind',line=138,column=2,endColumn=92,path=ROOT+'app.mjs');appurl=ROOT+'app.mjs?viewer-theme=1';location=dict(scriptId='8',lineNumber=138,columnNumber=2);sc=dict(scriptId='8',isModule=True,url=origin+appurl,executionContextId=7);cx=dict(id=7,origin=origin,auxData=dict(isDefault=True,frameId='F'));bc=dict(ordinal=5,documentToken='d',scene='S',camera='C');nativeResult=canon(bc)
 pp=dict(origin=origin,scripts=[sc],bindings=[dict(loader='L',site=sourceSite,script=sc,context=cx,location=location,breakpointId='lex',debugOrdinal=3,binding=bc,bindingJSON=nativeResult)],hits=[],fileScopes=[],modalScopes=[],acceptScopes=[],debugTimeline=[dict(kind='arm',ordinal=1,breakpointId='8:beforeScriptExecution',previousFrame=dict(id='F',loaderId='B',navigationOrdinal=1)),dict(kind='instrumentation',ordinal=2,breakpointId='8:beforeScriptExecution',frameEventOrdinal=2,reason='instrumentation',nativeData=dict(scriptId='8'),script=sc,context=cx,frame='F',loader='L',url=url,bytes=3,sha256=SHA(b'abc'),locations=[dict(site=sourceSite,possible=[location],selected=location,actualLocation=location,breakpointId='lex')]),dict(kind='pause',ordinal=3,breakpointId='lex',scriptId='8',loader='L',frame='F',location=location,reason='other')])
 dd=dict(frame=dict(id='F',loaderId='L',url=url),contexts=[cx]);ee=dict(bindings=[bc],frames=[dict(ordinal=4,kind='clear',source=None),dict(ordinal=6,kind='draw',source=dict(scene='S'))]);pu=dict(files={ROOT+'app.mjs':dict(bytes=3,sha256=SHA(b'abc'))},sites=[sourceSite])
 ok(debugger_proof(pp,dd,ee,pu,appurl))
 # Complete same native kind ID reused after remove/set on a new loader.
 q=copy.deepcopy(pp);old=copy.deepcopy(pp['debugTimeline']);old[1]['loader']='OLD';old[2]['loader']='OLD'
 q['debugTimeline']=[*old,*q['debugTimeline']]
 for k,row in enumerate(q['debugTimeline']):row['ordinal']=k+1
 q['debugTimeline'][3]['previousFrame'].update(loaderId='OLD',navigationOrdinal=3);q['debugTimeline'][4]['frameEventOrdinal']=4
 q['bindings'][0]['debugOrdinal']=6
 ok(debugger_proof(q,dd,ee,pu,appurl))
 # Previous same-ID arm cannot substitute for omitted, wrong, or stale current arm.
 for mutation in (
  lambda z:z['debugTimeline'][3].update(kind='pause'),
  lambda z:z['debugTimeline'][3].update(breakpointId='foreign'),
  lambda z:z['debugTimeline'][3]['previousFrame'].update(loaderId='L'),
  lambda z:z['debugTimeline'][3]['previousFrame'].update(id='foreign'),
  lambda z:z['debugTimeline'][3]['previousFrame'].update(navigationOrdinal=4),
  lambda z:z['debugTimeline'][3]['previousFrame'].update(navigationOrdinal=True),
 ):
  bad=copy.deepcopy(q);mutation(bad);no(lambda bad=bad:debugger_proof(bad,dd,ee,pu,appurl))

 bad=copy.deepcopy(ee);bad['frames'][0]['kind']='draw';no(lambda:debugger_proof(pp,dd,bad,pu,appurl))
 bad=copy.deepcopy(pp);bad['debugTimeline'][1]['nativeData']['scriptId']='foreign';no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 bad=copy.deepcopy(pp);bad['debugTimeline'][1]['locations'][0]['actualLocation']=dict(location,columnNumber=3);no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 bad=copy.deepcopy(pp);bad['bindings'][0]['bindingJSON']='{}';no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 bad=copy.deepcopy(pp);bad['debugTimeline'][2]['reason']='instrumentation';no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 bad=copy.deepcopy(pp);bad['bindings']=[];no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 bad=copy.deepcopy(pp);bad['debugTimeline'][1]['frame']='FOREIGN';no(lambda:debugger_proof(bad,dd,ee,pu,appurl))
 # Exact allocation setup can precede, never follow, the native source bind.
 rf=dict(kind='render',line=139,column=2,endColumn=40,path=ROOT+'app.mjs');rb=dict(ordinal=5,time=5,context=1,canvas=DOC);rp=dict(origin=origin,bindings=[dict(loader='L',binding=rb)]);rd=dict(frame=dict(loaderId='L'))
 vstack='Error\n    at allocate ('+origin+'/vendor/three/three.module.js:1:1)';clear=dict(ordinal=4,time=4,currentCanvas=True,preserve=True,lost=False,rect={},source=None,kind='clear',method='clear',backing=[300,200],stack=vstack,context=1);re0=dict(bindings=[rb],frames=[clear],writes=[]);rp0=dict(sites=[rf])
 ok(frames_check(rp,rd,re0,rp0,appurl) is None)
 for k,v in (('ordinal',6),('time',6),('time',5),('context',2),('stack',vstack+'\n    at source ('+origin+appurl+':140:3)')):
  no(lambda k=k,v=v:frames_check(rp,rd,dict(re0,frames=[dict(clear,**{k:v})]),rp0,appurl))
 no(lambda:frames_check(dict(rp,bindings=[]),rd,dict(re0,bindings=[]),rp0,appurl))
 # Actually painted probe modeled crop; source state must remain identical,
 # native DOM identity and visible glyph pixels cannot be fabricated by style alone.
 labels=('page','loader','frame','executionContext','documentToken','raw','rawUnits','writes','lease','phase','view','authority','theme','client','scroll','canvas','modal','controls','labels','values','records','trays','batches','journal','replayRecords')
 for css in TEXTURE_FONTS:
  size=int(css.split()[-2].removesuffix('px'));weight='700'if css.startswith('bold')else'400'
  font,fontIndex=subprocess.check_output(['fc-match','-f','%{file}\t%{index}','sans-serif:style='+('Bold'if weight=='700'else'Regular')],text=True).split('\t');fontIndex=int(fontIndex);f=ImageFont.truetype(font,4*size,index=fontIndex);nativef=ImageFont.truetype(font,size,index=fontIndex);up,down=f.getmetrics();up/=4;down/=4
  # Modeled DOM line breaks, exact ordered Range advances and signed font
  # metrics. This is a fixture, not an assertion of native chromium raster.
  W=320 if size==34 else 960;H=220;im=Image.new('RGB',(W,H),(10,10,10));drawing=ImageDraw.Draw(im);drawing.rectangle((8,8,W-9,H-9),fill=(232,223,206));xx=12;yy=12;members=[];lines=[];rowWidth=0
  for i,ch in enumerate(PROBE):
   advance=f.getlength(ch)/4
   if xx+advance>W-12:
    lines.append([12,yy,rowWidth,up+down]);xx=12;yy+=up+down+2;rowWidth=0
   m=signed_ink_metrics(f,ch,'ls');m.update(fontAscent=up,fontDescent=down)
   members.append(dict(char=ch,offset=i,rect=[xx,yy,advance,up+down],metrics=m));drawing.text((xx,yy+up),ch,font=nativef,fill=(40,38,33),anchor='ls');xx+=advance;rowWidth+=advance
  lines.append([12,yy,rowWidth,up+down])
  fa=dict.fromkeys(labels,None);fa.update(name='font-before',ordinal=1,client=[W,H]);fz=dict(fa,name='font-after',ordinal=2)
  paint=dict(tag='SPAN',id='ls0713-native-font-probe',parent='BODY',connected=True,owner=True,text=PROBE,position='fixed',display='block',visibility='visible',opacity='1',color='rgb(40, 38, 33)',bg='rgb(232, 223, 206)',font='sans-serif',weight=weight,size=str(size)+'px',style='normal',padding='4px',letterSpacing='normal',wordSpacing='0px',direction='ltr',fontKerning='auto',rect=[8,8,W-16,H-16],viewport=[W,H,1],lines=lines,members=members)
  fontNative=dict(isCustomFont=False,glyphCount=len(PROBE),familyName='modeled',postScriptName='modeled');fr=dict(css=css,paint=paint,removed=True,before='font-before',snapshot='font-after',nodeId=1,nativeNode=dict(nodeId=1,nodeName='SPAN',backendNodeId=2,attributes=['id','ls0713-native-font-probe']),native=fontNative,nativeFonts=[fontNative])
  verify0=lambda r=fr,img=im,a=fa,z=fz:font_probe_paint(r,img,a,z,font,fontIndex)
  ok(verify0())
  no(lambda:verify0(img=Image.new('RGB',im.size,(232,223,206))))
  no(lambda:verify0(dict(fr,removed=False)));no(lambda:verify0(z=dict(fz,writes=1)))
  bad=copy.deepcopy(fr);bad['paint']['members'][0]['rect'][0]=-10000;no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);bad['nativeFonts']=[];no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);bad['nativeNode']['nodeName']='DIV';no(lambda:verify0(bad))
  dots=Image.new('RGB',im.size,(232,223,206))
  for v in members:
   if not v['char'].isspace():
    x0,y0,w0,h0=v['rect'];dots.putpixel((round(x0+w0/2),round(y0+h0/2)),(40,38,33))
  no(lambda:verify0(img=dots))
  bad=copy.deepcopy(fr);a0,b0=bad['paint']['members'][:2];a0['rect'],b0['rect']=b0['rect'],a0['rect'];no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);bad['paint']['members'][0]['metrics']['width']=0;no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);bad['paint']['members'][0]['metrics']['left']+=30;no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);bad['paint']['members'][0]['metrics']['fontAscent']-=5;no(lambda:verify0(bad))
  bad=copy.deepcopy(fr);space=next(v for v in bad['paint']['members']if v['char'].isspace());space['metrics']['right']=space['metrics']['width'];no(lambda:verify0(bad))
 # The second official mixed terminal roster is pinned without changing any
 # first official history; all five actual GREENs remain precise.
 run2=dict(id=OLD2_RUN,head_sha=OLD2_HEAD,head_branch=OLD2_BRANCH,event='push',run_attempt=1,status='completed',conclusion='failure')
 js2=dict(total_count=14,jobs=[dict(id=id,name=name,steps=[dict(name=x,status='completed',conclusion='failure')for x in failed],run_id=OLD2_RUN,head_sha=OLD2_HEAD,run_attempt=1,status='completed',conclusion=conclusion)for id,name,conclusion,failed in OLD2_JOBS])
 ar2=dict(total_count=14,artifacts=[dict(id=id,name=name,size_in_bytes=size,digest=digest)for id,name,size,digest in OLD2_ARTIFACTS]);ok(prior2_metadata(run2,js2,ar2))
 bad=copy.deepcopy(js2);bad['jobs'][0]['conclusion']='success';no(lambda:prior2_metadata(run2,bad,ar2))
 bad=copy.deepcopy(ar2);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior2_metadata(run2,js2,bad))
 no(lambda:prior2_metadata(dict(run2,run_attempt=2),js2,ar2))
 # New modeled CDP-native commit/cache, context and physical pause receipts.
 for n,peer,initialEvent in ((1,False,False),(2,False,False),(1,True,False),(1,False,True)):
  p0,pp,ap=navigation_fixture(n,peer,initialEvent);ok(navigation_proof(p0,pp,ap))
 # Same utility execution twice while armed is legal, never after disarm.
 p0,pp,ap=navigation_fixture(1)
 q=copy.deepcopy(p0);z=copy.deepcopy(q['pauseEvents'][0]);z['observedNs']=z['resumedNs']+1;z['resumeCallNs']=z['observedNs']+1;z['resumedNs']=z['resumeCallNs'];q['pauseEvents'].insert(1,z)
 for i,x in enumerate(q['pauseEvents']):x['ordinal']=i+1
 ok(navigation_proof(q,pp,ap))
 q=copy.deepcopy(p0);z=copy.deepcopy(q['pauseEvents'][0]);z['observedNs']=q['pauseEvents'][1]['resumedNs']+1;z['resumeCallNs']=z['observedNs']+1;z['resumedNs']=z['resumeCallNs'];q['pauseEvents'].insert(2,z)
 for i,x in enumerate(q['pauseEvents']):x['ordinal']=i+1
 no(lambda:navigation_proof(q,pp,ap))
 q,qp,qa=navigation_fixture(1,True);ctx=q['live']['3'];sc=dict(scriptId='peer0',url='',isModule=False,executionContextId=3,executionContextAuxData=ctx['auxData'],hash='b'*64);q['scripts'].append(sc)
 confirm=q['frameEvents'][-1];confirm.update(ordinal=9,observedNs=210);q['bootstraps'][0]['treeConfirmOrdinal']=9;q['frameEvents'].insert(-1,dict(kind='Debugger.scriptParsed',ordinal=8,observedNs=180,params=sc))
 q['pauseEvents'].append(dict(ordinal=1,observedNs=190,resumeCallNs=195,resumedNs=200,previousActivePauseOrdinal=None,activePauseOrdinalAfterResume=None,pausedAfterResume=False,reason='instrumentation',data=dict(scriptId='peer0',url=''),hitBreakpoints=[],location=dict(scriptId='peer0',lineNumber=0,columnNumber=0),frameEventOrdinal=5,resume={},frame='F',loader='L0',url=q['origin']+'/qa-peer.html',executionContextId=3,contextEventOrdinal=6,scriptEventOrdinal=8))
 no(lambda:navigation_proof(q,qp,qa))
 # The same two-document navigation fixture is also replayed through the
 # full current-document debugger verifier with exact source bind receipts.
 p0,pp,ap=navigation_fixture(2);pp['sites']=[dict(kind='bind',line=138,column=10,endColumn=10,path=ROOT+'app.mjs')]
 dd=[]
 for d0 in p0['documents']:
  loader=d0['frame']['loaderId'];i=next(x for x in p0['debugTimeline']if x['kind']=='instrumentation'and x['loader']==loader);r=next(x for x in p0['bindings']if x['loader']==loader);loc=r['location'];site=pp['sites'][0]
  i['locations']=[dict(site=site,possible=[loc],selected=loc,breakpointId=r['breakpointId'],actualLocation=loc)]
  bind=dict(ordinal=5,documentToken=loader,scene='S',camera='C');r.update(site=site,binding=bind,bindingJSON=canon(bind));d0['contexts']=[i['context']]
  e=dict(bindings=[bind],frames=[dict(ordinal=4,kind='clear',source=None),dict(ordinal=6,kind='draw',source=dict(scene='S'))]);dd.append(e)
 ok(navigation_proof(p0,pp,ap))
 for d0,e in zip(p0['documents'],dd):ok(debugger_proof(p0,d0,e,pp,ap))
 p0,pp,ap=navigation_fixture(1);p0['pauseEvents'][1]['resumedNs']=p0['pauseEvents'][2]['observedNs']+1;p0['pauseEvents'][1].update(activePauseOrdinalAfterResume=3,pausedAfterResume=True);p0['pauseEvents'][2]['previousActivePauseOrdinal']=2;ok(navigation_proof(p0,pp,ap))
 p0,pp,ap=navigation_fixture(1);p0['pauseEvents'][1]['resumedNs']=p0['pauseEvents'][2]['resumedNs']+1;p0['pauseEvents'][2]['previousActivePauseOrdinal']=2;ok(navigation_proof(p0,pp,ap))
 p0,pp,ap=navigation_fixture()
 def nbad(fn):
  q=copy.deepcopy(p0);fn(q);no(lambda:navigation_proof(q,pp,ap))
 def arm(q,i=0):return [v for v in q['debugTimeline']if v['kind']=='arm'][i]
 def ins(q,i=0):return [v for v in q['debugTimeline']if v['kind']=='instrumentation'][i]
 def pa(q,i=0):return [v for v in q['debugTimeline']if v['kind']=='pause'][i]
 def ev(q,k,i=0):return [v for v in q['frameEvents']if v['kind']==k][i]
 for f in [
  lambda q:ev(q,'Page.frameNavigated')['params']['frame'].update(id='foreign'),
  lambda q:ev(q,'Page.frameNavigated',1)['params']['frame'].update(loaderId='L0'),
  lambda q:ev(q,'Runtime.executionContextCreated',1)['params']['context'].update(origin='http://foreign'),
  lambda q:ev(q,'Runtime.executionContextCreated',1)['params']['context']['auxData'].update(isDefault=False),
  lambda q:ev(q,'Runtime.executionContextCreated',1)['params']['context']['auxData'].update(frameId='foreign'),
  lambda q:ev(q,'Debugger.scriptParsed',1)['params'].update(hash='f'*64),
  lambda q:ins(q).update(contextEventOrdinal=ins(q)['frameEventOrdinal']),
  lambda q:ins(q).update(scriptEventOrdinal=ins(q)['contextEventOrdinal']),
  lambda q:ins(q,1).update(frameEventOrdinal=ins(q)['frameEventOrdinal']),
  lambda q:ins(q,1).update(contextEventOrdinal=ins(q)['contextEventOrdinal']),
  lambda q:ins(q,1).update(scriptEventOrdinal=ins(q)['scriptEventOrdinal']),
  lambda q:ins(q).update(sha256='f'*64),
  lambda q:arm(q,1)['previousFrame'].update(loaderId='L1'),
  lambda q:arm(q).update(armedNs=True),
  lambda q:arm(q).update(armedNs=q['pauseEvents'][0]['observedNs']),
  lambda q:arm(q).update(armedNs=0),
  lambda q:arm(q).update(armResponse={'breakpointId':'foreign'}),
  lambda q:ins(q).update(disarmedNs=q['pauseEvents'][1]['observedNs']),
  lambda q:ins(q).update(disarmedNs=q['pauseEvents'][1]['resumedNs']),
  lambda q:ins(q).update(disarmedNs=True),
  lambda q:ins(q).update(disarmResponse={'error':'foreign'}),

  lambda q:arm(q,1)['previousFrame'].update(navigationOrdinal=ins(q,1)['scriptEventOrdinal']),
  lambda q:q['pauseEvents'][1].update(frameEventOrdinal=1),
  lambda q:q['pauseEvents'][1].update(loader='foreign'),
  lambda q:q['pauseEvents'][1].update(executionContextId=4),
  lambda q:q['pauseEvents'][1].update(contextEventOrdinal=1),
  lambda q:q['pauseEvents'][1].update(scriptEventOrdinal=1),
  lambda q:q['pauseEvents'][1]['location'].update(scriptId='init0'),
  lambda q:q['pauseEvents'][1].update(location=None),
  lambda q:q['pauseEvents'][1].update(hitBreakpoints=['foreign']),
  lambda q:q['pauseEvents'][1]['data'].update(url='http://foreign'),
  lambda q:q['pauseEvents'][1]['location'].update(lineNumber=-1),
  lambda q:q['pauseEvents'][1]['location'].update(columnNumber=True),
  lambda q:q['pauseEvents'][1].update(data=None),
  lambda q:q['pauseEvents'][1]['data'].update(scriptId='init0'),
  lambda q:(q['pauseEvents'][3]['data'].update(scriptId='init0',url=''),q['pauseEvents'][3]['location'].update(scriptId='init0')),
  lambda q:ev(q,'Debugger.scriptParsed',0)['params'].update(executionContextAuxData={'isDefault':False,'frameId':'foreign','type':'isolated'}),

  lambda q:q['pauseEvents'][1].update(resume={'error':'foreign'}),
  lambda q:q['pauseEvents'][1].update(resumeCallNs=q['pauseEvents'][1]['observedNs']),
  lambda q:q['pauseEvents'][1].update(resumeCallNs=q['pauseEvents'][1]['resumedNs']+1),
  lambda q:q['pauseEvents'][1].update(resumeCallNs=True),
  lambda q:q['pauseEvents'][1].update(resumeCallNs=ins(q)['disarmedNs']),
  lambda q:q.update(activePauseOrdinal=2),
  lambda q:q['pauseEvents'][1].update(previousActivePauseOrdinal=1),
  lambda q:q['pauseEvents'][1].update(activePauseOrdinalAfterResume=2),
  lambda q:q['pauseEvents'][1].update(pausedAfterResume=True),


  lambda q:q['pauseEvents'][1].update(resumeCallNs=q['pauseEvents'][2]['observedNs']+1,resumedNs=q['pauseEvents'][2]['observedNs']+2),
  lambda q:q['pauseEvents'][2].update(hitBreakpoints=['foreign']),
  lambda q:q['pauseEvents'][2].update(location={'scriptId':'foreign','lineNumber':1,'columnNumber':1}),
  lambda q:q['bindings'][1].update(contextEventOrdinal=ins(q)['contextEventOrdinal']),
  lambda q:q['bindings'][0].update(debugOrdinal=999),
  lambda q:q['bindings'].append(dict(q['bindings'][0],debugOrdinal=999)),
  lambda q:q['bootstraps'][1].update(frameEventOrdinal=q['bootstraps'][0]['frameEventOrdinal']),
  lambda q:q['bootstraps'][1].update(treeConfirmOrdinal=q['bootstraps'][0]['treeConfirmOrdinal']),
  lambda q:ev(q,'unpausedTreeConfirm')['params']['tree']['frameTree']['frame'].update(url='http://foreign'),
  lambda q:ev(q,'unpausedTreeConfirm')['params'].update(queryCallNs=True),
  lambda q:ev(q,'unpausedTreeConfirm')['params'].update(queryCallNs=ev(q,'unpausedTreeConfirm')['observedNs']+1),
  lambda q:ev(q,'unpausedTreeConfirm')['params'].update(queryCallNs=q['pauseEvents'][1]['observedNs']+1),

  lambda q:q['frameEvents'].pop(4),
  lambda q:q['frameEvents'][5].update(kind='foreign'),
  lambda q:q['frameCache'].update(loaderId='foreign'),
  lambda q:q.update(framePending=True),
  lambda q:q.update(paused=True),
  lambda q:q['live'].update({'999':dict(id=999)}),
 ]:nbad(f)
 # A retired earlier resume response can return after a later active token has
 # completed and the native Page tree was queried successfully.
 q=copy.deepcopy(p0);cf=next(v for v in q['frameEvents']if v['kind']=='unpausedTreeConfirm')
 q['pauseEvents'][0]['resumedNs']=cf['observedNs']+1;q['pauseEvents'][1]['previousActivePauseOrdinal']=1
 ok(navigation_proof(q,*navigation_fixture(1)[1:]))
 r=copy.deepcopy(q);cf2=next(v for v in r['frameEvents']if v['kind']=='unpausedTreeConfirm');cf2['params']['queryCallNs']=r['pauseEvents'][1]['observedNs']+1
 no(lambda:navigation_proof(r,*navigation_fixture(1)[1:]))
 # Exact third prior terminal cancellation metadata; never reinterpret as success.
 run3=dict(id=OLD3_RUN,head_sha=OLD3_HEAD,head_branch=OLD3_BRANCH,event='push',run_attempt=1,status='completed',conclusion='cancelled')
 js3=dict(total_count=14,jobs=[dict(id=id,name=name,steps=[dict(name=x,status='completed',conclusion=conclusion)for x in failed],run_id=OLD3_RUN,head_sha=OLD3_HEAD,run_attempt=1,status='completed',conclusion=conclusion)for id,name,conclusion,failed in OLD3_JOBS])
 ar3=dict(total_count=14,artifacts=[dict(id=id,name=name,size_in_bytes=size,digest=digest)for id,name,size,digest in OLD3_ARTIFACTS]);ok(prior3_metadata(run3,js3,ar3))
 bad=copy.deepcopy(js3);bad['jobs'][0]['conclusion']='success';no(lambda:prior3_metadata(run3,bad,ar3))
 bad=copy.deepcopy(js3);bad['jobs'][0]['steps'][0]['conclusion']='failure';no(lambda:prior3_metadata(run3,bad,ar3))
 bad=copy.deepcopy(ar3);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior3_metadata(run3,js3,bad))
 no(lambda:prior3_metadata(dict(run3,conclusion='success'),js3,ar3))
 no(lambda:prior3_metadata(dict(run3,run_attempt=2),js3,ar3))
 partial=copy.deepcopy(js3);u=next(v for v in partial['jobs']if v['name']=='union');u.update(status='in_progress',conclusion=None,steps=[]);ok(prior3_capture_jobs(partial,False))
 no(lambda:prior3_capture_jobs(partial,True))
 run4=dict(id=OLD4_RUN,head_sha=OLD4_HEAD,head_branch=OLD4_BRANCH,event='push',run_attempt=1,status='completed',conclusion='failure')
 js4=dict(total_count=14,jobs=[dict(id=id,name=name,steps=[dict(name=x,status='completed',conclusion='failure')for x in failed],run_id=OLD4_RUN,head_sha=OLD4_HEAD,run_attempt=1,status='completed',conclusion=conclusion)for id,name,conclusion,failed in OLD4_JOBS])
 ar4=dict(total_count=14,artifacts=[dict(id=id,name=name,size_in_bytes=size,digest=digest)for id,name,size,digest in OLD4_ARTIFACTS]);ok(prior4_metadata(run4,js4,ar4))
 bad=copy.deepcopy(js4);bad['jobs'][0]['conclusion']='failure';no(lambda:prior4_metadata(run4,bad,ar4))
 bad=copy.deepcopy(ar4);bad['artifacts'][0]['digest']='sha256:'+'0'*64;no(lambda:prior4_metadata(run4,js4,bad))
 no(lambda:prior4_metadata(dict(run4,conclusion='success'),js4,ar4));no(lambda:prior4_metadata(dict(run4,run_attempt=2),js4,ar4))
 partial=copy.deepcopy(js4);u=next(v for v in partial['jobs']if v['name']=='union');u.update(status='in_progress',conclusion=None,steps=[]);ok(prior4_capture_jobs(partial,False))
 no(lambda:prior4_capture_jobs(partial,True))


 print(json.dumps(dict(positive=pos,negative=neg)))
def main():
 p=argparse.ArgumentParser();p.add_argument('--selftest',action='store_true');p.add_argument('--seeds',required=True);p.add_argument('--published');p.add_argument('--root');p.add_argument('--jobs');p.add_argument('--run',type=int);p.add_argument('--head');p.add_argument('--lineage');p.add_argument('--prior-root');p.add_argument('--prior2-root');p.add_argument('--prior3-root');p.add_argument('--prior3-check-only',action='store_true');p.add_argument('--prior4-root');p.add_argument('--prior4-check-only',action='store_true');a=p.parse_args();seeds=read(a.seeds)
 if a.selftest:return selftest(seeds)
 pub=read(a.published)
 if a.prior3_check_only:
  need(a.prior3_root and prior3_history(a.prior3_root,pub,seeds),'exact third cancelled history before actual source capture');print(json.dumps({'prior3':'exact cancelled history','run':OLD3_RUN}));return
 if a.prior4_check_only:
  need(a.prior4_root and prior4_history(a.prior4_root,pub,seeds),'exact fourth failed history before actual source capture');print(json.dumps({'prior4':'exact failed history','run':OLD4_RUN}));return
 need(a.prior_root and prior_history(a.prior_root,pub,seeds)and a.prior2_root and prior2_history(a.prior2_root,pub,seeds),'exact both previous official RED histories preserved before successor verification');need(a.prior3_root and prior3_history(a.prior3_root,pub,seeds),'exact third cancelled history preserved before successor verification');need(a.prior4_root and prior4_history(a.prior4_root,pub,seeds),'exact fourth failed history preserved before successor verification');root=pathlib.Path(a.root);jobs=read(a.jobs)['jobs'];expected={'capture ('+c+')'for c in CASES};caps=[j for j in jobs if j['name']in expected];need(len(caps)==len(CASES) and {j['name']for j in caps}==expected and all(j['run_id']==a.run and j['head_sha']==a.head and j['run_attempt']==1 and j['status']=='completed'and j['conclusion']=='success' for j in caps),'all exact native capture official jobs GREEN')
 lineage=read(a.lineage);need((lineage['base'],lineage['baseTree'],lineage['baseLeaves'],lineage['previousSourceCommit'],lineage['previousSourceTree'],lineage['previousSourceLeaves'],lineage['sourceCommit'],lineage['sourceTree'],lineage['sourceLeaves'],lineage['qa'],lineage['qaLeaves'])==(BASE,BASE_TREE,9589,OLD_SOURCE,OLD_SOURCE_TREE,9599,SOURCE,SOURCE_TREE,9599,a.head,9608),'exact independently rebuilt source-only and isolated QA lineage')
 out=[verify(root/('ls0713-0713-'+c),c,pub,seeds,a.head,a.run,lineage)for c in CASES];print(json.dumps(dict(cases=out,total={k:sum(r[k]for r in out)for k in out[0]if k!='case'}),indent=2))
if __name__=='__main__':main()
