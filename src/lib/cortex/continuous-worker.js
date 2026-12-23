import {loadActiveModel} from './browser-models.js';
import {createRecording} from './continuous.js';
import {resultBuffers} from './buffers.js';

let advance;
self.onmessage = async ({data}) => {
  try {
    if (data.config) {
      const {modelId, segmentLengthUm} = data.config.neuron;
      await loadActiveModel(modelId, segmentLengthUm);
      advance = createRecording(data.config, data.quiet);
    }
    const chunk = advance();
    self.postMessage({chunk}, resultBuffers(chunk));
  } catch (error) {
    self.postMessage({error:error.message});
  }
};
