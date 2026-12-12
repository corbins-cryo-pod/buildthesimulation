import assert from 'node:assert/strict';
import test from 'node:test';
import { createNotebook, inspectPlacement, NOTEBOOK_LIMITS, NOTEBOOK_STORAGE } from '../src/lib/crystal-palace/research-notebook.js';
import { MODEL_VERSION, simulate } from '../src/lib/crystal-palace/research-model.js';

function storageAdapter(value = null) {
  return {
    value, writes: 0, full: false,
    getItem(key) { assert.equal(key, NOTEBOOK_STORAGE); return this.value; },
    setItem(key, raw) {
      assert.equal(key, NOTEBOOK_STORAGE);
      if (this.full) throw Error('Quota exceeded');
      this.value = raw;
      this.writes++;
    },
  };
}

function setupBook(storage = storageAdapter()) {
  let now = Date.UTC(2026, 1, 3);
  return createNotebook({ storage, now: () => now++ });
}

function trial(storage) {
  const notebook = setupBook(storage);
  notebook.create('Cuff 01', {});
  notebook.advance();
  notebook.advance();
  notebook.record({ drive: 0 }, 'Zero drive');
  return notebook;
}

test('specimen history locks the fabricated layout while preserving adjustable placement', () => {
  const storage = storageAdapter();
  const n = setupBook(storage);
  assert.equal(n.get().activeId, null);
  assert.equal(storage.writes, 0);
  assert.throws(() => n.advance(), /specimen/);
  assert.throws(() => n.create('  ', {}), /name/);
  const design = n.create('  Prototype  ', {});
  assert.equal(design.name, 'Prototype');
  assert.equal(n.get().activeId, design.id);
  assert.throws(() => n.record(), /inspect/);
  n.update({ design: 'microchannel', opposing: true });
  const assembled = n.advance();
  assert.equal(assembled.assembly.sourceSpanUm, 30);
  assert.equal(assembled.assembly.widthUm, 5);
  assert.equal(assembled.assembly.contactCount, 2);
  assert.throws(() => n.update({ opposing: false }), /layout/);
  assert.throws(() => n.record(), /inspect/);
  n.update({ offset: 4 });
  const inspected = n.advance();
  assert.deepEqual(inspected.history.map(x => x.stage), ['design', 'fabricated', 'inspected']);
  assert.deepEqual(inspected.history.map(x => x.setup.offset), [0, 0, 4]);
  assert.equal(inspected.inspection.overlaps > 0, true);
  assert.throws(() => n.advance(), /already inspected/);
  const run = n.record({ offset: 1, drive: 0 });
  assert.equal(run.setup.offset, 1);
  assert.equal(run.setup.drive, 0);
  assert.equal(n.get().specimens[0].inspection.offset, 4);
  assert.throws(() => n.record({ design: 'cuff' }), /layout/);
  assert.equal(n.get().runs.length, 1);
  const stored = setupBook(storage);
  assert.deepEqual(stored.get(), n.get());
  assert.equal(stored.get().specimens[0].inspection.offset, 4);
});

test('cuff rotation is a placement adjustment, with separate inspection and run angles', () => {
  const storage = storageAdapter();
  const n = setupBook(storage);
  const cuff = n.create('Rotating cuff', { angle: -180 });
  n.advance();
  n.update({ angle: 90.25 });
  const checked = n.advance();
  assert.equal(checked.inspection.angle, 90.25);
  assert.notEqual(checked.inspection.clearanceUm, inspectPlacement({ angle: 0 }).clearanceUm);
  assert.deepEqual(checked.history.map(e => e.setup.angle), [-180, -180, 90.25]);
  const first = n.record({ angle: -37.5 });
  n.record({ angle: 180 });
  assert.equal(n.get().activeId, cuff.id);
  assert.equal(n.get().specimens.length, 1);
  const raw = JSON.parse(n.serialize());
  assert.deepEqual(raw.runs.map(r => r.setup.angle), [-37.5, 180]);
  assert.equal(raw.specimens[0].setup.angle, 180);
  assert.equal(raw.specimens[0].inspection.angle, 90.25);
  const reloaded = setupBook(storage);
  assert.deepEqual(reloaded.get(), n.get());
  raw.specimens[0].inspection.angle = 0;
  const other = setupBook();
  other.importText(JSON.stringify(raw));
  assert.deepEqual(other.get(), n.get());
  assert.deepEqual(simulate(other.get().runs[0].setup).target.trace, simulate(first.setup).target.trace);
});

