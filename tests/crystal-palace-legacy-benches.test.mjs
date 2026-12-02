import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { Box3, BufferGeometry, Group, Mesh, Vector3 } from 'three';
import { hideLegacyBenchMeshes } from '../src/lib/crystal-palace/legacy-bench-removal.js';

const base = new URL('../public/models/crystal-palace-vr/', import.meta.url);

// Reconstitute the actual draw bounds and ownership tree without decompressing
// GPU buffers, loading textures, or substituting approximate bench positions.
function assetNodes(filename) {
  const bytes = readFileSync(new URL(filename, base));
  const gltf = JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
  const scene = new Group(), furnishings = [], equipment = [];
  function node(index, owned) {
    const record = gltf.nodes[index];
    const group = new Group();
    Object.assign(group.userData, record.extras);
    owned ||= !!group.userData.equipmentId;
    if (record.translation) group.position.fromArray(record.translation);
    if (record.scale) group.scale.fromArray(record.scale);
    if (record.rotation) group.quaternion.fromArray(record.rotation);
    if (record.mesh !== undefined) {
      for (const primitive of gltf.meshes[record.mesh].primitives) {
        const bounds = gltf.accessors[primitive.attributes.POSITION];
        const geometry = new BufferGeometry();
        geometry.boundingBox = new Box3(new Vector3(...bounds.min), new Vector3(...bounds.max));
        const mesh = new Mesh(geometry);
        group.add(mesh);
        (owned ? equipment : furnishings).push(mesh);
      }
    }
    for (const child of record.children ?? []) group.add(node(child, owned));
    return group;
  }
  for (const root of gltf.scenes[gltf.scene ?? 0].nodes) scene.add(node(root, false));
  return {scene, furnishings, equipment};
}

test('legacy furniture is hidden in overview and every detailed tile; instrument draws keep their visibility', () => {
  const tiles = readdirSync(new URL('equipment-grab/', base)).filter(p => p.endsWith('.glb'));
  let total = 0;
  for (const file of ['machines-grab.glb', ...tiles.map(name => 'equipment-grab/' + name)]) {
    const {scene, furnishings, equipment} = assetNodes(file);
    const invisible = equipment[0];
    if (invisible) invisible.visible = false;
    hideLegacyBenchMeshes(scene);
    assert.ok(furnishings.every(mesh => !mesh.visible), file);
    assert.ok(equipment.every(mesh => mesh.visible === (mesh !== invisible)), file);
    total += furnishings.length;
  }
  assert.ok(total > 0);
});
