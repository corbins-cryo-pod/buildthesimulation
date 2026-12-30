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
base={'content-type':'model/gltf-binary','content-length':'886644','cache-control':'no-store'}
for m,h,f in [(c,c.strict_headers,c.array_headers),(u,u.typed_values,u.header_array)]:
 name=m.__name__;good(name+'-typed-exact',lambda:h({},base,'model/gltf-binary',886644));good(name+'-selected-array-exact',lambda:f([{'name':k,'value':v}for k,v in base.items()],base))
 for key,val in [('content-encoding','gzip'),('content-range','bytes 0-5/886644'),('location','/else'),('content-length','5'),('content-type','text/plain')]:bad(name+'-'+key,lambda:h({},dict(base,**{key:val}),'model/gltf-binary',886644))
 for key in ['range','if-none-match','if-modified-since','if-match','if-unmodified-since','if-range']:bad(name+'-'+key,lambda:h({key:'x'},base,'model/gltf-binary',886644))
 bad(name+'-duplicate-case',lambda:m.normalized({'Content-Length':'886644','content-length':'886644'}));bad(name+'-integer-header',lambda:m.normalized({'Content-Length':886644}))
 bad(name+'-raw-duplicate-array',lambda:f([{'name':k,'value':v}for k,v in base.items()]+[{'name':'Content-Length','value':'886644'}],base))
 bad(name+'-raw-mismatch-array',lambda:f([{'name':k,'value':v}for k,v in base.items()if k!='content-length']+[{'name':'Content-Length','value':'5'}],base))
 for p,(n,sha,mime)in c.SOURCES.items():
  rule=m.typed_rule if m is c else m.route_type;utf={'contentType':mime}if 'charset='in mime else None;assert rule('http://127.0.0.1:1111'+p,utf)==(mime,('fetch',))
rows.append({'name':'seven exact named native MIME types','passed':True})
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
good('actual-shaped distinct callback/transfer clocks',clock)
def wrongclock():
 t=timed();t['response']['response']['timing']['receiveHeadersEnd']=200.;c.QA.native_lifecycle(t)
bad('response-header-after-transfer',wrongclock)
def locator():
 with tempfile.TemporaryDirectory()as d:
  p=pathlib.Path(d)/'_astro';p.mkdir();f=p/'source.js';fixture="const x='nc-custody',y='Exact source hash mismatch',z='NPX1 original relief';const q={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};"
  f.write_text(fixture);run=lambda:subprocess.run(['node',str(HERE/'locate-source.mjs'),d],capture_output=True,text=True)
  a=run();assert a.returncode==0 and json.loads(a.stdout)['path']=='/_astro/source.js'
  for change in [fixture.replace('cb,0','cb,1'),fixture+"const other={schedule:cb=>setTimeout(cb,0),cancel:id=>clearTimeout(id),apply:foo};"]:
   f.write_text(change);assert run().returncode!=0
good('exact timer locator static fixture and wrong duplicate/delay reject',locator)
# Static producer/consumer declarations and original source pin namespace.
assert c.CASES==u.CASES and c.SOURCES==u.SOURCES and c.SOURCE_IMAGES==u.SOURCE_IMAGES and c.SOURCE_IMAGE_COUNTS==u.SOURCE_IMAGE_COUNTS
for name in c.CASES:assert callable(getattr(c.QA,name,None))and u.REQUIRED[name]
rows.append({'name':'all eleven defined native producers and independent named consumers','passed':True})
# Exact original authored source text fixture is CPU-shaped, never native DOM
# or screenshot evidence. Its negative shapes prove full roster validation.
import copy,re,collections
from PIL import Image
def text_shape():
 root='HTML:0/BODY:1/SECTION:0';src,controls=u.exact_source_text();audit={'dom':{'values':{},'status':'Verifying original source assets…'}}
 nodes=[];tokens=[];counts=collections.Counter()
 for suffix,ident,data in src:
  path=root+suffix;ni=counts[path];counts[path]+=1;e={'path':path,'tag':suffix.split('/')[-1].split(':')[0],'id':ident};spans=[]
  for w in re.finditer(r'\S+',data):
   start=len(data[:w.start()].encode('utf-16-le'))//2;end=len(data[:w.end()].encode('utf-16-le'))//2;k=f'{path}#{ni}:{start}:0';spans.append({'text':w[0],'start':start,'end':end,'keys':[k]});tokens.append({'key':k,'element':e,'kind':'text','text':w[0],'nodeIndex':ni,'wordStart':start,'rect':{'w':10,'h':12}})
  nodes.append({'element':e,'nodeIndex':ni,'text':data,'spans':spans})
 for suffix,(tag,ident)in controls.items():
  path=root+suffix;tokens.append({'key':'control:'+path,'kind':'control','element':{'path':path,'tag':tag,'id':ident},'probes':[{'fraction':f}for f in [.2,.5,.8]],'value':{'nc-bank':'0','nc-channel':'7','nc-shift':'0','nc-file':''}.get(ident),'selected':'Group 0 · sites 0–383'if ident=='nc-bank'else None,'disabled':ident=='nc-repair'})
 return {'section':{'rootPath':root},'tokens':tokens,'nodes':nodes},audit
