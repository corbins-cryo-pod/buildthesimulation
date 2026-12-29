// 09-02 virtual passive fixture; no hardware, voltage output, or measurement authority.
export const STATION="09-02", SCHEMA="bts.b1500a.current.v1", JOURNAL_MAX=192, MAX_RAW_CHARS=400000;
export const SOURCE=Object.freeze({
 model:"32d1ed888c0057a94db24b76925aebac6c03a17be280c5527709dd65e9018364",
 solver:"5a84a9f0e0cd027924a11e28a5b3c2766e0ad9c8fc28a27efa79b40779817011",
 installed:"0245bc290a4486dc61b4f5e606a832a948c2e8fc77d57300149136d3478ce89c",
 installedDecoded:"1d70d44eb27bff4b7dd5ee3d64f09309a05a9fdaaa2327efd585e6150aa8db87",
 contract:"5a9735b5fddb97c2cdc5d1d61ae00e72ab85a31c0c0526e1489d93923420b2d5",
 resistor:"65929386d7f28ae9d15bbfe0250fbc8a4bd7678ae8e36c614ded8a0c3e519183",
 capacitor:"d32902e4f7dbc33917f7239e6f2978b1bd961c2b957a6ad97ad55afeae89f7b2",
 exampleIV:"73ad106bb9b9235e1dea6470b20e5c4dbaecfeffe4106102b15dbca73dc0fb6a",
 exampleCV:"eaee3df2a8deee43b10541c91eec1a6ae980a4b5d6c72e35adaa9a82cb185815"
});
export const PORTS=Object.freeze({IV:Object.freeze(["force","common"]),CV:Object.freeze(["lcur","lpot","hpot","hcur"])});
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const must=(ok,msg)=>{if(!ok)throw Error(msg)},isNum=(x,a,b)=>typeof x==="number"&&Number.isFinite(x)&&x>=a&&x<=b;
const shape=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n));
export const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const active=s=>s.phase==="running";
export const canHold=s=>active(s);
export const wired=s=>PORTS[s.mode].every(x=>s.connected.includes(x))&&s.connected.length===PORTS[s.mode].length;
export const terminal=s=>s.phase==="idle"&&!s.power&&!s.probeDown&&s.connected.length===0;
export const FLAGS=freeze({virtualOnly:true,physicalHardware:false,actualVoltageOutput:false,contactMeasurement:false,materialRevisionMeasured:false,calibrated:false,hardwareOperationQualified:false,mechanicalClearanceQualified:false,numericalOutputAuthoritative:false});
const actionNames=new Set(["power","port","seat","mode","swap","import","settings","run","complete","stop","hold","recover","ack","clear"]);
const settingKeys=["startV","stopV","points","complianceA","frequencyHz","signalVrms","value"];
const defaultSettings={startV:-.4,stopV:.4,points:9,complianceA:.00025,frequencyHz:10000,signalVrms:.03};
function safeJSON(x,depth=0){must(depth<18,"Metadata nesting too deep");if(x===null||typeof x==="string"||typeof x==="boolean")return;if(typeof x==="number"){must(Number.isFinite(x),"Non-finite input");return}must(typeof x==="object","Non-JSON value");if(Array.isArray(x)){for(const y of x)safeJSON(y,depth+1);return}for(const [k,y] of Object.entries(x)){must(!["__proto__","prototype","constructor"].includes(k),"Unsafe input property");safeJSON(y,depth+1)}}
export function recoveryCost(s){
 // Explicit abort or hold + recover, then standby (if on), lift, disconnect
 // each exact named source lead, and acknowledge completed receipt.
 let n=s.connected.length+(s.probeDown?1:0)+(s.power?1:0);
 if(s.phase==="running")n+=2;else if(s.phase==="held")n+=1;else if(s.phase==="complete"||s.phase==="stopped")n+=1;
 return n;
}
export function toOriginal(s,sequence=s.sequence){
 return {mode:s.mode,power:s.power,wired:wired(s),probeDown:s.probeDown,fixture:clone(s.fixture),...s.settings,sequence};
}
export function makeStation(solver,resistor,capacitor){
 must(typeof solver.measure==="function"&&typeof solver.dispatch==="function"&&solver.fixtureSchema==="bts.two-terminal-fixture.v1","Original solver contract unavailable");
 function normalizeFixture(raw){
  safeJSON(raw);must(JSON.stringify(raw).length<=6000,"Fixture file exceeds bounded contract");
  must(obj(raw)&&Object.keys(raw).every(k=>["schema","kind","sampleId","revision","contacts","value","unit","provenance"].includes(k)),"Unrecognized fixture properties");
  must(Array.isArray(raw.contacts)&&raw.contacts.every(c=>shape(c,["id","role"])),"Exact two-port mapping required");
  if(Object.hasOwn(raw,"provenance"))must(typeof raw.provenance==="string"&&raw.provenance.length<=180&&!/[\u0000-\u001f]/.test(raw.provenance),"Fixture provenance exceeds contract");
  const p=solver.parseFixture(raw);must(p.ok,p.message??"Invalid fixture");
  return clone(p.fixture);
 }
 const sources={resistor:freeze(normalizeFixture(resistor)),capacitor:freeze(normalizeFixture(capacitor))};
 must(eq(sources.resistor,solver.preset("resistor"))&&eq(sources.capacitor,solver.preset("capacitor")),"Original exact fixtures mismatch");
 function initial(){return {power:false,mode:"IV",connected:[],probeDown:false,fixture:clone(sources.resistor),specimens:[clone(sources.resistor),clone(sources.capacitor)],settings:{...defaultSettings},phase:"idle",sequence:0,receipt:null,pending:null};}
 function recordSpecimen(s,f){
  const old=s.specimens.find(x=>x.sampleId===f.sampleId);
  if(old){must(old.kind===f.kind&&["HI","LO"].every(r=>old.contacts.find(c=>c.role===r).id===f.contacts.find(c=>c.role===r).id),"Same specimen identity cannot change kind or terminal identities");must(f.revision>old.revision||eq(f,old),"Same specimen identity cannot regress or change at same revision")}
  const specimens=old?s.specimens.map(x=>x.sampleId===f.sampleId?clone(f):x):[...s.specimens,clone(f)];
  return {...s,fixture:clone(f),specimens};
 }
 function settings(s,p){
  must(shape(p,settingKeys),"Exact setting fields required");must(isNum(p.startV,-1,1)&&isNum(p.stopV,-1,1)&&p.startV!==p.stopV&&Number.isInteger(p.points)&&isNum(p.points,3,81),"Invalid bias sweep");
  must(isNum(p.complianceA,1e-6,.002)&&isNum(p.frequencyHz,1000,100000)&&isNum(p.signalVrms,.01,.05),"Invalid supported compliance or capacitance settings");
  // Original dispatch can accept an out-of-range fixture value and increment
  // revision before measure refuses it; reject before a durable event.
  const f={...s.fixture,value:p.value};normalizeFixture(f);
  const q=solver.dispatch(toOriginal(s),"settings",p);
  must(q.ok,"Original solver refused settings");const x=q.state;
  const fixture=normalizeFixture(x.fixture);
  return {...recordSpecimen(s,fixture),settings:{startV:x.startV,stopV:x.stopV,points:x.points,complianceA:x.complianceA,frequencyHz:x.frequencyHz,signalVrms:x.signalVrms}};
 }
 function eligible(s){
  must(s.phase==="idle","Station not idle");must(s.power,"Standby");must(wired(s),"Connect the selected exact lead group");must(s.probeDown,"Raise/lower the paired virtual probes onto the modeled pads first");
  must(s.mode==="IV"?s.fixture.kind==="resistor":s.fixture.kind==="capacitor","Fixture does not match selected module");
  normalizeFixture(s.fixture);settings(s,{...s.settings,value:s.fixture.value});
 }
 function newRequest(s){
  return {schema:"bts.b1500a.request.v1",kind:"ideal-passive-parametric-request",sourceSHA:SOURCE.solver,modelSHA:SOURCE.model,sequence:s.sequence+1,mode:s.mode,module:s.mode==="IV"?"B1517A HRSMU":"B1520A MFCMU",fixture:clone(s.fixture),settings:clone(s.settings),ports:[...s.connected],flags:clone(FLAGS)};
 }
 function step(state,type,p=null){
  must(actionNames.has(type),"Unsupported event");safeJSON(p);let s=clone(state);
  const ordinary=()=>must(s.phase==="idle","Complete, acknowledge or explicitly recover before changing station");
  const safe=()=>must(terminal(s),"Switch standby, raise both probes and disconnect all source leads first");
  if(type==="power"){
   must(p===null,"Power payload");ordinary();must(!s.probeDown,"Raise probes before changing power");s.power=!s.power;
  }else if(type==="port"){
   ordinary();must(!s.power&&!s.probeDown,"Connect/disconnect only in standby with raised probes");must(typeof p==="string"&&PORTS[s.mode].includes(p),"Port is inactive or not modeled");
   s.connected=s.connected.includes(p)?s.connected.filter(x=>x!==p):PORTS[s.mode].filter(x=>s.connected.includes(x)||x===p);
  }else if(type==="seat"){
   must(p===null,"Seat payload");ordinary();must(s.probeDown||s.power&&wired(s),"Power and exact modeled leads required before lowering");s.probeDown=!s.probeDown;
  }else if(type==="mode"){
   safe();must(p==="IV"||p==="CV","Unsupported module");must(s.mode!==p,"Module already selected");s.mode=p;s.receipt=null;
  }else if(type==="swap"){
   safe();must(p==="resistor"||p==="capacitor","Unknown coupon");must(p===(s.mode==="IV"?"resistor":"capacitor"),"Coupon does not match module");const f=s.specimens.find(x=>x.sampleId===sources[p].sampleId);must(f&&f.kind===p,"Stored reference identity unavailable");s=recordSpecimen(s,f);s.receipt=null;
  }else if(type==="import"){
   safe();const f=normalizeFixture(p);must(f.kind===(s.mode==="IV"?"resistor":"capacitor"),"Imported coupon does not match module");s=recordSpecimen(s,f);s.receipt=null;
  }else if(type==="settings"){
   ordinary();must(!s.probeDown,"Raise virtual probes before changing witness configuration");s=settings(s,p);s.receipt=null;
  }else if(type==="run"){
   must(p===null,"Run payload");eligible(s);s.pending=newRequest(s);s.phase="running";s.receipt=null;
  }else if(type==="complete"){
   must(p===null,"Complete payload");must(active(s)&&s.pending&&eq(s.pending,newRequest(s)),"No exact current pending request");
   s.sequence++;s.receipt=s.pending;s.pending=null;s.phase="complete";
  }else if(type==="stop"||type==="hold"){
   must(p===null,"Interrupt payload");must(active(s)&&s.pending,"No active numerical request");
   s.pending=null;s.receipt=null;s.phase=type==="hold"?"held":"stopped";
  }else if(type==="recover"){
   must(p===null,"Recover payload");must(s.phase==="held","No interrupted checkpoint");s.probeDown=false;s.phase="idle";
  }else if(type==="ack"){
   must(p===null,"Ack payload");must(s.phase==="complete"||s.phase==="stopped","No terminal event to acknowledge");s.phase="idle";
  }else if(type==="clear"){
   safe();must(p===null,"Clear payload");s.receipt=null;
  }
  return freeze(s);
 }
 function make(){return freeze({schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[],state:initial()})}
 function append(e,type,p=null){
  must(e?.schema===SCHEMA&&e.deviceId===STATION&&eq(e.source,SOURCE),"Wrong station envelope");
  let journal=e.journal;must(Array.isArray(journal)&&journal.length<JOURNAL_MAX,"Journal capacity reached; export and explicitly replace at terminal");
  const next=step(e.state,type,p),count=journal.length+1;
  // Reserve exact cleanup, even after an interrupted active operation.
  must(count+recoveryCost(next)<=JOURNAL_MAX,"Journal reserve protects return to safe terminal");
  const out={schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[...journal,{seq:count,type,payload:clone(p)}],state:next};
  must(JSON.stringify(out).length<=MAX_RAW_CHARS,"Journal exceeds durable storage bound");return freeze(out);
 }
 function parse(raw){
  must(typeof raw==="string"&&raw.length<=MAX_RAW_CHARS,"Invalid session length");let x;try{x=JSON.parse(raw)}catch{throw Error("Stored JSON not readable")}safeJSON(x);
  must(shape(x,["schema","deviceId","source","journal","state"])&&x.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE)&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Wrong source or unsupported stored session");
  let e=make();for(const [i,row] of x.journal.entries()){must(shape(row,["seq","type","payload"])&&row.seq===i+1,"Invalid journal chronology");e=append(e,row.type,row.payload)}
  must(eq(e,x),"Canonical journal replay mismatch");return e;
 }
 function diagnostic(s){
  if(!s.receipt)return null;
  const r=s.receipt;
  const projected={mode:r.mode,power:true,connected:r.ports,probeDown:true,fixture:r.fixture,settings:r.settings,sequence:r.sequence-1};
  const y=solver.measure(toOriginal(projected));must(y.ok,"Original numerical diagnostic refused "+y.code);
  return freeze({schema:"bts.b1500a.local-diagnostic.v1",kind:"simulated-ideal-passive",authoritative:false,handoffAllowed:false,physicalMeasurement:false,hardware:false,runtimeDependent:true,request:clone(r),originalOutput:clone(y.result)});
 }
 return Object.freeze({make,append,parse,normalizeFixture,diagnostic,step});
}
