import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { D } from '../src/lib/cochlea-lab/data.js';
import { electrical, liveField, leadVoltage, placedContacts } from '../src/lib/cochlea-lab/science/electrical.js';
import { implant } from '../src/lib/cochlea-lab/science/implant.js';
import { NineFibers } from '../src/lib/cochlea-lab/science/fibers.js';

const load = (file) => readFile(new URL('../public/assets/cochlea-lab/v1/' + file, import.meta.url));
D.fibers = await load('fibers.bin');
const fs = 32000,
  N = 31500;
const silence = new Float32Array(10240);
const tone = (hz, db) =>
  Float32Array.from(
    silence,
    (_, i) => Math.SQRT2 * 20e-6 * 10 ** (db / 20) * Math.sin((2 * Math.PI * hz * i) / fs),
  );
const row = (arr, k) => arr.subarray(k * N, (k + 1) * N);
function timing(pulses, width, samples, amp) {
  let end = -Infinity;
  assert.ok(pulses.length);
  for (const { timeMs, contact, amp: current } of pulses) {
    assert.ok(Number.isInteger(contact) && contact >= 0 && contact < 16);
    assert.ok(current > 0 && current <= amp);
    assert.ok(timeMs * 1000 >= end + 2 - 0.0011);
    end = timeMs * 1000 + 2 * width + 8;
  }
  assert.ok(end <= (samples.length * 1e6) / fs + 0.001);
}
test('32 kHz acoustic input drives level-dependent, pitch-selective interleaved pulses', () => {
  assert.equal(electrical(silence).pulses.length, 0);
  assert.equal(electrical(tone(1000, 65), { amp: 0 }).pulses.length, 0);
  const rate = 400;
  const inspect = (hz, db) => {
    const samples = tone(hz, db);
    const { pulses, contacts } = electrical(samples, { strategy: 'processor', amp: 180, width: 40, rate });
    timing(pulses, 40, samples, 180);
    assert.equal(contacts.length, 16);
    const counts = new Uint8Array(128),
      total = new Float32Array(16);
    for (const e of pulses) {
      const f = Math.floor((e.timeMs * rate) / 1000 + 1e-7);
      assert.ok(++counts[f] <= 8);
      if (e.timeMs >= 50) total[e.contact] += e.amp;
    }
    const peak = total.indexOf(Math.max(...total)),
      centerHz = contacts[peak].centerHz;
    assert.ok(Math.abs(Math.log2(hz / centerHz)) < 0.18);
    return { peak, level: total[peak] };
  };
  const high = inspect(4000, 65),
    middle = inspect(1000, 65),
    low = inspect(500, 65);
  assert.ok(high.peak < middle.peak && middle.peak < low.peak);
  assert.ok(inspect(1000, 45).level < middle.level);
  assert.ok(inspect(1000, 85).level > middle.level);
});

test('direct stimulation works in silence, omits incomplete pulse pairs and preserves worker caches', () => {
  const samples = silence.subarray(0, 3201); // 100.03125 ms, too short for a final full pair.
  const c = { strategy: 'single', contact: 13, amp: 180, width: 40, rate: 500 };
  const first = electrical(samples, c);
  timing(first.pulses, c.width, samples, c.amp);
  assert.equal(first.pulses.length, 50);
  assert.ok(first.pulses.every((p, i) => p.timeMs === i * 2 && p.contact === 13 && p.amp === 180));
  assert.equal(electrical(samples, { ...c, amp: 0 }).pulses.length, 0);
  const saved = first.drive[0];
  structuredClone(first.drive, { transfer: [first.drive.buffer] });
  first.contacts[13].q[0] = NaN;
  const again = electrical(samples, c);
  assert.equal(again.drive[0], saved);
  assert.ok(Number.isFinite(again.contacts[13].q[0]));
});

test('all 504,000 default cable drives track the higher-resolution sealed-end array at 40 µs', async () => {
  const { drive, contacts } = electrical(silence, {
    strategy: 'single',
    length: 22,
    offset: 0,
    mode: 'mono',
    width: 40,
  });
  assert.equal(drive.length, N * 16);
  assert.equal(contacts[13].nearestID, 'G19065');
  assert.equal(Math.round(contacts[13].freq), 1041);
  assert.notEqual(contacts[13].centerHz, contacts[13].freq);
  const cache = await load('array-peaks.bin');
  const ref = new DataView(cache.buffer, cache.byteOffset, cache.byteLength);
  for (let k = 0; k < 16; k++) {
    let error = 0,
      norm = 0,
      peak = 0;
    const v = row(drive, k);
    for (let i = 0; i < N; i++) {
      const expected = ref.getFloat32((k * N + i) * 4, true);
      const mV = v[i] * 100 * 2; // 100 µA in the saved bank, 2 mV per unit drive.
      assert.ok(mV >= 0 && Number.isFinite(mV));
      error += (mV - expected) ** 2;
      norm += expected ** 2;
      peak = Math.max(peak, expected);
    }
    const max = Math.max(...v);
    assert.ok(Math.sqrt(error / norm) < 0.015, 'L2 error at contact ' + k);
    assert.ok(Math.abs((max * 200) / peak - 1) < 0.02, 'peak error at contact ' + k);
    assert.ok(max * 180 > 1 && max * 180 < 3);
    if (k === 13) assert.equal(v.indexOf(max) + 1, 18735);
  }
});

