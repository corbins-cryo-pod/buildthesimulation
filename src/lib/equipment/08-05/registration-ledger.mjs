// Three fictional transverse registration markers. Dimensionless teaching
// geometry only: no actual coupling/power, machine commands or calibration.
export const key='bts.equipment.08-05.registration-review.v1';
export const schema='bts.ficontec.registration-review.v1';
export const offsets=Object.freeze([-6,-3,0,3,6]),angles=Object.freeze([-30,0,30]),ports=Object.freeze(['A','B','C']);
export const pitch=8,sigma=3;
const copyPoint=(id,x,y)=>({id,xy:[x,y]});
const base=Object.freeze([Object.freeze({id:'A',xy:Object.freeze([-pitch,0])}),Object.freeze({id:'B',xy:Object.freeze([0,0])}),Object.freeze({id:'C',xy:Object.freeze([pitch,0])})]);
export const initial=()=>({schema,equipment:'08-05',revision:0,x:-3,y:3,angle:0,selected:'B'});
const allowed=(a,v)=>typeof v==='number'&&Number.isFinite(v)&&!Object.is(v,-0)&&a.includes(v);
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|x|y|angle|selected'||s.schema!==schema||s.equipment!=='08-05'||!Number.isSafeInteger(s.revision)||s.revision<0||Object.is(s.revision,-0)||!allowed(offsets,s.x)||!allowed(offsets,s.y)||!allowed(angles,s.angle)||!ports.includes(s.selected))throw TypeError('Invalid fictional registration record.');
 return {...s}
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical state.');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw TypeError('Invalid import bytes.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch.');return decode(raw)
}
export function transition(s,id,val){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(id==='x'||id==='y')n[id]=val;
 else if(id==='angle')n.angle=val;
 else if(id==='selected')n.selected=val;
 else if(id==='reset'){if(val!==undefined)throw TypeError('Unexpected reset argument.');return validate({...initial(),revision:n.revision})}
 else if(['x-minus','x-plus','y-minus','y-plus','angle-minus','angle-plus'].includes(id)){
  if(val!==undefined)throw TypeError('Unexpected step argument.');
  const [k,d]=id.split('-'),a=k==='angle'?angles:offsets,i=a.indexOf(s[k])+(d==='plus'?1:-1);
  if(i<0||i>=a.length)throw RangeError('Fictional coordinate limit reached.');n[k]=a[i]
 }else throw RangeError('Unsupported fictional registration action.');
 return validate(n)
}
// Rotation is a declared geometric coordinate transformation around the
// receiver template's center, followed by its synthetic translation.
export function geometry(x,y,angle){
 if(!Number.isFinite(x)||Math.abs(x)>12||!allowed(offsets,y)||!allowed(angles,angle))throw TypeError('Invalid fictional geometry.');
 const a=angle*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
 return {source:base.map(p=>copyPoint(p.id,...p.xy)),target:base.map(p=>copyPoint(p.id,x+c*p.xy[0]-s*p.xy[1],y+s*p.xy[0]+c*p.xy[1]))}
}
export function compare(x,y,angle){
 const g=geometry(x,y,angle);
 const rows=g.source.map(p=>({
  source:p.id,pairs:g.target.map(q=>{const delta=[q.xy[0]-p.xy[0],q.xy[1]-p.xy[1]],distanceSquared=delta[0]**2+delta[1]**2;
   return {target:q.id,delta,distanceSquared,score:Math.exp(-distanceSquared/(2*sigma*sigma)),paired:p.id===q.id}})
 }));
 const paired=rows.map(r=>r.pairs.find(p=>p.paired)),other=rows.flatMap(r=>r.pairs.filter(p=>!p.paired));
 return {...g,rows,pairedMean:paired.reduce((v,p)=>v+p.score,0)/ports.length,largestOffPair:Math.max(...other.map(p=>p.score))}
}
export function solve(s){
 s=validate(s);const g=compare(s.x,s.y,s.angle),selected=g.rows.find(r=>r.source===s.selected);
 const best=Math.min(...selected.pairs.map(p=>p.distanceSquared));
 return {...g,selected:{source:selected.source,pairs:selected.pairs,nearest: selected.pairs.filter(p=>Math.abs(p.distanceSquared-best)<=1e-10).map(p=>p.target)},
  curve:Array.from({length:25},(_,j)=>{const x=j-12,r=compare(x,s.y,s.angle);return {x,pairedMean:r.pairedMean,largestOffPair:r.largestOffPair}}),
  model:'exp(−squared distance / (2 × 3²)); independent unitless pair score, not a normalized distribution.',
  scope:'Fictional geometric registration comparison. No actual optical power, coupling prediction, laser, sample, machine calibration, fabrication, control command, process recipe or measured performance.',measured:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.ficontec.registration-report.v1',equipment:s.equipment,revision:s.revision,parameters:{x:s.x,y:s.y,angle:s.angle,selected:s.selected},...solve(s),note:'Derived educational report, not a portable state or physical result.'}}
export const targets=Object.freeze(Object.fromEntries([
 ...ports.map(p=>['Source port '+p,Object.freeze(['selected',p])]),
 ...['x-minus','x-plus','y-minus','y-plus','angle-minus','angle-plus','reset'].map(k=>['Key '+k,Object.freeze([k])])
]));
