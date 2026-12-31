#!/usr/bin/env python3
"""Typed modeled QA controls plus one genuine local loopback HTTP stream; never native Chromium."""
import copy,hashlib,json,pathlib,subprocess,tempfile,urllib.request
import validate as V
import importlib.util
spec=importlib.util.spec_from_file_location('ti2e_browser_qa',pathlib.Path(__file__).with_name('browser-qa.py'))
mod=importlib.util.module_from_spec(spec);spec.loader.exec_module(mod);Server=mod.Server
checks=[]
def yes(name,fn):
 fn();checks.append({'name':name,'accepted':True})
def no(name,fn):
 try:fn()
 except (AssertionError,KeyError,TypeError,ValueError):checks.append({'name':name,'accepted':False});return
 raise AssertionError('Adverse fixture was accepted: '+name)
# Source canonical fixture from immutable original reducer (not manual journal).
seed=json.loads(subprocess.check_output(['node',str(pathlib.Path(__file__).with_name('qa-seeds.mjs'))]))
assert len(seed)==14
raw=seed[1]['raw'];lease={'held':[{'name':V.KEY,'mode':'exclusive','clientId':'modeled-lease'}],'pending':[]}
url='http://127.0.0.1:12345'+V.ENTRY
frame={'url':url,'timeOrigin':1000,'at':9,'draw':6,'camera':{'uuid':'modeled-camera'},'scene':'modeled-scene','canvas':{'same':True,'id':'ti2-model','rect':[120,80,800,600]},'theme':'light','contextLost':False,'host':{'rect':[119,79,802,602],'owner':True,'contains':True,'className':'host','border':['1px']*4}}
a={'url':url,'timeOrigin':1000,'at':10,'raw':None,'writes':[],'events':[],'lease':lease,'dom':{'authority':'true','graphics':'true','theme':'light'},'frame':frame}
common={'trusted':True,'currentWindow':True,'url':url,'timeOrigin':1000,'primary':True,'canvas':True,'owner':True,'tag':'CANVAS','target':'ti2-model','pointerType':'mouse','pointerId':3,'button':0,'x':310,'y':420}
hover={**common,'id':1,'type':'pointermove','eventTime':11,'at':12,'buttons':0,'button':-1,'frame':{**frame,'at':12.1}}
pre={**a,'at':13,'frame':{**frame,'at':13},'events':[hover]}
down={**common,'id':2,'type':'pointerdown','eventTime':14,'at':15,'buttons':1,'frame':{**frame,'at':15.1}}
up={**common,'id':3,'type':'pointerup','eventTime':16,'at':17,'buttons':0,'frame':{**frame,'at':17.1}}
b={**pre,'at':20,'raw':raw,'events':[hover,down,up],'writes':[{'at':18,'prior':None,'raw':raw,'error':None}]}
g={'name':'native-Sealed_reticle','before':pre,'after':b,'point':[310,420],'hit':{'sourceUUID':'modeled-reticle','originalName':'Sealed_reticle','action':'measure','asset':'direct','world':[0.,0.,0.],'nodeIndex':1,'primitive':0,'faceIndex':2,'distance':.1},'events':[down,up],'action':'measure','geometry':'before-Sealed_reticle','approach':{'before':a,'after':pre,'events':[hover],'issueNs':100,'returnedNs':110,'observedNs':120},'drivers':{'downIssueNs':130,'downReturnNs':140,'upIssueNs':150,'upReturnNs':160,'observedNs':170}}
model={'before-Sealed_reticle':{'raw':None,'asset':'direct','view':'reticle','theme':'light','whole':False,'frame':{**frame,'at':10.1},'hits':[{'uuid':'modeled-reticle','source':'Sealed_reticle','action':'measure','asset':'direct','point':[310,420],'world':[0.,0.,0.],'nodeIndex':1,'primitive':0,'faceIndex':2,'distance':.1}]}}
yes('source-native-shaped-exact-original-owned-pair',lambda:V.source_tap(g,model))
for label,mut in [
 ('pointer-id-boolean',lambda z:z['after']['events'][1].update(pointerId=True)),
 ('button-boolean',lambda z:z['after']['events'][1].update(button=True)),
 ('wrong-mask',lambda z:z['after']['events'][1].update(buttons=3)),
 ('untrusted',lambda z:z['after']['events'][2].update(trusted=False)),
 ('foreign-target',lambda z:z['after']['events'][1].update(canvas=False)),
 ('wrong-current-window',lambda z:z['after']['events'][1].update(currentWindow=False)),
 ('foreign-doc-clock',lambda z:z['after']['events'][1].update(timeOrigin=1001)),
 ('future-event',lambda z:z['after']['events'][1].update(eventTime=16)),
 ('write-before-up',lambda z:z['after']['writes'][0].update(at=13)),
 ('wrong-write-prior',lambda z:z['after']['writes'][0].update(prior='wrong')),
 ('write-raw-mismatch',lambda z:z['after']['writes'][0].update(raw='wrong')),
 ('unknown-owner',lambda z:z['after']['lease']['held'][0].update(clientId='')),
 ('wrong-action-kind',lambda z:z.update(action='toggle')),
 ('wrong-source-nearest',lambda z:z['hit'].update(sourceUUID='foreign')),
 ('right-pair-event-alias',lambda z:z['after']['events'][2].update(button=2)),
 ('camera-changed',lambda z:z['after']['events'][2].update(frame={'camera':{'uuid':'foreign'},'canvas':frame['canvas']})),
 ('extra-hover',lambda z:z['after']['events'].insert(1,{**down,'type':'pointermove','buttons':0,'button':-1,'id':4,'at':14,'eventTime':13})),
 ('duplicate-event',lambda z:z['after']['events'].append(z['after']['events'][-1]))]:
 def bad(mut=mut):
  z=copy.deepcopy(g);mut(z);z['events']=copy.deepcopy(z['after']['events'][len(z['before']['events']):]);V.source_tap(z,model)
 no('source-'+label,bad)
