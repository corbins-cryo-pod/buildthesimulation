import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D } from '../src/lib/cochlea-lab/data.js';
import { FIBERS, runTrial, fiberAt } from '../src/lib/cochlea-lab/science/trial.js';
import { hearing } from '../src/lib/cochlea-lab/science/hearing.js';
import {
  makeStream,
  band,
  traits,
  frequency,
  sources,
  sweepHz,
  stimulus,
  initial,
  populationCSV,
} from '../src/lib/cochlea-lab/live/model.js';
import { anatomy, pathAt, pointAt } from '../src/lib/cochlea-lab/live/anatomy.js';
import { SignalWindow } from '../src/lib/sensory/stream.js';
D.fibers = readFileSync(new URL('../public/assets/cochlea-lab/v1/fibers.bin', import.meta.url));
test('the organ uses every stored fiber endpoint and all four receptor rows', () => {
  const a = anatomy(D.fibers);
  assert.equal(a.contacts.length, 16);
  assert.equal(a.soma.length, 3 * FIBERS);
  assert.equal(a.points.length, 3 * (3500 + 12000));
  const site = new Set(),
    classes = [0, 0, 0];
  for (let i = 0; i < FIBERS; i++) {
    const p = pointAt(a.soma, i);
    if (!p.every(Number.isFinite) || p.some((v, j) => v !== D.fibers.readFloatLE(i * 48 + 36 + j * 4)))
      assert.fail('Incorrect G' + (i + 1));
    site.add(p.join('/'));
    classes[traits(i).group]++;
    if (i % 9 === 8) {
      assert.deepEqual(classes, [5, 2, 2]);
      classes.fill(0);
    }
  }
  assert.equal(site.size, FIBERS);
  assert.ok(a.points.every(Number.isFinite));
  assert.equal(a.length.length, 15500);
  for (const c of a.contacts) {
    assert.ok(c.near.id >= 0 && c.near.id < FIBERS);
    assert.deepEqual(pathAt(a.paths, c.near.id)[3], pointAt(a.soma, c.near.id));
  }
  assert.throws(() => anatomy(D.fibers.subarray(1)), /coordinates/);
});
test('acoustics across worker boundaries reproduce the isolated continuous solve exactly', () => {
  const sound = Float32Array.from({ length: 32 * 64 }, (_, j) =>
    j >= 32 * 32 ? 0 : 0.03 * Math.sin((2 * Math.PI * 1200 * j) / 32000),
  );
  const ear = { ohc: 0.82, ihc: 0.91 };
  const carry = {},
    ref = hearing(sound, ear);
  for (const [lo, hi] of [
    [0, 8],
    [8, 32],
    [32, 40],
    [40, 64],
  ]) {
    const part = hearing(sound.subarray(lo * 32, hi * 32), ear, carry);
    for (const key of [
      'stapes',
      'stapesDisplacement',
      'bm',
      'shearVelocity',
      'bundle',
      'receptor',
      'calcium',
      'release',
    ]) {
      const n = ref[key].length / 64;
      assert.deepEqual(part[key], ref[key].subarray(lo * n, hi * n), key);
    }
    if (lo === 32) assert.ok(part.bm.some(Boolean), 'membrane motion carries into silence');
  }
});
test('changing worker chunk sizes preserves exact timestamps, trigger labels and voltages', () => {
  const ref = makeStream().next(64),
    split = makeStream();
  let j = 0;
  for (const duration of [7, 9, 15, 1, 32]) {
    const b = split.next(duration),
      stop = j + b.ids.length;
    for (const key of ['ids', 'tags', 'times']) assert.deepEqual(b[key], ref[key].subarray(j, stop), key);
    for (const [key, { values }] of Object.entries(b.signals)) {
      const arr = ref.signals[key].values;
      assert.deepEqual(
        values,
        arr.subarray((b.start * arr.length) / ref.end, (b.end * arr.length) / ref.end),
        key,
      );
    }
    j = stop;
  }
  assert.equal(j, ref.ids.length);
  assert.notDeepEqual(makeStream({ seed: 6 }).next(1).times, ref.times.slice(0, 200));
});
test('quiet resting modes are distinct and disappear when spontaneous drive is disabled', () => {
  const source = makeStream({ signal: 'silence' }),
    groups = [0, 0, 0];
  const b = source.next(240);
  assert.ok(b.tags.every((k) => k === 0));
  assert.ok(!b.signals.release.values.some(Boolean));
  for (const id of b.ids) groups[traits(id).group]++;
  const means = groups.map((n, k) => n / (k === 0 ? 17500 : 7000) / 0.24);
  console.log('Quiet mean output spikes/s by class', means.map((x) => x.toFixed(3)).join(', '));
  assert.ok(
    means[0] > 40 && means[0] < 70 && means[1] > 2 && means[1] < 15 && means[2] > 0.08 && means[2] < 0.55,
  );
  assert.equal(makeStream({ signal: 'silence', baseline: false }).next().ids.length, 0);
});
test('the characteristic-frequency map tracks acoustic tuning and hair-cell loss', () => {
  for (const hz of [500, 1000, 4000]) {
    const options = { hz, signal: 'tone', baseline: false };
    const counts = new Uint32Array(140);
    const normal = makeStream(options).next(112);
    for (const id of normal.ids) counts[band(id)]++;
    const center = counts.indexOf(Math.max(...counts));
    const peak = frequency(center * 225 + 112);
    console.log('Tone and peak in Hz', hz, Math.round(peak));
    assert.ok(Math.abs(Math.log2(peak / hz)) < 0.35);
    const damaged = makeStream({ ...options, condition: 'residual', lesionHz: hz, ihc: 0 }).next(112);
    assert.ok(!damaged.ids.some((i) => band(i) === band(fiberAt(hz))));
    assert.ok(normal.ids.length > damaged.ids.length);
  }
});
test('implant pulses and each individual fiber match the 320 ms evoked reference', () => {
  const settings = {
    signal: 'silence',
    condition: 'implant',
    strategy: 'single',
    rate: 200,
    amp: 220,
    nerve: 0.91,
  };
  const ref = runTrial(settings),
    stream = makeStream(settings);
  const w = new SignalWindow(FIBERS);
  for (let i = 0; i < 20; i++) w.append(stream.next());
  w.seek(w.end);
  const emitted = ref.responses.implant;
  assert.deepEqual(stream.alive, ref.alive);
  assert.ok(emitted.total > 0);
  assert.deepEqual(
    w.blocks.flatMap((b) => b.pulses),
    ref.pulses.map((p) => Math.round(p.timeMs * 1000 + ref.cfg.width)),
  );
  let total = 0;
  for (let i = 0; i < FIBERS; i++) {
    let j = emitted.offsets[i];
    w.visit(i, 0, w.end, (t, tag) => {
      if (tag !== 2 || t !== emitted.spikes[j++] >>> 1) assert.fail('Disagreement at fiber ' + i);
      total++;
    });
    assert.equal(j, emitted.offsets[i + 1]);
  }
  assert.equal(total, emitted.total);
  console.log('Matched pulses', ref.pulses.length, 'matched spikes', total);
});
test('both inputs share refractory state, no surviving axons means no spikes', () => {
  const cfg = { condition: 'combined', signal: 'tone', rate: 577, amp: 330 };
  const source = makeStream(cfg);
  const last = new Float64Array(FIBERS).fill(-Infinity),
    seen = new Set(),
    w = new SignalWindow(FIBERS);
  for (let j = 0; j < 6; j++) {
    const b = source.next(17);
    w.append(b);
    for (let k = 0; k < b.ids.length; k++) {
      const id = b.ids[k];
      if (b.times[k] - last[id] < 330) assert.fail('Refractory violation');
      last[id] = b.times[k];
      seen.add(b.tags[k]);
    }
  }
  assert.equal(seen.size, 3);
  assert.equal(makeStream({ ...cfg, nerve: 0 }).next(10).ids.length, 0);
  const single = makeStream({ condition: 'implant', train: false });
  assert.equal(single.next().ids.length, 0);
  assert.ok(single.trigger());
  const b = single.next();
  assert.deepEqual(b.pulses, [16040]);
  assert.ok(b.ids.length > 0);
  assert.equal(single.next().ids.length, 0);
});
test('stimulus choices and invalid ranges', () => {
  for (const signal of sources) {
    const s = makeStream({ signal }, Float32Array.of(1, -1, 0.2, -0.2));
    assert.ok(s.next(2).signals.bm.values.every(Number.isFinite));
  }
  assert.equal(sweepHz(0), 6400);
  assert.equal(sweepHz(800000), 160);
  assert.ok(Math.abs(stimulus(initial, 1.6 - 1e-9) - stimulus(initial, 1.6)) < 0.0001);
  for (const cfg of [
    { signal: 'file' },
    { signal: 'bogus' },
    { contact: 16 },
    { rate: 0 },
    { muted: [3500] },
    { nerve: 2 },
  ]) {
    assert.throws(() => makeStream(cfg), RangeError);
  }
  assert.throws(() => makeStream().next(-1), RangeError);
});

