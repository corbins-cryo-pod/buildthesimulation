// Host-independent named-body kinematics for the recovered 4523D model.
// The same metric root and reducer state can be supplied by the standalone
// viewer or an installed-room adapter without a second renderer.
import {searchHeight,resetHeight,panelOf,isManualPhase,isManualApproach,manualHeight,activeChannel,headTargetUm,LOOP_TOOL_CLEARANCE_UM,PAYLOAD_YAW_DEG,grossOffsetOf} from './device.mjs';
import {toolLiftedOf,TOOL_LIFTER_LEVER_DEG} from './accessories.mjs';
import {PIVOT_FORWARD_UM,PIVOT_VERTICAL_UM,VIRTUAL_STAGE_MARGIN_UM} from './pivot-clearance.mjs';
const UM=1e-6;
// Rigid pivot dimensions are authored, not measured manufacturer geometry.
export const RESET_M=.0066;
export const STAGE_SETTLE_UM=VIRTUAL_STAGE_MARGIN_UM;
export const HEAD_SETTLE_UM=20;
// Authored teaching clearance between the loop centerline apex and raised
// tool. It is not a measured 4523D travel profile or a process setting.
export const LOOP_CLEARANCE_UM=LOOP_TOOL_CLEARANCE_UM;
export const MANUAL_TOUCH_SETTLE_UM=3;
const headAngle=h=>Math.atan2(PIVOT_VERTICAL_UM,PIVOT_FORWARD_UM)-Math.asin((PIVOT_VERTICAL_UM+h/UM)/Math.hypot(PIVOT_FORWARD_UM,PIVOT_VERTICAL_UM));