for label,mut in [('missing-approach',lambda z:z.pop('approach')),('wrong-current-hover-clock',lambda z:z['approach'].update(observedNs=140)),('extra-approach-event',lambda z:z['approach']['events'].append(z['approach']['events'][0])),('wrong-native-hover-mask',lambda z:z['approach']['events'][0].update(buttons=1)),('wrong-source-frame',lambda z:z['approach']['before']['frame'].update(scene='foreign')),('click-driver-reversed',lambda z:z['drivers'].update(upIssueNs=129))]:
 def bad(mut=mut):
  z=copy.deepcopy(g);mut(z);V.source_tap(z,model)
 no('separate-'+label,bad)
def wrong_xy():
 z=copy.deepcopy(g);z['point']=[121,81]
 for e in [*z['after']['events'],*z['before']['events'],*z['approach']['events'],*z['approach']['after']['events'],*z['events']]:e['x'],e['y']=121,81
 V.source_tap(z,model)
no('coherent-foreign-action-point',wrong_xy);m=copy.deepcopy(model);m['before-Sealed_reticle']['raw']='other';no('wrong-native-model-raw',lambda:V.source_tap(g,m))
# Current actual-shaped pointer receipts model is deliberately fake scope; source original raw is not fabricated.
yes('same-current-event-prefix',lambda:V.same(a,{**a,'at':11}))
no('same-wrong-raw',lambda:V.same(a,{**a,'raw':'x'}))
no('same-foreign-document',lambda:V.same(a,{**a,'url':'other'}))
no('same-write-prefix',lambda:V.same(a,{**a,'writes':[{'raw':'x'}]}))
# A real isolated local HTTP stream and modeled independent native CDP/PW receipt fields.
# Exact server source request is real; the CDP/PW rows below are *modeled only*, not actual browser.
with tempfile.TemporaryDirectory(prefix='ti2e-local-qa-')as tmp:
 p=pathlib.Path(tmp);(p/'network').mkdir()
 # Server peer page is an existing harness route; actual simple local HTTP request.
 srv=Server(p)
 try:
  origin=srv.base;actual_url=origin+'/qa-peer.html'
  with urllib.request.urlopen(actual_url)as x:
   content=x.read();mime=x.headers['Content-Type'];assert x.status==200
 finally:srv.close()
 assert content==b'<!doctype html><html><title>Independent same-origin peer</title></html>'
 assert len(srv.rows)==1 and srv.rows[0]['status']==200 and srv.rows[0]['sha256']==V.H(content)
 (p/'network/body.bin').write_bytes(content);digest=V.H(content)
 body={'file':'network/body.bin','bytes':len(content),'sha256':digest,'observedNs':30}
 qid='modeled.1';document={'id':'frame','loaderId':'loader','url':actual_url}
 start={'requestId':qid,'request':{'url':actual_url,'method':'GET','headers':{'Accept':'*/*'}},'type':'Document','frameId':'frame','loaderId':'loader','timestamp':1}
 resp={'requestId':qid,'response':{'url':actual_url,'status':200,'headers':{'content-type':mime,'content-length':str(len(content))},'mimeType':mime.split(';')[0],'timing':{'requestTime':1,'receiveHeadersStart':1,'receiveHeadersEnd':2}},'type':'Document','frameId':'frame','loaderId':'loader','timestamp':1.003}
 finish={'requestId':qid,'timestamp':1.004};extra={'requestId':qid,'statusCode':200,'headers':{'content-type':mime,'content-length':str(len(content))}}
 cdp=[{'kind':'Network.requestWillBeSent','atNs':10,'value':start},{'kind':'Network.requestWillBeSentExtraInfo','atNs':10,'value':{'requestId':qid,'headers':{'Accept':'*/*'}}},{'kind':'Page.frameNavigated','atNs':11,'value':{'frame':document}},{'kind':'Network.responseReceivedExtraInfo','atNs':12,'value':extra},{'kind':'Network.responseReceived','atNs':13,'value':resp},{'kind':'Network.loadingFinished','atNs':14,'value':finish}]
 pw=[{'kind':'request','id':1,'url':actual_url,'method':'GET','type':'document','atNs':10,'frameMain':True,'frameParentNull':True,'framePageSame':True},{'kind':'response','id':1,'url':actual_url,'status':200,'atNs':13,'headers':{'content-type':mime}},{'kind':'finished','id':1,'atNs':14}]
 n={'label':'peer','errors':[],'console':[],'cdp':cdp,'nativeBodies':[{'id':qid,**body}],'pwBodies':[{'id':1,**body,'sameRequest':True}],'pw':pw,'scripts':[],'finalAudit':{'blobs':[]}}
 def replay(value):
  (p/'network.json').write_text(json.dumps([value]));return V.network_proof(p,origin,{},srv.rows)
 yes('genuine-loopback-body-modeled-pw-cdp-join',lambda:replay(n))
 (p/'network.json').write_text('[]');no('empty-native-network-roster',lambda:V.network_proof(p,origin,{},[]));
 no('missing-station-required-routes',lambda:V.route_roster('normal',[V.ENTRY]));no('wrong-case-label-route',lambda:V.route_roster('poison',V.STATIC_ROUTES+V.SOURCE_ROUTES));yes('exact-modeled-valid-station-route-roster',lambda:V.route_roster('normal',V.STATIC_ROUTES+V.SOURCE_ROUTES))
 for label,mut in [
  ('missing-native-finish',lambda x:x['cdp'].pop()),
  ('duplicate-native-start',lambda x:x['cdp'].insert(0,copy.deepcopy(x['cdp'][0]))),
  ('wrong-native-loader',lambda x:next(z for z in x['cdp']if z['kind']=='Network.responseReceived')['value'].update(loaderId='foreign')),
  ('native-finish-before-start',lambda x:next(z for z in x['cdp']if z['kind']=='Network.loadingFinished')['value'].update(timestamp=.5)),
  ('native-header-after-finish',lambda x:next(z for z in x['cdp']if z['kind']=='Network.responseReceived')['value']['response']['timing'].update(receiveHeadersEnd=100)),
  ('native-header-case-duplicate',lambda x:next(z for z in x['cdp']if z['kind']=='Network.responseReceivedExtraInfo')['value']['headers'].update({'Content-Type':mime})),
  ('wrong-native-body',lambda x:x['nativeBodies'][0].update(sha256='0'*64)),
  ('wrong-pw-frame',lambda x:x['pw'][0].update(frameMain=False)),
  ('wrong-pw-same-request',lambda x:x['pwBodies'][0].update(sameRequest=False)),
  ('missing-pw-ordinary',lambda x:x.update(pw=[],pwBodies=[]))]:
  def bad(mut=mut):
   x=copy.deepcopy(n);mut(x);replay(x)
  no('network-'+label,bad)
