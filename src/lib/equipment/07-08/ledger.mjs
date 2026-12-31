// Fictional, inert record bookkeeping; no tissue processing or biological model.
export const key='bts.equipment.07-08.record-ledger.v1';
export const groups=Object.freeze(['A','B','C','D','E','F','G','H']);
export const category=Object.freeze(['A','B','unclassified']);
const define=(id,rows)=>{
 if(rows.length!==8)throw Error('Eight synthetic record groups');
 return Object.freeze({id,parentId:'FICTIONAL-'+id.toUpperCase(),declaredPerGroup:4,
  groups:Object.freeze(rows.map((labels,i)=>Object.freeze({group:groups[i],declared:4,records:Object.freeze(labels.map((label,j)=>{
   if(!category.includes(label))throw Error('Invalid fictional source label');
   return Object.freeze({id:id+'-'+groups[i]+'-'+(j+1),source:'fictional reported label',label});
  }))})))});
};
export const fixtures=Object.freeze({
 complete:define('complete',[
 ['A','A','B','unclassified'],['B','A','A','B'],['unclassified','B','B','A'],['A','A','A','B'],
 ['B','B','unclassified','A'],['A','B','B','A'],['A','unclassified','A','B'],['B','B','A','A']]),
 gaps:define('gaps',[
 ['A','B','unclassified'],['B','A'],['unclassified','B','A','A'],['A'],[],
 ['B','unclassified','B'],['A','B'],['A','A','unclassified','B']]),
 none:define('none',[[],[],[],[],[],[],[],[]])
});
export const schema='bts.octo.fictional-record-ledger.v1';
export const initial=()=>({schema,equipment:'07-08',revision:0,fixture:'complete',group:'all',view:'reported'});
const own=(x,k)=>Object.prototype.hasOwnProperty.call(x,k);
export function validate(s){
 if(!s||Object.getPrototypeOf(s)!==Object.prototype||Object.keys(s).join('|')!=='schema|equipment|revision|fixture|group|view'||
 s.schema!==schema||s.equipment!=='07-08'||!Number.isSafeInteger(s.revision)||s.revision<0||
 typeof s.fixture!=='string'||!own(fixtures,s.fixture)||typeof s.group!=='string'||!['all',...groups].includes(s.group)||
 !['reported','bounds'].includes(s.view))throw new TypeError('Unknown or invalid fictional record state.');
 return {...s};
}
export function encode(s){return JSON.stringify(validate(s))}
export function decode(raw){
 if(typeof raw!=='string')throw new TypeError('Expected exact canonical text');
 const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw new TypeError('Noncanonical record state');return s;
}
export function transition(s,action,value){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw new RangeError('Revision exhausted');
 let n={...s,revision:s.revision+1};
 if(action==='fixture')n.fixture=value;
 else if(action==='group')n.group=value;
 else if(action==='view')n.view=value;
 else if(action==='reset')n={...initial(),revision:n.revision};
 else throw new RangeError('Unknown fictional record action');
 return validate(n);
}
export function decodeBytes(b){
 if(!(b instanceof Uint8Array)||b.byteLength>2048)throw new TypeError('Invalid import bytes');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(b),copy=new TextEncoder().encode(raw);
 if(copy.length!==b.length||!copy.every((x,i)=>x===b[i]))throw new TypeError('Encoding mismatch');
 return decode(raw);
}
const summarize=rows=>{
 const declared=rows.reduce((n,g)=>n+g.declared,0),records=rows.flatMap(g=>g.records);
 const A=records.filter(r=>r.label==='A').length,B=records.filter(r=>r.label==='B').length,U=records.filter(r=>r.label==='unclassified').length;
 const recorded=records.length,missing=declared-recorded;
 if(missing<0||A+B+U+missing!==declared||new Set(records.map(r=>r.id)).size!==recorded)throw Error('Record conservation failure');
 const unresolved=U+missing;
 return {declared,recorded,A,B,unclassified:U,missing,unresolved,bounds:{A:[A,A+unresolved],B:[B,B+unresolved]},records};
};
export function solve(s){
 s=validate(s);const f=fixtures[s.fixture],byGroup=f.groups.map(g=>({group:g.group,...summarize([g])}));
 return {fixture:f.id,parentId:f.parentId,focus:s.group,view:s.view,summary:summarize(s.group==='all'?f.groups:f.groups.filter(g=>g.group===s.group)),byGroup,all:summarize(f.groups),provenance:'Fictional reported labels and arithmetic bounds only. No measured instrument, specimen, viability or yield data.',measured:false,prediction:false,calibrated:false};
}
export function report(s){
 s=validate(s);const r=solve(s);
 return {schema:'bts.octo.fictional-record-report.v1',equipment:s.equipment,revision:s.revision,fixture:s.fixture,parentId:r.parentId,focus:s.group,readout:s.view,
  reported:r.summary,byGroup:r.byGroup,all:r.all,provenance:r.provenance,measured:false,prediction:false,calibrated:false,
  note:'Arithmetic ranges independently assign unresolved labels to each category. They are not joint predictions or actual instrument results. Import the canonical state file, not this report.'};
}
export const targets=Object.freeze(Object.fromEntries([
 ...groups.map(g=>['Ledger_group_'+g,Object.freeze(['group',g])]),
 ...Object.keys(fixtures).map(f=>['Ledger_fixture_'+f,Object.freeze(['fixture',f])]),
 ['Ledger_group_all',Object.freeze(['group','all'])],['Ledger_view_reported',Object.freeze(['view','reported'])],
 ['Ledger_view_bounds',Object.freeze(['view','bounds'])]
]));
