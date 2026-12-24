// Metric landmarks in the pinned, controller-driven GLBs. These are dry
// display envelopes. Neither a good fit nor a successful panel exercise
// qualifies a fabrication process. All distances in this table are mm.
export const receiversIX={
  '03-01':{
    title:'BJD · pocket 1',node:'recess_1',required:['carrier','display_cover','recess_6','tray_datum'],
    hide:['witness'],centre:[.565,.946,.271],top:2.5,limit:[100,100,5],
    detail:'The 100 mm insert follows pocket 1 on the six-place carrier. Its rim has 2 mm radial clearance in the 104 mm seat. The panel checks the insert. The route models the film.'},
  '03-08':{
    title:'Labcoter · upper tier',node:'Stationary_empty_fixture_tier_1141',
    required:['Removable_empty_lid_pivot_Y','Lid_underside_spun_flange','Static_upper_spun_rim','Stationary_empty_fixture_post_0'],
    hide:[],centre:[-.013,1.141,-.037],top:1.5,limit:[204,204,7],
    detail:'The article enters above the rim with the lid raised, then lowers onto the 204 mm tier. The separate mask exercise remains a reference. Only the route updates the film stack.'},
  '03-12':{
    title:'Harrick · external gauge',node:'Outline_proxy_center_yaw_Y',
    required:['Independent_ruler_visor_hinge_X','Transparent_inert_reference_visor','Guide_L_moving_datum','Guide_R_moving_datum','Independent_reference_254x203p2_rectangle'],
    hide:['Outline_not_machine_center_marker'],centre:[0,.046,0],top:9.5,limit:[254,203.2,10],
    detail:'The slide rests on the original footprint gauge under the moving visor. The case stays sealed. Surface preparation is recorded as a route assumption.'},
  '04-06':{
    title:'Wet bench · travelling tile',node:'Detached_proxy_metric_pose_XZ_Y',
    required:['Detached_inert_tile_105mm_X_by_145mm_Z','Left_solid_aperture_side_exact_width','Front_solid_aperture_side_exact_depth','Fixed_catch_deck_below_teaching_slot'],
    hide:['Reference_orientation_stripe_on_tile'],centre:[0,.894,0],top:4,limit:[105,145,8],
    detail:'The gauge rotates its 105 × 145 mm tile through 90° before lowering it through a 160 × 110 mm slot. The workpiece rides on the tile. The enclosure stays sealed.'},
  '05-07':{
    title:'Summit · two-pad contact',node:'rotor',required:['drawer','stage_xy','coupon','platen_lift','door_pivot','tip_HI','tip_LO'],
    hide:[],centre:[.054,0,.2715],top:304.8,limit:[200,200,7],
    detail:'The drawer carries the article under a two-pad test adapter. Both tips must land. The native sweep uses one selected series path, including an open circuit. The channel table is a separate model projection.'}
};

// Envelopes enclose BOTH the arriving and filed render, including relief,
// supported films and the recessed slide. They apply only to an exact
// catalog visit, never to an arbitrary part with missing dimensions.
const envelopes={
  '03-01':{'05':[62,38,3.1],'07':[62,38,3.1],'13':[62,38,3.1]},
  '03-08':{'05':[74,48,3.2],'17':[101.6,101.6,1]},
  '03-12':{'12':[62,38,4.3]},
  '04-06':{'05':[62,38,3.1],'12':[62,38,3.5],'17':[74,47,6.1]},
  '05-07':{'02':[200,200,1],'03':[62,38,5],'10':[62,38,3.1],'11':[39,3,.4],
    '15':[65,65,1.1],'17':[74,47,6.6]}
};
export function registeredSeat(id,line,step){
  const receiver=receiversIX[id];
  if(!receiver||!line||step.allowModelMotion===false||step.fit?.status!=='unknown')return null;
  let envelope=envelopes[id][line.id];
  if(!envelope)return null;
  const wafer=step.workpieceShape==='wafer';
  if(wafer&&id==='04-06')envelope=[101.6,101.6,1];
  const [w,d,h]=envelope,[x,z,y]=receiver.limit;
  const radial=['03-01','03-08','05-07'].includes(id);
  const width=radial&&!wafer?Math.hypot(w,d):w;
  if(wafer&&step.sizeMm!==w||width>x||d>z||h>y)return null;
  const clearanceMm=radial?(x-width)/2:Math.min(x-w,z-d)/2;
  return {node:receiver.node,envelopeMm:[w,d,h],clearanceMm:Math.round(clearanceMm*1000)/1000,
    support:receiver.title,scope:receiver.detail};
}

function ease(t){
  const u=Math.max(0,Math.min(1,t));
  return u*u*(3-2*u);
}

export function receiverPose(info,t,live,root,placement){
  const {id,seat}=info,receiver=receiversIX[id];
  const [x,y,z]=live?.position??receiver.centre;
  const yaw=live?.yaw??0,ops=[];
  // The yaw of the turned tile is part of the actual support transform.
  // Move in along the operator axis, then descend normal to the face.
  let rise=.046,reach=.19,phase='Clear the guides';
  if(id==='03-08'){rise=.167;reach=.34;phase='Clear the chamber rim';}
  if(id==='03-12'){rise=.032;reach=.30;phase='Enter under the raised visor';}
  if(id==='03-01'){rise=.055;reach=.17;phase='Approach the withdrawn carrier';}
  if(id==='05-07'){
    // Only the measured article occupies the chuck. Carry the two-terminal
    // contact adapter on its top face and raise the complete probe bridge by
    // the same relief. Leave the original controller's Z travel intact.
    rise=.031;reach=.24;phase='Approach the extended drawer';
    const height=placement?.height??seat.envelopeMm[2]/1000;
    for(const name of ['platen_lift','coupon']){
      const node=root?.getObjectByName(name);
      if(!node)continue;
      const position=node.position.toArray();
      position[1]+=height*ease(t/.3);
      ops.push({name,position,...(name==='coupon'?{visible:t===1&&node.visible}:{})});
    }
  }
  // The extended Summit chuck is still partly underneath the front
  // platen lip. Approach just above the chuck before passing under it.
  const lift=id==='05-07'?(rise-.0012)*(1-ease(t/.32))+.0012*(1-ease((t-.78)/.22)):
    rise*(1-ease((t-.64)/.36));
  const advance=id==='05-07'?ease((t-.32)/.46):ease(t/.64);
  return {position:[x,y+receiver.top/1000+lift,z+reach*(1-advance)],
    rotation:[0,yaw,0],phase:t<.64?phase:t<1?'Lower onto the receiver':seat.support,nodeOps:ops};
}
