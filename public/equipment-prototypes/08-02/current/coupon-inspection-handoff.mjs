// Pure preparatory 08-02 → 12-01 teaching-coupon custody/metric handoff plan.
// This module has no storage, scene, pointer, route, instrument API or optical
// renderer. Its receipts are hypothetical transitions, not durable commits.
// Do not wire this to a live host without the shared owner/lease and stage-fit
// integration. One specimen is conserved; no other device or workpiece cloned.
import {createExample,exampleSettings,STOCKS} from './engine.mjs';
import {restoreSession,snapshotSession,assemblyReceipt,SESSION_SCHEMA,STATION_SAVE_SCHEMA} from './session.mjs';
import {restoreBank} from './program.mjs';
import {PAYLOAD_YAW_DEG} from './device.mjs';

export const PLAN_SCHEMA='bts.08-02-to-12-01-custody-plan.v1';
export const SOURCE_MODEL_SHA256='50d55a0d6a59382dd917b6f90023e96ac0855a16f25b65e5dfe8b337fe1ab10c';
export const SEATS=Object.freeze({home:'08-02:home-tray',tray:'12-01:transfer-tray',stage:'img-12-01'});
const MAX_RAW=2_000_000,MAX_EVENTS=64;
const scope='Hypothetical teaching-coupon custody and geometric inspection plan only; no durable write, actual handling, optical exposure, electrical test, hardware or calibration.';
const trusted=new WeakSet();
const owners=Object.freeze({[SEATS.home]:'08-02',[SEATS.tray]:'virtual-transfer-tray',[SEATS.stage]:'12-01'});
const okHex=x=>typeof x==='string'&&/^[0-9a-f]{64}$/.test(x);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const clone=o=>JSON.parse(JSON.stringify(o));
const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o??{},k);return d&&Object.hasOwn(d,'value')&&d.enumerable?d.value:undefined;};
function exact(o,keys){
 if(!o||Object.getPrototypeOf(o)!==Object.prototype)return false;
 const seen=Reflect.ownKeys(o),allowed=new Set(keys);
 return seen.length===keys.length&&seen.every(k=>typeof k==='string'&&allowed.has(k)&&
  Object.getOwnPropertyDescriptor(o,k).enumerable&&Object.hasOwn(Object.getOwnPropertyDescriptor(o,k),'value'));
}
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
function register(o){freeze(o);trusted.add(o);return o;}
function fail(code,message){const e=new Error(message);e.code=code;throw e;}
function requireThat(condition,code,message){if(!condition)fail(code,message);}
function finiteSnapshot(a,n){
 if(!Array.isArray(a)||Object.getPrototypeOf(a)!==Array.prototype||Reflect.ownKeys(a).length!==n+1||
    Object.getOwnPropertyDescriptor(a,'length')?.value!==n)return null;
 const out=[];
 for(let i=0;i<n;i++){const v=own(a,String(i));if(typeof v!=='number'||!Number.isFinite(v))return null;out.push(v);}
 return out;
}
const denseFinite=(a,n)=>finiteSnapshot(a,n)!==null;
function strictJSON(raw,cap=MAX_RAW){
 requireThat(typeof raw==='string'&&raw.length>0&&raw.length<=cap,'INVALID_RAW','Supply bounded exact JSON text, not a caller object.');
 let data,normalized,canonical;
 try{
  data=JSON.parse(raw);
  // Only irrelevant JSON whitespace and equivalent string escapes are
  // normalized for validation. Exact original UTF-16 text is retained for
  // hashing/export. A reserialization mismatch catches duplicate fields,
  // noncanonical/overflowing number tokens and unsupported key order.
  normalized=raw.replace(/("(?:[^"\\]|\\.)*")|[ \t\r\n]+/g,(m,s)=>s?JSON.stringify(JSON.parse(s)):'');
  canonical=JSON.stringify(data);
 }catch{fail('INVALID_RAW','JSON text cannot be safely parsed.');}
 requireThat(normalized===canonical,'INVALID_RAW','Duplicate fields, noncanonical number/key encoding or invalid data.');
 return data;
}
// Hash exact JS UTF-16 code units (little endian, no BOM). UTF-8 re-encoding
// would lose a lone surrogate; this preserves the original storage string.
// Hash is an identity witness, not authentication or proof of a hardware run.
export async function exactRawSha256(raw){
 requireThat(typeof raw==='string'&&raw.length>0&&raw.length<=MAX_RAW*3,'INVALID_RAW','Invalid bounded raw text.');
 const bytes=new Uint8Array(raw.length*2);
 for(let i=0;i<raw.length;i++){const x=raw.charCodeAt(i);bytes[2*i]=x&255;bytes[2*i+1]=x>>>8;}
 requireThat(!!globalThis.crypto?.subtle,'HASH_UNAVAILABLE','SHA-256 unavailable; no plan was created.');
 const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
 return Array.from(new Uint8Array(hash),v=>v.toString(16).padStart(2,'0')).join('');
}

