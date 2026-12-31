"""Controlled native-shaped receipt adversaries and genuine loopback HTTP only; no browser."""
import copy,struct,http.server,importlib.util,json,pathlib,tempfile,threading,urllib.request,subprocess,sys
from qa_orbit import *
from qa_scroll import verify_scroll,verify_alignment_scope,check_scope,scope_chain,MATTE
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
matte={'drawOrdinal':6,'at':7,'method':'drawElements','sameContext':True,'theme':'light','palette':'#e8dfce','rgba':MATTE['light'][:]}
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
# Exact historical source decoding and same-length poisoned last byte, controlled.
import gzip,base64
from unittest.mock import patch
from qa_geometry import run_geometry,geometry_payload
import qa_cases
rawHistory=(repo/'public/simulations/crystal-palace/working-models/12-01.glb.gz').read_bytes()
decoded=gzip.decompress(rawHistory)
yes('exact-original-compressed-history-and-decoded-byte-hash',H(rawHistory)=='30325c06e9ab44ef868d1bc4667421ef641675831f5703a8e676f0d8efdc8563'and len(decoded)==890088 and H(decoded)=='3b40d943c02388b856d6a00909600b7cc505f641c457cf64b3e6d165d1edf651')
yes('same-precise-poison-literal-all-three-bound',qa_cases.POISON_SHA==Q.POISON_SHA==V.POISON_SHA)
old=(repo/'public/equipment/12-01/zeiss-discovery-v12.glb').read_bytes();poison=old[:-1]+bytes([old[-1]^1]);V.poison_exact(old,poison);yes('exact-poison-byte-mutation')
no('wrong-poison-body',lambda:V.poison_exact(old,old))
# Actual closed/disarm method, isolated modeled exact closing receipt.
from types import SimpleNamespace
p=SimpleNamespace(is_closed=lambda:True);final={'page':'page-1','document':1,'phase':'final','group':'final','final':{'snapshot':{'pending':[],'failed':[],'faviconPending':[]}}}
class FakeClosed:
 pid=lambda self,p:'page-1'
 documents={'page-1':1};pages=[(p,None)];nativeOnlyReceipts=[final]
 model_transport_multiset=lambda self:[]
 nativeReceipts=[{'page':'page-1','document':1,'valid':False,'held':False,'label':'test','matched':[{'path':qa_cases.MODEL,'native':{'id':'one'},'sha256':qa_cases.POISON_SHA}]}]
assert qa_cases.Cases.closed_model_document(FakeClosed(),p,3,False)['closed']is True;yes('modeled-exact-poison-closed-document')
wrong=FakeClosed();wrong.nativeReceipts=copy.deepcopy(wrong.nativeReceipts);wrong.nativeReceipts[0]['matched'][0]['sha256']=qa_cases.MODEL_SHA
no('wrong-closed-poison-hash',lambda:qa_cases.Cases.closed_model_document(wrong,p,3,False))
# Same exact pinned Three-derived native matte; old hex normalization rejected.
for theme,palette,hexdata in [('light','#e8dfce',[232,223,206]),('dark','#302f2d',[48,47,45])]:
 z=copy.deepcopy(b);z['source']['theme']=z['frame']['theme']=theme;z['frame']['matte'].update(theme=theme,palette=palette,rgba=MATTE[theme][:]);assert check_scope(z,ident)=='true';yes('modeled-exact-r182-matte-'+theme)
 z['frame']['matte']['rgba']=[struct.unpack('<f',struct.pack('<f',n/255))[0]for n in hexdata]+[1];no('old-naive-matte-'+theme,lambda z=z:check_scope(z,ident))
# Exact real child exit and timeout pathways; controlled child, not Chrome.
payload={'native-shaped':True};seen=[]
with patch('qa_geometry.subprocess.run',return_value=subprocess.CompletedProcess(['node'],0,b'{"ok":true}',b'warning\n')) as child:
 assert run_geometry(payload,seen.append)=={'ok':True};assert child.call_count==1 and child.call_args.kwargs['input']==geometry_payload(payload).encode() and seen==[{'status':'completed','returncode':0,'stdoutBase64':'eyJvayI6dHJ1ZX0=','stderrBase64':'d2FybmluZwo='}]
