// Explicit, isolated actual-XR evidence adapter for the existing standalone
// renderer and durable station. No page API can submit a hand frame/action.
// Raw select events only arm/release-pend; the one natural renderer callback
// samples the actual XRHand and supplies existing source/gesture/reducer gates.
import {createDirectManualFixture,HAND_JOINTS} from './direct-manual-hand.mjs';
import {isManualApproach} from './device.mjs';
export function directHandEvidenceURL(url){
 try{const u=new URL(url);return u.protocol==='http:'&&['127.0.0.1','localhost','[::1]'].includes(u.hostname)&&!u.username&&!u.password&&u.pathname==='/equipment-prototypes/08-02/current/'&&
  u.searchParams.getAll('directManualHandQA').length===1&&u.searchParams.get('directManualHandQA')==='1'&&
  [...u.searchParams.keys()].length===1;
 }catch{return false;}
}
// Private asynchronous entry interlock for this loopback-only evidence
// session. No existing accessible/physical hold is canceled on refusal.
// The same real current parked run, lease and verified source must survive
// both requestSession and renderer.setSession before admission.
export function createDirectHandEntryGuard(read){
 let pending=null,invalidated=false;
 const observe=()=>{
  try{
   const q=read(),a=q?.admission,d=a?.run?.device;
   if(q.graphicsHealthy!==true||q.parked!==true||q.inputClear!==true||
      a?.editable!==true||!a.owner||!a.lease?.held()||!a.journal?.isWritable()||!a.journal.matchesCurrent(a.run)||
      d?.phase!=='reset'||d.manualDemand!==0||d.assembly.pending||
      !q.source||q.source.root!==q.root||!q.source.slider||
      !Array.isArray(q.rootWorld)||q.rootWorld.length!==16||!q.rootWorld.every(Number.isFinite))return null;
   return Object.freeze({owner:a.owner,lease:a.lease,journal:a.journal,run:a.run,source:q.source,
    root:q.root,rootWorld:Object.freeze(q.rootWorld.slice())});
  }catch{return null;}
 };
 return Object.freeze({
  begin(){if(pending)return null;invalidated=false;pending=observe();return pending;},
  current(receipt){
   if(!receipt||pending!==receipt||invalidated)return false;const q=observe();const same=!!q&&
    ['owner','lease','journal','run','source','root'].every(k=>q[k]===receipt[k])&&
    q.rootWorld.every((v,i)=>v===receipt.rootWorld[i]);
   if(!same)invalidated=true;return same;
  },
  finish(receipt){if(pending===receipt){pending=null;invalidated=false;}},
  hasPending:()=>pending!==null
 });
}
// Actual current Three WebXRManager identity, not merely an earlier
// request promise or an app-owned session variable.
export function currentDirectHandSession(xr,session,reference){
 try{return !!session&&!!reference&&xr?.isPresenting===true&&xr.getSession()===session&&
  xr.getReferenceSpace()===reference&&session.visibilityState==='visible';}catch{return false;}
}
// Half of the existing 10 nm source sweep epsilon, not a physical
// accuracy/control setting. Residual is observed from the actual model.
export const DIRECT_HAND_NEUTRAL_CAP_MAX_M=5e-9;
export function createDirectHandXRQA(T,{machine,scene,admission,get,dispatch,now=()=>performance.now(),guide=()=>{}}){
 const gate=createDirectManualFixture(T,{rig:machine,scene,admission});
 let source=null,hold=false,rawSuccess=null,rawEnd=false,pending=null,current=null,loopRun=null,serial=0,overflow=false;
 let guidance=null;
 const setGuidance=text=>{if(text!==guidance){guidance=text;guide(text);}};
 function neutralCap(){
  const d=get(),residual=machine.mechanism.directHandNeutralCapResidualM(d);
  const known=typeof residual==='number'&&Number.isFinite(residual)&&residual>=0;
  return {residualM:known?residual:null,ready:known&&residual<=DIRECT_HAND_NEUTRAL_CAP_MAX_M&&
   machine.cyclePoseReady(d)&&now()>=Math.max(d.headReadyAt,d.stageReadyAt)};
 }
 const ids=new WeakMap();let nextId=0;const frames=[],edges=[],steps=[];
 const id=o=>{if(!o||typeof o!=='object')return null;if(!ids.has(o))ids.set(o,++nextId);return ids.get(o);};
 function record(list,row){if(list.length>=2048){overflow=true;return;}list.push(row);}
 const detail=(type,q={})=>record(steps,{type,serial,source:id(source),phase:get().phase,...q});
 const active=()=>admission()?.active===true;
 const owned=()=>{try{const a=admission();return a.active&&a.lease.held()&&a.journal.isWritable()&&a.journal.matchesCurrent(a.run);}catch{return false;}};
 // Retire old acquisition before any cancellation. The actual journal and
 // lease must still identify the old owner; a stale observer cannot cancel
 // a successor's contact or rewrite a lost lease's raw bytes.
 let bound=null;
 function retire(reason){
  const old=bound,previousSource=id(source),had=hold||!!source&&get().phase==='loop';gate.cancel();source=bound=null;hold=rawEnd=false;rawSuccess=pending=loopRun=null;
  setGuidance(null);detail('retired',{reason,had,previousSource});
  if(!had||get().phase==='reset'||!old)return;
  const a=admission();
  if(a?.owner===old.owner&&a.lease===old.lease&&a.journal===old.journal&&a.lease.held()&&
     a.journal.isWritable()&&a.journal.matchesCurrent(a.run))dispatch({type:'cancel'});
 }
 function live(frame,s){
  try{const a=admission();return a.active===true&&a.graphicsHealthy===true&&a.lease.held()&&a.journal.isWritable()&&
   a.journal.matchesCurrent(a.run)&&a.xrSession===frame?.session&&a.xrSession.visibilityState==='visible'&&
   Array.from(a.xrSession.inputSources).includes(s)&&s?.hand?.size===25&&s.targetRayMode==='tracked-pointer';}catch{return false;}
 }
 function raw(type,e){
  const s=e.inputSource,frame=e.frame,prior=admission();
  const row={type,serial,source:id(s),hand:s?.handedness??null,session:id(frame?.session),
   frame:id(frame),trusted:e.isTrusted===true,emulatedEvent:e.isTrusted!==true,phase:get().phase,
   accepted:false,reason:null,timeMs:now()};
  if(!s?.hand||s!==source){row.reason='nonselected-source';record(edges,row);return;}
  // The browser's pinned IWER emits synthetic JS XRInputSourceEvents from
  // its real session; their untrusted bit is truthful, not a hardware claim.
  // They do not themselves operate the reducer. Their actual session/source
  // identity plus fresh animation-frame XRHand geometry is required.
  if(!live(frame,s)||prior.owner!==bound?.owner||prior.lease!==bound.lease||prior.journal!==bound.journal){
   row.reason='noncurrent-source-frame';record(edges,row);retire(row.reason);return;
  }
  let r;
  if(type==='selectstart'){
   if(hold||rawSuccess){row.reason='already-held';record(edges,row);return;}
   r=neutralCap().ready?gate.arm(frame,s):{ok:false,reason:'wait-for-neutral-cap-settle'};
  }else if(type==='select'){
   if(hold&&!rawSuccess){r=gate.rawRelease(s,frame,true);if(r.ok)rawSuccess=frame;}
   else r={ok:false,reason:'no-current-hand-hold'};
  }else if(type==='selectend'){
   if(hold&&rawSuccess===frame){rawEnd=true;r={ok:true,state:'paired-release-edge-only'};}
   else if(hold)r=gate.rawRelease(s,frame,false);
   else r={ok:false,reason:'no-current-hand-hold'};
  }else return;
  row.accepted=r.ok===true;row.reason=r.reason??null;row.state=r.state??null;record(edges,row);
  if(!r.ok&&hold)retire(r.reason||'raw-edge-refused');
 }
 function selectedCurrent(a){return !!source&&a?.xrSession&&Array.from(a.xrSession.inputSources).includes(source);}
 function prepare(frame,t){
  if(!active()){if(source||hold||rawSuccess||loopRun)retire('actual-XR-session-reference-or-visibility-lost');return;}
  serial++;pending=null;current=null;
  const a=admission(),candidates=Array.from(a.xrSession?.inputSources??[]).filter(s=>s.hand?.size===25&&['left','right'].includes(s.handedness));
  if(overflow){retire('evidence-capacity-exceeded');return;}
  if(!source&&candidates.length===1){source=candidates[0];bound={owner:a.owner,lease:a.lease,journal:a.journal};}
  if(!source)return;
  if(!selectedCurrent(a)||!live(frame,source)||a.owner!==bound?.owner||a.lease!==bound.lease||a.journal!==bound.journal){retire('current-frame-owner-or-source-lost');return;}
  // Independent receipt from this actual animation callback, not a stored
  // emulator pose or input value. Target-ray matrix is diagnostic only.
  let joints,targetRay;
  try{
   joints=HAND_JOINTS.map(name=>{const joint=source.hand.get(name),p=frame.getJointPose(joint,a.reference);return [name,id(joint),p?Array.from(p.transform.matrix):null,p?.radius??null];});
   const p=frame.getPose(source.targetRaySpace,a.reference);targetRay=p?Array.from(p.transform.matrix):null;
  }catch{retire('current-joints-unavailable');return;}
  current={serial,source:id(source),hand:source.handedness,session:id(a.xrSession),frame:id(frame),reference:id(a.reference),owner:id(a.owner),t,joints,targetRay,
   inputSources:candidates.map(id),eventsBefore:a.run.events.length,phaseBefore:get().phase,revisionBefore:get().assembly.revision,demandBefore:get().manualDemand??0};
  const apply=(action)=>{const ok=dispatch(action);detail('dispatch',{action,ok});return ok;};
  // Pending first contact allows only the same-hand loop; the existing aim
  // control may move the source mouse/cap. Reacquire only after natural
  // modeled stage and head settlement, never through an earlier pose.
  if(!hold&&loopRun){
   if(a.run===loopRun){setGuidance('Hand open · aim second pad');return;}
   const e=a.run.events.at(-1);
   if(a.run.epoch!==loopRun.epoch||a.run.events.length!==loopRun.events.length+1||
      !loopRun.events.every((v,i)=>JSON.stringify(v)===JSON.stringify(a.run.events[i]))||
      e.action!=='aim'||e.ok!==true||e.payload.index!==1||e.phaseAfter!=='loop'||
      e.revisionBefore!==e.revisionAfter){retire('second-pad-aim-suffix-required');return;}
  }
  if(!hold){
   const ready=neutralCap();current.neutralCapResidualM=ready.residualM;current.neutralCapReady=ready.ready;
   if(!ready.ready){setGuidance('Hand open · wait for cap');return;}
   setGuidance('Cap steady · fresh pinch');
  }
  loopRun=null;
  let r;
  if(!hold){
   r=gate.acquire(frame,source);current.gate=r;detail('acquire',{result:r});
   if(r.ok&&r.state==='acquired'){
    setGuidance(null);hold=true;if(!apply({type:'manualStart'})){retire('manual-start-refused');return;}
   }else if(!r.ok&&get().phase==='loop'){retire(r.reason);}
   return;
  }
  if(rawSuccess){
   if(!rawEnd){retire('unpaired-raw-select-success');return;}
   r=gate.release(frame,source);current.gate=r;detail('release',{result:r});
   if(!r.ok){retire(r.reason);return;}
   if(r.state==='released'){
    hold=false;rawSuccess=null;rawEnd=false;
    if(!apply({type:'manualRelease'})){retire('manual-release-refused');return;}
    if(get().phase==='loop')loopRun=admission().run;
    else if(get().phase==='reset'){gate.cancel();source=bound=null;}
   }
   return;
  }
  r=gate.proposed(frame,source);current.gate=r;detail('proposal',{result:r});
  if(!r.ok){retire(r.reason);return;}
  if(r.state==='opening-preview')return;
  if(r.state!=='proposed'){retire('unexpected-hand-gate-state');return;}
  if(r.demand!==get().manualDemand){
   if(!apply({type:'manualMove',value:r.demand})){retire('manual-demand-refused');return;}
   pending={type:'confirm',frame,source};return;
  }
  // An unchanged, already naturally rendered cap is confirmed now. A full
  // contact may then be accepted from this same current frame only when its
  // actual prior rendered tip is settled; the existing natural advance
  // below installs the accepted new payload for exact same-frame reobserve.
  const confirmed=gate.confirm(frame,source);current.confirm=confirmed;detail('confirm',{result:confirmed});
  if(!confirmed.ok){retire(confirmed.reason);return;}
  const d=get();
  if(isManualApproach(d.phase)&&d.manualDemand===1&&now()>=Math.max(d.manualReadyAt,d.stageReadyAt)&&machine.manualContactReady(d)){
   current.tipBeforeContact=machine.parts.tip.getWorldPosition(new T.Vector3()).toArray();current.headBeforeContact=machine.mechanism.actualH;
   current.contactSource=gate.currentContact(frame,source);
   if(!current.contactSource){retire('current-contact-source-unavailable');return;}
   if(!apply({type:'manualContact'})){retire('manual-contact-refused');return;}
   pending={type:'contact',frame,source};
  }
 }
 function afterAdvance(frame){
  if(!pending)return;
  const p=pending;pending=null;if(frame!==p.frame||source!==p.source||!live(frame,source)){retire('post-advance-source-lost');return;}
  const r=p.type==='contact'?gate.afterAcceptedContact(frame,source):gate.confirm(frame,source);
  if(current){current[p.type==='contact'?'contactReobserved':'confirm']=r;}
  detail(p.type==='contact'?'contact-reobserved':'confirm',{result:r});
  if(!r.ok)retire(r.reason);
 }
 function afterDraw(frame,drawn,paintedState){
  if(!current||current.frame!==id(frame))return;
  const a=admission(),src=machine.manualHandSource(),d=get();
  record(frames,{...current,drawn:drawn===true,graphicsHealthy:a.graphicsHealthy===true,active:a.active===true,
   paintedSameCurrent:paintedState===d,paintedPhase:paintedState?.phase??null,
   paintedRevision:paintedState?.assembly.revision??null,paintedDemand:paintedState?.manualDemand??null,
   phaseAfter:d.phase,revisionAfter:d.assembly.revision,demandAfter:d.manualDemand??0,eventsAfter:a.run.events.length,
   neutralCapResidualAfterM:machine.mechanism.directHandNeutralCapResidualM(d),
   held:hold,leaseObserved:a.lease.held(),journalCurrent:a.journal.matchesCurrent(a.run)&&a.journal.isWritable(),
   capSourceVerified:!!src,machineWorld:src?.root.matrixWorld.toArray()??null,rigWorld:a.rigWorld.toArray(),
   capLocal:src?src.root.worldToLocal(src.slider.getWorldPosition(new T.Vector3())).toArray():null,
   cap:src?.slider.getWorldPosition(new T.Vector3()).toArray()??null,
   tip:machine.parts.tip.getWorldPosition(new T.Vector3()).toArray(),headM:machine.mechanism.actualH,
   payload:machine.payload.children.map(o=>o.name)});
  current=null;
 }
 function audit(full=false){
  // No mutable scene/session/source or actuator object escapes. The actual
  // cap/root matrices are the last natural callback's captured values.
  return JSON.parse(JSON.stringify({scope:'actual-current-XR-source/model-triangle-proxy-only; not physical hand fit, force, or hardware',
   active:active(),owned:owned(),serial,source:id(source),held:hold,rawReleasePending:!!rawSuccess,overflow,guidance,
   session:id(admission().xrSession),reference:id(admission().reference),
   counts:{frames:frames.length,edges:edges.length,steps:steps.length},
   frames:full===true?frames:Number.isInteger(full)?frames.filter(f=>f.serial>=full):frames.slice(-3),edges,steps:full===true?steps:Number.isInteger(full)?steps.filter(f=>f.serial>=full):steps.slice(-5)}));
 }
 return Object.freeze({prepare,afterAdvance,afterDraw,raw,retire,sourceChanged:()=>{if(source&&!selectedCurrent(admission()))retire('actual-input-source-removed');},audit,active});
}
