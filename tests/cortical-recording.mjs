import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { simulationIndexGroups } from '../src/data/simulations.js';
import { electrode, normalizeConfig, presetConfig } from '../src/lib/stimulation/config.js';
import { addContact, removeContact, recordingContacts } from '../src/lib/stimulation/contacts.js';
import { createMorphology } from '../src/lib/stimulation/anatomy.js';
import { compileCable, stepCable } from '../src/lib/stimulation/membrane.js';
import { contactField, contactNodes, conductivityTensor } from '../src/lib/stimulation/field.js';
import { runExperiment, pulseAverage } from '../src/lib/stimulation/experiment.js';
import { createRecorder, evokedTrace, evokedCsv } from '../src/lib/stimulation/recording.js';
import { createEngine, ongoingCsv, ONGOING_DEFAULTS } from '../src/lib/stimulation/ongoing.js';

const close = (a, b, tolerance = 1e-6) => assert.ok(Math.abs(a - b) < tolerance, a + ' vs ' + b);

test('one cortical laboratory keeps both guides and forwards old recording URLs', async () => {
  const base = '/simulations/cortical-stimulation/';
  const old = '/simulations/cortex-slab/';
  const entries = simulationIndexGroups.flatMap(g => g.entries).filter(e => [base, old].includes(e.href));
  assert.equal(entries.length, 1);
  assert.deepEqual(entries[0].sections.map(e => e.href), ['stim', 'evoked', 'record'].map(m => base + '?mode=' + m));
  const page = await readFile('src/pages' + base + 'index.astro', 'utf8');
  for (const route of [base, old]) assert.ok(page.includes(route + 'guide/'));
  const redirect = await readFile('src/pages' + old + 'index.astro', 'utf8');
  assert.match(redirect, /new URL\(location.href\)/);
  assert.match(redirect, /searchParams.set\('mode', 'record'\)/);
  assert.ok(redirect.includes(base));
});

test('the full depth probe and six-contact editor round-trip without clipping or losing material settings', () => {
  const c = normalizeConfig({ electrodes: recordingContacts('depth') });
  assert.deepEqual(c.electrodes.map(e => e.z), [250, 650, 1050, 1400]);
  assert.deepEqual(c.electrodes.map(e => e.weight), [-1, 0, 0, 0]);
  Object.assign(c.electrodes[0], { shape: 'ring', diameter: 65, material: 'tin', x: 997, y: -1000, z: 50 });
  const six = addContact(addContact(c, 0, true), 4, true);
  assert.equal(six.electrodes.length, 6);
  assert.equal(addContact(six, 2, true), six);
  assert.equal(six.electrodes[5].x, 1000);
  assert.deepEqual(normalizeConfig(JSON.parse(JSON.stringify(six))), six);
  assert.deepEqual(removeContact(six, 3).electrodes[0], c.electrodes[0]);
  assert.deepEqual(removeContact(six, 3).electrodes.map(e => e.id), ['E1', 'E2', 'E3', 'E4', 'E5']);
});

test('reciprocity uses signed parent-to-child flow and excludes every sample of late-invalid cells', () => {
  const cable = { length: 4, root: [0, 2], parent: [-1, 0, -1, 2], edge: [0, 3, 0, 1],
    voltage: [-70, -71, -66, -70], extracellular: [0, 1, 0, 0] };
  const leads = [[2, 3, 4, 6], [4, 4, 4, 4]].map(a => Float64Array.from(a));
  const recorder = createRecorder(cable, leads, 2);
  recorder.sample(0, 0);
  recorder.sample(1, 2);
  const yes = { valid: true }, no = { valid: false };
  assert.deepEqual([...recorder.finish([yes, yes])], [11, 0, 5, 0]);
  assert.deepEqual([...recorder.finish([yes, no])], [3, 0, -3, 0]);
  assert.equal(recorder.finish([no, no]), null);
});

test('evoked voltages match an independent sum of capacitive and ionic currents, including a zero-weight sensor', () => {
  const c = presetConfig('bipolar', { width: 300, depth: 300, sampleCount: 64, amplitude: 20,
    quadrature: 64, interfaceEnabled: false, anisotropy: 1.1 });
  c.electrodes.push(electrode('E3', { x: 125, y: -45, z: 630, weight: 0 }));
  const { traces, samples, summary } = runExperiment(c);
  assert.ok(summary.valid > 0 && summary.invalid > 0);
  const contacts = c.electrodes.map(e => contactNodes(e, c.quadrature));
  const morphs = samples.filter(s => s.valid).map(s => createMorphology(s, c));
  const nodes = morphs.flatMap(m => m.nodes);
  const leads = contacts.map(contact => nodes.map(node => contactField(node.position, contact, conductivityTensor(c))));
  const cable = compileCable(morphs, c, nodes.map((_, i) => leads[1][i] - leads[0][i]));
  const prior = new Float64Array(cable.length);
  for (let k = 0; k < 300; k++) {
    prior.set(cable.voltage);
    stepCable(cable, c.amplitude * pulseAverage(k * c.dt, c.dt, c), (k + 1) * c.dt);
    if (![204, 239, 244, 249, 289, 299].includes(k)) continue;
    const frame = (k + 1) / 5;
    close(traces.time[frame], (k + 1) * c.dt);
    const outward = cable.voltage.map((v, i) => {
      const na = cable.na[i] * cable.m[i] ** 3 * cable.h[i] * (v - 50);
      const potassium = (cable.k[i] * cable.n[i] ** 4 + cable.slow[i] * cable.p[i]) * (v + 100);
      const leak = cable.leak[i] * (v - cable.leakE[i]);
      return cable.capacitance[i] * (v - prior[i]) / c.dt + na + potassium + leak;
    });
    close(outward.reduce((a, b) => a + b), 0, 1e-8);
    leads.forEach((lead, j) => close(traces.neuralUv[frame * contacts.length + j],
      outward.reduce((sum, value, i) => sum + lead[i] * value, 0), 1e-4));
  }
  const sensor = evokedTrace(traces, 2);
  assert.ok(sensor.some(v => Math.abs(v) > .001));
  assert.throws(() => evokedTrace(traces, 0, 0));
  const lines = evokedCsv({ traces, config: c }, 2, 0).trim().split('\n');
  assert.equal(lines[0], 'time_ms,E1_neural_uV,E2_neural_uV,E3_neural_uV,E3_minus_E1_uV');
  assert.equal(lines.length, traces.time.length + 1);
  lines.slice(1).forEach((line, i) => {
    const [t, a, , b, diff] = line.split(',').map(Number);
    assert.equal(t, traces.time[i]); assert.equal(b, sensor[i]); assert.equal(diff, b - a);
  });
});

test('no-drive control stays at rest and the ongoing CSV excludes cleared history', () => {
  const control = runExperiment({ amplitude: 0, width: 300, depth: 300, sampleCount: 64, quadrature: 64 });
  assert.ok(control.traces.neuralUv.every(x => Math.abs(x) < 1e-8));
  const engine = createEngine({ ...ONGOING_DEFAULTS, nNeurons: 32 });
  const grid = recordingContacts('grid');
  engine.step(4, grid); engine.step(4, grid);
  assert.equal(ongoingCsv(engine, grid).trim().split('\n').length, 65);
  engine.clearRecording();
  assert.equal(ongoingCsv(engine, grid), '');
  engine.step(4, grid);
  const lines = ongoingCsv(engine, grid).trim().split('\n');
  assert.equal(lines.length, 33);
  assert.equal(lines[1].split(',')[0], '0.008000');
});