yes('modeled-child-success-exact-input-output')
for label,response,exception in [('red',subprocess.CompletedProcess(['node'],1,b'partial',b'actual error'),subprocess.CalledProcessError),('timeout',subprocess.TimeoutExpired(['node'],120,output=b'partial',stderr=b'actual error'),subprocess.TimeoutExpired)]:
 seen=[];kwargs={'side_effect':response}if label=='timeout'else{'return_value':response}
 with patch('qa_geometry.subprocess.run',**kwargs):
  try:run_geometry(payload,seen.append)
  except exception:pass
  else:raise AssertionError('child refusal improperly accepted')
 assert len(seen)==1 and seen[0]['status']==('timeout'if label=='timeout'else'completed') and seen[0]['returncode']==(None if label=='timeout'else 1) and base64.b64decode(seen[0]['stdoutBase64'])==b'partial' and base64.b64decode(seen[0]['stderrBase64'])==b'actual error';yes('modeled-preserve-'+label+'-before-refusal')
# Real exact pinned source CPU model + existing verifier/child, no browser.
# Load unchanged original QA modeled shape definition, not its full test runner.
shape_source=(ROOT/'qa-static.mjs').read_text().split('const run=x=>',1)[0]
request=json.loads(subprocess.check_output(['node','--input-type=module','-'],input=(shape_source+"console.log(JSON.stringify(shape('direct','whole')));").encode(),cwd=ROOT))
g=request['geometry'];f=g['frame'];receipts=[]
replay=run_geometry(request,receipts.append)
assert replay['meshCount']==202 and replay['drawCount']==32 and len(receipts)==1 and receipts[0]['returncode']==0
audit={'url':f['documentURL'],'timeOrigin':f['timeOrigin'],'raw':g['raw'],'writes':[],'draws':g['draws'],'reads':g['reads'],'dom':{'authority':'true','graphics':'true','asset':request['asset'],'view':request['view'],'theme':f['admitted']['theme']},'frameCustody':{'sourceRoot':f['owner'],'cameraUUID':f['cameraUUID'],'sceneUUID':f['sceneUUID'],'ordinal':f['admitted']['ordinal'],'matte':f['nativeMatte']}}
inp=geometry_payload(request)
attempt={'audit':audit,'request':request,'input':inp,'inputSHA256':H(inp.encode()),**receipts[0]}
with tempfile.TemporaryDirectory() as td:
 root=pathlib.Path(td);(root/'geometry').mkdir();(root/'geometry-attempts').mkdir()
 (root/'geometry/direct-whole.json').write_text(json.dumps({'request':request,'replay':replay}))
 ap=root/'geometry-attempts/direct-whole.json';ap.write_text(json.dumps(attempt))
 roster={'modeled':{'file':'geometry/direct-whole.json','replay':replay}}
 assert verify_native_frames(root,roster)==1;yes('modeled-exact-geometry-attempt-current-frame-source')
 for section,key,value in [('frameCustody','sourceRoot','other'),('frameCustody','cameraUUID','foreign'),('frameCustody','sceneUUID','other'),('frameCustody','ordinal',999999),('dom','asset','history'),('dom','view','focus'),('dom','theme','dark')]:
  forged=copy.deepcopy(attempt);forged['audit'][section][key]=value;ap.write_text(json.dumps(forged))
  no('geometry-attempt-foreign-'+key,lambda:verify_native_frames(root,roster))
 # Type confusion cannot identify the current same ordinal or owner.
 for key,value in [('ordinal',True),('sourceRoot',None),('cameraUUID',1),('sceneUUID',False)]:
  forged=copy.deepcopy(attempt);forged['audit']['frameCustody'][key]=value;ap.write_text(json.dumps(forged))
  no('geometry-attempt-wrong-type-'+key,lambda:verify_native_frames(root,roster))
from qa_validation_cases import NARROW_WIDTHS,REQUIRED,verify_narrow_identity
partitions={}
for case,w in NARROW_WIDTHS.items():
 rawcount=12 if w==390 else 10
 partitions[case]={'names':list(REQUIRED[case]),'images':26,'raws':rawcount,'extra':{'nativeGeometryRecords':4,'metricViews':0,'nativeCharts':20,'nativeFooters':4,'nativeRawRows':rawcount}}
