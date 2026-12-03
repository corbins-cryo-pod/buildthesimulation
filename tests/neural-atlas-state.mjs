import test from 'node:test';
import assert from 'node:assert/strict';
import { createAtlasTray, ATLAS_TRAY_STORAGE, ATLAS_TRAY_FORMAT, ATLAS_TRAY_LIMITS } from '../src/lib/crystal-palace/neural-atlas-state.js';

function memory(initial) {
  const data = new Map(initial === undefined ? [] : [[ATLAS_TRAY_STORAGE, initial]]);
  return { getItem: k => data.has(k) ? data.get(k) : null, setItem: (k,v) => data.set(k, v) };
}
const edit = (name, opposing = false, note = 'Why this geometry changes.') => ({ name, note, opposing });
const file = (rows) => JSON.stringify({ format: ATLAS_TRAY_FORMAT, version: 1, designs: rows });

test('empty tray; create opposing-wall hypothesis; rediscover parent and reason across reload and transfer', () => {
  const device = memory(), desktop = createAtlasTray(device);
  assert.deepEqual(desktop.list(), []);
  const variant = desktop.save(edit('Opposed wall', true, 'Move one conductor opposite to compare clearance.'));
  assert.equal(variant.parentId, 'microchannel');
  assert.equal(variant.kind, 'user-hypothesis');
  assert.deepEqual(variant.contacts, ['left', 'right']);
  assert.deepEqual(createAtlasTray(device).list(), [variant]);
  const questStorage = memory(), quest = createAtlasTray(questStorage);
  assert.deepEqual(quest.import(desktop.export(variant.id)), [variant]);
  assert.deepEqual(createAtlasTray(questStorage).list(), [variant]);
  assert.notEqual(device, questStorage);
});

test('save with existing id edits; copies cannot mutate stored geometry; fresh saving creates a new ID', () => {
  const tray = createAtlasTray(memory()); const a = tray.save(edit('Left wall', false, ''));
  a.contacts.push('right');
  assert.deepEqual(tray.list()[0].contacts, ['left']);
  const b = tray.save({ ...edit('Named variant', true, 'Retain the parent contact.'), id: a.id });
  assert.deepEqual(tray.list(), [b]);
  assert.equal(b.id, a.id);
  const c = tray.save(edit(b.name, true, b.note));
  assert.notEqual(c.id, b.id);
  assert.deepEqual(JSON.parse(tray.export(c.id)).designs, [c]);
  assert.deepEqual(JSON.parse(tray.export()).designs, [b,c]);
  assert.throws(() => tray.save({ ...edit('X'), id: 'variant-missing' }), /no longer exists/);
  assert.throws(() => tray.export('missing'), /Select a saved/);
});

test('exports import idempotently, merge with local work and do not overwrite divergent branches', () => {
  const a = createAtlasTray(memory()), b = createAtlasTray(memory());
  const common = a.save(edit('Micro channel v1'));
  const privateB = b.save(edit('Other on device B'));
  b.import(a.export());
  a.save({ ...edit('Changed on device A', true), id: common.id });
  const [fork] = b.import(a.export());
  assert.notEqual(fork.id, common.id);
  assert.deepEqual(b.list(), [privateB, common, fork]);
  assert.deepEqual(b.import(a.export()), [fork]);
  assert.equal(b.list().length, 3);
});

test('reject wrong formats, quantities, parent IDs and unexpected wall geometry without partial writing', () => {
  const store = memory(), tray = createAtlasTray(store);
  const d = tray.save(edit('Test specimen')); const before = store.getItem(ATLAS_TRAY_STORAGE);
  for (const change of [
    { parentId:'not-a-parent' }, { kind:'published-device' }, { id:'microchannel' }, { id:'../x' },
    { opposing:'true' }, { contacts:['left','right'], opposing:false }, { contacts:['right','left'], opposing:true },
    { contacts:['left','left'], opposing:true }, { name:'' }, { name:42 }, { note:null }, { note:'\0' }
  ]) {
    assert.throws(() => tray.import(file([{...d,id:'variant-valid'}, {...d,...change}])));
    assert.equal(store.getItem(ATLAS_TRAY_STORAGE), before);
  }
  for (const bad of ['{','[]','null','{"format":"other"}', file([d,d]), JSON.stringify({format:ATLAS_TRAY_FORMAT,version:2,designs:[]}),
    file(Array(101).fill(d)), ' '.repeat(ATLAS_TRAY_LIMITS.json+1)]) {
    assert.throws(() => tray.import(bad));
    assert.equal(store.getItem(ATLAS_TRAY_STORAGE), before);
  }
});

test('Unicode and plain text survive across devices; never reinterpret strings as markup or code', () => {
  const t = createAtlasTray(memory());
  const v = t.save(edit(' Axόν 🧠 ', true,' Opposite wall\r\nnear α; keep <left & right>. '));
  assert.equal(v.name,'Axόν 🧠');
  assert.equal(v.note,'Opposite wall\nnear α; keep <left & right>.');
  const mobile = createAtlasTray(memory());
  assert.deepEqual(mobile.import('\uFEFF'+t.export()), [v]);
});

test('missing, blocked, corrupt and quota-limited storage report useful failures without destroying existing data', () => {
  const broken = '{invalid JSON';
  const st = memory(broken);
  assert.throws(()=>createAtlasTray(st).save(edit('New')),/not been overwritten/);
  assert.equal(st.getItem(ATLAS_TRAY_STORAGE),broken);
  assert.throws(()=>createAtlasTray(null).save(edit('New')), /storage is unavailable/);
  assert.throws(()=>createAtlasTray({getItem(){throw Error('denied')},setItem(){}}).list(), /cannot be read/);
  assert.throws(()=>createAtlasTray({getItem(){return null},setItem(){throw Error('quota')}}).save(edit('new')), /blocked or full/);
});

test('independent tray instances preserve additions by other tabs; a tagged empty import does not clear your tray', () => {
  const s = memory(), a=createAtlasTray(s), b=createAtlasTray(s);
  const first=a.save(edit('First')), second=b.save(edit('Second'));
  assert.deepEqual(a.list(),[first,second]);
  assert.deepEqual(a.import(file([])),[]);
  assert.deepEqual(b.list(),[first,second]);
});

test('name and note limits; incoming collections over tray capacity are refused atomically', () => {
  const t=createAtlasTray(memory()), v=t.save(edit('base'));
  assert.throws(()=>t.save(edit('x'.repeat(97))),/at most 96/);
  assert.throws(()=>t.save(edit('x',true,'x'.repeat(1601))),/at most 1600/);
  assert.throws(()=>t.save(edit('two\nlines')),/one line/);
  const full=Array.from({length:100},(_,i)=>({...v,id:'variant-extra-'+i}));
  assert.throws(()=>t.import(file(full)),/full/);
  assert.deepEqual(t.list(),[v]);
});
