// Match the incoming article to one of the instrument's actual seats.
// Handoffs, purpose-built fixtures and original seats have separate custody.
import {getCleanroomModel,checkCleanroomFit,sampleCleanroomPose} from './cleanroom-models.js';
import {lines} from './probe-catalog.js';
import {receipt} from './probe-state.js';

// Names and local dimensions were checked in the digest-pinned full-detail
// instruments. Require every landmark in a single model. A separate prop or
// the legacy display animation can never stand in for a missing mechanism.
const receivers={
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
function saddle(step,id,part){
  if(part.allowMotion===false||part.sizeMm!=null||part.shape!=null||!slideKeys.includes(step.routeKey))return null;
  if(!['02-01','02-07','03-07'].includes(id))return null;
  // Bind to the catalog operation, even if a substituted step copies a name.
  if(!lines.some(line=>line.slug===step.routeKey&&line.branch===step.profileBranch&&
    line.steps[step.ordinal-1]?.station===id))return null;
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

export function nativeStep(step,station=step.station){
  const requestedId=step.equipmentId||null;
  const id=station||null,relay=id!==step.station;
  const model=getCleanroomModel(id),part=specimen(step),receiver=receivers[id];
  const fit=checkCleanroomFit(model,part),adapter=saddle(step,id,part);
  let kind='record',reason;
  if(relay)reason='Diverted from '+step.station+' · handoff only';
  else if(step.mode==='external'||!requestedId)reason=step.limit||'Outside handoff. No instrument is assigned.';
  else if(id!==requestedId||!model)reason='No matching equipment entry at this station.';
  else if(step.nonphysical||step.mode==='review')reason='Review only · no machine cycle';
  else if(step.nativeHold)reason=step.nativeHold;
  else if(receipt(step))reason=step.fit?.reason||'Handoff only · no machine cycle';
  else if(adapter||matches(id,receiver,model,fit,part)){
    kind='native';
    reason=receiver.title+' · '+(adapter?adapter.diameterMm+' mm slide adapter':part.sizeMm+' mm wafer');
  }else{
    kind='fixture';
    reason='Process the current part on the station fixture';
  }
  return {id,requestedId,relay,kind,reason,role:step.effect||step.kind,mode:step.mode,
    title:model?.title,sourceUrl:model?.sourceUrl,
    shape:part.shape==='wafer'?'round':fit.shape??part.shape,sizeMm:part.sizeMm,thicknessMm:part.thicknessMm,
    adapter:kind==='native'?adapter:null,hideNodes:kind==='native'?receiver.hide:[]};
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

export function nativePose(step,t,station=step.station,root){
  const info=nativeStep(step,station);
  if(info.kind!=='native')return null;
  const live=seat(root,station),receiver=receivers[station];
  t=Number.isFinite(t)?Math.min(1,Math.max(0,t)):0;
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
    return dryPose(info,t,[x,y+.06*(1-ease(t/.42))+.006*(1-ease((t-.74)/.26)),z+.29*(1-ease((t-.2)/.55))],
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