# Modeled trusted file identity/byte/custody joins (actual payload bytes from original source codec).
with tempfile.TemporaryDirectory(prefix='ti2e-chooser-model-')as tmp:
 p=pathlib.Path(tmp);f=p/'canonical.json';payload=raw.encode();f.write_bytes(payload);sha=V.H(payload)
 base={**a,'at':10,'events':[]};info={'id':1,'name':'canonical.json','size':len(payload),'type':'application/json','actualFile':True,'at':12,'sha256':sha,'completed':15}
 ev0={'id':1,'type':'input','trusted':True,'currentWindow':True,'owner':True,'tag':'INPUT','target':'ti2-file','url':url,'timeOrigin':1000,'eventTime':10.5,'at':11,'chooser':info}
 ev1={**ev0,'id':2,'type':'change','eventTime':12,'at':13,'chooser':{**info,'at':13.5,'completed':15.5}}
 click={'id':1,'type':'click','target':'ti2-file','owner':True,'currentWindow':True,'trusted':True,'tag':'INPUT','url':url,'timeOrigin':1000,'eventTime':10,'at':10.25};ev0['id']=2;ev1['id']=3;after={**base,'at':16,'events':[click,ev0,ev1]};z={'before':base,'after':after,'input':{'file':'canonical.json','name':'canonical.json','bytes':len(payload),'sha256':sha}}
 yes('chooser-original-source-byte-identity-modeled',lambda:V.chooser_proof(p,z))
 for name,mut in [('different-actual-file-id',lambda y:y['after']['events'][2]['chooser'].update(id=2)),('wrong-hash',lambda y:y['after']['events'][2]['chooser'].update(sha256='0'*64)),('wrong-native-file',lambda y:y['after']['events'][1]['chooser'].update(actualFile=False)),('wrong-size-boolean',lambda y:y['after']['events'][1]['chooser'].update(size=True)),('late-file-digest',lambda y:y['after']['events'][2]['chooser'].update(completed=20)),('missing-change',lambda y:y['after']['events'].pop()),('wrong-filename',lambda y:y['after']['events'][1]['chooser'].update(name='other'))]:
  def bad(mut=mut):
   y=copy.deepcopy(z);mut(y);V.chooser_proof(p,y)
  no('chooser-'+name,bad)
