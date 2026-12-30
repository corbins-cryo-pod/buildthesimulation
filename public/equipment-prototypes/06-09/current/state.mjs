// Independent dry geometry only. Original NE-1000 remains inert; input journal is not control software.
export const SCHEMA="bts.ne1000.documentary-dry-geometry.v1",JOURNAL_MAX=96,RAW_MAX=48000,MARKS=Object.freeze(["A","B","C"]);
export const FIXTURE="BTS-DRY-GEOMETRIC-CYLINDER-01",DISPLAY_SCALE=4;
export const SOURCE=Object.freeze({"model":"b6ce8674090a01942db80e9148f65ef4b0ef9dec1e52627c43cadd1b9e2d54d8","card":"37eaa3b08ff8afc7c633574672c2ff26da87c5c20f0911e4fb457d6b5132e2ef","archive":"c771c1800afac74002d3fa9384e016663557edbf82de05a25939e50674aa2715","binding":"f342f068e868ee244e8e846e5108ab200b63b558b1cdaa76aa200fd5b0cf91ea","authoring":"dae872fd5f091e4aa9f776d1af9d4c66745969743939f0867b11699ee98062ef","render":"65a2f6ec56a39661ae29eadbcc273c3c06462700ff89632a236ebad04b501ce8","historical":"b3ee1928814f6af7bc15ab44e7998b591d2560b3ceb6717e7fcfa5c25659724c","historicalDecoded":"655e29d0a36ebc2ba9ab8ebc257b5faa06bb55798f25bb2d6b6c952b1bfbf163"});
export const FLAGS=Object.freeze({documentaryChassis:true,originalCardImmutable:true,idealGeometryOnly:true,authoredDrySolid:true,actualPumpOperation:false,actualFluid:false,delivery:false,calibration:false,medical:false,realPressure:false,realFlow:false,deviceCompatibility:false,physicalContact:false,qualified:false,crossStation:false});
const req=(v,m)=>{if(!v)throw Error(m)},same=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o));
function freeze(o){if(o&&typeof o==="object"&&!Object.isFrozen(o)){Object.values(o).forEach(freeze);Object.freeze(o)}return o}
const uint=(x,min,max)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=min&&x<=max;
export const DEFAULTS=Object.freeze({boreUm:12000,lengthUm:40000}),FIELDS=Object.freeze(["boreUm","lengthUm"]);
export const terminal=s=>!!s&&(s.travelUm===0||s.travelUm===s.lengthUm);
export const recoveryCost=s=>terminal(s)?0:1;
// π times an exact coefficient in mm³; no floating accumulation.
const denominator=4000000000n;
export function geometry(s){
 req(s&&uint(s.boreUm,6000,16000)&&uint(s.lengthUm,20000,50000)&&uint(s.travelUm,0,s.lengthUm),"Invalid authored dry cylinder dimensions");
 const d=BigInt(s.boreUm),l=BigInt(s.lengthUm),t=BigInt(s.travelUm),total=d*d*l,swept=d*d*t,remaining=total-swept;
 const row=n=>({numerator:n.toString(),denominator:denominator.toString(),mm3:Number(n)*Math.PI/Number(denominator)});
 return freeze({schema:"bts.dry-cylinder-geometry.v1",fixtureId:FIXTURE,revision:s.revision,boreUm:s.boreUm,lengthUm:s.lengthUm,travelUm:s.travelUm,remainingUm:s.lengthUm-s.travelUm,coefficient:"π × numerator / denominator, mm³",initial:row(total),swept:row(swept),remaining:row(remaining),last:s.last?copy(s.last):null,exhausted:t===l,flags:FLAGS});
}
export function verifyReference(M,{archive,binding}){
 req(M.card.sampleId==="GENERIC-DIMENSION-CARD-01"&&M.card.revision===1&&same(M.card.openingMm,[28,17])&&same(M.card.sectionsMm,{A:[24,15],B:[28,17],C:[29,16]}),"Original immutable card identity differs");
 const a=M.compare(M.act(M.station(),"read","A")),b=M.compare(M.act(M.station(),"read","B")),c=M.compare(M.act(M.station(),"read","C"));
 req(same(a,archive)&&same(a.clearancePerSideMm,[2,1])&&a.status==="clear"&&same(b.clearancePerSideMm,[0,0])&&b.status==="boundary"&&same(c.clearancePerSideMm,[-.5,.5])&&c.status==="interference","Original fixed card output differs");
 const ids=["CHASSIS_SKIN_DATUM:x","CHASSIS_SKIN_DATUM:z","CHASSIS_SKIN_DATUM:y","RUBBER_FEET_DATUM:y","NE1000_DORMANT_CHASSIS:y","DIMENSION_SCREEN:x"],expected=[222.25,145.796,73.152,7.366,80.518,143];
 req(binding.equipmentId==="06-09"&&binding.units==="m"&&same(binding.budget,{byteLength:136440,nodes:23,triangles:2074})&&same(binding.actions.map(x=>x.node+":"+x.action+":"+x.value),["READ_A:read:A","READ_B:read:B","READ_C:read:C"])&&Array.isArray(binding.verification)&&binding.verification.length===6&&binding.verification.every((x,i)=>x.node+":"+x.axis===ids[i]&&x.expectedMm===expected[i]&&x.toleranceMm===.05&&Math.abs(x.actualMm-x.expectedMm)<=x.toleranceMm),"Exact original dormant source controls/dimensions differ");
 return true;
}
export function makeStation(M,refs){
 verifyReference(M,refs);
 const initial=()=>({fixtureId:FIXTURE,mark:"A",boreUm:DEFAULTS.boreUm,lengthUm:DEFAULTS.lengthUm,travelUm:0,revision:0,last:null});
 const env=(journal,state)=>freeze({schema:SCHEMA,station:"06-09",source:SOURCE,flags:FLAGS,journal,state}),make=()=>env([],initial());
 function advance(s,type,p,seq){
  let n;
  if(type==="read"){req(MARKS.includes(p)&&p!==s.mark,"Select a different original card mark");M.compare(M.act(M.station(),"read",p));n={...s,mark:p}}
  else if(type==="shape"){req(s.travelUm===0&&p&&Object.keys(p).join()==="boreUm,lengthUm"&&uint(p.boreUm,6000,16000)&&uint(p.lengthUm,20000,50000)&&!same(p,{boreUm:s.boreUm,lengthUm:s.lengthUm}),"Choose bounded integer teaching dimensions before any sweep");n={...s,boreUm:p.boreUm,lengthUm:p.lengthUm,revision:s.revision+1,last:null}}
  else if(type==="advance"){
   req(p&&Object.keys(p).join()==="requestedUm"&&uint(p.requestedUm,1,50000)&&s.travelUm<s.lengthUm,"No positive remaining geometric travel");
   const applied=Math.min(p.requestedUm,s.lengthUm-s.travelUm);n={...s,travelUm:s.travelUm+applied,revision:s.revision+1,last:{requestedUm:p.requestedUm,appliedUm:applied,limited:applied<p.requestedUm}};
  }else throw Error("Unknown detached dry geometry event");
  geometry(n);req(JOURNAL_MAX-seq>=recoveryCost(n),"Reserve one event to complete this dry geometry witness");return n;
 }
 function replay(j){req(Array.isArray(j)&&j.length<=JOURNAL_MAX,"Invalid bounded original-input journal");let s=initial();for(let i=0;i<j.length;i++){const e=j[i];req(e&&same(e,{seq:i+1,type:e.type,p:e.p}),"Invalid journal row");s=advance(s,e.type,e.p,i+1)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Invalid bounded canonical text");const e=JSON.parse(raw),q=env(copy(e.journal),replay(e.journal));req(raw===JSON.stringify(q)&&same(e,q)&&raw.length+256*recoveryCost(q.state)<=RAW_MAX,"Exact original-input replay, source or reserve differs");return q}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; export and explicitly start new geometry witness");const row={seq,type,p:copy(p)},n=env([...old.journal,row],advance(old.state,type,row.p,seq));req(JSON.stringify(n).length+256*recoveryCost(n.state)<=RAW_MAX,"Record byte budget; terminal reserve violated");return n}
 return Object.freeze({make,parse,append,card:e=>freeze(M.compare(M.act(M.station(),"read",e.state.mark))),geometry:e=>geometry(e.state),canAct:(e,type,p=null)=>{try{append(e,type,p);return true}catch{return false}}});
}
