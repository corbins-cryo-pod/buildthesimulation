import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { decodeInterfaceArchive } from '../src/lib/cortex/interface-archive.js';
import { freshInterfaceConfig, loadInterfaceModels } from '../src/lib/cortex/interface-experiment.js';
import { probeDraft, singleFromProbe, patchPosition } from '../src/lib/cortex/probe-workspace.js';
import { makeWorld } from '../src/lib/cortex/world.js';
import { placementReport } from '../src/lib/cortex/placement.js';
import { getExampleConfig } from '../src/lib/cortex/examples.js';
import { modelRegistry } from '../src/lib/cortex/model-registry.js';
import { INTERFACE_PRESETS } from '../src/lib/cortex/interface-presets.js';

const asset = path => readFile(new URL('../public' + path, import.meta.url));
const replay = async name => decodeInterfaceArchive(gunzipSync(await asset('/models/cortex/interface/' + name + '.bin.gz')));

test('all saved probe cells fit One cell without pruning or changing integration step', async () => {
  const run = await replay('default');
  await loadInterfaceModels(run.config, asset);
  let compartments = 0, wider = 0;
  for (const [i, cell] of run.cells.entries()) {
    const {config, reference} = singleFromProbe(run, i);
    assert.equal(config.neuron.modelId, cell.id);
    assert.equal(config.protocol.injectionNa, cell.backgroundNa);
    assert.equal(config.solver.dtMs, run.config.dtMs);
    assert.equal(config.solver.durationMs, run.config.durationMs);
    assert.deepEqual(reference.somaMv, cell.somaMv);
    assert.notEqual(reference.somaMv.buffer, cell.somaMv.buffer);
    assert.deepEqual(reference.timeMs, run.timeMs);
    if (config.solver.sampleMs > run.config.sampleMs) wider++;
    const world = makeWorld(config);
    assert.ok(placementReport(world).supported, cell.id);
    assert.equal(world.neuron.nodes.length, cell.nodes.length);
    for (const [j, node] of world.neuron.nodes.entries()) {
      const center = patchPosition(cell.nodes[j].centerUm);
      assert.ok(node.centerUm.every((v, axis) => Math.abs(v - center[axis]) < 1e-6));
      compartments++;
    }
  }
  assert.equal(compartments, 3428);
  assert.equal(wider, 4);
  run.cells[0].nodes[0].centerUm[0] += 1;
  assert.throws(() => singleFromProbe(run, 0), /morphology/);
});

test('a stimulated cell carries the selected condition and pulse into a separate Utah setup', async () => {
  const pair = await replay('stimulation');
  await loadInterfaceModels(pair.variant.config, asset);
  const baseline = singleFromProbe(pair.baseline, 0, 'A');
  const {config, reference} = singleFromProbe(pair.variant, 0, 'B');
  assert.equal(baseline.reference.stimulated, false);
  assert.equal(reference.condition, 'B');
  assert.equal(reference.stimulated, true);
  assert.equal(config.protocol.mode, 'extracellular-stimulation');
  for (const key of ['startMs', 'phaseUs', 'gapUs', 'amplitudeUa'])
    assert.equal(config.protocol[key], pair.variant.config[key]);
  assert.deepEqual(reference.somaMv, pair.variant.cells[0].somaMv);
  assert.ok(placementReport(makeWorld(config)).supported);
});

test('draft transfer respects the calibrated group, probe limits and independent contact choices', () => {
  const single = getExampleConfig('extracellular-soma-spike');
  const draft = {...freshInterfaceConfig(), count: 1, activeContacts: [1, 4]};
  single.neuron.modelId = INTERFACE_PRESETS[8].modelId;
  single.tissue.conductivitySPerM = .45;
  const {config, index, pulse} = probeDraft(single, draft);
  assert.equal(index, 8);
  assert.equal(config.count, 9);
  assert.equal(config.conductivitySm, .45);
  assert.equal(pulse, true);
  assert.equal(config.mode, 'evoked');
  assert.deepEqual(config.activeContacts, [1, 4]);
  assert.equal(draft.count, 1);
  assert.equal(draft.mode, 'recording');
  single.protocol.phaseUs = 50;
  assert.throws(() => probeDraft(single, draft), /phaseUs/);
  const other = getExampleConfig('active-intracellular-spike');
  other.neuron.modelId = modelRegistry.find(m => !INTERFACE_PRESETS.some(p => p.modelId === m.id)).id;
  assert.equal(probeDraft(other, draft).index, -1);
  assert.deepEqual(probeDraft(other, draft).config, draft);
});
