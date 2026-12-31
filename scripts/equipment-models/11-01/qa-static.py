"""Local exact QA controls, no Playwright browser launch or product mutation."""
import importlib.util,json,pathlib,tempfile,hashlib,subprocess,threading,http.server,urllib.request,urllib.error,os,sys,copy
ROOT=pathlib.Path(__file__).resolve().parents[3];HERE=pathlib.Path(__file__).parent
def module(name,file):
 s=importlib.util.spec_from_file_location(name,HERE/file);m=importlib.util.module_from_spec(s);s.loader.exec_module(m);return m
sys.path.insert(0,str(HERE));c=module('capture','browser-qa.py');u=module('union','validate-union.py');g=module('geometry_capture','qa_geometry.py');narrow_capture=module('narrow_capture','qa_narrow.py')
rows=[]
def good(name,fn):fn();rows.append({'name':name,'passed':True})
def bad(name,fn):
 try:fn()
 except (AssertionError,KeyError,TypeError,ValueError):rows.append({'name':name,'rejected':True});return
 raise AssertionError('Forged evidence accepted '+name)
base={'content-type':'model/gltf-binary','content-length':'199756','cache-control':'no-store'}
for m,h,f in [(c,c.strict_headers,c.array_headers),(u,u.typed_values,u.header_array)]:
 name=m.__name__;good(name+'-typed-exact',lambda:h({},base,'model/gltf-binary',199756));good(name+'-selected-array-exact',lambda:f([{'name':k,'value':v}for k,v in base.items()],base))
 for key,val in [('content-encoding','gzip'),('content-range','bytes 0-5/199756'),('location','/else'),('content-length','5'),('content-type','text/plain')]:bad(name+'-'+key,lambda:h({},dict(base,**{key:val}),'model/gltf-binary',199756))
 for key in ['range','if-none-match','if-modified-since','if-match','if-unmodified-since','if-range']:bad(name+'-'+key,lambda:h({key:'x'},base,'model/gltf-binary',199756))
 bad(name+'-duplicate-case',lambda:m.normalized({'Content-Length':'199756','content-length':'199756'}));bad(name+'-integer-header',lambda:m.normalized({'Content-Length':199756}))
 bad(name+'-raw-duplicate-array',lambda:f([{'name':k,'value':v}for k,v in base.items()]+[{'name':'Content-Length','value':'199756'}],base))
 bad(name+'-raw-mismatch-array',lambda:f([{'name':k,'value':v}for k,v in base.items()if k!='content-length']+[{'name':'Content-Length','value':'5'}],base))
 for p,(n,sha,mime)in c.SOURCES.items():
  rule=m.typed_rule if m is c else m.route_type;utf={'contentType':mime}if 'charset='in mime else None;assert rule('http://127.0.0.1:1111'+p,utf)==(mime,('fetch',))