assert V.verify_narrow_union(partitions)=={'nativeCharts':80,'nativeFooters':16,'nativeGeometryRecords':16,'nativeRawRows':42,'semanticGroups':59,'nativeBodies':8,'nativeActionGroups':3,'shots':104}
yes('modeled-exact-original-width-partition-coverage')
for label,change in [
 ('missing-shard',lambda p:p.pop('narrow_1000')),
 ('extra-old-shard',lambda p:p.update(narrow=copy.deepcopy(p['narrow_320']))),
 ('duplicate-group',lambda p:p['narrow_320']['names'].append(p['narrow_320']['names'][0])),
 ('missing-1000-dark-body',lambda p:p['narrow_1000']['names'].remove('native-narrow-body-1000-dark')),
 ('wrong-shard-point',lambda p:p['narrow_320']['names'].append('native-chart-owned-point-left')),
 ('missing-point',lambda p:p['narrow_390']['names'].remove('native-chart-owned-point-left')),
 ('swapped-shards',lambda p:p.update(narrow_320=p['narrow_768'],narrow_768=p['narrow_320'])),
 ('missing-image',lambda p:p['narrow_320'].update(images=25)),
 ('boolean-image',lambda p:p['narrow_320'].update(images=True)),
 ('missing-source-geometry',lambda p:p['narrow_1000']['extra'].update(nativeGeometryRecords=3)),
 ('wrong-panel-count',lambda p:p['narrow_390']['extra'].update(nativeCharts=19))]:
 x=copy.deepcopy(partitions);change(x);no('narrow-coverage-'+label,lambda x=x:V.verify_narrow_union(x))

def modeled_narrow(case):
 w=NARROW_WIDTHS[case];doc={'url':base+Q.ROUTE,'timeOrigin':1000,'page':'page-1','document':1};g={}
 for name in REQUIRED[case]:
  parts=name.split('-')
  theme=parts[4] if name.startswith('native-narrow-') else 'dark'
  a={**doc,'dom':{'theme':theme,'scroll':{'inner':w,'root':w,'client':w,'body':w,'x':0,'documentX':0}}}
  def shot():return {'viewport':{'width':w},'afterViewport':{'width':w},'documentBefore':dict(doc),'documentAfter':dict(doc)}
  z={'before':copy.deepcopy(a),'after':copy.deepcopy(a)}
  if name.startswith('native-narrow-chart-'):z.update(width=w,theme=theme,index=int(parts[5]),charts=[{'shot':shot()},{'shot':shot()}])
  elif name.startswith('native-narrow-footer-'):z['footers']=[{'shot':shot()},{'shot':shot()}]
  elif name.startswith('native-narrow-body-'):z['shot']=shot()
  g[name]=z
 return g
for case in NARROW_WIDTHS:
 verify_narrow_identity(modeled_narrow(case),case);yes('modeled-exact-native-width-doc-'+case)
for label,change in [
 ('wrong-chart-index',lambda g:g['native-narrow-chart-390-light-0'].update(index=1)),
 ('wrong-chart-width',lambda g:g['native-narrow-chart-390-light-0'].update(width=320)),
 ('wrong-chart-theme',lambda g:g['native-narrow-chart-390-light-0'].update(theme='dark')),
 ('wrong-observed-width',lambda g:g['native-narrow-chart-390-light-0']['after']['dom']['scroll'].update(inner=320)),
 ('wrong-observed-theme',lambda g:g['native-narrow-body-390-dark']['before']['dom'].update(theme='light')),
 ('wrong-viewport',lambda g:g['native-narrow-footer-390-dark']['footers'][0]['shot']['viewport'].update(width=320)),
 ('wrong-native-shot-owner',lambda g:g['native-narrow-body-390-dark']['shot']['documentAfter'].update(document=2)),
 ('wrong-point-owner',lambda g:g['native-chart-owned-point-left']['after'].update(page='page-2')),
 ('wrong-native-owner-timeorigin',lambda g:g['native-narrow-footer-390-dark']['after'].update(timeOrigin=1001))]:
 z=modeled_narrow('narrow_390');change(z);no('narrow-identity-'+label,lambda z=z:verify_narrow_identity(z,'narrow_390'))

