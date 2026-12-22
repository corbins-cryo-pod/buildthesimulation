import { probeExamples } from './probe-workspace.js';
import { encodeJson } from './experiment.js';
import { parseLaboratoryConfig } from './laboratory.js';
import { loadActiveModels } from './browser-models.js';
import { populationModels, planPopulation } from './population.js';
import { makeWorld } from './world.js';

import { EXAMPLES, getExampleConfig } from './examples.js';
import { modelRegistry } from './model-registry.js';
import { CORTEX_IMPLANTS, selectCortexImplant } from './implants.js';

export const singleExample = 'active-intracellular-spike';
export const populationExample = 'extracellular-soma-spike';
export const supportsPopulation = config =>
  config.protocol.mode === 'extracellular-stimulation' &&
  CORTEX_IMPLANTS.some(d => d.deviceId === config.implant.deviceId && d.extracellular);

export function withSpecimen(config, id) {
  return { ...config, neuron: { ...config.neuron, modelId: id },
    membrane: { ...config.membrane, sourceModelId: id } };
}

// A shared extracellular stimulus can be used unchanged on either scale.
// Clamp and recording-only configurations have no population drive.
export function forPopulation(config) {
  if (supportsPopulation(config)) return config;
  return withSpecimen(getExampleConfig(populationExample), config.neuron.modelId);
}

export function readWorkspace(url) {
  const q = url.searchParams;
  const population = q.get('mode') === 'population' || /\/cortex\/population\/?$/.test(url.pathname);
  const probe = q.get('mode') === 'interface' || /\/cortex\/interface\/?$/.test(url.pathname);
  const probeExample = Object.hasOwn(probeExamples, q.get('example')) ? q.get('example') : 'default';
  const disk = !probe && q.get('field') === 'finite-disk';
  const example = q.get('example') === 'passive-subthreshold'
    ? 'active-intracellular-subthreshold' : q.get('example');
  const requested = EXAMPLES.find(e => e.id === example);
  const id = requested && (!population || supportsPopulation(requested.config))
    ? requested.id : population ? populationExample : singleExample;
  let config = getExampleConfig(id);
  const device = CORTEX_IMPLANTS.find(d => d.key === q.get('implant'));
  if (device && (!population || device.extracellular)) config = selectCortexImplant(config, device.deviceId);
  const cell = modelRegistry.find(m => m.id === q.get('cell'));
  if (cell) config = withSpecimen(config, cell.id);
  return { population, disk, probe, probeExample, id, config };
}

const populationFile = 'cortex-population-setup/1';
export function saveSetup(config, population) {
  return encodeJson(population ? { schemaVersion: populationFile, config, population } : config);
}

// Validate the complete setup before replacing any part of the open experiment.
// Single-cell configuration files retain their original format.
export async function readSetup(text, many, readAsset) {
  if (text.length > 100000) throw new Error('Configuration exceeds 100 KB.');
  const parsed = JSON.parse(text);
  const bundle = parsed?.schemaVersion === populationFile;
  if (bundle && !many) throw new Error('Switch to Population before loading this setup.');
  const config = parseLaboratoryConfig(bundle ? encodeJson(parsed.config) : text);
  if (many && !supportsPopulation(config)) throw new Error('This configuration requires One cell. Switch modes before importing it.');
  const population = bundle ? parsed.population : null;
  const pool = bundle ? populationModels(config, population) : [];
  if (bundle && (!Number.isInteger(population?.count) || population.count < 1 || population.count > pool.length))
    throw new Error('The cell count must fit the selected specimen pool.');
  const ids = bundle ? pool.slice(0, population.count).map(m => m.id) : [config.neuron.modelId];
  await loadActiveModels(ids, config.neuron.segmentLengthUm, readAsset);
  makeWorld(config);
  if (bundle) planPopulation(config, population, { allowUnsupported: true });
  return { config, population };
}
