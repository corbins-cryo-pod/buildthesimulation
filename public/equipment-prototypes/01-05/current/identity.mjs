export const DEVICE='01-05',KEY='bts.instrument.01-05.analysis-synthetic.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'){for(const v of Object.values(x))if(v&&typeof v==='object'&&!Object.isFrozen(v))freeze(v);if(!Object.isFrozen(x))Object.freeze(x)}return x}
export const ORIGINAL=freeze({
  "geometry": {
    "path": "/equipment/01-05/analysis-console.glb",
    "bytes": 38408,
    "sha256": "1f294e70220442e90522edb3c17efa4d67ab86c694f1234d61492411ba5b186c",
    "git": "ff74535642c145fe3fc041dbd9ee3e952bf958f6"
  },
  "solver": {
    "path": "/equipment/01-05/analysis.mjs",
    "bytes": 6142,
    "sha256": "ae0b83f0d86a1afe40fd6090eaa59609a41171d1fcc9098a901e4cda26ac1573",
    "git": "cb93b45c41e6eb1e392815c1e252ea44f4d39cad"
  },
  "recording": {
    "path": "/equipment/01-05/example-recording.json",
    "bytes": 1729,
    "sha256": "3ad34b7eb63c36cffd2fb77616763be78ab3859dece220c3215ea4f104c06aec",
    "git": "82e8cac0c527535126ab3ea5fb796664760ae3ed"
  },
  "example": {
    "path": "/equipment/01-05/example-result.json",
    "bytes": 3798,
    "sha256": "24ca0ef93ef333809a0507cda6468ef650ff6cf6ffb664f47fe7f89229fd8c28",
    "git": "b3baa130f493f1637e7c1e89eb32c873a5fa6766"
  },
  "reference": {
    "path": "/equipment/01-05/reference-plan.json",
    "bytes": 868,
    "sha256": "2d138cc7abc60f2b7ba356c95a66c30fc921f36ed71250d8640060cd97577339",
    "git": "89dd97b4b53c59cd146dc0e58d00f6af97e8a2cf"
  },
  "manifest": {
    "path": "/equipment/01-05/vr-station.json",
    "bytes": 2029,
    "sha256": "ddcc9f8b11b90059c04b555e95ce27a5b321824aceb7d730da9907396f5643ab",
    "git": "7e0043f1e06ed40e4b01a98034c63347ee9b5af2"
  },
  "verification": {
    "path": "/equipment/01-05/verification.json",
    "bytes": 2594,
    "sha256": "fb42d5d765d0d6b3bf0bf73820a44e84daa53d65edd876f816a4b4e7c470fdfe",
    "git": "0d059524a10a46b79d1d3bd12be105f86ca00216"
  },
  "references": {
    "path": "/equipment/01-05/references.json",
    "bytes": 1076,
    "sha256": "e369282cf35a186b45ed5b3112c6f83e82d2b0ecb36c407acea44f44f0ca37c3",
    "git": "b7f5f08c5ed249f57c38f9086f28f44a2ea9171f"
  }
});
export const RECORDING=freeze({id:'toy-2ch-v1',revision:1,sampleRateHz:2000,startTimeS:0,unit:'uV',samples:40,channels:['A','B'],triggers:['sync-20','sync-21'],synthetic:true,hardwareConnected:false,measuredBiology:false});
const req=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadScience(fetcher=fetch){
 const keys=['solver','recording','example','reference','manifest','verification','references'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 const url=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let solver;try{solver=await import(url)}finally{URL.revokeObjectURL(url)}
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));
 return Object.freeze({solver,...data,raw:freeze(raw)})
}
