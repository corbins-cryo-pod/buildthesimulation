import test from 'node:test';
import assert from 'node:assert/strict';
import { createAtlasModel } from '../src/lib/finger-atlas-v4/model.mjs';
import { wristSection, wristNeighbors } from '../src/lib/finger-atlas-v4/wrist-section.mjs';

const model = createAtlasModel();
const { fibers, yMm } = wristSection(model);

test('the wrist section includes exactly the index cutaneous sample and preserves route identities', () => {
  assert.equal(yMm, -432);
  assert.equal(fibers.filter(f => f.kind === 'touch').length, 52);
  assert.equal(fibers.filter(f => f.kind === 'pain').length, 8);
  assert.equal(new Set(fibers.map(f => f.cellId)).size, 60);
  for (const f of fibers) {
    const route = model.routes.find(r => r.id === f.routeId);
    assert.equal(route.cellIds[0], f.cellId);
    assert.equal(route.kind, f.kind);
    assert.ok(Math.hypot(f.x, f.z) < 190, f.cellId+' outside the plotted field');
  }
  assert.deepEqual(model, createAtlasModel());
});

test('the section cuts actual axons in one plane, independent of segment direction or off-plane landmarks', () => {
  const sample = createAtlasModel();
  sample.regions = [{ id:'nerve', center:[100, 10, 20] }];
  sample.routes = [sample.routes[0]];
  const cell = sample.cells.find(c => c.id === sample.routes[0].cellIds[0]);
  const line = cell.branches.find(b => b.role === 'axon');
  line.points = [[99, 4, 18], [101.25, 12, 21]];
  const [cut] = wristSection(sample).fibers;
  assert.equal(cut.x, 687.5);
  assert.equal(cut.z, 250);
  line.points.reverse();
  assert.deepEqual(wristSection(sample).fibers, [cut]);
  line.points = [[99, 12, 18], [101.25, 14, 21]];
  assert.deepEqual(wristSection(sample).fibers, []);
});

test('nearest fibers and distances agree with an exhaustive pairwise comparison for every route', () => {
  for (const f of fibers) {
    const result = wristNeighbors(fibers, f);
    const distances = fibers.filter(b => b !== f)
      .map(b => Math.sqrt((f.x - b.x) ** 2 + (f.z - b.z) ** 2)).sort((a, b) => a-b);
    assert.equal(result.length, 59);
    for (const [i, pair] of result.entries()) {
      assert.ok(Math.abs(pair.distanceUm - distances[i]) < 1e-9);
      assert.notEqual(pair.fiber.routeId, f.routeId);
    }
  }
  const neighbors = wristNeighbors(fibers, fibers[0]);
  assert.equal(neighbors[0].fiber.cellId, 'sensory-009');
  assert.equal(neighbors[0].distanceUm.toFixed(1), '29.2');
  assert.equal(neighbors.filter(n => n.distanceUm <= 50).length, 4);
});

test('reversing the route list does not alter a chosen fiber’s geometric nearest neighbor', () => {
  const reversed = [...fibers].reverse();
  for (const f of fibers) assert.deepEqual(wristNeighbors(reversed, { ...f })[0], wristNeighbors(fibers, f)[0]);
});
