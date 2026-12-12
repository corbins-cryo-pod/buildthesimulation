import { Box3, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three';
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

export function createArchitectureDetail(scene) {
  installBayCastings(scene);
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
    group.layers.push({ mesh, near: tier === 'Near', indices, source: mesh.instanceMatrix.array.slice() });
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  });
  // Always display the detailed architecture, regardless of eye distance.
  // Preserve stereo-aware view-frustum culling and independent shadow proxies.
  // Keep the eye argument for compatibility with the room animation loop.
  const update = (_eye, viewCamera) => {
    const cameras = viewCamera?.isArrayCamera ? viewCamera.cameras : null;
    const viewCount = cameras ? Math.min(2, cameras.length) : viewCamera ? 1 : 0;
    for (let i = 0; i < viewCount; i++) {
      const view = cameras ? cameras[i] : viewCamera;
      frusta[i].setFromProjectionMatrix(viewProjection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse), view.coordinateSystem);
    }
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
      if (!changed) continue;
      for (const { mesh, near, indices, source } of layers) {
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
  };
  update(new Vector3(0, 1.62, 0));
  return update;
}
