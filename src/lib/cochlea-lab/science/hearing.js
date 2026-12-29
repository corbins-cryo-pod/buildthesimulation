import { CochleaPlace as P } from './place.js';
import { PassiveWave } from './wave.js';

// Reduced evoked response of the human auditory periphery. All dynamics run at
// 32 kHz, including the mechanical nonlinearity and rectification. Display bins
// are formed only AFTER transduction. Each station covers 25 of 3,500 IHC sites.
const fs = 32000;
const dt = 1 / fs;
const stride = 8;
const bands = 140;

// The specified width is full width at half depth on a logarithmic axis.
// Flat central half surrounded by half-cosine skirts for gradual edge effects.
export function lesionWeight(hz, { lesionHz = 1000, lesionOctaves = 1 } = {}) {
  if (!(hz > 0 && lesionHz > 0 && lesionOctaves > 0)) return 0;
  const d = Math.abs(Math.log2(hz / lesionHz)) / lesionOctaves;
  if (d <= 0.25) return 1;
  if (d >= 0.75) return 0;
  return 0.5 + 0.5 * Math.cos(2 * Math.PI * (d - 0.25));
}

// Stable causal approximation to the *velocity* magnitudes in the Middle ear
// view, Koch et al. (2022), Table 2, https://doi.org/10.1038/s41598-022-21245-w
// Fit a high-pass, low-pass and three peaking sections by least squares in dB.
// The eight means at 125..6000 Hz are the constraints. Smooth interpolation,
// out-of-band behavior and filter phase are model assumptions.
function middleEar(samples, transmission, memory) {
  let cursor = 0;
  const wave = new Float64Array(samples.length);
  const gain = transmission * 10 ** (32.016865 / 20); // µm/s/Pa
  for (let i = 0; i < samples.length; i++) {
    if (!Number.isFinite(samples[i])) throw new RangeError('Sound pressure must be finite');
    wave[i] = gain * samples[i];
  }
  const warp = (f) => Math.tan((Math.PI * f) / fs);
  const hi = warp(214.682),
    lo = warp(2279.487);
  function section(b0, b1, b2, a0, a1, a2) {
    const saved = memory?.[cursor];
    let d1 = saved?.[0] ?? 0,
      d2 = saved?.[1] ?? 0;
    for (let i = 0; i < wave.length; i++) {
      const x = wave[i];
      const y = (b0 * x + d1) / a0;
      d1 = b1 * x - a1 * y + d2;
      d2 = b2 * x - a2 * y;
      wave[i] = y;
    }
    if (memory) memory[cursor++] = [d1, d2];
  }
  section(1, -1, 0, 1 + hi, hi - 1, 0);
  section(lo, lo, 0, 1 + lo, lo - 1, 0);
  function peak(hz, q, db) {
    const t = warp(hz),
      g = 10 ** (db / 40);
    const a = 1 + t * t,
      b = 2 * (t * t - 1);
    const p = (t / q) * g,
      z = t / q / g;
    section(a + p, b, a - p, a + z, b, a - z);
  }
  peak(1032.588, 0.534413, 10.52638);
  peak(244.487, 1.468812, -2.07908);
  peak(4406.56, 1.323377, 2.4716);
  return wave;
}

function bounded(value, min, max, label) {
  if (!Number.isFinite(value) || value < min || value > max) throw new RangeError('Invalid ' + label);
  return value;
}

/**
 * Mono 32 kHz sound pressure (Pa) → stapes → fluid → BM → IHC → ribbon.
 * Return signed peak stapes velocity (µm/s), stapes displacement (nm), and BM displacement (nm)
 * within each 0.25 ms bin, plus bin means of evoked MET opening (0..1),
 * depolarization (mV above rest), relative Ca (0..1) and expected release
 * rate per afferent (events/s). All spatial traces are frame-major.
 * These rates exclude spontaneous activity. They are inputs to the shared
 * nerve model, not measured responses or clinical threshold predictions.
 */