test('v1 notebooks with no angle restore the original fixed orientation without duplicating records', () => {
  const current = trial();
  const old = JSON.stringify(JSON.parse(current.serialize()), (key, value) => key === 'angle' ? undefined : value);
  const storage = storageAdapter(old);
  const n = setupBook(storage);
  assert.equal(storage.writes, 0);
  assert.deepEqual(n.get(), current.get());
  assert.equal(n.get().runs[0].setup.angle, 0);
  assert.equal(n.get().specimens[0].inspection.angle, 0);
  assert.deepEqual(n.importText(old), { specimens: 0, runs: 0, skipped: 2, copies: 0 });
  assert.equal(n.serialize(), current.serialize());
  const other = setupBook();
  other.importText(old);
  assert.deepEqual(other.get(), current.get());
});

test('imports reject malformed, out-of-range or inapplicable angles in all snapshots', () => {
  const n = trial();
  const before = n.serialize();
  for (const angle of [null, '0', false, -180.001, 181]) {
    for (const select of [d => d.specimens[0].setup, d => d.specimens[0].history[2].setup, d => d.runs[0].setup]) {
      const data = JSON.parse(before);
      select(data).angle = angle;
      assert.throws(() => n.importText(JSON.stringify(data)), /invalid experiment settings/);
    }
  }
  const other = setupBook();
  other.create('Microchannel', { design: 'microchannel' });
  const nonCuff = JSON.parse(other.serialize());
  assert.equal(nonCuff.specimens[0].setup.angle, 0);
  nonCuff.specimens[0].setup.angle = 1;
  assert.throws(() => n.importText(JSON.stringify(nonCuff)), /invalid experiment settings/);
  assert.equal(n.serialize(), before);
});

test('ideal C1 clearance follows the Atlas centerline, stroke and fiber radius', () => {
  const micro = inspectPlacement({ design: 'microchannel' });
  assert.equal(micro.closestId, 'A10');
  // A10 center is 10 µm from the line. Subtract stroke half-width and fiber radius.
  assert.equal(micro.clearanceUm, 10 - 2.5 - 5.6);
  assert.equal(micro.contactCount, 1);
  assert.equal(micro.overlaps, 0);
  const shifted = inspectPlacement({ design: 'microchannel', opposing: true, offset: 4 });
  assert.equal(shifted.closestId, 'A10');
  assert.equal(shifted.clearanceUm, 6 - 2.5 - 5.6);
  assert.equal(shifted.contactCount, 2);
  assert.equal(shifted.overlaps, 1);
  assert.match(shifted.summary, /projected overlap/);
  assert.equal(inspectPlacement({ design: 'intrafascicular' }).closestId, 'A13');
  assert.equal(inspectPlacement({ design: 'cuff' }).closestId, 'A10');
  assert.equal(inspectPlacement({ design: 'sieve' }).closestId, 'A04');
});