# Exact pinned source seed material used by existing original qa_cases.py.
seeds=json.loads(subprocess.check_output(['node',str(ROOT/'qa-seeds.mjs')]))
A=seeds['records']['finite-zoom-1'];B=seeds['records']['point'].encode('utf-8')
hostile=[b'\xef\xbb\xbf'+B,b'\xc3\x28',b' '+B,b'{"schema":"wrong",'+B[1:]]
statuses=['Import refused: Use exact BOM-free canonical UTF-8 journal bytes',"Import refused: Failed to execute 'decode' on 'TextDecoder': The encoded data was not valid.",'Import refused: Journal must be canonical and replay exactly','Import refused: Journal must be canonical and replay exactly']
with tempfile.TemporaryDirectory()as td:
 b=pathlib.Path(td);(b/'native-inputs').mkdir()
 def fixture():
  G={}
  for i,data in enumerate(hostile):
   name='bad-'+str(i)+'.json';rel='native-inputs/'+name;(b/rel).write_bytes(data)
   shared={'name':name,'size':len(data),'fileIdentity':i+2,'bytes':len(data),'sha256':H(data)}
   n=[dict(shared,type='input',trusted=True,at=2),dict(shared,type='change',trusted=True,at=3)]
   app=dict(shared,at=4,deferred=False,nativeResolvedAt=5)
   click={'type':'click','target':'v12-file','id':'v12-file','action':'file','nativeLost':False,'targetTag':'INPUT','targetIsOriginalAction':True,'ownerDocument':True,'currentWindow':True,'trusted':True,'at':1,'url':base+Q.ROUTE,'timeOrigin':1000}
   audit={'url':base+Q.ROUTE,'timeOrigin':1000,'page':'page-1','document':1,'raw':A,'writes':[],'dom':{'dialog':False,'status':statuses[i]},'observedTime':6,'fileEvents':copy.deepcopy(n),'files':[copy.deepcopy(app)],'events':[copy.deepcopy(click)]}
   G['invalid-before-consent-'+str(i)]={'file':{'input':rel,'bytes':len(data),'sha256':H(data),'native':n,'app':[app],'clicks':[click]},'audit':audit}
  (b/'marker.json').write_text(json.dumps({'raw':None,'rawMalformed':V.MARKER}))
  return G
 G=fixture();assert V.verify_markers_for_case(b,G,'consent',seeds)==1;yes('modeled-exact-two-hostile-marker-exceptions-only')
 for label,change in [
  ('renamed-path',lambda g:g['invalid-before-consent-0']['file'].update(input='native-inputs/bad-1.json')),
  ('wrong-native-receipt',lambda g:g['invalid-before-consent-1']['file']['native'][0].update(trusted=False)),
  ('wrong-file-id',lambda g:g['invalid-before-consent-1']['file']['app'][0].update(fileIdentity=999)),
  ('foreign-click',lambda g:g['invalid-before-consent-1']['file']['clicks'][0].update(targetIsOriginalAction=False)),
  ('wrong-chronology',lambda g:g['invalid-before-consent-1']['file']['app'][0].update(nativeResolvedAt=999)),
  ('wrong-raw',lambda g:g['invalid-before-consent-1']['audit'].update(raw='wrong')),
  ('wrong-write',lambda g:g['invalid-before-consent-1']['audit'].update(writes=[{'raw':'wrong'}])),
  ('wrong-dialog',lambda g:g['invalid-before-consent-1']['audit']['dom'].update(dialog=True)),
  ('wrong-refusal',lambda g:g['invalid-before-consent-1']['audit']['dom'].update(status='Unknown')),
  ('missing-native-join',lambda g:g['invalid-before-consent-1']['audit'].update(files=[]))]:
  z=fixture();change(z);no('hostile-marker-'+label,lambda z=z:V.verify_markers_for_case(b,z,'consent',seeds))
 z=fixture();(b/'native-inputs/bad-0.json').unlink();no('hostile-marker-missing-file',lambda:V.verify_markers_for_case(b,z,'consent',seeds))
 z=fixture();(b/'native-inputs/bad-1.json').write_bytes(b'\xc3\x29');no('hostile-marker-changed-bytes',lambda:V.verify_markers_for_case(b,z,'consent',seeds))
 z=fixture();no('hostile-marker-foreign-case',lambda:V.verify_markers_for_case(b,z,'normal',seeds))
 for name,data in [('native-inputs/bad-4.json',b'\xc3\x28'),('unrelated.json',b'\xef\xbb\xbf{}')]:
  z=fixture();p=b/name;p.write_bytes(data);no('hostile-marker-not-generic-exemption-'+name,lambda z=z:V.verify_markers_for_case(b,z,'consent',seeds));p.unlink()
 z=fixture();(b/'native-inputs/bad-2.json').write_bytes(b'\xc3\x28');no('hostile-marker-parseable-source-bad2-still-exact',lambda:V.verify_markers_for_case(b,z,'consent',seeds))
 z=fixture();(b/'marker.json').write_text(json.dumps({'raw':None,'rawMalformed':{'encoding':'UTF16LE-code-units','units':[1]}}));no('hostile-marker-wrong-existing-marker',lambda:V.verify_markers_for_case(b,z,'consent',seeds))

