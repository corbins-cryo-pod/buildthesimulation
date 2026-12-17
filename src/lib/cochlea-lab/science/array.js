import { CochleaPlace as P } from './place.js';
import { NineFibers } from './fibers.js';

/* Geometric placement comparison. The curved carrier is an illustration,
   not a device drawing or a patient-specific insertion trajectory. */
const { sqrt, hypot } = Math;
const pitch = 1.2,
  channels = 16;
let neurons = null;
function atlas() {
  if (neurons) return neurons;
  const x = new Float64Array(31500),
    y = x.slice(),
    z = x.slice();
  for (let i = 0; i < 31500; i++) {
    const q = NineFibers.control(i)[3];
    x[i] = q[0];
    y[i] = q[1];
    z[i] = q[2];
  }
  return (neurons = { x, y, z });
}
function compare(a) {
  const { x, y, z } = atlas();
  let id = -1,
    dist = Infinity;
  for (let i = 0; i < x.length; i++) {
    const r = (a[0] - x[i]) ** 2 + (a[1] - y[i]) ** 2 + (a[2] - z[i]) ** 2;
    if (r < dist) {
      dist = r;
      id = i;
    }
  }
  const group = Math.floor(id / 9);
  return { id, group, point: [x[id], y[id], z[id]], dist: sqrt(dist) };
}
const body = (i) => 'G' + String(i + 1).padStart(5, '0'),
  cell = (i) => 'I' + String(i + 1).padStart(4, '0');
function build(frame, opts = {}) {
  const length = opts.length ?? 22,
    offset = opts.offset ?? 0,
    n = opts.segments ?? 2600;
  if (![-0.35, 0, 0.35].includes(offset) || !(length >= 19.5 && length <= 25.5))
    throw Error('Unknown carrier comparison');
  function route(p) {
    let f = frame(p),
      r = f.mid + offset * f.w * Math.min(1, p / 0.085);
    return f.point(r, -0.51 * f.depth);
  }
  const line = [];
  let v = route(0),
    s = 0;
  for (let j = 0; j <= n; j++) {
    let p = (0.93 * j) / n,
      u = route(p);
    s += hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]);
    v = u;
    line.push([s, p]);
  }
  if (s < length) throw Error('Reference length out of range');
  const station = (mm) => P.sample(line, mm);
  const coords = (mm) => route(station(mm));
  const radius = (mm) => 0.14 - (0.052 * mm) / length;
  const contacts = Array.from({ length: channels }, (_, j) => {
    const mm = length - 0.65 - pitch * (channels - 1 - j),
      p = station(mm),
      q = route(p),
      site = frame(p),
      near = compare(q);
    const nominal = Math.min(3499, Math.floor(p * 3500)),
      mappedPoint = site.point(0, 0.065);
    const freq = P.freq(p),
      nearestPitch = P.freq((near.group + 0.5) / 3500);
    return {
      idx: j,
      mm,
      p,
      q,
      angle: site.a,
      basilar: p * P.L,
      bandRadius: radius(mm) + 0.015,
      nominal,
      projectedID: cell(nominal),
      mappedPoint,
      freq,
      near,
      nearestID: body(near.id),
      nearestInput: cell(near.group),
      nearestPitch,
      octaves: Math.log2(nearestPitch / freq),
    };
  });
  return { contacts, coords, radius, station, line, length, offset, available: s };
}
const headers = [
  'contact',
  'route_mm',
  'offset_fraction',
  'carrier_mm',
  'x_mm',
  'y_mm',
  'z_mm',
  'band_outer_radius_mm',
  'BM_mm',
  'BM_angle_deg',
  'BM_Hz',
  'section_input',
  'nearest_soma',
  'soma_center_mm',
  'soma_input',
  'input_bin_Hz',
  'octave_delta',
];
const row = (m, i) => {
  let t = m.contacts[i];
  return [
    i + 1,
    m.length,
    m.offset,
    t.mm,
    ...t.q,
    t.bandRadius,
    t.basilar,
    t.angle,
    t.freq,
    t.projectedID,
    t.nearestID,
    t.near.dist,
    t.nearestInput,
    t.nearestPitch,
    t.octaves,
  ].map((x) => (typeof x === 'number' ? +x.toFixed(7) : x));
};
export const CurvedArray = { build, atlas, cell, body, pitch, channels, headers, row };
