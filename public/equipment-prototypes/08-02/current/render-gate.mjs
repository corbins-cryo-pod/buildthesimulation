// Rendering cadence only: no geometric, camera-ray or custody decision
// is delegated to this gate. The scene still advances its actual machine
// and checks input/lease on every available frame, including skipped draws.
export function createRenderGate({motionTailMs=550}={}){
 if(!Number.isFinite(motionTailMs)||motionTailMs<200)throw Error('Invalid visual settling tail.');
 let dirty=true,version=0,frames=0,skipped=0,until=0,observed=null,wasReady=false,last=null,lost=false;
 function invalidate(time=0,tail=0){
  if(lost)return;
  if(!Number.isFinite(time)||!Number.isFinite(tail)||tail<0)throw Error('Invalid render invalidation clock.');
  dirty=true;version++;until=Math.max(until,time+tail);
 }
 function observe(state,time,poseReady){
  if(lost)return false;
  if(!Number.isFinite(time)||typeof poseReady!=='boolean')throw Error('Invalid visual motion witness.');
  const changed=state!==observed;
  if(changed){observed=state;invalidate(time,motionTailMs);}
  if(!poseReady||poseReady!==wasReady){dirty=true;}
  wasReady=poseReady;return changed;
 }
 function shouldDraw(time,{xr=false,cameraChanged=false}={}){
  if(lost)return false;
  if(cameraChanged)invalidate(time);
  const result=xr||dirty||time<until;
  if(!result)skipped++;
  return result;
 }
 function drawn(state,time,poseReady){
  if(lost)return false;
  if(!Number.isFinite(time)||typeof poseReady!=='boolean')throw Error('Invalid actual painted witness.');
  frames++;last={state,time,poseReady,version};dirty=false;return true;
 }
 function lose(){if(lost)return false;lost=true;dirty=false;version++;return true;}
 function audit(state,poseReady){
  // A real last render of this exact state and current view invalidation,
  // never simply a settled reducer flag or an unrelated earlier frame.
  const finalPainted=!lost&&!dirty&&!!last&&last.state===state&&last.version===version&&last.poseReady&&poseReady;
  return {graphicsLost:lost,frames,skipped,finalPainted,lastPaintedStamp:last?.state?.stamp??null,lastPaintedPhase:last?.state?.phase??null,
   lastPaintedAt:last?.time??null,pendingDraw:!lost&&dirty};
 }
 return {invalidate,observe,shouldDraw,drawn,lose,audit,get lost(){return lost;},motionTail:time=>time<until};
}


// Diagnostic reads of a live scene must share the same real graphics
// availability preflight as physical input. A retained CPU bitmap or
// source ray is not a live surface after actual context loss/disposal.
export function liveSceneWitness(checkGraphicsAvailable,read,unavailable=()=>null){
 if(typeof checkGraphicsAvailable!=='function'||typeof read!=='function'||typeof unavailable!=='function')throw Error('Invalid live scene witness.');
 return (...args)=>checkGraphicsAvailable()?read(...args):unavailable();
}
