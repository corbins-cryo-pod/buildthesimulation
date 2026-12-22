import { importDesign, projectFromArchive } from '../src/lib/designer/import.js';
import { replicate } from '../src/lib/designer/replicate.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { unzipSync, strFromU8, zipSync, strToU8 } from 'three/addons/libs/fflate.module.js';
import { PRESETS } from '../src/lib/designer/catalog.js';
import { geometry, normalizeDevice, resizeContact } from '../src/lib/designer/device.js';
import { fileFor } from '../src/lib/designer/download.js';
import { designDocument } from '../src/lib/designer/export.js';
import { writeGds } from '../src/lib/designer/gds.js';
import { maskLayers, maskSvg, reticle } from '../src/lib/designer/masks.js';
import { normalizedContact } from '../src/lib/designer/model.js';
import {
  fromPreset,
  snapshot,
  restoreProject,
  contactsCsv,
  importCsv,
  matchComb,
  freeId,
} from '../src/lib/designer/project.js';
import { designReview } from '../src/lib/designer/review.js';
import { routeDesign } from '../src/lib/designer/routing.js';
import { checkDesign } from '../src/lib/designer/checks.js';

const study = (id) => fromPreset(PRESETS.find((p) => p.id === id));
function solve(doc) {
  const { contacts, routing } = doc,
    g = geometry(doc);
  const result = routeDesign(contacts, routing, undefined, g);
  result.checks = checkDesign(contacts, routing, result, g);
  result.checks = designReview(doc, result);
  return result;
}
const close = (a, b, epsilon = 0.00001) => assert.ok(Math.abs(a - b) <= epsilon, `${a} vs ${b}`);

test('old thin-film JSON preserves hand-drawn contacts and ignores stored routing artifacts', () => {
  const d = study('grid-64');
  const v1 = designDocument('legacy', d.contacts, d.routing, { routes: [{ status: 'routed' }] }, null);
  const restored = restoreProject(v1);
  assert.deepEqual(restored.contacts, d.contacts);
  assert.equal(restored.manual, true);
  assert.equal(restored.device.family, 'surface');
  assert.equal(restored.device.alignment, false);
  assert.equal(restored.routes, undefined);
  assert.throws(() => restoreProject({ ...v1, units: 'mm' }), /micrometres/);
  assert.throws(() => restoreProject({ ...v1, version: 55 }), /version 1 or 2/);
});

