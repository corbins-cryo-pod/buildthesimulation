// Detached receiver-only adapter. The existing bonder renderer and shared
// metric geometry module have no dependency on this custody-plan module.
// No actual hold, seat, source replacement, scene attachment or storage.
import {metricLocalPoint} from './coupon-inspection-handoff.mjs';
import {restoreSession,snapshotSession,assemblyReceipt} from './session.mjs';
import {acceptedRecipeFromAssembly,PAYLOAD_VISUAL} from './workpiece-geometry.mjs';
const scope='Authored simulated workpiece geometry only; no new bond, custody, calibration, measured continuity, material or optical result.';
const need=(ok,m)=>{if(!ok)throw Error(m);};
const equal=(a,b)=>a.length===b.length&&a.every((v,i)=>v===b[i]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function freeze(o){if(o&&typeof o==='object'&&!Object.isFrozen(o)){for(const v of Object.values(o))freeze(v);Object.freeze(o);}return o;}
export function acceptedRecipeFromInspectionPlan(plan){
 metricLocalPoint(plan,[250,0,0]); // exact private handoff trust guard
 const g=plan.geometry,source=plan.source,receipt=source.receipt,c=g.transform.subtractPlanCentroidUm;
 need(source.stationId==='08-02'&&source.sampleId===receipt.sampleId&&source.revision===receipt.revision&&
   g.units==='um'&&g.frame==='package-local-z-up'&&g.transform.metresPerUm===1e-6&&
   equal(g.transform.threeAxes,['+X','+Z','-Y'])&&equal(g.authoredCouponVisual.sizeUm,PAYLOAD_VISUAL.substrateSizeUm)&&
   equal(g.authoredCouponVisual.centerUm,[...c,PAYLOAD_VISUAL.substrateCenterZUm])&&
   g.padVisual.thicknessUm===PAYLOAD_VISUAL.padThicknessUm&&g.padVisual.centerZUm===PAYLOAD_VISUAL.padCenterZUm&&
   g.measuredElectricalContinuity===false&&g.connectivity.kind==='predicted-topology-only',
   'Verified handoff geometry differs from the original accepted visual source.');
 // Deterministic read-only replay of the exact immutable existing source
 // receipt establishes the SAME engine-owned geometry path as the bonder.
 // It is not an active replacement, second writer, new specimen, or a new
 // bond. No caller-supplied nominal geometry is used as acceptance evidence.
 const recovered=restoreSession(source.activeRun);
 need(same(snapshotSession(recovered),source.activeRun)&&same(assemblyReceipt(recovered),receipt)&&
   recovered.device.mounted===false&&!recovered.device.assembly.pending&&equal(recovered.device.ctr,c),
   'Exact immutable accepted source replay changed.');
 const recipe=acceptedRecipeFromAssembly(recovered.device.assembly,recovered.device.ctr);
 need(recipe.sampleId===source.sampleId&&recipe.revision===source.revision&&
   same(recipe.pads,g.pads)&&same(recipe.keepouts,g.keepouts)&&recipe.bonds.length===g.bonds.length&&
   recipe.bonds.every((b,i)=>same(b,{bondId:g.bonds[i].bondId,fromPadId:g.bonds[i].fromPadId,toPadId:g.bonds[i].toPadId,
    netId:g.bonds[i].netId,stock:g.bonds[i].stock,points:g.bonds[i].points})),
   'Detached recipe and original immutable handoff geometry differ.');
 return freeze({schema:'bts.detached-accepted-workpiece-visual-plan.v1',scope,recipe,
  sourceRawSha256:plan.sourceRawSha256,geometrySha256:plan.geometrySha256,
  workpiece:{stationId:source.stationId,sampleId:source.sampleId,revision:source.revision,units:g.units,frame:g.frame,
   modelSha256:source.modelSha256,connectivity:g.connectivity,actualMaterial:g.actualMaterial,actualDefects:g.actualDefects},
  custody:{sequence:plan.sequence,seat:plan.seat,owner:plan.owner,changed:false},
  detachedOnly:true,operationQualified:false,actualStageFitVerified:false,opticalImage:null,measuredContinuity:null,storageWrites:0});
}
