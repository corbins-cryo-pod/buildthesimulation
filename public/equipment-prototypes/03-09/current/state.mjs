// Source-bound dry clearance + independent authored arithmetic-only film.
// No measured material response or furnace thermal prediction.
export const SCHEMA="bts.mini-mite.dry-teaching.v1",JOURNAL_MAX=96;
export const SOURCE=Object.freeze({model:"cf90bbdd2ae7be0ddb019724647aa11921ed076e6f088b2ef2fd6bcccf7a3575",fit:"122ab85a6c07e1f38b506439c15cc0f6b9a25d9bce01bdc35ec9c347bcdd0c91",archive:"084ff14b10656b4d7a44071bc1265d376cff979906add93640156b9b0f7be5e0",plan:"facc8471aafdb48abff6bdb6f900272fcbd6ff1552065ea8396878c89b7e76c8",verification:"c95e5a46c194fe045d5e9afc68d7325349a2480897563092e516d654c79d39f4",binding:"9dd7f9a6e74f56571c0187b2c0ca2aad37411804c8b62631ada919d32f0c4e48",references:"09de5fade5d54d66d8365de25570b3b1d7ec5bad911fdf3418aade3a1784bcfb",historical:"326c78c8bbbf4cc058091d9f6fe7b2048ae51bede65525263b09409a24e43bd5",historicalDecoded:"ec77826dbfc71a79f48fa996aba256f5a520d7d24b6744459d3a72d8ea14f6fc"});
export const FLAGS=Object.freeze({documentaryCabinet:true,configurationConfirmed:false,originalNonOEMGauge:true,physicalFit:false,mechanicalClearance:false,realThermalHistory:false,measuredThickness:false,materialKinetics:false,calibrated:false,physicalProcess:false,qualified:false,crossStation:false,syntheticFilmIndependent:true});
export const CARRIERS=Object.freeze(["small","touch","large"]),FILM="BTS-hypothetical-film-01",FIELDS=Object.freeze(["riseMs","holdMs","fallMs","stimulusMilliC","initialNm","initialProxyPpm","assumedFullShrinkPpm"]);
export const terminal=s=>!!s&&s.custody==="parked";
const req=(v,m)=>{if(!v)throw Error(m)},exact=(a,b)=>JSON.stringify(a)===JSON.stringify(b),copy=o=>JSON.parse(JSON.stringify(o)),freeze=o=>{if(o&&typeof o==="object"&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o)}return o},int=(x,min,max)=>Number.isSafeInteger(x)&&!Object.is(x,-0)&&x>=min&&x<=max;
export const initialFilm=()=>({riseMs:2000,holdMs:2000,fallMs:2000,stimulusMilliC:2000,initialNm:50000,initialProxyPpm:0,assumedFullShrinkPpm:250000});
export function validateFilm(c){req(c&&Object.keys(c).join()===FIELDS.join()&&["riseMs","holdMs","fallMs"].every(k=>int(c[k],0,60000))&&int(c.stimulusMilliC,0,10000)&&int(c.initialNm,1000,100000)&&int(c.initialProxyPpm,0,1000000)&&int(c.assumedFullShrinkPpm,0,500000),"Use integer bounded teaching inputs, not a machine program");return c}
// A hypothetical temperature difference; no absolute setpoint or chamber model.
// Exact trapezoid integral. m°C·ms × 2 stays integer; proxy coefficient is
// arbitrary teaching arithmetic, not measured cure kinetics (no Arrhenius law).
export function thermal(c){
 validateFilm(c);const d=c.stimulusMilliC,t=c.riseMs+c.holdMs+c.fallMs,dose2=d*(c.riseMs+2*c.holdMs+c.fallMs);
 const added=Math.min(1000000-c.initialProxyPpm,Math.floor(dose2/40));
 const loss=Number(BigInt(c.initialNm)*BigInt(c.assumedFullShrinkPpm)*BigInt(added)/1000000000000n);
 const trace=t===0?[{ms:0,milliC:0}]:[{ms:0,milliC:0},{ms:c.riseMs,milliC:d},{ms:c.riseMs+c.holdMs,milliC:d},{ms:t,milliC:0}];
 return freeze({schema:"bts.furnace.hypothetical-film-report.v1",filmId:FILM,kind:"authored arithmetic only",durationMs:t,trace,doseTwiceMilliCMs:dose2,doseCSeconds:dose2/2000000,initialProxyPpm:c.initialProxyPpm,proxyAddedPpm:added,finalProxyPpm:c.initialProxyPpm+added,initialNm:c.initialNm,assumedFullShrinkPpm:c.assumedFullShrinkPpm,assumedLossNm:loss,hypotheticalFinalNm:c.initialNm-loss,independentMeasuredThicknessNm:null,measurementComparison:null,qualified:false,physicalProcess:false});
}
export function verifyReference(M,a){
 const outcomes=["clear","touch","blocked"],gaps=[1.5660188679433968,0,-.6619037896905997];
 CARRIERS.forEach((k,i)=>{const r=M.check(k);req(r.outcome===outcomes[i]&&Math.abs(r.radialGapMm-gaps[i])<1e-8,"Original gauge arithmetic differs")});
 const m=M.createStation(),v=m.dispatch("check"),r=M.exportFile(v);req(a&&Object.keys(a).join()===Object.keys(r).join()&&Object.keys(a.result).join()===Object.keys(r.result).join(),"Original small-fit archive structure differs");for(const k of Object.keys(r))if(k!=="result")req(exact(r[k],a[k]),"Original archive identity differs");for(const k of Object.keys(r.result))req(["radialGapMm","diagonalMm"].includes(k)?Math.abs(r.result[k]-a.result[k])<=1e-8:exact(r.result[k],a.result[k]),"Original archive arithmetic/identity differs");req(M.poses(v)[0].positionM[2]===.088,"Original positive-clearance marker differs");
 return true
}
export function makeStation(M,archive){
 verifyReference(M,archive);
 const initial=()=>({selected:"small",custody:"parked",cutaway:false,checkedCarrier:null,inspectionRevision:0,filmConfig:initialFilm(),filmRevision:0,replayRevision:0,replayedFilmRevision:null});
 const env=(journal,state)=>freeze({schema:SCHEMA,station:"03-09",source:SOURCE,flags:FLAGS,journal,state}),make=()=>env([],initial());
 function advance(s,type,p,seq){
  req(type==="return"||terminal(s)||type==="cutaway"&&seq<JOURNAL_MAX,"Return the active dry carrier before another operation");
  if(type==="cutaway"){req(p===null,"Cutaway has no extra input");return {...s,cutaway:!s.cutaway}}
  if(type==="select"){req(CARRIERS.includes(p)&&p!==s.selected,"Select a different named carrier");return {...s,selected:p,checkedCarrier:null}}
  if(type==="check"){req(p===null&&terminal(s)&&seq<JOURNAL_MAX,"Reserve one event for dry carrier return");M.check(s.selected);return {...s,custody:"inspection-marker",checkedCarrier:s.selected,inspectionRevision:s.inspectionRevision+1}}
  if(type==="return"){req(p===null&&!terminal(s),"No active dry carrier to return");return {...s,custody:"parked"}}
  if(type==="edit-film"){const c=validateFilm(p);req(!exact(c,s.filmConfig),"No teaching input change");return {...s,filmConfig:copy(c),filmRevision:s.filmRevision+1,replayedFilmRevision:null}}
  if(type==="replay-film"){req(p===null,"Replay has no extra input");thermal(s.filmConfig);return {...s,replayRevision:s.replayRevision+1,replayedFilmRevision:s.filmRevision}}
  throw Error("Unknown dry event")
 }
 function replay(j){req(Array.isArray(j)&&j.length<=JOURNAL_MAX,"Invalid bounded journal");let s=initial();for(let i=0;i<j.length;i++){const e=j[i];req(e&&exact(e,{seq:i+1,type:e.type,p:e.p}),"Invalid journal row");s=advance(s,e.type,e.p,i+1)}return s}
 function parse(raw){req(typeof raw==="string"&&raw.length<=300000,"Invalid record text");const e=JSON.parse(raw),s=replay(e.journal),q=env(copy(e.journal),s);req(raw===JSON.stringify(q)&&exact(e,q),"Canonical replay bytes or provenance differs");return q}
 function append(e,type,p=null){const old=parse(JSON.stringify(e)),seq=old.journal.length+1;req(seq<=JOURNAL_MAX,"Journal full; export before explicit new record");return env([...old.journal,{seq,type,p:copy(p)}],advance(old.state,type,p,seq))}
 function fit(s){if(s.checkedCarrier===null)return null;return freeze(M.exportFile({result:M.check(s.checkedCarrier),revision:s.inspectionRevision}))}
 function film(s){if(s.replayedFilmRevision!==s.filmRevision)return null;return freeze({...thermal(s.filmConfig),configRevision:s.filmRevision,replayRevision:s.replayRevision})}
 function poses(s){const r=s.custody==="inspection-marker"?M.check(s.selected):null;return M.poses({selected:s.selected,result:r})}
 return Object.freeze({make,parse,append,fit,film,poses,reference: true})
}
