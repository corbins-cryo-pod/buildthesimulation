// Host-independent named-body kinematics for the recovered 4523D model.
// The same metric root and reducer state can be supplied by the standalone
// viewer or an installed-room adapter without a second renderer.
import {searchHeight,resetHeight,panelOf} from './device.mjs';
const UM=1e-6;
// Rigid pivot dimensions are authored, not measured manufacturer geometry.
export const RESET_M=.0066;
export const STAGE_SETTLE_UM=12;
export const HEAD_SETTLE_UM=20;
// Authored teaching clearance between the loop centerline apex and raised
// tool. It is not a measured 4523D travel profile or a process setting.
export const LOOP_CLEARANCE_UM=250;
const headAngle=h=>Math.atan2(-.061,.148)-Math.asin((-.061+h)/Math.hypot(.148,.061));

export function bindMechanism(root){
 const part=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing 4523D mechanism '+n);return o;};
 const stage=part('Stage_XY'),head=part('Tool_Z'),origin=part('Work_Origin'),tip=part('Tool_Tip'),
  semi=part('Semi_Auto_Trigger'),mouse=part('Multi_Mouse'),jaw=part('Clamp_Jaw_Movable'),
  spool=part('Feed_Spool'),power=part('Power_Rocker');
 const stage0=stage.position.clone(),head0=head.quaternion.clone(),semi0=semi.position.clone(),
  mouse0=mouse.position.clone(),jaw0=jaw.position.x,spool0=spool.quaternion.clone(),power0=power.quaternion.clone();
 let actualH=RESET_M,contactUntil=0,lastPhase='reset',previous=null;
 function advance(s,t){
  const target=s.phase.startsWith('search')?searchHeight(s)*UM:s.phase==='loop'?(LOOP_CLEARANCE_UM+s.apex)*UM:resetHeight(s)*UM;
  if(s.phase!==lastPhase){
   if(lastPhase.startsWith('search')&&s.lastContact)contactUntil=t+155;
   lastPhase=s.phase;
  }
  // Do not advance a hidden or inactive station by a negative clock delta.
  const dt=previous===null?16:Math.max(0,Math.min(1400,t-previous));previous=t;
  const a=1-Math.exp(-dt/47);
  actualH+=((contactUntil>t?0:target)-actualH)*a;
  head.quaternion.copy(head0);head.rotateX(headAngle(actualH));
  const px=stage0.x+s.offset[0]*UM,pz=stage0.z-s.offset[1]*UM;
  stage.position.x+=(px-stage.position.x)*a;stage.position.z+=(pz-stage.position.z)*a;
  // Manufacturer nominal Multi Mouse reduction, virtual neutral pose.
  mouse.position.set(mouse0.x+(stage.position.x-stage0.x)*6,mouse0.y,mouse0.z+(stage.position.z-stage0.z)*6);
  jaw.position.x+=(jaw0+((s.phase==='loop'||panelOf(s).clampOpen)?.0012:0)-jaw.position.x)*a;
  spool.quaternion.copy(spool0);spool.rotateX(-s.assembly.bonds.reduce((n,b)=>n+b.lengthUm*UM,0)/.0205);
  power.quaternion.copy(power0);power.rotateX(s.power?.075:-.075);
  semi.position.y=semi0.y-(s.phase.startsWith('search')?.0015:0);
 }
 function motionReady(s){
  return Math.abs(actualH-searchHeight(s)*UM)<=HEAD_SETTLE_UM*UM&&
   Math.hypot(stage.position.x-stage0.x-s.offset[0]*UM,stage.position.z-stage0.z+s.offset[1]*UM)<=STAGE_SETTLE_UM*UM;
 }
 // Release a host binding back to the exact canonical donor transforms so
 // a subsequent rig on this same object cannot treat an already-raised
 // head or moved stage as its new neutral origin.
 function restoreNeutral(){
  stage.position.copy(stage0);head.quaternion.copy(head0);semi.position.copy(semi0);mouse.position.copy(mouse0);
  jaw.position.x=jaw0;spool.quaternion.copy(spool0);power.quaternion.copy(power0);
  actualH=RESET_M;contactUntil=0;lastPhase='reset';previous=null;
 }
 return {parts:{stage,head,origin,tip,semi,mouse,jaw,spool,power},advance,motionReady,restoreNeutral,
  get actualH(){return actualH;}};
}
