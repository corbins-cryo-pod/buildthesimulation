import { D } from '../data.js';
import { CochleaPlace as P } from './place.js';
import { implant } from './implant.js';

/* A shape and boundary-condition experiment on generated centerlines.
   mm, µs, mV, µA. This model has no excitable membrane or spike criterion. */
const N = 3500,
  J = 9,
  pi = Math.PI;
const seq = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const clamp = (x, lo, hi) => Math.max(lo, Math.min(hi, x));
const mean = (points) => seq(3, (k) => points.reduce((s, p) => s + p[k], 0) / points.length);
const offset = (o, d, r) => o.map((v, k) => v + r * d[k]);
const id = (tag, x) => tag + String(x + 1).padStart(tag === 'I' ? 4 : 5, '0');
const defaults = {
  hz: 1000,
  gap: 0.45,
  shift: 0,
  mode: 'mono',
  boundary: 'sealed',
  amp: 100,
  width: 40,
  steps: 96,
};
let packet;
function raw() {
  if (!packet) {
    const source = D.fibers;
    if (source.byteLength !== N * J * 48) throw Error('Bad fiber bank length');
    packet = new DataView(source.buffer, source.byteOffset, source.byteLength);
  }
  return packet;
}
function control(i) {
  return seq(4, (j) => seq(3, (k) => raw().getFloat32(i * 48 + 12 * j + 4 * k, true)));
}
function cubic([a, b, c, d], t) {
  let u = 1 - t,
    aa = u * u * u,
    bb = 3 * u * u * t,
    cc = 3 * u * t * t,
    dd = t * t * t;
  return seq(3, (k) => aa * a[k] + bb * b[k] + cc * c[k] + dd * d[k]);
}
function points(cb, m) {
  const n = Math.max(384, m * 4),
    s = new Float64Array(n + 1);
  let q = cb[0];
  for (let j = 1; j <= n; j++) {
    const p = cubic(cb, j / n);
    s[j] = s[j - 1] + Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
    q = p;
  }
  const L = s[n];
  let k = 1;
  const xyz = seq(m + 1, (j) => {
    let x = (L * j) / m;
    while (k < n && s[k] < x) k++;
    return cubic(cb, (k - 1 + (x - s[k - 1]) / (s[k] - s[k - 1])) / n);
  });
  return { L, xyz };
}
// DCT-I for sealed ends. DST-I with a discrete forcing term at
// the interior nodes if both terminal voltages are fixed at rest.
const cache = new Map();
function basis(m, sealed) {
  const key = m + '/' + sealed;
  if (!cache.has(key)) {
    let b = seq(m + 1, (k) =>
      Float64Array.from(seq(m + 1, (j) => (sealed ? Math.cos : Math.sin)((pi * j * k) / m))),
    );
    cache.set(key, b);
  }
  return cache.get(key);
}
function channel(p, L, ve) {
  const m = p.steps,
    sealed = p.boundary === 'sealed',
    b = basis(m, sealed),
    n = sealed ? m : m - 1;
  const rate = new Float64Array(m + 1),
    eq = new Float64Array(m + 1);
  const { D, tau } = implant.cable,
    scale = D * (m / L) ** 2;
  for (let k = 1; k <= n; k++) {
    let axial = 4 * scale * Math.sin((pi * k) / (2 * m)) ** 2;
    rate[k] = axial + 1 / tau;
    let sum = 0;
    if (sealed) {
      sum = 0.5 * (ve[0] + (k % 2 ? -1 : 1) * ve[m]);
      for (let j = 1; j < m; j++) sum += b[k][j] * ve[j];
      sum *= -axial;
    } else {
      for (let j = 1; j < m; j++) sum += b[k][j] * (ve[j - 1] - 2 * ve[j] + ve[j + 1]);
      sum *= scale;
    }
    eq[k] = (sum * (sealed && k === m ? 1 : 2)) / (m * rate[k]);
  }
  const w = p.width,
    gap = implant.ambient.pulseGap;
  const response = (r, t) =>
    t <= 0 ? 0 : -Math.expm1(-r * Math.min(t, w)) * Math.exp(-r * Math.max(0, t - w));
  function state(us) {
    const v = new Float64Array(m + 1);
    for (let k = 1; k <= n; k++) {
      let a = eq[k] * (response(rate[k], us) - response(rate[k], us - w - gap));
      if (a) for (let j = +!sealed; j <= m - +!sealed; j++) v[j] += b[k][j] * a;
    }
    return v;
  }
  return state;
}
function layout(options = {}) {
  const p = { ...defaults, ...options },
    m = p.steps;
  if (!Number.isInteger(m) || m < 12 || m > 512 || m % 2) throw Error('Even steps 12–512 required');
  const i = p.group ?? clamp(Math.floor(P.place(p.hz) * N), 0, N - 1);
  if (!Number.isInteger(i) || i < 0 || i >= N) throw Error('Invalid group index');
  const curves = seq(J, (j) => {
    const idx = i * J + j,
      cb = control(idx);
    return { ...points(cb, m), cb, id: id('G', idx) };
  });
  const begin = curves[0].cb[0],
    soma = mean(curves.map((c) => c.cb[3]));
  const anchor = mean(curves.map((c) => c.xyz[m / 2])),
    floor = curves.reduce((y, c) => Math.min(y, ...c.xyz.map((a) => a[1])), Infinity);
  const a = begin[0] - soma[0],
    b = begin[2] - soma[2],
    r = Math.hypot(a, b);
  const across = r > 1e-10 ? [-b / r, 0, a / r] : [1, 0, 0];
  return { i, curves, begin, soma, anchor, floor, across, id: id('I', i) };
}
function solve(options = {}, geometry) {
  const p = { ...defaults, ...options };
  if (geometry && options.steps == null) p.steps = geometry.curves[0].xyz.length - 1;
  const geom = geometry || layout(p);
  if (
    geom.curves.some((c) => c.xyz.length !== p.steps + 1) ||
    (options.group != null && geom.i !== options.group)
  )
    throw Error('Layout and parameters differ');
  const { pitch, radius, sigma1, pulseGap } = implant.ambient;
  const { anchor, floor, across } = geom;
  const f = { mono: 0, partial: 0.5, tripolar: 1 }[p.mode];
  if (
    !Number.isFinite(f) ||
    !Number.isFinite(p.shift) ||
    !Number.isFinite(p.amp) ||
    !['sealed', 'held'].includes(p.boundary) ||
    !Number.isFinite(p.gap) ||
    p.gap < 0.2 ||
    p.gap > 2 ||
    Math.abs(p.shift) > 2 ||
    p.amp < 0 ||
    p.amp > 300 ||
    !(p.width > 0 && p.width <= 100)
  )
    throw Error('Out of model bounds');
  const center = offset([anchor[0], floor - p.gap, anchor[2]], across, p.shift);
  const contacts = [-1, 0, 1].map((k) => ({
    point: offset(center, across, k * pitch),
    radius,
    weight: k ? f * 0.5 : -1,
  }));
  function field([x, y, z]) {
    let v = 0;
    for (const {
      point: [a, b, c],
      weight,
    } of contacts)
      if (weight !== 0) v += weight * implant.disc((x - a) ** 2 + (z - c) ** 2, y - b);
    return (v * p.amp) / (2 * pi * sigma1);
  }
  const fibers = geom.curves.map((c) => {
    let ve = Float64Array.from(c.xyz, field),
      state = channel(p, c.L, ve),
      end = state(p.width);
    const peak = Math.max(...end),
      at = end.indexOf(peak);
    return { ...c, ve, state, end, peak, at, mid: end[p.steps / 2] };
  });
  const order = seq(J, (j) => j).sort((a, b) => fibers[b].peak - fibers[a].peak);
  const max = fibers[order[0]].peak,
    ratio = max > 1e-13 ? fibers[order[1]].peak / max : null;
  let bound = Math.max(0.001, ...fibers.map((c) => Math.max(...c.end.map(Math.abs))));
  const duration = p.width * 2 + pulseGap + 120;
  return { p, geom, contacts, fibers, order, max, ratio, duration, bound, field };
}
export const NineFibers = Object.freeze({ defaults, control, layout, solve, channel });