from qa_validation_cases import narrow_raw_ledger
# Actual original deterministic canonical source exercised, not actual browser.
prefix=(ROOT/'qa-seeds.mjs').read_text().split('const portable=',1)[0]
tail="""const actions=[{action:'select',value:1},{action:'select',value:2},{action:'select',value:3},{action:'select',value:4},{action:'cycle',value:null},{action:'select',value:1},{action:'select',value:2},{action:'select',value:3},{action:'select',value:4},{action:'point',value:[182,141]},{action:'point',value:[302,141]}];let r=null;console.log(JSON.stringify(actions.map(a=>r=codec.appendRaw(r,a))));"""
canonical=json.loads(subprocess.check_output(['node','--input-type=module','-'],input=(prefix+tail).encode(),cwd=ROOT));assert len(canonical)==11
def modeled_raw_shard(case):
 w=NARROW_WIDTHS[case];clock=100;seq=0;raw=None;ev=[];writes=[];actions={};G={};rows=[]
 doc={'url':'http://127.0.0.1:12345/equipment-prototypes/12-01/current/','timeOrigin':1000,'page':'page-1','document':1}
 def snap(theme,index,frameTheme=None):
  nonlocal clock
  clock+=10
  frame={'sourceRoot':'original-root','cameraUUID':'original-camera','sceneUUID':'original-scene','direct':'original-direct','history':'original-history','documentURL':doc['url'],'timeOrigin':1000,'authority':'true','phase':'ready','asset':'direct','view':'whole','theme':frameTheme or theme,'ordinal':seq+1,'writes':len(writes),'drawAfter':32*(seq+1),'reads':100+seq,'startedAt':seq*10+1,'returnedAt':seq*10+2}
  return {**doc,'observedTime':clock,'hostObservedAt':clock,'raw':raw,'writes':copy.deepcopy(writes),'events':copy.deepcopy(ev),'canvasEvents':[],'eventFrames':{},'reads':100+seq,'draws':32*(seq+1),'frameCustody':frame,'dom':{'scroll':{'inner':w},'authority':'true','graphics':'true','phase':'ready','asset':'direct','view':'whole','theme':theme,'card':str(index)}}
 def native(kind,label,tag,value,trust=True,chart=None,x=None,y=None,buttons=0):
  clock0=clock+len(ev)-native.baseline+1
  return {'nativeEventID':len(ev)+1,'type':kind,'action':label,'id':'v12-'+label,'target':'v12-'+label,'targetIsOriginalAction':True,'targetTag':tag,'ownerDocument':True,'currentWindow':True,'nativeLost':False,'trusted':trust,'value':value,'url':doc['url'],'timeOrigin':doc['timeOrigin'],'eventTime':clock0,'at':clock0,'targetChart':chart,'pointerType':'mouse','primary':True,'pointerId':7,'buttons':buttons,'x':x,'y':y}
 def control(theme,index,oldindex,action,value):
  nonlocal raw,seq
  a=snap(theme,oldindex,'light'if seq==4 else None);native.baseline=len(ev)
  ev.append(native('change'if action=='select'else'click','card'if action=='select'else'cycle','SELECT'if action=='select'else'BUTTON',str(value)if action=='select'else''))
  raw=canonical[seq];seq+=1;writes.append({'raw':raw,'error':None,'at':clock+3});f=snap(theme,index)
  actions[seq]={'before':a,'after':f,'action':action,'value':value};rows.append({'name':'page-1-doc-1-'+action+'-'+str(seq),'kind':'canonical','raw':raw})
 def group(kind,theme,index=None):
  a=snap(theme,4 if index is None else index);f=snap(theme,4 if index is None else index);name='native-narrow-'+kind+'-'+str(w)+'-'+theme+(''if index is None else '-'+str(index));G[name]={'before':a,'after':f}
 for theme in ['light','dark']:
  if theme=='dark':control(theme,0,4,'cycle',None)
  for index in range(5):
   if index:control(theme,index,index-1,'select',index)
   group('chart',theme,index)
  for kind in ['footer','body']:group(kind,theme)
 if w==390:
  for side,pt in [('left',[182,141]),('right',[302,141])]:
   a=snap('dark',4);native.baseline=len(ev);d=native('pointerdown',side,'svg',None,chart=side,x=pt[0],y=pt[1],buttons=1);ev.append(d);u=native('pointerup',side,'svg',None,chart=side,x=pt[0],y=pt[1],buttons=0);ev.append(u)
   raw=canonical[seq];seq+=1;writes.append({'raw':raw,'error':None,'at':clock+3});f=snap('dark',4)
   G['native-chart-owned-point-'+side]={'before':a,'after':f,'events':copy.deepcopy([d,u]),'rect':{'x':0,'y':0,'width':480,'height':320},'point':pt}
   rows.append({'name':'native-chart-point-'+side,'kind':'canonical','raw':raw})
  a=snap('dark',4);native.baseline=len(ev);d=native('pointerdown','left','svg',None,trust=False,chart='left',x=5,y=5,buttons=1);ev.append(d);u=native('pointerup','left','svg',None,trust=False,chart='left',x=5,y=5,buttons=0);ev.append(u);f=snap('dark',4)
  G['native-chart-synthetic-refused']={'before':a,'after':f,'events':copy.deepcopy([d,u])}
 rows.append({'name':'narrow-final-'+str(w),'kind':'canonical','raw':raw});return G,rows,actions
