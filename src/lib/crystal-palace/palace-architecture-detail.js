import { Box3, DynamicDrawUsage, Frustum, Matrix4, Vector3 } from 'three';

// The six repeating sections use the original Blender bay rotations. Match every
// material in both mesh tiers to the same physical bay, including the four doors.
const sections = {
  Door:     { radius: 15.18, bottom: 0,     top: 7.71,  range: 7, bounds: [-1.49, 0, 15.0, 1.37, 7.72, 16.31] },
  Window:   { radius: 15.18, bottom: 0,     top: 7.71,  range: 7, bounds: [-1.49, 0, 15.0, 1.37, 7.72, 15.58] },
  Shoulder: { radius: 14.20, bottom: 7.59,  top: 9.42,  range: 6, bounds: [-1.44, 7.58, 13.34, 1.34, 9.43, 15.29] },
  Gallery:  { radius: 11.75, bottom: 8.64,  top: 10.44, range: 6, bounds: [-1.29, 8.63, 10.84, 1.19, 10.45, 13.55] },
  Upper:    { radius: 13.49, bottom: 9.40,  top: 16.86, range: 7, bounds: [-1.33, 9.39, 13.32, 1.22, 16.87, 13.84] },
  Dome:     { radius: 9.00,  bottom: 16.18, top: 21.51, range: 9, bounds: [-1.21, 16.17, 1.47, 1.19, 21.52, 13.49] }
};

export function createArchitectureDetail(scene) {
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
        group.bays.set(bay, { x: geometry.radius * Math.sin(azimuth), z: geometry.radius * Math.cos(azimuth), bounds });
      }
      indices.push(group.bays.get(bay));
    }
    group.layers.push({ mesh, near: tier === 'Near', indices, source: mesh.instanceMatrix.array.slice() });
    mesh.instanceMatrix.setUsage(DynamicDrawUsage);
  });
  const update = (eye, viewCamera) => {
    const cameras = viewCamera?.isArrayCamera ? viewCamera.cameras : null;
    const viewCount = cameras ? Math.min(2, cameras.length) : viewCamera ? 1 : 0;
    for (let i = 0; i < viewCount; i++) {
      const view = cameras ? cameras[i] : viewCamera;
      frusta[i].setFromProjectionMatrix(viewProjection.multiplyMatrices(view.projectionMatrix, view.matrixWorldInverse), view.coordinateSystem);
    }
    for (const { geometry, layers, bays } of groups.values()) {
      const dy = Math.max(0, geometry.bottom - eye.y, eye.y - geometry.top);
      let changed = false;
      for (const bay of bays.values()) {
        const dx = bay.x - eye.x, dz = bay.z - eye.z;
        const range = geometry.range + (bay.close ? .65 : 0);
        const close = dx * dx + dy * dy + dz * dz < range * range;
        const visible = viewCount === 0 || frusta[0].intersectsBox(bay.bounds)
          || (viewCount === 2 && frusta[1].intersectsBox(bay.bounds));
        if (close !== bay.close || visible !== bay.visible) {
          bay.close = close;
          bay.visible = visible;
          changed = true;
        }
      }
      if (!changed) continue;
      for (const { mesh, near, indices, source } of layers) {
        let count = 0;
        for (let i = 0; i < indices.length; i++) {
          if (!indices[i].visible || indices[i].close !== near) continue;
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
