/* Cochlea laboratory · reduced, passive extracellular stimulation.
   Distances in mm, time in µs, current in µA, voltage in mV.
   See the implant reference chapter for the derivation and scope. */
const pi = Math.PI;
const localFraction = { mono: 0, partial: 0.5, tripolar: 1 };
const sigma1 = 100 / 70,
  sigma2 = 100 / 6400;
const beta = (sigma1 - sigma2) / (sigma1 + sigma2);
const a = 0.2,
  a2 = a * a,
  pitch = 0.8;
const supportDepth = 0.15,
  pulseGap = 8,
  recovery = 120;
const ambient = Object.freeze({ sigma1, sigma2, beta, radius: a, pitch, supportDepth, pulseGap, recovery });
const defaultOptions = Object.freeze({ mode: 'mono', medium: 'uniform', gap: 0.8, amp: 100, width: 40 });
function range(x, lo, hi, label, integer = false) {
  if (!Number.isFinite(x) || x < lo || x > hi || (integer && !Number.isInteger(x)))
    throw new RangeError('Invalid ' + label);
  return x;
}
function options(o) {
  const { mode, medium, gap, amp, width } = Object.assign({}, defaultOptions, o);
  if (!Object.prototype.hasOwnProperty.call(localFraction, mode)) throw new Error('Unknown return mode');
  if (!(medium === 'uniform' || medium === 'layered')) throw new Error('Unknown conductor');
  range(gap, 0.3, 1.8, 'plane gap');
  range(amp, 0, 300, 'amplitude');
  range(width, 20, 100, 'phase time', true);
  return { mode, medium, gap, amp, width };
}
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const numeric = (n) => new Float64Array(n);
const rim = seq(16, (j) => Math.cos(((j + 0.5) * pi) / 16));

// Area average of 1/r for a uniformly driven disk. The divergence
// theorem reduces this to a ring integral. Distant images use a
// convergent multipole series through P8 to avoid rim cancellation.
function disc(r2, y) {
  const d2 = y * y + r2;
  if (d2 >= 256 * a2) {
    const u = (y * y) / d2,
      s = a2 / d2;
    const p2 = (3 * u - 1) / 2;
    const p4 = ((35 * u - 30) * u + 3) / 8;
    const p6 = (((231 * u - 315) * u + 105) * u - 5) / 16;
    const p8 = ((((6435 * u - 12012) * u + 6930) * u - 1260) * u + 35) / 128;
    return (
      (1 + s * (-0.25 * p2 + s * (0.125 * p4 + s * ((-5 / 64) * p6 + ((s * 7) / 128) * p8)))) / Math.sqrt(d2)
    );
  }
  const r = Math.sqrt(r2),
    B = d2 + a2;
  let sum = 0;
  for (let i = 0; i < rim.length; i++) {
    const q = r * rim[i];
    sum += (a - q) / (Math.sqrt(B - 2 * a * q) + y);
  }
  return (2 * sum) / (a * rim.length);
}