def modeled_text():a,b=text_shape();assert u.native_text_roster(a,b)==330
good('complete source-pinned modeled text and all17 controls',modeled_text)
def corrupt_text(alter):a,b=text_shape();alter(a);u.native_text_roster(a,b)
bad('blank self-declared no text',lambda:corrupt_text(lambda a:(a.update(nodes=[]),a.update(tokens=[]))))
bad('missing exact source commercial footer',lambda:corrupt_text(lambda a:a['nodes'].remove(next(x for x in a['nodes']if x['text'].startswith('Commercial')))))
bad('wrong nonspace span',lambda:corrupt_text(lambda a:a['nodes'][0]['spans'][0].update(text='foreign')))
bad('missing native control probe',lambda:corrupt_text(lambda a:a['tokens'][-1]['probes'].pop()))
def gesture_shape():
 base={'page':'page-1','document':1,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'events':[]}
 def event(t,at,button,buttons):return {'type':t,'id':'nc-model','target':'nc-model','targetIsCanvas':True,'targetIsCurrentCanvas':True,'nativeLost':False,'trusted':True,'primary':True,'currentWindow':True,'pointerType':'mouse','pointerId':3,'targetTag':'CANVAS','ownerDocument':True,'url':base['url'],'timeOrigin':base['timeOrigin'],'button':button,'buttons':buttons,'at':at,'x':300,'y':225}
 d=event('pointerdown',1,0,1);up=event('pointerup',2,0,0);after=dict(base,events=[d,up]);return base,after,d,up
def modeled_gesture():a,b,d,z=gesture_shape();g.healthy_pointer_receipt(d);g.healthy_pointer_receipt(z);u.gesture_roster(a,b,[d,z],'mouse');u.trusted_pair(d,z,b['events'],'mouse')
good('exact typed modeled native gesture roster',modeled_gesture)
def corrupt_gesture(alter):a,b,d,z=gesture_shape();alter(a,b,d,z);u.gesture_roster(a,b,[d,z],'mouse');u.trusted_pair(d,z,b['events'],'mouse')
bad('extra native cancel',lambda:corrupt_gesture(lambda a,b,d,z:b['events'].insert(1,dict(d,type='pointercancel'))))
bad('foreign native event target',lambda:corrupt_gesture(lambda a,b,d,z:d.update(targetTag='BUTTON')))
bad('foreign native current document',lambda:corrupt_gesture(lambda a,b,d,z:z.update(timeOrigin=2000.)))
bad('native Bool pointer identifier',lambda:corrupt_gesture(lambda a,b,d,z:d.update(pointerId=True)))
bad('native Bool button metadata',lambda:corrupt_gesture(lambda a,b,d,z:d.update(button=False)))
good('nonempty exact exclusive native client',lambda:u.exclusive_client({'held':[{'name':u.KEY,'mode':'exclusive','clientId':'opaque-client'}],'pending':[]}))
bad('empty native exclusive client',lambda:u.exclusive_client({'held':[{'name':u.KEY,'mode':'exclusive','clientId':''}],'pending':[]}))
def action_shape(action='run',value=None):
 tag={'run':'BUTTON','bank':'SELECT','shift':'INPUT'}[action]
 raw=json.dumps({'events':[{'action':action,'value':value}]});e={'type':'click'if tag=='BUTTON'else'change','action':action,'id':'nc-'+action,'target':'nc-'+action,'targetIsOriginalAction':True,'trusted':True,'targetTag':tag,'ownerDocument':True,'currentWindow':True,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'at':1,'value':''if value is None else str(value)};return {'raw':raw,'events':[e],'url':e['url'],'timeOrigin':e['timeOrigin'],'writes':[{'at':2}]}
