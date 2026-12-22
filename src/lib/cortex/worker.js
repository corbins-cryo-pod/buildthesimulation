import { runExperiment } from './experiment.js';
import { resultBuffers } from './buffers.js';
import { loadActiveModels } from './browser-models.js';
import { populationModels, runPopulation } from './population.js';
import { solveProbe } from './interface-worker.js';

// One worker owns the model cache for the workspace. Preserve the request
// identities used by existing single/population runs and paired probe jobs.
let inFlight = false;
self.onmessage = async ({ data }) => {
  const identity = data.jobId !== undefined ? { jobId: data.jobId } : { id: data.id };
  const send = (message, buffers = []) => self.postMessage({ ...message, ...identity }, buffers);
  if (inFlight) return send({ type: 'error', message: 'Another experiment is still running.' });
  inFlight = true;
  try {
    if (data.jobId !== undefined) {
      await solveProbe(data, send);
      return;
    }
    const { config, population } = data;
    const progress = status => send({ type: 'progress', ...status });
    if (population || config.neuron.modelId) {
      const ids = population ? populationModels(config, population).slice(0, population.count).map(m => m.id) : [config.neuron.modelId];
      await loadActiveModels(ids, config.neuron.segmentLengthUm);
    }
    const result = population ? runPopulation(config, population, progress) : runExperiment(config, progress);
    send({ type: 'result', result }, resultBuffers(result));
  } catch (error) {
    send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  } finally { inFlight = false; }
};
