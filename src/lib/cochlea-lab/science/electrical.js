import { assertPulseSchedule, makeLogBands, runProcessor } from '../../cochlear/processor.js';
import { CurvedArray, arrayOptions } from './array.js';
import { NineFibers } from './fibers.js';
import { implant } from './implant.js';
import { frame } from './section-frame.js';

// All coordinates are in the lab's mm frame. G00001 is row 0 and contact 0 is basal.
// The signal processor is generic. The passive field and membrane response are reduced
// models with illustrative parameters, unsuitable for clinical fitting or safety estimates.
// Strategy: https://pmc.ncbi.nlm.nih.gov/articles/PMC2782849/ (Zeng et al., Fig. 7)
// Local returns: https://pmc.ncbi.nlm.nih.gov/articles/PMC2923246/ (Goldwyn et al.)
const RATE = 32000;
const CHANNELS = 16;
const FIBERS = 31500;
const SEGMENTS = 20;
const NODES = SEGMENTS + 1;
const { sigma1, pulseGap } = implant.ambient;
const { D, tau } = implant.cable;
const BANDS = makeLogBands(CHANNELS, 200, 8000);
const SCALE_MV = 2; // Fixed display/drive reference, not a measured spike threshold.
const defaults = {
  length: 22,
  offset: 0,
  mode: 'mono',
  amp: 180,
  width: 40,
  rate: 400,
  contact: 13,
  strategy: 'processor',
};

function validate(samples, c) {
  if (!(samples instanceof Float32Array) || !samples.length || samples.length > RATE * 60)
    throw new RangeError('Supply a mono pressure waveform sampled at 32 kHz for up to 60 seconds.');
  if (!['mono', 'partial', 'tripolar'].includes(c.mode)) throw new RangeError('Unknown return mode');
  if (!['processor', 'single'].includes(c.strategy)) throw new RangeError('Unknown implant strategy');
  if (c.arrayId && c.arrayId !== 'reference' && c.strategy !== 'single')
    throw RangeError('Array profiles require direct stimulation');
  if (!Number.isInteger(c.contact) || c.contact < 0 || c.contact >= arrayOptions(c.arrayId).channels)
    throw new RangeError('Unknown implant contact');
  if (![-0.35, 0, 0.35].includes(c.offset)) throw new RangeError('Unknown carrier offset');
  for (const [key, lo, hi] of [
    ['length', ...(c.arrayId && c.arrayId !== 'reference' ? [18.4, 28] : [19.5, 25.5])],
    ['amp', 0, 400],
    ['width', 25, 75],
    ['rate', 100, 600],
  ])
    if (!Number.isFinite(c[key]) || c[key] < lo || c[key] > hi)
      throw new RangeError('Invalid implant ' + key);
}

// One event denotes BOTH phases: −amp for width µs, 8 µs at zero, +amp
// for width µs, then at least 2 µs before the next event. No partial tail pulses.
function schedule(samples, c) {
  if (c.amp === 0) return [];
  if (c.strategy === 'single') {
    const pulses = [];
    const endUs = (samples.length * 1e6) / RATE;
    for (let i = 0; (i * 1e6) / c.rate + 2 * c.width + pulseGap <= endUs; i++)
      pulses.push({ timeMs: (i * 1000) / c.rate, contact: c.contact, amp: c.amp });
    return pulses;
  }
  // The existing processor rectifies and converts sine mean-absolute level to peak.
  // Its input is in Pa here: map 30–80 dB SPL sine levels to [0, amp] with no AGC.
  // Select up to eight bands per frame. Even the longest pair at the highest
  // frame rate fits one 1/8-frame slot. Every band is eligible on every frame.
  const peakReferenceDb = 20 * Math.log10(Math.SQRT2 * 20e-6);
  const result = runProcessor(samples, RATE, {
    channelCount: CHANNELS,
    lowHz: BANDS.at(-1).lowHz,
    highHz: BANDS[0].highHz,
    strategy: 'nofm',
    maxima: 8,
    envelopeCutoffHz: Math.min(150, 0.4 * c.rate),
    inputMinDbfs: peakReferenceDb + 30,
    inputMaxDbfs: peakReferenceDb + 80,
    minCurrentUA: 0,
    maxCurrentUA: c.amp,
    gamma: 0.7,
    frameRateHz: c.rate,
    phaseWidthUs: c.width,
    gapUs: pulseGap,
    guardUs: 2,
    polarity: 'cathodic',
  });
  assertPulseSchedule(result);
  return result.events.map((e) => ({
    timeMs: e.onsetUs / 1000,
    contact: e.contactIndex,
    amp: Math.min(c.amp, e.amplitudeUA),
  }));
}