test('CSV round-trips quoted names, locks and ring geometry, and distinguishes a netlist', () => {
  const c = normalizedContact({
    id: '=SUM(1,2)',
    x: 12,
    y: -3,
    shape: 'ring',
    w: 94,
    inner: 30,
    exit: 'right',
    layer: 3,
    rotation: -77,
    group: 'a "quoted" name',
  });
  const csv = contactsCsv([c]);
  assert.match(csv, /"'=SUM/);
  assert.deepEqual(importCsv(csv), [c]);
  const [site] = importCsv('\uFEFFx_um,y_um\r\n-5,10\r\n');
  assert.equal(site.w, 40);
  assert.equal(site.x, -5);
  assert.throws(() => importCsv('x_um,y_um,pad_id\n1,2,P1'), /netlist/);
  assert.throws(() => importCsv('x_um,y_um\n1e500,123'), /Check/);
  assert.throws(() => importCsv('x_um,y_um\n,"2"'), /invalid/);
  assert.throws(() => importCsv('x_um,y_um,shape\n0,3,unknown'), /invalid/);
  assert.throws(() => importCsv('x_um,y_um,contact_id\n0,1,a\n1,2,a'), /unique/);
  assert.throws(() => importCsv('x_um,y_um\n1,"oops'), /quote/);
});

test('optical clearance uses the square diagonal inside an annulus', () => {
  const doc = study('iris');
  const before = solve(doc).checks;
  assert.equal(before.routed, 48);
  assert.equal(before.errors, 0);
  doc.device = { ...doc.device, lightSize: 34 };
  assert.ok(solve(doc).checks.issues.some((i) => i.code === 'optical-metal'));
  doc.device = { ...doc.device, lightPitch: 3, lightX: -29 };
  assert.equal(geometry(doc).lights.length, 16);
  close(geometry(doc).lights[1].x, doc.contacts[3].x - 29);
});

test('insetting an opening shrinks the outside and widens the hole without changing metal', () => {
  const doc = study('iris');
  const opening = resizeContact(doc.contacts[0], -3);
  assert.deepEqual([opening.w, opening.inner], [90, 56]);
  const before = solve(doc);
  doc.device = { ...doc.device, apertureInset: 12 };
  const after = solve(doc);
  assert.equal(after.checks.openArea, 0);
  assert.equal(after.checks.totalArea, before.checks.totalArea);
  assert.ok(after.checks.issues.some((i) => i.code === 'inset'));
  assert.equal(maskLayers(doc, after).find((l) => l.key === 'openings').items.length, 48);
});

test('off-axis channels keep their offset and align to new shank pitch', () => {
  const { device: d, pattern: p } = study('capillary');
  const fitted = matchComb(d, { ...p, x: 37, cols: 2, pitchX: 555 }, p);
  assert.equal(fitted.channelX - fitted.shankX, d.channelX - d.shankX);
  assert.equal(fitted.channelPitch, 555);
  assert.equal(fitted.shankCount, 2);
  assert.equal(fitted.channelCount, 2);
});

test('gel, serpentine and waveguide projections share a bounded mask frame', () => {
  const doc = study('grid-64');
  doc.device = normalizeDevice({
    gel: 'PEG',
    gelPattern: 'sheet',
    gelMargin: 180,
    optical: 'waveguide',
    lightX: 50,
    fluid: 'serpentine',
    channelCount: 3,
    channelPitch: 110,
    channelWidth: 10,
    channelLength: 700,
    channelDepth: 12,
  });
  const result = solve(doc),
    g = geometry(doc, result);
  assert.equal(g.gel.length, 1);
  assert.equal(g.guides.length, 64);
  assert.equal(g.channels[0].points.length, 6);
  assert.equal(result.checks.channelLength, 2320);
  close(result.checks.channelVolume, 0.2784);
  const frames = new Set(
    maskLayers(doc, result).map((l) => maskSvg(doc, result, l.key).match(/viewBox="([^"]+)"/)[1])
  );
  assert.equal(frames.size, 1);
  assert.ok(
    g.marks.every(
      (m) => m.x > g.bounds.minX && m.y > g.bounds.minY && m.x < g.bounds.maxX && m.y < g.bounds.maxY
    )
  );
});

test('mask sets omit failed paths and encode all user text as data', () => {
  const doc = study('grid-64');
  doc.name = '</title><script>alert(1)</script>';
  doc.contacts = doc.contacts.slice(0, 4).map((c, i) => ({ ...c, id: '<"' + i }));
  const result = solve(doc);
  result.routes[0].status = 'conflict';
  result.routes[1].status = 'unrouted';
  const svg = maskSvg(doc, result);
  assert.doesNotMatch(svg, /<script>|data-net="<"/);
  assert.match(svg, /&lt;script&gt;/);
  assert.equal((svg.match(/data-net=/g) ?? []).length, 2);
  assert.throws(() => fileFor(doc, null, 'gds'), /Route/);
  assert.throws(() => fileFor(doc, result, 'absent'), /enabled mask/);
});

function records(bytes) {
  const out = [];
  for (let at = 0; at < bytes.length;) {
    const v = new DataView(bytes.buffer, bytes.byteOffset + at);
    const size = v.getUint16(0);
    assert.ok(size >= 4 && !(size % 2) && size <= v.byteLength);
    out.push({ type: v.getUint16(2), data: new DataView(bytes.buffer, bytes.byteOffset + at + 4, size - 4) });
    at += size;
  }
  return out;
}
function real8(data, at) {
  let value = 0;
  for (let i = 7; i > 0; i--) value = (value + data.getUint8(at + i)) / 256;
  return value * 16 ** (data.getUint8(at) - 64);
}
test('GDS uses a 1 nm grid, repeats a die by reference and flips Y once', () => {
  const doc = study('quill');
  doc.repeat = { rows: 2, columns: 3, street: 105 };
  const result = solve(doc),
    g = geometry(doc, result);
  const { offsets } = reticle(g.bounds, doc.repeat);
  const stream = records(writeGds(doc, result));
  const units = stream.find((r) => r.type === 0x0305).data;
  close(real8(units, 0), 0.001, 1e-14);
  close(real8(units, 8), 1e-9, 1e-18);
  const refs = stream.flatMap((r, i) => (r.type === 0x0a00 ? [stream[i + 2].data] : []));
  assert.equal(refs.length, 6);
  refs.forEach((ref, i) => {
    close(ref.getInt32(0) / 1000, offsets[i].x, 0.00051);
    close(-ref.getInt32(4) / 1000, offsets[i].y, 0.00051);
  });
  const layers = new Set(stream.filter((r) => r.type === 0x0d02).map((r) => r.data.getInt16(0)));
  assert.ok([1, 10, 20, 90].every((n) => layers.has(n)));
  assert.equal(stream.at(-1).type, 0x0400);
});

test('complete ZIP includes registered SVGs, a matching GDS file and restorable revision', () => {
  const d = study('summit');
  d.repeat = { columns: 3, rows: 2, street: 35 };
  const result = solve(d);
  const files = unzipSync(fileFor(d, result, 'zip').body);
  const manifest = JSON.parse(strFromU8(files['manifest.json']));
  assert.equal(manifest.copies, 6);
  assert.equal(manifest.die.routed, 36);
  const project = restoreProject(JSON.parse(strFromU8(files['project.json'])));
  assert.deepEqual(snapshot(project), snapshot(d));
  assert.deepEqual(importCsv(strFromU8(files['contacts.csv'])), d.contacts);
  assert.ok(files['interface.gds'].length > 1000);
  for (const { key } of manifest.processLayers) {
    const svg = strFromU8(files['layers/' + key + '.svg']);
    assert.match(svg, /width="[0-9.]+mm"/);
    assert.equal((svg.match(/<use /g) ?? []).length, 6);
    assert.match(svg, /id="marks"/);
  }
});

test('bank positions follow physical pin order while channel identifiers follow creation order', () => {
  const doc = study('iris');
  const result = solve(doc);
  const csv = fileFor(doc, result, 'nets').body.trim().split('\n');
  assert.match(csv[0], /bank_position,pad_x_um,pad_y_um,reason$/);
  const counts = {};
  for (const pad of result.pads) {
    const peers = result.pads.filter((p) => p.side === pad.side);
    const axis = ['bottom', 'top'].includes(pad.side) ? 'x' : 'y';
    const offset = peers.filter((p) => p[axis] < pad[axis]).length;
    counts[pad.side] = (counts[pad.side] || 0) + 1;
    assert.equal(pad.bankPosition, offset + 1);
    assert.equal(pad.contactId, doc.contacts[pad.channel - 1].id);
    const row = csv[pad.channel].split(',').map((x) => x.slice(1, -1));
    assert.equal(+row[12], offset + 1);
    assert.deepEqual([+row[13], +row[14]], [pad.x, pad.y]);
  }
  assert.equal(Object.keys(counts).length, 4);
});

test('coating audit flags a sheet wider than the supporting carrier', () => {
  const doc = study('dew');
  doc.device = normalizeDevice({ ...doc.device, gelPattern: 'sheet', gelMargin: 8000 });
  assert.ok(solve(doc).checks.issues.some((i) => i.code === 'gel-edge'));
});

test('manual microchannel overrides survive contact changes and array resizing', () => {
  const { device, pattern: p } = study('reservoir');
  const d = { ...device, channelCount: 2, channelPitch: 200 };
  assert.deepEqual(matchComb(d, { ...p, shape: 'ring' }, p), d);
  const next = matchComb(d, { ...p, cols: 5, pitchX: 620 }, p);
  assert.equal(next.channelCount, 2);
  assert.equal(next.channelPitch, 200);
});

test('channel turns spanning air between adjacent shanks are reported', () => {
  const doc = study('reservoir');
  assert.ok(!solve(doc).checks.issues.some((i) => i.code === 'channel-edge'));
  doc.device = { ...doc.device, fluid: 'serpentine' };
  assert.ok(solve(doc).checks.issues.some((i) => i.code === 'channel-edge'));
});

test('matrix and polar copies retain site locks without reusing imported IDs', () => {
  const a = normalizedContact({
    x: 100,
    y: 0,
    id: 'E999999999',
    shape: 'rectangle',
    rotation: 20,
    layer: 3,
    exit: 'left',
  });
  const contacts = [a, { ...a, x: 30, id: 'E1' }, { ...a, x: 60, id: 'E1000000000' }];
  const selection = new Set([a.id]);
  assert.equal(freeId(contacts), 2);
  const grid = replicate(contacts, selection, { kind: 'grid', cols: 2, rows: 2, dx: 110, dy: -150 });
  assert.equal(grid.total, 6);
  assert.deepEqual(
    grid.copies.map((c) => [c.x, c.y]),
    [
      [210, 0],
      [100, -150],
      [210, -150],
    ]
  );
  const radial = { kind: 'radial', turns: 4, cx: 0, cy: 0, angle: 90, orient: true };
  const polar = replicate(contacts, selection, radial);
  assert.equal(polar.total, 6);
  const c = polar.copies[0];
  close(c.x, 0);
  close(c.y, 100);
  assert.deepEqual([c.rotation, c.exit, c.layer, c.id], [110, 'left', 3, 'E2']);
  assert.ok(replicate(contacts, selection, { ...radial, cx: 100 }).error);
  assert.ok(replicate(contacts, selection, { ...radial, turns: 4096 }).error);
});

test('ZIP import restores the editable die, rejecting missing and ambiguous sources', async () => {
  const doc = study('reservoir');
  doc.repeat = { rows: 3, columns: 4, street: 125 };
  const zip = fileFor(doc, solve(doc), 'zip').body;
  const loaded = await importDesign(new File([zip], 'manifold.ZIP'));
  assert.deepEqual(snapshot(loaded), snapshot(doc));
  assert.equal(loaded.routes, undefined);
  assert.throws(() => projectFromArchive(zipSync({ 'layers/project.json': strToU8('{}') })), /top level/);
  assert.throws(
    () => projectFromArchive(zipSync({ 'project.json': strToU8('{}') })),
    /Neural Interface Designer/
  );
  await assert.rejects(() => importDesign({ size: 129e6, name: 'a.zip' }), /128 MB/);
  const csv = await importDesign(new File(['contact_id,x_um,y_um\nA,1,2'], 'custom.csv'));
  assert.equal(csv.contacts[0].id, 'A');
  assert.ok(!csv.device && !csv.routing);
  const json = await importDesign(new File([JSON.stringify(snapshot(doc))], 'project.json'));
  assert.deepEqual(snapshot(json), snapshot(loaded));
});
