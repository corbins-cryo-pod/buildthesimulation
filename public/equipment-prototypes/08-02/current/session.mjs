// 08-02 canonical custody and recovery layer. All mechanical actions still go
// through the source-backed 4523D reducer. Saves hold settings, never trust
// client-supplied wire geometry, and never resume a lowered/interrupted head.
import {state,run,feedError,FEED_TOL_DEG,STOCK} from './device.mjs';
import {createExample,beginBond,finishBond,exportAssembly} from './engine.mjs';

export const SESSION_SCHEMA='bts.ks4523d-session.v1';
export const STATION_ID='08-02';
export const STORAGE_KEY='bts.instrument.08-02.session.v1';
export const MAX_EVENTS=4096;
const actions=new Set(['power','mount','ids','rotate','height','aim','jog','trial','press','release','cancel','recovery-cancel']);
const copy=x=>JSON.parse(JSON.stringify(x));
const finite=(x,lo,hi)=>typeof x==='number'&&Number.isFinite(x)&&x>=lo&&x<=hi;
const requireThat=(yes,message)=>{if(!yes)throw Error(message);};
const bounded=(x,n)=>typeof x==='string'&&x.length<=n;
const idsValid=(x,d)=>Array.isArray(x)&&x.length===2&&x[0]!==x[1]&&x.every(id=>d.assembly.input.pads.some(p=>p.id===id));
const stableSettings=b=>({fromPadId:b.fromPadId,toPadId:b.toPadId,stockId:b.stockId,loopHeightUm:b.loopHeightUm});

export function createSession(input=createExample()){
 return {device:state(input),events:[]};
}
function append(events,entry){
 requireThat(events.length<MAX_EVENTS,'Run log is full. Export the run before continuing with a new sample.');
 return [...events,{index:events.length+1,...entry}];
}
export function advanceSession(session,action){
 const d=session.device;
 if(!action||!actions.has(action.type)||action.type==='recovery-cancel')return {session,ok:false,notice:'Use the instrument’s replace/import handoff for a new sample.'};
 if(session.events.length>=MAX_EVENTS)return {session,ok:false,notice:'Run log is full. Export this run; no further operation was applied.'};
 const r=run(d,action);
 const events=append(session.events,{sampleId:d.assembly.input.sampleId,
   action:action.type,ok:r.ok===true,phaseBefore:d.phase,phaseAfter:r.state.phase,
   revisionBefore:d.assembly.revision,revisionAfter:r.state.assembly.revision,
   notice:String(r.notice??'').slice(0,500),
   ...(r.state.result&&['trial','release'].includes(action.type)?{assessment:{kind:'simulated',gapUm:r.state.result.gapUm,
    issues:r.state.result.issues.map(x=>x.code)}}:{})});
 return {...r,session:{device:r.state,events}};
}

export function snapshotSession(session){
 const d=session.device;
 return {schema:SESSION_SCHEMA,stationId:STATION_ID,sampleId:d.assembly.input.sampleId,
   revision:d.assembly.revision,padMap:copy(d.assembly.input),
   operations:d.assembly.bonds.map(stableSettings),
   orientationWitnesses:copy(d.witnesses),
   setup:{power:d.power,mounted:d.mounted,ids:[...d.ids],turnDeg:d.turnDeg,offset:[...d.offset],
     apex:d.apex,phase:d.phase},
   events:copy(session.events)};
}

