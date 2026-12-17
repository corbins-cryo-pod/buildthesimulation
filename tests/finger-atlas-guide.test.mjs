import test from 'node:test';
import assert from 'node:assert/strict';
import { createAtlasModel } from '../src/lib/finger-atlas-v4/model.mjs';
import {
  conductionMs,
  describeRoute,
  itinerary,
  peripheralDistance,
  plateFor,
  routeForRegion,
} from '../src/lib/finger-atlas-v4/guide.mjs';
import { readFileSync } from 'node:fs';

const model = createAtlasModel();
const cells = new Map(model.cells.map((c) => [c.id, c]));
const examples = (kind) => model.routes.filter((route) => route.kind === kind);
const plateNumbers = new Set(
  JSON.parse(
    readFileSync(new URL('../src/data/finger-atlas-comparisons.json', import.meta.url)),
  ).comparisons.map((c) => c.number),
);

test('each guided pathway advances along a directed connection or stays on its axon', () => {
  for (const route of model.routes) {
    const { steps } = itinerary(route, cells);
    for (const [i, step] of steps.entries()) {
      assert.ok(step.title && step.copy && step.tag, route.id);
      assert.doesNotMatch(step.copy + step.title + step.tag, /undefined|null|NaN/);
      if (step.plate) {
        assert.ok(plateNumbers.has(step.plate));
        assert.ok(plateFor(step).endsWith('#plate-' + step.plate));
      } else assert.equal(plateFor(step), null);
      if (!i || steps[i - 1].cellId === step.cellId) continue;
      assert.ok(
        route.connections.some((e) => e.from === steps[i - 1].cellId && e.to === step.cellId),
        route.id,
      );
    }
    assert.equal(
      steps[0].region,
      route.kind === 'motor' ? 'cortex' : route.kind === 'proprioception' ? 'proprio' : 'tip',
    );
    assert.equal(steps.at(-1).region, route.kind === 'motor' ? 'nmj' : 'cortex');
  }
});

test('cervical and medullary crossings remain distinct and side branches stay local', () => {
  for (const route of model.routes) {
    const { steps } = itinerary(route, cells);
    const crosses = steps.filter((step) => step.tag.includes('→'));
    assert.equal(crosses.length, 1);
    assert.equal(crosses[0].region, route.kind === 'pain' ? 'spinal' : 'medulla');
    assert.equal(crosses[0].tag, route.kind === 'motor' ? 'Left → right' : 'Right → left');
    const local = steps.filter((step) => step.sideBranch);
    if (route.kind === 'proprioception') {
      assert.equal(local.length, 1);
      assert.equal(local[0].region, 'spinal');
      const collateral = local[0].sideBranch.cellId;
      assert.ok(route.connections.some((e) => e.from === local[0].cellId && e.to === collateral));
      assert.ok(!steps.some((step) => step.cellId === collateral));
    } else assert.equal(local.length, 0);
  }
});

test('the touch estimate stops at the peripheral T-junction and ignores the soma stem and CNS', () => {
  const fake = {
    type: 'merkel',
    tJunction: [3, 4, 12],
    branches: [
      {
        role: 'stem',
        points: [
          [999, 88, 22],
          [3, 4, 12],
        ],
      },
      {
        role: 'axon',
        points: [
          [0, 0, 0],
          [3, 4, 0],
          [3, 4, 12],
          [200, 200, 200],
        ],
      },
    ],
  };
  assert.equal(peripheralDistance(fake), 17);
  assert.equal(conductionMs(fake, 50), 17 / 50);
  assert.throws(() => peripheralDistance({ ...fake, tJunction: [1, 2, 3] }));
  for (const speed of [35.9, 73.1, 0, null, NaN, Infinity])
    assert.throws(() => conductionMs(fake, speed), RangeError);
  for (const route of model.routes) {
    const cell = cells.get(route.cellIds[0]);
    if (route.kind !== 'touch') {
      assert.throws(() => conductionMs(cell, 58.7), RangeError);
      continue;
    }
    const mm = peripheralDistance(cell);
    assert.ok(mm > 600 && mm < 1000);
    assert.equal(conductionMs(cell, 58.7), mm / 58.7);
    assert.ok(conductionMs(cell, 73) < conductionMs(cell, 36));
  }
});

test('the station selector keeps compatible fiber identities, including multiple spinal stops', () => {
  for (const route of model.routes) {
    const info = describeRoute(route, cells);
    assert.ok(Number.isInteger(info.number) && info.number > 0);
    assert.ok(info.name);
    for (const region of ['overview', 'hand', 'arm', ...route.landmarks.map((m) => m.region)])
      assert.equal(routeForRegion(model, route.id, region).id, route.id);
  }
  assert.equal(routeForRegion(model, 'unknown', 'nmj').kind, 'motor');
  assert.equal(routeForRegion(model, null, 'proprio').kind, 'proprioception');
  assert.equal(routeForRegion(model, examples('motor')[0].id, 'drg').kind, 'touch');
  assert.equal(routeForRegion(model, 'unknown', 'unknown').id, model.routes[0].id);
});
