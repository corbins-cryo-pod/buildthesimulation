// Resolve the device actually visited, independently of the process label.
// A station can host its own controls without accepting this particular part.
import {getCleanroomModel,checkCleanroomFit,sampleCleanroomPose} from './cleanroom-models.js';
import {lines} from './probe-catalog.js';

// Inspection cues only, never additional specimen seats. These are named glTF
// nodes and measured rest landmarks in the installed, digest-pinned exhibits
// (instrument-packages.json), relative to each loaded scene root in metres.
// A sealed cabinet can have a visual cue without any specimen custody.
const cues={
  '01-01':['RUN_CHECK','Mask connectivity check',[.229,.771,.272]],
  '01-05':['RUN_KEY','Synthetic event analysis',[.12,.956,.181]],
  '02-01':['drawer_handle','Alignment drawer',[0,1.023,.382]],
  '02-03':['amber_glazing','Loading window',[0,1.185,-.536]],
  '02-06':['Reticle-stage','Reticle stage',[.14,1.49,-.07]],
  '02-07':['latch_handle','Spin bowl latch',[-.09,1.099,-.553]],
  '02-12':['right_fine_focus','Fine focus',[.106,1.016,-.725]],
  '03-01':['display_cover_1','Witness display cover',[.34,1.072,-.07]],
  '03-02':['Hoist_latch_lever','Hoist latch',[-.405,1.118,-.126]],
  '03-03':['Upper_recessed_pull','Dry chamber door',[-.072,1.224,.436]],
  '03-07':['Raised_main_blue_shell','Dry head',[.034,1.3285,.059]],
  '03-08':['Lid_grip_lift_target_79','Lift-off lid',[.066,1.279,-.037]],
  '03-12':['Fixed_view_window_outer_gasket','Sealed window',[-.055,.138,.117]],
  '04-01':['Upper_photographic_rectangular_hood','Hood',[.042,1.339,.085]],
  '04-02':['Sealed_smoked_load_lock_cover_window','Outer cover',[-.615,1.159,.07]],
  '04-03':['Nonoperational_outer_lid_handhold','Outer cover',[0,1.148,.83]],
  '04-06':['Sash_closed_pull_silhouette_565','Fixed sash',[.565,.947,.428]],
  '04-07':['Closed_sloped_cover_handle','Sealed cover',[-.085,.972863,.496106]],
  '04-08':['Locked_sloped_front_deck_and_two_dormant_windows','Fixed deck',[0,.974,.437]],
  '04-09':['Opaque_dark_guard_pane_-255','Closed guard',[-.255,1.275,.5728]],
  '05-01':['sample_action','Coupon control',[.215,1.013,-.573]],
  '05-02':['GTK_TiltKnob_Front','Stage tilt',[-.017493,1.121,-.667]],
  '05-07':['rollout_handle','Rollout chuck handle',[-.106,1.002,-.4465]],
  '06-07':['Documented_nominal_casing','Inactive enclosure',[0,.0315,0]],
  '08-02':['tool_lifter_grip','Tool lifter',[.069,1.12738,-.674952]],
  '08-04':['PIVOT_ARM_CONTROL','Placement arm',[-.041,1.168,-.852]],
  '08-10':['Pedal_raised_rubber_ridge','Disconnected pedal',[-.134,.947,-.442]],
  '09-01':['port_WE','Dummy cell terminal',[.03,1.055,-.425]],
  '09-02':['Shield_pull_handle','Shield handle',[.225,1.26834,-.76922]],
  '09-03':['jack_force_hi','Force lead terminal',[.064333,1.076,-.412106]],
  '09-12':['lift_handle','Fixture lift handle',[-.06,1.21,-.609]],
  '10-13':['Shank_front','Reference shank',[0,.938012,-.531]],
  '12-01':['V12_ZoomWheel','Zoom wheel',[.146,1.161,-.87]],
  '16-09':['OEM_180mm_square_ceramic_exterior','Plate exterior',[0,.092,-.028]],
  '16-11':['HIT_grip','Custody bridge grip',[0,.183,.02]],
  '16-13':['Socket_hollow_exterior_SINK','BNC jack',[.058,.0422,-.008]]
};

