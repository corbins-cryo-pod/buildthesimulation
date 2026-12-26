// Read-only views of a completed cable calculation. The terminal monitor
// sits at the graft trunk tip, upstream of the branch to the chosen host.
function toSoma(nodes, end) {
  const cable = [];
  for (let i = end; i >= 0; i = nodes[i].parent) {
    if (nodes[i].areaUm2 > 0) cable.push(nodes[i].index);
  }
  return cable;
}

export function relayPath(result, synapseId) {
  const {geometry, settings, spikes, synapticEvents} = result;
  const {neurons, nodes, synapses} = geometry;
  const contact = synapses.find(s => s.id === synapseId) ?? synapses[0];
  const graft = neurons.find(n => n.id === contact.preNeuronId);
  const host = neurons.find(n => n.id === contact.postNeuronId);
  const pre = toSoma(nodes, contact.preIndex).reverse();
  const post = toSoma(nodes, contact.postIndex);
  const events = (neuron, kind) => spikes.filter(s => s.neuronId === neuron.id && s.kind === kind).map(s => s.timeMs);
  const pulses = settings.stimAmplitudeUa === 0 ? [] :
    Array.from({length: settings.pulseCount}, (_, i) => settings.stimStartMs + i * settings.pulseIntervalMs);
  const openings = synapticEvents.filter(s => s.id === contact.id).map(s => s.appliedTimeMs);
  const landmarks = [
    {name: 'Stimulus', type: 'First-phase onset', times: pulses, index: null},
    {name: 'Graft soma', type: 'Upward crossing', times: events(graft, 'soma'), index: graft.somaIndex},
    {name: 'Tract tip', type: 'Upward crossing', times: events(graft, 'terminal'), index: graft.terminalIndex},
    {name: 'Junction', type: 'Applied event', times: openings, index: contact.postIndex},
    {name: 'Host soma', type: 'Upward crossing', times: events(host, 'soma'), index: host.somaIndex},
  ];
  return {contact, graft, host, pre, post, landmarks};
}

// Time-major table. Indices match the all-compartments CSV and originate
// in geometry, so changes to discretization do not require hard-coded IDs.
export function pathCSV(result, path) {
  const indices = [...path.pre, ...path.post];
  const stride = result.geometry.nodes.length;
  const columns = indices.map(i => {
    const n = result.geometry.nodes[i];
    return 'compartment_' + i + '_' + n.neuronId + '_' + n.kind + '_mV';
  });
  const lines = [['time_ms','stimulus_uA', ...columns].join(',')];
  for (let f = 0; f < result.timeMs.length; f++) {
    lines.push([result.timeMs[f], result.stimulusUa[f], ...indices.map(i => result.voltageMv[f * stride + i])].join(','));
  }
  return lines.join('\n') + '\n';
}
