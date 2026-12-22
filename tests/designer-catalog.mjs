import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/lib/designer/catalog.js';
import {
  LAYOUTS,
  LAYOUT_NOTES,
  PATTERN_DEFAULTS,
  generateArray,
  patternFields,
  patternSize,
  starterPattern,
} from '../src/lib/designer/patterns.js';
import {
  MAX_CONTACTS,
  SHAPES,
  contactBounds,
  generatePattern,
  normalizeRouting,
} from '../src/lib/designer/model.js';
import { geometry, isComb, isVertical, normalizeDevice } from '../src/lib/designer/device.js';
import { fromPreset, restoreProject, snapshot } from '../src/lib/designer/project.js';
import { containsSite, routeDesign } from '../src/lib/designer/routing.js';
import { checkDesign } from '../src/lib/designer/checks.js';
import { designReview } from '../src/lib/designer/review.js';

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-7, a + ' ≠ ' + b);
const position = (p) => p.x.toFixed(6) + ',' + p.y.toFixed(6);
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

test('all layout fields have defaults, a guide entry and a count that agrees with generation', () => {
  const ids = LAYOUTS.map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
  for (const id of ids) {
    assert.ok(LAYOUT_NOTES[id]?.length > 20, id);
    for (const f of patternFields(id)) {
      assert.ok(f.key in PATTERN_DEFAULTS && f.label && f.min < f.max && f.step > 0, id);
    }
    for (const values of [
      { rows: 1, cols: 1, count: 1, rings: 1 },
      { rows: 7, cols: 6, count: 11, rings: 4 },
      { rows: 6, cols: 7, count: 13, rings: 3 },
      { rows: 4, cols: 2, count: 9, rings: 2 },
    ]) {
      const p = { ...values, layout: id, shape: 'ellipse', w: 42, h: 18, contactRotation: 30 };
      const sites = generateArray(p, 81);
      assert.equal(sites.length, patternSize(p), id);
      assert.ok(
        sites.length > 0 &&
          sites.every(
            (c, i) =>
              c.id === 'E' + (81 + i) &&
              c.group === 'pattern-81' &&
              c.shape === 'ellipse' &&
              c.rotation === 30 &&
              Number.isFinite(c.x + c.y)
          ),
        id
      );
    }
  }
});

test('the original eight layouts and six quick starts keep their site geometry', () => {
  for (const layout of ['grid', 'hex', 'line', 'circle', 'concentric', 'arc', 'perimeter', 'spiral']) {
    const p = { layout, rows: 5, cols: 6, count: 15, x: 73, y: -50, rotation: 23, pitchX: 123, pitchY: 86 };
    assert.deepEqual(generateArray(p, 47), generatePattern(p, 47));
  }
  const expected = {
    '64-contact grid': 64,
    '256-contact grid': 256,
    '32-contact line': 32,
    '24-contact circle': 24,
    'Ring contacts': 16,
    'Flexible ribbon': 8,
  };
  for (const [name, size] of Object.entries(expected)) {
    const p = PRESETS.find((p) => p.name === name);
    assert.ok(p, name);
    assert.equal(patternSize(p.pattern), size);
    assert.deepEqual(generateArray(p.pattern), generatePattern(p.pattern));
  }
});

test('pattern size reports the entire proposal while oversized batches stay bounded', () => {
  const cases = [
    [{ layout: 'clusters', rows: 256, cols: 256, count: 4096 }, 256 * 256 * 4096],
    [{ layout: 'hexagon', rings: 64 }, 1 + 3 * 64 * 63],
    [{ layout: 'orbit', count: 4096, rings: 64 }, (4096 * 64 * 65) / 2],
    [{ layout: 'checker', rows: 256, cols: 256 }, 256 * 128],
  ];
  for (const [p, total] of cases) {
    assert.equal(patternSize(p), total);
    assert.equal(generateArray(p).length, MAX_CONTACTS);
  }
});

test('radial layouts preserve their radii, rotation and unique seams', () => {
  const orbit = generateArray({ layout: 'orbit', count: 8, rings: 3, radius: 235, ringPitch: 240 });
  assert.equal(orbit.length, 48);
  for (let r = 0; r < 3; r++) {
    const ring = orbit.filter((c) => c.row === r);
    assert.equal(ring.length, 8 * (r + 1));
    for (const site of ring) near(Math.hypot(site.x, site.y), 235 + 240 * r);
  }
  const p = { layout: 'sector', count: 8, rings: 2, radius: 185, sweep: 360 };
  const full = generateArray(p);
  assert.equal(new Set(full.map(position)).size, 16);
  const arc = generateArray({ ...p, count: 3, sweep: 90, rotation: 90, x: 17, y: 23 });
  near(arc[1].x, 17);
  near(arc[1].y, 23 + 185);
  near(distance(arc[0], arc[2]), 185 * Math.SQRT2);
  const cluster = generateArray({ layout: 'clusters', count: 1, rows: 1, cols: 1, x: 71, y: -34 });
  assert.deepEqual([cluster[0].x, cluster[0].y], [71, -34]);
});

