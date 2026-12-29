export const DEVICE='08-04', KEY='bts.instrument.08-04.dry-registration.v1', SCHEMA='bts.instrument.08-04.dry-registration.v1';
export const LIMIT=Object.freeze({events:160,rawChars:256000,xyNm:250000,thetaMdeg:5000,zMinUm:3100,zMaxUm:3500,zStepUm:100});
export const ORIGINAL=Object.freeze({
 geometry:{path:'/equipment/08-04/fineplacer-lambda.glb',bytes:239692,sha256:'530980cd7c58343aa60eb3d7779fe0e9ce77c09a0db6641b16e1602c92c96f82',git:'2448f7dc94a97fe662798ea187c3b119cd9d6895'},
 solver:{path:'/equipment/08-04/solver.mjs',bytes:5698,sha256:'e5e23471819b24d1ca1fe0c98f6aba430f6f79ba05682fd0860593c02dea9fce',git:'020f72d785bda34b23304e1bd305e1c5c10fda79'},
 reference:{path:'/equipment/08-04/reference-cases.json',bytes:1660,sha256:'1977a45109d602e276a5a3e4d0362b2e17994239bd383e9620db45ae8dc05deb',git:'7e72dd178357ea066176852afcaeee09b47033cc'},
 manifest:{path:'/equipment/08-04/xr-manifest.json',bytes:1357,sha256:'07ea3553c8e40c22a6a8b54153fbf3894e56a69ba811176a78500f79b79a59e3',git:'464bbb3a40536324ed388d84b12afa8405c1f667'},
 historical:{path:'/simulations/crystal-palace/working-models/08-04.glb.gz',bytes:60065,sha256:'ca811731542656b3a9db66d78cfc798330e4c18aae53f793aaa3db63b2dd5e3e',git:'3c97329c279a919f575af28f1fc6b9db31eae0be'}
});
export const SAMPLE=Object.freeze({dieId:'BTS-08-04-SYN-DIE',carrierId:'BTS-08-04-SYN-CARRIER',designRevision:'registration-coupon-r1',materialRevision:0,defectEUm:120,dieCustody:'original pivot tool',carrierCustody:'original carrier stage'});
export const SOURCES=Object.freeze({manual:'https://mpt.eecs.yorku.ca/wp-content/uploads/2019/11/Operators-Manual.pdf',datasheet:'https://www.epfl.ch/research/facilities/cmi/wp-content/uploads/2023/11/FINEPLACER_lambda_specifications_en.pdf',facility:'https://www.epfl.ch/research/facilities/cmi/equipment/packaging-miscellaneous/finetech-fineplacer-lambda-die-bonder/'});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
freeze(ORIGINAL);
const need=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){need(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');need(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});need(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const [sb,rb,mb]=await Promise.all([ORIGINAL.solver,ORIGINAL.reference,ORIGINAL.manifest].map(s=>fetchExact(s,fetcher)));
 // Exact verified bytes, not a second mutable URL request.
 const url=URL.createObjectURL(new Blob([sb],{type:'text/javascript'}));let solver;
 try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 const ref=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(rb)),manifest=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(mb));
 need(ref.schema==='bts.flip-chip.reference-cases.v1'&&ref.cases.length===12,'Original reference format mismatch.');
 need(manifest.deviceId===DEVICE&&manifest.metrics.triangles===2900&&manifest.metrics.draws===97,'Original action contract mismatch.');
 return Object.freeze({solver,reference:freeze(ref),manifest:freeze(manifest)});
}
