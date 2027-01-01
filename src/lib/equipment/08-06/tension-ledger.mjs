// Detached two-leg teaching network. All lengths, stiffness, energy and
// reaction are dimensionless fictional quantities, not a machine setting.
export const key='bts.equipment.08-06.tension-review.v1';
export const schema='bts.dage.tension-review.v1';
export const modes=Object.freeze(['pull','lateral']),offsets=Object.freeze([-2,0,2]),steps=Object.freeze([0,1,2,3,4]);
const anchors=Object.freeze([Object.freeze({id:'A',xy:Object.freeze([-4,0])}),Object.freeze({id:'B',xy:Object.freeze([4,0])})]);
const valid=(a,v)=>typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0)&&a.includes(v);
export const initial=()=>({schema,equipment:'08-06',revision:0,mode:'pull',offset:0,step:0});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|mode|offset|step'||s.schema!==schema||s.equipment!=='08-06'||!Number.isSafeInteger(s.revision)||s.revision<0||Object.is(s.revision,-0)||!modes.includes(s.mode)||!valid(offsets,s.offset)||!valid(steps,s.step))throw TypeError('Invalid fictional spring record.');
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
 if(id==='mode'||id==='offset'||id==='step')n[id]=val;
 else if(id==='reset'){if(val!==undefined)throw TypeError('Unexpected restore argument.');return validate({...initial(),revision:n.revision})}
 else if(id==='step-minus'||id==='step-plus'){
  if(val!==undefined)throw TypeError('Unexpected step argument.');const i=steps.indexOf(s.step)+(id==='step-plus'?1:-1);if(i<0||i>=steps.length)throw RangeError('Fictional step limit reached.');n.step=steps[i]
 }else throw RangeError('Unsupported fictional spring action.');
 return validate(n)
}
const zero=v=>Object.is(v,-0)?0:v;
export function measure(mode,offset,step){
 if(!modes.includes(mode)||!valid(offsets,offset)||!valid(steps,step))throw TypeError('Invalid fictional geometry.');
 const d=step/2,reference=[offset,3],node=[offset+(mode==='lateral'?d:0),3+(mode==='pull'?d:0)],axis=mode==='pull'?[0,1]:[1,0];
 const legs=anchors.map(a=>{
  const [ax,ay]=a.xy,dx=node[0]-ax,dy=node[1]-ay,rest=Math.hypot(reference[0]-ax,reference[1]-ay),length=Math.hypot(dx,dy),extension=Math.max(0,length-rest);
  const reaction=[zero(-extension*dx/length),zero(-extension*dy/length)];
  return {id:a.id,anchor:[ax,ay],rest,length,extension,slack:length<rest,energy:.5*extension*extension,reaction}
 });
 const reaction=[zero(legs[0].reaction[0]+legs[1].reaction[0]),zero(legs[0].reaction[1]+legs[1].reaction[1])],axisResistance=zero(-(reaction[0]*axis[0]+reaction[1]*axis[1])),energy=legs.reduce((e,l)=>e+l.energy,0);
 return {reference,node,axis,displacement:d,legs,reaction,axisResistance,energy}
}
export function solve(s){
 s=validate(s);const r=measure(s.mode,s.offset,s.step);
 return {...r,curve:steps.map(step=>{const x=measure(s.mode,s.offset,step);return {step,displacement:x.displacement,energy:x.energy,axisResistance:x.axisResistance}}),
 model:'Two independent tension-only unit springs; extension = max(0, length - reference length), energy = sum(extension^2 / 2), restoring reaction = negative energy gradient.',
 scope:'Fictional geometric elasticity comparison. Lateral displacement is not an installed shear cartridge or a shear-fracture model. No real force, dimensions, strength, rupture, calibration, load, material, test speed, procedure, machine control or measured result.',
 measured:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.dage.tension-report.v1',equipment:s.equipment,revision:s.revision,parameters:{mode:s.mode,offset:s.offset,step:s.step},...solve(s),note:'Derived educational report, not a portable state or physical result.'}}
export const targets=Object.freeze(Object.fromEntries([
 ...modes.map(m=>['Mode '+m,Object.freeze(['mode',m])]),
 ...offsets.map(x=>['Offset '+x,Object.freeze(['offset',x])]),
 ...['step-minus','step-plus','reset'].map(k=>['Key '+k,Object.freeze([k])])
]));
