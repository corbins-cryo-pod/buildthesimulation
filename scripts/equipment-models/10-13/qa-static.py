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
# Scoped native first-draw matte: exact typed sample and true source pixel
# contrast gate remain separate. These are modeled records, not browser proof.
def matte_shape(mode='dark'):
 rgb=[26,25,23]if mode=='dark'else[232,223,206]
 return {'contextSame':True,'nativeLost':False,'ordinal':10,'drawBefore':20,'drawAfter':22,'currentDraws':22,'startedAt':1.,'endedAt':3.,'at':4.,'nativeMatte':{'sameContext':True,'method':'drawElements','drawOrdinal':21,'at':2.,'rgba':[v/255 for v in rgb]+[1.]}},rgb
for f in [g.native_matte,u.native_matte_replay]:
 def positive(f=f):
  for mode in ['dark','light']:
   z,rgb=matte_shape(mode);assert f(z,mode,rgb)==z['nativeMatte']
 good('exact modeled native in-draw dark/light '+f.__module__,positive)
 for key,value in [('sameContext',1),('sameContext',False),('drawOrdinal',22),('drawOrdinal',True),('at',4.),('at',True),('method','clearColor'),('rgba',[48/255,47/255,45/255,1.]),('rgba',[26/255,25/255,23/255,True])]:
  def wrong(f=f,key=key,value=value):
   z,rgb=matte_shape();z['nativeMatte'][key]=value;f(z,'dark',rgb)
  bad('native in-draw matte '+key+' '+str(value)+' '+f.__module__,wrong)
 def wrong_bg(f=f):
  z,rgb=matte_shape();f(z,'dark',[48,47,45])
 bad('old visible matte not approved '+f.__module__,wrong_bg)
# Exact original asset buttons and only the true automatic original presets.
def asset_shape(asset,kind,at):
 return {'type':kind,'asset':asset,'view':None,'targetTag':'BUTTON','targetIsOriginalAsset':True,'trusted':True,'ownerDocument':True,'currentWindow':True,'nativeLost':False,'target':'','id':'','targetIsCurrentCanvas':False,'targetIsCanvas':False,'action':None,'key':'Enter'if kind=='keydown'else None,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'at':at}
def asset_events():
 rows=[asset_shape(a,k,i)for i,(a,k)in enumerate([('assembly','keydown'),('assembly','click'),('shank','keydown'),('shank','click')])]
 a={'events':rows,'url':rows[0]['url'],'timeOrigin':1000.}
 return {'steps':[{'keyEvent':rows[0],'event':rows[1]},{'keyEvent':rows[2],'event':rows[3]}],'after':a,'before':{'audit':{'events':[]}}}
def asset_check(z):
 u.asset_action_roster(z)
 for step,asset in zip(z['steps'],['assembly','shank']):
  for k,kind in [('keyEvent','keydown'),('event','click')]:u.asset_receipt(step[k],kind,asset,z['after'])
good('exact original two modeled asset keyboard/button events',lambda:asset_check(asset_events()))
for key,value in [('targetIsOriginalAsset',False),('target','foreign'),('targetTag','CANVAS'),('ownerDocument',False),('timeOrigin',999.),('key','Space')]:
 def wrong_asset(key=key,value=value):
  z=asset_events();e=z['steps'][0]['keyEvent'];e[key]=value;asset_check(z)
 bad('wrong original asset '+key,wrong_asset)
def extra_view():
 z=asset_events();z['after']['events'].insert(2,dict(asset_shape('assembly','click',1.5),asset=None,view='site'));asset_check(z)
bad('extra view action cannot substitute original automatic source',extra_view)
def preset(asset):
 assembly=asset=='assembly';view,field=('whole',.092)if assembly else ('site',.00014)
 return {'asset':asset,'context':{'view':view,'fixed':True,'site':7,'shift':0},'field':field,'nominalPose':{'eye':[.039,.051,.115],'height':.092},'projection':{'minNDC':[-.2,-.2,-.2],'maxNDC':[.2,.2,.2]},'planned':{'site':7,'sourceUUID':'site7'},'rays':[{'nearest':{'siteId':7,'sourceUUID':'site7'}} for _ in range(5)]},view,field
