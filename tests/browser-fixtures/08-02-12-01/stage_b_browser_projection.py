"""Stage B QA-only overlay of verified Stage A served bytes. No product
module is written. Existing Node and Stage A lexical functions remain.
All narrowly transformed bytes have exact inverse/prefix receipts."""
from pathlib import Path
import importlib.util
import re
D=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('stage_a_source',D/'source_projection.py')
stage_a=importlib.util.module_from_spec(spec);spec.loader.exec_module(stage_a)
BASE,FIXTURE,AUTH=stage_a.BASE,stage_a.FIXTURE,stage_a.AUTH
B_AUTH=AUTH.replace('browser-authority.mjs','stage-b-browser-authority.mjs')
TEMPLATE_SHA='cb6ddc503d2bdc3a544956aa98a83d8b88c0eac236a27cea73cf7ed9eaa5bb1b'
def change(s,old,new,rows):
    return stage_a.replace(s,old,new,rows)
def inverse(s,original,rows):
    for q in reversed(rows):
        assert s.count(q['new'])==q['count'],q['new'][:120]
        s=s.replace(q['new'],q['old'])
    assert s==original
def compose_native(stage_a_native,template):
    # Exact Stage A browser constructor: it already uses the real native
    # lock/Storage binding and original Node source owner mechanics.
    start='export async function createBrowserFixtureNativeSourceTransfer(rig,mountedRaw,qaBinding){'
    assert stage_a_native.count(start)==1
    original=start+stage_a_native.split(start)[1]
    assert original.rstrip().endswith('}')
    s=original;rows=[]
    def rep(a,b):
        nonlocal s
        s=change(s,a,b,rows)
    rep(start,'export async function createStageBBrowserNativeSourceTransfer(rig,mountedRaw,qaBinding){')
    rep('bound=claimBrowserSourceBinding(qaBinding,rig)','bound=claimStageBBrowserBinding(qaBinding,rig)')
    rep(' const tickets=new WeakMap(),same=', ''' let custodyBusy=false,custodyCommitting=false,custodyWrites=0,custodyAttempts=0,custodyAuthorized=null,unknownCommit=false,custodyReceiverRoot=null;
 const custodyTickets=new WeakMap();
 const tickets=new WeakMap(),same=''')
    rep('   attempts++;bound.write(next);writes++;','''   if(custodyCommitting){
    if(!custodyAuthorized||next!==custodyAuthorized.next.raw||rawNow()!==custodyAuthorized.prior.raw||!ownerCurrent())throw Error('Wrong actual private custody write.');
    custodyAttempts++;bound.writeCustody(next);custodyWrites++;return;
   }
   if(writes!==0||custodyWrites!==0)throw Error('Original source writer retired after one exact Remove.');
   attempts++;bound.write(next);writes++;''')
    rep('candidateCarrier=prepared;carrierPrepared=true;success=true;','candidateCarrier=prepared;carrierPrepared=true;success=true;custodyReceiverRoot=expectedRoot;')
    rep(' function startCarrierIllustration(){\n  if(!currentCarrier())',''' function startCarrierIllustration(){
  if(preparedState?.sequence!==1||preparedState?.seat!==source.SEATS.tray)return refuse('DURABLE_DISPATCH_REQUIRED');
  if(!currentCarrier())''')
    rep(' function startCandidateSeatIllustration(){\n  if(!candidateCarrier||!currentCarrier())',''' function startCandidateSeatIllustration(){
  if(preparedState?.sequence!==1||preparedState?.seat!==source.SEATS.tray)return refuse('DURABLE_DISPATCH_REQUIRED');
  if(!candidateCarrier||!currentCarrier())''')
    # Exact approved private Stage B proposal and geometry/owner checks.
    extension=template[template.index(' const phaseFor=action=>'):template.index(' async function reopenReadOnly(){')]
    prior_extension=extension;changes=[]
    def ext(a,b):
        nonlocal extension
        extension=change(extension,a,b,changes)
    ext('''   storage.setItem(api.STORAGE_KEY,p.next.raw);''','''   if(!bound.authorizeCustody(p.prior.raw,p.next.raw,p.action))throw Error('Actual trusted custody intent no longer current.');
   storage.setItem(api.STORAGE_KEY,p.next.raw);''')
    ext('||!lease.held()||closed||sourceRetired)', '||!ownerCurrent()||closed||sourceRetired||!bound.confirmCustody(p.next.raw))')
    ext('   knownCustodyRaw=p.next.raw;\n','   // Exact native readback and actual same-body owner verified.\n')
    ext("code:'PRIVATE_MEMORY_CUSTODY_COMMITTED',...scope(),privateMemoryOnly:true","code:'ACTUAL_LOCAL_CUSTODY_READBACK',...scope(),nativeStorageReadback:true")
    ext('actualPhysicalFitVerified:false,durableBrowserStorageVerified:false','actualPhysicalFitVerified:false,logicalBrowserCustodyRecord:true')
    ext('''   unknownCommit=custodyWrites!==beforeWrites||raw!==p.prior.raw;
   unknownAttemptedRaw=unknownCommit&&raw===p.next.raw?p.next.raw:null;''','''   let retained=null;try{retained=rawNow();}catch{}
   unknownCommit=custodyWrites!==beforeWrites||retained===null||retained!==p.prior.raw;''')
    ext("notice:String(e?.message??e),unknownCommit,custodyWrites,retainedLiteral:raw","notice:String(e?.message??e),nativeErrorName:String(e?.name??'Error'),unknownCommit,custodyWrites,retainedLiteral:retained")
    inverse(extension,prior_extension,changes)
    rep(' function returnHome(){',extension+' function returnHome(){')
    rep('stepCarrierIllustration,prepareRemoval,commit,close,\n  raw:','stepCarrierIllustration,prepareRemoval,commit,prepareCustody,commitCustody,close,\n  raw:')
    rep('stats:()=>freeze({reads,attempts,writes,sourceRetired,leaseObservedActive:ownerCurrent(),productionMutationAvailable:false})',
        'stats:()=>freeze({reads,attempts,writes,custodyAttempts,custodyWrites,unknownCommit,sourceRetired,leaseObservedActive:ownerCurrent(),custodySequence:preparedState?.sequence??null,custodyRawSha256:preparedState?.rawSha256??null,productionMutationAvailable:false})')
    inverse(s,original,rows)
    assert 'node:worker_threads' not in s and 'NODE_TEST_CONTEXT' not in s and 'injectCustodyFault' not in s and 'reopenReadOnly' not in s
    return stage_a_native+"\n// Stage B isolated lexical overlay. Exact Stage A prefix retained.\n"+f"import {{claimBrowserSourceBinding as claimStageBBrowserBinding}} from '{B_AUTH}';\n"+s,{'kind':'stage-b-append-exact-browser-constructor','stageAConstructorSha256':stage_a.sha(original.encode()),'nodeCustodyTemplateSha256':stage_a.sha(prior_extension.encode()),'changes':rows,'custodyChanges':changes,'inverseExact':True,'stageAPrefixExact':True}
