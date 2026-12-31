// 04-05 | Diener Nano | engineering demonstrator, never a tool recipe.
// All time, pressure, dose and material-state values are dimensionless illustrative units.
export const SCHEMA='bts.diener-nano.04-05.v2';
export const CANDIDATE='04-05-local-candidate-v2';
export const LEGACY_SCHEMA='bts.diener-nano.04-05.v1';
export const LEGACY_CANDIDATE='04-05-local-candidate-v1';
export const NUMERIC=Object.freeze({scale:1000000000,pressureFloor:50000000,pumpFactor:726149037,ventFactor:755783741,residueFactor:923116346,rounding:'integer-floor',units:'illustrative normalized'});
export const LIMITS=Object.freeze({geometryValid:false,physicalQuestVerified:false,processQualified:false,
  pressureCalibration:false,plasmaUniformityVerified:false,sourceControlMappingVerified:false,measuredSurfaceChange:false});
export const PLATES=Object.freeze({
  1:Object.freeze({role:'ground',loadable:false}),
  2:Object.freeze({role:'direct',loadable:true,clearanceMm:24,y:1.13}),
  3:Object.freeze({role:'ground mesh',loadable:false}),
  4:Object.freeze({role:'floating mesh',loadable:true,clearanceMm:28,y:1.036})});
export const COUPON=Object.freeze({id:'NANO-DEMO-01',material:'virtual organic residue / inert laminate',lengthMm:40,widthMm:20,thicknessMm:2,hookMm:3});
export const CAP=4096, START_RESERVE=128, IGNITE_RESERVE=96;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
export const clone=x=>JSON.parse(JSON.stringify(x));
export const start=()=>({revision:0,door:'closed',sealChecked:false,location:'rack',plate:null,tilt:30,
  mode:'ambient',p:1,requestDose:24,cycleDose:0,totalDose:0,surface:{coverage:1,history:[]},
  workpiece:{...COUPON},events:[],last:'Cold inspection'});