test('lattice, graded-pitch and two-rail controls describe physical distances', () => {
  for (const [layout, degree] of [
    ['honeycomb', 3],
    ['kagome', 4],
    ['hexagon', 6],
  ]) {
    const sites = generateArray({ layout, rows: 10, cols: 10, rings: 5, pitchX: 96, pitchY: 96 });
    const closest = sites.reduce((best, c) => (Math.hypot(c.x, c.y) < Math.hypot(best.x, best.y) ? c : best));
    const distances = sites.filter((c) => c !== closest).map((c) => distance(closest, c));
    near(Math.min(...distances), 96);
    assert.equal(distances.filter((d) => Math.abs(d - 96) < 1e-7).length, degree, layout);
  }
  const gradient = generateArray({ layout: 'gradient', rows: 5, cols: 1, pitchY: 100, spread: 250 });
  assert.deepEqual(
    gradient.slice(1).map((c, i) => c.y - gradient[i].y),
    [100, 150, 200, 250]
  );
  const comb = generateArray({
    layout: 'comb',
    rows: 3,
    cols: 2,
    pitchX: 430,
    pitchY: 120,
    stagger: 55,
    spread: 35,
  });
  near(comb[1].x - comb[0].x, 430);
  near(comb[1].y - comb[0].y, 55);
  near(comb[2].x - comb[0].x, 35);
  near(comb[2].y - comb[0].y, 120);
});

test('changing motif keeps the site and resets dimensions that have a different meaning', () => {
  for (const id of ['iris', 'tripole', 'limit-4096', 'silk-screen']) {
    const previous = PRESETS.find((p) => p.id === id).pattern;
    for (const [layout] of LAYOUTS) {
      if (layout === previous.layout) continue;
      const p = starterPattern(layout, { ...previous, x: 140, y: 50 });
      assert.ok(patternSize(p) <= 100, layout);
      assert.deepEqual(
        [p.x, p.y, p.shape, p.w, p.h, p.inner, p.contactRotation],
        [140, 50, previous.shape, previous.w, previous.h, previous.inner, previous.contactRotation]
      );
      assert.equal(checkDesign(generateArray(p), normalizeRouting(), {}).closePairs, 0, id + ' to ' + layout);
    }
  }
});

test('catalog is varied, round-trips intact and never substitutes duplicate site fields', () => {
  assert.ok(PRESETS.length >= 100);
  for (const key of ['id', 'name']) assert.equal(new Set(PRESETS.map((p) => p[key])).size, PRESETS.length);
  assert.deepEqual(new Set(PRESETS.map((p) => p.pattern.layout)), new Set(LAYOUTS.map(([id]) => id)));
  assert.deepEqual(new Set(PRESETS.map((p) => p.pattern.shape)), new Set(SHAPES));
  const signatures = new Set();
  for (const p of PRESETS) {
    assert.match(p.id, /^[a-z0-9-]+$/);
    assert.ok(p.name && p.category && p.description.length > 20, p.id);
    assert.deepEqual(normalizeDevice(p.device), p.device, p.id);
    assert.deepEqual(normalizeRouting(p.routing), p.routing, p.id);
    const doc = fromPreset(p);
    const sites = doc.contacts;
    assert.equal(patternSize(p.pattern), sites.length, p.id);
    assert.ok(sites.length > 0 && sites.length <= MAX_CONTACTS, p.id);
    const points = sites.map(position).sort();
    assert.equal(new Set(points).size, sites.length, p.id);
    const signature = points.join('|');
    assert.ok(!signatures.has(signature), p.id);
    signatures.add(signature);
    const restored = restoreProject(JSON.parse(JSON.stringify(snapshot(doc))));
    assert.deepEqual(snapshot(restored), snapshot(doc), p.id);
    if (isComb(doc.device)) {
      const { shanks } = geometry(doc);
      assert.equal(shanks.length, p.pattern.cols, p.id);
      for (const c of sites) assert.ok(containsSite(shanks[c.col], contactBounds(c)), p.id);
    }
    if (isVertical(doc.device))
      assert.ok(
        sites.every((c) => c.w <= doc.device.shankWidth),
        p.id
      );
  }
});

test('every catalog entry routes and passes initial geometry checks with its own stack and optical keepouts', () => {
  for (const p of PRESETS) {
    const doc = fromPreset(p),
      { contacts, routing } = doc,
      g = geometry(doc);
    const result = routeDesign(contacts, routing, undefined, g);
    result.checks = checkDesign(contacts, routing, result, g);
    const checks = designReview(doc, result);
    const reasons = checks.issues.filter((i) => i.severity === 'error').map((i) => i.message);
    assert.equal(checks.errors, 0, p.id + ' ' + reasons.join(' '));
    assert.equal(checks.routed, contacts.length, p.id);
    assert.ok(Number.isFinite(checks.openArea) && checks.openArea > 0, p.id);
  }
});
