// Transaction foundation for the unchanged station key. Production mutation
// is deliberately unavailable: no source/receiver admission or live caller
// exists. The only exercised writer is a private Node-test-only disposable
// memory slot. No caller-supplied storage or boolean can activate it on site.
import {STORAGE_KEY} from './session.mjs';
import {exactRawSha256,SEATS} from './coupon-inspection-handoff.mjs';
import {openLiveCustodyEnvelope,proposeLiveCustodyTransition,LIVE_SCOPE} from './station-custody-live-codec.mjs';

export function liveCustodyTransactionAvailability(){
 return Object.freeze({scope:LIVE_SCOPE,storageKey:STORAGE_KEY,productionMutationAvailable:false,liveMutationAdmitted:false,
  lockOwnershipVerified:false,sourceInputAdmitted:false,receiverInputAdmitted:false,storageWrites:0,
  reason:'No actual source/receiver custody authority; production writes are unavailable.'});
}
const fixturePermits=new WeakSet();
const freeze=o=>Object.freeze(o);
const acceptRole=role=>role==='08-02'||role==='12-01';
function roleCanPrepare(role,state){
 if(state.complete)return false;
 // Source can explicitly take back a dispatched specimen still in the
 // transfer tray if the receiver is unavailable, or return after unseat.
 // The real source must later prove physical tray presence; this fixture
 // only agrees with the restricted structural seat topology.
 if(role==='08-02')return state.sequence===0&&state.seat===SEATS.home||
  state.seat===SEATS.tray&&['dispatch','unseat'].includes(state.data.custody?.events.at(-1)?.action);
 return role==='12-01'&&(state.seat===SEATS.stage||
  state.seat===SEATS.tray&&state.data.custody?.events.at(-1)?.action==='dispatch');
}
function deferred(){let resolve;const promise=new Promise(r=>{resolve=r;});return {promise,resolve};}

