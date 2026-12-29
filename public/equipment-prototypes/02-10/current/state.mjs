// Delta12AQ virtual cassette handling and separate local resist prediction.
// Original historical/source/solver assets are immutable comparators.
export const STATION="02-10", SCHEMA="bts.delta12aq.current.v2", JOURNAL_MAX=192;
export const SOURCE=Object.freeze({
 model:"bb5707b1fa7f35f81d7ba0c43621eac9e4df824b9f86efa0dd99d37dbf0a0878",
 historicRig:"dd5b9739358185f177ec42d1a0133588a61af9d8e1e7add10a10abc9cf05e404",
 historicHTML:"93c7543bf5315ca1ab8a88c4005f28b9e3911aae74b369ffa0fe6832721edb53",
 solver:"52e530e2aa90ed2492187b9bee2b722ca35e47fe4209e6150ec7ebd12f47537c",
 upstream:"6e2d631534f63236b5ff9771d30edf6e9f6fa157c3398a2b275ee196e8f340d5",
 installed:"a889cb10b3413c931dc550bb49808070a9bfde4804072b8bc2723faf96fa5d95",
 decoded:"88f1a364d9be59d0e0dcb9fa67fc3f7b3910aead477f0da80d85bfbc0706287f"
});
export const MAX_CELLS=16384, MAX_SOURCE_CHARS=250000, MAX_RAW_CHARS=1600000;
const copy=x=>JSON.parse(JSON.stringify(x)), eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
const require=(ok,msg)=>{if(!ok)throw Error(msg)};
const obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const shape=(x,keys)=>obj(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const actions=new Set(["power","door","dockInput","dockOutput","load","program","source","parameter","start","advance","hold","recover","ack","unload","reset"]);
const phases=new Set(["transfer-in","dry-inspect","predict","rinse","dry","transfer-out","recover"]);
export const active=s=>phases.has(s.phase);
export const canHold=s=>active(s)&&s.phase!=="recover";
export const terminal=s=>s.phase==="idle"&&s.custody==="outside"&&!s.door&&!s.held;
const settings=["model","tone","developer","initialNm","threshold","timeS","C","rMin","rMax","n","mTh"];
const flags=freeze({virtualOnly:true,physicalHardware:false,liquidUsed:false,measuredResist:false,calibrated:false,operationQualified:false,wholeWaferInference:false,mechanicalClearanceQualified:false,materialRevisionChanged:false,diagnosticResultAuthoritative:false});
function safeJSON(x,depth=0){
 require(depth<30,"Metadata nesting outside session contract");
 if(x===null||typeof x==="string"||typeof x==="boolean")return;
 if(typeof x==="number"){require(Number.isFinite(x),"Non-finite input");return}
 require(typeof x==="object","Non-JSON value");
 if(Array.isArray(x)){for(const v of x)safeJSON(v,depth+1);return}
 for(const [k,v] of Object.entries(x)){require(!["__proto__","prototype","constructor"].includes(k),"Unsafe metadata key");safeJSON(v,depth+1)}
}
// Recovery reserves the worst-case finite hold/recovery/ack/open/unload/close;
// a repeated hold is refused before it can consume the last return event.
export function recoveryCost(s){
 if(s.phase==="recover")return 5;
 if(active(s))return 7;
 if(s.held)return 6;
 if(s.phase==="complete"||s.phase==="aborted")return 3+(s.door?0:1);
 if(s.phase==="readyOutput"||s.phase==="readyReturn")return (s.door?0:1)+2;
 if(s.custody==="input")return (s.door?0:1)+2;
 if(s.door)return 1;
 return 0;
}
export function makeStation(solver,upstream){
 const {fixture,ladder,defaults}=solver;
 require(typeof solver.develop==="function"&&upstream?.equipmentId==="02-01"&&upstream?.sampleId==="WAFER-MA6-001"&&upstream.revision===2&&upstream.grid.values.length===6400,"Wrong source contract");
 const known={fixture:freeze(fixture()),ladder:freeze(ladder()),upstream:freeze(copy(upstream))};
 function sourceCheck(x,p){
  safeJSON(x);require(JSON.stringify(x).length<=MAX_SOURCE_CHARS,"Source exceeds durable teaching session budget");
  require(x?.schema==="bts.lithography.latent-dose.v1","Expected bts.lithography.latent-dose.v1 optical source schema");
  require(typeof x?.sampleId==="string"&&x.sampleId.trim().length>0&&x.sampleId.length<=120&&!/[\u0000-\u001f]/.test(x.sampleId),"Unusable sample identity");
  require(x.sample?.diameterMm===150&&x.sample.widthMm===150&&x.sample.heightMm===150,"Selected physical model uses 150 mm full circular tooling only");
  require(x.grid?.nx*x.grid?.ny<=MAX_CELLS,"This persistent prototype supports up to 16384 local ROI cells; original numerical laboratory remains separate");
  require(typeof x.provenance==="string"&&x.provenance.length<=2000,"Input provenance text required; imported metadata is not independently authenticated");
  require(x.revision>=0&&Number.isSafeInteger(x.revision)&&x.revision<Number.MAX_SAFE_INTEGER,"Invalid input revision");
  // Canonical authority deliberately uses only deterministic arithmetic and
  // comparisons, never original transcendental dissolution/clearing output.
  // The prototype conservatively requires the exact rectangular ROI to lie
  // inside the 75 mm circle (no platform-sensitive hypot boundary tolerance).
  const g=x.grid??{},range=(v,a,b,n)=>require(typeof v==="number"&&Number.isFinite(v)&&v>=a&&v<=b,n+" outside canonical bounds");
  range(x.sample.thicknessUm,1,5000,"Substrate thickness (um)");
  require(g.unit==="mJ/cm2"&&g.order==="row-major"&&typeof g.frame==="string"&&/wafer.centered/i.test(g.frame)&&/\+x right/i.test(g.frame)&&/\+y away/i.test(g.frame)&&/row 0 minimum y/i.test(g.frame),"Expected mJ/cm2 row-major wafer-centered grid");
  require(Number.isInteger(g.nx)&&Number.isInteger(g.ny)&&g.nx>=1&&g.ny>=1&&g.nx<=4096&&g.ny<=4096&&g.nx*g.ny<=MAX_CELLS&&Array.isArray(g.values)&&g.values.length===g.nx*g.ny,"Invalid local grid");
  require(Array.isArray(g.originMm)&&g.originMm.length===2&&g.originMm.every(Number.isFinite)&&Array.isArray(g.spacingMm)&&g.spacingMm.length===2,"Missing grid origin or spacing");
  for(const v of g.spacingMm)range(v,1e-7,200,"Pixel pitch mm");
  for(const a of [g.originMm[0],g.originMm[0]+g.nx*g.spacingMm[0]])for(const b of [g.originMm[1],g.originMm[1]+g.ny*g.spacingMm[1]])require(a*a+b*b<=75*75,"ROI outside circular wafer");
  for(const d of g.values)range(d,0,10000,"Optical dose mJ/cm2");
  require(["ideal","mack"].includes(p.model)&&["positive","negative"].includes(p.tone),"Unknown dissolution model or tone");
  require(p.model!=="mack"||p.tone==="positive","Finite-rate model supports positive tone only");
  require(["AZ300MIF","AZ400K","CD26"].includes(p.developer),"Unsupported developer label");
  range(p.initialNm,1,100000,"Initial film nm");range(p.threshold,0,10000,"Threshold mJ/cm2");range(p.timeS,0,600,"Time s");range(p.C,.00001,1,"C cm2/mJ");range(p.rMin,0,1000,"Dark rate nm/s");range(p.rMax,0,10000,"Rate span nm/s");range(p.n,1.01,20,"Selectivity");range(p.mTh,.01,.99,"Threshold PAC fraction");
  return x;
 }
 // The exact completed request is portable authority. No derived mask,
 // thickness, open cells, runtime output length or candidate result lives in it.
 function receiptFor(s,seq){return {
  schema:"bts.delta12aq.receipt.v2",kind:s.program==="predict"?"local-resist-diagnostic-request":"dry-transfer-only",
  sampleId:s.source.sampleId,parentRevision:s.source.revision,materialRevision:s.source.revision,
  sourceSHA:SOURCE.solver,sourceLabel:s.sourceLabel,input:copy(s.source),recipe:s.program==="predict"?copy(s.params):null,
  flags:copy(flags),sequence:seq
 }}
 const initial=()=>({power:false,door:false,inDock:false,outDock:false,program:null,custody:"outside",phase:"idle",held:false,source:copy(known.fixture),sourceLabel:"fixture",params:defaults(),receipt:null,returned:null});
 function reduce(old,e){
  require(shape(e,["seq","type","payload"])&&Number.isInteger(e.seq)&&actions.has(e.type),"Malformed event");
  const s=copy(old),t=e.type,p=e.payload;
  require(["source","parameter","program","advance"].includes(t)?p!==null:p===null,"Unexpected action payload");
  if(s.held)require(t==="recover","Teaching hold: recover same wafer first");
  if(active(s))require(t==="advance"||t==="hold"&&canHold(s),"Motion pending; bay and controls locked");
  if(t!=="power")require(s.power,"Enable virtual console first");
  switch(t){
  case "power":require(terminal(s),"Close empty bay before power toggle");s.power=!s.power;s.program=null;break;
  case "door":
   require(!["complete","aborted"].includes(s.phase),"Acknowledge wafer before opening bay");
   require(s.phase==="idle"||["readyOutput","readyReturn"].includes(s.phase),"Door unavailable at this checkpoint");
   s.door=!s.door;break;
  case "dockInput":case "dockOutput":
   require(s.door&&s.phase==="idle"&&s.custody==="outside","Open empty bay before docking cassette");
   s[t==="dockInput"?"inDock":"outDock"]=!s[t==="dockInput"?"inDock":"outDock"];break;
  case "source":
   require(terminal(s),"Return previous wafer and close bay before changing optical source");
   require(shape(p,["kind","input"])&&["fixture","ladder","upstream","import"].includes(p.kind),"Unknown source selection");
   require(p.kind==="import"?obj(p.input):p.input===null,"Unexpected preset data");
   s.source=copy(sourceCheck(p.kind==="import"?p.input:known[p.kind],s.params));s.sourceLabel=p.kind;s.receipt=null;s.returned=null;break;
  case "parameter":
   require(s.phase==="idle"&&s.custody!=="chuck","No recipe changes while wafer outcome pending");
   require(shape(p,["name","value"])&&settings.includes(p.name),"Unknown model input");
   if(["model","tone","developer"].includes(p.name))require(typeof p.value==="string","Expected option");
   else require(typeof p.value==="number"&&Number.isFinite(p.value),"Finite model value required");
   s.params[p.name]=p.value;if(p.name==="model"&&p.value==="mack")s.params.tone="positive";
   sourceCheck(s.source,s.params);s.receipt=null;s.returned=null;break;
  case "load":
   require(s.door&&s.inDock&&s.phase==="idle"&&s.custody==="outside","Open docked empty input before loading this wafer");
   sourceCheck(s.source,s.params);s.custody="input";s.receipt=null;s.returned=null;break;
  case "program":
   require(!s.door&&s.phase==="idle"&&["outside","input"].includes(s.custody),"Close bay before selecting study");
   require(["dry","predict"].includes(p),"Select dry transfer or virtual local prediction");
   s.program=p;break;
  case "start":
   require(!s.door&&s.inDock&&s.outDock&&s.phase==="idle"&&s.custody==="input"&&s.program,"Close bay, dock both cassettes, load same wafer, and select study");
   sourceCheck(s.source,s.params);s.receipt=null;s.returned=null;s.phase="transfer-in";break;
  case "advance":
   require(shape(p,["from"])&&p.from===s.phase&&active(s),"No matching pending virtual stage");
   if(s.phase==="transfer-in"){s.custody="chuck";s.phase=s.program==="dry"?"dry-inspect":"predict"}
   else if(s.phase==="dry-inspect")s.phase="transfer-out";
   else if(s.phase==="predict")s.phase="rinse";
   else if(s.phase==="rinse")s.phase="dry";
   else if(s.phase==="dry")s.phase="transfer-out";
   else if(s.phase==="transfer-out"){
    s.custody="output";s.phase="complete";
    s.receipt=receiptFor(s,e.seq);
   }else if(s.phase==="recover"){s.custody="input";s.phase="aborted";s.held=false}
   break;
  case "hold":
   require(canHold(s),"No active stage to hold");
   s.held=true;s.phase="held";s.receipt=null;break;
  case "recover":
   require(s.held&&["input","chuck"].includes(s.custody)&&!s.door,"Sealed known checkpoint required for same-wafer recovery");
   s.held=false;s.phase="recover";break;
  case "ack":
   require(["complete","aborted"].includes(s.phase),"No completed or returned wafer to acknowledge");
   s.phase=s.phase==="complete"?"readyOutput":"readyReturn";break;
  case "unload":
   require(s.door&&(s.phase==="readyOutput"&&s.custody==="output"||s.phase==="readyReturn"&&s.custody==="input"||s.phase==="idle"&&s.custody==="input"),"Open bay and acknowledge completed wafer before removal");
   s.returned={sampleId:s.source.sampleId,revision:s.source.revision,from:s.custody,kind:s.receipt?.kind??"unchanged-return",materialRevisionChanged:false,sequence:e.seq};s.custody="outside";s.phase="idle";break;
  case "reset":
   require(terminal(s),"Close and empty before resetting study controls");
   s.program=null;s.receipt=null;s.returned=null;s.params=defaults();break;
  }
  return freeze(s);
 }
 function replay(events){
  require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 192");
  let s=freeze(initial()),journalChars=2,pending=0;
  const overhead=JSON.stringify({schema:SCHEMA,deviceId:STATION,source:SOURCE,journal:[],state:null}).length-2-4;
  for(let i=0;i<events.length;i++){
   const e=events[i];require(e?.seq===i+1,"Journal sequence mismatch");s=reduce(s,e);
   require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Recovery reserve: return same wafer before further ordinary actions");
   journalChars+=JSON.stringify(e).length+(i?1:0);
   if(e.type==="start")pending=JSON.stringify(receiptFor(s,JOURNAL_MAX)).length+1024;
   if(!active(s)||s.phase==="recover")pending=0;
   const bytes=overhead+journalChars+JSON.stringify(s).length;
   require(bytes+recoveryCost(s)*1024+pending<=MAX_RAW_CHARS,"Durable byte recovery/output reserve");
  }return s;
 }
 function make(events=[]){
  safeJSON(events);const journal=freeze(copy(events)),state=replay(journal),out=freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state});
  require(JSON.stringify(out).length<=MAX_RAW_CHARS,"Durable journal size cap; finish recovery before replacing the session");
  // Every replayed prefix has already reserved room for recovery and output.
  return out;
 }
 function parse(raw){require(typeof raw==="string"&&raw.length<=MAX_RAW_CHARS,"Invalid durable record size");const x=JSON.parse(raw);require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Unsupported station/session version or source pins; retain original bytes for explicit repair");const out=make(x.journal);require(eq(x,out),"Journal replay mismatch; no partial import");return out}
 function append(envelope,type,payload=null){const valid=parse(JSON.stringify(envelope));return make([...valid.journal,{seq:valid.journal.length+1,type,payload}])}
 return freeze({make,parse,append,replay,sourceCheck});
}
