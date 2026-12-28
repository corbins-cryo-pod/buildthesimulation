// Explicit submitted-frame QA companion: bounded nominal CPU source
// snapshots only. No scene/input/renderer mutation, GPU query or upload.
import {captureOwnedTableCpuSample,compareOwnedTableCpuSamples,observeOwnedTableRolledSteelMesh,observeOwnedTableBenchContactSource} from './table-model.js';
import {observeOwnedLampScene,observeOwnedNominalVertexHook,observeOwnedTableNominalVertexHook} from './palace-lamps.js';
import {observeOwnedBenchContactHook} from './floor-lighting.js';
const scope='table-cpu-source-callback-diagnostic-only';
const limitation={actualUploadVerified:false,renderedVisibilityVerified:false,completeScene:false,pixelVisibilityVerified:false,inputAuthority:false,operationQualified:false,tableFrameVerified:false};
function sourceSample(scene,root,lighting,floor){
 const started=performance.now();
 try{
  if(!observeOwnedLampScene(lighting,scene))return {source:null,report:{firstRefusal:'current-lamp-scene-unavailable',durationMs:performance.now()-started}};
  const source=captureOwnedTableCpuSample(scene,root);if(!source)return {source:null,report:{firstRefusal:'current-authored-table-cpu-source-unavailable',durationMs:performance.now()-started}};
  let firstRefusal=null,pendingRanges=0,rows=0;const meshes=[];
  for(const [ordinal,m] of source.visibleMeshes.entries()){
   const isSteel=observeOwnedTableRolledSteelMesh(scene,root,m.mesh),contactSource=observeOwnedTableBenchContactSource(scene,root,m.mesh);
   const authoredHook=contactSource?observeOwnedBenchContactHook(scene,root,m.mesh,m.material,lighting,floor):observeOwnedTableNominalVertexHook(lighting,root,m.mesh,m.material);
   const stockHook=!contactSource&&!authoredHook.ok?observeOwnedNominalVertexHook(lighting,m.material):null;
   const hook=stockHook?.ok?stockHook:authoredHook;
   if(m.row){pendingRanges+=m.row.pendingRanges;rows+=m.row.rows;}
   const reason=!m.geometrySourceExact?'geometry-source-unavailable':!hook.ok?hook.reason:m.row&&!m.row.rowsMatchCurrentSource?m.row.reason:m.row&&m.row.pendingRanges>0?'pending-instance-update-ranges':null;
   if(reason&&!firstRefusal)firstRefusal={ordinal,reason};
   meshes.push({ordinal,rolledSteel:isSteel,contactSourceKind:contactSource?.kind??null,contactCoordinatesOmitInstanceMatrix:hook.contactCoordinatesOmitInstanceMatrix===true,renderedShadingAccuracyVerified:false,geometrySourceExact:m.geometrySourceExact,geometryTriangles:m.geometryTriangles,geometryPositions:m.geometryPositions,geometryByteLength:m.geometryByteLength,
     hookExact:hook.ok===true,hookReason:hook.reason,authoredHookReason:authoredHook.reason,stockHookReason:stockHook?.reason??null,row:m.row,firstRefusal:reason});
  }
  const report={authoredNodes:source.authoredNodes,visibleMeshes:meshes,instanceRows:rows,pendingRanges,firstRefusal,durationMs:performance.now()-started,
    geometryAndRowsExactAtSample:meshes.length>0&&meshes.every(m=>m.geometrySourceExact&&(!m.row||m.row.rowsMatchCurrentSource&&m.row.ownerCurrent)),
    knownCpuSourceAtSample:meshes.length>0&&meshes.every(m=>m.geometrySourceExact&&m.hookExact&&(!m.row||m.row.rowsMatchCurrentSource&&m.row.ownerCurrent)),
    sourceRangesSettled:pendingRanges===0};
  return {source,report};
 }catch{return {source:null,report:{firstRefusal:'table-cpu-source-observation-unavailable',durationMs:performance.now()-started}};}
}
export function createTableCpuFrameDiagnostic(scene,root,lighting,floor){
 let active=null;
 function begin(token){if(active||!token)return false;active={token,samples:[]};return true;}
 function sample(token,stage){
  if(!active||active.token!==token||['before','after','return'][active.samples.length]!==stage)return false;
  const q=sourceSample(scene,root,lighting,floor);active.samples.push({stage,...q});return true;
 }
 function finish(token,frameContractCompleted,epoch,renderFrame){
  if(!active||active.token!==token)return null;
  const {samples}=active;active=null;
  const compare=(a,b)=>a?.source&&b?.source?compareOwnedTableCpuSamples(a.source,b.source):null;
  const beforeAfter=compare(samples[0],samples[1]),afterReturn=compare(samples[1],samples[2]);
  const same=v=>!!v&&v.sameCensus&&v.sameTransforms&&v.sameMeshes&&v.sameGeometry&&v.sameRows&&v.sameRanges;
  const exactSamples=samples.length===3&&samples.every(s=>s.report.knownCpuSourceAtSample===true&&s.report.sourceRangesSettled===true&&s.report.firstRefusal===null);
  const currentFrame=frameContractCompleted===true&&Number.isSafeInteger(epoch)&&epoch>0&&Number.isSafeInteger(renderFrame)&&renderFrame>0;
  return {scope,...limitation,frameContractCompleted:currentFrame,epoch:currentFrame?epoch:null,renderFrame:currentFrame?renderFrame:null,
    stages:samples.map(s=>({stage:s.stage,...s.report})),beforeAfter,afterReturn,
    nominalCpuSourceCoherent:currentFrame&&exactSamples&&same(beforeAfter)&&same(afterReturn),
    firstRefusal:samples.find(s=>s.report.firstRefusal!==null)?.report.firstRefusal??(!currentFrame?'normal-frame-contract-unavailable':!exactSamples?'source-samples-incomplete-or-pending':!same(beforeAfter)||!same(afterReturn)?'source-samples-changed':null)};
 }
 return Object.freeze({begin,sample,finish});
}
