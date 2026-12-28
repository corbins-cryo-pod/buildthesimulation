// One isolated actual software XR evidence session. Ordinary Palace never
// allocates this coordinator; no public reference/operation entry point.
import {createVirtualReferenceXRFixture,explicitVirtualReferenceXRQA} from './native-reference-xr.js';
const activePhase=p=>['armed','active','closed'].includes(p);
const exact=(a,b)=>!!a&&!!b&&a.length===b.length&&a.every((v,i)=>v===b[i]);
const limits=Object.freeze({nonphysical:true,clearanceCurrent:false,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false,physicalHeadsetVerified:false,handTrackingVerified:false});
export function createPalaceVirtualReferenceXRQA({query,T,scene,renderer,canvas,camera,rig,route,bench,panel,lights,nativeGate,outer,graphics,publish,announce,resolveSource,now=()=>performance.now()}){
  if(!explicitVirtualReferenceXRQA(query))return null;
  let phase='setup',scope=null,session=null,owner=null,view=null,epoch=null,gl=null,preparing=false,attempted=false,reason=null,
    deadline=null,frameId=0,rigAtArm=null,observation=null,tag=null,pane=null,powerRay=null,closedPanel=null,sourceDraws=0,paneDraws=0,armObserved=false;
  const edges=[],raw=[],drawReceipts=[];
  const state=()=>Object.freeze({phase,reason,scopeReady:!!scope,armObserved,deadline,frameId,sourceDraws,paneDraws,
    observation,tag,pane,powerRay,panelState:view?.state()??null,closedPanel,edges:edges.slice(),raw:raw.slice(),drawReceipts:drawReceipts.slice(),
    privateEpochAvailable:typeof epoch==='symbol',sameRendererContext:!!gl&&renderer.getContext()===gl&&graphics(),
    scope:scope?.report()??null,rigWorld:rig.matrixWorld.toArray(),...limits});
  const emit=()=>publish(state());
  const blocks=()=>renderer.xr.isPresenting&&phase!=='setup';
  function retire(why){
    if(phase==='failed')return false;
    if(phase==='complete'){if(scope?.report().phase!=='retired')scope?.retire(why);reason=why;emit();return false;}
    if(!scope&&!preparing&&phase==='setup')return false;
    phase='failed';reason=why;deadline=null;
    const old=view;view=null;tag=pane=null;observation=null;epoch=null;
    route()?.cancelVirtualReferenceXRPair(scope);old?.cancelCloseEdge();old?.retire();scope?.retire(why);
    announce('Virtual XR evidence retired · '+why);emit();return true;
  }
  const valid=()=>!!session&&renderer.xr.getSession()===session&&renderer.xr.isPresenting&&renderer.getContext()===gl&&graphics()&&
    outer()===true&&!nativeGate()?.active&&typeof owner==='symbol'&&route()?.observeReferenceParked(owner,false)?.valid===true;
  function prepare(audit){
    if(attempted||phase!=='setup'||!outer()||nativeGate()?.active||panel.isOpen)return;
    const q=audit,d=q?.custody,v=q?.pose;
    if(q?.ready!==true||d?.mode!=='coupon'||d.placement?.mode!=='installed-owner'||d.couponSession?.revision!==1||
       d.couponSession?.operations?.length!==1||d.program?.memory?.revision!==1||d.program?.memory?.count!==1||v?.readonly!==false||
       !q.worldRays?.power)return;
    const actual=route()?.nativeXRClaim();
    if(typeof actual!=='symbol'||route()?.observeReferenceParked(actual,false)?.valid!==true)return;
    attempted=preparing=true;owner=actual;session=renderer.xr.getSession();gl=renderer.getContext();powerRay=q.worldRays.power;
    void createVirtualReferenceXRFixture({query,T,scene,renderer,canvas,camera,rig,session,referenceSpace:()=>renderer.xr.getReferenceSpace(),
      resolveSource,owner:()=>route()?.observeReferenceParked(actual,false)?.valid===true?actual:null,
      eligible:valid,graphics,retire}).then(s=>{
      preparing=false;
      if(!s||phase!=='setup'||!valid()){s?.retire('session changed while opening evidence scope');if(phase!=='failed'){phase='failed';reason='actual XR evidence scope unavailable';emit();}return;}
      scope=s;emit();
    }).catch(()=>{preparing=false;phase='failed';reason='actual XR evidence preparation unavailable';emit();});
  }
  // Called after all ordinary rig/camera updates, existing route update and
  // actual source audit, before the single normal renderer submission.
  function beforeFrame(time,frame,audit){
    if(!renderer.xr.isPresenting)return null;
    if(phase==='setup'&&!scope){prepare(audit);emit();return null;}
    if(!scope||phase==='failed'||phase==='complete')return null;
    if(!valid()||activePhase(phase)&&now()>deadline){retire('actual outer source, session or deadline unavailable');return null;}
    const armed=scope.update(frame);
    if(phase==='failed')return null;
    if(phase==='setup'){
      if(!armed){emit();return null;}
      phase='armed';armObserved=true;rigAtArm=rig.matrixWorld.toArray();deadline=now()+90000;
      announce('Virtual XR evidence · read-only · select actual inventory nameplate');
    }
    // Actual tracked head orientation can change. An actual rig translation,
    // turn, reference reset or any scene-owner change cannot carry an epoch.
    if(!exact(rigAtArm,rig.matrixWorld.toArray())){retire('actual tracking-space pose changed');return null;}
    if(phase==='active'){
      observation=view?.observe()??null;
      if(!route()?.referenceOpen||!panel.isOpen||!observation||!observation.valid&&observation.reason!=='virtual-content-pending'){
        retire('actual virtual modal or source retired');return null;
      }
    }
    if(phase==='armed'){
      tag=null;
      const lease=route()?.armVirtualReferenceXRNameplateDraw(owner,bench(),camera,scope,renderer,frame,++frameId,false,undefined);
      emit();return lease?{lease,kind:'tag',time,id:frameId}:null;
    }
    if(phase==='active'&&observation?.valid===true){
      pane=null;
      const lease=view?.armXRDraw(renderer,camera,frame,++frameId);
      emit();return lease?{lease,kind:'pane',time,id:frameId}:null;
    }
    emit();return null;
  }
  function afterFrame(w){
    if(!w)return;
    const receipt=w.lease.finish();
    if(phase==='failed'||phase==='complete')return;
    if(!valid()){retire('actual source unavailable after draw');return;}
    if(receipt){
      const inverse=rig.matrixWorld.clone().invert();
      if(w.kind==='tag'&&phase==='armed'){
        tag=Object.freeze({...receipt,naturalTime:w.time,aimPointRef:Object.freeze(new T.Vector3().fromArray(receipt.aimPointWorldM).applyMatrix4(inverse).toArray())});
        sourceDraws++;
      }else if(w.kind==='pane'&&phase==='active'){
        const m=new T.Matrix4().fromArray(receipt.matrixWorld);
        const target=(x,y)=>new T.Vector3((x/1800-.5)*2.05,(.5-y/1240)*2.05*1240/1800,0).applyMatrix4(m).applyMatrix4(inverse).toArray();
        pane=Object.freeze({...receipt,naturalTime:w.time,closePointRef:Object.freeze(target(1450,1000)),nonClosePointRef:Object.freeze(target(200,375))});
        paneDraws++;
      }
      drawReceipts.push({kind:w.kind,frameId:receipt.frameId,naturalTime:w.time});
      if(drawReceipts.length>16)drawReceipts.shift();
    }
    // A fixed pane initially outside either eye is not a usable target.
    // Wait for a real deliberate look within the original phase bound.
    emit();
  }
  function visit(sample){
    if(!valid()||now()>deadline){retire('actual raw edge unavailable');return;}
    const from=phase;
    let result=null;
    if(from==='armed'){
      result=route()?.virtualReferenceXREdge(owner,bench(),camera,scope,sample,panel,false,undefined,lights());
      edges.push({phase:sample.phase,kind:'nameplate',accepted:!!result,face:result?.faceIndex??null,point:result?.pointWorldM??null,origin:sample.origin,direction:sample.direction});
      if(result?.presentation){view=result.presentation;phase='active';deadline=now()+90000;tag=null;
        announce('Virtual XR reference · read-only · clearance unknown');}
    }else if(from==='active'){
      result=view?.closeXREdge(sample);
      edges.push({phase:sample.phase,kind:'close',accepted:!!result,origin:sample.origin,direction:sample.direction});
      if(typeof result?.epoch==='symbol'){closedPanel=view.state();view=null;pane=null;observation=null;epoch=result.epoch;phase='closed';deadline=now()+90000;
        announce('Virtual XR reference closed · deliberate fresh actual power only');}
      else if(!panel.isOpen)retire('actual virtual plane retired');
    }else if(from==='closed'){
      result=route()?.virtualReferenceXRFreshPower(owner,scope,sample,epoch);
      edges.push({phase:sample.phase,kind:'fresh-power',dispatcherHandled:result===true,origin:sample.origin,direction:sample.direction});
      if(sample.phase==='select'&&result===true){
        phase='complete';deadline=null;epoch=null;announce('Virtual XR evidence dispatch complete · verify actual saved state');
      }
    }
    emit();
  }
  function event(event){
    if(!scope)return blocks();
    const n=edges.length,from=phase,consumed=scope.event(event,visit);
    if(consumed){
      raw.push({type:event.type,hand:event.inputSource?.handedness??null,frameCurrent:event.frame?.session===session,phaseBefore:from,phaseAfter:phase,visited:edges.length!==n,consumed:true});
      if(raw.length>96){retire('bounded raw event trace exhausted');return true;}
      emit();
    }
    return consumed||blocks();
  }
  function remove(source){scope?.remove(source);}
  function consume(source,type){return scope?.consume(source,type)===true||blocks();}
  function blockDOM(e,exitButton){
    if(!blocks())return false;
    // Explicit real session exit remains the existing ordinary action.
    if(e.isTrusted&&e.target===exitButton&&['pointerdown','pointerup','click'].includes(e.type)){if(e.type==='click')retire('explicit session exit');return false;}
    if(e.type==='keydown'&&e.isTrusted&&e.code==='Escape')retire('explicit cancellation');
    if(e.cancelable)e.preventDefault();e.stopImmediatePropagation();return true;
  }
  return Object.freeze({state,blocks,visible:()=>phase==='active'&&panel.isOpen&&outer()===true,retire,beforeFrame,afterFrame,event,remove,consume,blockDOM,publish:emit});
}