# Exact source grayscale raw bytes, modeled mark overlay; no actual display capture.
from PIL import Image
import base64
js="""import fs from 'node:fs';import * as solver from './public/equipment/12-02/reticle.mjs';import {createCodec} from './public/equipment-prototypes/12-02/current/session.mjs';const c=createCodec(solver,...['reference-plan.json','example-pitch.json','verification.json','vr-station.json','references.json'].map(n=>JSON.parse(fs.readFileSync('public/equipment/12-02/'+n))));const raw=c.appendRaw(c.blankRaw(),{action:'measure',value:null}),s=c.parseRaw(raw).state;console.log(JSON.stringify({raw,state:s,report:c.report(s),gray:Buffer.from(c.raster(s)).toString('base64')}))"""
q=json.loads(subprocess.check_output(['node','--input-type=module','-e',js],text=True));gray=base64.b64decode(q['gray']);assert len(gray)==400*256
with tempfile.TemporaryDirectory(prefix='ti2e-raster-model-')as tmp:
 p=pathlib.Path(tmp);raw=q['raw'];im=Image.frombytes('L',(400,256),gray);png=p/'source.png';im.save(png)
 pngbytes=png.read_bytes();rgba=bytearray(im.convert('RGBA').tobytes());result=q['report']['result'];x,y=result['peakColumnsPx'][0],result['row'];
 for k in result['peakColumnsPx']:
  for j in range(y-7,y+8):
   i=(400*j+round(k))*4;rgba[i:i+3]=bytes((167,109,52))
 (p/'marked.rgba').write_bytes(rgba)
 rr={'raw':raw,'measured':True,'file':'marked.rgba','sha256':V.H(rgba),'png':{'file':'source.png','bytes':len(pngbytes),'sha256':V.H(pngbytes)}}
 rawrows={raw:{'state':q['state'],'report':q['report'],'rasterSHA':V.H(gray)}}
 yes('raster-exact-source-marked-model',lambda:V.raster_proof(p,rr,rawrows))
 def altered(name,new,mut=lambda z:None):
  (p/'marked.rgba').write_bytes(new);z=copy.deepcopy(rr);z['sha256']=V.H(new);mut(z);no(name,lambda:V.raster_proof(p,z,rawrows));(p/'marked.rgba').write_bytes(rgba)
 base=im.convert('RGBA').tobytes();altered('raster-mark-missing',base)
 bad=bytearray(rgba);bad[0:3]=bytes((255,102,19));altered('raster-outside-source-peak',bad)
 bad=bytearray(rgba);bad[3]=0;altered('raster-nonopaque',bad)
 altered('raster-missing-native-png',rgba,lambda z:z.pop('png'));altered('raster-measured-flag-lie',rgba,lambda z:z.update(measured=False))
 bad=bytearray(rgba);i=(400*y+round(x))*4;bad[i:i+3]=bytes((4,230,20));altered('raster-wrong-source-marker-color',bad)
 bad=bytearray(rgba);base=im.convert('RGBA').tobytes();
 for j in range(y-7,y+8):
  i=(400*j+round(x))*4;bad[i:i+4]=base[i:i+4]
 altered('raster-one-peak-missing',bad)