// Resample the exact cubic control paths used by NineFibers in approximate arc
// length. One immutable worker-local bank lets geometry changes reuse the axons.
let geometry;
function cables() {
  if (geometry) return geometry;
  const xyz = new Float32Array(FIBERS * NODES * 3);
  const axial = new Float64Array(FIBERS);
  const n = SEGMENTS * 4;
  const path = new Float64Array(3 * (n + 1)),
    arc = new Float64Array(n + 1);
  for (let i = 0; i < FIBERS; i++) {
    const [a, b, c, d] = NineFibers.control(i);
    for (let j = 0; j <= n; j++) {
      const t = j / n,
        s = 1 - t;
      const aa = s * s * s,
        bb = 3 * s * s * t,
        cc = 3 * s * t * t,
        dd = t * t * t;
      let ds2 = 0;
      for (let k = 0; k < 3; k++) {
        const u = 3 * j + k;
        path[u] = a[k] * aa + b[k] * bb + c[k] * cc + d[k] * dd;
        if (j) ds2 += (path[u] - path[u - 3]) ** 2;
      }
      if (j) arc[j] = arc[j - 1] + Math.sqrt(ds2);
    }
    const dx = arc[n] / SEGMENTS;
    axial[i] = D / (dx * dx);
    let t = 1;
    for (let j = 0; j < NODES; j++) {
      const x = dx * j;
      while (t < n && arc[t] < x) t++;
      const w = (x - arc[t - 1]) / (arc[t] - arc[t - 1]);
      for (let k = 0; k < 3; k++) {
        const u = t * 3 + k;
        xyz[(i * NODES + j) * 3 + k] = path[u - 3] + w * (path[u] - path[u - 3]);
      }
    }
  }
  return (geometry = { xyz, axial });
}

// Static extracellular voltage in mV per cathodic µA in a homogeneous
// infinite volume conductor. Uniform cylindrical contact, length 0.4 mm.
// Near field: four Gauss–Legendre nodes axially, eight symmetric azimuthal
// samples. Far field: retain the monopole and second moment of that surface.
const gauss = [-0.86113631159, -0.33998104358, 0.33998104358, 0.86113631159];
const weights = [0.34785484514, 0.65214515486, 0.65214515486, 0.34785484514];
const cosines = Array.from({ length: 4 }, (_, i) => Math.cos((Math.PI * (i + 0.5)) / 4));
const coefficient = -1 / (4 * Math.PI * sigma1);
function bandAverage(r2, z, radius) {
  // Smoothly blend the near and far approximations over 0.7–0.9 mm.
  // A discontinuity in Ve would produce spurious second differences in the cable.
  let far = 0;
  if (r2 > 0.49) {
    const second = 0.04 / 3 - (radius * radius) / 2;
    far = (1 + (second * ((3 * z * z) / r2 - 1)) / (2 * r2)) / Math.sqrt(r2);
    if (r2 >= 0.81) return far;
  }
  const radial2 = Math.max(0, r2 - z * z);
  const cross = 2 * radius * Math.sqrt(radial2);
  let sum = 0;
  for (let j = 0; j < 4; j++) {
    const d2 = (z - 0.2 * gauss[j]) ** 2 + radial2 + radius * radius;
    for (let k = 0; k < 4; k++) sum += weights[j] / Math.sqrt(d2 - cross * cosines[k]);
  }
  const near = sum / 8;
  if (r2 <= 0.49) return near;
  const u = (r2 - 0.49) / 0.32;
  return near + (far - near) * u * u * (3 - 2 * u);
}

function potential(contact, px, py, pz) {
  const { q, axis: a, bandRadius } = contact;
  const x = px - q[0],
    y = py - q[1],
    z = pz - q[2];
  return coefficient * bandAverage(x * x + y * y + z * z, x * a[0] + y * a[1] + z * a[2], bandRadius);
}

// mV per cathodic µA at an arbitrary xyz (mm) for the active nerve probe.
export function leadVoltage(contacts, contact, mode, xyz) {
  const voltage = (k) => potential(contacts[k], xyz[0], xyz[1], xyz[2]);
  const center = voltage(contact);
  if (mode === 'mono') return center;
  if (mode !== 'partial' && mode !== 'tripolar') throw new RangeError('Unknown return mode');
  const left = contact === 0 ? 1 : contact - 1;
  const right = contact === contacts.length - 1 ? contact - 1 : contact + 1;
  return center - (mode === 'partial' ? 0.25 : 0.5) * (voltage(left) + voltage(right));
}

// Two TR-BDF2 steps with a shared Thomas factorization for all four stages.
// dV/dt = D Δ(V + Ve) - V/τ, sealed ends, initially at rest. Only the
// end-of-cathodic-phase drive enters the spike model. The return phase
// balances charge in the schedule but is not a second depolarizing event.
// No per-fiber threshold calibration or independent per-contact rescaling.
const gamma = 2 - Math.SQRT2;
const firstWeight = 1 / (gamma * (2 - gamma));
function solve(values, start, inv, alpha) {
  values[start] *= inv[0];
  for (let j = 1; j < NODES; j++) {
    const p = start + j;
    values[p] = (values[p] + (j === SEGMENTS ? 2 : 1) * alpha * values[p - 1]) * inv[j];
  }
  for (let j = SEGMENTS - 1; j >= 0; j--)
    values[start + j] += (j === 0 ? 2 : 1) * alpha * inv[j] * values[start + j + 1];
}

