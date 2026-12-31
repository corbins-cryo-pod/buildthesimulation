"""Local exact QA controls, no Playwright browser launch or product mutation."""
import importlib.util,json,pathlib,tempfile,hashlib,subprocess,threading,http.server,urllib.request,urllib.error,os,sys,math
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
 a={'page':'page-1','document':1,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'observedTime':2.,'hostObservedAt':10.,'events':[]};e={'type':kind,'id':None if doc else'am-model','target':'Document'if doc else'am-model','targetIsCanvas':not doc,'targetIsCurrentCanvas':not doc,'targetIsCurrentDocument':doc,'targetIsCurrentRoot':False,'targetConnected':True,'nativeLost':False,'trusted':True,'primary':True,'currentWindow':True,'pointerType':modality,'pointerId':3,'targetTag':None if doc else'CANVAS','ownerDocument':not doc,'url':a['url'],'timeOrigin':a['timeOrigin'],'button':0,'buttons':0 if kind=='pointerup'else 1,'at':1,'eventTime':.5,'x':-8 if doc else 300,'y':225};return a,e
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
  file=p/'viewport.png';im.save(file);crop=p/'crop.png';im.crop((2,2,30,30)).save(crop);viewport={'width':32,'height':32,'client':32,'dpr':1,'scrollX':0,'scrollY':0};box={'x':2.,'y':2.,'width':28.,'height':28.};shot={'selector':'#am-model','path':'crop.png','sha256':u.SHA(crop.read_bytes()),'size':[28,28],'viewportPath':'viewport.png','viewportSHA':u.SHA(file.read_bytes()),'viewport':viewport,'afterViewport':viewport,'box':box,'postBox':box,'clip':[2,2,30,30],'initialBox':box,'initialViewport':viewport,'alignment':None,'alignmentPath':None,'alignmentOwner':None};q=type('Q',(),{'out':p})();pixels=g.pixel_receipt(q,shot,points);u.pixel_proof(p,shot,pixels,{'rect':{'x':2.,'y':2.,'w':28.,'h':28.},'support':points})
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
  v={'width':8,'height':8,'client':8,'dpr':1,'scrollX':0};b={'x':0,'y':0,'width':8,'height':8};z={'selector':'#am-model','path':'crop.png','sha256':u.SHA(crop.read_bytes()),'size':list(out.size),'viewportPath':'viewport.png','viewportSHA':u.SHA(full.read_bytes()),'viewport':v,'afterViewport':v,'box':b,'postBox':b,'clip':[0,0,8,8],'initialBox':b,'initialViewport':v,'alignment':None,'alignmentPath':None,'alignmentOwner':None};u.image_replay(root,z)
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
# Four exact first-actual stopping conditions; all below are local modeled
# receipt controls or exact original file bytes, not a second native browser run.
def original_source_fixture():
 for path in [c.MODEL,'/simulations/crystal-palace/working-models/10-15.glb.gz']:
  raw=(ROOT/'public'/path[1:]).read_bytes();assert u.exact_original_source_glb(path,raw)=={}
good('exact original direct and historical native-shaped source pins absent images textures',original_source_fixture)
def original_source_adverse(kind):
 import gzip,struct
 path=c.MODEL;raw=(ROOT/'public'/path[1:]).read_bytes();g=json.loads(raw[20:20+struct.unpack_from('<I',raw,12)[0]])
 if kind=='image-field':g['images']=[]
 if kind=='texture-field':g['textures']=[]
 if kind=='nested-material-tex':g['materials'][0]['pbrMetallicRoughness']['baseColorTexture']={'index':0}
 if kind=='other-material-tex':g['materials'][0]['extensions']={'KHR_materials_clearcoat':{'clearcoatTexture':{'index':0}}}
 if kind=='wrong-count':g['materials'].pop()
 u.exact_empty_source_materials(path,g)
for k in ['image-field','texture-field','nested-material-tex','other-material-tex','wrong-count']:bad('exact no authored source image roster contradiction '+k,lambda k=k:original_source_adverse(k))
def historic_decoded():
 import gzip
 path='/simulations/crystal-palace/working-models/10-15.glb.gz';raw=(ROOT/'public'/path[1:]).read_bytes();decoded=gzip.decompress(raw);assert len(decoded)==2046728 and u.SHA(decoded)=='b6057b8a872576dde7826cc075551e8a71255279e83d1bf84b2a61495ef3a3dc'and u.SHA(decoded)!='68c0544b3eda00930b022f26eba4d1f4523190c677072806ac0b80f866c0236b';assert u.exact_original_source_glb(path,raw)=={}
good('exact preserved gzip and corrected historical decoded original SHA',historic_decoded)
bad('same length historical compressed source tamper strict refusal',lambda:u.exact_original_source_glb('/simulations/crystal-palace/working-models/10-15.glb.gz',(ROOT/'public/simulations/crystal-palace/working-models/10-15.glb.gz').read_bytes()[:-1]+b'X'))

def outside_receipt(root=True,mutate=None):
 a,e=pointer_shape('pointerdown');url=a['url'];time=1000.;id=9
 def event(kind,xy,t,where='canvas'):
  _,v=pointer_shape(kind,doc=where=='document');v.update(pointerId=id,x=xy[0],y=xy[1],at=t,eventTime=t-.1,primary=True,button=-1 if kind=='pointermove'else 0,buttons=0 if kind=='pointerup'else 1,action=None,asset=None,view=None,targetIsOriginalAction=False,targetIsOriginalAsset=False)
  if kind in ['gotpointercapture','lostpointercapture']:v['captureMeta']={k:True for k in ['eventIsPointer','targetIsCanvas','sameCurrentCanvas','sameProbeCanvas','ownerDocument','connected']}
  if where=='root':v.update(id='',target='',targetTag='HTML',ownerDocument=True,targetIsCanvas=False,targetIsCurrentCanvas=False,targetIsCurrentDocument=False,targetIsCurrentRoot=True,targetConnected=True)
  return v
 def audit(t,rows):return {'page':'page-1','document':1,'url':url,'timeOrigin':time,'observedTime':t,'hostObservedAt':t+100,'events':copy.deepcopy(rows),'raw':'exact same inert raw','writes':[{'modeled':1}],'dom':{'authority':'true'}}
 down=event('pointerdown',(532,287),2);got=event('gotpointercapture',(533,287),3);held=event('pointermove',(533,287),3.1);lost=event('lostpointercapture',(-8,287),4);move=event('pointermove',(-8,287),4.1,'root'if root else'document');up=event('pointerup',(-8,287),5,'root'if root else'document')
 z={'before':audit(1,[]),'down':audit(2.5,[down]),'got':audit(3.5,[down,got,held]),'lost':audit(4.5,[down,got,held,lost,move]),'terminal':audit(5.5,[down,got,held,lost,move,up]),'downEvent':down,'gotEvent':got,'lostEvent':lost,'terminalEvent':up,'outsideMoves':[move],'outside':[-8,287]}
 if mutate:
  # Mutate both retained declarations and the corresponding actual-shaped
  # event prefix so the native target/phase gate, not a missing row, refuses.
  field,value=mutate
  up[field]=value;z['terminal']['events'][-1][field]=value
 return z