# Small synthetic glyph image only, exact native-shaped CSS/glyph observations modeled.
with tempfile.TemporaryDirectory(prefix='ti2e-glyph-model-')as tmp:
 p=pathlib.Path(tmp);im=Image.new('RGB',(20,20),(20,20,20))
 for y in range(4,8):
  for x in range(4,8):im.putpixel((x,y),(230,220,190))
 f=p/'glyph.png';im.save(f);b=f.read_bytes()
 g={'name':'modeled-glyph','measurement':{'root':[20,20],'scroll':[0,0],'viewport':[20,20],'text':'A','font':'BTS Century','rect':[2,2,10,10],'rows':[],'glyphs':[{'text':'A','font':'BTS Century','rect':[3,3,7,7],'color':'rgb(230, 220, 190)','size':'14px','opacity':'1','disabled':False,'parent':'SPAN','backdrop':'rgb(20, 20, 20)'}]},'shot':{'file':'glyph.png','sha256':V.H(b),'viewport':{'width':20,'height':20}}}
 yes('glyph-exact-modeled-foreground',lambda:V.text_proof(p,g))
 for name,mut in [('wrong-ink',lambda z:z['measurement']['glyphs'][0].update(color='rgb(180, 0, 0)')),('foreign-text',lambda z:z['measurement']['glyphs'][0].update(text='B')),('missing-glyph',lambda z:z['measurement'].update(glyphs=[])),('clipped',lambda z:z['measurement']['glyphs'][0].update(rect=[18,3,7,7])),('font-size-boolean',lambda z:z['measurement']['glyphs'][0].update(size=True))]:
  def wrong(mut=mut):
   z=copy.deepcopy(g);mut(z);V.text_proof(p,z)
  no('glyph-'+name,wrong)