test('annotations and live controls never mutate prior run settings, active state survives reload', () => {
  const storage = storageAdapter();
  const n = trial(storage);
  const first = n.get(), run = first.runs[0];
  assert.equal(first.modelVersion, MODEL_VERSION);
  assert.throws(() => { run.setup.target = 'A21'; }, TypeError);
  assert.throws(() => { first.specimens[0].history.pop(); }, TypeError);
  const changed = n.annotate(run.id, 'Line one\r\nLine two');
  assert.equal(run.note, 'Zero drive');
  assert.equal(changed.note, 'Line one\nLine two');
  assert.deepEqual(changed.setup, run.setup);
  assert.throws(() => n.annotate(run.id, 'a'.repeat(NOTEBOOK_LIMITS.note + 1)), /characters/);
  const next = n.record({ target: 'A13', width: 50, conductivity: 0.41, drive: 2.1 });
  n.update({ drive: 3 });
  assert.equal(first.runs.length, 1);
  assert.equal(next.setup.drive, 2.1);
  const secondSpecimen = n.create('Specimen two', { design: 'sieve' });
  assert.equal(setupBook(storage).get().activeId, secondSpecimen.id);
  n.select(first.activeId);
  assert.equal(setupBook(storage).get().activeId, first.activeId);
  assert.deepEqual(setupBook(storage).get(), n.get());
  const reload = setupBook(storage).get();
  assert.equal(reload.specimens[0].setup.drive, 3);
  assert.deepEqual(simulate(next.setup).target.trace, simulate(reload.runs[1].setup).target.trace);
});

test('imports never trust calculated values and exact duplicates cause no writes', () => {
  const n = trial();
  const data = JSON.parse(n.serialize());
  data.specimens[0].assembly.widthUm = 1e9;
  data.specimens[0].inspection.clearanceUm = 12345;
  data.specimens[0].history[2].label = 'All clear';
  data.runs[0].score = 100;
  data.runs[0].setup.fake = true;
  data.runs[0].result = { target: { score: 'forged result' } };
  const raw = '\uFEFF' + JSON.stringify(data);
  const storage = storageAdapter();
  const fresh = setupBook(storage);
  assert.deepEqual(fresh.importText(raw), { specimens: 1, runs: 1, skipped: 0, copies: 0 });
  assert.deepEqual(fresh.get(), n.get());
  assert.equal(fresh.serialize(), n.serialize());
  assert.deepEqual(fresh.importText(raw), { specimens: 0, runs: 0, skipped: 2, copies: 0 });
  assert.equal(storage.writes, 1);
});

test('divergent specimen and run imports preserve local edits and parent links', () => {
  const source = trial();
  const local = setupBook(storageAdapter(source.serialize()));
  const originalId = local.get().activeId;
  local.update({ drive: 12 });
  local.annotate(local.get().runs[0].id, 'Local note');
  const raw = source.serialize();
  assert.deepEqual(local.importText(raw), { specimens: 1, runs: 1, skipped: 0, copies: 2 });
  const merged = local.get();
  assert.equal(merged.activeId, originalId);
  assert.equal(merged.specimens[0].setup.drive, 12);
  assert.equal(merged.runs[0].note, 'Local note');
  assert.equal(merged.runs[1].note, 'Zero drive');
  assert.notEqual(merged.specimens[1].id, originalId);
  assert.notEqual(merged.runs[0].id, merged.runs[1].id);
  assert.equal(merged.runs[1].specimenId, merged.specimens[1].id);
  assert.deepEqual(local.importText(raw), { specimens: 0, runs: 0, skipped: 2, copies: 0 });
  assert.deepEqual(setupBook(storageAdapter(local.serialize())).get(), merged);
});

test('distinct repeated runs are not conflated by copy matching', () => {
  const source = trial();
  const data = JSON.parse(source.serialize());
  data.runs.push({ ...data.runs[0], id: 'run-repeated' });
  const local = setupBook(storageAdapter(JSON.stringify(data)));
  for (const run of local.get().runs) local.annotate(run.id, 'New local note');
  const raw = JSON.stringify(data);
  assert.deepEqual(local.importText(raw), { specimens: 0, runs: 2, skipped: 1, copies: 2 });
  assert.deepEqual(local.importText(raw), { specimens: 0, runs: 0, skipped: 3, copies: 0 });
  assert.equal(local.get().runs.length, 4);
});