for asset in ['assembly','shank']:
 def preset_good(asset=asset):z,v,f=preset(asset);u.asset_preset(z,asset,v,f)
 good('actual-shaped exact source preset '+asset,preset_good)
def wrong_preset():
 z,v,f=preset('assembly');z['field']=.00014;u.asset_preset(z,'assembly','whole',.092)
bad('old wrong QA assembly macro assumption',wrong_preset)
def wrong_return():
 z,v,f=preset('shank');z['context']['view']='whole';u.asset_preset(z,'shank','site',.00014)
bad('unrestored actual source site',wrong_return)
# Exact authored terminal literal only, ordinary word strict old predicate.
def dot_shape():
 path=u.PERIOD_PATH;key=u.PERIOD_KEY;ident={'path':path,'id':None,'tag':'P'};link={'path':path+'/A:3','id':None,'tag':'A'};r={'x':10.5,'y':100.8,'w':3.5625,'h':16}
 row={'key':key,'element':ident,'owner':ident,'text':'.','kind':'text','nodeIndex':8,'wordStart':0,'horizontal':True,'visible':True,'owned':True,'disabled':False,'font':'Arial, sans-serif','fontSize':'14.08px','opacity':'1','color':'rgb(17, 17, 17)','rect':r}
 words=[('Original',0),('package',9),('provenance',17)]
 ts=[{'key':path+'/A:3#0:'+str(i)+':0','element':link,'text':w,'kind':'text','nodeIndex':0,'wordStart':i,'rect':{'x':0,'y':100.8,'w':10,'h':16}}for w,i in words]
 prev={'element':link,'nodeIndex':0,'text':'Original package provenance'};last={'element':ident,'nodeIndex':8,'text':'.','spans':[{'text':'.','start':0,'end':1,'keys':[key]}]}
 native={'tokens':ts+[row],'nodes':[prev,last],'viewport':{'dpr':1},'section':{'rootPath':path.rsplit('/',1)[0]}}
 box=[10,100,15,117];im=Image.new('RGB',(5,17),(245,241,230))
 for x in [1,2]:
  for y in [12,13]:im.putpixel((x,y),(25,25,25))
 return row,native,box,im
def dot_check(row,native,box,im):
 rec=narrow_capture.glyph(row,im,native,box);receipt=json.loads(json.dumps(rec));u.glyph_replay(row,im,receipt,native,box);assert 'terminalPeriod'in receipt;return receipt
good('exact modeled terminal period compact genuine interior support',lambda:dot_check(*dot_shape()))
for key,value in [('key','foreign'),('font','serif'),('fontSize','13px'),('nodeIndex',7),('owned',False),('text','other')]:
 def dot_wrong(key=key,value=value):
  row,native,box,im=dot_shape();row[key]=value;dot_check(row,native,box,im)
 bad('terminal period wrong '+key,dot_wrong)
for kind in ['blank','outside','upper','weak','link']:
 def dot_pixels(kind=kind):
  row,native,box,im=dot_shape();im=Image.new('RGB',(5,17),(245,241,230))
  if kind=='link':native['tokens'][0]['rect']['w']=20
  if kind!='blank':
   for x in ([3,4]if kind=='outside'else[1,2]):
    for y in ([2,3]if kind=='upper'else[12,13]):im.putpixel((x,y),(160,160,160)if kind=='weak'else(25,25,25))
  dot_check(row,native,box,im)
 bad('terminal period '+kind,dot_pixels)
# Direct independent period admission adversaries, not merely mismatched receipt.
def independent_dot(row,native,box,im):
 pixels=list(im.getdata());fg=u.pix_rgb(row['color']);bg=collections.Counter(pixels).most_common(1)[0][0];return u.exact_period_replay(row,im,native,box,pixels,fg,bg)