// For a distant stack of images, the disk-averaged expansion of
// (d²+rho²)^(-1/2) can be summed once per plane. The nearest image
// included here is at least 3 times the largest lateral distance.
const tailR = 10;
function distantImages(y, h, start, end, k) {
  const M = 16,
    coeff = numeric(M + 1),
    moments = numeric(M + 1);
  let weight = (1 + k) * k ** start;
  for (let j = start; j < end; j++) {
    const inv = 1 / (y + 2 * j * h);
    let term = weight * inv;
    for (let p = 0; p <= M; p++) {
      moments[p] += term;
      term *= inv * inv;
    }
    weight *= k;
  }
  let binomial = 1;
  for (let p = 0; p <= M; p++) {
    let choose = 1;
    for (let i = 0; i <= p; i++) {
      coeff[i] += (moments[p] * binomial * choose ** 2 * a2 ** (p - i)) / (p - i + 1);
      choose *= (p - i) / (i + 1);
    }
    binomial *= -(2 * p + 1) / (2 * p + 2);
  }
  return (r2) => {
    let sum = coeff[M];
    for (let p = M - 1; p >= 0; p--) sum = sum * r2 + coeff[p];
    return sum;
  };
}
// Evaluate at or beyond the plane boundary. The same kernel is
// used for the optional distance-perturbation trials.
function transfer(medium, gap, y) {
  const h = gap - supportDepth;
  const k = medium === 'uniform' ? 0 : beta;
  if (!(y >= 0.2) || (k && y < h)) throw new RangeError('Probe outside the receiving medium');
  const n = k === 0 ? 1 : 1536;
  const start = k === 0 ? 1 : Math.min(n, Math.max(1, Math.ceil((3 * (tailR + a) - y) / (2 * h))));
  const tail = start < n ? distantImages(y, h, start, n, k) : null;
  // The map is scoped to one receiving plane. It exploits coincident
  // radial coordinates on the regular grid without moving any probe.
  const seen = new Map();
  return (dx, z) => {
    const r2 = dx * dx + z * z,
      key = Math.round(r2 * 1e12);
    let value = seen.get(key);
    if (value !== undefined) return value;
    let sum = 0,
      comp = 0,
      weight = 1 + k;
    const count = r2 <= tailR * tailR ? start : n;
    for (let j = 0; j < count; j++) {
      const delta = weight * disc(r2, y + 2 * j * h) - comp;
      const tmp = sum + delta;
      comp = tmp - sum - delta;
      sum = tmp;
      weight *= k;
    }
    if (tail && count < n) sum += tail(r2);
    value = sum / (2 * pi * sigma1);
    seen.set(key, value);
    return value;
  };
}
function electrodes({ mode }) {
  const f = localFraction[mode];
  return [-pitch, 0, pitch].map((x) => ({ x, y: 0, z: 0, r: a, weight: x === 0 ? -1 : f / 2 }));
}
function plane(p, y = p.gap) {
  const tr = transfer(p.medium, p.gap, y),
    f = localFraction[p.mode];
  return (x, z) => {
    if (!p.amp) return 0;
    const flanks = f ? 0.5 * f * (tr(x - pitch, z) + tr(x + pitch, z)) : 0;
    return p.amp * (flanks - tr(x, z));
  };
}

// Homogenized peripheral-process analogue. Electrical quantities per
// cm² are averaged by length. Each myelin stack acts in series.
const exposed = 2.5 / (250 + 2.5);
const C = exposed * 1 + (1 - exposed) / 40; // µF/cm²
const G = exposed * 3 + ((1 - exposed) * 0.1) / 40; // mS/cm²
const Ri = 100; // Ω cm
const diameter = 1.5e-4; // cm
const tau = (1e3 * C) / G; // µs
const D = (100 * diameter) / (4 * Ri * C); // mm²/µs
const cable = Object.freeze({ exposed, C, G, Ri, diameter, tau, D, lambda: Math.sqrt(D * tau) });
const dot = (a, b) => {
  let sum = 0;
  for (let j = 0; j < a.length; j++) sum += a[j] * b[j];
  return sum;
};