# Native-shaped modal/GL/peer/download controls. All modeled clock/event fields.
va={**a,'page':'normal','dom':{'authority':'true','graphics':'true','phase':'ready','asset':'direct','theme':'light','view':'whole','dialog':False},'modals':[],'storage':[],'blobs':[]}
vm={'name':'light-direct-whole','raw':None,'asset':'direct','view':'whole','theme':'light','whole':True,'frame':{**frame,'at':10.1},'hits':[None]*8+[{'uuid':'source'}]}
vg={'name':'visual-light-direct-whole','geometry':'light-direct-whole','audit':va,'shot':{'before':{**frame,'at':11},'after':{**frame,'at':12},'rawBefore':None,'rawAfter':None,'writesBefore':[],'writesAfter':[],'leaseBefore':lease,'leaseAfter':lease,'authorityBefore':'true','authorityAfter':'true'}}
yes('fixed-name-visual-current-modeled',lambda:V.visual_geometry(vg,{vm['name']:vm}))
for name,mut in [('wrong-view',lambda g,m:g['audit']['dom'].update(view='rear')),('wrong-theme',lambda g,m:m.update(theme='dark')),('wrong-whole-flag',lambda g,m:m.update(whole=False)),('empty-visual-lease',lambda g,m:g['audit'].update(lease={'held':[],'pending':[]})),('wrong-shot-raw',lambda g,m:g['shot'].update(rawAfter='foreign'))]:
 def bad(mut=mut):
  g,m=copy.deepcopy((vg,vm));mut(g,m);V.visual_geometry(g,{m['name']:m})
 no('visual-'+name,bad)
with tempfile.TemporaryDirectory(prefix='ti2e-native-controls-model-')as tmp:
 p=pathlib.Path(tmp);payload=raw.encode();(p/'good.json').write_bytes(payload)
 f={'file':'good.json','name':'good.json','bytes':len(payload),'sha256':V.H(payload)}
 mopen={'method':'showModal','at':12,'afterAt':12.1,'url':url,'timeOrigin':1000,'owner':True,'openBefore':False,'openAfter':True,'raw':None,'writes':0,'error':None}
 mo={**va,'at':13,'dom':{**va['dom'],'dialog':True},'modals':[mopen]}
 e={'id':1,'type':'click','target':'ti2-affirm','owner':True,'currentWindow':True,'trusted':True,'tag':'BUTTON','url':url,'timeOrigin':1000,'eventTime':14,'at':15}
 mc={'method':'close','at':16,'afterAt':16.1,'url':url,'timeOrigin':1000,'owner':True,'openBefore':True,'openAfter':False,'raw':None,'writes':0,'error':None}
 mb={**va,'at':18,'raw':raw,'events':[e],'writes':[{'at':17,'prior':None,'raw':raw,'error':None}],'modals':[mopen,mc]}
 z={'before':va,'open':mo,'after':mb,'input':f}
 yes('consent-current-trusted-modeled',lambda:V.consent_terminal(p,z,'ti2-affirm',True))
 for name,mut in [('untrusted-affirm',lambda z:z['after']['events'][0].update(trusted=False)),('missing-known-modal',lambda z:z['open'].update(modals=[])),('late-write',lambda z:z['after']['writes'][0].update(at=19)),('wrong-before-raw',lambda z:z['after']['writes'][0].update(prior='x')),('hidden-dialog-not-open',lambda z:z['open']['dom'].update(dialog=False))]:
  def bad(mut=mut):
   zz=copy.deepcopy(z);mut(zz);V.consent_terminal(p,zz,'ti2-affirm',True)
  no('modal-'+name,bad)
 (p/'journal.json').write_bytes(payload);db={'url':'blob:http://127.0.0.1:12345/actual-modeled-download','type':'application/json','size':len(payload),'created':14,'sha256':V.H(payload),'revoked':None}
 de={**e,'target':'ti2-download','eventTime':12.5,'at':13}
 da={**va,'raw':raw,'at':12};dz={**da,'at':16,'events':[de],'blobs':[db]}
 dr={'file':'journal.json','name':'12-02-inert-reticle-journal.json','bytes':len(payload),'sha256':V.H(payload),'raw':raw,'url':db['url'],'selector':'#ti2-download','before':da,'after':dz,'blob':db}
 yes('download-local-blob-identity-modeled',lambda:V.download_proof(p,dr,'#ti2-download'))
 for name,mut in [('foreign-url',lambda z:z.update(url='blob:http://other/unknown')),('wrong-blob-sha',lambda z:z['blob'].update(sha256='0'*64)),('untrusted-button',lambda z:z['after']['events'][0].update(trusted=False)),('old-blob-reused',lambda z:z['before'].update(blobs=[db])),('after-blob-sha-alias',lambda z:z['after']['blobs'][0].update(sha256='0'*64)),('before-native-click-blob',lambda z:(z['blob'].update(created=12.1),z['after']['blobs'][0].update(created=12.1)))]:
  def bad(mut=mut):
   z=copy.deepcopy(dr);z['blob']=copy.deepcopy(z['blob']);mut(z);V.download_proof(p,z,'#ti2-download')
  no('download-'+name,bad)