for key,value in [('key','foreign'),('font','serif'),('fontSize','13px'),('nodeIndex',7),('wordStart',False),('owned',False),('text','other')]:
 def reject_independent_dot(key=key,value=value):
  row,native,box,im=dot_shape();row[key]=value;independent_dot(row,native,box,im)
 bad('independent terminal period wrong '+key,reject_independent_dot)
for kind in ['blank','outside','upper','weak','link']:
 def reject_independent_pixels(kind=kind):
  row,native,box,im=dot_shape();im=Image.new('RGB',(5,17),(245,241,230))
  if kind=='link':native['tokens'][0]['rect']['w']=20
  if kind!='blank':
   for x in ([3,4]if kind=='outside'else[1,2]):
    for y in ([2,3]if kind=='upper'else[12,13]):im.putpixel((x,y),(160,160,160)if kind=='weak'else(25,25,25))
  independent_dot(row,native,box,im)
 bad('independent terminal period '+kind,reject_independent_pixels)
def dot_owners():
 rec=dot_check(*dot_shape());return rec,[{'point':p['point'],'path':u.PERIOD_PATH,'owned':True,'tag':'P'}for p in rec['terminalPeriod']['interiorSupport']]
good('modeled all exact native period pixel owners',lambda:u.period_owners(*dot_owners()))
for key,value in [('owned',1),('owned',False),('path',u.PERIOD_PATH+'/A:3'),('point',[0,0])]:
 def wrong_dot_owner(key=key,value=value):
  rec,owners=dot_owners();owners[0][key]=value;u.period_owners(rec,owners)
 bad('terminal period wrong per-pixel owner '+key+' '+str(value),wrong_dot_owner)
# Exact residual reviewer adversaries against both actual producer and independent
# native helpers, plus typed outer after/current source geometry custody.
for f in [g.native_matte,u.native_matte_replay]:
 def tied_matte(f=f):
  z,rgb=matte_shape();z.update(startedAt=0.,endedAt=0.,at=0.);z['nativeMatte']['at']=0.;assert f(z,'dark',rgb)==z['nativeMatte']
 good('native zero time ties valid '+f.__module__,tied_matte)
 for case in ['negative-ordered','bool-fractional','negative-before','bool-ordinal','fractional-ordinal','negative-sample','bool-sample','gap22-25','bool-clock','fractional-before']:
  def wrong_matte(f=f,case=case):
   z,rgb=matte_shape()
   if case=='negative-ordered':z.update(startedAt=-4.,endedAt=-2.,at=-1.);z['nativeMatte']['at']=-3.
   elif case=='bool-fractional':z.update(drawBefore=False,drawAfter=2.5,currentDraws=2.5,ordinal=1);z['nativeMatte']['drawOrdinal']=1
   elif case=='negative-before':z.update(drawBefore=-1);z['nativeMatte']['drawOrdinal']=0
   elif case=='bool-ordinal':z.update(ordinal=True)
   elif case=='fractional-ordinal':z.update(ordinal=1.5)
   elif case=='negative-sample':z['nativeMatte']['at']=-2.
   elif case=='bool-sample':z['nativeMatte']['drawOrdinal']=True
   elif case=='gap22-25':z['currentDraws']=25
   elif case=='bool-clock':z['startedAt']=False
   elif case=='fractional-before':z['drawBefore']=19.5
   f(z,'dark',rgb)
  bad('typed native matte residual '+case+' '+f.__module__,wrong_matte)
