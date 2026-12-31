// Pure geometry of an explicitly fictional lattice of record points.
// No biological sample, channel, acquisition, or sorting data is represented.
export const key='bts.equipment.07-10.fictional-points.v1';
export const schema='bts.facsaria.fictional-points.v1';
export const parentId='BTS-ABSTRACT-POINTS-0710-01';
export const domain=Object.freeze([0,12]);
const freeze=v=>Object.freeze(v);
export const points=freeze([
 [0,0],[0,6],[1,2],[2,4],[2,8],[3,3],[3,8],[4,5],
 [4,8],[5,2],[5,5],[5,8],[6,3],[6,6],[6,6],[7,4],
 [7,9],[8,2],[8,5],[8,8],[9,6],[10,3],[10,10],[12,12]
].map(([x,y],i)=>freeze({id:'P'+String(i+1).padStart(2,'0'),x,y})));
export const gates=freeze([
 ['W','West rectangle',0,6,2,8],['E','East rectangle',6,12,2,8],
 ['C','Center rectangle',3,9,3,9],['N','North rectangle',2,10,6,12],
 ['S','South rectangle',2,10,0,6]
].map(([id,label,x0,x1,y0,y1])=>freeze({id,label,x0,x1,y0,y1})));
export const modes=freeze(['union','intersection','A-only','B-only']);
const byGate=freeze(Object.fromEntries(gates.map(g=>[g.id,g])));
const byPoint=freeze(Object.fromEntries(points.map(p=>[p.id,p])));
const known=(m,v)=>typeof v==='string'&&Object.hasOwn(m,v);
export const initial=()=>({schema,equipment:'07-10',revision:0,left:'W',right:'C',focus:'left',view:'union',selected:'P14'});
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|left|right|focus|view|selected'||s.schema!==schema||s.equipment!=='07-10'||!Number.isSafeInteger(s.revision)||s.revision<0||!known(byGate,s.left)||!known(byGate,s.right)||!['left','right'].includes(s.focus)||!modes.includes(s.view)||!known(byPoint,s.selected))throw TypeError('Invalid fictional point review state.');
 return {...s};
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical point state');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>2048)throw TypeError('Invalid import bytes');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch');return decode(raw);
}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted');
 const n={...s,revision:s.revision+1};
 if(action==='focus')n.focus=value;
 else if(action==='view')n.view=value;
 else if(action==='condition')n[s.focus]=value;
 else if(action==='point')n.selected=value;
 else if(action==='swap'){if(value!==undefined)throw TypeError('Unexpected swap value');[n.left,n.right]=[n.right,n.left]}
 else if(action==='reset'){if(value!==undefined)throw TypeError('Unexpected reset value');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported point action');
 return validate(n);
}
const inside=(p,g)=>p.x>=g.x0&&p.x<=g.x1&&p.y>=g.y0&&p.y<=g.y1;
export function solve(s){
 s=validate(s);const left=byGate[s.left],right=byGate[s.right];
 const rows=points.map(p=>{
  const a=inside(p,left),b=inside(p,right),member=s.view==='union'?a||b:s.view==='intersection'?a&&b:s.view==='A-only'?a&&!b:b&&!a;
  return {...p,a,b,member,classification:a?(b?'Both':'A only'):(b?'B only':'Neither')};
 });
 const ids={A:rows.filter(p=>p.a).map(p=>p.id),B:rows.filter(p=>p.b).map(p=>p.id),union:rows.filter(p=>p.a||p.b).map(p=>p.id),intersection:rows.filter(p=>p.a&&p.b).map(p=>p.id),'A-only':rows.filter(p=>p.a&&!p.b).map(p=>p.id),'B-only':rows.filter(p=>p.b&&!p.a).map(p=>p.id),neither:rows.filter(p=>!p.a&&!p.b).map(p=>p.id)};
 const counts=Object.fromEntries(Object.entries(ids).map(([k,v])=>[k,v.length]));
 if(counts.union!==counts.A+counts.B-counts.intersection||counts.union+counts.neither!==points.length||counts['A-only']+counts['B-only']+counts.intersection+counts.neither!==points.length||new Set(ids.union).size!==ids.union.length)throw Error('Abstract membership conservation');
 return {parentId,left,right,rows,ids,counts,selected:rows.find(p=>p.id===s.selected),activeIds:ids[s.view],boundary:'Closed rectangle: all four edges and corners are included. Coincident records retain distinct IDs.',scope:'Fictional fixed point geometry, in unitless drawing coordinates. Not a cytometer, biological population, measurement or operational gate.',measured:false,prediction:false,calibrated:false};
}
export function report(s){s=validate(s);const v=solve(s);return {schema:'bts.facsaria.fictional-point-report.v1',equipment:s.equipment,revision:s.revision,parentId:v.parentId,gateA:v.left,gateB:v.right,mode:s.view,selected:v.selected,boundary:v.boundary,counts:v.counts,members:v.ids,records:v.rows,derivedRecord:{parentId:v.parentId,mode:s.view,ids:v.activeIds},scope:v.scope,measured:false,prediction:false,calibrated:false,note:'Import only canonical review state, not the derived report.'}}
export const targets=freeze(Object.fromEntries([
 ...gates.map(g=>['Gate_'+g.id,freeze(['condition',g.id])]),
 ...points.map(p=>['Point_'+p.id,freeze(['point',p.id])]),
 ...['left','right'].map(c=>['Focus_'+c,freeze(['focus',c])]),
 ...modes.map(c=>['View_'+c,freeze(['view',c])]),
 ['Swap_pair',freeze(['swap'])]
]));

