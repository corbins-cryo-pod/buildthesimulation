import {createExample,createAssembly,beginBond,finishBond,cancelBond,previewBond,exportAssembly} from './engine.mjs';
import {totalOffset,pointEnvelope,extendEnvelope,sweptPivotClear} from './pivot-clearance.mjs';
import {grossSweep} from './fixture-clearance.mjs';
import {programTransition,programExecutable,syncLegacyProgram,processContact,processReceipts} from './program-controls.mjs';
import {defaultOptics,opticsOf,validOptics,toolLiftedOf,TOOL_LIFTER_PROTECT_UM,minFocusTick} from './accessories.mjs';
export {opticsOf,toolLiftedOf} from './accessories.mjs';
export const STOCK='ribbon-25x127', SEARCH_UM=90, FEED_TOL_DEG=8;
export const LOW_RESET_UM=6600,HIGH_RESET_UM=12700,LOOP_TOOL_CLEARANCE_UM=250;
// OEM nominal gross travel is 140mm; the authored 215mm table and 88mm
// base flange only prove full support for a centered displacement <=63.5mm.
// Deliberately retain a 3.5mm support margin and use a radial 60mm limit.
// The complete authored rotating holder has a 70.945mm radius including
// side fasteners, and the rigid front fascia/active LCD lies <=46mm
// forward of the machine origin. With neutral holder z164mm, a separate
// conservative rearward total-center stop of 44mm retains ≥3mm clearance.
// A visible source service wire is an unqualified flexible facsimile; no
// cable routing/snag claim is made.
export const GROSS_SUPPORT_RADIUS_UM=60000,MAX_REARWARD_OFFSET_UM=44000,PAYLOAD_YAW_DEG=90;
export const grossOffsetOf=s=>s.grossOffset??[0,0];
export const isManualApproach=phase=>['manualApproach1','manualApproach2'].includes(phase);
export const isManualContact=phase=>['manualContact1','manualContact2'].includes(phase);
export const isManualPhase=phase=>isManualApproach(phase)||isManualContact(phase);
// Explicit two-channel virtual program. No calibrated force or ultrasonic
// power/time settings are invented. Missing panel in earlier v2 runs maps
// to the original fixed 90µm/Semi Auto/low-reset fixture.
export const defaultPanel=(phase='reset')=>({mode:'semi',searchUm:[SEARCH_UM,SEARCH_UM],channel:['loop','search2','manualApproach2','manualContact2'].includes(phase)?1:0,
 resetHigh:false,light:false,clampOpen:false,stitchCount:0,stitchPending:false});
