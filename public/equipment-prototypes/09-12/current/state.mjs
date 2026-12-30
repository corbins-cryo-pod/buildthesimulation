// Authored dimensionless graph and ratio illustration only; no device mapping.
export const DEVICE="09-12",SCHEMA="bts.09-12.abstract-slab-journal.v1",KEY_BODY="BTS-ABSTRACT-RATIO-ABC",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"47efa75b5616c0c075101e59ecbbb4f83288cde701d79c5749b4091620781a0b",solver:"4b6f7995dca73e46913191b19a4e8bb6656faf7b77db11b4e67e020294aff331",archive:"73a07a5e84d6a20636405eb15d49a27aa70f5c9945c80fd6f05486183a7db0d9",interactions:"cb1113c4219b6733cb1f9181e644dff700ed637ab7e785fb00a44e03255a1549",installed:"e6e997302ad17145755963c4a407649a93962ba5f9bd6ba2f903bda2e4b7f126",installedDecoded:"05775c6a86649c26f5f96edad63463ef980995352eb3e335d796f378cd7347fe"});
export const FLAGS=Object.freeze({virtualOnly:true,abstractDimensionlessMath:true,documentaryGeometryOnly:true,linkedToDevice:false,physicalProcess:false,physicalControl:false,physicalMeasurement:false,calibration:false,actualMaterial:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const NODES=freeze(["A","B","C"]),SCALES=freeze({length:[0,1,2,4],area:[1,2,4],factor:[0,1,2,4]});
const initial=()=>freeze({bodyId:KEY_BODY,phase:"idle",revision:0,length:1,area:1,factor:1,active:{A:true,B:true,C:true}});
export const terminal=s=>s?.phase==="idle";
function gcd(a,b){while(b){const r=a%b;a=b;b=r}return a}
function valid(s){return exact(s,["bodyId","phase","revision","length","area","factor","active"])&&s.bodyId===KEY_BODY&&terminal(s)&&Number.isSafeInteger(s.revision)&&s.revision>=0&&Object.keys(SCALES).every(k=>SCALES[k].includes(s[k]))&&exact(s.active,NODES)&&NODES.every(k=>typeof s.active[k]==="boolean")}
export function evaluate(s){
 if(!valid(s))fail("Invalid abstract input");
 const present=NODES.filter(k=>s.active[k]),edges=[["A","B"],["B","C"]].filter(([a,b])=>s.active[a]&&s.active[b]),components={};
 for(const k of NODES){if(!s.active[k]){components[k]=null;continue}const seen=new Set([k]),todo=[k];while(todo.length){const v=todo.shift();for(const [a,b] of edges){const n=a===v?b:b===v?a:null;if(n&&!seen.has(n)){seen.add(n);todo.push(n)}}}components[k]=[...seen].sort()}
 const missing=NODES.filter(k=>!s.active[k]),denominator=s.area*s.factor;let ratio=null,reason=null;
 if(missing.length)reason="missing-symbol";else if(denominator===0)reason="undefined-denominator";else{const g=gcd(s.length,denominator);ratio={numerator:s.length/g,denominator:denominator/g}}
 return freeze({schema:"bts.09-12.abstract-ratio-report.v1",authoritative:false,bodyId:KEY_BODY,revision:s.revision,inputs:{length:s.length,area:s.area,factor:s.factor},graph:{present,edges,components,missing,complete:missing.length===0},ratio,reason,flags:FLAGS});
}
export function makeStation(){
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[],state:initial()})}
 function reduce(s,type,p){if(!valid(s))fail("Invalid abstract state");if(type==="toggle-symbol"){if(!NODES.includes(p))fail("Unknown abstract symbol");return freeze({...s,revision:s.revision+1,active:{...s.active,[p]:!s.active[p]}})}
  if(!own(SCALES,type)||typeof p!=="string"||!SCALES[type].includes(Number(p))||String(Number(p))!==p)fail("Invalid discrete ratio input");const q=Number(p);if(s[type]===q)fail("Already selected");return freeze({...s,revision:s.revision+1,[type]:q})}
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");const next=reduce(e.state,type,p);return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,flags:FLAGS,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:next})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}if(!exact(x,["schema","deviceId","source","flags","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!equal(x.flags,FLAGS)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported abstract record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e}
 function eligible(s,type,p=null,count=0){try{append({schema:SCHEMA,journal:Array.from({length:count},()=>null),state:s},type,p);return true}catch{return false}}
 return Object.freeze({make,append,parse,diagnostic:evaluate,eligible});
}
