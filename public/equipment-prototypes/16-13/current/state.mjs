// Durable source inputs only. No physical connection, calibration or fabricated output.
export const STATION="16-13",SCHEMA="bts.connector-bench.current.v1",JOURNAL_MAX=192,MAX_RAW_CHARS=120000;
export const SOURCE=Object.freeze({
 model:"52837de1a5a54762f489111b462994219d827283a03494910a4b9abb11c8c8ed",
 solver:"d9ad72f9282813f6f63ca09d104b75b4de0ab53038623002e4131f78f17c603a",
 installed:"e9d95a22f84624a301034446618669fa83325f194a76bbcd82e301431cb24506",
 installedDecoded:"ad6019583aae122e7d272be1ded53ca7547ef89a9dd51c39b1a64bdccc7eb958",
 connection:"8fa0460b25ad6e9ba02f5e9f9d84bcc5d7ac52d8823ce3eeff47a464abdab204",
 waveform:"a4742518be0df623bc5efed8c7eacfec48d938e3f498029c20c96a40b0c50184",
 contract:"c5ff408e6a55cfec96fcc351fae6c24b5a18dfdad882d4f41ba375864ef864b2",
 scopeSolver:"b4041a4c96314cbd153846c75cc26f4eef76e4551ef4f0ed653bd14db5ab3816"
});
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const must=(ok,msg)=>{if(!ok)throw Error(msg)},shape=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n));
export const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const FAMILIES=freeze({BNC:"BNC · 50 Ω coax",SMA:"SMA · 50 Ω coax witness",USB:"USB 2.0 Type A witness",FFC:"FFC · 0.5 mm / 6 contacts witness"});
export const ENDPOINTS=freeze({source:"PANEL-BNC-OUT-01",receiver:"PANEL-BNC-IN-01",SMA:"PANEL-SMA-WITNESS",USB:"PANEL-USB-A-WITNESS",FFC:"PANEL-FFC-WITNESS",lead:"patch-bnc-01",sample:"bench-pulse-01"});
export const FLAGS=freeze({virtualOnly:true,idealIdentityTransfer:true,physicalHardware:false,actualConnection:false,physicalMeasurement:false,calibrated:false,rfModel:false,loadingModel:false,mechanicalClearanceQualified:false,cableRatingKnown:false,adapterModeled:false,usbProtocol:false,ffcPinout:false,scopeHandoffSimulatedOnly:true});
export const defaults=()=>({plug:"BNC",sink:"BNC",radiusMm:30});
export const active=s=>s.phase==="running";
export const terminal=s=>s.phase==="idle"&&!s.linked;
export const recoveryCost=s=>(s.linked?1:0)+(active(s)?2:["held","stopped","complete"].includes(s.phase)?1:0);
export const validConfig=c=>shape(c,["plug","sink","radiusMm"])&&typeof c.plug==="string"&&typeof c.sink==="string"&&Object.hasOwn(FAMILIES,c.plug)&&Object.hasOwn(FAMILIES,c.sink)&&Number.isInteger(c.radiusMm)&&c.radiusMm>=8&&c.radiusMm<=50;
export const compatible=c=>validConfig(c)&&c.plug==="BNC"&&c.sink==="BNC";
export const refusal=c=>c.plug!==c.sink?"Connector families do not mate; no adapter is modeled.":c.plug!=="BNC"?"Witness geometry only; no electrical edge for this family.":"The exact BNC source and receiver are required.";
export function makeStation(solver,fixture){
 const knownEdge=clone(fixture?.connection),knownWave=clone(fixture?.waveform);
 const labelKeys=["BNC","SMA","USB","FFC"];
 must(typeof solver.mate==="function"&&typeof solver.pulse==="function"&&typeof solver.cablePoints==="function"&&eq(solver.defaults(),defaults())&&solver.SOURCE===ENDPOINTS.source&&solver.SINK===ENDPOINTS.receiver&&labelKeys.every(k=>Object.hasOwn(solver.labels,k))&&solver.PULSE.sampleId===ENDPOINTS.sample&&solver.PULSE.dtS===.0001&&solver.PULSE.startS===0&&eq(solver.PULSE.samples,Array.from({length:51},(_,i)=>i>=12&&i<22?1.25:0)),"Exact original source contract unavailable");
 must(eq(solver.mate(defaults(),0),knownEdge)&&eq(solver.pulse(knownEdge),knownWave),"Exact original connection and waveform fixture mismatch");
 const initial=()=>({configuration:defaults(),linked:false,edgeRevision:null,revision:0,phase:"idle",receipt:null,pending:null});
 function expectedEdge(config,revision){
  must(compatible(config)&&Number.isSafeInteger(revision)&&revision>=1,"Exact source edge inputs unavailable");
  const q=clone(knownEdge);q.revision=revision;q.parentRevision=revision-1;q.bend.centerlineRadiusMm=config.radiusMm;q.bend.warning=config.radiusMm<20;
  const actual=solver.mate(config,revision-1);must(eq(actual,q),"Original modeled edge exact output mismatch");return freeze(q);
 }
 function request(s){
  must(s.linked&&compatible(s.configuration)&&Number.isSafeInteger(s.edgeRevision)&&s.edgeRevision>=1,"Exact linked input unavailable");
  return {schema:"bts.connector-bench.pulse-request.v1",sourceSHA:SOURCE.solver,fixtureSHA:SOURCE.waveform,connectionFixtureSHA:SOURCE.connection,sampleId:ENDPOINTS.sample,leadId:ENDPOINTS.lead,sourcePort:ENDPOINTS.source,sinkPort:ENDPOINTS.receiver,edgeRevision:s.edgeRevision,parentRevision:s.revision,configuration:clone(s.configuration),flags:clone(FLAGS)};
 }
 function expectedWave(r){
  must(shape(r,["schema","sourceSHA","fixtureSHA","connectionFixtureSHA","sampleId","leadId","sourcePort","sinkPort","edgeRevision","parentRevision","configuration","flags"])&&r.schema==="bts.connector-bench.pulse-request.v1"&&r.sourceSHA===SOURCE.solver&&r.fixtureSHA===SOURCE.waveform&&r.connectionFixtureSHA===SOURCE.connection&&r.sampleId===ENDPOINTS.sample&&r.leadId===ENDPOINTS.lead&&r.sourcePort===ENDPOINTS.source&&r.sinkPort===ENDPOINTS.receiver&&eq(r.flags,FLAGS)&&Number.isSafeInteger(r.parentRevision)&&r.parentRevision>=r.edgeRevision,"Exact original pulse request unavailable");
  const edge=expectedEdge(r.configuration,r.edgeRevision),q=clone(knownWave);q.revision=r.parentRevision+1;q.provenance.parentRevision=r.parentRevision;
  const actual=solver.pulse({...edge,revision:r.parentRevision});must(eq(actual,q),"Exact original modeled pulse output mismatch");return freeze(q);
 }
 function step(old,type,p=null){
  let s=clone(old),idle=()=>must(s.phase==="idle","Acknowledge or recover the current dry pulse checkpoint first."),unlinked=()=>must(!s.linked,"Explicitly unmate the same BNC lead before changing the selection or radius.");
  if(["plug","sink","radius"].includes(type)){idle();unlinked();const key=type==="radius"?"radiusMm":type,c={...s.configuration,[key]:p};must(validConfig(c),"Choose a named connector and integer guide radius 8–50 mm");must(!eq(c,s.configuration),"Selection already current");s.configuration=c;s.receipt=null}
  else if(type==="mate"){idle();unlinked();must(p===null,"Mate payload invalid");must(compatible(s.configuration),refusal(s.configuration));expectedEdge(s.configuration,s.revision+1);s.linked=true;s.edgeRevision=++s.revision;s.receipt=null}
  else if(type==="unmate"){idle();must(p===null&&s.linked,"No mated lead to release");s.linked=false;s.edgeRevision=null;s.receipt=null}
  else if(type==="pulse"){idle();must(p===null&&s.linked,"Mate the named BNC source and receiver first.");s.pending=request(s);s.phase="running";s.receipt=null}
  else if(type==="complete"){must(p===null&&active(s)&&s.pending&&eq(s.pending,request(s)),"No exact current pending pulse");expectedWave(s.pending);s.receipt=s.pending;s.pending=null;s.revision++;s.phase="complete"}
  else if(type==="hold"||type==="stop"){must(p===null&&active(s)&&s.pending,"No current dry pulse");s.phase=type==="hold"?"held":"stopped";s.pending=null;s.receipt=null}
  else if(type==="recover"){must(p===null&&s.phase==="held","No held pulse");s.phase="idle"}
  else if(type==="ack"){must(p===null&&["stopped","complete"].includes(s.phase),"No pulse checkpoint to acknowledge");s.phase="idle"}
  else if(type==="clear"){idle();must(p===null&&s.receipt,"No retained dry pulse");s.receipt=null}
  else throw Error("Unsupported station event");
  return freeze(s);
 }
 const make=()=>freeze({schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[],state:initial()});
 function append(e,type,p=null){
  must(e?.schema===SCHEMA&&e.deviceId===STATION&&eq(e.source,SOURCE),"Wrong station source envelope");
  must(Array.isArray(e.journal)&&e.journal.length<JOURNAL_MAX,"Journal full; unmate and export before explicit replacement");
  const next=step(e.state,type,p),count=e.journal.length+1;
  must(count+recoveryCost(next)<=JOURNAL_MAX,"Journal reserve protects explicit unmate/recover");
  const out={schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[...e.journal,{seq:count,type,payload:clone(p)}],state:next};
  must(JSON.stringify(out).length<=MAX_RAW_CHARS,"Journal exceeds bounded storage");return freeze(out);
 }
 function parse(raw){
  must(typeof raw==="string"&&raw.length<=MAX_RAW_CHARS,"Invalid session length");let x;try{x=JSON.parse(raw)}catch{throw Error("Stored JSON unreadable")}
  must(shape(x,["schema","deviceId","source","journal","state"])&&x.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE)&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Wrong source or unsupported stored session");
  let e=make();for(const [i,row] of x.journal.entries()){must(shape(row,["seq","type","payload"])&&row.seq===i+1,"Invalid journal chronology");e=append(e,row.type,row.payload)}
  must(eq(e,x)&&JSON.stringify(e)===raw,"Canonical journal replay mismatch; exact canonical text required");return e;
 }
 function diagnostic(s){
  if(!s.linked)return null;const edge=expectedEdge(s.configuration,s.edgeRevision);
  const waveform=s.receipt?expectedWave(s.receipt):null;
  return freeze({schema:"bts.connector-bench.local-diagnostic.v1",kind:"simulated-ideal-identity-transfer",authoritative:false,physicalMeasurement:false,hardware:false,calibrated:false,modeledScopeHandoffAllowed:!!waveform,flags:clone(FLAGS),connection:edge,request:s.receipt?clone(s.receipt):null,waveform});
 }
 return freeze({make,append,parse,step,diagnostic,expectedEdge,expectedWave});
}