def latest_shape(subsequent=False):
 pre,rgb=matte_shape();ident={'sceneUUID':'scene','owner':'owner','anchor':'anchor','groups':['shank','assembly'],'history':'history','ring':'ring','objects':['original'],'camera':{'id':'exact-camera'},'canvas':{'rect':{'x':1,'y':2,'w':600,'h':450},'bitmap':[600,450],'owner':True,'connected':True}}
 pre.update(data=copy.deepcopy(ident),lastDraw=copy.deepcopy(ident))
 post=copy.deepcopy(pre);post['at']=5.
 if subsequent:
  post.update(ordinal=11,drawBefore=22,drawAfter=25,currentDraws=25,startedAt=4.,endedAt=5.,at=6.)
  post['nativeMatte'].update(drawOrdinal=23,at=4.)
 audit={'page':'page-1','document':1,'url':'http://127.0.0.1:1'+u.ROUTE,'timeOrigin':1000.,'draws':22,'dom':{'authority':'true','graphics':'true','asset':'shank','view':'side','phase':'ready','theme':'dark','canvas':{'hidden':False,'aria':None,'ready':'true','display':'block','visibility':'visible','rect':ident['canvas']['rect'],'bitmap':ident['canvas']['bitmap']}}}
 after=copy.deepcopy(audit);after['draws']=post['currentDraws']
 proof={'ordinal':pre['ordinal'],'camera':ident['camera'],'canvas':ident['canvas'],'source':'exact source','asset':'shank','context':{'view':'side'}}
 before={'audit':audit,'proof':proof};latest={'audit':copy.deepcopy(after),'proof':dict(proof,ordinal=post['ordinal'])}
 return pre,post,before,latest,after,rgb
for f,m in [(g.latest_visual_frame,g.native_matte),(u.latest_visual_replay,u.native_matte_replay)]:
 for subsequent in [False,True]:
  def current(f=f,m=m,subsequent=subsequent):
   pre,post,before,latest,after,rgb=latest_shape(subsequent);proof=f(pre,post,before,latest,after);assert proof['postDrawAfter']==after['draws'];assert m(post,'dark',rgb)==post['nativeMatte']
  good('exact latest same or contiguous genuine modeled '+str(subsequent)+' '+f.__module__,current)
 for case in ['gap22-25','wrong-outer-draws','fractional-outer-draws','bool-proof-ordinal','wrong-last-camera','wrong-last-owner','wrong-current-camera','same-ordinal-changed-matte','same-ordinal-changed-time','noncontiguous-ordinal','noncontiguous-draws','negative-clock','stale-proof','wrong-current-document','wrong-authority','bad-latest-audit','wrong-current-canvas','hidden-current-canvas','wrong-current-phase']:
  def bad_latest(f=f,m=m,case=case):
   pre,post,before,latest,after,rgb=latest_shape(case in ('noncontiguous-ordinal','noncontiguous-draws'))
   if case=='gap22-25':post['currentDraws']=25;after['draws']=25;latest['audit']['draws']=25
   elif case=='wrong-outer-draws':after['draws']=25;latest['audit']['draws']=25
   elif case=='fractional-outer-draws':after['draws']=22.0;latest['audit']['draws']=22.0
   elif case=='bool-proof-ordinal':before['proof']['ordinal']=True;pre['ordinal']=1;post['ordinal']=1;latest['proof']['ordinal']=1
   elif case=='wrong-last-camera':post['lastDraw']['camera']={'id':'foreign'}
   elif case=='wrong-last-owner':post['lastDraw']['owner']='foreign'
   elif case=='wrong-current-camera':post['data']['camera']={'id':'foreign'}
   elif case=='same-ordinal-changed-matte':post['nativeMatte']['at']=2.5
   elif case=='same-ordinal-changed-time':post['endedAt']=3.5
   elif case=='noncontiguous-ordinal':post['ordinal']=12;latest['proof']['ordinal']=12
   elif case=='noncontiguous-draws':post['drawBefore']=23;post['nativeMatte']['drawOrdinal']=24
   elif case=='negative-clock':post.update(startedAt=-4.,endedAt=-2.,at=-1.);post['nativeMatte']['at']=-3.
   elif case=='stale-proof':latest['proof']['ordinal']-=1
   elif case=='wrong-current-document':after['document']=2;latest['audit']['document']=2
   elif case=='wrong-authority':after['dom']['authority']='false';latest['audit']['dom']['authority']='false'
   elif case=='bad-latest-audit':latest['audit']['draws']=23
   elif case=='wrong-current-canvas':after['dom']['canvas']['bitmap']=[601,450];latest['audit']['dom']['canvas']['bitmap']=[601,450]
   elif case=='hidden-current-canvas':after['dom']['canvas']['hidden']=True;latest['audit']['dom']['canvas']['hidden']=True
   elif case=='wrong-current-phase':after['dom']['phase']='unknown';latest['audit']['dom']['phase']='unknown'
   f(pre,post,before,latest,after);m(post,'dark',rgb)
  bad('exact latest post custody '+case+' '+f.__module__,bad_latest)