good('exact named original action recorder shape',lambda:u.action_event(action_shape(),'run',None))
def corrupt_action(k,v):a=action_shape();a['events'][0][k]=v;u.action_event(a,'run',None)
bad('wrong original action target',lambda:corrupt_action('targetTag','INPUT'));bad('wrong original action identity',lambda:corrupt_action('action','foreign'))
def spatial_shape():
 im=Image.new('RGB',(32,32),(180,180,180));rays=[{'point':[x+.5,10.5],'nearest':{'siteId':7,'sourceUUID':'original'}}for x in range(8,16)]
 for ray in rays:im.putpixel((int(ray['point'][0]),10),(70,70,70))
 z={'context':{'site':7,'fixed':True,'visual':True},'visual':{'samplePoints':[r['point']for r in rays],'rays':rays}}
 return im,z
def good_region():im,z=spatial_shape();assert len(u.spatial_replay(im,[0,0,32,32],z,'site',(180,180,180)))==8
good('actual-source-region shape with 8 distinct simulated pixel support',good_region)
def unrelated_speck():
 im,z=spatial_shape();im=Image.new('RGB',(32,32),(180,180,180))
 for x in range(8):im.putpixel((x,0),(0,0,0))
 u.spatial_replay(im,[0,0,32,32],z,'site',(180,180,180))
bad('unrelated global eight-pixel speck',unrelated_speck)
def wrong_site_pixel():im,z=spatial_shape();z['visual']['rays'][0]['nearest']['siteId']=8;u.spatial_replay(im,[0,0,32,32],z,'site',(180,180,180))
bad('foreign original source silhouette point',wrong_site_pixel)
# Independently reject the exact prior contradictory healthy event shapes in
# both actual producer and independent observer; no native event fabricated.
for key,value in [('target','Document'),('targetIsCanvas',False),('targetIsCurrentCanvas',False),('nativeLost',True),('nativeLost',None)]:
 def producer_pointer(key=key,value=value):
  a,b,d,z=gesture_shape();d[key]=value;g.healthy_pointer_receipt(d)
 bad('producer healthy pointer contradictory '+key+' '+str(value),producer_pointer)
 bad('independent healthy pointer contradictory '+key+' '+str(value),lambda key=key,value=value:corrupt_gesture(lambda a,b,d,z:d.update({key:value})))
for act,value in [('run',None),('bank',1),('shift',2000)]:
 def action_positive(act=act,value=value):
  a=action_shape(act,value);assert c.QA.actual_action_receipt(a['events'][0],act) is True;u.action_event(a,act,value)
 good('exact raw original '+act+' target positive',action_positive)
 for key,wrong in [('target','Document'),('targetIsOriginalAction',False)]:
  def action_negative(act=act,value=value,key=key,wrong=wrong):
   a=action_shape(act,value);a['events'][0][key]=wrong
   assert c.QA.actual_action_receipt(a['events'][0],act) is False
   u.action_event(a,act,value)
  bad('producer and independent original '+act+' contradiction '+key,action_negative)
