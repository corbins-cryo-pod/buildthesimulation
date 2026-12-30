// Exact original passive RC mathematical solver; canonical inputs only.
// Documentary original model and dry elected RC fixture pose, never actual hardware.
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x},req=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const SOURCE=freeze({"model":"4d8c4244b267c328d1b01bbd1280d88e89796103ed0512beb0d0c3cc3dd59c89","solver":"8eb7129878b837c96ed5bf616649346032943a2b210a2226619c5edfe38dc09c","archive":"29976a1ddf9ab740e8a5d95ed4f441ee0293601d9f455d3410cfc04a2a4ee4a5","descriptor":"8c5adc1313a375547bc9e22812e8776c486e2c4122c520d2a7ec8ac661931647","verification":"878873bda801328d690145b41fe4c61d75c051dcaa9290e9ff615ad1a6922756","benchmarks":"36aa5fff22cfe81785e543b9a42242bcf514bdb96666e6441f97b9607b2961f0","history":"991cfb642c56bb2e0417ec9277c19be2e4f9fa954c74fb035ab93f5d273b06c3","historyDecoded":"561171ae24294329170b50aaaa74c83361bfd7be28a3cef8d80cdd3f58539fbc"});
export const SCHEMA="bts.multiclamp.passive-input-journal.v1",ID="10-01.MULTICLAMP700B.DRY.PASSIVE.RC.CH1",JOURNAL_MAX=128,RAW_MAX=65536;
const DEFAULT=freeze({mode:"IC",sampleId:"PATCH1U-CH1",parentRevision:0,connected:true,rmMOhm:500,rsMOhm:10,cmPf:33,holding:0,step:20,durationMs:100,gain:1});
export const SETTINGS=freeze(["mode","rmMOhm","rsMOhm","cmPf","holding","step","durationMs","gain"]);
const RULES=freeze({rmMOhm:[10,1000],rsMOhm:[0,50],cmPf:[1,250],durationMs:[1,500]});
export const LOAD_PARTS=freeze(["PATCH1U_BATH","PATCH1U_CELL","PATCH1U_leg_BATH","PATCH1U_leg_CELL","PATCH1U_leg_PATCH","PATCH1U_module","PATCH1U_name","PATCH1U_PATCH"]);
function valueOK(s,k,v){if(k==="mode")return ["IC","VC"].includes(v);if(k==="gain")return [1,2,5,10].includes(v);const limit=s.mode==="IC"?200:100,r=RULES[k]??(["holding","step"].includes(k)?[-limit,limit]:null);return !!r&&typeof v==="number"&&Number.isFinite(v)&&v>=r[0]&&v<=r[1]&&(!Object.is(v,-0))}
function settingsOK(s){return !!s&&eq(Object.keys(s),Object.keys(DEFAULT))&&s.sampleId===DEFAULT.sampleId&&s.parentRevision===0&&typeof s.connected==="boolean"&&SETTINGS.every(k=>valueOK(s,k,s[k]))}
export const terminal=s=>!!s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=JOURNAL_MAX&&settingsOK(s.settings)&&(s.sweepRevision===null||Number.isSafeInteger(s.sweepRevision)&&s.sweepRevision>=1&&s.sweepRevision<=s.revision&&s.settings.connected);
function validRecord(M,s){const r=M.sweep(s),c=r.columns;
 const n=Math.round((M.pre+Math.round(s.durationMs/1000/M.dt)*M.dt)/M.dt)+Math.round(M.post/M.dt)+1;
 req(r.schema==="bts.multiclamp.passive-sweep.v1"&&r.deviceId==="10-01"&&r.sampleId===DEFAULT.sampleId&&r.contactId==="CH1-CELL"&&r.parentRevision===0&&r.revision===1&&eq(r.parameters,s)&&r.dtS===M.dt&&r.units.commandSI===(s.mode==="IC"?"A":"V"),"Original ideal RC identity differs");
 req(eq(Object.keys(c),["timeS","commandSI","membraneV","electrodeV","currentA","primaryOutputV","overrange"])&&Object.entries(c).every(([k,a])=>Array.isArray(a)&&a.length===n&&a.every(k==="overrange"?x=>typeof x==="boolean":Number.isFinite))&&c.timeS[0]===0&&r.summary.clippedSamples===c.overrange.filter(Boolean).length,"Original ideal sample topology differs");
 return freeze(r)
}
export function makeStation(M,archive,descriptor,verification,benchmarks){
 req(eq(M.defaults,DEFAULT)&&M.dt===.00001&&M.pre===.005&&M.post===.025&&M.rail===10&&descriptor.schema==="bts.station.xr.v1"&&descriptor.asset==="/equipment/10-01/multiclamp.glb"&&descriptor.unit==="m"&&descriptor.controls?.some(x=>x.mesh==="PATCH1U_load")&&descriptor.positioning.includes("0.018 m"),"Original source descriptor differs");
 const ids=["icTau","icTauV","icEquilibrium","icAccess","vcInitial","vcSteady","vcTau","capDouble","disconnected","rail"];
 req(Array.isArray(verification.rows)&&eq(verification.rows.map(x=>x.id),ids)&&verification.rows.every(x=>x.passed===true)&&Array.isArray(benchmarks.cases)&&eq(benchmarks.cases.map(x=>x.id),ids)&&benchmarks.cases.every((x,i)=>x.expected===verification.rows[i].expected&&x.unit===verification.rows[i].unit&&x.tol===verification.rows[i].tol),"Original ten archived fixtures differ");
 const a=validRecord(M,DEFAULT);
 req(archive.schema==="bts.analog-waveform.v1"&&archive.sampleId===DEFAULT.sampleId&&archive.revision===1&&archive.parentRevision===0&&archive.dtS===.001&&archive.channels?.length===1&&archive.channels[0].id==="CH1-CELL"&&archive.channels[0].unit==="V"&&archive.channels[0].samples.length===131&&archive.channels[0].samples.every(Number.isFinite)&&a.columns.timeS.length===13001&&a.summary.tauMs===16.5,"Original archived example identity differs");
 // Archive bytes are pinned independently from current runtime floating-point output.
 const archiveExact=eq(a.columns.primaryOutputV.filter((_,i)=>i%100===0),archive.channels[0].samples);
 const make=()=>freeze({schema:SCHEMA,id:ID,source:SOURCE,state:{revision:0,settings:{...DEFAULT},sweepRevision:null},journal:[]});
 function append(e,type,p=null){req(terminal(e.state)&&e.journal.length<JOURNAL_MAX,"Journal full or invalid checkpoint; explicit replacement available");
  let settings={...e.state.settings},sweepRevision=null;const revision=e.state.revision+1;let stored=p;
  if(type==="presence"){req(p===null,"One abstract model presence toggle");settings.connected=!settings.connected}
  else if(type==="set"){req(Array.isArray(p)&&p.length===2&&SETTINGS.includes(p[0])&&valueOK(settings,p[0],p[1]),"Unsupported mathematical value");req(settings[p[0]]!==p[1],"Setting unchanged");settings[p[0]]=p[1];if(p[0]==="mode"){settings.holding=0;settings.step=p[1]==="IC"?20:10}stored=[p[0],p[1]]}
  else if(type==="solve"){req(p===null&&settings.connected,"Abstract RC load absent; no current mathematical sweep");M.check(settings);validRecord(M,settings);sweepRevision=revision}
  else throw Error("Only the declared abstract RC review inputs are supported");
  const state={revision,settings,sweepRevision};req(terminal(state),"Invalid mathematical checkpoint");return freeze({...e,state,journal:[...e.journal,{seq:revision,type,p:stored}]})
 }
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Bounded canonical input required");const x=JSON.parse(raw);req(x&&x.schema===SCHEMA&&x.id===ID&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Unknown portable RC review");let e=make();for(const j of x.journal){req(j&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.p)}req(JSON.stringify(e)===raw,"Exact canonical input and source identity differ");return e}
 const memo=new WeakMap();
 function derive(e){if(memo.has(e))return memo.get(e);const s=e.state;let record=null,error=null;if(s.sweepRevision!==null){try{record=validRecord(M,s.settings)}catch(err){error=err.message}}
 const out=freeze({schema:"bts.multiclamp.runtime-passive-diagnostic.v1",source:SOURCE,reviewRevision:s.revision,sweepRequestRevision:s.sweepRevision,settings:{...s.settings},record,error,archiveDefaultRuntimeExact:archiveExact,flags:{actualInstrumentOperation:false,actualWiring:false,actualMeasurement:false,hardwareCalibration:false,physicalContact:false,actualBiologicalCell:false,compensationModeled:false,downstreamHandoff:false},note:"Current runtime original ideal passive RC calculation only. Input journal is canonical. Original reference archive retained separately; no new authoritative analog packet."});memo.set(e,out);return out}
 return Object.freeze({make,append,parse,derive,canAct(e,t,p=null){try{append(e,t,p);return true}catch{return false}},archiveExact})
}
