// Exact durable inputs only; the original Math.exp output is never journal authority.
export const STATION="10-11",SCHEMA="bts.maxone.current.v1",JOURNAL_MAX=192,MAX_RAW_CHARS=1600000;
export const SOURCE=Object.freeze({
 model:"971ac5a37beaf4544cd5a8bcddd09031cc84b625a161c1ae5d45a26269fa8cd6",
 solver:"1fa4c091801e99f8b25312ed75fd6dc9c38082c0ba0b4dbbd26c97a5aa7cd4fc",
 installed:"6b029e0ec272772f434d2e4b8d46929ebd653e20208252677b37c051ea1ddafd",
 installedDecoded:"9a92293182d6e4eb9e9faa47f1fb78c9b260f401a7eac54d529723a9eb470f5a",
 waveform:"c78a2fc85284004db1e537699c3d2a9d6ee2f1747f416165038150f09135e7a5",
 contract:"15f22a36f2c3c52959c0afa4b13ac64aeeea709aac42e9f0ae7d9085c0564b9c"
});
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const must=(ok,msg)=>{if(!ok)throw Error(msg)},shape=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n));
export const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const GRID=freeze({width:220,height:120,pitchUm:17.5,channels:1020,dtS:1/20000,areaMm:[3.85,2.10],siteCount:26400});
export const REFERENCE=freeze({id:"SYN-POINT-001",revision:0,row:74,col:146,amplitudeV:.00012,centerSample:80,sigmaSamples:6});
export const REF_INDEX=16426;
export const FLAGS=freeze({virtualOnly:true,emptyInertChip:true,syntheticMarker:true,physicalHardware:false,biologicalRecording:false,actualStimulation:false,vendorSwitchMatrix:false,actualRouting:false,calibrated:false,physicalMeasurement:false,numericalOutputAuthoritative:false,mechanicalClearanceQualified:false});
export const active=s=>s.phase==="running";
export const terminal=s=>s.phase==="idle"&&!s.mounted;
export const recoveryCost=s=>(s.mounted?1:0)+(s.phase==="running"?2:["held","complete","stopped"].includes(s.phase)?1:0);
export const site=i=>{must(Number.isInteger(i)&&i>=0&&i<GRID.siteCount,"Invalid zero-based site index.");const row=Math.floor(i/GRID.width),col=i%GRID.width;return {row,col,index:i,siteId:"E-"+String(row).padStart(3,"0")+"-"+String(col).padStart(3,"0"),xUm:(col+.5-GRID.width/2)*GRID.pitchUm,yUm:(row+.5-GRID.height/2)*GRID.pitchUm}};
function validateRoutes(a,{allowEmpty=false}={}){must(Array.isArray(a)&&(allowEmpty||a.length>0),"Select at least one route.");must(a.length<=GRID.channels,"1020-channel budget: separate virtual acquisitions.");must(new Set(a).size===a.length,"A physical site cannot be listed twice.");for(const i of a)site(i);return [...a]}
export function makeStation(solver){
 must(typeof solver.simulate==="function"&&typeof solver.waveform==="function"&&eq(solver.chip,GRID)&&eq(solver.reference,REFERENCE)&&solver.refIndex===REF_INDEX&&eq(solver.byIndex(REF_INDEX),site(REF_INDEX)),"Exact original solver contract unavailable");
 const initial=()=>({mounted:true,focus:REF_INDEX,routes:[REF_INDEX-1,REF_INDEX+1],phase:"idle",sequence:0,receipt:null,pending:null});
 function request(s){return {schema:"bts.maxone.request.v1",kind:"ideal-passive-synthetic-route-request",sourceSHA:SOURCE.solver,modelSHA:SOURCE.model,fixtureSHA:SOURCE.waveform,sampleId:REFERENCE.id,sourceRevision:REFERENCE.revision,sequence:s.sequence+1,routes:[...s.routes],flags:clone(FLAGS)}}
 function step(old,type,p=null){
  let s=clone(old),ordinary=()=>must(s.phase==="idle","Acknowledge or recover the current checkpoint first."),mounted=()=>must(s.mounted,"Seat the same empty virtual chip first.");
  if(type==="mount"){ordinary();must(p===null,"Mount payload");s.mounted=!s.mounted;s.receipt=null}
  else if(type==="focus"){ordinary();mounted();site(p);s.focus=p}
  else if(type==="toggle"){ordinary();mounted();must(p===null,"Toggle payload");s.routes=s.routes.includes(s.focus)?s.routes.filter(i=>i!==s.focus):validateRoutes([...s.routes,s.focus]);s.receipt=null}
  else if(type==="ref"){ordinary();mounted();must(p===null,"Reference payload");s.focus=REF_INDEX;if(!s.routes.includes(REF_INDEX))s.routes=validateRoutes([...s.routes,REF_INDEX]);s.receipt=null}
  else if(type==="routes"){ordinary();mounted();s.routes=validateRoutes(p,{allowEmpty:true});s.receipt=null}
  else if(type==="budget"){ordinary();mounted();must(p===1020||p===1021,"Unsupported budget check.");s.routes=validateRoutes([REF_INDEX,...Array.from({length:p-1},(_,i)=>i)]);s.receipt=null}
  else if(type==="run"){ordinary();mounted();must(p===null,"Run payload");validateRoutes(s.routes);s.phase="running";s.pending=request(s);s.receipt=null}
  else if(type==="complete"){must(p===null&&active(s)&&s.pending&&eq(s.pending,request(s)),"No exact pending request");s.sequence++;s.receipt=s.pending;s.pending=null;s.phase="complete"}
  else if(type==="hold"||type==="stop"){must(p===null&&active(s)&&s.pending,"No running request");s.phase=type==="hold"?"held":"stopped";s.receipt=null;s.pending=null}
  else if(type==="recover"){must(p===null&&s.phase==="held","No interrupted checkpoint");s.phase="idle"}
  else if(type==="ack"){must(p===null&&["complete","stopped"].includes(s.phase),"No terminal result");s.phase="idle"}
  else if(type==="clear"){ordinary();must(p===null,"Clear payload");s.receipt=null}
  else throw Error("Unsupported event");
  return freeze(s);
 }
 const make=()=>freeze({schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[],state:initial()});
 function append(e,type,p=null){
  must(e?.schema===SCHEMA&&e.deviceId===STATION&&eq(e.source,SOURCE),"Wrong station envelope");
  must(Array.isArray(e.journal)&&e.journal.length<JOURNAL_MAX,"Journal full; export and explicitly replace while parked");
  const next=step(e.state,type,p),count=e.journal.length+1;
  must(count+recoveryCost(next)<=JOURNAL_MAX,"Journal reserve protects explicit return to parked idle");
  const out={schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[...e.journal,{seq:count,type,payload:clone(p)}],state:next};
  must(JSON.stringify(out).length<=MAX_RAW_CHARS,"Durable input journal exceeds bounded storage");return freeze(out);
 }
 function parse(raw){
  must(typeof raw==="string"&&raw.length<=MAX_RAW_CHARS,"Invalid session length");let x;try{x=JSON.parse(raw)}catch{throw Error("Stored JSON unreadable")}
  must(shape(x,["schema","deviceId","source","journal","state"])&&x.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE)&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Wrong source or unsupported stored session");
  let e=make();for(const [i,row] of x.journal.entries()){must(shape(row,["seq","type","payload"])&&row.seq===i+1,"Invalid journal chronology");e=append(e,row.type,row.payload)}
  must(eq(e,x)&&JSON.stringify(e)===raw,"Canonical journal replay mismatch; exact canonical text required");return e;
 }
 function diagnostic(s){
  if(!s.receipt)return null;const r=s.receipt;const q=solver.simulate(r.routes);
  must(q.sampleId===REFERENCE.id&&q.channels.length===r.routes.length&&q.channels.every((x,i)=>x.index===r.routes[i])&&q.mapV.length===GRID.siteCount,"Original diagnostic identity mismatch");
  return freeze({schema:"bts.maxone.local-diagnostic.v1",kind:"ideal-passive-synthetic-marker",authoritative:false,handoffAllowed:false,physicalMeasurement:false,hardware:false,runtimeDependent:true,request:clone(r),originalOutput:q,waveform:solver.waveform(q)});
 }
 return freeze({make,append,parse,step,diagnostic});
}
