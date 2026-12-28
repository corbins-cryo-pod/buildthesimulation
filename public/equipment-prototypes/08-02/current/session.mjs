// 08-02 canonical custody and recovery layer. All mechanical actions still go
// through the source-backed 4523D reducer. Saves hold settings, never trust
// client-supplied wire geometry, and never resume a lowered/interrupted head.
import {state,run,feedError,FEED_TOL_DEG,STOCK,panelOf,defaultPanel,isManualPhase,grossOffsetOf,GROSS_SUPPORT_RADIUS_UM,MAX_REARWARD_OFFSET_UM} from './device.mjs';
import {createExample,beginBond,finishBond,cancelBond,exportAssembly} from './engine.mjs';
import {opticsOf,validOptics,toolLiftedOf} from './accessories.mjs';
import {pointEnvelope,totalOffset} from './pivot-clearance.mjs';

export const SESSION_SCHEMA='bts.ks4523d-session.v2';
export const STATION_ID='08-02';
export const STORAGE_KEY='bts.instrument.08-02.session.v2';
export const MAX_EVENTS=4096;
// Reserve enough space for safe cancellation, power-on to remove a seated
// specimen, unmount and one crash-recovery cancellation. Ordinary commands
// cannot consume this space.
const RESERVE=4;
const actions=new Set(['toolLifter','scopeLock','scopeSet','power','mount','ids','rotate','height','loopDelta','searchDelta','channelStep','manualMode','manualStart','manualMove','manualContact','manualRelease','stitchRequest','stitchConfirm','stitchEscape','resetHeight','areaLight','loadClamp','panelReset','aim','jog','grossJog','trial','press','release','cancel','recovery-cancel']);
const copy=x=>JSON.parse(JSON.stringify(x));
const panelSnapshot=x=>{const p=panelOf(x);return {mode:p.mode,searchUm:[...p.searchUm],channel:p.channel,resetHigh:p.resetHigh,light:p.light,clampOpen:p.clampOpen,stitchCount:p.stitchCount??0,stitchPending:p.stitchPending??false};};
const finite=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const requireThat=(yes,message)=>{if(!yes)throw Error(message);};
const bounded=(x,n)=>typeof x==='string'&&x.length<=n;
const idsValid=(x,d)=>Array.isArray(x)&&x.length===2&&x[0]!==x[1]&&x.every(id=>d.assembly.input.pads.some(p=>p.id===id));
const stableSettings=b=>({fromPadId:b.fromPadId,toPadId:b.toPadId,stockId:b.stockId,loopHeightUm:b.loopHeightUm});