export function hearing(samples, cfg = {}, carry) {
  // Omit carry for an isolated evoked trial. A live stream owns its own
  // integrator state and must also advance the decay during silent blocks.
  if (!samples || !Number.isSafeInteger(samples.length) || samples.length % stride) {
    throw new RangeError('Expected complete 8-sample acoustic frames');
  }
  const transmission = bounded(cfg.middleEar ?? 1, 0, 1, 'middle-ear transmission');
  const ohc = bounded(cfg.ohc ?? 1, 0, 1, 'OHC function');
  const ihc = bounded(cfg.ihc ?? 1, 0, 1, 'IHC function');
  const damping = bounded(cfg.damping ?? 1, 0.5, 2, 'damping');
  const frames = samples.length / stride;
  const cf = Float32Array.from({ length: bands }, (_, j) => P.freq((j + 0.5) / bands));
  const stapes = new Float32Array(frames);
  const stapesDisplacement = new Float32Array(frames);
  const plane = () => new Float32Array(frames * bands);
  const bm = plane(),
    shearVelocity = plane(),
    bundle = plane(),
    receptor = plane(),
    calcium = plane(),
    release = plane();
  const result = { frames, bands, cf, stapes, stapesDisplacement, bm, shearVelocity, bundle, receptor, calcium, release };
  const drive = middleEar(samples, transmission, carry && (carry.filters ??= []));
  if (!carry && (!transmission || !drive.some(Boolean))) return result;

  // Cell-centered form of Elliott & Ni's two-chamber long-wave equations.
  // Geometry and SI parameters match wave.js. https://doi.org/10.1016/j.heares.2017.10.013
  // A p + F a = 2 rho dx dU/dt, driven at the oval window only.
  // A is the negative second difference. A[0,0]=1 at the driven base and
  // A[last,last]=3 gives zero pressure difference at the apical cell face.
  // Treat the footplate velocity U as the basal particle velocity.
  const { rho, m, h, L, Q } = PassiveWave.model;
  const dx = L / bands,
    F = (2 * rho * dx * dx) / h;
  const work = () => new Float64Array(bands);
  const k = work(),
    passive = work(),
    outer = work(),
    inner = work();
  const x = carry?.x ?? work(),
    v = carry?.v ?? work(),
    envelope = carry?.envelope ?? work();
  const inv = work(),
    load = work(),
    upper = work(),
    p = work();
  const voltage = carry?.voltage ?? work(),
    ca = carry?.ca ?? work(),
    pool = carry?.pool ?? work().fill(1);
  for (let j = 0; j < bands; j++) {
    const weight = lesionWeight(cf[j], cfg);
    outer[j] = 1 - (1 - ohc) * weight;
    inner[j] = 1 - (1 - ihc) * weight;
    // A local resonance slightly above characteristic frequency allows for
    // the basal shift of the traveling wave peak. Prewarp the midpoint rule
    // up to 12 kHz and continue monotonically beyond the representable band.
    const f = 1.08 * cf[j];
    const w = 2 * fs * Math.tan((Math.PI * Math.min(f, 12000)) / fs) * Math.max(1, f / 12000);
    k[j] = m * w * w;
    passive[j] = (m * w * damping) / Q;
  }

  // Parameters below are explicit illustrative reductions. Surviving OHC
  // feedback cancels up to 86% of local resistance at low velocity and
  // compresses at high levels. Positive damping keeps the partition stable.
  const levelRate = 1 - Math.exp(-dt / 0.0006);
  const voltageRate = 1 - Math.exp(-dt / 0.00022);
  const caRate = 1 - Math.exp(-dt / 0.0003);
  const half = dt / 2;
  let prev = carry?.prev ?? 0,
    excursion = carry?.excursion ?? 0;
  for (let i = 0; i < drive.length; i++) {
    const frame = Math.floor(i / stride),
      row = frame * bands;
    const input = drive[i];
    if (Math.abs(input) > Math.abs(stapes[frame])) stapes[frame] = input;
    // Integrate the full-rate velocity with the same quadrature as the BM.
    excursion += 1000 * half * (input + prev);
    if (Math.abs(excursion) > Math.abs(stapesDisplacement[frame])) stapesDisplacement[frame] = excursion;
    const forcing = (2 * rho * dx * 1e-6 * (input - prev)) / dt;
    prev = input;

    // At each midpoint p = load + (m + dt*r/2 + dt²*k/4) a.
    // Eliminate acceleration, solve the coupled pressure field by a Thomas
    // sweep and advance the oscillator states with its midpoint acceleration.
    let a = 0,
      b = 0;
    for (let j = 0; j < bands; j++) {
      const feedback = (0.86 * outer[j]) / (1 + envelope[j] / 450e-6 ** 2);
      const r = passive[j] * (1 - feedback);
      const c = r + half * k[j];
      const y = (inv[j] = 1 / (m + half * c));
      const z = (load[j] = k[j] * x[j] + c * v[j]);
      const diag = j === 0 ? 1 : j === bands - 1 ? 3 : 2;
      a = upper[j] = 1 / (diag + F * y - a);
      b = p[j] = a * (b + F * y * z + (j === 0 ? forcing : 0));
    }
    let next = 0;
    for (let j = bands - 1; j >= 0; j--) {
      next = p[j] + upper[j] * next;
      const dv = dt * inv[j] * (next - load[j]);
      const vm = v[j] + 0.5 * dv;
      v[j] += dv;
      x[j] += dt * vm;
      envelope[j] += levelRate * (vm * vm - envelope[j]);
      const idx = row + j;
      const nm = x[j] * 1e9;
      if (Math.abs(nm) > Math.abs(bm[idx])) bm[idx] = nm;

      // Positive velocity approximates excitatory shear. Mean evoked MET
      // opening drives the IHC RC response and voltage-gated calcium entry.
      // One replenishing, depleting pool per ribbon produces adaptation.
      // Mechanisms reviewed in https://pmc.ncbi.nlm.nih.gov/articles/PMC5658794/
      // and https://pmc.ncbi.nlm.nih.gov/articles/PMC9625898/ . Kinetic constants,
      // gains, pool size and local lesion shape are hypotheses for this model.
      // Preserve the signed mean of the gate input for the 3D bundle, in µm/s.
      shearVelocity[idx] += (vm * 1e6) / stride;
      const shear = Math.max(0, vm);
      const met = (inner[j] * shear) / (shear + 45e-6);
      voltage[j] += voltageRate * (32 * met - voltage[j]);
      const u = voltage[j] ** 2;
      ca[j] += caRate * (u / (u + 8 ** 2) - ca[j]);
      const rate = 560 * ca[j] ** 2 * pool[j];
      pool[j] += dt * ((1 - pool[j]) / 0.045 - rate / 7);
      bundle[idx] += met / stride;
      receptor[idx] += voltage[j] / stride;
      calcium[idx] += ca[j] / stride;
      release[idx] += rate / stride;
    }
  }
  if (carry) Object.assign(carry, { x, v, envelope, voltage, ca, pool, prev, excursion });
  return result;
}
