/** 05-04 legacy alpha-SE, exact immutable original sources. */
export const DEVICE='05-04',KEY='bts.instrument.05-04.ellipsometry.v1',SCHEMA='bts.instrument.05-04.ellipsometry-session.v1';
export const ORIGINAL=Object.freeze({
 geometry:Object.freeze({path:'/equipment/05-04/alpha-se.glb',bytes:322616,sha256:'fed44bde8f8d5ed55192577c255ffb9737b2c57bb9b20716f1b87f79e02061d5',git:'0c7f900cc28bc6b1bb10dc6d71484de857df3e59',nodes:11,draws:36,triangles:6662,materials:11}),
 solver:Object.freeze({path:'/equipment/05-04/solver.mjs',bytes:9332,sha256:'88121cd011457433878e846685e13a423a75243b85db7cc9ea80ef6c7983bf52',git:'509e07f14e75ebce0162e3f765a9c5feb572f39b'}),
 reference:Object.freeze({path:'/equipment/05-04/independent-spectrum.json',bytes:11448,sha256:'aaa31162f306223e159908f8d42597e5e69eceb0ba53ad478ad88302cf959b07',git:'1edb2ea84b6c1fda25e6d35432f524cbd1de70aa'})
});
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
export async function loadScience(fetcher=fetch,importModule=async bytes=>{
 const url=URL.createObjectURL(new Blob([bytes],{type:'text/javascript'}));try{return await import(url)}finally{URL.revokeObjectURL(url)}
}){
 const [solverBytes,referenceBytes]=await Promise.all([fetchExact(ORIGINAL.solver,fetcher),fetchExact(ORIGINAL.reference,fetcher)]);
 const solver=await importModule(solverBytes),reference=JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(referenceBytes));
 return {solver,reference:freeze(reference)};
}
export function forensicBytes(raw){
 if(typeof raw!=='string')throw Error('No exact observed code units.');
 const b=new Uint8Array(raw.length*2),d=new DataView(b.buffer);
 for(let i=0;i<raw.length;i++)d.setUint16(i*2,raw.charCodeAt(i),true);
 return b;
}
