export const DEVICE='10-09',KEY='bts.instrument.10-09.rhs-passive-fixture.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export const ORIGINAL=Object.freeze({
 geometry:{path:'/equipment/10-09/intan-rhs-m4200.glb',bytes:297192,sha256:'3732eabe1c6bb63fc9a15e67bd9dcce9e2dee30960ec9132792e784b66569748',git:'0ce72c3a6cf14105d4ded332284a7bb95e0f33b4'},
 solver:{path:'/equipment/10-09/solver.mjs',bytes:2800,sha256:'c485dce8741b2fe36fc96017a277d8f3d739955c7e595e6eb0a8a0f1a9500f32',git:'5628f211739c54934cc766c0c3d76f7b9757a93d'},
 reference:{path:'/equipment/10-09/reference-plan.json',bytes:1040,sha256:'ff01055e7bf543c1b1c0a78bfc2e4338eb7aa2de19cbad345ed38013cf920304',git:'50bda40d49b370ec2fe23b951427550f009772b4'},
 manifest:{path:'/equipment/10-09/interactions.json',bytes:2053,sha256:'bba42957075353c365b5f5220fe377ff95758c2fe928c30578e5983236cb5819',git:'efbe9a1236ea0d68c69fc573a7622d9a93df29bd'},
 example:{path:'/equipment/10-09/example-trace.json',bytes:2247,sha256:'358ad1d7f744df87d78eda26eea96407cf89eba79daa1763495dc3ecb000fd10',git:'9cdcd34e8f0dadfb99922a131ac472aff237610c'},
 verification:{path:'/equipment/10-09/verification.json',bytes:1442,sha256:'bd6131f9bdfe50a41cf2d68712f9b931379e0078b001e78a512783cc9384c85a',git:'099033e50f6811b7b37f4dc69d66c48e3340c29c'}
});
export const PORTS=Object.freeze({A:Object.freeze({headstageId:'M4032-A',capacity:32}),B:Object.freeze({headstageId:'M4016-B',capacity:16}),C:Object.freeze({headstageId:'M4032-C',capacity:32}),D:null});
export const STORED=Object.freeze(['A-01','A-02','B-01','C-01']);
export const CHANNELS=Object.freeze([...Object.entries(PORTS).flatMap(([p,v])=>v?Array.from({length:v.capacity},(_,i)=>p+'-'+String(i+1).padStart(2,'0')):[p+'-01'])]);
export const SAMPLE=Object.freeze({sampleId:'rhs-synthetic-bench-01',configuration:'Original fixed passive synthetic bench replay',hardwareConnected:false,measuredBiology:false});
export const SOURCES=Object.freeze({controller:'https://www.intantech.com/stim_record_controller.html',manual:'https://www.intantech.com/files/Intan_Stim_Recording_Controller_user_guide.pdf#page=3',heads:'https://www.intantech.com/RHS_headstages.html'});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
freeze(ORIGINAL);
const need=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){need(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');need(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});need(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const [sb,rb,mb,eb,vb]=await Promise.all([ORIGINAL.solver,ORIGINAL.reference,ORIGINAL.manifest,ORIGINAL.example,ORIGINAL.verification].map(s=>fetchExact(s,fetcher)));
 // Execute the exact inspected bytes; never make a second URL import.
 const url=URL.createObjectURL(new Blob([sb],{type:'text/javascript'}));let solver;
 try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 const parse=b=>freeze(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))),reference=parse(rb),manifest=parse(mb),example=parse(eb),verification=parse(vb);
 need(reference.cases.length===5&&manifest.nodes===14&&manifest.draws===46&&manifest.triangles===4748&&Object.keys(manifest.anchors).length===7&&example.sampleId===SAMPLE.sampleId&&verification.length===6&&verification.every(v=>v.pass===true),'Original source contract mismatch.');
 return Object.freeze({solver,reference,manifest,example,verification});
}
