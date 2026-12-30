"""Local exact QA controls, no Playwright browser launch or product mutation."""
import importlib.util,json,pathlib,tempfile,hashlib,subprocess,threading,http.server,urllib.request,urllib.error,os,sys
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
base={'content-type':'model/gltf-binary','content-length':'821876','cache-control':'no-store'}
for m,h,f in [(c,c.strict_headers,c.array_headers),(u,u.typed_values,u.header_array)]:
 name=m.__name__;good(name+'-typed-exact',lambda:h({},base,'model/gltf-binary',821876));good(name+'-selected-array-exact',lambda:f([{'name':k,'value':v}for k,v in base.items()],base))
 for key,val in [('content-encoding','gzip'),('content-range','bytes 0-5/821876'),('location','/else'),('content-length','5'),('content-type','text/plain')]:bad(name+'-'+key,lambda:h({},dict(base,**{key:val}),'model/gltf-binary',821876))
 for key in ['range','if-none-match','if-modified-since','if-match','if-unmodified-since','if-range']:bad(name+'-'+key,lambda:h({key:'x'},base,'model/gltf-binary',821876))
 bad(name+'-duplicate-case',lambda:m.normalized({'Content-Length':'821876','content-length':'821876'}));bad(name+'-integer-header',lambda:m.normalized({'Content-Length':821876}))
 bad(name+'-raw-duplicate-array',lambda:f([{'name':k,'value':v}for k,v in base.items()]+[{'name':'Content-Length','value':'821876'}],base))
 bad(name+'-raw-mismatch-array',lambda:f([{'name':k,'value':v}for k,v in base.items()if k!='content-length']+[{'name':'Content-Length','value':'5'}],base))
 for p,(n,sha,mime)in c.SOURCES.items():
  rule=m.typed_rule if m is c else m.route_type;utf={'contentType':mime}if 'charset='in mime else None;assert rule('http://127.0.0.1:1111'+p,utf)==(mime,('fetch',))
rows.append({'name':'five exact named native MIME types','passed':True})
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
  p=pathlib.Path(d)/'_astro';p.mkdir();f=p/'source.js';fixture="const x='am-custody',y='Exact source hash mismatch',z='Original AM2100 sources';const q={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};let renderer=Reflect.construct(T.WebGLRenderer,[{canvas,context,alpha:false,antialias:true}]);window.BTSViewer.attach(renderer);async function v(){const url=URL.createObjectURL(new Blob([b.solver],{type:'text/javascript'}));let solver;try{solver=await import(url)}finally{URL.revokeObjectURL(url)}}"
  f.write_text(fixture);run=lambda:subprocess.run(['node',str(HERE/'locate-source.mjs'),d],capture_output=True,text=True)
  a=run();assert a.returncode==0 and json.loads(a.stdout)['path']=='/_astro/source.js' and json.loads(a.stdout)['receiver']=='renderer';f.write_text(fixture.replace('alpha:false','alpha:!1').replace('antialias:true','antialias:!0'));assert run().returncode==0
  for change in [fixture.replace('cb,0','cb,1'),fixture+"const other={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};",fixture.replace('attach(renderer)','attach(foreign)'),fixture.replace('alpha:false','alpha:true'),fixture+'window.BTSViewer.constructorFor(T.WebGLRenderer);',fixture.replace('URL.revokeObjectURL(url)','URL.revokeObjectURL(foreign)'),fixture.replace('text/javascript','text/plain')]:
   f.write_text(change);assert run().returncode!=0
good('exact timer locator static fixture and wrong duplicate/delay reject',locator)
# Static producer/consumer declarations and original source pin namespace.
assert c.CASES==u.CASES and c.SOURCES==u.SOURCES and c.SOURCE_IMAGES==u.SOURCE_IMAGES and c.SOURCE_IMAGE_COUNTS==u.SOURCE_IMAGE_COUNTS
for name in c.CASES:assert callable(getattr(c.QA,name,None))and u.REQUIRED[name]
rows.append({'name':'all eleven defined native producers and independent named consumers','passed':True})
import copy,re
from PIL import Image

