// Staged OWNER READINESS adapter only. No client/route activation, transfer,
// scene action, storage write or live station-v2 acceptance. Read/inspect the
// existing same-key journal under a real Web Lock when available; state and
// bank remain private immutable projections, not a second writable store.
import {STORAGE_KEY,STATION_SAVE_SCHEMA,acquireEditorLease,createSessionStore,snapshotSession} from './session.mjs';
import {exactRawSha256} from './coupon-inspection-handoff.mjs';
import {emptyBank,saveSlot,loadSlot} from './program.mjs';

export const OWNER_READINESS_SCOPE='station-owner-readiness-only';
const UNSUPPORTED_CUSTODY_SCHEMA='bts.ks4523d.station.v2';
const MAX_RAW=6_000_000;
const scopes=new WeakMap();
const readonlyLease=notice=>({held:()=>false,release:()=>{},notice});
const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;};
// A scope denotes prior requests by this one local scene/client. It never
// polls or retries a competing tab, and deliberately tracks request promise
// settlement, not the synchronous held=false on release.
export function createStationOwnerScope(){
 const token=Object.freeze({scope:OWNER_READINESS_SCOPE});scopes.set(token,{retired:Promise.resolve()});return token;
}
function requestScoped(scope,locks,isClosed){
 const state=scopes.get(scope);
 if(!state)throw Error('Require a private station-owner scope.');
 const predecessor=state.retired;
 let retire;
 const done=new Promise(resolve=>{retire=resolve;});
 state.retired=predecessor.then(()=>done);
 return (async()=>{
  await predecessor;
  if(isClosed()){retire();return readonlyLease('Owner request retired before lock acquisition.');}
  let requested=false,acquired;
  try{
   let request;
   try{request=locks?.request;}catch{}
   const observed=typeof request==='function'?{request(...args){
    const result=request.call(locks,...args);requested=true;
    void Promise.resolve(result).then(retire,retire);return result;
   }}:undefined;
   acquired=await acquireEditorLease(observed,STORAGE_KEY);
  }catch(e){acquired=readonlyLease('Editor-lock service failed. Inspection only.');}
  finally{if(!requested)retire();}
  if(isClosed())acquired.release();
  return acquired;
 })();
}
const invalidRole=role=>!['08-02','12-01'].includes(role);
const activeStatuses=new Set(['legacy-source-observed','legacy-source-readonly','legacy-empty','receiver-unavailable']);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function memoryWitnesses(run){
 return run.events.filter(e=>e.ok&&(e.payload?.type==='programSave'||e.payload?.type==='programLoad'||
  e.payload?.type==='programAdopt'&&e.payload.sourceSlot!==null)).map(e=>{
   const a=e.payload,adopt=a.type==='programAdopt';
   return {type:a.type,slot:adopt?a.sourceSlot.slot:a.slot,revision:adopt?a.sourceSlot.revision:a.slotRevision,config:a.config};
 });
}
// A portable run replays independently of the station bank. A readiness
// claim must also bind each accepted memory witness to the actual retained
// bank's global event index, then replay any derivable continuous SAVE/LOAD
// history in order. Earlier unrelated or imported histories can remain
// inspectable as historical bytes, never gain an editor/readiness claim.
function bankReadiness(witnesses,bank){
 const invalid=message=>({valid:false,historical:false,message});
 const historical=message=>({valid:true,historical:true,message});
 const verified={valid:true,historical:false,message:''};
 if(!witnesses.length)return verified;
 for(const w of witnesses){
  const b=Number.isSafeInteger(w.revision)&&w.revision>0?bank.events[w.revision-1]:null;
  if(!b||b.index!==w.revision||b.slot!==w.slot||!eq(b.program,w.config))
   return invalid('Saved source memory witness is absent from the exact retained bank index/slot/config.');
 }
 const first=witnesses.findIndex(w=>w.type==='programSave');
 function matchesSlot(at,w){try{const q=loadSlot(at,w.slot);return q.revision===w.revision&&eq(q.program,w.config);}catch{return false;}}
 if(first===-1){
  // No save in this run from which to derive a prior bank prefix. A
  // witness still current in the retained bank is directly checkable;
  // overwritten copies are valid historical evidence, not readiness.
  return witnesses.every(w=>matchesSlot(bank,w))?verified:
   historical('Historical programme copy refers to a superseded slot; no current source readiness established.');
 }
 // Immediately before the first witnessed SAVE the bank must contain
 // exactly its prior global prefix. Replay that prefix by the same
 // canonical slot operations as the existing source store.
 let at=emptyBank();
 try{
  for(const b of bank.events.slice(0,witnesses[first].revision-1)){
   at=saveSlot(at,b.slot,b.program,at.revision,b.priorRevision);
   if(!eq(at.events.at(-1),b))return invalid('The prior retained bank prefix cannot be replayed exactly.');
  }
  for(const w of witnesses){
   if(w.type==='programSave'){
    if(w.revision>at.revision+1)return historical('Unrelated bank events interrupt this saved source history; no continuous readiness established.');
    if(w.revision!==at.revision+1)return invalid('Saved source SAVE is not the next chronological bank event.');
    const prior=at.slots.find(q=>q.slot===w.slot)?.revision??0;
    const next=saveSlot(at,w.slot,w.config,at.revision,prior);
    if(!eq(next.events.at(-1),bank.events[at.revision]))return invalid('Saved source SAVE does not match the next exact retained bank event.');
    at=next;
   }else if(!matchesSlot(at,w))return invalid('Saved source LOAD/adoption was not the then-current exact slot revision/config.');
  }
 }catch{return invalid('Saved source bank chronology cannot be replayed.');}
 if(!eq(at,bank))return historical('Later instrument bank history is outside this saved source run; no continuous readiness established.');
 return verified;
}
function sourceProjection(raw){
 // Private read-only captured-byte view. This is not a persisted/copying
 // storage authority: it cannot write, archive, replace or re-read another
 // key, and the actual raw lifecycle is handled by the owner wrapper.
 const captured={getItem(key){if(key!==STORAGE_KEY)throw Error('Outside captured station key.');return raw;}};
 const journal=createSessionStore(captured,STORAGE_KEY,()=>false);
 if(journal.recoveryBlocked||journal.programUnavailable)
  return {status:'retained-raw',notice:journal.notice,activeRun:null,programBank:null,bankStored:false,storedCanonical:false};
 if(raw===null)return {status:'legacy-empty',notice:'No saved source or programme bank. No workpiece has been loaded.',activeRun:null,programBank:null,bankStored:false,storedCanonical:false};
 const p=JSON.parse(raw),run=snapshotSession(journal.initial);
 const bankStored=p?.schema===STATION_SAVE_SCHEMA,bank=bankStored?journal.programBank():null;
 const witnesses=memoryWitnesses(run);
 const canonical=eq(bankStored?p.activeRun:p,run)&&(!bankStored||eq(p.programBank,bank));
 if(!bankStored&&witnesses.length)return {status:'legacy-historical',
  notice:'Portable historical run contains programme-memory witnesses but no retained instrument bank. Read-only history/raw; no current source readiness.',
  activeRun:run,programBank:null,bankStored:false,storedCanonical:canonical};
 if(bankStored){
  const checked=bankReadiness(witnesses,bank);
  if(!checked.valid)return {status:'retained-raw',notice:checked.message+' Exact source raw retained, no editor or bank authority.',
   activeRun:null,programBank:null,bankStored:false,storedCanonical:false};
  if(checked.historical)return {status:'legacy-historical',notice:checked.message+' Read-only history/raw.',
   activeRun:run,programBank:bank,bankStored,storedCanonical:canonical};
 }
 return {status:'legacy-readable',notice:'Existing source verified for read-only inspection; no custody operation admitted.',
  activeRun:run,programBank:bank,bankStored,storedCanonical:canonical};
}
// Synchronous handle allocation registers lifecycle guards BEFORE waiting
// for a lock or hashing. A late lock callback is always released when its
// owner has closed. Aborted calls do not auto-rearm after BFCache/pageshow.
export function openStationOwnerReadiness(options={}){
 const role=options.role??'08-02',scope=options.scope??createStationOwnerScope(),signal=options.signal;
 let backing=options.storage,locks=options.locks,events=options.lifecycle;
 if(backing===undefined)try{backing=globalThis.localStorage;}catch{backing=null;}
 if(locks===undefined)try{locks=globalThis.navigator?.locks;}catch{locks=null;}
 if(events===undefined)events=globalThis.window??null;
 let closed=false,lease=null,rawKnown=false,raw=null,sha=null,projection=null,status='opening',notice='Opening read-only station authority.';
 let finishStop;const stop=new Promise(resolve=>{finishStop=resolve;});
 let registered=false,registeredAbort=false;
 function releaseLease(){const held=lease;lease=null;held?.release();}
 function unregister(){
  if(registered){registered=false;try{events.removeEventListener('pagehide',onPagehide);}catch{}try{events.removeEventListener('storage',onStorage);}catch{}}
  if(registeredAbort){registeredAbort=false;try{signal.removeEventListener('abort',onAbort);}catch{}}
 }
 function finish(next,message){
  if(closed)return false;
  closed=true;status=next;notice=message;releaseLease();unregister();
  finishStop();return true;
 }
 function onAbort(){finish('closed','Station owner aborted; no mutation admitted.');}
 function onPagehide(){finish('closed','Page hidden for navigation/cache; station editor released. Reload or explicitly reopen.');}
 function read(){
  if(!backing||typeof backing.getItem!=='function')throw Error('Browser storage unavailable.');
  const text=backing.getItem(STORAGE_KEY);
  if(text!==null&&typeof text!=='string')throw Error('Storage did not return exact string or null.');
  return text;
 }
 function ensureCurrent(){
  if(closed||!rawKnown)return false;
  if(status==='legacy-source-observed'&&!lease?.held()){finish('lease-lost','Station editor lease lost; snapshot is historical only.');return false;}
  try{if(read()!==raw){finish('stale','Station raw changed; previous snapshot historical only. Explicit reopen required.');return false;}}
  catch{finish('storage-unavailable','Cannot re-read station bytes; previous snapshot historical only.');return false;}
  return !closed;
 }
 function onStorage(event){if(event?.key===STORAGE_KEY||event?.key===null)ensureCurrent();}
 function report(){
  const rawObservedCurrent=rawKnown&&!closed&&ensureCurrent();
  const sourceCurrent=rawObservedCurrent&&activeStatuses.has(status)&&!!projection;
  const historicalOnly=rawObservedCurrent&&status==='legacy-historical'&&!!projection;
  return freeze({scope:OWNER_READINESS_SCOPE,stationId:'08-02',role,storageKey:STORAGE_KEY,status,notice,
   rawObservedCurrent,sourceSnapshotObservedCurrent:sourceCurrent,leaseObservedActive:!!(lease?.held()&&!closed),readOnly:true,
   // A callback-local active predicate can lag actual lock theft/loss
   // until the Web Locks request Promise settles. Never claim authority.
   lockOwnershipVerified:false,commitAuthority:false,mutationAdmitted:false,transferAdmitted:false,receiverAdmitted:false,rawSha256:sha,rawLength:rawKnown&&raw!==null?raw.length:null,
   hasSavedRun:!!(sourceCurrent&&projection.activeRun),bankStored:!!(sourceCurrent&&projection.bankStored),
   storedCanonical:!!(sourceCurrent&&projection.storedCanonical),
   activeRun:sourceCurrent?projection.activeRun:null,programBank:sourceCurrent?projection.programBank:null,
   historicalOnly,historicalRun:historicalOnly?projection.activeRun:null,historicalProgramBank:historicalOnly?projection.programBank:null,
   retainedRawAvailable:rawKnown&&raw!==null});
 }
 function rawSnapshot(){
  const state=report();
  return freeze({scope:OWNER_READINESS_SCOPE,exactLiteral:true,available:rawKnown&&raw!==null,
   raw:rawKnown?raw:null,rawSha256:sha,literalObservedCurrent:state.rawObservedCurrent,sourceSnapshotObservedCurrent:state.sourceSnapshotObservedCurrent,
   historicalOnly:!state.sourceSnapshotObservedCurrent,lockOwnershipVerified:false,commitAuthority:false,
   mutationAdmitted:false,transferAdmitted:false});
 }
 // Exact literal read comparison while the local callback still reports
 // active, *not* verified contemporaneous ownership, a write token or a
 // CAS guarantee. Another exclusive request using steal may enter before
 // this old callback observes rejection. No mutation API is exposed.
 function compareCurrentLiteral(expectedRaw){
  const r=report(),match=role==='08-02'&&r.status==='legacy-source-observed'&&r.leaseObservedActive&&r.rawObservedCurrent&&
    typeof expectedRaw==='string'&&expectedRaw===raw;
  return freeze({scope:OWNER_READINESS_SCOPE,literalMatchesObserved:match,readComparisonOnly:true,
   leaseObservedActive:r.leaseObservedActive,lockOwnershipVerified:false,commitAuthority:false,mutationAdmitted:false,transferAdmitted:false,
   rawSha256:match?sha:null,rawLength:match?raw.length:null,status:r.status});
 }
 function close(){return finish('closed','Station owner closed; no mutation admitted.');}
 if(invalidRole(role)||!scopes.has(scope)){finish('invalid-request','Unknown role or owner scope; no lock requested.');}
 if(!closed&&events?.addEventListener&&events?.removeEventListener){
  registered=true;
  try{events.addEventListener('pagehide',onPagehide);events.addEventListener('storage',onStorage);}
  catch{finish('invalid-request','Unable to establish station lifecycle guards.');}
 }
 if(!closed&&signal){
  if(signal.aborted)onAbort();
  else if(typeof signal.addEventListener==='function'&&typeof signal.removeEventListener==='function'){
   registeredAbort=true;try{signal.addEventListener('abort',onAbort,{once:true});if(signal.aborted)onAbort();}
   catch{finish('invalid-request','Unable to establish station abort guard.');}
  }
 }
 async function initialize(){
  if(closed)return;
  let acquired;
  try{acquired=await requestScoped(scope,locks,()=>closed);}
  catch{acquired=readonlyLease('Editor-lock service unavailable.');}
  if(closed){acquired.release();return;}
  lease=acquired;
  let captured;
  try{captured=read();}catch{finish('storage-unavailable','Browser storage unavailable. No saved source or bank loaded.');return;}
  if(closed)return;
  raw=captured;rawKnown=true;
  // Do not hash arbitrary unbounded corruption. It remains recoverable as
  // exact original bytes; absence of hash never enables source authority.
  if(raw!==null&&raw.length>0&&raw.length<=MAX_RAW){
   let verifiedSha;
   try{verifiedSha=await exactRawSha256(raw);}
   catch{finish('retained-raw','Exact SHA-256 unavailable. Retain raw bytes; no source authority.');return;}
   if(closed||!ensureCurrent())return;
   sha=verifiedSha;
  }
  if(closed||!ensureCurrent())return;
  if(raw!==null&&(!sha||raw.length>MAX_RAW)){
   finish('retained-raw','Empty or oversized stored bytes retained for recovery only.');return;
  }
  // Deliberately refuse every station.v2 envelope in this stage, including
  // modeled pure-replay-only output and any future live schema we cannot
  // yet admit. Never use the pure coordinator as a browser authority.
  if(raw!==null){
   try{
    const q=JSON.parse(raw);if(q?.schema===UNSUPPORTED_CUSTODY_SCHEMA){
     finish('retained-unsupported-custody','Station-v2 custody is not live in this opener. Exact raw retained; no active specimen loaded.');return;
    }
    // The new readiness path does not promote ambiguous historical text.
    // Canonical field/value replay may normalize older run snapshots, but
    // duplicate fields or noncanonical numeric tokens remain raw recovery.
    const normalized=raw.replace(/("(?:[^"\\]|\\.)*")|[ \t\r\n]+/g,(all,str)=>str?JSON.stringify(JSON.parse(str)):'');
    if(normalized!==JSON.stringify(q)){finish('retained-raw','Ambiguous or noncanonical station text retained without a source claim.');return;}
   }catch{/* canonical legacy replay below supplies the recovery notice */}
  }
  let verified;
  try{verified=sourceProjection(raw);}catch{finish('retained-raw','Legacy source snapshot cannot be verified; exact original retained.');return;}
  if(closed||!ensureCurrent())return;
  if(verified.status==='retained-raw'){finish('retained-raw',verified.notice);return;}
  projection=freeze(verified);
  if(verified.status==='legacy-historical'){
   releaseLease();status='legacy-historical';notice=verified.notice;
  }else if(role==='12-01'){
   releaseLease();status='receiver-unavailable';notice='No live 12-01 coupon custody exists. Historical source inspection only; receiver not admitted.';
  }else if(verified.status==='legacy-empty'){
   releaseLease();status='legacy-empty';notice=verified.notice;
  }else if(lease?.held()){
   status='legacy-source-observed';notice=verified.storedCanonical?
    'Verified source replay and literal read; local station lease callback observed active. No contemporaneous lock/commit authority verified.':
    'Verified parked replay only; local station lease callback observed active. Recovery normalization is not a stored write or commit authority.';
  }else{status='legacy-source-readonly';notice=acquired.notice||'Read-only current legacy snapshot; no station editor owned.';releaseLease();}
  ensureCurrent();
 }
 // A pending native lock request/digest must not keep the caller awaiting
 // a cached or closed page. It will still settle/release privately.
 const initialized=initialize().catch(()=>finish('retained-raw','Station readiness failed; no source mutation admitted.'));
 const ready=Promise.race([initialized,stop]).then(()=>report());
 return Object.freeze({ready,report,rawSnapshot,compareCurrentLiteral,close});
}
