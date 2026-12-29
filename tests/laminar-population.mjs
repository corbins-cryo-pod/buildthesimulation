import assert from 'node:assert/strict';
import test from 'node:test';
import { LAYERS, SUBTYPES, REFRACTORY_MS, createPopulation } from '../src/lib/laminar/population.js';

const small = { width: 132, depth: 110, seed: 92 };

test('reference slab preserves layer densities, inhibitory fractions and excitatory rate distributions', () => {
  const p = createPopulation();
  assert.deepEqual([p.width, p.height, p.depth, p.count], [1550, 1973, 820, 203666]);
  assert.deepEqual([...p.counts], [998, 14639, 29384, 50780, 51369, 56496]);
  assert.deepEqual(LAYERS.map(l => l.bottom), [157, 296, 575, 900, 1411, 1973]);
  const inhibitory = LAYERS.map(() => 0);
  const stats = SUBTYPES.map(() => ({n: 0, sum: 0, sum2: 0}));
  for (let i = 0; i < p.count; i++) {
    const l = LAYERS[p.layer[i]];
    assert.ok(l.top <= p.y[i] && p.y[i] < l.bottom);
    inhibitory[p.layer[i]] += p.inhibitory[i];
    const s = stats[p.subtype[i]];
    s.n++;
    s.sum += p.rate[i];
    s.sum2 += p.rate[i] ** 2;
  }
  for (const [i, l] of LAYERS.entries()) {
    assert.ok(Math.abs(inhibitory[i] / p.counts[i] - l.inhibitoryFraction) < 0.02);
  }
  for (const [i, {n, sum, sum2}] of stats.entries()) {
    // Exclude both assumed layer I rates and the pooled inhibitory class.
    if (i < 2 || i === 9) continue;
    const mean = sum / n;
    const sd = Math.sqrt(sum2 / n - mean ** 2);
    assert.ok(Math.abs(mean / SUBTYPES[i].mean - 1) < 0.05);
    assert.ok(Math.abs(sd / SUBTYPES[i].sd - 1) < 0.15);
  }
  assert.equal(p.time, 0);
  assert.ok(p.last.every(t => t === -Infinity));
});

test('independent pairwise check finds no overlapping spheres, including layer interfaces', () => {
  const p = createPopulation(small);
  for (let i = 0; i < p.count; i++) {
    const r = p.diameter[i] / 2;
    assert.ok(Math.abs(p.x[i]) + r <= p.width / 2 + 0.001);
    assert.ok(Math.abs(p.z[i]) + r <= p.depth / 2 + 0.001);
    assert.ok(p.y[i] >= r && p.y[i] + r <= p.height + 0.001);
    for (let j = 0; j < i; j++) {
      const limit = r + p.diameter[j] / 2;
      const dy = p.y[i] - p.y[j];
      if (Math.abs(dy) >= limit) continue;
      const dx = p.x[i] - p.x[j], dz = p.z[i] - p.z[j];
      assert.ok(dx * dx + dy * dy + dz * dz >= limit * limit);
    }
  }
});

test('indexed contact query agrees with scanning for interior, boundary and exterior points', () => {
  const p = createPopulation(small);
  for (const [x, y, z, r] of [[0, 900, 0, 60], [68, 1411, -31, 140], [0, -65, 0, 40],
    [p.x[100], p.y[100], p.z[100], 0], [0, 0, 0, 2100]]) {
    const scan = [];
    for (let i = 0; i < p.count; i++) {
      if ((p.x[i] - x) ** 2 + (p.y[i] - y) ** 2 + (p.z[i] - z) ** 2 <= r ** 2) scan.push(i);
    }
    assert.deepEqual(p.near(x, y, z, r).sort((a, b) => a - b), scan);
  }
});

test('spikes are chronological, calibrated and frame-independent across calendar wraps', () => {
  const a = createPopulation(small), b = createPopulation(small);
  assert.deepEqual(a.x, b.x);
  assert.deepEqual(a.rate, b.rate);
  assert.notDeepEqual(a.x, createPopulation({...small, seed: 93}).x);
  const end = 30000.012;
  const previous = new Float64Array(a.count).fill(-Infinity);
  const ids = [], times = [];
  let lastTime = 0;
  const n = a.advance(end, (id, t) => {
    assert.ok(t >= lastTime && t <= end);
    assert.ok(t - previous[id] >= REFRACTORY_MS);
    assert.equal(a.time, t);
    assert.equal(a.last[id], Math.fround(t));
    previous[id] = lastTime = t;
    ids.push(id);
    times.push(t);
  });
  assert.equal(n, ids.length);
  const expected = a.rate.reduce((sum, hz) => sum + hz * end / 1000, 0);
  assert.ok(Math.abs(n - expected) < 5 * Math.sqrt(expected));
  let index = 0;
  function compare(id, t) {
    assert.equal(id, ids[index]);
    assert.equal(t, times[index++]);
  }
  for (let t = 0.01; t < end; t += 16.67) b.advance(t, compare);
  b.advance(end, compare);
  assert.equal(b.advance(end, compare), 0);
  assert.equal(index, n);
  assert.deepEqual(a.last, b.last);
});

test('evoked events honor refractoriness and leave every other spontaneous train unchanged', () => {
  const control = createPopulation(small), pulse = createPopulation(small);
  const events = [], target = 100;
  const emit = (id, t) => events.push([id, t]);
  assert.equal(pulse.evoke(target, emit), true);
  pulse.advance(REFRACTORY_MS - 0.001);
  assert.equal(pulse.evoke(target, emit), false);
  pulse.advance(REFRACTORY_MS);
  assert.equal(pulse.evoke(target, emit), true);
  assert.deepEqual(events, [[target, 0], [target, REFRACTORY_MS]]);
  control.advance(REFRACTORY_MS);
  const untouched = [];
  control.advance(9500, (id, t) => { if (id !== target) untouched.push([id, t]); });
  let index = 0, lastTarget = REFRACTORY_MS;
  pulse.advance(9500, (id, t) => {
    if (id === target) {
      assert.ok(t - lastTarget >= REFRACTORY_MS);
      lastTarget = t;
    } else {
      const [wantId, wantTime] = untouched[index++];
      assert.equal(id, wantId);
      assert.equal(t, wantTime);
    }
  });
  assert.equal(index, untouched.length);
});

test('invalid input cannot rewind the spike clock or bypass bounds', () => {
  const p = createPopulation(small);
  p.advance(20);
  assert.throws(() => p.advance(19), RangeError);
  assert.throws(() => p.advance(Infinity), RangeError);
  assert.throws(() => p.evoke(p.count), RangeError);
  assert.throws(() => p.near(0, 0, 0, -1), RangeError);
  assert.throws(() => createPopulation({depth: NaN}), RangeError);
});
