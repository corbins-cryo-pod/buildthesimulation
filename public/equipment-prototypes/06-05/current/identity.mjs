export const DEVICE='06-05',KEY='bts.instrument.06-05.detached-teaching.v1',SCHEMA=KEY;
export const LIMIT=Object.freeze({events:160,rawChars:256000});
export function freeze(x){if(x&&typeof x==='object'&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
export const ORIGINAL=freeze({
 geometry:{path:'/equipment/06-05/ne200.glb',bytes:505552,sha256:'96baa8bc8b985d6a61f1b211a5c05e1d1cc2cd3440a7eb9869bcb8422fe14dcb',git:'5b6b215117db3ce90b0398abd1b95bfa2b4361fb'},
 rectangle:{path:'/equipment/06-05/rectangle.mjs',bytes:981,sha256:'4d0889cedf5f41855524a284f66678bee567626199a6e4515e9a85c94978b504',git:'cb4a5a1b1f4c0132787dd84a934a65bc6edfdf82'},
 example:{path:'/equipment/06-05/example-rectangle.json',bytes:258,sha256:'c60d117b26d929712f89fce3799bfbcf61813d5f2a3ba8804437f3ffc5671cfa',git:'eaecc4fc18c2f7045259400f28589e327c5c152e'},
 sourceManifest:{path:'/equipment/06-05/vr.json',bytes:850,sha256:'30641188abfbd92c5b81bd333342a1aeb29a42a49909c8dd43b30211d7b45a13',git:'0447eade23e55cf97d067c2311e613392b267912'}
});
export const EMBEDDED=freeze({path:'Original NE200 GLB binary chunk',bytes:458156,sha256:'dcafd751d6ce63c7c5b91efd50acb5d8f67e412ad6b1da5e6148822379beeaa8'});
export const FIXTURE_IDS=freeze(['balanced','aligned','mixed']),SEEDS=freeze([11,29,47]),FRAMES=freeze([0,90]),WIDTHS=freeze([10,12.5,20]),ORIENTATION_ID='NE200-AXIAL-TEACHING-001',RECTANGLE_ID='NE200-DETACHED-RECTANGLE-001',ORIENTATION_VERSION='finite-equal-axial-v1';
const req=(a,m)=>{if(!a)throw Error(m)};
export async function verifyBytes(buffer,source){req(buffer instanceof ArrayBuffer&&buffer.byteLength===source.bytes,'Unexpected exact source byte length: '+source.path);const actual=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',buffer)),v=>v.toString(16).padStart(2,'0')).join('');req(actual===source.sha256,'Original source digest mismatch: '+source.path);return buffer}
export async function fetchExact(source,fetcher=fetch){const r=await fetcher(source.path,{cache:'no-store'});req(r.ok,'Original source HTTP '+r.status+': '+source.path);return verifyBytes(await r.arrayBuffer(),source)}
export async function loadTeaching(fetcher=fetch){
 const keys=['rectangle','example','sourceManifest'],buffers=await Promise.all(keys.map(k=>fetchExact(ORIGINAL[k],fetcher)));
 const u=URL.createObjectURL(new Blob([buffers[0]],{type:'text/javascript'}));let rectangle;try{rectangle=await import(u)}finally{URL.revokeObjectURL(u)}
 const raw=Object.fromEntries(keys.slice(1).map((k,i)=>[k,new TextDecoder('utf-8',{fatal:true,ignoreBOM:true}).decode(buffers[i+1])]));
 const data=Object.fromEntries(Object.entries(raw).map(([k,v])=>[k,freeze(JSON.parse(v))]));return Object.freeze({rectangle,...data,raw:freeze(raw)})
}