test('whole-population export includes silent fibers, excludes future events and conserves every trigger', () => {
  const source = makeStream({ condition: 'combined', nerve: 0.7 });
  const w = new SignalWindow(FIBERS);
  for (let j = 0; j < 3; j++) w.append(source.next());
  w.seek(32125);
  const rows = populationCSV(w, source.alive, 20).trim().split('\n');
  assert.equal(rows.length, FIBERS + 1);
  let live = 0;
  const count = [0, 0, 0];
  for (let i = 0; i < FIBERS; i++) {
    const v = rows[i + 1].split(',');
    if (+v[0] !== 12125 || +v[1] !== 32125 || +v[2].slice(1) !== i + 1 || +v[5] !== source.alive[i])
      assert.fail('Row mismatch');
    if (!source.alive[i] && +v[10] !== 0) assert.fail('Events in a removed fiber');
    if (+v[11] !== +v[10] * 50) assert.fail('Rate mismatch');
    live += +v[5];
    for (let k = 0; k < 3; k++) count[k] += +v[k + 7];
  }
  const expected = [0, 0, 0];
  for (const b of w.blocks)
    for (let j = 0; j < b.ids.length; j++)
      if (b.times[j] >= 12125 && b.times[j] < 32125) expected[b.tags[j]]++;
  assert.ok(live > 0 && live < FIBERS);
  assert.deepEqual(count, expected);
});
