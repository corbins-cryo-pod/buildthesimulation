// One session-owned native 08-02 input adapter. Raw WebXR events provide
// the actual event frame; Three controller slots alone are not identity.
// Far-ray controller/pinch mapping only: no direct articulated hand grasp.
export function createNativeWedgeXRInput({T,session,currentSession,referenceSpace,rig,resolveSource,
  eligible,graphics,probe,press,move,release,cancel,occupied,prompt=()=>false}){
  const records=new Map(),consumed=new Map();let closed=false,promptKey=null;
  const heldTypes=new Set(['gesture','manualZ','mouseDrag','opticsTurn','grossDrag','rotateDrag']);
  const recordFor=source=>records.get(source);
  function mark(source,type){if(type==='select')return;let set=consumed.get(source);if(!set)consumed.set(source,set=new Set());set.add(type);}
  function consume(source,type){const set=consumed.get(source);if(!set?.delete(type))return false;if(!set.size)consumed.delete(source);return true;}
  function drop(r,reason,cancelled=true){
    if(!r)return;
    if(cancelled){if(promptKey===r.key&&prompt())cancel(null,reason);else cancel(r.key,reason);}
    if(promptKey===r.key)promptKey=null;r.active=null;
    if(r.controller.userData.nativeWedgeOwner===r.key)delete r.controller.userData.nativeWedgeOwner;
    records.delete(r.source);
  }
  function cancelAll(reason='Native XR tracking or route changed. No additional contact committed.'){
    for(const r of [...records.values()])drop(r,reason);
  }
  function close(){closed=true;cancelAll();consumed.clear();}
  function remove(source){drop(recordFor(source),'Native XR input source removed.');consumed.delete(source);}
  function validSource(source,frame){
    if(closed||!graphics()||!eligible()||currentSession()!==session||session.visibilityState!=='visible'||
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
      return {item,ray:new T.Raycaster(origin,direction,.001,4)};
    }catch{return null;}
  }
  function matching(source,frame){
    const view=validSource(source,frame),r=recordFor(source);
    if(!view||r&&r.controller!==view.item.controller){drop(r,'Native XR pose/source identity lost.');return null;}
    return view;
  }
  function bind(source,item){
    let r=recordFor(source);
    if(r)return r;
    // A controller slot may be reused. Retire any previous source token
    // before the new source can obtain even a discrete physical action.
    for(const old of [...records.values()])if(old.controller===item.controller)drop(old,'Native XR controller slot changed source.');
    r={source,controller:item.controller,key:Symbol('08-02 XR input source'),active:null};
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
    if(type==='selectstart'){
      const view=matching(source,e.frame);
      if(!view)return false;
      const target=probe(view.item.controller,view.ray);
      if(!target)return false;
      const r=bind(source,view.item);
      mark(source,type);
      if(refuseForeignPrompt(r))return true;
      if(r.active)return true;
      const held=heldTypes.has(target.type);
      r.active={target,held,success:false,pressed:false};
      if(held)r.active.pressed=!!press(r.key,view.item.controller,view.ray);
      return true;
    }
    const r=recordFor(source);
    if(!r?.active)return false;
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
        if(!sameTarget(active.target,target)){drop(r,'Native XR selected surface changed before confirmation.');return true;}
        active.success=true;press(r.key,view.item.controller,view.ray);
        ownPrompt(r);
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
    for(const r of [...records.values()]){
      const view=matching(r.source,frame);
      if(!view||refuseForeignPrompt(r))continue;
      if(r.active?.held&&r.active.pressed&&!r.active.success)move(r.key,view.ray);
    }
  }
  return {event,consume,update,remove,cancelAll,close,get active(){return records.size>0;}};
}
