import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Plane, Raycaster, Vector3 } from 'three';
import {
  DEFAULT_ROUTING,
  generatePattern,
  normalizeRouting,
  normalizedContact,
} from '../src/lib/designer/model.js';
import { geometry, normalizeDevice } from '../src/lib/designer/device.js';
import {
  arrangeVolume,
  buildVolume,
  physicalAssembly,
  releaseVolume,
  setDetail,
  strips,
} from '../src/lib/designer/volume.js';
import { sectionPlane } from '../src/lib/designer/volume-annotation.js';
import { bendMap, bendPreview } from '../src/lib/designer/volume-bend.js';

const point = (x, y) => ({ x, y });
const near = (a, b, epsilon = 1e-4) => assert.ok(Math.abs(a - b) < epsilon, a + ' ≠ ' + b);
const design = (device = {}, settings = {}, contacts = generatePattern({ rows: 2, cols: 2 })) => ({
  name: 'Array test',
  contacts,
  device: normalizeDevice(device),
  routing: normalizeRouting(settings),
});

test('3D swept paths have physical width, correct local origin and finite coincident joins', () => {
  const path = [point(24, 30), point(50, 30), point(50, 30), point(50, 62)];
  const g = strips([{ points: path, width: 6 }], point(10, 25), 4, 1);
  g.computeBoundingBox();
  assert.deepEqual(g.boundingBox.min.toArray(), [10, 0, 1]);
  assert.deepEqual(g.boundingBox.max.toArray(), [44, 4, 41]);
  assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
  assert.ok(g.attributes.position.array.every(Number.isFinite));
  assert.ok(g.attributes.normal.array.every(Number.isFinite));
  // Every triangle on the caps and walls has outward winding.
  const at = (i) => new Vector3().fromBufferAttribute(g.attributes.position, i);
  for (let i = 0; i < g.index.count; i += 3) {
    const a = g.index.getX(i),
      b = g.index.getX(i + 1),
      c = g.index.getX(i + 2);
    const n = new Vector3().fromBufferAttribute(g.attributes.normal, a);
    assert.ok(
      at(b)
        .sub(at(a))
        .cross(at(c).sub(at(a)))
        .dot(n) > 0
    );
  }
  g.dispose();
});

test('3D masks preserve the open centre of a ring and honour aperture inset', () => {
  const ring = normalizedContact({ x: 120, y: -32, w: 100, shape: 'ring', inner: 60 });
  const model = buildVolume(design({ apertureInset: 3 }, {}, [ring]));
  const site = model.sites.get(ring.id);
  const hit = (x) =>
    new Raycaster(new Vector3(site.x + x, 1e3, site.y), new Vector3(0, -1, 0)).intersectObjects(
      model.pickable
    ).length > 0;
  assert.ok(hit(40));
  assert.equal(hit(0), false);
  assert.equal(hit(31), false);
  assert.equal(hit(49), false);
  releaseVolume(model);
});

test('the 3D envelope uses analytic extents for rotated circular and elliptic contacts', () => {
  for (const shape of ['circle', 'ellipse']) {
    const site = normalizedContact({ shape, w: 100, h: 40, rotation: 45 });
    const model = buildVolume(design({}, { substrateMargin: 0 }, [site]), { pads: [] });
    const radius = shape === 'circle' ? 50 : Math.hypot(50, 20) / Math.SQRT2;
    near(model.bounds.max.x, radius);
    near(model.bounds.min.z, -radius);
    releaseVolume(model);
  }
});

