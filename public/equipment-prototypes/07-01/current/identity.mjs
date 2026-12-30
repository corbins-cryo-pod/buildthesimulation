export const DEVICE='07-01',KEY='bts.instrument.07-01.fixed-sash-replay.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/07-01/cabinet.glb",
    "bytes": 1715436,
    "sha256": "b015a56e1771f7e0d79582bd2a54daf69f5d97d29af79e1605f35c88e67d1c05",
    "git": "9fe7ef721a868b781f6b50cb331abff312455898"
  },
  "session": {
    "path": "/equipment/07-01/session.mjs",
    "bytes": 8582,
    "sha256": "0c6c8f2b14048d9f93ea33b13b513472f290236d5318989ae79d41640173aec4",
    "git": "46a1a96611c51673fd551aae1c37128581aa1cf7"
  },
  "input": {
    "path": "/equipment/07-01/example-input.json",
    "bytes": 830,
    "sha256": "773b690a62e6620eedbd321c42cfee94f619103b036d9521feeed9bd9dcb9637",
    "git": "bbab933e6e0c659e091160b7adbc3ab5aedbf4d6"
  },
  "archive": {
    "path": "/equipment/07-01/example-session.json",
    "bytes": 6382,
    "sha256": "dd89d67beb5e24a9c35cc0f78a62b600bbd8ed75b809445587efb3efe56767f9",
    "git": "59a72976071c1ae5b075f8dd68d21355a38e773c"
  },
  "verification": {
    "path": "/equipment/07-01/verification.json",
    "bytes": 3976,
    "sha256": "41a4f762546de1352ffa029432241a5564b260abcf7dbf129d90cc72911d03fe",
    "git": "aa05c2378cf7daaba54f73eebafc89172e894f18"
  },
  "geometryEvidence": {
    "path": "/equipment/07-01/geometry-verification.json",
    "bytes": 1836,
    "sha256": "1a6a39b2a838acbb0e8ef3277f15e5188af1abe5a547f4de16a3a0d28a5c55e4",
    "git": "c043568dfb43005f97e7b6c880562b51a7193da4"
  }
});
export const EMBEDDED=freeze({path:'Original cabinet GLB binary chunk',bytes:1608640,sha256:'cbc0729f3f4d6a8a44fc7db41c0d7b8c10398927c5f3eac0204b7a335f8d263a'});
export const FIXTURES=freeze(['original','no-excursion-comparator']),CURSORS=freeze([0,2000,9999,10000,14000,15123,19000,21999,22000,26000,30000]),TOKEN_IDS=freeze(['SEALED-A','SEALED-B']);
const req=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadTeaching(fetcher=fetch,canContinue=()=>true){
 const keys=['session','input','archive','verification','geometryEvidence'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 // All original exact source reads and digest checks above still complete. A
 // retired station must not start a new module request in a departing document.
 if(!canContinue())return null;
 const u=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let solver;try{solver=await import(u)}finally{URL.revokeObjectURL(u)}
 // A retirement during an already-started import still revokes the original
 // object URL exactly once, then stops before decoding or publishing teaching.
 if(!canContinue())return null;
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));return Object.freeze({solver,...data,raw:freeze(raw)})
}
