import { Box3 } from 'three';

// The equipment exporter packs static furniture as anonymous sibling meshes,
// sometimes batching several benches into one draw. The three original bands
// are the steel frame/worktop, rubber feet, and flush station ID plates (metres).
// Mesh quantization and overview simplification can shift a bound by ~2 mm.
const furnitureBands = [[.054, .9], [0, .052], [.8685, .8915]];
const tolerance = .003;

export function hideLegacyBenchMeshes(equipmentScene) {
  equipmentScene.updateWorldMatrix(true, true);
  const box = new Box3();
  function visit(node) {
    if (node.userData.equipmentId || node.userData.equipmentPart) return;
    if (node.isMesh) {
      const geometry = node.geometry;
      if (!geometry.boundingBox) geometry.computeBoundingBox();
      box.copy(geometry.boundingBox).applyMatrix4(node.matrixWorld);
      if (furnitureBands.some(([bottom, top]) =>
        Math.abs(box.min.y - bottom) <= tolerance && Math.abs(box.max.y - top) <= tolerance)) {
        node.visible = false;
      }
    }
    for (const child of node.children) visit(child);
  }
  visit(equipmentScene);
}