# Current typed native source events, not actual.
ge={**e,'target':'ti2-model','tag':'CANVAS','type':'webglcontextlost','canvas':True,'trusted':True}
gb={**va,'at':16,'events':[ge]}
yes('native-context-current-event-modeled',lambda:V.context_event(va,gb,'webglcontextlost',True))
no('old-synthetic-context-event-modeled',lambda:V.context_event(va,gb,'webglcontextlost',False))
st={'trusted':True,'currentWindow':True,'area':'local','url':url,'timeOrigin':1000,'key':V.KEY,'oldValue':None,'newValue':'bad','raw':'bad','eventTime':12,'at':13}
sb={**va,'at':14,'storage':[st],'raw':'bad'}
yes('current-peer-storage-modeled',lambda:V.storage_change(va,sb,None,'bad'))
no('wrong-storage-area-modeled',lambda:V.storage_change(va,{**sb,'storage':[{**st,'area':'session'}]},None,'bad'))
# Actual-shaped poisoned verified source refusal (no native actual).
pz={**va,'page':'poison','raw':None,'frame':None,'attachCount':0,'lease':{'held':[],'pending':[]},'dom':{'phase':'unknown','authority':'false','graphics':'false','canvasHidden':True,'chartHidden':True,'values':{'status':'Verified original Ti2 source unavailable. Reopen explicitly.'}}}
pr={**va,'page':'verified-reopen','timeOrigin':1001}
yes('exact-source-poison-withdraw-and-reopen-modeled',lambda:V.integrity_proof(pz,pr))
for name,mut in [('loading-not-withdrawn',lambda z,a:z['dom'].update(phase='loading')),('wrong-refusal-status',lambda z,a:z['dom']['values'].update(status='unknown')),('native-frame-exists',lambda z,a:z.update(frame=frame)),('hidden-but-still-lease',lambda z,a:z.update(lease=lease)),('reopen-raw-drift',lambda z,a:a.update(raw='foreign'))]:
 def bad(mut=mut):
  z,a=copy.deepcopy((pz,pr));mut(z,a);V.integrity_proof(z,a)
 no('poison-'+name,bad)
for case in V.CASES:
 g,m=V.rosters(case);assert g and m and len(set(g))==len(g)and len(set(m))==len(m)
 assert len(g)==(30 if case.startswith('visual_')else 24 if case.startswith('narrow_')else len(g))
yes('all-12-exact-modeled-case-rosters',lambda:None)
# Actual first run revealed a narrow JS JSON cross-decoder zero representation.
fa=copy.deepcopy(frame);fb=copy.deepcopy(frame);fa['camera']['projection']=[-0.0];fb['camera']['projection']=[0]
yes('model-frame-js-negative-zero-exact',lambda:V.current_frame(fa,fb,model=True))
no('native-native-frame-no-zero-type-waiver',lambda:V.current_frame(fa,fb))
fz=copy.deepcopy(fb);fz['host']['rect'][0]=0.0;fw=copy.deepcopy(fb);fw['host']['rect'][0]=0;no('model-noncamera-no-zero-type-waiver',lambda:V.current_frame(fz,fw,model=True))
for name,v in [('boolean-zero',False),('nonzero',1e-20),('string-zero','0')]:
 z=copy.deepcopy(fb);z['camera']['projection']=[v];no('model-frame-'+name,lambda z=z:V.current_frame(fa,z,model=True))