for case in NARROW_WIDTHS:
 G,rr,ar=modeled_raw_shard(case);assert narrow_raw_ledger(G,case,rr,ar)==(12 if case=='narrow_390'else 10);yes('modeled-exact-current-native-narrow-raw-ledger-'+case)
for label,change in [
 ('old-foreign-page-single-row',lambda G,r,a:r.__setitem__(slice(None),[{'name':'page-2-doc-1-select-1','kind':'canonical','raw':r[0]['raw']}])),
 ('same-page-single-row',lambda G,r,a:r.__setitem__(slice(None),r[:1])),
 ('duplicate-row',lambda G,r,a:r.append(copy.deepcopy(r[0]))),
 ('wrong-row-order',lambda G,r,a:r.__setitem__(slice(0,2),[r[1],r[0]])),
 ('wrong-row-kind',lambda G,r,a:r[0].update(kind='corrupt')),
 ('wrong-row-raw',lambda G,r,a:r[0].update(raw=r[1]['raw'])),
 ('wrong-group-chart-raw',lambda G,r,a:G['native-narrow-chart-390-light-1']['before'].update(raw=r[1]['raw'])),
 ('wrong-final-row-raw',lambda G,r,a:r[-1].update(raw=r[0]['raw'])),
 ('wrong-final-row-name',lambda G,r,a:r[-1].update(name='narrow-final-320')),
 ('missing-action-receipt',lambda G,r,a:a.pop(4)),
 ('wrong-action-value',lambda G,r,a:a[1].update(value=True)),
 ('foreign-action-source',lambda G,r,a:a[1]['after']['frameCustody'].update(sourceRoot='foreign')),
 ('foreign-action-owner',lambda G,r,a:a[1]['after'].update(page='page-2')),
 ('wrong-action-phase',lambda G,r,a:a[1]['after']['dom'].update(phase='unknown')),
 ('untrusted-native-action',lambda G,r,a:a[1]['after']['events'][-1].update(trusted=False)),
 ('wrong-native-point-raw',lambda G,r,a:G['native-chart-owned-point-left']['after'].update(raw=r[0]['raw']))]:
 G,rr,ar=modeled_raw_shard('narrow_390');change(G,rr,ar);no('narrow-exact-raw-'+label,lambda G=G,rr=rr,ar=ar:narrow_raw_ledger(G,'narrow_390',rr,ar))
# Existing updated partitions fixture already includes raw counts and nativeRawRows
# extra; two new independent aggregate conditions (both exact same case).
x=copy.deepcopy(partitions);x['narrow_320']['raws']=1;no('narrow-coverage-too-small-raw-shard',lambda:V.verify_narrow_union(x))
x=copy.deepcopy(partitions);x['narrow_390']['extra']['nativeRawRows']=10;no('narrow-coverage-missing-native-point-raws',lambda:V.verify_narrow_union(x))