def compose_handoff(original):
    s=original;rows=[]
    def rep(a,b):
        nonlocal s
        s=change(s,a,b,rows)
    # Exactly two occurrences (import and call).
    s=stage_a.replace(s,'createBrowserFixtureNativeSourceTransfer','createStageBBrowserNativeSourceTransfer',rows,2)
    rep("armBrowserRemoval,browserBindingReport,retireBrowserBinding,exactFixtureRawDigests} from './browser-authority.mjs'",
        "armBrowserRemoval,armBrowserCustody,browserBindingReport,retireBrowserBinding,exactFixtureRawDigests} from './stage-b-browser-authority.mjs'")
    rep('let candidateReceipt=null,commitReceipt=null,resetReceipt=null,closeReceipt=null,rootEvidence=null;',
        'let candidateReceipt=null,commitReceipt=null,resetReceipt=null,closeReceipt=null,rootEvidence=null,custodyReceipts=[];')
    rep("byId('close-fixture').disabled=disposed||!renderer;", """byId('commit-seat').disabled=!(h&&phase==='receiver-preview'&&finalFingerprint!==null);
 byId('close-fixture').disabled=disposed||!renderer;""")
    rep("sourceWrites:source?.stats()?.writes??0,storageKeys:", """sourceWrites:source?.stats()?.writes??0,custodyReceipts:custodyReceipts.slice(),custodyStats:source?.stats()??null,storageKeys:""")
    rep("if(next.phase==='receiver-seated')view='receiver';","if(next.phase==='receiver-seated'){phase='receiver-preview';view='receiver';}")
    rep("if(phase==='receiver-seated'){\n    need(steps.length===1783","if(phase==='receiver-preview'){\n    need(steps.length===1783")
    rep("sourceWriteCount:source.stats().writes,carrierUuid", "sourceWriteCount:source.stats().writes,custodySequence:source.stats().custodySequence,custodyRawSha256:source.stats().custodyRawSha256,custodyWrites:source.stats().custodyWrites,carrierUuid")
    rep("need(b.raw===expectedRaw&&b.leaseObservedActive&&b.seedWrites===1&&b.removalWrites===1,'Actual custody literal/lock changed during path.');",
        """need(b.raw===expectedRaw&&b.leaseObservedActive&&b.seedWrites===1&&b.removalWrites===1&&
    b.custodyConfirmed===(sample.prior==='extract'?0:1)&&source.stats().custodySequence===b.custodyConfirmed,'Actual custody literal/lock changed during path.');""")
    rep("byId('carry-body').addEventListener('click',e=>action(e,'carry-body',async()=>{const q=source.startCarrierIllustration();need(q.ok,q.notice??q.code);motion='carry';phase='carry';view='carrier';}));",
        """// The genuine dispatch click arms only this typed operation; no
 // inherited source writer or arbitrary event can exercise the v2 setter.
 function custodyBodyDrawsCurrent(draws,refs){
  if(!Array.isArray(draws)||draws.length!==7||!Array.isArray(refs)||refs.length!==7)return false;
  const expected=new Map();
  for(const [m,g,a] of refs){
   if(!m||!g||!a||m.geometry!==g||m.material!==a||expected.has(m.uuid)||!Number.isInteger(g.index?.count)||g.index.count<=0||g.index.count%3!==0)return false;
   expected.set(m.uuid,{geometry:g.uuid,material:a.uuid,count:g.index.count});
  }
  const seen=new Set();
  for(const row of draws){
   const q=row&&expected.get(row.mesh);
   if(!q||seen.has(row.mesh)||row.geometry!==q.geometry||row.material!==q.material||row.count!==1||
      !Array.isArray(row.indices)||row.indices.length!==1||row.indices[0]!==q.count)return false;
   seen.add(row.mesh);
  }
  return seen.size===expected.size;
 }
 function custodyDrawCurrent(kind,actionEpoch){
  const b=browserBindingReport(binding),expectedPhase=kind==='dispatch'?'source-ready-to-carry':'receiver-preview';
  return healthy()&&busy&&!motion&&phase===expectedPhase&&epoch===actionEpoch&&latest?.serial===frame&&latest?.epoch===epoch&&
   latest.phase===phase&&latest.contextHealthy===true&&latest.bodyDraws.length===7&&refsIntact()&&custodyBodyDrawsCurrent(latest.bodyDraws,initialRefs)&&b.raw===expectedRaw&&b.leaseObservedActive;
 }
 async function commitTypedCustody(kind){
  const actionEpoch=epoch;
  if(!custodyDrawCurrent(kind,actionEpoch)){retire('actual-custody-current-draw-refused');return false;}
  const t=await source.prepareCustody(kind);
  if(!t.ok){custodyReceipts.push(t);retire('actual-custody-prepare-refused');return false;}
  if(!custodyDrawCurrent(kind,actionEpoch)){retire('actual-custody-current-draw-refused');return false;}
  const q=source.commitCustody(t.ticket);custodyReceipts.push(q);
  if(!q.ok){retire('actual-custody-write-refused');return false;}
  expectedRaw=source.raw();const b=browserBindingReport(binding);
  need(!disposed&&healthy()&&b.leaseObservedActive&&b.raw===expectedRaw&&b.custodyConfirmed===(kind==='dispatch'?1:2)&&refsIntact(),'Actual typed custody readback and owner changed.');
  return true;
 }
 byId('carry-body').addEventListener('click',e=>{
  if(!currentFrame()||phase!=='source-ready-to-carry'||!armBrowserCustody(binding,e,'dispatch'))return;
  return action(e,'carry-body',async()=>{if(!await commitTypedCustody('dispatch'))return;const q=source.startCarrierIllustration();need(q.ok,q.notice??q.code);motion='carry';phase='carry';view='carrier';});
 });
 byId('commit-seat').addEventListener('click',e=>{
  if(!currentFrame()||phase!=='receiver-preview'||finalFingerprint===null||!refsIntact()||carrierRef.parent!==receiverRoot||
   latest.bodyDraws.length!==7||!custodyBodyDrawsCurrent(latest.bodyDraws,initialRefs)||!armBrowserCustody(binding,e,'seat'))return;
  return action(e,'commit-seat',async()=>{if(!await commitTypedCustody('seat'))return;phase='receiver-seated';});
 });""")
    rep("Actual disposable source Remove and same-body nominal visual carrier only; source v1 unmounted, no durable receiver seat, live Palace, physical, optical or XR authority.",
        "Actual disposable one-Remove and typed local v2 logical custody records; no live Palace, physical or optical authority.")
    rep("durableReceiverCustody:false};\n}\nfunction setButtons", "durableReceiverCustody:false,logicalCustodySequence:b?.custodyConfirmed??null};\n}\nfunction setButtons")
    rep("inert?'Closed or retired. No physical or durable receiver acceptance.':phase+' · '+view", "inert?'Closed or retired. No physical receiver acceptance.':phase==='receiver-preview'?'Nominal preview · record remains transfer tray':phase==='receiver-seated'?'Logical receiver record · no physical or optical acceptance':phase+' · '+view")
    inverse(s,original,rows)
    return s,rows
def project(root):
    projected,manifest=stage_a.project(root)
    template=(root/FIXTURE/'stage-b-node-template.mjs').read_text()
    assert stage_a.sha(template.encode())==TEMPLATE_SHA
    key=BASE+'native-rig.mjs';s,info=compose_native(projected[key].decode(),template)
    projected[key]=s.encode();manifest[key]={'projectedSha256':stage_a.sha(projected[key]),**info}
    for k in (BASE+'stereo-receiver-rig.mjs',BASE+'workpiece-source-ownership.mjs'):
        old=projected[k].decode();rows=[];s=change(old,AUTH,B_AUTH,rows);inverse(s,old,rows)
        projected[k]=s.encode();manifest[k]={'projectedSha256':stage_a.sha(projected[k]),'changes':rows,'inverseExact':True,'kind':'stage-b-only-permit-authority-import'}
    original=(root/FIXTURE/'handoff.mjs').read_text();s,rows=compose_handoff(original)
    key=FIXTURE+'/handoff.mjs';projected[key]=s.encode();manifest[key]={'projectedSha256':stage_a.sha(projected[key]),'changes':rows,'inverseExact':True}
    return projected,manifest