function openFixtureOwner(permit,storage,locks,role){
 if(!fixturePermits.has(permit)||!acceptRole(role))throw Error('Require private disposable fixture permission and exact role.');
 const ready=deferred(),settled=deferred(),hold=deferred(),plans=new WeakMap();
 let status='opening',closed=false,active=false,generation=0,current=null,lastRaw=null,rawKnown=false,committing=false;
 let lockCallbackEntered=false,requestSettled=false,writeOutcome=null,notice='Opening actual Node lock callback.';
 const report=()=>freeze({scope:LIVE_SCOPE,fixtureOnly:true,durable:false,storageKey:STORAGE_KEY,role,status,notice,
  productionMutationAvailable:false,liveMutationAdmitted:false,lockOwnershipVerified:false,commitAuthority:false,
  nodeLockCallbackEntered:lockCallbackEntered,nodeLeaseObservedActive:active&&!closed,nodeLockRequestSettled:requestSettled,
  structurallyValidated:!!current,rawAvailable:rawKnown&&lastRaw!==null,retainedRaw:lastRaw,
  // A locally retained structural candidate is not a contemporaneous raw or lock claim.
  rawFreshnessVerified:false,writeOutcome,reconciliationRequired:writeOutcome?.requiresReconciliation===true,
  current:active&&!closed&&status==='ready'?current:null,historical:current&&(!active||closed||status!=='ready')?current:null,
  sceneApplied:false,actualInputVerified:false,operationQualified:false});
 function finish(next,message){
  if(closed)return false;
  closed=true;active=false;generation++;status=next;notice=message;hold.resolve();ready.resolve(report());return true;
 }
 const close=()=>finish('closed','Local fixture owner closed; no automatic rearm.');
 const live=(before,epoch)=>!closed&&active&&status==='ready'&&current===before&&generation===epoch;
 function read(){
  const text=storage.read(STORAGE_KEY);
  if(text!==null&&typeof text!=='string')throw Error('Fixture storage must return exact string or null.');
  lastRaw=text;rawKnown=true;return text;
 }
 function currentLiteral(before,epoch){
  if(!live(before,epoch))return false;
  let raw;
  try{raw=read();}catch{finish('read-unavailable','Exact fixture raw cannot be read; frozen.');return false;}
  if(!live(before,epoch))return false; // including synchronous reentrant retirement
  if(raw!==before.raw){finish('stale','Literal source changed; old view historical only.');return false;}
  return true;
 }
 function recordWrite(p,outcome,returned,readback,requiresReconciliation){
  // Keep this even if a reentrant close already retired the callback.
  // A successful write and the absent scene must never be conflated.
  writeOutcome=freeze({outcome,writeReturned:returned,exactCandidateReadback:readback,
   previousRawSha256:p.before.rawSha256,candidateRawSha256:p.next.rawSha256,
   requiresReconciliation,fixtureOnly:true,sceneApplied:false,durable:false});
 }
 const refuse=(code,extra={})=>freeze({ok:false,code,fixtureOnly:true,fixtureWriteCommitted:false,storageWriteAttempts:0,
  durable:false,productionMutationAvailable:false,liveMutationAdmitted:false,sceneApplied:false,operationQualified:false,...extra});
 async function prepare(request){
  const before=current,epoch=generation;
  if(!before||committing||!currentLiteral(before,epoch))return refuse('OWNER_OR_RAW_REFUSED');
  const proposed=await proposeLiveCustodyTransition(before,request);
  // The proposed raw has completed asynchronous hashing and independent
  // replay. It is not an authority. A same-role current owner is required
  // again after the await, including descriptor/proxy reentrancy.
  if(!currentLiteral(before,epoch))return refuse('STALE_OR_RETIRED_PREPARATION');
  if(!proposed.ok)return refuse(proposed.code,{message:proposed.message});
  if(!roleCanPrepare(role,before)||proposed.state.data.custody.events.at(-1).actor!==role)return refuse('ROLE_REFUSED');
  const ticket=freeze({kind:'disposable-fixture-prepared-custody',scope:LIVE_SCOPE,rawSha256:proposed.state.rawSha256,sequence:proposed.state.sequence});
  plans.set(ticket,{before,epoch,next:proposed.state});
  return freeze({ok:true,code:'FIXTURE_PREPARED_ONLY',ticket,fixtureOnly:true,durable:false,storageWriteAttempts:0,
   productionMutationAvailable:false,liveMutationAdmitted:false,sceneApplied:false,operationQualified:false});
 }
 function commit(ticket){
  const p=plans.get(ticket);
  // One presentation consumes the ticket, even when the owner or current
  // raw changed. No reentrant or later revived permission.
  if(p)plans.delete(ticket);
  if(!p)return refuse('UNTRUSTED_OR_CONSUMED_TICKET');
  if(committing)return refuse('REENTRANT_COMMIT');
  if(!live(p.before,p.epoch)||!roleCanPrepare(role,p.before))return refuse('OWNER_OR_ROLE_REFUSED');
  committing=true;
  try{
   // Final synchronous compare, followed by ONE storage write, no await.
   // Read can retire a reentrant fixture owner; recheck its exact epoch.
   if(!currentLiteral(p.before,p.epoch)||!live(p.before,p.epoch))return refuse('OWNER_OR_RAW_REFUSED');
   let writeReturned=false;
   try{storage.write(STORAGE_KEY,p.next.raw);writeReturned=true;}
   catch(error){
    let actual;
    try{actual=read();}catch{}
    if(actual===p.before.raw){
     recordWrite(p,'refused-prior-retained',false,false,false);
     finish('write-refused','One fixture write refused; exact prior raw retained.');
     return refuse('WRITE_REFUSED',{storageWriteAttempts:1,priorLiteralRetained:true,message:String(error?.message??error)});
    }
    // Exception after side effect or unreadable result: never restore raw.
    recordWrite(p,'unconfirmed-write',false,actual===p.next.raw,true);
    finish('write-reconciliation-required','Write outcome cannot be confirmed; freeze and reopen exact observed raw.');
    return refuse('WRITE_RECONCILIATION_REQUIRED',{fixtureWriteCommitted:null,storageWriteAttempts:1,writeReturned:false,requiresReconciliation:true});
   }
   let actual;
   try{actual=read();}catch{
    recordWrite(p,'unconfirmed-write',writeReturned,false,true);
    finish('write-reconciliation-required','Write returned but readback unavailable; never roll back.');
    return refuse('WRITE_RECONCILIATION_REQUIRED',{fixtureWriteCommitted:null,storageWriteAttempts:1,writeReturned,requiresReconciliation:true});
   }
   if(actual!==p.next.raw){
    recordWrite(p,'unconfirmed-write',writeReturned,false,true);
    finish('write-reconciliation-required','Write returned but exact literal readback differs; no rollback.');
    return refuse('WRITE_RECONCILIATION_REQUIRED',{fixtureWriteCommitted:null,storageWriteAttempts:1,writeReturned,requiresReconciliation:true});
   }
   // Durable-in-FIXTURE (not browser or user storage) result. No scene has
   // accepted it. End this owner, retain committed structural state for
   // explicit fresh open. A future real scene adapter must reconcile first.
   const retiredDuringWrite=!live(p.before,p.epoch);
   recordWrite(p,'confirmed-fixture-write',true,true,true);
   current=p.next;finish('committed-needs-reconciliation','Exact fixture write/readback confirmed; no scene applied; explicit reopen.');
   return freeze({ok:true,code:'FIXTURE_WRITE_CONFIRMED_SCENE_NOT_APPLIED',fixtureOnly:true,fixtureWriteCommitted:true,
    storageWriteAttempts:1,writeReturned,exactReadback:true,durable:false,productionMutationAvailable:false,liveMutationAdmitted:false,
    sceneApplied:false,requiresReconciliation:true,retiredDuringWrite,operationQualified:false,state:p.next});
  }finally{committing=false;}
 }
 // Register local lifecycle before actual asynchronous callback acquisition.
 // A released/closed handle cannot auto-rearm on a late callback.
 let request;
 try{
  request=locks.request(STORAGE_KEY,{mode:'exclusive',ifAvailable:true},async lock=>{
   if(!lock){finish('competing-owner','Another actual Node lock callback owns the name.');return;}
   lockCallbackEntered=true;
   if(closed)return;
   if(lock.name!==STORAGE_KEY||lock.mode!=='exclusive'){finish('lock-refused','Unexpected lock descriptor.');return;}
   active=true;const epoch=generation;
   try{
    const captured=read();
    if(typeof captured!=='string'){finish('source-unavailable','No exact eligible saved source.');return;}
    const state=await openLiveCustodyEnvelope(captured,await exactRawSha256(captured));
    if(closed||!active||generation!==epoch)return;
    const reread=read();
    if(closed||!active||generation!==epoch)return;
    if(reread!==captured){finish('stale','Literal changed during async open; no active view.');return;}
    current=state;
    if(!roleCanPrepare(role,state)){finish('role-read-only','This role has no next transition in the current restricted trip.');return;}
    status='ready';notice='Actual Node lock callback observed; disposable fixture permission only.';ready.resolve(report());
    await hold.promise;
   }catch(e){finish('retained-source-refused',String(e?.message??e));}
   finally{active=false;}
  });
 }catch(e){finish('lock-refused',String(e?.message??e));}
 Promise.resolve(request).then(()=>{
  requestSettled=true;if(!closed)finish('lock-ended','Actual fixture lock callback ended.');settled.resolve(report());
 },e=>{
  requestSettled=true;if(!closed)finish('lock-request-failed',String(e?.message??e));settled.resolve(report());
 });
 return freeze({ready:ready.promise,settled:settled.promise,report,close,prepare,commit});
}