rows.append({'name':'nine exact named native MIME types','passed':True})
def real_http():
 with tempfile.TemporaryDirectory()as td:
  root=pathlib.Path(td);exact=(ROOT/'public'+pathlib.Path('.')) if False else ROOT/'public'/c.MODEL[1:];f=root/c.MODEL[1:];f.parent.mkdir(parents=True);raw=exact.read_bytes();f.write_bytes(raw)
  class StaticHandler(c.Handler):
   def log_message(self,fmt,*args):print('HTTP static',fmt%args,file=sys.stderr,flush=True)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**k:StaticHandler(*a,directory=str(root),utf8_manifest={},**k));server.model=c.ModelFixture(root,'integrity');server.favicon_receipts=[];server.favicon_lock=threading.Lock();server.favicon_active=0;threading.Thread(target=server.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(server.server_port)+c.MODEL
  try:
   for _ in range(2):
    with urllib.request.urlopen(url)as x:assert x.status==200 and x.read()==raw and x.headers['Content-Type']=='model/gltf-binary' and x.headers['Cache-Control']=='no-store'
   server.model.idle();proof={'page':'page-1','document':1,'closed':True,'allPriorClosed':True,'closedAt':0,'modelNativeIDs':['modeled1'],'transport':{'serverOrdinals':[1,2],'nativeIDs':[['page-1','modeled1']],'playwrightIDs':[1],'classes':[{'count':1}]}}
   server.model.arm(proof)
   with urllib.request.urlopen(url)as x:z=x.read();assert x.status==200 and len(z)==len(raw) and z==raw[:-1]+bytes([raw[-1]^1]);u.poison_exact(raw,z)
   server.model.idle();assert f.read_bytes()==raw
   end={'page':'page-2','document':1,'closed':True,'allPriorClosed':True,'closedAt':0,'modelNativeIDs':['modeled2'],'transport':{'serverOrdinals':[1,2,3],'nativeIDs':[['page-1','modeled1'],['page-2','modeled2']],'playwrightIDs':[1,2],'classes':[{'count':2}]}}
   server.model.disarm(end);assert server.model.terminal()['distUnchanged']
   try:urllib.request.urlopen(url)
   except urllib.error.HTTPError as e:assert e.code==409
   else:raise AssertionError('retired served')
  finally:server.shutdown()
good('genuine local HTTP originals and exact single poison transmission, modeled receipt arm only; immutable file',real_http)
# Exact independent timing semantics, including CDP callback order distinct from transfer timing.
def timed():
 a={'requestId':'x','timestamp':1.0,'request':{'url':'http://127.0.0.1:1/'}}
 z={'requestId':'x','timestamp':1.5,'response':{'timing':{'requestTime':1.0,'receiveHeadersStart':10.,'receiveHeadersEnd':20.}}}
 f={'requestId':'x','timestamp':1.1}
 return {'id':'x','page':'page-1','document':1,'start':a,'response':z,'finished':f,'events':[{'kind':k,'event':m,'at':i+10,'document':1}for i,(k,m)in enumerate([('start',a),('response',z),('finished',f)])]}
def clock():
 t=timed();c.QA.native_lifecycle(t);u.event_lifecycle(t,['start','response','finished'])
good('modeled actual-shaped distinct callback/transfer clocks',clock)
def wrongclock():
 t=timed();t['response']['response']['timing']['receiveHeadersEnd']=200.;c.QA.native_lifecycle(t)
bad('response-header-after-transfer',wrongclock)
def locator():
 with tempfile.TemporaryDirectory()as d:
  p=pathlib.Path(d)/'_astro';p.mkdir();f=p/'source.js';fixture="const x='doric-custody',y='Exact source hash mismatch',z='Original Doric LEDD_1 dormant source';const q={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};let renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);window.BTSViewer.attach(renderer);async function sourceOwner(){const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{await import(url)}finally{URL.revokeObjectURL(url)}};"
  f.write_text(fixture);run=lambda:subprocess.run(['node',str(HERE/'locate-source.mjs'),d],capture_output=True,text=True)
  a=run();assert a.returncode==0 and json.loads(a.stdout)['path']=='/_astro/source.js' and json.loads(a.stdout)['receiver']=='renderer';site=json.loads(a.stdout)['solverBlob'];at=fixture.index('import(url)')+len('import(');assert site['binding']=='url'and site['importOperand']=={'line':1,'columnStart':at+1,'columnEnd':at+4,'endLine':1,'text':'url','type':'Identifier'};ownerAt=fixture.index('sourceOwner');assert site['ownerFunction']['name']=='sourceOwner' and site['ownerFunction']['type']=='FunctionDeclaration' and site['ownerFunction']['async']is True and site['ownerFunction']['identifier']=={'line':1,'columnStart':ownerAt+1,'columnEnd':ownerAt+12,'endLine':1,'text':'sourceOwner','type':'Identifier'};f.write_text(fixture.replace('alpha:false','alpha:!1').replace('antialias:true','antialias:!0'));assert run().returncode==0
  for change in [fixture.replace('cb,0','cb,1'),fixture+"const other={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};",fixture.replace('attach(renderer)','attach(foreign)'),fixture.replace('alpha:false','alpha:true'),fixture+'window.BTSViewer.constructorFor(T.WebGLRenderer);',fixture.replace('import(url)','import(foreign)'),fixture.replace('import(url)','import(String(url))'),fixture.replace('import(url)','import(\\u0075rl)'),fixture.replace('try{await import(url)}','try{await import(url);await import(url)}'),fixture.replace('try{await import(url)}','try{const url=foreign;await import(url)}'),fixture.replace('try{await import(url)}','try{await (async()=>import(url))()}'),fixture.replace('async function sourceOwner(){','const anonymous=async function(){'),fixture.replace('async function sourceOwner(){','const anonymous=async()=>{'),fixture.replace('async function sourceOwner(){','{')]:
   f.write_text(change);assert run().returncode!=0
good('exact timer locator static fixture and wrong duplicate/delay reject',locator)

# Native current-document host identity, metadata phases, and typed timing.
assert c.CASES==u.CASES and c.SOURCES==u.SOURCES and len(c.SOURCES)==9
assert c.KEY==u.KEY and c.MODEL_SHA==u.MODEL_SHA and c.POISON_SHA==u.POISON_SHA
baseRaw=(ROOT/'public'/c.MODEL[1:]).read_bytes();poison=baseRaw[:-1]+bytes([baseRaw[-1]^1])
good('exact poison bytes pinned independently',lambda:u.poison_exact(baseRaw,poison))
bad('alternate same-length poison rejected',lambda:u.poison_exact(baseRaw,baseRaw[:-2]+bytes([baseRaw[-2]^1])+baseRaw[-1:]))
# Original native source clocks are separate from host and transfer chronology.
for name,mut in [('native callback Boolean clock',lambda t:t['events'][0].update(at=False)),('native callback out of order',lambda t:t['events'][0].update(at=99)),('native response missing HTTP timing',lambda t:t['response']['response'].pop('timing')),('native duplicate response',lambda t:t['events'].insert(2,t['events'][1])),('native wrong finish doc',lambda t:t['events'][-1].update(document=2))]:
 def adversary(mut=mut):x=timed();mut(x);c.QA.native_lifecycle(x)
 bad(name,adversary)
def phases():
 url='http://127.0.0.1:1/simulations/equipment/11-01/simulator/';event={'document':1,'url':url,'at':3,'frameIdentity':7,'frameName':'','pageSame':True,'parentNull':True}
 binding={'page':'page-1','document':1,'url':url,'playwrightNavigation':event}
 def owner(at,current):return {'main':True,'parentNull':True,'pageSame':True,'frameIdentity':7,'frameName':'','navigation':True,'frameURL':url if current else'about:blank','activeNavigation':event if current else None,'observedAt':at}
 common={'page':'page-1','document':1,'url':url,'type':'document'}
 req={**common,'owner':owner(1,False),'at':1.1};res={**common,'owner':owner(2,False),'at':2.1,'bodyRead':{'requestAt':6,'returnedAt':7,'sameNativeRequest':True,'ownerBefore':owner(5,True),'ownerAfter':owner(8,True)}};fin={**common,'owner':owner(4,True),'at':4.1}
 return req,res,fin,binding,None
def hostproof(q):
 u.pw_current(*q);req,res,fin,bind,_=q
 for own,k in [(req['owner'],'request'),(res['owner'],'response'),(fin['owner'],'finished'),(res['bodyRead']['ownerBefore'],'metadata-before'),(res['bodyRead']['ownerAfter'],'metadata-after')]:c.QA.pw_binding(req,own,bind,k)
good('actual-shaped native main frame precommit and current metadata',lambda:hostproof(phases()))
for name,mut in [('wrong-phase-clock-type',lambda a:a[1]['bodyRead']['ownerAfter'].update(observedAt=True)),('wrong-phase-clock-order',lambda a:a[1]['bodyRead']['ownerAfter'].update(observedAt=1)),('wrong-frame-object',lambda a:a[2]['owner'].update(frameIdentity=8)),('wrong-frame-boolean-id',lambda a:a[0]['owner'].update(frameIdentity=True)),('wrong-frame-page',lambda a:a[1]['owner'].update(pageSame=False)),('wrong-frame-parent',lambda a:a[2]['owner'].update(parentNull=False)),('wrong-final-frame-url',lambda a:a[1]['bodyRead']['ownerAfter'].update(frameURL='about:blank')),('wrong-current-commit',lambda a:a[2]['owner'].update(activeNavigation=None)),('wrong-frame-name',lambda a:a[2]['owner'].update(frameName='other')),('wrong-native-request-identity',lambda a:a[1]['bodyRead'].update(sameNativeRequest=False))]:
 def adversary(mut=mut):p=phases();mut(p);hostproof(p)
 bad(name,adversary)
# Exact known native Blob callsite, actual-shaped modeled data; this is not
# an actual browser receipt or promise of a native Script response.
def blob():
 url='http://127.0.0.1:1/simulations/equipment/11-01/simulator/';origin='http://127.0.0.1:1';path='/_astro/x.js';bloburl='blob:'+origin+'/one'
 doc={'url':url,'timeOrigin':100,'observedTime':9};locator={'path':path,'solverBlob':{'create':{'line':1,'columnStart':5,'columnEnd':11},'revoke':{'line':2,'columnStart':6,'columnEnd':12}}}
 c={'origin':origin,'documentURL':url,'timeOrigin':100,'url':bloburl,'at':1,'returnedAt':2,'hashAt':3,'revokedAt':8,'receiverSame':True,'argumentIsBlob':True,'arity':1,'returnedURL':bloburl,'stack':origin+path+':1:6','revoke':{'at':7,'returnedAt':8,'receiverSame':True,'returnedUndefined':True,'arity':1,'argument':bloburl,'documentURL':url,'timeOrigin':100,'stack':origin+path+':2:7'}}
 return c,doc,locator
good('modeled exact original solver Blob callsite and native return',lambda:u.solver_blob_local(*blob()))
for name,mut in [('wrong-blob-doc',lambda a:a[0].update(documentURL='other')),('wrong-blob-time-origin',lambda a:a[0].update(timeOrigin=0)),('wrong-blob-host',lambda a:a[0].update(origin='http://other')),('wrong-blob-arity-bool',lambda a:a[0].update(arity=True)),('wrong-blob-brand',lambda a:a[0].update(argumentIsBlob=False)),('wrong-blob-receiver',lambda a:a[0].update(receiverSame=False)),('wrong-blob-stack',lambda a:a[0].update(stack='http://127.0.0.1:1/_astro/x.js:1:99')),('wrong-blob-return',lambda a:a[0].update(returnedURL='blob:other')),('wrong-blob-hash-clock',lambda a:a[0].update(hashAt=10)),('duplicate-blob-revoke',lambda a:a[0].update(duplicateRevoke=True)),('wrong-blob-revoke-receiver',lambda a:a[0]['revoke'].update(receiverSame=False)),('wrong-blob-revoke-arg',lambda a:a[0]['revoke'].update(argument='blob:other')),('wrong-blob-revoke-return',lambda a:a[0]['revoke'].update(returnedUndefined=False)),('wrong-blob-revoke-site',lambda a:a[0]['revoke'].update(stack='http://127.0.0.1:1/_astro/x.js:2:99'))]:
 def adversary(mut=mut):a=blob();mut(a);u.solver_blob_local(*a)
 bad(name,adversary)
# Every selected terminal row must carry the real Boolean/type/clock and doc.
def terminal(target='canvas'):
 a={'url':'http://127.0.0.1:1/station','timeOrigin':100,'observedTime':12};canvas=target=='canvas';root=target=='root'
 e={'type':'pointerup','trusted':True,'currentWindow':True,'nativeLost':False,'pointerType':'touch','pointerId':3,'at':10,'eventTime':9,'url':a['url'],'timeOrigin':100,'primary':False,'x':33 if canvas else -8,'y':44,'target':'doric-model'if canvas else ('' if root else 'Document'),'id':'doric-model'if canvas else ('' if root else None),'targetTag':'CANVAS'if canvas else ('HTML'if root else None),'targetIsCurrentCanvas':canvas,'targetIsCanvas':canvas,'ownerDocument':canvas or root,'button':0,'buttons':0}
 if not canvas:
  e['outsideMeta']={'eventIsPointer':True,'targetIsRoot':root,'targetIsDocument':not root,'currentDocument':True,'rootConnected':True,'pathStartIsTarget':True,'pathHasDocument':True,'pathEndsWindow':True,'bubbles':True,'windowPhase':1,
   'delivery':{'sameEvent':True,'currentTargetIsDocument':True,'sameCurrentDocument':True,'sameTarget':True,'targetIsRoot':root,'targetIsDocument':not root,'pathStartIsTarget':True,'pathHasDocument':True,'pathEndsWindow':True,'trusted':True,'type':'pointerup','pointerId':3,'eventTime':9,'phase':3 if root else 2,'at':11}}
 return e,a,canvas
def termproof(z):e,a,k=z;g.pointer(e,'pointerup','touch',a,3,k);u.pointer_event(e,'pointerup','touch',a,3,k)
good('exact modeled native terminal canvas',lambda:termproof(terminal()))
good('exact modeled native terminal Document',lambda:termproof(terminal('document')))
for k,v in [('pointerId',True),('button',False),('buttons',False),('primary',0),('nativeLost',True),('at',-1),('target','Document'),('targetTag','DIV'),('ownerDocument',False),('timeOrigin',99),('x',True),('currentWindow',1),('trusted',1)]:
 def adverse(k=k,v=v):z=terminal();z[0][k]=v;termproof(z)
 bad('wrong-terminal-'+k,adverse)
# Source-authored compiled-style modeled roster, no actual browser or build.
# Each of 19 separate controls, one selected fixed card, and exact 64 text
# ranges. Distinct pixel regions cannot be replaced by one repeated region.
def narrow_fixture():
 html='<main id="doric-custody">'+''.join('<p>word%d</p>'%i for i in range(64))+'<select id="doric-card"><option>Reference</option><option>Double</option><option>Empty</option></select>'+''.join('<button id="c%d">c%d</button>'%(i,i)for i in range(18))+'</main>'
 expected=narrow_capture.source_roster(html.encode());nodes=[];tokens=[]
 def box(i):return {'x':float((i%8)*30),'y':float((i//8)*20),'w':20.,'h':10.}
 for i,text in enumerate(expected['text']):
  path='HTML:0/BODY:1/MAIN:0/P:'+str(i);e={'path':path,'id':None,'tag':'P'};b=box(i);key=path+'#0:0:0';nodes.append({'element':e,'nodeIndex':0,'text':text,'spans':[{'text':text,'start':0,'end':len(text),'keys':[key]}],'lines':[b]});tokens.append({'key':key,'kind':'text','element':e,'nodeIndex':0,'wordStart':0,'text':text,'logicalAbsolute':b})
 for j,(tag,id,text)in enumerate(expected['controls']):
  path='HTML:0/BODY:1/MAIN:0/'+tag+':'+str(j+64);b=box(j+100);e={'path':path,'id':id,'tag':tag};tokens.append({'key':'control:'+path,'kind':'control','element':e,'text':text,'nodeIndex':None,'wordStart':None,'logicalAbsolute':b,'probes':[{}, {}, {}],'selected':'Double'if tag=='SELECT'else None})
 return {'nodes':nodes,'tokens':tokens},expected
good('modeled exact distinct source range identities',lambda:narrow_capture.actual_roster(*narrow_fixture()))
for name,fn in [('same-native-range-all-spans',lambda a:[t.update(logicalAbsolute={'x':0.,'y':0.,'w':20.,'h':10.})for t in a['tokens']if t['kind']=='text']),('duplicate-node-identity',lambda a:a['nodes'][1].update(element=a['nodes'][0]['element'])),('wrong-text-span',lambda a:a['tokens'][0].update(text='fake')),('missing-native-range',lambda a:a['tokens'].pop(0)),('foreign-text-owner',lambda a:a['tokens'][0].update(element={'path':'else'}))]:
 def adverse(fn=fn):a,b=narrow_fixture();fn(a);narrow_capture.actual_roster(a,b)
 bad(name,adverse)
# Distinct ink assignment: same two pixels cannot stand for two ranges.
def ink():
 a={'box':[0,0,2,2],'row':{'kind':'text','rect':{'x':0,'y':0},'logicalAbsolute':{'x':0,'y':0}},'glyph':{'nearPositions':[0,1]}}
 a['segment']=0;b=copy.deepcopy(a);b['segment']=1;b['row']['logicalAbsolute']['x']=10
 return {'a':a,'b':b}
good('modeled two distinct native pixel pairs',lambda:narrow_capture.distinct_ink(ink()))
def duplicateInk():x=ink();x['b']['row']['logicalAbsolute']['x']=0;narrow_capture.distinct_ink(x)
bad('same-ink-cannot-prove-different-text-ranges',duplicateInk)
def duplicate_physical():x=ink();x['b']['segment']=0;narrow_capture.distinct_ink(x)
bad('same-native-viewport-pixels-cannot-prove-distinct-logical-ranges',duplicate_physical)

# Exact stationary chord native-shaped evidence: same owner coordinates,
# no conflicting physical event. Geometry independently replayed by the unchanged
# original CPU verifier; these focused guards reject even a same-source move.
def chord():
 e,a,_=terminal();e.update(pointerType='mouse',primary=True,x=310,y=245,button=0,buttons=1,type='pointerdown');a.update(observedTime=20);events=[]
 for kind,button,mask,at in [('pointerdown',0,1,10),('pointermove',2,3,12),('pointermove',2,1,14),('pointerup',0,0,16)]:
  events.append({**e,'type':kind,'button':button,'buttons':mask,'at':at,'eventTime':at-1})
 return events,a
def both_helpers(fn):
 failures=[]
 for mod in [g,u]:
  try:fn(mod)
  except (AssertionError,KeyError,TypeError,ValueError) as e:failures.append(e)
 if len(failures)==1:raise RuntimeError('Capture and independent proof contradicted each other')
 if failures:raise failures[0]
def chordproof(ev,a):
 def check(mod):
  for i,(e,kind,mask) in enumerate(zip(ev,['pointerdown','pointermove','pointermove','pointerup'],[1,3,1,0])):
   mod.stationary_phase(e['rows']if 'rows'in e else [e],a,{k:v for k,v in e.items()if k!='rows'},[310,245],kind,mask,3,i==0,[(),('gotpointercapture',),(),('lostpointercapture',)][i],chord=True)
 both_helpers(check)
good('exact stationary source mouse chord four native-shaped phases',lambda:chordproof(*chord()))
for kind in ['pointercancel','pointerdown','pointerup']:
 def extra(kind=kind):
  ev,a=chord();one=ev[1];one['rows']=[{**one,'type':kind},{**one,'rows':None}];one['rows'][1].pop('rows');chordproof(ev,a)
 bad('stationary-chord-extra-'+kind,extra)
def drag():
 ev,a=chord();ev[1]['x']=330;chordproof(ev,a)
bad('stationary-same-source-310-330-310-retired-by-drag-not-chord',drag)
def hoverproof():
 ev,a=chord();one=ev[0];one['rows']=[{**one,'type':'pointermove','buttons':0,'button':-1},{**one,'rows':None}];one['rows'][1].pop('rows');chordproof(ev,a)
good('separately typed native-shaped initial stationary hover',hoverproof)
# Exact native-shaped CDP Script stack location. Neither wrong type, foreign
# source, neighboring column nor claimed script type with no stack is proof.
def both_solver_helpers(fn):
 failures=[]
 for m in [c,u]:
  try:fn(m)
  except (AssertionError,KeyError,TypeError,ValueError) as e:failures.append(e)
 if len(failures)==1:raise RuntimeError('Native import capture and independent proof disagree')
 if failures:raise failures[0]
def importproof(mut=None):
 _,_,loc=blob();loc['solverBlob'].update(binding='url',importOperand={'line':3,'endLine':3,'columnStart':14,'columnEnd':17,'text':'url','type':'Identifier'},ownerFunction={'type':'FunctionDeclaration','async':True,'name':'sourceOwner','identifier':{'line':2,'columnStart':16,'columnEnd':27,'endLine':2,'text':'sourceOwner','type':'Identifier'},'line':2,'columnStart':1,'endLine':4,'columnEnd':3});loc['solverBlob']['import']={'line':3,'endLine':3,'columnStart':7,'columnEnd':18,'text':'import(url)'};origin='http://127.0.0.1:1';r={'type':'Script','initiator':{'type':'script','stack':{'callFrames':[{'url':origin+loc['path'],'lineNumber':2,'columnNumber':13,'functionName':'sourceOwner'}]}}}
 if mut:mut(r)
 both_solver_helpers(lambda m:m.solver_import_site(r,origin,loc))
good('exact compiled bound native-shaped script import start',importproof)
for name,mut in [('other',lambda r:r['initiator'].update(type='other')),('foreign',lambda r:r['initiator']['stack']['callFrames'][0].update(url='http://foreign.invalid/other.js')),('wrong-column',lambda r:r['initiator']['stack']['callFrames'][0].update(columnNumber=7)),('boolean-line',lambda r:r['initiator']['stack']['callFrames'][0].update(lineNumber=True)),('missing-stack',lambda r:r['initiator'].pop('stack')),('empty-frames',lambda r:r['initiator']['stack'].update(callFrames=[]))]:bad('wrong-original-solver-native-import-'+name,lambda mut=mut:importproof(mut))
# Exact native-shaped scroll/document facts. Genuine separate scrolls may
# reuse screen pixels but not a logical source pixel or a same-segment pixel.
def coord_fixture(scrolled=False):
 root='HTML:0/BODY:0/MAIN:0';table=root+'/DIV:0';off=20 if scrolled else 0;y=50 if scrolled else 0;rect={'x':10,'y':100,'w':5,'h':5};absolute={'x':10,'y':100+y,'w':5,'h':5};logical={**absolute,'x':10+off};element={'path':table+'/P:0','tag':'P','id':None};doc={'url':'http://127.0.0.1:1/station','timeOrigin':100};v={'inner':390,'innerHeight':844,'client':390,'root':390,'body':390,'scrollX':0,'scrollY':y,'documentX':0,'documentHeight':894,'rootHeight':894,'bodyHeight':894,'dpr':1};t={'element':{'path':table,'tag':'DIV','id':None},'className':'tablewrap','rect':{'x':0,'y':80,'w':300,'h':80},'clientWidth':300,'scrollWidth':340,'left':off,'top':0}
 row={'kind':'text','element':element,'rect':rect,'absolute':absolute,'logicalAbsolute':logical,'tableOffset':off,'clip':{'rows':[{'element':t['element']}]}}
 n={'document':doc,'viewport':v,'section':{'rootPath':root,'y':0,'absoluteY':y},'tables':[t],'tokens':[row],'nodes':[{'element':element,'lineRects':[rect],'lines':[logical]}]};a={'page':'page-1','document':1,**doc,'raw':'known','writes':[]};shot={'documentBefore':narrow_capture.document_key(a),'documentAfter':narrow_capture.document_key(a),'viewport':narrow_capture.viewport_key(v),'afterViewport':narrow_capture.viewport_key(v)}
 return {'before':n,'after':copy.deepcopy(n),'audit':a,'image':shot,'raw':'known','writes':[]},a,100 if scrolled else 0,off
good('exact native-shaped clamped root and contained-table scroll',lambda:narrow_capture.segment_coordinates(*coord_fixture(True)))
good('exact native-shaped unscrolled root and table',lambda:narrow_capture.segment_coordinates(*coord_fixture()))
for name,mut in [('forged-logical-y600',lambda s:s['before']['tokens'][0]['logicalAbsolute'].update(y=600)),('forged-absolute',lambda s:s['before']['tokens'][0]['absolute'].update(x=600)),('unrelated-table-ancestor',lambda s:s['before']['tables'][0]['element'].update(path='HTML:0/BODY:0/MAIN:0/DIV:1')),('forged-table-offset',lambda s:s['before']['tokens'][0].update(tableOffset=25)),('forged-whole-line',lambda s:s['before']['nodes'][0]['lines'][0].update(y=600)),('wrong-measured-clamp',lambda s:s['before']['viewport'].update(scrollY=49)),('wrong-screenshot-scroll',lambda s:s['image']['viewport'].update(scrollY=49)),('wrong-screenshot-page',lambda s:s['image']['documentBefore'].update(page='page-2')),('wrong-screenshot-time-origin',lambda s:s['image']['documentAfter'].update(timeOrigin=99)),('wrong-read-document',lambda s:s['after']['document'].update(timeOrigin=99))]:
 def adverse(mut=mut):s,a,y,x=coord_fixture(True);mut(s);narrow_capture.segment_coordinates(s,a,y,x)
 bad(name,adverse)
# Residual chord/adjacent hover proof. All records are native-shaped model
# controls only, not actual browser events.
for v in [-1,0,1,5,True]:
 def wrongbuttons(v=v):
  ev,a=chord()
  for e in ev[1:3]:e['button']=v
  chordproof(ev,a)
 bad('stationary-right-transition-wrong-changed-button-'+str(v),wrongbuttons)
def wrong_initial_hover(v):
 ev,a=chord();one=ev[0];one['rows']=[{**one,'type':'pointermove','buttons':0,'button':v},{**one,'rows':None}];one['rows'][1].pop('rows');chordproof(ev,a)
for v in [0,1,2,5,True]:bad('stationary-initial-hover-wrong-changed-button-'+str(v),lambda v=v:wrong_initial_hover(v))
def capture(event,kind,at):
 return {**{k:v for k,v in event.items()if k!='rows'},'type':kind,'at':at,'eventTime':at,'captureMeta':{k:True for k in ['eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected']}}
def with_capture(wrong=None,tie=False):
 ev,a=chord();m,t=ev[1],ev[3];got=capture(m,'gotpointercapture',m['at'] if tie else m['at']-1);lost=capture(t,'lostpointercapture',t['at'] if tie else t['at']+1)
 copyM,copyT=dict(m),dict(t)
 if wrong=='got-order':m['rows']=[copyM,{**got,'at':m['at'],'eventTime':m['at']}]
 elif wrong=='got-clock':m['rows']=[{**got,'at':m['at']+.5,'eventTime':m['at']},copyM]
 else:m['rows']=[got,copyM]
 if wrong=='lost-order':t['rows']=[{**lost,'at':t['at'],'eventTime':t['at']},copyT]
 elif wrong=='lost-clock':t['rows']=[copyT,{**lost,'at':t['at']-.5,'eventTime':t['at']-1}]
 else:t['rows']=[copyT,lost]
 if wrong=='foreign-id':got['pointerId']=4
 chordproof(ev,a)
good('stationary-chord-genuine-shaped-got-before-motion-loss-after-terminal',with_capture)
good('stationary-chord-genuine-shaped-tied-clock-order',lambda:with_capture(tie=True))
for name in ['got-order','got-clock','lost-order','lost-clock','foreign-id']:bad('stationary-chord-wrong-capture-'+name,lambda name=name:with_capture(name))
def tail(mut=None,loss=None,priorLoss=False):
 ev,a=chord();terminal=ev[-1];hover={**terminal,'type':'pointermove','button':-1,'buttons':0,'x':311,'y':245,'at':19,'eventTime':18};prior=[terminal];observed=[hover]
 if priorLoss:prior.append(capture(terminal,'lostpointercapture',17))
 if loss=='before':observed.insert(0,capture(terminal,'lostpointercapture',18))
 if loss=='after':observed.append(capture(terminal,'lostpointercapture',19))
 if mut:mut(hover,observed)
 both_helpers(lambda mod:mod.post_terminal_hover(observed,a,hover,[310,245],3,prior))
good('adjacent-real-shaped-one-unheld-hover',tail)
good('adjacent-real-shaped-implicit-loss-already-in-terminal',lambda:tail(priorLoss=True))
good('adjacent-real-shaped-late-observed-implicit-loss-before-hover',lambda:tail(loss='before'))
bad('adjacent-hover-implicit-loss-after-hover',lambda:tail(loss='after'))
bad('adjacent-hover-duplicate-terminal-loss',lambda:tail(loss='before',priorLoss=True))
for kind in ['pointerdown','pointerup','pointercancel','pointermove']:
 bad('adjacent-hover-extra-physical-'+kind,lambda kind=kind:tail(lambda e,rows:rows.insert(0,{**e,'type':kind,'at':18,'eventTime':17})))
for k,v in [('x',331),('y',246),('pointerId',4),('primary',False),('button',0),('buttons',1)]:
 bad('adjacent-hover-wrong-'+k,lambda k=k,v=v:tail(lambda e,rows:e.update({k:v})))
# Exact actual-derived emitted source operand coordinates as modeled controls.
# No fabricated native request or complete source receipt.
def actual_operand_proof(mut=None):
 origin='http://127.0.0.1:1';path='/_astro/simulator.astro_astro_type_script_index_0_lang.D6RlKA7t.js';loc={'path':path,'bytes':38621,'sha256':'b856bb8c3b44dc190c4a28a1d549eeb97edf56d0bc844861ff57e9950c7b87bc','solverBlob':{'binding':'n','import':{'line':2,'endLine':2,'columnStart':4230,'columnEnd':4239,'text':'import(n)'},'importOperand':{'line':2,'endLine':2,'columnStart':4237,'columnEnd':4238,'text':'n','type':'Identifier'},'ownerFunction':{'type':'FunctionDeclaration','async':True,'name':'lr','identifier':{'line':1,'columnStart':22134,'columnEnd':22136,'endLine':1,'text':'lr','type':'Identifier'},'line':1,'columnStart':22119,'endLine':2,'columnEnd':7561}}}
 r={'type':'Script','initiator':{'type':'script','stack':{'callFrames':[{'url':origin+path,'lineNumber':1,'columnNumber':4236,'functionName':'lr'}]}}}
 if mut:mut(r,loc)
 both_solver_helpers(lambda m:m.solver_import_site(r,origin,loc))
good('exact actual-derived original bound operand start model',actual_operand_proof)
for col in [4229,4235,4237,4238]:
 bad('original-bound-operand-not-keyword-or-adjacent-'+str(col),lambda col=col:actual_operand_proof(lambda r,l:r['initiator']['stack']['callFrames'][0].update(columnNumber=col)))
for name,mut in [('wrong-binding',lambda r,l:l['solverBlob'].update(binding='x')),('wrong-operand-text',lambda r,l:l['solverBlob']['importOperand'].update(text='x')),('wrong-operand-type',lambda r,l:l['solverBlob']['importOperand'].update(type='Literal')),('wrong-operand-range',lambda r,l:l['solverBlob']['importOperand'].update(columnEnd=4239)),('wrong-expression-text',lambda r,l:l['solverBlob']['import'].update(text='import(x)')),('foreign-first-correct-deeper',lambda r,l:r['initiator']['stack']['callFrames'].insert(0,{'url':'http://foreign.invalid/app.js','lineNumber':1,'columnNumber':4236})),('foreign-stack',lambda r,l:r['initiator']['stack']['callFrames'][0].update(url='http://foreign.invalid/app.js')),('other',lambda r,l:r['initiator'].update(type='other')),('boolean-column',lambda r,l:r['initiator']['stack']['callFrames'][0].update(columnNumber=True))]:bad('original-bound-operand-'+name,lambda mut=mut:actual_operand_proof(mut))
# Exact lexical owner proof joined to actual immediate frame, not opaque ID
# or a correct deeper frame. These are native-shaped controls only.
for value in ['foreign','',None,True]:
 bad('original-bound-operand-wrong-immediate-owner-'+str(value),lambda value=value:actual_operand_proof(lambda r,l:r['initiator']['stack']['callFrames'][0].update(functionName=value)))
for name,mut in [('missing-owner-name',lambda r,l:r['initiator']['stack']['callFrames'][0].pop('functionName')),('foreign-immediate-correct-deeper-owner',lambda r,l:r['initiator']['stack']['callFrames'].insert(0,{**r['initiator']['stack']['callFrames'][0],'functionName':'foreign'})),('non-async-owner',lambda r,l:l['solverBlob']['ownerFunction'].update({'async':False})),('anonymous-owner',lambda r,l:l['solverBlob']['ownerFunction'].update(name='')),('foreign-derived-owner',lambda r,l:l['solverBlob']['ownerFunction'].update(name='x')),('non-declaration-owner',lambda r,l:l['solverBlob']['ownerFunction'].update(type='FunctionExpression')),('non-identifier-owner',lambda r,l:l['solverBlob']['ownerFunction']['identifier'].update(type='Literal')),('owner-identifier-outside-function',lambda r,l:l['solverBlob']['ownerFunction']['identifier'].update(columnStart=1,columnEnd=3)),('operand-outside-owner-end',lambda r,l:l['solverBlob']['ownerFunction'].update(endLine=2,columnEnd=4236))]:bad('original-bound-operand-'+name,lambda mut=mut:actual_operand_proof(mut))
# Corrected narrow visual evidence controls: exact CSS source, modeled geometry only.
def pointer_local_names(text=None):
 import symtable
 text=(HERE/'qa_geometry.py').read_text() if text is None else text
 t=next(x for x in symtable.symtable(text,'qa_geometry.py','exec').get_children()if x.get_name()=='pointer_case')
 assert t.lookup('center').is_global() and not t.lookup('center').is_local() and t.lookup('projectedCenter').is_local()
good('pointer-scroll-helper-is-global-projected-center-is-local',pointer_local_names)
bad('previous-local-center-shadow-rejected',lambda:pointer_local_names((HERE/'qa_geometry.py').read_text().replace('projectedCenter','center')))
def matte_control(mode='dark',background=(16,16,15),supportCount=3,forged=False):
 from PIL import Image
 from types import SimpleNamespace
 with tempfile.TemporaryDirectory()as td:
  p=pathlib.Path(td);im=Image.new('RGB',(100,100),background);box={'x':0,'y':0,'width':100,'height':100};coords=[(40,40),(50,50),(60,60)]
  for x,y in coords[:supportCount]:im.putpixel((x,y),(128,128,128))
  im.save(p/'viewport.png');assert g.exact_matte(im,box,mode)==(u.native_matte_proof(im,box,mode)[0][0],u.native_matte_proof(im,box,mode)[1])
  shots={'selector':'#doric-model','clip':[0,0,100,100],'box':box,'postBox':box,'viewportPath':'viewport.png'}
  receipt=g.pixel_receipt(SimpleNamespace(out=p),shots,[{'x':x,'y':y,'hit':{'index':1}}for x,y in coords],mode)
  assert receipt['positive']==3 and receipt['background']==list(background)
good('modeled-dark-exact-correct-matte-and-original-three-supports',matte_control)
good('modeled-light-exact-original-matte-and-original-three-supports',lambda:matte_control('light',(232,223,206)))
bad('previous-dark-native-matte-rejected',lambda:matte_control('dark',(48,47,45)))
bad('one-channel-different-dark-matte-rejected',lambda:matte_control('dark',(16,17,15)))
bad('dark-matte-is-not-light',lambda:matte_control('light',(16,16,15)))
bad('still-require-three-native-contrast-supports',lambda:matte_control(supportCount=2))
def title_file_fixture(width=320,mut=None):
 root='HTML:-1/BODY:1/MAIN:0/MAIN:5';titlePath=root+'/H1:2';label=root+'/SECTION:5/DIV:2/DIV:1/LABEL:2';path=label+'/INPUT:0'
 title={'path':titlePath,'id':None,'tag':'H1'};futura=('"Futura Book", Arial, sans-serif');body='"TeX Gyre Schola", "Times New Roman", serif';head='"Twentieth Century", "Bodoni MT Compressed", Arial, sans-serif'
 v={'inner':width,'innerHeight':844,'client':width-15,'root':width-15,'body':width-15,'scrollX':0,'documentX':0};rect={'x':38.59375,'y':3193.90625,'w':227.8125,'h':40};lr={**rect,'y':3168.90625,'h':65};stationRect={'x':25,'y':406,'w':255,'h':6607.046875}
 def measure(element,r,border=0,overflow='visible'):
  return {'element':element,'rect':r,'overflowX':overflow,'overflowY':overflow,'direction':'ltr','transform':'none','borderLeft':border,'borderRight':border,'clientLeft':border,'clientTop':border,'clientWidth':int(r['w']-2*border+.5),'clientHeight':int(r['h']-2*border+.5),'offsetWidth':int(r['w']+.5),'scrollWidth':int(r['w']-2*border+.5)}
 labels=label.split('/');chain=[]
 for i in range(len(labels),0,-1):
  part='/'.join(labels[:i]);tag=labels[i-1].split(':')[0];element={'path':part,'tag':tag,'id':'doric-custody'if part==root else None}
  if part==label:r=lr
  elif part==root:r=stationRect
  elif part.startswith(root+'/'):r={'x':38.59375,'y':3000,'w':227.8125,'h':300}
  else:r={'x':0,'y':0,'w':v['client'],'h':7120}
  chain.append(measure(element,r,1 if part=='HTML:-1/BODY:1/MAIN:0'else 0))
 element={'path':path,'id':'doric-file','tag':'INPUT'};inputMeasure=measure(element,rect,1,'clip')
 file={'element':element,'label':{'path':label,'id':None,'tag':'LABEL'},'labelClass':'doric-file','type':'file','accept':'.utf16le,application/octet-stream','inputBoxSizing':'border-box','inputMinWidth':'0px','labelMinWidth':'0px','rect':rect,'labelRect':lr,'inputMeasure':inputMeasure,'chain':chain}
 client={'left':1,'top':1,'width':226,'height':38};cr={'x':rect['x']+1,'y':rect['y']+1,'w':226,'h':38};ownClip={'lo':cr['x'],'hi':cr['x']+226,'top':cr['y'],'bottom':844,'rows':[{'element':element,'overflowX':'clip','overflowY':'clip','border':rect,'client':client,'rect':cr}],'includesOwn':True}
 native={'section':{'rootPath':root,**stationRect},'viewport':v,'file':file,'fonts':{'status':'loaded','bodyVar':body,'headingVar':head,'body':body,'heading':head,'labelVar':'','label':'system-ui, sans-serif','titleFaceCheck':True,'titleFaces':[{'family':'Futura Book','status':'loaded','style':'normal','weight':'400'}]},'nodes':[{'element':title,'text':'Doric LED Driver'}],'tokens':[{'element':title,'text':w,'kind':'text','font':futura,'fontSize':{320:'28px',390:'28px',768:'29.184px'}[width]}for w in ['Doric','LED','Driver']]+[{'element':{'path':root+'/SECTION:5/H3:0','tag':'H3'},'kind':'text','text':'REFERENCE','font':head,'fontSize':'28px'},{'element':element,'kind':'control','key':'control:'+path,'rect':rect,'font':'system-ui, sans-serif','fontSize':'18px','horizontal':True,'tableOffset':0,'clip':{'lo':0,'hi':v['client'],'top':0,'bottom':844,'rows':[],'includesOwn':False},'ownClip':ownClip,'client':client,'opacityChain':[{'element':e,'opacity':'1'}for e in [element,*[c['element']for c in chain]]]}]}
 if mut:mut(native)
 assert narrow_capture.fonts(native)==native['fonts'] and u.fonts(native)==native['fonts']
 assert narrow_capture.file_proof(native)==u.file_proof(native)=='control:'+path
for w in [320,390,768]:good('modeled-source-title-and-native-file-'+str(w),lambda w=w:title_file_fixture(w))
for name,change in [
 ('fallback-wrong',lambda x:x['fonts'].update(label='Arial, sans-serif')),
 ('fallback-variable-instead-of-match',lambda x:x['fonts'].update(labelVar='Arial, sans-serif')),
 ('title-wrong-family',lambda x:x['tokens'][0].update(font='Arial, sans-serif')),
 ('title-wrong-font-size',lambda x:x['tokens'][0].update(fontSize='29px')),
 ('title-futura-in-h3',lambda x:x['tokens'][3].update(font='"Futura Book", Arial, sans-serif')),
 ('title-face-unloaded',lambda x:x['fonts']['titleFaces'][0].update(status='unloaded')),
 ('title-face-missing',lambda x:x['fonts'].update(titleFaces=[])),
 ('title-face-check-false',lambda x:x['fonts'].update(titleFaceCheck=False)),
 ('root-old-overflow',lambda x:x['viewport'].update(root=361)),
 ('file-hidden-overflow',lambda x:x['file']['chain'][0].update(overflowX='hidden')),
 ('file-ancestor-width-overflow',lambda x:x['file']['chain'][1].update(scrollWidth=362)),
 ('file-foreign-ancestor',lambda x:x['file']['chain'][1]['element'].update(path='HTML:-1/BODY:1/DIV:9')),
 ('file-intrinsic-width-old',lambda x:x['file']['rect'].update(w=322.78125)),
 ('file-not-border-box',lambda x:x['file'].update(inputBoxSizing='content-box')),
 ('file-no-min-width',lambda x:x['file'].update(inputMinWidth='auto')),
 ('file-no-label-min-width',lambda x:x['file'].update(labelMinWidth='auto')),
 ('file-hidden-at-root',lambda x:x['tokens'][-1].update(horizontal=False)),
 ('file-fake-table-clip',lambda x:x['tokens'][-1]['clip'].update(rows=[{'fake':True}])),
 ('file-type-changed',lambda x:x['file'].update(type='text')),
 ('file-mime-changed',lambda x:x['file'].update(accept='*/*'))
]:bad(name,lambda change=change:title_file_fixture(mut=change))
def original_title_font():
 b=(ROOT/'public/fonts/futura/Futura-Book.ttf').read_bytes()
 assert len(b)==u.FUTURA_BYTES==64136 and hashlib.sha256(b).hexdigest()==u.FUTURA_SHA=='d3683a0e512f269edbebda9e095db4de44e77d016579cab3902b6b5779a02447' and hashlib.sha1(('blob '+str(len(b))+chr(0)).encode()+b).hexdigest()=='50e634b8a5a436fd6a7c82cece8d5889a3baa868'
 css=(ROOT/'src/styles/title-typography.css').read_text();assert 'body h1:not(.brief-name) { font-size: clamp(28px, 3.8vw, 52px); }' in css and 'font-family: "Futura Book", Arial, sans-serif !important;'in css
 station=(ROOT/'src/lib/equipment/11-01/passive.css').read_text();assert 'font-family:var(--font-label,system-ui,sans-serif)'in station
 import re
 for path in ['src/lib/equipment/11-01/passive.css','src/styles/site.css','src/styles/title-typography.css','src/styles/equipment.css','src/layouts/Layout.astro','public/styles/theme.css','public/styles/viewer-theme.css','public/styles/technical-publication.css']:
  assert not re.search(r'--font-label\s*:',(ROOT/path).read_text()),path
 subprocess.run(['node','--input-type=module','-e','new Function("return "+process.argv[1]);',narrow_capture.READ],check=True)
good('exact-existing-futura-font-and-title-css-native-read-syntax',original_title_font)
# New compile identity is sourced from the next *actual full standard build*
# and exact actual native body receipts. The following are explicitly modeled
# controls only, including the pinned minifier's transform of approved source.
COMPILED_PREFIX="const x='doric-custody',y='Exact source hash mismatch',z='Original Doric LEDD_1 dormant source';const q={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};let renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);"
COMPILED_SEAM="const originalClear=renderer.setClearColor;renderer.setClearColor=function(...args){if(this===renderer&&args.length===2&&args[0]==='#302f2d'&&document.documentElement.dataset.theme==='dark')args[0]='#10100f';return Reflect.apply(originalClear,this,args)};"
COMPILED_TAIL="window.BTSViewer.attach(renderer);async function sourceOwner(){const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{await import(url)}finally{URL.revokeObjectURL(url)}};"
def new_locator_model(code):
 with tempfile.TemporaryDirectory()as td:
  p=pathlib.Path(td)/'_astro';p.mkdir();f=p/'source.js';f.write_text(code)
  r=subprocess.run(['node',str(HERE/'locate-source.mjs'),td,'--display'],capture_output=True,text=True)
  assert r.returncode==0,(r.stderr);loc=json.loads(r.stdout);assert loc['sha256']==hashlib.sha256(f.read_bytes()).hexdigest() and loc['bytes']==f.stat().st_size and loc['displayMatte']['renderer']==loc['receiver'];return loc
good('current-display-locator-exact-modeled-if-and-native-apply',lambda:new_locator_model(COMPILED_PREFIX+COMPILED_SEAM+COMPILED_TAIL))
def current_pinned_minifier():
 with tempfile.TemporaryDirectory()as td:
  dest=pathlib.Path(td)/'model.js';code="import {build} from 'esbuild';await build({entryPoints:['src/lib/equipment/11-01/passive-client.mjs'],bundle:true,external:['three','three/*'],format:'esm',minify:true,target:'es2020',outfile:process.argv[1]});"
  subprocess.run(['node','--input-type=module','-e',code,str(dest)],cwd=ROOT,check=True);loc=new_locator_model(dest.read_text());assert '#302f2d' in loc['displayMatte']['setter']['text'] and '#10100f' in loc['displayMatte']['setter']['text']
  origin='http://127.0.0.1:1';s=loc['solverBlob'];operand=s['importOperand'];frame={'url':origin+loc['path'],'lineNumber':operand['line']-1,'columnNumber':operand['columnStart']-1,'functionName':s['ownerFunction']['name']};row={'type':'Script','initiator':{'type':'script','stack':{'callFrames':[frame]}}};both_solver_helpers(lambda m:m.solver_import_site(row,origin,loc))
  frame['columnNumber']-=1
  for m in (c,u):
   try:m.solver_import_site(row,origin,loc)
   except AssertionError:continue
   raise AssertionError('Adjacent current modeled operand admitted')
good('current-approved-source-pinned-minifier-modeled-exact-seam-owner-operand',current_pinned_minifier)
for label,change in [
 ('old-no-matte',lambda z:COMPILED_PREFIX+COMPILED_TAIL),
 ('foreign-receiver',lambda z:z.replace('this===renderer','this===foreign')),
 ('changed-argument-count',lambda z:z.replace('args.length===2','args.length===1')),
 ('wrong-original-dark',lambda z:z.replace('#302f2d','#302f2e')),
 ('wrong-current-dark',lambda z:z.replace('#10100f','#101010')),
 ('missing-root-mode',lambda z:z.replace("&&document.documentElement.dataset.theme==='dark'",'')),
 ('wrong-root-mode',lambda z:z.replace("dataset.theme==='dark'","dataset.theme==='light'")),
 ('wrong-original-setter',lambda z:z.replace('originalClear=renderer.setClearColor','originalClear=foreign.setClearColor')),
 ('wrong-native-receiver',lambda z:z.replace('Reflect.apply(originalClear,this,args)','Reflect.apply(originalClear,foreign,args)')),
 ('wrong-native-args',lambda z:z.replace('Reflect.apply(originalClear,this,args)','Reflect.apply(originalClear,this,[])')),
 ('extra-draw',lambda z:z.replace('return Reflect.apply','renderer.render();return Reflect.apply')),
 ('renderer-rebind',lambda z:z.replace('const originalClear','renderer=foreign;const originalClear')),
 ('original-clear-rebind',lambda z:z.replace('const originalClear','let originalClear').replace(';window.BTSViewer',';originalClear=foreign;window.BTSViewer')),
 ('foreign-lexical-block',lambda z:COMPILED_PREFIX+'{'+COMPILED_SEAM+'}'+COMPILED_TAIL)
]:bad('current-display-locator-'+label,lambda change=change:new_locator_model(change(COMPILED_PREFIX+COMPILED_SEAM+COMPILED_TAIL)))
def compiled_fixture(mut=None):
 with tempfile.TemporaryDirectory()as td:
  root=pathlib.Path(td);proof=root/'compiled-proof';b=root/'browser';b.mkdir();path='/_astro/simulator.astro_astro_type_script_index_0_lang.ModelOnly.js';modulePath=proof/path[1:];modulePath.parent.mkdir(parents=True)
  module=(COMPILED_PREFIX+COMPILED_SEAM+COMPILED_TAIL).encode();modulePath.write_bytes(module);rawLoc=subprocess.check_output(['node',str(HERE/'locate-source.mjs'),str(proof),'--display']);(root/'actual-compiled-locator.json').write_bytes(rawLoc);entry=('<html><head><script type="module" src="'+path+'"></script></head></html>').encode();(proof/'entry.html').write_bytes(entry);sha=lambda x:hashlib.sha256(x).hexdigest();head='1'*40
  def save(p,x):p.write_text(json.dumps(x))
  save(root/'inventory.json',{'external':{'GITHUB_SHA':head}})
  r={'scope':'exact ordinary full standard build generated bytes retained before browser; not native response','head':head,'sourceTree':'6a1951d3bc1e2ca329b22924e300a047f2b03b5b','appSHA':'9155fb97dd66ea121c3a1c3c5cbe34b2e78a5139077c58876eb2ad6695be29d1','cssSHA':'cf373866db02a762633804a78eff47709713b52104e871a472a1b17f212bff7d','locatorSHA':sha(rawLoc),'publisherSHA':'390ef71db009f067d78d48935f5c2dbbf4b027dc3dacd00c16db50d463d22a29','lockSHA':'2538e603d9af13018f2e48653d3689fd18cdf7bb327745bb396aea00bc978f9d','module':{'path':path,'bytes':len(module),'sha256':sha(module)},'entry':{'path':u.ROUTE,'bytes':len(entry),'sha256':sha(entry)}}
  save(proof/'receipt.json',r);origin='http://127.0.0.1:1';G={};req=[];res=[];native=[]
  for i,(urlPath,raw,kind,mime)in enumerate([(u.ROUTE,entry,'document','text/html; charset=utf-8'),(path,module,'script','text/javascript; charset=utf-8')],1):
   url=origin+urlPath;headers={'content-type':mime,'content-length':str(len(raw)),'cache-control':'no-store'};G['standard-http-'+urlPath]={'path':urlPath,'requestedURL':url,'url':url,'method':'GET','status':200,'bytes':len(raw),'sha256':sha(raw),'utf8':{'contentType':mime,'bytes':len(raw),'sha256':sha(raw)},'requestHeaders':{},'headers':headers,'typed':u.typed_values({},headers,mime,len(raw))}
   n='native-bodies/'+sha(raw)+'.bin';p='published-bodies/'+sha(raw)+'.bin'
   for file in [n,p]:(b/file).parent.mkdir(exist_ok=True);(b/file).write_bytes(raw)
   req.append({'id':i,'page':'page-1','document':1,'url':url,'type':kind})
   res.append({'id':i,'page':'page-1','document':1,'url':url,'type':kind,'status':200,'sameDist':True,'bodyBytes':len(raw),'distBytes':len(raw),'bodySHA256':sha(raw),'distSHA256':sha(raw),'bodyFile':n,'distBodyFile':p,'utf8':G['standard-http-'+urlPath]['utf8']})
   native.append({'page':'page-1','document':1,'url':url,'bytes':len(raw),'sha256':sha(raw),'bodyFile':n})
  if mut:mut(root,b,proof,path,r,G,req,res,native)
  save(b/'requests.json',req);save(b/'responses.json',res);save(b/'native-cdp-body-reads.json',native)
  got=u.compiled_artifact_proof(root,b,G);assert got==(module,rawLoc) and u.join_compiled_identity(None,got)==got and u.join_compiled_identity(got,got)==got
good('modeled-complete-build-module-route-and-native-current-document-body-join',compiled_fixture)
def forged_locator(root,b,proof,path,r,G,req,res,native):
 raw=json.loads((root/'actual-compiled-locator.json').read_bytes());raw['solverBlob']['importOperand']['columnStart']+=1;data=json.dumps(raw,indent=2).encode()+b'\n';(root/'actual-compiled-locator.json').write_bytes(data);r['locatorSHA']=hashlib.sha256(data).hexdigest();(proof/'receipt.json').write_text(json.dumps(r))
def forged_route(root,b,proof,path,r,G,req,res,native):
 data=(proof/'entry.html').read_bytes().replace(b'type="module"',b'type="text/javascript"');(proof/'entry.html').write_bytes(data);r['entry'].update(bytes=len(data),sha256=hashlib.sha256(data).hexdigest());(proof/'receipt.json').write_text(json.dumps(r))
for label,mut in [
 ('forged-rederived-location',forged_locator),('wrong-route-module-type',forged_route),
 ('missing-current-pw-module',lambda root,b,p,path,r,G,req,res,native:req.pop()),
 ('missing-current-cdp-module',lambda root,b,p,path,r,G,req,res,native:native.pop()),
 ('duplicate-current-cdp-module',lambda root,b,p,path,r,G,req,res,native:native.append(dict(native[-1]))),
 ('foreign-current-cdp-doc',lambda root,b,p,path,r,G,req,res,native:native[-1].update(document=2)),
 ('native-module-body-altered',lambda root,b,p,path,r,G,req,res,native:(b/native[-1]['bodyFile']).write_bytes(b'forged')),
 ('native-entry-body-altered',lambda root,b,p,path,r,G,req,res,native:(b/native[0]['bodyFile']).write_bytes(b'forged')),
 ('forged-refetch-utf8-digest',lambda root,b,p,path,r,G,req,res,native:G['standard-http-'+path]['utf8'].update(sha256='0'*64)),
 ('forged-native-utf8-digest',lambda root,b,p,path,r,G,req,res,native:res[-1].update(utf8={'contentType':'text/javascript; charset=utf-8','bytes':res[-1]['bodyBytes'],'sha256':'0'*64})),
 ('duplicate-current-source-document',lambda root,b,p,path,r,G,req,res,native:req.append(dict(req[0]))),
 ('extra-foreign-native-module',lambda root,b,p,path,r,G,req,res,native:native.append(dict(native[-1],page='foreign'))),
 ('pre-browser-built-module-altered',lambda root,b,p,path,r,G,req,res,native:(p/path[1:]).write_bytes(b'forged')),
 ('independent-refetch-module-altered',lambda root,b,p,path,r,G,req,res,native:G['standard-http-'+path].update(sha256='0'*64)),
 ('foreign-native-module-url',lambda root,b,p,path,r,G,req,res,native:req[-1].update(url='http://127.0.0.1:2'+path)),
 ('missing-native-current-entry',lambda root,b,p,path,r,G,req,res,native:native.pop(0))
]:bad('current-compiled-proof-'+label,lambda mut=mut:compiled_fixture(mut))
bad('current-build-union-different-module-bytes',lambda:u.join_compiled_identity((b'a',b'b'),(b'z',b'b')))
bad('current-build-union-different-locator-bytes',lambda:u.join_compiled_identity((b'a',b'b'),(b'a',b'z')))
# Residual reviewer exact coherent contradictions (not actual browser inputs).
def comic_sans_coherent(x):
 x['fonts'].update(labelVar='Comic Sans MS',label='Comic Sans MS');x['tokens'][-1]['font']='Comic Sans MS'
def tiny_file_chain(x):
 for c in x['file']['chain']:c.update(clientWidth=1,scrollWidth=1)
for label,change in [
 ('coherent-self-declared-comic-sans',comic_sans_coherent),
 ('declared-same-fallback-but-source-variable-not-empty',lambda x:x['fonts'].update(labelVar='system-ui, sans-serif')),
 ('file-control-wrong-inherited-body-family',lambda x:x['tokens'][-1].update(font=x['fonts']['bodyVar'])),
 ('all-one-self-equal-chain-widths',tiny_file_chain),
 ('root-width-detached-from-viewport',lambda x:x['file']['chain'][-1].update(clientWidth=304,scrollWidth=304,offsetWidth=304)),
 ('body-scroll-detached-from-viewport',lambda x:x['file']['chain'][-2].update(scrollWidth=304)),
 ('label-rect-detached-from-file',lambda x:x['file']['chain'][0].update(rect={'x':39,'y':3168,'w':227,'h':65})),
 ('station-rect-detached-from-known-region',lambda x:next(c for c in x['file']['chain']if c['element']['id']=='doric-custody')['rect'].update(w=254)),
 ('measured-fractional-label-client-width-wrong',lambda x:x['file']['chain'][0].update(clientWidth=227,scrollWidth=227)),
 ('measured-label-offset-width-wrong',lambda x:x['file']['chain'][0].update(offsetWidth=227)),
 ('false-ancestor-border-width',lambda x:x['file']['chain'][1].update(borderLeft=.75)),
 ('forged-ancestor-rect-too-narrow',lambda x:x['file']['chain'][1]['rect'].update(w=220)),
 ('file-input-client-left-mismatch',lambda x:x['file']['inputMeasure'].update(clientLeft=0)),
 ('file-token-actual-client-width-mismatch',lambda x:x['tokens'][-1]['client'].update(width=225)),
 ('file-own-clip-actual-region-mismatch',lambda x:x['tokens'][-1]['ownClip']['rows'][0]['rect'].update(w=225)),
 ('ancestor-unmodeled-transform',lambda x:x['file']['chain'][1].update(transform='matrix(1, 0, 0, 1, 10, 0)')),
 ('ancestor-vertical-hidden-clipping',lambda x:x['file']['chain'][1].update(overflowY='hidden')),
 ('ancestor-source-tag-mismatch',lambda x:x['file']['chain'][1]['element'].update(tag='SPAN')),
 ('ancestor-token-own-chain-mismatch',lambda x:x['tokens'][-1]['opacityChain'].pop(2))
]:bad('residual-native-file-label-'+label,lambda change=change:title_file_fixture(mut=change))
for label,code in [
 ('nested-block-original-clear-rebind',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'{originalClear=foreign;}'+COMPILED_TAIL),
 ('nested-block-renderer-rebind',COMPILED_PREFIX+'{renderer=foreign;}'+COMPILED_SEAM+COMPILED_TAIL),
 ('nested-if-original-clear-rebind',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'if(flag){originalClear=foreign;}'+COMPILED_TAIL),
 ('nested-destructured-outer-renderer',COMPILED_PREFIX+'{[renderer]=[foreign];}'+COMPILED_SEAM+COMPILED_TAIL),
 ('nested-destructured-outer-clear',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'{({field:originalClear}=foreign); }'+COMPILED_TAIL),
 ('nested-for-of-outer-renderer',COMPILED_PREFIX+'for(renderer of foreign){}'+COMPILED_SEAM+COMPILED_TAIL),
 ('nested-for-in-outer-clear',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'for(originalClear in foreign){}'+COMPILED_TAIL),
 ('captured-arrow-outer-renderer',COMPILED_PREFIX+'(()=>{renderer=foreign})()'+ ';'+COMPILED_SEAM+COMPILED_TAIL),
 ('captured-arrow-outer-clear',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'(()=>{originalClear=foreign})()'+ ';'+COMPILED_TAIL),
 ('nested-outer-update',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'{originalClear++;}'+COMPILED_TAIL),
 ('nested-same-bound-native-setter-replacement',COMPILED_PREFIX+'{renderer.setClearColor=foreign;}'+COMPILED_SEAM+COMPILED_TAIL)
]:bad('residual-same-outer-binding-'+label,lambda code=code:new_locator_model(code))
for label,code in [
 ('unrelated-shadow-renderer',COMPILED_PREFIX+'{let renderer=foreign;renderer=other;}'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-shadow-clear',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'{let originalClear=foreign;originalClear=other;}'+COMPILED_TAIL),
 ('unrelated-function-parameter-shadow',COMPILED_PREFIX+'((renderer)=>{renderer=other})(foreign);'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-catch-parameter-shadow',COMPILED_PREFIX+COMPILED_SEAM.replace('const originalClear','let originalClear')+'try{}catch(originalClear){originalClear=other;}'+COMPILED_TAIL),
 ('unrelated-for-lexical-shadow',COMPILED_PREFIX+'for(let renderer of foreign){renderer=other;}'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-destructuring-shadow',COMPILED_PREFIX+'{let {renderer}=foreign;[renderer]=[other];}'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-same-named-capture-in-shadow',COMPILED_PREFIX+'{const originalClear=renderer.setClearColor;originalClear.call(renderer); }'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-same-named-renderer-setter',COMPILED_PREFIX+'{let renderer=foreign;renderer.setClearColor=other;}'+COMPILED_SEAM+COMPILED_TAIL),
 ('unrelated-class-static-var-shadow',COMPILED_PREFIX+'class Other{static{var renderer=foreign;renderer=other;}}'+COMPILED_SEAM+COMPILED_TAIL)
]:good('residual-genuine-lexical-shadow-'+label,lambda code=code:new_locator_model(code))
# Exact same-bound setter mutations, not arbitrary computed dynamic aliases.
for label,mutation in [
 ('computed-literal-assignment',"{renderer['setClearColor']=foreign;}"),
 ('computed-escaped-literal-assignment',r"{renderer['setClear\u0043olor']=foreign;}"),
 ('computed-static-template-assignment',"{renderer[`setClearColor`]=foreign;}"),
 ('dot-compound-assignment',"{renderer.setClearColor+=foreign;}"),
 ('computed-compound-assignment',"{renderer['setClearColor']??=foreign;}"),
 ('dot-postfix-update',"{renderer.setClearColor++;}"),
 ('computed-prefix-update',"{--renderer['setClearColor'];}"),
 ('dot-delete',"{delete renderer.setClearColor;}"),
 ('computed-delete',"{delete renderer['setClearColor'];}"),
 ('computed-static-template-delete',"{delete renderer[`setClearColor`];}"),
 ('destructured-array-member',"{[renderer['setClearColor']]=[foreign];}"),
 ('destructured-object-member',"{({field:renderer.setClearColor}=foreign);}"),
 ('loop-member-for-in',"{for(renderer['setClearColor'] in foreign){}}"),
 ('loop-member-for-of',"{for(renderer.setClearColor of foreign){}}"),
 ('after-seam-before-attach',"{renderer['setClearColor']=foreign;}")
]:
 code=(COMPILED_PREFIX+COMPILED_SEAM+mutation+COMPILED_TAIL) if label=='after-seam-before-attach' else (COMPILED_PREFIX+mutation+COMPILED_SEAM+COMPILED_TAIL)
 bad('setter-same-outer-'+label,lambda code=code:new_locator_model(code))
for label,mutation in [
 ('computed-literal-shadow',"{let renderer=foreign;renderer['setClearColor']=other;}"),
 ('computed-update-shadow',"{let renderer=foreign;renderer['setClearColor']++;}"),
 ('computed-delete-shadow',"{let renderer=foreign;delete renderer['setClearColor'];}"),
 ('dot-update-delete-shadow',"{let renderer=foreign;++renderer.setClearColor;delete renderer.setClearColor;}"),
 ('computed-static-template-shadow',"{let renderer=foreign;renderer[`setClearColor`]=other;}"),
 ('different-member-same-receiver',"{renderer['otherMethod']=foreign;}"),
 ('different-receiver-exact-member',"{foreign['setClearColor']=other;}"),
 ('computed-read-not-write',"{const unrelated=renderer['setClearColor'];}")
]:
 code=COMPILED_PREFIX+mutation+COMPILED_SEAM+COMPILED_TAIL
 good('setter-unrelated-or-nonwrite-'+label,lambda code=code:new_locator_model(code))
# Exact modeled actual-shaped root/document outside native event, not actual.
def outside_fixture(target='root',kind='pointerup'):
 e,a,canvas=terminal(target);assert not canvas
 e['primary']=True;e['type']=kind;e['outsideMeta']['delivery']['type']=kind
 if kind=='pointermove':e['button']=-1;e['buttons']=1
 return e,a

def outside_checks(z):
 e,a=z
 return [lambda:g.pointer(e,e['type'],'touch',a,3,False),lambda:u.pointer_event(e,e['type'],'touch',a,3,False)]

def require_both(fnlist):
 for fn in fnlist:fn()

def reject_both(fnlist):
 for fn in fnlist:
  try:fn()
  except (AssertionError,KeyError,TypeError,ValueError):continue
  raise RuntimeError('One independent proof wrongly accepted an adverse fixture')
 raise AssertionError('Both exact local proofs rejected')

def modeled_card_scroll(full=False):
 # Coordinates mirror retained actual old failure shape, but before/after
 # pair, identity and source/camera/lock are deliberately modeled.
 I=[1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]
 ids=['modeled-owner','modeled-anchor','modeled-direct','modeled-history','modeled-artwork']
 scene={'sceneUUID':'modeled-scene','owner':ids[0],'anchor':ids[1],'groups':[ids[2]],'history':ids[3],'artwork':ids[4],
 'objects':[{'uuid':i,'parent':'modeled-scene'if n==0 else ids[0],'matrix':I.copy(),'world':I.copy(),'effectiveVisible':True,'geometry':None}for n,i in enumerate(ids)]}
 cam={'uuid':'modeled-camera','type':'OrthographicCamera','world':I.copy(),'projection':I.copy(),'position':[0,0,.5],'quaternion':[0,0,0,1],'left':-.09,'right':.09,'top':.0516,'bottom':-.0516,'near':.001,'far':5,'zoom':1}
 held=[{'name':u.KEY,'mode':'exclusive','clientId':'modeled-client'}]
 y=181.109375 if full else -491.890625;sy=227 if full else 900
 base={'url':'http://127.0.0.1:1/simulations/equipment/11-01/simulator/','timeOrigin':100,'at':11,'raw':None,'writes':[],'authority':'true','phase':'ready','graphics':'true','asset':'direct','view':'card','theme':'dark','viewport':[1440,1000],'scroll':[0,sy],'root':[1425,1425,8000],'currentCanvas':True,
 'canvas':{'id':'doric-model','rect':{'x':155.5,'y':y,'w':1114,'h':638},'hostRect':{'x':154.5,'y':y-1,'w':1116,'h':640},'bitmap':[1116,640],'dpr':1,'owner':True,'connected':True},
 'camera':cam,'scene':scene,'lock':{'at':10,'held':held,'pending':[]},'page':'page-1','document':1,'hostObservedAt':21}
 after=copy.deepcopy(base);after.update(at=13,hostObservedAt=23,scroll=[0,227]);after['lock']['at']=12;after['canvas']['rect']['y']=181.109375;after['canvas']['hostRect']['y']=180.109375
 frame={'asset':'direct','view':'card','fixed':True,'grid':True,'targets':True,
 'audit':{**{k:copy.deepcopy(after[k])for k in ('page','document','url','timeOrigin','raw','writes')},'dom':{k:after[k]for k in ('authority','graphics','phase','asset','view','theme')},'observedTime':15,'hostObservedAt':25},
 'frame':{'nativeLost':False,'contextSame':True,'receiverSame':True,'data':{'canvas':copy.deepcopy(after['canvas']),'camera':copy.deepcopy(cam),**copy.deepcopy(scene)}},
 'lease':{'at':14,'held':copy.deepcopy(held),'pending':[]}}
 return {'before':base,'after':after},frame

def scroll_checks(z):
 return [lambda:g.card_scroll_proof(*z),lambda:u.card_scroll_proof(*z)]

good('outside-root-exact-modeled-terminal',lambda:require_both(outside_checks(outside_fixture())))
good('outside-root-exact-modeled-move',lambda:require_both(outside_checks(outside_fixture('root','pointermove'))))
good('outside-document-exact-modeled-move',lambda:require_both(outside_checks(outside_fixture('document','pointermove'))))
good('card-scroll-measured-offscreen-to-full-modeled',lambda:require_both(scroll_checks(modeled_card_scroll())))
good('card-scroll-no-op-full-modeled',lambda:require_both(scroll_checks(modeled_card_scroll(True))))
for label,mut in [
 ('outside-missing-native-identity',lambda e:e.pop('outsideMeta')),
 ('outside-both-target-identities',lambda e:e['outsideMeta'].update(targetIsDocument=True)),
 ('outside-root-identity-not-boolean',lambda e:e['outsideMeta'].update(targetIsRoot=1)),
 ('outside-wrong-document-phase',lambda e:e['outsideMeta']['delivery'].update(phase=2)),
 ('outside-wrong-document-currentTarget',lambda e:e['outsideMeta']['delivery'].update(currentTargetIsDocument=False)),
 ('outside-wrong-event-object',lambda e:e['outsideMeta']['delivery'].update(sameEvent=False)),
 ('outside-wrong-current-document',lambda e:e['outsideMeta']['delivery'].update(sameCurrentDocument=False)),
 ('outside-wrong-bubble-pointer-id',lambda e:e['outsideMeta']['delivery'].update(pointerId=4)),
 ('outside-wrong-bubble-eventTime',lambda e:e['outsideMeta']['delivery'].update(eventTime=8)),
 ('outside-bubble-after-observed',lambda e:e['outsideMeta']['delivery'].update(at=13)),
 ('outside-wrong-composed-path',lambda e:e['outsideMeta'].update(pathHasDocument=False)),
 ('outside-wrong-root-owner',lambda e:e.update(ownerDocument=False)),
 ('outside-missing-bubble',lambda e:e['outsideMeta'].update(delivery=None)),
 ('outside-wrong-root-target-tag',lambda e:e.update(targetTag='DIV'))
]:
 def adverse(mut=mut):
  z=outside_fixture();mut(z[0]);reject_both(outside_checks(z))
 bad(label,adverse)
for label,mut in [
 ('card-scroll-raw-changed',lambda z:z[0]['after'].update(raw='different')),
 ('card-scroll-writes-changed',lambda z:z[0]['after']['writes'].append({'raw':'different'})),
 ('card-scroll-camera-changed',lambda z:z[0]['after']['camera']['projection'].__setitem__(0,2)),
 ('card-scroll-source-owner-changed',lambda z:z[0]['after']['scene'].update(owner='modeled-direct')),
 ('card-scroll-absolute-position-changed',lambda z:z[0]['after']['scroll'].__setitem__(1,228)),
 ('card-scroll-still-offscreen',lambda z:z[0]['after'].update(canvas=copy.deepcopy(z[0]['before']['canvas']),scroll=[0,900])),
 ('card-scroll-viewport-changed',lambda z:z[0]['after']['viewport'].__setitem__(1,999)),
 ('card-scroll-foreign-document',lambda z:z[0]['after'].update(document=2)),
 ('card-scroll-frame-rect-mismatch',lambda z:z[1]['frame']['data']['canvas']['rect'].update(y=180)),
 ('card-scroll-negative-scroll',lambda z:z[0]['before']['scroll'].__setitem__(1,-1)),
 ('card-scroll-lease-changed',lambda z:z[0]['after']['lock']['held'][0].update(clientId='foreign'))
]:
 def adverse(mut=mut):
  z=modeled_card_scroll();mut(z);reject_both(scroll_checks(z))
 bad(label,adverse)
def previous_source_receipt(root,b,proof,path,r,G,req,res,native):
 r['sourceTree']='0c65abd18fd99ec17480471247a907002e017f62';(proof/'receipt.json').write_text(json.dumps(r))
def previous_css_receipt(root,b,proof,path,r,G,req,res,native):
 r['cssSHA']='1183c16e6998439dc96ca805a6f5822b079b8b3a27a9513be8781379d2710c02';(proof/'receipt.json').write_text(json.dumps(r))
bad('residual-source-receipt-previous-source-tree',lambda:compiled_fixture(previous_source_receipt))
bad('residual-source-receipt-previous-css-sha',lambda:compiled_fixture(previous_css_receipt))
# Prospective source-log gate controls; old actual logs remain immutable.
def tap_model(n=39):
 lines=['TAP version 13',*[f'ok {i} - modeled source test {i}' for i in range(1,n+1)],f'1..{n}',f'# tests {n}',f'# pass {n}','# fail 0','# cancelled 0','# skipped 0','# todo 0']
 if n==39:lines[n]='ok 39 - Doric residual punctuation legibility changes only the three measured roles'
 return '\n'.join(lines)+'\n'
tap=tap_model()
good('source-log-exact-approved-39-sequence',lambda:u.source_test_log(tap))
for label,forged in [
 ('stale-37',tap_model(37)),('prior-actual-shaped-38',tap_model(38)),
 ('missing-tests',tap.replace('# tests 39\n','')),('missing-pass',tap.replace('# pass 39\n','')),('missing-fail',tap.replace('# fail 0\n','')),
 ('duplicate-tests',tap+'# tests 39\n'),('duplicate-pass',tap+'# pass 39\n'),('duplicate-fail',tap+'# fail 0\n'),
 ('duplicate-both',tap+'# tests 39\n# pass 39\n'),('malformed-duplicate',tap+'# tests: 39\n'),
 ('fractional-tests',tap.replace('# tests 39','# tests 39.0')),('boolean-pass',tap.replace('# pass 39','# pass True')),('nonzero-fail',tap.replace('# fail 0','# fail 1')),
 ('malformed-tests',tap.replace('# tests 39','# tests: 39')),('missing-plan',tap.replace('1..39\n','')),('duplicate-plan',tap+'1..39\n'),
 ('missing-outcome',tap.replace('ok 13 - modeled source test 13\n','')),('duplicate-outcome',tap+'ok 13 - duplicate\n'),
 ('wrong-ordinal',tap.replace('ok 13 -','ok 12 -')),('leading-zero-ordinal',tap.replace('ok 13 -','ok 013 -')),
 ('malformed-outcome',tap.replace('ok 13 -','ok 13')),('failed-outcome',tap.replace('ok 13 -','not ok 13 -')),
 ('skip-outcome',tap.replace('ok 13 - modeled source test 13','ok 13 - modeled source test 13 # SKIP')),
 ('skip-summary',tap.replace('# skipped 0','# skipped 1')),('todo-summary',tap.replace('# todo 0','# todo 1')),
 ('cancelled-summary',tap.replace('# cancelled 0','# cancelled 1')),('foreign-final-source-test',tap.replace('Doric residual punctuation legibility changes only the three measured roles','unrelated test'))
]:bad('source-log-'+label,lambda forged=forged:u.source_test_log(forged))
print(json.dumps({'scope':'local typed and actual loopback QA controls only; no browser or physical claim','cases':rows}))
