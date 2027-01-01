// Discrete numerical comparison only. No gas, vacuum, units, rates or machine operation.
export const key='bts.equipment.08-09.comparison-review.v1',schema='bts.hlt160.comparison-review.v1';
export const modes=Object.freeze(['low','near','high']),offsets=Object.freeze([-2,0,2]),steps=Object.freeze([0,1,2,3,4]);
const valid=(a,v)=>typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0)&&a.includes(v);
const cards=Object.freeze({low:Object.freeze([3,4,4,5,4]),near:Object.freeze([7,8,9,8,8]),high:Object.freeze([11,12,13,12,12])});
export const initial=()=>({schema,equipment:'08-09',revision:0,mode:'low',offset:0,step:0});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|mode|offset|step'||s.schema!==schema||s.equipment!=='08-09'||!Number.isSafeInteger(s.revision)||s.revision<0||Object.is(s.revision,-0)||!modes.includes(s.mode)||!valid(offsets,s.offset)||!valid(steps,s.step))throw TypeError('Invalid fictional comparison record.');
 return {...s}
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical state.');return s}
export function decodeBytes(b){
 if(!(b instanceof Uint8Array)||b.byteLength>2048)throw TypeError('Invalid import bytes.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),copy=new TextEncoder().encode(raw);
 if(copy.length!==b.length||!copy.every((v,i)=>v===b[i]))throw TypeError('Encoding mismatch.');return decode(raw)
}
export function transition(s,id,val){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(['mode','offset','step'].includes(id))n[id]=val;
 else if(id==='reset'){if(val!==undefined)throw TypeError('Unexpected restore argument.');return validate({...initial(),revision:n.revision})}
 else if(id==='step-minus'||id==='step-plus'){
  if(val!==undefined)throw TypeError('Unexpected step argument.');const i=steps.indexOf(s.step)+(id==='step-plus'?1:-1);if(i<0||i>=steps.length)throw RangeError('Fictional window limit reached.');n.step=steps[i]
 }else throw RangeError('Unsupported fictional comparison action.');
 return validate(n)
}
function classify(total,count){return total+count<8*count?'Below reference':total-count>8*count?'Above reference':'Overlaps reference'}
export function measure(mode,offset,step){
 if(!modes.includes(mode)||!valid(offsets,offset)||!valid(steps,step))throw TypeError('Invalid fictional comparison.');
 const nominal=cards[mode],raw=nominal.map(x=>x+offset+3),baseline=offset+3,corrected=raw.map(x=>x-baseline);
 const count=step+1,total=corrected.slice(0,count).reduce((a,b)=>a+b,0),mean=total/count,lower=(total-count)/count,upper=(total+count)/count;
 return {baseline,count,total,mean,lower,upper,decision:classify(total,count),rows:corrected.map((value,i)=>({index:i+1,raw:raw[i],baseline,corrected:value,included:i<count})),intervalHalfWidth:1,reference:8}
}
export function solve(s){s=validate(s);return {...measure(s.mode,s.offset,s.step),curve:steps.map(step=>{const x=measure(s.mode,s.offset,step);return {step,count:x.count,mean:x.mean,lower:x.lower,upper:x.upper,decision:x.decision}}),model:'Five predeclared integer samples plus synthetic baseline. Exact subtraction followed by the selected prefix mean and fixed illustrative ±1 interval; strict interval relation to reference eight.',scope:'Dimensionless fictional arithmetic only. No actual detector signal, gas or vacuum handling, calibration, measurement, settings, procedure, time, physical units or material qualification.',measured:false,calibrated:false}}
export function report(s){s=validate(s);return {schema:'bts.hlt160.comparison-report.v1',equipment:s.equipment,revision:s.revision,parameters:{mode:s.mode,offset:s.offset,step:s.step},...solve(s),note:'Derived fictional comparison, not a portable state or physical result.'}}
export const targets=Object.freeze(Object.fromEntries([...modes.map(m=>['Mode '+m,Object.freeze(['mode',m])]),...offsets.map(x=>['Offset '+x,Object.freeze(['offset',x])]),...['step-minus','step-plus','reset'].map(k=>['Key '+k,Object.freeze([k])])]));
