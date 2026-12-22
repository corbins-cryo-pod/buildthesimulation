import test from 'node:test';
import assert from 'node:assert/strict';
import { PRESETS } from '../src/lib/designer/catalog.js';
import { geometry } from '../src/lib/designer/device.js';
import { writeDxf } from '../src/lib/designer/dxf.js';
import { maskLayers, reticle } from '../src/lib/designer/masks.js';
import { fromPreset } from '../src/lib/designer/project.js';
import { routeDesign } from '../src/lib/designer/routing.js';

const near = (a, b, tol = 1e-6) => assert.ok(Math.abs(a - b) < tol, a + ' != ' + b);
const get = (tags, id) => tags.find(([code]) => code === id)?.[1];
const preset = (id) => fromPreset(PRESETS.find((p) => p.id === id));

// Read group codes as an independent consumer. Preserve ordered vertices and
// their optional bulges rather than comparing against a fixed output snapshot.
function parse(text) {
  assert.doesNotMatch(text, /NaN|Infinity|[^\x20-\x7e\r\n]/);
  const lines = text.trimEnd().split(/\r?\n/);
  assert.equal(lines.length % 2, 0);
  const records = [];
  for (let i = 0; i < lines.length; i += 2) {
    const code = Number(lines[i]),
      value = lines[i + 1];
    if (code === 0) records.push([]);
    records.at(-1).push([code, value]);
  }
  assert.equal(get(records.at(-1), 0), 'EOF');
  return (type) => records.filter((tags) => get(tags, 0) === type);
}

function vertices(tags) {
  assert.equal(get(tags, 70), '1');
  const points = [];
  for (const [code, value] of tags) {
    if (code === 10) points.push({ x: +value, bulge: 0 });
    if (code === 20) points.at(-1).y = +value;
    if (code === 42) points.at(-1).bulge = +value;
  }
  assert.equal(points.length, +get(tags, 90));
  assert.ok(points.length >= 3 && points.every((p) => Number.isFinite(p.x + p.y + p.bulge)));
  return points;
}

function area(points) {
  let result = 0;
  points.forEach((p, i) => {
    const q = points[(i + 1) % points.length];
    result += (p.x * q.y - p.y * q.x) / 2;
    if (p.bulge) {
      const angle = 4 * Math.atan(p.bulge);
      const radius = Math.hypot(q.x - p.x, q.y - p.y) / (2 * Math.sin(angle / 2));
      result += (radius * radius * (angle - Math.sin(angle))) / 2;
    }
  });
  return result;
}

function singleLayer(items) {
  const g = { bounds: { minX: -500, minY: -1500, maxX: 1500, maxY: 500 } };
  const text = writeDxf({}, {}, g, [{ number: 1, key: 'metal-1', items }]);
  return parse(text)('LWPOLYLINE').map(vertices);
}

test('DXF preserves millimetres, layers, block ownership and Y-up reticle placement', () => {
  const doc = preset('spectrometer');
  doc.repeat = { rows: 2, columns: 3, street: 375.5 };
  const result = routeDesign(doc.contacts, doc.routing, undefined, geometry(doc));
  const g = geometry(doc, result),
    { offsets, box } = reticle(g.bounds, doc.repeat);
  const text = writeDxf(doc, result);
  assert.match(text, /\$ACADVER\n1\nAC1015\n/);
  assert.match(text, /\$INSUNITS\n70\n4\n/);
  const records = parse(text);
  const header = records('SECTION')[0];
  const lower = header.slice(header.findIndex(([, v]) => v === '$EXTMIN'));
  near(+get(lower, 10), box.minX / 1000);
  near(+get(lower, 20), -box.maxY / 1000);
  const named = records('LAYER').map((e) => get(e, 2));
  for (const key of [
    '0',
    '01_METAL_1',
    '10_SUBSTRATE',
    '20_OPENINGS',
    '31_LIGHT',
    '40_CHANNELS',
    '90_MARKS',
  ]) {
    assert.ok(named.includes(key), key);
  }
  const blocks = records('BLOCK_RECORD');
  const ownerOf = (name) =>
    get(
      blocks.find((e) => get(e, 2) === name),
      5
    );
  assert.equal(records('BLOCK').filter((e) => get(e, 2) === 'DIE').length, 1);
  const refs = records('INSERT');
  assert.equal(refs.length, 6);
  refs.forEach((e, i) => {
    assert.equal(get(e, 2), 'DIE');
    assert.equal(get(e, 330), ownerOf('*Model_Space'));
    near(+get(e, 10), offsets[i].x / 1000);
    near(+get(e, 20), -offsets[i].y / 1000);
  });
  const contours = records('LWPOLYLINE');
  for (const e of contours) {
    assert.equal(get(e, 330), ownerOf('DIE'));
    assert.ok(named.includes(get(e, 8)));
    assert.ok(area(vertices(e)) > 0);
  }
  const once = parse(writeDxf({ ...doc, repeat: {} }, result));
  assert.equal(once('INSERT').length, 1);
  assert.equal(once('LWPOLYLINE').length, contours.length);
});

