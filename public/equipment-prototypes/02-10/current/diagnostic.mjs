// The original numerical model is deliberately outside durable authority.
// Transcendental finite-rate math can round differently across JS engines,
// even at an open/closed boundary. No tolerance is used to validate handoff.
import {SOURCE} from "./state.mjs";
export const DIAGNOSTIC_SCHEMA="bts.delta12aq.local-diagnostic.v2";
export const KNOWN_CASES=Object.freeze([
 Object.freeze({id:"checkerboard-ideal-default",input:"11cc710ac3f0fcc216fba1851740a9a2d4c193d3b41dd67832b1ad790a945f8f",recipe:"0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480",output:"5e3dc01231cfbc873cd7b2143e9a9ad9903d4fc809e5833519066847734b5e5b"}),
 Object.freeze({id:"02-01-upstream-ideal-default",input:"1fef6314dbf4687410b1cc7b2495a7eff7f76fb1646a475a4d9ef59e138afea2",recipe:"0e264e303a1b6eb6b1663ddae28f2c3d38d2328c89e980f8f0f1df3d75be2480",output:"f2b193c30616e5b15b03c027ff8d07f869fbeb2ad1306ca16286a073f4aa4429"}),
 Object.freeze({id:"ladder-mack-default",input:"e500d09b97211cb42360607acfec88b244fd70a97a2fd394fd03e558112a30eb",recipe:"265c75236945c579113c22b4e6ec0411c256a7e5f04005646dd48b7bed60a714",output:"59cca3e9563d6039f20fcdf09f747506a080fa055dfb0f09e1deb3315e5c1dfe"})
]);
const encoder=new TextEncoder();
export async function sha(text){return [...new Uint8Array(await crypto.subtle.digest("SHA-256",encoder.encode(text)))].map(b=>b.toString(16).padStart(2,"0")).join("")}
export function deriveDiagnostic(solver,receipt){
 if(receipt?.schema!=="bts.delta12aq.receipt.v2"||receipt.kind!=="local-resist-diagnostic-request"||receipt.sourceSHA!==SOURCE.solver)return null;
 const r=solver.develop(receipt.input,receipt.recipe),exact=JSON.stringify(r);
 const display={
  schema:DIAGNOSTIC_SCHEMA,kind:"current-runtime-only-local-resist-diagnostic",authoritative:false,handoffAllowed:false,runtimeDependent:true,
  reason:"Original finite-rate math may differ across JS runtimes, including the discrete open mask. Not a validated developed-resist handoff.",
  sampleId:receipt.sampleId,materialRevision:receipt.materialRevision,diagnosticCandidateRevision:r.revision,sourceSHA:receipt.sourceSHA,
  receiptSequence:receipt.sequence,input:receipt.input,recipe:receipt.recipe,grid:r.grid,openPolygons:r.openPolygons,metrics:r.metrics,
  physicalHardware:false,measuredResist:false,operationQualified:false,materialRevisionChanged:false,wholeWaferInference:false
 };
 // 'exact' is internal only. It is never an operator payload except after
 // full immutable known-case input + recipe + exact output SHA verification.
 return {display,exact};
}
export async function verifiedKnownOutput(receipt,diagnostic){
 if(!diagnostic||receipt?.sourceSHA!==SOURCE.solver)return null;
 const [input,recipe]=await Promise.all([sha(JSON.stringify(receipt.input)),sha(JSON.stringify(receipt.recipe))]);
 const candidate=KNOWN_CASES.find(x=>x.input===input&&x.recipe===recipe);
 if(!candidate)return null;
 const output=await sha(diagnostic.exact);
 if(output!==candidate.output)return null;
 return Object.freeze({id:candidate.id,input,recipe,output,solver:SOURCE.solver,exact:diagnostic.exact});
}
