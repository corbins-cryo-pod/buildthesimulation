// Exact source-profile witness and separate immutable archive references.
// Runtime capture remains a non-authoritative recomputation from input records.
const SOLVER_SHA="33691c5c9ff9cf53861cb832a40b127ec62c37483a7dc6f0d31719847a74f41d";
const freeze=x=>{if(x&&typeof x==="object"&&!Object.isFrozen(x)){for(const v of Object.values(x))freeze(v);Object.freeze(x)}return x};
const req=(v,m)=>{if(!v)throw Error(m)},equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b),own=(x,keys)=>x&&typeof x==="object"&&!Array.isArray(x)&&Object.keys(x).length===keys.length&&keys.every(k=>Object.hasOwn(x,k));
export const REFERENCE_FILES=freeze({
 archiveCH1:{file:"/equipment/09-06/example-waveform.json",sha256:"b70b50af4b8a8648e3e79c777fe639999e0c6f17c3a1a9132891c0fb45fa36b7",bytes:165645,channel:"CH1",index:0,port:"out-1",revision:1,provenance:"Original register archive"},
 archiveCH2:{file:"./reference-ch2.json",sha256:"19507d4000ded94bfe11b0b084bfa4989b08d45cb373ed38bd782842d32ba680",bytes:165645,channel:"CH2",index:1,port:"out-2",revision:1,provenance:"Historical exact Node-derived CH2-only packet: 09-05 prior isolated scope candidate fixture (Git 8defe55cc2eaeef006a99fb92a9d36005f33b113)"},
 observedChrome:{file:"./observed-runtime-chrome158.json",sha256:"f636f11fadb2df772bd1a76c0f322cb28792f1f41b577a432c5222c0363dee3e",bytes:165559,channel:"CH1",index:0,port:"out-1",revision:1,provenance:"Actual headful Chrome 158.0.8127.88, V8 15.8.62.31, isolated diagnostic run 52595352021 artifact 18176696646"}
});
export const OUTPUT_PROFILES=freeze({
 archiveExact:{id:"archived-startup-witness-exact",label:"Archive-exact startup witness",startupOutputSha256:REFERENCE_FILES.archiveCH1.sha256,startupOutputBytes:REFERENCE_FILES.archiveCH1.bytes,observedRuntime:"Node 22.15.0 and 24.24.0"},
 chromeObserved:{id:"chrome158-observed-startup-witness-exact",label:"Chrome 158 observed startup witness",startupOutputSha256:REFERENCE_FILES.observedChrome.sha256,startupOutputBytes:REFERENCE_FILES.observedChrome.bytes,observedRuntime:"Chrome 158.0.8127.88 / V8 15.8.62.31"}
});
const encoder=new TextEncoder(),decoder=new TextDecoder("utf-8",{fatal:true,ignoreBOM:true}),verifiedSets=new WeakSet();
export async function sha256Bytes(b){return Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",b)),v=>v.toString(16).padStart(2,"0")).join("")}
function fixedIdentity(p,f){
 const ch=p?.channels?.[0],i=f.index,k=f.channel;
 req(own(p,["schema","sampleId","revision","dtS","t0S","source","kind","model","sourceOhms","channels"])&&p.schema==="bts.analog-waveform.v1"&&p.sampleId==="33622A-BENCH"&&p.revision===f.revision&&p.dtS===1/256000&&p.t0S===0&&p.source==="09-06 Keysight 33622A"&&p.kind==="simulated"&&p.model==="09-06 Thevenin bench model v1"&&p.sourceOhms===50&&Array.isArray(p.channels)&&p.channels.length===1,"Wrong fixed reference source identity");
 req(own(ch,["id","unit","samples","parameterSnapshot","metrics","events"])&&ch.id===k&&ch.unit==="V"&&Array.isArray(ch.samples)&&ch.samples.length===8192&&ch.samples.every(Number.isFinite),"Wrong fixed reference channel/sample identity");
 req(equal(ch.parameterSnapshot,{function:"sine",frequencyHz:1000,offsetOC:0,amplitudeOC:2,dutyPct:50,phaseDeg:0,referenceOhms:50,loadOhms:50,enabled:true,index:i,amplitudeVpp:1,offsetV:0}),"Wrong fixed reference input/channel index");
 req(own(ch.metrics,["theoreticalVpp","sampledVpp","meanV","rmsV","powerW","nominalFrequencyHz","mismatch"])&&ch.metrics.theoreticalVpp===1&&ch.metrics.sampledVpp===1&&Number.isFinite(ch.metrics.meanV)&&Number.isFinite(ch.metrics.rmsV)&&Number.isFinite(ch.metrics.powerW)&&ch.metrics.nominalFrequencyHz===1000&&ch.metrics.mismatch===false,"Wrong exact reference metrics identity");
 req(Array.isArray(ch.events)&&ch.events.length===32&&ch.events.every((e,j)=>equal(e,{id:k+"-rising",timeS:j/1000,kind:"ideal rising midpoint"})),"Wrong fixed reference event/channel identity");
}
export async function verifyReferenceSet(inputs){
 req(own(inputs,Object.keys(REFERENCE_FILES)),"All three fixed reference inputs required");
 const result={};
 for(const [key,f] of Object.entries(REFERENCE_FILES)){
  const raw=inputs[key];req(raw instanceof ArrayBuffer||ArrayBuffer.isView(raw),"Reference input must be exact bytes");
  const b=new Uint8Array(raw instanceof ArrayBuffer?raw:raw.buffer,raw instanceof ArrayBuffer?0:raw.byteOffset,raw.byteLength).slice();
  req(b.byteLength===f.bytes&&await sha256Bytes(b)===f.sha256,"Fixed reference digest mismatch: "+key);
  const text=decoder.decode(b),packet=JSON.parse(text);req(JSON.stringify(packet)+"\n"===text,"Noncanonical fixed reference bytes: "+key);fixedIdentity(packet,f);result[key]={text,packet};
 }
 // The observed profile is the exact, immutable runtime diagnostic, not a
 // second archive. Its recorded difference was 228 samples only (no tolerance).
 const a=result.archiveCH1.packet,b=result.observedChrome.packet,copy=JSON.parse(result.observedChrome.text),different=copy.channels[0].samples.filter((x,i)=>!Object.is(x,a.channels[0].samples[i])).length;
 copy.channels[0].samples=a.channels[0].samples;req(different===228&&equal(copy,a),"Observed profile relationship changed");
 const ch2=JSON.parse(result.archiveCH2.text);ch2.channels[0].id="CH1";ch2.channels[0].parameterSnapshot.index=0;ch2.channels[0].events=ch2.channels[0].events.map(e=>({...e,id:"CH1-rising"}));req(equal(ch2,a),"Historical CH2 reference is not the exact independent named witness");
 freeze(result);verifiedSets.add(result);return result
}
const basic=(active=false)=>({function:"sine",frequencyHz:1000,offsetOC:0,amplitudeOC:active?2:.2,dutyPct:50,phaseDeg:0,referenceOhms:50,loadOhms:50,enabled:active});
export function selectRuntimeProfile(refs,s,ref){
 req(verifiedSets.has(refs),"Unverified fixed reference set");
 req(equal(s,{powered:true,focus:0,clockHz:256000,durationS:.032,revision:0,channels:[basic(true),basic(false)]})&&ref?.ok===true,"Original fixed startup input identity changed");
 const raw=JSON.stringify(ref.result)+"\n";
 if(raw===refs.archiveCH1.text)return OUTPUT_PROFILES.archiveExact;
 if(raw===refs.observedChrome.text)return OUTPUT_PROFILES.chromeObserved;
 throw Error("Unrecognized exact startup waveform output profile")
}
export async function runtimeDiagnostic({M,result,receipt,profile,sourceFingerprints,flags,runtimeIdentity}){
 req(Object.values(OUTPUT_PROFILES).includes(profile),"Unverified runtime witness profile");
 req(sourceFingerprints?.solver===SOLVER_SHA&&receipt?.sourceHash===SOLVER_SHA&&receipt.sourceStation==="09-06"&&receipt.sourceId==="33622A-BENCH"&&receipt.model===M.MODEL&&receipt.physicalOutput===false&&result?.schema==="bts.analog-waveform.v1"&&result.source==="09-06 Keysight 33622A"&&result.sampleId===receipt.sourceId&&result.revision===receipt.revision&&result.kind==="simulated"&&result.model===M.MODEL,"Wrong runtime diagnostic input/source identity");
 req(Array.isArray(result.channels)&&equal(result.channels.map(c=>c.id),receipt.channelIds)&&equal(receipt.ports,receipt.channelIds.map(id=>({id,port:id==="CH1"?"out-1":id==="CH2"?"out-2":null})))&&result.channels.every(c=>["CH1","CH2"].includes(c.id)&&c.unit==="V"&&c.parameterSnapshot.index===(c.id==="CH1"?0:1)&&c.samples.length===receipt.samplesPerChannel&&c.samples.every(Number.isFinite)),"Wrong runtime diagnostic named channel/port");
 req(own(flags,["authoredDryTeaching","physicalWiring","physicalVoltage","hardwareControl","physicalMeasurement","physicalCalibration","fullBandwidthQualified","medicalStimulator","hardwareTrigger","physicalSync"])&&flags.authoredDryTeaching===true&&Object.entries(flags).every(([k,v])=>k==="authoredDryTeaching"||v===false),"Runtime diagnostic is not a dry source");
 req(own(runtimeIdentity,["userAgent","platform"])&&Object.values(runtimeIdentity).every(x=>typeof x==="string"&&x.length>0&&x.length<=1024),"Missing current runtime identity");
 const rawJson=JSON.stringify(result)+"\n",rawCsv=M.toCsv(result),jb=encoder.encode(rawJson),cb=encoder.encode(rawCsv);
 const [jsonSha256,csvSha256]=await Promise.all([sha256Bytes(jb),sha256Bytes(cb)]);
 return freeze({schema:"bts.generator.runtime-diagnostic.v1",kind:"non-authoritative runtime recomputation",physicalOutput:false,downstreamCompatible:false,handoffValidated:false,pastCaptureRuntimeKnown:false,recomputedFromCanonicalInputs:true,producer:{profile,profileScope:"Exact fixed CH1 startup witness only; other runtime predictions are not verified archive references.",declaredRuntime:{...runtimeIdentity},sourceSolverSha256:SOLVER_SHA},sourceFingerprints:JSON.parse(JSON.stringify(sourceFingerprints)),flags:{...flags},inputReceipt:JSON.parse(JSON.stringify(receipt)),output:{originalSchema:result.schema,rawJson,jsonSha256,jsonBytes:jb.byteLength,rawCsv,csvSha256,csvBytes:cb.byteLength}})
}
