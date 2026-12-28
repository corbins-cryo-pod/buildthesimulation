// Scene-owned coordinator for one 08-02 station. The workbench owns the
// Phase III carrier; this coordinator owns only the instrument session.
import {Box3,Matrix4,Raycaster,Vector3} from 'three';
import {measureNativeReferenceAnchor,hasNativeReferenceSceneMembership,observeNativeReferenceBenchSegment} from './native-reference-geometry.js';
import {inertReferenceFixturePresenter,virtualReferenceFixturePresenter} from './palace-inroom-reference.js';
import {isNativeWedgeMount,observedNativeWedgeRegisteredRows} from './assembly/wedge-native-layout.js';
import {observeTableReferenceEpoch} from './table-model.js';
import {sampleReferenceDesktopPointer,sameReferenceDesktopPair} from './native-reference-desktop.js';
import {armReferenceXRDraw,isReferenceXRSample,isReferenceXRScopeCurrent,sameReferenceXRPair,referenceXRSampleDraw,referenceXRDrawContainsPoint} from './native-reference-xr.js';
const virtualPresentationGrants=new WeakMap(),xrPowerPermits=new WeakMap();
export function readVirtualReferenceXRPowerPermit(permit,owner,epoch){const p=xrPowerPermits.get(permit);return p&&p.owner===owner&&p.epoch===epoch?p:null;}
// Exact source-owned fixture grant; an arbitrary lookalike cannot open a pane.
export function readVirtualReferencePresentationGrant(grant,scene){const r=virtualPresentationGrants.get(grant);return r?.scene===scene?r:null;}
const ID='08-02';
const denied=reason=>({ok:false,message:reason});
const fmt=mode=>mode==='coupon'?'independent inert coupon':'actual carrier · dry compatibility';
// QA rays and accessible actions use these exact source keypad surfaces,
// not a second programme controller or a raw memory transaction shortcut.
const programmeKeys=[
 ['loopPlus','Key_LOOP_PLUS','loop',1,'Loop +'],['loopMinus','Key_LOOP_MINUS','loop',-1,'Loop −'],
 ['searchPlus','Key_SEARCH_PLUS','search',1,'Search +'],['searchMinus','Key_SEARCH_MINUS','search',-1,'Search −'],
 ['tailPlus','Key_TAIL_PLUS','tail',1,'Tail +'],['tailMinus','Key_TAIL_MINUS','tail',-1,'Tail −'],
 ['keyUp','Key_UP','up',undefined,'Cursor up'],['keyDown','Key_DOWN','down',undefined,'Cursor down'],
 ['keyLeft','Key_LEFT','left',undefined,'Cursor left'],['keyRight','Key_RIGHT','right',undefined,'Cursor right'],
 ['keyPlus','Key_ADDVALUE','plus',undefined,'Selected value / slot +'],['keyMinus','Key_SUBVALUE','minus',undefined,'Selected value / slot −'],
 ['keyAdd','Key_ADD','add',undefined,'ADD another wire schedule'],['keySave','Key_SAVE','save',undefined,'SAVE · choose virtual slot'],
 ['keyLoad','Key_LOAD','load',undefined,'LOAD · choose virtual slot'],['enter','Key_ENTER','enter',undefined,'ENTER · confirm screen'],
 ['escape','Key_ESC','escape',undefined,'ESC · cancel / return'],['stitch','Stitch_Trigger','stitch',undefined,'Stitch · request extra channel']
];
// Replanning after an unrelated equipment settlement can return a fresh,
// structurally identical certificate. Only the authentic frozen layout
// certificates qualify; all serialized placement/operator fields must be
// exactly equivalent, without a tolerance hiding a real geometry change.
const sameSafeMount=(a,b)=>isNativeWedgeMount(a)&&isNativeWedgeMount(b)&&
  (a===b||JSON.stringify(a)===JSON.stringify(b));
