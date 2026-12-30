export const DEVICE='04-02',KEY='bts.instrument.04-02.etch-schematic.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/04-02/oxford-icp180.gltf",
    "bytes": 169036,
    "sha256": "ae84d41ed42852c5e14bc69f899444625b0b0bc344473cdec80ccda0c12ccace",
    "git": "5622509c63aabb435c2aad775a5e13752f278101"
  },
  "solver": {
    "path": "/equipment/04-02/etch-engine.mjs",
    "bytes": 6794,
    "sha256": "c2db0f180f15abc20e7f1f310e0a25f5ba35bae5203567ee2e86b7c4f9704557",
    "git": "2b890a630553ff1ec3df1973a7ce2454f971b3f0"
  },
  "template": {
    "path": "/equipment/04-02/calibration-example.json",
    "bytes": 850,
    "sha256": "ee6ec4ac3638fd0f3d20a9f0f2564dbfbff9fb8a6c05c433fd894a4de661b02d",
    "git": "aec8e71af3235d7aa77d58d64f33660482eab200"
  },
  "example": {
    "path": "/equipment/04-02/example-result.json",
    "bytes": 1932,
    "sha256": "efc7e28924bb980e7c1dd15452c7681222b020587a45cd818ed6f1de198453ba",
    "git": "3a06d95d8be7eb747f97b0c3019099cc33b87290"
  },
  "modelSource": {
    "path": "/equipment/04-02/model-source.json",
    "bytes": 96652,
    "sha256": "00371a1e3c01e94e8af326b08c430cbb8a0d8f6b7754502b716be7ffb50d18bf",
    "git": "f1ec059041586577fa95c5d4571ae0a3bffb3802"
  }
});
export const EMBEDDED=freeze({path:'Original embedded glTF buffer',bytes:88296,sha256:'f5c512c658a611296507f4a92eab6f0b1e315f14889db8443e301be61da478e5'});
export const SAMPLE=freeze({id:'SOI-04-02-001',revision:0,waferMm:100,stack:'ZEP/Si/SiO2'});
export const CALIBRATIONS=freeze(['legacy-summary','synthetic-template']);
export const CASES=freeze(['reference','mask-limit','oxide-entry','grid-comparison','outside']);
const req=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const keys=['solver','template','example','modelSource'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 const u=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let solver;try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));
 return Object.freeze({solver,...data,raw:freeze(raw)})
}
