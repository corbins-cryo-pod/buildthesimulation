import test from 'node:test';
import assert from 'node:assert/strict';
import {createNotebook, inspectPlacement, placementMatches, NOTEBOOK_LIMITS}
  from '../src/lib/crystal-palace/research-notebook.js';

function store(raw = null) {
  return { raw, saves: 0, getItem() { return this.raw; }, setItem(key, value) { this.raw = value; this.saves++; } };
}
function book(storage = store()) {
  let clock = Date.UTC(2026, 11, 8);
  return createNotebook({storage, now: () => clock++});
}

test('the same rotated specimen travels through CAD, inspection and two runs with separate check prefixes', () => {
  const storage = store(), n = book(storage);
  const {id} = n.create('Test cuff', {angle: -30});
  const fabricated = n.review('01-01', 'desk', id);
  assert.equal(storage.saves, 2);
  assert.equal(fabricated.stage, 'fabricated');
  assert.equal(fabricated.checks[0].at, fabricated.history[1].at);
  assert.throws(() => n.update({design:'sieve'}));
  n.update({target:'A10', width:135, conductivity:.43, drive:0});
  const inspected = n.review('05-02', 'bench', id);
  assert.equal(inspected.stage, 'inspected');
  assert.equal(inspected.inspection.angle, -30);
  assert.equal(inspected.checks[1].at, inspected.history[2].at);
  assert.equal(inspected.checks[1].setup.target,'A10');
  assert.equal(fabricated.checks.length, 1);
  assert.throws(() => { inspected.checks[0].setup.angle = 0; }, TypeError);
  assert.equal(n.record().checkCount, 2);
  n.update({angle:0});
  assert.throws(() => n.review('05-02', 'bench', id), /01-01/);
  n.review('01-01', 'foundry', id);
  const rechecked = n.review('05-02', 'desk', id);
  assert.equal(rechecked.history, inspected.history);
  assert.equal(rechecked.inspection.angle,-30);
  assert.equal(rechecked.checks[3].setup.angle,0);
  assert.equal(n.record().checkCount,4);
  assert.deepEqual(n.get().runs.map(r => r.specimenId),[id,id]);
  const fresh = book(storage);
  assert.deepEqual(fresh.get(),n.get());
  assert.deepEqual(fresh.get().specimens[0].checks.map(c => c.origin),['desk','bench','foundry','desk']);
  assert.deepEqual(fresh.importText(n.serialize()), {specimens:0,runs:0,skipped:3,copies:0});
});

test('an overlap is retained as a failed inspection until a matching new mask clears', () => {
  const storage = store(), n = book(storage);
  const {id} = n.create('Channel', {design:'microchannel',offset:4});
  n.review('01-01','foundry',id);
  const held = n.review('05-02','bench',id);
  assert.equal(held.stage,'fabricated');
  assert.equal(held.inspection,null);
  assert.equal(inspectPlacement(held.checks[1].setup).overlaps,1);
  assert.throws(() => n.record(),/inspect/);
  assert.deepEqual(book(storage).get(), n.get());
  n.update({offset:0});
  assert.throws(() => n.review('05-02','desk',id), /01-01/);
  n.review('01-01','desk',id);
  n.update({offset:4});
  assert.throws(() => n.review('05-02','bench',id), /01-01/, 'older matching mask must not count');
  n.update({offset:0});
  const result = n.review('05-02','bench',id);
  assert.equal(result.stage,'inspected');
  assert.equal(result.inspection.overlaps,0);
  assert.equal(inspectPlacement(result.checks[1].setup).overlaps,1);
  assert.deepEqual(book(storage).get(),n.get());
});

test('only a matching active specimen, station and origin can append a check', () => {
  const storage = store(), n = book(storage);
  const {id: old} = n.create('A');
  const {id} = n.create('B', {angle:180});
  const before = n.serialize();
  for (const args of [['01-01','desk',old],['01-01','desk'],['02-03','desk',id],
    ['01-01','unverified',id],['05-02','bench',id]]) assert.throws(() => n.review(...args));
  assert.equal(storage.saves,2);
  assert.equal(n.serialize(),before);
  const mask = n.review('01-01','foundry',id);
  const moved = n.update({angle:-180});
  assert.ok(placementMatches(mask.setup,moved.setup));
  assert.ok(!placementMatches(mask.setup,{...moved.setup,offset:1}));
  assert.equal(n.review('05-02','desk',id).stage,'inspected');
  assert.equal(n.get().specimens[0].checks.length,0);
});

