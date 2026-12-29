// 08-02 canonical custody and recovery layer. All mechanical actions still go
// through the source-backed 4523D reducer. Saves hold settings, never trust
// client-supplied wire geometry, and never resume a lowered/interrupted head.
import {state,run,feedError,FEED_TOL_DEG,STOCK,panelOf,defaultPanel,isManualPhase,grossOffsetOf,GROSS_SUPPORT_RADIUS_UM,MAX_REARWARD_OFFSET_UM} from './device.mjs';
import {createExample,beginBond,finishBond,cancelBond,exportAssembly} from './engine.mjs';
import {opticsOf,validOptics,toolLiftedOf} from './accessories.mjs';
import {pointEnvelope,totalOffset} from './pivot-clearance.mjs';
import {programConfig,emptyBank,restoreBank,loadSlot,saveSlot} from './program.mjs';
import {programSnapshot,programScreen,processReceipts} from './program-controls.mjs';

export const SESSION_SCHEMA='bts.ks4523d-session.v2';
export const STATION_ID='08-02';
export const STATION_SAVE_SCHEMA='bts.ks4523d.station.v1';
export const STORAGE_KEY='bts.instrument.08-02.session.v2';
export const MAX_EVENTS=4096;
// Reserve enough space for safe cancellation, power-on to remove a seated
// specimen, unmount and one crash-recovery cancellation. Ordinary commands
// cannot consume this space.
const RESERVE=4;
const actions=new Set(['programKey','programSave','programLoad','programAdopt','toolLifter','scopeLock','scopeSet','power','mount','ids','rotate','height','loopDelta','searchDelta','channelStep','manualMode','manualStart','manualMove','manualContact','manualRelease','stitchRequest','stitchConfirm','stitchEscape','resetHeight','areaLight','loadClamp','panelReset','aim','jog','grossJog','trial','press','release','cancel','recovery-cancel']);
const copy=x=>JSON.parse(JSON.stringify(x));
// A store's accepted session is immutable inside the editing lifetime.
// In particular a caller cannot alter omitted runtime-only settle clocks,
// route hulls or derived geometry while presenting the same portable save.
function freezeTree(x){
 if(x&&typeof x==='object'&&!Object.isFrozen(x)){
  for(const value of Object.values(x))freezeTree(value);Object.freeze(x);
 }
 return x;
}
function exactRun(a,b){
 if(a===b)return true;
 try{return !!a&&!!b&&a.epoch===b.epoch&&JSON.stringify(snapshotSession(a))===JSON.stringify(snapshotSession(b))&&JSON.stringify(a)===JSON.stringify(b);}
 catch{return false;}
}
const liveMemoryActions=new Set(['programSave','programLoad','programAdopt']);
const panelSnapshot=x=>{const p=panelOf(x);return {mode:p.mode,searchUm:[...p.searchUm],channel:p.channel,resetHigh:p.resetHigh,light:p.light,clampOpen:p.clampOpen,stitchCount:p.stitchCount??0,stitchPending:p.stitchPending??false};};
const finite=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const requireThat=(yes,message)=>{if(!yes)throw Error(message);};
const bounded=(x,n)=>typeof x==='string'&&x.length<=n;
const idsValid=(x,d)=>Array.isArray(x)&&x.length===2&&x[0]!==x[1]&&x.every(id=>d.assembly.input.pads.some(p=>p.id===id));
const stableSettings=b=>({fromPadId:b.fromPadId,toPadId:b.toPadId,stockId:b.stockId,loopHeightUm:b.loopHeightUm});

