// Fixed fictional wire-loop planning exercise. No real bond procedure or recipe.
export const key='bts.equipment.08-03.loop-review.v1',schema='bts.bondtec.loop-review.v1';
export const rises=Object.freeze([120,240,250,500]),alignments=Object.freeze(['registered','shift-right','quarter-turn']);
export const pairs=Object.freeze(['W1','W2']);
const vec=(...a)=>Object.freeze(a);
export const pads=Object.freeze([
 Object.freeze({id:'D1',net:'A',design:vec(-3500,-2200,0)}),Object.freeze({id:'P1',net:'A',design:vec(3500,-2200,0)}),
 Object.freeze({id:'D2',net:'B',design:vec(-3500,2200,0)}),Object.freeze({id:'P2',net:'B',design:vec(3500,2200,0)})
]);
export const fixture=Object.freeze({id:'FRAME_TAB',min:vec(-600,1600,0),max:vec(650,2800,220)});
export const radius=12.5;
export const initial=()=>({schema,equipment:'08-03',revision:0,rise:120,alignment:'registered',selected:'W2',seated:true,applied:true});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|rise|alignment|selected|seated|applied'||s.schema!==schema||s.equipment!=='08-03'||!Number.isSafeInteger(s.revision)||s.revision<0||!rises.includes(s.rise)||!alignments.includes(s.alignment)||!pairs.includes(s.selected)||typeof s.seated!=='boolean'||typeof s.applied!=='boolean'||(!s.seated&&s.applied))throw TypeError('Invalid fictional loop record.');
 return {...s};
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical state.');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw TypeError('Invalid import bytes.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch.');return decode(raw)
}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(action==='rise')n.rise=value;
 else if(action==='alignment'){n.alignment=value;n.applied=false}
 else if(action==='wire')n.selected=value;
 else if(action==='seat'){if(value!==undefined)throw TypeError('Unexpected seat argument.');n.seated=!n.seated;n.applied=false}
 else if(action==='align'){if(value!==undefined||!n.seated)throw TypeError('Seat the fictional coupon before confirming alignment.');n.applied=true}
 else if(action==='reset'){if(value!==undefined)throw TypeError('Unexpected reset argument.');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported fictional loop action.');
 return validate(n)
}
const validVector=v=>Array.isArray(v)&&Object.getPrototypeOf(v)===Array.prototype&&v.length===3&&Object.keys(v).join('|')==='0|1|2'&&v.every((x,i)=>Number.isFinite(x)&&Math.abs(x)<=10000&&(i!==2||x>=0));
export function transform(v,mode){
 if(!validVector(v)||!alignments.includes(mode))throw TypeError('Invalid fixture vector.');
 const [x,y,z]=v;
 if(mode==='registered')return [x,y,z];
 if(mode==='shift-right')return [x+400,y,z];
 return [-y,x,z];
}
export function pointAt(a,b,h,t){if(!validVector(a)||!validVector(b)||!rises.includes(h)||!Number.isFinite(t)||t<0||t>1)throw TypeError('Invalid virtual path point.');return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+4*h*t*(1-t)]}
export function xyInterval(a,b){
 if(!validVector(a)||!validVector(b))throw TypeError('Invalid virtual interval.');const box=fixture,r=radius;
 let lo=0,hi=1;
 for(let i=0;i<2;i++){
  const d=b[i]-a[i],L=box.min[i]-r,H=box.max[i]+r;
  if(d===0){if(a[i]<L||a[i]>H)return null;continue}
  const u=(L-a[i])/d,v=(H-a[i])/d;
  lo=Math.max(lo,Math.min(u,v));hi=Math.min(hi,Math.max(u,v));
  if(lo>hi)return null
 }
 return [lo,hi]
}
// A concave positive-height parabola attains its minimum on an interval at one
// endpoint. Its maximum is either an interval endpoint or the stationary vertex.
// The continuous curve intersects the closed radius-expanded cuboid exactly iff
// its z range over the horizontal slab overlaps that expanded z interval.
export function clearance(a,b,h){
 if(!validVector(a)||!validVector(b)||!rises.includes(h))throw TypeError('Invalid loop geometry.');
 const interval=xyInterval(a,b);
 if(interval===null)return {interval:null,zRange:null,verticalMargin:null,overlap:false,cause:'No horizontal overlap'};
 const [lo,hi]=interval,v=(b[2]-a[2]+4*h)/(8*h),z=t=>pointAt(a,b,h,t)[2];
 const L=Math.min(z(lo),z(hi)),H=Math.max(z(lo),z(hi),...(v>=lo&&v<=hi?[z(v)]:[]));
 const lower=fixture.min[2]-radius,upper=fixture.max[2]+radius;
 const margin=Math.max(L-upper,lower-H);
 return {interval,zRange:[L,H],verticalMargin:margin,overlap:margin<=0,cause:margin<=0?'Expanded fixture overlap':'Separated in Z'};
}
export function solve(s){
 s=validate(s);const transformed=pads.map(p=>({...p,position:transform(p.design,s.alignment)}));
 const wires=pairs.map((id,i)=>{
  const a=transformed[2*i],b=transformed[2*i+1],c=clearance(a.position,b.position,s.rise),
    eligible=s.seated&&s.applied&&!c.overlap;
  return {id,from:a.id,to:b.id,net:a.net,eligible,...c,path:Array.from({length:65},(_,j)=>pointAt(a.position,b.position,s.rise,j/64))}
 });
 const edges=wires.filter(w=>w.eligible).map(({id,from,to,net})=>({wire:id,from,to,net}));
 return {pads:transformed,wires,edges,selected:wires.find(w=>w.id===s.selected),fixture,radius,scope:'Virtual nominal geometric planning of a fixed fictional coupon only. No actual instrument command, material strength, continuity measurement, wire sag, deformation, tool/neighbor collisions, or calibrated production prediction.',measured:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.bondtec.loop-review-report.v1',equipment:s.equipment,revision:s.revision,...solve(s),note:'Derived read-only report. Only canonical state is portable.'}}
export const targets=Object.freeze(Object.fromEntries([...pairs.map(id=>['Wire_'+id,Object.freeze(['wire',id])]),...rises.map(id=>['Rise_'+id,Object.freeze(['rise',id])]),...alignments.map(id=>['Align_'+id,Object.freeze(['alignment',id])]),['Seat_coupon',Object.freeze(['seat'])],['Confirm_alignment',Object.freeze(['align'])]]));
