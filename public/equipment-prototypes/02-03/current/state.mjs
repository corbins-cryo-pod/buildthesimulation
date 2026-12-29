// Station 02-03. Deterministic teaching state. No exposure or material mutation.
export const STATION="02-03", SCHEMA="bts.mla150.current.v1", JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"57363bb6f0bbf568e562097d5c21489ffa6e20ed289972f981ac51b3d27594f4",
 solver:"ba9117971567e9ae9e3468c774607f7de27c5dcf7b04cf21dd952499e9edb7c9",
 installed:"7b7b2114a078e2a01bedd760674bd2427991bdef4ccfe23d45fbe838c649235b",
 decoded:"b6d1f0fb9f39c4ee5943a7c69a60003dacacd66ffaf5e7150a657640af04ec21"
});
const copy=v=>JSON.parse(JSON.stringify(v));
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}return v};
const fail=msg=>{throw new Error(msg)};
const require=(yes,msg)=>{if(!yes)fail(msg)};
const num=(n,min,max)=>typeof n==="number"&&Number.isFinite(n)&&n>=min&&n<=max;
const actions=new Set(["window","mount","aid","vacuum","register","set","calculate","retrieve","light","stop","reset"]);
const params=["dose_mJ_cm2","offset_um","overlay_um"];
const FLAGS=freeze({authoredPrediction:true,actualOpticalExposure:false,physicalMetrology:false,calibrated:false,operationQualified:false,materialRevisionChanged:false,developedResist:false});
// Minimum deterministic recovery path: reset virtual hold, open if needed,
// hold/remove the aid, release vacuum, retrieve the same coupon, close.
export function recoveryCost(s){
 let steps=s.stopped?1:0;
 if(s.custody==="rack")return steps+(s.window?1:0);
 steps+=s.window?0:1;
 if(s.aid)steps+=s.vacuum?1:2;
 if(s.vacuum||s.aid)steps++;
 return steps+2;
}
export const terminal=s=>recoveryCost(s)===0&&s.custody==="rack"&&!s.vacuum&&!s.aid&&!s.window&&!s.stopped;
export function makeStation(expose,example){
 require(typeof expose==="function"&&example?.sampleId==="MLA-COUPON-001","Wrong solver contract");
 const initial=()=>({window:false,custody:"rack",vacuum:false,aid:false,light:false,stopped:false,registered:null,job:copy(example),result:null});
 function reduce(old,event){
  require(event&&Object.keys(event).length===3&&Number.isInteger(event.seq)&&actions.has(event.type),"Malformed event");
  const s=copy(old), t=event.type, p=event.payload;
  require(t==="set"?p&&Object.keys(p).length===2&&params.includes(p.name):p===null,"Wrong event payload");
  require(!s.stopped||t==="reset","Teaching station held");
  switch(t){
   case "window":
    if(!s.window){s.window=true;s.registered=null;}
    else {require(s.custody!=="chuck"||s.vacuum&&!s.aid,"Clamp coupon and remove adjustment aid before closing");s.window=false;}
    break;
   case "mount": require(s.window&&s.custody==="rack"&&!s.vacuum,"Open loading window before moving coupon");s.custody="chuck";s.aid=true;break;
   case "aid": require(s.window&&s.custody==="chuck"&&s.aid&&s.vacuum,"Hold coupon with virtual vacuum before removing aid");s.aid=false;break;
   case "vacuum":
    require(s.window&&s.custody==="chuck","Vacuum teaching control requires loaded open stage");
    s.vacuum=!s.vacuum;s.registered=null;break;
   case "register":
    require(!s.window&&s.custody==="chuck"&&s.vacuum&&!s.aid,"Closed, held coupon required for virtual registration");
    s.registered={sampleId:s.job.sampleId,parentRevision:s.job.parentRevision,overlay_um:s.job.overlay_um,frame:"local nominal window; authored offset, not measured"};break;
   case "set":
    require(num(p.value,p.name==="dose_mJ_cm2"?0:-20,p.name==="dose_mJ_cm2"?500:20),"Parameter outside teaching solver domain");
    s.job[p.name]=p.value;
    if(p.name==="overlay_um")s.registered=null;
    s.result=null;break;
   case "calculate":
    require(s.registered&&s.custody==="chuck"&&s.vacuum&&!s.window&&!s.aid,"Register a held closed coupon first");
    s.result={prediction:expose(copy(s.job)),flags:copy(FLAGS),sequence:event.seq,source:SOURCE.solver};break;
   case "retrieve":
    require(s.window&&s.custody==="chuck"&&!s.vacuum&&!s.aid,"Open, release vacuum, remove aid before retrieving");
    s.custody="rack";s.registered=null;break;
   case "light":s.light=!s.light;break;
   case "stop":s.stopped=true;s.registered=null;break;
   case "reset":require(s.stopped,"Station is not held");s.stopped=false;break;
  }
  return freeze(s);
 }
 function replay(events){
  require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 128 events");
  let s=freeze(initial());
  for(let i=0;i<events.length;i++){require(events[i]?.seq===i+1,"Sequence mismatch");s=reduce(s,events[i]);require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Journal recovery reserve: recover coupon before further non-recovery actions");}
  return s;
 }
 function make(events=[]){
  const journal=freeze(copy(events)),state=replay(journal);
  return freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state});
 }
 function parse(raw){
  require(typeof raw==="string"&&raw.length<=12000000,"Invalid session size");
  const x=JSON.parse(raw);
  require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or source mismatch");
  const rebuilt=make(x.journal);
  require(eq(x,rebuilt),"Session replay mismatch; no partial import");
  return rebuilt;
 }
 function append(envelope,type,payload=null){
  const validated=parse(JSON.stringify(envelope));
  return make([...validated.journal,{seq:validated.journal.length+1,type,payload}]);
 }
 return freeze({make,parse,append,replay});
}