// Only these revised instruments have a verified moving receiver. The old
// register also offered an etcher load lock. The installed Cobra is a closed
// exhibit with an empty outer cover and a completely independent alignment jig.
const receivers={
  '02-01':{node:'wafer',required:['transport'],hide:['wafer','wafer_mark_h-20','wafer_mark_v-20','wafer_mark_h20','wafer_mark_v20']},
  '02-07':{node:'wafer',required:['rotor','lid_pivot'],hide:['wafer','wafer_orientation_mark','resist_film_visual']},
  '03-03':{node:'Dry_witness_face',required:['Dry_holder_carriage','Dry_door_pivot'],hide:['Dry_witness_face']}
};
const limits={
  '03-07':'Only the head and a separate dry slide move. No wafer transfer to this platen.',
  '04-01':'The hood and separate caliper can move. The platen is fixed.',
  '04-02':'Only the outer cover opens. The detached height gauge has no wafer seat.',
  '04-03':'The empty outer cover opens. The cabinet has no movable carrier for this wafer.',
  '05-07':'The two probe tips contact a built-in demonstration resistor with its own pad map.',
  '08-02':'The workholder uses a separate two-pad layout. Its pad locations do not register this board.'
};

function specimen(step){
  // Always pass an explicit object. Omitting the part would select the
  // instrument's example wafer, silently replacing the user's device.
  const shape=step.workpieceShape,sizeMm=step.sizeMm;
  let thicknessMm=step.thicknessMm??step.surfaceFeatures?.thicknessMm;
  if(shape==='wafer'&&thicknessMm==null){
    const stock=lines.find(l=>l.slug===step.routeKey&&l.branch===step.profileBranch)?.steps[0];
    if(stock?.sizeMm===sizeMm)thicknessMm=stock?.surfaceFeatures?.thicknessMm;
    // Same display defaults as cleanroom-workpiece-3d for dry wafers.
    thicknessMm??=sizeMm<=105?.525:sizeMm<=160?.675:sizeMm<=210?.725:.775;
  }
  return {shape,sizeMm,thicknessMm,allowMotion:step.allowModelMotion};
}

export function nativeStep(step,station=step.station){
  const requestedId=step.equipmentId||null;
  const id=station||null;
  const model=getCleanroomModel(id);
  const fit=checkCleanroomFit(model,specimen(step));
  const relay=id!==step.station,receiver=receivers[id];
  let kind='record',reason;
  if(relay)reason='Route diverted from '+step.station+'. The substitute desk can record this stop only.';
  else if(step.mode==='external'||!requestedId)reason=step.limit||'Outside handoff. No instrument is assigned.';
  else if(id!==requestedId||!model)reason='No matching equipment entry at this station.';
  else if(step.nonphysical)reason='Record review only. There is no part to load.';
  else if(step.mode==='review'||step.nativeHold||step.allowModelMotion===false||
      !receiver||model.handling!=='native-landmarks'||fit.status!=='match'){
    kind='staged';
    if(step.nativeHold)reason=step.nativeHold;
    else if(step.mode==='review')reason='Review at the original station. The part stays on its carrier.';
    else if(model.handling==='detached-witness'&&fit.status==='match')reason=model.limit;
    else reason=limits[id]||fit.reason;
  }else if(id==='03-03'&&(fit.sizeMm<20||fit.sizeMm>112||fit.thicknessMm<.2||fit.thicknessMm>4)){
    // The installed PVD holder's actual dry exercise has a 112 × 4 mm
    // pocket. The earlier display allowed discs up to 203.2 mm.
    kind='staged';
    reason='Outside the dry holder range of 20–112 mm diameter and 0.2–4 mm thickness.';
  }else{
    kind='native';
    reason='Dry fixture motion only. This does not establish physical process compatibility.';
  }
  const [targetNode,targetLabel,target]=kind==='staged'&&cues[id]||[];
  return {id,requestedId,relay,kind,reason,role:step.effect||step.kind,mode:step.mode,
    targetNode,targetLabel,target:target?.slice(),
    title:model?.title,sourceUrl:model?.sourceUrl,
    shape:fit.shape??step.workpieceShape,sizeMm:fit.sizeMm??step.sizeMm,thicknessMm:fit.thicknessMm,
    hideNodes:kind==='native'?receiver.hide:[]};
}