function deriveSource(raw){
 const env=strictJSON(raw);
 requireThat(exact(env,['schema','activeRun','programBank'])&&env.schema===STATION_SAVE_SCHEMA,
  'UNSUPPORTED_SOURCE','First plan requires the exact 08-02 station-v1 envelope, not a dry or legacy comparator record.');
 const s=env.activeRun;
 requireThat(s?.schema===SESSION_SCHEMA&&s.stationId==='08-02','UNSUPPORTED_SOURCE','Not a typed 08-02 active run.');
 // Exact default two-pad training fixture only. Same-ID edited maps,
 // extra material declarations, arbitrary coupon revisions or 64D do not
 // inherit this compatibility. No premise of as-built hardware is made.
 requireThat(s.sampleId==='package-fanout-01'&&s.revision===1&&eq(s.padMap,createExample())&&
  eq(s.operations,[exampleSettings()]),'UNSUPPORTED_WORKPIECE','Only the exact accepted default r1 teaching ribbon is in this first plan.');
 requireThat(s.setup?.phase==='reset'&&s.setup.mounted===false&&s.setup.manualDemand===0&&
  !s.setup.pendingProgram&&(!s.setup.program||s.setup.program.dialog===null)&&s.setup.panel?.stitchPending===false,
  'NOT_PARKED','Require a previously saved, unmounted, parked coupon without pending work. No auto-unmount or recovery.');
 let live,bank,receipt;
 try{
  live=restoreSession(s);bank=restoreBank(env.programBank);
  // The existing replay is authoritative. Require exact current canonical
  // snapshots, not its historical normalization or interruption auto-park.
  requireThat(eq(snapshotSession(live),s)&&eq(bank,env.programBank),
   'REPLAY_MISMATCH','Source run or bank is not an exact canonical replay.');
  // The program bank is instrument-owned and separate, but all successful
  // memory witnesses in this active run must still have their exact slot
  // revision/config in the canonical retained bank event history.
  // The witness uses the event's GLOBAL index. priorRevision is the last
  // revision of that same slot, which can skip unrelated slot saves.
  for(const e of s.events){
   if(!e.ok)continue;
   const a=e.payload;
   if(a?.type==='programSave'||a?.type==='programLoad'){
    requireThat(bank.events.some(b=>b.slot===a.slot&&b.index===a.slotRevision&&eq(b.program,a.config)),
     'REPLAY_MISMATCH','Source memory witness is absent from this retained bank.');
   }else if(a?.type==='programAdopt'&&a.sourceSlot!==null){
    requireThat(bank.events.some(b=>b.slot===a.sourceSlot?.slot&&b.index===a.sourceSlot?.revision&&eq(b.program,a.config)),
     'REPLAY_MISMATCH','Adopted source memory witness is absent from this retained bank.');
   }
  }
  receipt=assemblyReceipt(live);
 }catch(e){if(e?.code==='REPLAY_MISMATCH')throw e;fail('REPLAY_MISMATCH','Existing 08-02 source replay refused the run or bank.');}
 const d=live.device,b=receipt.bonds?.[0],st=STOCKS['ribbon-25x127'],edge=receipt.connectivity?.edges?.[0];
 requireThat(d.phase==='reset'&&!d.mounted&&!d.assembly.pending&&!d.pendingProgram&&receipt.revision===1&&receipt.bonds.length===1&&
  receipt.connectivity.kind==='predicted-topology-only'&&receipt.connectivity.measuredElectricalContinuity===false&&
  receipt.connectivity.edges.length===1&&edge?.bondId==='08-02:r1'&&edge.fromPadId==='PAD-A'&&edge.toPadId==='PAD-B'&&edge.netId==='SENSE-1'&&
  b?.ok===true&&eq(b.stock,st)&&Number.isFinite(b.gapUm)&&b.gapUm>=receipt.sourcePadMap.marginUm&&Number.isFinite(b.lengthUm)&&
  b.points.length>=2&&b.points.every(p=>denseFinite([p.xUm,p.yUm,p.centerZUm,p.lowerZUm,p.upperZUm],5))&&denseFinite(d.ctr,2),
  'UNSUPPORTED_WORKPIECE','No exact accepted geometric ribbon and predicted edge to inspect.');
 return {activeRun:s,programBank:env.programBank,receipt,ctr:[...d.ctr]};
}

