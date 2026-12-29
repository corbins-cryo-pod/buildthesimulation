export const DEVICE='08-06',KEY='bts.instrument.08-06.synthetic-pull.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export const ORIGINAL=Object.freeze({
 geometry:{path:'/equipment/08-06/dage-4000.glb',bytes:41868,sha256:'7882fdb4adf044d6726c329ce631fc5a75a9409e23ab4820938303f7304dd88e',git:'a7f81bf00d3f515096f8ee712e5fa866f50666b5'},
 solver:{path:'/equipment/08-06/pull.mjs',bytes:4517,sha256:'38af247d4c4b2e09a27e0c872736676f22f4a718ef5c310584d4f4cf0a612250',git:'6f2fe8117d9120701264308e546043ab363bc004'},
 reference:{path:'/equipment/08-06/reference-plan.json',bytes:756,sha256:'73c4d04b6f9f9e2ff7115a7ce75bb2f0041568af515ffc92091408af6da220b1',git:'4e7f1753a3c0c770aeb2787434ad34288cd5262d'},
 manifest:{path:'/equipment/08-06/vr-station.json',bytes:2408,sha256:'1110e1f0613a1e449a0e9e2158dfe9bebc0697919c8d37efe47abde5ea770b01',git:'91db90f904ca77e60b2c341650e383395b931162'},
 example:{path:'/equipment/08-06/example-event.json',bytes:2155,sha256:'d8ae0f57b384e4b3580413f474259c0f66b4f050f9779a3479c294bdacb9ad27',git:'cf16f54cc17e360baf63d31e3f4ccf9b2f60bfcd'},
 schema:{path:'/equipment/08-06/output-schema.json',bytes:813,sha256:'19bf47f3560299b6575dd4b21ec4ebe64a534ffaa48fc6ba148b6103df6916e1',git:'09b9d534288a4ee99814b46a9d4c119fa99acb43'},
 historical:{path:'/simulations/crystal-palace/working-models/08-06.glb.gz',bytes:124026,sha256:'093f72bda4c708dd6a6bca867cdab7728cc6ce1137c3b21a64033869f257288a',git:'5c19dc1c4fd09172876e97c435df0addd926d35f'}
});
export const SAMPLE=Object.freeze({sampleId:'BTS-WIRE-COUPON-A',configuration:'original inert three-bond teaching fixture',priorSource:'three pre-existing synthetic connections; not outputs of any other station',physical:false});
export const SOURCES=Object.freeze({brochure:'https://www.pi.infn.it/wp-content/uploads/2021/07/4000-Brochure.pdf',facility:'https://dresden-technologieportal.de/en/equipment/view/id/2260',cambridge:'https://indico.cern.ch/event/407833/contributions/1855120/attachments/1126069/1607650/WirebondingCambs.pdf#page=4'});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
freeze(ORIGINAL);
const need=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){need(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');need(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});need(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const [sb,rb,mb,eb,xb]=await Promise.all([ORIGINAL.solver,ORIGINAL.reference,ORIGINAL.manifest,ORIGINAL.example,ORIGINAL.schema].map(s=>fetchExact(s,fetcher)));
 const url=URL.createObjectURL(new Blob([sb],{type:'text/javascript'}));let solver;
 try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 const parse=b=>freeze(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b))),reference=parse(rb),manifest=parse(mb),example=parse(eb),schema=parse(xb);
 need(reference.cases.length===5&&manifest.equipment===DEVICE&&manifest.nodes===105&&manifest.triangles===19232&&manifest.motion.Hook_pose[0]===-.024&&manifest.motion.Stage_X[0]===-.015&&example.sampleId===SAMPLE.sampleId&&schema.properties.schema.const==='bts.bond-test-event.v1','Original source contract mismatch.');
 return Object.freeze({solver,reference,manifest,example,schema});
}
