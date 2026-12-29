// Known source numerical artifacts are exact finite teaching cases only.
// Arbitrary original output is accessible only inside the diagnostic envelope.
import {SOURCE,PORTS,FLAGS} from "./state.mjs";
const known=Object.freeze({IV:{id:"published-iv-default",source:SOURCE.resistor,published:SOURCE.exampleIV,compact:"514be3f82839ed2b837353b24c4efd8254cbc59e7ac60d72c3d821178184c0c2"},CV:{id:"published-cv-default",source:SOURCE.capacitor,published:SOURCE.exampleCV,compact:"80b53f2a2e50130e3ca0bd6a7796dc49507909d9dc7120bd5efdabea3ca82bc3"}});
const eq=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export async function exactKnown(d,hash){
 if(!d||d.schema!=="bts.b1500a.local-diagnostic.v1"||d.authoritative!==false||d.handoffAllowed!==false)return null;
 const r=d.request,k=known[r.mode];if(!k||r.schema!=="bts.b1500a.request.v1"||r.kind!=="ideal-passive-parametric-request"||r.sequence!==1||r.sourceSHA!==SOURCE.solver||r.modelSHA!==SOURCE.model||r.module!==(r.mode==="IV"?"B1517A HRSMU":"B1520A MFCMU")||!eq(r.flags,FLAGS)||!eq(r.ports,PORTS[r.mode]))return null;
 const s=r.mode==="IV"?{startV:-.4,stopV:.4,points:9,complianceA:.00025,frequencyHz:10000,signalVrms:.03}:{startV:-1,stopV:1,points:5,complianceA:.00025,frequencyHz:10000,signalVrms:.03};
 if(!eq(s,r.settings))return null;
 const enc=new TextEncoder(),pretty=JSON.stringify(r.fixture,null,2)+"\n",a=JSON.stringify(d.originalOutput),b=JSON.stringify(d.originalOutput,null,2)+"\n";
 if(await hash(enc.encode(pretty))!==k.source||await hash(enc.encode(a))!==k.compact||await hash(enc.encode(b))!==k.published)return null;
 return Object.freeze({id:k.id,sourceSHA:k.source,outputSHA:k.published,compactSHA:k.compact,solverSHA:SOURCE.solver,kind:"exact-published-ideal-numerical-artifact",physicalMeasurement:false,hardware:false});
}
export function diagnosticCsv(d){
 if(!d||d.authoritative!==false||d.handoffAllowed!==false)throw Error("Non-authoritative local diagnostic required");
 const p=d.originalOutput, keys=p.mode==="IV"?["index","commandV","terminalV","currentA","flag"]:["index","commandV","terminalV","capacitanceF","susceptanceS","acCurrentArms","phaseDegrees","dcCurrentA","flag"];
 return "diagnostic_only,sampleId,sampleRevision,measurementId,mode,"+keys.join(",")+"\n"+p.points.map(x=>["true",p.sampleId,p.sampleRevision,p.measurementId,p.mode,...keys.map(k=>x[k])].join(",")).join("\n")+"\n";
}