// Mirror the sealed ends. DCT-I diagonalizes this second-difference
// operator. Symmetry about z=0 leaves only the even spatial modes.
let lastBasis;
function solver(width, config = {}) {
  const visible = range(config.halfSteps ?? 32, 8, 256, 'half steps', true);
  // The displayed 3.2 mm is an interior segment. Extend it on both
  // sides to keep artificial sealed-end polarization out of view.
  const extension = range(config.guardFactor ?? 3, 1, 5, 'cable extension', true);
  const m = visible * extension,
    L = 1.6 * extension;
  const diff = D * range(config.diffusionFactor ?? 1, 0.25, 4, 'diffusion multiplier');
  const decay = tau * range(config.tauFactor ?? 1, 0.25, 4, 'time multiplier');
  const dz = L / m;
  const z = seq(2 * m + 1, (j) => (j - m) * dz);
  if (lastBasis?.length !== m + 1)
    lastBasis = seq(m + 1, (k) => Float64Array.from(seq(m + 1, (j) => Math.cos((pi * k * j) / m))));
  const basis = lastBasis;
  const rate = numeric(m + 1),
    gain = numeric(m + 1);
  for (let k = 1; k <= m; k++) {
    const axial = (4 * diff * Math.sin((pi * k) / (2 * m)) ** 2) / (dz * dz);
    rate[k] = axial + 1 / decay;
    gain[k] = -axial / rate[k];
  }
  function analyze(ve) {
    const u = numeric(m + 1);
    for (let j = 0; j <= m; j++) u[j] = (ve[m + j] * (j === 0 || j === m ? 1 : 2)) / m;
    const coeff = numeric(m + 1); // The uniform mode has no forcing.
    for (let k = 1; k <= m; k++) coeff[k] = dot(basis[k], u) * (k === m ? 0.5 : 1);
    return coeff;
  }
  const response = (r, t) =>
    t <= 0 ? 0 : -Math.expm1(-r * Math.min(width, t)) * Math.exp(-r * Math.max(0, t - width));
  function step(t) {
    const s = numeric(m + 1);
    for (let k = 1; k <= m; k++) {
      const r = rate[k];
      s[k] = gain[k] * (response(r, t) - response(r, t - width - pulseGap));
    }
    return s;
  }
  function synthesize(coeff, s) {
    const u = numeric(m + 1);
    for (let k = 1; k <= m; k++) u[k] = s[k] * coeff[k];
    const vm = new Array(2 * visible + 1);
    for (let j = 0; j <= visible; j++) vm[visible + j] = vm[visible - j] = dot(basis[j], u);
    return vm;
  }
  return { m, z, visible, analyze, step, synthesize };
}
function row(x, e, H) {
  const { m, z } = H,
    ve = new Array(z.length);
  for (let j = 0; j <= m; j++) ve[m + j] = ve[m - j] = e(x, z[m + j]);
  return { ve, coeff: H.analyze(ve) };
}
// Width of the connected central lobe. A missing crossing is not
// reported as the physical width of the test volume.
function halfWidth(profiles) {
  const half = profiles[0].peak / 2;
  if (!(half > 0)) return null;
  for (let j = 1; j < profiles.length; j++) {
    const left = profiles[j - 1],
      right = profiles[j];
    if (right.peak <= half)
      return 2 * (left.x + ((right.x - left.x) * (left.peak - half)) / (left.peak - right.peak));
  }
  return null;
}
function implant(opts = {}) {
  const p = options(opts);
  const { gap, amp, width } = p;
  const contacts = electrodes(p);
  const H = solver(width, opts),
    e = plane(p);
  const duration = width * 2 + pulseGap + recovery;
  const sign = (t) => (t > 0 && t <= width ? 1 : t > width + pulseGap && t <= 2 * width + pulseGap ? -1 : 0);
  const time = seq(duration + 1, (i) => i),
    current = time.map((t) => -amp * sign(t) || 0);
  const steps = time.map(H.step);
  const nx = range(opts.halfRows ?? 20, 20, 400, 'probe count', true);
  const rows = seq(nx + 1, (i) => {
    const x = (2 * i) / nx;
    const { coeff, ve } = row(x, e, H);
    const trace = steps.map((s) => dot(s, coeff));
    const peak = Math.max(...trace);
    return { x, ve, coeff, trace, peak };
  });
  const center = rows[0].peak;
  const peakTime = amp ? rows[0].trace.indexOf(center) : width;
  const crop = (values) => values.slice(H.m - H.visible, H.m + H.visible + 1);
  const z = crop(H.z);
  const fibers = seq(2 * nx + 1, (i) => {
    const r = rows[Math.abs(i - nx)];
    return {
      x: (2 * (i - nx)) / nx,
      y: gap,
      z,
      ve: crop(r.ve),
      vm: H.synthesize(r.coeff, steps[peakTime]),
      trace: r.trace,
      peak: r.peak,
    };
  });
  const neighbor = rows[1].peak;
  const ratio = neighbor > 0 ? center / neighbor : null;
  const fwhm = halfWidth(rows);
  const at = (t) => {
    range(t, 0, duration, 'time');
    const s = Number.isInteger(t) ? steps[t] : H.step(t),
      polarity = sign(t);
    const profiles = rows.map((r) => H.synthesize(r.coeff, s));
    const vm = fibers.map((f, i) => profiles[Math.abs(i - nx)]);
    const ve = fibers.map((f) => f.ve.map((v) => polarity * v || 0));
    return { us: t, current: -amp * polarity || 0, polarity, vm, ve };
  };
  return {
    params: p,
    contacts,
    fibers,
    time,
    current,
    duration,
    peakTime,
    center,
    neighbor,
    fwhm,
    ratio,
    at,
    point: (x, z) => e(x, z),
    mid: H.visible,
    target: nx,
  };
}
// Standalone probe holds the interface fixed as the receiving fiber
// moves. 'end' is the midpoint voltage at the end of phase one.
function probe(opts = {}, x = 0, y) {
  const p = options(opts);
  range(x, -4, 4, 'lateral position');
  y = range(y ?? p.gap, 0.2, 2.5, 'probe gap');
  const H = solver(p.width, opts);
  const { coeff, ve } = row(x, plane(p, y), H);
  return { end: dot(coeff, H.step(p.width)), ve: ve[H.m] };
}
// Fixed-shape control experiment. Maximize target at the end of
// phase one subject to exact mirrored midpoint zeros and a fixed
// total current per phase, counting the remote contact as well.
// Absolute current and the preset return mode are immaterial here.
function control(opts = {}, offsetUm = 100) {
  const p = options({ ...opts, mode: 'mono', amp: 100 });
  const x = range(offsetUm, 10, 400, 'neighbor offset') / 1000;
  const H = solver(p.width);
  const main = plane(p),
    near = plane(p, p.gap - 0.005),
    far = plane(p, p.gap + 0.005);
  const times = seq(2 * p.width + pulseGap + recovery + 1, H.step),
    s = times[p.width];
  const columns = (field, u) => [u + pitch, u, u - pitch].map((v) => row(v, field, H).coeff);
  const end = (cols) => cols.map((c) => dot(c, s));
  const anchor = end(columns(main, 0));
  const neighbor = columns(main, x),
    n = end(neighbor);
  const q = [-n[1], n[0] + n[2], -n[1]],
    center = dot(q, anchor);
  const budget = 0.5 * (Math.abs(q[0]) + Math.abs(q[1]) + Math.abs(q[2]) + Math.abs(q[0] + q[1] + q[2]));
  const retained = Math.abs(center) / (budget * anchor[1]);
  const box = [end(columns(near, x)), n, end(columns(far, x))];
  for (const u of [x - 0.005, x + 0.005])
    for (const field of [near, main, far]) box.push(end(columns(field, u)));
  const depth5 = Math.abs(dot(q, box[0]) / center);
  // Average a solution with its reflection. At unit target response
  // all residual rows are affine in one coefficient. The minimum of
  // their maximum absolute value follows from interval intersection.
  function minimax(rows) {
    const m = numeric(rows.length),
      b = numeric(rows.length);
    let least = 0;
    for (let i = 0; i < rows.length; i++) {
      const v = rows[i];
      b[i] = v[1] / anchor[1];
      m[i] = (v[0] + v[2] - 2 * anchor[0] * b[i]) / anchor[1];
      if (Math.abs(m[i]) < 1e-14) {
        m[i] = 0;
        least = Math.max(least, Math.abs(b[i]));
      }
      for (let j = 0; j < i; j++) {
        const norm = Math.abs(m[i]) + Math.abs(m[j]);
        if (norm > 0) least = Math.max(least, Math.abs(m[i] * b[j] - m[j] * b[i]) / norm);
      }
    }
    return least;
  }
  const contexts = times.map((t) => neighbor.map((c) => dot(c, t)));
  const axials = neighbor.map((c) => H.synthesize(c, s));
  for (let j = 0; j <= H.visible; j++) contexts.push(axials.map((row) => row[j]));
  return { offsetUm, retained, depth5, bestBox5: minimax(box), bestTraceAndSpace: minimax(contexts) };
}
Object.assign(implant, { ambient, cable, defaults: defaultOptions, probe, control, disc });
export { implant };