for key,value in [('at',-2.),('at',False),('timeOrigin',-1.)]:
 def asset_clock(key=key,value=value):
  z=asset_events();e=z['steps'][0]['keyEvent'];e[key]=value
  if key=='timeOrigin':z['after']['timeOrigin']=value
  asset_check(z)
 bad('typed asset native clock '+key+' '+str(value),asset_clock)
for f in [g.same_retained_draw,u.same_retained_draw]:
 def same_receipt(f=f):
  z,_=matte_shape();z['lastDraw']={'owner':'exact source'};copy0=copy.deepcopy(z);copy0['at']+=1;f(z,copy0)
 good('same ordinal exact retained native draw ignoring observation time '+f.__module__,same_receipt)
 def forged_same_receipt(f=f):
  z,_=matte_shape();z['lastDraw']={'owner':'exact source'};z['nativeMatte']['drawOrdinal']=1;copy0=copy.deepcopy(z);copy0['nativeMatte']['drawOrdinal']=True;f(z,copy0)
 bad('same ordinal Bool cannot substitute native sample count '+f.__module__,forged_same_receipt)
# The second official normal job emitted all 42 exact original modeled
# fixtures, including one additional positive and eight negatives. Prove the
# independent aggregate roster, typed disposition and file binding only here;
# these small adversarial fixtures are not source geometry or native evidence.
static_expected=['shank-whole', 'shank-side', 'shank-site', 'shank-tip', 'assembly-whole', 'assembly-side', 'assembly-site', 'history-whole', 'visual-shape-shank-whole', 'visual-shape-shank-side', 'visual-shape-shank-site', 'visual-shape-shank-tip', 'visual-shape-assembly-whole', 'visual-shape-assembly-side', 'visual-shape-assembly-site', 'visual-shape-history-whole', 'subpixel-side-no-source-centre', 'no-current-draw', 'wrong-canvas-owner', 'wrong-last-camera', 'wrong-original-instance', 'wrong-historical-signed-matrix', 'wrong-source-identity', 'wrong-material', 'wrong-source-array', 'wrong-match-parent', 'wrong-field', 'shifted-fixed-camera', 'scaled-root', 'wrong-normal-array', 'wrong-texture-coordinate-array', 'split-original-material-identity', 'collapsed-original-texture-identity', 'native-zero-clock-ties-valid', 'native-negative-ordered-clocks', 'native-bool-fractional-counters', 'native-negative-draw-before', 'native-bool-admitted-ordinal', 'native-fractional-admitted-ordinal', 'native-negative-sample-clock', 'native-bool-sample-ordinal', 'native-post-unobserved-draw-gap']
static_positive=set(static_expected[:16])|{'native-zero-clock-ties-valid'}
def aggregate_shape(folder,n):
 entries=[]
 for name in static_expected:
  data=('modeled aggregate shape '+name).encode();(folder/(name+'.json')).write_bytes(data);entry={'name':name,'fixtureSHA256':hashlib.sha256(data).hexdigest()}
  if name in static_positive:entry.update(verified=True,sourceVertices=48949,nativeShapedSourceRays=8)
  else:entry.update(rejected=True,reason='AssertionError [ERR_ASSERTION]')
  entries.append(entry)
 return {'runtime':'v22.15.0'if n==22 else'v24.24.0','three':'182','rows':entries,'seam':{'originalCalls':4,'observationCalls':2,'originalReturnPreserved':True,'originalThrowPreserved':True,'observerThrowRetiredReceiptOnly':True,'noDrawNoObservation':True,'nativeMatteModeledFirstDrawOnly':True,'foreignContextNoSample':True,'originalDrawReturned':True},'pagehide':[{'target':k,'ownerDocument':False,'targetTag':None,'currentWindow':True,'trusted':True,'retained':True}for k in ['Document','Window']]}
