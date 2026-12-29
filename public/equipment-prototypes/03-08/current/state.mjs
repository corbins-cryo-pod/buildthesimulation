// 03-08 PDS 2010 Labcoter 2. Dry authored geometry witness, never a coating process.
export const STATION="03-08",SCHEMA="bts.labcoter2.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"de0f2da10e15062fd5e8ca7f14ec7d96df51873e15ec18f2476261f5adffd3e4",
 witness:"103c2e0414e952b7c86639e2679b72bceec9a6d0534239ff7586ca6e47336853",
 installed:"bc7521397c344e2f05bf990d8a970b1cc11b3e312f4c96918de9e1a0210ad63a",
 decoded:"fc2e42f3925560989a039987925cc20ddfdc9c043ccc1247c70729f45ffb76a6"
});
const copy=v=>JSON.parse(JSON.stringify(v)),eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const require=(v,msg)=>{if(!v)throw Error(msg)};
export const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}return v};
const flags=freeze({authoredGeometryComparison:true,actualDeposition:false,materialRevisionChanged:false,physicalCoatingPrediction:false,measuredMetrology:false,calibrated:false,operationQualified:false,hardwareControl:false});
const actions=new Set(["cutaway","mount","retrieve","select","face","inspect","hold","release"]);
const choices=new Set(["masked","contact-mark"]);
export function recoveryCost(s){
 let n=s.held?1:0;
 if(s.custody==="holder"){if(!s.cutaway)n++;return n+2}
 return n+(s.cutaway?1:0);
}
export const terminal=s=>s.custody==="tray"&&!s.cutaway&&!s.held&&recoveryCost(s)===0;
export function makeStation(witness,inspect){
 require(typeof witness==="function"&&typeof inspect==="function"&&witness("masked").witnessId==="SCS-GEO-W01"&&witness("contact-mark").witnessId==="SCS-GEO-W02","Wrong maintained witness source");
 const specimen=which=>({id:witness(which).witnessId,materialRevision:0,width_mm:8,depth_mm:5,thickness_mm:.5,kind:"authored inert dry witness"});
 const initial=()=>({cutaway:false,custody:"tray",which:"masked",specimen:specimen("masked"),face:"TOP-EXPOSED",report:null,held:false});
 function reduce(old,event){
  const {type:t,payload:p}=event||{};
  require(Object.keys(event||{}).length===3&&Number.isInteger(event?.seq)&&actions.has(t),"Malformed event");
  require(t==="select"?choices.has(p):t==="face"?typeof p==="string":p===null,"Wrong event payload");
  const s=copy(old);
  require(!s.held||t==="release","Dry inspection held");
  switch(t){
   case "cutaway":s.cutaway=!s.cutaway;break;
   case "mount":require(s.cutaway&&s.custody==="tray","Show display-only sleeve cutaway before dry transfer");s.custody="holder";break;
   case "retrieve":require(s.cutaway&&s.custody==="holder","Open the visual cutaway before returning the dry witness");s.custody="tray";break;
   case "select":require(terminal(s),"Return witness to tray and close display sleeve before choosing alternate authored witness");s.which=p;s.specimen=specimen(p);s.face="TOP-EXPOSED";s.report=null;break;
   case "face":require(witness(s.which).faces.some(f=>f.id===p),"Unknown face ID");s.face=p;break;
   case "inspect":require(s.cutaway&&s.custody==="holder","Place inert witness on dry holder and expose display cutaway to read its tags");
    s.report={result:inspect(witness(s.which)),flags:copy(flags),sequence:event.seq,source:SOURCE.witness};break;
   case "hold":s.held=true;break;
   case "release":require(s.held,"Dry inspection is not held");s.held=false;break;
  }
  return freeze(s);
 }
 function replay(events){
  require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 128 events");
  let s=freeze(initial());
  for(let i=0;i<events.length;i++){require(events[i]?.seq===i+1,"Sequence mismatch");s=reduce(s,events[i]);require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Journal recovery reserve: return dry witness before further non-recovery actions")}
  return s;
 }
 function make(events=[]){const journal=freeze(copy(events)),state=replay(journal);return freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state})}
 function parse(raw){
  require(typeof raw==="string"&&raw.length<=12000000,"Invalid dry session size");
  const x=JSON.parse(raw);
  require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or source mismatch");
  const rebuilt=make(x.journal);
  require(eq(x,rebuilt),"Dry session replay mismatch; no partial import");
  return rebuilt;
 }
 function append(env,type,payload=null){const validated=parse(JSON.stringify(env));return make([...validated.journal,{seq:validated.journal.length+1,type,payload}])}
 return freeze({make,parse,append,replay});
}
