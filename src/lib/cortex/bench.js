import {makeWorld} from './world.js';
import {nearestFrame} from './electrical.js';
import {DISK_CENTER_UM} from './finite-contact.js';

// Translate the point array rigidly. Keep the pulse, morphology and mesh,
// while allowing the return electrode and conductor model to differ.
export function alignedPoint(disk) {
  const point = structuredClone(disk);
  const source = makeWorld(point).contacts.find(c => c.id === point.protocol.sourceContactIds[0]);
  point.implant.translationUm = DISK_CENTER_UM.map((x,i) =>
    point.implant.translationUm[i] + x - source.positionUm[i]);
  return point;
}

// A lightweight observation keeps its own clock and units. Full membrane
// arrays stay with the solver that produced them, including archived replays.
export const benchmarkCell = 'allen-human-601927090/1';
export const geometries = { point:'Point contacts', interface:'8-contact shank', disk:'Finite disk' };
export function observeCortex(kind, run, cell = 0, contact = 0) {
  if (!run) return null;
  const probe = kind === 'interface', disk = kind === 'disk', many = kind === 'population';
  const detail = many ? run.targetResult : run;
  const selected = (probe || many) ? run.cells[cell] : null;
  if ((probe || many) && !selected?.somaMv) return null;
  const {timeMs, config} = run;
  const somaMv = selected?.somaMv ?? Float64Array.from(timeMs, (_, i) =>
    detail.membraneMv[i * detail.compartmentIds.length + detail.somaIndex]);
  const channel = values => Float64Array.from(timeMs, (_, i) => values[i * 8 + contact]);
  const neuralUv = disk ? null : probe ? channel(run.neuralUv) : run.neuralUv[contact];
  const contributionUv = probe ? selected.neuralUv && channel(selected.neuralUv)
    : disk || (many && cell !== 0) ? null : detail.neuralUv[contact];
  const stimulus = probe ? Float64Array.from(timeMs, (_, i) => {
    let sum = 0;
    for (const pad of config.activeContacts) sum += run.currentUa[i * 8 + pad];
    return sum;
  }) : detail.drive;
  const inputUnit = probe || config.protocol.mode === 'extracellular-stimulation' ? 'µA'
    : config.protocol.mode === 'intracellular-current' ? 'nA' : 'nS';
  const id = probe ? selected.id : many ? selected.modelId : config.neuron.modelId;
  const label = probe ? 'Shank' : disk ? 'Disk' : many ? 'Point population' : 'Point target';
  const measured = disk ? null : probe ? 'Pad ' + (contact + 1) : detail.recordingSiteIds[contact];
  const count = many ? run.cells.filter(c => c.status === 'simulated').length : probe ? run.cells.length : 1;
  const soma = extrema(somaMv);
  const neural = neuralUv && extrema(neuralUv);
  return {kind, label, id, specimen:id.split('/')[0].split('-').at(-1), count, measured,
    timeMs, somaMv, stimulus, inputUnit, neuralUv, contributionUv,
    peakSomaMv:soma.hi, neuralPeakToPeakUv:neural ? neural.hi - neural.lo : null,
    cohort:run.cells?.map(c=>({modelId:c.modelId ?? c.id,somaUm:c.somaUm,
      status:c.status ?? 'simulated', reason:c.reason, backgroundNa:c.backgroundNa})),
    config:disk ? {neuron:config.neuron,solver:config.solver,field:run.fieldModel,
      amplitudeUa:config.protocol.amplitudeUa,phaseUs:config.protocol.phaseUs,gapUs:config.protocol.gapUs,startMs:config.protocol.startMs}
      : config, population:run.population};
}

export function extrema(values) {
  let lo = Infinity, hi = -Infinity;
  for (const v of values) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  return {lo, hi};
}

// Pinned runs may have different output strides and end times. Report
// the nearest retained sample with its own timestamp, never extrapolate.
export function sampleObservation(row, time) {
  if (time < row.timeMs[0] - 1e-9 || time > row.timeMs.at(-1) + 1e-9) return null;
  const i = nearestFrame(row.timeMs, time);
  return {timeMs:row.timeMs[i], somaMv:row.somaMv[i], neuralUv:row.neuralUv?.[i] ?? null};
}

export function seriesObservations(series) {
  const {population, disk, shank, target, contact} = series;
  return [observeCortex('single', population.targetResult), observeCortex('population', population),
    observeCortex('interface', shank, target, contact), observeCortex('disk', disk)];
}

export function exportObservations(observations) {
  return JSON.stringify({schema:'cortex-observations/1', observations,
    scope:'Saved samples on their original clocks. Neural voltage excludes stimulus artifact. A missing channel is unsupported.'},
    (_, v) => ArrayBuffer.isView(v) ? Array.from(v) : v);
}