test('the planar comb reaches the specified tips and describes independent coating volumes', () => {
  const doc = design(
    {
      family: 'penetrating',
      architecture: 'comb',
      shankCount: 2,
      shankPitch: 150,
      baseY: -400,
      length: 900,
      channelDepth: 18,
      channelLength: 600,
      fluid: 'serpentine',
      gel: 'Alginate',
      gelThickness: 40,
      optical: 'led',
      lightPitch: 2,
      cover: 2,
      metalThickness: 1,
    },
    { layers: 2, substrateThickness: 8 }
  );
  const model = buildVolume(doc);
  const frame = new Box3().setFromObject(model.root.children[0]);
  near(frame.max.z + model.origin.y, 500);
  near(frame.min.z + model.origin.y, geometry(doc).board.minY);
  near(model.bounds.min.y, -8);
  near(model.bounds.max.y, 46);
  const find = (kind) => model.root.children.find((part) => part.kind === kind);
  near(new Box3().setFromObject(find('Channels')).max.y, 24);
  assert.equal(find('Lights').children[0].count, 2);
  arrangeVolume(model, { showLights: false, showChannels: false, showGel: false }, 0);
  for (const kind of ['Lights', 'Channels', 'Gel']) assert.equal(find(kind).visible, false);
  releaseVolume(model);
});

test('needle heights, selected plane and exploded spacing do not corrupt the assembled GLB root', () => {
  const doc = design(
    {
      family: 'penetrating',
      architecture: 'needles',
      length: 1500,
      tipLength: 170,
      metalThickness: 0.6,
      cover: 2.4,
      gel: 'PEG',
      gelThickness: 30,
    },
    { layers: 3, substrateThickness: 100 }
  );
  const result = {
    routes: doc.contacts.map((c, i) => ({
      contactId: c.id,
      width: 4,
      status: i ? 'routed' : 'conflict',
      layer: (i % 3) + 1,
      points: [point(c.x, c.y), point(c.x, c.y + 20)],
    })),
  };
  const model = buildVolume(doc, result);
  near(model.bounds.min.y, -100);
  near(model.bounds.max.y, 1539.6);
  const bounds = arrangeVolume(model, { layer: 2, showGel: false }, 75, true);
  assert.ok(bounds.max.y > model.bounds.max.y);
  assert.equal(model.sites.get('E1').part.visible, false);
  assert.equal(model.sites.get('E2').part.visible, true);
  const assembly = physicalAssembly(model);
  const box = new Box3().setFromObject(assembly);
  near(box.max.y * 1e6, 1539.6);
  near(box.min.y * 1e6, -100);
  assert.ok(assembly.getObjectByName('E1'));
  assert.ok(assembly.getObjectByName('E2'));
  assembly.traverse((o) => {
    assert.equal(!!o.isInstancedMesh, false);
    assert.notEqual(o.material?.name, 'Routing conflict');
    assert.notEqual(o.material?.name, 'M2');
  });
  releaseVolume(model);
});

test('section planes respect plan axes, absolute coordinates and reverse clipping', () => {
  const model = { origin: point(415, 380) };
  const bounds = new Box3(new Vector3(-90, -5, -70), new Vector3(90, 17, 70));
  const plane = new Plane();
  const section = sectionPlane(bounds, model, 'Y', 25, false, plane);
  assert.equal(section.label, 'Y = 345 µm');
  assert.ok(plane.distanceToPoint(new Vector3(120, 0, -60)) > 0);
  sectionPlane(bounds, model, 'Y', 25, true, plane);
  assert.ok(plane.distanceToPoint(new Vector3(120, 0, -60)) < 0);
  assert.equal(sectionPlane(bounds, model, 'Z', 50, true, plane).label, 'Z = 6 µm');
  assert.equal(sectionPlane(bounds, model, '', 0, false, plane), null);
  assert.ok(plane.distanceToPoint(bounds.min) > 0);
});

test('a missing locked plane cannot migrate to another metal mask in GLB', () => {
  const doc = design({}, { layers: 2 }, [normalizedContact({ id: 'A', layer: 4 })]);
  const model = buildVolume(doc, { routes: [{ contactId: 'A', layer: 4, status: 'unrouted', points: [] }] });
  const glb = physicalAssembly(model);
  assert.equal(glb.getObjectByName('A'), undefined);
  assert.equal(glb.getObjectByName('P-A'), undefined);
  releaseVolume(model);
});

test('4,096 identical sites use at most one contact draw per metal plane', () => {
  const doc = design({}, DEFAULT_ROUTING, generatePattern({ rows: 64, cols: 64 }));
  const model = buildVolume(doc);
  assert.equal(model.sites.size, 4096);
  assert.equal(
    model.pickable.reduce((n, o) => n + o.count, 0),
    4096
  );
  assert.ok(model.pickable.length <= DEFAULT_ROUTING.layers);
  releaseVolume(model);
});