// Several exhibits load a separate teaching prop before the instrument.
// Never assume which root loaded first or accept a partial mechanism.
export function nativeModel(step,models,station=step.station){
  const info=nativeStep(step,station);
  const names=info.kind==='native'?[...info.hideNodes,...receivers[info.id].required]:[info.targetNode];
  if(!names[0])return null;
  return models?.find(root=>names.every(name=>root.getObjectByName(name)))??null;
}

// Use the mesh centre when the mesh origin is a hinge or an export origin.
// Group controls use their own reference point. A missing cue never authorizes
// targeting the geometric centre of a neighbouring model.
export function nativeTarget(info,root){
  if(!info.targetNode)return;
  const node=root?.getObjectByName(info.targetNode);
  if(!node?.matrixWorld)return info.target;
  node.updateWorldMatrix(true,false);
  const p=node.position.clone().set(0,0,0);
  node.geometry?.boundingBox?.getCenter(p);
  return root.worldToLocal(p.applyMatrix4(node.matrixWorld)).toArray();
}

// Read the real mechanism after its own controller has moved it. Retain
// nested glTF scales (the spin bowl is in millimetres) and remove only
// the scene root, which the host applies once when entering room space.
function seat(root,id){
  const node=root?.getObjectByName(receivers[id].node);
  if(!node?.matrixWorld)return null;
  node.updateWorldMatrix(true,false);
  const m=root.matrixWorld.clone().invert().multiply(node.matrixWorld).elements;
  return {position:m.slice(12,15),yaw:Math.atan2(m[8],m[10])};
}

const ease=t=>t*t*(3-2*t);
// The native controller opens the mechanism before insertion and withdraws
// it before removal. Keep its actuators live and replace only its dummy part.
export function nativePose(step,t,station=step.station,root){
  const info=nativeStep(step,station);
  if(info.kind!=='native')return null;
  const live=seat(root,station);
  t=Number.isFinite(t)?Math.min(1,Math.max(0,t)):0;
  if(station==='03-03'){
    // Face down against the underside of the withdrawn dry cassette.
    const [x,y,z]=live?.position??[-.31,1.32-info.thicknessMm/2000,.646];
    const forward=ease(Math.min(t/.6,1)),lift=ease(Math.max(0,(t-.6)/.4));
    return {status:'match',fit:checkCleanroomFit(station,specimen(step)),progress:t,
      position:[x,y-.074*(1-lift),z+.16*(1-forward)],
      rotation:[Math.PI,live?-live.yaw:0,0],visible:true,seated:t===1,nodeOps:[],
      phase:t<.6?'Approach beneath the dry holder':t<1?'Lift to the pocket':'On the dry holder'};
  }
  const part=specimen(step);
  const pose=sampleCleanroomPose(station,t,part);
  if(!live)return pose;
  // Anchor the authored approach to the actual drawer or chuck. Once
  // seated, follow the controller's slide, alignment and spin exactly.
  const seatedAt=station==='02-01'?.62:.72;
  const datum=sampleCleanroomPose(station,seatedAt,part);
  const position=live.position.map((v,i)=>v+(t>=seatedAt?0:pose.position[i]-datum.position[i]));
  return {...pose,position,rotation:[0,live.yaw,0],nodeOps:[]};
}
