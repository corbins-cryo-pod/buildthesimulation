// Deterministic source inputs and dry/abstract checkpoints only.
// This is not an ALD process controller or a real material witness.
export const STATION="03-05",SCHEMA="bts.savannah-s100.dry-station.v1",JOURNAL_MAX=192,MAX_RAW_CHARS=144000;
export const SOURCE=Object.freeze({
 model:"014f130bee306f5eca7e26eb98d654d8450f79350c3753a8896e90261746252f",
 solver:"18971b5cf3504f2199346e6e9183601ae1b8e82f261d4a8d24cf6d3e7ce1fd2c",
 fixture:"aeb354ecedec5e2858fd328ef3c6d04ce2910b784d9eb6dc1cd32fa1d9b51e12",
 contract:"b35c3c7b01b1ffcc07a9240851f5f280f49945813dc331f2273ce3ff7def539c",
 reference:"c9bb54d3bd05ac745f6d77343a591e0bb3886e63e24834e3aa72042d70a8c2a5",
 verification:"725aba7fe257ca95a884eee7e5fa154768b5209d6509a5ec4ecc8198b35ba335",
 installed:"7aa0b62d1d33cae2d90b8fdd62850f507c3733bcbaa115ff729054c2c15e4475",
 installedDecoded:"fee021a593a2b66201ea2e522571fec4e188abe89a90bf52d4ec8488e50af741"
});
const clone=x=>JSON.parse(JSON.stringify(x)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),obj=x=>x&&typeof x==="object"&&!Array.isArray(x);
const must=(ok,msg)=>{if(!ok)throw Error(msg)},shape=(x,k)=>obj(x)&&Object.keys(x).length===k.length&&k.every(n=>Object.hasOwn(x,n));
export const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.values(x).forEach(freeze);Object.freeze(x)}return x};
export const FIXTURE_ID="s100-external-witness-gauge",BODY_ID="03-05/source-dummy",SURFACE_ID="abstract-flat-surface-01";
export const FLAGS=freeze({virtualOnly:true,cabinetDeEnergized:true,physicalHardware:false,actualMachineAccess:false,actualFilmCreated:false,physicalMeasurement:false,calibrated:false,realProcessModeled:false,chemicalRecipe:false,physicalClearanceQualified:false,conformalityQualified:false,measuredGrowthPerCycle:false});
const label=v=>typeof v==="string"&&v.trim().length>0&&v.length<=96;
const range=(x,a,b)=>typeof x==="number"&&Number.isFinite(x)&&x>=a&&x<=b;
const int=(x,a,b)=>Number.isSafeInteger(x)&&x>=a&&x<=b;
export const defaults=()=>({dummyId:"dry-disc-01",diameterMm:100,offsetXmm:3,offsetZmm:4});
export const idealDefaults=()=>({surfaceId:SURFACE_ID,initialPm:0,growthPmPerCycle:100,cycles:100});
export const validConfig=c=>shape(c,["dummyId","diameterMm","offsetXmm","offsetZmm"])&&label(c.dummyId)&&range(c.diameterMm,50,140)&&range(c.offsetXmm,-25,25)&&range(c.offsetZmm,-25,25);
export const validIdeal=c=>shape(c,["surfaceId","initialPm","growthPmPerCycle","cycles"])&&c.surfaceId===SURFACE_ID&&int(c.initialPm,0,10000000)&&int(c.growthPmPerCycle,0,10000)&&int(c.cycles,0,10000);
const config=c=>({dummyId:c.dummyId,diameterMm:c.diameterMm===0?0:c.diameterMm,offsetXmm:c.offsetXmm===0?0:c.offsetXmm,offsetZmm:c.offsetZmm===0?0:c.offsetZmm});
const idealConfig=c=>({surfaceId:c.surfaceId,initialPm:c.initialPm===0?0:c.initialPm,growthPmPerCycle:c.growthPmPerCycle===0?0:c.growthPmPerCycle,cycles:c.cycles===0?0:c.cycles});
export const active=s=>s.ideal.phase==="running";
export const terminal=s=>s.ideal.phase==="idle"&&!s.positioned;
export const recoveryCost=s=>(s.positioned?1:0)+(active(s)?2:["held","stopped","complete"].includes(s.ideal.phase)?1:0);
// This integer ruler is an authored saturated, no-incubation abstraction.
// Units are picometres: 100 pm = 0.1 nm. No material or recipe is implied.
export function idealThickness(c){
 must(validIdeal(c),"Choose bounded whole cycles and integer assumed picometres.");
 const addedPm=c.cycles*c.growthPmPerCycle,totalPm=c.initialPm+addedPm;
 must(Number.isSafeInteger(addedPm)&&Number.isSafeInteger(totalPm),"Ideal integer bound exceeded");
 return freeze({schema:"bts.ideal-cycle-ruler.v1",surfaceId:SURFACE_ID,assumption:"Authored constant saturated growth, no incubation; nominal flat surface only",coverage:"Assumed uniform by definition; actual coverage and conformality unknown",source:"Hypothetical user inputs, not measured values",authoritative:false,physicalMeasurement:false,actualFilmCreated:false,qualifiedProcess:false,configuration:clone(idealConfig(c)),addedPm,totalPm,flags:clone(FLAGS)});
}
export function makeStation(solver,fixture){
 const archive=clone(fixture);
 must(typeof solver.fit==="function"&&typeof solver.act==="function"&&solver.GAUGE_DIAMETER_MM===112&&eq(solver.defaults(),defaults()),"Exact original dry gauge source unavailable");
 must(eq(solver.fit(defaults(),0),archive)&&solver.fit({...defaults(),offsetXmm:6,offsetZmm:8},0).marginMm===-4&&solver.fit({...defaults(),diameterMm:112,offsetXmm:0,offsetZmm:0},0).marginMm===0&&solver.act(solver.initial(),"check").result===null,"Original dry fit fixture mismatch");
 const initial=()=>({bodyId:BODY_ID,configuration:defaults(),positioned:false,revision:0,receipt:null,ideal:{configuration:idealDefaults(),revision:0,phase:"idle",receipt:null,pending:null}});
 const fitRequest=s=>({schema:"bts.s100.dry-fit-request.v1",sourceSHA:SOURCE.solver,fixtureSHA:SOURCE.fixture,fixtureId:FIXTURE_ID,bodyId:BODY_ID,configuration:clone(s.configuration),parentRevision:s.revision,flags:clone(FLAGS)});
 const cycleRequest=s=>({schema:"bts.s100.ideal-cycle-request.v1",surfaceId:SURFACE_ID,configuration:clone(s.ideal.configuration),parentRevision:s.ideal.revision,flags:clone(FLAGS)});
 function recordFit(s){must(s.positioned&&validConfig(s.configuration)&&int(s.revision,0,JOURNAL_MAX),"Position the same inert dummy on the external gauge first.");s.receipt=fitRequest(s);s.revision++;}
 function step(old,type,p=null){
  let s=clone(old);const idle=()=>must(s.ideal.phase==="idle","Acknowledge or recover the separate mathematical checkpoint first.");
  const parked=()=>must(!s.positioned,"Remove the same external dummy before changing its size or identity.");
  if(type==="set"){
   idle();must(validConfig(p),"Choose a valid inert-disc label, 50–140 mm diameter and offsets within ±25 mm.");const q=config(p);
   if(q.dummyId!==s.configuration.dummyId||q.diameterMm!==s.configuration.diameterMm)parked();
   must(!eq(q,s.configuration),"Configuration already current");if(q.dummyId!==s.configuration.dummyId)s.revision=0;s.configuration=q;s.receipt=null;
  }else if(type==="offset"){
   idle();must(p===null,"Offset payload invalid");const q={...s.configuration,offsetXmm:6,offsetZmm:8};must(!eq(q,s.configuration),"Offset already current");s.configuration=q;s.receipt=null;
  }else if(type==="place"){
   idle();must(p===null&&validConfig(s.configuration),"Position payload invalid");s.positioned=!s.positioned;s.receipt=null;
  }else if(type==="check"){
   idle();must(p===null,"Check payload invalid");recordFit(s);
  }else if(type==="example"){
   idle();must(p===null,"Example payload invalid");if(s.configuration.dummyId!==defaults().dummyId||s.configuration.diameterMm!==defaults().diameterMm)parked();
   if(s.configuration.dummyId!==defaults().dummyId)s.revision=0;s.configuration=defaults();s.positioned=true;s.receipt=null;recordFit(s);
  }else if(type==="reset-fit"){
   idle();parked();must(p===null,"Reset payload invalid");must(!eq(s.configuration,defaults())||s.revision!==0||s.receipt!==null,"Dry gauge already reset");
   s.configuration=defaults();s.revision=0;s.receipt=null;
  }else if(type==="ideal-set"){
   idle();must(validIdeal(p),"Choose bounded whole cycles and integer hypothetical picometres.");const q=idealConfig(p);must(!eq(q,s.ideal.configuration),"Ideal ruler configuration already current");s.ideal.configuration=q;s.ideal.receipt=null;
  }else if(type==="ideal-run"){
   idle();must(p===null&&validIdeal(s.ideal.configuration),"Invalid ideal run");s.ideal.pending=cycleRequest(s);s.ideal.phase="running";s.ideal.receipt=null;
  }else if(type==="ideal-complete"){
   must(p===null&&active(s)&&eq(s.ideal.pending,cycleRequest(s)),"No current exact ideal request");idealThickness(s.ideal.pending.configuration);s.ideal.receipt=s.ideal.pending;s.ideal.pending=null;s.ideal.revision++;s.ideal.phase="complete";
  }else if(type==="ideal-hold"||type==="ideal-stop"){
   must(p===null&&active(s)&&s.ideal.pending,"No active abstract cycle animation");s.ideal.phase=type==="ideal-hold"?"held":"stopped";s.ideal.pending=null;s.ideal.receipt=null;
  }else if(type==="ideal-recover"){
   must(p===null&&s.ideal.phase==="held","No held ideal model");s.ideal.phase="idle";
  }else if(type==="ideal-ack"){
   must(p===null&&["complete","stopped"].includes(s.ideal.phase),"No ideal checkpoint to acknowledge");s.ideal.phase="idle";
  }else if(type==="ideal-clear"){
   idle();must(p===null&&s.ideal.receipt,"No retained abstract report");s.ideal.receipt=null;
  }else throw Error("Unsupported station event");
  return freeze(s);
 }
 const make=()=>freeze({schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[],state:initial()});
 function append(e,type,p=null){
  must(e?.schema===SCHEMA&&e.deviceId===STATION&&eq(e.source,SOURCE),"Wrong exact station source envelope");
  must(Array.isArray(e.journal)&&e.journal.length<JOURNAL_MAX,"Journal full; remove dummy and export before explicit replacement");
  const next=step(e.state,type,p),count=e.journal.length+1;
  must(count+recoveryCost(next)<=JOURNAL_MAX,"Journal reserve protects explicit remove/hold/recover");
  const out={schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal:[...e.journal,{seq:count,type,payload:clone(type==="set"?config(p):type==="ideal-set"?idealConfig(p):p)}],state:next};
  must(JSON.stringify(out).length<=MAX_RAW_CHARS,"Journal exceeds bounded storage");return freeze(out);
 }
 function parse(raw){
  must(typeof raw==="string"&&raw.length<=MAX_RAW_CHARS,"Invalid session length");let q;try{q=JSON.parse(raw)}catch{throw Error("Stored JSON unreadable")}
  must(shape(q,["schema","deviceId","source","journal","state"])&&q.schema===SCHEMA&&q.deviceId===STATION&&eq(q.source,SOURCE)&&Array.isArray(q.journal)&&q.journal.length<=JOURNAL_MAX,"Wrong original source or unsupported station session");
  let e=make();for(const [i,row] of q.journal.entries()){must(shape(row,["seq","type","payload"])&&row.seq===i+1,"Invalid journal chronology");e=append(e,row.type,row.payload)}
  must(eq(e,q)&&JSON.stringify(e)===raw,"Canonical journal replay mismatch; exact canonical text required");return e;
 }
 function fitDiagnostic(s){
  if(!s.positioned||!s.receipt)return null;
  const r=s.receipt;must(eq(r,{...fitRequest(s),parentRevision:s.revision-1})&&s.revision>=1,"Exact checked input missing");
  const result=solver.fit(r.configuration,r.parentRevision);
  return freeze({schema:"bts.s100.dry-fit-diagnostic.v1",authoritative:false,kind:"Original solver planar geometry diagnostic",scope:"Raised external dry witness only; not physical contact or Savannah chamber",request:clone(r),result:clone(result),originalArchiveMatches:eq(result,archive),flags:clone(FLAGS)});
 }
 function cycleDiagnostic(s){
  if(!s.ideal.receipt)return null;const r=s.ideal.receipt;
  must(eq(r,{...cycleRequest(s),parentRevision:s.ideal.revision-1})&&s.ideal.revision>=1,"Exact completed ideal input missing");
  return freeze({...idealThickness(r.configuration),revision:s.ideal.revision,parentRevision:r.parentRevision,request:clone(r)});
 }
 const diagnostic=s=>freeze({schema:"bts.s100.separate-dry-and-ideal-diagnostics.v1",authoritative:false,actualFilmCreated:false,fit:fitDiagnostic(s),ideal:cycleDiagnostic(s),flags:clone(FLAGS)});
 return freeze({make,append,parse,step,diagnostic,fitDiagnostic,cycleDiagnostic});
}