def aggregate_gate(n,alter=lambda m,p:None):
 with tempfile.TemporaryDirectory()as d:
  p=pathlib.Path(d);m=aggregate_shape(p,n);alter(m,p);u.static_geometry_roster(m,p,n)
for n in [22,24]:good('complete exact 42 aggregate geometry names, 17 positive and 25 negative Node'+str(n),lambda n=n:aggregate_gate(n))
def short_old(m,p):
 del m['rows'][33:]
 for name in static_expected[33:]:(p/(name+'.json')).unlink()
bad('old 33 aggregate roster refuses',lambda:aggregate_gate(22,short_old))
bad('duplicate old geometry name refuses',lambda:aggregate_gate(22,lambda m,p:m['rows'][34].update(name=m['rows'][33]['name'])))
bad('wrong geometry order refuses',lambda:aggregate_gate(22,lambda m,p:m['rows'].__setitem__(slice(33,35),list(reversed(m['rows'][33:35])))))
bad('extra modeled geometry file refuses',lambda:aggregate_gate(22,lambda m,p:(p/'foreign.json').write_text('foreign')))
bad('missing modeled geometry file refuses',lambda:aggregate_gate(22,lambda m,p:(p/(static_expected[33]+'.json')).unlink()))
bad('tampered exact modeled geometry file refuses',lambda:aggregate_gate(22,lambda m,p:(p/(static_expected[33]+'.json')).write_text('changed')))
bad('modeled clock positive typed Bool not integer',lambda:aggregate_gate(22,lambda m,p:m['rows'][33].update(verified=1)))
bad('modeled clock negative typed Bool not integer',lambda:aggregate_gate(22,lambda m,p:m['rows'][34].update(rejected=1)))
bad('modeled old positive dual disposition refuses',lambda:aggregate_gate(22,lambda m,p:m['rows'][0].update(rejected=True)))
bad('modeled new negative dual disposition refuses',lambda:aggregate_gate(22,lambda m,p:m['rows'][34].update(verified=True)))
bad('wrong geometry positive replaced by negative',lambda:aggregate_gate(22,lambda m,p:(m['rows'][33].pop('verified'),m['rows'][33].update(rejected=True,reason='AssertionError [ERR_ASSERTION]'))))
bad('wrong geometry negative reason refuses',lambda:aggregate_gate(22,lambda m,p:m['rows'][34].update(reason='other')))
for flag in ['nativeMatteModeledFirstDrawOnly','foreignContextNoSample','originalDrawReturned']:
 bad('missing prior native seam flag '+flag,lambda flag=flag:aggregate_gate(22,lambda m,p:m['seam'].pop(flag)))
 bad('non-Boolean native seam flag '+flag,lambda flag=flag:aggregate_gate(22,lambda m,p:m['seam'].update({flag:1})))
bad('fractional-seeming seam count refuses',lambda:aggregate_gate(22,lambda m,p:m['seam'].update(originalCalls=4.0)))
source_tap='TAP version 13\n# tests 34\n# pass 34\n# fail 0\n'
good('exact unique current source 34-test TAP summary',lambda:u.source_test_log(source_tap))
for changed in ['32','33','35','34.0','true','34 ']:
 bad('wrong exact source count '+changed,lambda changed=changed:u.source_test_log(source_tap.replace('# tests 34','# tests '+changed)))
bad('old pass33 source count refuses',lambda:u.source_test_log(source_tap.replace('# pass 34','# pass 33')))
bad('duplicate summary count refuses',lambda:u.source_test_log(source_tap+'# tests 34\n'))
bad('duplicate malformed summary count refuses',lambda:u.source_test_log(source_tap+'# pass true\n'))
bad('source failure count refuses',lambda:u.source_test_log(source_tap.replace('# fail 0','# fail 1')))
print(json.dumps({'scope':'local QA modeled and genuine isolated HTTP fixture only; no browser/build','rows':rows},indent=2))
