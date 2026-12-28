// One session-owned native 08-02 input adapter. Raw WebXR events provide
// the actual event frame; Three controller slots alone are not identity.
// Far-ray controller/pinch mapping only: no direct articulated hand grasp.
export function createNativeWedgeXRInput({T,session,currentSession,referenceSpace,rig,resolveSource,
  eligible,graphics,claim,probe,press,move,release,cancel,occupied,prompt=()=>false}){
  const records=new Map(),consumed=new Map(),retiredClaims=new Set();let closed=false,promptKey=null;
  const heldTypes=new Set(['gesture','manualZ','mouseDrag','opticsTurn','grossDrag','rotateDrag']);
  const recordFor=source=>records.get(source);
  function mark(source,type){if(type==='select')return;let set=consumed.get(source);if(!set)consumed.set(source,set=new Set());set.add(type);}
  function consume(source,type){const set=consumed.get(source);if(!set?.delete(type))return false;if(!set.size)consumed.delete(source);return true;}
  function drop(r,reason,cancelled=true){
    if(!r)return;
    // Retirement of a prior placement/claim cannot issue ESC or cancel
    // against a successor's independent live prompt or controller.
    if(cancelled&&r.claim===claim()){if(promptKey===r.key&&prompt())cancel(null,reason);else cancel(r.key,reason);}
    if(promptKey===r.key)promptKey=null;r.active=null;
    if(r.controller.userData.nativeWedgeOwner===r.key)delete r.controller.userData.nativeWedgeOwner;
    records.delete(r.source);
  }
  function retireOtherClaims(current){
    for(const r of [...records.values()])if(r.claim!==current){
      if(r.active)retiredClaims.add(r.source);
      drop(r,'Native XR station claim changed; stale input discarded.',false);
    }
  }
  function cancelAll(reason='Native XR tracking or route changed. No additional contact committed.'){
    for(const r of [...records.values()])drop(r,reason);
  }
  function close(){closed=true;cancelAll();consumed.clear();retiredClaims.clear();}
  function remove(source){drop(recordFor(source),'Native XR input source removed.');consumed.delete(source);retiredClaims.delete(source);}
  // Actual raw session/source/pose validity is independent of whether
  // a native instrument is currently available. A tracked gesture at a
  // nonnative route card must remain usable after retiring the old claim.
  function trackedRay(source,frame){
    if(closed||!graphics()||currentSession()!==session||session.visibilityState!=='visible'||
      !source||source.targetRayMode!=='tracked-pointer'||!Array.from(session.inputSources??[]).includes(source)||
      !frame||frame.session!==session)return null;
    const item=resolveSource(source),ref=referenceSpace();
    if(!item||item.source!==source||!item.controller?.visible||!ref)return null;
    try{
      const pose=frame.getPose(source.targetRaySpace,ref),m=pose?.transform?.matrix;
      if(!m||m.length!==16||!Array.from(m).every(Number.isFinite))return null;
      if(source.hand){
        for(const name of ['wrist','index-finger-tip','thumb-tip']){
          const joint=source.hand.get(name),p=joint&&frame.getJointPose(joint,ref),a=p?.transform?.matrix;
          if(!a||a.length!==16||!Array.from(a).every(Number.isFinite))return null;
        }
      }
      rig.updateWorldMatrix(true,false);
      const matrix=new T.Matrix4().fromArray(m).premultiply(rig.matrixWorld);
      if(!matrix.elements.every(Number.isFinite))return null;
      const origin=new T.Vector3().setFromMatrixPosition(matrix),direction=new T.Vector3(0,0,-1).transformDirection(matrix);
      if(!origin.toArray().every(Number.isFinite)||!direction.toArray().every(Number.isFinite)||direction.lengthSq()<.99)return null;
      return {item,reference:ref,ray:new T.Raycaster(origin,direction,.001,4)};
    }catch{return null;}
  }
  function validSource(source,frame){
    const view=trackedRay(source,frame);
    if(!view||!eligible())return null;
    const current=claim();return current===null||current===undefined?null:{...view,claim:current};
  }
  function matching(source,frame){
    const view=validSource(source,frame),r=recordFor(source);
    if(r&&r.claim!==claim()){retireOtherClaims(claim());return null;}
    if(!view||r&&r.controller!==view.item.controller){drop(r,'Native XR pose/source identity lost.');return null;}
    if(r&&r.claim!==view.claim){retireOtherClaims(view.claim);return null;}
    return view;
  }
  function bind(source,item,current){
    let r=recordFor(source);
    if(r)return r;
    // A controller slot may be reused. Retire any previous source token
    // before the new source can obtain even a discrete physical action.
    for(const old of [...records.values()])if(old.controller===item.controller)drop(old,'Native XR controller slot changed source.');
    r={source,controller:item.controller,claim:current,key:Symbol('08-02 XR input source'),active:null};
    records.set(source,r);r.controller.userData.nativeWedgeOwner=r.key;return r;
  }
  function foreignPrompt(r){
    return promptKey!==null&&promptKey!==r.key&&prompt();
  }
  function refuseForeignPrompt(r){
    if(!foreignPrompt(r))return false;
    // A physical hold prevents the native host opening a programme dialog.
    // These are queued/unaccepted competing inputs, not the actual owner's
    // hold or prompt. Never send a global cancel/ESC on their behalf.
    drop(r,'Native XR programme confirmation belongs to another input.',false);
    return true;
  }
  function ownPrompt(r){
    if(prompt()){
      promptKey=r.key;
      // Revoke already acquired *other* inputs as soon as the dialog opens.
      // They must not become effective again if the owner disconnects first.
      for(const other of [...records.values()])if(other!==r&&other.active)refuseForeignPrompt(other);
    }else if(promptKey===r.key)promptKey=null;
  }
  const sameTarget=(a,b)=>!!a&&!!b&&a.type===b.type&&a.surface===b.surface&&a.control===b.control&&a.key===b.key&&a.delta===b.delta;
  function event(type,e){
    const source=e?.inputSource;
    if(!source)return false;
    retireOtherClaims(claim());
    if(type==='selectstart'){
      // An invalid/wrong-session start must not clear the tombstone from
      // the old native gesture. Consume its slot event until a genuine
      // current-frame start or the retired gesture's actual end.
      const view=matching(source,e.frame);
      if(!view){
        if(!retiredClaims.has(source))return false;
        const tracked=trackedRay(source,e.frame);
        if(tracked){
          const current=claim();
          // No current native claim: there can be no valid native action.
          // A real newly tracked ray may proceed via ordinary route input.
          if(current===null||current===undefined){retiredClaims.delete(source);return false;}
          // Even with a parked/ineligible native claim, a distinct actual
          // nonnative ray may navigate. Never actuate a native surface here.
          const target=probe(tracked.item.controller,tracked.ray),after=claim();
          if(after===current&&!target){retiredClaims.delete(source);return false;}
          if(after!==current)retireOtherClaims(after);
        }
        mark(source,type);return true;
      }
      const target=probe(view.item.controller,view.ray),current=claim();
      if(current!==view.claim){
        retireOtherClaims(current);retiredClaims.add(source);mark(source,type);return true;
      }
      // A valid new, stable nonnative ray may use the ordinary route-card
      // dispatcher; a valid new native ray binds only the current claim.
      if(!target){retiredClaims.delete(source);return false;}
      const r=bind(source,view.item,view.claim);
      const bound=claim();
      if(bound!==view.claim){
        retireOtherClaims(bound);retiredClaims.add(source);mark(source,type);return true;
      }
      retiredClaims.delete(source);
      mark(source,type);
      if(refuseForeignPrompt(r))return true;
      if(r.active)return true;
      const held=heldTypes.has(target.type),placement=target.type==='wedgePlacement';
      // Only the new discrete route-card action adds an immutable raw
      // acquisition witness. Earlier physical input behavior is unchanged.
      r.active={target:placement?Object.freeze({...target}):target,held,success:false,pressed:false,
        ...(placement?{startFrame:e.frame,reference:view.reference}:{})};
      if(held)r.active.pressed=!!press(r.key,view.item.controller,view.ray);
      return true;
    }
    const r=recordFor(source);
    if(!r?.active){
      // Retain input consumption until the stale gesture ends so Three's
      // slot event cannot reinterpret its old release as another action.
      if(retiredClaims.has(source)){mark(source,type);if(type==='selectend')retiredClaims.delete(source);return true;}
      return false;
    }
    mark(source,type);
    const view=matching(source,e.frame);
    if(!view)return true;
    const active=r.active;
    if(type==='select'){
      if(active.success)return true;
      // Ownership is checked again at success, not just at acquisition: a
      // competing source may have opened a dialog between the two edges.
      if(refuseForeignPrompt(r))return true;
      if(active.held){
        active.success=true;
        // Semi Auto commits only on the explicit successful select event,
        // never on an end-only/canceled sequence.
        if(active.pressed)release(r.key,false);
      }else{
        const target=probe(view.item.controller,view.ray);
        if(claim()!==r.claim){retireOtherClaims(claim());return true;}
        if(!sameTarget(active.target,target)){drop(r,'Native XR selected surface changed before confirmation.');return true;}
        const placement=active.target.type==='wedgePlacement';
        if(placement&&view.reference!==active.reference){drop(r,'Native XR placement reference space changed.');return true;}
        active.success=true;
        if(placement){
          // Retain the original target epoch, raw source, session, reference
          // and both raw frame identities through the final second pick.
          // Never authorize a replacement source occupying the same slot.
          const admitted=Object.freeze({target:active.target,claim:r.claim,source:r.source,session,
            reference:active.reference,startFrame:active.startFrame,selectFrame:e.frame,
            current:()=>{
              if(records.get(r.source)!==r||r.active!==active||!active.success)return false;
              const actual=validSource(r.source,e.frame);
              return !!actual&&actual.claim===r.claim&&actual.reference===active.reference&&
                actual.item.controller===view.item.controller&&actual.ray.ray.origin.equals(view.ray.ray.origin)&&
                actual.ray.ray.direction.equals(view.ray.ray.direction);
            }});
          press(r.key,view.item.controller,view.ray,admitted);
        }else{
          press(r.key,view.item.controller,view.ray);
          ownPrompt(r);
        }
      }
      return true;
    }
    if(type==='selectend'){
      if(!active.success){drop(r,'Native XR select ended without successful select.');return true;}
      r.active=null;
      // Keep the same source token across the released first-contact loop.
      // Otherwise retire it; another source cannot inherit a cycle.
      if(!occupied(r.key)&&promptKey!==r.key)drop(r,'Native XR control released.',false);
      return true;
    }
    return false;
  }
  function update(frame){
    retireOtherClaims(claim());
    for(const r of [...records.values()]){
      const view=matching(r.source,frame);
      if(!view||refuseForeignPrompt(r))continue;
      if(r.active?.held&&r.active.pressed&&!r.active.success)move(r.key,view.ray);
    }
  }
  return {event,consume,update,remove,cancelAll,close,get active(){return records.size>0;}};
}