export function placedContacts({ length = defaults.length, offset = defaults.offset, arrayId } = {}) {
  const layout = CurvedArray.build(frame, { length, offset, arrayId });
  const bands = layout.contacts.length === CHANNELS ? BANDS : makeLogBands(layout.contacts.length, 200, 8000);
  return layout.contacts.map((contact, j) => {
    const { mm } = contact;
    const a = layout.coords(mm - 0.002),
      b = layout.coords(mm + 0.002);
    const v = b.map((x, k) => x - a[k]),
      norm = Math.hypot(...v);
    return { ...contact, ...bands[j], axis: v.map((x) => x / norm) };
  });
}

function transfer(c, selected = null) {
  const { xyz, axial } = cables();
  const contacts = placedContacts(c),
    count = contacts.length;
  // Direct stimulation requires only the active contact and its immediate
  // returns. The processor and the independent trials keep the full bank.
  const first = selected ?? 0,
    end = selected === null ? count : selected + 1;
  const lo = Math.max(0, first - 1),
    hi = Math.min(count, end + 1);
  const size = (end - first) * FIBERS;
  const bank = {
    mono: new Float32Array(size),
    partial: new Float32Array(size),
    tripolar: new Float32Array(size),
  };
  const ve = new Float64Array(NODES),
    inv = ve.slice(),
    source = ve.slice(),
    midpoint = ve.slice();
  const response = new Float64Array(count * NODES);
  const h = (c.width * gamma) / 4;
  for (let i = 0; i < FIBERS; i++) {
    const alpha = h * axial[i],
      diag = 1 + h / tau + 2 * alpha;
    inv[0] = 1 / diag;
    for (let j = 1; j < NODES; j++)
      inv[j] = 1 / (diag - (j === 1 || j === SEGMENTS ? 2 : 1) * alpha * alpha * inv[j - 1]);
    for (let k = lo; k < hi; k++) {
      const contact = contacts[k];
      for (let j = 0; j < NODES; j++) {
        const p = (i * NODES + j) * 3;
        ve[j] = potential(contact, xyz[p], xyz[p + 1], xyz[p + 2]);
      }
      const start = k * NODES;
      for (let j = 0; j < NODES; j++) {
        source[j] = alpha * (ve[j === 0 ? 1 : j - 1] + ve[j === SEGMENTS ? j - 1 : j + 1] - 2 * ve[j]);
        response[start + j] = 2 * source[j];
      }
      solve(response, start, inv, alpha);
      for (let j = 0; j < NODES; j++) response[start + j] = firstWeight * response[start + j] + source[j];
      solve(response, start, inv, alpha);
      // For the second trapezoidal stage, (I+hA)⁻¹(I−hA) = 2(I+hA)⁻¹ − I.
      for (let j = 0; j < NODES; j++) {
        midpoint[j] = response[start + j];
        response[start + j] = 2 * (source[j] + midpoint[j]);
      }
      solve(response, start, inv, alpha);
      for (let j = 0; j < NODES; j++) {
        response[start + j] =
          source[j] + firstWeight * response[start + j] - (2 * firstWeight - 1) * midpoint[j];
      }
      solve(response, start, inv, alpha);
    }
    // Superpose signed responses at each node BEFORE taking the positive
    // maximum. The end bands use the single available adjacent return.
    for (let k = first; k < end; k++) {
      const middle = k * NODES;
      const left = (k === 0 ? 1 : k - 1) * NODES,
        right = (k === count - 1 ? k - 1 : k + 1) * NODES;
      let mono = 0,
        partial = 0,
        tripolar = 0;
      for (let j = 0; j < NODES; j++) {
        const signal = response[middle + j],
          local = (response[left + j] + response[right + j]) / 2;
        mono = Math.max(mono, signal);
        partial = Math.max(partial, signal - 0.5 * local);
        tripolar = Math.max(tripolar, signal - local);
      }
      const idx = (k - first) * FIBERS + i;
      bank.mono[idx] = mono / SCALE_MV;
      bank.partial[idx] = partial / SCALE_MV;
      bank.tripolar[idx] = tripolar / SCALE_MV;
    }
  }
  return { contacts, bank };
}

let last;
export function electrical(samples, cfg = {}) {
  const c = { ...defaults, ...cfg };
  if (c.arrayId && c.arrayId !== 'reference') Object.assign(c, arrayOptions(c.arrayId));
  validate(samples, c);
  const pulses = schedule(samples, c);
  const key = [c.arrayId || 'reference', c.length, c.offset, c.width].join('/');
  if (!last || last.key !== key) last = { key, ...transfer(c) };
  // A transferable copy avoids detaching the worker's cached transfer matrix.
  return { contacts: structuredClone(last.contacts), pulses, drive: last.bank[c.mode].slice() };
}

// Preserve the active channel across changes of current, return and sound.
let direct;
export function liveField(samples, cfg) {
  const c = { ...defaults, ...cfg, ...arrayOptions(cfg.arrayId), strategy: 'single' };
  validate(samples, c);
  const key = [c.arrayId, c.width, c.contact].join('/');
  if (!direct || direct.key !== key) direct = { key, bank: transfer(c, c.contact).bank };
  return { drive: direct.bank[c.mode].slice(), column: 0 };
}