def pagehide_shape(target):
 prior={'raw':'modeled','url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.}
 e={'target':target,'targetTag':None,'trusted':True,'ownerDocument':False,'currentWindow':True,'url':prior['url'],'timeOrigin':prior['timeOrigin'],'raw':prior['raw'],'writes':0,'at':1};return {'before':[e],'after':[dict(e,at=2)]},prior
for target in ['Document','Window']:
 def pagehide_positive(target=target):
  r,a=pagehide_shape(target);assert c.QA.actual_pagehide_pair(r,a)==u.pagehide_pair(r,a['raw'],a)
 good('modeled pagehide exact '+target+' receipt false ownerDocument',pagehide_positive)
for key,value in [('ownerDocument',True),('target','nc-model'),('trusted',False),('targetTag','CANVAS')]:
 def pagehide_capture_negative(key=key,value=value):
  r,a=pagehide_shape('Document');r['after'][0][key]=value;c.QA.actual_pagehide_pair(r,a)
 def pagehide_independent_negative(key=key,value=value):
  r,a=pagehide_shape('Document');r['after'][0][key]=value;u.pagehide_pair(r,a['raw'],a)
 bad('producer pagehide forged '+key,pagehide_capture_negative);bad('independent pagehide forged '+key,pagehide_independent_negative)
chart={'title':'Original fixed synthetic depth-gradient and common-tone trace','description':'Synthetic voltage in microvolts versus time in seconds. Not biological or measured data.'}
good('exact original chart title and description producer and independent',lambda:(narrow_capture.exact_chart_source_labels(chart),u.exact_chart_source_labels(chart)))
for key,value in [('title','Foreign synthetic trace'),('description','Foreign non-original description')]:
 for f in [narrow_capture.exact_chart_source_labels,u.exact_chart_source_labels]:
  bad('exact chart '+key+' '+f.__module__,lambda f=f,key=key,value=value:f(dict(chart,**{key:value})))
# Exact previous coherent bogus old timeOrigin witness and actual-shaped
# old/new native document/authority/source identity join. These records are
# modeled local controls only, never actual native lifecycle evidence.
def reentry_shape(target='Document'):
 receipt,a=pagehide_shape(target);a.update(page='page-1',document=1,writes=[],dom={'authority':'true','graphics':'true','phase':'ready'},contexts=1,draws=3)
 new=copy.deepcopy(a);new.update(document=3,timeOrigin=2000.)
 def pre(x):
  return {'page':x['page'],'document':x['document'],'audit':copy.deepcopy(x),'blob':{'binding':{k:x[k]for k in ['page','document','url']},'created':list(range(7)),'native':list(range(7)),'requests':list(range(7)),'downloads':[]}}
 return {'before':a,'audit':new,'events':receipt},[pre(a),pre(new)]
def reentry_test(alter=lambda z,pre:None,target='Document'):
 z,pre=reentry_shape(target);alter(z,pre)
 with tempfile.TemporaryDirectory()as d:
  b=pathlib.Path(d);(b/'native-pre-action-blobs.json').write_text(json.dumps(pre))
  return u.reentry_pagehide(b,z)
for target in ['Document','Window']:good('exact modeled current departing and distinct reentry doc '+target,lambda target=target:reentry_test(target=target))
def coherent_old_time(z,pre):
 for row in z['events']['before']+z['events']['after']:row['timeOrigin']=999999.
 # Demonstrate the prior exact held predicate accepted this coherent receipt
 # without the independently retained departing document, then force new gate.
 assert u.pagehide_pair(z['events'],z['audit']['raw'])[0]['timeOrigin']==999999.
bad('prior coherent bogus old timeOrigin999999 vs actual-shaped1000',lambda:reentry_test(coherent_old_time))
bad('old doc source proof wrong raw',lambda:reentry_test(lambda z,p:p[0]['audit'].update(raw='foreign')))
bad('old doc source proof wrong authority',lambda:reentry_test(lambda z,p:p[0]['audit']['dom'].update(authority='false')))
bad('old doc source proof wrong timeOrigin',lambda:reentry_test(lambda z,p:p[0]['audit'].update(timeOrigin=999999.)))
bad('new doc source proof wrong URL',lambda:reentry_test(lambda z,p:p[1]['blob']['binding'].update(url='http://127.0.0.1:1/foreign')))
bad('same document as departing',lambda:reentry_test(lambda z,p:z['audit'].update(document=1)))
bad('same timeOrigin as departing',lambda:reentry_test(lambda z,p:z['audit'].update(timeOrigin=1000.)))
bad('different page as departing',lambda:reentry_test(lambda z,p:z['audit'].update(page='page-2')))
print(json.dumps({'scope':'local QA modeled and genuine isolated HTTP fixture only; no browser/build','rows':rows},indent=2))