export function createSession(input=createExample()){
 return {device:state(input),events:[],epoch:0};
}
function append(events,entry){
 requireThat(events.length<MAX_EVENTS,'Run log is full. Export the run before continuing with a new sample.');
 return [...events,{index:events.length+1,...entry}];
}
// Canonical arguments are data, not scripts, and can be replayed. Invalid
// numbers/IDs normalize to null so JSON cannot smuggle NaNs or undefined.
function actionRecord(a){
 const number=x=>typeof x==='number'&&Number.isFinite(x)?x:null;
 const string=x=>bounded(x,96)?x:null;
 const now=a.now===undefined?0:number(a.now);
 const q={type:a.type,now:now!==null&&now>=0?now:null};
 if(a.type==='ids'){q.from=string(a.from);q.to=string(a.to);}
 if(['rotate','height','manualMove','scopeSet'].includes(a.type))q.value=number(a.value);
 if(a.type==='scopeSet')q.field=string(a.field);
 if(a.type==='loopDelta'||a.type==='searchDelta')q.deltaUm=number(a.deltaUm);
 if(a.type==='channelStep')q.delta=number(a.delta);
 if(a.type==='aim')q.index=number(a.index);
 if(a.type==='jog'||a.type==='grossJog')q.step=Array.isArray(a.step)&&a.step.length===2?a.step.map(number):null;
 if(a.type==='grossJog'&&a.grossPoseReady!==undefined)q.grossPoseReady=typeof a.grossPoseReady==='boolean'?a.grossPoseReady:null;
 if(['release','manualContact','press','manualStart','aim','jog','grossJog','rotate','manualMove','searchDelta','toolLifter','scopeLock','scopeSet'].includes(a.type)&&a.poseReady!==undefined)q.poseReady=typeof a.poseReady==='boolean'?a.poseReady:null;
 return q;
}
function neededForParking(d,a){
 return ['cancel','panelReset'].includes(a.type)&&d.phase!=='reset' || a.type==='manualRelease'&&isManualPhase(d.phase) ||
  a.type==='mount'&&d.mounted&&d.phase==='reset' ||
  a.type==='power'&&d.mounted&&!d.power&&d.phase==='reset';
}
// Reject new events before invoking the reducer, and enforce the identical
// allocation rule when replaying an imported run. Rejected parking attempts
// cannot consume the emergency reserve.
function capacityAvailable(n,d,a){
 return n<MAX_EVENTS-1&&(n<MAX_EVENTS-RESERVE||neededForParking(d,a));
}
function lastFiniteClock(events,epoch){
 for(let i=events.length-1;i>=0;i--){const e=events[i];
  if(e.epoch<epoch)break;
  if(e.epoch===epoch&&Number.isFinite(e.payload?.now))return e.payload.now;
 }
 return 0;
}
function assessment(r,a,d){
 return r.state.result&&r.state.result!==d.result&&['trial','release','manualContact'].includes(a.type)?{assessment:{kind:'simulated',
   gapUm:r.state.result.gapUm,issues:r.state.result.issues.map(x=>x.code)}}:{};
}
function eventFor(d,r,a,epoch){
 return {sampleId:d.assembly.input.sampleId,action:a.type,epoch,payload:a,ok:r.ok===true,
   phaseBefore:d.phase,phaseAfter:r.state.phase,revisionBefore:d.assembly.revision,
   revisionAfter:r.state.assembly.revision,notice:String(r.notice??'').slice(0,500),...assessment(r,a,d),...(a.type==='grossJog'&&r.ok?{grossSweep:{hull:copy(r.state.grossHull)}}:{})};
}
function safeReset(d){
 return {...d,assembly:cancelBond(d.assembly),phase:'reset',panel:{...panelOf(d),channel:d.phase==='reset'?panelOf(d).channel:0},manualDemand:0,manualReadyAt:0,grossHull:[[...grossOffsetOf(d)]],stageEnvelope:pointEnvelope(totalOffset(d)),searchReadyAt:0,stageReadyAt:0,headReadyAt:0,
  lastContact:false,result:null,receipt:d.assembly.bonds.at(-1)??null};
}
function recoveryFor(d,epoch){
 return {sampleId:d.assembly.input.sampleId,action:'recovery-cancel',epoch,payload:null,ok:true,
  phaseBefore:d.phase,phaseAfter:'reset',revisionBefore:d.assembly.revision,revisionAfter:d.assembly.revision,
  notice:'Interrupted tentative contact canceled. Head raised; accepted ribbons preserved.'};
}
export function advanceSession(session,action){
 const d=session.device;
 if(!action||!actions.has(action.type)||action.type==='recovery-cancel')return {session,ok:false,notice:'Use the instrument’s replace/import handoff for a new sample.'};
 const a=actionRecord(action);
 if(a.now!==null&&a.now<lastFiniteClock(session.events,session.epoch))
  return {session,ok:false,notice:'Control clock moved backward. Reload to recover a stable run.'};
 if(!capacityAvailable(session.events.length,d,a))return {session,ok:false,notice:'Run log capacity reached. Cancel, remove the coupon and export/archive this run; no new operation was applied.'};
 // Do not burn emergency capacity on repeated invalid or too-early park
 // commands. The previous saved stage remains unchanged and can settle.
 const r=run(d,a);
 if(session.events.length>=MAX_EVENTS-RESERVE&&!r.ok)return {session,ok:false,notice:r.notice};
 const epoch=session.epoch;
 const events=append(session.events,eventFor(d,r,a,epoch));
 return {...r,session:{device:r.state,events,epoch}};
}

export function snapshotSession(session){
 const d=session.device;
 return {schema:SESSION_SCHEMA,stationId:STATION_ID,sampleId:d.assembly.input.sampleId,
   revision:d.assembly.revision,padMap:copy(d.assembly.input),
   operations:d.assembly.bonds.map(stableSettings),
   orientationWitnesses:copy(d.witnesses),
   setup:{power:d.power,mounted:d.mounted,ids:[...d.ids],turnDeg:d.turnDeg,offset:[...d.offset],grossOffset:[...grossOffsetOf(d)],
     apex:d.apex,phase:d.phase,panel:panelSnapshot(d),manualDemand:d.manualDemand??0,optics:{...opticsOf(d)},toolLifted:toolLiftedOf(d)},
   events:copy(session.events)};
}

