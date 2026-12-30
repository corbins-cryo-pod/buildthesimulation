export const DEVICE='10-07',KEY='bts.instrument.10-07.inert-coordinate-archive.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/10-07/sutter-mp285.glb",
    "bytes": 156712,
    "sha256": "5b97fa1faac27716a7cf899b40cead94b734ed5b9876d1e6867e91e7cd28d1b7",
    "git": "f0ca43269e29d7809db24299ed87ae5d18c37a6c"
  },
  "solver": {
    "path": "/equipment/10-07/solver.mjs",
    "bytes": 2324,
    "sha256": "87260478dbd76a6e3feffad6477fd2265e1398a905a183912d1e4508bd7cb9bc",
    "git": "6b918767d667eaab60c7b039e1c94b92f7eb3a2e"
  },
  "archive": {
    "path": "/equipment/10-07/example-pose.json",
    "bytes": 941,
    "sha256": "55c05d88a41834ba5ad1332623dffef56854ab2fe175a16e0a76a49e8700c616",
    "git": "4ade667a2bc8003b9d7dcadd9b53e12771f65be9"
  },
  "reference": {
    "path": "/equipment/10-07/reference-plan.json",
    "bytes": 1476,
    "sha256": "476e938e7c21b6d07f88e54974b83f4db88b1836c4ee2a0ba257523142511675",
    "git": "a5b302856cb78d3629f1812c2a15501a1f805d55"
  },
  "verification": {
    "path": "/equipment/10-07/verification.json",
    "bytes": 1844,
    "sha256": "fdd3f3a9688d19202f25e8b3b620b1cea4408d38ccfd1e7a4af7ece97a7eb52c",
    "git": "f1a4c1c9a304767812c2b93227ae78db1d3d3126"
  },
  "interactions": {
    "path": "/equipment/10-07/interactions.json",
    "bytes": 1936,
    "sha256": "a0c012e8b9eadc1b35871c3e29b83bd204e05b9df7b77e2b7a28baef8dd8ea40",
    "git": "0b513a4605946a7fad722df83c45f0658cfb5a84"
  }
});
export const HISTORICAL=freeze({gzip:{path:'/simulations/crystal-palace/working-models/10-07.glb.gz',bytes:294301,sha256:'7301452c3f78df75bf7b929c6cc5a1edab56678e9dd9e92db911cd4241da146a',git:'69e9d76b46a6cb91f9ce4655c124dd7f5318fb1e'},decoded:{path:'Original installed decoded GLB',bytes:1597124,sha256:'a9ea09fb9acd6facbb561ec5c4e0a7d31b86bff34443d4078a18d5b157498ea1'},binary:{path:'Original installed binary chunk',bytes:1535504,sha256:'732bdbcce1d7f9f91fec0d1ddbe6839cce68c200f79b3b133bf9d1d606f40141'},texture:{path:'Original installed embedded PNG',bytes:14216,sha256:'4b931fafd2287d1990c9f98bf463470b2e349e1ad6d0ad8bceeeba68cc647995',width:1100,height:128}});
export const EMBEDDED=freeze({path:'Original MP-285/T GLB binary chunk',bytes:131592,sha256:'48f78806f98ff4cc9a458170073373612f215a4c10cfd39a76a27f9a5004480c'});
export const FIXTURES=freeze(['rotated-axis','positive-bound','negative-z','zero-frame']);
export const CASE_NAMES=freeze({'rotated-axis':'Rotated source axis','positive-bound':'Positive abstract bound','negative-z':'Negative abstract Z bound','zero-frame':'Zero displacement'});
const req=(ok,msg)=>{if(!ok)throw Error(msg)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok&&r.status===200,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadTeaching(fetcher=fetch,canContinue=()=>true){
 const keys=['solver','archive','reference','verification','interactions'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 // A retired source completes exact verification but must not initiate a
 // late module request. The healthy default imports the verified bytes only.
 if(!canContinue())return null;
 const u=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let solver;try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 if(!canContinue())return null;
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));return Object.freeze({solver,...data,raw:freeze(raw)})
}
