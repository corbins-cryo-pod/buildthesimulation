// Pure proposed station-v2 envelope and one-authority transaction MODEL.
// No live localStorage, Web Locks, route, scene, user input or receiver fit.
// The explicit pure-replay-only scope MUST NOT be admitted as live custody by
// a later production opener. Serialization validates a possible history,
// not that an input, movement, capture, or durable browser write occurred.
import {prepareInspectionPlan, exactRawSha256, SEATS} from './coupon-inspection-handoff.mjs';
import {restoreSession,snapshotSession,STATION_SAVE_SCHEMA} from './session.mjs';
import {restoreBank,saveSlot,loadSlot} from './program.mjs';

export const STATION_CUSTODY_SCHEMA='bts.ks4523d.station.v2';
export const CUSTODY_JOURNAL_SCHEMA='bts.08-02-12-01-custody-journal.v1';
export const PURE_SCOPE='pure-replay-only';
const MAX_RAW=6_000_000;
const MAX_MOVES=5; // one proposed trip, optional inspect, guaranteed return
const okHex=s=>typeof s==='string'&&/^[0-9a-f]{64}$/.test(s);
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return d&&d.enumerable&&Object.hasOwn(d,'value')?d.value:undefined;};
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const prefix=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length<=b.length&&a.every((v,i)=>eq(v,b[i]));
function need(condition,code,message){if(!condition){const e=new Error(message);e.code=code;throw e;}}
function exact(o,keys){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype)return false;
 const actual=Reflect.ownKeys(o),expected=new Set(keys);
 return actual.length===keys.length&&actual.every(k=>typeof k==='string'&&expected.has(k)&&Object.getOwnPropertyDescriptor(o,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
}
// Snapshot untrusted inert records exactly once. Proxy traps may be
// reentrant even without getters; the modeled authority rechecks its
// current token/snapshot after this observation and before acceptance.
function snapshotRecord(o){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype)return null;
 const copy={};
 for(const k of Reflect.ownKeys(o)){
  const d=Object.getOwnPropertyDescriptor(o,k);
  if(typeof k!=='string'||!d||!d.enumerable||!Object.hasOwn(d,'value'))return null;
  Object.defineProperty(copy,k,{value:d.value,enumerable:true});
 }
 return Object.freeze(copy);
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function parse(raw){
 need(typeof raw==='string'&&raw.length>0&&raw.length<=MAX_RAW,'INVALID_RAW','Require bounded exact JSON text.');
 let parsed,normalized;
 try{
  parsed=JSON.parse(raw);
  normalized=raw.replace(/("(?:[^"\\]|\\.)*")|[ \t\r\n]+/g,(all,s)=>s?JSON.stringify(JSON.parse(s)):'');
 }catch{need(false,'INVALID_RAW','Invalid JSON text.');}
 need(normalized===JSON.stringify(parsed),'INVALID_RAW','Duplicate fields, noncanonical numeric tokens or invalid data.');
 return parsed;
}
const ownerAt=Object.freeze({[SEATS.home]:'08-02',[SEATS.tray]:'virtual-transfer-tray',[SEATS.stage]:'12-01'});
const moves=Object.freeze({
 dispatch:{actor:'08-02',from:SEATS.home,to:SEATS.tray},
 seat:{actor:'12-01',from:SEATS.tray,to:SEATS.stage},
 inspect:{actor:'12-01',from:SEATS.stage,to:SEATS.stage},
 unseat:{actor:'12-01',from:SEATS.stage,to:SEATS.tray},
 return:{actor:'08-02',from:SEATS.tray,to:SEATS.home}
});
for(const value of Object.values(moves))Object.freeze(value);
const rights=new WeakSet();
const register=o=>{freeze(o);rights.add(o);return o;};
const rootState=()=>({sequence:0,seat:SEATS.home,owner:ownerAt[SEATS.home],complete:false,inspectionSequence:null,events:[]});
function modelReference(source,sequence){
 const [a,b]=source.geometry.pads,wire=source.geometry.bonds[0];
 return {schema:'bts.08-02-12-01-geometric-reference-plan.v1',scope:PURE_SCOPE,stationId:'12-01',
  sampleId:source.source.sampleId,revision:source.source.revision,sequence,
  sourceRawSha256:source.sourceRawSha256,geometrySha256:source.geometrySha256,
  modelPadCenterDistanceUm:Math.hypot(...a.centerUm.map((v,i)=>b.centerUm[i]-v)),
  modelLoopApexCenterZUm:Math.max(...wire.points.map(p=>p.centerZUm)),modelMaximumUpperZUm:Math.max(...wire.points.map(p=>p.upperZUm)),
  modelClearanceUm:wire.gapUm,modelRibbonLengthUm:wire.lengthUm,
  actualFitVerified:false,acquired:false,actualLock:null,opticalImage:null,measuredDimensions:null,calibration:null,
  measuredContinuity:null,actualDefects:null,operationQualified:false};
}
function step(source,current,action,actor){
 const m=typeof action==='string'&&Object.hasOwn(moves,action)?moves[action]:null;
 need(m&&m.actor===actor,'INCOMPATIBLE_ACTOR','Choose the proposed source or receiver actor for this action.');
 need(!current.complete&&current.seat===m.from&&!(action==='inspect'&&current.inspectionSequence!==null),'INCOMPATIBLE_SEAT','Action not available at this seat or this completed trip.');
 // Bound the trip without trapping the workpiece: after an unseat, return
 // is the only safe next move. Do not spend the return reserve on a repeat.
 need(!(action==='seat'&&current.events.some(e=>e.action==='unseat')),'INCOMPATIBLE_SEAT','This one-trip plan requires return after unseating.');
 need(current.sequence<MAX_MOVES,'CAPACITY','One proposed trip only.');
 const sequence=current.sequence+1;
 const event={sequence,action,actor,from:current.seat,to:m.to,ownerBefore:current.owner,ownerAfter:ownerAt[m.to],
  sampleId:source.source.sampleId,revision:source.source.revision,sourceRawSha256:source.sourceRawSha256,
  geometrySha256:source.geometrySha256,scope:PURE_SCOPE,modeledOnly:true,
  ...(action==='inspect'?{inspectionPlan:modelReference(source,sequence)}:{})};
 return {sequence,seat:m.to,owner:ownerAt[m.to],complete:action==='return',
  inspectionSequence:action==='inspect'?sequence:current.inspectionSequence,events:[...current.events,event]};
}
function custody(source,current){
 return {schema:CUSTODY_JOURNAL_SCHEMA,scope:PURE_SCOPE,sourceRaw:source.sourceRaw,
  sourceRawSha256:source.sourceRawSha256,geometrySha256:source.geometrySha256,sequence:current.sequence,
  seat:current.seat,owner:current.owner,complete:current.complete,events:current.events,
  receiver:{stationId:'12-01',proposedSeated:current.seat===SEATS.stage,actualFitVerified:false,actualLock:null,
   acquired:false,inspectionSequence:current.inspectionSequence}};
}
function assertMemoryWitnesses(run,bank){
 for(const e of run.events){
  if(!e.ok)continue;
  const a=e.payload;
  if(a?.type==='programSave'||a?.type==='programLoad'){
   need(bank.events.some(b=>b.index===a.slotRevision&&b.slot===a.slot&&eq(b.program,a.config)),'BANK_WITNESS','Memory witness does not refer to its exact bank index.');
  }else if(a?.type==='programAdopt'&&a.sourceSlot!==null){
   need(bank.events.some(b=>b.index===a.sourceSlot?.revision&&b.slot===a.sourceSlot?.slot&&eq(b.program,a.config)),'BANK_WITNESS','Adopted source slot/index differs.');
  }
 }
}
// A completed *proposed* trip can retain a parked same-specimen descendant.
// No replacement or new departure authorized here. Validate entire source
// history, accepted links and bank replay before evaluating any suffix.
function validateHomeDescendant(priorRun,priorBank,run,bank){
 let recovered,verifiedBank;
 try{recovered=restoreSession(run);verifiedBank=restoreBank(bank);}catch{need(false,'REPLAY_MISMATCH','Canonical source run or bank replay refused.');}
 need(eq(snapshotSession(recovered),run)&&eq(verifiedBank,bank),'REPLAY_MISMATCH','Source or bank is not an exact canonical replay.');
 const d=recovered.device;
 need(d.phase==='reset'&&!d.assembly.pending&&!d.pendingProgram&&d.manualDemand===0&&
  !run.setup.panel.stitchPending&&(!run.setup.program||run.setup.program.dialog===null),'NOT_PARKED','Only a parked same-specimen source suffix belongs in this pure envelope.');
 need(run.sampleId===priorRun.sampleId&&eq(run.padMap,priorRun.padMap)&&run.revision>=priorRun.revision&&
  prefix(priorRun.operations,run.operations)&&prefix(priorRun.orientationWitnesses,run.orientationWitnesses)&&
  prefix(priorRun.programWitnesses,run.programWitnesses)&&prefix(priorRun.events,run.events),'SOURCE_FORK','Source run is not a descendant of the exact prior specimen.');
 need(prefix(priorBank.events,bank.events),'BANK_FORK','Bank does not descend from its exact prior history.');
 assertMemoryWitnesses(run,bank);
 // Replay each successful new programme witness against the exact bank
 // that existed *at that control event*, not merely an event in the final
 // historical bank. The actual store cannot LOAD a future or superseded
 // slot: SAVE consumes the next global revision, LOAD reads the then-current
 // saved revision/config. Historical pre-source witnesses were validated by
 // the original source adapter; this suffix starts at the known saved bank.
 let atBank=restoreBank(priorBank);
 for(const e of run.events.slice(priorRun.events.length)){
  if(!e.ok)continue;
  const a=e.payload;
  if(a?.type==='programSave'){
   need(a.slotRevision===atBank.revision+1,'BANK_CHRONOLOGY','Proposed SAVE must consume the next global bank index.');
   const previous=atBank.slots.find(b=>b.slot===a.slot)?.revision??0;
   let next;
   try{next=saveSlot(atBank,a.slot,a.config,atBank.revision,previous);}
   catch{need(false,'BANK_CHRONOLOGY','Proposed SAVE cannot be replayed against the then-current slot.');}
   const expected=bank.events[atBank.revision];
   need(eq(next.events.at(-1),expected),'BANK_CHRONOLOGY','Proposed SAVE differs from the next exact bank event.');
   atBank=next;
  }else if(a?.type==='programLoad'){
   let loaded;
   try{loaded=loadSlot(atBank,a.slot);}
   catch{need(false,'BANK_CHRONOLOGY','Proposed LOAD refers to a slot that did not yet exist.');}
   need(loaded.revision===a.slotRevision&&eq(loaded.program,a.config),'BANK_CHRONOLOGY','Proposed LOAD must read the then-current exact slot revision and programme.');
  }
 }
 need(eq(atBank,bank),'BANK_FORK','Proposed home bank must equal the chronologically replayed accepted SAVE outcomes.');
}
function candidate(raw,sha,data,source,current){
 return register({scope:PURE_SCOPE,durable:false,storageWrites:0,raw,rawSha256:sha,data,source,
  sequence:current.sequence,seat:current.seat,owner:current.owner,complete:current.complete,
  // Evidence only; live source authorization is not present in this module.
  sourceMutationProposable:current.complete&&current.seat===SEATS.home});
}
export async function openProposedCustodyEnvelope(raw,expectedRawSha256){
 const data=parse(raw);
 need(okHex(expectedRawSha256),'INVALID_DIGEST','Require exact expected UTF-16LE raw digest.');
 const sha=await exactRawSha256(raw);
 need(sha===expectedRawSha256,'STALE_RAW','Exact literal raw differs.');
 if(data?.schema===STATION_SAVE_SCHEMA){
  const source=await prepareInspectionPlan(raw,sha);
  return candidate(raw,sha,data,source,rootState());
 }
 need(exact(data,['schema','activeRun','programBank','custody'])&&data.schema===STATION_CUSTODY_SCHEMA,
  'UNSUPPORTED_ENVELOPE','Only exact source station.v1 or proposed station.v2 supported.');
 const c=data.custody;
 need(exact(c,['schema','scope','sourceRaw','sourceRawSha256','geometrySha256','sequence','seat','owner','complete','events','receiver'])&&
  c.schema===CUSTODY_JOURNAL_SCHEMA&&c.scope===PURE_SCOPE&&okHex(c.geometrySha256)&&
  Array.isArray(c.events)&&c.events.length>=1&&c.events.length<=MAX_MOVES,'INVALID_CUSTODY','Unexpected proposed custody scope, fields or capacity.');
 const source=await prepareInspectionPlan(c.sourceRaw,c.sourceRawSha256);
 need(source.geometrySha256===c.geometrySha256,'SOURCE_FORK','Exact source geometry digest differs.');
 let current=rootState();
 for(const e of c.events){
  const next=step(source,current,e?.action,e?.actor);
  need(eq(next.events.at(-1),e),'INVALID_CUSTODY','Proposed custody event differs from exact replay.');
  current=next;
 }
 need(eq(custody(source,current),c),'INVALID_CUSTODY','Proposed final seat/owner/receiver differs from exact replay.');
 if(!current.complete){
  need(eq(data.activeRun,source.source.activeRun)&&eq(data.programBank,source.source.programBank),'AWAY_SOURCE_MUTATION','Active run and bank must be exact original source while away.');
 }else validateHomeDescendant(source.source.activeRun,source.source.programBank,data.activeRun,data.programBank);
 return candidate(raw,sha,data,source,current);
}
const REQUEST=['action','actor','expectedRaw','expectedSequence','expectedOwner','sampleId','revision','sourceRawSha256','geometrySha256'];
const refusal=(state,code,message)=>({ok:false,code,message,state:rights.has(state)?state:null,scope:PURE_SCOPE,durable:false,storageWrites:0});
function baseRequest(state,r,keys){
 need(rights.has(state),'UNTRUSTED_STATE','Require a validated immutable proposed envelope.');
 need(exact(r,keys),'INVALID_REQUEST','Require closed inert request fields.');
 need(own(r,'expectedRaw')===state.raw,'STALE_RAW','Exact previous proposed raw differs.');
 need(Number.isSafeInteger(own(r,'expectedSequence'))&&own(r,'expectedSequence')===state.sequence&&own(r,'expectedOwner')===state.owner,'STALE_CUSTODY','Previous sequence or seat owner differs.');
 need(own(r,'sampleId')===state.source.source.sampleId&&own(r,'revision')===state.source.source.revision&&
   own(r,'sourceRawSha256')===state.source.sourceRawSha256&&own(r,'geometrySha256')===state.source.geometrySha256,'SOURCE_FORK','Exact immutable source identity differs.');
}
async function propose(state,request){
 try{
  const action=own(request,'action'),isHome=action==='homeSourceSuffix';
  baseRequest(state,request,isHome?[...REQUEST,'sourceSuffixRaw']:REQUEST);
  let data;
  if(isHome){
   need(own(request,'actor')==='08-02'&&state.complete&&state.seat===SEATS.home,'AWAY_SOURCE_MUTATION','Source operations cannot change a traveling coupon; finish this proposed return.');
   const q=parse(own(request,'sourceSuffixRaw'));
   need(exact(q,['schema','activeRun','programBank'])&&q.schema===STATION_SAVE_SCHEMA,'INVALID_REQUEST','Require exact typed candidate source snapshot, never a custody import.');
   validateHomeDescendant(state.data.activeRun,state.data.programBank,q.activeRun,q.programBank);
   need(q.activeRun.events.length>state.data.activeRun.events.length,'NO_CHANGE','Proposed source suffix has no new control outcomes.');
   data={schema:STATION_CUSTODY_SCHEMA,activeRun:q.activeRun,programBank:q.programBank,custody:state.data.custody};
  }else{
   // Initial v1 remains byte-identical until this separately proposed dispatch.
   const cur=state.data.schema===STATION_SAVE_SCHEMA?rootState():{
    sequence:state.sequence,seat:state.seat,owner:state.owner,complete:state.complete,
    inspectionSequence:state.data.custody.receiver.inspectionSequence,events:state.data.custody.events};
   const next=step(state.source,cur,action,own(request,'actor'));
   data={schema:STATION_CUSTODY_SCHEMA,activeRun:state.data.activeRun,programBank:state.data.programBank,custody:custody(state.source,next)};
  }
  const raw=JSON.stringify(data),sha=await exactRawSha256(raw);
  const next=await openProposedCustodyEnvelope(raw,sha);
  return {ok:true,code:'PROPOSED_ONLY',state:next,scope:PURE_SCOPE,durable:false,storageWrites:0};
 }catch(e){return refusal(state,e?.code??'INVALID_REQUEST',e?.message??'Proposal refused.');}
}
// Private model of exactly ONE authority. Lease tokens below are deliberately
// simulated, not Web Locks; observation argument is a model input, not a
// browser capability. This module never writes an authoritative byte.
export function createModeledCustodyCoordinator(initial){
 need(rights.has(initial),'UNTRUSTED_STATE','Require validated starting envelope.');
 let current=initial,active=null,modeledCommits=0;
 const prepared=new WeakMap();
 function acquireModeled(actor){
  if(active||!['08-02','12-01'].includes(actor))return null;
  active=Object.freeze({scope:PURE_SCOPE,actor});return active;
 }
 function releaseModeled(token){if(active!==token||!active)return false;active=null;return true;}
 async function prepareModeled(token,request){
  const before=current;
  if(!active||active!==token)return refusal(before,'MODELED_LEASE_REFUSED','No matching current simulated editor.');
  let input;
  try{input=snapshotRecord(request);}catch{return refusal(current,'INVALID_REQUEST','Require closed inert request fields.');}
  if(active!==token||current!==before)return refusal(current,'STALE_CUSTODY','Modeled editor or exact previous snapshot changed during request observation.');
  if(!input)return refusal(current,'INVALID_REQUEST','Require closed inert request fields.');
  if(own(input,'actor')!==token.actor)return refusal(before,'MODELED_LEASE_REFUSED','No matching current simulated editor.');
  const proposal=await propose(before,input);
  if(active!==token||current!==before)return refusal(current,'STALE_CUSTODY','Modeled editor or exact previous snapshot changed during preparation.');
  if(!proposal.ok)return proposal;
  const plan=Object.freeze({scope:PURE_SCOPE,expectedRaw:before.raw,candidateRaw:proposal.state.raw});
  prepared.set(plan,{token,before,next:proposal.state});
  return {ok:true,code:'MODELED_PREPARED',plan,state:before,scope:PURE_SCOPE,durable:false,storageWrites:0};
 }
 function simulateCommit(token,plan,observation){
  const pending=plan&&prepared.get(plan);if(plan)prepared.delete(plan);
  if(!pending||!active||active!==token||pending.token!==token)return refusal(current,'MODELED_LEASE_REFUSED','Unrecognized, consumed or retired modeled plan.');
  if(current!==pending.before||current.raw!==pending.before.raw)return refusal(current,'STALE_CUSTODY','Modeled current snapshot changed.');
  let observed;
  try{observed=snapshotRecord(observation);}catch{return refusal(current,'INVALID_REQUEST','Require explicit simulated storage observation.');}
  if(active!==token||current!==pending.before||current.raw!==pending.before.raw)
   return refusal(current,'STALE_CUSTODY','Modeled editor/snapshot changed during storage observation.');
  if(!exact(observed,['observedRaw','modeledWriteWouldSucceed'])||typeof own(observed,'modeledWriteWouldSucceed')!=='boolean')
   return refusal(current,'INVALID_REQUEST','Require explicit simulated storage observation.');
  if(own(observed,'observedRaw')!==current.raw)return refusal(current,'STALE_RAW','Modeled raw conflict; no change.');
  if(!own(observed,'modeledWriteWouldSucceed'))return refusal(current,'MODELED_QUOTA_REFUSED','Modeled write failure; no change.');
  current=pending.next;modeledCommits++;
  return {ok:true,code:'MODEL_ADVANCED_ONLY',state:current,scope:PURE_SCOPE,durable:false,storageWrites:0,modeledCommits};
 }
 return Object.freeze({acquireModeled,releaseModeled,prepareModeled,simulateCommit,current:()=>current,modeledCommits:()=>modeledCommits});
}
