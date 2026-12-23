import {leadField, membraneDistanceUm, distance} from './volume-conductor.js';

// An ideal, passive observation. Like the catalog leads this uses the neural
// component only. Moving it never changes the cable state or the stimulus.
export function recordingElectrode(world, offsetUm) {
  const {config, neuron, contacts} = world;
  const {sourceModel, exclusionUm} = config.recording;
  const positionUm = config.neuron.somaUm.map((x,i) => x + offsetUm[i]);
  const site = {id:'Movable electrode', positionUm, offsetUm, sourceModel, reference:'infinity'};
  if (!positionUm.every(Number.isFinite) ||
      positionUm.slice(0,2).some(x => Math.abs(x) > config.anatomy.widthUm/2) ||
      positionUm[2]<0 || positionUm[2]>config.anatomy.thicknessUm)
    return {...site, error:'Place the tip inside the cortical volume.'};
  if (config.protocol.mode === 'extracellular-stimulation' &&
      contacts.some(c=>config.protocol.sourceContactIds.includes(c.id) && distance(positionUm,c.positionUm)<1e-6))
    return {...site,error:'Move the tip away from the stimulation contact.'};
  let clearanceUm = Infinity;
  for (const node of neuron.nodes) {
    if (node.kind !== 'junction') clearanceUm = Math.min(clearanceUm, membraneDistanceUm(positionUm,node));
  }
  if (clearanceUm < exclusionUm)
    return {...site, error:`Too close to the membrane. Leave at least ${exclusionUm} µm of clearance.`};
  const [weights] = leadField(neuron.nodes,[site],config.tissue.conductivitySPerM,sourceModel,exclusionUm);
  return {...site, clearanceUm, weights};
}

export function nearCompartment(world, index) {
  const origin = world.neuron.nodes[index].centerUm;
  const relative = origin.map((x,i) => x-world.config.neuron.somaUm[i]);
  for (const r of [60,90,130,200,320]) {
    for (const direction of [[1,1,0],[0,1,0],[0,-1,0],[-1,-1,0],[1,0,0],[0,0,1],[0,0,-1]]) {
      const offset = relative.map((x,i)=>Math.round(x + r*direction[i]));
      if (recordingElectrode(world, offset).weights) return offset;
    }
  }
  return null;
}

export function neuralSample(weights, currents, start = 0) {
  let signal = 0;
  for (let i=0; i<weights.length; i++) signal += weights[i]*currents[start+i];
  return signal;
}

export function electrodeObservation(observation, result, electrode) {
  const {weights, ...site} = electrode;
  const neuralUv = weights ? Float64Array.from(result.timeMs, (_,i) =>
    neuralSample(weights, result.membraneCurrentNa, i*weights.length)) : null;
  return {...observation, electrode:site, neuralUv, contributionUv:neuralUv,
    measured:weights ? 'XYZ ['+site.positionUm.join(', ')+'] µm' : null,
    neuralPeakToPeakUv:neuralUv ? Math.max(...neuralUv)-Math.min(...neuralUv) : null};
}