function readEvents(events,d,finalRevision){
 requireThat(Array.isArray(events)&&events.length<=MAX_EVENTS,'Invalid or oversized run log.');
 let device=d,epoch=0,lastNow=0;
 const checked=[];
 for(const [i,e] of events.entries()){
  requireThat(e&&e.index===i+1&&actions.has(e.action)&&Number.isSafeInteger(e.epoch)&&
    e.epoch>=epoch&&e.epoch<1_000_000,'Invalid run log event '+(i+1)+'.');
  let expected;
  if(e.action==='recovery-cancel'){
   requireThat(e.epoch>epoch&&i<MAX_EVENTS-1&&device.phase!=='reset'&&e.payload===null,'Invalid recovery boundary.');
   expected=recoveryFor(device,e.epoch);device=safeReset(device);
  }else{
   if(e.epoch>epoch){
    requireThat(device.phase==='reset'&&!device.assembly.pending,'Interrupted cycle must be explicitly recovered.');
    device=safeReset(device);lastNow=0;
   }
   requireThat(e.payload?.type===e.action,'Control payload does not match event.');
   const a=actionRecord(e.payload);
   requireThat(a.now===null||a.now>=0,'Invalid clock input.');
   // A real app session uses monotonic performance.now. Null clock or
   // rejected input may remain in history but never move the device.
   if(a.now!==null){requireThat(a.now>=lastNow,'Control time moved backward without recovery.');lastNow=a.now;}
   requireThat(capacityAvailable(i,device,a),'Run log consumed the emergency parking reserve.');
   const r=run(device,a);
   requireThat(i<MAX_EVENTS-RESERVE||r.ok,'Rejected parking action consumed reserved capacity.');
   expected=eventFor(device,r,a,e.epoch);device=r.state;
   // Earlier candidate v2 histories can contain these exact truthful at-the-
   // time mode notices. Accept only this narrowly identified wording drift;
   // all state, payload, outcome, revision and assessment checks remain.
   if(a.type==='press'&&expected.notice==='Manual Z mode is selected. Use the progressive Manual Z control, not Semi Auto.'&&
      e.notice==='Manual Z mode is selected. Actual progressive contact is not yet modeled.')expected.notice=e.notice;
   if(a.type==='manualMode'&&expected.notice==='Manual Z mode selected. Use the progressive side button; Semi Auto is disabled.'&&
      e.notice==='Manual Z mode selected. Progressive contact is not yet modeled; Semi Auto is disabled.')expected.notice=e.notice;
  }
  if(e.epoch>epoch&&e.action==='recovery-cancel')lastNow=0;
  epoch=e.epoch;
  // Compare canonical recomputed event including phase, revision, outcomes
  // and clearance. This is replay consistency, not cryptographic evidence
  // that a user performed the corresponding real-world action.
  const actual={index:i+1,sampleId:e.sampleId,action:e.action,epoch:e.epoch,payload:e.payload,ok:e.ok,
   phaseBefore:e.phaseBefore,phaseAfter:e.phaseAfter,revisionBefore:e.revisionBefore,revisionAfter:e.revisionAfter,
   notice:e.notice,...(e.assessment?{assessment:e.assessment}:{}),...(e.grossSweep?{grossSweep:e.grossSweep}:{})};
  const canonical={index:i+1,...expected};
  requireThat(JSON.stringify(actual)===JSON.stringify(canonical),'Run log replay differs at event '+(i+1)+'.');
  checked.push(canonical);
 }
 requireThat(device.assembly.revision===finalRevision,'Run log and committed ribbon count do not agree.');
 return {device,events:checked,epoch};
}

