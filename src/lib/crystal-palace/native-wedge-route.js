// Scene-owned coordinator for one 08-02 station. The workbench owns the
// Phase III carrier; this coordinator owns only the instrument session.
import {Box3,Raycaster,Vector3} from 'three';
import {isNativeWedgeMount} from './assembly/wedge-native-layout.js';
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
  let selectionKey='',choice={pad:-1,terminal:-1};
  const say=message=>{notice=message;announce(message);};
  const carrierSeated=()=>{const bench=context?.bench?.();return bench?.locations?.pkg===ID&&!context?.held?.().includes('pkg');};
  function selection(){
    const p=context?.bench?.()?.assembly,key=p?.serial+':'+p?.rev;
    if(key!==selectionKey){selectionKey=key;choice={pad:-1,terminal:-1};}
    return {...choice,held:context?.held?.()??[]};
  }
  function clearMount(){
    const old=token;token=null;handle=null;operating=false;seq++;
    if(old!==null)getDetail()?.releaseNative(ID,old);
  }
  function invalidateInstalledPlacement(){
    if(current?.placementMode!=='installed-owner')return false;
    clearMount();cover(ID,true);say('Installed owner placement changed; input parked. Await settled clearance.');return true;
  }
  function leave(){
    if(!current&&token===null)return;
    clearMount();current=null;context=null;mode=null;suspended=false;cover(ID,false);
  }
  async function open(next){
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
    if(!value&&(operating||handle?.holding!=null||handle?.cycleOwner!=null))
      handle?.cancel(null,'Leaving native controls; unfinished cycle canceled.');
    operating=!!value&&!suspended;
  }
  function refresh(){
    // This is called after the actual route/overlay/input eligibility and
    // LOD visibility have been resolved, not in the streaming update loop.
    // A hidden/away Manual Z demand cannot auto-contact for one more frame.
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
    if(!current||suspended)return;
    suspended=true;clearMount();cover(ID,true);
    say('08-02 editor released for page navigation. Restore acquires the current station state.');
  }
  function resumeNavigation(){
    if(!suspended||!current)return;
    suspended=false;
    void open(carrierSeated()?'phase-dry':mode??'coupon');
  }
  function canSeatCarrier(){
    if(!context||!handle||!operating)return denied('Visit the metric 08-02 stop and wait for its holder before seating.');
    if(handle.readonly)return denied('The metric editor is read-only. Park the other editor or use dry inspection only.');
    if(handle.holding!==null||handle.cycleOwner!==null)return denied('Park the active wedge input first.');
    if(mode==='coupon'&&handle.report()?.setup?.mounted)return denied('Remove the independent inert coupon before seating the Phase III carrier.');
    if(!handle.poseWitness()?.neutralHolder)
      return denied('Park the gross/fine holder at its neutral settled dry registration, or switch to the actual carrier dry mode before seating.');
    return {ok:true,message:'Dry carrier holder'};
  }
  function canLiftCarrier(){
    if(!context||!handle||!operating||handle.readonly)return denied('The metric holder needs its active editor before lifting the carrier.');
    if(handle.holding!==null||handle.cycleOwner!==null)return denied('Park the active wedge input first.');
    return {ok:true,message:'Carrier may be lifted'};
  }
  function switchMode(next){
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
  function pick(ray,occluders=[]){
    if(!operating||!handle||!ray)return null;
    const hit=surface(ray);
    if(!hit||hit.distance>2.3||blocked?.(ray.ray.origin,ray.ray.direction,hit.distance))return null;
    const clipped=new Raycaster(ray.ray.origin.clone(),ray.ray.direction.clone(),ray.near,Math.max(0,hit.distance-.003));
    if(blocksInstrument?.(clipped,ID))return null;
    const action=handle.pick(token,ray,occluders);
    if(!action)return null;
    return {...hit,kind:'native-control',label:ID+' · '+action.surface,action};
  }
  function occludes(ray,distance){
    if(!handle?.anchor.visible)return false;
    const hit=surface(ray);return !!hit&&hit.distance<distance-.004;
  }
  function press(key,ray,occluders){
    return !!pick(ray,occluders)&&handle.press(token,key,ray,occluders);
  }
  function move(key,ray){return !!handle?.move(token,key,ray);}
  function release(key,lost=false){return !!handle?.release(token,key,{lost});}
  function cancel(key=null){return !!handle?.cancel(key);}
  function cancelUntracked(keys){
    const owner=handle?.holding??handle?.cycleOwner;
    if(owner!=null&&!keys.has(owner))handle.cancel(owner,'Tracked input no longer present. No additional bond committed.');
  }
  // Native source tokens may outlive a queued XR edge. Bind acquisition
  // to the exact currently mounted station claim, not a surface name or
  // controller slot. The actual installed frame preflight can retire it.
  function xrClaim(requireOperational=false){
    const bound=handle,claim=token;
    if(!bound||claim===null||bound.owner!==claim||
       requireOperational&&(!operating||!bound.anchor.visible))return null;
    if(!bound.poseWitness()||handle!==bound||token!==claim||bound.owner!==claim)return null;
    return claim;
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
  function setup(action){const result=handle?.action(token,action);if(!result)return denied('08-02 is loading.');return result;}
  function panel(task){
    const controls=[];
    function button(key,label,run){controls.push({key,label,dial:false,run});}
    function opticalDial(key,label,field){
      controls.push({key,label,dial:true,run(dir){
        const value=handle?.accessories()?.settings?.[field];
        if(Number.isInteger(value))setup({type:'scopeSet',field,value:value+(dir===-1?-1:1)});
      }});
    }
    const report=handle?.report();
    if(!handle)return {id:ID,task:task+' · loading metric holder',controls,screens:[]};
    if(report?.recoveryBlocked)return {id:ID,task:task+' · retained raw save; inspection and export only',controls,screens:[]};
    if(mode==='coupon'){
      button('wedge-seat',report?.setup?.mounted?'Remove inert coupon':'Seat inert coupon',()=>setup({type:'mount'}));
      button('wedge-aim-a','Align first coupon pad',()=>setup({type:'aim',index:0}));
      button('wedge-aim-b','Align second coupon pad',()=>setup({type:'aim',index:1}));
      button('wedge-rotate','Rotate coupon to 90°',()=>setup({type:'rotate',value:90}));
      button('wedge-gross-home','Home coarse holder (if clear)',()=>{
        const offset=handle?.report()?.setup?.grossOffset;
        if(Array.isArray(offset)&&offset.some(v=>v!==0))setup({type:'grossJog',step:offset.map(v=>-v)});
      });
      button('wedge-trial','Evaluate virtual clearance',()=>setup({type:'trial'}));
      button('wedge-cancel','Cancel unfinished operation',()=>{cancel();});
      button('wedge-dry','Inspect actual carrier (dry only)',()=>switchMode('phase-dry'));
      // Identical typed keys and actual cap animation. ENTER must still
      // confirm a visible SAVE/LOAD prompt through the instrument store.
      if(!handle.readonly)for(const [key,,name,delta,label] of programmeKeys)
        button('wedge-program-'+key,'Program · '+label,()=>setup({type:'programKey',key:name,...(delta===undefined?{}:{delta})}));
    }else if(!carrierSeated())button('wedge-coupon','Independent inert coupon',()=>switchMode('coupon'));
    else {
      selection();
      for(let i=0;i<4;i++){
        button('wedge-pad-'+i,'Select modeled die P'+(i+1),()=>{choice.pad=i;say('Selected die P'+(i+1));});
        button('wedge-terminal-'+i,'Select package N'+(i+1),()=>{choice.terminal=i;say('Selected terminal N'+(i+1));});
      }
    }
    // The same actual source controls service both the independent coupon
    // and the local-only dry inspection. No substitute camera/image exists.
    button('wedge-lifter','Toggle manual Tool Lifter (parked)',()=>setup({type:'toolLifter'}));
    opticalDial('wedge-focus','Common focus (virtual tick)','focusTick');
    opticalDial('wedge-zoom','Optical field zoom (virtual tick)','zoomTick');
    button('wedge-scope-lock','Toggle microscope pivot lock',()=>setup({type:'scopeLock'}));
    opticalDial('wedge-scope-pitch','Microscope pitch (virtual degree)','pitchDeg');
    opticalDial('wedge-scope-yaw','Microscope yaw (virtual degree)','yawDeg');
    button('wedge-illumination','Toggle virtual area light',()=>setup({type:'areaLight'}));
    button('wedge-scope-inspect','Inspect objective geometry (no optical image)',()=>setup({type:'scopeView'}));
    return {id:ID,task:task+' · '+fmt(mode)+(current?.placementMode==='installed-owner'?' · installed owner '+current.operator.tableId:' · explicit temporary metric visit'),controls,screens:[]};
  }
  function report(){
    if(!handle||!current)return null;
    if(current.placementMode==='installed-owner'&&(!handle.poseWitness()||!handle))return null;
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
  function exportFile(kind='custody'){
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
  return {configure,leave,invalidateInstalledPlacement,setOperational,refresh,suspendNavigation,resumeNavigation,canSeatCarrier,canLiftCarrier,switchMode,pick,press,move,release,cancel,cancelUntracked,xrClaim,occupied,inputHeld,setupFocusSource,preserveSetupFocus,occludes,panel,report,exportFile,projected,
    get active(){return !!current;},get suspended(){return suspended;},get ready(){return !!handle&&handle.owner===token;},get holding(){return handle?.holding!==null&&handle?.holding!==undefined;},
    get mode(){return mode;},get notice(){return handle?.notice??notice;}};
}
