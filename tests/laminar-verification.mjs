import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { verify, checkInput, pulseSamples } from '../src/lib/laminar/verification-core.js';
import { loadFiniteContact, finiteCellConfig } from '../src/lib/cortex/finite-contact.js';
import { runFiniteExperiment } from '../src/lib/cortex/finite-experiment.js';
import { compare } from '../src/lib/crystal-palace/fields/verification/compare.js';

const read = path => readFile(new URL('../public' + path, import.meta.url));
const scene = {source: 'scene', study: 'pulse', amplitudeUa: 70, phaseUs: 200, gapUs: 100,
  cells: [0, 65, -65].map(z => ({id: z, x: 0, y: 150, z}))};

test('pulse and placement contracts reject missing or ambiguous neighbors', () => {
  assert.equal(checkInput(scene).cells[0].id, '0');
  for (const invalid of [{cells: []}, {cells: scene.cells.map(c => ({...c, id: 1}))},
    {amplitudeUa: -1}, {phaseUs: 45}, {gapUs: NaN}, {study: 'partial'}])
    assert.throws(() => checkInput({...scene, ...invalid}));
  const drive = pulseSamples(25, 163, 79);
  assert.equal(drive.length, 480);
  const charge = sign => drive.reduce((s, ua) => s + Math.max(0, sign * ua) * .025, 0);
  assert.ok(Math.abs(charge(1) - 25 * .163) < 1e-10);
  assert.ok(Math.abs(charge(-1) - 25 * .163) < 1e-10);
});

test('an uncovered bystander prevents a nominal result', async () => {
  const input = structuredClone(scene);
  input.cells[2].y = 22;
  await assert.rejects(verify(input, {read}), /Neighbor 2/);
});

test('the finite-disk and single-neuron drivers agree on the reference over their shared 12 ms', async () => {
  const result = await verify({source: 'reference', study: 'pulse'}, {read});
  const [row] = result.rows;
  assert.equal(row.valid, true);
  assert.equal(result.controls[0].cells.every(c => c.status === 'quiet'), true);
  assert.deepEqual(row.cells.map(c => c.status), ['local', 'quiet', 'quiet']);
  assert.equal(row.targetOnly, false);
  assert.equal(row.cells[0].firstCompartment, 'dend[3]:2');
  assert.ok(Math.abs(row.netChargeNc) < 1e-8);
  assert.ok(row.maxResidualNa < 1e-8);
  assert.ok(row.neuralUv.some(v => Math.abs(v) > 1e-4));
  for (const [i, uv] of row.neuralUv.entries())
    assert.equal(uv, row.cells.reduce((s, c) => s + c.contributionUv[i], 0));
  assert.equal(compare(row, row).pass, true);
  const disturbed = structuredClone(row);
  disturbed.cells[1].somaMv[27] += 6;
  assert.equal(compare(row, disturbed).pass, false);
  const c = finiteCellConfig(result.protocol.model, 10);
  c.protocol.amplitudeUa = 70;
  const reference = runFiniteExperiment(c, () => {}, {field: await loadFiniteContact(read)});
  assert.equal(reference.spikes.length, 0);
  assert.ok(Math.abs(reference.diagnostics.firstThresholdCrossing.timeMs - row.cells[0].firstLocalMs) < 1e-8);
  const target = row.cells[0];
  for (let i = 0; i <= 240; i++) {
    const mv = reference.membraneMv[i * reference.diagnostics.compartments + reference.somaIndex];
    assert.ok(Math.abs(target.somaMv[i * 2] - mv) < 1e-5);
  }
});