function geometry(source){
 const {receipt,ctr}=source;
 return {
  source:'08-02/current/native-rig.mjs, engine.mjs and device.mjs; existing payload recipe, not a second model.',
  sourceModelSha256:SOURCE_MODEL_SHA256,units:'um',frame:receipt.coordinateFrame,
  transform:{subtractPlanCentroidUm:ctr,threeAxes:['+X','+Z','-Y'],metresPerUm:1e-6,
   bonderHolderOnlyYawDeg:PAYLOAD_YAW_DEG,receiverYaw:null,receiverFitVerified:false},
  // These exact visual envelope values are the existing authored rig
  // constants. Physical substrate composition/thickness are not known.
  authoredCouponVisual:{sizeUm:[4000,4000,220],centerUm:[...ctr,-120],substrateMaterial:null},
  padVisual:{thicknessUm:5,centerZUm:-2,appearance:'gold-colored in donor renderer; actual metal unspecified'},
  pads:clone(receipt.sourcePadMap.pads),keepouts:clone(receipt.sourcePadMap.keepouts),
  bonds:clone(receipt.bonds),connectivity:clone(receipt.connectivity),
  provenance:clone(receipt.provenance),
  actualMaterial:{substrate:null,padMetallurgy:null,ribbonAlloy:null,interfacialMetallurgy:null},
  actualDefects:{known:false,items:null},measuredElectricalContinuity:false,
  handlingTray:{kind:'hypothetical passive virtual adapter',dimensions:null,actualStageFitVerified:false,
   note:'Size and seat require independent 12-01 source-stage fit; do not scale, substitute or fabricate another coupon.'}
 };
}
// Package-local point to the existing donor payload's metric local axes.
// No holder yaw is applied at the receiver; its stage pose remains unknown.
export function metricLocalPoint(plan,pointUm){
 const point=finiteSnapshot(pointUm,3);
 requireThat(trusted.has(plan)&&point,'INVALID_POINT','Require a trusted plan and finite dense XYZ point.');
 const [cx,cy]=plan.geometry.transform.subtractPlanCentroidUm;
 return [(point[0]-cx)*1e-6,point[2]*1e-6,-(point[1]-cy)*1e-6];
}
export async function prepareInspectionPlan(raw,expectedRawSha256){
 requireThat(okHex(expectedRawSha256),'INVALID_DIGEST','Supply the exact expected source-text SHA-256 (UTF-16LE).');
 const sourceRawSha256=await exactRawSha256(raw);
 requireThat(sourceRawSha256===expectedRawSha256,'STALE_SOURCE','Exact source text differs; do not prepare a handoff.');
 const source=deriveSource(raw),g=geometry(source);
 const geometrySha256=await exactRawSha256(JSON.stringify(g));
 return register({schema:PLAN_SCHEMA,scope,sourceRaw:raw,sourceRawSha256,geometrySha256,
  source: {stationId:'08-02',sampleId:source.activeRun.sampleId,revision:source.activeRun.revision,
    activeRun:source.activeRun,programBank:source.programBank,receipt:source.receipt,modelSha256:SOURCE_MODEL_SHA256},
  geometry:g,sequence:0,seat:SEATS.home,owner:owners[SEATS.home],inspectionPlanned:false,events:[]});
}

