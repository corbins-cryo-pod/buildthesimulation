"""Controlled native-shaped receipt adversaries and genuine loopback HTTP only; no browser."""
import copy,struct,http.server,importlib.util,json,pathlib,tempfile,threading,urllib.request,subprocess,sys
from qa_orbit import *
from qa_scroll import verify_scroll,verify_alignment_scope,check_scope,scope_chain
ROOT=pathlib.Path(__file__).resolve().parent
def module(name,file):
 spec=importlib.util.spec_from_file_location(name,file);m=importlib.util.module_from_spec(spec);spec.loader.exec_module(m);return m
Q=module('capture',ROOT/'browser-qa.py');V=module('union',ROOT/'validate-union.py');checks=[]
def no(name,f):
 try:f()
 except (AssertionError,ValueError,KeyError,TypeError):checks.append({'name':name,'accepted':False});return
 raise AssertionError('Modeled contradiction accepted: '+name)
def yes(name,ok=True):
 assert ok;checks.append({'name':name,'accepted':True})
repo=(ROOT/'../../..').resolve();raw=(repo/'public/vendor/three/OrbitControls.js').read_bytes()
yes('original-pinned-raw',representation(raw,raw)=='exact-native-raw');yes('original-pinned-BOM-stripped',representation(raw[3:],raw)=='exact-pinned-BOM-stripped-native-text');yes('independent-pinned-both',V.orbit_actual(raw,raw,'exact-native-raw')and V.orbit_actual(raw[3:],raw,'exact-pinned-BOM-stripped-native-text'))
for label,b in [('wrong-prefix',raw[1:]),('changed-byte',raw[:-1]+b'Z'),('double-BOM',raw[:3]+raw),('arbitrary-other',b'text')]:
 no(label,lambda b=b:representation(b,raw));no('independent-'+label,lambda b=b:V.orbit_actual(b,raw,'exact-pinned-BOM-stripped-native-text'))
yes('exact-path-only',is_orbit('http://127.0.0.1:5678'+PATH)and not is_orbit('http://127.0.0.1:5678'+PATH+'?q=1')and not is_orbit('http://127.0.0.1:5678/vendor/other.js'))
headers={'content-type':'text/javascript; charset=utf-8','content-length':str(len(raw)),'cache-control':'no-store'}
for k,v in [('if-none-match','x'),('if-modified-since','y'),('range','bytes=0-1')]:no(k,lambda k=k,v=v:Q.strict_headers({k:v},headers,'text/javascript; charset=utf-8',len(raw)))
for k,v in [('content-type','text/plain'),('content-length','38794'),('content-encoding','gzip'),('cache-control','private')]:no(k,lambda k=k,v=v:Q.strict_headers({},headers|{k:v},'text/javascript; charset=utf-8',len(raw)))
locator=json.loads(subprocess.check_output(['node',str(ROOT/'locate-source.mjs'),str(repo/'public')]));base='http://127.0.0.1:12345';site=locator['solverBlob']['importOperand'];native={'type':'Script','initiator':{'type':'script','stack':{'callFrames':[{'url':base+locator['path'],'lineNumber':site['line']-1,'columnNumber':site['columnStart']-1,'scriptId':'7','functionName':'startV12'}]}}}
Q.solver_import_site(native,base,locator);V.solver_import_site(native,base,locator);yes('actual-shaped-exact-original-operand')
for k,v in [('url',base+locator['sourcePath']),('url',base+'/wrong.js'),('lineNumber',site['line']-2),('columnNumber',locator['solverBlob']['import']['columnStart']-1),('columnNumber',True),('functionName','foreign'),('functionName',''),('functionName',None),('functionName',True)]:
 z=copy.deepcopy(native);z['initiator']['stack']['callFrames'][0][k]=v;no('operand-'+k+str(v),lambda z=z:Q.solver_import_site(z,base,locator));no('union-operand-'+k+str(v),lambda z=z:V.solver_import_site(z,base,locator))
z=copy.deepcopy(native);del z['initiator']['stack']['callFrames'][0]['functionName'];no('missing-function',lambda:Q.solver_import_site(z,base,locator));no('union-missing-function',lambda:V.solver_import_site(z,base,locator))
class LocalHandler(Q.Handler):
 def log_message(self,fmt,*args):print('HTTP',fmt%args,file=sys.stderr)