for f in [g.outside_terminal,u.outside_terminal]:
 good('exact modeled outside native root HTML '+f.__module__,lambda f=f:f(outside_receipt()))
 good('exact modeled outside native genuine Document '+f.__module__,lambda f=f:f(outside_receipt(False)))
 for k,v in [('targetIsCurrentRoot',False),('targetIsCurrentRoot',1),('targetIsCurrentDocument',True),('targetConnected',False),('targetTag','DIV'),('target','foreign'),('id','foreign'),('ownerDocument',False),('primary',False),('pointerId',8),('pointerType','mouse'),('x',-7),('y',288),('button',False),('buttons',False),('nativeLost',True),('action','token'),('at',900000)]:
  bad('outside root typed contradiction '+f.__module__+' '+k+' '+str(v),lambda f=f,k=k,v=v:f(outside_receipt(True,(k,v))))


def outside_extra(which):
 z=outside_receipt();extra=copy.deepcopy(z['terminalEvent']);extra.update(type=which,at=4.75,eventTime=4.65);z['terminal']['events'].insert(-1,extra);return z
for f in [g.outside_terminal,u.outside_terminal]:
 for kind in ['pointercancel','pointerdown','pointermove','pointerup','gotpointercapture','lostpointercapture']:
  bad('outside exact phase additional trusted physical '+f.__module__+' '+kind,lambda f=f,kind=kind:f(outside_extra(kind)))
 def compatibility(f):
  z=outside_receipt();e=copy.deepcopy(z['terminalEvent']);e.update(type='mouseup',at=5.1,eventTime=5.);z['terminal']['events'].append(e);f(z)
 good('outside exact phase separately retained compatibility '+f.__module__,lambda f=f:compatibility(f))

