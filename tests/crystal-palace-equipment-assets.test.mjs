import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import test from 'node:test';

const assets = new URL('../public/models/crystal-palace-vr/', import.meta.url);

async function gltf(filename) {
  const bytes = await readFile(new URL(filename, assets));
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  return JSON.parse(bytes.toString('utf8', 20, 20 + bytes.readUInt32LE(12)));
}

// An authored movement is expressed in the palace's coordinate system. Both
// independently streamed representations must expose the same neutral pivots.
function inventory(doc, start) {
  const items = new Map();
  function visit(index, station = null, part = null, transformed = false) {
    const node = doc.nodes[index];
    const data = node.extras ?? {};
    transformed ||= !!(node.matrix || node.translation || node.rotation || node.scale);
    if (data.equipmentId) {
      assert.equal(station, null, 'overlapping ownership of equipment');
      assert.equal(transformed, false, 'station root must be world-aligned at rest');
      assert.ok(!items.has(data.equipmentId), data.equipmentId);
      station = { metadata: data, parts: {}, bodyTriangles: 0 };
      items.set(data.equipmentId, station);
      assert.equal(data.equipmentBounds.length, 6);
      assert.equal(data.equipmentBasis.length, 16);
      assert.ok(data.equipmentLabel.length > 0);
    }
    if (data.equipmentPart) {
      assert.ok(station, 'moving part must belong to its instrument');
      assert.equal(transformed, false, 'part root must use the registered pivot coordinate system');
      assert.equal(part, null);
      const spec = data.equipmentPartSpec;
      assert.ok(!Object.hasOwn(station.parts, data.equipmentPart));
      assert.equal(spec.key, data.equipmentPart);
      assert.ok(spec.min < spec.max);
      assert.ok(Math.abs(Math.hypot(...spec.axis) - 1) < 1e-4);
      part = { spec, triangles: 0 };
      station.parts[data.equipmentPart] = part;
    }
    if (station && node.mesh != null) {
      for (const primitive of doc.meshes[node.mesh].primitives) {
        const count = doc.accessors[primitive.indices].count / 3;
        if (part) part.triangles += count;
        else station.bodyTriangles += count;
      }
    }
    for (const child of node.children ?? []) visit(child, station, part, transformed);
  }
  for (const index of start) visit(index);
  return items;
}

test('every registered instrument and its operative geometry can be grabbed in both equipment levels', async () => {
  const overview = await gltf('machines-grab.glb');
  const all = new Set();
  for (const rootIndex of overview.scenes[overview.scene].nodes) {
    const tile = overview.nodes[rootIndex];
    const near = await gltf(`equipment-grab/${tile.extras.equipmentCell}.glb`);
    const distant = inventory(overview, [rootIndex]);
    const detailed = inventory(near, near.scenes[near.scene].nodes);
    assert.deepEqual([...distant.keys()].sort(), [...detailed.keys()].sort());
    for (const [id, low] of distant) {
      assert.ok(!all.has(id), `duplicate station ${id}`);
      all.add(id);
      const high = detailed.get(id);
      assert.deepEqual(high.metadata, low.metadata);
      assert.ok(low.bodyTriangles > 0 && high.bodyTriangles > 0, id);
      assert.deepEqual(Object.keys(low.parts).sort(), Object.keys(high.parts).sort());
      for (const [key, part] of Object.entries(low.parts)) {
        assert.deepEqual(high.parts[key].spec, part.spec);
        assert.ok(part.triangles > 0 && high.parts[key].triangles > 0, `${id} ${key}`);
      }
    }
  }
  const catalogue = JSON.parse(await readFile(new URL('../src/data/equipment-revisions.generated.json', import.meta.url)));
  assert.deepEqual([...all].sort(), catalogue.records.map(record => record.id).sort());
  const everyStation = inventory(overview, overview.scenes[overview.scene].nodes);
  const mechanisms = JSON.parse(await readFile(new URL('../src/lib/crystal-palace/equipment-parts.json', import.meta.url)));
  for (const [id, station] of everyStation) {
    const registered = mechanisms[id] ?? {};
    assert.deepEqual(Object.keys(station.parts).sort(), Object.keys(registered).sort(), id);
    for (const [key, spec] of Object.entries(registered)) {
      assert.deepEqual(station.parts[key].spec, { key, ...spec });
    }
  }
  assert.ok(everyStation.get('02-03').parts.loading_window.triangles > 0);
  assert.ok(everyStation.get('02-02').parts.contact_lever.triangles > 0);
});
