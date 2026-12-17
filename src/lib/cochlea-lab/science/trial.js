import { hearing } from './hearing.js';
import { electrical } from './electrical.js';
import { CochleaPlace as P } from './place.js';

export const DURATION = 320,
  FIBERS = 31500,
  SAMPLE_RATE = 32000;
export const conditions = ['healthy', 'residual', 'implant', 'combined'];
export const defaults = Object.freeze({
  signal: 'tone',
  hz: 1000,
  spl: 65,
  middleEar: 1,
  damping: 1,
  lesionHz: 1000,
  lesionOctaves: 1.5,
  ihc: 0.3,
  ohc: 0.35,
  nerve: 1,
  muted: Object.freeze([]),
  strategy: 'processor',
  contact: 13,
  length: 22,
  offset: 0,
  amp: 220,
  width: 40,
  rate: 400,
  mode: 'mono',
  seed: 8713,
});
export const fiberName = (i) => 'G' + String(i + 1).padStart(5, '0');
export const cellName = (i) => 'I' + String(Math.floor(i / 9) + 1).padStart(4, '0');
export const placeOf = (i) => (Math.floor(i / 9) + 0.5) / 3500;
export const fiberAt = (hz) => Math.min(3499, Math.floor(P.place(hz) * 3500)) * 9 + 4;
export const spikeMs = (encoded) => (encoded >>> 1) / 1000;
export const bandOf = (i, a) => Math.floor(placeOf(i) * a.bands);

function validate(c) {
  for (const [k, min, max] of [
    ['hz', 100, 8000],
    ['spl', 20, 90],
    ['lesionHz', 100, 8000],
    ['lesionOctaves', 0.25, 8],
    ['nerve', 0, 1],
    ['seed', 0, 2147483647],
  ])
    if (!Number.isFinite(c[k]) || c[k] < min || c[k] > max) throw new RangeError('Invalid ' + k);
  if (!Number.isInteger(c.seed)) throw new RangeError('Expected integer seed');
  if (!Array.isArray(c.muted) || c.muted.some((v) => !Number.isInteger(v) || v < 0 || v >= 3500))
    throw new RangeError('Invalid inner hair cell');
  if (!['tone', 'modulated', 'chord', 'sweep', 'silence', 'file'].includes(c.signal))
    throw new RangeError('Unknown signal');
}

// The same pressure samples drive both the bio-mechanical and microphone inputs.
// SPL is the specified RMS over this finite window, never a loudspeaker calibration.
export function pressure(cfg, clip) {
  const n = (SAMPLE_RATE * DURATION) / 1000;
  const samples = new Float32Array(n);
  if (cfg.signal === 'silence') return samples;
  if (cfg.signal === 'file' && !clip?.length) throw Error('Open an audio file first.');
  let energy = 0;
  for (let i = 0; i < n; i++) {
    const t = i / SAMPLE_RATE,
      phi = 2 * Math.PI * cfg.hz * t;
    let a = Math.sin(phi);
    if (cfg.signal === 'modulated') a *= 0.55 - 0.45 * Math.cos(2 * Math.PI * 18 * t);
    if (cfg.signal === 'chord') a += Math.sin(phi * 0.75) + Math.sin(phi * 1.25);
    if (cfg.signal === 'sweep') {
      const k = Math.log(250 / 4000) / (DURATION / 1000);
      a = Math.sin((2 * Math.PI * 4000 * Math.expm1(k * t)) / k);
    }
    if (cfg.signal === 'file') a = clip[i] ?? 0;
    const ramp = Math.sin(Math.PI * 0.5 * Math.min(1, i / 160, (n - i - 1) / 160));
    samples[i] = a * ramp * ramp;
    energy += samples[i] ** 2;
  }
  if (!Number.isFinite(energy)) throw Error('Invalid audio data.');
  if (!energy) return samples;
  const scale = (20e-6 * 10 ** (cfg.spl / 20)) / Math.sqrt(energy / n);
  for (let i = 0; i < n; i++) samples[i] *= scale;
  return samples;
}

