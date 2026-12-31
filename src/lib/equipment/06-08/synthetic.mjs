// A bounded, dimensionless teaching circuit. Not Fluigent firmware, calibration or a fluid recipe.
export const schema='bts.flowez.synthetic.v1';
export const key='bts.equipment.06-08.synthetic.v1';
export const profiles=Object.freeze({reachable:Object.freeze({r1:1,r2:2,target:0.2}),limited:Object.freeze({r1:3,r2:2,target:0.9}),alternate:Object.freeze({r1:2,r2:1,target:0.2})});
export const initial=()=>({schema,revision:0,profile:'reachable',mode:'flow',sensor:true,target:0.2,pressure:1});
const keys=Object.keys(initial()).sort().join('|');
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).sort().join('|')!==keys||s.schema!==schema||
 !Number.isSafeInteger(s.revision)||s.revision<0||typeof s.profile!=='string'||!Object.hasOwn(profiles,s.profile)||
 !['flow','pressure'].includes(s.mode)||typeof s.sensor!=='boolean'||
 !Number.isFinite(s.target)||s.target<0||s.target>1||!Number.isFinite(s.pressure)||s.pressure<0||s.pressure>1||
 (s.mode==='flow'&&!s.sensor))throw Error('Invalid synthetic state');
 return {schema:s.schema,revision:s.revision,profile:s.profile,mode:s.mode,sensor:s.sensor,target:s.target===0?0:s.target,pressure:s.pressure===0?0:s.pressure};
}
export const encode=s=>JSON.stringify(validate(s));
export function decode(raw){if(typeof raw!=='string'||raw.length>1024)throw Error('Invalid state bytes');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw Error('Noncanonical state bytes');return s;}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw Error('Revision exhausted');
 let n={...s,revision:s.revision+1};
 switch(action){
 case 'profile':if(typeof value!=='string'||!Object.hasOwn(profiles,value))throw Error('Unknown fixture');n.profile=value;n.target=profiles[value].target;break;
 case 'mode':if(!['flow','pressure'].includes(value)||value==='flow'&&!s.sensor)throw Error('Flow feedback requires a sensor');n.mode=value;break;
 case 'sensor':if(typeof value!=='boolean')throw Error('Invalid sensor');n.sensor=value;if(!value)n.mode='pressure';break;
 case 'target':n.target=value;break;
 case 'pressure':n.pressure=value;break;
 case 'zero':n.mode='pressure';n.pressure=0;break;
 case 'reset':n={...initial(),revision:n.revision};break;
 default:throw Error('Unknown synthetic action');
 }
 return validate(n);
}
// Resistances in series, P=Q(R1+R2), ideal outlet=0. Controller integral update with fixed normalized gain.
// Samples are computational steps, not seconds. The plant is algebraic, no measured dynamics.
export function solve(s){
 s=validate(s);const {r1,r2}=profiles[s.profile],R=r1+r2,cap=1;
 const rows=[];let p=s.mode==='pressure'?s.pressure:0;
 for(let i=0;i<=60;i++){
  const q=p/R, residual=s.target-q, limited=s.mode==='flow'&&p===cap&&residual>1e-9;
  rows.push({i,p,q,node:q*r2,error:s.mode==='flow'?residual:null,limited});
  if(s.mode==='flow')p=Math.max(0,Math.min(cap,p+0.65*R*residual));
 }
 return {schema:'bts.flowez.synthetic.trace.v1',fixture:s.profile,mode:s.mode,sensor:s.sensor,r1,r2,cap,
  target:s.mode==='flow'?s.target:null,rows,final:rows.at(-1),settled:s.mode==='flow'?Math.abs(rows.at(-1).error)<=1e-6:null,
  measured:false,calibrated:false,realDevice:false};
}
