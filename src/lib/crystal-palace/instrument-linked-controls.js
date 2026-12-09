// These exhibits animate named GLB mechanisms from DOM buttons. Their native
// XR picker only tests a freestanding menu. Bind the mechanism to the same
// button, including the two independent momentary switches on the EVG cover.
import {Raycaster} from 'three';
import {pressButton} from './instrument-panel.js';

const parts={
  '08-05':{
    Keyboard_rectangle:['Dry panel','a-power-0-0'],
    witness_emitter_frame:['Witness carrier','a-load-0-1','pull'],
    BottomView_lens:['Bottom-view lens','a-bottom-0-2'],
    PUT1_camera_electronics:['First optical head','a-left-0-3'],
    PUT2_camera_electronics:['Second optical head','a-right-0-4'],
    PUT2_cantilever_arm:['Survey arm','a-survey-1-0','pull']
  },
  '08-06':{
    WP100_cartridge_body:['WP100 cartridge','a-cartridge-0-0'],
    DAGE_CLAMP_PIVOT:['Coupon clamp lever','a-clamp-0-2','pull'],
    DRY_COUPON:['Coupon','a-load-0-1','pull'],
    TARGET_B1:['Loop B1','a-select-1-0'],TARGET_B2:['Loop B2','a-select-1-1'],TARGET_B3:['Loop B3','a-select-1-2'],
    Joystick_XY_pivot:['XY joystick','a-index-1-3','pull'],
    Joystick_Z_pivot:['Z joystick','a-lower-1-4','pull']
  },
  '08-07':{
    COVER_REAR_HINGE:['Cover','a-request-0-0','pull'],
    HOLD_LEFT:['Left hold button','hold-left','hold'],HOLD_RIGHT:['Right hold button','hold-right','hold'],
    PIN_CARRIAGE:['Lift pins','a-pins-1-0','pull'],
    DUMMY_TRANSFER_POSITION:['Transfer carrier','a-transfer-1-1','pull'],
    DUMMY_FLIP_LOCAL:['Dummy in cradle','a-flip-2-1','turn']
  },
  '08-08':{
    ERGO_SCREEN_SWIVEL:['Console swivel','a-arm-0-0','pull'],ERGO_SHOULDER_SWIVEL:['Console arm','a-arm-0-0','pull'],
    WITNESS_DRAWER:['Witness drawer','a-drawer-0-1','pull'],
    WITNESS_CLIP_PIVOT:['Witness clip','a-clip-0-2','pull'],WITNESS_COUPON_MOUNT:['Coupon','a-seat-0-3','pull']
  },
  '08-09':{
    TOP_DISPLAY_HINGE:['Readout cover','a-lid-0-0','pull'],
    TRAINING_BAIL_HINGE:['Retaining bail','a-bail-0-2','pull'],SIMULATED_REFERENCE_TOKEN:['Reference token','a-mount-0-3','pull']
  },
  '08-10':{
    PEDAL_REAR_PIVOT:['Foot pedal','a-play-1-2'],
    DRY_X_DIAL:['X dial','a-jog-0-3','turn'],DRY_Y_DIAL:['Y dial','a-jog-0-4','turn'],
    WITNESS_COUPON_CARRIER:['Coupon carrier','a-seat-0-0','pull']
  },
  '08-12':{
    DDE_TILT_PIVOT:['Display hinge','a-tilt-0-0','pull'],
    D1_ORIGINAL_CARRIER:['Original token','a-remove-0-1','pull'],
    D1_REPLACEMENT_CARRIER:['Replacement token','a-place-0-2','pull']
  }
};

export function createLinkedControls(id){
  const bindings=parts[id];
  if(!bindings)return null;
  const raycaster=new Raycaster(),held=new Map();
  function release(index,cancelled=false){
    held.get(index)?.(cancelled);held.delete(index);
  }
  function pick(ray,models,isEquipment,doc){
    raycaster.ray.copy(ray);
    const hits=raycaster.intersectObjects(models.filter(root=>root.parent),true);
    for(const hit of hits){
      if(!hit.object.isMesh||!isEquipment(hit.object))continue;
      let visible=true,binding,owner;
      for(let node=hit.object;node;node=node.parent){
        if(!node.visible){visible=false;break;}
        if(!binding&&Object.hasOwn(bindings,node.name)){binding=bindings[node.name];owner=node;}
      }
      if(!visible)continue;
      if(!binding)return null;
      const [part,button,motion]=binding;
      const closing=owner.name==='COVER_REAR_HINGE'&&Math.abs(owner.rotation.x)>.05;
      const el=doc?.getElementById(closing?'a-request-0-1':button);
      if(!el||el.disabled)return null;
      return {point:hit.point,label:part+' · '+el.textContent.trim(),motion:motion==='hold'?null:motion,
        press(index){
          release(index,true);
          if(motion==='hold')held.set(index,pressButton(el,index));
          else el.click();
        }};
    }
    return null;
  }
  return {pick,release};
}
