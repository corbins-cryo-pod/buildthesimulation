import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { comparisonDevices } from '../src/lib/comparison-devices.mjs';
import { registryEvidenceData } from '../src/lib/registry-evidence-data.mjs';
import { metrics, plotValue } from '../src/lib/device-evidence.mjs';
import { deviceRoutes } from '../src/lib/device-routes.js';

const designs = readdirSync('src/content/designs').filter(f => f.endsWith('.md')).map(file => {
  const header = readFileSync('src/content/designs/' + file, 'utf8').split('---')[1];
  return { slug: file.slice(0, -3), data: {draft: /^draft:\s*true/m.test(header)} };
});
const devices = comparisonDevices(designs, [], registryEvidenceData);
const lookup = slug => devices.find(d => d.slug === slug).metrics;

test('comparison covers every published design and standalone device route exactly once', () => {
  const published = designs.filter(d => !d.data.draft).map(d => d.slug);
  const standalone = readdirSync('src/pages/devices').filter(name => name.endsWith('.astro')
    && !['[slug].astro','index.astro','models.astro','compare.astro'].includes(name)).map(name => name.slice(0,-6));
  const expected = new Set([...published, ...standalone, ...deviceRoutes.map(d => d.slug)]);
  assert.equal(devices.length,expected.size);
  assert.deepEqual(new Set(devices.map(d => d.slug)),expected);
  assert.ok(devices.every(d => d.configuration && d.claims.length));
  assert.throws(() => comparisonDevices(designs.filter(d => d.slug !== '04-neuropixels-probe'),
    [],registryEvidenceData), /Missing device sheets.*04-neuropixels-probe/);
  const future = comparisonDevices([...designs,{slug:'new-probe',data:{title:'Probe'}}],[],registryEvidenceData);
  assert.equal(future.find(d => d.slug === 'new-probe').metrics.physicalSites,null);
});

test('every reported or inferred comparison has traceable evidence and every metric has coverage', () => {
  for (const [key, definition] of Object.entries(metrics)) {
    assert.ok(definition.unit && definition.definition);
    assert.ok(devices.some(d => d.metrics[key]?.plottedValue > 0),key);
    for (const d of devices) {
      const claim = d.metrics[key];
      if (!claim || !['reported','inferred'].includes(claim.status)) continue;
      assert.ok(claim.sources.length && claim.sources.every(s => s.title && /^https?:\/\//.test(s.url)),d.slug);
      assert.ok(claim.status !== 'inferred' || claim.note,d.slug);
      if (typeof claim.value !== 'number' || claim.plot === false) assert.equal(claim.plottedValue,null,d.slug);
    }
  }
});

test('contacts, acquisition capacity, square geometry and optical outputs remain distinct', () => {
  const np = lookup('04-neuropixels-probe');
  assert.equal(np.physicalSites.plottedValue,960);
  assert.equal(np.recordingChannels.plottedValue,384);
  assert.equal(np.contactEdgeUm.plottedValue,12);
  assert.equal(np.contactDiameterUm?.plottedValue ?? null,null);
  assert.equal(np.shankWidthUm.plottedValue,70);
  const probe = lookup('masmanidis-64d');
  assert.equal(probe.physicalSites.plottedValue,64);
  assert.equal(probe.recordingChannels,null);
  assert.equal(probe.sitePitchUm.plottedValue,null);
  const optical = lookup('277-chreef-optical-cochlear-implant');
  assert.equal(optical.opticalEmitters.plottedValue,10);
  assert.equal(optical.stimulationContacts.status,'not-applicable');
  assert.equal(optical.emitterPitchUm.plottedValue,null);
  assert.equal(lookup('183-mindtrix-cortical-visual-reconstruction-system').recordingChannels.plottedValue,null);
  assert.equal(lookup('274-nanochap-v-bci').recordingChannels.plottedValue,null);
});

test('area conversion retains original data and does not promote unsupported numbers', () => {
  const c = lookup('03-stentrode-synchron').exposedAreaUm2;
  assert.equal(c.value,0.3);
  assert.equal(c.unit,'mm²');
  assert.equal(c.plottedValue,300000);
  for (const bad of [{unit:'mm'}, {sources:[]}, {status:'inferred',note:''}, {plot:false}]) {
    assert.equal(plotValue({...c,...bad},'exposedAreaUm2'),null);
  }
});
