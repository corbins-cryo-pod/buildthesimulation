import { arrayOptions } from '../science/array.js';
import { events } from '../../sensory/stream.js';
import { CochleaPlace as P } from '../science/place.js';
import { liveField } from '../science/electrical.js';
import { hearing, lesionWeight } from '../science/hearing.js';
import {
  Neuron,
  FIBERS,
  defaults,
  conditions,
  usesSound,
  usesCurrent,
  fiberName,
  cellName,
} from '../science/trial.js';

export const initial = Object.freeze({
  ...defaults,
  condition: 'healthy',
  signal: 'sweep',
  hz: 1000,
  spl: 57,
  rate: 200,
  strategy: 'single',
  baseline: true,
  train: true,
});
export const sources = ['sweep', 'tone', 'modulated', 'chord', 'noise', 'click', 'silence', 'file'];
export const tags = ['spontaneous', 'acoustic', 'electric'];
export const band = (id) => Math.floor(id / 225);
export const frequency = (id) => P.freq((Math.floor(id / 9) + 0.5) / 3500);
export const groupNames = ['High', 'Medium', 'Low'];
const { sin, PI } = Math,
  fs = 32000,
  step = 250;

// Hypothesized rate groups, not a human audiogram. Positions within each
// group of nine are permuted, so fiber rank cannot imply a fixed SR class.
// Animal reference for the two principal modes: PMID 30135035.
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
const uniform = (n) => (mix(n) + 0.5) / 4294967296;
export function traits(i) {
  const k = (i + (mix(Math.floor(i / 9) + 50) % 9)) % 9,
    group = k < 5 ? 0 : k < 7 ? 1 : 2;
  const u = uniform(i + 151);
  return {
    group,
    restingHz: [42 + 36 * u, 2 + 14 * u, 0.1 + 0.38 * u][group],
    sensitivity: [1, 0.83, 0.64][group],
    threshold: 0.85 + 0.3 * (mix(Math.imul(i + 1, 0x9e3779b1) ^ 0x34531b) / 4294967296),
  };
}
export function populationCSV(history, alive, windowMs) {
  const { start, end, total, byTag } = history.counts(history.cursor - windowMs * 1000);
  const duration = (end - start) * 1e-6;
  const groups = tags.map((_, i) => byTag.get(i));
  const rows = [
    'start_us,end_us,fiber,inner_hair_cell,characteristic_Hz,alive,resting_class,spontaneous,acoustic,electric,total,spikes_per_s',
  ];
  for (let i = 0; i < FIBERS; i++) {
    const rate = duration > 0 ? (total[i] / duration).toFixed(3) : '';
    rows.push(
      [
        start,
        end,
        fiberName(i),
        cellName(i),
        frequency(i).toFixed(3),
        alive[i],
        groupNames[traits(i).group],
        ...groups.map((v) => v?.[i] ?? 0),
        total[i],
        rate,
      ].join(','),
    );
  }
  return rows.join('\n') + '\n';
}
export function stimulus(c, t) {
  // t is in seconds. Repeated up/down logarithmic sweep with continuous phase.
  const w = 2 * PI * c.hz * t;
  if (c.signal === 'tone') return sin(w);
  if (c.signal === 'chord') return (sin(0.75 * w) + sin(w) + sin(1.25 * w)) / Math.sqrt(3);
  if (c.signal === 'modulated') return (sin(w) * (0.8 + 0.7 * sin(2 * PI * 14 * t))) / Math.sqrt(0.885);
  if (c.signal === 'click') return Math.round(t * fs) % 3200 < 3 ? Math.sqrt(3200 / 6) : 0;
  if (c.signal === 'noise') return Math.sqrt(6) * (uniform(Math.round(t * fs) + c.seed) - 0.5);
  if (c.signal === 'sweep') {
    const T = 0.8,
      k = Math.log(6400 / 160) / T,
      period = Math.floor(t / (2 * T)),
      a = t - 2 * T * period;
    const span = (6400 - 160) / k;
    const cycles = a < T ? (-6400 * Math.expm1(-a * k)) / k : span + (160 * Math.expm1((a - T) * k)) / k;
    return sin(2 * PI * (cycles + 2 * span * period));
  }
  return 0;
}
export function sweepHz(us) {
  const a = (us / 8e5) % 2;
  return 160 * 40 ** Math.abs(1 - a);
}
export function makeStream(options = {}, clip, fieldFactory = liveField) {
  const cfg = { ...initial, ...options };
  if (
    !conditions.includes(cfg.condition) ||
    !sources.includes(cfg.signal) ||
    (cfg.signal === 'file' && (!clip?.length || !clip.every(Number.isFinite)))
  )
    throw RangeError('Invalid live input');
  for (const [key, lo, hi] of [
    ['spl', 20, 90],
    ['hz', 100, 8000],
    ['nerve', 0, 1],
    ['rate', 100, 600],
    ['contact', 0, arrayOptions(cfg.arrayId).channels - 1],
    ['amp', 0, 400],
    ['width', 25, 75],
    ['lesionHz', 100, 8000],
    ['lesionOctaves', 0.25, 8],
    ['seed', 0, 2147483647],
  ])
    if (!Number.isFinite(cfg[key]) || cfg[key] < lo || cfg[key] > hi) throw RangeError('Invalid ' + key);
  if (!Array.isArray(cfg.muted) || cfg.muted.some((i) => !Number.isInteger(i) || i < 0 || i >= 3500))
    throw RangeError('Invalid inner cell');
  if (!Number.isInteger(cfg.contact) || !Number.isInteger(cfg.seed) || !Number.isInteger(cfg.width))
    throw RangeError('Expected integer contact and seed');
  const ear = cfg.condition === 'healthy' ? { ohc: 1, ihc: 1, middleEar: 1, damping: 1 } : cfg;
  const current = usesCurrent(cfg.condition);
  const acoustic = usesSound(cfg.condition);
  const muted = new Set(cfg.condition === 'healthy' ? [] : cfg.muted);
  // Use the trial's 21-node cable transfer. Only the chosen contact's
  // column is retained in this stream. Build the bank outside the paint loop.
  const field = current ? fieldFactory(new Float32Array(32), { ...cfg, strategy: 'single' }) : null;
  const col = field?.column ?? cfg.contact * FIBERS;
  const carry = {},
    units = [],
    alive = new Uint8Array(FIBERS);
  const background = new Float32Array(FIBERS),
    gain = new Float32Array(FIBERS);
  const epsp = new Float32Array(FIBERS),
    electric = new Float64Array(FIBERS);
  const remaining = new Float64Array(FIBERS),
    rng = new Uint32Array(FIBERS);
  function draw(i) {
    return (mix((rng[i] += 0x9e3779b9)) + 0.5) / 4294967296;
  }
  let out;
  const sink = {
    emit(i, time, type) {
      out.emit(i, time, type);
    },
  };
  for (let i = 0; i < FIBERS; i++) {
    const tr = traits(i);
    units.push(new Neuron(sink));
    rng[i] = mix(i ^ mix(cfg.seed));
    remaining[i] = -Math.log(draw(i));
    // Same survival mask used by the independent shared trial.
    alive[i] = +(
      cfg.condition === 'healthy' || mix(Math.imul(i + 1, 0x9e3779b1) ^ 0x17645a) / 4294967296 < cfg.nerve
    );
    if (!alive[i]) continue;
    epsp[i] = 1.24 / tr.threshold;
    if (field) electric[i] = (field.drive[col + i] * cfg.amp) / tr.threshold;
    if (!acoustic || muted.has(Math.floor(i / 9))) continue;
    const intact = 1 - (1 - ear.ihc) * lesionWeight(frequency(i), ear);
    background[i] = cfg.baseline ? tr.restingHz * intact : 0;
    gain[i] = tr.sensitivity;
  }
  let sampleIndex = 0,
    pulseNumber = 0,
    once = false,
    lastPulse = -Infinity;
  const level = 20e-6 * 10 ** (cfg.spl / 20) * Math.SQRT2;
  const interval = 1e6 / cfg.rate;
  // Integrated hazard per afferent, evaluated at the same 250 µs resolution
  // as the existing release bins. The first threshold crossing produces one
  // synaptic arrival per occupied bin. Its trigger is a competing-risk draw.
  // Each band has one time integral. Binary search in that integral skips
  // empty bins, preserving each fiber's own clock and random sequence.
  const integral = new Float64Array(140);
  let links = new Int32Array(65536),
    encoded = new Uint32Array(65536);
  function schedule(a, start) {
    const head = new Int32Array(a.frames).fill(-1);
    const prefix = new Float64Array(a.frames);
    let length = 0;
    const startSeconds = start * 1e-6;
    for (let b = 0; b < 140; b++) {
      let acc = integral[b];
      for (let j = 0; j < a.frames; j++) prefix[j] = acc += a.release[j * 140 + b] * 0.00025;
      integral[b] = acc;
      const endSeconds = startSeconds + a.frames * 0.00025;
      // Reverse insertion keeps the event order stable at equal times.
      for (let i = b * 225 + 224; i >= b * 225; i--) {
        const base = background[i],
          scale = gain[i];
        const end = base * endSeconds + scale * acc;
        let lo = 0;
        while (remaining[i] <= end && lo < a.frames) {
          let hi = a.frames - 1;
          while (lo < hi) {
            const mid = (lo + hi) >>> 1;
            if (base * (startSeconds + (mid + 1) * 0.00025) + scale * prefix[mid] >= remaining[i]) hi = mid;
            else lo = mid + 1;
          }
          if (length === links.length) {
            const old = links,
              old2 = encoded;
            links = new Int32Array(length * 2);
            encoded = new Uint32Array(length * 2);
            links.set(old);
            encoded.set(old2);
          }
          remaining[i] = base * (startSeconds + (lo + 1) * 0.00025) + scale * prefix[lo] - Math.log(draw(i));
          const rate = base + scale * a.release[lo * 140 + b];
          encoded[length] = (i << 1) | +(draw(i) * rate >= base);
          links[length] = head[lo];
          head[lo] = length++;
          lo++;
        }
      }
    }
    return head;
  }
  const releasePhase = new Float64Array(140);
  function next(ms = 16) {
    if (!Number.isSafeInteger(ms) || ms < 1 || ms > 500) throw RangeError('Invalid chunk size');
    const n = ms * 32,
      start = (sampleIndex * 1e6) / fs,
      end = start + ms * 1000;
    const sound = new Float32Array(n),
      pulses = [];
    if (acoustic)
      for (let j = 0; j < n; j++) {
        const index = sampleIndex + j;
        sound[j] =
          level * (clip && cfg.signal === 'file' ? clip[index % clip.length] : stimulus(cfg, index / fs));
      }
    const a = hearing(sound, ear, acoustic && cfg.signal !== 'silence' ? carry : undefined);
    const arrivals = acoustic ? schedule(a, start) : null;
    out = events(((40 * FIBERS * ms) / 1000) | 0);
    function pulse(us) {
      if (!current || !cfg.amp || us - lastPulse < 2 * cfg.width + 8) return;
      pulses.push(us);
      lastPulse = us;
      for (let i = 0; i < FIBERS; i++) if (electric[i] > 0) units[i].input(i, us, electric[i], 2);
    }
    if (once) {
      pulse(start + cfg.width);
      once = false;
    }
    const train = current && cfg.train && cfg.amp > 0;
    for (let j = 0; j < a.frames; j++) {
      const center = start + j * step + 125;
      if (train)
        while (Math.round(pulseNumber * interval + cfg.width) <= center)
          pulse(Math.round(pulseNumber++ * interval + cfg.width));
      if (acoustic)
        for (let k = arrivals[j]; k !== -1; k = links[k]) {
          const id = encoded[k] >>> 1;
          units[id].input(id, center, epsp[id], encoded[k] & 1);
        }
    }
    if (train)
      while (Math.round(pulseNumber * interval + cfg.width) < end)
        pulse(Math.round(pulseNumber++ * interval + cfg.width));
    sampleIndex += n;
    const plane = (values) => ({ channels: a.bands, strideUs: step, values });
    // Integrate release at the original time step so scrubbing and
    // off-screen view changes leave the synapse at the same phase.
    const phase = new Float32Array(a.release.length);
    for (let i = 0; i < phase.length; i++) {
      const j = i % a.bands;
      phase[i] = releasePhase[j] = (releasePhase[j] + a.release[i] / 4000) % 1;
    }
    const result = out.finish(start, end, {
      phase: plane(phase),
      bm: plane(a.bm),
      shear: plane(a.shearVelocity),
      open: plane(a.bundle),
      calcium: plane(a.calcium),
      stapes: { channels: 1, strideUs: step, values: a.stapesDisplacement },
      receptor: plane(a.receptor),
      release: plane(a.release),
      sound: {
        channels: 1,
        strideUs: 125,
        values: Float32Array.from({ length: n / 4 }, (_, i) => sound[i * 4]),
      },
    });
    result.pulses = pulses;
    return result;
  }
  return {
    cfg,
    next,
    alive,
    trigger() {
      if (!current || cfg.train || !cfg.amp) return false;
      once = true;
      return true;
    },
  };
}