# New exact survey custody tests. These are deterministic modeled shapes
# of the retained native file/audit join, not actual browser evidence.
from qa_validation_cases import SURVEY_ROSTER,verify_survey_pairs
def modeled_survey_pair(plan):
 prefix,asset,view,node,action=plan;url='http://127.0.0.1:12345/equipment-prototypes/12-01/current/';raw=canonical[0]
 pt=[200,301] if node is None else [210,302]
 source={'asset':asset,'node':120 if node is None else node,'primitive':0,'uuid':'source-'+prefix,'source':True,'authored':False,'name':prefix,'action':action,'value':None,'face':1,'world':[0,0,0]}
 selected={'x':200.4,'y':300.6,'hit':copy.deepcopy(source)}if node is None else {'x':pt[0],'y':pt[1],'hit':copy.deepcopy(source)}
 rect={'x':30,'y':40,'w':800,'h':600};bitmap=[800,600];camera={'projection':[1,2,3],'zoom':1}
 frame={'documentURL':url,'timeOrigin':1000,'owner':'original-root','sceneUUID':'original-scene','cameraUUID':'original-camera','direct':'original-direct','anchor':'original-anchor','history':'original-history','camera':camera,'nativeMatte':[0.4,0.5,0.6,1],'admitted':{'ordinal':7,'phase':'ready','theme':'light','authority':'true','asset':asset,'view':view,'raw':raw}}
 audit=lambda t:{'url':url,'timeOrigin':1000,'page':'page-1','document':1,'observedTime':t,'hostObservedAt':t+100,'raw':raw,'reads':16,'draws':7,'writes':[],'events':[],'canvasEvents':[],'eventFrames':{},'leases':[{'kind':'acquired','at':5}], 'dom':{'authority':'true','graphics':'true','asset':asset,'view':view,'theme':'light','phase':'ready'},'frameCustody':{'sourceRoot':'original-root','ordinal':7}}
 geom=lambda t:{'frame':copy.deepcopy(frame),'raw':raw,'reads':16,'draws':7,'writes':0,'bitmap':bitmap[:],'currentRect':copy.deepcopy(rect),'at':t,'nativeLost':False,'contextSame':True}
 survey_geo=geom(11);target_geo=geom(21);owner_geo=geom(22)
 req=lambda g,grid,target,queries:{'geometry':g,'asset':asset,'view':view,'isFixed':True,'queries':queries,'grid':grid,'target':target}
 common={'asset':asset,'view':view,'isFixed':True,'sourceRoot':'original-root','sceneUUID':'original-scene','cameraUUID':'original-camera','frame':7,'camera':camera,'rect':rect,'bitmap':bitmap}
 samples=[{'x':i,'y':i,'hit':None}for i in range(441)];samples[220]=selected
 if node is None:
  samples[110]={'x':110.2,'y':110.7,'hit':copy.deepcopy(source)};samples[330]={'x':330.2,'y':330.7,'hit':copy.deepcopy(source)}
 sr={**common,'samples':samples,'targets':[]if node is None else [selected],'queries':[]}
 tr={**common,'samples':[],'targets':[],'queries':[{'x':pt[0],'y':pt[1],'hit':copy.deepcopy(source)}]}
 s={'request':req(survey_geo,True,node,[]),'replay':sr};t={'request':req(target_geo,False,None,[pt]),'replay':tr}
 a,f=audit(10),audit(20);sa={'audit':a,'request':s['request']};ta={'audit':f,'request':t['request']}
 own={'url':url,'timeOrigin':1000,'x':pt[0],'y':pt[1],'id':None,'sameCanvas':True,'ownerDocument':True,'connected':True,'pointOwned':True,'nativeLost':False,'canvasID':'v12-model','canvasCount':1,'held':[{'name':'bts.12-01.inert-stereo-journal.v1','mode':'exclusive','clientId':'native-client'}],'pending':[],'dpr':1,'bitmap':bitmap,'rect':rect,'geometry':owner_geo,'at':23}
 z={'survey':{'file':'geometry/'+prefix+'-survey.json','replay':sr},'initial':{'file':'geometry/'+prefix+'-target.json','replay':tr},'surveyAudit':a,'before':f,'owner':own,'source':source}
 return copy.deepcopy((z,s,t,sa,ta))
def modeled_survey_case(b,case):
 b.mkdir(exist_ok=True);(b/'geometry').mkdir(exist_ok=True);(b/'geometry-attempts').mkdir(exist_ok=True)
 for d in ['geometry','geometry-attempts']:
  for f in (b/d).glob('*.json'):f.unlink()
 G={}
 for n,plan in SURVEY_ROSTER[case].items():
  z,s,t,sa,ta=modeled_survey_pair(plan);G[n]=z
  for k,r,attempt in [('survey',s,sa),('initial',t,ta)]:
   path=z[k]['file'];(b/path).write_text(json.dumps(r));(b/path.replace('geometry/','geometry-attempts/',1)).write_text(json.dumps(attempt))
 return G
