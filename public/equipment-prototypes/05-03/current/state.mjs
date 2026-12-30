// Exact original ideal geometric dilation; canonical journal stores inputs only.
export const SCHEMA="bts.icon.afm-teaching.v1",JOURNAL_MAX=96,RAW_MAX=1800000,GRID_MAX=750000,SCAN_MAX=12;
export const SOURCE=Object.freeze({model:"93ef65e3276e1ad192b21e81b0989bf443491feded17f6d328342adfc09cc0ce",solver:"76dede75967dc808bfb4fe68ce44b16bc028725208f5c43bfa9ee54474ca682a",legacyStation:"0b9c5b2363a38195dec87eecbac03504332dd33a956c9edb2c2eaac575714069",archive:"f0b3f6a1846247bbc8aa96aeb33d2a18db4697d4cbf28b2f5e4c5f29a1660f2a",geometry:"d2b059603b8fcb17f6a0b039b11cfe717d333ad96dec686676cda50726a0b8c3",handoff:"4794c8407d95fc0b19a91a139d2e1e2b7f739a9b7a4171a19153153088788d2e",targets:"8f69e79428fcd57f100d4f59147a351b85634846c72de83062d0d3a56f54e12f",verification:"a5daec158aab56ad29f03ab0d5bd9b116530ba76080832e3b2bc3e795566e844",binding:"9fdfb7fbf533eb5402cf6f52957c8f10d86a0c5977857aa75f175f3e47814b1f",historical:"e7e8ca0aa6f6783a0d74e3245327efa5a49c3b592912c4a7e6c01c5704ce8196",historicalDecoded:"8e2d04fbd9d2af4b1fce9e8e808206a75cf60638d1c6425bda63471b72aea797"});
export const FLAGS=Object.freeze({idealRigidSphere:true,configurationConfirmed:false,physicalMeasurement:false,validatedHardware:false,physicalContact:false,physicalClearance:false,realFeedback:false,realCantileverDynamics:false,actualVacuum:false,calibrated:false,qualified:false,crossStation:false,derivedGridAlreadyDilated:true});
export const FIELDS=Object.freeze(["source","sampleId","parentRevision","scanNm","points","heightNm","widthNm","radiusNm","offsetNm"]);
export const GRID_FIELDS=Object.freeze(["schema","sampleId","revision","units","frame","pitchNm","heightsNm","validIndex","provenance"]);
export const COUPON="BTS-ICON-DRY-COUPON-01";
export const terminal=s=>!!s&&s.loaded===true&&s.doorOpen===false&&s.engaged===false;
const req=(v,m)=>{if(!v)throw Error(m)},exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o};
const integer=(v,lo,hi)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=lo&&v<=hi;
const finite=(v,lo,hi)=>typeof v==="number"&&Number.isFinite(v)&&!Object.is(v,-0)&&v>=lo&&v<=hi;
const rev=s=>s.inputRevision+1;
export function recoveryCost(s){return s.loaded?(s.engaged||s.doorOpen?1:0):(s.doorOpen?2:3)}
// Small deterministic SHA-256 for exact retained UTF-8 input bytes during sync
// canonical replay. Native digest also verifies the file before consent.
const K=new Uint32Array([0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2]);
const rr=(x,n)=>(x>>>n)|(x<<(32-n));
export function sha256Text(text){
 req(typeof text==="string","Input bytes unavailable");const b=new TextEncoder().encode(text),l=(b.length+9+63)&~63,d=new Uint8Array(l),dv=new DataView(d.buffer);d.set(b);d[b.length]=128;dv.setUint32(l-4,b.length*8,false);
 const h=new Uint32Array([0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19]),w=new Uint32Array(64);
 for(let j=0;j<l;j+=64){for(let i=0;i<16;i++)w[i]=dv.getUint32(j+4*i,false);for(let i=16;i<64;i++){const x=w[i-15],y=w[i-2];w[i]=(rr(x,7)^rr(x,18)^(x>>>3))+w[i-16]+(rr(y,17)^rr(y,19)^(y>>>10))+w[i-7]}
  let [a,b,c,d,e,f,g,z]=h;for(let i=0;i<64;i++){let t=(z+(rr(e,6)^rr(e,11)^rr(e,25))+((e&f)^((~e)&g))+K[i]+w[i])>>>0,u=((rr(a,2)^rr(a,13)^rr(a,22))+((a&b)^(a&c)^(b&c)))>>>0;z=g;g=f;f=e;e=(d+t)>>>0;d=c;c=b;b=a;a=(t+u)>>>0}for(const [i,x] of [a,b,c,d,e,f,g,z].entries())h[i]=(h[i]+x)>>>0
 }return [...h].map(x=>x.toString(16).padStart(8,"0")).join("")
}
export function verifiedGrid(M,p){
 req(p&&Object.keys(p).join()==="raw,sha256"&&typeof p.raw==="string"&&p.raw.length<=GRID_MAX&&new TextEncoder().encode(p.raw).length<=GRID_MAX&&new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}).decode(new TextEncoder().encode(p.raw))===p.raw&&sha256Text(p.raw)===p.sha256,"Exact bounded imported grid bytes/digest differ");
 const obj=JSON.parse(p.raw);req(obj&&typeof obj==="object"&&!Array.isArray(obj)&&Object.keys(obj).every(k=>GRID_FIELDS.includes(k)),"Unsupported grid fields");
 const g=M.parseMap(obj);req(g.heightsNm.every(row=>row.every(v=>!Object.is(v,-0))),"Negative zero grid values unsupported");
 return freeze({grid:g,receipt:{sha256:p.sha256,sourceId:g.sampleId,sourceRevision:g.revision,sourcePoints:obj.heightsNm.length,usableSourcePoints:g.heightsNm.length,pitchNm:g.pitchNm,trimmedMargin:obj.validIndex?.first??0,provenance:g.provenance,alreadyDilated:g.provenance.startsWith("AFM 05-03 APPARENT surface"),sourceKind:p.sha256===SOURCE.archive?"original project archive":"supplied grid file",importedUserData:p.sha256!==SOURCE.archive,notMeasurement:true}})
}
function validateSettings(M,c,current=null){
 req(c&&Object.keys(c).join()===FIELDS.join()&&["ridge","mesa","flat","import"].includes(c.source)&&typeof c.sampleId==="string"&&c.sampleId.trim().length>0&&c.sampleId.length<=64&&integer(c.parentRevision,0,1e8)&&finite(c.scanNm,16,2000)&&integer(c.points,17,257)&&finite(c.heightNm,0,100)&&finite(c.widthNm,1,1000)&&finite(c.radiusNm,0,100)&&finite(c.offsetNm,-250,250),"Unsupported ideal geometry/settings");
 if(c.source==="import"){req(current?.receipt&&c.sampleId===current.receipt.sourceId&&c.parentRevision===current.receipt.sourceRevision&&c.points===current.receipt.usableSourcePoints&&c.scanNm===current.receipt.pitchNm*(c.points-1),"Imported source geometry/identity is immutable");}
 else M.makeSample(c);
 return c
}
export function verifyReference(M,{archive,targets,verification,geometry,binding}){
 const IDs=["peak","apex8","apex20","preserve","point","edge","plateau","rms","sa","increase","reject"];
 req(Array.isArray(verification)&&verification.length===IDs.length&&Array.isArray(targets.cases)&&targets.cases.length===IDs.length&&IDs.every((id,i)=>verification[i]?.id===id&&verification[i].pass===true&&targets.cases[i][0]===id),"Original exact verification IDs differ");
 req(geometry.asset.bytes===1355852&&geometry.asset.nodes===221&&geometry.asset.meshes===214&&geometry.asset.triangles===20317&&Array.isArray(geometry.rows)&&geometry.rows.length===12&&geometry.rows.every(x=>x.pass===true)&&binding.geometry.nodes===221&&binding.controls.map(x=>x.name+":"+x.action).join()==="ACCESS_HATCH:door,CHUCK_200:load,ENGAGE_HEAD:engage,SCREEN:scan","Original metric geometry/controls differ");
 const p=M.defaults,a=M.scan(p),b=M.scan({...p,radiusNm:20}),c=M.scan({...p,radiusNm:0}),flat=M.scan({...p,source:"flat"}),g=M.scan({...p,source:"import",radiusNm:0},{schema:"bts.topography-grid.v1",sampleId:"BILEVEL",revision:4,units:"nm",frame:M.frame,pitchNm:2,heightsNm:Array.from({length:18},()=>Array.from({length:18},(_,i)=>i<9?0:4))});
 let reject=false;try{M.scan({...p,heightNm:12})}catch{reject=true}
 const values=[a.metrics.peakToValleyNm,a.metrics.centerPositiveSpanNm,b.metrics.centerPositiveSpanNm,b.metrics.peakToValleyNm,c.metrics.centerPositiveSpanNm,a.apparentHeightsNm[64][78],flat.metrics.SqNm,g.metrics.SqNm,g.metrics.SaNm,+(b.metrics.centerPositiveSpanNm>a.metrics.centerPositiveSpanNm),+reject];
 req(values[1]===32&&values[2]===42&&values[0]===4&&values[3]===4&&IDs.every((id,i)=>{const [k,name,expected,tolerance,unit]=targets.cases[i],q=verification[i];return k===id&&q.test===name&&q.expected===expected&&q.tolerance===tolerance&&q.unit===unit&&Math.abs(values[i]-expected)<=tolerance&&Math.abs(values[i]-q.actual)<=tolerance}),"Original fixed analytical benchmark differs");
 const ar=M.parseMap(archive);req(ar.sampleId==="MESA-20-CONTROL"&&ar.revision===3&&ar.pitchNm===2&&ar.heightsNm.length===33&&ar.heightsNm[16][16]===4,"Original mesa archive differs");return true
}
export function makeStation(M,refs){
 verifyReference(M,refs);
 const initial=()=>({settings:{...M.defaults},inputRef:null,inputReceipt:null,inputRevision:0,scanSerial:0,acquiredInputRevision:null,loaded:true,engaged:true,doorOpen:false,cutaway:true,fixtureId:COUPON});
 const env=(journal,state)=>freeze({schema:SCHEMA,station:"05-03",source:SOURCE,flags:FLAGS,journal,state}),make=()=>env([],initial());
 let grids=new Map(),scans=new Map(),synthetics=new Map();
 const remember=(map,key,value,max=6)=>{map.set(key,value);while(map.size>max)map.delete(map.keys().next().value);return value};
 const importGrid=p=>grids.has(p.raw)&&grids.get(p.raw).receipt.sha256===p.sha256?grids.get(p.raw):remember(grids,p.raw,verifiedGrid(M,p),3);
 function imported(s,j){if(s.inputRef===null)return null;const e=j[s.inputRef-1];req(e?.type==="import-grid","No exact input receipt");const g=importGrid(e.p);req(exact(g.receipt,s.inputReceipt),"Grid source receipt differs");return g}
 function sample(s,j){const imp=imported(s,j);if(imp)return imp.grid;const key=JSON.stringify(s.settings);return synthetics.get(key)||remember(synthetics,key,freeze(M.makeSample(s.settings)),4)}
 function scan(s,j){const imp=imported(s,j);const key=JSON.stringify(s.settings)+(imp?j[s.inputRef-1].p.raw:"");return scans.get(key)||remember(scans,key,freeze(M.scan(s.settings,imp?.grid)),SCAN_MAX)}
 function advance(s,type,p,seq,j){
  let n;
  if(type==="door"){req(p===null&&!s.engaged,"Withdraw the virtual probe before hatch motion");n={...s,doorOpen:!s.doorOpen,acquiredInputRevision:null}}
  else if(type==="load"){req(p===null&&s.doorOpen&&!s.engaged,"Open the virtual hatch and withdraw the probe before moving this coupon");n={...s,loaded:!s.loaded,acquiredInputRevision:null}}
  else if(type==="engage"){req(p===null&&(s.engaged||s.loaded&&!s.doorOpen),"Coupon on chuck and hatch closed before virtual engagement");n={...s,engaged:!s.engaged,acquiredInputRevision:null}}
  else if(type==="cutaway"){req(p===null,"Cutaway is an inspection display only");n={...s,cutaway:!s.cutaway}}
  else if(type==="edit"){req(s.loaded&&!s.doorOpen&&p&&Object.keys(p).join()===FIELDS.join()&&!exact(p,s.settings),"No changed valid teaching settings, or coupon not ready");
   const imp=imported(s,j);if(p.source==="import"){req(s.settings.source==="import"&&FIELDS.filter(k=>k!=="radiusNm").every(k=>p[k]===s.settings[k]),"Imported source settings are immutable; only modeled radius may change");validateSettings(M,p,imp);n={...s,settings:copy(p),inputRevision:rev(s),acquiredInputRevision:null}}
   else{validateSettings(M,p);req(p.parentRevision===0,"Synthetic source revision must remain original R0");n={...s,settings:copy(p),inputRef:null,inputReceipt:null,inputRevision:rev(s),acquiredInputRevision:null}}
  }
  else if(type==="import-grid"){req(terminal(s),"Withdraw and return the dry coupon to the closed hatch before explicit grid replacement");const imp=importGrid(p),g=imp.grid;const c={...s.settings,source:"import",sampleId:g.sampleId,parentRevision:g.revision,scanNm:(g.heightsNm.length-1)*g.pitchNm,points:g.heightsNm.length};validateSettings(M,c,imp);n={...s,settings:c,inputRef:seq,inputReceipt:imp.receipt,inputRevision:rev(s),acquiredInputRevision:null}}
  else if(type==="scan"){req(p===null&&s.loaded&&s.engaged&&!s.doorOpen&&s.scanSerial<SCAN_MAX,"Acquire only with coupon loaded, hatch closed, probe engaged, and available teaching scan budget");scan(s,j);n={...s,scanSerial:s.scanSerial+1,acquiredInputRevision:s.inputRevision}}
  else throw Error("Unknown dry AFM event");
  req(JOURNAL_MAX-seq>=recoveryCost(n),"Journal reserve: leave enough events to restore closed hatch, same loaded coupon and withdrawn probe");return n
 }
 function replay(j){req(Array.isArray(j)&&j.length<=JOURNAL_MAX,"Invalid bounded AFM journal");let s=initial();for(let i=0;i<j.length;i++){const e=j[i];req(e&&exact(e,{seq:i+1,type:e.type,p:e.p}),"Invalid journal row");s=advance(s,e.type,e.p,i+1,j)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Invalid bounded canonical record text");const e=JSON.parse(raw),s=replay(e.journal),q=env(copy(e.journal),s);req(raw===JSON.stringify(q)&&exact(e,q)&&raw.length+256*recoveryCost(s)<=RAW_MAX,"Canonical exact input replay/provenance or recovery byte reserve differs");return q}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; export and explicitly start new record");const row={seq,type,p:copy(p)},j=[...old.journal,row],n=env(j,advance(old.state,type,row.p,seq,j));req(JSON.stringify(n).length+256*recoveryCost(n.state)<=RAW_MAX,"Record byte budget; export and explicitly start new record");return n}
 function result(e){const s=e.state;return s.acquiredInputRevision===s.inputRevision?scan(s,e.journal):null}
 return Object.freeze({make,parse,append,result,sample:e=>sample(e.state,e.journal),canAct:(e,t,p=null)=>{try{append(e,t,p);return true}catch{return false}},reference:true})
}
export function cursorXY(result,i){if(!result)return null;const n=result.coordinatesNm.length;req(integer(i,0,n*n-1),"Invalid replay pixel");const y=Math.floor(i/n),j=i%n;return {x:y%2?n-1-j:j,y}}

