import { Vector3 } from 'three';
import { D } from '../data.js';
import { implant } from './implant.js';
import { NineFibers } from './fibers.js';

/* Full-population experiment. Read the saved 40 µs peaks for every axon.
   Recompute the spatial profile whenever any individual cable is inspected. */
const N = 31500,
  M = 96;
let bins;
function obtain() {
  if (!bins) {
    const { peaks: p, sites: ix } = D;
    if (!(p.byteLength === 4 * N * 32 && ix.byteLength === N * 32))
      throw Error('Wrong population result dimensions');
    const v = new DataView(p.buffer, p.byteOffset, p.byteLength);
    let peak = new Float32Array(ix.length);
    for (let i = 0; i < peak.length; i++) peak[i] = v.getFloat32(i * 4, true);
    bins = { peak, ix };
  }
  return bins;
}
const nodes = [
  -0.9602898564975362, -0.7966664774136267, -0.525532409916329, -0.18343464249564978, 0.18343464249564978,
  0.525532409916329, 0.7966664774136267, 0.9602898564975362,
];
const w = [
  0.10122853629037706, 0.22238103445337443, 0.3137066458778869, 0.36268378337836166, 0.36268378337836166,
  0.3137066458778869, 0.22238103445337443, 0.10122853629037706,
];
function evaluate(layout, idx, boundary = 'sealed') {
  if (
    layout.length !== 22 ||
    layout.offset !== 0 ||
    idx % 1 ||
    idx < 0 ||
    idx > 15 ||
    !['sealed', 'held'].includes(boundary)
  )
    throw Error('Unmatched carrier or contact');
  const a = obtain(),
    i0 = N * (idx + (boundary === 'held' ? 16 : 0)),
    peak = a.peak.subarray(i0, i0 + N),
    site = a.ix.subarray(i0, i0 + N);
  const d = layout.contacts[idx],
    V = (a) => new Vector3(...a);
  const t = V(layout.coords(d.mm + 0.002))
    .sub(V(layout.coords(d.mm - 0.002)))
    .normalize();
  const b = t
      .clone()
      .cross(new Vector3(0, 1, 0))
      .normalize(),
    u = b.clone().cross(t).normalize();
  let source = [];
  for (let j = 0; j < 8; j++)
    for (let k = 0; k < 20; k++) {
      const theta = (Math.PI * k) / 10,
        xyz = V(d.q)
          .addScaledVector(t, nodes[j] * 0.2)
          .addScaledVector(b, d.bandRadius * Math.cos(theta))
          .addScaledVector(u, d.bandRadius * Math.sin(theta))
          .toArray();
      source.push([...xyz, w[j] / 40]);
    }
  function electric([x, y, z]) {
    let phi = 0;
    for (let j = 0; j < source.length; j++) {
      let s = source[j],
        dx = x - s[0],
        dy = y - s[1],
        dz = z - s[2];
      phi += s[3] / Math.sqrt(dx * dx + dy * dy + dz * dz);
    }
    return (-100 * phi) / (4 * Math.PI * implant.ambient.sigma1);
  }
  const order = Uint16Array.from({ length: N }, (_, i) => i);
  order.sort((a, b) => peak[b] - peak[a]);
  const rank = new Uint16Array(N);
  let half = 0,
    tenth = 0,
    leader = order[0],
    next = order[1],
    high = peak[leader];
  for (let i = 0; i < N; i++) {
    const k = order[i];
    rank[k] = i > 0 && peak[order[i - 1]] === peak[k] ? rank[order[i - 1]] : i + 1;
    if (peak[k] >= high * 0.5) half++;
    if (peak[k] >= high * 0.1) tenth++;
  }
  const cache = new Map();
  function inspect(i) {
    if (!Number.isInteger(i) || i < 0 || i >= N) throw Error('Unknown cell');
    if (!cache.has(i)) {
      let group = Math.floor(i / 9),
        s = NineFibers.layout({ group, steps: M }).curves[i % 9];
      const ve = Float64Array.from(s.xyz, electric),
        profile = NineFibers.channel({ width: 40, boundary, steps: M }, s.L, ve)(40);
      if (Math.abs(Math.max(...profile) - peak[i]) > 1e-6)
        throw Error('Population profile differs for ' + s.id);
      if (cache.size > 60) cache.clear();
      cache.set(i, { ...s, group, i, profile, ve, at: site[i], peak: peak[i], rank: rank[i] });
    }
    return cache.get(i);
  }
  return {
    leader,
    next,
    near: d.near.id,
    peak,
    site,
    order,
    rank,
    high,
    half,
    tenth,
    inspect,
    boundary,
    idx,
  };
}
export const WholeArray = Object.freeze({ evaluate });
