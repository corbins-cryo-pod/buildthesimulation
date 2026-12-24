// Match the incoming article to one of the instrument's actual seats.
// Handoffs, purpose-built fixtures and original seats have separate custody.
import {getCleanroomModel,checkCleanroomFit,sampleCleanroomPose} from './cleanroom-models.js';
import {lines} from './probe-catalog.js';
import {receipt} from './probe-state.js';
import {channelMapping64D} from './cleanroom-64d-artwork.js';

// Names and local dimensions were checked in the digest-pinned full-detail
// instruments. Require every landmark in a single model. A separate prop or
// the legacy display animation can never stand in for a missing mechanism.
import {receiversIX,registeredSeat,receiverPose} from './probe-receivers.js';
const receivers={
  ...receiversIX,
  '12-01':{node:'V12_TeachingCoupon',required:['V12_ObjectPlate120','V12_ObjectStage','V12_FocusCarriage','V12_PlanApoFrontGlass'],
    hide:['V12_TeachingCoupon'],title:'Stereo stage · 120 mm plate'},
  '08-02':{node:'holder_gold_plane',required:['fine_table_xy','gross_workholder_slide','bond_head_pivot','wedge_inert_foot'],
    hide:['coupon_frame','workplate_insert'],title:'K&S dry XY workholder'},
  '02-01':{node:'wafer',required:['transport'],hide:['wafer','wafer_mark_h-20','wafer_mark_v-20','wafer_mark_h20','wafer_mark_v20'],
    title:'Mask aligner drawer'},
  '02-07':{node:'wafer',required:['rotor','lid_pivot'],hide:['wafer','wafer_orientation_mark','resist_film_visual'],
    title:'Vacuum spin chuck'},
  '03-03':{node:'Dry_witness_face',required:['Dry_holder_carriage','Dry_door_pivot'],hide:['Dry_witness_face'],
    title:'Inverted holder'},
  '03-02':{node:'Holder_plate_224mm',required:['Holder_carriage','Holder_recess_lip','Hoist_lift'],hide:['Inspection_witness'],
    title:'Lift-out holder',diameter:76.2,top:.005,centre:[-.115,.957,.173]},
  '03-07':{node:'Stationary_platen_center_datum',required:['Stationary_photo_platen_240mm_proxy','Dry_head_vertical_pivot_Y','Opaque_lifting_head_underface'],hide:[],
    title:'Raised-head platen',diameter:150,top:.0007,centre:[.034,1.1965,.059]}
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

// Small strips and die slides use a keyed circular saddle. These are the
// measured *rendered* envelopes of the specific route articles. Do not
// generalise from a missing substrate size to a default production wafer.
// Both sides of the operation fit inside the stated envelope. The largest
// diagonal is 87 mm on the spin insert, leaving over 7 mm radial clearance.
const slideKeys=['self-closing-cuff-foundry','time-4h-foundry',
  'rolled-microchannels-foundry','retinal-photovoltaic-foundry'];
function cataloguePart(step,id){
  const original=lines.find(line=>line.slug===step.routeKey&&line.branch===step.profileBranch)?.steps[step.ordinal-1];
  return original?.station===id&&['equipmentId','workpieceShape','sizeMm','profileStage','operation','effect','mode']
    .every(key=>original[key]===step[key]);
}

function saddle(step,id,part){
  if(id==='02-01'&&step.fit?.status==='adapted'&&part.allowMotion!==false&&cataloguePart(step,id)&&
      ((part.sizeMm===101.6&&part.thicknessMm===.38)||(part.sizeMm===76.2&&part.thicknessMm===.525))){
    return {diameterMm:150,thicknessMm:2.2,baseY:-.0003375,waferMm:part.sizeMm};
  }
  if(part.allowMotion===false||part.sizeMm!=null||part.shape!=null||!slideKeys.includes(step.routeKey))return null;
  if(!['02-01','02-07','03-07'].includes(id))return null;
  // Bind to the catalog operation, even if a substituted step copies a name.
  if(!cataloguePart(step,id))return null;
  const diameterMm=id==='02-07'?101.6:150;
  return {diameterMm,thicknessMm:2.2,baseY:id==='02-07'?-.0005:id==='02-01'?-.0003375:0};
}

// The older presentation may have no seating path, or a different model.
// A measured seat is specific to the matching article and determines only
// visible placement, never physical process compatibility or calibration.
function matches(id,seat,model,fit,part){
  if(!seat||part.allowMotion===false||part.shape!=='wafer')return false;
  if(!Number.isFinite(part.thicknessMm)||part.thicknessMm<=0)return false;
  if(seat.diameter)return part.sizeMm===seat.diameter&&part.thicknessMm<=1;
  if(model.handling!=='native-landmarks'||fit.status!=='match')return false;
  if(id==='03-03')return part.sizeMm>=20&&part.sizeMm<=112&&part.thicknessMm>=.2&&part.thicknessMm<=4;
  return part.thicknessMm<=1;
}

// Only these routed articles use the 62 × 38 mm indexed slide on both
// sides of a step. Review-only stops, substitute parts and the 101.6 mm
// ECoG handoff never inherit the placement from the name of the tool.
function slideSeat(step,id,part){
  if(!['12-01','08-02'].includes(id)||part.allowMotion===false||part.sizeMm!=null||
      part.thicknessMm!=null||!cataloguePart(step,id))return false;
  if(id==='08-02')return step.routeKey==='masmanidis-64d-foundry'&&step.ordinal===14&&part.shape==='assembly';
  return !part.shape&&['stentrode-foundry','time-4h-foundry','rolled-microchannels-foundry'].includes(step.routeKey);
}

// The bonder captures the two ends of one selected path. The second end
// is the same illustrative board finger drawn in probe-solids. Pin identity
// comes from the artwork rather than the finger's apparent location.
export function bondPair(channel,face){
  const pair=channelMapping64D(channel,face);
  if(!pair)return null;
  const [x,z]=pair.bondUm,side=x>0?-1:1;
  return {channel,face,connectorPin:pair.connectorPin,amplifierZero:pair.amplifierZero,
    dieUm:[z,-x],boardUm:[z,side*1170],spanUm:1170-Math.abs(x),yaw:side*Math.PI/2};
}

export function nativeStep(step,station=step.station){
  const requestedId=step.equipmentId||null;
  const id=station||null,relay=id!==step.station;
  const model=getCleanroomModel(id),part=specimen(step),receiver=receivers[id];
  const fit=checkCleanroomFit(model,part),adapter=saddle(step,id,part);
  const line=receiversIX[id]&&lines.find(l=>l.slug===step.routeKey&&l.branch===step.profileBranch);
  const source=line?.steps?.[step.ordinal-1];
  const registration=source&&cataloguePart(step,id)&&
    ['allowModelMotion','outgoingShape','thicknessMm','nativeHold'].every(k=>source[k]===step[k])&&
    source.surfaceFeatures===step.surfaceFeatures&&registeredSeat(id,line,step);
  let kind='record',reason;
  if(relay)reason='Diverted from '+step.station+' · handoff only';
  else if(step.mode==='external'||!requestedId)reason=step.limit||'Outside handoff. No instrument is assigned.';
  else if(id!==requestedId||!model)reason='No matching equipment entry at this station.';
  else if(step.nonphysical||step.mode==='review')reason='Review only · no machine cycle';
  else if(step.nativeHold)reason=step.nativeHold;
  else if(receipt(step))reason=step.fit?.reason||'Handoff only · no machine cycle';
  else if(step.fit?.status==='adapted'&&!adapter)reason='Wafer does not match the registered locating plate.';
  else if(registration){
    kind='native';reason=registration.support+(id==='03-01'?' · 100 mm insert':'');
  }else if(slideSeat(step,id,part)){
    kind='native';reason=receiver.title+(id==='08-02'?' · 64D pair registration':' · indexed slide');
  }else if(adapter||matches(id,receiver,model,fit,part)){
    kind='native';
    reason=receiver.title+' · '+(adapter?.waferMm?step.fit.reason:
      adapter?adapter.diameterMm+' mm slide adapter':part.sizeMm+' mm wafer');
  }else{
    kind='fixture';
    reason='Process the current part on the station fixture';
  }
  const slide=kind==='native'&&['08-02','12-01'].includes(id);
  return {id,requestedId,relay,kind,reason,role:step.effect||step.kind,mode:step.mode,
    title:model?.title,sourceUrl:model?.sourceUrl,
    ...(slide?{slide:{widthMm:62,depthMm:38,maxHeightMm:5.6}}:{}),
    shape:slide?'slide':part.shape==='wafer'?'round':fit.shape??part.shape,sizeMm:part.sizeMm,thicknessMm:part.thicknessMm,
    ...(kind==='native'&&registration?{seat:registration}:{}),
    adapter:kind!=='native'?null:registration&&id==='03-01'?{diameterMm:100,thicknessMm:2,baseY:0}:adapter,
    hideNodes:kind==='native'?receiver.hide:[]};
}

export function nativeModel(step,models,station=step.station){
  const info=nativeStep(step,station);
  if(info.kind!=='native')return null;
  const {node,required,hide}=receivers[info.id];
  return models?.find(root=>[node,...required,...hide].every(name=>root.getObjectByName(name)))??null;
}

// Read the mechanism after its own controller has moved it. Retain nested
// scales and strip only the root. The host applies it once in room space.
function seat(root,id){
  const node=root?.getObjectByName(receivers[id].node);
  if(!node?.matrixWorld)return null;
  node.updateWorldMatrix(true,false);
  const m=root.matrixWorld.clone().invert().multiply(node.matrixWorld).elements;
  return {position:m.slice(12,15),yaw:Math.atan2(m[8],m[10])};
}

function ease(t){
  const x=Math.max(0,Math.min(1,t));
  return x*x*(3-2*x);
}
function dryPose(info,t,position,rotation,phase,nodeOps=[]){
  const {adapter,reason}=info;
  const {shape,sizeMm,thicknessMm}=adapter?{shape:'round',sizeMm:adapter.diameterMm,thicknessMm:adapter.thicknessMm}:info;
  return {status:'match',fit:{status:'match',shape,sizeMm,thicknessMm,reason,defaultWitness:false},
    progress:t,position,rotation,visible:true,seated:t===1,nodeOps,phase};
}

export function nativePose(step,t,station=step.station,root,placement){
  const info=nativeStep(step,station);
  if(info.kind!=='native')return null;
  const live=seat(root,station),receiver=receivers[station];
  t=Number.isFinite(t)?Math.min(1,Math.max(0,t)):0;
  if(info.seat){
    const {position,rotation,phase,nodeOps}=receiverPose(info,t,live,root,placement);
    return dryPose(info,t,position,rotation,phase,nodeOps);
  }
  if(station==='12-01'){
    // The teaching coupon follows the XY controls. Its origin is 8 mm
    // above the plate face. Replace only its visible geometry. The lens
    // bottom is at least 65 mm above the plate throughout focus travel.
    const [x,y,z]=live?.position??[0,.073,.018];
    return dryPose(info,t,[x,y-.008+.024*(1-ease((t-.72)/.28)),z+.165*(1-ease(t/.72))],
      [0,live?.yaw||0,0],t<.72?'Enter below objective':t<1?'Lower to plate':receiver.title);
  }
  if(station==='08-02'){
    // The removable 93 mm insert is off. The recessed slide on the gold
    // holder puts the pad at 155 mm, 60 µm below the lowered reference.
    // Index the board about the midpoint of the chosen die/board pair.
    const [x,y,z]=live?.position??[0,.150,.164],turn=live?.yaw||0;
    const {pair,origin}=placement||{};
    const yaw=turn+(pair?.yaw||0);
    const u=pair&&origin?origin.x+pair.dieUm[0]*1e-6:0;
    const v=pair&&origin?origin.z+(pair.dieUm[1]+pair.boardUm[1])*5e-7:0;
    return dryPose(info,t,[x-u*Math.cos(yaw)-v*Math.sin(yaw),
      y+.002+.0025*(1-ease((t-.8)/.2)),z+u*Math.sin(yaw)-v*Math.cos(yaw)+.222*(1-ease(t/.8))],
      [0,yaw,0],t<.8?'Approach below lifted wedge':t<1?'Seat slide on workholder':receiver.title);
  }
  if(receiver.diameter){
    // Approach through the open front. Slide above the rim before lowering.
    // 03-02 follows the 224 mm lift-out holder's axis, independent of the
    // 100 mm exercise disc's offset. 03-07 uses the revised 177 mm platen
    // centre under its raised head, not the detached slide alongside it.
    const [x,y,z]=live?.position??receiver.centre;
    const forward=ease(t/.63),lower=ease((t-.63)/.37);
    const approach=station==='03-07'?.43:.19;
    const rise=info.adapter?0:info.thicknessMm/2000;
    return dryPose(info,t,[x,y+receiver.top+rise+.071*(1-lower),z+approach*(1-forward)],
      [0,live?.yaw||0,0],t<.63?'Clear the rim':t<1?'Lower onto the support':receiver.title);
  }
  if(station==='03-03'){
    // Face down against the underside of the withdrawn dry cassette.
    const [x,y,z]=live?.position??[-.31,1.32-info.thicknessMm/2000,.646];
    const forward=ease(t/.6),lift=ease((t-.6)/.4);
    return dryPose(info,t,[x,y-.074*(1-lift),z+.16*(1-forward)],
      [Math.PI,live?-live.yaw:0,0],t<.6?'Approach beneath the dry holder':t<1?'Lift to the pocket':'On the dry holder');
  }
  if(station==='02-01'){
    // On the extended drawer the mask starts only 14 mm above the wafer.
    // Raise the front shield for transfer and finish lowering BEFORE passing
    // beneath the mask lip. Operations affect only the host's live mirror.
    const [x,y,z]=live?.position??[0,1.0838,.27];
    const guard=root?.getObjectByName('guard'),nodeOps=[];
    const opening=ease(t/.2)*ease((1-t)/.25);
    if(guard&&opening){
      const position=guard.position.toArray();position[1]+=.126*opening;
      nodeOps.push({name:'guard',position});
    }
    // The standalone controller raises a 675 µm example during exposure.
    // Limit the mirrored stage's lift to clear the *actual* adapter, stops
    // and relief below the pinned mask underside (1.10085 m). The controller
    // retains its own travel. Move the workpiece and chuck together.
    const stage=root?.getObjectByName('stage_pose');
    const top=info.adapter?info.adapter.baseY+.0022+Math.max(.001,
      placement?.height??(info.adapter.waferMm?info.thicknessMm/1000:.00414)):info.thicknessMm/2000;
    const lower=stage?Math.max(0,y+top+.00015-1.10085):0;
    if(lower){
      const position=stage.position.toArray();position[1]-=lower;
      nodeOps.push({name:'stage_pose',position});
    }
    return dryPose(info,t,[x,y-lower+.06*(1-ease(t/.42))+.006*(1-ease((t-.74)/.26)),z+.29*(1-ease((t-.2)/.55))],
      [0,live?.yaw||0,0],t<.2?'Raise the guard':t<.75?'Approach under the mask':t<1?'Seat the wafer':'On the drawer',nodeOps);
  }
  // The spinning chuck has a moving local origin in a millimetre-scale bowl.
  const part=info.adapter?{shape:'wafer',sizeMm:info.adapter.diameterMm,thicknessMm:info.adapter.thicknessMm}:specimen(step);
  const pose=sampleCleanroomPose(station,t,part);
  if(!live)return pose;
  const datum=sampleCleanroomPose(station,.72,part);
  const position=live.position.map((v,i)=>v+(t>=.72?0:pose.position[i]-datum.position[i]));
  return {...pose,position,rotation:[0,live.yaw,0],nodeOps:[]};
}
