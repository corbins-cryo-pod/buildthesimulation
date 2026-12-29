// Rat vibrissal S1 slab. Distances in µm, times in ms and rates in Hz.
// See docs/laminar-population.md for sources, pooling and fitted vs assumed inputs.
// Narayanan et al. 2017 (borders), Meyer et al. 2013 (I–III, IV, V–VI density),
// Meyer et al. 2011, Table 1 (inhibitory fractions in reconstructed columns).
export const LAYERS = [
  { name: 'I',   top:    0, bottom:  157, density:   5000, inhibitoryFraction: 0.843 },
  { name: 'II',  top:  157, bottom:  296, density:  82863, inhibitoryFraction: 0.17 },
  { name: 'III', top:  296, bottom:  575, density:  82863, inhibitoryFraction: 0.09 },
  { name: 'IV',  top:  575, bottom:  900, density: 122931, inhibitoryFraction: 0.081 },
  { name: 'V',   top:  900, bottom: 1411, density:  79092, inhibitoryFraction: 0.1805 },
  { name: 'VI',  top: 1411, bottom: 1973, density:  79092, inhibitoryFraction: 0.088 },
];

// Awake spontaneous excitatory rates in Oberlaender et al. 2012, Table 3.
// Diameter priors, layer I and inhibitory rates are assumptions. SD is across cells.
export const SUBTYPES = [
  { name: 'Layer I interneuron', mean: 1.5, sd: 1.5, diameter: 10 },
  { name: 'Inhibitory interneuron', mean: 5, sd: 4, diameter: 11 },
  { name: 'Layer II pyramidal', mean: 0.23, sd: 0.19, diameter: 12 },
  { name: 'Layer III pyramidal', mean: 0.25, sd: 0.20, diameter: 13 },
  { name: 'Layer IV excitatory', mean: 1.16, sd: 1.58, diameter: 11 },
  { name: 'Slender-tufted pyramidal', mean: 1.64, sd: 1.26, diameter: 14 },
  { name: 'Thick-tufted pyramidal', mean: 3.77, sd: 3.25, diameter: 17 },
  { name: 'Corticocortical pyramidal', mean: 0.38, sd: 0.19, diameter: 13 },
  { name: 'Corticothalamic pyramidal', mean: 1.08, sd: 1.91, diameter: 12 },
  { name: 'Layer I excitatory', mean: 0.23, sd: 0.19, diameter: 10 },
];
const rateParams = SUBTYPES.map(({mean, sd}) => {
  const variance = Math.log1p((sd / mean) ** 2);
  return { mu: Math.log(mean) - variance / 2, sigma: Math.sqrt(variance) };
});
export const REFRACTORY_MS = 2;
const MAX_DIAMETER = 22;
const GRID = 16;
const HEIGHT = LAYERS[LAYERS.length - 1].bottom;

// Counter hash (lowbias32). The half step excludes both log(0) and zero waits.
function mix(n) {
  n = Math.imul(n ^ (n >>> 16), 0x7feb352d);
  n = Math.imul(n ^ (n >>> 15), 0x846ca68b);
  return (n ^ (n >>> 16)) >>> 0;
}
function uniform(n) {
  return (mix(n) + 0.5) / 4294967296;
}

function chooseType(l, fraction, u, v) {
  if (l === 0) return u < LAYERS[0].inhibitoryFraction ? 0 : 9;
  const upperV = l === 4 && fraction < 0.5;
  const p = l === 4 ? (upperV ? 0.199 : 0.162) : LAYERS[l].inhibitoryFraction;
  if (u < p) return 1;
  if (l === 4) return v < (upperV ? 0.2 : 0.6) ? 6 : 5;
  if (l === 5) return v < 0.5 ? 7 : 8;
  return l + 1;
}

