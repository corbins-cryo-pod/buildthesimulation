import {
  IV_AMPLITUDES_NA, FI_AMPLITUDES_NA, ivSweep, fiSweep, runCurrentClamp,
} from './current-clamp.js';

// A sweep takes many integration steps. Yield between points for slider changes.
function sweep(fit, settings) {
  const iv = [], fi = [], skipped = [];
  const jobs = [
    ...IV_AMPLITUDES_NA.map(a => [ivSweep, iv, a]),
    ...FI_AMPLITUDES_NA.map(a => [fiSweep, fi, a]),
  ];
  const step = () => {
    const [solve, points, amplitude] = jobs.shift();
    try {
      points.push(solve(fit, [amplitude], settings)[0]);
    } catch (error) {
      // Some small somata leave the supported voltage range at strong steps.
      if (!error.message.includes('supported voltage domain')) throw error;
      skipped.push(amplitude * 1000);
    }
    if (jobs.length) setTimeout(step, 0);
    else self.postMessage({ type: 'sweep', iv, fi, skipped });
  };
  step();
}

self.onmessage = ({ data }) => {
  const { id, fit, areaUm2, kv2TauGuard, step } = data;
  if (data.type === 'sweep') {
    sweep(fit, { areaUm2, kv2TauGuard });
    return;
  }
  try {
    const trace = runCurrentClamp(fit, { ...step, areaUm2, kv2TauGuard });
    self.postMessage({ type: 'trace', id, trace }, [trace.timeMs.buffer, trace.voltageMv.buffer]);
  } catch (error) {
    self.postMessage({ type: 'trace', id, error: error.message });
  }
};
