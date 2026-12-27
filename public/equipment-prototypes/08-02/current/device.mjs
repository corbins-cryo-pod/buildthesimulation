import {createExample,createAssembly,beginBond,finishBond,cancelBond,previewBond,exportAssembly} from './engine.mjs';
export const STOCK='ribbon-25x127', SEARCH_UM=90, FEED_TOL_DEG=8;
export const LOW_RESET_UM=6600,HIGH_RESET_UM=12700;
// Explicit two-channel virtual program. No calibrated force or ultrasonic
// power/time settings are invented. Missing panel in earlier v2 runs maps
// to the original fixed 90µm/Semi Auto/low-reset fixture.
export const defaultPanel=(phase='reset')=>({mode:'semi',searchUm:[SEARCH_UM,SEARCH_UM],channel:['loop','search2'].includes(phase)?1:0,
 resetHigh:false,light:false,clampOpen:false});
export const panelOf=s=>s.panel??defaultPanel(s.phase);
export const activeChannel=(s,phase=s.phase)=>phase==='search1'?0:phase==='search2'||phase==='loop'?1:panelOf(s).channel;
export const searchHeight=(s,phase=s.phase)=>panelOf(s).searchUm[activeChannel(s,phase)];
export const resetHeight=s=>panelOf(s).resetHigh?HIGH_RESET_UM:LOW_RESET_UM;
const panelPatch=(s,patch)=>({...panelOf(s),...patch});
const rotate=(v,deg)=>{const t=deg*Math.PI/180,c=Math.cos(t),s=Math.sin(t);return [c*v[0]-s*v[1],s*v[0]+c*v[1]];};
const die=e=>e?.message??String(e);
export const state=(spec=createExample())=>{
 const assembly=createAssembly(spec),input=assembly.input,ids=input.pads.map(p=>p.id);
 if(ids.length<2)throw Error('The virtual fixture needs at least two pads.');
 const ctr=input.pads[0].centerUm.slice(0,2).map((_,i)=>(Math.min(...input.pads.map(p=>p.centerUm[i]))+Math.max(...input.pads.map(p=>p.centerUm[i])))/2);
 if(input.pads.some(p=>Math.abs(p.centerUm[2])>1e-9||p.centerUm.slice(0,2).some((v,i)=>Math.abs(v-ctr[i])+p.sizeUm[i]/2>1800)))throw Error('Use flat pads within the virtual 3.6 mm aiming area.');
 if(input.keepouts.some(o=>o.minUm.some((v,i)=>Math.abs(v-ctr[i])>1900)||o.maxUm.some((v,i)=>Math.abs(v-ctr[i])>1900)||o.topUm<0||o.topUm>500))throw Error('A keep-out exceeds the virtual holder envelope.');
 return {assembly,ids:[ids[0],ids[1]],ctr,panel:defaultPanel(),power:false,mounted:false,turnDeg:90,witnesses:[],phase:'reset',offset:[0,0],apex:160,result:null,receipt:null,stamp:0,stageReadyAt:0,searchReadyAt:0,headReadyAt:0,lastContact:false};
};
const punch=(s,patch={},notice='')=>({state:{...s,...patch,stamp:s.stamp+1},notice,ok:true});
const fail=(s,notice)=>({state:s,notice,ok:false});
export function settings(s){return {fromPadId:s.ids[0],toPadId:s.ids[1],loopHeightUm:s.apex,stockId:STOCK};}
export const projected=s=>s.ctr.map((v,i)=>v-rotate(s.offset,-s.turnDeg)[i]);
export function feedError(s){
 const [a,b]=s.ids.map(id=>pad(s,id)),v=rotate([b.centerUm[0]-a.centerUm[0],b.centerUm[1]-a.centerUm[1]],s.turnDeg);
 return Math.atan2(-v[0],v[1])*180/Math.PI;
}
const pads=s=>s.assembly.input.pads;
export const pad=(s,id)=>pads(s).find(p=>p.id===id);
const ready=s=>s.mounted&&s.power;
const locked=s=>['search1','search2','loop'].includes(s.phase);
const expected=s=>pad(s,s.phase==='search2'||s.phase==='loop'?s.ids[1]:s.ids[0]);
const searchClear=(s,xy,height=searchHeight(s))=>{
 // The branch deliberately tests a virtual swept aiming region, not machine safety.
 const [x,y]=xy;return !s.assembly.input.keepouts.some(o=>o.topUm>height&&x>=o.minUm[0]-65&&x<=o.maxUm[0]+65&&y>=o.minUm[1]-65&&y<=o.maxUm[1]+65);
};
function jogSafe(s,q){
 const p=projected(s),v=s.ctr.map((c,i)=>c-rotate(q,-s.turnDeg)[i]);
 if(!s.phase.startsWith('search'))return true;
 if(!searchClear(s,v))return false;
 // Slab intersection of the path against the authored 65 µm guard.
 return !s.assembly.input.keepouts.some(o=>{
  if(o.topUm<=searchHeight(s))return false;
  let lo=0,hi=1;
  for(let i=0;i<2;i++){
   const m=65,a=o.minUm[i]-m,b=o.maxUm[i]+m,d=v[i]-p[i];
   if(d===0){if(p[i]<a||p[i]>b)return false;continue;}
   const u0=(a-p[i])/d,u1=(b-p[i])/d;lo=Math.max(lo,Math.min(u0,u1));hi=Math.min(hi,Math.max(u0,u1));
  }
  return lo<=hi;
 });
}
export function run(s,a){
 const now=a?.now===undefined?0:a.now;
 try{
  if(!a||typeof a.type!=='string'||!Number.isFinite(now)||now<0)return fail(s,'Invalid virtual control or clock.');
  if(a.type==='jog'&&(!Array.isArray(a.step)||a.step.length!==2||a.step.some(x=>!Number.isFinite(x)||Math.abs(x)>14000)))return fail(s,'Invalid fine-stage jog.');
  if(a.type==='aim'&&![0,1].includes(a.index))return fail(s,'Choose the first or second pad.');
  if(a.type==='release'&&a.poseReady!==undefined&&typeof a.poseReady!=='boolean')return fail(s,'Invalid pose confirmation.');
  switch(a.type){
   case 'replace':return punch(s,state(a.input),'Pad map loaded; seat its coupon.');
   case 'power':if(locked(s))return fail(s,'Cancel the cycle before changing power.');return punch(s,{power:!s.power},s.power?'Virtual panel off.':'Virtual panel on. Seat the inert coupon.');
   case 'mount':
    if(!s.power||locked(s)||now<s.headReadyAt)return fail(s,'Power on and return the raised head to reset before moving the coupon.');
    return punch(s,{mounted:!s.mounted,offset:[0,0],phase:'reset',result:null},s.mounted?'Coupon removed; accepted links remain in its assembly.':'Coupon seated. Align the first pad.');
   case 'channelStep':{
    if(!s.power||locked(s)||![1,-1].includes(a.delta))return fail(s,'Select a bond-channel screen while powered and at reset.');
    const channel=Math.max(0,Math.min(1,panelOf(s).channel+a.delta));
    return punch(s,{panel:panelPatch(s,{channel})},'Bond '+(channel+1)+' virtual channel screen.');
   }
   case 'searchDelta':{
    if(!s.power||![5,-5].includes(a.deltaUm))return fail(s,'Power on to use the Search key (5 µm teaching increments).');
    const channel=activeChannel(s),p=panelOf(s),value=p.searchUm[channel]+a.deltaUm;
    if(value<75||value>100)return fail(s,'This virtual search fixture supports 75–100 µm.');
    const held=s.phase.startsWith('search');
    if(held&&(now<Math.max(s.searchReadyAt,s.stageReadyAt)||!searchClear(s,projected(s),value)))
     return fail(s,'Settle the stage and clear the authored search region before changing a held search height.');
    const searchUm=[...p.searchUm];searchUm[channel]=value;
    return punch(s,{panel:panelPatch(s,{searchUm,channel}),...(held?{searchReadyAt:now+320}:{})},
     'Bond '+(channel+1)+' search set to '+value+' µm.');
   }
   case 'manualMode':{
    if(!s.power||locked(s))return fail(s,'Select Manual Z or Semi Auto while powered and at reset.');
    const mode=panelOf(s).mode==='semi'?'manual':'semi';
    return punch(s,{panel:panelPatch(s,{mode})},mode==='manual'?'Manual Z mode selected. Progressive contact is not yet modeled; Semi Auto is disabled.':'Semi Auto selected.');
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
   case 'rotate':{
    if(!ready(s)||locked(s)||now<s.headReadyAt)return fail(s,'Rotate a seated coupon only with the head at reset.');
    if(!Number.isFinite(a.value)||Math.abs(a.value)>360)return fail(s,'Use a holder angle from −360° to +360°.');
    const turn=(a.value%360+360)%360;
    return punch(s,{turnDeg:turn,offset:[0,0],result:null,stageReadyAt:now+230},'Coupon rotated. Reposition the first pad.');
   }
   case 'height':case 'loopDelta':{
    // The OEM dedicated loop keys are also usable during operation; this
    // two-contact teaching model holds the actual pending route fixed until
    // its per-channel re-evaluation is implemented. Refuse rather than
    // silently changing its displayed apex while committing an old receipt.
    if(locked(s))return fail(s,a.type==='height'?'Finish or cancel the cycle before changing the loop.':'Finish or cancel the cycle before using Loop keys in this virtual fixture.');
    if(a.type==='loopDelta'&&(!s.power||![10,-10].includes(a.deltaUm)))return fail(s,'Power on to use the physical Loop key (10 µm teaching increments).');
    const value=a.type==='loopDelta'?s.apex+a.deltaUm:a.value;
    if(!Number.isFinite(value)||value<70||value>400)return fail(s,'Loop height must be between 70 and 400 µm for this virtual fixture.');
    return punch(s,{apex:value,result:null},'Loop height set to '+value+' µm.');
   }
   case 'aim':case 'jog':{
    if(!ready(s))return fail(s,'Power on and seat the coupon before moving the stage.');
    if(now<s.headReadyAt)return fail(s,'Wait for the head to settle before moving the stage.');
    const q=a.type==='jog'?s.offset.map((v,i)=>v+a.step[i]):rotate(s.ctr.map((v,i)=>v-pad(s,s.ids[a.index]).centerUm[i]),s.turnDeg);
    if(q.some(x=>Math.abs(x)>7000)||!jogSafe(s,q))return fail(s,'Lift the wedge or move with the raised head; the search-height path enters a keep-out.');
    return punch(s,{offset:q,stageReadyAt:now+230},'Fine stage positioned.');
   }
   case 'trial':
    if(!s.mounted)return fail(s,'Seat the coupon before checking the route.');
    if(locked(s))return fail(s,'Finish or cancel the cycle before running a new clearance check.');
    return punch(s,{result:previewBond(s.assembly,settings(s))},'Virtual route evaluated; the assembly is unchanged.');
   case 'press':{
    if(!ready(s))return fail(s,'Power on and seat the coupon.');
    if(now<s.stageReadyAt||now<s.headReadyAt)return fail(s,'Wait for the stage and head to settle.');
    if(!['reset','loop'].includes(s.phase))return fail(s,'The Semi Auto control is already held.');
    if(panelOf(s).mode!=='semi')return fail(s,'Manual Z mode is selected. Actual progressive contact is not yet modeled.');
    if(panelOf(s).clampOpen)return fail(s,'Close the wire-loading clamp before bonding.');
    if(Math.abs(feedError(s))>FEED_TOL_DEG)return fail(s,'Rotate the coupon: first → second must face the feed line, not crosswise or reversed.');
    const phase=s.phase==='loop'?'search2':'search1',channel=activeChannel(s,phase);
    if(!searchClear(s,projected(s),searchHeight(s,phase)))return fail(s,'Search would lower the wedge into the keep-out. Move the stage to an unobstructed pad.');
    return punch(s,{phase,panel:panelPatch(s,{channel}),lastContact:false,searchReadyAt:now+320},'At search height. Fine-align, then release the Multi Mouse.');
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
    return punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0}),result:null,lastContact:false,headReadyAt:now+410},'Cycle canceled; no tentative bond was committed.');
   default:return fail(s,'Unknown virtual action.');
  }
 }catch(e){
  if(a.type==='release')return {...punch(s,{assembly:cancelBond(s.assembly),phase:'reset',panel:panelPatch(s,{channel:0})},die(e)),ok:false};
  return fail(s,die(e));
 }
}
export {exportAssembly};
