import test from 'node:test';
import assert from 'node:assert/strict';
import { Raycaster, Texture, Vector3 } from 'three';
import { createNotebook } from '../src/lib/crystal-palace/research-notebook.js';
import { createResearchSession } from '../src/lib/crystal-palace/research-session.js';
import { atlasView, makeAtlasFixture, pickAtlasFixture, updateAtlasSign } from '../src/lib/crystal-palace/neural-atlas-fixture.js';

function session(onChange) {
  // Keep tests independent of the browser, including Node's optional localStorage.
  const storage = { getItem() { return this.raw ?? null; }, setItem(key, raw) { this.raw = raw; } };
  const s = createResearchSession({ notebook: createNotebook({ storage }), onChange });
  const act = (action, value) => {
    assert.equal(s.change(action, value), true, action + ' · ' + s.view().message);
    return s.view();
  };
  return { ...s, act };
}

test('Atlas design, inspection, two runs and replay follow one specimen through a layout fork', () => {
  const s = session();
  const a = s.act('atlas', { design: 'microchannel', target: 'A10', opposing: true, name: 'Opposing pair' });
  assert.equal(a.specimens[0].name, 'Opposing pair');
  assert.equal(a.result.contacts[1].id, 'C2');
  assert.equal(a.result.target.id, 'A10');
  assert.equal(s.act('advance').specimens[0].stage, 'fabricated');
  assert.equal(s.act('advance').specimens[0].stage, 'inspected');
  const run = s.act('record', 'Original').runs[0];
  s.act('set', { drive: 0, offset: 1, target: 'A09' });
  const zero = s.act('record').runs[1];
  assert.equal(zero.specimenId, a.activeId);
  assert.equal(s.view().result.target.score, 0);
  assert.equal(s.act('annotate', { id: zero.id, note: 'Zero control' }).runs[1].note, 'Zero control');
  const fork = s.act('set', { opposing: false });
  assert.notEqual(fork.activeId, a.activeId);
  assert.equal(fork.specimens.length, 2);
  assert.equal(fork.specimens[0].setup.opposing, true);
  assert.equal(fork.specimens[1].stage, 'design');
  assert.equal(fork.result.contacts[1].remote, true);
  assert.equal(s.act('set', { design: 'cuff' }).specimens.length, 2);
  s.act('advance');
  const secondFork = s.act('set', { design: 'sieve' });
  assert.equal(secondFork.specimens.length, 3);
  assert.equal(s.act('select', fork.activeId).result.setup.design, 'cuff');
  s.act('phase', .6);
  const replay = s.act('restore', run.id);
  assert.equal(replay.activeId, a.activeId);
  assert.equal(replay.phase, null);
  assert.deepEqual(replay.result.setup, run.setup);
  assert.deepEqual(replay.result.target.trace, a.result.target.trace);
  assert.deepEqual(replay.runs[0], run);
  assert.equal(replay.runs[1].setup.drive, 0);

  const other = session();
  const loaded = other.act('import', s.serialize());
  assert.equal(loaded.activeId, a.activeId);
  assert.deepEqual(loaded.result.target.trace, replay.result.target.trace);
  assert.equal(loaded.runs[1].note, 'Zero control');
});

test('pinned settings and saved references remain independent of live controls', () => {
  const s = session();
  const first = s.act('advance');
  s.act('advance');
  s.act('advance');
  const run = s.act('record').runs[0];
  s.act('set', { drive: 2 });
  const pin = s.act('pin');
  assert.equal(pin.baselineId, null);
  assert.equal(pin.baseline.setup.drive, 2);
  const zero = s.act('set', { drive: 0 });
  assert.equal(zero.baseline.target.score, pin.result.target.score);
  assert.equal(zero.result.target.score, 0);
  const compared = s.act('compare', run.id);
  assert.equal(compared.baselineId, run.id);
  assert.deepEqual(compared.baseline.target.trace, first.result.target.trace);
  assert.equal(compared.result.setup.drive, 0);
  assert.equal(s.act('compare', null).baseline, null);
  s.act('compare', run.id);
  s.act('layer', 'response');
  assert.equal(s.act('phase', 1.5).phase, 1);
  assert.equal(s.act('phase', -.5).phase, 0);
  const next = s.act('atlas', { design: 'intrafascicular', target: 'A13' });
  assert.equal(next.layer, 'anatomy');
  assert.equal(next.phase, null);
  assert.equal(next.baseline, null);
  assert.equal(next.baselineId, null);
  assert.ok(next.result.overlaps.includes('A13'));
  s.act('advance');
  assert.ok(s.act('advance').specimens.at(-1).inspection.overlaps > 0);
  const diagnostic = s.act('record', 'Projected overlap').runs.at(-1);
  s.act('restore', run.id);
  assert.deepEqual(s.act('restore', diagnostic.id).result.overlaps, next.result.overlaps);
});

