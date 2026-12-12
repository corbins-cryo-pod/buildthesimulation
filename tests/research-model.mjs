import test from 'node:test';
import assert from 'node:assert/strict';
import {
  normalizeSetup, geometryFor, simulate, simulateRefined, createField, MODEL_VERSION, sampleAt, fieldPlane,
} from '../src/lib/crystal-palace/research-model.js';
import {AXON_IDS, atlasCenters, sectionReadout} from '../src/lib/crystal-palace/neural-atlas-geometry.js';

const families = [
  {design: 'cuff'}, {design: 'intrafascicular'}, {design: 'microchannel'},
  {design: 'sieve'}, {design: 'microchannel', opposing: true},
];
function near(actual, expected, tolerance = 1e-10) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} vs ${expected} ± ${tolerance}`);
}

test('normalization preserves fractional settings and zero controls, rejects meaningless values', () => {
  assert.deepEqual(normalizeSetup(null), normalizeSetup());
  assert.deepEqual(normalizeSetup({drive: ' ', target: 'A00', design: 'retinal', width: NaN,
    opposing: true, offset: Infinity, conductivity: {}, forged: 'extra'}), normalizeSetup());
  const setup = normalizeSetup({design: 'microchannel', opposing: true, offset: '1.25', target: 'A21',
    drive: '0', conductivity: 3, width: 12});
  assert.deepEqual(setup, {design: 'microchannel', target: 'A21', opposing: true, offset: 1.25,
    drive: 0, width: 50, conductivity: 1});
  assert.deepEqual(normalizeSetup(setup), setup);
  assert.equal(normalizeSetup({design: 'microchannel', opposing: 'false'}).opposing, false);
  assert.equal(normalizeSetup({design: 'sieve', opposing: true}).opposing, false);
  assert.deepEqual(normalizeSetup({drive: 1000, offset: -23, width: 800, conductivity: -1}),
    {...normalizeSetup(), drive: 100, offset: -20, width: 500, conductivity: 0.1});
});

test('each modeled fiber agrees with the Atlas center-to-C1-edge readout in every layout', () => {
  for (const input of families) {
    const {fibers, contacts} = geometryFor(input);
    const centers = atlasCenters(input.design);
    assert.equal(centers.length, input.design === 'sieve' ? 7 : 3);
    centers[0][0] = Infinity;
    assert.ok(Number.isFinite(atlasCenters(input.design)[0][0]));
    assert.deepEqual(fibers.map(f => f.id), AXON_IDS);
    assert.equal(contacts[0].role, 'source');
    assert.equal(contacts[1].role, 'return');
    assert.equal(contacts[1].remote, input.design !== 'cuff' && !input.opposing);
    for (const f of fibers) {
      const row = sectionReadout({...input, target: f.id});
      near(Math.round(f.distance * 10) / 10, row.contacts[0].targetDistanceUm);
    }
  }
  const native = geometryFor({}).fibers.map(({distance, ...f}) => f);
  assert.deepEqual(geometryFor({design: 'intrafascicular'}).fibers.map(({distance, ...f}) => f), native);
  assert.deepEqual(native[8], {id: 'A09', x: 49, y: -70, r: 7});
  assert.deepEqual(geometryFor({design: 'intrafascicular'}).overlaps, ['A13']);
});

test('offset translates the source alone and flags intersection with drawn fiber radii', () => {
  const base = {design: 'microchannel', opposing: true};
  const a = geometryFor(base), b = geometryFor({...base, offset: 10});
  assert.equal(a.contacts[1].id, 'C2');
  assert.deepEqual(a.contacts[1], b.contacts[1]);
  assert.equal(a.fibers[9].x, b.fibers[9].x);
  assert.equal(b.contacts[0].x, -11);
  assert.equal(b.fibers[9].distance, 0);
  assert.deepEqual(a.overlaps, []);
  assert.ok(b.overlaps.includes('A10'));
  assert.ok(Number.isFinite(createField(b.setup)(b.contacts[0].x, b.contacts[0].y)));
});

test('field agrees with the analytic softened straight-line integral and balanced far-field cancellation', () => {
  // At the perpendicular bisector, average of 1/sqrt(s²+b²) on [-L/2,L/2]
  // is 2 asinh(L/(2 b)) / L. Compare independently of contact subdivision.
  const input = {design: 'microchannel', drive: 2, conductivity: 0.4};
  const sample = createField(input);
  const b = Math.hypot(30, 2.5);
  const expected = -1000 * 2 / (4 * Math.PI * 0.4) * Math.asinh(15 / b) / 15;
  near(sample(-21, -1, 30), expected, 0.0002 * Math.abs(expected));
  near(sample(-21, -1, 30), sample(-21, -1, -30));
  const balanced = createField({...input, opposing: true});
  assert.ok(balanced(-21, -1) < 0);
  near(balanced(0, -1), 0);
  near(balanced(-21, -1), -balanced(21, -1));
  assert.ok(Math.abs(balanced(-21, -1, 1e5)) < 1e-6 * Math.abs(sample(-21, -1, 1e5)));
});

test('the shared field map has the same signed potential, orientation and units as the cable forcing', () => {
  const setup = {design: 'sieve', offset: 3};
  const sample = createField(setup), {n, samples, peak} = fieldPlane(setup);
  assert.equal(samples.length, n * n);
  near(peak, Math.max(...samples.map(Math.abs)));
  for (const [row, col] of [[0, 0], [33, 54], [22, 118], [127, 127]]) {
    near(samples[row * n + col], sample((col + 0.5) * 320 / n - 160, (row + 0.5) * 320 / n - 160));
  }
  const off = fieldPlane({drive: 0});
  assert.equal(off.peak, 0);
  assert.ok(off.samples.every(v => v === 0));
});

test('exact no-drive control, trace indexing and target-independent field', () => {
  for (const input of families) {
    const run = simulate({...input, drive: 0});
    assert.equal(createField(run.setup)(1, 1, 1), 0);
    assert.ok(run.fibers.every(f => f.score === 0 && f.trace.every(v => v === 0)));
  }
  const a = simulate({width: 123.5}), b = simulate({width: 123.5, target: 'A10'});
  assert.equal(a.version, MODEL_VERSION);
  assert.deepEqual(a.fibers, b.fibers);
  assert.equal(a.rival.id, 'A10');
  assert.equal(b.target.id, 'A10');
  assert.notEqual(b.target, b.rival);
  assert.equal(a.times[0], 0);
  assert.equal(a.times.at(-1), 1);
  assert.ok(a.times.includes(0.1235));
  assert.ok(a.times.slice(1).every((t, i) => t > a.times[i]));
  for (let i = 1; i < a.times.length; i++) {
    near(sampleAt(a.times, a.times[i]), i);
    near(sampleAt(a.times, (a.times[i - 1] + a.times[i]) / 2), i - 0.5);
  }
  assert.equal(sampleAt(a.times, -0.01), 0);
  assert.equal(sampleAt(a.times, 1.1), a.times.length - 1);
  for (const f of a.fibers) {
    assert.equal(f.trace.length, a.times.length);
    assert.equal(f.trace[0], 0);
    assert.equal(Math.max(...f.trace), f.score);
    assert.equal(f.trace[a.times.indexOf(f.peakTime)], f.score);
    assert.ok(f.score <= a.rival.score || f === a.target);
  }
});

test('linear passive response scales with current and inverse conductivity', () => {
  const base = simulate(), double = simulate({drive: 2}), resistive = simulate({conductivity: 0.15});
  for (const [i, f] of base.fibers.entries()) {
    for (const [j, value] of f.trace.entries()) {
      near(double.fibers[i].trace[j], 2 * value);
      near(resistive.fibers[i].trace[j], 2 * value);
    }
  }
  assert.ok(simulate({width: 50}).target.score < simulate({width: 500}).target.score);
});

// Independent cosine-mode solution for the discrete Neumann Laplacian. This
// tests the field forcing, pole signs, sealed ends, implicit tridiagonal solve,
// selected axial node and post-pulse decay without calling any solver internals.
function spectralTrace(run, f) {
  const {dz, halfSpan, lambda, tau, stepsPerPhase} = run.grid;
  const n = halfSpan / dz, width = run.setup.width / 1000;
  const field = createField(run.setup);
  const ve = Array.from({length: n + 1}, (_, j) => field(f.x, f.y, j * dz));
  const output = run.times.map(() => 0);
  for (let k = 1; k <= n; k++) { // The spatially constant mode has zero forcing.
    const w = Math.PI * k / n;
    let phi = 0.5 * (ve[0] + (k % 2 ? -ve[n] : ve[n]));
    for (let j = 1; j < n; j++) phi += ve[j] * Math.cos(w * j);
    phi *= (k === n ? 1 : 2) / n;
    const mu = 4 * (lambda / dz * Math.sin(w / 2)) ** 2;
    const steady = -mu / (1 + mu) * phi * Math.cos(w * f.peakZ / dz);
    const a = 1 / (1 + (1 + mu) * width / stepsPerPhase / tau);
    const b = 1 / (1 + (1 + mu) * (1 - width) / stepsPerPhase / tau);
    for (let i = 1; i < output.length; i++) {
      output[i] += steady * (1 - a ** Math.min(i, stepsPerPhase)) * b ** Math.max(0, i - stepsPerPhase);
    }
  }
  return output;
}

test('sealed-cable simulation matches independent modal solution on and away from contact plane', () => {
  for (const input of [families[0], families[4]]) {
    const run = simulate(input);
    assert.equal(run.target.peakZ > 0, !!input.opposing);
    spectralTrace(run, run.target).forEach((v, i) => near(v, run.target.trace[i], 1e-8));
  }
});

test('joint spatial, contact and temporal refinement leaves standard scenario peaks within 3%', () => {
  for (const input of families) {
    const a = simulate(input), b = simulateRefined(input);
    assert.equal(b.grid.dz, a.grid.dz / 2);
    assert.equal(b.times.length, 2 * a.times.length - 1);
    assert.equal(a.rival.id, b.rival.id);
    for (const [i, f] of a.fibers.entries()) {
      near(f.score / b.fibers[i].score, 1, 0.03);
    }
  }
});
