// Restricted prospective live-format journal codec. No writer, Web Lock,
// source/receiver input admission, actual route, scene, placement, storage,
// optical acquisition or operation qualification. A structurally valid
// record is NOT proof of an actual durable write or virtual user action.
// The first cycle conserves one exact accepted parked source and bank, even
// after return. A future actual source/receiver authority is separately
// required. Never promote pure-replay-only proposals into this format.
import {prepareInspectionPlan,exactRawSha256,SEATS,SOURCE_MODEL_SHA256} from './coupon-inspection-handoff.mjs';
import {STATION_SAVE_SCHEMA} from './session.mjs';
import {emptyBank,restoreBank,saveSlot,loadSlot} from './program.mjs';

export const LIVE_STATION_SCHEMA='bts.ks4523d.station.v2';
export const LIVE_JOURNAL_SCHEMA='bts.08-02-12-01-live-custody-journal.v1';
export const LIVE_SCOPE='cooperating-local-virtual-custody-v1';
const MAX_RAW=6_000_000,MAX_EVENTS=5;
const hex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return d?.enumerable&&Object.hasOwn(d,'value')?d.value:undefined;};
const need=(ok,code,msg)=>{if(!ok){const e=Error(msg);e.code=code;throw e;}};
function exact(o,keys){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype)return false;
 const actual=Reflect.ownKeys(o),allowed=new Set(keys);
 return actual.length===keys.length&&actual.every(k=>typeof k==='string'&&allowed.has(k)&&Object.getOwnPropertyDescriptor(o,k)?.enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
}
function requestSnapshot(request,keys){
 if(!request||Object.getPrototypeOf(request)!==Object.prototype)return null;
 const actual=Reflect.ownKeys(request),allowed=new Set(keys);
 if(actual.length!==keys.length||actual.some(k=>typeof k!=='string'||!allowed.has(k)))return null;
 const o={};
 for(const k of keys){const d=Object.getOwnPropertyDescriptor(request,k);if(!d?.enumerable||!Object.hasOwn(d,'value'))return null;Object.defineProperty(o,k,{value:d.value,enumerable:true});}
 return Object.freeze(o);
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function parse(raw){
 need(typeof raw==='string'&&raw.length>0&&raw.length<=MAX_RAW,'INVALID_RAW','Require bounded literal station JSON text.');
 let parsed,normalized;
 try{
  parsed=JSON.parse(raw);
  normalized=raw.replace(/("(?:[^"\\]|\\.)*")|[ \t\r\n]+/g,(all,s)=>s?JSON.stringify(JSON.parse(s)):'');
 }catch{need(false,'INVALID_RAW','Station text cannot be safely parsed.');}
 need(normalized===JSON.stringify(parsed),'INVALID_RAW','Duplicate fields or noncanonical number/key encoding.');
 return parsed;
}
const owners=Object.freeze({[SEATS.home]:'08-02',[SEATS.tray]:'virtual-transfer-tray',[SEATS.stage]:'12-01'});
const moves=freeze({dispatch:{actor:'08-02',from:SEATS.home,to:SEATS.tray},seat:{actor:'12-01',from:SEATS.tray,to:SEATS.stage},
 inspect:{actor:'12-01',from:SEATS.stage,to:SEATS.stage},unseat:{actor:'12-01',from:SEATS.stage,to:SEATS.tray},return:{actor:'08-02',from:SEATS.tray,to:SEATS.home}});
const trusted=new WeakSet();
const initial=()=>({sequence:0,seat:SEATS.home,owner:owners[SEATS.home],complete:false,inspectionSequence:null,events:[]});
function sourceBankChronology(source){
 // The trusted source plan independently replays the exact run, bank,
 // slot indices and geometry. Require continuity to the actually retained
 // current bank as well: no future/superseded LOAD or extra unrelated SAVE.
 const run=source.source.activeRun,bank=restoreBank(source.source.programBank),w=[];
 for(const e of run.events){
  if(!e.ok)continue;
  const a=e.payload;
  if(a?.type==='programSave'||a?.type==='programLoad')w.push({type:a.type,slot:a.slot,revision:a.slotRevision,config:a.config});
  else if(a?.type==='programAdopt'&&a.sourceSlot!==null)w.push({type:a.type,slot:a.sourceSlot.slot,revision:a.sourceSlot.revision,config:a.config});
 }
 const slotMatches=(at,x)=>{try{const q=loadSlot(at,x.slot);return q.revision===x.revision&&eq(q.program,x.config);}catch{return false;}};
 const first=w.findIndex(x=>x.type==='programSave');
 if(first<0){need(w.every(x=>slotMatches(bank,x)),'BANK_CHRONOLOGY','Historical programme copy is not current in retained bank.');return;}
 let at=emptyBank();
 try{
  for(const b of bank.events.slice(0,w[first].revision-1)){
   at=saveSlot(at,b.slot,b.program,at.revision,b.priorRevision);
   need(eq(at.events.at(-1),b),'BANK_CHRONOLOGY','Retained prior bank prefix differs.');
  }
  for(const x of w){
   if(x.type==='programSave'){
    need(x.revision===at.revision+1,'BANK_CHRONOLOGY','SAVE must be next global bank index.');
    const next=saveSlot(at,x.slot,x.config,at.revision,at.slots.find(q=>q.slot===x.slot)?.revision??0);
    need(eq(next.events.at(-1),bank.events[at.revision]),'BANK_CHRONOLOGY','SAVE does not match exact retained event.');
    at=next;
   }else need(slotMatches(at,x),'BANK_CHRONOLOGY','LOAD/adopt must use then-current exact bank slot.');
  }
  need(eq(at,bank),'BANK_CHRONOLOGY','Retained later/unrelated bank history cannot be an admitted source.');
 }catch(e){need(false,'BANK_CHRONOLOGY',e?.message??'Bank chronology could not be replayed.');}
}
async function sourceFrom(raw,sha){
 const s=await prepareInspectionPlan(raw,sha);
 sourceBankChronology(s);return s;
}
function inspectionReference(source,sequence){
 const [a,b]=source.geometry.pads,wire=source.geometry.bonds[0];
 return {schema:'bts.08-02-12-01-geometry-reference.v1',stationId:'12-01',sampleId:source.source.sampleId,sourceRevision:source.source.revision,sequence,
  sourceRawSha256:source.sourceRawSha256,geometrySha256:source.geometrySha256,
  modelPadCenterDistanceUm:Math.hypot(...a.centerUm.map((v,i)=>b.centerUm[i]-v)),modelLoopApexCenterZUm:Math.max(...wire.points.map(p=>p.centerZUm)),
  modelMaximumUpperZUm:Math.max(...wire.points.map(p=>p.upperZUm)),modelClearanceUm:wire.gapUm,modelRibbonLengthUm:wire.lengthUm,
  geometricReferenceOnly:true,actualFitVerified:false,opticalImage:null,measuredDimensions:null,measuredContinuity:null,calibration:null,operationQualified:false};
}
function step(source,current,action,actor){
 const m=typeof action==='string'&&Object.hasOwn(moves,action)?moves[action]:null;
 need(m&&actor===m.actor,'INCOMPATIBLE_ACTOR','Require the explicit designated source/receiver role.');
 need(!current.complete&&current.seat===m.from&&!(action==='inspect'&&current.inspectionSequence!==null),'INCOMPATIBLE_SEAT','Transition is not available in this restricted trip.');
 need(!(action==='seat'&&current.events.some(e=>e.action==='unseat')),'INCOMPATIBLE_SEAT','After unseat the only remaining move is return.');
 need(current.sequence<MAX_EVENTS,'JOURNAL_CAPACITY','One restricted trip; preserve return capacity.');
 const sequence=current.sequence+1;
 const event={sequence,action,actor,from:current.seat,to:m.to,ownerBefore:current.owner,ownerAfter:owners[m.to],
  sampleId:source.source.sampleId,sourceRevision:source.source.revision,sourceModelSha256:SOURCE_MODEL_SHA256,
  sourceRawSha256:source.sourceRawSha256,geometrySha256:source.geometrySha256,scope:LIVE_SCOPE,
  // No source scene/input receipt or hardware claim has been added. Future
  // source authority must supply separately reviewed observations before
  // using this structure as an actual user-originated transaction.
  virtualRecordOnly:true,actualInputVerified:false,operationQualified:false,
  ...(action==='inspect'?{geometryReference:inspectionReference(source,sequence)}:{})};
 return {sequence,seat:m.to,owner:owners[m.to],complete:action==='return',inspectionSequence:action==='inspect'?sequence:current.inspectionSequence,events:[...current.events,event]};
}
function journal(source,current){
 return {schema:LIVE_JOURNAL_SCHEMA,scope:LIVE_SCOPE,sourceRaw:source.sourceRaw,sourceRawSha256:source.sourceRawSha256,
  geometrySha256:source.geometrySha256,sourceModelSha256:SOURCE_MODEL_SHA256,sampleId:source.source.sampleId,sourceRevision:source.source.revision,
  sequence:current.sequence,seat:current.seat,owner:current.owner,complete:current.complete,events:current.events,
  receiver:{stationId:'12-01',seatedInRecord:current.seat===SEATS.stage,inspectionSequence:current.inspectionSequence,
   actualFitVerified:false,actualInputVerified:false,opticalImage:null,actualRetentionVerified:false,operationQualified:false}};
}
function candidate(raw,sha,data,source,current){
 const view=freeze({kind:'structurally-validated-custody-record',scope:LIVE_SCOPE,raw,rawSha256:sha,data,source,
  sequence:current.sequence,seat:current.seat,owner:current.owner,complete:current.complete,
  structurallyValidated:true,durable:false,storageWrites:0,liveMutationAdmitted:false,sourceMutationAdmitted:false,actualInputVerified:false,operationQualified:false});
 trusted.add(view);return view;
}
export async function openLiveCustodyEnvelope(raw,expectedRawSha256){
 const data=parse(raw);
 need(hex(expectedRawSha256),'INVALID_DIGEST','Require exact expected literal UTF-16LE SHA-256.');
 const sha=await exactRawSha256(raw);
 need(sha===expectedRawSha256,'STALE_RAW','Literal station bytes differ.');
 if(data?.schema===STATION_SAVE_SCHEMA){
  const source=await sourceFrom(raw,sha);return candidate(raw,sha,data,source,initial());
 }
 need(exact(data,['schema','activeRun','programBank','custody'])&&data.schema===LIVE_STATION_SCHEMA,'UNSUPPORTED_ENVELOPE','Only exact eligible source-v1 or distinct live-v2 format.');
 const c=data.custody;
 need(exact(c,['schema','scope','sourceRaw','sourceRawSha256','geometrySha256','sourceModelSha256','sampleId','sourceRevision','sequence','seat','owner','complete','events','receiver'])&&
  c.schema===LIVE_JOURNAL_SCHEMA&&c.scope===LIVE_SCOPE&&hex(c.sourceRawSha256)&&hex(c.geometrySha256)&&
  Array.isArray(c.events)&&c.events.length>=1&&c.events.length<=MAX_EVENTS,'UNSUPPORTED_CUSTODY','Unknown, modeled-only or malformed custody journal.');
 const source=await sourceFrom(c.sourceRaw,c.sourceRawSha256);
 need(source.geometrySha256===c.geometrySha256,'SOURCE_FORK','Exact immutable source geometry differs.');
 let current=initial();
 for(const event of c.events){
  const next=step(source,current,event?.action,event?.actor);
  need(eq(next.events.at(-1),event),'INVALID_CUSTODY','Stored virtual event differs from exact chronological replay.');
  current=next;
 }
 need(eq(journal(source,current),c),'INVALID_CUSTODY','Stored seat, owner or receiver differs from exact replay.');
 // Deliberately frozen even after first return. No source operation, bank
 // mutation, specimen replacement or second trip is admitted by foundation.
 need(eq(data.activeRun,source.source.activeRun)&&eq(data.programBank,source.source.programBank),'SOURCE_OR_BANK_MUTATION','Current source run/bank differs from immutable first dispatch.');
 return candidate(raw,sha,data,source,current);
}
const requestKeys=['action','actor','expectedRaw','expectedRawSha256','expectedSequence','expectedOwner','sampleId','sourceRevision','sourceRawSha256','geometrySha256','sourceModelSha256'];
const deny=(state,code,message)=>Object.freeze({ok:false,code,message,state:trusted.has(state)?state:null,durable:false,storageWrites:0,liveMutationAdmitted:false});
export async function proposeLiveCustodyTransition(state,request){
 try{
  need(trusted.has(state),'UNTRUSTED_STATE','Require exact previously validated structural record.');
  const q=requestSnapshot(request,requestKeys);
  need(q,'INVALID_REQUEST','Require exactly inert transition fields.');
  need(q.expectedRaw===state.raw&&q.expectedRawSha256===state.rawSha256,'STALE_RAW','Exact previous literal differs.');
  need(Number.isSafeInteger(q.expectedSequence)&&q.expectedSequence===state.sequence&&q.expectedOwner===state.owner,'STALE_CUSTODY','Previous sequence or owner differs.');
  const s=state.source;
  need(q.sampleId===s.source.sampleId&&q.sourceRevision===s.source.revision&&q.sourceRawSha256===s.sourceRawSha256&&q.geometrySha256===s.geometrySha256&&q.sourceModelSha256===SOURCE_MODEL_SHA256,
   'SOURCE_FORK','Immutable source identity differs.');
  const c=state.data.custody,cur=c?{sequence:state.sequence,seat:state.seat,owner:state.owner,complete:state.complete,inspectionSequence:c.receiver.inspectionSequence,events:c.events}:initial();
  const next=step(s,cur,q.action,q.actor);
  const data={schema:LIVE_STATION_SCHEMA,activeRun:state.data.activeRun,programBank:state.data.programBank,custody:journal(s,next)};
  const raw=JSON.stringify(data),sha=await exactRawSha256(raw),checked=await openLiveCustodyEnvelope(raw,sha);
  return Object.freeze({ok:true,code:'STRUCTURAL_CANDIDATE_ONLY',state:checked,durable:false,storageWrites:0,liveMutationAdmitted:false});
 }catch(e){return deny(state,e?.code??'INVALID_REQUEST',String(e?.message??e));}
}