def host_alignment_shape():
 box={'x':124.6875,'y':540.109375,'width':648.984375,'height':460};v={'width':1440,'height':1000,'client':1425,'dpr':1,'scrollX':0,'scrollY':287};postb={**box,'y':box['y']-1};postv={**v,'scrollY':288}
 owner={'id':'am-host','tag':'DIV','sameHost':True,'ownerDocument':True,'connected':True,'sameCanvas':True,'canvasOwner':True,'canvasConnected':True,'canvasChild':True,'sameStation':True,'stationOwner':True,'stationConnected':True,'stationContains':True,'rootScrollOwner':True}
 src={'authority':'true','phase':'ready','graphics':'true','status':'modeled original dry board','values':{},'asset':'direct','view':'whole','token':'round','slot':'round','controls':[],'dialog':False,'theme':'light','canvas':{'hidden':False,'aria':None,'ready':'true','display':'block','visibility':'visible','bitmap':[648,460]},'sources':[]}
 url='http://127.0.0.1:1234'+u.ROUTE;lease={'name':u.KEY,'mode':'exclusive','clientId':'current-native-shaped'}
 before={'url':url,'timeOrigin':1000.,'top':True,'box':box,'viewport':v,'owner':owner,'raw':'exact inert raw','writes':[],'reads':10,'draws':20,'leases':[],'locks':{'held':[lease],'pending':[]},'nativeLost':False,'source':src,'at':1.}
 action={'documentId':1000.,'url':url,'top':True,'from':[0,287],'requested':[0,288],'to':[0,288],'nativeFunction':'function scrollTo() { [native code] }','issuedAt':2.,'returnedAt':3.,'settledAt':5.,'events':[{'isTrusted':True,'targetDocument':True,'targetWindow':False,'currentWindow':True,'documentId':1000.,'scroll':[0,288],'at':3.5}], 'returnObservation':{'type':'object','sameRealmPrototype':True,'instanceOf':True,'intrinsicThen':'function then() { [native code] }','brandAccepted':True,'outcome':'fulfilled','fulfilledAt':4.,'fulfilled':{'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True}}}
 after=copy.deepcopy(before);after.update(box=postb,viewport=postv,reads=10,draws=21,at=6.)
 return {'before':before,'action':action,'after':after},box,v,postb,postv
def verify_alignment_model(f,mutator=None,neutral=False):
 q,b,v,postb,postv=host_alignment_shape()
 if neutral:
  for s in [q['before'],q['after']]:s['raw']=None;s['source'].update(authority='false',phase='unknown',graphics='false',asset=None,view=None);s['nativeLost']=None;s['locks']['held']=[]
 if mutator:mutator(q)
 return f(q,b,v,postb,postv)
for f in [c.verify_host_alignment,u.verify_host_alignment]:
 good('exact modeled original host one-pixel native scroll Promise '+f.__module__,lambda f=f:verify_alignment_model(f))
 good('exact modeled original host no-writer neutral scroll '+f.__module__,lambda f=f:verify_alignment_model(f,neutral=True))
 for name,fn in [
 ('wrong-native-method',lambda q:q['action'].update(nativeFunction='function forged() {}')),
 ('direct-return',lambda q:q['action']['returnObservation'].update(type='undefined')),
 ('foreign-promise-prototype',lambda q:q['action']['returnObservation'].update(sameRealmPrototype=False)),
 ('brand-failure',lambda q:q['action']['returnObservation'].update(brandAccepted=False)),
 ('forged-then',lambda q:q['action']['returnObservation'].update(intrinsicThen='foreign')),
 ('interrupted',lambda q:q['action']['returnObservation']['fulfilled'].update(value=True)),
 ('fake-bool',lambda q:q['action']['returnObservation']['fulfilled'].update(value=0)),
 ('extra-own-key',lambda q:q['action']['returnObservation']['fulfilled'].update(keys=['interrupted','other'])),
 ('accessor-result',lambda q:q['action']['returnObservation']['fulfilled'].update(data=False)),
 ('late-fulfillment',lambda q:q['action']['returnObservation'].update(fulfilledAt=99.)),
 ('foreign-doc',lambda q:q['action'].update(documentId=9999.)),
 ('fake-window-event',lambda q:q['action']['events'][0].update(targetDocument=False,targetWindow=True)),
 ('synthetic-scroll',lambda q:q['action']['events'][0].update(isTrusted=False)),
 ('duplicate-scroll',lambda q:q['action']['events'].append(dict(q['action']['events'][0]))),
 ('wrong-one-pixel',lambda q:q['action'].update(to=[0,287])),
 ('changed-owner',lambda q:q['after']['owner'].update(sameCanvas=False)),
 ('changed-raw',lambda q:q['after'].update(raw='foreign')),
 ('changed-lease',lambda q:q['after']['locks']['held'][0].update(clientId='foreign')),
 ('changed-source',lambda q:q['after']['source'].update(asset='history')),
 ('changed-write',lambda q:q['after']['writes'].append({'foreign':True})),
 ('changed-layout',lambda q:q['after']['box'].update(y=540.109375)),
 ]:bad('one-pixel host aligned native receipt contradiction '+f.__module__+' '+name,lambda f=f,fn=fn:verify_alignment_model(f,fn))
def no_host_spill():
 q,b,v,_,_=host_alignment_shape();assert c.host_spill('#am-host',b,v)and u.host_spill('#am-host',b,v)
 for f in [c.host_spill,u.host_spill]:
  assert not f('#am-model',b,v)and not f('#am-host',{**b,'y':539.109375},v)and not f('#am-host',{**b,'y':541.109375},v)and not f('#am-host',{**b,'x':-1},v)
good('sole original host one-pixel bottom excess scope no other selector or larger spill',no_host_spill)
def host_context_shape(phase='healthy'):
 q,b,v,postb,postv=host_alignment_shape()
 before=q['before'];src=before['source'];neutral=phase!='healthy';early=phase=='early-neutral';name='early-remove'if early else'B-A-neutral'if neutral else'B-A-prior';case='early'if early else'authority';count=0 if early else 1
 controls=[{'id':'','action':None,'value':'','asset':k,'view':None,'disabled':neutral,'pressed':None,'tag':'BUTTON'}for k in ['direct','history']]+[{'id':'','action':None,'value':'','asset':None,'view':k,'disabled':neutral,'pressed':None,'tag':'BUTTON'}for k in ['whole','front','rear','side','front-left','front-right','board']]+[{'id':'am-'+k,'action':k,'value':'','asset':None,'view':None,'disabled':neutral,'pressed':None,'tag':'SELECT'if k in ['token','slot']else'INPUT'if k=='file'else'BUTTON'}for k in ['token','slot','place','remove','reset','report','download','seal','file','repair','affirm','cancel']]
 sources=[{'path':p,'nativeSHA256':h,'appDigestHex':None if early and p==c.MODEL else h,'nativeResolved':True,'delivered':True}for p,(_,h,_)in c.SOURCES.items()]
 src.update(controls=controls,sources=sources,values={'fixture':'—'if neutral else'INERT-SORT-BOARD-01'})
 if neutral:
  src.update(authority='false',phase='unknown',graphics='false',asset=None,view=None);src['canvas'].update(hidden=True,aria='true',ready=None,display='none')
  before['locks']['held']=[];before['nativeLost']=None if early else False
 before['raw']=None if early else'exact modeled inert original raw';before['draws']=0 if early else 20
 before['leases']=[]if early else[{'kind':'request','name':None},{'kind':'native-offer','name':u.KEY},{'kind':'delivery','name':u.KEY}]+([{'kind':'returned','name':u.KEY}]if neutral else[])
 after=copy.deepcopy(before);after.update(box=postb,viewport=postv,draws=before['draws']+(0 if neutral else 1),at=6.);q['after']=after
 dom=copy.deepcopy(src);dom.pop('sources');dom['contextLost']=before['nativeLost']
 a={'page':'page-1','document':1,'url':before['url'],'timeOrigin':1000.,'observedTime':.3,'hostObservedAt':9.2,'raw':before['raw'],'writes':[],'leases':copy.deepcopy(before['leases']),'reads':9,'draws':before['draws'],'contexts':count,'attachment':{'count':count,'contextCount':count},'dom':dom,'sources':copy.deepcopy(sources)}
 anchor=copy.deepcopy(a);anchor.update(observedTime=.2,hostObservedAt=9.1)
 n={'url':a['url'],'timeOrigin':1000.,'at':.8,'locks':copy.deepcopy(before['locks']),'attachment':{'count':count,'contextCount':count,'rendererCanvas':True if count else None,'contextCanvas':True if count else None},'viewport':v,'canvas':{'id':'am-model','connected':True,'ownerDocument':True,'rect':{'x':0,'y':0,'width':0,'height':0}if neutral else b,'bitmap':src['canvas']['bitmap']},'nativeLost':before['nativeLost']}
 owner={'page':'page-1','document':1,'hostBefore':10.,'hostAfter':11.,'context':{'case':case,'image':name,'phase':phase,'audit':a,'native':n,'nativeHostBefore':9.7,'nativeHostAfter':9.8}}
 receipt={'page':'page-1','document':1,'binding':{'url':a['url'],'cdpNavigation':{'at':9.}},'observerSnapshot':copy.deepcopy(anchor),'valid':True,'held':early,'denied':False,'matched':[{'path':p,'sha256':h}for p,(_,h,_)in c.SOURCES.items()],'completedAt':9.1}
 ready={'page':'page-1','document':1,'audit':anchor,'blob':{'binding':{'url':a['url']}},'hostNative':{'receipt':dict(copy.deepcopy(n),at=.4),'hostBefore':9.3,'hostAfter':9.4}}if not neutral else None
 return q,b,v,postb,postv,owner,anchor,[receipt],case,name,ready
def host_context_control(f,phase='healthy',which=None):
 q,b,v,pb,pv,own,a,rs,case,name,ready=host_context_shape(phase)
 if which=='coherent-foreign-raw':
  for z in q['before'],q['after']:z['raw']='foreign noncanonical'
  own['context']['audit']['raw']='foreign noncanonical'
 if which=='coherent-foreign-client':
  for z in q['before'],q['after'],own['context']['native']:z['locks']['held'][0]['clientId']='foreign'
 if which=='empty-source-controls':
  for z in q['before'],q['after']:z['source'].update(sources=[],controls=[])
  own['context']['audit']['sources']=[];own['context']['audit']['dom']['controls']=[]
 if which=='foreign-attachment':own['context']['native']['attachment']['contextCanvas']=False
 if which=='wrong-case':own['context']['case']='gl'
 if which=='wrong-current-doc':own['context']['audit']['document']=9
 if which=='wrong-native-viewport':own['context']['native']['viewport']={**v,'scrollY':286}
 if which=='early-invented-attachment':own['context']['native']['attachment']['rendererCanvas']=True
 if which=='neutral-active-lease':own['context']['native']['locks']['held']=[{'name':u.KEY,'mode':'exclusive','clientId':'bad'}]
 return f(q,own,a,rs,case,name,ready)
for f in [c.verify_host_context,u.verify_host_context]:
 for phase in ['healthy','neutral','early-neutral']:good('original case-bound host context '+f.__module__+' '+phase,lambda f=f,phase=phase:host_context_control(f,phase))
 for which in ['coherent-foreign-raw','coherent-foreign-client','empty-source-controls','foreign-attachment','wrong-case','wrong-current-doc','wrong-native-viewport']:
  bad('original host case-context contradiction '+f.__module__+' '+which,lambda f=f,which=which:host_context_control(f,which=which))
 bad('early native host cannot invent attachment '+f.__module__,lambda f=f:host_context_control(f,'early-neutral','early-invented-attachment'))
 bad('neutral native host cannot retain active lease '+f.__module__,lambda f=f:host_context_control(f,'neutral','neutral-active-lease'))
def exact_host_image(which='valid'):
 q,b,v,postb,postv,owner,anchor,receipts,case,name,ready=host_context_shape()
 with tempfile.TemporaryDirectory()as td:
  root=pathlib.Path(td);(root/'host-alignments').mkdir();im=Image.new('RGB',(1440,1000),(20,40,60));full=root/'viewport.png';im.save(full);clip=[math.floor(postb['x']),math.floor(postb['y']),math.ceil(postb['x']+postb['width']),math.ceil(postb['y']+postb['height'])];crop=root/(name+'.png');im.crop(clip).save(crop)
  alignment={'receipt':q,'owner':owner};file='host-alignments/'+name+'.json';(root/file).write_text(json.dumps(alignment))
  if which=='wrong-source-document':receipts[0]['observerSnapshot']['timeOrigin']=9.
  if which=='wrong-host-chronology':receipts[0]['binding']['cdpNavigation']['at']=12.
  (root/'named-source-native-receipts.json').write_text(json.dumps(receipts));(root/'native-pre-action-blobs.json').write_text(json.dumps([ready]));(root/'result.json').write_text(json.dumps({'case':case}));(root/'groups.json').write_text('[]')
  z={'selector':'#am-host','path':name+'.png','sha256':u.SHA(crop.read_bytes()),'size':list(Image.open(crop).size),'viewportPath':'viewport.png','viewportSHA':u.SHA(full.read_bytes()),'viewport':postv,'afterViewport':postv,'box':postb,'postBox':postb,'clip':clip,'initialBox':b,'initialViewport':v,'alignment':q,'alignmentPath':file,'alignmentOwner':owner}
  if which=='missing-alignment':z.update(alignment=None,alignmentPath=None,alignmentOwner=None)
  if which=='reused-alignment-path':(root/'host-alignments/other.json').write_text(json.dumps(alignment));z['alignmentPath']='host-alignments/other.json'
  if which=='coherent-foreign-raw':
   for w in q['before'],q['after']:w['raw']='foreign'
   owner['context']['audit']['raw']='foreign';(root/file).write_text(json.dumps(alignment))
  if which=='coherent-foreign-client':
   for w in q['before'],q['after'],owner['context']['native']:w['locks']['held'][0]['clientId']='foreign'
   (root/file).write_text(json.dumps(alignment))
  terminal=dict(anchor,observedTime=9.,hostObservedAt=12.);(root/'groups.json').write_text(json.dumps([{'group':'captured-B-A','after':terminal,'pixels':{'priorImage':z}}]))
  u.image_replay(root,z)
good('actual encoded modeled exact host native alignment and crop receipt',exact_host_image)
bad('measured host spill cannot omit native alignment receipt',lambda:exact_host_image('missing-alignment'))
bad('native host alignment cannot borrow wrong current source document',lambda:exact_host_image('wrong-source-document'))
bad('host alignment must follow actual current native navigation host clock',lambda:exact_host_image('wrong-host-chronology'))
bad('host alignment receipt cannot be reused by another image name',lambda:exact_host_image('reused-alignment-path'))
bad('full modeled host image coherent foreign raw cannot replace native case context',lambda:exact_host_image('coherent-foreign-raw'))
bad('full modeled host image coherent foreign client cannot replace native preaction client',lambda:exact_host_image('coherent-foreign-client'))
def scroll_source_syntax():
 text=c.SCROLL_HOST_NATIVE_JS;assert text.count('Reflect.apply(native,window,[{left:requested[0],top:requested[1],behavior:')==1 and text.count('Reflect.apply(then,result,')==1 and 'Object.getPrototypeOf(result)===proto' in text and "Object.getOwnPropertyDescriptor(value,'interrupted')" in text
 p=subprocess.run(['node','--input-type=module','-e','new Function("return ("+process.argv[1]+")")',text],capture_output=True,text=True);assert p.returncode==0,p.stderr
good('exact scoped native scroll method continuation static syntax',scroll_source_syntax)
# Exact original five hosted native context dicts and error strings, no old
# screenshot exists. Only the path regression's PNG is MODELED local pixels.
SHOT_PATH_ACTUAL_NATIVE = [{'case': 'early', 'name': 'early-remove', 'receiptSHA256': '82712b3b9ade3d4d7b84ff646aa60fc1f8b3bd01f45b7741b60d99a9cadec088', 'native': {'url': 'http://127.0.0.1:34205/simulations/equipment/10-15/simulator/', 'timeOrigin': 1798680446206.6, 'at': 897.8000000000466, 'locks': {'held': [], 'pending': []}, 'attachment': {'count': 0, 'contextCount': 0, 'rendererCanvas': None, 'contextCanvas': None}, 'viewport': {'width': 1440, 'height': 1000, 'client': 1425, 'dpr': 1, 'scrollX': 0, 'scrollY': 287}, 'canvas': {'id': 'am-model', 'connected': True, 'ownerDocument': True, 'rect': {'x': 0, 'y': 0, 'width': 0, 'height': 0}, 'bitmap': [300, 150]}, 'nativeLost': None}, 'error': 'Unsupported screenshot mime type for path "{\'url\': \'http://127.0.0.1:34205/simulations/equipment/10-15/simulator/\', \'timeOrigin\': 1798680446206.6, \'at\': 897.8000000000466, \'locks\': {\'held\': [], \'pending\': []}, \'attachment\': {\'count\': 0, \'contextCount\': 0, \'rendererCanvas\': None, \'contextCanvas\': None}, \'viewport\': {\'width\': 1440, \'height\': 1000, \'client\': 1425, \'dpr\': 1, \'scrollX\': 0, \'scrollY\': 287}, \'canvas\': {\'id\': \'am-model\', \'connected\': True, \'ownerDocument\': True, \'rect\': {\'x\': 0, \'y\': 0, \'width\': 0, \'height\': 0}, \'bitmap\': [300, 150]}, \'nativeLost\': None}": None'}, {'case': 'authority', 'name': 'B-A-prior', 'receiptSHA256': 'ff9d7c310786c6f951f44822be4db1736b804ed07379c009a7fa7071b90269f7', 'native': {'url': 'http://127.0.0.1:44139/simulations/equipment/10-15/simulator/', 'timeOrigin': 1798680474110.6, 'at': 2310.5, 'locks': {'held': [{'name': 'bts.equipment.10-15.passive-custody.v1', 'mode': 'exclusive', 'clientId': '1456ACE989C4AAECED11E27E72553C73'}], 'pending': []}, 'attachment': {'count': 1, 'contextCount': 1, 'rendererCanvas': True, 'contextCanvas': True}, 'viewport': {'width': 1440, 'height': 1000, 'client': 1425, 'dpr': 1, 'scrollX': 0, 'scrollY': 287}, 'canvas': {'id': 'am-model', 'connected': True, 'ownerDocument': True, 'rect': {'x': 124.6875, 'y': 540.109375, 'width': 648.984375, 'height': 460}, 'bitmap': [648, 460]}, 'nativeLost': False}, 'error': 'Unsupported screenshot mime type for path "{\'url\': \'http://127.0.0.1:44139/simulations/equipment/10-15/simulator/\', \'timeOrigin\': 1798680474110.6, \'at\': 2310.5, \'locks\': {\'held\': [{\'name\': \'bts.equipment.10-15.passive-custody.v1\', \'mode\': \'exclusive\', \'clientId\': \'1456ACE989C4AAECED11E27E72553C73\'}], \'pending\': []}, \'attachment\': {\'count\': 1, \'contextCount\': 1, \'rendererCanvas\': True, \'contextCanvas\': True}, \'viewport\': {\'width\': 1440, \'height\': 1000, \'client\': 1425, \'dpr\': 1, \'scrollX\': 0, \'scrollY\': 287}, \'canvas\': {\'id\': \'am-model\', \'connected\': True, \'ownerDocument\': True, \'rect\': {\'x\': 124.6875, \'y\': 540.109375, \'width\': 648.984375, \'height\': 460}, \'bitmap\': [648, 460]}, \'nativeLost\': False}": None'}, {'case': 'shared', 'name': 'shared-prior', 'receiptSHA256': '7985ea21f90ac09aac1ee1135708411623ba8b3564e1b044c7df8a0bf8831ce6', 'native': {'url': 'http://127.0.0.1:35611/simulations/equipment/10-15/simulator/', 'timeOrigin': 1798680420365.5, 'at': 2457, 'locks': {'held': [{'name': 'bts.equipment.10-15.passive-custody.v1', 'mode': 'exclusive', 'clientId': 'D7F2087F706FDBB28EDB171CAACD13F0'}], 'pending': []}, 'attachment': {'count': 1, 'contextCount': 1, 'rendererCanvas': True, 'contextCanvas': True}, 'viewport': {'width': 1440, 'height': 1000, 'client': 1425, 'dpr': 1, 'scrollX': 0, 'scrollY': 287}, 'canvas': {'id': 'am-model', 'connected': True, 'ownerDocument': True, 'rect': {'x': 124.6875, 'y': 540.109375, 'width': 648.984375, 'height': 460}, 'bitmap': [648, 460]}, 'nativeLost': False}, 'error': 'Unsupported screenshot mime type for path "{\'url\': \'http://127.0.0.1:35611/simulations/equipment/10-15/simulator/\', \'timeOrigin\': 1798680420365.5, \'at\': 2457, \'locks\': {\'held\': [{\'name\': \'bts.equipment.10-15.passive-custody.v1\', \'mode\': \'exclusive\', \'clientId\': \'D7F2087F706FDBB28EDB171CAACD13F0\'}], \'pending\': []}, \'attachment\': {\'count\': 1, \'contextCount\': 1, \'rendererCanvas\': True, \'contextCanvas\': True}, \'viewport\': {\'width\': 1440, \'height\': 1000, \'client\': 1425, \'dpr\': 1, \'scrollX\': 0, \'scrollY\': 287}, \'canvas\': {\'id\': \'am-model\', \'connected\': True, \'ownerDocument\': True, \'rect\': {\'x\': 124.6875, \'y\': 540.109375, \'width\': 648.984375, \'height\': 460}, \'bitmap\': [648, 460]}, \'nativeLost\': False}": None'}, {'case': 'consent', 'name': 'consent-before', 'receiptSHA256': '33971919e63b566c21052e891dc502cda3d894e8a7ddd5e91aebd859c6b58400', 'native': {'url': 'http://127.0.0.1:39897/simulations/equipment/10-15/simulator/', 'timeOrigin': 1798680674112.6, 'at': 973.2999999999884, 'locks': {'held': [{'name': 'bts.equipment.10-15.passive-custody.v1', 'mode': 'exclusive', 'clientId': 'F23C3A685BA67EB2952F5803CA0D0FD2'}], 'pending': []}, 'attachment': {'count': 1, 'contextCount': 1, 'rendererCanvas': True, 'contextCanvas': True}, 'viewport': {'width': 1440, 'height': 1000, 'client': 1425, 'dpr': 1, 'scrollX': 0, 'scrollY': 287}, 'canvas': {'id': 'am-model', 'connected': True, 'ownerDocument': True, 'rect': {'x': 124.6875, 'y': 540.109375, 'width': 648.984375, 'height': 460}, 'bitmap': [648, 460]}, 'nativeLost': False}, 'error': 'Unsupported screenshot mime type for path "{\'url\': \'http://127.0.0.1:39897/simulations/equipment/10-15/simulator/\', \'timeOrigin\': 1798680674112.6, \'at\': 973.2999999999884, \'locks\': {\'held\': [{\'name\': \'bts.equipment.10-15.passive-custody.v1\', \'mode\': \'exclusive\', \'clientId\': \'F23C3A685BA67EB2952F5803CA0D0FD2\'}], \'pending\': []}, \'attachment\': {\'count\': 1, \'contextCount\': 1, \'rendererCanvas\': True, \'contextCanvas\': True}, \'viewport\': {\'width\': 1440, \'height\': 1000, \'client\': 1425, \'dpr\': 1, \'scrollX\': 0, \'scrollY\': 287}, \'canvas\': {\'id\': \'am-model\', \'connected\': True, \'ownerDocument\': True, \'rect\': {\'x\': 124.6875, \'y\': 540.109375, \'width\': 648.984375, \'height\': 460}, \'bitmap\': [648, 460]}, \'nativeLost\': False}": None'}, {'case': 'gl', 'name': 'GL-before', 'receiptSHA256': 'f0475ce3eb1d5f4ca9257dcca006ea37d44052011b1b7a944e0d75b99de6c42a', 'native': {'url': 'http://127.0.0.1:46677/simulations/equipment/10-15/simulator/', 'timeOrigin': 1798680680018.4, 'at': 1886.2999999999884, 'locks': {'held': [{'name': 'bts.equipment.10-15.passive-custody.v1', 'mode': 'exclusive', 'clientId': '0B3EF825986FC2BCB610DC3F457053DA'}], 'pending': []}, 'attachment': {'count': 1, 'contextCount': 1, 'rendererCanvas': True, 'contextCanvas': True}, 'viewport': {'width': 1440, 'height': 1000, 'client': 1425, 'dpr': 1, 'scrollX': 0, 'scrollY': 287}, 'canvas': {'id': 'am-model', 'connected': True, 'ownerDocument': True, 'rect': {'x': 124.6875, 'y': 540.109375, 'width': 648.984375, 'height': 460}, 'bitmap': [648, 460]}, 'nativeLost': False}, 'error': 'Unsupported screenshot mime type for path "{\'url\': \'http://127.0.0.1:46677/simulations/equipment/10-15/simulator/\', \'timeOrigin\': 1798680680018.4, \'at\': 1886.2999999999884, \'locks\': {\'held\': [{\'name\': \'bts.equipment.10-15.passive-custody.v1\', \'mode\': \'exclusive\', \'clientId\': \'0B3EF825986FC2BCB610DC3F457053DA\'}], \'pending\': []}, \'attachment\': {\'count\': 1, \'contextCount\': 1, \'rendererCanvas\': True, \'contextCanvas\': True}, \'viewport\': {\'width\': 1440, \'height\': 1000, \'client\': 1425, \'dpr\': 1, \'scrollX\': 0, \'scrollY\': 287}, \'canvas\': {\'id\': \'am-model\', \'connected\': True, \'ownerDocument\': True, \'rect\': {\'x\': 124.6875, \'y\': 540.109375, \'width\': 648.984375, \'height\': 460}, \'bitmap\': [648, 460]}, \'nativeLost\': False}": None'}]
def exact_authored_full_shot_path(row=None):
 import inspect,textwrap
 from playwright._impl._element_handle import determine_screenshot_type
 from playwright._impl._errors import Error
 current=textwrap.dedent(inspect.getsource(c.QA.shot))
 assert current.count('nativeContext=p.evaluate(HOST_CONTEXT_NATIVE_JS)')==1 and current.count("'native':nativeContext")==1
 old=current.replace('nativeContext=p.evaluate(HOST_CONTEXT_NATIVE_JS)','native=p.evaluate(HOST_CONTEXT_NATIVE_JS)').replace("'native':nativeContext","'native':native")
 assert hashlib.sha256(old.encode()).hexdigest()=='7659ef092a7a1bc53d2b7fb19e5b4a237f61edc84894239eae6a1149c0d57448'
 oldScope=dict(vars(c));exec(compile(old,'<exact prior immutable authored shot>','exec'),oldScope);oldShot=oldScope['shot']
 phase='early-neutral'if row and row['case']=='early'else'healthy'
 q,b,v,postb,postv,owner,anchor,receipts,case,name,ready=host_context_shape(phase)
 native=copy.deepcopy(row['native'])if row else None
 if row:
  case,name=row['case'],row['name'];assert native['viewport']==v
  def native_doc(x):
   if type(x)is dict:
    for k,val in x.items():
     if k=='url':x[k]=native['url']
     elif k in ['timeOrigin','documentId']:x[k]=native['timeOrigin']
     else:native_doc(val)
   elif type(x)is list:
    for val in x:native_doc(val)
  for x in [q,owner,anchor,receipts,ready]:
   if x is not None:native_doc(x)
  # All non-dict data is the already independently tested typed model, not
  # retrofitted actual evidence; only the five exact observed dicts above
  # and original captured MIME errors are immutable inputs.
  a=owner['context']['audit'];a['dom']['canvas']['bitmap']=native['canvas']['bitmap'];anchor['dom']['canvas']['bitmap']=native['canvas']['bitmap']
  for w in [q['before'],q['after']]:
   w['locks']=copy.deepcopy(native['locks']);w['source']['canvas']['bitmap']=native['canvas']['bitmap']
  for r in receipts:r['observerSnapshot']['dom']['canvas']['bitmap']=native['canvas']['bitmap']
  if ready:
   ready['audit']['dom']['canvas']['bitmap']=native['canvas']['bitmap'];ready['hostNative']['receipt']['locks']=copy.deepcopy(native['locks']);ready['hostNative']['receipt']['canvas']['bitmap']=native['canvas']['bitmap']
  for z in [q['before'],q['after']]:z['at']+=native['at']
  for k in ['issuedAt','returnedAt','settledAt']:q['action'][k]+=native['at']
  q['action']['events'][0]['at']+=native['at'];q['action']['returnObservation']['fulfilledAt']+=native['at']
 else:
  b=postb;v=postv;name='no-spill-path';case='authority';ready=None;receipts=[]
 class ModeledPage:
  def __init__(self,root):self.root=root;self.scrolls=0;self.aligned=False;self.capture=[];self.nativeCalls=0;self.alignCalls=0
  def locator(self,selector):assert selector=='#am-host';return self
  def scroll_into_view_if_needed(self):self.scrolls+=1
  def bounding_box(self):return copy.deepcopy(postb if self.aligned else b)
  def evaluate(self,js):
   if js==c.HOST_CONTEXT_NATIVE_JS:
    assert row is not None and not self.aligned;self.nativeCalls+=1;return copy.deepcopy(native)
   if js==c.SCROLL_HOST_NATIVE_JS:
    assert row is not None and self.nativeCalls==1 and not self.aligned;self.aligned=True;self.alignCalls+=1;return copy.deepcopy(q)
   assert js=='()=>({width:innerWidth,height:innerHeight,client:document.documentElement.clientWidth,dpr:devicePixelRatio,scrollX,scrollY})';return copy.deepcopy(postv if self.aligned else v)
  def screenshot(self,**kw):
   self.capture.append(kw);assert kw['full_page'] is False and kw['animations']=='allow' and kw['timeout']==90000
   # Pinned PW real native MIME classifier; no PW page/browser or screenshot.
   assert determine_screenshot_type(kw['path'])=='png'
   expected=self.root/'images'/(name+'-viewport.png');assert pathlib.Path(kw['path'])==expected
   im=Image.new('RGB',(1440,1000),(20,40,60));im.putpixel((125,540),(90,120,140));im.save(expected)
 class ModelHarness:
  def __init__(self,root):self.out=root;self.images=[];self.case=case;self.documents={'page-1':1};self.preActionReceipts=[ready]if ready else[];self.nativeReceipts=receipts
  def pid(self,p):return 'page-1'
  def save(self,name,data):return c.QA.save(self,name,data)
 def run(shot,oldError=False):
  with tempfile.TemporaryDirectory()as td:
   root=pathlib.Path(td);p=ModeledPage(root);h=ModelHarness(root)
   if oldError:
    try:shot(h,p,name,'#am-host',host_audit=owner['context']['audit'])
    except Error as e:assert str(e)==row['error']
    else:raise AssertionError('Exact old authored path failed to reproduce prior actual MIME rejection')
    assert p.capture[0]['path']==str(native) and len(p.capture)==1 and p.nativeCalls==p.alignCalls==1 and p.scrolls==1 and not h.images and not list((root/'images').glob('*.png'))
    return
   z=shot(h,p,name,'#am-host',host_audit=owner['context']['audit']if row else None);assert p.scrolls==1 and p.nativeCalls==p.alignCalls==(1 if row else 0)
   full=root/'images'/(name+'-viewport.png');crop=root/'images'/(name+'.png')
   assert p.capture==[{'path':str(full),'full_page':False,'animations':'allow','timeout':90000}] and z['viewportPath']==str(full.relative_to(root)) and z['path']==str(crop.relative_to(root)) and z['viewportSHA']==c.SHA(full.read_bytes())and z['sha256']==c.SHA(crop.read_bytes())
   with Image.open(full)as i,Image.open(crop)as o:assert i.format==o.format=='PNG' and i.size==(1440,1000)and list(o.size)==z['size'] and i.crop(z['clip']).tobytes()==o.tobytes()
   assert z['box']==z['postBox']==postb and z['afterViewport']==z['viewport']==postv and json.loads((root/'images.json').read_text())==h.images==[z]
   if row:
    assert z['alignmentOwner']['context']['native']==native and z['alignment']==q and json.loads((root/z['alignmentPath']).read_text())=={'receipt':q,'owner':z['alignmentOwner']}
   else:assert z['alignment']is z['alignmentPath']is z['alignmentOwner'] is None
 if row:run(oldShot,True)
 run(c.QA.shot)
 if row is None:run(oldShot)
for row in SHOT_PATH_ACTUAL_NATIVE:good('exact authored whole shot local PNG path old pinned PW MIME refusal new path '+row['case'],lambda row=row:exact_authored_full_shot_path(row))
good('exact authored original no-spill PNG path both versions unchanged',exact_authored_full_shot_path)

# Model the exact approved source codec/custody, with an artificial capacity
# equal to A.  Native quota capacity is deliberately NOT asserted by this CPU
# fixture; it is a separate newly required actual receipt in the browser.
quota_js="""import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';import * as original from './public/equipment/10-15/token-board.mjs';import {createCodec,createCustody,KEY} from './public/equipment/10-15/passive-session.mjs';const codec=createCodec(original,JSON.parse(readFileSync('./public/equipment/10-15/example-board.json'))),A=codec.appendRaw(null,{action:'place',value:null});const all={A};for(const action of ['reset','remove']){let raw=A,writes=[];const h=createCustody({storage:{getItem(k){assert.equal(k,KEY);return raw},setItem(k,v){assert.equal(k,KEY);writes.push(v);if(v.length>A.length)throw new DOMException('modeled capacity','QuotaExceededError');raw=v}},holds:()=>true});h.bind(codec,h.begin());const prior=h.current(),r=h.apply({action,value:null},prior),after=h.current(),target=codec.appendRaw(A,{action,value:null});assert.deepEqual(writes,[target]);if(action==='reset'){assert.equal(r.ok,true);assert.equal(raw,target);assert.equal(after.raw,target)}else{assert.equal(r.ok,false);assert.equal(r.message,'Storage write refused; prior bytes retained.');assert.equal(raw,A);assert.deepEqual(after,prior)}all[action]={raw,target,ok:r.ok,message:r.message??null}}console.log(JSON.stringify(all))"""
qmodel=json.loads(subprocess.check_output(['node','--input-type=module','-e',quota_js],cwd=ROOT,text=True));A=qmodel['A']
assert len(A)==804 and c.SHA(A.encode())=='729e80acff5da7b318711090f009b3eaf80ff91faac748210dae53db26ed7d01'
assert (len(qmodel['reset']['target']),c.SHA(qmodel['reset']['target'].encode()))==(764,'a9d46a3148e1ce3119ec7a88ef5c040cfc66989c2b731234fb4850d3dc9db08f')
assert (len(qmodel['remove']['target']),c.SHA(qmodel['remove']['target'].encode()))==(903,'1ad1e4294ca2bcf1bf973543faa5b9bf0aca235557b48bc1423aff46fdfced7e')
good('original exact codec and modeled full-capacity storage shrinking reset commit versus growing remove no commit',lambda:None)
def quota_model(action):
 shrink=action=='reset';page='page-6'if shrink else'page-7';url='http://127.0.0.1:12345'+c.ROUTE;origin=2000 if shrink else 3000
 src=[{'path':p,'nativeSHA256':v[1],'appDigestHex':v[1],'delivered':True}for p,v in c.SOURCES.items()]
 values={'round':'R-TEAL','square':'Empty','sequence':'1 / 128','revision':'2','lease-label':'Exclusive virtual writer'}
 def audit(at,host):
  return {'page':page,'document':1,'url':url,'timeOrigin':origin,'observedTime':at,'hostObservedAt':host,'raw':A,'writes':[],'events':[],'reads':1,'draws':1,'sources':copy.deepcopy(src),'blobs':[{'sha256':c.SOLVER_SHA}],'leases':[{'kind':'delivery','name':c.KEY}],'attachment':{'count':1,'contextCount':1},'dom':{'authority':'true','graphics':'true','phase':'ready','asset':'direct','view':'whole','dialog':False,'contextLost':False,'canvas':{'bitmap':[648,460]},'values':copy.deepcopy(values),'status':'Fictional dry board; cabinet remains static. Exclusive virtual custody.'}}
 def native(at,h0,h1):
  return {'hostBefore':h0,'hostAfter':h1,'receipt':{'url':url,'timeOrigin':origin,'at':at,'nativeLost':False,'attachment':{'count':1,'contextCount':1,'rendererCanvas':True,'contextCanvas':True},'canvas':{'id':'am-model','ownerDocument':True,'connected':True,'bitmap':[648,460]},'locks':{'held':[{'name':c.KEY,'mode':'exclusive','clientId':page+'-modeled-native'}],'pending':[]}}}
 initial=audit(10,100);before=audit(20,120);after=audit(50,150)
 after['reads']=5;after['draws']=2;after['raw']=qmodel[action]['raw'];after['writes']=[{'raw':qmodel[action]['target'],'at':40,'error':None if shrink else 'QuotaExceededError'}]
 after['events']=[{'type':'click','trusted':True,'id':'am-'+action,'target':'am-'+action,'targetTag':'BUTTON','action':action,'targetIsOriginalAction':True,'targetConnected':True,'ownerDocument':True,'currentWindow':True,'nativeLost':False,'url':url,'timeOrigin':origin,'at':35}]
 if shrink:after['dom']['values'].update(round='Empty',sequence='2 / 128',revision='1');after['dom']['status']='Dry board only: Original empty board restored in journal.'
 else:after['dom']['status']='Storage write refused; prior bytes retained.'
 # Explicit model of a plausible receipt, not actual peer/native metadata.
 rows=[];lo,hi=0,12000000
 def op(phase,v):
  ok=v<=1000;at=11+len(rows)/20;rows.append({'ordinal':len(rows)+1,'phase':phase,'key':'qa-am-padding','chars':v,'at':at,'finishedAt':at+.01,'error':None if ok else 'QuotaExceededError','returnedUndefined':True if ok else None});return ok
 while lo<hi:
  mid=(lo+hi+1)//2
  if op('search',mid):lo=mid
  else:hi=mid-1
 assert lo==1000 and op('final',lo) and not op('plus-one',lo+1)
 flags=['iframeConnected','iframeOwner','iframeContentWindow','iframeContentDocument','distinctWindow','distinctDocument','parentWindow','peerDocumentWindow','storageDistinct','storageOwnPrototype','setOwnMethod','getOwnMethod']
 peer={'iframeID':'qa-am-peer','iframeTag':'IFRAME','iframeSrc':'about:blank','peerURL':'about:blank','parentOrigin':'http://127.0.0.1:12345','peerOrigin':'http://127.0.0.1:12345','peerTimeOrigin':origin+1,'setNative':'function setItem() { [native code] }','getNative':'function getItem() { [native code] }',**{k:True for k in flags}}
 quota={'maxChars':1000,'actualChars':1000,'last':'QuotaExceededError','next':'QuotaExceededError','raw':A,'native':{'url':url,'timeOrigin':origin,'startedAt':10.5,'peer':peer,'rows':rows,'readback':{'key':'qa-am-padding','at':15,'finishedAt':16,'chars':1000,'exactQ':True},'stationRead':{'key':c.KEY,'at':17,'finishedAt':18,'raw':A},'finishedAt':19}}
 return {'initial':initial,'quota':quota,'fillHostBefore':101,'fillHostAfter':110,'before':before,'beforeNative':native(25,121,122),'actionHostBefore':130,'actionHostAfter':140,'audit':after,'afterNative':native(55,151,152)}
for name,fn in [('capture',c.QA.quota_receipt),('union',u.quota_replay)]:
 for action in ('reset','remove'):
  base=quota_model(action);good('exact modeled quota '+name+' '+action,lambda:fn(base,A,action))
  negatives=[
   ('boolean-max',('quota','maxChars'),True),('capacity-not-equal',('quota','actualChars'),999),('no-plus-one-error',('quota','next'),None),
   ('no-last-error',('quota','last'),None),('foreign-fill-raw',('quota','raw'),'wrong'),('wrong-fresh-page',('before','page'),'page-2'),
   ('foreign-lease',('afterNative','receipt','locks','held',0,'clientId'),'foreign'),('missing-writer',('beforeNative','receipt','locks','held'),[]),
   ('wrong-native-owner',('beforeNative','receipt','canvas','ownerDocument'),False),('foreign-source',('audit','sources',0,'nativeSHA256'),'wrong'),
   ('foreign-doc',('audit','timeOrigin'),9000),('wrong-click',('audit','events',0,'target'),'am-place'),
   ('synthetic-click',('audit','events',0,'trusted'),False),('write-clock-before-click',('audit','writes',0,'at'),34),('boolean-clock',('actionHostBefore',),True),
   ('wrong-original-setter-raw',('audit','writes',0,'raw'),qmodel['reset'if action=='remove'else 'remove']['target']),
   ('wrong-setter-error',('audit','writes',0,'error'),None if action=='remove'else'QuotaExceededError'),
   ('wrong-final-raw',('audit','raw'),qmodel['remove']['target'] if action=='remove'else A),
   ('wrong-dom-sequence',('audit','dom','values','sequence'),'0 / 128'),('wrong-status',('audit','dom','status'),'wrong')]
  for label,path,value in negatives:
   z=copy.deepcopy(base);r=z
   for part in path[:-1]:r=r[part]
   r[path[-1]]=value;bad('quota '+name+' '+action+' '+label,lambda:fn(z,A,action))


# Execute the actual authored helper in an explicitly modeled peer realm.
# Verify the former exact unobserved path, new observed path have exactly
# the same storage calls and errors; model function text is NOT native.
def modeled_runtime_quota():
 source=(HERE/'qa-runtime.js').read_text();a=source.index(' q.fullQuota=');b=source.index(' if(location.pathname===route){const req=',a)
 authored=source[a:b];assert 'if(!observe)'in authored
 harness="""import assert from 'node:assert/strict';const q={},key='bts.equipment.10-15.passive-custody.v1',local={},window={origin:'http://127.0.0.1:12345'},location={href:'http://127.0.0.1:12345/simulations/equipment/10-15/simulator/'},document={};let clock=0,ops=[],padding='';const performance={timeOrigin:1000,now:()=>++clock};class Storage{setItem(k,v){assert.equal(this,p.localStorage);ops.push(['set',k,v.length]);if(v.length>1000)throw new DOMException('modeled capacity','QuotaExceededError');padding=v}getItem(k){assert.equal(this,p.localStorage);ops.push(['get',k]);return k===key?'modeled-A':padding}}const pd={URL:'about:blank'},p={document:pd,parent:window,origin:window.origin,performance:{timeOrigin:1001},Storage,localStorage:new Storage()};pd.defaultView=p;const f={id:'qa-am-peer',tagName:'IFRAME',src:'about:blank',isConnected:true,ownerDocument:document,contentWindow:p,contentDocument:pd};document.querySelector=()=>f;const peer=()=>p;"""+authored+"""const old=q.fullQuota();const oldOps=ops;ops=[];padding='';const observed=q.fullQuota(true);assert.deepEqual(ops,oldOps);assert.equal(ops.filter(x=>x[0]==='get').length,2);assert.deepEqual(old,{maxChars:1000,last:'QuotaExceededError',next:'QuotaExceededError',actualChars:1000,raw:'modeled-A'});const {native,...prior}=observed;assert.deepEqual(prior,old);assert.equal(native.rows.length,oldOps.length-2);assert.equal(native.readback.exactQ,true);assert.deepEqual(native.rows.map(r=>['set',r.key,r.chars]),oldOps.slice(0,-2));assert.ok(native.peer.setOwnMethod&&native.peer.getOwnMethod&&native.peer.storageOwnPrototype&&native.peer.distinctWindow&&native.peer.distinctDocument);assert.ok(!native.peer.setNative.includes('[native code]'));console.log('modeled helper exact operation equality, not actual native');"""
 assert subprocess.check_output(['node','--input-type=module','-e',harness],text=True).strip()=='modeled helper exact operation equality, not actual native'
good('authored QA quota helper modeled identical original native-call count and old GL result shape with observed receipt',modeled_runtime_quota)
for name,fn in [('capture',c.QA.quota_receipt),('union',u.quota_replay)]:
 for action in ('reset','remove'):
  base=quota_model(action)
  good('residual quota '+name+' '+action+' exact modeled current peer and typed clock custody',lambda:fn(base,A,action))
  failures=[
   ('foreign-origin',('quota','native','peer','peerOrigin'),'https://wrong.test'),('wrong-frame-owner',('quota','native','peer','iframeOwner'),False),('numeric-distinct-window',('quota','native','peer','distinctWindow'),1),('foreign-content-window',('quota','native','peer','iframeContentWindow'),False),('foreign-content-document',('quota','native','peer','iframeContentDocument'),False),('same-peer-doc',('quota','native','peer','distinctDocument'),False),('foreign-peer-url',('quota','native','peer','peerURL'),'about:srcdoc'),('wrong-storage-receiver',('quota','native','peer','storageOwnPrototype'),False),('same-storage-receiver',('quota','native','peer','storageDistinct'),False),('non-native-setter',('quota','native','peer','setNative'),'function setItem() {}'),('foreign-current-fill-doc',('quota','native','url'),'about:blank'),('negative-fill-clock',('quota','native','startedAt'),-1),('fill-after-audit',('quota','native','finishedAt'),100),('bool-peer-clock',('quota','native','peer','peerTimeOrigin'),True),('search-count-contradiction',('quota','native','rows',0,'chars'),6000001),('search-ordinal-bool',('quota','native','rows',0,'ordinal'),True),('search-native-error',('quota','native','rows',0,'error'),'NotAllowedError'),('final-set-not-undefined',('quota','native','rows',-2,'returnedUndefined'),False),('extra-write-not-refused',('quota','native','rows',-1,'error'),None),('plus-one-length-wrong',('quota','native','rows',-1,'chars'),1000),('wrong-pad-pattern',('quota','native','readback','exactQ'),False),('wrong-pad-length',('quota','native','readback','chars'),999),('out-of-order-read',('quota','native','stationRead','at'),15),('wrong-station-raw',('quota','native','stationRead','raw'),'wrong'),('wrong-station-key',('quota','native','stationRead','key'),'foreign'),('initial-observed-future',('initial','observedTime'),1000000000),('initial-observed-bool',('initial','observedTime'),True),('native-attachment-bool-count',('beforeNative','receipt','attachment','count'),True),('native-attachment-numeric-true',('beforeNative','receipt','attachment','rendererCanvas'),1),('initial-revision',('initial','dom','values','revision'),'999'),('before-revision',('before','dom','values','revision'),'999'),('after-revision',('audit','dom','values','revision'),'999'),('wrong-exclusive-caption',('audit','dom','values','lease-label'),'Other')]
  for label,path,value in failures:
   z=copy.deepcopy(base);r=z
   for part in path[:-1]:r=r[part]
   r[path[-1]]=value;bad('residual quota '+name+' '+action+' '+label,lambda:fn(z,A,action))
  for label,val in [('coherent-bool-doc',True),('coherent-bool-attachment',True),('coherent-wrong-revision','999')]:
   z=copy.deepcopy(base)
   for k in ['initial','before','audit']:
    if label=='coherent-bool-doc':z[k]['document']=val
    elif label=='coherent-bool-attachment':z[k]['attachment']['count']=val
    else:z[k]['dom']['values']['revision']=val
   bad('residual quota '+name+' '+action+' '+label,lambda:fn(z,A,action))
  z=copy.deepcopy(base);z['quota']['native']['rows'].insert(0,copy.deepcopy(z['quota']['native']['rows'][0]));bad('residual quota '+name+' '+action+' extra-search-write',lambda:fn(z,A,action))


# Peer is already present before quota work starts; both exact clock ties are
# valid. No tolerance, additional native clock call or browser proof here.
for name,fn in [('capture',c.QA.quota_receipt),('union',u.quota_replay)]:
 for action in ('reset','remove'):
  base=quota_model(action);n=base['quota']['native'];lo=base['initial']['timeOrigin'];hi=lo+n['startedAt'];assert lo<hi
  for label,epoch in [('parent-epoch-equal',lo),('fill-start-epoch-equal',hi)]:
   z=copy.deepcopy(base);z['quota']['native']['peer']['peerTimeOrigin']=epoch;good('quota peer epoch '+name+' '+action+' '+label,lambda:fn(z,A,action))
  for label,epoch in [('future-1e12',1e12),('adjacent-above-fill-start',math.nextafter(hi,math.inf))]:
   z=copy.deepcopy(base);z['quota']['native']['peer']['peerTimeOrigin']=epoch;bad('quota peer epoch '+name+' '+action+' '+label,lambda:fn(z,A,action))

print(json.dumps({'scope':'local typed and actual loopback QA controls only; no browser or physical claim','cases':rows}))