// Counter-based deviates give each afferent the same draw at the same instant in
// both acoustic conditions, even if another input changed the refractory history.
function random(key) {
  let x = Math.imul(key ^ (key >>> 16), 0x7feb352d);
  x = Math.imul(x ^ (x >>> 15), 0x846ca68b);
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296;
}
const idSeed = (index, seed) => Math.imul(index + 1, 0x9e3779b1) ^ seed;
// Mix the seed before adding the bin counter so consecutive trials do not
// replay one another shifted by one bin. Preserve the original default stream.
const releaseSeed = (index, seed) =>
  idSeed(index, defaults.seed ^ (random(seed ^ defaults.seed) * 4294967296));
const prob = (rate) => -Math.expm1(-rate / 4000);
export const intact = (condition) => condition === 'healthy';
export const usesSound = (condition) => condition !== 'implant';
export const usesCurrent = (condition) => condition === 'implant' || condition === 'combined';

// Regenerate presynaptic arrivals for the 65-compartment audit without resampling.
export function synapses(result, index, condition) {
  const { cfg } = result;
  if (!usesSound(condition) || (!intact(condition) && cfg.muted.includes(Math.floor(index / 9)))) return [];
  const a = intact(condition) ? result.reference : result.acoustic;
  const b = bandOf(index, a),
    seed = releaseSeed(index, cfg.seed);
  const events = [];
  for (let j = 0; j < a.frames; j++) {
    if (random(seed + j) < prob(a.release[j * a.bands + b])) events.push(0.25 * j + 0.125);
  }
  return events;
}

// Packed CSR by G ID. Time in microseconds in the high bits, trigger (0 ribbon,
// 1 pulse) in bit 0. Heat counts are derived from the same spikes, never rescaled.
function recorder() {
  const offsets = new Uint32Array(FIBERS + 1),
    heat = new Uint16Array(100 * 160);
  let spikes = new Uint32Array(65536),
    total = 0,
    recruited = 0;
  function emit(index, us, trigger) {
    if (total === spikes.length) {
      const next = new Uint32Array(2 * total);
      next.set(spikes);
      spikes = next;
    }
    spikes[total++] = (us << 1) | trigger;
    heat[Math.floor(index / 315) * 160 + Math.floor(us / 2000)]++;
  }
  function close(i) {
    if (total !== offsets[i]) recruited++;
    offsets[i + 1] = total;
  }
  return { emit, close, done: () => ({ offsets, heat, total, recruited, spikes: spikes.slice(0, total) }) };
}

// A reduced event neuron. Both kinds of drive act on ONE leaky state and ONE
// reset/recovery clock in combined mode. Coupling principle: Kipping & Nogueira
// https://doi.org/10.1007/s10162-022-00870-2 . Absolute and relative refractory
// times adapted from feline data https://pubmed.ncbi.nlm.nih.gov/11669395/ .
// The integration constant, threshold scatter and EPSP are illustrative.
// We predict evoked events at the initiation site, not measured conduction times.
const decay = Float64Array.from({ length: 1401 }, (_, i) => Math.exp(-i / 120));
const recovery = Float64Array.from({ length: 5401 }, (_, i) => -Math.expm1(-(i - 330) / 410));
export class Neuron {
  constructor(record) {
    this.record = record;
    this.reset();
  }
  reset() {
    this.last = this.at = -1e9;
    this.v = 0.0;
  }
  input(index, us, drive, type) {
    const elapsed = us - this.last;
    if (elapsed < 330) return;
    const dt = us - this.at;
    const v = dt > 1400 ? drive : this.v * decay[dt] + drive;
    this.at = us;
    if (v * (elapsed > 5400 ? 1 : recovery[elapsed]) >= 1) {
      this.record.emit(index, us, type);
      this.v = 0;
      this.last = us;
    } else this.v = v;
  }
}

