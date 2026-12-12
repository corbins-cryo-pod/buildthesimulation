import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createResearchPanel } from '../src/lib/crystal-palace/research-panel.js';
import { createResearchSession } from '../src/lib/crystal-palace/research-session.js';
import { createNotebook } from '../src/lib/crystal-palace/research-notebook.js';

// Drive the same THREE.Ray path as a Quest controller. Only the 2D text and
// paint operations are stubbed. The scene, solver and notebook are real.
function bench(t) {
  const labels = new Map(), drawn = [];
  const ctx = {
    ellipse() {}, save() {}, restore() {}, clip() {}, rect() {}, drawImage() {},
    createImageData(w, h) { return { data: new Uint8ClampedArray(w * h * 4) }; },
    putImageData() {},
    beginPath() {}, moveTo() {}, lineTo() {}, stroke() {}, fill() {}, strokeRect() {}, setLineDash() {},
    arc(x, y, r) { drawn.push([x, y, r]); },
    measureText(s) { return { width: s.length * 10 }; },
    fillText(s, x, y) { labels.set(s, [x, y]); },
    fillRect(x, y) { if (x === 0 && y === 0) { labels.clear(); drawn.length = 0; } }
  };
  const oldDocument = globalThis.document;
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera();
  const rig = new THREE.Group();
  rig.position.set(4, 0, -3);
  rig.rotation.y = .54;
  rig.add(camera);
  scene.add(rig);
  camera.position.y = 1.37;
  let panel, saved = null;
  const commands = [];
  const notebook = createNotebook({ storage: {
    getItem: () => saved, setItem: (_, value) => { saved = value; }
  } });
  const session = createResearchSession({ notebook, onChange: v => panel.paint(v) });
  t.after(() => {
    if (oldDocument === undefined) delete globalThis.document;
    else globalThis.document = oldDocument;
  });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  panel = createResearchPanel({ scene, dispatch: (key, value) => {
    commands.push([key, value]);
    if (!['project', 'close', 'scope', 'scope-clear'].includes(key)) assert.ok(session.change(key, value), session.view().message);
  } });
  t.after(() => panel.dispose());
  panel.paint(session.view());
  panel.open(camera);
  const frame = scene.children.find(child => child !== rig);
  const face = frame.children[0], texture = face.material.map;
  function aim(x, y) {
    const { width, height } = texture.image;
    const u = face.geometry.parameters.width / width;
    const p = frame.localToWorld(new THREE.Vector3((x - width / 2) * u, (height / 2 - y) * u, 0));
    const eye = camera.getWorldPosition(new THREE.Vector3());
    return new THREE.Ray(eye, p.sub(eye).normalize());
  }
  function button(label) {
    assert.ok(labels.has(label), 'Missing control ' + label);
    return aim(...labels.get(label));
  }
  function click(label) { assert.ok(panel.select(button(label)), label); }
  return { scene, camera, frame, panel, session, commands, texture, labels, drawn, aim, button, click };
}

test('Design plate selects fibers and adjusts the layout without leaking through inert panel space', t => {
  const { panel, texture, camera, session, commands, drawn, click, aim, button } = bench(t);
  const version = texture.version;
  assert.equal(panel.hover(button('Sieve')), true);
  panel.tick(camera);
  assert.equal(panel.hover(button('Surface cuff')), true);
  assert.equal(panel.hover(null), false);
  assert.equal(texture.version, version);
  assert.equal(panel.select(aim(5, 90)), true);
  assert.equal(panel.select(aim(-5, 90)), false);
  assert.equal(commands.length, 0);
  const [x, y] = drawn[0];
  assert.equal(panel.select(aim(x, y)), true);
  assert.equal(session.view().result.target.id, 'A01');
  click('Microchannel');
  click('Remote return');
  assert.equal(session.view().result.setup.opposing, true);
  click('Sieve');
  assert.equal(session.view().result.setup.opposing, false);
  click('Field');
  assert.equal(session.view().layer, 'field');
  click('Project in room');
  assert.deepEqual(commands.at(-1), ['project', undefined]);
});

