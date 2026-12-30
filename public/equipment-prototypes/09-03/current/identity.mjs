export const DEVICE='09-03',KEY='bts.instrument.09-03.fixed-passive-archive.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/09-03/keithley-2450.glb",
    "bytes": 668796,
    "sha256": "ed3d7971ca1657ae31a1e9cd03dd6b4c5ef12d938eb6db9c2ed6826dd108beee",
    "git": "78af1738ad541ade97ddc21d869a059057f8ea25"
  },
  "solver": {
    "path": "/equipment/09-03/solver.mjs",
    "bytes": 6074,
    "sha256": "314c493c2092e5d79fa1ca3f0e2c08954b19ed6aa16fa99d54dca7c26a964f33",
    "git": "0cb1e303c09d6e02f6f60b517372a258d5e41390"
  },
  "archive": {
    "path": "/equipment/09-03/example-result.json",
    "bytes": 3924,
    "sha256": "abe719093f67c8766900b8c7e9bbf820a23fedaf50f513a464ce84297ba4e921",
    "git": "daa62fde2d24e7828f2c5e8854d9bda25582c094"
  },
  "waveform": {
    "path": "/equipment/09-03/example-waveform.json",
    "bytes": 643,
    "sha256": "e1288d927f9105f73e5ebd82aa825c3f1d8bce1d0d3add5fd5e1c8e748120c4e",
    "git": "2e6bdb65c6a26532d3b7b314e11038acaa7cbb44"
  },
  "reference": {
    "path": "/equipment/09-03/reference-cases.json",
    "bytes": 1625,
    "sha256": "4adfcef37c0b758f3beb53387d05d13222df738f9ef7370bc26095eb7c7d1656",
    "git": "f9dde30bb10963aec4e5dfc9768c64f4e9250f64"
  },
  "verification": {
    "path": "/equipment/09-03/verification.json",
    "bytes": 1708,
    "sha256": "ae96c411afff23f27c45596d7b84620d2622b809689f4cdc0d3e1057bd8d4b28",
    "git": "c74b2f9992670283499e0f3010716b09ddb5648d"
  },
  "interactions": {
    "path": "/equipment/09-03/interactions.json",
    "bytes": 2188,
    "sha256": "4fa78ed4c86216bfcd272b1bb85aa6a6572a7907232d0abffd6a8a8fa6c00044",
    "git": "38c91fafc024f68f9e0b53cf8c8157e1ef34c29c"
  },
  "geometryEvidence": {
    "path": "/equipment/09-03/geometry-check.json",
    "bytes": 926,
    "sha256": "5883761919eaef31abee62d42fb4739c60ad0b1f748ad7d43096bc11e379977e",
    "git": "b9b499451bbf53dfe915bc9ec865bf6e6a0cbe51"
  }
});
export const EMBEDDED=freeze({path:'Original Keithley 2450 GLB binary chunk',bytes:633096,sha256:'a316b99286e227a731c86f596073c7cdb09727b768f9935aca9769cc4fd78a3a'});
export const FIXTURES=freeze(['register-free','register-limited','reverse','local','remote','current-limited-voltage','disconnected','invalid']);
export const CURSORS=freeze(Array.from({length:11},(_,i)=>i));
export const CASE_NAMES=freeze({'register-free':'Ideal linear reference','register-limited':'Ideal limited comparison','reverse':'Signed opposite comparison','local':'Ideal apparent-value example','remote':'Ideal intrinsic-value example','current-limited-voltage':'Ideal ceiling comparison','disconnected':'Fixed unavailable example','invalid':'Fixed invalid example'});
const req=(ok,msg)=>{if(!ok)throw Error(msg)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadTeaching(fetcher=fetch,canContinue=()=>true){
 const keys=['solver','archive','waveform','reference','verification','interactions','geometryEvidence'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 // A retired source completes exact verification but must not initiate a
 // late module request. The healthy default imports the verified bytes only.
 if(!canContinue())return null;
 const u=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let solver;try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 if(!canContinue())return null;
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));return Object.freeze({solver,...data,raw:freeze(raw)})
}
