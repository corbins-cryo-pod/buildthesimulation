// Source-bound dry handling and mathematical readout, no hardware command.
export const STATION="05-06",SCHEMA="bts.resmap178.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"62fdd2a025ab7caa61b8a399ed996f84580498e27082de9b9b0c34f97f9ad5c1",
 solver:"010b6cb694b64489909170a3f86a8aaf3fdfe183389ff93a99709a4891831e0b",
 references:"c25443bc8b1613beaf36cc4685daf0ed23fc9ca11b2466edb3db68d2885b8fbb",
 manifest:"21b5c15b8a1d72be5157519dd9187469ff42b9a161732cae2eb7f3aa4697c12a",
 film:"c6c5be176fad9bf6e528a34cb1a4f37aaa072f2973769684d57fbe03c4e6cb6b",
 voltage:"f46188f2287325282348df40502cf55104d92f0898f2ae0d50abb8f479f66d38",
 example:"0d57e7d586c1a2a2c3b04591620204dc9516bc9ce0f380a4d26ec20b857ad975",
 csv:"95481c9ec3ad9ae08fb6073350cca6a29990e0e29a8361048fee523a0bcdd16c",
 schema:"0dd5e895deff7da67c1fc6b2017265827d07163d388b1b6933698c1cf5576276",
 verification:"859f048aa10b971ac7d54263a2101f2e45278a98183a175e32e7667a933420d2",
 installed:"8e9aad79c7dad994e14a4ca08afe32ad9cc77886af3106712d20a2ac98c9279f",
 decoded:"3b26b16f714d4ced5913d9883500c253423d1e5feb41eb4c67c44adef51c3685"
});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=v=>JSON.parse(JSON.stringify(v)),require=(v,m)=>{if(!v)throw Error(m)};
export const freeze=v=>{if(v&&typeof v==="object"&&!Object.isFrozen(v)){Object.freeze(v);Object.values(v).forEach(freeze)}return v};
export const SITES=freeze([{xM:0,yM:0},{xM:.0405,yM:0},{xM:0,yM:.0405},{xM:-.0405,yM:0},{xM:.047,yM:0},{xM:.049,yM:0}]),
 ANGLES=freeze([0,Math.PI/2]),RECIPES=freeze(["spot","edge","ring"]),CURRENTS=freeze([.001,-.001,.002]),OFFSETS=freeze([.0005,0]),BOUNDARIES=freeze(["disk","infinite"]),REVERSALS=freeze([true,false]);
