// Active trials reuse the Cortex solver and the source-fitted 34 °C mechanisms.
// Cell geometry and conductivity enter through signed compartment lead fields.
// No compartments are pruned, and zero-area connections still carry axial current.
import {createActiveCable, stepActiveCable} from '../../cortex/active-cable.js';
import {getActiveModel} from '../../cortex/model-library.js';

const thresholdMv = -25, overshootMv = 0, recoveryMv = -40, riseWindowMs = 3;

function stepCount(ms, dt, label) {
  const n = Math.round(ms / dt);
  if (!Number.isFinite(ms) || !Number.isSafeInteger(n) || n < 1 || Math.abs(ms / dt - n) > 1e-7)
    throw new RangeError(label + ' must be a positive whole number of timesteps.');
  return n;
}

const snapStep = t => Math.abs(t - Math.round(t)) < 1e-9 ? Math.round(t) : t;

// Integrate each piecewise-constant phase over the timestep, preserving
// phase area even when a transition falls between two solver boundaries.
function stimulus({phases, patterns, amplitude = 1, onsetMs = .2}, dt, steps, count) {
  if (!Number.isFinite(amplitude) || !Number.isFinite(onsetMs) || onsetMs < 0)
    throw new RangeError('Invalid amplitude or onset.');
  if (phases && patterns) throw new Error('Choose phases or sampled patterns.');
  const drives = phases ?? patterns ?? [];
  for (const {field} of drives) {
    if (field?.length !== count || !field.every(Number.isFinite))
      throw new RangeError('Supply a finite extracellular field for every compartment.');
  }
  const currents = [];
  let start = snapStep(onsetMs / dt);
  const prefixSteps = phases?.length ? Math.floor(start) : 0;
  for (const {durationUs, waveform} of drives) {
    const samples = new Float64Array(steps);
    if (phases) {
      const end = snapStep(start + durationUs / (1000 * dt));
      if (!Number.isFinite(durationUs) || end <= start || end > steps)
        throw new RangeError('Each complete positive-duration phase must fit in the trial.');
      for (let k = Math.floor(start); k < Math.min(steps, end); k++)
        samples[k] = amplitude * (Math.min(k + 1, end) - Math.max(k, start));
      start = end;
    } else {
      const fn = typeof waveform === 'function';
      if (!fn && (!waveform || !Number.isInteger(waveform.length) || waveform.length > steps))
        throw new RangeError('Supply a waveform function or one current per step.');
      for (let k = 0; k < steps; k++) {
        samples[k] = amplitude * (fn ? waveform((k + .5) * dt, k) : k < waveform.length ? waveform[k] : 0);
        if (!Number.isFinite(samples[k])) throw new RangeError('Invalid waveform sample.');
      }
    }
    currents.push(samples);
  }
  const extracellularMv = new Float64Array(count);
  // Only interpolate the spatial field when the drive changes.
  function at(k) {
    if (k && currents.every(a => a[k] === a[k - 1])) return extracellularMv;
    extracellularMv.fill(0);
    for (let m = 0; m < drives.length; m++) {
      const weight = currents[m][k];
      if (!weight) continue;
      const field = drives[m].field;
      for (let i = 0; i < count; i++) extracellularMv[i] += weight * field[i];
    }
    return extracellularMv;
  }
  return {at, prefixSteps, driven:k => currents.some(a => a[k] !== 0)};
}

// Only these arrays are read across steps. The solver rebuilds its conductance,
// current and linear system buffers at every step, including after a failed solve.
function checkpoint(cable) {
  const arrays = [cable.voltageMv, cable.gates, cable.sodium, cable.calciumMm, cable.extraGates]
    .filter(Boolean).map(array => [array, array.slice()]);
  return () => { for (const [array, saved] of arrays) array.set(saved); };
}

