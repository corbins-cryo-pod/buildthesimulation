import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D } from '../src/lib/cochlea-lab/data.js';
import {
  runTrial,
  pressure,
  defaults,
  conditions,
  spikeMs,
  fiberAt,
  Neuron,
  FIBERS,
} from '../src/lib/cochlea-lab/science/trial.js';
import { Replay, trialProbe } from '../src/lib/cochlea-lab/science/replay.js';
D.fibers = new Uint8Array(
  readFileSync(new URL('../public/assets/cochlea-lab/v1/fibers.bin', import.meta.url)),
);
const reference = runTrial();
const spikes = (r, i) => r.spikes.subarray(r.offsets[i], r.offsets[i + 1]);
const index = fiberAt(1000);

test('all four spike maps are calculated from exactly 31,500 persistent ordered fiber trains', () => {
  for (const k of conditions) {
    const r = reference.responses[k];
    assert.equal(r.offsets.length, FIBERS + 1);
    assert.equal(r.offsets[FIBERS], r.total);
    assert.equal(
      r.heat.reduce((s, n) => s + n, 0),
      r.total,
    );
    assert.ok(r.total > 0);
    let count = 0;
    for (let i = 0; i < FIBERS; i++) {
      const events = spikes(r, i);
      if (events.length) count++;
      let last = -1e9;
      for (const spike of events) {
        const us = spike >>> 1;
        assert.ok(us - last >= 330 && us < 320000);
        last = us;
      }
    }
    assert.equal(count, r.recruited);
  }
  const { healthy, residual, implant, combined } = reference.responses;
  assert.ok(healthy.total > residual.total);
  assert.notEqual(combined.total, residual.total + implant.total);
});

test('same fixed sound pressure drives a healthy ear and the implant', () => {
  const signal = pressure(defaults);
  assert.ok(
    Math.abs(Math.sqrt(signal.reduce((s, x) => s + x * x, 0) / signal.length) - 20e-6 * 10 ** (65 / 20)) <
      1e-6,
  );
  assert.throws(() => pressure({ ...defaults, signal: 'file' }, [NaN]));
  assert.ok(reference.pulses.length > 0);
  const match = runTrial({ middleEar: 0 });
  assert.equal(match.responses.residual.total, 0);
  assert.deepEqual(match.responses.implant.spikes, reference.responses.implant.spikes);
  assert.deepEqual(match.responses.combined.spikes, match.responses.implant.spikes);
  assert.deepEqual(match.responses.healthy.spikes, reference.responses.healthy.spikes);
});

test('turning off the processor leaves exactly the paired acoustic spikes, including after muting one cell', () => {
  const base = runTrial({ ihc: 1, ohc: 1, amp: 0 });
  assert.equal(base.responses.implant.total, 0);
  assert.deepEqual(base.responses.residual.spikes, base.responses.healthy.spikes);
  const r = runTrial({ ihc: 1, ohc: 1, amp: 0, muted: [Math.floor(index / 9)] });
  assert.deepEqual(r.responses.residual.spikes, r.responses.combined.spikes);
  for (let i = index - 4; i <= index + 4; i++) assert.equal(spikes(r.responses.combined, i).length, 0);
  assert.ok(spikes(r.responses.healthy, index).length > 0);
  assert.deepEqual(spikes(r.responses.residual, index + 9), spikes(r.responses.healthy, index + 9));
  assert.equal(new Replay(r, 'combined').move(220, index).releaseRate, 0);
});

test('a shared refractory clock blocks a pulse after acoustic input and integrates subthreshold events', () => {
  let hits = [];
  const unit = new Neuron({ emit: (...args) => hits.push(args) });
  unit.input(4, 0, 1.2, 0);
  unit.input(4, 329, 6, 1);
  unit.input(4, 1000, 2, 1);
  unit.input(4, 1250, 1.3, 0);
  unit.input(4, 9000, 0.8, 1);
  unit.input(4, 9040, 0.8, 1);
  assert.deepEqual(hits, [
    [4, 0, 0],
    [4, 1000, 1],
    [4, 9040, 1],
  ]);
});

test('selected G replay seeks both directions and regenerates exactly the same acoustic arrivals for the active cable', () => {
  const replay = new Replay(reference, 'healthy');
  const r = replay.response;
  const arrivals = trialProbe(reference, index, 'healthy').synapticMs;
  assert.deepEqual(trialProbe(reference, index, 'healthy').pulses, []);
  assert.deepEqual(trialProbe(reference, index, 'implant').synapticMs, []);
  const events = Array.from(spikes(r, index), spikeMs);
  for (const t of events) assert.ok(arrivals.includes(t));
  for (const t of [319.9, 1, events[0], 185, 40, 0]) {
    replay.move(t, index);
    assert.equal(replay.lastTimes[index], events.filter((x) => x <= t).at(-1) ?? -Infinity);
    assert.ok(Number.isFinite(replay.motion(0.5)));
  }
});

test('nerve loss removes both drives without destroying the healthy comparator', () => {
  const r = runTrial({ nerve: 0, strategy: 'single' });
  assert.ok(r.responses.healthy.total);
  for (const k of ['residual', 'implant', 'combined']) assert.equal(r.responses[k].total, 0);
  assert.throws(() => trialProbe(r, index, 'combined'), /absent/);
});

test('silence, direct electrical bypass and real placement changes have different spatial effects', () => {
  const a = runTrial({ signal: 'silence' });
  for (const k of conditions) assert.equal(a.responses[k].total, 0);
  const b = runTrial({ signal: 'silence', strategy: 'single' });
  const c = runTrial({ signal: 'silence', strategy: 'single', length: 25.5, offset: -0.35 });
  assert.ok(b.responses.combined.total > 0);
  assert.notDeepEqual(b.contacts[13].q, c.contacts[13].q);
  assert.notDeepEqual(b.responses.combined.heat, c.responses.combined.heat);
});

test('replay uses the signed velocity driving the gate and suppresses motion with the microphone alone', () => {
  const arm = new Replay(reference, 'healthy').move(143.5, index);
  const v = reference.reference.shearVelocity[arm.row + arm.band];
  assert.notEqual(v, 0);
  assert.equal(arm.shearVelocity, v);
  assert.equal(arm.bundle, v / (Math.abs(v) + 45));
  assert.equal(new Replay(reference, 'implant').move(143.5, index).bundle, 0);
});

test('adjacent trial seeds do not replay the same synaptic release sequence shifted by a bin', () => {
  const onset = (seed) =>
    trialProbe({ ...reference, cfg: { ...reference.cfg, seed } }, index, 'healthy').synapticMs;
  const first = onset(500);
  const next = onset(501);
  assert.ok(first.length >= 5 && next.length >= 5);
  assert.deepEqual(first, onset(500));
  for (const shift of [-0.25, 0.25])
    assert.ok(first.filter((t) => next.includes(t + shift)).length < first.length / 2);
});