with tempfile.TemporaryDirectory()as t:
 td=pathlib.Path(t);dist=td/'dist';dist.mkdir()
 for path in [Q.MODEL,PATH,Q.SOLVER]:
  f=dist/path.lstrip('/');f.parent.mkdir(parents=True,exist_ok=True);f.write_bytes((repo/'public'/path.lstrip('/')).read_bytes())
 manifest=Q.exact_utf8_manifest(dist);handler=lambda *a,**kw:LocalHandler(*a,directory=str(dist),utf8_manifest=manifest,**kw)
 s=http.server.ThreadingHTTPServer(('127.0.0.1',0),handler);s.favicon_receipts=[];s.favicon_active=0;s.favicon_lock=threading.Lock();s.orbit_receipts=[];s.orbit_active=0;s.orbit_seq=0;s.orbit_lock=threading.Lock();s.evidence_out=td;s.model=Q.ModelFixture(dist,'normal');th=threading.Thread(target=s.serve_forever,daemon=True);th.start()
 try:
  for path in [Q.MODEL,PATH,Q.SOLVER]:
   with urllib.request.urlopen('http://127.0.0.1:'+str(s.server_port)+path)as r:assert r.status==200 and r.read()==(dist/path.lstrip('/')).read_bytes()and r.headers['Cache-Control']=='no-store'
  assert len(s.orbit_receipts)==1 and s.orbit_receipts[0]['bodySHA256']==RAW_SHA and (td/s.orbit_receipts[0]['bodyFile']).read_bytes()==raw and s.orbit_receipts[0]['complete']is True;yes('genuine-localhost-raw-original-BOM-stream')
 finally:s.shutdown();s.server_close();th.join()
# Previously approved native Promise shape, prospective modeled controls only.
selector='#v12-host';box={'x':5,'y':20.5,'width':100,'height':80};v={'width':320,'height':100,'client':305,'dpr':1,'scrollX':0,'scrollY':10};afterbox=box|{'y':19.5};av=v|{'scrollY':11};owner={'selector':selector,'unique':True,'current':True,'ownerDocument':True,'connected':True,'sameCanvas':True,'canvasOwner':True,'sameStation':True,'stationOwner':True,'rootScrollOwner':True}
source={'authority':'true','phase':'ready','graphics':'true','status':'Exact inert source','values':{},'asset':'direct','view':'whole','controls':[],'card':'0','dialog':False,'theme':'light','canvas':{'hidden':False,'aria':'false','ready':'true','bitmap':[320,100]},'diagrams':[]}
matte={'drawOrdinal':6,'at':7,'method':'drawElements','sameContext':True,'theme':'light','palette':'#e8dfce','rgba':[struct.unpack('<f',struct.pack('<f',n/255))[0]for n in [232,223,206]]+[1]}
frame={'ordinal':1,'documentURL':base+Q.ROUTE,'timeOrigin':1000,'sceneUUID':'scene','cameraUUID':'camera','sourceRoot':'root','direct':'direct','history':'history','asset':'direct','view':'whole','theme':'light','authority':'true','phase':'ready','reads':4,'writes':0,'drawBefore':5,'drawAfter':8,'startedAt':6,'returnedAt':8,'matte':matte}
b={'url':base+Q.ROUTE,'timeOrigin':1000,'top':True,'box':box,'viewport':v,'owner':owner,'raw':None,'writes':[],'reads':4,'draws':8,'leases':[],'locks':{'held':[{'name':Q.KEY,'mode':'exclusive','clientId':'controlled'}],'pending':[]},'nativeLost':False,'source':source,'frame':frame,'at':10}
obs={'type':'object','sameRealmPrototype':True,'instanceOf':True,'intrinsicThen':'function then() { [native code] }','brandAccepted':True,'outcome':'fulfilled','fulfilledAt':13,'fulfilled':{'type':'object','plain':True,'keys':['interrupted'],'data':True,'valueType':'boolean','value':False,'writable':True,'enumerable':True,'configurable':True}}
a={'documentId':1000,'url':b['url'],'top':True,'from':[0,10],'requested':[0,11],'to':[0,11],'nativeFunction':'function scrollTo() { [native code] }','returnObservation':obs,'issuedAt':11,'returnedAt':12,'settledAt':15,'events':[{'isTrusted':True,'targetDocument':True,'targetWindow':False,'currentWindow':True,'documentId':1000,'scroll':[0,11],'at':14}]};x={'before':b,'action':a,'after':b|{'box':afterbox,'viewport':av,'at':16}}
assert verify_scroll(x,selector,box,v,afterbox,av);yes('modeled-brand-scroll-result')
for n,fn in [('bad-brand',lambda q:q['action']['returnObservation'].update(brandAccepted=False)),('thenable',lambda q:q['action']['returnObservation'].update(sameRealmPrototype=False)),('interrupted',lambda q:q['action']['returnObservation']['fulfilled'].update(value=True)),('scripted-native',lambda q:q['action'].update(nativeFunction='function scrollTo(){return "[native code]"}')),('stale-extra-field',lambda q:q['action'].update(returnedUndefined=True)),('untrusted',lambda q:q['action']['events'][0].update(isTrusted=False)),('bad-clock',lambda q:q['action']['returnObservation'].update(fulfilledAt=9)),('raw-drift',lambda q:q['after'].update(raw='other')),('foreign-owner',lambda q:q['after']['owner'].update(connected=False))]:
 z=copy.deepcopy(x);fn(z);no(n,lambda z=z:verify_scroll(z,selector,box,v,afterbox,av))