export function clearance(plate,tilt){
  if(!Object.hasOwn(PLATES,plate)||!PLATES[plate].loadable||!Number.isFinite(tilt)||tilt<0||tilt>90)throw Error('Unsupported plate or tilt');
  const a=Math.min(Math.atan2(COUPON.lengthMm,COUPON.thicknessMm),tilt*Math.PI/180);
  const requiredMm=COUPON.lengthMm*Math.sin(a)+COUPON.thicknessMm*Math.cos(a)+COUPON.hookMm;
  const marginMm=PLATES[plate].clearanceMm-requiredMm;
  return {requiredMm,marginMm,pass:marginMm>1e-9};
}
function validAction(a){
  if(!a||Object.getPrototypeOf(a)!==Object.prototype||typeof a.type!=='string')return false;
  const keys=Object.keys(a).sort().join(',');
  return (['door','seal','transfer','pump','ignite','stop','vent','tick','recover'].includes(a.type)&&keys==='type')||
    (a.type==='plate'&&keys==='plate,type'&&[2,4].includes(a.plate))||
    (a.type==='tilt'&&keys==='degrees,type'&&Number.isFinite(a.degrees)&&a.degrees>=0&&a.degrees<=90)||
    (a.type==='dose'&&keys==='steps,type'&&Number.isInteger(a.steps)&&a.steps>=1&&a.steps<=60);
}
const exp=Math.exp;
// Version 2 integer-factor recurrence. No tolerance, no unverified recipe.
const unit=x=>BigInt(Math.round(x*NUMERIC.scale));
const display=x=>Number(x)/NUMERIC.scale;
const product=(x,f)=>x*BigInt(f)/BigInt(NUMERIC.scale);
const pumpPressure=p=>display(BigInt(NUMERIC.pressureFloor)+product(unit(p)-BigInt(NUMERIC.pressureFloor),NUMERIC.pumpFactor));
const ventPressure=p=>display(BigInt(NUMERIC.scale)-product(BigInt(NUMERIC.scale)-unit(p),NUMERIC.ventFactor));
const nextCoverage=c=>display(product(unit(c),NUMERIC.residueFactor));
function ventSteps(p){
  let n=0;
  do {p=ventPressure(p);n++;}while(p<0.99&&n<64);
  return n;
}
function unloadSteps(s){
  if(s.location==='rack')return s.door==='open'?1:0;
  return (s.door==='closed'?1:0)+(clearance(s.plate,s.tilt).pass?0:1)+1+1;
}
export function recoveryBudget(s){
  const unloaded=unloadSteps(s);
  if(s.mode==='ambient')return unloaded;
  const vent=ventSteps(s.p)+unloaded;
  if(s.mode==='venting')return vent;
  if(['pumping','exposure'].includes(s.mode))return 2+vent;
  return 1+vent;
}
export const hasSafeCapacity=s=>s.revision+recoveryBudget(s)<=CAP;
function reduce(state,action,legacyReplay=false) {
  const fail=reason=>({ok:false,reason,state});
  if(!validAction(action))return fail('Invalid command');
  if(state.events.length>=CAP)return fail('Journal full: export and preserve this session');
  if(!legacyReplay&&((action.type==='pump'&&CAP-state.revision<START_RESERVE)||(action.type==='ignite'&&CAP-state.revision<IGNITE_RESERVE)))
    return fail('Journal reserve required before a new virtual process; retrieve and export instead');
  const s=clone(state);
  const ambient=s.mode==='ambient'&&s.p===1;
  switch(action.type){
    case 'door':
      if(!ambient)return fail('Door stays locked outside ambient state');
      if(s.door==='closed'){s.door='open';s.sealChecked=false;}
      else{s.door='closed';s.sealChecked=false;} break;
    case 'seal':
      if(!ambient||s.door!=='closed')return fail('Close door before virtual seal check');
      s.sealChecked=true;break;
    case 'plate':
      if(!ambient||s.door!=='open'||s.location!=='rack')return fail('Select a vacant plate with door open');
      s.plate=action.plate;break;
    case 'tilt':
      if(!ambient||s.door!=='open')return fail('Set transfer tilt with ambient chamber open');
      s.tilt=action.degrees;break;
    case 'transfer':{
      if(!ambient||s.door!=='open'||s.plate===null)return fail('Open ambient chamber and select a carrier');
      const g=clearance(s.plate,s.tilt);
      if(!g.pass)return fail('Swept height exceeds clearance: '+g.marginMm.toFixed(3)+' mm');
      s.location=s.location==='rack'?'plate':'rack';break;
    }
    case 'dose':
      if(!['ambient','ready'].includes(s.mode))return fail('Stop active cycle before changing virtual exposure');
      s.requestDose=action.steps;break;
    case 'pump':
      if(!ambient||s.door!=='closed'||!s.sealChecked||s.location!=='plate')return fail('Load coupon and check closed chamber before virtual evacuation');
      s.mode='pumping';s.cycleDose=0;break;
    case 'ignite':
      if(s.mode!=='ready'||s.door!=='closed'||!s.sealChecked||s.location!=='plate')return fail('Virtual evacuation must be completed before exposure');
      s.mode='exposure';s.cycleDose=0;break;
    case 'stop':
      if(!['pumping','ready','exposure','venting'].includes(s.mode))return fail('No active process');
      if(s.mode==='exposure')s.surface.history.push({status:'interrupted',totalDose:s.totalDose,coverage:s.surface.coverage,plate:s.plate});
      s.mode='hold';break;
    case 'vent':
      if(!['hold','ready','exhausted'].includes(s.mode))return fail('Stop exposure first; virtual vent begins only at rest');
      s.mode='venting';break;
    case 'recover':
      if(!['pumping','exposure','venting'].includes(s.mode))return fail('No active operation to recover');
      if(s.mode==='exposure')s.surface.history.push({status:'interrupted',totalDose:s.totalDose,coverage:s.surface.coverage,plate:s.plate});
      s.mode='hold';break;
    case 'tick':
      if(s.mode==='pumping'){
        s.p=legacyReplay?0.05+(s.p-0.05)*exp(-0.32):pumpPressure(s.p);
        if(s.p<=0.06)s.mode='ready';
      }else if(s.mode==='exposure'){
        s.cycleDose++;s.totalDose++;s.surface.coverage=legacyReplay?exp(-0.08*s.totalDose):nextCoverage(s.surface.coverage);
        if(s.cycleDose===s.requestDose){
          s.mode='exhausted';s.surface.history.push({status:'completed',totalDose:s.totalDose,coverage:s.surface.coverage,plate:s.plate});
        }
      }else if(s.mode==='venting'){
        s.p=legacyReplay?1-(1-s.p)*exp(-0.28):ventPressure(s.p);
        if(s.p>=0.99){s.p=1;s.mode='ambient';}
      }else return fail('Virtual clock stopped');
      break;
  }
  s.p=clamp(s.p,0,1);s.revision++;s.last=action.type;
  s.events.push({...clone(action),seq:s.revision});
  if(!legacyReplay&&!hasSafeCapacity(s))return fail('Journal reserve needed for controlled recovery, vent and retrieval');
  return {ok:true,state:s};
}
export const dispatch=(state,action)=>reduce(state,action);
export const envelope=s=>({schema:SCHEMA,candidate:CANDIDATE,numeric:NUMERIC,limitations:LIMITS,events:clone(s.events),snapshot:clone(s)});
function restoreFormat(raw,legacy){
  if(!raw||Object.getPrototypeOf(raw)!==Object.prototype||raw.schema!==(legacy?LEGACY_SCHEMA:SCHEMA)||raw.candidate!==(legacy?LEGACY_CANDIDATE:CANDIDATE)||
    (!legacy&&JSON.stringify(raw.numeric)!==JSON.stringify(NUMERIC))||
    JSON.stringify(raw.limitations)!==JSON.stringify(LIMITS)||!Array.isArray(raw.events)||raw.events.length>CAP)
    throw Error('Not a compatible virtual 04-05 export');
  let s=start();
  for(const entry of raw.events){
    const {seq,...a}=entry;
    if(seq!==s.revision+1)throw Error('Noncontiguous sequence');
    const r=reduce(s,a,legacy);if(!r.ok)throw Error('Replay refused: '+r.reason);
    s=r.state;
  }
  if(JSON.stringify(s)!==JSON.stringify(raw.snapshot))throw Error('Snapshot does not agree with replay');
  return s;
}
export const restore=raw=>restoreFormat(raw,false);
export const restoreLegacy=raw=>restoreFormat(raw,true);
