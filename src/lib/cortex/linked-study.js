import {loadActiveModels} from './browser-models.js';
import {loadFiniteContact, finiteCellConfig} from './finite-contact.js';
import {runFiniteExperiment} from './finite-experiment.js';
import {freshPopulation, populationModels, runPopulation} from './population.js';
import {alignedPoint, benchmarkCell} from './bench.js';


// Use the same reconstruction and pulse for every condition.
export async function studyPlan({amplitudeUa}, readAsset) {
  if (!Number.isFinite(amplitudeUa) || amplitudeUa < 0 || amplitudeUa > 100)
    throw Error('Invalid current. Choose 0–100 µA.');
  const count = 8;
  const settings = {...freshPopulation(),count,layout:'grid',center:'target',spacingUm:175};
  await loadActiveModels([benchmarkCell], 40, readAsset);
  const disk = finiteCellConfig(benchmarkCell, 40);
  disk.protocol.amplitudeUa = amplitudeUa;
  disk.solver.sampleMs = .1;
  const point = alignedPoint(disk);
  await loadActiveModels(populationModels(point, settings).slice(0, count).map(m => m.id), 40, readAsset);
  return {disk,point,settings};
}

export async function runLinkedStudy(input, progress = () => {}, readAsset) {
  progress('Loading reconstructions and disk field');
  const [plan,field] = await Promise.all([studyPlan(input, readAsset),loadFiniteContact(readAsset)]);
  const {settings} = plan;
  progress('Solving the finite disk');
  const disk = runFiniteExperiment(plan.disk, () => {}, {field});
  // The target is a true member of the population. Its isolated response
  // is exactly the detailed result already calculated in the population run.
  const population = runPopulation(plan.point, settings, p => progress('Point contacts · ' + p.stage));
  return {disk,population};
}
