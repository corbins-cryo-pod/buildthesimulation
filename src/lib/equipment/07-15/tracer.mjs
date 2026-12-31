// Fictional circular accounting graph. No physical dimensions, speed, time,
// biological material, growth, diffusion coefficients or instrument coupling.
export const key='bts.equipment.07-15.tracer-ring.v1',schema='bts.rccs4d.abstract-tracer.v1';
export const sectors=Object.freeze(Array.from({length:8},(_,i)=>'S'+(i+1)));
export const rules=Object.freeze(['carry','share']);
export const maxStep=12;
export const initial=()=>({schema,equipment:'07-15',revision:0,seed:'S1',rule:'carry',step:0});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|seed|rule|step'||s.schema!==schema||s.equipment!=='07-15'||!Number.isSafeInteger(s.revision)||s.revision<0||!sectors.includes(s.seed)||!rules.includes(s.rule)||!Number.isInteger(s.step)||s.step<0||s.step>maxStep)throw TypeError('Invalid fictional tracer state.');
 return {...s};
}
export const encode=s=>JSON.stringify(validate(s));
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical state.');return s}
export function decodeBytes(bytes){if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw TypeError('Invalid import bytes.');const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch.');return decode(raw)}
export function transition(s,action,value){s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');const n={...s,revision:s.revision+1};
 if(action==='seed'){n.seed=value;n.step=0}else if(action==='rule'){n.rule=value;n.step=0}else if(action==='step'){if(value!==undefined||s.step===maxStep)throw RangeError('No further abstract step.');n.step++}
 else if(action==='reset'){if(value!==undefined)throw TypeError('Unexpected reset value.');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported tracer action.');
 return validate(n)
}
export function evolve(seed,rule,steps){
 if(!sectors.includes(seed)||!rules.includes(rule)||!Number.isInteger(steps)||steps<0||steps>maxStep)throw RangeError('Invalid abstract graph input.');
 let a=sectors.map(id=>id===seed?1:0);const history=[a];
 // Carry: cyclic permutation; Share: same permutation followed by symmetric
 // half-self, quarter-left, quarter-right accounting. Binary rational values
 // are exact within the fixed 12-step domain; no time/transport coefficient.
 for(let n=0;n<steps;n++){const b=a.map((_,i)=>a[(i+7)%8]);
  a=rule==='carry'?b:b.map((v,i)=>v/2+b[(i+7)%8]/4+b[(i+1)%8]/4);
  if(a.some(x=>x<0||x>1)||a.reduce((sum,x)=>sum+x,0)!==1)throw Error('Tracer conservation.');
  history.push(a)
 }return history
}
export function solve(s){s=validate(s);const active=evolve(s.seed,s.rule,s.step),other=s.rule==='carry'?'share':'carry',reference=evolve(s.seed,other,s.step),a=active.at(-1),b=reference.at(-1);
 return {seed:s.seed,rule:s.rule,step:s.step,other,rows:sectors.map((id,i)=>({id,weight:a[i],comparison:b[i]})),active,reference,total:a.reduce((x,y)=>x+y,0),comparisonTotal:b.reduce((x,y)=>x+y,0),occupied:a.filter(v=>v>0).length,spread:a.reduce((x,y)=>x+y*y,0),scope:'Fictional closed eight-node accounting graph. No instrument coupling, physical transport, biological material, time, settings, prediction or calibration.',measured:false,prediction:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.rccs4d.abstract-tracer-report.v1',equipment:s.equipment,revision:s.revision,...solve(s),note:'Read-only derived report. Only canonical state is portable.'}}
export const targets=Object.freeze(Object.fromEntries([...sectors.map(id=>['Sector_'+id,Object.freeze(['seed',id])]),...rules.map(id=>['Rule_'+id,Object.freeze(['rule',id])]),['Advance_step',Object.freeze(['step'])]]));