test('ring voltage follows the analytic axial solution and local returns suppress the distant field', () => {
  for (const length of [19.5, 25.5])
    for (const offset of [-0.35, 0, 0.35]) {
      const contacts = placedContacts({ length, offset });
      for (const c of contacts) {
        assert.ok(Math.abs(1 - Math.hypot(...c.axis)) < 1e-9);
        for (const z of [0.36, 0.72, 0.82, 0.91, 2, 100]) {
          const xyz = c.q.map((x, k) => x + z * c.axis[k]);
          const actual = leadVoltage(contacts, c.idx, 'mono', xyz);
          const integral = Math.asinh((z + 0.2) / c.bandRadius) - Math.asinh((z - 0.2) / c.bandRadius);
          const expected = -integral / (0.4 * 4 * Math.PI * implant.ambient.sigma1);
          assert.ok(Math.abs(actual / expected - 1) < 0.002);
          if (z === 100) assert.ok(Math.abs(leadVoltage(contacts, c.idx, 'tripolar', xyz) / actual) < 0.015);
        }
      }
    }
});

test('live contact and both edges agree with full cable banks, including paired pads', () => {
  for (const [arrayId, count] of [['reference', 16], ['medel-flex28', 12]]) {
    for (const contact of [0, 6, count - 1]) {
      for (const mode of ['mono', 'partial', 'tripolar']) {
        const cfg = { arrayId, contact, mode, strategy: 'single' };
        const full = electrical(silence, cfg).drive;
        assert.deepEqual(liveField(silence, cfg).drive, row(full, contact));
      }
    }
    assert.throws(() => liveField(silence, { arrayId, contact: count }), /contact/);
  }
});

test('signed superposition acts before rectification, including returns at the two array ends', () => {
  const { contacts, drive } = electrical(silence);
  const partial = electrical(silence, { mode: 'partial' }).drive;
  const local = electrical(silence, { mode: 'tripolar' }).drive;
  const xyz = NineFibers.control(18734)[3];
  const mono = (i) => leadVoltage(contacts, i, 'mono', xyz);
  for (const k of [0, 13, 15]) {
    const expected = mono(k) - (k === 0 ? mono(1) : k === 15 ? mono(14) : (mono(k - 1) + mono(k + 1)) / 2);
    assert.ok(Math.abs(expected - leadVoltage(contacts, k, 'tripolar', xyz)) < 1e-10);
    assert.ok(Math.abs(0.5 * (mono(k) + expected) - leadVoltage(contacts, k, 'partial', xyz)) < 1e-10);
    assert.ok(mono(k) < 0);
    const ref = row(drive, k);
    let reduced = 0,
      nonlinear = 0;
    for (let i = 0; i < N; i++) {
      const idx = k * N + i,
        mean = 0.5 * (ref[i] + local[idx]);
      assert.ok(partial[idx] <= mean + 1e-8); // max of means <= mean of maxima
      if (local[idx] < ref[i]) reduced++;
      if (partial[idx] < mean - 1e-6) nonlinear++;
    }
    assert.ok(reduced > 0 && nonlinear > 0);
  }
});

test('changed phase width, carrier geometry and local returns recompute the field on the same fiber IDs', () => {
  const samples = tone(1200, 75);
  const original = electrical(samples);
  const long = electrical(samples, { width: 75, rate: 600 });
  timing(long.pulses, 75, samples, 180);
  assert.deepEqual(long.contacts, original.contacts);
  assert.ok(long.drive[13 * N + 18734] > original.drive[13 * N + 18734]);
  const width = 40,
    contact = 13,
    mode = 'partial';
  const moved = electrical(samples, { length: 24, offset: -0.35, width, mode });
  assert.notDeepEqual(moved.contacts[contact].q, original.contacts[contact].q);
  assert.deepEqual(moved.pulses, original.pulses);
  const ref = row(moved.drive, contact),
    peakId = ref.indexOf(Math.max(...ref));
  assert.notEqual(peakId, 18734);
  const curve = NineFibers.layout({ group: Math.floor(peakId / 9), steps: 96 }).curves[peakId % 9];
  const ve = curve.xyz.map((p) => leadVoltage(moved.contacts, contact, mode, p));
  const trace = NineFibers.channel({ width, boundary: 'sealed', steps: 96 }, curve.L, ve)(width);
  assert.ok(Math.abs((ref[peakId] * 2) / Math.max(...trace) - 1) < 0.06);
});

test('electrical pathway rejects invalid control values before computing a transfer', () => {
  for (const bad of [
    { amp: -1 },
    { amp: 500 },
    { width: NaN },
    { rate: 999 },
    { contact: 16 },
    { offset: 0.5 },
    { length: 26 },
    { mode: 'bogus' },
    { strategy: 'other' },
  ])
    assert.throws(() => electrical(silence, bad), RangeError);
});
