import test from 'node:test';
import assert from 'node:assert/strict';
import { MODEL_VERSION, createSimulation, stepSimulation } from '../src/lib/cell-growth/engine.js';
import { createCulture, summarize, stepCulture, transfer } from '../src/lib/crystal-palace/culture/model.js';
import { createMicroscope, fieldRequest } from '../src/lib/crystal-palace/culture/microscope.js';
import { createFieldSolver } from '../src/lib/crystal-palace/culture/microscope-field.js';

test('dish attachment gates the solver, and mixed media and growth drive native Cell Behavior geometry', () => {
  const state = createCulture();
  const dish = () => ({ ...summarize(state, 'dish'), id: 'dish' });
  assert.equal(fieldRequest(dish()), null);
  stepCulture(state, 6, { warming: 'vial' });
  for (const from of ['vial', 'support']) {
    assert.ok(transfer(state, from, 'pipette').ok);
    assert.ok(transfer(state, 'pipette', 'dish').ok);
  }
  assert.equal(fieldRequest(dish()), null);
  stepCulture(state, 4, { incubating: ['dish'] });
  const summary = dish();
  const job = fieldRequest(summary);
  assert.ok(job.target > 8);
  assert.equal(job.cellCount, 3);
  const solve = createFieldSolver();
  const field = solve(job);
  assert.equal(field.version, MODEL_VERSION);
  assert.equal(field.stepCount, 8);
  assert.equal(field.config.adhesion, summary.adhesion);
  assert.equal(field.config.membraneSupply, summary.support);
  const reference = createSimulation({ ...field.config });
  stepSimulation(reference, field.stepCount * reference.config.dtHours);
  assert.deepEqual(field.segments, reference.segments);
  assert.deepEqual(field.cells[0].membrane.vertices, reference.cells[0].membrane.vertices);
  assert.deepEqual(dish(), summary);
});

test('two dishes retain independent fields and a reset cannot replay a future image', () => {
  const solve = createFieldSolver();
  const d = { id: 'dish', attached: 1, adhesion: .7, support: 1, growth: .02 };
  const first = solve(fieldRequest(d));
  const second = solve(fieldRequest({ ...d, id: 'control' }));
  assert.notEqual(first, second);
  assert.deepEqual(first.segments, second.segments);
  assert.equal(solve(fieldRequest(d)), first);
  assert.notEqual(solve(fieldRequest({ ...d, adhesion: .1 })), first);
  const reset = solve(fieldRequest({ ...d, id: 'control', growth: 0 }));
  assert.notEqual(reset, second);
  assert.equal(reset.stepCount, 0);
});

test('the display starts lazily, bounds requests, rejects stale frames and releases bitmaps', t => {
  const jobs = [], images = [];
  let worker;
  const ctx = new Proxy({ drawImage: image => images.push(image) }, { get: (o, k) => o[k] ?? (() => {}) });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  globalThis.Worker = class {
    constructor() { worker = this; }
    postMessage(job) { jobs.push(job); }
    terminate() { this.stopped = true; }
    finish(job) {
      const image = { close() { this.closed = true; } };
      this.onmessage({ data: { key: job.key, step: job.target, cells: 1, tips: 4, image } });
      return image;
    }
  };
  t.after(() => { delete globalThis.document; delete globalThis.Worker; });
  const display = createMicroscope();
  display.update(null, .3);
  assert.equal(worker, undefined);
  const a = { id: 'dish', cells: 4, attached: 1, clumps: 0, growth: .01, adhesion: .5, support: .5 };
  const b = { ...a, id: 'control' };
  display.update(a, .3);
  display.update(b, .3);
  assert.equal(jobs.length, 1);
  assert.equal(worker.finish(jobs[0]).closed, true);
  display.update(b, .3);
  const image = worker.finish(jobs[1]);
  assert.equal(display.update(b, .3), true);
  assert.deepEqual(images, [image]);
  assert.equal(display.update(b, .3), false);
  assert.equal(jobs.length, 2);
  display.dispose();
  assert.equal(worker.stopped, true);
  assert.equal(image.closed, true);
  assert.equal(display.update(a, .3), false);
});

test('accessory trays accept the mapped sample class and all six displays react to seating', async t => {
  const { createReaders } = await import('../src/lib/crystal-palace/culture/readers.js');
  const { makeBench, canSeat, names } = await import('../src/lib/crystal-palace/culture/bench.js');
  const { Vector3 } = await import('three');
  globalThis.document = { createElement() {
    const labels = [];
    const ctx = new Proxy({ fillText: s => labels.push(s) }, { get: (o,k) => o[k] ?? (() => {}) });
    return { getContext: () => ctx, labels };
  }};
  t.after(() => { delete globalThis.document; });
  const stations = {}, slots = [], bench = makeBench();
  const devices = createReaders({ stations, slots });
  const samples = { scope:'dish', timeLapse:'control', imager:'dish', reader:'control', counter:'vial', cold:'matrix' };
  assert.deepEqual(slots.map(s => s.id).sort(), Object.keys(samples).sort());
  assert.equal(devices.screens.length, 6);
  for (const {id, anchor} of slots) {
    assert.ok(canSeat(bench,samples[id],id).ok);
    const point = anchor.getWorldPosition(new Vector3());
    if (id === 'cold') assert.ok(point.x > .58 && Math.abs(point.z) < 1e-6);
    else assert.ok(point.z > .17);
  }
  devices.update(id => summarize(bench.model,samples[id]),.25);
  for (const {id, canvas, mesh} of devices.screens) {
    assert.equal(mesh.material.map.image,canvas);
    assert.ok(canvas.labels.includes(id==='scope' ? 'CULTURE A' : names[samples[id]]));
    if (id==='counter') assert.ok(canvas.labels.includes(240));
    if (id==='cold') assert.ok(canvas.labels.includes('8 / 8'));
    if (id==='reader') assert.ok(canvas.labels.includes('Carrier'));
  }
  devices.update(() => null,.25);
  assert.ok(devices.screens[0].canvas.labels.includes('STANDBY'));
  devices.dispose();
});