const flags=freeze({authoredAnalyticalModel:true,syntheticReportRevisionChanged:true,physicalMaterialRevisionChanged:false,measuredVoltage:false,measuredResistance:false,measuredCalibration:false,actualElectricalContact:false,actualCurrent:false,hardwareControl:false,processQualified:false,physicalCollisionQualified:false,patternedPVDConversion:false});
const actions=new Set(["lid","load","remove","move","angle","park","head","recipe","current","offset","reverse","boundary","run","scan","hold","release"]);
export const parked=s=>s.site.xM===0&&s.site.yM===0&&s.angleRad===0;
export function recoveryCost(s){
 let n=s.held?1:0;
 if(s.custody==="chuck")return n+(s.headDown?1:0)+(parked(s)?0:1)+(s.lidOpen?0:1)+2;
 return n+(s.lidOpen?1:0);
}
export const terminal=s=>s.custody==="tray"&&!s.lidOpen&&!s.headDown&&!s.held&&parked(s);
export function makeStation(M,fixture,example,input,exampleCSV){
 require(eq(M.film(),fixture)&&fixture.sampleId==="FILM-100R"&&fixture.revision===0,"Exact source film fixture refused");
 const ex=M.state();M.act(ex,"lid");const report=M.act(ex,"scan","edge");
 require(eq(report,example)&&M.sheetCSV(report)===exampleCSV,"Maintained reference map or CSV disagreement");
 const supplied=freeze(M.inferVoltageMap(input));require(supplied.sampleId===fixture.sampleId&&supplied.rows.length===7&&supplied.rows.every(v=>Math.abs(v.sheetOhmSq-100)<1e-9),"Exact source supplied voltage fixture refused");
 const spec=freeze(copy(fixture));
 const initial=()=>({specimen:spec,physicalMaterialRevision:0,custody:"tray",lidOpen:false,headDown:false,held:false,site:copy(SITES[0]),angleRad:0,recipe:"edge",currentA:.001,offsetV:.0005,reversePair:true,boundary:"disk",result:null,flags:null});
 function sourceState(s){return {...M.state(),film:s.custody==="chuck"?copy(s.specimen):null,lidOpen:s.lidOpen,headDown:s.headDown,site:copy(s.site),angleRad:s.angleRad,currentA:s.currentA,offsetV:s.offsetV,reversePair:s.reversePair,boundary:s.boundary}}
 const selected={move:SITES,angle:ANGLES,recipe:RECIPES,current:CURRENTS,offset:OFFSETS,reverse:REVERSALS,boundary:BOUNDARIES};
 function reduce(old,e){
  require(e&&Object.keys(e).length===3&&Number.isInteger(e.seq)&&actions.has(e.type),"Malformed event");const t=e.type,p=e.payload,s=copy(old);
  require(selected[t]?Number.isInteger(p)&&p>=0&&p<selected[t].length:p===null,"Wrong event payload");
  require(!s.held||t==="release","Dry display held");
  const q=sourceState(s),loaded=()=>s.custody==="chuck";
  const adjustable=()=>require(!s.headDown&&!s.result,"Raise probe; analytical settings are frozen once the report is recorded");
  switch(t){
   case "lid":require(!s.headDown&&parked(s),"Raise probe and park source stage before changing dry shield");M.act(q,"lid");s.lidOpen=q.lidOpen;break;
   case "load":require(s.custody==="tray"&&s.lidOpen&&!s.headDown&&parked(s),"Open shield and retract/park before placing film");M.act(q,"load",spec);s.custody="chuck";break;
   case "remove":require(loaded()&&s.lidOpen&&!s.headDown&&parked(s),"Open shield and retract/park before returning film");M.act(q,"load",null);s.custody="tray";break;
   case "move":case "angle":
    adjustable();require(loaded()&&!s.lidOpen,"Closed dry shield and loaded film required for teaching stage motion");
    M.act(q,t,selected[t][p]);s.site=q.site;s.angleRad=q.angleRad;break;
   case "park":require(loaded()&&!s.headDown&&!s.lidOpen&&!parked(s),"Raise probe and close display shield before parking stage");M.act(q,"move",SITES[0]);M.act(q,"angle",0);s.site=q.site;s.angleRad=q.angleRad;break;
   case "head":
    require(loaded()&&!s.lidOpen,"Close shield on loaded film before changing probe display");
    if(!s.headDown){require(!s.result&&s.recipe==="spot","Manual seating is for a new spot report; scan starts raised");M.geometry(spec.diameterM,s.site,s.angleRad,s.boundary)}
    M.act(q,"head");s.headDown=q.headDown;break;
   case "recipe":case "current":case "offset":case "reverse":case "boundary":
    adjustable();const field={current:"currentA",offset:"offsetV",reverse:"reversePair",boundary:"boundary"}[t];
    if(field){M.act(q,field,selected[t][p]);s[field]=q[field]}else s.recipe=selected[t][p];break;
   case "run":case "scan":
    require(!s.result,"One analytical report per journal; export and deliberately replace a terminal session to start anew");
    require(t==="run"?s.recipe==="spot":s.recipe!=="spot","Select matching authored spot/scan plan");
    s.result=M.act(q,t,t==="scan"?s.recipe:"spot");s.site=q.site;s.flags=copy(flags);
    require(s.result.sampleId===spec.sampleId&&s.result.parentRevision===0&&s.result.revision===1&&s.result.provenance.kind==="simulated","Original analytical result refused");break;
   case "hold":s.held=true;break;
   case "release":require(s.held,"Display not held");s.held=false;break;
  }
  return freeze(s)
 }
 function replay(events){require(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit 128 events");let s=freeze(initial());for(let i=0;i<events.length;i++){require(events[i]?.seq===i+1,"Sequence mismatch");s=reduce(s,events[i]);require(i+1+recoveryCost(s)<=JOURNAL_MAX,"Journal recovery reserve: return film and park all dry display motions")}return s}
 function make(events=[]){const journal=freeze(copy(events));return freeze({schema:SCHEMA,deviceId:STATION,source:copy(SOURCE),journal,state:replay(journal)})}
 function parse(raw){require(typeof raw==="string"&&raw.length<=12000000,"Invalid dry session size");const x=JSON.parse(raw);require(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or source mismatch");const rebuilt=make(x.journal);require(eq(x,rebuilt),"Dry session replay mismatch; no partial import");return rebuilt}
 function append(env,t,p=null){const validated=parse(JSON.stringify(env));return make([...validated.journal,{seq:validated.journal.length+1,type:t,payload:p}])}
 return freeze({make,parse,append,replay,supplied});
}
