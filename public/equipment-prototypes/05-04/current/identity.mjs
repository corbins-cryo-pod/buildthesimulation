/** 05-04 legacy alpha-SE, exact immutable original sources. */
export const DEVICE='05-04',KEY='bts.instrument.05-04.ellipsometry.v1',LEGACY_SCHEMA='bts.instrument.05-04.ellipsometry-session.v1',SCHEMA='bts.instrument.05-04.ellipsometry-session.v2';
export const ORIGINAL=Object.freeze({
 geometry:Object.freeze({path:'/equipment/05-04/alpha-se.glb',bytes:322616,sha256:'fed44bde8f8d5ed55192577c255ffb9737b2c57bb9b20716f1b87f79e02061d5',git:'0c7f900cc28bc6b1bb10dc6d71484de857df3e59',nodes:11,draws:36,triangles:6662,materials:11}),
 solver:Object.freeze({path:'/equipment/05-04/solver.mjs',bytes:9332,sha256:'88121cd011457433878e846685e13a423a75243b85db7cc9ea80ef6c7983bf52',git:'509e07f14e75ebce0162e3f765a9c5feb572f39b'}),
 reference:Object.freeze({path:'/equipment/05-04/independent-spectrum.json',bytes:11448,sha256:'aaa31162f306223e159908f8d42597e5e69eceb0ba53ad478ad88302cf959b07',git:'1edb2ea84b6c1fda25e6d35432f524cbd1de70aa'})
});
// New authored finite receipt authority, not an original hardware/science asset.
export const PORTABLE_RECEIPTS=Object.freeze({path:'/equipment-prototypes/05-04/current/portable-fit-receipts.json',bytes:173915,sha256:'bb7e20f7f208c228592f9e4fa2b6e8bbe7beb44b97ffbfe83f21976701b1c751'});
const verifiedTables=new WeakSet();
export function assertVerifiedReceipts(table){if(!verifiedTables.has(table))throw Error('Exact verified portable receipt table required.');return table}
export const LIMIT=Object.freeze({events:160,captures:12,rawChars:512000,parkM:-.005,indexerTravelM:.008});
export const AOI=Object.freeze([65,70,75,90]);
export const SAMPLE=Object.freeze({id:'DIELECTRIC-REF-1234',materialRevision:0,body:Object.freeze({diameterMm:82,thicknessMm:2.3}),knownSyntheticThicknessNm:123.4,acceptanceIntervalNm:Object.freeze([123.38,123.42]),physicalContact:false,measuredPhysical:false,materialModified:false});
export const PIVOT=Object.freeze([0,.089,.037]);
export const freeze=o=>{if(o&&typeof o==='object'&&!Object.isFrozen(o)){Object.freeze(o);for(const v of Object.values(o))freeze(v)}return o};
const hex=a=>Array.from(new Uint8Array(a),v=>v.toString(16).padStart(2,'0')).join('');
export async function verifyBytes(bytes,spec){
 if(!(bytes instanceof ArrayBuffer)||bytes.byteLength!==spec.bytes||!globalThis.crypto?.subtle||hex(await crypto.subtle.digest('SHA-256',bytes))!==spec.sha256)throw Error('Original '+spec.path.split('/').at(-1)+' integrity mismatch.');
 return bytes;
}
export async function fetchExact(spec,fetcher=fetch){
 const res=await fetcher(spec.path);if(!res.ok)throw Error('Original station source unavailable: '+spec.path);
 return verifyBytes(await res.arrayBuffer(),spec);
}
export async function verifyPortableReceipts(bytes){
 await verifyBytes(bytes,PORTABLE_RECEIPTS);
 const table=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes)),digest=async o=>hex(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(JSON.stringify(o))));
 if(table.schema!=='bts.alpha-se.portable-fit-receipts.v1'||table.deviceId!==DEVICE||table.sampleId!==SAMPLE.id||table.materialRevision!==0||table.solverSHA256!==ORIGINAL.solver.sha256||table.referenceSHA256!==ORIGINAL.reference.sha256||table.authority.runtime!=='Node v24.24.0'||JSON.stringify(table.options)!=='{"minNm":0,"maxNm":1000,"resolutionNm":0.5,"agreementDeg":0.1}'||await digest(table.options)!==table.optionsSHA256)throw Error('Portable table typed authority mismatch.');
 if(table.legacyChrome.runtime!=='Chromium 158.0.8127.88'||table.legacyChrome.artifactId!==18149723180||table.legacyChrome.artifactSHA256!=='3a189568aafe43d7e7442e25922af26ef8290cb055a45dea8bec3198bd128b11'||table.legacyChrome.fixtureSHA256!=='ab65d3f792b4274980ea9d8b9be33806f9f8d8951a56cb97c9ac5598d739883b')throw Error('Observed legacy authority identity mismatch.');
 if(Object.keys(table.receipts).sort().join('/')!=='65/70/75/combined'||Object.keys(table.legacyChrome.receipts).sort().join('/')!=='70/combined')throw Error('Portable finite input coverage mismatch.');
 for(const [key,r] of Object.entries(table.receipts))if(r.id!=='reference-'+key||await digest(r.input)!==r.inputSHA256||await digest(r.fit)!==r.fitSHA256)throw Error('Portable receipt content digest mismatch.');
 for(const r of Object.values(table.legacyChrome.receipts))if(await digest(r.fit)!==r.fitSHA256)throw Error('Observed legacy fit digest mismatch.');
 const exact=freeze(table);verifiedTables.add(exact);return exact;
}
export async function loadScience(fetcher=fetch,importModule=async bytes=>{
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{return await import(url)}finally{URL.revokeObjectURL(url)}
}){
 const [solverBytes,referenceBytes,receiptBytes]=await Promise.all([fetchExact(ORIGINAL.solver,fetcher),fetchExact(ORIGINAL.reference,fetcher),fetchExact(PORTABLE_RECEIPTS,fetcher)]);
 const receipts=await verifyPortableReceipts(receiptBytes);
 const solver=await importModule(solverBytes),reference=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(referenceBytes));
 return {solver,reference:freeze(reference),receipts};
}
export function forensicBytes(raw){
 if(typeof raw!=='string')throw Error('No exact observed code units.');
 const b=new Uint8Array(raw.length*2),d=new DataView(b.buffer);
 for(let i=0;i<raw.length;i++)d.setUint16(i*2,raw.charCodeAt(i),true);
 return b;
}