from qa_validation_cases import align_audit,exact_physical_roster,primary_stationary,image_verify,verify_image_roster,verify_native_frames
ident={'page':'page-1','document':1,'url':b['url'],'timeOrigin':1000};host={**ident,'hostBefore':50,'hostAfter':51}
scope=lambda n:{k:copy.deepcopy(b[k])for k in ['at','reads','writes','draws','leases','nativeLost','source','frame','locks']}|{'at':n}
initial,aligned,final=scope(9),scope(17),scope(18)
assert verify_alignment_scope(x,ident,host,initial,aligned,final);yes('modeled-same-doc-frame-align')
shot={'alignment':x,'documentBefore':ident};audit={**ident,'dom':source,'raw':None,'writes':[],'reads':4,'draws':8,'leases':[],'frameCustody':frame,'observedTime':9}
assert align_audit(shot,audit) is None;yes('modeled-case-bound-alignment')
for n,change in [
 ('coherent-foreign-doc',lambda r:[z.update(url=base+'/foreign')for z in [r['before'],r['after'],r['action']]]),
 ('coherent-native-lost',lambda r:[z.update(nativeLost=True)for z in [r['before'],r['after']]]),
 ('coherent-false-authority',lambda r:[z['source'].update(authority='false')for z in [r['before'],r['after']]]),
 ('coherent-other-lease',lambda r:[z['locks'].update(held=[{'name':Q.KEY,'mode':'exclusive','clientId':'outside'}])for z in [r['before'],r['after']]]),
 ('coherent-foreign-frame',lambda r:[z['frame'].update(documentURL=base+'/other')for z in [r['before'],r['after']]])
]:
 r=copy.deepcopy(x);change(r);no(n,lambda r=r:verify_alignment_scope(r,ident,host,initial,aligned,final))
for n,change in [('coherent-other-raw',lambda r:[z.update(raw='foreign')for z in [r['before'],r['after']]]),('coherent-other-lease-source',lambda r:[z.update(leases=[{'kind':'delivery','name':Q.KEY}])for z in [r['before'],r['after']]])]:
 r=copy.deepcopy(x);change(r);no(n,lambda r=r:align_audit({'alignment':r,'documentBefore':ident},audit))
def event(i,typ,button,buttons,pt=(200,300)):
 return {'nativeEventID':i,'type':typ,'pointerType':'mouse','trusted':True,'primary':True,'pointerId':7,'button':button,'buttons':buttons,'x':pt[0],'y':pt[1],'targetIsCurrentCanvas':True,'targetIsCanvas':True,'target':'v12-model','targetTag':'CANVAS','ownerDocument':True,'nativeLost':False,'frameID':1,'at':i+10}
d,m,n,u=event(1,'pointerdown',0,1),event(2,'pointermove',2,3),event(3,'pointermove',2,1),event(4,'pointerup',0,0);ev=[d,m,n,u]
def event_audit(e):
 c={'id':e['nativeEventID'],'type':e['type'],'trusted':True,'targetCanvas':True,'currentCanvas':True,'owner':True,'pointerId':7,'primary':True,'pointerType':'mouse','frameID':1,'x':e['x'],'y':e['y'],'button':e['button'],'buttons':e['buttons'],'nativeLost':False,'at':e['at']}
 return {'events':[e],'canvasEvents':[c],'observedTime':e['at'],'eventFrames':{'1':{'admitted':{'returnedAt':8}}}}
