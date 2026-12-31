// Independent dimensionless series-compliance teaching comparison, not instrument settings.
export const FIXTURE='BTS-DIMENSIONLESS-SERIES-COMPLIANCE-A';
export const RATIOS=Object.freeze([.25,1,4,16]),STEPS=20;
const valid=(r,n)=>RATIOS.includes(r)&&Number.isSafeInteger(n)&&n>=0&&n<=STEPS;
export function comparison(ratio,step){
 if(!valid(ratio,step))throw RangeError('Unknown normalized comparison');
 const samples=Array.from({length:STEPS+1},(_,i)=>{
  const total=i/STEPS,beam=total/(1+ratio),spring=total-beam;
  // ks=1, kb=ratio; F normalized by ks times unit contact stroke.
  const load=spring,beamLoad=ratio*beam;
  return {step:i,total,beam,spring,load,beamLoad,balanceResidual:load-beamLoad,
   displacementResidual:total-(spring+beam),apparentSlope:ratio/(1+ratio),recoveredSlope:spring===0?null:load/spring};
 });
 return {fixture:FIXTURE,scope:'Independent ideal linear spring comparison; dimensionless, contact already established.',ratio,step,samples,current:samples[step]};
}