export function bindMechanism(root){
 const part=n=>{const o=root.getObjectByName(n);if(!o)throw Error('Missing 4523D mechanism '+n);return o;};
 const stage=part('Stage_XY'),head=part('Tool_Z'),origin=part('Work_Origin'),tip=part('Tool_Tip'),
  semi=part('Semi_Auto_Trigger'),mouse=part('Multi_Mouse'),jaw=part('Clamp_Jaw_Movable'),
  spool=part('Feed_Spool'),power=part('Power_Rocker'),manual=part('Manual_Z_Trigger'),gross=part('Gross_Workholder'),holder=part('Workholder'),lifter=part('Tool_Lifter');
 const stage0=stage.position.clone(),head0=head.quaternion.clone(),semi0=semi.position.clone(),
  mouse0=mouse.position.clone(),manual0=manual.position.clone(),gross0=gross.position.clone(),holder0=holder.quaternion.clone(),jaw0=jaw.position.x,spool0=spool.quaternion.clone(),power0=power.quaternion.clone(),lifter0=lifter.quaternion.clone();
 const yawAxis=holder.position.clone().set(0,1,0),turnQ=holder0.clone(),holderTarget=holder0.clone();
 const targetHolder=s=>holderTarget.copy(holder0).multiply(turnQ.setFromAxisAngle(yawAxis,(s.turnDeg-PAYLOAD_YAW_DEG)*Math.PI/180));
 let actualH=RESET_M,lifterAngle=0,contactUntil=0,lastPhase='reset',previous=null;
 function advance(s,t){
  const target=headTargetUm(s)*UM;
  if(s.phase!==lastPhase){
   if(lastPhase.startsWith('search')&&s.lastContact)contactUntil=t+155;
   lastPhase=s.phase;
  }
  // Do not advance a hidden or inactive station by a negative clock delta.
  const first=previous===null,dt=first?16:Math.max(0,Math.min(1400,t-previous));previous=t;
  const a=1-Math.exp(-dt/47);
  if(first&&s.phase==='reset')actualH=target;
  else actualH+=((contactUntil>t?0:target)-actualH)*a;
  head.quaternion.copy(head0);head.rotateX(headAngle(actualH));
  const lt=(toolLiftedOf(s)?TOOL_LIFTER_LEVER_DEG:0)*Math.PI/180;
  if(first)lifterAngle=lt;else lifterAngle+=(lt-lifterAngle)*a;
  lifter.quaternion.copy(lifter0);lifter.rotateX(lifterAngle);
  const px=stage0.x+s.offset[0]*UM,pz=stage0.z-s.offset[1]*UM;
  if(first){stage.position.x=px;stage.position.z=pz;}
  else{stage.position.x+=(px-stage.position.x)*a;stage.position.z+=(pz-stage.position.z)*a;}
  const coarse=grossOffsetOf(s),gx=gross0.x+coarse[0]*UM,gz=gross0.z-coarse[1]*UM;
  // Rebinding a saved pose is not an operation. Initialize the already
  // replay-validated historical coarse/rotary configuration directly;
  // interpolating from neutral could cross a real authored screw even if
  // the recorded actual route went around it. Subsequent commands animate.
  if(first){gross.position.x=gx;gross.position.z=gz;holder.quaternion.copy(targetHolder(s));}
  else{gross.position.x+=(gx-gross.position.x)*a;gross.position.z+=(gz-gross.position.z)*a;holder.quaternion.slerp(targetHolder(s),a);}
  // Manufacturer nominal Multi Mouse reduction, virtual neutral pose.
  mouse.position.set(mouse0.x+(stage.position.x-stage0.x)*6,mouse0.y,mouse0.z+(stage.position.z-stage0.z)*6);
  const jawTarget=jaw0+((s.phase==='loop'||s.phase==='manualContact1'||panelOf(s).clampOpen)?.0012:0);
  if(first)jaw.position.x=jawTarget;else jaw.position.x+=(jawTarget-jaw.position.x)*a;
  spool.quaternion.copy(spool0);spool.rotateX(-s.assembly.bonds.reduce((n,b)=>n+b.lengthUm*UM,0)/.0205);
  power.quaternion.copy(power0);power.rotateX(s.power?.075:-.075);
  semi.position.y=semi0.y-(s.phase.startsWith('search')?.0015:0);
  manual.position.x=manual0.x+(isManualPhase(s.phase)?(s.manualDemand??0)*.0028:0);
 }
 function stageErrors(s){const coarse=grossOffsetOf(s),fine=[stage.position.x-stage0.x-s.offset[0]*UM,stage.position.z-stage0.z+s.offset[1]*UM],
  g=[gross.position.x-gross0.x-coarse[0]*UM,gross.position.z-gross0.z+coarse[1]*UM];
  return {fine,g,total:[fine[0]+g[0],fine[1]+g[1]],yaw:holder.quaternion.angleTo(targetHolder(s))};}
 function stagePoseReady(s){const e=stageErrors(s);return previous!==null&&Math.hypot(...e.fine)<=6*UM&&Math.hypot(...e.g)<=6*UM&&Math.hypot(...e.total)<=STAGE_SETTLE_UM*UM&&e.yaw<=.00005;}
 function grossPoseReady(s){const e=stageErrors(s);return previous!==null&&Math.hypot(...e.g)<=6*UM;}
 function headMotionReady(s){const lever=(toolLiftedOf(s)?TOOL_LIFTER_LEVER_DEG:0)*Math.PI/180;return previous!==null&&Math.abs(actualH-headTargetUm(s)*UM)<=12*UM&&Math.abs(lifterAngle-lever)<=.0005;}
 function cyclePoseReady(s){return stagePoseReady(s)&&headMotionReady(s);}
 // Hand-only pre-acquisition witness. The actual source thumb cap is a
 // child of the metric Multi Mouse: stage fine displacement is multiplied
 // by six. The remaining monotone translation to its neutral modeled
 // target must fit the caller's stricter hand sweep budget. Do not advance,
 // snap or change the ordinary micrometre stage/head readiness.
 function directHandNeutralCapResidualM(s){
  if(previous===null||!['reset','loop'].includes(s.phase)||(s.manualDemand??0)!==0||manual.parent!==mouse||
     !manual.position.equals(manual0))return null;
  const expectedMouse=mouse0.clone().set(mouse0.x+(stage.position.x-stage0.x)*6,mouse0.y,mouse0.z+(stage.position.z-stage0.z)*6);
  if(!mouse.position.equals(expectedMouse))return null;
  const targetMouse=mouse0.clone().set(mouse0.x+s.offset[0]*UM*6,mouse0.y,mouse0.z-s.offset[1]*UM*6);
  const residual=Math.max(6*Math.hypot(...stageErrors(s).fine),mouse.position.distanceTo(targetMouse));
  return Number.isFinite(residual)&&residual>=0?residual:null;
 }
 function motionReady(s){return stagePoseReady(s)&&Math.abs(actualH-searchHeight(s)*UM)<=HEAD_SETTLE_UM*UM;}
 // Exact rendered tip relative to the selected physical pad in its rotating
 // workpiece frame; a low analytical head variable alone is insufficient.
 // This threshold is a virtual model condition, not OEM positional accuracy.
 function manualContactReady(s){
  if(!isManualApproach(s.phase)||s.manualDemand!==1||Math.abs(actualH)>MANUAL_TOUCH_SETTLE_UM*UM)return false;
  const p=s.assembly.input.pads.find(x=>x.id===s.ids[activeChannel(s)]);if(!p)return false;
  root.updateWorldMatrix(true,true);
  const actual=tip.getWorldPosition(tip.position.clone());origin.worldToLocal(actual);
  // Actual Work_Origin already follows the rotated physical holder; the
  // specimen payload uses a fixed local reference yaw of 90 degrees.
  actual.applyAxisAngle(actual.clone().set(0,1,0),-PAYLOAD_YAW_DEG*Math.PI/180);
  const err=[actual.x/UM-(p.centerUm[0]-s.ctr[0]),-actual.z/UM-(p.centerUm[1]-s.ctr[1]),actual.y/UM-p.centerUm[2]];
  return Math.abs(err[0])<=Math.min(20,p.sizeUm[0]/4)&&Math.abs(err[1])<=Math.min(20,p.sizeUm[1]/4)&&Math.abs(err[2])<=MANUAL_TOUCH_SETTLE_UM&&
    stagePoseReady(s)&&Math.hypot(...stageErrors(s).total)<=MANUAL_TOUCH_SETTLE_UM*UM;
 }
 // Release a host binding back to the exact canonical donor transforms so
 // a subsequent rig on this same object cannot treat an already-raised
 // head or moved stage as its new neutral origin.
 function restoreNeutral(){
  stage.position.copy(stage0);head.quaternion.copy(head0);semi.position.copy(semi0);mouse.position.copy(mouse0);manual.position.copy(manual0);gross.position.copy(gross0);holder.quaternion.copy(holder0);
  jaw.position.x=jaw0;spool.quaternion.copy(spool0);power.quaternion.copy(power0);lifter.quaternion.copy(lifter0);lifterAngle=0;
  actualH=RESET_M;contactUntil=0;lastPhase='reset';previous=null;
 }
 return {parts:{stage,head,origin,tip,semi,mouse,jaw,spool,power,manual,gross,holder,lifter},advance,motionReady,stagePoseReady,grossPoseReady,headMotionReady,cyclePoseReady,directHandNeutralCapResidualM,manualContactReady,restoreNeutral,
  get actualH(){return actualH;}};
}