for e,typ,button,mask in [(d,'pointerdown',0,1),(m,'pointermove',2,3),(n,'pointermove',2,1),(u,'pointerup',0,0)]:primary_stationary(event_audit(e),e,typ,[200,300],7,button,mask)
exact_physical_roster(ev,ev,[200,300]);yes('modeled-exact-physical-mixed-right-source-point')
for label,delta in [('wrong-left-button',{'button':0}),('wrong-middle-button',{'button':1}),('shifted-actual-point',{'x':205,'y':309}),('wrong-pointer-id',{'pointerId':8}),('bool-primary',{'primary':1})]:
 e=m|delta;no(label,lambda e=e:primary_stationary(event_audit(e),e,'pointermove',[200,300],7,2,3))
extra=event(4,'pointercancel',-1,0);no('contradictory-extra-cancel',lambda:exact_physical_roster([d,m,n,extra,u],ev,[200,300]))
no('duplicate-native-up',lambda:exact_physical_roster([d,m,n,u,u],ev,[200,300]))
yes('modeled-exact-view-resize-pair',exact_physical_roster([d,u],[d,u],[200,300])is None)
no('view-resize-extra-down',lambda:exact_physical_roster([d,d,u],[d,u],[200,300]))
# Neutral scope explicitly has no frame or writer lease, even with lost context.
neu=copy.deepcopy(initial);neu.update(frame=None,nativeLost=True,locks={'held':[],'pending':[]});neu['source'].update(authority='false',phase='unknown',graphics='false',asset=None,view=None,values={'source':'—'},canvas={'hidden':True,'aria':'true','ready':None,'bitmap':[320,100]});assert check_scope(neu,ident)=='false';yes('modeled-neutral-no-claimed-source-frame')
badneu=copy.deepcopy(neu);badneu['frame']=frame;no('neutral-false-frame',lambda:check_scope(badneu,ident))
# Actual encoded local PNG fixture (not native browser). Independent true retained early case audit, exact crop shape and native-shaped event clocks.
from PIL import Image
import hashlib
H=lambda data:hashlib.sha256(data).hexdigest()
with tempfile.TemporaryDirectory()as root:
 td=pathlib.Path(root);(td/'images').mkdir();(td/'scroll-alignments').mkdir()
 def early_image(name,raw,idx):
  path='images/early-'+name+'.png';viewportPath=path.removesuffix('.png')+'-viewport.png';alignPath='scroll-alignments/early-'+name+'.json'
  doc={**ident,'page':'page-'+str(idx)};hostOwn={**doc,'hostBefore':50,'hostAfter':51}
  n=copy.deepcopy(neu);n.update(nativeLost=None,draws=0,at=9)
  anchor={**doc,'dom':copy.deepcopy(n['source']),'raw':raw,'writes':[],'reads':n['reads'],'draws':0,'leases':[],'frameCustody':None,'observedTime':9}
  r=copy.deepcopy(x);r['before'].update(n,at=10,raw=raw);r['after'].update(n,at=16,raw=raw)
  im=Image.new('RGB',(320,100));im.putdata([(i%255,(i//320)%255,111)for i in range(32000)]);im.save(td/viewportPath)
  clip=[5,19,105,100];im.crop(clip).save(td/path)
  (td/alignPath).write_text(json.dumps({'receipt':r,'owner':hostOwn}))
  z={'path':path,'viewportPath':viewportPath,'sha256':H((td/path).read_bytes()),'viewportSHA':H((td/viewportPath).read_bytes()),'size':[100,81],'viewport':av,'afterViewport':av,'documentBefore':doc,'documentAfter':doc,'selector':selector,'box':afterbox,'postBox':afterbox,'clip':clip,'initialBox':box,'initialViewport':v,'alignment':r,'alignmentPath':alignPath,'alignmentOwner':hostOwn,'anchor':anchor,'initialScope':n,'alignedScope':n|{'at':17},'finalScope':n|{'at':18},'glyphBefore':None,'glyphAfter':None}
  return z,anchor
 roster={};images=[]
 for i,(name,raw) in enumerate([('remove',None),('clear-A','retained-A'),('B-A','retained-A')],1):
  z,anchor=early_image(name,raw,i);images.append(z);roster['early-native-preflight-exact-body-'+name]={'image':z,'after':anchor}
 assert verify_image_roster(td,roster,'early',images)==3;yes('exact-early-encoded-PNG-with-external-case-audit')
 good=copy.deepcopy(images[0]);correct=roster['early-native-preflight-exact-body-remove']['after'];no('generic-alignment-with-no-external-anchor',lambda:image_verify(td,good))
 forged=copy.deepcopy(good);forged['alignment']['before']['raw']=forged['alignment']['after']['raw']='foreign unrelated raw';forged['anchor']['raw']='foreign unrelated raw'
 (td/forged['alignmentPath']).write_text(json.dumps({'receipt':forged['alignment'],'owner':forged['alignmentOwner']}))
 no('coherent-unrelated-early-raw-external-audit',lambda:image_verify(td,forged,correct))
 badG=copy.deepcopy(roster);badG['early-native-preflight-exact-body-remove']['image']=forged;no('coherent-forged-anchor-image-roster',lambda:verify_image_roster(td,badG,'early',[forged,*images[1:]]))
 (td/good['alignmentPath']).write_text(json.dumps({'receipt':good['alignment'],'owner':good['alignmentOwner']}))
 no('missing-named-early-image',lambda:verify_image_roster(td,roster,'early',images[1:]))
 no('duplicate-mismatched-early-image',lambda:verify_image_roster(td,roster,'early',[images[0],images[0],images[2]]))
 extra=td/'scroll-alignments/extra.json';extra.write_text('{}');no('unowned-alignment-receipt',lambda:verify_image_roster(td,roster,'early',images));extra.unlink()
 src=Image.open(td/good['path']).convert('RGB');reshaped=Image.frombytes('RGB',(8100,1),src.tobytes());reshaped.save(td/good['path']);bad=good|{'size':[8100,1],'sha256':H((td/good['path']).read_bytes())}
 no('identical-flattened-pixels-reshaped-native-crop',lambda:image_verify(td,bad,correct));src.save(td/good['path'])
 # Native-shaped clock fixtures isolate the matching audit and source current event, not a browser observation.
 e={'nativeEventID':1,'type':'pointerdown','trusted':True,'pointerId':7,'pointerType':'mouse','primary':True,'button':0,'buttons':1,'at':2,'eventTime':1.75,'frameID':None,'url':ident['url'],'timeOrigin':1000}
 c={'id':1,'type':'pointerdown','trusted':True,'pointerId':7,'pointerType':'mouse','primary':True,'button':0,'buttons':1,'at':2,'eventTime':1.75,'frameID':None,'documentURL':ident['url'],'timeOrigin':1000}
 a={'events':[e],'canvasEvents':[c],'eventFrames':{},'observedTime':3,'url':ident['url'],'timeOrigin':1000}
 assert verify_native_frames(td,{'controlled':a})==0;yes('native-shaped-canvas-clock-exact-tie')
 for label,t in [('future',99999),('boolean',True),('negative',-1),('before-global',1.9),('string','2'),('nan',float('nan'))]:
  z=copy.deepcopy(a);z['canvasEvents'][0]['at']=t;no('canvas-clock-'+label,lambda z=z:verify_native_frames(td,{'controlled':z}))
 p=copy.deepcopy(a);p['events']=[];p['canvasEvents'][0]['type']='pointerleave';assert verify_native_frames(td,{'controlled':p})==0;yes('native-shaped-separate-pointerleave-clock')
 p['canvasEvents'][0]['at']=99999;no('separate-pointerleave-future',lambda:verify_native_frames(td,{'controlled':p}));p['canvasEvents'][0]['at']=2;p['canvasEvents'][0]['documentURL']=base+'/foreign';no('separate-pointerleave-foreign-document',lambda:verify_native_frames(td,{'controlled':p}))
 w=event_audit(d);w['canvasEvents'][0]['at']=99999;no('selected-native-canvas-event-future',lambda:primary_stationary(w,d,'pointerdown',[200,300],7,0,1))
print(json.dumps({'scope':'modeled QA controls and genuine local HTTP fixture only; no actual Chrome','allPassed':True,'negativeCount':sum(not q['accepted']for q in checks),'checks':checks},indent=2))
