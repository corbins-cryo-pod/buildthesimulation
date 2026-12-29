import { verify } from './verification-core.js';

self.onmessage = async ({data}) => {
  try {
    const record = await verify(data, {
      progress: (stage, fraction) => self.postMessage({stage, fraction})
    });
    self.postMessage({record});
  } catch (error) {
    self.postMessage({error: error.message || 'The active trial failed.'});
  }
};