// Explicit disposable Node test harness, deliberately incapable of receiving
// or touching a caller's actual Storage implementation. Browser cannot
// activate it (Node test context and builtin module required); even a spoofed
// caller would only create its own private in-memory slot, not user storage.
// Fault hooks below are testimony of injected test conditions, not source
// authority or a public production boolean. Actual Node Web Locks only.
export async function createDisposableNodeCustodyFixture(raw){
 if(typeof globalThis.window!=='undefined'||globalThis.process?.release?.name!=='node'||!globalThis.process?.env?.NODE_TEST_CONTEXT)
  throw Error('Disposable transaction harness is available only within Node test runner.');
 await import('node:worker_threads');
 const locks=globalThis.navigator?.locks;
 if(typeof locks?.request!=='function'||typeof locks?.query!=='function'||typeof raw!=='string')
  throw Error('Require actual Node Web Locks and a disposable raw string.');
 // Never read or write the browser's Storage from this module.
 let literal=raw,reads=0,attempts=0,writes=0,externalChanges=0,readError=null,writeError=null,beforeRead=null,afterWrite=null;
 const permit=freeze({kind:'private-disposable-node-memory'});fixturePermits.add(permit);
 const storage={
  read(key){
   if(key!==STORAGE_KEY)throw Error('Wrong disposable key.');reads++;
   const hook=beforeRead;beforeRead=null;if(hook)hook();
   const error=readError;readError=null;if(error)throw error;
   return literal;
  },
  write(key,next){
   if(key!==STORAGE_KEY||typeof next!=='string')throw Error('Wrong disposable key/value.');attempts++;
   const error=writeError;writeError=null;if(error)throw error;
   literal=next;writes++;
   const hook=afterWrite;afterWrite=null;if(hook)hook();
  }
 };
 const requireError=e=>{if(!(e instanceof Error))throw Error('Use a disposable Error fault.');return e;};
 return freeze({fixtureOnly:true,productionMutationAvailable:false,open:role=>openFixtureOwner(permit,storage,locks,role),
  raw:()=>literal,stats:()=>freeze({reads,attempts,writes,externalChanges}),replaceRawForTest:next=>{
   if(typeof next!=='string')throw Error('Use a disposable raw string.');literal=next;externalChanges++;
  },
  failNextReadForTest:e=>{readError=requireError(e);},failNextWriteForTest:e=>{writeError=requireError(e);},
  beforeNextReadForTest:fn=>{if(typeof fn!=='function')throw Error('Use explicit test hook.');beforeRead=fn;},
  afterNextWriteForTest:fn=>{if(typeof fn!=='function')throw Error('Use explicit test hook.');afterWrite=fn;}
 });
}
