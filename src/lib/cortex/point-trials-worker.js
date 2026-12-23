import {runPointTrials} from './point-trials.js';

self.onmessage = async ({data}) => {
  let last = -Infinity;
  try {
    const result = await runPointTrials(data, status => {
      const now = performance.now();
      if (now-last < 100 && status.progress < 1) return;
      last = now;
      self.postMessage({type:'progress', ...status});
    });
    self.postMessage({type:'result',result});
  } catch (error) {
    self.postMessage({type:'error',message:error.message});
  }
};
