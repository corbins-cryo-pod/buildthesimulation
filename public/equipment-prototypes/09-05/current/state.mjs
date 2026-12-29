// 09-05: the original analog A-sweep solver is a separate diagnostic,
// never a physical measurement, cable or calibration authority.
export const STATION="09-05", SCHEMA="bts.tek465b.dry-current.v1", JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"5a9f00529c4e6901035aa31c2e3b2abb2d0c81223505689afb58803cb519bd36",
 solver:"00f8ab3a1caed587e2b1b58cbcbaf34bd197b15014229cf5c6621df6b7f3439a",
 originalCal:"0f0ae87a1d476bc9c2fed6d8e134dfcc6cd7a3f7f1053d558d8ddaf26c066d0e",
 verification:"364e0540da6f2e8272888cdab0a6c4c5fabff2590d42155efebc26f831ad372a",
 bindings:"e4fc3a61b2041c3565e06f86152590bbfb4af7e39413ecb8892d1994ab80dad8",
 photo:"4445cfe4de86f5336dcd060de0abdfc74645bf23466b1fc51adb652164a53bcc",
 installed:"428d492110fc1307a0d9decb61acaa17ea5d5227f5362a990e21de242b6f7b5d",
 installedDecoded:"1b7b7359c85a71f4f8265c1d2fa4b5fd1c329d6a72e5db9b8b204b9023ae15c6",
 generator:"b70b50af4b8a8648e3e79c777fe639999e0c6f17c3a1a9132891c0fb45fa36b7",
 generatorSolver:"33691c5c9ff9cf53861cb832a40b127ec62c37483a7dc6f0d31719847a74f41d",
 generatorCH2:"19507d4000ded94bfe11b0b084bfa4989b08d45cb373ed38bd782842d32ba680",
 register:"bddf7d10af5dff0c64876e0553977dd73630054983486f20a4c0b75bbe3bb762"
});
export const FLAGS=Object.freeze({authoredDryTeaching:true,physicalWiring:false,physicalMeasurement:false,hardwareControl:false,calibrated:false,bandwidthQualified:false,physicalVoltage:false,clinicalUse:false,fullAnalogElectronics:false});
export const FIXTURES=Object.freeze({
 cal:{id:"CAL",title:"Nominal calibrator (fixed ideal reference)",sampleId:"465B-NOMINAL-CAL",revision:0,sourceHash:SOURCE.solver,kind:"cal"},
 sine:{id:"SOURCE",title:"Original local bench sine (fixed ideal reference)",sampleId:"465B-1KHZ-BENCH",revision:0,sourceHash:SOURCE.solver,kind:"sine"},
 register:{id:"A",title:"Register 2 Vpp nominal 1 kHz witness",sampleId:"REGISTER-465B-2VPP-1KHZ",revision:1,sourceHash:SOURCE.register,kind:"file"},
 generator:{id:"CH1",title:"Pinned 33622A CH1 example",sampleId:"33622A-BENCH",revision:1,sourceHash:SOURCE.generator,kind:"file"},
 generatorCH2:{id:"CH2",title:"Pinned 33622A CH2-only witness",sampleId:"33622A-BENCH",revision:1,sourceHash:SOURCE.generatorCH2,kind:"file"}
});
for(const v of Object.values(FIXTURES))Object.freeze(v);
const clone=x=>JSON.parse(JSON.stringify(x)), req=(v,msg)=>{if(!v)throw Error(msg)}, exactKeys=(x,keys)=>!!x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const ports=["CH1","CH2"], channelFields=["vDiv","posDiv","coupling","probe"], globalFields=["msDiv","levelV","slope","mode","intensity","focus"];
const steps=Object.freeze({"step-y":["vDiv",true],"step-position":["posDiv",true],"cycle-coupling":["coupling",true],"step-x":["msDiv",false],"step-level":["levelV",false],"cycle-slope":["slope",false],"step-intensity":["intensity",false],"step-focus":["focus",false]});
export const terminal=s=>!s.power&&!s.route;
export function recoveryPlan(s){const a=[];if(s.route)a.push(["disconnect",null]);if(s.power)a.push(["power",null]);return a}
export const recoveryCost=s=>recoveryPlan(s).length;
// An explicit named source ID is selected, never index 0 by default.
// The original solver selects by destination index. An absent opposite
// port stays null, not a zero signal or a fabricated second channel.
export function validateFixture(M,key,p){
 const f=FIXTURES[key];req(f?.kind==="file"&&M.inspectInput(p)&&p.sampleId===f.sampleId&&p.revision===f.revision&&p.channels.length===1&&p.channels[0].id===f.id,"Unexpected fixed named waveform");
 req(Number.isFinite(p.dtS)&&(!Object.hasOwn(p,"t0S")||Number.isFinite(p.t0S))&&p.channels[0].unit==="V","Invalid fixed waveform source metadata");
 if(key.startsWith("generator"))req(p.kind==="simulated"&&p.source==="09-06 Keysight 33622A"&&p.t0S===0&&p.sourceOhms===50,"Unexpected pinned generator source");
 return p
}
export function validRoute(route){
 return exactKeys(route,["fixture","sourceChannel","target"])&&Object.hasOwn(FIXTURES,route.fixture)&&FIXTURES[route.fixture].id===route.sourceChannel&&ports.includes(route.target)
}
export function positionalSource(M,packet,route){
 req(validRoute(route)&&FIXTURES[route.fixture].kind==="file","Explicit named source and destination required");
 validateFixture(M,route.fixture,packet);
 const selected=packet.channels.find(c=>c.id===route.sourceChannel);req(!!selected,"No named source channel");
 const channels=route.target==="CH2"?[null,selected]:[selected];
 return {...packet,channels}
}
export function settingsFor(s,channel=s.selected){
 req(ports.includes(channel),"Choose CH1 or CH2");
 return {...s.global,...s.channels[channel],power:s.power,channel,armed:s.armed,revision:s.solverRevision}
}
function stateFor(M,s,packets){
 req(s.power,"Switch virtual scope on");
 req(validRoute(s.route),"Assign a named virtual source to a scope port");
 req(s.selected===s.route.target,"Selected scope input has no assigned source. Choose the explicit routed port.");
 const f=FIXTURES[s.route.fixture],q={...M.initial(),...settingsFor(s),input:f.kind,source:null};
 if(f.kind==="file")q.source=positionalSource(M,packets[s.route.fixture],s.route);
 return q
}
const sourceReceipt=r=>({fixture:r.fixture,sourceChannel:r.sourceChannel,target:r.target,sampleId:FIXTURES[r.fixture].sampleId,sourceRevision:FIXTURES[r.fixture].revision,sourceHash:FIXTURES[r.fixture].sourceHash});
function receiptSnapshot(s,outcome,revision){return {specimen:"TEK465B-VIRTUAL-BENCH",settings:clone(settingsFor(s)),route:clone(s.route),source:sourceReceipt(s.route),outcome,numericalRevision:revision??null,physicalOutput:false}}
export function makeStation(M,packets,originalCal){
 for(const k of ["register","generator","generatorCH2"])validateFixture(M,k,packets[k]);
 const cal=M.sweep(M.initial());req(cal.ok&&JSON.stringify(cal.result)===JSON.stringify(originalCal),"Exact original nominal calibrator result mismatch");
 const reference=freeze(clone(cal.result));
 function initial(){const d=M.initial();const c={vDiv:d.vDiv,posDiv:d.posDiv,coupling:d.coupling,probe:d.probe};return {specimen:"TEK465B-VIRTUAL-BENCH",power:false,selected:"CH1",channels:{CH1:clone(c),CH2:clone(c)},global:{msDiv:d.msDiv,levelV:d.levelV,slope:d.slope,mode:d.mode,intensity:d.intensity,focus:d.focus},armed:false,route:null,solverRevision:0,receipt:null,flags:clone(FLAGS)}}
 function run(s){try{return M.sweep(stateFor(M,s,packets))}catch(e){return {ok:false,code:"virtual-route",message:e.message}}}
 function report(s){if(!s?.receipt)return null;const r=s.receipt, q={...r.settings,input:FIXTURES[r.route.fixture].kind,source:null};
  if(q.input==="file")q.source=positionalSource(M,packets[r.route.fixture],r.route);
  const x=M.sweep(q);req(x.ok&&x.result.outcome===r.outcome&&(x.result.revision??null)===r.numericalRevision,"Saved source diagnostic no longer replays");return x.result
 }
 function change(n,p){
  req(exactKeys(p,["target","field","value"])&&(p.target==="GLOBAL"?globalFields.includes(p.field):ports.includes(p.target)&&channelFields.includes(p.field)),"Unsupported typed control field");
  req(n.power,"Switch virtual scope on");
  const channel=p.target==="GLOBAL"?n.selected:p.target,d=M.dispatch({...M.initial(),...settingsFor(n,channel)},"set",{[p.field]:p.value});req(d.ok,d.message);
  if(p.target==="GLOBAL"){n.global[p.field]=d.state[p.field];n.armed=d.state.armed}else n.channels[p.target][p.field]=d.state[p.field]
 }
 function check(n){
  req(n.specimen==="TEK465B-VIRTUAL-BENCH"&&typeof n.power==="boolean"&&ports.includes(n.selected)&&typeof n.armed==="boolean"&&(!n.armed||n.power&&n.global.mode==="SINGLE"),"Invalid scope identity/authority");
  req(Number.isInteger(n.solverRevision)&&n.solverRevision>=0&&n.solverRevision<=JOURNAL_MAX,"Invalid diagnostic revision");
  req(n.route===null||validRoute(n.route),"Invalid named route");
 }
 function make(){const s=initial();check(s);return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[],state:s})}
 function append(e,type,p=null){
  req(e&&Array.isArray(e.journal)&&e.journal.length<JOURNAL_MAX,"Journal cap reached");
  const s=e.state,n=clone(s);
  switch(type){
   case "power":req(p===null,"Power payload forbidden");n.power=!s.power;n.armed=false;break;
   case "select":req(ports.includes(p),"Choose a named scope channel");req(s.selected!==p,"Channel already selected");n.selected=p;n.armed=false;break;
   case "route":req(s.route===null&&validRoute(p),"Disconnect prior route, then choose named source and explicit destination");n.route=clone(p);n.armed=false;break;
   case "disconnect":req(p===null&&s.route!==null,"No current route to disconnect");n.route=null;n.armed=false;break;
   case "set":change(n,p);break;
   case "step":{
    req(exactKeys(p,["action","target"])&&Object.hasOwn(steps,p.action),"Unsupported source step");const [field,per]=steps[p.action];req(per?ports.includes(p.target):p.target==="GLOBAL","Invalid control target");
    req(s.power,"Switch virtual scope on");const ch=per?p.target:s.selected,q=M.dispatch({...M.initial(),...settingsFor(s,ch)},p.action);req(q.ok,q.message);
    change(n,{target:p.target,field,value:q.state[field]});break}
   case "arm":req(p===null&&s.power,"Switch virtual scope on");n.global.mode="SINGLE";n.armed=true;break;
   case "sweep":{
    req(p===null,"Sweep payload forbidden");const q=run(s);req(q.ok,q.message);n.armed=q.state.armed;n.solverRevision=q.state.revision;
    n.receipt=receiptSnapshot(s,q.result.outcome,q.result.revision);break}
   default:throw Error("Unsupported dry scope event");
  }
  check(n);const seq=e.journal.length+1;req(seq+recoveryCost(n)<=JOURNAL_MAX,"Ordered terminal recovery reserve: disconnect source and switch virtual power off");
  return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[...e.journal,{seq,type,payload:clone(p)}],state:n})
 }
 function parse(raw){
  let o;try{o=JSON.parse(raw)}catch{throw Error("Invalid JSON journal")}
  req(exactKeys(o,["schema","station","source","journal","state"])&&o.schema===SCHEMA&&o.station===STATION&&JSON.stringify(o.source)===JSON.stringify(SOURCE)&&Array.isArray(o.journal)&&o.journal.length<=JOURNAL_MAX,"Wrong exact source/schema or journal cap");
  let e=make();for(const v of o.journal){req(exactKeys(v,["seq","type","payload"])&&v.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,v.type,v.payload)}
  req(JSON.stringify(e)===JSON.stringify(o)&&JSON.stringify(o)===raw,"Noncanonical or altered record");return e
 }
 return Object.freeze({make,append,parse,preview:run,report,reference})
}