// One linked list per grid voxel. Both sphere exclusion and contact searches
// use the stored float coordinates, including across layer interfaces.
function spatialIndex({x, y, z, diameter, width, depth, count}) {
  const nx = Math.ceil(width / GRID);
  const ny = Math.ceil(HEIGHT / GRID);
  const nz = Math.ceil(depth / GRID);
  const head = new Int32Array(nx * ny * nz).fill(-1);
  const next = new Int32Array(count);
  function search(px, py, pz, r, out) {
    const reach = out ? r : r + MAX_DIAMETER / 2;
    const x0 = Math.max(0, Math.floor((px + width / 2 - reach) / GRID));
    const x1 = Math.min(nx - 1, Math.floor((px + width / 2 + reach) / GRID));
    const y0 = Math.max(0, Math.floor((py - reach) / GRID));
    const y1 = Math.min(ny - 1, Math.floor((py + reach) / GRID));
    const z0 = Math.max(0, Math.floor((pz + depth / 2 - reach) / GRID));
    const z1 = Math.min(nz - 1, Math.floor((pz + depth / 2 + reach) / GRID));
    for (let iy = y0; iy <= y1; iy++) {
      for (let iz = z0; iz <= z1; iz++) {
        const base = (iy * nz + iz) * nx;
        for (let ix = x0; ix <= x1; ix++) {
          for (let id = head[base + ix]; id !== -1; id = next[id]) {
            const radius = out ? r : r + diameter[id] / 2;
            const dx = x[id] - px, dy = y[id] - py, dz = z[id] - pz;
            if (dx * dx + dy * dy + dz * dz <= radius * radius) {
              if (!out) return true;
              out.push(id);
            }
          }
        }
      }
    }
    return false;
  }
  function insert(id, px, py, pz) {
    if (search(px, py, pz, diameter[id] / 2, null)) return false;
    x[id] = px;
    y[id] = py;
    z[id] = pz;
    const index = (Math.floor(py / GRID) * nz + Math.floor((pz + depth / 2) / GRID)) * nx
      + Math.floor((px + width / 2) / GRID);
    next[id] = head[index];
    head[index] = id;
    return true;
  }
  function near(px, py, pz, radius) {
    if (![px, py, pz, radius].every(Number.isFinite) || radius < 0) throw new RangeError('Invalid query sphere');
    const out = [];
    search(px, py, pz, radius, out);
    return out;
  }
  return { insert, near };
}

function place(pop, insert) {
  let state = pop.seed;
  function draw() {
    state = (state + 0x9e3779b9) >>> 0;
    return uniform(state);
  }
  let id = 0;
  for (let l = 0; l < LAYERS.length; l++) {
    const {top, bottom} = LAYERS[l];
    for (let i = 0; i < pop.counts[l]; i++, id++) {
      // Fix identity and size before rejection so larger cells are retained.
      const fraction = draw();
      const type = chooseType(l, fraction, draw(), draw());
      const norm = Math.sqrt(-2 * Math.log(draw()));
      const angle = Math.PI * 2 * draw();
      const {mu, sigma} = rateParams[type];
      pop.layer[id] = l;
      pop.inhibitory[id] = type < 2 ? 1 : 0;
      pop.subtype[id] = type;
      pop.rate[id] = Math.min(100, Math.exp(mu + sigma * norm * Math.cos(angle)));
      pop.diameter[id] = Math.max(7, Math.min(MAX_DIAMETER, SUBTYPES[type].diameter * (1 + 0.1 * norm * Math.sin(angle))));
      const r = pop.diameter[id] / 2;
      const lo = Math.max(top, r);
      const hi = Math.min(bottom, HEIGHT - r);
      // Keep each cell in its chosen half-layer even if its first position is occupied.
      const half = (hi - lo) / 2;
      for (let retry = 0; ; retry++) {
        if (retry === 8192) throw new RangeError('Soma packing failed. Increase the slab footprint.');
        const px = Math.fround((draw() - 0.5) * (pop.width - 2 * r));
        const py = Math.fround(lo + ((fraction < 0.5 ? 0 : 1) + draw()) * half);
        const pz = Math.fround((draw() - 0.5) * (pop.depth - 2 * r));
        if (py < bottom && insert(id, px, py, pz)) break;
      }
    }
  }
}

