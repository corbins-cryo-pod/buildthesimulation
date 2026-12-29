// Calibrated-domain teaching comparison only; no physical deposition or recipe.
export const SCHEMA="bts.pvd75.current.v1",STATION="03-03",JOURNAL_MAX=128;
export const SOURCE=Object.freeze({
 geometry:"18e2d5843b0a6f6ffe18f42ea97c5af6d28d62061d20cfd68bf94a704b9997c5",
 gltf:"ecf161c91f8667fc2ddd29d7b48ff08a3cdec87ed9a01f9292619a7ad41b4c0f",
 map:"23bd5afa7c1eb995f574fac7831126230a302d7e157456d2b68c47881d5ed882",
 solver:"e4c3671ee8ed1c28b9ef6bb079ec8d6431265c356485ba6abc9d371c3d95658f",
 installed:"1f3a91b67f855879545a26933d79898dac21c45297203f2fcaa1336eb6aa6745"
});
const clone=v=>JSON.parse(JSON.stringify(v));const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const check=(condition,msg)=>{if(!condition)throw Error(msg)};
export function freeze(x){if(x&&typeof x==="object"&&!Object.isFrozen(x)){Object.freeze(x);Object.values(x).forEach(freeze);}return x;}
const FLAGS=freeze({authoredPrediction:true,measuredCalibration:false,physicalDeposition:false,operationQualified:false,materialRevisionChanged:false,physicalInterlocksVerified:false,stressEstimated:false,stepCoverageEstimated:false});
const TYPES=new Set(["door","transfer","rotate","shutter","map","compare","stop","recover"]);
export const terminal=s=>s.custody==="rack"&&!s.door&&!s.shutter&&!s.held;
export const recoveryCost=s=>terminal(s)?0:1;
export function makeStation(solver,map){
 check(typeof solver?.calculate==="function"&&typeof solver.defaultRecipe==="function"&&eq(map,solver.exampleCalibration()),"Wrong frozen synthetic map");
 const cal=freeze(clone(map)),recipe=freeze(solver.defaultRecipe());
 const initial=()=>({bodyId:recipe.sampleId,custody:"rack",materialRevision:0,door:false,shutter:false,angle:0,held:false,map:"synthetic",result:null});
 function predict(angle,hasMap=true){
  const a=solver.calculate(hasMap?cal:null,{...recipe,angle_deg:angle});
  const b=solver.calculate(cal,{...recipe,angle_deg:angle,duration_s:2*recipe.duration_s});
  return {a,b};
 }
 function reduce(old,event){
  check(event&&Object.keys(event).length===3&&Number.isInteger(event.seq)&&TYPES.has(event.type),"Malformed event");
  const t=event.type,p=event.payload,s=clone(old);
  check(t==="rotate"?[0,90,180,270].includes(p):t==="map"?["synthetic","missing"].includes(p):p===null,"Unexpected event payload");
  check(!s.held||t==="recover","Teaching station held; recover coupon first");
  switch(t){
   case "door":
    check(!s.shutter,"Park inspection shutter before moving door");s.door=!s.door;break;
   case "transfer":
    check(s.door&&!s.shutter,"Open door, park shutter");s.custody=s.custody==="rack"?"stage":"rack";break;
   case "rotate":
    check(s.custody==="stage"&&s.door&&!s.shutter,"Dry rotation requires open, loaded stage");s.angle=p;s.result=null;break;
   case "shutter":
    check(s.door&&s.custody==="rack","Dry shutter inspection requires empty, open chamber");s.shutter=!s.shutter;break;
   case "map":
    check(terminal(s),"Park fixture before selecting witness data");s.map=p;s.result=null;break;
   case "compare":{
    check(!s.door&&!s.shutter&&s.custody==="stage","Close occupied chamber for calculation-only comparison");
    const {a,b}=predict(s.angle,s.map==="synthetic");
    const summary=r=>({center_nm:r.center_nm,mean_nm:r.mean_nm,min_nm:r.min_nm,max_nm:r.max_nm,nonuniformity_pct:r.nonuniformity_pct,planarCoverage:r.coverage_fraction,stress:r.stress});
    s.result={bodyId:s.bodyId,source:SOURCE.solver,map:cal.id,angle:s.angle,sequence:event.seq,short:summary(a),long:summary(b),centerRatio:b.center_nm/a.center_nm,flags:clone(FLAGS)};
    break;
   }
   case "stop":s.held=true;break;
   case "recover":
    check(!terminal(s),"Station already parked");
    // Atomic virtual recovery, not instructions for actual hardware.
    s.shutter=false;s.door=false;s.custody="rack";s.held=false;break;
  }
  return freeze(s);
 }
 function replay(events){
  check(Array.isArray(events)&&events.length<=JOURNAL_MAX,"Journal limit");
  let state=freeze(initial());
  for(let i=0;i<events.length;i++){
   check(events[i]?.seq===i+1,"Sequence mismatch");state=reduce(state,events[i]);
   check(i+1+recoveryCost(state)<=JOURNAL_MAX,"Recovery event reserved; park fixture first");
  }return state;
 }
 function make(events=[]){const journal=freeze(clone(events));return freeze({schema:SCHEMA,deviceId:STATION,source:clone(SOURCE),journal,state:replay(journal)});}
 function parse(raw){
  check(typeof raw==="string"&&raw.length<=2_000_000,"Invalid session size");
  const x=JSON.parse(raw);
  check(x?.schema===SCHEMA&&x.deviceId===STATION&&eq(x.source,SOURCE),"Station or frozen source mismatch");
  const rebuilt=make(x.journal);check(eq(x,rebuilt),"Session replay mismatch");return rebuilt;
 }
 function append(current,type,payload=null){
  const valid=parse(JSON.stringify(current));
  return make([...valid.journal,{seq:valid.journal.length+1,type,payload}]);
 }
 return freeze({make,parse,append,replay,predict});
}
