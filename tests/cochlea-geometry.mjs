import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D } from '../src/lib/cochlea-lab/data.js';
import { CochleaPlace as P } from '../src/lib/cochlea-lab/science/place.js';
import { frame } from '../src/lib/cochlea-lab/science/section-frame.js';
import { anatomy, projection, pointAt } from '../src/lib/cochlea-lab/live/anatomy.js';
import { rowAzimuth, rowTilt } from '../src/lib/cochlea-lab/live/receptors.js';

D.fibers = readFileSync(new URL('../public/assets/cochlea-lab/v1/fibers.bin', import.meta.url));
const a = anatomy(D.fibers);
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
test('section coordinates and the two non-equivalent spiral centerlines', () => {
  let oc = 0,
    sg = 0,
    b = P.base(0).xyz,
    g = P.sg(0);
  for (let i = 1; i <= 5000; i++) {
    const p = i / 5000,
      t = P.base(p).xyz,
      h = P.sg(p);
    oc += dist(b, t);
    sg += dist(g, h);
    b = t;
    g = h;
  }
  for (const [i, s] of a.stations.entries()) {
    const f = frame(i / (a.stations.length - 1));
    assert.ok(Math.abs(dist(s.foot, s.edge) - f.width) < 1e-10);
    assert.ok(dist(s.rim[0], s.rim.at(-1)) < 1e-10);
  }
  console.log('OC / SG centerline mm', oc, sg);
  assert.ok(Math.abs(oc - P.L) < 0.001 && Math.abs(sg - 16.462) < 0.002);
});
test('all somas clear the minimum center separation and all 31500 peripheral paths reach their assigned cells', () => {
  const grid = new Map(),
    pitch = 0.025;
  let minimum = Infinity,
    error = 0;
  for (let i = 0; i < 31500; i++) {
    const q = pointAt(a.soma, i),
      [x, y, z] = Array.from(q, (u) => Math.floor(u / pitch));
    for (let r = x - 1; r <= x + 1; r++)
      for (let s = y - 1; s <= y + 1; s++)
        for (let t = z - 1; t <= z + 1; t++) {
          const found = grid.get(r + ',' + s + ',' + t);
          if (found) for (const other of found) minimum = Math.min(minimum, dist(q, other));
        }
    const key = x + ',' + y + ',' + z;
    if (!grid.has(key)) grid.set(key, []);
    grid.get(key).push(q);
    const hair = Array.from(pointAt(a.points, Math.floor(i / 9)));
    hair[1] -= 0.013;
    error = Math.max(error, dist(hair, pointAt(a.paths, i * 4)));
  }
  console.log('Minimum soma pitch mm / largest path registration error mm', minimum, error);
  assert.ok(minimum >= 0.0242 - 5e-7 && error < 5e-7);
});
test('hair row spacing and orientation from basal hook to apex', () => {
  for (const start of [0, 3500, 7500, 11500]) {
    const n = start ? 4000 : 3500,
      steps = [];
    for (let j = start + 1; j < start + n; j++)
      steps.push(dist(pointAt(a.points, j - 1), pointAt(a.points, j)));
    steps.sort((x, y) => x - y);
    console.log(
      'Row',
      start,
      'min, median, max pitch µm',
      steps[0] * 1000,
      steps[(steps.length - 1) / 2] * 1000,
      steps.at(-1) * 1000,
    );
    assert.ok(steps[0] > (start ? 0.0071 : 0.0082));
  }
  for (let i = 0; i < 3500; i++) {
    const p = (i + 0.5) / 3500,
      tilt = rowTilt(a.length[3500 + Math.floor(p * 4000)]),
      turn = rowAzimuth(p, tilt);
    const { project } = projection(800, 600, {
      turn,
      tilt,
      zoom: 42,
      center: P.base(p).xyz,
      shiftX: 0,
      shiftY: 0,
    });
    const j = Math.floor(p * 4000);
    const rows = [i, 3500 + j, 7500 + j, 11500 + j].map((k) => project(pointAt(a.points, k)));
    assert.ok(rows.every((r, k) => !k || r[1] < rows[k - 1][1]));
  }
});
test('tapered carrier, 16 circumferential bands and rendered centerline agree with the solver', () => {
  const m = a.carrier;
  assert.equal(m.bands.length, 16);
  let length = 0,
    minVertical = Infinity;
  for (const [j, r] of m.body.entries()) {
    if (j) length += dist(r.center, m.body[j - 1].center);
    for (const v of r.vertices) assert.ok(Math.abs(dist(v, r.center) - r.r) < 1e-10);
  }
  for (const [j, band] of m.bands.entries()) {
    const q = a.contacts[j];
    assert.ok(dist(band[6].center, q.q) < 1e-9);
    assert.ok(Math.abs(band[6].r - q.bandRadius) < 1e-10);
    assert.ok(Math.abs(band.at(-1).s - band[0].s - 0.4) < 1e-9);
    if (j) assert.ok(Math.abs(q.mm - a.contacts[j - 1].mm - 1.2) < 1e-9);
    minVertical = Math.min(minVertical, frame(q.p).xyz[1] - q.q[1] - q.bandRadius);
  }
  assert.ok(Math.abs(length - 22) < 0.002 && minVertical > 0);
  console.log('Carrier arc length and smallest vertical gap at a band center, mm', length, minVertical);
});

test('each selectable carrier matches its electrical sites and physical pad count', () => {
  for (const [id, mm, channels, pads] of [
    ['cochlear-ci622', 25, 22, 22],
    ['cochlear-ci632', 18.4, 22, 22],
    ['medel-flex28', 28, 12, 19],
    ['ab-slimj', 23, 16, 16],
    ['ab-mid-scala', 18.5, 16, 16],
    ['reference', 22, 16, 16],
  ]) {
    a.useArray(id);
    assert.equal(a.contacts.length, channels);
    const { bands, body } = a.carrier;
    assert.equal(bands.length, pads);
    assert.equal(body.at(-1).s, mm);
    let index = 0;
    for (const [j, site] of a.contacts.entries()) {
      assert.ok(site.mm > 0 && site.mm < mm && site.idx === j);
      if (j) assert.ok(site.mm > a.contacts[j - 1].mm);
      for (let k = 0; k < (site.pads?.length ?? 1); k++) {
        const band = bands[index++];
        assert.ok(dist(band[6].center, site.q) < 1e-9);
        assert.ok(band.every((r) => r.vertices.every((v) => v.every(Number.isFinite))));
      }
    }
    assert.equal(index, pads);
  }
});
