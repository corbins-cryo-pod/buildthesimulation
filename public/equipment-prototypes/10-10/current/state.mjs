// Original dry Open Ephys counter ramp only. No acquisition or actual signal.
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x},req=(v,m)=>{if(!v)throw Error(m)},eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export const SOURCE=freeze({"model":"96eb918611d8d8e05edd6b9201cf4407f08e42c8d5da3cde5fc6dc047f15a5d5","solver":"8ee59f0631dfc68e7f79bbf7525f2f63498cb044feb572d4418e3650733f58e2","input":"6ca65d197c54d0589a6847c4c16bd56f711193904c3280dacf2107007d527cb8","archive":"71f527e7f8b297de3119682df5fa4bb03ad6ef9d5eac5b2f39ba7df89f97dbac","csv":"0fb6b48f50e241ef6443207370d4466e34ed2c3902cbba895fd3f11693a43571","descriptor":"21abf54fee5895327ab4f3231387779fe760b01ad0fcdae756152321dc0dc626","history":"0e14d60d654a6056b97e27af62fc9f5ee69719e1c6f57711f691c41bc0a8a9b7","historyDecoded":"9dc9ec73423f8814700527894ef5a4cbd014966d7bd1e3bc01e7cba6d7428514","historyTexture":"0e0e82d3793567d6bbfcbf50244b9b8087aed15ee9fc91ccb1479f3c6cd335df"});
export const SCHEMA="bts.openephys.gen3.synthetic-input-journal.v1",ID="10-10.OEPS9029.DRY.REPLAY",JOURNAL_MAX=128,RAW_MAX=65536;
const DEFAULT=freeze({cutaway:false,missing:true}),MAP=freeze({Top_shell_overlay:"cutaway",Aux_1_rim:"run",Synthetic_demo_tag:"toggleGap"});
function validState(s){return !!s&&Number.isSafeInteger(s.revision)&&s.revision>=0&&s.revision<=JOURNAL_MAX&&!!s.settings&&eq(Object.keys(s.settings),Object.keys(DEFAULT))&&Object.values(s.settings).every(v=>typeof v==="boolean")&&Number.isSafeInteger(s.replayCount)&&s.replayCount>=0&&s.replayCount<=s.revision&&(!s.settings.cutaway||s.revision<JOURNAL_MAX)&&(s.replayRevision===null||s.replayCount>0&&Number.isSafeInteger(s.replayRevision)&&s.replayRevision>=1&&s.replayRevision<=s.revision)}
export const terminal=s=>validState(s)&&!s.settings.cutaway;
export const reserve=s=>validState(s)?(s.settings.cutaway?1:0):null;
function expectOriginal(M,missing){
 const f=M.fixture(missing),r=M.replay(f),indices=missing?[2,0,3]:[2,0,3,1],ids=indices.map(i=>"blk-"+i);
 req(f.schema==="buildthesimulation.synthetic-counter-blocks.v1"&&f.streamId==="dummy-ramp-2ch"&&f.revision===1&&f.provenance==="synthetic"&&f.sampleRateHz===1000&&f.voltageUnit==="mV"&&f.firstCounter===1000&&f.blockSize===4&&f.blockCount===4&&eq(f.channelIds,["A","B"])&&eq(f.blocks.map(x=>x.id),ids)&&eq(f.events,[{id:"edge-01",counter:1010,line:"M1",edge:"rising"}]),"Original synthetic source fixture differs");
 for(const [k,b] of f.blocks.entries()){const i=indices[k];req(b.startCounter===1000+4*i&&eq(b.samples,Array.from({length:4},(_,n)=>[i*4+n,100+i*4+n])),"Original ordered synthetic fixture differs")}
 req(r.schema==="buildthesimulation.counter-replay-result.v1"&&r.streamId==="dummy-ramp-2ch"&&r.sourceRevision===1&&r.provenance==="synthetic electronics replay only"&&r.sampleRateHz===1000&&r.voltageUnit==="mV"&&eq(r.clock,{firstCounter:1000,lastCounter:1015,indexOrigin:"firstCounter",relativeTimeUnit:"s"})&&eq(r.channelIds,["A","B"])&&eq(r.receivedBlocks,ids),"Original replay result identity differs");
 const expected=Array.from({length:16},(_,i)=>({counter:1000+i,timeS:i/1000,blockId:missing&&i>=4&&i<8?null:"blk-"+Math.floor(i/4),valuesMv:missing&&i>=4&&i<8?null:[i,100+i]}));
 req(eq(r.samples,expected)&&r.gapSampleCount===(missing?4:0)&&eq(r.gaps,missing?[{counterStart:1004,counterEnd:1007,timeStartS:.004,missingSampleCount:4}]:[])&&eq(r.markers,[{id:"edge-01",line:"M1",edge:"rising",counter:1010,zeroBasedSample:10,timeS:.01,inGap:false}]),"Original counter, gap, channel or marker differs");
 const csv=M.csv(r);req(csv.includes("1010,0.01,10,110,0,edge-01\n")&&csv.includes(missing?"1004,0.004,,,1,\n":"1004,0.004,4,104,0,\n"),"Original synthetic CSV differs");return freeze({f,r,csv})
}
export function makeStation(M,archiveInput,archiveOutput,archiveCSV,descriptor){
 req(eq(M.targets,MAP)&&descriptor.equipment==="10-10"&&descriptor.units==="m"&&descriptor.nodes===103&&descriptor.bytes===43800&&descriptor.triangles===6744&&eq(descriptor.hitTargets.map(x=>[x.node,x.action]),Object.entries(MAP)),"Original visual descriptor differs");
 const omitted=expectOriginal(M,true),complete=expectOriginal(M,false);
 req(eq(omitted.f,archiveInput)&&eq(omitted.r,archiveOutput)&&omitted.csv===archiveCSV&&eq(omitted.r.markers,complete.r.markers),"Original archived replay witness differs");
 const make=()=>freeze({schema:SCHEMA,id:ID,source:SOURCE,state:{revision:0,settings:{...DEFAULT},replayCount:0,replayRevision:null},journal:[]});
 function append(e,type,p=null){
  req(e?.schema===SCHEMA&&e.id===ID&&e.source===SOURCE&&Array.isArray(e.journal)&&validState(e.state)&&e.journal.length===e.state.revision&&e.journal.length<JOURNAL_MAX,"Journal full or invalid checkpoint; explicit closed replacement available");
  req(p===null,"Fixed synthetic review events only");const c={...e.state.settings},revision=e.state.revision+1;let replayCount=e.state.replayCount,replayRevision=e.state.replayRevision;
  if(type==="cutaway")c.cutaway=!c.cutaway;
  else if(type==="toggleGap"){c.missing=!c.missing;replayRevision=null}
  else if(type==="run"){replayCount++;replayRevision=revision}
  else throw Error("Only authored visibility, fixed synthetic fixture and replay are supported");
  req(!c.cutaway||revision<JOURNAL_MAX,"Retain one journal slot to show the original documentary cover");
  const state={revision,settings:c,replayCount,replayRevision};req(validState(state),"Invalid review checkpoint");
  return freeze({...e,state,journal:[...e.journal,{seq:revision,type,p:null}]})
 }
 function parse(raw){req(typeof raw==="string"&&raw.length<=RAW_MAX,"Bounded canonical journal required");const q=JSON.parse(raw);req(q&&q.schema===SCHEMA&&q.id===ID&&Array.isArray(q.journal)&&q.journal.length<=JOURNAL_MAX,"Unknown portable synthetic record");let e=make();for(const j of q.journal){req(j&&j.seq===e.journal.length+1,"Invalid journal sequence");e=append(e,j.type,j.p)}req(JSON.stringify(e)===raw,"Exact canonical input and source identity differ");return e}
 const memo=new WeakMap();function derive(e){if(memo.has(e))return memo.get(e);const s=e.state,selected=s.settings.missing?omitted:complete;let record=null,csv=null,error=null;if(s.replayRevision!==null){try{const x=expectOriginal(M,s.settings.missing);req(eq(x,selected),"Original replay changed");record=x.r;csv=x.csv}catch(err){error=err.message}}const d=freeze({schema:"bts.openephys.gen3.synthetic-runtime-diagnostic.v1",source:SOURCE,reviewRevision:s.revision,replayRequestRevision:s.replayRevision,replayCount:s.replayCount,settings:{...s.settings},input:selected.f,record,csv,error,archiveDefaultExact:true,flags:{actualInstrumentOperation:false,actualDataAcquisition:false,hardwareCommunication:false,actualVoltage:false,electricalCompatibility:false,hardwareCalibration:false,actualBiologicalSpecimen:false,downstreamHandoff:false,nativeOpenEphysFile:false},note:"Original finite synthetic counter replay only; current report derived from verified original solver, not actual acquired data or native Open Ephys file."});memo.set(e,d);return d}
 return Object.freeze({make,append,parse,derive,canAct(e,t,p=null){try{append(e,t,p);return true}catch{return false}},archiveExact:true})
}
