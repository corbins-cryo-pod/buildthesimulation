// Exact original self-contained numerical source; durable inputs only.
// Authored single-channel synthetic acquisition, not instrument firmware or measurement.
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x},req=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const SOURCE=freeze({"model":"27bd6aa5ec89a577b4e4f9ed57d1ce85f5f405f033ae900b7130936995a95877","solver":"b4041a4c96314cbd153846c75cc26f4eef76e4551ef4f0ed653bd14db5ab3816","archive":"c17b6dea7f06f241697fa78e07e226bf926c0e9c549b6acdbdf3831457ae52c3","descriptor":"84761ffccbb9fdf7eaf0fbc7d76535916afe31500fc3a44dffcb4485cecb8465","verification":"5c1dac842d4241df7a82a010caac7c1aa3b7c45760002b33d8c34d509d31c9b6","history":"52135fd25a4bc996929295bd516244a50c691596aaee5d6212a2cb54dc09dfcb","historyDecoded":"239284a2d01bd9fd69718b71ce978663ba0874f97f24e32ee655ce841732dec0"});
export const SCHEMA="bts.mso64b.synthetic-input-journal.v1",ID="09-04.MSO64B.CLOSED.IDEAL.CH1",JOURNAL_MAX=128,RAW_MAX=65536;
export const SOURCES=freeze(["comp","sine","rc"]),PROBE=freeze(["Probe_CH1_TekVPI","Probe_CH1_lead","Probe_CH1_barrel","Probe_CH1_tip"]);
export const DIALS=freeze({vertical:"Vertical_scale",timebase:"Timebase_scale",threshold:"Trigger_level"});
export const KNOBS=freeze(["vertical","timebase","threshold"]);
const DEFAULT=freeze({source:"comp",sinePeakV:1,connected:true,rate:1e6,secDiv:.0005,voltsDiv:.5,centerV:1.25,level:1,edge:"rising",coupling:"DC",factor:10});
const RULES=freeze({source:{values:SOURCES},sinePeakV:{min:.000001,max:10},rate:{min:10,max:2e6},secDiv:{min:.00001,max:10},voltsDiv:{min:.000001,max:10},centerV:{min:-100,max:100},level:{min:-100,max:100},edge:{values:["rising","falling"]},coupling:{values:["AC","DC"]},factor:{values:[1,10]}});
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const samplesFor=s=>Math.round(s.secDiv*10*s.rate)+1;
function valueOK(k,v){const r=RULES[k];return !!r&&(r.values?r.values.includes(v):typeof v==="number"&&Number.isFinite(v)&&v>=r.min&&v<=r.max)}
function settingsOK(s){return s&&eq(Object.keys(s),Object.keys(DEFAULT))&&typeof s.connected==="boolean"&&Object.keys(RULES).every(k=>valueOK(k,s[k]))}
export const terminal=s=>!!s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=JOURNAL_MAX&&settingsOK(s.settings)&&((s.captureRevision===null&&s.cursors===null)||(Number.isSafeInteger(s.captureRevision)&&s.captureRevision>=1&&s.captureRevision<=s.revision&&s.settings.connected&&samplesFor(s.settings)>=16&&samplesFor(s.settings)<=65536&&(s.cursors===null||(Array.isArray(s.cursors)&&s.cursors.length===2&&s.cursors.every(x=>Number.isSafeInteger(x)&&x>=0&&x<samplesFor(s.settings))))));
export function dialSettings(s,dial,direction){
 req(KNOBS.includes(dial)&&[1,-1].includes(direction),"Exact virtual dial and ±1 direction required");const q={...s};
 // Exact legacy vr-adapter step and clamp, interpreted as display geometry only.
 if(dial==="vertical")q.voltsDiv=clamp(q.voltsDiv*2**direction,.000001,10);
 if(dial==="timebase")q.secDiv=clamp(q.secDiv*2**direction,.00001,10);
 if(dial==="threshold")q.level=clamp(q.level+direction*q.voltsDiv*.25,-100,100);return q;
}
function validRecord(M,c){const r=M.acquire(c);req(r.schema==="bts.scope.capture.v1"&&r.device==="09-04"&&r.contactId==="CH1"&&r.sampleId==="bench-"+c.source&&r.parentRevision===0&&r.revision===1&&r.kind==="simulated"&&eq(r.settings,c),"Original synthetic record identity differs");const n=samplesFor(c);req(r.sampling.n===n&&r.sampling.triggerIndex===Math.floor((n-1)/4)&&r.voltageV.length===n&&r.timeRelativeS.length===n&&r.voltageV.every(Number.isFinite)&&r.timeRelativeS.every(Number.isFinite)&&r.timeRelativeS[r.sampling.triggerIndex]===0&&r.sampling.rateHz===c.rate,"Original synthetic samples differ");return freeze(r)}
export function makeStation(M,archive,descriptor,verification){
 req(eq(M.defaults,DEFAULT)&&descriptor.schema==="bts.scope.vr-manifest.v1"&&descriptor.complexity.nodes===185&&descriptor.complexity.meshes===185&&descriptor.complexity.triangles===26563&&descriptor.questVerified===false&&Array.isArray(verification)&&verification.length===15&&verification.every(x=>x.outcome==="PASS"),"Original numerical and geometry reference differs");
 const a=validRecord(M,DEFAULT);req(M.toCsv(a)===archive&&a.measurements.periodS===.001&&a.sampling.triggerSourceTimeS===.002,"Exact nominal archived pulse witness differs");
 const make=()=>freeze({schema:SCHEMA,id:ID,source:SOURCE,state:{revision:0,settings:{...DEFAULT},captureRevision:null,cursors:null},journal:[]});
 function append(e,type,p=null){req(terminal(e.state)&&e.journal.length<JOURNAL_MAX,"Journal capacity or checkpoint invalid; explicit new input review available");const prev=e.state,revision=prev.revision+1;let settings={...prev.settings},captureRevision=null,cursors=null,stored=p;
  if(type==="connect"){req(p===null,"Connect is one virtual visual toggle");settings.connected=!settings.connected}
  else if(type==="set"){req(Array.isArray(p)&&p.length===2&&typeof p[0]==="string"&&valueOK(p[0],p[1]),"Unsupported virtual setting or value");req(settings[p[0]]!==p[1],"Setting unchanged");settings[p[0]]=p[1];stored=[p[0],p[1]]}
  else if(KNOBS.includes(type)){settings=dialSettings(settings,type,p);req(!eq(settings,prev.settings),"Dial limit reached")}
  else if(type==="single"){req(p==="single"||p==="run","Explicit original Run or Single teaching key");validRecord(M,settings);captureRevision=revision}
  else if(type==="cursor"){req(prev.captureRevision!==null&&Array.isArray(p)&&p.length===2&&p.every(x=>Number.isSafeInteger(x)&&x>=0&&x<samplesFor(settings)),"Two exact current synthetic sample indices required");req(!eq(p,prev.cursors),"Cursor selection unchanged");captureRevision=prev.captureRevision;cursors=[...p];stored=[...p]}
  else throw Error("Only declared synthetic scope controls are supported");
  const state={revision,settings,captureRevision,cursors};req(terminal(state),"Invalid exact synthetic checkpoint");return freeze({...e,state,journal:[...e.journal,{seq:revision,type,p:stored}]});
 }
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Bounded canonical input required");const x=JSON.parse(raw);req(x&&x.schema===SCHEMA&&x.id===ID&&Array.isArray(x.journal)&&x.journal.length<=JOURNAL_MAX,"Unknown portable synthetic scope session");let e=make();for(const j of x.journal){req(j&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.p)}req(JSON.stringify(e)===raw,"Exact canonical journal or source identity differs");return e}
 const memo=new WeakMap();
 function derive(e){if(memo.has(e))return memo.get(e);const s=e.state;let record=null,cursors=null,deltaS=null,error=null;
  if(s.captureRevision!==null){try{record=validRecord(M,s.settings);const i=record.sampling.triggerIndex,j=record.measurements.secondEdgeIndex??Math.min(record.sampling.n-1,i+1);cursors=s.cursors?[...s.cursors]:[i,j];deltaS=Math.abs(cursors[1]-cursors[0])*record.sampling.intervalS}catch(err){error=err.message}}
  const out=freeze({schema:"bts.mso64b.runtime-synthetic-diagnostic.v1",source:SOURCE,reviewRevision:s.revision,captureRequestRevision:s.captureRevision,settings:{...s.settings},record,cursors,deltaS,error,flags:{actualInstrumentOperation:false,actualWiring:false,actualMeasurement:false,hardwareCalibration:false,physicalProbeClearance:false,deviceFirmware:false,externalSignalImport:false,downstreamHandoff:false},note:"Original analytical solver executed in this runtime. Input journal is canonical; numerical outputs are derived runtime diagnostics, not hardware traces or downstream authoritative packets."});memo.set(e,out);return out}
 return Object.freeze({make,append,parse,derive,canAct(e,t,p=null){try{append(e,t,p);return true}catch{return false}}})
}
