// 04-04 source-bound dry display and exact synthetic map handoff.
export const STATION="04-04",SCHEMA="bts.nanoquest.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"0fb93c89b43b9faf196a6a58a8e03c9d61d613062c685ca7ceab7275855f1d8f",
 solver:"1a9d456b66794af2fe3c2561af3d049ea1d9e5932664e7f03dd2ad3ce1765fcc",
 input:"44bb2f3a2e561acd6b7a700a279a9697aec691c145b3bc9d21cbb940cdc8c5c7",
 example:"383728c8d4bf0ef4568f98969adc549c05239c09d8353e727911996ba48853b0",
 downstream:"1a0b2a3c379362c8740252f9bd483cfd732d39a3b728f91f7ca0ee3c79a83042",
 downstreamExample:"15e46eaddbf535b68fed2814e3b83aeb6230363130011881f50cfa4d26a6697c",
 downstreamVerification:"678c547edf7c27d3ccb70ef559a53fabcfa9f89b128b588880e9a68ac3fd76cc",
 installed:"aef3ad4da98ade4ec7a381c8ca1428b98a7ff63c285cd866f0800d96ed91792d",
 decoded:"ddb6de2269f2c873a8ec9efc7cf0271754f6ecb051fc3b20f471dee0b31774ec"
});
const copy=v=>JSON.parse(JSON.stringify(v)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const require=(v,msg)=>{if(!v)throw Error(msg)};
export const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}return v};
const flags=freeze({authoredNominalModel:true,syntheticMapRevisionChanged:true,physicalMaterialRevisionChanged:false,actualIonMilling:false,measuredMaterialCalibration:false,measuredMetrology:false,operationQualified:false,hardwareControl:false});
const actions=new Set(["door","load","retrieve","shutter","pose","park","calculate","hold","release"]);
export const POSE_VALUES=freeze([{angle:0,azimuth:0},{angle:45,azimuth:180},{angle:60,azimuth:0}]);
const neutral=s=>s.angle===0&&s.azimuth===0;
export function recoveryCost(s){
 // One release, one shutter close, one park (both axes), then open if
 // needed, retrieve, and close. Door-open empty tray only needs close.
 let n=(s.held?1:0)+(s.shutter?1:0)+(neutral(s)?0:1);
 if(s.custody==="stage")return n+(s.door?0:1)+2;
 return n+(s.door?1:0);
}
export const terminal=s=>s.custody==="tray"&&!s.door&&!s.shutter&&!s.held&&neutral(s)&&recoveryCost(s)===0;
export function actualHandoff(D,result,row=Math.floor(result.sample.ny/2)){
 // Use the maintained Dektak state transitions and scan, not a duplicate
 // line extractor. The serialized exact ion-mill result is the input.
 const raw=JSON.parse(JSON.stringify(result)),mapped=D.sample(raw,row);
 require(mapped.ok,mapped.message||"Downstream source refused map");
 let s=D.initial(),out=null;
 for(const [type,payload] of [["hood",null],["import",{raw,row,example:true}],["hood",null],["tower",null],["scan",null]]){
  const next=D.step(s,type,payload);require(next.ok,next.message||"Downstream source refused "+type);s=next.state;out=next.result??out;
 }
 require(out?.classification==="simulated"&&out.sampleId===raw.sample.sampleId&&out.sampleRevision===raw.sample.revision&&out.sourceProfile.map.row===row&&Object.keys(mapped.value).every(k=>eq(out.sourceProfile[k],mapped.value[k])),"Downstream identity/revision/row refused");
 return freeze({target:"05-01",sourceSchema:raw.schema,sampleId:raw.sample.sampleId,sampleRevision:raw.sample.revision,row,classification:"simulated",result:out});
}
export function makeStation(M,D,input,example,historical,verification){
 require(typeof M.runMill==="function"&&typeof D.sample==="function"&&typeof D.step==="function","Wrong maintained solver source");
 require(eq(M.exampleSample(),input)&&eq(M.runMill(input,M.defaults),example),"Maintained ion-mill source and fixtures disagree");
 const benchmark=M.runMill({...input,widthMm:1.4,heightMm:1.4,nx:32,ny:16,sampleId:"AU-STEP-TRANSFER",thicknessNm:Array(512).fill(200)},M.defaults);
 require(eq(benchmark,historical),"Historical downstream fixture disagrees");
 // Historical acceptance uses direct default scan length; preserve that
 // independent witness without replacing the new same-body transfer.
 const mapped=D.sample(historical,verification.row);require(mapped.ok,"Historical Dektak row refused");
 const historicalScan=D.scan({...D.initial(),sample:mapped.value,range:6.5});
 require(historicalScan.ok&&historicalScan.result.sampleId===verification.sampleId&&historicalScan.result.sampleRevision===verification.sampleRevision&&historicalScan.result.runs.every(q=>Math.abs(q.signedStepUm-verification.actualUm)<=verification.toleranceUm),"Historical Dektak acceptance refused");
 const sourceInput=freeze(copy(input)),controlBase=freeze(copy(M.defaults));
 const initial=()=>({custody:"tray",door:false,shutter:false,angle:0,azimuth:0,held:false,physicalMaterialRevision:0,sample:sourceInput,result:null,handoff:null,flags:null});
 function reduce(old,event){
  const {type:t,payload:p}=event||{};
  require(Object.keys(event||{}).length===3&&Number.isInteger(event?.seq)&&actions.has(t),"Malformed event");
  require(t==="pose"?Number.isInteger(p)&&p>=0&&p<POSE_VALUES.length:p===null,"Wrong event payload");
  const s=copy(old);require(!s.held||t==="release","Dry display held");
  switch(t){
   case "door":require(!s.shutter&&neutral(s),"Park stage and close display shutter before door movement");s.door=!s.door;break;
   case "load":require(s.door&&s.custody==="tray"&&!s.shutter&&neutral(s),"Open dry door with stage parked before transferring the coupon");s.custody="stage";break;
   case "retrieve":require(s.door&&s.custody==="stage"&&!s.shutter&&neutral(s),"Open dry door with stage parked before returning the coupon");s.custody="tray";break;
   case "shutter":require(!s.door&&s.custody==="stage","Close dry door with coupon on stage before moving the display shutter");s.shutter=!s.shutter;break;
   case "pose":require(!s.door&&!s.shutter&&s.custody==="stage"&&!s.result,"Close dry door and display shutter before selecting a model pose");Object.assign(s,POSE_VALUES[p]);break;
   case "park":require(!s.shutter&&!neutral(s),"Close display shutter before parking stage");s.angle=0;s.azimuth=0;break;
   case "calculate":require(!s.door&&s.shutter&&s.custody==="stage"&&!s.result,"Closed dry door, mounted coupon, display shutter retracted, and no prior calculation required");
    s.result=M.runMill(sourceInput,{...controlBase,angle:s.angle,azimuth:s.azimuth});
    require(s.result.sample.sampleId===sourceInput.sampleId&&s.result.parentRevision===sourceInput.revision&&s.result.sample.revision===sourceInput.revision+1,"Source revision refused");
    s.sample=s.result.sample;s.handoff=actualHandoff(D,s.result);s.flags=copy(flags);break;
   case "hold":s.held=true;break;
   case "release":require(s.held,"Dry display is not held");s.held=false;break;
  }
  return freeze(s);
 }
 function replay(events){
  require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 128 events");
  let s=freeze(initial());
  for(let i=0;i<events.length;i++){require(events[i]?.seq===i+1,"Sequence mismatch");s=reduce(s,events[i]);require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Journal recovery reserve: return coupon and park display before further actions")}
  return s;
 }
 function make(events=[]){const journal=freeze(copy(events)),state=replay(journal);return freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state})}
 function parse(raw){
  require(typeof raw==="string"&&raw.length<=12000000,"Invalid dry session size");
  const x=JSON.parse(raw);require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or source mismatch");
  const rebuilt=make(x.journal);require(eq(x,rebuilt),"Dry session replay mismatch; no partial import");return rebuilt;
 }
 function append(env,type,payload=null){const validated=parse(JSON.stringify(env));return make([...validated.journal,{seq:validated.journal.length+1,type,payload}])}
 return freeze({make,parse,append,replay});
}
