import json,time,math,pathlib,hashlib
from playwright.sync_api import expect
KEY="bts.12-01.inert-stereo-journal.v1"
ROUTE="/equipment-prototypes/12-01/current/"
MODEL="/equipment/12-01/zeiss-discovery-v12.glb"
MODEL_SHA="ddbe57602e80ed06cdc4cf10aeed7b3b31d2720810c7f79a9f7d40bdca7eff13"
POISON_SHA='538b6efa3a312f50eef4c4b406a85a295f6d5e8a89bd9f4dc614621211df8fce'
SOLVER_SHA="ce6d4e45d96c62f89fc574f5267785177e38b15610a4c42daf87b61877bf5471"
UNITS=[65,0,55296,66,56320,13,10]
MARKER={"encoding":"UTF16LE-code-units","units":UNITS}
SHA=lambda b:hashlib.sha256(b).hexdigest()
ACT=lambda a,v=None:"#v12-"+a

class Cases:
 def early(self):
  A,B=self.seed('A'),self.seed('B')
  for name,ops,expected in [('remove',[{'raw':None}],None),('clear-A',[{'clear':True},{'raw':A}],A),('B-A',[{'raw':B},{'raw':A}],A)]:
   p=self.open(boot=True);p.wait_for_function("()=>window.__v12QA.sources.some(x=>x.path.endsWith('/zeiss-discovery-v12.glb')&&x.nativeResolved&&x.nativeSHA256&&x.waiting&&!x.delivered)&&window.__v12QA.sources.length===1",timeout=90000)
   p.evaluate('async()=>{await document.fonts.ready;return true}');a=self.audit(p);m=next(x for x in a['sources']if x['path']==MODEL)
   assert m['nativeSHA256']==MODEL_SHA and m['nativeBytes']==328472 and m['bodyCalls']==1 and m['sameOriginalResponse'] and not m['appDigestCalls'] and not m['delivered'] and not a['leases'] and a['contexts']==0 and a['reads']>0 and not a['writes'] and a['raw']==A
   fonts=p.evaluate("()=>({status:document.fonts.status,faces:[...document.fonts].map(x=>({family:x.family,status:x.status})),heading:getComputedStyle(document.querySelector('#v12-custody h2')).fontFamily,body:getComputedStyle(document.body).fontFamily})");assert fonts['status']=='loaded'
   native=self.named_source_http(p,a,'early-held-'+name,held=True);peerSetupStartedAt=time.monotonic();assert native['completedAt']<=peerSetupStartedAt;self.add_peer(p);p.evaluate('()=>window.__v12QA.installTail()')
   p.evaluate("({key,b})=>{window.__v12QA.peerOps([{key:'qa-unrelated',raw:'other'},{area:'session',raw:b}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}",{'key':KEY,'b':B})
   p.wait_for_function("()=>window.__v12QA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__v12QA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
   inert=self.audit(p);assert inert['dom']['phase']=='loading' and inert['reads']==native['beforePeer']['reads'] and not inert['writes'] and inert['contexts']==0
   peerStartedAt=time.monotonic();assert native['completedAt']<=peerStartedAt;peer=p.evaluate('ops=>window.__v12QA.safe(window.__v12QA.peerOps(ops))',ops);peerFinishedAt=time.monotonic();assert peer['distinct']and peer['rows'][-1]['rawAfter']==expected
   p.wait_for_function("()=>window.__v12QA.dom().phase==='unknown'&&window.__v12QA.storageTail.some(x=>x.isTrusted&&x.area==='local'&&(x.key===null||x.key==='bts.12-01.inert-stereo-journal.v1'))")
   pending=self.audit(p);self.neutral(pending);assert pending['raw']==expected and pending['reads']==inert['reads'] and not pending['writes'] and pending['contexts']==0 and not pending['leases']
   m=next(x for x in pending['sources']if x['path']==MODEL);assert m['waiting']and not m['delivered']and not m['appDigestCalls'];lease=self.lease(p);assert lease['acquired']and lease['distinct']
   p.evaluate('()=>window.__v12QA.bootRelease()');p.wait_for_function("()=>window.__v12QA.sources.length===1&&window.__v12QA.sources.every(x=>x.delivered)");p.evaluate('()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))')
   final=self.audit(p);self.neutral(final);assert final['raw']==expected and final['reads']==pending['reads'] and not final['writes'] and final['contexts']==final['draws']==0 and not final['leases']
   m=next(x for x in final['sources']if x['path']==MODEL);assert m['nativeHashAt']<=m['releasedAt']<=m['deliveredAt'] and m['sameNativeBuffer'] and not m['appDigestCalls'] and 'appDigestHex'not in m
   assert not any(x['type']=='text/javascript'for x in final['blobs']);self.record('early-'+name,expected);self.group('early-native-preflight-exact-body-'+name,fonts=fonts,fontScope='native CSS/font readiness while actual model ArrayBuffer held',native=native,before=a,inert=inert,pending=pending,peer=peer,peerSetupStartedAt=peerSetupStartedAt,peerStartedAt=peerStartedAt,peerFinishedAt=peerFinishedAt,lease=lease,after=final,image=self.shot(p,'early-'+name,'#v12-host',anchor=final));self.close(p)
  p=self.open(seed=None,boot=True);p.wait_for_function("()=>window.__v12QA.sources.some(x=>x.path.endsWith('/zeiss-discovery-v12.glb')&&x.nativeHashAt&&x.waiting&&!x.delivered)&&window.__v12QA.sources.length===1");native=self.named_source_http(p,self.audit(p),'early-held-benign',held=True)
  peerSetupStartedAt=time.monotonic();assert native['completedAt']<=peerSetupStartedAt;self.add_peer(p);peerStartedAt=time.monotonic();assert peerSetupStartedAt<=peerStartedAt;peer=p.evaluate('()=>window.__v12QA.holdPeerLease()');peerFinishedAt=time.monotonic();assert peer['distinct']and peer['acquired'];before=self.audit(p);assert before['raw'] is None and before['reads']>0 and not before['writes']and not before['leases']and before['contexts']==0
  p.evaluate('()=>window.__v12QA.bootRelease()');self.ready(p,False);p.wait_for_function("()=>window.__v12QA.leases.some(x=>x.kind==='native-offer'&&x.name===null)");a=self.audit(p);assert a['raw']is None and a['dom']['phase']=='ready' and not a['writes'];p.evaluate('()=>window.__v12QA.peerLeaseRelease()');self.record('early-blank-readonly',None);self.group('early-benign-blank-native-peer-readonly',peer=peer,before=before,audit=a,native=native,peerSetupStartedAt=peerSetupStartedAt,peerStartedAt=peerStartedAt,peerFinishedAt=peerFinishedAt);self.close(p)
  for deny in ['read','accessor']:
   p=self.open(deny=deny);p.wait_for_function("()=>window.__v12QA.dom()?.phase==='unknown'",timeout=120000);a=self.audit(p);self.neutral(a);assert a['raw']==A and not a['writes']and not a['leases'] and not a['sources']and a['contexts']==a['draws']==0 and a['attachment']=={'count':0,'contextCount':0} and not any(x['type']=='text/javascript'for x in a['blobs'])
   if deny=='read':assert a['reads']==1 and len(a['readTrace'])==1 and self.base+self.locator['path'] in a['readTrace'][0]['stack']
   else:assert a['reads']==0 and any(self.base+self.locator['path']in x['stack']for x in a['accessorFaults'])
   native=self.named_source_http(p,a,'initial-'+deny+'-denied-no-source',denied=True);lease=self.lease(p);assert lease['distinct']and lease['acquired'];final=self.audit(p);assert not final['sources']and final['reads']==a['reads'];self.record('initial-'+deny+'-denied-A',A);self.group('initial-exact-'+deny+'-denial-before-source',audit=a,final=final,native=native,lease=lease);self.close(p)

 def healthy_shared(self,p):
  n=p.evaluate('window.__v12QA.callbacks.length');self.theme(p)
  p.wait_for_function("n=>window.__v12QA.callbacks.slice(n).some(x=>x.after.draws>x.before.draws)",arg=n,timeout=90000)
  rows=p.evaluate('n=>window.__v12QA.safe(window.__v12QA.callbacks.slice(n))',n);a=next(x for x in rows if x['after']['draws']>x['before']['draws'])
  assert a['receiverWindow']is True and a['arity']==1 and a['error'] is None and a['after']['raw']==a['before']['raw'] and a['after']['writes']==a['before']['writes']
  self.group('healthy-original-shared-'+str(len(self.groups)),callback=a);return a['ordinal']

 def arm_shared(self,p,ordinal,peer=None,loss=False):
  n=p.evaluate('window.__v12QA.callbacks.length');p.evaluate("([ordinal,peer,loss])=>{const q=window.__v12QA;q.arm={ordinal,themeNumber:q.themeNumber+1,peer,loss}}",[ordinal,peer,loss]);self.theme(p)
  p.wait_for_function("n=>window.__v12QA.callbacks.slice(n).some(x=>x.adversary!==null)",arg=n,timeout=90000)
  a=p.evaluate("n=>window.__v12QA.safe(window.__v12QA.callbacks.slice(n).find(x=>x.adversary!==null))",n);self.save('armed-'+str(len(self.groups))+'.json',a);return a

 def shared_refusal(self,x,loss=False):
  b,a=x['before'],x['after'];assert b['dom']['authority']=='true' and not b['dom']['canvas']['hidden'] and b['dom']['canvas']['display']!='none'
  assert x['receiverWindow']is True and x['arity']==1 and x['error'] is None and a['draws']==b['draws'] and a['writes']==b['writes'] and a['raw']==b['raw'] and a['storageCount']==b['storageCount']
  assert a['dom']['authority']=='false' and a['dom']['canvas']['hidden'] and a['dom']['canvas']['display']=='none';assert (a['reads']==b['reads'] if loss else a['reads']>b['reads'])
  if loss:assert x['adversary']['actualLost'] and a['nativeLoss']==b['nativeLoss']==0

 def shared(self):
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);p.locator('#v12-model').scroll_into_view_if_needed();prior=self.shot(p,'shared-prior','#v12-host',anchor=self.groups[-1]['callback']['after'])
  B=self.seed('B');a=self.arm_shared(p,ordinal,[{'raw':B}]);self.shared_refusal(a);assert a['adversary']['peer']['rows'][0]['rawAfter']==B
  after=self.audit(p);self.neutral(after);assert after['raw']==B and self.lease(p)['acquired'];self.record('shared-B',after['raw'])
  self.group('actual-original-shared-stale-before-getter',callback=a,after=after,pixels=self.neutral_pixels(p,'shared-neutral',prior));self.close(p)

 def authority(self):
  A,B=self.seed('A'),self.seed('B')
  for name,ops in [('B-A',[{'raw':B},{'raw':A}]),('clear-A',[{'clear':True},{'raw':A}])]:
   p=self.open();priorAudit=self.ready(p);self.add_peer(p)
   if name=='clear-A':
    n=len(self.audit(p)['timers']);old=self.audit(p);assert old['dom']['theme']=='light'
    assert self.theme(p)=='dark';p.wait_for_function("n=>window.__v12QA.timers.slice(n).some(x=>x.deliveries===1&&x.after)",arg=n,timeout=90000)
    new=self.audit(p);priorAudit=new;rows=new['timers'][n:];assert new['raw']==old['raw'] and not new['writes'] and new['dom']['authority']=='true' and rows and all(x['error'] is None for x in rows)
    self.group('healthy-deferred-theme-native-task',before=old,after=new,timers=rows)
   p.locator('#v12-model').scroll_into_view_if_needed();prior=self.shot(p,name+'-prior','#v12-host',anchor=priorAudit);p.evaluate('()=>window.__v12QA.installTail()')
   denial=p.evaluate('()=>window.__v12QA.denyFresh()');assert denial['name']=='SecurityError'
   peer=p.evaluate('ops=>window.__v12QA.safe(window.__v12QA.peerOps(ops))',ops)
   p.wait_for_function("()=>window.__v12QA.dom().phase==='unknown'&&window.__v12QA.storageTail.some(x=>x.phase==='noncapture-after-theme'&&x.isTrusted)")
   after=self.audit(p);pre=next(e for e in after['storageEvents']if e['isTrusted']and e['area']=='local'and(e['key'] is None if name=='clear-A' else e['newValue']==B))
   same=[pre]+[x for x in after['storageTail']if x['sequence']==pre['sequence']]
   lease=self.lease(p);pixels=self.neutral_pixels(p,name+'-neutral',prior);final=self.audit(p)
   data={'priorAudit':priorAudit,'peer':peer,'denial':denial,'orderedEvent':same,'after':after,'final':final,'lease':lease,'pixels':pixels};self.save('authority-'+name+'-preassert.json',data)
   assert peer['distinct'] and peer['rows'][-1]['rawAfter']==A and [x['phase']for x in same]==['capture-before-source','capture-after-source','noncapture-after-theme']
   assert all(x['isTrusted']and x['targetIsWindow']and x['currentTargetIsWindow']and x['eventPhase']==2 and x['area']=='local' and x['raw']==A and x['reads']==pre['reads']and x['draws']==pre['draws']and x['writes']==0 for x in same)
   for x in same[1:]:self.neutral({'dom':x['dom']})
   assert final['raw']==A and not final['writes'] and final['reads']==pre['reads'] and final['draws']==pre['draws'] and lease['acquired'] and lease['distinct']
   assert len(final['readTrace'])==pre['reads'] and not final['timerOverflow']
   if name=='clear-A':
    pending=[x for x in final['timers']if x['scheduled']['sequence']==pre['sequence']]
    # Actual listener scheduling order is observed, not assumed. If an
    # observer queued before capture, that exact native task must be canceled.
    assert all(x['cancel'] and x['cancel']['sourceMatch'] and x['deliveries']==0 and x['scheduled']['at']<=x['cancel']['at']<=same[1]['at']for x in pending)
    n=len(final['timers']);assert self.theme(p)=='dark';p.evaluate("()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))");retiredPixels=self.neutral_pixels(p,'retired-theme-neutral',prior);r=self.audit(p);self.neutral(r)
    assert len(r['timers'])==n
    assert r['reads']==final['reads'] and r['draws']==final['draws'] and r['writes']==final['writes'] and r['raw']==A
    self.group('retired-native-theme-no-rearm',pending=pending,before=final,after=r,pixels=retiredPixels)
   self.record('authority-'+name,A);self.group('captured-'+name,**data);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate("({key,b})=>{window.__v12QA.peerOps([{area:'session',raw:b},{key:'qa-unrelated',raw:'other'}]);window.dispatchEvent(new StorageEvent('storage',{key,newValue:b,storageArea:localStorage}));}",{'key':KEY,'b':B})
  p.wait_for_function("()=>window.__v12QA.storageEvents.some(x=>x.isTrusted&&x.area==='session')&&window.__v12QA.storageEvents.some(x=>x.isTrusted&&x.key==='qa-unrelated')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes']==a['writes'] and not self.lease(p)['acquired'];self.group('foreign-session-synthetic-inert',audit=b);self.close(p,native_only='last-inert-close')

 def file(self,p,data,name,wait_app=True):
  f=self.out/'native-inputs'/name;f.parent.mkdir(parents=True,exist_ok=True)
  with f.open('xb') as stream:stream.write(data)
  assert f.read_bytes()==data;start=self.audit(p)
  with p.expect_file_chooser(timeout=30000) as fc:self.click(p,'#v12-file')
  fc.value.set_files(str(f.resolve()))
  p.wait_for_function("n=>['input','change'].every(t=>window.__v12QA.fileEvents.some(x=>x.name===n&&x.type===t&&x.sha256))&&window.__v12QA.files.some(x=>x.name===n&&x.sha256)",arg=name,timeout=90000)
  a=self.audit(p);native=[x for x in a['fileEvents']if x['name']==name];app=[x for x in a['files'][len(start['files']):]if x['name']==name]
  receipt={'input':str(f.relative_to(self.out)),'bytes':len(data),'sha256':SHA(data),'native':native,'app':app,'clicks':[x for x in a['events'][len(start['events']):]if x['id']=='v12-file'and x['type']=='click']}
  self.save('file-'+name+'.json',receipt)
  assert len(native)==2 and [x['type']for x in native]==['input','change']and all(x['trusted']and x['sha256']==SHA(data)and x['bytes']==len(data)for x in native) and len(app)==1 and app[0]['sha256']==SHA(data)
  assert native[0]['fileIdentity']==native[1]['fileIdentity']==app[0]['fileIdentity']
  assert len(receipt['clicks'])==1 and receipt['clicks'][0]['trusted'] and receipt['clicks'][0]['at']<=native[0]['at']<=native[1]['at']<=app[0]['at']
  return receipt

 def consent(self):
  A,B,C=map(self.seed,['A','B','C']);data=B.encode('utf-8')
  p=self.open();a=self.ready(p);p.locator('#v12-file').set_input_files({'name':'synthetic.json','mimeType':'application/json','buffer':data})
  p.wait_for_function("()=>window.__v12QA.fileEvents.filter(x=>x.name==='synthetic.json').length===2")
  b=self.audit(p);assert not any(x['trusted']for x in b['fileEvents']if x['name']=='synthetic.json') and len(b['files'])==len(a['files']) and not b['dom']['dialog'] and b['raw']==A and b['writes']==a['writes'];self.group('untrusted-buffer-inert',audit=b)
  for i,z in enumerate([b'\xef\xbb\xbf'+data,b'\xc3\x28',b' '+data,b'{"schema":"wrong",'+data[1:]]):
   r=self.file(p,z,'bad-'+str(i)+'.json');p.wait_for_function("()=>document.getElementById('v12-status').textContent.includes('Import refused')")
   b=self.audit(p);assert b['raw']==A and not b['writes'] and not b['dom']['dialog'];self.group('invalid-before-consent-'+str(i),file=r,audit=b)
  r=self.file(p,data,'valid-B.json');expect(p.locator('#v12-consent')).to_be_visible();self.click(p,'#v12-affirm')
  p.wait_for_function('r=>window.__v12QA.raw()===r',arg=B);b=self.audit(p);assert len(b['writes'])==1 and any(x['trusted']and x['id']=='v12-affirm'for x in b['events']);self.record('imported-B',B);self.group('actual-trusted-file-affirm',file=r,audit=b)
  equal=self.file(p,data,'valid-same-B.json');expect(p.locator('#v12-consent')).to_be_visible();mid=self.audit(p);assert mid['raw']==B and mid['writes']==b['writes'];self.click(p,'#v12-affirm');p.wait_for_function("n=>window.__v12QA.writes.length===n+1",arg=len(mid['writes']));same=self.audit(p);assert same['raw']==B and len(same['writes'])==len(mid['writes'])+1;self.group('actual-same-byte-valid-import-affirm',before=b,file=equal,consent=mid,after=same);self.close(p)
  p=self.open();priorAudit=self.ready(p);self.add_peer(p);prior=self.shot(p,'consent-before','#v12-host',anchor=priorAudit);r=self.file(p,data,'stale-open.json');expect(p.locator('#v12-consent')).to_be_visible()
  peer=p.evaluate('v=>window.__v12QA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__v12QA.dom().phase==='unknown'&&!document.getElementById('v12-consent').open");b=self.audit(p);self.neutral(b);assert peer['rows'][-1]['rawAfter']==C and b['raw']==C and not b['writes']and self.lease(p)['acquired'];self.record('consent-peer-C',C);self.group('actual-stale-open-consent-withdraw',file=r,peer=peer,audit=b,priorAudit=priorAudit,pixels=self.neutral_pixels(p,'consent-stale-neutral',prior));self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);p.evaluate('()=>window.__v12QA.deferFile=true');r=self.file(p,data,'deferred-B.json');p.wait_for_function('()=>window.__v12QA.fileGate!==null')
  peer=p.evaluate('v=>window.__v12QA.peerOps([{raw:v}])',C);p.wait_for_function("()=>window.__v12QA.dom().phase==='unknown'");p.evaluate('()=>window.__v12QA.fileGate()');p.evaluate('()=>new Promise(r=>setTimeout(()=>setTimeout(r,0),0))')
  b=self.audit(p);self.neutral(b);assert b['raw']==C and not b['writes'] and not b['dom']['dialog']and self.lease(p)['acquired'];self.record('deferred-C',C);self.group('actual-deferred-file-stale',file=r,peer=peer,audit=b);self.close(p)
  p=self.open(seed=None,units=UNITS);p.wait_for_function("()=>window.__v12QA.dom()?.phase==='corrupt'&&document.getElementById('v12-download').disabled===false",timeout=120000)
  self.source_evidence(p,'readable-corrupt-source');before=self.audit(p);assert before['raw'] is None and before['rawMalformed']==MARKER and before['units']==UNITS and not before['writes']
  export,z=self.download(p,'#v12-download','forensic.utf16le');assert z==b''.join(x.to_bytes(2,'little')for x in UNITS);after=self.audit(p);assert after['rawMalformed']==MARKER and after['units']==UNITS and not after['writes']
  expect(p.locator('#v12-repair')).to_be_enabled();pre=self.audit(p);assert pre['rawMalformed']==MARKER and pre['units']==UNITS and not pre['writes']
  for k,a in [('corrupt-original',before),('corrupt-after-download',after),('corrupt-before-repair',pre)]:self.record(k,a['rawMalformed'],'corrupt')
  self.save('forensic-pre-repair.json',{'before':before,'afterDownload':after,'preRepair':pre,'exactDownload':export})
  self.click(p,'#v12-repair');expect(p.locator('#v12-consent')).to_be_visible();self.click(p,'#v12-affirm');p.wait_for_function('r=>window.__v12QA.raw()===r',arg=self.seed('blank'))
  b=self.ready(p);assert len(b['writes'])==1 and b['raw']==self.seed('blank');self.record('explicit-repair',b['raw']);self.group('exact-UTF16-forensic-repair',export=export,audit=b);self.close(p)
  p=self.open(seed='cap159');a=self.ready(p);assert a['raw']==self.seed('cap159');expect(p.locator(ACT('cycle'))).to_be_disabled();b=self.trusted_action(p,'seal');assert b['raw']==self.seed('cap160')and len(b['writes'])==1;expect(p.locator(ACT('cycle'))).to_be_disabled();self.group('actual-cap159-160-seal-reserve',audit=b);self.close(p)
  p=self.open();a=self.ready(p);self.add_peer(p);quota=p.evaluate('()=>window.__v12QA.fullQuota()');assert quota['next']=='QuotaExceededError';self.click(p,ACT('cycle'));p.wait_for_function("()=>document.getElementById('v12-status').textContent.includes('Storage write refused')")
  b=self.audit(p);assert b['raw']==A and b['dom']['authority']=='true' and b['writes'][-1]['error']=='QuotaExceededError';self.record('quota-prior-A',b['raw']);self.group('actual-origin-quota-no-commit',quota=quota,audit=b);self.close(p)

 def gl(self):
  p=self.open();a=self.ready(p);p.evaluate("""()=>{const c=document.getElementById('v12-model');c.dispatchEvent(new Event('webglcontextlost',{cancelable:true}));c.dispatchEvent(new Event('webglcontextrestored'))}""");self.healthy_shared(p);b=self.audit(p);assert b['raw']==a['raw'] and b['writes']==a['writes'] and b['dom']['authority']=='true'and b['dom']['contextLost'] is False;self.group('synthetic-loss-inert-native-healthy',audit=b);self.close(p)
  p=self.open();self.ready(p);self.add_peer(p);ordinal=self.healthy_shared(p);quota=p.evaluate('()=>window.__v12QA.fullQuota()');assert quota['next']=='QuotaExceededError';p.locator('#v12-model').scroll_into_view_if_needed();prior=self.shot(p,'GL-before','#v12-host',anchor=self.groups[-1]['callback']['after']);x=self.arm_shared(p,ordinal,loss=True);self.shared_refusal(x,True)
  p.wait_for_function("()=>window.__v12QA.events.some(e=>e.type==='webglcontextlost'&&e.id==='v12-model'&&e.trusted)",timeout=90000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes'] and self.lease(p)['acquired'];self.record('native-loss-A',a['raw']);self.group('true-pre-event-and-native-loss-no-write',quota=quota,callback=x,audit=a,pixels=self.neutral_pixels(p,'GL-neutral',prior))
  p.evaluate('()=>window.__v12QA.lossExtension.restoreContext()');p.wait_for_function("()=>window.__v12QA.events.some(e=>e.type==='webglcontextrestored'&&e.id==='v12-model'&&e.trusted)",timeout=90000)
  b=self.audit(p);self.neutral(b);assert b['raw']==a['raw'] and not b['writes'] and b['dom']['contextLost']is False and self.lease(p)['acquired'];self.group('true-native-restored-withdrawn',audit=b);self.close(p)

 def closed_model_document(self,p,closedAt,valid):
  pid=self.pid(p);doc=self.documents[pid];assert p.is_closed() and all(x.is_closed()for x,_ in self.pages)
  final=[x for x in self.nativeOnlyReceipts if (x['page'],x['document'],x['phase'])==(pid,doc,'final')];assert len(final)==1 and not final[0]['final']['snapshot']['pending']and not final[0]['final']['snapshot']['failed']and not final[0]['final']['snapshot']['faviconPending']
  rows=[x for x in self.nativeReceipts if (x['page'],x['document'])==(pid,doc)and x['valid']is valid and not x['held']];assert len(rows)==1;models=[x for x in rows[0]['matched']if x['path']==MODEL];assert len(models)==1 and len({x['native']['id']for x in models})==1 and all(x['sha256']==(MODEL_SHA if valid else POISON_SHA)for x in models)
  return {'page':pid,'document':doc,'closed':True,'allPriorClosed':True,'closedAt':closedAt,'finalGroup':final[0]['group'],'namedReceipt':rows[0]['label'],'modelNativeIDs':[x['native']['id']for x in models],'transport':self.model_transport_multiset()}

 def integrity(self):
  p=self.open();a=self.ready(p);r=self.source_evidence(p,'exact-direct-native-source');assert a['raw']==self.seed('A');self.record('integrity-valid',a['raw']);self.group('one-exact-direct-source-and-solver-Blob',evidence=r,audit=a);self.close(p);closedAt=time.monotonic();self.server.model.arm(self.closed_model_document(p,closedAt,True))
  p=self.open(tamper=True,boot=True);p.wait_for_function("()=>window.__v12QA.sources.some(x=>x.path.endsWith('/zeiss-discovery-v12.glb')&&x.nativeHashAt&&x.waiting&&!x.delivered)&&window.__v12QA.sources.length===1",timeout=120000)
  held=self.named_source_http(p,self.audit(p),'poison-held-native',held=True,valid=False);releasedStartedAt=time.monotonic();assert held['completedAt']<=releasedStartedAt;p.evaluate('()=>window.__v12QA.bootRelease()');releasedFinishedAt=time.monotonic();p.wait_for_function("()=>window.__v12QA.dom()?.phase==='unknown'&&document.getElementById('v12-status').textContent.includes('Verified original V12 source unavailable')",timeout=120000)
  a=self.audit(p);self.neutral(a);assert a['raw']==self.seed('A')and not a['writes']and a['contexts']==a['draws']==0 and a['attachment']=={'count':0,'contextCount':0} and not a['leases'];lease=self.lease(p);assert lease['distinct']and lease['acquired']
  p.wait_for_function("()=>window.__v12QA.sources.every(x=>x.appDigestHex)",timeout=60000);r=self.source_evidence(p,'same-length-poison-direct',valid=False);assert not any(x.get('sha256')==SOLVER_SHA and x['type']=='text/javascript' for x in r['blobs'])
  self.record('integrity-negative-A',a['raw']);self.group('same-length-poison-fail-closed',audit=a,evidence=r,lease=lease,held=held,releasedStartedAt=releasedStartedAt,releasedFinishedAt=releasedFinishedAt);self.close(p);closedAt=time.monotonic();self.server.model.disarm(self.closed_model_document(p,closedAt,False))

 @staticmethod
 def actual_pagehide_pair(receipt,a):
  assert receipt['before'] and receipt['after'];before,after=receipt['before'][-1],receipt['after'][-1]
  for e in [before,after]:
   assert e['trusted']is True and e['currentWindow']is True and e['target']in ['Window','Document'] and e['targetTag']is None and e['ownerDocument']is False and (e['url'],e['timeOrigin'])==(a['url'],a['timeOrigin'])
  assert before['target']==after['target'] and before['at']<=after['at'] and before['raw']==after['raw']==a['raw'] and not after['writes']
  return before,after

 @staticmethod
 def actual_action_receipt(e,action):
  name='card'if action=='select'else action
  return e['trusted'] is True and e['action']==name and e['id']==e['target']=='v12-'+name and e['targetIsOriginalAction'] is True and e['targetTag']==('SELECT' if action=='select' else 'BUTTON') and e['ownerDocument'] is e['currentWindow'] is True and e['nativeLost'] is False and e['type']==('change' if action=='select'else 'click')

 def lifecycle(self):
  p=self.open();a=self.ready(p);self.add_peer(p);p.evaluate('()=>window.__v12QA.installTail()');self.flush(p,native_only='first-before-departure');self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-v12-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-v12-pagehide-tail')||'[]')})")
  before,after=self.actual_pagehide_pair(receipt,a);self.neutral(after)
  self.flush(p);self.navigate(p,ROUTE);b=self.ready(p);assert b['raw']==a['raw'] and not b['writes'] and b['page']==a['page'] and b['url']==a['url'] and b['document']==a['document']+2 and b['timeOrigin']>a['timeOrigin'];self.record('pagehide-reentry',b['raw']);self.group('native-pagehide-and-exact-reentry',before=a,events=receipt,audit=b);self.close(p)
  p=self.open(delay=True);p.wait_for_function("()=>window.__v12QA.leases.some(x=>x.kind==='native-offer'&&x.name!==null)&&window.__v12QA.leaseRelease!==null",timeout=120000)
  a=self.ready(p,False);p.evaluate('()=>window.__v12QA.installTail()');self.flush(p);assert not any(x['kind']=='delivery'for x in a['leases']);self.navigate(p,'/')
  receipt=p.evaluate("()=>({before:JSON.parse(sessionStorage.getItem('qa-v12-pagehide')||'[]'),after:JSON.parse(sessionStorage.getItem('qa-v12-pagehide-tail')||'[]'),lease:JSON.parse(sessionStorage.getItem('qa-v12-leases')||'[]')})")
  before,after=self.actual_pagehide_pair(receipt,a);assert not any(x['kind']=='delivery'for x in receipt['lease']);self.neutral(after)
  self.flush(p,native_only='pending-home-before-successor',final=False);successor=self.lease(p);assert successor['distinct']and successor['acquired'];self.record('pending-offer-raw',a['raw']);self.group('native-pending-offer-pagehide-no-observed-delivery',before=a,events=receipt,successor=successor);self.close(p)

 def trusted_action(self,p,action,value=None):
  a=self.audit(p);raw=a['raw'];events=[]if raw is None else json.loads(raw)['events'];n=len(events)
  if action=='select':
   assert type(value)is int and value in [0,1,2,3,4];e=p.locator(ACT('card'));e.focus();current=int(e.input_value());assert current!=value;
   if value==0:p.keyboard.press('Home')
   elif value==4:p.keyboard.press('End')
   else:assert abs(current-value)==1;p.keyboard.press('ArrowDown' if value>current else 'ArrowUp')
   p.keyboard.press('Tab')
  else:self.click(p,ACT(action))
  p.wait_for_function('([n,a,v])=>{const r=window.__v12QA.raw();return r!==null&&JSON.parse(r).events[n]?.action===a&&JSON.parse(r).events[n]?.value===v}',arg=[n,action,value],timeout=90000)
  b=self.audit(p);self.save('native-action-'+self.pid(p)+'-doc-'+str(self.documents[self.pid(p)])+'-'+str(n+1)+'.json',{'before':a,'after':b,'action':action,'value':value})
  assert json.loads(b['raw'])['events']==events+[{'action':action,'value':value}] and len(b['writes'])==len(a['writes'])+1
  trail=b['events'][len(a['events']):];actions=[x for x in trail if self.actual_action_receipt(x,action) and (x['url'],x['timeOrigin'])==(b['url'],b['timeOrigin']) and (value is None or x['value']==str(value))];assert len(actions)==1
  self.record(self.pid(p)+'-doc-'+str(self.documents[self.pid(p)])+'-'+action+'-'+str(n+1),b['raw']);return b
 def normal(self):
  p=self.open(seed=None);a=self.ready(p);assert a['raw']is None and a['dom']['values']['fixture']=='manufactured-grid-01' and a['dom']['values']['revision']=='0'
  self.record('initial-absent',None);self.group('native-absent-initial-ideal-grid',audit=a)
  for i in range(1,5):
   b=self.trusted_action(p,'select',i);r,raw=self.download(p,'#v12-report','native-finite-zoom-'+str(i)+'.json');j,bytes_=self.download(p,'#v12-download','native-finite-zoom-'+str(i)+'-journal.json');assert bytes_==b['raw'].encode('utf-8')
   d=json.loads(raw);assert d['authoritative']is False and d['sourceRuntimeOnly']is True and d['original']['zoomFactor']==[.8,1.6,3.2,6.4,10][i];self.group('native-finite-zoom-'+str(i),audit=b,report=r,journal=j)
  old=self.audit(p);p.locator('#v12-card').select_option('2');sent=self.audit(p);assert sent['raw']==old['raw'] and sent['writes']==old['writes'];synthetic=[e for e in sent['events'][len(old['events']):]if e['id']=='v12-card'and e['type']=='change'];assert len(synthetic)==1 and synthetic[0]['trusted']is False
  # Restore actual UI to the current journal through its genuine cycle. This is
  # a new recorded action, not a silent DOM or raw change.
  b=self.trusted_action(p,'cycle');assert json.loads(b['raw'])['checkpoint']['index']==0
  r,raw=self.download(p,'#v12-report','native-finite-zoom-0.json');assert json.loads(raw)['original']['zoomFactor']==.8
  self.group('native-synthetic-select-refused-genuine-cycle',before=old,synthetic=sent,audit=b,report=r)
  center=self.trusted_action(p,'center');read=self.trusted_action(p,'view');state=json.loads(read['raw'])['checkpoint'];assert state['pointer']==[240,160]
  report,raw=self.download(p,'#v12-report','origin-diagnostic.json');assert json.loads(raw)['original']['pointerSampleMm']=={'xMm':0,'yMm':0,'zMm':0}
  self.group('native-original-inert-center-pair',center=center,audit=read,report=report)
  reset=self.trusted_action(p,'reset');assert json.loads(reset['raw'])['checkpoint']=={'sequence':8,'sealed':False,'index':0,'pointer':None,'displayRevision':0}
  journal,z=self.download(p,'#v12-download','reset-exact-journal.json');assert z==reset['raw'].encode('utf-8')
  self.group('native-logged-reset',audit=reset,journal=journal)
  self.flush(p);self.navigate(p,ROUTE,reload=True);after=self.ready(p);assert after['raw']==reset['raw']and not after['writes'];self.record('exact-normal-reload',after['raw']);self.add_peer(p);assert self.lease(p)['acquired']is False
  self.group('native-exact-reload-and-exclusive-authority',before=reset,after=after);self.close(p)