test('legacy histories and manually advanced specimens keep consistent provenance across clock rollback', () => {
  const n = book();
  const {id} = n.create('Existing');
  n.advance();
  n.advance();
  n.record();
  const old = JSON.parse(n.serialize());
  delete old.specimens[0].checks;
  delete old.runs[0].checkCount;
  const storage = store(JSON.stringify(old));
  const restored = createNotebook({storage, now:()=>0});
  assert.deepEqual(restored.get(),n.get());
  restored.review('01-01','desk',id);
  restored.review('05-02','foundry',id);
  restored.record();
  assert.deepEqual(restored.get().runs.map(r=>r.checkCount),[0,2]);
  assert.deepEqual(book(storage).get(),restored.get());
  const second = restored.create('Manual');
  restored.review('01-01','bench',second.id);
  assert.equal(restored.advance().checks.length,1);
  assert.equal(restored.record().checkCount,1);
  assert.deepEqual(book(storage).get(),restored.get());
});

test('imports reject broken review links, stale masks, fabricated chronology and foreign run references atomically', () => {
  const n = book();
  const {id} = n.create('Reviewed');
  n.review('01-01','desk',id);
  n.review('05-02','bench',id);
  n.record();
  n.review('01-01','foundry',id);
  const original = n.serialize(), storage = store(), receiver = book(storage);
  for (const mutate of [
    s => {s.checks = null;},
    s => {s.checks[0].station='05-02';},
    s => {s.checks[0].origin='site';},
    s => {s.checks[0].specimenId='spec-wrong';},
    s => {s.checks[1].setup.angle=5;},
    s => {s.checks[1].setup.width=0;},
    s => {s.checks[1].at=s.history[0].at;},
    s => {s.checks[0].setup.design='sieve';},
    (s,r) => {r.checkCount=3;},
    (s,r) => {r.checkCount='2';},
    (s,r) => {r.checkCount=-1;},
    (s,r) => {r.checkCount=1;},
    (s,r) => {r.specimenId='spec-wrong';},
    s => {s.checks=Array(NOTEBOOK_LIMITS.checks+1).fill(s.checks[0]);},
  ]) {
    const data=JSON.parse(original);
    mutate(data.specimens[0],data.runs[0]);
    assert.throws(()=>receiver.importText(JSON.stringify(data)),undefined,String(mutate));
  }
  assert.equal(storage.saves,0);
  const data = JSON.parse(original);
  Object.assign(data.specimens[0].checks[1], {overlaps:123,summary:'forged',measurement:true});
  receiver.importText(JSON.stringify(data));
  assert.equal(receiver.serialize(), original);
});

test('divergent imports remap their runs and preserve both sets of station checks', () => {
  const n = book();
  const {id} = n.create('Cuff');
  n.review('01-01','desk',id);
  n.review('05-02','bench',id);
  n.record();
  const other = book(store(n.serialize()));
  other.review('01-01','foundry',id);
  assert.deepEqual(n.importText(other.serialize()), {specimens:1,runs:1,skipped:0,copies:2});
  const {specimens,runs}=n.get();
  assert.deepEqual(specimens.map(s=>s.checks.length),[2,3]);
  assert.deepEqual(runs.map(r=>r.checkCount),[2,2]);
  assert.equal(runs[1].specimenId,specimens[1].id);
  assert.deepEqual(n.importText(other.serialize()), {specimens:0,runs:0,skipped:2,copies:0});
});

test('the review limit rejects additional events without losing the original checks',()=>{
  const n=book(), {id}=n.create('Review capacity');
  for(let i=0;i<NOTEBOOK_LIMITS.checks;i++) n.review('01-01','bench',id);
  const before=n.serialize();
  assert.throws(()=>n.review('05-02','desk',id),/limit/);
  assert.equal(n.serialize(),before);
  assert.deepEqual(book(store(before)).get(),n.get());
});