# Exact pinned browser text-body BOM representation; no generic MIME/body bypass.
orbit=(V.ROOT/'public/vendor/three/OrbitControls.js').read_bytes();suffix=orbit[3:]
yes('orbit-native-cdp-exact-decoded-bom',lambda:V.native_orbit_body(V.ORBIT_ROUTE,suffix,str(len(orbit)),False,cdp=True))
yes('orbit-native-pw-exact-decoded-bom',lambda:V.native_orbit_body(V.ORBIT_ROUTE,suffix,str(len(orbit))))
for name,raw,length,encoding in [('wrong-suffix',suffix[:-1]+b'x',str(len(orbit)),False),('wrong-length',suffix,str(len(suffix)),False),('wrong-encoding',suffix,str(len(orbit)),True),('boolean-not-false',suffix,str(len(orbit)),0),('full-body-not-decoded',orbit,str(len(orbit)),False)]:
 no('orbit-'+name,lambda raw=raw,length=length,encoding=encoding:V.native_orbit_body(V.ORBIT_ROUTE,raw,length,encoding,cdp=True))
def assert_same_other():assert V.native_orbit_body('/other.js',suffix,str(len(orbit)),False,cdp=True)==suffix
yes('other-routes-body-not-transformed',assert_same_other)
# Real callback helper modeled reentrant header resolution with retained
# response entry observed before a nested finish callback.
def callback_probe():
 rows=[{'kind':'request','id':1,'atNs':0}];request=object()
 class R:
  url='http://127.0.0.1/example';status=200
  def all_headers(self):
   assert [x['kind']for x in rows]==['request','response'] and type(rows[1]['atNs'])is int
   rows.append({'kind':'finished','id':1,'atNs':rows[1]['atNs']+1});return {'content-type':'text/plain'}
 r=R();r.request=request;mod.record_pw_response(rows,{request:1},r)
 assert [x['kind']for x in rows]==['request','response','finished']and rows[1]['headers']=={'content-type':'text/plain'}
yes('pw-response-entry-before-reentrant-header-completion',callback_probe)
# Separate verified main-frame loaders only for optional native favicon retry.
favs=[{'loader':'station-loader','frame':'main','document':V.ENTRY},{'loader':'peer-loader','frame':'main','document':'/qa-peer.html'}]
yes('lifecycle-native-favicon-two-distinct-doc-loaders',lambda:V.favicon_roster('lifecycle-origin','/favicon.ico',favs))
for n,z,lab,path in [('same-loader',[favs[0],{**favs[1],'loader':favs[0]['loader']}],'lifecycle-origin','/favicon.ico'),('different-frame',[favs[0],{**favs[1],'frame':'foreign'}],'lifecycle-origin','/favicon.ico'),('wrong-document',[favs[0],{**favs[1],'document':'/other'}],'lifecycle-origin','/favicon.ico'),('not-lifecycle',favs,'normal','/favicon.ico'),('unknown-path',favs,'lifecycle-origin','/other.ico'),('third-load',favs+[favs[0]],'lifecycle-origin','/favicon.ico')]:
 no('favicon-'+n,lambda z=z,lab=lab,path=path:V.favicon_roster(lab,path,z))
# Exact prospective first-natural successor branch identity. Old run remains RED.
identity={'case':'normal','external':{'GITHUB_RUN_ID':'modeled-run','GITHUB_RUN_ATTEMPT':'1','GITHUB_SHA':'modeled-head','GITHUB_REF':'refs/heads/equipment/qa-12-02-ti2e-residual-type-5ce42'}}
yes('inventory-exact-new-natural-branch',lambda:V.inventory_identity(identity,'normal','modeled-run','modeled-head'))
for name,ref in [('retired-first-branch','refs/heads/equipment/qa-12-02-ti2e-native-first'),('arbitrary-branch','refs/heads/equipment/other'),('missing-branch',None)]:
 z=copy.deepcopy(identity)
 if ref is None:del z['external']['GITHUB_REF']
 else:z['external']['GITHUB_REF']=ref
 no('inventory-'+name,lambda z=z:V.inventory_identity(z,'normal','modeled-run','modeled-head'))
z=copy.deepcopy(identity);z['external']['GITHUB_REF']='refs/heads/equipment/qa-12-02-ti2e-typography-native-second'
no('inventory-retired-second-branch',lambda:V.inventory_identity(z,'normal','modeled-run','modeled-head'))
print(json.dumps({'scope':'modeled typed QA controls and one genuine isolated local loopback HTTP stream; no native Chromium','checks':checks,'negative':sum(not q['accepted']for q in checks),'actualLocalStreams':1},separators=(',',':')))