test('Grip follows one hand through rotation and translation, preserves hit registration and releases on tracking loss', t => {
  const { panel, frame, scene, camera, texture, button, click } = bench(t);
  const a = new THREE.Group(), b = new THREE.Group();
  scene.add(a, b);
  a.position.set(3, .8, -3);
  const origin = frame.position.clone(), rotation = frame.quaternion.clone();
  assert.ok(panel.startGrip(button('Nerve bench'), a));
  const version = texture.version;
  assert.ok(panel.holding && panel.holds(a));
  assert.ok(panel.startGrip(button('Nerve bench'), b));
  assert.equal(panel.endGrip(b), false);
  assert.equal(panel.holds(b), false);
  panel.tick(camera);
  assert.ok(frame.position.distanceTo(origin) < 1e-8);
  a.position.y += .25;
  a.rotation.y = .3;
  panel.tick(camera);
  assert.ok(Math.abs(frame.position.y - origin.y - .25) < 1e-6);
  assert.ok(Math.abs(frame.quaternion.angleTo(rotation) - .3) < 1e-6);
  assert.equal(texture.version, version);
  a.visible = false;
  panel.tick(camera);
  assert.equal(panel.holding, false);
  assert.equal(panel.endGrip(), false);
  click('Recenter');
  const eye = camera.getWorldPosition(new THREE.Vector3());
  const ray = new THREE.Ray(eye, frame.position.clone().sub(eye).normalize());
  assert.ok(ray.direction.dot(camera.getWorldDirection(new THREE.Vector3())) > .95);
  click('Follow me');
  const p = frame.position.clone();
  camera.position.y -= .22;
  panel.tick(camera);
  assert.ok(Math.abs(frame.position.y - p.y + .22) < 1e-6);
  click('Pin in room');
  const pinned = frame.position.clone();
  camera.position.y += .2;
  panel.tick(camera);
  assert.ok(pinned.distanceTo(frame.position) < 1e-8);
});

test('Fold, size, close, reopen and disposal preserve the face and remove all resources', t => {
  const { panel, frame, scene, texture, camera, button, aim, click } = bench(t);
  click('Fold');
  assert.ok(texture.repeat.y < .2);
  assert.equal(panel.hover(aim(300, 300)), false);
  assert.equal(panel.select(aim(300, 300)), false);
  for (let i = 0; i < 10; i++) click('+');
  assert.ok(Math.abs(frame.scale.x - 1.45) < 1e-6);
  for (let i = 0; i < 10; i++) click('−');
  assert.ok(Math.abs(frame.scale.x - .65) < 1e-6);
  click('Unfold');
  assert.equal(texture.repeat.y, 1);
  const close = button('Close');
  click('Close');
  assert.equal(panel.visible, false);
  assert.equal(panel.select(close), false);
  panel.open(camera);
  assert.ok(panel.visible);
  let disposals = 0;
  texture.addEventListener('dispose', () => disposals++);
  panel.dispose();
  panel.dispose();
  assert.equal(disposals, 1);
  assert.ok(!scene.children.includes(frame));
  panel.open(camera);
  assert.equal(panel.visible, false);
});

test('An XR run travels from design to inspection, pulse, notebook, comparison and restoration', t => {
  const { session, click, labels, panel, aim } = bench(t);
  click('Create specimen');
  click('Fabricate');
  click('Inspect');
  assert.equal(session.view().specimens[0].stage, 'inspected');
  click('03   Pulse');
  click('Pin reference');
  const original = session.view().baseline;
  click('Pause at peak');
  assert.equal(session.view().phase, original.target.peakTime);
  assert.equal(session.view().layer, 'response');
  assert.ok(panel.select(aim(401, 410)));
  assert.ok(Math.abs(session.view().phase - .5) < .01);
  click('Play response');
  assert.equal(session.view().phase, null);
  click('Clear reference');
  click('Save run');
  assert.equal(session.view().runs.length, 1);
  click('Compare');
  assert.equal(session.view().baselineId, session.view().runs[0].id);
  click('Zero drive');
  assert.equal(session.view().result.target.score, 0);
  assert.equal(session.view().baseline.target.score, original.target.score);
  click('04   Notebook');
  click('Restore');
  assert.equal(session.view().result.target.score, original.target.score);
  for (let i = 0; i < 4; i++) click('Save run');
  click('Older');
  assert.ok(labels.has('Run 1   ·   Surface cuff   ·   A09'));
  click('Newer');
  assert.ok(labels.has('Run 5   ·   Surface cuff   ·   A09'));
  click('02   Specimens');
  click('Duplicate as new design');
  assert.equal(session.view().specimens.length, 2);
  assert.equal(session.view().specimens[1].stage, 'design');
});

