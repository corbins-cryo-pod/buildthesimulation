// Original archived chamber traces only; separate dry documentary door geometry.
export const SOURCE=Object.freeze({"model":"166c63c76cb30ad50b0b8ecc972a98ca0fb65bb70786d1afeb2e9f506d3ec52e","solver":"9873bffd05cf66f05e9edcabe97532ad042b465d97f5f7583fbc4e5c81070c85","tc":"cba70ce52eeb6e423d77f894dc9888321f97faf276870d6b3fcafa48f1ab1014","temperature":"8710e50b9c2a5ebfc025a520392151e1a09b1c3a8ab0583a23d9456a56bbf55b","archive":"d6a1731054fd2d857033bcd5c57fe7940f1c78c0908c0c9e584d363b38130c3e","sampleArchive":"6d0dcb27236f9ba7190126d658d13ec70d0f9b545e3c1035df29ab6ee4ccde72","verification":"4f8be06925827e2e8d48e674ea673ebd1843b5e2f6f170065177527dc65a1d16","notes":"84c1f4fd4300c6ced2bff87cd9914e43011fe85ae0bcbbe6d69a2cfc1f4c3323","traceEvidence":"d79531ec53e08ceb095663b6864ed571d162e1ffcacf33564eca4f9e48ab16fc","history":"91dc83ea7e85e0fc2445840c829a9b782f5ac855b5926e0a0d61dd283794ed31","historyDecoded":"777f14c952ad8e7c03ea59f495d011600eef3c8287005caf64a55508bae6c718"});
export const SCHEMA="bts.vios.documentary-archive-review.v1",JOURNAL_MAX=128,RAW_MAX=64000;
export const IDS=Object.freeze(["VIOS-A","VIOS-B"]),KINDS=Object.freeze(["tc","temperature"]);
export const FLAGS=Object.freeze({digitizedHistoricalChamberSignals:true,independentTraceClocks:true,authoredDryDoorDisplay:true,inferredEventEdges:true,virtualOccupancyOnly:true,actualEquipmentOperation:false,liveGasControl:false,culture:false,growth:false,sterility:false,specimenTemperature:false,measuredCurrentExperiment:false,calibration:false,physicalFit:false,crossStationTransfer:false});
const req=(v,m)=>{if(!v)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),clone=x=>JSON.parse(JSON.stringify(x));
export function deepFreeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(deepFreeze);Object.freeze(o)}return o}
const int=(v,min,max)=>Number.isSafeInteger(v)&&!Object.is(v,-0)&&v>=min&&v<=max;
const keys=(o,ks)=>!!o&&same(Object.keys(o),ks);
export const terminal=s=>!!s&&!s.outer&&!s.glass;
export const recoveryCost=s=>Number(s.outer)+Number(s.glass);
const IDs=s=>s.map(x=>x.sampleId);
const typedSamples=s=>s.map(x=>({sampleId:x.sampleId,shelf:x.shelf,enter_s:x.enter_s,leave_s:x.leave_s,parentRevision:0}));
export const defaultSamples=deepFreeze([{sampleId:IDS[0],shelf:1,enter_s:0,leave_s:600},{sampleId:IDS[1],shelf:3,enter_s:900,leave_s:1200}]);
export function validateSchedule(M,s,end){
 req(Array.isArray(s)&&s.length===2&&same(IDs(s),IDS),"The two original documentary identities are fixed");
 for(const x of s)req(keys(x,["sampleId","shelf","enter_s","leave_s"])&&int(x.shelf,1,3)&&int(x.enter_s,0,end)&&int(x.leave_s,0,end)&&x.enter_s<x.leave_s,"Choose a positive integer archived occupancy window and a source shelf");
 M.validateSamples(typedSamples(s),end);return s;
}
export function occupancy(s){
 req(s&&int(s.cursorS,0,1800),"Invalid archival cursor");
 return s.samples.map(x=>({sampleId:x.sampleId,shelf:x.shelf,present:x.enter_s<=s.cursorS&&s.cursorS<x.leave_s}));
}
export function verifyReference(M,refs){
 req(M.DEVICE==="07-02"&&M.VERSION==="1.0.0"&&M.SCHEMA==="bts.incubator.exposure.v1","Unexpected archived solver");
 const traces=Object.fromEntries(KINDS.map(k=>[k,M.replay(refs[k],k)]));
 req(traces.tc.readings.at(-1).time_s===1800&&traces.temperature.readings.at(-1).time_s===1800&&traces.tc.provenance.page===5&&traces.temperature.provenance.page===2&&traces.tc.readings.every(x=>x.temp_C===null)&&traces.temperature.readings.every(x=>x.co2_pct===null),"Independent archived trace identity differs");
 const archive=M.analyze(traces.tc,M.exampleSamples);
 req(same(archive,refs.archive)&&same(M.exampleSamples,typedSamples(defaultSamples)),"Exact archived analysis differs");
 req(same(refs.sampleArchive.map(x=>({sampleId:x.sampleId,shelf:x.shelf,enter_s:x.enter_s,leave_s:x.leave_s,parentRevision:x.parentRevision})),typedSamples(defaultSamples))&&refs.sampleArchive.every(x=>same(x.history,[])),"Original sample fixture differs");
 req(Array.isArray(refs.verification)&&same(refs.verification.map(x=>x?.test),["Geometry · closed cabinet width","Geometry · closed cabinet height","Geometry · closed cabinet depth","Geometry · clear chamber width","Geometry · largest width error across three 423 mm shelves","Analytic · mean of clipped linear ramp","Analytic · threshold crossing at 25 s","Interval · door overlap","Boundary · entry at closing edge","Analytic · first CO₂ exchange half-life","Control · two open half-lives","Control · glass remains closed","Interlock · disconnected supply rejected","Manufacturer plot · TC minimum","Manufacturer plot · TC minimum time","Manufacturer plot · centre temperature minimum","Register · sample A includes low CO₂","Register · sample B after recovery","Register · late sample below 4.5 vol %","Register · early sample inferred door overlap"])&&refs.verification.every(x=>x?.pass===true),"Exact pinned original verification reference differs");
 req(archive.samples[0].statistics.co2_pct.min===.71&&archive.samples[0].glassOpen_s===30&&archive.samples[1].statistics.co2_pct.min===5&&archive.samples[1].glassOpen_s===0&&archive.samples.every(x=>x.statistics.temp_C===null),"Original occupancy witness differs");
 req(Math.min(...traces.temperature.readings.map(x=>x.temp_C))===28.21&&traces.temperature.events[0].start_s===326&&traces.tc.events[0].start_s===255,"Original independent graph witness differs");
 return deepFreeze(traces);
}
export function makeStation(M,refs){
 const traces=verifyReference(M,refs),initial=()=>({kind:"tc",cursorS:0,samples:clone(defaultSamples),outer:false,glass:false,revision:0});
 const env=(journal,state)=>deepFreeze({schema:SCHEMA,station:"07-02",source:SOURCE,flags:FLAGS,journal,state}),make=()=>env([],initial());
 function advance(s,type,p,seq){
  let n;
  if(type==="trace"){req(terminal(s)&&KINDS.includes(p)&&p!==s.kind,"Choose another independent archived trace with dry doors closed");n={...s,kind:p,cursorS:0}}
  else if(type==="cursor"){req(int(p,0,1800)&&p!==s.cursorS,"Choose a distinct bounded archive second");n={...s,cursorS:p}}
  else if(type==="schedule"){req(terminal(s),"Close the separate dry demonstrator before editing occupancy");validateSchedule(M,p,1800);req(!same(p,s.samples),"Schedule unchanged");n={...s,samples:clone(p)}}
  else if(type==="outer"){req(p===null&&(!s.outer||!s.glass),"Close the virtual inner door first");n={...s,outer:!s.outer}}
  else if(type==="glass"){req(p===null&&s.outer,"The original inner door is accessible only with outer demonstrator open");n={...s,glass:!s.glass}}
  else throw Error("Unknown archived-review action");
  req(JOURNAL_MAX-seq>=recoveryCost(n),"Reserve enough events to close both dry doors");return {...n,revision:seq};
 }
 function replay(j){req(Array.isArray(j)&&j.length<=JOURNAL_MAX,"Invalid bounded input journal");let s=initial();for(let i=0;i<j.length;i++){const e=j[i];req(e&&same(e,{seq:i+1,type:e.type,p:e.p}),"Malformed journal row");s=advance(s,e.type,e.p,i+1)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Invalid bounded canonical text");const x=JSON.parse(raw);req(x&&Array.isArray(x.journal),"Missing input journal");const q=env(clone(x.journal),replay(x.journal));req(raw===JSON.stringify(q)&&same(x,q)&&raw.length+256*recoveryCost(q.state)<=RAW_MAX,"Exact input replay/source/identity/reserve differs");return q}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; close and explicitly start a new review");const next=advance(old.state,type,p,seq),row={seq,type,p:clone(p)},q=env([...old.journal,row],next);req(JSON.stringify(q).length+256*recoveryCost(q.state)<=RAW_MAX,"Record byte budget; terminal reserve violated");return q}
 function derive(e){const s=e.state,trace=traces[s.kind],analysis=M.analyze(trace,typedSamples(s.samples)),row=M.readingAt(trace.readings,s.cursorS);
  return deepFreeze({schema:"bts.vios.archived-review-diagnostic.v1",station:"07-02",reviewRevision:s.revision,kind:s.kind,cursorS:s.cursorS,independentClock:trace.provenance.label,reading:row,inferredGlassInterval:trace.events.some(x=>x.glass&&x.start_s<=s.cursorS&&s.cursorS<x.end_s),occupancy:occupancy(s),traceAnalysis:analysis,flags:FLAGS});}
 return Object.freeze({make,parse,append,derive,canAct:(e,type,p=null)=>{try{append(e,type,p);return true}catch{return false}}});
}