// Prepare once in a worker. Each trial starts at the same conditioned state.
// A phase specifies a signed mV/µA field per compartment and durationUs, with
// the trial amplitude in µA. Alternatively, sampled patterns superpose fields
// using waveform[k] or waveform(midpointMs,k), timed from trial start.
export function createActiveResponse(cell, {dtMs = .005, settleMs = 100, onProgress, referenceStep = false} = {}) {
  if (!cell?.info?.modelId || cell.info.tissue !== 'cortex')
    throw new Error('Active trials require a fitted cortical reconstruction.');
  // Additional fixed steps for the offline cross-solver comparison.
  const supportedStep = (dtMs >= .00125 && dtMs <= .01) || (referenceStep === true && [.000625,.0003125,.00015625].includes(dtMs));
  if (!(Number.isFinite(dtMs) && supportedStep && settleMs >= 100 && settleMs <= 500))
    throw new RangeError('Use a 0.00125–0.01 ms timestep and 100–500 ms conditioning.');
  const settleSteps = stepCount(settleMs, dtMs, 'Conditioning interval');
  const model = getActiveModel(cell.info.modelId);
  const nodes = cell.nodes, soma = cell.focus;
  if (nodes[soma]?.kind !== 'soma' || !(nodes[soma].areaUm2 > 0))
    throw new Error('A physical soma is required.');
  const cable = createActiveCable(nodes, model.fit, {kv2TauGuard:model.kv2TauGuard !== false});
  const v = cable.voltageMv, old = cable.previous;
  const physical = nodes.flatMap((n,i) => n.areaUm2 > 0 ? [i] : []);
  onProgress?.(0);
  for (let i = 1; i <= settleSteps; i++) {
    stepActiveCable(cable, dtMs);
    if (i % 250 === 0 || i === settleSteps) onProgress?.(i / settleSteps);
  }
  const restore = checkpoint(cable);
  const baselineMv = v[soma];
  let prefix;

  function trial(options = {}) {
    const {durationMs = 10, sampleMs = Math.max(1,Math.round(.025 / dtMs)) * dtMs} = options;
    if (durationMs > 1000) throw new RangeError('Trial duration exceeds 1000 ms.');
    const steps = stepCount(durationMs, dtMs, 'Duration');
    const stride = stepCount(sampleMs, dtMs, 'Sample interval');
    const {at, prefixSteps, driven} = stimulus(options, dtMs, steps, nodes.length);
    const timeMs = new Float32Array(1 + Math.ceil(steps / stride));
    const somaMv = new Float32Array(timeMs.length);
    let frame = 1, done = 0;
    let somaPeakMv = baselineMv, somaPeakMs = 0;
    let firstLocalMs = null, firstLocalIndex = null, lastLocalMs = null;
    let somaCrossingMs = null, apCrossingMs = null, repolarizationMs = null;
    let pending = null, reason = null, duringDrive = false;
    // Observers need every completed integration step, including the pre-pulse
    // interval. Never replay a voltage-only prefix for a current measurement.
    const {onMembraneCurrent, onMembraneSample} = options;
    const observeCable = onMembraneCurrent || onMembraneSample;
    if (!observeCable && prefix && prefix.steps === prefixSteps && prefix.stride === stride) {
      prefix.restore();
      done = prefix.steps;
      somaPeakMv = prefix.peak;
      somaPeakMs = prefix.peakTime;
      frame = prefix.trace.length;
      somaMv.set(prefix.trace);
      timeMs.set(prefix.times);
    } else {
      restore();
      somaMv[0] = baselineMv;
    }

    // Classify on every integrated step. The plotting stride cannot affect the
    // evidence for either the first crossing or the subsequent recovery.
    for (let k = done; k < steps; k++) {
      try {
        stepActiveCable(cable, dtMs, {extracellularMv:at(k)});
      } catch (error) {
        // A failed step can leave part of v overwritten. End the trace at
        // the last complete state even if it fell between plot samples.
        if (k % stride) {
          timeMs[frame] = k * dtMs;
          somaMv[frame++] = old[soma];
        }
        reason = error.message + ' Trial stopped at ' + (k * dtMs).toFixed(4) + ' ms.';
        break;
      }
      done = k + 1;
      // Borrow the solver buffer for this callback only. Readers must not mutate it.
      onMembraneCurrent?.(cable.membraneCurrentNa, done);
      const now = done * dtMs;
      const somatic = v[soma];
      if (somatic > somaPeakMv) { somaPeakMv = somatic; somaPeakMs = now; }
      if (done % stride === 0 || done === steps) {
        // The detailed replay borrows both buffers at the same completed step.
        onMembraneSample?.(v, cable.membraneCurrentNa, done);
        timeMs[frame] = now;
        somaMv[frame++] = somatic;
      }
      for (const i of physical) {
        if (old[i] >= thresholdMv || v[i] < thresholdMv) continue;
        const t = dtMs * (k + (thresholdMv - old[i]) / (v[i] - old[i]));
        if (firstLocalMs === null || t < firstLocalMs) { firstLocalMs = t; firstLocalIndex = i; }
        lastLocalMs = Math.max(lastLocalMs ?? 0, t);
        if (i === soma) {
          somaCrossingMs ??= t;
          if (!pending || !pending.overshoot && t - pending.start > riseWindowMs)
            pending = {start:t, overshoot:false, duringDrive:driven(k)};
        }
      }
      if (pending) {
        if (now - pending.start <= riseWindowMs && somatic >= overshootMv) pending.overshoot = true;
        if (somatic < recoveryMv) {
          if (pending.overshoot && apCrossingMs === null) {
            apCrossingMs = pending.start;
            duringDrive = pending.duringDrive;
            repolarizationMs = dtMs * (k + (recoveryMv - old[soma]) / (somatic - old[soma]));
          }
          pending = null;
        }
      }
      // Save a common pre-pulse interval only when there were no crossings.
      if (!observeCable && done === prefixSteps && done < steps && firstLocalMs === null)
        prefix = {steps:done, stride, restore:checkpoint(cable), peak:somaPeakMv, peakTime:somaPeakMs,
          trace:somaMv.slice(0,frame), times:timeMs.slice(0,frame)};
    }
    const lateLocal = apCrossingMs === null && lastLocalMs !== null && lastLocalMs > durationMs - riseWindowMs;
    if (!reason && apCrossingMs === null) {
      if (pending) reason = 'The trial ended before somatic recovery.';
      else if (lateLocal && physical.some(i => v[i] >= thresholdMv))
        reason = 'Late local depolarization was still elevated when the trial ended.';
    }
    // This is an AP-like waveform criterion. Distributed forcing can itself
    // drive a local crossing. The detector does not infer propagation.
    const status = reason ? 'unresolved' : apCrossingMs !== null ? 'ap' : firstLocalMs !== null ? 'local' : 'quiet';
    return {status, fired:reason ? null : status === 'ap', reason,
      somaPeakMv, somaPeakMs, somaCrossingMs, apCrossingMs, duringDrive, repolarizationMs,
      firstLocalMs, firstLocalIndex, lateLocal, durationMs:done * dtMs,
      timeMs:timeMs.subarray(0,frame), somaMv:somaMv.subarray(0,frame)};
  }
  return {dtMs, settleMs, baselineMv, trial};
}