// Re-evaluate every committed ribbon against the original pad map. Do not use
// imported curve points, edge/contact declarations or claimed measured values.
export function restoreSession(saved){
 requireThat(saved?.schema===SESSION_SCHEMA&&saved.stationId===STATION_ID,'Choose a saved 08-02 run.');
 let d=state(saved.padMap),assembly=d.assembly;
 requireThat(saved.sampleId===assembly.input.sampleId&&Array.isArray(saved.operations)&&saved.operations.length<=128&&
   Number.isSafeInteger(saved.revision)&&saved.revision===assembly.revision+saved.operations.length,
   'Run identity or revision does not match its source pad map.');
 const ws=saved.orientationWitnesses;
 requireThat(Array.isArray(ws)&&ws.length===saved.operations.length,'Every accepted ribbon needs an orientation witness.');
 const witnesses=[];
 for(const [i,op] of saved.operations.entries()){
  requireThat(op?.stockId===STOCK&&finite(op.loopHeightUm,70,400),'Unsupported 4523D ribbon or loop height.');
  const settings=stableSettings(op),pair=[settings.fromPadId,settings.toPadId];
  requireThat(idsValid(pair,d),'Invalid saved pad pair.');
  assembly=finishBond(beginBond(assembly,settings),{toPadId:settings.toPadId});
  const b=assembly.bonds.at(-1),w=ws[i];
  requireThat(w&&w.bondId===b.bondId&&Array.isArray(w.contactIds)&&w.contactIds.length===2&&
   w.contactIds.every((id,j)=>id===pair[j])&&finite(w.holderAngleDeg,0,360)&&w.holderAngleDeg<360,
   'Orientation witness does not match recomputed bond.');
  const angle=feedError({...d,ids:pair,turnDeg:w.holderAngleDeg});
  requireThat(Math.abs(angle)<=FEED_TOL_DEG+1e-8&&finite(w.feedErrorDeg,-FEED_TOL_DEG-1e-8,FEED_TOL_DEG+1e-8)&&
   Math.abs(angle-w.feedErrorDeg)<1e-7,'Orientation witness is inconsistent with the pad map.');
  witnesses.push({bondId:b.bondId,contactIds:pair,holderAngleDeg:w.holderAngleDeg,feedErrorDeg:angle});
 }
 requireThat(assembly.revision===saved.revision,'Recomputed assembly revision differs.');
 const q=saved.setup;
 requireThat(q&&typeof q.power==='boolean'&&typeof q.mounted==='boolean'&&idsValid(q.ids,d)&&
  finite(q.turnDeg,0,359.999999999999999)&&Array.isArray(q.offset)&&q.offset.length===2&&
  q.offset.every(v=>finite(v,-7000,7000))&&
  (q.grossOffset===undefined||Array.isArray(q.grossOffset)&&q.grossOffset.length===2&&q.grossOffset.every(v=>Number.isFinite(v))&&Math.hypot(...q.grossOffset)<=GROSS_SUPPORT_RADIUS_UM+1e-8&&q.grossOffset[1]<=MAX_REARWARD_OFFSET_UM+1e-8&&q.grossOffset[1]+q.offset[1]<=MAX_REARWARD_OFFSET_UM+1e-8)&&finite(q.apex,70,400)&&
  (['reset','search1','search2','loop'].includes(q.phase)||isManualPhase(q.phase))&&
  (q.manualDemand===undefined||finite(q.manualDemand,0,1))&&(q.optics===undefined||validOptics(q.optics))&&(q.toolLifted===undefined||typeof q.toolLifted==='boolean'),'Invalid restored setup.');
 // Version 2 previously stored only the fixed two-pad Semi Auto panel.
 // Normalize those snapshots from their own phase; new program fields must
 // be explicitly valid and must exactly follow the recorded control events.
 const panel=q.panel===undefined?defaultPanel(q.phase):q.panel&&{...q.panel,stitchCount:q.panel.stitchCount===undefined?0:q.panel.stitchCount,stitchPending:q.panel.stitchPending===undefined?false:q.panel.stitchPending};
 requireThat(panel&&['semi','manual'].includes(panel.mode)&&Number.isSafeInteger(panel.stitchCount)&&panel.stitchCount>=0&&panel.stitchCount<=4&&
  typeof panel.stitchPending==='boolean'&&Number.isSafeInteger(panel.channel)&&panel.channel>=0&&panel.channel<2+panel.stitchCount&&
  Array.isArray(panel.searchUm)&&panel.searchUm.length===2+panel.stitchCount&&panel.searchUm.every(v=>Number.isInteger(v)&&v>=75&&v<=100&&(v-75)%5===0)&&
  ['resetHigh','light','clampOpen'].every(k=>typeof panel[k]==='boolean'),'Invalid restored virtual program settings.');
 const replay=readEvents(saved.events,d,saved.revision);
 const rd=replay.device;
 const setupOf=x=>({power:x.power,mounted:x.mounted,ids:[...x.ids],turnDeg:x.turnDeg,offset:[...x.offset],grossOffset:[...grossOffsetOf(x)],apex:x.apex,phase:x.phase,panel:panelSnapshot(x),manualDemand:x.manualDemand??0,optics:{...opticsOf(x)},toolLifted:toolLiftedOf(x)});
 requireThat(JSON.stringify(setupOf(rd))===JSON.stringify(setupOf({...q,panel})),
  'Restored setup does not follow the saved control events.');
 requireThat(JSON.stringify(exportAssembly(rd.assembly))===JSON.stringify(exportAssembly(assembly))&&
  JSON.stringify(rd.witnesses)===JSON.stringify(witnesses),
  'Committed geometry and orientation do not follow the saved control events.');
 const epoch=replay.epoch+1;
 let events=replay.events;
 // A save made mid-search or after first virtual contact is not permission
 // to finish the bond on reload. A reserved event records cancellation.
 if(rd.phase!=='reset')events=append(events,recoveryFor(rd,epoch));
 return {device:safeReset(rd),events,epoch};

}
export function assemblyReceipt(session){return {...exportAssembly(session.device.assembly),orientationWitnesses:copy(session.device.witnesses)};}