export const panelOf=s=>s.panel??defaultPanel(s.phase);
export const activeChannel=(s,phase=s.phase)=>['search1','manualApproach1','manualContact1'].includes(phase)?0:['search2','loop','manualApproach2','manualContact2'].includes(phase)?1:panelOf(s).channel;
export const searchHeight=(s,phase=s.phase)=>panelOf(s).searchUm[activeChannel(s,phase)];
export const resetHeight=s=>panelOf(s).resetHigh?HIGH_RESET_UM:LOW_RESET_UM;
export const parkedHeight=s=>toolLiftedOf(s)?Math.max(resetHeight(s),TOOL_LIFTER_PROTECT_UM):resetHeight(s);
// Normalized virtual thumb-button progression, not a calibrated LVDT
// displacement or force law. The first 80% moves toward the program's
// search waypoint; continuing press descends to touchdown. After a bond,
// backing off the same held control raises toward loop/reset respectively.
export function manualHeight(s){
 const p=s.manualDemand??0,first=activeChannel(s)===0,loop=LOOP_TOOL_CLEARANCE_UM+s.apex;
 if(isManualContact(s.phase))return (first?loop:resetHeight(s))*(1-p);
 if(isManualApproach(s.phase)){
  const start=first?resetHeight(s):loop,search=searchHeight(s);
  return p<=.8?start+(search-start)*(p/.8):search*(1-(p-.8)/.2);
 }
 return null;
}
export const headTargetUm=s=>isManualPhase(s.phase)?manualHeight(s):s.phase.startsWith('search')?searchHeight(s):s.phase==='loop'?LOOP_TOOL_CLEARANCE_UM+s.apex:parkedHeight(s);
const panelPatch=(s,patch)=>({...panelOf(s),...patch});
const rotate=(v,deg)=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [c*v[0]-s*v[1],s*v[0]+c*v[1]];};
const die=e=>e?.message??String(e);
export const state=(spec=createExample())=>{
 const assembly=createAssembly(spec),input=assembly.input,ids=input.pads.map(p=>p.id);
 if(ids.length<2)throw Error('The virtual fixture needs at least two pads.');
 const ctr=input.pads[0].centerUm.slice(0,2).map((_,i)=>(Math.min(...input.pads.map(p=>p.centerUm[i]))+Math.max(...input.pads.map(p=>p.centerUm[i])))/2);
 if(input.pads.some(p=>Math.abs(p.centerUm[2])>1e-9||p.centerUm.slice(0,2).some((v,i)=>Math.abs(v-ctr[i])+p.sizeUm[i]/2>1800)))throw Error('Use flat pads within the virtual 3.6 mm aiming area.');
 if(input.keepouts.some(o=>o.minUm.some((v,i)=>Math.abs(v-ctr[i])>1900)||o.maxUm.some((v,i)=>Math.abs(v-ctr[i])>1900)||o.topUm<0||o.topUm>500))throw Error('A keep-out exceeds the virtual holder envelope.');
 return {assembly,ids:[ids[0],ids[1]],ctr,panel:defaultPanel(),optics:defaultOptics(),toolLifted:false,power:false,mounted:false,turnDeg:90,witnesses:[],phase:'reset',offset:[0,0],grossOffset:[0,0],grossHull:[[0,0]],stageEnvelope:[0,0,0,0],apex:160,result:null,receipt:null,stamp:0,stageReadyAt:0,searchReadyAt:0,headReadyAt:0,manualDemand:0,manualReadyAt:0,lastContact:false};
};
const punch=(s,patch={},notice='')=>({state:{...s,...patch,stamp:s.stamp+1},notice,ok:true});
const fail=(s,notice)=>({state:s,notice,ok:false});
export function settings(s){return {fromPadId:s.ids[0],toPadId:s.ids[1],loopHeightUm:s.apex,stockId:STOCK};}
export const projected=s=>s.ctr.map((v,i)=>v-rotate(totalOffset(s),-s.turnDeg)[i]);
export function feedError(s){
 const [a,b]=s.ids.map(id=>pad(s,id)),v=rotate([b.centerUm[0]-a.centerUm[0],b.centerUm[1]-a.centerUm[1]],s.turnDeg);
 return Math.atan2(-v[0],v[1])*180/Math.PI;
}
const pads=s=>s.assembly.input.pads;
export const pad=(s,id)=>pads(s).find(p=>p.id===id);
const ready=s=>s.mounted&&s.power;
const locked=s=>s.phase!=='reset';
const expected=s=>pad(s,s.ids[activeChannel(s)]);
const centered=s=>{const p=expected(s);return projected(s).every((v,i)=>Math.abs(v-p.centerUm[i])<=Math.min(20,p.sizeUm[i]/4));};
// Every admitted low-head state has a conservative corridor back to the
// raised reset position. During in-flight stage motion retain all previous
// commanded targets until the next settled descent begins. Exponential
// stage interpolation stays within their hull; never treat an unsettled
// target as the exact actual position at the next substep.
const parkingClear=(s,height,box=pointEnvelope(totalOffset(s)))=>sweptPivotClear(s,height,parkedHeight(s),box);
const nextStageEnvelope=(s,q)=>{const gross=grossOffsetOf(s),total=q.map((v,i)=>v+gross[i]);return s.phase==='reset'?pointEnvelope(total):extendEnvelope(s.stageEnvelope??pointEnvelope(totalOffset(s)),total);};
function runGeometry(s,a){
 const now=a?.now===undefined?0:a.now;
 try{
  if(!a||typeof a.type!=='string'||!Number.isFinite(now)||now<0)return fail(s,'Invalid virtual control or clock.');
  if(a.type==='jog'&&(!Array.isArray(a.step)||a.step.length!==2||a.step.some(x=>!Number.isFinite(x)||Math.abs(x)>14000)))return fail(s,'Invalid fine-stage jog.');
  if(a.type==='grossJog'&&(!Array.isArray(a.step)||a.step.length!==2||a.step.some(x=>!Number.isFinite(x)||Math.abs(x)>2*GROSS_SUPPORT_RADIUS_UM)||a.grossPoseReady!==undefined&&typeof a.grossPoseReady!=='boolean'))return fail(s,'Invalid gross workholder motion.');
  if(a.type==='aim'&&![0,1].includes(a.index))return fail(s,'Choose the first or second pad.');
  if(['release','manualContact','press','manualStart','aim','jog','grossJog','rotate','manualMove','searchDelta','toolLifter','scopeLock','scopeSet'].includes(a.type)&&a.poseReady!==undefined&&typeof a.poseReady!=='boolean')return fail(s,'Invalid pose confirmation.');
  switch(a.type){
   case 'replace':return punch(s,state(a.input),'Pad map loaded; seat its coupon.');
   case 'power':if(locked(s))return fail(s,'Cancel the cycle before changing power.');return punch(s,{power:!s.power,...(s.power&&panelOf(s).stitchPending?{panel:panelPatch(s,{stitchPending:false})}:{})},s.power?'Virtual panel off.':'Virtual panel on. Seat the inert coupon.');
   case 'mount':
    if(!s.power||locked(s)||now<s.headReadyAt)return fail(s,'Power on and return the raised head to reset before moving the coupon.');
    return punch(s,{mounted:!s.mounted,offset:[0,0],stageEnvelope:pointEnvelope(grossOffsetOf(s)),phase:'reset',result:null},s.mounted?'Coupon removed; accepted links remain in its assembly.':'Coupon seated. Align the first pad.');
   case 'toolLifter':{
    // A latched mechanical protecting lever, independent of powered
    // high/low reset. Never change it with an active bond/held pressure.
    if(locked(s)||s.assembly.pending||a.poseReady===false||now<s.headReadyAt)return fail(s,'Park the actual head before using the manual Tool Lifter.');
    const toolLifted=!toolLiftedOf(s);
    return punch(s,{toolLifted,headReadyAt:now+500},toolLifted?'Manual Tool Lifter raised; head protected, bonding inhibited (authored travel).':'Manual Tool Lifter lowered; head returns to its programmed reset height.');
   }
   case 'scopeLock':{
    if(!['reset','loop'].includes(s.phase)||a.poseReady===false||now<s.headReadyAt)return fail(s,'Settle the actual head at reset or loop before changing the microscope pivot lock.');
    const opt=opticsOf(s),pivotLocked=!opt.pivotLocked;
    return punch(s,{optics:{...opt,pivotLocked}},pivotLocked?'Microscope pivot locked.':'Microscope pivot released for virtual alignment.');
   }
   case 'scopeSet':{
    const opt=opticsOf(s),field=a.field;
    if(!['focusTick','zoomTick','pitchDeg','yawDeg'].includes(field)||!Number.isInteger(a.value))return fail(s,'Choose a bounded virtual optical setting.');
    if(['pitchDeg','yawDeg'].includes(field)&&(opt.pivotLocked||!['reset','loop'].includes(s.phase)||a.poseReady===false||now<s.headReadyAt))
     return fail(s,'Release the microscope pivot lock with the head settled at reset or loop before changing alignment.');
    const next={...opt,[field]:a.value};
    if(!validOptics(next))return fail(s,'Authored optics/head clearance or virtual adjustment range exceeded. At this pitch the focus minimum is '+(minFocusTick(next.pitchDeg)*.5).toFixed(1)+' mm.');
    if(next[field]===opt[field])return fail(s,'Virtual optical setting unchanged.');
    return punch(s,{optics:next},field==='focusTick'?'Common focus changed (authored carriage travel).':field==='zoomTick'?'Virtual optical field changed (S6 comparator, not calibrated).':'Virtual microscope alignment changed.');
   }
   case 'channelStep':{
    if(!s.power||locked(s)||![1,-1].includes(a.delta))return fail(s,'Select a bond-channel screen while powered and at reset.');
    const p=panelOf(s);if(p.stitchPending)return fail(s,'Confirm or escape the pending Stitch schedule edit.');
    const channel=Math.max(0,Math.min(p.searchUm.length-1,p.channel+a.delta));
    return punch(s,{panel:panelPatch(s,{channel})},'Bond '+(channel+1)+' virtual channel screen.');
   }
   case 'stitchRequest':{
    if(!s.power||locked(s))return fail(s,'Program a stitch schedule with power on and the head parked.');
    const p=panelOf(s);if(p.stitchPending)return fail(s,'Use ENTER or ESC to resolve the pending Stitch edit.');
    if(p.channel!==p.searchUm.length-1)return fail(s,'Navigate to the last bond channel before programming a stitch.');
    if(p.stitchCount>=4)return fail(s,'The 4523D supports at most four programmed stitches.');
    return punch(s,{panel:panelPatch(s,{stitchPending:true})},'Add a stitch channel? Press ENTER to confirm or ESC to cancel.');
   }
   case 'stitchConfirm':{
    const p=panelOf(s);if(!s.power||locked(s)||!p.stitchPending||p.stitchCount>=4)return fail(s,'No Stitch channel addition awaits ENTER.');
    const searchUm=[...p.searchUm,p.searchUm.at(-1)];
    return punch(s,{panel:panelPatch(s,{searchUm,stitchCount:p.stitchCount+1,stitchPending:false,channel:searchUm.length-1})},'Stitch channel programmed from the preceding channel. Multi-contact physical execution is not available.');
   }
   case 'stitchEscape':{
    const p=panelOf(s);if(!s.power||locked(s))return fail(s,'Use ESC/DEL while powered and at reset.');
    if(p.stitchPending)return punch(s,{panel:panelPatch(s,{stitchPending:false})},'Stitch addition canceled.');
    if(!p.stitchCount||p.channel!==p.searchUm.length-1)return fail(s,'Select the last programmed stitch channel before ESC/DEL removes it.');
    const searchUm=p.searchUm.slice(0,-1);
    return punch(s,{panel:panelPatch(s,{searchUm,stitchCount:p.stitchCount-1,channel:searchUm.length-1})},'Last programmed stitch channel removed.');
   }
   case 'searchDelta':{
    if(!s.power||![5,-5].includes(a.deltaUm))return fail(s,'Power on to use the Search key (5 µm teaching increments).');
    if(isManualPhase(s.phase))return fail(s,'Return the progressive Manual Z control before editing a search waypoint.');
    if(panelOf(s).stitchPending)return fail(s,'Confirm or escape the pending Stitch schedule edit.');
    const channel=activeChannel(s),p=panelOf(s),value=p.searchUm[channel]+a.deltaUm;
    if(value<75||value>100)return fail(s,'This virtual search fixture supports 75–100 µm.');
    const held=s.phase.startsWith('search');
    if(held&&(a.poseReady===false||now<Math.max(s.searchReadyAt,s.stageReadyAt)||!parkingClear(s,value,s.stageEnvelope??pointEnvelope(totalOffset(s)))))
     return fail(s,'Settle the stage and clear the authored search region before changing a held search height.');
    const searchUm=[...p.searchUm];searchUm[channel]=value;
    return punch(s,{panel:panelPatch(s,{searchUm,channel}),...(held?{searchReadyAt:now+320}:{})},
     'Bond '+(channel+1)+' search set to '+value+' µm.');
   }
   case 'manualMode':{
    if(!s.power||locked(s))return fail(s,'Select Manual Z or Semi Auto while powered and at reset.');
    if(panelOf(s).stitchPending)return fail(s,'Confirm or escape the pending Stitch schedule edit.');
    const mode=panelOf(s).mode==='semi'?'manual':'semi';
    return punch(s,{panel:panelPatch(s,{mode})},mode==='manual'?'Manual Z mode selected. Use the progressive side button; Semi Auto is disabled.':'Semi Auto selected.');
   }
   case 'resetHeight':{
    if(!s.power||locked(s))return fail(s,'Choose the reset position while powered and at reset.');
    const resetHigh=!panelOf(s).resetHigh;
    return punch(s,{panel:panelPatch(s,{resetHigh}),headReadyAt:now+500},resetHigh?'High reset selected (12.7 mm nominal).':'Low reset selected (6.6 mm nominal).');
   }
   case 'areaLight':{
    if(!s.power)return fail(s,'Power on to operate the area light.');
    const light=!panelOf(s).light;
    return punch(s,{panel:panelPatch(s,{light})},light?'Virtual area light on.':'Virtual area light off.');
   }
   case 'loadClamp':{
    if(!s.power||locked(s)||now<s.headReadyAt)return fail(s,'Power on and park the head before operating the wire-loading clamp.');
    const clampOpen=!panelOf(s).clampOpen;
    return punch(s,{panel:panelPatch(s,{clampOpen})},clampOpen?'Wire-loading clamp open; bonding disabled.':'Wire-loading clamp closed.');
   }
   case 'panelReset':
    if(!s.power)return fail(s,'Power on to use the physical Reset control.');
    return run(s,{type:'cancel',now});
   case 'ids':
    if(locked(s))return fail(s,'Finish or cancel the cycle before switching pads.');
    if(![a.from,a.to].every(id=>pad(s,id))||a.from===a.to)return fail(s,'Choose two different pads.');
    return punch(s,{ids:[a.from,a.to],result:null},'Pad pair selected.');
   case 'grossJog':{
    if(!s.power||locked(s)||a.poseReady===false||now<s.headReadyAt)return fail(s,'Power on and park the raised head before moving the gross workholder.');
    const q=grossOffsetOf(s).map((v,i)=>v+a.step[i]);
    if(Math.hypot(...q)>GROSS_SUPPORT_RADIUS_UM+1e-8)return fail(s,'This authored table/holder supports a 60 mm radial coarse position only; do not extend its base beyond the table.');
    if(q[1]>MAX_REARWARD_OFFSET_UM+1e-8||q[1]+s.offset[1]>MAX_REARWARD_OFFSET_UM+1e-8)return fail(s,'Authored rear cabinet clearance stops the combined coarse/fine holder center at 44 mm rearward.');
    const sweep=grossSweep(grossOffsetOf(s),q,s.grossHull??[grossOffsetOf(s)],a.grossPoseReady===true);
    if(sweep.obstruction)return fail(s,'Authored flange sweep meets the '+sweep.obstruction.id+'. Choose a clear gross route around the captive table screws.');
    return punch(s,{grossOffset:q,grossHull:sweep.hull,stageEnvelope:pointEnvelope(q.map((v,i)=>v+s.offset[i])),result:null,stageReadyAt:now+600},'Gross workholder positioned (1:1 coarse motion; fine mouse unchanged).');
   }
   case 'rotate':{
    if(!ready(s)||locked(s)||a.poseReady===false||now<s.headReadyAt)return fail(s,'Rotate a seated coupon only with the head at reset.');
    if(!Number.isFinite(a.value)||Math.abs(a.value)>360)return fail(s,'Use a holder angle from −360° to +360°.');
    const turn=(a.value%360+360)%360;
    return punch(s,{turnDeg:turn,offset:[0,0],stageEnvelope:pointEnvelope(grossOffsetOf(s)),result:null,stageReadyAt:now+230},'Coupon rotated. Reposition the first pad.');
   }
   case 'height':case 'loopDelta':{
    // The OEM dedicated loop keys are also usable during operation; this
    // two-contact teaching model holds the actual pending route fixed until
    // its per-channel re-evaluation is implemented. Refuse rather than
    // silently changing its displayed apex while committing an old receipt.
    if(panelOf(s).stitchPending)return fail(s,'Confirm or escape the pending Stitch schedule edit.');
    if(locked(s))return fail(s,a.type==='height'?'Finish or cancel the cycle before changing the loop.':'Finish or cancel the cycle before using Loop keys in this virtual fixture.');
    if(a.type==='loopDelta'&&(!s.power||![10,-10].includes(a.deltaUm)))return fail(s,'Power on to use the physical Loop key (10 µm teaching increments).');
    const value=a.type==='loopDelta'?s.apex+a.deltaUm:a.value;
    if(!Number.isFinite(value)||value<70||value>400)return fail(s,'Loop height must be between 70 and 400 µm for this virtual fixture.');
    return punch(s,{apex:value,result:null},'Loop height set to '+value+' µm.');
   }
   case 'aim':case 'jog':{
    if(!ready(s))return fail(s,'Power on and seat the coupon before moving the stage.');
    if(now<s.headReadyAt||a.poseReady===false)return fail(s,'Wait for the head to settle before moving the stage.');
    if(isManualContact(s.phase)||isManualApproach(s.phase)&&(now<s.manualReadyAt||manualHeight(s)<searchHeight(s)-1e-8))
     return fail(s,'Lift the progressive Manual Z control to a settled search waypoint before moving the stage.');
    const q=a.type==='jog'?s.offset.map((v,i)=>v+a.step[i]):rotate(s.ctr.map((v,i)=>v-pad(s,s.ids[a.index]).centerUm[i]),s.turnDeg).map((v,i)=>v-grossOffsetOf(s)[i]);
    if(a.type==='aim'&&q.some(x=>Math.abs(x)>7000)&&Math.hypot(...grossOffsetOf(s))>0)return fail(s,'Selected pad is beyond the fine stage from this coarse position. Center the gross workholder first.');
    if(q[1]+grossOffsetOf(s)[1]>MAX_REARWARD_OFFSET_UM+1e-8)return fail(s,'Authored rear cabinet clearance stops the combined coarse/fine holder center at 44 mm rearward.');
    const stageEnvelope=nextStageEnvelope(s,q);
    if(q.some(x=>Math.abs(x)>7000)||!parkingClear(s,headTargetUm(s),stageEnvelope))return fail(s,'Lift the wedge or move with the raised head; the search-height path enters a keep-out.');
    return punch(s,{offset:q,stageEnvelope,stageReadyAt:now+230},'Fine stage positioned.');
   }
   case 'trial':
    if(!s.mounted)return fail(s,'Seat the coupon before checking the route.');
    if(locked(s))return fail(s,'Finish or cancel the cycle before running a new clearance check.');
    return punch(s,{result:previewBond(s.assembly,settings(s))},'Virtual route evaluated; the assembly is unchanged.');
   case 'manualStart':{
    if(!ready(s)||panelOf(s).mode!=='manual')return fail(s,'Power on, seat the coupon and select MANUAL mode first.');
    if(toolLiftedOf(s))return fail(s,'Lower the manual Tool Lifter before bonding.');
    if(panelOf(s).stitchPending||panelOf(s).stitchCount)return fail(s,'Multi-contact Stitch execution is unavailable. Cancel the pending edit or remove extra channels for this two-contact fixture.');
    if(panelOf(s).clampOpen)return fail(s,'Close the wire-loading clamp before bonding.');
    if(!['reset','loop'].includes(s.phase)||a.poseReady===false||now<Math.max(s.headReadyAt,s.stageReadyAt))return fail(s,'Park the progressive control and settle the stage/head before pressing again.');
    if(Math.abs(feedError(s))>FEED_TOL_DEG)return fail(s,'Rotate the coupon into its selected feed direction before manual bonding.');
    const phase=s.phase==='loop'?'manualApproach2':'manualApproach1';
    if(!parkingClear(s,headTargetUm(s)))return fail(s,'The rotary wedge is not clear of the parking corridor.');
    return punch(s,{phase,panel:panelPatch(s,{channel:activeChannel(s,phase)}),stageEnvelope:pointEnvelope(totalOffset(s)),manualDemand:0,manualReadyAt:now,lastContact:false},'Manual Z held. Apply progressive pressure to approach the pad.');
   }
   case 'manualMove':{
    if(!isManualPhase(s.phase)||!ready(s)||panelOf(s).mode!=='manual'||!Number.isFinite(a.value)||a.value<0||a.value>1)
     return fail(s,'Use a held Manual Z control and normalized pressure from 0 to 1.');
    if(a.value===s.manualDemand)return fail(s,'Manual Z pressure unchanged.');
    if(isManualContact(s.phase)&&a.value>s.manualDemand)return fail(s,'The contact is already recorded. Back off this same control before the next contact.');
    const next={...s,manualDemand:a.value},height=manualHeight(next);
    if(isManualApproach(s.phase)&&a.value>s.manualDemand){
     if(now<s.stageReadyAt)return fail(s,'Settle the stage before descending.');
     if(height<searchHeight(s)-1e-8&&(a.poseReady===false||!centered(s)))return fail(s,'Fine-align the pad at the search waypoint before continuing the press.');
     if(!parkingClear(s,Math.max(0,height),s.stageEnvelope??pointEnvelope(totalOffset(s))))return fail(s,'Progressive descent or parking lift enters the authored rotary wedge keep-out envelope.');
    }
    return punch(s,{manualDemand:a.value,manualReadyAt:now+(a.value===1?520:320)},'Manual Z pressure '+Math.round(a.value*100)+'%.');
   }
   case 'manualContact':{
    // Contact follows deliberate continued pressure and a settled actual
    // rendered touchdown. A release alone can never create a bond.
    if(!ready(s)||panelOf(s).mode!=='manual'||panelOf(s).clampOpen||!isManualApproach(s.phase)||s.manualDemand!==1)
     return fail(s,'Continue the held Manual Z press to the touchdown position.');
    if(now<Math.max(s.manualReadyAt,s.stageReadyAt)||a.poseReady!==true||!centered(s)||!parkingClear(s,0,s.stageEnvelope??pointEnvelope(totalOffset(s))))
     return fail(s,'Wait for the actual Manual Z touchdown and selected pad alignment.');
    if(activeChannel(s)===0){
     const assembly=beginBond(s.assembly,settings(s));
     return punch(s,{assembly,phase:'manualContact1',result:null,lastContact:true},'First virtual contact recorded under continued Manual Z pressure. Back off to loop height.');
    }
    const result=previewBond(s.assembly,settings(s));
    if(!result.ok)return {...punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0}),manualDemand:0,manualReadyAt:0,result,headReadyAt:now+410},'Manual ribbon rejected; no assembly revision or conductive edge was created.'),ok:false};
    const assembly=finishBond(s.assembly,{toPadId:s.ids[1]});
    return punch(s,{assembly,phase:'manualContact2',result,receipt:assembly.bonds.at(-1),witnesses:[...s.witnesses,{bondId:assembly.bonds.at(-1).bondId,contactIds:[...s.ids],holderAngleDeg:s.turnDeg,feedErrorDeg:feedError(s)}],lastContact:true},'Second virtual contact completed under Manual Z pressure. One link committed; back off to reset.');
   }
   case 'manualRelease':{
    if(!isManualPhase(s.phase))return fail(s,'No progressive Manual Z control is held.');
    const phase=['manualContact1','manualApproach2'].includes(s.phase)?'loop':'reset';
    return punch(s,{phase,panel:panelPatch(s,{channel:phase==='loop'?1:0}),manualDemand:0,manualReadyAt:0,headReadyAt:now+410,lastContact:false},phase==='loop'?'Manual Z released; return to loop height.':'Manual Z released; return to reset.');
   }
   case 'press':{
    if(!ready(s))return fail(s,'Power on and seat the coupon.');
    if(toolLiftedOf(s))return fail(s,'Lower the manual Tool Lifter before bonding.');
    if(now<s.stageReadyAt||now<s.headReadyAt||a.poseReady===false)return fail(s,'Wait for the stage and head to settle.');
    if(!['reset','loop'].includes(s.phase))return fail(s,'The Semi Auto control is already held.');
    if(panelOf(s).mode!=='semi')return fail(s,'Manual Z mode is selected. Use the progressive Manual Z control, not Semi Auto.');
    if(panelOf(s).stitchPending||panelOf(s).stitchCount)return fail(s,'Multi-contact Stitch execution is unavailable. Cancel the pending edit or remove extra channels for this two-contact fixture.');
    if(panelOf(s).clampOpen)return fail(s,'Close the wire-loading clamp before bonding.');
    if(Math.abs(feedError(s))>FEED_TOL_DEG)return fail(s,'Rotate the coupon: first → second must face the feed line, not crosswise or reversed.');
    const phase=s.phase==='loop'?'search2':'search1',channel=activeChannel(s,phase);
    if(!parkingClear(s,searchHeight(s,phase)))return fail(s,'Search would lower the wedge into the keep-out. Move the stage to an unobstructed pad.');
    return punch(s,{phase,panel:panelPatch(s,{channel}),stageEnvelope:pointEnvelope(totalOffset(s)),lastContact:false,searchReadyAt:now+320},'At search height. Fine-align, then release the Multi Mouse.');
   }
   case 'release':{
    if(!s.phase.startsWith('search'))return fail(s,'Hold the Semi Auto control at search before releasing.');
    if(now<Math.max(s.searchReadyAt,s.stageReadyAt)||a.poseReady===false){
     return {...punch(s,{phase:s.phase==='search2'?'loop':'reset',panel:panelPatch(s,{channel:s.phase==='search2'?1:0}),lastContact:false,headReadyAt:now+400},'Released before search settled. Hold the Multi Mouse longer.'),ok:false};
    }
    const p=expected(s),error=projected(s).map((v,i)=>v-p.centerUm[i]);
    if(error.some((v,i)=>Math.abs(v)>Math.min(20,p.sizeUm[i]/4))){
     const resumed=s.phase==='search2'?'loop':'reset';
     return {...punch(s,{phase:resumed,panel:panelPatch(s,{channel:resumed==='loop'?1:0}),headReadyAt:now+400},'Pad not centered. Reposition and try again.'),ok:false};
    }
    if(!parkingClear(s,0,pointEnvelope(totalOffset(s)))){const phase=s.phase==='search2'?'loop':'reset';
     return {...punch(s,{phase,panel:panelPatch(s,{channel:phase==='loop'?1:0}),lastContact:false,headReadyAt:now+410},'Rotary touchdown or parking lift would enter the authored wedge keep-out envelope. No contact performed.'),ok:false};
    }
    if(s.phase==='search1'){
     const assembly=beginBond(s.assembly,settings(s));
     return punch(s,{assembly,phase:'loop',panel:panelPatch(s,{channel:1}),result:null,lastContact:true,headReadyAt:now+390},'First virtual bond recorded. Move to the second pad at loop height.');
    }
    const result=previewBond(s.assembly,settings(s));
    if(!result.ok){
     return {...punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0}),result,headReadyAt:now+410},'Ribbon rejected; no assembly revision or conductive edge was created.'),ok:false};
    }
    const assembly=finishBond(s.assembly,{toPadId:s.ids[1]});
    return punch(s,{assembly,phase:'reset',panel:panelPatch(s,{channel:0}),result,receipt:assembly.bonds.at(-1),witnesses:[...s.witnesses,{bondId:assembly.bonds.at(-1).bondId,contactIds:[...s.ids],holderAngleDeg:s.turnDeg,feedErrorDeg:feedError(s)}],lastContact:true,headReadyAt:now+430},'Second virtual bond complete. One link committed; wedge returned to reset.');
   }
   case 'cancel':
    return punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0,stitchPending:false}),manualDemand:0,manualReadyAt:0,result:null,lastContact:false,headReadyAt:now+410},'Cycle canceled; no tentative bond was committed.');
   default:return fail(s,'Unknown virtual action.');
  }
 }catch(e){
  if(a.type==='release'||a.type==='manualContact')return {...punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0}),manualDemand:0,manualReadyAt:0,...(a.type==='manualContact'?{headReadyAt:now+410}:{})},die(e)),ok:false};
  return fail(s,die(e));
 }
}
// Preserve the existing geometric reducer and all old action replay
// semantics. New program actions/witnesses are explicit and separately typed.
export function run(s,a){
 try{
  // Dedicated Search remains real during held Semi Auto alignment, while
  // a changing loop is intentionally refused for the fixed pending route.
  if(a?.type==='programKey'&&a.key==='search'&&(s.phase.startsWith('search')||s.phase==='loop'))a={type:'searchDelta',deltaUm:a.delta*5,now:a.now,poseReady:a.poseReady};
  else if(a?.type==='programKey'&&a.key==='loop'&&s.phase!=='reset')a={type:'loopDelta',deltaUm:a.delta*10,now:a.now};
  if(s.program?.dialog&&a?.type==='manualMode')return fail(s,'Confirm or escape the visible programming prompt before changing operation mode.');
  if(['programKey','programSave','programLoad','programAdopt'].includes(a?.type)){
   const now=a.now===undefined?0:a.now;
   if(!Number.isFinite(now)||now<0)return fail(s,'Invalid virtual control or clock.');
   const r=programTransition(s,a,panelOf(s));return punch(s,r.patch,r.notice);
  }
  if(['release','manualContact'].includes(a?.type)&&a.recordProgram!==undefined&&typeof a.recordProgram!=='boolean')return fail(s,'Invalid process-program witness flag.');
  if(['press','manualStart'].includes(a?.type)&&!programExecutable(s,panelOf(s)))
   return fail(s,'Resolve the program confirmation and use one two-contact wire. Multi-wire/Stitch schedules are programming-only in this fixture.');
  if(s.program&&['stitchRequest','stitchConfirm','stitchEscape'].includes(a?.type)&&s.program.config.wires.length>1)
   return fail(s,'Use the actual program cursor and Stitch/ESC keys for a multi-wire schedule.');
  const r=runGeometry(s,a);
  if(r.state===s)return r;
  let next=syncLegacyProgram(s,r.state,a,panelOf(s),panelOf(r.state));
  // Capture the actual per-contact program at the recorded contact event.
  // A legacy event without the new explicit witness flag contributes null,
  // never a guessed historical recipe or later slot configuration.
  if(r.ok&&['release','manualContact'].includes(a.type)){
   if(!s.assembly.pending&&next.assembly.pending&&a.recordProgram===true)
    next={...next,pendingProgram:processContact(s,panelOf(s),0)};
   if(next.assembly.revision>s.assembly.revision){
    const b=next.assembly.bonds.at(-1),first=s.pendingProgram??null;
    const second=a.recordProgram===true?processContact(s,panelOf(s),1):null;
    next={...next,programWitnesses:[...processReceipts(s),{bondId:b.bondId,first,second}],pendingProgram:null};
   }
  }
  if(!next.assembly.pending&&next.pendingProgram)next={...next,pendingProgram:null};
  return {...r,state:next};
 }catch(e){return fail(s,die(e));}
}
export {exportAssembly};