export function population(cfg, reference, acoustic, field) {
  const { frames, bands } = reference;
  const alive = new Uint8Array(FIBERS),
    muted = new Uint8Array(3500);
  for (const i of cfg.muted) muted[i] = 1;
  const logs = conditions.map(() => recorder());
  const units = logs.map((log) => new Neuron(log)),
    [healthy, residual, implant, combined] = units;
  const normal = new Float64Array(frames),
    injured = normal.slice();
  const when = Int32Array.from(field.pulses, (p) => Math.round(p.timeMs * 1000 + cfg.width));
  const offsets = Int32Array.from(field.pulses, (p) => p.contact * FIBERS);
  const current = Float64Array.from(field.pulses, (p) => p.amp);
  const peak = new Float64Array(16);
  let spacing = Infinity;
  for (let j = 0; j < when.length; j++) {
    const k = field.pulses[j].contact;
    peak[k] = Math.max(peak[k], current[j]);
    if (j) spacing = Math.min(spacing, when[j] - when[j - 1]);
  }
  const noSpikeLimit = -Math.expm1(-spacing / 120);
  const arrivals = new Int32Array(frames);
  let band = -1;
  for (let i = 0; i < FIBERS; i++) {
    const b = bandOf(i, reference);
    if (b !== band) {
      band = b;
      for (let j = 0; j < frames; j++) {
        normal[j] = prob(reference.release[j * bands + b]);
        injured[j] = prob(acoustic.release[j * bands + b]);
      }
    }
    const seed = releaseSeed(i, cfg.seed);
    // Stable anatomy with nested survival masks even when a new trial seed is drawn.
    const living = (alive[i] = +(random(idSeed(i, 0x17645a)) < cfg.nerve));
    const connected = living && !muted[Math.floor(i / 9)];
    const threshold = 0.85 + 0.3 * random(idSeed(i, 0x34531b));
    const epsp = 1.24 / threshold;
    for (const u of units) u.reset();
    let count = 0;
    for (let j = 0; j < frames; j++) {
      const draw = random(seed + j);
      if (draw < normal[j]) healthy.input(i, 250 * j + 125, epsp, 0);
      if (connected && draw < injured[j]) {
        const us = 250 * j + 125;
        arrivals[count++] = us;
        residual.input(i, us, epsp, 0);
      }
    }
    // Geometric series upper bound for a train of maximum-strength kicks at
    // minimum spacing. Only skip fibers with no synaptic arrivals in this trial.
    let p = 0;
    if (!count && living) {
      let max = 0;
      for (let k = 0; k < 16; k++) max = Math.max(max, field.drive[k * FIBERS + i] * peak[k]);
      if (max < threshold * noSpikeLimit) p = when.length;
    }
    for (let j = 0; j <= count; j++) {
      const us = j === count ? DURATION * 1000 : arrivals[j];
      // Resolve each pulse on its own clock, including multiple within a release bin.
      while (living && p < when.length && when[p] <= us) {
        const drive = (field.drive[offsets[p] + i] * current[p]) / threshold;
        if (drive > 0) {
          implant.input(i, when[p], drive, 1);
          combined.input(i, when[p], drive, 1);
        }
        p++;
      }
      if (j < count) combined.input(i, us, epsp, 0);
    }
    for (const log of logs) log.close(i);
  }
  return { alive, responses: Object.fromEntries(conditions.map((key, i) => [key, logs[i].done()])) };
}

export function runTrial(settings = {}, clip, report = () => {}) {
  const cfg = { ...defaults, ...settings };
  validate(cfg);
  const samples = pressure(cfg, clip);
  report('Solving middle ear, membrane and hair cells');
  const reference = hearing(samples, { middleEar: 1, damping: 1, ohc: 1, ihc: 1 });
  const acoustic =
    cfg.middleEar === 1 && cfg.damping === 1 && cfg.ohc === 1 && cfg.ihc === 1
      ? reference
      : hearing(samples, cfg);
  report('Calculating fields along 31,500 fibers');
  const field = electrical(samples, cfg);
  report('Integrating acoustic and electrical events');
  const output = population(cfg, reference, acoustic, field);
  return { cfg, durationMs: DURATION, samples, reference, acoustic, ...field, ...output };
}