const actionKeys=['action','sampleId','revision','sourceRawSha256','expectedRaw','expectedSequence','expectedOwner','modeledCommit'];
const gateKeys=['leaseHeld','rawStillCurrent','storageAvailable'];
const transition=Object.freeze({dispatch:[SEATS.home,SEATS.tray],seat:[SEATS.tray,SEATS.stage],
 inspect:[SEATS.stage,SEATS.stage],unseat:[SEATS.stage,SEATS.tray],return:[SEATS.tray,SEATS.home]});
function rejection(state,code,message){return {ok:false,code,message,state:trusted.has(state)?state:null,durable:false,storageWrites:0};}
function inspectionReceipt(p,seq){
 const [a,b]=p.geometry.pads,wire=p.geometry.bonds[0];
 const padCenterDistanceUm=Math.hypot(...a.centerUm.map((v,i)=>b.centerUm[i]-v));
 return {
  schema:'bts.08-02-12-01-inspection-plan-receipt.v1',scope:'Requested geometric reference comparison only; no acquired optical image or measurement.',
  stationId:'12-01',sourceStationId:'08-02',sampleId:p.source.sampleId,revision:p.source.revision,sequence:seq,
  sourceRawSha256:p.sourceRawSha256,geometrySha256:p.geometrySha256,
  references:{padIds:[a.id,b.id],modelPadCenterDistanceUm:padCenterDistanceUm,modelLoopApexCenterZUm:Math.max(...wire.points.map(x=>x.centerZUm)),
   modelMaximumUpperZUm:Math.max(...wire.points.map(x=>x.upperZUm)),modelClearanceUm:wire.gapUm,modelRibbonLengthUm:wire.lengthUm},
  requested:['Inspect existing pad/contact/ribbon geometry at true model scale.','Compare two zooms and stereo disparity only after receiver integration.'],
  acquired:false,opticalImage:null,measuredDimensions:null,calibration:null,measuredContinuity:null,
  actualDefects:null,operationQualified:false
 };
}
export function advanceInspectionPlan(state,request){
 if(!trusted.has(state))return rejection(state,'UNTRUSTED_PLAN','Start from a validated plan.');
 try{
  if(!exact(request,actionKeys))return rejection(state,'INVALID_REQUEST','Require exact inert transition fields.');
  // Read each validated own data slot once; never run a caller getter/iterator.
  const action=own(request,'action'),sampleId=own(request,'sampleId'),revision=own(request,'revision'),sourceRawSha256=own(request,'sourceRawSha256'),
   expectedRaw=own(request,'expectedRaw'),expectedSequence=own(request,'expectedSequence'),expectedOwner=own(request,'expectedOwner'),
   gate=own(request,'modeledCommit');
  if(!exact(gate,gateKeys)||!gateKeys.every(k=>typeof own(gate,k)==='boolean'))
   return rejection(state,'INVALID_REQUEST','Require explicit modeled booleans, never a synthetic durable receipt.');
  if(sampleId!==state.source.sampleId||revision!==state.source.revision||sourceRawSha256!==state.sourceRawSha256||expectedRaw!==state.sourceRaw)
   return rejection(state,'STALE_SOURCE','Exact raw, source identity or revision no longer matches.');
  if(!Number.isSafeInteger(expectedSequence)||expectedSequence!==state.sequence||expectedOwner!==state.owner)
   return rejection(state,'STALE_CUSTODY','Prior seat owner or sequence no longer matches.');
  if(!own(gate,'leaseHeld')||!own(gate,'rawStillCurrent')||!own(gate,'storageAvailable'))
   return rejection(state,'MODELED_COMMIT_REFUSED','Hypothetical lease/raw/quota guard refused; no transition or write.');
  if(typeof action!=='string'||!Object.hasOwn(transition,action)||transition[action][0]!==state.seat||
     action==='inspect'&&state.inspectionPlanned)
   return rejection(state,'INCOMPATIBLE_SEAT','Unsupported action, seat, or already planned inspection.');
  if(state.events.length>=MAX_EVENTS)return rejection(state,'PLAN_CAPACITY','Retain/export this plan before further hypothetical moves.');
  const sequence=state.sequence+1,to=transition[action][1],owner=owners[to];
  const event={sequence,action,from:state.seat,to,ownerBefore:state.owner,ownerAfter:owner,
   sampleId:state.source.sampleId,revision:state.source.revision,sourceRawSha256:state.sourceRawSha256,geometrySha256:state.geometrySha256,
   hypothetical:true,...(action==='inspect'?{inspection:inspectionReceipt(state,sequence)}:{})};
  const next=register({...state,sequence,seat:to,owner,inspectionPlanned:action==='inspect'||action!=='dispatch'&&state.inspectionPlanned,
   events:[...state.events,event]});
  return {ok:true,code:'PLANNED_ONLY',message:'Hypothetical custody transition; no durable commit, actual handling or inspection.',state:next,
   durable:false,storageWrites:0};
 }catch{return rejection(state,'INVALID_REQUEST','Unrecognized inert request.');}
}
function snapshot(p){
 requireThat(trusted.has(p),'UNTRUSTED_PLAN','Cannot serialize an unvalidated plan.');
 return {schema:PLAN_SCHEMA,sourceRaw:p.sourceRaw,sourceRawSha256:p.sourceRawSha256,geometrySha256:p.geometrySha256,
  sequence:p.sequence,seat:p.seat,owner:p.owner,inspectionPlanned:p.inspectionPlanned,events:p.events};
}
export function exportInspectionPlan(p){return JSON.stringify(snapshot(p));}
// Rebuild from exact original raw and hypothetical receipt sequence. This is
// not a durable import/handoff API. A legally rewritten sequence is merely
// another hypothetical plan, never proof the actions were performed.
export async function restoreInspectionPlan(raw){
 const q=strictJSON(raw,MAX_RAW*3);
 requireThat(exact(q,['schema','sourceRaw','sourceRawSha256','geometrySha256','sequence','seat','owner','inspectionPlanned','events'])&&q.schema===PLAN_SCHEMA&&
  okHex(q.geometrySha256)&&Array.isArray(q.events)&&q.events.length<=MAX_EVENTS,
  'INVALID_PLAN','Unexpected plan fields or event capacity.');
 let p=await prepareInspectionPlan(q.sourceRaw,q.sourceRawSha256);
 requireThat(p.geometrySha256===q.geometrySha256,'INVALID_PLAN','Source geometry digest differs.');
 for(const e of q.events){
  const r=advanceInspectionPlan(p,{action:e?.action,sampleId:p.source.sampleId,revision:p.source.revision,sourceRawSha256:p.sourceRawSha256,
   expectedRaw:p.sourceRaw,expectedSequence:p.sequence,expectedOwner:p.owner,modeledCommit:{leaseHeld:true,rawStillCurrent:true,storageAvailable:true}});
  requireThat(r.ok&&eq(r.state.events.at(-1),e),'INVALID_PLAN','Hypothetical transition replay differs.');
  p=r.state;
 }
 requireThat(eq(snapshot(p),q),'INVALID_PLAN','Final plan does not match exact replay.');
 return p;
}
