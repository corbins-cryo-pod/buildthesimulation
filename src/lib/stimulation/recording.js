import { contactField } from './field.js';

// One finite-contact lead per channel. mV/µA is numerically µV/nA.
// Apply the drive weights only to stimulation, including zero-weight sensors.
export function contactLeads(morphologies, contacts, sigma) {
  const nodes = morphologies.flatMap(m => m.nodes);
  const leads = contacts.map(contact => Float64Array.from(nodes, node => contactField(node.position, contact, sigma)));
  const extracellular = new Float64Array(nodes.length);
  leads.forEach((lead, j) => {
    const weight = contacts[j].electrode.weight;
    for (let i = 0; i < lead.length; i++) extracellular[i] += weight * lead[i];
  });
  return { leads, extracellular };
}

// For each sealed cable edge the axial current into i contributes equal and
// opposite outward currents at i and its parent. Contract with the lead
// difference directly, so a spatially constant lead gives exactly zero.
// Sample completed integration steps with the drive that produced V(t).
export function createRecorder(cable, leads, frames) {
  const { length, root, parent, edge, extracellular, voltage } = cable;
  const channels = leads.length, cells = root.length;
  const differences = leads.map(lead => lead.map((v, i) => parent[i] < 0 ? 0 : v - lead[parent[i]]));
  const axial = new Float64Array(length);
  // Keep contributions separate until final validity is known. A late
  // violation excludes a cell's entire waveform, including earlier frames.
  const contributions = new Float32Array(frames * channels * cells);
  function sample(frame, drive) {
    for (let i = 0; i < length; i++) {
      const p = parent[i];
      if (p >= 0) axial[i] = edge[i] * (voltage[p] - voltage[i] + drive * (extracellular[p] - extracellular[i]));
    }
    for (let j = 0; j < channels; j++) {
      const gain = differences[j], offset = (frame * channels + j) * cells;
      for (let n = 0; n < cells; n++) {
        let value = 0;
        const stop = root[n + 1] ?? length;
        for (let i = root[n] + 1; i < stop; i++) value += gain[i] * axial[i];
        contributions[offset + n] = value;
      }
    }
  }
  function finish(samples) {
    if (!samples.some(s => s.valid)) return null;
    const neuralUv = new Float64Array(frames * channels);
    for (let i = 0; i < neuralUv.length; i++) {
      for (let n = 0; n < cells; n++) {
        if (samples[n].valid) neuralUv[i] += contributions[i * cells + n];
      }
      if (!Number.isFinite(neuralUv[i])) throw Error('Nonfinite evoked recording.');
    }
    return neuralUv;
  }
  return { sample, finish };
}

export function evokedTrace(traces, channel, reference = -1) {
  const { neuralUv, electrodes, time } = traces;
  if (!neuralUv || channel < 0 || channel >= electrodes || reference < -1 || reference >= electrodes || reference === channel)
    throw Error('Select a recorded contact and a distinct reference.');
  return Float64Array.from(time, (_, i) => {
    const start = i * electrodes;
    return neuralUv[start + channel] - (reference < 0 ? 0 : neuralUv[start + reference]);
  });
}

export function evokedCsv(result, channel, reference) {
  const { traces, config } = result;
  const values = evokedTrace(traces, channel, reference);
  const ids = config.electrodes.map(e => e.id);
  const header = ['time_ms', ...ids.map(id => id + '_neural_uV')];
  if (reference >= 0) header.push(ids[channel] + '_minus_' + ids[reference] + '_uV');
  const rows = [header.join(',')];
  traces.time.forEach((t, i) => {
    const row = [t, ...ids.map((_, j) => traces.neuralUv[i * ids.length + j])];
    if (reference >= 0) row.push(values[i]);
    rows.push(row.join(','));
  });
  return rows.join('\n') + '\n';
}
