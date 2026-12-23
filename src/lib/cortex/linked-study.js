import {loadActiveModels} from './browser-models.js';
import {loadFiniteContact, finiteCellConfig} from './finite-contact.js';
import {runFiniteExperiment} from './finite-experiment.js';
import {freshPopulation, populationModels, runPopulation} from './population.js';
import {freshInterfaceConfig, runInterfaceExperiment} from './interface-experiment.js';
import {INTERFACE_PRESETS} from './interface-presets.js';
import {INTERFACE_ENGINE_MANIFEST} from './interface-build-manifest.js';
import {alignedPoint, benchmarkCell} from './bench.js';


// The supported reference morphology is also a member of the calibrated
// shank cohort. Keep its original position in that cohort and never transfer
// fitted background currents. All three drives deliver one complete pulse.
export async function studyPlan({amplitudeUa, contact}, readAsset) {
  if (!Number.isFinite(amplitudeUa) || amplitudeUa < 0 || amplitudeUa > 100 ||
      !Number.isInteger(contact) || contact < 0 || contact > 7) throw Error('Invalid current or drive pad.');
  const target = INTERFACE_PRESETS.findIndex(p => p.modelId === benchmarkCell);
  if (target < 0) throw Error('Reference fit missing from probe cohort.');
  const count = target + 1;
  const settings = {...freshPopulation(),count,layout:'grid',center:'target',spacingUm:175};
  const group = INTERFACE_PRESETS.slice(0, count).map(p => p.modelId);
  await loadActiveModels(group, 40, readAsset);
  const disk = finiteCellConfig(benchmarkCell, 40);
  disk.protocol.amplitudeUa = amplitudeUa;
  disk.solver.sampleMs = .1;
  const point = alignedPoint(disk);
  await loadActiveModels(populationModels(point, settings).slice(0, count).map(m => m.id), 40, readAsset);
  const shank = {...freshInterfaceConfig(),count,mode:'evoked',activeContacts:[contact],
    conductivitySm:point.tissue.conductivitySPerM,amplitudeUa,startMs:point.protocol.startMs,
    phaseUs:point.protocol.phaseUs,gapUs:point.protocol.gapUs,durationMs:point.solver.durationMs,
    frequencyHz:1};
  return {disk,point,settings,shank,target,contact};
}

export async function runLinkedStudy(input, progress = () => {}, readAsset) {
  progress('Loading reconstructions and disk field');
  const [plan,field] = await Promise.all([studyPlan(input, readAsset),loadFiniteContact(readAsset)]);
  const {settings,target,contact} = plan;
  progress('Solving the finite disk');
  const disk = runFiniteExperiment(plan.disk, () => {}, {field});
  // The target is a true member of the population. Its isolated response
  // is exactly the detailed result already calculated in the population run.
  const population = runPopulation(plan.point, settings, p => progress('Point contacts · ' + p.stage));
  const shank = runInterfaceExperiment(plan.shank, p => progress('Shank · ' + p.message));
  shank.solverSourceHashes = {...INTERFACE_ENGINE_MANIFEST.sourceHashes};
  shank.engineManifestVersion = INTERFACE_ENGINE_MANIFEST.version;
  shank.replayPrecisionMv = null;
  return {disk,population,shank,target,contact};
}
