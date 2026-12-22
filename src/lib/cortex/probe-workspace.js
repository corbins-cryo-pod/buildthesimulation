// The shank and point-source setups share cells, but their return paths and
// contact constraints differ. Copy only physically meaningful inputs.
import { getExampleConfig } from './examples.js';
import { INTERFACE_PRESETS } from './interface-presets.js';
import { validateInterfaceConfig } from './interface-contract.js';
import { makeWorld } from './world.js';

export const probeExamples = {
  default: 'Ongoing firing', evoked: 'Evoked spikes',
  geometry: 'Compare pad sizes', stimulation: 'Stimulus off / on',
};

export function probeDraft(base, draft) {
  const index = INTERFACE_PRESETS.findIndex(p => p.modelId === base.neuron.modelId);
  const next = { ...draft, conductivitySm: base.tissue.conductivitySPerM };
  const pulse = base.protocol.mode === 'extracellular-stimulation';
  if (pulse) {
    const { amplitudeUa, phaseUs, gapUs, startMs } = base.protocol;
    if (startMs + (2 * phaseUs + gapUs) / 1000 > draft.durationMs)
      throw Error('The first pulse falls outside the probe window. Increase the recording window.');
    Object.assign(next, { mode: 'evoked', amplitudeUa, phaseUs, gapUs, startMs });
  }
  // The calibrated group is an ordered prefix. Never exchange specimens or
  // apply a fitted background current to a different cell.
  if (index >= 0) next.count = Math.max(next.count, index + 1);
  return { config: validateInterfaceConfig(next), index, pulse };
}

// A rigid depth translation places the three arbors that cross z=0 inside
// the Cortex patch. The Utah device is a separate comparison geometry.
export const patchPosition = ([x, y, z]) => [x, y, z + 500];

export function singleFromProbe(run, index, condition = '') {
  const cell = run.cells[index], probe = run.config;
  const stimulated = probe.mode !== 'recording' && probe.amplitudeUa > 0;
  const example = stimulated ? 'extracellular-soma-spike' : 'active-intracellular-spike';
  const config = getExampleConfig(example);
  config.neuron.modelId = config.membrane.sourceModelId = cell.id;
  config.neuron.somaUm = patchPosition(cell.somaUm);
  config.neuron.segmentLengthUm = probe.segmentLengthUm;
  config.tissue.conductivitySPerM = probe.conductivitySm;
  const durationMs = Math.round(probe.durationMs / probe.dtMs) * probe.dtMs;
  const startMs = Math.max(1, stimulated ? probe.startMs : cell.backgroundStartMs);
  if (stimulated) {
    const { amplitudeUa, phaseUs, gapUs } = probe;
    const width = (2 * phaseUs + gapUs) / 1000;
    if (startMs + width >= durationMs)
      throw Error('No complete single pulse fits in this window. Choose a longer probe recording.');
    Object.assign(config.protocol, { startMs, amplitudeUa, phaseUs, gapUs, durationMs: width });
  } else {
    if (startMs >= durationMs - 1)
      throw Error('This cell has no sustained drive in the selected window. Choose a longer recording.');
    Object.assign(config.protocol, { startMs, injectionNa: cell.backgroundNa, durationMs: durationMs - startMs - 1 });
  }
  // One cell retains ionic currents as well as voltage. Respect its memory
  // limits by changing only the output stride, never the integration step.
  const n = cell.nodes.length;
  const sampleMs = [.1, .2, .3, .4, .5].find(dt => {
    const frames = Math.ceil(durationMs / dt) + 1;
    return frames * n <= 2e6 && (frames * (n * 10 + 10) + n) * 8 <= 64 * 1024 ** 2;
  });
  if (!sampleMs) throw Error('Use a shorter recording for this reconstruction.');
  Object.assign(config.solver, { dtMs: probe.dtMs, settleMs: probe.settleMs, durationMs, sampleMs });
  const { neuron } = makeWorld(config);
  if (neuron.nodes.length !== n || neuron.nodes.some((node, i) => {
    const center = patchPosition(cell.nodes[i].centerUm);
    return node.centerUm.some((x, j) => Math.abs(x - center[j]) > 1e-6);
  })) throw Error('The stored morphology differs from the current cell library.');
  const reference = {
    id: cell.id, specimen: cell.specimenId, timeMs: run.timeMs.slice(), somaMv: cell.somaMv.slice(),
    condition, mode: probe.mode, startMs, stimulated, sampleMs,
  };
  return { config, example, reference };
}