test('No-drive ties, overlaps and unmatched anatomies are explicit in XR', t => {
  const { session, labels, click, aim, panel } = bench(t);
  click('Intrafascicular');
  assert.ok(labels.has('C1 overlap   A13'));
  click('03   Pulse');
  click('Pin reference');
  click('Zero drive');
  assert.ok(labels.has('All tied'));
  assert.ok(labels.has('Zero-drive control. All fibers are at rest.'));
  click('01   Design');
  assert.ok(labels.has('All fibers tied'));
  click('Field');
  assert.ok(labels.has('±0 mV'));
  click('Sieve');
  click('03   Pulse');
  assert.ok(labels.has('Different targets or fiber layouts.'));
  panel.select(aim(982.5, 330)); // Middle of the current scale
  assert.equal(session.view().result.setup.drive, 50);
  assert.ok(panel.select(aim(401, 378)));
  assert.equal(session.view().layer, 'response');
  click('01   Design');
  assert.ok(labels.has('0.499 ms'));
});

test('Handbook and multi-page run notes can be read in place without altering the notebook', t => {
  const { session, click, labels } = bench(t);
  click('Handbook');
  assert.ok(labels.has('One nerve, two contacts'));
  click('Next');
  assert.ok(labels.has('Inspect the drawing'));
  click('Previous');
  click('Open design');
  click('Create specimen');
  click('Fabricate');
  click('Inspect');
  click('Save run');
  const note = 'Line one\n' + 'z'.repeat(1100) + '\nDone.';
  assert.ok(session.change('annotate', { id: session.view().runs[0].id, note }));
  const saved = session.serialize();
  click('Read note');
  assert.ok(labels.has('Line one'));
  assert.ok(!labels.has('Done.'));
  click('Next');
  assert.ok(labels.has('Done.'));
  click('Back to run');
  assert.ok(labels.has('Read note'));
  assert.equal(saved, session.serialize());
});

test('At the projector the plate docks below the line of sight, and recenter brings it back into view', t => {
  const { panel, camera, frame, click } = bench(t);
  panel.close();
  panel.open(camera, true);
  const eye = camera.getWorldPosition(new THREE.Vector3());
  const sight = new THREE.Ray(eye, camera.getWorldDirection(new THREE.Vector3()));
  assert.ok(frame.position.y < eye.y - .5);
  assert.equal(panel.hover(sight), false);
  click('Recenter');
  assert.equal(panel.hover(sight), true);
  click('Fold');
  assert.equal(panel.hover(sight), false);
});

test('XR cuff rotation moves both contacts, preserves inspected and saved angles, and leaves scope controls accessible', t => {
  const { session, panel, aim, labels, click, commands } = bench(t);
  const original = session.view().result.contacts;
  const angleTitle = 'Cuff rotation   ·   clockwise +';
  assert.ok(labels.has(angleTitle));
  assert.ok(panel.select(aim(1209, 568))); // Fine clockwise step
  assert.equal(session.view().result.setup.angle, 5);
  for (const [i, contact] of session.view().result.contacts.entries()) {
    assert.notDeepEqual(contact.path, original[i].path);
  }
  assert.ok(panel.select(aim(1039, 603))); // Brass track at three quarters
  assert.equal(session.view().result.setup.angle, 90);
  click('Create specimen');
  click('Fabricate');
  click('Inspect');
  click('01   Design');
  assert.ok(panel.select(aim(654, 568)));
  assert.equal(session.view().result.setup.angle, 85);
  click('02   Specimens');
  assert.ok([...labels.keys()].some(k => k.startsWith('Offset 0 µm   ·   90°')));
  click('Save run');
  assert.ok(labels.has('0 µm   ·   85°'));
  click('Compare');
  assert.ok(labels.has('Dashed reference   ·   Surface cuff   ·   85°'));
  click('View on scope 09-05');
  click('Clear scope');
  assert.deepEqual(commands.slice(-2).map(([k]) => k), ['scope', 'scope-clear']);
  click('01   Design');
  click('Sieve');
  assert.equal(session.view().result.setup.angle, 0);
  assert.ok(!labels.has(angleTitle));
  click('04   Notebook');
  click('Restore');
  assert.equal(session.view().result.setup.angle, 85);
});