test('rotated contacts and split rings retain scale, orientation and bore', () => {
  const [bar, a, b] = singleLayer([
    { shape: 'rectangle', x: 1250, y: 350, w: 100, h: 20, rotation: 90 },
    { shape: 'ring', x: 450, y: -120, w: 100, inner: 70 },
  ]);
  near(Math.min(...bar.map((p) => p.x)), 1.24);
  near(Math.max(...bar.map((p) => p.x)), 1.26);
  near(Math.min(...bar.map((p) => p.y)), -0.4);
  near(Math.max(...bar.map((p) => p.y)), -0.3);
  near(area(bar), 0.002);
  for (const half of [a, b]) {
    assert.equal(half.length, 98);
    for (const point of half) {
      const d = Math.hypot(point.x - 0.45, point.y - 0.12);
      near(Math.min(Math.abs(d - 0.05), Math.abs(d - 0.035)), 0);
    }
  }
  const polygonArea = 48 * Math.sin(Math.PI / 48) * (0.05 ** 2 - 0.035 ** 2);
  near(area(a) + area(b), polygonArea);
});

test('physical trace contours have rounded caps and correct inner and outer joins', () => {
  const [line, corner] = singleLayer([
    {
      points: [
        { x: 100, y: 200 },
        { x: 100, y: 200 },
        { x: 1100, y: 200 },
      ],
      width: 50,
    },
    {
      points: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
        { x: 1000, y: -1000 },
      ],
      width: 100,
    },
  ]);
  assert.deepEqual(
    line.map((p) => p.bulge),
    [0, 1, 0, 1]
  );
  near(area(line), 0.05 + Math.PI * 0.025 ** 2);
  near(line[0].y, -0.225);
  assert.equal(corner.filter((p) => p.bulge === 1).length, 2);
  assert.ok(corner.some((p) => Math.abs(p.bulge - Math.tan(Math.PI / 8)) < 1e-9));
  assert.ok(corner.some((p) => p.x === 0.95 && p.y === 0.05));
  near(area(corner), 0.2 + Math.PI * 0.05 ** 2 + (Math.PI / 4 - 1) * 0.05 ** 2);
  const tight = singleLayer([
    {
      width: 100,
      points: [
        { x: 0, y: 0 },
        { x: 1000, y: 0 },
        { x: 1000, y: -1 },
        { x: 0, y: -1 },
      ],
    },
  ]);
  assert.ok(tight.length >= 2 && tight.every((poly) => area(poly) > 0));
});

test('DXF honors the mask writer when a connection is unresolved', () => {
  const doc = preset('line-32');
  doc.device = { ...doc.device, alignment: false };
  const result = routeDesign(doc.contacts, doc.routing);
  result.routes[0].status = 'unrouted';
  result.routes[1].status = 'conflict';
  const g = geometry(doc, result);
  const records = parse(writeDxf(doc, result, g, maskLayers(doc, result, g)));
  assert.ok(!records('LAYER').some((e) => get(e, 2) === '90_MARKS'));
  const tracks = records('LWPOLYLINE').filter((e) => get(e, 8) === '01_METAL_1' && get(e, 42));
  assert.equal(tracks.length, 30);
});

test('invalid, collapsed or excessive DXF geometry fails explicitly', () => {
  assert.throws(() => singleLayer([{ shape: 'circle', x: NaN, y: 0, w: 10 }]), /coordinate/);
  assert.throws(() => singleLayer([{ shape: 'ring', x: 0, y: 0, w: 10, inner: 0.0001 }]), /collapses/);
  assert.throws(
    () =>
      singleLayer([
        {
          points: [
            { x: 0, y: 0 },
            { x: 0, y: 0 },
          ],
          width: 5,
        },
      ]),
    /collapses/
  );
  assert.throws(() => singleLayer([{ points: Array(100001).fill({ x: 0, y: 0 }), width: 1 }]), /budget/);
});
