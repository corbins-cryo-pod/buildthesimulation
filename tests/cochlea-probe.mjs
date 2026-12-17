import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { D } from '../src/lib/cochlea-lab/data.js';
import { activeProbe } from '../src/lib/cochlea-lab/science/probe.js';
import { leadVoltage, placedContacts } from '../src/lib/cochlea-lab/science/electrical.js';
import { NineFibers } from '../src/lib/cochlea-lab/science/fibers.js';
import { createNerveModel, simulateFiber } from '../src/lib/cochlear/nerve.js';

D.fibers = readFileSync(new URL('../public/assets/cochlea-lab/v1/fibers.bin', import.meta.url));
const cfg = { mode: 'mono', length: 22, offset: -0.35, width: 75 };
const contacts = placedContacts(cfg);
const index = 21264;
const pulses = [{ timeMs: 1, contact: 13, amp: 400 }];
const input = { index, contacts, cfg, durationMs: 6 };

test('active probe retains the G terminal and soma on a quiet 65-compartment cable', () => {
  const result = activeProbe(input);
  const [terminal, , , soma] = NineFibers.control(index);
  assert.equal(result.xyzMm.length, 65);
  assert.deepEqual(result.xyzMm[0], terminal);
  assert.deepEqual(result.xyzMm[createNerveModel().somaIndex], soma);
  assert.ok(result.peripheralMm > 0);
  assert.equal(result.timesMs.length, 301);
  assert.equal(result.timesMs.at(-1), 6);
  assert.ok(result.voltageMv.every(v => v === -65));
  assert.deepEqual(result.spikeTimesMs, []);
});

test('single off-grid release excites the terminal, soma, proximal and distal axon in sequence', () => {
  const time = 1.125;
  const result = activeProbe({ ...input, synapticMs: [time] });
  assert.equal(result.spikeTimesMs.length, 1);
  assert.equal(result.proximalSpikeTimesMs.length, 1);
  const first = trace => result.timesMs[trace.findIndex(v => v > 0)];
  assert.ok(first(result.terminalMv) > time);
  assert.ok(first(result.terminalMv) < first(result.somaMv));
  assert.ok(first(result.somaMv) < result.proximalSpikeTimesMs[0]);
  assert.ok(result.proximalSpikeTimesMs[0] < result.spikeTimesMs[0]);
  assert.ok(result.spikeTimesMs[0] < time + 2);
  assert.ok(Math.max(...result.voltageMv) > 15);
});

test('placed current pulse matches a finer independent invocation of the active solver', () => {
  const result = activeProbe({ ...input, pulses });
  assert.equal(result.spikeTimesMs.length, 1);
  const lead = result.xyzMm.map(xyz => -leadVoltage(contacts, 13, cfg.mode, xyz));
  const fine = simulateFiber({
    leadFields: [lead], events: [{ onsetUs: 1000, amplitudeUA: 400, contactIndex: 0 }],
    dtUs: 1, durationMs: 6, polarity: 'cathodic', phaseWidthUs: 75, gapUs: 8, spikeThresholdMv: 0,
  });
  assert.equal(fine.spikeTimesMs.length, 1);
  assert.ok(Math.abs(fine.spikeTimesMs[0] - result.spikeTimesMs[0]) < 0.02);
  const middle = activeProbe({ ...input, pulses, contacts: placedContacts({ ...cfg, offset: 0 }) });
  assert.equal(middle.spikeTimesMs.length, 0);
  const focused = activeProbe({ ...input, pulses, cfg: { ...cfg, mode: 'tripolar' } });
  assert.notDeepEqual(result.terminalMv, focused.terminalMv);
});

test('synaptic events compete with injected current on one active cable', () => {
  const simultaneous = activeProbe({ ...input, pulses, synapticMs: [1] });
  const recovered = activeProbe({ ...input, pulses, synapticMs: [4] });
  assert.equal(simultaneous.spikeTimesMs.length, 1);
  assert.equal(recovered.spikeTimesMs.length, 2);
  assert.ok(recovered.spikeTimesMs[1] > 4);
});

test('rejects invalid fiber, pulse, release times and conductance', () => {
  assert.throws(() => activeProbe({ ...input, index: 31500 }), /fiber/);
  assert.throws(() => activeProbe({ ...input, pulses, contacts: [] }), /contacts/);
  assert.throws(() => activeProbe({ ...input, synapticMs: [1, 0] }), /Release/);
  assert.throws(() => activeProbe({ ...input, synapticMs: [NaN] }), /Release/);
  assert.throws(() => simulateFiber({ terminalConductanceUs: () => -0.1 }), /conductance/);
});