test('A gripped handbook leaf curls under the owning hand without moving or repainting the panel', t => {
  const { panel, scene, frame, camera, texture, labels, aim, click, commands } = bench(t);
  click('Handbook');
  click('+');
  const a = new THREE.Group(), b = new THREE.Group();
  scene.add(a, b);
  const pose = frame.matrixWorld.clone();
  const right = new THREE.Vector3(1, 0, 0).transformDirection(pose);
  assert.ok(panel.startGrip(aim(1206, 436), a));
  assert.ok(panel.turning && panel.holds(a));
  const leaf = frame.getObjectByName('Turning page');
  assert.ok(leaf.visible);
  const snapshot = leaf.material.map;
  const versions = [texture.version, snapshot.version];
  a.position.addScaledVector(right, -.14);
  panel.tick(camera);
  const xyz = leaf.geometry.attributes.position;
  assert.ok(xyz.array.every(Number.isFinite));
  assert.ok(xyz.array.some((v, i) => i % 3 === 2 && v > .05));
  assert.ok(frame.matrixWorld.equals(pose));
  // The second ray is entirely outside the panel. Neither a room gesture
  // nor a trigger on a live footer control should pass through this drag.
  assert.ok(panel.startGrip(aim(-50, 440), b));
  assert.ok(panel.select(aim(-50, 440)));
  click('Create specimen');
  assert.equal(commands.length, 0);
  assert.equal(panel.endGrip(b), false);
  assert.ok(panel.holds(a));
  a.position.addScaledVector(right, .12);
  panel.tick(camera);
  assert.deepEqual([texture.version, snapshot.version], versions);
  assert.ok(panel.endGrip(a));
  assert.ok(labels.has('One nerve, two contacts'));
  assert.ok(!panel.turning && !leaf.visible && !panel.holding);
  // Sample the final pose even if release precedes the next display frame.
  panel.startGrip(aim(1206, 436), a);
  a.position.addScaledVector(right, -.15);
  panel.endGrip(a);
  assert.ok(labels.has('Inspect the drawing'));
  panel.startGrip(aim(73, 436), a);
  a.position.addScaledVector(right, .18);
  panel.endGrip(a);
  assert.ok(labels.has('One nerve, two contacts'));
  let releases = 0;
  for (const resource of [leaf.geometry, leaf.material, snapshot]) {
    resource.addEventListener('dispose', () => releases++);
  }
  panel.dispose();
  assert.equal(releases, 3);
});

test('Loss, explicit cancellation, closing and external updates discard a pending page turn', t => {
  const { panel, camera, frame, scene, session, labels, aim, click } = bench(t);
  click('Handbook');
  const hand = new THREE.Group();
  scene.add(hand);
  for (const interrupt of [
    () => { hand.visible = false; panel.tick(camera); hand.visible = true; },
    () => panel.endGrip(hand, true),
    () => { panel.close(); panel.open(camera); },
    () => panel.paint(session.view())
  ]) {
    assert.ok(panel.startGrip(aim(1206, 436), hand));
    hand.position.addScaledVector(new THREE.Vector3(1, 0, 0).transformDirection(frame.matrixWorld), -.19);
    panel.tick(camera);
    interrupt();
    assert.equal(panel.endGrip(hand), false);
    assert.ok(!panel.turning && !panel.holding);
    assert.ok(labels.has('One nerve, two contacts'));
  }
  // No earlier page, so the unmarked margin still carries the instrument.
  assert.ok(panel.startGrip(aim(73, 436), hand));
  assert.ok(panel.holding && !panel.turning);
  panel.endGrip(hand);
});

test('Grip turns work on a saved run note without changing the record', t => {
  const { panel, frame, scene, session, labels, aim, click } = bench(t);
  for (const label of ['Create specimen', 'Fabricate', 'Inspect', 'Save run']) click(label);
  const id = session.view().runs[0].id;
  assert.ok(session.change('annotate', {id, note: 'First\n' + 'row\n'.repeat(7) + 'Last'}));
  const saved = session.serialize();
  click('Read note');
  const hand = new THREE.Group();
  scene.add(hand);
  for (const [x, sign, target] of [[1206, -1, 'Last'], [73, 1, 'First']]) {
    panel.startGrip(aim(x, 436), hand);
    assert.ok(panel.turning);
    hand.position.addScaledVector(new THREE.Vector3(1, 0, 0).transformDirection(frame.matrixWorld), sign * .2);
    panel.endGrip(hand);
    assert.ok(labels.has(target));
  }
  click('Back to run');
  assert.equal(session.serialize(), saved);
});
