// Exact source drafting journal plus a detached fixed mathematical example.
// No pressure controller, valve, real tubing, wet specimen or process control.
export const DEVICE="06-07",SCHEMA="bts.mfcs-ez.detached-teaching-journal.v1",KEY_BODY="06-07/abstract-parallel-board",JOURNAL_MAX=192;
export const SOURCE=Object.freeze({model:"557ea9c634e3ce8d3ce0c0ca981fbd5cd11f28e3e7b0f847771ae58ebacec270",panel:"13a18ff15050f5924fc75e3d9501fb0b5140bc7eb0dddbf856ea529c34ddf26f",example:"7fb5eca2a5a78d3dd3af770a53354fb1e3d05d4ab004921b21be3ccd8b86e700",vr:"2e461aaec7ac8b1b9ee0d6a75f8d2918987cd3db1e4587811d8f425a64d631c4",installed:"d54e2c5c117204e18dc16d175127b1f312f2fbbe00acbfd83ccedf4e17b94abf",installedDecoded:"3398776b30e33765df639e7b25328602cc35a3c0a8b5b81213f0675b7b2b524d"});
export const FLAGS=Object.freeze({virtualOnly:true,closedCabinet:true,abstractLinearNetwork:true,actualDeviceControl:false,actualConnection:false,actualFluid:false,actualPressureCommand:false,physicalMeasurement:false,biologicalSample:false,chemicalProcess:false,calibrated:false,qualifiedProcess:false});
export function freeze(v){if(v&&typeof v==="object"&&!Object.isFrozen(v)){for(const x of Object.values(v))freeze(x);Object.freeze(v)}return v}
const equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),fail=s=>{throw RangeError(s)},own=(v,k)=>v&&Object.hasOwn(v,k),exact=(v,keys)=>v&&typeof v==="object"&&!Array.isArray(v)&&Object.keys(v).length===keys.length&&keys.every(k=>own(v,k));
export const PAIRS=Object.freeze(["AB","BC","CD","AD","AA"]);
export const CASES=freeze({equal:{title:"Equal branches",dropPa:120,resistancePaSecondPerNL:[6,6],volumeNL:[100,100]},unequal:{title:"Unequal branches",dropPa:120,resistancePaSecondPerNL:[6,12],volumeNL:[100,100]},zero:{title:"Zero difference",dropPa:0,resistancePaSecondPerNL:[6,6],volumeNL:[100,100]}});
const gcd=(a,b)=>{while(b){[a,b]=[b,a%b]}return Math.abs(a)};
const ratio=(n,d)=>{if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||d<=0)fail("Unsafe exact teaching ratio");const g=gcd(n,d);return freeze({n:n/g,d:d/g})};
const sum=(a,b)=>ratio(a.n*b.d+b.n*a.d,a.d*b.d);
export const number=r=>r===null?null:r.n/r.d;
export const fractionText=r=>r===null?"Not defined":r.d===1?String(r.n):r.n+"/"+r.d;
export function network(caseId){
 if(!own(CASES,caseId))fail("Choose a fixed abstract teaching case");const c=CASES[caseId];
 const branches=["A","B"].map((id,i)=>{const q=ratio(c.dropPa,c.resistancePaSecondPerNL[i]);return {id,resistancePaSecondPerNL:c.resistancePaSecondPerNL[i],volumeNL:c.volumeNL[i],flowNLPerSecond:q,residenceSeconds:q.n===0?null:ratio(c.volumeNL[i]*q.d,q.n)}});
 const total=sum(branches[0].flowNLPerSecond,branches[1].flowNLPerSecond);
 return freeze({schema:"bts.abstract-parallel-network-diagnostic.v1",bodyId:KEY_BODY,authoritative:false,caseId,title:c.title,pressureDifferencePa:c.dropPa,branches,totalFlowNLPerSecond:total,share:branches.map(q=>total.n===0?null:ratio(q.flowNLPerSecond.n*total.d,q.flowNLPerSecond.d*total.n)),flags:FLAGS,assumptions:"Two fixed-boundary ideal linear resistances in parallel; hypothetical volume and steady-state flow. No real device or fluid."})
}
export const terminal=s=>s?.phase==="idle";
function blank(){return freeze({bodyId:KEY_BODY,pair:"AB",mirrored:false,caseId:"equal",phase:"idle",revision:0,receipt:null})}
function request(s){return freeze({schema:"bts.abstract-parallel-network-request.v1",source:SOURCE,bodyId:KEY_BODY,caseId:s.caseId,parentRevision:s.revision,flags:FLAGS})}
export function makeStation(panel,example){
 if(typeof panel?.createStation!=="function"||typeof panel?.exportDrawing!=="function"||typeof panel?.inspect!=="function"||!equal(panel.exportDrawing(panel.createStation().read()),example))fail("Exact original drafting fixture mismatch");
 if(panel.panel.id!=="BTS-DRAFT-DOTS-04"||panel.panel.revision!=="1"||panel.inspect("AB",true).deltaMm!==-30||panel.inspect("AD").distanceMm!==90||panel.inspect("AA").distanceMm!==0)fail("Original fixed coordinates mismatch");
 function make(){return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[],state:blank()})}
 function reduce(s,type,p){if(!terminal(s))fail("Invalid teaching state");
  if(["cycle","mirror","pair","reset-panel"].includes(type)){
   if(type==="pair"?!PAIRS.includes(p):p!==null)fail("Invalid original drawing action");const q=panel.createStation();q.dispatch("pair",s.pair);if(s.mirrored)q.dispatch("mirror");const a=q.dispatch(type==="reset-panel"?"reset":type,p);if(a.error)fail(a.error);return freeze({...s,pair:a.pair,mirrored:a.mirrored})
  }
  if(type==="case"){if(!own(CASES,p))fail("Fixed abstract teaching case only");return freeze({...s,caseId:p,receipt:null})}
  if(p!==null)fail("Unexpected action payload");
  if(type==="evaluate")return freeze({...s,revision:s.revision+1,receipt:request(s)});
  if(type==="clear")return freeze({...s,receipt:null});
  fail("Unknown station action")
 }
 function append(e,type,p=null){if(!e||e.schema!==SCHEMA||!Array.isArray(e.journal)||e.journal.length>=JOURNAL_MAX)fail("Journal capacity or identity");const s=reduce(e.state,type,p);return freeze({schema:SCHEMA,deviceId:DEVICE,source:SOURCE,journal:[...e.journal,{seq:e.journal.length+1,type,payload:p}],state:s})}
 function parse(raw){if(typeof raw!=="string"||raw.length>160000)fail("Invalid record bytes");let x;try{x=JSON.parse(raw)}catch{fail("Invalid JSON")}
  if(!exact(x,["schema","deviceId","source","journal","state"])||x.schema!==SCHEMA||x.deviceId!==DEVICE||!equal(x.source,SOURCE)||!Array.isArray(x.journal)||x.journal.length>JOURNAL_MAX)fail("Unsupported station record");let e=make();for(const row of x.journal){if(!exact(row,["seq","type","payload"])||row.seq!==e.journal.length+1||typeof row.type!=="string")fail("Invalid event chronology");e=append(e,row.type,row.payload)}if(JSON.stringify(e)!==raw)fail("Noncanonical or altered journal");return e
 }
 function diagnostic(s){const result=panel.exportDrawing(panel.inspect(s.pair,s.mirrored));return freeze({schema:"bts.mfcs-ez.separate-diagnostics.v1",authoritative:false,sourcePanel:{result,originalExampleMatches:equal(result,example)},selected:network(s.caseId),evaluated:s.receipt?{request:s.receipt,revision:s.revision,result:network(s.receipt.caseId)}:null,flags:FLAGS})}
 return Object.freeze({make,append,parse,diagnostic})
}
