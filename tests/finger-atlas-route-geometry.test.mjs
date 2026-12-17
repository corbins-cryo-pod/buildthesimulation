import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { Ray, Vector3 } from 'three';
import { createAtlasModel } from '../src/lib/finger-atlas-v4/model.mjs';
import { placeCorticalRouteCells } from '../src/lib/finger-atlas-v4/cortical-model.mjs';
import { getPreservedCellRegistration, registeredCellBranches, registerPreservedModel, transformPreservedPoint } from '../src/lib/finger-atlas-v4/preserved-registration.mjs';

const read = path => JSON.parse(readFileSync(new URL('../public' + path, import.meta.url)));
const manifest = read('/assets/finger-pathway-atlas/v4/cells/manifest.json');
const scaffold = read('/assets/finger-pathway-atlas/v4/scaffold.json');
const model = placeCorticalRouteCells(registerPreservedModel(createAtlasModel(), manifest));
const byId = new Map(model.cells.map(c => [c.id, c]));
const axon = cell => cell.branches.find(branch => branch.role === 'axon').points;

// Use the original full-resolution triangles, not the clustered overview.
// Index triangles by 8 mm tiles so we can check each entire segment
// (the vertices alone can clear a bone while a segment passes through it).
const tile = value => Math.floor(value / 8);
function surface(record) {
  const data = read(record.detail.url);
  const decode = (s, Type) => {
    const bytes = Buffer.from(s, 'base64');
    return new Type(bytes.buffer, bytes.byteOffset, bytes.byteLength / 4);
  };
  const p = decode(data.p, Float32Array), indices = decode(data.i, Uint32Array);
  const tiles = new Map();
  for (let j = 0; j < indices.length; j += 3) {
    const a = 3 * indices[j], b = 3 * indices[j + 1], c = 3 * indices[j + 2];
    const left = tile(Math.min(p[a], p[b], p[c])), right = tile(Math.max(p[a], p[b], p[c]));
    const low = tile(Math.min(p[a + 1], p[b + 1], p[c + 1])), high = tile(Math.max(p[a + 1], p[b + 1], p[c + 1]));
    for (let x = left; x <= right; x++) for (let y = low; y <= high; y++) {
      const key = `${x}/${y}`;
      if (!tiles.has(key)) tiles.set(key, []);
      tiles.get(key).push(j);
    }
  }
  const ray = new Ray(), a = new Vector3(), b = new Vector3(), c = new Vector3(), hit = new Vector3();
  function intersections(start, end) {
    const left = tile(Math.min(start[0], end[0])), right = tile(Math.max(start[0], end[0]));
    const low = tile(Math.min(start[1], end[1])), high = tile(Math.max(start[1], end[1]));
    ray.origin.fromArray(start);
    const length = ray.direction.fromArray(end).sub(ray.origin).length();
    ray.direction.normalize();
    const hits = [];
    for (let x = left; x <= right; x++) for (let y = low; y <= high; y++) {
      for (const j of tiles.get(`${x}/${y}`) || []) {
        a.fromArray(p, 3 * indices[j]);
        b.fromArray(p, 3 * indices[j + 1]);
        c.fromArray(p, 3 * indices[j + 2]);
        if (!ray.intersectTriangle(a, b, c, false, hit) || tile(hit.x) !== x || tile(hit.y) !== y) continue;
        const d = hit.distanceTo(ray.origin);
        if (d <= length) hits.push(d);
      }
    }
    return hits;
  }
  const anterior = ([x, y, z]) => intersections([x, y, z], [x, y, 250]);
  return { ...record, intersections, anterior, inside: point => anterior(point).length % 2 === 1 };
}
const surfaces = new Map();
function get(id) {
  if (!surfaces.has(id)) surfaces.set(id, surface(scaffold.meshes.find(s => s.id === id)));
  return surfaces.get(id);
}
const skin = get('FMA7163');
const bones = scaffold.meshes.filter(s => s.category === 'bone').map(s => get(s.id));