export function createNativeWedgeRoute({getDetail,cover,announce,blocked,blocksInstrument}){
  let current=null,token=null,handle=null,mode=null,context=null,operating=false,suspended=false,seq=0,notice='';
  let reference=null,referenceEpoch,retiredForeignReference=false,pendingVirtualPointer=null,pendingVirtualXR=null,xrTagDraw=null,xrFresh=null;
  const referenceInputAllowed=epoch=>reference===null&&(referenceEpoch===undefined?epoch===undefined:typeof referenceEpoch==='symbol'&&epoch===referenceEpoch);
  let selectionKey='',choice={pad:-1,terminal:-1};
  const say=message=>{notice=message;announce(message);};
  const carrierSeated=()=>{const bench=context?.bench?.();return bench?.locations?.pkg===ID&&!context?.held?.().includes('pkg');};
  function selection(){
    const p=context?.bench?.()?.assembly,key=p?.serial+':'+p?.rev;
    if(key!==selectionKey){selectionKey=key;choice={pad:-1,terminal:-1};}
    return {...choice,held:context?.held?.()??[]};
  }
  function clearMount(){
    const old=token;reference=null;referenceEpoch=undefined;pendingVirtualPointer=null;pendingVirtualXR=null;xrTagDraw=null;xrFresh=null;token=null;handle=null;operating=false;seq++;
    if(old!==null)getDetail()?.releaseNative(ID,old);
  }
  function invalidateInstalledPlacement(){
    if(!preflightReferenceOwner())return false;
    return invalidateUnownedInstalledPlacement();
  }
  function invalidateUnownedInstalledPlacement(){
    if(current?.placementMode!=='installed-owner')return false;
    clearMount();cover(ID,true);say('Installed owner placement changed; input parked. Await settled clearance.');return true;
  }
  function leave(){
    if(!preflightReferenceOwner()){
      // End only the old local route, never uncover/cancel a distinct owner.
      current=null;context=null;mode=null;operating=false;suspended=false;return;
    }
    if(!current&&token===null)return;
    clearMount();current=null;context=null;mode=null;suspended=false;cover(ID,false);
  }
  async function open(next){
    if(!preflightReferenceOwner())return denied('A distinct current owner retains the station.');
    if(suspended)return denied('This cached page has released its instrument editor.');
    if(!isNativeWedgeMount(current)||!context)return denied(current?.reason||'No safe metric station.');
    if(next==='coupon'&&carrierSeated())return denied('Lift and park the actual carrier before opening an independent inert coupon.');
    clearMount();mode=next;
    const request=++seq,claim=token=Symbol('08-02 metric route');
    cover(ID,false);
    const detail=getDetail();
    const result=await detail?.claimNative(ID,claim,{mode:next,placement:current,
      bench:()=>context?.bench?.(),selection});
    if(request!==seq||token!==claim){detail?.releaseNative(ID,claim);return denied('Station visit changed.');}
    if(!result?.ok){token=null;cover(ID,true);say(result?.notice||'Could not mount the 4523D. Revisit after clearing the aisle.');return denied(notice);}
    handle=result.handle;say(result.notice||'08-02 · '+fmt(mode));return {ok:true,message:notice};
  }
  function configure(mount,source){
    if(!preflightReferenceOwner())return;
    if(retiredForeignReference){retiredForeignReference=false;suspended=false;}
    if(reference?.virtual===true&&current!==mount){externalReferenceDeactivate();if(reference!==null)return;}
    if(sameSafeMount(current,mount)&&(token!==null||suspended)){
      // Retain the same scene owner (including a pending lease request).
      // The live workpiece callbacks must still follow the current plan.
      current=mount;context=source;return;
    }
    clearMount();current=mount;context=source;
    if(suspended){cover(ID,true);return;}
    if(!isNativeWedgeMount(mount)){cover(ID,true);say(mount?.reason||'Native 08-02 mount blocked or uncertified.');return;}
    // The independent coupon journal is never the Phase III carrier. An
    // actual seated carrier always takes precedence as a dry-only witness.
    void open(carrierSeated()?'phase-dry':'coupon');
  }
  function setOperational(value){
    if(!value){pendingVirtualPointer=null;pendingVirtualXR=null;xrTagDraw=null;xrFresh=null;}
    if(!preflightReferenceOwner())return;
    if(!value&&reference!==null)externalReferenceDeactivate();
    if(!preflightReferenceOwner())return;
    if(!value&&(operating||handle?.holding!=null||handle?.cycleOwner!=null))
      handle?.cancel(null,'Leaving native controls; unfinished cycle canceled.');
    operating=!!value&&!suspended;
  }
  function refresh(){
    // This is called after the actual route/overlay/input eligibility and
    // LOD visibility have been resolved, not in the streaming update loop.
    // A hidden/away Manual Z demand cannot auto-contact for one more frame.
    // Modal owner safety must precede generic mismatch/cover logic.
    if(reference!==null){referenceFrameSafety();return;}
    if(!preflightReferenceOwner())return;
    if(current?.placementMode==='installed-owner'&&handle&&handle.owner!==token){
      invalidateInstalledPlacement();return;
    }
    if(suspended||!handle?.anchor.visible)return;
    if(!operating){
      // Already canceled. Let a visible parked mechanism finish retracting,
      // but never advance a contact while the overlay/route is inactive.
      if(handle.holding===null&&handle.cycleOwner===null)handle.advance();
      return;
    }
    if(mode==='coupon'&&carrierSeated()){
      // The seat gate prevents a coupon from silently being displaced.
      if(handle.report()?.setup?.mounted){say('Remove the independent coupon before seating the actual carrier.');return;}
      void open('phase-dry');return;
    }
    handle.advance();
  }
  function suspendNavigation(){
    if(!preflightReferenceOwner())return;
    if(!current||suspended)return;
    suspended=true;clearMount();cover(ID,true);
    say('08-02 editor released for page navigation. Restore acquires the current station state.');
  }
  function resumeNavigation(){
    if(!preflightReferenceOwner())return;
    if(!suspended||!current)return;
    suspended=false;
    void open(carrierSeated()?'phase-dry':mode??'coupon');
  }
  function canSeatCarrier(epoch){
    if(!referenceInputAllowed(epoch))return denied('Close reference and acquire fresh input.');
    if(!context||!handle||!operating)return denied('Visit the metric 08-02 stop and wait for its holder before seating.');
    if(handle.readonly)return denied('The metric editor is read-only. Park the other editor or use dry inspection only.');
    if(handle.holding!==null||handle.cycleOwner!==null)return denied('Park the active wedge input first.');
    if(mode==='coupon'&&handle.report()?.setup?.mounted)return denied('Remove the independent inert coupon before seating the Phase III carrier.');
    if(!handle.poseWitness()?.neutralHolder)
      return denied('Park the gross/fine holder at its neutral settled dry registration, or switch to the actual carrier dry mode before seating.');
    return {ok:true,message:'Dry carrier holder'};
  }
  function canLiftCarrier(epoch){
    if(!referenceInputAllowed(epoch))return denied('Close reference and acquire fresh input.');
    if(!context||!handle||!operating||handle.readonly)return denied('The metric holder needs its active editor before lifting the carrier.');
    if(handle.holding!==null||handle.cycleOwner!==null)return denied('Park the active wedge input first.');
    return {ok:true,message:'Carrier may be lifted'};
  }
  function switchMode(next,epoch){
    if(!referenceInputAllowed(epoch))return denied('Close reference and acquire fresh input.');
    if(!operating||!handle)return denied('Visit the metric 08-02 fixture first.');
    if(handle.holding!==null||handle.cycleOwner!==null)return denied('Cancel the active operation first.');
    if(mode==='coupon'&&next==='phase-dry'&&handle.report()?.setup?.mounted)
      return denied('Remove the independent coupon before switching to the dry carrier.');
    if(next===mode)return {ok:true,message:fmt(mode)};
    const result=open(next);
    void result.then(r=>{if(!r.ok&&r.message)say(r.message);});
    return {ok:true,message:'Switching to '+fmt(next)};
  }
  function surface(ray){
    const hit=getDetail()?.pick(ray);
    return hit?.stationId===ID?hit:null;
  }
  function pick(ray,occluders=[],epoch){
    if(!referenceInputAllowed(epoch))return null;
    if(!operating||!handle||!ray)return null;
    const hit=surface(ray);
    if(!hit||hit.distance>2.3||blocked?.(ray.ray.origin,ray.ray.direction,hit.distance))return null;
    const clipped=new Raycaster(ray.ray.origin.clone(),ray.ray.direction.clone(),ray.near,Math.max(0,hit.distance-.003));
    if(blocksInstrument?.(clipped,ID))return null;
    const action=handle.pick(token,ray,occluders,epoch);
    if(!action)return null;
    return {...hit,kind:'native-control',label:ID+' · '+action.surface,action};
  }
  function occludes(ray,distance){
    if(!handle?.anchor.visible)return false;
    const hit=surface(ray);return !!hit&&hit.distance<distance-.004;
  }
  function press(key,ray,occluders,epoch){
    return referenceInputAllowed(epoch)&&!!pick(ray,occluders,epoch)&&handle.press(token,key,ray,occluders,epoch);
  }
  function move(key,ray,epoch){return referenceInputAllowed(epoch)&&!!handle?.move(token,key,ray,epoch);}
  function release(key,lost=false,epoch){return referenceInputAllowed(epoch)&&!!handle?.release(token,key,{lost,epoch});}
  function cancel(key=null,{external=false,epoch}={}){
    if(!external&&!referenceInputAllowed(epoch))return false;
    if(!preflightReferenceOwner())return false;
    return !!handle?.cancel(key);
  }
  function cancelUntracked(keys){
    if(!preflightReferenceOwner())return;
    const owner=handle?.holding??handle?.cycleOwner;
    if(owner!=null&&!keys.has(owner))handle.cancel(owner,'Tracked input no longer present. No additional bond committed.');
  }
  // Native source tokens may outlive a queued XR edge. Bind acquisition
  // to the exact currently mounted station claim, not a surface name or
  // controller slot. The actual installed frame preflight can retire it.
  function xrClaim(requireOperational=false,epoch){
    if(!referenceInputAllowed(epoch))return null;
    const bound=handle,claim=token;
    if(!bound||claim===null||bound.owner!==claim||
       requireOperational&&(!operating||!bound.anchor.visible))return null;
    if(!bound.poseWitness()||handle!==bound||token!==claim||bound.owner!==claim)return null;
    return claim;
  }
  // Separate nonauthorizing observation; the operational XR claim path
  // still owns all real cancel/park/release decisions on interruption.
  function observeValidity(expectedToken){
    const h=handle,c=token,p=current;
    const invalid=()=>Object.freeze({kind:'08-02-observational-validity',valid:false,
      reason:'current-route-unavailable',inputAuthority:false,operationQualified:false,editorVerified:false});
    if(typeof expectedToken!=='symbol'||expectedToken!==c||!operating||suspended||
       !h||h.owner!==c||!isNativeWedgeMount(p)||typeof h.observeValidity!=='function')return invalid();
    const result=h.observeValidity(c,p);
    return handle===h&&token===c&&current===p&&operating&&!suspended&&h.owner===c?result:invalid();
  }
  function observeReferenceParked(expectedToken){
    const invalid=()=>Object.freeze({kind:'08-02-parked-reference-observation',valid:false,
      reason:'current-reference-route-unavailable',inputAuthority:false,operationQualified:false});
    const h=handle,c=token,p=current;
    if(typeof expectedToken!=='symbol'||expectedToken!==c||!operating||suspended||!h||
       h.owner!==c||!isNativeWedgeMount(p)||typeof h.observeReferenceParked!=='function')return invalid();
    const result=h.observeReferenceParked(c,p);
    return handle===h&&token===c&&current===p&&operating&&!suspended&&h.owner===c?result:invalid();
  }
  // Source-specific local fixture; no live pointer/XR/viewer authorization.
  function beginReferenceModal(expectedToken,{T,scene,bench,routeCard,registeredPlan}={},epoch){
    const h=handle,c=token,p=current;
    if(!referenceInputAllowed(epoch)||typeof expectedToken!=='symbol'||expectedToken!==c||!operating||suspended||
       !h||h.owner!==c||p?.placementMode!=='installed-owner'||registeredPlan?.wedgeMount!==p||
       !observeReferenceParked(c).valid)return null;
    const plan=measureNativeReferenceAnchor({T,scene,placement:p,donor:h.group,bench,routeCard,registeredPlan});
    if(!plan.ok||handle!==h||token!==c||current!==p||!operating||suspended)return null;
    const modal=h.beginReferenceModal(c,plan);
    if(!modal)return null;
    reference=Object.freeze({modal:modal.token,handle:h,owner:c,placement:p,plan,epoch,seq});
    return Object.freeze({token:modal.token,inputAuthority:false,operationQualified:false});
  }
  const virtualResult=(valid,reason)=>Object.freeze({kind:'08-02-virtual-source-reference',valid,reason,
    nonphysical:true,clearanceCurrent:false,completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
  function tableVirtualScope(scene,bench,registeredPlan,placement){
    try{
      const own=(o,k)=>{const d=Object.getOwnPropertyDescriptor(o,k);if(!d||!Object.hasOwn(d,'value'))throw Error('unsupported');return d.value;};
      const epoch=observeTableReferenceEpoch(bench);
      if(!epoch||!hasNativeReferenceSceneMembership(scene,bench,{direct:true})||own(bench,'visible')!==true||own(scene,'visible')!==true||
         !observedNativeWedgeRegisteredRows(registeredPlan,placement))return null;
      const matrix=n=>{const m=own(n,'matrixAutoUpdate')===true?new Matrix4().compose(own(n,'position'),own(n,'quaternion'),own(n,'scale')):own(n,'matrix');return m.elements.every(Number.isFinite)?m:null;};
      const a=matrix(scene),b=matrix(bench);if(!a||!b||observeTableReferenceEpoch(bench)!==epoch||!hasNativeReferenceSceneMembership(scene,bench,{direct:true}))return null;
      return Object.freeze({epoch,scene,bench,registeredPlan,matrix:Object.freeze(a.clone().multiply(b).toArray())});
    }catch{return null;}
  }
  function virtualScopeCurrent(r){
    const q=tableVirtualScope(r.scope.scene,r.scope.bench,r.scope.registeredPlan,r.placement);
    return !!q&&q.epoch===r.scope.epoch&&q.matrix.every((v,i)=>v===r.scope.matrix[i]);
  }
  // Separate local semantics only. No live reader or general UI caller.
  // A current nominal plan is checked at admission, then discarded as
  // clearance evidence; this type is nonphysical and claims no visibility.
  // Actual source-owned desktop fixture. No live Palace dispatcher uses
  // this. A miss does not become a generic device or machine action.
  function cancelVirtualReferenceDesktopPair(){pendingVirtualPointer=null;}
  function virtualReferenceDesktopEdge(expectedToken,args={},epoch){
    const {T,canvas,camera,event,phase}=args;
    return virtualReferenceSourceEdge(expectedToken,args,epoch,sampleReferenceDesktopPointer({T,canvas,camera,event,phase}),null);
  }
  function cancelVirtualReferenceXRPair(scope){
    if(pendingVirtualXR?.xrScope===scope)pendingVirtualXR=null;
    if(xrFresh?.scope===scope)xrFresh.pending=null;
  }
  // Current source tag only, exact actual print material/group. This hook
  // observes a future ordinary stereo render; it never submits one.
  function xrReferenceSpecimen(h){
    try{const d=h?.report(),m=h?.programStatus()?.memory;
      return h?.readonly===false&&d?.revision===1&&Array.isArray(d.operations)&&d.operations.length===1&&m?.revision===1&&m.count===1;
    }catch{return false;}
  }
  function armVirtualReferenceXRNameplateDraw(expectedToken,{T,scene,canvas,camera,scope,renderer,frame,frameId}={},epoch){
    const h=handle,c=token,p=current,tag=h?.rig?.identity;
    const parked=()=>handle===h&&token===c&&current===p&&h?.owner===c&&referenceInputAllowed(epoch)&&operating&&!suspended&&
      p?.placementMode==='installed-owner'&&mode==='coupon'&&observeReferenceParked(c).valid&&xrReferenceSpecimen(h);
    if(expectedToken!==c||!tag||!parked()||renderer.domElement!==canvas)return null;
    const hook=armReferenceXRDraw({scope,frame,frameId,renderer,scene,camera,node:tag.mesh,geometry:tag.geometry,material:tag.material,texture:tag.texture,grouped:true,current:parked});
    if(!hook)return null;
    return Object.freeze({finish(){
      const d=hook.finish();if(!d||!parked())return null;
      const [x0,y0,x1,y1]=tag.rect.print,z=tag.rect.face[4];
      for(const x of [x0,x1])for(const y of [y0,y1]){
        // Already current stock source matrices. No camera/scene update.
        const point=new Vector3(x,y,z).applyMatrix4(tag.enclosure.matrixWorld).toArray();
        if(!referenceXRDrawContainsPoint(T,d,point))return null;
      }
      xrTagDraw={scope,h,c,p,d};
      // Pure current source geometry witness for the independent browser
      // controller aim. The private original draw receipt remains internal.
      const point=new Vector3(x0+(x1-x0)*.3,y0+(y1-y0)*.6,z).applyMatrix4(tag.enclosure.matrixWorld).toArray();
      return Object.freeze({...d,sourceEnclosureMatrixWorld:Object.freeze(tag.enclosure.matrixWorld.toArray()),aimPointWorldM:Object.freeze(point),printUV:Object.freeze([.3,.6])});
    },cancel:hook.cancel});
  }
  function virtualReferenceXREdge(expectedToken,args={},epoch){
    const {scope,sample,scene,canvas}=args;
    if(!isReferenceXRSample(sample,{scope,scene,canvas,owner:expectedToken})){cancelVirtualReferenceXRPair(scope);return null;}
    return virtualReferenceSourceEdge(expectedToken,{...args,phase:sample.phase},epoch,sample,scope);
  }
  function virtualReferenceSourceEdge(expectedToken,{T,scene,bench,routeCard,registeredPlan,knownRoots=[],lightingOwner,canvas,camera,phase,panel}={},epoch,sample,xrScope){
    const h=handle,c=token,p=current,previous=xrScope?pendingVirtualXR:pendingVirtualPointer;
    if(xrScope)pendingVirtualXR=null;else pendingVirtualPointer=null;
    const currentSample=()=>!xrScope||isReferenceXRSample(sample,{scope:xrScope,scene,canvas,owner:c});
    const currentTag=()=>!xrScope||xrTagDraw?.scope===xrScope&&xrTagDraw.h===h&&xrTagDraw.c===c&&xrTagDraw.p===p&&referenceXRSampleDraw(sample,xrTagDraw.d);
    let abortPresentation=null;
    try{
    if(!referenceInputAllowed(epoch)||typeof expectedToken!=='symbol'||expectedToken!==c||!operating||suspended||mode!=='coupon'||!h||h.owner!==c||
       p?.placementMode!=='installed-owner'||!observeReferenceParked(c).valid)return null;
    const scope=tableVirtualScope(scene,bench,registeredPlan,p),present=virtualReferenceFixturePresenter(panel,scene);
    if(!sample||!scope||!present||!Array.isArray(knownRoots)||!currentSample()||!currentTag()||xrScope&&!xrReferenceSpecimen(h))return null;
    const roots=[routeCard,...knownRoots];
    const hit=h.observeVirtualReferenceNameplate(c,{scene,roots,origin:sample.origin,direction:sample.direction,layerMask:sample.layerMask,lightingOwner},epoch);
    if(!hit||xrScope&&!referenceXRDrawContainsPoint(T,xrTagDraw.d,hit.pointWorldM)||!observeNativeReferenceBenchSegment({T,scene,bench,origin:sample.origin,point:hit.pointWorldM}).ok)return null;
    const ray=new Raycaster(new Vector3().fromArray(sample.origin),new Vector3().fromArray(sample.direction),.035,hit.distanceM);ray.layers.mask=sample.layerMask;
    if(blocked?.(ray.ray.origin,ray.ray.direction,hit.distanceM)||blocksInstrument?.(ray,ID)||getDetail()?.pick(ray,ID)?.distance<hit.distanceM)return null;
    if(handle!==h||token!==c||current!==p||h.owner!==c||!virtualScopeCurrent({scope,placement:p})||!observeReferenceParked(c).valid||!currentSample()||!currentTag())return null;
    const result=Object.freeze({kind:'08-02-virtual-reference-source-edge',phase,faceIndex:hit.faceIndex,pointWorldM:hit.pointWorldM,
      completeScene:false,renderedVisibilityVerified:false,inputAuthority:false,operationQualified:false});
    if(phase===(xrScope?'selectstart':'pointerdown')){
      const pending={sample,hit,h,c,p,scope,epoch,seq,roots,canvas,camera,panel,xrScope};
      if(xrScope)pendingVirtualXR=pending;else pendingVirtualPointer=pending;
      return result;
    }
    if(!previous||previous.h!==h||previous.c!==c||previous.p!==p||previous.epoch!==epoch||previous.seq!==seq||previous.scope.epoch!==scope.epoch||
       previous.scope.scene!==scope.scene||previous.scope.bench!==scope.bench||previous.scope.registeredPlan!==scope.registeredPlan||previous.scope.matrix.some((v,i)=>v!==scope.matrix[i])||previous.panel!==panel||
       previous.roots.length!==roots.length||previous.roots.some((r,i)=>r!==roots[i])||previous.xrScope!==xrScope||!(xrScope?sameReferenceXRPair(previous.sample,sample):sameReferenceDesktopPair(previous.sample,sample))||
       previous.hit.faceIndex!==hit.faceIndex||previous.hit.pointWorldM.some((v,i)=>Math.abs(v-hit.pointWorldM[i])>1e-9))return null;
    // Still a scoped, nonauthorizing nameplate observation. The following
    // dormant fixture is distinct from all live machine controls.
    const modal=beginVirtualReferenceModal(c,{T,scene,bench,routeCard,registeredPlan},epoch),r=reference;
    if(!modal||!referenceCurrent(r)||r.modal!==modal.token)return null;
    if(!currentSample()){h.retireVirtualReferenceModal(c,r.modal);endVirtualReferenceModal(c,r.modal);return null;}
    const grant=Object.freeze({});
    const currentGrant=()=>referenceCurrent(r)&&observeVirtualReferenceModal(c,r.modal).valid&&(!xrScope||isReferenceXRScopeCurrent(xrScope,{scene,canvas,owner:c}));
    const finish=(closeSample)=>{
      if(!referenceCurrent(r))return null;
      if(xrScope&&!isReferenceXRSample(closeSample,{scope:xrScope,scene,canvas,owner:c}))return null;
      const receipt=endVirtualReferenceModal(c,r.modal);
      if(xrScope&&typeof receipt?.epoch==='symbol'&&!receipt.readonly&&!receipt.revisitRequired)
        xrFresh={scope:xrScope,scene,canvas,h,c,p,epoch:receipt.epoch,seq,pending:null};
      return receipt;
    };
    const invalidate=()=>{if(!referenceCurrent(r))return false;h.retireVirtualReferenceModal(c,r.modal);return !!endVirtualReferenceModal(c,r.modal);};
    abortPresentation=invalidate;
    const knownScope=roots.map(node=>({node,visible:node.visible,parent:node.parent}));
    const blockedClose=(sample,point)=>{
      try{
      if(!currentGrant()||knownScope.some(a=>a.node.visible!==a.visible||a.node.parent!==a.parent||!hasNativeReferenceSceneMembership(scene,a.node))||!observeNativeReferenceBenchSegment({T,scene,bench,origin:sample.origin,point}).ok)return true;
      const length=new Vector3().fromArray(sample.origin).distanceTo(new Vector3().fromArray(point));
      const rr=new Raycaster(new Vector3().fromArray(sample.origin),new Vector3().fromArray(sample.direction),.035,length);rr.layers.mask=sample.layerMask;
      if(blocked?.(rr.ray.origin,rr.ray.direction,length)||blocksInstrument?.(rr,ID)||getDetail()?.pick(rr)?.distance<length)return true;
      const visible=o=>{for(let n=o;n;n=n.parent)if(n.visible===false)return false;return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false);};
      return rr.intersectObjects([h.group,...roots],true).some(x=>x.distance<length&&visible(x.object))||!currentGrant();
      }catch{return true;}
    };
    virtualPresentationGrants.set(grant,Object.freeze({T,scene,canvas,camera,xrScope,owner:c,matrix:r.initialMatrix,current:currentGrant,finish,invalidate,blockedClose}));
    const view=present(grant);if(!view){invalidate();return null;}
    abortPresentation=null;return Object.freeze({...result,modalToken:modal.token,presentation:view});
    }catch{if(abortPresentation)abortPresentation();return null;}
  }
  // Private exact modal epoch, same raw controller scope, fresh start and
  // successful select only. No generic target or caller boolean is admitted.
  function virtualReferenceXRFreshPower(expectedOwner,{scope,sample,scene,canvas,occluders=[]}={},epoch){
    const f=xrFresh;
    if(!f||f.scope!==scope||f.c!==expectedOwner||f.epoch!==epoch||f.scene!==scene||f.canvas!==canvas)return false;
    const valid=()=>xrFresh===f&&handle===f.h&&token===f.c&&current===f.p&&seq===f.seq&&
      xrClaim(true,epoch)===expectedOwner&&observeReferenceParked(expectedOwner).valid&&xrReferenceSpecimen(f.h)&&isReferenceXRSample(sample,{scope,scene,canvas,owner:expectedOwner});
    const prior=f.pending;f.pending=null;
    if(!valid())return false;
    const ray=new Raycaster(new Vector3().fromArray(sample.origin),new Vector3().fromArray(sample.direction),.035,2.3);ray.layers.mask=sample.layerMask;
    const hit=pick(ray,occluders,epoch);
    if(hit?.action?.type!=='power'||!valid())return false;
    if(sample.phase==='selectstart'){f.pending={sample,action:hit.action,point:hit.point?.toArray()};return true;}
    if(!prior||!sameReferenceXRPair(prior.sample,sample)||prior.action.surface!==hit.action.surface||prior.point?.some((v,i)=>Math.abs(v-hit.point.toArray()[i])>1e-9)||!valid())return false;
    // A one-call private grant consumed by the host's actual final pick.
    // It cannot select another target even if a known observation is reentrant.
    const permit=Object.freeze({}),key=Symbol('08-02 explicit fresh XR evidence input');
    const p=Object.freeze({owner:expectedOwner,epoch,sample,scope,scene,canvas,start:prior.sample,key,ray,occluders,valid});
    xrPowerPermits.set(permit,p);
    let result=false;
    try{result=f.h.pressReferenceXRPower(permit)===true;}
    finally{xrPowerPermits.delete(permit);if(xrFresh===f)xrFresh=null;}
    return result;
  }
  function beginVirtualReferenceModal(expectedToken,{T,scene,bench,routeCard,registeredPlan}={},epoch){
    const h=handle,c=token,p=current;
    if(!referenceInputAllowed(epoch)||typeof expectedToken!=='symbol'||expectedToken!==c||!operating||suspended||mode!=='coupon'||
       !h||h.owner!==c||p?.placementMode!=='installed-owner'||!observeReferenceParked(c).valid)return null;
    const scope=tableVirtualScope(scene,bench,registeredPlan,p);if(!scope)return null;
    const plan=measureNativeReferenceAnchor({T,scene,placement:p,donor:h.group,bench,routeCard,registeredPlan});
    if(!plan.ok||handle!==h||token!==c||current!==p||!operating||suspended||!virtualScopeCurrent({scope,placement:p}))return null;
    const modal=h.beginVirtualReferenceModal(c,plan,epoch);if(!modal)return null;
    reference=Object.freeze({virtual:true,modal:modal.token,handle:h,owner:c,placement:p,scope,epoch,seq,initialMatrix:Object.freeze(plan.worldMatrix.slice())});
    if(!virtualScopeCurrent(reference))h.retireVirtualReferenceModal(c,modal.token);
    return Object.freeze({token:modal.token,kind:'08-02-virtual-source-reference',nonphysical:true,clearanceCurrent:false,inputAuthority:false,operationQualified:false});
  }
  function observeVirtualReferenceModal(expectedToken,modalToken){
    const r=reference;
    if(!referenceCurrent(r)||r.virtual!==true||r.owner!==expectedToken||r.modal!==modalToken||!operating||suspended)
      return virtualResult(false,'virtual-reference-route-unavailable');
    if(!virtualScopeCurrent(r)){r.handle.retireVirtualReferenceModal(r.owner,r.modal);return virtualResult(false,'known-furniture-or-layout-change');}
    const result=r.handle.observeVirtualReferenceModal(r.owner,r.modal);
    if(!referenceCurrent(r))return virtualResult(false,'virtual-reference-route-unavailable');
    if(!virtualScopeCurrent(r)){r.handle.retireVirtualReferenceModal(r.owner,r.modal);return virtualResult(false,'known-furniture-or-layout-change');}
    return result;
  }
  // Inert QA-only presenter bridge. The existing modal admission owns the
  // exact plan/owner; this closure never exposes a claim, plan, epoch or
  // operation method to its outer caller.
  function beginReferencePresentationFixture(args,presenter){
    const h=handle,c=token,openPresentation=inertReferenceFixturePresenter(presenter,args?.scene);
    if(!openPresentation||mode!=='coupon'||h?.readonly!==false||!observeReferenceParked(c).valid)return null;
    const modal=beginReferenceModal(c,args,undefined),r=reference;
    if(!modal||!referenceCurrent(r)||r.modal!==modal.token)return null;
    let closed=false,presentation=null;
    const close=()=>{
      if(closed)return false;closed=true;
      const panelClosed=presentation?.close()===true;
      // Actual original owner may have been evicted. Never close/change a
      // different owner through an old shared WorkingDetail handle.
      if(!referenceCurrent(r)){retireLostReferenceOwner(r);return false;}
      const result=endReferenceModal(c,r.modal);return panelClosed&&!!result&&result.readonly!==true;
    };
    function sourceState(){
      if(handle!==h||token!==c||h?.owner!==c||r.placement!==current)return null;
      const state=h.report(),memory=h.programStatus()?.memory;
      return Object.freeze({ownerCurrent:true,visible:h.anchor.visible===true,readonly:h.readonly,
        stationId:ID,stationKey:h.anchor.userData.stationKey,modelSha256:h.anchor.userData.modelSha256,
        placement:{mode:r.placement.placementMode,tableId:r.placement.operator.tableId,row:[...r.placement.row]},
        revision:state?.revision,accepted:state?.operations?.length,phase:state?.setup?.phase,
        bankRevision:memory?.revision,bankCount:memory?.count,inputAuthority:false,operationQualified:false});
    }
    function observe(){
      if(closed||!referenceCurrent(r)){
        return Object.freeze({valid:false,modalCurrent:false,geometryValid:false,contentReady:false,inputAuthority:false,operationQualified:false});
      }
      const host=observeReferenceModal(c,r.modal);
      if(!host.valid||!referenceCurrent(r))return Object.freeze({valid:false,modalCurrent:false,geometryValid:false,contentReady:false,inputAuthority:false,operationQualified:false});
      const panel=presentation?.observe();
      const modalCurrent=!!referenceCurrent(r);
      return Object.freeze({valid:modalCurrent&&panel?.valid===true,modalCurrent,
        geometryValid:modalCurrent&&panel?.geometryValid===true,contentReady:modalCurrent&&panel?.contentReady===true,
        reason:panel?.reason??'presentation-unavailable',source:modalCurrent?sourceState():null,inputAuthority:false,operationQualified:false});
    }
    try{
      presentation=openPresentation(r.plan,{T:args.T,placement:r.placement,donor:h.group});
      if(!presentation||!referenceCurrent(r)){
        close();return null;
      }
      const ready=observe();
      if(!ready.modalCurrent||!ready.geometryValid){close();return null;}
      return Object.freeze({observe,close,sourceState,panelState:()=>presentation.state(),armDraw(renderer,camera,frameId){
        if(closed||!referenceCurrent(r)||!observeReferenceModal(c,r.modal).valid||!referenceCurrent(r))return null;
        const armed=presentation.armDraw(renderer,camera,frameId);if(!armed)return null;
        let finished=false;
        return Object.freeze({finish(){
          if(finished)return null;finished=true;
          // The owned panel must always restore its actual one-frame hook,
          // even if this private route/modal was retired during the draw.
          const receipt=armed.finish();
          if(!receipt||closed||!referenceCurrent(r)||!observeReferenceModal(c,r.modal).valid||!referenceCurrent(r))return null;
          return receipt;
        }});
      },inputAuthority:false,operationQualified:false});
    }catch{close();return null;}
  }
  const referenceScope=r=>r&&reference===r&&handle===r.handle&&token===r.owner&&current===r.placement&&seq===r.seq;
  const referenceCurrent=r=>referenceScope(r)&&handle.owner===token;
  function observeReferenceModal(expectedToken,modalToken){
    const r=reference;
    if(!referenceCurrent(r)||r.virtual===true||r.owner!==expectedToken||r.modal!==modalToken||!operating||suspended)
      return Object.freeze({valid:false,reason:'reference-route-unavailable',inputAuthority:false,operationQualified:false});
    return r.handle.observeReferenceModal(r.owner,r.modal);
  }
  function retireLostReferenceOwner(r){
    if(!referenceScope(r)||r.handle.owner===r.owner||current?.placementMode!=='installed-owner')return false;
    const actual=getDetail()?.get(ID);
    if((actual?.owner!=null&&actual.owner!==r.owner)||r.handle.owner!=null){
      // A newer WorkingDetail owner may already occupy this station. The
      // old route may retire only its own local bookkeeping, NOT invoke
      // clearMount/cover (which could retire that unrelated live editor).
      reference=null;referenceEpoch=null;token=null;handle=null;operating=false;suspended=true;retiredForeignReference=true;seq++;
      say('Installed owner changed; this reference route is unavailable.');
      return true;
    }
    // Exact old record with an actually unowned/released source: retain
    // the existing installed-owner invalidation path.
    return invalidateUnownedInstalledPlacement();
  }
  function protectsForeignReferenceOwner(){
    // A retired route may still run cleanup after a distinct editor
    // acquires the exact same physical root.
    return retiredForeignReference&&getDetail()?.get(ID)?.owner!=null;
  }
  function preflightReferenceOwner(){
    if(protectsForeignReferenceOwner())return false;
    const r=reference;
    if(!r)return true; // existing nonmodal behavior is unchanged
    if(referenceCurrent(r))return true;
    retireLostReferenceOwner(r);return false;
  }
  function referenceFrameSafety(){
    const r=reference;
    if(!referenceCurrent(r)){retireLostReferenceOwner(r);return false;}
    const result=r.virtual===true?r.handle.virtualReferenceModalSafety(r.owner,r.modal):r.handle.referenceModalSafety(r.owner,r.modal);
    if(retireLostReferenceOwner(r))return false;
    if(r.virtual===true&&referenceCurrent(r)&&!virtualScopeCurrent(r)){r.handle.retireVirtualReferenceModal(r.owner,r.modal);return false;}
    return referenceCurrent(r)&&result.valid===true;
  }
  function endReferenceModal(expectedToken,modalToken){
    const r=reference;
    if(!referenceCurrent(r)||r.virtual===true||r.owner!==expectedToken||r.modal!==modalToken)return null;
    const closed=r.handle.endReferenceModal(r.owner,r.modal);
    if(!closed||!referenceCurrent(r))return null;
    reference=null;referenceEpoch=closed.epoch??null;
    return Object.freeze({epoch:closed.epoch,readonly:closed.readonly===true,inputAuthority:false,operationQualified:false});
  }
  function endVirtualReferenceModal(expectedToken,modalToken){
    const r=reference;if(!referenceCurrent(r)||r.virtual!==true||r.owner!==expectedToken||r.modal!==modalToken)return null;
    if(!virtualScopeCurrent(r))r.handle.retireVirtualReferenceModal(r.owner,r.modal);
    const closed=r.handle.endVirtualReferenceModal(r.owner,r.modal);if(!closed||!referenceCurrent(r))return null;
    reference=null;referenceEpoch=closed.epoch??null;
    return Object.freeze({epoch:closed.epoch,readonly:closed.readonly===true,revisitRequired:closed.revisitRequired===true,inputAuthority:false,operationQualified:false});
  }
  function externalReferenceDeactivate(){
    if(!preflightReferenceOwner())return;
    const r=reference;if(!r||!referenceCurrent(r))return;
    // Genuine external overlay/deactivation only, not normal modal open/close.
    // No input receipt leaves this path. A failed close stays blocked until
    // original owner invalidation/route release.
    const closed=r.virtual===true?r.handle.endVirtualReferenceModal(r.owner,r.modal):r.handle.endReferenceModal(r.owner,r.modal);
    if(closed&&referenceCurrent(r)){reference=null;referenceEpoch=null;}
  }
  function occupied(key){return !!handle&&(handle.holding===key||handle.cycleOwner===key);}
  function inputHeld(key){return !!handle&&handle.holding===key;}
  // Canvas focus may move to the actual operator setup buttons between the
  // two released contacts. Preserve only the same desktop owner's released
  // loop; a held input, an outside/hidden target or a real window/visibility
  // loss must still cancel. This is not permission to change input owners.
  function setupControl(target,stage){
    const control=target?.closest?.('.culture-strip [data-route="controls"], .palace-workflow-panel button');
    return control&&stage?.contains?.(target)&&stage.contains(control)?control:null;
  }
  function setupFocusSource(target,stage){return !!setupControl(target,stage);}
  function preserveSetupFocus(event,canvas,stage){
    if(!operating||!handle)return false;
    const phase=handle.report()?.setup?.phase;
    const released=handle.cycleOwner==='mouse';
    // The parked programming prompt is independent of a contact owner.
    // Its same-window visible setup↔canvas navigation may continue, but
    // genuine window/visibility/route/overlay loss cancels it.
    const prompt=phase==='reset'&&handle.holding===null&&handle.cycleOwner===null&&!handle.readonly&&
      !!handle.programStatus()?.screen?.dialog;
    if(!released&&!prompt)return false;
    const fromCanvas=event?.type==='blur'&&event.target===canvas;
    const fromSetup=event?.type==='focusout'&&setupFocusSource(event.target,stage);
    if(!fromCanvas&&!fromSetup)return false;
    // Return to the physical canvas while the same owner is still in the
    // loop, or has just pressed search2 in the pointerdown dispatcher. This
    // focus gain is not loss of the newly-held second input.
    if(fromSetup&&event.relatedTarget===canvas)
      return prompt||released&&(phase==='loop'&&handle.holding===null||phase==='search2'&&handle.holding==='mouse');
    if(!prompt&&(handle.holding!==null||phase!=='loop'))return false;
    const control=setupControl(event.relatedTarget,stage);
    if(!control||control.disabled||control.closest('[hidden]')||!control.getClientRects?.().length)return false;
    const style=control.ownerDocument?.defaultView?.getComputedStyle(control);
    return !style||style.visibility==='visible';
  }
  function setup(action,epoch){if(!referenceInputAllowed(epoch))return denied('Close reference and acquire fresh input.');const result=handle?.action(token,action,epoch);if(!result)return denied('08-02 is loading.');return result;}
  function panel(task,epoch){
    const controls=[],bound=handle,owner=token,generation=seq;
    const panelCurrent=()=>referenceInputAllowed(epoch)&&handle===bound&&token===owner&&seq===generation;
    function button(key,label,run){controls.push({key,label,dial:false,run:()=>{if(panelCurrent())return run();}});}
    if(!referenceInputAllowed(epoch))return {id:ID,task,controls,screens:[]};
    function opticalDial(key,label,field){
      controls.push({key,label,dial:true,run(dir){
        if(!panelCurrent())return;
        const value=handle?.accessories()?.settings?.[field];
        if(panelCurrent()&&Number.isInteger(value))setup({type:'scopeSet',field,value:value+(dir===-1?-1:1)},epoch);
      }});
    }
    const report=handle?.report();
    if(!handle)return {id:ID,task:task+' · loading metric holder',controls,screens:[]};
    if(report?.recoveryBlocked)return {id:ID,task:task+' · retained raw save; inspection and export only',controls,screens:[]};
    if(mode==='coupon'){
      button('wedge-seat',report?.setup?.mounted?'Remove inert coupon':'Seat inert coupon',()=>setup({type:'mount'},epoch));
      button('wedge-aim-a','Align first coupon pad',()=>setup({type:'aim',index:0},epoch));
      button('wedge-aim-b','Align second coupon pad',()=>setup({type:'aim',index:1},epoch));
      button('wedge-rotate','Rotate coupon to 90°',()=>setup({type:'rotate',value:90},epoch));
      button('wedge-gross-home','Home coarse holder (if clear)',()=>{
        const offset=handle?.report()?.setup?.grossOffset;
        if(Array.isArray(offset)&&offset.some(v=>v!==0))setup({type:'grossJog',step:offset.map(v=>-v)},epoch);
      });
      button('wedge-trial','Evaluate virtual clearance',()=>setup({type:'trial'},epoch));
      button('wedge-cancel','Cancel unfinished operation',()=>{cancel(null,{epoch});});
      button('wedge-dry','Inspect actual carrier (dry only)',()=>switchMode('phase-dry',epoch));
      // Identical typed keys and actual cap animation. ENTER must still
      // confirm a visible SAVE/LOAD prompt through the instrument store.
      if(!handle.readonly)for(const [key,,name,delta,label] of programmeKeys)
        button('wedge-program-'+key,'Program · '+label,()=>setup({type:'programKey',key:name,...(delta===undefined?{}:{delta})},epoch));
    }else if(!carrierSeated())button('wedge-coupon','Independent inert coupon',()=>switchMode('coupon',epoch));
    else {
      selection();
      for(let i=0;i<4;i++){
        button('wedge-pad-'+i,'Select modeled die P'+(i+1),()=>{choice.pad=i;say('Selected die P'+(i+1));});
        button('wedge-terminal-'+i,'Select package N'+(i+1),()=>{choice.terminal=i;say('Selected terminal N'+(i+1));});
      }
    }
    // The same actual source controls service both the independent coupon
    // and the local-only dry inspection. No substitute camera/image exists.
    button('wedge-lifter','Toggle manual Tool Lifter (parked)',()=>setup({type:'toolLifter'},epoch));
    opticalDial('wedge-focus','Common focus (virtual tick)','focusTick');
    opticalDial('wedge-zoom','Optical field zoom (virtual tick)','zoomTick');
    button('wedge-scope-lock','Toggle microscope pivot lock',()=>setup({type:'scopeLock'},epoch));
    opticalDial('wedge-scope-pitch','Microscope pitch (virtual degree)','pitchDeg');
    opticalDial('wedge-scope-yaw','Microscope yaw (virtual degree)','yawDeg');
    button('wedge-illumination','Toggle virtual area light',()=>setup({type:'areaLight'},epoch));
    button('wedge-scope-inspect','Inspect objective geometry (no optical image)',()=>setup({type:'scopeView'},epoch));
    return {id:ID,task:task+' · '+fmt(mode)+(current?.placementMode==='installed-owner'?' · installed owner '+current.operator.tableId:' · explicit temporary metric visit'),controls,screens:[]};
  }
  function report(){
    if(!handle||!current)return null;
    if(reference!==null){if(!observeReferenceModal(reference.owner,reference.modal).valid)return null;}
    else if(current.placementMode==='installed-owner'&&(!handle.poseWitness()||!handle))return null;
    const state=handle.report(),program=handle.programStatus?.()??null;
    return {schema:'bts.palace-native-wedge-custody.v1',stationId:ID,stationKey:handle.anchor.userData.stationKey,
      modelSha256:handle.anchor.userData.modelSha256,placement:{kind:current.kind,row:[...current.row],...(current.placementMode==='installed-owner'?{mode:'installed-owner',tableId:current.operator.tableId}: {})},
      mode,isolatedFromPhaseIII:mode==='coupon',...(mode==='coupon'?(state?.recoveryBlocked?{recovery:state}:{couponSession:state}):{dryWitness:state}),
      accessories:handle.accessories?.()??null,program,
      evidence:state?.recoveryBlocked?'Previous raw save retained. No saved workpiece or accepted state is loaded.':
        mode==='coupon'&&program?.status==='storage-unavailable'?'Browser storage unavailable; unsaved neutral example inspection only. No saved workpiece or bank loaded.':
        mode==='coupon'?'Inert virtual coupon. No measured assembly or evidence on the Phase III carrier.':
        'Actual Phase III identity, modeled metal and dry incompatibility. No conductive edge or changed revision.'};
  }
  function exportFile(kind='custody',epoch){
    if(!referenceInputAllowed(epoch))return null;
    if(kind==='program-bank')return mode==='coupon'?handle?.encodeProgramBank?.()??null:null;
    if(kind!=='custody')return null;
    const datum=report();
    if(!datum)return null;
    if(datum.recovery?.recoveryBlocked){
      const raw=handle.encodeRecovery();
      return raw?{...raw,recovery:true}:null;
    }
    return {name:'08-02-'+datum.mode+'-custody.json',type:'application/json;charset=utf-8',
      bytes:new TextEncoder().encode(JSON.stringify(datum,null,2)),recovery:false};
  }
  // QA-only source inventory print visibility: sample the actual existing
  // two tagged front-lip triangles, not a floating label or a second render.
  // The station and room nearest-equipment/occluder checks still apply.
  function sourceTagView(camera,eye,occluders){
    const tag=handle?.rig?.identity;
    if(!tag||!handle.anchor.visible)return null;
    const [x0,y0,x1,y1]=tag.rect.print,z=tag.rect.face[4],samples=[];
    const opaqueVisible=o=>{
      for(let n=o;n;n=n.parent)if(n.visible===false)return false;
      return (Array.isArray(o.material)?o.material:[o.material]).some(m=>m?.visible!==false&&(m?.opacity??1)>.1);
    };
    for(const u of [.1,.5,.9])for(const v of [.1,.5,.9]){
      const point=tag.enclosure.localToWorld(new Vector3(x0+(x1-x0)*u,y0+(y1-y0)*v,z));
      const ndc=point.clone().project(camera),distance=eye.distanceTo(point);
      const ray=new Raycaster(eye,point.clone().sub(eye).normalize(),.035,distance+.004);
      const hit=surface(ray);
      const onScreen=Math.abs(ndc.x)<1&&Math.abs(ndc.y)<1&&Math.abs(ndc.z)<1;
      const sourceHit=hit?.object===tag.mesh&&hit.face?.materialIndex===1;
      const clear=sourceHit&&!blocked?.(ray.ray.origin,ray.ray.direction,hit.distance)&&
        !blocksInstrument?.(new Raycaster(ray.ray.origin.clone(),ray.ray.direction.clone(),ray.near,Math.max(0,hit.distance-.003)),ID)&&
        !ray.intersectObjects(occluders,true).some(h=>h.distance<hit.distance-.003&&opaqueVisible(h.object));
      samples.push({uv:[u,v],screen:[(ndc.x+1)/2,(1-ndc.y)/2],visible:!!(onScreen&&clear)});
    }
    return {sampled:samples.length,visible:samples.filter(s=>s.visible).length,samples,
      evidence:'Actual source print triangle rays from the current route camera; not a calibrated font/readability measurement.'};
  }
  // QA-only projected screen locations, not a synthetic control API. It
  // samples actual named geometry and consults the same nearest-hit path.
  function projected(camera,occluders=[],select=null){
    if(reference!==null)return null;
    if(!handle||!operating)return null;
    camera.updateWorldMatrix(true,false);const eye=camera.getWorldPosition(new Vector3());
    const result={},dragTargets={},opticalDragTargets={},worldRays={};
    const setup=mode==='coupon'?handle.report()?.setup:null,pose=handle.poseWitness(true);
    // The physical context preflight may synchronously retire the owner.
    if(!pose||!handle||!operating||!handle.anchor.visible)return null;
    const projectTarget=(key,target,collection=dragTargets)=>{
      if(!target)return;
      const p=target.project(camera);
      if(Math.abs(p.x)<1&&Math.abs(p.y)<1&&Math.abs(p.z)<1)
        collection[key]=[(p.x+1)/2,(1-p.y)/2];
    };
    const projectedHandle=handle;
    for(const [key,name,type,control,programKey,delta] of [['power','Power_Rocker','power'],['semi','Semi_Auto_Trigger','gesture'],
      ['mouse','Multi_Mouse','mouseDrag'],['manual','Manual_Z_Trigger','manualZ'],['mode','Key_MANUAL','manualMode'],['gross','Gross_Workholder','grossDrag'],['collar','Rotary_Collar_Grip','rotateDrag'],
      ...programmeKeys.map(([key,name,programKey,delta])=>[key,name,'programKey',null,programKey,delta]),
      ['toolLifter',null,'toolLifter'],['focusLeft',null,'opticsTurn','focusLeft'],['focusRight',null,'opticsTurn','focusRight'],
      ['zoomLeft',null,'opticsTurn','zoomLeft'],['zoomRight',null,'opticsTurn','zoomRight'],
      ['ocularLeft',null,'scopeView'],['ocularRight',null,'scopeView']]){
      if(handle!==projectedHandle||!operating)return null;
      const object=name?handle.group.getObjectByName(name):handle.rig.physicalControl(key);if(!object)continue;
      const box=new Box3().setFromObject(object),at=box.getCenter(new Vector3()),size=box.getSize(new Vector3());
      // A lateral dial's center ray may hit the knob but not its turning
      // plane at a useful radius. Prefer actual off-center surfaces.
      const offsets=type==='opticsTurn'?[.35,-.35,.49,-.49,0]:[0,-.35,.35,-.49,.49];
      outer:for(const x of offsets)for(const y of offsets)for(const z of [0,-.35,.35]){
        const p=at.clone().add(new Vector3(x*size.x,y*size.y,z*size.z));
        const ray=new Raycaster(eye,p.clone().sub(eye).normalize(),.035,2.3);
        // The opt-in projection must describe the same whole-workbench
        // nearest hit a real pointer would receive, including a carrier grip
        // or other routed tool ahead of the native instrument surface.
        // The shaped cap search can reject an unrelated local source hit
        // before the more expensive whole-scene nearest-hit calculation.
        // Every reported coordinate STILL passes the full existing resolver.
        const matches=action=>action?.type===type&&(!control||action.control===control)&&
          (type!=='scopeView'||action.surface===object.name)&&
          (type!=='programKey'||action.key===programKey&&action.delta===delta&&action.surface===object.name);
        if(handle!==projectedHandle||!operating)return null;
        if(type==='programKey'&&!matches(handle.pick(token,ray,occluders)))continue;
        if(handle!==projectedHandle||!operating)return null;
        const hit=select?select(ray):pick(ray,occluders);
        if(handle!==projectedHandle||!operating)return null;
        if(hit?.kind!=='native-control'||!matches(hit.action))continue;
        const ndc=p.project(camera);if(Math.abs(ndc.x)>=1||Math.abs(ndc.y)>=1)continue;
        if(type==='opticsTurn'&&pose?.accessoryReady&&!pose.readonly){
          const candidate={};
          projectTarget(key+'Plus4',handle.opticalDragTarget(ray,control,4),candidate);
          if(handle!==projectedHandle||!operating)return null;
          projectTarget(key+'Minus4',handle.opticalDragTarget(ray,control,-4),candidate);
          if(handle!==projectedHandle||!operating)return null;
          if(!Object.keys(candidate).length){
            // Retain evidence of a visible knob even where the current view
            // cannot project a useful angular drag. Continue sampling the
            // actual surface; a side approach may still be necessary.
            result[key]??=[(ndc.x+1)/2,(1-ndc.y)/2];
            continue;
          }
          Object.assign(opticalDragTargets,candidate);
        }
        result[key]=[(ndc.x+1)/2,(1-ndc.y)/2];
        worldRays[key]={origin:ray.ray.origin.toArray(),direction:ray.ray.direction.toArray(),surface:hit.action.surface??null};
        // Read-only actual physical drag destinations from the exact rig
        // plane. These are screen coordinates for a real pointer path,
        // never a command or a synthetic state change.
        if(setup&&key==='gross'){
          projectTarget('grossPlus5',handle.rig.grossDragTarget(ray,setup.grossOffset,[5000,0]));
          projectTarget('grossPlus15',handle.rig.grossDragTarget(ray,setup.grossOffset,[15000,0]));
          projectTarget('grossSweepProbe35x21',handle.rig.grossDragTarget(ray,setup.grossOffset,[35000,21000]));
          projectTarget('grossHome',handle.rig.grossDragTarget(ray,setup.grossOffset,setup.grossOffset.map(v=>-v)));
        }else if(setup&&key==='collar'){
          projectTarget('collarPlus35',handle.rig.rotateDragTarget(ray,setup.turnDeg,35));
          projectTarget('collarMinus35',handle.rig.rotateDragTarget(ray,setup.turnDeg,-35));
        }
        break outer;
      }
    }
    if(handle!==projectedHandle||!operating||!handle.poseWitness())return null;
    return {controls:result,dragTargets,opticalDragTargets,worldRays,sourceTagView:sourceTagView(camera,eye,occluders),
      custody:report(),pose,ready:!!handle.anchor.visible};
  }
  return {configure,leave,invalidateInstalledPlacement,setOperational,refresh,suspendNavigation,resumeNavigation,canSeatCarrier,canLiftCarrier,switchMode,pick,press,move,release,cancel,cancelUntracked,xrClaim,observeValidity,observeReferenceParked,beginReferenceModal,beginReferencePresentationFixture,observeReferenceModal,endReferenceModal,beginVirtualReferenceModal,virtualReferenceDesktopEdge,cancelVirtualReferenceDesktopPair,armVirtualReferenceXRNameplateDraw,virtualReferenceXREdge,cancelVirtualReferenceXRPair,virtualReferenceXRFreshPower,observeVirtualReferenceModal,endVirtualReferenceModal,referenceFrameSafety,referenceInputAllowed,externalReferenceDeactivate,protectsForeignReferenceOwner,occupied,inputHeld,setupFocusSource,preserveSetupFocus,occludes,panel,report,exportFile,projected,
    get referenceOpen(){return reference!==null;},get active(){return !!current;},get suspended(){return suspended;},get ready(){return !!handle&&handle.owner===token;},get holding(){return handle?.holding!==null&&handle?.holding!==undefined;},
    get mode(){return mode;},get notice(){return handle?.notice??notice;}};
}
