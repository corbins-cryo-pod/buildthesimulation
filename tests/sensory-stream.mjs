import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { events, SignalWindow, Playback } from '../src/lib/sensory/stream.js';
import { leadAt, record, crossings, recordingCSV } from '../src/lib/sensory/recording.js';
import { visionBlock, visionBlocks } from '../src/lib/sensory/vision.js';
import '../public/assets/vision-lab/v1/common/eye.js';
import '../public/assets/vision-lab/v1/phys/engine.js';
import '../public/assets/vision-lab/v1/phys/relay.js';

function block(start) {
  const b = events(1);
  b.emit(2, start, 1);
  b.emit(2, start + 499, 0);
  b.emit(0, start + 499, 2);
  b.emit(1, start + 999, 1);
  return b.finish(start, start + 1000, {
    v: { strideUs: 500, channels: 2, values: Float32Array.of(1, 2, 3, 4) },
  });
}
test('cursor owns [start,cursor), replay and eviction preserve source identity', () => {
  const w = new SignalWindow(3, 1000);
  for (let i = 0; i < 4; i++) w.append(block(i * 1000));
  assert.equal(w.seek(499), 499);
  assert.deepEqual([...w.last], [-Infinity, -Infinity, 0]);
  assert.deepEqual([...w.plane('v')], [1, 2]);
  assert.equal(w.plane('v', 499), undefined);
  w.seek(1501);
  assert.deepEqual([...w.last], [1499, 999, 1499]);
  assert.deepEqual([...w.kind], [2, 1, 0]);
  assert.deepEqual([...w.plane('v')], [3, 4]);
  const seen = [];
  w.visit(2, 499, 9000, (t, k) => seen.push([t, k]));
  assert.deepEqual(seen, [
    [499, 0],
    [1000, 1],
    [1499, 0],
  ]);
  const values = [];
  w.samples('v', 1, 500, (t, v) => values.push([t, v]));
  assert.deepEqual(values, [
    [500, 4],
    [1000, 2],
    [1500, 4],
  ]);
  w.seek(1000);
  assert.deepEqual([...w.last], [499, 999, 499]);
  assert.equal(w.seek(4500), 4000);
  assert.equal(w.start, 3000);
  assert.equal(w.blocks.length, 1);
  assert.equal(w.seek(0), 3000);
  assert.equal(w.last[0], -Infinity);
});
test('malformed signal blocks never replace good history', () => {
  const w = new SignalWindow(3);
  w.append(block(0));
  assert.throws(() => w.append(block(1001)), /discontinuous/);
  assert.throws(() => w.append({ ...block(1000), times: [1111, 1110, 1499, 1550] }), /order/);
  assert.throws(() => w.append({ ...block(1000), ids: [0, 0, 3, 0] }), /source/);
  assert.throws(
    () =>
      w.append({
        ...block(1000),
        signals: { q: { strideUs: 500, channels: 1, values: new Float32Array(4) } },
      }),
    /shape/,
  );
  assert.equal(w.end, 1000);
});
test('a delayed producer stalls the clock without accumulating playback debt', () => {
  const w = new SignalWindow(3),
    clock = new Playback(w, 0.125);
  w.append(block(0));
  clock.tick(0);
  assert.equal(clock.tick(2), 250);
  assert.equal(clock.tick(40), 1000);
  w.append(block(1000));
  assert.equal(clock.tick(41), 1125);
  clock.pause(true);
  assert.equal(clock.tick(53), 1125);
  clock.pause(false);
  assert.equal(clock.tick(104), 1125);
  assert.equal(clock.tick(105), 1250);
});
test('a movable contact reuses spikes, threshold changes crossings only', () => {
  const q = events();
  q.emit(0, 500);
  q.emit(1, 1000);
  q.emit(0, 3500);
  const w = new SignalWindow(2);
  w.append(q.finish(0, 7000));
  w.seek(7000);
  const xyz = [0, 0, 0, 1, 0, 0];
  const a = leadAt(xyz, [0, 0, 0]),
    b = leadAt(xyz, [1, 0, 0]);
  const one = record(w, a, 7000, -20),
    two = record(w, a, 7000, -80),
    three = record(w, b, 7000, -20);
  assert.deepEqual(one.samples, two.samples);
  assert.deepEqual(
    [one, two, three].map((r) => r.marks.length),
    [2, 0, 1],
  );
  assert.deepEqual(crossings([0, -21, 0, -22, 0, -23], -20, 4), [1, 5]);
  assert.deepEqual([...record(w, a, 2000, -20).samples], Array.from(one.samples.slice(-40)));
  const csv = recordingCSV([one, three], 100);
  assert.equal(csv.trim().split('\n').length, 139);
  assert.match(csv, /^time_us,E1_uV,E1_crossing,E2_uV,E2_crossing\n100,/);
});
test('retinal blocks keep graded samples distinct from spikes and omit duplicate endpoints', () => {
  const b = visionBlock(
    {
      n: 2,
      frames: 3,
      duration: 2,
      spikes: [[], [0, 0.125, 2]],
      voltages: Float32Array.of(1, 2, 3, 4, 5, 6),
    },
    4000,
  );
  assert.deepEqual([...b.times], [4000, 4125]);
  assert.deepEqual([...b.ids], [1, 1]);
  assert.deepEqual([...b.signals.voltage.values], [1, 2, 3, 4]);
  const trial = {
    n: 2,
    frames: 4,
    duration: 3,
    spikes: [
      [1, 2],
      [0, 3],
    ],
    voltages: Float32Array.of(1, NaN, 3, 4, 5, 6, 7, 8),
  };
  const two = [...visionBlocks(trial, 1200, 2)];
  assert.deepEqual([...two[0].times], [1200, 2200]);
  assert.deepEqual([...two[1].times], [3200]);
  assert.equal(two[1].end, 4200);
  assert.ok(Number.isNaN(two[0].signals.voltage.values[1]));
});
test('existing Vision Laboratory solver → shared clock, every timestamp and cell voltage', () => {
  const root = new URL('../public/assets/vision-lab/v1/data/', import.meta.url);
  const read = (name) => readFileSync(new URL(name, root));
  const { file, chunks } = JSON.parse(read('manifest.json')).graph;
  const graph = JSON.parse(
    gunzipSync(Buffer.concat(Array.from({ length: chunks }, (_, i) => read(file + '-' + i + '.bin')))),
  );
  const P = globalThis.PathLab;
  const { trial } = P.solve(graph, { ...P.defaults, stim: 'F' });
  const w = new SignalWindow(trial.n, trial.duration * 1000);
  let events = 0;
  for (const b of visionBlocks(trial)) {
    w.append(b);
    w.seek(w.end);
    events += b.ids.length;
  }
  assert.ok(trial.n > 9000 && events > 0);
  let count = 0;
  for (let i = 0; i < trial.n; i++) {
    const seen = [];
    w.visit(i, 0, w.end, (t) => seen.push(t));
    const ref = Array.from(trial.spikes[i] || [], (ms) => Math.round(ms * 1e3)).filter((t) => t < w.end);
    assert.deepEqual(seen, ref);
    count += ref.length;
  }
  assert.equal(count, events);
  const strideUs = (trial.duration * 1000) / (trial.frames - 1);
  for (const [key, array] of Object.entries({
    voltage: trial.voltages,
    light: trial.light,
    activity: trial.values,
    release: trial.release,
  })) {
    for (let j = 0; j < trial.frames - 1; j++) {
      assert.deepEqual(w.plane(key, j * strideUs), array.subarray(trial.n * j, trial.n * (j + 1)));
    }
  }
  console.log('Retinal trial', trial.n, 'cells', count, 'spikes', trial.frames - 1, 'graded frames');
});