test('subpixel previews restore solids on zoom and section without degrading export', () => {
  const model = buildVolume(design({}, { layers: 1 }, generatePattern({ rows: 16, cols: 16 })));
  const shape = model.pickable[0];
  assert.ok(shape.overview && shape.full);
  setDetail(model, 0.001);
  assert.equal(shape.geometry, shape.overview);
  const glb = physicalAssembly(model);
  assert.equal(glb.getObjectByName('E1').geometry, shape.full);
  assert.ok(glb.getObjectByName('P-E1'));
  setDetail(model, 0.001, shape.parent.base + shape.height / 2);
  assert.equal(shape.geometry, shape.full);
  setDetail(model, 0.001);
  setDetail(model, 1);
  assert.equal(shape.geometry, shape.full);
  releaseVolume(model);
});

test('wrap preview preserves the carrier mid-plane length and supports either bend direction', () => {
  const flat = new Box3(new Vector3(-500, -10, -100), new Vector3(500, 20, 100));
  const map = bendMap(flat, 10, 'X', 180),
    r = 1000 / Math.PI;
  near(map.radius, r);
  const vertex = (i) => map.warp(new Vector3(-500 + i * map.step, -5, 12));
  near(vertex(0).x, -r);
  near(vertex(0).y, r - 5);
  near(vertex(0).z, 12);
  let length = 0;
  for (let i = 1; i <= 1000 / map.step; i++) length += vertex(i).distanceTo(vertex(i - 1));
  // Polyline approximation of a half turn with a shared 96-interval grid.
  near(length, 1000, 0.05);
  const reverse = bendMap(flat, 10, 'Y', -180);
  const end = reverse.warp(new Vector3(16, -5, 100));
  near(end.z, 200 / Math.PI);
  near(end.y, -5 - 200 / Math.PI);
  near(end.x, 16);
  const thick = bendMap(flat, 2000, 'Y', -300);
  assert.ok(Math.abs(thick.angle) < 300 && Math.abs(thick.radius) > 1020);
});

test('a full-width track follows the carrier under bending, leaving the flat assembly unchanged', () => {
  const doc = design(
    { cover: 2, metalThickness: 0.5 },
    { layers: 1, substrateThickness: 20, substrateRadius: 0 },
    [normalizedContact({ x: -430, y: 0, w: 40, id: 'E1' })]
  );
  const model = buildVolume(doc, {
    pads: [{ id: 'P-E1', contactId: 'E1', x: 430, y: 0, w: 40, h: 30, layer: 1 }],
    routes: [
      { contactId: 'E1', points: [point(-410, 0), point(430, 0)], width: 4, layer: 1, status: 'routed' },
    ],
  });
  const preview = bendPreview(model, 20, 'X');
  const bent = preview.update(210);
  assert.ok(bent.max.y > 300 && bent.max.x < 350);
  const track = preview.root.children[1].children[0].geometry.attributes.position;
  const r = preview.map.radius;
  assert.ok(track.count > 150);
  for (let i = 0; i < track.count; i++) {
    const radius = Math.hypot(track.getX(i), track.getY(i) + 10 - r);
    assert.ok(radius >= r - 10.6 && radius <= r - 9.99);
  }
  const site = model.sites.get('E1');
  const tip = new Vector3(site.x, site.height, site.y),
    normal = new Vector3(0, 1, 0);
  preview.map.warp(tip, normal);
  const ray = new Raycaster(tip.clone().addScaledVector(normal, 5), normal.negate());
  const hit = ray.intersectObjects(preview.pickable)[0];
  assert.equal(hit.object.siteIds[hit.object.owners[hit.faceIndex]], 'E1');
  const original = new Box3().setFromObject(physicalAssembly(model));
  near(original.max.y * 1e6, 2.5);
  near(original.max.x * 1e6, 520);
  const restored = preview.update(0);
  near(restored.min.y, -20);
  near(restored.max.x, 520);
  preview.dispose();
  releaseVolume(model);
});
