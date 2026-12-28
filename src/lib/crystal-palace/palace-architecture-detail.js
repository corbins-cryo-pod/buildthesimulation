import { Box3, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three';
import { captureStaticLayerInstanceOwner, staticLayerCameraCoherent, staticLayerGeometryUploadHooksOK } from './palace-static-layer-qa.js';
import { installBayCastings } from './palace-castings.js';

// The six repeating sections use the original Blender bay rotations. Match every
// material in both mesh tiers to the same physical bay, including the four doors.
const sections = {
  Door:     { bounds: [-1.49, 0, 15.0, 1.37, 7.72, 16.31] },
  Window:   { bounds: [-1.49, 0, 15.0, 1.37, 7.72, 15.58] },
  Shoulder: { bounds: [-1.44, 7.58, 13.34, 1.34, 9.43, 15.29] },
  Gallery:  { bounds: [-1.29, 8.63, 10.84, 1.19, 10.45, 13.55] },
  Upper:    { bounds: [-1.33, 9.39, 13.32, 1.22, 16.87, 13.84] },
  Dome:     { bounds: [-1.21, 16.17, 1.47, 1.19, 21.52, 13.49] }
};

export function createArchitectureDetail(scene,layerEvidence=null) {
  if(layerEvidence){
    // Descriptor preflight precedes stock bounding sphere/setup reads.
    scene.traverse(mesh=>{if(layerEvidence.hasLayer(mesh)){
      if(!layerEvidence.preflightInstance(mesh))layerEvidence.fail('unsupported-initial-instance-descriptors',mesh.name);
      else if(!layerEvidence.preflight(mesh))layerEvidence.fail('unsupported-initial-geometry-descriptors',mesh.name);
    }});
    if(layerEvidence.failed()){const evidence=layerEvidence;evidence.finish(false);return ()=>false;}
  }
  installBayCastings(scene);
  let qaFailed=false;
  const groups = new Map();
  const transform = new Matrix4();
  const frusta = [new Frustum(), new Frustum()];
  const viewProjection = new Matrix4();
  const sectorRotation = new Matrix4();
  scene.traverse(mesh => {
    if (!mesh.isInstancedMesh) return;
    const [tier, section] = (mesh.material.name || '').split(' / ');
    if (!(section in sections) || (tier !== 'Near' && tier !== 'Far')) return;
    const geometry = sections[section];
    if (!groups.has(section)) groups.set(section, { geometry, layers: [], bays: new Map() });
    const group = groups.get(section);
    // Recheck immediately before the original stock sphere/setup read.
    if(layerEvidence?.hasLayer(mesh)){
      if(!layerEvidence.preflightInstance(mesh)){layerEvidence.fail('unsupported-initial-instance-descriptors',mesh.name);return;}
      if(!layerEvidence.preflight(mesh)){layerEvidence.fail('unsupported-initial-geometry-descriptors',mesh.name);return;}
    }
    // Keep a full conservative bound after compacting the active instance buffer.
    mesh.computeBoundingSphere();
    const indices = [];
    for (let i = 0; i < mesh.count; i++) {
      mesh.getMatrixAt(i, transform);
      const angle = Math.atan2(transform.elements[8], transform.elements[10]);
      const bay = (Math.round(angle * 18 / Math.PI) + 36) % 36;
      if (!group.bays.has(bay)) {
        const azimuth = bay * Math.PI / 18;
        const bounds = new Box3(
          new Vector3().fromArray(geometry.bounds),
          new Vector3().fromArray(geometry.bounds, 3)
        ).applyMatrix4(sectorRotation.makeRotationY(azimuth)).expandByScalar(.35);
        group.bays.set(bay, { bounds, hasDetail: false });
      }
      const entry = group.bays.get(bay);
      if (tier === 'Near') entry.hasDetail = true;
      indices.push(entry);
    }
    const source=mesh.instanceMatrix.array.slice(),layer={mesh,near:tier==='Near',indices,source};
    if(layerEvidence?.hasLayer(mesh)&&layer.near){
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      layer.qa=true;layer.owner=captureStaticLayerInstanceOwner(mesh,source);
      if(!layer.owner){layerEvidence.fail('unsupported-initial-instance-descriptors',mesh.name);return;}
      layer.plan=layerEvidence.prepare(mesh,source);
      layer.selected=Array.from({length:mesh.count},(_,i)=>i);layer.lastShared=layer.selected.slice();
    }
    group.layers.push(layer);
    if(!layer.qa)mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  });
  if(layerEvidence?.failed()){layerEvidence.finish(false);return ()=>false;}
  function writeOwned(layer,selection){
    try{return layer.owner?.restore(selection)===true;}catch{return false;}
  }
  function releaseStaticLayers(){
    if(!layerEvidence)return true;
    const evidence=layerEvidence;
    let ok=true;const restorations=[];
    for(const {layers} of groups.values())for(const layer of layers)if(layer.qa){
      const shared=layer.lastShared??[];
      if(!staticLayerGeometryUploadHooksOK(layer.mesh))evidence.fail('unknown-geometry-upload-hook',layer.mesh.name);
      const restored=writeOwned(layer,shared);
      restorations.push({mesh:layer.mesh.name,shared,restored,actualCount:restored?shared.length:null});
      if(!restored){
        evidence.fail('original-shared-owner-restoration-unavailable',layer.mesh.name);ok=false;
      }
      layer.plan?.retire();delete layer.plan;delete layer.qa;delete layer.selected;delete layer.lastShared;delete layer.owner;
    }
    qaFailed=!ok||evidence.failed();evidence.finish(ok&&!qaFailed,restorations);layerEvidence=null;
    delete update.sealStaticLayers;delete update.releaseStaticLayers;
    return !qaFailed;
  }
  // Always display the detailed architecture, regardless of eye distance.
  // Preserve stereo-aware view-frustum culling and independent shadow proxies.
  // Keep the eye argument for compatibility with the room animation loop.
  const update = (_eye, viewCamera, allowExtra=false) => {
    if(qaFailed)return false;
    const cameras = viewCamera?.isArrayCamera ? viewCamera.cameras : null;
    const cameraCoherent=!layerEvidence||!allowExtra||staticLayerCameraCoherent(viewCamera);
    // A stale final camera cannot justify even the shared frustum selection.
    // Keep every original applicable bay for this actual frame; the report
    // explicitly refuses eligibility rather than claiming a measured cull.
    const viewCount = !cameraCoherent?0:cameras ? Math.min(2, cameras.length) : viewCamera ? 1 : 0;
    for (let i = 0; i < viewCount; i++) {
      const view = cameras ? cameras[i] : viewCamera;
      frusta[i].setFromProjectionMatrix(viewProjection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse), view.coordinateSystem);
    }
    const evidence=layerEvidence?[]:null;
    for (const { layers, bays } of groups.values()) {
      let changed = false;
      for (const bay of bays.values()) {
        const visible = viewCount === 0 || frusta[0].intersectsBox(bay.bounds)
          || (viewCount === 2 && frusta[1].intersectsBox(bay.bounds));
        if (visible !== bay.visible) {
          bay.visible = visible;
          changed = true;
        }
      }
      if (!changed&&!layerEvidence) continue;
      for (const layer of layers) {
        const {mesh,near,indices,source}=layer;
        if(layer.qa){
          const shared=[];
          for(let i=0;i<indices.length;i++)if(indices[i].visible&&indices[i].hasDetail===near)shared.push(i);
          if(!staticLayerGeometryUploadHooksOK(mesh)){
            layer.lastShared=shared.slice();
            layerEvidence.fail('unknown-geometry-upload-hook',mesh.name);
            releaseStaticLayers();return false;
          }
          let result=layer.owner.valid()
            ?layer.plan?.select(shared,layer.selected,frusta,cameras&&cameras.length!==viewCount?0:viewCount,allowExtra)??{chosen:shared,eligible:false,reason:'unsupported-source',guardMs:0}
            :{chosen:shared,eligible:false,reason:'source-or-current-owner-changed',guardMs:0};
          if(result.reason==='source-or-current-owner-changed')layer.plan?.retire();
          if(!cameraCoherent&&result.reason!=='source-or-current-owner-changed')result={...result,chosen:shared,eligible:false,reason:'incoherent-final-camera'};
          let chosen=result.chosen;
          const sameChosen=layer.selected.length===chosen.length&&layer.selected.every((n,i)=>n===chosen[i]);
          layer.lastShared=shared.slice();
          const write=selection=>writeOwned(layer,selection);
          // Restore original shared order even if a stale compact witness
          // had the same nominal selection. Never copy from the live prefix.
          if((changed||!sameChosen||result.reason==='source-or-current-owner-changed'||result.reason==='source-check-exception')&&!write(chosen)){
            layerEvidence.fail('original-shared-owner-restoration-unavailable',mesh.name);
            releaseStaticLayers();return false;
          }
          let prefixVerified=layer.plan?.verify(chosen)??false;
          if(result.eligible&&!prefixVerified){
            layer.plan.retire();chosen=shared;
            if(!write(chosen)){layerEvidence.fail('original-shared-owner-restoration-unavailable',mesh.name);releaseStaticLayers();return false;}
            prefixVerified=layer.plan.verify(chosen);
            result={...result,eligible:false,reason:'compaction-postcheck-failed'};
          }
          layer.selected=chosen.slice();
          evidence.push({mesh:mesh.name,material:mesh.material.name,shared,chosen:layer.selected,sharedCount:shared.length,
            chosenCount:chosen.length,indices:layer.plan?.indexCount??null,eligible:result.eligible,reason:result.reason,
            guardMs:result.guardMs,guardBytes:layer.plan?.bytes??0,prefixVerified});
          continue;
        }
        if(!changed)continue;
        let count = 0;
        for (let i = 0; i < indices.length; i++) {
          // Use the coarse asset only if the corresponding detailed bay is
          // genuinely absent, never because it is far from the visitor.
          if (!indices[i].visible || indices[i].hasDetail !== near) continue;
          mesh.instanceMatrix.array.set(source.subarray(i * 16, i * 16 + 16), count++ * 16);
        }
        mesh.count = count;
        mesh.visible = count > 0;
        mesh.instanceMatrix.needsUpdate = true;
      }
    }
    if(layerEvidence)layerEvidence.recordLayers(evidence);
    return layerEvidence?true:undefined;
  };
  if(layerEvidence)update.releaseStaticLayers=releaseStaticLayers;
  if(layerEvidence)update.sealStaticLayers=()=>{
    for(const {layers} of groups.values())for(const layer of layers)if(layer.plan)layer.plan.seal(layer.selected);
  };
  update(new Vector3(0, 1.62, 0));
  return update;
}
