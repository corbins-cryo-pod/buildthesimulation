export const DEVICE='01-04',KEY='bts.instrument.01-04.connectomics-synthetic.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/01-04/connectomics-console.glb",
    "bytes": 170392,
    "sha256": "7b51ef9ae266106c1fc2dc57ce1329760df510c6d400e6f2ec8bc94ea763e385",
    "git": "12a219db63d23bd039ae2fc7c61b20441e808caa"
  },
  "solver": {
    "path": "/equipment/01-04/solver.mjs",
    "bytes": 6606,
    "sha256": "e654e49929d4748d86d3b5e1b29f3397219886e62af0d9864f47994b7bdad684",
    "git": "53d80be199b445d14931887fc24084fa316fcec6"
  },
  "volume": {
    "path": "/equipment/01-04/tiny-volume.json",
    "bytes": 8444,
    "sha256": "da0ee73047a9c8b8d00a0f05b83b3c5cb12d90d9080381c6c682de53b45f9147",
    "git": "70dfe3b8346cd400f51048d9f0776889d49d047d"
  },
  "reference": {
    "path": "/equipment/01-04/reference-cases.json",
    "bytes": 1147,
    "sha256": "2552004c8646489160151273ab61c44025c03e4409dd6f679ee693ea9f16f136",
    "git": "3d6ba89b5a53547d221b0e97b6add7d65e6d99a4"
  },
  "manifest": {
    "path": "/equipment/01-04/xr-manifest.json",
    "bytes": 1247,
    "sha256": "79299e35e2b761e200f84b7701f3cb841e69952b2e6d70ca2305c3a3d57325d8",
    "git": "5b597845924b8e4a13dc90c5e97cb75de75234b8"
  },
  "example": {
    "path": "/equipment/01-04/example-annotation.json",
    "bytes": 1873,
    "sha256": "2812a345e342e006d485ff47d4a74eb931b5cd744a70e68072af82b30f88eb8b",
    "git": "d7bafe70848ab5e590e3da87e4608140643426d1"
  },
  "verification": {
    "path": "/equipment/01-04/verification.json",
    "bytes": 2433,
    "sha256": "7e98e11e6b4fb280ff1d336f116bf1fecc2164efcdff5bade15197a307e06a1b",
    "git": "f6fc274e667b6aa855e0d45a97ae3c0ba1c58c7b"
  }
});
export const VOLUME=freeze({id:'BTS-SYN-TILES-001',revision:'synthetic-r1',originNm:[1000,-200,500],pitchNm:[8,8,40],shape:[16,12,8],exclusiveHighNm:[1128,-104,820],seamNm:[1064,-148,680],synthetic:true,authenticTissue:false,serviceConnected:false});
const need=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){need(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');need(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});need(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const [sb,vb,rb,mb,eb,pb]=await Promise.all([ORIGINAL.solver,ORIGINAL.volume,ORIGINAL.reference,ORIGINAL.manifest,ORIGINAL.example,ORIGINAL.verification].map(s=>fetchExact(s,fetcher)));
 const url=URL.createObjectURL(new Blob([sb],{type:'text/javascript'}));let solver;try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 const parse=b=>freeze(JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(b)));
 const volume=parse(vb),reference=parse(rb),manifest=parse(mb),example=parse(eb),verification=parse(pb);
 need(volume.volumeId===VOLUME.id&&volume.revision===VOLUME.revision&&reference.cases.length===12&&verification.cases.length===12&&verification.cases.every(c=>c.outcome==='PASS')&&manifest.deviceId===DEVICE&&manifest.nodes.length===4&&example.volumeId===VOLUME.id,'Exact synthetic source contract mismatch.');
 return Object.freeze({solver,volume,reference,manifest,example,verification});
}
