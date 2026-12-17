import { createNerveModel, simulateFiber } from '../../cochlear/nerve.js';
import { leadVoltage } from './electrical.js';
import { NineFibers } from './fibers.js';
import { implant } from './implant.js';

// One event means one multivesicular EPSC-like input. A normalized difference
// of exponentials gives ~300 pA peak inward current at -65 mV and a 0 mV
// reversal. The chosen kinetics and amplitudes are illustrative, inspired by
// rat bouton measurements (Rutherford, Chapochnikov & Moser, 2012, Figs 1 & 7,
// https://doi.org/10.1523/JNEUROSCI.4511-11.2012). Human synaptic amplitudes,
// latencies and channel noise are not inferred from that preparation.
const riseMs = 0.07, decayMs = 0.45;
const peakMs = Math.log(decayMs / riseMs) / (1 / riseMs - 1 / decayMs);
const scaleUs = (0.3 / 65) / (Math.exp(-peakMs / decayMs) - Math.exp(-peakMs / riseMs));

function synapse(times, durationMs) {
  if (!times.length) return null;
  for (let j = 0; j < times.length; j++) {
    if (!Number.isFinite(times[j]) || times[j] < 0 || times[j] > durationMs || (j && times[j] < times[j - 1]))
      throw new RangeError('Release times must be ordered and inside the trial.');
  }
  // Analytic propagation also handles off-grid onsets and overlapping events.
  let next = 0, rise = 0, decay = 0, prev = 0;
  return (time) => {
    rise *= Math.exp(-(time - prev) / riseMs);
    decay *= Math.exp(-(time - prev) / decayMs);
    while (next < times.length && times[next] <= time) {
      const elapsed = time - times[next++];
      rise += Math.exp(-elapsed / riseMs);
      decay += Math.exp(-elapsed / decayMs);
    }
    prev = time;
    return scaleUs * Math.max(0, decay - rise);
  };
}

function interpolate(a, b, t) {
  return a.map((v, k) => v + t * (b[k] - v));
}

// The G trajectory ends at the soma. Extend along the schematic center of
// the spiral model's nerve trunk (models/spiral.js, axon with rr=0), then
// continue along its last tangent. No central-axon scan is assumed.
function centralPath(soma) {
  const a = [0.87, -1.68, 0.62], b = [2.28, -3.6, 0.52];
  const middle = interpolate(soma, [0.85, soma[1] - 0.075, 0.68], 0.75);
  middle[1] -= 0.08;
  const points = [soma], distances = [0];
  function curve(start, c1, c2, end) {
    for (let j = 1; j <= 64; j++) {
      const t = j / 64, s = 1 - t;
      const p = start.map((v, k) =>
        v * s ** 3 + 3 * c1[k] * s ** 2 * t + 3 * c2[k] * s * t ** 2 + end[k] * t ** 3);
      distances.push(distances.at(-1) + Math.hypot(...p.map((x, k) => x - points.at(-1)[k])));
      points.push(p);
    }
  }
  curve(soma, middle, [0.89, 0.55 * soma[1] - 0.45 * 1.7, 0.7], a);
  curve(a, [0.85, -2.78, 0.68], [1.49, -3.1, 0.54], b);
  return (distance) => {
    let j = 1;
    while (j + 1 < distances.length && distances[j] < distance) j++;
    const t = (distance - distances[j - 1]) / (distances[j] - distances[j - 1]);
    return interpolate(points[j - 1], points[j], t);
  };
}

function sampleSites(model, index) {
  const { positionsMm: x, somaIndex } = model;
  const { xyz, L: peripheralMm } = NineFibers.layout({ group: Math.floor(index / 9), steps: 128 }).curves[index % 9];
  const central = centralPath(xyz.at(-1));
  // Only field coordinates are warped onto the G curve. Retain the 65 original
  // lengths, axial conductances and membrane areas from the Rattay solver
  // (https://doi.org/10.1016/S0378-5955(00)00256-2). A selected trajectory
  // can be shorter or longer than that model's terminal-to-soma distance.
  const xyzMm = Array.from(x, (distance, i) => {
    if (i >= somaIndex) return central(distance - x[somaIndex]);
    const s = ((distance - x[0]) / (x[somaIndex] - x[0])) * (xyz.length - 1);
    const j = Math.floor(s);
    return interpolate(xyz[j], xyz[j + 1], s - j);
  });
  return { xyzMm, peripheralMm };
}

/**
 * Independent active-membrane check of one surviving fiber under exactly the
 * supplied releases and pulse pairs. The distal trace is a prediction of this
 * cable model and may disagree with the reduced population spike rule.
 */
export function activeProbe({ index, contacts, pulses = [], synapticMs = [], cfg = {}, durationMs = 320 }) {
  if (!Number.isInteger(index) || index < 0 || index >= 31500) throw new RangeError('Unknown G fiber.');
  const model = createNerveModel();
  const { xyzMm, peripheralMm } = sampleSites(model, index);
  // leadVoltage is per cathodic µA; simulateFiber also signs its first phase.
  // Evaluate each return-weighted field only once, even for long pulse trains.
  const leadFields = [];
  const events = pulses.map(({ timeMs, contact, amp }) => {
    if (!Number.isInteger(contact) || contact < 0 || contact > 15 || contacts?.length !== 16 || !contacts[contact].axis)
      throw new RangeError('Expected the 16 placed contacts with their cylinder axes.');
    leadFields[contact] ??= Float64Array.from(xyzMm, (xyz) => -leadVoltage(contacts, contact, cfg.mode, xyz));
    return { onsetUs: 1000 * timeMs, contactIndex: contact, amplitudeUA: amp };
  });
  const result = simulateFiber({
    model, events, leadFields, durationMs,
    terminalConductanceUs: synapse(synapticMs, durationMs),
    dtUs: 2, traceEveryUs: 20, spikeThresholdMv: 0,
    recordCompartments: [0, model.somaIndex, model.detectionIndex],
    phaseWidthUs: cfg.width, polarity: 'cathodic', gapUs: implant.ambient.pulseGap,
  });
  return {
    index, durationMs, xyzMm, peripheralMm, dtUs: result.dtUs,
    timesMs: result.timeMs, terminalMv: result.membraneMv[0],
    somaMv: result.membraneMv[1], voltageMv: result.membraneMv[2],
    proximalSpikeTimesMs: result.proximalSpikeTimesMs, spikeTimesMs: result.spikeTimesMs,
  };
}
