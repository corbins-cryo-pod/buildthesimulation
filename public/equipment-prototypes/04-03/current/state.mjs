// Source-bound Cobra 300 dry wafer handling and analytical trench report.
export const STATION="04-03",SCHEMA="bts.cobra300.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"99463785389e9b0d919718760203c3fcb8210bc8ddf6cebd2f8f0149b1d37282",
 gltf:"3b35d1d6b0c1f6e759d6ce6855fd612d22de87fc0ec15cd630c7a81782974591",
 source:"4b87672bc3f84069d3a779cc7493bdaf208006cb2a6b6fcc36ce26316fc25b26",
 solver:"373ee8733853bb0fe410a10114afc9b10efafcf831628d83f20edd614d323ea1",
 example:"ea08e1a9590d9ac0dcfebbc47be3a810604e4b602456af4eabefe2c3aed8d4f7",
 outputSchema:"5843cb3ec0c6c41ff32d07b8ab58522005839a650ecbeb6ca97f1e0ca9f86ff7",
 installed:"c7f1b6c855d4d57c88dac4014b330ecd934328b15825e26042fea4c8350dc43f",
 decoded:"133dfa46bf3f82c268e56feccc3c06068a7c4b0b46f392eaa3102134a885b507"
});
export const LABELS=Object.freeze(["Published fixture","Maintained default","Authored lag comparison"]);
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=v=>JSON.parse(JSON.stringify(v)),require=(v,m)=>{if(!v)throw Error(m)};
export const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}return v};
const actions=new Set(["lid","load","remove","gate","transfer","return","select","calculate","hold","release"]);
const flags=freeze({authoredAnalyticalModel:true,syntheticReportRevisionChanged:true,physicalMaterialRevisionChanged:false,actualEtching:false,actualPlasma:false,measuredCalibration:false,measuredMetrology:false,processQualified:false,hardwareControl:false,physicalCollisionQualified:false});
export function recoveryCost(s){
 let n=s.held?1:0;
 if(s.custody==="chamber"){return n+(s.gate?0:1)+5}
 if(s.custody==="loadlock"){return n+(s.gate?1:0)+(s.lid?0:1)+2}
 return n+(s.lid?1:0);
}
export const terminal=s=>s.custody==="tray"&&!s.lid&&!s.gate&&!s.held&&recoveryCost(s)===0;
export function makeStation(M,fixture){
 require(typeof M.simulate==="function"&&typeof M.countScallops==="function"&&eq(M.simulate(fixture.inputs),fixture)&&M.countScallops(fixture)===20,"Maintained source fixture disagreement");
 const cases=freeze([copy(fixture.inputs),copy(M.defaults),{...M.defaults,lag:.3}]);
 require(cases.every(p=>p.sampleId==="SI-DEMO-001"&&p.revision===0&&p.waferMm===150),"Source sample identity refused");
 const spec=freeze({id:cases[0].sampleId,physicalMaterialRevision:0,waferMm:150,substrateUm:cases[0].substrateUm,kind:"authored virtual masked silicon reference"});
 const initial=()=>({specimen:spec,custody:"tray",lid:false,gate:false,held:false,which:0,result:null,flags:null});
 function reduce(old,event){
  const {type:t,payload:p}=event||{};require(Object.keys(event||{}).length===3&&Number.isInteger(event?.seq)&&actions.has(t),"Malformed event");
  require(t==="select"?Number.isInteger(p)&&p>=0&&p<cases.length:p===null,"Wrong event payload");
  const s=copy(old);require(!s.held||t==="release","Dry display held");
  switch(t){
   case "lid":require(!s.gate&&s.custody!=="chamber","Return carrier and close display gate before lid motion");s.lid=!s.lid;break;
   case "load":require(s.custody==="tray"&&s.lid&&!s.gate,"Open dry loadlock before placing the wafer");s.custody="loadlock";break;
   case "remove":require(s.custody==="loadlock"&&s.lid&&!s.gate,"Open dry loadlock before returning wafer to staging");s.custody="tray";break;
   case "gate":require(!s.lid&&s.custody!=="tray","Close dry lid with wafer on carrier before changing display gate");s.gate=!s.gate;break;
   case "transfer":require(!s.lid&&s.gate&&s.custody==="loadlock","Close dry lid and retract display gate before carrier transfer");s.custody="chamber";break;
   case "return":require(!s.lid&&s.gate&&s.custody==="chamber","Retract display gate before returning carrier");s.custody="loadlock";break;
   case "select":require(terminal(s)&&!s.result,"Choose analytical case on returned wafer before calculation");s.which=p;break;
   case "calculate":require(s.custody==="chamber"&&!s.gate&&!s.lid&&!s.result,"Wafer on chuck, both display closures parked and no prior report required");
    s.result=M.simulate(cases[s.which]);require(s.result.sampleId===spec.id&&s.result.parentRevision===0&&s.result.revision===1&&M.countScallops(s.result)===s.result.scallopCount,"Source analytical report refused");s.flags=copy(flags);break;
   case "hold":s.held=true;break;
   case "release":require(s.held,"Dry display not held");s.held=false;break;
  }
  return freeze(s);
 }
 function replay(events){require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 128 events");let s=freeze(initial());for(let i=0;i<events.length;i++){require(events[i]?.seq===i+1,"Sequence mismatch");s=reduce(s,events[i]);require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Journal recovery reserve: return wafer and close display before further actions")}return s}
 function make(events=[]){const journal=freeze(copy(events));return freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state:replay(journal)})}
 function parse(raw){require(typeof raw==="string"&&raw.length<=12000000,"Invalid dry session size");const x=JSON.parse(raw);require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or source mismatch");const rebuilt=make(x.journal);require(eq(x,rebuilt),"Dry session replay mismatch; no partial import");return rebuilt}
 function append(env,type,payload=null){const validated=parse(JSON.stringify(env));return make([...validated.journal,{seq:validated.journal.length+1,type,payload}])}
 return freeze({make,parse,append,replay,cases});
}