export function createSession(input=createExample()){
 return {device:state(input),events:[],epoch:0};
}
export function adoptWorkingProgram(current,next){
 // New raw pad-map handoff carries the actual working program, never
 // overwrites an imported historical run's separately verified settings.
 if(!current.device.program)return next;
 const p=programScreen(current.device,panelOf(current.device));
 requireThat(next.events.length===0&&!next.device.program,'Only a new raw specimen can explicitly adopt the working program.');
 const r=advanceSession(next,{type:'programAdopt',config:p.config,sourceSlot:p.sourceSlot,now:0});
 requireThat(r.ok,'Current working program could not be adopted: '+r.notice);return r.session;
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
 if(a.type==='programKey'){q.key=string(a.key);if(a.delta!==undefined)q.delta=number(a.delta);if(a.value!==undefined)q.value=a.value===null?null:typeof a.value==='string'?string(a.value)??'INVALID':number(a.value)??'INVALID';}
 if(['programSave','programLoad','programAdopt'].includes(a.type)){try{q.config=programConfig(a.config);}catch{q.config=null;}}
 if(['programSave','programLoad'].includes(a.type)){q.slot=number(a.slot);q.slotRevision=number(a.slotRevision);}
 if(a.type==='programAdopt')q.sourceSlot=a.sourceSlot===null?null:{slot:number(a.sourceSlot?.slot),revision:number(a.sourceSlot?.revision)};
 if(['release','manualContact'].includes(a.type)&&a.recordProgram!==undefined)q.recordProgram=typeof a.recordProgram==='boolean'?a.recordProgram:null;
 if(a.type==='loopDelta'||a.type==='searchDelta')q.deltaUm=number(a.deltaUm);
 if(a.type==='channelStep')q.delta=number(a.delta);
 if(a.type==='aim')q.index=number(a.index);
 if(a.type==='jog'||a.type==='grossJog')q.step=Array.isArray(a.step)&&a.step.length===2?a.step.map(number):null;
 if(a.type==='grossJog'&&a.grossPoseReady!==undefined)q.grossPoseReady=typeof a.grossPoseReady==='boolean'?a.grossPoseReady:null;
 if((['release','manualContact','press','manualStart','aim','jog','grossJog','rotate','manualMove','searchDelta','toolLifter','scopeLock','scopeSet'].includes(a.type)||a.type==='programKey'&&a.key==='search')&&a.poseReady!==undefined)q.poseReady=typeof a.poseReady==='boolean'?a.poseReady:null;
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
  lastContact:false,result:null,receipt:d.assembly.bonds.at(-1)??null,...(d.pendingProgram?{pendingProgram:null}:{})};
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
 if(a.type==='programAdopt'&&session.events.length!==0)return {session,ok:false,notice:'A working program may be explicitly adopted only at a new specimen boundary.'};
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
   orientationWitnesses:copy(d.witnesses),programWitnesses:copy(processReceipts(d)),
   setup:{power:d.power,mounted:d.mounted,ids:[...d.ids],turnDeg:d.turnDeg,offset:[...d.offset],grossOffset:[...grossOffsetOf(d)],
     apex:d.apex,phase:d.phase,panel:panelSnapshot(d),manualDemand:d.manualDemand??0,optics:{...opticsOf(d)},toolLifted:toolLiftedOf(d),...(d.program?{program:programSnapshot(d.program)}:{}),...(d.pendingProgram?{pendingProgram:copy(d.pendingProgram)}:{})},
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
   requireThat(a.type!=='programAdopt'||i===0,'Working program adoption must be at the new specimen boundary.');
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
 const setupOf=x=>({power:x.power,mounted:x.mounted,ids:[...x.ids],turnDeg:x.turnDeg,offset:[...x.offset],grossOffset:[...grossOffsetOf(x)],apex:x.apex,phase:x.phase,panel:panelSnapshot(x),manualDemand:x.manualDemand??0,optics:{...opticsOf(x)},toolLifted:toolLiftedOf(x),...(x.program?{program:programSnapshot(x.program)}:{}),...(x.pendingProgram?{pendingProgram:copy(x.pendingProgram)}:{})});
 requireThat(JSON.stringify(setupOf(rd))===JSON.stringify(setupOf({...q,panel})),
  'Restored setup does not follow the saved control events.');
 const programWitnesses=saved.programWitnesses===undefined?assembly.bonds.map(b=>({bondId:b.bondId,first:null,second:null})):saved.programWitnesses;
 requireThat(JSON.stringify(processReceipts(rd))===JSON.stringify(programWitnesses),'Process-program witnesses do not follow the actual recorded contact events.');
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
export function assemblyReceipt(session){return {...exportAssembly(session.device.assembly),orientationWitnesses:copy(session.device.witnesses),programWitnesses:copy(processReceipts(session.device))};}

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
 let previous=null,blocked=false,recoveryRaw=null,initial=createSession(),notice='',bank=emptyBank(),envelope=false;
 const preparedPlans=new WeakMap();let currentSession=null;
 try{
  requireThat(storage,'Browser storage unavailable.');
  previous=storage.getItem(key);
  if(previous!==null){
   const parsed=JSON.parse(previous);
   if(parsed?.schema===STATION_SAVE_SCHEMA){
    requireThat(Object.keys(parsed).length===3&&Object.hasOwn(parsed,'activeRun')&&Object.hasOwn(parsed,'programBank'),'Invalid station storage envelope.');
    bank=restoreBank(parsed.programBank);initial=restoreSession(parsed.activeRun);envelope=true;
   }else initial=restoreSession(parsed);
  }
  // The canonical active run is the verified recovered session, not just
  // the raw persisted bytes. This also binds memory operations after reload
  // has added an interrupted-contact recovery event or a new clock epoch.
  currentSession=freezeTree(initial);
 }catch(e){blocked=true;recoveryRaw=previous;notice='Saved run cannot be replayed by this verification revision: '+e.message+'. Existing storage was not overwritten. '+(recoveryRaw!==null?'Use Download retained raw save; no saved workpiece is loaded.':'Inspection only.');}
 if(!currentSession)freezeTree(initial);
 const stored=()=>storage?.getItem(key)??null;
 const matchesCurrent=current=>!blocked&&exactRun(current,currentSession);
 function writable(){requireThat(canWrite()&&!blocked&&storage,'Editor lease or storage unavailable, or saved run needs recovery.');requireThat(stored()===previous,'Another tab changed this station. Reload or export before proceeding.');}
 function writeAtomic(next,nextBank=bank,useEnvelope=envelope){
  try{
   writable();
   const activeRun=snapshotSession(next);
   // Old direct v2 stays compatible until the first explicit memory SAVE.
   // Thereafter the same station key atomically stores the validated bank
   // and active run together under the same exclusive editor lease.
   const raw=JSON.stringify(useEnvelope?{schema:STATION_SAVE_SCHEMA,activeRun,programBank:nextBank}:activeRun);
   storage.setItem(key,raw);
   previous=raw;bank=nextBank;envelope=useEnvelope;currentSession=freezeTree(next);
   return {ok:true,notice:'Saved in this browser.',session:currentSession};
  }catch(e){return {ok:false,notice:'Run not saved: '+e.message};}
 }
 // Compatibility for an explicit ordinary journal flush: only an exact
 // verified descendant of the store's current run in the current epoch
 // may be written. It cannot substitute a carrier or exercise bank/adopt
 // event types directly, even if the supplied portable state self-replays.
 function write(next){
  try{
   writable();
   requireThat(next?.epoch===currentSession.epoch&&Array.isArray(next.events)&&next.events.length>=currentSession.events.length,
    'Ordinary write must extend the station’s exact current run and epoch.');
   const prior=currentSession.events;
   requireThat(prior.every((event,i)=>JSON.stringify(event)===JSON.stringify(next.events[i])),
    'Ordinary write cannot change existing workpiece history.');
   let expected=currentSession;
   for(const event of next.events.slice(prior.length)){
    requireThat(event?.epoch===expected.epoch&&event.action!=='recovery-cancel'&&!liveMemoryActions.has(event.action),
     'Use explicit memory confirmation or specimen handoff, not an ordinary journal write.');
    const r=advanceSession(expected,event.payload);
    requireThat(r.session!==expected&&JSON.stringify(r.session.events.at(-1))===JSON.stringify(event),'Ordinary write event does not replay from current station custody.');
    expected=r.session;
   }
   requireThat(exactRun(next,expected),'Ordinary write does not preserve the station’s exact geometry, runtime state or workpiece.');
   return writeAtomic(expected);
  }catch(e){return {ok:false,notice:'Run not saved: '+e.message};}
 }
 function commitAction(current,action,next){
  try{
   writable();requireThat(matchesCurrent(current),'The supplied workpiece does not match this station’s exact active run.');
   requireThat(!liveMemoryActions.has(action?.type),'Use physical memory confirmation or specimen handoff, not a raw live memory action.');
   const expected=advanceSession(currentSession,action);
   requireThat(expected.session!==currentSession&&exactRun(next,expected.session),'Ordinary transition does not match the independently recomputed station operation.');
   return writeAtomic(expected.session);
  }catch(e){return {ok:false,notice:'Run not saved: '+e.message};}
 }
 function programInfo(slot){if(blocked)return null;const held=bank.slots.find(q=>q.slot===slot);return {revision:bank.revision,count:bank.slots.length,slot,slotRevision:held?.revision??null};}
 function programBank(){requireThat(!blocked,recoveryRaw!==null?'Saved instrument state requires raw recovery before bank inspection.':'Instrument program memory is unavailable without readable browser storage.');return restoreBank(bank);}
 function programPreview(imported){
  const incoming=restoreBank(imported),current=programBank(),old=new Map(current.slots.map(x=>[x.slot,x]));
  return {incomingRevision:incoming.revision,existingRevision:current.revision,slots:incoming.slots.map(q=>({slot:q.slot,status:!old.has(q.slot)?'new':JSON.stringify(old.get(q.slot).program)===JSON.stringify(q.program)?'same':'conflict'})),writes:0};
 }
 // A bank mutation is authorized only by the held station lease and the
 // actual current SAVE/LOAD confirmation. Preparation is read-only.
 function prepareProgramAction(current,action){
  writable();
  requireThat(matchesCurrent(current),'The supplied workpiece does not match this station’s exact active run.');
  const d=currentSession.device,p=d.program?programSnapshot(d.program):null;
  requireThat(action?.type==='programKey'&&action.key==='enter'&&p&&['save','load'].includes(p.dialog),
   'No virtual memory confirmation is pending.');
  let effective,nextBank=bank,useEnvelope=envelope;
  if(p.dialog==='save'){
   const prior=bank.slots.find(q=>q.slot===p.slot)?.revision??0;
   nextBank=saveSlot(bank,p.slot,p.config,bank.revision,prior);useEnvelope=true;
   effective={type:'programSave',now:action.now,slot:p.slot,slotRevision:nextBank.revision,config:p.config};
  }else{
   const q=loadSlot(bank,p.slot);
   effective={type:'programLoad',now:action.now,slot:q.slot,slotRevision:q.revision,config:q.program};
  }
  // Recompute the only acceptable post-confirmation custody. The same
  // final program event can appear in a different sample or fabricated
  // earlier history; matching its payload alone cannot authorize writing
  // that unrelated workpiece together with the station bank.
  const expected=advanceSession(currentSession,effective);
  const plan=Object.freeze({action:copy(effective)});
  preparedPlans.set(plan,{raw:previous,bankRevision:bank.revision,preRun:currentSession,payload:JSON.stringify(actionRecord(effective)),
   expectedRun:expected.ok?freezeTree(expected.session):null,nextBank,useEnvelope});return plan;
 }
 function writePrepared(next,plan){
  // One presentation consumes this private plan even when the lease or
  // exact raw storage comparison fails first. Restoring either later
  // cannot make a previously denied confirmation reusable.
  const prepared=plan&&preparedPlans.get(plan);if(plan)preparedPlans.delete(plan);
  try{
   writable();
   requireThat(prepared&&prepared.raw===previous&&prepared.bankRevision===bank.revision&&exactRun(currentSession,prepared.preRun),'The pending memory operation no longer owns this exact bank revision and workpiece epoch.');
   const event=next.events.at(-1);
   requireThat(event?.ok===true&&JSON.stringify(event.payload)===prepared.payload,'The durable bank operation must match the accepted program confirmation.');
   requireThat(prepared.expectedRun&&exactRun(next,prepared.expectedRun),
    'The program confirmation must preserve this exact active workpiece and its control history.');
   return writeAtomic(prepared.expectedRun,prepared.nextBank,prepared.useEnvelope);
  }catch(e){return {ok:false,notice:'Program memory not saved: '+e.message};}
 }
 function replace(current,next){
  try{writable();requireThat(matchesCurrent(current),'The supplied workpiece does not match this station’s exact active run.');}
  catch(e){return {ok:false,notice:'Current sample retained: '+e.message};}
  const d=currentSession.device;
  if(d.phase!=='reset'||d.mounted)return {ok:false,notice:'Raise the head, cancel the cycle if needed, and remove the coupon before importing or starting over.'};
  let validated;
  try{
   requireThat(next?.device?.phase==='reset','Replacement requires a safely parked workpiece.');
   if(next.epoch===0){
    // A newly created raw pad map must explicitly adopt the actual
    // instrument's working configuration, or no program if none exists.
    // No caller-supplied programAdopt may invent a local slot witness.
    validated=adoptWorkingProgram(currentSession,createSession(next.device.assembly.input));
    requireThat(exactRun(next,validated),'New raw specimen must adopt the station’s exact current working program and provenance.');
   }else{
    const restored=restoreSession(snapshotSession(next)),last=restored.events.at(-1);
    // A valid imported interrupted run already includes its appended
    // recovery event. Rechecking that now-parked snapshot advances the
    // hypothetical next epoch again; preserve the actual import epoch.
    const recoveredBoundary=last?.action==='recovery-cancel'&&next.epoch===last.epoch&&next.epoch+1===restored.epoch;
    validated=recoveredBoundary?{...restored,epoch:next.epoch}:restored;
    requireThat(exactRun(next,validated),'Historical specimen must be independently replayed and safely restored before replacement.');
   }
  }catch(e){return {ok:false,notice:'Replacement refused; current sample retained: '+e.message};}
  const n=validated.device;
  if(n.assembly.input.sampleId===d.assembly.input.sampleId){
   const old=snapshotSession(currentSession),fresh=snapshotSession(validated);
   // Same identity requires a demonstrable descendant of this exact map,
   // accepted geometry, orientation witnesses and event history. An equal
   // or higher revision on a rewritten pad map is a fork, not a handoff.
   const prefix=(a,b)=>a.length<=b.length&&a.every((x,i)=>JSON.stringify(x)===JSON.stringify(b[i]));
   if(fresh.revision<old.revision||JSON.stringify(fresh.padMap)!==JSON.stringify(old.padMap)||
      !prefix(old.operations,fresh.operations)||!prefix(old.orientationWitnesses,fresh.orientationWitnesses)||!prefix(old.programWitnesses,fresh.programWitnesses)||
      !prefix(old.events,fresh.events))
    return {ok:false,notice:'Same sample ID is not a descendant of this saved run. Retain its current revision or choose an explicit new identity for a fork.'};
  }
  try{
   requireThat(canWrite()&&!blocked&&storage&&stored()===previous,'Editor lease or browser storage unavailable or changed by another tab.');
   if(currentSession.events.length||d.assembly.bonds.length){
    const archive=key+'.archive.'+Date.now()+'.'+d.assembly.input.sampleId+'.r'+d.assembly.revision;
    requireThat(storage.getItem(archive)===null,'Archive name already exists. Retry.');
    storage.setItem(archive,JSON.stringify(snapshotSession(currentSession)));
   }
   const result=writeAtomic(validated);
   return result.ok?{...result,notice:'Previous run retained; new sample loaded.'}:result;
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
 return {initial,notice,hasSavedRun:()=>!blocked&&previous!==null,programUnavailable:blocked,recoveryBlocked:recoveryRaw!==null,recoveryRaw:()=>recoveryRaw,matchesCurrent,commitAction,write,replace,archives,archive,archiveRaw,archiveStatus,programInfo,programBank,programPreview,prepareProgramAction,writePrepared,isWritable:()=>{try{return canWrite()&&!blocked&&stored()===previous;}catch{return false;}},isCurrent:()=>{try{return !blocked&&stored()===previous;}catch{return false;}}};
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
 // Raw SAVE/LOAD/ADOPT events are valid historical evidence only. Live
 // memory and raw specimen handoff use the store's explicit transactions.
 if(liveMemoryActions.has(action?.type))return {session:current,ok:false,blocked:false,persistence:null,notice:'Use physical SAVE/LOAD confirmation or the explicit new-specimen handoff for live program operations.'};
 if(store.matchesCurrent?.(current)===false)return {session:abortForStorage(current,action?.now),ok:false,blocked:true,persistence:null,notice:'The supplied workpiece no longer matches this station’s exact active run. Export or reload before continuing.'};
 let plan=null,effective=action;
 if(action?.type==='programKey'&&action.key==='enter'&&['save','load'].includes(current.device.program?.dialog)){
  try{plan=store.prepareProgramAction(current,action);effective=plan.action;}
  catch(e){const blocked=store.isWritable?.()===false||store.isCurrent?.()===false;return {session:blocked?abortForStorage(current,action.now):current,ok:false,blocked,persistence:null,notice:'Virtual memory operation refused: '+e.message};}
 }
 const r=advanceSession(current,effective);
 if(r.session===current)return {...r,blocked:false,persistence:null};
 // A refused detached memory transaction has no bank or workpiece outcome.
 if(plan&&!r.ok)return {...r,session:current,blocked:false,persistence:null};
 const saved=plan&&r.ok?store.writePrepared(r.session,plan):store.commitAction?store.commitAction(current,effective,r.session):store.write(r.session);
 if(saved.ok)return {...r,session:saved.session??r.session,blocked:false,persistence:saved.notice};
 return {session:abortForStorage(current,action?.now),ok:false,blocked:true,
  notice:'Storage interrupted. No new accepted revision applied. Head parked; export this run or reload before continuing.',
  persistence:saved.notice};
}
