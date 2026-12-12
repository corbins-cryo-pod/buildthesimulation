import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Raycaster, Vector3} from 'three';
import {anatomyFromURL, anatomySearch, entries, lengthLabel, levels, scaleBar} from '../src/lib/crystal-palace/anatomy/catalog.js';
import {loadPlate, makeModel} from '../src/lib/crystal-palace/anatomy/model.js';

test('all twelve deep links select only registered anatomy plates', async () => {
  assert.deepEqual(levels, ['section', 'cell', 'ultra']);
  assert.equal(new Set(entries.map(e => e.id)).size, 12);
  for (const key of ['retina', 'cochlea', 'cortex', 'nerve']) {
    const group = entries.filter(e => e.key === key);
    assert.deepEqual(group.map(e => e.level), [0, 1, 2]);
    assert.equal(anatomyFromURL('?anatomy=' + key), group[0]);
    for (const e of group) assert.equal(anatomyFromURL(anatomySearch(e)), e);
  }
  for (const search of ['', '?level=cell', '?anatomy=constructor', '?anatomy=nerve&level=..%2Fmodel']) {
    assert.equal(anatomyFromURL(search), undefined);
  }
  await assert.rejects(loadPlate({...entries[0], key: '__proto__'}), /Unknown/);
  await assert.rejects(loadPlate(entries[0], AbortSignal.abort()), {name: 'AbortError'});
});

for (const entry of entries) test(entry.label + ' has scaled, indexed and annotated structures', async t => {
  const {tissue, plate} = await loadPlate(entry);
  assert.ok(tissue.sources.length > 0);
  for (const [citation, url] of tissue.sources) {
    assert.ok(citation.trim());
    assert.equal(new URL(url).protocol, 'https:');
  }
  assert.ok(plate.title.trim() && plate.description.trim());
  const model = makeModel(plate);
  t.after(() => model.dispose());
  const size = model.bounds.getSize(new Vector3()).toArray();
  assert.ok(size.every(n => n > 0));
  // Broad spans in µm catch swapped plates and nm/µm conversion errors.
  const [min, max] = [[100, 20000], [1, 1000], [.01, 10]][entry.level];
  const span = Math.max(...size);
  assert.ok(span >= min && span <= max, 'longest axis ' + span + ' µm');
  assert.ok(plate.structures.length >= 4);
  assert.equal(new Set(plate.structures.map(([name]) => name)).size, plate.structures.length);
  const parts = model.root.children;
  assert.equal(parts.length, plate.structures.length);
  let triangles = 0;
  const palette = new Set();
  for (const [i, mesh] of parts.entries()) {
    const [name, caption] = plate.structures[i];
    assert.ok(name.trim() && caption.trim());
    assert.equal(mesh.name, name);
    const {attributes, index} = mesh.geometry;
    const count = attributes.position.count;
    for (const attr of [attributes.position, attributes.normal, attributes.color]) {
      assert.equal(attr.itemSize, 3);
      assert.equal(attr.count, count);
      assert.ok(attr.array.every(Number.isFinite), name);
    }
    palette.add(attributes.color.array.slice(0, 3).join());
    assert.ok(index.count > 0 && index.count % 3 === 0, name);
    assert.ok(index.array.every(v => v < count), name);
    triangles += index.count / 3;
  }
  assert.ok(palette.size > 1);
  assert.ok(triangles <= 160000, triangles + ' triangles');
});

test('scale bars fit their viewport and preserve units through zoom', () => {
  assert.equal(lengthLabel(.001), '1 nm');
  assert.equal(lengthLabel(1), '1 µm');
  assert.equal(lengthLabel(1000), '1 mm');
  for (const [resolution, label] of [[.00025, '20 nm'], [.065, '5 µm'], [11, '1 mm']]) {
    const bar = scaleBar(resolution, 100);
    assert.equal(bar.label, label);
    assert.ok(bar.width > 0 && bar.width <= 100);
    assert.equal(lengthLabel(bar.width * resolution), label);
  }
});