def text_shape():
 nodes=[];tokens=[]
 for i,(tag,id,text) in enumerate(narrow_capture.source_nodes()):
  e={'path':'HTML:-1/BODY:1/ARTICLE:0/'+tag+':'+str(i),'tag':tag,'id':id};spans=[];xx=0;yy=i*20
  for w in re.finditer(r'\S+',text):
   k=e['path']+'#0:'+str(w.start())+':0';spans.append({'text':w[0],'start':w.start(),'end':w.end(),'keys':[k]});tokens.append({'key':k,'element':e,'text':w[0],'nodeIndex':0,'wordStart':w.start(),'kind':'text','absolute':{'x':xx,'y':yy,'w':10,'h':12}});xx+=12
  nodes.append({'element':e,'nodeIndex':0,'text':text,'spans':spans,'lines':[{'x':0,'y':yy,'w':xx,'h':12}]})
 for i,(tag,id,text)in enumerate(narrow_capture.source_controls()):
  e={'path':'HTML:-1/BODY:1/ARTICLE:0/'+tag+':'+str(i+100),'tag':tag,'id':id};tokens.append({'key':'control:'+e['path'],'element':e,'kind':'control','text':text,'nodeIndex':None,'wordStart':None,'absolute':{'x':0,'y':2000+i*20,'w':10,'h':12},'probes':[1,2,3],'selected':'R-TEAL / circle'if id=='am-token'else'Circle'if id=='am-slot'else None})
 return {'tokens':tokens,'nodes':nodes,'section':{'rootPath':'HTML:-1/BODY:1/ARTICLE:0'}}
def assertlen(x):assert len(x)==504
good('exact original source text roster all 69 authored/current dry spans',lambda:assertlen(narrow_capture.actual_roster(text_shape())))
def corrupt_text(f):x=text_shape();f(x);narrow_capture.actual_roster(x)
bad('empty self-declared native text',lambda:corrupt_text(lambda x:(x.update(tokens=[]),x.update(nodes=[]))))
bad('wrong exact source text',lambda:corrupt_text(lambda x:x['nodes'][0].update(text='foreign')))
bad('missing nonspace original node',lambda:corrupt_text(lambda x:x['nodes'].pop()))
bad('foreign span token',lambda:corrupt_text(lambda x:x['tokens'][0].update(text='foreign')))

def pointer_shape(kind='pointerdown',modality='touch',doc=False):
 a={'page':'page-1','document':1,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'observedTime':2.,'hostObservedAt':10.,'events':[]};e={'type':kind,'id':None if doc else'am-model','target':'Document'if doc else'am-model','targetIsCanvas':not doc,'targetIsCurrentCanvas':not doc,'nativeLost':False,'trusted':True,'primary':True,'currentWindow':True,'pointerType':modality,'pointerId':3,'targetTag':None if doc else'CANVAS','ownerDocument':not doc,'url':a['url'],'timeOrigin':a['timeOrigin'],'button':0,'buttons':0 if kind=='pointerup'else 1,'at':1,'eventTime':.5,'x':-8 if doc else 300,'y':225};return a,e
for target in [False,True]:
 a,e=pointer_shape('pointerup',doc=target);good('exact modeled native terminal '+('Document'if target else'canvas'),lambda a=a,e=e,target=target:(g.pointer(e,'pointerup','touch',a,3,not target),u.pointer_event(e,'pointerup','touch',a,3,not target)))
for k,v in [('pointerId',True),('button',False),('buttons',False),('at',-1),('nativeLost',True),('nativeLost',None),('target','Document'),('targetTag','BUTTON'),('timeOrigin',999999),('ownerDocument',False),('primary',1)]:
 def wrong(f,k=k,v=v):a,e=pointer_shape();e[k]=v;f(e,'pointerdown','touch',a)
 for f in [g.pointer,u.pointer_event]:bad('typed actual-shaped owner '+f.__module__+' '+k+' '+str(v),lambda f=f:wrong(f))

def action_shape(act='place',value=None):
 tag='SELECT'if act in ['token','slot']else'BUTTON';raw=json.dumps({'events':[{'action':act,'value':value}]});e={'type':'change'if tag=='SELECT'else'click','id':'am-'+act,'target':'am-'+act,'action':act,'targetIsOriginalAction':True,'trusted':True,'targetTag':tag,'ownerDocument':True,'currentWindow':True,'nativeLost':False,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'at':1,'value':value};return {'raw':raw,'events':[e],'url':e['url'],'timeOrigin':e['timeOrigin'],'writes':[{'at':2}]}