test('registered template bounding corners lie inside the body and outside the bones', () => {
  const templates = new Map(manifest.templates.map(t => [t.key, t]));
  for (const cell of model.cells) {
    for (const registration of getPreservedCellRegistration(cell, manifest)) {
      const bounds = templates.get(registration.templateKey).boundsUm;
      for (let i = 0; i < 8; i++) {
        const corner = [bounds[i & 1][0], bounds[(i >> 1) & 1][1], bounds[i >> 2][2]];
        const p = transformPreservedPoint(corner, registration);
        assert.ok(skin.inside(p), `${cell.id} / ${registration.anchor} outside skin`);
        for (const bone of bones) {
          if (bone.bounds[0].some((v, k) => p[k] < v || p[k] > bone.bounds[1][k])) continue;
          assert.ok(!bone.inside(p), `${cell.id} / ${registration.anchor} in ${bone.name}`);
        }
      }
    }
  }
});

test('registered route centerlines stay beneath the skin and clear the skeleton', () => {
  const barriers = [...bones, skin];
  const failures = [];
  for (const cell of model.cells) {
    const display = registeredCellBranches(cell, getPreservedCellRegistration(cell, manifest));
    for (const branch of display) {
      for (let j = 1; j < branch.points.length; j++) {
        const start = branch.points[j - 1], end = branch.points[j];
        for (const s of barriers) {
          if (s.bounds[0].some((v, k) => Math.max(start[k], end[k]) < v || Math.min(start[k], end[k]) > s.bounds[1][k])) continue;
          if (s.intersections(start, end).length) failures.push(`${branch.id} / segment ${j} / ${s.name}`);
        }
      }
    }
  }
  assert.deepEqual(failures, []);
});

test('distinct cells never reuse an identical stretch of axon', () => {
  const seen = new Map();
  for (const cell of model.cells) {
    const points = axon(cell);
    for (let i = 1; i < points.length; i++) {
      const key = JSON.stringify([points[i - 1], points[i]]);
      assert.ok(!seen.has(key), `${cell.id} duplicates part of ${seen.get(key)}`);
      seen.set(key, cell.id);
    }
  }
});

test('index sites are beneath the palmar skin and proximal sites remain on the finger', () => {
  const offsets = { free: .4, merkel: .55, meissner: .65, sa2: 1.45, pacinian: 2.25 };
  for (const cell of model.cells.filter(c => c.type in offsets)) {
    const hits = skin.anterior(cell.terminal);
    assert.equal(hits.length, 1, cell.id);
    assert.ok(Math.abs(hits[0] - offsets[cell.type]) < .006, cell.id);
    assert.ok(cell.terminal[1] < get('FMA24451').bounds[1][1], cell.id);
  }
});

test('the forearm targets lie in the corresponding muscles and intrinsic targets lie inside the hand', () => {
  for (const cell of model.cells.filter(c => ['spindle', 'golgi', 'lower-motor'].includes(c.type))) {
    assert.ok(skin.inside(cell.terminal), cell.id);
    if (cell.nerve === 'ulnar') {
      assert.ok(cell.terminal[1] < -450, cell.id);
    } else {
      const muscle = get(cell.nerve === 'radial' ? 'FMA38525' : 'FMA38479');
      assert.ok(muscle.inside(cell.terminal), `${cell.id} outside ${muscle.name}`);
    }
  }
});

test('relay, transit and crossing landmarks agree with the original brainstem and thalamus', () => {
  const medulla = get('FMA62004'), pons = get('FMA67943'), thalamus = get('FMA258716');
  for (const route of model.routes) {
    const stop = region => route.landmarks.find(s => s.region === region).point;
    assert.ok(pons.inside(stop('pons')), route.id);
    const midbrain = stop('midbrain');
    assert.ok(midbrain[1] > pons.bounds[1][1] && midbrain[1] < thalamus.bounds[0][1], route.id);
    if (route.kind === 'motor') {
      const points = axon(byId.get(route.cellIds[0]));
      assert.ok(points.slice(1).every((p, i) => !thalamus.intersections(points[i], p).length), route.id);
      assert.ok(Math.abs(stop('medulla')[0]) < 1e-9, route.id);
    } else {
      assert.ok(thalamus.inside(stop('thalamus')), route.id);
    }
    if (route.kind === 'pain') {
      const [entry, crossing] = route.landmarks.filter(s => s.region === 'spinal');
      assert.ok(entry.point[0] < 0 && Math.abs(crossing.point[0]) < 1e-9, route.id);
    } else {
      assert.ok(medulla.inside(stop('medulla')), route.id);
    }
  }
});