test('independent projections repeat seeded geometry and release their own GPU resources', async () => {
  const {plate} = await loadPlate(anatomyFromURL('?anatomy=retina&level=ultra'));
  const a = makeModel(plate), b = makeModel(plate);
  const holder = new Group().add(a.root, b.root);
  const released = new Set();
  for (const model of [a, b]) for (const mesh of model.root.children) {
    for (const resource of [mesh.geometry, mesh.material]) {
      resource.addEventListener('dispose', () => released.add(resource));
    }
  }
  const positions = model => model.root.children.map(m => m.geometry.attributes.position.array);
  assert.deepEqual(positions(a), positions(b));
  a.dispose();
  assert.equal(a.root.parent, null);
  assert.equal(b.root.parent, holder);
  assert.equal(released.size, 2 * plate.structures.length);
  b.dispose();
  assert.equal(holder.children.length, 0);
  assert.equal(released.size, 4 * plate.structures.length);
});

test('picking sees only visible, uncut faces after moving and rotating a projection', t => {
  const m = makeModel({
    title: 'Two layers', structures: [['Front'], ['Back']],
    build(g) {
      g.box(0, [0, 0, 2], [2, 2, 1], 0x90c3b1);
      g.box(1, [0, 0, -2], [2, 2, 1], 0xefe2c5);
    }
  });
  t.after(() => m.dispose());
  const holder = new Group().add(m.root);
  holder.position.set(1, 2, 3);
  holder.rotation.set(.2, 1.3, .6);
  holder.scale.setScalar(.3);
  holder.updateMatrixWorld();
  const ray = new Raycaster(new Vector3(0, 0, 6), new Vector3(0, 0, -1));
  ray.ray.applyMatrix4(holder.matrixWorld);
  assert.equal(m.identify(ray), 0);
  m.focus(1);
  assert.equal(m.active, 1);
  assert.deepEqual(m.root.children.map(p => p.material.uniforms.emphasis.value), [-1, 1]);
  assert.equal(m.identify(ray), 0);
  m.focus(1, true);
  assert.equal(m.identify(ray), 1);
  m.focus(-1);
  assert.equal(m.identify(ray), 0);
  m.slice(.5);
  assert.equal(m.identify(ray), 1);
  m.focus(0, true);
  assert.equal(m.identify(ray), -1);
  m.slice(1);
  assert.equal(m.identify(ray), 0);
});

test('surface picks recover the modeled nanoscale dimensions on all four ultrastructure plates', async t => {
  // Intersect the actual drawing, rather than testing constants from its recipe.
  async function section(key, origin) {
    const entry = anatomyFromURL('?anatomy=' + key + '&level=ultra');
    const {plate} = await loadPlate(entry);
    const model = makeModel(plate);
    t.after(() => model.dispose());
    return (part, direction=1) => {
      const ray = new Raycaster(origin, new Vector3(0,direction,0));
      return ray.intersectObject(model.root.getObjectByName(part)).map(h => h.distance * 1000);
    };
  }
  const retina = await section('retina', new Vector3(.12,0,-.013));
  const faces = retina('Disc membranes');
  assert.equal(faces.length,20); // Four faces per disc in the upper half.
  for (let i=0;i<faces.length;i+=4) {
    assert.ok(Math.abs(faces[i+2]-faces[i+1]-4) < .001);
    if (i) assert.ok(Math.abs(faces[i]-faces[i-4]-35) < .001);
  }
  const cochlea = await section('cochlea', new Vector3(0,-.015,0));
  assert.ok(Math.abs(cochlea('Hair cell membrane')[0]+cochlea('Afferent ending',-1)[0]-20) < .01);
  const cortex = await section('cortex', new Vector3(0,0,-.12));
  assert.ok(Math.abs(cortex('Axon terminal')[0]+cortex('Spine and actin',-1)[0]-22) < .01);
  const nerve = await section('nerve', new Vector3(.29,0,-.013));
  const myelin = nerve('Compact lamellae');
  // The ray crosses slightly undulating layers off normal.
  assert.ok(myelin.length >= 16);
  for (let i=2;i<16;i+=2) assert.ok(Math.abs(myelin[i]-myelin[i-2]-16) < .5);
});
