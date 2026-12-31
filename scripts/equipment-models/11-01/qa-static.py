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
 a={'url':'http://127.0.0.1:1/station','timeOrigin':100,'observedTime':12};canvas=target=='canvas';e={'type':'pointerup','trusted':True,'currentWindow':True,'nativeLost':False,'pointerType':'touch','pointerId':3,'at':10,'eventTime':9,'url':a['url'],'timeOrigin':100,'primary':False,'x':33,'y':44,'target':'doric-model'if canvas else'Document','id':'doric-model'if canvas else None,'targetTag':'CANVAS'if canvas else None,'targetIsCurrentCanvas':canvas,'targetIsCanvas':canvas,'ownerDocument':canvas,'button':0,'buttons':0};return e,a,canvas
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
print(json.dumps({'scope':'local typed and actual loopback QA controls only; no browser or physical claim','cases':rows}))
