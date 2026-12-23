import { runLinkedStudy } from './linked-study.js';
import { loadFiniteContact } from './finite-contact.js';
import { runCorticalExperiment } from './finite-experiment.js';
import { resultBuffers } from './buffers.js';
import { loadActiveModels } from './browser-models.js';
import { populationModels, runPopulation } from './population.js';
let inFlight = false;
self.onmessage = async ({ data }) => {
  const send = (message, buffers = []) => self.postMessage({ ...message, id:data.id }, buffers);
  if (inFlight) return send({ type: 'error', message: 'Another experiment is still running.' });
  inFlight = true;
  try {
    if (data.type === 'linked-study') {
      let previous;
      const result = await runLinkedStudy(data.setup, stage => {
        if (stage !== previous) send({type:'progress', stage});
        previous = stage;
      });
      send({type:'result', result}, resultBuffers(result));
      return;
    }
    const { config, population } = data;
    const progress = status => send({ type: 'progress', ...status });
    if (population || config.neuron.modelId) {
      const ids = population ? populationModels(config, population).slice(0, population.count).map(m => m.id) : [config.neuron.modelId];
      await loadActiveModels(ids, config.neuron.segmentLengthUm);
    }
    const geometry = data.type === 'finite' ? 'disk' : data.geometry ?? 'point';
    if (population && geometry !== 'point') throw Error('The disk field supports one complete neuron.');
    const coupling = geometry === 'disk' ? {geometry,field:await loadFiniteContact()} : {geometry};
    const result = population ? runPopulation(config, population, progress) : runCorticalExperiment(config, progress, coupling);
    send({ type: 'result', result }, resultBuffers(result));
  } catch (error) {
    send({ type: 'error', message: error instanceof Error ? error.message : String(error) });
  } finally { inFlight = false; }
};