// A logical station lease, held across the editor lifecycle, serializes all
// cooperating same-origin writers. Keep browser localStorage updates inside
// this lease; synchronous writes then finish before a scene accepts a bond.
// If the browser does not offer Web Locks, inspection/export remain possible
// but mutation is unavailable. Other origins/devices are not synchronized.
export async function acquireEditorLease(locks,key=STORAGE_KEY){
 const readonly=notice=>({held:()=>false,release:()=>{},notice});
 if(!locks||typeof locks.request!=='function')return readonly('This browser has no editor-lock service. Inspection and export only.');
 return new Promise(resolve=>{
  let active=false,releaseHold=()=>{};
  const release=()=>{active=false;releaseHold();};
  try{
   Promise.resolve(locks.request(key,{mode:'exclusive',ifAvailable:true},lock=>{
    if(!lock){resolve(readonly('Another editor owns this station. Inspection and export only; close it and reload.'));return;}
    active=true;
    const held=new Promise(done=>{releaseHold=done;});
    resolve({held:()=>active,release,notice:''});
    return held.finally(()=>{active=false;});
   })).catch(()=>{release();resolve(readonly('Editor-lock service failed. Inspection and export only.'));});
  }catch{release();resolve(readonly('Editor-lock service unavailable. Inspection and export only.'));}
 });
}

