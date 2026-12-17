import test from 'node:test';
import assert from 'node:assert/strict';
import { hearing, lesionWeight } from '../src/lib/cochlea-lab/science/hearing.js';
import { CochleaPlace as P } from '../src/lib/cochlea-lab/science/place.js';

const tone = (hz, db, ms = 64) => {
  const amp = Math.SQRT2 * 20e-6 * 10 ** (db / 20);
  return Float32Array.from(
    { length: ms * 32 },
    (_, i) => amp * Math.sin((2 * Math.PI * hz * i) / 32000) * Math.min(1, i / 160),
  );
};
const argmax = (x) => x.reduce((best, v, i) => (Math.abs(v) > Math.abs(x[best]) ? i : best), 0);
const peak = (x) => Math.abs(x[argmax(x)]);
const sum = (x) => x.reduce((a, b) => a + b, 0);
const trace = (h, key, b) => h[key].filter((v, i) => i % h.bands === b);
const bestBand = (h) => {
  const total = new Float64Array(h.bands);
  for (let i = 0; i < h.release.length; i++) total[i % h.bands] += h.release[i];
  return argmax(total);
};

test('hearing: Greenwood stations cover the same 3,500 groups and the lesion has a flat core', () => {
  const h = hearing(new Float32Array(16));
  assert.equal(h.frames, 2);
  assert.equal(3500 % h.bands, 0);
  for (let i = 0; i < h.bands; i++) {
    assert.ok(Math.abs(P.place(h.cf[i]) - (i + 0.5) / h.bands) < 1e-6);
  }
  const lesion = { lesionHz: 1000, lesionOctaves: 2 };
  assert.equal(lesionWeight(1000, lesion), 1);
  assert.equal(lesionWeight(1250, lesion), 1);
  for (const hz of [500, 2000]) assert.ok(Math.abs(lesionWeight(hz, lesion) - 0.5) < 1e-6);
  for (const hz of [125, 3000]) assert.equal(lesionWeight(hz, lesion), 0);
});

test('hearing: sound pressure drives causal stapes velocity, matching the eight Koch reference levels', () => {
  // Unit peak Pa. The peak of a sampled sinusoid can undershoot its continuous
  // amplitude at high frequency. The 4 kHz sinusoid has only 8 samples/cycle.
  const data = [
    [125, 26.3],
    [250, 29.7],
    [500, 36.8],
    [1000, 41.6],
    [2000, 36.3],
    [3000, 32.3],
    [4000, 30.2],
    [6000, 24.4],
  ];
  for (const [hz, db] of data) {
    const unit = Float32Array.from({ length: 1280 }, (_, i) => Math.sin((2 * Math.PI * hz * i) / 32000));
    const h = hearing(unit);
    const gain = 20 * Math.log10(peak(h.stapes.slice(80)));
    assert.ok(Math.abs(gain - db) < 0.25, [hz, gain, db].join(' '));
    if (hz === 1000) assert.ok(Math.abs(peak(h.stapesDisplacement.slice(80)) - 19.05) < 0.15);
  }
});

test('hearing: impulse arrives progressively later toward the apex and zero input is silent', () => {
  const input = new Float32Array(1280);
  input[80] = 0.1;
  const h = hearing(input);
  const times = [40, 70, 100, 120].map((b) => argmax(trace(h, 'bm', b)));
  assert.ok(times[0] < times[1] && times[1] < times[2] && times[2] < times[3]);
  for (const key of ['stapes', 'stapesDisplacement', 'bm', 'bundle', 'receptor', 'calcium', 'release']) {
    const size = key.startsWith('stapes') ? 1 : h.bands;
    assert.equal(h[key].length, size * h.frames);
    assert.ok(h[key] instanceof Float32Array);
    assert.equal(h[key].slice(0, size * 10).some(Boolean), false);
  }
  for (const response of [hearing(new Float32Array(1280)), hearing(input, { middleEar: 0 })]) {
    assert.equal(response.stapes.some(Boolean), false);
    assert.equal(response.bm.some(Boolean), false);
    assert.equal(response.release.some(Boolean), false);
  }
});

test('hearing: tone place, dynamic range, compressive gain and adaptation survive frame binning', () => {
  for (const hz of [250, 500, 1000, 2000, 4000, 6000]) {
    const h = hearing(tone(hz, 65));
    assert.ok(Math.abs(Math.log2(h.cf[bestBand(h)] / hz)) < 0.15);
    assert.ok(h.release.every((x) => Number.isFinite(x) && x >= 0 && x <= 560));
  }
  const a = hearing(tone(1000, 65, 160)),
    b = bestBand(a);
  const release = trace(a, 'release', b);
  assert.ok(peak(release) > 100 && peak(release) < 250);
  assert.ok(sum(release.slice(40, 120)) > sum(release.slice(-80)) * 1.2);
  const quiet = hearing(tone(1000, 45)),
    loud = hearing(tone(1000, 85));
  const growth = peak(loud.bm) / peak(quiet.bm);
  assert.ok(growth > 1 && growth < 90);
  assert.ok(peak(loud.release) > peak(quiet.release));
  assert.ok(Math.abs(peak(loud.stapes) / peak(quiet.stapes) - 100) < 1e-3);
});

test('hearing: OHC loss perturbs mechanics, IHC loss silences release locally while preserving the wave', () => {
  const sound = tone(1000, 65);
  const intact = hearing(sound),
    b = bestBand(intact);
  const outer = hearing(sound, { ohc: 0 }),
    inner = hearing(sound, { ihc: 0 });
  assert.deepEqual(outer.stapes, intact.stapes);
  assert.ok(peak(trace(outer, 'bm', b)) < 0.5 * peak(trace(intact, 'bm', b)));
  assert.ok(peak(trace(outer, 'release', b)) < peak(trace(intact, 'release', b)));
  assert.deepEqual(inner.bm, intact.bm);
  for (const key of ['bundle', 'receptor', 'calcium', 'release']) {
    assert.ok(peak(trace(intact, key, b)) > 0);
    assert.equal(peak(trace(inner, key, b)), 0);
  }
  assert.ok(peak(inner.release) > 0);
  assert.ok(peak(hearing(sound, { damping: 2 }).bm) < peak(intact.bm));
  assert.ok(peak(hearing(sound, { middleEar: 0.15 }).release) < peak(intact.release));
});

test('hearing: invalid pressure frames and nonphysical health settings are rejected', () => {
  const s = new Float32Array(16);
  assert.throws(() => hearing(s.slice(1)), RangeError);
  for (const opts of [{ middleEar: -1 }, { ohc: 1.1 }, { ihc: NaN }, { damping: 0 }]) {
    assert.throws(() => hearing(s, opts), RangeError);
  }
  s[1] = NaN;
  assert.throws(() => hearing(s), RangeError);
});