test('controller surfaces failed actions without changing saved work or live settings', () => {
  const events = [];
  const s = session((view, action) => events.push({ view, action }));
  s.act('create', 'Draft');
  const before = s.serialize(), result = s.view().result;
  for (const [action, value] of [['record'], ['restore', 'missing'], ['compare', 'missing'],
    ['select', 'missing'], ['annotate', { id: 'missing', note: '' }], ['unknown']]) {
    assert.equal(s.change(action, value), false);
    const last = events.at(-1);
    assert.equal(last.action, action);
    assert.equal(last.view.error, true);
    assert.ok(last.view.message);
    assert.equal(last.view.result, result);
    assert.equal(s.serialize(), before);
  }
  assert.equal(s.act('advance').error, false);
  assert.equal(events.length, 8);
});

test('desktop and controller rays distinguish the sign button, ordinary board, and specimen', () => {
  const fixture = makeAtlasFixture();
  fixture.updateMatrixWorld(true);
  const sign = fixture.getObjectByName('Atlas experiment sign');
  const button = sign.localToWorld(new Vector3(.19, .06, 0));
  const title = sign.localToWorld(new Vector3(0, 0, 0));
  const cuff = fixture.getObjectByName('Inspect cuff').localToWorld(new Vector3(0, .029, .02));
  for (const origin of [new Vector3(atlasView.x, 1.62, atlasView.z),
    new Vector3(atlasView.x + .07, 1.28, atlasView.z - .02)]) {
    const ray = point => new Raycaster(origin, point.clone().sub(origin).normalize(), .001, 18);
    const hit = pickAtlasFixture(fixture, ray(button));
    assert.equal(hit?.experiment, true);
    assert.ok(Math.abs(hit.distance - origin.distanceTo(button)) < 1e-6);
    assert.equal(pickAtlasFixture(fixture, ray(button), () => true), null);
    const plain = pickAtlasFixture(fixture, ray(title));
    assert.ok(plain && !plain.experiment);
    assert.equal(pickAtlasFixture(fixture, ray(cuff)).design, 'cuff');
    const far = origin.clone().sub(button).normalize().multiplyScalar(6).add(button);
    assert.equal(pickAtlasFixture(fixture, new Raycaster(far, button.clone().sub(far).normalize())), null);
  }
});

test('board refreshes only for changed readouts and prioritizes overlap warnings', () => {
  const fixture = makeAtlasFixture();
  const writes = [];
  const ctx = { fillRect() {}, fillText(line) { writes.push(line); } };
  const texture = new Texture({ getContext: () => ctx });
  fixture.getObjectByName('Atlas experiment sign').material.map = texture;
  const s = session(view => updateAtlasSign(fixture, view));
  s.act('create', 'Cuff');
  assert.match(writes.at(-1), /A09.*Passive peak.*mV.*design/);
  const version = texture.version;
  s.act('layer', 'field');
  s.act('phase', .4);
  assert.equal(texture.version, version);
  assert.equal(writes.length, 1);
  s.act('advance');
  s.act('advance');
  s.act('set', { drive: 0 });
  s.act('record');
  assert.match(writes.at(-1), /Zero drive.*inspected.*1 run/);
  s.act('set', { design: 'intrafascicular', target: 'A13' });
  assert.match(writes.at(-1), /A13.*Overlap.*A13/);
  assert.equal(texture.version, writes.length);
  texture.dispose();
});
