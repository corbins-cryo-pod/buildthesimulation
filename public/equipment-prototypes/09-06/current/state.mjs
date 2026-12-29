// 09-06 — named virtual source identity and exact original Thevenin diagnostic.
import {selectRuntimeProfile} from "./runtime-profile.mjs";
export const STATION="09-06",SCHEMA="bts.33622a.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"d3f395ccfcb66a651dccfc33354c2e30f1ecb904198b1c3584b483b8166136ac",
 solver:"33691c5c9ff9cf53861cb832a40b127ec62c37483a7dc6f0d31719847a74f41d",
 example:"b70b50af4b8a8648e3e79c777fe639999e0c6f17c3a1a9132891c0fb45fa36b7",
 verification:"8ac77f767ccafc0a27c2bba59cc471558ac3363e9b8c683a900f5ad282e43a66",
 bindings:"34af3e78f181e1481690bd924a27cd9d0c7dc02c0ef8c3fb0ec532de96d5eccc",
 contract:"3d4dc61e7c67768712f51d2bc2dbb2d8708c02f1aa65e1384364e9706c7c0b44",
 installed:"55e7fbee7635bccbfffb17c39966568407ef126170e6105d0f22908a489fdeeb",
 installedDecoded:"659e38cf2332e3aae39d3516da2e47ee26923c4bfdca53435fb803be6bb038b5",
 sourceFront:"ab4e6b88f705ddac8e47634091e2f8c9aad7cb2b80f5c10e1f7551ecf71a5dd8",
 sourceDetail:"3e4377d6179ff9975be63071fabf89547e7e78dc8ab5c530b29bb9017848db89",
 sourceRear:"484eb2368cb86305172fdc1e0b9e2889e6fe3eff0f51779445b7d3c204fcd73d"
});
export const FLAGS=Object.freeze({authoredDryTeaching:true,physicalWiring:false,physicalVoltage:false,hardwareControl:false,physicalMeasurement:false,physicalCalibration:false,fullBandwidthQualified:false,medicalStimulator:false,hardwareTrigger:false,physicalSync:false});
export const ID="33622A-BENCH",CHANNELS=Object.freeze(["CH1","CH2"]),PORTS=Object.freeze({CH1:"out-1",CH2:"out-2"}),FIELDS=Object.freeze(["function","frequencyHz","amplitudeVpp","offsetV","dutyPct","phaseDeg","referenceOhms","loadOhms"]);
const clone=x=>JSON.parse(JSON.stringify(x)),req=(v,msg)=>{if(!v)throw Error(msg)},exact=(x,keys)=>!!x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x}
const channelIndex=id=>{const i=CHANNELS.indexOf(id);req(i>=0,"Choose an explicit named channel");return i};
export const terminal=s=>!s.powered&&CHANNELS.every(k=>!s.channels[k].enabled);
export function recoveryPlan(s){const a=CHANNELS.filter(k=>s.channels[k].enabled).map(k=>["toggle",k]);if(s.powered)a.push(["power",null]);return a}
export const recoveryCost=s=>recoveryPlan(s).length;
// The untouched original solver is internally positional; only this fixed,
// explicit map creates that array. No external waveform packet is routed by
// position. A CH2-only output remains named CH2, never a synthetic CH1.
export function settingsFor(s){return {powered:s.powered,focus:s.focus,clockHz:s.clockHz,durationS:s.durationS,revision:s.revision,channels:clone(s.channels)}}
export function toSolver(s){req(exact(s.channels,CHANNELS),"Named channels required");return {powered:s.powered,focus:channelIndex(s.focus),clockHz:s.clockHz,durationS:s.durationS,revision:s.revision,channels:CHANNELS.map(k=>clone(s.channels[k]))}}
function applySolver(n,q){n.powered=q.powered;n.focus=CHANNELS[q.focus];n.clockHz=q.clockHz;n.durationS=q.durationS;n.revision=q.revision;n.channels=Object.fromEntries(CHANNELS.map((k,i)=>[k,clone(q.channels[i])]))}
function points(s){return Math.round(s.clockHz*s.durationS)}
function typedOutput(M,s,result){
 const expected=CHANNELS.filter(k=>s.channels[k].enabled);
 req(result&&result.schema==="bts.analog-waveform.v1"&&result.source==="09-06 Keysight 33622A"&&result.sampleId===ID&&result.kind==="simulated"&&result.model===M.MODEL&&result.sourceOhms===50&&result.revision===s.revision+1&&result.dtS===1/s.clockHz&&result.t0S===0,"Original typed output identity changed");
 req(result.channels.length===expected.length&&result.channels.every((c,i)=>c.id===expected[i]&&c.unit==="V"&&c.samples.length===points(s)&&c.samples.every(Number.isFinite)&&c.parameterSnapshot.index===channelIndex(c.id)),"Original output channel or sample identity changed");
 return expected
}
export function makeStation(M,references){
 const referenceState=M.dispatch(M.initial(),"load-example").state,ref=M.capture(referenceState);
 const profile=selectRuntimeProfile(references,referenceState,ref);
 const reference=references.archiveCH1.packet;
 function make(){
  const d=M.initial(),s={sourceId:ID,powered:false,focus:"CH1",clockHz:d.clockHz,durationS:d.durationS,revision:0,channels:Object.fromEntries(CHANNELS.map((k,i)=>[k,clone(d.channels[i])])),receipt:null,flags:clone(FLAGS)};
  return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[],state:s})
 }
 function run(s){try{const r=M.capture(toSolver(s));if(r.ok)typedOutput(M,s,r.result);return r}catch(e){return {ok:false,code:"typed-source",message:e.message}}}
 function report(s){
  const r=s?.receipt;if(!r)return null;const a=run(r.settings);req(a.ok,"Saved diagnostic no longer replays");
  const ids=typedOutput(M,r.settings,a.result);req(JSON.stringify(ids)===JSON.stringify(r.channelIds)&&a.result.revision===r.revision&&points(r.settings)===r.samplesPerChannel,"Saved typed diagnostic metadata changed");
  return a.result
 }
 function views(s){return Object.fromEntries(CHANNELS.map((k,i)=>[k,M.views(toSolver(s))[i]]))}
 function dispatchExact(n,a,p){const d=M.dispatch(toSolver(n),a,p);req(d.ok,d.message);applySolver(n,d.state);return d}
 function check(n){
  req(n.sourceId===ID&&typeof n.powered==="boolean"&&CHANNELS.includes(n.focus)&&exact(n.channels,CHANNELS)&&CHANNELS.every(k=>typeof n.channels[k].enabled==="boolean")&&(!n.powered?CHANNELS.every(k=>!n.channels[k].enabled):true),"Invalid named source state");
  req(Number.isInteger(n.revision)&&n.revision>=0&&n.revision<=JOURNAL_MAX&&Number.isInteger(n.clockHz)&&Number.isFinite(n.durationS)&&points(n)>=16&&points(n)<=M.MAX_SAMPLES,"Invalid bounded source record");
 }
 function append(e,type,p=null){
  req(e&&Array.isArray(e.journal)&&e.journal.length<JOURNAL_MAX,"Journal cap reached");
  const s=e.state,n=clone(s);
  switch(type){
   case "power":req(p===null,"Power payload forbidden");dispatchExact(n,"power",null);break;
   case "focus":req(s.focus!==p,"Channel already selected");dispatchExact(n,"focus",channelIndex(p));break;
   case "toggle":dispatchExact(n,"toggle-output",channelIndex(p));break;
   case "set":{
    req(exact(p,["channelId","field","value"])&&FIELDS.includes(p.field),"Unsupported typed source control");
    channelIndex(p.channelId);if(p.field==="function")req(["sine","square","triangle","dc"].includes(p.value),"Unsupported modeled waveform");
    else req(Number.isFinite(p.value)||(["referenceOhms","loadOhms"].includes(p.field)&&p.value===null),"Enter a finite modeled value");
    // Explicit channel assignment for each field. Preserve UI focus; source
    // settings name the channel independently, not a positional selection.
    const focus=n.focus,q=toSolver(n);q.focus=channelIndex(p.channelId);
    const d=M.dispatch(q,"configure",{[p.field]:p.value});req(d.ok,d.message);applySolver(n,d.state);n.focus=focus;break;
   }
   case "step":{
    req(exact(p,["channelId","direction"])&&[1,-1].includes(p.direction)&&p.channelId===s.focus,"Choose the current named channel and virtual dial direction");
    const d=dispatchExact(n,"step-frequency",p.direction===1?0:1);req(n.channels[p.channelId].frequencyHz!==s.channels[p.channelId].frequencyHz,"Virtual dial at modeled limit");break;
   }
   case "clock":req(exact(p,["clockHz","durationS"])&&Number.isInteger(p.clockHz)&&Number.isFinite(p.durationS)&&points(p)>=16&&points(p)<=M.MAX_SAMPLES,"Bounded modeled sample clock requires 16–65,536 points");dispatchExact(n,"clock",p);break;
   case "reference":{
    req(p===null&&CHANNELS.every(k=>!s.channels[k].enabled),"Disable virtual outputs before loading the fixed reference settings");
    const q=clone(referenceState);q.powered=s.powered;q.revision=s.revision;for(const c of q.channels)c.enabled=false;applySolver(n,q);break;
   }
   case "capture":{
    req(p===null,"Capture payload forbidden");const a=run(s);req(a.ok,a.message);const ids=typedOutput(M,s,a.result);
    n.revision=a.result.revision;n.receipt={sourceId:ID,sourceStation:STATION,model:M.MODEL,settings:settingsFor(s),channelIds:ids,ports:ids.map(id=>({id,port:PORTS[id]})),revision:a.result.revision,samplesPerChannel:points(s),sourceHash:SOURCE.solver,physicalOutput:false};break;
   }
   default:throw Error("Unsupported dry generator event");
  }
  check(n);const seq=e.journal.length+1;req(seq+recoveryCost(n)<=JOURNAL_MAX,"Ordered terminal recovery reserve: disable virtual outputs and switch power off");
  return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[...e.journal,{seq,type,payload:clone(p)}],state:n})
 }
 function parse(raw){
  let o;try{o=JSON.parse(raw)}catch{throw Error("Invalid JSON journal")}
  req(exact(o,["schema","station","source","journal","state"])&&o.schema===SCHEMA&&o.station===STATION&&JSON.stringify(o.source)===JSON.stringify(SOURCE)&&Array.isArray(o.journal)&&o.journal.length<=JOURNAL_MAX,"Wrong exact source/schema or journal cap");
  let e=make();for(const v of o.journal){req(exact(v,["seq","type","payload"])&&v.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,v.type,v.payload)}
  req(JSON.stringify(e)===JSON.stringify(o)&&JSON.stringify(o)===raw,"Noncanonical or altered record");return e
 }
 return Object.freeze({make,append,parse,preview:run,report,views,reference,profile})
}
// One honest bounded excerpt for both screen and chart: first up to two periods
// of the slowest enabled AC channel; full saved record is exported separately.
export function excerpt(result){
 if(!result?.channels?.length)return null;const total=result.channels[0].samples.length;
 const f=result.channels.map(c=>c.metrics.nominalFrequencyHz).filter(x=>Number.isFinite(x)&&x>0);
 const end=Math.min(total-1,f.length?Math.max(1,Math.round(2/Math.min(...f)/result.dtS)):total-1);
 const max=Math.max(.1,...result.channels.map(c=>Math.abs(c.parameterSnapshot.offsetOC*(c.parameterSnapshot.loadOhms===null?1:c.parameterSnapshot.loadOhms/(50+c.parameterSnapshot.loadOhms)))+c.metrics.theoreticalVpp/2));
 const bound=Math.ceil(max*10-1e-10)/10;
 const stride=Math.max(1,Math.ceil(end/1600)),indices=Array.from({length:Math.floor(end/stride)+1},(_,i)=>i*stride);
 if(indices[indices.length-1]!==end)indices.push(end);
 return {end,windowS:end*result.dtS,bound,indices}
}