// The browser supplies the held-lease predicate; the dependency-free
// session tests may inject their own storage. Check the saved raw value as
// well to detect unexpected non-cooperating writes; neither archive failure
// nor an observed stale editor may silently clear the active sample.
export function createSessionStore(storage,key=STORAGE_KEY,canWrite=()=>true){
 let previous=null,blocked=false,recoveryRaw=null,initial=createSession(),notice='';
 try{
  requireThat(storage,'Browser storage unavailable.');
  previous=storage.getItem(key);
  if(previous!==null)initial=restoreSession(JSON.parse(previous));
 }catch(e){blocked=true;recoveryRaw=previous;notice='Saved run cannot be replayed by this verification revision: '+e.message+'. Existing storage was not overwritten. '+(recoveryRaw!==null?'Use Download retained raw save; no saved workpiece is loaded.':'Inspection only.');}
 const stored=()=>storage?.getItem(key)??null;
 function write(next){
  try{
   requireThat(canWrite()&&!blocked&&storage,'Editor lease or storage unavailable, or saved run needs recovery.');
   requireThat(stored()===previous,'Another tab changed this station. Reload or export before proceeding.');
   const raw=JSON.stringify(snapshotSession(next));
   storage.setItem(key,raw);previous=raw;
   return {ok:true,notice:'Saved in this browser.'};
  }catch(e){return {ok:false,notice:'Run not saved: '+e.message};}
 }
 function replace(current,next){
  const d=current.device;
  if(d.phase!=='reset'||d.mounted)return {ok:false,notice:'Raise the head, cancel the cycle if needed, and remove the coupon before importing or starting over.'};
  const n=next.device;
  if(n.assembly.input.sampleId===d.assembly.input.sampleId){
   const old=snapshotSession(current),fresh=snapshotSession(next);
   // Same identity requires a demonstrable descendant of this exact map,
   // accepted geometry, orientation witnesses and event history. An equal
   // or higher revision on a rewritten pad map is a fork, not a handoff.
   const prefix=(a,b)=>a.length<=b.length&&a.every((x,i)=>JSON.stringify(x)===JSON.stringify(b[i]));
   if(fresh.revision<old.revision||JSON.stringify(fresh.padMap)!==JSON.stringify(old.padMap)||
      !prefix(old.operations,fresh.operations)||!prefix(old.orientationWitnesses,fresh.orientationWitnesses)||
      !prefix(old.events,fresh.events))
    return {ok:false,notice:'Same sample ID is not a descendant of this saved run. Retain its current revision or choose an explicit new identity for a fork.'};
  }
  try{
   requireThat(canWrite()&&!blocked&&storage&&stored()===previous,'Editor lease or browser storage unavailable or changed by another tab.');
   if(current.events.length||d.assembly.bonds.length){
    const archive=key+'.archive.'+Date.now()+'.'+d.assembly.input.sampleId+'.r'+d.assembly.revision;
    requireThat(storage.getItem(archive)===null,'Archive name already exists. Retry.');
    storage.setItem(archive,JSON.stringify(snapshotSession(current)));
   }
   const result=write(next);
   return result.ok?{ok:true,notice:'Previous run retained; new sample loaded.'}:result;
  }catch(e){return {ok:false,notice:'Could not archive this run; current sample retained: '+e.message};}
 }
 function archives(){
  try{
   const rows=[];for(let i=0;i<storage.length;i++){const id=storage.key(i);if(!id?.startsWith(key+'.archive.'))continue;
    const raw=storage.getItem(id);if(raw===null)continue;
    // The archive key establishes custody, not validity of its content.
    // Keep even unreadable historical bytes discoverable for raw recovery.
    try{const saved=JSON.parse(raw);rows.push({id,sampleId:bounded(saved?.sampleId,96)?saved.sampleId:null,
      revision:Number.isSafeInteger(saved?.revision)&&saved.revision>=0?saved.revision:null});}
    catch{rows.push({id,sampleId:null,revision:null});}}
   return rows.sort((a,b)=>b.id.localeCompare(a.id));
  }catch{return [];}
 }
 function archiveRaw(id){
  requireThat(typeof id==='string'&&archives().some(row=>row.id===id),'Choose a recorded run.');
  const raw=storage.getItem(id);requireThat(raw!==null,'Recorded archive is unavailable.');return raw;
 }
 function archive(id){return snapshotSession(restoreSession(JSON.parse(archiveRaw(id))));}
 function archiveStatus(id){
  try{archive(id);return {valid:true,notice:'Archived run replays under current verification.'};}
  catch(e){return {valid:false,notice:'Archive blocked by current verification: '+e.message+'. Original bytes retained; use Download selected raw archive.'};}
 }
 return {initial,notice,recoveryBlocked:recoveryRaw!==null,recoveryRaw:()=>recoveryRaw,write,replace,archives,archive,archiveRaw,archiveStatus,isCurrent:()=>{try{return !blocked&&stored()===previous;}catch{return false;}}};
}

// The view adopts a new accepted physical state only after durable commit.
// A write conflict while the previous state was at search/loop may still
// raise the head locally. No accepted revision is created during that abort.
export function abortForStorage(session,now){
 if(session.device.phase==='reset')return session;
 const clock=Math.max(0,Number.isFinite(now)?now:0,lastFiniteClock(session.events,session.epoch));
 const r=advanceSession(session,{type:'cancel',now:clock});
 if(r.ok)return r.session;
 const epoch=session.epoch+1;
 // This path is unreachable for normal version-2 runs because parking
 // and recovery capacity are reserved. Still preserve an explicit boundary.
 return {device:safeReset(session.device),events:append(session.events,recoveryFor(session.device,epoch)),epoch};
}
export function applyDurably(current,action,store){
 const r=advanceSession(current,action);
 if(r.session===current)return {...r,blocked:false,persistence:null};
 const saved=store.write(r.session);
 if(saved.ok)return {...r,blocked:false,persistence:saved.notice};
 return {session:abortForStorage(current,action?.now),ok:false,blocked:true,
  notice:'Storage interrupted. No new accepted revision applied. Head parked; export this run or reload before continuing.',
  persistence:saved.notice};
}
