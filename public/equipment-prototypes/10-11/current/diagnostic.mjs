import {SOURCE,REF_INDEX,REFERENCE,FLAGS} from "./state.mjs";
export const KNOWN_MAP_SHA="351ec5f64c8daf4686f1b83a4a215ccc282397636764dd623727adcd2126ad10";
export const KNOWN_COMPACT_WAVE_SHA="95d38a6b717bb04ed591e970d244fb3bb5fa1740ddf68ee1a9895aa9dc66e2e9";
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function exactKnown(d,hash){
 if(!d||d.schema!=="bts.maxone.local-diagnostic.v1"||d.authoritative!==false||d.handoffAllowed!==false)return null;
 const r=d.request;if(!r||r.schema!=="bts.maxone.request.v1"||r.kind!=="ideal-passive-synthetic-route-request"||r.sourceSHA!==SOURCE.solver||r.modelSHA!==SOURCE.model||r.fixtureSHA!==SOURCE.waveform||r.sampleId!==REFERENCE.id||r.sourceRevision!==0||!eq(r.flags,FLAGS)||!eq(r.routes,[REF_INDEX,REF_INDEX+1]))return null;
 const enc=new TextEncoder(),map=JSON.stringify(d.originalOutput),wave=JSON.stringify(d.waveform);
 if(await hash(enc.encode(map))!==KNOWN_MAP_SHA||await hash(enc.encode(wave))!==KNOWN_COMPACT_WAVE_SHA||await hash(enc.encode(wave+"\n"))!==SOURCE.waveform)return null;
 return Object.freeze({id:"published-two-route-ideal-marker",sourceSHA:SOURCE.waveform,outputSHA:SOURCE.waveform,fullMapCompactSHA:KNOWN_MAP_SHA,solverSHA:SOURCE.solver,kind:"exact-published-ideal-waveform",physicalMeasurement:false,hardware:false,biologicalRecording:false});
}
export function diagnosticCsv(d){
 if(!d||d.authoritative!==false||d.handoffAllowed!==false)throw Error("Non-authoritative local diagnostic required");
 const q=d.originalOutput;return "diagnostic_only,sampleId,siteId,index,row,col,xUm,yUm,timeS,valueV\n"+q.channels.flatMap(c=>c.samplesV.map((v,k)=>[true,q.sampleId,c.siteId,c.index,c.row,c.col,c.xUm,c.yUm,k*q.dtS,v].join(","))).join("\n")+"\n";
}