function readEvents(events,d,finalRevision){
 requireThat(Array.isArray(events)&&events.length<=MAX_EVENTS,'Invalid or oversized run log.');
 const phases=['reset','search1','search2','loop'];
 let lastRevision=d.assembly.input.revision,lastPhase='reset';
 const sample=d.assembly.input.sampleId;
 return events.map((e,i)=>{
  requireThat(e&&e.index===i+1&&e.sampleId===sample&&actions.has(e.action)&&typeof e.ok==='boolean'&&
   phases.includes(e.phaseBefore)&&phases.includes(e.phaseAfter)&&e.phaseBefore===lastPhase&&
   Number.isSafeInteger(e.revisionBefore)&&e.revisionBefore===lastRevision&&
   Number.isSafeInteger(e.revisionAfter)&&e.revisionAfter>=e.revisionBefore&&
   e.revisionAfter<=e.revisionBefore+1&&e.revisionAfter<=finalRevision&&
   (e.revisionAfter===e.revisionBefore||e.action==='release'&&e.ok&&e.phaseBefore==='search2')&&
   bounded(e.notice,500),'Invalid run log event '+(i+1)+'.');
  lastRevision=e.revisionAfter;lastPhase=e.phaseAfter;
  const a=e.assessment;
  requireThat(a==null||a.kind==='simulated'&&(a.gapUm===null||finite(a.gapUm,-200000,200000))&&
   Array.isArray(a.issues)&&a.issues.length<=32&&a.issues.every(code=>bounded(code,100)),
   'Invalid saved assessment.');
  return {index:e.index,sampleId:e.sampleId,action:e.action,ok:e.ok,phaseBefore:e.phaseBefore,
   phaseAfter:e.phaseAfter,revisionBefore:e.revisionBefore,revisionAfter:e.revisionAfter,notice:e.notice,...(a?{assessment:copy(a)}:{})};
 });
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
  q.offset.every(v=>finite(v,-7000,7000))&&finite(q.apex,70,400)&&
  ['reset','search1','search2','loop'].includes(q.phase),'Invalid restored setup.');
 let events=readEvents(saved.events,d,saved.revision);
 requireThat((events.at(-1)?.revisionAfter??assembly.input.revision)===saved.revision&&
   (events.at(-1)?.phaseAfter??'reset')===q.phase,
   'Run log and committed ribbon count do not agree.');
 d={...d,assembly,witnesses,power:q.power,mounted:q.mounted,ids:[...q.ids],turnDeg:q.turnDeg,
   offset:[...q.offset],apex:q.apex,phase:'reset',receipt:assembly.bonds.at(-1)??null};
 // A save made mid-search or after the first virtual bond is not permission
 // to complete that bond on reload. Its partial trial remains in run history.
 if(q.phase!=='reset')events=append(events,{sampleId:saved.sampleId,action:'recovery-cancel',ok:true,
  phaseBefore:q.phase,phaseAfter:'reset',revisionBefore:saved.revision,revisionAfter:saved.revision,
  notice:'Interrupted tentative contact canceled. Head raised; accepted ribbons preserved.'});
 return {device:d,events};
}
export function assemblyReceipt(session){return {...exportAssembly(session.device.assembly),orientationWitnesses:copy(session.device.witnesses)};}

// Single writer per browser station. A failed archive or stale concurrent
// editor must not clear the active sample. Other apps can consume snapshot
// and receipt via their own persistent workpiece stores.
export function createSessionStore(storage,key=STORAGE_KEY){
 let previous=null,blocked=false,initial=createSession(),notice='';
 try{
  requireThat(storage,'Browser storage unavailable.');
  previous=storage.getItem(key);
  if(previous!==null)initial=restoreSession(JSON.parse(previous));
 }catch(e){blocked=true;notice='Saved run could not be recovered: '+e.message+'. Existing storage was not overwritten.';}
 const stored=()=>storage?.getItem(key)??null;
 function write(next){
  try{
   requireThat(!blocked&&storage,'Storage unavailable or saved run needs recovery.');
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
  if(n.assembly.input.sampleId===d.assembly.input.sampleId&&n.assembly.revision<d.assembly.revision)
   return {ok:false,notice:'An older revision cannot replace this sample. Choose a different sample or retain the newer revision.'};
  try{
   requireThat(!blocked&&storage&&stored()===previous,'Browser storage unavailable or changed by another tab.');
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
    const raw=storage.getItem(id);try{const saved=JSON.parse(raw);rows.push({id,sampleId:saved.sampleId,revision:saved.revision});}catch{}}
   return rows.sort((a,b)=>b.id.localeCompare(a.id));
  }catch{return [];}
 }
 function archive(id){
  requireThat(archives().some(row=>row.id===id),'Choose a recorded run.');
  const raw=storage.getItem(id);return snapshotSession(restoreSession(JSON.parse(raw)));
 }
 return {initial,notice,write,replace,archives,archive};
}