test('invalid files cannot partially mutate an existing notebook', () => {
  const storage = storageAdapter();
  const n = trial(storage);
  const raw = n.serialize(), writes = storage.writes;
  for (const tamper of [
    d => { d.version++; },
    d => { d.modelVersion = 'old'; },
    d => { d.activeId = 'spec-missing'; },
    d => { d.specimens.push(d.specimens[0]); },
    d => { d.runs.push(d.runs[0]); },
    d => { d.specimens[0].stage = 'design'; },
    d => { d.specimens[0].history[1].stage = 'inspected'; },
    d => { d.specimens[0].history[2].at = '1970-01-01T00:00:00.001Z'; },
    d => { d.specimens[0].history[1].setup.design = 'sieve'; },
    d => { d.specimens[0].name = 'one\ntwo'; },
    d => { d.runs[0].specimenId = 'spec-missing'; },
    d => { d.runs[0].createdAt = 'bad date'; },
    d => { d.runs[0].id = '__proto__'; },
    d => { d.runs[0].setup.design = 'microchannel'; },
    d => { d.runs[0].setup.drive = '2'; },
    d => { d.runs[0].setup.target = 'A34'; },
    d => { delete d.runs[0].setup.width; },
    d => { d.runs[0].setup.offset = 21; },
    d => { d.runs[0].note = 'a\u0000b'; },
    d => { d.specimens = Array(NOTEBOOK_LIMITS.specimens + 1).fill(null); },
    d => { d.runs = Array(NOTEBOOK_LIMITS.runs + 1).fill(null); },
  ]) {
    const d = JSON.parse(raw);
    tamper(d);
    assert.throws(() => n.importText(JSON.stringify(d)), undefined, String(tamper));
  }
  assert.throws(() => n.importText('😃'.repeat(262145)), /MiB/);
  assert.throws(() => n.importText('broken JSON'), /JSON/);
  assert.equal(n.serialize(), raw);
  assert.equal(storage.value, raw);
  assert.equal(storage.writes, writes);
});

test('storage errors, corrupt documents and stale writers preserve existing data and allow export', () => {
  for (const adapter of [null, { getItem() { throw Error('Blocked'); } }]) {
    const memory = trial(adapter);
    assert.match(memory.get().warning, /memory/);
    assert.equal(setupBook().importText(memory.serialize()).runs, 1);
  }
  const corrupt = storageAdapter('bad JSON');
  const temporary = trial(corrupt);
  assert.match(temporary.get().warning, /preserved/);
  assert.equal(corrupt.value, 'bad JSON');
  const s = storageAdapter();
  const first = trial(s);
  const stale = setupBook(s);
  first.update({ offset: 14 });
  stale.update({ offset: 20 });
  assert.match(stale.get().warning, /Another tab/);
  assert.equal(s.value, first.serialize());
  assert.equal(stale.get().specimens[0].setup.offset, 20);
  s.full = true;
  const good = s.value;
  first.update({ drive: 10 });
  assert.match(first.get().warning, /full/);
  assert.equal(s.value, good);
  assert.equal(JSON.parse(first.serialize()).specimens[0].setup.drive, 10);
  s.full = false;
  first.update({ drive: 11 });
  assert.equal(first.get().warning, '');
  assert.equal(first.serialize(), s.value);
});

test('merged capacity limit never evicts a specimen or applies a partial import', () => {
  const local = setupBook();
  local.create('Existing');
  const before = local.serialize();
  const imported = setupBook();
  for (let i = 0; i < NOTEBOOK_LIMITS.specimens; i++) imported.create('Design ' + i);
  assert.throws(() => local.importText(imported.serialize()), /specimens/);
  assert.equal(local.serialize(), before);
  assert.throws(() => imported.create('Overflow'), /specimens/);
  assert.equal(imported.get().specimens.length, NOTEBOOK_LIMITS.specimens);
});
