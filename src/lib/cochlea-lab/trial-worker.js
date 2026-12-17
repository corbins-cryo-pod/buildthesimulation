import { D } from './data.js';
import { runTrial } from './science/trial.js';
import { activeProbe } from './science/probe.js';

// Transfer the dense numeric planes once. The immutable geometry cache in
// electrical.js stays in this worker, including when the user repeats a trial.
function buffers(obj, set = new Set()) {
  if (ArrayBuffer.isView(obj)) set.add(obj.buffer);
  else if (obj && typeof obj === 'object') for (const value of Object.values(obj)) buffers(value, set);
  return set;
}
self.onmessage = ({ data }) => {
  const { kind, token, input, fibers } = data;
  try {
    if (fibers) D.fibers = fibers;
    const progress = (label) => self.postMessage({ kind, token, label });
    const result = kind === 'probe' ? activeProbe(input) : runTrial(input.cfg, input.clip, progress);
    self.postMessage({ kind, token, result }, [...buffers(result)]);
  } catch (e) {
    self.postMessage({ kind, token, error: e.message || 'Trial unavailable' });
  }
};
