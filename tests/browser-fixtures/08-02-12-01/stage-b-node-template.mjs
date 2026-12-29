export async function createDisposableNativeStageBCustodyFixture(rig,mountedRaw){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Disposable native visual transfer is available only in the Node test runner.');
 await import('node:worker_threads');
 const owner=sourceVisualOwners.get(rig),locks=globalThis.navigator?.locks;
 if(!owner?.available()||typeof locks?.request!=='function'||typeof mountedRaw!=='string')throw Error('Require genuine fresh native rig and private fixture source.');
 const api=await import('./session.mjs'),source=await import('./coupon-inspection-handoff.mjs'),codec=await import('./station-custody-live-codec.mjs');
 const originalSha=await source.exactRawSha256(mountedRaw);
 if(originalSha!=='c2eedcf52c566162d8e60d5fb01f5ea846dd983cdd75658628c11ce6e7cc5d98')throw Error('Require exact archived mounted r1 teaching source.');
 const lease=await api.acquireEditorLease(locks,api.STORAGE_KEY);
 if(!lease.held())throw Error('Actual fixture editor lock unavailable.');
 let raw=mountedRaw,reads=0,attempts=0,writes=0,externalChanges=0,closed=false,committing=false,fault=null,nestedTicket=null,nestedResult=null,readFault=false;
 let preparedState=null,lastResult=null,sourceRetired=false,carrierPrepared=false,candidateCarrier=null,candidatePreparing=false,carrierWrittenLiteral=null;
 let custodyBusy=false,custodyCommitting=false,custodyWrites=0,custodyAttempts=0,custodyFault=null,custodyAuthorized=null,unknownCommit=false,reopenUsed=false,custodyReceiverRoot=null,oldTraveler=null,knownCustodyRaw=null,unknownAttemptedRaw=null;
 const custodyTickets=new WeakMap();
 const tickets=new WeakMap(),same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
 const freeze=Object.freeze;
 const scope=()=>({scope:SOURCE_VISUAL_SCOPE,fixtureOnly:true,durable:false,productionMutationAvailable:false,actualInputVerified:false,
  operationQualified:false,sceneApplied:false,actualPlacementVerified:false,storageWrites:writes});
 const refuse=(code,extra={})=>freeze({ok:false,code,...scope(),...extra});
 const storage={
  getItem(key){if(key!==api.STORAGE_KEY)throw Error('Wrong private fixture key.');reads++;if(readFault){readFault=false;throw Error('Injected private readback fault.');}return raw;},
  setItem(key,next){
   if(key!==api.STORAGE_KEY||typeof next!=='string')throw Error('Wrong private fixture key/value.');
   // One private Storage setter and the original single native lock.
   // Source Remove and typed custody each have their own exact admission.
   if(custodyCommitting){
    if(!custodyAuthorized||next!==custodyAuthorized.next.raw||raw!==custodyAuthorized.prior.raw||!lease.held())throw Error('Wrong private custody write.');
    custodyAttempts++;
    const f=custodyFault;custodyFault=null;
    if(f==='quota-before-write')throw new DOMException('Injected private custody quota refusal.','QuotaExceededError');
    raw=next;custodyWrites++;
    if(f==='throw-after-write')throw Error('Injected private custody fault after write.');
    if(f==='readback-unavailable')readFault=true;
    return;
   }
   if(writes!==0||custodyWrites!==0)throw Error('Original source writer has retired after its one Remove.');
   attempts++;
   const f=fault;fault=null;
   if(f==='quota-before-write')throw new DOMException('Injected private fixture quota refusal.','QuotaExceededError');
   if(f==='nested-before-write'){nestedResult=commit(nestedTicket);nestedTicket=null;}
   raw=next;writes++;
   if(f==='throw-after-write')throw Error('Injected fault after private fixture write.');
   if(f==='readback-unavailable')readFault=true;
  }
 };
 const store=api.createSessionStore(storage,api.STORAGE_KEY,lease.held),start=store.initial,archived=JSON.parse(mountedRaw);
 const originalReceipt=api.assemblyReceipt(start),originalBank=store.programBank();
 const retireSource=()=>{sourceRetired=true;lease.release();};
 const current=()=>{
  if(closed||committing||sourceRetired||preparedState||writes>0)return false;
  if(!lease.held()||raw!==mountedRaw||!store.isCurrent()){retireSource();return false;}
  return owner.ready(start.device);
 };
 try{
  if(!owner.available()||!lease.held()||!store.isCurrent()||!start.device.mounted||!same(api.snapshotSession(start),archived.activeRun)||
    !same(originalBank,archived.programBank)||start.events.length!==57||start.device.assembly.revision!==1||originalBank.revision!==1)
    throw Error('Exact mounted archive replay/bank differs.');
  const permit=await createDisposableSourceVisualPermit();
  if(!owner.available()||!lease.held()||!store.isCurrent())throw Error('Source fixture changed while creating its private Node permit.');
  owner.start(start.device,()=>lease.release(),permit);
 }catch(e){
  lease.release();
  // Exact private fixture setup failure evidence, never production data.
  // No prepare/remove can run before successful setup.
  if(e instanceof Error)Object.defineProperty(e,'fixtureEvidence',{value:freeze({fixtureOnly:true,writes,attempts,priorLiteralRetained:raw===mountedRaw,productionMutationAvailable:false})});
  throw e;
 }
 // A separate, explicit Node fixture path. Its helper is outside public
 // and the built site; only the genuine fixture owner prepares its exact
 // local scene/source geometry. No arbitrary caller path or placement.
 async function prepareCarrierIllustration(receiverRig,receiverProof){
  if(carrierPrepared||candidatePreparing||!current()||!owner.carrierFixtureReady())return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');
  let prepared=null;
  try{
   const {prepareCarrierVisualization}=await import('../../../../tests/helpers/workpiece-carrier-visual.mjs');
   if(!current())return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');
   prepared=prepareCarrierVisualization(rig,receiverRig,receiverProof);
   if(!current()||!owner.configureCarrier(prepared)){prepared.cleanup();return refuse('LOCAL_CARRIER_PREPARATION_REFUSED');}
   carrierPrepared=true;return freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_PREPARED',...scope(),carrier:prepared.report()});
  }catch(e){if(prepared)try{prepared.cleanup();}catch{}return refuse('LOCAL_CARRIER_PREPARATION_REFUSED',{notice:String(e?.message??e)});}
 }
 // Separate explicit detached candidate. No caller-supplied fit, pose
 // override, receipt or callback; the exact cloned owner row and source
 // geometry are produced inside test-only helpers. Browser path absent.
 async function prepareCandidateCarrierIllustration(receiverRig,receiverProof,receiverToken){
  if(candidatePreparing||carrierPrepared||!current()||!owner.carrierFixtureReady())return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
  candidatePreparing=true;let prepared=null,receiverScope=null,success=false;
  const auth=freeze({kind:'private-node-candidate-carrier-source-scope'}),expectedRoot=receiverRig?.root;
  const literalCurrent=()=>!closed&&!sourceRetired&&lease.held()&&
   ((writes===0&&raw===mountedRaw)||(writes===1&&carrierWrittenLiteral!==null&&raw===carrierWrittenLiteral&&
      (committing||preparedState!==null&&lastResult?.session.device.mounted===false)));
  candidateCarrierScopes.set(auth,(action,transfer,root)=>{
   if(root!==expectedRoot)return false;
   if(action==='retire'){
    // Receiver owner loss never authorizes further motion. Source owns
    // the only cleanup, and keeps a changed literal untouched.
    if(writes===1){retireCarrier();}
    else {retireSource();try{prepared?.cleanup();}catch{}}
    return true;
   }
   if(!literalCurrent())return false;
   if(action==='observe')return candidatePreparing||candidateCarrier===prepared&&carrierPrepared;
   if(action==='attach'||action==='fit-plan'){
    const v=owner.visual(),ok=carrierPrepared&&candidateCarrier===prepared&&writes===1&&transfer===v?.transfer&&
      preparedState.source.source.sampleId==='package-fanout-01'&&preparedState.source.source.revision===1&&
      preparedState.source.geometrySha256==='9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1'&&
      lastResult.session.events.at(-1).index===58&&prepared?.readyForReceiver(transfer,root)===true;
    return action==='attach'?ok:ok?preparedState.source:null;
   }
   return false;
  });
  try{
   const {openDisposableStereoCarrierScope}=await import('./stereo-receiver-rig.mjs');
   const {prepareCarrierVisualization}=await import('../../../../tests/helpers/workpiece-carrier-visual.mjs');
   if(!current())return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
   receiverScope=openDisposableStereoCarrierScope(receiverRig,receiverToken,auth,receiverProof);
   if(!receiverScope)return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED',{notice:'Exact private actual receiver owner/service scope unavailable.'});
   prepared=prepareCarrierVisualization(rig,receiverRig,receiverProof,{receiverScope,traveler:owner.visual()});
   if(!current()||!owner.configureCarrier(prepared))return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED');
   candidateCarrier=prepared;carrierPrepared=true;success=true;custodyReceiverRoot=expectedRoot;
   return freeze({ok:true,code:'LOCAL_CANDIDATE_CARRIER_PREPARED',...scope(),carrier:prepared.report()});
  }catch(e){return refuse('LOCAL_CANDIDATE_CARRIER_PREPARATION_REFUSED',{notice:String(e?.message??e)});}
  finally{
   candidatePreparing=false;
   if(!success){candidateCarrierScopes.delete(auth);try{if(prepared)prepared.cleanup();else receiverScope?.release();}catch{}}
  }
 }
 // A private exact literal/lease observation, not a generic caller
 // attestation. Keep it side-effect-free so the actual ordinary reset can
 // stop at the first stale sample before any further advance. The outer
 // fixture's existing reconciliation path owns the only cleanup.
 function carrierRetainedCurrent(){
  return carrierPrepared&&!closed&&!sourceRetired&&preparedState!==null&&lastResult!==null&&writes===1&&
   lastResult.session.device.mounted===false&&raw===preparedState.raw&&lease.held();
 }
 function retireCarrier(){
  if(carrierPrepared&&preparedState){retireSource();try{owner.reconcile();}catch{}}
 }
 function currentCarrier(expectedPhase=null){
  if(!carrierRetainedCurrent()){retireCarrier();return false;}
  const observed=owner.carrierOwnerReport(lastResult.session.device);
  // The report itself inspects actual current scoped scene objects. A
  // reentrant private raw change during that inspection cannot make its
  // positive result a current receipt.
  if(!carrierRetainedCurrent()||observed?.status!=='carrier'||observed.travelerIntact!==true){
   retireCarrier();return false;
  }
  return expectedPhase===null||observed.carrierIllustration?.phase===expectedPhase;
 }
 function stepCarrierIllustration(distance){
  const phase=owner.report()?.carrierIllustration?.phase,limit=phase==='extract'||phase==='receiver-seat'?.001:phase==='carry'?.02:0;
  if(typeof distance!=='number'||!Number.isFinite(distance)||distance<=0||distance>limit)return refuse('LOCAL_CARRIER_STEP_OUTSIDE_ACTIVE_PATH');
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  try{
   const out=owner.stepCarrier(distance);
   if(!out||!currentCarrier(out.phase))throw Error('Local carrier source integrity or current receipt refused.');
   return freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_STEP',...scope(),carrierStep:out});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function settleCarrierSourceIllustration(){
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  if(owner.report()?.carrierIllustration?.phase!=='source-home')return refuse('LOCAL_CARRIER_NOT_AT_SOURCE_HOME');
  try{
   const result=owner.settleCarrier(carrierRetainedCurrent);
   if(!result||!currentCarrier('source-ready-to-carry'))throw Error('Actual modeled source reset or current receipt refused.');
   return freeze({ok:true,code:'LOCAL_CARRIER_SOURCE_RESET_VERIFIED',...scope(),resetEvidence:result});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function startCarrierIllustration(){
  if(preparedState?.sequence!==1||preparedState?.seat!==source.SEATS.tray)return refuse('DURABLE_DISPATCH_REQUIRED');
  if(!currentCarrier())return refuse('LOCAL_CARRIER_NOT_CURRENT');
  try{
   const started=owner.startCarrier();
   if(!currentCarrier(started?'carry':null))throw Error('Local carrier source integrity or current receipt refused.');
   return started?freeze({ok:true,code:'LOCAL_CARRIER_ILLUSTRATION_STARTED',...scope()}):refuse('LOCAL_CARRIER_NOT_AT_SOURCE_HOME');
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 function startCandidateSeatIllustration(){
  if(preparedState?.sequence!==1||preparedState?.seat!==source.SEATS.tray)return refuse('DURABLE_DISPATCH_REQUIRED');
  if(!candidateCarrier||!currentCarrier())return refuse('LOCAL_CANDIDATE_SEAT_NOT_CURRENT');
  if(owner.report()?.carrierIllustration?.phase!=='receiver-landing')return refuse('LOCAL_CANDIDATE_SEAT_NOT_AT_LANDING');
  try{
   const started=owner.startCandidateSeat();
   if(!started||!currentCarrier('receiver-seat'))throw Error('Current actual candidate receiver seat scope refused.');
   return freeze({ok:true,code:'LOCAL_CANDIDATE_SEAT_ILLUSTRATION_STARTED',...scope()});
  }catch(e){retireCarrier();return refuse('LOCAL_CARRIER_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
 }
 async function prepareRemoval(){
  if(!current())return refuse('SOURCE_OR_LITERAL_REFUSED');
  try{
   const prediction=api.advanceSession(start,{type:'mount',now:10000001});
   if(!prediction.ok||prediction.session===start)throw Error('Existing source reducer refused removal.');
   const expectedRaw=JSON.stringify({schema:api.STATION_SAVE_SCHEMA,activeRun:api.snapshotSession(prediction.session),programBank:originalBank}),
    expectedSha=await source.exactRawSha256(expectedRaw),verified=await codec.openLiveCustodyEnvelope(expectedRaw,expectedSha);
   if(expectedRaw.length!==22055||expectedSha!=='4e23cc71d52cfc2d52bf7669cfa790cfeff980a1fdae48ec5d084c380188de50'||
      verified.sequence!==0||verified.seat!==source.SEATS.home||verified.source.geometrySha256!=='9427bd8903694a0f491b680296e5e4aa0d4176a2326cff9d41fc2ba7a2e6d4b1'||
      !same(verified.source.source.receipt,originalReceipt)||!same(verified.data.programBank,originalBank)||verified.data.activeRun.setup.mounted!==false||
      prediction.session.events.length!==58||!same(prediction.session.events.slice(0,-1),start.events))throw Error('Exact planned unmount receipt changed.');
   if(!current())return refuse('STALE_SOURCE_PREPARATION');
   const ticket=freeze({kind:'private-disposable-source-removal',candidateRawSha256:expectedSha});
   tickets.set(ticket,{expectedRaw,expectedSha,verified,prediction});return freeze({ok:true,code:'SOURCE_REMOVAL_FIXTURE_PREPARED',ticket,...scope()});
  }catch(e){return refuse('SOURCE_REPLAY_REFUSED',{notice:String(e?.message??e)});}
 }
 function commit(ticket){
  const p=tickets.get(ticket);if(p)tickets.delete(ticket);
  if(!p)return refuse('UNTRUSTED_OR_CONSUMED_TICKET');
  if(committing)return refuse('REENTRANT_COMMIT');
  if(!current())return refuse('SOURCE_OR_LITERAL_REFUSED');
  committing=true;const priorWrites=writes;
  try{
   const result=api.applyDurably(start,{type:'mount',now:10000001},store);
   let observed=null;try{observed=storage.getItem(api.STORAGE_KEY);}catch{}
   if(!result.ok||observed!==p.expectedRaw||writes!==priorWrites+1||!same(api.snapshotSession(result.session),p.verified.data.activeRun)||
      !same(api.assemblyReceipt(result.session),originalReceipt)){
    if(writes===priorWrites&&observed===mountedRaw){retireSource();return refuse('WRITE_REFUSED_PRIOR_UNCHANGED');}
    retireSource();
    try{owner.reconcile();}catch(e){return refuse('RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw,actualFixtureWriteCount:writes});}
    return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw,actualFixtureWriteCount:writes});
   }
   // Synchronous exact raw readback passed. The body is still the original
   // source visual here. Move it BEFORE normal advance would destroy it.
   if(candidateCarrier)carrierWrittenLiteral=p.expectedRaw;
   try{owner.afterWrittenRemoval(result.session.device);}
   catch(e){
    retireSource();let failure=String(e?.message??e);try{owner.reconcile();}catch(cleanup){failure+='; '+cleanup.message;}
    return refuse('RECONCILIATION_REQUIRED',{notice:failure,retainedLiteral:raw,actualFixtureWriteCount:writes});
   }
   preparedState=p.verified;lastResult=result;oldTraveler=owner.visual();
   return freeze({ok:true,code:carrierPrepared?'DISPOSABLE_SOURCE_BODY_CARRIER_ILLUSTRATION':'DISPOSABLE_SOURCE_BODY_DETACHED',...scope(),actualFixtureWriteCount:writes,localVisualRelocated:true,
    exactReadback:true,rawSha256:p.expectedSha,geometrySha256:p.verified.source.geometrySha256,revision:result.session.device.assembly.revision,
    eventIndex:result.session.events.at(-1).index,programBankRevision:originalBank.revision});
  }finally{committing=false;}
 }
 const phaseFor=action=>action==='dispatch'?'source-ready-to-carry':action==='seat'?'receiver-seated':null;
 function custodyCurrent(action,prior){
  const phase=phaseFor(action),expectedSequence=action==='dispatch'?0:1,expectedSeat=action==='dispatch'?source.SEATS.home:source.SEATS.tray;
  if(!phase||!prior||preparedState!==prior||prior.sequence!==expectedSequence||prior.seat!==expectedSeat||custodyWrites!==expectedSequence||custodyAttempts!==expectedSequence)return false;
  if(!currentCarrier(phase))return false;
  const v=owner.visual(),report=owner.report()?.carrierIllustration;
  return preparedState===prior&&carrierRetainedCurrent()&&v?.body?.children.length===7&&v.transfer?.children.length===2&&v.transfer.children[1]===v.body&&
   report?.phase===phase&&custodyReceiverRoot!==null&&(action==='dispatch'?report.steps===363&&report.localNominalSeat===false&&v.transfer.parent===rig.root.parent.parent:
    report.steps===1783&&report.localNominalSeat===true&&v.transfer.parent===custodyReceiverRoot);
 }
 async function prepareCustody(action){
  if(custodyBusy||custodyCommitting||closed||sourceRetired)return refuse('CUSTODY_NOT_CURRENT');
  const prior=preparedState;
  if(!custodyCurrent(action,prior))return refuse('CUSTODY_NOT_CURRENT');
  custodyBusy=true;
  try{
   const plan=prior.source,actor=action==='dispatch'?'08-02':'12-01',q={
    action,actor,expectedRaw:prior.raw,expectedRawSha256:prior.rawSha256,expectedSequence:prior.sequence,expectedOwner:prior.owner,
    sampleId:plan.source.sampleId,sourceRevision:plan.source.revision,sourceRawSha256:plan.sourceRawSha256,geometrySha256:plan.geometrySha256,sourceModelSha256:plan.source.modelSha256};
   const result=await codec.proposeLiveCustodyTransition(prior,q);
   if(!result.ok||!custodyCurrent(action,prior))return refuse('CUSTODY_PREPARATION_REFUSED');
   const next=result.state,expectedSeat=action==='dispatch'?source.SEATS.tray:source.SEATS.stage;
   if(next.sequence!==prior.sequence+1||next.seat!==expectedSeat||!same(next.data.activeRun,prior.data.activeRun)||!same(next.data.programBank,prior.data.programBank)||
    next.data.custody.sourceRaw!==plan.sourceRaw||next.source.geometrySha256!==plan.geometrySha256||next.data.custody.events.at(-1)?.virtualRecordOnly!==true)return refuse('CUSTODY_PREPARATION_REFUSED');
   const ticket=freeze({kind:'private-stageB-typed-custody-ticket',action,sequence:next.sequence,sha:next.rawSha256});
   custodyTickets.set(ticket,{action,prior,next});return freeze({ok:true,code:'CUSTODY_PREPARED_ONLY',ticket,...scope()});
  }catch(e){return refuse('CUSTODY_PREPARATION_REFUSED',{notice:String(e?.message??e)});}
  finally{custodyBusy=false;}
 }
 function commitCustody(ticket){
  const p=custodyTickets.get(ticket);if(p)custodyTickets.delete(ticket);
  if(!p||custodyBusy||custodyCommitting||!custodyCurrent(p.action,p.prior))return refuse('CUSTODY_NOT_CURRENT');
  custodyCommitting=true;custodyAuthorized=p;
  const beforeWrites=custodyWrites,beforeAttempts=custodyAttempts;
  try{
   // Same original private adapter, single key and exclusive lease. No
   // await, extra writer, repair or rollback across write/readback.
   storage.setItem(api.STORAGE_KEY,p.next.raw);
   const seen=storage.getItem(api.STORAGE_KEY);
   if(seen!==p.next.raw||custodyWrites!==beforeWrites+1||custodyAttempts!==beforeAttempts+1||!lease.held()||closed||sourceRetired)throw Error('Exact custody readback unavailable.');
   // Retire only the old writer logically. The existing one lease is
   // retained by the private coordinator for current same-body movement.
   preparedState=p.next;carrierWrittenLiteral=p.next.raw;
   if(!currentCarrier(phaseFor(p.action)))throw Error('Post-readback actual source/receiver owner changed.');
   knownCustodyRaw=p.next.raw;
   return freeze({ok:true,code:'PRIVATE_MEMORY_CUSTODY_COMMITTED',...scope(),privateMemoryOnly:true,logicalSeat:p.next.seat,sequence:p.next.sequence,
    custodyWrites,rawSha256:p.next.rawSha256,sourceRawSha256:p.next.source.sourceRawSha256,geometrySha256:p.next.source.geometrySha256,
    actualPhysicalFitVerified:false,durableBrowserStorageVerified:false});
  }catch(e){
   // A setter may throw after writing; don't claim the previous record
   // retained or attempt to restore it. Both positive ownership and
   // current movement retire; exact literal remains available read-only.
   unknownCommit=custodyWrites!==beforeWrites||raw!==p.prior.raw;
   unknownAttemptedRaw=unknownCommit&&raw===p.next.raw?p.next.raw:null;
   retireCarrier();
   return refuse('CUSTODY_RECONCILIATION_REQUIRED',{notice:String(e?.message??e),unknownCommit,custodyWrites,retainedLiteral:raw});
  }finally{custodyCommitting=false;custodyAuthorized=null;}
 }
 async function reopenReadOnly(){
  // A fresh local readback after old source closure, same real lock name.
  // Rehydration is a single neutral isolated visual, NOT a physical or
  // nominal receiver reattachment after a missing scene/owner.
  if(!closed||lease.held()||reopenUsed||!oldTraveler||oldTraveler.body.parent!==null||oldTraveler.transfer.parent!==null||oldTraveler.meshes.some(m=>m.parent!==null))return null;
  reopenUsed=true;
  const recoveredLease=await api.acquireEditorLease(locks,api.STORAGE_KEY);
  if(!recoveredLease.held())return null;
  let group=null,scene=null,materials=null,meshes=[],three=null,allocated=false;
  const ownedGeometries=new Set(),ownedMaterials=new Set(),attempted=new Set();
  function cleanReadback(cause=null){
   const errors=[];
   const attempt=(key,fn)=>{if(attempted.has(key))return;attempted.add(key);try{fn();}catch(e){errors.push(e);}};
   // Only the originally issued body and meshes are ours. A foreign
   // parent or replacement resource is never detached/disposed here.
   const detach=(o,parent)=>{if(o.parent===null)return;if(o.parent!==parent)throw Error('Read-only body has foreign parent.');
    Reflect.apply(three.Object3D.prototype.remove,parent,[o]);if(o.parent!==null)throw Error('Owned read-only node did not detach.');};
   if(group)attempt(group,()=>detach(group,scene));
   for(const m of meshes)attempt(m,()=>detach(m,group));
   for(const g of ownedGeometries)attempt(g,()=>Reflect.apply(three.BufferGeometry.prototype.dispose,g,[]));
   for(const m of ownedMaterials)attempt(m,()=>Reflect.apply(three.Material.prototype.dispose,m,[]));
   attempt(recoveredLease,()=>recoveredLease.release());
   if(errors.length)throw new AggregateError(cause?[cause,...errors]:errors,'Read-only Stage B owned cleanup failed.',{cause:cause??errors[0]});
  }
  try{
   const retained=storage.getItem(api.STORAGE_KEY);
   if(retained!==knownCustodyRaw&&(!unknownCommit||retained!==unknownAttemptedRaw))throw Error('Retained literal was not this exact confirmed or uncertain custody candidate.');
   const sha=await source.exactRawSha256(retained),record=await codec.openLiveCustodyEnvelope(retained,sha);
   if(!preparedState||record.source.sourceRaw!==preparedState.source.sourceRaw||record.source.sourceRawSha256!==preparedState.source.sourceRawSha256||
      record.source.geometrySha256!==preparedState.source.geometrySha256||!same(record.data.programBank,originalBank))throw Error('Retained source or bank forked.');
   if(record.sequence!==1&&record.sequence!==2)throw Error('No retained Stage B dispatch/seat.');
   if(!recoveredLease.held()||storage.getItem(api.STORAGE_KEY)!==retained)throw Error('Retained custody changed before read-only reconstruction.');
   const {acceptedRecipeFromInspectionPlan}=await import('./workpiece-inspection-visual.mjs');
   const T=await import('three'),plan=acceptedRecipeFromInspectionPlan(record.source);three=T;
   if(!recoveredLease.held()||storage.getItem(api.STORAGE_KEY)!==retained)throw Error('Retained custody changed during geometry replay.');
   allocated=true;materials=createAcceptedWorkpieceMaterials(T);for(const m of Object.values(materials))ownedMaterials.add(m);
   meshes=createAcceptedWorkpieceMeshes(T,plan.recipe,materials);for(const m of meshes)ownedGeometries.add(m.geometry);
   if(meshes.length!==7||!recoveredLease.held()||storage.getItem(api.STORAGE_KEY)!==retained)throw Error('Exact retained seven-body reconstruction unavailable.');
   scene=new T.Scene();group=new T.Group();group.name='Read-only exact accepted body · logical custody only';group.add(...meshes);scene.add(group);
   let retired=false;
   const closeReadback=()=>{if(retired)return false;retired=true;cleanReadback();return true;};
   return freeze({record,scene,body:group,geometrySha256:record.source.geometrySha256,logicalSeat:record.seat,unknownCommit,
    privateMemoryOnly:true,readOnly:true,actualSceneSeatVerified:false,actualPhysicalFitVerified:false,durableBrowserStorageVerified:false,close:closeReadback});
  }catch(e){cleanReadback(e);if(allocated)throw e;return null;}
 }
 function returnHome(){
  if(closed||!preparedState||!lastResult||sourceRetired||lastResult.session.device.mounted!==false)return refuse('NO_CURRENT_DETACHED_FIXTURE');
  if(raw!==preparedState.raw){retireSource();try{owner.reconcile();}catch{}return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw});}
  try{if(!owner.returnHome()){if(owner.report()?.status==='reconciliation-required'){retireSource();return refuse('RECONCILIATION_REQUIRED',{retainedLiteral:raw});}return refuse('STALE_OR_RETURNED_VISUAL');}}
  catch(e){retireSource();try{owner.reconcile();}catch{}return refuse('RECONCILIATION_REQUIRED',{notice:String(e?.message??e),retainedLiteral:raw});}
  return freeze({ok:true,code:'SAME_LOCAL_BODY_RETURNED_TO_DETACHED_HOME',...scope(),localVisualRelocated:true,returnedUnmounted:true});
 }
 function close(){
  if(closed)return false;closed=true;
  try{owner.releaseTraveler();}finally{lease.release();}
  return true;
 }
 return freeze({scope:SOURCE_VISUAL_SCOPE,fixtureOnly:true,prepareCandidateCarrierIllustration,settleCarrierSourceIllustration,startCarrierIllustration,startCandidateSeatIllustration,stepCarrierIllustration,prepareRemoval,commit,prepareCustody,commitCustody,reopenReadOnly,close,
  raw:()=>raw,stats:()=>freeze({reads,attempts,writes,custodyAttempts,custodyWrites,unknownCommit,externalChanges,sourceRetired,leaseObservedActive:lease.held(),productionMutationAvailable:false}),
  report:owner.report,visual:owner.visual,
  injectCustodyFault(kind){if(closed||custodyFault!==null||!['quota-before-write','throw-after-write','readback-unavailable'].includes(kind))throw Error('Unknown or overlapping private custody fault.');custodyFault=kind;},
  replaceLiteralForTest(value){if(closed||typeof value!=='string')throw Error('Require private fixture literal.');raw=value;externalChanges++;}
 });
}
