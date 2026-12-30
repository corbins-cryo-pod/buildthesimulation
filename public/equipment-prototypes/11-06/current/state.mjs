// Finite integer source grid and two inert authored envelope props. Durable
// input identity/events only; no floating result or physical fitting authority.
export const DEVICE="11-06",SCHEMA="bts.11-06.dry-placement-journal.v1",KEY_BODY="BTS-DRY-DESK-01",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"becd9e1effd6272c546601737dea0cdd09bf696ea7c06e9ccc48cca11b4cfcdc",solver:"578665850605e46592d0489f779c62fba500b18c7b661f98c1b70a1cf2e08b0b",archive:"f2271e5b1622ad06af0dd28b256fcdb2117a9139b3448635266373f0278cf5c5",interactions:"03a4f04e289239e1808584360fba47b507a87353103c6d1787217b6db6da5cd4",plan:"c4bf9e1296a7fa85a32537b118c36eec5a0a697d8aa9998f8ca5520e76d70835",installed:"20f2b71ce625c1ccafd8c0bc0c14edde9f9df4d1c886803e36468f4aa3893485",installedDecoded:"1e83df8a31c930b8043a95b3ef9d6496e811a2f7cb5dbecee6dbb0b5fc1b35c6"});
export const FLAGS=Object.freeze({virtualOnly:true,documentaryGeometryOnly:true,authoredDryEnvelope:true,physicalMounting:false,physicalClearance:false,physicalControl:false,physicalMeasurement:false,opticalTrain:false,opticalResponse:false,vibrationModel:false,calibration:false,actualMaterial:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>Object.hasOwn(v,k));
export const GRID=freeze({width:900,depth:750,pitch:25,columns:36,rows:30,border:12.5,originX:-437.5,originZ:-362.5});
export const MOUNTS=freeze({A:{width:80,depth:60,height:35},B:{width:70,depth:50,height:30}});
export const PRESETS=freeze({clear:{A:{col:12,row:14},B:{col:16,row:14}},collision:{A:{col:12,row:14},B:{col:12,row:14}},edge:{A:{col:12,row:14},B:{col:35,row:29}}});
const idx=(x,n)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=0&&x<n;
export const validCell=p=>exact(p,["col","row"])&&idx(p.col,GRID.columns)&&idx(p.row,GRID.rows);
export function center(p){if(!validCell(p))fail("Choose an existing nominal source cell");return freeze({x:GRID.originX+GRID.pitch*p.col,z:GRID.originZ+GRID.pitch*p.row})}
export function cellToken(p){if(!validCell(p))fail("Invalid nominal cell index");return String(p.col)+","+String(p.row)}
export function parseCell(raw){if(typeof raw!=="string"||!/^\d{1,2},\d{1,2}$/.test(raw))fail("Use canonical integer cell indices");const [col,row]=raw.split(",").map(Number),p={col,row};if(!validCell(p)||cellToken(p)!==raw)fail("Choose a valid hole: column 0–35 and row 0–29.");return freeze(p)}
const initial=()=>freeze({bodyId:KEY_BODY,phase:"idle",revision:0,layoutRevision:1,active:"B",pos:PRESETS.clear});
export const terminal=s=>s?.phase==="idle";
const valid=s=>exact(s,["bodyId","phase","revision","layoutRevision","active","pos"])&&s.bodyId===KEY_BODY&&terminal(s)&&idx(s.revision,JOURNAL_MAX+1)&&Number.isSafeInteger(s.layoutRevision)&&s.layoutRevision>=1&&s.layoutRevision<=s.revision+1&&["A","B"].includes(s.active)&&exact(s.pos,["A","B"])&&validCell(s.pos.A)&&validCell(s.pos.B);
export function makeStation(solver){
 if(!solver||!eq(solver.grid,GRID)||!eq(solver.mounts,MOUNTS)||!eq(solver.presets,PRESETS)||typeof solver.compare!=="function"||typeof solver.snap!=="function"||typeof solver.center!=="function")fail("Verified original geometric solver contract mismatch");
 // Exact verified runtime original report is separate and non-authoritative.
 function diagnostic(s){if(!valid(s))fail("Invalid saved dry placement");const report=solver.compare(s.pos,s.layoutRevision);return freeze({schema:"bts.11-06.dry-envelope-report.v1",authoritative:false,bodyId:KEY_BODY,revision:s.revision,layoutRevision:s.layoutRevision,active:s.active,source:SOURCE,scope:"Runtime original mathematical rectangular envelopes; no physical mounting, clearance, vibration or hardware control",report,flags:FLAGS})}
 // Convert an actual source top/recess ray into the original discrete cell.
 // Never persist a native floating hit; normalize the source origin-edge -0.
 function snapPoint(x,z){const q=solver.snap(x,z),p={col:q.col===0?0:q.col,row:q.row===0?0:q.row};if(!validCell(p))fail("Invalid original grid result");return cellToken(p)}
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[],state:initial()})}
 function reduce(s,type,p){if(!valid(s))fail("Invalid saved dry placement");let active=s.active,pos=s.pos,layoutRevision=s.layoutRevision;
  if(type==="select"&&["A","B"].includes(p))active=p;
  else if(type==="place"){const hole=parseCell(p);pos=freeze({...s.pos,[s.active]:hole});if(!eq(pos,s.pos))layoutRevision++}
  else if(type==="preset"&&typeof p==="string"&&Object.hasOwn(PRESETS,p)){pos=PRESETS[p];if(!eq(pos,s.pos))layoutRevision++}
  else if(type==="reset"&&p===null){pos=PRESETS.clear;active="B";if(!eq(pos,s.pos))layoutRevision++}
  else fail("Unsupported inert placement action");
  if(active===s.active&&eq(pos,s.pos))fail("Inert placement already at this input");
  const next={bodyId:KEY_BODY,phase:"idle",revision:s.revision+1,layoutRevision,active,pos};if(!valid(next))fail("Invalid updated dry placement");return freeze(next)
 }
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:reduce(e.state,type,p)})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","flags","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!eq(x.source,SOURCE)||!eq(x.flags,FLAGS)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported dry placement record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function eligible(s,type,p=null,count=0){try{append({schema:SCHEMA,journal:Array.from({length:count},()=>null),state:s},type,p);return true}catch{return false}}
 return Object.freeze({make,append,parse,diagnostic,eligible,snapPoint})
}
