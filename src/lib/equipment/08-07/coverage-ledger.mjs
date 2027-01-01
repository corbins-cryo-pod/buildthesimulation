// Fictional discrete face coverage only. A mark is not a physical process,
// activation chemistry, exposure time, recipe, or bond result.
export const KEY='bts.equipment.08-07.coverage-review.v1',schema='bts.evg810.coverage-review.v1';
export const faces=Object.freeze(['A','B']),profiles=Object.freeze(['even','centre','rim']),cap=12,markLimit=4,threshold=8;
export const sites=Object.freeze(Array.from({length:7},(_,i)=>i-3).flatMap(y=>Array.from({length:7},(_,i)=>i-3).filter(x=>x*x+y*y<=10).map(x=>({x,y,zone:x*x+y*y<=2?'core':x*x+y*y<=5?'middle':'rim'}))).map((v,i)=>Object.freeze({id:'P'+String(i+1).padStart(2,'0'),...v})));
const centre=sites.find(p=>p.x===0&&p.y===0).id;
export const weights=Object.freeze({even:Object.freeze({core:2,middle:2,rim:2}),centre:Object.freeze({core:4,middle:2,rim:1}),rim:Object.freeze({core:1,middle:2,rim:4})});
const blankCounts=()=>({even:0,centre:0,rim:0});
export const initial=()=>({schema,equipment:'08-07',revision:0,face:'A',profile:'even',site:centre,counts:{A:blankCounts(),B:blankCounts()}});
const plain=(v,k)=>v!==null&&typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype&&Reflect.ownKeys(v).join('|')===k;
const integer=(v,a,b)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=a&&v<=b;
function counts(v){if(!plain(v,'even|centre|rim')||profiles.some(k=>!integer(v[k],0,markLimit)))throw TypeError('Invalid fictional mark count.');return {...v}}
export function validate(s){
 if(!plain(s,'schema|equipment|revision|face|profile|site|counts')||s.schema!==schema||s.equipment!=='08-07'||!integer(s.revision,0,Number.MAX_SAFE_INTEGER)||!faces.includes(s.face)||!profiles.includes(s.profile)||!sites.some(p=>p.id===s.site)||!plain(s.counts,'A|B'))throw TypeError('Invalid fictional coverage record.');
 const A=counts(s.counts.A),B=counts(s.counts.B);
 if([...Object.values(A),...Object.values(B)].reduce((a,b)=>a+b,0)>s.revision)throw TypeError('Mark count exceeds record revision.');
 return {schema,equipment:'08-07',revision:s.revision,face:s.face,profile:s.profile,site:s.site,counts:{A,B}}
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
 if(id==='face'||id==='profile'||id==='site'){if(extra!==undefined)throw TypeError('Unexpected extra argument.');n[id]=val}
 else if(id==='inspect'){if(!faces.includes(val)||!sites.some(p=>p.id===extra))throw TypeError('Unknown fictional locus.');n.face=val;n.site=extra}
 else if(id==='mark'){if(val!==undefined||extra!==undefined)throw TypeError('Unexpected mark argument.');const c=n.counts[s.face];if(c[s.profile]>=markLimit)throw RangeError('Fictional mark-count limit reached.');c[s.profile]++}
 else if(id==='reset'){if(val!==undefined||extra!==undefined)throw TypeError('Unexpected reset argument.');return validate({...initial(),revision:n.revision})}
 else throw RangeError('Unsupported fictional action.');
 return validate(n)
}
function faceResult(c){
 const rows=sites.map(p=>({...p,score:Math.min(cap,profiles.reduce((a,k)=>a+c[k]*weights[k][p.zone],0))}));
 const total=rows.reduce((a,p)=>a+p.score,0),min=Math.min(...rows.map(p=>p.score)),max=Math.max(...rows.map(p=>p.score)),above=rows.filter(p=>p.score>=threshold).length;
 const zones=['core','middle','rim'].map(zone=>{const list=rows.filter(p=>p.zone===zone),total=list.reduce((a,p)=>a+p.score,0);return {zone,count:list.length,total,mean:total/(list.length*cap)}});
 return {counts:{...c},rows,total,mean:total/(rows.length*cap),min,max,range:max-min,above,loci:rows.length,threshold,zones}
}
export function solve(s){s=validate(s);const A=faceResult(s.counts.A),B=faceResult(s.counts.B);
 return {faces:{A,B},selected:{face:s.face,site:s.site,A:A.rows.find(p=>p.id===s.site).score,B:B.rows.find(p=>p.id===s.site).score},scope:'Integer fictional marks on two independent surfaces. No time, gas, pressure, RF, chemistry, actual surface activation, calibrated uniformity, process yield or bond strength.',measured:false,calibrated:false}
}
export function report(s){s=validate(s);return {schema:'bts.evg810.coverage-report.v1',equipment:s.equipment,revision:s.revision,parameters:{face:s.face,profile:s.profile,site:s.site},cap,threshold,weights,...solve(s),note:'Derived educational report. Not an importable state or physical result.'}}
export function scoreColor(score){if(!integer(score,0,cap))throw TypeError('Invalid fictional score');const low=[85,78,70],high=[217,182,111];return '#'+low.map((v,i)=>Math.round(v+(high[i]-v)*score/cap).toString(16).padStart(2,'0')).join('')}
export const targetFor=(face,id)=>Object.freeze(['inspect',face,id]);
