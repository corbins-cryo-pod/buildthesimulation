// Frozen source-bound dry teaching witness, not a process controller.
export const STATION="04-01",SCHEMA="bts.plasmapro80.dry-current.v1",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 model:"09dd00a5ea0c64edaa1680fcd63120939ec03df8a8eafa65345cd8296e427321",
 modelSource:"96f41aa2fa93a5bdb26a3762d3c7255fad3aada044b2867035dbd3ca5553ee50",
 solver:"e186a9a6f0340932624331b1e846dd1b1beb9b8cb589404519ac1d08f14cccf8",
 result:"e10d9325a7a04b70eda75ca8830b072fedfadf7e661df8f3a347af024a1f7d74",
 verification:"9fca811139da641e8468510a3fe734d8740604559e0f8243c3e2e38fd6f60cd7",
 photo:"00e97d299d3caaaae69cc556474fcd46fe8584af6833265ae8aa86cc7801af07",
 installed:"f5d3803a3d65d47dd1fc641f9a97478e6b37a53fc41372a55d6af3cd040244c0",
 decoded:"3d4c33a0dbcf647cc49bbc97f874a6f59132b5714b6d00c32800c61b287ae4ee"
});
export const SPECIMEN=Object.freeze({sampleId:"SiN-coupon-001",physicalRevision:"r0",diameterM:.1,sourceReferenceDiameterM:.2,sourceIllustrativeThicknessM:.001,sourceNode:"wafer"});
export const FLAGS=Object.freeze({authoredDryTeaching:true,physicalMaterialRevisionChanged:false,physicalEtch:false,actualPlasma:false,liveHardwareControl:false,gasPowerPressureModeled:false,calibrated:false,processQualified:false,physicalCollisionQualified:false,physicalMeasurement:false,fullWaferResult:false,downstreamHandoff:false});
const clone=x=>JSON.parse(JSON.stringify(x)),req=(v,msg)=>{if(!v)throw Error(msg)},keys=(x,ks)=>!!x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===ks.length&&ks.every(k=>Object.hasOwn(x,k));
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
export const terminal=s=>s.custody==="tray"&&!s.hoistOpen&&!s.held;
export function recoveryPlan(s){const a=[];if(s.held)a.push(["release",null]);if(s.custody==="stage"){if(!s.hoistOpen)a.push(["hoist",["a","b"]]);a.push(["return",null]);a.push(["hoist",["a","b"]])}else if(s.hoistOpen)a.push(["hoist",["a","b"]]);return a}
export const recoveryCost=s=>recoveryPlan(s).length;
export function pairStep(prior,side,from,envelope,raw){
 req(["a","b"].includes(side)&&typeof from==="string"&&envelope&&typeof raw==="string","Invalid dry pairing input");
 if(!prior)return Object.freeze({pending:Object.freeze({side,from,envelope,raw}),complete:null});
 if(prior.envelope!==envelope||prior.raw!==raw)throw Error("Dry pairing canceled: current record changed");
 if(prior.side===side)return Object.freeze({pending:prior,complete:null});
 return Object.freeze({pending:null,complete:Object.freeze({payload:Object.freeze([prior.side,side]),from:prior.from+" + "+from})})
}
export const FIXED_RECEIPT=freeze({sampleId:SPECIMEN.sampleId,physicalRevision:"r0",sourceResultRevision:"r0-rie1",sourceOutputSHA256:SOURCE.result,sourceSolverSHA256:SOURCE.solver,kind:"pinned-synthetic-local-strip",grid:{nx:101,ny:51,widthUm:100,heightUm:50},physicalOutput:false});
export function makeStation(M,original){
 req(typeof M?.simulate==="function"&&M.example?.sampleId===SPECIMEN.sampleId&&M.example.waferMm===100&&M.example.parentRevision==="r0","Unexpected exact original source fixture");
 req(original?.sampleId===SPECIMEN.sampleId&&original.deviceId===STATION&&original.parentRevision==="r0"&&original.revision===FIXED_RECEIPT.sourceResultRevision&&original.kind==="simulated","Original result identity mismatch");
 // The runtime diagnostic is separately verified against the pinned original.
 // Never insert runtime-derived floating arrays or values into the journal.
 const actual=M.simulate(M.example);req(JSON.stringify(actual)===JSON.stringify(original),"Exact source runtime diagnostic differs from pinned local-strip output");
 req(actual.grid.nx===101&&actual.grid.ny===51&&actual.summary.centerDepthNm===50&&actual.summary.edgeDepthNm===0&&actual.summary.protectedMaskNm===112.5&&actual.summary.breakthrough===false,"Unexpected source diagnostic summary");
 const diagnostic=freeze(clone(actual));
 function initial(){return {specimen:clone(SPECIMEN),custody:"tray",hoistOpen:false,held:false,physicalMaterialRevision:"r0",receipt:null,flags:clone(FLAGS)}}
 function check(s){
  req(JSON.stringify(s.specimen)===JSON.stringify(SPECIMEN)&&s.physicalMaterialRevision==="r0","Specimen identity changed");
  req(["tray","stage"].includes(s.custody)&&typeof s.hoistOpen==="boolean"&&typeof s.held==="boolean","Invalid dry mechanical state");
  req(s.receipt===null||JSON.stringify(s.receipt)===JSON.stringify(FIXED_RECEIPT),"Invalid pinned receipt");
  req(JSON.stringify(s.flags)===JSON.stringify(FLAGS),"Physical qualification cannot be asserted");
 }
 function reduce(s,type,p){
  req(type==="hoist"?Array.isArray(p)&&p.length===2&&["a","b"].includes(p[0])&&["a","b"].includes(p[1])&&p[0]!==p[1]:p===null,"Two distinct abstract dry controls required for access motion; other payloads forbidden");req(!s.held||type==="release","Dry display held; release first");
  const n=clone(s);
  switch(type){
   case "hoist":n.hoistOpen=!n.hoistOpen;break;
   case "load":req(n.custody==="tray"&&n.hoistOpen,"Open dry access and use staging specimen first");n.custody="stage";break;
   case "return":req(n.custody==="stage"&&n.hoistOpen,"Open dry access before returning specimen");n.custody="tray";break;
   case "checkpoint":req(n.custody==="stage"&&!n.hoistOpen&&!n.receipt,"Closed dry chamber with one seated wafer and no prior receipt required");n.receipt=clone(FIXED_RECEIPT);break;
   case "hold":req(!n.held,"Already held");n.held=true;break;
   case "release":req(n.held,"No active dry hold");n.held=false;break;
   default:throw Error("Unknown dry action");
  }check(n);return n
 }
 function make(){const s=initial();check(s);return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[],state:s})}
 function append(e,type,p=null){
  req(e&&Array.isArray(e.journal),"Invalid journal");req(e.journal.length<JOURNAL_MAX,"Journal cap; export/start new after terminal recovery");
  const n=reduce(e.state,type,p),seq=e.journal.length+1;
  req(seq+recoveryCost(n)<=JOURNAL_MAX,"Ordered recovery reserve; return specimen and close dry access");
  return freeze({schema:SCHEMA,station:STATION,source:{...SOURCE},journal:[...e.journal,{seq,type,payload:clone(p)}],state:n});
 }
 function parse(raw){
  req(typeof raw==="string"&&raw.length<=1000000,"Invalid record size");
  let x;try{x=JSON.parse(raw)}catch{throw Error("Invalid saved record JSON")}
  req(keys(x,["schema","station","source","journal","state"])&&x.schema===SCHEMA&&x.station===STATION&&JSON.stringify(x.source)===JSON.stringify(SOURCE),"Source/station mismatch");
  req(Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Invalid journal size");let e=make();
  for(const j of x.journal){req(keys(j,["seq","type","payload"])&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.payload)}
  req(JSON.stringify(e)===JSON.stringify(x),"Saved state does not match exact canonical replay");return e
 }
 return Object.freeze({make,append,parse,diagnostic,sourceReceipt:FIXED_RECEIPT});
}