for act,v in [('place',None),('token','square'),('slot','square'),('seal',None)]:
 a=action_shape(act,v);good('exact modeled source action '+act,lambda a=a,act=act,v=v:(c.QA.actual_action_receipt(a['events'][0],act),u.action_event(a,act,v)))
 for k,x in [('target','Document'),('nativeLost',True),('targetIsOriginalAction',False)]:
  def wrong(act=act,v=v,k=k,x=x):a=action_shape(act,v);a['events'][0][k]=x;assert c.QA.actual_action_receipt(a['events'][0],act) is False;u.action_event(a,act,v)
  bad('native original action contradiction '+act+' '+k,wrong)

def pagehide(target):
 a={'raw':'modeled','url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.};e={'target':target,'targetTag':None,'trusted':True,'ownerDocument':False,'currentWindow':True,'url':a['url'],'timeOrigin':a['timeOrigin'],'raw':a['raw'],'writes':0,'at':1};return {'before':[e],'after':[dict(e,at=2)]},a
for target in ['Document','Window']:
 r,a=pagehide(target);good('modeled exact pagehide '+target,lambda r=r,a=a:(c.QA.actual_pagehide_pair(r,a),u.pagehide_pair(r,a['raw'],a)))
for k,x in [('timeOrigin',999999),('ownerDocument',True),('trusted',False),('target','am-model')]:
 def wrong(k=k,x=x):r,a=pagehide('Document');r['after'][0][k]=x;u.pagehide_pair(r,a['raw'],a)
 bad('forged departing native pagehide '+k,wrong)

def assertbool(x):assert x is True
def projection_shape():
 a={'camera':{'projection':[1]*16,'zoom':1},'bitmap':[600,450]};b=copy.deepcopy(a);return a,b
for f in [g.projection_equal,u.projection_equal]:
 a,b=projection_shape();good('exact projection witness '+f.__module__,lambda a=a,b=b,f=f:assertbool(f(a,b)))
 for key,val in [('zoom',1.0513826160848416),('projection',[1]*15+[2])]:
  a,b=projection_shape();b['camera'][key]=val;good('different projection witness '+f.__module__+' '+key,lambda a=a,b=b,f=f:assertbool(not f(a,b)))

def native_extra_controls(mutator=None):
 t=timed();t['response']['response'].update(status=200);t['response']['hasExtraInfo']=True;t['start']['loaderId']='L';t['start']['frameId']='F';t['start']['documentURL']='http://127.0.0.1:1/';t['start']['type']='Fetch';t['response'].update(loaderId='L',frameId='F',type='Fetch');ex={'request':[{'event':{'requestId':'x','headers':{}},'document':1,'at':9}],'response':[{'event':{'requestId':'x','headers':base,'statusCode':200},'document':1,'at':12}]};binding={'page':'page-1','document':1,'loaderId':'L','frameId':'F','url':t['start']['documentURL']};q=object.__new__(c.QA);q.nativeExtra={'page-1':{'x':ex}};allx={'page-1':{'x':ex}};primary=c.strict_headers({},base,'model/gltf-binary',821876)
 if mutator:mutator(t,ex,binding)
 q.extra_proof(t,'model/gltf-binary',821876,primary);u.extra_proof(t,allx,'model/gltf-binary',821876,primary);q.native_owner(t,binding);u.native_current(t,binding)
good('modeled exact native current frame loader and typed ExtraInfo',native_extra_controls)
for name,mutator in [('wrong-extra-status',lambda t,e,b:e['response'][0]['event'].update(statusCode=206)),('extra-Range',lambda t,e,b:e['request'][0]['event']['headers'].update(Range='bytes=1-5')),('duplicate-extra-response',lambda t,e,b:e['response'].append(dict(e['response'][0]))),('wrong-extra-document',lambda t,e,b:e['response'][0].update(document=2)),('wrong-response-loader',lambda t,e,b:t['response'].update(loaderId='foreign')),('wrong-document-url',lambda t,e,b:t['start'].update(documentURL='http://127.0.0.1:1/other'))]:bad(name,lambda mutator=mutator:native_extra_controls(mutator))
for name,mutator in [('duplicate-response',lambda t:t['events'].insert(2,dict(t['events'][1]))),('duplicate-finished',lambda t:t['events'].append(dict(t['events'][-1]))),('cache-native-event',lambda t:t['events'].append(dict(t['events'][-1],kind='cache'))),('wrong-native-document',lambda t:t['events'][1].update(document=2))]:
 for f in [c.QA.native_lifecycle,lambda t:u.event_lifecycle(t,['start','response','finished'])]:
  def wrong(f=f,mutator=mutator):t=timed();mutator(t);f(t)
  bad(name+'-'+getattr(f,'__module__','capture'),wrong)
def forbidden_http():
 with tempfile.TemporaryDirectory()as td:
  root=pathlib.Path(td);f=root/c.MODEL[1:];f.parent.mkdir(parents=True);raw=(ROOT/'public'/c.MODEL[1:]).read_bytes();f.write_bytes(raw)
  class RefusalHandler(c.Handler):
   def log_message(self,fmt,*args):print('HTTP refusal static',fmt%args,file=sys.stderr,flush=True)
  server=http.server.ThreadingHTTPServer(('127.0.0.1',0),lambda *a,**k:RefusalHandler(*a,directory=str(root),utf8_manifest={},**k));server.model=c.ModelFixture(root,'integrity');server.favicon_receipts=[];server.favicon_lock=threading.Lock();server.favicon_active=0;threading.Thread(target=server.serve_forever,daemon=True).start();url='http://127.0.0.1:'+str(server.server_port)+c.MODEL
  try:
   for request,code in [(urllib.request.Request(url,method='HEAD'),405),(urllib.request.Request(url+'?other=1'),400),(urllib.request.Request(url,headers={'Range':'bytes=1-4'}),400),(urllib.request.Request(url,headers={'If-None-Match':'foreign'}),400)]:
    try:urllib.request.urlopen(request)
    except urllib.error.HTTPError as e:assert e.code==code
    else:raise AssertionError('forbidden native route served')
   server.model.idle();assert f.read_bytes()==raw and len(server.model.rows)==3 and all(x['accepted']is False for x in server.model.rows)
  finally:server.shutdown()
good('genuine local forbidden source HEAD/query/range/conditional no exact donor change',forbidden_http)
def pixel_test(speck):
 with tempfile.TemporaryDirectory()as td:
  p=pathlib.Path(td);im=Image.new('RGB',(32,32),(180,180,180));points=[{'x':x+.5,'y':15.5,'hit':{'asset':'direct','index':89,'uuid':'modeled-source'}}for x in [12,15,18]]
  for v in points:im.putpixel((int(v['x']),0 if speck else int(v['y'])),(70,70,70))
  file=p/'viewport.png';im.save(file);crop=p/'crop.png';im.crop((2,2,30,30)).save(crop);viewport={'width':32,'height':32,'client':32,'dpr':1,'scrollX':0,'scrollY':0};box={'x':2.,'y':2.,'width':28.,'height':28.};shot={'selector':'#am-model','path':'crop.png','sha256':u.SHA(crop.read_bytes()),'size':[28,28],'viewportPath':'viewport.png','viewportSHA':u.SHA(file.read_bytes()),'viewport':viewport,'afterViewport':viewport,'box':box,'postBox':box,'clip':[2,2,30,30]};q=type('Q',(),{'out':p})();pixels=g.pixel_receipt(q,shot,points);u.pixel_proof(p,shot,pixels,{'rect':{'x':2.,'y':2.,'w':28.,'h':28.},'support':points})
good('independent exact modeled spatial original-source pixels',lambda:pixel_test(False));bad('unrelated global dark speck cannot prove original source region',lambda:pixel_test(True))
# Exact previously accepted contradictory native phases and terminal metadata.
def phase_shape():
 a,e=pointer_shape('pointerup');a['observedTime']=3.;a['hostObservedAt']=11.;b=copy.deepcopy(a);b['observedTime']=4.;b['hostObservedAt']=12.;e['at']=3.5;e['eventTime']=3.4;b['events']=[e];return a,b,e
for f in [g.event_rows,u.event_rows]:
 good('exact native observation phase '+f.__module__,lambda f=f:f(*phase_shape()[:2]))
 for name,val in [('future-event',9999999.),('negative-event',-100.),('bool-event',True)]:
  def wrong(f=f,val=val):a,b,e=phase_shape();e['at']=val;f(a,b)
  bad(name+' '+f.__module__,wrong)
 def badhost(f=f):a,b,e=phase_shape();b['hostObservedAt']=9.;f(a,b)
 bad('host phase reverse '+f.__module__,badhost)
for f in [g.terminal_rows,u.terminal_rows]:
 def terminal(f=f,badrow=False):
  a,b,e=phase_shape();e['pointerId']=3;e['primary']=True;other=dict(e,pointerId=4,primary=False,x=335,y=250)
  if badrow:other.update(target='FOREIGN',targetTag='DIV',pointerType='mouse',primary=True,nativeLost=True,at=-100.)
  f([e,other],b,3,4,300,225,[335,250])
 good('typed two-source terminal '+f.__module__,terminal)
 bad('foreign future contradictory secondary terminal '+f.__module__,lambda f=f:terminal(f,True))
def all_alias():
 x=text_shape()
 for n in x['nodes']:n['lines']=[{'x':0,'y':0,'w':10,'h':12}]
 for t in x['tokens']:t['absolute']={'x':0,'y':0,'w':10,'h':12}
 narrow_capture.actual_roster(x)
bad('all 504 modeled exact words controls reuse one rectangle',all_alias)
def subpixel_alias():
 x=text_shape();x['tokens'][1]['absolute']=dict(x['tokens'][0]['absolute'],x=.01,w=9.98);narrow_capture.actual_roster(x)
bad('subpixel alias maps same exact native raster region',subpixel_alias)
bad('original text node wrong original source tag identity',lambda:corrupt_text(lambda x:x['nodes'][0]['element'].update(tag='DIV')))
def reversed_line():
 x=text_shape();a,b=x['tokens'][0],x['tokens'][1];a['absolute'],b['absolute']=b['absolute'],a['absolute'];narrow_capture.actual_roster(x)
bad('original native word offsets geometrically reversed on same line',reversed_line)
def distinct_test(alias=False):
 row={'kind':'text','element':{'path':'HTML:-1/BODY:1/ARTICLE:0/P:0'},'absolute':{'x':0,'y':0,'w':3,'h':2},'rect':{'x':0,'y':0,'w':3,'h':2}};q={'a':{'row':row,'box':[0,0,3,2],'glyph':{'nearPositions':[0,1]}},'b':{'row':row,'box':[0,0,3,2],'glyph':{'nearPositions':[0,1]if alias else[1,2,3]}}};
 for v in q.values():v['inkOwners']=[{'index':i,'x':i%3+.5,'y':i//3+.5,'owner':row['element']['path'],'owned':True}for i in v['glyph']['nearPositions']]
 z=narrow_capture.distinct_ink(q);assert len({tuple(v)for a in z.values()for v in a})==4;u.verify_distinct_ink(q,z)
good('genuine adjacent support shares some pixels but has two each',distinct_test);bad('identical two actual qualifying pixels reused across text',lambda:distinct_test(True))
def dimensions(reshape=False,other=False):
 with tempfile.TemporaryDirectory()as td:
  root=pathlib.Path(td);full=root/'viewport.png';crop=root/'crop.png';im=Image.new('RGB',(8,8));im.putdata([(i,i,i)for i in range(64)]);im.save(full)
  out=Image.new('RGB',(16,4)if reshape else (8,8));out.putdata(list(im.getdata()));out.save(crop,format='BMP' if other else'PNG')
  v={'width':8,'height':8,'client':8,'dpr':1,'scrollX':0};b={'x':0,'y':0,'width':8,'height':8};z={'selector':'#am-model','path':'crop.png','sha256':u.SHA(crop.read_bytes()),'size':list(out.size),'viewportPath':'viewport.png','viewportSHA':u.SHA(full.read_bytes()),'viewport':v,'afterViewport':v,'box':b,'postBox':b,'clip':[0,0,8,8]};u.image_replay(root,z)
good('true native encoded PNG exact derived clip dimensions',dimensions)
bad('same flattened pixels but reshaped native PNG16x4 not8x8',lambda:dimensions(True));bad('same native pixels wrong encoded format BMP',lambda:dimensions(False,True))
def blob_local(f,mutate=None):
 origin='http://127.0.0.1:1234';url='blob:'+origin+'/fixture';doc={'url':origin+u.ROUTE,'timeOrigin':1000.,'observedTime':7.};locator={'path':'/_astro/source.js','solverBlob':{'create':{'line':1,'columnStart':5,'columnEnd':40},'revoke':{'line':1,'columnStart':80,'columnEnd':110}}};x={'url':url,'origin':origin,'documentURL':doc['url'],'timeOrigin':1000.,'at':1.,'returnedAt':2.,'hashAt':3.,'revokedAt':5.,'receiverSame':True,'argumentIsBlob':True,'arity':1,'returnedURL':url,'stack':'Error\n at '+origin+locator['path']+':1:8','revoke':{'at':4.,'returnedAt':5.,'receiverSame':True,'returnedUndefined':True,'arity':1,'argument':url,'documentURL':doc['url'],'timeOrigin':1000.,'stack':'Error\n at '+origin+locator['path']+':1:90'}}
 if mutate:mutate(x)
 f(x,doc,locator)
for f in [c.QA.solver_blob_local,u.solver_blob_local]:
 good('exact current native Blob source callsite fixture '+f.__module__,lambda f=f:blob_local(f))
 for key,value in [('at',False),('revokedAt',True),('stack','foreign'),('timeOrigin',999999),('documentURL','http://foreign/'),('receiverSame',False),('arity',True)]:
  bad('native Blob contradiction '+f.__module__+' '+key,lambda f=f,key=key,value=value:blob_local(f,lambda x:x.update({key:value})))
 for key,value in [('stack','foreign'),('argument','blob:foreign'),('at',False),('receiverSame',False),('returnedUndefined',False)]:
  bad('native revoke contradiction '+f.__module__+' '+key,lambda f=f,key=key,value=value:blob_local(f,lambda x:x['revoke'].update({key:value})))
def independent_ink_forgery(which):
 owner='HTML:-1/BODY:1/ARTICLE:0/P:0';row={'kind':'text','element':{'path':owner},'absolute':{'x':0,'y':0,'w':3,'h':2},'rect':{'x':0,'y':0,'w':3,'h':2}}
 q={k:{'row':row,'box':[0,0,3,2],'glyph':{'nearPositions':idx},'inkOwners':[{'index':i,'x':i%3+.5,'y':i//3+.5,'owner':owner,'owned':True}for i in idx]}for k,idx in [('a',[0,1,2]),('b',[1,2,3])]}
 ink={'a':[[0,0],[1,0]],'b':[[2,0],[0,1]]}
 if which=='reuse':ink['b']=[[1,0],[0,1]]
 if which=='foreign':q['b']['inkOwners'][1]['owner']='FOREIGN'
 if which=='outside':ink['b']=[[2,0],[9,9]]
 u.verify_distinct_ink(q,ink)
good('independent exact native owned unique ink fixture',lambda:independent_ink_forgery('valid'))
for kind in ['reuse','foreign','outside']:bad('independent ink contradiction '+kind,lambda kind=kind:independent_ink_forgery(kind))
def native_wrapper():
 source=(HERE/'qa-runtime.js').read_text();lines=source[source.index(' URL.createObjectURL=function'):source.index(' File.prototype.arrayBuffer=')]
 code="""const calls=[],token={};const q={blobs:[],blobTasks:[]},location={origin:'http://local',href:'http://local/simulator/'};const nativeHex=async()=> 'test';const blobRead=Blob.prototype.arrayBuffer;const receiver={};const URL={};const create=function(...a){calls.push([this,a]);if(a[1]===token)throw token;return 'blob:http://local/real'};const revoke=function(...a){calls.push([this,a]);if(a[1]===token)throw token;return undefined};
 """+lines+"""
 const blob=new Blob(['x'],{type:'text/javascript'});const url=URL.createObjectURL(blob);if(url!=='blob:http://local/real')throw Error('return');URL.revokeObjectURL(url);await Promise.all(q.blobTasks);if(q.blobs.length!==1||q.blobs[0].receiverSame!==true||q.blobs[0].arity!==1||q.blobs[0].revoke.returnedUndefined!==true||calls[0][0]!==URL||calls[0][1][0]!==blob||calls[1][0]!==URL||calls[1][1][0]!==url)throw Error('identity');
 for(const f of [URL.createObjectURL,URL.revokeObjectURL]){try{Reflect.apply(f,receiver,[blob,token]);throw Error('native throw lost')}catch(e){if(e!==token)throw e}}if(q.blobs.length!==1||calls[2][0]!==receiver||calls[3][0]!==receiver||calls[2][1][1]!==token||calls[3][1][1]!==token)throw Error('native receiver or args changed');"""
 z=subprocess.run(['node','--input-type=module','-e',code],capture_output=True,text=True);assert z.returncode==0,z.stderr
good('extracted Blob observer preserves native receiver args return and throw',native_wrapper)
# Exact enclosing four-touch consumer replay, using a deliberately modeled
# geometry-receipt adapter only. This is not a fake native geometry/browser pass.
def stationary_touch_fixture(which='valid'):
 import ast,inspect
 src=ast.parse(inspect.getsource(u.pointer));f=src.body[0];assert isinstance(f.body[0],ast.Assert)and isinstance(f.body[1],ast.For)and len(f.body[1].iter.elts)==4
 f.body=f.body[:2]+[ast.Return(value=ast.Constant(True))];tree=ast.fix_missing_locations(ast.Module(body=[f],type_ignores=[]))
 origin='http://127.0.0.1:1234';url=origin+u.ROUTE;x,y=300,225
 orig={'asset':'direct','index':89,'uuid':'original-round','mesh':'original-89','name':'round','action':'token','value':'round'}
 different=dict(orig,index=90,uuid='original-square',mesh='original-90',name='square',value='square')
 lock={'name':u.KEY,'mode':'exclusive','clientId':'native-shaped-owner'}
 def event(kind,pid,primary,xy,at):
  return {'type':kind,'id':'am-model','target':'am-model','targetTag':'CANVAS','targetIsCanvas':True,'targetIsCurrentCanvas':True,'ownerDocument':True,'currentWindow':True,'nativeLost':False,'trusted':True,'pointerType':'touch','pointerId':pid,'primary':primary,'x':xy[0],'y':xy[1],'button':0 if kind!='pointermove'else -1,'buttons':0 if kind=='pointerup'else 1,'at':at,'eventTime':at,'url':url,'timeOrigin':1000.}
 def audit(t,events,raw=None,writes=None):return {'page':'page-1','document':1,'url':url,'timeOrigin':1000.,'observedTime':t,'hostObservedAt':100+t,'events':copy.deepcopy(events),'raw':raw,'writes':[]if writes is None else writes,'reads':7}
 def frame(a,ordinal,zoom=1,point=(x,y),hit=orig,replayPoint=None):
  ray=point if replayPoint is None else replayPoint
  return {'audit':a,'row':{'points':[list(point)],'frame':{'ordinal':ordinal,'drawAfter':ordinal,'data':{'modeled':ordinal}}},'geom':{'camera':{'zoom':zoom,'projection':[zoom]*16},'bitmap':[600,450],'hits':[{'x':ray[0],'y':ray[1],'hit':copy.deepcopy(hit)}]}}
 def owner(a,r,capture=True):
  data=r['row']['frame'];return {'id':3,'x':x,'y':y,'canvasID':'am-model','sameCanvas':True,'ownerDocument':True,'connected':True,'pointOwned':True,'canvasCount':1,'nativeLost':False,'dpr':1,'at':a['observedTime']+.1,'hostObservedAt':a['hostObservedAt']+.1,'capture':capture,'url':url,'timeOrigin':1000.,'held':[lock],'pending':[],'geometry':dict(data,at=a['observedTime']+.05)}
 G={}
 for name,second,pinch,aba in [('native-single-touch-original-source',False,False,False),('native-compatible-second-touch-no-projection',True,False,False),('native-pinch-retired-no-write',True,True,False),('native-exact-projection-ABA-retired',True,True,True)]:
  ev=[];a=audit(1,ev);initial=frame(a,1);steps=[];t=2;ordinal=1;zoom=1;secondary=(x+35,y+25)
  phases=[('primary','pointerdown',3,True,(x,y))]+([('secondary','pointerdown',4,False,secondary)]if second else[])+([('pinch','pointermove',4,False,(x+37,y+26))]if pinch else[])+([('restored-projection','pointermove',4,False,(x+35,y+25))]if aba else[])
  for stage,kind,pid,primary,xy in phases:
   if stage=='pinch':ordinal+=1;zoom=1.05;secondary=xy
   elif stage=='restored-projection':ordinal+=1;zoom=1;secondary=xy
   e=event(kind,pid,primary,xy,t);ev.append(e);after=audit(t+.5,ev);r=frame(after,ordinal,zoom)
   if which=='held-point' and stage=='primary':r['row']['points']=[[301,225]];r['geom']['hits'][0].update(x=301,y=225)
   if which=='held-ray' and stage=='primary':r['geom']['hits'][0]['x']=301
   if which=='extra-held' and stage=='primary':r['row']['points'].append([301,225]);r['geom']['hits'].append({'x':301,'y':225,'hit':orig})
   steps.append({'stage':stage,'audit':after,'frame':r,'event':e,'owner':owner(after,r)});t+=1
  ups=[event('pointerup',3,True,(x,y),t)]+([event('pointerup',4,False,secondary,t+.1)]if second else[]);ev.extend(ups)
  raw=None if pinch else json.dumps({'events':[{'action':'token','value':'round'}]});terminal=audit(t+.5,ev,raw,[]if pinch else[{'modeled':1}]);tr=frame(terminal,ordinal,zoom)
  if which=='terminal-point':tr['row']['points']=[[900,600]];tr['geom']['hits'][0].update(x=900,y=600)
  if which=='terminal-hit':tr['geom']['hits'][0]['hit']=different
  if which=='terminal-ray':tr['geom']['hits'][0]['x']=301
  if which=='terminal-missing':tr['geom']['hits'][0]['hit']=None
  G[name]={'before':a,'initial':initial,'steps':steps,'terminal':terminal,'terminalFrame':tr,'terminalOwner':owner(terminal,tr,False),'terminalEvents':ups,'source':orig}
 def replay(_b,r,a):assert r['audit']==a;return r['row'],r['geom']
 env=dict(u.__dict__,read=lambda p: {'maxTouchPoints':5,'dpr':1},replay_geometry=replay);exec(compile(tree,'<modeled exact enclosing original four-touch consumer>','exec'),env);assert env['pointer'](pathlib.Path('.'),G) is True
good('exact four-touch primary stationary source join modeled valid',stationary_touch_fixture)
for kind in ['held-point','held-ray','extra-held','terminal-point','terminal-hit','terminal-ray','terminal-missing']:bad('exact four-touch primary source contradiction '+kind,lambda kind=kind:stationary_touch_fixture(kind))
def capture_primary_fixture(which='valid'):
 orig={'asset':'direct','index':89,'uuid':'round','mesh':'mesh89','name':'round','action':'token','value':'round'};p=[(300,225)];r={'hits':[{'x':300,'y':225,'hit':orig}]}
 if which=='held-point':p=[(301,225)]
 if which=='ray':r['hits'][0]['x']=301
 if which=='terminal-hit':r['hits'][0]['hit']=dict(orig,index=90,uuid='square',mesh='mesh90',value='square')
 if which=='missing':r['hits'][0]['hit']=None
 g.primary_source(p,r,300,225,orig)
good('capture existing original primary point and terminal ray modeled valid',capture_primary_fixture)
for kind in ['held-point','ray','terminal-hit','missing']:bad('capture primary source contradiction '+kind,lambda kind=kind:capture_primary_fixture(kind))
print(json.dumps({'scope':'local typed and actual loopback QA controls only; no browser or physical claim','cases':rows}))
