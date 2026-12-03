import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { ATLAS_ENTRIES } from '../src/lib/crystal-palace/neural-atlas-catalog.js';

const get = id => ATLAS_ENTRIES.find(e => e.id === id);

test('all four parent architectures and required evidence facets exist', () => {
  for (const key of ['cuff','intrafascicular','sieve','microchannel']) {
    assert.equal(get(key)?.design,key);
    assert.equal(get(key).tissue,'Peripheral nerve');
  }
  for (const key of ['cortical','retinal','biohybrid']) assert.ok(ATLAS_ENTRIES.some(e=>e.design === key));
  assert.ok(ATLAS_ENTRIES.some(e=>e.status === 'Published concept'));
  assert.ok(ATLAS_ENTRIES.some(e=>e.selectivity === 'Local returns'));
  assert.ok(ATLAS_ENTRIES.some(e=>e.delivery === 'No demonstrated drive'));
  assert.ok(ATLAS_ENTRIES.some(e=>e.tissue === 'Peripheral nerve' && e.selectivity === 'Guided regrowth'));
});

test('every published card has a distinct identity, primary source and separate uncertainty', () => {
  assert.equal(new Set(ATLAS_ENTRIES.map(e=>e.id)).size,ATLAS_ENTRIES.length);
  for (const e of ATLAS_ENTRIES) {
    for (const f of ['id','name','design','tissue','target','delivery','selectivity','mechanism','evidence','unknowns']) assert.ok(e[f]?.trim(),e.id + ': ' + f);
    assert.ok(['Published device','Published concept'].includes(e.status));
    assert.ok(e.source.label.length>5);
    assert.equal(new URL(e.source.url).protocol,'https:');
    assert.notEqual(e.evidence,e.unknowns);
  }
});

test('all connected records are real published devices with the exact registry ID and path', () => {
  const linked=ATLAS_ENTRIES.flatMap(e=>e.device?[e.device]:[]);
  assert.ok(new Set(linked.map(d=>d.id)).size>=30);
  for (const d of linked) {
    const [,slug]=d.url.match(/^\/devices\/([a-z\d-]+)\/$/) || [];
    assert.ok(slug,d.url);
    const md=readFileSync(new URL('../src/content/designs/'+slug+'.md',import.meta.url),'utf8');
    assert.equal(md.match(/^device_id: "([^"]+)"/m)[1],d.id);
    assert.match(md,/^draft: false/m);
    assert.equal(d.plate,d.url+'#instrument-plate');
  }
});

test('the regenerative parent is not falsely attributed to a recording-only catalog device', () => {
  assert.equal(get('microchannel').device,null);
  assert.match(get('microchannel').evidence,/motor-unit/);
  assert.match(get('srinivasan-channel').device.url,/18-microchannel/);
  assert.match(get('srinivasan-channel').evidence,/hook/);
  assert.match(get('veith-sieve').evidence,/external/);
  assert.equal(get('local-retina').device,null);
  assert.equal(get('science-concept').status,'Published concept');
  assert.notEqual(get('science-microwell').status,'Published concept');
});

test('measured retinal single-cell result supplies both denominators and provenance', () => {
  const e=get('retina-bundle-test');
  assert.match(e.evidence,/45%/);
  assert.match(e.evidence,/17%/);
  assert.match(e.unknowns,/electrode fractions/);
  assert.match(e.source.url,/28566464/);
});