with tempfile.TemporaryDirectory()as tmp:
 b=pathlib.Path(tmp)
 for c in SURVEY_ROSTER:
  G=modeled_survey_case(b,c);yes('modeled-exact-survey-target-roster-'+c,verify_survey_pairs(b,G,c)==len(SURVEY_ROSTER[c]))
 case='pointer';label='native-original-zoom'
 for name,mutate in [
  ('missing-survey',lambda G:G[label].pop('survey')),
  ('missing-survey-audit',lambda G:G[label].pop('surveyAudit')),
  ('wrong-survey-name',lambda G:G[label]['survey'].update(file=G['native-original-oculars']['survey']['file'])),
  ('cross-survey-complete',lambda G:G[label].update(survey=G['native-original-oculars']['survey'],surveyAudit=G['native-original-oculars']['surveyAudit'])),
  ('duplicate-survey-group',lambda G:G.update(extra=G[label])),
  ('wrong-owner-projection',lambda G:G[label]['owner']['geometry']['frame'].update(camera={'projection':[3,2,1],'zoom':1})),
  ('wrong-native-lookup',lambda G:G[label]['owner'].update(pointOwned=False)),
  ('wrong-native-coordinate',lambda G:G[label]['owner'].update(x=211)),
  ('wrong-native-owner',lambda G:G[label]['owner']['geometry']['frame'].update(owner='foreign')),
  ('wrong-native-lock',lambda G:G[label]['owner']['held'][0].update(mode='shared')),
  ('missing-original-source',lambda G:G[label].pop('source')),
  ('missing-native-owner',lambda G:G[label].pop('owner')),
  ('false-source-identity',lambda G:G[label]['source'].update(uuid='foreign'))]:
  G=modeled_survey_case(b,case);mutate(G);no('survey-exact-'+name,lambda G=G:verify_survey_pairs(b,G,case))
 for name,path in [('missing-survey-file','geometry/zoom-survey.json'),('missing-survey-attempt','geometry-attempts/zoom-survey.json'),('missing-target-attempt','geometry-attempts/zoom-target.json')]:
  G=modeled_survey_case(b,case);(b/path).unlink();no('survey-exact-'+name,lambda G=G:verify_survey_pairs(b,G,case))
 def file_mutation(kind,mut):
  G=modeled_survey_case(b,case);z=G[label];path=z[kind]['file'];attempt=path.replace('geometry/','geometry-attempts/',1);v=json.loads((b/path).read_text());a=json.loads((b/attempt).read_text())
  mut(z,v,a);(b/path).write_text(json.dumps(v));(b/attempt).write_text(json.dumps(a));return G
 def coherent_raw(z,v,a):
  wrong=canonical[1];z['surveyAudit']['raw']=wrong;a['audit']['raw']=wrong;v['request']['geometry']['raw']=wrong;v['request']['geometry']['frame']['admitted']['raw']=wrong;a['request']=v['request']
 def coherent_source(z,v,a):
  v['replay']['sourceRoot']='foreign';z['survey']['replay']['sourceRoot']='foreign';v['request']['geometry']['frame']['owner']='foreign';a['request']=v['request'];z['surveyAudit']['frameCustody']['sourceRoot']='foreign';a['audit']['frameCustody']['sourceRoot']='foreign'
 def coherent_point(z,v,a):
  v['replay']['targets'][0]['x']=211;z['survey']['replay']['targets'][0]['x']=211
 def coherent_lease(z,v,a):
  a['audit']['leases']=[];z['surveyAudit']['leases']=[]
 def wrong_grid(z,v,a):
  v['request']['grid']=False;a['request']=v['request']
 for name,mut in [('cross-raw-coherent',coherent_raw),('cross-source-coherent',coherent_source),('wrong-coordinate-coherent',coherent_point),('cross-lease-coherent',coherent_lease),('wrong-survey-grid',wrong_grid)]:
  G=file_mutation('survey',mut);no('survey-exact-'+name,lambda G=G:verify_survey_pairs(b,G,case))
 G=modeled_survey_case(b,case);z=G['native-original-history-passive'];p=b/z['survey']['file'];v=json.loads(p.read_text());v['replay']['samples'][220]['x']=201.4;z['survey']['replay']['samples'][220]['x']=201.4;p.write_text(json.dumps(v));no('survey-exact-history-middle-rounding',lambda:verify_survey_pairs(b,G,case))
print(json.dumps({'scope':'modeled QA controls and genuine local HTTP fixture only; no actual Chrome','allPassed':True,'negativeCount':sum(not q['accepted']for q in checks),'checks':checks},indent=2))
