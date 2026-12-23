import {createPadMonitor} from './pad-monitor.js';
import {loadActiveModel} from './browser-models.js';
import {createRecording,createMonitor} from './continuous.js';
import {resultBuffers} from './buffers.js';

let advance;
self.onmessage = async ({data}) => {
  try {
    if (data.config) {
      const {modelId, segmentLengthUm} = data.config.neuron;
      await loadActiveModel(modelId, segmentLengthUm);
      if(data.config.padSetup) {
        advance = await createPadMonitor(data.config, data.quiet, createMonitor);
      } else advance = createRecording(data.config, data.quiet);
    }
    const chunk = advance();
    self.postMessage({chunk}, resultBuffers(chunk));
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