// A circular calendar holds one future event per soma. Each bin is sorted
// by absolute time, so even cells firing only once a minute survive wraparound.
// Quantization here is solely for lookup. The event timestamps remain doubles.
// Private per-cell streams preserve the background during paired experiments.
function clock({seed, rate, count, last}) {
  const bins = 1 << 18;
  const perMs = 32; // one pass every 8.192 s
  const head = new Int32Array(bins).fill(-1);
  const next = new Int32Array(count);
  const due = new Float64Array(count);
  const previous = new Float64Array(count).fill(-Infinity);
  const stream = new Uint32Array(count);
  let time = 0, cursor = 0;
  function draw(id) {
    stream[id] += 0x9e3779b9;
    return uniform(stream[id]);
  }
  function schedule(id, t) {
    due[id] = t;
    const bin = (t * perMs) & (bins - 1);
    let here = head[bin], before = -1;
    while (here !== -1 && due[here] < t) {
      before = here;
      here = next[here];
    }
    next[id] = here;
    if (before === -1) head[bin] = id;
    else next[before] = id;
  }
  function cancel(id) {
    const bin = (due[id] * perMs) & (bins - 1);
    if (head[bin] === id) head[bin] = next[id];
    else {
      let before = head[bin];
      while (next[before] !== id) before = next[before];
      next[before] = next[id];
    }
  }
  for (let id = 0; id < count; id++) {
    stream[id] = mix((seed ^ 0xa5297831) + id);
    const mean = 1000 / rate[id];
    // Equilibrium forward recurrence for a refractory period plus exponential.
    const u = draw(id) * mean;
    schedule(id, u < REFRACTORY_MS ? u
      : REFRACTORY_MS - Math.log(draw(id)) * (mean - REFRACTORY_MS));
  }
  function fire(id, callback) {
    previous[id] = last[id] = time;
    schedule(id, time + REFRACTORY_MS - Math.log(draw(id)) * (1000 / rate[id] - REFRACTORY_MS));
    if (callback) callback(id, time);
  }
  return {
    get time() { return time; },
    advance(untilMs, callback) {
      if (!Number.isFinite(untilMs) || untilMs < time) throw new RangeError('Invalid simulation time');
      let events = 0;
      const limit = Math.floor(untilMs * perMs);
      for (; cursor <= limit; cursor++) {
        const bin = cursor & (bins - 1);
        let id;
        while ((id = head[bin]) !== -1 && due[id] <= untilMs && due[id] * perMs < cursor + 1) {
          head[bin] = next[id];
          time = due[id];
          fire(id, callback);
          events++;
        }
      }
      cursor = limit; // This bin may still hold events after the current frame.
      time = untilMs;
      return events;
    },
    evoke(id, callback) {
      if (!Number.isInteger(id) || id < 0 || id >= count) throw new RangeError('Unknown soma');
      if (time - previous[id] < REFRACTORY_MS) return false;
      cancel(id);
      fire(id, callback);
      return true;
    },
  };
}

export function createPopulation({width = 1550, depth = 820, seed = 731} = {}) {
  if (![width, depth].every(v => Number.isFinite(v) && v >= 64) || !Number.isInteger(seed)) {
    throw new RangeError('Expected a footprint of at least 64 × 64 µm and an integer seed');
  }
  const counts = Uint32Array.from(LAYERS, ({top, bottom, density}) =>
    Math.round(width * depth * (bottom - top) * density / 1e9));
  const count = counts.reduce((sum, n) => sum + n, 0);
  const data = {
    width, depth, height: HEIGHT, seed: seed >>> 0, count, counts,
    x: new Float32Array(count), y: new Float32Array(count), z: new Float32Array(count),
    layer: new Uint8Array(count), subtype: new Uint8Array(count), inhibitory: new Uint8Array(count),
    diameter: new Float32Array(count), rate: new Float32Array(count),
    last: new Float32Array(count).fill(-Infinity),
  };
  const {insert, near} = spatialIndex(data);
  place(data, insert);
  return Object.assign(clock(data), data, {near});
}
