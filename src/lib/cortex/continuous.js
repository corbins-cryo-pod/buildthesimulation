import { makeWorld } from './world.js';
import { getActiveModel } from './model-library.js';
import { createActiveCable, stepActiveCable } from './active-cable.js';
import { leadField } from './volume-conductor.js';
import { INTERFACE_PRESETS } from './interface-presets.js';

export const monitorSampleMs = .05;

// A recording owns its cable and channel state. Nothing here is cached or
// supplied to a subsequent evoked run. Recording includes only neural current.
export function backgroundCurrent(config) {
  return INTERFACE_PRESETS.find(p => p.modelId === config.neuron.modelId)?.backgroundNa ?? 0;
}

export function createRecording(input, quiet = false) {
  const {config, neuron, contacts} = makeWorld(input);
  const lead = leadField(neuron.nodes, config.recording.contactIds.map(id => contacts.find(c=>c.id===id)),
    config.tissue.conductivitySPerM, config.recording.sourceModel, config.recording.exclusionUm);
  return createMonitor(config, neuron, lead, quiet);
}

export function createMonitor(config, {nodes, somaIndex}, lead, quiet = false) {
  const {dtMs, settleMs} = config.solver;
  const stride = Math.max(1, Math.round(monitorSampleMs / dtMs));
  const model = getActiveModel(config.neuron.modelId);
  const cable = createActiveCable(nodes, model.fit, {kv2TauGuard:model.kv2TauGuard !== false});
  const injectionNa = new Float64Array(nodes.length);
  const drive = quiet ? 0 : backgroundCurrent(config);
  for (let i=0; i<Math.round(settleMs/dtMs); i++) stepActiveCable(cable, dtMs);
  injectionNa[somaIndex] = drive;
  let sample = 0;

  // Each request returns the next samples, with no repeated boundary frame.
  return function nextChunk(count = 40) {
    const timeMs = new Float64Array(count);
    const membraneMv = new Float32Array(count * nodes.length);
    const membraneCurrentNa = new Float64Array(count * nodes.length);
    const neuralUv = lead.map(()=>new Float64Array(count));
    for (let i=0; i<count; i++, sample++) {
      if (sample) for (let k=0; k<stride; k++) stepActiveCable(cable,dtMs,{injectionNa});
      timeMs[i] = sample * stride * dtMs;
      membraneMv.set(cable.voltageMv, i * nodes.length);
      membraneCurrentNa.set(cable.membraneCurrentNa, i * nodes.length);
      for (let j=0; j<lead.length; j++) {
        let signal = 0;
        for (let k=0; k<nodes.length; k++) signal += lead[j][k] * cable.membraneCurrentNa[k];
        neuralUv[j][i] = signal;
      }
    }
    return {timeMs, membraneMv, membraneCurrentNa, neuralUv, somaIndex, drive, diagnostics:{compartments:nodes.length}};
  };
}
