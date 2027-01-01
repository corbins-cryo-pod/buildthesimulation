// Detached fictional allocation only. No physical material, dosing, machine
// time, fluid pressure, viscosity, flow, cure or calibration.
export const key='bts.equipment.08-10.allocation-review.v1',schema='bts.ultimusv.allocation-review.v1';
export const modes=Object.freeze(['all','left','right']),amounts=Object.freeze([1,2,3]);
export const width=12,height=8;
const mask=Object.freeze([[4,3],[5,3],[6,4],[7,4]].map(Object.freeze));
const isMasked=(i,j)=>mask.some(c=>c[0]===i&&c[1]===j);
const eligible=(mode,i,j)=>!isMasked(i,j)&&(mode==='all'||mode==='left'&&i<6||mode==='right'&&i>=6);
const amountOK=x=>typeof x==='number'&&Number.isSafeInteger(x)&&amounts.includes(x);
export const initial=()=>({schema,equipment:'08-10',revision:0,mode:'all',amount:1,applied:false});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|mode|amount|applied'||s.schema!==schema||s.equipment!=='08-10'||!Number.isSafeInteger(s.revision)||s.revision<0||Object.is(s.revision,-0)||typeof s.mode!=='string'||!modes.includes(s.mode)||!amountOK(s.amount)||typeof s.applied!=='boolean')throw TypeError('Invalid fictional allocation record.');
 return {...s}
}
export const encode=s=>JSON.stringify(validate(s));
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical state.');return s}
export function decodeBytes(b){
 if(!(b instanceof Uint8Array)||b.byteLength>2048)throw TypeError('Invalid import bytes.');const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),copy=new TextEncoder().encode(raw);
 if(copy.length!==b.length||!copy.every((v,i)=>v===b[i]))throw TypeError('Encoding mismatch.');return decode(raw)
}
export function transition(s,id,val){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(id==='mode'||id==='amount'){n[id]=val;n.applied=false}
 else if(id==='apply'||id==='clear'){if(val!==undefined)throw TypeError('Unexpected allocation argument.');if(s.applied===(id==='apply'))throw RangeError('Already '+(s.applied?'applied':'clear')+'.');n.applied=id==='apply'}
 else if(id==='reset'){if(val!==undefined)throw TypeError('Unexpected restore argument.');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported fictional allocation action.');
 return validate(n)
}
export function measure(mode,amount,applied){
 if(typeof mode!=='string'||!modes.includes(mode)||!amountOK(amount)||typeof applied!=='boolean')throw TypeError('Invalid fictional allocation.');
 const proposed=92*amount,active=mode==='all'?92:46,per=proposed/active,cells=[];
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){const masked=isMasked(i,j),selected=eligible(mode,i,j),units=applied&&selected?per:0;cells.push({i,j,masked,selected,units})}
 const assigned=cells.reduce((a,c)=>a+c.units,0),covered=cells.filter(c=>c.units>0).length,masked=cells.filter(c=>c.masked).length,open=cells.filter(c=>c.masked&&c.units===0).length;
 if(masked!==4||open!==4||cells.filter(c=>c.selected).length!==active||assigned!==(applied?proposed:0))throw Error('Exact allocation invariant failed.');
 const rows=Array.from({length:height},(_,j)=>{const a=cells.filter(c=>c.j===j);return{row:j+1,selected:a.filter(c=>c.selected).length,masked:a.filter(c=>c.masked).length,covered:a.filter(c=>c.units>0).length,assigned:a.reduce((v,c)=>v+c.units,0)}});
 return {proposed,active,per,assigned,unassigned:proposed-assigned,covered,open,masked,coverage:covered/(width*height),cells,rows}
}
export function solve(s){s=validate(s);return {...measure(s.mode,s.amount,s.applied),model:'Exact integer tokens assigned uniformly across the selected unmasked subset of a fictional 12 by 8 grid. Four masked cells remain open. A fixed token budget is conserved and can be recovered by summing cell counts.',scope:'Detached dimensionless arithmetic only. No physical thickness, fluid, pressure, time, hardware command, measured volume, calibration, real material, chemistry, void probability, cure or actual acceptance.',physical:false,measured:false,calibrated:false}}
export function report(s){s=validate(s);return {schema:'bts.ultimusv.allocation-report.v1',equipment:s.equipment,revision:s.revision,parameters:{mode:s.mode,amount:s.amount,applied:s.applied},...solve(s),note:'Derived fictional token map, not a portable state or physical measurement.'}}
export const targets=Object.freeze(Object.fromEntries([...modes.map(v=>['Mode '+v,Object.freeze(['mode',v])]),...amounts.map(v=>['Amount '+v,Object.freeze(['amount',v])]),...['apply','clear','reset'].map(v=>['Key '+v,Object.freeze([v])])]));
