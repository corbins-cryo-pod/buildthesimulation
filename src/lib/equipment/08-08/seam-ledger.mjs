// Fictional equally weighted perimeter loci; no welding, fabrication, test, or unit conversion.
export const KEY='bts.equipment.08-08.seam-review.v1',schema='bts.amada.seam-review.v1';
export const drafts=Object.freeze(['A','B']),edges=Object.freeze(['North','East','South','West']);
const rawSites=edges.flatMap((edge,i)=>Array.from({length:i%2===0?12:8},(_,j)=>({edge,j,n:i%2===0?12:8})));
export const sites=Object.freeze(rawSites.map((s,i)=>Object.freeze({...s,id:'S'+String(i+1).padStart(2,'0')})));
export const count=sites.length;
const blank=()=>Array(count).fill(0),full=()=>Array(count).fill(1);
export const initial=()=>({schema,equipment:'08-08',revision:0,draft:'B',site:'S13',marks:{A:full(),B:sites.map(p=>p.edge==='East'?0:1)}});
const plain=(v,k)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).join('|')===k;
const integer=(v,a,b)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=a&&v<=b;
const markArray=(v)=>{if(!Array.isArray(v)||Object.getPrototypeOf(v)!==Array.prototype||v.length!==count||Reflect.ownKeys(v).length!==count+1||!Array.from({length:count},(_,i)=>Object.hasOwn(v,i)&&integer(v[i],0,1)).every(Boolean))throw TypeError('Invalid fictional mark array.');return v.slice()};
export function validate(s){
 if(!plain(s,'schema|equipment|revision|draft|site|marks')||s.schema!==schema||s.equipment!=='08-08'||!integer(s.revision,0,Number.MAX_SAFE_INTEGER)||!drafts.includes(s.draft)||!sites.some(p=>p.id===s.site)||!plain(s.marks,'A|B'))throw TypeError('Invalid fictional seam record.');
 return {schema,equipment:'08-08',revision:s.revision,draft:s.draft,site:s.site,marks:{A:markArray(s.marks.A),B:markArray(s.marks.B)}}
}
export const encode=s=>JSON.stringify(validate(s));
export function decode(raw){if(typeof raw!=='string')throw TypeError('Expected canonical text.');const s=validate(JSON.parse(raw));if(encode(s)!==raw)throw TypeError('Noncanonical fictional state.');return s}
export function decodeBytes(bytes){
 if(!(bytes instanceof Uint8Array)||bytes.byteLength>4096)throw TypeError('Invalid import bytes.');
 const raw=new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(bytes),copy=new TextEncoder().encode(raw);
 if(copy.length!==bytes.length||!copy.every((v,i)=>v===bytes[i]))throw TypeError('Encoding mismatch.');return decode(raw)
}
export function transition(s,id,val,extra){
 s=validate(s);if(s.revision===Number.MAX_SAFE_INTEGER)throw RangeError('Revision exhausted.');
 const n={...s,revision:s.revision+1};
 if(id==='draft'||id==='site'){if(extra!==undefined)throw TypeError('Unexpected argument.');n[id]=val}
 else if(id==='inspect'){if(!drafts.includes(val)||!sites.some(p=>p.id===extra))throw TypeError('Unknown fictional locus.');n.draft=val;n.site=extra}
 else if(id==='toggle'){if(val!==undefined||extra!==undefined)throw TypeError('Unexpected toggle argument.');const i=sites.findIndex(p=>p.id===s.site);n.marks[s.draft][i]=1-n.marks[s.draft][i]}
 else if(id==='blank'||id==='full'){if(val!==undefined||extra!==undefined)throw TypeError('Unexpected replacement argument.');n.marks[s.draft]=id==='blank'?blank():full()}
 else if(id==='reset'){if(val!==undefined||extra!==undefined)throw TypeError('Unexpected reset argument.');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported fictional action.');
 return validate(n)
}
function stats(v){
 const covered=v.reduce((a,b)=>a+b,0),missing=count-covered;
 const runs=missing===0?0:covered===0?1:v.filter((x,i)=>x===0&&v[(i+count-1)%count]===1).length;
 let longest=0,current=0;for(const x of [...v,...v]){current=x===0?current+1:0;longest=Math.max(longest,current)}longest=Math.min(count,longest);
 const spans=edges.map(edge=>{const q=sites.map((p,i)=>({p,mark:v[i]})).filter(z=>z.p.edge===edge);return {edge,total:q.length,covered:q.reduce((a,b)=>a+b.mark,0)}});
 return {covered,missing,fraction:covered/count,gapRuns:runs,longestGap:longest,closed:missing===0,spans,rows:sites.map((p,i)=>({...p,mark:v[i]}))}
}
export function solve(s){
 s=validate(s);const A=stats(s.marks.A),B=stats(s.marks.B),i=sites.findIndex(p=>p.id===s.site);
 return {drafts:{A,B},selected:{draft:s.draft,site:s.site,A:s.marks.A[i],B:s.marks.B[i]},scope:'Equally weighted fictional marks around an abstract rectangular cycle. A closed drawing does not establish a weld or hermeticity; no material, energy, process motion, physical dimensions, leak rate or fabrication output.',measured:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.amada.seam-report.v1',equipment:s.equipment,revision:s.revision,selection:{draft:s.draft,site:s.site},...solve(s),note:'Derived fictional report; not an importable state or physical result.'}}
export const targetFor=(draft,id)=>Object.freeze(['inspect',draft,id]);
export function sitePosition(p){if(!sites.includes(p))throw TypeError('Unknown fictional locus');const t=(p.j+.5)/p.n;
 return p.edge==='North'?[-.48+.96*t,-.30]:p.edge==='East'?[.48,-.24+.48*t]:p.edge==='South'?[.48-.96*t,.30]:[-.48,.24-.48*t]
}
